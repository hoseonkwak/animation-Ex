import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { appRoot, evidenceRoot } from './self-hosted-paths.mjs'

const base = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
const inventoryFile = path.join(appRoot, '.wrangler/self-hosted-expansion/inventory.json')
async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`PUBLIC_API_HTTP_${response.status}: ${url}`)
  return (await response.json()).data
}
async function save(file, data) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(data, null, 2) + '\n')
}

async function inventory() {
  const discovery = await readJson(base + '/api/v1/discovery')
  const entries = []
  const cursors = new Set()
  let cursor
  do {
    const url = new URL(base + '/api/v1/examples')
    url.searchParams.set('limit', '24')
    if (cursor) url.searchParams.set('cursor', cursor)
    const data = await readJson(url)
    entries.push(...data.items)
    cursor = data.nextCursor
    if (cursor && cursors.has(cursor)) throw new Error('REPEATED_CATALOG_CURSOR')
    cursors.add(cursor)
  } while (cursor)
  if (
    entries.length !== discovery.totalCount ||
    new Set(entries.map((x) => x.slug)).size !== entries.length
  )
    throw new Error('CATALOG_CHANGED_DURING_INVENTORY')
  const prior = JSON.parse(
    await readFile(path.join(evidenceRoot, 'SELF_HOSTED_RAW_PILOT_2026-11-18.json'), 'utf8'),
  )
  const items = []
  for (const entry of entries) {
    const old = prior.items.find((x) => x.slug === entry.slug)
    const pen = new URL(entry.preview.embedUrl).pathname.split('/').at(-1)
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(pen)
    const source =
      old?.source ??
      (uuid ? (await readJson(base + '/api/v1/examples/' + entry.slug)).source : null)
    items.push({
      ...entry,
      source,
      rawOrigin: uuid ? `https://${pen}.codepenusercontent.com` : null,
      // The documented legacy extension redirect runs through codepen.io, whose
      // earlier 403 challenge is recorded in SELF_HOSTED_PILOT.md. Do not retry it
      // en masse or invent UUIDs from unrelated IDs.
      resolutionFailure: uuid ? null : 'LEGACY_REDIRECT_HOST_ACCESS_BLOCKED',
    })
  }
  await save(inventoryFile, {
    checkedAt: new Date().toISOString(),
    complete: true,
    expectedTotal: discovery.totalCount,
    items,
  })
  await save(path.join(evidenceRoot, 'SELF_HOSTED_CATALOG_INVENTORY.json'), {
    checkedAt: new Date().toISOString(),
    complete: true,
    total: items.length,
    alreadyInternal: items.filter((x) => x.preview.kind === 'internal').length,
    rawOriginKnown: items.filter((x) => x.rawOrigin).length,
    legacyUnresolved: items.filter((x) => !x.rawOrigin).length,
    legacyBlockEvidence: 'docs/SELF_HOSTED_PILOT.md#최초-방식의-결과-이력',
    items: items.map((x) => ({
      slug: x.slug,
      title: x.title,
      embedUrl: x.preview.embedUrl,
      rawOrigin: x.rawOrigin,
      resolutionFailure: x.resolutionFailure,
    })),
  })
  console.log(
    `전체 ${items.length}; Raw 주소 확인 ${items.filter((x) => x.rawOrigin).length}; 구형 주소 미해결 ${items.filter((x) => !x.rawOrigin).length}`,
  )
}

const scripts = {
  acquire: ['raw-pilot.mjs', 'acquire'],
  runtime: ['raw-pilot.mjs', 'verify'],
  stage: ['prepare-internal-preview.mjs'],
  serve: ['prepare-internal-preview.mjs', 'serve'],
  verify: ['verify-internal-preview.mjs'],
  repeat: ['repeat-internal-preview.mjs'],
  publish: ['prepare-internal-preview.mjs', 'publish'],
  'adopt-authored': ['adopt-authored-proofs.mjs'],
  'acquire-legacy': ['acquire-legacy-previews.mjs'],
  dependencies: ['prepare-legacy-dependencies.mjs'],
  audit: ['audit-self-hosted-acquisition.mjs'],
  'import-editor': ['import-public-editor.mjs'],
  summarize: ['summarize-self-hosted-catalog.mjs'],
  'discover-resources': ['discover-preview-resources.mjs'],
}
const reconstruct = process.argv[2]?.startsWith('reconstruct:')
const command = reconstruct ? process.argv[2].slice('reconstruct:'.length) : process.argv[2]
if (
  reconstruct &&
  !['stage', 'serve', 'verify', 'repeat', 'publish', 'summarize', 'adopt-authored'].includes(
    command,
  )
)
  throw new Error('UNSUPPORTED_RECONSTRUCTION_COMMAND')
if (reconstruct && command === 'summarize')
  scripts.summarize = ['summarize-reconstructed-preview.mjs']
if (command === 'inventory') await inventory()
else if (scripts[command]) {
  const [script, ...args] = scripts[command]
  const result = spawnSync(process.execPath, [path.join(appRoot, 'scripts', script), ...args], {
    stdio: 'inherit',
    env: {
      ...process.env,
      SELF_HOSTED_SCOPE: 'all',
      ...(reconstruct ? { SELF_HOSTED_RECONSTRUCT: '1' } : {}),
    },
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} else
  throw new Error(
    '사용법: self-hosted-catalog.mjs inventory | acquire | acquire-legacy | dependencies | audit | import-editor | runtime | stage | serve | verify | repeat | summarize | publish',
  )
