/* global document */
let tasks = [
    { id: 1, text: '썸네일 구도 스케치', done: false },
    { id: 2, text: '움직임 타이밍 정리', done: false },
    { id: 3, text: '색상 팔레트 고르기', done: true },
  ],
  nextId = 4
const nodes = new Map(),
  pending = document.querySelector('#pending'),
  done = document.querySelector('#done'),
  form = document.querySelector('form'),
  input = document.querySelector('#new-task')
function positions() {
  return new Map([...nodes].map(([id, node]) => [id, node.getBoundingClientRect()]))
}
function arrange(before, movingId) {
  for (const task of tasks) (task.done ? done : pending).append(nodes.get(task.id))
  for (const name of ['pending', 'done'])
    document.querySelector('[data-empty=' + name + ']').hidden = tasks.some(
      (task) => (task.done ? 'done' : 'pending') === name,
    )
  if (!before) return
  for (const task of tasks) {
    const node = nodes.get(task.id),
      previous = before.get(task.id),
      current = node.getBoundingClientRect()
    if (previous) {
      const x = previous.x - current.x,
        y = previous.y - current.y
      if (Math.abs(x) + Math.abs(y) > 1)
        node.animate(
          [
            {
              transform: 'translate(' + x + 'px,' + y + 'px)',
              opacity: task.id === movingId ? 0.35 : 1,
            },
            { transform: 'translate(0,0)', opacity: 1 },
          ],
          { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' },
        )
    } else
      node.animate(
        [
          { opacity: 0, transform: 'scale(.85)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 250 },
      )
  }
}
function build(task) {
  const node = document.createElement('article')
  node.className = 'task'
  node.dataset.taskId = String(task.id)
  const label = document.createElement('label'),
    checkbox = document.createElement('input'),
    text = document.createElement('span'),
    remove = document.createElement('button')
  checkbox.type = 'checkbox'
  checkbox.checked = task.done
  text.textContent = task.text
  remove.type = 'button'
  remove.className = 'delete'
  remove.textContent = '×'
  remove.setAttribute('aria-label', task.text + ' 삭제')
  label.append(checkbox, text)
  node.append(label, remove)
  checkbox.addEventListener('change', () => {
    const before = positions()
    task.done = checkbox.checked
    arrange(before, task.id)
  })
  remove.addEventListener('click', async () => {
    remove.disabled = true
    await node
      .animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(.8)' },
        ],
        { duration: 180 },
      )
      .finished.catch(() => {})
    const before = positions()
    tasks = tasks.filter((item) => item.id !== task.id)
    nodes.delete(task.id)
    node.remove()
    arrange(before)
  })
  nodes.set(task.id, node)
}
for (const task of tasks) build(task)
arrange()
function addTask() {
  const text = input.value.trim()
  if (!text) return
  const before = positions(),
    task = { id: nextId++, text, done: false }
  tasks.unshift(task)
  build(task)
  arrange(before)
  input.value = ''
  input.focus()
}
form.addEventListener('submit', (event) => event.preventDefault())
form.querySelector('button').addEventListener('click', addTask)
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    addTask()
  }
})
