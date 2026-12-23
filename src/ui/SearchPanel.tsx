import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { nameOf, sceneMeta, structures, type RegistryEntry } from '@/content/load'
import { hasScene } from '@/scenes'
import { useOV } from '@/store/useOV'
import { goTo } from './nav'
import { t } from './strings'

/** Normalize apostrophes and case so Uzbek queries like "to'r" / "toʻr" / "tor" match reliably. */
function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ʻ’'`]/g, "'")
    .trim()
}

const ALL_ENTRIES: RegistryEntry[] = [...structures.values()].filter((s) => hasScene(s.scene))

/** Search over registry structures in uz / la / en; selecting opens its scene and highlights it. */
export function SearchPanel() {
  const open = useOV((s) => s.panel === 'search')
  const lang = useOV((s) => s.lang)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const S = t(lang)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setCursor(0)
      return
    }
    const id = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [open])

  const results = useMemo(() => {
    const q = norm(query)
    if (!q) return ALL_ENTRIES.slice(0, 30)
    const scored: { entry: RegistryEntry; score: number }[] = []
    for (const e of ALL_ENTRIES) {
      const fields = [e.uz, e.la ?? '', e.en ?? '', e.id].map(norm)
      let best = 99
      for (const f of fields) {
        if (!f) continue
        if (f === q) best = Math.min(best, 0)
        else if (f.startsWith(q)) best = Math.min(best, 1)
        else if (f.includes(` ${q}`)) best = Math.min(best, 2)
        else if (f.includes(q)) best = Math.min(best, 3)
      }
      if (best < 99) scored.push({ entry: e, score: best })
    }
    scored.sort((a, b) => a.score - b.score || a.entry.level - b.entry.level)
    return scored.slice(0, 40).map((x) => x.entry)
  }, [query])

  useEffect(() => {
    setCursor(0)
  }, [query])

  if (!open) return null

  const pick = (entry: RegistryEntry) => {
    useOV.getState().setPanel(null)
    goTo(entry.id)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setCursor((c) => (results.length ? (c + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setCursor((c) => (results.length ? (c - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[cursor]) {
      e.preventDefault()
      pick(results[cursor])
    }
  }

  return (
    <aside className="inspector search-panel glass dense" aria-label={S.search}>
      <div className="insp-head">
        <div className="insp-title">
          <h2>{S.search}</h2>
          <div className="alt">{S.searchCount.replace('{n}', String(ALL_ENTRIES.length))}</div>
        </div>
        <button className="icon-button" title={S.close} aria-label={S.close} onClick={() => useOV.getState().setPanel(null)}>
          <X size={17} />
        </button>
      </div>
      <div className="search-box">
        <Search size={16} className="search-ico" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder={S.searchPlaceholder}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button className="icon-button search-clear" aria-label={S.close} onClick={() => setQuery('')}>
            <X size={14} />
          </button>
        )}
      </div>
      <div className="insp-scroll search-list" role="listbox" aria-label={S.search}>
        {results.length === 0 ? (
          <div className="empty-note">{S.searchEmpty}</div>
        ) : (
          results.map((entry, idx) => {
            const primary = nameOf(entry.id, lang)
            const alt = [entry.la, entry.en, entry.uz].filter((v) => v && v !== primary)[0]
            const sceneName = sceneMeta[entry.scene]?.uz.replace(/ \(ixtiyoriy.*\)$/, '') ?? entry.scene
            return (
              <button
                key={entry.id}
                role="option"
                aria-selected={idx === cursor}
                className={`search-row ${idx === cursor ? 'active' : ''}`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => pick(entry)}
              >
                <div className="search-row-main">
                  <span className="search-row-name">{primary}</span>
                  {alt && <span className="search-row-alt">{alt}</span>}
                </div>
                <span className="pill search-row-scene">{sceneName}</span>
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
