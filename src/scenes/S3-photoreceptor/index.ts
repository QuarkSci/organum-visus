import type * as THREE from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { createAnimations } from './motion'

const ROD = 'rod-outer-segment'
const CONE = 'cone-outer-segment'
const CILIUM = 'connecting-cilium'
const INNER = 'inner-segment'
const SOMA = 'photoreceptor-perikaryon'
const SYNAPSE = 'photoreceptor-synapse'
const RPE = 'rpe-cell'

const anatomy = {
  rod: { x: -4.8, base: 25, tip: 50, radius: 1 },
  cone: { x: 4.1, base: 37, tip: 50 },
  rpeApical: 50.6,
  rodDiscCount: 108,
}

type V3 = [number, number, number]
type Profile = [radius: number, y: number]
type Instance = { at: V3; size: V3; tilt?: number; shade?: number }

function build(ctx: SceneCtx) {
  const { THREE: T } = ctx
  // All dimensions below are in micrometres. The registry uses 0.1 µm per world unit.
  const tissue = new T.Group()
  tissue.scale.setScalar(10)
  ctx.root.add(tissue)

  const sphere = new T.SphereGeometry(1, 16, 12)
  const granule = new T.SphereGeometry(1, 8, 6)
  const disc = new T.CylinderGeometry(0.97, 1, 1, 16)
  const dummy = new T.Object3D()

  function mesh(sid: string, geometry: THREE.BufferGeometry, at: V3, size: V3 = [1, 1, 1], opacity = 1) {
    const part = new T.Mesh(geometry, ctx.material(sid, { opacity }))
    part.userData.sid = sid
    part.position.set(...at)
    part.scale.set(...size)
    tissue.add(part)
    return part
  }

  // A profile starts and ends on the axis, so the envelope has no open end.
  function shell(sid: string, x: number, profile: Profile[], opacity: number, sides = 24) {
    const geometry = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      sides,
    )
    return mesh(sid, geometry, [x, 0, 0], [1, 1, 1], opacity)
  }

  function place(target: THREE.InstancedMesh, i: number, { at, size, tilt = 0 }: Instance) {
    dummy.position.set(...at)
    dummy.scale.set(...size)
    dummy.rotation.set(0, 0, tilt)
    dummy.updateMatrix()
    target.setMatrixAt(i, dummy.matrix)
  }

  function instances(sid: string, geometry: THREE.BufferGeometry, specs: Instance[]) {
    const batch = new T.InstancedMesh(geometry, ctx.material(sid), specs.length)
    batch.userData.sid = sid
    const shade = new T.Color()
    specs.forEach((spec, i) => {
      place(batch, i, spec)
      const tone = spec.shade ?? 1
      batch.setColorAt(i, shade.setRGB(tone, tone, tone))
    })
    tissue.add(batch)
    return batch
  }

  const { rod, cone, rpeApical, rodDiscCount } = anatomy
  shell(
    ROD,
    rod.x,
    [
      [0, 25],
      [0.83, 25],
      [1, 25.25],
      [1, 49.74],
      [0.84, 50],
      [0, 50],
    ],
    0.2,
  )
  const pitch = (rod.tip - rod.base - 0.5) / rodDiscCount
  const rodDiscs = Array.from({ length: rodDiscCount }, (_, i): Instance => ({
    at: [0, 0, 0],
    size: [0.91, pitch * 0.42, 0.91],
    shade: i % 5 === 0 ? 1 : 0.8,
  }))
  const stack = instances(ROD, disc, rodDiscs)
  stack.instanceMatrix.setUsage(T.DynamicDrawUsage)
  function shiftRod(fraction: number) {
    for (let i = 0; i < rodDiscCount; i++) {
      const layer = ((i + 0.5 + fraction) % rodDiscCount) * pitch
      rodDiscs[i].at = [rod.x, rod.base + 0.25 + layer, 0]
      place(stack, i, rodDiscs[i])
    }
    stack.instanceMatrix.needsUpdate = true
  }
  shiftRod(0)
  stack.computeBoundingSphere()
  stack.boundingSphere!.radius += pitch

  // The cone lamellae and their shared membrane spine are one closed surface.
  // The narrow rings shift toward +X to leave each fold open toward the opposite side.
  const folds: Profile[] = [[0, cone.base]]
  for (let i = 0; i < 52; i++) {
    const y = cone.base + i * 0.25
    const radius = 1.5 - i / 51
    folds.push([radius, y], [radius, y + 0.09], [radius * 0.24, y + 0.125], [radius * 0.24, y + 0.21])
  }
  folds.push([0, cone.tip])
  const coneFolds = shell(CONE, cone.x, folds, 1, 16)
  const pos = coneFolds.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const radius = Math.hypot(pos.getX(i), pos.getZ(i))
    const outerRadius = 1.5 - (y - cone.base) / (cone.tip - cone.base)
    const shift = radius < 1e-5 && y === cone.base ? 0 : Math.max(0, outerRadius - radius) * 0.9
    pos.setX(i, pos.getX(i) + shift)
  }
  coneFolds.geometry.computeVertexNormals()

  for (const cell of [rod, cone]) {
    // The ciliary bridge is 0.28 µm in diameter.
    mesh(CILIUM, new T.CylinderGeometry(0.14, 0.14, 1.05, 12), [cell.x, cell.base - 0.48, 0])
  }

  shell(
    INNER,
    rod.x,
    [
      [0, 3.1],
      [0.48, 3.1],
      [0.64, 9],
      [0.83, 13.6],
      [1, 17],
      [1, 22],
      [0.82, 23.3],
      [0.32, 24.03],
      [0, 24.03],
    ],
    0.53,
  )
  shell(
    INNER,
    cone.x,
    [
      [0, 6.6],
      [0.86, 6.6],
      [0.85, 14],
      [1.16, 19],
      [2.08, 23.5],
      [2.75, 28.6],
      [2.44, 32.9],
      [1.55, 35.1],
      [0.36, 36.03],
      [0, 36.03],
    ],
    0.53,
  )
  const mitochondria: Instance[] = []
  for (const [x, y, radial, count, length] of [
    [rod.x, 18.65, 0.54, 7, 2.3],
    [cone.x, 28.45, 1.55, 10, 2.65],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count
      mitochondria.push({
        at: [x + radial * Math.cos(angle), y + ((i % 3) - 1) * 0.68, radial * Math.sin(angle)],
        size: [radial * 0.34, length - (i % 3) * 0.32, radial * 0.34],
        tilt: Math.cos(angle) * 0.09,
        shade: 0.62 + (i % 3) * 0.12,
      })
    }
  }
  instances(INNER, sphere, mitochondria)
  mesh(INNER, sphere, [cone.x, 31.5, 0.25], [0.77, 1.02, 0.78])

  for (const [x, y, width, height] of [
    [rod.x, 0, 1.85, 3.45],
    [cone.x, 3.4, 2.55, 3.7],
  ]) {
    mesh(SOMA, sphere, [x, y, 0], [width, height, width * 0.87], 0.42)
    mesh(SOMA, sphere, [x, y + 0.15, 0], [width * 0.77, height * 0.74, width * 0.67])
  }
  shell(
    SYNAPSE,
    rod.x,
    [
      [0, -11.25],
      [0.42, -11.25],
      [1, -10.65],
      [1.18, -9.6],
      [0.83, -8.7],
      [0.4, -8.1],
      [0.35, -3.1],
      [0, -3.1],
    ],
    1,
  )
  shell(
    SYNAPSE,
    cone.x,
    [
      [0, -11.52],
      [1.5, -11.52],
      [3.64, -11.27],
      [4, -10.75],
      [3.65, -9.95],
      [1.7, -8.5],
      [0.79, -7.4],
      [0.72, 0],
      [0, 0],
    ],
    1,
  )
  mesh(SYNAPSE, sphere, [rod.x, -11.1, 0.25], [0.36, 0.32, 0.43])
  instances(
    SYNAPSE,
    granule,
    [-1.9, -0.95, 0, 0.95, 1.9].map((x): Instance => ({
      at: [cone.x + x, -11.47, 1.0 - 0.14 * Math.abs(x)],
      size: [0.41, 0.32, 0.44],
    })),
  )

  shell(
    RPE,
    0,
    [
      [0, rpeApical],
      [9.75, rpeApical],
      [10.4, 51.7],
      [10.4, 59.6],
      [9.75, 60.6],
      [0, 60.6],
    ],
    0.55,
    6,
  )
  mesh(RPE, sphere, [0.65, 56.95, 0.15], [2.55, 2, 1.65])

  const projections: { top: V3; tip: V3 }[] = []
  for (const [x, radius, count, length] of [
    [rod.x, 1.22, 7, 2.65],
    [cone.x, 1.04, 21, 4.55],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.2) * 2 * Math.PI) / count
      const px = x + radius * Math.cos(a)
      const pz = radius * Math.sin(a)
      const y = rpeApical - length - (i % 4) * 0.28
      projections.push({ top: [px, rpeApical + 0.2, pz], tip: [px, y, pz] })
    }
  }
  instances(
    RPE,
    granule,
    projections.map(({ top, tip }): Instance => ({
      at: [top[0], (top[1] + tip[1]) / 2, top[2]],
      size: [0.115, (top[1] - tip[1]) / 2 + 0.1, 0.115],
      shade: 0.9,
    })),
  )

  const pigment = Array.from({ length: 56 }, (_, i) => {
    const { top, tip } = projections[i % projections.length]
    const z = i % 2 === 0 ? top[2] * 0.75 + 0.34 : top[2] * 0.59 - 0.34
    const body: V3 = [top[0] * (0.78 + (i % 4) * 0.055), 51.5 + ((i * 7) % 17) * 0.27, z]
    const end: V3 = [tip[0], tip[1] + (i < projections.length ? 0.55 : 1.48), tip[2]]
    return { body, top, end, size: [0.085, 0.2 + (i % 3) * 0.036, 0.085] as V3, shade: 0.44 + (i % 5) * 0.11 }
  })
  const melanosomes = instances(
    RPE,
    granule,
    pigment.map((p): Instance => ({ ...p, at: p.body })),
  )
  melanosomes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Enclose the cell-body and projection positions throughout migration.
  melanosomes.boundingSphere = new T.Sphere(new T.Vector3(0, 51, 0), 10)
  function migrate(amount: number) {
    pigment.forEach(({ body, top, end, size }, i) => {
      const [a, b, t] = amount < 0.5 ? [body, top, amount * 2] : [top, end, amount * 2 - 1]
      place(melanosomes, i, { at: [T.MathUtils.lerp(a[0], b[0], t), T.MathUtils.lerp(a[1], b[1], t), T.MathUtils.lerp(a[2], b[2], t)], size })
    })
    melanosomes.instanceMatrix.needsUpdate = true
  }

  const motion = createAnimations(ctx, tissue, { rod, shiftRod, migrate })
  update = {
    ...motion,
    dispose() {
      tissue.traverse((object) => {
        if (object instanceof T.InstancedMesh) object.dispose()
      })
    },
  }
}

let update: (ReturnType<typeof createAnimations> & { dispose(): void }) | undefined

const scene: SceneModule = {
  id: 'S3-photoreceptor',
  title: { uz: 'Tayoqcha va kolbacha', la: 'Bacillus et conus', en: 'Rod and cone' },
  scale: '1 birlik = 0.1 mkm',
  frame: { position: [150, 280, 1560], target: [35, 215, 0] }, // lifted + pulled back + room for right-side zone brackets
  layers: [
    { sid: RPE, a: [95, 595, 0], b: [95, 505, 0] },
    { sid: CONE, a: [95, 500, 0], b: [95, 370, 0] },
    { sid: CILIUM, a: [95, 368, 0], b: [95, 355, 0] },
    { sid: INNER, a: [95, 350, 0], b: [95, 66, 0] },
    { sid: SOMA, a: [95, 55, 0], b: [95, -95, 0] },
    { sid: SYNAPSE, a: [95, -100, 0], b: [95, -172, 0] },
  ],
  build,
  update(dt) {
    update?.tick(dt)
  },
  dispose() {
    update?.dispose()
    update = undefined
  },
  animations: [
    {
      id: 'phototransduction',
      title: { uz: 'Fototransduksiya', en: 'Phototransduction' },
      duration: 12,
      steps: [
        { t: 0, sid: ROD, caption: { uz: 'Foton yutiladi va rodopsinning shakli o‘zgaradi.', en: 'A photon is absorbed and rhodopsin changes shape.' } },
        { t: 3, sid: ROD, caption: { uz: 'Na⁺ o‘tkazuvchi kanallar yopilib, ion oqimi kamayadi.', en: 'Na⁺-permeable channels close and ion inflow falls.' } },
        { t: 6, caption: { uz: 'Tayoqcha membranasi giperpolyarizatsiyalanadi.', en: 'The rod membrane hyperpolarizes.' } },
        {
          t: 9,
          sid: SYNAPSE,
          caption: { uz: 'Sinapsda glutamat ajralishi kamayadi va signal bipolyar hujayraga uzatiladi.', en: 'Glutamate release falls, relaying the signal to the bipolar cell.' },
        },
      ],
      play() {
        update?.start('phototransduction')
      },
      stop() {
        update?.stop()
      },
    },
    {
      id: 'disc-renewal',
      title: { uz: 'Disk yangilanishi', en: 'Disc renewal' },
      duration: 12,
      steps: [
        {
          t: 0,
          sid: ROD,
          caption: { uz: 'Tashqi segment tagida har kuni taxminan 80 ta yangi disk hosil bo‘ladi.', en: 'About 80 new discs form daily at the base of the outer segment.' },
        },
        {
          t: 3,
          sid: ROD,
          caption: {
            uz: 'Yangi disklar eskilarini uchga suradi. Tayoqchada to‘liq yangilanish 9–12 kun oladi.',
            en: 'New discs displace older ones toward the tip. Full renewal in rods takes 9–12 days.',
          },
        },
        { t: 7, sid: RPE, caption: { uz: 'Eskirgan disklar uchidan ajralib, RPE hujayrasiga yutiladi.', en: 'Old discs detach at the tip and are engulfed by the RPE cell.' } },
        { t: 10, sid: RPE, caption: { uz: 'Disklar RPE sitoplazmasidagi fagosomada parchalanadi.', en: 'Discs are degraded inside a phagosome in the RPE cytoplasm.' } },
      ],
      play() {
        update?.start('disc-renewal')
      },
      stop() {
        update?.stop()
      },
    },
    {
      id: 'melanosome-migration',
      title: { uz: 'Melanosomalar', en: 'Melanosomes' },
      duration: 11,
      steps: [
        {
          t: 0,
          sid: RPE,
          caption: { uz: 'To‘xtayev sxemasi: qorong‘ida melanosomalar hujayra tanasida to‘planadi.', en: 'In Toxtayev’s model, melanosomes cluster in the cell body in darkness.' },
        },
        {
          t: 2,
          sid: RPE,
          caption: {
            uz: 'Yorug‘likda donachalar fotoretseptorlar yonidagi apikal o‘simtalarga siljiydi.',
            en: 'In light, granules move into apical projections next to the photoreceptors.',
          },
        },
        { t: 7, sid: RPE, caption: { uz: 'Qorong‘i tushganda melanosomalar hujayra tanasiga qaytadi.', en: 'In darkness, melanosomes return to the cell body.' } },
      ],
      play() {
        update?.start('melanosome-migration')
      },
      stop() {
        update?.stop()
      },
    },
  ],
}

export default scene
