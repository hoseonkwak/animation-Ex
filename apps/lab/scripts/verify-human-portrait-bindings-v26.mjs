/* global console, process, structuredClone */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { assertHumanPortraitBindings } from './validate-authored-human-portraits-v26.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  numbers = [26, 27, 29],
  plans = await Promise.all(
    numbers.map(async (n) =>
      JSON.parse(
        await readFile(
          path.join(repo, `docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V${n}_PLAN.json`),
          'utf8',
        ),
      ),
    ),
  ),
  items = plans.flatMap((x) => x.items),
  facts = await assertHumanPortraitBindings({ root, items }),
  tests = []
for (const [name, edit, pattern] of [
  ['unknown-role', (p) => (p.existingVisualRepair.sampleImages[0].role = 'unknown'), /UNSUPPORTED/],
  [
    'missing-binding',
    (p) => (p.existingVisualRepair.localExecution.sampleAssetOverrides = []),
    /EXPLICIT/,
  ],
  [
    'wrong-license',
    (p) => (p.existingVisualRepair.localExecution.sampleAssetOverrides[0].licenseCode = 'unknown'),
    /UNAPPROVED/,
  ],
  [
    'unapproved-path',
    (p) => (p.existingVisualRepair.localExecution.sampleAssetOverrides[0].file = '../portrait.svg'),
    /UNAPPROVED/,
  ],
  [
    'wrong-sha',
    (p) => (p.existingVisualRepair.localExecution.sampleAssetOverrides[0].sha256 = '0'.repeat(64)),
    /SHA_MISMATCH/,
  ],
]) {
  const p = structuredClone(items[0])
  edit(p)
  await assert.rejects(assertHumanPortraitBindings({ root, items: [p] }), pattern)
  tests.push({ name, passed: true })
}
const packaged = []
for (const [i, n] of numbers.entries()) {
  const plan = plans[i],
    stage = path.join(root, `.wrangler/local-visuals-v${n}-stage`),
    catalog = JSON.parse(await readFile(path.join(stage, 'catalog.json'), 'utf8'))
  for (const item of plan.items) {
    const c = catalog[item.slug]
    for (const image of item.existingVisualRepair.sampleImages) {
      const binding = item.existingVisualRepair.localExecution.sampleAssetOverrides.find(
          (a) => a.sourceUrl === image.sourceUrl,
        ),
        file = '/__sample_visual_images__/' + sha(image.sourceUrl).slice(0, 20) + '.svg',
        bytes = await readFile(path.join(stage, 'runtime', item.slug, c.version, file))
      assert.equal(sha(bytes), binding.sha256)
      assert.equal(c.hashes.find((x) => x.path === file).sha256, binding.sha256)
      packaged.push({
        plan: n,
        slug: item.slug,
        version: c.version,
        path: file,
        sha256: sha(bytes),
        subject: 'human-portrait',
      })
    }
  }
}
const report = {
  checkedAt: new Date().toISOString(),
  passed: true,
  finalPlans: numbers,
  rolePolicy:
    'Only portrait supported by this explicit authored binding validator; any unknown or missing role/binding rejects before execution.',
  validatorSha256: sha(
    (
      await readFile(path.join(root, 'scripts/validate-authored-human-portraits-v26.mjs'), 'utf8')
    ).replaceAll('\r\n', '\n'),
  ),
  tests,
  facts,
  packaged,
  scope:
    'FinalV26/V27/V29 assets. EarlierV28 static proof was retained in its own frozen audit; V28 is not adopted because narrow panes additionally required cover/center sizing.',
}
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_VISUAL_HUMAN_PORTRAIT_BINDING_V26_STATIC.json'),
  JSON.stringify(report, null, 2) + '\n',
)
console.log('STATIC', tests.length, facts.length, packaged.length, report.validatorSha256)
if (tests.some((x) => !x.passed)) process.exitCode = 1
