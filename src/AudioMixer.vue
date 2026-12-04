<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { IslandAudioState, IslandMix } from './audioSettings'

const props = defineProps<{ mix: IslandMix; state: IslandAudioState; ready: boolean }>()
const emit = defineEmits<{ enable: []; mix: [mix: IslandMix] }>()
const panel = useTemplateRef<HTMLDetailsElement>('panel')
const summary = useTemplateRef<HTMLElement>('summary')

const channels = [
  { id: 'master', label: '總音量' },
  { id: 'ambient', label: '環境音量' },
  { id: 'spatial', label: '空間音量' },
] as const
const statusText: Record<IslandAudioState, string> = {
  idle: '等候啟用',
  starting: '正在啟用聲音',
  running: '島嶼聲景已啟用',
  suspended: '聲音已暫停',
  unavailable: '目前無法開啟聲音',
}

function changeVolume(channel: typeof channels[number]['id'], event: Event) {
  const value = (event.target as HTMLInputElement).valueAsNumber / 100
  emit('mix', { ...props.mix, [channel]: value })
}

function close() {
  if (!panel.value?.open) return
  panel.value.open = false
  summary.value?.focus()
}
</script>

<template>
  <details ref="panel" class="island-mixer" @keydown.esc.stop="close">
    <summary
      ref="summary" aria-label="島嶼音訊設定"
      :class="{ 'is-audible': state === 'running' && !mix.muted && mix.master > 0 }"
    >
      <span aria-hidden="true">♪</span>音效
    </summary>
    <section class="island-mixer-panel" aria-label="島嶼混音器">
      <div class="island-mixer-heading">
        <h2>港口混音器</h2>
        <button type="button" class="island-mixer-close" aria-label="關閉音訊設定" @click="close">×</button>
      </div>
      <p class="island-mixer-status" role="status">{{ statusText[state] }}</p>
      <div class="island-mixer-actions">
        <button
          v-if="state !== 'running'" type="button" class="island-mixer-enable"
          :disabled="!ready || state === 'starting'" @click="emit('enable')"
        >{{ state === 'suspended' ? '恢復聲音' : '啟用聲音' }}</button>
        <button type="button" aria-label="靜音" :aria-pressed="mix.muted" @click="emit('mix', { ...mix, muted: !mix.muted })">
          {{ mix.muted ? '取消靜音' : '靜音' }}
        </button>
      </div>
      <label v-for="channel in channels" :key="channel.id" class="island-mixer-channel">
        <span>{{ channel.label }}</span>
        <input
          :aria-label="channel.label" type="range" min="0" max="100" step="1"
          :value="Math.round(mix[channel.id] * 100)" @input="changeVolume(channel.id, $event)"
        />
        <span class="island-mixer-value" aria-hidden="true">{{ Math.round(mix[channel.id] * 100) }}%</span>
      </label>
    </section>
  </details>
</template>
