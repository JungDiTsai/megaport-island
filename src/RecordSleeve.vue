<script setup lang="ts">
import { computed } from 'vue'
import type { Artist } from './data'

const props = defineProps<{ artist: Artist }>()
const palettes = [
  ['#9c3e36', '#ebbd70', '#231916'], ['#385666', '#e8b59b', '#162828'],
  ['#3e5744', '#e2b564', '#192f27'], ['#494263', '#e8b99d', '#251c31'],
  ['#92522f', '#f1cf90', '#352020'], ['#346364', '#ffdaab', '#1b393b'],
  ['#875235', '#f1af91', '#3b231a'], ['#6b6841', '#f7d58b', '#33331c'],
] as const

const design = computed(() => {
  let seed = 2166136261
  for (const char of props.artist.id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  seed >>>= 0
  const paletteIndex = (seed ^ (seed >>> 11) ^ (seed >>> 17)) >>> 0
  const [base, accent, ink] = palettes[paletteIndex % palettes.length]
  return {
    variant: (seed >>> 5) % 5,
    style: {
      '--sleeve-base': base,
      '--sleeve-accent': accent,
      '--sleeve-ink': ink,
      '--sleeve-angle': (20 + (seed >>> 8) % 105) + 'deg',
      '--sleeve-center': (28 + (seed >>> 14) % 42) + '%',
    },
  }
})
</script>

<template>
  <span class="rs-sleeve" :class="'rs-sleeve--' + design.variant" :style="design.style" aria-hidden="true">
    <span class="rs-sleeve-art"></span>
    <span class="rs-sleeve-name">{{ artist.name }}</span>
  </span>
</template>
