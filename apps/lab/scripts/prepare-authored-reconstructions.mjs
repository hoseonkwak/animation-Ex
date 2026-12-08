import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

export async function prepareAuthoredReconstructions({ root, stage, plans }) {
  const output = {}
  for (const plan of plans.filter((item) => item.kind === 'authored')) {
    if (
      !/^[a-z0-9-]+$/.test(plan.slug) ||
      !/^https:\/\/codepen[.]io\//.test(plan.sourceCanonicalUrl) ||
      plan.author !== 'Kwak Motion Lab' ||
      plan.sourceCodeCopied !== false
    )
      throw new Error('INVALID_AUTHORED_RECONSTRUCTION')
    const sourceDirectory = path.join(root, 'content/reconstructions', plan.slug)
    const files = []
    for (const file of plan.files) {
      if (!['/index.html', '/main.css', '/main.js'].includes(file.path))
        throw new Error('INVALID_AUTHORED_FILE')
      const bytes = await readFile(path.join(sourceDirectory, file.path))
      if (hash(bytes) !== file.sha256)
        throw new Error('AUTHORED_SOURCE_HASH_MISMATCH: ' + plan.slug + file.path)
      files.push({ ...file, bytes })
    }
    if (files.length !== 3 || new Set(files.map((file) => file.path)).size !== 3)
      throw new Error('INCOMPLETE_AUTHORED_RECONSTRUCTION')
    const sourceSignature = hash(
      JSON.stringify(plan.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    if (sourceSignature !== plan.sourceSignature) throw new Error('AUTHORED_MANIFEST_MISMATCH')
    const version = hash(JSON.stringify({ policy: 'opaque-authored-v1', plan })).slice(0, 20)
    const prefix = `/runtime/${plan.slug}/${version}`
    const target = path.join(stage, prefix)
    await mkdir(target, { recursive: true })
    const outputs = []
    for (const file of files) {
      const bytes =
        file.path === '/index.html'
          ? Buffer.from(
              file.bytes.toString().replace('<head>', `<head><base href="${prefix}/index.html">`),
            )
          : file.bytes
      await writeFile(path.join(target, file.path), bytes)
      outputs.push({ path: file.path, sha256: hash(bytes), bytes: bytes.length })
    }
    const license = `MIT License\n\nCopyright (c) 2026 Kwak Motion Lab\n\nIndependent reconstruction; original source code was unavailable and has not been copied.\nReference: ${plan.sourceCanonicalUrl}\nOriginal reference creator: ${plan.referenceCreator}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n`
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
          sourceCodeCopied: false,
        },
        null,
        2,
      ) + '\n'
    for (const [file, bytes] of [
      ['/LICENSE.txt', license],
      ['/RECONSTRUCTION.json', metadata],
    ]) {
      await writeFile(path.join(target, file), bytes)
      outputs.push({ path: file, sha256: hash(bytes), bytes: Buffer.byteLength(bytes) })
    }
    output[plan.slug] = {
      reconstruction: plan,
      version,
      canonicalUrl: plan.sourceCanonicalUrl,
      origins: [],
      files: outputs.map((file) => file.path),
      hashes: outputs,
      title: plan.title,
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: {
        reconstruction: plan,
        inputs: plan.files,
        author: plan.author,
        sourceCodeCopied: false,
      },
    }
  }
  return output
}
