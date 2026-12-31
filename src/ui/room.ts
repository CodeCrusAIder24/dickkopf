/** Bühne für Start und Baukasten: die Figur steht an ihrem Lieblingsort */
import { Spring, clamp, damp } from '../core/math.ts'
import type { Ctx } from '../core/paint.ts'
import { bubble } from '../core/text.ts'
import { head } from '../figure/head.ts'
import { Rig, SOLE, drawFigure, handScale, headScale, topOf } from '../figure/figure.ts'
import type { Mood } from '../figure/face.ts'
import type { Figure } from '../figure/options.ts'
import { drawFood } from '../world/food.ts'
import { drawFoe } from '../world/foes.ts'
import { type Layers, drawLayers, layers, place } from '../world/places.ts'
import { shadow } from '../games/kit.ts'
import { type Scene, hover, stage } from './stage.ts'

export class Room implements Scene {
  rig: Rig; private L: Layers | null = null; private key = ''; private want = ''; private stable = 0; private sq = new Spring(260, 13); wave = 1; private wv = 0; talk: { s: string; t: number } | null = null; private at: [number, number] | null = null; items = false; private it = 0; private t = 0; private k = 0.8
  /** floor: Bodenhöhe, head: obere Grenze für die Haare */
  constructor(public fig: Figure, public floor: () => number, public head: () => number, public max = 1.05) { this.rig = new Rig(fig) }
  set(f: Figure) { this.fig = f; this.rig.fig = f }
  react(m: Mood = 'happy', sec = 0.8) { this.rig.feel(m, sec); this.sq.v = 3.4; this.rig.kick(260, -220) }
  say(s: string) { this.talk = { s, t: 0 } }
  resize() { this.key = '' }
  down(x: number, y: number) { this.at = [x, y]; this.sq.v = 2.2; this.rig.kick((x - 195) * 2, -160); if (!this.rig.mood) this.rig.feel('closed', 0.5) }
  move(x: number, y: number) { this.at = [x, y] }
  up() { this.at = null }
  draw(c: Ctx, dt: number) {
    const f = this.fig, g = Math.round(this.floor()), key = [JSON.stringify(f.place), f.name, g, Math.round(stage.H)].join('|'); this.t += dt
    if (key !== this.want) { this.want = key; this.stable = 0 } this.stable += dt
    // Kulisse erst neu zeichnen, wenn die Eingabe kurz ruht
    if (key !== this.key && (!this.L || !this.key || this.stable > 0.3)) { this.key = key; this.L = layers(place(f.place), stage.H, g, f.name.trim() || 'Du', 1.7) }
    drawLayers(c, this.L!, 0, 0.24, place(f.place))
    const wide = head(f.o.face).hw(0) * headScale(f) + 20 + 72 * handScale(f), kt = Math.min(this.max, 190 / wide, (g + 16 - this.head()) / (topOf(f) + SOLE)); this.k = Math.abs(this.k - kt) > 0.4 ? kt : damp(this.k, kt, 9, dt)
    const k = this.k, y = g + 16, p0 = this.at ?? hover, hy = y - (SOLE + 90) * k, look: [number, number] | undefined = p0 && p0[1] < g + 60 ? [clamp((p0[0] - 195) / 130, -1, 1), clamp((p0[1] - hy) / 170, -1, 1)] : undefined
    this.wv = damp(this.wv, this.wave, 7, dt); this.sq.step(0, dt); this.rig.update(dt, 0, this.sq.x * 90, look)
    this.it = damp(this.it, this.items ? 1 : 0, 9, dt)
    if (this.it > 0.02) { for (const [x, d] of [[54, 0], [336, 1]] as const) { shadow(c, x, y + 1, 26 * this.it); c.save(); c.translate(x, y - 33 + (d ? 0 : Math.sin(this.t * 3) * 3)); c.scale(this.it, this.it); if (d) drawFoe(c, f.foe, this.t, 72); else drawFood(c, f.food, 66); c.restore() } }
    shadow(c, 195, y + 1, 78 * k); const p = this.rig.idle(this.wv); p.squash = clamp(this.sq.x, -0.12, 0.2); c.save(); c.translate(195, y - SOLE * k); c.scale(k, k); drawFigure(c, f, p, this.rig.t); c.restore()
    if (this.talk) { this.talk.t += dt; const { t, s } = this.talk; if (t > 3) this.talk = null; else bubble(c, s, 195, Math.max(this.head() + 26, y - (SOLE + topOf(f)) * k + 6), 8, 382, clamp(t * 7) * clamp((3 - t) * 8)) }
  }
}
