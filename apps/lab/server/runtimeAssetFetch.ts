/** ASSETS applies HTML canonicalization even to binding requests. Follow only
 * the two canonical directory spellings for this exact runtime index. This is
 * an internal binding request, never global fetch; callers retain DB, allowlist,
 * CSP and (for publication) the final byte/SHA gates. */
export async function fetchRuntimeAsset(
  assets: Pick<Fetcher, 'fetch'>,
  request: Request,
): Promise<Response> {
  const initial = new URL(request.url)
  if (!/^\/runtime\/[a-z0-9-]{1,120}\/[A-Za-z0-9_-]{1,100}\/index\.html$/.test(initial.pathname))
    return assets.fetch(request)
  const directory = initial.pathname.slice(0, -'index.html'.length),
    allowed = new Set([directory, directory.slice(0, -1)]),
    seen = new Set([initial.href])
  let current = initial
  for (let hops = 0; hops <= 2; hops++) {
    const response = await assets.fetch(
      new Request(current, { method: request.method, redirect: 'manual' }),
    )
    if (![307, 308].includes(response.status)) return response
    const location = response.headers.get('Location')
    let next: URL
    try {
      next = new URL(location ?? '', current)
    } catch {
      await response.body?.cancel()
      return new Response(null, { status: 404 })
    }
    const safe =
      location &&
      initial.href === initial.origin + initial.pathname &&
      !initial.search &&
      !initial.hash &&
      hops < 2 &&
      next.origin === initial.origin &&
      next.href === next.origin + next.pathname &&
      !next.username &&
      !next.password &&
      !next.search &&
      !next.hash &&
      allowed.has(next.pathname) &&
      !seen.has(next.href)
    await response.body?.cancel()
    if (!safe) return new Response(null, { status: 404 })
    seen.add(next.href)
    current = next
  }
  return new Response(null, { status: 404 })
}
