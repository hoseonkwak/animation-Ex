import { describe, expect, it } from 'vitest'
import { synthesizeResponsiveAudio } from '../../scripts/responsive-authored-sounds-v1.mjs'

describe('authored reconstruction audio', () => {
  it('writes an audible unclipped PCM WAV with its actual duration', () => {
    const sound = synthesizeResponsiveAudio({ notes: [880, 440], stepSeconds: 0.08 })
    expect(sound.bytes.subarray(0, 4).toString()).toBe('RIFF')
    expect(sound.bytes.subarray(8, 12).toString()).toBe('WAVE')
    expect(sound.bytes.readUInt16LE(22)).toBe(1)
    expect(sound.bytes.readUInt16LE(34)).toBe(16)
    expect(sound.bytes.readUInt32LE(40)).toBe(sound.samples * 2)
    expect(sound.duration).toBeCloseTo(0.16, 4)
    expect(sound.rms).toBeGreaterThan(0.02)
    expect(sound.peak).toBeLessThan(1)
  })
  it('produces the full authored musical phrase deterministically', () => {
    const parameters = {
      notes: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 261.63],
      stepSeconds: 0.25,
    }
    const first = synthesizeResponsiveAudio(parameters)
    expect(first.duration).toBeCloseTo(2, 3)
    expect(first.bytes.equals(synthesizeResponsiveAudio(parameters).bytes)).toBe(true)
    expect(first.rms).toBeGreaterThan(0.02)
    expect(() => synthesizeResponsiveAudio({ notes: [0], stepSeconds: 0.25 })).toThrow(
      'INVALID_AUTHORED_AUDIO_PARAMETERS',
    )
  })
})
