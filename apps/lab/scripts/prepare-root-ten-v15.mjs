import fs from 'node:fs/promises'
import path from 'node:path'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
import { atomicJson } from './atomic-json.mjs'
const root = path.resolve('apps/lab'),
  stage = path.join(root, '.wrangler/root-ten-v15-stage')
const plan = JSON.parse(
  await fs.readFile('docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1015_PLAN.json', 'utf8'),
)
const catalog = await prepareLocalExistingVisualsV3({ root, stage, plans: plan.items })
await atomicJson(path.join(stage, 'catalog.json'), catalog)
