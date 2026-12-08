import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { parse } from '@babel/parser'
import { repairOfflineControlsV4Html } from './offline-controls-v4.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const svgPaths = {
  home: 'M4 15 16 4l12 11M8 12v16h16V12M13 28V18h6v10',
  music:
    'M11 24V7l15-3v17M11 11l15-3M11 24a4 4 0 1 1-4-4 4 4 0 0 1 4 4Zm15-3a4 4 0 1 1-4-4 4 4 0 0 1 4 4Z',
  messages: 'M4 6h24v16H14l-8 6v-6H4ZM9 11h14M9 16h10',
  places: 'M16 29S5 18 5 12a11 11 0 0 1 22 0c0 6-11 17-11 17ZM20 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  bookmark: 'M8 3h16v26l-8-7-8 7Z',
}
const sampleIcon = (kind) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="' +
      svgPaths[kind] +
      '" fill="none" stroke="#172c36" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  )
export function repairOfflineControlsV6Html(html, repair, prefix, files = []) {
  let source = html
  const removedCalls = []
  if (repair.removeAncillaryCallHashes?.length) {
    source = source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
      if (/\bsrc=/.test(attrs)) return tag
      const ast = parse(code, { sourceType: 'unambiguous' }),
        targets = ast.program.body.filter(
          (node) =>
            node.type === 'ExpressionStatement' &&
            node.expression.type === 'CallExpression' &&
            node.expression.callee.type === 'Identifier' &&
            node.expression.callee.name === 'alsolike',
        )
      for (const node of targets.reverse()) {
        const sha = digest(code.slice(node.start, node.end).replaceAll('\r\n', '\n'))
        if (!repair.removeAncillaryCallHashes.includes(sha))
          throw Error('OFFLINE_V6_ANCILLARY_CALL_CHANGED')
        removedCalls.push(sha)
        code = code.slice(0, node.start) + code.slice(node.end)
      }
      return '<script' + attrs + '>' + code + '</script>'
    })
    if (removedCalls.length !== repair.removeAncillaryCallHashes.length)
      throw Error('OFFLINE_V6_ANCILLARY_CALL_MISSING')
  }
  if (repair.sampleRadialIcons)
    source = source.replace(
      /https?:\/\/bennettfeely[.]com\/cdpn\/(home|music|messages|places|bookmark)[.]svg/g,
      (_url, kind) => sampleIcon(kind),
    )
  if (repair.nativeIonSymbols) {
    const symbols = {
      'home-outline': '⌂',
      'person-outline': '●',
      'chatbubbles-outline': '✉',
      'settings-outline': '⚙',
      'help-outline': '?',
      'lock-closed-outline': '▣',
      'log-out-outline': '↪',
    }
    source = source.replace(
      /<ion-icon name="([^"]+)"><\/ion-icon>/g,
      (_tag, name) =>
        '<span class="local-menu-symbol" aria-label="' +
        name +
        '">' +
        (symbols[name] ?? '◇') +
        '</span>',
    )
  }
  const result = repairOfflineControlsV4Html(source, repair, prefix, files)
  result.html = result.html.replace(
    '</head>',
    '<style data-offline-v6>.local-menu-symbol{font-family:system-ui;font-size:24px}.fa-user:before{content:"●"!important}.fa-calendar-o:before{content:"▦"!important}.fa-tachometer:before{content:"◴"!important}.menu-mobile:after{font-family:system-ui!important;content:"☰"!important}.menu-dropdown-icon:before{font-family:system-ui!important;content:"+"!important}</style></head>',
  )
  result.observations = {
    ...result.observations,
    removedAncillaryCalls: removedCalls,
    nativeIonSymbols: !!repair.nativeIonSymbols,
    sampleRadialIcons: !!repair.sampleRadialIcons,
  }
  return result
}
export async function prepareOfflineControlsV6({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV6)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV6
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
    const v3Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v3.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V6_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V6_V4_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v6', plan })).slice(0, 20),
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
        const repaired = repairOfflineControlsV6Html(
          next.toString(),
          repair,
          prefix,
          repair.preserveResourcePaths ?? [],
        )
        next = Buffer.from(repaired.html)
        observations = repaired.observations
      }
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified.\n',
        )
      await write(file.path, next)
    }
    for (const binding of repair.dependencyBindings ?? []) {
      if (
        !/^[a-z0-9.-]+$/.test(binding.directory) ||
        ['.', '..'].includes(binding.directory) ||
        !/^\/__offline_controls_v4__\/[a-z0-9.-]+\/[a-zA-Z0-9.-]+$/.test(binding.runtimePath) ||
        binding.runtimePath.split('/').includes('..') ||
        !binding.runtimePath.endsWith('/' + binding.filename)
      )
        throw Error('INVALID_OFFLINE_V6_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V6_VENDOR_BYTES_CHANGED')
      await write(binding.runtimePath, bytes)
      await write(
        binding.runtimePath.slice(0, binding.runtimePath.lastIndexOf('/')) + '/LICENSE.txt',
        license,
      )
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
