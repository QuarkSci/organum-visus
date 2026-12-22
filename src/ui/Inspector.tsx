import { ArrowRight, Microscope, X } from 'lucide-react'
import type { Fact, Lang, SourceRef } from '@/contract'
import { hasCellModel } from '@/cells'
import { content, l10n, nameOf, structures } from '@/content/load'
import { colorFor, heColor } from '@/engine/palette'
import { getEngine } from '@/engine/instance'
import { useOV } from '@/store/useOV'
import { MicroGallery } from './MicroGallery'
import { srcLabel } from './srcLabel'
import { t } from './strings'

export { srcLabel }

function SrcChips({ src }: { src: SourceRef[] }) {
  return (
    <>
      {src.map((s, i) => (
        <span key={i} className="src-chip" title={s.quote ? `«${s.quote}»` : undefined}>
          {srcLabel(s)}
        </span>
      ))}
    </>
  )
}

function Facts({ title, facts, lang }: { title: string; facts?: Fact[]; lang: Lang }) {
  if (!facts?.length) return null
  const S = t(lang)
  return (
    <section className="insp-section">
      <h3>{title}</h3>
      {facts.map((f, i) => (
        <div key={i} className="fact">
          {(lang === 'en' && f.en) || f.uz}
          <div className="row">
            <span className={`pill ${f.tier}`}>{f.tier === 'exam' ? S.exam : S.extra}</span>
            <SrcChips src={f.src} />
          </div>
        </div>
      ))}
    </section>
  )
}

/** "On an H&E slide": the look of the structure; first section in H&E mode (it explains the virtual slide). */
function StainLook({ sid, look, title }: { sid: string; look: string; title: string }) {
  const he = heColor(sid)
  return (
    <section className="insp-section">
      <h3>{title}</h3>
      <div className="fact">
        <span className="pill" style={{ marginRight: 6 }}>
          <span className="sw" style={{ background: he }} />
          {he}
        </span>
        {look}
      </div>
    </section>
  )
}

export function Inspector() {
  const sid = useOV((s) => s.selected)
  const lang = useOV((s) => s.lang)
  const mode = useOV((s) => s.mode)
  const info = useOV((s) => s.info)
  const panel = useOV((s) => s.panel)
  if (!sid || panel) return null
  const S = t(lang)
  const reg = structures.get(sid)
  const c = content.get(sid)
  const zoom = info?.zoomTo[sid]
  const hasCell = hasCellModel(sid)
  const names = reg
    ? (
        [
          ['la', reg.la],
          ['en', reg.en],
          ['uz', reg.uz],
        ] as const
      ).filter(([l, v]) => v && l !== lang)
    : []

  return (
    <aside className="inspector glass dense">
      <div className="insp-head">
        <div className="insp-title">
          <h2>{nameOf(sid, lang)}</h2>
          <div className="alt">
            {names.map(([l, v], i) => (
              <span key={l}>
                {i > 0 && ' · '}
                {l === 'la' ? <i>{v}</i> : v}
              </span>
            ))}
          </div>
        </div>
        <button className="icon-button" title={S.close} onClick={() => useOV.getState().select(null)}>
          <X size={17} />
        </button>
      </div>
      <div className="insp-scroll">
        <div className="insp-meta">
          {reg && (
            <span className="pill">
              L{reg.level} · {S.level[reg.level]}
            </span>
          )}
          <span className="pill" title={c?.stain.look_uz}>
            <span className="sw" style={{ background: colorFor(sid, 'he') }} />
            H&E
          </span>
          {mode !== 'he' && (
            <span className="pill">
              <span className="sw" style={{ background: colorFor(sid, mode) }} />
              {mode === 'real' ? S.modeReal : mode === 'atlas' ? S.modeAtlas : S.modeSchema}
            </span>
          )}
        </div>
        {zoom && (
          <button className="primary-action" onClick={() => getEngine()?.zoomInto(zoom)}>
            {S.enter} <ArrowRight size={15} />
          </button>
        )}
        {hasCell && (
          <button className="cell-action-btn" onClick={() => useOV.getState().openCell(sid)}>
            <Microscope size={16} /> {S.viewCell}
          </button>
        )}

        {c ? (
          <>
            {mode === 'he' && <StainLook sid={sid} look={c.stain.look_uz} title={S.stain} />}
            {mode === 'he' && <MicroGallery sid={sid} lang={lang} />}
            {c.tissue && (
              <section className="insp-section">
                <h3>{S.tissue}</h3>
                <div className="fact">{l10n(c.tissue, lang)}</div>
              </section>
            )}
            <Facts title={S.histology} facts={c.histology} lang={lang} />
            {mode !== 'he' && <MicroGallery sid={sid} lang={lang} />}
            <Facts title={S.function} facts={c.function} lang={lang} />
            {!!c.numbers?.length && (
              <section className="insp-section">
                <h3>{S.numbers}</h3>
                <table className="num-table">
                  <tbody>
                    {c.numbers.map((n, i) => (
                      <tr key={i}>
                        <td>
                          {l10n(n.label, lang)}
                          <div className="row" style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                            <SrcChips src={n.src} />
                          </div>
                        </td>
                        <td>
                          {n.value}
                          {n.unit ? ` ${n.unit}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <Facts title={S.clinical} facts={c.clinical} lang={lang} />
            <Facts title={S.development} facts={c.development} lang={lang} />
            {mode !== 'he' && <StainLook sid={sid} look={c.stain.look_uz} title={S.stain} />}
            {!!c.diff?.length && (
              <section className="insp-section">
                <h3>{S.diff}</h3>
                {c.diff.map((d, i) => (
                  <div key={i} className="diff-card">
                    <b>{l10n(d.topic, lang)}</b>
                    <div>
                      To'xtayev (s.{d.toxtayev.page}): {d.toxtayev.text}
                    </div>
                    <div>
                      {S.intl}: {d.international.text} <SrcChips src={d.international.src} />
                    </div>
                    <div className="note">{d.note_uz}</div>
                  </div>
                ))}
              </section>
            )}
          </>
        ) : (
          <section className="insp-section">
            <div className="empty-note">{S.noContent}</div>
            {!!reg?.tox?.length && (
              <div className="row" style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                <SrcChips src={reg.tox.map((page) => ({ book: 'toxtayev' as const, page }))} />
              </div>
            )}
          </section>
        )}
        {!c && <MicroGallery sid={sid} lang={lang} />}
      </div>
    </aside>
  )
}
