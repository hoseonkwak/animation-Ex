import fs from 'node:fs/promises'
import path from 'node:path'
import { prepareOfflineControlsV65 } from './offline-controls-v65.mjs'
import { atomicJson } from './atomic-json.mjs'
const root = path.resolve('apps/lab'),
  stage = path.join(root, '.wrangler/root-ten-v22-stage')
const plan = JSON.parse(
  await fs.readFile('docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1022_PLAN.json', 'utf8'),
)
const catalog = await prepareOfflineControlsV65({ root, stage, plans: plan.items })
await atomicJson(path.join(stage, 'catalog.json'), catalog)
