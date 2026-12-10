import type { Mesh } from 'three'
import type { SceneAnimation, SceneCtx } from '@/contract'

type FlowPoint = SceneAnimation['steps'][number] & { xy: [number, number] }

const route: FlowPoint[] = [
  { t: 0, xy: [54, -48], sid: 'processus-ciliares', caption: {
    uz: 'Suvsimon suyuqlik kiprikli o‘simtalarda hosil bo‘ladi.',
    en: 'The ciliary processes secrete aqueous humor.',
  } },
  { t: 1.1, xy: [31, -44], sid: 'camera-posterior', caption: {
    uz: 'Suyuqlik rangdor parda orqasidagi orqa kameraga tushadi.',
    en: 'Fluid enters the posterior chamber behind the iris.',
  } },
  { t: 2.1, xy: [5, -37], sid: 'pupilla', caption: {
    uz: 'Suyuqlik qorachiq orqali oldingi kameraga o‘tadi.',
    en: 'Fluid passes through the pupil into the anterior chamber.',
  } },
  { t: 3.1, xy: [16, -26], sid: 'camera-anterior', caption: {
    uz: 'Oldingi kameradan shox parda va iris tutashgan burchakka oqadi.',
    en: 'It moves toward the angle between the cornea and the iris.',
  } },
  { t: 4.3, xy: [36, -27], sid: 'limbus', caption: {
    uz: 'Limb yaqinidagi burchakda suyuqlik trabekulalarga yetadi.',
    en: 'At the limbal angle, the fluid reaches the trabeculae.',
  } },
  { t: 5.2, xy: [47, -25], sid: 'trabecular-meshwork', caption: {
    uz: 'Suyuqlik trabekulyar to‘r oralig‘idan sizib o‘tadi.',
    en: 'Fluid filters through the trabecular meshwork.',
  } },
  { t: 6.3, xy: [62, -19], sid: 'schlemm', caption: {
    uz: 'Oqim Shlemm kanaliga yig‘iladi.',
    en: 'The outflow collects in Schlemm’s canal.',
  } },
  { t: 7.6, xy: [84, -11], caption: {
    uz: 'Yig‘uvchi kanallar suyuqlikni episkleral venalarga olib chiqadi.',
    en: 'Collector channels drain into the episcleral veins.',
  } },
]
const obstruction = {
  ...route[5],
  caption: {
    uz: 'Burchak ochiq. Trabekulyar qarshilik chiqishni kamaytiradi va ko‘z ichi bosimi oshishi mumkin.',
    en: 'The angle stays open. Trabecular resistance reduces outflow and can raise intraocular pressure.',
  },
}

const front = 14.3
let beads: Mesh[] = []
let barrier: Mesh[] = []
let elapsed = 0
let active: 'normal' | 'reduced' | null = null

function stop() {
  active = null
  beads.forEach(bead => { bead.visible = false })
  barrier.forEach(mesh => { mesh.visible = false })
}

export const flowAnimations: SceneAnimation[] = [
  {
    id: 'aqueous-flow',
    title: { uz: 'Suvsimon suyuqlik yo‘li', en: 'Aqueous humor flow' },
    duration: 8.8,
    steps: route,
    play() { elapsed = 0; active = 'normal' },
    stop,
  },
  {
    id: 'outflow-resistance',
    title: { uz: 'Ochiq burchakli glaukoma', en: 'Open-angle glaucoma' },
    duration: 9,
    steps: [...route.slice(0, 5), obstruction],
    play() { elapsed = 0; active = 'reduced' },
    stop,
  },
]

export function buildFlow({ THREE, root, material }: SceneCtx) {
  const droplet = new THREE.SphereGeometry(1, 12, 8)
  beads = Array.from({ length: 7 }, (_, index) => {
    const mesh = new THREE.Mesh(droplet, material('camera-anterior'))
    mesh.scale.setScalar(1.55 - index * 0.13)
    mesh.userData.helper = true
    mesh.visible = false
    root.add(mesh)
    return mesh
  })
  const bar = new THREE.BoxGeometry(5.5, 0.85, 0.65)
  barrier = [-1, 1].map(sign => {
    const mesh = new THREE.Mesh(bar, material('schlemm'))
    mesh.rotation.z = Math.PI * sign / 4
    mesh.position.set(...obstruction.xy, front + 0.6)
    mesh.userData.helper = true
    mesh.visible = false
    root.add(mesh)
    return mesh
  })
}

export function updateFlow(dt: number) {
  if (!active) return
  elapsed += dt
  const reduced = active === 'reduced'
  const lastTime = route[route.length - 1].t
  barrier.forEach(mesh => { mesh.visible = reduced && elapsed >= obstruction.t })
  beads.forEach((bead, index) => {
    const beadTime = elapsed - index * 0.18
    const queued = reduced && index !== 0
    // A small residual outflow continues, with most particles held upstream.
    const t = queued ? Math.min(beadTime, obstruction.t - index * 0.10)
      : reduced && beadTime > obstruction.t ? obstruction.t + (beadTime - obstruction.t) * 0.6 : beadTime
    bead.visible = t >= 0 && t <= lastTime
    if (!bead.visible) return
    const next = route.findIndex(point => point.t > t)
    const end = next < 0 ? route.length - 1 : next
    const b = route[end]
    const a = route[end - 1]
    const progress = (t - a.t) / (b.t - a.t)
    bead.position.set(a.xy[0] + (b.xy[0] - a.xy[0]) * progress, a.xy[1] + (b.xy[1] - a.xy[1]) * progress, front)
  })
}

export function disposeFlow() {
  stop()
  beads = []
  barrier = []
}
