import * as T from 'three'
import type { SceneAnimation, SceneCtx } from '@/contract'
import { bottomOf, front, topOf, within } from './layout'
import { haller, sattler, type Vessel } from './vessels'

const DURATION = 11
let beads: T.Mesh[] = []
let drops: T.Mesh[] = []
let time = -1
let camera: T.PerspectiveCamera | undefined
let before: T.Vector3 | undefined
let blood: T.CatmullRomCurve3 | undefined
let supply: T.CatmullRomCurve3[] = []

/** Shown just in front of the cut face: blood runs from a large vessel to the capillaries, nutrients go on to the retina. */
export function buildFlow(ctx: SceneCtx) {
  camera = ctx.camera
  const z = front + 1.6
  const end = (v: Vessel) => v.path[v.path.length - 1]
  const big = end(haller[2]),
    mid = end(sattler[6]),
    y = (id: 'choriocapillaris', x: number) => within(id, 0.45)(x, front)
  const cap = (x: number) => new T.Vector3(x, y('choriocapillaris', x), z)
  blood = new T.CatmullRomCurve3([
    new T.Vector3(big[0] - 3, big[1] + 1, z),
    new T.Vector3(big[0] + 2, big[1], z),
    new T.Vector3((big[0] + mid[0]) / 2, (big[1] + mid[1]) / 2, z),
    new T.Vector3(mid[0], mid[1], z),
    cap(mid[0] + 5),
    cap(mid[0] + 13),
    cap(mid[0] + 24),
  ])
  supply = [6, 10, 14, 18, 22].map((d) => {
    const x = mid[0] + d
    return new T.CatmullRomCurve3([cap(x), new T.Vector3(x + 0.4, topOf('r01-rpe')(x, front) - 0.6, z), new T.Vector3(x, bottomOf('r02-photoreceptor-layer')(x, front) + 0.8, z)])
  })
  const make = (sid: string, r: number) => {
    const m = new T.Mesh(new T.SphereGeometry(r, 12, 8), ctx.material(sid))
    m.userData.helper = true
    m.visible = false
    ctx.root.add(m)
    return m
  }
  beads = Array.from({ length: 12 }, () => make('retinal-vessels', 1.05))
  drops = supply.flatMap(() => [0, 1, 2].map(() => make('bruch', 0.7)))
}

export function updateFlow(dt: number) {
  if (time < 0 || !blood) return
  time += dt
  beads.forEach((b, i) => {
    const t = (time - i * 0.42) / 5.2
    b.visible = t > 0
    if (t > 0) blood!.getPoint(t % 1, b.position)
  })
  drops.forEach((d, i) => {
    const line = supply[Math.floor(i / 3)],
      t = (time - 5.6 - (i % 3) * 0.75 - Math.floor(i / 3) * 0.12) / 2.3
    d.visible = t > 0
    if (t > 0) line.getPoint(t % 1, d.position)
  })
}

/** Look straight at the cut face, where the whole path lies. Portrait screens keep their distance. */
function show() {
  time = 0
  if (!camera || before) return
  before = camera.position.clone()
  camera.position.set(14, -12, camera.aspect < 1.2 ? before.length() : 198)
}

function hide() {
  time = -1
  if (camera && before) camera.position.copy(before)
  before = undefined
  for (const m of [...beads, ...drops]) m.visible = false
}

export const flowAnimations: SceneAnimation[] = [
  {
    id: 'choroid-supply',
    title: { uz: 'To‘r pardaning oziqlanishi', en: 'Supply of the outer retina' },
    duration: DURATION,
    steps: [
      {
        t: 0,
        sid: 'lamina-vasculosa',
        caption: { uz: 'Qon tomirli plastinkaning yirik tomirlaridan o‘rta tomirlariga o‘tadi.', en: 'Blood passes from the large to the medium vessels of the choroid.' },
      },
      {
        t: 3,
        sid: 'choriocapillaris',
        caption: { uz: 'So‘ng xoriokapillyar plastinkaning keng kapillyarlariga tarqaladi.', en: 'It then spreads into the wide capillaries of the choriocapillaris.' },
      },
      { t: 5.6, sid: 'bruch', caption: { uz: 'Oziq moddalar bazal kompleks (Brux membranasi) orqali o‘tadi.', en: 'Nutrients cross Bruch’s membrane.' } },
      {
        t: 7.6,
        sid: 'r01-rpe',
        caption: { uz: 'Tomirli parda pigment epiteliy va fotoretseptor hujayralarni oziqlantiradi.', en: 'The choroid supplies the pigment epithelium and the photoreceptors.' },
      },
    ],
    play: show,
    stop: hide,
  },
]

export function disposeFlow() {
  hide()
  beads = []
  drops = []
  supply = []
  blood = undefined
  camera = undefined
}
