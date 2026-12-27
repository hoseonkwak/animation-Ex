import { createRemoteJWKSet, jwtVerify } from 'jose'

const jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const lifetime = 30 * 86400
const session = '__Host-kwak_library'
const challenge = '__Host-kwak_google'
const cookie = (name: string, value: string, age: number) =>
  name + '=' + value + '; Path=/; Max-Age=' + age + '; Secure; HttpOnly; SameSite=Lax'
function read(request: Request, name: string) {
  return request.headers
    .get('cookie')
    ?.split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + '='))
    ?.slice(name.length + 1)
}
async function hash(input: string) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(data), (v) => v.toString(16).padStart(2, '0')).join('')
}
async function googleOwner(token: string, clientId: string, nonce: string) {
  const { payload } = await jwtVerify(token, jwks, {
    issuer: ['accounts.google.com', 'https://accounts.google.com'],
    audience: clientId,
    algorithms: ['RS256'],
    requiredClaims: ['sub', 'iat', 'exp'],
    maxTokenAge: '10m',
  })
  if (!payload.sub || payload.nonce !== nonce || (payload.azp && payload.azp !== clientId))
    throw Error('INVALID_LOGIN')
  return hash('google:' + clientId + ':' + payload.sub)
}
type Item = { list: 'saved' | 'practiceLater'; slug: string }
function valid(item: unknown): item is Item {
  const x = item as Item
  return (
    !!x &&
    (x.list === 'saved' || x.list === 'practiceLater') &&
    typeof x.slug === 'string' &&
    /^[a-zA-Z0-9_-]{1,180}$/.test(x.slug)
  )
}

export async function libraryApi(
  request: Request,
  env: { DB: D1Database; GOOGLE_CLIENT_ID?: string },
  requestId: string,
) {
  const url = new URL(request.url)
  const path = url.pathname.slice('/api/v1/library'.length)
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Frame-Options': 'DENY' })
  const reply = (data: unknown, status = 200) =>
    Response.json(
      status === 200 ? { data, meta: { requestId } } : { error: { code: data, requestId } },
      { status, headers },
    )
  const db = env.DB,
    client = env.GOOGLE_CLIENT_ID
  const now = Math.floor(Date.now() / 1000)
  const post = request.method === 'POST'
  if (
    post &&
    (request.headers.get('origin') !== url.origin ||
      request.headers.get('content-type') !== 'application/json')
  )
    return reply('FORBIDDEN', 403)
  if (!post && (request.method !== 'GET' || path !== '')) return reply('NOT_FOUND', 404)
  const guest = { authenticated: false, enabled: !!client }
  if (!client) return post ? reply('NOT_CONFIGURED', 503) : reply(guest)
  const token = read(request, session)
  const id = token ? await hash(token) : ''
  if (post && path === '/challenge') {
    const nonce = crypto.randomUUID()
    headers.append('Set-Cookie', cookie(challenge, nonce, 600))
    return reply({ nonce, clientId: client })
  }
  if (post && path === '/google') {
    const nonce = read(request, challenge)
    if (!nonce) return reply('LOGIN_EXPIRED', 401)
    const input = await request.json<{ credential?: string }>().catch(() => null)
    if (typeof input?.credential !== 'string' || input.credential.length > 8192)
      return reply('BAD_REQUEST', 400)
    let owner: string
    try {
      owner = await googleOwner(input.credential, client, nonce)
    } catch {
      return reply('LOGIN_FAILED', 401)
    }
    const next = crypto.randomUUID() + crypto.randomUUID()
    await db.batch([
      db.prepare('DELETE FROM library_sessions WHERE expires<=?').bind(now),
      db.prepare('DELETE FROM library_sessions WHERE token_hash=?').bind(id),
      db
        .prepare('INSERT INTO library_sessions VALUES(?,?,?)')
        .bind(await hash(next), owner, now + lifetime),
    ])
    headers.append('Set-Cookie', cookie(challenge, '', 0))
    headers.append('Set-Cookie', cookie(session, next, lifetime))
    return reply({ authenticated: true })
  }
  const user = id
    ? await db
        .prepare('SELECT owner FROM library_sessions WHERE token_hash=? AND expires>?')
        .bind(id, now)
        .first<{ owner: string }>()
    : null
  if (!user) return post ? reply('SESSION_EXPIRED', 401) : reply(guest)
  const csrf = await hash('csrf:' + id)
  if (!post) {
    const { results } = await db
      .prepare(
        'SELECT list,slug,saved_at AS savedAt FROM library_items WHERE owner=? ORDER BY saved_at DESC,slug',
      )
      .bind(user.owner)
      .all()
    return reply({ enabled: true, authenticated: true, csrf, items: results })
  }
  if (request.headers.get('x-library-token') !== csrf) return reply('SESSION_CHANGED', 403)
  if (path === '/logout') {
    await db.prepare('DELETE FROM library_sessions WHERE token_hash=?').bind(id).run()
    headers.append('Set-Cookie', cookie(session, '', 0))
    return reply(guest)
  }
  if (path !== '/items') return reply('NOT_FOUND', 404)
  const input = await request.json<{ items?: Item[]; add?: boolean }>().catch(() => null)
  if (
    typeof input?.add !== 'boolean' ||
    !Array.isArray(input.items) ||
    !input.items.length ||
    input.items.length > 50 ||
    !input.items.every(valid)
  )
    return reply('BAD_REQUEST', 400)
  const upsert = db.prepare(
    "INSERT OR IGNORE INTO library_items(owner,list,slug,saved_at) SELECT ?,?,slug,? FROM animation_entries WHERE slug=? AND status='published'",
  )
  const remove = db.prepare('DELETE FROM library_items WHERE owner=? AND list=? AND slug=?')
  const time = new Date().toISOString()
  const changed = await db.batch(
    input.items.map((x) =>
      input.add
        ? upsert.bind(user.owner, x.list, time, x.slug)
        : remove.bind(user.owner, x.list, x.slug),
    ),
  )
  return reply({ changed: changed.reduce((sum, r) => sum + r.meta.changes, 0) })
}
