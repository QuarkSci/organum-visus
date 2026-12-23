import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Clapperboard, Ellipsis, Languages, Layers, PanelLeft, RotateCcw, Search, SunMoon } from 'lucide-react'
import type { Lang } from '@/contract'
import { ancestry, l10n, nameOf, sceneMeta } from '@/content/load'
import { getEngine } from '@/engine/instance'
import type { SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'
import { startTour } from './DemoTour'
import { t } from './strings'

const sceneTitle = (key: SceneKey) => (key === '_example' ? 'Namuna' : (sceneMeta[key]?.uz.replace(/ \(ixtiyoriy.*\)$/, '') ?? key))

/**
 * Top chrome (NeuroAtlas layout):
 * - Top-left: brand mark & wordmark when sidebar is closed (clicking opens sidebar)
 * - Top-center: compact pill [sidebar | 3D model | O'rganish | search], with breadcrumb below
 * - Top-right: [reset view | ⋯ menu (language, demo; theme added next)]
 */
export function Header() {
  return (
    <>
      <Identity />
      <TabBar />
      <Breadcrumb />
      <ViewGroup />
    </>
  )
}

/** Wordmark in the top-left corner while the sidebar (which carries its own) is closed. */
function Identity() {
  const sidebar = useOV((s) => s.sidebar)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  if (sidebar) return null
  return (
    <div className="identity">
      <button className="identity-mark glass lens" title={S.sidebar} aria-label={S.sidebar} onClick={() => useOV.getState().setSidebar(true)}>
        <Layers size={19} color="#ec7c7d" />
      </button>
      <div className="identity-text">
        <h1>{S.app}</h1>
        <div className="identity-meta">{S.appMeta}</div>
      </div>
    </div>
  )
}

/** Compact top-center tab bar: [sidebar toggle | 3D model | O'rganish | search]. */
function TabBar() {
  const sidebar = useOV((s) => s.sidebar)
  const panel = useOV((s) => s.panel)
  const studyTab = useOV((s) => s.studyTab)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  const isLearn = panel === 'quiz' || panel === 'diff'
  const isSearch = panel === 'search'

  const openModel = () => {
    const s = useOV.getState()
    if (s.panel === 'quiz' || s.panel === 'diff') s.setPanel(null)
  }

  const openLearn = () => {
    const s = useOV.getState()
    if (s.tour != null) s.setTour(null)
    if (!isLearn) s.setPanel(studyTab)
  }

  const toggleSearch = () => {
    const s = useOV.getState()
    if (s.tour != null) s.setTour(null)
    s.setPanel(isSearch ? null : 'search')
  }

  return (
    <nav className="tab-bar glass lens" aria-label={S.app}>
      <button
        className={`bar-icon ${sidebar ? 'active' : ''}`}
        aria-pressed={sidebar}
        aria-label={S.sidebar}
        title={S.sidebar}
        onClick={() => useOV.getState().setSidebar(!sidebar)}
      >
        <PanelLeft size={18} />
      </button>
      <div className="tab-group" role="tablist">
        <button role="tab" className={`tab ${!isLearn ? 'active' : ''}`} aria-selected={!isLearn} onClick={openModel}>
          {S.tabModel}
        </button>
        <button role="tab" className={`tab ${isLearn ? 'active' : ''}`} aria-selected={isLearn} onClick={openLearn}>
          {S.tabLearn}
        </button>
      </div>
      <button
        className={`bar-icon ${isSearch ? 'active' : ''}`}
        aria-pressed={isSearch}
        aria-label={S.search}
        title={`${S.search} ( / )`}
        onClick={toggleSearch}
      >
        <Search size={18} />
      </button>
    </nav>
  )
}

/** Top-right controls: reset view and "⋯" menu (theme, language, demo). */
function ViewGroup() {
  const lang = useOV((s) => s.lang)
  const theme = useOV((s) => s.theme)
  const tour = useOV((s) => s.tour)
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const S = t(lang)

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  return (
    <div className="view-wrap" ref={wrap}>
      <div className="view-group glass lens" role="toolbar">
        <button className="bar-icon" title={S.resetView} aria-label={S.resetView} onClick={() => getEngine()?.reset()}>
          <RotateCcw size={17} />
        </button>
        <button
          className={`bar-icon ${open ? 'active' : ''}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={S.more}
          title={S.more}
          onClick={() => setOpen(!open)}
        >
          <Ellipsis size={19} />
        </button>
      </div>
      {open && (
        <div className="menu glass dense" role="menu" aria-label={S.more}>
          <div className="menu-row">
            <span className="menu-label">
              <SunMoon size={15} /> {S.theme}
            </span>
            <div className="seg" role="group" aria-label={S.theme}>
              <button className={theme === 'dark' ? 'active' : ''} aria-pressed={theme === 'dark'} onClick={() => useOV.getState().setTheme('dark')}>
                {S.themeDark}
              </button>
              <button className={theme === 'light' ? 'active' : ''} aria-pressed={theme === 'light'} onClick={() => useOV.getState().setTheme('light')}>
                {S.themeLight}
              </button>
            </div>
          </div>
          <div className="menu-row">
            <span className="menu-label">
              <Languages size={15} /> {S.language}
            </span>
            <div className="seg" role="group" aria-label={S.language}>
              {(['uz', 'la', 'en'] as Lang[]).map((l) => (
                <button key={l} className={l === lang ? 'active' : ''} aria-pressed={l === lang} onClick={() => useOV.getState().setLang(l)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="menu-sep" />
          <button
            role="menuitem"
            className={`menu-item ${tour != null ? 'active' : ''}`}
            onClick={() => {
              if (tour != null) useOV.getState().setTour(null)
              else startTour()
              setOpen(false)
            }}
          >
            <Clapperboard size={16} />
            <span>{tour != null ? S.demoStop : S.demo}</span>
          </button>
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
          {(i > 0 || collapse) && <ChevronRight size={13} className="crumb-sep" />}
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
