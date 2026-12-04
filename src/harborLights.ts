import * as T from 'three'

export interface StageLamp {
  from: T.Vector3Tuple
  to: T.Vector3Tuple
  color: string
}

export function addHarborLights(root: T.Group, lamps: T.Vector3Tuple[], stages: StageLamp[],
  fixtures: T.MeshStandardMaterial[]) {
  const lampSpill = { value: 0 }
  const poolMaterial = new T.ShaderMaterial({
    uniforms: { level: lampSpill },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec2 poolUV;
      void main() {
        poolUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 poolUV;
      uniform float level;
      void main() {
        float edge = max(0., 1. - length(poolUV * 2. - 1.));
        gl_FragColor = vec4(1., .62, .27, level * edge * edge * .45);
      }
    `,
  })
  const pools = new T.InstancedMesh(new T.PlaneGeometry(3.7, 3.7), poolMaterial, lamps.length)
  const matrix = new T.Matrix4().makeRotationX(-Math.PI / 2)
  lamps.forEach(([x, y, z], index) => pools.setMatrixAt(index, matrix.setPosition(x, y, z)))
  pools.visible = false
  root.add(pools)

  const coneGeometry = new T.ConeGeometry(1, 1, 20, 1, true)
  const beams = stages.map(({ from, to, color }) => {
    const beamColor = new T.Color(color)
    const light = new T.SpotLight(beamColor, 0, 11, 0.43, 0.74, 1.65)
    const source = new T.Vector3(...from)
    const target = new T.Vector3(...to)
    light.position.copy(source)
    light.target.position.copy(target)
    root.add(light, light.target)
    const opacity = { value: 0 }
    const material = new T.ShaderMaterial({
      uniforms: { beamColor: { value: beamColor }, opacity },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec3 viewNormal;
        varying float beamHeight;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          viewNormal = normalize(normalMatrix * normal);
          beamHeight = uv.y;
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: `
        varying vec3 viewNormal;
        varying float beamHeight;
        uniform vec3 beamColor;
        uniform float opacity;
        void main() {
          float edge = abs(dot(normalize(viewNormal), vec3(0., 0., 1.)));
          float glow = smoothstep(0., .8, edge) * smoothstep(0., .26, beamHeight);
          gl_FragColor = vec4(beamColor, opacity * glow);
          #include <colorspace_fragment>
        }
      `,
    })
    const cone = new T.Mesh(coneGeometry, material)
    const direction = source.clone().sub(target)
    const length = direction.length()
    cone.position.copy(target).lerp(source, 0.5)
    cone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize())
    cone.scale.set(length * 0.22, length, length * 0.22)
    cone.visible = false
    root.add(cone)
    return { light, cone, opacity }
  })

  let previousLevel = -1
  return function setLights(level: number, phase: number) {
    const visible = level > 0.01
    if (previousLevel !== level) {
      previousLevel = level
      lampSpill.value = level
      pools.visible = visible
      for (const material of fixtures) material.emissiveIntensity = level * 1.7
    }
    beams.forEach(({ light, cone, opacity }, index) => {
      const pulse = 0.84 + 0.16 * Math.sin(phase * 3 + index * 1.8)
      light.intensity = level * pulse * 54
      cone.visible = visible
      opacity.value = level * pulse * 0.24
    })
  }
}
