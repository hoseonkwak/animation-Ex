/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Own bounded input/debounce/texture lifecycle, original text-to-cubemap drawing retained.
const glassState = {
  generation: 0,
  applied: 0,
  pending: 1,
  queued: false,
  lastText: 'Hola',
  disposed: 0,
  disposeEvents: 0,
  createdSets: 1,
}
let glassTimer
function normalizedGlassText() {
  const input = document.getElementById('text-input')
  return [
    ...(input.value.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').trim() ||
      'Hola Mundo'),
  ]
    .slice(0, 80)
    .join('')
}
function queueGlassTexture() {
  clearTimeout(glassTimer)
  glassState.queued = true
  glassTimer = setTimeout(() => {
    glassState.queued = false
    const text = normalizedGlassText(),
      token = ++glassState.generation
    glassState.pending++
    glassState.createdSets++
    const imgs = textToTexture(text),
      texture = new THREE.CubeTextureLoader().load(
        imgs,
        (loaded) => {
          glassState.pending--
          if (token !== glassState.generation) {
            loaded.dispose()
            glassState.disposed++
            return
          }
          const old = mesh.material.envMap
          mesh.material.envMap = loaded
          mesh.material.needsUpdate = true
          glassState.applied++
          glassState.lastText = text
          if (old) {
            old.dispose()
            glassState.disposed++
          }
        },
        undefined,
        () => {
          glassState.pending--
          document.getElementById('text-input').setAttribute('aria-invalid', 'true')
        },
      )
    texture.mapping = THREE.CubeRefractionMapping
    texture.addEventListener('dispose', () => glassState.disposeEvents++)
  }, 120)
}
