import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { URL, fileURLToPath } from 'node:url'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readFile, realpath, lstat } from 'node:fs/promises'
import { parse as html } from 'parse5'
import { parse as javascript } from '@babel/parser'
const sha = (b) => createHash('sha256').update(b).digest('hex')
const check = (ok, code) => {
  if (!ok) throw Object.assign(new Error(code), { code })
}
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const safePath = (p) =>
  typeof p === 'string' &&
  /^\/[A-Za-z0-9_@./-]+$/.test(p) &&
  !p
    .split('/')
    .slice(1)
    .some((x) => !x || x === '.' || x === '..' || x.startsWith('.'))
function url(value, base) {
  const u = new URL(value, base)
  check(u.protocol === 'https:' && !u.username && !u.password && !u.hash, 'EXTERNAL_URL_UNSAFE')
  return u.href
}
function imports(text, baseOffset = 0) {
  const found = [],
    ast = javascript(text, { sourceType: 'unambiguous', createImportExpressions: true })
  function visit(n) {
    if (!n || typeof n !== 'object') return
    if (
      ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(n.type) &&
      n.source
    )
      found.push({
        specifier: n.source.value,
        start: baseOffset + n.source.start,
        end: baseOffset + n.source.end,
        format: 'javascript',
      })
    if (n.type === 'ImportExpression') {
      check(n.source?.type === 'StringLiteral', 'EXTERNAL_DYNAMIC_IMPORT_UNCERTAIN')
      found.push({
        specifier: n.source.value,
        start: baseOffset + n.source.start,
        end: baseOffset + n.source.end,
        format: 'javascript',
      })
    }
    for (const [k, v] of Object.entries(n)) {
      if (['loc', 'start', 'end', 'comments', 'tokens', 'extra'].includes(k)) continue
      if (Array.isArray(v)) v.forEach(visit)
      else visit(v)
    }
  }
  visit(ast)
  return found
}
/** Pure declaration analysis. No network, source writes or execution. Links and
 * unrelated text are never dependencies; unused import-map entries are not fetched. */
export function inspectAutomaticExternalResources(sourceFiles, { sourceOrigin } = {}) {
  check(
    new URL(sourceOrigin).origin === sourceOrigin && sourceOrigin.startsWith('https://'),
    'EXTERNAL_SOURCE_ORIGIN_INVALID',
  )
  check(
    Array.isArray(sourceFiles) &&
      sourceFiles.length > 0 &&
      sourceFiles.length <= 38 &&
      new Set(sourceFiles.map((f) => f.path)).size === sourceFiles.length,
    'EXTERNAL_SOURCE_LIST_INVALID',
  )
  const files = sourceFiles.map((f) => ({ ...f, data: Buffer.from(f.data) })),
    maps = [],
    refs = [],
    removals = [],
    bare = []
  const sourceSignature = sha(
    JSON.stringify(
      [...files]
        .sort((a, b) => compare(a.path, b.path))
        .map((f) => ({ path: f.path, sha256: sha(f.data) })),
    ),
  )
  const add = (f, r) => refs.push({ ...r, file: f.path, baseUrl: f.url })
  const css = (f, text, offset = 0) => {
    // Deliberately conservative: escaped/ambiguous CSS is held, never decoded into a new URL.
    const clean = text.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length))
    for (const m of clean.matchAll(
      /url\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^)'"\s]*))\s*\)|@import\s+(?:"([^"\n]*)"|'([^'\n]*)')/gi,
    )) {
      const value = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]
      if (!value || value.startsWith('#') || value.startsWith('data:')) continue
      check(!value.includes('\\'), 'EXTERNAL_CSS_ESCAPE_UNSUPPORTED')
      add(f, {
        specifier: value,
        start: offset + m.index,
        end: offset + m.index + m[0].length,
        format: m[4] !== undefined || m[5] !== undefined ? 'css-import' : 'css-url',
      })
    }
  }
  for (const f of files) {
    check(safePath(f.path), 'EXTERNAL_SOURCE_PATH_INVALID')
    const text = f.data.toString('utf8')
    if (/\.html?$/.test(f.path)) {
      const walk = (n) => {
        const attr = (k) => n.attrs?.find((a) => a.name === k)?.value,
          loc = n.sourceCodeLocation
        if (n.tagName === 'script' && attr('type') === 'importmap') {
          const map = JSON.parse(text.slice(loc.startTag.endOffset, loc.endTag.startOffset))
          check(
            !map.scopes || Object.keys(map.scopes).length === 0,
            'EXTERNAL_IMPORT_MAP_SCOPES_UNSUPPORTED',
          )
          check(
            map.imports && typeof map.imports === 'object' && !Array.isArray(map.imports),
            'EXTERNAL_IMPORT_MAP_INVALID',
          )
          maps.push({ file: f.path, imports: map.imports })
          removals.push({
            file: f.path,
            start: loc.startOffset,
            end: loc.endOffset,
            replacement: '',
            reason: 'external-import-map-resolved',
          })
        }
        const attribute =
          n.tagName === 'script'
            ? 'src'
            : n.tagName === 'link' && (attr('rel') || '').split(/\s+/).includes('stylesheet')
              ? 'href'
              : ['img', 'source', 'video', 'audio'].includes(n.tagName)
                ? 'src'
                : null
        if (attribute && attr(attribute)) {
          const l = loc?.attrs?.[attribute]
          check(l, 'EXTERNAL_SOURCE_LOCATION_MISSING')
          add(f, {
            specifier: attr(attribute),
            start: l.startOffset,
            end: l.endOffset,
            format: 'html-attribute',
            attribute,
          })
        }
        if (
          n.tagName === 'link' &&
          ['preconnect', 'dns-prefetch', 'modulepreload', 'preload'].includes(attr('rel'))
        )
          removals.push({
            file: f.path,
            start: loc.startOffset,
            end: loc.endOffset,
            replacement: '',
            reason: 'external-resource-hint-remove',
          })
        if (
          n.tagName === 'script' &&
          !attr('src') &&
          ['', 'module', 'text/javascript', 'application/javascript'].includes(
            attr('type') || '',
          ) &&
          loc?.endTag
        )
          for (const r of imports(
            text.slice(loc.startTag.endOffset, loc.endTag.startOffset),
            loc.startTag.endOffset,
          ))
            add(f, r)
        if (n.tagName === 'style' && loc?.endTag)
          css(f, text.slice(loc.startTag.endOffset, loc.endTag.startOffset), loc.startTag.endOffset)
        if (attr('srcset') || (attr('style') && /url\(|@import/i.test(attr('style'))))
          check(false, 'EXTERNAL_COMPLEX_ATTRIBUTE_UNSUPPORTED')
        for (const c of n.childNodes ?? []) walk(c)
        if (n.content) walk(n.content)
      }
      walk(html(text, { sourceCodeLocationInfo: true }))
    } else if (/\.(?:m?js)$/.test(f.path)) for (const r of imports(text)) add(f, r)
    else if (/\.css$/.test(f.path)) css(f, text)
  }
  const table = new Map()
  for (const map of maps)
    for (const [name, value] of Object.entries(map.imports)) {
      check(typeof value === 'string', 'EXTERNAL_IMPORT_MAP_INVALID')
      check(!table.has(name) || table.get(name) === value, 'EXTERNAL_IMPORT_MAP_CONFLICT')
      table.set(name, value)
    }
  const dependencies = []
  for (const r of refs) {
    let spec = r.specifier
    if (r.format === 'javascript' && !/^(?:\.?\.?\/|https?:\/\/|\/)/.test(spec)) {
      const key = [...table.keys()]
        .filter((k) => k === spec || (k.endsWith('/') && spec.startsWith(k)))
        .sort((a, b) => b.length - a.length)[0]
      if (!key) {
        bare.push({ ...r })
        continue
      }
      spec = table.get(key) + (key.endsWith('/') ? spec.slice(key.length) : '')
    }
    const resolved = url(spec, r.baseUrl)
    dependencies.push({ ...r, url: resolved, external: new URL(resolved).origin !== sourceOrigin })
  }
  return {
    sourceSignature,
    sourceFiles: files.map((f) => ({
      path: f.path,
      url: f.url,
      sha256: sha(f.data),
      bytes: f.data.length,
    })),
    dependencies,
    unresolvedBare: bare,
    removals,
  }
}
function archiveEntries(bytes) {
  const b = gunzipSync(bytes, { maxOutputLength: 20 * 1024 * 1024 }),
    entries = new Map()
  for (let i = 0; i + 512 <= b.length;) {
    const h = b.subarray(i, i + 512),
      name = h.toString('utf8', 0, 100).replace(/\0.*/, ''),
      size = parseInt(h.toString('ascii', 124, 136).replace(/\0.*/, ''), 8) || 0
    if (!name) break
    check(
      Number.isSafeInteger(size) && size >= 0 && i + 512 + size <= b.length,
      'EXTERNAL_ARCHIVE_INVALID',
    )
    if (
      [
        'package/package.json',
        'package/LICENSE',
        'package/LICENSE.txt',
        'package/LICENSE.md',
        'package/NOTICE',
      ].includes(name)
    ) {
      check(!entries.has(name), 'EXTERNAL_ARCHIVE_DUPLICATE')
      entries.set(name, b.subarray(i + 512, i + 512 + size))
    }
    i += 512 + Math.ceil(size / 512) * 512
  }
  return entries
}
/** All network reads are the caller's responsibility. Supply only observed response
 * bytes. npm integrity, exact package identity, license and CDN bytes are separate. */
export function verifyAutomaticExternalPackage(packet) {
  const metadata = Buffer.from(packet.metadata.data),
    archive = Buffer.from(packet.archive.data),
    meta = JSON.parse(metadata),
    m = packet.metadata,
    a = packet.archive
  check(sha(metadata) === m.sha256 && sha(archive) === a.sha256, 'EXTERNAL_PACKAGE_BYTES_CHANGED')
  check(
    typeof meta.name === 'string' &&
      /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(meta.name) &&
      /^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(meta.version),
    'EXTERNAL_PACKAGE_IDENTITY_INVALID',
  )
  check(
    m.url === 'https://registry.npmjs.org/' + encodeURIComponent(meta.name) + '/' + meta.version ||
      m.url === 'https://registry.npmjs.org/' + meta.name + '/' + meta.version,
    'EXTERNAL_METADATA_URL_INVALID',
  )
  check(
    a.url === meta.dist?.tarball &&
      new URL(a.url).origin === 'https://registry.npmjs.org' &&
      /^sha512-[A-Za-z0-9+/]+=*$/.test(meta.dist.integrity),
    'EXTERNAL_ARCHIVE_IDENTITY_INVALID',
  )
  check(
    'sha512-' + createHash('sha512').update(archive).digest('base64') === meta.dist.integrity,
    'EXTERNAL_ARCHIVE_INTEGRITY_CHANGED',
  )
  if (m.projection) {
    check(
      m.projection.policy === 'npm-registry-identity-projection-v1' &&
        /^[a-f0-9]{64}$/.test(m.projection.originalResponseSha256) &&
        JSON.stringify(Object.keys(meta).sort()) ===
          JSON.stringify(['dist', 'license', 'name', 'version']) &&
        JSON.stringify(Object.keys(meta.dist).sort()) === JSON.stringify(['integrity', 'tarball']),
      'EXTERNAL_METADATA_PROJECTION_INVALID',
    )
  }
  const entries = archiveEntries(archive),
    pkg = JSON.parse(entries.get('package/package.json') ?? 'null')
  check(
    pkg?.name === meta.name && pkg?.version === meta.version && pkg?.license === meta.license,
    'EXTERNAL_PACKAGE_METADATA_MISMATCH',
  )
  check(
    ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC'].includes(meta.license),
    'EXTERNAL_PACKAGE_LICENSE_UNSUPPORTED',
  )
  const license = entries.get(packet.license.archivePath)
  check(
    license && sha(license) === packet.license.sha256 && license.length > 50,
    'EXTERNAL_PACKAGE_LICENSE_CHANGED',
  )
  const resources = []
  for (const r of packet.resources) {
    check(
      r.status === 200 &&
        /^(?:text|application)\/(?:javascript|ecmascript)(?:;|$)/i.test(r.contentType),
      'EXTERNAL_RESOURCE_RESPONSE_INVALID',
    )
    const data = Buffer.from(r.data),
      u = new URL(r.url)
    check(
      u.origin === 'https://esm.sh' &&
        !u.username &&
        !u.password &&
        !u.search &&
        !u.hash &&
        u.pathname.startsWith('/' + meta.name + '@'),
      'EXTERNAL_CDN_URL_INVALID',
    )
    check(
      sha(data) === r.sha256 && data.length > 0 && data.length <= 3 * 1024 * 1024,
      'EXTERNAL_RESOURCE_BYTES_CHANGED',
    )
    const version = decodeURIComponent(
      u.pathname.slice(('/' + meta.name + '@').length).split('/')[0],
    )
    check(
      version === meta.version || version === '^' + meta.version || version === '~' + meta.version,
      'EXTERNAL_PACKAGE_VERSION_MISMATCH',
    )
    const filename = u.pathname.endsWith('.mjs') ? 'module.mjs' : 'entry.mjs',
      path =
        '/vendor/' +
        meta.name.replaceAll('/', '-').replace('@', '') +
        '-' +
        meta.version +
        '/' +
        sha(data).slice(0, 16) +
        '-' +
        filename
    resources.push({
      url: u.href,
      path,
      data,
      sha256: sha(data),
      bytes: data.length,
      contentType: 'application/javascript',
    })
  }
  return {
    name: meta.name,
    version: meta.version,
    licenseCode: meta.license,
    metadataUrl: m.url,
    archiveUrl: a.url,
    metadataSha256: m.sha256,
    ...(m.projection ? { metadataProjection: m.projection } : {}),
    archiveSha256: a.sha256,
    integrity: meta.dist.integrity,
    license: {
      path:
        '/vendor/licenses/' +
        meta.name.replaceAll('/', '-').replace('@', '') +
        '-' +
        meta.version +
        '.txt',
      data: license,
      sha256: sha(license),
      bytes: license.length,
    },
    resources,
  }
}
/** Font licenses are OFL, separate from the JS package license allowlist. The
 * caller must capture CSS with the same explicit browser UA used by comparison. */
export function verifyAutomaticExternalFonts(packet) {
  check(
    typeof packet.browserUserAgent === 'string' &&
      packet.browserUserAgent.includes('Chrome/') &&
      packet.browserUserAgent.length < 500,
    'EXTERNAL_FONT_BROWSER_UA_REQUIRED',
  )
  const licenses = packet.licenses.map((l) => {
    const data = Buffer.from(l.data),
      slug = l.family.toLowerCase().replace(/[^a-z0-9]/g, ''),
      u = new URL(l.url)
    check(
      l.status === 200 &&
        u.origin === 'https://raw.githubusercontent.com' &&
        u.pathname === '/google/fonts/main/ofl/' + slug + '/OFL.txt' &&
        !u.search &&
        !u.hash,
      'EXTERNAL_FONT_LICENSE_URL_INVALID',
    )
    check(
      sha(data) === l.sha256 && /SIL OPEN FONT LICENSE[\s,]+Version 1\.1/i.test(data.toString()),
      'EXTERNAL_FONT_LICENSE_INVALID',
    )
    return {
      family: l.family,
      path: '/vendor/licenses/font-' + slug + '-OFL.txt',
      data,
      sha256: sha(data),
      bytes: data.length,
    }
  })
  check(
    licenses.length > 0 && new Set(licenses.map((l) => l.family)).size === licenses.length,
    'EXTERNAL_FONT_LICENSE_LIST_INVALID',
  )
  const records = [],
    resources = []
  for (const r of packet.resources) {
    const data = Buffer.from(r.data),
      u = new URL(r.url),
      css = /^text\/css(?:;|$)/i.test(r.contentType)
    check(
      r.status === 200 && !u.username && !u.password && !u.hash && sha(data) === r.sha256,
      'EXTERNAL_FONT_RESOURCE_INVALID',
    )
    if (css) {
      check(
        ['https://fonts.googleapis.com', 'https://fonts.bunny.net'].includes(u.origin) &&
          /^\/(?:css2?|css)$/.test(u.pathname),
        'EXTERNAL_FONT_STYLESHEET_ORIGIN_INVALID',
      )
      const families = [...data.toString().matchAll(/font-family\s*:\s*['"]([^'"]+)['"]/gi)].map(
        (m) => m[1],
      )
      check(
        families.length > 0 && families.every((f) => licenses.some((l) => l.family === f)),
        'EXTERNAL_FONT_FAMILY_LICENSE_MISSING',
      )
      records.push({ url: u.href, sha256: r.sha256, browserUserAgent: packet.browserUserAgent })
    } else {
      check(
        ['https://fonts.gstatic.com', 'https://fonts.bunny.net'].includes(u.origin) && !u.search,
        'EXTERNAL_FONT_BINARY_ORIGIN_INVALID',
      )
      check(
        data.length > 12 &&
          (['wOF2', 'wOFF', 'OTTO'].includes(data.toString('ascii', 0, 4)) ||
            data.readUInt32BE(0) === 0x00010000),
        'EXTERNAL_FONT_BINARY_INVALID',
      )
    }
    const extension = css
      ? 'css'
      : data.toString('ascii', 0, 4) === 'wOF2'
        ? 'woff2'
        : data.toString('ascii', 0, 4) === 'wOFF'
          ? 'woff'
          : 'ttf'
    resources.push({
      url: u.href,
      path: '/vendor/fonts/' + sha(data).slice(0, 20) + '.' + extension,
      data,
      sha256: sha(data),
      bytes: data.length,
      contentType: r.contentType,
    })
  }
  check(records.length > 0, 'EXTERNAL_FONT_STYLESHEET_REQUIRED')
  return {
    kind: 'google-fonts',
    name:
      'fonts-' + licenses.map((l) => l.family.toLowerCase().replace(/[^a-z0-9]/g, '')).join('-'),
    version: sha(JSON.stringify(resources.map((r) => ({ url: r.url, sha256: r.sha256 })))).slice(
      0,
      12,
    ),
    licenseCode: 'OFL-1.1',
    licenses,
    resources,
    stylesheetRecords: records,
  }
}
export async function prepareAutomaticExternalResources({
  sourceFiles,
  sourceOrigin,
  packages = [],
  fonts = [],
}) {
  const inspection = inspectAutomaticExternalResources(sourceFiles, { sourceOrigin }),
    verified = [
      ...packages.map(verifyAutomaticExternalPackage),
      ...fonts.map(verifyAutomaticExternalFonts),
    ],
    lookup = new Map(),
    vendorFiles = []
  for (const p of verified)
    for (const f of p.resources) {
      check(!lookup.has(f.url), 'EXTERNAL_DUPLICATE_RESOURCE')
      lookup.set(f.url, f)
      vendorFiles.push({
        ...f,
        packageName: p.name,
        packageVersion: p.version,
        licenseCode: p.licenseCode,
      })
    }
  const vendorSourceFiles = vendorFiles.map((f) => ({ path: f.path, url: f.url, data: f.data })),
    vendorInspection = vendorSourceFiles.length
      ? inspectAutomaticExternalResources(vendorSourceFiles, { sourceOrigin })
      : { dependencies: [], unresolvedBare: [], removals: [] }
  const all = [...inspection.dependencies, ...vendorInspection.dependencies],
    knownLocal = new Set(sourceFiles.map((f) => new URL(f.url).href)),
    missingLocal = all.filter((r) => !r.external && !knownLocal.has(r.url)),
    missing = all.filter((r) => r.external && !lookup.has(r.url)),
    unresolvedBare = [...inspection.unresolvedBare, ...vendorInspection.unresolvedBare]
  const references = all
    .filter((r) => r.external && lookup.has(r.url))
    .map((r) => ({
      ...r,
      path: lookup.get(r.url).path,
      reason: 'external-licensed-resource-localize',
    }))
  const reachable = new Set(),
    pending = inspection.dependencies.filter((r) => r.external).map((r) => r.url)
  while (pending.length) {
    const next = pending.shift()
    if (reachable.has(next)) continue
    reachable.add(next)
    const f = lookup.get(next)
    if (f)
      for (const r of vendorInspection.dependencies.filter((r) => r.file === f.path && r.external))
        pending.push(r.url)
  }
  check(
    vendorFiles.every((f) => reachable.has(f.url)),
    'EXTERNAL_UNUSED_VENDOR_RESOURCE',
  )
  return {
    status: missing.length || missingLocal.length || unresolvedBare.length ? 'held' : 'planned',
    sourceSignature: inspection.sourceSignature,
    sourceFiles: inspection.sourceFiles,
    transformerSha256: sha(await readFile(new URL(import.meta.url))),
    references,
    removals: [...inspection.removals, ...vendorInspection.removals],
    vendorFiles,
    licenses: verified.flatMap((p) => p.licenses ?? [p.license]),
    packages: verified.map(({ resources, license, licenses, ...p }) => ({
      ...p,
      ...(license
        ? { licenseSha256: license.sha256 }
        : { licenseSha256s: licenses.map((l) => l.sha256) }),
      resourceUrls: resources.map((r) => r.url),
    })),
    missing,
    missingLocal,
    unresolvedBare,
    localDependencies: all.filter((r) => !r.external),
    origins: [],
  }
}
/** Merge these exact edits into acquisition's existing source-location edits before
 * writing runtime bytes. Include vendor originals/edits/licenses in provenance and
 * version seed; this plan is NOT browser/original-comparison or publication proof. */
export function automaticExternalResourceEdits(plan, prefix) {
  check(plan.status === 'planned', 'EXTERNAL_INCOMPLETE_PLAN')
  check(/^\/runtime\/[a-z0-9-]+\/[a-f0-9]{20}$/.test(prefix), 'EXTERNAL_RUNTIME_PREFIX_INVALID')
  const edits = plan.removals.map((r) => ({ ...r }))
  for (const r of plan.references) {
    const target = prefix + r.path,
      replacement =
        r.format === 'javascript'
          ? JSON.stringify(target)
          : r.format === 'html-attribute'
            ? r.attribute + '=' + JSON.stringify(target)
            : r.format === 'css-url'
              ? 'url(' + JSON.stringify(target) + ')'
              : '@import ' + JSON.stringify(target)
    edits.push({ file: r.file, start: r.start, end: r.end, replacement, reason: r.reason })
  }
  return edits
}

const automaticVendorDirectory = fileURLToPath(
  new URL('../content/automatic-vendors/', import.meta.url),
)
/** Fixed Git manifest only. Canonical+entry SHA permits local packet hydration;
 * acquisition must additionally match the complete Pen sourceSignature before
 * writing any artifact. This function never fetches a URL or runs package code. */
export async function loadApprovedAutomaticVendorPackets({
  canonicalUrl,
  entrySha256,
  directory = automaticVendorDirectory,
}) {
  const base = await realpath(directory),
    rootStat = await lstat(directory)
  check(rootStat.isDirectory() && !rootStat.isSymbolicLink(), 'EXTERNAL_REGISTRY_UNSAFE_ROOT')
  const read = async (relative, max = 3 * 1024 * 1024) => {
    check(
      typeof relative === 'string' &&
        /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/.test(relative) &&
        !relative.split('/').some((x) => x.startsWith('.') || x.includes('..')),
      'EXTERNAL_REGISTRY_UNSAFE_PATH',
    )
    let current = base
    for (const part of relative.split('/')) {
      current = path.join(current, part)
      const stat = await lstat(current)
      check(!stat.isSymbolicLink(), 'EXTERNAL_REGISTRY_SYMLINK')
    }
    const full = await realpath(current),
      stat = await lstat(current)
    check(
      full.startsWith(base + path.sep) && stat.isFile() && stat.size <= max,
      'EXTERNAL_REGISTRY_UNSAFE_FILE',
    )
    return readFile(full)
  }
  const registryBytes = await read('registry.json', 200000),
    registry = JSON.parse(registryBytes)
  check(
    registry.schemaVersion === 1 &&
      Array.isArray(registry.entries) &&
      registry.entries.length <= 200 &&
      new Set(registry.entries.map((e) => e.canonicalUrl)).size === registry.entries.length,
    'EXTERNAL_REGISTRY_INVALID',
  )
  for (const e of registry.entries) {
    check(
      /^https:\/\/codepen\.io\/(?:editor\/|team\/)?[A-Za-z0-9_-]+\/pen\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
        e.canonicalUrl,
      ) &&
        /^[a-f0-9]{64}$/.test(e.entrySha256) &&
        /^[a-f0-9]{64}$/.test(e.sourceSignature) &&
        Array.isArray(e.packets) &&
        e.packets.length > 0 &&
        e.packets.length <= 5,
      'EXTERNAL_REGISTRY_ENTRY_INVALID',
    )
  }
  const entry = registry.entries.find((e) => e.canonicalUrl === canonicalUrl)
  if (!entry) return null
  check(entry.entrySha256 === entrySha256, 'EXTERNAL_REGISTRY_ENTRY_SOURCE_CHANGED')
  const vendorPackages = [],
    vendorFonts = []
  for (const item of entry.packets) {
    check(
      /^[a-z0-9][a-z0-9.-]{0,100}$/.test(item.directory) &&
        !item.directory.includes('..') &&
        !item.directory.endsWith('.') &&
        /^[a-f0-9]{64}$/.test(item.descriptorSha256),
      'EXTERNAL_REGISTRY_DESCRIPTOR_INVALID',
    )
    const bytes = await read(item.directory + '/packet.json', 100000)
    check(sha(bytes) === item.descriptorSha256, 'EXTERNAL_REGISTRY_DESCRIPTOR_CHANGED')
    const descriptor = JSON.parse(bytes)
    const hydrate = async (record) => {
      check(
        record &&
          /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(record.path) &&
          !record.path.includes('..'),
        'EXTERNAL_REGISTRY_ASSET_PATH_INVALID',
      )
      const data = await read(
        item.directory + '/' + record.path,
        record.path === 'archive.tgz' ? 20 * 1024 * 1024 : 3 * 1024 * 1024,
      )
      check(
        data.length === record.bytes && sha(data) === record.sha256,
        'EXTERNAL_REGISTRY_ASSET_CHANGED',
      )
      return { ...record, data }
    }
    if (descriptor.kind === 'npm') {
      const packet = {
        metadata: await hydrate(descriptor.metadata),
        archive: await hydrate(descriptor.archive),
        license: descriptor.license,
        resources: await Promise.all(descriptor.resources.map(hydrate)),
      }
      const license = await hydrate(descriptor.license),
        verified = verifyAutomaticExternalPackage(packet)
      check(verified.license.data.equals(license.data), 'EXTERNAL_REGISTRY_LICENSE_MISMATCH')
      vendorPackages.push(packet)
    } else if (descriptor.kind === 'google-fonts') {
      const packet = {
        browserUserAgent: descriptor.browserUserAgent,
        licenses: await Promise.all(descriptor.licenses.map(hydrate)),
        resources: await Promise.all(descriptor.resources.map(hydrate)),
      }
      verifyAutomaticExternalFonts(packet)
      vendorFonts.push(packet)
    } else check(false, 'EXTERNAL_REGISTRY_KIND_UNSUPPORTED')
  }
  return {
    vendorPackages,
    vendorFonts,
    binding: {
      registrySha256: sha(registryBytes),
      canonicalUrl: entry.canonicalUrl,
      entrySha256: entry.entrySha256,
      sourceSignature: entry.sourceSignature,
      packets: entry.packets,
    },
  }
}
