<script setup lang="ts">
import { ref } from 'vue'
import { libraryRequest, useLibraryLists } from './useLibraryLists'
const library = useLibraryLists()
const { state, pending } = library
const host = ref<HTMLElement>()
const opening = ref(false)
const shown = ref(false)
type GoogleWindow = Window & {
  google?: {
    accounts: {
      id: {
        initialize(config: {
          client_id: string
          nonce: string
          callback: (r: { credential: string }) => void
        }): void
        renderButton(el: HTMLElement, options: Record<string, string>): void
      }
    }
  }
}
async function open() {
  opening.value = true
  state.error = ''
  try {
    const w = window as GoogleWindow
    if (!w.google)
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.onload = () => resolve()
        script.onerror = reject
        script.src = 'https://accounts.google.com/gsi/client'
        document.head.append(script)
      })
    const { nonce, clientId } = await libraryRequest<{ nonce: string; clientId: string }>(
      '/challenge',
      {},
    )
    if (!host.value || !w.google) throw Error()
    const id = w.google.accounts.id
    id.initialize({
      client_id: clientId,
      nonce,
      callback: ({ credential }) => {
        shown.value = false
        host.value?.replaceChildren()
        void library.login(credential)
      },
    })
    shown.value = true
    id.renderButton(host.value, { theme: 'outline', size: 'large', locale: 'ko', shape: 'pill' })
  } catch {
    state.error = 'Google 로그인 창을 열 수 없습니다. 다시 시도해 주세요.'
  } finally {
    opening.value = false
  }
}
</script>
<template>
  <section class="account" aria-label="저장함 동기화">
    <template v-if="state.account">
      <p>Google 계정에 저장됩니다. 다른 기기에서도 같은 계정으로 로그인하세요.</p>
      <div>
        <button
          v-if="pending.length"
          class="primary-action"
          :disabled="state.busy"
          @click="library.importLocal"
        >
          이 브라우저에서 {{ pending.length }}개 가져오기
        </button>
        <button class="secondary-action" :disabled="state.busy" @click="library.refresh">
          새로고침
        </button>
        <button class="secondary-action" :disabled="state.busy" @click="library.logout">
          로그아웃
        </button>
      </div>
      <small v-if="pending.length">가져와도 브라우저에 저장된 목록은 그대로 유지됩니다.</small>
    </template>
    <template v-else-if="state.checked">
      <p>
        로그인 없이 현재 브라우저에 저장됩니다.<span v-if="state.enabled">
          Google로 로그인하면 다른 기기에서도 두 목록을 사용할 수 있습니다.</span
        >
      </p>
      <button
        v-if="state.enabled && !shown"
        class="secondary-action"
        :disabled="opening || state.busy"
        @click="open"
      >
        {{ opening ? '연결 중…' : 'Google 로그인으로 동기화' }}
      </button>
      <div v-show="shown" ref="host"></div>
    </template>
    <p v-else>저장 상태를 확인하고 있습니다.</p>
  </section>
</template>
<style scoped>
.account {
  margin-top: 1rem;
  display: grid;
  gap: 12px;
  justify-items: start;
  font-size: 1rem;
  letter-spacing: normal;
}
.account div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.account p {
  margin: 0;
  word-break: keep-all;
}
</style>
