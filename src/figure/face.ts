import { type P, TAU, clamp, lerp } from '../core/math.ts'
import { type Ctx, INK, alpha, blob, box, clipTo, curve, dark, ink, light, line, luma, mix, oval, paint } from '../core/paint.ts'
import type { Head } from './head.ts'

export type Mood = 'rest' | 'happy' | 'oh' | 'strain' | 'sad' | 'chew' | 'closed' | 'grump' | 'smug'
export interface Skin { base: string; line: string; shade: string; blush: string; light: string; lip: string; nose: string }
const skins = new Map<string, Skin>()
export function skin(base: string): Skin {
  let s = skins.get(base); if (s) return s
  const d = luma(base) < 0.45
  s = { base, line: mix(base, d ? '#1d0b0a' : '#9a3b2c', d ? 0.45 : 0.48), shade: mix(base, d ? '#2a0f1c' : '#b5583f', d ? 0.34 : 0.3), blush: mix(base, d ? '#c0403a' : '#f0705f', d ? 0.36 : 0.45), light: mix(base, '#fff3e4', d ? 0.2 : 0.42), lip: mix(base, d ? '#b0404a' : '#c94a50', d ? 0.4 : 0.55), nose: mix(base, d ? '#b8483c' : '#f08672', d ? 0.24 : 0.42) }
  skins.set(base, s); return s
}
export interface F {
  c: Ctx; g: Head; s: Skin; hair: string
  /** Blick -1..1, Drehung -1..1 */
  lx: number; ly: number; turn: number; pitch: number
  blink: number; mood: Mood; t: number
  eyeK: number; noseK: number
}
/** Lage der Gesichtsteile, abhängig von Kopfform, Reglern und Drehung */
export function layout(f: F) {
  const { g } = f, w = g.hw(-10), r = 27 * (0.78 + f.eyeK * 0.44) * clamp(w / 105, 0.9, 1.08)
  const dx = clamp(Math.max(r + 9, w * 0.375), 0, w - r - 9), py = f.pitch * 8
  const eyeY = lerp(g.top, g.chin, 0.47) + py, noseY = lerp(g.top, g.chin, 0.615) + py * 1.5, nk = 0.62 + f.noseK * 0.76
  const mouthY = lerp(noseY + 14 * nk, g.chin, 0.44) + py * 0.6
  return { r, dx, eyeY, noseY, nk, mouthY, ex: f.turn * 15, nx: f.turn * 24, mx: f.turn * 18, w }
}
export type Lay = ReturnType<typeof layout>

/* ---------- Augen ---------- */
interface Eye { w: number; h: number; tilt: number; lid: number; lidTilt?: number; iris: number; lash?: 1 | 2 | 3; crease?: boolean; dot?: boolean; top?: number }
const EYES: Eye[] = [
  { w: 1, h: 1.06, tilt: 0, lid: 0.1, iris: 0.6 }, { w: 1.04, h: 1.02, tilt: 0, lid: 0.36, iris: 0.62, crease: true },
  { w: 1.12, h: 0.8, tilt: -0.12, lid: 0.12, iris: 0.72, lash: 1 }, { w: 1.1, h: 0.56, tilt: -0.06, lid: 0.14, iris: 0.92 },
  { w: 0.46, h: 0.62, tilt: 0, lid: 0, iris: 1, dot: true }, { w: 1.16, h: 1.26, tilt: 0, lid: 0, iris: 0.72 },
  { w: 1.02, h: 1.02, tilt: -0.05, lid: 0.13, iris: 0.66, lash: 2 }, { w: 1.06, h: 0.98, tilt: 0.2, lid: 0.26, lidTilt: 0.16, iris: 0.68, crease: true },
  { w: 1.16, h: 0.84, tilt: -0.24, lid: 0.18, iris: 0.72, lash: 3 }, { w: 1.12, h: 0.66, tilt: -0.02, lid: 0.18, iris: 0.86, lash: 1, top: 0.7 },
]
export function eyes(f: F, l: Lay, type: number, col: string) {
  const { c, s } = f, e = EYES[type] ?? EYES[0]
  const happy = f.mood === 'closed', squint = f.mood === 'strain' ? 0.5 : f.mood === 'happy' ? 0.06 : f.mood === 'grump' ? 0.3 : f.mood === 'smug' ? 0.34 : 0
  const wide = f.mood === 'oh' ? 1.14 : 1
  for (const q of [-1, 1]) {
    const far = 1 - clamp(f.turn * q) * 0.14, x = q * l.dx + l.ex * (1 - 0.15 * clamp(f.turn * q)), w = l.r * e.w * far * wide, h = l.r * e.h * wide
    c.save(); c.translate(x, l.eyeY); c.rotate(e.tilt * q)
    if (e.dot) {
      if (happy || f.blink > 0.6) { c.beginPath(); c.arc(0, h * 0.4, l.r * 0.5, Math.PI * 1.15, Math.PI * 1.85); ink(c, 6.5) } else {
        const sy = 1 - f.blink * 0.8 - squint * 0.6
        oval(c, f.lx * 5, f.ly * 4, w, h * sy); c.fillStyle = mix(col, '#140d12', 0.78); c.fill(); ink(c, 4)
        oval(c, f.lx * 5 - w * 0.3, f.ly * 4 - h * 0.36 * sy, w * 0.32, h * 0.26 * sy); c.fillStyle = '#fff'; c.fill()
      }
      c.restore(); continue
    }
    // Schatten der Augenhöhle
    oval(c, 0, 1, w + 6, h + 6); c.fillStyle = alpha(s.shade, 0.4); c.fill()
    if (happy) { c.beginPath(); c.arc(0, h * 0.42, w * 0.86, Math.PI * 1.14, Math.PI * 1.86); ink(c, 6.5); c.restore(); continue }
    const shape = () => { blob(c, [[0, -h * (e.top ?? 1)], [w * 0.72, -h * 0.7 * (e.top ?? 1)], [w, 0], [w * 0.7, h * 0.72], [0, h], [-w * 0.7, h * 0.72], [-w, 0], [-w * 0.72, -h * 0.7 * (e.top ?? 1)]], 0.52) }
    clipTo(c, shape, () => {
      c.fillStyle = '#fffdf6'; c.fillRect(-w - 2, -h - 2, w * 2 + 4, h * 2 + 4)
      const ir = l.r * e.iris * (f.mood === 'oh' ? 0.82 : 1), ix = clamp(f.lx * 0.42 * w + f.turn * 4 - q * 1.5, -w * 0.5, w * 0.5), iy = f.ly * h * 0.3 + (e.lid > 0.25 ? h * 0.12 : h * 0.04)
      oval(c, ix, iy, ir); c.fillStyle = dark(col, 0.42); c.fill()
      oval(c, ix, iy, ir * 0.84); c.fillStyle = col; c.fill()
      c.beginPath(); c.arc(ix, iy, ir * 0.66, 0.25, 2.4); ink(c, ir * 0.24, light(col, 0.34))
      oval(c, ix, iy, ir * 0.52); c.fillStyle = '#120d14'; c.fill()
      oval(c, ix - ir * 0.34, iy - ir * 0.4, ir * 0.29); c.fillStyle = '#fff'; c.fill()
      oval(c, ix + ir * 0.34, iy + ir * 0.36, ir * 0.14); c.fill()
      if (type === 5) { oval(c, ix + ir * 0.42, iy - ir * 0.24, ir * 0.12); c.fill() }
      c.fillStyle = 'rgba(60,20,50,.16)'; c.fillRect(-w - 2, -h - 2, w * 2 + 4, h * 0.52)
      // Lid
      const L = clamp(Math.max(f.mood === 'oh' ? 0 : e.lid, squint) + (1 - Math.max(e.lid, squint)) * f.blink), y = lerp(-h * (e.top ?? 1) - 3, h * 0.8, L), til = ((e.lidTilt ?? 0) + (f.mood === 'sad' ? 0.22 : f.mood === 'grump' ? -0.3 : 0)) * q * w
      if (L > 0.02) { c.beginPath(); c.moveTo(-w - 4, -h - 6); c.lineTo(w + 4, -h - 6); c.lineTo(w + 4, y + til); c.quadraticCurveTo(0, y + (L > 0.7 ? 8 : -4), -w - 4, y - til); c.closePath(); c.fillStyle = mix(s.base, s.nose, 0.75); c.fill(); ink(c, 5) }
      if (f.mood === 'happy' || f.mood === 'strain') { const b = f.mood === 'strain' ? 0.62 : 0.74; c.beginPath(); c.moveTo(-w - 4, h + 6); c.lineTo(-w - 4, h * b + 6); c.quadraticCurveTo(0, h * b - 8, w + 4, h * b + 6); c.lineTo(w + 4, h + 6); c.closePath(); c.fillStyle = s.base; c.fill(); ink(c, 4, s.line) }
    })
    shape(); ink(c, 5.4)
    const T = e.top ?? 1
    if (e.lash) { c.beginPath(); c.moveTo(-w * 0.95, -h * 0.18); c.quadraticCurveTo(-w * 0.6, -h * 1.06 * T, 0, -h * 1.02 * T); c.quadraticCurveTo(w * 0.6, -h * 1.06 * T, w * 0.95, -h * 0.18); ink(c, e.lash === 1 ? 7.5 : 8) }
    if (e.lash === 2) for (const [a, b] of [[0.98, 0.32], [0.8, 0.7], [0.5, 0.98]]) { c.beginPath(); c.moveTo(q * w * a, -h * b); c.quadraticCurveTo(q * (w * a + 5), -h * b - 3, q * (w * a + 9), -h * b - 10); ink(c, 4.8) }
    if (e.lash === 3) { c.beginPath(); c.moveTo(q * w * 0.7, -h * 0.72); c.quadraticCurveTo(q * (w + 6), -h * 0.45, q * (w + 15), -h * 0.72); c.quadraticCurveTo(q * (w + 4), h * 0.1, q * w * 0.94, -h * 0.02); c.closePath(); paint(c, INK, 2) }
    if (e.crease) { c.beginPath(); c.moveTo(-w * 0.7, h * 1.16); c.quadraticCurveTo(0, h * 1.42, w * 0.7, h * 1.16); ink(c, 3.4, alpha(s.line, 0.7)) }
    c.restore()
  }
}

/* ---------- Brauen ---------- */
export function brows(f: F, l: Lay, type: number, haircol: string) {
  if (type === 8) return
  const { c } = f, col = luma(haircol) > 0.72 ? mix(haircol, '#a88f6c', 0.6) : dark(haircol, 0.18), thick = [10, 14.5, 5, 9.5, 8, 14, 11, 10, 0][type]
  const lift = (f.mood === 'oh' ? -12 : f.mood === 'happy' ? -5 : f.mood === 'grump' ? 7 : f.mood === 'strain' ? 5 : f.mood === 'sad' ? -3 : 0) + f.blink * 2.5
  const ang = f.mood === 'grump' || f.mood === 'strain' ? 0.34 : f.mood === 'sad' ? -0.34 : f.mood === 'oh' ? -0.08 : 0
  const y0 = Math.max(l.eyeY - l.r * 1.12 - 12, f.g.top + 32), W = clamp(l.r * 0.95, 21, 30)
  for (const q of [-1, 1]) {
    const x = q * (l.dx + 1) + l.ex * 1.1, up = type === 7 ? (q > 0 ? -9 : 2) : 0, bow = [6, 6, 6, 0, 13, 7, 4, 5, 0][type]
    c.save(); c.translate(x, y0 + lift + up); c.rotate(q * (ang + (type === 3 ? 0 : 0.1)))
    c.beginPath(); c.moveTo(-W * q, 3); c.quadraticCurveTo(0, -bow - 4, W * q, 4)
    if (thick >= 8 || luma(col) > 0.3) ink(c, thick + 3.6, luma(col) < 0.16 ? col : INK)
    ink(c, thick, col)
    if (type === 5) for (const w of [8.5, 5]) for (let i = -3; i <= 2; i++) { c.beginPath(); c.moveTo(i * 8 * q, -4); c.lineTo((i * 8 + 5) * q, -13 + Math.abs(i)); ink(c, w, w > 6 ? (luma(col) < 0.16 ? col : INK) : col) }
    if (type === 5) { c.beginPath(); c.moveTo(-W * q, 3); c.quadraticCurveTo(0, -bow - 4, W * q, 4); ink(c, thick, col) }
    c.restore()
  }
  if (type === 6) { c.beginPath(); c.moveTo(-l.dx + 14 + l.ex, y0 + lift + 1); c.quadraticCurveTo(l.ex * 1.2, y0 + lift + 7, l.dx - 14 + l.ex, y0 + lift + 1); ink(c, thick + 4, luma(col) < 0.16 ? col : INK); ink(c, thick - 1, col) }
}

/* ---------- Nase ---------- */
export function nose(f: F, l: Lay, type: number) {
  const { c, s } = f, holes = (x: number, y: number, r = 4) => { for (const q of [-1, 1]) { c.beginPath(); c.arc(q * x, y, r, Math.PI * 0.95, Math.PI * 2.05); ink(c, 3.8, s.line) } }
  const gl = (x: number, y: number, a = 7, b = 5) => { oval(c, x, y, a, b, -0.6); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill() }
  c.save(); c.translate(l.nx, l.noseY); c.scale(l.nk, l.nk)
  const F0 = (p: P[], t = 0.5) => { blob(c, p, t); paint(c, s.nose, 5.2 / Math.max(0.8, l.nk)) }
  switch (type) {
    case 0: F0([[0, -25], [19, -16], [27, 4], [18, 17], [6, 17], [0, 20], [-6, 17], [-18, 17], [-27, 4], [-19, -16]]); gl(-10, -7, 9, 6); holes(10, 13, 4.5); break
    case 1: F0([[0, -13], [13, -8], [17, 4], [9, 13], [0, 12], [-9, 13], [-17, 4], [-13, -8]]); gl(-5, -4, 5, 3.6); holes(6.5, 8, 3); break
    case 2: F0([[0, -42], [8, -30], [11, -6], [19, 10], [14, 22], [0, 25], [-14, 22], [-19, 10], [-11, -6], [-8, -30]]); gl(-6, 6, 6, 8); holes(9, 21, 3.4); break
    case 3: { const d = f.turn < -0.2 ? -1 : 1; c.scale(d, 1); F0([[-4, -38], [7, -32], [18, -14], [25, 8], [16, 20], [3, 17], [-12, 18], [-14, 8], [-7, -8]]); gl(6, -8, 5, 9); c.beginPath(); c.arc(-3, 14, 4.5, Math.PI, TAU); ink(c, 3.6, s.line); break }
    case 4: F0([[0, -22], [11, -12], [18, -2], [31, 6], [28, 18], [12, 18], [0, 21], [-12, 18], [-28, 18], [-31, 6], [-18, -2], [-11, -12]]); gl(-7, -3, 8, 6); holes(15, 15, 4.6); break
    case 5: oval(c, 0, 3, 12, 10.5); paint(c, s.nose, 5 / Math.max(0.8, l.nk)); gl(-4, -1, 4, 3); break
    case 6: { const d = f.turn < -0.2 ? -1 : 1; c.scale(d, 1); F0([[-5, -34], [5, -30], [16, -6], [28, 12], [18, 18], [2, 16], [-13, 17], [-12, 4]], 0.34); gl(6, -2, 4, 8); break }
    default: c.beginPath(); c.moveTo(-9, 5); c.quadraticCurveTo(-4, 13, 2, 9); c.quadraticCurveTo(7, 13, 11, 5); ink(c, 5, s.line); oval(c, -2, -4, 6, 5); c.fillStyle = alpha(s.light, 0.7); c.fill()
  }
  c.restore()
}

/* ---------- Mund ---------- */
const MOUTHIN = '#6b1a22', TONGUE = '#ec7476'
function open(c: Ctx, w: number, h: number, teeth: number, tongue = true) {
  const p = () => { c.beginPath(); c.moveTo(-w, -h * 0.34); c.quadraticCurveTo(0, h * 0.02, w, -h * 0.34); c.quadraticCurveTo(w * 0.82, h * 0.98, 0, h); c.quadraticCurveTo(-w * 0.82, h * 0.98, -w, -h * 0.34); c.closePath() }
  clipTo(c, p, () => {
    c.fillStyle = MOUTHIN; c.fillRect(-w, -h, w * 2, h * 3)
    if (tongue) { oval(c, 0, h * 0.98, w * 0.52, h * 0.4); c.fillStyle = TONGUE; c.fill() }
    c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, -h); c.lineTo(w * 0.86, h * 0.14); c.quadraticCurveTo(0, h * 0.42, -w * 0.86, h * 0.14); c.closePath(); c.fillStyle = '#fffdf6'; c.fill()
    if (teeth === 1) { c.fillStyle = MOUTHIN; c.fillRect(-4, -h, 8, h * 1.6) } else { c.beginPath(); c.moveTo(0, -h); c.lineTo(0, h * 0.28); ink(c, 2.6, '#6b3a34') }
    if (teeth === 2) braces(c, w * 0.8, h * 0.1)
  })
  p(); ink(c, 5.2)
}
function braces(c: Ctx, w: number, y: number) { c.beginPath(); c.moveTo(-w, y - 2); c.quadraticCurveTo(0, y + 5, w, y - 2); ink(c, 2.4, '#8a95a3'); for (let i = -2; i <= 2; i++) { box(c, i * w * 0.38 - 3.4, y - 2, 6.8, 6.8, 1.5); paint(c, '#c9d3de', 1.8, '#5f6b7a') } }
export function mouth(f: F, l: Lay, type: number) {
  const { c, s, t } = f, k = clamp(f.g.hw(l.mouthY) / 82, 0.72, 1.08), teeth = type === 5 ? 1 : type === 9 ? 2 : 0, lips = type === 4 || type === 6
  const corner = (x: number, y: number, d: number) => { c.beginPath(); c.arc(x - d * 4, y, 7, d > 0 ? -0.9 : Math.PI - 0.6, d > 0 ? 0.6 : Math.PI + 0.9); ink(c, 3.4, s.line) }
  c.save(); c.translate(l.mx, l.mouthY); c.scale(k, k)
  switch (f.mood) {
    case 'happy': case 'closed': if (lips) { blob(c, [[-35, -10], [0, -5], [35, -10], [27, 16], [0, 28], [-27, 16]]); paint(c, s.lip, 4.6) } open(c, lips ? 28 : 33, lips ? 19 : 24, teeth); corner(38, -9, 1); corner(-38, -9, -1); break
    case 'oh': oval(c, 0, 3, 11, 14); paint(c, MOUTHIN, lips ? 9 : 5.2, lips ? s.lip : INK); if (lips) { oval(c, 0, 3, 16, 19); ink(c, 4) } oval(c, 0, 12, 6, 4); c.fillStyle = TONGUE; c.fill(); break
    case 'strain':
      box(c, -25, -9, 50, 19, 8); paint(c, '#fffdf6', 5.2); c.beginPath(); c.moveTo(-23, 0); c.lineTo(23, 0); for (const x of [-12, 0, 12]) { if (teeth !== 1 || x) { c.moveTo(x, -7); c.lineTo(x, 8) } } ink(c, 2.8, '#6b3a34'); if (teeth === 1) { c.fillStyle = MOUTHIN; c.fillRect(-4, -7, 8, 7) } if (teeth === 2) braces(c, 20, -4)
      blob(c, [[13, 5], [24, 5], [25, 14], [19, 18], [13, 13]]); paint(c, TONGUE, 3.6); break
    case 'sad': c.beginPath(); c.moveTo(-18, 10); c.quadraticCurveTo(0, -10, 18, 10); ink(c, 5.6); c.beginPath(); c.moveTo(-7, 15); c.lineTo(7, 15); ink(c, 3.4, s.line); break
    case 'grump': c.beginPath(); c.moveTo(-20, 7); c.quadraticCurveTo(-6, -5, 6, 0); c.quadraticCurveTo(14, 3, 20, 9); ink(c, 5.8); break
    case 'chew': { const a = Math.sin(t * 15) * 3; blob(c, [[-15, 0], [0, -7 + a], [15, 0], [0, 7 - a]]); paint(c, s.lip, 5); break }
    case 'smug': c.beginPath(); c.moveTo(-19, 2); c.quadraticCurveTo(6, 13, 25, -7); ink(c, 5.4); corner(29, -8, 1); break
    default:
      switch (type) {
        case 1: open(c, 32, 23, 0); corner(37, -9, 1); corner(-37, -9, -1); break
        case 2: case 5: case 9: {
          const p = () => { c.beginPath(); c.moveTo(-32, -9); c.quadraticCurveTo(0, 3, 32, -9); c.quadraticCurveTo(22, 17, 0, 17); c.quadraticCurveTo(-22, 17, -32, -9); c.closePath() }
          p(); c.fillStyle = '#fffdf6'; c.fill()
          clipTo(c, p, () => { c.beginPath(); for (const x of type === 2 ? [-20, -10, 0, 10, 20] : [-14, 14]) { c.moveTo(x, -10); c.lineTo(x * 0.94, 20) } ink(c, 2.4, '#b59a8c'); if (type === 5) { c.fillStyle = MOUTHIN; c.fillRect(-5, -6, 10, 26) } if (type === 9) braces(c, 24, 3) })
          p(); ink(c, 5.2); corner(37, -8, 1); corner(-37, -8, -1); break
        }
        case 3: c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(0, 7, 10, 0); ink(c, 5.4); break
        case 4: blob(c, [[-27, 0], [-13, -10], [-4, -10], [0, -7], [4, -10], [13, -10], [27, 0], [14, 12], [0, 15], [-14, 12]]); paint(c, s.lip, 5); c.beginPath(); c.moveTo(-23, 0); c.quadraticCurveTo(-8, 3, 0, 0); c.quadraticCurveTo(8, 3, 23, 0); ink(c, 3.8); oval(c, -6, 7, 6, 2.6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); break
        case 6: blob(c, [[-13, 0], [-7, -10], [0, -7], [7, -10], [13, 0], [6, 10], [-6, 10]]); paint(c, s.lip, 5); c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); ink(c, 3.6); break
        case 7: c.beginPath(); c.moveTo(-22, 5); c.quadraticCurveTo(4, 10, 24, -8); ink(c, 5.6); corner(28, -10, 1); break
        case 8: c.beginPath(); c.moveTo(-26, -5); c.quadraticCurveTo(0, 12, 26, -5); ink(c, 5.4); blob(c, [[1, 4], [19, 0], [20, 14], [12, 21], [3, 15]]); paint(c, TONGUE, 4.6); c.beginPath(); c.moveTo(10, 4); c.lineTo(12, 12); ink(c, 2.8, '#b84a50'); break
        default: c.beginPath(); c.moveTo(-22, -1); c.quadraticCurveTo(0, 14, 22, -4); ink(c, 5.4); corner(26, -6, 1); c.beginPath(); c.moveTo(-7, 16); c.quadraticCurveTo(0, 19, 7, 16); ink(c, 3.4, s.line)
      }
  }
  c.restore()
}

/* ---------- Bart ---------- */
/** Bartform unter dem Mund: folgt der Kieferlinie jeder Kopfform */
function jaw(g: Head, y0: number, k: number, long: number, sx: number, sy: number, spikes = false): P[] {
  const p: P[] = [], n = spikes ? 14 : 12
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = lerp(98, 262, u), e = g.at(a, 1), m = Math.sin(u * Math.PI), kk = 1 + (k - 1) * Math.min(1, m * 1.6 + 0.35)
    const z = spikes && i % 2 && i > 1 && i < n - 1 ? 7 : 0
    p.push([e[0] * kk * (1 - long * 0.0016 * m) + sx * m * m * (long / 60), Math.max(y0, e[1] * kk) + long * m ** 3 + z + sy * m * m * (long / 90)])
  }
  return p
}
export function beard(f: F, l: Lay, type: number, sx: number, sy: number) {
  const { c, g, s } = f, col = f.hair, my = l.mouthY, mx = l.mx, shine = luma(col) < 0.2 ? mix(col, '#7d86c4', 0.45) : light(col, 0.35), top = l.eyeY + l.r * 0.5
  if (type === 1) {
    clipTo(c, () => g.path(c), () => {
      c.beginPath(); c.moveTo(-140, 8); curve(c, [[-105, top - 4], [-70, l.noseY + 6], [-34 + mx, l.noseY + 16], [mx, l.noseY + 12], [34 + mx, l.noseY + 16], [70, l.noseY + 6], [105, top - 4]], false, 0.5, false); c.lineTo(140, 140); c.lineTo(-140, 140); c.closePath(); c.fillStyle = alpha(mix(col, '#6d6a70', 0.4), 0.3); c.fill()
      for (let i = 0; i < 64; i++) {
        const x = ((i * 0.7549) % 1) * 2 - 1, y = lerp(l.noseY + 14, g.chin - 7, (i * 0.5698) % 1), X = x * g.hw(y) * 0.92
        if (Math.abs(X - mx) < 42 && Math.abs(y - my) < 20) continue
        c.beginPath(); c.moveTo(X, y); c.lineTo(X + (x > 0 ? 2.6 : -2.6), y + 7); ink(c, 3, alpha(dark(col, 0.2), 0.62))
      }
    }); return
  }
  const full = (k: number, long: number) => {
    const o = jaw(g, 0, k, long, sx, sy, true)
    const inn: P[] = [[-g.hw(6) + 9, 12], [-g.hw(30) + 26, 34], [-42 + mx, l.noseY + 18], [-18 + mx, l.noseY + 15], [mx, l.noseY + 20], [18 + mx, l.noseY + 15], [42 + mx, l.noseY + 18], [g.hw(30) - 26, 34], [g.hw(6) - 9, 12]]
    const p = () => { c.beginPath(); curve(c, o); curve(c, inn, false, 0.5, false); c.closePath() }
    p(); c.fillStyle = col; c.fill()
    clipTo(c, p, () => { c.beginPath(); c.moveTo(130, -20); curve(c, [[96, 0], [70, 60], [20, g.chin - 6 + long * 0.6], [-30, g.chin + 10 + long]], false, 0.5, false); c.lineTo(150, 260); c.closePath(); c.fillStyle = alpha(dark(col, 0.4), 0.45); c.fill() })
    p(); ink(c, 5.2)
    for (const [x, d] of [[-62, -4], [-38, 4], [-14, 10], [14, 10], [38, 4], [60, -4]]) { const y = Math.min(my + 30 + d, g.chin - 8); line(c, [[x * 0.95, y - 10], [x + sx * 0.2, y + 8 + long * 0.45]]); ink(c, 3.8, x < 0 ? shine : dark(col, 0.35)) }
    // Mundöffnung in Hautfarbe, damit der Mund lesbar bleibt
    oval(c, mx, my + 1, 40 * clamp(g.hw(my) / 82, 0.7, 1.05), 23); c.fillStyle = s.base; c.fill(); ink(c, 3.6, dark(col, 0.45))
  }
  if (type === 6) full(1.09, 5)
  if (type === 7) full(1.12, 62)
  if (type === 5) { const w = 30, o: P[] = [[-w + mx, my - 2], [-w + mx + 2, my + 20], [-18 + mx, g.chin + 5], [mx, g.chin + 14], [18 + mx, g.chin + 5], [w + mx - 2, my + 20], [w + mx, my - 2], [22 + mx, my + 12], [mx, my + 20], [-22 + mx, my + 12]]; blob(c, o); paint(c, col, 4.8); line(c, [[mx - 6, my + 28], [mx - 6, g.chin + 4]]); ink(c, 3.6, shine) }
  if (type === 8) { const p: P[] = [[-13 + mx, g.chin - 16], [-15 + mx, g.chin + 4], [-4 + mx + sx * 0.4, g.chin + 34 + sy * 0.3], [3 + mx + sx * 0.4, g.chin + 36 + sy * 0.3], [15 + mx, g.chin + 4], [13 + mx, g.chin - 16], [mx, g.chin - 21]]; blob(c, p); paint(c, col, 4.8); line(c, [[mx - 5, g.chin - 8], [mx - 3 + sx * 0.3, g.chin + 20]]); ink(c, 3.6, shine) }
  if (type === 9) for (const q of [-1, 1]) {
    const p: P[] = [0, 14, 30, 48].map(y => [q * (g.hw(y) + 5), y] as P), i: P[] = [[q * (g.hw(56) - 26), 58], [q * (g.hw(40) - 34), 44], [q * (g.hw(18) - 20), 20], [q * (g.hw(0) - 13), 0]]
    blob(c, [...p, ...i]); paint(c, col, 4.8); line(c, [[q * (g.hw(10) - 6), 10], [q * (g.hw(36) - 14), 38]]); ink(c, 3.6, q < 0 ? shine : dark(col, 0.35))
  }
}
/** Schnurrbart: liegt über dem Mund und unter der Nase */
export function moustache(f: F, l: Lay, type: number, sx: number, sy: number) {
  if (![2, 3, 4, 5, 6, 7].includes(type)) return
  const { c } = f, col = f.hair, shine = luma(col) < 0.2 ? mix(col, '#7d86c4', 0.45) : light(col, 0.35), y = Math.min(l.noseY + 17 * Math.min(l.nk, 1.15) + 3, l.mouthY - 10)
  const k = clamp(f.g.hw(l.mouthY) / 82, 0.75, 1.05)
  c.save(); c.translate(l.mx, y); c.scale(k, k)
  for (const q of [-1, 1]) {
    c.save(); c.scale(q, 1); const s = sx * q * 0.18, v = sy * 0.12
    const p: P[] = type === 3 ? [[-1, -7], [22, -6], [42, 6], [48 + s, 24 + v], [36 + s, 25 + v], [18, 16], [-1, 13]]
      : type === 4 ? [[-1, -5], [18, -6], [34, 3], [48, 1], [58 + s, -14 + v], [54 + s, -20 + v], [64 + s, -12 + v], [56, 9], [36, 14], [14, 8], [-1, 6]]
        : [[-1, -5], [18, -6], [34, 3], [41 + s, 13 + v], [28, 12], [12, 8], [-1, 7]]
    blob(c, p, 0.42); paint(c, col, 4.8); c.beginPath(); c.moveTo(9, 1); c.quadraticCurveTo(24, 0, 33, 8); ink(c, 3.4, q < 0 ? shine : dark(col, 0.35)); c.restore()
  }
  if (type === 3 || type === 4 || type >= 5 || type === 2) { c.fillStyle = col; c.fillRect(-3, -4, 6, 9) }
  c.restore()
}

/* ---------- Hautdetails ---------- */
export function freckles(f: F, l: Lay, type: number) {
  const { c, s, g } = f, y = l.eyeY + l.r + 12
  if (type === 1 || type === 2) {
    c.fillStyle = alpha(s.line, 0.72)
    const p: Q3[] = type === 1 ? [[-10, 0, 3.2], [2, 7, 2.8], [12, -1, 3]] : [[-18, 2, 3], [-8, -5, 2.6], [-4, 7, 3.2], [7, 0, 2.8], [14, 9, 2.6], [18, -4, 3], [0, 16, 2.4], [-15, 13, 2.6]]
    for (const q of [-1, 1]) for (const [x, dy, r] of p) { oval(c, q * (Math.min(l.dx + 16, g.hw(y) - 24) + x) + l.ex, y + dy, r, r * 0.86); c.fill() }
    if (type === 2) for (const [x, dy] of [[-10, -4], [8, -9], [0, 3]]) { oval(c, l.nx + x * l.nk, l.noseY - 6 + dy, 2.2); c.fill() }
  }
  if (type === 3) { oval(c, l.mx + 36 * clamp(g.hw(l.mouthY) / 82, 0.7, 1), l.mouthY - 15, 4); c.fillStyle = mix(s.line, '#2a1210', 0.65); c.fill() }
  if (type === 4) {
    for (const q of [-1, 1]) { const x = q * (l.dx + l.r * 1.12 + 5) + l.ex; for (const a of [-1, 0, 1]) { c.beginPath(); c.moveTo(x, l.eyeY + a * 6 + 2); c.lineTo(x + q * 11, l.eyeY + a * 12 + 2); ink(c, 3.4, s.line) } c.beginPath(); c.moveTo(q * (18 * l.nk + 9) + l.nx, l.noseY + 9); c.quadraticCurveTo(q * 46 + l.mx, l.noseY + 18, q * 47 + l.mx, l.mouthY - 2); ink(c, 3.4, alpha(s.line, 0.8)) }
    c.beginPath(); c.moveTo(-24, f.g.top + 33); c.quadraticCurveTo(0, f.g.top + 28, 26, f.g.top + 34); ink(c, 3.4, alpha(s.line, 0.7))
  }
}
type Q3 = [number, number, number]

/* ---------- Brille ---------- */
export interface Glasses { lens(): void; bridge(): void }
export function glasses(f: F, l: Lay, type: number, col: string): Glasses {
  const none = { lens() {}, bridge() {} }; if (!type) return none
  const { c, g } = f, y = l.eyeY + (type === 7 ? l.r * 0.85 : 1), base = Math.max(l.r + 7, 29)
  const [w, h] = [[0, 0], [1.04, 1.04], [1.14, 0.92], [1.16, 1.02], [1.16, 0.88], [1.18, 0.9], [1.16, 1.06], [0.96, 0.6], [1.12, 1.12]][type]
  const W = Math.min(base * w, l.dx - 4), H = base * h, frame = [INK, '#d9a730', '#33313d', '#1c1820', col, '#1c1820', '#c9a13a', '#7d3a2c', '#5b3a2a'][type], fw = [0, 5, 6, 10, 7, 7, 5, 5, 8][type]
  const X = (q: number) => q * l.dx + l.ex * 1.06
  const shape = (q: number, o = 0) => {
    const a = W + o, b = H + o
    if (type === 1 || type === 8) oval(c, 0, 0, a, b)
    else if (type === 2 || type === 3) box(c, -a, -b * 0.9, a * 2, b * 1.8, type === 3 ? 13 : 9)
    else if (type === 4) blob(c, [[-q * a * 0.92, -b * 0.6], [q * a * 0.3, -b * 0.86], [q * (a * 1.2), -b * 1.14], [q * a * 1.02, -b * 0.1], [q * a * 0.5, b * 0.8], [-q * a * 0.3, b * 0.86], [-q * a * 0.92, b * 0.3]], 0.44)
    else if (type === 7) { c.beginPath(); c.moveTo(-a, -b * 0.5); c.lineTo(a, -b * 0.5); c.quadraticCurveTo(a, b, 0, b); c.quadraticCurveTo(-a, b, -a, -b * 0.5); c.closePath() }
    else blob(c, [[-q * a * 0.9, -b * 0.86], [q * a * 0.2, -b * 0.94], [q * a * 1.04, -b * 0.8], [q * a * 0.98, b * 0.1], [q * a * 0.5, b * 0.94], [-q * a * 0.3, b * 0.9], [-q * a * 0.86, b * 0.2]], 0.44)
  }
  return {
    lens() {
      for (const q of [-1, 1]) {
        // Bügel bis zum Ohr
        const e = q * (g.hw(l.eyeY) - 1); c.beginPath(); c.moveTo(X(q) + q * W * 0.96, y - H * 0.25); c.lineTo(e, l.eyeY - 6); ink(c, 10); ink(c, 5, frame)
        c.save(); c.translate(X(q), y)
        shape(q); c.fillStyle = type === 5 ? 'rgba(22,18,34,.93)' : type === 6 ? 'rgba(120,84,40,.45)' : 'rgba(205,232,240,.2)'; c.fill()
        clipTo(c, () => shape(q), () => { c.beginPath(); c.moveTo(-W * 0.9, H * 0.5); c.lineTo(W * 0.1, -H * 1.1); c.lineTo(W * 0.5, -H * 1.1); c.lineTo(-W * 0.5, H * 0.8); c.closePath(); c.fillStyle = type === 5 ? 'rgba(150,165,215,.35)' : 'rgba(255,255,255,.26)'; c.fill(); if (type === 8) { oval(c, 0, 0, W * 0.78, H * 0.78); ink(c, 3, 'rgba(255,255,255,.5)') } })
        shape(q); ink(c, fw + 4.6); ink(c, fw, frame)
        c.restore()
      }
    },
    bridge() {
      const a = X(-1) + W * 0.98, b = X(1) - W * 0.98, yy = y - (type === 7 ? H * 0.5 : H * 0.3)
      if (b - a < 1) return
      c.beginPath(); c.moveTo(a, yy); c.quadraticCurveTo((a + b) / 2, yy - 9, b, yy); ink(c, fw + 4.6); ink(c, fw, frame)
      if (type === 6) { c.beginPath(); c.moveTo(a - 4, y - H * 0.8); c.lineTo(b + 4, y - H * 0.8); ink(c, fw + 4); ink(c, fw - 0.5, frame) }
    },
  }
}
