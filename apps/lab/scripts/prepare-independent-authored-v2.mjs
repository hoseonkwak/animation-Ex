import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Buffer } from 'node:buffer'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const modulePath = fileURLToPath(import.meta.url)
const expectedPaths = ['/index.html', '/main.css', '/main.js']
export async function prepareIndependentAuthoredReconstructionsV2({ root, stage, plans }) {
  const moduleSha256 = hash((await readFile(modulePath, 'utf8')).replaceAll('\r\n', '\n'))
  const selected = plans.filter((p) => p.authoredIndependentV2 || p.sourceCodeAvailability)
  if (!selected.length) return {}
  const acquisition = JSON.parse(
    await readFile(
      path.resolve(root, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
      'utf8',
    ),
  )
  const output = {}
  for (const plan of selected) {
    if (
      plan.kind !== 'authored' ||
      !plan.authoredIndependentV2 ||
      plan.authoredIndependentV2.strategy !== 'independent-authored-v2' ||
      plan.authoredIndependentV2.moduleSha256 !== moduleSha256
    )
      throw Error('INDEPENDENT_AUTHORED_V2_MARKER_OR_MODULE_MISMATCH')
    if (
      !/^[a-z0-9-]+$/.test(plan.slug) ||
      plan.author !== 'Kwak Motion Lab' ||
      plan.sourceCodeCopied !== false ||
      plan.referenceStatus !== 'not-verified' ||
      plan.sourceCodeAvailability !== 'available-not-used' ||
      typeof plan.referenceCreator !== 'string' ||
      !plan.referenceCreator.trim() ||
      typeof plan.basis !== 'string' ||
      !plan.basis.trim()
    )
      throw Error('INVALID_INDEPENDENT_AUTHORED_V2_PLAN')
    const known = acquisition.items.filter((i) => i.slug === plan.slug)
    if (
      known.length !== 1 ||
      known[0].status !== 'acquired' ||
      known[0].source?.canonicalUrl !== plan.sourceCanonicalUrl ||
      !/^https:\/\/codepen[.]io\/[A-Za-z0-9_-]+\/pen\/[A-Za-z0-9]+$/.test(plan.sourceCanonicalUrl)
    )
      throw Error('INDEPENDENT_AUTHORED_V2_UNKNOWN_CANONICAL')
    if (
      !Array.isArray(plan.files) ||
      plan.files.length !== 3 ||
      expectedPaths.some((p) => plan.files.filter((f) => f.path === p).length !== 1) ||
      plan.files.some((f) => !expectedPaths.includes(f.path))
    )
      throw Error('INDEPENDENT_AUTHORED_V2_THREE_FILES_REQUIRED')
    const files = []
    for (const file of plan.files) {
      const bytes = await readFile(path.join(root, 'content/reconstructions', plan.slug, file.path))
      if (
        !/^[a-f0-9]{64}$/.test(file.sha256) ||
        hash(bytes) !== file.sha256 ||
        file.bytes !== bytes.length
      )
        throw Error('INDEPENDENT_AUTHORED_V2_SOURCE_HASH_MISMATCH')
      files.push({ ...file, bytes })
    }
    const sourceSignature = hash(
      JSON.stringify(plan.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    if (sourceSignature !== plan.sourceSignature)
      throw Error('INDEPENDENT_AUTHORED_V2_MANIFEST_MISMATCH')
    const html = files.find((f) => f.path === '/index.html').bytes.toString()
    if ((html.match(/<head>/g) || []).length !== 1 || /<base\b/i.test(html))
      throw Error('INDEPENDENT_AUTHORED_V2_DOCUMENT_BASE_REQUIRED')
    const version = hash(
        JSON.stringify({ policy: 'opaque-independent-authored-v2-available-not-used', plan }),
      ).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      directory = path.join(stage, 'runtime', plan.slug, version),
      outputs = []
    await mkdir(directory, { recursive: true })
    for (const file of files) {
      const bytes =
        file.path === '/index.html'
          ? Buffer.from(html.replace('<head>', `<head><base href="${prefix}/index.html">`))
          : file.bytes
      await writeFile(path.join(directory, file.path), bytes)
      outputs.push({ path: file.path, sha256: hash(bytes), bytes: bytes.length })
    }
    const license = `MIT License\n\nCopyright (c) 2026 Kwak Motion Lab\n\nIndependently authored reconstruction. Original source code was available for analysis but was not used or copied. Source code availability: available-not-used. Original artwork, assets, implementation and framework code were not copied. This package does not claim original execution or visual verification.\nReference: ${plan.sourceCanonicalUrl}\nOriginal reference creator: ${plan.referenceCreator}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n`
    const metadata =
      JSON.stringify(
        {
          decision: 'D-080',
          kind: 'authored',
          referenceStatus: 'not-verified',
          sourceCanonicalUrl: plan.sourceCanonicalUrl,
          sourceSignature,
          author: plan.author,
          basis: plan.basis,
          sourceCodeAvailability: plan.sourceCodeAvailability,
          sourceCodeCopied: false,
          sourceAssetsCopied: false,
          originalFrameworkCodeCopied: false,
          authoredIndependentV2: plan.authoredIndependentV2,
          originalComparison: 'not-verified',
          visual: 'not-applicable',
        },
        null,
        2,
      ) + '\n'
    for (const [file, bytes] of [
      ['/LICENSE.txt', license],
      ['/RECONSTRUCTION.json', metadata],
    ]) {
      await writeFile(path.join(directory, file), bytes)
      outputs.push({ path: file, sha256: hash(bytes), bytes: Buffer.byteLength(bytes) })
    }
    output[plan.slug] = {
      reconstruction: plan,
      version,
      canonicalUrl: plan.sourceCanonicalUrl,
      origins: [],
      files: outputs.map((f) => f.path),
      hashes: outputs,
      title: plan.title,
      entryDocument: 'index',
      sourceSignature,
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: {
        reconstruction: plan,
        inputs: plan.files,
        author: plan.author,
        sourceCodeCopied: false,
        sourceCodeAvailability: plan.sourceCodeAvailability,
        transformerSha256: moduleSha256,
      },
    }
  }
  return output
}
