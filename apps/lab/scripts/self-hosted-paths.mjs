import path from 'node:path'

export const appRoot = path.resolve(import.meta.dirname, '..')
export const repositoryRoot = path.resolve(appRoot, '../..')
export const fullCatalog = process.env.SELF_HOSTED_SCOPE === 'all'
export const evidenceRoot = path.join(repositoryRoot, 'docs/evidence')
export const rawDirectory = path.join(appRoot, '.wrangler/self-hosted-raw-pilot')
export const stageDirectory = path.join(
  appRoot,
  fullCatalog ? '.wrangler/internal-preview-catalog' : '.wrangler/internal-preview',
)
export const manifestPath = path.join(
  evidenceRoot,
  fullCatalog ? 'SELF_HOSTED_CATALOG_ACQUISITION.json' : 'SELF_HOSTED_RAW_PILOT_2026-11-18.json',
)
export const runtimeReportPath = path.join(
  evidenceRoot,
  fullCatalog ? 'SELF_HOSTED_CATALOG_RUNTIME.json' : 'SELF_HOSTED_RAW_RESULT_2026-11-18.json',
)
export const releaseReportPath = path.join(
  evidenceRoot,
  fullCatalog ? 'SELF_HOSTED_CATALOG_RELEASE.json' : 'SELF_HOSTED_RELEASE_2026-11-18.json',
)
