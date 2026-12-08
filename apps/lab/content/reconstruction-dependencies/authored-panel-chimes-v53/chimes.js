/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Independent sine-envelope chimes; original audio files are not copied.
*/
var sampleChimeState = null
function ensureSampleChimeAudio() {
  if (!sampleChimeState) {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext
    var context = new AudioContextClass(),
      master = context.createGain(),
      analyser = context.createAnalyser()
    master.gain.value = 0.25
    analyser.fftSize = 2048
    master.connect(analyser)
    analyser.connect(context.destination)
    sampleChimeState = {
      context: context,
      master: master,
      analyser: analyser,
      playCount: 0,
      lastFrequency: null,
    }
  }
  if (sampleChimeState.context.state === 'suspended')
    sampleChimeState.context.resume().catch(function (error) {
      console.error(error)
    })
  return sampleChimeState
}
function createSamplePanelChime(note) {
  var frequencies = [261.6256, 293.6648, 329.6276, 349.2282, 391.9954, 440, 493.8833, 523.2511]
  if (!Number.isInteger(note) || note < 1 || note > 8) throw new Error('UNSUPPORTED_PANEL_CHIME')
  var currentOscillator = null
  var audio = document.createElement('audio')
  audio.play = function () {
    var state = ensureSampleChimeAudio(),
      context = state.context,
      gain = context.createGain(),
      oscillator = context.createOscillator(),
      start = context.currentTime,
      duration = Math.max(0.08, 0.65 - Math.max(0, this.currentTime))
    if (currentOscillator) currentOscillator.stop()
    currentOscillator = oscillator
    oscillator.type = 'sine'
    oscillator.frequency.value = frequencies[note - 1]
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, Math.min(1, this.volume)), start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(gain)
    gain.connect(state.master)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.01)
    oscillator.onended = function () {
      oscillator.disconnect()
      gain.disconnect()
      if (currentOscillator === oscillator) currentOscillator = null
    }
    state.playCount++
    state.lastFrequency = frequencies[note - 1]
    return Promise.resolve()
  }
  return audio
}
window.addEventListener(
  'pagehide',
  function () {
    if (sampleChimeState) sampleChimeState.context.close()
  },
  { once: true },
)
