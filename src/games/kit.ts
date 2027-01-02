/** Gemeinsame Bausteine. Ein neues Spiel erfüllt `Game` und wird in registry.ts eingetragen. */
import { type P, type Rng, TAU, clamp, rng } from '../core/math.ts'
import { type Ctx, INK, light, oval, poly, paint } from '../core/paint.ts'
import { bubble, DISPLAY, short } from '../core/text.ts'
import type { Figure } from '../figure/options.ts'
import { SOLE, Rig, topOf } from '../figure/figure.ts'
import { type Place, place } from '../world/places.ts'
import { sfx, type Sfx } from '../platform/audio.ts'
import { buzz } from '../platform/haptics.ts'

export const W = 390
export interface Result { won: boolean; stars: number; score: number; title: string; line: string; stats: [string, string][] }
export interface Hud { items: string[]; /** Welche Tafel das Lieblingsessen zeigt */ food?: number; hearts?: number; progress?: number }
export interface Game {
  update(dt: number): void
  draw(c: Ctx): void
  down?(x: number, y: number): void; move?(x: number, y: number): void; up?(x: number, y: number): void
  key?(k: string, down: boolean): void
  hud(): Hud
  /** gesetzt, sobald das Spiel vorbei ist */
  result: Result | null
  /** Tasten unten, z. B. Springen und Ducken */
  /** Bodenhöhe. Damit rückt das Bild hoch, wenn unten die Tafel mit den Knöpfen steht. */
  floor?: number
  buttons?: { label: string; key: string }[]
  /** Für automatische Tests */
  auto?(): void
}
export interface GameDef {
  id: string; name: string; title(n: string): string; intro(f: Figure): string; how: string
  make(w: World): Game
  poster(c: Ctx, w: number, h: number, f: Figure, rig: Rig): void
}
interface Bit { x: number; y: number; vx: number; vy: number; r: number; col: string; life: number; max: number; g: number; txt?: string; ring?: boolean }

/** Alles, was ein Spiel über seine Figur und ihre Welt wissen muss */
export class World {
  rig: Rig; place: Place; who: string; r: Rng; t = 0; shake = 0; bits: Bit[] = []
  /** Maßstab: alle Figuren gleich hoch, egal wie groß Kopf und Frisur sind */
  k: number
  /** Bisheriger Bestwert dieser Figur in diesem Spiel, 0 = noch keiner */
  best = 0
  private talk: { s: string; t: number; d: number } | null = null; private quiet = 0
  constructor(public fig: Figure, public H: number, public top: number, public bottom: number, seed = Date.now()) {
    this.rig = new Rig(fig); this.place = place(fig.place); this.who = short(fig.name); this.r = rng(seed); this.k = clamp(172 / (topOf(fig) + SOLE), 0.46, 0.6)
  }
  sfx(k: Sfx, n?: number) { sfx(k, n) }
  buzz = buzz
  tick(dt: number) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 3); this.quiet -= dt; if (this.talk && (this.talk.t += dt) > this.talk.d) this.talk = null
    for (const b of this.bits) { b.life -= dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt } this.bits = this.bits.filter(b => b.life > 0)
  }
  private said = new Set<string>()
  /** Spruch aus einer Liste, möglichst ohne Wiederholung */
  say(from: string[], force = false) { if (!force && (this.quiet > 0 || this.talk)) return; let f = from.filter(x => !this.said.has(x)); if (!f.length) { if (!force) return; f = from } const s = f[Math.floor(this.r() * f.length)]; this.said.add(s); this.talk = { s, t: 0, d: 1.5 + s.length * 0.035 }; this.quiet = 5 }
  drawTalk(c: Ctx, x: number, y: number, minY = this.top + 74) { if (!this.talk?.t) return; const { t, d, s } = this.talk, p = t < 0.16 ? 0.4 + (t / 0.16) * 0.7 : t > d - 0.12 ? (d - t) / 0.12 : 1; if (p > 0.05) bubble(c, s, clamp(x, 30, W - 30), Math.max(y, minY + 60), 8, W - 8, Math.min(1, p)) }
  burst(x: number, y: number, col: string, n = 9, v = 170, r = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.4 + Math.random() * 0.6), l = 0.3 + Math.random() * 0.35; this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.3, r: r * (0.6 + Math.random() * 0.7), col, life: l, max: l, g: 500 }) } }
  dust(x: number, y: number, n = 5) { for (let i = 0; i < n; i++) { const l = 0.3 + Math.random() * 0.25; this.bits.push({ x: x + (Math.random() - 0.5) * 22, y, vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 50, r: 4 + Math.random() * 5, col: light(this.place.dust, 0.25), life: l, max: l, g: -30 }) } }
  pop(x: number, y: number, txt: string, col = '#fff9ee') { this.bits.push({ x, y, vx: 0, vy: -70, r: 0, col, life: 0.8, max: 0.8, g: 40, txt }) }
  confetti(n = 50) { const cs = ['#efb01f', '#c8402c', '#20717f', '#e58aa5', '#fff9ee', '#4a8a4c']; for (let i = 0; i < n; i++) { const l = 1.6 + Math.random() * 1.6; this.bits.push({ x: Math.random() * W, y: -20 - Math.random() * 160, vx: (Math.random() - 0.5) * 70, vy: 110 + Math.random() * 130, r: 4 + Math.random() * 3, col: cs[i % 6], life: l, max: l, g: 60, ring: true }) } }
  drawBits(c: Ctx) {
    for (const b of this.bits) {
      const a = clamp((b.life / b.max) * 2.2); c.globalAlpha = a
      if (b.txt) { c.font = `800 27px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(b.txt, b.x, b.y); c.fillStyle = b.col; c.fillText(b.txt, b.x, b.y) }
      else if (b.ring) { c.save(); c.translate(b.x, b.y); c.rotate(b.life * 6 + b.r); c.fillStyle = b.col; c.fillRect(-b.r, -b.r * 0.5, b.r * 2, b.r * Math.abs(Math.cos(b.life * 8))); c.restore() }
      else { oval(c, b.x, b.y, b.r * (0.5 + a * 0.5)); c.fillStyle = b.col; c.fill() }
    }
    c.globalAlpha = 1
  }
}
/** Bildschirmpunkt in Figurkoordinaten umrechnen */
export const local = (px: number, py: number, x: number, y: number, k: number, rot = 0): P => { const dx = (px - x) / k, dy = (py - y) / k, c = Math.cos(-rot), s = Math.sin(-rot); return [dx * c - dy * s, dx * s + dy * c] }
export const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export function star(c: Ctx, x: number, y: number, r: number, on: boolean) { const p: P[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]) } poly(c, p); paint(c, on ? '#ffc91f' : '#c9bda9', 4) }
export function shadow(c: Ctx, x: number, y: number, w: number, a = 0.28) { oval(c, x, y, Math.max(1, w), Math.max(1, w * 0.2)); c.fillStyle = `rgba(35,12,25,${a})`; c.fill() }
/** Sternchen um den Kopf nach einem Treffer */
export function dizzy(c: Ctx, x: number, y: number, t: number, w = 44) { for (let i = 0; i < 4; i++) { const a = t * 6 + (i * TAU) / 4; c.save(); c.globalAlpha = Math.sin(a) > -0.3 ? 1 : 0.4; star(c, x + Math.cos(a) * w, y + Math.sin(a) * 9, 7, true); c.restore() } }
