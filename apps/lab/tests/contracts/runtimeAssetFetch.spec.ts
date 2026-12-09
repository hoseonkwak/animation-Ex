// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { fetchRuntimeAsset } from '../../server/runtimeAssetFetch'
const index = 'https://assets.invalid/runtime/fixture/aaaaaaaaaaaaaaaaaaaa/index.html',
  directory = index.slice(0, -10)
const binding = (fetch: (request: Request) => Promise<Response>) => ({ fetch: vi.fn(fetch) })
describe('exact runtime index의 내부 ASSETS canonical 처리', () => {
  it('같은 버전의 두 폴더 canonical을 최대2회 거쳐서만 최종 bytes를 반환한다', async () => {
    const assets = binding(async (req) =>
      new URL(req.url).pathname.endsWith('/index.html')
        ? new Response(null, { status: 307, headers: { Location: directory.slice(0, -1) } })
        : req.url.endsWith('/')
          ? new Response('actual bytes')
          : new Response(null, { status: 307, headers: { Location: directory } }),
    )
    expect(await (await fetchRuntimeAsset(assets, new Request(index))).text()).toBe('actual bytes')
    expect(assets.fetch).toHaveBeenCalledTimes(3)
  })
  it.each([
    'https://evil.test/runtime/fixture/aaaaaaaaaaaaaaaaaaaa/',
    '/runtime/fixture/bbbbbbbbbbbbbbbbbbbb/',
    '/runtime/other/aaaaaaaaaaaaaaaaaaaa/',
    directory + '?x=1',
    directory + '?',
    directory + '#',
    directory + '#x',
    index,
  ])('위험하거나 반복되는 redirect %s 거절', async (location) => {
    const assets = binding(
      async () => new Response(null, { status: 307, headers: { Location: location } }),
    )
    expect((await fetchRuntimeAsset(assets, new Request(index))).status).toBe(404)
    expect(assets.fetch).toHaveBeenCalledTimes(1)
  })
  it('폴더 양쪽을 도는 루프를 막는다', async () => {
    const assets = binding(
      async (req) =>
        new Response(null, {
          status: 307,
          headers: { Location: req.url.endsWith('/') ? directory.slice(0, -1) : directory },
        }),
    )
    expect((await fetchRuntimeAsset(assets, new Request(index))).status).toBe(404)
    expect(assets.fetch).toHaveBeenCalledTimes(3)
  })
  it('CSS/JS의 redirect에는 index 예외를 적용하지 않는다', async () => {
    const assets = binding(
      async () => new Response(null, { status: 307, headers: { Location: directory } }),
    )
    expect(
      (await fetchRuntimeAsset(assets, new Request(index.replace('index.html', 'main.js')))).status,
    ).toBe(307)
    expect(assets.fetch).toHaveBeenCalledTimes(1)
  })
})
