import * as T from 'three'
import { addHarborLights, type StageLamp } from './harborLights'
import { addWalkers } from './harborPeople'

const ink = '#22313b'
const navy = '#2f4550'
const orange = '#ef8c4a'
const rust = '#b85945'
const cream = '#ffe1aa'
const teal = '#58a697'
const sand = '#caa57a'
const steel = '#94a9aa'
const fixtureColors = new Map([
  ['lamp-glow', { shell: '#e5cca2', glow: '#ffcb77' }],
  ['window-glow', { shell: ink, glow: '#f6a24d' }],
  ['stage-pink', { shell: '#e73e87', glow: '#ff409b' }],
  ['stage-blue', { shell: '#72afd0', glow: '#4fe1fb' }],
])

const coast: [number, number][] = [
  [-17, -7], [-12, -12], [1, -12], [3, -10.5], [13, -10.5],
  [17, -7], [17, 3], [15, 4.5], [15, 10], [12, 12],
  [5, 12], [1, 10], [-2, 10], [-4.4, 12], [-12, 12],
  [-16, 8], [-16, 2], [-18, -0.1],
]

export function makeHarbor() {
  const root = new T.Group()
  const boxGeometry = new T.BoxGeometry()
  const roundGeometry = new T.CylinderGeometry(0.5, 0.5, 1, 24)
  const lowPolyGeometry = new T.CylinderGeometry(0.5, 0.68, 1, 7)
  const materials = new Map<string, T.MeshStandardMaterial>()
  const batches = new Map<string, { geometry: T.BufferGeometry; color: string; matrices: T.Matrix4[]; parent: T.Group }>()
  const lamps: T.Vector3Tuple[] = []
  const stages: StageLamp[] = []
  const boats: { group: T.Group; x: number; z: number; offset: number }[] = []
  const flagPhase = { value: 0 }
  const flagGeometry = new T.PlaneGeometry(0.91, 0.48, 6, 2)
  const flagMaterials = new Map<string, T.MeshStandardMaterial>()
  const transform = new T.Object3D()
  let seed = 9128

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function paint(color: string) {
    const existing = materials.get(color)
    if (existing) return existing
    const fixture = fixtureColors.get(color)
    const material = new T.MeshStandardMaterial({
      color: fixture?.shell ?? color, emissive: fixture?.glow ?? '#000000',
      emissiveIntensity: 0, roughness: 0.95,
    })
    materials.set(color, material)
    return material
  }

  function solid(geometry: T.BufferGeometry, color: string, x: number, y: number, z: number,
    w: number, h: number, d: number, rx = 0, ry = 0, rz = 0, parent = root) {
    const key = parent.id + ':' + geometry.id + ':' + color
    let batch = batches.get(key)
    if (!batch) {
      batch = { geometry, color, matrices: [], parent }
      batches.set(key, batch)
    }
    transform.position.set(x, y, z)
    transform.rotation.set(rx, ry, rz)
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    batch.matrices.push(transform.matrix.clone())
  }

  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number,
    rx = 0, ry = 0, rz = 0, parent = root) {
    solid(boxGeometry, color, x, y, z, w, h, d, rx, ry, rz, parent)
  }

  function disk(color: string, x: number, y: number, z: number, radius: number, height: number, rx = 0) {
    solid(roundGeometry, color, x, y, z, radius * 2, height, radius * 2, rx)
  }

  function bar(color: string, a: T.Vector3Tuple, b: T.Vector3Tuple, thickness: number, parent = root) {
    const from = new T.Vector3(...a)
    const direction = new T.Vector3(...b).sub(from)
    const center = from.addScaledVector(direction, 0.5)
    const rotation = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.clone().normalize()),
    )
    box(color, center.x, center.y, center.z, thickness, direction.length(), thickness,
      rotation.x, rotation.y, rotation.z, parent)
  }

  function extrude(points: [number, number][], depth: number, color: string, parent = root) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    const mesh = new T.Mesh(geometry, paint(color))
    mesh.castShadow = parent === root
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function land(points: [number, number][], top: number, depth: number, color: string) {
    const mesh = extrude(points, depth, color)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = top
  }

  function sign(label: string, x: number, y: number, z: number, width: number, height: number,
    color = cream, background = ink, floor = false) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.max(64, Math.round(512 * height / width))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18)
    ctx.fillStyle = color
    ctx.font = '900 ' + Math.min(120, canvas.height * 0.61) + 'px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, canvas.width / 2, canvas.height * 0.52, canvas.width - 40)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }))
    mesh.position.set(x, y, z)
    if (floor) mesh.rotation.x = -Math.PI / 2
    root.add(mesh)
  }

  function container(x: number, y: number, z: number, color: string) {
    const width = 4.75
    const front = z + 0.83
    box(color, x, y + 0.77, z, width, 1.54, 1.65)
    for (let rib = -2.05; rib <= 2.1; rib += 0.28) {
      box(color, x + rib, y + 0.78, front, 0.087, 1.38, 0.12)
      box(color, x + rib, y + 1.54, z, 0.085, 0.065, 1.56)
    }
    for (const edge of [-1, 1]) {
      box(cream, x + edge * 2.34, y + 0.77, front + 0.01, 0.095, 1.56, 0.12)
      box(color, x, y + 0.77 + edge * 0.72, front + 0.045, width, 0.105, 0.12)
      box(steel, x + width / 2 + 0.02, y + 0.79, z + edge * 0.38, 0.08, 1.3, 0.065)
    }
  }

  function speaker(x: number, y: number, z: number, scale = 1) {
    box(ink, x, y + 0.56 * scale, z, 0.82 * scale, 1.12 * scale, 0.63 * scale)
    for (const [level, radius] of [[0.35, 0.25], [0.82, 0.14]]) {
      disk(steel, x, y + level * scale, z + 0.32 * scale, radius * scale, 0.04, Math.PI / 2)
      disk(navy, x, y + level * scale, z + 0.35 * scale, radius * 0.72 * scale, 0.05, Math.PI / 2)
    }
  }

  function stage(x: number, z: number, width: number, height: number, accent: string, label: string) {
    const front = z + 1.65
    box(ink, x, 0.35, z, width + 0.8, 0.64, 4.5)
    box('#546367', x, 0.69, z, width + 0.5, 0.12, 4.4)
    box(navy, x, height / 2, z - 1.66, width, height - 0.3, 0.13)
    box(ink, x, height + 0.12, z, width + 0.7, 0.32, 3.8)
    box(accent, x, height + 0.29, front, width + 0.75, 0.16, 0.38)
    sign(label, x, height - 0.15, front + 0.205, width * 0.73, 0.46, cream)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const postX = x + side * width / 2
        const postZ = z + end * 1.6
        box(steel, postX, height / 2, postZ, 0.19, height, 0.19)
        box(steel, postX - side * 0.34, height / 2, postZ, 0.1, height, 0.1)
        for (let level = 0.72; level + 0.55 < height; level += 0.55) {
          bar(steel, [postX, level, postZ], [postX - side * 0.34, level + 0.55, postZ], 0.075)
        }
      }
      speaker(x + side * (width / 2 - 0.6), 0.74, front - 0.27)
      speaker(x + side * (width / 2 - 0.6), 1.85, front - 0.27, 0.85)
    }
    for (let step = 0; step < 3; step++) {
      box(steel, x, 0.11 + step * 0.105, front + 0.96 - step * 0.25, 1.65, 0.22 + step * 0.21, 0.3)
    }
    for (let light = -2; light <= 2; light++) {
      const lx = x + light * width / 7
      box(ink, lx, height - 0.44, front - 0.03, 0.26, 0.24, 0.26)
      disk(light % 2 ? 'stage-blue' : 'stage-pink', lx, height - 0.45, front + 0.107, 0.102, 0.06, Math.PI / 2)
    }
    const stageColors = width > 5 ? ['#ff53b0', '#50d9ff'] : ['#64dfff']
    stageColors.forEach((color, index) => {
      const side = index === 0 ? -1 : 1
      stages.push({
        from: [x + side * width / 7, height - 0.45, front + 0.13],
        to: [x + side * width * 0.29, 0.09, front + 2.1], color,
      })
    })
    for (let stripe = -2; stripe <= 2; stripe++) {
      box(stripe % 2 ? steel : accent, x + stripe * 0.32, 1.4, z - 1.32, 0.19, 0.96 - Math.abs(stripe) * 0.18, 0.065)
    }
    disk(ink, x + 0.75, 1.06, z - 0.4, 0.31, 0.23, Math.PI / 2)
    disk(cream, x + 0.75, 1.06, z - 0.265, 0.25, 0.02, Math.PI / 2)
    bar(steel, [x - 0.7, 0.74, z + 0.75], [x - 0.7, 1.79, z + 0.55], 0.034)
  }

  function warehouse(x: number, z: number, w: number, d: number, title: string) {
    const wall = 3
    const front = z + d / 2
    box(rust, x, wall / 2, z, w, wall, d)
    const roof = extrude([[-w / 2 - 0.18, 0], [w / 2 + 0.18, 0], [0, 1.45]], d + 0.42, '#8b4638')
    roof.position.set(x, wall, z - d / 2 - 0.21)
    const roofSlope = Math.atan2(1.45, w / 2 + 0.18)
    for (const side of [-1, 1]) {
      for (let seam = -d / 2; seam <= d / 2 + 0.1; seam += 0.36) {
        box('#a46854', x + side * w / 4, wall + 0.76, z + seam, w / 2 + 0.4, 0.06, 0.05, 0, 0, -side * roofSlope)
      }
      box(cream, x + side * (w / 2 - 0.1), wall / 2, front + 0.025, 0.16, wall, 0.1)
      box('#e9bd89', x + side * (w * 0.32), 1.65, front + 0.02, 0.75, 1.22, 0.08)
      box('window-glow', x + side * (w * 0.32), 1.66, front + 0.07, 0.57, 0.99, 0.03)
      box(cream, x + side * (w * 0.32), 1.65, front + 0.099, 0.065, 0.99, 0.025)
    }
    box(cream, x, 0.2, front + 0.035, w, 0.3, 0.08)
    box(navy, x, 0.91, front + 0.09, 1.62, 1.8, 0.14)
    disk(navy, x, 1.78, front + 0.09, 0.81, 0.14, Math.PI / 2)
    sign(title, x, 2.77, front + 0.125, w * 0.73, 0.38, cream, '#663e33')
    for (let row = 1; row < 10; row++) {
      for (let tile = -w / 2 + 0.2 + (row % 2) * 0.28; tile < w / 2 - 0.29; tile += 0.56) {
        if (Math.abs(tile) < 0.87 || (Math.abs(tile) > w * 0.32 - 0.4 && Math.abs(tile) < w * 0.32 + 0.4)) continue
        box(random() < 0.38 ? '#d77b5a' : '#a54f43', x + tile, 0.28 * row, front + 0.011, 0.5, 0.23, 0.06)
      }
    }
  }

  function flag(x: number, z: number, color: string, height = 3.3) {
    disk(ink, x, 0.12, z, 0.19, 0.18)
    disk(steel, x, height / 2, z, 0.053, height)
    let material = flagMaterials.get(color)
    if (!material) {
      material = new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 1 })
      material.customProgramCacheKey = () => 'megaport-flag'
      material.onBeforeCompile = (shader) => {
        shader.uniforms.flagPhase = flagPhase
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float flagPhase;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float wind = flagPhase * 5.0 + modelMatrix[3].x * 0.4;
            transformed.z += sin(wind - uv.x * 5.5 + uv.y) * uv.x * 0.15;
            transformed.y += sin(wind - uv.x * 4.0) * uv.x * 0.04;
          `)
      }
      flagMaterials.set(color, material)
    }
    const cloth = new T.Mesh(flagGeometry, material)
    cloth.position.set(x + 0.45, height - 0.43, z)
    cloth.rotation.y = -0.32
    root.add(cloth)
  }

  function lamp(x: number, z: number) {
    disk(navy, x, 1.15, z, 0.057, 2.3)
    box(navy, x, 2.31, z + 0.13, 0.14, 0.13, 0.41)
    box('lamp-glow', x, 2.25, z + 0.24, 0.13, 0.06, 0.17)
    lamps.push([x, 0.081, z + 0.35])
  }

  function boat(x: number, z: number, color: string, scale: number) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    root.add(group)
    boats.push({ group, x, z, offset: boats.length * 2.1 })
    function part(color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
      box(color, x, y, z, w, h, d, 0, yaw, 0, group)
    }
    const body: [number, number][] = [[-2.2, -0.54], [1.15, -0.7], [2.28, 0], [1.15, 0.7], [-2.2, 0.54]]
    const hull = extrude(body, 0.58, color, group)
    hull.rotation.set(Math.PI / 2, 0, -0.18)
    hull.scale.setScalar(scale)
    hull.position.y = -0.95
    part(cream, -0.48 * scale, -0.69, 0, 1.34 * scale, 0.48, 0.98 * scale, 0.18)
    part(navy, -0.49 * scale, -0.57, 0.48 * scale, 1.04 * scale, 0.22, 0.05, 0.18)
    part(cream, -0.44 * scale, -0.43, 0, 1.65 * scale, 0.12, 1.1 * scale, 0.18)
    part(navy, -1.46 * scale, -0.65, 0, 0.34, 0.69, 0.35)
    bar(steel, [-0.64 * scale, -0.44, 0], [-0.64 * scale, 0.77, 0], 0.06, group)
    part(orange, -0.34 * scale, 0.61, 0, 0.56 * scale, 0.25, 0.04)
    for (const side of [-1, 1]) {
      for (let streak = 0; streak < 3; streak++) {
        part('#4b8890', -(2.7 + streak * 0.63) * scale, -1.33,
          side * (0.58 + streak * 0.22) * scale, 0.62 * scale, 0.008, 0.04, side * 0.18)
      }
    }
  }

  land(coast, -0.18, 1.7, '#485964')
  land(coast, 0.015, 0.26, sand)

  for (let i = 0; i < coast.length; i++) {
    const [x, z] = coast[i]
    const [nextX, nextZ] = coast[(i + 1) % coast.length]
    bar('#ede0b3', [x, 0, z], [nextX, 0, nextZ], 0.115)
    const length = Math.hypot(nextX - x, nextZ - z)
    for (let step = 0.85; step < length - 0.5; step += 1.6) {
      const t = step / length
      const bx = x + (nextX - x) * t
      const bz = z + (nextZ - z) * t
      disk(ink, bx, 0.16, bz, 0.11, 0.34)
      disk(cream, bx, 0.33, bz, 0.135, 0.06)
      disk(ink, bx * 1.01, -0.69, bz * 1.01, 0.24, 0.11, Math.PI / 2)
    }
  }

  // Heavy Dock
  box('#9b9382', -9.7, 0.035, -6.25, 10.6, 0.06, 8)
  stage(-9.65, -7.15, 7.65, 4.82, orange, 'HEAVY DOCK')
  for (let i = 0; i < 9; i++) box(cream, -13.7 + i * 1.03, 0.074, -2.55, 0.53, 0.015, 0.086)
  lamp(-14.45, -3.4)
  lamp(-5.35, -3.4)

  // Container Stage
  box('#9d9c82', -9.5, 0.034, 5.9, 10.2, 0.06, 8.3)
  container(-11.7, 0.06, 3, teal)
  container(-11.2, 1.6, 3, orange)
  container(-6.75, 0.06, 3, '#d7b46d')
  container(-11.7, 0.06, 8.8, rust)
  container(-11.18, 1.6, 8.8, '#568b9b')
  sign('PIER 02', -11.18, 2.42, 9.684, 2.75, 0.47, cream, navy)
  stage(-7.12, 6.15, 3.65, 2.9, teal, 'CONTAINER')
  box(orange, -6.9, 0.12, 10.2, 3.2, 0.2, 0.8)
  for (const x of [-14.4, -4.85]) flag(x, 8.5, teal)

  // Sea Breeze Warehouse
  box('#d4ad87', 8.8, 0.034, -6.4, 11.4, 0.06, 8.7)
  warehouse(6, -7, 4.8, 4.8, 'PIER WAREHOUSE')
  warehouse(11.45, -7.4, 4.72, 5.5, 'SEA BREEZE')
  box(steel, 11.2, 0.11, -3.2, 2.8, 0.2, 0.65)
  lamp(4.3, -2.94)
  lamp(14.1, -3.22)

  // Record Store and oversized turntable
  box('#af9272', 9.5, 0.035, 6.66, 9.9, 0.06, 8.15)
  box('#608f87', 8.8, 1.02, 3.73, 5.64, 1.94, 2.45)
  box(cream, 8.8, 2.06, 3.73, 5.94, 0.24, 2.73)
  box('window-glow', 8.43, 0.92, 5.01, 3.65, 1.48, 0.08)
  for (let i = 0; i < 11; i++) box(i % 2 ? cream : orange, 6.14 + i * 0.53, 1.85, 5.27, 0.53, 0.15, 0.73, 0.17)
  sign('RECORD SHOP', 8.8, 2.27, 5.105, 5.16, 0.41, cream, navy)
  box('#875c4d', 10.1, 0.42, 7.95, 5.9, 0.72, 4.52)
  box(cream, 10.1, 0.825, 7.95, 5.93, 0.16, 4.52)
  disk(ink, 9.5, 0.965, 7.94, 1.94, 0.15)
  for (let groove = 1.82; groove >= 0.62; groove -= 0.155) {
    disk('#46555b', 9.5, 1.05 + (1.82 - groove) * 0.045, 7.94, groove, 0.018)
    disk(ink, 9.5, 1.064 + (1.82 - groove) * 0.045, 7.94, groove - 0.033, 0.015)
  }
  disk(orange, 9.5, 1.16, 7.94, 0.54, 0.053)
  disk(cream, 9.5, 1.205, 7.94, 0.063, 0.08)
  disk(navy, 12.46, 1.1, 6.17, 0.25, 0.37)
  bar(steel, [12.46, 1.32, 6.17], [12.16, 1.32, 7.92], 0.12)
  bar(steel, [12.16, 1.32, 7.92], [11.13, 1.3, 8.52], 0.12)
  box(orange, 11.11, 1.26, 8.56, 0.38, 0.13, 0.23, 0, 0.42)
  lamp(13.97, 5.76)

  // Central Plaza
  disk('#a08974', 0, 0.075, 0.9, 3.47, 0.12)
  disk(cream, 0, 0.142, 0.9, 3.2, 0.08)
  disk('#d6b78c', 0, 0.189, 0.9, 2.94, 0.044)
  sign('大港島', 0, 0.215, 2.25, 3.4, 1.29, cream, '#784839', true)
  box(navy, 0, 1.74, -0.73, 3.38, 1.18, 0.18)
  sign('MEGAPORT', 0, 1.81, -0.631, 3.14, 0.83, cream, '#784839')
  for (const dx of [-1.44, 1.44]) box(ink, dx, 0.66, -0.73, 0.13, 1.32, 0.13)
  flag(-2.85, 0, rust)
  flag(2.45, 0.2, teal, 3.7)
  flag(-0.94, -2.58, orange, 4)
  flag(1.44, 4, '#b7cafb', 2.65)
  bar(ink, [-2.85, 3.03, 0], [2.45, 3.27, 0.2], 0.034)
  for (let i = 0; i < 9; i++) {
    const x = -2.54 + i * 0.55
    box([rust, cream, teal, orange][i % 4], x, 2.94 + i * 0.026, 0.1, 0.29, 0.33, 0.034, 0, 0, i % 2 ? 0.25 : -0.18)
  }

  // Quay fixtures, a cargo crane, footbridge and harbor traffic.
  for (const x of [-17.75, -15.95]) {
    box(orange, x, 2.83, -3.4, 0.35, 5.66, 0.36)
    box(steel, x, 0.15, -3.4, 0.65, 0.31, 0.71)
    bar(orange, [x, 0.35, -3.4], [x, 5.55, -4.85], 0.15)
  }
  box(orange, -16.86, 5.73, -4.02, 2.55, 0.34, 2.3)
  bar(orange, [-16.84, 5.8, -4.4], [-21.5, 5.8, -4.4], 0.24)
  bar(orange, [-16.84, 6.99, -4.4], [-21.5, 5.8, -4.4], 0.17)
  const trolley = new T.Group()
  trolley.position.set(-20.5, 5.67, -4.4)
  const cable = new T.Mesh(boxGeometry, paint(ink))
  cable.scale.set(0.045, 3.9, 0.045)
  cable.position.y = -1.95
  const cargo = new T.Group()
  cargo.position.y = -4.07
  trolley.add(cable, cargo)
  box('#d5b36d', 0, 0, 0, 1.38, 0.48, 0.57, 0, 0, 0, cargo)
  for (let rib = -5; rib <= 5; rib++) {
    box(orange, rib * 0.112, 0, 0.291, 0.034, 0.43, 0.03, 0, 0, 0, cargo)
  }
  root.add(trolley)
  box(navy, 0, -0.06, 11.47, 2.85, 0.42, 4.36)
  for (let p = 9.55; p < 13.45; p += 0.28) {
    box('#b9805e', 0, 0.17, p, 2.85, 0.09, 0.25)
  }
  for (const x of [-1.32, 1.32]) {
    for (const z of [9.67, 11.01, 12.34, 13.58]) box(cream, x, 0.56, z, 0.12, 0.82, 0.12)
    box(cream, x, 0.97, 11.6, 0.1, 0.095, 4.02)
  }
  for (const x of [-5.4, -2.3, 2.1, 4.86]) lamp(x, 8.3)
  for (let i = 0; i < 17; i++) box(cream, -6.8 + 0.8 * i, 0.034, 5.45, 0.43, 0.022, 0.085)
  boat(-21.9, 3.5, rust, 1.04)
  boat(12.7, 15.23, teal, 1.2)
  boat(19.1, -11.1, orange, 0.75)
  for (const [x, z] of [[-19.8, 9.8], [17.6, 9.2], [4.9, 16.2], [-20.2, -11.2]]) {
    disk(orange, x, -1.35, z, 0.25, 0.27)
    disk(cream, x, -1.13, z, 0.146, 0.28)
  }

  const crowdColors = [rust, cream, navy, teal, '#dba558', '#8c7f87']
  for (const [cx, cz, width, depth, count] of [
    [-9.45, -2.16, 7.5, 1.0, 26], [-10.04, 6.8, 2.7, 2.1, 14],
    [8.7, -2.85, 7.5, 0.88, 13], [0, 4.85, 4.2, 1.1, 14], [5.9, 7.45, 1.2, 4.4, 9],
  ]) {
    for (let person = 0; person < count; person++) {
      const x = cx + (random() - 0.5) * width
      const z = cz + (random() - 0.5) * depth
      const color = crowdColors[Math.floor(random() * crowdColors.length)]
      box(ink, x, 0.15, z, 0.118, 0.28, 0.095)
      solid(lowPolyGeometry, color, x, 0.345, z, 0.187, 0.24, 0.145)
      solid(lowPolyGeometry, person % 3 ? '#e0b68e' : '#9c7259', x, 0.524, z, 0.126, 0.131, 0.126)
    }
  }

  for (const { geometry, color, matrices, parent } of batches.values()) {
    const mesh = new T.InstancedMesh(geometry, paint(color), matrices.length)
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    mesh.castShadow = parent === root
    mesh.receiveShadow = true
    parent.add(mesh)
  }

  const fixtures = [...fixtureColors.keys()].map(paint)
  const setLights = addHarborLights(root, lamps, stages, fixtures)
  const moveWalkers = addWalkers(root, boxGeometry, lowPolyGeometry, paint('#ffffff'))

  function animate(phase: number) {
    for (const { group, x, z, offset } of boats) {
      const drift = phase + offset
      group.position.set(x + Math.sin(drift) * 1.28, Math.sin(drift * 3) * 0.1, z + Math.cos(drift) * 0.62)
      group.rotation.y = Math.sin(drift) * 0.09
      group.rotation.z = Math.cos(drift * 3) * 0.028
    }
    flagPhase.value = phase
    const cableLength = 3.15 + Math.cos(phase * 2) * 0.72
    trolley.position.x = -19.65 + Math.sin(phase) * 1.16
    cable.scale.y = cableLength
    cable.position.y = -cableLength / 2
    cargo.position.y = -cableLength - 0.17
    cargo.rotation.y = Math.sin(phase * 2) * 0.15
    moveWalkers(phase)
  }

  return { root, setLights, animate, boatAudioAnchor: boats[0].group }
}
