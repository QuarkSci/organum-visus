// Offline geometry and stencil QA. Run from repository root.
import assert from 'node:assert/strict'
import path from 'node:path'
import { createJiti } from 'jiti'
import * as T from 'three'
import fs from 'node:fs'

const load = createJiti(import.meta.url, { alias: { '@': path.resolve('src') } })
const scene = load('../../src/scenes/S1-uvea/index.ts').default
const { irisPoint, sampled } = load('../../src/scenes/S1-uvea/iris.ts')
const { wallPoint, bodyDepth, ORA, crestAngles, fold } = load('../../src/scenes/S1-uvea/sections.ts')
const { HALF_ANGLE, cellZ } = load('../../src/scenes/S1-uvea/sector.ts')
const { useOV } = load('../../src/store/useOV.ts')
const { Caps } = load('../../src/engine/caps.ts')
const ids = new Set(JSON.parse(fs.readFileSync('content/registry.json')).structures.map((s) => s.id))
const root = new T.Group(),
  camera = new T.PerspectiveCamera(40, 1.6, 0.1, 10000)
const plane = new T.Plane(new T.Vector3(0, 0, -1), 0)
camera.position.set(...scene.frame.position)
scene.build({
  THREE: T,
  root,
  camera,
  clipPlanes: [plane],
  material: (sid, opts) => {
    assert.ok(ids.has(sid))
    const m = new T.MeshPhysicalMaterial(opts)
    m.userData.materialSid = sid
    return m
  },
  cells: () => false,
  onCells: () => () => {},
  mode: () => 'he',
})
root.updateMatrixWorld(true)
const meshes = root.children.filter((o) => o.isMesh)
const triangles = (o) => ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1)
let base = 0,
  worst = 0
const counts = {}
for (const m of meshes) {
  assert.ok(ids.has(m.userData.sid), m.userData.sid)
  const tri = triangles(m)
  base += tri
  worst += tri * (m.userData.noCap ? 1 : 3)
  counts[m.userData.sid] = (counts[m.userData.sid] ?? 0) + tri
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  // Weld duplicate seam vertices before counting undirected edges. Each closed oriented volume has
  // opposite directed edge pairs; coincident tube/solid parts are checked by their own geometry.
  const p = m.geometry.attributes.position,
    idx = m.geometry.index
  const vertex = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e5)).join(',')
  const edges = new Map(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  let vol = 0
  for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
    const ii = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k))
    a.fromBufferAttribute(p, ii[0])
    b.fromBufferAttribute(p, ii[1])
    c.fromBufferAttribute(p, ii[2])
    vol += a.dot(b.cross(c)) / 6
    const keys = ii.map(vertex)
    if (new Set(keys).size < 3) continue
    for (let k = 0; k < 3; k++) {
      const x = keys[k],
        y = keys[(k + 1) % 3],
        id = x < y ? x + '|' + y : y + '|' + x
      const e = edges.get(id) ?? [0, 0]
      e[0]++
      e[1] += x < y ? 1 : -1
      edges.set(id, e)
    }
  }
  assert.ok(vol > 0, m.userData.sid + ' outward volume ' + vol)
  const bad = [...edges.values()].filter(([count, dir]) => count !== 2 || dir !== 0)
  assert.equal(bad.length, 0, m.userData.sid + ' nonmanifold/unoriented edges')
}
console.log('triangles', base, 'conservative stencil bound', worst, 'by sid', counts)
assert.ok(base <= 150000, 'base triangle budget: ' + base)
// Instanced stencil copies are culled by the engine; actual visible triangles tested below.
for (const a of [-HALF_ANGLE, 0, HALF_ANGLE])
  for (const f of [0, 0.02, 0.16, 0.54, 0.765, 0.79, 0.93, 0.95, 1]) {
    const r = new T.Vector3(...irisPoint(1, a, f)),
      c = new T.Vector3(...wallPoint(0, a, 46 * f))
    assert.ok(r.distanceTo(c) < 1e-5, 'root gap')
  }
assert.equal(bodyDepth(ORA, 0), 13)
assert.equal(crestAngles.length, 5)
for (const a of crestAngles) assert.ok(Math.abs(fold(100, a) - 80) < 1e-8)
const sources = meshes.filter((m) => !m.userData.noCap).map((object) => ({ object, sid: object.userData.sid, stain: object.userData.stain }))
const caps = new Caps(plane, [plane])
caps.build(sources, 5000, () => new T.Color())
caps.setVisible(true)
const box = new T.Box3()
const getBox = () => {
  box.makeEmpty()
  for (const m of meshes) {
    const src = m.isInstancedMesh ? m : m.geometry
    src.computeBoundingBox()
    box.union(src.boundingBox.clone().applyMatrix4(m.matrixWorld))
  }
  return box
}
const initial = getBox().clone()
// Probe exact interior points of the default meridional section, with the engine's own stencil picker.
meshes.forEach((m) => {
  if (m.userData.cellLayer) m.visible = false
})
root.updateMatrixWorld(true)
caps.sync()
root.updateMatrixWorld(true)
const ray = new T.Raycaster()
let picked = 0
function pick(p, sid) {
  const result = caps.sectionAt(new T.Vector3(...p), new T.Vector3(0, 0, -1), ray)
  assert.equal(result, sid, 'section picking at ' + p.join(','))
  picked++
}
for (const t of [80 / 420 + (1 - 80 / 420) * 0.3, 80 / 420 + (1 - 80 / 420) * 0.7]) {
  for (const [f, sid] of [
    [0.01, 'iris-ant-epi'],
    [0.09, 'iris-ext-limit'],
    [0.22, 'iris-vasc'],
    [0.85, 'iris-int-limit'],
    [0.94, 'm-dilatator-pupillae'],
    [0.976, 'iris-pig-epi'],
  ])
    pick(sampled(t, 0, f), sid)
}
pick(irisPoint((80 / 420) * 0.5, 0, 0.64), 'm-sphincter-pupillae')
const s = 80,
  d = bodyDepth(s, 0)
const dm = 3 + (d - 6) * 0.34,
  dr = 3 + (d - 6) * 0.6,
  dc = 3 + (d - 6) * 0.8
for (const [h, sid] of [
  [1, 'ciliary-supra'],
  [(3 + dm) / 2, 'm-ciliaris-merid'],
  [(dm + dr) / 2, 'm-ciliaris-radial'],
  [(dr + dc) / 2, 'm-ciliaris-circ'],
  [(dc + d - 3.05) / 2, 'ciliary-stroma'],
  [d - 2.4 + fold(s, 0) * 0.3, 'processus-ciliares'],
  [d - 2.4 + fold(s, 0) - 0.15, 'ciliary-basal'],
  [d - 2.4 + fold(s, 0) + 0.6, 'ciliary-pig-epi'],
  [d - 2.4 + fold(s, 0) + 1.8, 'ciliary-npe'],
])
  pick(wallPoint(s, 0, h), sid)
pick(wallPoint(ORA + 10, 0, 6), 'choroidea')
pick(wallPoint(ORA + 5, 0, 14.8), 'ora-serrata')
pick(wallPoint(400, 0, -15), 'sclera')
pick(wallPoint(-60, 0, -15), 'limbus')
console.log('section picking', picked)
// Actual triangle/instance bounds, not the loose bounding sphere of an entire batch.
function crosses(g, matrix, z) {
  const p = g.attributes.position,
    v = new T.Vector3()
  let min = Infinity,
    max = -Infinity
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(matrix)
    min = Math.min(min, v.z)
    max = Math.max(max, v.z)
  }
  return min < z && max > z
}
for (const sid of ['iris-vasc', 'process-capillary'])
  for (const blood of [false, true]) {
    const vessels = meshes.filter((m) => m.userData.vessel && m.userData.sid === sid && (m.userData.stain === 'retinal-vessels') === blood)
    assert.ok(vessels.length > 0)
    const count = vessels.reduce((sum, m) => {
      const g = m.geometry,
        p = g.attributes.position,
        idx = g.index
      let n = 0
      for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
        const zs = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld).z)
        if (Math.min(...zs) < 0 && Math.max(...zs) > 0) n++
      }
      return sum + n
    }, 0)
    assert.ok(count > 0, sid + (blood ? ' lumen' : ' wall') + ' must cross Z=0')
    console.log(sid, blood ? 'lumen' : 'wall', 'crossing triangles', count)
  }
for (const sid of ['iris-ant-epi', 'melanocyte-iris', 'iris-pig-epi', 'm-sphincter-pupillae', 'm-dilatator-pupillae', 'm-ciliaris', 'ciliary-pig-epi', 'ciliary-npe']) {
  const batches = meshes.filter((m) => m.userData.sid === sid && m.userData.cellLayer)
  for (const pos of ['m-sphincter-pupillae', 'm-dilatator-pupillae'].includes(sid) ? [-0.1, -0.05, 0, 0.05, 0.1] : cellZ.map((_, i) => -0.1 + (i * 0.2) / (cellZ.length - 1))) {
    const z = (initial.min.z + initial.max.z) / 2 + (1.02 * pos * (initial.max.z - initial.min.z)) / 2
    const count = [0, 0]
    for (const m of batches)
      for (let i = 0; i < m.count; i++) {
        const matrix = new T.Matrix4()
        m.getMatrixAt(i, matrix)
        matrix.premultiply(m.matrixWorld)
        if (crosses(m.geometry, matrix, z)) count[+!!m.userData.nucleus]++
      }
    const min = sid === 'melanocyte-iris' ? 15 : sid === 'm-ciliaris' ? 25 : ['iris-ant-epi', 'iris-pig-epi', 'ciliary-pig-epi', 'ciliary-npe'].includes(sid) ? 25 : 1
    assert.ok(
      count.every((n) => n >= min),
      sid + ' cut ' + pos + ' at ' + z + ' body/nucleus ' + count + ' minimum ' + min,
    )
    console.log(sid, pos, 'body/nucleus', count.join('/'))
  }
}
// Every transverse capillary is its own closed lumen. Count distinct actual
// intersections, not all triangles of a single longitudinal vessel.
const zAt = (pos) => (initial.min.z + initial.max.z) / 2 + (1.02 * pos * (initial.max.z - initial.min.z)) / 2
const identity = new T.Matrix4()
for (const pos of Array.from({ length: 21 }, (_, i) => -0.1 + i * 0.01)) {
  const lumens = meshes.filter((m) => m.userData.sid === 'process-capillary' && m.userData.stain === 'retinal-vessels' && crosses(m.geometry, m.matrixWorld, zAt(pos)))
  assert.ok(lumens.length >= 8, 'capillary lumen profiles at ' + pos + ': ' + lumens.length)
}
for (const sid of ['m-ciliaris-merid', 'm-ciliaris-radial', 'm-ciliaris-circ']) {
  const bundle = meshes.find((m) => m.userData.sid === sid && m.userData.bundle)
  assert.ok(crosses(bundle.geometry, identity, zAt(0.3)), sid + ' bundle outside central window')
  const matrix = meshes.filter((m) => m.userData.sid === sid && m.userData.muscleMatrix)
  assert.ok(
    matrix.some((m) => m.material.userData.materialSid === sid && crosses(m.geometry, identity, zAt(0.3))),
    sid + ' outer muscle material',
  )
  const pp = bundle.geometry.attributes.position
  assert.ok(
    Array.from({ length: pp.count }, (_, i) => Math.atan2(pp.getZ(i), pp.getX(i) + 600)).some((a) => a >= HALF_ANGLE - 1e-5),
    sid + ' exposed front bundles',
  )
  assert.ok(
    matrix.some(
      (m) =>
        m.material.userData.materialSid === sid &&
        Array.from({ length: m.geometry.attributes.position.count }, (_, i) =>
          Math.atan2(m.geometry.attributes.position.getZ(i), m.geometry.attributes.position.getX(i) + 600),
        ).some((a) => a >= HALF_ANGLE - 1e-5),
    ),
    sid + ' front face muscle material',
  )
}
console.log('21 capillary sections: >=8 lumens; all 3 muscle zones reach front and Z=.3')
// Test each muscle nucleus against the closed bundle set, using actual triangle
// ray intersections (odd parity); also ensure its extremities remain inside.
let nuclei = 0
for (const sid of ['m-ciliaris-merid', 'm-ciliaris-radial', 'm-ciliaris-circ']) {
  const bundle = meshes.find((m) => m.userData.bundle && m.userData.sid === sid)
  assert.ok(bundle)
  bundle.material.side = T.DoubleSide
  const rays = new T.Raycaster(),
    dir = new T.Vector3(0.712, 0.347, 0.61).normalize()
  function inside(p) {
    rays.set(p, dir)
    const hits = rays.intersectObject(bundle, false)
    const distances = hits.map((h) => h.distance).filter((v, i, all) => i === 0 || v - all[i - 1] > 1e-5)
    return distances.length % 2 === 1
  }
  const batches = meshes.filter((m) => m.userData.bundleSid === sid)
  assert.equal(batches.length, 2)
  for (const batch of batches) {
    const p = batch.geometry.attributes.position
    for (let i = 0; i < batch.count; i++) {
      const matrix = new T.Matrix4()
      batch.getMatrixAt(i, matrix)
      assert.ok(inside(new T.Vector3().setFromMatrixPosition(matrix)), sid + ' nucleus ' + i + ' center')
      for (let j = 0; j < p.count; j++) assert.ok(inside(new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(matrix)), sid + ' nucleus ' + i + ' vertex ' + j)
      if (batch.userData.nucleus) nuclei++
    }
  }
}
console.log('muscle nuclei fully inside bundles', nuclei)

// Check every epithelial body vertex against its own layer, not a loose bounding box.
let epithelialVertices = 0
for (const sid of ['iris-ant-epi', 'iris-pig-epi', 'ciliary-pig-epi', 'ciliary-npe']) {
  const layer = meshes.find((m) => m.userData.sid === sid && !m.userData.cellLayer)
  const batch = meshes.find((m) => m.userData.sid === sid && m.userData.cellBody)
  layer.material.side = T.DoubleSide
  const ray = new T.Raycaster(),
    dir = new T.Vector3(0.712, 0.347, 0.61).normalize()
  const p = batch.geometry.attributes.position
  for (let i = 0; i < batch.count; i++) {
    const matrix = new T.Matrix4()
    batch.getMatrixAt(i, matrix)
    for (let j = 0; j < p.count; j++) {
      ray.set(new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(matrix), dir)
      const hits = ray.intersectObject(layer, false)
      const ds = hits.map((h) => h.distance).filter((v, i, a) => i === 0 || v - a[i - 1] > 1e-5)
      assert.ok(ds.length % 2 === 1, sid + ' escaped layer cell ' + i + ' vertex ' + j)
      epithelialVertices++
    }
  }
}
console.log('epithelial vertices contained', epithelialVertices)

function cut(axis, pos, flip) {
  const bb = getBox()
  const mid = (bb.min[axis] + bb.max[axis]) / 2,
    half = (bb.max[axis] - bb.min[axis]) / 2
  const expected = mid + 1.02 * pos * half
  useOV.getState().setClip({ on: true, axis, pos, flip })
  plane.normal.set(+(axis === 'x'), +(axis === 'y'), +(axis === 'z')).multiplyScalar(flip ? 1 : -1)
  plane.constant = (flip ? -1 : 1) * expected
  scene.update(0, 0)
  caps.sync()
  assert.ok(Math.abs(plane.constant - (flip ? -1 : 1) * expected) < 1e-5)
  if (pos === -1) assert.ok(expected < bb.min[axis])
  if (pos === 1) assert.ok(expected > bb.max[axis])
}
let maxRendered = 0
for (const on of [false, true]) {
  meshes.forEach((m) => {
    if (m.userData.cellLayer) m.visible = on
  })
  for (const anim of scene.animations) {
    const start = camera.position.clone()
    const bracketStart = JSON.stringify(scene.layers)
    const first = meshes[0].geometry.attributes.position.array.slice()
    anim.play()
    scene.update(1.8, 1.8)
    assert.notDeepEqual(meshes[0].geometry.attributes.position.array, first)
    assert.notEqual(JSON.stringify(scene.layers), bracketStart, 'brackets follow animated iris')
    for (const axis of ['x', 'y', 'z'])
      for (const flip of [false, true])
        for (const pos of Array.from({ length: 41 }, (_, i) => (i - 20) / 20)) {
          cut(axis, pos, flip)
          root.updateMatrixWorld(true)
          let rendered = 0
          for (const tree of [root, caps.group])
            tree.traverseVisible((o) => {
              if (o.isMesh) rendered += triangles(o)
            })
          maxRendered = Math.max(maxRendered, rendered)
        }
    anim.stop()
    scene.update(0, 0)
    assert.deepEqual(meshes[0].geometry.attributes.position.array, first)
    assert.ok(camera.position.equals(start))
    assert.equal(JSON.stringify(scene.layers), bracketStart, 'brackets reset')
    assert.ok(getBox().min.distanceTo(initial.min) < 1e-5 && getBox().max.distanceTo(initial.max) < 1e-5)
  }
}
console.log('max visible', maxRendered)
assert.ok(maxRendered <= 300000)
scene.dispose()
console.log('OK: closed outward volumes, root continuity, 5 crests, both pupil resets, XYZ travel, max visible triangles', maxRendered)
