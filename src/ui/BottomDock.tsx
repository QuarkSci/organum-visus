import { useEffect, useRef } from 'react'
import { FlipVertical2, Microscope, Play, Scissors, Square, UnfoldVertical } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import type { ViewMode } from '@/contract'
import { l10n } from '@/content/load'
import { useOV, type ClipAxis } from '@/store/useOV'
import { t } from './strings'

/** Single strip under the model: [Real|Rangli|H&E|Sxema] [Kesish] [Ajratish] [Hujayralar] [animatsiyalar]. */
export function BottomDock() {
  const info = useOV((s) => s.info)
  const mode = useOV((s) => s.mode)
  const clip = useOV((s) => s.clip)
  const explode = useOV((s) => s.explode)
  const cells = useOV((s) => s.cells)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  const dock = useRef<HTMLDivElement>(null)
  const shown = !!info
  // The strip wraps to 2–4 rows on narrow screens: panels that sit on top of it (S0-development) read its real height.
  useEffect(() => {
    const el = dock.current
    const studio = el?.closest<HTMLElement>('.studio')
    if (!el || !studio) return
    const ro = new ResizeObserver(() => studio.style.setProperty('--dock-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [shown])
  if (!info) return null
  const st = useOV.getState()
  const modes: [ViewMode, string][] = [
    ['real', S.modeReal],
    ['atlas', S.modeAtlas],
    ['he', S.modeHE],
    ['schema', S.modeSchema],
  ]

  return (
    <div className="bottom-dock" ref={dock}>
      <AnimationCard />
      <div className="tool-strip glass lens">
        <div className={`seg ${mode === 'he' ? 'he-on' : ''}`}>
          {modes.map(([m, label]) => (
            <button key={m} className={`${m} ${m === mode ? 'active' : ''}`} onClick={() => st.setMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <span className="tool-sep" />
        <div className="tool-group">
          <button className={`strip-btn ${clip.on ? 'active' : ''}`} onClick={() => st.setClip({ on: !clip.on })}>
            <Scissors size={16} /> {S.cut}
          </button>
          {clip.on && (
            <>
              <div className="seg">
                {(['x', 'y', 'z'] as ClipAxis[]).map((a) => (
                  <button key={a} className={a === clip.axis ? 'active' : ''} onClick={() => st.setClip({ axis: a })}>
                    {a.toUpperCase()}
                  </button>
                ))}
              </div>
              <Slider className="tool-slider" min={-1} max={1} step={0.005} value={[clip.pos]} onValueChange={([v]) => st.setClip({ pos: v })} />
              <button className="icon-button" title={S.flip} onClick={() => st.setClip({ flip: !clip.flip })}>
                <FlipVertical2 size={16} />
              </button>
            </>
          )}
        </div>
        {info.hasExplode && (
          <>
            <span className="tool-sep" />
            <div className="tool-group">
              <UnfoldVertical size={16} />
              <span className="tool-label">{S.explode}</span>
              <Slider className="tool-slider" min={0} max={1} step={0.01} value={[explode]} onValueChange={([v]) => st.setExplode(v)} />
            </div>
          </>
        )}
        {info.hasCells && (
          <>
            <span className="tool-sep" />
            <div className="tool-group">
              <button className={`strip-btn ${cells ? 'active' : ''}`} onClick={() => st.setCells(!cells)}>
                <Microscope size={16} /> {S.cells}
              </button>
            </div>
          </>
        )}
        {info.animations.length > 0 && <span className="tool-sep" />}
        {info.animations.map((a) => (
          <AnimButton key={a.id} id={a.id} title={l10n(a.title, lang)} />
        ))}
      </div>
    </div>
  )
}

function AnimButton({ id, title }: { id: string; title: string }) {
  const playing = useOV((s) => s.anim?.id === id)
  return (
    <button className={`strip-btn ${playing ? 'active' : ''}`} onClick={() => useOV.getState().playAnim(playing ? null : id)}>
      {playing ? <Square size={14} /> : <Play size={14} />} {title}
    </button>
  )
}

/** Caption of the current step + step ticks + progress. */
function AnimationCard() {
  const anim = useOV((s) => s.anim)
  const info = useOV((s) => s.info)
  const lang = useOV((s) => s.lang)
  const a = anim && info?.animations.find((x) => x.id === anim.id)
  if (!anim || !a) return null
  const step = a.steps[anim.step]
  return (
    <div className="anim-card glass dense">
      <div className="anim-caption">{l10n(step?.caption, lang)}</div>
      <div className="anim-steps">
        {a.steps.map((_, i) => (
          <span key={i} className={i <= anim.step ? 'done' : ''} />
        ))}
      </div>
      <div className="anim-bar">
        <i style={{ width: `${anim.progress * 100}%` }} />
      </div>
    </div>
  )
}
