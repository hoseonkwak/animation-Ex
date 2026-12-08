/* global console */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { prepareAuthoredReconstructions } from './prepare-authored-reconstructions.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  repo = path.resolve(root, '../..'),
  plans = JSON.parse(
    await readFile(
      path.join(repo, 'docs/evidence/SELF_HOSTED_VISUAL_DONUTS_AUTHORED_V1_PLAN.json'),
      'utf8',
    ),
  ).items,
  stage = path.join(root, '.wrangler/visual-donuts-authored-v1-stage')
await mkdir(stage, { recursive: true })
const catalog = await prepareAuthoredReconstructions({ root, stage, plans })
await writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(Object.entries(catalog).map(([s, c]) => [s, c.version]))
