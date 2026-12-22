<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import type { IngestionRun } from '@/shared/admin'

const props = defineProps<{
  runs: IngestionRun[]
  loading: boolean
  error: string
}>()
const emit = defineEmits<{ refresh: [] }>()

const clock = ref(new Date())
let clockTimer: number | undefined
const kstDay = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const kstHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const kstTimestamp = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function isWorkflowFailure(run: IngestionRun) {
  return run.failureCode === 'WORKFLOW_FAILED' || run.failureCode === 'WORKFLOW_CANCELLED'
}
const workflowFailures = computed(() => props.runs.filter(isWorkflowFailure))
const measuredRuns = computed(() => props.runs.filter((run) => !isWorkflowFailure(run)))
const scheduledRuns = computed(() =>
  measuredRuns.value.filter((run) => run.trigger === 'schedule' && run.sourceName === 'WSSS'),
)
const latestScheduled = computed(() => scheduledRuns.value[0] ?? null)
const latestSpark = computed(
  () => measuredRuns.value.find((run) => run.sourceName === 'CodePen Spark') ?? null,
)
const editorialRuns = computed(() => {
  const seen = new Set<string>()
  return measuredRuns.value.filter((run) => {
    const category = checkpointFor(run)?.category
    if (run.sourceName !== 'Editorial RSS' || typeof category !== 'string' || seen.has(category))
      return false
    seen.add(category)
    return true
  })
})
const recentRuns = computed(() => measuredRuns.value.slice(0, 7))
const todayHasNoRun = computed(() => {
  if (props.loading || props.error) return false
  if (
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(
      clock.value,
    ) !== 'Sun'
  )
    return false
  if (kstHour.format(clock.value) < '10:37') return false
  const today = kstDay.format(clock.value)
  return !props.runs.some(
    (run) =>
      run.sourceName === 'WSSS' &&
      run.trigger === 'schedule' &&
      kstDay.format(new Date(run.startedAt)) === today,
  )
})

function formatTime(value: string): string {
  return kstTimestamp.format(new Date(value))
}

function statusLabel(run: IngestionRun): string {
  if (run.status === 'success')
    return run.acceptedCount === 0 ? '정상 완료 · 신규 0건' : '정상 완료'
  if (run.status === 'partial') return '일부 실패'
  if (run.status === 'failed') return '실패'
  if (run.status === 'paused-limit') return '무료 한도로 중지'
  return '진행 중'
}

function checkpointFor(run: IngestionRun): Record<string, unknown> | null {
  try {
    return run.checkpointAfter ? (JSON.parse(run.checkpointAfter) as Record<string, unknown>) : null
  } catch {
    return null
  }
}
function sourceDisplayName(run: IngestionRun): string {
  const category = checkpointFor(run)?.category
  const labels: Record<string, string> = {
    'Editorial/codepenblog': 'CodePen Blog',
    'Editorial/csstricks': 'CSS-Tricks',
    'Editorial/codrops': 'Codrops',
    'Editorial/devto': 'DEV',
    'Editorial/cssirl': 'CSS In Real Life',
    'Editorial/bramus': 'Bram.us',
    'Editorial/smashing': 'Smashing Magazine',
  }
  return typeof category === 'string' ? (labels[category] ?? run.sourceName) : run.sourceName
}
function metricSummary(run: IngestionRun): string | null {
  const metrics = checkpointFor(run)?.metrics
  if (!metrics || typeof metrics !== 'object') return null
  const m = metrics as Record<string, unknown>
  const count = (key: string) =>
    typeof m[key] === 'number' && Number.isSafeInteger(m[key]) && (m[key] as number) >= 0
      ? m[key]
      : null
  if (count('discoveredPens') === null) return null
  return [
    count('issuesSeen') !== null
      ? '확인한 호 ' + count('issuesSeen')
      : count('articlesSeen') !== null
        ? '확인한 글 ' + count('articlesSeen')
        : null,
    count('uniquePens') !== null
      ? '발견 링크 ' + count('discoveredPens') + ' · 고유 Pen ' + count('uniquePens')
      : '발견 Pen ' + count('discoveredPens'),
    count('alreadyProcessedPens') !== null ? '이미 처리 ' + count('alreadyProcessedPens') : null,
    count('pendingPens') !== null ? '신규 처리 대상 ' + count('pendingPens') : null,
    count('priorityCount') !== null ? '부족 영역 우선 선별 ' + count('priorityCount') : null,
    count('deferred') !== null ? '다음 탐색으로 이월 ' + count('deferred') : null,
  ]
    .filter(Boolean)
    .join(' · ')
}
function zeroReasonLabel(run: IngestionRun): string | null {
  if (run.acceptedCount > 0 || !run.checkpointAfter) return null
  try {
    const checkpoint = JSON.parse(run.checkpointAfter) as { zeroReason?: string }
    if (checkpoint.zeroReason === 'NO_UNSEEN_PENS') return '피드의 Pen을 모두 이미 처리했습니다.'
    if (checkpoint.zeroReason === 'EMPTY_FEED') return '피드에 게시물이 없습니다.'
    if (checkpoint.zeroReason === 'NO_DUE_ARTICLES') return '새 글이나 재확인할 글이 없습니다.'
    if (checkpoint.zeroReason === 'NO_CODEPEN_LINKS') return '확인한 글에 CodePen 예제가 없습니다.'
    if (checkpoint.zeroReason === 'NO_NEW_ISSUES') return '피드에 새 호가 없습니다.'
    if (checkpoint.zeroReason === 'NO_MOTION_PENS') return '새 호에서 모션 후보를 찾지 못했습니다.'
    if (checkpoint.zeroReason === 'ALL_DUPLICATES') return '발견한 Pen은 모두 이미 처리했습니다.'
  } catch {
    return null
  }
  return null
}

onMounted(() => {
  clockTimer = window.setInterval(() => {
    clock.value = new Date()
  }, 60_000)
})
onBeforeUnmount(() => window.clearInterval(clockTimer))
</script>

<template>
  <section class="ingestion-report" aria-label="수집 결과">
    <div class="ingestion-report-heading">
      <div>
        <h2>수집 결과</h2>
        <p>
          한국 시간 기준 매일 Spark 09:53, 공개 피드 10:11에 수집을 예약합니다. 주간 예약은 일요일
          WSSS 10:37, 월요일 The Animated Web 10:17, 화요일 CodeMyUI 10:37입니다. 실제 시작은 지연될
          수 있습니다. 신규 후보는 코드 확보·실행 검증·배포 후 공개됩니다.
        </p>
      </div>
      <div class="ingestion-report-actions">
        <button type="button" :disabled="loading" @click="emit('refresh')">새로고침</button>
        <a
          href="https://github.com/hoseonkwak/animation-Ex/actions/workflows/wsss-ingestion.yml"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub 실행 기록</a
        >
        <a
          href="https://github.com/hoseonkwak/animation-Ex/actions/workflows/spark-ingestion.yml"
          target="_blank"
          rel="noopener noreferrer"
          >Spark 실행 기록</a
        >
        <a
          href="https://github.com/hoseonkwak/animation-Ex/actions/workflows/editorial-ingestion.yml"
          target="_blank"
          rel="noopener noreferrer"
          >RSS 실행 기록</a
        >
      </div>
    </div>

    <p v-if="loading && !runs.length">수집 기록을 확인하는 중입니다.</p>
    <p v-if="error" class="ingestion-report-error" role="alert">{{ error }}</p>
    <div v-if="workflowFailures.length" class="ingestion-report-error">
      <strong>워크플로 실패·취소 이력</strong>
      <p v-for="run in workflowFailures" :key="run.id">
        {{ formatTime(run.startedAt) }} KST · {{ sourceDisplayName(run) }} ·
        {{ run.failureCode === 'WORKFLOW_CANCELLED' ? '취소' : '실패' }} · 수집 수치 미확인
        <a
          v-if="/^gha-\d+-\d+$/.test(run.id)"
          :href="'https://github.com/hoseonkwak/animation-Ex/actions/runs/' + run.id.split('-')[1]"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub 로그</a
        >
      </p>
    </div>
    <div v-if="latestScheduled" class="ingestion-latest" :data-status="latestScheduled.status">
      <div>
        <span>WSSS 최근 예약 실행</span>
        <strong>{{ statusLabel(latestScheduled) }}</strong>
        <time :datetime="latestScheduled.startedAt"
          >{{ formatTime(latestScheduled.startedAt) }} KST</time
        >
      </div>
      <div class="ingestion-counts">
        <span
          >신규 <strong>{{ latestScheduled.acceptedCount }}</strong></span
        >
        <span
          >중복 <strong>{{ latestScheduled.duplicateCount }}</strong></span
        >
        <span
          >실패 <strong>{{ latestScheduled.failedCount }}</strong></span
        >
      </div>
      <p v-if="latestScheduled.failureCode">원인 코드: {{ latestScheduled.failureCode }}</p>
    </div>
    <p v-else-if="!loading && !error">WSSS 예약 수집 기록이 아직 없습니다.</p>
    <p v-if="todayHasNoRun" class="ingestion-report-pending">
      오늘 10:37 이후 예약 실행 기록이 아직 없습니다. GitHub 실행 기록에서 지연·실패 여부를
      확인하세요.
    </p>
    <div v-if="latestSpark" class="ingestion-latest" :data-status="latestSpark.status">
      <div>
        <span
          >CodePen Spark 최근 {{ latestSpark.trigger === 'schedule' ? '예약' : '수동' }} 실행</span
        >
        <strong>{{ statusLabel(latestSpark) }}</strong>
        <time :datetime="latestSpark.startedAt">{{ formatTime(latestSpark.startedAt) }} KST</time>
      </div>
      <div class="ingestion-counts">
        <span
          >신규 <strong>{{ latestSpark.acceptedCount }}</strong></span
        >
        <span
          >중복 <strong>{{ latestSpark.duplicateCount }}</strong></span
        >
        <span
          >실패 <strong>{{ latestSpark.failedCount }}</strong></span
        >
      </div>
      <p v-if="latestSpark.failureCode">원인 코드: {{ latestSpark.failureCode }}</p>
      <p v-if="metricSummary(latestSpark)">{{ metricSummary(latestSpark) }}</p>
      <p v-if="zeroReasonLabel(latestSpark)">{{ zeroReasonLabel(latestSpark) }}</p>
    </div>
    <p v-else-if="!loading && !error">Spark 수집 기록이 아직 없습니다.</p>
    <div
      v-for="run in editorialRuns"
      :key="run.id"
      class="ingestion-latest"
      :data-status="run.status"
    >
      <div>
        <span
          >{{ sourceDisplayName(run) }} 최근
          {{ run.trigger === 'schedule' ? '예약' : '수동' }} 실행</span
        ><strong>{{ statusLabel(run) }}</strong
        ><time :datetime="run.startedAt">{{ formatTime(run.startedAt) }} KST</time>
      </div>
      <div class="ingestion-counts">
        <span
          >신규 <strong>{{ run.acceptedCount }}</strong></span
        ><span
          >중복 <strong>{{ run.duplicateCount }}</strong></span
        ><span
          >실패 <strong>{{ run.failedCount }}</strong></span
        >
      </div>
      <p v-if="metricSummary(run)">{{ metricSummary(run) }}</p>
      <p v-if="zeroReasonLabel(run)">{{ zeroReasonLabel(run) }}</p>
      <p v-if="run.failureCode">원인 코드: {{ run.failureCode }}</p>
    </div>

    <details v-if="recentRuns.length" class="ingestion-history">
      <summary>최근 실행 {{ recentRuns.length }}건 보기</summary>
      <div class="ingestion-history-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">실행 시각 (KST)</th>
              <th scope="col">출처·방식</th>
              <th scope="col">상태</th>
              <th scope="col">신규</th>
              <th scope="col">중복</th>
              <th scope="col">실패</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in recentRuns" :key="run.id">
              <td>
                <time :datetime="run.startedAt">{{ formatTime(run.startedAt) }}</time>
              </td>
              <td>
                {{ sourceDisplayName(run) }} · {{ run.trigger === 'schedule' ? '예약' : '수동' }}
              </td>
              <td>
                {{ statusLabel(run) }}<small v-if="run.failureCode">{{ run.failureCode }}</small>
              </td>
              <td>{{ run.acceptedCount }}</td>
              <td>{{ run.duplicateCount }}</td>
              <td>{{ run.failedCount }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </section>
</template>
