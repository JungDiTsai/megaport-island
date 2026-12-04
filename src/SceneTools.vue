<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import type { SceneMode } from './atmosphere'
import { createHarborAudio } from './harborAudio'

const props = defineProps<{ mode: SceneMode; photo: boolean; savingPhoto: boolean }>()
const emit = defineEmits<{ mode: [mode: SceneMode]; photo: [active: boolean]; download: [] }>()
const modes = [
  { id: 'day', label: '日間', icon: '☀' },
  { id: 'sunset', label: '夕陽', icon: '◒' },
  { id: 'night', label: '夜間', icon: '☾' },
] as const
const openPhoto = useTemplateRef<HTMLButtonElement>('openPhoto')
const closePhoto = useTemplateRef<HTMLButtonElement>('closePhoto')
const audioEnabled = shallowRef(false)
const audioBusy = shallowRef(false)
const audioError = shallowRef(false)
let audio: ReturnType<typeof createHarborAudio> | undefined

async function toggleAudio() {
  const enabled = !audioEnabled.value
  audioBusy.value = true
  audioError.value = false
  try {
    audio ??= createHarborAudio()
    await audio.setEnabled(enabled)
    audioEnabled.value = enabled
  } catch {
    audioError.value = true
  } finally {
    audioBusy.value = false
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!props.photo || event.key !== 'Escape') return
  event.preventDefault()
  emit('photo', false)
}

watch(() => props.photo, async (active) => {
  await nextTick()
  if (active) closePhoto.value?.focus()
  else openPhoto.value?.focus()
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  audio?.dispose()
})
</script>

<template>
  <div class="scene-tools">
    <template v-if="photo">
      <div class="scene-modes" role="group" aria-label="照片工具">
        <button type="button" :disabled="savingPhoto" @click="emit('download')">下載 PNG</button>
        <button ref="closePhoto" type="button" @click="emit('photo', false)">離開拍照模式</button>
      </div>
    </template>
    <template v-else>
      <div class="scene-modes" role="group" aria-label="港區時段">
        <button v-for="item in modes" :key="item.id" type="button" :aria-pressed="mode === item.id" @click="emit('mode', item.id)">
          <span aria-hidden="true">{{ item.icon }}</span>{{ item.label }}
        </button>
      </div>
      <div class="scene-modes scene-actions" role="group" aria-label="場景工具">
        <button type="button" aria-label="港口環境音效" :aria-pressed="audioEnabled" :disabled="audioBusy" @click="toggleAudio">
          <span aria-hidden="true">♪</span>{{ audioEnabled ? '靜音' : '音效' }}
        </button>
        <button ref="openPhoto" type="button" aria-label="拍照模式" @click="emit('photo', true)">拍照</button>
      </div>
      <p v-if="audioError" class="scene-status" role="status">目前無法開啟港口音效</p>
    </template>
  </div>
</template>
