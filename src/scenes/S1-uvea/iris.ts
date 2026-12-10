import type { BufferGeometry } from 'three'
import type { SceneAnimation, SceneCtx } from '@/contract'

const centerX = -385
const outerRadius = 600
const restRadius = 180
const tau = Math.PI * 2

type RadialUpdate = (radius: number) => void
let updates: RadialUpdate[] = []
let radius = restRadius
let transition: { from: number; to: number; time: number } | null = null

function deform(r: number, pupil: number) {
  return r + (pupil - restRadius) * (outerRadius - r) / (outerRadius - restRadius)
}

export function buildIris(ctx: SceneCtx) {
  const { THREE, root } = ctx

  function annulus(sid: string, inner: number, outer: number, z: number, thickness: number, gap: number) {
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, gap, tau - gap, false)
    shape.lineTo(inner * Math.cos(gap), -inner * Math.sin(gap))
    shape.absarc(0, 0, inner, tau - gap, gap, true)
    shape.closePath()

    const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 48 })
    const mesh = new THREE.Mesh(geometry, ctx.material(sid))
    mesh.position.set(centerX, 0, z)
    mesh.userData.sid = sid
    root.add(mesh)

    const positions = geometry.getAttribute('position')
    const source = positions.clone()
    updates.push(pupil => {
      for (let i = 0; i < positions.count; i++) {
        const x = source.getX(i)
        const y = source.getY(i)
        const r = Math.hypot(x, y)
        const scale = deform(r, pupil) / r
        positions.setXY(i, x * scale, y * scale)
      }
      positions.needsUpdate = true
      // The pupil changes radius while the outer iris boundary remains stationary.
      geometry.computeBoundingSphere()
    })
    return mesh
  }

  // Anterior to posterior, following the five-layer convention in the assigned textbook.
  annulus('iris-ant-epi', restRadius + 2, outerRadius, 19.2, 0.8, 0.55)
  annulus('iris-ext-limit', restRadius + 2, outerRadius, 13.7, 5.5, 0.43)
  annulus('iris-vasc', restRadius + 2, outerRadius, -14.6, 28.3, 0.34)
  annulus('iris-int-limit', restRadius + 2, outerRadius, -18, 3.4, 0.26)
  annulus('iris-pig-epi', restRadius + 2, outerRadius, -20, 2, 0.14)
  annulus('m-sphincter-pupillae', restRadius, restRadius + 79, -13.9, 8.5, 0.23)

  type Cell = { angle: number; radius: number; z: number; length: number; width: number; height: number }
  function radialBatch(sid: string, geometry: BufferGeometry, cells: Cell[], cap: boolean) {
    const batch = new THREE.InstancedMesh(geometry, ctx.material(sid), cells.length)
    batch.userData.sid = sid
    batch.userData.noCap = !cap
    batch.position.x = centerX
    root.add(batch)
    const transform = new THREE.Object3D()
    updates.push(pupil => {
      for (const [i, cell] of cells.entries()) {
        const r = deform(cell.radius, pupil)
        transform.position.set(r * Math.cos(cell.angle), r * Math.sin(cell.angle), cell.z)
        transform.rotation.z = cell.angle - Math.PI / 2
        transform.scale.set(cell.width, cell.length * (outerRadius - pupil) / (outerRadius - restRadius), cell.height)
        transform.updateMatrix()
        batch.setMatrixAt(i, transform.matrix)
      }
      batch.instanceMatrix.needsUpdate = true
      batch.computeBoundingSphere()
    })
  }

  const detailSeed = (i: number) => ((i * 8121 + 28411) % 134456) / 134456
  const ridges: Cell[] = Array.from({ length: 128 }, (_, i) => {
    const variation = detailSeed(i * 3)
    return {
      angle: 0.57 + (tau - 1.14) * (i + 0.35 * variation) / 128,
      radius: 375 + 90 * variation,
      z: 20.2,
      length: 85 + 110 * detailSeed(i + 42),
      width: 2.1 + 3.0 * variation,
      height: 2.2 + 1.3 * variation,
    }
  })
  radialBatch('iris', new THREE.IcosahedronGeometry(0.63, 1), ridges, false)

  const radials: Cell[] = Array.from({ length: 54 }, (_, i) => {
    const side = i < 27 ? 1 : -1
    return { angle: side * (0.144 + (i % 27) * 0.0041), radius: 402,
      z: -17.35, length: 353, width: 1.5, height: 0.8 }
  })
  radialBatch('m-dilatator-pupillae', new THREE.CylinderGeometry(0.55, 0.42, 1, 5), radials, true)

  const pigment: Cell[] = Array.from({ length: 180 }, (_, i) => {
    const slip = detailSeed(i * 5)
    const exposed = i < 65
    return {
      angle: exposed ? (i % 2 === 0 ? 1 : -1) * (0.44 + slip * 0.1) : 0.56 + (tau - 1.12) * slip,
      radius: 260 + 326 * detailSeed(i * 7),
      z: exposed ? 19.35 : 21.2,
      length: 4 + 12 * detailSeed(i + 55),
      width: 3 + 3.7 * slip,
      height: 4,
    }
  })
  radialBatch('melanocyte-iris', new THREE.IcosahedronGeometry(0.62), pigment, true)
  updates.forEach(update => update(radius))
}

const stop = () => { transition = null }

const pupilMotion = (to: number) => () => { transition = { from: radius, to, time: 0 } }

export const pupilAnimations: SceneAnimation[] = [
  {
    id: 'pupil-light',
    title: { uz: 'Yorug‘likda torayish', en: 'Constriction in bright light' },
    duration: 4.4,
    steps: [
      { t: 0, sid: 'm-sphincter-pupillae', caption: {
        uz: 'Yorug‘lik kuchayganda qorachiqni o‘rab turgan sfinkter qisqaradi.',
        en: 'Bright light triggers contraction of the circular pupillary sphincter.',
      } },
      { t: 2.1, sid: 'iris', caption: {
        uz: 'Qorachiq torayib, ko‘zga kiradigan yorug‘lik miqdori kamayadi.',
        en: 'The pupil narrows and admits less light.',
      } },
    ],
    play: pupilMotion(105),
    stop,
  },
  {
    id: 'pupil-dark',
    title: { uz: 'Qorong‘ida kengayish', en: 'Dilation in darkness' },
    duration: 4.4,
    steps: [
      { t: 0, sid: 'm-dilatator-pupillae', caption: {
        uz: 'Qorong‘ida radial dilatator qisqarib, rangdor pardani chetga tortadi.',
        en: 'In darkness the radial dilator contracts and draws the iris outward.',
      } },
      { t: 2.1, sid: 'iris', caption: {
        uz: 'Qorachiq kengayib, ko‘zga ko‘proq yorug‘lik kiradi.',
        en: 'The pupil widens and admits more light.',
      } },
    ],
    play: pupilMotion(335),
    stop,
  },
]

export function updateIris(dt: number) {
  if (!transition) return
  transition.time += dt
  const t = Math.min(1, transition.time / 1.8)
  const ease = t * t * (3 - 2 * t)
  radius = transition.from + (transition.to - transition.from) * ease
  updates.forEach(update => update(radius))
  if (t === 1) stop()
}

export function disposeIris() {
  stop()
  updates = []
  radius = restRadius
}
