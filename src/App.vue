<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import IslandMap from './IslandMap.vue'
import ArtistPanel from './ArtistPanel.vue'
import RecordStore from './RecordStore.vue'
import { artists, event, zones, type ZoneId } from './data'
import { useFavorites } from './useFavorites'

const selected = shallowRef<ZoneId | null>(null)
const cameraRequest = shallowRef(0)
const view = shallowRef<'zone' | 'saved' | 'all'>('zone')
const fallback = shallowRef(false)
const expanded = shallowRef(false)
const photo = shallowRef(false)
const recordStoreOpen = shallowRef(false)
let storeEntryTimer = 0
const zone = computed(() => zones.find((item) => item.id === selected.value) ?? zones[0])
const { saved, available, toggle } = useFavorites()
const favoriteCount = computed(() => artists.filter((artist) => saved.value.has(artist.id)).length)

function selectZone(id: ZoneId) {
  window.clearTimeout(storeEntryTimer)
  selected.value = id
  cameraRequest.value++
  view.value = 'zone'
  expanded.value = true
  if (id === 'record') {
    if (fallback.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) openRecordStore()
    else storeEntryTimer = window.setTimeout(openRecordStore, 480)
  }
}

function openRecordStore() {
  window.clearTimeout(storeEntryTimer)
  recordStoreOpen.value = true
}

function setPhoto(active: boolean) {
  if (active) window.clearTimeout(storeEntryTimer)
  photo.value = active
}

function reset() {
  window.clearTimeout(storeEntryTimer)
  selected.value = null
  cameraRequest.value++
  view.value = fallback.value ? 'all' : 'zone'
  expanded.value = fallback.value
}

function openPanel(next: 'saved' | 'all') {
  view.value = next
  expanded.value = true
}

function useFallback() {
  photo.value = false
  fallback.value = true
  openPanel('all')
}

function closePanel() {
  expanded.value = false
  if (fallback.value) openPanel('all')
  else if (view.value !== 'zone') view.value = 'zone'
}

function toggleSavedPanel() {
  window.clearTimeout(storeEntryTimer)
  if (view.value === 'saved' && expanded.value) closePanel()
  else openPanel('saved')
}

onBeforeUnmount(() => window.clearTimeout(storeEntryTimer))
</script>

<template>
  <div class="experience" :class="{ 'panel-expanded': expanded, 'has-fallback': fallback, 'is-photo': photo }">
    <header class="masthead">
      <div class="brand">
        <span class="brand-icon" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="brand-lockup"><strong>MEGAPORT<br />ISLAND</strong><b>2027</b></span>
      </div>
      <div class="festival">
        <strong>{{ event.dates }}</strong>
        <span>{{ event.venue }}</span>
      </div>
      <div class="mast-actions">
        <span class="fan-notice">非官方粉絲創作<span>｜Unofficial Fan Project</span></span>
        <button type="button" class="saved-button" :aria-pressed="view === 'saved'" @click="toggleSavedPanel">
          <span class="heart" aria-hidden="true">♡</span> 收藏 <b>{{ favoriteCount }}</b>
        </button>
      </div>
    </header>

    <main class="port-layout">
      <IslandMap
        :selected="selected" :camera-request="cameraRequest" :photo="photo" :store-open="recordStoreOpen"
        @pick="selectZone" @reset="reset" @unavailable="useFallback" @photo="setPhoto"
      />
      <ArtistPanel
        :zone="zone" :view="view" :saved="saved" :storage-available="available"
        @toggle="toggle" @open-saved="openPanel('saved')" @open-all="openPanel('all')"
        @close="closePanel" @open-record-store="openRecordStore"
      />
    </main>

    <nav class="port-nav" aria-label="虛擬港區選單">
      <p class="dock-index"><span>港區導覽</span><small>EXPLORE THE PORT</small></p>
      <button
        v-for="item in zones" :key="item.id" type="button" class="port-stop"
        :style="{ '--zone-color': item.color }" :aria-pressed="selected === item.id && view === 'zone'"
        @click="selectZone(item.id)"
      >
        <span class="stop-dot" aria-hidden="true"></span>
        <span><b>{{ item.name }}</b><small>{{ item.english }}</small></span>
      </button>
    </nav>
  </div>
  <RecordStore v-if="recordStoreOpen" :saved="saved" :storage-available="available" @toggle="toggle" @close="recordStoreOpen = false" />
</template>
