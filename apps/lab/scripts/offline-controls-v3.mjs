import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsHtml } from './offline-controls-v2.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/* The source styles supply the animation. Only unavailable icon-font shapes become native samples. */
const symbols = `.material-icons{font-family:system-ui,sans-serif!important;font-style:normal}.icon-twitter:before{content:"↗"!important}.icon-instagram:before{content:"◎"!important}.icon-github:before{content:"⌘"!important}.fa-facebook:before{content:"f"!important}.fa-google-plus:before{content:"+"!important}`

/* global document */
function keepLocalExampleLinks() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href^="#"],a[href=""]')
    if (!link || event.defaultPrevented) return
    const fragment = link.getAttribute('href').slice(1)
    event.preventDefault()
    const target = fragment ? document.getElementById(fragment) : null
    if (target) target.scrollIntoView({ block: 'start' })
  })
}

function ownMaskSprite(kind) {
  const shapes = {
    cloud:
      '<path d="M15 75a18 18 0 0 1 0-36 27 27 0 0 1 51-7 22 22 0 0 1 8 43Z" fill="white"/><rect x="100" y="55" width="100" height="45" fill="white"/>',
    apple:
      '<path d="M50 29C25 8 4 39 17 69c6 15 22 22 33 16 11 6 27-1 33-16C96 39 75 8 50 29Z" fill="white"/><path d="M50 25Q43 5 68 9Q68 24 50 25Z" fill="white"/><ellipse cx="159" cy="52" rx="12" ry="23" fill="white"/>',
    robot:
      '<path d="M18 24h64v59H18Zm12 18v13h13V42Zm27 0v13h13V42ZM35 68v5h30v-5Z" fill="white" fill-rule="evenodd"/><path d="M48 24V10h4v14M8 40h10v29H8m74-29h10v29H82" fill="white"/><rect x="110" y="40" width="80" height="14" fill="white"/>',
  }
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">${shapes[kind]}</svg>`,
    )
  )
}

export function repairOfflineControlsV3Html(html, repair, prefix, files = []) {
  const removedInlineScripts = []
  let prepared = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
    if (/\bsrc=/.test(attrs)) return tag
    const sha = digest(code.replaceAll('\r\n', '\n'))
    if (!(repair.removeInlineScriptHashes ?? []).includes(sha)) return tag
    removedInlineScripts.push(sha)
    return ''
  })
  if (removedInlineScripts.length !== (repair.removeInlineScriptHashes ?? []).length)
    throw Error('OFFLINE_INLINE_SCRIPT_TARGET_CHANGED')
  prepared = prepared.replace(
    /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|["'][^"']+["'])\s*[^;]*;/gi,
    '',
  )
  if (repair.sampleMaskIcons)
    prepared = prepared
      .replace(
        /https:\/\/s3-us-west-2[.]amazonaws[.]com\/s[.]cdpn[.]io\/79\/mask-icons-(cloud_2|apple|robot)[.]svg/g,
        (_url, kind) => ownMaskSprite(kind === 'cloud_2' ? 'cloud' : kind),
      )
      .replaceAll('mask-composite: source-out', 'mask-composite: subtract')
      .replaceAll('mask-composite: source-over', 'mask-composite: add')
      .replaceAll('mask-composite: xor', 'mask-composite: exclude')
  const protectedTags = []
  const protectedHtml = prepared.replace(/<(?:link|script)\b[^>]*>(?:\s*<\/script>)?/gi, (tag) => {
    const url = tag.match(/\b(?:href|src)=["']([^"']+)["']/)?.[1]
    const file = url?.startsWith(prefix + '/') ? url.slice(prefix.length) : null
    if (
      !file ||
      !files.includes(file) ||
      /\/(?:__codepen_assets__|__dynamic_assets__)\//.test(file)
    )
      return tag
    protectedTags.push(tag)
    return `<!--OFFLINE_V3_KEEP_${protectedTags.length - 1}-->`
  })
  const result = repairOfflineControlsHtml(protectedHtml, repair, prefix)
  let output = result.html.replace(
    /<!--OFFLINE_V3_KEEP_(\d+)-->/g,
    (_tag, index) => protectedTags[+index],
  )
  if (repair.materialIcons) {
    const icons = {
      attach_file: '⌁',
      settings: '⚙',
      refresh: '↻',
      search: '⌕',
      explore: '◇',
      public: '◎',
      autorenew: '⟳',
      add: '+',
    }
    output = output.replace(/<i class="material-icons">([^<]+)<\/i>/g, (tag, name) =>
      icons[name] ? `<i class="material-icons" aria-label="${name}">${icons[name]}</i>` : tag,
    )
  }
  if (repair.sampleCubeFaces)
    output = output.replace(
      /<svg viewBox="0 0 85 85">[\s\S]*?<\/svg>/g,
      '<svg viewBox="0 0 85 85" aria-label="직접 그린 샘플 기호"><circle cx="42.5" cy="42.5" r="29" fill="none" stroke="currentColor" stroke-width="4"/><path d="M22 42.5h41M42.5 22v41" fill="none" stroke="currentColor" stroke-width="4"/></svg>',
    )
  output = output.replace(
    '</head>',
    `<style data-offline-controls="v3">${symbols}${repair.layoutCss ?? ''}</style></head>`,
  )
  output = output.replace(
    '</body>',
    `<script>(${keepLocalExampleLinks.toString().replace(/\r?\n/g, '\n')})();</script></body>`,
  )
  return {
    ...result,
    html: output,
    observations: {
      ...result.observations,
      protectedLocalResources: protectedTags.length,
      materialIcons: !!repair.materialIcons,
      sampleCubeFaces: !!repair.sampleCubeFaces,
      sampleMaskIcons: !!repair.sampleMaskIcons,
      removedInlineScripts,
      emptyLinkNavigationDisabled: true,
    },
  }
}

export async function prepareOfflineControlsV3({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV3)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV3
    if (plan.sourceCanonicalUrl !== base?.canonicalUrl)
      throw Error('OFFLINE_V3_CANONICAL_SOURCE_CHANGED')
    const baseRepairSha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v2.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (baseRepairSha !== repair.frozenBaseRepairSha256)
      throw Error('OFFLINE_V3_BASE_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v3', plan })).slice(0, 20),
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
        const repaired = repairOfflineControlsV3Html(
          next.toString(),
          repair,
          prefix,
          repair.preserveResourcePaths ?? [],
        )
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
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified.\n',
        )
      await write(file.path, next)
    }
    await write(
      '/RECONSTRUCTION.json',
      JSON.stringify(
        {
          decision: 'D-080',
          kind: plan.kind,
          referenceStatus: plan.referenceStatus,
          sourceCanonicalUrl: base.canonicalUrl,
          sourceSignature: plan.sourceSignature,
          plan,
          observations,
          externalExecutionDependencies: false,
        },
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
