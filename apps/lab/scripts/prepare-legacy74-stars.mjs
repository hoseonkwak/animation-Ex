/* global document, window, console */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { URL, fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { chromium, expect } from '@playwright/test'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'
import { prepareLegacy74Controls } from './prepare-legacy74-controls.mjs'

const slug = 'pen-01m9csqtmrf51821e99z2ky5vf'
const sourceRoot = 'content/legacy74-reconstructions'
const proofName = 'SELF_HOSTED_LEGACY74_STARS_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const runtime = `/* global document, window */
const canvas=document.querySelector('canvas'),context=canvas.getContext('2d');
const fraction=value=>value-Math.floor(value);
const stars=Array.from({length:210},(_,i)=>({x:fraction(Math.sin(i*1337.1+1.7)*21231),y:fraction(Math.sin(i*817.3+3.9)*38127),size:1.8+fraction(Math.sin(i*17.1)*9871)*2.5,layer:i%3}));
let width=1,height=1,positions=[],paint=0;
function draw(){const scale=window.devicePixelRatio||1;context.setTransform(scale,0,0,scale,0,0);context.fillStyle='#050a13';context.fillRect(0,0,width,height);const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight),progress=window.scrollY/max;positions=stars.map(star=>({x:star.x*width,y:(star.y*height+progress*[100,200,300][star.layer])%height,layer:star.layer}));stars.forEach((star,i)=>{const point=positions[i];context.save();context.translate(point.x,point.y);context.fillStyle=['#a8b6d1','#d8e4f8','#ffffff'][star.layer];context.beginPath();for(let corner=0;corner<10;corner++){const radius=corner%2?star.size*.42:star.size,angle=corner*Math.PI/5-Math.PI/2;const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;if(corner===0)context.moveTo(x,y);else context.lineTo(x,y)}context.closePath();context.fill();context.restore()});canvas.dataset.paint=String(++paint)}
function resize(){width=window.innerWidth;height=window.innerHeight;canvas.width=Math.round(width*(window.devicePixelRatio||1));canvas.height=Math.round(height*(window.devicePixelRatio||1));draw()}
window.addEventListener('resize',resize);window.addEventListener('scroll',draw,{passive:true});resize();
Object.defineProperty(window,'__legacy74Stars',{value:()=>Object.freeze({scrollY:window.scrollY,paint,positions:Object.freeze(positions.slice(0,3).map(point=>Object.freeze({...point})))}),writable:false,configurable:false});
`

export async function authorLegacy74Stars(root) {
  const inventory = JSON.parse(
    await fs.readFile(path.join(root, '.wrangler/conversion-74-2026-12-10/inventory.json'), 'utf8'),
  ).items
  const item = inventory.find((x) => x.slug === slug)
  const inputDirectory = path.join(
    root,
    '.wrangler/conversion-74-2026-12-10/diagnostic',
    slug,
    'manifests',
  )
  const names = await fs.readdir(inputDirectory),
    input = JSON.parse(await fs.readFile(path.join(inputDirectory, names[0]), 'utf8'))
  const sourceFiles = input.provenance.sourceFiles
  const directory = path.join(root, sourceRoot, slug)
  await fs.mkdir(directory, { recursive: true })
  const paragraphs = [
    '도시의 불빛을 지나 조금 더 어두운 하늘을 떠올려보세요. 화면을 내리면 서로 다른 거리에 있는 작은 별들이 다른 속도로 움직입니다.',
    '가까운 별의 움직임과 먼 별의 움직임을 비교해보세요. 세 겹의 작은 빛은 같은 방향으로 흐르지만 이동하는 거리는 서로 다릅니다.',
    '밤하늘을 바라볼 때는 서두를 필요가 없습니다. 짧은 문장 사이로 지나가는 별빛을 천천히 관찰해보세요.',
    '글을 읽는 동안에도 배경은 화면에 고정되어 있습니다. 문서는 위로 이동하고 별은 스크롤 진행률에 따라 조금씩 아래로 흐릅니다.',
    '크기와 밝기가 다른 별을 가까이서 살펴보세요. 이 장면의 별 모양과 배치는 외부 이미지 없이 새 Canvas 코드로 그렸습니다.',
    '끝까지 내려가면 각 레이어는 처음 위치에서 서로 다른 거리를 지나옵니다. 다시 위로 돌아가 같은 별의 위치를 비교할 수 있습니다.',
  ]
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>스크롤 속도가 다른 세 겹 별빛</title><link rel="stylesheet" href="main.css"></head><body><canvas aria-hidden="true"></canvas><main><header><small>재구성 예제</small><h1>세 겹의 별빛을 따라</h1><p>스크롤하며 별들의 서로 다른 이동 거리를 확인해보세요.</p></header>${[...paragraphs, ...paragraphs].map((p, i) => `<section><span class="number">${String(i + 1).padStart(2, '0')}</span><p>${p}</p></section>`).join('')}<footer>독립 제작: Kwak Motion Lab · MIT<br>원문 코드를 복사하지 않은 새 재구성입니다. 원본 화면과의 동일성은 검증하지 않았습니다.<br><a href="${item.source.canonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>`
  const css = `*{box-sizing:border-box}html{background:#050a13;color:#d3dce9;font-family:Arial,'Malgun Gothic',sans-serif}body{margin:0}canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}main{position:relative;z-index:1;width:min(280px,calc(100% - 70px));margin:auto;padding:35px 18px 70px;background:rgba(5,10,19,.72)}header{padding-bottom:35px;border-bottom:1px solid #8194b645}small{font-size:11px;color:#a0b3d5}h1{font-size:27px;line-height:1.4;letter-spacing:-.03em;font-weight:500;margin:20px 0}p{font-size:14px;line-height:1.8;margin:0}section{padding:45px 0}.number{display:block;font-size:10px;color:#7189b4;margin-bottom:18px}footer{font-size:11px;line-height:1.8;color:#94a5c0;padding-top:25px;border-top:1px solid #8194b645}a{color:#b7cbf1}@media(max-width:450px){main{width:calc(100% - 88px);padding-inline:16px}h1{font-size:25px}section{padding-block:40px}}`
  const files = []
  for (const [file, content, parser] of [
    ['/index.html', html, 'html'],
    ['/main.css', css, 'css'],
    ['/main.js', runtime, 'babel'],
  ]) {
    const text = await format(content, {
        ...(await resolveConfig(path.join(directory, file))),
        parser,
        endOfLine: 'lf',
      }),
      bytes = Buffer.from(text)
    await fs.writeFile(path.join(directory, file), bytes)
    files.push({ path: file, sha256: hash(bytes), bytes: bytes.length })
  }
  const plan = {
    slug,
    penId: item.preview.penId,
    title: '스크롤 속도가 다른 세 겹 별빛',
    kind: 'authored',
    author: 'Kwak Motion Lab',
    sourceCodeCopied: false,
    sourceCanonicalUrl: item.source.canonicalUrl,
    referenceCreator: item.source.creatorName,
    licenseCode: 'MIT',
    label: '재구성 예제',
    referenceStatus: 'not-verified',
    notice:
      '확보된 원문에서 확인한 세 겹 별빛 스크롤을 새 코드로 재제작했습니다. CSS random() 미지원으로 원본의 별이 보이지 않았으며 원본 화면과의 동일성은 검증하지 않았습니다.',
    basis:
      '공식 Raw200 원문에 흰색 star 요소, fixed 배치, scroll(root) 애니메이션과 세 이동거리100/200/300px가 존재합니다. 검증 환경에서 CSS random() 크기가0px이므로 독립seed·새별모양·Canvas좌표계로 시각동작을 재제작합니다.',
    sourceMaterials: sourceFiles.map((file) => ({
      sourceUrl: file.url,
      sourceSha256: file.sha256,
      observedPenUrl: item.source.canonicalUrl,
      title: '원문 별 배치와 스크롤 CSS',
      summary:
        'CSS random() 크기와 fixed 별 배치, 세 스크롤 이동거리 확인. 원문 코드는 재구성 패키지에 복사하지 않음.',
      referenceOnly: true,
      serviceAssetReuse: false,
    })),
    runtimeOrigins: [],
    semanticCheck:
      'Trusted root wheel changes actual per-layer star coordinates and the Canvas-only PNG. The original zero-sized stars remain an original validation failure.',
    diagnosticHook:
      'Read-only getter returns frozen scalar copies of the authored renderer positions. It does not change RNG, clock, positions or scrolling.',
    files,
    sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
  }
  await fs.writeFile(
    path.join(root, sourceRoot, 'STAR_PLAN.json'),
    JSON.stringify({ decision: 'D-080', items: [plan] }, null, 2) + '\n',
  )
  return plan
}

export async function prepareLegacy74Stars({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'STAR_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74StarsFeatureProofs(base, root) {
  const additional = JSON.parse(
    await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
  )
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== 4 ||
    additional.items.some((row) => row.slug !== slug) ||
    base.items.some((row) => row.slug === slug)
  )
    throw Error('INVALID_STARS_COMPANION_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function verify(root, stage, catalog) {
  const item = catalog[slug],
    origin = 'http://127.0.0.1:5177',
    plan = item.reconstruction
  for (const file of plan.files) {
    const bytes = await fs.readFile(path.join(root, sourceRoot, slug, file.path))
    expect(hash(bytes)).toBe(file.sha256)
    expect(bytes.length).toBe(file.bytes)
  }
  for (const file of item.hashes) {
    const bytes = await fs.readFile(path.join(stage, 'runtime', slug, item.version, file.path))
    expect(hash(bytes)).toBe(file.sha256)
    expect(bytes.length).toBe(file.bytes)
  }
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-independent-star-scroll-v1',
    referenceStatus: 'not-verified',
    visual: 'not-applicable',
    publication: 'not-published-awaiting-parent-common-gate',
    complete: false,
    metadataContracts: await auditOfflineControlsMetadata(stage, catalog, [plan]),
    items: [],
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin)
      if (url.pathname === '/host') {
        res.setHeader('content-type', 'text/html')
        res.end(
          `<style>body{margin:0}iframe{width:100%;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts" src="/runtime/${slug}/${item.version}/index.html"></iframe>`,
        )
        return
      }
      const prefix = `/runtime/${slug}/${item.version}`,
        file = url.pathname.slice(prefix.length)
      if (!url.pathname.startsWith(prefix + '/') || !item.files.includes(file))
        throw Error('NOT_ALLOWED')
      res.setHeader(
        'content-type',
        file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html',
      )
      res.setHeader('content-security-policy', internalPreviewPolicy(origin + prefix + '/', []))
      res.setHeader('access-control-allow-origin', '*')
      res.end(await fs.readFile(path.join(stage, url.pathname)))
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(5177, '127.0.0.1', resolve))
  const browser = await chromium.launch({ headless: true })
  try {
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ])
      for (const run of [1, 2]) {
        const context = await browser.newContext({ viewport: { width, height } }),
          page = await context.newPage(),
          errors = [],
          blockedRequests = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text())
        })
        await page.route('**/*', (route) => {
          const request = route.request()
          if (
            new URL(request.url()).origin === origin &&
            ['GET', 'HEAD'].includes(request.method())
          )
            return route.continue()
          blockedRequests.push(request.url())
          return route.abort()
        })
        const row = {
          slug,
          version: item.version,
          sourceSignature: plan.sourceSignature,
          artifactSha256: hash(JSON.stringify(item.hashes)),
          sourceCheckedAt: report.checkedAt,
          width,
          height,
          run,
          sandbox: 'allow-scripts',
          check: plan.semanticCheck,
          errors,
          blockedRequests,
          passed: false,
        }
        try {
          await page.goto(origin + '/host')
          const frame = page.frameLocator('iframe')
          await expect(frame.locator('h1')).toBeVisible()
          const read = () => frame.locator('canvas').evaluate(() => window.__legacy74Stars())
          const before = await read(),
            first = await page.locator('iframe').screenshot(),
            canvasBefore = await frame.locator('canvas').screenshot()
          await frame.locator('main').hover()
          await page.mouse.wheel(0, 520)
          await expect.poll(async () => (await read()).scrollY).toBeGreaterThan(400)
          const after = await read(),
            canvasAfter = await frame.locator('canvas').screenshot(),
            last = await page.locator('iframe').screenshot()
          expect(hash(canvasAfter)).not.toBe(hash(canvasBefore))
          // The renderer wraps stars at the viewport edge; compare forward modular displacement.
          const movements = after.positions.map(
            (point, i) => (point.y - before.positions[i].y + height) % height,
          )
          expect(movements.every((value) => value > 0)).toBe(true)
          expect(movements[1]).toBeGreaterThan(movements[0])
          expect(movements[2]).toBeGreaterThan(movements[1])
          expect(movements[1] / movements[0]).toBeCloseTo(2, 3)
          expect(movements[2] / movements[0]).toBeCloseTo(3, 3)
          row.firstCaptureSha256 = hash(first)
          row.afterCaptureSha256 = hash(last)
          row.observation = {
            before,
            after,
            movements,
            canvasBeforeSha256: hash(canvasBefore),
            canvasAfterSha256: hash(canvasAfter),
          }
          expect(row.afterCaptureSha256).not.toBe(row.firstCaptureSha256)
          row.geometry = await frame.locator('body').evaluate((el) => ({
            documentWidth: document.documentElement.scrollWidth,
            bodyWidth: el.scrollWidth,
            viewport: window.innerWidth,
            canvas: (() => {
              const r = document.querySelector('canvas').getBoundingClientRect()
              return { x: r.x, y: r.y, width: r.width, height: r.height }
            })(),
          }))
          row.overflow =
            row.geometry.documentWidth > width + 1 || row.geometry.bodyWidth > width + 1
          expect(row.overflow).toBe(false)
          expect(errors).toEqual([])
          expect(blockedRequests).toEqual([])
          const evidence = path.join(stage, 'evidence')
          await fs.mkdir(evidence, { recursive: true })
          for (const [name, bytes] of [
            ['first', first],
            ['after', last],
            ['canvas-first', canvasBefore],
            ['canvas-after', canvasAfter],
          ])
            await fs.writeFile(path.join(evidence, `${width}-${run}-${name}.png`), bytes)
          row.passed = true
        } catch (error) {
          row.failure = error.message
        }
        report.items.push(row)
        await context.close()
      }
    report.complete = report.items.every((row) => row.passed)
    await fs.writeFile(path.join(stage, 'BEHAVIOR.json'), JSON.stringify(report, null, 2) + '\n')
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/stars-stage')
  if (process.argv.includes('author')) await authorLegacy74Stars(root)
  const catalog = await prepareLegacy74Stars({ root, stage })
  await fs.writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  if (process.argv.includes('verify')) {
    const report = await verify(root, stage, catalog)
    console.log(
      JSON.stringify({
        complete: report.complete,
        passed: report.items.filter((row) => row.passed).length,
        total: report.items.length,
        failures: report.items.filter((row) => !row.passed).map((row) => row.failure),
      }),
    )
    if (!report.complete) process.exitCode = 1
  }
}
