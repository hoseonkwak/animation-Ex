export function repairManualFocusControls(html) {
  let count = 0
  const output = html.replace(/<(?:input|textarea)\b[^>]*>/gi, (tag) =>
    tag.replace(/\sautofocus(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=\s|\/?>)/gi, () => {
      count++
      return ''
    }),
  )
  if (!count) throw new Error('AUTOFOCUS_SOURCE_CHANGED')
  return output
}
