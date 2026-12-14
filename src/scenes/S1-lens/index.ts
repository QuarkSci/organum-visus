import type { SceneAnimation, SceneModule } from '@/contract'
import { buildLens } from './model'

let applyAccommodation: ReturnType<typeof buildLens> | null = null
let current = 0
let change: { from: number; to: number; elapsed: number } | null = null

const start = (to: number) => () => { change = { from: current, to, elapsed: 0 } }
const stop = () => { change = null }

const animations: SceneAnimation[] = [
  {
    id: 'accommodate-near',
    title: { uz: 'Yaqinga qarash', en: 'Focus near' },
    duration: 5.8,
    steps: [
      { t: 0, sid: 'm-ciliaris', caption: {
        uz: 'Yaqinga qaralganda kiprikli mushak qisqaradi.',
        en: 'The ciliary muscle contracts for near focus.',
      } },
      { t: 1.6, sid: 'zonula', caption: {
        uz: 'Kiprikli halqa torayadi va Sinn bog‘lami tolalarining tarangligi kamayadi.',
        en: 'The ciliary ring narrows and zonular tension decreases.',
      } },
      { t: 3.2, sid: 'lens', caption: {
        uz: 'Gavhar qalinlashadi, ayniqsa oldingi yuzasi qavariqroq bo‘ladi.',
        en: 'The lens thickens and its anterior surface becomes more curved.',
      } },
    ],
    play: start(1),
    stop,
  },
  {
    id: 'accommodate-far',
    title: { uz: 'Uzoqqa qarash', en: 'Focus far' },
    duration: 5.8,
    steps: [
      { t: 0, sid: 'm-ciliaris', caption: {
        uz: 'Uzoqqa qaralganda kiprikli mushak bo‘shashadi.',
        en: 'The ciliary muscle relaxes for distance focus.',
      } },
      { t: 1.6, sid: 'zonula', caption: {
        uz: 'Kiprikli halqa kengayib, Sinn bog‘lami tolalari taranglashadi.',
        en: 'The ciliary ring widens and the zonular fibers tighten.',
      } },
      { t: 3.2, sid: 'lens', caption: {
        uz: 'Gavhar yassilanadi va uning nur sindirish kuchi kamayadi.',
        en: 'The lens flattens and its refractive power decreases.',
      } },
    ],
    play: start(0),
    stop,
  },
]

const scene: SceneModule = {
  id: 'S1-lens',
  title: { uz: 'Ko‘z gavhari va Sinn bog‘lami', en: 'Crystalline lens and zonule', la: 'Lens et zonula ciliaris' },
  scale: '1 birlik = 0.1 mm',
  frame: { position: [9, 42, 133], target: [0, -9, -16] },
  animations,
  zoomTo: { 'corpus-ciliare': 'S1-uvea', 'm-ciliaris': 'S1-uvea' },
  build(ctx) { applyAccommodation = buildLens(ctx) },
  update(dt) {
    if (!change) return
    change.elapsed += dt
    const t = Math.min(1, change.elapsed / 3.5)
    current = change.from + (change.to - change.from) * t * t * (3 - 2 * t)
    applyAccommodation?.(current)
    if (t === 1) stop()
  },
  dispose() {
    stop()
    applyAccommodation = null
    current = 0
  },
}

export default scene
