import * as THREE from 'three'
import type { SceneCtx } from '@/contract'
import { wavy } from '@/engine/organic'

export type Point3 = [x: number, y: number, z: number]
export type XSurface = (y: number, z: number) => number

// Eyelid sagittal layout (1 unit = 0.1 mm; To'xtayev s. 412–414, Wesley et al. 1980, dimensions.md).
export const LID_Y_MIN = -48
export const LID_Y_MAX = 44
export const LID_HALF_Z = 15.5
export const TARSUS_Y_MAX = 34 // ~8.2 mm tarsal height (82 units)

/** Base anatomical sagittal curvature of the upper eyelid (anterior = -X, posterior = +X). */
export const lidSpineX = (y: number) => -37 + 0.0034 * (y + 14) ** 2

// Shared low-frequency organic waves for adjacent eyelid boundaries (no flat slabs, zero inter-layer gaps).
const wSkinOut = wavy(0.65, 0.06, 411)
const wSkinIn = wavy(0.45, 0.08, 412)
const wTarsusAnt = wavy(0.55, 0.07, 413)
const wTarsusPost = wavy(0.45, 0.07, 414)
const wConjPost = wavy(0.35, 0.08, 415)

/** Margin taper factor: 0 in lid body, smoothly rounds toward 1 at the free lid margin (y → LID_Y_MIN). */
function marginTaper(y: number): number {
  const u = Math.max(0, (LID_Y_MIN + 8 - y) / 8)
  return u * u * (3 - 2 * u)
}

/** 5 shared X-surfaces (anterior → posterior): skinOut < skinIn < tarsusAnt < tarsusPost < conjPost. */
export const xSkinOut: XSurface = (y, z) => {
  const t = marginTaper(y)
  return lidSpineX(y) - 21.5 + 7.5 * t + wSkinOut(y, z)
}

export const xSkinIn: XSurface = (y, z) => {
  const t = marginTaper(y)
  return lidSpineX(y) - 17.8 + 6.8 * t + wSkinIn(y, z)
}

export const xTarsusAnt: XSurface = (y, z) => {
  const t = marginTaper(y)
  const topTaper = Math.max(0, (y - (TARSUS_Y_MAX - 10)) / 10)
  return lidSpineX(y) - 1.2 + 2.0 * t + 1.8 * topTaper * topTaper + wTarsusAnt(y, z)
}

export const xTarsusPost: XSurface = (y, z) => {
  const t = marginTaper(y)
  const topTaper = Math.max(0, (y - (TARSUS_Y_MAX - 10)) / 10)
  return lidSpineX(y) + 10.6 - 2.2 * t - 1.6 * topTaper * topTaper + wTarsusPost(y, z)
}

export const xConjPost: XSurface = (y, z) => {
  const t = marginTaper(y)
  return xTarsusPost(y, z) + 2.5 - 0.5 * t + wConjPost(y, z) * 0.5
}

/**
 * Watertight organic sagittal layer bounded between `leftX(y, z)` and `rightX(y, z)`
 * over `y ∈ [yMin, yMax]` and `z ∈ [-halfZ, +halfZ]`, with gentle edge bevels.
 */
export function sagittalLayer(opts: {
  yMin: number
  yMax: number
  halfZ: number
  leftX: XSurface
  rightX: XSurface
  segY?: number
  segZ?: number
  bevel?: number
}): THREE.BufferGeometry {
  const { yMin, yMax, halfZ, leftX, rightX } = opts
  const ny = opts.segY ?? 28
  const nz = opts.segZ ?? 14
  const bevel = opts.bevel ?? 0.35

  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []

  const push = (x: number, y: number, z: number, u: number, v: number) => {
    const id = pos.length / 3
    pos.push(x, y, z)
    uv.push(u, v)
    return id
  }

  const ySpan = yMax - yMin
  const zSpan = halfZ * 2
  const stride = nz + 1

  // 1) Left (-X) face grid
  const leftStart = 0
  for (let iy = 0; iy <= ny; iy++) {
    const ty = iy / ny
    const y = yMin + ty * ySpan
    for (let iz = 0; iz <= nz; iz++) {
      const tz = iz / nz
      const z = -halfZ + tz * zSpan
      const lx = leftX(y, z)
      const rx = Math.max(lx + 0.15, rightX(y, z))
      const edge = Math.min(ty, 1 - ty, tz, 1 - tz)
      const b = edge < 0.001 ? Math.min(bevel, (rx - lx) * 0.18) : 0
      push(lx + b, y, z, tz, ty)
    }
  }
  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      const a = leftStart + iy * stride + iz
      const b = a + 1
      const c = a + stride + 1
      const d = a + stride
      // Outward normal -X
      idx.push(a, d, b, b, d, c)
    }
  }

  // 2) Right (+X) face grid
  const rightStart = pos.length / 3
  for (let iy = 0; iy <= ny; iy++) {
    const ty = iy / ny
    const y = yMin + ty * ySpan
    for (let iz = 0; iz <= nz; iz++) {
      const tz = iz / nz
      const z = -halfZ + tz * zSpan
      const lx = leftX(y, z)
      const rx = Math.max(lx + 0.15, rightX(y, z))
      const edge = Math.min(ty, 1 - ty, tz, 1 - tz)
      const b = edge < 0.001 ? Math.min(bevel, (rx - lx) * 0.18) : 0
      push(rx - b, y, z, tz, ty)
    }
  }
  for (let iy = 0; iy < ny; iy++) {
    for (let iz = 0; iz < nz; iz++) {
      const a = rightStart + iy * stride + iz
      const b = a + 1
      const c = a + stride + 1
      const d = a + stride
      // Outward normal +X
      idx.push(a, b, d, b, c, d)
    }
  }

  // Ordered perimeter around (iy, iz) CCW when viewed from +X
  const perim: [number, number][] = []
  for (let iz = 0; iz <= nz; iz++) perim.push([0, iz])
  for (let iy = 1; iy <= ny; iy++) perim.push([iy, nz])
  for (let iz = nz - 1; iz >= 0; iz--) perim.push([ny, iz])
  for (let iy = ny - 1; iy >= 1; iy--) perim.push([iy, 0])

  const P = perim.length
  for (let k = 0; k < P; k++) {
    const kn = (k + 1) % P
    const [iy0, iz0] = perim[k]
    const [iy1, iz1] = perim[kn]
    const r0 = rightStart + iy0 * stride + iz0
    const r1 = rightStart + iy1 * stride + iz1
    const l0 = leftStart + iy0 * stride + iz0
    const l1 = leftStart + iy1 * stride + iz1
    idx.push(r0, r1, l0, r1, l1, l0)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Closed watertight tube along a 3D Catmull-Rom curve (capped at both ends for clean stencil caps). */
export function closedTube(
  points: Point3[],
  radius: number | ((t: number) => number),
  tubularSegments = 20,
  radialSegments = 8,
): THREE.BufferGeometry {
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
    const r = Math.max(1e-3, rFn(t))
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j < radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2
      v.copy(pt).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r)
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

  const startC = pos.length / 3
  curve.getPointAt(0, pt)
  pos.push(pt.x, pt.y, pt.z)
  uv.push(0, 0.5)
  for (let j = 0; j < radialSegments; j++) idx.push(startC, (j + 1) % radialSegments, j)

  const endC = pos.length / 3
  const lastRing = tubularSegments * radialSegments
  curve.getPointAt(1, pt)
  pos.push(pt.x, pt.y, pt.z)
  uv.push(1, 0.5)
  for (let j = 0; j < radialSegments; j++) idx.push(endC, lastRing + j, lastRing + ((j + 1) % radialSegments))

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function addMesh(
  ctx: SceneCtx,
  sid: string,
  geometry: THREE.BufferGeometry,
  opts?: { opacity?: number; stain?: string; noCap?: boolean; cellLayer?: boolean; parent?: THREE.Object3D },
) {
  const stain = opts?.stain ?? sid
  const opacity = opts?.opacity ?? 1
  const m = new THREE.Mesh(geometry, ctx.material(stain, opacity < 1 ? { opacity } : undefined))
  m.userData.sid = sid
  if (stain !== sid) m.userData.stain = stain
  if (opts?.noCap) m.userData.noCap = true
  if (opts?.cellLayer) m.userData.cellLayer = true
  ;(opts?.parent ?? ctx.root).add(m)
  return m
}
