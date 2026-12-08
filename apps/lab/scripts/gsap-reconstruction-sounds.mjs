import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
export function synthesizeReconstructionSound({ frequency, duration, noise, decay, seed }) {
  const rate = 22050,
    samples = Math.round(rate * duration),
    bytes = Buffer.alloc(44 + samples * 2)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(rate, 24)
  bytes.writeUInt32LE(rate * 2, 28)
  bytes.writeUInt16LE(2, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(samples * 2, 40)
  let random = seed >>> 0,
    energy = 0
  for (let index = 0; index < samples; index++) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    const t = index / rate,
      envelope = Math.min(1, t / 0.008) * Math.exp((-decay * t) / duration)
    const value = Math.max(
      -1,
      Math.min(
        1,
        0.58 *
          envelope *
          ((1 - noise) * Math.sin(2 * Math.PI * frequency * (t - (0.25 * t * t) / duration)) +
            noise * (random / 2147483648 - 1)),
      ),
    )
    energy += value * value
    bytes.writeInt16LE(Math.round(value * 32767), 44 + index * 2)
  }
  return { bytes, rms: Math.sqrt(energy / samples), sampleRate: rate, samples }
}
export async function prepareGsapReconstructionSounds({
  appRoot,
  item,
  sourceSignature,
  repairPlan,
}) {
  const manifest =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_GSAP_SOUND_REPAIRS.json'),
        'utf8',
      ),
    )
  const repair = manifest.items.find((row) => row.slug === item.slug)
  if (!repair) return null
  if (
    repair.sourceSignature !== sourceSignature ||
    repair.canonicalUrl !== item.source.canonicalUrl
  )
    throw new Error('GSAP_SOUND_SOURCE_MISMATCH')
  const assets = repair.sounds.map((sound) => {
    const generated = synthesizeReconstructionSound(sound.parameters),
      sha256 = hash(generated.bytes)
    if (sha256 !== sound.sha256 || generated.rms < 0.02 || generated.rms !== sound.rms)
      throw new Error('GSAP_SOUND_SYNTHESIS_MISMATCH')
    return {
      path: sound.path,
      bytes: generated.bytes,
      sha256,
      byteLength: generated.bytes.length,
      kind: 'reconstructed-audio',
      licenseCode: 'CC0-1.0',
      sourceUrl: 'urn:kwak-motion-lab:authored-sound:' + sound.name,
    }
  })
  const licenseBytes = Buffer.from(
    'Kwak Motion Lab original synthesized impact effects.\nThese newly authored sound files are dedicated to the public domain under CC0 1.0.\nhttps://creativecommons.org/publicdomain/zero/1.0/\nOriginal remote audio was not copied. Deterministic synthesis parameters and SHA-256 are recorded in SELF_HOSTED_GSAP_SOUND_REPAIRS.json.\n',
  )
  assets.push({
    path: '/__reconstructed_audio__/LICENSE.txt',
    bytes: licenseBytes,
    sha256: hash(licenseBytes),
    byteLength: licenseBytes.length,
    kind: 'reconstruction-license',
    licenseCode: 'CC0-1.0',
    sourceUrl: 'urn:kwak-motion-lab:authored-sounds-license',
  })
  return {
    repair,
    assets,
    notice: repair.notice,
    provenance: {
      strategy: 'authored-impact-sounds-v1',
      sourceSignature,
      transformerSha256: hash(
        (await readFile(import.meta.filename, 'utf8')).replace(/\r\n/g, '\n'),
      ),
      repairSignature: hash(JSON.stringify(repair)),
      licenseCode: 'CC0-1.0',
      sounds: repair.sounds,
    },
  }
}
export function rewriteGsapReconstructionSounds(html, prepared, prefix) {
  if (!prepared) return html
  let result = html
  for (const sound of prepared.repair.sounds) {
    if (result.split(sound.sourceUrl).length - 1 !== sound.expectedCount)
      throw new Error('GSAP_SOUND_SOURCE_COUNT')
    result = result.split(sound.sourceUrl).join(prefix.replace(/\/$/, '') + sound.path)
  }
  return result
}
