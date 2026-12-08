// Newly authored transformation logic, CC0-1.0. The derived stylesheet remains under its upstream MIT license.
export function guiSystemIconStylesheetV1(source) {
  const faces = source.match(/@font-face\s*\{[^}]+\}/g) ?? []
  if (faces.length !== 1 || !faces[0].includes('data:application/font-woff'))
    throw Error('GUI_EMBEDDED_ICON_FONT_CHANGED')
  const withoutFont = source.replace(faces[0], '')
  const selectors = withoutFont.match(/font-family:\s*(?:"lil-gui"|'lil-gui'|lil-gui\b)/g) ?? []
  if (selectors.length !== 3) throw Error('GUI_ICON_SELECTOR_COUNT_CHANGED')
  const output = withoutFont.replaceAll(
    /font-family:\s*(?:"lil-gui"|'lil-gui'|lil-gui\b)/g,
    'font-family:system-ui,sans-serif',
  )
  if (/url\s*\(|@font-face/.test(output)) throw Error('GUI_STYLESHEET_HAS_UNEXPECTED_RESOURCE')
  return (
    '/* Motion Lab adaptation: embedded icon font omitted; existing Unicode arrows/checks use system fonts. Upstream MIT notices are retained. */\n' +
    output
  )
}
