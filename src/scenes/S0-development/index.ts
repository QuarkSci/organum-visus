import type { InstancedMesh, Mesh } from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { mountControl, type Control } from './control'
import { shapeAt, type PartName, type Ribbon } from './shape'
import { nucleiOf, sweptGeometry } from './solid'

let control: Control | undefined

/** Colour name per tissue (engine/palette.ts). Every mesh is picked as 'development'. */
const stainOf: Record<PartName, string> = { stalk: 'dev-stalk', outer: 'dev-outer', inner: 'dev-inner', lens: 'dev-lens', fibres: 'dev-fibres', skin: 'dev-skin' }
const nuclei: Partial<Record<PartName, number>> = { stalk: 28, outer: 72, inner: 96, lens: 60, skin: 84 }

function buildEye(ctx: SceneCtx) {
  const { THREE } = ctx
  const names = Object.keys(stainOf) as PartName[]
  const add = <T extends Mesh>(mesh: T, name: string, stain: string) => {
    mesh.name = name
    mesh.userData.sid = 'development'
    mesh.userData.stain = stain
    ctx.root.add(mesh)
    return mesh
  }

  // Forebrain: a ring of the neural tube wall, open toward the stalk in front, whole behind it.
  const ring = (gap: number) => {
    const [cx, rx, ry, w] = [-62, 21, 34, 6]
    const from = gap ? Math.asin(gap / ry) : 0
    const arc = (dx: number, rev: boolean) =>
      Array.from({ length: 65 }, (_, i) => {
        const f = from + ((2 * Math.PI - 2 * from) * (rev ? 64 - i : i)) / 64
        return new THREE.Vector2(cx + (rx + dx) * Math.cos(f), (ry + dx) * Math.sin(f))
      })
    if (gap) return new THREE.Shape([...arc(0, false), ...arc(-w, true)])
    const shape = new THREE.Shape(arc(0, false).slice(0, 64))
    shape.holes.push(new THREE.Path(arc(-w, false).slice(0, 64)))
    return shape
  }
  const brainMaterial = ctx.material(stainOf.stalk)
  const front = add(new THREE.Mesh(new THREE.BufferGeometry(), brainMaterial), 'forebrain-front', stainOf.stalk)
  const behind = add(new THREE.Mesh(new THREE.BufferGeometry(), brainMaterial), 'forebrain', stainOf.stalk)
  let gapNow = -1
  function updateBrain(gap: number) {
    if (Math.abs(gap - gapNow) < 0.05) return
    gapNow = gap
    const slab = (mesh: Mesh, g: number, z0: number, z1: number) => {
      mesh.geometry.copy(new THREE.ExtrudeGeometry(ring(g), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0))
      mesh.geometry.computeBoundingBox()
      mesh.geometry.computeBoundingSphere()
    }
    slab(front, gap, -gap, 0)
    slab(behind, 0, -30, -gap)
  }

  const first = shapeAt(3.5) // a stage where every part exists
  const parts = names.map((name) => {
    const solid = sweptGeometry(ctx, first[name]!.a.length)
    const mesh = add(new THREE.Mesh(solid.geometry, ctx.material(stainOf[name])), name, stainOf[name])
    return { name, mesh, update: solid.update }
  })

  const total = Object.values(nuclei).reduce((s, n) => s + n, 0)
  const dots: InstancedMesh = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), ctx.material('keratocyte'), total), 'nuclei', 'keratocyte')
  dots.userData.cellLayer = true
  // The model is already open at z = 0, so its middle lies far behind the eye: let the default cut pass just behind the open face.
  dots.userData.cutBox = new THREE.Box3(new THREE.Vector3(-60, -10, 0), new THREE.Vector3(-60, 10, 39.4))

  return (t: number) => {
    const shape = shapeAt(t)
    let from = 0
    for (const { name, mesh, update } of parts) {
      const ribbon: Ribbon | null = shape[name]
      mesh.visible = !!ribbon
      update(ribbon ?? shapeAt(3.02)[name]!)
      const n = nuclei[name]
      if (n && ribbon) {
        nucleiOf(ctx, dots, ribbon, from, n, from)
        from += n
      }
    }
    dots.instanceMatrix.needsUpdate = true
    dots.computeBoundingSphere()
    updateBrain(shape.stalk!.a[0][1])
  }
}

const scene: SceneModule = {
  id: 'S0-development',
  title: { uz: 'Ko‘z taraqqiyoti', en: 'Eye development', la: 'Evolutio oculi' },
  scale: 'sxematik',
  frame: { position: [24, 8, 218], target: [-20, -27, 0] },
  build(ctx) {
    const setStage = buildEye(ctx)
    setStage(0)
    control = mountControl(ctx, setStage, stainOf)
  },
  update(dt) {
    control?.tick(dt)
  },
  dispose() {
    control?.remove()
    control = undefined
  },
}

export default scene
