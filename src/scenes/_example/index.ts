// TEMPLATE SCENE (CL-0). Copy this folder to src/scenes/<SceneId>/ and change `id` to your SceneId
// (type it as SceneModule from '@/contract'). The folder is picked up by src/scenes/index.ts automatically.
//
// What it shows (the contract, src/contract.ts):
//  - every pickable mesh has userData.sid = a content/registry.json id;
//  - materials come ONLY from ctx.material(sid) → the engine recolours them for Real / H&E / Sxema;
//  - many similar cells = one InstancedMesh (userData.sid on the InstancedMesh itself);
//  - closed geometry → the engine draws a section cap when the user cuts (helpers can opt out: userData.noCap);
//  - `explode` offsets are applied by the engine to DIRECT children of ctx.root that carry that sid;
//  - one SceneAnimation: steps with captions and a highlighted sid; the module moves its own helper in update().
//
// Units: 1 unit = 10 µm. Thicknesses are kept in real proportion (epithelium ≈50 µm, stroma ≈450 µm,
// endothelium ≈5 µm) — the 3D models must stay proportional (AI.md 2.6). This is a template, not the real
// S1-cornea scene (CX-2 builds that with all 5 layers).

import type * as THREE_NS from 'three'
import type { SceneCtx, SceneAnimation } from '@/contract'
import type { ExampleModule } from '@/scenes'

const W = 80 // block width (x), units
const D = 50 // block depth (z)
const EPI = 5
const STROMA = 45
const ENDO = 0.5
const TOP = STROMA / 2 + EPI // y of the anterior surface

let ray: THREE_NS.Mesh | null = null
let rayT = -1 // -1 = not playing; otherwise seconds since play()
const RAY_DUR = 7

const animation: SceneAnimation = {
  id: 'light-path',
  title: { uz: "Yorug'lik nuri yo'li", en: 'Path of light' },
  duration: RAY_DUR,
  steps: [
    { t: 0, caption: { uz: "Yorug'lik avval oldingi epiteliydan o'tadi", en: 'Light first crosses the anterior epithelium' }, sid: 'cornea-epi' },
    { t: 1.6, caption: { uz: "So'ng qalin, tiniq stromadan o'tadi", en: 'Then the thick, transparent stroma' }, sid: 'cornea-stroma' },
    { t: 5.6, caption: { uz: 'Endoteliy orqali oldingi kameraga chiqadi', en: 'And leaves through the endothelium into the anterior chamber' }, sid: 'cornea-endo' },
  ],
  play() {
    rayT = 0
    if (ray) ray.visible = true
  },
  stop() {
    rayT = -1
    if (ray) ray.visible = false
  },
}

const example: ExampleModule = {
  id: '_example',
  title: { uz: 'Namuna: 3 qavatli blok', en: 'Example: 3-layer block', la: 'Exemplum' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [104, 70, 128], target: [0, -6, 0] },
  zoomTo: { 'cornea-stroma': 'S1-cornea' }, // double-click → opens S1-cornea once CX-2 builds it
  explode: {
    'cornea-epi': [0, 14, 0],
    'cornea-stroma': [0, 0, 0],
    'cornea-endo': [0, -14, 0],
  },
  animations: [animation],

  build(ctx: SceneCtx) {
    const { THREE, root } = ctx

    // 1) Layers: one closed box per registry id, stacked along y (anterior = +y).
    const layer = (sid: string, h: number, yTop: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), ctx.material(sid))
      m.position.y = yTop - h / 2
      m.userData.sid = sid
      root.add(m)
      return m
    }
    layer('cornea-epi', EPI, TOP)
    layer('cornea-stroma', STROMA, TOP - EPI)
    layer('cornea-endo', ENDO, TOP - EPI - STROMA)

    // 2) Keratocytes: flattened cells between the collagen lamellae → InstancedMesh (≥50 copies).
    //    Hidden inside the stroma until the user cuts the block: the caps then show them as dark nuclei, as on a slide.
    const N = 420
    const kera = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), ctx.material('keratocyte'), N)
    kera.userData.sid = 'keratocyte'
    const rnd = mulberry32(7)
    const m4 = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    const yAxis = new THREE.Vector3(0, 1, 0)
    for (let i = 0; i < N; i++) {
      const lamella = Math.floor(rnd() * 14) // keratocytes sit in planes parallel to the surface
      p.set((rnd() - 0.5) * (W - 6), TOP - EPI - 2.5 - lamella * ((STROMA - 5) / 13), (rnd() - 0.5) * (D - 6))
      q.setFromAxisAngle(yAxis, rnd() * Math.PI)
      s.set(1.4 + rnd() * 0.6, 0.22, 0.55 + rnd() * 0.2) // ~15 × 2 × 6 µm, flattened
      kera.setMatrixAt(i, m4.compose(p, q, s))
    }
    kera.instanceMatrix.needsUpdate = true
    root.add(kera)

    // 3) Helper (not a structure): the light ray of the animation. Own material is fine for helpers,
    //    but it must still take ctx.clipPlanes. userData.helper = not pickable, no cap.
    ray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 1, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fff3a6', transparent: true, opacity: 0.85, depthWrite: false, clippingPlanes: ctx.clipPlanes }),
    )
    ray.userData.helper = true
    ray.visible = false
    root.add(ray)
  },

  update(dt) {
    if (rayT < 0 || !ray) return
    rayT += dt
    // The ray grows from 20 units above the surface down through the block and a little beyond.
    const from = TOP + 20
    const to = TOP - EPI - STROMA - ENDO - 8
    const k = Math.min(1, rayT / (RAY_DUR - 0.6))
    const head = from + (to - from) * k
    ray.scale.y = Math.max(0.01, from - head)
    ray.position.set(0, (from + head) / 2, 0)
  },

  dispose() {
    ray = null
    rayT = -1
  },
}

export default example

/** Small seeded PRNG: the same cell layout on every load (stable screenshots). */
function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
