import * as T from 'three'

// Short paths across the open quays and the footbridge.
const routes = [
  { x: 0, z: 5.7, rx: 3.1, rz: 0.62, y: 0.02, count: 4 },
  { x: 9.8, z: -2.65, rx: 3.6, rz: 0.76, y: 0.08, count: 3 },
  { x: 0, z: 11.62, rx: 0.49, rz: 1.7, y: 0.22, count: 2 },
]
const jackets = ['#f6cd8a', '#479b8c', '#cc6e59', '#5e70a1', '#e4b2a1']

export function addWalkers(root: T.Group, box: T.BufferGeometry, body: T.BufferGeometry,
  material: T.MeshStandardMaterial) {
  const count = routes.reduce((sum, route) => sum + route.count, 0)
  const legs = new T.InstancedMesh(box, material, count * 2)
  const torsos = new T.InstancedMesh(body, material, count)
  const heads = new T.InstancedMesh(body, material, count)
  for (const mesh of [legs, torsos, heads]) {
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
  }
  const color = new T.Color()
  for (let i = 0; i < count; i++) {
    const trousers = color.set(i % 2 ? '#253541' : '#4d5a64')
    legs.setColorAt(i * 2, trousers)
    legs.setColorAt(i * 2 + 1, trousers)
    torsos.setColorAt(i, color.set(jackets[i % jackets.length]))
    heads.setColorAt(i, color.set(i % 3 ? '#eac296' : '#9c7259'))
  }

  const pose = new T.Object3D()
  function place(mesh: T.InstancedMesh, i: number, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, yaw: number, stride = 0) {
    pose.position.set(x, y, z)
    pose.rotation.set(stride, yaw, 0, 'YXZ')
    pose.scale.set(sx, sy, sz)
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
  }

  function move(phase: number) {
    let person = 0
    routes.forEach((route, routeIndex) => {
      for (let step = 0; step < route.count; step++, person++) {
        const angle = phase + (step / route.count) * Math.PI * 2 + routeIndex * 0.74
        const x = route.x + Math.cos(angle) * route.rx
        const z = route.z + Math.sin(angle) * route.rz
        const yaw = Math.atan2(-Math.sin(angle) * route.rx, Math.cos(angle) * route.rz)
        const stride = Math.sin(phase * 21 + person * 2.5) * 0.38
        const bob = Math.abs(stride) * 0.065
        for (let foot = 0; foot < 2; foot++) {
          const shift = foot ? 0.055 : -0.055
          place(legs, person * 2 + foot, x + Math.cos(yaw) * shift, route.y + 0.135,
            z - Math.sin(yaw) * shift, 0.075, 0.266, 0.075, yaw, foot ? stride : -stride)
        }
        place(torsos, person, x, route.y + 0.335 + bob, z, 0.197, 0.24, 0.145, yaw)
        place(heads, person, x, route.y + 0.515 + bob, z, 0.137, 0.137, 0.137, yaw)
      }
    })
    for (const mesh of [legs, torsos, heads]) mesh.instanceMatrix.needsUpdate = true
  }

  move(0)
  return move
}
