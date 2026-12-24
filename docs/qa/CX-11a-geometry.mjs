import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { createJiti } from 'jiti'
import * as T from 'three'
const load = createJiti(import.meta.url, { alias: { '@': path.resolve('src') } })
const scene = load('../../src/scenes/S3-photoreceptor/index.ts').default
const { Caps } = load('../../src/engine/caps.ts')
const { layout } = load('../../src/scenes/S3-photoreceptor/ultrastructure.ts')
const ids = new Set(JSON.parse(fs.readFileSync('content/registry.json')).structures.map(s => s.id))
const root = new T.Group()
const clip = new T.Plane(new T.Vector3(0,0,-1),0)
const material = (sid, opts) => {
  assert.ok(ids.has(sid), sid)
  const m = new T.MeshPhysicalMaterial({ ...opts, clearcoat: 0, transparent: (opts?.opacity ?? 1) < 1 })
  m.userData.sid = sid
  return m
}
let cellsOn=true
const ctx = { THREE:T, root, camera:new T.PerspectiveCamera(), clipPlanes:[clip], material,
  mode:()=> 'real', cells:()=>cellsOn, onCells:()=>()=>{}, onMode:()=>()=>{}, lang:()=> 'uz' }
const triangles = m => (m.geometry.index?.count ?? m.geometry.attributes.position.count)/3*(m.isInstancedMesh ? m.count : 1)
const meshesOf = r => { const result=[]; r.traverse(o=>{if(o.isMesh) result.push(o)}); return result }
scene.build(ctx)
root.updateMatrixWorld(true)
const all = meshesOf(root)
const meshes = all.filter(m=>!m.userData.helper)
const details = meshes.filter(m=>m.userData.cellLayer)
assert.ok(details.length >= 20)
for (const m of all) {
  assert.ok(ids.has(m.userData.sid), m.userData.sid)
  assert.equal(m.material.clearcoat,0)
  const p=m.geometry.attributes.position
  assert.ok(p.array.every(Number.isFinite))
  if(m.isInstancedMesh){
    const mat=new T.Matrix4()
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat)
      assert.ok(mat.determinant()>0)
    }
  }
}
// Cap stencil requires watertight, consistently oriented input geometry.
function closed(g){
  const p=g.attributes.position, index=g.index, edges=new Map(), verts=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  let volume=0
  for(let i=0;i<(index?.count??p.count);i+=3){
    for(let k=0;k<3;k++) verts[k].fromBufferAttribute(p,index?index.getX(i+k):i+k)
    const key=verts.map(v=>v.toArray().map(x=>Math.round(x*1e6)).join(','))
    if(new Set(key).size!==3) continue
    volume+=verts[0].dot(new T.Vector3().crossVectors(verts[1],verts[2]))/6
    for(let k=0;k<3;k++){
      const a=key[k], b=key[(k+1)%3], edge=a<b?a+'|'+b:b+'|'+a
      const [n,d]=edges.get(edge)??[0,0]
      edges.set(edge,[n+1,d+(a<b?1:-1)])
    }
  }
  assert.ok(volume>0, g.type+' negative volume')
  assert.ok([...edges.values()].every(([n,d])=>n===2&&d===0),g.type+' open or inconsistent edge')
}
for(const g of new Set(meshes.map(m=>m.geometry))) closed(g)
const group = label => meshes.filter(m=>m.userData.part===label)
assert.deepEqual(group('doublets').map(m=>m.count),[18,18])
assert.deepEqual(group('basal-body').filter(m=>m.isInstancedMesh).map(m=>m.count),[27,27])
assert.deepEqual(group('ribbon').filter(m=>m.isInstancedMesh).map(m=>m.count),[1,5])
assert.equal(group('cristae').length,2)
assert.equal(group('chromatin').length,2)
const discs=group('discs')[0], mat=new T.Matrix4(), center=new T.Vector3(), size=new T.Vector3()
discs.getMatrixAt(0,mat); mat.decompose(center,new T.Quaternion(),size)
assert.ok(size.x < layout.rod.radius && center.y > layout.rod.base)
const original=discs.instanceMatrix.array.slice()
const capped=meshes.map(object=>({object,sid:object.userData.sid,stain:object.userData.stain}))
const bounds=new T.Box3().setFromObject(root)
const caps=new Caps(clip,[clip])
caps.build(capped,bounds.getSize(new T.Vector3()).length()*4,()=>new T.Color(0x999999))
caps.setVisible(true)
const base=all.reduce((n,m)=>n+triangles(m),0)
const upper=base+2*meshes.reduce((n,m)=>n+triangles(m),0)+2*meshes.length
console.log('Base including animation helpers:',base,'conservative full-stencil ceiling:',upper)
assert.ok(upper<=300000)
let max=0
for(const on of [false,true]){
  cellsOn=on
  details.forEach(m=>m.visible=on)
  for(const anim of scene.animations){
    anim.play()
    for(let frame=0;frame<3;frame++){
      scene.update(anim.duration/3-.01,0)
      root.updateMatrixWorld(true)
      if(anim.id==='disc-renewal') assert.notDeepEqual(discs.instanceMatrix.array,original)
      for(const axis of ['x','y','z']) for(const flip of [false,true]) for(let i=0;i<=40;i++){
        const value=T.MathUtils.lerp(bounds.min[axis],bounds.max[axis],i/40)
        clip.normal.set(+(axis==='x'),+(axis==='y'),+(axis==='z')).multiplyScalar(flip?1:-1)
        clip.constant=flip?-value:value
        caps.sync()
        let count=0
        for(const tree of [root,caps.group]) tree.traverseVisible(o=>{if(o.isMesh) count+=triangles(o)})
        max=Math.max(max,count)
      }
    }
    anim.stop()
    assert.deepEqual(discs.instanceMatrix.array,original)
  }
}
console.log('Maximum submitted visible triangles across 3 axes, both flips, 41 positions, 3 animation states, cells on/off:',max)
assert.ok(max<=300000)
for(const sid of ['rod','cone','rod-outer-segment','cone-outer-segment','connecting-cilium','inner-segment','photoreceptor-perikaryon','photoreceptor-synapse']){
  const model=load('../../src/cells/'+sid+'.ts').default
  assert.equal(model.sid,sid)
  const r=new T.Group(), names=new Set(model.parts.map(p=>p.id))
  for(const p of model.parts) assert.ok(p.name.uz && p.name.la && p.name.en)
  model.build({...ctx,root:r})
  const found=new Set()
  for(const m of meshesOf(r)){
    closed(m.geometry)
    assert.ok(names.has(m.userData.part),sid+': '+m.userData.part)
    found.add(m.userData.part)
  }
  assert.deepEqual(found,names)
  const bb=new T.Box3().setFromObject(r), s=bb.getSize(new T.Vector3())
  assert.ok(bb.getCenter(new T.Vector3()).length()<.01)
  assert.ok(Math.abs(Math.max(s.x,s.y,s.z)-100)<.01)
  console.log(sid,found.size,'parts,',meshesOf(r).reduce((n,m)=>n+triangles(m),0),'triangles')
}
caps.dispose()
scene.dispose()
console.log('CX-11a geometry checks passed')
