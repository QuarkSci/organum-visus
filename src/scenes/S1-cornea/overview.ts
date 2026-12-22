import type { SceneCtx } from '@/contract'
import { curvedPatch } from '@/engine/organic'
import { layers } from './surfaces'
import { perforatedPlate } from './limbus'
import type { BufferGeometry, Path } from 'three'
type Pos = [number, number, number]
type Section = [number, number][]
function mesh(ctx: SceneCtx, sid: string, geometry: BufferGeometry, position: Pos, opacity = 1) {
  const object = new ctx.THREE.Mesh(geometry, ctx.material(sid, { opacity }))
  object.userData.sid = sid
  object.position.set(...position)
  ctx.root.add(object)
  return object
}

function prism(ctx: SceneCtx, sid: string, outline: Section, thickness: number, opacity = 1, front = 13, hole?: Path) {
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
  if (hole) shape.holes.push(hole)
  return mesh(ctx, sid, new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }),
    [0, 0, front - thickness], opacity)
}

export function drainageAngle(ctx: SceneCtx) {
  const { THREE } = ctx
  // Dimensions in 10 µm units. The central thickness is 53.5 and the limbal edge is 67.
  const cornealFront: Section = []
  const cornealBack: Section = []
  const radius = 780
  const curvatureCenter = 223.5 - radius
  const rimAngle = Math.asin(585 / radius)
  for (let i = 0; i <= 24; i++) {
    const fraction = i / 24
    const angle = rimAngle * fraction
    const thickness = 53.5 + 13.5 * fraction ** 2
    cornealFront.push([radius * Math.sin(angle), curvatureCenter + radius * Math.cos(angle)])
    cornealBack.push([(radius - thickness) * Math.sin(angle), curvatureCenter + (radius - thickness) * Math.cos(angle)])
  }
  const outerRim = cornealFront.at(-1)!
  const innerRim = cornealBack.at(-1)!
  const halfArc = radius * rimAngle / 2
  const arcOffset = (x: number) => ((x + halfArc) / (2 * halfArc)) ** 2
  const radialOffsets = [
    () => 0,
    (x: number) => -5.3 - 1.6 * arcOffset(x),
    (x: number) => -5.3 - 1.6 * arcOffset(x) - 1.1 * Math.min(1, (halfArc - x) / 8),
    (x: number) => -52.1 - 13.5 * arcOffset(x),
    (x: number) => -53 - 13.5 * arcOffset(x),
    (x: number) => -53.5 - 13.5 * arcOffset(x),
  ]
  layers.forEach((sid, i) => {
    const patch = curvedPatch(radius, {
      w: 2 * halfArc, d: 42, top: radialOffsets[i], bottom: radialOffsets[i + 1],
      segX: 48, segZ: 5, bevel: 0.08,
    })
    patch.translate(0, radius, 0).rotateZ(-rimAngle / 2).translate(0, curvatureCenter, 0)
    mesh(ctx, sid, patch, [0, 0, 0])
  })
  const bore = new THREE.Path()
  bore.absellipse(584, -100, 14, 2, 0, Math.PI * 2, true, -0.36)

  // This 1.2 mm limbal strip joins the peripheral cornea to the scleral side of the angle.
  prism(ctx, 'limbus', [outerRim, [645, -57], [705, -78], [705, -142], [630, -151],
    [584, -137], [552, -114], innerRim], 44, 1, 21, bore)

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
      perforatedPlate(60 - 1.8 * i, 401 + i),
      [555 - Math.sin(trabecularTilt) * offset, -107 + Math.cos(trabecularTilt) * offset, 4.3 + i * 0.08])
    beam.rotation.z = trabecularTilt
  }

  const lining = new THREE.Shape()
  lining.absellipse(584, -100, 14, 2, 0, Math.PI * 2, false, -0.36)
  const opening = new THREE.Path()
  opening.absellipse(584, -100, 13.55, 1.64, 0, Math.PI * 2, true, -0.36)
  lining.holes.push(opening)
  mesh(ctx, 'schlemm', new THREE.ExtrudeGeometry(lining, { depth: 44, bevelEnabled: false }), [0, 0, -23])
  const collector = prism(ctx, 'schlemm', [[593, -102], [615, -96], [637, -87],
    [656, -80], [655, -77], [635, -84], [613, -93], [592, -99]], 12, 1, 21.5)
  collector.userData.helper = true
}
