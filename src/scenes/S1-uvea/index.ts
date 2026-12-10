import type { SceneModule } from '@/contract'
import { buildIris, disposeIris, pupilAnimations, updateIris } from './iris'
import { buildChoroid, buildCiliaryBody } from './sections'

const scene: SceneModule = {
  id: 'S1-uvea',
  title: { uz: 'Tomirli parda · uvea', en: 'Uvea', la: 'Tunica vasculosa bulbi' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [104, 245, 2150], target: [-10, -5, 0] },
  animations: pupilAnimations,
  explode: {
    'iris-ant-epi': [0, 0, 115],
    'iris-ext-limit': [0, 0, 53],
    'iris-vasc': [0, 0, 0],
    'iris-int-limit': [0, 0, -54],
    'iris-pig-epi': [0, 0, -113],
    'm-dilatator-pupillae': [0, 0, -97],
    'melanocyte-iris': [0, 0, 69],
    iris: [0, 0, 115],
    suprachoroid: [0, 83, 0],
    'lamina-vasculosa': [0, 34, 0],
    choriocapillaris: [0, -28, 0],
    bruch: [0, -68, 0],
  },
  zoomTo: { zonula: 'S1-lens' },
  build(ctx) {
    buildIris(ctx)
    buildCiliaryBody(ctx)
    buildChoroid(ctx)
  },
  update: updateIris,
  dispose: disposeIris,
}

export default scene
