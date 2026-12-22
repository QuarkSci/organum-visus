// Shared contract for all three agents (Claude Code, Codex, Antigravity).
// DO NOT change this file without the supervisor (Claude Code) + user approval:
// every scene module and the content pipeline depend on it.

import type * as THREE from 'three'

export type Lang = 'uz' | 'la' | 'en'
export type L10n = { uz: string; en?: string; la?: string }

/* ------------------------------------------------------------------ */
/* Content (content/eye/*.json)                                        */
/* ------------------------------------------------------------------ */

export type BookId = 'toxtayev' | 'ross' | 'junqueira' | 'yushkantseva'

export interface SourceRef {
  book: BookId
  /** Page number: for 'toxtayev' (382–416, verified against ../organum-visus-sources/toxtayev/toxtayev_eye.txt)
   *  and 'yushkantseva' (atlas, 59–62). NEVER for ross/junqueira — never invent pages. */
  page?: number
  /** For ross / junqueira: e.g. 'Ross 8e, Ch 24 Eye' / 'Junqueira 16e, Ch 23'. */
  chapter?: string
  fig?: string
  /** REQUIRED for 'toxtayev': 4–12 consecutive words copied verbatim from that page of
   *  ../organum-visus-sources/toxtayev/toxtayev_eye.txt. scripts/validate-content.mjs checks it exists on that page
   *  (this is how we prove every exam fact is really in the textbook). */
  quote?: string
}

/** One atomic fact. Every fact must have at least one source. */
export interface Fact {
  uz: string
  en?: string
  src: SourceRef[]
  /** 'exam' = in To'xtayev, may be asked on the exam. 'extra' = only in international books (shown as "qo'shimcha"). */
  tier: 'exam' | 'extra'
}

export interface Num {
  label: L10n
  value: string // keep as text: '0,8–0,9', '130 mln'
  unit?: string
  src: SourceRef[]
}

/** Where To'xtayev and Ross/Junqueira disagree (typo, old term, outdated number). Shown neutrally. */
export interface Discrepancy {
  topic: L10n
  toxtayev: { text: string; page: number }
  international: { text: string; src: SourceRef[] }
  /** Short neutral note: what to answer on the exam vs. modern data. */
  note_uz: string
  kind: 'typo' | 'terminology' | 'number' | 'outdated' | 'emphasis'
}

export interface StructureContent {
  id: string // must exist in content/registry.json
  tissue?: L10n // to'qima turi, e.g. "ko'p qavatli yassi muguzlanmaydigan epiteliy"
  histology: Fact[] // tuzilishi (hujayralar, tolalar, qatlamlar)
  function: Fact[]
  numbers?: Num[]
  clinical?: Fact[] // glaukoma, katarakta, to'r parda ko'chishi, ...
  development?: Fact[]
  /** How this structure looks on an H&E slide: drives the 3D "Preparat (H&E)" mode. */
  stain: {
    he: string // hex, e.g. '#e9a7c4' (eosinophilic pink), '#4b3a8c' (hematoxylin nuclei)
    look_uz: string // "eozinofil, gomogen, hujayrasiz chiziq"
  }
  diff?: Discrepancy[]
}

export interface QuizItem {
  id: string
  sid: string // structure id the question is about (3D highlights it)
  type: 'identify-3d' | 'mcq' | 'order-layers' | 'he-slide'
  q: L10n
  options?: L10n[]
  answer: number | number[] | string
  explain: L10n
  src: SourceRef[]
}

/* ------------------------------------------------------------------ */
/* Real sections from the internet (content/micrographs.json, AG-0)   */
/* ------------------------------------------------------------------ */

export interface Micrograph {
  id: string // unique slug
  /** 'embed' = open licence, file in public/micro/, shown in the app.
   *  'link'  = copyrighted / unclear / ND licence → only a link card ("Manbada ochish ↗"). */
  kind: 'embed' | 'link'
  sids: string[] // registry ids visible on this section (first = main)
  file?: string // 'embed' only: 'micro/<file>.jpg' (relative to public/)
  url: string // original page (file page / article / slide viewer)
  site: string // 'Wikimedia Commons', 'PMC', 'Duke Histology', ...
  title: string
  caption_uz: string // what the student should see on it (structures, layers)
  stain: 'HE' | 'PAS' | 'Masson' | 'silver' | 'toluidine' | 'EM' | 'other'
  magnification?: string // 'x40', 'x400', 'EM x10 000'
  species: 'human' | 'monkey' | 'rodent' | 'other'
  wsi?: boolean // virtual slide (zoomable whole-slide image)
  author?: string // required for 'embed'
  license?: string // required for 'embed': 'CC BY-SA 4.0', 'Public domain', ...
  license_url?: string
  doi?: string // for journal figures
}

/* ------------------------------------------------------------------ */
/* 3D scene modules (src/scenes/<SceneId>/index.ts)                     */
/* ------------------------------------------------------------------ */

export type SceneId = 'S0-bulbus' | 'S1-cornea' | 'S1-uvea' | 'S1-lens' | 'S2-retina' | 'S2-fovea' | 'S3-photoreceptor' | 'S1-adnexa' | 'S0-development' | 'S1-wall'

/** 'atlas' = "Rangli": illustrated-atlas colours with the lighting of 'real'. Scenes treat it like 'real' (same geometry). */
export type ViewMode = 'real' | 'atlas' | 'he' | 'schema'

/** Provided by the engine (Claude Code, CL-0). Modules never create their own renderer/camera. */
export interface SceneCtx {
  THREE: typeof THREE
  root: THREE.Group // add your objects here
  camera: THREE.PerspectiveCamera
  /** Shared material factory: same sid → consistent colors across modules and modes. */
  material(sid: string, opts?: { transparent?: boolean; opacity?: number }): THREE.Material
  /** Current mode; subscribe to react to 'atlas' / 'he' / 'schema' switches. */
  mode(): ViewMode
  onMode(cb: (m: ViewMode) => void): () => void
  /** Clip plane controlled by the engine (cut / H&E section). Pass to custom materials if you make any. */
  clipPlanes: THREE.Plane[]
  lang(): Lang
  /** v2 cell level ("Hujayralar" toggle). Objects with userData.cellLayer = true are shown/hidden by the engine;
   *  subscribe only if the scene must swap extra detail (e.g. hide a flat stand-in layer while cells are shown). */
  cells(): boolean
  onCells(cb: (on: boolean) => void): () => void
}

/* ------------------------------------------------------------------ */
/* v2: single-cell models (src/cells/<sid>.ts, default export)         */
/* ------------------------------------------------------------------ */

/** One labelled part of a cell model (nucleus, mitochondria, outer segment …). Not a registry id. */
export interface CellPart {
  id: string // unique within the model, e.g. 'nucleus'
  name: L10n
  /** One short sentence for the label card. Facts with sources stay in content/eye/*.json. */
  note?: L10n
}

/** Provided by the cell viewer (AG-5). Same material rules as scenes: clearcoat 0, no own renderer/camera. */
export interface CellCtx {
  THREE: typeof THREE
  root: THREE.Group
  material(sid: string, opts?: { transparent?: boolean; opacity?: number }): THREE.Material
  lang(): Lang
}

/** A single cell, shown enlarged in the cell viewer when the user picks that cell type in a scene
 *  (like an atlas inset: "Tayoqcha hujayra" → outer segment, connecting cilium, inner segment, nucleus, synapse).
 *  Model is centred at the origin, ~100 units on its long axis; every mesh has userData.part = CellPart.id.
 *  Shape follows the textbook (To'xtayev / Ross) and real proportions; organelles only where they define the cell. */
export interface CellModel {
  sid: string // registry id of the cell type (level 2–3), e.g. 'keratocyte', 'rod', 'ciliary-npe'
  title: L10n
  size: string // real size for the caption, e.g. '≈ 40 × 1,5 mkm'
  parts: CellPart[]
  build(ctx: CellCtx): void | (() => void)
}

export interface SceneAnimation {
  id: string
  title: L10n
  /** Step captions shown under the canvas while playing; sid highlights that structure. */
  steps: { t: number; caption: L10n; sid?: string }[]
  duration: number // seconds
  play(): void
  stop(): void
}

export interface SceneModule {
  id: SceneId
  title: L10n
  /** Shown as scale bar text, e.g. '1 birlik = 1 mkm'. Must match content/registry.json scenes[].scale. */
  scale: string
  /** Build geometry. EVERY pickable mesh: mesh.userData.sid = '<registry id>'. Instanced meshes: userData.sid on the InstancedMesh. */
  build(ctx: SceneCtx): void | Promise<void>
  /** Default camera framing in this module's units. */
  frame: { position: [number, number, number]; target: [number, number, number] }
  /** Child structures that open another scene when double-clicked (zoom-in navigation): sid → scene. */
  zoomTo?: Partial<Record<string, SceneId>>
  /** Optional 'explode' offsets for layered blocks (engine animates). sid → offset vector. */
  explode?: Record<string, [number, number, number]>
  /** v2 layer brackets (atlas style "1 … 10" beside the section, drawn by the engine, AG-5). Ordered outer → inner;
   *  a and b are the two ends of the bracket in scene units (usually along the front cut face). */
  layers?: { sid: string; a: [number, number, number]; b: [number, number, number] }[]
  update?(dt: number, t: number): void
  animations?: SceneAnimation[]
  dispose?(): void
}
