import type { SceneModule } from '@/contract'
import {
  buildCiliaryAndZonuleDetails,
  buildEpiscleralVessels,
  buildOpticNerveAndVessels,
  buildRectusTendons,
  buildScleraTexture,
} from './details'
import {
  LIMBAL_ANGLE,
  OUTER_RADIUS,
  band,
  choroidalInner,
  cornealProfile,
  hemiMesh,
  lensProfile,
  retinalInner,
  scleralInner,
  wall,
  wallPoint,
  type MeridianPoint,
} from './geometry'

function serrateInnerEdge(mesh: { geometry: import('three').BufferGeometry }) {
  const positions = mesh.geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    // Keep the z = 0 cut meridian untouched so adjacent bands meet cleanly with zero overlap.
    if (Math.abs(z) < 0.05) continue
    const radius = Math.hypot(y, z)
    if (radius < 1e-4) continue
    const alongRim = (Math.atan2(Math.max(0, -z), y) * 12) / Math.PI
    const tooth = 1 - Math.abs(alongRim - Math.round(alongRim)) * 2
    const angle = 0.022 * tooth - 0.008
    const scale = (radius * Math.cos(angle) - x * Math.sin(angle)) / radius
    positions.setXYZ(i, x * Math.cos(angle) + radius * Math.sin(angle), y * scale, z * scale)
  }
  mesh.geometry.computeVertexNormals()
}

// Bracket anchors along the superior wall cut face (at angle 75°, clear of the ScaleBar and slide panel).
const bracketOuter = wallPoint(75, OUTER_RADIUS)
const bracketScleraIn = wallPoint(75, scleralInner(75))
const bracketChoroidIn = wallPoint(75, choroidalInner(75))
const bracketRetinaIn = wallPoint(75, retinalInner(75))

const scene: SceneModule = {
  id: 'S0-bulbus',
  title: { uz: 'Ko‘z olmasi · meridional kesma', en: 'Eyeball · meridional section', la: 'Bulbus oculi' },
  scale: '1 birlik = 1 mm',
  frame: { position: [14, 10, 44], target: [-1.5, 0, -1.5] },
  zoomTo: {
    cornea: 'S1-cornea', limbus: 'S1-cornea',
    iris: 'S1-uvea', 'corpus-ciliare': 'S1-uvea', 'processus-ciliares': 'S1-uvea',
    sclera: 'S1-wall', choroidea: 'S1-wall', 'tunica-vasculosa': 'S1-wall',
    lens: 'S1-lens',
    retina: 'S2-retina', 'pars-optica': 'S2-retina',
    macula: 'S2-fovea', 'discus-n-optici': 'S2-fovea',
  },
  layers: [
    { sid: 'sclera', a: [bracketOuter[0], bracketOuter[1], 0.05], b: [bracketScleraIn[0], bracketScleraIn[1], 0.05] },
    { sid: 'choroidea', a: [bracketScleraIn[0], bracketScleraIn[1], 0.05], b: [bracketChoroidIn[0], bracketChoroidIn[1], 0.05] },
    { sid: 'retina', a: [bracketChoroidIn[0], bracketChoroidIn[1], 0.05], b: [bracketRetinaIn[0], bracketRetinaIn[1], 0.05] },
  ],
  build(ctx) {
    const { THREE } = ctx
    const globe = () => OUTER_RADIUS

    // 1. Three concentric coats — exact shared radial & angular boundaries, zero overlap.
    band(ctx, 'sclera', 0, 136, globe, scleralInner)
    band(ctx, 'tunica-fibrosa', 136, 147, globe, scleralInner)
    band(ctx, 'limbus', 147, LIMBAL_ANGLE, globe, scleralInner)

    band(ctx, 'choroidea', 0, 118, scleralInner, choroidalInner)
    band(ctx, 'tunica-vasculosa', 118, 135, scleralInner, choroidalInner)

    band(ctx, 'retina', 0, 45, choroidalInner, retinalInner)
    band(ctx, 'pars-optica', 45, 132.5, choroidalInner, retinalInner)

    const ora = band(ctx, 'ora-serrata', 132.5, 135, choroidalInner, retinalInner)
    serrateInnerEdge(ora)

    // 2. Cornea — exact shared endpoints with limbus outer & inner edges.
    const corneaBack = cornealProfile(true)
    const corneaFront = cornealProfile(false)
    hemiMesh(ctx, 'cornea', [...corneaBack, ...corneaFront.slice().reverse()], { opacity: 0.56 })

    // 3. Anterior uvea — cleanly partitioned with exact shared curves (fixes corpus-ciliare / processus-ciliares overlap).
    const pCho135 = wallPoint(135, choroidalInner(135))
    const pRet135 = wallPoint(135, retinalInner(135))
    const pScl150 = wallPoint(LIMBAL_ANGLE, scleralInner(LIMBAL_ANGLE))

    const ciliaryOuter = wall(135, LIMBAL_ANGLE, scleralInner, 2.5)
    const irisRootAnt: MeridianPoint = [9.32, 5.48]
    const irisRootPost: MeridianPoint = [9.02, 5.40]

    // Boundary shared between corpus-ciliare (outer) and processus-ciliares (inner)
    const ciliaryToProcess: MeridianPoint[] = [
      irisRootPost,
      [8.88, 5.75],
      [8.65, 6.22],
      [8.38, 6.80],
    ]
    // Boundary shared between corpus-ciliare (pars plana) and pars-caeca
    const parsPlanaOuter: MeridianPoint[] = [
      [8.38, 6.80],
      [8.12, 7.40],
      pCho135,
    ]
    // Inner contour of processus-ciliares (shared with pars-caeca)
    const processInner: MeridianPoint[] = [
      [8.38, 6.80],
      [8.22, 6.18],
      [8.26, 5.58],
      [8.54, 5.20],
      [8.82, 5.18],
      irisRootPost,
    ]
    // Inner surface of pars-caeca facing posterior chamber & vitreous
    const parsCaecaInner: MeridianPoint[] = [
      pRet135,
      [8.00, 7.34],
      [8.24, 6.75],
      [8.08, 6.15],
      [8.12, 5.52],
      [8.44, 5.08],
      [8.78, 5.05],
      [9.00, 5.30],
    ]

    hemiMesh(ctx, 'corpus-ciliare', [
      ...ciliaryOuter,
      irisRootAnt,
      ...ciliaryToProcess,
      ...parsPlanaOuter.slice(1),
    ])

    hemiMesh(ctx, 'processus-ciliares', [
      ...ciliaryToProcess,
      ...processInner.slice(1),
    ])

    hemiMesh(ctx, 'pars-caeca', [
      pCho135,
      [8.12, 7.40],
      ...processInner,
      ...parsCaecaInner.slice().reverse(),
    ])

    // Iris: cleanly attached at irisRootAnt..irisRootPost, tapering to pupillary margin
    const irisAnt: MeridianPoint[] = [
      irisRootAnt,
      [9.44, 4.45],
      [9.54, 3.15],
      [9.56, 1.85],
    ]
    const irisPost: MeridianPoint[] = [
      [9.28, 1.85],
      [9.24, 3.15],
      [9.14, 4.45],
      [9.00, 5.30],
      irisRootPost,
    ]
    hemiMesh(ctx, 'iris', [...irisAnt, ...irisPost])

    hemiMesh(
      ctx,
      'pupilla',
      [
        [9.28, 0],
        [9.28, 1.85],
        [9.56, 1.85],
        [9.56, 0],
      ],
      { opacity: 0.19 },
    )

    // 4. Lens
    const lensFront = lensProfile('front')
    const lensBack = lensProfile('back')
    hemiMesh(ctx, 'lens', [...lensBack, ...lensFront.slice(0, -1).reverse()], { opacity: 0.84 })

    // 5. Anterior & posterior chambers — exact shared boundaries with cornea, iris, pars-caeca, lens.
    const anteriorBack: MeridianPoint[] = [
      [9.56, 0],
      ...irisAnt.slice().reverse(),
      pScl150,
    ]
    hemiMesh(ctx, 'camera-anterior', [...anteriorBack, ...corneaBack.slice(0, -1).reverse()], { opacity: 0.17 })

    // Posterior chamber: behind iris, bounded laterally by pars-caeca, posteriorly by anterior lens
    const lensFrontToPupil = lensFront.filter(([, r]) => r >= 1.85)
    hemiMesh(
      ctx,
      'camera-posterior',
      [
        ...irisPost.slice(0, -1),
        [8.78, 5.05],
        [8.44, 5.08],
        [8.12, 5.52],
        ...lensFrontToPupil.slice().reverse(),
      ],
      { opacity: 0.34 },
    )

    // 6. Vitreous body & hyaloid canal
    const vitreousEdge: MeridianPoint[] = [
      ...wall(0, 135, retinalInner),
      [8.00, 7.34],
      [8.24, 6.75],
      [8.08, 6.15],
      [8.12, 5.52],
      ...lensBack.slice().reverse(),
    ]
    hemiMesh(ctx, 'vitreous', vitreousEdge, { opacity: 0.19 })

    const canal = hemiMesh(
      ctx,
      'canalis-hyaloideus',
      [
        [-10.42, 0],
        [-10.42, 0.21],
        [-7.5, 0.19],
        [-4.0, 0.13],
        [0, 0.12],
        [5.18, 0.20],
        [5.18, 0],
      ],
      { opacity: 0.62, segs: 32 },
    )
    const canalPositions = canal.geometry.getAttribute('position')
    for (let i = 0; i < canalPositions.count; i++) {
      const fromLens = Math.max(0, (5.18 - canalPositions.getX(i)) / 15.6)
      canalPositions.setY(i, canalPositions.getY(i) - 2.65 * fromLens ** 1.4)
    }
    canal.geometry.computeVertexNormals()

    // 7. Optic nerve with meningeal sheaths, central vessels & retinal arcades
    buildOpticNerveAndVessels(ctx)

    // 8. Retinal landmarks: optic disc (slightly elevated papilla) and macula lutea
    const landmark = (sid: string, x: number, y: number, width: number, height: number) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), ctx.material(sid))
      mesh.position.set(x, y, -0.04)
      mesh.scale.set(width, height, 0.22)
      mesh.userData.sid = sid
      ctx.root.add(mesh)
    }
    landmark('discus-n-optici', -10.35, -2.65, 0.24, 0.85)
    landmark('macula', -10.52, 1.35, 0.20, 1.05)

    // 9. Surface realism: scleral fibrous texture, episcleral vessels, rectus muscle tendon stumps, ciliary/zonule details
    buildScleraTexture(ctx)
    buildEpiscleralVessels(ctx)
    buildRectusTendons(ctx)
    buildCiliaryAndZonuleDetails(ctx)
  },
}

export default scene
