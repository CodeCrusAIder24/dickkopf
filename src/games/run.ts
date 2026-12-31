import { clamp, damp, lerp, pick } from '../core/math.ts'
import { type Ctx, CREAM, INK, box, ink, line, paint, poly } from '../core/paint.ts'
import { DISPLAY, gen, short, textIn } from '../core/text.ts'
import { SOLE, drawFigure, topOf, type Pose, type Rig } from '../figure/figure.ts'
import { drawFood, foodName } from '../world/food.ts'
import { drawFoe, foeAcc, foeName, foeSays } from '../world/foes.ts'
import { drawLayers, layers, placeName } from '../world/places.ts'
import { type Game, type GameDef, type Result, World, W, dizzy, shadow } from './kit.ts'

const LEN = 21500, PX = 92, G = 2350
type Kind = 'foe' | 'fly' | 'crate' | 'sign' | 'bin' | 'low'
interface Ob { x: number; kind: Kind; w: number; hit?: boolean; seed: number; vx: number; passed?: boolean }
interface Bite { x: number; y: number; got?: boolean }
interface Mark { x: number; s: string }

export function runPose(rig: Rig, ph: number, air: number, duck: number, y: number): Pose {
  const s = Math.sin(ph), c = Math.cos(ph), run = 1 - air
  const foot = (a: number) => { const q = Math.sin(a), w = Math.cos(a); return { x: 6 + w * 30 * run + (a === ph ? 12 : -14) * air, y: 112 - Math.max(0, q) * 30 * run - air * 14, rot: (-Math.max(0, q) * 0.5 + (w < -0.5 ? 0.35 : 0)) * run + air * 0.2, dir: 1 } }
  const p = rig.pose({ turn: 0.72, lx: 0.6, ly: 0.05, mood: air > 0.5 ? 'happy' : 'rest', headRot: 0.05 + s * 0.03 + clamp(y * 0.0002, -0.12, 0.12), bodyRot: 0.14 * run + 0.06, headX: 7, headY: -Math.abs(s) * 7 * run,
    hands: [{ x: -26 + c * 42 * run - 30 * air, y: 52 - Math.max(0, c) * 24 * run - 66 * air, rot: -0.4 - c * 0.7, kind: 'fist', behind: true }, { x: 28 - c * 42 * run + 40 * air, y: 52 - Math.max(0, -c) * 24 * run - 70 * air, rot: 0.4 + c * 0.7, kind: 'fist' }], feet: [foot(ph + Math.PI), foot(ph)] })
  if (duck > 0) { p.squash = 0.44 * duck; p.headY += 10 * duck; p.bodyRot += 0.1 * duck; p.hairY += 24 * duck; p.hands = [{ x: -70, y: lerp(p.hands[0].y, 34, duck), rot: -1.7, kind: 'fist', behind: true }, { x: lerp(p.hands[1].x, 72, duck), y: lerp(p.hands[1].y, 40, duck), rot: 1.5, kind: 'fist' }] }
  return p
}

class Run implements Game {
  result: Result | null = null
  buttons = [{ label: 'Ducken', key: 'down' }, { label: 'Springen', key: 'up' }]
  L; g: number; x = 0; v = 0; y = 0; vy = 0; ph = 0; duck = 0; duckHold = false; duckT = 0; jumpHold = false; buffer = 0; coyote = 0
  obs: Ob[] = []; bites: Bite[] = []; marks: Mark[] = []; food = 0; combo = 0; lives = 3; safe = 0; heal = 0; chase = 0; end = 0; sx = 0; sy = 0; total = 0; hits = 0
  constructor(public w: World) {
    this.floor = this.g = w.H - Math.max(150, w.bottom + 132); this.L = layers(w.place, w.H, this.g, w.who, 1.6); this.course()
    w.say([`Nur kurz nach ${foodName(w.fig.food)}.`, 'Ich hab gar keine Sportschuhe.', 'Wer hatte die Idee?'], true)
  }
  course() {
    const r = this.w.r; let x = 900, last = ''
    const arc = (cx: number, n: number, h: number) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1; this.bites.push({ x: cx + u * n * 23, y: h * (1 - u * u) + 42 }) } }
    const flat = (cx: number, n: number, y = 30) => { for (let i = 0; i < n; i++) this.bites.push({ x: cx + (i - (n - 1) / 2) * 44, y }) }
    const add = (kind: Kind, X: number) => this.obs.push({ x: X, kind, w: { foe: 40, fly: 44, crate: 46, sign: 60, bin: 34, low: 40 }[kind], seed: r(), vx: kind === 'foe' ? -34 : kind === 'fly' ? -46 : 0 })
    while (x < LEN - 900) {
      const d = x / LEN, opts = d < 0.1 ? ['crate', 'foe'] : d < 0.22 ? ['fly', 'sign', 'crate'] : ['foe', 'fly', 'crate', 'sign', 'bin', 'double', 'updown', 'low', ...(d > 0.55 ? ['downup', 'triple'] : [])]
      let k = pick(r, opts); if (k === last) k = pick(r, opts); last = k
      switch (k) {
        case 'fly': case 'sign': add(k, x); flat(x, 4, 26); break
        case 'double': add('crate', x); add('bin', x + 48); arc(x + 24, 5, 118); break
        case 'updown': add('crate', x); arc(x, 4, 104); x += 430; add('sign', x); flat(x, 3, 26); break
        case 'downup': add('fly', x); flat(x, 3, 26); x += 440; add('foe', x); arc(x, 5, 112); break
        case 'triple': add('foe', x); arc(x, 3, 104); x += 420; add('bin', x); arc(x, 3, 104); x += 430; add('sign', x); flat(x, 4, 26); break
        default: add(k as Kind, x); arc(x, 5, 108)
      }
      x += lerp(620, 540, d) + r() * 190; if (r() < 0.35) { flat(x - 260, 4, 34) }
    }
    const n = this.w.who; this.marks = [{ x: 420, s: `${gen(n)} Laufstrecke` }, { x: LEN * 0.33, s: `Weiter, ${n}!` }, { x: LEN * 0.52, s: `Halbzeit. ${n} lebt.` }, { x: LEN * 0.78, s: `Gleich da, ${n}` }]
  }
  jump() { this.buffer = 0.13; this.jumpHold = true }
  key(k: string, d: boolean) {
    if (k === 'up' || k === ' ' || k === 'ArrowUp' || k === 'w') { if (d) this.jump(); else this.jumpHold = false }
    if (k === 'down' || k === 'ArrowDown' || k === 's') { if (d && !this.duckHold) { this.w.sfx('duck'); this.duckT = 0.5 } this.duckHold = d }
  }
  down(x: number, y: number) { this.sx = x; this.sy = y; this.swiped = false } swiped = false
  move(_x: number, y: number) { if (this.swiped) return; if (y - this.sy > 26) { this.swiped = true; this.key('down', true) } else if (this.sy - y > 26) { this.swiped = true; this.jump() } }
  up(x: number, y: number) { if (!this.swiped && Math.hypot(x - this.sx, y - this.sy) < 24) { this.jump(); this.jumpHold = true; setTimeout(() => (this.jumpHold = false), 160) } else this.jumpHold = false; this.duckHold = false }
  floor = 0
  update(dt: number) {
    const w = this.w; w.tick(dt); this.total += dt
    const done = this.x > LEN
    const target = done ? 0 : lerp(238, 338, clamp(this.x / LEN)) * (this.safe > 1.5 ? 0.55 : 1)
    this.v = damp(this.v, target, done ? 2.2 : 3, dt); this.x += this.v * dt; this.ph += this.v * dt * 0.052
    // Sprung und Ducken
    this.buffer -= dt; this.duckT -= dt; this.safe -= dt; const ground = this.y >= 0
    this.coyote = ground ? 0.08 : this.coyote - dt
    if (this.buffer > 0 && this.coyote > 0) { this.vy = -790; this.buffer = 0; this.coyote = 0; this.duckHold = false; this.duckT = 0; w.sfx('jump'); w.dust(PX, this.g, 5); w.rig.kick(-60, 200) }
    const wantDuck = this.duckHold || this.duckT > 0
    this.vy += G * (wantDuck && !ground ? 2.6 : !this.jumpHold && this.vy < -260 ? 1.8 : 1) * dt; this.y += this.vy * dt
    if (this.y >= 0) { if (this.vy > 300) { w.sfx('land'); w.dust(PX, this.g, 6); w.rig.kick(0, -260) } this.y = 0; this.vy = 0 }
    this.duck = damp(this.duck, wantDuck && this.y >= 0 ? 1 : 0, 26, dt)
    if (this.lives < 3 && this.lives > 0 && (this.heal += dt) > 13) { this.lives++; this.heal = 0; w.pop(PX, this.g - 190, 'Luft geholt') }
    this.chase = damp(this.chase, this.lives >= 3 ? 0 : this.lives === 2 ? 0.42 : this.lives === 1 ? 0.72 : 1.5, 3, dt)
    const hTop = this.duck > 0.5 ? 58 : 112, feet = -this.y
    for (const o of this.obs) {
      if (o.x - this.x < W + 60) o.x += o.vx * dt
      const sx = o.x - this.x + PX; if (sx < -120 || o.hit) continue
      const high = o.kind === 'fly' || o.kind === 'sign', near = Math.abs(sx - PX) < o.w / 2 + 14
      const top = { foe: 46, crate: 46, bin: 54, low: 34, fly: 130, sign: 250 }[o.kind], bot = high ? 74 : 0
      if (near && this.safe <= 0 && !done && feet < top - 6 && feet + hTop > bot + 4) this.bump(o)
      if (!o.passed && sx < PX - 40) { o.passed = true; if ((o.kind === 'foe' || o.kind === 'fly') && w.r() < 0.4) w.say([`Tschüss, ${foeName(w.fig.foe)}.`, 'Knapp.', 'Elegant.', 'Das zählt als Sport.', 'Hat das jemand gesehen?']) }
    }
    for (const b of this.bites) { const sx = b.x - this.x + PX; if (!b.got && Math.abs(sx - PX) < 34 && b.y > feet - 22 && b.y < feet + hTop + 26) { b.got = true; this.food++; this.combo++; w.sfx('collect', this.combo % 6); w.buzz('tick'); w.burst(sx, this.g - b.y, '#ffd66b', 5, 110, 3) } else if (!b.got && sx < PX - 50 && sx > PX - 70) this.combo = 0 }
    w.rig.update(dt, (this.x * 0.16), (this.y - Math.abs(Math.sin(this.ph)) * 5) / w.k)
    if (this.lives <= 0 && !this.result && (this.end += dt) > 1.2) this.finish(false)
    if (done && !this.result) { if (!this.end) { w.sfx('win'); w.buzz('win'); w.confetti(70); w.rig.feel('happy', 4); w.say(['Ich konnte noch nie bremsen.', 'War das alles?', 'Morgen Muskelkater.'], true) } if ((this.end += dt) > 2.1) this.finish(true) }
  }
  bump(o: Ob) {
    const w = this.w; o.hit = true; this.lives--; this.hits++; this.heal = 0; this.safe = 2; this.combo = 0; w.shake = 1; w.sfx('hit'); w.buzz('hit'); w.rig.feel('strain', 1.1); w.rig.kick(700, -300); w.burst(PX + 24, this.g - 70, CREAM, 12, 240)
    const loss = Math.min(this.food, 5); this.food -= loss; if (loss) w.pop(PX + 20, this.g - 180, `−${loss}`, '#ffb3a0')
    if (this.lives > 0) w.say(['Aua.', 'Wer stellt das hierhin?', 'Kein Problem. Rippen hat man viele.', 'Das war Absicht.'], true); else { w.sfx('lose'); this.v = 0 }
  }
  finish(won: boolean) {
    const w = this.w, all = this.bites.length, q = this.food / all, stars = won ? 1 + (this.hits <= 1 ? 1 : 0) + (q > 0.62 ? 1 : 0) : 0
    this.result = { won, stars, score: this.food * 10 + (won ? 500 : 0) + Math.floor((Math.min(this.x, LEN) / LEN) * 300), title: won ? `${w.who} ist da` : `1:0 für ${foeAcc(w.fig.foe)}`, line: won ? (this.hits ? 'Mit Schrammen, aber mit Stil.' : 'Ohne einen Kratzer. Verdächtig.') : `${w.who} hatte einen Vorsprung. Früher.`, stats: [[foodName(w.fig.food), String(this.food)], ['Gestolpert', `${this.hits}×`], ['Strecke', `${Math.round((Math.min(this.x, LEN) / LEN) * 100)} %`]] }
  }
  hud() { return { food: 0, items: [String(this.food)], hearts: this.lives, progress: clamp(this.x / LEN) } }
  draw(c: Ctx) {
    const w = this.w, g = this.g; c.save(); if (w.shake) c.translate(Math.sin(w.t * 70) * 6 * w.shake, 0)
    drawLayers(c, this.L, this.x, 0.24, w.place)
    const X = (x: number) => x - this.x + PX
    for (const m of this.marks) { const x = X(m.x); if (x > -140 && x < W + 140) { for (const q of [-46, 46]) { box(c, x + q - 3, g - 96, 6, 96, 2); paint(c, '#7a5a42', 3.4) } box(c, x - 70, g - 134, 140, 52, 5); paint(c, CREAM, 4.6); box(c, x - 64, g - 128, 128, 40, 2); ink(c, 2, '#c8402c'); textIn(c, m.s, x, g - 107, 116, 36, 25) } }
    const fx = X(LEN + 150); if (fx < W + 160) goal(c, fx, g, w)
    for (const b of this.bites) { const x = X(b.x); if (!b.got && x > -40 && x < W + 40) { c.save(); c.translate(x, g - b.y + Math.sin(w.t * 4 + b.x) * 3); drawFood(c, w.fig.food, 35); c.restore() } }
    for (const o of this.obs) { const x = X(o.x); if (x > -120 && x < W + 120 && (o.kind === 'sign')) obstacle(c, o, x, g, w) }
    if (this.chase > 0.02) { const s = 190; c.save(); c.translate(-105 + this.chase * 120 + Math.sin(w.t * 7) * 4, g - 74 - Math.abs(Math.sin(w.t * 6)) * 12); c.rotate(Math.sin(w.t * 6) * 0.06); shadow(c, 0, 74, 70); c.scale(-1, 1); if (typeof w.fig.foe === 'string' || w.fig.foe === 1 || w.fig.foe === 8 || w.fig.foe === 4) c.scale(-1, 1); drawFoe(c, w.fig.foe, w.t, s); c.restore() }
    shadow(c, PX, g + 3, 40 * clamp(1 + this.y / 260, 0.35, 1))
    const air = clamp(-this.y / 34), blinkOut = this.safe > 0 && this.lives > 0 && Math.floor(w.t * 14) % 2 === 0 && this.safe < 1.4
    if (!blinkOut) {
      const done = this.x > LEN && this.v < 60, p = done ? w.rig.idle(1) : runPose(w.rig, this.ph, air, this.duck, this.vy); if (this.lives <= 0) p.mood = 'sad'
      c.save(); c.translate(PX, g + this.y - SOLE * w.k); c.scale(w.k, w.k); if (this.lives <= 0) c.rotate(-0.12); drawFigure(c, w.fig, p, w.t); c.restore()
      if (this.safe > 0.9 && this.lives < 3 && this.hits) dizzy(c, PX, g + this.y - 160, w.t)
    }
    for (const o of this.obs) { const x = X(o.x); if (x > -120 && x < W + 120 && o.kind !== 'sign') obstacle(c, o, x, g, w) }
    w.drawBits(c); c.restore()
    w.drawTalk(c, PX + 16, g + this.y - (topOf(w.fig) + SOLE) * w.k - 4)
  }
  auto() {
    for (const o of this.obs) { const d = o.x - this.x, t = d / (this.v - o.vx || 1); if (d < 10 || o.hit) continue; const high = o.kind === 'fly' || o.kind === 'sign'; if (high && t < 0.32 && t > 0 && this.y >= 0) { this.duckT = 0.4 } else if (!high && t < 0.3 && t > 0.05 && this.y >= 0) { this.jump() } break }
  }
}
function obstacle(c: Ctx, o: Ob, x: number, g: number, w: World) {
  if (o.hit && o.kind !== 'sign') { return }
  const t = w.t + o.seed * 9
  if (o.kind === 'foe') { shadow(c, x, g + 3, 26); c.save(); c.translate(x, g - 29 - Math.abs(Math.sin(t * 9)) * 3); drawFoe(c, w.fig.foe, t, 60); c.restore(); if (x < 330 && x > 200 && o.seed < 0.3) tip(c, foeSays(w.fig.foe)[Math.floor(o.seed * 6)], x, g - 74) }
  if (o.kind === 'fly') { shadow(c, x, g + 3, 20, 0.2); c.save(); c.translate(x, g - 134 + Math.sin(t * 5) * 5); drawFoe(c, w.fig.foe, t, 60, true); c.restore() }
  if (o.kind === 'crate') { shadow(c, x, g + 3, 32); box(c, x - 25, g - 46, 50, 46, 3); paint(c, '#c08a4e', 4.6); for (const y of [-31, -15]) { c.beginPath(); c.moveTo(x - 23, g + y); c.lineTo(x + 23, g + y); ink(c, 3, '#8a5a34') } c.fillStyle = 'rgba(40,14,40,.16)'; c.fillRect(x + 12, g - 44, 11, 42); c.save(); c.translate(x, g - 23); c.rotate(-0.07); textIn(c, pick(() => o.seed, ['VORSICHT', 'LEER', 'NICHT WERFEN', 'OBEN']), 0, 0, 42, 15, 15); c.restore() }
  if (o.kind === 'bin') { shadow(c, x, g + 3, 24); poly(c, [[x - 18, g - 46], [x + 18, g - 46], [x + 15, g], [x - 15, g]]); paint(c, '#4f6b5c', 4.6); box(c, x - 21, g - 54, 42, 10, 4); paint(c, '#6b8a78', 4.6); for (const q of [-7, 0, 7]) { c.beginPath(); c.moveTo(x + q, g - 38); c.lineTo(x + q * 0.9, g - 8); ink(c, 3, '#3a5246') } }
  if (o.kind === 'low') { shadow(c, x, g + 3, 26); poly(c, [[x - 16, g - 4], [x - 5, g - 38], [x + 5, g - 38], [x + 16, g - 4]]); paint(c, '#e8672c', 4.6); poly(c, [[x - 12, g - 16], [x - 9, g - 25], [x + 9, g - 25], [x + 12, g - 16]]); paint(c, CREAM, 0); box(c, x - 21, g - 7, 42, 7, 3); paint(c, '#e8672c', 4.4) }
  if (o.kind === 'sign') { const sw = Math.sin(t * 2) * 0.03; c.save(); c.translate(x, g - 358); c.rotate(sw); for (const q of [-28, 28]) { line(c, [[q, -600], [q, 172]]); ink(c, 7); ink(c, 2.6, '#c9b48a') } box(c, -48, 170, 96, 82, 6); paint(c, '#ffc91f', 5); box(c, -42, 176, 84, 70, 3); ink(c, 2.6); textIn(c, 'KOPF RUNTER,', 0, 194, 76, 18, 18); textIn(c, short(w.fig.name).toLocaleUpperCase('de') + '!', 0, 219, 76, 34, 32); c.restore() }
}
function tip(c: Ctx, s: string, x: number, y: number) { c.font = `800 17px ${DISPLAY}`; const wd = c.measureText(s).width + 16; box(c, x - wd / 2, y - 25, wd, 24, 8); paint(c, CREAM, 4); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y - 12) }
function goal(c: Ctx, x: number, g: number, w: World) {
  for (const q of [-78, 78]) { box(c, x + q - 5, g - 236, 10, 236, 3); paint(c, '#c8402c', 4.6) } box(c, x - 94, g - 278, 188, 64, 6); paint(c, CREAM, 5); c.save(); box(c, x - 92, g - 276, 184, 60, 5); c.clip(); for (let i = 0; i < 24; i++) for (const r of [0, 1]) { if ((i + r) % 2) continue; c.fillStyle = INK; c.fillRect(x - 92 + i * 8, g - 276 + r * 6, 8, 6); c.fillRect(x - 92 + i * 8, g - 228 + r * 6, 8, 6) } c.restore(); textIn(c, `Ziel: ${placeName(w.fig.place)}`, x, g - 246, 172, 32, 29);
}
export const run: GameDef = {
  id: 'run', name: 'Rennen', title: n => `${n} rennt`, make: w => new Run(w),
  intro: f => `${foeName(f.foe)} von hinten, ${foodName(f.food)} voraus. ${short(f.name)} hat sich entschieden.`,
  how: 'Tippen springt, nach unten wischen duckt. Oder die beiden Tasten.',
  poster(c, W2, H, f, rig) { const k = Math.min(0.62, (H * 0.8) / (topOf(f) + SOLE)); shadow(c, W2 * 0.56, H - 12, 40); c.save(); c.translate(W2 * 0.56, H - 14 - SOLE * k); c.scale(k, k); drawFigure(c, f, runPose(rig, rig.t * 9, 0, 0, 0), rig.t); c.restore(); c.save(); c.translate(W2 * 0.16, H - 40); drawFoe(c, f.foe, rig.t, 54); c.restore() },
}
