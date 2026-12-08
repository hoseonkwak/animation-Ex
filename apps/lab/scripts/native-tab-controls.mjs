export function repairSlidingTabControls(html) {
  if (!html.includes("section = $('.section'),") || !html.includes('page.css({'))
    throw new Error('SLIDING_TABS_SOURCE_CHANGED')
  return html
    .replace(
      /<script\b[^>]*src="https:\/\/use[.]typekit[.]net\/vzf4zus[.]js"[^>]*>\s*<\/script>/,
      '',
    )
    .replace(/<script>try\{Typekit[.]load\(\{ async: true \}\);\}catch\(e\)\{\}<\/script>/, '')
    .replace("section = $('.section'),", "section = $('.section'),\n  page = $('.page'),")
}

const cat =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><rect width="480" height="270" rx="12" fill="#e8e0f6"/><path d="m140 125-10-65 65 35h90l65-35-10 65v55c0 55-200 55-200 0Z" fill="#6b58a0"/><ellipse cx="202" cy="145" rx="10" ry="17" fill="#fff"/><ellipse cx="278" cy="145" rx="10" ry="17" fill="#fff"/><path d="m230 175 10 9 10-9m-10 9v16m-52-23-67-9m68 25-67 9m170-25 67-9m-68 25 67 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>'

export function repairMaterialTabControls(html) {
  const original =
    /<img src="http:\/\/thecatapi[.]com\/api\/images\/get\?format=src&amp;type=gif" alt="[^"]*">/
  if (!original.test(html) || !html.includes('tabbed-section__selector-tab-3'))
    throw new Error('MATERIAL_TABS_SOURCE_CHANGED')
  return html
    .replace(
      original,
      () =>
        `<img src="data:image/svg+xml,${encodeURIComponent(cat)}" alt="직접 그린 샘플 고양이 일러스트">`,
    )
    .replace(
      '</head>',
      '<style>.material-tabs{box-sizing:border-box;float:none;left:0;width:min(480px,100%)}.tabbed-section-3 img{display:block;max-width:100%;height:auto}</style></head>',
    )
}

export function repairMaterialTabNavigation(html) {
  const listener = "$(element)[0].addEventListener('click', function () {"
  if (!html.includes(listener)) throw new Error('MATERIAL_TAB_LISTENER_SOURCE_CHANGED')
  return repairMaterialTabControls(html).replace(
    listener,
    "$(element)[0].addEventListener('click', function (event) { event.preventDefault();",
  )
}
