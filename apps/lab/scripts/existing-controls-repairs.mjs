import { repairJobDashboardControls } from './job-dashboard-controls.mjs'
import { repairModernCssControls } from './modern-css-controls.mjs'
import {
  repairSlidingTabControls,
  repairMaterialTabControls,
  repairMaterialTabNavigation,
} from './native-tab-controls.mjs'
import { repairManualFocusControls } from './manual-focus-controls.mjs'
import { repairResponsiveDraggableMenu } from './responsive-draggable-controls.mjs'
import {
  repairSvgTranslationUnits,
  repairFoundiconsStylesheet,
} from './existing-controls-small-repairs.mjs'
import { repairTerminalTemplate } from './native-terminal-controls.mjs'
import { repairNativeBirdSprite } from './native-bird-controls.mjs'
import { repairNativeMoceanModal } from './native-mocean-controls.mjs'
const symbolRules = `
/* Native sample symbols replace unavailable external icon-font glyphs. */
:is(i,span,a,button).fa,:is(i,span,a,button).fas,:is(i,span,a,button).far,:is(i,span,a,button).fal,:is(i,span,a,button).fab,:is(i,span,a,button)[class*="fa-"],:is(i,span,a,button)[class*="entypo-"],:is(i,span,a,button)[class*="fontawesome-"],:is(i,span,a,button)[class*="uil-"]{font-family:system-ui,sans-serif!important;font-style:normal!important}
:is(i,span,a,button)[class*="fa-"]::before,:is(i,span,a,button)[class*="entypo-"]::before,:is(i,span,a,button)[class*="fontawesome-"]::before,:is(i,span,a,button)[class*="uil-"]::before{content:var(--native-symbol,"◇")!important;font-family:system-ui,sans-serif!important}
[class*="search"],[class*="magnifying"]{--native-symbol:"⌕"}[class*="close"],[class*="times"],[class*="multiply"]{--native-symbol:"×"}[class*="check"]{--native-symbol:"✓"}[class*="heart"]{--native-symbol:"♥"}[class*="star"]{--native-symbol:"★"}[class*="home"]{--native-symbol:"⌂"}[class*="user"]{--native-symbol:"●"}[class*="calendar"]{--native-symbol:"▦"}[class*="bars"],[class*="menu"]{--native-symbol:"☰"}[class*="arrow-right"]{--native-symbol:"→"}[class*="arrow-left"]{--native-symbol:"←"}[class*="chevron-down"]{--native-symbol:"⌄"}[class*="chevron-up"]{--native-symbol:"⌃"}[class*="plus"]{--native-symbol:"＋"}[class*="minus"]{--native-symbol:"−"}[class*="play"]{--native-symbol:"▶"}[class*="pause"]{--native-symbol:"Ⅱ"}[class*="mail"],[class*="envelope"]{--native-symbol:"✉"}[class*="share"],[class*="twitter"],[class*="facebook"]{--native-symbol:"↗"}[class*="spinner"],[class*="loading"]{--native-symbol:"◌"}[class*="trash"]{--native-symbol:"▥"}[class*="lock"]{--native-symbol:"▣"}[class*="grid"]{--native-symbol:"▦"}[class*="list"]{--native-symbol:"☰"}[class*="bell"]{--native-symbol:"♧"}[class*="download"]{--native-symbol:"↓"}[class*="upload"]{--native-symbol:"↑"}
`
const fontProvider =
  /(?:fonts[.]googleapis[.]com|fonts[.]bunny[.]net|weloveiconfonts[.]com|font-awesome|fontawesome|unicons[.]css|gilroy-webfont[.]css|cssicons[.]css)/i
function repairCss(css) {
  return css
    .replace(/@import\s+(?:url\([^;]+\)|["'][^"']+["'])\s*;/gi, (rule) =>
      fontProvider.test(rule) ? '' : rule,
    )
    .replace(/@font-face\s*\{[^{}]*\}/gi, '')
}
export function repairExistingControlsSource(text, repair, filePath = '/index.html') {
  if (repair === 'modern-inline-css-baseline-v1')
    return filePath.endsWith('.html') ? repairModernCssControls(text) : text
  if (repair === 'material-tabs-local-sample-v2')
    return filePath.endsWith('.html') ? repairMaterialTabNavigation(text) : text
  if (repair === 'sliding-tab-page-reference-v1')
    return filePath.endsWith('.html') ? repairSlidingTabControls(text) : text
  if (repair === 'material-tabs-local-sample-v1')
    return filePath.endsWith('.html') ? repairMaterialTabControls(text) : text
  if (repair === 'job-dashboard-local-detail-v2')
    return filePath.endsWith('.html') ? repairJobDashboardControls(text) : text
  if (repair === 'manual-input-focus-v1')
    return filePath.endsWith('.html') ? repairManualFocusControls(text) : text
  if (repair === 'responsive-draggable-menu-v2')
    return filePath.endsWith('.html')
      ? repairResponsiveDraggableMenu(repairFoundiconsStylesheet(text))
      : text
  if (repair === 'svg-unitless-translation-v1')
    return filePath.endsWith('.html') ? repairSvgTranslationUnits(text) : text
  if (repair === 'remove-svg-mislabeled-stylesheet-v1')
    return filePath.endsWith('.html') ? repairFoundiconsStylesheet(text) : text
  if (repair === 'precompiled-terminal-template-v1')
    return filePath.endsWith('.html') ? repairTerminalTemplate(text) : text
  if (repair === 'native-bird-sprite-v1')
    return filePath.endsWith('.html') ? repairNativeBirdSprite(text) : text
  if (repair === 'native-mocean-modal-controller-v1')
    return filePath.endsWith('.html') ? repairNativeMoceanModal(text) : text
  if (
    ![
      'system-fonts-and-native-symbols-v1',
      'system-fonts-native-symbols-and-type-imports-v2',
    ].includes(repair)
  )
    throw new Error('UNKNOWN_EXISTING_CONTROLS_REPAIR')
  if (repair === 'system-fonts-native-symbols-and-type-imports-v2' && filePath.endsWith('.js')) {
    const loader =
      /^\s*(?:const|let|var)\s+script\s*=\s*document[.]createElement\(["']script["']\);\s*script[.]src\s*=\s*["']https:\/\/kit[.]fontawesome[.]com\/[^"']+["'];\s*document[.](?:body|head)[.]appendChild\(script\);?\s*$/
    return loader.test(text)
      ? '/* External font kit replaced by native symbols; original bytes retained in source provenance. */\n'
      : text
  }
  if (filePath.endsWith('.css')) return repairCss(text)
  if (!filePath.endsWith('.html')) return text
  let output = text.replace(/<link\b[^>]*>/gi, (tag) => (fontProvider.test(tag) ? '' : tag))
  output = output.replace(
    /<script\b[^>]*src=["']https?:\/\/kit[.]fontawesome[.]com\/[^"']+["'][^>]*>\s*<\/script>/gi,
    '',
  )
  if (repair === 'system-fonts-native-symbols-and-type-imports-v2')
    output = output.replace(
      /<script\b[^>]*src=["']https?:\/\/unpkg[.]com\/(?:browse\/)?@types\/[^"']+[.]d[.]ts["'][^>]*>\s*<\/script>/gi,
      '',
    )
  if (/\b(?:window[.])?FontAwesome\s*[.(]/.test(output))
    throw new Error('FONT_AWESOME_JS_API_IS_REFERENCED')
  output = output.replace(
    /<style\b([^>]*)>([\s\S]*?)<\/style>/gi,
    (_tag, attributes, css) => `<style${attributes}>${repairCss(css)}</style>`,
  )
  const style = `<style data-motion-controls-repair="${repair}">${symbolRules}</style>`
  return output.replace(/<\/head\s*>/i, (tag) => style + tag)
}
