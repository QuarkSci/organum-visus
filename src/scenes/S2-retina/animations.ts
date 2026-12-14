import type * as THREE_NS from 'three'
import type { SceneAnimation, SceneCtx } from '@/contract'
import { BLOCK_D, BLOCK_W, LAYER_BY_SID, Y_BOT } from './layout'

interface PulseNode {
  mesh: THREE_NS.Mesh
  curve: THREE_NS.CatmullRomCurve3
  tStart: number
  tEnd: number
}

let lightBeam: THREE_NS.Mesh | null = null
let verticalGroup: THREE_NS.Group | null = null
let lateralGroup: THREE_NS.Group | null = null

let verticalNodes: PulseNode[] = []
let lateralNodes: PulseNode[] = []
let activeId: 'vertical-pathway' | 'lateral-convergence' | null = null
let elapsed = 0

const VERT_DUR = 10.5
const LAT_DUR = 11.5

function markHelper(obj: THREE_NS.Object3D) {
  obj.userData.helper = true
  obj.userData.noCap = true
}

function makeTubeAndPulse(
  ctx: SceneCtx,
  group: THREE_NS.Group,
  points: [number, number, number][],
  color: string,
  radius: number,
  tStart: number,
  tEnd: number,
  pulseRadius = 3.2,
): PulseNode {
  const { THREE } = ctx
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const tubeGeo = new THREE.TubeGeometry(curve, Math.max(12, points.length * 6), radius, 8, false)
  const tubeMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    clippingPlanes: ctx.clipPlanes,
  })
  const tube = new THREE.Mesh(tubeGeo, tubeMat)
  markHelper(tube)
  group.add(tube)

  const pulseMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.95,
    clippingPlanes: ctx.clipPlanes,
  })
  const haloMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    clippingPlanes: ctx.clipPlanes,
  })
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(pulseRadius * 0.62, 12, 10), pulseMat)
  const halo = new THREE.Mesh(new THREE.SphereGeometry(pulseRadius, 12, 10), haloMat)
  markHelper(pulse)
  markHelper(halo)
  pulse.add(halo)
  pulse.visible = false
  group.add(pulse)

  return { mesh: pulse, curve, tStart, tEnd }
}

/**
 * Permanent upward light-direction arrow next to the retinal block, mirroring Yushkantseva fig. 132
 * and To'xtayev p. 410 (inverted retina: light passes from ILM/vitreous up to photoreceptors).
 */
export function buildLightDirectionIndicator(ctx: SceneCtx) {
  const { THREE, root } = ctx
  const arrowGroup = new THREE.Group()
  markHelper(arrowGroup)

  const x = -BLOCK_W / 2 - 22
  const z = BLOCK_D / 2 - 12
  const y0 = Y_BOT - 18
  const y1 = LAYER_BY_SID['r02-photoreceptor-layer'].yMid + 14
  const shaftH = y1 - y0 - 18

  const arrowMat = new THREE.MeshStandardMaterial({
    color: '#f6c445',
    emissive: '#d99b16',
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
    clippingPlanes: ctx.clipPlanes,
  })

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, shaftH, 14), arrowMat)
  shaft.position.set(x, y0 + shaftH / 2, z)
  markHelper(shaft)
  arrowGroup.add(shaft)

  const head = new THREE.Mesh(new THREE.ConeGeometry(7.2, 18, 16), arrowMat)
  head.position.set(x, y0 + shaftH + 9, z)
  markHelper(head)
  arrowGroup.add(head)

  // Three small photon rings along the shaft to show inward-to-outer propagation clearly
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#fff2a6',
    transparent: true,
    opacity: 0.65,
    clippingPlanes: ctx.clipPlanes,
  })
  for (const frac of [0.18, 0.5, 0.82]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.7, 8, 18), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, y0 + shaftH * frac, z)
    markHelper(ring)
    arrowGroup.add(ring)
  }

  root.add(arrowGroup)
}

export function buildRetinaAnimations(ctx: SceneCtx) {
  const { THREE, root } = ctx
  const zFront = BLOCK_D / 2 + 4.5

  // -------------------------------------------------------------------------
  // Animation 1 helpers: Vertical pathway (Light -> Cone/Rod -> Bipolar -> Ganglion -> NFL)
  // -------------------------------------------------------------------------
  verticalGroup = new THREE.Group()
  markHelper(verticalGroup)
  verticalGroup.visible = false
  root.add(verticalGroup)

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe97d',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    clippingPlanes: ctx.clipPlanes,
  })
  lightBeam = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.5, 1, 18, 1, true), beamMat)
  markHelper(lightBeam)
  verticalGroup.add(lightBeam)

  verticalNodes = []
  const yRpe = LAYER_BY_SID['r01-rpe'].yBot + 2
  const yOs = LAYER_BY_SID['r02-photoreceptor-layer'].yMid + 10
  const yOnl = LAYER_BY_SID['r04-onl'].yMid
  const yOpl = LAYER_BY_SID['r05-opl'].yMid
  const yInl = LAYER_BY_SID['r06-inl'].yMid
  const yIpl = LAYER_BY_SID['r07-ipl'].yMid
  const yGcl = LAYER_BY_SID['r08-gcl'].yMid
  const yNfl = LAYER_BY_SID['r09-nfl'].yMid

  // Three parallel vertical columns (1 cone + 2 rods) activated by light, relaying down to NFL -> optic disc (+X)
  for (const [colIdx, x0] of ([-26, 4, 34] as number[]).entries()) {
    const dt = colIdx * 0.18
    // Photoreceptor OS -> ONL -> OPL terminal
    verticalNodes.push(
      makeTubeAndPulse(
        ctx,
        verticalGroup,
        [
          [x0, yRpe - 4, zFront],
          [x0, yOs, zFront],
          [x0, yOnl, zFront],
          [x0, yOpl, zFront],
        ],
        '#ff8b5e',
        1.15,
        2.1 + dt,
        4.4 + dt,
        3.4,
      ),
    )
    // Bipolar dendrite (OPL) -> soma (INL) -> axon terminal (IPL)
    verticalNodes.push(
      makeTubeAndPulse(
        ctx,
        verticalGroup,
        [
          [x0, yOpl, zFront],
          [x0 + 1.5, yInl, zFront],
          [x0 + 1.5, yIpl, zFront],
        ],
        '#4fd1ff',
        1.25,
        4.4 + dt,
        6.8 + dt,
        3.5,
      ),
    )
    // Ganglion dendrite (IPL) -> large soma (GCL) -> axon turning along NFL (+X toward optic disc)
    verticalNodes.push(
      makeTubeAndPulse(
        ctx,
        verticalGroup,
        [
          [x0 + 1.5, yIpl, zFront],
          [x0 + 2, yGcl, zFront],
          [x0 + 10, yNfl, zFront],
          [BLOCK_W / 2 - 6, yNfl - colIdx * 2.2, zFront],
        ],
        '#69f0ae',
        1.4,
        6.8 + dt,
        10.0,
        3.8,
      ),
    )
  }

  // -------------------------------------------------------------------------
  // Animation 2 helpers: Lateral pathway & convergence (16 rods -> 1 rod-bipolar vs 1:1 cone,
  // plus horizontal cell in OPL and amacrine cell in IPL — To'xtayev pp. 406–408)
  // -------------------------------------------------------------------------
  lateralGroup = new THREE.Group()
  markHelper(lateralGroup)
  lateralGroup.visible = false
  root.add(lateralGroup)

  lateralNodes = []
  const rodBipX = -38
  const rodBipZ = zFront

  // 16 converging rods distributed across a receptive-field patch (-90..+15 in X) -> 1 rod bipolar
  for (let i = 0; i < 16; i++) {
    const rx = -88 + (i % 8) * 14.5
    const rz = rodBipZ - (Math.floor(i / 8)) * 9
    const jitter = (i % 4) * 0.1
    lateralNodes.push(
      makeTubeAndPulse(
        ctx,
        lateralGroup,
        [
          [rx, yOs + 6, rz],
          [rx, yOnl, rz],
          [rx * 0.55 + rodBipX * 0.45, yOpl + 5, (rz + rodBipZ) * 0.5],
          [rodBipX, yOpl - 3, rodBipZ],
        ],
        '#7cc4ff',
        0.85,
        0.3 + jitter,
        3.3 + jitter,
        2.6,
      ),
    )
  }

  // Converged rod bipolar -> AII/amacrine divergence -> ganglion cell
  lateralNodes.push(
    makeTubeAndPulse(
      ctx,
      lateralGroup,
      [
        [rodBipX, yOpl - 3, rodBipZ],
        [rodBipX, yInl, rodBipZ],
        [rodBipX, yIpl - 4, rodBipZ],
      ],
      '#38bdf8',
      1.7,
      3.4,
      5.8,
      4.2,
    ),
  )

  // Cone 1:1 private midget pathway on the right (+58 X): 1 cone -> 1 cone bipolar -> 1 ganglion cell
  const coneX = 58
  lateralNodes.push(
    makeTubeAndPulse(
      ctx,
      lateralGroup,
      [
        [coneX, yOs + 4, rodBipZ],
        [coneX, yOnl + 18, rodBipZ],
        [coneX, yOpl, rodBipZ],
        [coneX, yInl, rodBipZ],
        [coneX, yIpl, rodBipZ],
        [coneX, yGcl, rodBipZ],
        [BLOCK_W / 2 - 5, yNfl + 2, rodBipZ],
      ],
      '#ffb74d',
      1.65,
      1.6,
      8.8,
      3.9,
    ),
  )

  // Horizontal cell lateral inhibition across OPL (connecting rod patch & cone pedicle)
  const horY = LAYER_BY_SID['r05-opl'].yBot + 3
  for (const targetX of [-82, 12, coneX]) {
    lateralNodes.push(
      makeTubeAndPulse(
        ctx,
        lateralGroup,
        [
          [-14, LAYER_BY_SID['r06-inl'].yTop - 6, rodBipZ],
          [-14, horY, rodBipZ],
          [targetX, horY + 3, rodBipZ],
        ],
        '#f472b6',
        1.3,
        4.4,
        7.3,
        3.3,
      ),
    )
  }

  // Amacrine cell lateral integration across IPL -> converging onto ganglion cells -> NFL
  const amaY = LAYER_BY_SID['r07-ipl'].yMid
  for (const gx of [-42, 8, coneX]) {
    lateralNodes.push(
      makeTubeAndPulse(
        ctx,
        lateralGroup,
        [
          [rodBipX, yIpl - 4, rodBipZ],
          [-8, LAYER_BY_SID['r06-inl'].yBot + 6, rodBipZ],
          [gx, amaY - 4, rodBipZ],
          [gx, yGcl, rodBipZ],
          [BLOCK_W / 2 - 5, yNfl - 2, rodBipZ],
        ],
        '#c084fc',
        1.3,
        6.4,
        10.9,
        3.4,
      ),
    )
  }
}

function stepNodes(nodes: PulseNode[], t: number) {
  for (const n of nodes) {
    if (t < n.tStart || t > n.tEnd) {
      n.mesh.visible = false
      continue
    }
    n.mesh.visible = true
    const u = Math.max(0, Math.min(1, (t - n.tStart) / Math.max(0.001, n.tEnd - n.tStart)))
    n.curve.getPointAt(u, n.mesh.position)
    const s = 0.85 + 0.25 * Math.sin(u * Math.PI)
    n.mesh.scale.setScalar(s)
  }
}

export function updateRetinaAnimations(dt: number) {
  if (!activeId) return
  elapsed += dt

  if (activeId === 'vertical-pathway') {
    if (lightBeam) {
      const zFront = BLOCK_D / 2 + 4.5
      const yStart = Y_BOT - 22
      const yEnd = LAYER_BY_SID['r02-photoreceptor-layer'].yTop - 6
      const k = Math.min(1, elapsed / 2.2)
      const head = yStart + (yEnd - yStart) * k
      const h = Math.max(1, head - yStart)
      lightBeam.visible = elapsed < 4.2
      lightBeam.scale.set(1, h, 1)
      lightBeam.position.set(4, yStart + h / 2, zFront)
    }
    stepNodes(verticalNodes, elapsed)
  } else if (activeId === 'lateral-convergence') {
    stepNodes(lateralNodes, elapsed)
  }
}

export function disposeRetinaAnimations() {
  activeId = null
  elapsed = 0
  lightBeam = null
  verticalGroup = null
  lateralGroup = null
  verticalNodes = []
  lateralNodes = []
}

export const retinaAnimations: SceneAnimation[] = [
  {
    id: 'vertical-pathway',
    title: {
      uz: "1. Vertikal yo'l (invertirlangan to'r parda)",
      en: '1. Vertical pathway (inverted retina)',
    },
    duration: VERT_DUR,
    steps: [
      {
        t: 0,
        sid: 'r10-ilm',
        caption: {
          uz: "To'r parda invertirlangan: yorug'lik avval ILM va barcha ichki qavatlardan o'tib fotoretseptorlarga yo'naladi (To'xtayev 410-bet).",
          en: 'Inverted retina: light first traverses ILM and all inner layers toward the photoreceptors.',
        },
      },
      {
        t: 2.1,
        sid: 'r02-photoreceptor-layer',
        caption: {
          uz: "Fotoretseptor tashqi segmentida yorug'lik yutilib, qo'zg'alish ONL orqali OPL dagi sinapslarga tushadi.",
          en: 'Photoreceptor outer segments absorb light and relay the signal across ONL to OPL synapses.',
        },
      },
      {
        t: 4.4,
        sid: 'bipolar',
        caption: {
          uz: "Bipolyar neyronlar (INL) OPL da fotoretseptorlardan impuls olib, IPL ga vertikal uzatadi.",
          en: 'Bipolar neurons (INL) receive input in OPL and relay it vertically into IPL.',
        },
      },
      {
        t: 6.8,
        sid: 'ganglion',
        caption: {
          uz: "IPL da impuls yirik multipolyar ganglionar neyronlarga (GCL) o'tadi.",
          en: 'In IPL the signal activates large multipolar ganglion neurons (GCL).',
        },
      },
      {
        t: 8.4,
        sid: 'r09-nfl',
        caption: {
          uz: "Ganglionar aksonlar nerv tolalari qavatini (NFL) hosil qilib, ko'ruv nervi diski tomonga yo'naladi.",
          en: 'Ganglion axons form the nerve fiber layer (NFL) and travel toward the optic disc.',
        },
      },
    ],
    play() {
      activeId = 'vertical-pathway'
      elapsed = 0
      if (lateralGroup) lateralGroup.visible = false
      if (verticalGroup) verticalGroup.visible = true
    },
    stop() {
      activeId = null
      if (verticalGroup) verticalGroup.visible = false
    },
  },
  {
    id: 'lateral-convergence',
    title: {
      uz: "2. Lateral yo'l va konvergensiya (15–20 : 1 vs 1 : 1)",
      en: '2. Lateral pathway & convergence (15–20 : 1 vs 1 : 1)',
    },
    duration: LAT_DUR,
    steps: [
      {
        t: 0,
        sid: 'rod',
        caption: {
          uz: "Konvergensiya: 15–20 ta tayoqcha OPL da bitta bipolyar neyronga yig'iladi — xira yorug'likka yuqori sezgirlik (To'xtayev 407-bet).",
          en: '15–20 rods converge onto a single bipolar neuron in OPL for high dim-light sensitivity.',
        },
      },
      {
        t: 2.4,
        sid: 'cone',
        caption: {
          uz: "Kolbacha esa o'z bipolyar neyroni bilan 1:1 bog'lanadi — yuqori ko'rish o'tkirligi va rang ajratish.",
          en: 'A cone connects 1:1 to its midget bipolar cell, preserving high visual acuity.',
        },
      },
      {
        t: 4.4,
        sid: 'horizontal',
        caption: {
          uz: "Lateral yo'l (1-daraja): gorizontal neyronlar OPL da fotoretseptor sinapslarini yonlama bog'lab, kontrastni kuchaytiradi.",
          en: 'Horizontal neurons mediate lateral inhibition across photoreceptor synapses in OPL.',
        },
      },
      {
        t: 6.5,
        sid: 'amacrine',
        caption: {
          uz: "Lateral yo'l (2-daraja): amakrin interneyronlar IPL da bipolyar va ganglionar signallarni modulyatsiya va integratsiya qiladi.",
          en: 'Amacrine interneurons modulate and integrate bipolar-to-ganglion signals across IPL.',
        },
      },
      {
        t: 9.0,
        sid: 'ganglion',
        caption: {
          uz: "Ganglionar neyronlar vertikal va lateral signallarni jamlab, NFL orqali bosh miyaga uzatadi (To'xtayev 408-bet).",
          en: 'Ganglion cells integrate both vertical and lateral pathways and project via NFL to the brain.',
        },
      },
    ],
    play() {
      activeId = 'lateral-convergence'
      elapsed = 0
      if (verticalGroup) verticalGroup.visible = false
      if (lateralGroup) lateralGroup.visible = true
    },
    stop() {
      activeId = null
      if (lateralGroup) lateralGroup.visible = false
    },
  },
]
