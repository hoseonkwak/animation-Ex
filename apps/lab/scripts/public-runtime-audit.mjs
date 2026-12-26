/* global fetch, AbortSignal */
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { readFile, writeFile, appendFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { chromium } from 'playwright'

const origin = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
const root = path.resolve(import.meta.dirname, '..')
const hash = (data) => createHash('sha256').update(data).digest('hex')
const check = (condition, reason) => {
  if (!condition) throw Error(reason)
}
const safeCode = (error) =>
  /^[A-Z][A-Z0-9_]{0,60}$/.test(error.message) ? error.message : 'AUDIT_ERROR'

export function pickSample(rows, day, size = 32) {
  check(Number.isSafeInteger(day) && day >= 0 && rows.length > 0, 'INVALID_ROTATION')
  const ordered = rows
    .map((row) => ({ row, key: hash(row.slug) }))
    .sort((a, b) => a.key.localeCompare(b.key))
  return Array.from(
    { length: Math.min(ordered.length, size) },
    (_, i) => ordered[(day * size + i) % ordered.length].row,
  )
}
export async function scan(get) {
  const total = (await get('/api/v1/discovery')).totalCount
  check(Number.isSafeInteger(total) && total > 0 && total <= 12000, 'DISCOVERY_COUNT_INVALID')
  const rows = [],
    seen = new Set(),
    cursors = new Set()
  let next = ''
  do {
    const page = await get(
      '/api/v1/examples?limit=24' + (next ? '&cursor=' + encodeURIComponent(next) : ''),
    )
    check(
      Array.isArray(page.items) && page.items.length > 0 && page.items.length <= 24,
      'PAGE_INVALID',
    )
    for (const row of page.items) {
      check(
        /^[a-zA-Z0-9-]{1,160}$/.test(row.slug) && !seen.has(row.slug),
        'DUPLICATE_OR_INVALID_SLUG',
      )
      seen.add(row.slug)
      rows.push(row)
    }
    next = page.nextCursor
    check(
      next === null ||
        (typeof next === 'string' &&
          next.length > 0 &&
          next.length < 4096 &&
          !cursors.has(next) &&
          page.items.length === 24),
      'CURSOR_INVALID',
    )
    cursors.add(next)
    check(rows.length <= total, 'CATALOG_CHANGED')
  } while (next)
  check(rows.length === total, 'CATALOG_CHANGED')
  return rows
}

export function validBinding(row, record) {
  const preview = row.preview
  if (
    !row.runtimeVerified ||
    preview?.kind !== 'internal' ||
    !record ||
    record.version !== preview.version ||
    !/^[a-f0-9]{20}$/.test(record.version)
  )
    return false
  const prefix = '/runtime/' + row.slug + '/' + record.version + '/'
  return preview.runtimeUrl === prefix || preview.runtimeUrl === prefix + 'index.html'
}
export function validPolicy(csp) {
  const rules = csp.split(';').map((s) => s.trim())
  const sandbox = rules.filter((s) => /^sandbox\b/i.test(s))
  return (
    sandbox.length === 1 &&
    sandbox[0] === 'sandbox allow-scripts' &&
    rules.includes("frame-ancestors 'self'") &&
    rules.includes("default-src 'none'")
  )
}
let halted = false
async function request(url) {
  check(!halted, 'AUDIT_STOPPED')
  const response = await fetch(origin + url, {
    redirect: 'manual',
    credentials: 'omit',
    signal: AbortSignal.timeout(20000),
  })
  if ([403, 429].includes(response.status)) halted = true
  check(response.status === 200, 'PUBLIC_HTTP_' + response.status)
  return response
}
async function inspect(browser, row, record) {
  const slug = row.slug,
    doc = row.preview.runtimeUrl
  const dir = '/runtime/' + slug + '/' + record.version + '/'
  const wrapper = origin + '/__audit__'
  const response = await request(doc)
  const policy = response.headers.get('content-security-policy') ?? ''
  check(validPolicy(policy), 'SANDBOX_POLICY')
  check(response.headers.get('content-type')?.startsWith('text/html'), 'HTML_EXPECTED')
  const body = await response.bytes()
  check(
    hash(body) === hash(await readFile(root + '/public' + dir + 'index.html')),
    'INDEX_SHA_MISMATCH',
  )
  // Only replay the approved HTML and tracked static dependencies. No user code gets network access.
  const context = await browser.newContext({
    viewport: { width: 1000, height: 720 },
    acceptDownloads: false,
  })
  try {
    let external = 0,
      errors = 0,
      localErrors = 0
    await context.routeWebSocket('**/*', (socket) => {
      external++
      void socket.close()
    })
    const page = await context.newPage()
    await context.route('**/*', async (route) => {
      const req = route.request(),
        url = req.url()
      if (url === wrapper && req.frame() === page.mainFrame())
        return route.fulfill({
          contentType: 'text/html',
          body:
            '<iframe width="960" height="680" sandbox="allow-scripts" src="' + doc + '"></iframe>',
        })
      if (!url.startsWith(origin + dir) || req.method() !== 'GET') {
        external++
        return route.abort()
      }
      if (url === origin + doc)
        return route.fulfill({
          body: Buffer.from(body),
          contentType: 'text/html; charset=utf-8',
          headers: { 'Content-Security-Policy': policy },
        })
      const file = url.slice((origin + dir).length - 1)
      if (!record.files.includes(file) || file.includes('..') || file.includes('\\')) {
        localErrors++
        return route.abort()
      }
      return route.fulfill({
        path: root + '/public' + dir.slice(0, -1) + file,
        headers: { 'Content-Security-Policy': policy },
      })
    })
    page.on('pageerror', () => errors++)
    page.setDefaultTimeout(7000)
    await page.goto(wrapper)
    const frame = page.frames()[1]
    check(frame && (await frame.evaluate('globalThis.origin==="null"')), 'FRAME_NOT_ISOLATED')
    await page.waitForTimeout(550)
    // Software WebGL rendering can delay the first composited frame on CI.
    const screenshot = await page
      .locator('iframe')
      .screenshot({ timeout: 15000 })
      .catch((error) => {
        if (error.name === 'TimeoutError') throw Error('SCREENSHOT_TIMEOUT', { cause: error })
        throw error
      })
    return {
      slug,
      status: localErrors
        ? 'LOCAL_RESOURCE_FAILED'
        : external
          ? 'LIMITED_EXTERNAL'
          : errors
            ? 'RUNTIME_ERROR'
            : 'SMOKE_OK',
      external,
      errors,
      localErrors,
      screenshotSha256: hash(screenshot),
    }
  } finally {
    await context.close()
  }
}

export async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    total: 0,
    invalid: [],
    sample: [],
    failures: [],
  }
  let browser
  try {
    const catalog = {}
    for (const prefix of ['internal', 'automated', 'reconstructed', 'rebuilt'])
      Object.assign(
        catalog,
        JSON.parse(await readFile(root + '/server/' + prefix + 'PreviewCatalog.json', 'utf8')),
      )
    const rows = await scan(async (p) => (await (await request(p)).json()).data)
    report.total = rows.length
    const valid = rows.filter((row) => {
      if (validBinding(row, catalog[row.slug])) return true
      report.invalid.push(row.slug)
      return false
    })
    if (report.invalid.length) report.failures.push('INVALID_BINDINGS')
    browser = await chromium.launch({
      args: ['--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=<-loopback>'],
    })
    for (const row of pickSample(valid, Math.floor(Date.now() / 86400000))) {
      try {
        const result = await inspect(browser, row, catalog[row.slug])
        report.sample.push(result)
        if (!['SMOKE_OK', 'LIMITED_EXTERNAL'].includes(result.status))
          report.failures.push(result.status)
      } catch (error) {
        const status = safeCode(error)
        report.sample.push({ slug: row.slug, status })
        report.failures.push(status)
        if (halted) break
      }
    }
  } catch (error) {
    report.failures.push(safeCode(error))
  } finally {
    await browser?.close()
    const limited = report.sample.filter((x) => x.status === 'LIMITED_EXTERNAL').length
    const ok = report.sample.filter((x) => x.status === 'SMOKE_OK').length
    const summary =
      [
        '## 공개 예제 정기 점검',
        '목록 ' +
          report.total +
          '건 · 연결 오류 ' +
          report.invalid.length +
          '건 · 브라우저 표본 ' +
          report.sample.length +
          '건 · 기본 검사 통과 ' +
          ok +
          '건 · 외부 의존으로 확인 제한 ' +
          limited +
          '건',
        '실제 동작 일치 여부는 판정하지 않습니다. 외부 요청은 차단하고 하위 파일은 배포 커밋에서 읽습니다.',
        ...report.invalid.map((s) => '- ' + s + ' INVALID_BINDING'),
        ...report.sample
          .filter((x) => x.status !== 'SMOKE_OK')
          .map((x) => '- ' + x.slug + ' ' + x.status),
        ...new Set(report.failures),
      ].join('\n') + '\n'
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary)
    process.stdout.write(summary)
    await writeFile('public-runtime-audit.json', JSON.stringify(report, null, 2))
    if (report.failures.length) process.exitCode = 1
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await main()
