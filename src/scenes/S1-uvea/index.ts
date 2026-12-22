import type { SceneModule } from '@/contract'
import { buildIris, disposeIris, irisLayers, pupilAnimations, updateIris } from './iris'

import { buildCiliaryBody, ciliaryLayers } from './sections'

const scene: SceneModule = {
  id: 'S1-uvea',
  title: { uz: 'Tomirli parda · uvea', en: 'Uvea', la: 'Tunica vasculosa bulbi' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [210, 130, 1450], target: [0, -200, 0] },
  animations: pupilAnimations,
  layers: [...irisLayers, ...ciliaryLayers],
  explode: {
    'iris-ant-epi': [0, 35, 0], 'iris-ext-limit': [0, 25, 0],
    'iris-vasc': [0, 10, 0], 'm-sphincter-pupillae': [0, 10, 0],
    'iris-int-limit': [0, -10, 0], 'm-dilatator-pupillae': [0, -20, 0],
    'iris-pig-epi': [0, -30, 0],
  },
  zoomTo: { zonula: 'S1-lens', choroidea: 'S1-wall' },
  build(ctx) { buildIris(ctx); buildCiliaryBody(ctx) },
  update: updateIris,
  dispose: disposeIris,
}
export default scene
