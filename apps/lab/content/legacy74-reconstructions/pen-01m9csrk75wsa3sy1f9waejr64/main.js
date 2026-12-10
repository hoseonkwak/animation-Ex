/* global document */
const spoiler = document.querySelector('.spoiler')
spoiler.addEventListener('click', () => {
  const open = spoiler.getAttribute('aria-expanded') !== 'true'
  spoiler.setAttribute('aria-expanded', String(open))
  spoiler.setAttribute('aria-label', open ? '내용 다시 숨기기' : '숨겨진 내용 표시')
  spoiler.querySelector('.secret').setAttribute('aria-hidden', String(!open))
})
