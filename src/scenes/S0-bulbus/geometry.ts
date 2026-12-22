import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'

export type MeridianPoint = [x: number, radius: number]

// Eyeball morphometrics (1 unit = 1 mm; Bekerman et al. 2014, To'xtayev s. 386–388, dimensions.md).
export const OUTER_RADIUS = 11.85
export const LIMBAL_ANGLE = 150
export const CORNEAL_RADIUS = 7.8
export const LIMBAL_RADIUS = OUTER_RADIUS * Math.sin((LIMBAL_ANGLE * Math.PI) / 180) // 5.925 mm
export const LIMBAL_X = -OUTER_RADIUS * Math.cos((LIMBAL_ANGLE * Math.PI) / 180) // 10.2624 mm

export const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Scleral thickness profile (mm): 1.2 mm at posterior pole, 0.55 mm at equator, 0.38 mm behind rectus insertions, 0.67 mm at limbus. */
export function scleralThickness(angle: number): number {
  if (angle <= 90) {
    const t = angle / 90
    return 1.2 - 0.65 * (t * (1.35 - 0.35 * t))
  }
  // Smooth dip behind rectus insertions (~115°) then gradual thickening toward limbus (150°).
  const u = (angle - 90) / (LIMBAL_ANGLE - 90)
  const base = 0.55 + 0.12 * u * u
  const dip = 0.17 * Math.sin(Math.PI * Math.pow(u, 0.85))
  return base - dip
}

export const scleralInner = (angle: number) => OUTER_RADIUS - scleralThickness(angle)
export const choroidalInner = (angle: number) => scleralInner(angle) - (0.28 - 0.14 * (angle / LIMBAL_ANGLE))
export const retinalInner = (angle: number) => choroidalInner(angle) - (0.3 - 0.14 * (angle / LIMBAL_ANGLE))

export function wallPoint(angle: number, radius: number): MeridianPoint {
  return [-radius * Math.cos(radians(angle)), radius * Math.sin(radians(angle))]
}

export function wall(from: number, to: number, radiusAt: (angle: number) => number, stepDeg = 2.5): MeridianPoint[] {
  const sections = Math.max(2, Math.ceil(Math.abs(to - from) / stepDeg))
  return Array.from({ length: sections + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / sections
    return wallPoint(angle, radiusAt(angle))
  })
}

/** Smooth anterior and posterior corneal curves sharing exact endpoints with the limbus. */
export function cornealProfile(posterior: boolean): MeridianPoint[] {
  const centerX = LIMBAL_X - Math.sqrt(CORNEAL_RADIUS ** 2 - LIMBAL_RADIUS ** 2)
  const limbusInner = wallPoint(LIMBAL_ANGLE, scleralInner(LIMBAL_ANGLE))
  const limbusOuter = wallPoint(LIMBAL_ANGLE, OUTER_RADIUS)
  const steps = 32
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps
    if (!posterior) {
      if (i === steps) return limbusOuter
      const r = LIMBAL_RADIUS * f
      return [centerX + Math.sqrt(Math.max(0, CORNEAL_RADIUS ** 2 - r ** 2)), r]
    }
    if (i === steps) return limbusInner
    const r = LIMBAL_RADIUS * f
    const thickness = 0.535 + 0.135 * f * f
    const ratio = (CORNEAL_RADIUS - thickness) / CORNEAL_RADIUS
    const xRaw = centerX + Math.sqrt(Math.max(0, CORNEAL_RADIUS ** 2 - r ** 2)) * ratio
    const rRaw = r * ratio
    // Blend the final 25% smoothly onto the exact inner limbus vertex to guarantee zero gap.
    const blend = Math.max(0, (f - 0.75) / 0.25)
    const s = blend * blend * (3 - 2 * blend)
    return [xRaw + (limbusInner[0] - xRaw) * s, rRaw + (limbusInner[1] - rRaw) * s]
  })
}

/** Biconvex crystalline lens: 9.4 mm diameter, 4.1 mm axial thickness (Dubbelman et al. 2005). */
export function lensProfile(side: 'front' | 'back'): MeridianPoint[] {
  const steps = 24
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i * Math.PI) / (2 * steps)
    const ax = side === 'front' ? 2.14 : -1.96
    return [7.14 + ax * Math.cos(angle), 4.7 * Math.sin(angle)]
  })
}

function normalizeGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo.clone()
  if (!out.attributes.normal) out.computeVertexNormals()
  if (!out.attributes.uv) {
    const n = out.attributes.position.count
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  }
  return out
}

/**
 * Watertight half-revolution (hemisphere on z ≤ 0) with closed meridional cut faces at z = 0.
 * High lathe resolution (56 segments) for a smooth organic globe silhouette.
 */
export function hemiMesh(
  ctx: SceneCtx,
  sid: string,
  profile: MeridianPoint[],
  opts?: { opacity?: number; stain?: string; noCap?: boolean; segs?: number; parent?: THREE.Object3D },
): THREE.Mesh {
  const first = profile[0]
  const last = profile[profile.length - 1]
  const closed = first[1] > 1e-4 || last[1] > 1e-4 ? [...profile, first] : profile
  const segs = opts?.segs ?? 56

  const surface = new THREE.LatheGeometry(
    closed.map(([x, r]) => new THREE.Vector2(Math.max(0, r), x)),
    segs,
    Math.PI / 2,
    Math.PI,
  )
  surface.rotateZ(-Math.PI / 2)

  const faces = [-1, 1].map((sign) => {
    const outline = profile.map(([x, r]) => new THREE.Vector2(x, sign * r))
    return new THREE.ShapeGeometry(new THREE.Shape(outline))
  })

  const parts = [surface, ...faces].map((g) => normalizeGeo(g))
  surface.dispose()
  faces.forEach((f) => f.dispose())
  const geometry = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())

  const stain = opts?.stain ?? sid
  const opacity = opts?.opacity ?? 1
  const mat = ctx.material(stain, opacity < 1 ? { opacity } : undefined)
  const mesh = new THREE.Mesh(geometry, mat)
  mesh.userData.sid = sid
  if (stain !== sid) mesh.userData.stain = stain
  if (opts?.noCap) mesh.userData.noCap = true
  ;(opts?.parent ?? ctx.root).add(mesh)
  return mesh
}

export function band(
  ctx: SceneCtx,
  sid: string,
  from: number,
  to: number,
  outer: (angle: number) => number,
  inner: (angle: number) => number,
  opts?: { opacity?: number; stain?: string; noCap?: boolean; segs?: number; parent?: THREE.Object3D },
): THREE.Mesh {
  return hemiMesh(ctx, sid, [...wall(from, to, outer), ...wall(from, to, inner).reverse()], opts)
}

/** Build a closed watertight tube along a 3D Catmull-Rom curve (capped at both ends). */
export function closedTube(points: [number, number, number][], radius: number | ((t: number) => number), tubularSegments = 20, radialSegments = 8): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  const frames = curve.computeFrenetFrames(tubularSegments, false)
  const rFn = typeof radius === 'function' ? radius : () => radius

  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const pt = new THREE.Vector3()
  const v = new THREE.Vector3()

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments
    curve.getPointAt(t, pt)
    const r = Math.max(1e-4, rFn(t))
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j < radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      v.copy(pt)
        .addScaledVector(N, ca * r)
        .addScaledVector(B, sa * r)
      pos.push(v.x, v.y, v.z)
      uv.push(t, j / radialSegments)
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const jn = (j + 1) % radialSegments
      const a = i * radialSegments + j
      const b = (i + 1) * radialSegments + j
      const c = (i + 1) * radialSegments + jn
      const d = i * radialSegments + jn
      idx.push(a, b, d, b, c, d)
    }
  }

  // Cap start
  const startCenter = pos.length / 3
  curve.getPointAt(0, pt)
  pos.push(pt.x, pt.y, pt.z)
  uv.push(0, 0.5)
  for (let j = 0; j < radialSegments; j++) {
    const jn = (j + 1) % radialSegments
    idx.push(startCenter, jn, j)
  }

  // Cap end
  const endCenter = pos.length / 3
  const lastRing = tubularSegments * radialSegments
  curve.getPointAt(1, pt)
  pos.push(pt.x, pt.y, pt.z)
  uv.push(1, 0.5)
  for (let j = 0; j < radialSegments; j++) {
    const jn = (j + 1) % radialSegments
    idx.push(endCenter, lastRing + j, lastRing + jn)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
