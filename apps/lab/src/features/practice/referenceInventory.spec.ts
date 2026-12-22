// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ReferenceCode from './ReferenceCode.vue'
import { inspectReference } from './referenceInventory'

const page = 'https://lab.example/runtime/test/version/index.html'

describe('참고 코드 리소스 분석', () => {
  it('패널을 열면 실행 패키지의 CSS만 읽고 발견한 이미지와 외부 스크립트는 요청하지 않는다', async () => {
    const directory = location.origin + '/runtime/gsap/example/'
    const fetcher = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          '<link rel="stylesheet" href="styles.css"><script src="https://external.invalid/blocked.js"></script>',
        ),
      )
      .mockResolvedValueOnce(
        new Response('div{background:url(https://external.invalid/image.png)}'),
      )
    const component = mount(ReferenceCode, {
      props: { runtimeUrl: directory },
      global: { stubs: { CodeEditor: true } },
    })
    try {
      await flushPromises()
      expect(fetcher).toHaveBeenCalledTimes(1)
      await component.setProps({ inspect: true })
      await flushPromises()
      expect(fetcher.mock.calls.map(([url]) => url)).toEqual([directory, directory + 'styles.css'])
      expect(component.emitted('inventory')?.at(-1)?.[0]).toMatchObject({
        partial: false,
        assets: [
          { local: true },
          { url: 'https://external.invalid/blocked.js' },
          { url: 'https://external.invalid/image.png' },
        ],
      })
    } finally {
      component.unmount()
      fetcher.mockRestore()
    }
  })
  it('로컬 파일과 외부 주소를 분리하고 CDN 경로의 버전과 내장 대안을 표시한다', () => {
    const spy = vi.spyOn(globalThis, 'fetch')
    try {
      const inventory = inspectReference(
        new Map([
          [
            page,
            '<script src="https://unpkg.com/gsap@3/dist/gsap.min.js"></script><script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js"></script><link rel="stylesheet" href="./assets/main.css"><img src="https://images.test/pic.png"><script src="app.js"></script>',
          ],
          [
            new URL('assets/main.css', page).href,
            'body{background:url(../tile.png)} .x{background:url("https://images.test/pic.png")}',
          ],
          [new URL('app.js', page).href, 'image.src="https://images.test/photo.webp"'],
        ]),
        page,
      )
      expect(inventory.assets[0]).toMatchObject({
        builtin: 'gsap',
        local: false,
        label: 'gsap.min.js · 경로 표기 3',
      })
      expect(inventory.assets[1]?.label).toContain('3.7.1')
      expect(inventory.assets).toContainEqual(
        expect.objectContaining({
          kind: 'images',
          local: true,
          url: new URL('tile.png', page).href,
        }),
      )
      expect(inventory.assets.filter((x) => x.kind === 'images')).toHaveLength(3)
      expect(inventory.partial).toBe(false)
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })
  it('실행하거나 외부 승인을 요청할 수 없는 주소를 제외한다', () => {
    const result = inspectReference(
      new Map([
        [
          page,
          '<script src="javascript:void(0)"></script><img src="/admin"><img src="data:image/png;base64,AAAA"><style>body{background:url(http://x.test/tile.png)}</style>',
        ],
      ]),
      page,
    )
    expect(result).toEqual({ assets: [], partial: true })
  })
})
