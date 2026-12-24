// Shared micrometre-scale anatomy for the scene and isolated cell models.
import type { CellCtx, CellModel, CellPart, SceneCtx } from '@/contract'
import type * as THREE from 'three'

export const ids = {
  rod: 'rod-outer-segment', cone: 'cone-outer-segment',
  cilium: 'connecting-cilium', inner: 'inner-segment',
  soma: 'photoreceptor-perikaryon', synapse: 'photoreceptor-synapse',
} as const
type Kind = 'rod' | 'cone'
type V3 = [number, number, number]
type Profile = [number, number][]
type Ctx = CellCtx | SceneCtx
type Spec = { at: V3; size: V3; angle?: number; tone?: number }
/** Below 0.5 the engine draws no cut face (see caps.ts): the cell would vanish in a section and leave its organelles floating. */
const CLEAR = 0.5
type Segment = 'outer' | 'cilium' | 'inner' | 'soma' | 'synapse'
export const layout = {
  rod: { x: -5.5, base: 24, tip: 50, radius: 0.95, innerBase: -2.2, somaY: -5.6, somaR: 3.35, somaH: 3.5, terminalY: -16 },
  cone: { x: 4.7, base: 32, tip: 50, radius: 1.7, innerBase: 4.8, somaY: 1.1, somaR: 4.05, somaH: 4.1, terminalY: -16 },
}
const part = (id: string, uz: string, la: string, en: string): CellPart => ({ id, name: { uz, la, en } })
export const partSets: Record<Segment, CellPart[]> = {
  outer: [
    part('membrane', 'Plazmolemma', 'Plasmalemma', 'Plasma membrane'),
    part('discs', 'Membrana disklari', 'Disci membranacei', 'Membrane discs'),
    part('folds', 'Membrana burmalari', 'Plicae membranae', 'Membrane infoldings'),
  ],
  cilium: [
    part('ciliary-membrane', 'Kiprikcha membranasi', 'Membrana cilii', 'Ciliary membrane'),
    part('doublets', '9 juft mikronaycha', 'Novem duplicia microtubulorum', 'Nine microtubule doublets'),
    part('basal-body', 'Bazal tanacha', 'Corpusculum basale', 'Basal body'),
  ],
  inner: [
    part('ellipsoid', 'Ellipsoid', 'Ellipsoideum', 'Ellipsoid'),
    part('mitochondria', 'Mitoxondriyalar', 'Mitochondria', 'Mitochondria'),
    part('cristae', 'Mitoxondriya kristalari', 'Cristae mitochondriales', 'Mitochondrial cristae'),
    part('myoid', 'Mioid', 'Myoideum', 'Myoid'),
    part('er', 'Donador endoplazmatik to‘r', 'Reticulum endoplasmicum granulosum', 'Rough endoplasmic reticulum'),
    part('golgi', 'Golji apparati', 'Apparatus Golgiensis', 'Golgi apparatus'),
    part('lipid', 'Lipid tomchisi', 'Gutta lipidea', 'Lipid droplet'),
  ],
  soma: [
    part('perikaryon', 'Perikarion', 'Perikaryon', 'Perikaryon'),
    part('nuclear-envelope', 'Yadro qobig‘i', 'Involucrum nucleare', 'Nuclear envelope'),
    part('chromatin', 'Xromatin', 'Chromatinum', 'Chromatin'),
    part('nucleolus', 'Yadrocha', 'Nucleolus', 'Nucleolus'),
  ],
  synapse: [
    part('axon', 'Akson', 'Axon', 'Axon'),
    part('spherule', 'Sinaptik sferula', 'Spherula synaptica', 'Synaptic spherule'),
    part('pedicle', 'Sinaptik oyoqcha', 'Pediculus synapticus', 'Synaptic pedicle'),
    part('ribbon', 'Sinaptik lenta', 'Taenia synaptica', 'Synaptic ribbon'),
    part('vesicles', 'Sinaptik pufakchalar', 'Vesiculae synapticae', 'Synaptic vesicles'),
  ],
}

export function builder(ctx: Ctx, root: THREE.Group, scene = false) {
  const T = ctx.THREE
  const dummy = new T.Object3D()
  const sphere = new T.SphereGeometry(1, scene ? 12 : 20, scene ? 8 : 14)
  const smooth = new T.SphereGeometry(1, 28, 18)
  const small = new T.SphereGeometry(1, scene ? 8 : 12, scene ? 4 : 8)
  const tag = (o: THREE.Mesh, sid: string, name: string, stain: string, detail: boolean) => {
    o.userData.sid = sid
    o.userData.part = name
    if (stain !== sid) o.userData.stain = stain
    if (detail && scene) o.userData.cellLayer = true
    root.add(o)
    return o
  }
  function mesh(sid: string, name: string, geo: THREE.BufferGeometry, at: V3, size: V3 = [1, 1, 1], opacity = 1, stain = sid, detail = false) {
    const m = new T.Mesh(geo, ctx.material(stain, { opacity }))
    m.position.set(...at); m.scale.set(...size)
    return tag(m, sid, name, stain, detail)
  }
  function batch(sid: string, name: string, geo: THREE.BufferGeometry, specs: Spec[], stain = sid, opacity = 1, detail = true) {
    const m = new T.InstancedMesh(geo, ctx.material(stain, { opacity }), specs.length)
    const c = new T.Color()
    specs.forEach(({ at, size, angle = 0, tone = 1 }, i) => {
      dummy.position.set(...at); dummy.scale.set(...size); dummy.rotation.set(0, 0, angle)
      dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, c.setRGB(tone, tone, tone))
    })
    m.instanceMatrix.needsUpdate = true
    tag(m, sid, name, stain, detail)
    return m
  }
  function shell(sid: string, name: string, x: number, p: Profile, opacity: number, stain = sid, detail = false, sides = 24) {
    return mesh(sid, name, new T.LatheGeometry(p.map(([r,y]) => new T.Vector2(r,y)), sides), [x,0,0], [1,1,1], opacity, stain, detail)
  }
  return { T, mesh, batch, shell, sphere, smooth, small, dummy, cellsOn: () => !('cells' in ctx) || ctx.cells() }
}
type Builder = ReturnType<typeof builder>

export function outer(b: Builder, kind: Kind, x: number, base: number, tip: number, r: number, count = 88) {
  const { T, shell, batch, dummy } = b
  const sid = ids[kind], h = tip-base
  // Schematic count: real discs (up to 1000) would be thinner than a pixel and shimmer.
  if (kind === 'rod') {
    shell(sid, 'membrane', x, [[0,base],[r*.82,base],[r,base+.15],[r,tip-.18],[r*.83,tip],[0,tip]], CLEAR)
    const pitch = (h-.4)/count
    const geo = new T.CylinderGeometry(.98, 1, 1, 16)
    const specs: Spec[] = Array.from({length:count},(_,i)=>({at:[x,base+.2+(i+.5)*pitch,0],size:[r*.87,pitch*.52,r*.87],tone:i%5===0?.96:.72}))
    const discs = batch(sid,'discs',geo,specs,sid)
    discs.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const shift = (amount: number) => {
      discs.visible = b.cellsOn() || amount !== 0
      specs.forEach(({size},i)=>{
        dummy.position.set(x,base+.2+((i+.5+amount)%count)*pitch,0)
        dummy.scale.set(...size); dummy.rotation.set(0,0,0); dummy.updateMatrix()
        discs.setMatrixAt(i,dummy.matrix)
      })
      discs.instanceMatrix.needsUpdate=true
    }
    discs.computeBoundingSphere()
    discs.boundingSphere!.radius+=pitch
    return shift
  }
  // One corrugated surface, with a continuous lateral membrane edge.
  // Eccentric narrow rings touch the same edge instead of making detached discs.
  const p: Profile = [[0,base]]
  const n = Math.round(count*.6)
  for(let i=0;i<n;i++){
    const f=i/n, y=base+f*h, a=r*(1-.64*f), pitch=h/n
    p.push([a,y],[a,y+pitch*.38],[a*.15,y+pitch*.49],[a*.15,y+pitch*.88])
  }
  p.push([0,tip])
  const folds=shell(sid,'folds',x,p,1,sid,false,18)
  const pos=folds.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i), rad=Math.hypot(pos.getX(i),pos.getZ(i))
    const edge=r*(1-.64*(y-base)/h)
    if(rad>1e-6) pos.setX(i,pos.getX(i)+Math.max(0,edge-rad)*.98)
  }
  folds.geometry.computeVertexNormals()
  return (_amount:number)=>{}
}

export function cilium(b:Builder,x:number,base:number) {
  const {T,mesh,batch,shell}=b, sid=ids.cilium
  const y=base-.6
  mesh(sid,'ciliary-membrane',new T.CylinderGeometry(.15,.15,1.2,20),[x,y,0],[1,1,1],CLEAR)
  // Hollow tubules: nine peripheral doublets, with a third basal-body tubule per triplet.
  const tube=new T.LatheGeometry([[0.64,-.5],[1,-.5],[1,.5],[.64,.5],[.64,-.5]].map(([r,h])=>new T.Vector2(r,h)),8)
  const doubles: Spec[]=[], basal: Spec[]=[]
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9
    for(let j=0;j<3;j++){
      const offset=(j-.5)*.025
      const px=x+.104*Math.cos(a)-offset*Math.sin(a), pz=.104*Math.sin(a)+offset*Math.cos(a)
      if(j<2) doubles.push({at:[px,y,pz],size:[.014,1.18,.014],tone:j===0?1:.8})
      basal.push({at:[px,base-1.38,pz],size:[.014,.38,.014],tone:j===2?.75:1})
    }
  }
  batch(sid,'doublets',tube,doubles,'r04-onl')
  shell(sid,'basal-body',x,[[0,base-1.59],[.16,base-1.59],[.16,base-1.19],[0,base-1.19]],CLEAR,sid,true,18)
  batch(sid,'basal-body',tube,basal,'r04-onl')
}

export function inner(b:Builder,kind:Kind,x:number,low:number,high:number) {
  const {T,shell,batch,mesh,sphere,small}=b, sid=ids.inner
  const r=kind==='rod'?1.13:2.72, h=high-low, mid=low+h*.43
  shell(sid,'myoid',x,[[0,low],[r*.4,low],[r*.48,low+h*.12],[r*.65,mid-.4],[r*.71,mid],[0,mid]],CLEAR)
  shell(sid,'ellipsoid',x,[[0,mid],[r*.71,mid],[r*.93,mid+1.2],[r,mid+h*.28],[r*.86,high-1.3],[r*.37,high],[0,high]],CLEAR)
  const mitos:Spec[]=[], cristae:Spec[]=[]
  const rows=3, per=kind==='rod'?5:9
  for(let row=0;row<rows;row++) for(let i=0;i<per;i++){
    const a=(i+.27*row)*Math.PI*2/per
    const radius=r*(row===2?.47:.60)
    const at:V3=[x+radius*Math.cos(a),mid+2.5+row*(h*.14),radius*Math.sin(a)]
    const w=r*(kind==='rod'?.22:.19), l=h*(.089+((i+row)%3)*.006)
    mitos.push({at,size:[w,l,w*.87],tone:.9+((i+row)%3)*.05})
    for(let j=-4;j<=4;j++){
      const edge=Math.sqrt(1-(j/5)**2)
      cristae.push({at:[at[0],at[1]+j*l*.18,at[2]],size:[w*.79*edge,l*.045,w*.7*edge],angle:(j%2)*.045})
    }
  }
  batch(sid,'mitochondria',sphere,mitos,'m-ciliaris',CLEAR)
  // Thin flattened cristae are inside the translucent mitochondrial envelope.
  const lamella=small.clone()
  const lp=lamella.attributes.position
  for(let i=0;i<lp.count;i++) lp.setY(i,lp.getY(i)+.65*lp.getX(i)**2)
  lamella.computeVertexNormals()
  batch(sid,'cristae',lamella,cristae,'m-ciliaris')
  if(kind==='cone') mesh(sid,'lipid',sphere,[x,high-2.9,0],[.65,.86,.65],.82,'lens',true)
  // Rough ER: bent flattened sacs, with a separate ribosome batch.
  const er:Spec[]=[], dots:Spec[]=[], golgi:Spec[]=[]
  for(let i=0;i<7;i++){
    const y=low+h*.12+i*h*.026, ox=Math.sin(i*.8)*r*.12
    er.push({at:[x+ox,y,-.13*r],size:[r*.47,.11,r*.30],angle:.12*Math.sin(i)})
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      dots.push({at:[x+ox+r*.37*Math.cos(a),y+.10,-.13*r+r*.23*Math.sin(a)],size:[.045,.045,.045]})
    }
  }
  batch(sid,'er',sphere,er,'connecting-cilium')
  batch(sid,'er',small,dots,'r04-onl')
  const crescent=new T.SphereGeometry(1,16,10)
  const cp=crescent.attributes.position
  for(let i=0;i<cp.count;i++){
    const xx=cp.getX(i), zz=cp.getZ(i)
    cp.setXYZ(i,xx,cp.getY(i)*.15,zz*.30+.60*xx*xx)
  }
  crescent.computeVertexNormals()
  for(let i=0;i<5;i++){
    golgi.push({at:[x+r*.13,mid-1.65+i*.26,r*.2],size:[r*(.26+i*.025),.65,r*(.22+i*.025)]})
  }
  batch(sid,'golgi',crescent,golgi,'photoreceptor-synapse')
}

export function soma(b:Builder,kind:Kind,x:number,y:number,r:number,h:number) {
  const {mesh,batch,sphere,smooth,small}=b, sid=ids.soma
  mesh(sid,'perikaryon',smooth,[x,y,0],[r,h,r*.93],CLEAR,kind)
  mesh(sid,'nuclear-envelope',smooth,[x,y,0],[r*.88,h*.85,r*.82],CLEAR,sid,true)
  const granules:Spec[]=[]
  const n=kind==='rod'?92:46
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,a=i*2.399963, v=2*f-1, rr=Math.sqrt(1-v*v)
    const shell=i%3===0?.49:.77
    const scale=r*(kind==='rod'?.13:.085)*(1+.15*Math.sin(i*7))
    granules.push({at:[x+r*rr*Math.cos(a)*shell,y+h*v*shell,r*rr*Math.sin(a)*shell],size:[scale,scale*.85,scale*.95],tone:.65+(i%4)*.08})
  }
  batch(sid,'chromatin',small,granules)
  mesh(sid,'nucleolus',sphere,[x-r*.16,y+h*.09,r*.06],[r*.21,r*.22,r*.21],1,sid,true)
}

export function synapse(b:Builder,kind:Kind,x:number,top:number,base:number) {
  const {T,shell,batch,mesh,sphere,small}=b,sid=ids.synapse
  const r=kind==='rod'?1.5:4, height=kind==='rod'?2.8:3.5
  const neck=kind==='rod'?.34:.68
  shell(sid,'axon',x,[[0,base+height-.15],[neck,base+height-.15],[neck*.87,top],[0,top]],.85)
  // An invaginated base, rounded rod terminal and broad, flattened cone footplate.
  shell(sid,kind==='rod'?'spherule':'pedicle',x,
    [[0,base+.65],[r*.22,base+.62],[r*.36,base+.10],[r*.70,base],[r*.93,base+.35],[r,base+height*.48],[r*.85,base+height*.73],[neck*1.25,base+height],[0,base+height]],CLEAR)
  const ribbons:Spec[]=[], vesicles:Spec[]=[]
  const n=kind==='rod'?1:5
  for(let k=0;k<n;k++){
    const a=k*Math.PI*2/n, dr=kind==='rod'?0:r*.49
    const cx=x+dr*Math.cos(a), cz=dr*Math.sin(a), cy=base+.82
    ribbons.push({at:[cx,cy,cz],size:[.42,.50,.11],angle:.12*Math.cos(a)})
    for(let j=0;j<32;j++){
      const t=j*2.399963, rad=.25+.065*(j%5)
      vesicles.push({at:[cx+rad*Math.cos(t),cy+.11+(j%6)*.15,cz+rad*Math.sin(t)],size:[.075,.075,.075],tone:.8+(j%3)*.1})
    }
  }
  batch(sid,'ribbon',sphere,ribbons,'r04-onl')
  batch(sid,'vesicles',small,vesicles,'connecting-cilium')
  // Presynaptic membrane densities at the base of each ribbon.
  for(const {at} of ribbons) mesh(sid,'ribbon',new T.BoxGeometry(.53,.09,.28),[at[0],at[1]-.49,at[2]],[1,1,1],1,'r04-onl',true)
}

export function buildSegment(b:Builder,kind:Kind,segment:Segment,x:number) {
  const l=layout[kind]
  switch(segment){
    case 'outer': return outer(b,kind,x,l.base,l.tip,l.radius)
    case 'cilium': return cilium(b,x,l.base)
    case 'inner': return inner(b,kind,x,l.innerBase,l.base-1.2)
    case 'soma': return soma(b,kind,x,l.somaY,l.somaR,l.somaH)
    case 'synapse': return synapse(b,kind,x,l.somaY-l.somaH+.25,l.terminalY)
  }
}
/** In a side-by-side model the body of each cell carries its own name, so the two can be told apart while it turns. */
const bodies: Partial<Record<Segment, [string, CellPart, CellPart]>> = {
  inner: ['ellipsoid', part('ellipsoid-rod', 'Tayoqcha ellipsoidi', 'Ellipsoideum bacilli', 'Rod ellipsoid'), part('ellipsoid-cone', 'Kolbacha ellipsoidi', 'Ellipsoideum coni', 'Cone ellipsoid')],
  soma: ['perikaryon', part('perikaryon-rod', 'Tayoqcha perikarioni', 'Perikaryon bacilli', 'Rod perikaryon'), part('perikaryon-cone', 'Kolbacha perikarioni', 'Perikaryon coni', 'Cone perikaryon')],
}
export function modelParts(kind:Kind, segments:Segment[]) {
  return segments.flatMap(s=>partSets[s].filter(p=>!(kind==='rod' && ['folds','lipid','pedicle'].includes(p.id)) && !(kind==='cone' && ['discs','membrane','spherule'].includes(p.id))))
}
export function makeModel(sid:string,title:CellModel['title'],size:string,kind:Kind,segments:Segment[],compare=false):CellModel {
  const parts=compare ? [...new Map([...modelParts('rod',segments),...modelParts('cone',segments)].map(p=>[p.id,p])).values()].flatMap(p=>{
    const own=segments.map(s=>bodies[s]).find(b=>b?.[0]===p.id)
    return own ? [own[1],own[2]] : [p]
  }) : modelParts(kind,segments)
  return {sid,title,size,parts,build(ctx){
    const group=new ctx.THREE.Group()
    ctx.root.add(group)
    const b=builder(ctx,group)
    for(const s of segments){
      buildSegment(b,kind,s,compare?-5:0)
      if(!compare) continue
      const rodMeshes=group.children.length
      buildSegment(b,'cone',s,5)
      const body=bodies[s]
      group.children.forEach((o,i)=>{
        if(body && o.userData.part===body[0]) o.userData.part=body[i<rodMeshes?1:2].id
      })
    }
    group.updateMatrixWorld(true)
    const box=new ctx.THREE.Box3().setFromObject(group), center=box.getCenter(new ctx.THREE.Vector3()), extent=box.getSize(new ctx.THREE.Vector3())
    const scale=100/Math.max(extent.x,extent.y,extent.z)
    group.scale.setScalar(scale)
    group.position.copy(center.multiplyScalar(-scale))
  }}
}
