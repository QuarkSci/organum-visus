import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FlipVertical2, Microscope, Play, Scissors, Square, UnfoldVertical } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import type { ViewMode } from '@/contract'
import { l10n } from '@/content/load'
import { useOV, type ClipAxis } from '@/store/useOV'
import { t } from './strings'

type Tool = 'cut' | 'explode' | 'anim'

/**
 * Bottom dock: one main bar that is the same in every scene — [Real|Rangli|H&E|Sxema] [Kesish] [Ajratish] [Hujayralar] [Animatsiya]
 * (what a scene does not have is dimmed) — and above it a small options row for one tool at a time.
 * Narrow dock (phone, or both side panels open): two rows, see the container query in index.css.
 */
export function BottomDock() {
  const info = useOV((s) => s.info)
  const mode = useOV((s) => s.mode)
  const clip = useOV((s) => s.clip)
  const explode = useOV((s) => s.explode)
  const cells = useOV((s) => s.cells)
  const playing = useOV((s) => s.anim?.id ?? null)
  const lang = useOV((s) => s.lang)
  const [tool, setTool] = useState<Tool | null>(null)
  const S = t(lang)
  const dock = useRef<HTMLDivElement>(null)
  const shown = !!info
  const sceneKey = info?.key
  // Panels that sit on top of the dock (S0-development) read its real height.
  useEffect(() => {
    const el = dock.current
    const studio = el?.closest<HTMLElement>('.studio')
    if (!el || !studio) return
    const ro = new ResizeObserver(() => studio.style.setProperty('--dock-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [shown])
  // A new scene starts without its own options open; an active cut carries over, so its slider may stay.
  useEffect(() => setTool((x) => (x === 'cut' ? x : null)), [sceneKey])
  if (!info) return null
  const st = useOV.getState()
  const modes: [ViewMode, string][] = [
    ['real', S.modeReal],
    ['atlas', S.modeAtlas],
    ['he', S.modeHE],
    ['schema', S.modeSchema],
  ]
  const anims = info.animations
  // The cut can also be switched off elsewhere (demo tour, quiz): its options go with it.
  const open = tool === 'cut' && !clip.on ? null : tool

  // Same rule for cut and explode: first press turns on and opens the options, a press with the options open turns it off.
  const pressCut = () => {
    if (open === 'cut') {
      st.setClip({ on: false })
      setTool(null)
    } else {
      st.setClip({ on: true })
      setTool('cut')
    }
  }
  const pressExplode = () => {
    if (open === 'explode') st.setExplode(0)
    setTool(open === 'explode' ? null : 'explode')
  }
  const pressAnim = () => {
    if (playing) st.playAnim(null)
    else if (anims.length === 1) st.playAnim(anims[0].id)
    else setTool(open === 'anim' ? null : 'anim')
  }

  return (
    <div className="bottom-dock" ref={dock}>
      <AnimationCard />
      {open && (
        <div className="tool-options glass dense" key={open}>
          {open === 'cut' && (
            <>
              <div className="seg">
                {(['x', 'y', 'z'] as ClipAxis[]).map((a) => (
                  <button key={a} className={a === clip.axis ? 'active' : ''} aria-pressed={a === clip.axis} onClick={() => st.setClip({ axis: a })}>
                    {a.toUpperCase()}
                  </button>
                ))}
              </div>
              <Slider aria-label={S.cut} min={-1} max={1} step={0.005} value={[clip.pos]} onValueChange={([v]) => st.setClip({ pos: v })} />
              <button className="icon-button" title={S.flip} aria-label={S.flip} onClick={() => st.setClip({ flip: !clip.flip })}>
                <FlipVertical2 size={16} />
              </button>
            </>
          )}
          {open === 'explode' && (
            <>
              <Slider aria-label={S.explode} min={0} max={1} step={0.01} value={[explode]} onValueChange={([v]) => st.setExplode(v)} />
              <span className="tool-value">{Math.round(explode * 100)}%</span>
            </>
          )}
          {open === 'anim' &&
            anims.map((a) => (
              <button
                key={a.id}
                className="strip-btn"
                onClick={() => {
                  st.playAnim(a.id)
                  setTool(null)
                }}
              >
                <Play size={14} /> {l10n(a.title, lang)}
              </button>
            ))}
        </div>
      )}
      <div className="tool-strip glass lens" role="toolbar" aria-label={S.tools}>
        <div className={`seg ${mode === 'he' ? 'he-on' : ''}`}>
          {modes.map(([m, label]) => (
            <button key={m} className={`${m} ${m === mode ? 'active' : ''}`} aria-pressed={m === mode} onClick={() => st.setMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <div className="tool-actions">
          <ToolButton icon={<Scissors size={16} />} label={S.cut} on={clip.on} onClick={pressCut} />
          <ToolButton icon={<UnfoldVertical size={16} />} label={S.explode} on={open === 'explode' || explode > 0} off={!info.hasExplode && S.notHere} onClick={pressExplode} />
          <ToolButton icon={<Microscope size={16} />} label={S.cells} on={info.hasCells && cells} off={!info.hasCells && S.notHere} onClick={() => st.setCells(!cells)} />
          <ToolButton
            icon={playing ? <Square size={15} /> : <Play size={16} />}
            label={playing ? S.stop : S.animation}
            on={!!playing || open === 'anim'}
            off={!anims.length && S.notHere}
            onClick={pressAnim}
          />
        </div>
      </div>
    </div>
  )
}

function ToolButton({ icon, label, on, off, onClick }: { icon: ReactNode; label: string; on: boolean; off?: string | false; onClick: () => void }) {
  return (
    <button className={`strip-btn ${on ? 'active' : ''}`} aria-pressed={on} disabled={!!off} title={off || undefined} onClick={onClick}>
      {icon}
      <span>{label}</span>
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
