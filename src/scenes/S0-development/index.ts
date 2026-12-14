import type { Mesh } from 'three'
import type { L10n, SceneCtx, SceneModule } from '@/contract'
import { l10n } from '@/content/load'
import { useOV } from '@/store/useOV'
import './control.css'

type Profile = [x: number, y: number][]
const stages: { name: L10n; detail: L10n }[] = [
  { name: { uz: 'Ko‘z pufakchasi', en: 'Optic vesicle', la: 'Vesicula optica' },
    detail: { uz: 'Oldingi miya devoridan chiqqan pufakcha yuzaki ektoderma tomon o‘sadi.',
      en: 'An outgrowth of the forebrain expands toward the surface ectoderm.' } },
  { name: { uz: 'Ko‘z qadahi', en: 'Optic cup', la: 'Calix opticus' },
    detail: { uz: 'Pufakcha ichkariga botib, ikki devorli qadahga aylanadi. Qarshisida gavhar plastinkasi botadi.',
      en: 'The vesicle folds into a two-walled cup as the lens placode invaginates opposite it.' } },
  { name: { uz: 'Gavhar pufakchasi', en: 'Lens vesicle', la: 'Vesicula lentis' },
    detail: { uz: 'Gavhar pufakchasi ektodermadan ajraladi va ko‘z qadahi og‘zida joylashadi.',
      en: 'The lens vesicle separates from the surface ectoderm and sits in the mouth of the optic cup.' } },
]

let removeControl: (() => void) | undefined

function ellipse(x: number, y: number, rx: number, ry: number): Profile {
  return Array.from({ length: 40 }, (_, i) => {
    const t = i / 40 * Math.PI * 2
    return [x + rx * Math.cos(t), y + ry * Math.sin(t)]
  })
}

function buildStages(ctx: SceneCtx) {
  const { THREE } = ctx
  function part(name: string, outline: Profile, z: number, depth: number, opacity: number, cavity?: Profile) {
    const coords = (points: Profile) => points.map(([x, y]) => new THREE.Vector2(x, y))
    const shape = new THREE.Shape(coords(outline))
    if (cavity) shape.holes.push(new THREE.Path(coords(cavity)))
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    const mesh = new THREE.Mesh(geometry, ctx.material('development', { opacity }))
    mesh.userData.sid = 'development'
    mesh.name = name
    mesh.position.z = z
    ctx.root.add(mesh)
    return mesh
  }

  const brain = part('forebrain', [
    [-56, -32], [-54, -40], [-42, -41], [-36, -30], [-35, -19], [-30, -10],
    [-31, 5], [-35, 14], [-42, 28], [-53, 34], [-57, 29], [-50, 22], [-43, 9],
    [-42, -13], [-44, -25], [-48, -32],
  ], -16, 22, 0.73)

  const vesicle = part('optic-vesicle', [
    [-38, -12], [-21, -11], [-16, -17], [-4, -23], [7, -24], [18, -20],
    [26, -11], [30, 0], [26, 12], [18, 21], [8, 25], [-2, 25],
    [-16, 18], [-23, 10], [-39, 8],
  ], -15, 22, 0.94, [
    [-33, -5], [-20, -5], [-12, -11], [-3, -17], [9, -18], [18, -14], [23, -7],
    [24, 1], [20, 10], [15, 15], [7, 18], [-2, 18], [-12, 13], [-17, 6], [-23, 3], [-33, 2],
  ])
  const ectoderm: Profile = [[36, -32], [40, -21], [42, -8], [42, 7], [40, 24], [37, 34],
    [41, 34], [44, 24], [46, 7], [46, -8], [44, -22], [40, -33]]
  const surface = part('surface-ectoderm', ectoderm, -13, 20, 0.82)
  const placode = part('invaginating-lens-placode', [
    [40, -31], [44, -21], [43, -11], [33, -8], [25, -9], [23, -5], [23, 5],
    [27, 9], [36, 9], [43, 14], [44, 21], [40, 32], [36, 33], [40, 21],
    [39, 15], [33, 13], [25, 14], [19, 8], [18, 0], [20, -9], [25, -14],
    [35, -13], [40, -17], [40, -23], [36, -32],
  ], -12, 20, 0.82)
  const stalk = part('optic-stalk', [
    [-42, -10], [-22, -11], [-13, -8], [-12, 4], [-23, 8], [-41, 5],
  ], -15, 21, 0.91)

  function cupWall(name: string, outer: number, inner: number, depth: number, opacity: number) {
    const rim = (r: number): Profile => Array.from({ length: 43 }, (_, i) => {
      const theta = 0.58 + (Math.PI * 2 - 1.16) * i / 42
      return [5 + r * Math.cos(theta), r * 0.94 * Math.sin(theta)]
    })
    return part(name, [...rim(outer), ...rim(inner).reverse()], -15, depth, opacity)
  }
  const cupOuter = cupWall('optic-cup-outer-wall', 33, 29, 22, 0.95)
  const cupInner = cupWall('optic-cup-inner-wall', 27.5, 22, 23.4, 0.65)
  const lens = part('lens-vesicle', ellipse(24, 0, 9.5, 11.9), -11, 23, 0.98,
    ellipse(24, 0, 5.3, 7.7))
  const anatomy: Mesh[][] = [
    [brain, vesicle, surface],
    [brain, stalk, cupOuter, cupInner, placode],
    [brain, stalk, cupOuter, cupInner, surface, lens],
  ]
  const all = new Set(anatomy.flat())
  return (stage: number) => {
    for (const part of all) part.visible = anatomy[stage].includes(part)
  }
}

function mountSlider(showStage: (stage: number) => void) {
  const studio = document.querySelector('.studio')
  if (!studio) return
  const panel = document.createElement('section')
  panel.className = 'development-control glass dense'
  const heading = document.createElement('div')
  heading.className = 'development-control-heading'
  const label = document.createElement('label')
  label.htmlFor = 'development-stage'
  const count = document.createElement('span')
  heading.append(label, count)
  const slider = document.createElement('input')
  slider.id = label.htmlFor
  slider.type = 'range'
  slider.min = '1'
  slider.max = String(stages.length)
  slider.step = '1'
  slider.value = '1'
  const caption = document.createElement('output')
  caption.htmlFor.add(slider.id)
  caption.setAttribute('aria-live', 'polite')
  panel.append(heading, slider, caption)

  function renderText() {
    const { lang } = useOV.getState()
    const stage = stages[slider.valueAsNumber - 1]
    label.textContent = l10n(stage.name, lang)
    slider.setAttribute('aria-label', l10n({ uz: 'Taraqqiyot bosqichi', en: 'Development stage', la: 'Gradus evolutionis' }, lang))
    slider.setAttribute('aria-valuetext', l10n(stage.name, lang))
    count.textContent = `${slider.value} / ${stages.length}`
    caption.textContent = l10n(stage.detail, lang)
  }
  slider.addEventListener('input', () => {
    showStage(slider.valueAsNumber - 1)
    renderText()
    const state = useOV.getState()
    if (state.clip.on) state.setClip({})
  })
  const unsubscribe = useOV.subscribe((state, previous) => {
    if (state.lang !== previous.lang) renderText()
  })
  renderText()
  studio.append(panel)
  removeControl = () => {
    unsubscribe()
    panel.remove()
  }
}

const scene: SceneModule = {
  id: 'S0-development',
  title: { uz: 'Ko‘z taraqqiyoti', en: 'Eye development', la: 'Evolutio oculi' },
  scale: 'sxematik',
  frame: { position: [0, 11, 192], target: [-5, -14, 0] },
  build(ctx) {
    const showStage = buildStages(ctx)
    showStage(0)
    mountSlider(showStage)
  },
  dispose() {
    removeControl?.()
    removeControl = undefined
  },
}

export default scene
