import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function prepareGsapExtraVendor({ appRoot, item, sourceSignature, repairPlan }) {
  const plan =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_GSAP_EXTRA_VENDOR_REPAIRS.json'),
        'utf8',
      ),
    )
  const repair = plan.items.find((row) => row.slug === item.slug)
  if (!repair) return null
  if (
    repair.sourceSignature !== sourceSignature ||
    repair.canonicalUrl !== item.source.canonicalUrl ||
    plan.strategy !== 'official-extra-vendors-v1'
  )
    throw new Error('GSAP_EXTRA_VENDOR_SOURCE_MISMATCH')
  const assets = []
  for (const library of repair.packages) {
    if (
      !['three@0.119.0', 'lodash@4.17.19'].includes(library.name + '@' + library.version) ||
      library.licenseCode !== 'MIT' ||
      !library.tarballUrl.startsWith('https://registry.npmjs.org/')
    )
      throw new Error('GSAP_EXTRA_VENDOR_IDENTITY')
    for (const file of library.files) {
      const bytes = await readFile(path.join(appRoot, file.localPath))
      if (hash(bytes) !== file.sha256 || bytes.length !== file.byteLength)
        throw new Error('GSAP_EXTRA_VENDOR_BYTES_MISMATCH')
      assets.push({
        path: file.path,
        bytes,
        sha256: file.sha256,
        byteLength: bytes.length,
        kind: 'official-vendor',
        sourceUrl: library.tarballUrl,
        vendor: {
          name: library.name,
          version: library.version,
          licenseCode: 'MIT',
          sourceUrl: library.tarballUrl,
          integrity: library.integrity,
        },
      })
    }
  }
  return {
    repair,
    assets,
    notice: repair.notice,
    provenance: {
      strategy: 'official-extra-vendors-v1',
      sourceSignature,
      transformerSha256: hash(
        (await readFile(import.meta.filename, 'utf8')).replace(/\r\n/g, '\n'),
      ),
      repairSignature: hash(JSON.stringify(repair)),
      packages: repair.packages,
    },
  }
}
export function rewriteGsapExtraVendor(html, prepared, prefix) {
  if (!prepared) return html
  let result = html
  for (const patch of prepared.repair.rewrites) {
    if (result.split(patch.before).length - 1 !== patch.expectedCount)
      throw new Error('GSAP_EXTRA_VENDOR_SOURCE_COUNT')
    result = result.split(patch.before).join(prefix.replace(/\/$/, '') + patch.path)
  }
  return result
}
