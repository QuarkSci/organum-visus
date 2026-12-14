// Closed tapered tube (end caps included) along a curve: vessels and axon bundles.
import type * as THREE_NS from 'three'

export function taperTube(
  THREE: typeof THREE_NS,
  pts: [number, number, number][],
  r0: number,
  r1: number,
  segs = 32,
  radial = 7,
) {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  )
  const frames = curve.computeFrenetFrames(segs, false)
  const pos: number[] = []
  const idx: number[] = []
  const P = new THREE.Vector3()
  for (let s = 0; s <= segs; s++) {
    const u = s / segs
    curve.getPointAt(u, P)
    const r = r0 + (r1 - r0) * u
    const N = frames.normals[s]
    const B = frames.binormals[s]
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * Math.PI * 2
      const c = Math.cos(a)
      const si = Math.sin(a)
      pos.push(P.x + r * (c * N.x + si * B.x), P.y + r * (c * N.y + si * B.y), P.z + r * (c * N.z + si * B.z))
    }
  }
  for (let s = 0; s < segs; s++)
    for (let k = 0; k < radial; k++) {
      const a = s * radial + k
      const b = s * radial + ((k + 1) % radial)
      const c = a + radial
      const d = b + radial
      idx.push(a, b, d, a, d, c)
    }
  // end caps (fans)
  const c0 = pos.length / 3
  curve.getPointAt(0, P)
  pos.push(P.x, P.y, P.z)
  const c1 = c0 + 1
  curve.getPointAt(1, P)
  pos.push(P.x, P.y, P.z)
  const last = segs * radial
  for (let k = 0; k < radial; k++) {
    const k2 = (k + 1) % radial
    idx.push(c0, k2, k)
    idx.push(c1, last + k, last + k2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Orientation check: the first ring's normal should point away from the curve.
  curve.getPointAt(0.5, P)
  const mid = Math.floor(segs / 2) * radial
  const v = new THREE.Vector3(pos[mid * 3], pos[mid * 3 + 1], pos[mid * 3 + 2]).sub(P)
  const n = g.getAttribute('normal')
  if (v.x * n.getX(mid) + v.y * n.getY(mid) + v.z * n.getZ(mid) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
    g.setIndex(idx)
    g.computeVertexNormals()
  }
  return g
}
