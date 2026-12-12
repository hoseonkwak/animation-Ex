import test from 'node:test'
import assert from 'node:assert/strict'
import { sourceContentProblem } from './source-content-quality.mjs'
const inspect = (html, css = '', js = '') =>
  sourceContentProblem([
    { path: '/index.html', text: html },
    { path: '/style.css', text: css },
    { path: '/script.js', text: js },
  ])
test('empty and default templates are rejected, even with comments and console output', () => {
  assert.equal(
    inspect('<title>Hello World</title><!-- hello --><body></body>'),
    'SOURCE_CONTENT_EMPTY',
  )
  assert.equal(
    inspect('<h1>Hello World!</h1>', 'h1 {color: red}', "// example\nconsole.log('Hello World');"),
    'SOURCE_CONTENT_DEFAULT_TEMPLATE',
  )
  assert.equal(inspect('<h1>Hello <span>World</span></h1>'), 'SOURCE_CONTENT_DEFAULT_TEMPLATE')
  assert.equal(
    inspect('<h1>Hello World</h1><script src="/script.js"></script>'),
    'SOURCE_CONTENT_DEFAULT_TEMPLATE',
  )
})
test('working animation signals, visual art and useful static layouts still require existing runtime gates', () => {
  for (const html of [
    '<canvas></canvas>',
    '<svg><circle r="20"/></svg>',
    '<article><h1>Monthly report</h1><p>Revenue</p></article>',
    '<button>Hello World</button>',
  ])
    assert.equal(inspect(html), null)
  assert.equal(
    inspect(
      '<h1>Hello World</h1>',
      'h1{animation:spin 2s infinite}@keyframes spin{to{transform:rotate(1turn)}}',
    ),
    null,
  )
  assert.equal(inspect('<h1>Hello World</h1>', '', 'gsap.to("h1",{x:200})'), null)
  assert.equal(
    inspect('<div id="app"></div>', '', 'document.querySelector("#app").textContent="Live"'),
    null,
  )
  assert.equal(inspect('<h1>Hello World</h1><script src="app.js"></script>'), null)
  assert.equal(
    inspect(
      '<div class="circle"></div>',
      '.circle{width:30px;height:30px;border-radius:50%;background:red}',
    ),
    null,
  )
})
