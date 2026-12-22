import type { SceneModule } from '@/contract'
import { buildAdnexaCells } from './cells'
import { LID_HALF_Z, xConjPost, xSkinIn, xSkinOut, xTarsusAnt, xTarsusPost } from './geometry'
import { buildLacrimalSystem } from './lacrimal'
import { buildLid } from './lid'

// Layer brackets ordered 1→4 left-to-right (anterior→posterior) AND staggered top-to-bottom so
// leader lines stay purely horizontal and never cross each other.
const bz = LID_HALF_Z + 0.1
const mid = (a: number, b: number) => (a + b) * 0.5

const y1 = 30
const y2 = 14
const y3 = -2
const y4 = -18

const scene: SceneModule = {
  id: 'S1-adnexa',
  title: { uz: 'Qovoq va ko‘z yoshi apparati', en: 'Eyelid and lacrimal apparatus', la: 'Adnexa oculi' },
  scale: '1 birlik = 0.1 mm',
  frame: { position: [6, 14, 240], target: [2, -1, 0] },
  layers: [
    { sid: 'palpebra-skin', a: [mid(xSkinOut(y1, bz), xSkinIn(y1, bz)), y1 + 2, bz], b: [mid(xSkinOut(y1, bz), xSkinIn(y1, bz)), y1 - 2, bz] },
    { sid: 'm-orbicularis', a: [mid(xSkinIn(y2, bz), xTarsusAnt(y2, bz)), y2 + 2, bz], b: [mid(xSkinIn(y2, bz), xTarsusAnt(y2, bz)), y2 - 2, bz] },
    { sid: 'tarsus', a: [mid(xTarsusAnt(y3, bz), xTarsusPost(y3, bz)), y3 + 2, bz], b: [mid(xTarsusAnt(y3, bz), xTarsusPost(y3, bz)), y3 - 2, bz] },
    { sid: 'conjunctiva', a: [mid(xTarsusPost(y4, bz), xConjPost(y4, bz)), y4 + 2, bz], b: [mid(xTarsusPost(y4, bz), xConjPost(y4, bz)), y4 - 2, bz] },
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
    const lid = buildLid(ctx)
    const lacCells = buildLacrimalSystem(ctx)
    buildAdnexaCells(ctx, lid, lacCells)
  },
}

export default scene
