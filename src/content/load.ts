// Content loader: registry + content/eye/*.json (CX-1) + content/quiz.json + content/micrographs.json (AG-0).
// Files that do not exist yet simply contribute nothing, so the app runs before CX-1 / AG-0 land.

import type { L10n, Lang, Micrograph, QuizItem, SceneId, StructureContent } from '@/contract'
import registryJson from '../../content/registry.json'

export interface RegistryEntry {
  id: string
  parent: string | null
  level: 0 | 1 | 2 | 3
  scene: SceneId
  uz: string
  la?: string
  en?: string
  /** To'xtayev pages where the structure is described. */
  tox?: number[]
}

export interface SceneMeta {
  owner: string
  uz: string
  scale: string
}

const registry = registryJson as unknown as { scenes: Record<SceneId, SceneMeta>; structures: RegistryEntry[] }

export const sceneMeta: Record<SceneId, SceneMeta> = registry.scenes
export const sceneOrder = Object.keys(registry.scenes) as SceneId[]
export const structures = new Map<string, RegistryEntry>(registry.structures.map((s) => [s.id, s]))

const eyeFiles = import.meta.glob<StructureContent[]>('../../content/eye/*.json', { eager: true, import: 'default' })
const quizFiles = import.meta.glob<QuizItem[]>('../../content/quiz.json', { eager: true, import: 'default' })
const microFiles = import.meta.glob<Micrograph[]>('../../content/micrographs.json', { eager: true, import: 'default' })

export const content = new Map<string, StructureContent>()
for (const list of Object.values(eyeFiles)) for (const c of list ?? []) content.set(c.id, c)

export const quiz: QuizItem[] = Object.values(quizFiles).flat()
export const micrographs: Micrograph[] = Object.values(microFiles).flat()

/** Structure name in the requested language; falls back to Uzbek. */
export function nameOf(sid: string, lang: Lang): string {
  const s = structures.get(sid)
  if (!s) return sid
  return (lang === 'la' ? s.la : lang === 'en' ? s.en : s.uz) || s.uz
}

export function l10n(t: L10n | undefined, lang: Lang): string {
  if (!t) return ''
  return t[lang] || t.uz
}

/** Registry ancestry, root first: bulbus › tunica-fibrosa › cornea › cornea-epi. */
export function ancestry(sid: string): RegistryEntry[] {
  const out: RegistryEntry[] = []
  for (let s = structures.get(sid); s; s = s.parent ? structures.get(s.parent) : undefined) out.unshift(s)
  return out
}
