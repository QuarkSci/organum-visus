import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneAnimation, SceneCtx, SceneModule } from '@/contract'
import { scatter2D, wavy } from '@/engine/organic'
import { angles, atZ, cellZ, sectionZ, epitheliumStrip, cells, HALF_ANGLE, polar, range, REST_PUPIL, sampleFace, shell, solid, vessels, type Spot } from './sector'

// Five textbook layers; the dilator separates the posterior border and pigment epithelium.
const fractions = [0, 0.02, 0.16, 0.79, 0.93, 0.95, 1]
const sids = ['iris-ant-epi', 'iris-ext-limit', 'iris-vasc', 'iris-int-limit', 'm-dilatator-pupillae', 'iris-pig-epi']
const SF = 80 / 420
const radial = [...range(0, SF, 6), ...range(SF, 1, 14).slice(1)]
const wave = wavy(1.5, 0.04, 395)

export function irisPoint(t: number, a: number, f: number) {
  // Root shares the slanted anterior face of the ciliary body (46 µm units normal to wall).
  const taper = Math.sin(Math.PI * t)
  const r = REST_PUPIL + 420 * t - 23 * t ** 5 * f
  const crypt = (2.8 * Math.cos(a * 125 + 2 * Math.sin(t * 17)) + 1.4 * Math.sin(t * 30 + a * 38)) * taper ** 2
  const y = (8 + wave(r, a * r)) * taper + crypt * (1 - f) ** 3 - f * (39.8371686 + taper * 2)
  return polar(r, y, a)
}

export const sampled = (t: number, a: number, f: number) => sampleFace(radial, angles, t, a, (x, z) => irisPoint(x, z, f))

export const irisLayers: NonNullable<SceneModule['layers']> = [
  ...sids.map((sid, i) => ({ sid, a: irisPoint(0.57, HALF_ANGLE, fractions[i]), b: irisPoint(0.57, HALF_ANGLE, fractions[i + 1]) })),
  { sid: 'm-sphincter-pupillae', a: irisPoint(0.09, HALF_ANGLE, 0.54), b: irisPoint(0.09, HALF_ANGLE, 0.765) },
]

const restBrackets = irisLayers.map((l) => ({ a: [...l.a] as [number, number, number], b: [...l.b] as [number, number, number] }))
function updateBrackets(pupil: number) {
  irisLayers.forEach((l, i) => {
    for (const key of ['a', 'b'] as const) {
      const p = restBrackets[i][key]
      const [x, z] = deform(...p, pupil)
      l[key][0] = x
      l[key][1] = p[1]
      l[key][2] = z
    }
  })
}
let updates: ((pupil: number) => void)[] = []
let radius = REST_PUPIL
let transition: { to: number; elapsed: number } | undefined
let camera: T.PerspectiveCamera | undefined
let savedCamera: T.Vector3 | undefined

function deform(x: number, y: number, z: number, pupil: number): [number, number] {
  if (pupil === REST_PUPIL) return [x, z]
  const r = Math.hypot(x + 600, z)
  const root = 600 + Math.min(0, Math.max(-39.8371686, y)) / Math.sqrt(3)
  const rr = r + (pupil - REST_PUPIL) * Math.max(0, Math.min(1, (root - r) / (root - REST_PUPIL)))
  return [((x + 600) * rr) / r - 600, (z * rr) / r]
}

function animateMesh(mesh: T.Mesh) {
  const g = mesh.geometry,
    p = g.attributes.position,
    original = p.clone()
  updates.push((pupil) => {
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
  const original = mesh.instanceMatrix.array.slice(),
    m = new T.Matrix4()
  updates.push((pupil) => {
    for (let i = 0; i < mesh.count; i++) {
      m.fromArray(original, i * 16)
      const e = m.elements,
        [x, z] = deform(e[12], e[13], e[14], pupil)
      if (pupil !== REST_PUPIL) {
        // Transform each instance's basis with the local deformation, rather than
        // moving only its centre. Cells stay aligned with the moving tissue.
        for (const k of [0, 4, 8]) {
          const [xx, zz] = deform(e[12] + e[k], e[13] + e[k + 1], e[14] + e[k + 2], pupil)
          e[k] = xx - x
          e[k + 2] = zz - z
        }
      }
      e[12] = x
      e[14] = z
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
    const mesh = solid(ctx, sid, shell(ss, angles, surface(from), surface(to)))
    animateMesh(mesh)
    return mesh
  }
  // Single vascular stroma with an exact, oppositely wound muscle cavity.
  const ant = band(sids[0], 0, 0.02)
  band(sids[1], 0.02, 0.16)
  const muscleRange = range(0.004, SF, 14)
  const half = (t: number) => 0.1125 * Math.max(0.018, Math.sin((Math.PI * (t - 0.004)) / (SF - 0.004)) ** 0.44)
  const muscle = shell(
    muscleRange,
    range(-HALF_ANGLE + 0.0005, HALF_ANGLE - 0.0005, 30),
    (t, a) => irisPoint(t, a, 0.65 - half(t)),
    (t, a) => irisPoint(t, a, 0.65 + half(t)),
  )
  const cavity = muscle.clone(),
    ci = cavity.index!
  for (let i = 0; i < ci.count; i += 3) {
    const k = ci.getX(i + 1)
    ci.setX(i + 1, ci.getX(i + 2))
    ci.setX(i + 2, k)
  }
  cavity.computeVertexNormals()
  const stroma = shell(radial, angles, surface(0.16), surface(0.79))
  animateMesh(solid(ctx, sids[2], mergeGeometries([stroma, cavity])!))
  stroma.dispose()
  cavity.dispose()
  animateMesh(solid(ctx, 'm-sphincter-pupillae', muscle))
  band(sids[3], 0.79, 0.93)
  band(sids[4], 0.93, 0.95)
  const pig = band(sids[5], 0.95, 1)
  // Transverse vessels cross the meridional plane, with several distinct diameters.
  for (const [i, t] of [0.27, 0.41, 0.55, 0.72, 0.88].entries()) {
    const radius = [1.1, 2.1, 3.0, 1.6, 2.5][i]
    const paths = [range(-0.13, 0.13, 10).map((a) => sampled(t + 0.007 * Math.sin(a * 36 + i), a, 0.38 + 0.035 * Math.sin(a * 20 + i)))]
    vessels(ctx, 'iris-vasc', paths, radius, radius * 0.8).forEach(animateMesh)
  }
  vessels(ctx, 'iris-vasc', [range(0.24, 0.95, 12).map((t) => sampled(t, 0.008 * Math.sin(t * 22), 0.51))], 0.9, 0.9).forEach(animateMesh)
  const at = (t: number, z: number, f: number) => atZ(t, z, (u, a) => sampled(u, a, f))
  const add = (sid: string, p: Spot[], seed: number) => cells(ctx, sid, p, seed).forEach(animateInstances)
  const surf = (f: number) => (t: number, a: number) => sampled(t, a, f)
  add('iris-ant-epi', epitheliumStrip(0.38, 1.3 / 420, surf(0), surf(0.02), 10, ant.geometry), 10)
  add('iris-pig-epi', epitheliumStrip(0.38, 1.25 / 420, surf(0.95), surf(1), 30, pig.geometry), 30)
  // Poisson samples in the whole stromal thickness in staggered tangential slices.
  const pigment: Spot[] = []
  for (const [i, z] of cellZ.entries()) {
    for (const [x, y] of scatter2D({ w: 40, d: 23, minDist: 3.5, maxCount: 20, seed: 200 + i })) {
      const f = 0.475 + y / 40
      pigment.push({ p: at(0.6 + x / 420, z, f), axis: [1, 0.25 * Math.sin(y), 0], size: [1.45, 0.8, 1.25] })
    }
  }
  add('melanocyte-iris', pigment, 20)
  // Preserve the previously accepted muscle detail density in the central window.
  const muscleZ = sectionZ.flatMap((z, i) => (i === 0 ? [z] : range(sectionZ[i - 1], z, Math.ceil((z - sectionZ[i - 1]) / 1.3)).slice(1)))
  add(
    'm-dilatator-pupillae',
    muscleZ.map((z) => ({ p: at(0.43, z, 0.94), axis: [1, 0, 0], size: [1.25, 0.23, 0.78] })),
    40,
  )
  const sphincter: Spot[] = [...new Set([...sectionZ, ...muscleZ.filter((_, i) => i % 3 === 0)])].flatMap((z) =>
    [0.07, 0.12].map((t) => ({ p: at(t, z, 0.65), axis: [0, 0, 1], size: [2.1, 0.32, 0.34] })),
  )
  add('m-sphincter-pupillae', sphincter, 41)
}

const stop = () => {
  transition = undefined
  radius = REST_PUPIL
  updates.forEach((fn) => fn(radius))
  updateBrackets(radius)
  if (savedCamera && camera) camera.position.copy(savedCamera)
  savedCamera = undefined
}
const motion = (to: number) => () => {
  savedCamera = camera?.position.clone()
  transition = { to, elapsed: 0 }
}
export const pupilAnimations: SceneAnimation[] = [
  {
    id: 'pupil-light',
    title: { uz: 'Yorug‘likda torayish', en: 'Constriction in bright light' },
    duration: 4.4,
    steps: [
      { t: 0, sid: 'm-sphincter-pupillae', caption: { uz: 'Yorug‘lik kuchayganda sfinkter qisqaradi.', en: 'Bright light contracts the sphincter.' } },
      { t: 2.1, sid: 'iris-ant-epi', caption: { uz: 'Qorachiq torayadi.', en: 'The pupil narrows.' } },
    ],
    play: motion(105),
    stop,
  },
  {
    id: 'pupil-dark',
    title: { uz: 'Qorong‘ida kengayish', en: 'Dilation in darkness' },
    duration: 4.4,
    steps: [
      { t: 0, sid: 'm-dilatator-pupillae', caption: { uz: 'Radial dilatator qisqaradi.', en: 'The radial dilator contracts.' } },
      { t: 2.1, sid: 'iris-ant-epi', caption: { uz: 'Qorachiq kengayadi.', en: 'The pupil widens.' } },
    ],
    play: motion(335),
    stop,
  },
]
export function updateIris(dt: number) {
  if (!transition || transition.elapsed >= 1.8) return
  transition.elapsed += dt
  const t = Math.min(1, transition.elapsed / 1.8)
  radius = REST_PUPIL + (transition.to - REST_PUPIL) * t * t * (3 - 2 * t)
  updates.forEach((fn) => fn(radius))
  updateBrackets(radius)
}
export const irisAnimating = () => !!transition
export function disposeIris() {
  stop()
  updates = []
  camera = undefined
}
