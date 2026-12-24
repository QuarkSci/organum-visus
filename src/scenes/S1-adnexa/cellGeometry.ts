// Closed, labelled geometry shared by the new CellViewer models.
import type { CellCtx, CellModel, CellPart, L10n } from '@/contract'
import type * as THREE from 'three'
import { closedTube } from './geometry'
import { mulberry32 } from '@/engine/organic'

type V3 = [number, number, number]
type Spec = { at: V3; scale: V3; angle?: number; tone?: number }
export const part = (id: string, uz: string, la: string, en: string): CellPart => ({ id, name: { uz, la, en } })
export function primitives(ctx: CellCtx, sid: string, root: THREE.Group) {
  const T = ctx.THREE
  const sph = new T.SphereGeometry(1, 28, 18)
  const tiny = new T.SphereGeometry(1, 12, 8)
  const tag = (m: THREE.Mesh, id: string) => {
    m.userData.sid = sid; m.userData.part = id; root.add(m); return m
  }
  function mesh(id: string, g: THREE.BufferGeometry, at: V3 = [0,0,0], scale: V3 = [1,1,1], opacity = 1, stain = sid) {
    const m = new T.Mesh(g, ctx.material(stain, { opacity }))
    m.position.set(...at); m.scale.set(...scale)
    if (stain!==sid) m.userData.stain=stain
    return tag(m,id)
  }
  function ball(id: string, at: V3, size: V3, opacity = 1, stain = sid) {
    return mesh(id,sph,at,size,opacity,stain)
  }
  function batch(id: string, specs: Spec[], stain = sid, opacity = 1, geo: THREE.BufferGeometry = tiny) {
    const m = new T.InstancedMesh(geo,ctx.material(stain,{opacity}),specs.length)
    const o=new T.Object3D(), c=new T.Color()
    specs.forEach((s,i)=>{
      o.position.set(...s.at); o.scale.set(...s.scale); o.rotation.z=s.angle??0; o.updateMatrix()
      m.setMatrixAt(i,o.matrix); const tone=s.tone??1; m.setColorAt(i,c.setRGB(tone,tone,tone))
    })
    m.instanceMatrix.needsUpdate=true
    if(stain!==sid) m.userData.stain=stain
    return tag(m,id)
  }
  function profile(id: string, profile: [number,number][], at: V3=[0,0,0], opacity=1, stain=sid) {
    return mesh(id,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),at,[1,1,1],opacity,stain)
  }
  function tube(id: string, points: V3[], radius: number | ((t:number)=>number), stain=sid, opacity=1) {
    return mesh(id,closedTube(points,radius,20,10),[0,0,0],[1,1,1],opacity,stain)
  }
  return {T,root,sid,mesh,ball,batch,profile,tube,sph,tiny}
}
type P = ReturnType<typeof primitives>

export function cellModel(sid:string,title:L10n,size:string,parts:CellPart[],build:(p:P)=>void):CellModel {
  return {sid,title,size,parts,build(ctx){
    const group = new ctx.THREE.Group(); ctx.root.add(group)
    build(primitives(ctx,sid,group))
    group.updateMatrixWorld(true)
    const box=new ctx.THREE.Box3().setFromObject(group)
    const extent=box.getSize(new ctx.THREE.Vector3())
    const scale=100/Math.max(extent.x,extent.y,extent.z)
    group.scale.setScalar(scale)
    group.position.copy(box.getCenter(new ctx.THREE.Vector3()).multiplyScalar(-scale))
  }}
}
const nucleus = part('nucleus','Yadro','Nucleus','Nucleus')
const chromatin = part('chromatin','Xromatin','Chromatinum','Chromatin')
const fibers = part('filaments','Qisqaruvchi filamentlar','Myofilamenta contractilia','Contractile filaments')
function nuclear(p:P,at:V3,size:V3,id='nucleus',chromId?:string) {
  p.ball(id,at,size,.62)
  if(chromId){
    const specs:Spec[]=[]
    for(let i=0;i<17;i++){
      const a=i*2.399963, y=(i/16*2-1)*.7, r=Math.sqrt(1-y*y)*.67
      const d=Math.min(...size)*.18
      specs.push({at:[at[0]+Math.cos(a)*r*size[0],at[1]+y*size[1],at[2]+Math.sin(a)*r*size[2]],scale:[d,d,d],tone:.63})
    }
    p.batch(chromId,specs)
  }
}

export function smoothMuscle(sid:string,title:L10n,direction:'merid'|'radial'|'circ'|'sphincter'):CellModel {
  return cellModel(sid,title,'',[
    part('body','Duksimon silliq miotsit','Myocytus fusiformis','Spindle-shaped smooth myocyte'),nucleus,chromatin,fibers,
    part('dense','Zich tanachalar','Corpora densa','Dense bodies'),
  ],p=>{
    // Tapered spindle, no striations. Local Y is the cell's contraction axis.
    p.profile('body',[[0,-50],[1,-47],[2.4,-37],[4.2,-22],[5.6,-7],[5.9,1],[5.3,13],[3.9,29],[1.8,44],[0,50]],[0,0,0],.55)
    nuclear(p,[0,0,0],[3,13,3],'nucleus','chromatin')
    const dense:Spec[]=[]
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7, x=Math.cos(a),z=Math.sin(a)
      p.tube('filaments',[[x*.6,-44,z*.6],[x*2.4,-26,z*2.4],[x*4,0,z*4],[x*2.4,26,z*2.4],[x*.6,44,z*.6]],.65)
      for(const y of [-27,-14,15,28]) dense.push({at:[x*(Math.abs(y)>20?2.2:3.7),y,z*(Math.abs(y)>20?2.2:3.7)],scale:[.85,1.7,.85],tone:.58})
    }
    p.batch('dense',dense)
    // Preserve anatomical directions in the fixed CellViewer coordinates:
    // Y meridional, oblique XY radial, Z circumferential (sphincter: tangent X).
    if(direction==='radial') p.root.rotation.z=-Math.PI*.31
    if(direction==='circ') p.root.rotation.x=Math.PI/2
    if(direction==='sphincter') p.root.rotation.z=Math.PI/2
    // Bake orientation into children before normalizing the group's bounding box.
    p.root.updateMatrix()
    for(const child of p.root.children) child.applyMatrix4(p.root.matrix)
    p.root.rotation.set(0,0,0)
  })
}

export const limbalStem=cellModel('limbal-stem',{uz:'Limbning ildiz hujayrasi',la:'Cellula progenitrix limbi',en:'Limbal epithelial stem cell'},'≤ 12 mkm',[
  part('body','Bazal hujayra tanasi','Corpus cellulare basale','Basal cell body'),nucleus,chromatin,
  part('basal','Bazal birikish yuzasi','Superficies basalis','Basal attachment surface'),
  part('junctions','Hujayralararo tutashuvlar','Junctiones intercellulares','Cell junctions'),
],p=>{
  p.profile('body',[[0,-46],[24,-46],[31,-38],[34,-20],[35,9],[30,34],[19,44],[0,46]],[0,0,0],.56)
  nuclear(p,[0,-2,0],[24,31,23],'nucleus','chromatin')
  p.ball('basal',[0,-43,0],[24,3,23],1)
  const a:Spec[]=[]
  for(let i=0;i<8;i++){const t=i*Math.PI/4;a.push({at:[33*Math.cos(t),0,33*Math.sin(t)],scale:[3,4,3]})}
  p.batch('junctions',a)
})

export const irisMelanocyte=cellModel('melanocyte-iris',{uz:'Rangdor parda melanotsiti',la:'Melanocytus iridis',en:'Iris stromal melanocyte'},'',[
  part('body','O‘simtali melanotsit tanasi','Corpus melanocyti','Melanocyte soma'),nucleus,
  part('processes','Tarmoqlangan o‘simtalar','Processus dendritici','Branched processes'),
  part('pigment','Melanosomalar','Melanosomata','Melanosomes'),
],p=>{
  p.ball('body',[0,0,0],[19,10,17],.55)
  nuclear(p,[0,0,0],[10,6,9])
  const seeds:Spec[]=[],rnd=mulberry32(1101)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5, c=Math.cos(a),s=Math.sin(a),dy=(i%2-.5)*6
    const end:V3=[c*49,dy,s*49]
    p.tube('processes',[[c*13,0,s*13],[c*29,dy*.7,s*29],end],t=>4*(1-.72*t),p.sid,.64)
    p.tube('processes',[[c*28,dy*.7,s*28],[c*37-s*8,dy+2,s*37+c*8],[c*45-s*11,dy+5,s*45+c*11]],t=>2*(1-.68*t),p.sid,.64)
    for(let k=0;k<5;k++) seeds.push({at:[c*(17+k*5),dy*k/6,s*(17+k*5)],scale:[1.8,2.5,1.8],tone:.38})
  }
  for(let i=0;i<26;i++){
    const a=rnd()*Math.PI*2,r=11+rnd()*5
    seeds.push({at:[r*Math.cos(a),(rnd()-.5)*8,r*Math.sin(a)],scale:[2,2.7,1.8],tone:.4})
  }
  p.batch('pigment',seeds)
})

export const capillary=cellModel('process-capillary',{uz:'Fenestrali siliar kapillyar',la:'Vas capillare fenestratum processus ciliaris',en:'Fenestrated ciliary-process capillary'},'',[
  part('wall','Fenestrali endoteliy devori','Paries endothelii fenestrati','Fenestrated endothelial wall'),
  part('nucleus','Endoteliotsit yadrosi','Nucleus endotheliocyti','Endothelial nucleus'),
  part('pores','Fenestralar va diafragmalar','Fenestrae et diaphragmata','Fenestrae and diaphragms'),
  part('basement','Bazal plastinka','Lamina basalis','Basal lamina'),
  part('erythrocytes','Kapillyar ichidagi eritrotsitlar','Erythrocyti intravasales','Intraluminal erythrocytes'),
],p=>{
  const T=p.T
  const r=22, width=r*4.45
  // A tessellated sheet with real through-holes, bent into a cylindrical sector.
  // Neighbouring tiles share welded boundary positions; only exterior and pore
  // boundaries get thickness faces. This avoids long chord triangles.
  const pores:V3[]=[], vertices:number[]=[]
  type XY=[number,number]
  const nx=6,ny=7,dx=width/nx,dy=98/ny
  function v(q:XY,z:number):V3{
    const a=q[0]/r,rr=r+z
    return [rr*Math.sin(a),q[1],-rr*Math.cos(a)]
  }
  // Bending is orientation reversing, so reverse every source-space triangle.
  function tri(a:V3,b:V3,c:V3){vertices.push(...a,...c,...b)}
  function quad(a:V3,b:V3,c:V3,d:V3){tri(a,b,c);tri(a,c,d)}
  for(let iy=0;iy<ny;iy++) for(let ix=0;ix<nx;ix++){
    const x0=-width/2+ix*dx,y0=-49+iy*dy,xc=x0+dx/2,yc=y0+dy/2
    const outside:XY[]=[]
    for(let k=0;k<4;k++)outside.push([x0+k*dx/4,y0])
    for(let k=0;k<4;k++)outside.push([x0+dx,y0+k*dy/4])
    for(let k=0;k<4;k++)outside.push([x0+dx-k*dx/4,y0+dy])
    for(let k=0;k<4;k++)outside.push([x0,y0+dy-k*dy/4])
    const perforated=!(Math.abs(xc+20)<14 && Math.abs(yc)<14)
    const inside:XY[]=outside.map(([x,y])=>{
      const a=Math.atan2(y-yc,x-xc)
      return [xc+2.5*Math.cos(a),yc+2.5*Math.sin(a)]
    })
    if(perforated)pores.push([xc,yc,0])
    for(let k=0;k<16;k++){
      const j=(k+1)%16,a=outside[k],b=outside[j]
      if(perforated){
        const c=inside[j],d=inside[k]
        quad(v(a,2),v(b,2),v(c,2),v(d,2))
        quad(v(d,0),v(c,0),v(b,0),v(a,0))
        quad(v(d,0),v(d,2),v(c,2),v(c,0))
      }else{
        tri(v(a,2),v(b,2),v([xc,yc],2))
        tri(v(b,0),v(a,0),v([xc,yc],0))
      }
      const side=Math.floor(k/4)
      if((side===0&&iy===0)||(side===1&&ix===nx-1)||(side===2&&iy===ny-1)||(side===3&&ix===0))
        quad(v(a,0),v(b,0),v(b,2),v(a,2))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals()
  p.mesh('wall',g,[0,0,0],[1,1,1],.72)
  for(const [x,y] of pores){
    const a=x/r
    const m=p.mesh('pores',new T.CylinderGeometry(2.38,2.38,.65,16),[Math.sin(a)*(r+.9),y,-Math.cos(a)*(r+.9)],[1,1,1],.55,'descemet')
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sin(a),0,-Math.cos(a)))
  }
  const a=-20/r
  const n=p.ball('nucleus',[Math.sin(a)*(r-2),0,-Math.cos(a)*(r-2)],[5,12,3])
  n.rotation.y=-a
  // Continuous, watertight thin cylindrical sector outside the endothelium.
  const basalVertices:number[]=[], indices:number[]=[]
  const segments=48, lo=-2.225, hi=2.225
  for(let i=0;i<=segments;i++){
    const a=lo+(hi-lo)*i/segments
    for(const [rr,y] of [[24.25,-49],[25,-49],[25,49],[24.25,49]])
      basalVertices.push(rr*Math.sin(a),y,-rr*Math.cos(a))
  }
  for(let i=0;i<segments;i++)for(let j=0;j<4;j++){
    const a=i*4+j,b=i*4+(j+1)%4,c=b+4,d=a+4
    indices.push(a,d,b,b,d,c)
  }
  indices.push(0,1,2,0,2,3)
  const end=segments*4
  indices.push(end,end+2,end+1,end,end+3,end+2)
  const basal=new T.BufferGeometry()
  for(let i=0;i<indices.length;i+=3) [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]]
  basal.setAttribute('position',new T.Float32BufferAttribute(basalVertices,3));basal.setIndex(indices);basal.computeVertexNormals()
  p.mesh('basement',basal,[0,0,0],[1,1,1],.56,'descemet')
  const rbc=new T.LatheGeometry([[0,-1.4],[4,-1.35],[8,-2.7],[11,-2.1],[12,0],[11,2.1],[8,2.7],[4,1.35],[0,1.4]].map(([a,b])=>new T.Vector2(a,b)),32)
  for(const [y,t] of [[-28,.18],[0,-.3],[27,.4]]){
    const m=p.mesh('erythrocytes',rbc,[0,y,0],[1,1,1],1,'process-capillary');m.rotation.z=t
  }
})

export const irisDilator=cellModel('m-dilatator-pupillae',{uz:'Qorachiq dilatatorining mioepitelial hujayrasi',la:'Cellula myoepithelialis m. dilatatoris pupillae',en:'Pupillary dilator myoepithelial cell'},'4–8 mkm (pars contractilis)',[
  part('body','Pigmentli epitelial tana','Corpus epitheliale pigmentosum','Pigmented epithelial body'),nucleus,
  part('process','Radial bazal qisqaruvchi o‘simta','Processus basalis radialis','Radial basal contractile process'),fibers,
  part('pigment','Melanosomalar','Melanosomata','Melanosomes'),
],p=>{
  p.profile('body',[[0,-3],[12,-3],[16,3],[17,15],[14,25],[0,28]],[-11,0,0],.57,'iris-pig-epi')
  nuclear(p,[-11,12,0],[9,9,9])
  const m=p.profile('process',[[0,-49],[3,-40],[5.5,-20],[6,5],[4,29],[0,49]],[0,-7,0],.56);m.rotation.z=-Math.PI/2
  for(let i=0;i<4;i++) p.tube('filaments',[[-41,-7,-2+i*1.4],[0,-7,-3+i*2],[41,-7,-2+i*1.4]],.72)
  const g:Spec[]=[]
  for(let i=0;i<23;i++){const a=i*2.399963;g.push({at:[-11+12*Math.cos(a),8+(i%5)*3,11*Math.sin(a)],scale:[1.6,2.1,1.6],tone:.44})}
  p.batch('pigment',g,'iris-pig-epi')
})

export const irisPigment=cellModel('iris-pig-epi',{uz:'Rangdor pardaning orqa pigment epiteliysi',la:'Epithelium pigmentosum posterius iridis',en:'Posterior iris pigment epithelium'},'',[
  part('body','Pigmentli epiteliy hujayrasi','Cellula epithelialis pigmentosa','Pigmented epithelial cell'),
  nucleus,part('pigment','Zich melanosomalar','Melanosomata densa','Dense melanosomes'),
  part('contacts','Yon tutashuvlar','Junctiones laterales','Lateral junctions'),
],p=>{
  p.profile('body',[[0,-44],[28,-44],[35,-36],[36,-14],[35,18],[30,40],[0,43]],[0,0,0],.56)
  nuclear(p,[0,-13,0],[18,21,17])
  const g:Spec[]=[]
  for(let i=0;i<46;i++){const a=i*2.399963,r=19+(i%3)*4;g.push({at:[r*Math.cos(a),-26+(i%9)*7,r*Math.sin(a)],scale:[2.5,3.6,2.5],tone:.35+(i%3)*.13})}
  p.batch('pigment',g)
  for(let i=0;i<6;i++){const a=i*Math.PI/3; p.ball('contacts',[33*Math.cos(a),5,33*Math.sin(a)],[3,8,3])}
})

export const meibomian=cellModel('meibomian',{uz:'Meybomiy bezi alveolasi',la:'Alveolus glandulae tarsalis',en:'Meibomian gland acinus'},'',[
  part('basal-cells','Meybomiy — bazal sebotsitlar','Meibomiana — sebocyti basales','Meibomian — basal sebocytes'),
  part('basal-nuclei','Bazal sebotsit yadrosi','Nucleus sebocyti basalis','Basal sebocyte nucleus'),
  part('mature','Meybomiy — yetilayotgan sebotsitlar','Meibomiana — sebocyti maturantes','Meibomian — maturing sebocytes'),
  part('mature-nuclei','Yetilayotgan sebotsit yadrosi','Nucleus sebocyti maturantis','Maturing sebocyte nucleus'),
  part('lipids','Yog‘ tomchilari','Guttae lipideae','Lipid droplets'),
  part('duct','Chiqaruv nayi','Ductus excretorius','Excretory duct'),
],p=>{
  // A cutaway acinus: peripheral basal cells, larger lipid-rich central sebocytes.
  const outer:Spec[]=[],basal:Spec[]=[],mature:Spec[]=[],nucs:Spec[]=[],lipids:Spec[]=[]
  for(let i=0;i<11;i++){
    const a=.12+i*Math.PI*1.82/10
    const x=38*Math.cos(a),y=34*Math.sin(a)+5
    if(y<-21 && Math.abs(x)<20) continue
    outer.push({at:[x,y,-4],scale:[7,7,8],angle:a,tone:.9})
    basal.push({at:[x,y,-1],scale:[4,4.3,4.2],tone:.65})
  }
  for(const [x,y,z] of [[-20,13,0],[0,26,0],[21,11,0],[-16,-10,0],[5,3,0],[17,-13,-2]]){
    mature.push({at:[x,y,z],scale:[13,13,11],tone:1})
    nucs.push({at:[x-4,y-3,z+2],scale:[4,4.5,4],tone:.63})
    for(let i=0;i<8;i++){
      const a=i*2.399963,r=4+(i%3)*2
      lipids.push({at:[x+r*Math.cos(a),y+r*Math.sin(a),z+3+(i%2)*3],scale:[3.2,3.2,3],tone:1})
    }
  }
  p.batch('basal-cells',outer,p.sid,.62,p.sph)
  p.batch('basal-nuclei',basal,p.sid,1,p.sph)
  p.batch('mature',mature,p.sid,.53,p.sph)
  p.batch('mature-nuclei',nucs,p.sid,1,p.sph)
  p.batch('lipids',lipids,'lens',.85)
  p.profile('duct',[[7,-45],[11,-45],[11,-20],[15,-16],[10,-16],[7,-20],[7,-45]],[0,0,0],.78)
})

export const conjunctiva=cellModel('conjunctiva',{uz:'Kon’yunktiva epiteliysi va qadahsimon hujayra',la:'Epithelium conjunctivae et cellula caliciformis',en:'Conjunctival epithelium and goblet cell'},'',[
  part('basal-cells','Kon’yunktiva — bazal hujayralar','Conjunctiva — cellulae basales','Conjunctiva — basal cells'),
  part('surface-cells','Kon’yunktiva — yuza hujayralari','Conjunctiva — cellulae superficiales','Conjunctiva — superficial cells'),
  part('epi-nuclei','Epiteliy hujayralari yadrolari','Nuclei cellularum epithelialium','Epithelial cell nuclei'),
  part('goblet','Qadahsimon hujayra tanasi','Cellula caliciformis','Goblet cell body'),
  part('goblet-nucleus','Qadahsimon hujayra bazal yadrosi','Nucleus basalis cellulae caliciformis','Goblet cell basal nucleus'),
  part('mucin','Qadahsimon hujayra mutsin donachalari','Granula mucini cellulae caliciformis','Goblet cell mucin granules'),
],p=>{
  const bas:Spec[]=[],surface:Spec[]=[],nuc:Spec[]=[]
  for(const x of [-39,-19,3,24,43]){
    bas.push({at:[x,-23,0],scale:[9,11,12],tone:.85})
    nuc.push({at:[x,-25,2],scale:[5,6,6],tone:.65})
    if(x!==3){
      surface.push({at:[x,0,0],scale:[10.3,13,12],tone:1})
      surface.push({at:[x,17,0],scale:[10.3,6,12],tone:1})
      nuc.push({at:[x,-1,2],scale:[5,6.5,6],tone:.65},{at:[x,17,2],scale:[6,2.8,5],tone:.65})
    }
  }
  p.batch('basal-cells',bas,p.sid,.6,p.sph)
  p.batch('surface-cells',surface,p.sid,.58,p.sph)
  p.batch('epi-nuclei',nuc,p.sid,1,p.sph)
  // Slender basal stem and swollen apical mucous theca, continuous with the surface.
  p.profile('goblet',[[0,-12],[5,-12],[7,-5],[9,4],[13,13],[14,20],[11,24],[0,25]],[3,0,0],.55)
  p.ball('goblet-nucleus',[3,-4,0],[5,6,5])
  const g:Spec[]=[]
  for(let i=0;i<23;i++){
    const a=i*2.399963,r=4+(i%3)*2.2
    g.push({at:[3+r*Math.cos(a),7+(i%6)*2.5,r*Math.sin(a)],scale:[2.4,2.6,2.4]})
  }
  p.batch('mucin',g,'camera-anterior',.8)
})

export const lacrimal=cellModel('glandula-lacrimalis',{uz:'Ko‘z yoshi bezining seroz atsinusi',la:'Acinus serosus glandulae lacrimalis',en:'Serous acinus of the lacrimal gland'},'',[
  part('serous','Seroz sekretor hujayralar','Cellulae secretoriae serosae','Serous secretory cells'),
  part('serous-nuclei','Seroz hujayralarning bazal yadrolari','Nuclei basales cellularum serosarum','Basal nuclei of serous cells'),
  part('granules','Seroz sekret donachalari','Granula secretoria serosa','Serous secretory granules'),
  part('myo','Savatsimon mioepitelial hujayra','Cellula myoepithelialis stellata','Basket myoepithelial cell'),
  part('myo-nucleus','Mioepitelial hujayra yadrosi','Nucleus cellulae myoepithelialis','Myoepithelial cell nucleus'),
  part('lumen','Atsinus bo‘shlig‘i','Lumen acini','Acinar lumen'),
],p=>{
  const T=p.T
  // Seven rounded pyramidal wedges; apical ends point at the narrow lumen.
  const wedge=new T.LatheGeometry([[0,-14],[4,-13],[6,-8],[10,3],[12,10],[11,15],[0,16]].map(([x,y])=>new T.Vector2(x,y)),28)
  const cells:Spec[]=[],nuc:Spec[]=[],g:Spec[]=[]
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7,c=Math.cos(a),s=Math.sin(a)
    cells.push({at:[24*c,24*s,0],scale:[1,1,1],angle:a-Math.PI/2})
    nuc.push({at:[34*c,34*s,3],scale:[5,6,5],angle:a})
    for(let j=0;j<6;j++){
      const t=(j-2.5)*2.6
      g.push({at:[(15+j%2*4)*c-t*s,(15+j%2*4)*s+t*c,3+(j%3)*2],scale:[2.3,2.3,2.3]})
    }
  }
  p.batch('serous',cells,p.sid,.6,wedge)
  p.batch('serous-nuclei',nuc,p.sid,1,p.sph)
  p.batch('granules',g,'lens',.85)
  p.ball('lumen',[0,0,0],[8,8,9],.6,'camera-anterior')
  // Flattened myoepithelial soma and branching basal arms around the acinus.
  p.ball('myo',[0,-40,0],[11,5,6],.65,'m-ciliaris')
  p.ball('myo-nucleus',[0,-40,2],[5,2.4,4])
  for(const sign of [-1,1]){
    p.tube('myo',[[sign*7,-40,0],[sign*27,-32,1],[sign*41,-11,1],[sign*39,10,0]],t=>2.4*(1-.55*t),'m-ciliaris',.75)
    p.tube('myo',[[sign*25,-34,0],[sign*28,-24,9],[sign*23,-18,12]],t=>2.1*(1-.6*t),'m-ciliaris',.75)
  }
})
