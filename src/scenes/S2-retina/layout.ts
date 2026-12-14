// Parafoveal 10-layer retina proportions (1 unit = 1 µm), grounded in AG-0 docs/research/dimensions.md
// (Spaide & Curcio 2011 PMID 21844839; Loduca et al. 2010 PMID 20951975; Curcio et al. 1990 PMID 2324310)
// and To'xtayev (pp. 400–410, figs 11.7–11.8) + Yushkantseva atlas (pp. 61–62, figs 129, 131, 132).
//
// Orientation matches Yushkantseva fig. 131 & To'xtayev fig. 11.8:
//   +Y = outer / choroidal side (1. RPE at the top)
//   -Y = inner / vitreal side   (10. ILM at the bottom)
// Light enters from the inner (-Y, vitreous) surface, traverses layers 10 → 3, and reaches layer 2
// (inverted retina — To'xtayev p. 410, Yushkantseva fig. 132 upward arrow).
// Nerve fiber axons in r09-nfl run along +X toward the optic disc.

export const BLOCK_W = 230 // µm along X (toward optic disc = +X)
export const BLOCK_D = 150 // µm along Z (clip plane default cuts along Z)

export interface LayerSpec {
  sid: string
  h: number // thickness in µm
  yTop: number
  yBot: number
  yMid: number
  explodeY: number
}

const RAW_LAYERS: { sid: string; h: number; explodeY: number }[] = [
  { sid: 'r01-rpe', h: 14, explodeY: 108 },
  { sid: 'r02-photoreceptor-layer', h: 56, explodeY: 84 },
  { sid: 'r03-olm', h: 2.2, explodeY: 60 },
  { sid: 'r04-onl', h: 65, explodeY: 38 },
  { sid: 'r05-opl', h: 28, explodeY: 14 },
  { sid: 'r06-inl', h: 40, explodeY: -10 },
  { sid: 'r07-ipl', h: 42, explodeY: -36 },
  { sid: 'r08-gcl', h: 48, explodeY: -62 },
  { sid: 'r09-nfl', h: 26, explodeY: -86 },
  { sid: 'r10-ilm', h: 2.2, explodeY: -108 },
]

export const TOTAL_H = RAW_LAYERS.reduce((sum, l) => sum + l.h, 0) // ~323.4 µm
export const Y_TOP = TOTAL_H / 2 // +161.7 µm (Bruch/RPE basal border)
export const Y_BOT = -TOTAL_H / 2 // -161.7 µm (vitreal ILM surface)

export const LAYERS: LayerSpec[] = (() => {
  let cursor = Y_TOP
  return RAW_LAYERS.map((item) => {
    const yTop = cursor
    const yBot = cursor - item.h
    cursor = yBot
    return {
      sid: item.sid,
      h: item.h,
      yTop,
      yBot,
      yMid: (yTop + yBot) / 2,
      explodeY: item.explodeY,
    }
  })
})()

export const LAYER_BY_SID: Record<string, LayerSpec> = Object.fromEntries(LAYERS.map((l) => [l.sid, l]))

export const EXPLODE_MAP: Record<string, [number, number, number]> = {
  ...Object.fromEntries(LAYERS.map((l) => [l.sid, [0, l.explodeY, 0] as [number, number, number]])),
  'rpe-cell': [0, LAYER_BY_SID['r01-rpe'].explodeY, 0],
  rod: [0, LAYER_BY_SID['r02-photoreceptor-layer'].explodeY * 0.65, 0],
  cone: [0, LAYER_BY_SID['r02-photoreceptor-layer'].explodeY * 0.65, 0],
  bipolar: [0, LAYER_BY_SID['r06-inl'].explodeY, 0],
  horizontal: [0, (LAYER_BY_SID['r05-opl'].explodeY + LAYER_BY_SID['r06-inl'].explodeY) * 0.5, 0],
  amacrine: [0, (LAYER_BY_SID['r06-inl'].explodeY + LAYER_BY_SID['r07-ipl'].explodeY) * 0.5, 0],
  ganglion: [0, LAYER_BY_SID['r08-gcl'].explodeY, 0],
  muller: [0, 0, 0],
  'retinal-vessels': [0, LAYER_BY_SID['r09-nfl'].explodeY, 0],
  retina: [0, 0, 0],
}

/** Deterministic PRNG so cell placement and screenshots are 100% reproducible. */
export function mulberry32(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
