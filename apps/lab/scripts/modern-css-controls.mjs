export function repairModernCssControls(html) {
  let count = 0
  let output = html.replace(
    /@import\s+(?:url\(\s*["']?([^\s"')]+)["']?\s*\)|["']([^"']+)["'])\s*;/gi,
    (rule, url, quoted) => {
      const value = url || quoted
      if (!/^https?:/i.test(value) && /(?:^|\/)(?:prefixes|normalize)[.]css$/.test(value)) {
        count++
        return '/* Unavailable optional local CSS removed; existing complete inline styles retained. */'
      }
      return rule
    },
  )
  output = output.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1]
    if (href && !/^https?:/i.test(href) && /(?:^|\/)reset[.]css$/.test(href)) {
      count++
      return ''
    }
    return tag
  })
  output = output.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
    if (!/^https?:/i.test(src) && /(?:^|\/)prefixfree[.]min[.]js$/.test(src)) {
      count++
      return ''
    }
    return tag
  })
  if (!count) throw new Error('OPTIONAL_CSS_BASELINE_SOURCE_CHANGED')
  return output
}
