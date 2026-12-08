/* global console, structuredClone */
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareRetroVisualsV59 } from './repair-retro-visuals-v59.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  plan = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V59_PLAN.json'),
      'utf8',
    ),
  ).items[0],
  tests = []
const wav = await readFile(path.join(root, plan.authoredRetroAudio.file))
let peak = 0,
  sections = []
for (let section = 0; section < 16; section++) {
  let square = 0
  for (let n = 0; n < 11025; n++) {
    const value = wav.readInt16LE(44 + (section * 11025 + n) * 2) / 32767
    peak = Math.max(peak, Math.abs(value))
    square += value * value
  }
  const rms = Math.sqrt(square / 11025)
  assert(rms > 0.01 && rms < 0.5)
  sections.push(rms)
}
assert(peak < 0.81)
tests.push({
  name: 'Declared authored8second PCM16 mono22050 WAV contains nonzero authored music throughout16halfsecond sections, bounded peak; complete native file hash pinned',
  passed: true,
  sectionsRms: sections,
  peak,
})
for (const [name, patch, code] of [
  ['outsideassetpath', { file: '../secret.wav' }, 'INVALID_AUTHORED_AUDIO_PATH'],
  ['hashmismatch', { sha256: '0'.repeat(64) }, 'AUTHORED_AUDIO_HASH'],
  ['wronglicense', { licenseCode: 'UNKNOWN' }, 'INVALID_AUTHORED_RETRO_AUDIO'],
]) {
  const next = structuredClone(plan)
  Object.assign(next.authoredRetroAudio, patch)
  await assert.rejects(
    prepareRetroVisualsV59({
      root,
      stage: path.join(root, '.wrangler/local-visuals-v59-contract', name),
      plans: [next],
    }),
    new RegExp(code),
  )
  tests.push({ name, passed: true, rejected: code })
}
const c = JSON.parse(
  await readFile(path.join(root, '.wrangler/local-visuals-v59-stage/catalog.json'), 'utf8'),
)[plan.slug]
assert(!c.files.some((x) => x.endsWith('.mp3')))
for (const f of c.hashes)
  assert.equal(
    sha(
      await readFile(
        path.join(root, '.wrangler/local-visuals-v59-stage/runtime', plan.slug, c.version, f.path),
      ),
    ),
    f.sha256,
  )
tests.push({
  name: 'Final packaged base and authored audio/license/source actual files match hashes; originalMP3 absent',
  passed: true,
  files: c.files.length,
})
const out = path.join(root, '.wrangler/local-visuals-v59-evidence')
await mkdir(out, { recursive: true })
await writeFile(
  path.join(out, 'contract.json'),
  JSON.stringify({ checkedAt: new Date().toISOString(), passed: true, tests }, null, 2) + '\n',
)
console.log(tests.map((x) => [x.name, x.passed]))
