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
  episclera: 'loose',
  'sclera-propria': 'collagen',
  'scleral-fibroblast': 'nuclei',
  'lamina-fusca': 'pigment',
  cornea: 'collagen',
  'cornea-epi': 'cells',
  'cornea-epi-basal': 'cells',
  'cornea-epi-wing': 'cells',
  'cornea-epi-squam': 'cells',
  'limbal-stem': 'cells',
  bowman: 'membrane',
  'cornea-stroma': 'collagen',
  'stroma-lamella': 'collagen',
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
  'ciliary-supra': 'pigment',
  'm-ciliaris-merid': 'muscle',
  'm-ciliaris-radial': 'muscle',
  'm-ciliaris-circ': 'muscle',
  'ciliary-stroma': 'loose',
  'ciliary-basal': 'membrane',
  'ciliary-pig-epi': 'pigment',
  'ciliary-npe': 'cells',
  'process-capillary': 'blood',
  zonula: 'membrane',
  choroidea: 'pigment',
  suprachoroid: 'pigment',
  'lamina-vasculosa': 'pigment',
  'melanocyte-choroid': 'pigment',
  choriocapillaris: 'blood',
  'choriocap-endo': 'membrane',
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
  // Colour-only names of S0-development: its five tissues have to stay apart in every mode and in the legend.
  'dev-stalk': 'nerve',
  'dev-outer': 'pigment',
  'dev-inner': 'cells',
  'dev-lens': 'cells',
  'dev-fibres': 'lens',
  'dev-skin': 'cells',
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
  // Gland cytoplasm after the H&E panels of PMC13238145 (fig. 15: #b18dc5 … #bf9ed3; fig. 8), a little warmer:
  // pale, and foamy in the sebaceous glands; only the nuclei are dark.
  'glandula-lacrimalis': '#bf92c4',
  meibomian: '#ecc8d8',
  zeis: '#ecc8d8',
  'dev-lens': '#c25c94',
  'dev-skin': '#e3a3ad',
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
  'stroma-lamella': '#e4eef2',
  'cornea-epi': '#e9dcd6',
  iris: '#6b4a30',
  'iris-vasc': '#7a5638',
  choroidea: '#4a2a1c',
  suprachoroid: '#5f4030',
  'lamina-vasculosa': '#7d5442',
  'melanocyte-choroid': '#2a170e',
  'ciliary-supra': '#5f4030', // continues the suprachoroid
  'choriocap-endo': '#d58f86', // also the wall of choroidal vessels
  retina: '#e6b8a8',
  'dev-stalk': '#efe3cf',
  'dev-inner': '#dd8f86',
  'dev-lens': '#dcb455',
  'dev-fibres': '#efdca6',
  'dev-skin': '#a97f68',
}

/** 'real' on the light backdrop: the pale lens and photoreceptors washed out, so they are deeper there. Dark is unchanged. */
const REAL_LIGHT: Record<string, string> = {
  lens: '#ead19a',
  'lens-fibers': '#ead19a',
  'lens-nucleus': '#e2c280',
  'lens-capsule': '#dcc9b4',
  rod: '#dcb7aa',
  cone: '#d6a897',
  'rod-outer-segment': '#d8ad9f',
  'cone-outer-segment': '#cf9c8a',
  'connecting-cilium': '#b98a7c',
  'inner-segment': '#dcb09f',
  'photoreceptor-synapse': '#cb978c',
  muller: '#dcb8a8',
}

/**
 * Illustrated histology atlas palette ('atlas' / "Rangli" mode, AG-8).
 * Saturated, harmonious textbook hues grouped by tissue StainClass, with per-structure overrides
 * so every pair of adjacent layers (cornea 5, retina 10, eye wall, uvea, lens, adnexa) separates cleanly.
 */
const ATLAS: Record<StainClass, string> = {
  collagen: '#f0b3c0', // warm rose-pink dense collagenous CT
  membrane: '#a8d5f2', // crisp pale sky-blue basement & limiting membranes
  cells: '#8e5cb8', // rich violet-purple cellular / epithelial bands
  nuclei: '#5c3196', // deep royal purple nuclei & somata
  neuropil: '#f3c4a4', // warm apricot-peach plexiform / synaptic neuropil
  nerve: '#b89ee0', // soft lilac neural bundles & optic nerve
  pigment: '#754326', // rich chestnut-brown melanin pigment
  blood: '#d93b44', // vivid crimson vessels & capillaries
  muscle: '#d65660', // warm terracotta-red smooth & skeletal muscle
  loose: '#ebb894', // warm sandy-peach loose CT / stroma
  lens: '#f4d67c', // golden-amber crystalline lens fibres
  fluid: '#90cbe8', // pastel sky-blue aqueous / vitreous fluid
}

const ATLAS_OVERRIDE: Record<string, string> = {
  // S0-bulbus / fibrous tunic
  sclera: '#f2c4ce',
  'tunica-fibrosa': '#f2c4ce',
  cornea: '#b4def4',
  // S1-wall: sclera 3 layers + choroid 4 layers + Bruch + RPE
  episclera: '#f7d8df',
  'sclera-propria': '#ebaab8',
  'scleral-fibroblast': '#5c3196',
  'lamina-fusca': '#9c6b4a',
  choroidea: '#7d4029',
  suprachoroid: '#8f5536',
  'lamina-vasculosa': '#c9906c', // pigmented tissue between the vessels (the vessels are drawn as blood)
  'melanocyte-choroid': '#59301a',
  choriocapillaris: '#e04850',
  'choriocap-endo': '#ee9aa4',
  bruch: '#9ccce8',
  // S1-cornea: 5 distinct layers + limbus
  'cornea-epi': '#9b6bc6',
  'cornea-epi-basal': '#7b4ca8',
  'cornea-epi-wing': '#a67bd0',
  'cornea-epi-squam': '#c9a9e6',
  bowman: '#a8d5f2',
  'cornea-stroma': '#f2b8c6',
  'stroma-lamella': '#e8a2b4',
  keratocyte: '#5c3196',
  descemet: '#7ec4e8',
  'cornea-endo': '#7c56b2',
  limbus: '#e59ea8',
  'trabecular-meshwork': '#e2b98a',
  schlemm: '#d64550',
  'limbal-stem': '#6d3ea3',
  // S1-uvea: iris 5 layers + ciliary body & muscle
  iris: '#c98a5b',
  'iris-ant-epi': '#a278cc',
  'iris-ext-limit': '#d9a06c',
  'iris-vasc': '#e09e82',
  'iris-int-limit': '#c2d6ea',
  'iris-pig-epi': '#5e321a',
  'm-sphincter-pupillae': '#d94e5a',
  'm-dilatator-pupillae': '#e37468',
  'melanocyte-iris': '#6e3c20',
  'corpus-ciliare': '#cc666a',
  'ciliary-supra': '#9e684c',
  'm-ciliaris': '#d4525c',
  'm-ciliaris-merid': '#c94450',
  'm-ciliaris-radial': '#de656d',
  'm-ciliaris-circ': '#eb8488',
  'ciliary-stroma': '#e8ae96',
  'ciliary-basal': '#9ccce8',
  'processus-ciliares': '#df8d7e',
  'process-capillary': '#dc3b44',
  'ciliary-epi': '#8e5cb8',
  'ciliary-pig-epi': '#6b3b20',
  'ciliary-npe': '#a67ed1',
  // S2-retina: 10 clearly separated layers + 7 distinct cell types + RPE + vessels
  'r01-rpe': '#6e3d22',
  'rpe-cell': '#7d4829',
  'r02-photoreceptor-layer': '#f2cf88',
  'r03-olm': '#b7ddf5',
  'r04-onl': '#6738a3',
  'r05-opl': '#f2b9a2',
  'r06-inl': '#8b52ba',
  'r07-ipl': '#f5cbb0',
  'r08-gcl': '#7b46b0',
  'r09-nfl': '#bba4e3',
  'r10-ilm': '#a6d4f0',
  rod: '#4a89c8',
  cone: '#e68a45',
  bipolar: '#4ca67a',
  horizontal: '#d97a38',
  amacrine: '#c9528b',
  ganglion: '#5d3099',
  muller: '#e0b84c',
  'retinal-vessels': '#d93842',
  // S2-fovea & S3-photoreceptor
  macula: '#f0c869',
  fovea: '#e6a84c',
  'discus-n-optici': '#d6c2f0',
  'lamina-cribrosa': '#e8a8b8',
  'n-opticus': '#bda4e3',
  'rod-outer-segment': '#4a89c8',
  'cone-outer-segment': '#e68a45',
  'connecting-cilium': '#9ccce8',
  'inner-segment': '#f0c48d',
  'photoreceptor-perikaryon': '#62349e',
  'photoreceptor-synapse': '#c996d9',
  // S1-lens & chambers
  lens: '#f5da84',
  'lens-capsule': '#a8d5f2',
  'lens-epi': '#9364bf',
  'lens-bow': '#7b48ad',
  'lens-fibers': '#f2cf72',
  'lens-nucleus': '#e3b44f',
  zonula: '#b5dcf2',
  vitreous: '#bce0f2',
  'canalis-hyaloideus': '#8fc5e8',
  'camera-anterior': '#a8d8f0',
  'camera-posterior': '#96ceeb',
  // S1-adnexa
  'palpebra-skin': '#e8b49e',
  'm-orbicularis': '#d6545e',
  'm-levator': '#e06e72',
  tarsus: '#e8a8b8',
  meibomian: '#f0cf7a',
  zeis: '#e6be6a',
  moll: '#a67bd0',
  cilia: '#593420',
  conjunctiva: '#e39aa8',
  'glandula-lacrimalis': '#9a6ec4',
  'lacrimal-ducts': '#b6d8f0',
  // S0-development
  'dev-inner': '#8e5cb8',
  'dev-lens': '#e6b93f',
  'dev-fibres': '#f4d67c',
  'dev-skin': '#e8a08a',
}

/** Schema: clear categorical colors (Okabe–Ito based, color-blind safe), assigned by registry order inside a scene. */
const SCHEMA = ['#56b4e9', '#e69f00', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#8fd3c8', '#b39ddb', '#ffb38a', '#9ccc65', '#90a4ae']

const SCHEMA_OVERRIDE: Record<string, string> = {
  'dev-stalk': '#56b4e9',
  'dev-outer': '#d55e00',
  'dev-inner': '#009e73',
  'dev-lens': '#f0e442',
  'dev-fibres': '#e69f00',
  'dev-skin': '#cc79a7',
}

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

export function colorFor(sid: string, mode: ViewMode, light = false): string {
  const cls = CLASS_OF[sid]
  if (mode === 'he') return heColor(sid)
  if (mode === 'schema') return SCHEMA_OVERRIDE[sid] ?? SCHEMA[(schemaIndex.get(sid) ?? hash(sid)) % SCHEMA.length]
  if (mode === 'atlas') return ATLAS_OVERRIDE[sid] ?? (cls ? ATLAS[cls] : '#d6b8c4')
  return (light ? REAL_LIGHT[sid] : undefined) ?? REAL_OVERRIDE[sid] ?? (cls ? REAL[cls] : '#cfc6c0')
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}
