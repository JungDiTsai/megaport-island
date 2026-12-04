import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { makeAtmosphere, makeWater, type SceneMode } from './atmosphere'
import { defaultMix, type IslandAudioState, type IslandMix } from './audioSettings'
import { zones, type ZoneId } from './data'
import { makeHarbor } from './harbor'
import { createHarborAudio } from './harborAudio'

interface IslandOptions {
  canvas: HTMLCanvasElement
  onPick: (zone: ZoneId) => void
  onHover: (zone: ZoneId | null) => void
  onLost: () => void
  onAudioState: (state: IslandAudioState) => void
  markers: ReadonlyMap<ZoneId, HTMLButtonElement>
}

export function createIsland({ canvas, onPick, onHover, onLost, onAudioState, markers }: IslandOptions) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return null

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.outputColorSpace = T.SRGBColorSpace

  const scene = new T.Scene()
  const ambient = new T.HemisphereLight('#f9e7d2', '#738ca0', 2.05)
  const sun = new T.DirectionalLight('#ffe3b5', 2.1)
  sun.position.set(-19, 34, 18)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 26, bottom: -26, near: 1, far: 85 })
  sun.shadow.normalBias = 0.055
  sun.shadow.bias = -0.00025
  const water = makeWater()
  const harbor = makeHarbor()
  scene.add(ambient, sun, water.mesh, harbor.root)
  const atmosphere = makeAtmosphere(scene, ambient, sun, water, harbor.setLights)

  const home = new T.Vector3(-0.65, 0.2, 0.25)
  const homeOffset = new T.Vector3(33, 34, 41)
  const camera = new T.OrthographicCamera(-24, 24, 16, -16, 0.1, 220)
  camera.position.copy(home).add(homeOffset)
  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(home)
  controls.enableDamping = true
  controls.dampingFactor = 0.105
  controls.enablePan = true
  controls.minZoom = 0.75
  controls.maxZoom = 4
  controls.minPolarAngle = 0.25
  controls.maxPolarAngle = Math.PI * 0.46
  controls.zoomToCursor = true
  controls.update()
  const previousTarget = controls.target.clone()
  const audioFocus = controls.target.clone()
  let previousZoom = camera.zoom
  let audio: ReturnType<typeof createHarborAudio> | undefined
  let audioMix = defaultMix
  let audioDucked = false
  let sceneMode: SceneMode = 'day'

  async function enableAudio() {
    if (disposed) return
    try {
      if (!audio) {
        audio = createHarborAudio(onAudioState, harbor.boatAudioAnchor)
        audio.setMix(audioMix)
        audio.setDucked(audioDucked)
        audio.setMode(sceneMode)
      }
      await audio.enable(audioFocus, camera)
    } catch {
      audio?.dispose()
      audio = undefined
      if (!disposed) onAudioState('unavailable')
    }
  }

  function setAudioMix(mix: IslandMix) {
    audioMix = mix
    audio?.setMix(mix)
  }

  function setAudioDucked(ducked: boolean) {
    audioDucked = ducked
    audio?.setDucked(ducked)
  }

  function setMode(mode: SceneMode) {
    sceneMode = mode
    atmosphere.setMode(mode)
    audio?.setMode(mode)
  }

  const hitMaterial = new T.MeshBasicMaterial()
  const hits = zones.map((zone) => {
    const [width, depth] = zone.size
    const [x, z] = zone.position
    const height = zone.markerHeight - 0.35
    const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth), hitMaterial)
    mesh.position.set(x, height / 2, z)
    mesh.updateMatrixWorld()
    return mesh
  })
  const outlines = zones.map((zone) => {
    const [w, d] = zone.size.map((value) => value / 2)
    const points = [[-w, -d], [w, -d], [w, d], [-w, d]]
      .map(([x, z]) => new T.Vector3(x + zone.position[0], 0.083, z + zone.position[1]))
    const corners = new T.LineLoop(new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: zone.color }))
    corners.visible = false
    scene.add(corners)
    return corners
  })

  const ray = new T.Raycaster()
  const cursor = new T.Vector2()
  const point = new T.Vector3()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const { signal } = listeners
  const pointers = new Set<number>()
  let start: { x: number; y: number; id: number } | null = null
  let hover: ZoneId | null = null
  let selection: ZoneId | null = null
  let flight: { target: T.Vector3; position: T.Vector3; zoom: number } | null = null
  let width = 0
  let height = 0
  let dirty = true
  let frame = 0
  let disposed = false
  let photo = false

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    const halfHeight = Math.max(15, 23 / aspect)
    camera.left = -halfHeight * aspect
    camera.right = halfHeight * aspect
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    dirty = true
  }

  function pick(e: PointerEvent) {
    if (photo) return null
    const rect = canvas.getBoundingClientRect()
    cursor.set(2 * (e.clientX - rect.left) / rect.width - 1, 1 - 2 * (e.clientY - rect.top) / rect.height)
    ray.setFromCamera(cursor, camera)
    const hit = ray.intersectObjects(hits, false)[0]
    return hit ? zones[hits.indexOf(hit.object as typeof hits[number])].id : null
  }

  function paintHighlight() {
    outlines.forEach((line, i) => { line.visible = !photo && zones[i].id === (hover ?? selection) })
    dirty = true
  }

  function highlight(zone: ZoneId | null) {
    if (hover === zone) return
    hover = zone
    canvas.style.cursor = hover ? 'pointer' : ''
    onHover(hover)
    paintHighlight()
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointers.add(e.pointerId)
    start = pointers.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null
  }, { signal })
  canvas.addEventListener('pointermove', (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start = null
    if (e.pointerType === 'mouse') highlight(pointers.size ? null : pick(e))
  }, { signal })
  canvas.addEventListener('pointerup', (e) => {
    pointers.delete(e.pointerId)
    if (start?.id === e.pointerId && !pointers.size &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 6) {
      const zone = pick(e)
      if (zone) onPick(zone)
    }
    start = null
  }, { signal })
  function cancelPointer(e: PointerEvent) {
    pointers.delete(e.pointerId)
    if (start?.id === e.pointerId) start = null
  }
  canvas.addEventListener('pointercancel', cancelPointer, { signal })
  canvas.addEventListener('lostpointercapture', cancelPointer, { signal })
  canvas.addEventListener('pointerleave', () => highlight(null), { signal })
  controls.addEventListener('start', () => { flight = null })

  function navigate(id: ZoneId | null) {
    selection = id
    paintHighlight()
    const zone = zones.find((item) => item.id === id)
    const target = zone ? new T.Vector3(zone.position[0], 1.25, zone.position[1]) : home.clone()
    const offset = zone ? camera.position.clone().sub(controls.target) : homeOffset
    flight = { target, position: target.clone().add(offset), zoom: zone ? 2.12 : 1 }
  }

  function positionMarkers() {
    for (const zone of zones) {
      const button = markers.get(zone.id)
      if (!button) continue
      point.set(zone.position[0], zone.markerHeight, zone.position[1]).project(camera)
      const x = (point.x + 1) * width / 2
      const y = (1 - point.y) * height / 2
      button.hidden = x < 49 || x > width - 49 || y < 42 || y > height - 32 || Math.abs(point.z) > 1
      button.style.left = x + 'px'
      button.style.top = y + 'px'
    }
  }

  let previousTime = 0
  let animationTime = 0
  let lastRender = -Infinity
  let wasReduced = false
  function draw(time: number) {
    if (disposed) return
    const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.1) : 0
    previousTime = time
    const reduce = reducedMotion.matches
    const focusing = Boolean(flight)
    if (flight) {
      const close = camera.position.distanceToSquared(flight.position) < 0.0005 &&
        controls.target.distanceToSquared(flight.target) < 0.0005 && Math.abs(camera.zoom - flight.zoom) < 0.001
      const step = close || reduce ? 1 : 1 - Math.exp(-7 * delta)
      camera.position.lerp(flight.position, step)
      controls.target.lerp(flight.target, step)
      camera.zoom = T.MathUtils.lerp(camera.zoom, flight.zoom, step)
      camera.updateProjectionMatrix()
      if (step === 1) flight = null
      dirty = true
    }
    const moved = controls.update()
    // OrbitControls shifts its target when zooming toward the cursor. That is a visual offset only.
    if (focusing) audioFocus.copy(controls.target)
    else if (camera.zoom === previousZoom) audioFocus.add(controls.target).sub(previousTarget)
    previousTarget.copy(controls.target)
    previousZoom = camera.zoom
    const markerUpdate = dirty || moved
    const animate = !reduce && time - lastRender >= 32
    if (!reduce) animationTime = (animationTime + delta) % 18
    const phase = animationTime * (Math.PI / 9)
    const changing = atmosphere.update(delta, phase, reduce)
    if (markerUpdate || changing || animate || wasReduced !== reduce) {
      if (!reduce) harbor.animate(phase)
      renderer.render(scene, camera)
      if (markerUpdate) positionMarkers()
      lastRender = time
      dirty = false
    }
    audio?.update(audioFocus, camera, delta)
    wasReduced = reduce
    frame = requestAnimationFrame(draw)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  frame = requestAnimationFrame(draw)

  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    observer.disconnect()
    listeners.abort()
    audio?.dispose()
    controls.dispose()
    const geometries = new Set<T.BufferGeometry>()
    const materials = new Set<T.Material>([hitMaterial])
    hits.forEach((mesh) => geometries.add(mesh.geometry))
    scene.traverse((node) => {
      if (node instanceof T.InstancedMesh) node.dispose()
      if (!(node instanceof T.Mesh || node instanceof T.Line)) return
      geometries.add(node.geometry)
      const list = node.material as T.Material | T.Material[]
      for (const material of Array.isArray(list) ? list : [list]) materials.add(material)
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) {
      if (material instanceof T.MeshBasicMaterial) material.map?.dispose()
      material.dispose()
    }
    sun.shadow.dispose()
    renderer.dispose()
  }

  canvas.addEventListener('webglcontextlost', () => {
    dispose()
    onLost()
  }, { signal })

  function capture() {
    if (!disposed && (width !== canvas.clientWidth || height !== canvas.clientHeight)) resize()
    if (disposed || !width || !height) return Promise.resolve(null)
    renderer.render(scene, camera)
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  }

  function setPhoto(active: boolean) {
    photo = active
    highlight(null)
    paintHighlight()
  }

  return { navigate, highlight, setMode, setPhoto, capture, enableAudio, setAudioMix, setAudioDucked, dispose }
}
