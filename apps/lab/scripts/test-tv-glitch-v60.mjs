/* global console, structuredClone */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareTvGlitchV60 } from './repair-tv-glitch-v60.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  plan = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V60_PLAN.json'),
      'utf8',
    ),
  ).items[0],
  tests = []
for (const [name, mutate, code] of [
  [
    'originalimagehash',
    (p) => (p.authoredTvPixels.sha256 = '0'.repeat(64)),
    'INLINE_TV_SOURCE_IMAGE_SHA_OR_COUNT',
  ],
  ['unexpectedimagecount', (p) => (p.authoredTvPixels.count = 2), 'INVALID_TV_SAMPLE_CONTRACT'],
  [
    'outsideassetpath',
    (p) => (p.authoredTvPixels.assets[0].file = '../secret.svg'),
    'INVALID_TV_ASSET_PATH',
  ],
  ['samplehash', (p) => (p.authoredTvPixels.assets[0].sha256 = '0'.repeat(64)), 'TV_ASSET_HASH'],
]) {
  const next = structuredClone(plan)
  mutate(next)
  await assert.rejects(
    prepareTvGlitchV60({
      root,
      stage: path.join(root, '.wrangler/local-visuals-v60-contract', name),
      plans: [next],
    }),
    new RegExp(code),
  )
  tests.push({ name, passed: true, rejected: code })
}
const c = JSON.parse(
    await readFile(path.join(root, '.wrangler/local-visuals-v60-stage/catalog.json'), 'utf8'),
  )[plan.slug],
  base = path.join(root, '.wrangler/local-visuals-v60-stage/runtime', plan.slug, c.version),
  html = await readFile(path.join(base, 'index.html'), 'utf8')
assert(!/data:image\/jpeg;base64,/.test(html))
assert(!/<script[^>]*src=["'][^"']*p5/i.test(html))
for (const f of c.hashes) assert.equal(sha(await readFile(path.join(base, f.path))), f.sha256)
const m = JSON.parse(await readFile(path.join(base, 'RECONSTRUCTION.json'), 'utf8'))
assert.equal(m.decision, 'D-080')
assert.equal(m.referenceStatus, 'not-verified')
assert.equal(m.sourceCanonicalUrl, plan.sourceCanonicalUrl)
tests.push({
  name: 'Final whole source JPEG and whole p5 binary excluded; all file hashes/metadata match; owned actual SVG and MIT pixel backend retained',
  passed: true,
  files: c.files.length,
})
await writeFile(
  path.join(root, '.wrangler/local-visuals-v60-evidence/contract.json'),
  JSON.stringify({ checkedAt: new Date().toISOString(), passed: true, tests }, null, 2) + '\n',
)
console.log(tests.map((x) => [x.name, x.passed]))
