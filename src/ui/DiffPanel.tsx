import { ArrowRight, Scale, X } from 'lucide-react'
import type { Discrepancy } from '@/contract'
import { content, l10n, nameOf, sceneMeta, structures } from '@/content/load'
import { useOV } from '@/store/useOV'
import { goTo, sceneFor } from './nav'
import { srcLabel } from './srcLabel'
import { t } from './strings'

/** Every diff[] in the content, in registry order: one list of where To'xtayev and Ross/Junqueira disagree. */
const allDiffs: { sid: string; d: Discrepancy }[] = [...structures.keys()].flatMap((sid) => (content.get(sid)?.diff ?? []).map((d) => ({ sid, d })))

export function DiffPanel() {
  const open = useOV((s) => s.panel === 'diff')
  const lang = useOV((s) => s.lang)
  if (!open) return null
  const S = t(lang)
  return (
    <aside className="inspector diff-panel glass dense">
      <div className="insp-head">
        <div className="insp-title">
          <h2>
            <Scale size={18} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} />
            {S.diff}
          </h2>
          <div className="alt">{S.diffCount.replace('{n}', String(allDiffs.length))}</div>
        </div>
        <button className="icon-button" title={S.close} onClick={() => useOV.getState().setPanel(null)}>
          <X size={17} />
        </button>
      </div>
      <div className="study-switch">
        <div className="seg wide" role="tablist" aria-label={S.tabLearn}>
          <button role="tab" aria-selected="false" onClick={() => useOV.getState().setPanel('quiz')}>
            {S.quiz}
          </button>
          <button role="tab" aria-selected="true" className="active" onClick={() => useOV.getState().setPanel('diff')}>
            {S.diff}
          </button>
        </div>
      </div>
      <div className="insp-scroll">
        <p className="empty-note">{S.diffIntro}</p>
        {allDiffs.map(({ sid, d }, i) => {
          const scene = sceneFor(sid)
          return (
            <div key={i} className="diff-card diff-item">
              <div className="diff-head">
                <span className="pill">{nameOf(sid, lang)}</span>
                <span className="pill">{S.diffKind[d.kind] ?? d.kind}</span>
              </div>
              <b>{l10n(d.topic, lang)}</b>
              <div className="diff-row">
                <span className="src-chip">📘 To'xtayev s.{d.toxtayev.page}</span> {d.toxtayev.text}
              </div>
              <div className="diff-row">
                {d.international.src.map((s, k) => (
                  <span key={k} className="src-chip">
                    {srcLabel(s)}
                  </span>
                ))}{' '}
                {d.international.text}
              </div>
              <div className="note">{d.note_uz}</div>
              {scene && (
                <button
                  className="diff-go"
                  onClick={() => {
                    useOV.getState().setPanel(null)
                    goTo(sid)
                  }}
                >
                  {S.diffOpen} · {sceneMeta[scene as keyof typeof sceneMeta]?.uz ?? scene} <ArrowRight size={14} />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}
