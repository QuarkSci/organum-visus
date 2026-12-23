// App state (zustand). Exposed as window.__ov in dev for scripts/shot.mjs and agents.
// Keep per-frame data (camera, pointer position) OUT of here: only discrete state that the UI renders.

import { create } from 'zustand'
import type { Lang, L10n, SceneId, ViewMode } from '@/contract'
import type { SceneKey } from '@/scenes'

export type ClipAxis = 'x' | 'y' | 'z'
export type Theme = 'dark' | 'light'

export interface LayerSpec {
  sid: string
  a: [number, number, number]
  b: [number, number, number]
}

export interface SceneInfo {
  key: SceneKey
  title: L10n
  scale: string
  zoomTo: Partial<Record<string, SceneId>>
  hasExplode: boolean
  /** True when the built scene contains at least one object tagged userData.cellLayer = true. */
  hasCells: boolean
  /** v2 layer brackets declared by SceneModule.layers. */
  layers: LayerSpec[]
  animations: { id: string; title: L10n; duration: number; steps: { t: number; caption: L10n; sid?: string }[] }[]
  /** sids that have at least one pickable mesh in the built scene. */
  sids: string[]
}

export interface AnimState {
  id: string
  step: number
  /** 0..1 */
  progress: number
}

interface OVState {
  scene: SceneKey | null
  /** Navigation trail for the breadcrumb (zoom-in path). */
  trail: SceneKey[]
  info: SceneInfo | null
  ready: boolean
  loading: boolean
  error: string | null
  selected: string | null
  hovered: string | null
  mode: ViewMode
  /** UI & 3D theme: light room (default) or dark studio. A theme the user picked is kept in ov:theme (index.html reads it too). */
  theme: Theme
  /** v2 cell level: show meshes tagged userData.cellLayer (cells inside the layers). */
  cells: boolean
  lang: Lang
  clip: { on: boolean; axis: ClipAxis; pos: number; flip: boolean }
  explode: number
  anim: AnimState | null
  toast: string | null
  /** Micrograph viewer (lightbox): ids of the list it was opened from and the shown index. */
  viewer: { ids: string[]; index: number } | null
  /** v2 single-cell 3D viewer: registry sid of the cell currently open, or null. */
  cellView: string | null
  /** "Compare" mode: the H&E slide panel shows a real micrograph next to the virtual slide. */
  compare: boolean
  /** Right-hand panel that replaces the inspector: quiz, source differences, or search. */
  panel: 'quiz' | 'diff' | 'search' | null
  /** Last opened study sub-tab under "O'rganish". */
  studyTab: 'quiz' | 'diff'
  /** Collapsible left sidebar (scenes + current scene layers). */
  sidebar: boolean
  /** While a quiz question is open, structure names are hidden (hover labels, breadcrumb, inspector). */
  hideNames: boolean
  /** Demo tour: index of the current step, null when not running. */
  tour: number | null

  openScene(key: SceneKey, opts?: { push?: boolean }): void
  back(index: number): void
  select(sid: string | null): void
  setMode(m: ViewMode): void
  setTheme(t: Theme): void
  setCells(on: boolean): void
  setLang(l: Lang): void
  setClip(c: Partial<OVState['clip']>): void
  setExplode(v: number): void
  playAnim(id: string | null): void
  showToast(t: string | null): void
  openViewer(ids: string[], index: number): void
  closeViewer(): void
  openCell(sid: string | null): void
  setCompare(on: boolean): void
  setPanel(p: OVState['panel']): void
  setSidebar(on: boolean): void
  setHideNames(on: boolean): void
  setTour(step: number | null): void
}

const saved = (k: string) => {
  try {
    return localStorage.getItem(`ov:${k}`)
  } catch {
    return null
  }
}
const save = (k: string, v: string) => {
  try {
    localStorage.setItem(`ov:${k}`, v)
  } catch {
    /* private mode */
  }
}

const sidebarIsOverlay = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches

const applyTheme = (theme: Theme) => {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1118' : '#dde3ec')
}

const initialTheme = (): Theme => {
  const theme: Theme = saved('theme') === 'dark' ? 'dark' : 'light'
  applyTheme(theme)
  return theme
}

const initialSidebar = (): boolean => {
  const s = saved('sidebar')
  if (s !== null) return s === '1' && !sidebarIsOverlay()
  return typeof window !== 'undefined' && window.innerWidth >= 1100
}

export const useOV = create<OVState>((set, get) => ({
  scene: null,
  trail: [],
  info: null,
  ready: false,
  loading: false,
  error: null,
  selected: null,
  hovered: null,
  mode: (saved('mode') as ViewMode) || 'real',
  theme: initialTheme(),
  cells: saved('cells') !== '0',
  lang: (saved('lang') as Lang) || 'uz',
  clip: { on: false, axis: 'z', pos: 0, flip: false },
  explode: 0,
  anim: null,
  toast: null,
  viewer: null,
  cellView: null,
  compare: false,
  panel: null,
  studyTab: 'quiz',
  sidebar: initialSidebar(),
  hideNames: false,
  tour: null,

  openScene(key, opts) {
    const { trail, scene } = get()
    if (key === scene) return
    const push = opts?.push ?? true
    const i = trail.indexOf(key)
    const next = i >= 0 ? trail.slice(0, i + 1) : push ? [...trail, key] : [key]
    set({ scene: key, trail: next, selected: null, hovered: null, cellView: null, anim: null, explode: 0, ready: false, error: null })
  },
  back(index) {
    const { trail } = get()
    const key = trail[index]
    if (key) get().openScene(key)
  },
  select: (sid) => set({ selected: sid }),
  setCells(on) {
    save('cells', on ? '1' : '0')
    set({ cells: on })
  },
  setMode(m) {
    save('mode', m)
    set({ mode: m })
  },
  setTheme(t) {
    save('theme', t)
    applyTheme(t)
    set({ theme: t })
  },
  setLang(l) {
    save('lang', l)
    set({ lang: l })
  },
  setClip: (c) => set({ clip: { ...get().clip, ...c } }),
  setExplode: (v) => set({ explode: Math.max(0, Math.min(1, v)) }),
  playAnim: (id) => set({ anim: id ? { id, step: 0, progress: 0 } : null }),
  showToast: (t) => set({ toast: t }),
  openViewer: (ids, index) => set({ viewer: ids.length ? { ids, index: Math.max(0, Math.min(ids.length - 1, index)) } : null }),
  closeViewer: () => set({ viewer: null }),
  openCell: (sid) => set({ cellView: sid }),
  setCompare: (on) => set({ compare: on }),
  setPanel: (p) => set((s) => ({ panel: p, studyTab: p === 'quiz' || p === 'diff' ? p : s.studyTab, hideNames: false })),
  setSidebar(on) {
    save('sidebar', on ? '1' : '0')
    set({ sidebar: on })
  },
  setHideNames: (on) => set({ hideNames: on }),
  setTour: (step) => set({ tour: step }),
}))

if (import.meta.env.DEV) (window as unknown as { __ov: typeof useOV }).__ov = useOV
