import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { prepareLegacy74FixedFontStatic } from './prepare-legacy74-fixed-font-static.mjs'
import {
  validateAdaptedStaticSnapshot,
  assertAdaptedStaticProof,
} from './adapted-static-validation.mjs'
import {
  prepareAdaptedStaticPublicProof,
  auditAdaptedStaticPublicProof,
} from './adapted-static-public-proof.mjs'
import { atomicJson } from './atomic-json.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const repo = path.resolve(import.meta.dirname, '../../..')
const app = path.join(repo, 'apps/lab')
const stage = path.join(app, '.wrangler/conversion-74-2026-12-10/controls/fixed-font-static-stage')
const evidenceRoot = path.join(repo, 'docs/evidence')
const reportPath = path.join(evidenceRoot, 'SELF_HOSTED_ADAPTED_STATIC_RELEASE.json')
const defaultProofRoot = path.join(
  app,
  '.wrangler/conversion-74-2026-12-10/visuals/adapted-static/final',
)
const expectedSlugs = new Set(['pen-01m9csqxknpbxktf9hxhrn443e', 'pen-01m9csqvrcm6g8wsw3v808gsmm'])

async function immutableFile(file, bytes) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  try {
    await fs.writeFile(file, bytes, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    if (sha(await fs.readFile(file)) !== sha(bytes))
      throw Error('IMMUTABLE_STATIC_FILE_CONFLICT:' + file, { cause: error })
  }
}
async function artifacts() {
  const prepared = await prepareLegacy74FixedFontStatic({ root: app, stage })
  if (
    prepared.artifacts.length !== 2 ||
    prepared.artifacts.some((item) => !expectedSlugs.has(item.slug))
  )
    throw Error('EXACT_STATIC_PROFILES_REQUIRED')
  return prepared.artifacts
}
function publicProofPath(artifact) {
  return `docs/evidence/adapted-static/${artifact.slug}/${artifact.version}.json`
}
function privateProofPath(artifact) {
  return path.join(defaultProofRoot, artifact.slug, 'adapted-static-proof.json')
}
async function privateProof(artifact) {
  const proofPath = privateProofPath(artifact),
    bytes = await fs.readFile(proofPath),
    proof = JSON.parse(bytes)
  await assertAdaptedStaticProof(artifact, proof, { captureRoot: path.dirname(proofPath) })
  return { proofPath, proof, sha256: sha(bytes) }
}

export async function stageAdaptedStaticRelease() {
  const items = await artifacts()
  await atomicJson(path.join(stage, 'artifacts.json'), items)
  return items.map(({ slug, version, artifactSha256 }) => ({ slug, version, artifactSha256 }))
}
export async function validateAdaptedStaticRelease() {
  const items = await artifacts(),
    results = []
  for (const artifact of items) {
    const result = await validateAdaptedStaticSnapshot(artifact, {
      outputDirectory: path.join(defaultProofRoot, artifact.slug),
    })
    results.push({ slug: artifact.slug, ...result })
    await atomicJson(path.join(stage, 'VALIDATION.json'), {
      complete: results.length === 2 && results.every((row) => row.status === 'passed'),
      items: results,
    })
    if (result.status !== 'passed') throw Error('ADAPTED_STATIC_VALIDATION_HELD:' + artifact.slug)
  }
  return results
}
export async function prepareAdaptedStaticRelease() {
  const items = []
  for (const artifact of await artifacts()) {
    const original = await privateProof(artifact),
      projection = await prepareAdaptedStaticPublicProof(artifact, {
        proofPath: original.proofPath,
        captureRoot: path.dirname(original.proofPath),
      })
    await auditAdaptedStaticPublicProof(artifact, projection.proof, {
      preparedProofSha256: original.sha256,
    })
    const relative = publicProofPath(artifact)
    const publicBytes = Buffer.from(
      await format(JSON.stringify(projection.proof), {
        ...(await resolveConfig(path.join(repo, relative))),
        parser: 'json',
        endOfLine: 'lf',
      }),
    )
    await immutableFile(path.join(repo, relative), publicBytes)
    const baseline = original.proof.rows
      .find((row) => row.viewport.width === 1280 && row.restart === 1)
      .captures.find((capture) => capture.name === 'baseline')
    items.push({
      slug: artifact.slug,
      version: artifact.version,
      canonicalUrl: artifact.canonicalUrl,
      sourceSignature: artifact.sourceSignature,
      artifactSha256: artifact.artifactSha256,
      decision: 'D-088',
      kind: 'adapted-original',
      displayKind: 'static',
      sourceCodeCopied: true,
      originalComparison: 'not-verified',
      validationScope: 'static-render-and-responsive-roundtrip-only',
      staticRenderPassed: true,
      publicProofPath: relative,
      publicProofSha256: sha(publicBytes),
      preparedProofSha256: original.sha256,
      validatorSourceSha256: original.proof.validatorSourceSha256,
      sourceManifestSha256: artifact.files.find((file) => file.path === '/SOURCE_MANIFEST.json')
        .sha256,
      files: artifact.files,
      thumbnail: {
        path: `/self-hosted-thumbnails/${artifact.slug}-${artifact.version}.png`,
        sha256: baseline.sha256,
        bytes: baseline.bytes,
        width: baseline.width,
        height: baseline.height,
      },
    })
  }
  const report = {
    schemaVersion: 1,
    decision: 'D-088',
    validationKind: 'adapted-original-static-v1',
    complete: items.length === 2,
    originalComparison: 'not-verified',
    motionValidationPerformed: false,
    pngBytesRecheckedByCI: false,
    items,
  }
  await atomicJson(reportPath, report)
  return report
}

export async function publishAdaptedStaticRelease({ dryRun = false } = {}) {
  const release = JSON.parse(await fs.readFile(reportPath, 'utf8'))
  if (
    !release.complete ||
    release.decision !== 'D-088' ||
    release.items?.length !== 2 ||
    release.motionValidationPerformed !== false
  )
    throw Error('INCOMPLETE_STATIC_RELEASE')
  const prepared = await artifacts(),
    catalogPath = path.join(app, 'server/reconstructedPreviewCatalog.json'),
    catalog = JSON.parse(await fs.readFile(catalogPath, 'utf8')),
    before = JSON.parse(JSON.stringify(catalog)),
    pending = []
  // Validate both immutable inventories and every actual private PNG before any public write.
  for (const artifact of prepared) {
    const row = release.items.find((item) => item.slug === artifact.slug)
    if (
      !row ||
      row.version !== artifact.version ||
      row.sourceSignature !== artifact.sourceSignature ||
      row.artifactSha256 !== artifact.artifactSha256 ||
      JSON.stringify(row.files) !== JSON.stringify(artifact.files) ||
      row.displayKind !== 'static' ||
      row.staticRenderPassed !== true ||
      row.decision !== 'D-088' ||
      row.kind !== 'adapted-original' ||
      row.sourceCodeCopied !== true ||
      row.originalComparison !== 'not-verified' ||
      row.thumbnail?.path !== `/self-hosted-thumbnails/${artifact.slug}-${artifact.version}.png` ||
      Object.hasOwn(row, 'activityObserved')
    )
      throw Error('STATIC_RELEASE_IDENTITY_CHANGED')
    const original = await privateProof(artifact)
    if (original.sha256 !== row.preparedProofSha256) throw Error('PREPARED_STATIC_PROOF_CHANGED')
    const publicBytes = await fs.readFile(path.join(repo, publicProofPath(artifact)))
    if (
      row.publicProofPath !== publicProofPath(artifact) ||
      sha(publicBytes) !== row.publicProofSha256
    )
      throw Error('PUBLIC_STATIC_PROOF_CHANGED')
    await auditAdaptedStaticPublicProof(artifact, JSON.parse(publicBytes), {
      preparedProofSha256: row.preparedProofSha256,
    })
    if (
      catalog[artifact.slug] &&
      JSON.stringify(catalog[artifact.slug]) !== JSON.stringify(publicRecord(artifact))
    )
      throw Error('STATIC_CATALOG_ENTRY_CONFLICT')
    const files = []
    for (const file of artifact.files) {
      const bytes = await fs.readFile(path.join(artifact.directory, file.path))
      if (bytes.length !== file.bytes || sha(bytes) !== file.sha256)
        throw Error('STATIC_RUNTIME_BYTES_CHANGED')
      files.push({ path: file.path, bytes })
    }
    const capture = original.proof.rows
        .find((item) => item.viewport.width === 1280 && item.restart === 1)
        .captures.find((item) => item.name === 'baseline'),
      thumbnail = await fs.readFile(capture.path)
    if (sha(thumbnail) !== row.thumbnail.sha256 || thumbnail.length !== row.thumbnail.bytes)
      throw Error('STATIC_THUMBNAIL_CHANGED')
    pending.push({ artifact, row, files, thumbnail })
  }
  if (dryRun)
    return {
      complete: true,
      checked: pending.length,
      catalogCount: Object.keys(catalog).length,
      publicWrites: 0,
    }
  for (const { artifact, row, files, thumbnail } of pending) {
    for (const file of files)
      await immutableFile(
        path.join(app, 'public/runtime', artifact.slug, artifact.version, file.path),
        file.bytes,
      )
    await immutableFile(path.join(app, 'public', row.thumbnail.path), thumbnail)
    catalog[artifact.slug] = publicRecord(artifact)
  }
  for (const [slug, record] of Object.entries(before))
    if (!expectedSlugs.has(slug) && JSON.stringify(catalog[slug]) !== JSON.stringify(record))
      throw Error('EXISTING_CATALOG_CHANGED')
  await atomicJson(catalogPath, catalog)
  return {
    published: pending.length,
    catalogCount: Object.keys(catalog).length,
    scope:
      'D088 static rendering only; original comparison unverified; main motion release unchanged',
  }
}
function publicRecord(artifact) {
  return {
    version: artifact.version,
    entryDocument: artifact.entryDocument,
    displayKind: 'static',
    reconstruction: {
      kind: 'adapted-original',
      referenceStatus: 'not-verified',
      originalComparison: 'not-verified',
      displayKind: 'static',
      sourceCodeCopied: true,
      label: artifact.reconstruction.label,
      notice: artifact.reconstruction.notice,
    },
    canonicalUrl: artifact.canonicalUrl,
    origins: [],
    files: artifact.files.map((file) => file.path),
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const commands = {
    stage: stageAdaptedStaticRelease,
    validate: validateAdaptedStaticRelease,
    release: prepareAdaptedStaticRelease,
    check: () => publishAdaptedStaticRelease({ dryRun: true }),
    publish: publishAdaptedStaticRelease,
  }
  const action = commands[process.argv[2]]
  if (!action) throw Error('STATIC_COMMAND_REQUIRED: stage|validate|release|publish')
  log(JSON.stringify(await action()))
}
