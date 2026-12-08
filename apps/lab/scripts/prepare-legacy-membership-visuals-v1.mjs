/* global console */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..')
const plan = JSON.parse(
  await readFile(
    path.join(repo, 'docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_PLAN.json'),
    'utf8',
  ),
)
const stage = path.join(root, '.wrangler/legacy-membership-visuals-v1-stage')
await mkdir(stage, { recursive: true })
const catalog = await prepareLocalExistingVisualsV3({ root, stage, plans: plan.items })
await writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(Object.entries(catalog).map(([slug, c]) => [slug, c.version]))
