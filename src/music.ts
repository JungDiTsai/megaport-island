import type { Artist } from './data'

interface MusicSource {
  provider: 'spotify'
  externalId: string
  url: string
}

export interface MusicRelease {
  id: string
  artistId: Artist['id']
  title: string
  type: 'track' | 'album'
  sources: [MusicSource]
}

function spotify(artistId: string, title: string, type: MusicRelease['type'], externalId: string): MusicRelease {
  return {
    id: 'spotify-' + externalId,
    artistId, title, type,
    sources: [{ provider: 'spotify', externalId, url: 'https://open.spotify.com/' + type + '/' + externalId }],
  }
}

// Each title and identifier was checked against Spotify's own release or embed page.
const releases = [
  spotify('the-hu', 'Wolf Totem', 'album', '7llI8I1yBGYutWAbVob3ls'),
  spotify('sim', 'The Rumbling', 'track', '6k0X05danQOXSBTVek5DU1'),
  spotify('oral-cigarettes', '狂乱 Hey Kids!!', 'track', '4lbtDvq5QBaCbVdG8knuBM'),
  spotify('hump-back', '拝啓、少年よ', 'track', '0aaZG5azeJei81A2WptwC8'),
  spotify('tempalay', 'そなちね', 'track', '4fw3oysz2mfzIPDvE0UPXt'),
  spotify('gongguan', '要不要跟我出去走一走', 'track', '4nNaEmvwoI8IOP0XtnzZJn'),
  spotify('hung', '一支小雨傘', 'track', '65hvfT9Ui34AQIEgYGi6zQ'),
  spotify('icyball', '能不能和我留在台北（陪我幾天）', 'album', '1dJKc7tL64EpUoqEj2f0JB'),
  spotify('fish-stick', '忘形', 'album', '6j8O4eJhY04dWNRrLSiTBx'),
]

export function releaseFor(artistId: string | undefined) {
  return releases.find((release) => release.artistId === artistId)
}

export function spotifyEmbed(release: MusicRelease | undefined) {
  const source = release?.sources[0]
  if (!release || !source || !/^[A-Za-z0-9]{22}$/.test(source.externalId)) return null
  return 'https://open.spotify.com/embed/' + release.type + '/' + source.externalId
}

export function spotifySearch(name: string) {
  return 'https://open.spotify.com/search/' + encodeURIComponent(name)
}

export function youtubeSearch(name: string) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name)
}
