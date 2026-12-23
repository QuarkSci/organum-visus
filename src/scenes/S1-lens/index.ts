import * as T from 'three'
import { useOV } from '@/store/useOV'
import type { SceneCtx, SceneAnimation, SceneModule } from '@/contract'
import { buildLens, lensLayers } from './model'

let applyAccommodation: ReturnType<typeof buildLens> | null = null
let active: SceneCtx | undefined
const bounds = new T.Box3(),
  local = new T.Box3()
function updateCut() {
  const clip = useOV.getState().clip
  if (!active || !clip.on) return
  bounds.makeEmpty()
  for (const o of active.root.children) {
    const m = o as T.Mesh
    if (!m.isMesh) continue
    const source = m instanceof T.InstancedMesh ? m : m.geometry
    if (!source.boundingBox) source.computeBoundingBox()
    m.updateWorldMatrix(true, false)
    if (source.boundingBox) bounds.union(local.copy(source.boundingBox).applyMatrix4(m.matrixWorld))
  }
  const axis = clip.axis
  active.clipPlanes[0].constant = (clip.flip ? -1 : 1) * ((bounds.min[axis] + bounds.max[axis]) / 2 + (1.02 * clip.pos * (bounds.max[axis] - bounds.min[axis])) / 2)
}
let current = 0
let change: { from: number; to: number; elapsed: number; dur: number } | null = null

const start = (to: number) => () => {
  if (to === current) {
    current = 1 - to
    applyAccommodation?.(current)
  }
  change = { from: current, to, elapsed: 0, dur: 3.5 }
}
/** Stopped or finished: ease back to the resting (far) shape, so the scene is left as it was built. */
const stop = () => {
  change = current === 0 ? null : { from: current, to: 0, elapsed: 0, dur: 1.2 }
}

const animations: SceneAnimation[] = [
  {
    id: 'accommodate-near',
    title: { uz: 'Yaqinga qarash', en: 'Focus near' },
    duration: 5.8,
    steps: [
      {
        t: 0,
        sid: 'm-ciliaris',
        caption: {
          uz: 'Yaqinga qaralganda kiprikli mushak qisqaradi.',
          en: 'The ciliary muscle contracts for near focus.',
        },
      },
      {
        t: 1.6,
        sid: 'zonula',
        caption: {
          uz: 'Kiprikli halqa torayadi va Sinn bog‘lami tolalarining tarangligi kamayadi.',
          en: 'The ciliary ring narrows and zonular tension decreases.',
        },
      },
      {
        t: 3.2,
        sid: 'lens',
        caption: {
          uz: 'Gavhar qalinlashadi, ayniqsa oldingi yuzasi qavariqroq bo‘ladi.',
          en: 'The lens thickens and its anterior surface becomes more curved.',
        },
      },
    ],
    play: start(1),
    stop,
  },
  {
    id: 'accommodate-far',
    title: { uz: 'Uzoqqa qarash', en: 'Focus far' },
    duration: 5.8,
    steps: [
      {
        t: 0,
        sid: 'm-ciliaris',
        caption: {
          uz: 'Uzoqqa qaralganda kiprikli mushak bo‘shashadi.',
          en: 'The ciliary muscle relaxes for distance focus.',
        },
      },
      {
        t: 1.6,
        sid: 'zonula',
        caption: {
          uz: 'Kiprikli halqa kengayib, Sinn bog‘lami tolalari taranglashadi.',
          en: 'The ciliary ring widens and the zonular fibers tighten.',
        },
      },
      {
        t: 3.2,
        sid: 'lens',
        caption: {
          uz: 'Gavhar yassilanadi va uning nur sindirish kuchi kamayadi.',
          en: 'The lens flattens and its refractive power decreases.',
        },
      },
    ],
    play: start(0),
    stop,
  },
]

const scene: SceneModule = {
  id: 'S1-lens',
  title: { uz: 'Ko‘z gavhari va Sinn bog‘lami', en: 'Crystalline lens and zonule', la: 'Lens et zonula ciliaris' },
  scale: '1 birlik = 0.1 mm',
  frame: { position: [-12, 23, 118], target: [-27, -18, 0] },
  layers: lensLayers,
  animations,
  zoomTo: { 'corpus-ciliare': 'S1-uvea', 'm-ciliaris': 'S1-uvea' },
  build(ctx) {
    active = ctx
    applyAccommodation = buildLens(ctx)
  },
  update(dt) {
    if (!change) {
      updateCut()
      return
    }
    change.elapsed += dt
    const t = Math.min(1, change.elapsed / change.dur)
    current = change.from + (change.to - change.from) * t * t * (3 - 2 * t)
    applyAccommodation?.(current)
    updateCut()
    if (t === 1) change = null // hold the final shape until the engine stops the animation
  },
  dispose() {
    change = null
    applyAccommodation = null
    active = undefined
    current = 0
  },
}

export default scene
