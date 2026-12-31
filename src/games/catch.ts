import { clamp, damp, lerp, range } from '../core/math.ts'
import { type Ctx, CREAM, INK, box, paint } from '../core/paint.ts'
import { DISPLAY, gen, short, textIn } from '../core/text.ts'
import { SOLE, drawFigure, topOf, type Pose, type Rig } from '../figure/figure.ts'
import type { Figure } from '../figure/options.ts'
import { drawFood, foodName } from '../world/food.ts'
import { drawFoe, foeAcc, foeName, foeSays } from '../world/foes.ts'
import { drawLayers, layers } from '../world/places.ts'
import { type Game, type GameDef, type Result, World, W, dizzy, shadow, star, time } from './kit.ts'

const DUR = 75, FULL = 5
interface Drop { x: number; y: number; vy: number; rot: number; vr: number; kind: 'food' | 'foe' | 'gold'; land: number; dir: number; sway: number }
function catchPose(rig: Rig, f: Figure, v: number, up: number, ph: number): Pose {
  const top = -topOf(f) - 6, move = clamp(Math.abs(v) / 200), s = Math.sin(ph), c = Math.cos(ph)
  const p = rig.pose({ turn: clamp(v / 420, -0.6, 0.6), headRot: clamp(v / 2600, -0.12, 0.12), bodyRot: clamp(v / 2200, -0.16, 0.16), headY: -Math.abs(s) * 5 * move })
  p.hands = [{ x: lerp(-74, -48, up), y: lerp(56, top, up), rot: -0.72, kind: 'palm', bend: 0.6 }, { x: lerp(74, 48, up), y: lerp(56, top, up), rot: 0.72, kind: 'palm', bend: 0.6 }]
  const d = v < 0 ? -1 : 1
  if (move > 0.1) p.feet = [{ x: -14 + c * 24 * move * d, y: 112 - Math.max(0, s) * 20 * move, rot: 0, dir: d }, { x: 14 - c * 24 * move * d, y: 112 - Math.max(0, -s) * 20 * move, rot: 0, dir: d }]
  return p
}
class Catch implements Game {
  result: Result | null = null
  L; g: number; x = W / 2; tx = W / 2; v = 0; ph = 0; drops: Drop[] = []; next = 1.2; left = DUR; stack: { a: number; v: number }[] = []; score = 0; caught = 0; meals = 0; lives = 3; safe = 0; end = 0; eat = 0; wave = 0; nextWave = 24; gold = 14; lane = W / 2; keyDir = 0; drag = 0; missed = 0; hits = 0; raise = 1
  constructor(public w: World) {
    this.floor = this.g = w.H - Math.max(118, w.bottom + 92); this.L = layers(w.place, w.H, this.g, w.who, 1.6)
    w.say(['Mund auf, Augen auch.', 'Von oben? Hygienisch.', `${foodName(w.fig.food)}! Endlich.`], true)
  }
  get handY() { const w = this.w; return this.g - (SOLE + topOf(w.fig) + 6) * w.k - 24 }
  down(x: number) { this.drag = x - this.tx; if (Math.abs(x - this.x) < 60) this.drag = x - this.x; else this.drag = 0; this.tx = clamp(x - this.drag, 34, W - 34) }
  move(x: number) { this.tx = clamp(x - this.drag, 34, W - 34) }
  key(k: string, d: boolean) { const n = k === 'ArrowLeft' || k === 'a' ? -1 : k === 'ArrowRight' || k === 'd' ? 1 : 0; if (n) this.keyDir = d ? n : this.keyDir === n ? 0 : this.keyDir }
  spawn(kind: Drop['kind'], x: number, slow = 1, y = -50) { const u = 1 - this.left / DUR; this.drops.push({ kind, x: clamp(x, 34, W - 34), y, vy: lerp(215, 385, u) * slow * range(this.w.r, 0.92, 1.1), rot: 0, vr: range(this.w.r, -1.4, 1.4), land: 0, dir: x < W / 2 ? -1 : 1, sway: this.w.r() * 6 }) }
  floor = 0
  update(dt: number) {
    const w = this.w; w.tick(dt); const over = this.left <= 0 || this.lives <= 0, u = 1 - this.left / DUR; this.safe -= dt; this.eat -= dt
    if (this.keyDir) this.tx = clamp(this.tx + this.keyDir * 470 * dt, 34, W - 34)
    const px = this.x; if (!over) this.x = damp(this.x, this.tx, 15, dt); const nv = dt ? (this.x - px) / dt : 0; this.v = damp(this.v, nv, 18, dt); this.ph += Math.abs(this.v) * dt * 0.075
    if (!over) {
      this.left -= dt; this.next -= dt; this.nextWave -= dt; this.gold -= dt
      if (this.wave > 0) { this.wave -= dt; if (this.wave <= 0) { const gap = 1 + Math.floor(w.r() * 3); for (let i = 0; i < 5; i++) if (i !== gap) this.spawn('foe', 39 + i * 78, 0.86, -50 - Math.abs(i - gap) * 26); else { this.spawn('food', 39 + i * 78, 0.86); this.spawn('food', 39 + i * 78, 0.86, -110) } this.next = 1.5 } }
      else if (this.nextWave < 0 && this.left > 7) { this.wave = 1.5; this.nextWave = 19; w.sfx('warn') }
      else if (this.next < 0) {
        this.lane = clamp(this.lane + range(w.r, -165, 165), 40, W - 40); if (w.r() < 0.25) this.lane = range(w.r, 40, W - 40)
        this.spawn('food', this.lane); if (this.left < DUR - 7 && w.r() < lerp(0.3, 0.78, u)) { let fx = range(w.r, 40, W - 40); if (Math.abs(fx - this.lane) < 74) fx = this.lane > W / 2 ? this.lane - 112 : this.lane + 112; this.spawn('foe', fx, range(w.r, 0.8, 1.05)) }
        this.next = lerp(0.92, 0.5, u)
      }
      if (this.gold < 0) { this.spawn('gold', range(w.r, 50, W - 50), 1.12); this.gold = 21 }
      if (this.left <= 0) { w.sfx('win'); w.buzz('win'); w.confetti(60); w.rig.feel('happy', 4); w.say(['Reicht bis Donnerstag.', 'Ich teile nicht.', 'Ist das alles für mich? Gut.'], true) }
    }
    const hy = this.handY - Math.min(this.stack.length, FULL) * 12
    for (const d of this.drops) {
      if (d.land) { d.land += dt; if (d.kind === 'foe') { d.x += d.dir * 70 * dt } continue }
      const py = d.y; d.y += d.vy * dt; d.rot += d.vr * dt; const dx = d.x - this.x
      if (d.kind === 'foe') { if (this.safe <= 0 && !over && Math.abs(dx) < 37 && d.y > hy - 4 && d.y < this.handY + 96) this.hit(d) }
      else if (!over && Math.abs(dx) < 52 && d.y > hy - 20 && py < this.handY + 34) this.take(d)
      if (d.y > this.g - 24) { d.y = this.g - 24; d.land = 0.01; d.rot = 0; w.dust(d.x, this.g, 4); if (d.kind !== 'foe') { this.missed++; w.sfx('land'); if (this.missed % 4 === 0) w.say(['Fünf-Sekunden-Regel?', 'Das war noch gut.', 'Schade drum.']) } else if (w.r() < 0.35) w.say([`Daneben, ${foeName(w.fig.foe)}.`, 'Nicht heute.', ...foeSays(w.fig.foe)]) }
    }
    this.raise = damp(this.raise, this.eat > 0 || this.lives <= 0 ? 0 : 1, 16, dt)
    this.drops = this.drops.filter(d => d.y < 9e3 && !(d.land > (d.kind === 'foe' ? 5 : 1.6)) && d.x > -50 && d.x < W + 50)
    // Wackelturm: jedes Teil folgt dem darunter
    let below = clamp(-this.v * 0.0011, -0.28, 0.28); for (const s of this.stack) { s.v += ((below - s.a) * 130 - s.v * 9) * dt; s.a += s.v * dt; below = clamp(s.a * 1.12, -0.5, 0.5) }
    let look: [number, number] | undefined; const n = this.drops.filter(d => !d.land && d.y < hy).sort((a, b) => b.y - a.y)[0]; if (n) look = [clamp((n.x - this.x) / 120, -1, 1), -0.8]
    w.rig.update(dt, this.x / w.k, -Math.abs(Math.sin(this.ph)) * 5, look)
    if (over && !this.result && (this.end += dt) > 1.9) this.finish()
  }
  take(d: Drop) {
    const w = this.w; d.y = 1e4; this.caught++; w.buzz('tick'); w.sfx('collect', this.stack.length)
    if (d.kind === 'gold') { this.score += 5; w.pop(d.x, this.handY - 60, this.lives < 3 ? 'Herz!' : '+5', '#ffd66b'); if (this.lives < 3) this.lives++; w.burst(d.x, this.handY - 20, '#ffc91f', 18, 240, 5); w.sfx('go'); w.rig.feel('happy', 0.8); return }
    this.score++; this.stack.push({ a: 0, v: range(w.r, -2, 2) }); w.burst(d.x, this.handY - 10, '#ffd66b', 5, 110, 3); w.rig.kick(0, -120)
    if (this.stack.length >= FULL) { this.stack = []; this.meals++; this.score += 5; this.eat = 1; w.rig.feel('chew', 1); w.sfx('yum'); w.pop(this.x, this.handY - 60, 'Haps! +5', '#ffd66b'); w.burst(this.x, this.handY + 60, '#ffe9b0', 14, 190); if (this.meals % 2 === 1) w.say(['Geht noch.', 'Nur noch eins.', 'Vorspeise.', 'Ich kaue ja schon.']) }
  }
  hit(d: Drop) {
    const w = this.w; d.vy = -240; d.y = 1e4; this.lives--; this.hits++; this.safe = 1.5; w.shake = 1; w.sfx('hit'); w.buzz('hit'); w.rig.feel('strain', 1); w.rig.kick(500, -500); w.burst(d.x, this.handY, CREAM, 12, 240)
    if (this.stack.length) { this.score = Math.max(0, this.score - this.stack.length); w.pop(this.x, this.handY - 60, `−${this.stack.length}`, '#ffb3a0'); w.burst(this.x, this.handY - 30, '#e0a052', 14, 260, 5); this.stack = [] }
    if (this.lives > 0) w.say([`Danke, ${foeName(w.fig.foe)}. Danke.`, 'Das hab ich nicht bestellt.', 'Mein Turm!', 'Autsch.'], true); else { w.sfx('lose'); w.rig.feel('sad', 5) }
  }
  finish() { const w = this.w, won = this.lives > 0, s = this.score; this.result = { won, stars: won ? 1 + (s >= 80 ? 1 : 0) + (s >= 130 ? 1 : 0) : 0, score: s, title: won ? `${w.who} ist satt` : `1:0 für ${foeAcc(w.fig.foe)}`, line: won ? (s >= 130 ? 'Der Hosenknopf gibt auf.' : s >= 80 ? 'Nachtisch passt immer.' : 'Ein kleiner Snack war’s.') : `${w.who} geht heute hungrig ins Bett.`, stats: [['Punkte', String(s)], [foodName(w.fig.food), String(this.caught)], ['Mahlzeiten', String(this.meals)]] } }
  hud() { return { food: 0, items: [String(this.score), time(Math.max(0, Math.ceil(this.left)))], hearts: this.lives } }
  draw(c: Ctx) {
    const w = this.w, g = this.g; c.save(); if (w.shake) c.translate(Math.sin(w.t * 70) * 6 * w.shake, 0); drawLayers(c, this.L, 0, 0.24, w.place)
    for (const d of this.drops) if (d.y < 5e3) { const h = clamp((d.y + 50) / g); if (!d.land || d.kind === 'foe') shadow(c, d.x, g + 6, 8 + h * 20, 0.1 + h * 0.18); if (d.land) this.item(c, d) }
    shadow(c, this.x, g + 6, 42)
    const flash = this.safe > 0 && this.safe < 1.1 && this.lives > 0 && Math.floor(w.t * 14) % 2 === 0
    if (!flash) {
      const over = this.left <= 0, p = over && this.lives > 0 ? w.rig.idle(1) : catchPose(w.rig, w.fig, this.v, this.raise, this.ph)
      c.save(); c.translate(this.x, g + 4 - SOLE * w.k); c.scale(w.k, w.k); drawFigure(c, w.fig, p, w.t); c.restore()
      if (!over) { c.save(); c.translate(this.x, this.handY + 8); let y = 0; for (const s of this.stack) { c.rotate(s.a * 0.32); c.save(); c.translate(0, y); drawFood(c, w.fig.food, 40); c.restore(); y = 0; c.translate(0, -21) } c.restore() }
      if (this.safe > 0.6) dizzy(c, this.x, this.handY + 26, w.t)
    }
    for (const d of this.drops) if (!d.land && d.y < 5e3) this.item(c, d)
    if (this.wave > 0 && Math.floor(this.wave * 5) % 2 === 0) { const s = `Achtung: ${foeName(w.fig.foe)}!`; c.font = `800 30px ${DISPLAY}`; const wd = Math.min(W - 30, c.measureText(s).width + 36), y = w.top + 128; box(c, W / 2 - wd / 2, y - 25, wd, 50, 8); paint(c, '#ffc91f', 6); textIn(c, s, W / 2, y, wd - 24, 40, 30, INK, DISPLAY, 800, 2) }
    w.drawBits(c); c.restore(); w.drawTalk(c, this.x, this.handY - this.stack.length * 21 - 16)
  }
  item(c: Ctx, d: Drop) {
    const w = this.w; c.save(); c.translate(d.x, d.y); if (d.kind === 'foe') { if (!d.land) c.rotate(Math.sin(w.t * 6 + d.sway) * 0.12); drawFoe(c, w.fig.foe, w.t + d.sway, 56) }
    else { if (d.kind === 'gold') { c.save(); c.rotate(w.t * 1.5); star(c, 0, 0, 40, true); c.restore() } if (d.land) { c.globalAlpha = clamp(2 - d.land * 1.4); c.translate(0, 8); c.scale(1.2, 0.6) } else c.rotate(Math.sin(d.rot) * 0.5); drawFood(c, w.fig.food, d.kind === 'gold' ? 42 : 45) } c.restore()
  }
  auto() { const danger = this.drops.filter(d => d.kind === 'foe' && !d.land && d.y > this.handY - 230 && d.y < this.g), good = this.drops.filter(d => d.kind !== 'foe' && !d.land && d.y < this.handY && d.y > -20).sort((a, b) => b.y - a.y); let best = this.x, bs = -1e9; for (let x = 36; x < W - 34; x += 12) { let s = -Math.abs(x - this.x) * 0.05; for (const d of danger) if (Math.abs(d.x - x) < 56 || (d.y > this.handY - 70 && (d.x - x) * (d.x - this.x) < 0)) s -= 300; good.slice(0, 2).forEach((q, i) => { s -= Math.abs(q.x - x) * (i ? 0.1 : 0.5) }); if (s > bs) { bs = s; best = x } } this.tx = best }
}
export const catchGame: GameDef = {
  id: 'catch', name: 'Fangen', title: n => `${gen(n)} Buffet`, make: w => new Catch(w),
  intro: f => `Es regnet ${foodName(f.food)}. Und leider auch ${foeName(f.foe)}. ${short(f.name)} hält die Hände auf.`,
  how: 'Ziehen, um zu laufen. Fünf Stück im Stapel ergeben eine Mahlzeit.',
  poster(c, w, h, f, rig) { const k = Math.min(0.62, (h * 0.68) / (topOf(f) + SOLE)); for (const [x, y, s] of [[0.18, 0.2, 38], [0.82, 0.16, 34], [0.5, 0.02, 34]]) { c.save(); c.translate(w * x, h * y + Math.sin(rig.t * 2 + x * 9) * 5 + 12); drawFood(c, f.food, s); c.restore() } c.save(); c.translate(w * 0.86, h * 0.56); drawFoe(c, f.foe, rig.t, 40); c.restore(); shadow(c, w / 2, h - 12, 40); c.save(); c.translate(w / 2, h - 14 - SOLE * k); c.scale(k, k); const p = catchPose(rig, f, Math.sin(rig.t * 1.4) * 60, 1, rig.t * 6); p.mood = 'happy'; drawFigure(c, f, p, rig.t); c.restore() },
}
