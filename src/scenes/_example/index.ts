// TEMPLATE SCENE v2 (AG-5). Copy this folder to src/scenes/<SceneId>/ and change `id` to your SceneId
// (type it as SceneModule from '@/contract'). The folder is picked up by src/scenes/index.ts automatically.
//
// What it shows (v2 contract, src/contract.ts + src/engine/organic.ts):
//  - NO flat slabs: layers use `organicSlab` + `wavy` with shared boundary surfaces (watertight for Caps);
//  - Cell-level "window" near the front cut face tagged `userData.cellLayer = true` (toggled by "Hujayralar");
//  - Poisson-disk cell spacing (`scatter2D`) + `instanceCellPair` (±15% jitter, bodies + nuclei);
//  - Clicking `keratocyte` in Inspector shows "Hujayrani ko'rish" → opens `src/cells/_example.ts` in CellViewer;
//  - Atlas-style numbered layer brackets via `SceneModule.layers`;
//  - `explode`, `zoomTo`, and one `SceneAnimation` (light path).
//
// Units: 1 unit = 10 µm. Real corneal proportions: epithelium ≈50 µm (5u), stroma ≈450 µm (45u),
// endothelium ≈5 µm (0.5u).

import type * as THREE_NS from 'three'
import type { SceneCtx, SceneAnimation } from '@/contract'
import type { ExampleModule } from '@/scenes'
import {
  cellColumnar,
  cellHexPrism,
  cellSquamous,
  cellStellate,
  instanceCellPair,
  organicSlab,
  scatter2D,
  sumSurfaces,
  wavy,
} from '@/engine/organic'

const W = 80 // block width (x), 800 µm
const D = 50 // block depth (z), 500 µm
const EPI = 5 // 50 µm
const STROMA = 45 // 450 µm
const ENDO = 0.8 // ~8 µm (slightly thickened from 5 µm for clear visibility at block scale)
const TOP = STROMA / 2 + EPI

// Shared wavy boundary surfaces (amplitude 4–8% of layer thickness, AI.md 10.1.1) so adjacent layers interlock with zero gaps.
const sEpiTop = sumSurfaces(TOP, wavy(0.55, 0.042, 11))
const sEpiBot = sumSurfaces(TOP - EPI, wavy(0.95, 0.048, 22))
const sEndoTop = sumSurfaces(TOP - EPI - STROMA, wavy(1.25, 0.036, 33))
const sEndoBot = sumSurfaces(TOP - EPI - STROMA - ENDO, wavy(0.85, 0.036, 33))

let ray: THREE_NS.Mesh | null = null
let rayT = -1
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
  title: { uz: 'Namuna v2: organik 3 qavat', en: 'Example v2: organic 3-layer block', la: 'Exemplum v2' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [96, 56, 126], target: [8, -4, 0] },
  zoomTo: { 'cornea-stroma': 'S1-cornea' },
  explode: {
    'cornea-epi': [0, 14, 0],
    'cornea-stroma': [0, 0, 0],
    'cornea-endo': [0, -14, 0],
  },
  // Atlas-style numbered layer brackets along the right front edge (x = W/2, z = D/2).
  layers: [
    { sid: 'cornea-epi', a: [W / 2, sEpiTop(W / 2, D / 2), D / 2], b: [W / 2, sEpiBot(W / 2, D / 2), D / 2] },
    { sid: 'cornea-stroma', a: [W / 2, sEpiBot(W / 2, D / 2), D / 2], b: [W / 2, sEndoTop(W / 2, D / 2), D / 2] },
    { sid: 'cornea-endo', a: [W / 2, sEndoTop(W / 2, D / 2), D / 2], b: [W / 2, sEndoBot(W / 2, D / 2), D / 2] },
  ],
  animations: [animation],

  build(ctx: SceneCtx) {
    const { THREE, root } = ctx

    // 1) Organic watertight layers (no flat boxes).
    const addLayer = (sid: string, geo: THREE_NS.BufferGeometry, opts?: { transparent?: boolean; opacity?: number }) => {
      const m = new THREE.Mesh(geo, ctx.material(sid, opts))
      m.userData.sid = sid
      root.add(m)
      return m
    }

    addLayer(
      'cornea-epi',
      organicSlab({ w: W, d: D, top: sEpiTop, bottom: sEpiBot, bevel: 0.7, seg: 28 }),
    )
    addLayer(
      'cornea-stroma',
      organicSlab({ w: W, d: D, top: sEpiBot, bottom: sEndoTop, bevel: 1.1, seg: 28 }),
      { transparent: true, opacity: 0.86 },
    )
    addLayer(
      'cornea-endo',
      organicSlab({ w: W, d: D, top: sEndoTop, bottom: sEndoBot, bevel: 0.25, seg: 24 }),
    )

    // 2) Cell-level "window" near the front cut face only (AI.md 10.1.2: ~60 µm = 6 units deep from z = +D/2),
    //    leaving the rest of the volume as clean organic tissue surface to preserve triangle budget.
    const WIN_D = 6 // 60 µm depth window from the front cut face
    const WIN_Z_CENTER = D / 2 - WIN_D * 0.5 - 0.8

    // 2a) Basal columnar + surface squamous epithelial cells in the front window.
    const basalPts = scatter2D({
      w: W - 6,
      d: WIN_D,
      minDist: 2.2,
      seed: 101,
      maxCount: 85,
    }).map(([x, z]): [number, number] => [x, WIN_Z_CENTER + z])

    const basalPair = cellColumnar({ radius: 0.68, height: 2.4 })
    root.add(
      instanceCellPair(basalPair, ctx.material('cornea-epi-basal'), ctx.material('keratocyte'), basalPts, {
        sid: 'cornea-epi-basal',
        y: (x, z) => sEpiBot(x, z) + 1.35,
        jitter: 0.14,
        tilt: 0.06,
        seed: 102,
      }),
    )

    const squamPts = scatter2D({
      w: W - 6,
      d: WIN_D,
      minDist: 3.4,
      seed: 103,
      maxCount: 45,
    }).map(([x, z]): [number, number] => [x, WIN_Z_CENTER + z])

    const squamPair = cellSquamous({ radius: 1.45, height: 0.5 })
    root.add(
      instanceCellPair(squamPair, ctx.material('cornea-epi-squam'), ctx.material('keratocyte'), squamPts, {
        sid: 'cornea-epi-squam',
        y: (x, z) => sEpiTop(x, z) - 0.35,
        jitter: 0.15,
        tilt: 0.05,
        seed: 104,
      }),
    )

    // 2b) Stromal keratocytes (stellate cells with radiating processes) restricted to the front window
    //     across 7 lamellae. Picking any keratocyte enables "Hujayrani ko'rish" → opens src/cells/_example.ts.
    const keraPair = cellStellate({ radius: 2.2, height: 0.65, arms: 5, seed: 19 })
    const keraPts: [number, number][] = []
    const keraLamella: number[] = []
    const LAMELLAE = 7
    for (let l = 0; l < LAMELLAE; l++) {
      const pts = scatter2D({ w: W - 8, d: WIN_D + 2, minDist: 6.2, seed: 200 + l * 17, maxCount: 16 })
      for (const [x, z] of pts) {
        keraPts.push([x, WIN_Z_CENTER + z])
        keraLamella.push(l)
      }
    }
    root.add(
      instanceCellPair(keraPair, ctx.material('keratocyte'), ctx.material('r04-onl'), keraPts, {
        sid: 'keratocyte',
        nucSid: 'keratocyte',
        y: (x, z, i) => {
          const t = (keraLamella[i] + 0.5) / LAMELLAE
          return sEpiBot(x, z) * (1 - t) + sEndoTop(x, z) * t
        },
        jitter: 0.15,
        tilt: 0.04,
        seed: 205,
      }),
    )

    // 2c) Endothelial hexagonal mosaic in the front window.
    const endoPts = scatter2D({
      w: W - 6,
      d: WIN_D,
      minDist: 2.4,
      seed: 301,
      maxCount: 75,
    }).map(([x, z]): [number, number] => [x, WIN_Z_CENTER + z])

    const endoPair = cellHexPrism({ radius: 1.2, height: 0.72 })
    root.add(
      instanceCellPair(endoPair, ctx.material('cornea-endo'), ctx.material('keratocyte'), endoPts, {
        sid: 'cornea-endo',
        y: (x, z) => (sEndoTop(x, z) + sEndoBot(x, z)) * 0.5 - 0.1,
        jitter: 0.12,
        tilt: 0.03,
        seed: 302,
      }),
    )

    // 3) Helper (not a structure): light ray of the animation.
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
