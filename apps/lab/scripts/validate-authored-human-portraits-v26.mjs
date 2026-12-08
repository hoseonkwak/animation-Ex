import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function assertHumanPortraitBindings({ root, items }) {
  const facts = []
  for (const item of items) {
    const repair = item.existingVisualRepair
    if (!repair?.sampleImages?.length) throw Error('HUMAN_PORTRAIT_IMAGES_REQUIRED')
    for (const image of repair.sampleImages) {
      if (image.role !== 'portrait') throw Error('UNSUPPORTED_HUMAN_PORTRAIT_ROLE')
      const bindings = (repair.localExecution?.sampleAssetOverrides || []).filter(
        (x) => x.sourceUrl === image.sourceUrl,
      )
      if (bindings.length !== 1) throw Error('EXPLICIT_HUMAN_PORTRAIT_BINDING_REQUIRED')
      const binding = bindings[0]
      if (
        binding.licenseCode !== 'CC0-1.0' ||
        !/^content\/reconstruction-dependencies\/authored-human-portraits-v26\/portrait-[1-4]\.svg$/.test(
          binding.file,
        )
      )
        throw Error('UNAPPROVED_HUMAN_PORTRAIT_ASSET')
      const bytes = await readFile(path.join(root, binding.file)),
        text = bytes.toString()
      if (sha(bytes) !== binding.sha256) throw Error('HUMAN_PORTRAIT_SHA_MISMATCH')
      if (
        !text.includes('data-sample-subject="human-portrait"') ||
        !text.includes('id="face"') ||
        (text.match(/class="eye"/g) || []).length !== 2 ||
        !['hair-front', 'neck', 'shirt', 'nose', 'mouth'].every((id) =>
          text.includes('id="' + id + '"'),
        ) ||
        /<script|<image|<foreignObject|(?:href|src)=/i.test(text)
      )
        throw Error('HUMAN_PORTRAIT_CONTENT_CONTRACT')
      facts.push({
        slug: item.slug,
        sourceUrl: image.sourceUrl,
        file: binding.file,
        sha256: binding.sha256,
        role: 'portrait',
        explicitBinding: true,
      })
    }
  }
  return facts
}
