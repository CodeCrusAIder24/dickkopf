import { type P, TAU } from './math.ts'
export type Ctx = CanvasRenderingContext2D
export const INK = '#2a1715'
export const CREAM = '#fff9ee'

const cache = new Map<string, [number, number, number]>()
const rgb = (h: string) => {
  let c = cache.get(h)
  if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16, (n >> 8) & 255, n & 255]; cache.set(h, c) }
  return c
}
const mixed = new Map<string, string>()
export function mix(a: string, b: string, t: number) {
  const key = a + b + t; let r = mixed.get(key)
  if (!r) {
    const A = rgb(a), B = rgb(b)
    r = '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
    if (mixed.size > 4000) mixed.clear()
    mixed.set(key, r)
  }
  return r
}
export const dark = (c: string, t: number) => mix(c, '#1c0f18', t)
export const light = (c: string, t: number) => mix(c, '#fffaf0', t)
export const alpha = (c: string, a: number) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})` }
export const luma = (c: string) => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255 }

/** Weiche Kurve durch Punkte (Catmull-Rom als Bézier). Beginnt keinen neuen Pfad. */
export function curve(c: Ctx, p: P[], closed = false, t = 0.5, move = true) {
  const n = p.length, g = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  if (move) c.moveTo(p[0][0], p[0][1]); else c.lineTo(p[0][0], p[0][1])
  const k = t / 3 * 1.0
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2)
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1])
  }
  if (closed) c.closePath()
}
export const blob = (c: Ctx, p: P[], t = 0.5) => { c.beginPath(); curve(c, p, true, t) }
export const line = (c: Ctx, p: P[], t = 0.5) => { c.beginPath(); curve(c, p, false, t) }
export function poly(c: Ctx, p: P[], close = true) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath() }
export const oval = (c: Ctx, x: number, y: number, rx: number, ry = rx, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU) }
export const box = (c: Ctx, x: number, y: number, w: number, h: number, r = 0) => { c.beginPath(); c.roundRect(x, y, w, h, r) }

export function ink(c: Ctx, w: number, col = INK) { c.lineWidth = w; c.strokeStyle = col; c.stroke() }
export function paint(c: Ctx, fill: string | CanvasGradient, w = 5, col = INK) { c.fillStyle = fill; c.fill(); if (w) ink(c, w, col) }
/** Gerundeter Strich mit Kontur: für Arme, Stangen, Seile */
export function tube(c: Ctx, path: () => void, fill: string, w: number, o = 5, cap: CanvasLineCap = 'round') {
  c.lineCap = cap; c.beginPath(); path(); ink(c, w + o * 2); c.beginPath(); path(); ink(c, w, fill); c.lineCap = 'round'
}
export function clipTo(c: Ctx, path: () => void, draw: () => void) { c.save(); path(); c.clip(); draw(); c.restore() }

export function lin(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g
}
export function at(c: Ctx, x: number, y: number, draw: () => void, rot = 0, sx = 1, sy = sx) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy); draw(); c.restore()
}
export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const e = document.createElement('canvas'); e.width = Math.ceil(w); e.height = Math.ceil(h)
  const c = e.getContext('2d')!; c.lineJoin = 'round'; c.lineCap = 'round'; return [e, c]
}
