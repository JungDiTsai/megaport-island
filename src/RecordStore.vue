<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'
import { artists, type Artist } from './data'
import { releaseFor, spotifySearch, youtubeSearch } from './music'
import RecordCrate from './RecordCrate.vue'
import RecordSleeve from './RecordSleeve.vue'
import RecordTurntable from './RecordTurntable.vue'
import './recordStore.css'

const props = defineProps<{ saved: ReadonlySet<string>; storageAvailable: boolean }>()
const emit = defineEmits<{ close: []; toggle: [id: string] }>()
const dialog = useTemplateRef<HTMLDialogElement>('store')
const listening = useTemplateRef<HTMLElement>('listening')
const search = shallowRef('')
const genre = shallowRef('')
const country = shallowRef('')
const collectedOnly = shallowRef(false)
const selectedId = shallowRef(artists[0]?.id)
const loadedArtist = shallowRef<Artist>()
const genres = [...new Set(artists.map((artist) => artist.genre))].sort((a, b) => a.localeCompare(b, 'zh-Hant'))
const countries = [...new Set(artists.map((artist) => artist.country))]

const savedCount = computed(() => artists.filter((artist) => props.saved.has(artist.id)).length)
const filtered = computed(() => {
  const query = search.value.trim().normalize('NFKC').toLocaleLowerCase()
  return artists.filter((artist) => {
    const searchText = [artist.name, artist.genre, artist.country].join(' ').normalize('NFKC').toLocaleLowerCase()
    return (!query || searchText.includes(query)) &&
      (!genre.value || artist.genre === genre.value) &&
      (!country.value || artist.country === country.value) &&
      (!collectedOnly.value || props.saved.has(artist.id))
  })
})
const selected = computed(() => filtered.value.find((artist) => artist.id === selectedId.value) ?? filtered.value[0])
const selectedRelease = computed(() => releaseFor(selected.value?.id))
const loadedRelease = computed(() => releaseFor(loadedArtist.value?.id))

function clearFilters() {
  search.value = ''
  genre.value = ''
  country.value = ''
  collectedOnly.value = false
}

function randomDig() {
  const uncollected = artists.filter((artist) => !props.saved.has(artist.id))
  const candidates = uncollected.length ? uncollected : artists
  const alternatives = candidates.filter((artist) => artist.id !== selected.value?.id)
  const pool = alternatives.length ? alternatives : candidates
  const next = pool[Math.floor(Math.random() * pool.length)]
  if (!next) return
  if (!filtered.value.some((artist) => artist.id === next.id)) clearFilters()
  selectedId.value = next.id
}

function putOnTurntable(artist: Artist) {
  loadedArtist.value = artist
  if (window.matchMedia('(max-width: 850px)').matches) {
    listening.value?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
}

onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="store" class="rs-room" aria-labelledby="rs-room-title" @close="emit('close')">
    <header class="rs-room-header">
      <button type="button" class="rs-back" autofocus @click="dialog?.close()"><span aria-hidden="true">‹</span> 回到島上</button>
      <button
        type="button" class="rs-collection-toggle" :aria-pressed="collectedOnly"
        @click="collectedOnly = !collectedOnly"
      >
        <span aria-hidden="true">{{ collectedOnly ? '♥' : '♡' }}</span> 我的唱片 <b>{{ savedCount }}</b>
      </button>
    </header>

    <div class="rs-room-body">
      <div class="rs-welcome">
        <div class="rs-welcome-copy">
          <p class="rs-kicker">MEGAPORT RECORD STORE</p>
          <h2 id="rs-room-title">大港唱片行</h2>
          <p>翻一張唱片，聽見一種新的聲音。</p>
        </div>
        <p class="rs-disclaimer">非官方粉絲創作 <span lang="en">Unofficial Fan Project</span></p>
      </div>

      <div class="rs-layout">
        <div>
          <section aria-labelledby="rs-crate-title">
            <div class="rs-section-heading">
              <h3 id="rs-crate-title">{{ collectedOnly ? '收藏唱片箱' : '唱片箱' }}</h3>
              <button type="button" class="rs-dig" @click="randomDig">隨機翻一張</button>
            </div>
            <div class="rs-filters" role="group" aria-label="唱片篩選">
              <label class="rs-search">
                <span class="sr-only">搜尋演出者、類型或國家</span>
                <input v-model="search" type="search" placeholder="搜尋演出者、類型或國家" />
              </label>
              <label>
                <span id="rs-genre-label" class="sr-only">音樂類型</span>
                <select v-model="genre" aria-labelledby="rs-genre-label">
                  <option value="">所有類型</option>
                  <option v-for="item in genres" :key="item">{{ item }}</option>
                </select>
              </label>
              <label>
                <span id="rs-country-label" class="sr-only">國家</span>
                <select v-model="country" aria-labelledby="rs-country-label">
                  <option value="">所有國家</option>
                  <option v-for="item in countries" :key="item">{{ item }}</option>
                </select>
              </label>
            </div>
            <RecordCrate
              :artists="filtered" :saved="saved" :selected-id="selected?.id ?? null"
              :has-filters="Boolean(search || genre || country || collectedOnly)"
              @select="selectedId = $event" @clear-filters="clearFilters"
            />
          </section>

          <section v-if="selected" class="rs-detail" aria-labelledby="rs-artist-title">
            <RecordSleeve :artist="selected" />
            <div class="rs-detail-copy">
              <div class="rs-detail-meta">{{ selected.country }} / {{ selected.genre }}</div>
              <h3 id="rs-artist-title" aria-live="polite">{{ selected.name }}</h3>
              <p class="rs-description">{{ selected.description }}</p>
              <p class="rs-release">
                <span>推薦作品</span>
                <strong>{{ selectedRelease?.title ?? '可用演出者名稱搜尋' }}</strong>
              </p>
              <div class="rs-detail-actions">
                <button
                  type="button" class="rs-load" :disabled="loadedArtist?.id === selected.id"
                  @click="putOnTurntable(selected)"
                >{{ loadedArtist?.id === selected.id ? '已放上唱盤' : '放上唱盤' }}</button>
                <button
                  type="button" class="rs-save" :aria-pressed="saved.has(selected.id)"
                  :aria-label="'收藏 ' + selected.name" @click="emit('toggle', selected.id)"
                >{{ saved.has(selected.id) ? '♥ 已收藏' : '♡ 收藏' }}</button>
              </div>
              <div class="rs-links">
                <a :href="selectedRelease?.sources[0].url ?? spotifySearch(selected.name)" target="_blank" rel="noopener noreferrer">Spotify</a>
                <a :href="youtubeSearch(selected.name)" target="_blank" rel="noopener noreferrer">YouTube 搜尋</a>
              </div>
            </div>
          </section>
          <p v-if="!storageAvailable" class="rs-player-note" role="status">瀏覽器無法保存資料，收藏限本次使用。</p>
        </div>
        <div ref="listening" class="rs-listening-anchor">
          <RecordTurntable :artist="loadedArtist" :release="loadedRelease" />
        </div>
      </div>
      <details class="rs-privacy">
        <summary>使用條款與隱私</summary>
        <p>大港唱片行是非商業粉絲創作。封套為原創虛擬圖案，推薦作品屬本站選曲。音樂播放由各平台提供，適用該平台的使用條款及內容限制。</p>
        <p>本站用本機儲存保留演出者收藏，可在瀏覽器清除本站資料。放上有推薦作品的唱片時，Spotify 可能透過其播放器收集瀏覽資料並設定 Cookie。可透過瀏覽器的第三方 Cookie 設定管理這類資料。</p>
        <div class="rs-links">
          <a href="https://www.spotify.com/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">Spotify 隱私權政策</a>
          <a href="https://developer.spotify.com/documentation/embeds/terms" target="_blank" rel="noopener noreferrer">Spotify 播放器條款</a>
        </div>
      </details>
    </div>
  </dialog>
</template>
