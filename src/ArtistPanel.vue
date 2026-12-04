<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { artists, event, type Artist, type Zone } from './data'
import ArtistRow from './ArtistRow.vue'

const props = defineProps<{
  zone: Zone
  view: 'zone' | 'saved' | 'all'
  saved: ReadonlySet<string>
  storageAvailable: boolean
}>()
const emit = defineEmits<{ toggle: [id: string]; openSaved: []; close: []; openAll: []; openRecordStore: [] }>()

const recommendation = shallowRef<Artist | null>(null)
const title = computed(() => props.view === 'saved' ? '我的收藏' : props.view === 'all' ? '已公布陣容' : props.zone.name)
const subtitle = computed(() => props.view === 'saved' ? 'Saved Artists' : props.view === 'all' ? 'Lineup Index' : props.zone.english)
const visibleArtists = computed(() => {
  if (props.view === 'all') return artists
  if (props.view === 'saved') return artists.filter((artist) => props.saved.has(artist.id))
  return artists.filter((artist) => artist.zone === props.zone.id)
})
const isPlaza = computed(() => props.view === 'zone' && props.zone.id === 'plaza')
const isRecordStore = computed(() => props.view === 'zone' && props.zone.id === 'record')

function discover() {
  const choices = artists.filter((artist) => artist.id !== recommendation.value?.id)
  recommendation.value = choices[Math.floor(Math.random() * choices.length)]
}
</script>

<template>
  <aside class="artist-panel" :data-zone="view === 'zone' ? zone.id : view" aria-labelledby="panel-title">
    <div class="panel-scroll" :key="view + zone.id">
      <div class="panel-head">
        <div class="panel-headline">
          <p class="eyebrow">{{ subtitle }}</p>
          <button class="panel-close" type="button" aria-label="關閉資訊面板" @click="emit('close')">×</button>
        </div>
        <h2 id="panel-title" aria-live="polite">{{ title }}</h2>
        <p v-if="view === 'zone'" class="panel-summary">{{ zone.description }}</p>
        <p v-else-if="view === 'saved'" class="panel-summary">把想聽的聲音留在這裡。</p>
        <p v-else class="panel-summary">大港開唱 2027 · 截至 {{ event.cutoff }} 的精選名單。</p>
      </div>

      <section v-if="isRecordStore" class="record-discovery" aria-label="唱片行隨機推薦">
        <button class="record-store-entry" type="button" @click="emit('openRecordStore')">進入大港唱片行</button>
        <button type="button" @click="discover">{{ recommendation ? '再翻一張唱片' : '隨機翻一張唱片' }}</button>
        <p class="sr-only" role="status">{{ recommendation ? '本次推薦 ' + recommendation.name : '' }}</p>
        <ul v-if="recommendation" class="artist-list">
          <ArtistRow
            :key="recommendation.id" :artist="recommendation" :saved="saved.has(recommendation.id)"
            initially-open @toggle="emit('toggle', $event)"
          />
        </ul>
      </section>

      <div v-if="view === 'zone'" class="zone-art" :class="'zone-art--' + zone.id" aria-hidden="true">
        <div class="album-vinyl"><span></span></div>
        <div class="album-label"><b>{{ zone.english }}</b><span>{{ zone.genre }}</span></div>
      </div>

      <section v-if="isPlaza" class="plaza-info" aria-label="大港開唱活動資訊">
        <dl>
          <div><dt>日期</dt><dd>{{ event.dates }}</dd></div>
          <div><dt>地點</dt><dd>{{ event.venue }}</dd></div>
          <div><dt>時刻與舞台</dt><dd>待官方公布</dd></div>
        </dl>
        <div class="plaza-actions">
          <button type="button" @click="emit('openSaved')">♡ 我的收藏</button>
          <button type="button" @click="emit('openAll')">文字陣容</button>
        </div>
      </section>
      <section v-else class="lineup" aria-label="演出者清單">
        <div class="lineup-heading">
          <h3>{{ view === 'saved' ? '收藏名單' : '演出者' }}</h3>
          <span>{{ visibleArtists.length }} 組</span>
        </div>
        <ul v-if="visibleArtists.length" class="artist-list">
          <ArtistRow
            v-for="artist in visibleArtists" :key="artist.id" :artist="artist"
            :saved="saved.has(artist.id)" @toggle="emit('toggle', $event)"
          />
        </ul>
        <p v-else class="empty-state">點下演出者旁的愛心，即可加入收藏。</p>
      </section>
      <p v-if="!storageAvailable" class="storage-message" role="status">目前只能在此頁使用收藏。瀏覽器無法保存資料。</p>
    </div>
    <footer class="panel-footer">
      <p>港區為虛擬探索分類。實際舞台與場地配置以官方公告為準。</p>
      <a :href="event.news" target="_blank" rel="noopener noreferrer">大港開唱官方公告</a>
    </footer>
  </aside>
</template>
