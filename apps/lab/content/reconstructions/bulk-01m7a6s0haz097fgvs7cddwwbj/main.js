const mascot = document.querySelector('.mascot'),
  password = document.querySelector('#password')
document
  .querySelector('#email')
  .addEventListener('input', (event) =>
    mascot.style.setProperty('--gaze', Math.min(9, event.target.value.length / 2) + 'px'),
  )
password.addEventListener('focus', () => mascot.classList.add('cover'))
password.addEventListener('blur', () => mascot.classList.remove('cover'))
document.querySelector('#signup button').addEventListener('click', (event) => {
  event.preventDefault()
  document.querySelector('#feedback').textContent =
    password.value.length >= 8 ? '연습 폼 확인 완료 ✓' : '비밀번호를 8자 이상 입력하세요.'
})

document.querySelector('#signup').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    document.querySelector('#signup button').click()
  }
})
