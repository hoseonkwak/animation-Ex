/* global console */
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
import { atomicJson } from './atomic-json.mjs'
const root = path.resolve(import.meta.dirname, '..'),
  stage = path.join(root, '.wrangler/root-ten-v1-stage')
const doc = JSON.parse(
  await readFile(
    path.join(root, '../../docs/evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1001_PLAN.json'),
    'utf8',
  ),
)
await mkdir(stage, { recursive: true })
const catalog = await prepareLocalExistingVisualsV3({ root, stage, plans: doc.items })
await atomicJson(path.join(stage, 'catalog.json'), catalog)
console.log(
  Object.entries(catalog).map(([slug, item]) => ({
    slug,
    version: item.version,
    files: item.files.length,
  })),
)
