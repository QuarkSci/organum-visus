import type { SceneModule } from '@/contract'
import { buildCells } from './cells'
import { buildFlow, disposeFlow, flowAnimations, updateFlow } from './flow'
import { HALF_W, LAYERS, bottomOf, front, topOf } from './layout'
import { buildTissue } from './tissue'

const scene: SceneModule = {
  id: 'S1-wall',
  title: { uz: 'Ko‘z devori: sklera va xorioideya', en: 'Wall of the eye: sclera and choroid', la: 'Sclera et choroidea' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [96, 44, 212], target: [1, -15, 0] },
  layers: LAYERS.map((sid) => ({
    sid,
    a: [-HALF_W, topOf(sid)(-HALF_W, front), front],
    b: [-HALF_W, bottomOf(sid)(-HALF_W, front), front],
  })),
  explode: {
    episclera: [0, 21, 0],
    'sclera-propria': [0, 14, 0],
    'lamina-fusca': [0, 8.5, 0],
    suprachoroid: [0, 4, 0],
    choriocapillaris: [0, -4, 0],
    bruch: [0, -7, 0],
    'r01-rpe': [0, -10, 0],
    'r02-photoreceptor-layer': [0, -14, 0],
  },
  zoomTo: { 'r01-rpe': 'S2-retina', 'r02-photoreceptor-layer': 'S2-retina', 'rpe-cell': 'S2-retina' },
  animations: flowAnimations,
  build(ctx) {
    const { groups, junctions } = buildTissue(ctx)
    buildCells(ctx, groups, junctions)
    buildFlow(ctx)
  },
  update: updateFlow,
  dispose: disposeFlow,
}

export default scene
