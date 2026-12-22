import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BufferGeometry } from 'three'
import type { SceneCtx, SceneModule } from '@/contract'

type MeridianPoint = [x: number, radius: number]

const outerRadius = 11.85
const limbalAngle = 150
const cornealRadius = 7.8
const limbalRadius = outerRadius / 2
const limbalX = outerRadius * Math.sqrt(3) / 2

const radians = (degrees: number) => degrees * Math.PI / 180

function wall(from: number, to: number, radiusAt: (angle: number) => number): MeridianPoint[] {
  const sections = Math.ceil((to - from) / 4)
  return Array.from({ length: sections + 1 }, (_, i) => {
    const angle = from + (to - from) * i / sections
    const r = radiusAt(angle)
    return [-r * Math.cos(radians(angle)), r * Math.sin(radians(angle))]
  })
}

function scleralThickness(angle: number) {
  if (angle <= 90) return 1.2 - 0.65 * angle / 90
  return 0.55 - 0.17 * Math.sin(radians((angle - 90) * 3))
}

const scleralInner = (angle: number) => outerRadius - scleralThickness(angle)
const choroidalInner = (angle: number) => scleralInner(angle) - (0.24 - 0.12 * angle / limbalAngle)
const retinalInner = (angle: number) => choroidalInner(angle) - (0.29 - 0.14 * angle / limbalAngle)

function lensProfile(side: 'front' | 'back'): MeridianPoint[] {
  return Array.from({ length: 19 }, (_, i) => {
    const angle = i * Math.PI / 36
    return [7.14 + (side === 'front' ? 2.31 : -2.14) * Math.cos(angle), 4.73 * Math.sin(angle)]
  })
}

function cornealProfile(posterior: boolean): MeridianPoint[] {
  const centerX = limbalX - Math.sqrt(cornealRadius ** 2 - limbalRadius ** 2)
  return Array.from({ length: 25 }, (_, i) => {
    const fraction = i / 24
    const r = limbalRadius * fraction
    const thickness = posterior ? 0.55 + 0.125 * fraction ** 2 : 0
    const ratio = (cornealRadius - thickness) / cornealRadius
    return [centerX + Math.sqrt(cornealRadius ** 2 - r ** 2) * ratio, r * ratio]
  })
}

/** Turn an axial profile into a solid half-revolution, including the exposed meridian. */
function hemiMesh(ctx: SceneCtx, sid: string, profile: MeridianPoint[], opacity = 1) {
  const { THREE } = ctx
  const first = profile[0]
  const last = profile[profile.length - 1]
  const closed = first[1] > 0 || last[1] > 0 ? [...profile, first] : profile
  const surface = new THREE.LatheGeometry(closed.map(([x, r]) => new THREE.Vector2(r, x)), 36, Math.PI / 2, Math.PI)
  surface.rotateZ(-Math.PI / 2)

  const faces = [-1, 1].map(sign => {
    const outline = profile.map(([x, r]) => new THREE.Vector2(x, sign * r))
    return new THREE.ShapeGeometry(new THREE.Shape(outline))
  })
  const geometry = mergeGeometries([surface, ...faces])
  surface.dispose()
  faces.forEach(face => face.dispose())

  const mesh = new THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  mesh.userData.sid = sid
  ctx.root.add(mesh)
  return mesh
}

function band(ctx: SceneCtx, sid: string, from: number, to: number,
  outer: (angle: number) => number, inner: (angle: number) => number) {
  return hemiMesh(ctx, sid, [...wall(from, to, outer), ...wall(from, to, inner).reverse()])
}

function serrate(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const radius = Math.hypot(y, z)
    const alongRim = Math.atan2(Math.max(0, -z), y) * 10 / Math.PI
    const tooth = 1 - Math.abs(alongRim - Math.round(alongRim)) * 2
    const angle = 0.025 * tooth - 0.009
    const scale = (radius * Math.cos(angle) - x * Math.sin(angle)) / radius
    positions.setXYZ(i, x * Math.cos(angle) + radius * Math.sin(angle), y * scale, z * scale)
  }
  geometry.computeVertexNormals()
}

const scene: SceneModule = {
  id: 'S0-bulbus',
  title: { uz: 'Ko‘z olmasi · meridional kesma', en: 'Eyeball · meridional section', la: 'Bulbus oculi' },
  scale: '1 birlik = 1 mm',
  frame: { position: [5, 9, 40], target: [-1, 0, -2] },
  zoomTo: {
    cornea: 'S1-cornea', limbus: 'S1-cornea',
    iris: 'S1-uvea', 'corpus-ciliare': 'S1-uvea', 'processus-ciliares': 'S1-uvea',
    sclera: 'S1-wall', choroidea: 'S1-wall', 'tunica-vasculosa': 'S1-wall',
    lens: 'S1-lens',
    retina: 'S2-retina', 'pars-optica': 'S2-retina',
    macula: 'S2-fovea', 'discus-n-optici': 'S2-fovea',
  },
  build(ctx) {
    const { THREE } = ctx
    const globe = () => outerRadius

    band(ctx, 'sclera', 0, 136, globe, scleralInner)
    band(ctx, 'tunica-fibrosa', 136, 147, globe, scleralInner)
    band(ctx, 'limbus', 147, limbalAngle, globe, scleralInner)
    band(ctx, 'choroidea', 0, 118, scleralInner, choroidalInner)
    band(ctx, 'tunica-vasculosa', 118, 135, scleralInner, choroidalInner)
    band(ctx, 'retina', 0, 45, choroidalInner, retinalInner)
    band(ctx, 'pars-optica', 45, 133, choroidalInner, retinalInner)

    const ora = band(ctx, 'ora-serrata', 132.5, 135.5, choroidalInner, angle => retinalInner(angle) - 0.05)
    serrate(ora.geometry)
    ora.position.z = 0.015
    hemiMesh(ctx, 'pars-caeca', [
      [7.4, 8.1], [8.1, 7.6], [8.8, 6.6], [8.6, 5.7],
      [8.45, 5.75], [8.65, 6.55], [7.95, 7.55], [7.3, 8.05],
    ])

    const corneaBack = cornealProfile(true)
    const corneaFront = cornealProfile(false)
    hemiMesh(ctx, 'cornea', [...corneaBack, ...corneaFront.reverse()], 0.58)

    hemiMesh(ctx, 'corpus-ciliare', [
      [7.2, 8.45], [8.05, 8.1], [9.1, 6.75], [8.75, 5.25], [8.15, 5.05], [7.9, 6.55], [7.1, 8.05],
    ])
    hemiMesh(ctx, 'processus-ciliares', [
      [7.95, 6.35], [7.85, 5.75], [7.7, 5.46], [8.05, 5.05], [8.5, 5.45], [8.6, 5.8],
    ]).position.z = 0.025
    hemiMesh(ctx, 'iris', [
      [8.2, 5.48], [8.5, 4.9], [8.8, 3.65], [9.1, 1.8], [9.32, 1.78],
      [9.18, 3.4], [8.92, 4.8], [8.66, 5.52],
    ])
    hemiMesh(ctx, 'pupilla', [[9.05, 0], [9.05, 1.76], [9.31, 1.76], [9.31, 0]], 0.19)

    const lensFront = lensProfile('front')
    const lensBack = lensProfile('back')
    hemiMesh(ctx, 'lens', [...lensBack, ...lensFront.slice(0, -1).reverse()], 0.83)

    const anteriorBack: MeridianPoint[] = [[9.46, 0], [9.38, 1.75], [9.22, 3.4], [8.96, 4.8], [8.91, 5.37], [9.42, 5.39]]
    hemiMesh(ctx, 'camera-anterior', [...anteriorBack, ...corneaBack.slice().reverse()], 0.17)
    hemiMesh(ctx, 'camera-posterior', [
      [8.43, 4.03], [8.0, 4.64], [7.65, 4.84], [7.84, 5.02], [8.19, 5.27],
      [8.39, 4.93], [8.82, 3.64],
    ], 0.37)

    const vitreousEdge: MeridianPoint[] = [
      ...wall(0, 130, angle => retinalInner(angle) - 0.04),
      [7.58, 7.43], [7.73, 6.6], [7.45, 5.18], ...lensBack.slice().reverse(),
    ]
    hemiMesh(ctx, 'vitreous', vitreousEdge, 0.20)
    const canal = hemiMesh(ctx, 'canalis-hyaloideus', [
      [-10.42, 0], [-10.42, 0.21], [-7.5, 0.19], [-4, 0.13], [0, 0.12], [4.96, 0.20], [4.96, 0],
    ], 0.62)
    const canalPositions = canal.geometry.getAttribute('position')
    for (let i = 0; i < canalPositions.count; i++) {
      const fromLens = Math.max(0, (4.96 - canalPositions.getX(i)) / 15.38)
      canalPositions.setY(i, canalPositions.getY(i) - 2.65 * fromLens ** 1.4)
    }
    canal.geometry.computeVertexNormals()

    hemiMesh(ctx, 'n-opticus', [
      [-15.35, 0], [-15.35, 1.35], [-14.65, 1.44], [-13.35, 1.33],
      [-12.08, 1.07], [-10.55, 0.83], [-10.2, 0],
    ]).position.y = -2.65

    const landmark = (sid: string, x: number, y: number, width: number, height: number) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), ctx.material(sid))
      mesh.position.set(x, y, 0.08)
      mesh.scale.set(width, height, 0.15)
      mesh.userData.sid = sid
      ctx.root.add(mesh)
    }
    landmark('discus-n-optici', -10.42, -2.65, 0.3, 0.83)
    landmark('macula', -10.55, 1.46, 0.22, 1.05)
  },
}

export default scene
