/** Hausfassade fürs Klettern: Wand, Fenster, Dach. Farben und Material kommen vom Lieblingsort. */
import { type P, type Rng, pick, range, rng } from '../core/math.ts'
import { type Ctx, CREAM, INK, alpha, blob, box, clipTo, dark, ink, light, lin, line, luma, oval, paint, poly } from '../core/paint.ts'
import { street, textIn } from '../core/text.ts'
import type { Place } from './places.ts'

export const FH = 290, WINX = [97, 293] as const, SILL = 200
export type Pane = 'gardine' | 'pflanze' | 'dunkel' | 'jalousie' | 'katze' | 'offen'
const W = 390
function bricks(c: Ctx, x: number, y: number, w: number, h: number, col: string) { c.fillStyle = col; c.fillRect(x, y, w, h); for (let j = 0; j * 15 < h + 15; j++) for (let i = -1; i * 34 < w + 34; i++) { const X = x + i * 34 + (j % 2) * 17, Y = y + j * 15; c.fillStyle = alpha((i * 7 + j * 3) % 5 ? light(col, 0.09) : dark(col, 0.16), 0.75); c.fillRect(X + 1.5, Y + 1.5, 31, 12) } }
function wall(c: Ctx, p: Place, f: number, r: Rng, h = FH) {
  const w = p.wall, col = w.cols[(f + 5) % 5]
  if (w.kind === 'ziegel') { bricks(c, 0, 0, W, h, col); for (let i = 0; i < 5; i++) { oval(c, r() * W, r() * h, 30 + r() * 40, 18 + r() * 24, r()); c.fillStyle = alpha(r() < 0.5 ? dark(col, 0.3) : light(col, 0.25), 0.16); c.fill() } }
  else if (w.kind === 'holz') { c.fillStyle = col; c.fillRect(0, 0, W, h); for (let y = 0; y < h; y += 29) { c.fillStyle = alpha(r() < 0.5 ? dark(col, 0.2) : light(col, 0.2), 0.28 * r()); c.fillRect(0, y, W, 29); c.fillStyle = dark(col, 0.32); c.fillRect(0, y + 26, W, 3); c.fillStyle = alpha(light(col, 0.3), 0.6); c.fillRect(0, y, W, 2); for (let i = 0; i < 3; i++) { const x = r() * W; c.beginPath(); c.moveTo(x, y + 9 + r() * 9); c.lineTo(x + 24 + r() * 40, y + 9 + r() * 9); ink(c, 2, alpha(dark(col, 0.3), 0.4)) } const sx = (r() * W) | 0; c.fillStyle = dark(col, 0.32); c.fillRect(sx, y, 2.4, 27); for (const o of [-6, 8]) { oval(c, sx + o, y + 13, 1.8); c.fill() } } }
  else if (w.kind === 'metall') { c.fillStyle = col; c.fillRect(0, 0, W, h); for (let y = 0; y < h; y += 97) for (let x = 0; x < W; x += 97.5) { box(c, x + 2, y + 2, 93, 93, 7); c.fillStyle = alpha(r() < 0.5 ? light(col, 0.16) : dark(col, 0.12), 0.7); c.fill(); ink(c, 2.6, dark(col, 0.32)); for (const [a, b] of [[11, 11], [86, 11], [11, 86], [86, 86]]) { oval(c, x + a, y + b, 2.6); c.fillStyle = dark(col, 0.35); c.fill() } } }
  else {
    c.fillStyle = col; c.fillRect(0, 0, W, h)
    for (let i = 0; i < 13; i++) { const x = r() * W, y = r() * h, s = 22 + r() * 40, q: P[] = Array.from({ length: 7 }, (_, k) => [x + Math.cos(k * 0.9) * s * (0.7 + r() * 0.5), y + Math.sin(k * 0.9) * s * (0.5 + r() * 0.4)]); poly(c, q); c.fillStyle = alpha(r() < 0.55 ? light(col, 0.3) : dark(col, 0.3), 0.16); c.fill() }
    for (let i = 0; i < 3; i++) { // abgeplatzter Putz
      const x = i === 0 ? range(r, 160, 230) : pick(r, [0, 390]) + range(r, -10, 10), y = range(r, 20, h - 30), a = range(r, 40, 78), b = range(r, 24, 44), q: P[] = Array.from({ length: 10 }, (_, k) => [x + Math.cos(k * 0.628) * a * (0.7 + r() * 0.45), y + Math.sin(k * 0.628) * b * (0.7 + r() * 0.5)])
      clipTo(c, () => poly(c, q), () => { bricks(c, x - 100, y - 66, 210, 140, w.under); c.fillStyle = 'rgba(30,10,20,.28)'; c.save(); c.translate(5, 8); c.beginPath(); c.rect(-400, -400, 1200, 1200); q.forEach((z, k) => (k ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]))); c.closePath(); c.fill('evenodd'); c.restore() })
      c.beginPath(); q.slice(4).concat([q[0]]).forEach((z, k) => (k ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]))); ink(c, 3, dark(col, 0.62))
    }
    for (let i = 0; i < 2; i++) { const x = range(r, 20, 370), y = range(r, 10, h - 90); line(c, [[x, y], [x - 7, y + 20], [x + 3, y + 38], [x - 4, y + 66]], 0.1); ink(c, 2, alpha(dark(col, 0.5), 0.6)) }
  }
  c.fillStyle = lin(c, 0, 0, W, 0, 'rgba(35,12,30,.3)', 'rgba(35,12,30,0)', 'rgba(35,12,30,0)', 'rgba(35,12,30,0)', 'rgba(35,12,30,.34)'); c.fillRect(0, 0, W, h)
}
export function pane(c: Ctx, p: Place, x: number, y: number, kind: Pane) {
  const w = p.wall, [a, b] = w.glass; c.fillStyle = alpha(light(w.cols[0], 0.2), 0.35); c.fillRect(x - 54, y - 162, 108, 162); box(c, x - 47, y - 154, 94, 154, 1); paint(c, w.frame, 4)
  const L = x - 39, T = y - 147, iw = 78, ih = 147; c.fillStyle = lin(c, x - 40, T, x + 40, y, a, b); c.fillRect(L, T, iw, ih)
  clipTo(c, () => box(c, L, T, iw, ih), () => {
    if (kind === 'gardine') for (const q of [-1, 1]) { blob(c, [[x + q * 44, T - 4], [x + q * 6, T - 4], [x + q * 14, T + 60], [x + q * 33, y + 4], [x + q * 46, y + 4]], 0.4); c.fillStyle = alpha('#fff3dc', 0.75); c.fill() }
    if (kind === 'pflanze') { poly(c, [[x - 14, y - 30], [x + 14, y - 30], [x + 10, y], [x - 10, y]]); c.fillStyle = '#b5653c'; c.fill(); for (const d of [-1.1, -0.6, -0.1, 0.4, 0.95]) { c.save(); c.translate(x, y - 30); c.rotate(d); oval(c, 0, -22, 6, 22); c.fillStyle = '#5a8a3f'; c.fill(); c.restore() } }
    if (kind === 'dunkel') { oval(c, x + 4, y - 66, 19); c.fillStyle = 'rgba(70,35,30,.75)'; c.fill(); blob(c, [[x - 34, y + 6], [x - 26, y - 34], [x + 4, y - 46], [x + 34, y - 34], [x + 40, y + 6]]); c.fill() }
    if (kind === 'jalousie') for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#d9694a' : '#c4523a'; c.fillRect(L, T + i * 9, iw, 7) }
    if (kind === 'katze') { blob(c, [[x - 20, y + 4], [x - 16, y - 34], [x, y - 44], [x + 16, y - 34], [x + 20, y + 4]]); c.fillStyle = '#3b2a30'; c.fill(); oval(c, x, y - 50, 14, 12); c.fill(); for (const q of [-1, 1]) { poly(c, [[x + q * 13, y - 53], [x + q * 11, y - 70], [x + q * 3, y - 60]]); c.fill() } for (const q of [-1, 1]) { oval(c, x + q * 5, y - 51, 2.6, 3); c.fillStyle = '#ffd66b'; c.fill() } line(c, [[x + 18, y - 4], [x + 32, y - 14], [x + 28, y - 30]]); ink(c, 5, '#3b2a30') }
    if (kind === 'offen') { c.fillStyle = alpha('#fff0b8', 0.75); c.fillRect(L, T + 40, iw, ih) } else { c.fillStyle = 'rgba(255,255,255,.2)'; poly(c, [[L, y - 20], [L + 46, T], [L + 62, T], [L, y + 10]]); c.fill() }
  })
  const bar = (x0: number, y0: number, x1: number, y1: number) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineCap = 'butt'; ink(c, 6.4, w.frame); c.lineCap = 'round' }
  bar(L, T + 38, L + iw, T + 38); if (kind !== 'offen') { bar(x, T, x, y) } else bar(x, T, x, T + 38)
  box(c, L, T, iw, ih); ink(c, 3, dark(w.frame, 0.4)); if (luma(w.frame) > 0.6) { box(c, x - 47, y - 154, 94, 154, 1); ink(c, 3.4, '#5a4a44') }
}
/** Ein Stockwerk. f = 0 ist das Erdgeschoss. Koordinaten 0..FH, unten ist der Boden des Stockwerks. */
export function floor(c: Ctx, p: Place, f: number, panes: Pane[], who: string, seed: number) {
  const r = rng(seed * 31 + f * 7 + 3), col = p.wall.cols[(f + 5) % 5]; wall(c, p, f, r)
  c.fillStyle = alpha(dark(col, 0.45), 0.4); c.fillRect(0, FH - 12, W, 12); c.fillStyle = light(col, 0.22); c.fillRect(0, FH - 14, W, 4)
  if (f > 0) { WINX.forEach((x, i) => { for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(40,15,25,.14)'; c.fillRect(x - 44 + r() * 88, SILL + 6, 4 + r() * 5, 26 + r() * 40) } if (panes[i]) pane(c, p, x, SILL, panes[i]) }); return }
  // Erdgeschoss mit Haustür
  box(c, 134, FH - 200, 122, 200, 2); paint(c, dark(p.wall.frame, 0.15), 4); box(c, 146, FH - 188, 98, 188, 2); paint(c, '#2f5d4b', 4); for (const q of [0, 1]) { box(c, 154 + q * 46, FH - 128, 36, 48, 2); ink(c, 3, '#5a8f78'); box(c, 154 + q * 46, FH - 70, 36, 56, 2); ink(c, 3, '#5a8f78'); box(c, 154 + q * 46, FH - 180, 36, 40, 1); paint(c, '#ffd985', 3.4) } c.beginPath(); c.moveTo(195, FH - 186); c.lineTo(195, FH); ink(c, 3.4, '#1d3d31'); oval(c, 203, FH - 74, 4.6); paint(c, '#e8c35c', 3)
  c.save(); c.translate(220, FH - 100); c.rotate(-0.06); box(c, -25, -10, 50, 20, 1); paint(c, '#ffc91f', 0); textIn(c, 'KLINGEL DEFEKT', 0, 0, 46, 17, 13); c.restore()
  box(c, 272, FH - 176, 36, 32, 3); paint(c, '#174a8c', 3.4); textIn(c, '36a', 290, FH - 159, 28, 24, 24, CREAM); box(c, 272, FH - 124, 58, 52, 3); paint(c, '#c9cdd0', 3.4); for (let i = 0; i < 3; i++) { box(c, 277, FH - 118 + i * 15, 36, 11, 1); c.fillStyle = CREAM; c.fill(); textIn(c, i === 0 ? who : ['Nachbar', 'Niemand'][i - 1], 295, FH - 112 + i * 15, 33, 10, 11, INK); oval(c, 321, FH - 112 + i * 15, 3.6); paint(c, '#e8e2d2', 2) }
  const s = street(who); box(c, 12, FH - 180, 112, 34, 4); paint(c, '#174a8c', 3.6); box(c, 16, FH - 176, 104, 26, 2); ink(c, 1.8, CREAM); textIn(c, s, 68, FH - 163, 98, 24, 22, CREAM)
  // Fahrrad
  const bx = 62, by = FH - 26; for (const q of [-32, 32]) { oval(c, bx + q, by, 21); ink(c, 6, '#2a2430'); oval(c, bx + q, by, 21); ink(c, 1.6, '#8d8994'); oval(c, bx + q, by, 3); c.fillStyle = '#8d8994'; c.fill() } line(c, [[bx - 32, by], [bx - 14, by - 38], [bx + 22, by - 38], [bx, by], [bx - 32, by]], 0); ink(c, 6.4, '#8a2f22'); line(c, [[bx - 32, by], [bx - 14, by - 38], [bx + 22, by - 38], [bx, by], [bx - 32, by]], 0); ink(c, 4, '#c8492f'); line(c, [[bx, by], [bx - 17, by - 48]], 0); ink(c, 4, '#c8492f'); line(c, [[bx + 32, by], [bx + 19, by - 52], [bx + 30, by - 56]], 0); ink(c, 4, '#c8492f'); line(c, [[bx - 26, by - 49], [bx - 8, by - 49]], 0); ink(c, 7, '#2a2430')
}
export const ROOF = 420
/** Dach mit Gaube. y = 0 ist die Traufe, nach oben negativ */
export function roof(c: Ctx, p: Place) {
  const col = p.wall.roof, bot = 0, top = -ROOF; c.fillStyle = lin(c, 0, top, 0, bot, light(col, 0.06), dark(col, 0.34)); c.fillRect(0, top + 20, W, ROOF - 20)
  for (let j = 0; j < 19; j++) for (let i = -1; i < 14; i++) { const x = i * 30 + (j % 2) * 15, y = top + 40 + j * 21; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 15, y + 17, x + 30, y); ink(c, 2.4, alpha(dark(col, 0.55), 0.6)) }
  for (let i = 0; i < 9; i++) { box(c, i * 45 - 6, top + 8, 42, 19, 8); paint(c, light(col, 0.14), 0) }
  for (const [x, w, h] of [[34, 44, 92], [352, 40, 70]]) { box(c, x - w / 2, top - h + 24, w, h, 1); paint(c, dark(p.wall.under, 0.1), 3.6); box(c, x - w / 2 - 5, top - h + 18, w + 10, 12, 2); paint(c, p.wall.under, 3.6) }
}
export function dormer(c: Ctx, p: Place, y: number, inside: () => void) {
  const x = 195, f = p.wall.frame; poly(c, [[x - 78, y], [x - 78, y - 124], [x + 78, y - 124], [x + 78, y]]); paint(c, light(p.wall.cols[0], 0.12), 4.4); box(c, x - 58, y - 116, 116, 116, 2); paint(c, f, 4); box(c, x - 50, y - 108, 100, 108); c.fillStyle = lin(c, 0, y - 108, 0, y, '#ffe7a4', '#f0a550'); c.fill(); clipTo(c, () => { c.beginPath(); c.rect(x - 120, y - 400, 240, 400) }, inside)
}
export function dormerTop(c: Ctx, p: Place, y: number) { const x = 195, col = p.wall.roof; poly(c, [[x - 104, y - 112], [x, y - 190], [x + 104, y - 112], [x + 92, y - 102], [x, y - 168], [x - 92, y - 102]]); paint(c, light(col, 0.16), 4.4); poly(c, [[x - 78, y - 122], [x, y - 168], [x + 78, y - 122]]); paint(c, dark(col, 0.3), 3.6) }
