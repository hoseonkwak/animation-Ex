import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'

export const gsapStandardVersion = '3.15.0'
export const gsapStandardLicense = 'GSAP-Standard-No-Charge'
const licenseUrl = 'https://gsap.com/standard-license'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const allowed = new Set([
  'gsap',
  'SplitText',
  'Physics2DPlugin',
  'CustomBounce',
  'CustomEase',
  'DrawSVGPlugin',
  'Observer',
  'ScrollTrigger',
  'ScrollToPlugin',
  'ScrollSmoother',
])
const dependencies = { CustomBounce: ['CustomEase'], ScrollSmoother: ['ScrollTrigger'] }
const restricted =
  /DO NOT DEPLOY|trial version that only works|unauthorized domain|requires? (?:a )?(?:valid )?Club (?:GreenSock|GSAP) membership/i

export async function prepareGsapStandardVendor({ appRoot, item, sourceSignature, repairPlan }) {
  const manifest =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_GSAP_STANDARD_REPAIRS.json'),
        'utf8',
      ),
    )
  const repair = manifest.items.find((entry) => entry.slug === item.slug)
  if (!repair) return null
  if (
    repair.sourceSignature !== sourceSignature ||
    repair.canonicalUrl !== item.source.canonicalUrl
  )
    throw new Error('GSAP_STANDARD_SOURCE_MISMATCH: ' + item.slug)
  const packageRoot = path.resolve(appRoot, '../../node_modules/gsap')
  const metadataBytes = await readFile(path.join(packageRoot, 'package.json'))
  const metadata = JSON.parse(metadataBytes.toString())
  if (
    metadata.name !== 'gsap' ||
    metadata.version !== gsapStandardVersion ||
    !metadata.license?.includes("Standard 'no charge'") ||
    !metadata.license.includes(licenseUrl)
  )
    throw new Error('GSAP_STANDARD_PACKAGE_MISMATCH')
  const lock = JSON.parse(await readFile(path.resolve(appRoot, '../../package-lock.json'), 'utf8'))
    .packages['node_modules/gsap']
  if (
    lock.version !== gsapStandardVersion ||
    lock.resolved !== 'https://registry.npmjs.org/gsap/-/gsap-3.15.0.tgz' ||
    !lock.integrity?.startsWith('sha512-')
  )
    throw new Error('GSAP_STANDARD_LOCK_MISMATCH')
  const vendor = {
    name: 'gsap',
    version: gsapStandardVersion,
    licenseCode: gsapStandardLicense,
    licenseUrl,
    distributionUrl: lock.resolved,
    integrity: lock.integrity,
  }
  const assets = []
  const scripts = [...repair.plugins]
  if (!scripts.includes('gsap') || scripts.some((name) => !allowed.has(name)))
    throw new Error('INVALID_GSAP_STANDARD_PLUGINS')
  for (const plugin of scripts)
    for (const extension of ['.min.js', '.min.js.map']) {
      const packagePath = `dist/${plugin}${extension}`
      const bytes = await readFile(path.join(packageRoot, packagePath))
      if (extension === '.min.js') {
        const header = bytes.toString('utf8', 0, 600)
        const displayName = plugin === 'gsap' ? 'GSAP' : plugin
        if (
          !header.includes(displayName + ' ' + gsapStandardVersion) ||
          !header.includes(licenseUrl) ||
          restricted.test(bytes.toString())
        )
          throw new Error('INVALID_GSAP_STANDARD_DISTRIBUTION: ' + plugin)
      }
      assets.push({
        path: `/__gsap_standard__/${gsapStandardVersion}/${plugin}${extension}`,
        bytes,
        byteLength: bytes.length,
        sha256: digest(bytes),
        kind: 'gsap-standard-library',
        sourceUrl: lock.resolved,
        packagePath,
        vendor,
      })
    }
  const licenseNotice = `GSAP ${gsapStandardVersion}\nCopyright 2026, GreenSock. All rights reserved.\nLicense: GSAP Standard "No Charge" License (not MIT)\nFull license terms: ${licenseUrl}\nOfficial distribution: ${lock.resolved}\nThe GSAP files in /__gsap_standard__/${gsapStandardVersion}/ are governed by their original GSAP license and notices, independently of the example author's license.\nOriginal package.json, README and every library copyright header are preserved without modification.\n`
  for (const [name, bytes, kind] of [
    ['package.json', metadataBytes, 'gsap-standard-metadata'],
    ['README.md', await readFile(path.join(packageRoot, 'README.md')), 'gsap-standard-license'],
    ['LICENSE-NOTICE.txt', Buffer.from(licenseNotice), 'gsap-standard-license'],
  ])
    assets.push({
      path: `/__gsap_standard__/${gsapStandardVersion}/${name}`,
      bytes,
      byteLength: bytes.length,
      sha256: digest(bytes),
      kind,
      sourceUrl: lock.resolved,
      packagePath: name,
      vendor,
    })
  const descriptors = assets.map((asset) => ({
    path: asset.path,
    sha256: asset.sha256,
    byteLength: asset.byteLength,
    kind: asset.kind,
    sourceUrl: asset.sourceUrl,
    packagePath: asset.packagePath,
    vendor: asset.vendor,
  }))
  if (
    repair.assets &&
    JSON.stringify(repair.assets.map(({ path, sha256 }) => ({ path, sha256 }))) !==
      JSON.stringify(descriptors.map(({ path, sha256 }) => ({ path, sha256 })))
  )
    throw new Error('GSAP_STANDARD_ASSET_MANIFEST_MISMATCH')
  return {
    assets,
    excludePaths: repair.excludePaths,
    rewriteEntries: repair.rewriteEntries,
    scriptPaths: scripts.map((name) => `/__gsap_standard__/${gsapStandardVersion}/${name}.min.js`),
    licenseNotice,
    repair,
    provenance: {
      strategy: 'gsap-standard-installed-package-v1',
      transformerSha256: digest(
        (await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'),
      ),
      vendor,
      assets: descriptors,
      excluded: repair.excludedAssets,
      sourceSignature,
      copyrightNotice: 'Copyright 2026, GreenSock. All rights reserved.',
    },
  }
}

function replacementFor(value, repair) {
  for (const entry of repair.rewriteEntries) {
    if (value === entry.from) return entry
    if (
      entry.from.startsWith('/__codepen_assets__/') &&
      value.endsWith(entry.from) &&
      value.startsWith('/runtime/' + repair.slug + '/')
    )
      return entry
  }
  return null
}

export function rewriteGsapStandardReferences(text, prepared, prefix) {
  const repair = prepared.repair ?? prepared
  const seen = new Set()
  let rewrittenScripts = 0
  text = text.replace(
    /<script\b[^>]*\bsrc\s*=\s*(["'])([^"']+)\1[^>]*>[\s\S]*?<\/script\s*>/gi,
    (tag, quote, src) => {
      const entry = replacementFor(src, repair)
      if (!entry) return tag
      rewrittenScripts++
      const inserted = []
      for (const dependency of dependencies[entry.plugin] ?? []) {
        if (!seen.has(dependency)) {
          inserted.push(
            `<script src="${prefix}/__gsap_standard__/${gsapStandardVersion}/${dependency}.min.js"></script>`,
          )
          seen.add(dependency)
        }
      }
      seen.add(entry.plugin)
      return inserted.join('') + tag.replace(src, () => prefix + entry.to)
    },
  )
  if (
    /^\s*(?:<!doctype\s+html[^>]*>)?\s*<html\b/i.test(text) &&
    repair.expectedOriginalGsapScripts &&
    rewrittenScripts !== repair.expectedOriginalGsapScripts.length
  )
    throw new Error('GSAP_STANDARD_SCRIPT_COUNT_MISMATCH')
  for (const entry of [...repair.rewriteEntries].sort((a, b) => b.from.length - a.from.length)) {
    const escaped = entry.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (entry.from.startsWith('/__codepen_assets__/'))
      text = text.replace(
        new RegExp(`/runtime/[a-z0-9-]+/[a-f0-9]{20}${escaped}`, 'g'),
        () => prefix + entry.to,
      )
    text = text.replace(new RegExp(escaped + '(?=[\\s"\'`)<]|$)', 'g'), () => prefix + entry.to)
  }
  for (const patch of repair.compatibilityPatches ?? []) {
    const count = text.split(patch.before).length - 1
    if (count > 1) throw new Error('GSAP_STANDARD_COMPATIBILITY_AMBIGUOUS')
    if (count === 1) text = text.replace(patch.before, () => patch.after)
  }
  return text
}
