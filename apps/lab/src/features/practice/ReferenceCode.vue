<script setup lang="ts">
import { ref, watch } from 'vue'
import CodeEditor from './CodeEditor.vue'
import { inspectReference, type ReferenceInventory } from './referenceInventory'

const props = defineProps<{ runtimeUrl: string; inspect?: boolean }>()
const emit = defineEmits<{ inventory: [value: ReferenceInventory | null] }>()
type SourceFile = { url: string; name: string; language: 'html' | 'css' | 'javascript' }
const files = ref<SourceFile[]>([])
const selected = ref('')
const source = ref('')
const loading = ref(false)
const error = ref('')
const language = ref<SourceFile['language']>('html')
const cache = new Map<string, string>()

async function readSource(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { signal, credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw new Error('SOURCE_UNAVAILABLE')
  const text = await response.text()
  if (text.length > 10 * 1024 * 1024) throw new Error('SOURCE_TOO_LARGE')
  return text
}

watch(
  () => props.runtimeUrl,
  async (value, _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    files.value = []
    selected.value = ''
    source.value = ''
    cache.clear()
    loading.value = true
    error.value = ''
    try {
      const url = new URL(value, window.location.origin)
      const directory = url.pathname.match(/^\/runtime\/[^/]+\/[^/]+\//)?.[0]
      if (url.origin !== window.location.origin || !directory || url.search || url.hash) {
        throw new Error('SOURCE_URL_INVALID')
      }
      const text = await readSource(url.href, controller.signal)
      if (controller.signal.aborted) return
      cache.set(url.href, text)
      const result: SourceFile[] = [{ url: url.href, name: 'index.html', language: 'html' }]
      // A detached template keeps source markup inert: no scripts, images or embeds execute.
      const template = document.createElement('template')
      template.innerHTML = text
      for (const node of template.content.querySelectorAll(
        'link[rel="stylesheet"][href], script[src]',
      )) {
        const fileUrl = new URL(node.getAttribute('href') ?? node.getAttribute('src')!, url)
        if (
          fileUrl.origin !== url.origin ||
          !fileUrl.pathname.startsWith(directory) ||
          fileUrl.search ||
          fileUrl.hash ||
          result.some((file) => file.url === fileUrl.href)
        )
          continue
        result.push({
          url: fileUrl.href,
          name: fileUrl.pathname.slice(directory.length),
          language: node.tagName === 'SCRIPT' ? 'javascript' : 'css',
        })
      }
      files.value = result
      selected.value = url.href
    } catch {
      if (!controller.signal.aborted) error.value = '원본 코드를 불러오지 못했습니다.'
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)

watch(selected, async (url, _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  source.value = ''
  if (!url) return
  loading.value = true
  error.value = ''
  try {
    const text = cache.get(url) ?? (await readSource(url, controller.signal))
    if (controller.signal.aborted) return
    cache.set(url, text)
    language.value = files.value.find((file) => file.url === url)?.language ?? 'html'
    source.value = text
  } catch {
    if (!controller.signal.aborted) error.value = '원본 코드를 불러오지 못했습니다.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
})
watch(
  [files, () => props.inspect, error],
  async ([list, open, problem], _, cleanup) => {
    if (!open) return
    const controller = new AbortController()
    cleanup(() => controller.abort())
    const entry = list[0]
    if (!entry) {
      emit('inventory', problem ? { assets: [], partial: true } : null)
      return
    }
    const sources = new Map([[entry.url, cache.get(entry.url)!]])
    let partial = list.length > 13
    let bytes = 0
    for (const file of list.slice(1, 13)) {
      try {
        const text = cache.get(file.url) ?? (await readSource(file.url, controller.signal))
        if (controller.signal.aborted) return
        bytes += text.length
        if (bytes > 2_000_000) {
          partial = true
          break
        }
        cache.set(file.url, text)
        sources.set(file.url, text)
      } catch {
        if (controller.signal.aborted) return
        partial = true
      }
    }
    const inventory = inspectReference(sources, entry.url)
    emit('inventory', { ...inventory, partial: partial || inventory.partial })
  },
  { immediate: true },
)
</script>

<template>
  <div class="practice-reference-code">
    <label v-if="files.length" class="practice-reference-file">
      파일
      <select v-model="selected" aria-label="원본 코드 파일">
        <option v-for="file in files" :key="file.url" :value="file.url">{{ file.name }}</option>
      </select>
    </label>
    <p v-if="loading" role="status">원본 코드를 불러오는 중입니다.</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <CodeEditor
      v-else
      :key="selected"
      :model-value="source"
      :language="language"
      label="원본 코드"
      :readonly="true"
    />
  </div>
</template>
