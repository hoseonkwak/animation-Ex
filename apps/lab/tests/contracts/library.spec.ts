// @vitest-environment node
import { it, expect, vi } from 'vitest'
import { generateKeyPair, SignJWT } from 'jose'
import { libraryApi } from '../../server/library'
import { createMigratedDatabase } from './database'
const keys = vi.hoisted(() => ({ key: null as CryptoKey | null }))
vi.mock('jose', async (importOriginal) => ({
  ...(await importOriginal<typeof import('jose')>()),
  createRemoteJWKSet: () => async () => keys.key,
}))
const origin = 'https://example.test'
it('Google 계정별 동기화, 세션 격리와 로그아웃', async () => {
  const { sqlite, d1 } = createMigratedDatabase()
  try {
    const pair = await generateKeyPair('RS256')
    keys.key = pair.publicKey
    const env = { DB: d1, GOOGLE_CLIENT_ID: 'client' }
    function api(path = '', cookie = '', body?: unknown, csrf = '', source = origin) {
      return libraryApi(
        new Request(origin + '/api/v1/library' + path, {
          method: body ? 'POST' : 'GET',
          headers: {
            cookie,
            origin: source,
            'Content-Type': 'application/json',
            'X-Library-Token': csrf,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
        env,
        'test',
      )
    }
    const snapshot = async (cookie: string) => (await (await api('', cookie)).json()).data
    async function login(sub: string) {
      const challenge = await api('/challenge', '', {})
      const {
        data: { nonce },
      } = await challenge.json()
      const cookie = challenge.headers.get('set-cookie')!.split(';')[0]!
      const sign = (aud: string, n: string) =>
        new SignJWT({ nonce: n })
          .setProtectedHeader({ alg: 'RS256' })
          .setIssuer('https://accounts.google.com')
          .setAudience(aud)
          .setSubject(sub)
          .setIssuedAt()
          .setExpirationTime('5m')
          .sign(pair.privateKey)
      expect(
        (await api('/google', cookie, { credential: await sign('wrong', nonce) })).status,
      ).toBe(401)
      expect(
        (await api('/google', cookie, { credential: await sign('client', 'wrong') })).status,
      ).toBe(401)
      const result = await api('/google', cookie, { credential: await sign('client', nonce) })
      expect(result.status).toBe(200)
      const session = result.headers
        .getSetCookie()
        .find((s) => s.startsWith('__Host-kwak_library='))!
      expect(session).toContain('Secure; HttpOnly; SameSite=Lax')
      return session.split(';')[0]!
    }
    const a = await login('alice'),
      b = await login('alice'),
      c = await login('bob')
    const { slug } = sqlite
      .prepare("SELECT slug FROM animation_entries WHERE status='published' LIMIT 1")
      .get()!
    const body = {
      add: true,
      items: [
        { list: 'saved', slug },
        { list: 'practiceLater', slug },
        { list: 'saved', slug: 'absent' },
      ],
    }
    const { csrf } = await snapshot(a)
    expect((await api('/items', a, body, csrf, 'https://other.test')).status).toBe(403)
    expect((await api('/items', c, body, csrf)).status).toBe(403)
    for (let i = 0; i < 2; i++) expect((await api('/items', a, body, csrf)).status).toBe(200)
    expect((await snapshot(b)).items).toHaveLength(2)
    expect((await snapshot(c)).items).toHaveLength(0)
    expect((await api('/items', b, { ...body, add: false }, (await snapshot(b)).csrf)).status).toBe(
      200,
    )
    expect((await snapshot(a)).items).toHaveLength(0)
    await api('/logout', a, {}, csrf)
    expect((await snapshot(a)).authenticated).toBe(false)
    expect((await api('/items', a, body, csrf)).status).toBe(401)
    expect((await snapshot(b)).authenticated).toBe(true)
  } finally {
    sqlite.close()
  }
})
