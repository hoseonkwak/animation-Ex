import process from 'node:process'
import console from 'node:console'
import { URL } from 'node:url'
import { sendSignedJson } from '../ingestion/client.ts'
import qualityPolicy from '../server/reviewedQualityHold.json' with { type: 'json' }

const production = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
const api = new URL(process.env.INGESTION_API_URL ?? production)
if (api.origin !== production) throw Error('REVIEWED_DISPOSITION_PRODUCTION_ONLY')
if (
  process.env.GITHUB_REPOSITORY !== 'hoseonkwak/animation-Ex' ||
  process.env.GITHUB_REF !== 'refs/heads/master'
)
  throw Error('REVIEWED_DISPOSITION_MASTER_CI_ONLY')
const result = await sendSignedJson(
  production,
  '/api/v1/ingestion/self-hosting/approved-disposition',
  { policyId: 'D087-empty-template-v1' },
  { keyId: process.env.INGESTION_KEY_ID, secret: process.env.INGESTION_HMAC_SECRET },
)
console.log(JSON.stringify(result))
for (const item of qualityPolicy.items) {
  const held = await sendSignedJson(
    production,
    '/api/v1/ingestion/self-hosting/approved-disposition',
    { policyId: qualityPolicy.policyId, slug: item.slug },
    { keyId: process.env.INGESTION_KEY_ID, secret: process.env.INGESTION_HMAC_SECRET },
  )
  console.log(JSON.stringify(held))
}
// These reconstructed examples already have source-bound reviewed titles.
// Use the normal deployed-source metadata verifier; never write arbitrary titles.
for (const slug of ['pen-01m9csr7dj1bkas7km9zde550r', 'pen-01m9csr7yrt7wzffysywth9gzc']) {
  console.log(
    JSON.stringify(
      await sendSignedJson(
        production,
        '/api/v1/ingestion/code-metadata',
        { slug },
        { keyId: process.env.INGESTION_KEY_ID, secret: process.env.INGESTION_HMAC_SECRET },
      ),
    ),
  )
}
