import type { BufferGeometry } from 'three'
import type { SceneCtx } from '@/contract'

export type Point = [x: number, y: number, z: number]
export type Outline = [x: number, y: number][]
export type Instance = { at: Point; scale: Point; angle?: number }

export function mesh(ctx: SceneCtx, sid: string, geometry: BufferGeometry, opacity = 1) {
  const part = new ctx.THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  part.userData.sid = sid
  ctx.root.add(part)
  return part
}

export function section(ctx: SceneCtx, sid: string, outline: Outline, rear: number, front: number) {
  const { THREE } = ctx
  const shape = new THREE.Shape()
  outline.forEach(([x, y], i) => {
    const [px, py] = outline[(i + outline.length - 1) % outline.length]
    const [nx, ny] = outline[(i + 1) % outline.length]
    const bx = x + (px - x) * 0.16
    const by = y + (py - y) * 0.16
    if (i === 0) shape.moveTo(bx, by)
    else shape.lineTo(bx, by)
    shape.quadraticCurveTo(x, y, x + (nx - x) * 0.16, y + (ny - y) * 0.16)
  })
  const part = mesh(ctx, sid, new THREE.ExtrudeGeometry(shape, {
    depth: front - rear, bevelEnabled: false, curveSegments: 5,
  }))
  part.position.z = rear
}

export function instances(ctx: SceneCtx, sid: string, geometry: BufferGeometry,
  positions: Instance[], opacity = 1) {
  const { THREE } = ctx
  const batch = new THREE.InstancedMesh(geometry, ctx.material(sid, { opacity }), positions.length)
  const pose = new THREE.Object3D()
  for (const [i, { at, scale, angle }] of positions.entries()) {
    pose.position.set(...at)
    pose.scale.set(...scale)
    pose.rotation.z = angle ?? 0
    pose.updateMatrix()
    batch.setMatrixAt(i, pose.matrix)
  }
  batch.instanceMatrix.needsUpdate = true
  batch.userData.sid = sid
  ctx.root.add(batch)
}

export function tube(ctx: SceneCtx, sid: string, path: Point[], radius: number, segments = 18) {
  const { THREE } = ctx
  const curve = new THREE.CatmullRomCurve3(path.map(point => new THREE.Vector3(...point)))
  const solid = mesh(ctx, sid, new THREE.TubeGeometry(curve, segments, radius, 8, false))
  // Open ends are visible in the schematic; they do not participate in solid section caps.
  solid.userData.noCap = true
  return solid
}
