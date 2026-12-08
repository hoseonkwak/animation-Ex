/* Independent sample sound, not the original recording.
 * Copyright (c) 2026 Kwak Motion Lab
 * SPDX-License-Identifier: MIT
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
 * of the Software, and to permit persons to whom the Software is furnished to do
 * so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/* global AudioContext, window */
export function createMotionLabSampleSound() {
  let context, oscillator, gain, analyser, interval
  let playing = false
  let epoch = 0
  let note = 0
  const frequencies = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23]
  const clearNodes = () => {
    window.clearInterval(interval)
    if (oscillator) {
      oscillator.stop()
      oscillator.disconnect()
      oscillator = undefined
    }
    gain?.disconnect()
    analyser?.disconnect()
  }
  const player = {
    loop: true,
    get paused() {
      return !playing
    },
    get context() {
      return context
    },
    get analyser() {
      return analyser
    },
    get currentTime() {
      return context?.currentTime ?? 0
    },
    set currentTime(value) {
      if (value === 0) note = 0
    },
    play() {
      if (playing) return Promise.resolve()
      playing = true
      const run = ++epoch
      context ??= new AudioContext()
      return context
        .resume()
        .then(() => {
          if (!playing || run !== epoch) return
          oscillator = context.createOscillator()
          gain = context.createGain()
          analyser = context.createAnalyser()
          analyser.fftSize = 1024
          gain.gain.value = 0.018
          oscillator.type = 'sine'
          oscillator.frequency.setValueAtTime(
            frequencies[note % frequencies.length],
            context.currentTime,
          )
          oscillator.connect(gain)
          gain.connect(analyser)
          analyser.connect(context.destination)
          oscillator.start()
          interval = window.setInterval(() => {
            oscillator?.frequency.setTargetAtTime(
              frequencies[++note % frequencies.length],
              context.currentTime,
              0.04,
            )
          }, 350)
        })
        .catch((error) => {
          if (run !== epoch || context.state === 'closed') return
          playing = false
          clearNodes()
          throw error
        })
    },
    pause() {
      playing = false
      ++epoch
      clearNodes()
      if (context?.state === 'running') context.suspend().catch(() => undefined)
    },
  }
  window.addEventListener(
    'pagehide',
    () => {
      player.pause()
      context?.close()
    },
    { once: true },
  )
  return player
}
