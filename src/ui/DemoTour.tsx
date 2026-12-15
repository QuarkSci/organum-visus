import { useEffect, useState } from 'react'
import { Square } from 'lucide-react'
import type { L10n, SceneId, ViewMode } from '@/contract'
import { l10n } from '@/content/load'
import { hasScene } from '@/scenes'
import { useOV } from '@/store/useOV'
import { whenReady } from './nav'
import { t } from './strings'

interface Step {
  scene: SceneId
  caption: L10n
  /** Seconds on this step (an animation step lasts at least the animation, capped at 14 s). */
  dur: number
  mode?: ViewMode
  cut?: boolean
  select?: string
  anim?: string
  /** Last step: open the quiz and leave it open after the tour ends. */
  quiz?: boolean
}

// ~1 minute: organ → cornea (H&E slide) → retina pathway → fovea → photoreceptor → quiz.
// Captions are checked against To'xtayev (pages in brackets).
const STEPS: Step[] = [
  {
    scene: 'S0-bulbus',
    dur: 7,
    caption: {
      uz: "Ko'z olmasi devori uch pardadan iborat: tashqi fibroz, o'rta tomirli va ichki to'r parda (To'xtayev, 386-bet).",
      en: 'The eyeball wall has three coats: fibrous, vascular and the retina.',
    },
  },
  {
    scene: 'S1-cornea',
    dur: 9,
    mode: 'he',
    cut: true,
    caption: {
      uz: "Shox parda 5 qavatdan iborat (388-bet). H&E rejimida model kesilsa, kesim chapda virtual preparat bo'lib ko'rinadi.",
      en: 'The cornea has 5 layers. In H&E mode the cut face appears on the left as a virtual slide.',
    },
  },
  {
    scene: 'S2-retina',
    dur: 10,
    anim: 'vertical-pathway',
    caption: {
      uz: "To'r parda 10 qavat (401-bet). Vertikal yo'l: fotoretseptor → bipolyar → ganglionar hujayra (407–408-betlar).",
      en: 'The retina has 10 layers. Vertical pathway: photoreceptor → bipolar → ganglion cell.',
    },
  },
  {
    scene: 'S2-fovea',
    dur: 10,
    anim: 'fovea-light',
    caption: {
      uz: "Markaziy chuqurchada yorug'lik to'g'ridan-to'g'ri kolbachalarga tushadi; ko'r dog'da fotoretseptor yo'q (410–411-betlar).",
      en: 'In the fovea light falls straight onto the cones; the blind spot has no photoreceptors.',
    },
  },
  {
    scene: 'S3-photoreceptor',
    dur: 10,
    anim: 'phototransduction',
    caption: {
      uz: "Fototransduksiya: rodopsin o'zgaradi → Na⁺ kanallari yopiladi → hujayra giperpolyarizatsiyalanadi (405-bet).",
      en: 'Phototransduction: rhodopsin changes → Na⁺ channels close → the cell hyperpolarizes.',
    },
  },
  {
    scene: 'S3-photoreceptor',
    dur: 5,
    quiz: true,
    caption: { uz: "Endi o'zingizni sinang: viktorina.", en: 'Now test yourself: the quiz.' },
  },
]

/** Automatic tour; runs while store.tour is a step index. The caption card sits under the top bar (on phones, at the bottom above the dock). */
export function DemoTour() {
  const tour = useOV((s) => s.tour)
  const lang = useOV((s) => s.lang)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (tour == null) return
    const step = STEPS[tour]
    const st = useOV.getState()
    if (!step || !hasScene(step.scene)) return void finish(step ? false : true)
    setProgress(0)
    if (!step.quiz) st.setPanel(null)
    st.openScene(step.scene, { push: false })
    let timer: ReturnType<typeof setTimeout> | undefined
    let tick: ReturnType<typeof setInterval> | undefined
    const cancel = whenReady(() => {
      const s = useOV.getState()
      s.setMode(step.mode ?? 'real')
      s.setClip({ on: !!step.cut, axis: 'z', pos: 0, flip: false })
      s.select(step.select ?? null)
      let dur = step.dur
      s.playAnim(null)
      if (step.anim) {
        const a = s.info?.animations.find((x) => x.id === step.anim)
        if (a) {
          s.playAnim(a.id)
          dur = Math.min(14, Math.max(dur, a.duration))
        }
      }
      if (step.quiz) s.setPanel('quiz')
      const t0 = performance.now()
      tick = setInterval(() => setProgress(Math.min(1, (performance.now() - t0) / (dur * 1000))), 100)
      timer = setTimeout(() => (tour + 1 < STEPS.length ? useOV.getState().setTour(tour + 1) : finish(!!step.quiz)), dur * 1000)
    })
    return () => {
      cancel()
      clearTimeout(timer)
      clearInterval(tick)
    }
  }, [tour])

  if (tour == null || !STEPS[tour]) return null
  const S = t(lang)
  return (
    <div className="tour-card glass dense" role="status">
      <div className="tour-head">
        <span className="tour-count">
          {S.demo} · {tour + 1}/{STEPS.length}
        </span>
        <button className="icon-button" title={S.demoStop} onClick={() => finish(false)}>
          <Square size={14} />
        </button>
      </div>
      <div className="anim-caption">{l10n(STEPS[tour].caption, lang)}</div>
      <div className="anim-steps">
        {STEPS.map((_, i) => (
          <span key={i} className={i < tour ? 'done' : ''}>
            {i === tour && <i style={{ width: `${progress * 100}%` }} />}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Ends the tour: stops the animation and returns to the plain view (the quiz stays open if it was reached). */
function finish(keepQuiz: boolean) {
  const s = useOV.getState()
  s.setTour(null)
  s.playAnim(null)
  if (!keepQuiz) {
    s.setMode('real')
    s.setClip({ on: false })
  }
}

export const startTour = () => {
  const s = useOV.getState()
  s.setPanel(null)
  s.setTour(0)
}
