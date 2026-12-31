/**
 * Setzt die Figur zusammen. Nullpunkt ist der Halsansatz, Schuhsohlen bei y = SOLE.
 * Alle Spiele und Menüs zeichnen Figuren ausschließlich hierüber.
 */
import { type P, clamp, lerp, damp, Spring } from '../core/math.ts'
import { type Ctx, CREAM, INK, alpha, blob, box, clipTo, curve, dark, ink, light, line, luma, oval, paint, poly } from '../core/paint.ts'
import { CLOTHCOLS, EYECOLS, HAIRCOLS, SKINS, type Figure } from './options.ts'
import { head } from './head.ts'
import { HC, STYLES } from './hair.ts'
import { type F, type Mood, beard, brows, eyes, freckles, glasses, layout, mouth, moustache, nose, skin } from './face.ts'
import { type Foot, type Hand, arm, drawTorso, hand, leg } from './body.ts'
import { DISPLAY, initial } from '../core/text.ts'

export const SOLE = 130
export interface Pose {
  hands: [Hand, Hand]; feet: [Foot, Foot]
  /** Kopf relativ zum Hals */
  headRot: number; headX: number; headY: number; bodyRot: number
  turn: number; pitch: number; lx: number; ly: number; mood: Mood; blink: number
  /** Stauchung 0 = normal, >0 = geduckt */
  squash: number
  hairX: number; hairY: number
}
export const headScale = (f: Figure) => 0.64 + f.q.head * 0.032
export const handScale = (f: Figure) => 0.56 + f.q.hand * 0.062
/** Oberkante der Haare über dem Hals */
export function topOf(f: Figure) { const g = head(f.o.face), h = STYLES[f.o.hair], hat = [2, 3, 9, 12, 13].includes(f.o.acc); return (g.chin - 12 - g.top + (hat ? [0, 0, 42, 24, 0, 0, 0, 0, 0, 38, 0, 0, 92, 74][f.o.acc] : h.up)) * headScale(f) }

export function drawFigure(c: Ctx, f: Figure, p: Pose, t = 0, only?: 'head') {
  const g = head(f.o.face), s = skin(SKINS[f.o.skin]), hairCol = HAIRCOLS[f.o.haircol], style = STYLES[f.o.hair], col = CLOTHCOLS[f.o.clothcol], hk = handScale(f), hs = headScale(f)
  const accCol = CLOTHCOLS[(f.o.clothcol + 5) % 12], acc = f.o.acc
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'
  if (p.squash) { c.translate(0, SOLE); c.scale(1 + p.squash * 0.35, 1 - p.squash); c.translate(0, -SOLE) }
  const inHead = (d: () => void) => { c.save(); c.translate(p.headX, p.headY); c.rotate(p.headRot); c.scale(hs, hs); c.translate(0, -(g.chin - 12)); d(); c.restore() }
  const inBody = (d: () => void) => { c.save(); c.rotate(p.bodyRot); d(); c.restore() }
  const brim = [2, 3, 13].includes(acc) ? g.top + (acc === 13 ? 28 : 37) : null
  const hc = new HC(c, g, hairCol, p.hairX, p.hairY)
  const hatClip = (d: () => void) => { if (brim === null || f.o.hair === 19) return d(); c.save(); c.beginPath(); c.moveTo(-300, brim + 6); c.lineTo(-110, brim + 6); c.quadraticCurveTo(0, brim - 12, 110, brim + 6); c.lineTo(300, brim + 6); c.lineTo(300, 500); c.lineTo(-300, 500); c.closePath(); c.clip(); d(); c.restore() }

  // Unter Mützen rutschen Pferdeschwanz und Puffs nach unten, der Dutt verschwindet
  const slide = brim === null ? 0 : f.o.hair === 11 ? 46 : f.o.hair === 14 ? 92 : 0
  inHead(() => { if (slide) { c.save(); c.translate(0, slide); style.back?.(hc); c.restore() } else if (brim === null || f.o.hair !== 12) hatClip(() => style.back?.(hc)) })
  const up = (h: Hand) => h.y < 8
  const drawHand = (i: 0 | 1) => { const h = p.hands[i], q = i ? 1 : -1; c.save(); c.translate(h.x, h.y); c.rotate(h.rot); const k = hk * (h.kind === 'relax' ? 0.74 : 1); c.scale(k, k); hand(c, h.kind, s, h.kind === 'palm' ? -q * (Math.cos(h.rot) < 0 ? -1 : 1) : h.kind === 'back' ? q : h.kind === 'fist' || h.kind === 'thumb' ? -q : (Math.cos(h.rot) < 0 ? 1 : -1) * q); c.restore() }
  if (only !== 'head') inBody(() => {
    for (const i of [0, 1] as const) if (p.hands[i].behind || up(p.hands[i])) { arm(c, i ? 1 : -1, p.hands[i], f.o.cloth, col, s, hk); if (p.hands[i].behind) drawHand(i) }
    for (const i of [0, 1] as const) leg(c, i ? 1 : -1, p.feet[i], f.o.cloth, col, f.o.clothcol, s, 0.72 + f.q.feet * 0.07)
    drawTorso(c, f.o.cloth, col, p.hairX, f.name)
    if (acc === 11) { line(c, [[-22, 6], [-13, 28], [0, 35], [13, 28], [22, 6]]); ink(c, 8.5); ink(c, 4.6, '#efc03a'); oval(c, 0, 40, 9); paint(c, '#efc03a', 4); c.font = `900 13px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(initial(f.name || '€'), 0, 41) }
    if (acc === 10) { for (const q of [-1, 1]) { blob(c, [[0, 21], [q * 12, 13], [q * 25, 11], [q * 25, 34], [q * 12, 31], [0, 25]], 0.35); paint(c, accCol, 4.8) } oval(c, 0, 23, 6, 7); paint(c, light(accCol, 0.2), 4.4) }
    for (const i of [0, 1] as const) if (!p.hands[i].behind && !up(p.hands[i])) arm(c, i ? 1 : -1, p.hands[i], f.o.cloth, col, s, hk)
    if (acc === 8) { const x = p.hairX * 0.35; blob(c, [[12, 18], [28, 18], [30 + x, 62], [13 + x, 64]], 0.3); paint(c, dark(accCol, 0.12), 5); line(c, [[12 + x * 0.8, 52], [29 + x * 0.8, 50]]); ink(c, 5, light(accCol, 0.5)); blob(c, [[-37, 2], [0, -2], [37, 2], [36, 18], [0, 29], [-36, 18]]); paint(c, accCol, 5); line(c, [[-28, 11], [0, 19], [28, 11]]); ink(c, 5, light(accCol, 0.5)) }
  })

  inHead(() => {
    const w0 = g.hw(-6), ek = 0.62 + f.q.ears * 0.085, earY = lerp(g.top, g.chin, 0.48)
    // Ohren
    if (!style.ears) for (const q of [-1, 1]) {
      c.save(); c.translate(q * (w0 - 5) - p.turn * 7, earY); c.scale(q * ek * (1 - clamp(p.turn * q) * 0.35), ek); c.rotate(0.08)
      blob(c, [[-8, -26], [12, -36], [32, -26], [36, 0], [24, 26], [8, 32], [-8, 24]]); paint(c, s.base, 5.4 / Math.sqrt(ek)); blob(c, [[6, -18], [18, -22], [24, -8], [18, 8], [10, 16], [10, 2], [5, -4]]); c.fillStyle = alpha(s.blush, 0.8); c.fill(); line(c, [[2, -18], [14, -25], [25, -14], [22, 6]]); ink(c, 3.4, s.line); c.restore()
    }
    // Kopf mit Licht von links oben
    g.path(c); c.fillStyle = s.base; c.fill()
    clipTo(c, () => g.path(c), () => {
      oval(c, -w0 * 0.46, g.top + 50, 46, 30, -0.5); c.fillStyle = alpha(s.light, 0.75); c.fill()
      c.beginPath(); c.moveTo(w0 * 0.72, g.top - 10); c.quadraticCurveTo(w0 * 0.98, 20, w0 * 0.3, g.chin + 12); c.lineTo(200, 200); c.lineTo(200, -200); c.closePath(); c.fillStyle = alpha(s.shade, 0.5); c.fill()
    })
    const L: F = { c, g, s, hair: f.o.hair === 19 && f.o.haircol > 8 ? '#38231d' : hairCol, lx: p.lx, ly: p.ly, turn: p.turn, pitch: p.pitch, blink: p.blink, mood: p.mood, t, eyeK: f.q.eyes / 10, noseK: f.q.nose / 10 }, l = layout(L)
    clipTo(c, () => g.path(c), () => { c.fillStyle = alpha(s.blush, 0.6); for (const q of [-1, 1]) { oval(c, q * Math.max(l.dx + 18, w0 - 38) + l.ex, l.eyeY + l.r + 17, 22, 14); c.fill() } })
    g.path(c); ink(c, 5.8)
    freckles(L, l, f.o.freckles)
    beard(L, l, f.o.beard, p.hairX, p.hairY)
    eyes(L, l, f.o.eyes, EYECOLS[f.o.eyecol])
    const gl = glasses(L, l, f.o.glasses, luma(col) > 0.8 ? '#c8402c' : col); gl.lens()
    mouth(L, l, f.o.mouth); moustache(L, l, f.o.beard, p.hairX, p.hairY); 
    if (f.o.glasses !== 5) gl.bridge()
    nose(L, l, f.o.nose); if (f.o.glasses === 5) gl.bridge()
    hatClip(() => style.front?.(hc))
    if (acc !== 5 || f.o.hair !== 19) brows(L, l, f.o.brows, L.hair)
    accessory(acc)

    function accessory(a: number) {
      const T = p.turn * 6, W = g.hw(g.top + 40)
      if (a === 1) { const x = -(w0 + 10 * ek), y = earY + 32 * ek, d = style.ears ? 6 : 0; c.save(); c.translate(x + (style.ears ? 0 : 6) - d - T, y); c.rotate(clamp(p.hairX * 0.02, -0.7, 0.7)); c.beginPath(); c.arc(0, 9, 9, -1.2, 4.3); ink(c, 9.5); ink(c, 5, '#f3cf52'); c.restore() }
      if (a === 2 || a === 13) {
        const y = brim!, lift = a === 2 ? 0 : 6, B = (a === 2 ? 1.1 : 1.04) * W + 7
        if (a === 2) {
          const px = p.hairX * 0.35, py = p.hairY * 0.2; c.fillStyle = INK; for (const [i, r] of [[0, 21], [1, 17], [2, 17], [3, 17], [4, 17], [5, 17]]) { const A = i * 1.256; oval(c, px + (i ? Math.cos(A) * 9 : 0), y - 78 + py + (i ? Math.sin(A) * 9 : 0), r); c.fill() } c.fillStyle = CREAM; for (let i = 0; i < 6; i++) { oval(c, px + (i ? Math.cos(i * 1.256) * 9 : 0), y - 78 + py + (i ? Math.sin(i * 1.256) * 9 : 0), 12.5); c.fill() }
          blob(c, [[-B, y], [-B * 0.94, y - 34], [-B * 0.5, y - 64], [0, y - 72], [B * 0.5, y - 64], [B * 0.94, y - 34], [B, y], [0, y + 6]], 0.5); paint(c, accCol, 5.6)
          for (const x of [-0.56, -0.2, 0.2, 0.56]) { line(c, [[B * x * 0.4, y - 66], [B * x, y - 38], [B * x * 1.1, y - 14]]); ink(c, 4, dark(accCol, 0.25)) }
          const band = () => { c.beginPath(); curve(c, [[-B - 5, y + 8], [-B - 3, y - 14], [0, y - 27], [B + 3, y - 14], [B + 5, y + 8], [0, y - 5]], true, 0.4) }; band(); paint(c, light(accCol, 0.28), 5.6); clipTo(c, band, () => { for (let x = -B; x <= B; x += 13) { c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x * 1.03, y + 12); ink(c, 3, alpha(dark(accCol, 0.3), 0.55)) } })
        } else {
          blob(c, [[-B + 6, y - lift], [-B - 8, y - 46], [-B * 0.76, y - 76], [-B * 0.4, y - 72], [-6, y - 92], [B * 0.42, y - 72], [B * 0.86, y - 76], [B + 8, y - 44], [B - 6, y - lift]], 0.6); paint(c, '#fffdf8', 5.6)
          for (const x of [-0.45, 0, 0.45]) { line(c, [[B * x, y - 24], [B * x * 1.15, y - 54]]); ink(c, 4, '#cfc6cf') }
          blob(c, [[-B, y + 6], [-B, y - 20], [0, y - 32], [B, y - 20], [B, y + 6], [0, y - 7]], 0.4); paint(c, '#f3eee6', 5.6)
        }
      }
      if (a === 3) {
        const y = brim!, B = W * 1.07 + 5, d = p.turn < -0.15 ? -1 : 1
        blob(c, [[-B, y + 2], [-B * 0.95, y - 32], [-B * 0.5, y - 58], [0, y - 64], [B * 0.5, y - 58], [B * 0.95, y - 32], [B, y + 2], [0, y - 8]], 0.5); paint(c, accCol, 5.6)
        blob(c, [[-B * 0.42, y - 9], [-B * 0.36, y - 40], [0, y - 56], [B * 0.36, y - 40], [B * 0.42, y - 9]], 0.5); c.fillStyle = CREAM; c.fill(); ink(c, 3.6, INK)
        c.font = `900 32px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = dark(accCol, 0.3); c.fillText(initial(f.name || 'D'), 0, y - 29); oval(c, 0, y - 65, 7, 5); paint(c, accCol, 4.4)
        c.save(); c.scale(d, 1); blob(c, [[-B * 0.7, y - 2], [-B * 0.1, y - 13], [B * 0.7, y - 12], [B * 1.18, y + 2], [B * 1.3, y + 15], [B * 0.8, y + 15], [0, y + 9]], 0.5); paint(c, dark(accCol, 0.15), 5.4); line(c, [[-B * 0.4, y - 1], [B * 0.3, y - 3], [B * 0.96, y + 4]]); ink(c, 3.4, light(accCol, 0.3)); c.restore()
      }
      if (a === 4) { const [x, y] = hc.w(76, -72, 0.2); c.save(); c.translate(x, y); c.rotate(0.3 + p.hairX * 0.01); const fc = luma(hairCol) > 0.7 ? '#e0566f' : '#fff4e2'; c.fillStyle = INK; for (let i = 0; i < 7; i++) { oval(c, Math.cos(i * 0.898) * 17, Math.sin(i * 0.898) * 17, 14); c.fill() } c.fillStyle = fc; for (let i = 0; i < 7; i++) { oval(c, Math.cos(i * 0.898) * 17, Math.sin(i * 0.898) * 17, 9.6); c.fill() } oval(c, 0, 0, 11); paint(c, '#f2b827', 4); c.restore() }
      if (a === 5) { const y = g.top + 34, B = W + (f.o.hair === 0 || f.o.hair === 1 || f.o.hair === 16 ? 3 : 9), p2 = () => blob(c, [[-B, y + 14], [-B, y - 5], [0, y - 20], [B, y - 5], [B, y + 14], [0, y]], 0.42); p2(); paint(c, accCol, 5.2); clipTo(c, p2, () => { line(c, [[-B, y + 5], [0, y - 10], [B, y + 5]]); ink(c, 5, light(accCol, 0.55)) }) }
      if (a === 6) {
        const x = w0 + (style.ears ? 16 : 10), top = g.top - Math.min(26, 12 + style.up * 0.25)
        const pth = () => { c.moveTo(-x, earY - 14); c.bezierCurveTo(-x - 6, top - 22, x + 6, top - 22, x, earY - 14) }; c.beginPath(); pth(); ink(c, 18); c.beginPath(); pth(); ink(c, 9, '#4a4657'); c.beginPath(); pth(); c.save(); c.translate(-2, -1); ink(c, 2.6, '#8f8ba3'); c.restore()
        for (const q of [-1, 1]) { c.save(); c.translate(q * (x + 1) - T, earY); c.scale(q, 1); box(c, -9, -29, 15, 58, 7); paint(c, '#33313d', 5); box(c, 3, -25, 18, 50, 9); paint(c, accCol, 5); c.beginPath(); c.moveTo(12, -14); c.lineTo(12, 2); ink(c, 4, light(accCol, 0.5)); c.restore() }
      }
      if (a === 7) { const [x, y] = hc.w(-58, -92, 0.2); c.save(); c.translate(x, y); c.rotate(-0.45 + p.hairX * 0.012); for (const q of [-1, 1]) { blob(c, [[0, -5], [q * 18, -20], [q * 36, -20], [q * 38, 14], [q * 20, 16], [0, 6]], 0.42); paint(c, accCol, 5.2); line(c, [[q * 8, 0], [q * 24, -4]]); ink(c, 3.6, dark(accCol, 0.3)) } box(c, -9, -10, 18, 20, 7); paint(c, light(accCol, 0.2), 5); c.restore() }
      if (a === 9) { const y = g.top + 14, B = W * 0.62, h = 46; const q: P[] = [[-B, y], [-B * 1.16, y - h], [-B * 0.52, y - 22], [0, y - h - 10], [B * 0.52, y - 22], [B * 1.16, y - h], [B, y]]; poly(c, [...q, [0, y + 9]]); paint(c, '#f2bd30', 5.6); line(c, [[-B * 0.94, y - 9], [0, y - 1], [B * 0.94, y - 9]]); ink(c, 4, '#c98a1c'); for (const [x, yy, k] of [[-B * 1.16, y - h, accCol], [0, y - h - 10, '#d6402f'], [B * 1.16, y - h, accCol]] as const) { oval(c, x, yy, 6.4); paint(c, k, 4.4) } line(c, [[-B * 0.7, y - 18], [-B * 0.84, y - 32]]); ink(c, 4, '#ffe9a6') }
      if (a === 12) { c.save(); c.translate(10, g.top + 14); c.rotate(0.12 + p.hairX * 0.004); poly(c, [[-34, 0], [2, -86], [36, 0], [0, 9]]); const pp = () => poly(c, [[-34, 0], [2, -86], [36, 0], [0, 9]]); paint(c, accCol, 0); clipTo(c, pp, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-40, -4 - i * 20); c.lineTo(40, -22 - i * 20); ink(c, 7, i % 2 ? '#f2c230' : CREAM) } }); pp(); ink(c, 5.4); c.fillStyle = INK; for (let i = 0; i < 6; i++) { oval(c, 2 + Math.cos(i) * 8, -88 + Math.sin(i) * 8, 9); c.fill() } c.fillStyle = '#f2c230'; for (let i = 0; i < 6; i++) { oval(c, 2 + Math.cos(i) * 8, -88 + Math.sin(i) * 8, 5); c.fill() } c.restore() }
    }
  })
  if (only !== 'head') inBody(() => { for (const i of [0, 1] as const) if (!p.hands[i].behind) drawHand(i) })
  c.restore()
}

/** Lebendige Figur: Blinzeln, Umherschauen, Federn für Haare und Glieder */
export class Rig {
  hx = new Spring(150, 9, 60); hy = new Spring(170, 10, 45)
  private lastX = 0; private lastY = 0; private vx = 0; private vy = 0; private first = true
  blink = 0; private nextBlink = 1.5; private bt = -1; private double = false
  lx = 0; ly = 0; private gx = 0; private gy = 0; private nextLook = 1.2
  t = Math.random() * 10; mood: Mood | null = null; private moodT = 0
  constructor(public fig: Figure) {}
  feel(m: Mood, sec = 1) { this.mood = m; this.moodT = sec }
  kick(x: number, y: number) { this.hx.v += x; this.hy.v += y }
  /** Weltposition des Kopfes in Figur-Einheiten, damit Haare nachschwingen */
  update(dt: number, x: number, y: number, look?: [number, number]) {
    this.t += dt
    if (this.first) { this.lastX = x; this.lastY = y; this.first = false }
    if (dt > 0) {
      const vx = (x - this.lastX) / dt, vy = (y - this.lastY) / dt
      if (Math.abs(vx) < 6000 && Math.abs(vy) < 6000) { this.hx.step(clamp(-vx * 0.035, -40, 40), dt, clamp(-(vx - this.vx) * 1.1, -2600, 2600)); this.hy.step(clamp(-vy * 0.022, -26, 26), dt, clamp(-(vy - this.vy) * 0.8, -2200, 2200)) }
      this.vx = vx; this.vy = vy
    }
    this.lastX = x; this.lastY = y
    if ((this.moodT -= dt) <= 0) this.mood = null
    this.nextBlink -= dt
    if (this.nextBlink < 0 && this.bt < 0) this.bt = 0
    if (this.bt >= 0) { this.bt += dt; this.blink = this.bt < 0.07 ? this.bt / 0.07 : this.bt < 0.11 ? 1 : clamp(1 - (this.bt - 0.11) / 0.1); if (this.bt > 0.21) { this.bt = -1; this.blink = 0; this.double = !this.double && Math.random() < 0.2; this.nextBlink = this.double ? 0.1 : 1.8 + Math.random() * 3.4 } }
    if (look) { this.gx = look[0]; this.gy = look[1]; this.nextLook = 1 } else if ((this.nextLook -= dt) < 0) { const back = Math.random() < 0.5; this.gx = back ? 0 : Math.random() * 1.7 - 0.85; this.gy = back ? 0 : Math.random() * 1.1 - 0.5; this.nextLook = 0.8 + Math.random() * 2.2 }
    this.lx = damp(this.lx, this.gx, 14, dt); this.ly = damp(this.ly, this.gy, 14, dt)
  }
  pose(p: Partial<Pose> = {}): Pose {
    return { hands: [{ x: -63, y: 60, rot: Math.PI + 0.16, kind: 'relax' }, { x: 63, y: 60, rot: Math.PI - 0.16, kind: 'relax' }], feet: [{ x: -21, y: 112, rot: 0 }, { x: 21, y: 112, rot: 0 }], headRot: 0, headX: 0, headY: 0, bodyRot: 0, turn: this.lx * 0.35, pitch: this.ly * 0.4, lx: this.lx, ly: this.ly, squash: 0, ...p, mood: this.mood ?? p.mood ?? 'rest', blink: Math.max(this.blink, p.blink ?? 0), hairX: this.hx.x + (p.hairX ?? 0), hairY: this.hy.x + (p.hairY ?? 0) }
  }
  /** Stehen, atmen, winken */
  idle(wave = 0): Pose {
    const t = this.t, b = Math.sin(t * 2.4), f = this.fig, W = head(f.o.face).hw(0) * headScale(f)
    const p = this.pose({ headY: b * 1.6, headRot: Math.sin(t * 1.1) * 0.025 + this.lx * 0.03 })
    p.hands[0].y += b * 1.5; p.hands[1].y += b * 1.5; p.hairX += Math.sin(t * 1.7) * 2.2
    if (wave > 0) { const w = Math.sin(t * 7) * 0.26; p.hands[1] = { x: lerp(63, W + 14 + 36 * handScale(f), wave), y: lerp(60, -16, wave), rot: lerp(Math.PI, 0.2 + w, wave), kind: wave > 0.5 ? 'palm' : 'relax' } }
    return p
  }
}
/** Kopf in ein Quadrat einpassen, z. B. für Kacheln und Listen */
export function portrait(c: Ctx, f: Figure, size: number, mood: Mood = 'rest', body = false) {
  const g = head(f.o.face), hs = headScale(f), rig = new Rig(f), p = rig.pose({ mood }); p.lx = 0; p.ly = 0; p.turn = 0; p.pitch = 0; p.blink = 0
  const top = topOf(f), low = body ? SOLE : 34, H = top + low + 14, W = Math.max(2 * g.hw(0) * hs + 70, body ? 230 : 0), k = Math.min(size / H, size / W)
  c.save(); c.translate(size / 2, size / 2 + ((top - low) / 2) * k); c.scale(k, k); drawFigure(c, f, p, 0); c.restore()
}
