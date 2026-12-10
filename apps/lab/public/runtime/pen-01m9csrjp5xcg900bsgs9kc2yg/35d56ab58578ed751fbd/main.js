/* global document, URL */
const source = document.querySelector('textarea'),
  preview = document.querySelector('.markdown-preview')
function safeLink(value) {
  if (
    value.startsWith('#') &&
    value.length > 1 &&
    value.length <= 81 &&
    [...value.slice(1)].every((char) =>
      'abcdefghijklmnopqrstuvwxyz0123456789_-'.includes(char.toLowerCase()),
    )
  )
    return value
  try {
    const parsed = new URL(value)
    if (
      ['http:', 'https:'].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password &&
      ![...value].some((char) => char.charCodeAt(0) <= 32)
    )
      return parsed.href
  } catch {
    /* Invalid URLs remain plain text. */
  }
  return null
}
function inline(parent, value) {
  let cursor = 0,
    buffer = ''
  const flush = () => {
    if (buffer) parent.append(document.createTextNode(buffer))
    buffer = ''
  }
  while (cursor < value.length) {
    if (value.startsWith('**', cursor)) {
      const end = value.indexOf('**', cursor + 2)
      if (end > cursor + 2) {
        flush()
        const bold = document.createElement('strong')
        bold.textContent = value.slice(cursor + 2, end)
        parent.append(bold)
        cursor = end + 2
        continue
      }
    }
    if (value[cursor] === '[') {
      const labelEnd = value.indexOf('](', cursor + 1),
        urlEnd = labelEnd < 0 ? -1 : value.indexOf(')', labelEnd + 2)
      if (labelEnd > cursor + 1 && urlEnd > labelEnd + 2) {
        const url = safeLink(value.slice(labelEnd + 2, urlEnd))
        if (url) {
          flush()
          const link = document.createElement('a')
          link.textContent = value.slice(cursor + 1, labelEnd)
          link.href = url
          link.rel = 'noreferrer noopener'
          parent.append(link)
          cursor = urlEnd + 1
          continue
        }
      }
    }
    buffer += value[cursor++]
  }
  flush()
}
function render() {
  preview.replaceChildren()
  let paragraph = []
  const flush = () => {
    if (paragraph.length) {
      const element = document.createElement('p')
      inline(element, paragraph.join(' '))
      preview.append(element)
      paragraph = []
    }
  }
  for (const line of source.value
    .replaceAll(String.fromCharCode(13), '')
    .split(String.fromCharCode(10))) {
    if (!line.trim()) {
      flush()
      continue
    }
    let level = 0
    while (line[level] === '#') level++
    if (level >= 1 && level <= 3 && line[level] === ' ') {
      flush()
      const heading = document.createElement('h' + level)
      inline(heading, line.slice(level + 1))
      preview.append(heading)
    } else paragraph.push(line)
  }
  flush()
}
source.addEventListener('input', render)
render()
