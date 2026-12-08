import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { parse as parseHtml } from '@vue/compiler-dom'
import { parse as parseJs } from '@babel/parser'
const require = createRequire(import.meta.url)
const compiler = require('./vendor/vue-template-compiler-2.6.11.cjs')
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function readVue2StaticRuntime(root, binding) {
  const directory = path.join(root, 'content/reconstruction-dependencies/vue-2.6.11')
  const runtime = await readFile(path.join(directory, 'vue.runtime.min.js'))
  const license = await readFile(path.join(directory, 'LICENSE.txt'))
  const compilerBytes = await readFile(
    path.join(root, 'scripts/vendor/vue-template-compiler-2.6.11.cjs'),
  )
  if (
    binding.version !== '2.6.11' ||
    digest(runtime) !== binding.runtimeSha256 ||
    digest(compilerBytes) !== binding.compilerSha256
  )
    throw Error('VUE2_STATIC_COMPILER_IDENTITY_CHANGED')
  return [
    { path: '/__vue2_static__/vue.runtime.min.js', bytes: runtime },
    { path: '/__vue2_static__/LICENSE.txt', bytes: license },
  ]
}
export function compileVue2StaticTemplates(html, prefix, binding) {
  if (binding.version !== '2.6.11') throw Error('UNSUPPORTED_VUE2_VERSION')
  const document = parseHtml(html, { onError() {} }),
    elements = []
  function htmlWalk(node) {
    if (node.type === 1) elements.push(node)
    for (const child of node.children ?? []) htmlWalk(child)
  }
  htmlWalk(document)
  const edits = [],
    observations = []
  const property = (options, name) =>
    options.properties.find((p) => (p.key?.name ?? p.key?.value) === name)
  function rootTemplate(selector, inner = false) {
    if (typeof selector !== 'string' || !/^#[A-Za-z_][\w-]*$/.test(selector))
      throw Error('VUE2_ID_ROOT_REQUIRED')
    const roots = elements.filter((e) =>
      e.props.some(
        (p) => p.type === 6 && p.name === 'id' && p.value?.content === selector.slice(1),
      ),
    )
    if (roots.length !== 1) throw Error('VUE2_TEMPLATE_ROOT_NOT_UNIQUE')
    const source = roots[0].loc.source
    return inner ? source.slice(source.indexOf('>') + 1, source.lastIndexOf('</')) : source
  }
  function literalTemplate(node) {
    if (node?.type === 'StringLiteral')
      return node.value.startsWith('#') ? rootTemplate(node.value, true) : node.value
    if (node?.type === 'TemplateLiteral' && !node.expressions.length)
      return node.quasis[0].value.cooked
    throw Error('VUE2_DYNAMIC_TEMPLATE_REQUIRES_SEPARATE_REVIEW')
  }
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (
      /\bsrc\s*=/.test(match[1]) ||
      /\btype\s*=\s*["'](?:module|text\/x-template)/i.test(match[1])
    )
      continue
    const code = match[2],
      offset = match.index + match[0].indexOf('>') + 1,
      handled = new Set()
    let ast
    try {
      ast = parseJs(code, { sourceType: 'script' })
    } catch (error) {
      if (/new\s+Vue\s*\(|Vue[.]component/.test(code)) throw error
      continue
    }
    function compileOptions(options, selector, template) {
      const result = compiler.compile(template, { comments: true })
      if (result.errors.length)
        throw Error('VUE2_STATIC_TEMPLATE_COMPILE:' + result.errors.join('|'))
      const safe = (text) => text.replace(/<\/script/gi, '<\\/script')
      const compiled =
        'render:function(){' +
        safe(result.render) +
        '},staticRenderFns:[' +
        result.staticRenderFns.map((fn) => 'function(){' + safe(fn) + '}').join(',') +
        '],'
      parseJs('({' + compiled + '})', { sourceType: 'script' })
      edits.push({ start: offset + options.start + 1, text: compiled })
      handled.add(options)
      observations.push({
        selector,
        templateSha256: digest(template),
        renderSha256: digest(compiled),
        staticFunctionCount: result.staticRenderFns.length,
      })
    }
    function walk(node) {
      if (!node || typeof node !== 'object') return
      if (node.type === 'NewExpression' && node.callee?.name === 'Vue') {
        const options = node.arguments[0]
        if (options?.type !== 'ObjectExpression') throw Error('VUE2_STATIC_OPTIONS_REQUIRED')
        if (property(options, 'render')) handled.add(options)
        else {
          const selector = property(options, 'el')?.value?.value
          const explicit = property(options, 'template')
          compileOptions(
            options,
            selector ?? 'explicit-root',
            explicit ? literalTemplate(explicit.value) : rootTemplate(selector),
          )
        }
      }
      if (
        node.type === 'CallExpression' &&
        node.callee?.object?.name === 'Vue' &&
        node.callee?.property?.name === 'component'
      ) {
        const options = node.arguments[1],
          name = node.arguments[0]?.value
        if (options?.type !== 'ObjectExpression')
          throw Error('VUE2_DYNAMIC_COMPONENT_OPTIONS_REQUIRES_SEPARATE_REVIEW')
        if (property(options, 'render')) handled.add(options)
        else
          compileOptions(
            options,
            'component:' + name,
            literalTemplate(property(options, 'template')?.value),
          )
      }
      if (node.type === 'ObjectExpression' && property(node, 'template') && !handled.has(node))
        throw Error('VUE2_UNCOMPILED_COMPONENT_TEMPLATE')
      for (const [key, value] of Object.entries(node))
        if (!['loc', 'start', 'end', 'extra'].includes(key)) {
          if (Array.isArray(value)) value.forEach(walk)
          else if (value && typeof value === 'object') walk(value)
        }
    }
    walk(ast)
  }
  if (!edits.length) throw Error('NO_VUE2_STATIC_INSTANCE')
  let output = html
  for (const edit of edits.sort((a, b) => b.start - a.start))
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.start)
  const managed = new Set(binding.managedScriptUrls)
  let replacedRuntimeTags = 0
  output = output.replace(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script\s*>/gi,
    (tag, url) => {
      if (!managed.has(url)) return tag
      replacedRuntimeTags++
      return '<script src="' + prefix + '/__vue2_static__/vue.runtime.min.js"></script>'
    },
  )
  if (!replacedRuntimeTags) throw Error('VUE2_RUNTIME_SCRIPT_NOT_REPLACED')
  return { html: output, observations }
}
