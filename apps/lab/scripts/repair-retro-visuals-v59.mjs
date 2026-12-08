import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
export async function prepareRetroVisualsV59(options) {
  const result = await prepareLocalExistingVisualsV3(options)
  for (const plan of options.plans) {
    const a = plan.authoredRetroAudio,
      c = result[plan.slug]
    if (
      !a ||
      a.licenseCode !== 'CC0-1.0' ||
      a.sourceRecordingCopied !== false ||
      a.author !== 'Kwak Motion Lab' ||
      a.outputPath !== '/__authored_audio__/retro-loop.wav'
    )
      throw Error('INVALID_AUTHORED_RETRO_AUDIO')
    const target = path.join(options.stage, 'runtime', plan.slug, c.version),
      files = [
        { source: a.file, sha256: a.sha256, path: a.outputPath },
        { source: a.licenseFile, sha256: a.licenseSha256, path: '/__authored_audio__/LICENSE.txt' },
        { source: a.sourceFile, sha256: a.sourceSha256, path: '/__authored_audio__/SOURCE.json' },
      ]
    for (const f of files) {
      if (
        !f.source.startsWith('content/reconstruction-dependencies/authored-retro-audio-v59/') ||
        f.source.includes('..')
      )
        throw Error('INVALID_AUTHORED_AUDIO_PATH')
      const bytes = await readFile(path.join(options.root, f.source))
      if (sha(bytes) !== f.sha256) throw Error('AUTHORED_AUDIO_HASH')
      if (
        f.path.endsWith('.wav') &&
        (bytes.toString('ascii', 0, 4) !== 'RIFF' ||
          bytes.toString('ascii', 8, 12) !== 'WAVE' ||
          bytes.readUInt32LE(24) !== 22050 ||
          bytes.readUInt16LE(20) !== 1 ||
          bytes.readUInt16LE(32) !== 2 ||
          bytes.readUInt32LE(4) !== bytes.length - 8 ||
          bytes.readUInt32LE(40) !== 22050 * 8 * 2 ||
          bytes.readUInt16LE(22) !== 1 ||
          bytes.readUInt16LE(34) !== 16)
      )
        throw Error('INVALID_AUTHORED_WAV')
      await mkdir(path.dirname(path.join(target, f.path)), { recursive: true })
      await writeFile(path.join(target, f.path), bytes)
      c.hashes.push({ path: f.path, sha256: sha(bytes), bytes: bytes.length })
    }
    const metadataFile = path.join(target, 'RECONSTRUCTION.json'),
      metadata = JSON.parse(await readFile(metadataFile, 'utf8'))
    if (
      metadata.decision !== 'D-080' ||
      metadata.referenceStatus !== 'not-verified' ||
      metadata.sourceCanonicalUrl !== plan.sourceCanonicalUrl ||
      metadata.sourceSignature !== plan.sourceSignature
    )
      throw Error('RECONSTRUCTION_METADATA_CONTRACT_MISMATCH')
    metadata.authoredRetroAudio = a
    const bytes = Buffer.from(JSON.stringify(metadata, null, 2) + '\n')
    await writeFile(metadataFile, bytes)
    const meta = c.hashes.find((x) => x.path === '/RECONSTRUCTION.json')
    meta.sha256 = sha(bytes)
    meta.bytes = bytes.length
    c.files = c.hashes.map((x) => x.path)
    c.origins = []
  }
  return result
}
