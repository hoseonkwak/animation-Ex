/* global document */
const status = document.querySelector('.status')
document.querySelector('.favorite').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'
  e.currentTarget.setAttribute('aria-pressed', String(on))
  e.currentTarget.textContent = on ? '★' : '☆'
  status.textContent = on ? '즐겨찾기에 저장했습니다.' : '즐겨찾기에서 제거했습니다.'
})
document.querySelector('.cart').addEventListener('click', () => {
  status.textContent = '장바구니에 샘플 노트를 담았습니다.'
})
document.querySelector('.row-open').addEventListener('click', () => {
  const p = document.querySelector('.row-detail')
  p.hidden = !p.hidden
  status.textContent = p.hidden ? '상세 정보를 닫았습니다.' : '상세 정보를 열었습니다.'
})
