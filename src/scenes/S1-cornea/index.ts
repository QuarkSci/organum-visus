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
  prism(ctx, sid, outline, 23)
}

function drainageAngle(ctx: SceneCtx) {
  const { THREE } = ctx
  // The anterior segment is a cropped teaching schematic next to the scaled histology block.
  prism(ctx, 'cornea', [[-9, 19], [-7, 27], [7, 26], [22, 21], [37, 11], [42, 4], [33, 0], [22, 10], [7, 17]], 24, 1, 12.6)
  prism(ctx, 'limbus', [
    [37, 11], [52, 17], [67, 19], [87, 18], [93, 11], [92, -16], [77, -18],
    [67, -16], [51, -17], [39, -24], [34, -19], [39, -10], [39, -3], [33, 0],
  ], 26)
  prism(ctx, 'camera-anterior', [
    [-9, 18], [8, 16], [22, 9], [33, -1], [38, -4], [38, -10], [33, -21],
    [33, -27], [16, -33], [10, -33], [3, -36], [-9, -36],
  ], 16, 0.23, 11.6)
  prism(ctx, 'pupilla', [[-8, -39], [5, -39], [8, -35], [-8, -35]], 14, 0.31, 11.6)
  prism(ctx, 'iris', [[10, -34], [23, -33], [34, -29], [44, -29], [54, -34], [46, -40], [34, -36], [21, -38], [9, -39]], 16, 1, 12.7)
  prism(ctx, 'camera-posterior', [
    [7, -39], [22, -38], [34, -36], [46, -40], [50, -44], [39, -47], [23, -46], [7, -43],
  ], 16, 0.29, 11.6)
  prism(ctx, 'corpus-ciliare', [[49, -37], [64, -30], [81, -28], [86, -38], [79, -48], [63, -55], [52, -55], [44, -51]], 20, 1, 12.3)
  prism(ctx, 'processus-ciliares', [
    [42, -54], [53, -53], [62, -48], [57, -45], [51, -46], [50, -44], [46, -45],
    [45, -48], [41, -48], [40, -50], [45, -51],
  ], 17, 1, 13.25)

  for (let i = 0; i < 6; i++) {
    const beam = mesh(ctx, 'trabecular-meshwork',
      new THREE.BoxGeometry(21 - i * 1.5, 0.95, 20 + (i % 2) * 2),
      [43 + i * 1.45, -28.6 + i * 1.45, 2.1 + i * 0.12 - (i % 2)])
    beam.rotation.z = 0.42 + i * 0.035
  }
  ellipse(ctx, 'schlemm', 61, -19.1, 12.5, 2, 0.11)

  // Collector vessel: a contextual landmark with no registry entry.
  const collector = prism(ctx, 'schlemm', [
    [68, -19], [75, -16], [81, -13], [87, -9], [86, -7], [80, -10], [74, -14], [68, -17],
  ], 6)
  collector.userData.helper = true
  collector.position.z += 0.2
}

const scene: SceneModule = {
  id: 'S1-cornea',
  title: { uz: 'Shox parda va limb', en: 'Cornea and limbus', la: 'Cornea et limbus' },
  scale: '1 birlik = 10 mkm',
  frame: { position: [9, 23, 191], target: [5, -8, 0] },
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
    drainageAngle(ctx)
    buildFlow(ctx)
  },
  update: updateFlow,
  dispose: disposeFlow,
}

export default scene
