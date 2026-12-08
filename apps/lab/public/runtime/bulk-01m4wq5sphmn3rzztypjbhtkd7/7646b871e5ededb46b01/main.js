const messages = [
  ['프로젝트 자료', '자료를 열어 샘플 아이디어와 전환 효과를 비교해 보세요.'],
  [
    '연습 기록',
    'translate와 opacity를 사용한 예제를 완성했습니다. 다음에는 timing 함수를 바꿔 봅니다.',
  ],
  ['디자인 피드백', '모션 지속 시간을 줄이고 버튼의 포커스 상태를 더 명확하게 해 보세요.'],
]
const list = document.querySelector('.messages'),
  detail = document.querySelector('#message-detail')
document.querySelectorAll('[data-message]').forEach((button) =>
  button.addEventListener('click', () => {
    const message = messages[Number(button.dataset.message)]
    detail.querySelector('h2').textContent = message[0]
    detail.querySelector('p').textContent = message[1]
    list.hidden = true
    detail.hidden = false
  }),
)
document.querySelector('#message-back').addEventListener('click', () => {
  detail.hidden = true
  list.hidden = false
})
