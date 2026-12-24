// S2-fovea — Sariq dog' (macula, fovea centralis) va ko'r dog' (discus nervi optici, lamina cribrosa).
// AG-2. Units: 1 unit = 10 µm (content/registry.json scenes['S2-fovea'].scale).
//
// One continuous meridional strip of the posterior pole (layout.ts): fovea at x = 0, disc 3.5 mm nasal.
// Front face (z = 0) = section through both centres, like To'xtayev figs 11.11–11.12 and atlas p. 61–62.
//  - Fovea: pit Ø 1.5 mm; inner layers (INL, IPL, GCL, NFL) pushed to the rim; only long thin cones in the
//    350 µm rod-free foveola; vessels stop at the FAZ ring (Ø ≈ 580 µm). To'xtayev pp. 410–411.
//  - Blind spot: no photoreceptors (all layers but the NFL end at the margin), NFL fibres turn into the disc,
//    pass the lamina cribrosa pores and form the optic nerve; central artery + vein emerge from the cup.

import type * as THREE_NS from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SceneAnimation, SceneCtx, SceneModule } from '@/contract'
import {
  CUP_Y,
  FAZ_R,
  FOVEA_R,
  FOVEOLA_R,
  LAM_BOT,
  LAM_TOP,
  LAYER_SIDS,
  MACULA_R,
  NERVE_BOT,
  RD_X,
  RD_Z,
  X0,
  X1,
  XD,
  discD,
  mulberry32,
  profile,
  xSamples,
  zSamples,
} from './layout'
import { drapeGeometry, lamPores, laminaGeometry, nerveGeometry, slabGeometry } from './geo'
import { taperTube } from './tube'

const FRONT_Z = 0.45 // cells drawn on the cut face (z = 0) sit just in front of it

/* ------------------------------------------------------------------ animation: light path */

let rays: THREE_NS.Mesh[] = []
let rayT = -1
const RAY_DUR = 12
const RAY_SPEC = [
  // x, start t, stop y-fn
  { x: 0, t0: 0.2, stop: () => profile(0, 0).y[1] + 0.5 }, // foveola: straight onto the cones
  { x: -115, t0: 6.2, stop: () => profile(-115, 0).y[1] + 0.5 }, // parafovea: through all inner layers
  { x: XD - 22, t0: 9.2, stop: () => -120 }, // disc: nothing to catch it → passes into the nerve
]

const lightAnim: SceneAnimation = {
  id: 'fovea-light',
  title: { uz: "Yorug'lik foveada va ko'r dog'da", en: 'Light at the fovea and the blind spot' },
  duration: RAY_DUR,
  steps: [
    {
      t: 0,
      caption: {
        uz: "Markaziy chuqurcha: yorug'lik to'g'ridan-to'g'ri kolbachalarga tushadi (To'xtayev, 411-bet)",
        en: 'Fovea: light falls straight onto the cones',
      },
      sid: 'fovea',
    },
    {
      t: 3,
      caption: {
        uz: "Markazda faqat uzun va ingichka kolbachalar; tomirlar ularning ustidan o'tmaydi (410–411-betlar)",
        en: 'Only long, thin cones in the centre; no vessels over them',
      },
      sid: 'cone',
    },
    {
      t: 6,
      caption: {
        uz: "Parafoveada nur avval ganglionar, ichki qavatlar va tomirlar orqali o'tadi (invertirlangan to'r parda, 410-bet)",
        en: 'Parafovea: light first crosses the inner layers (inverted retina)',
      },
      sid: 'r08-gcl',
    },
    {
      t: 9,
      caption: {
        uz: "Ko'r dog': fotoretseptorlar yo'q, faqat nerv tolalari — yorug'lik sezilmaydi (411-bet)",
        en: 'Blind spot: no photoreceptors, only nerve fibres — light is not detected',
      },
      sid: 'discus-n-optici',
    },
  ],
  play() {
    rayT = 0
  },
  stop() {
    rayT = -1
    for (const r of rays) r.visible = false
  },
}

/* ------------------------------------------------------------------ module */

const explode: Record<string, [number, number, number]> = {
  sclera: [0, -30, 0],
  'lamina-cribrosa': [0, -30, 0],
  'n-opticus': [0, -42, 0],
  choroidea: [0, -14, 0],
  'retinal-vessels': [0, 62, 0],
  fovea: [0, 62, 0],
  macula: [0, 62, 0],
  'discus-n-optici': [0, 62, 0],
  rod: [0, 6, 0],
  cone: [0, 6, 0],
  bipolar: [0, 30, 0],
  ganglion: [0, 42, 0],
}
LAYER_SIDS.forEach((sid, i) => (explode[sid] = [0, i * 6, 0]))

const FOVEA_BRACKET_X = X1 - 6
const FOVEA_BRACKET_P = profile(FOVEA_BRACKET_X, 0)

const scene: SceneModule = {
  id: 'S2-fovea',
  title: { uz: "Sariq dog' va ko'r dog'", en: 'Macula, fovea and optic disc', la: 'Macula lutea et discus nervi optici' },
  scale: '1 birlik = 10 mkm',
  // Pulled back + shifted slightly right so the full fovea–disc strip and right-side brackets fit cleanly.
  frame: { position: [78, 372, 668], target: [200, -25, -45] },
  layers: [
    { sid: 'r09-nfl', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[10], 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[8], 0] },
    { sid: 'r08-gcl', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[8], 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[7], 0] },
    { sid: 'r06-inl', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[6], 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[5], 0] },
    { sid: 'r04-onl', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[4], 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[3], 0] },
    { sid: 'r01-rpe', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[1], 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.y[0], 0] },
    { sid: 'choroidea', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.chTop, 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.chBot, 0] },
    { sid: 'sclera', a: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.chBot, 0], b: [FOVEA_BRACKET_X, FOVEA_BRACKET_P.scBot, 0] },
  ],
  zoomTo: {
    cone: 'S3-photoreceptor',
    rod: 'S3-photoreceptor',
    'r02-photoreceptor-layer': 'S3-photoreceptor',
    'r01-rpe': 'S2-retina',
    'r04-onl': 'S2-retina',
    'r05-opl': 'S2-retina',
    'r06-inl': 'S2-retina',
    'r07-ipl': 'S2-retina',
    'r08-gcl': 'S2-retina',
    'r09-nfl': 'S2-retina',
    choroidea: 'S1-uvea',
  },
  explode,
  animations: [lightAnim],

  build(ctx: SceneCtx) {
    const { THREE, root } = ctx
    const add = (obj: THREE_NS.Object3D, sid: string) => {
      obj.userData.sid = sid
      root.add(obj)
      return obj
    }

    /* 1) Wall layers: sclera, choroid, r01–r10 as closed height-field slabs ------------------ */
    const xs = xSamples()
    const zs = zSamples()
    const n = xs.length * zs.length
    const B = Array.from({ length: 11 }, () => new Float32Array(n))
    const chTop = new Float32Array(n)
    const chBot = new Float32Array(n)
    const scBot = new Float32Array(n)
    for (let j = 0; j < zs.length; j++)
      for (let i = 0; i < xs.length; i++) {
        const k = j * xs.length + i
        const p = profile(xs[i], zs[j])
        for (let l = 0; l < 11; l++) B[l][k] = p.y[l]
        chTop[k] = p.chTop
        chBot[k] = p.chBot
        scBot[k] = p.scBot
      }
    add(new THREE.Mesh(slabGeometry(THREE, xs, zs, scBot, chBot), ctx.material('sclera')), 'sclera')
    add(new THREE.Mesh(slabGeometry(THREE, xs, zs, chBot, chTop), ctx.material('choroidea')), 'choroidea')
    LAYER_SIDS.forEach((sid, l) => {
      // NFL is translucent so its fibre bundles can be followed into the disc.
      const mat = sid === 'r09-nfl' ? ctx.material(sid, { opacity: 0.5 }) : ctx.material(sid)
      add(new THREE.Mesh(slabGeometry(THREE, xs, zs, B[l], B[l + 1]), mat), sid)
    })

    /* 2) Optic nerve head: lamina cribrosa + optic nerve -------------------------------------- */
    add(new THREE.Mesh(laminaGeometry(THREE), ctx.material('lamina-cribrosa')), 'lamina-cribrosa')
    add(new THREE.Mesh(nerveGeometry(THREE, (g) => mergeGeometries(g)), ctx.material('n-opticus', { opacity: 0.42 })), 'n-opticus')

    /* 3) Surface overlays: macula (annulus), fovea (pit), disc (cup + rim) -------------------- */
    const ov = (sid: string, g: THREE_NS.BufferGeometry, opacity: number) => {
      const m = new THREE.Mesh(g, ctx.material(sid, { opacity }))
      m.userData.noCap = true
      add(m, sid)
    }
    ov('fovea', drapeGeometry(THREE, 0, 0, FOVEA_R, 1, 1, 0.25, 18, 40), 0.32)
    ov('macula', drapeGeometry(THREE, 0, FOVEA_R, MACULA_R, 1, 1, 0.25, 6, 40), 0.38)
    ov('discus-n-optici', drapeGeometry(THREE, XD, 0, 1.02, RD_X, RD_Z, 0.35, 16, 36), 0.4)

    /* 4) NFL bundles: along the surface → turn into the disc → through the lamina pores → nerve */
    const { pores, vessel } = lamPores()
    const rnd = mulberry32(11)
    const bundles: THREE_NS.BufferGeometry[] = []
    const sorted = [...pores].sort((a, b) => Math.atan2(a.z, a.x - XD) - Math.atan2(b.z, b.x - XD))
    sorted.forEach((pore) => {
      const th = Math.atan2(pore.z, pore.x - XD) // (-π, 0)
      const toFovea = th < -2.5 // papillomacular bundles start much further temporally
      const ds = 50 + rnd() * 90 + (toFovea ? 120 : 0)
      const at = (f: number, extra = 0): [number, number] => {
        const x = XD + (RD_X * f + extra) * Math.cos(th)
        const z = Math.max(-98, Math.min(-3, (RD_Z * f + extra) * Math.sin(th)))
        return [Math.min(X1 - 2, Math.max(X0 + 2, x)), z]
      }
      const nflMid = (x: number, z: number) => {
        const p = profile(x, z)
        return (p.y[8] + p.y[9]) / 2
      }
      const [x0, z0] = at(1, ds)
      const [x1, z1] = at(1.15)
      const [x2, z2] = at(0.8)
      const p2 = profile(x2, z2)
      const pts: [number, number, number][] = [
        [x0, nflMid(x0, z0), z0],
        [x1, nflMid(x1, z1), z1],
        [x2, (p2.y[0] + p2.y[10]) / 2 + 2, z2],
        [pore.x, LAM_TOP + 5, pore.z],
        [pore.x, (LAM_TOP + LAM_BOT) / 2, pore.z],
        [pore.x, LAM_BOT - 5, pore.z],
        [XD + (pore.x - XD) * 1.25, LAM_BOT - 60, pore.z * 1.25],
        [XD + (pore.x - XD) * 1.3, NERVE_BOT + 4, pore.z * 1.3],
      ]
      bundles.push(taperTube(THREE, pts, 1.4, 2.6, 40, 6))
    })
    add(new THREE.Mesh(mergeGeometries(bundles), ctx.material('r09-nfl')), 'r09-nfl')

    /* 5) Retinal vessels: central artery + vein emerge from the cup, arcades stop at the FAZ ---- */
    const vessels: THREE_NS.BufferGeometry[] = []
    const surf = (pts: [number, number][], r0: number, r1: number, lead: [number, number, number][] = []) => {
      const n = pts.length
      const p3: [number, number, number][] = [
        ...lead,
        ...pts.map(([x, z], i) => {
          const r = r0 + ((r1 - r0) * i) / Math.max(1, n - 1)
          return [x, profile(x, z).y[10] + r * 0.75, Math.min(-r - 0.3, z)] as [number, number, number]
        }),
      ]
      vessels.push(taperTube(THREE, p3, r0, r1, Math.max(24, n * 8), 8))
    }
    const trunk = (x: number, z: number): [number, number, number][] => [
      [x, NERVE_BOT + 6, z],
      [x, LAM_BOT - 30, z],
      [x, (LAM_TOP + LAM_BOT) / 2, z],
      [x, CUP_Y - 6, z],
    ]
    const ax = vessel.x - 5
    const vx = vessel.x + 5
    const vz = vessel.z
    // inferotemporal arcade (artery thinner, vein wider: A:V ≈ 2:3)
    surf([[ax, vz], [XD - 40, -35], [300, -62], [230, -84], [150, -95], [60, -97], [-40, -96], [-150, -92]], 3.2, 1.4, trunk(ax, vz))
    surf([[vx, vz], [XD - 35, -26], [300, -50], [230, -70], [150, -82], [60, -86], [-40, -86], [-150, -80]], 4.2, 1.9, trunk(vx, vz))
    // nasal branches
    surf([[ax, vz], [XD + 30, -50], [430, -80], [468, -90]], 3.0, 2.4)
    surf([[vx, vz], [XD + 45, -35], [440, -55], [468, -60]], 3.8, 3.1)
    // macular branches: end on the FAZ ring (no vessels over the foveolar cones)
    surf([[230, -84], [160, -60], [90, -40], [48, -22], [26, -13]], 1.6, 0.5)
    surf([[150, -82], [110, -55], [70, -42], [36, -16], [27, -11]], 1.8, 0.6)
    surf([[60, -97], [45, -70], [30, -45], [16, -25]], 1.4, 0.5)
    surf([[-40, -86], [-30, -55], [-20, -21]], 1.5, 0.55)
    surf([[ax, vz], [XD - 60, -12], [200, -15], [110, -11], [45, -7], [28, -4]], 1.6, 0.45)
    // perifoveal capillary ring = border of the foveal avascular zone
    const ring: [number, number][] = []
    for (let a = 0; a <= 24; a++) {
      const th = Math.PI + (Math.PI * a) / 24
      ring.push([FAZ_R * Math.cos(th), Math.min(-0.8, FAZ_R * Math.sin(th))])
    }
    surf(ring, 0.4, 0.4)
    add(new THREE.Mesh(mergeGeometries(vessels), ctx.material('retinal-vessels')), 'retinal-vessels')

    /* 6) Cells on the cut face: cones / rods (r02), INL (bipolar) and GCL (ganglion) nuclei ---- */
    // Schematic spacing (~1 cell / 10 µm), real diameters: foveal cones Ø ≈ 1.5–2 µm, parafoveal cone IS ≈ 6 µm, rods ≈ 2 µm.
    const coneProf = [
      [0.0, 0.0],
      [0.35, 0.02],
      [0.75, 0.42],
      [1.0, 0.62],
      [0.9, 0.82],
      [0.7, 1.0],
      [0.0, 1.0],
    ].map(([r, y]) => new THREE.Vector2(r, y))
    const coneGeo = new THREE.LatheGeometry(coneProf, 6)
    const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1)
    rodGeo.translate(0, 0.5, 0)
    const nucGeo = new THREE.IcosahedronGeometry(1, 0)
    const cones: THREE_NS.Matrix4[] = []
    const rodsM: THREE_NS.Matrix4[] = []
    const gcl: THREE_NS.Matrix4[] = []
    const inl: THREE_NS.Matrix4[] = []
    const q = new THREE.Quaternion()
    const S = new THREE.Vector3()
    const Pv = new THREE.Vector3()
    const crnd = mulberry32(5)
    let col = 0
    for (let x = X0 + 0.6; x < X1 - 0.6; x += 1.0) {
      const p = profile(x, 0)
      if (p.keep < 0.6) continue
      const r = Math.abs(x)
      const coneFrac = r < FOVEOLA_R ? 1 : Math.max(0.07, Math.exp(-(r - FOVEOLA_R) / 35))
      const h = p.y[2] - p.y[1]
      const isCone = crnd() < coneFrac
      if (isCone) {
        const rad = r < FOVEOLA_R ? 0.1 : Math.min(0.32, 0.1 + (r - FOVEOLA_R) * 0.006)
        Pv.set(x, p.y[1] + 0.05, FRONT_Z)
        S.set(rad, h - 0.1, rad)
        cones.push(new THREE.Matrix4().compose(Pv, q, S))
      } else {
        Pv.set(x, p.y[1] + 0.05, FRONT_Z)
        S.set(0.11, h - 0.1, 0.11)
        rodsM.push(new THREE.Matrix4().compose(Pv, q, S))
      }
      // inner nuclear + ganglion cell nuclei (only around the macula; schematic rows, 1.4 units apart)
      if (r < 170 && col++ % 2 === 0) {
        const fill = (y0: number, y1: number, out: THREE_NS.Matrix4[], rad: number) => {
          const rows = Math.floor((y1 - y0) / (rad * 2.3))
          for (let k = 0; k < rows; k++) {
            Pv.set(x + (crnd() - 0.5) * 0.3, y0 + rad * 1.15 + k * rad * 2.3, FRONT_Z)
            S.set(rad, rad * 0.95, rad * 0.6)
            out.push(new THREE.Matrix4().compose(Pv, q, S))
          }
        }
        fill(p.y[5], p.y[6], inl, 0.4)
        fill(p.y[7], p.y[8], gcl, 0.5)
      }
    }
    const inst = (geo: THREE_NS.BufferGeometry, sid: string, mats: THREE_NS.Matrix4[]) => {
      const m = new THREE.InstancedMesh(geo, ctx.material(sid), mats.length)
      mats.forEach((mm, i) => m.setMatrixAt(i, mm))
      m.instanceMatrix.needsUpdate = true
      m.computeBoundingSphere()
      m.userData.noCap = true
      m.userData.cellLayer = true
      add(m, sid)
    }
    inst(coneGeo, 'cone', cones)
    inst(rodGeo, 'rod', rodsM)
    inst(nucGeo, 'bipolar', inl)
    inst(nucGeo, 'ganglion', gcl)

    /* 7) Animation helpers: light rays in front of the cut face ------------------------------ */
    rays = RAY_SPEC.map(() => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 1, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: '#fff3a6', transparent: true, opacity: 0.85, depthWrite: false, clippingPlanes: ctx.clipPlanes }),
      )
      m.userData.helper = true
      m.userData.noCap = true
      m.visible = false
      root.add(m)
      return m
    })

    // The block is already open at z = 0, through the pit: the default cut passes just behind that face, not through the middle of the block.
    root.children[0].userData.cutBox = new THREE.Box3(new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 132.8))

    if (import.meta.env.DEV) {
      let tris = 0
      root.traverse((o) => {
        const mesh = o as THREE_NS.Mesh
        if (!mesh.isMesh) return
        const g = mesh.geometry
        const t = (g.index ? g.index.count : g.getAttribute('position').count) / 3
        tris += t * ((o as THREE_NS.InstancedMesh).isInstancedMesh ? (o as THREE_NS.InstancedMesh).count : 1)
      })
      console.info(`[S2-fovea] triangles: ${Math.round(tris)} (grid ${xs.length}×${zs.length}), disc ${discD(XD, 0)}`)
      ;(window as unknown as Record<string, number>).__ovTris = Math.round(tris)
    }
  },

  update(dt) {
    if (rayT < 0) return
    rayT += dt
    const top = 70
    RAY_SPEC.forEach((s, i) => {
      const m = rays[i]
      if (!m) return
      const k = Math.min(1, Math.max(0, (rayT - s.t0) / 1.6))
      m.visible = k > 0
      if (!m.visible) return
      const head = top + (s.stop() - top) * k
      m.scale.y = Math.max(0.01, top - head)
      m.position.set(s.x, (top + head) / 2, FRONT_Z + 1.2)
    })
  },

  dispose() {
    rays = []
    rayT = -1
  },
}

export default scene
