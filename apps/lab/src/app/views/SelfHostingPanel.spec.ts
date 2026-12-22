import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import SelfHostingPanel from './SelfHostingPanel.vue'
describe('자체 실행 자동 변환 관리자 안내', () => {
  it('발견·검증·배포·공개와 보류 사유를 구분해 표시한다', async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        data: {
          counts: { queued: 3, blocked: 1, published: 2 },
          pipeline: [
            {
              id: 'a',
              startedAt: '2026-12-22T00:00:00Z',
              name: 'Editorial',
              trigger: 'schedule',
              accepted: 12,
              published: 3,
              blocked: 2,
              hidden: 1,
            },
          ],
          items: [
            {
              id: 'c1',
              slug: 's1',
              title: '접근 제한 예제',
              entryStatus: 'draft',
              state: 'blocked',
              attempts: 1,
              failureCode: 'PUBLIC_RAW_ACCESS_REQUIRED',
              updatedAt: '2026-12-09',
            },
          ],
        },
      }),
    )
    vi.stubGlobal('fetch', fetch)
    try {
      const w = mount(SelfHostingPanel)
      await flushPromises()
      expect(
        w
          .findAll('.pipeline-summary tbody td')
          .map((cell) => cell.text())
          .slice(1),
      ).toEqual(['Editorial', '12', '3', '2', '1', '6'])
      expect(w.text()).toContain('접근 제한 예제')
      expect(w.text()).toContain('PUBLIC_RAW_ACCESS_REQUIRED')
      expect(w.text()).toContain('배포를 마친 뒤 공개')
      expect(w.text()).toMatch(/변환 대기\s+3/)
      expect(w.text()).toMatch(/자체 실행 공개\s+2/)
      await w.get('button').trigger('click')
      await flushPromises()
      expect(fetch).toHaveBeenCalledTimes(2)
      w.unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
