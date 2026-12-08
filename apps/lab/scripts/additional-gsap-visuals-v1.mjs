import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function readAdditionalGsapPlugins(root, support) {
  const moduleSha = sha((await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'))
  if (!support || support.moduleSha256 !== moduleSha) throw Error('ADDITIONAL_GSAP_MODULE_HASH')
  if (support.version !== '3.15.0' || support.licenseCode !== 'GSAP-standard')
    throw Error('ADDITIONAL_GSAP_VERIFIED_VERSION_OR_LICENSE')
  if (!Array.isArray(support.plugins) || support.plugins.length !== 1)
    throw Error('ADDITIONAL_GSAP_EXACT_PLUGIN_REQUIRED')
  const directory = path.resolve(root, '../../node_modules/gsap')
  const metadata = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'))
  if (
    metadata.name !== 'gsap' ||
    metadata.version !== support.version ||
    !metadata.license.includes('https://gsap.com/standard-license')
  )
    throw Error('ADDITIONAL_GSAP_PACKAGE_IDENTITY')
  const plugin = support.plugins[0]
  if (plugin.filename !== 'ScrollSmoother.min.js') throw Error('ADDITIONAL_GSAP_PLUGIN_NOT_ALLOWED')
  const bytes = await readFile(path.join(directory, 'dist', plugin.filename))
  if (
    sha(bytes) !== plugin.sha256 ||
    /DO NOT DEPLOY THIS FILE|This is a trial version that only works locally/.test(
      bytes.toString('utf8', 0, 2000),
    )
  )
    throw Error('ADDITIONAL_GSAP_HASH_OR_RESTRICTED_BUILD')
  const notice = Buffer.from(
    'Official GSAP ' +
      metadata.version +
      '\nCopyright GreenSock / Webflow.\n' +
      metadata.license +
      '\nOriginal file header is preserved. This is the verified official npm distribution, not a CodePen-only build.\n',
  )
  return [
    { path: '/__additional_gsap__/ScrollSmoother.min.js', bytes },
    { path: '/__additional_gsap__/LICENSE-NOTICE.txt', bytes: notice },
  ]
}
export async function prepareAdditionalGsapVisuals(options) {
  for (const plan of options.plans)
    await readAdditionalGsapPlugins(options.root, plan.additionalGsapPluginsV1)
  const result = await prepareLocalExistingVisualsV3(options)
  for (const plan of options.plans) {
    const item = result[plan.slug],
      target = path.join(options.stage, 'runtime', plan.slug, item.version)
    for (const file of await readAdditionalGsapPlugins(
      options.root,
      plan.additionalGsapPluginsV1,
    )) {
      await mkdir(path.dirname(path.join(target, file.path)), { recursive: true })
      await writeFile(path.join(target, file.path), file.bytes)
      item.hashes.push({ path: file.path, sha256: sha(file.bytes), bytes: file.bytes.length })
    }
    const file = path.join(target, 'RECONSTRUCTION.json')
    const metadata = JSON.parse(await readFile(file, 'utf8'))
    if (
      metadata.decision !== 'D-080' ||
      metadata.referenceStatus !== 'not-verified' ||
      metadata.sourceSignature !== plan.sourceSignature ||
      metadata.sourceCanonicalUrl !== plan.sourceCanonicalUrl
    )
      throw Error('ADDITIONAL_GSAP_METADATA_IDENTITY')
    metadata.additionalGsapPluginsV1 = plan.additionalGsapPluginsV1
    const bytes = Buffer.from(JSON.stringify(metadata, null, 2) + '\n')
    await writeFile(file, bytes)
    const entry = item.hashes.find((row) => row.path === '/RECONSTRUCTION.json')
    entry.sha256 = sha(bytes)
    entry.bytes = bytes.length
    item.files = item.hashes.map((row) => row.path)
    item.origins = []
  }
  return result
}
