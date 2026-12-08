document.querySelector('#checked-password').addEventListener('input', (event) => {
  const text = event.target.value
  const checks = {
    length: text.length >= 8,
    uppercase: /[A-Z]/.test(text),
    digit: /[0-9]/.test(text),
  }
  Object.entries(checks).forEach(([key, valid]) =>
    document.querySelector('#' + key).classList.toggle('valid', valid),
  )
  document.querySelector('#password-result').textContent = Object.values(checks).every(Boolean)
    ? '모든 조건을 충족했습니다 ✓'
    : '조건을 확인해 보세요.'
})
