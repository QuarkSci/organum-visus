// Tissue material factory for Organum Visus v2 (AG-5).
//
// In 'real' mode, every structure gets a MeshPhysicalMaterial calibrated to fresh histology tissue:
// - clearcoat is ALWAYS 0 (project rule, AI.md 2.6 & 10.1);
// - roughness 0.50–0.75 depending on StainClass (glossy basement membranes vs matte pigment/loose CT);
// - soft warm sheen (0.25–0.45) to give a moist, subtle subsurface-scattering look on grazing angles
//   without using costly transmission;
// - shared tileable procedural organic normal map (micro-cellular / fibrillar relief) that is turned
//   off in 'he' and 'schema' modes so H&E slides and categorical schemas stay crisp and flat.

import * as THREE from 'three'
import type { ViewMode } from '@/contract'
import { colorFor, stainClass, type StainClass } from './palette'

interface TissueProfile {
  roughness: number
  sheen: number
  sheenRoughness: number
  normalScale: number
  envMapIntensity: number
}

const DEFAULT_PROFILE: TissueProfile = {
  roughness: 0.62,
  sheen: 0.34,
  sheenRoughness: 0.62,
  normalScale: 0.16,
  envMapIntensity: 0.52,
}

const PROFILE_BY_CLASS: Record<StainClass, TissueProfile> = {
  collagen: { roughness: 0.58, sheen: 0.28, sheenRoughness: 0.6, normalScale: 0.28, envMapIntensity: 0.42 },
  membrane: { roughness: 0.5, sheen: 0.34, sheenRoughness: 0.52, normalScale: 0.14, envMapIntensity: 0.48 },
  cells: { roughness: 0.65, sheen: 0.36, sheenRoughness: 0.62, normalScale: 0.24, envMapIntensity: 0.38 },
  nuclei: { roughness: 0.56, sheen: 0.26, sheenRoughness: 0.56, normalScale: 0.18, envMapIntensity: 0.4 },
  neuropil: { roughness: 0.68, sheen: 0.32, sheenRoughness: 0.68, normalScale: 0.24, envMapIntensity: 0.36 },
  nerve: { roughness: 0.62, sheen: 0.28, sheenRoughness: 0.64, normalScale: 0.25, envMapIntensity: 0.38 },
  pigment: { roughness: 0.74, sheen: 0.2, sheenRoughness: 0.72, normalScale: 0.22, envMapIntensity: 0.32 },
  blood: { roughness: 0.52, sheen: 0.38, sheenRoughness: 0.5, normalScale: 0.16, envMapIntensity: 0.48 },
  muscle: { roughness: 0.58, sheen: 0.34, sheenRoughness: 0.58, normalScale: 0.3, envMapIntensity: 0.42 },
  loose: { roughness: 0.7, sheen: 0.28, sheenRoughness: 0.7, normalScale: 0.28, envMapIntensity: 0.34 },
  lens: { roughness: 0.5, sheen: 0.32, sheenRoughness: 0.5, normalScale: 0.12, envMapIntensity: 0.5 },
  fluid: { roughness: 0.5, sheen: 0.16, sheenRoughness: 0.52, normalScale: 0.05, envMapIntensity: 0.45 },
}

const WARM_SUBSURFACE = new THREE.Color('#ffd8c8')
const PURE_WHITE = new THREE.Color('#ffffff')

let sharedNormalMap: THREE.DataTexture | null = null

/** Deterministic 2D tileable organic micro-relief normal map (128 × 128). */
export function getOrganicNormalMap(): THREE.DataTexture {
  if (sharedNormalMap) return sharedNormalMap
  const size = 128
  const heights = new Float32Array(size * size)

  // Tileable multi-octave value noise using periodic integer hashing.
  const hash = (ix: number, iy: number, period: number, seed: number) => {
    const x = ((ix % period) + period) % period
    const y = ((iy % period) + period) % period
    let h = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177)
    h = (h ^ (h >>> 16)) >>> 0
    return h / 4294967295
  }

  const smoothNoise = (u: number, v: number, period: number, seed: number) => {
    const x = u * period
    const y = v * period
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const fx = x - ix
    const fy = y - iy
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const n00 = hash(ix, iy, period, seed)
    const n10 = hash(ix + 1, iy, period, seed)
    const n01 = hash(ix, iy + 1, period, seed)
    const n11 = hash(ix + 1, iy + 1, period, seed)
    return (n00 * (1 - sx) + n10 * sx) * (1 - sy) + (n01 * (1 - sx) + n11 * sx) * sy
  }

  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const h =
        smoothNoise(u, v, 8, 11) * 0.5 +
        smoothNoise(u, v, 16, 23) * 0.3 +
        smoothNoise(u, v, 32, 47) * 0.2
      heights[y * size + x] = h
    }
  }

  const data = new Uint8Array(size * size * 4)
  const strength = 2.4
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size
    const yp = (y + 1) % size
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size
      const xp = (x + 1) % size
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength
      const invLen = 1 / Math.hypot(dx, dy, 1)
      const nx = -dx * invLen
      const ny = -dy * invLen
      const nz = invLen
      const idx = (y * size + x) * 4
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  sharedNormalMap = tex
  return tex
}

export function tissueProfile(sid: string): TissueProfile {
  const cls = stainClass(sid)
  return cls ? PROFILE_BY_CLASS[cls] : DEFAULT_PROFILE
}

/**
 * Highlight as a tint of the lit colour (uHi: rgb = tint, a = strength;
 * uHiShade: 1 = the tint follows the light on the surface, 0 = flat, for lightening toward white). An emissive glow only adds light, so on pale tissue
 * (sclera, lens capsule, fibres) it was swallowed by white; the tint keeps the shading and shows on light and dark alike.
 */
function injectHighlight(this: THREE.Material, shader: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) {
  shader.uniforms.uHi = this.userData.hi as THREE.IUniform
  shader.uniforms.uHiShade = this.userData.hiShade as THREE.IUniform
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHi;\nuniform float uHiShade;').replace(
    '#include <opaque_fragment>',
    `float hiLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    outgoingLight = mix(outgoingLight, uHi.rgb * mix(1.0, 0.3 + 0.45 * min(hiLum, 1.0), uHiShade), uHi.a);
    diffuseColor.a = min(1.0, diffuseColor.a + 0.3 * uHi.a);
    #include <opaque_fragment>`,
  )
}

/** Set the highlight tint of a tissue material (strength 0 = off). */
export function setHighlight(mat: THREE.Material, color: THREE.Color, strength: number, shade = 1) {
  ;(mat.userData.hiShade as { value: number }).value = shade
  ;(mat.userData.hi as { value: THREE.Vector4 }).value.set(color.r, color.g, color.b, strength)
}

export interface TissueMaterialOpts {
  transparent?: boolean
  opacity?: number
  clipPlanes?: THREE.Plane[]
}

/** Create a MeshPhysicalMaterial configured for organum-visus tissue rendering. */
export function createTissueMaterial(sid: string, mode: ViewMode, opts?: TissueMaterialOpts, light = false): THREE.MeshPhysicalMaterial {
  const transparent = !!opts?.transparent || (opts?.opacity ?? 1) < 1
  const opacity = opts?.opacity ?? 1
  const normalMap = getOrganicNormalMap()

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorFor(sid, mode, light),
    metalness: 0,
    clearcoat: 0, // strict project rule
    transparent,
    opacity,
    depthWrite: !transparent,
    normalMap,
    normalScale: new THREE.Vector2(0, 0),
    clippingPlanes: opts?.clipPlanes ?? [],
    clipShadows: true,
  })
  mat.userData.sid = sid
  mat.userData.hi = { value: new THREE.Vector4(0, 0, 0, 0) }
  mat.userData.hiShade = { value: 1 }
  mat.onBeforeCompile = injectHighlight
  applyMaterialMode(mat, mode, light)
  return mat
}

/** Update a cached tissue material when switching between 'real', 'he', and 'schema'. */
export function applyMaterialMode(mat: THREE.MeshPhysicalMaterial, mode: ViewMode, light = false) {
  const sid = String(mat.userData.sid ?? '')
  const hex = colorFor(sid, mode, light)
  mat.color.set(hex)
  mat.clearcoat = 0

  if (mode === 'real') {
    const p = tissueProfile(sid)
    mat.roughness = p.roughness
    // The whitish sheen is what bleaches the lens on the light backdrop.
    mat.sheen = light && stainClass(sid) === 'lens' ? p.sheen * 0.3 : p.sheen
    mat.sheenRoughness = p.sheenRoughness
    // Warm tissue sheen tinted slightly by the structure color for a gentle subsurface glow.
    mat.sheenColor.set(hex).lerp(WARM_SUBSURFACE, 0.55)
    const ns = mat.transparent && mat.opacity < 0.5 ? p.normalScale * 0.3 : p.normalScale
    mat.normalScale.set(ns, ns)
    mat.envMapIntensity = p.envMapIntensity
  } else if (mode === 'atlas') {
    // Illustrated atlas: lower envMap and subtle own-hue sheen so rich textbook colors never wash out.
    const p = tissueProfile(sid)
    mat.roughness = Math.min(0.74, p.roughness + 0.06)
    mat.sheen = p.sheen * 0.25
    mat.sheenRoughness = 0.72
    mat.sheenColor.set(hex).lerp(PURE_WHITE, 0.2)
    const ns = mat.transparent && mat.opacity < 0.5 ? p.normalScale * 0.2 : p.normalScale * 0.55
    mat.normalScale.set(ns, ns)
    mat.envMapIntensity = p.envMapIntensity * 0.42
  } else if (mode === 'he') {
    // H&E: matte, flat slide look so calibrated hematoxylin/eosin hues read cleanly.
    mat.roughness = 0.9
    mat.sheen = 0
    mat.normalScale.set(0, 0)
    mat.envMapIntensity = 0
  } else {
    // Schema: crisp categorical colors with gentle shading.
    mat.roughness = 0.58
    mat.sheen = 0.1
    mat.sheenRoughness = 0.7
    mat.sheenColor.set('#ffffff')
    mat.normalScale.set(0, 0)
    mat.envMapIntensity = 0.25
  }
}
