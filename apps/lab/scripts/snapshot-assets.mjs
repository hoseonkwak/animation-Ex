import { createHash } from 'node:crypto'

export function containMobileLayout(html, strategy = 'media-width-containment-v2') {
  const rules = {
    'media-width-containment-v2':
      'html{min-width:0;max-width:100%}body{width:auto!important;min-width:0!important;max-width:100%}body>*,img,svg,video,canvas{min-width:0;max-width:100%;box-sizing:border-box}',
    'all-width-horizontal-pan-v1':
      'html{overflow-x:auto;min-width:0;max-width:100%}body{overflow-x:auto;width:auto!important;min-width:0!important;max-width:100%;box-sizing:border-box;scrollbar-width:thin}',
    'mobile-horizontal-pan-v1':
      'html{overflow-x:auto;min-width:0;max-width:100%}body{overflow-x:auto;width:auto!important;min-width:0!important;max-width:100%;box-sizing:border-box;scrollbar-width:thin}',
  }
  if (!Object.hasOwn(rules, strategy)) throw new Error('UNSUPPORTED_RESPONSIVE_REPAIR')
  const style =
    '<style data-motion-repair="' +
    strategy +
    '">' +
    (strategy === 'all-width-horizontal-pan-v1'
      ? rules[strategy]
      : '@media(max-width:640px){' + rules[strategy] + '}') +
    '</style>'
  // Keep body child order and :last-child selectors intact.
  return /<\/head\s*>/i.test(html)
    ? html.replace(/<\/head\s*>/i, style + '$&')
    : /<\/body\s*>/i.test(html)
      ? html.replace(/<\/body\s*>/i, style + '$&')
      : html + style
}

// Keep the same embedded font bytes while serving them through the snapshot's
// existing file allowlist. No data: font permission or new host is required.
export function extractEmbeddedFonts(text) {
  const files = new Map()
  const replacements = new Map()
  const pattern =
    /data:(?:application\/(?:font-woff2?|font-ttf|font-truetype|font-opentype|x-font-woff|x-font-ttf|x-font-opentype)|font\/(?:x-font-woff2?|woff2?|ttf|truetype|otf|opentype))(?:;charset=[^;,"'\s]*)?;base64,\s*([A-Za-z0-9+/=\s]+)/gi
  for (const match of text.matchAll(pattern)) {
    const encoded = match[1].replace(/\s/g, '')
    const bytes = Buffer.from(encoded, 'base64')
    if (
      bytes.length > 5_000_000 ||
      bytes.toString('base64').replace(/=+$/, '') !== encoded.replace(/=+$/, '')
    )
      continue
    const magic = bytes.subarray(0, 4).toString('latin1')
    const extension = {
      wOFF: 'woff',
      wOF2: 'woff2',
      OTTO: 'otf',
      '\u0000\u0001\u0000\u0000': 'ttf',
    }[magic]
    if (!extension) continue
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const path = '/__embedded_fonts__/' + sha256 + '.' + extension
    files.set(path, { path, bytes, sha256 })
    replacements.set(match[0], path)
  }
  return { files: [...files.values()], replacements }
}

export function dynamicAssetPath(value) {
  try {
    const url = new URL(value)
    if (
      url.protocol !== 'https:' ||
      !['assets.codepen.io', 's.cdpn.io'].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.search ||
      !/^\/[A-Za-z0-9/_.@-]+$/.test(url.pathname) ||
      url.pathname
        .split('/')
        .some((segment) => /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(segment))
    )
      return null
    return '/__dynamic_assets__/' + url.hostname + url.pathname
  } catch {
    return null
  }
}

export function resolveStylesheetUrls(text, base, internalPrefix = '') {
  return text.replace(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi, (whole, value) => {
    if (
      /^(#|data:|blob:|var\(|env\()/i.test(value) ||
      (internalPrefix && value.startsWith(internalPrefix + '/'))
    )
      return whole
    try {
      return 'url("' + new URL(value, base).href + '")'
    } catch {
      return whole
    }
  })
}

export function rewriteSnapshotAssets(
  text,
  assets,
  prefix,
  dynamicOrigins = [],
  exactUrls = false,
) {
  const replace = (input, url, replacement) => {
    if (!exactUrls) return input.replaceAll(url, replacement)
    const endings = new Set([34, 39, 96, 32, 9, 10, 13, 12, 60, 62, 41, 93, 125, 35])
    return input
      .split(url)
      .map((part, index) =>
        index === 0
          ? part
          : (part.length === 0 || endings.has(part.charCodeAt(0)) ? replacement : url) + part,
      )
      .join('')
  }
  for (const asset of exactUrls
    ? [...assets].sort((a, b) => b.sourceUrl.length - a.sourceUrl.length)
    : assets)
    if (asset.path) {
      const replacement = prefix + asset.path + new URL(asset.sourceUrl).hash
      text = replace(text, asset.sourceUrl, replacement)
      text = replace(text, asset.sourceUrl.replaceAll('&', '&amp;'), replacement)
      if (asset.sourceUrl.startsWith('https://'))
        text = replace(text, asset.sourceUrl.slice(6), replacement)
    }
  for (const origin of dynamicOrigins) {
    const alias = dynamicAssetPath(origin + '/placeholder.png')
    if (!alias) throw new Error('INVALID_DYNAMIC_ASSET_ORIGIN')
    const target = prefix + '/__dynamic_assets__/' + new URL(origin).hostname + '/'
    text = text.replaceAll(origin + '/', target)
    text = text.replaceAll(origin.slice(6) + '/', target)
    for (const quote of ['"', "'", '`']) {
      text = text.replaceAll(quote + origin + quote, quote + target.slice(0, -1) + quote)
      text = text.replaceAll(quote + origin.slice(6) + quote, quote + target.slice(0, -1) + quote)
    }
    text = text.replaceAll((origin + '/').replaceAll('/', '\\/'), target.replaceAll('/', '\\/'))
  }
  return text
}

// Upgrade only known CDN transports, preserving host/path/version and namespaces.
const secureCdnHosts = new Set([
  'cdnjs.cloudflare.com',
  'ajax.googleapis.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdn.skypack.dev',
  'maxcdn.bootstrapcdn.com',
  'netdna.bootstrapcdn.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'use.fontawesome.com',
  'cdn.materialdesignicons.com',
])
export function upgradeResourceTransport(text, allowedOrigins = [], verifiedUrls = []) {
  const declaredHosts = new Set(
    allowedOrigins
      .filter((origin) => /^https:\/\/[a-z0-9.-]+$/i.test(origin))
      .map((origin) => new URL(origin).hostname),
  )
  const upgrades = new Set()
  for (const value of verifiedUrls) {
    let url
    try {
      url = new URL(value)
    } catch {
      continue
    }
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !declaredHosts.has(url.hostname)
    )
      continue
    const insecure = url.href.replace(/^https:/, 'http:')
    const escaped = insecure.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    text = text.replace(new RegExp(escaped + '(?=$|[\\s\u0022\u0027<>\\)\\]#])', 'g'), () => {
      upgrades.add(url.origin)
      return url.href
    })
  }
  const result = text.replace(/(?<![:\w])(?:http:)?\/\/([a-z0-9.-]+)(?=\/)/gi, (whole, host) => {
    const knownCdn = secureCdnHosts.has(host.toLowerCase())
    if (!knownCdn && (whole.startsWith('http:') || !declaredHosts.has(host.toLowerCase())))
      return whole
    upgrades.add('https://' + host.toLowerCase())
    return 'https://' + host
  })
  return { text: result, origins: [...upgrades].sort() }
}
