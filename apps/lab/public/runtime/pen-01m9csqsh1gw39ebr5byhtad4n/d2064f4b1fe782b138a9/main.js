/* global document, window */
const editor = document.querySelector('code'),
  language = document.querySelector('#language'),
  theme = document.querySelector('#theme'),
  scheme = document.querySelector('#scheme'),
  numbers = document.querySelector('#numbers'),
  gutter = document.querySelector('.gutter'),
  stats = document.querySelector('output')
const presets = {
  javascript: [
    'const count = 12;',
    '// A small independent sample',
    'function greet(name) {',
    '  return "Hello " + name;',
    '}',
  ].join(String.fromCharCode(10)),
  css: [
    '/* A small independent sample */',
    '.card {',
    '  color: "violet";',
    '  padding: 12px;',
    '}',
  ].join(String.fromCharCode(10)),
  html: [
    '<!-- A small independent sample -->',
    '<section class="card">',
    '  <h2>Sample heading</h2>',
    '</section>',
  ].join(String.fromCharCode(10)),
}
const keywordSet = new Set([
  'const',
  'let',
  'var',
  'return',
  'function',
  'if',
  'else',
  'for',
  'new',
  'class',
  'true',
  'false',
  'null',
  'async',
  'await',
])
function letter(char) {
  return !!char && 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$-'.includes(char)
}
function digit(char) {
  return !!char && '0123456789'.includes(char)
}
function tokenize(value) {
  const tokens = []
  let i = 0
  while (i < value.length) {
    const start = i
    let type
    if (value.startsWith('/*', i)) {
      const end = value.indexOf('*/', i + 2)
      i = end < 0 ? value.length : end + 2
      type = 'comment'
    } else if (language.value === 'javascript' && value.startsWith('//', i)) {
      const end = value.indexOf(String.fromCharCode(10), i)
      i = end < 0 ? value.length : end
      type = 'comment'
    } else if (language.value === 'html' && value.startsWith('<!--', i)) {
      const end = value.indexOf('-->', i + 4)
      i = end < 0 ? value.length : end + 3
      type = 'comment'
    } else if (value[i] === '"' || value[i] === "'") {
      const quote = value[i++]
      while (i < value.length) {
        if (value[i] === String.fromCharCode(92)) {
          i += 2
          continue
        }
        if (value[i++] === quote) break
      }
      type = 'string'
    } else if (digit(value[i])) {
      while (digit(value[i]) || value[i] === '.') i++
      type = 'number'
    } else if (letter(value[i])) {
      while (letter(value[i]) || digit(value[i])) i++
      const word = value.slice(start, i),
        rest = value.slice(i).trimStart()
      if (
        keywordSet.has(word) ||
        (language.value === 'css' && rest.startsWith(':')) ||
        (language.value === 'html' && start > 0 && '< /'.includes(value[start - 1]))
      )
        type = 'keyword'
    } else i++
    if (type) tokens.push({ type, start, end: Math.min(i, value.length) })
  }
  return tokens
}
function update() {
  const value = editor.textContent,
    tokens = tokenize(value),
    groups = { keyword: [], string: [], number: [], comment: [] }
  if (editor.childNodes.length !== 1) {
    editor.textContent = value
    editor.append(document.createTextNode(''))
  }
  const node = editor.firstChild
  for (const token of tokens) {
    const range = document.createRange()
    range.setStart(node, token.start)
    range.setEnd(node, token.end)
    groups[token.type].push(range)
  }
  for (const [type, ranges] of Object.entries(groups))
    window.CSS.highlights.set('kml-' + type, new window.Highlight(...ranges))
  const lines = value.split(String.fromCharCode(10)).length
  gutter.textContent = Array.from({ length: lines }, (_, index) => index + 1).join(
    String.fromCharCode(10),
  )
  stats.textContent = lines + '줄 · ' + value.length + '자 · ' + tokens.length + '개 제한 토큰'
}
function seed() {
  editor.textContent = presets[language.value]
  update()
}
function insertPlain(value) {
  const selection = window.getSelection()
  if (!selection.rangeCount) return
  const range = selection.getRangeAt(0),
    prefix = range.cloneRange()
  prefix.selectNodeContents(editor)
  prefix.setEnd(range.startContainer, range.startOffset)
  const start = prefix.toString().length
  range.deleteContents()
  range.insertNode(document.createTextNode(value))
  editor.normalize()
  const next = document.createRange()
  next.setStart(editor.firstChild, Math.min(start + value.length, editor.textContent.length))
  next.collapse(true)
  selection.removeAllRanges()
  selection.addRange(next)
  update()
}
editor.addEventListener('input', () => {
  if ([...editor.childNodes].some((node) => node.nodeType !== 3))
    editor.textContent = editor.innerText
  update()
})
editor.addEventListener('paste', (event) => {
  event.preventDefault()
  insertPlain(event.clipboardData.getData('text/plain'))
})
editor.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault()
    insertPlain('  ')
  }
})
language.addEventListener('change', seed)
theme.addEventListener(
  'change',
  () => (document.querySelector('.playground').dataset.theme = theme.value),
)
scheme.addEventListener(
  'change',
  () => (document.querySelector('.playground').dataset.scheme = scheme.value),
)
numbers.addEventListener('change', () => (gutter.hidden = !numbers.checked))
document.querySelector('#reset').addEventListener('click', () => {
  seed()
  editor.focus()
})
if (!window.CSS?.highlights || !window.Highlight) throw Error('CSS_CUSTOM_HIGHLIGHT_UNSUPPORTED')
seed()
