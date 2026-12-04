<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import type { Artist } from './data'
import RecordSleeve from './RecordSleeve.vue'

const props = defineProps<{
  artists: Artist[]
  selectedId: string | null
  saved: ReadonlySet<string>
  hasFilters: boolean
}>()
const emit = defineEmits<{ select: [id: string]; clearFilters: [] }>()
const shelf = useTemplateRef<HTMLUListElement>('shelf')

function recordButtons() {
  return shelf.value?.querySelectorAll<HTMLButtonElement>('.rs-record') ?? []
}

watch(() => [props.selectedId, props.artists] as const, () => {
  const list = shelf.value
  const choice = [...recordButtons()].find((button) => button.dataset.artist === props.selectedId)
  if (!list || !choice) return
  const viewport = list.getBoundingClientRect()
  const bounds = choice.getBoundingClientRect()
  if (bounds.left >= viewport.left && bounds.right <= viewport.right) return
  list.scrollTo({
    left: list.scrollLeft + bounds.left - viewport.left - (list.clientWidth - bounds.width) / 2,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}, { flush: 'post' })

function navigate(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const items = [...recordButtons()]
  const current = items.indexOf(event.target as HTMLButtonElement)
  if (current < 0) return
  event.preventDefault()
  let index = current
  if (event.key === 'Home') index = 0
  else if (event.key === 'End') index = items.length - 1
  else index = adjacentIndex(current, event.key === 'ArrowLeft' ? -1 : 1)
  items[index].focus({ preventScroll: true })
  emit('select', props.artists[index].id)
}

function adjacentIndex(current: number, step: -1 | 1) {
  return (current + step + props.artists.length) % props.artists.length
}

function flip(step: -1 | 1) {
  const current = props.artists.findIndex((artist) => artist.id === props.selectedId)
  const next = props.artists[adjacentIndex(current, step)]
  if (next) emit('select', next.id)
}
</script>

<template>
  <div class="rs-crate">
    <ul v-if="artists.length" ref="shelf" class="rs-crate-list" aria-label="唱片箱" @keydown="navigate">
      <li v-for="artist in artists" :key="artist.id" class="rs-crate-slot">
        <button
          type="button" class="rs-record" :data-artist="artist.id" :aria-pressed="artist.id === selectedId"
          :aria-label="artist.name + '，' + artist.country + '，' + artist.genre + (saved.has(artist.id) ? '，已收藏' : '，未收藏')"
          @click="emit('select', artist.id)"
        >
          <RecordSleeve :artist="artist" />
          <span v-if="saved.has(artist.id)" class="rs-record-heart" aria-hidden="true">♥</span>
          <span class="rs-record-caption" aria-hidden="true">{{ artist.country }} / {{ artist.genre }}</span>
        </button>
      </li>
    </ul>
    <p v-else class="rs-empty">這一格沒有唱片。可以清除篩選，或試試隨機翻一張。</p>
  </div>
  <div class="rs-shelf-meta">
    <span role="status">{{ artists.length }} 張唱片 · 原創虛擬封套</span>
    <div class="rs-flip-controls">
      <button v-if="hasFilters" class="rs-clear-filters" type="button" @click="emit('clearFilters')">清除篩選</button>
      <div v-if="artists.length > 1" class="rs-flippers" role="group" aria-label="翻閱唱片">
        <button type="button" aria-label="上一張唱片" @click="flip(-1)">‹</button>
        <button type="button" aria-label="下一張唱片" @click="flip(1)">›</button>
      </div>
    </div>
  </div>
</template>
