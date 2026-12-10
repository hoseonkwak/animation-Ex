import { mkdir, writeFile } from 'node:fs/promises'
import { sendSignedJson } from '../ingestion/client.ts'

const apply = process.argv.includes('--apply')
const limitIndex = process.argv.indexOf('--limit')
const limit = Number(limitIndex === -1 ? 3500 : process.argv[limitIndex + 1])
if (!Number.isSafeInteger(limit) || limit < 1 || limit > 5000) throw Error('INVALID_LIMIT')
const api = process.env.INGESTION_API_URL?.replace(/\/$/, '')
if (api !== 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev')
  throw Error('PRODUCTION_API_REQUIRED')
const credentials = {
  keyId: process.env.INGESTION_KEY_ID,
  secret: process.env.INGESTION_HMAC_SECRET,
}
if (!credentials.keyId || !credentials.secret) throw Error('INGESTION_CREDENTIALS_REQUIRED')
const post = async (suffix, data) =>
  (await sendSignedJson(api, '/api/v1/ingestion/code-metadata' + suffix, data, credentials)).data
const report = {
  scope:
    'Code-structure inference for published internal examples; publication and runtime verification are unchanged',
  startedAt: new Date().toISOString(),
  mode: apply ? 'apply' : 'dry-run',
  inspected: 0,
  changed: 0,
  titlesChanged: 0,
  unresolved: 0,
  withoutInternalCode: 0,
  failed: 0,
  sections: {},
  failures: [],
  nextCursor: null,
}
let after
try {
  do {
    const page = await post('/queue', after ? { after } : {})
    report.withoutInternalCode += page.withoutInternalCode
    let offset = 0
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (offset < page.items.length && !report.stopped && report.inspected < limit) {
          const item = page.items[offset++]
          if (report.inspected >= limit) break
          report.inspected++
          if (!apply) continue
          try {
            const result = await post('', { slug: item.slug })
            report.changed += Number(result.changed)
            report.titlesChanged += Number(result.titleChanged === true)
            report.unresolved += Number(Boolean(result.unresolvedReason))
            if (result.section)
              report.sections[result.section] = (report.sections[result.section] ?? 0) + 1
          } catch (error) {
            report.failed++
            report.failures.push({
              slug: item.slug,
              code: /^[A-Z][A-Z0-9_]+$/.test(error.code ?? '')
                ? error.code
                : 'CODE_METADATA_REQUEST_FAILED',
            })
            if ([401, 403, 429].includes(error.status)) {
              report.stopped = true
              break
            }
          }
        }
      }),
    )
    after = page.nextCursor
    report.nextCursor = after
    if (after && after === report.previousCursor) throw Error('REPEATED_CODE_METADATA_CURSOR')
    report.previousCursor = after
  } while (after && !report.stopped && report.inspected < limit)
} catch (error) {
  report.failed++
  report.failures.push({
    code: /^[A-Z][A-Z0-9_]+$/.test(error.code ?? error.message ?? '')
      ? (error.code ?? error.message)
      : 'CODE_METADATA_QUEUE_FAILED',
  })
}
report.finishedAt = new Date().toISOString()
report.complete = !report.failed && !report.stopped && !after && report.inspected < limit
await mkdir('.wrangler/code-metadata', { recursive: true })
await writeFile('.wrangler/code-metadata/report.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
if (report.failed) process.exitCode = 1
