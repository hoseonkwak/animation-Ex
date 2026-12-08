import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { parse } from '@babel/parser'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const dataSvg = (body, width = 640, height = 360) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  ).replaceAll("'", '%27')

export function offlineControlImage(url) {
  if (/owl-login-arm/.test(url))
    return dataSvg(
      '<path d="M4 65V20Q4 0 20 0T36 20V65" fill="#276a91"/><path d="m8 20 10 20M22 15l9 25" stroke="#8dc8dc" stroke-width="3"/>',
      40,
      65,
    )
  if (/owl-login/.test(url))
    return dataSvg(
      '<path d="M15 108V52L30 8l40 24h70l40-24 16 44v56" fill="#276a91"/><circle cx="72" cy="61" r="30" fill="#c9e7ee"/><circle cx="139" cy="61" r="30" fill="#c9e7ee"/><circle cx="76" cy="62" r="10" fill="#152d4d"/><circle cx="135" cy="62" r="10" fill="#152d4d"/><path d="m95 78 11 15 11-15" fill="#f3bd62"/>',
      211,
      108,
    )
  if (/wood|leather|pattern/.test(url))
    return dataSvg(
      '<rect width="120" height="120" fill="#8c6641"/><path d="M0 15q60 25 120 0M0 40q60-25 120 0M0 70q60 25 120 0M0 100q60-25 120 0" fill="none" stroke="#63472f" stroke-width="3"/>',
      120,
      120,
    )
  if (/avatar|carl|sender|profile/.test(url))
    return dataSvg(
      '<rect width="160" height="160" fill="#dce5f8"/><circle cx="80" cy="58" r="30" fill="#5c72ad"/><path d="M20 160v-22c0-60 120-60 120 0v22" fill="#344878"/>',
      160,
      160,
    )
  if (/christmas|card|santa/.test(url))
    return dataSvg(
      '<rect width="360" height="240" fill="#e4f4e9"/><path d="m180 20-75 80h35l-60 65h75v45h50v-45h75l-60-65h35Z" fill="#257d5d"/><circle cx="160" cy="104" r="8" fill="#f3c567"/><circle cx="205" cy="148" r="8" fill="#e97676"/>',
      360,
      240,
    )
  return dataSvg(
    '<rect width="640" height="360" fill="#dce5f8"/><circle cx="510" cy="75" r="38" fill="#f5c96f"/><path d="m0 290 150-135 140 95 135-120 215 160v70H0" fill="#7691b5"/><path d="m0 330 220-100 180 90 240-80v120H0" fill="#455c87"/>',
  )
}

const nativeSymbols = `html,body{margin:0}body{font-family:system-ui,sans-serif}i[class],label.fa,.fa,[class^="icon-"]{font-family:system-ui,sans-serif!important;font-style:normal!important}.fa-envelope:before{content:"✉"!important}.fa-asterisk:before{content:"✱"!important}.fa-plus:before{content:"+"!important}.fa-times:before{content:"×"!important}.icon-ok:before,.fa-check:before{content:"✓"!important}.fa-spinner:before{content:"◌"!important}.fa-twitter:before{content:"↗"!important}.fa-chevron-right:before{content:"›"!important}.fa-chevron-left:before{content:"‹"!important}`

function localSampleMap($card) {
  $card.find('.card__map__inner').each(function () {
    this.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" role="img" aria-label="실제 지도가 아닌 로컬 샘플 경로"><rect width="320" height="240" fill="#e8edf5"/><path d="M0 50h320M0 110h320M0 180h320M60 0v240M130 0v240M230 0v240" stroke="#fff" stroke-width="14"/><path d="M60 180h70V50h100" stroke="#7255b1" stroke-width="7" fill="none"/><circle cx="60" cy="180" r="10" fill="#7255b1"/><circle cx="230" cy="50" r="10" fill="#e77660"/><rect y="208" width="320" height="32" fill="#fff"/><text x="160" y="230" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#29364d">샘플 경로 · 실제 지도 아님</text></svg>'
    this.dataset.localSample = 'true'
  })
}

function repairMapFunction(html) {
  let changed = 0
  const result = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
    if (/\bsrc=/.test(attrs) || !code.includes('function initMap($card)')) return tag
    const ast = parse(code, { sourceType: 'script' }),
      matches = []
    function walk(node) {
      if (!node || typeof node !== 'object') return
      if (node.type === 'FunctionDeclaration' && node.id?.name === 'initMap') matches.push(node)
      for (const [key, value] of Object.entries(node)) {
        if (['start', 'end', 'loc', 'extra'].includes(key)) continue
        if (Array.isArray(value)) value.forEach(walk)
        else if (value && typeof value === 'object') walk(value)
      }
    }
    walk(ast)
    if (matches.length !== 1) throw Error('CARD_LOCAL_MAP_TARGET_CHANGED')
    const node = matches[0],
      replacement = localSampleMap
        .toString()
        .replace('localSampleMap', 'initMap')
        .replace(/\r?\n/g, '\n')
    changed++
    return `<script${attrs}>${code.slice(0, node.start)}${replacement}${code.slice(node.end)}</script>`
  })
  if (changed !== 1) throw Error('CARD_LOCAL_MAP_SOURCE_CHANGED')
  return result.replace('<html ', '<html ng-csp="no-unsafe-eval" ')
}

export function repairOfflineControlsHtml(html, plan, prefix) {
  if (!html.includes(plan.sourceGuard)) throw Error('OFFLINE_CONTROL_SOURCE_CHANGED')
  const observations = { removedScripts: [], removedStyles: [], sampleResources: [] }
  let output = plan.localSampleMap ? repairMapFunction(html) : html
  let jqueryInserted = false
  output = output.replace(
    /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (_tag, url) => {
      if (/jquery(?:[.-]|\/)|jquery[.]min[.]js/i.test(url) && !jqueryInserted) {
        jqueryInserted = true
        return `<script src="${prefix}/__offline_controls__/jquery.min.js"></script>`
      }
      if (plan.localSampleMap && /angular[.]min[.]js/.test(url))
        return `<script src="${prefix}/__offline_controls__/angular.min.js"></script>`
      observations.removedScripts.push(url)
      return ''
    },
  )
  output = output.replace(/<link\b[^>]*>/gi, (tag) => {
    if (/\brel=["']stylesheet["']/i.test(tag)) {
      observations.removedStyles.push(tag)
      return ''
    }
    return tag
  })
  output = output.replace(/@import\s+(?:url\([^;]+\)|["'][^"']+["'])\s*;/gi, '')
  output = output.replace(/@font-face\s*\{[^{}]*\}/gi, '')
  const sample = (url) => {
    observations.sampleResources.push(url)
    return offlineControlImage(url)
  }
  const repairCss = (css) =>
    css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (rule, _quote, url) => {
      if (/^(?:data:|#)/i.test(url)) return rule
      return `url("${sample(url)}")`
    })
  output = output.replace(
    /<style\b([^>]*)>([\s\S]*?)<\/style>/gi,
    (_tag, attrs, css) => `<style${attrs}>${repairCss(css)}</style>`,
  )
  output = output.replace(
    /(<img\b[^>]*\bsrc=)(["'])([^"']+)\2/gi,
    (_tag, before, quote, url) => `${before}${quote}${sample(url)}${quote}`,
  )
  if (plan.localSampleMap)
    output = output.replace(
      /(["'])(https?:\/\/[^"']+\.(?:jpg|jpeg|png)(?:\?[^"']*)?)\1/gi,
      (_tag, quote, url) => `${quote}${sample(url)}${quote}`,
    )
  let extraStyle = ''
  if (plan.pointerChristmas)
    extraStyle =
      'body{perspective:none;transform-style:flat}.wrap{perspective:1000px}#button{transform:none;position:relative;z-index:10;isolation:isolate;touch-action:manipulation}'
  output = output.replace(
    '</head>',
    `<style data-offline-controls="v2">${nativeSymbols}${extraStyle}</style></head>`,
  )
  return { html: output, observations, jqueryRequired: jqueryInserted }
}

export async function prepareOfflineControlsV2({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/internal-preview-catalog'),
  baseCatalog,
}) {
  const catalog = baseCatalog ?? JSON.parse(await readFile(path.join(baseStage, 'catalog.json')))
  const acquisition = JSON.parse(
    await readFile(path.resolve(root, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json')),
  )
  const output = {},
    moduleSha256 = digest(
      (await readFile(new URL(import.meta.url), 'utf8')).replaceAll('\r\n', '\n'),
    )
  for (const plan of plans.filter((item) => item.offlineControlsRepair)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepair
    const source = acquisition.items.find(
      (item) => item.slug === plan.slug && item.status === 'acquired',
    )
    if (
      !source ||
      digest(JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 })))) !==
        plan.sourceSignature
    )
      throw Error('OFFLINE_CONTROL_SOURCE_SIGNATURE_CHANGED')
    for (const file of source.files) {
      const bytes = await readFile(
        path.join(root, '.wrangler/self-hosted-raw-pilot', plan.slug, 'files', file.path),
      )
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_SOURCE_FILE_CHANGED')
    }
    if (
      !base ||
      plan.kind !== 'adapted-original' ||
      digest(JSON.stringify(base.hashes)) !== plan.baseArtifactSha256 ||
      base.version !== plan.baseVersion
    )
      throw Error('OFFLINE_CONTROL_BASE_CHANGED')
    if (repair.moduleSha256 !== moduleSha256) throw Error('OFFLINE_CONTROL_MODULE_CHANGED')
    const version = digest(JSON.stringify({ policy: 'offline-controls-v2', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (file.path === '/RECONSTRUCTION.json') continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsHtml(next.toString(), repair, prefix)
        next = Buffer.from(repaired.html)
        observations = repaired.observations
        if (repaired.jqueryRequired) {
          const lib = await readFile(
            path.join(root, 'content/reconstruction-dependencies/jquery-2.1.3/jquery.min.js'),
          )
          if (digest(lib) !== repair.jquerySha256) throw Error('OFFLINE_JQUERY_CHANGED')
          await write('/__offline_controls__/jquery.min.js', lib)
          const license = await readFile(
            path.join(root, 'content/reconstruction-dependencies/jquery-2.1.3/LICENSE.txt'),
          )
          if (digest(license) !== repair.jqueryLicenseSha256)
            throw Error('OFFLINE_JQUERY_LICENSE_CHANGED')
          await write('/__offline_controls__/JQUERY-LICENSE.txt', license)
        }
        if (repair.localSampleMap) {
          const lib = await readFile(
            path.join(root, 'content/reconstruction-dependencies/angular-1.3.14/angular.min.js'),
          )
          if (digest(lib) !== repair.angularSha256) throw Error('OFFLINE_ANGULAR_CHANGED')
          await write('/__offline_controls__/angular.min.js', lib)
          const license = await readFile(
            path.join(root, 'content/reconstruction-dependencies/angular-1.3.14/LICENSE.txt'),
          )
          if (digest(license) !== repair.angularLicenseSha256)
            throw Error('OFFLINE_ANGULAR_LICENSE_CHANGED')
          await write('/__offline_controls__/ANGULAR-LICENSE.txt', license)
        }
      }
      await write(file.path, next)
    }
    await write(
      '/RECONSTRUCTION.json',
      JSON.stringify(
        { decision: 'D-080', plan, observations, externalExecutionDependencies: false },
        null,
        2,
      ) + '\n',
    )
    output[plan.slug] = {
      ...base,
      reconstruction: plan,
      version,
      hashes,
      files: hashes.map((file) => file.path),
      origins: [],
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: { ...base.provenance, reconstruction: plan },
    }
  }
  return output
}
