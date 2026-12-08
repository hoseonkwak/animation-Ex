import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
export async function prepareTvGlitchV60(options) {
  const result = await prepareLocalExistingVisualsV3(options)
  for (const plan of options.plans) {
    const a = plan.authoredTvPixels,
      c = result[plan.slug]
    if (!a || a.count !== 1 || a.sourceImageCopied !== false || a.licenseCode !== 'CC0-1.0')
      throw Error('INVALID_TV_SAMPLE_CONTRACT')
    const target = path.join(options.stage, 'runtime', plan.slug, c.version),
      index = path.join(target, 'index.html')
    let html = await readFile(index, 'utf8')
    const matches = html.match(/data:image\/jpeg;base64,[^']+/g) || []
    if (matches.length !== 1 || matches[0].length !== a.bytes || sha(matches[0]) !== a.sha256)
      throw Error('INLINE_TV_SOURCE_IMAGE_SHA_OR_COUNT')
    html = html.replace(matches[0], '__authored_tv__/testcard.svg')
    if (/data:image\/jpeg;base64,/.test(html)) throw Error('SOURCE_TV_IMAGE_REMAINS')
    await writeFile(index, html)
    const ih = c.hashes.find((x) => x.path === '/index.html')
    ih.sha256 = sha(html)
    ih.bytes = Buffer.byteLength(html)
    for (const f of a.assets) {
      if (
        !f.file.startsWith('content/reconstruction-dependencies/authored-tv-pixels-v60/') ||
        f.file.includes('..') ||
        !/^\/__authored_tv__\/(testcard[.]svg|SAMPLE_LICENSE[.]txt|RUNTIME_LICENSE[.]txt|SOURCE[.]json)$/.test(
          f.outputPath,
        )
      )
        throw Error('INVALID_TV_ASSET_PATH')
      const bytes = await readFile(path.join(options.root, f.file))
      if (sha(bytes) !== f.sha256) throw Error('TV_ASSET_HASH')
      if (
        f.outputPath.endsWith('.svg') &&
        (!bytes.toString().includes('<svg') ||
          /<script|<foreignObject|<image|(?:href|src)=["']https?:/i.test(bytes.toString()))
      )
        throw Error('UNSAFE_TV_SAMPLE')
      await mkdir(path.dirname(path.join(target, f.outputPath)), { recursive: true })
      await writeFile(path.join(target, f.outputPath), bytes)
      c.hashes.push({ path: f.outputPath, sha256: sha(bytes), bytes: bytes.length })
    }
    const metaFile = path.join(target, 'RECONSTRUCTION.json'),
      meta = JSON.parse(await readFile(metaFile, 'utf8'))
    if (
      meta.decision !== 'D-080' ||
      meta.referenceStatus !== 'not-verified' ||
      meta.sourceCanonicalUrl !== plan.sourceCanonicalUrl
    )
      throw Error('TV_METADATA_CONTRACT')
    meta.authoredTvPixels = a
    const text = JSON.stringify(meta, null, 2) + '\n'
    await writeFile(metaFile, text)
    const mh = c.hashes.find((x) => x.path === '/RECONSTRUCTION.json')
    mh.sha256 = sha(text)
    mh.bytes = Buffer.byteLength(text)
    c.files = c.hashes.map((x) => x.path)
    c.origins = []
  }
  return result
}
