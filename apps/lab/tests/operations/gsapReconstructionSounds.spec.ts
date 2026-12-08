import { describe, expect, it } from 'vitest'
import {
  synthesizeReconstructionSound,
  rewriteGsapReconstructionSounds,
} from '../../scripts/gsap-reconstruction-sounds.mjs'
describe('authored impact sound reconstruction', () => {
  it('generates deterministic audible PCM with a valid WAV header', () => {
    const settings = { frequency: 95, duration: 0.4, noise: 0.55, decay: 5, seed: 137 }
    const sound = synthesizeReconstructionSound(settings)
    expect(sound.bytes.equals(synthesizeReconstructionSound(settings).bytes)).toBe(true)
    expect(sound.bytes.toString('ascii', 0, 4)).toBe('RIFF')
    expect(sound.bytes.toString('ascii', 8, 12)).toBe('WAVE')
    expect(sound.bytes.readUInt32LE(40)).toBe(sound.samples * 2)
    expect(sound.rms).toBeGreaterThan(0.02)
  })
  it('rewrites only source-bound sound URLs without removing Audio playback', () => {
    const result = rewriteGsapReconstructionSounds(
      "const audio=new Audio('https://example.test/jump.mp3');audio.play()",
      {
        repair: {
          sounds: [
            {
              sourceUrl: 'https://example.test/jump.mp3',
              path: '/__reconstructed_audio__/jump.wav',
              expectedCount: 1,
            },
          ],
        },
      },
      '/runtime/slug/version/',
    )
    expect(result).toContain("new Audio('/runtime/slug/version/__reconstructed_audio__/jump.wav')")
    expect(result).toContain('audio.play()')
  })
  it('fails closed if the original sound occurrence count changed', () => {
    expect(() =>
      rewriteGsapReconstructionSounds(
        'changed source',
        { repair: { sounds: [{ sourceUrl: 'old', path: '/test.wav', expectedCount: 1 }] } },
        '/runtime/slug/version',
      ),
    ).toThrow('GSAP_SOUND_SOURCE_COUNT')
  })
})
