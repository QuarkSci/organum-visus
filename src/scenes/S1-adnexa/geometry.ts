import * as THREE from 'three'
import type { SceneCtx } from '@/contract'
import { wavy } from '@/engine/organic'

export type Point3 = [x: number, y: number, z: number]
export type XSurface = (y: number, z: number) => number

// Eyelid sagittal layout (1 unit = 0.1 mm; To'xtayev s. 412–414, Wesley et al. 1980, dimensions.md).
export const LID_Y_MIN = -49
export const LID_Y_MAX = 44
export const LID_HALF_Z = 15.5
export const TARSUS_Y_MAX = 34 // ~8.2 mm tarsal height

/** Base anatomical sagittal curvature of the upper eyelid (anterior = -X, posterior = +X). */
export const lidSpineX = (y: number) => -37 + 0.0034 * (y + 14) ** 2

// Shared low-frequency organic waves for adjacent eyelid boundaries (no flat slabs, zero inter-layer gaps).
const wSkinOut = wavy(0.55, 0.055, 411)
const wSkinIn = wavy(0.38, 0.075, 412)
const wTarsusAnt = wavy(0.45, 0.065, 413)
const wTarsusPost = wavy(0.38, 0.065, 414)
const wConjPost = wavy(0.32, 0.075, 415)

/**
 * Smooth semicircular rounding near the free eyelid margin (y → LID_Y_MIN).
 * Returns 0 in the lid body (y ≥ -39) and smoothly rises to 1 at y = LID_Y_MIN so the
 * anterior skin and posterior conjunctiva meet in a rounded anatomical lid margin.
 */
function marginRound(y: number): number {
  const span = 10
  const u = Math.max(0, Math.min(1, (LID_Y_MIN + span - y) / span))
  return 1 - Math.sqrt(Math.max(0, 1 - u * u))
}

/** Center X of the mucocutaneous junction at the free lid margin. */
const marginMidX = (y: number) => lidSpineX(y) - 3.0

/** 5 shared X-surfaces (anterior → posterior): skinOut < skinIn < tarsusAnt < tarsusPost < conjPost. */
export const xSkinOut: XSurface = (y, z) => {
  const m = marginRound(y)
  const raw = lidSpineX(y) - 21.5 + wSkinOut(y, z) * (1 - 0.8 * m)
  return raw + (marginMidX(y) - 1.6 - raw) * m
}

export const xSkinIn: XSurface = (y, z) => {
  const m = marginRound(y)
  const raw = lidSpineX(y) - 17.8 + wSkinIn(y, z) * (1 - 0.8 * m)
  return raw + (marginMidX(y) - 0.5 - raw) * m
}

export const xTarsusAnt: XSurface = (y, z) => {
  const m = marginRound(y)
  const topTaper = Math.max(0, (y - (TARSUS_Y_MAX - 10)) / 10)
  const raw = lidSpineX(y) - 1.2 + 1.8 * topTaper * topTaper + wTarsusAnt(y, z) * (1 - 0.8 * m)
  return raw + (marginMidX(y) + 0.1 - raw) * m * 0.85
}

export const xTarsusPost: XSurface = (y, z) => {
  const m = marginRound(y)
  const topTaper = Math.max(0, (y - (TARSUS_Y_MAX - 10)) / 10)
  const raw = lidSpineX(y) + 10.6 - 1.6 * topTaper * topTaper + wTarsusPost(y, z) * (1 - 0.8 * m)
  return raw + (marginMidX(y) + 0.9 - raw) * m * 0.9
}

export const xConjPost: XSurface = (y, z) => {
  const m = marginRound(y)
  const raw = xTarsusPost(y, z) + 2.5 + wConjPost(y, z) * 0.45 * (1 - 0.8 * m)
  return raw + (marginMidX(y) + 1.8 - raw) * m
}

/**
 * Watertight organic sagittal layer bounded between `leftX(y, z)` and `rightX(y, z)`.
 * Shared internal boundaries keep `bevelLeft = 0` / `bevelRight = 0` so zero dark cracks appear
 * between adjacent tissue layers on the front cut face; only free outer edges are beveled.
 */
export function sagittalLayer(opts: {
  yMin: number
  yMax: number
  halfZ: number
  leftX: XSurface
  rightX: XSurface
  segY?: number
  segZ?: number
  bevelLeft?: number
  bevelRight?: number
}): THREE.BufferGeometry {
  const { yMin, yMax, halfZ, leftX, rightX } = opts
  const ny = opts.segY ?? 36
  const nz = opts.segZ ?? 14
  const bL = opts.bevelLeft ?? 0
  const bR = opts.bevelRight ?? 0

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
      const rx = Math.max(lx + 0.12, rightX(y, z))
      const onRim = ty < 0.001 || ty > 0.999 || tz < 0.001 || tz > 0.999
      const b = onRim && bL > 0 ? Math.min(bL, (rx - lx) * 0.22) : 0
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
      const rx = Math.max(lx + 0.12, rightX(y, z))
      const onRim = ty < 0.001 || ty > 0.999 || tz < 0.001 || tz > 0.999
      const b = onRim && bR > 0 ? Math.min(bR, (rx - lx) * 0.22) : 0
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

  // Ordered perimeter around (iy, iz) with outward normals on all 4 side walls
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
export function closedTube(points: Point3[], radius: number | ((t: number) => number), tubularSegments = 20, radialSegments = 8): THREE.BufferGeometry {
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
      v.copy(pt)
        .addScaledVector(N, Math.cos(a) * r)
        .addScaledVector(B, Math.sin(a) * r)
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
