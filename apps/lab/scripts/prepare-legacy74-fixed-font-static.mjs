import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { log } from 'node:console'
import { fileURLToPath, URL } from 'node:url'
import { parse } from 'parse5'
import { assertDeployableFiles, assertReconstructionMetadata } from './deployable-assets.mjs'

const contentRoot = 'content/legacy74-adapted-static'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const ascii = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const mitPermission = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`
const policy = {
  decision: 'D-088',
  name: 'fixed-licensed-font-static-v1',
  allowedTransforms: [
    'html-resource-attribute',
    'html-nonruntime-preconnect-remove',
    'css-resource-url',
  ],
  originalComparison: 'not-verified',
  displayKind: 'static',
  sandbox: 'allow-scripts',
  origins: [],
  rawSourcePreserved: true,
  fontProgramsMayDiffer: true,
  noSourceScripts: true,
}
const definitions = [
  {
    slug: 'pen-01m9csqxknpbxktf9hxhrn443e',
    name: 'Sora 월간 통계 이메일',
    locator: 'controls/sora-registry-acquisition-result.json',
    packet: 'sora-ofl-8339ead4387e',
  },
  {
    slug: 'pen-01m9csqvrcm6g8wsw3v808gsmm',
    name: '정적 Mermaid CI 다이어그램',
    locator: 'controls/next-fonts-2026-12-10/mermaid-promoted-acquisition-result.json',
    packet: 'mermaid-fonts-v2-5bd009e5ead7',
  },
]
const safePath = (value) => {
  if (
    !/^\/[A-Za-z0-9_./-]+$/.test(value) ||
    value.split('/').some((part) => part === '..' || part === '.')
  )
    throw Error('UNSAFE_STATIC_PATH')
  return value.slice(1)
}
async function checked(file, expected) {
  const bytes = await fs.readFile(file)
  if (hash(bytes) !== expected.sha256 || bytes.length !== expected.bytes)
    throw Error('SOURCE_BYTES_CHANGED:' + expected.path)
  return bytes
}
function sourceSignature(files) {
  return hash(
    JSON.stringify(
      files
        .slice()
        .sort((a, b) => ascii(a.path, b.path))
        .map(({ path, sha256 }) => ({ path, sha256 })),
    ),
  )
}
function walk(node, visitor) {
  visitor(node)
  for (const child of node.childNodes ?? []) walk(child, visitor)
  if (node.content) walk(node.content, visitor)
}
function editsApply(text, edits) {
  let cursor = 0,
    result = ''
  for (const edit of edits.slice().sort((a, b) => a.start - b.start)) {
    if (edit.start < cursor || edit.end < edit.start || edit.end > text.length)
      throw Error('OVERLAPPING_EDIT')
    result += text.slice(cursor, edit.start) + edit.replacement
    cursor = edit.end
  }
  return result + text.slice(cursor)
}
function mappedUrl(value, sourceUrl, urlMap, prefix) {
  if (value.startsWith('data:') || value.startsWith('#')) return value
  const resolved = new URL(value, sourceUrl).href
  const local = urlMap.get(resolved)
  if (!local) throw Error('UNBUNDLED_STATIC_RESOURCE:' + resolved)
  return prefix + safePath(local)
}
function transformHtml(text, sourceUrl, urlMap, prefix) {
  const edits = []
  const document = parse(text, { sourceCodeLocationInfo: true })
  walk(document, (node) => {
    if (node.tagName === 'script') throw Error('STATIC_SCRIPT_NOT_ALLOWED')
    if (node.tagName === 'style') {
      const location = node.sourceCodeLocation
      if (!location?.startTag || !location?.endTag) throw Error('STYLE_LOCATION_REQUIRED')
      const start = location.startTag.endOffset
      const transformed = transformCss(
        text.slice(start, location.endTag.startOffset),
        sourceUrl,
        urlMap,
        prefix,
      )
      for (const edit of transformed.edits)
        edits.push({ ...edit, start: edit.start + start, end: edit.end + start })
    }
    const attrs = Object.fromEntries((node.attrs ?? []).map((attr) => [attr.name, attr.value]))
    if (node.tagName === 'link' && ['preconnect', 'dns-prefetch'].includes(attrs.rel)) {
      const location = node.sourceCodeLocation
      edits.push({
        start: location.startOffset,
        end: location.endOffset,
        replacement: '',
        reason: 'html-nonruntime-preconnect-remove',
      })
      return
    }
    for (const attr of node.attrs ?? []) {
      const resource =
        attr.name === 'src' ||
        (node.tagName === 'link' && attrs.rel === 'stylesheet' && attr.name === 'href')
      if (!resource) continue
      const value = mappedUrl(attr.value, sourceUrl, urlMap, prefix)
      if (value !== attr.value) {
        const location = node.sourceCodeLocation?.attrs?.[attr.name]
        if (!location) throw Error('HTML_ATTRIBUTE_LOCATION_REQUIRED')
        edits.push({
          start: location.startOffset,
          end: location.endOffset,
          replacement:
            attr.name + '="' + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"',
          reason: 'html-resource-attribute',
        })
      }
    }
  })
  return { bytes: Buffer.from(editsApply(text, edits)), edits }
}
function transformCss(text, sourceUrl, urlMap, prefix) {
  const edits = []
  for (const match of text.matchAll(/url\(\s*(["']?)([^)"']+)\1\s*\)/g)) {
    const value = match[2].trim(),
      mapped = mappedUrl(value, sourceUrl, urlMap, prefix)
    if (mapped !== value)
      edits.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement: 'url("' + mapped + '")',
        reason: 'css-resource-url',
      })
  }
  return { bytes: Buffer.from(editsApply(text, edits)), edits }
}

export async function authorLegacy74FixedFontStatic(root) {
  const base = path.join(root, '.wrangler/conversion-74-2026-12-10'),
    inventory = JSON.parse(await fs.readFile(path.join(base, 'inventory.json'), 'utf8')).items,
    items = []
  const helperSha256 = hash(await fs.readFile(fileURLToPath(import.meta.url)))
  for (const definition of definitions) {
    // The earlier diagnostic is a private directory locator only. Its manifest,
    // candidate identity, version, runtime bytes and proof are never promoted.
    const locator = JSON.parse(
      await fs.readFile(path.join(base, definition.locator), 'utf8'),
    ).artifact
    const entry = inventory.find((item) => item.slug === definition.slug)
    if (!entry || entry.source.canonicalUrl !== locator.canonicalUrl)
      throw Error('EXACT_ENTRY_IDENTITY_REQUIRED')
    const directory = path.join(root, contentRoot, definition.slug)
    await fs.mkdir(directory, { recursive: true })
    const packetDirectory = path.join(root, 'content/automatic-vendors', definition.packet),
      packetBytes = await fs.readFile(path.join(packetDirectory, 'packet.json')),
      packet = JSON.parse(packetBytes)
    const sourceFiles = []
    for (const source of locator.provenance.sourceFiles) {
      const sourceUrl = new URL(source.url)
      if (
        sourceUrl.protocol !== 'https:' ||
        !sourceUrl.hostname.endsWith('.codepenusercontent.com')
      )
        throw Error('OFFICIAL_RAW_SOURCE_REQUIRED')
      const bytes = await checked(
        path.join(locator.provenance.sourceDirectory, 'files', safePath(source.path)),
        source,
      )
      const file = { path: source.path, url: source.url, sha256: hash(bytes), bytes: bytes.length }
      sourceFiles.push(file)
      const target = path.join(directory, 'source', safePath(file.path))
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.writeFile(target, bytes)
    }
    const vendorFiles = [],
      licenses = []
    for (const license of packet.licenses) {
      const bytes = await checked(path.join(packetDirectory, license.path), license),
        local = '/licenses/' + definition.packet + '-' + path.basename(license.path)
      await fs.mkdir(path.dirname(path.join(directory, safePath(local))), { recursive: true })
      await fs.writeFile(path.join(directory, safePath(local)), bytes)
      licenses.push({
        path: local,
        url: license.url,
        family: license.family,
        licenseCode: 'OFL-1.1',
        sha256: hash(bytes),
        bytes: bytes.length,
      })
    }
    for (const resource of packet.resources) {
      const bytes = await checked(path.join(packetDirectory, resource.path), resource)
      const local = '/vendor/' + definition.packet + '/' + resource.path
      const target = path.join(directory, safePath(local))
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.writeFile(target, bytes)
      vendorFiles.push({
        path: local,
        url: resource.url,
        sha256: hash(bytes),
        bytes: bytes.length,
        licenseCode: 'OFL-1.1',
        licensePaths: licenses.map((item) => item.path),
      })
    }
    sourceFiles.sort((a, b) => ascii(a.path, b.path))
    vendorFiles.sort((a, b) => ascii(a.path, b.path))
    licenses.sort((a, b) => ascii(a.path, b.path))
    const rawSignature = sourceSignature(sourceFiles),
      policySha256 = hash(JSON.stringify({ policy, helperSha256 })),
      version = hash(
        JSON.stringify({
          slug: definition.slug,
          sourceSignature: rawSignature,
          vendorFiles,
          licenses,
          policySha256,
        }),
      ).slice(0, 20)
    const plan = {
      decision: 'D-088',
      slug: definition.slug,
      version,
      title: definition.name,
      kind: 'adapted-original',
      sourceCodeCopied: true,
      displayKind: 'static',
      originalComparison: 'not-verified',
      referenceStatus: 'not-verified',
      label: '재구성 예제',
      notice:
        '확보한 정적 HTML/CSS의 폰트를 허용된 고정 라이선스 파일로 변경한 예제입니다. 폰트 프로그램이 원본 응답과 달라 원본 화면과의 동일성은 확인하지 않았습니다.',
      canonicalUrl: entry.source.canonicalUrl,
      sourceCanonicalUrl: entry.source.canonicalUrl,
      creatorName: entry.source.creatorName,
      referenceCreator: entry.source.creatorName,
      licenseCode: 'MIT',
      sourceSignature: rawSignature,
      sourceFiles: sourceFiles.sort((a, b) => ascii(a.path, b.path)),
      vendorFiles: vendorFiles.sort((a, b) => ascii(a.path, b.path)),
      licenses: licenses.sort((a, b) => ascii(a.path, b.path)),
      policy,
      policySha256,
      helperSha256,
      sourceReference: {
        canonicalUrl: entry.source.canonicalUrl,
        rawSourceSha256: sourceFiles.find((file) => file.path === '/index.html')?.sha256,
        fontPacketSha256: hash(packetBytes),
        originalFontResponseComparison:
          'Resource-identity validation was held because the browser response can contain a different font program. The vendored font programs are not claimed byte/metric equivalent.',
      },
      changes: [
        {
          kind: 'licensed-fixed-font-substitution',
          description:
            '원문 폰트 URL을 보존된 OFL 고정 파일로 연결했습니다. 폰트 응답 프로그램·메트릭이 같다고 주장하지 않습니다.',
        },
        {
          kind: 'local-resource-binding',
          description:
            '실제 확보한 원문 CSS와 라이선스 폰트 URL만 버전별 격리 경로로 연결하며 원문 텍스트·도형·스타일 선언은 보존합니다.',
        },
      ],
    }
    await fs.writeFile(path.join(directory, 'PLAN.json'), JSON.stringify(plan, null, 2) + '\n')
    items.push({
      slug: plan.slug,
      version: plan.version,
      planPath: contentRoot + '/' + plan.slug + '/PLAN.json',
    })
  }
  await fs.mkdir(path.join(root, contentRoot), { recursive: true })
  await fs.writeFile(
    path.join(root, contentRoot, 'FIXED_FONT_STATIC_PLAN.json'),
    JSON.stringify({ decision: 'D-088', items }, null, 2) + '\n',
  )
  return items
}

export async function prepareLegacy74FixedFontStatic({ root, stage }) {
  const definitions = JSON.parse(
      await fs.readFile(path.join(root, contentRoot, 'FIXED_FONT_STATIC_PLAN.json'), 'utf8'),
    ).items,
    catalog = {},
    artifacts = []
  for (const definition of definitions) {
    const planPath = path.join(root, definition.planPath),
      plan = JSON.parse(await fs.readFile(planPath, 'utf8')),
      sourceDirectory = path.dirname(planPath),
      prefix = `/runtime/${plan.slug}/${plan.version}/`,
      directory = path.join(stage, 'runtime', plan.slug, plan.version),
      files = [],
      fileTransforms = []
    const currentHelperSha256 = hash(await fs.readFile(fileURLToPath(import.meta.url)))
    const expectedPolicy = hash(JSON.stringify({ policy, helperSha256: currentHelperSha256 }))
    const expectedVersion = hash(
      JSON.stringify({
        slug: plan.slug,
        sourceSignature: sourceSignature(plan.sourceFiles),
        vendorFiles: plan.vendorFiles,
        licenses: plan.licenses,
        policySha256: expectedPolicy,
      }),
    ).slice(0, 20)
    if (
      plan.helperSha256 !== currentHelperSha256 ||
      plan.policySha256 !== expectedPolicy ||
      plan.sourceSignature !== sourceSignature(plan.sourceFiles) ||
      plan.version !== expectedVersion
    )
      throw Error('FIXED_STATIC_POLICY_OR_VERSION_CHANGED')
    await fs.mkdir(directory, { recursive: true })
    const urlMap = new Map(
      [...plan.sourceFiles, ...plan.vendorFiles].map((file) => [file.url, file.path]),
    )
    const write = async (file, bytes) => {
      await fs.mkdir(path.dirname(path.join(directory, safePath(file))), { recursive: true })
      await fs.writeFile(path.join(directory, safePath(file)), bytes)
      files.push({ path: file, sha256: hash(bytes), bytes: bytes.length })
    }
    for (const source of [...plan.sourceFiles, ...plan.vendorFiles]) {
      const bytes = await checked(
        path.join(
          sourceDirectory,
          plan.sourceFiles.includes(source) ? 'source' : '',
          safePath(source.path),
        ),
        source,
      )
      let transformed = { bytes, edits: [] }
      if (source.path.endsWith('.html'))
        transformed = transformHtml(bytes.toString('utf8'), source.url, urlMap, prefix)
      else if (source.path.endsWith('.css'))
        transformed = transformCss(bytes.toString('utf8'), source.url, urlMap, prefix)
      else if (!source.path.endsWith('.woff2')) throw Error('UNEXPECTED_STATIC_FILE')
      await write(source.path, transformed.bytes)
      fileTransforms.push({
        path: source.path,
        sourceSha256: source.sha256,
        transformedSha256: hash(transformed.bytes),
        offsetUnit: 'utf16-code-units',
        edits: transformed.edits,
      })
    }
    for (const license of plan.licenses)
      await write(
        license.path,
        await checked(path.join(sourceDirectory, safePath(license.path)), license),
      )
    const manifest = { ...plan, fileTransforms }
    const reconstruction = {
      decision: 'D-080',
      adaptationDecision: 'D-088',
      slug: plan.slug,
      kind: plan.kind,
      displayKind: plan.displayKind,
      sourceCodeCopied: true,
      originalComparison: 'not-verified',
      referenceStatus: 'not-verified',
      sourceCanonicalUrl: plan.canonicalUrl,
      sourceSignature: plan.sourceSignature,
      label: plan.label,
      notice: plan.notice,
      sourceReference: plan.sourceReference,
      changes: plan.changes,
    }
    assertReconstructionMetadata(reconstruction, plan.canonicalUrl)
    await write('/SOURCE_MANIFEST.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'))
    await write('/RECONSTRUCTION.json', Buffer.from(JSON.stringify(reconstruction, null, 2) + '\n'))
    await write(
      '/LICENSE.txt',
      Buffer.from(
        `MIT License\nOriginal CodePen HTML/CSS: Copyright (c) ${plan.creatorName}\nCanonical: ${plan.canonicalUrl}\nOriginal license: MIT (https://opensource.org/license/mit)\n\n${mitPermission}\n\nAdaptation: Copyright (c) 2026 Kwak Motion Lab. Local resource bindings and fixed licensed font substitution only. Original comparison: not verified. Static rendering only; no motion validation claim.\n\nFont licenses (preserved in full):\n${plan.licenses.map((item) => item.family + ': ' + item.licenseCode + ' ' + item.path + ' ' + item.url).join('\n')}\n`,
      ),
    )
    files.sort((a, b) => ascii(a.path, b.path))
    if (files.length > 40) throw Error('STATIC_FILE_BUDGET_EXCEEDED')
    await assertDeployableFiles(directory, files)
    const record = {
      version: plan.version,
      entryDocument: 'index',
      canonicalUrl: plan.canonicalUrl,
      origins: [],
      files: files.map((file) => file.path),
      hashes: files,
      reconstruction,
      referenceUnavailable: 'FIXED_FONT_PROGRAM_DIFFERS',
      title: plan.title,
      provenance: {
        sourceKind: 'adapted-original-static',
        sourceCodeCopied: true,
        sourceSignature: plan.sourceSignature,
        canonicalUrl: plan.canonicalUrl,
        referenceStatus: 'not-verified',
        originalComparison: 'not-verified',
        sourceReference: plan.sourceReference,
      },
      referenceUrl: plan.sourceFiles.find((file) => file.path === '/index.html').url,
    }
    catalog[plan.slug] = record
    artifacts.push({
      ...record,
      slug: plan.slug,
      directory,
      files,
      artifactSha256: hash(JSON.stringify(files)),
      sourceSignature: plan.sourceSignature,
      sourceDirectory: path.join(sourceDirectory, 'source'),
      planPath,
      sourceManifest: manifest,
    })
  }
  return { catalog, artifacts }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/fixed-font-static-stage')
  if (process.argv.includes('author')) await authorLegacy74FixedFontStatic(root)
  const result = await prepareLegacy74FixedFontStatic({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(result.catalog, null, 2) + '\n',
  )
  await fs.writeFile(
    path.join(stage, 'artifacts.json'),
    JSON.stringify(result.artifacts, null, 2) + '\n',
  )
  log(
    JSON.stringify({
      prepared: result.artifacts.map((item) => ({
        slug: item.slug,
        version: item.version,
        files: item.files.length,
      })),
    }),
  )
}
