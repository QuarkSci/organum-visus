// Quiz sessions (CL-2): content/quiz.json items (mcq, he-slide, order-layers) + identify-3d questions
// generated at runtime from the structures that are pickable in the current scene (no content edits needed).

import type { L10n, QuizItem, SourceRef } from '@/contract'
import { content, quiz, structures } from './load'

export type QuizKind = QuizItem['type']

export interface Question {
  id: string
  sid: string
  type: QuizKind
  q: L10n
  options: L10n[]
  /** mcq / he-slide / identify-3d: index of the right option. order-layers: option indices in the right order. */
  answer: number | number[]
  explain: L10n
  src: SourceRef[]
}

export type Scope = 'scene' | 'all'

const shuffle = <T>(a: T[], rnd = Math.random): T[] => {
  const out = a.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const fromItem = (it: QuizItem): Question | null => {
  if (!it.options?.length || typeof it.answer === 'string') return null
  return { id: it.id, sid: it.sid, type: it.type, q: it.q, options: it.options, answer: it.answer, explain: it.explain, src: it.src }
}

/** Stored items whose structure belongs to the scene (registry scene or pickable there). */
export function storedPool(scope: Scope, scene: string | null, sceneSids: string[]): Question[] {
  const inScene = new Set(sceneSids)
  return quiz
    .filter((it) => scope === 'all' || structures.get(it.sid)?.scene === scene || inScene.has(it.sid))
    .map(fromItem)
    .filter((q): q is Question => !!q)
}

const nameL10n = (sid: string): L10n => {
  const s = structures.get(sid)!
  return { uz: s.uz, la: s.la, en: s.en }
}

/** Structures that can be asked about in 3D: pickable, in the registry, with content (for the explanation). */
export function identifiable(sceneSids: string[]): string[] {
  const seen = new Set<string>()
  return sceneSids.filter((sid) => {
    const s = structures.get(sid)
    if (!s || !content.has(sid) || seen.has(s.uz)) return false
    seen.add(s.uz)
    return true
  })
}

/** "Which structure is highlighted?" — the right name + 3 other names from the same scene. */
export function identifyQuestion(sid: string, pool: string[], rnd = Math.random): Question {
  const others = shuffle(
    pool.filter((x) => x !== sid && structures.get(x)!.uz !== structures.get(sid)!.uz),
    rnd,
  ).slice(0, 3)
  const opts = shuffle([sid, ...others], rnd)
  const c = content.get(sid)
  const fact = c?.histology?.find((f) => f.tier === 'exam') ?? c?.histology?.[0] ?? c?.function?.[0]
  return {
    id: `id3d-${sid}`,
    sid,
    type: 'identify-3d',
    q: { uz: 'Sahnada yoritilgan tuzilma qaysi?', en: 'Which structure is highlighted in the scene?' },
    options: opts.map(nameL10n),
    answer: opts.indexOf(sid),
    explain: fact ? { uz: fact.uz, en: fact.en } : (c?.tissue ?? { uz: structures.get(sid)!.uz }),
    src: fact?.src ?? [],
  }
}

/**
 * A session of up to `n` questions. Scene scope: about a third are identify-3d (if the scene has ≥ 4 named
 * structures), the rest from quiz.json for this scene. "All": quiz.json only, mixed across topics.
 */
export function buildSession(scope: Scope, scene: string | null, sceneSids: string[], n = 10): Question[] {
  const stored = shuffle(storedPool(scope, scene, sceneSids))
  const ids = identifiable(sceneSids)
  // A third of the session, more when the scene has few stored questions (S2-fovea: 4, S0-development: 1).
  const nId = scope === 'scene' && ids.length >= 4 ? Math.min(ids.length, n, Math.max(Math.ceil(n / 3), n - stored.length)) : 0
  const idQs = shuffle(ids)
    .slice(0, nId)
    .map((sid) => identifyQuestion(sid, ids))
  const picked = [...idQs, ...stored.slice(0, n - idQs.length)]
  // Spread identify-3d questions through the session instead of front-loading them.
  return shuffle(picked)
}

export const isCorrect = (q: Question, given: number | number[]): boolean =>
  Array.isArray(q.answer) ? Array.isArray(given) && given.length === q.answer.length && given.every((v, i) => v === (q.answer as number[])[i]) : given === q.answer
