import * as T from 'three'
import { useOV } from '@/store/useOV'
import type { SceneCtx, SceneModule } from '@/contract'
import { buildIris, disposeIris, irisLayers, irisAnimating, pupilAnimations, updateIris } from './iris'

import { buildCiliaryBody, ciliaryLayers, buildContext, contextLayers } from './sections'

let active: SceneCtx | undefined
let wasAnimated = false
const bounds = new T.Box3(),
  local = new T.Box3()
// The engine caches rest bounds; a changing pupil can extend beyond that box.
// Remap the active cut to the live geometry while moving, then restore its rest extent.
function updateCut() {
  if (!active) return
  const clip = useOV.getState().clip
  if (!clip.on) return
  bounds.makeEmpty()
  for (const o of active.root.children) {
    const m = o as T.Mesh
    if (!m.isMesh) continue
    const im = m as T.InstancedMesh
    const source = im.isInstancedMesh ? im : m.geometry
    if (!source.boundingBox) source.computeBoundingBox()
    m.updateWorldMatrix(true, false)
    if (source.boundingBox) bounds.union(local.copy(source.boundingBox).applyMatrix4(m.matrixWorld))
  }
  const axis = clip.axis
  const mid = (bounds.min[axis] + bounds.max[axis]) / 2
  const half = (bounds.max[axis] - bounds.min[axis]) / 2
  active.clipPlanes[0].constant = (clip.flip ? -1 : 1) * (mid + 1.02 * clip.pos * half)
}
const scene: SceneModule = {
  id: 'S1-uvea',
  title: { uz: 'Tomirli parda · uvea', en: 'Uvea', la: 'Tunica vasculosa bulbi' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [235, 145, 1520], target: [20, -200, 0] },
  animations: pupilAnimations,
  layers: [...irisLayers, ...ciliaryLayers, ...contextLayers],
  explode: {
    'iris-ant-epi': [0, 35, 0],
    'iris-ext-limit': [0, 25, 0],
    'iris-vasc': [0, 10, 0],
    'm-sphincter-pupillae': [0, 10, 0],
    'iris-int-limit': [0, -10, 0],
    'm-dilatator-pupillae': [0, -20, 0],
    'iris-pig-epi': [0, -30, 0],
    'ciliary-supra': [18, 12, 0],
    'm-ciliaris-merid': [10, 6, 0],
    'm-ciliaris-circ': [-10, -6, 0],
    'ciliary-stroma': [-20, -12, 0],
    'ciliary-basal': [-28, -20, 0],
    'ciliary-pig-epi': [-36, -26, 0],
    'ciliary-npe': [-44, -32, 0],
  },
  zoomTo: { zonula: 'S1-lens', choroidea: 'S1-wall' },
  build(ctx) {
    active = ctx
    buildIris(ctx)
    buildCiliaryBody(ctx)
    buildContext(ctx)
  },
  update(dt) {
    updateIris(dt)
    const moving = irisAnimating()
    if (moving || wasAnimated) updateCut()
    wasAnimated = moving
  },
  dispose() {
    disposeIris()
    active = undefined
    wasAnimated = false
  },
}
export default scene
