/** Kacheln im Baukasten zeigen immer die eigene Figur mit der jeweiligen Option */
import { canvas, type Ctx } from '../core/paint.ts'
import { SOLE, Rig, drawFigure, headScale, topOf } from '../figure/figure.ts'
import { head } from '../figure/head.ts'
import type { Figure, OptKey } from '../figure/options.ts'
const ZOOM: Partial<Record<OptKey, [number, number]>> = { eyes: [1.6, 0], brows: [1.6, -14], nose: [1.75, 14], mouth: [1.75, 40], freckles: [1.5, 12], glasses: [1.4, 0], beard: [1.15, 26] }
export function thumb(cv: HTMLCanvasElement, f: Figure, key: OptKey, i: number) {
  const s = cv.width, c = cv.getContext('2d') as Ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s); const g: Figure = { ...f, o: { ...f.o, [key]: i }, q: { ...f.q, head: 5, eyes: Math.max(3, f.q.eyes) } }; if (key === 'hair') g.o.acc = [2, 3, 13].includes(g.o.acc) ? 0 : g.o.acc; if (key === 'brows' && [18, 8].includes(g.o.hair)) g.o.hair = 3
  const p = new Rig(g).pose(); p.lx = p.ly = p.turn = p.pitch = p.blink = 0; const hs = headScale(g), hd = head(g.o.face); c.save(); c.lineJoin = 'round'; c.lineCap = 'round'
  const z = ZOOM[key]
  if (key === 'cloth') { const k = s / 172; c.translate(s / 2, s * 0.1); c.scale(k, k); p.headY = -500; p.hands[0].y = p.hands[1].y = 66; drawFigure(c, g, p) }
  else if (z) { const k = (s / 250) * z[0]; c.translate(s / 2, s / 2); c.scale(k, k); c.translate(0, (hd.chin - 12) * hs - z[1] * hs); drawFigure(c, g, p, 0, 'head') }
  else { const top = topOf(g), H = top + 62, k = Math.min(s / H, s / 250) * 0.94; c.translate(s / 2, s / 2 + ((top - 40) / 2) * k); c.scale(k, k); drawFigure(c, g, p, 0, 'head') }
  c.restore()
}
/** Ganze Figur auf eine Fläche, für Listen */
export function mini(f: Figure, px: number, body = true) { const [e, c] = canvas(px * 2, px * 2), k = Math.min((px * 2) / (topOf(f) + (body ? SOLE : 40) + 16), (px * 2) / 250), p = new Rig(f).pose(); p.lx = p.ly = p.turn = p.pitch = p.blink = 0; c.translate(px, px * 2 - ((body ? SOLE : 36) + 6) * k); c.scale(k, k); drawFigure(c, f, p, 0); return e }
