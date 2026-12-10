import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BufferGeometry, Group } from 'three'
import type { SceneCtx } from '@/contract'

type Profile = [radius: number, y: number][]
const lensRadius = 47
const anchorRadius = 60
const strandCount = 54
const strandSegments = 6

function faceDepth(r: number, rim: number, depth: number, exponent: number) {
  return depth * Math.max(0, 1 - (r / rim) ** 2) ** exponent
}

function profile(rim: number, anterior: number, posterior: number): Profile {
  const face = (depth: number, exponent: number): Profile => Array.from({ length: 25 }, (_, i) => {
    const r = rim * Math.sin((i / 24) * Math.PI / 2)
    return [r, faceDepth(r, rim, depth, exponent)]
  })
  const back = face(-posterior, 0.77)
  const front = face(anterior, 0.70)
  return [...back, ...front.slice(0, -1).reverse()]
}

function draw(ctx: SceneCtx, group: Group, sid: string, geometry: BufferGeometry, opacity = 1) {
  const mesh = new ctx.THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  mesh.userData.sid = sid
  group.add(mesh)
  return mesh
}

function halfVolume(ctx: SceneCtx, group: Group, sid: string, meridian: Profile, opacity = 1) {
  const { THREE } = ctx
  const closed = meridian[0][0] || meridian.at(-1)![0] ? [...meridian, meridian[0]] : meridian
  const wall = new THREE.LatheGeometry(closed.map(([r, y]) => new THREE.Vector2(r, y)), 28, Math.PI / 2, Math.PI)
  const caps = [-1, 1].map(sign => {
    const points = meridian.map(([r, y]) => new THREE.Vector2(sign * r, y))
    return new THREE.ShapeGeometry(new THREE.Shape(points))
  })
  const joined = mergeGeometries([wall, ...caps])
  wall.dispose()
  caps.forEach(cap => cap.dispose())
  return draw(ctx, group, sid, joined, opacity)
}

function outline(ctx: SceneCtx, group: Group, sid: string, meridian: Profile, thickness: number) {
  const { THREE } = ctx
  const geometry = new THREE.CylinderGeometry(thickness, thickness, 1, 5)
  const across: Profile = [...meridian, ...meridian.slice(1, -1).reverse().map(([r, y]): [number, number] => [-r, y])]
  const parts = new THREE.InstancedMesh(geometry, ctx.material(sid), across.length)
  parts.userData.sid = sid
  parts.userData.noCap = true
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const direction = new THREE.Vector3()
  const transform = new THREE.Object3D()
  for (let i = 0; i < across.length; i++) {
    a.set(...across[i], 0.08)
    b.set(...across[(i + 1) % across.length], 0.08)
    direction.subVectors(b, a)
    transform.position.copy(a).lerp(b, 0.5)
    transform.scale.set(1, direction.length(), 1)
    transform.quaternion.setFromUnitVectors(up, direction.normalize())
    transform.updateMatrix()
    parts.setMatrixAt(i, transform.matrix)
  }
  parts.instanceMatrix.needsUpdate = true
  group.add(parts)
}

function epithelialCells(ctx: SceneCtx, group: Group) {
  const { THREE } = ctx
  const anterior: Profile = Array.from({ length: 35 }, (_, i) => {
    const r = lensRadius * 0.985 * (1 - i / 34)
    return [r, faceDepth(r, lensRadius, 16, 0.7) - 0.15]
  })
  const outer = anterior.map(([r, y]): [number, number] => [r, y + 0.12])
  halfVolume(ctx, group, 'lens-epi', [...anterior, ...outer.reverse()])

  // A subset of cuboidal profiles and elongating equatorial nuclei is visible at the meridian.
  const epithelium = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ctx.material('lens-epi'), 88)
  const bow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.60), ctx.material('lens-bow'), 98)
  epithelium.userData.sid = 'lens-epi'
  bow.userData.sid = 'lens-bow'
  const transform = new THREE.Object3D()
  for (let i = 0; i < epithelium.count; i++) {
    const x = -45.75 + 91.5 * i / (epithelium.count - 1)
    const r = Math.abs(x)
    const y = faceDepth(r, lensRadius, 16, 0.70) - 0.48
    transform.position.set(x, y, 0.12)
    transform.scale.set(0.82, 0.42 + 0.35 * (r / lensRadius) ** 5, 0.42)
    transform.rotation.z = -0.7 * (x / lensRadius) ** 3
    transform.updateMatrix()
    epithelium.setMatrixAt(i, transform.matrix)
  }
  for (let i = 0; i < bow.count; i++) {
    const side = i < bow.count / 2 ? -1 : 1
    const row = i % 2
    const t = (i % (bow.count / 2)) / (bow.count / 2 - 1)
    const x = side * (45.6 - 15.7 * t)
    const y = 3.6 - 9.9 * t - 2.15 * Math.sin(Math.PI * t) - 0.8 * row
    transform.position.set(x, y, 0.30)
    transform.scale.set(0.41 + 0.12 * row, 0.80 + 0.13 * row, 0.54)
    transform.rotation.z = side * (0.31 + 0.42 * t)
    transform.updateMatrix()
    bow.setMatrixAt(i, transform.matrix)
  }
  epithelium.instanceMatrix.needsUpdate = true
  bow.instanceMatrix.needsUpdate = true
  group.add(epithelium, bow)
}

function fiberSection(ctx: SceneCtx) {
  const { THREE, root } = ctx
  const geometry = new THREE.CylinderGeometry(1, 0.97, 1.1, 6)
  geometry.rotateX(Math.PI / 2)
  const columns = 12
  const rows = 19
  const hexagons = new THREE.InstancedMesh(geometry, ctx.material('lens-fibers'), rows * columns)
  hexagons.userData.sid = 'lens-fibers'
  hexagons.position.set(29, -38, 0)
  const transform = new THREE.Object3D()
  transform.scale.set(1.16, 0.26, 2.2)
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      transform.position.set(column * 2.04 + (row % 2) * 1.02, row * 0.39, 0.35)
      transform.updateMatrix()
      hexagons.setMatrixAt(row * columns + column, transform.matrix)
    }
  }
  hexagons.instanceMatrix.needsUpdate = true
  root.add(hexagons)
}

function ciliaryRing(ctx: SceneCtx, group: Group) {
  const { THREE } = ctx
  halfVolume(ctx, group, 'corpus-ciliare', [[64, -6], [68, -6.3], [71, -4], [71, 1], [68, 5], [64, 4.4], [62, 1]])
  halfVolume(ctx, group, 'm-ciliaris', [[66, 3.8], [68, 4.2], [69.5, 3], [70, 1.2], [69.3, 0], [68, 1.1]])
  const folds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), ctx.material('processus-ciliares'), 35)
  folds.userData.sid = 'processus-ciliares'
  const transform = new THREE.Object3D()
  for (let i = 0; i < folds.count; i++) {
    const angle = (i + 0.25) * Math.PI / (folds.count - 0.5)
    transform.position.set(63 * Math.cos(angle), 1.0 + 1.2 * (i % 2), -63 * Math.sin(angle))
    transform.scale.set(4.3, 2.15, 1.6)
    transform.rotation.y = angle
    transform.updateMatrix()
    folds.setMatrixAt(i, transform.matrix)
  }
  folds.instanceMatrix.needsUpdate = true
  group.add(folds)
}

export function buildLens(ctx: SceneCtx) {
  const { THREE, root } = ctx
  const core = new THREE.Group()
  const ciliary = new THREE.Group()
  root.add(core, ciliary)
  const body = profile(lensRadius, 16, 24)
  const nucleus = profile(26.7, 8.9, 13.8)
  const surface = profile(lensRadius - 0.15, 15.85, 23.96)
  const shell = profile(lensRadius - 0.45, 15.62, 23.72)

  halfVolume(ctx, core, 'lens-capsule', [...body, ...surface.slice().reverse()], 0.87)
  halfVolume(ctx, core, 'lens', [...surface, ...shell.slice().reverse()])
  halfVolume(ctx, core, 'lens-fibers', [...shell, ...nucleus.slice().reverse()])
  halfVolume(ctx, core, 'lens-nucleus', nucleus)
  outline(ctx, core, 'lens-capsule', body, 0.19)
  outline(ctx, core, 'lens-nucleus', nucleus, 0.15)
  for (const fraction of [0.70, 0.79, 0.88, 0.95]) {
    outline(ctx, core, 'lens-fibers', profile(lensRadius * fraction, 16 * fraction, 24 * fraction), 0.08)
  }
  epithelialCells(ctx, core)
  fiberSection(ctx)
  ciliaryRing(ctx, ciliary)

  const fibers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.082, 0.082, 1, 6),
    ctx.material('zonula'), strandCount * strandSegments)
  fibers.userData.sid = 'zonula'
  fibers.userData.noCap = true
  root.add(fibers)

  const up = new THREE.Vector3(0, 1, 0)
  const transform = new THREE.Object3D()
  const start = new THREE.Vector3()
  const end = new THREE.Vector3()
  const direction = new THREE.Vector3()
  function point(p: typeof start, t: number, angle: number, attachment: number, amount: number) {
    const nearAttachment = (lensRadius - 2.2 * amount) - Math.abs(attachment) * 0.25
    const fromAnchor = anchorRadius - 5.1 * amount
    const r = nearAttachment + (fromAnchor - nearAttachment) * t
    const slack = 2.45 * amount * Math.sin(Math.PI * t)
    p.set(r * Math.cos(angle), (1 - t) * (attachment + 1.42 * amount) + t * (1.0 + 0.6 * amount) - slack,
      -r * Math.sin(angle))
  }
  const setAccommodation = (amount: number) => {
    const equatorialScale = (lensRadius - 2.2 * amount) / lensRadius
    core.scale.set(equatorialScale, 1 + 0.115 * amount, equatorialScale)
    core.position.y = 1.42 * amount
    const ringScale = 1 - 5.1 * amount / anchorRadius
    ciliary.scale.set(ringScale, 1 + 0.13 * amount, ringScale)
    ciliary.position.y = 0.6 * amount
    for (let fiber = 0; fiber < strandCount; fiber++) {
      const angle = Math.PI * (fiber + 0.3) / strandCount
      const attachment = (fiber % 3 - 1) * 1.8
      point(start, 0, angle, attachment, amount)
      for (let span = 0; span < strandSegments; span++) {
        point(end, (span + 1) / strandSegments, angle, attachment, amount)
        direction.subVectors(end, start)
        transform.position.copy(start).lerp(end, 0.5)
        transform.scale.set(1, direction.length() + 0.035, 1)
        transform.quaternion.setFromUnitVectors(up, direction.normalize())
        transform.updateMatrix()
        fibers.setMatrixAt(fiber * strandSegments + span, transform.matrix)
        start.copy(end)
      }
    }
    fibers.instanceMatrix.needsUpdate = true
    fibers.computeBoundingSphere()
  }
  setAccommodation(0)
  return setAccommodation
}
