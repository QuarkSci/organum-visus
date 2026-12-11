import type { SceneModule } from '@/contract'
import { buildLid } from './lid'
import { buildLacrimalSystem } from './lacrimal'

const scene: SceneModule = {
  id: 'S1-adnexa',
  title: { uz: 'Qovoq va ko‘z yoshi apparati', en: 'Eyelid and lacrimal apparatus', la: 'Adnexa oculi' },
  scale: '1 birlik = 0.1 mm',
  frame: { position: [5, 15, 232], target: [-1, -1, 0] },
  explode: {
    'palpebra-skin': [-15, 0, 0],
    'm-orbicularis': [-7, 0, 0],
    tarsus: [10, 0, 0],
    meibomian: [10, 0, 0],
    conjunctiva: [22, 0, 0],
    'm-levator': [2, 8, 0],
    cilia: [-11, 0, 0],
    zeis: [-12, 0, 0],
    moll: [-10, 0, 0],
  },
  build(ctx) {
    buildLid(ctx)
    buildLacrimalSystem(ctx)
  },
}

export default scene
