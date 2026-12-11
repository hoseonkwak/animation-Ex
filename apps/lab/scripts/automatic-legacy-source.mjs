// Public compiled documents only. No cookies, editor API, inferred UUID or export endpoint.
import { parse } from 'parse5'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { URL } from 'node:url'

const sha = (b) => createHash('sha256').update(b).digest('hex')
const check = (ok, code) => {
  if (!ok) throw Object.assign(new Error(code), { code })
}
const attr = (n, name) => n.attrs?.find((a) => a.name === name)?.value
const nodes = (root) => {
  const out = [],
    pending = [root]
  while (pending.length) {
    const n = pending.pop()
    out.push(n)
    check(out.length <= 10000, 'LEGACY_DOCUMENT_COMPLEXITY_LIMIT')
    for (const c of [...(n.childNodes ?? [])].reverse()) pending.push(c)
  }
  return out
}
function identity(value) {
  const u = new URL(value)
  const m = u.pathname.match(/^\/(?:editor\/|team\/)?([A-Za-z0-9_-]+)\/pen\/([A-Za-z0-9-]+)$/)
  check(
    u.origin === 'https://codepen.io' && !u.search && !u.hash && !u.username && !u.password && m,
    'LEGACY_INVALID_CANONICAL',
  )
  return { creator: m[1], penId: m[2] }
}
export function automaticLegacyUrl(canonicalUrl) {
  const i = identity(canonicalUrl)
  check(/^[A-Za-z0-9]{5,8}$/.test(i.penId), 'LEGACY_INVALID_SHORT_ID')
  return `https://cdpn.io/${i.creator}/fullpage/${i.penId}?anon=true&view=`
}
export function isAutomaticLegacyUrl(value, canonicalUrl) {
  try {
    return value === automaticLegacyUrl(canonicalUrl)
  } catch {
    return false
  }
}
export function legacyPlatformNode(node) {
  const src = attr(node, 'src'),
    href = attr(node, 'href')
  const attrs = (node.attrs ?? []).map((a) => a.name)
  if (
    node.tagName === 'script' &&
    src &&
    attrs.length === 1 &&
    /^https:\/\/cpwebassets\.codepen\.io\/assets\/packs\/js\/runtime-[a-f0-9]{20}\.js$/.test(src)
  )
    return { kind: 'legacy-platform-runtime', url: src }
  if (
    node.tagName === 'link' &&
    href &&
    ['icon', 'apple-touch-icon', 'mask-icon'].includes(attr(node, 'rel')) &&
    attrs.every((a) => ['rel', 'type', 'href', 'color'].includes(a)) &&
    /^https:\/\/cpwebassets\.codepen\.io\/assets\/favicon\/[a-z-]+-[a-f0-9]{64}\.(?:png|ico|svg)$/.test(
      href,
    )
  )
    return { kind: 'legacy-platform-icon', url: href }
  return null
}
export function legacyPlatformEdits(text) {
  return nodes(parse(text, { sourceCodeLocationInfo: true })).flatMap((n) => {
    const platform = legacyPlatformNode(n),
      loc = n.sourceCodeLocation
    if (!platform || !loc) return []
    check(!(n.childNodes ?? []).some((c) => c.value?.trim()), 'LEGACY_PLATFORM_INLINE_CONTENT')
    return [
      {
        start: loc.startOffset,
        end: loc.endOffset,
        replacement: '',
        reason: 'legacy-platform-node-remove',
        ...platform,
      },
    ]
  })
}
export function parseAutomaticLegacyDocument(wrapper, canonicalUrl) {
  check(
    typeof wrapper === 'string' && Buffer.byteLength(wrapper) <= 3 * 1024 * 1024,
    'LEGACY_WRAPPER_LIMIT',
  )
  const requested = identity(canonicalUrl),
    outer = nodes(parse(wrapper))
  const frames = outer.filter((n) => n.tagName === 'iframe')
  check(
    frames.length === 1 &&
      (attr(frames[0], 'class') ?? '').split(/\s+/).includes('result-iframe') &&
      typeof attr(frames[0], 'srcdoc') === 'string' &&
      !attr(frames[0], 'src'),
    'LEGACY_RESULT_FRAME_MISSING',
  )
  const html = attr(frames[0], 'srcdoc'),
    inner = nodes(parse(html)),
    canonical = inner.filter((n) => n.tagName === 'link' && attr(n, 'rel') === 'canonical')
  check(canonical.length === 1, 'LEGACY_IDENTITY_MISMATCH')
  const resolvedCanonicalUrl = attr(canonical[0], 'href'),
    resolved = identity(resolvedCanonicalUrl)
  // anon is an explicit authorless reference, never permission to change the Pen ID.
  check(
    resolved.penId === requested.penId &&
      (requested.creator === 'anon' ||
        requested.creator.toLowerCase() === resolved.creator.toLowerCase()) &&
      resolved.creator !== 'anon',
    'LEGACY_IDENTITY_MISMATCH',
  )
  const body = inner.find((n) => n.tagName === 'body')
  check(
    body &&
      ((body.childNodes ?? []).some((n) => n.tagName || n.value?.trim()) ||
        inner.some(
          (n) =>
            (n.tagName === 'style' ||
              (n.tagName === 'script' && attr(n, 'id') === 'rendered-js')) &&
            (n.childNodes ?? []).some((c) => c.value?.trim()),
        )),
    'LEGACY_AUTHOR_CODE_EMPTY',
  )
  const platformResources = [],
    outerNodes = new Set(outer)
  for (const n of [...outer, ...inner]) {
    const p = legacyPlatformNode(n)
    if (p) platformResources.push(p)
    if (outerNodes.has(n) && n.tagName === 'link' && attr(n, 'rel') === 'stylesheet') {
      const url = attr(n, 'href')
      check(
        /^https:\/\/cpwebassets\.codepen\.io\/assets\/fullpage\/fullpage-[a-f0-9]{64}\.css$/.test(
          url ?? '',
        ),
        'LEGACY_WRAPPER_RESOURCE_UNSUPPORTED',
      )
      platformResources.push({ kind: 'legacy-wrapper-style', url })
    }
    if (outerNodes.has(n) && n.tagName === 'script')
      check(!attr(n, 'src'), 'LEGACY_WRAPPER_RESOURCE_UNSUPPORTED')
  }
  return {
    html,
    identity: {
      policy: 'official-legacy-srcdoc-v1',
      requestedCanonicalUrl: canonicalUrl,
      resolvedCanonicalUrl,
      creatorSlug: resolved.creator,
      penId: requested.penId,
      compiledSha256: sha(Buffer.from(html)),
      compiledBytes: Buffer.byteLength(html),
      wrapperSha256: sha(Buffer.from(wrapper)),
      wrapperBytes: Buffer.byteLength(wrapper),
    },
    platformResources: [...new Map(platformResources.map((r) => [r.url, r])).values()],
  }
}
export function normalizeAutomaticLegacyReference(raw, actual, canonicalUrl) {
  const parsed = parseAutomaticLegacyDocument(actual.toString('utf8'), canonicalUrl)
  check(parsed.identity.compiledSha256 === sha(raw), 'SNAPSHOT_REFERENCE_BYTES_CHANGED')
  return {
    policy: 'official-legacy-srcdoc-v1',
    exactAuthorBytes: true,
    actualSha256: sha(actual),
    normalizedActualSha256: sha(raw),
    normalizedRawSha256: sha(raw),
    identity: parsed.identity,
  }
}
