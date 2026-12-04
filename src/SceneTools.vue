<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import type { IslandAudioState, IslandMix } from './audioSettings'
import type { SceneMode } from './atmosphere'
import AudioMixer from './AudioMixer.vue'

const props = defineProps<{
  mode: SceneMode
  photo: boolean
  savingPhoto: boolean
  mix: IslandMix
  audioState: IslandAudioState
  audioReady: boolean
}>()
const emit = defineEmits<{
  mode: [mode: SceneMode]; photo: [active: boolean]; download: []
  enableSound: []; audioMix: [mix: IslandMix]
}>()
const modes = [
  { id: 'day', label: '日間', icon: '☀' },
  { id: 'sunset', label: '夕陽', icon: '◒' },
  { id: 'night', label: '夜間', icon: '☾' },
] as const
const openPhoto = useTemplateRef<HTMLButtonElement>('openPhoto')
const closePhoto = useTemplateRef<HTMLButtonElement>('closePhoto')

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
        <AudioMixer :mix="mix" :state="audioState" :ready="audioReady" @enable="emit('enableSound')" @mix="emit('audioMix', $event)" />
        <button ref="openPhoto" type="button" aria-label="拍照模式" @click="emit('photo', true)">拍照</button>
      </div>
    </template>
  </div>
</template>
