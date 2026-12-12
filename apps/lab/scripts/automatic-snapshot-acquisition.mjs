/* eslint-disable no-control-regex -- Explicitly reject control bytes in source identities and resource paths. */
import { readFile, mkdir, lstat, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { TextDecoder } from 'node:util'
import { createHash } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { parse as parseHtml } from 'parse5'
import { parse as parseJavaScript } from '@babel/parser'
import {
  verifyAutomaticExternalPackage,
  verifyAutomaticExternalFonts,
  loadApprovedAutomaticVendorPackets,
  prepareAutomaticExternalResources,
} from './automatic-external-resources.mjs'
import {
  verifyAutomaticExternalFontsV2,
  prepareAutomaticExternalResourcesV2,
  loadApprovedAutomaticVendorPacketsV2,
} from './automatic-external-resources-v2.mjs'
import { nonDeployableLibrary } from './deployable-assets.mjs'
import { restrictedSourceFor } from './source-restriction-guards.mjs'
import { sourceContentProblem } from './source-content-quality.mjs'
import {
  automaticLegacyUrl,
  parseAutomaticLegacyDocument,
  legacyPlatformEdits,
} from './automatic-legacy-source.mjs'

const MAX_FILES = 38,
  MAX_FILE_BYTES = 3 * 1024 * 1024,
  MAX_BYTES = 10 * 1024 * 1024
const modulePath = fileURLToPath(import.meta.url)
const comparePath = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const deniedOrigins = new Set()
let nextLegacyRequest = 0
const isFontPackage = (p) => ['google-fonts', 'google-fonts-v2'].includes(p.kind)
class Hold extends Error {
  constructor(code, detail = code, blockedOrigin) {
    super(detail)
    this.code = code
    this.blockedOrigin = blockedOrigin
  }
}
const hold = (code, detail, origin) => {
  throw new Hold(code, detail, origin)
}

export function applyAutomaticSourceEdits(text, edits) {
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end)
  let end = 0
  for (const edit of sorted) {
    if (
      !Number.isInteger(edit.start) ||
      !Number.isInteger(edit.end) ||
      edit.start < end ||
      edit.end < edit.start ||
      edit.end > text.length ||
      typeof edit.replacement !== 'string'
    )
      hold('INVALID_TRANSFORM_EDIT')
    end = edit.end
  }
  for (const edit of sorted.reverse())
    text = text.slice(0, edit.start) + edit.replacement + text.slice(edit.end)
  return text
}
function checkText(text) {
  if (/[A-Za-z0-9_]{2049}/.test(text)) hold('SOURCE_SCAN_COMPLEXITY_LIMIT')
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) hold('SOURCE_CONTROL_CHARACTER')
  if (
    /[?&](?:api[_-]?key|access[_-]?token|token|secret|auth|password|signature)=[^"'&<>\s]{4,}/i.test(
      text,
    )
  )
    hold('SOURCE_CONTAINS_CREDENTIAL')
  if (/creativecommons[.]org\/licenses\/by-nc(?:-|\/)/i.test(text))
    hold('RESTRICTIVE_SOURCE_LICENSE')
  if (nonDeployableLibrary(text)) hold('NON_DEPLOYABLE_DEPENDENCY')
  if (
    /non[- ]commercial(?:\s+use)?\s+only|CC[- ]BY[- ]NC|personal\s+use\s+only|License:[^\n]*(?:non-commercial|noncommercial)/i.test(
      text,
    )
  )
    hold('RESTRICTIVE_SOURCE_LICENSE')
  if (
    /(?:google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|analytics\.tiktok\.com|static\.hotjar\.com|\bgtag\s*\(\s*['"]config)/i.test(
      text,
    )
  )
    hold('TRACKER_NOT_ALLOWED')
  if (
    /(?:api[_-]?key|access[_-]?token|client[_-]?secret|authorization|secret)["']?\s*[:=]\s*["'][^"']{8,}["']|\b(?:AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]+)/i.test(
      text,
    )
  )
    hold('SOURCE_CONTAINS_CREDENTIAL')
}
function safePath(value) {
  if (
    !value.startsWith('/') ||
    value.includes('\\') ||
    value.includes('%') ||
    /[\x00-\x20\x7f:?*<>|]/.test(value)
  )
    hold('UNSAFE_RESOURCE_PATH')
  const parts = value.slice(1).split('/')
  if (
    !parts.length ||
    parts.some(
      (s) =>
        !s ||
        s.startsWith('.') ||
        s.includes('..') ||
        s.endsWith('.') ||
        !/^[A-Za-z0-9_@.-]+$/.test(s) ||
        /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s),
    )
  )
    hold('UNSAFE_RESOURCE_PATH')
  return value
}
function resource(raw, base, rawOrigin, vendorContext) {
  if (vendorContext && typeof raw === 'string') {
    let normalized
    try {
      normalized = new URL(raw, base).href
    } catch {
      // Unmatched input continues through the unchanged strict resource checks below.
    }
    const vendor = vendorContext.resources.get(normalized)
    if (vendor)
      return {
        path: vendor.path,
        url: vendor.url,
        fragment: '',
        extension: path.posix.extname(vendor.path).toLowerCase(),
        thirdParty: true,
      }
  }
  if (typeof raw !== 'string' || !raw || raw.length > 2000000) hold('INVALID_RESOURCE_REFERENCE')
  if (raw.startsWith('#')) {
    if (/[\x00-\x20\x7f]/.test(raw)) hold('UNSAFE_RESOURCE_FRAGMENT')
    return null
  }
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif|svg\+xml)[;,]/i.test(raw)) {
    if (/^data:image\/svg\+xml/i.test(raw)) {
      const comma = raw.indexOf(',')
      let svg
      try {
        svg = /;base64,/i.test(raw.slice(0, comma + 1))
          ? Buffer.from(raw.slice(comma + 1), 'base64').toString('utf8')
          : decodeURIComponent(raw.slice(comma + 1))
      } catch {
        hold('INVALID_DATA_IMAGE')
      }
      if (/<script\b|\bon\w+\s*=|<!ENTITY/i.test(svg)) hold('UNSAFE_DATA_SVG')
      for (const m of svg.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi))
        if (!(m[1] ?? m[2] ?? m[3]).startsWith('#')) hold('UNSAFE_DATA_SVG')
      for (const m of svg.matchAll(/url\(\s*["']?([^)'"\s]+)/gi))
        if (!m[1].startsWith('#')) hold('UNSAFE_DATA_SVG')
    }
    return null
  }
  if (/^(?:data|blob|javascript|file|ftp):/i.test(raw)) hold('UNSUPPORTED_RESOURCE_SCHEME')
  if (/[\x00-\x20\x7f\\%]/.test(raw) || /(?:^|\/)\.\.(?:\/|[?#]|$)|\/\.(?:\/|[?#]|$)/.test(raw))
    hold('UNSAFE_RESOURCE_PATH')
  let url
  try {
    url = new URL(raw, base)
  } catch {
    hold('INVALID_RESOURCE_URL')
  }
  if (url.username || url.password || url.protocol !== 'https:' || url.port)
    hold('UNSAFE_RESOURCE_URL')
  if (
    url.origin !== rawOrigin &&
    url.origin !== rawOrigin.replace('.codepenusercontent.com', '.codepen.dev')
  )
    hold('EXTERNAL_RESOURCE_NOT_BUNDLED', '외부 런타임 리소스는 자동으로 내려받지 않습니다.')
  if (url.origin !== rawOrigin) url.hostname = new URL(rawOrigin).hostname
  safePath(url.pathname)
  for (const [key, value] of url.searchParams) {
    if (/token|key|secret|auth|signature|password/i.test(key)) hold('SENSITIVE_RESOURCE_REFERENCE')
    if (!/^(?:v|ver|version|t|cache|cb)$/.test(key) || !/^[A-Za-z0-9_.-]{1,128}$/.test(value))
      hold('UNSUPPORTED_RESOURCE_QUERY')
  }
  const extension = path.posix.extname(url.pathname).toLowerCase()
  if (
    ![
      '.html',
      '.css',
      '.js',
      '.mjs',
      '.svg',
      '.png',
      '.jpg',
      '.jpeg',
      '.gif',
      '.webp',
      '.avif',
      '.woff',
      '.woff2',
      '.ttf',
      '.otf',
    ].includes(extension)
  )
    hold('UNSUPPORTED_RESOURCE_TYPE')
  return { path: url.pathname, url: url.href.replace(/#.*$/, ''), fragment: url.hash, extension }
}
function literalEdits(text, base, rawOrigin, offset = 0, vendorContext) {
  const references = [],
    code = new Uint8Array(text.length)
  let quote = null,
    comment = false,
    escaped = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i],
      next = text[i + 1]
    if (comment) {
      if (ch === '*' && next === '/') {
        comment = false
        i++
      }
      continue
    }
    if (quote) {
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '/' && next === '*') {
      comment = true
      i++
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    code[i] = 1
  }
  if (quote || comment) hold('UNSUPPORTED_CSS_SYNTAX')
  for (const m of text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)) {
    if (!code[m.index]) continue
    const ref = resource((m[1] ?? m[2] ?? m[3] ?? '').trim(), base, rawOrigin, vendorContext)
    if (ref)
      references.push({
        ...ref,
        start: offset + m.index,
        end: offset + m.index + m[0].length,
        reason: 'css-resource-url',
        format: 'css-url',
      })
  }
  for (const m of text.matchAll(/@import\s+("([^"]+)"|'([^']+)')/gi)) {
    if (!code[m.index]) continue
    const ref = resource(m[2] ?? m[3], base, rawOrigin, vendorContext)
    if (ref)
      references.push({
        ...ref,
        start: offset + m.index,
        end: offset + m.index + m[0].length,
        reason: 'css-resource-url',
        format: 'css-import',
      })
  }
  const starts = [...text.matchAll(/\burl\(/gi)].filter((m) => code[m.index]),
    parsed = [...text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)].filter(
      (m) => code[m.index],
    )
  if (starts.length !== parsed.length) hold('UNSUPPORTED_CSS_URL_SYNTAX')
  return references
}
/** Exact source-bound non-resource attribute operation. No script rewrite,
 * general setAttribute permission or network attribute exception is introduced. */
export function approvedAutomaticLocalAttributeOperation({ text, node, sourceUrl, offset = 0 }) {
  if (
    offset !== 0 ||
    sourceUrl !==
      'https://019c824b-dc8e-715f-8263-4fbc4a7ca47d.codepenusercontent.com/pinch-zoom.d861f6a11d567fbc7ae8.js' ||
    hash(Buffer.from(text)) !==
      '4ebc9409d33b08b6bda056923d398154cadcbb33dd2bb65873f496903ab34f31' ||
    node?.type !== 'CallExpression' ||
    node.start !== 3655 ||
    node.end !== 3701 ||
    node.callee?.object?.type !== 'ThisExpression' ||
    node.callee?.property?.name !== 'setAttribute' ||
    node.arguments?.[0]?.type !== 'Identifier' ||
    node.arguments[0].name !== 'minScaleAttr' ||
    node.arguments?.[1]?.type !== 'CallExpression' ||
    node.arguments[1].callee?.name !== 'String'
  )
    return false
  const ast = parseJavaScript(text, { sourceType: 'module' }),
    definitions = ast.program.body
      .filter((n) => n.type === 'VariableDeclaration' && n.kind === 'const')
      .flatMap((n) => n.declarations)
      .filter((n) => n.id?.name === 'minScaleAttr')
  return (
    definitions.length === 1 &&
    definitions[0].init?.type === 'StringLiteral' &&
    definitions[0].init.value === 'min-scale'
  )
}
function scriptEdits(text, base, rawOrigin, offset = 0, vendorContext) {
  let ast
  try {
    ast = parseJavaScript(text, {
      sourceType: 'unambiguous',
      createImportExpressions: true,
      allowReturnOutsideFunction: true,
    })
  } catch {
    hold('UNSUPPORTED_SCRIPT_SYNTAX')
  }
  const references = [],
    handled = new Set()
  const add = (node, dynamicImport = false) => {
    if (!node || node.type !== 'StringLiteral') hold('DYNAMIC_IMPORT_NOT_STATIC')
    let specifier = node.value
    if (!/^(?:\.?\.?\/|https:\/\/)/.test(specifier)) {
      const key =
        vendorContext &&
        [...vendorContext.imports.keys()]
          .filter((k) => k === specifier || (k.endsWith('/') && specifier.startsWith(k)))
          .sort((a, b) => b.length - a.length)[0]
      if (!key) hold('BARE_MODULE_SPECIFIER_UNSUPPORTED')
      specifier =
        vendorContext.imports.get(key) + (key.endsWith('/') ? specifier.slice(key.length) : '')
    }
    const ref = resource(specifier, base, rawOrigin, vendorContext)
    if (!ref) hold('INVALID_MODULE_REFERENCE')
    references.push({
      ...ref,
      start: offset + node.start,
      end: offset + node.end,
      reason: 'js-module-specifier',
      dynamicImport,
      format: 'js',
    })
    handled.add(node)
  }
  function walk(node) {
    if (!node || typeof node !== 'object') return
    if (
      ['ImportDeclaration', 'ExportAllDeclaration', 'ExportNamedDeclaration'].includes(node.type) &&
      node.source
    )
      add(node.source)
    if (node.type === 'ImportExpression') add(node.source, true)
    if (['CallExpression', 'NewExpression'].includes(node.type)) {
      const name = node.callee?.name ?? node.callee?.property?.name ?? node.callee?.property?.value
      if (['eval', 'Function'].includes(name)) hold('UNSAFE_DYNAMIC_CODE')
      if (['createElement', 'createElementNS'].includes(name)) {
        if (
          name === 'createElementNS' &&
          node.arguments[0]?.type === 'StringLiteral' &&
          [
            'http://www.w3.org/2000/svg',
            'http://www.w3.org/1999/xhtml',
            'http://www.w3.org/1999/xlink',
          ].includes(node.arguments[0].value)
        )
          handled.add(node.arguments[0])
        const argument = node.arguments?.[name === 'createElementNS' ? 1 : 0]
        if (argument?.type !== 'StringLiteral' || argument.value.toLowerCase() === 'script')
          hold('DYNAMIC_SCRIPT_NOT_SUPPORTED')
      }
      if (['write', 'writeln'].includes(name) && node.callee?.object?.name === 'document')
        hold('DYNAMIC_SCRIPT_NOT_SUPPORTED')
      if (
        [
          'Worker',
          'SharedWorker',
          'WebSocket',
          'XMLHttpRequest',
          'Blob',
          'createObjectURL',
          'require',
        ].includes(name)
      )
        hold('DYNAMIC_RESOURCE_NOT_SUPPORTED')
      if (
        ['setTimeout', 'setInterval'].includes(name) &&
        node.arguments?.[0]?.type === 'StringLiteral'
      )
        hold('UNSAFE_DYNAMIC_CODE')
      if (
        name === 'setAttribute' &&
        approvedAutomaticLocalAttributeOperation({ text, node, sourceUrl: base, offset })
      ) {
        // Proven non-resource min-scale setter in this exact original file.
      } else if (['fetch', 'load', 'setAttribute', 'URL', 'Audio'].includes(name))
        hold('DYNAMIC_RESOURCE_NOT_SUPPORTED')
    }
    if (node.type === 'StringLiteral' && !handled.has(node)) {
      if (/^(?:https?:)?\/\//.test(node.value)) hold('EXTERNAL_RESOURCE_NOT_BUNDLED')
      if (/^data:(?!image\/)/i.test(node.value)) hold('UNSUPPORTED_RESOURCE_SCHEME')
      if (
        /^(?:\.\.?\/|\/).+\.(?:m?js|css|svg|png|jpe?g|gif|webp|avif|woff2?|ttf|otf)(?:[?#]|$)/i.test(
          node.value,
        )
      )
        hold('DYNAMIC_RESOURCE_NOT_SUPPORTED')
    }
    for (const [k, value] of Object.entries(node)) {
      if (['loc', 'extra', 'comments', 'tokens', 'errors'].includes(k)) continue
      if (Array.isArray(value)) value.forEach(walk)
      else if (value && typeof value === 'object') walk(value)
    }
  }
  walk(ast.program)
  return references
}
function htmlEdits(text, base, rawOrigin, svg = false, vendorContext, legacy = false) {
  const tree = parseHtml(text, { sourceCodeLocationInfo: true }),
    references = [],
    edits = legacy ? legacyPlatformEdits(text) : [],
    styleAttributes = []
  let headEnd
  function walk(node) {
    const location = node.sourceCodeLocation,
      attrs = node.attrs ?? [],
      attr = (name) => attrs.find((a) => (a.prefix ? a.prefix + ':' : '') + a.name === name)?.value
    if (
      location &&
      edits.some(
        (e) =>
          e.reason === 'legacy-platform-node-remove' &&
          e.start === location.startOffset &&
          e.end === location.endOffset,
      )
    )
      return
    if (node.tagName === 'head' && location?.startTag) headEnd = location.startTag.endOffset
    if (node.tagName === 'base') {
      const href = attr('href')
      if (href) {
        let u
        try {
          u = new URL(href, base)
        } catch {
          hold('INVALID_SOURCE_BASE')
        }
        if (
          u.origin !== rawOrigin ||
          !['/', '/index.html'].includes(u.pathname) ||
          u.search ||
          u.hash
        )
          hold('EXTERNAL_RESOURCE_NOT_BUNDLED')
      }
      if (!location) hold('SOURCE_LOCATION_MISSING')
      edits.push({
        start: location.startOffset,
        end: location.endOffset,
        replacement: '',
        reason: 'html-base-remove',
      })
    }
    if (['iframe', 'object', 'embed'].includes(node.tagName) || attr('srcdoc'))
      hold('NESTED_DOCUMENT_NOT_SUPPORTED')
    if (attr('srcset')) hold('SRCSET_NOT_SUPPORTED')
    if (
      vendorContext &&
      node.tagName === 'link' &&
      /^(?:preconnect|dns-prefetch)$/i.test(attr('rel') || '')
    ) {
      edits.push({
        start: location.startOffset,
        end: location.endOffset,
        replacement: '',
        reason: 'html-external-resource-hint-remove',
      })
      return
    }
    const names = []
    if (
      ['script', 'img', 'source', 'input', 'video', 'audio', 'track', 'image'].includes(
        node.tagName,
      ) &&
      attr('src')
    )
      names.push('src')
    if (node.tagName === 'video' && attr('poster')) names.push('poster')
    if (
      node.tagName === 'link' &&
      /(?:^|\s)(?:stylesheet|icon|apple-touch-icon(?:-precomposed)?)(?:\s|$)/i.test(
        attr('rel') || '',
      ) &&
      attr('href')
    )
      names.push('href')
    if (
      node.tagName === 'link' &&
      /(?:^|\s)(?:modulepreload|preload)(?:\s|$)/i.test(attr('rel') || '') &&
      attr('href')
    ) {
      if (
        /(?:^|\s)preload(?:\s|$)/i.test(attr('rel')) &&
        !['script', 'style', 'image', 'font'].includes(attr('as') || '')
      )
        hold('UNSUPPORTED_PRELOAD_TYPE')
      names.push('href')
    }
    if (['image', 'use'].includes(node.tagName)) {
      if (attr('href')) names.push('href')
      if (attr('xlink:href')) names.push('xlink:href')
    }
    for (const name of names) {
      const ref = resource(attr(name), base, rawOrigin, vendorContext)
      if (!ref) continue
      const span = location?.attrs?.[name]
      if (!span) hold('SOURCE_LOCATION_MISSING')
      references.push({
        ...ref,
        start: span.startOffset,
        end: span.endOffset,
        reason: 'html-resource-attribute',
        format: 'html',
        attribute: name,
      })
    }
    for (const a of attrs) {
      if (/^on[a-z]+$/i.test(a.name)) {
        const refs = scriptEdits(a.value, base, rawOrigin, 0, vendorContext)
        if (refs.length) hold('INLINE_HANDLER_RESOURCE_NOT_SUPPORTED')
      }
    }
    const style = attr('style')
    if (style && /url\(|@import/i.test(style)) {
      const refs = literalEdits(style, base, rawOrigin, 0, vendorContext),
        span = location?.attrs?.style
      if (refs.length) {
        if (!span) hold('SOURCE_LOCATION_MISSING')
        references.push(...refs.map((r) => ({ ...r, skipStandalone: true })))
        styleAttributes.push({
          start: span.startOffset,
          end: span.endOffset,
          value: style,
          references: refs,
        })
      }
    }
    if (node.tagName === 'style' && location?.startTag && location.endTag)
      references.push(
        ...literalEdits(
          text.slice(location.startTag.endOffset, location.endTag.startOffset),
          base,
          rawOrigin,
          location.startTag.endOffset,
          vendorContext,
        ),
      )
    if (node.tagName === 'script') {
      if (svg) hold('SCRIPTED_SVG_NOT_SUPPORTED')
      const type = (attr('type') || '').toLowerCase()
      if (type === 'importmap') {
        if (attr('src') || !location?.startTag || !location.endTag) hold('IMPORT_MAP_INVALID')
        let map
        try {
          map = JSON.parse(text.slice(location.startTag.endOffset, location.endTag.startOffset))
        } catch {
          hold('IMPORT_MAP_INVALID')
        }
        if (
          !map ||
          typeof map !== 'object' ||
          Array.isArray(map) ||
          ['imports', 'scopes'].some(
            (k) =>
              map[k] !== undefined &&
              (!map[k] || typeof map[k] !== 'object' || Array.isArray(map[k])),
          )
        )
          hold('IMPORT_MAP_INVALID')
        if (vendorContext) {
          if (map.scopes && Object.keys(map.scopes).length)
            hold('EXTERNAL_IMPORT_MAP_SCOPES_UNSUPPORTED')
          for (const [key, value] of Object.entries(map.imports ?? {})) {
            if (typeof value !== 'string') hold('EXTERNAL_IMPORT_MAP_INVALID')
            if (vendorContext.imports.has(key) && vendorContext.imports.get(key) !== value)
              hold('EXTERNAL_IMPORT_MAP_CONFLICT')
            vendorContext.imports.set(key, value)
          }
        }
        edits.push({
          start: location.startOffset,
          end: location.endOffset,
          replacement: '',
          reason: 'html-unused-importmap-remove',
        })
      }
      if (
        !attr('src') &&
        ['', 'module', 'text/javascript', 'application/javascript'].includes(type) &&
        location?.startTag &&
        location.endTag
      )
        references.push(
          ...scriptEdits(
            text.slice(location.startTag.endOffset, location.endTag.startOffset),
            base,
            rawOrigin,
            location.startTag.endOffset,
            vendorContext,
          ),
        )
    }
    for (const child of node.childNodes ?? []) walk(child)
    if (node.content) walk(node.content)
  }
  walk(tree)
  if (!svg) {
    const start = headEnd ?? text.match(/^\s*<!doctype[^>]*>/i)?.[0].length ?? 0
    edits.push({ start, end: start, reason: 'html-base-insert', baseInsert: true })
  }
  return { references, edits, styleAttributes }
}
function analyze(file, rawOrigin, vendorContext) {
  const extension = path.posix.extname(file.path).toLowerCase()
  if (file.contentType.includes('text/html') && extension !== '.html')
    hold('RESOURCE_HTML_MASQUERADE')
  if (!['.html', '.svg', '.js', '.mjs', '.css'].includes(extension)) {
    const b = file.bytes,
      magic = {
        '.png': b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
        '.jpg': b[0] === 255 && b[1] === 216 && b[2] === 255,
        '.jpeg': b[0] === 255 && b[1] === 216 && b[2] === 255,
        '.gif': /^GIF8[79]a$/.test(b.subarray(0, 6).toString()),
        '.webp': b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP',
        '.avif':
          b.subarray(4, 8).toString() === 'ftyp' && /avif|avis/.test(b.subarray(8, 32).toString()),
        '.woff': b.subarray(0, 4).toString() === 'wOFF',
        '.woff2': b.subarray(0, 4).toString() === 'wOF2',
        '.ttf':
          b.subarray(0, 4).equals(Buffer.from([0, 1, 0, 0])) ||
          b.subarray(0, 4).toString() === 'true',
        '.otf': b.subarray(0, 4).toString() === 'OTTO',
      }
    if (!magic[extension]) hold('INVALID_BINARY_RESOURCE')
    return { references: [], edits: [] }
  }
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(file.bytes)
  } catch {
    hold('SOURCE_NOT_UTF8')
  }
  checkText(text)
  if (
    extension !== '.html' &&
    (/^\s*(?:<!doctype\s+html|<html\b)/i.test(text) || file.contentType.includes('text/html'))
  )
    hold('RESOURCE_HTML_MASQUERADE')
  if (
    extension === '.html' &&
    (/<(?:title|h1)[^>]*>\s*(?:just a moment|access denied|sign in|log in|404|not found|pen not found|this pen is private|application error)/i.test(
      text,
    ) ||
      /cf-chl-|challenge-platform|<form[^>]+(?:login|signin)/i.test(text))
  )
    hold('SOURCE_IS_LOGIN_OR_ERROR_DOCUMENT')
  if (
    extension === '.svg' &&
    (/<!ENTITY|<!DOCTYPE[^>]+(?:SYSTEM|PUBLIC)/i.test(text) || !/<svg\b/i.test(text))
  )
    hold('INVALID_SVG_RESOURCE')
  if (extension === '.html' || extension === '.svg')
    return {
      ...htmlEdits(text, file.url, rawOrigin, extension === '.svg', vendorContext, file.legacy),
      text,
    }
  return {
    references:
      extension === '.css'
        ? literalEdits(text, file.url, rawOrigin, 0, vendorContext)
        : scriptEdits(text, file.url, rawOrigin, 0, vendorContext),
    edits: [],
    text,
  }
}
async function limitedBody(response, state) {
  const length = Number(response.headers.get('content-length'))
  if (length > MAX_FILE_BYTES) hold('SOURCE_FILE_LIMIT')
  const reader = response.body?.getReader(),
    chunks = []
  let size = 0
  if (!reader) return Buffer.alloc(0)
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      state.total += value.byteLength
      if (size > MAX_FILE_BYTES || state.total > MAX_BYTES) {
        void reader.cancel().catch(() => {})
        hold(size > MAX_FILE_BYTES ? 'SOURCE_FILE_LIMIT' : 'SOURCE_TOTAL_LIMIT')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks)
}
async function getSource(url, state) {
  let current = url
  const visited = new Set()
  for (let redirect = 0; redirect < 4; redirect++) {
    const origin = new URL(current).origin
    if (state.blocked.has(origin))
      hold('SOURCE_ORIGIN_BLOCKED', '이 실행에서 접근이 차단된 origin입니다.', origin)
    if (visited.has(current)) hold('REDIRECT_LOOP')
    visited.add(current)
    if (origin === 'https://cdpn.io') {
      const slot = Math.max(Date.now(), nextLegacyRequest)
      nextLegacyRequest = slot + 550
      await wait(Math.max(0, slot - Date.now()))
    }
    let response
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await state.fetcher(current, {
          method: 'GET',
          redirect: 'manual',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: globalThis.AbortSignal.timeout(15000),
          headers: {
            accept: 'text/html,text/css,application/javascript,image/*,font/*;q=0.8',
            'user-agent': 'KwakMotionLab/automatic-source/0.1',
          },
        })
      } catch (error) {
        if (!['TimeoutError', 'AbortError'].includes(error.name) && error.code !== 'ETIMEDOUT')
          hold('SOURCE_NETWORK_FAILED')
        if (attempt === 2) hold('SOURCE_TIMEOUT')
        await state.retryWait(attempt === 0 ? 5000 : 20000)
        continue
      }
      state.requests.push({ url: current, status: response.status, method: 'GET' })
      if ([403, 429].includes(response.status)) {
        state.blocked.add(origin)
        if (response.body) void response.body.cancel().catch(() => {})
        hold('SOURCE_ACCESS_BLOCKED', '접근 차단 응답 후 해당 origin을 중단했습니다.', origin)
      }
      if (response.redirected || (response.url && response.url !== current))
        hold('FETCHER_FOLLOWED_UNVALIDATED_REDIRECT')
      if (response.status >= 500 && response.status <= 599) {
        if (attempt === 2) hold('SOURCE_UNAVAILABLE')
        await state.retryWait(attempt === 0 ? 5000 : 20000)
        continue
      }
      if (response.status === 200) {
        try {
          return { response, url: current, bytes: await limitedBody(response, state) }
        } catch (error) {
          if (!['TimeoutError', 'AbortError'].includes(error.name)) throw error
          if (attempt === 2) hold('SOURCE_TIMEOUT')
          await state.retryWait(attempt === 0 ? 5000 : 20000)
          continue
        }
      }
      break
    }
    if (response.status >= 300 && response.status < 400) {
      if (origin === 'https://cdpn.io') hold('LEGACY_UNAPPROVED_REDIRECT')
      const location = response.headers.get('location')
      if (!location) hold('REDIRECT_WITHOUT_LOCATION')
      let redirectUrl
      try {
        redirectUrl = new URL(location, current)
      } catch {
        hold('INVALID_REDIRECT')
      }
      if (
        redirectUrl.origin === 'https://codepen.io' &&
        redirectUrl.pathname === new URL(state.canonicalUrl).pathname &&
        redirectUrl.searchParams.get('upsell') === 'live-preview-redirect-upsell'
      )
        hold(
          'PUBLIC_RAW_ACCESS_REQUIRED',
          '공식 Raw 접근이 공개되지 않아 editor upsell 이동은 따르지 않습니다.',
        )
      if (redirectUrl.origin !== origin) hold('UNAPPROVED_REDIRECT_ORIGIN')
      const next = resource(location, current, origin)
      if (!next) hold('INVALID_REDIRECT')
      current = next.url
      continue
    }
    return { response, url: current }
  }
  hold('TOO_MANY_REDIRECTS')
}
async function safeWrite(root, relative, bytes) {
  if (relative.split('/').some((s) => !s || s === '.' || s === '..')) hold('OUTPUT_PATH_ESCAPE')
  const target = path.resolve(root, relative),
    base = path.resolve(root)
  if (!target.startsWith(base + path.sep)) hold('OUTPUT_PATH_ESCAPE')
  let cursor = base
  for (const segment of relative.split('/').slice(0, -1)) {
    cursor = path.join(cursor, segment)
    await mkdir(cursor, { recursive: true })
    if ((await lstat(cursor)).isSymbolicLink()) hold('OUTPUT_SYMLINK_NOT_ALLOWED')
  }
  try {
    const stat = await lstat(target)
    if (stat.isSymbolicLink() || !stat.isFile()) hold('OUTPUT_SYMLINK_NOT_ALLOWED')
    if (hash(await readFile(target)) !== hash(bytes)) hold('IMMUTABLE_OUTPUT_CONFLICT')
    return
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  await writeFile(target, bytes, { flag: 'wx' })
}
const MIT =
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n'
export async function acquireAutomaticSnapshot(target, options = {}) {
  const rawFiles = new Map(),
    state = {
      fetcher: options.fetcher ?? globalThis.fetch,
      retryWait: options.retryWait ?? wait,
      blocked: options.blockedOrigins ?? deniedOrigins,
      total: 0,
      requests: [],
    }
  let rawOrigin,
    referenceUrl,
    root,
    legacySource,
    sourceAcquired,
    effectiveCreator = target?.creatorName
  try {
    if (
      options.vendorPackages !== undefined &&
      (!Array.isArray(options.vendorPackages) || options.vendorPackages.length > 5)
    )
      hold('EXTERNAL_VENDOR_PACKAGES_INVALID')
    if (
      options.vendorFonts !== undefined &&
      (!Array.isArray(options.vendorFonts) || options.vendorFonts.length > 5)
    )
      hold('EXTERNAL_VENDOR_FONTS_INVALID')
    const verifyFontPacket = (packet, index) => {
      const p = verifyAutomaticExternalFonts(packet)
      if (
        p.licenses.length !== 1 ||
        p.stylesheetRecords.some((r) => new URL(r.url).origin !== 'https://fonts.googleapis.com')
      )
        hold('EXTERNAL_FONT_PACKET_REQUIRES_SEPARATE_APPROVAL')
      return {
        ...p,
        kind: 'google-fonts',
        fontPacketIndex: index,
        fontPacketSha256: hash(Buffer.from(JSON.stringify(packet))),
      }
    }
    if (
      options.vendorFontsV2 !== undefined &&
      (!Array.isArray(options.vendorFontsV2) || options.vendorFontsV2.length > 1)
    )
      hold('EXTERNAL_VENDOR_FONTS_V2_INVALID')
    const verifyFontPacketV2 = (packet, index) => ({
      ...verifyAutomaticExternalFontsV2(packet),
      fontPacketIndex: index,
      fontPacketSha256: hash(Buffer.from(JSON.stringify(packet))),
    })
    const verifiedFonts = (options.vendorFonts ?? []).map(verifyFontPacket),
      verifiedFontsV2 = (options.vendorFontsV2 ?? []).map(verifyFontPacketV2)
    let registryBinding
    const verifiedVendors = [
      ...(options.vendorPackages ?? []).map(verifyAutomaticExternalPackage),
      ...verifiedFonts,
      ...verifiedFontsV2,
    ]
    let vendorContext = verifiedVendors.length
      ? { resources: new Map(), imports: new Map() }
      : undefined
    const registerVendors = () => {
      for (const pkg of verifiedVendors)
        for (const r of pkg.resources) {
          if (vendorContext.resources.has(r.url)) hold('EXTERNAL_DUPLICATE_RESOURCE')
          const font = isFontPackage(pkg),
            format = r.contentType.startsWith('text/css') ? 'stylesheet' : 'font',
            bindings =
              pkg.kind === 'google-fonts-v2'
                ? pkg.familyBindings.filter(
                    (f) => format === 'stylesheet' || f.fontFiles.some((ff) => ff.url === r.url),
                  )
                : []
          vendorContext.resources.set(r.url, {
            ...r,
            packageName: pkg.name,
            packageVersion: pkg.version,
            licenseCode: pkg.licenseCode,
            ...(pkg.kind === 'google-fonts-v2'
              ? {
                  kind: pkg.kind,
                  format,
                  fontFamilies: bindings.map((f) => f.family),
                  licenseSha256s: bindings.map((f) => f.licenseSha256),
                }
              : {
                  licenseSha256: (pkg.license ?? pkg.licenses[0]).sha256,
                  ...(font ? { kind: pkg.kind, format } : {}),
                }),
          })
        }
    }
    registerVendors()
    if (
      !target ||
      typeof target.slug !== 'string' ||
      typeof target.canonicalUrl !== 'string' ||
      typeof target.creatorName !== 'string' ||
      target.creatorName.length > 300 ||
      (typeof target.candidateVersion === 'number' &&
        (!Number.isSafeInteger(target.candidateVersion) || target.candidateVersion < 1)) ||
      String(target.candidateVersion).length > 128 ||
      !String(options.directory ?? '').trim() ||
      !/^[-a-z0-9]{1,128}$/.test(target.slug) ||
      !target.creatorName ||
      /[\x00-\x1f\x7f]/.test(target.creatorName) ||
      target.licenseCode !== 'MIT' ||
      typeof target.candidateId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(target.candidateId) ||
      !['number', 'string'].includes(typeof target.candidateVersion) ||
      !String(target.candidateVersion) ||
      /[\x00-\x1f\x7f]/.test(String(target.candidateVersion)) ||
      typeof options.directory !== 'string'
    )
      hold('INVALID_ACQUISITION_TARGET')
    let canonical
    try {
      canonical = new URL(target.canonicalUrl)
    } catch {
      hold('INVALID_CANONICAL_URL')
    }
    const identity = canonical.pathname.match(
      /^\/(?:editor\/|team\/)?[A-Za-z0-9_-]+\/pen\/([A-Za-z0-9-]+)$/,
    )
    if (
      canonical.origin !== 'https://codepen.io' ||
      canonical.username ||
      canonical.password ||
      canonical.search ||
      canonical.hash ||
      !identity
    )
      hold('INVALID_CANONICAL_URL')
    state.canonicalUrl = target.canonicalUrl
    const uuid = identity[1],
      legacy = !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(uuid)
    if (restrictedSourceFor(target)) hold('RESTRICTIVE_SOURCE_LICENSE')
    root = path.resolve(options.directory)
    await mkdir(root, { recursive: true })
    root = await realpath(root)
    if (legacy) {
      referenceUrl = automaticLegacyUrl(target.canonicalUrl)
      rawOrigin = 'https://cdpn.io'
      const wrapper = await getSource(referenceUrl, state)
      if (wrapper.response.status !== 200)
        hold(wrapper.response.status === 404 ? 'LEGACY_DOCUMENT_NOT_FOUND' : 'SOURCE_HTTP_ERROR')
      if (!/^text\/html(?:;|$)/i.test(wrapper.response.headers.get('content-type') ?? ''))
        hold('SOURCE_ENTRY_NOT_HTML')
      let wrapperText
      try {
        wrapperText = new TextDecoder('utf-8', { fatal: true }).decode(wrapper.bytes)
      } catch {
        hold('SOURCE_NOT_UTF8')
      }
      checkText(wrapperText)
      legacySource = parseAutomaticLegacyDocument(wrapperText, target.canonicalUrl)
      effectiveCreator = legacySource.identity.creatorSlug
      sourceAcquired = { kind: 'legacy-compiled-source', ...legacySource.identity }
      await safeWrite(root, 'legacy-source/wrapper.html', wrapper.bytes)
      await safeWrite(root, 'legacy-source/compiled.html', Buffer.from(legacySource.html))
    } else {
      rawOrigin = 'https://' + uuid.toLowerCase() + '.codepenusercontent.com'
      referenceUrl = rawOrigin + '/index.html'
    }
    const queue = [{ path: '/index.html', url: referenceUrl, extension: '.html' }],
      queued = new Map([['/index.html', referenceUrl]]),
      analyses = new Map()
    while (queue.length) {
      const ref = queue.shift()
      state.resourcePath = ref.path
      if (rawFiles.size >= MAX_FILES) hold('SOURCE_FILE_COUNT_LIMIT')
      const offlineVendor = vendorContext?.resources.get(ref.url)
      let got = offlineVendor
          ? {
              bytes: offlineVendor.data,
              url: offlineVendor.url,
              response: { status: 200, headers: { get: () => offlineVendor.contentType } },
            }
          : legacySource && ref.path === '/index.html'
            ? {
                bytes: Buffer.from(legacySource.html),
                url: referenceUrl,
                response: { status: 200, headers: { get: () => 'text/html; charset=utf-8' } },
              }
            : await getSource(ref.url, state),
        compiledFallback = false
      if (
        !legacy &&
        got.response.status === 404 &&
        ['.css', '.js', '.mjs'].includes(ref.extension)
      ) {
        const compiled = new URL(ref.url)
        compiled.hostname = uuid.toLowerCase() + '.codepen.dev'
        got = await getSource(compiled.href, state)
        compiledFallback = true
      }
      if (got.response.status !== 200)
        hold(
          got.response.status === 404 ? 'SOURCE_NOT_FOUND' : 'SOURCE_HTTP_ERROR',
          '원문 리소스가 정상 200 응답이 아닙니다.',
        )
      const bytes = got.bytes
      if (
        !sourceAcquired &&
        ref.path === '/index.html' &&
        bytes.length &&
        /^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(
          got.response.headers.get('content-type') ?? '',
        )
      ) {
        let rawText
        try {
          rawText = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
        } catch {
          hold('SOURCE_NOT_UTF8')
        }
        checkText(rawText)
        if (
          /cf-chl-|challenge-platform|<form[^>]+(?:login|signin)|<(?:title|h1)[^>]*>\s*(?:just a moment|access denied|sign in|log in|404|not found|pen not found|this pen is private|application error)/i.test(
            rawText,
          )
        )
          hold('SOURCE_IS_LOGIN_OR_ERROR_DOCUMENT')
        sourceAcquired = {
          kind: 'uuid-raw-source',
          sha256: hash(bytes),
          bytes: bytes.length,
        }
      }
      if (
        ref.path === '/index.html' &&
        options.vendorPackages === undefined &&
        options.vendorFonts === undefined &&
        options.vendorFontsV2 === undefined
      ) {
        const approved =
          (await loadApprovedAutomaticVendorPackets({
            canonicalUrl: target.canonicalUrl,
            entrySha256: hash(bytes),
          })) ??
          (await loadApprovedAutomaticVendorPacketsV2({
            canonicalUrl: target.canonicalUrl,
            entrySha256: hash(bytes),
          }))
        if (approved) {
          registryBinding = approved.binding
          options = {
            ...options,
            vendorPackages: approved.vendorPackages,
            vendorFonts: approved.vendorFonts,
            vendorFontsV2: approved.vendorFontsV2,
          }
          const nextFonts = approved.vendorFonts.map(verifyFontPacket),
            nextFontsV2 = (approved.vendorFontsV2 ?? []).map(verifyFontPacketV2)
          verifiedFonts.push(...nextFonts)
          verifiedFontsV2.push(...nextFontsV2)
          verifiedVendors.push(
            ...approved.vendorPackages.map(verifyAutomaticExternalPackage),
            ...nextFonts,
            ...nextFontsV2,
          )
          vendorContext = { resources: new Map(), imports: new Map() }
          registerVendors()
        }
      }
      if (!bytes.length && !['.js', '.mjs', '.css'].includes(ref.extension))
        hold('EMPTY_SOURCE_FILE')
      const contentType = (got.response.headers.get('content-type') || '').toLowerCase()
      if (!contentType) hold('SOURCE_CONTENT_TYPE_MISSING')
      if (
        ref.path === '/index.html' &&
        !/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/.test(contentType)
      )
        hold('SOURCE_ENTRY_NOT_HTML')
      const file = {
        path: ref.path,
        bytes,
        url: got.url,
        requestedUrl: ref.url,
        contentType,
        compiledFallback,
        ...(legacy && ref.path === '/index.html' ? { legacy: true } : {}),
        ...(offlineVendor ? { thirdParty: offlineVendor } : {}),
      }
      rawFiles.set(ref.path, file)
      const analysis = analyze(file, rawOrigin, vendorContext)
      analyses.set(ref.path, analysis)
      for (const dependency of analysis.references) {
        const old = queued.get(dependency.path)
        if (old && old !== dependency.url) hold('RESOURCE_PATH_COLLISION')
        if (!old) {
          queued.set(dependency.path, dependency.url)
          queue.push(dependency)
        }
      }
    }
    const contentProblem = sourceContentProblem(
      [...rawFiles.values()]
        .filter((f) => !f.thirdParty)
        .map((f) => ({ path: f.path, text: f.bytes.toString('utf8') })),
    )
    if (contentProblem) hold(contentProblem)
    const hasImportMaps = [...analyses.values()].some((a) =>
      a.edits.some((e) => e.reason === 'html-unused-importmap-remove'),
    )
    if (
      hasImportMaps &&
      [...analyses.values()].some((a) => a.references.some((r) => r.dynamicImport))
    )
      hold('IMPORT_MAP_USAGE_UNCERTAIN')
    const externalPlan = verifiedVendors.length
      ? await (
          verifiedFontsV2.length
            ? prepareAutomaticExternalResourcesV2
            : prepareAutomaticExternalResources
        )({
          sourceFiles: [...rawFiles.values()]
            .filter((f) => !f.thirdParty)
            .map((f) => ({ path: f.path, url: f.url, data: f.bytes })),
          sourceOrigin: rawOrigin,
          packages: options.vendorPackages,
          fonts: options.vendorFonts,
          ...(verifiedFontsV2.length ? { fontsV2: options.vendorFontsV2 } : {}),
        })
      : undefined
    if (externalPlan && externalPlan.status !== 'planned') hold('EXTERNAL_VENDOR_GRAPH_INCOMPLETE')
    const thirdPartySources = [...rawFiles.values()]
        .filter((f) => f.thirdParty)
        .sort((a, b) => comparePath(a.path, b.path))
        .map((f) => ({
          path: f.path,
          url: f.url,
          sha256: hash(f.bytes),
          bytes: f.bytes.length,
          packageName: f.thirdParty.packageName,
          packageVersion: f.thirdParty.packageVersion,
          licenseCode: f.thirdParty.licenseCode,
          ...(f.thirdParty.licenseSha256 ? { licenseSha256: f.thirdParty.licenseSha256 } : {}),
          ...(f.thirdParty.kind === 'google-fonts-v2'
            ? {
                fontFamilies: f.thirdParty.fontFamilies,
                licenseSha256s: f.thirdParty.licenseSha256s,
              }
            : {}),
          ...(f.thirdParty.kind ? { kind: f.thirdParty.kind, format: f.thirdParty.format } : {}),
        })),
      thirdPartySignature = hash(JSON.stringify(thirdPartySources)),
      thirdPartyPackages = (externalPlan?.packages ?? []).map((p) =>
        isFontPackage(p)
          ? {
              ...p,
              fontPacketSha256: [...verifiedFonts, ...verifiedFontsV2].find(
                (f) => f.name === p.name && f.version === p.version,
              ).fontPacketSha256,
            }
          : p,
      ),
      thirdPartyLicenses = verifiedVendors.flatMap((p) => {
        const licenses = p.kind === 'google-fonts-v2' ? p.licenses : [p.license ?? p.licenses[0]]
        return licenses.map((license) => ({
          path: license.path,
          sha256: license.sha256,
          bytes: license.bytes,
          packageName: p.name,
          licenseCode: p.licenseCode,
          ...(isFontPackage(p)
            ? {
                sourceKind: 'official-font-license',
                sourceUrl: (p.kind === 'google-fonts-v2'
                  ? options.vendorFontsV2
                  : options.vendorFonts)[p.fontPacketIndex].licenses.find(
                  (l) => l.family === license.family,
                ).url,
                family: license.family,
                ...(p.kind === 'google-fonts-v2'
                  ? {
                      privateFilename: p.licenseFiles.find((f) => f.family === license.family)
                        .privateFilename,
                    }
                  : {}),
              }
            : {
                archivePath: options.vendorPackages.find(
                  (o) => JSON.parse(Buffer.from(o.metadata.data)).name === p.name,
                ).license.archivePath,
              }),
        }))
      }),
      sourceFiles = [...rawFiles.values()]
        .filter((f) => !f.thirdParty)
        .sort((a, b) => comparePath(a.path, b.path))
        .map((f) => ({
          path: f.path,
          sha256: hash(f.bytes),
          bytes: f.bytes.length,
          url: f.url,
          requestedUrl: f.requestedUrl,
          compiledFallback: f.compiledFallback,
        })),
      sourceSignature = hash(
        JSON.stringify(sourceFiles.map(({ path, sha256 }) => ({ path, sha256 }))),
      ),
      policy = {
        name: 'automatic-source-static-opaque-v1',
        ...(externalPlan ? { externalResourceHelperSha256: externalPlan.transformerSha256 } : {}),
        ...(externalPlan?.extensionTransformer
          ? { externalResourceHelperV2Sha256: externalPlan.extensionTransformer.moduleSha256 }
          : {}),
        moduleSha256: hash(await readFile(modulePath)),
        deployableHelperSha256: hash(
          await readFile(new URL('./deployable-assets.mjs', import.meta.url)),
        ),
        restrictionHelperSha256: hash(
          await readFile(new URL('./source-restriction-guards.mjs', import.meta.url)),
        ),
        ...(legacySource
          ? {
              legacyHelperSha256: hash(
                await readFile(new URL('./automatic-legacy-source.mjs', import.meta.url)),
              ),
            }
          : {}),
      },
      transformerPolicySha256 = hash(JSON.stringify(policy)),
      binding = {
        slug: target.slug,
        candidateId: target.candidateId,
        candidateVersion: target.candidateVersion,
        canonicalUrl: target.canonicalUrl,
        creatorName: effectiveCreator,
        licenseCode: target.licenseCode,
        sourceFiles,
        ...(legacySource ? { legacySourceIdentity: legacySource.identity } : {}),
        ...(registryBinding ? { approvedVendorRegistry: registryBinding } : {}),
        ...(externalPlan ? { thirdPartySignature, thirdPartyPackages, thirdPartyLicenses } : {}),
      },
      version = hash(JSON.stringify({ sourceSignature, transformerPolicySha256, binding })).slice(
        0,
        20,
      ),
      prefix = '/runtime/' + target.slug + '/' + version,
      runtimeRelative = 'runtime/' + target.slug + '/' + version,
      sourceRelative =
        'source/' +
        target.slug +
        '/' +
        sourceSignature +
        '-' +
        hash(JSON.stringify(sourceFiles)).slice(0, 12) +
        (externalPlan
          ? '-' + hash(JSON.stringify({ thirdPartySignature, thirdPartyPackages })).slice(0, 12)
          : ''),
      sourceDirectory = path.join(root, sourceRelative),
      runtimeDirectory = path.join(root, runtimeRelative),
      outputs = new Map(),
      fileTransforms = []
    if (registryBinding && sourceSignature !== registryBinding.sourceSignature)
      hold('EXTERNAL_REGISTRY_FULL_SOURCE_CHANGED')
    for (const file of rawFiles.values()) {
      const analysis = analyses.get(file.path),
        edits = [
          ...analysis.edits.map((e) =>
            e.baseInsert
              ? {
                  start: e.start,
                  end: e.end,
                  replacement: '<base href="' + prefix + '/index.html">',
                  reason: e.reason,
                }
              : e,
          ),
        ]
      for (const ref of analysis.references.filter((r) => !r.skipStandalone)) {
        const url = prefix + ref.path + ref.fragment
        edits.push({
          start: ref.start,
          end: ref.end,
          replacement:
            ref.format === 'html'
              ? ref.attribute + '="' + url + '"'
              : ref.format === 'css-url'
                ? 'url(' + JSON.stringify(url) + ')'
                : ref.format === 'css-import'
                  ? '@import ' + JSON.stringify(url)
                  : JSON.stringify(url),
          reason: ref.reason,
        })
      }
      for (const attr of analysis.styleAttributes ?? []) {
        const value = applyAutomaticSourceEdits(
          attr.value,
          attr.references.map((ref) => ({
            start: ref.start,
            end: ref.end,
            replacement:
              ref.format === 'css-import'
                ? '@import ' + JSON.stringify(prefix + ref.path + ref.fragment)
                : 'url(' + JSON.stringify(prefix + ref.path + ref.fragment) + ')',
          })),
        )
        edits.push({
          start: attr.start,
          end: attr.end,
          replacement: 'style="' + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"',
          reason: 'html-resource-attribute',
        })
      }
      const bytes =
        analysis.text === undefined
          ? file.bytes
          : Buffer.from(applyAutomaticSourceEdits(analysis.text, edits))
      if (bytes.length > MAX_FILE_BYTES) hold('PACKAGED_FILE_LIMIT')
      outputs.set(file.path, bytes)
      fileTransforms.push({
        path: file.path,
        sourceSha256: hash(file.bytes),
        ...(file.thirdParty ? { sourceKind: 'third-party-vendored' } : {}),
        transformedSha256: hash(bytes),
        offsetUnit: 'utf16-code-units',
        edits: edits.sort((a, b) => a.start - b.start || a.end - b.end),
      })
    }
    fileTransforms.sort((a, b) => comparePath(a.path, b.path))
    const manifest = {
      slug: target.slug,
      version,
      canonicalUrl: target.canonicalUrl,
      creatorName: effectiveCreator,
      licenseCode: 'MIT',
      candidateId: target.candidateId,
      candidateVersion: target.candidateVersion,
      referenceUrl,
      sourceSignature,
      sourceFiles,
      ...(legacySource ? { legacySourceIdentity: legacySource.identity } : {}),
      ...(registryBinding ? { approvedVendorRegistry: registryBinding } : {}),
      ...(externalPlan
        ? { thirdPartySources, thirdPartySignature, thirdPartyPackages, thirdPartyLicenses }
        : {}),
      fileTransforms,
      transformerPolicySha256,
      transformerPolicy: policy,
      sourceDirectoryLayout: sourceRelative,
      sourceKind: 'official-codepen-snapshot',
      sourceCodeCopied: true,
      authoredReconstruction: false,
      referenceStatus: 'not-verified',
      executionValidation: 'not-performed',
      sandbox: 'allow-scripts',
      origins: [],
    }
    for (const pkg of verifiedVendors)
      for (const l of pkg.kind === 'google-fonts-v2'
        ? pkg.licenses
        : [pkg.license ?? pkg.licenses[0]])
        outputs.set(l.path, l.data)
    outputs.set(
      '/LICENSE.txt',
      Buffer.from(
        'MIT License\n\nCopyright ' +
          effectiveCreator +
          '\nReference: ' +
          target.canonicalUrl +
          '\nCandidate: ' +
          target.candidateId +
          '\n\n' +
          MIT,
      ),
    )
    outputs.set('/SOURCE_MANIFEST.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'))
    if (outputs.size > 40) hold('PACKAGED_FILE_COUNT_LIMIT')
    if ([...outputs.values()].some((b) => b.length > MAX_FILE_BYTES)) hold('PACKAGED_FILE_LIMIT')
    if ([...outputs.values()].reduce((n, b) => n + b.length, 0) > MAX_BYTES)
      hold('PACKAGED_TOTAL_LIMIT')
    for (const f of rawFiles.values())
      await safeWrite(
        root,
        sourceRelative + (f.thirdParty ? '/third-party/files' : '/files') + f.path,
        f.bytes,
      )
    if (legacySource)
      await safeWrite(
        root,
        sourceRelative + '/legacy-wrapper.html',
        await readFile(path.join(root, 'legacy-source/wrapper.html')),
      )
    for (let i = 0; i < verifiedVendors.length; i++) {
      const pkg = verifiedVendors[i],
        base =
          sourceRelative +
          '/third-party/packages/' +
          pkg.name.replaceAll('/', '-').replace('@', '') +
          '-' +
          pkg.version,
        license = pkg.license ?? pkg.licenses[0]
      if (isFontPackage(pkg)) {
        await safeWrite(
          root,
          base + '/font-packet.json',
          Buffer.from(
            JSON.stringify(
              (pkg.kind === 'google-fonts-v2' ? options.vendorFontsV2 : options.vendorFonts)[
                pkg.fontPacketIndex
              ],
            ),
          ),
        )
        if (pkg.kind === 'google-fonts-v2')
          for (const l of pkg.licenses)
            await safeWrite(
              root,
              base + '/' + pkg.licenseFiles.find((f) => f.family === l.family).privateFilename,
              l.data,
            )
        else await safeWrite(root, base + '/LICENSE.txt', license.data)
      } else {
        const packet = options.vendorPackages[i]
        await safeWrite(root, base + '/metadata.json', Buffer.from(packet.metadata.data))
        await safeWrite(root, base + '/archive.tgz', Buffer.from(packet.archive.data))
        await safeWrite(root, base + '/LICENSE.txt', license.data)
      }
    }

    await safeWrite(
      root,
      sourceRelative + '/SOURCE_MANIFEST.json',
      Buffer.from(
        JSON.stringify(
          {
            sourceSignature,
            sourceFiles,
            ...(externalPlan
              ? { thirdPartySources, thirdPartySignature, thirdPartyPackages, thirdPartyLicenses }
              : {}),
          },
          null,
          2,
        ) + '\n',
      ),
    )
    for (const [p, b] of outputs) await safeWrite(root, runtimeRelative + p, b)
    const files = [...outputs]
        .sort(([a], [b]) => comparePath(a, b))
        .map(([path, bytes]) => ({ path, sha256: hash(bytes), bytes: bytes.length })),
      artifact = {
        slug: target.slug,
        version,
        canonicalUrl: target.canonicalUrl,
        origins: [],
        entryDocument: 'index',
        files,
        artifactSha256: hash(JSON.stringify(files)),
        sourceSignature,
        directory: runtimeDirectory,
        referenceUrl,
        provenance: { ...manifest, sourceDirectory },
      }
    await safeWrite(
      root,
      'manifests/' + target.slug + '-' + version + '.json',
      Buffer.from(JSON.stringify(artifact, null, 2) + '\n'),
    )
    return { status: 'acquired', artifact, ...(sourceAcquired ? { sourceAcquired } : {}) }
  } catch (error) {
    if (!(error instanceof Hold) && !/^(?:EXTERNAL|LEGACY)_[A-Z0-9_]+$/.test(error.code ?? ''))
      throw error
    return {
      status: 'held',
      code: error.code,
      detail: error.message,
      ...(error.blockedOrigin ? { blockedOrigin: error.blockedOrigin } : {}),
      requests: state.requests,
      ...(sourceAcquired ? { sourceAcquired } : {}),
      diagnostic: {
        phase: sourceAcquired ? 'packaging' : 'source-acquisition',
        ...(state.resourcePath ? { resourcePath: state.resourcePath } : {}),
        ...(state.requests.at(-1) ? { httpStatus: state.requests.at(-1).status } : {}),
      },
    }
  }
}
