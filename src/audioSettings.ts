export interface IslandMix {
  master: number
  ambient: number
  spatial: number
  muted: boolean
}

export type IslandAudioState = 'idle' | 'starting' | 'running' | 'suspended' | 'unavailable'

export const defaultMix: Readonly<IslandMix> = { master: 0.6, ambient: 0.55, spatial: 0.72, muted: false }
const key = 'megaport-island-audio-mix'

export function readIslandMix(): IslandMix {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof value !== 'object' || value === null) return { ...defaultMix }
    const saved = value as Partial<IslandMix>
    function level(channel: 'master' | 'ambient' | 'spatial') {
      const volume = saved[channel]
      return typeof volume === 'number' && Number.isFinite(volume)
        ? Math.min(1, Math.max(0, volume))
        : defaultMix[channel]
    }
    return { master: level('master'), ambient: level('ambient'), spatial: level('spatial'), muted: saved.muted === true }
  } catch {
    return { ...defaultMix }
  }
}

export function saveIslandMix(mix: IslandMix) {
  try {
    localStorage.setItem(key, JSON.stringify(mix))
  } catch {
    // The mixer still works for the current session when storage is unavailable.
  }
}
