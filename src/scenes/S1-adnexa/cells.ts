import * as THREE from 'three'
import type { SceneCtx } from '@/contract'
import { mulberry32, scatter2D } from '@/engine/organic'
import { LID_HALF_Z, xConjPost, xSkinOut, xTarsusAnt, xTarsusPost } from './geometry'
import type { LacrimalAcinusCell } from './lacrimal'
import type { LidAnatomy } from './lid'

type V3 = [number, number, number]
type Cell = { at: V3; size: V3; angle?: number; tone?: number }
type Pair = { bodies: Cell[]; nuclei: Cell[] }

function pair(): Pair { return { bodies: [], nuclei: [] } }

function batch(ctx:SceneCtx,sid:string,geo:THREE.BufferGeometry,specs:Cell[],opacity=1,stain=sid,kind='body') {
  if(!specs.length) return
  const mesh=new THREE.InstancedMesh(geo,ctx.material(stain,{opacity}),specs.length)
  const o=new THREE.Object3D(),color=new THREE.Color()
  specs.forEach((s,i)=>{
    o.position.set(...s.at);o.scale.set(...s.size);o.rotation.z=s.angle??0;o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix)
    const t=s.tone??1;mesh.setColorAt(i,color.setRGB(t,t,t))
  })
  mesh.instanceMatrix.needsUpdate=true
  mesh.userData.sid=sid;mesh.userData.cellLayer=true
  mesh.userData.adnexaDetail=kind
  if(stain!==sid)mesh.userData.stain=stain
  ctx.root.add(mesh)
}

/**
 * Local 0.3 × 0.3 mm inspection windows at the central cut and the exposed
 * sagittal edge. All dimensions in scene units (1 = 100 µm), not a global
 * grid of giant nuclei. Individual cells become readable by zooming in.
 */
export function buildAdnexaCells(ctx:SceneCtx,lid:LidAnatomy,_lacCells:LacrimalAcinusCell[]) {
  const random=mulberry32(1102)
  const jitter=()=>.85+random()*.3
  const cellGeo=new THREE.SphereGeometry(1,8,5)
  const nucleusGeo=new THREE.SphereGeometry(1,8,4)
  const dotGeo=new THREE.SphereGeometry(1,6,4)
  const skin=pair(),conj=pair(),goblet=pair(),muscle=pair(),tarsus=pair(),meib=pair(),lac=pair()
  const lipids:Cell[]=[],mucin:Cell[]=[],serousGranules:Cell[]=[],lacLumens:Cell[]=[],myo:Cell[]=[]
  // Sparse z rows follow actual organ surfaces; two cross-sectional patches.
  for(const z0 of [0,LID_HALF_Z-.12]){
    for(const [dy,dz] of scatter2D({w:3,d:z0===0?.44:.24,minDist:.14,seed:z0===0?1103:1104})){
      const y=8+dy,z=z0+dz*.6
      const scale=jitter()
      for(let row=0;row<2;row++){
        const x=xSkinOut(y,z)+.065+row*.13
        skin.bodies.push({at:[x,y,z],size:[.065*scale,.082*scale,.081*scale],angle:(random()-.5)*.15})
        skin.nuclei.push({at:[x,y,z],size:[.038,.047,.044],tone:.55})
        const xp=xConjPost(y,z)-.09-row*.17
        if(row===0 && random()<.18){
          goblet.bodies.push({at:[xp-.045,y,z],size:[.14,.08,.08],angle:0})
          goblet.nuclei.push({at:[xp-.12,y,z],size:[.043,.041,.043],tone:.55})
          mucin.push({at:[xp+.015,y,z],size:[.058,.052,.052]})
        } else {
          conj.bodies.push({at:[xp,y,z],size:[.085*scale,.079*scale,.078*scale],angle:(random()-.5)*.1})
          conj.nuclei.push({at:[xp-.018,y,z],size:[.038,.043,.043],tone:.55})
        }
      }
    }
    // Flattened tarsal fibroblasts within the same window.
    for(const [dy,dz] of scatter2D({w:3,d:.35,minDist:.25,seed:z0===0?1105:1106})){
      const y=8+dy,z=z0+dz*.55,x=(xTarsusAnt(y,z)+xTarsusPost(y,z))/2-3
      tarsus.bodies.push({at:[x,y,z],size:[.06,.22*jitter(),.045],angle:(random()-.5)*.5})
      tarsus.nuclei.push({at:[x,y,z],size:[.035,.09,.025],tone:.55})
    }
  }
  // A few skeletal fibres in the existing orbicularis fascicles, near the cut.
  const chosen=lid.fascicles.filter(f=>Math.abs(f.y-8)<10).slice(0,3)
  for(const f of chosen)for(const z of [0,LID_HALF_Z-.18]){
    for(let k=0;k<5;k++){
      const a=k*Math.PI*2/5,x=f.x+Math.cos(a)*f.rx*.58,y=f.y+Math.sin(a)*f.ry*.58
      muscle.bodies.push({at:[x,y,z],size:[.19,.19,.27],angle:f.angle})
      muscle.nuclei.push({at:[x+.15*Math.cos(a),y+.15*Math.sin(a),z],size:[.047,.045,.09],tone:.55})
    }
  }
  // Select physically intersected Meibomian acini around the same Y region.
  for(const targetZ of [0,LID_HALF_Z]){
    const candidates=lid.meibAcini.filter(a=>Math.abs(a.z-targetZ)<.55).sort((a,b)=>Math.abs(a.y-8)-Math.abs(b.y-8)).slice(0,2)
    for(const ac of candidates){
      const z=targetZ===0?0:LID_HALF_Z-.09
      for(const [dx,dy] of scatter2D({w:Math.min(2.05,ac.rx*1.45),d:Math.min(1.9,ac.ry*1.45),minDist:.29,seed:Math.round(ac.y*100)+4000})){
        if((dx/ac.rx)**2+(dy/ac.ry)**2+((z-ac.z)/ac.rz)**2>.52)continue
        const x=ac.x+dx,y=ac.y+dy
        const s=.13*jitter()
        meib.bodies.push({at:[x,y,z],size:[s,s,s*.9]})
        meib.nuclei.push({at:[x-.04,y-.035,z],size:[.044,.047,.043],tone:.52})
        for(const sign of [-1,1])lipids.push({at:[x+.045,y+sign*.054,z+.045],size:[.054,.051,.051]})
      }
    }
  }
  // Actual-size serous microacini in a small window of the interlobular stroma.
  // The scene's existing larger acinar arrangement remains as a gross overview.
  for(const z of [0,9.85]){
    for(const [dx,dy] of scatter2D({w:2.6,d:2.6,minDist:.58,seed:z===0?1107:1108})){
      const x=35+dx,y=28.5+dy
      lacLumens.push({at:[x,y,z],size:[.05,.05,.055]})
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
        const cx=x+.145*c,cy=y+.145*s
        lac.bodies.push({at:[cx,cy,z],size:[.11,.079,.105],angle:a})
        lac.nuclei.push({at:[x+.192*c,y+.192*s,z],size:[.037,.039,.042],tone:.55})
        serousGranules.push({at:[x+.10*c,y+.10*s,z+.045],size:[.032,.032,.031]})
        if(i%2===0)myo.push({at:[x+.25*c,y+.25*s,z],size:[.027,.085,.047],angle:a})
      }
    }
  }
  // Existing eosinophilic cytoplasm tint contrasts with each structure's own
  // nuclear stain in the actual section cap (no new registry IDs).
  function draw(sid:string,p:Pair,kind:string,cytoplasm=sid) {
    batch(ctx,sid,cellGeo,p.bodies,.58,cytoplasm,kind)
    batch(ctx,sid,nucleusGeo,p.nuclei,1,sid,kind+'-nucleus')
  }
  draw('palpebra-skin',skin,'skin','palpebra')
  draw('conjunctiva',conj,'epithelium','palpebra')
  draw('conjunctiva',goblet,'goblet','palpebra')
  draw('m-orbicularis',muscle,'muscle')
  draw('tarsus',tarsus,'fibroblast')
  draw('meibomian',meib,'sebocyte','palpebra')
  draw('glandula-lacrimalis',lac,'serous','palpebra')
  batch(ctx,'meibomian',dotGeo,lipids,.85,'lens','lipid')
  batch(ctx,'conjunctiva',dotGeo,mucin,.8,'camera-anterior','mucin')
  batch(ctx,'glandula-lacrimalis',dotGeo,serousGranules,.85,'lens','secretory-granule')
  batch(ctx,'glandula-lacrimalis',dotGeo,lacLumens,.65,'camera-anterior','lumen')
  batch(ctx,'glandula-lacrimalis',nucleusGeo,myo,.65,'m-ciliaris','myoepithelial')
}
