/* global console, structuredClone */
import assert from 'node:assert/strict'
import { readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { prepareExistingVisualVariableFontV14 } from './repair-visual-variable-font-v14.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  plan = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_PLAN.json'),
      'utf8',
    ),
  ),
  items = []
for (const [name, patch, code] of [
  [
    'wrong-transformer',
    (p) => (p.variableFontRepair.transformerSha256 = '0'.repeat(64)),
    'VARIABLE_FONT_TRANSFORMER',
  ],
  [
    'path-traversal',
    (p) =>
      (p.variableFontRepair.binding.fontFile =
        'content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14/../../private.woff2'),
    'VARIABLE_FONT_BINDING',
  ],
  [
    'unapproved-font-file',
    (p) =>
      (p.variableFontRepair.binding.fontFile =
        'content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14/other.woff2'),
    'VARIABLE_FONT_BINDING',
  ],
  [
    'unapproved-license',
    (p) => (p.variableFontRepair.binding.licenseCode = 'MIT'),
    'VARIABLE_FONT_BINDING',
  ],
  [
    'font-hash-mismatch',
    (p) => (p.variableFontRepair.binding.sha256 = '0'.repeat(64)),
    'VARIABLE_FONT_IDENTITY',
  ],
  [
    'license-hash-mismatch',
    (p) => (p.variableFontRepair.binding.licenseSha256 = '0'.repeat(64)),
    'VARIABLE_FONT_IDENTITY',
  ],
  [
    'license-path-traversal',
    (p) =>
      (p.variableFontRepair.binding.licenseFile =
        'content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14/../../private.txt'),
    'VARIABLE_FONT_BINDING',
  ],
]) {
  const p = structuredClone(plan.items[0])
  patch(p)
  const stage = path.join(root, '.wrangler/font-v14-invalid-never-created', name)
  await assert.rejects(
    prepareExistingVisualVariableFontV14({ root, stage, plans: [p] }),
    (e) => e.message === code,
  )
  await assert.rejects(access(stage), (e) => e.code === 'ENOENT')
  items.push({ name, expectedCode: code, passed: true, stageWritten: false })
}
await writeFile(
  path.join(repo, 'docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V14_STATIC.json'),
  JSON.stringify(
    { checkedAt: new Date().toISOString(), complete: true, passed: true, items },
    null,
    2,
  ) + '\n',
)
console.log(items.length + ' negative supply-chain checks passed before packaging')
