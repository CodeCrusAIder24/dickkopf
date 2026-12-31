import type { P } from '../core/math.ts'
import { type Ctx, CREAM, INK, blob, box, clipTo, ink, line, oval, paint, poly } from '../core/paint.ts'
import { textIn } from '../core/text.ts'
import type { Wish } from '../figure/options.ts'

interface Food { name: string; many: string; keys: string; draw(c: Ctx): void }
const gloss = (c: Ctx, x: number, y: number, a = 6, b = 3, r = -0.6) => { oval(c, x, y, a, b, r); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill() }
const W = 4.6
/** Alle Speisen passen in ein Feld von etwa -32 bis 32 */
export const FOODS: Food[] = [
  { name: 'Pizza', many: 'Pizza', keys: 'pizza', draw(c) {
    const tri = () => { c.beginPath(); c.moveTo(-26, -17); c.quadraticCurveTo(0, -27, 26, -17); c.lineTo(3, 28); c.quadraticCurveTo(0, 32, -3, 28); c.closePath() }
    tri(); paint(c, '#f7c948', W); clipTo(c, tri, () => { for (const [x, y, r] of [[-9, -8, 7], [10, -5, 7], [0, 10, 6]]) { oval(c, x, y, r); paint(c, '#d4452f', 2.6, '#9c2b1f') } for (const [x, y] of [[-1, -3], [7, 7], [-6, 4]]) { oval(c, x, y, 2.6, 1.6, 0.6); c.fillStyle = '#4a8a3c'; c.fill() } })
    blob(c, [[-29, -20], [-14, -29], [0, -31], [14, -29], [29, -20], [24, -13], [0, -20], [-24, -13]], 0.5); paint(c, '#d9924a', W); gloss(c, -12, -25, 6, 2.4, -0.2) } },
  { name: 'Döner', many: 'Döner', keys: 'döner|doener|kebab|kebap|dürüm|falafel', draw(c) {
    for (const [x, y, k] of [[-14, -13, '#6fae4a'], [0, -18, '#d4452f'], [13, -14, '#8ac25c'], [-7, -17, '#9a5a35'], [8, -19, '#b06a3e'], [20, -7, '#7a3d63'], [-20, -7, '#a8623a']] as const) { oval(c, x, y, 8, 7); paint(c, k, 3) }
    c.beginPath(); c.moveTo(-29, -4); c.quadraticCurveTo(0, -14, 29, -4); c.quadraticCurveTo(24, 27, 0, 28); c.quadraticCurveTo(-24, 27, -29, -4); c.closePath(); paint(c, '#eec27e', W)
    line(c, [[-17, 0], [-6, -4], [6, 0], [16, -3]]); ink(c, 4, CREAM); for (const [x, y] of [[-12, 11], [2, 9], [12, 13], [-3, 19]]) { oval(c, x, y, 3.4, 2); c.fillStyle = '#c98d45'; c.fill() } gloss(c, -16, 9) } },
  { name: 'Eis', many: 'Eis', keys: 'eis|gelato|eiscreme|softeis', draw(c) {
    poly(c, [[-14, 0], [14, 0], [1, 32], [-1, 32]]); paint(c, '#e0a052', W); c.beginPath(); c.moveTo(-8, 3); c.lineTo(5, 20); c.moveTo(8, 3); c.lineTo(-5, 20); ink(c, 2.6, '#a86a2c')
    oval(c, -9, -8, 12); paint(c, '#f39bb0', W); oval(c, 9, -8, 12); paint(c, '#8cd0bd', W); oval(c, 0, -20, 12); paint(c, '#fff0cf', W); gloss(c, -4, -25, 5, 3); oval(c, 4, -31, 4); paint(c, '#d4352f', 3) } },
  { name: 'Brezel', many: 'Brezeln', keys: 'brezel|breze|laugen|brezn', draw(c) {
    const p = () => { c.beginPath(); c.moveTo(-13, 19); c.bezierCurveTo(4, 4, 34, -6, 24, -20); c.bezierCurveTo(16, -30, 2, -18, 0, -6); c.bezierCurveTo(-2, -18, -16, -30, -24, -20); c.bezierCurveTo(-34, -6, -4, 4, 13, 19) }
    p(); ink(c, 18); p(); ink(c, 10, '#b8692c'); c.save(); c.translate(-1, -2); p(); ink(c, 3, '#e39d55'); c.restore(); for (const [x, y] of [[-22, -14], [22, -12], [8, 13], [-10, 15], [0, 1]]) { box(c, x - 2, y - 2, 4, 4, 1); c.fillStyle = CREAM; c.fill() } } },
  { name: 'Donut', many: 'Donuts', keys: 'donut|doughnut|krapfen|berliner', draw(c) {
    oval(c, 0, 0, 27, 24); paint(c, '#dca05a', W); blob(c, [[-24, -3], [-16, -18], [0, -23], [16, -18], [24, -3], [18, 9], [10, 7], [3, 13], [-6, 8], [-15, 12]], 0.55); paint(c, '#ef82a4', 3.4); oval(c, 0, -3, 8, 6); paint(c, '#7d4a35', W)
    for (const [x, y, k, r] of [[-15, -8, CREAM, 0.6], [-6, -16, '#f7c948', 1.8], [8, -15, '#5fb3c4', 0.3], [16, -4, CREAM, 1.3], [11, 4, '#f7c948', 0.4], [-13, 3, '#5fb3c4', 2]] as const) { c.save(); c.translate(x, y); c.rotate(r); box(c, -3.4, -1.4, 6.8, 2.8, 1.4); c.fillStyle = k; c.fill(); c.restore() } } },
  { name: 'Burger', many: 'Burger', keys: 'burger|hamburger|cheeseburger', draw(c) {
    box(c, -25, 11, 50, 14, 7); paint(c, '#d98f45', W); box(c, -27, 3, 54, 11, 5); paint(c, '#7a4128', W); poly(c, [[-25, 3], [25, 3], [12, 12], [5, 4]]); paint(c, '#f7c948', 3); blob(c, [[-28, 0], [-18, -5], [-8, 0], [2, -4], [12, 0], [22, -4], [28, 0], [16, 5], [0, 4], [-16, 5]]); paint(c, '#7cb650', 3.4)
    c.beginPath(); c.moveTo(-26, -5); c.bezierCurveTo(-26, -32, 26, -32, 26, -5); c.closePath(); paint(c, '#e3a052', W); for (const [x, y] of [[-10, -17], [2, -20], [12, -14], [-2, -12]]) { oval(c, x, y, 2.6, 1.6, 0.5); c.fillStyle = '#fff3d6'; c.fill() } gloss(c, -16, -13, 5, 3) } },
  { name: 'Pommes', many: 'Pommes', keys: 'pommes|fritten|currywurst', draw(c) {
    for (const [x, h, r] of [[-15, 26, -0.18], [-8, 33, -0.08], [0, 29, 0.02], [7, 34, 0.08], [15, 27, 0.2], [-3, 24, -0.12]]) { c.save(); c.translate(x, 6); c.rotate(r); box(c, -4, -h, 8, h + 6, 1.5); paint(c, '#f7cf55', 3.6); c.restore() }
    c.beginPath(); c.moveTo(-23, -4); c.quadraticCurveTo(0, 8, 23, -4); c.lineTo(17, 29); c.lineTo(-17, 29); c.closePath(); paint(c, '#d4402f', W); c.beginPath(); c.moveTo(-8, 5); c.lineTo(-6, 27); c.moveTo(8, 5); c.lineTo(6, 27); ink(c, 4, CREAM) } },
  { name: 'Sushi', many: 'Sushi', keys: 'sushi|maki|nigiri', draw(c) {
    box(c, -27, 0, 54, 23, 11); paint(c, '#fffaf0', W); for (const [x, y] of [[-16, 12], [-4, 16], [8, 11], [18, 15]]) { oval(c, x, y, 3, 1.6, 0.5); ink(c, 1.8, '#cfc3b4') }
    blob(c, [[-30, 3], [-24, -12], [0, -18], [24, -12], [30, 3], [16, 0], [0, -3], [-16, 0]]); paint(c, '#f4845f', W); for (const x of [-14, 0, 14]) { line(c, [[x - 4, -13], [x + 4, -2]]); ink(c, 3, '#ffd0b5') } box(c, -6, -19, 12, 43, 2); paint(c, '#23382f', 3.6) } },
  { name: 'Spaghetti', many: 'Spaghetti', keys: 'spaghetti|nudel|pasta|bolognese|carbonara|ramen', draw(c) {
    for (const [x, y, r] of [[-12, 0, 11], [0, -5, 13], [12, 0, 11]]) { oval(c, x, y, r); paint(c, '#f5d078', 4) } for (const [x, y] of [[-13, -1], [0, -8], [12, -1], [-5, 1], [6, 1]]) { c.beginPath(); c.arc(x, y, 6, 2.8, 6); ink(c, 2.4, '#c9953a') }
    blob(c, [[-13, -9], [0, -20], [14, -9], [6, -3], [-6, -3]]); paint(c, '#cf3f2c', 3.6); oval(c, 0, -17, 6); paint(c, '#7a4128', 3.4); c.beginPath(); c.moveTo(-30, 3); c.quadraticCurveTo(0, 9, 30, 3); c.quadraticCurveTo(26, 27, 0, 27); c.quadraticCurveTo(-26, 27, -30, 3); c.closePath(); paint(c, '#4b8fb5', W); line(c, [[-20, 13], [0, 17], [20, 13]]); ink(c, 3.4, CREAM) } },
  { name: 'Kuchen', many: 'Kuchen', keys: 'kuchen|torte|käsekuchen|brownie|keks|schokolade', draw(c) {
    poly(c, [[-28, -5], [24, -14], [28, -5], [28, 22], [-28, 22]]); paint(c, '#f3c47d', W); c.fillStyle = '#d4456a'; c.fillRect(-25, 6, 51, 5); blob(c, [[-29, -5], [-6, -16], [22, -20], [29, -7], [27, 0], [16, -2], [9, 4], [0, -1], [-10, 5], [-18, 0], [-27, 3]], 0.5); paint(c, '#fff3e2', W); oval(c, 6, -21, 6.6); paint(c, '#d4352f', 3.8); gloss(c, 4, -23, 2, 1.4); line(c, [[6, -27], [10, -34]]); ink(c, 2.6) } },
  { name: 'Kaffee', many: 'Kaffee', keys: 'kaffee|cappuccino|espresso|latte|coffee|tee', draw(c) {
    c.beginPath(); c.arc(22, 5, 9, -1.4, 1.6); ink(c, 13); c.beginPath(); c.arc(22, 5, 9, -1.4, 1.6); ink(c, 5, CREAM); c.beginPath(); c.moveTo(-23, -9); c.lineTo(21, -9); c.quadraticCurveTo(20, 26, 0, 26); c.lineTo(-3, 26); c.quadraticCurveTo(-23, 26, -23, -9); c.closePath(); paint(c, CREAM, W); oval(c, -1, -9, 22, 6); paint(c, '#7a4a30', W); oval(c, -3, -9, 9, 2.6); c.fillStyle = '#d9b48c'; c.fill(); blob(c, [[-1, 17], [-9, 8], [-5, 3], [-1, 6], [3, 3], [7, 8]]); c.fillStyle = '#d4402f'; c.fill(); for (const x of [-8, 5]) { line(c, [[x, -18], [x + 4, -24], [x, -30]]); ink(c, 3.4, 'rgba(255,250,240,.9)') } } },
  { name: 'Avocado', many: 'Avocado', keys: 'avocado|guacamole', draw(c) {
    const p: P[] = [[0, -29], [12, -20], [20, 2], [18, 20], [0, 29], [-18, 20], [-20, 2], [-12, -20]]; blob(c, p); paint(c, '#3f6b34', W); c.save(); c.scale(0.76, 0.8); blob(c, p); c.fillStyle = '#d9e08a'; c.fill(); c.restore(); oval(c, 0, 9, 10); paint(c, '#8a5230', 3.6); gloss(c, -3, 6, 3, 2) } },
]
const words = (s: string) => ' ' + s.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '
/** Findet eine passende Zeichnung zu freiem Text: „Pizza Funghi“ → Pizza */
export function match(list: readonly { keys: string }[], s: string): number {
  const w = words(s); return list.findIndex(x => x.keys.split('|').some(k => new RegExp(` ${k}(s|n|en|e)? `, 'u').test(w)))
}
export const foodIndex = (w: Wish) => (typeof w === 'number' ? (FOODS[w] ? w : 0) : match(FOODS, w))
export const foodName = (w: Wish) => (typeof w === 'number' ? (FOODS[w] ?? FOODS[0]).many : w.trim())
export function drawFood(c: Ctx, w: Wish, size = 64) {
  c.save(); c.scale(size / 64, size / 64); const i = foodIndex(w)
  if (i >= 0) FOODS[i].draw(c); else can(c, String(w))
  c.restore()
}
/** Notlösung: Konservendose mit Etikett */
function can(c: Ctx, s: string) {
  const body = () => { c.beginPath(); c.moveTo(-27, -21); c.lineTo(-27, 21); c.quadraticCurveTo(0, 32, 27, 21); c.lineTo(27, -21); c.closePath() }
  body(); paint(c, '#c3cbd0', W); clipTo(c, body, () => { c.beginPath(); c.moveTo(-30, -13); c.quadraticCurveTo(0, -5, 30, -13); c.lineTo(30, 15); c.quadraticCurveTo(0, 25, -30, 15); c.closePath(); c.fillStyle = '#d4402f'; c.fill(); c.beginPath(); c.moveTo(-30, -9); c.quadraticCurveTo(0, -1, 30, -9); c.lineTo(30, 11); c.quadraticCurveTo(0, 20, -30, 11); c.closePath(); c.fillStyle = CREAM; c.fill(); c.fillStyle = 'rgba(40,14,40,.16)'; c.fillRect(14, -30, 20, 70); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-23, -30, 4, 70) })
  body(); ink(c, W); oval(c, 0, -21, 27, 8); paint(c, '#e2e7ea', W); oval(c, 0, -21, 18, 4.6); ink(c, 2.4, '#8d989f'); oval(c, 5, -22, 6, 2.4); ink(c, 2.4, '#5f6b72')
  textIn(c, s, 0, 6, 48, 19, 20, INK)
}
