import type { BufferGeometry } from 'three'
import type { SceneCtx } from '@/contract'

type Point = [x: number, y: number]

function mesh(ctx: SceneCtx, sid: string, geometry: BufferGeometry, opacity = 1) {
  const object = new ctx.THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  object.userData.sid = sid
  ctx.root.add(object)
  return object
}

function prism(ctx: SceneCtx, sid: string, outline: Point[], depth: number, front: number, opacity = 1) {
  const { THREE } = ctx
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
  const object = mesh(ctx, sid, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), opacity)
  object.position.z = front - depth
  return object
}

export function buildCiliaryBody(ctx: SceneCtx) {
  const { THREE, root } = ctx
  prism(ctx, 'corpus-ciliare',
    [[326, 104], [472, 118], [610, 137], [795, 168], [902, 176], [915, 124], [889, 103]],
    180, 90)

  // One section exposes long profiles, oblique profiles and circular bundles cut across.
  const anatomy = [
    { count: 27, start: 500, step: 13.8, y: 107, spread: 7, length: 76, yaw: 0, tilt: Math.PI / 2 },
    { count: 24, start: 596, step: 11.0, y: 122, spread: 11, length: 42, yaw: 0, tilt: 0.83 },
    { count: 27, start: 800, step: 3.65, y: 131, spread: 16, length: 32, yaw: Math.PI / 2, tilt: 0 },
  ]
  const muscle = new THREE.InstancedMesh(new THREE.CylinderGeometry(3.2, 2.9, 1, 8),
    ctx.material('m-ciliaris'), anatomy.reduce((n, group) => n + group.count, 0))
  muscle.userData.sid = 'm-ciliaris'
  const transform = new THREE.Object3D()
  let index = 0
  for (const { count, start, step, y, spread, length, yaw, tilt } of anatomy) {
    for (let i = 0; i < count; i++) {
      transform.position.set(start + i * step, y + (i % 3) * spread / 3, yaw ? 84 : 91 + (i % 2) * 3)
      transform.rotation.set(yaw, 0, tilt)
      transform.scale.set(1, length - (i % 3) * 5, 1)
      transform.updateMatrix()
      muscle.setMatrixAt(index++, transform.matrix)
    }
  }
  muscle.instanceMatrix.needsUpdate = true
  root.add(muscle)

  const crest: Point[] = Array.from({ length: 141 }, (_, i) => {
    const t = i / 140
    const x = 591 + 310 * t
    const y = 136 + 41 * t + (59 + 16 * t) * Math.sin(Math.PI * t * 5) ** 2
    return [x, y]
  })
  const band = (thickness: number, offset: number): Point[] => [
    ...crest.map(([x, y]): Point => [x, y + offset]),
    ...crest.slice().reverse().map(([x, y]): Point => [x, y + offset + thickness]),
  ]
  prism(ctx, 'processus-ciliares', [...crest, [900, 166], [787, 158], [594, 128]], 138, 86)
  prism(ctx, 'ciliary-epi', band(1.2, 0), 142, 89)
  prism(ctx, 'ciliary-epi', band(1.2, 1.2), 145, 90, 0.56)

  const zonule = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 0.8, 1, 6), ctx.material('zonula'), 56)
  zonule.userData.sid = 'zonula'
  zonule.userData.noCap = true
  const up = new THREE.Vector3(0, 1, 0)
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  const direction = new THREE.Vector3()
  for (let i = 0; i < zonule.count; i++) {
    const row = i % 7
    const depth = -56 + Math.floor(i / 7) * 20
    from.set(608 + row * 2, 161 + row * 5.2, depth)
    to.set(473 + row * 2, 228 + row * 3.15, depth * 0.85)
    direction.subVectors(to, from)
    transform.position.copy(from).lerp(to, 0.5)
    transform.scale.set(1, direction.length(), 1)
    transform.quaternion.setFromUnitVectors(up, direction.normalize())
    transform.updateMatrix()
    zonule.setMatrixAt(i, transform.matrix)
  }
  zonule.instanceMatrix.needsUpdate = true
  root.add(zonule)
}

export function buildChoroid(ctx: SceneCtx) {
  const { THREE } = ctx
  const left = 379
  const right = 915
  const scleralSide = -158
  const vascularTop = scleralSide - 3
  const vascularBottom = vascularTop - 24.2
  const retinaSide = vascularBottom - 1

  const layer = (sid: string, x: number, width: number, y: number, height: number, depth: number) => {
    const object = mesh(ctx, sid, new THREE.BoxGeometry(width, height, depth))
    object.position.set(x + width / 2, y - height / 2, 0)
  }
  const width = right - left
  const depth = 225
  layer('choroidea', left - 55, 51, scleralSide, 28.5, depth)
  layer('suprachoroid', left, width, scleralSide, 3, depth)
  layer('choriocapillaris', left, width, vascularBottom, 1, depth + 6)

  const outline = [
    [left, vascularTop], [left, vascularBottom], [right, vascularBottom], [right, vascularTop],
  ] as const
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
  function lumen(x: number, y: number, rx: number, ry: number, phase: number) {
    const hole = new THREE.Path()
    for (let i = 0; i <= 16; i++) {
      const angle = 2 * Math.PI * i / 16
      const r = 1 + 0.09 * Math.sin(3 * angle + phase)
      const xx = x + Math.cos(angle) * rx * r
      const yy = y + Math.sin(angle) * ry * r
      if (i === 0) hole.moveTo(xx, yy)
      else hole.lineTo(xx, yy)
    }
    shape.holes.push(hole)
  }
  // Haller's large vessels are adjacent to the sclera; Sattler's are nearer the capillary sheet.
  for (let i = 0; i < 9; i++) {
    lumen(left + 31 + i * 59, vascularTop - 8.4 + Math.sin(i) * 1.15, 18 + (i * 5) % 7, 5.1, i)
  }
  for (let i = 0; i < 17; i++) {
    lumen(left + 14 + i * 31, vascularBottom + 4.5 + Math.sin(i * 2) * 0.8, 9 + (i * 3) % 5, 2.4, i / 2)
  }
  const vessels = mesh(ctx, 'lamina-vasculosa', new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }))
  vessels.position.z = -depth / 2

  // The three sheets total 3 µm. A stepped edge exposes their surfaces under magnification.
  for (let sheet = 0; sheet < 3; sheet++) {
    layer('bruch', left, width, retinaSide - 0.1 * sheet, 0.1, depth + 10 + sheet * 7)
  }
}
