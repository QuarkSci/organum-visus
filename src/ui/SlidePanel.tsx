import { ChevronDown, ChevronUp, Microscope, Scissors } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent as RMouseEvent } from 'react'
import { nameOf } from '@/content/load'
import { getEngine } from '@/engine/instance'
import { useOV } from '@/store/useOV'
import { t } from './strings'

const NICE = [1, 2, 5]

/** Round scale-bar length (µm) about `px` CSS pixels long. */
function niceLength(umPerPx: number, px: number): { um: number; label: string } {
  const target = umPerPx * px
  const p = Math.pow(10, Math.floor(Math.log10(target)))
  const um = NICE.map((k) => k * p).reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a), p)
  const label = um >= 1000 ? `${+(um / 1000).toPrecision(3)} mm` : um < 1 ? `${+(um * 1000).toPrecision(3)} nm` : `${+um.toPrecision(3)} mkm`
  return { um, label }
}

/**
 * "Preparat (H&E)" side panel (CL-1): the current cut as a virtual H&E slide, rendered by the engine (slide.ts).
 * Shown in H&E mode. Tap a tissue on the slide to select it; hover shows its name. Pointer moves write the DOM
 * directly (no React state per move).
 */
export function SlidePanel() {
  const mode = useOV((s) => s.mode)
  const info = useOV((s) => s.info)
  const clipOn = useOV((s) => s.clip.on)
  const axis = useOV((s) => s.clip.axis)
  const lang = useOV((s) => s.lang)
  const [open, setOpen] = useState(true)
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const rule = useRef<HTMLDivElement>(null)
  const ruleText = useRef<HTMLSpanElement>(null)
  const S = t(lang)
  const show = mode === 'he' && !!info
  const live = show && open && clipOn

  // Attach the canvas to the engine and keep its pixel size in step with its CSS size.
  useEffect(() => {
    const el = canvas.current
    const engine = getEngine()
    if (!live || !el || !engine) return
    const fit = () => {
      const dpr = Math.min(devicePixelRatio, 2)
      const w = Math.max(2, Math.round(el.clientWidth * dpr))
      const h = Math.max(2, Math.round(el.clientHeight * dpr))
      if (el.width !== w || el.height !== h) {
        el.width = w
        el.height = h
      }
      engine.slide.invalidate()
    }
    fit()
    engine.slide.attach(el)
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const off = engine.slide.onRender((i) => {
      label.current?.classList.remove('on') // the slide changed under the pointer: the old name may be wrong
      if (!rule.current || !ruleText.current) return
      const { um, label: text } = niceLength(i.umPerCssPx, el.clientWidth * 0.22)
      rule.current.style.width = `${um / i.umPerCssPx}px`
      ruleText.current.textContent = text
    })
    return () => {
      ro.disconnect()
      off()
      engine.slide.attach(null)
    }
  }, [live])

  if (!show) return null

  const at = (e: RMouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, lx: e.clientX - r.left, ly: e.clientY - r.top }
  }
  const onMove = (e: RMouseEvent<HTMLCanvasElement>) => {
    const l = label.current
    if (!l) return
    const { x, y, lx, ly } = at(e)
    const sid = getEngine()?.slidePick(x, y) ?? null
    if (!sid) {
      l.classList.remove('on')
      e.currentTarget.style.cursor = ''
      return
    }
    l.textContent = nameOf(sid, useOV.getState().lang)
    l.style.left = `${lx}px`
    l.style.top = `${ly}px`
    l.classList.add('on')
    e.currentTarget.style.cursor = 'pointer'
  }
  const onTap = (e: RMouseEvent<HTMLCanvasElement>) => {
    const { x, y } = at(e)
    useOV.getState().select(getEngine()?.slidePick(x, y) ?? null)
  }

  return (
    <section className={`slide-panel glass dense ${open ? '' : 'collapsed'}`} aria-label={S.slideTitle}>
      <header className="slide-head">
        <Microscope size={16} />
        <div className="slide-title">
          <b>{S.slideTitle}</b>
          <span>{clipOn ? `${S.slideStain} · ${S.slideAxis} ${axis.toUpperCase()}` : S.slideStain}</span>
        </div>
        <button className="icon-button" title={open ? S.collapse : S.expand} onClick={() => setOpen(!open)}>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </header>
      {open &&
        (clipOn ? (
          <div className="slide-glass">
            <canvas ref={canvas} onPointerMove={onMove} onPointerLeave={() => label.current?.classList.remove('on')} onClick={onTap} />
            <div ref={label} className="hover-label glass slide-label" />
            <div className="slide-scale">
              <div ref={rule} className="rule" />
              <span ref={ruleText} />
            </div>
          </div>
        ) : (
          <div className="slide-empty">
            <p>{S.slideHint}</p>
            <button className="primary-action" onClick={() => useOV.getState().setClip({ on: true })}>
              <Scissors size={15} /> {S.cut}
            </button>
          </div>
        ))}
    </section>
  )
}
