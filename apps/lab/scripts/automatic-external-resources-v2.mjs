import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile, realpath, lstat } from 'node:fs/promises'
import { URL, fileURLToPath } from 'node:url'
import path from 'node:path'
import postcss from 'postcss'
import {
  verifyAutomaticExternalFonts,
  prepareAutomaticExternalResources,
} from './automatic-external-resources.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex'),
  check = (ok, code) => {
    if (!ok) throw Object.assign(new Error(code), { code })
  },
  compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const POLICY = 'automatic-google-fonts-family-bindings-v2',
  MODULE_SHA = sha(readFileSync(fileURLToPath(import.meta.url)))
const FAMILIES = ['Bricolage Grotesque', 'JetBrains Mono', 'Public Sans']
const CSS_URL =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Public+Sans:ital,wght@0,400;0,600;1,400&family=JetBrains+Mono:wght@400;600&display=swap'
const slug = (f) => f.toLowerCase().replace(/[^a-z0-9]/g, '')
export function automaticExternalResourcesV2ModuleSha256() {
  return MODULE_SHA
}
/** A separate exact three-family policy. v1 and its single-family restrictions
 * remain unchanged. No font substitution, API fetch or response rewriting. */
export function verifyAutomaticExternalFontsV2(packet) {
  check(
    packet.kind === 'google-fonts-v2' &&
      Array.isArray(packet.declaredFamilies) &&
      JSON.stringify([...packet.declaredFamilies].sort(compare)) === JSON.stringify(FAMILIES),
    'EXTERNAL_FONT_V2_FAMILY_SET_INVALID',
  )
  const base = verifyAutomaticExternalFonts(packet)
  check(
    base.licenses.length === 3 &&
      JSON.stringify(base.licenses.map((l) => l.family).sort(compare)) === JSON.stringify(FAMILIES),
    'EXTERNAL_FONT_V2_LICENSE_SET_INVALID',
  )
  check(
    base.stylesheetRecords.length === 1 && base.stylesheetRecords[0].url === CSS_URL,
    'EXTERNAL_FONT_V2_STYLESHEET_CHANGED',
  )
  const stylesheet = base.resources.find((r) => r.url === CSS_URL),
    tree = postcss.parse(stylesheet.data.toString('utf8')),
    faces = [],
    used = new Set(),
    byFamily = new Map(FAMILIES.map((f) => [f, new Map()]))
  tree.walkAtRules((rule) => {
    check(rule.name.toLowerCase() === 'font-face', 'EXTERNAL_FONT_V2_UNKNOWN_CSS_RULE')
    const declarations = rule.nodes.filter((n) => n.type === 'decl'),
      familyDecl = declarations.filter((n) => n.prop === 'font-family'),
      src = declarations.filter((n) => n.prop === 'src')
    check(familyDecl.length === 1 && src.length === 1, 'EXTERNAL_FONT_V2_FACE_INVALID')
    const family = familyDecl[0].value.trim().replace(/^(['"])(.*)\1$/, '$2')
    check(byFamily.has(family), 'EXTERNAL_FONT_V2_UNLICENSED_FAMILY')
    const matches = [...src[0].value.matchAll(/url\(\s*['"]?(https:\/\/[^)'"\s]+)['"]?\s*\)/g)]
    check(matches.length === 1 && !/local\(|\\/.test(src[0].value), 'EXTERNAL_FONT_V2_SRC_INVALID')
    const url = matches[0][1],
      font = base.resources.find((r) => r.url === url)
    check(
      font &&
        !font.contentType.startsWith('text/css') &&
        new URL(url).origin === 'https://fonts.gstatic.com' &&
        new URL(url).pathname.startsWith('/s/' + slug(family) + '/'),
      'EXTERNAL_FONT_V2_FONT_FAMILY_MISMATCH',
    )
    used.add(url)
    byFamily.get(family).set(url, { url, sha256: font.sha256, bytes: font.bytes, path: font.path })
    faces.push({
      family,
      url,
      fontSha256: font.sha256,
      fontWeight: declarations.find((n) => n.prop === 'font-weight')?.value ?? 'normal',
      fontStyle: declarations.find((n) => n.prop === 'font-style')?.value ?? 'normal',
    })
  })
  check(
    faces.length > 0 &&
      base.resources.filter((r) => r.url !== CSS_URL).every((r) => used.has(r.url)) &&
      byFamily.size === 3 &&
      [...byFamily.values()].every((m) => m.size > 0),
    'EXTERNAL_FONT_V2_UNUSED_OR_MISSING_FONT',
  )
  const familyBindings = FAMILIES.map((f) => {
      const l = base.licenses.find((l) => l.family === f),
        source = packet.licenses.find((l) => l.family === f)
      return {
        family: f,
        licenseSha256: l.sha256,
        licenseSourceUrl: source.url,
        stylesheetUrl: CSS_URL,
        stylesheetSha256: stylesheet.sha256,
        fontFiles: [...byFamily.get(f).values()].sort((a, b) => compare(a.url, b.url)),
      }
    }),
    familyBindingsSignature = sha(JSON.stringify(familyBindings)),
    licenseFiles = base.licenses.map((l) => ({
      family: l.family,
      privateFilename: 'LICENSE-' + slug(l.family) + '.txt',
      sha256: l.sha256,
      bytes: l.bytes,
      path: l.path,
    }))
  return {
    ...base,
    kind: 'google-fonts-v2',
    policy: POLICY,
    moduleSha256: MODULE_SHA,
    name: 'fonts-v2-' + FAMILIES.map(slug).join('-'),
    version: sha(
      JSON.stringify({ policy: POLICY, moduleSha256: MODULE_SHA, familyBindingsSignature }),
    ).slice(0, 12),
    familyBindings,
    familyBindingsSignature,
    licenseFiles,
  }
}
export async function prepareAutomaticExternalResourcesV2({ fontsV2 = [], ...options }) {
  const verified = fontsV2.map(verifyAutomaticExternalFontsV2),
    base = await prepareAutomaticExternalResources({
      ...options,
      fonts: [...(options.fonts ?? []), ...fontsV2],
    })
  const summary = (p) => {
    const { resources, licenses, ...rest } = p
    return {
      ...rest,
      licenseSha256s: licenses.map((l) => l.sha256),
      resourceUrls: resources.map((r) => r.url),
    }
  }
  base.packages = base.packages.map((p) => {
    const v = verified.find(
      (v) =>
        JSON.stringify(v.resources.map((r) => r.url).sort(compare)) ===
        JSON.stringify([...p.resourceUrls].sort(compare)),
    )
    return v ? summary(v) : p
  })
  base.vendorFiles = base.vendorFiles.map((f) => {
    const v = verified.find((p) => p.resources.some((r) => r.url === f.url))
    return v
      ? { ...f, packageName: v.name, packageVersion: v.version, licenseCode: v.licenseCode }
      : f
  })
  return { ...base, extensionTransformer: { policy: POLICY, moduleSha256: MODULE_SHA } }
}
const registryDirectory = fileURLToPath(new URL('../content/automatic-vendors/', import.meta.url))
export async function loadApprovedAutomaticVendorPacketsV2({
  canonicalUrl,
  entrySha256,
  directory = registryDirectory,
}) {
  const root = await realpath(directory)
  check(!(await lstat(directory)).isSymbolicLink(), 'EXTERNAL_FONT_V2_REGISTRY_ROOT_INVALID')
  const read = async (relative) => {
    check(
      /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/.test(relative) &&
        !relative.split('/').some((p) => p.includes('..')),
      'EXTERNAL_FONT_V2_REGISTRY_PATH_INVALID',
    )
    let current = root
    for (const p of relative.split('/')) {
      current = path.join(current, p)
      check(!(await lstat(current)).isSymbolicLink(), 'EXTERNAL_FONT_V2_REGISTRY_SYMLINK')
    }
    const resolved = await realpath(current),
      stat = await lstat(current)
    check(
      resolved.startsWith(root + path.sep) && stat.isFile() && stat.size <= 3 * 1024 * 1024,
      'EXTERNAL_FONT_V2_REGISTRY_FILE_INVALID',
    )
    return readFile(current)
  }
  const registryBytes = await read('registry-v2.json'),
    registry = JSON.parse(registryBytes)
  check(
    registry.schemaVersion === 2 &&
      registry.policy === POLICY &&
      Array.isArray(registry.entries) &&
      registry.entries.length <= 20 &&
      new Set(registry.entries.map((e) => e.canonicalUrl)).size === registry.entries.length,
    'EXTERNAL_FONT_V2_REGISTRY_INVALID',
  )
  for (const e of registry.entries)
    check(
      /^https:\/\/codepen\.io\/(?:editor\/|team\/)?[A-Za-z0-9_-]+\/pen\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
        e.canonicalUrl,
      ) &&
        /^[a-f0-9]{64}$/.test(e.entrySha256) &&
        /^[a-f0-9]{64}$/.test(e.sourceSignature) &&
        Array.isArray(e.packets) &&
        e.packets.length === 1,
      'EXTERNAL_FONT_V2_REGISTRY_ENTRY_INVALID',
    )
  const entry = registry.entries.find((e) => e.canonicalUrl === canonicalUrl)
  if (!entry) return null
  check(entry.entrySha256 === entrySha256, 'EXTERNAL_FONT_V2_ENTRY_SOURCE_CHANGED')
  const fonts = []
  for (const item of entry.packets) {
    check(
      /^[a-z0-9][a-z0-9.-]{0,100}$/.test(item.directory) &&
        !item.directory.includes('..') &&
        /^[a-f0-9]{64}$/.test(item.descriptorSha256),
      'EXTERNAL_FONT_V2_DESCRIPTOR_INVALID',
    )
    const bytes = await read(item.directory + '/packet.json')
    check(sha(bytes) === item.descriptorSha256, 'EXTERNAL_FONT_V2_DESCRIPTOR_CHANGED')
    const d = JSON.parse(bytes),
      hydrate = async (r) => {
        check(
          /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(r.path) && !r.path.includes('..'),
          'EXTERNAL_FONT_V2_ASSET_PATH_INVALID',
        )
        const data = await read(item.directory + '/' + r.path)
        check(data.length === r.bytes && sha(data) === r.sha256, 'EXTERNAL_FONT_V2_ASSET_CHANGED')
        return { ...r, data }
      }
    const packet = {
      kind: d.kind,
      declaredFamilies: d.declaredFamilies,
      browserUserAgent: d.browserUserAgent,
      licenses: await Promise.all(d.licenses.map(hydrate)),
      resources: await Promise.all(d.resources.map(hydrate)),
    }
    verifyAutomaticExternalFontsV2(packet)
    fonts.push(packet)
  }
  return {
    vendorPackages: [],
    vendorFonts: [],
    vendorFontsV2: fonts,
    binding: {
      registryVersion: 2,
      registryFile: 'registry-v2.json',
      registrySha256: sha(registryBytes),
      policy: POLICY,
      canonicalUrl: entry.canonicalUrl,
      entrySha256: entry.entrySha256,
      sourceSignature: entry.sourceSignature,
      packets: entry.packets,
    },
  }
}
