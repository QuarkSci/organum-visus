import type { BufferGeometry, InstancedMesh } from 'three'
import type { SceneCtx } from '@/contract'
import type { P, Ribbon } from './shape'

const TURN = 20 // steps of the half turn; every part stays below the engine's 4000-triangle BVH limit

/** Closed solid: a ribbon swept half a turn around the x axis, with both ends of the turn closed flat at z = 0. */
export function sweptGeometry(ctx: SceneCtx, points: number): { geometry: BufferGeometry; update(r: Ribbon): void } {
  const { THREE } = ctx
  const loop = points * 2
  const body = loop * (TURN + 1)
  const position = new THREE.BufferAttribute(new Float32Array((body + loop * 2) * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const uv = new Float32Array((body + loop * 2) * 2)
  const index: number[] = []
  for (let s = 0; s < TURN; s++)
    for (let i = 0; i < loop; i++) {
      const a = s * loop + i
      const b = s * loop + ((i + 1) % loop)
      index.push(a, b, a + loop, b, b + loop, a + loop)
    }
  for (let side = 0; side < 2; side++) {
    const o = body + side * loop
    for (let i = 0; i < points - 1; i++) {
      const [a, b, c, d] = [o + i, o + i + 1, o + loop - 1 - i, o + loop - 2 - i]
      if (side === 0) index.push(a, c, b, b, c, d)
      else index.push(a, b, c, b, d, c)
    }
  }
  for (let v = 0; v < uv.length / 2; v++) {
    const i = v % loop
    uv[v * 2] = (i < points ? i : loop - 1 - i) / 14
    uv[v * 2 + 1] = v < body ? Math.floor(v / loop) / 6 : i < points ? 0 : 0.35
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', position)
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setIndex(index)

  function update({ a, b }: Ribbon) {
    const at = (i: number): P => (i < points ? a[i] : b[loop - 1 - i])
    for (let i = 0; i < loop; i++) {
      const [x, r] = at(i)
      for (let s = 0; s <= TURN; s++) {
        const f = (Math.PI * s) / TURN
        position.setXYZ(s * loop + i, x, r * Math.cos(f), s === 0 || s === TURN ? 0 : -r * Math.sin(f))
      }
      position.setXYZ(body + i, x, r, 0)
      position.setXYZ(body + loop + i, x, -r, 0)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
  return { geometry, update }
}

/** Cell nuclei on the cut face of a sheet: they travel with the tissue as it folds. */
export function nucleiOf(ctx: SceneCtx, mesh: InstancedMesh, ribbon: Ribbon, from: number, count: number, seed: number) {
  const { THREE } = ctx
  const { a, b } = ribbon
  const last = a.length - 1
  const len = [0]
  for (let i = 1; i <= last; i++) len.push(len[i - 1] + Math.hypot(a[i][0] + b[i][0] - a[i - 1][0] - b[i - 1][0], a[i][1] + b[i][1] - a[i - 1][1] - b[i - 1][1]) / 2)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const z = new THREE.Vector3(0, 0, 1)
  for (let n = 0; n < count; n++) {
    const pair = n >> 1
    const target = ((pair + 0.5) / (count / 2)) * len[last]
    let i = 1
    while (i < last && len[i] < target) i++
    const k = (target - len[i - 1]) / (len[i] - len[i - 1] || 1)
    const mix = (p: P[], c: 0 | 1) => p[i - 1][c] + (p[i][c] - p[i - 1][c]) * k
    const [ax, ar, bx, br] = [mix(a, 0), mix(a, 1), mix(b, 0), mix(b, 1)]
    const thick = Math.hypot(bx - ax, br - ar)
    const depth = 0.5 + 0.22 * Math.sin((pair + seed) * 2.4) // pseudostratified: nuclei at different heights
    const sign = n & 1 ? -1 : 1
    const size = Math.min(1, thick / 3.4)
    q.setFromAxisAngle(z, Math.atan2(sign * (br - ar), bx - ax))
    m.compose(new THREE.Vector3(ax + (bx - ax) * depth, sign * (ar + (br - ar) * depth), 0), q, new THREE.Vector3(1.05 * size, 0.62 * size, 0.5 * size))
    mesh.setMatrixAt(from + n, m)
  }
}
