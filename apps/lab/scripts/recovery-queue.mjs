import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import console from 'node:console'
import assert from 'node:assert/strict'
import hold from '../server/reviewedQualityHold.json' with { type: 'json' }
import rebuilt from '../server/rebuiltPreviewCatalog.json' with { type: 'json' }
import { examples } from './rebuild-recovery.mjs'

const root = path.resolve(import.meta.dirname, '..')
const sql = `SELECT e.slug,e.title,e.status entry_status,e.runtime_verified,c.status candidate_status,c.version,
s.canonical_url,s.creator_name,s.license_code,
(SELECT discovered_url FROM source_discoveries WHERE source_id=s.id ORDER BY discovered_url LIMIT 1) article,
json_extract(c.metadata_json,'$.qualityReview.policyId') quality_policy,
json_extract(c.metadata_json,'$.selfHosting.candidateVersion') cv,
json_extract(c.metadata_json,'$.selfHosting.state') hosting_state,
json_extract(c.metadata_json,'$.selfHosting.failureCode') hosting_failure
FROM animation_entries e JOIN candidates c ON c.id=e.candidate_id AND c.source_id=e.source_id
JOIN sources s ON s.id=e.source_id JOIN codepen_refs p ON p.animation_entry_id=e.id AND p.active=1 AND p.canonical_url=s.canonical_url
WHERE e.status='draft' AND e.runtime_verified=0 AND s.type='codepen' AND s.license_code='MIT'
AND json_extract(c.metadata_json,'$.selfHosting.required')=1
AND json_extract(c.metadata_json,'$.selfHosting.slug')=e.slug
AND json_extract(c.metadata_json,'$.selfHosting.entryId')=e.id
AND json_extract(c.metadata_json,'$.selfHosting.canonicalUrl')=s.canonical_url
AND json_extract(c.metadata_json,'$.selfHosting.state')='blocked'
AND NOT EXISTS(SELECT 1 FROM example_reports er WHERE er.entry_id=e.id AND er.status='open')
ORDER BY c.updated_at, e.slug`
const [result] = JSON.parse(
  execFileSync(
    process.execPath,
    [
      path.resolve(root, '../../node_modules/wrangler/bin/wrangler.js'),
      'd1',
      'execute',
      'kwak-motion-lab-production',
      '--env',
      'production',
      '--remote',
      '--command',
      sql,
      '--json',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
  ),
)
assert(result.success && result.meta.rows_written === 0)
const rows = result.results.filter(
  (r) =>
    (r.candidate_status === 'analyzing' && !r.quality_policy && r.cv === r.version) ||
    (r.candidate_status === 'approved' &&
      r.cv === r.version - 1 &&
      r.quality_policy === hold.policyId &&
      hold.items.some(
        (a) =>
          a.slug === r.slug && a.canonicalUrl === r.canonical_url && a.previousTitle === r.title,
      )),
)
const unprocessed = rows.filter(
  (x) => !Object.hasOwn(rebuilt, x.slug) && !examples.some((e) => e.slug === x.slug),
)
const dir = path.join(root, '.wrangler')
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(
  path.join(dir, 'recovery-queue.json'),
  JSON.stringify(
    { checkedAt: new Date().toISOString(), rows, unprocessed: unprocessed.map((x) => x.slug) },
    null,
    2,
  ),
)
console.log({
  blocked: result.results.length,
  eligible: rows.length,
  unprocessed: unprocessed.length,
})
