import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Columns2, Microscope, Minus, Plus, RotateCcw, Scissors } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react'
import { nameOf } from '@/content/load'
import { microSrc, photosFor } from '@/content/micro'
import { getEngine } from '@/engine/instance'
import { useOV } from '@/store/useOV'
import { stainLabel } from './MicroGallery'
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
  const scene = useOV((s) => s.scene)
  const compare = useOV((s) => s.compare)
  const [open, setOpen] = useState(true)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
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

  // A new scene or cut direction starts from the whole cut.
  useEffect(() => getEngine()?.slide.resetView(), [scene, axis])

  if (!show) return null

  const onWheel = (e: RWheelEvent<HTMLCanvasElement>) => {
    const { x, y } = at(e)
    getEngine()?.slide.zoomAt(Math.exp(-e.deltaY * 0.002), x, y)
  }
  const zoom = (f: number) => getEngine()?.slide.zoomAt(f)
  const at = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, lx: e.clientX - r.left, ly: e.clientY - r.top }
  }
  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const l = label.current
    if (!l) return
    const d = drag.current
    const slide = getEngine()?.slide
    if (d && e.buttons & 1 && slide && slide.zoom > 1) {
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (d.moved || Math.hypot(dx, dy) > 4) {
        if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId)
        d.moved = true
        slide.panBy(dx / e.currentTarget.clientWidth, dy / e.currentTarget.clientHeight)
        d.x = e.clientX
        d.y = e.clientY
        l.classList.remove('on')
        e.currentTarget.style.cursor = 'grabbing'
        return
      }
    }
    const { x, y, lx, ly } = at(e)
    const sid = getEngine()?.slidePick(x, y) ?? null
    if (!sid || useOV.getState().hideNames) {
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
    const dragged = drag.current?.moved
    drag.current = null
    if (dragged) return
    const { x, y } = at(e)
    useOV.getState().select(getEngine()?.slidePick(x, y) ?? null)
  }

  return (
    <section className={`slide-panel glass dense ${open ? '' : 'collapsed'} ${open && compare ? 'compare' : ''}`} aria-label={S.slideTitle}>
      <header className="slide-head">
        <Microscope size={16} />
        <div className="slide-title">
          <b>{S.slideTitle}</b>
          <span>{clipOn ? `${S.slideStain} · ${S.slideAxis} ${axis.toUpperCase()}` : S.slideStain}</span>
        </div>
        {open && (
          <button className={`icon-button ${compare ? 'on' : ''}`} title={S.compare} aria-pressed={compare} onClick={() => useOV.getState().setCompare(!compare)}>
            <Columns2 size={16} />
          </button>
        )}
        <button className="icon-button" title={open ? S.collapse : S.expand} onClick={() => setOpen(!open)}>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </header>
      {open && (
        <div className="slide-pair">
          {clipOn ? (
            <div className="slide-glass">
              <canvas
                ref={canvas}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerLeave={() => label.current?.classList.remove('on')}
                onClick={onTap}
                onWheel={onWheel}
                onDoubleClick={() => getEngine()?.slide.resetView()}
              />
              <div ref={label} className="hover-label glass slide-label" />
              <div className="slide-tools">
                <button className="icon-button" title={S.zoomIn} onClick={() => zoom(1.8)}>
                  <Plus size={15} />
                </button>
                <button className="icon-button" title={S.zoomOut} onClick={() => zoom(1 / 1.8)}>
                  <Minus size={15} />
                </button>
                <button className="icon-button" title={S.zoomReset} onClick={() => getEngine()?.slide.resetView()}>
                  <RotateCcw size={14} />
                </button>
              </div>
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
          )}
          {compare && <ComparePhoto />}
        </div>
      )}
    </section>
  )
}

/** Compare pane (CL-1b): a real section of the selected structure next to the virtual slide. */
function ComparePhoto() {
  const sid = useOV((s) => s.selected)
  const lang = useOV((s) => s.lang)
  const [index, setIndex] = useState(0)
  const S = t(lang)
  useEffect(() => setIndex(0), [sid])
  const photos = sid ? photosFor(sid) : []
  if (!sid || !photos.length)
    return (
      <div className="slide-photo empty">
        <p>{sid ? S.compareNone : S.compareHint}</p>
      </div>
    )
  const i = Math.min(index, photos.length - 1)
  const m = photos[i]
  const step = (d: number) => setIndex((i + d + photos.length) % photos.length)
  return (
    <div className="slide-photo">
      <button
        className="slide-photo-img"
        title={m.caption_uz}
        onClick={() =>
          useOV.getState().openViewer(
            photos.map((p) => p.id),
            i,
          )
        }
      >
        <img src={microSrc(m)} alt={m.title} decoding="async" />
      </button>
      <div className="slide-photo-bar">
        {photos.length > 1 && (
          <button className="icon-button" title={S.prev} onClick={() => step(-1)}>
            <ChevronLeft size={15} />
          </button>
        )}
        <span className="slide-photo-meta">
          <b>{stainLabel(m, lang)}</b> · {S.species[m.species]}
          {m.magnification ? ` · ${m.magnification}` : ''} · {m.site}
        </span>
        {photos.length > 1 && (
          <>
            <span className="slide-photo-count">
              {i + 1}/{photos.length}
            </span>
            <button className="icon-button" title={S.next} onClick={() => step(1)}>
              <ChevronRight size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
