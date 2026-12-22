import { Vector3, type PerspectiveCamera, type Group } from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { buildFlow, disposeFlow, flowAnimations, updateFlow } from './flow'
import { histology } from './histology'
import { buildLimbus } from './limbus'
import { drainageAngle } from './overview'
import { bounds, front, layers, left } from './surfaces'

let sceneRoot: Group | undefined
let overview: Group | undefined
let specimenLayers: Group[] = []
let detachCells: (() => void) | undefined

type Point = [number, number, number]
const overviewX = -382
let camera: PerspectiveCamera | undefined
let sectionPosition: Vector3 | undefined
const axialDepths = [0, 5.3, 6.4, 52.1, 53, 53.5]

function brackets(wide: boolean): NonNullable<SceneModule['layers']> {
  const anchor = (i: number): Point => wide
    ? [overviewX, 223.5 - axialDepths[i], 21]
    : [left, bounds[i](left, front), front]
  return layers.map((sid, i) => ({ sid, a: anchor(i), b: anchor(i + 1) }))
}

function showOverview(wide: boolean) {
  specimenLayers.forEach(layer => { layer.visible = !wide })
  if (overview) {
    if (wide && !overview.parent) sceneRoot?.add(overview)
    overview.visible = wide
  }
  if (camera && wide && !sectionPosition) {
    sectionPosition = camera.position.clone()
    const halfFov = Math.tan(camera.fov * Math.PI / 360)
    const distance = 32 + Math.max(255, 418 / camera.aspect) / halfFov
    camera.position.set(0, 0, distance)
  } else if (camera && !wide && sectionPosition) {
    camera.position.copy(sectionPosition)
    sectionPosition = undefined
  }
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
    sceneRoot = ctx.root
    const specimen = new ctx.THREE.Group()
    overview = new ctx.THREE.Group()
    const section: SceneCtx = { ...ctx, root: specimen }
    const toggleTissue = histology(section)
    buildLimbus(section)
    const overviewCtx = { ...ctx, root: overview }
    drainageAngle(overviewCtx)
    buildFlow(overviewCtx)
    camera = ctx.camera
    overview.position.x = overviewX
    overview.visible = false
    const groups = new Map<string, Group>()
    const cellGroups = new Map<string, Group>()
    for (const part of [...specimen.children]) {
      const sid = part.userData.sid as string
      let group = groups.get(sid)
      if (!group) {
        group = new ctx.THREE.Group()
        group.userData.sid = sid
        groups.set(sid, group)
      }
      if (part.userData.cellLayer) {
        let cells = cellGroups.get(sid)
        if (!cells) {
          cells = new ctx.THREE.Group()
          cells.userData.cellLayer = true
          cellGroups.set(sid, cells)
          group.add(cells)
        }
        cells.add(part)
      } else group.add(part)
    }
    // Keep cap sources eligible even when a cut starts with cells switched off.
    // The parent controls visibility of the body and its stencil children together.
    const toggleCells = ctx.onCells(() => {
      for (const group of cellGroups.values()) {
        for (const part of group.children) part.visible = true
      }
    })
    detachCells = () => { toggleCells(); toggleTissue() }
    specimenLayers = [...groups.values()]
    ctx.root.add(...specimenLayers, overview)
  },
  update(dt) {
    // The slide fits all meshes attached to the root, even in hidden groups.
    // Detach the wide view after the engine registers its pickables and caps.
    if (overview && !overview.visible && overview.parent) overview.removeFromParent()
    updateFlow(dt)
  },
  dispose() {
    detachCells?.()
    detachCells = undefined
    showOverview(false)
    camera = undefined
    disposeFlow()
    specimenLayers = []
    // Return detached geometry to the engine for normal disposal.
    if (overview && !overview.parent) sceneRoot?.add(overview)
    overview = undefined
    sceneRoot = undefined
  },
}

export default scene
