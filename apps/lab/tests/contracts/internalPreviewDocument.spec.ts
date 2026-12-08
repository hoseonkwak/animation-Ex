// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { internalPreview, serveInternalPreview } from '../../server/internalPreview'
import { createMigratedDatabase } from './database'
import {
  detectRuntimeEntryDocument,
  runtimeDocumentPath,
} from '../../src/shared/internalPreviewDocument'
vi.mock('../../server/internalPreviewCatalog.json', () => ({
  default: {
    'gsap-basic-tween': {
      version: 'directory-v1',
      canonicalUrl: 'https://codepen.io/hoseonkwak/pen/LEVeYQO',
      entryDocument: 'directory',
      origins: [],
      files: ['/index.html', '/main.js'],
    },
  },
}))
vi.mock('../../server/reconstructedPreviewCatalog.json', () => ({ default: {} }))
describe('동일 문서 fragment를 위한 runtime 폴더 진입', () => {
  it('실제 첫 base와 일치할 때만 폴더 주소를 선택한다', () => {
    expect(detectRuntimeEntryDocument('example', 'v1', '<base href="/runtime/example/v1/">')).toBe(
      'directory',
    )
    expect(
      detectRuntimeEntryDocument('example', 'v1', '<base href="/runtime/example/v1/index.html">'),
    ).toBe('index')
    expect(
      detectRuntimeEntryDocument('example', 'v1', '<base href="https://external.test/">'),
    ).toBe('index')
    expect(runtimeDocumentPath('example', 'v1')).toBe('/runtime/example/v1/index.html')
    expect(
      internalPreview('gsap-basic-tween', 'https://codepen.io/hoseonkwak/pen/LEVeYQO')?.runtimeUrl,
    ).toBe('/runtime/gsap-basic-tween/directory-v1/')
  })
  it('redirect나 HTML 변형 없이 index 바이트를 제공하며 기존 공개·파일·CSP 제한을 지킨다', async () => {
    const { sqlite, d1 } = createMigratedDatabase()
    const bytes = readFileSync(
      'public/runtime/bulk-01m7a6pj1t7wswdzk02b1wt4vd/2467a7eb4147fe3dfb5a/index.html',
    )
    const fetch = vi.fn(
      async (request: Request) =>
        new Response(request.method === 'HEAD' ? null : bytes, {
          headers: { 'content-type': 'text/html' },
        }),
    )
    const get = (path: string, method = 'GET') =>
      serveInternalPreview(new Request('http://localhost' + path, { method }), d1, {
        fetch,
      } as never)
    try {
      const directory = '/runtime/gsap-basic-tween/directory-v1/'
      const result = await get(directory)
      expect(result.status).toBe(200)
      expect(Buffer.from(await result.arrayBuffer())).toEqual(bytes)
      expect(fetch.mock.calls[0][0].url).toBe('http://localhost' + directory + 'index.html')
      expect(result.headers.get('location')).toBeNull()
      expect(result.headers.get('content-security-policy')).toContain('sandbox allow-scripts;')
      expect(result.headers.get('content-security-policy')).not.toContain('allow-same-origin')
      expect((await get(directory + 'index.html')).status).toBe(200)
      expect((await get(directory, 'HEAD')).status).toBe(200)
      expect((await get(directory + 'missing.js')).status).toBe(404)
      expect((await get(directory, 'POST')).status).toBe(405)
      expect((await get(directory.replace('directory-v1', 'wrong'))).status).toBe(404)
      sqlite
        .prepare(
          "UPDATE animation_entries SET status='unpublished',published_at=NULL WHERE slug='gsap-basic-tween'",
        )
        .run()
      expect((await get(directory)).status).toBe(404)
      expect((await get(directory + 'index.html')).status).toBe(404)
    } finally {
      sqlite.close()
    }
  })
})
