import { resourceUrl, type PracticeResources } from './resources'

export interface ReferenceAsset {
  kind: keyof PracticeResources
  url: string
  label: string
  local: boolean
  builtin: 'gsap' | 'scroll' | 'smoother' | undefined
}
export interface ReferenceInventory {
  assets: ReferenceAsset[]
  partial: boolean
}

function describe(url: URL, kind: ReferenceAsset['kind']) {
  const name = url.pathname.split('/').pop() || url.hostname
  const version =
    kind !== 'images' &&
    url.pathname.match(
      /(?:@|\/v?|[-.])([0-9]+(?:\.[0-9]+){0,3})(?=\/|(?:\.min)?\.(?:js|css)$)/i,
    )?.[1]
  const builtin =
    kind !== 'scripts'
      ? undefined
      : /^gsap(?:\.min)?\.js$/i.test(name)
        ? ('gsap' as const)
        : /^scrolltrigger(?:\.min)?\.js$/i.test(name)
          ? ('scroll' as const)
          : /^scrollsmoother(?:\.min)?\.js$/i.test(name)
            ? ('smoother' as const)
            : undefined
  return { label: name + (version ? ' · 경로 표기 ' + version : ''), builtin }
}

// Never request URLs found in this parser. Only the existing source viewer reads local files.
export function inspectReference(
  sources: Map<string, string>,
  documentUrl: string,
): ReferenceInventory {
  const base = new URL(documentUrl)
  const directory = new URL('.', base).pathname
  const found = new Map<string, ReferenceAsset>()
  let partial = false
  function add(kind: ReferenceAsset['kind'], value: string | null, source: string) {
    if (!value || /^(#|data:|blob:)/i.test(value.trim())) return
    try {
      const url = new URL(value, source)
      const local = url.origin === base.origin
      if (local && !url.pathname.startsWith(directory)) {
        partial = true
        return
      }
      const href = local ? url.href : resourceUrl(url.href)
      if (found.size >= 80) {
        partial = true
        return
      }
      found.set(kind + href, { kind, url: href, local, ...describe(url, kind) })
    } catch {
      partial = true
    }
  }
  function css(text: string, source: string) {
    for (const m of text.matchAll(
      /@import\s+(?:url\(\s*)?["']?([^"'\s;)]+)|url\(\s*["']?([^"')\s]+)/gi,
    )) {
      if (m[1]) add('styles', m[1], source)
      else if (m[2] && !/\.(?:woff2?|ttf|otf|eot)(?:[?#]|$)/i.test(m[2]))
        add('images', m[2], source)
    }
  }
  function js(text: string, source: string) {
    for (const m of text.matchAll(
      /["']((?:https:\/\/|\.\.?\/)[^"'\s<>]+?\.(?:png|jpe?g|svg|webp|gif|avif)(?:\?[^"'\s<>]*)?)["']/gi,
    ))
      add('images', m[1]!, source)
  }
  for (const [source, text] of sources) {
    if (source === documentUrl) {
      const template = document.createElement('template')
      template.innerHTML = text
      for (const el of template.content.querySelectorAll(
        'script,link[rel="stylesheet"],img,image,style,[style]',
      )) {
        if (el.tagName === 'SCRIPT') {
          if (el.hasAttribute('src')) add('scripts', el.getAttribute('src'), source)
          else js(el.textContent ?? '', source)
        } else if (el.tagName === 'LINK') add('styles', el.getAttribute('href'), source)
        else if (el.tagName === 'STYLE') css(el.textContent ?? '', source)
        else if (el.matches('img,image'))
          add('images', el.getAttribute('src') ?? el.getAttribute('href'), source)
        if (el.hasAttribute('style')) css(el.getAttribute('style')!, source)
      }
    } else if (/\.css$/i.test(source)) css(text, source)
    else js(text, source)
  }
  return { assets: [...found.values()], partial }
}
