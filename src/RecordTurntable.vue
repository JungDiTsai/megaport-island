<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import type { Artist } from './data'
import { spotifyEmbed, spotifySearch, youtubeSearch, type MusicRelease } from './music'

const props = defineProps<{ artist?: Artist; release?: MusicRelease }>()
const online = shallowRef(navigator.onLine)
const player = computed(() => online.value ? spotifyEmbed(props.release) : null)

function syncNetwork() {
  online.value = navigator.onLine
}

onMounted(() => {
  window.addEventListener('online', syncNetwork)
  window.addEventListener('offline', syncNetwork)
})
onUnmounted(() => {
  window.removeEventListener('online', syncNetwork)
  window.removeEventListener('offline', syncNetwork)
})
</script>

<template>
  <section class="rs-listening" aria-labelledby="rs-turntable-title">
    <div class="rs-section-heading">
      <h3 id="rs-turntable-title">試聽唱盤</h3>
      <span class="rs-needle-status"><i :class="{ 'has-disc': artist }"></i>{{ artist ? '唱片已放置' : '唱盤待機' }}</span>
    </div>
    <div class="rs-deck" aria-hidden="true">
      <div class="rs-platter">
        <div v-if="artist" :key="artist.id" class="rs-vinyl">
          <div class="rs-vinyl-label"><span>{{ artist.name }}</span></div>
        </div>
        <span class="rs-spindle"></span>
      </div>
      <div class="rs-arm" :class="{ 'rs-arm-loaded': artist }"><i></i></div>
      <div class="rs-deck-switch"></div>
      <div class="rs-deck-brand">MEGAPORT<span> ANALOG</span></div>
    </div>

    <div v-if="artist" class="rs-playback">
      <div class="rs-now-selected" aria-live="polite">
        <span>唱盤上的唱片</span>
        <strong>{{ artist.name }}</strong>
        <p v-if="release">{{ release.title }}</p>
      </div>
      <iframe
        v-if="player" :key="player" :src="player"
        :title="'Spotify 官方播放器 — ' + artist.name + '／' + release?.title"
        width="100%" :height="release?.type === 'album' ? 352 : 152"
        allow="clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen
      ></iframe>
      <p class="rs-player-note">
        {{ !online ? '目前離線，連線後可使用播放器或搜尋音樂。' : player ? '請在 Spotify 播放器按下播放。若無法試聽，可開啟音樂平台。' : '這張唱片可以透過音樂平台搜尋。' }}
      </p>
      <div class="rs-links rs-player-links">
        <a :href="release?.sources[0].url ?? spotifySearch(artist.name)" target="_blank" rel="noopener noreferrer">在 Spotify 開啟</a>
        <a :href="youtubeSearch(artist.name)" target="_blank" rel="noopener noreferrer">YouTube 搜尋</a>
      </div>
    </div>
    <p v-else class="rs-player-note rs-player-idle">翻到想聽的唱片，選擇「放上唱盤」。</p>
    <p class="rs-player-note">
      唱盤放上有推薦作品的唱片時，會載入 Spotify。其播放器可能使用 Cookie。
      <a href="https://www.spotify.com/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">Spotify 隱私權政策</a>
    </p>
  </section>
</template>
