import { parse, serialize } from 'parse5'

const attribute = (node, name) => node?.attrs?.find((x) => x.name === name)?.value
const find = (root, predicate) => {
  if (predicate(root)) return root
  for (const child of root.childNodes ?? []) {
    const match = find(child, predicate)
    if (match) return match
  }
  return null
}
const platformHost = (hostname) =>
  /(^|\.)(codepen\.io|cdpn\.io|codepen\.dev|codepenusercontent\.com)$/.test(hostname)

export function legacyPreviewUrl(embedUrl) {
  const url = new URL(embedUrl)
  const parts = url.pathname.split('/').filter(Boolean)
  const index = parts.indexOf('embed')
  if (
    url.origin !== 'https://codepen.io' ||
    index < 1 ||
    index !== parts.length - 2 ||
    !/^[\w-]+$/.test(parts[index - 1]) ||
    !/^[\w-]+$/.test(parts[index + 1])
  )
    throw new Error('INVALID_PEN_REFERENCE')
  return `https://cdpn.io/${parts[index - 1]}/fullpage/${parts[index + 1]}?anon=true&view=`
}

export function legacyRedirectUrl(current, location) {
  const next = new URL(location, current)
  if (next.origin !== 'https://cdpn.io' || !/^\/[\w-]+\/fullpage\/[\w-]+$/.test(next.pathname))
    throw new Error('COMPILED_REDIRECT_OUTSIDE_PUBLIC_PREVIEW')
  return next.href
}

// Independent replacement for CodePen's injected loop watchdog. Keep guards in
// the author's compiled JS; never replace shouldStopExecution with a no-op.
export const loopGuard = `(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();`

// Opaque sandbox frames cannot use persistent origin storage. Supply an
// isolated, bounded in-memory fallback only when native storage is denied.
export const storageGuard = `(()=>{for(const name of ['localStorage','sessionStorage']){try{void globalThis[name].length;continue}catch{}const values=new Map();const storage={get length(){return values.size},key(index){return [...values.keys()][index]??null},getItem(key){return values.get(String(key))??null},setItem(key,value){key=String(key);value=String(value);if(value.length>1048576||(!values.has(key)&&values.size>=128))throw new DOMException('Preview storage limit','QuotaExceededError');values.set(key,value)},removeItem(key){values.delete(String(key))},clear(){values.clear()}};Object.defineProperty(globalThis,name,{value:storage,configurable:true})}})();`

export function extractLegacyPreview(wrapper, expectedPenId, requestUrl) {
  const outer = parse(wrapper)
  const frame = find(
    outer,
    (node) =>
      node.tagName === 'iframe' &&
      (attribute(node, 'class') ?? '').split(/\s+/).includes('result-iframe') &&
      attribute(node, 'srcdoc'),
  )
  if (!frame) throw new Error('COMPILED_SRCDOC_MISSING')
  const compiled = attribute(frame, 'srcdoc')
  const document = parse(compiled)
  const canonical = find(
    document,
    (node) => node.tagName === 'link' && attribute(node, 'rel') === 'canonical',
  )
  const canonicalUrl = attribute(canonical, 'href')
  let aliasEvidence = null
  if (canonicalUrl && requestUrl) {
    const requested = new URL(requestUrl)
    const resolved = new URL(canonicalUrl)
    const requestParts = requested.pathname.split('/').filter(Boolean)
    const resolvedParts = resolved.pathname.split('/').filter(Boolean)
    const targetId = resolvedParts.at(-1)
    if (
      requested.origin === 'https://cdpn.io' &&
      requestParts[1] === 'fullpage' &&
      requestParts[2] === expectedPenId &&
      /^[A-Za-z0-9]{5,8}$/.test(expectedPenId) &&
      resolved.origin === 'https://codepen.io' &&
      resolvedParts.at(-2) === 'pen' &&
      requestParts[0].toLowerCase() === resolvedParts.at(-3)?.toLowerCase() &&
      /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(targetId)
    ) {
      aliasEvidence = {
        method: 'public-preview-canonical',
        requestUrl,
        fromPenId: expectedPenId,
        toPenId: targetId,
        canonicalUrl,
      }
    }
  }
  if (
    !canonicalUrl ||
    new URL(canonicalUrl).origin !== 'https://codepen.io' ||
    (new URL(canonicalUrl).pathname.split('/').at(-1) !== expectedPenId && !aliasEvidence)
  )
    throw new Error('COMPILED_PEN_IDENTITY_MISMATCH')
  if (!find(document, (node) => node.tagName === 'body')) throw new Error('COMPILED_BODY_MISSING')
  const body = find(document, (node) => node.tagName === 'body')
  const authorMarkup = (body.childNodes ?? []).some((node) => node.tagName || node.value?.trim())
  const authorStyles = find(
    document,
    (node) => node.tagName === 'style' && node.childNodes?.some((text) => text.value?.trim()),
  )
  const authorScript = find(
    document,
    (node) =>
      node.tagName === 'script' &&
      attribute(node, 'id') === 'rendered-js' &&
      node.childNodes?.some((text) => text.value?.replace(/\/\/#[^\n]*/g, '').trim()),
  )
  if (!authorMarkup && !authorStyles && !authorScript) throw new Error('COMPILED_AUTHOR_CODE_EMPTY')
  const clean = (node) => {
    node.childNodes = (node.childNodes ?? []).filter((child) => {
      const src = attribute(child, 'src')
      if (
        child.tagName === 'script' &&
        src &&
        /^https:\/\/cpwebassets\.codepen\.io\/assets\/common\/stopExecutionOnTimeout-[\w-]+\.js$/.test(
          src,
        )
      )
        return false
      const rel = attribute(child, 'rel')
      const href = attribute(child, 'href')
      if (
        child.tagName === 'link' &&
        ['icon', 'apple-touch-icon', 'mask-icon'].includes(rel) &&
        href &&
        platformHost(new URL(href, canonicalUrl).hostname)
      )
        return false
      return true
    })
    for (const child of node.childNodes) clean(child)
  }
  clean(document)
  const head = find(document, (node) => node.tagName === 'head')
  const needsStorage = /\b(?:localStorage|sessionStorage)\b/.test(compiled)
  const guard = parse(`<script>${loopGuard}${needsStorage ? storageGuard : ''}</script>`)
    .childNodes.find((x) => x.tagName === 'html')
    .childNodes.find((x) => x.tagName === 'head').childNodes[0]
  guard.parentNode = head
  head.childNodes.unshift(guard)
  const html = serialize(document)
  const origins = new Set()
  const collect = (node) => {
    for (const field of node.attrs ?? []) {
      if (!['src', 'href', 'poster'].includes(field.name)) continue
      try {
        const url = new URL(field.value, canonicalUrl)
        if (url.protocol === 'https:' && !platformHost(url.hostname)) origins.add(url.origin)
      } catch {
        /* Non-resource attributes do not become network permissions. */
      }
    }
    for (const child of node.childNodes ?? []) collect(child)
  }
  collect(document)
  for (const match of html.matchAll(/https?:\/\/[^\s"'<>\\)]+/g)) {
    try {
      const url = new URL(match[0])
      if (!platformHost(url.hostname)) origins.add(url.origin)
    } catch {
      /* Invalid strings are checked during actual execution. */
    }
  }
  return {
    html,
    canonicalUrl,
    ...(aliasEvidence ? { aliasEvidence } : {}),
    origins: [...origins].sort(),
    compiledBytes: compiled.length,
    normalizationVersion: needsStorage
      ? 'legacy-public-srcdoc-with-bounded-loop-and-memory-storage-v2'
      : 'legacy-public-srcdoc-with-bounded-loop-guard-v1',
  }
}

export function extractLegacyDependency(wrapper, expectedPenId, extension, requestUrl) {
  const compiled = extractLegacyPreview(wrapper, expectedPenId, requestUrl)
  const document = parse(compiled.html)
  const parts = []
  const visit = (node) => {
    if (
      (extension === '.js' &&
        node.tagName === 'script' &&
        attribute(node, 'id') === 'rendered-js') ||
      (extension === '.css' && node.tagName === 'style')
    ) {
      parts.push((node.childNodes ?? []).map((child) => child.value ?? '').join(''))
    }
    for (const child of node.childNodes ?? []) visit(child)
  }
  visit(document)
  if (!parts.some((text) => text.trim())) throw new Error('COMPILED_DEPENDENCY_EMPTY')
  return { ...compiled, code: (extension === '.js' ? loopGuard + '\n' : '') + parts.join('\n') }
}
