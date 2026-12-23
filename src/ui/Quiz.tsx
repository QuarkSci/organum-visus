import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Check, GraduationCap, RotateCcw, X } from 'lucide-react'
import type { ClipAxis } from '@/store/useOV'
import type { ViewMode } from '@/contract'
import { l10n } from '@/content/load'
import { buildSession, identifiable, isCorrect, storedPool, type Question, type Scope } from '@/content/quiz'
import { useOV } from '@/store/useOV'
import { srcLabel } from './srcLabel'
import { t } from './strings'

type Given = number | number[]

/** Quiz in the right-hand panel (replaces the inspector while open). */
export function Quiz() {
  const open = useOV((s) => s.panel === 'quiz')
  return open ? <QuizPanel /> : null
}

function QuizPanel() {
  const lang = useOV((s) => s.lang)
  const info = useOV((s) => s.info)
  const S = t(lang)
  const [stage, setStage] = useState<'start' | 'run' | 'done'>('start')
  const [scope, setScope] = useState<Scope>('scene')
  const [qs, setQs] = useState<Question[]>([])
  const [i, setI] = useState(0)
  const [given, setGiven] = useState<(Given | null)[]>([])
  const [order, setOrder] = useState<number[]>([])

  // View state to restore when the quiz closes (he-slide questions switch to H&E + cut).
  const saved = useRef<{ mode: ViewMode; clip: { on: boolean; axis: ClipAxis; pos: number; flip: boolean } } | null>(null)
  useEffect(() => {
    const st = useOV.getState()
    saved.current = { mode: st.mode, clip: st.clip }
    st.select(null)
    return () => {
      const s = useOV.getState()
      if (saved.current) {
        s.setMode(saved.current.mode)
        s.setClip(saved.current.clip)
      }
      s.setHideNames(false)
      s.select(null)
    }
  }, [])

  const sceneSids = useMemo(() => info?.sids ?? [], [info])
  const counts = useMemo(
    () => ({ scene: storedPool('scene', info?.key ?? null, sceneSids).length + identifiable(sceneSids).length, all: storedPool('all', null, []).length }),
    [info, sceneSids],
  )

  // A scene change during a scene-scoped session invalidates the 3D questions: back to the start screen.
  const sceneKey = info?.key
  const startedIn = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (stage === 'run' && scope === 'scene' && startedIn.current && sceneKey && sceneKey !== startedIn.current) setStage('start')
  }, [sceneKey, stage, scope])

  const q = stage === 'run' ? qs[i] : undefined
  const answered = q ? given[i] != null : false

  // Per-question scene setup.
  useEffect(() => {
    if (!q) return
    const st = useOV.getState()
    const inScene = st.info?.sids.includes(q.sid) ?? false
    if (answered) {
      st.setHideNames(false)
      st.select(inScene ? q.sid : null)
      return
    }
    st.setHideNames(true)
    if (q.type === 'he-slide' && inScene) {
      st.setMode('he')
      st.setClip({ on: true })
    } else if (saved.current) {
      // Other question types use the view the student had before the quiz.
      st.setMode(saved.current.mode)
      st.setClip(saved.current.clip)
    }
    if (q.type === 'order-layers') setOrder(q.options.map((_, k) => k))
    if (q.type !== 'identify-3d') {
      st.select(null)
      return
    }
    st.select(q.sid)
    // Keep the asked structure highlighted even if the student clicks elsewhere in the scene.
    return useOV.subscribe((s) => {
      if (s.selected !== q.sid) s.select(q.sid)
    })
  }, [q, answered])

  const start = (sc: Scope) => {
    const session = buildSession(sc, info?.key ?? null, sceneSids)
    if (!session.length) return
    startedIn.current = info?.key
    setScope(sc)
    setQs(session)
    setGiven(session.map(() => null))
    setI(0)
    setStage('run')
  }
  const answer = (g: Given) => setGiven((a) => a.map((v, k) => (k === i ? g : v)))
  const next = () => (i + 1 < qs.length ? setI(i + 1) : setStage('done'))
  const close = () => useOV.getState().setPanel(null)

  const score = given.filter((g, k) => g != null && isCorrect(qs[k], g)).length

  return (
    <aside className="inspector quiz-panel glass dense">
      <div className="insp-head">
        <div className="insp-title">
          <h2>
            <GraduationCap size={18} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} />
            {S.quiz}
          </h2>
          <div className="alt">{stage === 'run' ? `${i + 1} / ${qs.length} · ${S.quizKind[q!.type]}` : info ? l10n(info.title, lang) : ''}</div>
        </div>
        <button className="icon-button" title={S.close} onClick={close}>
          <X size={17} />
        </button>
      </div>
      <div className="study-switch">
        <div className="seg wide" role="tablist" aria-label={S.tabLearn}>
          <button role="tab" aria-selected="true" className="active" onClick={() => useOV.getState().setPanel('quiz')}>
            {S.quiz}
          </button>
          <button role="tab" aria-selected="false" onClick={() => useOV.getState().setPanel('diff')}>
            {S.diff}
          </button>
        </div>
      </div>
      <div className="insp-scroll">
        {stage === 'start' && (
          <div className="quiz-start">
            <p className="empty-note">{S.quizIntro}</p>
            <button className="quiz-choice" disabled={!counts.scene} onClick={() => start('scene')}>
              <b>{S.quizScene}</b>
              <span>
                {info ? l10n(info.title, lang) : ''} · {counts.scene} {S.quizQuestions}
              </span>
            </button>
            <button className="quiz-choice" onClick={() => start('all')}>
              <b>{S.quizAll}</b>
              <span>
                {counts.all} {S.quizQuestions}
              </span>
            </button>
          </div>
        )}

        {q && (
          <div className="quiz-q">
            <div className="quiz-progress">
              {qs.map((qq, k) => (
                <span key={k} className={k === i ? 'now' : given[k] == null ? '' : isCorrect(qq, given[k]!) ? 'ok' : 'bad'} />
              ))}
            </div>
            <p className="quiz-text">{l10n(q.q, lang)}</p>
            {q.type === 'he-slide' && !answered && <p className="quiz-hint">{S.quizHeHint}</p>}
            {q.type === 'identify-3d' && !answered && <p className="quiz-hint">{S.quiz3dHint}</p>}

            {q.type === 'order-layers' ? (
              <OrderList q={q} order={answered ? (given[i] as number[]) : order} setOrder={setOrder} done={answered} lang={lang} />
            ) : (
              <div className="quiz-options">
                {q.options.map((o, k) => {
                  const cls = !answered ? '' : k === q.answer ? 'ok' : k === given[i] ? 'bad' : 'dim'
                  return (
                    <button key={k} className={`quiz-opt ${cls}`} disabled={answered} onClick={() => answer(k)}>
                      <span className="quiz-letter">{'ABCDEF'[k]}</span>
                      {l10n(o, lang)}
                      {answered && k === q.answer && <Check size={16} className="quiz-mark" />}
                      {answered && k === given[i] && k !== q.answer && <X size={16} className="quiz-mark" />}
                    </button>
                  )
                })}
              </div>
            )}

            {!answered && q.type === 'order-layers' && (
              <button className="primary-action" onClick={() => answer(order)}>
                {S.quizCheck}
              </button>
            )}

            {answered && (
              <>
                <div className={`quiz-verdict ${isCorrect(q, given[i]!) ? 'ok' : 'bad'}`}>
                  <b>{isCorrect(q, given[i]!) ? S.quizRight : S.quizWrong}</b>
                  <div>{l10n(q.explain, lang)}</div>
                  {!!q.src.length && (
                    <div className="row">
                      {q.src.map((s, k) => (
                        <span key={k} className="src-chip" title={s.quote ? `«${s.quote}»` : undefined}>
                          {srcLabel(s)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button className="primary-action" onClick={next}>
                  {i + 1 < qs.length ? S.next : S.quizFinish} <ArrowRight size={15} />
                </button>
              </>
            )}
          </div>
        )}

        {stage === 'done' && (
          <div className="quiz-done">
            <div className="quiz-score">
              <b>
                {score} / {qs.length}
              </b>
              <span>{Math.round((100 * score) / qs.length)}%</span>
            </div>
            {score < qs.length && <h3 className="quiz-sub">{S.quizMistakes}</h3>}
            {qs.map((qq, k) =>
              isCorrect(qq, given[k]!) ? null : (
                <div key={k} className="fact">
                  {l10n(qq.q, lang)}
                  <div className="quiz-correct">
                    {S.quizAnswer}: {Array.isArray(qq.answer) ? qq.answer.map((a) => l10n(qq.options[a], lang)).join(' → ') : l10n(qq.options[qq.answer], lang)}
                  </div>
                </div>
              ),
            )}
            <div className="quiz-actions">
              <button className="primary-action" onClick={() => start(scope)}>
                <RotateCcw size={15} /> {S.quizAgain}
              </button>
              <button className="strip-btn" onClick={() => setStage('start')}>
                {S.quizOther}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

/** order-layers: move items with ↑/↓ (works with touch and keyboard, no drag). */
function OrderList({ q, order, setOrder, done, lang }: { q: Question; order: number[]; setOrder: (o: number[]) => void; done: boolean; lang: 'uz' | 'la' | 'en' }) {
  const right = q.answer as number[]
  const move = (k: number, d: number) => {
    const o = order.slice()
    ;[o[k], o[k + d]] = [o[k + d], o[k]]
    setOrder(o)
  }
  return (
    <ol className="quiz-order">
      {order.map((opt, k) => (
        <li key={opt} className={done ? (right[k] === opt ? 'ok' : 'bad') : ''}>
          <span className="quiz-letter">{k + 1}</span>
          <span className="quiz-order-text">{l10n(q.options[opt], lang)}</span>
          {!done && (
            <>
              <button className="icon-button" disabled={k === 0} onClick={() => move(k, -1)} aria-label="up">
                <ArrowUp size={15} />
              </button>
              <button className="icon-button" disabled={k === order.length - 1} onClick={() => move(k, 1)} aria-label="down">
                <ArrowDown size={15} />
              </button>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}
