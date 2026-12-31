import { type P, clamp, lerp } from '../core/math.ts'
import { type Ctx, CREAM, INK, alpha, blob, box, clipTo, curve, dark, ink, light, line, luma, oval, paint, poly, tube } from '../core/paint.ts'
import { DISPLAY, initial } from '../core/text.ts'
import type { Skin } from './face.ts'

export type HandKind = 'back' | 'palm' | 'fist' | 'thumb' | 'relax'
export interface Hand { x: number; y: number; rot: number; kind: HandKind; behind?: boolean; /** Ellbogen nach außen */ bend?: number }
export interface Foot { x: number; y: number; rot: number; dir?: number }

/* ---------- Hände. Handgelenk im Nullpunkt, Finger nach oben, Daumen bei +x ---------- */
export function hand(c: Ctx, kind: HandKind, s: Skin, flip = 1) {
  c.save(); c.scale(flip, 1); c.lineJoin = 'round'
  const O = 5
  const fingers = (fs: { a: P; b: P; w: number }[], palm: P[], thumb: P[] | null, tw = 20) => {
    const th = () => { c.beginPath(); curve(c, thumb!) }
    const all = (o: number, col: string) => {
      for (const f of fs) { c.beginPath(); c.moveTo(...f.a); c.lineTo(...f.b); ink(c, f.w + o * 2, col) }
      blob(c, palm, 0.45); c.fillStyle = col; c.fill(); if (o) ink(c, o * 2, col)
    }
    if (thumb) { th(); ink(c, tw + O * 2); th(); ink(c, tw, s.base) }
    all(O, INK)
    for (const f of fs) { c.beginPath(); c.moveTo(...f.a); c.lineTo(...f.b); ink(c, f.w, s.shade); c.save(); c.translate(-1.6, 0); c.beginPath(); c.moveTo(...f.a); c.lineTo(...f.b); ink(c, f.w - 3.6, s.base); c.restore() }
    blob(c, palm, 0.45); c.fillStyle = s.base; c.fill()
    if (thumb) { th(); ink(c, tw, s.base); c.save(); c.translate(-2, -2); th(); ink(c, tw * 0.34, s.light); c.restore() }
    for (const f of fs) { c.beginPath(); c.moveTo(lerp(f.a[0], f.b[0], 0.3) - 3, lerp(f.a[1], f.b[1], 0.3)); c.lineTo(lerp(f.a[0], f.b[0], 0.9) - 3, lerp(f.a[1], f.b[1], 0.9)); ink(c, f.w * 0.3, s.light) }
  }
  if (kind === 'back' || kind === 'relax') {
    const fs = ([[-27, -88], [-9, -102], [9.5, -102], [27, -89]] as P[]).map(([x, y]) => ({ a: [x * 0.98, -48] as P, b: [x * (kind === 'relax' ? 0.92 : 1.04), y] as P, w: 18.4 }))
    fingers(fs, [[-20, 2], [-31, -26], [-36, -50], [-20, -60], [20, -60], [36, -50], [32, -26], [20, 2]], kind === 'relax' ? [[24, -18], [40, -38], [42, -62]] : [[22, -16], [48, -30], [58, -56]])
    for (const x of [-18, 0, 18]) { c.beginPath(); c.moveTo(x, -56); c.lineTo(x * 1.02, -84); ink(c, 3.6, s.line) }
    for (const [x, y] of [[-27, -53], [-9, -58], [9.5, -58], [27, -53]]) { oval(c, x, y, 8, 5.5); c.fillStyle = alpha(s.blush, 0.6); c.fill(); c.beginPath(); c.arc(x, y - 2, 5.6, 0.35, Math.PI - 0.35); ink(c, 2.8, s.line) }
    for (const x of [-13, 0, 13]) { c.beginPath(); c.moveTo(x * 0.7, -14); c.lineTo(x * 1.1, -40); ink(c, 2.4, alpha(s.line, 0.4)) }
    if (kind === 'relax') { for (const f of fs) { oval(c, f.b[0], f.b[1] - 1, 5.6, 7); c.fillStyle = s.light; c.fill(); ink(c, 2.6, s.line) } oval(c, 42, -65, 5.6, 7); c.fillStyle = s.light; c.fill(); ink(c, 2.6, s.line) }
    else for (const f of fs) for (const d of [15, 19.5]) { c.beginPath(); c.moveTo(f.b[0] - 5, f.b[1] + d + 1); c.quadraticCurveTo(f.b[0], f.b[1] + d - 1.6, f.b[0] + 5, f.b[1] + d + 1); ink(c, 2.4, s.line) }
  } else if (kind === 'palm') {
    const fs = ([[-26, -44, -15, 42], [-9, -52, -4, 50], [9, -52, 7, 48], [25, -44, 20, 38]] as const).map(([x, y, a, len]) => ({ a: [-x, y] as P, b: [-x - Math.sin((a * Math.PI) / 180) * len, y - Math.cos((a * Math.PI) / 180) * len] as P, w: 18 }))
    fingers(fs, [[-19, 2], [-30, -18], [-35, -44], [-18, -58], [18, -58], [35, -44], [31, -20], [19, 2]], [[20, -18], [44, -30], [56, -54]], 21)
    c.fillStyle = alpha(s.blush, 0.55); oval(c, 17, -20, 13, 17, 0.3); c.fill(); oval(c, -20, -22, 10, 16, -0.2); c.fill()
    for (const f of fs) { oval(c, f.b[0], f.b[1], 6.4, 7.4); c.fill() } oval(c, 55, -54, 6.6, 7.4); c.fill()
    line(c, [[31, -38], [14, -36], [4, -22], [5, -4]]); ink(c, 3.2, s.line); line(c, [[30, -44], [6, -40], [-22, -28]]); ink(c, 3.2, s.line); line(c, [[-32, -42], [-12, -48], [4, -56]]); ink(c, 3.2, s.line)
    for (const f of fs) { const mx = lerp(f.a[0], f.b[0], 0.56), my = lerp(f.a[1], f.b[1], 0.56); c.beginPath(); c.moveTo(mx - 6, my); c.quadraticCurveTo(mx, my + 3, mx + 6, my); ink(c, 2.6, s.line) }
  } else {
    const up = kind === 'thumb'
    if (up) { const th = () => { c.beginPath(); curve(c, [[-14, -34], [-18, -56], [-14, -80]]) }; th(); ink(c, 32); th(); ink(c, 22, s.base); c.save(); c.translate(-3, 0); th(); ink(c, 6, s.light); c.restore(); oval(c, -13, -84, 6, 7); c.fillStyle = s.light; c.fill(); ink(c, 2.6, s.line) }
    const p: P[] = [[-19, 0], [-33, -14], [-36, -34], [-24, -52], [8, -55], [31, -46], [37, -28], [30, -8], [18, 1]]
    blob(c, p, 0.5); paint(c, s.base, O * 2 - 0.4); blob(c, p, 0.5); c.fillStyle = s.base; c.fill()
    clipTo(c, () => blob(c, p, 0.5), () => { c.beginPath(); c.moveTo(60, -60); c.quadraticCurveTo(24, -30, 14, 10); c.lineTo(60, 10); c.closePath(); c.fillStyle = alpha(s.shade, 0.5); c.fill(); oval(c, -16, -44, 14, 7, -0.5); c.fillStyle = alpha(s.light, 0.8); c.fill() })
    if (up) for (const y of [-41, -28, -15]) { c.beginPath(); c.moveTo(4, y); c.quadraticCurveTo(20, y - 2, 34, y + 2); ink(c, 3.6, s.line) }
    else {
      for (const x of [-17, 1, 18]) { c.beginPath(); c.moveTo(x, -53); c.quadraticCurveTo(x + 2, -40, x, -30); ink(c, 3.6, s.line) }
      const th = () => { c.beginPath(); curve(c, [[28, -10], [8, -16], [-12, -17]]) }; th(); ink(c, 23, s.line); th(); ink(c, 16.5, s.base); c.save(); c.translate(-1, -3); th(); ink(c, 5, s.light); c.restore()
    }
  }
  c.restore()
}

/* ---------- Kleidung ---------- */
interface Wear { sleeve: 'long' | 'short' | 'none'; cuff?: string; sleeveCol?: string; dress?: boolean; pants?: string; draw(c: Ctx, col: string, sx: number, name: string): void }
const T: P[] = [[-29, 0], [-36, 30], [-38, 66], [0, 69], [38, 66], [36, 30], [29, 0]]
const DRESS: P[] = [[-29, 0], [-33, 34], [-54, 86], [-28, 93], [0, 95], [28, 93], [54, 86], [33, 34], [29, 0]]
const torso = (c: Ctx, p = T) => blob(c, p, 0.4)
/** Grundkörper mit Schatten rechts, dann Muster */
function base(c: Ctx, col: string, inner: () => void, p = T) {
  torso(c, p); c.fillStyle = col; c.fill()
  clipTo(c, () => torso(c, p), () => { inner(); c.beginPath(); c.moveTo(60, -4); c.quadraticCurveTo(14, 34, 20, 100); c.lineTo(70, 100); c.closePath(); c.fillStyle = 'rgba(40,14,40,.2)'; c.fill() })
  torso(c, p); ink(c, 5.4)
}
const neck = (c: Ctx, w = 15, d = 21, col = 'rgba(30,10,20,.35)') => { c.beginPath(); c.moveTo(-w - 4, 4); c.quadraticCurveTo(0, d * 2, w + 4, 4); ink(c, 4, col) }
const pocket = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { box(c, x, y, w, h, 3); ink(c, 3, col) }
const flower = (c: Ctx, x: number, y: number, r: number, col: string, mid = '#f2c230') => { c.fillStyle = col; for (let i = 0; i < 5; i++) { oval(c, x + Math.cos(i * 1.257) * r * 0.7, y + Math.sin(i * 1.257) * r * 0.7, r * 0.55); c.fill() } oval(c, x, y, r * 0.4); c.fillStyle = mid; c.fill() }
const WEAR: Wear[] = [
  { sleeve: 'short', draw: (c, col) => base(c, col, () => neck(c)) },
  { sleeve: 'long', draw(c, col) { const s = luma(col) > 0.7 ? '#c8402c' : CREAM; base(c, col, () => { for (const y of [18, 33, 48, 63]) { c.beginPath(); c.moveTo(-44, y); c.quadraticCurveTo(0, y + 6, 44, y); ink(c, 6.4, s) } neck(c, 15, 20, INK) }) } },
  { sleeve: 'long', draw(c, col, sx) { base(c, col, () => { box(c, -22, 42, 44, 40, 10); ink(c, 3.6, dark(col, 0.35)) }); blob(c, [[-34, 0], [-24, 17], [0, 24], [24, 17], [34, 0], [0, -6]]); paint(c, light(col, 0.12), 5); for (const q of [-1, 1]) { line(c, [[q * 9, 20], [q * 10 + sx * 0.05, 34], [q * 9 + sx * 0.12, 44]]); ink(c, 5.6); ink(c, 2.6, CREAM) } } },
  { sleeve: 'long', cuff: 'light', draw(c, col) { const l = light(col, 0.2); base(c, CREAM, () => { for (const q of [-1, 1]) { poly(c, [[q * 12, -4], [q * 13, 72], [q * 60, 72], [q * 60, -4]]); paint(c, col, 5); pocket(c, q > 0 ? 18 : -33, 24, 14, 16, l); line(c, [[q * 16, 6], [q * 30, 14]]); ink(c, 4, l) } oval(c, 16.5, 50, 2.6); c.fillStyle = '#f2c94c'; c.fill() }) } },
  { sleeve: 'long', draw(c, col) { base(c, col, () => { c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 72); ink(c, 3.4, dark(col, 0.35)); for (const y of [30, 44, 58]) { oval(c, 0, y, 3); paint(c, CREAM, 1.8) } pocket(c, 11, 28, 15, 14, dark(col, 0.3)) }); for (const q of [-1, 1]) { poly(c, [[0, 21], [q * 22, 4], [q * 27, 18], [q * 13, 30]]); paint(c, light(col, 0.3), 4.4) } } },
  { sleeve: 'short', dress: true, draw(c, col) { base(c, col, () => { c.beginPath(); c.moveTo(-60, 78); c.quadraticCurveTo(0, 92, 60, 78); ink(c, 5, light(col, 0.45)); for (const x of [-20, 0, 20]) { c.beginPath(); c.moveTo(x * 0.6, 42); c.lineTo(x * 1.5, 92); ink(c, 3, dark(col, 0.25)) } neck(c) }, DRESS); line(c, [[-33, 36], [0, 41], [33, 36]]); ink(c, 9); ink(c, 5, light(col, 0.45)) } },
  { sleeve: 'long', sleeveCol: '#f1e8d8', pants: 'col', draw(c, col) { base(c, luma(col) > 0.75 ? '#7fb8c4' : CREAM, () => { poly(c, [[-22, 28], [22, 28], [24, 48], [50, 52], [50, 80], [-50, 80], [-50, 52], [-24, 48]]); paint(c, col, 4.6); pocket(c, -11, 38, 22, 15, dark(col, 0.3)) }); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 19, 32); c.lineTo(q * 26, 3); ink(c, 12); ink(c, 7, col); oval(c, q * 19, 32, 3.6); paint(c, '#f2c94c', 2.4) } } },
  { sleeve: 'long', cuff: '#fff9ee', pants: 'dark', draw(c, col) { base(c, col, () => { poly(c, [[-15, -4], [0, 50], [15, -4]]); paint(c, CREAM, 4); poly(c, [[-5, 16], [5, 16], [6, 38], [0, 46], [-6, 38]]); paint(c, luma(col) > 0.5 ? '#2d5fa8' : '#c8402c', 3.4); for (const q of [-1, 1]) { poly(c, [[q * 14, -4], [q * 27, 12], [q * 20, 22], [q * 2, 52]]); paint(c, light(col, 0.12), 4) } oval(c, 4, 58, 3); c.fillStyle = INK; c.fill() }) } },
  { sleeve: 'long', cuff: 'rib', draw(c, col) { const l = luma(col) > 0.6 ? '#b0503a' : CREAM; base(c, col, () => { for (const [y, k] of [[26, l], [46, l]] as const) { c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -40 + i * 8; i ? c.lineTo(x, y + (i % 2 ? 5 : -4)) : c.moveTo(x, y - 4) } ink(c, 4, k) } for (let x = -32; x <= 32; x += 8) { oval(c, x, 36, 2.1); c.fillStyle = l; c.fill() } c.fillStyle = alpha(dark(col, 0.4), 0.5); for (let x = -36; x < 40; x += 7) c.fillRect(x, 60, 3, 12) }); line(c, [[-23, 6], [0, 21], [23, 6]]); ink(c, 13); ink(c, 7.5, light(col, 0.15)) } },
  { sleeve: 'short', pants: 'short', cuff: 'light', draw(c, col, _s, name) { const l = luma(col) > 0.6 ? '#2d5fa8' : CREAM; base(c, col, () => { c.beginPath(); c.moveTo(-31, 0); c.lineTo(-33, 72); ink(c, 6, l); c.beginPath(); c.moveTo(31, 0); c.lineTo(33, 72); ink(c, 6, l) }); poly(c, [[-14, 6], [0, 22], [14, 6]], false); ink(c, 5, l); c.font = `900 34px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = l; c.fillText(initial(name || '1'), 0, 45) } },
  { sleeve: 'long', cuff: 'light', draw(c, col) { base(c, col, () => { c.beginPath(); c.moveTo(4, 8); c.lineTo(4, 74); ink(c, 3.6, dark(col, 0.35)); for (const y of [26, 42, 58]) { box(c, -7, y - 2.5, 13, 5, 2); paint(c, INK, 0) } pocket(c, 13, 44, 17, 6, dark(col, 0.35)); pocket(c, -30, 44, 17, 6, dark(col, 0.35)); poly(c, [[-26, 6], [-22, 6], [-26, 34], [-30, 34]]); c.fillStyle = light(col, 0.5); c.fill() }); blob(c, [[-27, 0], [-20, 13], [0, 20], [20, 13], [27, 0]]); paint(c, light(col, 0.18), 4.8) } },
  { sleeve: 'none', dress: true, draw(c, col) { const f = luma(col) > 0.6 ? '#d9573f' : CREAM; base(c, col, () => { for (const [x, y] of [[-18, 24], [14, 30], [-32, 56], [-6, 50], [24, 58], [-24, 80], [2, 76], [38, 82]]) flower(c, x, y, 7.4, f) }, DRESS) } },
]
export const wears = WEAR
const PANTS = ['#34456e', '#2f2d3c', '#6d5a45', '#4a5a4c']
export function pantsColor(w: number, col: string, ci: number) {
  const p = WEAR[w].pants; if (p === 'col') return col; if (p === 'dark') return dark(col, 0.22)
  const o = PANTS[(ci * 3 + w) % 4], d = Math.abs(luma(o) - luma(col)); return d < 0.1 ? (luma(col) < 0.3 ? '#8a7a62' : '#2f2d3c') : o
}
export function drawTorso(c: Ctx, w: number, col: string, sx: number, name: string) { WEAR[w].draw(c, col, sx, name) }

export function leg(c: Ctx, q: number, f: Foot, w: number, col: string, ci: number, s: Skin, fk: number) {
  const W = WEAR[w], hip: P = [q * 17, W.dress ? 84 : 60], short = W.pants === 'short', pc = pantsColor(w, col, ci)
  const dx = f.x - hip[0], dy = f.y - hip[1], len = Math.hypot(dx, dy), L = 56, bend = Math.sqrt(Math.max(0, L * L - len * len)) * 0.42, dir = f.dir ?? q
  const knee: P = [(hip[0] + f.x) / 2 + (dy / (len || 1)) * bend * dir, (hip[1] + f.y) / 2 - (dx / (len || 1)) * bend * dir * 0.4 - bend * 0.15]
  const path = (to = 1) => () => { c.moveTo(hip[0], hip[1] - 4); const e: P = [lerp(knee[0], f.x, to), lerp(knee[1], f.y, to)]; c.quadraticCurveTo(knee[0], knee[1], e[0], e[1]) }
  if (W.dress || short) { tube(c, path(), s.base, 15); if (short) { c.lineCap = 'butt'; c.beginPath(); path(0.25)(); ink(c, 32); c.beginPath(); path(0.2)(); ink(c, 23, pc); c.lineCap = 'round' } }
  else {
    tube(c, path(), s.base, 13); tube(c, path(0.42), pc, 23)
    const e: P = [lerp(knee[0], f.x, 0.5), lerp(knee[1], f.y, 0.5)]; c.save(); c.translate(...e); c.rotate(Math.atan2(f.y - knee[1], f.x - knee[0]) - Math.PI / 2); box(c, -16, -7, 32, 13, 4); paint(c, light(pc, 0.22), 4.8); c.restore()
  }
  c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.scale(dir * fk, fk)
  box(c, -8, -9, 16, 12, 2); paint(c, CREAM, 4.4); c.beginPath(); c.moveTo(-7, -5); c.lineTo(7, -5); ink(c, 3, '#c8402c')
  blob(c, [[-13, -2], [8, -3], [14, 5], [30, 9], [35, 18], [-13, 18]], 0.34); paint(c, '#f4f0e6', 5.2)
  c.beginPath(); c.moveTo(-11, 15.5); c.lineTo(33, 15.5); ink(c, 3.4, '#cfc8b6'); c.beginPath(); c.moveTo(-5, 9); c.lineTo(8, 6); ink(c, 3.6, luma(col) > 0.75 ? '#c8402c' : col)
  c.beginPath(); c.moveTo(13, 6); c.lineTo(18, 2); c.moveTo(18, 8); c.lineTo(23, 4); ink(c, 2.6, '#8d877c')
  c.restore()
}

export function armPath(q: number, h: Hand): [P, P, P] {
  const a: P = [q * 28, 15], dx = h.x - a[0], dy = h.y - a[1], len = Math.hypot(dx, dy) || 1, bend = (h.bend ?? 1) * Math.max(0, 74 - len) * 0.6 + (h.bend === undefined ? 5 : 0)
  return [a, [(a[0] + h.x) / 2 + (dy > 0 ? 1 : dy / len > -0.5 ? 1 : 0.4) * q * bend * Math.max(0.35, Math.abs(dy / len)), (a[1] + h.y) / 2 + Math.abs(dx / len) * bend * 0.6], [h.x, h.y]]
}
export function arm(c: Ctx, q: number, h: Hand, w: number, col: string, s: Skin, hk: number) {
  const W = WEAR[w], [a, m, b] = armPath(q, h), stretch = clamp(74 / Math.hypot(b[0] - a[0], b[1] - a[1]), 0.72, 1), th = 19 * stretch
  const sleeve = W.sleeveCol ?? col
  const part = (t: number) => () => { const m2: P = [lerp(a[0], m[0], t), lerp(a[1], m[1], t)], e: P = [lerp(m2[0], lerp(m[0], b[0], t), t), lerp(m2[1], lerp(m[1], b[1], t), t)]; c.moveTo(...a); c.quadraticCurveTo(...m2, ...e) }
  const long = W.sleeve === 'long', cover = long ? clamp(stretch * 1.25 - 0.25, 0.55, 1) : W.sleeve === 'short' ? 0.36 : 0
  if (cover < 1) tube(c, part(1), s.base, Math.min(th, 16 * Math.max(0.8, hk)))
  if (cover) { tube(c, part(cover), sleeve, th + (long ? 3 : 8), 5, long ? 'round' : 'butt'); if (!long) { const e = tEnd(a, m, b, cover); c.save(); c.translate(e[0], e[1]); c.rotate(e[2]); c.beginPath(); c.moveTo(0, -(th + 8) / 2 - 1); c.lineTo(0, (th + 8) / 2 + 1); ink(c, 5); c.restore() } }
  if (long) {
    const e = tEnd(a, m, b, cover), cw = (th + 13) * clamp(hk, 0.85, 1.15), k = W.cuff === 'light' ? light(sleeve, 0.2) : W.cuff === 'rib' ? light(sleeve, 0.12) : W.cuff ?? dark(sleeve, 0.14)
    c.save(); c.translate(e[0], e[1]); c.rotate(e[2]); box(c, -13, -cw / 2, 15, cw, 4); paint(c, k, 5); c.beginPath(); c.moveTo(-8, -cw * 0.3); c.lineTo(-8, cw * 0.12); ink(c, 3, light(k, 0.35)); c.restore()
  }
}
function tEnd(a: P, m: P, b: P, t: number): [number, number, number] {
  const u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]
  return [x, y, Math.atan2(2 * u * (m[1] - a[1]) + 2 * t * (b[1] - m[1]), 2 * u * (m[0] - a[0]) + 2 * t * (b[0] - m[0]))]
}
export { flower }
