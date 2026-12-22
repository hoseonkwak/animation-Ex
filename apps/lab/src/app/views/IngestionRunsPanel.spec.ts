import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import IngestionRunsPanel from './IngestionRunsPanel.vue'
import type { IngestionRun } from '@/shared/admin'

const emptySuccess: IngestionRun = {
  id: 'run-empty',
  sourceName: 'WSSS',
  status: 'success',
  trigger: 'schedule',
  discoveredCount: 0,
  acceptedCount: 0,
  duplicateCount: 0,
  failedCount: 0,
  failureCode: null,
  checkpointAfter: null,
  startedAt: '2026-11-03T08:31:00.000Z',
  finishedAt: '2026-11-03T08:32:00.000Z',
}

afterEach(() => vi.useRealTimers())

describe('IngestionRunsPanel', () => {
  it('워크플로 실패와 취소를 수치 집계와 이력에서 제외하고 로그 링크를 표시한다', () => {
    const runs = ['WORKFLOW_FAILED', 'WORKFLOW_CANCELLED'].map((failureCode, i) => ({
      ...emptySuccess,
      id: 'gha-' + (123 + i) + '-1',
      status: 'failed' as const,
      failureCode,
    }))
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [...runs, { ...emptySuccess, acceptedCount: 3 }], loading: false, error: '' },
    })
    expect(wrapper.text()).toContain('실패 · 수집 수치 미확인')
    expect(wrapper.text()).toContain('취소 · 수집 수치 미확인')
    expect(wrapper.get('a[href$="/actions/runs/123"]').text()).toBe('GitHub 로그')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('신규 3')
  })
  it('주간 시각과 확장 피드 이름 및 이월량을 구분한다', () => {
    const runs = ['devto', 'cssirl', 'smashing', 'bramus'].map((id) => ({
      ...emptySuccess,
      id,
      sourceName: 'Editorial RSS',
      checkpointAfter: JSON.stringify({
        category: 'Editorial/' + id,
        metrics: { discoveredPens: 10, priorityCount: 2, deferred: 4 },
      }),
    }))
    const wrapper = mount(IngestionRunsPanel, { props: { runs, loading: false, error: '' } })
    for (const label of [
      'DEV',
      'CSS In Real Life',
      'Smashing Magazine',
      'Bram.us',
      '일요일 WSSS 10:37',
      '다음 탐색으로 이월 4',
      '부족 영역 우선 선별 2',
    ])
      expect(wrapper.text()).toContain(label)
  })
  it('0건 성공을 정상 실행으로 표시하고 당일 기록 부재를 실패로 단정하지 않는다', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-13T02:00:00.000Z'))
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [emptySuccess], loading: false, error: '' },
    })

    expect(wrapper.text()).toContain('정상 완료 · 신규 0건')
    expect(wrapper.text()).toContain('2026. 11. 03. 17:31 KST')
    expect(wrapper.text()).toContain('오늘 10:37 이후 예약 실행 기록이 아직 없습니다.')
    expect(wrapper.get('a').attributes('href')).toContain('/actions/workflows/wsss-ingestion.yml')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('오늘 예약 실행이 있으면 미실행 안내를 숨긴다', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-03T10:00:00.000Z'))
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [emptySuccess], loading: false, error: '' },
    })

    expect(wrapper.text()).not.toContain('예약 실행 기록이 아직 없습니다.')
  })

  it('Spark 실행을 WSSS와 별도 출처로 보고한다', () => {
    const spark: IngestionRun = {
      ...emptySuccess,
      id: 'spark-run',
      sourceName: 'CodePen Spark',
      acceptedCount: 38,
      discoveredCount: 38,
    }
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [spark, emptySuccess], loading: false, error: '' },
    })
    expect(wrapper.text()).toContain('CodePen Spark 최근 예약 실행')
    expect(wrapper.text()).toContain('신규 38')
    expect(
      wrapper.findAll('a').some((link) => link.attributes('href')?.includes('spark-ingestion.yml')),
    ).toBe(true)
  })

  it('보관 출처를 점검하지 않는 평일에는 WSSS 미실행 경고를 띄우지 않는다', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-09T06:00:00.000Z'))
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [emptySuccess], loading: false, error: '' },
    })
    expect(wrapper.text()).not.toContain('오늘 10:37 이후 예약 실행 기록이 아직 없습니다.')
  })

  it('호는 같아도 Pen 단위로 검사한 실제 발견·기처리 수를 표시한다', () => {
    const wrapper = mount(IngestionRunsPanel, {
      props: {
        runs: [
          {
            ...emptySuccess,
            sourceName: 'CodePen Spark',
            checkpointAfter: JSON.stringify({
              zeroReason: 'NO_UNSEEN_PENS',
              metrics: {
                issuesSeen: 10,
                discoveredPens: 59,
                alreadyProcessedPens: 59,
                pendingPens: 0,
              },
            }),
          },
        ],
        loading: false,
        error: '',
      },
    })
    expect(wrapper.text()).toContain('확인한 호 10 · 발견 Pen 59 · 이미 처리 59 · 신규 처리 대상 0')
    expect(wrapper.text()).toContain('피드의 Pen을 모두 이미 처리했습니다.')
  })

  it('새 RSS 출처도 개별 결과와 0건 원인을 보여준다', () => {
    const wrapper = mount(IngestionRunsPanel, {
      props: {
        runs: [
          {
            ...emptySuccess,
            sourceName: 'Editorial RSS',
            checkpointAfter: JSON.stringify({
              category: 'Editorial/csstricks',
              zeroReason: 'NO_CODEPEN_LINKS',
              metrics: {
                articlesSeen: 8,
                discoveredPens: 0,
                alreadyProcessedPens: 0,
                pendingPens: 0,
              },
            }),
          },
        ],
        loading: false,
        error: '',
      },
    })
    expect(wrapper.text()).toContain('CSS-Tricks 최근 예약 실행')
    expect(wrapper.text()).toContain('확인한 글 8')
    expect(wrapper.text()).toContain('확인한 글에 CodePen 예제가 없습니다.')
    expect(
      wrapper
        .findAll('a')
        .some((link) => link.attributes('href')?.includes('editorial-ingestion.yml')),
    ).toBe(true)
  })

  it('Spark 신규 0건의 원인을 checkpoint에서 표시한다', () => {
    const spark: IngestionRun = {
      ...emptySuccess,
      sourceName: 'CodePen Spark',
      checkpointAfter: JSON.stringify({ zeroReason: 'NO_NEW_ISSUES' }),
    }
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [spark], loading: false, error: '' },
    })
    expect(wrapper.text()).toContain('정상 완료 · 신규 0건')
    expect(wrapper.text()).toContain('피드에 새 호가 없습니다.')
  })

  it('첫 예약 전 수동 Spark 실행도 최근 결과와 0건 사유를 표시한다', () => {
    const spark: IngestionRun = {
      ...emptySuccess,
      id: 'spark-manual',
      sourceName: 'CodePen Spark',
      trigger: 'manual',
      checkpointAfter: JSON.stringify({ zeroReason: 'NO_NEW_ISSUES' }),
    }
    const wrapper = mount(IngestionRunsPanel, {
      props: { runs: [spark, emptySuccess], loading: false, error: '' },
    })

    expect(wrapper.text()).toContain('CodePen Spark 최근 수동 실행')
    expect(wrapper.text()).toContain('피드에 새 호가 없습니다.')
    expect(wrapper.text()).not.toContain('Spark 수집 기록이 아직 없습니다.')
  })
})
