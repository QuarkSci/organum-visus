import type { BufferGeometry } from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { buildFlow, disposeFlow, flowAnimations, updateFlow } from './flow'

const blockX = -48
const width = 64
const depth = 34
const epi = 5.3
const bowman = 1.2
const stroma = 45.5
const descemet = 1
const endo = 0.5
const top = (epi + bowman + stroma + descemet + endo) / 2
const stromalTop = top - epi - bowman
const stromalBottom = stromalTop - stroma

type Pos = [x: number, y: number, z: number]
type Cell = { position: Pos; scale: Pos; angle?: number }
type Section = [x: number, y: number][]

function mesh(ctx: SceneCtx, sid: string, geometry: BufferGeometry, position: Pos, opacity = 1) {
  const object = new ctx.THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  object.userData.sid = sid
  object.position.set(...position)
  ctx.root.add(object)
  return object
}

function instances(ctx: SceneCtx, sid: string, geometry: BufferGeometry, cells: Cell[], noCap = false) {
  const { THREE } = ctx
  const batch = new THREE.InstancedMesh(geometry, ctx.material(sid), cells.length)
  batch.userData.sid = sid
  batch.userData.noCap = noCap
  const transform = new THREE.Object3D()
  cells.forEach(({ position, scale, angle = 0 }, i) => {
    transform.position.set(...position)
    transform.scale.set(...scale)
    transform.rotation.y = angle
    transform.updateMatrix()
    batch.setMatrixAt(i, transform.matrix)
  })
  batch.instanceMatrix.needsUpdate = true
  ctx.root.add(batch)
}

function layer(ctx: SceneCtx, sid: string, thickness: number, y: number, zDepth = depth) {
  return mesh(ctx, sid, new ctx.THREE.BoxGeometry(width, thickness, zDepth),
    [blockX, y - thickness / 2, (zDepth - depth) / 2])
}

function epithelium(ctx: SceneCtx) {
  const { THREE } = ctx
  layer(ctx, 'cornea-epi', epi, top, depth - 1.35)

  const forms = [
    { sid: 'cornea-epi-basal', step: 1.85, rowsY: [top - 4.37],
      geometry: new THREE.CylinderGeometry(0.5, 0.48, 1, 6), scale: [1.65, 1.79, 1.62] as Pos },
    { sid: 'cornea-epi-wing', step: 2.05, rowsY: [top - 2.93, top - 1.78],
      geometry: new THREE.IcosahedronGeometry(0.68), scale: [1.55, 1.07, 1.55] as Pos },
    { sid: 'cornea-epi-squam', step: 2.7, rowsY: [top - 0.95, top - 0.3],
      geometry: new THREE.CylinderGeometry(0.58, 0.52, 1, 6), scale: [2.0, 0.54, 1.45] as Pos },
  ]
  for (const { sid, step, rowsY, geometry, scale } of forms) {
    const cells: Cell[] = []
    rowsY.forEach((y, row) => {
      for (let x = -width / 2 + 1.5 + row * 0.75; x < width / 2 - 0.6; x += step) {
        // The full sublayers can also be examined behind the exposed cut.
        for (const z of [-depth / 2 + 0.7, -8, 0, 8, depth / 2 - 0.57]) {
          cells.push({ position: [blockX + x, y, z], scale, angle: (row + 1) * Math.PI / 8 })
        }
      }
    })
    instances(ctx, sid, geometry, cells)
  }
}

function stromalDetail(ctx: SceneCtx) {
  const { THREE } = ctx
  layer(ctx, 'cornea-stroma', stroma, stromalTop)
  const nuclei: Cell[] = []
  const bundles: Cell[] = []
  let seed = 814
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let plane = 0; plane < 15; plane++) {
    const y = stromalTop - 1.6 - plane * (stroma - 3) / 14
    const direction = plane % 2 === 0 ? 0 : Math.PI / 2
    for (let i = 0; i < 13; i++) {
      nuclei.push({
        position: [blockX + (random() - 0.5) * (width - 4), y - 0.52, (random() - 0.5) * (depth - 4)],
        scale: [2.3 + random() * 1.3, 0.24, 0.67],
        angle: direction + (random() - 0.5) * 0.5,
      })
    }
    for (let i = 0; i < 6; i++) {
      // The exposed face and the middle section cross populated stromal planes.
      for (const z of [depth / 2 + 0.012, -0.22 + random() * 0.32]) {
        nuclei.push({
          position: [blockX - 27 + i * 10.6 + random() * 3.3, y - 0.52, z],
          scale: [2.2 + random() * 1.4, 0.25 + random() * 0.19, 0.58],
          angle: (random() - 0.5) * 0.2,
        })
      }
    }
    for (let i = 0; i < 9; i++) {
      bundles.push({
        position: [blockX - 29 + i * 7.1, y, direction === 0 ? depth / 2 : depth / 2 - 1.9],
        scale: [direction === 0 ? 6.4 : 4.1, 0.21, 0.43],
        angle: direction,
      })
    }
  }
  instances(ctx, 'keratocyte', new THREE.IcosahedronGeometry(0.56), nuclei)
  instances(ctx, 'cornea-stroma', new THREE.SphereGeometry(0.5, 6, 4), bundles, true)
}

function endothelium(ctx: SceneCtx) {
  const { THREE } = ctx
  const y = stromalBottom - descemet - endo / 2
  const cells: Cell[] = []
  for (let row = 0; row < 19; row++) {
    const z = -depth / 2 + 1.2 + 1.75 * row
    for (let x = -width / 2 + 1.1 + (row % 2) * 1.02; x <= width / 2 - 0.96; x += 2.04) {
      cells.push({ position: [blockX + x, y, z], scale: [1, 1, 1], angle: Math.PI / 6 })
    }
  }
  instances(ctx, 'cornea-endo', new THREE.CylinderGeometry(1.12, 1.12, endo, 6), cells)
}

function prism(ctx: SceneCtx, sid: string, outline: Section, thickness: number, opacity = 1, front = 13) {
  const { THREE } = ctx
  const points = outline.map(([x, y]) => new THREE.Vector2(x, y))
  const shape = new THREE.Shape()
  points.forEach((corner, index) => {
    const before = corner.clone().lerp(points.at(index - 1)!, 0.15)
    const after = corner.clone().lerp(points[(index + 1) % points.length], 0.15)
    if (index === 0) shape.moveTo(before.x, before.y)
    else shape.lineTo(before.x, before.y)
    shape.quadraticCurveTo(corner.x, corner.y, after.x, after.y)
  })
  return mesh(ctx, sid, new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }),
    [0, 0, front - thickness], opacity)
}

function ellipse(ctx: SceneCtx, sid: string, x: number, y: number, rx: number, ry: number, tilt: number) {
  const outline = Array.from({ length: 26 }, (_, i): [number, number] => {
    const theta = i / 26 * Math.PI * 2
    const u = rx * Math.cos(theta)
    const v = ry * Math.sin(theta)
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]
  })
  prism(ctx, sid, outline, 36, 1, 21.4)
}

function drainageAngle(ctx: SceneCtx) {
  const { THREE } = ctx
  // Dimensions in 10 µm units. The central thickness is 53.5 and the limbal edge is 65.
  const cornealFront: Section = []
  const cornealBack: Section = []
  const radius = 780
  const curvatureCenter = 223.5 - radius
  const rimAngle = Math.asin(585 / radius)
  for (let i = 0; i <= 24; i++) {
    const fraction = i / 24
    const angle = rimAngle * fraction
    const thickness = 53.5 + 11.5 * fraction ** 2
    cornealFront.push([radius * Math.sin(angle), curvatureCenter + radius * Math.cos(angle)])
    cornealBack.push([(radius - thickness) * Math.sin(angle), curvatureCenter + (radius - thickness) * Math.cos(angle)])
  }
  const outerRim = cornealFront.at(-1)!
  const innerRim = cornealBack.at(-1)!
  prism(ctx, 'cornea', [...cornealFront, ...cornealBack.slice().reverse()], 42, 1, 20)

  // This 1.2 mm limbal strip joins the peripheral cornea to the scleral side of the angle.
  prism(ctx, 'limbus', [outerRim, [645, -57], [705, -78], [705, -142], [630, -151],
    [584, -137], [552, -114], innerRim], 44, 1, 21)

  const irisAnterior: Section = [[185, -116], [215, -108], [365, -104], [491, -107], [540, -112], [578, -125]]
  const irisPosterior: Section = [[578, -148], [537, -150], [490, -147], [365, -144], [215, -148], [185, -152]]
  prism(ctx, 'iris', [...irisAnterior, ...irisPosterior], 30, 1, 20.8)

  // At the optical axis the anterior chamber extends 3.0 mm from the endothelium to the lens.
  prism(ctx, 'camera-anterior', [...cornealBack, [551, -101], [564, -116], [548, -119],
    ...irisAnterior.slice(0, -1).reverse(), [100, -124], [0, -130]], 28, 0.21, 18.5)
  prism(ctx, 'pupilla', [[0, -130], [100, -124], [185, -116], [185, -152], [95, -159], [0, -151]],
    26, 0.22, 18.6)
  prism(ctx, 'camera-posterior', [...irisPosterior, [155, -153], [180, -162],
    [290, -173], [391, -178], [491, -183], [533, -175], [557, -160]],
    28, 0.29, 18.5)

  prism(ctx, 'corpus-ciliare', [[578, -145], [622, -150], [705, -167], [765, -185],
    [739, -208], [698, -212], [623, -217], [584, -215], [572, -196]],
    41, 1, 19.9)
  prism(ctx, 'processus-ciliares', [[584, -157], [566, -151], [550, -153],
    [555, -164], [532, -163], [536, -176], [523, -178], [540, -190],
    [562, -197], [584, -213], [575, -188]],
    34, 1, 21.2)

  const trabecularTilt = -Math.PI * 0.26
  for (let i = 0; i < 6; i++) {
    const offset = 2.4 * (i - 2.5)
    const beam = mesh(ctx, 'trabecular-meshwork',
      new THREE.BoxGeometry(60 - 1.8 * i, 1.8, 33 + (i % 2) * 2),
      [555 - Math.sin(trabecularTilt) * offset, -107 + Math.cos(trabecularTilt) * offset, 4.3 + i * 0.08])
    beam.rotation.z = trabecularTilt
  }

  ellipse(ctx, 'schlemm', 584, -100, 14, 2, -0.36)
  const collector = prism(ctx, 'schlemm', [[593, -102], [615, -96], [637, -87],
    [656, -80], [655, -77], [635, -84], [613, -93], [592, -99]], 12, 1, 21.5)
  collector.userData.helper = true
}

const scene: SceneModule = {
  id: 'S1-cornea',
  title: { uz: 'Shox parda va limb', en: 'Cornea and limbus', la: 'Cornea et limbus' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [382, 39, 820], target: [335, -6, 0] },
  explode: {
    'cornea-epi': [0, 18, 0],
    'cornea-epi-basal': [0, 18, 0],
    'cornea-epi-wing': [0, 18, 0],
    'cornea-epi-squam': [0, 18, 0],
    bowman: [0, 8, 0],
    descemet: [0, -9, 0],
    'cornea-endo': [0, -18, 0],
  },
  animations: flowAnimations,
  build(ctx) {
    epithelium(ctx)
    layer(ctx, 'bowman', bowman, top - epi)
    stromalDetail(ctx)
    layer(ctx, 'descemet', descemet, stromalBottom)
    endothelium(ctx)
    for (const part of ctx.root.children) part.position.y += 65
    drainageAngle(ctx)
    buildFlow(ctx)
  },
  update: updateFlow,
  dispose: disposeFlow,
}

export default scene
