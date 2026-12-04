import * as T from 'three'
import { defaultMix, type IslandAudioState, type IslandMix } from './audioSettings'
import type { SceneMode } from './atmosphere'
import { zones } from './data'
import { islandBuffer, type IslandSound } from './soundBuffers'

const zoneSources = {
  heavy: { refDistance: 3, rolloff: 1.65, volume: 0.53 },
  container: { refDistance: 2.7, rolloff: 1.65, volume: 0.48 },
  warehouse: { refDistance: 3.2, rolloff: 1.45, volume: 0.43 },
  record: { refDistance: 2.2, rolloff: 1.9, volume: 0.44 },
} as const

const profiles = {
  day: { ambient: 1, spatial: 1 },
  sunset: { ambient: 0.79, spatial: 0.94 },
  night: { ambient: 0.56, spatial: 1.1 },
} as const

export function createHarborAudio(onState: (state: IslandAudioState) => void, boatAnchor: T.Object3D) {
  // Three.js owns the shared AudioContext. The island owns only its graph and sources.
  const listener = new T.AudioListener()
  const context = listener.context
  const audioWorld = new T.Group()
  const anchor = new T.Object3D()
  audioWorld.add(anchor)
  anchor.add(listener)
  const sounds: T.Audio<AudioNode>[] = []
  const stageFilters: { sound: T.PositionalAudio; filter: BiquadFilterNode; cutoff: number }[] = []
  const aim = new T.Vector3()
  const position = new T.Vector3()
  const boatPosition = new T.Vector3()
  const events = new AbortController()
  let mix: IslandMix = { ...defaultMix }
  let mode: SceneMode = 'day'
  let boat: T.PositionalAudio | undefined
  let nextHornAt = Infinity
  let hornPlayed = false
  let started = false
  let disposed = false
  let pending: Promise<void> | null = null
  let cancelResume: (() => void) | undefined
  let preResumeTimer = 0
  let lastReported: IslandAudioState = 'idle'

  const ambient = context.createGain()
  const spatial = context.createGain()
  const duck = context.createGain()
  const volume = context.createGain()
  const visibility = context.createGain()
  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -13
  compressor.knee.value = 14
  compressor.ratio.value = 5
  compressor.attack.value = 0.01
  compressor.release.value = 0.24
  volume.gain.value = 0
  visibility.gain.value = document.hidden ? 0 : 1
  ambient.connect(duck)
  spatial.connect(duck)
  duck.connect(volume).connect(visibility).connect(compressor).connect(listener.getInput())

  function ramp(gain: GainNode, target: number, time = 0.08) {
    gain.gain.setTargetAtTime(target, context.currentTime, time)
  }

  function applyProfile(time: number) {
    ramp(ambient, mix.ambient * profiles[mode].ambient, time)
    ramp(spatial, mix.spatial * profiles[mode].spatial, time)
  }

  function setMix(next: IslandMix) {
    if (mix.muted && !next.muted) nextHornAt = Math.max(nextHornAt, context.currentTime + 5)
    mix = next
    applyProfile(0.08)
    ramp(volume, started && !mix.muted ? mix.master : 0)
  }

  function setMode(next: SceneMode) {
    if (mode === next) return
    mode = next
    applyProfile(0.34)
  }

  function setDucked(ducked: boolean) {
    ramp(duck, ducked ? 0.2 : 1, 0.15)
  }

  function attach<TSound extends T.Audio<AudioNode>>(sound: TSound, id: IslandSound, output: GainNode, level: number, loop = true) {
    sounds.push(sound)
    sound.name = id + ' sound'
    sound.gain.disconnect(listener.getInput())
    sound.gain.connect(output)
    sound.setBuffer(islandBuffer(context, id))
    sound.setLoop(loop)
    sound.setVolume(level)
    audioWorld.add(sound)
    return sound
  }

  function registerSounds() {
    attach(new T.Audio(listener), 'ocean', ambient, 0.35)
    attach(new T.Audio(listener), 'wind', ambient, 0.23)
    for (const zone of zones) {
      if (zone.id === 'plaza') continue
      const config = zoneSources[zone.id]
      const sound = new T.PositionalAudio(listener)
      sound.position.set(zone.position[0], 1.05, zone.position[1])
      sound.panner.panningModel = 'HRTF'
      sound.setDistanceModel('inverse').setRefDistance(config.refDistance).setRolloffFactor(config.rolloff)
      if (zone.id !== 'record') {
        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.Q.value = 0.6
        sound.setFilter(filter)
        stageFilters.push({ sound, filter, cutoff: 0 })
      }
      attach(sound, zone.id === 'record' ? 'vinyl' : zone.id, spatial, config.volume)
    }
    boat = attach(new T.PositionalAudio(listener), 'boat', spatial, 0.21, false)
    boat.setDistanceModel('inverse').setRefDistance(3.6).setRolloffFactor(1.1)
    nextHornAt = context.currentTime + 12
  }

  function updateStageFilters() {
    for (const stage of stageFilters) {
      const reference = stage.sound.getRefDistance()
      const distance = stage.sound.position.distanceTo(anchor.position)
      const fade = T.MathUtils.clamp((distance - reference) / (25 - reference), 0, 1)
      const cutoff = 6600 * Math.pow(640 / 6600, Math.sqrt(fade))
      if (Math.abs(stage.cutoff - cutoff) < 12) continue
      if (!stage.cutoff) stage.filter.frequency.value = cutoff
      else stage.filter.frequency.setTargetAtTime(cutoff, context.currentTime, 0.11)
      stage.cutoff = cutoff
    }
  }

  function updateBoat() {
    if (!boat) return false
    if (!boat.isPlaying && context.currentTime >= nextHornAt && !mix.muted && mix.master > 0 && mix.spatial > 0) {
      if (hornPlayed) boat.disconnect()
      boat.play()
      hornPlayed = true
      nextHornAt = context.currentTime + 36
    }
    if (!boat.isPlaying) return false
    boatAnchor.getWorldPosition(boatPosition)
    boatPosition.y += 0.7
    if (boat.position.distanceToSquared(boatPosition) < 0.000001) return false
    boat.position.copy(boatPosition)
    return true
  }

  function update(focus: T.Vector3, camera: T.Camera, delta: number, initial = false) {
    if (disposed || !started || context.state !== 'running' || document.hidden) return
    position.set(focus.x, 0.82, focus.z)
    const step = initial ? 1 : 1 - Math.exp(-9 * delta)
    const positionChanged = anchor.position.distanceToSquared(position) > 0.000001
    if (positionChanged || initial) anchor.position.lerp(position, step)
    if (positionChanged || initial) updateStageFilters()

    camera.getWorldDirection(aim)
    let facingChanged = false
    if (aim.x * aim.x + aim.z * aim.z > 0.0001) {
      const yaw = Math.atan2(-aim.x, -aim.z)
      const difference = Math.atan2(Math.sin(yaw - anchor.rotation.y), Math.cos(yaw - anchor.rotation.y))
      facingChanged = Math.abs(difference) > 0.0005
      if (facingChanged || initial) anchor.rotation.y += difference * step
    }
    const boatMoved = updateBoat()
    if (positionChanged || facingChanged || initial || boatMoved) audioWorld.updateMatrixWorld(true)
  }

  function report(state: IslandAudioState) {
    if (state !== lastReported) {
      lastReported = state
      onState(state)
    }
  }

  async function start(focus: T.Vector3, camera: T.Camera) {
    report('starting')
    const resumed = await new Promise<boolean>((resolve) => {
      cancelResume = () => resolve(false)
      preResumeTimer = window.setTimeout(cancelResume, 3600)
      // Call resume synchronously from the Enable Sound gesture.
      context.resume().then(() => resolve(true), () => resolve(false))
    }).finally(() => {
      window.clearTimeout(preResumeTimer)
      cancelResume = undefined
    })
    if (disposed) return
    if (!resumed || context.state !== 'running') {
      report(context.state === 'closed' ? 'unavailable' : 'suspended')
      return
    }
    if (!started) {
      registerSounds()
      for (const sound of sounds) {
        if (sound.loop) sound.play()
      }
      started = true
    }
    update(focus, camera, 0, true)
    setMix(mix)
    report('running')
  }

  function enable(focus: T.Vector3, camera: T.Camera) {
    if (disposed) return Promise.resolve()
    pending ??= start(focus, camera).finally(() => { pending = null })
    return pending
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelResume?.()
    window.clearTimeout(preResumeTimer)
    events.abort()
    for (const sound of sounds) {
      if (sound.isPlaying) sound.stop()
      sound.disconnect()
      sound.gain.disconnect()
      sound.removeFromParent()
    }
    sounds.length = 0
    stageFilters.length = 0
    boat = undefined
    anchor.remove(listener)
    anchor.removeFromParent()
    for (const node of [ambient, spatial, duck, volume, visibility, compressor, listener.gain]) node.disconnect()
  }

  context.addEventListener('statechange', () => {
    if (started && !disposed) report(context.state === 'running' ? 'running' :
      context.state === 'closed' ? 'unavailable' : 'suspended')
  }, { signal: events.signal })
  function syncVisibility() {
    ramp(visibility, document.hidden ? 0 : 1, 0.05)
    if (!document.hidden) nextHornAt = Math.max(nextHornAt, context.currentTime + 5)
  }
  document.addEventListener('visibilitychange', syncVisibility, { signal: events.signal })
  window.addEventListener('pageshow', syncVisibility, { signal: events.signal })
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) ramp(visibility, 0, 0.025)
    else dispose()
  }, { signal: events.signal })

  return { enable, setMix, setDucked, setMode, update, dispose }
}
