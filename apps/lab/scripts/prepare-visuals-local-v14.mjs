/* global console */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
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
  stage = path.join(root, '.wrangler/local-visuals-v14-stage')
await mkdir(stage, { recursive: true })
const cat = await prepareExistingVisualVariableFontV14({ root, stage, plans: plan.items })
await writeFile(path.join(stage, 'catalog.json'), JSON.stringify(cat, null, 2) + '\n')
console.log(Object.entries(cat).map(([s, c]) => [s, c.version]))
