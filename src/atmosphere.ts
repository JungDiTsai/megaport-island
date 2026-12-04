import * as T from 'three'

export type SceneMode = 'day' | 'sunset' | 'night'

function palette(sky: string, water: string, foam: string, air: string, ground: string,
  sun: string, ambient: number, direct: number, lights: number) {
  return {
    sky: new T.Color(sky),
    water: new T.Color(water),
    foam: new T.Color(foam),
    air: new T.Color(air),
    ground: new T.Color(ground),
    sun: new T.Color(sun),
    ambient, direct, lights,
  }
}

const palettes = {
  day: palette('#214b62', '#205967', '#abe1e5', '#f9e7d2', '#738ca0', '#ffe3b5', 2.05, 2.1, 0),
  sunset: palette('#a35d59', '#5a5572', '#ffb681', '#ffd5c2', '#887fac', '#ffab62', 1.48, 2.36, 0.26),
  night: palette('#091a36', '#0c2742', '#78b8dd', '#b0c8ff', '#7d739d', '#a4beff', 0.85, 0.71, 1),
}

export function makeWater() {
  const material = new T.MeshStandardMaterial({ color: palettes.day.water, roughness: 0.88 })
  const phase = { value: 0 }
  const foam = { value: palettes.day.foam.clone() }

  material.onBeforeCompile = (shader) => {
    shader.uniforms.harborPhase = phase
    shader.uniforms.harborFoam = foam
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 harborPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nharborPosition = position.xy;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 harborPosition;
        uniform float harborPhase;
        uniform vec3 harborFoam;

        float rippleSeed(vec2 cell) {
          return fract(sin(dot(cell, vec2(13.25, 71.61))) * 19345.476);
        }
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = harborPosition;
        float wave = sin(p.x * 0.42 + p.y * 1.51 + 4.0 * harborPhase);
        float swell = sin(p.x * 0.17 - p.y * 0.31 + 2.0 * harborPhase);
        vec2 grid = (p + vec2(0.22 * swell, 0.14 * wave)) * vec2(0.71, 1.53);
        vec2 cell = floor(grid);
        vec2 pos = fract(grid) - 0.5;
        float seed = rippleSeed(cell);
        pos.y += (seed - 0.5) * 0.7 + sin(harborPhase * 3.0 + seed * 23.0) * 0.12;
        float streak = (1.0 - smoothstep(0.025, 0.095, abs(pos.y)))
          * (1.0 - smoothstep(0.07, 0.39, abs(pos.x)));
        float glint = streak * smoothstep(0.22, 0.92, seed)
          * (0.22 + 0.27 * wave + 0.22 * swell);
        diffuseColor.rgb *= 0.94 + 0.07 * wave + 0.065 * swell;
        diffuseColor.rgb = mix(diffuseColor.rgb, harborFoam, clamp(glint * 0.54, 0.0, 0.35));
      `)
  }
  material.customProgramCacheKey = () => 'megaport-water-ripples'

  const mesh = new T.Mesh(new T.PlaneGeometry(300, 300), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -1.46
  mesh.receiveShadow = true
  return { mesh, material, phase, foam }
}

export function makeAtmosphere(scene: T.Scene, ambient: T.HemisphereLight, sun: T.DirectionalLight,
  water: ReturnType<typeof makeWater>, setLights: (level: number, phase: number) => void) {
  const state = palette('#214b62', '#205967', '#abe1e5', '#f9e7d2', '#738ca0', '#ffe3b5', 2.05, 2.1, 0)
  const colors = ['sky', 'water', 'foam', 'air', 'ground', 'sun'] as const
  const levels = ['ambient', 'direct', 'lights'] as const
  const start = palettes.day
  const from = {
    sky: start.sky.clone(), water: start.water.clone(), foam: start.foam.clone(),
    air: start.air.clone(), ground: start.ground.clone(), sun: start.sun.clone(),
    ambient: start.ambient, direct: start.direct, lights: start.lights,
  }
  let target = start
  let progress = 1
  const fog = new T.Fog(state.sky, 60, 145)
  scene.background = state.sky
  scene.fog = fog

  function setMode(mode: SceneMode) {
    if (target === palettes[mode]) return
    target = palettes[mode]
    for (const key of colors) from[key].copy(state[key])
    for (const key of levels) from[key] = state[key]
    progress = 0
  }

  function update(delta: number, phase: number, instant: boolean) {
    const changed = progress < 1
    if (changed) {
      progress = instant ? 1 : Math.min(1, progress + delta / 1.35)
      const ease = progress * progress * (3 - 2 * progress)
      for (const key of colors) state[key].lerpColors(from[key], target[key], ease)
      for (const key of levels) state[key] = T.MathUtils.lerp(from[key], target[key], ease)
      fog.color.copy(state.sky)
      water.material.color.copy(state.water)
      water.foam.value.copy(state.foam)
      ambient.color.copy(state.air)
      ambient.groundColor.copy(state.ground)
      ambient.intensity = state.ambient
      sun.color.copy(state.sun)
      sun.intensity = state.direct
    }
    water.phase.value = phase
    setLights(state.lights, phase)
    return changed
  }

  return { setMode, update }
}
