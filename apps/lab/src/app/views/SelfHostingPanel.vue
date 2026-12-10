<script setup lang="ts">
import { onMounted, ref } from 'vue'
interface Row {
  id: string
  slug: string
  title: string
  entryStatus: string
  state: string
  attempts: number
  failureCode: string | null
  updatedAt: string
}
const counts = ref<Record<string, number>>({}),
  items = ref<Row[]>([]),
  loading = ref(false),
  error = ref('')
const labels: Record<string, string> = {
  queued: '변환 대기',
  leased: '코드 확보·검증 중',
  ready: '배포 대기',
  published: '자체 실행 공개',
  reconstructed: '재구성 공개',
  unpublished: '비공개 제외',
  blocked: '보류',
  retryable: '재시도 대기',
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    const r = await fetch('/api/v1/admin/self-hosting', {
      headers: { 'X-Local-Access-Email': 'owner@local.test' },
    })
    const b = await r.json()
    if (!r.ok) throw Error(b.error?.message ?? '변환 상태를 확인하지 못했습니다.')
    counts.value = b.data.counts
    items.value = b.data.items
  } catch (e) {
    error.value = e instanceof Error ? e.message : '변환 상태를 확인하지 못했습니다.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <section class="ingestion-report" aria-label="자체 실행 자동 변환">
    <div class="ingestion-report-heading">
      <div>
        <h2>자체 실행 자동 변환</h2>
        <p>
          새 예제는 코드 확보·PC/모바일 검증·배포를 마친 뒤 공개됩니다. 기존 공개 예제는 검증한
          버전으로 교체합니다.
        </p>
      </div>
      <div class="ingestion-report-actions">
        <button type="button" :disabled="loading" @click="load">변환 상태 새로고침</button>
      </div>
    </div>
    <p v-if="error" class="ingestion-report-error" role="alert">{{ error }}</p>
    <p v-if="loading">변환 상태를 확인하는 중입니다.</p>
    <div class="ingestion-counts">
      <span v-for="(label, state) in labels" :key="state"
        >{{ label }} <strong>{{ counts[state] ?? 0 }}</strong></span
      >
    </div>
    <p v-if="!loading && !items.length && !error">자동 변환 대상이 아직 없습니다.</p>
    <div v-if="items.length" class="ingestion-history ingestion-history-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">예제</th>
            <th scope="col">상태</th>
            <th scope="col">시도</th>
            <th scope="col">보류 사유</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>{{ item.title }}</td>
            <td>{{ labels[item.state] ?? item.state }}</td>
            <td>{{ item.attempts }}</td>
            <td>{{ item.failureCode ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
