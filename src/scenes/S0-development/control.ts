import type { L10n, SceneCtx } from '@/contract'
import { l10n } from '@/content/load'
import { colorFor } from '@/engine/palette'
import { useOV } from '@/store/useOV'
import type { PartName } from './shape'
import './control.css'

/** Ages: To'xtayev figs 11.2–11.3 (p. 385); texts: pp. 384–386. */
const stages: { age: L10n; name: L10n; detail: L10n; page: string }[] = [
  {
    age: { uz: '22 kun', en: '22 days' },
    name: { uz: 'Ko‘z pufakchasi kurtagi', en: 'Optic evagination', la: 'Vesicula optica' },
    detail: { uz: 'Nerv nayining bosh qismi devori yon tomonga bo‘rtib chiqadi.', en: 'The wall of the head part of the neural tube bulges sideways.' },
    page: '384',
  },
  {
    age: { uz: '4 hafta', en: 'Week 4' },
    name: { uz: 'Ko‘z pufakchasi', en: 'Optic vesicle', la: 'Vesicula optica' },
    detail: {
      uz: 'Pufakcha ektodermaga yetadi va miya bilan ichi bo‘sh ko‘z poyasi orqali tutashadi. Qarshisidagi ektoderma qalinlashadi.',
      en: 'The vesicle reaches the ectoderm and stays joined to the brain by the hollow optic stalk. The ectoderm opposite it thickens.',
    },
    page: '384–385',
  },
  {
    age: { uz: '5 hafta', en: 'Week 5' },
    name: { uz: 'Ko‘z qadahi', en: 'Optic cup', la: 'Calix opticus' },
    detail: {
      uz: 'Pufakchaning oldingi devori ichkariga botib, ikki qavatli qadah hosil qiladi. Ektoderma ham qadahga botib kiradi.',
      en: 'The front wall of the vesicle folds in and forms a two-layered cup. The ectoderm sinks into the cup as well.',
    },
    page: '384–385',
  },
  {
    age: { uz: '6 hafta', en: 'Week 6' },
    name: { uz: 'Gavhar pufakchasi', en: 'Lens vesicle', la: 'Vesicula lentis' },
    detail: {
      uz: 'Gavhar kurtagi ektodermadan ajraladi. Dastlab u ichi bo‘sh epitelial pufakcha.',
      en: 'The lens bud separates from the ectoderm. At first it is a hollow epithelial vesicle.',
    },
    page: '385',
  },
  {
    age: { uz: '7 hafta', en: 'Week 7' },
    name: { uz: 'Gavhar tolalari', en: 'Lens fibres', la: 'Fibrae lentis' },
    detail: {
      uz: 'Orqa devor hujayralari cho‘zilib, gavhar tolalariga aylanadi va bo‘shliqni to‘ldiradi. Qadahning ichki devoridan to‘r parda, tashqisidan pigment epiteliysi rivojlanadi.',
      en: 'Cells of the back wall elongate into lens fibres and fill the cavity. The inner wall of the cup becomes the retina, the outer one the pigment epithelium.',
    },
    page: '384–386',
  },
]
const legend: [PartName, L10n][] = [
  ['stalk', { uz: 'miya va ko‘z poyasi', en: 'brain and optic stalk' }],
  ['outer', { uz: 'pigment epiteliysi', en: 'pigment epithelium' }],
  ['inner', { uz: 'to‘r parda', en: 'retina' }],
  ['lens', { uz: 'gavhar', en: 'lens' }],
  ['skin', { uz: 'ektoderma', en: 'ectoderm' }],
]
const LAST = stages.length - 1
const DAYS = [22, 28, 35, 42, 49]
const PLAY_SECONDS = 14

export interface Control {
  tick(dt: number): void
  remove(): void
}

export function mountControl(ctx: SceneCtx, setStage: (t: number) => void, stainOf: Record<PartName, string>): Control {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement) => {
    const node = document.createElement(tag)
    node.className = className
    parent?.append(node)
    return node
  }
  const panel = el('section', 'development-control glass dense')
  const heading = el('div', 'development-control-heading', panel)
  const label = el('label', '', heading)
  label.htmlFor = 'development-stage'
  const age = el('span', '', heading)
  const row = el('div', 'development-control-row', panel)
  const play = el('button', 'development-play', row)
  play.type = 'button'
  const slider = el('input', '', row)
  slider.id = label.htmlFor
  slider.type = 'range'
  slider.min = '0'
  slider.max = String(LAST)
  slider.step = '0.01'
  slider.value = '0'
  const ticks = el('div', 'development-ticks', panel)
  const tickButtons = stages.map((_, i) => {
    const b = el('button', '', ticks)
    b.type = 'button'
    b.addEventListener('click', () => glide(i))
    return b
  })
  const caption = el('output', '', panel)
  caption.htmlFor.add(slider.id)
  caption.setAttribute('aria-live', 'polite')
  const keys = el('div', 'development-legend', panel)

  let t = 0
  let goal: { to: number; speed: number } | null = null
  let shown = -1

  function renderText() {
    const { lang, mode } = useOV.getState()
    const stage = stages[shown]
    label.textContent = l10n(stage.name, lang)
    slider.setAttribute('aria-label', l10n({ uz: 'Taraqqiyot vaqti', en: 'Time of development' }, lang))
    caption.textContent = `${l10n(stage.detail, lang)} (To‘xtayev, s.${stage.page})`
    tickButtons.forEach((b, i) => {
      b.textContent = l10n(stages[i].age, lang)
      b.classList.toggle('active', i === shown)
    })
    keys.replaceChildren(
      ...legend.map(([part, name]) => {
        const item = document.createElement('span')
        const dot = document.createElement('i')
        dot.style.background = colorFor(stainOf[part], mode)
        item.append(dot, l10n(name, lang))
        return item
      }),
    )
    renderAge()
    renderPlay()
  }
  function renderAge() {
    const i = Math.min(LAST - 1, Math.floor(t))
    const day = Math.round(DAYS[i] + (DAYS[i + 1] - DAYS[i]) * (t - i))
    age.textContent = useOV.getState().lang === 'en' ? `≈ day ${day}` : `≈ ${day}-kun`
    slider.setAttribute('aria-valuetext', age.textContent)
  }
  function renderPlay() {
    const en = useOV.getState().lang === 'en'
    play.textContent = goal ? '❚❚' : '▶'
    play.title = goal ? (en ? 'Pause' : 'To‘xtatish') : en ? 'Play' : 'Ko‘rsatish'
    play.setAttribute('aria-label', play.title)
  }
  function show(next: number) {
    t = next
    setStage(t)
    slider.value = String(t)
    const near = Math.round(t)
    if (near !== shown) {
      shown = near
      renderText()
    } else renderAge()
    const state = useOV.getState()
    if (state.clip.on) state.setClip({}) // redraws the H&E slide of the cut
  }
  function glide(to: number, seconds = 1.6) {
    goal = Math.abs(to - t) < 1e-3 ? null : { to, speed: Math.abs(to - t) / seconds }
    renderPlay()
  }

  slider.addEventListener('input', () => {
    goal = null
    show(slider.valueAsNumber)
    renderPlay()
  })
  play.addEventListener('click', () => {
    if (goal) {
      goal = null
      renderPlay()
      return
    }
    if (t > LAST - 0.01) show(0)
    glide(LAST, (PLAY_SECONDS * (LAST - t)) / LAST)
  })
  const unsubscribe = useOV.subscribe((state, previous) => {
    if (state.lang !== previous.lang) renderText()
  })
  const offMode = ctx.onMode(renderText)
  shown = 0
  renderText()
  document.querySelector('.studio')?.append(panel)

  return {
    tick(dt) {
      if (!goal) return
      const step = goal.speed * Math.min(dt, 0.05)
      const left = goal.to - t
      if (Math.abs(left) <= step) {
        const { to } = goal
        goal = null
        show(to)
        renderPlay()
      } else show(t + Math.sign(left) * step)
    },
    remove() {
      unsubscribe()
      offMode()
      panel.remove()
    },
  }
}
