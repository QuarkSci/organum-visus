import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {createJiti} from 'jiti'
import * as T from 'three'
const load=createJiti(import.meta.url,{alias:{'@':path.resolve('src')}})
const scene=load('../../src/scenes/S1-adnexa/index.ts').default
const {Caps}=load('../../src/engine/caps.ts')
const ids=new Set(JSON.parse(fs.readFileSync('content/registry.json')).structures.map(s=>s.id))
const material=(sid,opts)=>{
  assert.ok(ids.has(sid),sid)
  const m=new T.MeshPhysicalMaterial({...opts,transparent:(opts?.opacity??1)<1,clearcoat:0})
  m.userData.sid=sid;return m
}
const meshesOf=r=>{const a=[];r.traverse(o=>{if(o.isMesh)a.push(o)});return a}
const tri=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
function closed(g,label){
  const p=g.attributes.position,idx=g.index,edges=new Map(),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  assert.ok(p.array.every(Number.isFinite),label+' finite')
  let volume=0
  for(let i=0;i<(idx?.count??p.count);i+=3){
    for(let k=0;k<3;k++)v[k].fromBufferAttribute(p,idx?idx.getX(i+k):i+k)
    const key=v.map(x=>x.toArray().map(a=>Math.round(a*1e5)).join(','))
    if(new Set(key).size!==3)continue
    volume+=v[0].dot(new T.Vector3().crossVectors(v[1],v[2]))/6
    for(let k=0;k<3;k++){
      const a=key[k],b=key[(k+1)%3],e=a<b?a+'|'+b:b+'|'+a
      const [n,d]=edges.get(e)??[0,0];edges.set(e,[n+1,d+(a<b?1:-1)])
    }
  }
  const bad=[...edges.values()].filter(([n,d])=>n!==2||d!==0)
  assert.ok(volume>0,label+' signed volume '+volume)
  // Existing merged ducts contain independently closed components whose end
  // positions coincide. Check indexed components independently if welding all
  // components together creates a four-way edge.
  if(bad.length && idx){
    const parent=Array.from({length:p.count},(_,i)=>i)
    function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
    function union(a,b){parent[find(a)]=find(b)}
    for(let i=0;i<idx.count;i+=3){union(idx.getX(i),idx.getX(i+1));union(idx.getX(i),idx.getX(i+2))}
    const groups=new Map()
    for(let i=0;i<idx.count;i+=3){
      const key=find(idx.getX(i)), a=groups.get(key)??[]
      for(let j=0;j<3;j++){const k=idx.getX(i+j);a.push(p.getX(k),p.getY(k),p.getZ(k))}
      groups.set(key,a)
    }
    assert.ok(groups.size>1,label+' open/inconsistent edges')
    for(const a of groups.values()){
      const component=new T.BufferGeometry()
      component.setAttribute('position',new T.Float32BufferAttribute(a,3));closed(component,label+' component')
    }
  }else assert.equal(bad.length,0,label+' open/inconsistent edges')
}
const modelIds=['limbal-stem','melanocyte-iris','m-ciliaris-merid','m-ciliaris-radial','m-ciliaris-circ','process-capillary','m-sphincter-pupillae','m-dilatator-pupillae','iris-pig-epi','meibomian','conjunctiva','glandula-lacrimalis']
const directions={}
for(const sid of modelIds){
  const model=load('../../src/cells/'+sid+'.ts').default
  assert.equal(model.sid,sid)
  const root=new T.Group()
  model.build({THREE:T,root,material,lang:()=> 'uz'})
  root.updateMatrixWorld(true)
  const names=new Set(model.parts.map(p=>p.id)),found=new Set()
  for(const p of model.parts)assert.ok(p.name.uz&&p.name.la&&p.name.en)
  for(const m of meshesOf(root)){
    assert.ok(names.has(m.userData.part),sid+': '+m.userData.part)
    assert.equal(m.userData.sid,sid)
    assert.ok(m.material.opacity>=.5,sid+' opacity')
    if(m.userData.part.includes('nucleus')||m.userData.part.includes('nuclei')||m.userData.part==='chromatin')assert.equal(m.material.userData.sid,sid)
    closed(m.geometry,sid+' '+m.userData.part)
    found.add(m.userData.part)
  }
  assert.deepEqual(found,names)
  if(sid==='process-capillary'){
    const wall=meshesOf(root).find(m=>m.userData.part==='wall')
    const width=22*4.45,dx=width/6,dy=98/7
    const a=(-width/2+dx/2)/22,y=-49+dy/2
    const origin=new T.Vector3(20*Math.sin(a),y,-20*Math.cos(a)).applyMatrix4(wall.matrixWorld)
    const direction=new T.Vector3(Math.sin(a),0,-Math.cos(a)).transformDirection(wall.matrixWorld)
    const ray=new T.Raycaster(origin,direction,0,10)
    assert.equal(ray.intersectObject(wall,false).length,0,'fenestra open through wall')
    const solid=new T.Vector3(20*Math.sin(a),y+5,-20*Math.cos(a)).applyMatrix4(wall.matrixWorld)
    ray.set(solid,direction)
    assert.ok(ray.intersectObject(wall,false).length>0,'wall between fenestrae')
  }
  const box=new T.Box3().setFromObject(root),dim=box.getSize(new T.Vector3())
  assert.ok(box.getCenter(new T.Vector3()).length()<.001)
  assert.ok(Math.abs(Math.max(dim.x,dim.y,dim.z)-100)<.001)
  const triangles=meshesOf(root).reduce((sum,m)=>sum+tri(m),0)
  assert.ok(triangles<=300000)
  if(sid.startsWith('m-ciliaris-'))directions[sid]=dim
  console.log(sid,found.size+' parts',triangles+' triangles')
}
assert.ok(directions['m-ciliaris-merid'].y>directions['m-ciliaris-merid'].x*5)
assert.ok(directions['m-ciliaris-circ'].z>directions['m-ciliaris-circ'].y*5)
assert.ok(directions['m-ciliaris-radial'].x>directions['m-ciliaris-radial'].y)

const root=new T.Group(),clip=new T.Plane(new T.Vector3(0,0,-1),0)
scene.build({THREE:T,root,material,clipPlanes:[clip],cells:()=>true,mode:()=> 'he',onMode:()=>()=>{},onCells:()=>()=>{},lang:()=> 'uz',camera:new T.PerspectiveCamera()})
root.updateMatrixWorld(true)
const meshes=meshesOf(root),details=meshes.filter(m=>m.userData.cellLayer)
assert.ok(details.length>=6)
for(const sid of ['meibomian','conjunctiva','glandula-lacrimalis'])assert.ok(details.some(m=>m.userData.sid===sid))
for(const m of meshes){
  assert.ok(ids.has(m.userData.sid))
  // The gland stroma stays at 0.42 on purpose: a cut face would wash out the acini inside it.
  assert.ok(m.material.opacity>=.5||(m.userData.sid==='glandula-lacrimalis'&&!m.userData.cellLayer))
  closed(m.geometry,m.userData.sid+' '+m.userData.adnexaDetail)
}
const base=meshes.reduce((sum,m)=>sum+tri(m),0)
const capped=meshes.filter(m=>!m.userData.noCap)
const upper=base+2*capped.reduce((sum,m)=>sum+tri(m),0)+capped.length*2
// Conservative all-position cap count using the engine's exact instance
// sphere interval and the plain mesh world AABB. No discrete-sampling gap.
let guaranteed=0
for(const axis of ['x','y','z']){
  const events=[]
  for(const m of capped){
    if(m.isInstancedMesh){
      m.geometry.computeBoundingSphere()
      const matrix=new T.Matrix4(), weight=tri(m)/m.count
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);matrix.premultiply(m.matrixWorld)
        const sphere=m.geometry.boundingSphere.clone().applyMatrix4(matrix)
        events.push([sphere.center[axis]-sphere.radius,weight],[sphere.center[axis]+sphere.radius,-weight])
      }
    }else{
      const box=new T.Box3().setFromObject(m), weight=tri(m)
      events.push([box.min[axis],weight],[box.max[axis],-weight])
    }
  }
  events.sort((a,b)=>a[0]-b[0]||b[1]-a[1])
  let sum=0,max=0
  for(const [,delta] of events){sum+=delta;max=Math.max(max,sum)}
  guaranteed=Math.max(guaranteed,base+2*max+2*capped.length)
}
assert.ok(guaranteed<=300000,'all-position triangle ceiling '+guaranteed)
console.log('Conservative all-position bound',guaranteed)
const bounds=new T.Box3().setFromObject(root)
const caps=new Caps(clip,[clip])
caps.build(capped.map(object=>({object,sid:object.userData.sid,stain:object.userData.stain})),bounds.getSize(new T.Vector3()).length()*4,()=>new T.Color(0x999999))
caps.setVisible(true)
let max=0
for(const on of [false,true]){
  details.forEach(m=>m.visible=on)
  for(const axis of ['x','y','z'])for(const flip of [false,true])for(let i=0;i<=80;i++){
    const value=T.MathUtils.lerp(bounds.min[axis],bounds.max[axis],i/80)
    clip.normal.set(+(axis==='x'),+(axis==='y'),+(axis==='z')).multiplyScalar(flip?1:-1);clip.constant=flip?-value:value
    caps.sync()
    let count=0
    for(const tree of [root,caps.group])tree.traverseVisible(o=>{if(o.isMesh)count+=tri(o)})
    max=Math.max(max,count)
  }
}
console.log('Scene base',base,'full stencil ceiling',upper,'sampled maximum',max,'detail meshes',details.length)
assert.ok(max<=300000)
caps.dispose()
console.log('CX-11b geometry OK')
