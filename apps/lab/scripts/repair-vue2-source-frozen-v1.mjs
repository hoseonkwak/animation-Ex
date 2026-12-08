import { compileVue2StaticTemplates, readVue2StaticRuntime } from './repair-vue2-static-visuals-frozen-v1.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

export function removeUnusedVisualScripts(text, repair, prefix, previousPrefix) {
  const removed = new Set([
    ...repair.removeScriptUrls,
    ...repair.removeAssetPaths.flatMap((file) => [prefix + file, previousPrefix + file]),
  ])
  return text.replace(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script\s*>/gi,
    (tag, url) => (removed.has(url) ? '' : tag),
  )
}

export async function prepareExistingVisualRepairs({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/internal-preview-catalog'),
  baseCatalog,
}) {
  const acquisition = JSON.parse(
    await readFile(
      path.resolve(root, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
      'utf8',
    ),
  )
  const original =
    baseCatalog ?? JSON.parse(await readFile(path.join(baseStage, 'catalog.json'), 'utf8'))
  const output = {}
  for (const plan of plans.filter((item) => item.existingVisualRepair)) {
    const input = original[plan.slug]
    if (
      !input ||
      ![
        'observe-original-runtime-v1',
        'remove-unused-gsap-v1',
        'sample-dead-images-v1',
        'current-gsap-v1',
        'source-icon-fallback-v1',
        'modern-css-native-v1',
        'source-syntax-repair-v1',
      ].includes(plan.existingVisualRepair.method) ||
      plan.kind !== 'adapted-original'
    )
      throw Error('INVALID_EXISTING_VISUAL_REPAIR')
    const acquired = acquisition.items.find(
      (item) => item.slug === plan.slug && item.status === 'acquired',
    )
    if (!acquired) throw Error('ACQUIRED_SOURCE_REQUIRED')
    const sourceSignature = digest(
      JSON.stringify(acquired.files.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    if (sourceSignature !== plan.sourceSignature) throw Error('SOURCE_SIGNATURE_CHANGED')
    for (const source of acquired.files) {
      const bytes = await readFile(
        path.join(root, '.wrangler/self-hosted-raw-pilot', plan.slug, 'files', source.path),
      )
      if (digest(bytes) !== source.sha256)
        throw Error('SOURCE_FILE_CHANGED:' + plan.slug + source.path)
    }
    const baseArtifactSha256 = digest(JSON.stringify(input.hashes))
    if (plan.baseArtifactSha256 !== baseArtifactSha256 || plan.baseVersion !== input.version)
      throw Error('BASE_ARTIFACT_CHANGED')
    const version = digest(JSON.stringify({ policy: 'existing-visual-repair-v1', plan })).slice(
      0,
      20,
    )
    const previousPrefix = `/runtime/${plan.slug}/${input.version}`,
      prefix = `/runtime/${plan.slug}/${version}`
    const target = path.join(stage, prefix)
    await mkdir(target, { recursive: true })
    const files = []
    const restrictedTrialAssets = []
    const repair = plan.existingVisualRepair
    const gsapFiles = repair.gsapVendor
      ? await readExistingVisualGsapVendor(root, repair.gsapVendor)
      : []
    const vue2Files = repair.vue2OfflineTemplate
      ? await readVue2StaticRuntime(root, repair.vue2OfflineTemplate)
      : []
    for (const file of input.hashes) {
      const bytes = await readFile(path.join(baseStage, previousPrefix, file.path))
      if (digest(bytes) !== file.sha256) throw Error('BASE_FILE_CHANGED:' + plan.slug + file.path)
      if (
        repair.removeAssetPaths.includes(file.path) ||
        (repair.gsapVendor?.managedAssetPaths ?? []).includes(file.path) ||
        (repair.sampleImages ?? []).some((image) => (image.assetPaths ?? []).includes(file.path))
      )
        continue
      if (
        /[.](html|m?js)$/.test(file.path) &&
        /DO NOT DEPLOY THIS FILE|This is a trial version that only works locally/.test(
          bytes.toString('utf8'),
        )
      )
        restrictedTrialAssets.push(file.path)
      let next = bytes
      if (/\.(html|css|m?js|svg|txt)$/.test(file.path)) {
        let text = bytes.toString().replaceAll(previousPrefix, prefix)
        if (file.path === '/index.html' && repair.vue2OfflineTemplate)
          text = compileVue2StaticTemplates(text, prefix, repair.vue2OfflineTemplate).html
        text = applyExistingVisualTextRepairs(text, file.path, repair.textReplacements)
        if (file.path.endsWith('.html'))
          text = replaceExistingVisualIconKits(text, repair.iconKitFallbackUrls)
        if (file.path.endsWith('.html') && repair.gsapVendor)
          text = replaceExistingVisualGsap(text, repair.gsapVendor, prefix, previousPrefix)
        text = replaceExistingVisualImages(text, repair.sampleImages, prefix, previousPrefix)
        if (file.path.endsWith('.html'))
          text = removeUnusedVisualScripts(text, repair, prefix, previousPrefix)
        if (file.path === '/LICENSE.txt')
          text +=
            '\nKwak Motion Lab independent execution adaptation. Original visual comparison has not been verified. Unused GSAP plugin scripts listed in RECONSTRUCTION.json were omitted, not replaced by trial bypasses.\n'
        if (file.path === '/LICENSE.txt' && repair.gsapVendor)
          text +=
            '\nAdditional GSAP ' +
            repair.gsapVendor.version +
            ' official distribution: ' +
            repair.gsapVendor.licenseCode +
            '. See /__gsap_vendor__/LICENSE-NOTICE.txt and preserved file headers.\n'
        if (file.path === '/LICENSE.txt' && repair.sampleImages?.length)
          text +=
            '\nProcedural sample images: CC0-1.0, authored by Kwak Motion Lab. Original photographs are not copied or claimed as recovered.\n'
        next = Buffer.from(text)
      }
      await mkdir(path.dirname(path.join(target, file.path)), { recursive: true })
      await writeFile(path.join(target, file.path), next)
      files.push({ path: file.path, sha256: digest(next), bytes: next.length })
    }
    for (const file of [...gsapFiles, ...vue2Files]) {
      await mkdir(path.dirname(path.join(target, file.path)), { recursive: true })
      await writeFile(path.join(target, file.path), file.bytes)
      files.push({ path: file.path, sha256: digest(file.bytes), bytes: file.bytes.length })
    }
    for (const image of repair.sampleImages ?? []) {
      const sample = existingVisualSampleImage(image.sourceUrl, image.role)
      await mkdir(path.dirname(path.join(target, sample.path)), { recursive: true })
      await writeFile(path.join(target, sample.path), sample.bytes)
      files.push({ path: sample.path, sha256: digest(sample.bytes), bytes: sample.bytes.length })
    }
    const metadata =
      JSON.stringify(
        {
          decision: 'D-080',
          kind: 'adapted-original',
          referenceStatus: 'not-verified',
          sourceCanonicalUrl: input.canonicalUrl,
          sourceSignature: plan.sourceSignature,
          baseVersion: input.version,
          baseArtifactSha256,
          existingVisualRepair: repair,
        },
        null,
        2,
      ) + '\n'
    await writeFile(path.join(target, 'RECONSTRUCTION.json'), metadata)
    files.push({
      path: '/RECONSTRUCTION.json',
      sha256: digest(metadata),
      bytes: Buffer.byteLength(metadata),
    })
    output[plan.slug] = {
      ...input,
      reconstruction: plan,
      version,
      files: files.map((file) => file.path),
      hashes: files,
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      restrictedTrialAssets,
      provenance: {
        ...input.provenance,
        reconstruction: plan,
        existingVisualRepair: repair,
        baseArtifactSha256,
        derivedInputSignature: sourceSignature,
      },
    }
  }
  return output
}
export function findUnusedGsapScripts(html, scriptSources = []) {
  const plugins = [
    'BezierPlugin',
    'CSSRulePlugin',
    'CustomEase',
    'CustomBounce',
    'CustomWiggle',
    'DrawSVGPlugin',
    'EasePack',
    'EaselPlugin',
    'InertiaPlugin',
    'MorphSVGPlugin',
    'MotionPathPlugin',
    'MotionPathHelper',
    'Physics2DPlugin',
    'PhysicsPropsPlugin',
    'PixiPlugin',
    'ScrambleTextPlugin',
    'ScrollToPlugin',
    'SplitText',
    'TextPlugin',
    'ScrollTrigger',
    'Draggable',
    'Flip',
  ]
  const aliases = {
    BezierPlugin: 'bezier',
    DrawSVGPlugin: 'drawSVG',
    InertiaPlugin: 'inertia|throwProps',
    MorphSVGPlugin: 'morphSVG',
    MotionPathPlugin: 'motionPath',
    Physics2DPlugin: 'physics2D',
    PhysicsPropsPlugin: 'physicsProps',
    PixiPlugin: 'pixi',
    ScrambleTextPlugin: 'scrambleText',
    ScrollToPlugin: 'scrollTo',
    TextPlugin: 'text\\s*:',
    ScrollTrigger: 'scrollTrigger',
  }
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/\bsrc\s*=/.test(match[1]))
    .map((match) => match[2])
  const code = [...inline, ...scriptSources].join('\n')
  const removed = []
  for (const match of html.matchAll(
    /<script\b[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi,
  )) {
    const name = plugins.find((plugin) =>
      new RegExp('/' + plugin + '3?(?:[.]min)?[.]js(?:[?]|$)', 'i').test(match[1]),
    )
    if (!name) continue
    if (
      new RegExp('\\b' + name + '\\b' + (aliases[name] ? '|' + aliases[name] : ''), 'i').test(code)
    )
      continue
    removed.push({ name, url: match[1] })
  }
  return removed
}

export function existingVisualSampleImage(sourceUrl, role = 'landscape') {
  const id = digest(sourceUrl),
    hue = Number.parseInt(id.slice(0, 4), 16) % 360
  let shapes
  if (role === 'avatar')
    shapes =
      '<rect width="600" height="400" fill="hsl(' +
      hue +
      ' 45% 82%)"/><ellipse cx="300" cy="390" rx="170" ry="160" fill="hsl(' +
      hue +
      ' 38% 38%)"/><circle cx="300" cy="155" r="92" fill="#e4bb9b"/><path d="M205 150Q190 25 305 38Q416 32 397 155L370 100Q285 130 230 100Z" fill="#41394d"/><circle cx="270" cy="158" r="5" fill="#46394a"/><circle cx="331" cy="158" r="5" fill="#46394a"/><path d="M278 198Q301 213 325 196" fill="none" stroke="#955a63" stroke-width="5"/>'
  else if (role === 'nutrition')
    shapes =
      '<rect width="600" height="400" fill="#fff"/><g fill="#182333" font-family="sans-serif"><text x="45" y="65" font-size="40" font-weight="bold">Nutrition sample</text><text x="45" y="105" font-size="20">Serving size 100g</text>' +
      ['Energy       180 kcal', 'Fat             6g', 'Carbohydrate  24g', 'Protein         7g']
        .map(
          (text, i) =>
            '<text x="45" y="' +
            (165 + i * 55) +
            '" font-size="26">' +
            text +
            '</text><path d="M45 ' +
            (180 + i * 55) +
            'H550" stroke="#182333" stroke-width="2"/>',
        )
        .join('') +
      '</g>'
  else if (role === 'pattern')
    shapes =
      '<rect width="600" height="400" fill="hsl(' +
      hue +
      ' 30% 75%)"/>' +
      Array.from(
        { length: 40 },
        (_, i) =>
          '<path d="M' +
          i * 30 +
          ' 0l-180 400" stroke="hsl(' +
          hue +
          ' 30% 60%)" stroke-width="2"/>',
      ).join('')
  else if (role === 'sparks')
    shapes =
      '<rect width="600" height="400" fill="transparent"/>' +
      Array.from(
        { length: 40 },
        (_, i) =>
          '<path d="M' +
          ((i * 137) % 600) +
          ' ' +
          ((i * 61) % 400) +
          'l' +
          ((i % 3) + 2) +
          ' -' +
          ((i % 11) + 3) +
          '" stroke="#ffb76a" stroke-width="' +
          ((i % 2) + 1) +
          '" opacity=".75"/>',
      ).join('')
  else if (role === 'symbol')
    shapes =
      '<rect width="600" height="400" rx="35" fill="hsl(' +
      hue +
      ' 45% 72%)"/><circle cx="300" cy="200" r="112" fill="none" stroke="#fff" stroke-width="22"/><path d="M230 205l48 48 103-110" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>'
  else
    shapes =
      '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="hsl(' +
      hue +
      ' 65% 80%)"/><stop offset="1" stop-color="hsl(' +
      ((hue + 50) % 360) +
      ' 55% 48%)"/></linearGradient></defs><rect width="600" height="400" fill="url(#sky)"/><circle cx="440" cy="90" r="58" fill="#fff0bd"/><path d="m0 300 170-210 170 190 130-130 130 170v80H0z" fill="hsl(' +
      hue +
      ' 32% 38%)"/><path d="m0 350 220-110 220 95 160-100v165H0z" fill="hsl(' +
      hue +
      ' 40% 22%)"/>'
  return {
    path: '/__sample_visual_images__/' + id.slice(0, 20) + '.svg',
    bytes: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400" role="img" aria-label="직접 제작한 샘플 이미지">' +
        shapes +
        '</svg>',
    ),
  }
}

export function replaceExistingVisualImages(text, images, prefix, previousPrefix) {
  for (const image of images ?? []) {
    const sample = existingVisualSampleImage(image.sourceUrl, image.role)
    const aliases = [
      image.sourceUrl,
      ...(image.aliases ?? []),
      ...(image.assetPaths ?? []).flatMap((file) => [prefix + file, previousPrefix + file]),
      ...(image.runtimePath
        ? [prefix + image.runtimePath, previousPrefix + image.runtimePath]
        : []),
    ]
    for (const alias of [
      ...new Set(aliases.flatMap((url) => [url, url.replaceAll('&', '&amp;')])),
    ].sort((a, b) => b.length - a.length))
      text = text
        .split(alias)
        .map((part, index) =>
          index === 0
            ? part
            : (!part || /^[\s"'`)<\\]/.test(part) ? prefix + sample.path : alias) + part,
        )
        .join('')
  }
  return text
}

export async function readExistingVisualGsapVendor(root, vendor) {
  const directory = path.resolve(root, '../../node_modules/gsap'),
    metadata = JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8'))
  if (
    metadata.name !== 'gsap' ||
    metadata.version !== vendor.version ||
    !metadata.license.includes('https://gsap.com/standard-license')
  )
    throw Error('GSAP_VENDOR_IDENTITY_MISMATCH')
  const files = []
  for (const file of vendor.files) {
    if (
      !/^(gsap|CSSRulePlugin|CustomEase|CustomBounce|CustomWiggle|DrawSVGPlugin|EasePack|EaselPlugin|InertiaPlugin|MorphSVGPlugin|MotionPathPlugin|MotionPathHelper|Physics2DPlugin|PhysicsPropsPlugin|PixiPlugin|ScrambleTextPlugin|ScrollToPlugin|SplitText|TextPlugin|ScrollTrigger|Draggable|Flip)[.]min[.]js$/.test(
        file.filename,
      )
    )
      throw Error('UNSUPPORTED_GSAP_VENDOR_FILE')
    const bytes = await readFile(path.join(directory, 'dist', file.filename))
    if (
      digest(bytes) !== file.sha256 ||
      /DO NOT DEPLOY THIS FILE|This is a trial version that only works locally/.test(
        bytes.toString('utf8', 0, 1800),
      )
    )
      throw Error('GSAP_VENDOR_LICENSE_OR_HASH_MISMATCH')
    files.push({ path: '/__gsap_vendor__/' + file.filename, bytes })
  }
  const notice =
    'GSAP ' +
    metadata.version +
    '\nCopyright GreenSock / Webflow.\n' +
    metadata.license +
    '\nThis package uses the official installed distribution and preserves each file header. It is not a CodePen-only trial build.\n'
  files.push({ path: '/__gsap_vendor__/LICENSE-NOTICE.txt', bytes: Buffer.from(notice) })
  return files
}

export function replaceExistingVisualGsap(text, vendor, prefix, previousPrefix) {
  const managed = new Set([
    ...vendor.managedScriptUrls,
    ...vendor.managedAssetPaths.flatMap((file) => [prefix + file, previousPrefix + file]),
  ])
  let inserted = false
  const markup = vendor.files
    .map((file) => '<script src="' + prefix + '/__gsap_vendor__/' + file.filename + '"></script>')
    .join('')
  let output = text.replace(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script\s*>/gi,
    (tag, url) => {
      if (!managed.has(url)) return tag
      if (inserted) return ''
      inserted = true
      return markup
    },
  )
  if (!inserted) output = output.replace(/<head[^>]*>/i, (tag) => tag + markup)
  return output
}

export function replaceExistingVisualIconKits(text, kits) {
  if (!kits?.length) return text
  const removed = new Set(kits)
  const icons = {
    search: '⌕',
    times: '×',
    close: '×',
    plus: '+',
    minus: '−',
    heart: '♥',
    star: '★',
    envelope: '✉',
    'chevron-right': '›',
    'chevron-left': '‹',
    'angle-right': '›',
    'angle-left': '‹',
    'arrow-right': '→',
    'arrow-left': '←',
    'arrow-up': '↑',
    'arrow-down': '↓',
    sun: '☼',
    moon: '☾',
    play: '▶',
    pause: 'Ⅱ',
    check: '✓',
    bars: '☰',
    'shopping-cart': '🛒',
    'shopping-bag': '▱',
    user: '●',
    camera: '▣',
    lock: '🔒',
    unlock: '🔓',
    trash: '▤',
    download: '⇩',
    upload: '⇧',
    phone: '☎',
    bell: '♧',
    info: 'ⓘ',
  }
  const css =
    'i[class*="fa-"],.fa,.fas,.far,.fab,.fal{font-family:system-ui,sans-serif!important;font-style:normal!important;display:inline-block;min-width:1em;text-align:center}i[class*="fa-"]:before,.fa:before,.fas:before,.far:before,.fab:before,.fal:before{content:"◆";font-family:system-ui,sans-serif!important}' +
    Object.entries(icons)
      .map(([name, glyph]) => '.fa-' + name + ':before{content:"' + glyph + '"!important}')
      .join('')
  const output = text.replace(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script\s*>/gi,
    (tag, url) => (removed.has(url) ? '' : tag),
  )
  return output.replace(
    /<\/head\s*>/i,
    '<style data-motion-sample-icons="unicode-v1">' + css + '</style>$&',
  )
}

export function applyExistingVisualTextRepairs(text, file, replacements = []) {
  for (const replacement of replacements.filter((item) => item.path === file)) {
    if (
      !replacement.before ||
      typeof replacement.after !== 'string' ||
      replacement.expectedCount < 1
    )
      throw Error('INVALID_SOURCE_TEXT_REPAIR')
    const count = text.split(replacement.before).length - 1
    if (count !== replacement.expectedCount)
      throw Error('SOURCE_TEXT_REPAIR_TARGET_CHANGED:' + file)
    text = text.replaceAll(replacement.before, replacement.after)
  }
  return text
}
