import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { createJiti } from 'jiti'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
const load = createJiti(import.meta.url, { alias: { '@': path.resolve('src') } })
const scene = load('../../src/scenes/S1-lens/index.ts').default
const { outer, capsuleThickness, strands, PIVOT } = load('../../src/scenes/S1-lens/model.ts')
const { Caps } = load('../../src/engine/caps.ts')
const { useOV } = load('../../src/store/useOV.ts')
const ids = new Set(JSON.parse(fs.readFileSync('content/registry.json')).structures.map((s) => s.id))
const root = new T.Group(),
  camera = new T.PerspectiveCamera(40, 1.6, 0.1, 1000)
const clip = new T.Plane(new T.Vector3(0, 0, -1), 0)
scene.build({
  THREE: T,
  root,
  camera,
  clipPlanes: [clip],
  material: (sid, opts) => {
    assert.ok(ids.has(sid))
    const material = new T.MeshPhysicalMaterial(opts)
    material.userData.sid = sid
    return material
  },
  cells: () => true,
  onCells: () => () => {},
  mode: () => 'he',
})
root.updateMatrixWorld(true)
const meshes = root.children.filter((o) => o.isMesh)
const triangles = (m) => ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1)
function validate(g, label) {
  const p = g.attributes.position,
    idx = g.index,
    edges = new Map(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const vertex = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e6)).join(',')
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
  assert.ok(vol > 0, label + ' signed volume ' + vol)
  const bad = [...edges].filter(([key, [n, d]]) => n !== 2 || d !== 0)
  if (bad.length) console.log(label, bad.slice(0, 30))
  assert.equal(bad.length, 0, label + ' nonmanifold edges')
}
for (const m of meshes) {
  assert.ok(ids.has(m.userData.sid))
  validate(m.geometry, m.userData.sid)
  if (m.isInstancedMesh) {
    const matrix = new T.Matrix4()
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      assert.ok(matrix.determinant() > 0, m.userData.sid + ' instance winding')
    }
  }
}
for (const id of ['lens-fibers', 'lens-epi']) {
  const model = load('../../src/cells/' + id + '.ts').default
  const r = new T.Group()
  model.build({ THREE: T, root: r, material: () => new T.MeshPhysicalMaterial(), lang: () => 'uz' })
  r.traverse((o) => {
    if (o.isMesh) validate(o.geometry, id + ' viewer ' + o.userData.part)
  })
}
console.log('closed outward meshes', meshes.length)
assert.ok(capsuleThickness(0, 0) > capsuleThickness(Math.PI, 0))
assert.equal(outer(0, 0)[1] - outer(Math.PI, 0)[1], 400)
assert.ok(outer(0, 0)[1] - PIVOT.y < PIVOT.y - outer(Math.PI, 0)[1])
assert.equal(outer(Math.PI / 2, 0)[0] + 600, 470)
const epi = meshes.find((m) => m.userData.sid === 'lens-epi' && !m.userData.cellLayer)
const box = new T.Box3().setFromObject(epi)
assert.ok(box.min.y >= PIVOT.y * 0.1 - 1e-5, 'posterior epithelium')
const caps = new Caps(clip, [clip])
caps.build(
  meshes.filter((m) => !m.userData.noCap).map((object) => ({ object, sid: object.userData.sid, stain: object.userData.stain })),
  500,
  () => new T.Color(),
)
caps.setVisible(true)
const ray = new T.Raycaster()
meshes.forEach((m) => {
  if (m.userData.cellLayer) m.visible = false
})
root.updateMatrixWorld(true)
caps.sync()
root.updateMatrixWorld(true)
function pick(p, sid) {
  assert.equal(caps.sectionAt(new T.Vector3(...p), new T.Vector3(0, 0, -1), ray), sid, p.join(','))
}
pick([-45, -22.5, 0], 'lens-nucleus')
pick([-20, -22.5, 0], 'lens-fibers')
// Midpoint of paired shell interfaces in the real meridional tessellation.
for (const sid of ['lens-capsule', 'lens-epi', 'lens-bow']) {
  const m = meshes.find((o) => o.userData.sid === sid && !o.userData.cellLayer),
    p = m.geometry.attributes.position
  const n = p.count / 2,
    row = Math.floor(n / 15 / 2),
    i = row * 15 + 7
  const a = new T.Vector3().fromBufferAttribute(p, i),
    b = new T.Vector3().fromBufferAttribute(p, n + i)
  const mid = a.add(b).multiplyScalar(0.5).applyMatrix4(m.matrixWorld)
  pick(mid.toArray(), sid)
}
const ciliary = load('../../src/scenes/S1-uvea/sections.ts')
const d = ciliary.bodyDepth(80, 0)
pick(
  ciliary.wallPoint(80, 0, 2).map((x) => x * 0.1),
  'corpus-ciliare',
)
pick(
  ciliary.wallPoint(80, 0, 20).map((x) => x * 0.1),
  'm-ciliaris',
)
pick(
  ciliary.wallPoint(80, 0, d - 4).map((x) => x * 0.1),
  'corpus-ciliare',
)
console.log('section picking: all five lens layers, ciliary stroma/muscle distinct')
function cutCount(m, axis, z) {
  let n = 0
  const matrix = new T.Matrix4(),
    p = m.geometry.attributes.position,
    v = new T.Vector3()
  for (let i = 0; i < m.count; i++) {
    m.getMatrixAt(i, matrix)
    matrix.premultiply(m.matrixWorld)
    let min = Infinity,
      max = -Infinity
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).applyMatrix4(matrix)
      min = Math.min(min, v[axis])
      max = Math.max(max, v[axis])
    }
    if (min < z && max > z) n++
  }
  return n
}
const bow = meshes.find((m) => m.userData.sid === 'lens-bow' && !m.userData.cellLayer)
assert.equal(bow.userData.stain, 'lens-fibers')
assert.equal(bow.material.userData.sid, 'lens-fibers')
const bowHosts = [bow, ...meshes.filter((m) => m.userData.sid === 'lens-fibers' && !m.userData.cellLayer)]
for (const sid of ['lens-epi', 'lens-bow']) {
  const batches = meshes.filter((m) => m.userData.sid === sid && m.userData.cellLayer)
  const counts = ['cellBody', 'nucleus'].map((part) => batches.filter((m) => m.userData[part]).reduce((sum, m) => sum + cutCount(m, 'z', 0), 0))
  assert.ok(
    counts.every((n) => n >= 80),
    sid + ' ' + counts,
  )
  if (sid === 'lens-bow') {
    assert.ok(counts.every((n) => n <= 120))
    const nuclei = batches.filter((m) => m.userData.nucleus)
    assert.ok(nuclei.length >= 3, 'bow inside multiple cortical hosts')
    for (const m of nuclei) {
      assert.equal(m.userData.stain, 'lens-bow')
      assert.equal(m.material.userData.sid, 'lens-bow')
    }
    const perHost = nuclei.map((m) => cutCount(m, 'z', 0))
    assert.ok(
      perHost.every((n, i) => i === 0 || n < perHost[i - 1]),
      'bow density must decrease inward',
    )
    console.log('bow nuclear counts by host', perHost)
  }
  console.log(sid, 'section bodies/nuclei', counts)
  // Each microscopic cell belongs to its own tissue, not a floating inset.
  // Cortical hosts explicitly exclude the central, anucleate lens nucleus.
  const dir = new T.Vector3(0.712, 0.347, 0.61).normalize(),
    matrix = new T.Matrix4(),
    v = new T.Vector3()
  let tested = 0
  for (const batch of batches) {
    const layer = sid === 'lens-epi' ? epi : bowHosts[batch.userData.bowHost]
    assert.ok(layer && layer.userData.sid !== 'lens-nucleus')
    const bvh = new MeshBVH(layer.geometry, { indirect: true })
    const p = batch.geometry.attributes.position
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix)
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(matrix)
        const ds = bvh
          .raycast(new T.Ray(v, dir), T.DoubleSide)
          .map((h) => h.distance)
          .sort((a, b) => a - b)
          .filter((x, k, a) => k === 0 || x - a[k - 1] > 1e-7)
        assert.ok(ds.length % 2 === 1, sid + ' outside own tissue: ' + batch.userData.bowHost + '/' + i + '/' + j)
        if (sid === 'lens-epi') assert.ok(v.y >= 0, 'posterior epithelial cell')
        tested++
      }
    }
  }
  console.log(sid, 'contained vertices', tested)
}
const hex = meshes.find((m) => m.userData.hexWindow)
const membrane = meshes.find((m) => m.userData.hexMembrane)
assert.equal(membrane.userData.sid, 'lens-fibers')
assert.equal(membrane.userData.stain, 'keratocyte')
assert.equal(membrane.material.userData.sid, 'keratocyte')
membrane.geometry.computeBoundingBox()
const size = membrane.geometry.boundingBox.getSize(new T.Vector3())
assert.ok(Math.abs(size.z / size.x - 4.5) < 1e-5, '9:2 µm ratio')
assert.equal(cutCount(hex, 'y', -22.5), hex.count)
console.log('transverse hexagonal profiles', hex.count)
// Test actual section picking at every central nucleus, including the
// cortical extensions, not just the tissue-level names with cells disabled.
meshes.forEach((m) => {
  if (m.userData.cellLayer) m.visible = true
})
caps.sync()
root.updateMatrixWorld(true)
let picked = 0
for (const batch of meshes.filter((m) => m.userData.nucleus && ['lens-bow', 'lens-epi'].includes(m.userData.sid))) {
  const matrix = new T.Matrix4()
  for (let i = 0; i < batch.count; i++) {
    batch.getMatrixAt(i, matrix)
    const center = new T.Vector3().setFromMatrixPosition(matrix).applyMatrix4(batch.matrixWorld)
    if (Math.abs(center.z) > 1e-5) continue
    center.z = 0
    pick(center.toArray(), batch.userData.sid)
    picked++
  }
}
assert.equal(picked, 192)
console.log('central nucleus picking', picked)
const zonula = meshes.find((m) => m.userData.sid === 'zonula')
const mat = new T.Matrix4(),
  point = new T.Vector3()
function endAt(i, last) {
  zonula.getMatrixAt(i, mat)
  return point
    .set(0, last ? 0.5 : -0.5, 0)
    .applyMatrix4(mat)
    .clone()
}
for (let i = 0; i < strands.length; i++) {
  assert.ok(endAt(i * 6, false).distanceTo(strands[i].start.clone().multiplyScalar(0.1)) < 1e-5)
  assert.ok(endAt(i * 6 + 5, true).distanceTo(strands[i].end.clone().multiplyScalar(0.1)) < 1e-5)
}
const base = meshes.reduce((s, m) => s + triangles(m), 0)
assert.ok(base <= 150000)
// Conservative all-position bound, including slider values between samples.
// Every capped instance uses the same lens transform. Inflate its local
// sphere by max axial / min radial accommodation scale; this overestimates
// the engine sphere culling interval throughout both animations.
const capped = meshes.filter((m) => !m.userData.noCap)
let guaranteed = 0
for (const axis of ['x', 'y', 'z']) {
  const events = []
  for (const m of capped.filter((m) => m.isInstancedMesh)) {
    m.geometry.computeBoundingSphere()
    const matrix = new T.Matrix4()
    const weight = triangles(m) / m.count
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      const sphere = m.geometry.boundingSphere.clone().applyMatrix4(matrix)
      const radius = sphere.radius * (1.115 / 0.9532)
      events.push([sphere.center[axis] - radius, weight], [sphere.center[axis] + radius, -weight])
    }
  }
  events.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  let sum = 0
  let maxCut = 0
  for (const [, delta] of events) {
    sum += delta
    maxCut = Math.max(maxCut, sum)
  }
  guaranteed = Math.max(guaranteed, base + 2 * capped.filter((m) => !m.isInstancedMesh).reduce((sum, m) => sum + triangles(m), 0) + 2 * capped.length + 2 * maxCut)
}
console.log('conservative all-position triangle bound', guaranteed)
assert.ok(guaranteed <= 300000)

let max = 0
const bounds = new T.Box3()
for (const on of [false, true]) {
  meshes.forEach((m) => {
    if (m.userData.cellLayer) m.visible = on
  })
  for (const animation of scene.animations) {
    animation.play()
    for (let f = 0; f < 3; f++) {
      scene.update(3.5 / 3, 0)
      root.updateMatrixWorld(true)
      const capsule = meshes.find((m) => m.userData.sid === 'lens-capsule')
      const ciliaryBody = meshes.find((m) => m.userData.sid === 'corpus-ciliare')
      const scalePoint = (p, m) => p.clone().sub(PIVOT).multiplyScalar(0.1).applyMatrix4(m.matrixWorld)
      for (let i = 0; i < strands.length; i++) {
        assert.ok(endAt(i * 6, false).distanceTo(scalePoint(strands[i].start, ciliaryBody)) < 1e-5)
        assert.ok(endAt(i * 6 + 5, true).distanceTo(scalePoint(strands[i].end, capsule)) < 1e-5)
      }
      bounds.makeEmpty()
      for (const m of meshes) {
        const b = m.isInstancedMesh ? m.boundingBox : m.geometry.boundingBox
        if (b) bounds.union(b.clone().applyMatrix4(m.matrixWorld))
      }
      for (const axis of ['x', 'y', 'z'])
        for (const pos of Array.from({ length: 41 }, (_, i) => (i - 20) / 20))
          for (const flip of [false, true]) {
            const value = (bounds.min[axis] + bounds.max[axis]) / 2 + (pos * 1.02 * (bounds.max[axis] - bounds.min[axis])) / 2
            useOV.getState().setClip({ on: true, axis, pos, flip })
            clip.normal.set(+(axis === 'x'), +(axis === 'y'), +(axis === 'z')).multiplyScalar(flip ? 1 : -1)
            clip.constant = 999
            scene.update(0, 0)
            assert.ok(Math.abs(clip.constant - (flip ? -value : value)) < 1e-5)
            caps.sync()
            let n = 0
            for (const tree of [root, caps.group])
              tree.traverseVisible((o) => {
                if (o.isMesh) n += triangles(o)
              })
            max = Math.max(max, n)
          }
    }
    animation.stop()
  }
}
console.log('base / maximum visible triangles', base, max)
assert.ok(max <= 300000)
scene.dispose()
console.log('OK CX-10b')
