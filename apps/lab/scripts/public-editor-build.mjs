import { compileString } from 'sass'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { parse } from 'parse5'

export function unresolvedEditorImports(files) {
  const imports = {}
  const html = files.find((file) => file.path === '/' && file.name === 'index.html')
  const visit = (node) => {
    if (
      node.tagName === 'script' &&
      node.attrs?.some((attr) => attr.name === 'type' && attr.value === 'importmap')
    ) {
      const map = JSON.parse((node.childNodes ?? []).map((child) => child.value ?? '').join(''))
      Object.assign(imports, map.imports ?? {})
    }
    for (const child of node.childNodes ?? []) visit(child)
  }
  if (html) visit(parse(html.content))
  const usable = (value) => {
    try {
      const url = new URL(value)
      return (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        url.hostname.includes('.') &&
        !/^[\d.[\]:]+$/.test(url.hostname) &&
        !/(^|\.)(localhost|local|internal)$/.test(url.hostname)
      )
    } catch {
      return false
    }
  }
  return [
    ...new Set(
      files
        .filter((file) => /\.m?js$/.test(file.name))
        .flatMap((file) => bareModuleSpecifiers(file.content)),
    ),
  ].filter(
    (name) =>
      !usable(imports[name]) &&
      !Object.entries(imports).some(
        ([key, value]) =>
          key.endsWith('/') &&
          name.startsWith(key) &&
          typeof value === 'string' &&
          value.endsWith('/') &&
          usable(value),
      ),
  )
}

export function bareModuleSpecifiers(content) {
  const source = ts.createSourceFile(
    'capture.js',
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  )
  const found = new Set()
  const inspect = (node) => {
    const value =
      ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
        ? node.moduleSpecifier
        : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
          ? node.arguments[0]
          : null
    if (value && ts.isStringLiteral(value) && !/^(https?:|\.|\/|#)/.test(value.text))
      found.add(value.text)
    ts.forEachChild(node, inspect)
  }
  inspect(source)
  return [...found]
}
const hash = (value) => createHash('sha256').update(value).digest('hex')
const attribute = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
export function buildEditorFiles(files) {
  for (const file of files)
    if (hash(file.content) !== file.sha256) throw new Error('PUBLIC_FILE_HASH_MISMATCH')
  const outputs = files.map((file) => ({ ...file }))
  const derived = (file, name, content) => ({
    ...file,
    name,
    content,
    sha256: hash(content),
    contentHash: null,
    clientSha256: file.sha256,
    buildMethod: 'captured-classic-or-sass-v1',
  })
  for (let index = 0; index < outputs.length; index++) {
    const file = outputs[index]
    if (/\.s[ac]ss$/.test(file.name)) {
      // No filesystem importer, source configuration, custom functions or package scripts.
      const css = compileString(file.content, {
        syntax: file.name.endsWith('.sass') ? 'indented' : 'scss',
        importers: [
          {
            canonicalize(url) {
              throw new Error('CAPTURE_IMPORT_NOT_AVAILABLE: ' + url)
            },
            load() {
              throw new Error('CAPTURE_IMPORT_NOT_AVAILABLE')
            },
          },
        ],
        logger: { warn() {}, debug() {} },
      }).css
      outputs[index] = derived(file, file.name.replace(/\.s[ac]ss$/, '.css'), css)
    }
  }
  const fragment = outputs.find((file) => file.path === '/' && file.name === 'index.pen.html')
  const settings = outputs.find((file) => file.name === 'classic.config.json')
  if (fragment && settings) {
    const config = JSON.parse(settings.content)
    const include = (values, type) =>
      (values ?? [])
        .filter((value) => outputs.some((file) => file.path + file.name === value))
        .map((value) =>
          type === 'style'
            ? '<link rel="stylesheet" href="' + attribute(value) + '">'
            : '<script type="module" src="' + attribute(value) + '"></script>',
        )
        .join('')
    const html =
      '<!doctype html><html class="' +
      attribute(config.htmlClasses ?? '') +
      '"><head><meta charset="utf-8">' +
      (config.head ?? '') +
      include(config.styles, 'style') +
      '</head><body>' +
      fragment.content +
      include(config.scripts, 'script') +
      '</body></html>'
    outputs[outputs.indexOf(fragment)] = derived(fragment, 'index.html', html)
  }
  return outputs
}
