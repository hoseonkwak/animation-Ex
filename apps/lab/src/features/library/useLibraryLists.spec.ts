import { expect, it, vi } from 'vitest'
import { useLibraryLists } from './useLibraryLists'
it('Google 로그인 뒤 브라우저 목록은 선택적으로 합치며 로그아웃하면 원래 목록으로 돌아간다', async () => {
  const key = 'kwak-motion:saved:v1'
  const original = JSON.stringify([{ slug: 'local', savedAt: '2026-01-01' }])
  localStorage.setItem(key, original)
  let signed = false
  const items = [{ list: 'saved', slug: 'remote', savedAt: '2026-01-02' }]
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url.endsWith('/google')) signed = true
    if (url.endsWith('/logout')) signed = false
    if (url.endsWith('/items')) {
      expect(options.headers).toMatchObject({ 'X-Library-Token': 'csrf' })
      const body = JSON.parse(String(options.body))
      expect(body.items).toEqual([{ list: 'saved', slug: 'local' }])
      items.push({ ...body.items[0], savedAt: '2026-01-03' })
    }
    return Response.json({
      data: { enabled: true, authenticated: signed, items, csrf: signed ? 'csrf' : '' },
    })
  })
  try {
    const lib = useLibraryLists()
    await lib.refresh()
    expect(lib.has('saved', 'local')).toBe(true)
    await Promise.all([lib.refresh(), lib.login('token')])
    expect(lib.has('saved', 'remote')).toBe(true)
    expect(lib.has('saved', 'local')).toBe(false)
    await lib.importLocal()
    expect(lib.savedCount.value).toBe(2)
    expect(lib.pending.value).toEqual([])
    await lib.logout()
    expect(lib.has('saved', 'remote')).toBe(false)
    expect(localStorage.getItem(key)).toBe(original)
  } finally {
    vi.unstubAllGlobals()
    localStorage.removeItem(key)
  }
})
