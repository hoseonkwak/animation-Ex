/* global document, innerWidth, innerHeight, getComputedStyle */
import { Buffer } from 'node:buffer'
import process from 'node:process'
import console from 'node:console'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { isGenericExampleTitle } from '../src/shared/codeClassification.ts'
import { format } from 'prettier'

const hash = (b) => createHash('sha256').update(b).digest('hex')
const root = path.resolve(import.meta.dirname, '..')
process.chdir(root)
const staging = '.wrangler/rebuild-verified'
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const rows = json(process.env.REBUILD_INPUT || '.wrangler/rebuild-live.json').rows
const hold = json('server/reviewedQualityHold.json')
const labels = {
  gallery: '갤러리',
  dashboard: '대시보드',
  modal: '모달',
  slider: '슬라이더',
  form: '폼',
  navigation: '내비게이션',
  loading: '로딩',
  button: '버튼',
  card: '카드',
  text: '텍스트',
  background: '배경',
  image: '이미지',
  graphics: '그래픽·아트',
  hero: '히어로',
}
const base = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const put = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, data)
}
function bundle(item) {
  const { slug, canonicalUrl, title, html, css, js = '', section, reason } = item
  const input = rows.find((x) => x.slug === slug)
  const repair =
    slug === 'pen-01mb0dz16rwszagxqwtrbnp1y3' &&
    input?.hosting_version === 'df4f9f40847e80561c3a' &&
    input.version === 4 &&
    input.runtime_verified === 1 &&
    input.entry_status === 'published' &&
    input.hosting_state === 'published' &&
    input.candidate_status === 'approved' &&
    !input.quality_policy &&
    input.cv === input.version
  const row = repair ? { ...input, hosting_failure: 'SNAPSHOT_LEGACY_REFERER_REQUIRED' } : input
  const held =
    row?.quality_policy === hold.policyId &&
    row.cv === row.version - 1 &&
    row.candidate_status === 'approved' &&
    hold.items.some(
      (x) => x.slug === slug && x.canonicalUrl === canonicalUrl && x.previousTitle === row.title,
    )
  assert(
    row &&
      /^pen-[a-z0-9]{26}$/.test(slug) &&
      row.canonical_url === canonicalUrl &&
      (repair ||
        (row.entry_status === 'draft' &&
          row.hosting_state === 'blocked' &&
          (held ||
            (!row.quality_policy &&
              row.candidate_status === 'analyzing' &&
              row.cv === row.version)))) &&
      row.license_code === 'MIT',
  )
  assert(
    labels[section] &&
      !isGenericExampleTitle(title) &&
      /[가-힣]/.test(title) &&
      !/[<>&]/.test(title),
    title,
  )
  assert(html && css && !/<(?:iframe|object|embed|script|base)\b/i.test(html))
  const sourceSignature = hash(JSON.stringify([html, css, js]))
  const notice =
    '출처에 소개된 기법을 새 코드로 재구성했습니다. 원본 화면과의 동일성은 검증하지 않았습니다.'
  const meta = {
    decision: 'D-080',
    kind: 'authored',
    sourceCodeCopied: false,
    referenceStatus: 'not-verified',
    sourceCanonicalUrl: canonicalUrl,
    sourceSignature,
    sourceCreator: row.creator_name,
    article: row.article,
    originalFailure: row.hosting_failure,
    title,
    reason: reason === row.hosting_failure ? title : reason,
  }
  const files = {
    '/index.html':
      '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      title +
      '</title><link rel="stylesheet" href="./main.css"></head><body>' +
      html +
      (js ? '<script src="./main.js"></script>' : '') +
      '</body></html>',
    '/main.css': css,
    ...(js ? { '/main.js': js } : {}),
    '/LICENSE.txt': fs.readFileSync('scripts/rebuild-license.txt', 'utf8').replaceAll('\r\n', '\n'),
    '/RECONSTRUCTION.json': JSON.stringify(meta, null, 2),
  }
  const manifest = Object.entries(files).map(([path, data]) => ({
    path,
    sha256: hash(data),
    bytes: Buffer.byteLength(data),
  }))
  const artifactSha256 = hash(JSON.stringify(manifest)),
    version = artifactSha256.slice(0, 20)
  return {
    files,
    record: {
      version,
      title,
      section,
      label: labels[section],
      canonicalUrl,
      entryDocument: 'index',
      origins: [],
      files: Object.keys(files),
      failureCode: row.hosting_failure,
      ...(held ? { reviewPolicy: hold.policyId } : {}),
      reconstruction: {
        kind: 'authored',
        referenceStatus: 'not-verified',
        label: '재구성 예제',
        notice,
      },
      publicationProof: {
        commit: base,
        sourceCandidateVersion: row.version,
        sourceSignature,
        artifactSha256,
        files: manifest,
      },
    },
  }
}
async function check(browser, item, record, files, width, height, run, dir) {
  const ctx = await browser.newContext({ viewport: { width, height } })
  const origin = 'http://127.0.0.1:41881',
    prefix = origin + '/runtime/' + item.slug + '/' + record.version + '/',
    errors = [],
    loaded = new Set()
  const policy = internalPreviewPolicy(prefix, [])
  assert(
    policy.length < 8192 &&
      policy.includes('sandbox allow-scripts') &&
      !policy.includes('allow-same-origin'),
  )
  try {
    await ctx.route('**/*', async (r) => {
      const u = r.request().url()
      if (u === origin + '/')
        return r.fulfill({
          contentType: 'text/html',
          body:
            '<style>*{margin:0;border:0}iframe{display:block;width:100vw;height:100vh}</style><iframe sandbox="allow-scripts" src="' +
            prefix +
            'index.html"></iframe>',
        })
      const key = '/' + u.slice(prefix.length)
      if (!u.startsWith(prefix) || !Object.hasOwn(files, key)) {
        errors.push('unexpected request')
        return r.abort()
      }
      loaded.add(key)
      return r.fulfill({
        headers: { 'content-security-policy': policy },
        contentType: key.endsWith('html')
          ? 'text/html; charset=utf-8'
          : key.endsWith('js')
            ? 'text/javascript; charset=utf-8'
            : 'text/css; charset=utf-8',
        body: files[key],
      })
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(4500)
    page
      .on('pageerror', (e) => errors.push(e.message))
      .on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
    page.on('requestfailed', () => errors.push('resource failed'))
    await page.goto(origin + '/')
    const frame = page.frames()[1]
    assert(frame && (await frame.evaluate(() => globalThis.origin === 'null')))
    const captures = []
    async function shot() {
      const box = await frame.evaluate(() => ({
        width: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth),
        height: document.body.getBoundingClientRect().height,
        children: document.body.childElementCount,
        viewport: [innerWidth, innerHeight],
      }))
      assert(
        box.width <= width &&
          box.children > 0 &&
          box.viewport[0] === width &&
          box.viewport[1] === height,
        JSON.stringify(box),
      )
      const png = await page.screenshot()
      put(dir + '/' + width + '-' + run + '-' + captures.length + '.png', png)
      captures.push({ sha256: hash(png), png })
    }
    await page.waitForTimeout(220)
    await shot()
    await page.waitForTimeout(680)
    await shot()
    const button = frame.locator('button:visible').first()
    if (item.expected) {
      assert(await button.count(), 'missing interactive control')
      assert.equal(
        await frame.locator(item.expected.selector).count(),
        0,
        'expected state already active before action',
      )
    }
    let action = 'pointer'
    if (item.html.includes('스크롤 연습')) {
      await frame.locator('article').first().hover()
      await page.mouse.wheel(0, 275)
      action = 'wheel'
    } else if (await button.count()) {
      await button.click()
      action = 'click'
    } else {
      await page.mouse.move(width * 0.65, height * 0.45, { steps: 8 })
    }
    await page.waitForTimeout(460)
    if (item.expected) {
      await page.mouse.move(0, 0)
      const actual = await frame
        .locator(item.expected.selector)
        .evaluate((el) => getComputedStyle(el).getPropertyValue('display'))
      assert.notEqual(actual, 'none')
      assert.equal(await frame.locator(item.expected.selector).count(), 1)
    }
    await shot()
    if (item.slug === 'pen-01mb0dz16rwszagxqwtrbnp1y3') {
      for (const name of ['신청', '취소']) {
        await frame.getByRole('button', { name, exact: true }).click()
        await frame.locator('article button:focus').waitFor({ timeout: 2000 })
        await frame
          .locator('output')
          .filter({ hasText: name === '신청' ? '신청 완료' : '취소' })
          .waitFor({ timeout: 2000 })
        assert.equal(
          await frame.locator('output').innerText(),
          name === '신청' ? '신청 완료' : '취소',
        )
        if (name === '신청') await button.click()
      }
    }
    if (item.title.includes('높이 다시 측정')) {
      await button.click()
      await page.waitForTimeout(480)
      await shot()
    }
    assert.deepEqual(errors, [])
    for (const k of Object.keys(files).filter((k) => /\.(html|css|js)$/.test(k)))
      assert(loaded.has(k))
    const pictures = captures.map((c) => PNG.sync.read(c.png).data)
    const pixels = pictures.slice(1).map((p) => {
      let n = 0
      for (let i = 0; i < p.length; i += 4)
        if (
          Math.abs(p[i] - pictures[0][i]) +
            Math.abs(p[i + 1] - pictures[0][i + 1]) +
            Math.abs(p[i + 2] - pictures[0][i + 2]) >
          40
        )
          n++
      return n
    })
    assert(Math.max(...pixels) > 80, 'no visible change ' + pixels)
    if (item.expected) assert(pixels[1] > 80, 'no visible change after click')
    return {
      width,
      height,
      run,
      action,
      ...(item.expected ? { checkedSelector: item.expected.selector } : {}),
      errors,
      overflow: false,
      sandbox: 'allow-scripts',
      pixels,
      hashes: captures.map((c) => c.sha256),
    }
  } finally {
    await ctx.close()
  }
}
const items = []
for (const name of process.argv.slice(2)) {
  assert(
    [
      'layouts',
      'dependencies',
      'reference',
      'recovery',
      'cssirl',
      'bramus',
      'smashing',
      'evening-css',
      'evening-sm',
      'evening-dev',
      'dec24-css',
      'dec25-css',
      'dec25-motion',
      'dec26-css',
      'dec27-motion',
      'dec27-layout',
      'dec27-art',
      'dec28-motion',
      'dec28-layout',
      'dec28-art',
      'dec28-grid',
      'dec29-motion',
      'dec29-layout',
      'dec29-art',
      'dec30-motion',
      'dec30-layout',
      'dec30-art',
      'dec31-motion',
      'dec31-layout',
      'dec31-art',
      'jan01-motion',
      'jan01-layout',
      'jan01-art',
      'jan02-motion',
      'jan02-layout',
      'jan02-art',
      'dec24-motion',
      'dec24-sm',
      'dec24-dev',
      'dec23-css',
      'dec23-motion',
      'dec23-sm',
    ].includes(name),
  )
  items.push(
    ...(await import('./rebuild-' + name + '.mjs')).examples.filter(
      (item) =>
        !process.env.REBUILD_SLUGS || process.env.REBUILD_SLUGS.split(',').includes(item.slug),
    ),
  )
}
assert(items.length && new Set(items.map((x) => x.slug)).size === items.length)
const selected = [...items]
const browser = await chromium.launch()
const failures = []
async function worker() {
  while (items.length) {
    const item = items.shift()
    try {
      const { record, files } = bundle(item),
        dir = staging + '/' + item.slug + '/' + record.version
      const proof = {
        slug: item.slug,
        version: record.version,
        canonicalUrl: item.canonicalUrl,
        sourceSignature: record.publicationProof.sourceSignature,
        artifactSha256: record.publicationProof.artifactSha256,
        originalComparison: 'not-verified',
        visual: 'not-applicable',
        checks: [],
      }
      for (const run of [1, 2])
        for (const [w, h] of [
          [1280, 800],
          [390, 844],
        ])
          proof.checks.push(await check(browser, item, record, files, w, h, run, dir))
      const png = fs.readFileSync(dir + '/1280-1-1.png')
      proof.thumbnailSha256 = hash(png)
      record.publicationProof.proofSha256 = hash(JSON.stringify(proof))
      for (const [key, data] of Object.entries(files))
        put('public/runtime/' + item.slug + '/' + record.version + key, data)
      put('public/self-hosted-thumbnails/' + item.slug + '-' + record.version + '.png', png)
      put(dir + '/pass.json', JSON.stringify({ proof, record }))
      console.log('PASS', item.title)
    } catch (e) {
      failures.push({ slug: item.slug, title: item.title, error: e.message })
      console.error('HOLD', item.title, e.message)
    }
  }
}
try {
  await Promise.all(Array.from({ length: 4 }, worker))
} finally {
  await browser.close()
}
put(staging + '/failures-' + process.argv.slice(2).join('-') + '.json', JSON.stringify(failures))
if (failures.length) process.exitCode = 1
const catalogPath = 'server/rebuiltPreviewCatalog.json',
  proofPath =
    '../../docs/evidence/REBUILT_PREVIEWS_' +
    new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10) +
    '.json'
const catalog = json(catalogPath),
  proofs = fs.existsSync(proofPath) ? json(proofPath) : {}
for (const item of selected) {
  if (failures.some((x) => x.slug === item.slug)) continue
  const { record } = bundle(item)
  const saved = json(staging + '/' + item.slug + '/' + record.version + '/pass.json')
  catalog[item.slug] = saved.record
  proofs[item.slug] = saved.proof
}
for (const [file, value] of [
  [catalogPath, catalog],
  [proofPath, proofs],
])
  put(file, await format(JSON.stringify(value), { parser: 'json', printWidth: 100 }))
