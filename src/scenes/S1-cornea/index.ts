import { Box3, Vector3, type Mesh, type InstancedMesh, type Plane, type PerspectiveCamera, type Group } from 'three'
import { useOV } from '@/store/useOV'
import type { SceneCtx, SceneModule } from '@/contract'
import { buildFlow, disposeFlow, flowAnimations, updateFlow } from './flow'
import { nuclearSection } from './nuclear-section'
import { histology } from './histology'
import { buildLimbus } from './limbus'
import { drainageAngle } from './overview'
import { bounds, front, layers, left } from './surfaces'

let clipPlane: Plane | undefined
const extent = new Box3()
const transformed = new Box3()
let solids: Mesh[] = []
let profiles: ReturnType<typeof nuclearSection>[] = []
let overview: Group | undefined
let specimenLayers: Group[] = []
let detachCells: (() => void) | undefined

type Point = [number, number, number]
// The wide view is raised to stay between the header and the caption of the animation.
const overviewX = -382, overviewY = 29
let camera: PerspectiveCamera | undefined
let sectionPosition: Vector3 | undefined
const axialDepths = [0, 5.3, 6.4, 52.1, 53, 53.5]

function brackets(wide: boolean): NonNullable<SceneModule['layers']> {
  const anchor = (i: number): Point => wide
    ? [overviewX, overviewY + 223.5 - axialDepths[i], 21]
    : [left, bounds[i](left, front), front]
  return layers.map((sid, i) => ({ sid, a: anchor(i), b: anchor(i + 1) }))
}

function showOverview(wide: boolean) {
  specimenLayers.forEach(layer => { layer.visible = !wide })
  if (overview) overview.visible = wide
  if (camera && wide && !sectionPosition) {
    sectionPosition = camera.position.clone()
    const halfFov = Math.tan(camera.fov * Math.PI / 360)
    const distance = 32 + Math.max(300, 418 / camera.aspect) / halfFov
    camera.position.set(0, 0, distance)
  } else if (camera && !wide && sectionPosition) {
    camera.position.copy(sectionPosition)
    sectionPosition = undefined
  }
  scene.layers = brackets(wide)
  // Invalidate a stationary virtual slide when the active extent changes.
  const state = useOV.getState()
  if (state.clip.on) state.setClip({})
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
    clipPlane = ctx.clipPlanes[0]
    const specimen = new ctx.THREE.Group()
    overview = new ctx.THREE.Group()
    const section: SceneCtx = { ...ctx, root: specimen }
    detachCells = histology(section)
    buildLimbus(section)
    const overviewCtx = { ...ctx, root: overview }
    drainageAngle(overviewCtx)
    buildFlow(overviewCtx)
    camera = ctx.camera
    overview.position.set(overviewX, overviewY, 0)
    overview.visible = false
    overview.userData.altView = true // the cut slider spans the section only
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
    ctx.root.traverse(object => {
      const mesh = object as Mesh
      if (mesh.isMesh && !mesh.userData.helper) solids.push(mesh)
    })
    profiles = solids.filter(mesh => mesh.userData.nucleus)
      .map(mesh => nuclearSection(ctx, mesh as InstancedMesh))
  },
  update(dt) {
    const clip = useOV.getState().clip
    if (clip.on && clipPlane && overview?.visible) {
      // The engine fits the slider to the section (altView). While the wide view
      // is shown, remap the shared plane to it before caps and slide are drawn.
      extent.makeEmpty()
      for (const mesh of solids) {
        if (!mesh.visible || !mesh.parent?.visible) continue
        mesh.updateWorldMatrix(true, false)
        const instanced = mesh as InstancedMesh
        const source = instanced.isInstancedMesh ? instanced : mesh.geometry
        if (!source.boundingBox) source.computeBoundingBox()
        extent.union(transformed.copy(source.boundingBox!).applyMatrix4(mesh.matrixWorld))
      }
      const axis = clip.axis
      const mid = (extent.min[axis] + extent.max[axis]) / 2
      const reach = clip.pos < 0 ? mid - extent.min[axis] : extent.max[axis] - mid
      clipPlane.constant = (clip.flip ? -1 : 1) * (mid + clip.pos * reach * 1.02)
    }
    for (const profile of profiles) profile(clip.on ? clipPlane : undefined)
    updateFlow(dt)
  },
  dispose() {
    detachCells?.()
    detachCells = undefined
    showOverview(false)
    camera = undefined
    disposeFlow()
    specimenLayers = []
    overview = undefined
    profiles = []
    solids = []
    clipPlane = undefined
  },
}

export default scene
