import { computed, reactive, watch } from 'vue'

export type LibraryList = 'saved' | 'practiceLater'
interface StoredItem {
  slug: string
  savedAt: string
}
interface LibraryState {
  saved: StoredItem[]
  practiceLater: StoredItem[]
  ready: boolean
  showStorageNotice: boolean
  enabled: boolean
  busy: boolean
  account: boolean
  error: string
  checked: boolean
}

const keys: Record<LibraryList, string> = {
  saved: 'kwak-motion:saved:v1',
  practiceLater: 'kwak-motion:practice-later:v1',
}
const state = reactive<LibraryState>({
  saved: [],
  practiceLater: [],
  ready: false,
  showStorageNotice: false,
  enabled: false,
  busy: false,
  account: false,
  error: '',
  checked: false,
})

function read(key: string): StoredItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    if (!Array.isArray(value)) return []
    return value.filter(
      (item): item is StoredItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StoredItem).slug === 'string' &&
        typeof (item as StoredItem).savedAt === 'string',
    )
  } catch {
    return []
  }
}

function initialize(): void {
  if (state.ready || typeof localStorage === 'undefined') return
  state.saved = read(keys.saved)
  state.practiceLater = read(keys.practiceLater)
  state.ready = true
}

function persist(list: LibraryList): void {
  localStorage.setItem(keys[list], JSON.stringify(state[list]))
}

function has(list: LibraryList, slug: string): boolean {
  initialize()
  return state[list].some((item) => item.slug === slug)
}

type RemoteItem = StoredItem & { list: LibraryList }
type Snapshot = { enabled: boolean; authenticated: boolean; csrf?: string; items?: RemoteItem[] }
let csrf = ''
export async function libraryRequest<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch('/api/v1/library' + path, {
    cache: 'no-store',
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Library-Token': csrf },
          body: JSON.stringify(body),
        }
      : {}),
  })
  if (!response.ok) throw Error('목록을 동기화하지 못했습니다. 다시 확인해 주세요.')
  return (await response.json()).data as T
}

function localItems() {
  return (Object.keys(keys) as LibraryList[]).flatMap((list) =>
    read(keys[list]).map(({ slug }) => ({ list, slug })),
  )
}
const pending = computed(() =>
  state.account ? localItems().filter((x) => !has(x.list, x.slug)) : [],
)
async function refresh() {
  const snapshot = await libraryRequest<Snapshot>('')
  csrf = snapshot.csrf ?? ''
  state.enabled = snapshot.enabled
  state.account = snapshot.authenticated
  state.checked = true
  if (state.account) state.showStorageNotice = false
  for (const list of Object.keys(keys) as LibraryList[]) {
    const next = state.account
      ? (snapshot.items ?? [])
          .filter((x) => x.list === list)
          .map(({ slug, savedAt }) => ({ slug, savedAt }))
      : read(keys[list])
    if (JSON.stringify(state[list]) !== JSON.stringify(next)) state[list] = next
  }
}
async function sync(action?: () => Promise<unknown>) {
  if (state.busy) return
  state.busy = true
  state.error = ''
  try {
    await action?.()
    await refresh()
  } catch {
    if (action) {
      try {
        await refresh()
      } catch {
        state.checked = false
      }
    }
    state.error = '저장함 동기화에 실패했습니다. 연결과 로그인 상태를 확인해 주세요.'
  } finally {
    state.busy = false
  }
}
function change(list: LibraryList, slug: string, add: boolean) {
  if (state.busy || !state.checked) {
    state.error = '저장 상태 확인 후 다시 시도해 주세요.'
    return
  }
  if (state.account) return sync(() => libraryRequest('/items', { items: [{ list, slug }], add }))
  const before = state[list]
  state[list] = add
    ? [{ slug, savedAt: new Date().toISOString() }, ...before]
    : before.filter((x) => x.slug !== slug)
  try {
    persist(list)
    if (add && !localStorage.getItem('kwak-motion:storage-notice-seen')) {
      state.showStorageNotice = true
      localStorage.setItem('kwak-motion:storage-notice-seen', 'true')
    }
  } catch {
    state[list] = before
    state.error = '브라우저 저장 공간을 확인해 주세요.'
  }
}
export function useLibraryLists() {
  initialize()
  return {
    state,
    pending,
    savedCount: computed(() => state.saved.length),
    has,
    toggle: (list: LibraryList, slug: string) => change(list, slug, !has(list, slug)),
    remove: (list: LibraryList, slug: string) => change(list, slug, false),
    refresh: () => sync(),
    login: async (credential: string) => {
      // The Google popup can return focus and start a refresh just before its callback.
      if (state.busy)
        await new Promise<void>((resolve) =>
          watch(
            () => state.busy,
            () => resolve(),
            { once: true },
          ),
        )
      await sync(() => libraryRequest('/google', { credential }))
    },
    logout: () => sync(() => libraryRequest('/logout', {})),
    importLocal: () =>
      sync(async () => {
        const entries = pending.value
        for (let i = 0; i < entries.length; i += 50)
          await libraryRequest('/items', { items: entries.slice(i, i + 50), add: true })
      }),
    dismissNotice: () => (state.showStorageNotice = false),
  }
}
