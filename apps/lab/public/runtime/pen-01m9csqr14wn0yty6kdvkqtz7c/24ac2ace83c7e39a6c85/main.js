/* global document, window */
class SampleCard extends window.HTMLElement {
  static observedAttributes = ['heading', 'description']
  connectedCallback() {
    this.render()
  }
  attributeChangedCallback() {
    if (this.isConnected) this.render()
  }
  render() {
    const article = document.createElement('article'),
      heading = document.createElement('h2'),
      description = document.createElement('p')
    article.className = 'card'
    heading.textContent = this.getAttribute('heading') || ''
    description.textContent = this.getAttribute('description') || ''
    article.append(heading, description)
    this.replaceChildren(article)
  }
}
window.customElements.define('sample-card', SampleCard)
const cards = [...document.querySelectorAll('sample-card')],
  target = document.querySelector('#target'),
  heading = document.querySelector('#heading'),
  description = document.querySelector('#description')
function read() {
  const card = cards[Number(target.value)]
  heading.value = card.getAttribute('heading')
  description.value = card.getAttribute('description')
}
target.addEventListener('change', read)
heading.addEventListener('input', () =>
  cards[Number(target.value)].setAttribute('heading', heading.value),
)
description.addEventListener('input', () =>
  cards[Number(target.value)].setAttribute('description', description.value),
)
read()
