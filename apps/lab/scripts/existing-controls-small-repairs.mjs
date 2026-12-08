export function repairSvgTranslationUnits(html) {
  const tag = /<g\b[^>]*\btransform=["']translate\(0[.]5px\s+0[.]5px\)["'][^>]*>/g
  if (!tag.test(html)) throw new Error('SVG_TRANSLATION_SOURCE_CHANGED')
  tag.lastIndex = 0
  return html.replace(tag, (match) =>
    match.replace(/translate\(0[.]5px\s+0[.]5px\)/, 'translate(0.5 0.5)'),
  )
}
export function repairFoundiconsStylesheet(html) {
  const tag =
    /<link\b[^>]*href=["']https:\/\/cdnjs[.]cloudflare[.]com\/ajax\/libs\/foundicons\/3[.]0[.]0\/svgs\/fi-list[.]svg["'][^>]*>/i
  if (!tag.test(html)) throw new Error('FOUNDICONS_STYLESHEET_SOURCE_CHANGED')
  return html.replace(tag, '')
}
