import { TAU } from '../core/math.ts'
import { type Ctx, CREAM, INK, blob, box, clipTo, ink, light, line, oval, paint, poly, tube } from '../core/paint.ts'
import { DISPLAY, textIn } from '../core/text.ts'
import type { Wish } from '../figure/options.ts'
import { match } from './food.ts'

interface Foe { name: string; /** Akkusativ: „1:0 für den Montag“ */ acc: string; keys: string; say: string[]; draw(c: Ctx, t: number): void; fly?: boolean }
const W = 4.8
/** Grantiges Gesicht, gemeinsamer Nenner aller Gegner */
function face(c: Ctx, x: number, y: number, k = 1, t = 0, mouth: 'line' | 'open' | 'none' = 'line') {
  c.save(); c.translate(x, y); c.scale(k, k)
  const lk = Math.sin(t * 1.7) * 1.6
  for (const q of [-1, 1]) { oval(c, q * 8.5, 0, 6.6, 7); paint(c, '#fffdf6', 3); oval(c, q * 8.5 + lk - q, 1.4, 2.9); c.fillStyle = '#140d12'; c.fill(); c.beginPath(); c.moveTo(q * 16, -10.5); c.lineTo(q * 3, -5); ink(c, 5) }
  if (mouth === 'line') { c.beginPath(); c.moveTo(-6, 13.5); c.quadraticCurveTo(0, 8.5, 6, 13.5); ink(c, 3.6) }
  if (mouth === 'open') { c.beginPath(); c.moveTo(-7, 16); c.quadraticCurveTo(0, 5, 7, 16); c.closePath(); paint(c, '#7a1f26', 3.2) }
  c.restore()
}
const feet = (c: Ctx, t: number, y: number, w = 11) => { for (const q of [-1, 1]) { const s = Math.sin(t * 12 + (q > 0 ? Math.PI : 0)); tube(c, () => { c.moveTo(q * w, y - 7); c.lineTo(q * w + s * 3, y + 4 - Math.max(0, s) * 3) }, '#4a3a44', 4, 3); oval(c, q * w + s * 3 - 3, y + 6 - Math.max(0, s) * 3, 7, 4); paint(c, '#4a3a44', 3.6) } }
const wing = (c: Ctx, x: number, y: number, r: number, l: number, col: string) => { c.save(); c.translate(x, y); c.rotate(r); oval(c, 0, -l / 2, l * 0.3, l / 2); paint(c, col, 3.4); c.restore() }

/** Alle Gegner passen in etwa -34 bis 34 */
export const FOES: Foe[] = [
  { name: 'Wecker', acc: 'den Wecker', keys: 'wecker|aufstehen|frühaufsteher|früh', say: ['Noch fünf Minuten!', 'Riiing.'], draw(c, t) {
    const j = Math.sin(t * 38) * 1.3; c.save(); c.rotate(j * 0.03); feet(c, t, 25); for (const q of [-1, 1]) { c.save(); c.rotate(q * 0.62); c.beginPath(); c.arc(0, -26, 10, Math.PI, TAU); c.closePath(); paint(c, '#f2c230', W); c.restore() } line(c, [[0, -24], [j, -33]]); ink(c, 5); oval(c, j, -33, 4.4); paint(c, '#c9d2d6', 3)
    oval(c, 0, 0, 25); paint(c, '#d4402f', W); oval(c, 0, 0, 18.5); paint(c, CREAM, 3.4); face(c, 0, 0, 0.88, t); c.restore() } },
  { name: 'Montag', acc: 'den Montag', keys: 'montag|montage|arbeit|büro|schule', say: ['Schon wieder.', 'Montag. Einfach Montag.'], draw(c, t) {
    feet(c, t, 27); box(c, -26, -25, 52, 52, 7); paint(c, CREAM, W); c.save(); clipTo(c, () => box(c, -26, -25, 52, 52, 7), () => { c.fillStyle = '#d4402f'; c.fillRect(-30, -30, 60, 21) }); c.restore(); box(c, -26, -25, 52, 52, 7); ink(c, W); c.beginPath(); c.moveTo(-26, -9); c.lineTo(26, -9); ink(c, 3.4)
    for (const x of [-14, 14]) { box(c, x - 3, -32, 6, 13, 3); paint(c, '#8f9aa0', 3) } c.font = `900 15px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREAM; c.fillText('MONTAG', 0, -14); face(c, 0, 7, 0.86, t) } },
  { name: 'Mücken', acc: 'die Mücken', keys: 'mücke|moskito|wespe|insekt|fliege|stechmücke', fly: true, say: ['Bsssss.', 'Nur ein Schluck.'], draw(c, t) {
    const f = Math.sin(t * 60) * 0.35; for (const x of [-10, -2, 7]) { line(c, [[x, 8], [x - 8, 18], [x - 5, 28]]); ink(c, 3) } wing(c, 6, -5, 0.7 + f, 34, 'rgba(214,234,240,.85)'); wing(c, 0, -6, 0.1 + f, 34, 'rgba(235,247,250,.9)'); blob(c, [[-6, -8], [14, -8], [32, 4], [30, 10], [10, 11], [-6, 9]]); paint(c, '#6d5f78', W); for (const x of [10, 19]) { line(c, [[x, -7], [x + 2, 10]]); ink(c, 3.4) } line(c, [[-24, 5], [-40, 16]]); ink(c, 4); oval(c, -13, 0, 16, 15); paint(c, '#7f7090', W); face(c, -14, -1, 0.72, t) } },
  { name: 'Tauben', acc: 'die Tauben', keys: 'taube|vogel|vögel|möwe', fly: true, say: ['Gurr.', 'Das ist mein Brot.'], draw(c, t) {
    const f = Math.sin(t * 14) * 0.5; poly(c, [[16, 2], [36, -4], [34, 8], [18, 12]]); paint(c, '#4f5a68', W); blob(c, [[-18, -4], [0, -10], [22, 0], [18, 16], [-2, 22], [-18, 14]]); paint(c, '#8793a3', W); wing(c, 6, 2, 0.9 + f, 34, '#5f6b7b'); for (const x of [-4, 4]) { line(c, [[x, 20], [x - 1, 28], [x - 6, 29]]); ink(c, 3.4, '#d9705f') } blob(c, [[-26, -2], [-9, -5], [-6, 8], [-16, 12], [-25, 8]]); paint(c, '#3f8a72', 3.6); oval(c, -16, -14, 14); paint(c, '#6d7b8b', W); poly(c, [[-28, -13], [-41, -8], [-28, -6]]); paint(c, '#f0c9a0', 3.4); face(c, -17, -16, 0.66, t, 'none') } },
  { name: 'E-Mails', acc: 'die E-Mails', keys: 'mail|e mail|email|nachrichten|chef|handy|whatsapp|gruppenchat|newsletter', say: ['Nur kurz.', 'Zur Kenntnis. An alle.'], draw(c, t) {
    feet(c, t, 23); box(c, -31, -21, 62, 43, 6); paint(c, '#fff3dc', W); poly(c, [[-29, -18], [0, 5], [29, -18]], false); ink(c, 4); box(c, 15, -31, 21, 18, 9); paint(c, '#d4402f', 3.8); c.font = `900 13px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREAM; c.fillText('99+', 25.5, -21.5); face(c, 0, 5, 0.84, t) } },
  { name: 'Regen', acc: 'den Regen', keys: 'regen|wetter|nieselregen|kälte|winter|gewitter', fly: true, say: ['Plitsch.', 'Ohne Schirm? Mutig.'], draw(c, t) {
    for (let i = 0; i < 4; i++) { const y = 16 + ((t * 46 + i * 9) % 20); line(c, [[-17 + i * 11, y], [-19 + i * 11, y + 7]]); ink(c, 4.4, '#4b93c9') } const b: [number, number, number][] = [[-18, 2, 13], [17, 2, 14], [-6, -11, 15], [9, -8, 14], [0, 5, 14]]; c.fillStyle = INK; for (const [x, y, r] of b) { oval(c, x, y, r + 4.4); c.fill() } c.fillStyle = '#8895a8'; for (const [x, y, r] of b) { oval(c, x, y, r); c.fill() } oval(c, -9, -15, 9, 6, -0.4); c.fillStyle = '#b4bfcd'; c.fill(); face(c, 0, 0, 0.95, t) } },
  { name: 'Baulärm', acc: 'den Baulärm', keys: 'lärm|baustelle|bohrmaschine|nachbar|nachbarn|laubbläser|krach|baulärm', say: ['RATATATA.', 'Dauert nur drei Jahre.'], draw(c, t) {
    const j = Math.sin(t * 50) * 1.6; c.save(); c.translate(0, j); poly(c, [[-4, 14], [4, 14], [2, 34], [0, 38], [-2, 34]]); paint(c, '#9aa5ab', 3.6); tube(c, () => { c.moveTo(-23, -25); c.lineTo(23, -25) }, '#33313d', 7, 4); box(c, -17, -23, 34, 38, 7); paint(c, '#f0b323', W); clipTo(c, () => box(c, -17, -23, 34, 38, 7), () => { for (let i = -3; i < 5; i++) { c.beginPath(); c.moveTo(i * 11, 20); c.lineTo(i * 11 + 10, 8); ink(c, 5) } }); box(c, -17, -23, 34, 38, 7); ink(c, W); face(c, 0, -9, 0.78, t, 'none'); c.restore(); for (const q of [-1, 1]) { line(c, [[q * 27, -10], [q * 33, -14]]); ink(c, 3.6); line(c, [[q * 27, 0], [q * 34, 1]]); ink(c, 3.6) } } },
  { name: 'Stau', acc: 'den Stau', keys: 'stau|auto|autos|verkehr|bahn|zug|verspätung|ampel|parkplatz', say: ['Hup.', 'Hier ging noch nie was.'], draw(c, t) {
    const b = Math.sin(t * 20) * 0.8; for (const x of [-18, 18]) { oval(c, x, 19, 9); paint(c, '#33313d', W); oval(c, x, 19, 3); c.fillStyle = '#b9c2c7'; c.fill() } c.save(); c.translate(0, b); blob(c, [[-17, -8], [-11, -25], [11, -25], [18, -8]], 0.4); paint(c, '#cfe6ec', W); blob(c, [[-33, -4], [-18, -10], [18, -10], [33, -3], [32, 15], [0, 17], [-32, 15]], 0.4); paint(c, '#c8402c', W); oval(c, -28, 2, 4.4); paint(c, '#f7d35c', 3); face(c, 0, 0, 0.78, t); c.restore() } },
  { name: 'Rechnungen', acc: 'die Rechnungen', keys: 'rechnung|steuer|steuern|steuererklärung|geld|miete|finanzamt|bürokratie|formular|papierkram', say: ['Letzte Mahnung.', 'Zahlbar sofort.'], draw(c, t) {
    feet(c, t, 28); c.beginPath(); c.moveTo(-22, -31); c.lineTo(22, -31); c.lineTo(22, 26); for (let i = 0; i < 6; i++) c.lineTo(22 - (i + 0.5) * 7.3, i % 2 ? 26 : 32); c.lineTo(-22, 26); c.closePath(); paint(c, '#fffaf0', W); for (const [y, w] of [[-23, 26], [-16, 34]]) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); ink(c, 3.2, '#a99f98') } face(c, 0, 0, 0.84, t); c.save(); c.translate(0, 20); c.rotate(-0.08); textIn(c, 'MAHNUNG', 0, 0, 36, 13, 13, '#d4402f'); c.restore() } },
  { name: 'Rosenkohl', acc: 'den Rosenkohl', keys: 'rosenkohl|kohl|gemüse|brokkoli|spinat|diät', say: ['Ist doch gesund.', 'Aufessen.'], draw(c, t) {
    feet(c, t, 25); oval(c, 0, 0, 26, 25); paint(c, '#7fae4a', W); blob(c, [[-25, 4], [-20, -16], [0, -25], [-8, -6], [-10, 12], [-14, 21]]); paint(c, '#9cc766', 3.4); blob(c, [[25, 4], [20, -16], [0, -25], [9, -6], [11, 12], [14, 21]]); paint(c, '#6a9a3d', 3.4); line(c, [[-20, 8], [-16, -8], [-8, -18]]); ink(c, 2.6, '#d5e8a8'); face(c, 0, 1, 0.92, t) } },
]
export const foeIndex = (w: Wish) => (typeof w === 'number' ? (FOES[w] ? w : 0) : match(FOES, w))
export const foeName = (w: Wish) => (typeof w === 'number' ? (FOES[w] ?? FOES[0]).name : w.trim())
export const foeAcc = (w: Wish) => (typeof w === 'number' ? (FOES[w] ?? FOES[0]).acc : `„${w.trim()}“`)
export const foeSays = (w: Wish): string[] => { const i = foeIndex(w); return i >= 0 ? FOES[i].say : ['Annahme verweigert?', 'Persönlich zugestellt.'] }
/** Zeichnet den Gegner. fly: bekommt Flügel, falls er keine hat */
export function drawFoe(c: Ctx, w: Wish, t: number, size = 68, fly = false) {
  c.save(); c.scale(size / 68, size / 68); const i = foeIndex(w)
  if (fly && !(i >= 0 && FOES[i].fly)) for (const q of [-1, 1]) { const f = Math.sin(t * 18) * 0.45; c.save(); c.translate(q * 22, -8); c.scale(q, 1); c.rotate(0.9 + f); blob(c, [[-6, 0], [-9, -20], [0, -34], [8, -24], [9, -6], [4, 2]]); paint(c, '#fffaf0', 4); line(c, [[0, -4], [1, -22]]); ink(c, 2.8, '#cbbfb6'); c.restore() }
  if (i >= 0) FOES[i].draw(c, t); else parcel(c, String(w), t)
  c.restore()
}
/** Notlösung: schlecht gelauntes Paket mit Adressaufkleber */
function parcel(c: Ctx, s: string, t: number) {
  feet(c, t, 27, 14); box(c, -32, -26, 64, 54, 4); paint(c, '#c99758', W); c.fillStyle = 'rgba(40,14,40,.14)'; c.fillRect(16, -24, 14, 50); box(c, -6, -26, 12, 10, 0); c.fillStyle = light('#c99758', 0.45); c.fill()
  c.beginPath(); c.moveTo(-32, -26); c.lineTo(-24, -34); c.lineTo(38, -34); c.lineTo(32, -26); c.closePath(); paint(c, '#dcb074', 4); face(c, 0, -10, 0.86, t); box(c, -28, 5, 56, 19, 3); paint(c, CREAM, 3); textIn(c, s, 0, 14.5, 52, 17, 18, INK)
}
