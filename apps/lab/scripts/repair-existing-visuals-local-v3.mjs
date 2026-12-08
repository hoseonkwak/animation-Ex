import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareExistingVisualRepairs } from './repair-vue2-source-frozen-v1.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function prepareLocalExistingVisualsV3(options) {
  const transformerSha256 = digest(
    (await readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'),
  )
  const result = await prepareExistingVisualRepairs(options)
  for (const plan of options.plans) {
    const repair = plan.existingVisualRepair?.localExecution
    if (!repair) throw Error('LOCAL_VISUAL_EXECUTION_PLAN_REQUIRED')
    if (
      repair.strategy !== 'source-visual-local-dependencies-v3' ||
      repair.transformerSha256 !== transformerSha256
    )
      throw Error('LOCAL_VISUAL_TRANSFORMER_MISMATCH')
    for (const sample of repair.inlineSampleAssets ?? []) {
      if (
        !sample.file.startsWith('content/reconstruction-dependencies/authored-') ||
        sample.file.includes('..') ||
        sample.licenseCode !== 'CC0-1.0'
      )
        throw Error('INVALID_INLINE_SAMPLE_ASSET')
      const bytes = await readFile(path.join(options.root, sample.file))
      if (
        digest(bytes) !== sample.sha256 ||
        /<script|<foreignObject|<image|(?:href|src)=["']https?:/i.test(bytes.toString())
      )
        throw Error('INLINE_SAMPLE_ASSET_HASH_OR_DEPENDENCY')
    }
    const item = result[plan.slug],
      prefix = '/runtime/' + plan.slug + '/' + item.version,
      target = path.join(options.stage, prefix)
    const outputs = []
    const vendors = []
    for (const vendor of repair.vendors) {
      for (const file of [vendor.file, vendor.licenseFile])
        if (!file.startsWith('content/reconstruction-dependencies/') || file.includes('..'))
          throw Error('INVALID_LOCAL_VISUAL_VENDOR_PATH')
      const bytes = await readFile(path.join(options.root, vendor.file)),
        license = await readFile(path.join(options.root, vendor.licenseFile))
      if (
        digest(bytes) !== vendor.sha256 ||
        digest(license) !== vendor.licenseSha256 ||
        !['MIT', 'BSD-3-Clause', 'Apache-2.0'].includes(vendor.licenseCode)
      )
        throw Error('LOCAL_VISUAL_VENDOR_IDENTITY_MISMATCH')
      if (
        /DO NOT DEPLOY THIS FILE|This is a trial version that only works locally/.test(
          bytes.toString(),
        )
      )
        throw Error('RESTRICTED_LOCAL_VISUAL_VENDOR')
      const name =
        vendor.packageName.replace(/[^a-z0-9-]/gi, '-') +
        '-' +
        vendor.version.replace(/[^a-z0-9.-]/gi, '-') +
        '-' +
        digest(vendor.sourceUrl).slice(0, 10)
      const local = '/__local_visual_dependencies__/' + name + '.js'
      vendors.push({ ...vendor, local })
      outputs.push(
        { path: local, bytes },
        { path: '/__local_visual_dependencies__/' + name + '.LICENSE.txt', bytes: license },
      )
    }
    for (const file of item.hashes) {
      let bytes = await readFile(path.join(target, file.path))
      if (/\.(html|css|js|svg)$/.test(file.path)) {
        let text = bytes.toString()
        for (const vendor of vendors)
          for (const url of new Set([
            vendor.sourceUrl,
            vendor.sourceUrl.replace(/^https?:/, ''),
            vendor.sourceUrl.replace(/^https:/, 'http:'),
          ]))
            text = text.replaceAll(url, prefix + vendor.local)
        const styles = new Set(
          repair.stylesheetUrls.flatMap((url) => [
            url,
            url.replace(/^https?:/, ''),
            url.replace(/^https:/, 'http:'),
          ]),
        )
        const decode = (url) => url.replaceAll('&amp;', '&')
        text = text.replace(/<link\b[^>]*>/gi, (tag) => {
          const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]
          return href && styles.has(decode(href)) ? '' : tag
        })
        text = text.replace(/@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?\s*;/gi, (rule, url) =>
          styles.has(decode(url)) ? '' : rule,
        )
        if (file.path === '/index.html' && repair.prependCss)
          text = text.replace(
            /<head[^>]*>/i,
            (tag) =>
              tag +
              '<style data-reconstruction="local-library-layout-v3">' +
              repair.prependCss +
              '</style>',
          )
        if (file.path === '/index.html' && repair.baselineCss)
          text = text.replace(
            /<\/head\s*>/i,
            '<style data-reconstruction="local-visual-baseline-v3">' +
              repair.baselineCss +
              '</style>$&',
          )
        if (file.path === '/index.html' && repair.anonymousTwglTextures) {
          const twgl = vendors.find((vendor) => vendor.packageName === 'twgl.js')
          let count = 0
          text = text.replace(
            /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script\s*>/gi,
            (tag, url) => {
              if (!twgl || url !== prefix + twgl.local) return tag
              count++
              return tag + '<script>twgl.setDefaults({crossOrigin:"anonymous"})</script>'
            },
          )
          if (count !== 1) throw Error('TWGL_ANONYMOUS_TEXTURE_INITIALIZER_TARGET')
        }
        bytes = Buffer.from(text)
      }
      if (file.path === '/LICENSE.txt')
        bytes = Buffer.concat([
          bytes,
          Buffer.from(
            '\nSelf-contained adaptation: selected external fonts/reset CSS are replaced with the declared system-font baseline; separately listed MIT/BSD/Apache-2.0 JavaScript distributions retain their licenses. Sample images are Kwak Motion Lab CC0-1.0. Original visual identity is not verified.\n',
          ),
        ])
      outputs.push({ path: file.path, bytes })
    }
    for (const noise of repair.noiseImages ?? []) {
      const file = '/__sample_visual_images__/' + digest(noise.sourceUrl).slice(0, 20) + '.svg'
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="' +
        parseInt(digest(noise.sourceUrl).slice(0, 4), 16) +
        '" stitchTiles="stitch"/></filter><rect width="128" height="128" filter="url(#grain)" opacity=".25"/></svg>'
      const old = outputs.find((x) => x.path === file)
      if (!old) throw Error('LOCAL_NOISE_IMAGE_NOT_DECLARED')
      old.bytes = Buffer.from(svg)
    }
    for (const asset of repair.sampleAssetOverrides ?? []) {
      if (
        !asset.file.startsWith('content/reconstruction-dependencies/authored-') ||
        asset.file.includes('..') ||
        asset.licenseCode !== 'CC0-1.0'
      )
        throw Error('INVALID_AUTHORED_SAMPLE_ASSET')
      const bytes = await readFile(path.join(options.root, asset.file))
      if (
        digest(bytes) !== asset.sha256 ||
        !bytes.toString().includes('<svg') ||
        /<script|<foreignObject|<image|(?:href|src)=["']https?:/i.test(bytes.toString())
      )
        throw Error('AUTHORED_SAMPLE_ASSET_HASH_OR_DEPENDENCY')
      const file = '/__sample_visual_images__/' + digest(asset.sourceUrl).slice(0, 20) + '.svg'
      const output = outputs.find((item) => item.path === file)
      if (!output) throw Error('AUTHORED_SAMPLE_OVERRIDE_NOT_DECLARED')
      output.bytes = bytes
    }
    item.hashes = []
    for (const file of outputs) {
      await mkdir(path.dirname(path.join(target, file.path)), { recursive: true })
      await writeFile(path.join(target, file.path), file.bytes)
      item.hashes.push({ path: file.path, sha256: digest(file.bytes), bytes: file.bytes.length })
    }
    item.files = item.hashes.map((file) => file.path)
    item.origins = []
    item.provenance = {
      ...item.provenance,
      localExecution: {
        strategy: repair.strategy,
        transformerSha256,
        externalResources: 'all-nonlocalhost-denied-during-verification',
      },
    }
  }
  return result
}
