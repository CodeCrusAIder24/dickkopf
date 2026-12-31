import { count, DEFAULTS, newId, OPT_KEYS, SLIDER_KEYS, type Figure, type OptKey } from './options.ts'
import { type Rng, pick } from '../core/math.ts'

const NAMES = ['Mia', 'Jo', 'Kim', 'Emre', 'Lotte', 'Anton', 'Aylin', 'Bruno', 'Fatou', 'Henri', 'Ida', 'Kofi', 'Greta', 'Linh', 'Oskar', 'Paula', 'Rosa', 'Theo', 'Yuki', 'Zoe', 'Uwe', 'Bärbel', 'Jamal', 'Swetlana', 'Ole', 'Pia', 'Carlos', 'Tuğba']
export const randomName = (r: Rng) => pick(r, NAMES)

/** Würfelt gewichtet: Auffälliges bleibt selten, damit die Mischung sympathisch wirkt */
export function randomLook(r: Rng): Pick<Figure, 'o' | 'q'> {
  const o = { ...DEFAULTS }, q = {} as Figure['q']
  for (const k of OPT_KEYS) o[k] = Math.floor(r() * count(k))
  const often = (k: OptKey, none: number, p: number) => { if (r() < p) o[k] = none }
  often('beard', 0, 0.5); often('glasses', 0, 0.5); often('freckles', 0, 0.45); often('acc', 0, 0.35)
  if (o.brows === 8 && r() < 0.7) o.brows = 0
  if (o.haircol > 10 && r() < 0.55) o.haircol = Math.floor(r() * 11)
  if (o.hair === 0 && r() < 0.5) o.hair = 5
  // Dunkle Haut bekommt öfter dunkle Haare, aber nicht immer
  if (o.skin >= 5 && o.skin <= 8 && o.haircol < 11 && r() < 0.75) o.haircol = r() < 0.7 ? 0 : 1
  if (o.skin >= 5 && o.skin <= 8 && o.eyecol >= 2 && r() < 0.8) o.eyecol = r() < 0.6 ? 0 : 6
  for (const k of SLIDER_KEYS) q[k] = Math.round(5 + (r() + r() - 1) * 5)
  return { o, q }
}
export function randomFigure(r: Rng): Figure {
  return { id: newId(), name: randomName(r), ...randomLook(r), food: Math.floor(r() * 12), place: Math.floor(r() * 8), foe: Math.floor(r() * 10) }
}
