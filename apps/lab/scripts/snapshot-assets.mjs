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

export function resolveStylesheetUrls(text, base) {
  return text.replace(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi, (whole, value) => {
    if (/^(#|data:|blob:|var\(|env\()/i.test(value)) return whole
    try {
      return 'url("' + new URL(value, base).href + '")'
    } catch {
      return whole
    }
  })
}

export function rewriteSnapshotAssets(text, assets, prefix, dynamicOrigins = []) {
  for (const asset of assets)
    if (asset.path) {
      const replacement = prefix + asset.path + new URL(asset.sourceUrl).hash
      text = text.replaceAll(asset.sourceUrl, replacement)
      text = text.replaceAll(asset.sourceUrl.replaceAll('&', '&amp;'), replacement)
      if (asset.sourceUrl.startsWith('https://'))
        text = text.replaceAll(asset.sourceUrl.slice(6), replacement)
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
export function upgradeResourceTransport(text, allowedOrigins = []) {
  const declaredHosts = new Set(
    allowedOrigins
      .filter((origin) => /^https:\/\/[a-z0-9.-]+$/i.test(origin))
      .map((origin) => new URL(origin).hostname),
  )
  const upgrades = new Set()
  const result = text.replace(/(?<![:\w])(?:http:)?\/\/([a-z0-9.-]+)(?=\/)/gi, (whole, host) => {
    const knownCdn = secureCdnHosts.has(host.toLowerCase())
    if (!knownCdn && (whole.startsWith('http:') || !declaredHosts.has(host.toLowerCase())))
      return whole
    upgrades.add('https://' + host.toLowerCase())
    return 'https://' + host
  })
  return { text: result, origins: [...upgrades].sort() }
}
