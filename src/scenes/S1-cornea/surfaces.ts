import { wavy } from '@/engine/organic'

// The local tangent frame is centred on a peripheral biopsy. All distances are in 10 µm.
export const left = -86, junction = 25, right = 84, front = 19
const radius = 780
const rimArc = radius * Math.asin(585 / radius)
const ripple = wavy(1, 0.065, 388)
const variation = (x: number, z: number) => Math.sin(x * 0.074 + z * 0.11)
const radialFraction = (x: number) => Math.min(1, Math.max(0, 1 + (x - junction) / rimArc))
export const thickness = (x: number) => 53.5 + 13.5 * radialFraction(x) ** 2
const transition = (x: number) => Math.max(0, Math.min(1, (x - junction + 8) / 24))
export const surface = (x: number, z: number) =>
  32 + Math.sqrt(radius ** 2 - x ** 2 - z ** 2) - radius + 0.38 * ripple(x, z)
export const epithelialBase = (x: number, z: number) =>
  surface(x, z) - (5.3 + 2.3 * transition(x)) * (1 + 0.07 * variation(x, z))
export const stromalTop = (x: number, z: number) =>
  epithelialBase(x, z) - 1.1 * Math.min(1, Math.max(0, (junction - x) / 8)) * (1 + 0.08 * variation(x, z))
export const posterior = (x: number, z: number) => surface(x, z) - thickness(x) - 1.7 * ripple(x, z)
export const endoTop = (x: number, z: number) => posterior(x, z) + 0.5 * (1 + 0.08 * variation(x, z))
export const stromalBase = (x: number, z: number) => endoTop(x, z) + 0.9 * (1 - 0.08 * variation(x, z))
export const layers = ['cornea-epi', 'bowman', 'cornea-stroma', 'descemet', 'cornea-endo']
export const bounds = [surface, epithelialBase, stromalTop, stromalBase, endoTop, posterior]
export const lamella = (x: number, z: number, plane: number) => {
  const fraction = plane / 30
  return stromalTop(x, z) * (1 - fraction) + stromalBase(x, z) * fraction +
    0.25 * Math.sin(Math.PI * fraction) * Math.sin(x * 0.11 + z * 0.06 + plane * 0.65)
}
