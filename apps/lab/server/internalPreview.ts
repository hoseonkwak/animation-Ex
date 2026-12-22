import { fetchRuntimeAsset } from './runtimeAssetFetch'
import {
  runtimeDocumentPath,
  type RuntimeEntryDocument,
} from '../src/shared/internalPreviewDocument'
import catalogData from './internalPreviewCatalog.json'
import reconstructionData from './reconstructedPreviewCatalog.json'
import automatedData from './automatedPreviewCatalog.json'
import rebuilt from './rebuiltPreviewCatalog.json'
import type { ReconstructionInfo } from '../src/shared/examples'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy'

interface Snapshot {
  displayKind?: 'static' | 'interactive'
  entryDocument?: RuntimeEntryDocument
  reconstruction?: ReconstructionInfo
  version: string
  canonicalUrl: string
  origins: string[]
  files: string[]
}
const catalog: Record<string, Snapshot> = {
  ...(rebuilt as Record<string, Snapshot>),
  ...(automatedData as Record<string, Snapshot>),
  ...(reconstructionData as Record<string, Snapshot>),
  ...(catalogData as Record<string, Snapshot>),
}

function isAutomated(slug: string) {
  return (
    (Object.hasOwn(automatedData, slug) || Object.hasOwn(rebuilt, slug)) &&
    !Object.hasOwn(catalogData, slug) &&
    !Object.hasOwn(reconstructionData, slug)
  )
}

export function internalPreview(
  slug: string,
  canonicalUrl: string,
  publishedAutomaticVersion?: string | null,
) {
  const snapshot = catalog[slug]
  return snapshot?.canonicalUrl === canonicalUrl &&
    (!isAutomated(slug) || snapshot.version === publishedAutomaticVersion)
    ? {
        runtimeUrl: runtimeDocumentPath(slug, snapshot.version, snapshot.entryDocument),
        version: snapshot.version,
        ...(snapshot.displayKind ? { displayKind: snapshot.displayKind } : {}),
        ...(snapshot.reconstruction ? { reconstruction: snapshot.reconstruction } : {}),
      }
    : null
}

export function internalCodeFiles(
  slug: string,
  canonicalUrl: string,
  automaticVersion?: string | null,
) {
  if (!internalPreview(slug, canonicalUrl, automaticVersion)) return null
  const snapshot = catalog[slug]!
  return { version: snapshot.version, files: snapshot.files }
}

export async function serveInternalPreview(
  request: Request,
  db: D1Database,
  assets: Fetcher,
): Promise<Response> {
  const url = new URL(request.url)
  const [, , slug, version, ...parts] = url.pathname.split('/')
  const snapshot = slug ? catalog[slug] : undefined
  const requestedFile = '/' + parts.join('/')
  const directoryAlias =
    requestedFile === '/' && url.pathname.endsWith('/') && snapshot?.entryDocument === 'directory'
  const file = directoryAlias ? '/index.html' : requestedFile
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 })
  if (!snapshot || snapshot.version !== version || !snapshot.files.includes(file))
    return new Response('Not found', { status: 404 })
  const entry = await db
    .prepare(
      "SELECT e.id, json_extract(CASE WHEN json_valid(c.metadata_json) THEN c.metadata_json ELSE '{}' END, '$.selfHosting.state') AS self_hosting_state, json_extract(CASE WHEN json_valid(c.metadata_json) THEN c.metadata_json ELSE '{}' END, '$.selfHosting.version') AS self_hosting_version FROM animation_entries e JOIN sources s ON s.id = e.source_id LEFT JOIN candidates c ON c.id=e.candidate_id WHERE e.slug = ? AND e.status = 'published' AND s.canonical_url = ? LIMIT 1",
    )
    .bind(slug, snapshot.canonicalUrl)
    .first<{ id: string; self_hosting_state: string | null; self_hosting_version: string | null }>()
  if (
    entry &&
    slug &&
    isAutomated(slug) &&
    (entry.self_hosting_state !== 'published' || entry.self_hosting_version !== version)
  )
    return new Response('Not published', { status: 404 })
  if (!entry) return new Response('Unavailable', { status: 404 })
  const assetUrl = new URL(url)
  if (directoryAlias) assetUrl.pathname += 'index.html'
  const asset = await fetchRuntimeAsset(assets, new Request(assetUrl, { method: request.method }))
  if (asset.status !== 200) return new Response('Not found', { status: 404 })
  const headers = new Headers(asset.headers)
  headers.set(
    'Content-Security-Policy',
    internalPreviewPolicy(
      `${url.origin}/runtime/${slug}/${version}/`,
      snapshot.origins,
      file.endsWith('.txt'),
    ),
  )
  headers.set('Access-Control-Allow-Origin', '*')
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set('X-Content-Type-Options', 'nosniff')
  if (file.endsWith('.txt')) headers.set('Content-Type', 'text/plain; charset=utf-8')
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  headers.set('Cache-Control', 'no-store')
  return new Response(asset.body, { status: 200, headers })
}
