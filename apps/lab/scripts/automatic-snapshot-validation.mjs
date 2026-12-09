/* global document, location, performance, window, getComputedStyle */
import { Buffer } from 'node:buffer'
import { URL } from 'node:url'
import { setTimeout, clearTimeout } from 'node:timers'
import process from 'node:process'
import { readFile, writeFile, mkdir, realpath, lstat } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { performance as nodePerformance } from 'node:perf_hooks'
import { chromium } from '@playwright/test'
import { parse, parseFragment } from 'parse5'
import ts from 'typescript'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { nonDeployableLibrary } from './deployable-assets.mjs'

export const AUTOMATIC_SNAPSHOT_VALIDATOR = 'automatic-snapshot-original-comparison-v1'
const blockedOrigins = new Set()
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const fail = (code, details) => {
  const error = new Error(code)
  error.code = code
  error.details = details
  throw error
}
const assert = (condition, code, details) => {
  if (!condition) fail(code, details)
}
const safeUrl = (value) => {
  try {
    const u = new URL(value)
    return u.origin + u.pathname
  } catch {
    return 'invalid-url'
  }
}
const relative = (value) => {
  assert(
    typeof value === 'string' &&
      /^\/[A-Za-z0-9_./-]+$/.test(value) &&
      !value.includes('//') &&
      !value.split('/').some((p) => p === '.' || p === '..'),
    'SNAPSHOT_INVALID_FILE_PATH',
  )
  return value.slice(1)
}
async function boundedFile(directory, name) {
  const root = await realpath(directory),
    file = path.join(root, relative(name)),
    resolved = await realpath(file),
    stat = await lstat(file),
    directoryStat = await lstat(directory)
  assert(
    (process.platform === 'win32'
      ? path.resolve(directory).toLowerCase() === root.toLowerCase()
      : path.resolve(directory) === root) &&
      !directoryStat.isSymbolicLink() &&
      resolved.startsWith(root + path.sep) &&
      !stat.isSymbolicLink() &&
      stat.isFile() &&
      stat.size <= 4 * 1024 * 1024,
    'SNAPSHOT_UNSAFE_FILE',
  )
  return readFile(file)
}
function visitHtml(node, fn) {
  fn(node)
  for (const child of node.childNodes ?? []) visitHtml(child, fn)
  if (node.content) visitHtml(node.content, fn)
}
function localBindings(source) {
  const scopes = new Map(),
    scopeNode = (n) =>
      ts.isSourceFile(n) ||
      ts.isBlock(n) ||
      ts.isFunctionLike(n) ||
      ts.isCatchClause(n) ||
      ts.isClassLike(n)
  const make = (n) => {
    if (scopeNode(n)) scopes.set(n, new Set())
    ts.forEachChild(n, make)
  }
  make(source)
  const add = (name, from, hoisted = false) => {
    if (!name) return
    if (!ts.isIdentifier(name)) {
      for (const e of name.elements ?? []) if (e.name) add(e.name, from, hoisted)
      return
    }
    let p = from
    while (p && !(hoisted ? ts.isSourceFile(p) || ts.isFunctionLike(p) : scopes.has(p)))
      p = p.parent
    if (p) scopes.get(p)?.add(name.text)
  }
  const collect = (n) => {
    if (ts.isVariableDeclaration(n) && ts.isVariableDeclarationList(n.parent))
      add(n.name, n.parent, (n.parent.flags & ts.NodeFlags.BlockScoped) === 0)
    if (ts.isParameter(n)) add(n.name, n.parent)
    if (ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) add(n.name, n.parent)
    if (ts.isFunctionExpression(n) || ts.isClassExpression(n)) add(n.name, n)
    if (ts.isImportClause(n)) add(n.name, source)
    if (ts.isImportSpecifier(n) || ts.isNamespaceImport(n)) add(n.name, source)
    if (ts.isCatchClause(n) && n.variableDeclaration) add(n.variableDeclaration.name, n)
    ts.forEachChild(n, collect)
  }
  collect(source)
  return (name, node) => {
    for (let p = node; p; p = p.parent) if (scopes.get(p)?.has(name)) return true
    return false
  }
}
function propertyNameOnly(n) {
  const p = n.parent
  return (
    (ts.isPropertyAccessExpression(p) && p.name === n) ||
    ((ts.isPropertyAssignment(p) ||
      ts.isPropertyDeclaration(p) ||
      ts.isMethodDeclaration(p) ||
      ts.isGetAccessor(p) ||
      ts.isSetAccessor(p)) &&
      p.name === n) ||
    ((ts.isLabeledStatement(p) || ts.isBreakStatement(p) || ts.isContinueStatement(p)) &&
      p.label === n) ||
    (ts.isImportSpecifier(p) && p.propertyName === n) ||
    (ts.isBindingElement(p) && p.propertyName === n)
  )
}
function inspectJs(text, label) {
  assert(Buffer.byteLength(text) <= 2 * 1024 * 1024, 'SNAPSHOT_SCRIPT_TOO_LARGE')
  const source = ts.createSourceFile(label, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  assert(source.parseDiagnostics.length === 0, 'SNAPSHOT_SCRIPT_PARSE_FAILED', { file: label })
  const isLocal = localBindings(source)
  function walk(n) {
    if (ts.isWithStatement(n)) fail('SNAPSHOT_UNSAFE_DYNAMIC_SCOPE', { file: label })
    if (ts.isPropertyAccessExpression(n)) {
      const owner = n.expression.getText(source),
        member = n.name.text
      assert(
        !(
          ['window', 'globalThis', 'self'].includes(owner) &&
          ['top', 'parent', 'opener', 'frameElement'].includes(member)
        ),
        'SNAPSHOT_UNSAFE_PARENT_ACCESS',
        { file: label },
      )
      assert(
        !(owner === 'document' && ['cookie', 'domain'].includes(member)),
        'SNAPSHOT_UNSAFE_DOCUMENT_ACCESS',
        { file: label },
      )
    }
    if (
      ts.isIdentifier(n) &&
      ['process', 'require', 'parent', 'top', 'opener'].includes(n.text) &&
      !propertyNameOnly(n) &&
      !isLocal(n.text, n)
    )
      fail('SNAPSHOT_UNSAFE_HOST_ACCESS', { file: label })
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      const called = n.expression.getText(source)
      assert(
        !/^(?:(?:window|globalThis|self)\.)?(?:eval|Function|open|fetch|XMLHttpRequest|WebSocket|EventSource|WebTransport|Worker|SharedWorker|importScripts)$/.test(
          called,
        ) &&
          !/\.sendBeacon$|^navigator\.serviceWorker\.|^(?:(?:window|globalThis|self)\.)?location\.(?:assign|replace|reload)$|^document\.(?:write|writeln)$/.test(
            called,
          ),
        'SNAPSHOT_UNSAFE_API',
        { file: label },
      )
    }
    if (
      ts.isBinaryExpression(n) &&
      n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      n.operatorToken.kind <= ts.SyntaxKind.LastAssignment
    ) {
      assert(
        !/^(?:(?:window|globalThis|self)\.)?location(?:\.href)?$/.test(n.left.getText(source)),
        'SNAPSHOT_UNSAFE_NAVIGATION',
        { file: label },
      )
    }
    if (
      (ts.isWhileStatement(n) || ts.isDoStatement(n)) &&
      /^(?:true|1)$/.test(n.expression.getText(source))
    )
      fail('SNAPSHOT_UNBOUNDED_LOOP', { file: label })
    if (ts.isForStatement(n) && !n.condition) fail('SNAPSHOT_UNBOUNDED_LOOP', { file: label })
    if (
      ts.isElementAccessExpression(n) &&
      /^(?:window|globalThis|self)$/.test(n.expression.getText(source)) &&
      /^["'](?:parent|top|opener|frameElement)["']$/.test(n.argumentExpression.getText(source))
    )
      fail('SNAPSHOT_UNSAFE_PARENT_ACCESS', { file: label })
    ts.forEachChild(n, walk)
  }
  walk(source)
}
function inspectHtml(text) {
  const tree = parse(text, { sourceCodeLocationInfo: true })
  visitHtml(tree, (n) => {
    const attrs = Object.fromEntries((n.attrs ?? []).map((a) => [a.name, a.value]))
    assert(!['form', 'iframe', 'object', 'embed'].includes(n.tagName), 'SNAPSHOT_UNSAFE_HTML')
    assert(
      !(n.tagName === 'meta' && (attrs['http-equiv'] ?? '').toLowerCase() === 'refresh'),
      'SNAPSHOT_UNSAFE_NAVIGATION',
    )
    assert(
      !('download' in attrs) && (!attrs.target || attrs.target === '_self' || n.tagName === 'a'),
      'SNAPSHOT_UNSAFE_NAVIGATION',
    )
    assert(!Object.values(attrs).some((v) => /^\s*javascript:/i.test(v)), 'SNAPSHOT_UNSAFE_HTML')
    for (const [name, value] of Object.entries(attrs))
      if (/^on/i.test(name)) inspectJs('function __handler(event){' + value + '}', 'inline-handler')
    if (
      n.tagName === 'script' &&
      !attrs.src &&
      (!attrs.type || ['module', 'text/javascript', 'application/javascript'].includes(attrs.type))
    )
      inspectJs((n.childNodes ?? []).map((c) => c.value ?? '').join(''), 'inline-script')
  })
}
function originalModuleGraphUnused(sources) {
  let unused = true
  const scan = (text) => {
    const source = ts.createSourceFile(
      'original-module-graph.js',
      text,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.JS,
    )
    if (source.parseDiagnostics.length) {
      unused = false
      return
    }
    const literal = (n) => n && ts.isStringLiteral(n) && /^(?:https:\/\/|\.?\.?\/)/.test(n.text)
    function walk(n) {
      if (
        (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) &&
        n.moduleSpecifier &&
        !literal(n.moduleSpecifier)
      )
        unused = false
      if (
        ts.isCallExpression(n) &&
        n.expression.kind === ts.SyntaxKind.ImportKeyword &&
        (n.arguments.length !== 1 || !literal(n.arguments[0]))
      )
        unused = false
      if (ts.isIdentifier(n) && ['eval', 'Function'].includes(n.text)) unused = false
      if (ts.isCallExpression(n)) {
        const callee = n.expression.getText(source)
        if (/(?:^|\.)(?:createElement|createElementNS)$/.test(callee)) {
          const tag = n.arguments[callee.endsWith('NS') ? 1 : 0]
          if (!tag || !ts.isStringLiteral(tag) || tag.text.toLowerCase() === 'script')
            unused = false
        }
        if (/import\.meta\.resolve|document\.(?:write|writeln)|\.insertAdjacentHTML$/.test(callee))
          unused = false
      }
      if (
        ts.isBinaryExpression(n) &&
        n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
        n.operatorToken.kind <= ts.SyntaxKind.LastAssignment &&
        ts.isPropertyAccessExpression(n.left)
      ) {
        if (['src', 'type'].includes(n.left.name.text)) unused = false
        if (
          ['innerHTML', 'outerHTML'].includes(n.left.name.text) &&
          (!ts.isStringLiteral(n.right) || /<script\b/i.test(n.right.text))
        )
          unused = false
      }
      ts.forEachChild(n, walk)
    }
    walk(source)
  }
  for (const [name, bytes] of sources) {
    const text = bytes.toString('utf8')
    if (/\.m?js$/i.test(name)) scan(text)
    else if (/\.html$/i.test(name))
      visitHtml(parse(text), (n) => {
        const attrs = Object.fromEntries((n.attrs ?? []).map((a) => [a.name, a.value]))
        if (
          n.tagName === 'script' &&
          !attrs.src &&
          (!attrs.type ||
            ['module', 'text/javascript', 'application/javascript'].includes(
              attrs.type.toLowerCase(),
            ))
        )
          scan((n.childNodes ?? []).map((c) => c.value ?? '').join(''))
        for (const [key, value] of Object.entries(attrs))
          if (/^on/i.test(key)) scan('function __handler(event){' + value + '}')
      })
  }
  return unused
}
function cssReferences(text, offset = 0) {
  const result = [],
    outside = new Uint8Array(text.length)
  let quote = '',
    comment = false
  for (let i = 0; i < text.length; i++) {
    if (comment) {
      if (text[i] === '*' && text[i + 1] === '/') {
        comment = false
        i++
      }
      continue
    }
    if (quote) {
      if (text[i] === '\\') {
        i++
        continue
      }
      if (text[i] === quote) quote = ''
      continue
    }
    outside[i] = 1
    if (text[i] === '/' && text[i + 1] === '*') {
      comment = true
      i++
    } else if (text[i] === '"' || text[i] === "'") quote = text[i]
  }
  for (const [format, re] of [
    ['css-url', /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi],
    ['css-import', /@import\s+("([^"]+)"|'([^']+)')/gi],
  ])
    for (const m of text.matchAll(re)) {
      if (!outside[m.index]) continue
      const value = format === 'css-url' ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : (m[2] ?? m[3])
      result.push({
        start: offset + m.index,
        end: offset + m.index + m[0].length,
        reason: 'css-resource-url',
        format,
        value,
      })
    }
  return result
}
function permittedResourceRanges(text, name) {
  const ranges = []
  const js = (value, offset) => {
    const source = ts.createSourceFile(name, value, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
    const record = (n) => {
      if (n && ts.isStringLiteral(n)) {
        ranges.push({
          start: offset + n.getStart(source),
          end: offset + n.end,
          reason: 'js-module-specifier',
          format: 'js-string',
          value: n.text,
        })
        ranges.push({
          start: offset + n.getStart(source) + 1,
          end: offset + n.end - 1,
          reason: 'js-module-specifier',
          format: 'token',
          value: n.text,
        })
      }
    }
    function walk(n) {
      if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) record(n.moduleSpecifier)
      if (
        ts.isCallExpression(n) &&
        n.expression.kind === ts.SyntaxKind.ImportKeyword &&
        n.arguments.length === 1
      )
        record(n.arguments[0])
      ts.forEachChild(n, walk)
    }
    walk(source)
  }
  if (/\.css$/i.test(name)) ranges.push(...cssReferences(text))
  else if (/\.m?js$/i.test(name)) js(text, 0)
  else if (/\.(?:html|svg)$/i.test(name)) {
    const tree = parse(text, { sourceCodeLocationInfo: true })
    let inserted = false
    visitHtml(tree, (n) => {
      const attrs = Object.fromEntries(
          (n.attrs ?? []).map((a) => [a.prefix ? a.prefix + ':' + a.name : a.name, a.value]),
        ),
        loc = n.sourceCodeLocation
      if (n.tagName === 'head' && loc?.startTag) {
        ranges.push({
          start: loc.startTag.endOffset,
          end: loc.startTag.endOffset,
          reason: 'html-base-insert',
          format: 'base',
        })
        inserted = true
      }
      if (n.tagName === 'script' && (attrs.type ?? '').toLowerCase() === 'importmap' && loc)
        ranges.push({
          start: loc.startOffset,
          end: loc.endOffset,
          reason: 'html-unused-importmap-remove',
          format: 'importmap',
        })
      if (n.tagName === 'base' && loc)
        ranges.push({
          start: loc.startOffset,
          end: loc.endOffset,
          reason: 'html-base-remove',
          format: 'base',
        })
      for (const [key, value] of Object.entries(attrs)) {
        const attribute = loc?.attrs?.[key]
        if (!attribute) continue
        const resource =
          (key === 'src' &&
            ['script', 'img', 'source', 'audio', 'video', 'input', 'track', 'image'].includes(
              n.tagName,
            )) ||
          (key === 'href' &&
            n.tagName === 'link' &&
            /(?:^|\s)(?:stylesheet|icon|apple-touch-icon(?:-precomposed)?|preload|modulepreload)(?:\s|$)/i.test(
              attrs.rel ?? '',
            )) ||
          (key === 'poster' && n.tagName === 'video') ||
          (['href', 'xlink:href'].includes(key) && ['image', 'use'].includes(n.tagName))
        if (resource)
          ranges.push({
            start: attribute.startOffset,
            end: attribute.endOffset,
            reason: 'html-resource-attribute',
            format: 'html',
            attribute: key,
            value,
          })
        if (key === 'style' && cssReferences(value).length)
          ranges.push({
            start: attribute.startOffset,
            end: attribute.endOffset,
            reason: 'html-resource-attribute',
            format: 'style',
            attribute: key,
            value,
          })
      }
      if (n.tagName === 'style')
        for (const child of n.childNodes ?? [])
          if (child.sourceCodeLocation)
            ranges.push(...cssReferences(child.value ?? '', child.sourceCodeLocation.startOffset))
      if (
        n.tagName === 'script' &&
        !attrs.src &&
        (!attrs.type ||
          ['module', 'text/javascript', 'application/javascript'].includes(attrs.type))
      )
        for (const child of n.childNodes ?? [])
          if (child.sourceCodeLocation) js(child.value ?? '', child.sourceCodeLocation.startOffset)
    })
    if (!inserted && !/\.svg$/i.test(name)) {
      const start = text.match(/^\s*<!doctype[^>]*>/i)?.[0].length ?? 0
      ranges.push({ start, end: start, reason: 'html-base-insert', format: 'base' })
    }
  }
  return ranges
}
function decodedSingleAttribute(text, attribute) {
  let attrs = null
  visitHtml(parse('<div ' + text + '></div>'), (n) => {
    if (n.tagName === 'div') attrs = n.attrs
  })
  assert(attrs?.length === 1 && attrs[0].name === attribute, 'SNAPSHOT_SOURCE_EDIT_LOGIC_CHANGE')
  return attrs[0].value
}
function resourceKey(value) {
  const u = new URL(value)
  u.hash = ''
  if (u.hostname.endsWith('.codepen.dev'))
    u.hostname = u.hostname.replace('.codepen.dev', '.codepenusercontent.com')
  return u.href
}
function referenceOrigins(artifact) {
  const origin = new URL(artifact.referenceUrl).origin
  return new Set([origin, origin.replace('.codepenusercontent.com', '.codepen.dev')])
}
function safeResourceQuery(url) {
  return [...url.searchParams].every(
    ([key, value]) =>
      /^(?:v|ver|version|t|cache|cb)$/.test(key) && /^[A-Za-z0-9_.-]{1,128}$/.test(value),
  )
}
function mappedResource(value, sourceFile, sourceFiles, prefix) {
  const original = new URL(value, sourceFile.url),
    fragment = original.hash
  original.hash = ''
  const referenced = sourceFiles.find((f) =>
    [f.url, f.requestedUrl]
      .filter(Boolean)
      .some((value) => resourceKey(value) === resourceKey(original.href)),
  )
  assert(referenced, 'SNAPSHOT_SOURCE_RESOURCE_BINDING')
  return prefix + referenced.path.slice(1) + fragment
}
function expectedReplacement(range, edit, sourceFile, sourceFiles, prefix) {
  if (range.format === 'html')
    return (
      range.attribute + '="' + mappedResource(range.value, sourceFile, sourceFiles, prefix) + '"'
    )
  if (range.format === 'js-string')
    return JSON.stringify(mappedResource(range.value, sourceFile, sourceFiles, prefix))
  if (range.format === 'token') return mappedResource(range.value, sourceFile, sourceFiles, prefix)
  if (range.format === 'css-url')
    return (
      'url(' + JSON.stringify(mappedResource(range.value, sourceFile, sourceFiles, prefix)) + ')'
    )
  if (range.format === 'css-import')
    return '@import ' + JSON.stringify(mappedResource(range.value, sourceFile, sourceFiles, prefix))
  if (range.format === 'style') {
    let value = range.value
    const cssEdits = cssReferences(value).filter(
      (r) => !r.value.startsWith('#') && !r.value.startsWith('data:'),
    )
    for (const r of cssEdits.sort((a, b) => b.start - a.start)) {
      const replacement = expectedReplacement(r, null, sourceFile, sourceFiles, prefix)
      value = value.slice(0, r.start) + replacement + value.slice(r.end)
    }
    assert(
      decodedSingleAttribute(edit.replacement, 'style') === value,
      'SNAPSHOT_SOURCE_EDIT_LOGIC_CHANGE',
    )
    return 'style="' + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"'
  }
  fail('SNAPSHOT_SOURCE_EDIT_CONTEXT')
}
function applyEdits(source, edits, prefix, sourceFile, sourceFiles, unusedImportMap) {
  const ranges = permittedResourceRanges(source, sourceFile.path)
  assert(Array.isArray(edits), 'SNAPSHOT_SOURCE_EDITS_MISSING')
  let end = -1,
    result = '',
    cursor = 0
  for (const edit of [...edits].sort((a, b) => a.start - b.start || a.end - b.end)) {
    assert(
      Number.isInteger(edit.start) &&
        Number.isInteger(edit.end) &&
        edit.start >= 0 &&
        edit.end >= edit.start &&
        edit.end <= source.length &&
        edit.start >= end &&
        typeof edit.replacement === 'string',
      'SNAPSHOT_SOURCE_EDIT_INVALID',
    )
    const old = source.slice(edit.start, edit.end),
      range = ranges.find(
        (r) => r.start === edit.start && r.end === edit.end && r.reason === edit.reason,
      )
    assert(range, 'SNAPSHOT_SOURCE_EDIT_CONTEXT')
    if (edit.reason === 'html-unused-importmap-remove') {
      assert(edit.replacement === '' && unusedImportMap, 'SNAPSHOT_IMPORTMAP_USAGE_UNPROVEN')
    } else if (edit.reason === 'html-base-remove') {
      const oldHref = old.match(/href\s*=\s*["']([^"']+)["']/i)?.[1],
        resolved = oldHref ? new URL(oldHref, sourceFile.url) : null
      assert(
        /^<base\b[^>]*>$/i.test(old) &&
          edit.replacement === '' &&
          (!resolved ||
            (resolved.origin === new URL(sourceFile.url).origin &&
              ['/', '/index.html'].includes(resolved.pathname) &&
              !resolved.search &&
              !resolved.hash)),
        'SNAPSHOT_SOURCE_BASE_MISMATCH',
      )
    } else if (edit.reason === 'html-base-insert')
      assert(
        old === '' && edit.replacement === '<base href="' + prefix + 'index.html">',
        'SNAPSHOT_SOURCE_EDIT_LOGIC_CHANGE',
      )
    else
      assert(
        edit.replacement === expectedReplacement(range, edit, sourceFile, sourceFiles, prefix),
        'SNAPSHOT_SOURCE_EDIT_LOGIC_CHANGE',
      )
    result += source.slice(cursor, edit.start) + edit.replacement
    cursor = edit.end
    end = edit.end
  }
  return result + source.slice(cursor)
}
async function checkArtifact(artifact) {
  assert(
    artifact &&
      /^[-a-z0-9]{1,128}$/.test(artifact.slug) &&
      /^[a-f0-9]{12,64}$/.test(artifact.version),
    'SNAPSHOT_INVALID_IDENTITY',
  )
  assert(
    /^https:\/\/codepen\.io\/(?:editor\/|team\/)?[A-Za-z0-9_-]+\/pen\/[A-Za-z0-9-]+$/.test(
      artifact.canonicalUrl,
    ),
    'SNAPSHOT_INVALID_CANONICAL',
  )
  assert(
    Array.isArray(artifact.origins) &&
      artifact.origins.length === 0 &&
      ['index', 'directory'].includes(artifact.entryDocument),
    'SNAPSHOT_NOT_SELF_CONTAINED',
  )
  assert(
    Array.isArray(artifact.files) && artifact.files.length >= 3 && artifact.files.length <= 40,
    'SNAPSHOT_INVALID_FILES',
  )
  assert(
    sha(JSON.stringify(artifact.files)) === artifact.artifactSha256,
    'SNAPSHOT_ARTIFACT_HASH_MISMATCH',
  )
  assert(
    artifact.files.every((f) => Number.isSafeInteger(f.bytes) && f.bytes >= 0) &&
      artifact.files.reduce((sum, f) => sum + f.bytes, 0) <= 10 * 1024 * 1024,
    'SNAPSHOT_TOTAL_SIZE_LIMIT',
  )
  assert(
    artifact.files.every((f, i, a) => i === 0 || a[i - 1].path < f.path),
    'SNAPSHOT_PACKAGED_FILE_ORDER',
  )
  const buffers = new Map()
  for (const file of artifact.files) {
    relative(file.path)
    assert(!buffers.has(file.path) && /^[a-f0-9]{64}$/.test(file.sha256), 'SNAPSHOT_INVALID_FILES')
    const b = await boundedFile(artifact.directory, file.path)
    assert(b.length === file.bytes && sha(b) === file.sha256, 'SNAPSHOT_FILE_HASH_MISMATCH', {
      file: file.path,
    })
    assert(!nonDeployableLibrary(b), 'SNAPSHOT_NON_DEPLOYABLE_ASSET', { file: file.path })
    buffers.set(file.path, b)
    if (/\.m?js$/i.test(file.path)) inspectJs(b.toString(), 'packaged:' + file.path)
    if (/\.(?:html|svg)$/i.test(file.path)) inspectHtml(b.toString())
  }
  assert(
    buffers.has('/index.html') &&
      buffers.has('/LICENSE.txt') &&
      buffers.has('/SOURCE_MANIFEST.json'),
    'SNAPSHOT_METADATA_MISSING',
  )
  let metadata
  try {
    metadata = JSON.parse(buffers.get('/SOURCE_MANIFEST.json'))
  } catch {
    fail('SNAPSHOT_METADATA_INVALID')
  }
  const p = artifact.provenance
  assert(
    p &&
      p.referenceStatus === 'not-verified' &&
      p.sourceKind === 'official-codepen-snapshot' &&
      p.sourceCodeCopied === true &&
      p.authoredReconstruction === false &&
      p.canonicalUrl === artifact.canonicalUrl &&
      p.referenceUrl === artifact.referenceUrl &&
      p.licenseCode === 'MIT' &&
      typeof p.creatorName === 'string' &&
      p.creatorName.trim().length > 0,
    'SNAPSHOT_PROVENANCE_INVALID',
  )
  for (const [key, expected] of Object.entries({
    slug: artifact.slug,
    version: artifact.version,
    canonicalUrl: artifact.canonicalUrl,
    referenceUrl: artifact.referenceUrl,
    candidateId: p.candidateId,
    candidateVersion: p.candidateVersion,
    referenceStatus: 'not-verified',
    sandbox: 'allow-scripts',
    sourceKind: 'official-codepen-snapshot',
    sourceCodeCopied: true,
    authoredReconstruction: false,
    sourceSignature: artifact.sourceSignature,
    creatorName: p.creatorName,
    licenseCode: p.licenseCode,
    transformerPolicySha256: p.transformerPolicySha256,
  }))
    assert(metadata[key] === expected, 'SNAPSHOT_METADATA_BINDING_MISMATCH', { field: key })
  assert(
    typeof p.candidateId === 'string' &&
      p.candidateId.length > 0 &&
      ((Number.isSafeInteger(p.candidateVersion) && p.candidateVersion > 0) ||
        (typeof p.candidateVersion === 'string' &&
          p.candidateVersion.length > 0 &&
          p.candidateVersion.length <= 128 &&
          [...p.candidateVersion].every(
            (ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127,
          ))),
    'SNAPSHOT_CANDIDATE_BINDING_MISSING',
  )
  assert(
    Array.isArray(metadata.origins) && metadata.origins.length === 0,
    'SNAPSHOT_METADATA_ORIGINS_INVALID',
  )
  assert(/^[a-f0-9]{64}$/.test(p.transformerPolicySha256), 'SNAPSHOT_TRANSFORM_POLICY_MISSING')
  assert(
    Array.isArray(p.sourceFiles) &&
      p.sourceFiles.length > 0 &&
      JSON.stringify(p.sourceFiles) === JSON.stringify(metadata.sourceFiles) &&
      JSON.stringify(p.fileTransforms) === JSON.stringify(metadata.fileTransforms),
    'SNAPSHOT_SOURCE_MANIFEST_MISMATCH',
  )
  assert(
    sha(JSON.stringify(p.sourceFiles.map(({ path, sha256 }) => ({ path, sha256 })))) ===
      artifact.sourceSignature,
    'SNAPSHOT_SOURCE_SIGNATURE_MISMATCH',
  )
  const license = buffers.get('/LICENSE.txt').toString()
  assert(
    license.includes('Permission is hereby granted') &&
      license.includes('The above copyright notice') &&
      license.includes('THE SOFTWARE IS PROVIDED "AS IS"') &&
      license.includes(p.creatorName) &&
      license.includes(artifact.canonicalUrl),
    'SNAPSHOT_LICENSE_INVALID',
  )
  assert(
    p.sourceFiles.every((f, i, a) => i === 0 || a[i - 1].path < f.path),
    'SNAPSHOT_SOURCE_FILE_ORDER',
  )
  const prefix = '/runtime/' + artifact.slug + '/' + artifact.version + '/'
  assert(
    p.sourceFiles.length <= 38 &&
      p.sourceFiles.every((f) => Number.isSafeInteger(f.bytes) && f.bytes >= 0) &&
      p.sourceFiles.reduce((sum, f) => sum + f.bytes, 0) <= 10 * 1024 * 1024,
    'SNAPSHOT_SOURCE_TOTAL_SIZE_LIMIT',
  )
  const originalSources = new Map()
  for (const f of p.sourceFiles) {
    const b = await boundedFile(path.join(p.sourceDirectory, 'files'), f.path)
    assert(b.length === f.bytes && sha(b) === f.sha256, 'SNAPSHOT_ORIGINAL_FILE_HASH_MISMATCH', {
      file: f.path,
    })
    assert(typeof f.url === 'string', 'SNAPSHOT_SOURCE_URL_MISSING')
    assert(
      !/non[- ]commercial|personal use only|not (?:licensed )?for commercial|CC.BY.NC/i.test(
        b.toString(),
      ),
      'SNAPSHOT_LICENSE_RESTRICTION',
      { file: f.path },
    )
    assert(
      referenceOrigins(artifact).has(new URL(f.url).origin) &&
        safeResourceQuery(new URL(f.url)) &&
        !new URL(f.url).username &&
        !new URL(f.url).password,
      'SNAPSHOT_EXTERNAL_SOURCE_RESOURCE',
    )
    for (const alias of [f.url, f.requestedUrl].filter(Boolean)) {
      const u = new URL(alias)
      assert(
        referenceOrigins(artifact).has(u.origin) &&
          safeResourceQuery(u) &&
          !u.username &&
          !u.password &&
          !u.hash,
        'SNAPSHOT_EXTERNAL_SOURCE_RESOURCE',
      )
    }
    originalSources.set(f.path, b)
  }
  const unusedImportMap = originalModuleGraphUnused(originalSources)
  for (const f of p.sourceFiles) {
    const b = originalSources.get(f.path)
    const transform = p.fileTransforms.find((t) => t.path === f.path)
    assert(
      transform &&
        transform.offsetUnit === 'utf16-code-units' &&
        transform.sourceSha256 === f.sha256,
      'SNAPSHOT_SOURCE_TRANSFORM_MISSING',
    )
    const output = buffers.get(f.path)
    assert(output, 'SNAPSHOT_SOURCE_FILE_OMITTED', { file: f.path })
    const expected = transform.edits.length
      ? Buffer.from(
          applyEdits(
            b.toString('utf8'),
            transform.edits,
            prefix,
            f,
            p.sourceFiles,
            unusedImportMap,
          ),
        )
      : b
    assert(
      sha(expected) === transform.transformedSha256 && output.equals(expected),
      'SNAPSHOT_AUTHOR_CODE_CHANGED',
      { file: f.path },
    )
  }
  assert(
    p.fileTransforms.length === p.sourceFiles.length &&
      new Set(p.sourceFiles.map((f) => f.path)).size === p.sourceFiles.length,
    'SNAPSHOT_SOURCE_TRANSFORM_DUPLICATE',
  )
  assert(
    artifact.files.every(
      (f) =>
        p.sourceFiles.some((s) => s.path === f.path) ||
        ['/LICENSE.txt', '/SOURCE_MANIFEST.json'].includes(f.path),
    ),
    'SNAPSHOT_UNBOUND_EXECUTABLE_FILE',
  )
  return {
    buffers,
    rawEntry: originalSources.get('/index.html'),
    metadata,
    prefix,
    importMapRemoval: {
      permitted: unusedImportMap,
      removed: p.fileTransforms.flatMap((f) =>
        f.edits
          .filter((e) => e.reason === 'html-unused-importmap-remove')
          .map((e) => ({ path: f.path, start: e.start, end: e.end })),
      ),
      fullSourceSignature: artifact.sourceSignature,
    },
  }
}
export function normalizeAutomaticReferenceHtml(rawBytes, actualBytes, executionUrl) {
  const actualSha256 = sha(actualBytes),
    rawSha256 = sha(rawBytes)
  if (Buffer.from(rawBytes).equals(Buffer.from(actualBytes))) return null
  const raw = rawBytes.toString('utf8'),
    actual = actualBytes.toString('utf8'),
    delta = actual.length - raw.length
  assert(
    delta > 0 && Buffer.from(raw).equals(rawBytes) && Buffer.from(actual).equals(actualBytes),
    'SNAPSHOT_REFERENCE_BYTES_CHANGED',
  )
  let head
  visitHtml(parse(raw, { sourceCodeLocationInfo: true }), (n) => {
    if (n.tagName === 'head') head = n.sourceCodeLocation
  })
  assert(head?.startTag && head?.endTag, 'SNAPSHOT_REFERENCE_BYTES_CHANGED')
  let maximum = head.startTag.endOffset
  while (maximum < raw.length && /\s/.test(raw[maximum])) maximum++
  const expectedKinds = ['codepen-helper', 'og-description', 'og-image', 'twitter-card', 'favicon'],
    origin = new URL(executionUrl).origin
  for (let start = maximum; start >= head.startTag.endOffset; start--) {
    const end = start + delta
    if (actual.slice(0, start) + actual.slice(end) !== raw || end > head.endTag.startOffset + delta)
      continue
    const added = actual.slice(start, end),
      fragment = parseFragment(added, { sourceCodeLocationInfo: true }),
      removedNodes = []
    let valid = true
    for (const n of fragment.childNodes) {
      if (n.nodeName === '#text' && !n.value.trim()) continue
      const attrs = Object.fromEntries((n.attrs ?? []).map((a) => [a.name, a.value])),
        keys = Object.keys(attrs).sort().join(','),
        loc = n.sourceCodeLocation
      let kind, resourceUrl
      if (
        n.tagName === 'script' &&
        keys === 'id,src' &&
        attrs.id === 'codepen-helper' &&
        /^https:\/\/helper\.codepen\.dev\/cpe\/helper\/[a-f0-9]{30}\/index\.js$/.test(attrs.src) &&
        (n.childNodes ?? []).every((c) => !(c.value ?? '').trim())
      ) {
        kind = 'codepen-helper'
        resourceUrl = attrs.src
      } else if (
        n.tagName === 'meta' &&
        keys === 'content,property' &&
        attrs.property === 'og:description'
      )
        kind = 'og-description'
      else if (
        n.tagName === 'meta' &&
        keys === 'content,property' &&
        attrs.property === 'og:image' &&
        new RegExp(
          '^' +
            origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
            '/\\.codepen/screenshots/[a-f0-9]{64}/1280\\.jpg$',
        ).test(attrs.content)
      )
        kind = 'og-image'
      else if (
        n.tagName === 'meta' &&
        keys === 'content,name' &&
        attrs.name === 'twitter:card' &&
        attrs.content === 'summary_large_image'
      )
        kind = 'twitter-card'
      else if (
        n.tagName === 'link' &&
        keys === 'href,rel' &&
        attrs.rel === 'icon' &&
        attrs.href === 'https://public.codepenassets.com/favicon/favicon.ico'
      ) {
        kind = 'favicon'
        resourceUrl = attrs.href
      } else {
        valid = false
        break
      }
      if (!loc) {
        valid = false
        break
      }
      const bytes = Buffer.from(added.slice(loc.startOffset, loc.endOffset))
      removedNodes.push({
        kind,
        tagName: n.tagName,
        sha256: sha(bytes),
        bytes: bytes.length,
        ...(resourceUrl ? { resourceUrl } : {}),
      })
    }
    if (
      !valid ||
      !(
        (removedNodes.length === 1 && removedNodes[0].kind === 'codepen-helper') ||
        (removedNodes.length === 5 &&
          new Set(removedNodes.map((n) => n.kind)).size === 5 &&
          expectedKinds.every((k) => removedNodes.some((n) => n.kind === k)))
      )
    )
      continue
    return {
      policy:
        removedNodes.length === 1
          ? 'official-codepen-iframe-head-envelope-v1'
          : 'official-codepen-head-envelope-v1',
      actualSha256,
      normalizedActualSha256: rawSha256,
      normalizedRawSha256: rawSha256,
      exactAuthorBytes: true,
      insertion: { start, end, offsetUnit: 'utf16-code-units', bytes: Buffer.byteLength(added) },
      removedNodes,
    }
  }
  fail('SNAPSHOT_REFERENCE_BYTES_CHANGED')
}
function executionReference(artifact, options) {
  const sourceUrl = artifact.referenceUrl,
    match = sourceUrl.match(
      /^https:\/\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\.codepenusercontent\.com\/index\.html$/,
    )
  const metadata = match
    ? {
        sourceUrl,
        url: 'https://' + match[1] + '.codepen.dev/',
        basis: 'documented-official-embed-execution-contract',
        contract: 'docs/SELF_HOSTED_PILOT.md:11',
        uuid: match[1],
      }
    : { sourceUrl, url: sourceUrl, basis: 'explicit-fixture-reference-allowlist' }
  if (options.referenceMetadata)
    assert(
      options.referenceMetadata.sourceUrl === sourceUrl &&
        options.referenceMetadata.url === metadata.url &&
        options.referenceMetadata.basis === metadata.basis,
      'SNAPSHOT_REFERENCE_NOT_ALLOWED',
    )
  if (!match)
    assert(
      options.referenceAllowed?.(new URL(sourceUrl)) === true,
      'SNAPSHOT_REFERENCE_NOT_ALLOWED',
    )
  return metadata
}
async function referencePreflight(artifact, verified, configuration, proof) {
  const metadata = configuration.referenceMetadata
  if (metadata.url === artifact.referenceUrl) {
    configuration.platformResources = []
    return
  }
  const controller = new globalThis.AbortController(),
    timer = setTimeout(() => controller.abort(), Math.min(15000, configuration.remaining()))
  try {
    const response = await globalThis.fetch(metadata.url, {
        redirect: 'manual',
        credentials: 'omit',
        signal: controller.signal,
      }),
      bytes = Buffer.from(await response.arrayBuffer())
    proof.referencePreflight = { url: metadata.url, status: response.status, sha256: sha(bytes) }
    if ([403, 429].includes(response.status)) {
      configuration.blockedReferenceOrigins.add(new URL(metadata.url).origin)
      fail('SNAPSHOT_REFERENCE_ACCESS_DENIED_' + response.status)
    }
    assert(response.status === 200, 'SNAPSHOT_REFERENCE_UNAVAILABLE')
    const normalization = normalizeAutomaticReferenceHtml(verified.rawEntry, bytes, metadata.url)
    configuration.platformResources =
      normalization?.removedNodes
        .filter((n) => n.resourceUrl)
        .map((n) => ({ kind: n.kind, url: n.resourceUrl })) ?? []
    proof.referencePreflight.normalization = normalization
    assert(
      !configuration.platformResources.some((p) =>
        configuration.blockedReferenceOrigins.has(new URL(p.url).origin),
      ),
      'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED',
    )
  } finally {
    clearTimeout(timer)
  }
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain',
}
async function serveArtifact(artifact, buffers, referenceUrl = artifact.referenceUrl) {
  const prefix = '/runtime/' + artifact.slug + '/' + artifact.version + '/'
  let origin
  const server = createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405)
      response.end()
      return
    }
    const u = new URL(request.url, 'http://127.0.0.1'),
      route = u.pathname
    if (u.search || u.hash) {
      response.writeHead(404)
      response.end()
      return
    }
    if (route === '/__automatic_snapshot_wrapper__') {
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; frame-src " +
          origin +
          ' ' +
          new URL(referenceUrl).origin +
          "; base-uri 'none'; form-action 'none'",
      })
      response.end(
        request.method === 'HEAD'
          ? ''
          : '<!doctype html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}iframe{display:block;width:100vw;height:100vh;border:0}</style></head><body><iframe sandbox="allow-scripts" title="isolated-example"></iframe></body></html>',
      )
      return
    }
    const file =
      route === prefix
        ? '/index.html'
        : route.startsWith(prefix)
          ? '/' + route.slice(prefix.length)
          : null
    if (!file || !buffers.has(file)) {
      response.writeHead(404)
      response.end()
      return
    }
    const body = buffers.get(file)
    response.writeHead(200, {
      'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
      'Content-Length': body.length,
      'Access-Control-Allow-Origin': '*',
      'Content-Security-Policy': internalPreviewPolicy(origin + prefix, [], false),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    response.end(request.method === 'HEAD' ? undefined : body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = 'http://127.0.0.1:' + server.address().port
  return { server, origin, prefix }
}
function contentState() {
  const rect = (e) => {
      const r = e.getBoundingClientRect()
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }
    },
    excluded = (e) => e.closest('button,input,textarea,select,[role="button"]'),
    visible = (e) => {
      const r = e.getBoundingClientRect(),
        s = getComputedStyle(e)
      return (
        r.width > 1 &&
        r.height > 1 &&
        s.display !== 'none' &&
        s.visibility !== 'hidden' &&
        Number(s.opacity) > 0
      )
    }
  const nodes = [document.body, ...document.body.querySelectorAll('*')].filter(
      (e) => !['SCRIPT', 'STYLE', 'LINK', 'META'].includes(e.tagName) && visible(e),
    ),
    controls = nodes.filter((e) => excluded(e)).map(rect),
    effects = nodes
      .filter((e) => !excluded(e))
      .slice(0, 160)
      .map((e, i) => {
        const s = getComputedStyle(e)
        return {
          node: i,
          tag: e.tagName,
          rect: rect(e),
          text: (e.children.length ? '' : (e.textContent ?? '')).trim().slice(0, 120),
          style: [
            s.transform,
            s.opacity,
            s.filter,
            s.clipPath,
            s.fill,
            s.stroke,
            s.backgroundPosition,
            s.backgroundColor,
            s.color,
            s.borderRadius,
          ].join('|'),
          canvas: e.tagName === 'CANVAS',
        }
      })
  return {
    url: location.href,
    timeOrigin: performance.timeOrigin,
    clock: performance.now(),
    text: document.body.innerText.trim().slice(0, 250),
    visibleElements: nodes.length,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    effects,
    controls,
    animations: document
      .getAnimations()
      .slice(0, 40)
      .map((a) => ({ playState: a.playState, currentTime: a.currentTime })),
    auxiliaryLinks: [...document.querySelectorAll('a[target]')]
      .filter((e) => e.target !== '_self')
      .map((e) => ({
        href: e.getAttribute('href'),
        target: e.target,
        text: e.textContent.trim().slice(0, 120),
        disposition: 'non-core-static-link-sandbox-blocked-no-popup-or-top-navigation-permission',
      })),
    unsafeChildren: document.querySelectorAll('form,iframe,object,embed,[download]').length,
  }
}
function pixelDifference(a, b, controls = []) {
  const x = PNG.sync.read(a),
    y = PNG.sync.read(b)
  assert(x.width === y.width && x.height === y.height, 'SNAPSHOT_CAPTURE_DIMENSION_MISMATCH')
  for (const r of controls) {
    for (
      let py = Math.max(0, Math.floor(r.y) - 3);
      py < Math.min(x.height, Math.ceil(r.bottom) + 3);
      py++
    )
      for (
        let px = Math.max(0, Math.floor(r.x) - 3);
        px < Math.min(x.width, Math.ceil(r.right) + 3);
        px++
      ) {
        const i = (py * x.width + px) * 4
        x.data.fill(0, i, i + 3)
        y.data.fill(0, i, i + 3)
      }
  }
  const count = pixelmatch(x.data, y.data, null, x.width, x.height, { threshold: 0.15 })
  return { pixels: count, fraction: count / (x.width * x.height) }
}
function renderedPixels(bytes) {
  const p = PNG.sync.read(bytes)
  let count = 0
  for (let i = 0; i < p.data.length; i += 4)
    if (
      Math.abs(p.data[i] - p.data[0]) +
        Math.abs(p.data[i + 1] - p.data[1]) +
        Math.abs(p.data[i + 2] - p.data[2]) >
        24 &&
      p.data[i + 3] > 200
    )
      count++
  return count
}
async function capture(browser, artifact, stage, viewport, run, original, options, proof) {
  const embeddedReference =
    original && options.referenceMetadata.basis === 'documented-official-embed-execution-contract'
  const { origin, prefix } = stage,
    context = await browser.newContext({
      viewport,
      acceptDownloads: false,
    }),
    page = await context.newPage(),
    errors = [],
    blockedRequests = [],
    responseBindings = [],
    platformResponses = [],
    bindingErrors = [],
    pending = [],
    referenceUrls = new Map(
      artifact.provenance.sourceFiles.flatMap((f) =>
        [f.url, f.requestedUrl].filter(Boolean).map((url) => [new URL(url).href, f]),
      ),
    ),
    label = (original ? 'reference' : 'local') + '-' + viewport.width + '-r' + run
  if (original) {
    for (const f of artifact.provenance.sourceFiles)
      for (const value of [f.url, f.requestedUrl].filter(Boolean)) {
        const alias = new URL(value)
        alias.hostname = alias.hostname.replace('.codepenusercontent.com', '.codepen.dev')
        referenceUrls.set(alias.href, f)
      }
    referenceUrls.set(
      options.referenceMetadata.url,
      artifact.provenance.sourceFiles.find((f) => f.path === '/index.html'),
    )
  }
  const side = {
    kind: original ? 'reference' : 'local',
    sandbox: original && !embeddedReference ? 'top-level-isolated-empty-context' : 'allow-scripts',
    referenceMode: original
      ? embeddedReference
        ? 'official-embedded-result-opaque-iframe'
        : 'direct-top-level-original-url'
      : null,
    errors,
    blockedRequests,
    responseBindings,
    platformResponses,
    samples: [],
    inputObservations: [],
    clockMethod: 'real-time-fixed-wall-origin-seeded-random-v1',
    seed: 42,
  }
  try {
    context.setDefaultTimeout(Math.min(options.navigationTimeoutMs ?? 15000, options.remaining()))
    await context.addInitScript(() => {
      let seed = 42
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0
        return seed / 4294967296
      }
    })
    await page.clock.install({ time: new Date('2026-12-09T00:00:00.000Z') })
    page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    page.on('dialog', (dialog) => {
      errors.push('UNEXPECTED_DIALOG')
      void dialog.dismiss()
    })
    page.on('popup', (popup) => {
      errors.push('UNEXPECTED_POPUP')
      void popup.close()
    })
    page.on('download', (download) => {
      errors.push('UNEXPECTED_DOWNLOAD')
      void download.cancel()
    })
    page.on('response', (response) => {
      const url = response.url(),
        u = new URL(url)
      if (
        original &&
        (referenceOrigins(artifact).has(u.origin) ||
          options.platformResources.some((p) => p.url === url)) &&
        [403, 429].includes(response.status())
      ) {
        options.blockedReferenceOrigins.add(u.origin)
        side.referenceAccessDenied = response.status()
      }
      if (response.status() >= 400) errors.push('HTTP_' + response.status() + ': ' + safeUrl(url))
      const platform = original && options.platformResources.find((p) => p.url === url)
      if (platform && response.ok())
        pending.push(
          (async () => {
            const b = await response.body()
            platformResponses.push({
              kind: platform.kind,
              url,
              status: response.status(),
              sha256: sha(b),
              bytes: b.length,
            })
          })().catch((error) =>
            bindingErrors.push({
              code: 'SNAPSHOT_PLATFORM_RESPONSE_FAILED',
              details: { name: error.name },
            }),
          ),
        )
      if (original && referenceUrls.has(url) && response.ok())
        pending.push(
          (async () => {
            const b = await response.body(),
              f = referenceUrls.get(url)
            const binding = {
              url: safeUrl(url),
              path: f.path,
              status: response.status(),
              sha256: sha(b),
              expectedSha256: f.sha256,
            }
            if (f.path === '/index.html') {
              let normalization
              try {
                normalization = normalizeAutomaticReferenceHtml(
                  options.rawEntry,
                  b,
                  options.referenceMetadata.url,
                )
              } catch (error) {
                const file = path.join(
                  options.outputDirectory,
                  'reference-index-identity-held-' + sha(b) + '.html',
                )
                await writeFile(file, b)
                error.details = { file: f.path, actualSha256: sha(b), diagnosticPath: file }
                throw error
              }
              if (normalization) {
                binding.normalizedSha256 = normalization.normalizedActualSha256
                binding.normalization = normalization
              }
            } else assert(sha(b) === f.sha256, 'SNAPSHOT_REFERENCE_BYTES_CHANGED', { file: f.path })
            responseBindings.push(binding)
          })().catch((error) => {
            bindingErrors.push({
              code: error.code ?? 'SNAPSHOT_REFERENCE_BODY_FAILED',
              details: error.details,
            })
          }),
        )
    })
    await context.routeWebSocket('**/*', (socket) => {
      blockedRequests.push(safeUrl(socket.url()))
      socket.close({ code: 1008, reason: 'Snapshot network allowlist' })
    })
    await context.route('**/*', (route) => {
      const q = route.request(),
        u = new URL(q.url()),
        wrapper =
          (!original || embeddedReference) &&
          u.origin === origin &&
          u.pathname === '/__automatic_snapshot_wrapper__',
        local =
          u.origin === origin &&
          u.pathname.startsWith(prefix) &&
          artifact.files.some((f) => prefix + f.path.slice(1) === u.pathname),
        platform =
          original &&
          options.platformResources.some((p) => p.url === u.href) &&
          !options.blockedReferenceOrigins.has(u.origin),
        reference =
          original &&
          referenceUrls.has(u.href) &&
          referenceOrigins(artifact).has(u.origin) &&
          !options.blockedReferenceOrigins.has(u.origin)
      if (
        !['GET', 'HEAD'].includes(q.method()) ||
        (!wrapper && !(original ? reference || platform : local)) ||
        (!original ? u.search : !safeResourceQuery(u)) ||
        u.username ||
        u.password
      ) {
        blockedRequests.push(safeUrl(u.href))
        return route.abort()
      }
      return route.continue()
    })
    side.contextInitiallyEmpty = (await context.cookies()).length === 0
    assert(side.contextInitiallyEmpty, 'SNAPSHOT_BROWSER_CONTEXT_NOT_EMPTY')
    const target = original
      ? options.referenceMetadata.url
      : origin + prefix + (artifact.entryDocument === 'directory' ? '' : 'index.html')
    let frame
    if (original && !embeddedReference) {
      await page.goto(target, { waitUntil: 'load' })
      frame = page.mainFrame()
    } else {
      await page.goto(origin + '/__automatic_snapshot_wrapper__', { waitUntil: 'domcontentloaded' })
      assert(
        (await page.locator('iframe').getAttribute('sandbox')) === 'allow-scripts',
        'SNAPSHOT_SANDBOX_CHANGED',
      )
      const navigated = page.waitForEvent('framenavigated', (f) => f.parentFrame() !== null)
      await page.locator('iframe').evaluate((iframe, url) => {
        iframe.src = url
      }, target)
      frame = await navigated
    }
    await frame.waitForLoadState('domcontentloaded')
    await frame.waitForLoadState('load')
    if (side.referenceAccessDenied)
      fail('SNAPSHOT_REFERENCE_ACCESS_DENIED_' + side.referenceAccessDenied)
    assert(
      new URL(frame.url()).origin === new URL(target).origin &&
        new URL(frame.url()).pathname === new URL(target).pathname,
      'SNAPSHOT_UNEXPECTED_DOCUMENT',
    )
    side.opaqueSandbox = await frame.evaluate(() => {
      try {
        void window.parent.document
        return false
      } catch (error) {
        return error.name === 'SecurityError'
      }
    })
    if (original && !embeddedReference) {
      side.topLevel = await frame.evaluate(() => window.top === window && window.parent === window)
      assert(side.topLevel, 'SNAPSHOT_REFERENCE_NOT_TOP_LEVEL')
    } else assert(side.opaqueSandbox, 'SNAPSHOT_SANDBOX_ORIGIN_NOT_OPAQUE')
    const documentIdentity = await frame.evaluateHandle(() => document)
    const begin = nodePerformance.now(),
      times = options.captureTimesMs
    for (let i = 0; i < times.length; i++) {
      const wait = Math.max(0, times[i] - (nodePerformance.now() - begin))
      if (wait) await page.waitForTimeout(wait)
      if (side.referenceAccessDenied)
        fail('SNAPSHOT_REFERENCE_ACCESS_DENIED_' + side.referenceAccessDenied)
      assert(
        await frame.evaluate((identity) => identity === document, documentIdentity),
        'SNAPSHOT_DOCUMENT_REPLACED',
      )
      const state = await frame.evaluate(contentState),
        png = await page.screenshot(),
        file = path.join(
          options.outputDirectory,
          artifact.slug + '-' + artifact.version + '-' + label + '-' + i + '.png',
        )
      await writeFile(file, png)
      assert(
        state.url === frame.url() && new URL(state.url).pathname === new URL(target).pathname,
        'SNAPSHOT_UNEXPECTED_DOCUMENT',
      )
      assert(
        state.visibleElements > 0 &&
          (state.text.length > 0 ||
            renderedPixels(png) >= 32 ||
            state.effects.some((e) => e.canvas)),
        'SNAPSHOT_EMPTY_RENDER',
      )
      assert(
        state.documentWidth <= viewport.width && state.bodyWidth <= viewport.width,
        'SNAPSHOT_HORIZONTAL_OVERFLOW',
      )
      assert(state.unsafeChildren === 0, 'SNAPSHOT_NESTED_FRAME')
      side.samples.push({
        index: i,
        requestedElapsedMs: times[i],
        realElapsedMs: nodePerformance.now() - begin,
        state,
        capture: { path: file, sha256: sha(png), bytes: png.length },
        png,
      })
    }
    if (!original) {
      side.activity = side.samples.slice(1).map((sample, i) => {
        const before = side.samples[i],
          after = sample,
          diff = pixelDifference(before.png, after.png, [
            ...before.state.controls,
            ...after.state.controls,
          ])
        return {
          ...diff,
          scrollUnchanged:
            before.state.scrollX === after.state.scrollX &&
            before.state.scrollY === after.state.scrollY,
          renderedStateChanged:
            JSON.stringify(before.state.effects) !== JSON.stringify(after.state.effects),
          canvasPresent: after.state.effects.some((e) => e.canvas),
        }
      })
      side.automaticMotion = side.activity.every(
        (a) =>
          a.pixels >= 32 &&
          a.fraction >= 0.00002 &&
          a.scrollUnchanged &&
          (a.renderedStateChanged || a.canvasPresent),
      )
      if (!side.automaticMotion) {
        // Diagnostic native probes never qualify a static/control-only example for automatic approval.
        for (const kind of ['hover', 'click', 'key', 'scroll']) {
          const before = await frame.evaluate(contentState),
            image = await page.screenshot()
          if (kind === 'hover')
            await page.mouse.move(
              Math.floor(viewport.width * 0.65),
              Math.floor(viewport.height * 0.45),
            )
          if (kind === 'click')
            await page.mouse.click(
              Math.floor(viewport.width * 0.5),
              Math.floor(viewport.height * 0.5),
            )
          if (kind === 'key') await page.keyboard.press('ArrowRight')
          if (kind === 'scroll') await page.mouse.wheel(0, Math.floor(viewport.height * 0.65))
          await page.waitForTimeout(150)
          const after = await frame.evaluate(contentState),
            bytes = await page.screenshot()
          side.inputObservations.push({
            kind,
            before,
            after,
            pixels: pixelDifference(image, bytes, [...before.controls, ...after.controls]),
            approvalBasis: false,
          })
        }
      }
    }
    await Promise.all(pending)
    for (const binding of responseBindings.filter((b) => b.normalization)) {
      const helper = binding.normalization.removedNodes.find((n) => n.kind === 'codepen-helper'),
        sdk = platformResponses.filter(
          (p) =>
            p.kind === 'codepen-helper' &&
            p.url === helper.resourceUrl &&
            p.status === 200 &&
            p.bytes > 0,
        )
      assert(sdk.length === 1, 'SNAPSHOT_PLATFORM_HELPER_UNVERIFIED')
      binding.normalization.sdk = { ...sdk[0] }
      delete binding.normalization.sdk.kind
    }
    side.referenceBindingErrors = bindingErrors
    if (bindingErrors.length) fail(bindingErrors[0].code, bindingErrors[0].details)
    if (side.referenceAccessDenied)
      fail('SNAPSHOT_REFERENCE_ACCESS_DENIED_' + side.referenceAccessDenied)
    assert(errors.length === 0, 'SNAPSHOT_RUNTIME_ERRORS')
    assert(
      blockedRequests.length === 0,
      original ? 'SNAPSHOT_REFERENCE_RESOURCE_BLOCKED' : 'SNAPSHOT_RUNTIME_NETWORK_BLOCKED',
    )
    if (original)
      assert(
        responseBindings.some((r) => r.path === '/index.html'),
        'SNAPSHOT_REFERENCE_RESPONSE_UNVERIFIED',
      )
    return side
  } catch (error) {
    if (!error.code) error.code = 'SNAPSHOT_BROWSER_FAILURE'
    side.failureCode = error.code
    side.failureDetails = error.details
    proof.lastCapture = side
    throw error
  } finally {
    await context.close().catch(() => {})
  }
}
export async function validateAutomaticSnapshot(artifact, options = {}) {
  const started = nodePerformance.now(),
    timeoutMs = Math.min(120000, Math.max(250, options.timeoutMs ?? 120000)),
    proof = {
      schemaVersion: 1,
      validator: AUTOMATIC_SNAPSHOT_VALIDATOR,
      checkedAt: new Date().toISOString(),
      slug: artifact?.slug ?? null,
      version: artifact?.version ?? null,
      sourceSignature: artifact?.sourceSignature ?? null,
      artifactSha256: artifact?.artifactSha256 ?? null,
      complete: false,
      rows: [],
      limits: {
        targetTimeoutMs: timeoutMs,
        maximumTimeoutMs: 120000,
        networkMethods: ['GET', 'HEAD'],
        maximumBytes: 10 * 1024 * 1024,
        visualDifferenceMaximum: 0.05,
        minimumMovementPixels: 32,
      },
    }
  let browser,
    stage,
    timer,
    timedOut = false,
    result
  const configuration = {
    ...options,
    outputDirectory: path.resolve(
      options.outputDirectory ??
        path.join(import.meta.dirname, '../.wrangler/automatic-snapshot-validation'),
    ),
    blockedReferenceOrigins: options.blockedReferenceOrigins ?? blockedOrigins,
    captureTimesMs: options.captureTimesMs ?? [650, 1350, 2050],
    remaining: () => {
      if (timedOut || nodePerformance.now() - started >= timeoutMs) fail('SNAPSHOT_TARGET_TIMEOUT')
      return Math.max(1, timeoutMs - (nodePerformance.now() - started))
    },
  }
  const work = async () => {
    assert(
      configuration.captureTimesMs.length === 3 &&
        configuration.captureTimesMs.every(
          (n, i) =>
            Number.isFinite(n) &&
            n >= 100 &&
            (i === 0 || n - configuration.captureTimesMs[i - 1] >= 100),
        ),
      'SNAPSHOT_INVALID_CAPTURE_TIMING',
    )
    await mkdir(configuration.outputDirectory, { recursive: true })
    const verified = await checkArtifact(artifact),
      referenceMetadata = executionReference(artifact, options),
      reference = new URL(referenceMetadata.url)
    configuration.referenceMetadata = referenceMetadata
    configuration.rawEntry = verified.rawEntry
    assert(
      !reference.search && !reference.hash && !reference.username && !reference.password,
      'SNAPSHOT_REFERENCE_NOT_ALLOWED',
    )
    assert(
      ![...referenceOrigins(artifact)].some((origin) =>
        configuration.blockedReferenceOrigins.has(origin),
      ),
      'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED',
    )
    proof.validatorSourceSha256 = sha(await readFile(import.meta.filename))
    proof.sourceBinding = {
      sourceFiles: artifact.provenance.sourceFiles,
      fileTransforms: artifact.provenance.fileTransforms,
      transformerPolicySha256: artifact.provenance.transformerPolicySha256,
      referenceUrl: artifact.referenceUrl,
      executionReferenceUrl: reference.href,
      referenceMetadata,
      importMapRemoval: verified.importMapRemoval,
    }
    await referencePreflight(artifact, verified, configuration, proof)
    configuration.remaining()
    stage = await serveArtifact(artifact, verified.buffers, referenceMetadata.url)
    configuration.remaining()
    browser = await chromium.launch({ headless: true })
    configuration.remaining()
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ])
      for (const run of [1, 2]) {
        configuration.remaining()
        const row = {
          ...viewport,
          run,
          slug: artifact.slug,
          version: artifact.version,
          sourceSignature: artifact.sourceSignature,
          artifactSha256: artifact.artifactSha256,
          passed: false,
        }
        proof.rows.push(row)
        const local = await capture(
          browser,
          artifact,
          stage,
          viewport,
          run,
          false,
          configuration,
          proof,
        )
        row.local = local
        const referenceCapture = await capture(
          browser,
          artifact,
          stage,
          viewport,
          run,
          true,
          configuration,
          proof,
        )
        row.local = local
        row.reference = referenceCapture
        row.comparisons = local.samples.map((s, i) => ({
          ...pixelDifference(s.png, referenceCapture.samples[i].png),
          localCaptureSha256: s.capture.sha256,
          referenceCaptureSha256: referenceCapture.samples[i].capture.sha256,
        }))
        for (const side of [local, referenceCapture])
          for (const sample of side.samples) delete sample.png
        assert(
          row.comparisons.every((c) => c.fraction <= 0.05),
          'SNAPSHOT_ORIGINAL_VISUAL_MISMATCH',
        )
        assert(local.automaticMotion, 'SNAPSHOT_NATIVE_PROOF_REQUIRED')
        row.sandbox = 'allow-scripts'
        row.errors = [...local.errors, ...referenceCapture.errors]
        row.blockedRequests = [...local.blockedRequests, ...referenceCapture.blockedRequests]
        row.overflow = false
        row.originalComparison = 'passed'
        row.sourceOwnerCase = 'same-original-timed-motion-not-generic-control-probe'
        row.check =
          'Actual original response/source hashes and unmodified author code bound to packaged artifact; identical seeded real-time observation method, three timed raster/state samples in two intervals, both visual differences<=5%; no generic input/control-only evidence accepted; independent fresh contexts; local opaque allow-scripts sandbox and original direct top-level isolated empty context with headers intact, zero errors/network/empty/overflow.'
        row.passed = true
      }
    proof.complete = proof.rows.length === 4 && proof.rows.every((r) => r.passed)
    return { status: 'passed', proof }
  }
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        timedOut = true
        void browser?.close()
        stage?.server.closeAllConnections()
        reject(
          Object.assign(new Error('SNAPSHOT_TARGET_TIMEOUT'), { code: 'SNAPSHOT_TARGET_TIMEOUT' }),
        )
      }, timeoutMs)
    })
    result = await Promise.race([work(), deadline])
  } catch (error) {
    result = {
      status: 'held',
      code: timedOut ? 'SNAPSHOT_TARGET_TIMEOUT' : (error.code ?? 'SNAPSHOT_VALIDATION_FAILED'),
      proof,
    }
    proof.failureCode = result.code
    proof.failureDetails = error.details
  } finally {
    clearTimeout(timer)
    await browser?.close().catch(() => {})
    if (stage) {
      stage.server.closeAllConnections()
      await new Promise((resolve) => stage.server.close(resolve))
    }
  }
  // PNG bytes stay in files; serialized proof never duplicates full images or exports browser storage.
  const clean = (value) => {
    if (Buffer.isBuffer(value)) return undefined
    if (Array.isArray(value)) return value.map(clean)
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.entries(value)
          .filter(([k]) => k !== 'png')
          .map(([k, v]) => [k, clean(v)]),
      )
    return value
  }
  result.proof = clean(proof)
  result.proof.durationMs = Math.round(nodePerformance.now() - started)
  const proofPath = path.join(configuration.outputDirectory, 'proof.json')
  const proofBytes = Buffer.from(JSON.stringify(result.proof, null, 2) + '\n')
  await mkdir(configuration.outputDirectory, { recursive: true })
  await writeFile(proofPath, proofBytes)
  result.proofPath = proofPath
  result.proofSha256 = sha(proofBytes)
  if (result.status === 'passed')
    result.thumbnailPath = result.proof.rows[0].local.samples[0].capture.path
  return result
}
