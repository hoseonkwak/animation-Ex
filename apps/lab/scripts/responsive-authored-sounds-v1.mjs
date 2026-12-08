import { Buffer } from 'node:buffer'

export function synthesizeResponsiveAudio({
  notes,
  stepSeconds,
  sampleRate = 22050,
  amplitude = 0.45,
}) {
  if (
    !Array.isArray(notes) ||
    !notes.length ||
    notes.length > 128 ||
    notes.some((note) => !Number.isFinite(note) || note < 40 || note > 8000) ||
    !Number.isFinite(stepSeconds) ||
    stepSeconds < 0.03 ||
    stepSeconds > 2 ||
    sampleRate !== 22050 ||
    !Number.isFinite(amplitude) ||
    amplitude <= 0 ||
    amplitude > 0.7
  )
    throw new Error('INVALID_AUTHORED_AUDIO_PARAMETERS')
  const noteSamples = Math.round(stepSeconds * sampleRate)
  const samples = noteSamples * notes.length
  const bytes = Buffer.alloc(44 + samples * 2)
  bytes.write('RIFF', 0)
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(sampleRate, 24)
  bytes.writeUInt32LE(sampleRate * 2, 28)
  bytes.writeUInt16LE(2, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(samples * 2, 40)
  let energy = 0
  let peak = 0
  for (let index = 0; index < samples; index++) {
    const local = index % noteSamples
    const t = local / sampleRate
    const frequency = notes[Math.floor(index / noteSamples)]
    const attack = Math.min(1, t / 0.008)
    const release = Math.min(1, (noteSamples - local) / (sampleRate * 0.045))
    const envelope = attack * release * Math.exp((-1.5 * t) / stepSeconds)
    const wave =
      Math.sin(2 * Math.PI * frequency * t) + 0.18 * Math.sin(4 * Math.PI * frequency * t)
    const value = Math.round(Math.max(-1, Math.min(1, amplitude * envelope * wave)) * 32767)
    bytes.writeInt16LE(value, 44 + index * 2)
    energy += (value / 32768) ** 2
    peak = Math.max(peak, Math.abs(value) / 32768)
  }
  return {
    bytes,
    samples,
    sampleRate,
    duration: samples / sampleRate,
    rms: Math.sqrt(energy / samples),
    peak,
  }
}
