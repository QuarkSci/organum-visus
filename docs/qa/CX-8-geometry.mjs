// Offline geometry checks using the real scene, shared clip plane, store and stencil builder.
import assert from 'node:assert/strict'
import path from 'node:path'
import { createJiti } from 'jiti'
import * as T from 'three'

const load = createJiti(import.meta.url, { alias: { '@': path.resolve('src') } })
const scene = load('../../src/scenes/S1-cornea/index.ts').default
const { useOV } = load('../../src/store/useOV.ts')
const { Caps } = load('../../src/engine/caps.ts')
const root = new T.Group(), camera = new T.PerspectiveCamera(40, 1.6, 0.1, 15000)
const plane = new T.Plane(), listeners = []
camera.position.set(...scene.frame.position)
const start = camera.position.clone()
scene.build({ THREE: T, root, camera, clipPlanes: [plane],
  material: (sid, opts) => new T.MeshPhysicalMaterial({ ...opts, side: T.DoubleSide }),
  cells: () => false, onCells: fn => { listeners.push(fn); return () => {} },
})
const group = sid => root.children.find(g => g.userData.sid === sid)
const overview = root.children.at(-1)
const sources = []
root.traverse(o => {
  if (o.isMesh && !o.userData.helper && !o.userData.noCap) sources.push({ object: o, sid: o.userData.sid })
})
const caps = new Caps(plane, [plane])
caps.build(sources, 4000, () => new T.Color())
caps.setVisible(true)
root.updateMatrixWorld(true)

function cells(on) {
  root.traverse(o => { if (o.userData.cellLayer) o.visible = on })
  listeners.forEach(fn => fn(on))
}
// Same mapping as Engine.afterBuild/applyClip: the slider spans everything except the altView group.
assert.ok(overview.userData.altView)
const section = new T.Box3()
for (const o of root.children) if (!o.userData.altView) section.expandByObject(o)
const sectionCut = (axis, pos) => (section.min[axis] + section.max[axis]) / 2 + 0.51 * pos * (section.max[axis] - section.min[axis])
function cut(axis, pos, flip = false) {
  useOV.getState().setClip({ on: true, axis, pos, flip })
  plane.normal.set(+(axis === 'x'), +(axis === 'y'), +(axis === 'z')).multiplyScalar(flip ? 1 : -1)
  plane.constant = (flip ? -1 : 1) * sectionCut(axis, pos)
  scene.update(1/60, 0)
  caps.sync()
  return flip ? -plane.constant : plane.constant
}
function triangleCount() {
  let total = 0
  for (const tree of [root, caps.group]) tree.traverse(o => {
    if (o.isMesh) total += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 *
      (o.isInstancedMesh ? o.count : 1)
  })
  return total
}
const baseTotal = triangleCount()
let profileLimit = 0
for (const { object } of sources) if (object.userData.nucleus) {
  // A plane intersects a convex edge at most once; n vertices need n-2 triangles.
  const edges = new T.EdgesGeometry(object.geometry)
  profileLimit += object.count * (edges.attributes.position.count / 2 - 2)
  edges.dispose()
}
assert.ok(baseTotal + profileLimit <= 300000)
let peak = 0
function checkTravel() {
  const box = new T.Box3()
  root.traverseVisible(o => {
    if (!o.isMesh || o.userData.ovInternal || o.userData.helper) return
    const source = o.isInstancedMesh ? o : o.geometry
    source.computeBoundingBox()
    box.union(source.boundingBox.clone().applyMatrix4(o.matrixWorld))
  })
  for (const axis of ['x', 'y', 'z']) for (const flip of [false, true]) {
    const mid = (box.min[axis] + box.max[axis]) / 2
    for (const pos of [-1, -0.5, 0, 0.65, 1]) {
      const expected = !overview.visible ? sectionCut(axis, pos) : mid + 1.02 * pos * (pos < 0 ? mid - box.min[axis] : box.max[axis] - mid)
      assert.ok(Math.abs(cut(axis, pos, flip) - expected) < 1e-5, axis + ' ' + pos)
      peak = Math.max(peak, triangleCount())
    }
  }
}

const wall = new T.Box3().setFromObject(group('schlemm').children[0])
for (const mesh of group('trabecular-meshwork').children) {
  assert.ok(new T.Box3().setFromObject(mesh).max.x <= wall.min.x - 0.119)
}
for (const on of [false, true]) {
  cells(on)
  checkTravel()
}
for (const anim of scene.animations) {
  anim.play()
  assert.ok(overview.visible && overview.scale.equals(new T.Vector3(1,1,1)) && camera.position.z > start.z)
  checkTravel()
  for (let i = 0; i < Math.ceil(anim.duration * 60); i++) scene.update(1/60, i/60)
  anim.stop()
  assert.ok(!overview.visible && camera.position.equals(start))
  checkTravel()
}
const epi = group('cornea-epi').children
for (const pos of [0,0.65]) {
  const z = cut('z', pos)
  assert.ok(z >= -4 && z <= 19)
  cells(false)
  cells(true)
  scene.update(0,0)
  for (const sid of ['cornea-epi','cornea-stroma','cornea-endo']) {
    const plug = group(sid).children[1]
    assert.ok(plug.visible && !plug.layers.isEnabled(0))
    assert.equal(plug.children.filter(c => c.visible && c.layers.isEnabled(1)).length, 2)
  }
  const basal = group('cornea-epi-basal').children.find(m => m.userData.nucleus)
  const profile = basal.children.find(c => c.userData.helper)
  assert.ok(profile.visible && profile.layers.isEnabled(1) && profile.geometry.attributes.position.count > 0)
}

const rows = sources.map(s => s.object).filter(m => m.userData.sid.startsWith('cornea-epi-') && !m.isInstancedMesh)
assert.equal(rows.length, 5)
const basalCount = group('cornea-epi-basal').children.find(m => m.userData.nucleus).count
const widthUm = Math.sqrt(14 * 23 / basalCount) * 10
assert.ok(widthUm >= 10 && widthUm <= 12)
function heights(meshes, x, z) {
  const ray = new T.Raycaster(new T.Vector3(x, 50, z), new T.Vector3(0,-1,0))
  ray.layers.enableAll()
  return ray.intersectObjects(meshes, false).map(h => h.point.y)
}
for (let x = 20.1; x < 34; x += 0.5) for (let z = -3.87; z < 19; z += 0.5) {
  const spans = rows.map(row => heights([row], x, z))
  for (const span of spans) assert.ok(span.length >= 2)
  for (let i = 1; i < 5; i++) assert.ok(Math.min(...spans[i]) <= Math.max(...spans[i-1]))
}
// Include the front and back bevels and the right edge. Ignore stencil children.
const limb = group('limbus').children
for (const x of [25.01, 31, 34, 48, 62, 77, 83.95]) {
  for (const z of [-18.99,-15,-4,0,6,12.6,18.99]) {
    const bottom = heights(epi,x,z), top = heights(limb,x,z)
    assert.ok(bottom.length && top.length && Math.max(...top) >= Math.min(...bottom), 'limbal seam '+[x,z])
  }
}
assert.ok(peak <= 300000)
console.log({ maxTrianglesBound: baseTotal + profileLimit, sampledPeakTriangles: peak, basalCount, basalAreaEquivalentWidthUm: widthUm })
scene.dispose()
caps.dispose()
