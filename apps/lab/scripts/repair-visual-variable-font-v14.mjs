import { Buffer } from 'node:buffer'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareLocalExistingVisualsV3 } from './repair-existing-visuals-local-v3.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
export async function prepareExistingVisualVariableFontV14(options) {
  const transformerSha256 = sha(
    (await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'),
  )
  const verifiedFonts = new Map()
  for (const p of options.plans) {
    const repair = p.variableFontRepair
    if (repair?.transformerSha256 !== transformerSha256) throw Error('VARIABLE_FONT_TRANSFORMER')
    const binding = repair.binding
    if (
      binding.licenseCode !== 'OFL-1.1' ||
      binding.fontFile !==
        'content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14/anybody-latin-standard-normal.woff2' ||
      binding.licenseFile !==
        'content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14/OFL.txt'
    )
      throw Error('VARIABLE_FONT_BINDING')
    const font = await readFile(path.join(options.root, binding.fontFile)),
      license = await readFile(path.join(options.root, binding.licenseFile))
    if (
      sha(font) !== binding.sha256 ||
      sha(license) !== binding.licenseSha256 ||
      font.subarray(0, 4).toString() !== 'wOF2' ||
      !license.toString().includes('SIL OPEN FONT LICENSE Version 1.1')
    )
      throw Error('VARIABLE_FONT_IDENTITY')
    verifiedFonts.set(p.slug, { repair, font, license })
  }
  const result = await prepareLocalExistingVisualsV3(options)
  for (const p of options.plans) {
    const { repair, font, license } = verifiedFonts.get(p.slug)
    const c = result[p.slug],
      prefix = '/runtime/' + p.slug + '/' + c.version,
      target = path.join(options.stage, prefix),
      fontPath = '/__variable_font__/anybody-latin-standard-normal.woff2',
      licensePath = '/__variable_font__/OFL.txt'
    const outputs = []
    for (const h of c.hashes) {
      let bytes = await readFile(path.join(target, h.path))
      if (h.path === '/index.html') {
        const text = bytes.toString()
        if (text.split('__SELF_HOSTED_VARIABLE_FONT__').length !== 2)
          throw Error('VARIABLE_FONT_EXACT_PLACEHOLDER')
        bytes = Buffer.from(text.replace('__SELF_HOSTED_VARIABLE_FONT__', prefix + fontPath))
      }
      if (h.path === '/RECONSTRUCTION.json') {
        const meta = JSON.parse(bytes)
        if (
          meta.decision !== 'D-080' ||
          meta.referenceStatus !== 'not-verified' ||
          meta.sourceCanonicalUrl !== p.sourceCanonicalUrl
        )
          throw Error('VARIABLE_FONT_METADATA')
        bytes = Buffer.from(JSON.stringify({ ...meta, variableFontRepair: repair }, null, 2) + '\n')
      }
      outputs.push({ path: h.path, bytes })
    }
    outputs.push({ path: fontPath, bytes: font }, { path: licensePath, bytes: license })
    c.hashes = []
    for (const f of outputs) {
      await mkdir(path.dirname(path.join(target, f.path)), { recursive: true })
      await writeFile(path.join(target, f.path), f.bytes)
      c.hashes.push({ path: f.path, sha256: sha(f.bytes), bytes: f.bytes.length })
    }
    c.files = c.hashes.map((f) => f.path)
    c.origins = []
    c.provenance.variableFontRepair = repair
  }
  return result
}
