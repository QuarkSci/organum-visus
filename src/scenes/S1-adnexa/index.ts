import type { SceneModule } from '@/contract'
import { buildAdnexaCells } from './cells'
import { LID_HALF_Z, xConjPost, xSkinIn, xSkinOut, xTarsusAnt, xTarsusPost } from './geometry'
import { buildLacrimalSystem } from './lacrimal'
import { buildLid } from './lid'

// Layer brackets along the superior-front sagittal edge (y = 6, z = LID_HALF_Z) ordered anterior → posterior.
const by = 6
const bz = LID_HALF_Z
const x0 = xSkinOut(by, bz)
const x1 = xSkinIn(by, bz)
const x2 = xTarsusAnt(by, bz)
const x3 = xTarsusPost(by, bz)
const x4 = xConjPost(by, bz)

const scene: SceneModule = {
  id: 'S1-adnexa',
  title: { uz: 'Qovoq va ko‘z yoshi apparati', en: 'Eyelid and lacrimal apparatus', la: 'Adnexa oculi' },
  scale: '1 birlik = 0.1 mm',
  frame: { position: [6, 14, 240], target: [2, -1, 0] },
  layers: [
    { sid: 'palpebra-skin', a: [x0, by + 40, bz], b: [x1, by + 40, bz] },
    { sid: 'm-orbicularis', a: [x1, by + 40, bz], b: [x2, by + 40, bz] },
    { sid: 'tarsus', a: [x2, by + 40, bz], b: [x3, by + 40, bz] },
    { sid: 'conjunctiva', a: [x3, by + 40, bz], b: [x4, by + 40, bz] },
  ],
  explode: {
    'palpebra-skin': [-18, 0, 0],
    'm-orbicularis': [-8, 0, 0],
    tarsus: [10, 0, 0],
    meibomian: [10, 0, 0],
    conjunctiva: [22, 0, 0],
    'm-levator': [3, 9, 0],
    cilia: [-13, 0, 0],
    zeis: [-12, 0, 0],
    moll: [-10, 0, 0],
  },
  build(ctx) {
    buildLid(ctx)
    buildLacrimalSystem(ctx)
    buildAdnexaCells(ctx)
  },
}

export default scene
