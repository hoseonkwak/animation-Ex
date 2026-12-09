export const restrictedSources = [
  {
    slug: 'bulk-01m4xdzqa493r4hqr75vsq7h5h',
    sourceCanonicalUrl: 'https://codepen.io/ScavengerFrontend/pen/LYNzddd',
    evidence: 'docs/evidence/SELF_HOSTED_VISUALS_NONCOMMERCIAL_SOURCE_DISCOVERY_V1.json',
    excludedHashes: [
      '390d96ebc9ebdf03fc6d1740f19b84e8b05e32dfcdca6bcf8fe60ab8ed74c137',
      '4348ebaecdec9d665dc41468fe638b594dd6b8c7849d1872e3825bc182eb9c5d',
      '0de3791f8784b9360a3a4a36b4236553dda93d58e3dcb8ce2df18e82860486c8',
      'd70f17515fb58820db44e1572d607b6b715ac8ef22222a123bd99ade2df2cad3',
      '2df8f81b6643e2e4eac5cf7fb6104168bf92dec2068bb1f8f6dae2799cb8fbe9',
    ],
  },
]

export function restrictedSourceFor(item) {
  const url = item?.sourceCanonicalUrl ?? item?.canonicalUrl ?? item?.source?.canonicalUrl
  return restrictedSources.find(
    (record) => item?.slug === record.slug || url === record.sourceCanonicalUrl,
  )
}
export function assertRestrictedSourcePlan(plan) {
  const restriction = restrictedSourceFor(plan)
  if (!restriction) return
  const forbidden = Object.keys(plan).some(
    (key) =>
      key === 'existingVisualRepair' ||
      key === 'responsiveRepairV3' ||
      key === 'layoutRepair' ||
      key === 'libraryRepair' ||
      /^offlineControlsRepair/.test(key) ||
      key === 'authoredRetroAudio' ||
      key === 'authoredTvPixels' ||
      key === 'additionalGsapPluginsV1',
  )
  if (
    plan.kind !== 'authored' ||
    plan.author !== 'Kwak Motion Lab' ||
    plan.sourceCodeCopied !== false ||
    plan.referenceStatus !== 'not-verified' ||
    forbidden
  )
    throw Error('RESTRICTED_SOURCE_REQUIRES_INDEPENDENT_AUTHORSHIP:' + restriction.slug)
  const allowed = ['/index.html', '/main.css', '/main.js']
  if (
    !Array.isArray(plan.files) ||
    plan.files.length !== 3 ||
    new Set(plan.files.map((file) => file.path)).size !== 3 ||
    plan.files.some(
      (file) =>
        !allowed.includes(file.path) ||
        !/^[a-f0-9]{64}$/.test(file.sha256) ||
        restriction.excludedHashes.includes(file.sha256),
    )
  )
    throw Error('RESTRICTED_SOURCE_INDEPENDENT_FILES_REQUIRED:' + restriction.slug)
}
export function assertRestrictedRuntime(slug, item, html) {
  if (/License:[^\n]*(?:non-commercially|non-commercial use only)/i.test(html))
    throw Error('RESTRICTIVE_SOURCE_HEADER_IN_EXECUTABLE:' + slug)
  const restriction = restrictedSourceFor({ ...item, slug })
  if (!restriction) return
  assertRestrictedSourcePlan({ ...item.reconstruction, slug })
  if (
    item.provenance?.sourceCodeCopied !== false ||
    item.hashes.some((file) => restriction.excludedHashes.includes(file.sha256))
  )
    throw Error('RESTRICTED_SOURCE_OR_ASSET_REINTRODUCED:' + slug)
}
