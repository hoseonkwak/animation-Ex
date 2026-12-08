import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { URL } from 'node:url'
import { prepareOfflineControlsV2 } from './offline-controls-v2.mjs'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const contributionNotice =
  '\nOffline adaptation and independently authored replacement SVG/symbol/control contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original author attribution and original license terms above remain preserved. Vendored jQuery and Angular retain their MIT license notices in /__offline_controls__/. Local sample route graphics do not query a map API. Original visual equivalence has not been verified.\n'

export function offlineControlsV21Metadata(plan, baseCanonicalUrl, observations) {
  if (
    plan.kind !== 'adapted-original' ||
    plan.referenceStatus !== 'not-verified' ||
    plan.sourceCanonicalUrl !== baseCanonicalUrl ||
    !/^https:\/\/codepen[.]io\//.test(baseCanonicalUrl) ||
    !/^[a-f0-9]{64}$/.test(plan.sourceSignature)
  )
    throw Error('OFFLINE_V21_METADATA_CONTRACT')
  return {
    decision: 'D-080',
    kind: plan.kind,
    referenceStatus: plan.referenceStatus,
    sourceCanonicalUrl: baseCanonicalUrl,
    sourceSignature: plan.sourceSignature,
    plan,
    observations,
    externalExecutionDependencies: false,
    contributionLicense: 'MIT',
    contributionAuthor: 'Kwak Motion Lab',
  }
}

export async function prepareOfflineControlsV21({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/internal-preview-catalog'),
  baseCatalog,
}) {
  const selected = plans.filter((item) => item.offlineControlsRepairV21),
    catalog = baseCatalog ?? JSON.parse(await readFile(path.join(baseStage, 'catalog.json')))
  const moduleSha = hash(
    (await readFile(new URL(import.meta.url), 'utf8')).replaceAll('\r\n', '\n'),
  )
  const baseModuleSha = hash(
    (await readFile(path.join(root, 'scripts/offline-controls-v2.mjs'), 'utf8')).replaceAll(
      '\r\n',
      '\n',
    ),
  )
  const originalPlans = selected.map((plan) => {
    const repair = plan.offlineControlsRepairV21,
      original = repair.originalV2Plan
    if (
      repair.moduleSha256 !== moduleSha ||
      repair.frozenBaseModuleSha256 !== baseModuleSha ||
      original.slug !== plan.slug ||
      original.sourceSignature !== plan.sourceSignature
    )
      throw Error('OFFLINE_V21_REPAIR_IDENTITY_CHANGED')
    return original
  })
  const basisStage = path.join(stage, '.offline-v21-basis')
  const basis = await prepareOfflineControlsV2({
    root,
    stage: basisStage,
    plans: originalPlans,
    baseStage,
    baseCatalog: catalog,
  })
  const output = {}
  for (const plan of selected) {
    const input = basis[plan.slug],
      original = catalog[plan.slug]
    if (!input || original.canonicalUrl !== plan.sourceCanonicalUrl)
      throw Error('OFFLINE_V21_CANONICAL_CHANGED')
    const version = hash(JSON.stringify({ policy: 'offline-controls-v21', plan })).slice(0, 20),
      previous = `/runtime/${plan.slug}/${input.version}`,
      prefix = `/runtime/${plan.slug}/${version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: hash(bytes), bytes: Buffer.byteLength(bytes) })
    }
    let observations
    for (const file of input.hashes) {
      const raw = await readFile(path.join(basisStage, previous, file.path))
      if (hash(raw) !== file.sha256) throw Error('OFFLINE_V21_BASIS_FILE_CHANGED')
      if (file.path === '/RECONSTRUCTION.json') {
        observations = JSON.parse(raw).observations
        continue
      }
      let bytes = raw
      if (/\.(?:html|css|js|svg|txt|json)$/.test(file.path))
        bytes = Buffer.from(raw.toString().replaceAll(previous, prefix))
      if (file.path === '/LICENSE.txt') bytes = Buffer.from(bytes.toString() + contributionNotice)
      await write(file.path, bytes)
    }
    await write(
      '/RECONSTRUCTION.json',
      JSON.stringify(
        offlineControlsV21Metadata(plan, original.canonicalUrl, observations),
        null,
        2,
      ) + '\n',
    )
    output[plan.slug] = {
      ...input,
      reconstruction: plan,
      version,
      hashes,
      files: hashes.map((file) => file.path),
      origins: [],
      provenance: {
        ...input.provenance,
        reconstruction: plan,
        sourceSignature: plan.sourceSignature,
        offlineBasisVersion: input.version,
      },
    }
  }
  return output
}
