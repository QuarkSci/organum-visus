import * as T from 'three'

export type Pt = [number, number]
export type V3 = [number, number, number]
type Surface = (x: number, z: number) => number

/** Collects closed parts into one geometry (one draw call per tissue). */
export class Builder {
  private pos: number[] = []
  private idx: number[] = []
  vertex(x: number, y: number, z: number) {
    return this.pos.push(x, y, z) / 3 - 1
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c)
  }
  quad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, c, a, c, d)
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }

  /** Closed tube with an oval section: rx across (horizontal), ry vertical. Radii may change along the way. */
  tube(path: V3[], rx: (t: number) => number, ry: (t: number) => number, sides = 12) {
    const n = path.length - 1
    const rings: number[][] = []
    const ends: number[][] = []
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(n, i + 1)]
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1
      const sx = -dz / l,
        sz = dx / l
      const ring = () =>
        Array.from({ length: sides }, (_, k) => {
          const w = (k / sides) * Math.PI * 2,
            u = Math.cos(w) * rx(i / n)
          return this.vertex(p[0] + sx * u, p[1] + Math.sin(w) * ry(i / n), p[2] + sz * u)
        })
      rings.push(ring())
      if (i === 0 || i === n) ends.push([...ring(), this.vertex(...p)]) // own vertices keep the end face flat
    })
    for (let i = 0; i < n; i++)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        this.quad(rings[i][k], rings[i + 1][k], rings[i + 1][m], rings[i][m])
      }
    ends.forEach((ring, e) => {
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        if (e === 0) this.tri(ring[sides], ring[k], ring[m])
        else this.tri(ring[sides], ring[m], ring[k])
      }
    })
  }

  /** Closed prism over a convex footprint, given in (x, z) in either direction. */
  prism(polygon: Pt[], top: Surface, bottom: Surface) {
    const ccw = area(polygon) > 0 ? polygon : [...polygon].reverse()
    const c = centroid(ccw)
    const ring = (y: Surface) => ccw.map(([x, z]) => this.vertex(x, y(x, z), z))
    const t = ring(top),
      b = ring(bottom),
      st = ring(top),
      sb = ring(bottom)
    const ct = this.vertex(c[0], top(...c), c[1]),
      cb = this.vertex(c[0], bottom(...c), c[1])
    ccw.forEach((_, i) => {
      const j = (i + 1) % ccw.length
      this.tri(ct, t[j], t[i])
      this.tri(cb, b[i], b[j])
      this.quad(st[i], st[j], sb[j], sb[i])
    })
  }
}

const area = (p: Pt[]) =>
  p.reduce((s, a, i) => {
    const b = p[(i + 1) % p.length]
    return s + a[0] * b[1] - b[0] * a[1]
  }, 0) / 2
export const centroid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]

/**
 * Block between two surfaces with its front right corner (x > notch[0], z > notch[1]) cut away. All layers share the
 * same grid lines, so neighbours meet without cracks. The rim is chamfered: `lines` holds a line at `inset` from each edge.
 */
export function steppedSlab(lines: { x: number[]; z: number[] }, notch: Pt | null, top: Surface, bottom: Surface, chamfer: number) {
  const { x: xs, z: zs } = lines
  const b = new Builder()
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && !(notch && xs[i] >= notch[0] - 1e-6 && zs[j] >= notch[1] - 1e-6)
  const y = (i: number, j: number, up: boolean) => {
    const rim = !(inside(i, j) && inside(i - 1, j) && inside(i, j - 1) && inside(i - 1, j - 1))
    return up ? top(xs[i], zs[j]) - (rim ? chamfer : 0) : bottom(xs[i], zs[j]) + (rim ? chamfer : 0)
  }
  const cache = new Map<number, number>()
  const at = (i: number, j: number, up: boolean) => {
    const key = (i * zs.length + j) * 2 + +up
    let v = cache.get(key)
    if (v === undefined) cache.set(key, (v = b.vertex(xs[i], y(i, j, up), zs[j])))
    return v
  }
  const wall = (i0: number, j0: number, i1: number, j1: number) => {
    const p = (i: number, j: number, up: boolean) => b.vertex(xs[i], y(i, j, up), zs[j])
    b.quad(p(i0, j0, true), p(i1, j1, true), p(i1, j1, false), p(i0, j0, false))
  }
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      if (!inside(i, j)) continue
      b.quad(at(i, j, true), at(i, j + 1, true), at(i + 1, j + 1, true), at(i + 1, j, true))
      b.quad(at(i, j, false), at(i + 1, j, false), at(i + 1, j + 1, false), at(i, j + 1, false))
      if (!inside(i, j - 1)) wall(i, j, i + 1, j)
      if (!inside(i, j + 1)) wall(i + 1, j + 1, i, j + 1)
      if (!inside(i - 1, j)) wall(i, j + 1, i, j)
      if (!inside(i + 1, j)) wall(i + 1, j, i + 1, j + 1)
    }
  return b.build()
}

/** Voronoi cell of every site, clipped to a rectangle. Only near neighbours are tested. */
export function voronoi(sites: Pt[], rect: [number, number, number, number], reach: number): Pt[][] {
  const [x0, z0, x1, z1] = rect
  return sites.map((s) => {
    let poly: Pt[] = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ]
    for (const o of sites) {
      const dx = o[0] - s[0],
        dz = o[1] - s[1]
      if (o === s || Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const lim = (dx * (o[0] + s[0]) + dz * (o[1] + s[1])) / 2
      const next: Pt[] = []
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length]
        const da = a[0] * dx + a[1] * dz - lim,
          db = b[0] * dx + b[1] * dz - lim
        if (da <= 0) next.push(a)
        if (da * db < 0) next.push([a[0] + (da / (da - db)) * (b[0] - a[0]), a[1] + (da / (da - db)) * (b[1] - a[1])])
      })
      poly = next
    }
    return poly
  })
}

/** Move every side of a convex polygon inwards by d; null when nothing sensible is left. */
export function shrink(poly: Pt[], d: number): Pt[] | null {
  const p = area(poly) > 0 ? poly : [...poly].reverse()
  let out = p
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-6) return
    const nx = -(b[1] - a[1]) / l,
      nz = (b[0] - a[0]) / l
    const side = (q: Pt) => (q[0] - a[0]) * nx + (q[1] - a[1]) * nz - d
    const next: Pt[] = []
    out.forEach((q, k) => {
      const r = out[(k + 1) % out.length],
        dq = side(q),
        dr = side(r)
      if (dq >= 0) next.push(q)
      if (dq * dr < 0) next.push([q[0] + (dq / (dq - dr)) * (r[0] - q[0]), q[1] + (dq / (dq - dr)) * (r[1] - q[1])])
    })
    out = next
  })
  return out.length > 2 && area(out) > d * d ? out : null
}

/** Cut the corners of a polygon once (Chaikin), so that pillars and lumens look rounded. */
export const soften = (p: Pt[]): Pt[] =>
  p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length]
    return [
      [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
      [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
    ] as Pt[]
  })

/** Closed sheet with holes (the capillary network is the sheet, the tissue pillars are the holes). */
export function perforatedSheet(contour: Pt[], holes: Pt[][], top: Surface, bottom: Surface) {
  const b = new Builder()
  const outer = area(contour) > 0 ? contour : [...contour].reverse()
  const inner = holes.map((h) => (area(h) < 0 ? h : [...h].reverse()))
  const v2 = (p: Pt[]) => p.map(([x, z]) => new T.Vector2(x, z))
  const faces = T.ShapeUtils.triangulateShape(v2(outer), inner.map(v2))
  const all = [outer, ...inner].flat()
  const t = all.map(([x, z]) => b.vertex(x, top(x, z), z)),
    u = all.map(([x, z]) => b.vertex(x, bottom(x, z), z))
  for (const [i, j, k] of faces) {
    b.tri(t[i], t[k], t[j])
    b.tri(u[i], u[j], u[k])
  }
  for (const ring of [outer, ...inner]) {
    const a = ring.map(([x, z]) => b.vertex(x, top(x, z), z)),
      c = ring.map(([x, z]) => b.vertex(x, bottom(x, z), z))
    ring.forEach((_, i) => {
      const j = (i + 1) % ring.length
      b.quad(a[i], a[j], c[j], c[i])
    })
  }
  return b.build()
}
