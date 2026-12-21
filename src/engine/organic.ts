/**
 * Organic 3D geometry & cell-level helpers for Organum Visus v2 (AG-5).
 *
 * Shared across all v2 scene modules (CX-8, CX-9, CX-10, AG-6) and cell models (CX-7, AG-6).
 * Every slab/patch builder produces a closed (watertight) manifold BufferGeometry so stencil
 * section caps (`src/engine/caps.ts`) and virtual H&E slides (`src/engine/slide.ts`) work cleanly.
 *
 * ── API OVERVIEW ───────────────────────────────────────────────────────────────────────────
 * 1) Deterministic PRNG & Surfaces
 *    - `mulberry32(seed)`                         → deterministic () => [0, 1)
 *    - `wavy(amp, freq, seed?)`                   → SurfaceFn `(x, z) => number` (low-freq organic wave)
 *    - `constSurface(y)`                          → SurfaceFn returning constant `y`
 *    - `sumSurfaces(...fns)`                      → SurfaceFn summing multiple surfaces
 *
 * 2) Watertight Organic Layers
 *    - `organicSlab({ w, d, top, bottom, bevel?, seg?, segX?, segZ?, uvScale? })`
 *        Closed slab between `bottom(x, z)` and `top(x, z)` with soft beveled edges.
 *    - `curvedPatch(R, { arcX?, arcZ?, w?, d?, top, bottom, bevel?, seg?, segX?, segZ?, centerY?, uvScale? })`
 *        Closed spherical-shell layer of radius `R` (apex at y ≈ top(0,0), center at y = -R + centerY).
 *
 * 3) Cell Placement (InstancedMesh, ±15% jitter, Poisson-disk)
 *    - `scatter2D({ w, d, minDist, seed?, maxCount?, pad?, mask? })`
 *        Bridson Poisson-disk points `[x, z][]` centered at (0, 0).
 *    - `instanceCells(geo, mat, points, opts?)`
 *        Builds a `THREE.InstancedMesh` with ±15% scale jitter, yaw/tilt, `userData.sid`, `userData.cellLayer`.
 *    - `instanceCellPair(pair, bodyMat, nucMat, points, opts?)`
 *        Places cell bodies and nuclei with identical transforms inside a `THREE.Group`.
 *
 * 4) Cell Geometry Primitives (each returns `{ body, nucleus }`, ~1 unit scale, centered at origin)
 *    - `cellSquamous(opts?)`  — flattened polygonal squamous cell + discoid nucleus
 *    - `cellCuboidal(opts?)`  — softly rounded cuboidal cell + central spherical nucleus
 *    - `cellColumnar(opts?)`  — tall columnar prism with domed apex + basal oval nucleus
 *    - `cellHexPrism(opts?)`  — beveled hexagonal prism (RPE / endothelium) + oval nucleus
 *    - `cellSpindle(opts?)`   — fusiform smooth-muscle / fibroblast cell + cigar nucleus
 *    - `cellStellate(opts?)`  — dendritic / keratocyte cell with radiating processes + flat nucleus
 */

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type SurfaceFn = (x: number, z: number) => number

/* -------------------------------------------------------------------------- */
/* 1. Seeded PRNG & Surface Functions                                         */
/* -------------------------------------------------------------------------- */

/** Deterministic 32-bit PRNG (same geometry & cell layout on every load). */
export function mulberry32(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash2(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix * 374761393 + iz * 668265263 + seed * 1442695041, 1274126177)
  h = (h ^ (h >>> 16)) >>> 0
  return (h / 4294967295) * 2 - 1
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const sx = fx * fx * (3 - 2 * fx)
  const sz = fz * fz * (3 - 2 * fz)
  const n00 = hash2(ix, iz, seed)
  const n10 = hash2(ix + 1, iz, seed)
  const n01 = hash2(ix, iz + 1, seed)
  const n11 = hash2(ix + 1, iz + 1, seed)
  return (n00 * (1 - sx) + n10 * sx) * (1 - sz) + (n01 * (1 - sx) + n11 * sx) * sz
}

/** Smooth 2-octave organic undulating height function centered around 0. */
export function wavy(amp: number, freq: number, seed = 1): SurfaceFn {
  const rnd = mulberry32(seed * 7919 + 17)
  const p1 = rnd() * Math.PI * 2
  const p2 = rnd() * Math.PI * 2
  const ang = rnd() * Math.PI
  const ca = Math.cos(ang)
  const sa = Math.sin(ang)
  return (x: number, z: number) => {
    const rx = (x * ca - z * sa) * freq
    const rz = (x * sa + z * ca) * freq
    const n1 = valueNoise2D(rx, rz, seed)
    const n2 = valueNoise2D(rx * 2.05 + 13.7, rz * 2.05 - 9.3, seed + 31)
    const harmonic = Math.sin(rx * 1.4 + p1) * Math.cos(rz * 1.2 + p2) * 0.35
    return amp * (n1 * 0.55 + n2 * 0.25 + harmonic * 0.2)
  }
}

export function constSurface(y: number): SurfaceFn {
  return () => y
}

export function sumSurfaces(...fns: (number | SurfaceFn)[]): SurfaceFn {
  const resolved = fns.map((f) => (typeof f === 'number' ? constSurface(f) : f))
  return (x, z) => {
    let sum = 0
    for (let i = 0; i < resolved.length; i++) sum += resolved[i](x, z)
    return sum
  }
}

function asSurface(v: number | SurfaceFn): SurfaceFn {
  return typeof v === 'number' ? constSurface(v) : v
}

/* -------------------------------------------------------------------------- */
/* 2. Watertight Organic Slab & Curved Spherical Patch                        */
/* -------------------------------------------------------------------------- */

export interface OrganicSlabOpts {
  /** Block width along X. */
  w: number
  /** Block depth along Z. */
  d: number
  /** Top surface Y (constant or `(x, z) => y`). */
  top: number | SurfaceFn
  /** Bottom surface Y (constant or `(x, z) => y`). */
  bottom: number | SurfaceFn
  /** Edge bevel inset/rounding in world units (clamped safely to layer thickness). Default: ~1.5% of min(w, d). */
  bevel?: number
  /** Subdivisions along both X and Z (default 24). */
  seg?: number
  segX?: number
  segZ?: number
  /** World units per UV tile (default: max(w, d) * 0.25). */
  uvScale?: number
}

interface BuiltGrid {
  pos: number[]
  uv: number[]
  idx: number[]
}

/**
 * Core closed-shell builder shared by `organicSlab` and `curvedPatch`.
 * Maps local `(x, y, z)` points through `project(x, y, z, out)` so both flat slabs
 * and spherical patches share the exact same guaranteed-watertight topology.
 */
function buildClosedShell(
  w: number,
  d: number,
  topFn: SurfaceFn,
  botFn: SurfaceFn,
  bevelReq: number,
  nx: number,
  nz: number,
  uvScale: number,
  project: (x: number, y: number, z: number, out: [number, number, number]) => void,
): THREE.BufferGeometry {
  const halfW = w * 0.5
  const halfD = d * 0.5
  const invUv = 1 / Math.max(1e-4, uvScale)

  // Sample minimum thickness so bevel never inverts thin membranes.
  let minThick = Infinity
  for (let j = 0; j <= nz; j++) {
    const z = -halfD + (j / nz) * d
    for (let i = 0; i <= nx; i++) {
      const x = -halfW + (i / nx) * w
      const th = topFn(x, z) - botFn(x, z)
      if (th < minThick) minThick = th
    }
  }
  const safeMinThick = Math.max(1e-4, minThick)
  const bevelXY = Math.max(0, Math.min(bevelReq, Math.min(w, d) * 0.12, safeMinThick * 0.35))
  const bevelY = Math.max(0, Math.min(bevelReq, safeMinThick * 0.32))
  const useBevel = bevelXY > 1e-5 && bevelY > 1e-5

  const g: BuiltGrid = { pos: [], uv: [], idx: [] }
  const tmp: [number, number, number] = [0, 0, 0]

  const pushVert = (x: number, y: number, z: number, u: number, v: number): number => {
    project(x, y, z, tmp)
    const id = g.pos.length / 3
    g.pos.push(tmp[0], tmp[1], tmp[2])
    g.uv.push(u, v)
    return id
  }

  // Helper to inset perimeter vertices on top/bottom cap grids when beveling.
  const capCoord = (t: number, half: number, inset: number) => {
    const raw = (t * 2 - 1) * half
    if (!useBevel) return raw
    return raw * ((half - inset) / half)
  }

  // 1) Top surface grid: (nx + 1) × (nz + 1)
  const topStart = 0
  for (let j = 0; j <= nz; j++) {
    const tz = j / nz
    const z = capCoord(tz, halfD, bevelXY)
    for (let i = 0; i <= nx; i++) {
      const tx = i / nx
      const x = capCoord(tx, halfW, bevelXY)
      const y = Math.max(topFn(x, z), botFn(x, z) + 1e-4)
      pushVert(x, y, z, (x + halfW) * invUv, (z + halfD) * invUv)
    }
  }
  const stride = nx + 1
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = topStart + j * stride + i
      const b = a + 1
      const c = a + stride + 1
      const d0 = a + stride
      // +Y outward normal
      g.idx.push(a, d0, b, b, d0, c)
    }
  }

  // 2) Bottom surface grid: (nx + 1) × (nz + 1)
  const botStart = g.pos.length / 3
  for (let j = 0; j <= nz; j++) {
    const tz = j / nz
    const z = capCoord(tz, halfD, bevelXY)
    for (let i = 0; i <= nx; i++) {
      const tx = i / nx
      const x = capCoord(tx, halfW, bevelXY)
      const y = botFn(x, z)
      pushVert(x, y, z, (x + halfW) * invUv, (z + halfD) * invUv)
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = botStart + j * stride + i
      const b = a + 1
      const c = a + stride + 1
      const d0 = a + stride
      // -Y outward normal
      g.idx.push(a, b, d0, b, c, d0)
    }
  }

  // Collect ordered CCW perimeter indices (viewed from +Y):
  // Front (z=+halfD, i: 0..nx) -> Right (x=+halfW, j: nz-1..0) -> Back (z=-halfD, i: nx-1..0) -> Left (x=-halfW, j: 1..nz-1)
  const perimIJ: [number, number][] = []
  for (let i = 0; i <= nx; i++) perimIJ.push([i, nz])
  for (let j = nz - 1; j >= 0; j--) perimIJ.push([nx, j])
  for (let i = nx - 1; i >= 0; i--) perimIJ.push([i, 0])
  for (let j = 1; j <= nz - 1; j++) perimIJ.push([0, j])

  const P = perimIJ.length
  const topRing = perimIJ.map(([i, j]) => topStart + j * stride + i)
  const botRing = perimIJ.map(([i, j]) => botStart + j * stride + i)

  const stitchRings = (upper: number[], lower: number[]) => {
    for (let k = 0; k < P; k++) {
      const kn = (k + 1) % P
      const u0 = upper[k]
      const u1 = upper[kn]
      const l0 = lower[k]
      const l1 = lower[kn]
      // Outward side normal for CCW upper/lower loops
      g.idx.push(u0, l0, u1, u1, l0, l1)
    }
  }

  if (useBevel) {
    const upperWall: number[] = []
    const lowerWall: number[] = []
    let arcLen = 0
    let prevX = -halfW
    let prevZ = halfD
    for (let k = 0; k < P; k++) {
      const [i, j] = perimIJ[k]
      const x = (i / nx * 2 - 1) * halfW
      const z = (j / nz * 2 - 1) * halfD
      if (k > 0) arcLen += Math.hypot(x - prevX, z - prevZ)
      prevX = x
      prevZ = z
      const yT = Math.max(topFn(x, z), botFn(x, z) + 1e-4)
      const yB = botFn(x, z)
      const by = Math.min(bevelY, (yT - yB) * 0.35)
      upperWall.push(pushVert(x, yT - by, z, arcLen * invUv, (yT - by) * invUv))
      lowerWall.push(pushVert(x, yB + by, z, arcLen * invUv, (yB + by) * invUv))
    }
    stitchRings(topRing, upperWall)
    stitchRings(upperWall, lowerWall)
    stitchRings(lowerWall, botRing)
  } else {
    stitchRings(topRing, botRing)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2))
  geo.setIndex(g.idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/**
 * Watertight organic slab between `bottom(x, z)` and `top(x, z)` with soft beveled edges.
 * Suitable for all flat histology blocks (retina, eyelid, sclera/choroid wall, example block).
 */
export function organicSlab(opts: OrganicSlabOpts): THREE.BufferGeometry {
  const { w, d } = opts
  const nx = Math.max(2, opts.segX ?? opts.seg ?? 24)
  const nz = Math.max(2, opts.segZ ?? opts.seg ?? 24)
  const bevel = opts.bevel ?? Math.min(w, d) * 0.015
  const uvScale = opts.uvScale ?? Math.max(w, d) * 0.25
  return buildClosedShell(w, d, asSurface(opts.top), asSurface(opts.bottom), bevel, nx, nz, uvScale, (x, y, z, out) => {
    out[0] = x
    out[1] = y
    out[2] = z
  })
}

export interface CurvedPatchOpts {
  /** Angular span along X in radians (used if `w` is omitted). */
  arcX?: number
  /** Angular span along Z in radians (used if `d` is omitted). */
  arcZ?: number
  /** Arc length along X in world units (alternative to `arcX`). */
  w?: number
  /** Arc length along Z in world units (alternative to `arcZ`). */
  d?: number
  /** Outer radial offset from sphere radius `R` (constant or `(arcXPos, arcZPos) => dr`). */
  top: number | SurfaceFn
  /** Inner radial offset from sphere radius `R` (constant or `(arcXPos, arcZPos) => dr`). */
  bottom: number | SurfaceFn
  /** Edge bevel in world units. */
  bevel?: number
  seg?: number
  segX?: number
  segZ?: number
  /** Vertical offset so apex sits near `centerY + top(0, 0)` (default 0). */
  centerY?: number
  uvScale?: number
}

/**
 * Watertight spherical-shell patch of radius `R` (e.g., cornea R=7.8 mm, sclera R=12 mm).
 * Apex `(0, 0)` faces `+Y` and sits at `y = centerY + top(0, 0)`.
 */
export function curvedPatch(R: number, opts: CurvedPatchOpts): THREE.BufferGeometry {
  const w = opts.w ?? (opts.arcX ?? 0.5) * R
  const d = opts.d ?? (opts.arcZ ?? 0.5) * R
  const nx = Math.max(4, opts.segX ?? opts.seg ?? 28)
  const nz = Math.max(4, opts.segZ ?? opts.seg ?? 28)
  const bevel = opts.bevel ?? Math.min(w, d) * 0.012
  const uvScale = opts.uvScale ?? Math.max(w, d) * 0.25
  const cy = opts.centerY ?? 0

  return buildClosedShell(w, d, asSurface(opts.top), asSurface(opts.bottom), bevel, nx, nz, uvScale, (x, y, z, out) => {
    const theta = x / R
    const phi = z / R
    const r = R + y
    const cosPhi = Math.cos(phi)
    out[0] = r * Math.sin(theta) * cosPhi
    out[1] = r * Math.cos(theta) * cosPhi - R + cy
    out[2] = r * Math.sin(phi)
  })
}

/* -------------------------------------------------------------------------- */
/* 3. Poisson-Disk 2D Scatter & Cell Instancing                               */
/* -------------------------------------------------------------------------- */

export interface Scatter2DOpts {
  /** Domain width along X. */
  w: number
  /** Domain depth along Z. */
  d: number
  /** Minimum Euclidean distance between points. */
  minDist: number
  seed?: number
  /** Optional cap on point count. */
  maxCount?: number
  /** Margin kept clear from the domain edges (default `minDist * 0.5`). */
  pad?: number
  /** Optional inclusion predicate `(x, z) => boolean`. */
  mask?: (x: number, z: number) => boolean
}

/** Bridson Poisson-disk 2D sampling centered at `(0, 0)` — organic non-grid cell spacing. */
export function scatter2D(opts: Scatter2DOpts): [number, number][] {
  const { w, d, minDist, maxCount = Infinity, mask } = opts
  const pad = opts.pad ?? minDist * 0.5
  const iw = w - pad * 2
  const id = d - pad * 2
  if (iw <= 0 || id <= 0 || minDist <= 0) return []

  const rnd = mulberry32(opts.seed ?? 42)
  const cellSize = minDist / Math.SQRT2
  const cols = Math.max(1, Math.ceil(iw / cellSize))
  const rows = Math.max(1, Math.ceil(id / cellSize))
  const grid = new Int32Array(cols * rows).fill(-1)

  const pts: [number, number][] = []
  const active: number[] = []
  const minDistSq = minDist * minDist

  const toGrid = (x: number, z: number) => [
    Math.min(cols - 1, Math.max(0, Math.floor((x + iw * 0.5) / cellSize))),
    Math.min(rows - 1, Math.max(0, Math.floor((z + id * 0.5) / cellSize))),
  ]

  const fits = (x: number, z: number) => {
    if (x < -iw * 0.5 || x > iw * 0.5 || z < -id * 0.5 || z > id * 0.5) return false
    if (mask && !mask(x, z)) return false
    const [gx, gz] = toGrid(x, z)
    for (let dz = -2; dz <= 2; dz++) {
      const nz = gz + dz
      if (nz < 0 || nz >= rows) continue
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx
        if (nx < 0 || nx >= cols) continue
        const idx = grid[nz * cols + nx]
        if (idx < 0) continue
        const ddx = pts[idx][0] - x
        const ddz = pts[idx][1] - z
        if (ddx * ddx + ddz * ddz < minDistSq) return false
      }
    }
    return true
  }

  const add = (x: number, z: number) => {
    const idx = pts.length
    pts.push([x, z])
    active.push(idx)
    const [gx, gz] = toGrid(x, z)
    grid[gz * cols + gx] = idx
  }

  // Try to find a valid initial seed inside mask.
  for (let tries = 0; tries < 64; tries++) {
    const x = (rnd() - 0.5) * iw
    const z = (rnd() - 0.5) * id
    if (fits(x, z)) {
      add(x, z)
      break
    }
  }

  const K = 24
  while (active.length > 0 && pts.length < maxCount) {
    const ai = Math.floor(rnd() * active.length)
    const base = pts[active[ai]]
    let placed = false
    for (let k = 0; k < K; k++) {
      const ang = rnd() * Math.PI * 2
      const r = minDist * (1 + rnd())
      const x = base[0] + Math.cos(ang) * r
      const z = base[1] + Math.sin(ang) * r
      if (fits(x, z)) {
        add(x, z)
        placed = true
        if (pts.length >= maxCount) break
      }
    }
    if (!placed) {
      active[ai] = active[active.length - 1]
      active.pop()
    }
  }

  return pts
}

export interface InstanceCellsOpts {
  /** Registry sid assigned to `mesh.userData.sid`. */
  sid?: string
  /** Tag `mesh.userData.cellLayer = true` so the "Hujayralar" button toggles visibility (default `true`). */
  cellLayer?: boolean
  /** Exclude from section caps (default `false`). */
  noCap?: boolean
  /** Vertical placement: constant Y or `(x, z, i) => y` (default `0`). */
  y?: number | ((x: number, z: number, i: number) => number)
  /** Base scale (uniform or `[sx, sy, sz]`, default `1`). */
  scale?: number | [number, number, number]
  /** Fractional random scale jitter per instance (default `0.15` → ±15%). */
  jitter?: number
  /** Random Y-axis rotation 0..2π (default `true`). */
  rotY?: boolean
  /** Maximum random tilt away from +Y in radians (default `0.08`). */
  tilt?: number
  /** Optional surface normal alignment `(x, z) => Vector3` (useful on `curvedPatch`). */
  alignNormal?: (x: number, z: number) => THREE.Vector3
  seed?: number
}

/** Build an InstancedMesh of cells at 2D points with organic jitter and rotation. */
export function instanceCells(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  points: readonly [number, number][],
  opts: InstanceCellsOpts = {},
): THREE.InstancedMesh {
  const n = points.length
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n))
  mesh.count = n
  if (opts.sid) mesh.userData.sid = opts.sid
  if (opts.cellLayer ?? true) mesh.userData.cellLayer = true
  if (opts.noCap) mesh.userData.noCap = true

  const rnd = mulberry32(opts.seed ?? 101)
  const jitter = opts.jitter ?? 0.15
  const rotY = opts.rotY ?? true
  const tilt = opts.tilt ?? 0.08
  const baseScale: [number, number, number] = Array.isArray(opts.scale)
    ? opts.scale
    : [opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1]
  const yOpt = opts.y
  const yFn = typeof yOpt === 'function' ? yOpt : () => yOpt ?? 0

  const m4 = new THREE.Matrix4()
  const pos = new THREE.Vector3()
  const quat = new THREE.Quaternion()
  const qYaw = new THREE.Quaternion()
  const qTilt = new THREE.Quaternion()
  const qAlign = new THREE.Quaternion()
  const scl = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const tiltAxis = new THREE.Vector3()

  for (let i = 0; i < n; i++) {
    const [x, z] = points[i]
    pos.set(x, yFn(x, z, i), z)

    quat.identity()
    if (opts.alignNormal) {
      qAlign.setFromUnitVectors(up, opts.alignNormal(x, z).normalize())
      quat.multiply(qAlign)
    }
    if (rotY) {
      qYaw.setFromAxisAngle(up, rnd() * Math.PI * 2)
      quat.multiply(qYaw)
    }
    if (tilt > 0) {
      const ta = rnd() * Math.PI * 2
      tiltAxis.set(Math.cos(ta), 0, Math.sin(ta))
      qTilt.setFromAxisAngle(tiltAxis, (rnd() - 0.5) * 2 * tilt)
      quat.multiply(qTilt)
    }

    const jx = 1 + (rnd() * 2 - 1) * jitter
    const jy = 1 + (rnd() * 2 - 1) * (jitter * 0.75)
    const jz = 1 + (rnd() * 2 - 1) * jitter
    scl.set(baseScale[0] * jx, baseScale[1] * jy, baseScale[2] * jz)

    m4.compose(pos, quat, scl)
    mesh.setMatrixAt(i, m4)
  }

  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  return mesh
}

export interface CellGeometryPair {
  body: THREE.BufferGeometry
  nucleus: THREE.BufferGeometry
}

/**
 * Convenience helper: creates paired InstancedMeshes for cell bodies and their nuclei
 * sharing the exact same per-instance transform matrix inside a Group.
 */
export function instanceCellPair(
  pair: CellGeometryPair,
  bodyMat: THREE.Material,
  nucMat: THREE.Material,
  points: readonly [number, number][],
  opts: InstanceCellsOpts & { nucSid?: string } = {},
): THREE.Group {
  const group = new THREE.Group()
  if (opts.cellLayer ?? true) group.userData.cellLayer = true
  if (opts.sid) group.userData.sid = opts.sid

  const bodies = instanceCells(pair.body, bodyMat, points, { ...opts, cellLayer: false })
  const nuclei = new THREE.InstancedMesh(pair.nucleus, nucMat, Math.max(1, points.length))
  nuclei.count = points.length
  nuclei.instanceMatrix = bodies.instanceMatrix
  nuclei.userData.sid = opts.nucSid ?? opts.sid
  if (opts.noCap) nuclei.userData.noCap = true
  nuclei.computeBoundingSphere()

  group.add(bodies, nuclei)
  return group
}

/* -------------------------------------------------------------------------- */
/* 4. Cell Geometry Primitives (each returns { body, nucleus })               */
/* -------------------------------------------------------------------------- */

function normalizeForMerge(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone()
  if (!out.attributes.normal) out.computeVertexNormals()
  if (!out.attributes.uv) {
    const count = out.attributes.position.count
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
  }
  return out
}

/** Flattened squamous epithelial cell (lensoid polygon) + flattened discoid nucleus. */
export function cellSquamous(opts?: { radius?: number; height?: number }): CellGeometryPair {
  const r = opts?.radius ?? 0.55
  const h = opts?.height ?? 0.16
  const body = new THREE.SphereGeometry(r, 12, 8)
  body.scale(1.15, h / (2 * r), 0.92)
  body.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(r * 0.36, 10, 6)
  nucleus.scale(1.1, (h * 0.62) / (2 * r * 0.36), 0.9)
  nucleus.computeVertexNormals()
  return { body, nucleus }
}

/** Gently rounded cuboidal epithelial cell + central spherical nucleus. */
export function cellCuboidal(opts?: { size?: number }): CellGeometryPair {
  const s = opts?.size ?? 1
  const body = new THREE.SphereGeometry(s * 0.56, 14, 10)
  // Superellipsoid-like squaring so cuboidal cells pack tightly yet stay softly organic.
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const nx = Math.sign(x) * Math.pow(Math.abs(x / (s * 0.56)), 0.78) * (s * 0.5)
    const ny = Math.sign(y) * Math.pow(Math.abs(y / (s * 0.56)), 0.78) * (s * 0.5)
    const nz = Math.sign(z) * Math.pow(Math.abs(z / (s * 0.56)), 0.78) * (s * 0.5)
    p.setXYZ(i, nx, ny, nz)
  }
  body.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(s * 0.25, 10, 8)
  return { body, nucleus }
}

/** Tall columnar epithelial cell (rounded apex, slightly tapered base) + basal oval nucleus. */
export function cellColumnar(opts?: { radius?: number; height?: number }): CellGeometryPair {
  const r = opts?.radius ?? 0.32
  const h = opts?.height ?? 1.4
  const body = new THREE.CapsuleGeometry(r, Math.max(0.05, h - 2 * r), 6, 10)
  // Slight hexagonal organic pinch along sides.
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const t = (y + h * 0.5) / h // 0 at base, 1 at apex
    const taper = 0.88 + 0.16 * Math.sin(t * Math.PI * 0.85)
    p.setXYZ(i, x * taper, y, z * taper)
  }
  body.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(r * 0.62, 10, 8)
  nucleus.scale(0.95, 1.45, 0.95)
  nucleus.translate(0, -h * 0.16, 0) // basally located nucleus
  return { body, nucleus }
}

/** Beveled hexagonal prism (RPE, corneal endothelium) + slightly flattened oval nucleus. */
export function cellHexPrism(opts?: { radius?: number; height?: number }): CellGeometryPair {
  const r = opts?.radius ?? 0.55
  const h = opts?.height ?? 0.38
  const shape = new THREE.Shape()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    const x = Math.cos(a) * r * 0.92
    const y = Math.sin(a) * r * 0.92
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const bevel = Math.min(r * 0.08, h * 0.22)
  const body = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, h - 2 * bevel),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  })
  body.rotateX(-Math.PI / 2)
  body.center()
  body.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(r * 0.38, 10, 8)
  nucleus.scale(1, Math.min(0.85, (h * 0.58) / (2 * r * 0.38)), 0.92)
  nucleus.computeVertexNormals()
  return { body, nucleus }
}

/** Fusiform / spindle cell (smooth muscle, scleral fibroblast) oriented along X + cigar nucleus. */
export function cellSpindle(opts?: { length?: number; radius?: number }): CellGeometryPair {
  const len = opts?.length ?? 2.2
  const r = opts?.radius ?? 0.22
  const pts: THREE.Vector2[] = []
  const segs = 14
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const y = (t - 0.5) * len
    const profile = Math.pow(Math.sin(t * Math.PI), 0.72) * r
    pts.push(new THREE.Vector2(Math.max(0.002, profile), y))
  }
  const body = new THREE.LatheGeometry(pts, 10)
  body.rotateZ(Math.PI / 2)
  body.scale(1, 0.72, 1) // gently flattened
  body.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(r * 0.62, 10, 8)
  nucleus.scale(2.4, 0.58, 0.68)
  nucleus.computeVertexNormals()
  return { body, nucleus }
}

/** Flattened stellate / dendritic cell (keratocyte, melanocyte) with radiating processes + flat nucleus. */
export function cellStellate(opts?: { radius?: number; height?: number; arms?: number; seed?: number }): CellGeometryPair {
  const r = opts?.radius ?? 0.9
  const h = opts?.height ?? 0.18
  const arms = opts?.arms ?? 5
  const rnd = mulberry32(opts?.seed ?? 19)

  const parts: THREE.BufferGeometry[] = []
  const soma = new THREE.SphereGeometry(r * 0.38, 10, 8)
  soma.scale(1.05, (h * 0.95) / (2 * r * 0.38), 0.92)
  parts.push(normalizeForMerge(soma))
  soma.dispose()

  for (let i = 0; i < arms; i++) {
    const ang = (i / arms) * Math.PI * 2 + (rnd() - 0.5) * 0.42
    const armLen = r * (0.68 + rnd() * 0.35)
    const arm = new THREE.ConeGeometry(r * 0.14, armLen, 6, 1)
    arm.rotateZ(-Math.PI / 2)
    arm.scale(1, (h * 0.48) / (r * 0.28), 1)
    arm.translate(r * 0.24 + armLen * 0.42, (rnd() - 0.5) * h * 0.1, 0)
    arm.rotateY(ang)
    parts.push(normalizeForMerge(arm))
    arm.dispose()
  }

  const merged = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  if (!merged) throw new Error('cellStellate: mergeGeometries failed')
  merged.computeVertexNormals()

  const nucleus = new THREE.SphereGeometry(r * 0.24, 10, 6)
  nucleus.scale(1.15, (h * 0.62) / (2 * r * 0.24), 0.88)
  nucleus.computeVertexNormals()
  return { body: merged, nucleus }
}
