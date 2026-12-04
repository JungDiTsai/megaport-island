<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { readIslandMix, saveIslandMix, type IslandAudioState, type IslandMix } from './audioSettings'
import type { SceneMode } from './atmosphere'
import { zones, type ZoneId } from './data'
import SceneTools from './SceneTools.vue'

const props = defineProps<{ selected: ZoneId | null; cameraRequest: number; photo: boolean; storeOpen: boolean }>()
const emit = defineEmits<{ pick: [id: ZoneId]; reset: []; unavailable: []; photo: [active: boolean] }>()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const map = useTemplateRef<HTMLElement>('map')
const hovered = shallowRef<ZoneId | null>(null)
const unavailable = shallowRef(false)
const mode = shallowRef<SceneMode>('day')
const savingPhoto = shallowRef(false)
const photoError = shallowRef(false)
const mix = shallowRef(readIslandMix())
const audioState = shallowRef<IslandAudioState>('idle')
const audioReady = shallowRef(false)
let island: ReturnType<typeof import('./scene').createIsland>
let mounted = false

function showFallback() {
  unavailable.value = true
  emit('unavailable')
}

function setMix(next: IslandMix) {
  mix.value = next
  saveIslandMix(next)
  island?.setAudioMix(next)
}

function enableSound() {
  void island?.enableAudio()
}

function setMode(next: SceneMode) {
  mode.value = next
  island?.setMode(next)
}

function togglePhoto(active: boolean) {
  photoError.value = false
  island?.setPhoto(active)
  emit('photo', active)
}

async function downloadPhoto() {
  if (!island || savingPhoto.value) return
  savingPhoto.value = true
  photoError.value = false
  try {
    const image = await island.capture()
    if (!mounted) return
    if (!image) throw new Error('Canvas capture is unavailable')
    const objectUrl = URL.createObjectURL(image)
    const download = document.createElement('a')
    download.href = objectUrl
    download.download = 'megaport-island-' + mode.value + '.png'
    download.click()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  } catch {
    photoError.value = true
  } finally {
    savingPhoto.value = false
  }
}

onMounted(async () => {
  mounted = true
  const nodes = map.value?.querySelectorAll<HTMLButtonElement>('[data-marker]')
  const markers = new Map<ZoneId, HTMLButtonElement>()
  nodes?.forEach((node) => markers.set(node.dataset.marker as ZoneId, node))
  if (!canvas.value) return
  try {
    const { createIsland } = await import('./scene')
    if (!mounted || !canvas.value) return
    island = createIsland({
      canvas: canvas.value,
      markers,
      onPick: (id) => emit('pick', id),
      onHover: (id) => { hovered.value = id },
      onLost: showFallback,
      onAudioState: (state) => { audioState.value = state },
    })
    if (!island) showFallback()
    else {
      island.setAudioMix(mix.value)
      island.setAudioDucked(props.storeOpen)
      audioReady.value = true
      if (mode.value !== 'day') island.setMode(mode.value)
      if (props.selected) island.navigate(props.selected)
      if (props.photo) island.setPhoto(true)
    }
  } catch (error) {
    if (!mounted) return
    console.warn('Megaport Island could not initialize WebGL', error)
    showFallback()
  }
})

watch(() => props.cameraRequest, () => island?.navigate(props.selected))
watch(() => props.storeOpen, (active) => island?.setAudioDucked(active))
onBeforeUnmount(() => {
  mounted = false
  island?.dispose()
})
</script>

<template>
  <section ref="map" class="island-map" :data-scene-mode="mode" aria-label="大港島立體港區地圖">
    <canvas v-show="!unavailable" ref="canvas" class="island-canvas" aria-label="3D 港區。也可使用下方的港區選單探索。" />
    <div v-if="!photo" class="map-shade" aria-hidden="true"></div>

    <div v-if="!photo" class="map-title">
      <p class="eyebrow"><span></span> KAOHSIUNG / PORT MAP</p>
      <h1>大港島<span>2027</span></h1>
      <p>五個港區，從你想聽的聲音開始。</p>
    </div>

    <SceneTools
      v-if="!unavailable" :mode="mode" :photo="photo" :saving-photo="savingPhoto"
      :mix="mix" :audio-state="audioState" :audio-ready="audioReady"
      @mode="setMode" @photo="togglePhoto" @download="downloadPhoto" @enable-sound="enableSound" @audio-mix="setMix"
    />
    <p v-if="photo && photoError" class="photo-error" role="status">目前無法下載截圖，請再試一次。</p>

    <div v-if="unavailable" class="map-fallback">
      <strong>目前無法開啟 3D 地圖</strong>
      <p>可用港區選單瀏覽，也可以直接查看文字陣容。</p>
    </div>
    <div v-else v-show="!photo" class="map-markers">
      <button
        v-for="zone in zones" :key="zone.id" :data-marker="zone.id"
        type="button" hidden class="map-marker"
        :class="{ 'is-highlighted': hovered === zone.id, 'is-selected': selected === zone.id }"
        :style="{ '--marker-color': zone.color }"
        :aria-pressed="selected === zone.id"
        @click="emit('pick', zone.id)"
        @pointerenter="island?.highlight(zone.id)" @pointerleave="island?.highlight(null)"
        @focus="island?.highlight(zone.id)" @blur="island?.highlight(null)"
      >
        <span class="pin" aria-hidden="true"></span>{{ zone.name }}
      </button>
    </div>

    <div v-if="!photo" class="map-tools">
      <p v-if="!unavailable" class="interaction-hints">
        <span class="desktop-hints">拖曳旋轉 <i></i> 右鍵平移 <i></i> 滾輪縮放</span>
        <span class="touch-hints">單指旋轉 <i></i> 雙指平移／縮放</span>
      </p>
      <button v-if="!unavailable" class="overview" type="button" @click="emit('reset')">
        <span class="focus-icon" aria-hidden="true">⌖</span> 返回全景
      </button>
    </div>
  </section>
</template>
