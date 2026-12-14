// Closed-geometry builders for S2-fovea (watertight → the engine can draw section caps).
import type * as THREE_NS from 'three'
import { CUP_Y, FAZ_R, LAM_BOT, LAM_TOP, NERVE_BOT, RD_X, RD_Z, XD, profile } from './layout'

type T = typeof THREE_NS

/**
 * Closed slab over a rectilinear (x, z) grid between two height fields.
 * Top/bottom share vertices (smooth normals); the 4 side walls have their own vertices (flat).
 */
export function slabGeometry(THREE: T, xs: number[], zs: number[], bot: Float32Array, top: Float32Array) {
  const nx = xs.length
  const nz = zs.length
  const pos: number[] = []
  const idx: number[] = []
  const k = (i: number, j: number) => j * nx + i
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) pos.push(xs[i], top[k(i, j)], zs[j])
  const off = nx * nz
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) pos.push(xs[i], bot[k(i, j)], zs[j])
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = k(i, j)
      const b = k(i + 1, j)
      const c = k(i + 1, j + 1)
      const d = k(i, j + 1)
      idx.push(a, d, b, b, d, c) // top faces +y
      idx.push(a + off, b + off, d + off, b + off, c + off, d + off) // bottom faces -y
    }
  // Walls: walk the boundary; each edge gets a quad strip, oriented outward.
  const cx = (xs[0] + xs[nx - 1]) / 2
  const cz = (zs[0] + zs[nz - 1]) / 2
  const wall = (cells: [number, number][]) => {
    for (let s = 0; s < cells.length - 1; s++) {
      const [i0, j0] = cells[s]
      const [i1, j1] = cells[s + 1]
      const base = pos.length / 3
      const p0 = [xs[i0], zs[j0]]
      const p1 = [xs[i1], zs[j1]]
      pos.push(p0[0], bot[k(i0, j0)], p0[1], p1[0], bot[k(i1, j1)], p1[1], p1[0], top[k(i1, j1)], p1[1], p0[0], top[k(i0, j0)], p0[1])
      // outward test: edge direction × up must point away from the centre
      const ex = p1[0] - p0[0]
      const ez = p1[1] - p0[1]
      const nxo = -ez
      const nzo = ex // (ex,0,ez) × (0,1,0) = (-ez, 0, ex)
      const mx = (p0[0] + p1[0]) / 2 - cx
      const mz = (p0[1] + p1[1]) / 2 - cz
      if (nxo * mx + nzo * mz >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
      else idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
    }
  }
  const row = (j: number) => Array.from({ length: nx }, (_, i) => [i, j] as [number, number])
  const col = (i: number) => Array.from({ length: nz }, (_, j) => [i, j] as [number, number])
  wall(row(0))
  wall(row(nz - 1))
  wall(col(0))
  wall(col(nx - 1))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Thin sheet draped on the vitreal surface over a half ring (z ≤ 0) around (cx, 0). Not closed: use noCap. */
export function drapeGeometry(THREE: T, cx: number, r0: number, r1: number, sx = 1, sz = 1, lift = 0.2, nr = 14, na = 40) {
  const pos: number[] = []
  const idx: number[] = []
  for (let a = 0; a <= na; a++) {
    const th = Math.PI + (Math.PI * a) / na
    for (let i = 0; i <= nr; i++) {
      const r = r0 + ((r1 - r0) * i) / nr
      const x = cx + r * sx * Math.cos(th)
      const z = Math.min(0, r * sz * Math.sin(th))
      pos.push(x, profile(x, z).y[10] + lift, z)
    }
  }
  for (let a = 0; a < na; a++)
    for (let i = 0; i < nr; i++) {
      const p = a * (nr + 1) + i
      const q = p + nr + 1
      idx.push(p, p + 1, q, p + 1, q + 1, q)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // make sure normals face +y (vitreous)
  const n = g.getAttribute('normal')
  if (n.getY(0) < 0) {
    idx.reverse()
    g.setIndex(idx)
    g.computeVertexNormals()
  }
  return g
}

/**
 * Optic nerve behind the lamina: half solid of revolution (z ≤ 0), elliptic like the disc,
 * widening where the axons become myelinated (retrolaminar). Closed with a flat face at z = 0.
 */
export function nerveGeometry(THREE: T, merge: (g: THREE_NS.BufferGeometry[]) => THREE_NS.BufferGeometry) {
  const R = RD_X // same width as the lamina above it (no slit at the junction)
  const prof: [number, number][] = [
    [0, LAM_BOT],
    [R, LAM_BOT],
    [R * 1.02, LAM_BOT - 10],
    [R * 1.3, LAM_BOT - 40],
    [R * 1.38, LAM_BOT - 70],
    [R * 1.4, NERVE_BOT],
    [0, NERVE_BOT],
  ]
  const lathe = new THREE.LatheGeometry(
    prof.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), // bottom → top: outward-facing triangles
    20,
    Math.PI / 2,
    Math.PI,
  )
  lathe.scale(1, 1, RD_Z / RD_X)
  const shape = new THREE.Shape()
  shape.moveTo(-prof[1][0], prof[1][1])
  for (let i = 1; i < prof.length - 1; i++) shape.lineTo(prof[i][0], prof[i][1])
  for (let i = prof.length - 2; i >= 1; i--) shape.lineTo(-prof[i][0], prof[i][1])
  const face = new THREE.ShapeGeometry(shape)
  const g = merge([lathe.toNonIndexed(), face.toNonIndexed()])
  g.translate(XD, 0, 0)
  g.computeVertexNormals()
  return g
}

export interface Pore {
  x: number
  z: number
  r: number
}

/** Lamina cribrosa pores (half disc, z ≤ 0): 3 rings + the central vessel channel. */
export function lamPores(): { pores: Pore[]; vessel: Pore } {
  const pores: Pore[] = []
  const rings: [number, number][] = [
    [0.36, 5],
    [0.6, 9],
    [0.82, 13],
  ]
  for (const [f, n] of rings)
    for (let a = 0; a < n; a++) {
      const th = Math.PI + (Math.PI * (a + 0.5)) / n
      pores.push({ x: XD + f * RD_X * Math.cos(th), z: f * RD_Z * Math.sin(th), r: 4.2 + f * 1.6 })
    }
  return { pores, vessel: { x: XD, z: -13, r: 9 } }
}

/** Lamina cribrosa: perforated collagen plate in the scleral canal (half ellipse, z ≤ 0). */
export function laminaGeometry(THREE: T) {
  const rx = RD_X // full canal width: the scleral canal opens at dd ≈ 0.96–1.02, so 0.98 left a thin white slit in the slide
  const rz = RD_Z
  const s = new THREE.Shape()
  const N = 40
  s.moveTo(rx, 0)
  for (let a = 1; a <= N; a++) {
    const th = (Math.PI * a) / N
    s.lineTo(rx * Math.cos(th), -rz * Math.sin(th))
  }
  s.lineTo(rx, 0)
  const { pores, vessel } = lamPores()
  for (const p of [...pores, vessel]) {
    const h = new THREE.Path()
    const n = 10
    for (let a = 0; a <= n; a++) {
      const th = (-2 * Math.PI * a) / n
      const px = p.x - XD + p.r * Math.cos(th) * (p === vessel ? 1.5 : 1)
      const pz = p.z + p.r * Math.sin(th)
      if (a === 0) h.moveTo(px, pz)
      else h.lineTo(px, pz)
    }
    s.holes.push(h)
  }
  // Shape plane: (sx, sy) = (x - XD, z). rotateX(+90°) maps (sx, sy, sz) → (sx, -sz, sy):
  // world z = sy (≤ 0) and the extrusion depth runs down from y = 0 to y = -depth.
  const g = new THREE.ExtrudeGeometry(s, { depth: LAM_TOP - LAM_BOT, bevelEnabled: false, curveSegments: 4 })
  g.rotateX(Math.PI / 2)
  g.translate(XD, LAM_TOP, 0)
  return g
}

/** Points on the vitreal surface lifted by `lift`. */
export const onSurface = (x: number, z: number, lift: number): [number, number, number] => [x, profile(x, z).y[10] + lift, z]

export { CUP_Y, FAZ_R }
