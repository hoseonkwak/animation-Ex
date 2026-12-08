/* global document, requestAnimationFrame, setTimeout, clearTimeout */
export function nativeMoceanController() {
  const wrap = document.querySelector('#mocean-modal-wrap')
  const modal = document.querySelector('#mocean-modal')
  if (!wrap || !modal) throw new Error('MODAL_STRUCTURE_CHANGED')
  const triggers = [...document.querySelectorAll('.mocean-modal-button')]
  const allowed = new Set(
    triggers
      .flatMap((button) => [button.dataset.moceanType, button.dataset.moceanOutType])
      .filter(Boolean),
  )
  if ([...allowed].some((name) => !/^[a-z0-9-]+$/i.test(name)))
    throw new Error('INVALID_MODAL_EFFECT')
  const overlay = document.createElement('div')
  overlay.className = 'mocean-modal-overlay'
  wrap.after(overlay)
  wrap.classList.add('mocean-perspective')
  wrap.setAttribute('role', 'dialog')
  wrap.setAttribute('aria-modal', 'true')
  wrap.setAttribute('aria-hidden', 'true')
  wrap.setAttribute('tabindex', '-1')
  let trigger = null
  let outType = null
  let timer = null
  let active = false
  function clearEffects() {
    for (const name of allowed) wrap.classList.remove(name)
  }
  function close() {
    if (!active) return
    active = false
    clearTimeout(timer)
    wrap.setAttribute('aria-hidden', 'true')
    if (outType) {
      clearEffects()
      wrap.classList.add(outType)
    } else {
      wrap.style.visibility = 'visible'
      wrap.classList.remove('mocean-show')
    }
    overlay.style.opacity = '0'
    timer = setTimeout(() => {
      wrap.classList.remove('mocean-show')
      wrap.style.visibility = ''
      overlay.style.opacity = ''
      clearEffects()
      trigger?.focus()
    }, 510)
  }
  for (const button of triggers)
    button.addEventListener('click', () => {
      clearTimeout(timer)
      clearEffects()
      trigger = button
      outType = button.dataset.moceanOutType ?? null
      active = true
      wrap.style.visibility = ''
      overlay.style.opacity = ''
      wrap.classList.remove('mocean-show')
      wrap.classList.add(button.dataset.moceanType)
      void modal.offsetWidth
      requestAnimationFrame(() => {
        wrap.classList.add('mocean-show')
        wrap.setAttribute('aria-hidden', 'false')
        modal.querySelector('.mocean-modal-close')?.focus()
      })
    })
  for (const button of modal.querySelectorAll('.mocean-modal-close'))
    button.addEventListener('click', close)
  overlay.addEventListener('click', close)
  document.addEventListener('keydown', (event) => {
    if (!active) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
    if (event.key === 'Tab') {
      const controls = [...modal.querySelectorAll('button,a[href],input,[tabindex="0"]')]
      if (!controls.length) {
        event.preventDefault()
        wrap.focus()
        return
      }
      const first = controls[0],
        last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
  })
}
export function repairNativeMoceanModal(html) {
  const sourceTag =
    /<script\b[^>]*src=["']https:\/\/assets[.]codepen[.]io\/392\/mocean-modals[.]js["'][^>]*>\s*<\/script>/i
  if (
    !sourceTag.test(html) ||
    !html.includes('id="mocean-modal-wrap"') ||
    !html.includes('data-mocean-type=')
  )
    throw new Error('MOCEAN_REPAIR_SOURCE_CHANGED')
  let result = html.replace(
    sourceTag,
    () =>
      `<script data-motion-controls="native-mocean-modal-controller-v1">(${nativeMoceanController.toString().replace(/\r?\n/g, '\r\n')})();</script>`,
  )
  const inline = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .join('\n')
  if (!/\$\s*[.(]|\bjQuery\b/.test(inline))
    result = result.replace(
      /<script\b[^>]*src=["']https:\/\/cdnjs[.]cloudflare[.]com\/ajax\/libs\/jquery\/3[.]1[.]1\/jquery[.]min[.]js["'][^>]*>\s*<\/script>/i,
      '',
    )
  result = result.replace(
    /<link\b[^>]*href=["']https:\/\/(?:fonts[.]googleapis[.]com|public[.]codepenassets[.]com)\/[^"']+["'][^>]*>/gi,
    '',
  )
  const style =
    '<style data-motion-controls-layout="native-mocean-modal-controller-v1">html,body{margin:0;box-sizing:border-box}#mocean-modal-wrap{top:50%;left:50%;transform:translate(-50%,-50%);max-width:min(320px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow-y:auto}#mocean-modal{padding:20px;border-radius:12px;background:#1565c0}button:focus-visible{outline:3px solid #ffdfa3;outline-offset:3px}</style>'
  return result.replace(/<\/head\s*>/i, (tag) => style + tag)
}
