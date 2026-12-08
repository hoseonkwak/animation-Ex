export type RuntimeEntryDocument = 'index' | 'directory'

export function detectRuntimeEntryDocument(
  slug: string,
  version: string,
  html: string,
): RuntimeEntryDocument {
  const firstBase = html.match(/<base\b[^>]*\bhref\s*=\s*(['"])(.*?)\1/i)?.[2]
  return firstBase === `/runtime/${slug}/${version}/` ? 'directory' : 'index'
}

export function runtimeDocumentPath(
  slug: string,
  version: string,
  entryDocument?: RuntimeEntryDocument,
) {
  return `/runtime/${slug}/${version}/${entryDocument === 'directory' ? '' : 'index.html'}`
}
