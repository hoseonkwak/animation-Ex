import { Buffer } from 'node:buffer'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareResponsiveV3Repair, repairResponsiveSourceV3 } from './reconstruction-layout-v3.mjs'
import { assertDeployableFiles, assertReconstructionMetadata } from './deployable-assets.mjs'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
// Frozen recipe: preserve the base file order; add raw vendors, then metadata.
export async function packageResponsiveV3Prototypes({
  appRoot,
  stageDirectory,
  repairPlan,
  baseDirectory = path.join(appRoot, '.wrangler/internal-preview-catalog'),
  acquisition,
}) {
  const plan =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_RESPONSIVE_V3_REPAIRS.json'),
        'utf8',
      ),
    )
  if (!plan.complete) throw new Error('INCOMPLETE_RESPONSIVE_V3_PLAN')
  const packagerSha256 = hash((await readFile(import.meta.filename, 'utf8')).replace(/\r\n/g, '\n'))
  if (plan.packager?.sha256 !== packagerSha256)
    throw new Error('RESPONSIVE_V3_PACKAGER_HASH_MISMATCH')
  const bases = JSON.parse(await readFile(path.join(baseDirectory, 'catalog.json'), 'utf8'))
  const sources =
    acquisition ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
        'utf8',
      ),
    )
  const candidates = {}
  for (const accepted of plan.items) {
    // These three display fields were added after the prototype was verified.
    const repair = Object.fromEntries(
      Object.entries(accepted).filter(
        ([key]) => !['referenceStatus', 'label', 'reason'].includes(key),
      ),
    )
    const base = bases[repair.slug],
      source = sources.items.find((row) => row.slug === repair.slug)
    if (
      !base ||
      !source ||
      base.version !== repair.baseVersion ||
      hash(JSON.stringify(base.hashes)) !== repair.baseArtifactSha256
    )
      throw new Error('RESPONSIVE_V3_BASE_CHANGED: ' + repair.slug)
    const sourceSignature = hash(
      JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    const prepared = await prepareResponsiveV3Repair({
      appRoot,
      item: source,
      sourceSignature,
      repairPlan: { complete: true, items: [repair] },
    })
    const version = hash(JSON.stringify({ sourceSignature, base: base.hashes, repair })).slice(
      0,
      20,
    )
    const oldPrefix = `/runtime/${repair.slug}/${base.version}`,
      prefix = `/runtime/${repair.slug}/${version}`
    const directory = path.join(stageDirectory, 'runtime', repair.slug, version),
      hashes = []
    const writeImmutable = async (file, bytes) => {
      const target = path.join(directory, file)
      try {
        if (hash(await readFile(target)) !== hash(bytes))
          throw new Error('RESPONSIVE_V3_IMMUTABLE_FILE_CHANGED: ' + file)
        return
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(target, bytes)
    }
    for (const file of base.hashes) {
      if (prepared.excludePaths.includes(file.path)) continue
      const original = await readFile(
        path.join(baseDirectory, 'runtime', repair.slug, base.version, file.path),
      )
      if (hash(original) !== file.sha256) throw new Error('RESPONSIVE_V3_BASE_FILE_HASH_MISMATCH')
      let bytes = original
      if (/[.](?:html|css|m?js)$/.test(file.path))
        bytes = Buffer.from(
          repairResponsiveSourceV3(
            original.toString().replaceAll(oldPrefix, prefix),
            repair,
            file.path,
            prefix,
          ),
        )
      if (file.path === '/LICENSE.txt')
        bytes = Buffer.from(
          bytes.toString() +
            '\nD-080 reconstruction notice:\n' +
            repair.notice +
            '\nNewly authored supplemental practice controls and sample SVG: CC0-1.0 https://creativecommons.org/publicdomain/zero/1.0/\n',
        )
      await writeImmutable(file.path, bytes)
      hashes.push({ path: file.path, sha256: hash(bytes), bytes: bytes.length })
    }
    for (const asset of prepared.assets) {
      if (hashes.some((file) => file.path === asset.path))
        throw new Error('RESPONSIVE_V3_VENDOR_PATH_COLLISION')
      await writeImmutable(asset.path, asset.bytes)
      hashes.push({ path: asset.path, sha256: hash(asset.bytes), bytes: asset.bytes.length })
    }
    const metadata = {
      decision: 'D-080',
      referenceStatus: 'not-verified',
      sourceCanonicalUrl: base.canonicalUrl,
      kind: 'adapted-original',
      sourceSignature,
      notice: repair.notice,
      originalStatic: !!repair.originalStatic,
      authoredPractice: repair.practice ?? null,
      provenance: {
        strategy: repair.strategy,
        transformerSha256: repair.moduleSha256,
        repairSignature: hash(JSON.stringify(repair)),
      },
    }
    assertReconstructionMetadata(metadata, base.canonicalUrl)
    const metadataBytes = Buffer.from(JSON.stringify(metadata, null, 2) + '\n')
    await writeImmutable('/RECONSTRUCTION.json', metadataBytes)
    hashes.push({
      path: '/RECONSTRUCTION.json',
      sha256: hash(metadataBytes),
      bytes: metadataBytes.length,
    })
    await assertDeployableFiles(directory, hashes)
    candidates[repair.slug] = {
      ...base,
      version,
      files: hashes.map((file) => file.path),
      hashes,
      sourceSignature,
      reconstruction: { ...repair, referenceStatus: 'not-verified', label: '재구성 예제' },
      provenance: { ...base.provenance, responsiveV3: prepared.provenance },
    }
  }
  return candidates
}
