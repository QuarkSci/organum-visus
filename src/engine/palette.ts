// Colors for material(sid) in the three view modes.
//
// H&E: content/eye/*.json → stain.he wins (CX-1) when it is a deliberate color. Otherwise the structure gets the
// color of its stain class below. The class colors were sampled from the Yushkantseva atlas plates (pp. 59–62,
// figs 125–132; the scans stay in ../organum-visus-sources and are never copied). CL-1 re-measured them with a
// median-cut over fig. 129 (posterior wall) and figs 127–128: sclera #fa7866/#fc8071, choroid pigment
// #7f291e/#4c0e0b with erythrocytes #f5be7a, ONL #6f3886/#592275, INL #884d92, plexiform pink #f4999d,
// inner retina #f7b3b7, lens #f29695, ciliary muscle #eb908e. These are visual defaults only, not content.
//
// CX-1 copied the CL-0 class colors verbatim into stain.he. Those legacy values (LEGACY_HE) mean "use the class
// default", so recalibrating here reaches every structure without touching content/**. Any other hex in
// stain.he is a deliberate choice and still wins.

import type { ViewMode } from '@/contract'
import { content, structures } from '@/content/load'

export type StainClass =
  | 'collagen' // dense regular/irregular CT: sclera, corneal stroma — strongly eosinophilic
  | 'membrane' // glassy homogeneous membranes: Bowman, Descemet, Bruch, capsule, limiting membranes
  | 'cells' // nucleated epithelia / cell layers: hematoxylin-dominated
  | 'nuclei' // isolated nuclei / cell bodies seen as dark dots (keratocytes, ganglion cells)
  | 'neuropil' // plexiform layers, photoreceptor segments, nerve fibre layer: pale pink fibrillar
  | 'nerve' // optic nerve, disc: lilac
  | 'pigment' // melanin: RPE, iris pigment epithelium, choroid
  | 'blood' // capillaries / vessels with erythrocytes
  | 'muscle' // smooth/skeletal muscle: deeper eosin
  | 'loose' // loose CT, stroma of iris, eyelid
  | 'lens' // lens fibres: homogeneous eosinophilic
  | 'fluid' // chambers, vitreous: nearly empty on a slide

const CLASS_OF: Record<string, StainClass> = {
  bulbus: 'collagen',
  'tunica-fibrosa': 'collagen',
  sclera: 'collagen',
  cornea: 'collagen',
  'cornea-epi': 'cells',
  'cornea-epi-basal': 'cells',
  'cornea-epi-wing': 'cells',
  'cornea-epi-squam': 'cells',
  bowman: 'membrane',
  'cornea-stroma': 'collagen',
  keratocyte: 'nuclei',
  descemet: 'membrane',
  'cornea-endo': 'cells',
  limbus: 'collagen',
  'trabecular-meshwork': 'loose',
  schlemm: 'blood',
  'tunica-vasculosa': 'pigment',
  iris: 'loose',
  pupilla: 'fluid',
  'iris-ant-epi': 'cells',
  'iris-ext-limit': 'loose',
  'iris-vasc': 'loose',
  'iris-int-limit': 'loose',
  'iris-pig-epi': 'pigment',
  'm-sphincter-pupillae': 'muscle',
  'm-dilatator-pupillae': 'muscle',
  'melanocyte-iris': 'pigment',
  'corpus-ciliare': 'muscle',
  'm-ciliaris': 'muscle',
  'processus-ciliares': 'loose',
  'ciliary-epi': 'cells',
  zonula: 'membrane',
  choroidea: 'pigment',
  suprachoroid: 'pigment',
  'lamina-vasculosa': 'pigment',
  choriocapillaris: 'blood',
  bruch: 'membrane',
  retina: 'cells',
  'pars-optica': 'cells',
  'pars-caeca': 'pigment',
  'ora-serrata': 'cells',
  'r01-rpe': 'pigment',
  'r02-photoreceptor-layer': 'neuropil',
  'r03-olm': 'membrane',
  'r04-onl': 'cells',
  'r05-opl': 'neuropil',
  'r06-inl': 'cells',
  'r07-ipl': 'neuropil',
  'r08-gcl': 'nuclei',
  'r09-nfl': 'neuropil',
  'r10-ilm': 'membrane',
  rod: 'neuropil',
  cone: 'neuropil',
  bipolar: 'nuclei',
  horizontal: 'nuclei',
  amacrine: 'nuclei',
  ganglion: 'nuclei',
  muller: 'neuropil',
  'rpe-cell': 'pigment',
  'retinal-vessels': 'blood',
  macula: 'cells',
  fovea: 'cells',
  'discus-n-optici': 'nerve',
  'lamina-cribrosa': 'collagen',
  'n-opticus': 'nerve',
  'rod-outer-segment': 'neuropil',
  'cone-outer-segment': 'neuropil',
  'connecting-cilium': 'membrane',
  'inner-segment': 'neuropil',
  'photoreceptor-perikaryon': 'nuclei',
  'photoreceptor-synapse': 'neuropil',
  lens: 'lens',
  'lens-capsule': 'membrane',
  'lens-epi': 'cells',
  'lens-bow': 'cells',
  'lens-fibers': 'lens',
  'lens-nucleus': 'lens',
  vitreous: 'fluid',
  'canalis-hyaloideus': 'fluid',
  'camera-anterior': 'fluid',
  'camera-posterior': 'fluid',
  adnexa: 'loose',
  palpebra: 'loose',
  'palpebra-skin': 'cells',
  'm-orbicularis': 'muscle',
  'm-levator': 'muscle',
  tarsus: 'collagen',
  meibomian: 'cells',
  zeis: 'cells',
  moll: 'cells',
  cilia: 'pigment',
  conjunctiva: 'cells',
  'glandula-lacrimalis': 'cells',
  'lacrimal-ducts': 'cells',
  development: 'cells',
}

const HE: Record<StainClass, string> = {
  collagen: '#ec7c7d', // corneal stroma (sclera is a little more orange: HE_OVERRIDE)
  membrane: '#ef9fa6',
  cells: '#84488f', // INL #884d92
  nuclei: '#5a2476', // ONL nuclei #592275
  neuropil: '#f2a0a6', // plexiform layers #f4999d
  nerve: '#a98ac6',
  pigment: '#6b1f17', // choroid melanin #7f291e … #4c0e0b
  blood: '#f5bb7c', // erythrocytes #f5be7a
  muscle: '#e2828a', // ciliary muscle #eb908e
  loose: '#f2b3b5', // inner retina / loose CT #f7b3b7
  lens: '#f09a9a', // lens #f29695
  fluid: '#f7ebe8',
}

/** Per-structure H&E defaults where one class color is not enough (atlas fig. 129). */
const HE_OVERRIDE: Record<string, string> = {
  sclera: '#f87b6d',
  'tunica-fibrosa': '#f87b6d',
  'r04-onl': '#6f3886',
}

/** The CL-0 class colors that CX-1 copied into stain.he: treated as "no deliberate color". */
const LEGACY_HE = new Set(['#ec7c7d', '#ef9fa6', '#8e508d', '#4a1a62', '#eba0aa', '#a98ac6', '#5a2a14', '#f2c870', '#d9707f', '#f2b3b5', '#f09a9a', '#f7ebe8'])

/** H&E color of a structure (also used by the virtual slide). */
export function heColor(sid: string): string {
  const own = content.get(sid)?.stain?.he?.toLowerCase()
  if (own && !LEGACY_HE.has(own)) return own
  const cls = CLASS_OF[sid]
  return HE_OVERRIDE[sid] ?? (cls ? HE[cls] : NEUTRAL)
}

/** Approximate fresh-tissue look (gross / unstained). */
const REAL: Record<StainClass, string> = {
  collagen: '#efe9df',
  membrane: '#ece2da',
  cells: '#d9b3a6',
  nuclei: '#9c6b74',
  neuropil: '#e8cfc8',
  nerve: '#efe3cf',
  pigment: '#3b2418',
  blood: '#b0323c',
  muscle: '#c0605a',
  loose: '#d9b19f',
  lens: '#f3e3be',
  fluid: '#cfe2ec',
}

const REAL_OVERRIDE: Record<string, string> = {
  cornea: '#d6e7ef',
  'cornea-stroma': '#e4eef2',
  'cornea-epi': '#e9dcd6',
  iris: '#6b4a30',
  'iris-vasc': '#7a5638',
  choroidea: '#4a2a1c',
  retina: '#e6b8a8',
}

/** Schema: clear categorical colors (Okabe–Ito based, color-blind safe), assigned by registry order inside a scene. */
const SCHEMA = ['#56b4e9', '#e69f00', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#8fd3c8', '#b39ddb', '#ffb38a', '#9ccc65', '#90a4ae']

const NEUTRAL = '#e7b3c0'

export function stainClass(sid: string): StainClass | undefined {
  return CLASS_OF[sid]
}

const schemaIndex = new Map<string, number>()
{
  const perScene = new Map<string, number>()
  for (const s of structures.values()) {
    const n = perScene.get(s.scene) ?? 0
    schemaIndex.set(s.id, n)
    perScene.set(s.scene, n + 1)
  }
}

export function colorFor(sid: string, mode: ViewMode): string {
  const cls = CLASS_OF[sid]
  if (mode === 'he') return heColor(sid)
  if (mode === 'schema') return SCHEMA[(schemaIndex.get(sid) ?? hash(sid)) % SCHEMA.length]
  // TODO(AG-8): 'atlas' gets its own illustrated-atlas palette; until then it falls back to the 'real' colours.
  return REAL_OVERRIDE[sid] ?? (cls ? REAL[cls] : '#cfc6c0')
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}
