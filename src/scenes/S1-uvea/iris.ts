import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneAnimation, SceneCtx, SceneModule } from '@/contract'
import { scatter2D, wavy } from '@/engine/organic'
import { angles, cells, HALF_ANGLE, polar, range, REST_PUPIL, sampleFace, shell, solid, vessels, type Spot } from './sector'

// Five textbook layers; the dilator separates the posterior border and pigment epithelium.
const fractions = [0, 0.02, 0.16, 0.79, 0.93, 0.95, 1]
const sids = ['iris-ant-epi', 'iris-ext-limit', 'iris-vasc', 'iris-int-limit', 'm-dilatator-pupillae', 'iris-pig-epi']
const SF = 80 / 420
const radial = [...range(0, SF, 6), ...range(SF, 1, 10).slice(1)]
const wave = wavy(1.5, 0.04, 395)

export function irisPoint(t: number, a: number, f: number) {
  // Root shares the slanted anterior face of the ciliary body (46 µm units normal to wall).
  const taper = Math.sin(Math.PI * t)
  const r = REST_PUPIL + 420 * t - 23 * t ** 5 * f
  const y = (8 + wave(r, a * r)) * taper - f * (39.8371686 + taper * 2)
  return polar(r, y, a)
}

const sampled = (t: number, a: number, f: number) => sampleFace(radial, angles, t, a, (x,z) => irisPoint(x,z,f))

export const irisLayers: NonNullable<SceneModule['layers']> = [
  ...sids.map((sid, i) => ({ sid, a: irisPoint(.57, HALF_ANGLE, fractions[i]), b: irisPoint(.57, HALF_ANGLE, fractions[i + 1]) })),
  { sid: 'm-sphincter-pupillae', a: irisPoint(.09, HALF_ANGLE, .54), b: irisPoint(.09, HALF_ANGLE, .765) },
]

let updates: ((pupil: number) => void)[] = []
let radius = REST_PUPIL
let transition: { to: number; elapsed: number } | undefined
let camera: T.PerspectiveCamera | undefined
let savedCamera: T.Vector3 | undefined

function deform(x: number, y: number, z: number, pupil: number): [number, number] {
  const r = Math.hypot(x + 600, z)
  const root = 600 + Math.min(0, Math.max(-39.8371686, y)) / Math.sqrt(3)
  const rr = r + (pupil - REST_PUPIL) * Math.max(0, Math.min(1, (root - r) / (root - REST_PUPIL)))
  return [(x + 600) * rr / r - 600, z * rr / r]
}

function animateMesh(mesh: T.Mesh) {
  const g = mesh.geometry, p = g.attributes.position, original = p.clone()
  updates.push(pupil => {
    for (let i = 0; i < p.count; i++) {
      const [x, z] = deform(original.getX(i), original.getY(i), original.getZ(i), pupil)
      p.setXYZ(i, x, original.getY(i), z)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
    g.computeBoundingBox()
    g.boundsTree?.refit()
  })
}
function animateInstances(mesh: T.InstancedMesh) {
  const original = mesh.instanceMatrix.array.slice(), m = new T.Matrix4()
  updates.push(pupil => {
    for (let i = 0; i < mesh.count; i++) {
      m.fromArray(original, i * 16)
      const e = m.elements, [x, z] = deform(e[12], e[13], e[14], pupil)
      e[12] = x; e[14] = z
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    mesh.computeBoundingBox()
  })
}

export function buildIris(ctx: SceneCtx) {
  updates = []
  camera = ctx.camera
  const surface = (f: number) => (t: number, a: number) => irisPoint(t, a, f)
  function band(sid: string, from: number, to: number, ss = radial) {
    animateMesh(solid(ctx, sid, shell(ss, angles, surface(from), surface(to))))
  }
  // The sphincter replaces (rather than overlays) an 80 × 9 unit strip in the vascular stroma.
  band(sids[0], 0, .02)
  band(sids[1], .02, .16)
  band(sids[2], .16, .54)
  band('m-sphincter-pupillae', .54, .765, radial.slice(0, 7))
  band(sids[2], .54, .765, radial.slice(6))
  band(sids[2], .765, .79)
  band(sids[3], .79, .93)
  band(sids[4], .93, .95)
  band(sids[5], .95, 1)
  // Radial vessels meander across the vascular stroma, away from the sphincter.
  const blood = Array.from({ length: 10 }, (_, i) => range(.24, .97, 6).map(t =>
    irisPoint(t, -.19 + i * .042 + .005 * Math.sin(t * 18 + i), .34)))
  vessels(ctx, 'iris-vasc', blood, 1.2, 1.5).forEach(animateMesh)
  // The central plane intersects the cell windows directly. The underlying tissue remains filled.
  const spots = (f: number, gap: number, size: Spot['size'], tangential = false, seed = 0): Spot[] =>
    scatter2D({ w: 28, d: 3, minDist: gap, seed }).map(([x, z]) => {
      const t = .38 + x / 420, a = z / (REST_PUPIL + 420 * t)
      return { p: sampled(t, a, f), axis: tangential ? [-Math.sin(a), 0, Math.cos(a)] : [Math.cos(a), 0, Math.sin(a)], size }
    })
  const add = (sid: string, p: Spot[], seed: number) => cells(ctx, sid, p, seed).forEach(animateInstances)
  const border = scatter2D({ w: 17, d: 2, minDist: 1.5, seed: 55 }).map(([x,z]): Spot => {
    const t = .54 + x/420, a = HALF_ANGLE - .001 + z/400
    return { p: sampled(t, a, .01), axis: [Math.cos(a),0,Math.sin(a)], size: [.68,.28,.68] }
  }).filter(p => Math.atan2(p.p[2], p.p[0]+600) <= HALF_ANGLE)
  add('iris-ant-epi', [...spots(.01, 1.5, [.68, .28, .68], false, 10), ...border], 10)
  add('melanocyte-iris', [.07, .13, .26, .45, .83, .9].flatMap((f,i) => spots(f, 2.4, [1.1,.35,.65], false, 20+i)), 20)
  add('iris-pig-epi', spots(.972, 1.1, [.5,.75,.5], false, 30), 30)
  add('m-dilatator-pupillae', spots(.94, 2.5, [1.35,.23,.27], false, 40), 40)
  const sphincter: Spot[] = scatter2D({ w: 28, d: 6, minDist: 1.6, seed: 41 }).map(([x, y]) => ({
    p: sampled(.09 + x / 420, 0, .65 + y / 40), axis: [0, 0, 1], size: [2,.32,.32],
  }))
  add('m-sphincter-pupillae', sphincter, 41)
  // Low-relief radial furrows follow the actual anterior surface.
  const relief: T.BufferGeometry[] = []
  for (let i = 0; i < 24; i++) {
    const a = -HALF_ANGLE + (i + .5) * 2 * HALF_ANGLE / 24
    const strip = [a - .0018, a, a + .0018]
    relief.push(shell(range(.27, .91, 8), strip, (t, angle) => {
      const p = irisPoint(t, angle, 0)
      p[1] += 1.7 * Math.sin(Math.PI * (t - .27) / .64) * Math.max(.04, 1 - Math.abs(angle-a)/.0018) + .05
      return p
    }, surface(0)))
  }
  // One draw call for the decorative relief, without stencil caps.
  const ridges = mergeGeometries(relief)!
  relief.forEach(g => g.dispose())
  animateMesh(solid(ctx, 'iris', ridges, 'iris', true))
}

const stop = () => {
  transition = undefined
  radius = REST_PUPIL
  updates.forEach(fn => fn(radius))
  if (savedCamera && camera) camera.position.copy(savedCamera)
  savedCamera = undefined
}
const motion = (to: number) => () => {
  savedCamera = camera?.position.clone()
  transition = { to, elapsed: 0 }
}
export const pupilAnimations: SceneAnimation[] = [
  { id: 'pupil-light', title: { uz: 'Yorug‘likda torayish', en: 'Constriction in bright light' }, duration: 4.4,
    steps: [
      { t: 0, sid: 'm-sphincter-pupillae', caption: { uz: 'Yorug‘lik kuchayganda sfinkter qisqaradi.', en: 'Bright light contracts the sphincter.' } },
      { t: 2.1, sid: 'iris', caption: { uz: 'Qorachiq torayadi.', en: 'The pupil narrows.' } },
    ], play: motion(105), stop },
  { id: 'pupil-dark', title: { uz: 'Qorong‘ida kengayish', en: 'Dilation in darkness' }, duration: 4.4,
    steps: [
      { t: 0, sid: 'm-dilatator-pupillae', caption: { uz: 'Radial dilatator qisqaradi.', en: 'The radial dilator contracts.' } },
      { t: 2.1, sid: 'iris', caption: { uz: 'Qorachiq kengayadi.', en: 'The pupil widens.' } },
    ], play: motion(335), stop },
]
export function updateIris(dt: number) {
  if (!transition || transition.elapsed >= 1.8) return
  transition.elapsed += dt
  const t = Math.min(1, transition.elapsed / 1.8)
  radius = REST_PUPIL + (transition.to - REST_PUPIL) * t * t * (3 - 2 * t)
  updates.forEach(fn => fn(radius))
}
export const irisAnimating = () => !!transition
export function disposeIris() { stop(); updates = []; camera = undefined }
