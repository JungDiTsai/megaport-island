export type IslandSound = 'ocean' | 'wind' | 'heavy' | 'container' | 'warehouse' | 'vinyl' | 'boat'

const sampleRate = 24000
const fullTurn = 2 * Math.PI
const cache = new WeakMap<BaseAudioContext, Map<IslandSound, AudioBuffer>>()

function seededNoise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
}

function makeLoop(context: BaseAudioContext, seconds: number, sample: (time: number) => number) {
  const buffer = context.createBuffer(1, Math.round(seconds * sampleRate), sampleRate)
  const channel = buffer.getChannelData(0)
  const fadeSamples = Math.round(sampleRate * 0.052)
  for (let i = 0; i < channel.length; i++) {
    const edge = Math.min(1, i / fadeSamples, (channel.length - 1 - i) / fadeSamples)
    const taper = edge * edge * (3 - 2 * edge)
    channel[i] = sample(i / sampleRate) * taper
  }
  return buffer
}

function coast(context: BaseAudioContext, ocean: boolean) {
  const seconds = ocean ? 8 : 11
  const noise = seededNoise(ocean ? 139 : 723)
  let soft = 0
  let low = 0
  return makeLoop(context, seconds, (time) => {
    const white = noise()
    soft += (white - soft) * (ocean ? 0.09 : 0.055)
    low += (soft - low) * 0.007
    const phase = time * fullTurn / seconds
    const swell = ocean ? 0.47 + 0.31 * Math.sin(phase * 2 - 0.6) + 0.19 * Math.sin(phase)
      : 0.53 + 0.24 * Math.sin(phase + 2) + 0.12 * Math.sin(phase * 3)
    return ocean ? (soft * 0.7 + low * 0.8) * swell : (soft - low) * swell * 0.75
  })
}

function stage(context: BaseAudioContext, heavy: boolean) {
  const beat = heavy ? 60 / 116 : 60 / 92
  const noise = seededNoise(heavy ? 7234 : 187)
  const bassNotes = heavy ? [49, 49, 55, 46.25] : [65.4, 73.42, 58.27, 55]
  const accents = [0, 3, 5, 8, 10, 13, 15]
  let hiss = 0
  return makeLoop(context, beat * 16, (time) => {
    const count = Math.floor(time / beat)
    const tick = Math.floor(time / beat * 2)
    const beatTime = time - count * beat
    const tickTime = time - tick * beat / 2
    const white = noise()
    hiss += (white - hiss) * 0.22

    const kickOn = heavy ? count % 4 !== 3 : accents.includes(count)
    const kick = kickOn ? Math.sin(fullTurn * (44 * beatTime + 1.55 * (1 - Math.exp(-27 * beatTime)))) *
      Math.exp(-21 * beatTime) * (heavy ? 0.43 : 0.29) : 0
    const snare = count % 4 === (heavy ? 2 : 3) ? (white - hiss * 0.7) *
      Math.min(1, beatTime * 450) * Math.exp(-25 * beatTime) * 0.23 : 0
    const hat = (white - hiss) * Math.exp(-68 * tickTime) * (heavy ? 0.046 : 0.09)
    const note = bassNotes[Math.floor(count / 4) % bassNotes.length]
    const pitch = fullTurn * (heavy ? beatTime : tickTime) * note
    const voice = heavy ? Math.tanh(Math.sin(pitch) * 1.75 + Math.sin(pitch * 2) * 0.32) *
      Math.min(1, beatTime * 75) * Math.exp(-8 * beatTime) * 0.19
      : (Math.sin(pitch * 4) * 0.64 + Math.sin(pitch * 6.02) * 0.36) *
        Math.min(1, tickTime * 72) * Math.exp(-13 * tickTime) * (tick % 3 === 0 ? 0.16 : 0.08)
    return kick + snare + hat + voice
  })
}

function warehouse(context: BaseAudioContext) {
  const seconds = 8
  const frequencies = [130.8, 155.56, 196, 233.08].map((note) => Math.round(note * seconds) / seconds)
  return makeLoop(context, seconds, (time) => {
    const breath = fullTurn * time / seconds
    let sum = 0
    for (let i = 0; i < frequencies.length; i++) {
      const phase = fullTurn * time * frequencies[i] + 0.14 * Math.sin(breath * (i + 1))
      sum += (Math.sin(phase) + 0.16 * Math.sin(phase * 2 + i)) *
        (0.72 + 0.19 * Math.sin(breath + i)) * 0.063
    }
    return sum
  })
}

function vinyl(context: BaseAudioContext) {
  const noise = seededNoise(2027)
  let dust = 0
  let crackle = 0
  return makeLoop(context, 7, () => {
    const white = noise()
    dust += (white - dust) * 0.16
    if (Math.abs(white) > 0.9991) crackle += white * 0.27
    crackle *= 0.86
    return dust * 0.13 + (white - dust) * 0.017 + crackle
  })
}

function horn(context: BaseAudioContext) {
  const seconds = 1.6
  return makeLoop(context, seconds, (time) => {
    const attack = Math.sin(Math.min(1, time / 0.24) * Math.PI / 2)
    const release = Math.cos(Math.min(1, Math.max(0, time - 0.67) / 0.93) * Math.PI / 2)
    const pitch = fullTurn * (148 * time - 1.8 * time * time)
    return (Math.sin(pitch) + 0.43 * Math.sin(pitch * 1.024) + 0.23 * Math.sin(pitch * 2)) *
      0.17 * attack * release
  })
}

const generators: Record<IslandSound, (context: BaseAudioContext) => AudioBuffer> = {
  ocean: (context) => coast(context, true),
  wind: (context) => coast(context, false),
  heavy: (context) => stage(context, true),
  container: (context) => stage(context, false),
  warehouse,
  vinyl,
  boat: horn,
}

export function islandBuffer(context: BaseAudioContext, sound: IslandSound) {
  let buffers = cache.get(context)
  if (!buffers) {
    buffers = new Map()
    cache.set(context, buffers)
  }
  let buffer = buffers.get(sound)
  if (!buffer) {
    buffer = generators[sound](context)
    buffers.set(sound, buffer)
  }
  return buffer
}
