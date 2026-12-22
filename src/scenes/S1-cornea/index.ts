import type { Group } from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { buildFlow, disposeFlow, flowAnimations, updateFlow } from './flow'
import { histology } from './histology'
import { buildLimbus } from './limbus'
import { drainageAngle } from './overview'
import { bounds, front, layers, left } from './surfaces'

let overview: Group | undefined
let specimenLayers: Group[] = []
let detachCells: (() => void) | undefined

type Point = [number, number, number]
const overviewScale = 0.215
const axialDepths = [0, 5.3, 6.4, 52.1, 53, 53.5]

function brackets(wide: boolean): NonNullable<SceneModule['layers']> {
  const anchor = (i: number): Point => wide
    ? [-82, overviewScale * (223.5 - axialDepths[i]), overviewScale * 21]
    : [left, bounds[i](left, front), front]
  return layers.map((sid, i) => ({ sid, a: anchor(i), b: anchor(i + 1) }))
}

function showOverview(wide: boolean) {
  specimenLayers.forEach(layer => { layer.visible = !wide })
  if (overview) overview.visible = wide
  scene.layers = brackets(wide)
}

const scene: SceneModule = {
  id: 'S1-cornea',
  title: { uz: 'Shox parda va limb', en: 'Cornea and limbus', la: 'Cornea et limbus' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [28, 44, 207], target: [0, -1, 0] },
  layers: brackets(false),
  explode: {
    'cornea-epi': [0, 15, 0], 'cornea-epi-basal': [0, 15, 0], 'cornea-epi-wing': [0, 15, 0],
    'cornea-epi-squam': [0, 15, 0], 'limbal-stem': [0, 15, 0], bowman: [0, 6, 0],
    descemet: [0, -7, 0], 'cornea-endo': [0, -15, 0],
  },
  animations: flowAnimations.map(animation => ({
    ...animation,
    play() { showOverview(true); animation.play() },
    stop() { animation.stop(); showOverview(false) },
  })),
  build(ctx) {
    const specimen = new ctx.THREE.Group()
    overview = new ctx.THREE.Group()
    const section: SceneCtx = { ...ctx, root: specimen }
    detachCells = histology(section)
    buildLimbus(section)
    const overviewCtx = { ...ctx, root: overview }
    drainageAngle(overviewCtx)
    buildFlow(overviewCtx)
    overview.scale.setScalar(overviewScale)
    overview.position.set(-82, 0, 0)
    overview.visible = false
    const groups = new Map<string, Group>()
    for (const part of [...specimen.children]) {
      const sid = part.userData.sid as string
      let group = groups.get(sid)
      if (!group) {
        group = new ctx.THREE.Group()
        group.userData.sid = sid
        groups.set(sid, group)
      }
      group.add(part)
    }
    specimenLayers = [...groups.values()]
    ctx.root.add(...specimenLayers, overview)
  },
  update: updateFlow,
  dispose() {
    detachCells?.()
    detachCells = undefined
    disposeFlow()
    specimenLayers = []
    overview = undefined
  },
}

export default scene
