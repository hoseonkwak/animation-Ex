/* global document */
const defaults = {
  title: '함께 만든 작은 변화',
  body: '한 달 동안 모은 아이디어를 한자리에 정리했습니다. 새로운 시도를 살펴보고, 다음 작업에 필요한 영감을 찾아보세요.',
  cta: '이번 소식 살펴보기',
}
const targets = {
  title: document.querySelector('.mail h2'),
  body: document.querySelector('.copy'),
  cta: document.querySelector('.cta'),
}
for (const id of Object.keys(targets)) {
  document
    .getElementById(id)
    .addEventListener('input', (event) => (targets[id].textContent = event.target.value))
}
function restore() {
  for (const id of Object.keys(targets)) {
    document.getElementById(id).value = defaults[id]
    targets[id].textContent = defaults[id]
  }
}
document.querySelector('#reset').addEventListener('click', restore)
restore()
