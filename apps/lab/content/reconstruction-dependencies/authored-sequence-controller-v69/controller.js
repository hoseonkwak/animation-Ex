/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Independently authored native controller. Sequence.js library is not included.
;(() => {
  const root = document.getElementById('sequence')
  const steps = [...root.querySelectorAll('.seq-canvas>li')]
  const pages = [...root.querySelectorAll('.seq-pagination a')]
  let index = 0,
    busy = false,
    down = null
  const settle = () => {
    steps.forEach((s, i) => {
      s.hidden = i !== index
      s.classList.remove('seq-out')
      s.setAttribute('aria-hidden', String(i !== index))
    })
    root.dataset.transition = 'idle'
    busy = false
  }
  const mark = () => {
    root.classList.remove('seq-step1', 'seq-step2', 'seq-step3')
    root.classList.add('seq-step' + (index + 1))
    root.dataset.activeStep = String(index + 1)
    pages.forEach((p, i) => {
      p.parentElement.classList.toggle('seq-current', i === index)
      if (i === index) p.setAttribute('aria-current', 'step')
      else p.removeAttribute('aria-current')
    })
  }
  const go = (target, direction) => {
    target = (target + steps.length) % steps.length
    if (busy || target === index) return
    busy = true
    const old = steps[index],
      next = steps[target]
    root.classList.toggle('seq-reversed', direction < 0)
    root.dataset.direction = direction < 0 ? 'backward' : 'forward'
    root.dataset.transition = 'running'
    next.classList.remove('seq-in', 'seq-out')
    next.hidden = false
    next.setAttribute('aria-hidden', 'false')
    // Force only the real layout's initial position before allowing native CSS transition.
    next.getBoundingClientRect()
    index = target
    mark()
    old.classList.remove('seq-in')
    old.classList.add('seq-out')
    requestAnimationFrame(() => {
      next.classList.add('seq-in')
      setTimeout(settle, 1050)
    })
  }
  root.querySelector('.seq-next').addEventListener('click', () => go(index + 1, 1))
  root.querySelector('.seq-prev').addEventListener('click', () => go(index - 1, -1))
  pages.forEach((p, i) =>
    p.addEventListener('click', (e) => {
      e.preventDefault()
      go(i, i < index ? -1 : 1)
    }),
  )
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      go(index + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1)
    }
  })
  root.querySelector('.seq-screen').addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, id: e.pointerId }
  })
  root.querySelector('.seq-screen').addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return
    const x = e.clientX - down.x,
      y = e.clientY - down.y
    down = null
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4)
      go(index + (x < 0 ? 1 : -1), x < 0 ? 1 : -1)
  })
  mark()
  settle()
})()
