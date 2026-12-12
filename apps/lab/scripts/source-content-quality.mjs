import { parse } from 'parse5'
import { URL } from 'node:url'

// A rejection-only screen. Absence of a placeholder is never runtime approval.
export function sourceContentProblem(files) {
  const html = files
    .filter((f) => /\.html?$/i.test(f.path))
    .map((f) => f.text)
    .join('\n')
  if (!html) return 'SOURCE_CONTENT_EMPTY'
  const doc = parse(html),
    texts = [],
    scripts = [],
    styles = []
  let visual = false,
    external = false
  const text = (node) => (node.childNodes ?? []).map((n) => n.value ?? text(n)).join(' ')
  const walk = (node, inBody = false) => {
    const body = inBody || node.tagName === 'body'
    if (node.tagName === 'script') {
      const src = node.attrs?.find((a) => a.name === 'src')?.value
      if (src) {
        let localPath
        try {
          localPath = new URL(src, 'https://source.invalid/index.html').pathname
        } catch {
          external = true
        }
        if (!files.some((f) => f.path === localPath)) external = true
      } else scripts.push(text(node))
      return
    }
    if (node.tagName === 'style') {
      styles.push(text(node))
      return
    }
    if (['title', 'template', 'noscript'].includes(node.tagName)) return
    if (
      body &&
      [
        'svg',
        'canvas',
        'img',
        'video',
        'audio',
        'iframe',
        'input',
        'button',
        'select',
        'textarea',
      ].includes(node.tagName)
    )
      visual = true
    if (body && node.nodeName === '#text') texts.push(node.value)
    for (const child of node.childNodes ?? []) walk(child, body)
  }
  walk(doc)
  const css =
    styles.join('\n') +
    files
      .filter((f) => /\.css$/i.test(f.path))
      .map((f) => f.text)
      .join('\n')
  const js =
    scripts.join('\n') +
    files
      .filter((f) => /\.[cm]?js$/i.test(f.path))
      .map((f) => f.text)
      .join('\n')
  const behavior =
    /@keyframes|\banimation\s*:|\btransition\s*:|\btransform\s*:|:hover|:focus|:checked/i.test(css)
  const remainingJs = js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/console\.log\(\s*(['"`])hello[\s,!.-]*world[!.]*\1\s*\)\s*;?/gi, '')
    .trim()
  if (visual || external || behavior || remainingJs) return null
  const visible = texts.join(' ').replace(/\s+/g, ' ').trim()
  if (!visible) {
    // CSS-only shapes and layouts still need the source-bound static runtime profile.
    if (/(?:width|height|background|border|clip-path|mask|box-shadow|content)\s*:/i.test(css))
      return null
    return 'SOURCE_CONTENT_EMPTY'
  }
  if (/^hello[\s,!.-]*world[!.]*$/i.test(visible)) return 'SOURCE_CONTENT_DEFAULT_TEMPLATE'
  return null
}
