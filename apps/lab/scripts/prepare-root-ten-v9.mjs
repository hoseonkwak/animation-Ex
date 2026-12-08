import fs from 'node:fs/promises'
import path from 'node:path'
import { prepareAdditionalGsapVisuals } from './additional-gsap-visuals-v1.mjs'
import { atomicJson } from './atomic-json.mjs'
const root = path.resolve('apps/lab'),
  stage = path.join(root, '.wrangler/root-ten-v9-stage')
const plan = JSON.parse(
  await fs.readFile('docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1009_PLAN.json', 'utf8'),
)
const catalog = await prepareAdditionalGsapVisuals({ root, stage, plans: plan.items })
await atomicJson(path.join(stage, 'catalog.json'), catalog)
