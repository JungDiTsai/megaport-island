<script setup lang="ts">
import type { Artist } from './data'

defineProps<{ artist: Artist; saved: boolean; initiallyOpen?: boolean }>()
const emit = defineEmits<{ toggle: [id: string] }>()
</script>

<template>
  <li class="artist-row">
    <details :open="initiallyOpen || undefined">
      <summary>
        <span class="artist-name">{{ artist.name }}</span>
        <span class="artist-genre">{{ artist.genre }}</span>
      </summary>
      <p>{{ artist.description }}</p>
      <small>演出時間、實際舞台：待官方公布</small>
      <div class="listen-links">
        <a :href="'https://open.spotify.com/search/' + encodeURIComponent(artist.name)" target="_blank" rel="noopener noreferrer">Spotify 搜尋</a>
        <a :href="'https://www.youtube.com/results?search_query=' + encodeURIComponent(artist.name)" target="_blank" rel="noopener noreferrer">YouTube 搜尋</a>
      </div>
    </details>
    <button
      class="favorite" type="button" :class="{ 'is-saved': saved }"
      :aria-label="(saved ? '取消收藏 ' : '收藏 ') + artist.name"
      :aria-pressed="saved" @click="emit('toggle', artist.id)"
    >
      <span aria-hidden="true">{{ saved ? '♥' : '♡' }}</span>
    </button>
  </li>
</template>
