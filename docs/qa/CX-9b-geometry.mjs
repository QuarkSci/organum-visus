// Offline geometry and stencil QA. Run from repository root.
import assert from 'node:assert/strict'
import path from 'node:path'
import { createJiti } from 'jiti'
import * as T from 'three'
import fs from 'node:fs'

const load = createJiti(import.meta.url, { alias: { '@': path.resolve('src') } })
const scene = load('../../src/scenes/S1-uvea/index.ts').default
const { irisPoint } = load('../../src/scenes/S1-uvea/iris.ts')
const { wallPoint, bodyDepth, ORA, crestAngles, fold } = load('../../src/scenes/S1-uvea/sections.ts')
const { HALF_ANGLE } = load('../../src/scenes/S1-uvea/sector.ts')
const { useOV } = load('../../src/store/useOV.ts')
const { Caps } = load('../../src/engine/caps.ts')
const ids = new Set(JSON.parse(fs.readFileSync('content/registry.json')).structures.map(s => s.id))
const root = new T.Group(), camera = new T.PerspectiveCamera(40, 1.6,.1,10000)
const plane = new T.Plane(new T.Vector3(0,0,-1),0)
camera.position.set(...scene.frame.position)
scene.build({ THREE: T, root, camera, clipPlanes: [plane],
  material: (sid, opts) => {assert.ok(ids.has(sid)); return new T.MeshPhysicalMaterial(opts)},
  cells: () => false, onCells: () => () => {}, mode: () => 'he' })
root.updateMatrixWorld(true)
const meshes = root.children.filter(o => o.isMesh)
const triangles = o => (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1)
let base = 0, worst = 0
const counts = {}
for (const m of meshes) {
  assert.ok(ids.has(m.userData.sid), m.userData.sid)
  const tri = triangles(m); base += tri; worst += tri * (m.userData.noCap ? 1 : 3)
  counts[m.userData.sid] = (counts[m.userData.sid] ?? 0) + tri
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  // Weld duplicate seam vertices before counting undirected edges. Each closed oriented volume has
  // opposite directed edge pairs; coincident tube/solid parts are checked by their own geometry.
  const p = m.geometry.attributes.position, idx = m.geometry.index
  const vertex = i => [p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(',')
  const edges = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  let vol = 0
  for (let i=0; i<(idx?.count ?? p.count); i+=3) {
    const ii = [0,1,2].map(k => idx ? idx.getX(i+k) : i+k)
    a.fromBufferAttribute(p,ii[0]); b.fromBufferAttribute(p,ii[1]); c.fromBufferAttribute(p,ii[2])
    vol += a.dot(b.cross(c))/6
    const keys = ii.map(vertex)
    if (new Set(keys).size < 3) continue
    for (let k=0;k<3;k++) {
      const x=keys[k],y=keys[(k+1)%3], id=x<y?x+'|'+y:y+'|'+x
      const e=edges.get(id)??[0,0]; e[0]++; e[1]+=x<y?1:-1; edges.set(id,e)
    }
  }
  assert.ok(vol>0, m.userData.sid+' outward volume '+vol)
  const bad = [...edges.values()].filter(([count,dir]) => count!==2 || dir!==0)
  assert.equal(bad.length,0,m.userData.sid+' nonmanifold/unoriented edges')
}
console.log('triangles', base, 'conservative stencil bound',worst, 'by sid', counts)
assert.ok(base <= 150000, 'base triangle budget: '+base)
assert.ok(worst + 2 * meshes.length <= 300000, 'conservative stencil budget: '+worst)
for (const a of [-HALF_ANGLE,0,HALF_ANGLE]) for(const f of [0,.02,.16,.54,.765,.79,.93,.95,1]) {
  const r = new T.Vector3(...irisPoint(1,a,f)), c = new T.Vector3(...wallPoint(0,a,46*f))
  assert.ok(r.distanceTo(c)<1e-5,'root gap')
}
assert.equal(bodyDepth(ORA,0),13)
assert.equal(crestAngles.length,5)
for(const a of crestAngles) assert.ok(Math.abs(fold(100,a)-80)<1e-8)
const sources = meshes.filter(m => !m.userData.noCap).map(object=>({object,sid:object.userData.sid,stain:object.userData.stain}))
const caps = new Caps(plane,[plane]); caps.build(sources,5000,()=>new T.Color()); caps.setVisible(true)
const box = new T.Box3()
const getBox = () => {
  box.makeEmpty()
  for (const m of meshes) {
    const src = m.isInstancedMesh?m:m.geometry
    src.computeBoundingBox(); box.union(src.boundingBox.clone().applyMatrix4(m.matrixWorld))
  }
  return box
}
const initial = getBox().clone()
// Probe exact interior points of the default meridional section, with the engine's own stencil picker.
meshes.forEach(m=>{if(m.userData.cellLayer)m.visible=false})
root.updateMatrixWorld(true); caps.sync(); root.updateMatrixWorld(true)
const ray = new T.Raycaster()
let picked = 0
function pick(p, sid) {
  const result = caps.sectionAt(new T.Vector3(...p), new T.Vector3(0,0,-1), ray)
  assert.equal(result,sid,'section picking at '+p.join(','))
  picked++
}
for (const t of [80/420 + (1-80/420)*.3, 80/420 + (1-80/420)*.7]) {
  for (const [f,sid] of [[.01,'iris-ant-epi'],[.09,'iris-ext-limit'],[.22,'iris-vasc'],
    [.85,'iris-int-limit'],[.94,'m-dilatator-pupillae'],[.976,'iris-pig-epi']]) pick(irisPoint(t,0,f),sid)
}
pick(irisPoint(80/420*.5,0,.64),'m-sphincter-pupillae')
const s=80,d=bodyDepth(s,0)
const dm=3+(d-6)*.34, dr=3+(d-6)*.60, dc=3+(d-6)*.80
for (const [h,sid] of [[1,'ciliary-supra'],[(3+dm)/2,'m-ciliaris-merid'],[(dm+dr)/2,'m-ciliaris-radial'],
  [(dr+dc)/2,'m-ciliaris-circ'],[(dc+d-3.05)/2,'ciliary-stroma'],
  [d-2.4+fold(s,0)*.3,'processus-ciliares'],
  [d-2.4+fold(s,0)-.15,'ciliary-basal'],
  [d-2.4+fold(s,0)+.6,'ciliary-pig-epi'],
  [d-2.4+fold(s,0)+1.8,'ciliary-npe']]) pick(wallPoint(s,0,h),sid)
pick(wallPoint(ORA+10,0,6),'choroidea')
pick(wallPoint(ORA+5,0,14.8),'ora-serrata')
pick(wallPoint(400,0,-15),'sclera')
pick(wallPoint(-60,0,-15),'limbus')
console.log('section picking',picked)
// Verify the cell windows intersect the default section, not just the overview's bound.
for (const sid of ['iris-ant-epi','melanocyte-iris','iris-pig-epi','m-sphincter-pupillae',
  'm-dilatator-pupillae','m-ciliaris','ciliary-pig-epi','ciliary-npe']) {
  const batches = meshes.filter(m=>m.userData.sid===sid && m.userData.cellLayer)
  assert.ok(batches.length >= 2,sid+' body and nucleus')
  let intersections=0
  for (const m of batches) {
    m.geometry.computeBoundingSphere()
    for(let i=0;i<m.count;i++) {
      const matrix = new T.Matrix4(); m.getMatrixAt(i,matrix)
      const sphere = m.geometry.boundingSphere.clone().applyMatrix4(matrix)
      if(Math.abs(sphere.center.z)<=sphere.radius) intersections++
    }
  }
  assert.ok(intersections>0,sid+' intersects default meridional cut')
}


function cut(axis,pos,flip) {
  const bb = getBox()
  const mid = (bb.min[axis]+bb.max[axis])/2, half=(bb.max[axis]-bb.min[axis])/2
  const expected=mid+1.02*pos*half
  useOV.getState().setClip({on:true,axis,pos,flip})
  plane.normal.set(+(axis==='x'),+(axis==='y'),+(axis==='z')).multiplyScalar(flip?1:-1)
  plane.constant = (flip?-1:1)*expected
  scene.update(0,0); caps.sync()
  assert.ok(Math.abs(plane.constant-(flip?-1:1)*expected)<1e-5)
  if(pos===-1) assert.ok(expected<bb.min[axis])
  if(pos===1) assert.ok(expected>bb.max[axis])
}
let maxRendered = 0
for (const on of [false,true]) {
  meshes.forEach(m=>{if(m.userData.cellLayer)m.visible=on})
  for(const anim of scene.animations) {
    const start=camera.position.clone()
    const first=meshes[0].geometry.attributes.position.array.slice()
    anim.play(); scene.update(1.8,1.8)
    assert.notDeepEqual(meshes[0].geometry.attributes.position.array,first)
    for(const axis of ['x','y','z']) for(const flip of [false,true]) for(const pos of [-1,0,1]) {
      cut(axis,pos,flip)
      root.updateMatrixWorld(true)
      let rendered=0
      for(const tree of [root,caps.group]) tree.traverseVisible(o=>{if(o.isMesh)rendered+=triangles(o)})
      maxRendered=Math.max(maxRendered,rendered)
    }
    anim.stop(); scene.update(0,0)
    assert.deepEqual(meshes[0].geometry.attributes.position.array,first)
    assert.ok(camera.position.equals(start))
    assert.ok(getBox().min.distanceTo(initial.min)<1e-5 && getBox().max.distanceTo(initial.max)<1e-5)
  }
}
console.log("max visible",maxRendered)
assert.ok(maxRendered<=300000)
scene.dispose()
console.log('OK: closed outward volumes, root continuity, 5 crests, both pupil resets, XYZ travel, max visible triangles',maxRendered)
