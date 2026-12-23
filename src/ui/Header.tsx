import { useEffect, useRef, useState } from 'react'
import { Clapperboard, ChevronRight, GraduationCap, Layers, RotateCcw, Scale } from 'lucide-react'
import type { Lang, ViewMode } from '@/contract'
import { ancestry, l10n, nameOf, sceneMeta, sceneOrder } from '@/content/load'
import { getEngine } from '@/engine/instance'
import { availableScenes, hasScene, type SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'
import { startTour } from './DemoTour'
import { t } from './strings'

const sceneTitle = (key: SceneKey) => (key === '_example' ? 'Namuna' : (sceneMeta[key]?.uz.replace(/ \(ixtiyoriy.*\)$/, '') ?? key)) // planning note of the registry

export function Header() {
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  return (
    <header className="topbar">
      <Identity />
      <Breadcrumb />
      <Tools className="tools-group glass lens" />
      <div className="view-group glass lens">
        <ModeSeg />
        <div className="seg">
          {(['uz', 'la', 'en'] as Lang[]).map((l) => (
            <button key={l} className={l === lang ? 'active' : ''} onClick={() => useOV.getState().setLang(l)}>
              {l}
            </button>
          ))}
        </div>
        <button className="icon-button" title={S.resetView} onClick={() => getEngine()?.reset()}>
          <RotateCcw size={17} />
        </button>
      </div>
    </header>
  )
}

function ModeSeg() {
  const mode = useOV((s) => s.mode)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  const modes: [ViewMode, string][] = [
    ['real', S.modeReal],
    ['atlas', S.modeAtlas],
    ['he', S.modeHE],
    ['schema', S.modeSchema],
  ]
  return (
    <div className={`seg ${mode === 'he' ? 'he-on' : ''}`}>
      {modes.map(([m, label]) => (
        <button key={m} className={`${m} ${m === mode ? 'active' : ''}`} onClick={() => useOV.getState().setMode(m)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** Quiz, source differences, demo tour. In the top bar on wide screens, inside the scene menu on phones. */
function Tools({ className, onPick }: { className: string; onPick?: () => void }) {
  const lang = useOV((s) => s.lang)
  const panel = useOV((s) => s.panel)
  const tour = useOV((s) => s.tour)
  const S = t(lang)
  const toggle = (p: 'quiz' | 'diff') => {
    const s = useOV.getState()
    if (s.tour != null) s.setTour(null)
    s.setPanel(panel === p ? null : p)
    onPick?.()
  }
  const items: [string, string, React.ReactNode, boolean, () => void][] = [
    ['quiz', S.quiz, <GraduationCap size={17} />, panel === 'quiz', () => toggle('quiz')],
    ['diff', S.diff, <Scale size={17} />, panel === 'diff', () => toggle('diff')],
    [
      'demo',
      S.demo,
      <Clapperboard size={17} />,
      tour != null,
      () => {
        if (tour != null) useOV.getState().setTour(null)
        else startTour()
        onPick?.()
      },
    ],
  ]
  return (
    <div className={className}>
      {items.map(([k, label, icon, on, act]) => (
        <button key={k} className={`tool-btn ${on ? 'active' : ''}`} title={label} onClick={act}>
          {icon}
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

/** Logo + scene menu (all registry scenes; unbuilt ones are listed but disabled). */
function Identity() {
  const lang = useOV((s) => s.lang)
  const scene = useOV((s) => s.scene)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const S = t(lang)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])
  const keys: SceneKey[] = [...sceneOrder, ...(import.meta.env.DEV && availableScenes().includes('_example') ? (['_example'] as SceneKey[]) : [])] // the template is for developers only
  return (
    <div className="identity" ref={ref}>
      <button className="identity-mark glass lens" title={S.scenes} onClick={() => setOpen(!open)}>
        <Layers size={19} color="#ec7c7d" />
      </button>
      <div className="identity-text">
        <h1>{S.app}</h1>
        <div className="identity-meta">{S.appMeta}</div>
      </div>
      {open && (
        <div className="menu glass dense">
          <Tools className="menu-tools" onPick={() => setOpen(false)} />
          {keys.map((k) => {
            const built = hasScene(k)
            return (
              <button
                key={k}
                className={`menu-item ${k === scene ? 'active' : ''}`}
                disabled={!built}
                onClick={() => {
                  useOV.getState().openScene(k, { push: false })
                  setOpen(false)
                }}
              >
                {sceneTitle(k)}
                <span className="menu-trail">{built ? k : `${k} · ${S.notBuilt}`}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Scene trail (zoom path) › selected structure's registry ancestry inside the current scene (L0 → L3).
 *  Long paths collapse to "… › last two" (click "…" to expand); every crumb carries its full name as a tooltip. */
function Breadcrumb() {
  const trail = useOV((s) => s.trail)
  const info = useOV((s) => s.info)
  const selected = useOV((s) => s.selected)
  const hideNames = useOV((s) => s.hideNames)
  const lang = useOV((s) => s.lang)
  const [expanded, setExpanded] = useState(false)
  const S = t(lang)
  const inScene = new Set(info?.sids ?? [])
  const path = selected && !hideNames ? ancestry(selected).filter((a) => inScene.has(a.id) || a.id === selected) : []
  const items = [
    ...trail.map((k, i) => {
      const last = i === trail.length - 1
      const title = info?.key === k ? l10n(info.title, lang) : sceneTitle(k)
      return {
        key: `s:${k}`,
        label: title,
        level: null as number | null,
        current: last && !path.length,
        onClick: () => (last ? useOV.getState().select(null) : useOV.getState().back(i)),
      }
    }),
    ...path.map((a) => ({
      key: `p:${a.id}`,
      label: nameOf(a.id, lang),
      level: a.level as number | null,
      current: a.id === selected,
      onClick: () => useOV.getState().select(a.id),
    })),
  ]
  useEffect(() => setExpanded(false), [selected, trail])
  const collapse = !expanded && items.length > 2
  const shown = collapse ? items.slice(-2) : items
  return (
    <nav className="crumbs glass lens" aria-label="breadcrumb">
      {collapse && (
        <button
          className="crumb crumb-more"
          title={items
            .slice(0, -2)
            .map((x) => x.label)
            .join(' › ')}
          onClick={() => setExpanded(true)}
        >
          …
        </button>
      )}
      {shown.map((x, i) => (
        <span key={x.key} style={{ display: 'contents' }}>
          {(i > 0 || collapse) && <ChevronRight size={14} className="crumb-sep" />}
          <button className={`crumb ${x.level != null ? 'sub' : ''} ${x.current ? 'current' : ''}`} title={x.label} onClick={x.onClick}>
            {x.level != null && <span className="crumb-level">L{x.level}</span>}
            <span className="crumb-text">{x.label}</span>
          </button>
        </span>
      ))}
      {!trail.length && <span className="crumb current">{S.loading}</span>}
    </nav>
  )
}
