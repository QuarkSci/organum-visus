// Continuous shape of the early eye. Every tissue is a sheet drawn as a midline + thickness in the (x, r) half-plane
// and swept half a turn around the x axis, so the flat front face (z = 0) is the section shown in textbooks.
// Stage t = 0..4 follows To'xtayev figs 11.2–11.3: 22 days, then weeks 4, 5, 6, 7. Between two stages all
// parameters are interpolated, so one tissue folds into the next shape instead of being swapped for another mesh.

export type P = [x: number, r: number]
/** Two edges of a sheet with the same number of points; the solid lies between them. */
export interface Ribbon {
  a: P[]
  b: P[]
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => {
  const k = clamp01(v)
  return k * k * (3 - 2 * k)
}
/** Piecewise linear lookup of [stage, value] keys. */
function key(t: number, keys: [number, number][]) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    const [t0, v0] = keys[i - 1]
    if (t <= t1) return lerp(v0, v1, (t - t0) / (t1 - t0))
  }
  return keys[keys.length - 1][1]
}

/** Offsets a midline by its thickness on both sides (points never cross the axis). */
function thicken(mid: P[], h: (i: number) => number): Ribbon {
  const a: P[] = []
  const b: P[] = []
  mid.forEach(([x, r], i) => {
    const p = mid[Math.max(0, i - 1)]
    const n = mid[Math.min(mid.length - 1, i + 1)]
    let dx = n[0] - p[0]
    let dr = n[1] - p[1]
    if (r < 1e-3) dx = 0 // smooth pole: the sheet crosses the axis at a right angle
    const len = Math.hypot(dx, dr) || 1
    dx /= len
    dr /= len
    const k = h(i) / 2
    a.push([x - dr * k, Math.max(0, r + dx * k)])
    b.push([x + dr * k, Math.max(0, r - dx * k)])
  })
  return { a, b }
}
const cut = ({ a, b }: Ribbon, i: number, j: number): Ribbon => ({ a: a.slice(i, j + 1), b: b.slice(i, j + 1) })

/* ---------------------------------------------------------------- neural tube → vesicle → cup */

const X0 = -44 // the stalk starts inside the forebrain wall
const STALK = 14
const BACK = 40
const RIM = 47
const N = 84

/** Out-pocketing with one wall: stalk, then a sphere of radius R around cx. */
function pouch(cx: number, R: number, rs: number): P[] {
  const f0 = Math.PI - Math.asin(rs / R)
  const fr = 1.2
  return Array.from({ length: N + 1 }, (_, i): P => {
    if (i <= STALK) return [lerp(X0, cx + R * Math.cos(f0), i / STALK), rs]
    const f =
      i <= BACK ? lerp(f0, fr + 0.12, (i - STALK) / (BACK - STALK)) : i <= RIM ? lerp(fr + 0.12, fr - 0.12, (i - BACK) / (RIM - BACK)) : lerp(fr - 0.12, 0, (i - RIM) / (N - RIM))
    return [cx + R * Math.cos(f), i === N ? 0 : R * Math.sin(f)]
  })
}
/** Two-walled cup: stalk, outer wall to the rim at angle fr, round the rim, inner wall back to the pole. */
function cup(cx: number, R: number, rs: number, fr: number, gap: number): P[] {
  const f0 = Math.PI - Math.asin(rs / R)
  const m = R - gap / 2
  const c: P = [cx + m * Math.cos(fr), m * Math.sin(fr)]
  return Array.from({ length: N + 1 }, (_, i): P => {
    if (i <= STALK) return [lerp(X0, cx + R * Math.cos(f0), i / STALK), rs]
    if (i <= BACK) {
      const f = lerp(f0, fr, (i - STALK) / (BACK - STALK))
      return [cx + R * Math.cos(f), R * Math.sin(f)]
    }
    if (i <= RIM) {
      const f = fr - (Math.PI * (i - BACK)) / (RIM - BACK)
      return [c[0] + (gap / 2) * Math.cos(f), c[1] + (gap / 2) * Math.sin(f)]
    }
    const f = lerp(fr, Math.PI, (i - RIM) / (N - RIM))
    return [cx + (R - gap) * Math.cos(f), i === N ? 0 : (R - gap) * Math.sin(f)]
  })
}
const neural = [pouch(-33, 14, 11), pouch(0, 24, 7.5), cup(-1, 28, 5.5, 1.2, 10.5), cup(-1, 31, 4.8, 0.86, 9), cup(-1, 34, 4.4, 0.7, 7.6)]

function neuralSheet(t: number): Ribbon {
  const i = Math.min(3, Math.floor(t))
  const k = t - i
  const mid = neural[i].map((p, j): P => [lerp(p[0], neural[i + 1][j][0], k), lerp(p[1], neural[i + 1][j][1], k)])
  const stalk = key(t, [
    [0, 4.5],
    [1, 3.8],
    [4, 3.2],
  ])
  const outer = key(t, [
    [0, 4.5],
    [1, 4.8],
    [2, 3.6],
    [3, 2.4],
    [4, 1.8],
  ])
  const inner = key(t, [
    [0, 4.5],
    [1, 5.4],
    [2, 6.4],
    [3, 7.6],
    [4, 9],
  ])
  const rim = (outer + Math.min(inner, 6.4)) / 2
  return thicken(mid, (j) => {
    if (j <= STALK) return stalk
    if (j <= BACK) return lerp(lerp(stalk, outer, smooth((j - STALK) / 6)), rim, smooth((j - BACK + 6) / 6))
    if (j <= RIM) return rim
    return lerp(rim, inner, smooth((j - RIM) / 9))
  })
}

/* ---------------------------------------------------------------- ectoderm → placode → lens */

const CLOSED = 2.7 // the lens vesicle closes and leaves the ectoderm here
const M = 40
const EDGE = 40

function lensSheet(t: number) {
  let theta = key(t, [
    [0, -0.085],
    [1, 0.25],
    [2, 1.95],
    [CLOSED, Math.PI],
  ])
  if (Math.abs(theta) < 1e-3) theta = 1e-3 // flat sheet: R would be infinite
  const length = key(t, [
    [0, 14],
    [1, 17],
    [2, 25],
    [CLOSED, 31],
    [3, 33],
    [4, 40],
  ])
  const R = length / theta
  const skinX = key(t, [
    [0, 29],
    [1, 33.5],
    [2, 35],
    [4, 38.5],
  ])
  // Rim of the pit stays in the skin; once closed, the vesicle sinks into the mouth of the cup.
  const edgeX = key(t, [
    [0, 28.4],
    [1, 33.2],
    [2, 33.5],
    [CLOSED, 34],
    [3, 29.5],
    [4, 28.5],
  ])
  const pole = edgeX - R * (1 - Math.cos(theta))
  const h = key(t, [
    [0, 3],
    [1, 6.4],
    [2, 5.4],
    [CLOSED, 4.2],
    [4, 2.8],
  ])
  const mid = Array.from({ length: M + 1 }, (_, i): P => {
    const a = (theta * i) / M
    return [pole + R * (1 - Math.cos(a)), i === 0 || (t >= CLOSED && i === M) ? 0 : R * Math.sin(a)]
  })
  const wall = (i: number) => (t >= CLOSED ? h : lerp(h, 3, smooth((i / M - 0.72) / 0.28)))
  return { sheet: thicken(mid, wall), re: t >= CLOSED ? 0 : R * Math.sin(theta), edgeX, skinX, cx: pole + R, ri: R - h / 2 }
}

/** Primary lens fibres: the back wall grows forward until the cavity is filled. */
function fibres(t: number, cx: number, ri: number): Ribbon | null {
  const grow = smooth((t - 3) / 0.95)
  if (t <= 3.01) return null
  const a: P[] = []
  const b: P[] = []
  const R = ri + 0.05
  for (let i = 0; i <= 28; i++) {
    const f = (Math.PI / 2) * (i / 28) * 0.985
    const r = i === 0 ? 0 : R * Math.sin(f)
    const back = cx - R * Math.cos(f)
    const front = cx + (R - 0.7) * Math.cos(f)
    a.push([back, r])
    b.push([lerp(back + 0.02, Math.max(back + 0.02, front), grow * (1 - 0.1 * Math.sin(f) ** 2)), r])
  }
  return { a, b }
}

function skin(t: number, l: ReturnType<typeof lensSheet>): Ribbon {
  const heal = smooth((t - CLOSED) / 0.3)
  const x0 = t < CLOSED ? l.edgeX : lerp(34, l.skinX, heal)
  const mid = Array.from({ length: M + 1 }, (_, i): P => {
    const r = lerp(l.re, EDGE, (i / M) ** 1.5)
    const base = l.skinX - (r / EDGE) ** 2 * 7
    const fall = Math.exp(-(((r - l.re) / 5) ** 2))
    const edge = l.skinX - (l.re / EDGE) ** 2 * 7
    return [base + (x0 - edge) * fall, i === 0 && t >= CLOSED ? 0 : r]
  })
  return thicken(mid, () => 3)
}

/* ---------------------------------------------------------------- all parts at stage t */

export type PartName = 'stalk' | 'outer' | 'inner' | 'lens' | 'fibres' | 'skin'

export function shapeAt(t: number): Record<PartName, Ribbon | null> {
  const n = neuralSheet(t)
  const l = lensSheet(t)
  const mid = (BACK + RIM) >> 1
  return { stalk: cut(n, 0, STALK), outer: cut(n, STALK, mid), inner: cut(n, mid, N), lens: l.sheet, fibres: fibres(t, l.cx, l.ri), skin: skin(t, l) }
}
