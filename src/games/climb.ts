import { Spring, clamp, damp, pick, range, rng } from '../core/math.ts'
import { type Ctx, CREAM, INK, blob, box, canvas, clipTo, dark, ink, light, line, oval, paint, poly, tube } from '../core/paint.ts'
import { bubble, gen, short, street, textIn } from '../core/text.ts'
import { SOLE, Rig, drawFigure, handScale, topOf, type Pose } from '../figure/figure.ts'
import { hand } from '../figure/body.ts'
import { skin } from '../figure/face.ts'
import { SKINS, type Figure } from '../figure/options.ts'
import { randomFigure } from '../figure/random.ts'
import { drawFood, foodName } from '../world/food.ts'
import { drawFoe, foeName, foeSays } from '../world/foes.ts'
import { FH, ROOF, SILL, WINX, dormer, dormerTop, floor, roof, type Pane } from '../world/facade.ts'
import { TILE, layers } from '../world/places.ts'
import { type Game, type GameDef, type Result, World, W, dizzy, shadow, time } from './kit.ts'

const FLOORS = 14, G = 1500, POWER = 6.65, PULL = 118, REACH = 25
type GK = 'sill' | 'box' | 'balcony' | 'dish' | 'line' | 'pipe' | 'lamp' | 'sign' | 'gutter' | 'goal' | 'awning'
interface Grip { kind: GK; x: number; y: number; w: number; h: number; f: number; a: number; av: number; drop: number; cool: number; nb?: Nb; seed: number }
interface Nb { rig: Rig; up: number; say: string; t: number; shoo: number; food: boolean }
interface Bug { x: number; y: number; x0: number; x1: number; v: number; cool: number }

/** Hängende Figur. Nullpunkt sind die Hände. */
function drawHang(c: Ctx, f: Figure, rig: Rig, k: number, o: { pullX: number; pullY: number; lean: number; mood?: Pose['mood']; pipe?: boolean; flail?: number; look?: [number, number]; t: number }) {
  const D = topOf(f) + 32, p = rig.pose({ mood: o.mood ?? 'rest', headRot: clamp(-o.lean * 0.5 + o.pullX * 0.002, -0.4, 0.4) }), px = o.pullX / k, py = o.pullY / k, sw = clamp(rig.hx.x * 0.4, -16, 16)
  if (o.look) { p.lx = o.look[0]; p.ly = o.look[1]; p.turn = o.look[0] * 0.4; p.pitch = o.look[1] * 0.5 }
  const hy = -D - py, hx = -px, fl = o.flail ?? 0, w = Math.sin(o.t * 22) * 0.3 * fl
  p.hands = o.pipe ? [{ x: hx - 5, y: hy + 26, rot: -0.12, kind: 'back' }, { x: hx + 7, y: hy - 10, rot: 0.1, kind: 'back' }] : [{ x: hx - 30 - 46 * fl, y: hy + 40 * fl, rot: -0.1 - 0.6 * fl + w, kind: 'back' }, { x: hx + 30 + 46 * fl, y: hy + 40 * fl, rot: 0.1 + 0.6 * fl + w, kind: 'back' }]
  p.feet = [{ x: -17 + sw - 9 * fl, y: 108 + p.hairY * 0.12, rot: 0.42 + sw * 0.02 }, { x: 17 + sw + 9 * fl, y: 110 + p.hairY * 0.12, rot: -0.42 + sw * 0.02 }]; p.bodyRot = clamp(sw * -0.008 - px * 0.002, -0.3, 0.3)
  c.save(); c.scale(k, k); c.translate(px, D + py); drawFigure(c, f, p, o.t); c.restore()
}

class Climb implements Game {
  result: Result | null = null
  L; grips: Grip[] = []; bites: { x: number; y: number; got?: boolean; seed: number }[] = []; bugs: Bug[] = []; food = 0; clock = 0; state: 'hang' | 'fly' | 'ground' | 'win' = 'hang'
  x = 195; y = 0; vx = 0; vy = 0; cur!: Grip; last: Grip | null = null; ft = 0; swing = new Spring(34, 2.6, 1); pull: [number, number] | null = null; start: [number, number] | null = null; hang = 0; cam = 0; wait = 0; falls = 0; hits = 0; best = 0; combo = 0; tiles = new Map<number, HTMLCanvasElement>(); roofTile: HTMLCanvasElement; panes: Pane[][] = []; seed: number; eave: number; goalY: number; keyA = 0; keys = new Set<string>(); keyPull = 0; hint = 0
  constructor(public w: World) {
    const r = w.r; this.seed = (r() * 1e6) | 0; this.eave = -(FLOORS + 1) * FH - 24; this.goalY = this.eave - 150
    this.L = layers(w.place, 760, 700, w.who, 1.3); this.build(); this.cam = this.camGoal()
    const [e, c] = canvas(W * 2, (ROOF + 130) * 2); c.scale(2, 2); c.translate(0, ROOF + 130); roof(c, w.place); this.roofTile = e
    w.say(['Der Schlüssel liegt oben.', 'Treppen sind was für andere.', 'Nur mal kurz hoch.'], true)
  }
  build() {
    const r = this.w.r, g = (kind: GK, x: number, y: number, w: number, f: number, h = 0): Grip => { const q: Grip = { kind, x, y, w, h, f, a: 0, av: 0, drop: 0, cool: 0, seed: r() }; this.grips.push(q); return q }
    this.cur = g('awning', 195, -206, 130, 0); this.y = this.cur.y; g('lamp', 330, -232, 34, 0)
    const names = rng(this.seed); let order: GK[] = []
    for (let f = 1; f <= FLOORS; f++) {
      const base = -(f + 1) * FH, sy = base + SILL, pn: Pane[] = []
      WINX.forEach((x, i) => {
        const s = g('sill', x, sy, 112, f), open = f > 1 ? r() < 0.4 : i === 1 && f === 1; pn.push(open ? 'offen' : pick(r, ['gardine', 'pflanze', 'dunkel', 'jalousie', 'katze', 'gardine'] as Pane[]))
        if (open) { const nf = randomFigure(names); nf.q.head = 4; nf.q.hand = 2; s.nb = { rig: new Rig(nf), up: 0, say: '', t: 0, shoo: 0, food: r() < 0.3 } }
      }); this.panes[f] = pn
      if (!order.length) order = (['pipe', 'dish', 'box', 'line', 'balcony', 'sign'] as GK[]).sort(() => r() - 0.5)
      const mid = order.pop()!, up = base + 6
      if (mid === 'pipe') { g('pipe', 195, up + 20, 20, f, 170); g('box', pick(r, [80, 312]), up - 6, 88, f) }
      if (mid === 'dish') { g('dish', 197, up + 74, 56, f); g('sign', pick(r, [90, 300]), up - 2, 112, f) }
      if (mid === 'box') { g('box', 195, up + 78, 84, f); g('lamp', pick(r, [60, 330]), up + 4, 34, f) }
      if (mid === 'line') { g('line', 195, up - 2, 290, f); g('lamp', 195, up + 100, 34, f) }
      if (mid === 'balcony') { g('balcony', pick(r, [97, 293]), up + 4, 136, f); g('dish', 195, up + 84, 52, f) }
      if (mid === 'sign') { g('sign', 195, up + 66, 100, f); g('box', pick(r, [82, 310]), up - 8, 88, f) }
      if (f >= 2) { const y = base - 34 + range(r, -8, 8), a = f % 2 ? 120 : 40, v = (50 + f * 7) * (r() < 0.5 ? -1 : 1); this.bugs.push({ x: r() < 0.5 ? 80 : 310, y, x0: a, x1: a + 240, v, cool: 0 }) }
      for (let i = 0; i < 6; i++) { let x = 0, y = 0, n = 0; do { x = range(r, 34, 356); y = base + range(r, 10, FH) } while (n++ < 40 && (this.bites.some(b => Math.hypot(b.x - x, b.y - y) < 62) || this.grips.some(q => Math.abs(q.x - x) < q.w / 2 + 14 && y > q.y - 24 && y < q.y + 34 + q.h))); this.bites.push({ x, y, seed: r() * 6 }) }
    }
    g('gutter', 78, this.eave, 156, FLOORS + 1); g('gutter', 312, this.eave, 156, FLOORS + 1); g('goal', 195, this.goalY, 130, FLOORS + 1)
    for (const x of [60, 132, 258, 330]) this.bites.push({ x, y: this.eave - 70 - (x % 50), seed: x })
  }
  camGoal() { const H = this.w.H; return clamp(this.y - H * (this.state === 'win' ? 0.66 : this.state === 'fly' && this.vy > 400 ? 0.38 : 0.46), this.eave - ROOF - 230, -H + Math.max(96, this.w.bottom + 62)) }
  /* ---- Eingabe: irgendwo ziehen, loslassen ---- */
  down(x: number, y: number) { if (this.state === 'hang') { this.start = [x, y]; this.pull = [0, 0] } }
  move(x: number, y: number) { if (!this.start || this.state !== 'hang') return; let dx = x - this.start[0], dy = y - this.start[1]; const l = Math.hypot(dx, dy); if (l > PULL) { dx *= PULL / l; dy *= PULL / l } this.pull = [dx, Math.max(-20, dy)] }
  up() { const p = this.pull; this.pull = null; this.start = null; if (p && Math.hypot(p[0], p[1]) > 20 && this.state === 'hang') this.fling(-p[0] * POWER, -p[1] * POWER) }
  key(k: string, d: boolean) { if (d) this.keys.add(k); else this.keys.delete(k); if (this.state !== 'hang') return; if ((k === ' ' || k === 'ArrowUp') && !d && this.keyPull > 20) { this.up(); this.keyPull = 0 } }
  fling(vx: number, vy: number) {
    const w = this.w, g = this.cur, b = g.kind === 'line' ? 1.12 : 1; this.last = g; this.state = 'fly'; this.vx = vx * b; this.vy = vy * b; this.ft = 0; this.combo = 0; g.av += vx * 0.002; w.sfx('fling'); w.buzz('tick'); w.dust(this.x, this.y - this.cam, 3)
    if (g.kind === 'box') g.drop = Math.max(g.drop, 0.0001)
  }
  land(g: Grip) {
    const w = this.w; this.state = 'hang'; this.cur = g; this.hang = 0; this.swing.v = clamp(this.vx * 0.0065, -5, 5); g.av += clamp(this.vx * 0.004, -3, 3) + (this.vy > 0 ? 1.4 : 0); const v = this.vy; this.vx = this.vy = 0
    this.x = clamp(this.x, g.x - g.w / 2 + 16, g.x + g.w / 2 - 16); if (g.w < 40) this.x = g.x; if (g.kind === 'pipe') this.y = clamp(this.y, g.y, g.y + g.h); else this.y = g.y; w.sfx('grab'); w.buzz('grab'); w.rig.kick(0, clamp(v, -400, 500)); w.dust(this.x, this.y - this.cam, 4)
    if (g.f > this.best) { this.best = g.f; if (g.f >= 2 && w.r() < 0.55) w.say([`${g.f}. Stock. Die Miete steigt mit.`, 'Schöne Aussicht. Nicht runtergucken.', 'Meine Arme waren mal kürzer.', 'Es gibt hier sicher einen Aufzug.', `${short(w.fig.name)} kann das.`]) }
    if (g.nb && g.nb.up < 0.1) { g.nb.t = 0; g.nb.shoo = 0; g.nb.say = pick(w.r, ['Ruhe da draußen!', 'Hier ist besetzt.', `${w.who}?! Schon wieder?`, 'Ich ruf die Hausverwaltung.', 'Schuhe aus!', 'Haben Sie einen Termin?', 'Werbung kaufen wir nicht.']) }
    if (g.kind === 'goal') this.win()
  }
  win() { const w = this.w; this.state = 'win'; this.wait = 0; w.confetti(80); w.sfx('win'); w.buzz('win'); w.rig.feel('happy', 1.4) }
  update(dt: number) {
    const w = this.w; w.tick(dt); if (this.state !== 'win') this.clock += dt; this.hint += dt
    for (const g of this.grips) {
      g.cool -= dt; g.av += (-g.a * 90 - g.av * 5) * dt; g.a += g.av * dt
      if (g.kind === 'box' && g.drop > 0) { g.drop += dt; if (g.drop > 4) { g.drop = 0; g.a = 0 } }
      const n = g.nb; if (n) {
        const here = this.state === 'hang' && this.cur === g; n.t += dt; n.up = damp(n.up, here || n.shoo > 0 ? 1 : 0, here ? 9 : 4, dt); n.shoo -= dt; if (n.up > 0.05) { n.rig.update(dt, 0, -n.up * 60, [clamp((this.x - g.x) / 60, -1, 1), 0.4]); n.rig.mood = 'grump' }
        if (here && n.t > 3.4 && !this.pull) { n.shoo = 1; n.say = 'Hopp, weg hier!'; w.sfx('hit'); w.buzz('hit'); w.rig.feel('oh', 0.8); this.last = g; this.fling((this.x < 195 ? 1 : -1) * 22 * POWER, -26 * POWER) }
      }
    }
    if (this.state === 'hang') {
      this.hang += dt; const g = this.cur
      // Tastatur: Pfeile zielen, Leertaste lädt auf
      if (this.keys.has('ArrowLeft') || this.keys.has('a')) this.keyA = clamp(this.keyA - dt * 1.6, -1.1, 1.1); if (this.keys.has('ArrowRight') || this.keys.has('d')) this.keyA = clamp(this.keyA + dt * 1.6, -1.1, 1.1)
      if (this.keys.has(' ') || this.keys.has('ArrowUp')) { this.keyPull = Math.min(PULL, this.keyPull + dt * 130); this.pull = [-Math.sin(this.keyA) * this.keyPull, Math.cos(this.keyA) * this.keyPull] }
      if (g.kind === 'pipe' && !this.pull) { this.y = Math.min(g.y + g.h, this.y + dt * 15) }
      if (g.kind === 'box') { if (this.hang > 1.6) g.av += Math.sin(w.t * 34) * 0.9; if (this.hang > 3.6) { g.drop = 0.0001; this.pull = null; this.start = null; this.last = g; this.state = 'fly'; this.vx = 0; this.vy = 40; this.ft = 0; w.rig.feel('oh', 1); w.sfx('fall'); w.say(['War nur dekorativ.', 'Tut mir leid, Geranien.'], true) } }
      this.swing.step(this.pull ? clamp(-this.pull[0] * 0.003, -0.4, 0.4) : Math.sin(w.t * 1.5) * 0.035, dt); if (!this.pull) this.x = g.kind === 'dish' || g.w < 40 ? g.x + g.a * 6 : this.x
    } else if (this.state === 'fly') {
      this.ft += dt; const oy = this.y; this.vy += G * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.x < 26 || this.x > W - 26) { this.x = clamp(this.x, 26, W - 26); this.vx *= -0.55; w.sfx('land') }
      if (this.ft > 0.1) for (const g of this.grips) {
        if ((g === this.last && this.vy < 200) || g.drop > 0.3 || g.cool > 0 || this.vy < -230) continue
        const dx = Math.max(0, Math.abs(this.x - g.x) - g.w / 2), y0 = Math.min(oy, this.y) - 12, y1 = Math.max(oy, this.y) + 14
        if (g.kind === 'goal' ? dx < 34 && y1 > g.y - 24 && y0 < g.y + 30 : dx < REACH && y1 > g.y - 8 && y0 < g.y + g.h + 10) { if (dx > 0) this.x = clamp(this.x, g.x - g.w / 2, g.x + g.w / 2); this.land(g); break }
      }
      if (this.state === 'fly' && this.vy > 520 && this.ft > 0.6 && !w.rig.mood) { w.rig.feel('oh', 1.2); w.sfx('fall') }
      if (this.y > -150 && this.vy > 0 && this.state === 'fly') { this.state = 'ground'; this.wait = 0; this.falls++; this.y = -150; w.sfx('land'); w.shake = 0.7; w.buzz('hit'); w.dust(this.x, -this.cam, 12); w.rig.feel('sad', 1.1); w.say(['Erdgeschoss. Alle aussteigen.', 'Kenn ich schon hier.', 'Der Boden war im Weg.'], true) }
    } else if (this.state === 'ground') { if ((this.wait += dt) > 1.15) { this.last = null; this.cur = this.grips[0]; this.x = 195; this.y = this.cur.y; this.land(this.cur) } }
    else { this.wait += dt; if (this.wait > 1.2 && this.wait - dt <= 1.2) w.say(['Falsches Haus.', 'Die Tür war offen.', 'Schlüssel: Hosentasche.', 'Und jetzt wieder runter.', 'Falscher Aufgang.', 'Es gab einen Aufzug.'], true); if (this.wait > 3.6 && !this.result) this.finish() }
    for (const b of this.bugs) { b.cool -= dt; b.x += b.v * dt; if (b.x < b.x0 || b.x > b.x1) { b.x = clamp(b.x, b.x0, b.x1); b.v *= -1 } if (b.cool < 0 && this.state === 'fly' && Math.hypot(b.x - this.x, b.y - this.y - 40) < 48) this.sting(b) }
    if (this.state !== 'ground') for (const b of this.bites) if (!b.got && Math.abs(b.x - this.x) < 40 && b.y > this.y - 34 && b.y < this.y + 170 && Math.hypot(b.x - this.x, (b.y - this.y - 60) * 0.6) < 58) { b.got = true; this.food++; w.sfx('collect', this.combo++); w.buzz('tick'); w.burst(b.x, b.y - this.cam, '#ffd66b', 6, 120, 3) }
    this.cam = damp(this.cam, this.camGoal(), this.state === 'fly' && this.vy > 0 ? 9 : 5.5, dt)
    const p = this.pull ?? [0, 0]; let look: [number, number] | undefined = this.pull ? [clamp(-p[0] / 60, -1, 1), -0.9] : this.state === 'fly' ? [clamp(this.vx / 400, -1, 1), clamp(this.vy / 500, -1, 1)] : undefined; if (this.state === 'win') look = undefined
    w.rig.update(dt, (this.x + p[0] * 0.5 - this.swing.x * 110) / w.k, (this.y + p[1] * 0.5) / w.k, look)
  }
  sting(b: Bug) { const w = this.w; b.cool = 2.4; this.hits++; this.vx = (this.x < b.x ? -1 : 1) * 130; this.vy = Math.max(this.vy, 0) * 0.3 + 60; w.shake = 0.8; w.sfx('hit'); w.buzz('hit'); w.rig.feel('strain', 1); w.rig.kick(500, -300); const l = Math.min(2, this.food); this.food -= l; if (l) w.pop(this.x, this.y - this.cam - 20, `−${l}`, '#ffb3a0'); w.burst(this.x, this.y - this.cam + 30, CREAM, 10, 220); w.say([`${foeName(w.fig.foe)}. Natürlich.`, ...foeSays(w.fig.foe), 'Hier oben auch?'], true) }
  finish() {
    const w = this.w, q = this.food / this.bites.length, stars = 1 + (this.clock <= 110 ? 1 : 0) + (q >= 0.5 ? 1 : 0)
    this.result = { won: true, stars, score: Math.max(50, Math.round(this.food * 15 + Math.max(0, 240 - this.clock) * 3)), title: `${w.who} ist oben`, line: this.falls ? `${this.falls}× im Erdgeschoss gelandet. Nett dort.` : 'Ohne ein einziges Mal unten zu landen. Angeberei.', stats: [['Zeit', time(this.clock)], [foodName(w.fig.food), `${this.food}/${this.bites.length}`], ['Rempler', `${this.hits}×`]] }
  }
  hud() { const f = this.state === 'win' ? FLOORS + 1 : clamp(Math.floor((-this.y - 90) / FH), 0, FLOORS + 1); return { food: 1, items: [f === 0 ? 'EG' : f > FLOORS ? 'Dach' : `${f}. OG`, String(this.food), time(this.clock)] } }
  tile(f: number) { let t = this.tiles.get(f); if (!t) { const [e, c] = canvas(W * 2, FH * 2); c.scale(2, 2); floor(c, this.w.place, f, this.panes[f] ?? [], this.w.who, this.seed); t = e; this.tiles.set(f, e); if (this.tiles.size > 6) { const k = [...this.tiles.keys()].sort((a, b) => Math.abs(b - f) - Math.abs(a - f))[0]; this.tiles.delete(k) } } return t }
  draw(c: Ctx) {
    const w = this.w, H = w.H, cy = this.cam, k = w.k; c.save(); if (w.shake) c.translate(Math.sin(w.t * 70) * 5 * w.shake, 0)
    const Y = (y: number) => y - cy
    if (cy < this.eave) { const base = Y(this.eave - ROOF + 190); c.drawImage(this.L.sky, 0, 0, W, Math.max(H, 760)); if (!w.place.indoor) c.drawImage(this.L.far, 0, base - 700, TILE, 700) }
    for (let f = 0; f <= FLOORS; f++) { const y = Y(-(f + 1) * FH); if (y < H && y > -FH - 2) c.drawImage(this.tile(f), 0, y, W, FH + 0.6) }
    if (Y(this.eave) > -40 && Y(this.eave) < H + ROOF) { c.fillStyle = w.place.wall.cols[(FLOORS + 5) % 5]; c.fillRect(0, Y(this.eave), W, 26); c.drawImage(this.roofTile, 0, Y(this.eave - ROOF - 130), W, ROOF + 130) }
    if (Y(0) < H) { c.save(); c.translate(0, Y(0)); w.place.ground(c, W, H - Y(0) + 10, rng(9)); c.restore() }
    for (const g of this.grips) { const y = Y(g.y); if (y > -250 && y < H + 260) { if (g.nb && g.nb.up > 0.02) this.neighbour(c, g, y); if (g.kind !== 'goal') drawGrip(c, g, y, w) } }
    const gy = Y(this.goalY); if (gy > -60 && gy < H + 240) { dormer(c, w.place, gy, () => { if (this.state === 'win') this.inside(c, gy) }); dormerTop(c, w.place, gy); if (this.state === 'win') this.over(c, gy); box(c, 132, gy - 6, 126, 14, 2); paint(c, light(w.place.wall.cols[0], 0.35), 4.6); if (this.state !== 'win') { c.save(); c.translate(195, gy - 66 + Math.sin(w.t * 4) * 5); key(c); c.restore() } }
    for (const b of this.bites) { const y = Y(b.y); if (!b.got && y > -30 && y < H + 30) { c.save(); c.translate(b.x, y + Math.sin(w.t * 2.4 + b.seed) * 3); c.rotate(Math.sin(w.t * 1.7 + b.seed) * 0.14); drawFood(c, w.fig.food, 36); c.restore() } }
    for (const b of this.bugs) { const y = Y(b.y); if (y > -50 && y < H + 50) { c.save(); c.translate(b.x, y + Math.sin(w.t * 5 + b.x0) * 5); if (b.v > 0 && [2, 3, 7].includes(w.fig.foe as number)) c.scale(-1, 1); drawFoe(c, w.fig.foe, w.t, 56, true); c.restore() } }
    if (this.state !== 'win') this.player(c, Y, k)
    w.drawBits(c)
    // Zielpunkte
    if (this.pull && Math.hypot(...this.pull) > 20) { let x = this.x, y = this.y; const b = this.cur.kind === 'line' ? 1.12 : 1, vx = -this.pull[0] * POWER * b; let vy = -this.pull[1] * POWER * b; for (let i = 1; i <= 11; i++) { for (let j = 0; j < 4; j++) { x += vx * 0.0125; vy += G * 0.0125; y += vy * 0.0125 } if (x < 20 || x > W - 20) break; oval(c, x, Y(y), 6.6 - i * 0.36); c.globalAlpha = 1 - i * 0.06; paint(c, CREAM, 2.6); c.globalAlpha = 1 } }
    c.restore()
    if (this.hint < 9 && this.state === 'hang' && this.cur === this.grips[0] && !this.pull) { const u = (w.t % 1.8) / 1.8, y = Y(this.y) + 210 + clamp(u * 1.6) * 74; c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; oval(c, 195, y, 17); paint(c, 'rgba(255,249,238,.85)', 4); c.beginPath(); c.moveTo(195, Y(this.y) + 210); c.lineTo(195, y - 20); c.setLineDash([2, 10]); ink(c, 5, CREAM); c.setLineDash([]); c.globalAlpha = 1 }
    for (const g of this.grips) if (g.nb && g.nb.up > 0.6 && Y(g.y) > 60 && Y(g.y) < H + 60) bubble(c, g.nb.say, g.x, Y(g.y) - 128, 8, W - 8, clamp((g.nb.up - 0.6) * 3))
    if (this.state === 'win') w.drawTalk(c, 195, gy - 66 - topOf(w.fig) * 0.56 * 0.9 - 20); else w.drawTalk(c, this.x + 60, Y(this.y) - 58)
  }
  player(c: Ctx, Y: (y: number) => number, k: number) {
    const w = this.w, f = w.fig, y = Y(this.y)
    if (this.state === 'ground') { const p = w.rig.pose({ mood: 'sad', squash: 0.16 + 0.1 * Math.max(0, 1 - this.wait * 3), headRot: Math.sin(w.t * 3) * 0.1 }); shadow(c, this.x, Y(0) + 2, 44); c.save(); c.translate(this.x, Y(0) - SOLE * k); c.scale(k, k); drawFigure(c, f, p, w.t); c.restore(); dizzy(c, this.x, Y(0) - 160, w.t); return }
    const fly = this.state === 'fly', fall = fly ? clamp((this.vy - 250) / 350) : 0, lean = fly ? clamp(this.vx * 0.0007, -0.5, 0.5) : this.swing.x + this.cur.a * 0.1, p = this.pull ?? [0, 0]
    // Schatten auf der Wand
    c.save(); c.translate(this.x + 15 + p[0] * 0.5, y + 118 * k * 1.6 + p[1] * 0.5); oval(c, 0, 0, 62 * k * 1.7, 88 * k * 1.7); c.fillStyle = 'rgba(35,12,30,.17)'; c.fill(); c.restore()
    c.save(); c.translate(this.x, y - 8); c.rotate(lean); drawHang(c, f, w.rig, k, { pullX: p[0] * 0.55, pullY: Math.max(0, p[1] * 0.55), lean, mood: this.pull && Math.hypot(...p) > 24 ? 'strain' : fly && this.vy < -100 ? 'happy' : 'rest', pipe: !fly && this.cur.kind === 'pipe', flail: fall, look: this.pull || fly ? [w.rig.lx, w.rig.ly] : undefined, t: w.t }); c.restore()
  }
  neighbour(c: Ctx, g: Grip, y: number) {
    const n = g.nb!, f = n.rig.fig, k = 0.36; clipTo(c, () => { c.beginPath(); c.rect(g.x - 39, y - 147, 78, 147) }, () => { const p = n.rig.idle(0); p.mood = 'grump'; p.hands = [{ x: -62, y: 66, rot: Math.PI, kind: 'relax' }, { x: 62, y: 66, rot: Math.PI, kind: 'relax' }]; c.translate(g.x, y - 20 + (1 - n.up) * 120); c.scale(k, k); p.headRot += Math.sin(n.t * 11) * 0.04; drawFigure(c, f, p, n.t) })
  }
  inside(c: Ctx, gy: number) { const w = this.w, u = clamp(this.wait * 2.4), k = 0.52; c.save(); c.translate(195, gy - 14 + (1 - u) * 90); c.scale(k, k); const p = w.rig.idle(0); p.hands = [{ x: -40, y: 90, rot: Math.PI, kind: 'relax' }, { x: 40, y: 90, rot: Math.PI, kind: 'relax' }]; if (this.wait > 1.3) p.mood = w.rig.mood ?? 'smug'; drawFigure(c, w.fig, p, w.t); c.restore() }
  over(c: Ctx, gy: number) { if (this.wait > 0.35) { clipTo(c, () => { c.beginPath(); c.rect(-10, gy - 600, 420, 594) }, () => this.inside(c, gy)); const u = clamp((this.wait - 0.5) * 4); if (u > 0) { c.save(); c.translate(300, gy - 70 - Math.sin(this.w.t * 6) * 4); c.scale(u, u); c.save(); c.translate(-2, -30); key(c); c.restore(); c.rotate(0.2); const hk = 0.62 * handScale(this.w.fig) + 0.1; c.scale(hk, hk); c.translate(0, 34); hand(c, 'fist', skin(SKINS[this.w.fig.o.skin]), -1); c.restore() } } }
  auto() {
    if (this.state !== 'hang' || this.hang < 0.35) return; let best: [number, number] | null = null, bs = 1e9
    for (let a = -0.9; a <= 0.9; a += 0.06) for (let l = 70; l <= PULL; l += 8) { let x = this.x, y = this.y, vx = Math.sin(a) * l * POWER, vy = -Math.cos(a) * l * POWER, t = 0, hit: Grip | null = null; while (t < 1.6 && !hit) { const oy = y; t += 0.016; vy += G * 0.016; x += vx * 0.016; y += vy * 0.016; if (x < 28 || x > W - 28) vx *= -0.55; if (vy > -230 && t > 0.1) for (const g of this.grips) if (g !== this.cur && g.drop === 0 && Math.abs(x - g.x) < g.w / 2 + 12 && Math.max(oy, y) > g.y - 4 && Math.min(oy, y) < g.y + g.h + 6) { hit = g; break } if (this.bugs.some(b => Math.hypot(b.x + b.v * t - x, b.y - y - 40) < 56)) break } if (hit && hit.y + (hit.nb ? 60 : 0) < bs && hit.y < this.y - 20) { bs = hit.y + (hit.nb ? 60 : 0); best = [-Math.sin(a) * l, Math.cos(a) * l] } }
    if (best) { this.pull = best; this.up() }
  }
}
function key(c: Ctx) { c.save(); c.rotate(-0.5); oval(c, 0, 14, 12); ink(c, 17); line(c, [[0, 4], [0, -26]]); ink(c, 17); line(c, [[0, -24], [11, -24], [0, -24], [0, -14], [9, -14]], 0); ink(c, 15); oval(c, 0, 14, 12); ink(c, 8, '#ffc91f'); line(c, [[0, 4], [0, -26]]); ink(c, 8, '#ffc91f'); line(c, [[0, -24], [11, -24], [0, -24], [0, -14], [9, -14]], 0); ink(c, 6, '#ffc91f'); c.restore() }

function drawGrip(c: Ctx, g: Grip, y: number, w: World) {
  const x = g.x, L = g.w / 2; c.save(); c.translate(x, y)
  const sh = (a: number, b: number, ww: number, h: number) => { c.fillStyle = 'rgba(35,12,30,.2)'; c.fillRect(a, b, ww, h) }
  switch (g.kind) {
    case 'sill': { const k = '#c9b48f'; sh(-L + 5, 8, g.w, 10); box(c, -L, -6, g.w, 15, 1.5); paint(c, k, 4.4); c.fillStyle = light(k, 0.6); c.fillRect(-L + 3, -4, g.w - 6, 4); c.fillStyle = dark(k, 0.25); c.fillRect(-L + 3, 4, g.w - 6, 3); line(c, [[L * 0.42, -5], [L * 0.34, 8]]); ink(c, 2.6); break }
    case 'awning': { sh(-L + 6, 34, g.w, 8); poly(c, [[-L, -2], [L, -2], [L + 13, 30], [-L - 13, 30]]); paint(c, '#c8402c', 4.4); for (let i = 0; i < 6; i += 2) { const s = g.w / 6, s2 = (g.w + 26) / 6; poly(c, [[-L + (i + 1) * s, 0], [-L + (i + 2) * s, 0], [-L - 13 + (i + 2) * s2, 29], [-L - 13 + (i + 1) * s2, 29]]); c.fillStyle = CREAM; c.fill() } for (let i = 0; i < 6; i++) { const s2 = (g.w + 26) / 6; c.beginPath(); c.arc(-L - 13 + (i + 0.5) * s2, 30, s2 / 2, 0, Math.PI); c.closePath(); paint(c, i % 2 ? CREAM : '#c8402c', 3.6) } box(c, -L - 3, -7, g.w + 6, 10, 4); paint(c, '#8d9aa0', 4.4); break }
    case 'box': {
      if (g.drop > 0) { const t = g.drop, f = t < 3 ? t : 0; if (t > 3) { c.globalAlpha = t - 3 } else { c.translate(0, 700 * f * f); c.rotate(f * 1.4); if (f > 1.2) { c.restore(); return } } }
      c.rotate(g.a * 0.09); sh(-L + 6, 24, g.w - 8, 10); for (const q of [-1, 1]) { line(c, [[q * L * 0.6, 24], [q * L * 0.6 - 5, 31]]); ink(c, 5.6, '#4a4350') } c.fillStyle = '#4f7f43'; for (let i = 0; i < 9; i++) { oval(c, -L + 8 + (i * (g.w - 16)) / 8, -5 - (i % 2) * 4, 9, 8); c.fill() }
      for (let i = 0; i < 6; i++) { const fx = -L + 9 + (i * (g.w - 18)) / 5, fy = -14 - ((i * 7) % 3) * 5, k = i % 3 ? '#e23b30' : '#f07a92'; c.fillStyle = k; for (let j = 0; j < 5; j++) { oval(c, fx + Math.cos(j * 1.26) * 4.6, fy + Math.sin(j * 1.26) * 4.6, 3.9); c.fill() } oval(c, fx, fy, 2.6); c.fillStyle = '#ffd66b'; c.fill() }
      poly(c, [[-L, -3], [L, -3], [L - 7, 24], [-L + 7, 24]]); paint(c, '#a8482c', 4.4); box(c, -L - 2, -6, g.w + 4, 9, 2); paint(c, '#c8643f', 4.2); break
    }
    case 'balcony': { sh(-L + 6, 62, g.w, 12); for (let i = 0; i <= 8; i++) { const X = -L + 9 + (i * (g.w - 18)) / 8; line(c, [[X, 2], [X, 50]]); ink(c, 3.4, '#2a2430') } for (let i = 0; i < 4; i++) { oval(c, -L + 9 + ((i * 2 + 1) * (g.w - 18)) / 8, 27, 8.4); ink(c, 3.2, '#2a2430') } box(c, -L - 3, 49, g.w + 6, 13, 1); paint(c, '#8d7a72', 4.4); box(c, -L - 3, -5, g.w + 6, 9, 4.5); paint(c, '#74898a', 4.2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-L + 2, -3, g.w - 4, 2); break }
    case 'dish': { c.rotate(g.a * 0.16); line(c, [[4, 8], [10, 30]]); ink(c, 10); ink(c, 4, '#6c757b'); oval(c, 4, 8, L + 4, L * 0.72, -0.08); c.fillStyle = 'rgba(35,12,30,.2)'; c.fill(); oval(c, 0, 2, L + 2, L * 0.74, -0.1); paint(c, '#d5dadb', 4.6); oval(c, 1, 5, L * 0.72, L * 0.5, -0.1); c.fillStyle = '#aeb7bc'; c.fill(); line(c, [[-7, 0], [6, 22]]); ink(c, 3.6, '#4a4f57'); oval(c, -8, -1, 5); c.fillStyle = '#4a4f57'; c.fill(); break }
    case 'line': {
      const s = 14 + g.a * 12, yy = (u: number) => (1 - (2 * u - 1) ** 2) * s; for (const q of [-1, 1]) { oval(c, q * L, 0, 8); paint(c, '#6c6a72', 4) } const pth = (o: number, k: string) => { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16; i ? c.lineTo(-L + u * g.w, yy(u)) : c.moveTo(-L, yy(u)) } ink(c, o, k) }
      const it = (u: number, d: () => void) => { c.save(); c.translate(-L + u * g.w, yy(u)); c.rotate(g.a * 0.18 + Math.sin(w.t * 1.6 + u * 7) * 0.05); d(); for (const q of [-7, 7]) { box(c, q - 2, -5, 4, 9, 1); paint(c, '#d9a05a', 2) } c.restore() }
      it(0.17, () => { poly(c, [[-12, 2], [12, 2], [25, 14], [17, 24], [13, 19], [13, 46], [-13, 46], [-13, 19], [-17, 24], [-25, 14]]); paint(c, '#efe8da', 4); oval(c, 0, 25, 6); c.fillStyle = '#d4402f'; c.fill() }); it(0.4, () => { blob(c, [[-17, 2], [17, 2], [15, 16], [5, 26], [-5, 26], [-15, 16]], 0.3); paint(c, CREAM, 4); for (const [a, b] of [[-7, 9], [5, 7], [0, 17]]) { oval(c, a, b, 2.4); c.fillStyle = '#d4402f'; c.fill() } }); it(0.61, () => { poly(c, [[-6, 2], [7, 2], [7, 26], [18, 32], [17, 40], [-6, 40]]); paint(c, CREAM, 4); c.fillStyle = '#d4402f'; c.fillRect(-4, 6, 9, 3); c.fillRect(-4, 12, 9, 3) }); it(0.82, () => { poly(c, [[-14, 2], [14, 2], [18, 58], [5, 58], [0, 20], [-5, 58], [-18, 58]]); paint(c, '#46587f', 4) }); pth(7, INK); pth(3.4, '#fbeecb'); break
    }
    case 'pipe': { sh(-3, -12, 20, g.h + 40); box(c, -10, -26, 20, g.h + 62, 2); paint(c, '#93a1a7', 4.4); c.fillStyle = '#c9d4d7'; c.fillRect(-6, -24, 5, g.h + 58); c.fillStyle = 'rgba(40,20,40,.22)'; c.fillRect(3, -24, 5, g.h + 58); for (let i = 0; i < 3; i++) { box(c, -14, -6 + (i * g.h) / 2, 28, 9, 2); paint(c, '#a9b6bb', 4) } box(c, -15, g.h + 30, 30, 12, 2); paint(c, '#a9b6bb', 4); break }
    case 'lamp': { line(c, [[0, 0], [0, 12]]); ink(c, 6); const gr = c.createRadialGradient(0, 34, 4, 0, 34, 54); gr.addColorStop(0, 'rgba(255,226,150,.5)'); gr.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = gr; c.fillRect(-54, -20, 108, 108); c.rotate(g.a * 0.1); oval(c, 0, 26, 8); paint(c, '#fff0b4', 3); poly(c, [[-9, 4], [9, 4], [21, 25], [-21, 25]]); paint(c, '#2f6b57', 4.2); tube(c, () => { c.moveTo(-16, 0); c.lineTo(16, 0) }, '#8d9aa0', 6, 4); break }
    case 'sign': { c.rotate(g.a * 0.05); for (const q of [-1, 1]) { line(c, [[q * L * 0.7, -8], [q * L * 0.7, 2]]); ink(c, 5) } sh(-L + 4, 4, g.w, 32); box(c, -L, 0, g.w, 32, 4); paint(c, '#174a8c', 4.2); box(c, -L + 4, 4, g.w - 8, 24, 2); ink(c, 1.8, CREAM); textIn(c, street(w.who, ['Allee', 'Platz', 'Gasse', 'Ufer', 'Weg'][(g.f + 1) % 5]), 0, 16, g.w - 18, 22, 21, CREAM); tube(c, () => { c.moveTo(-L, -5); c.lineTo(L, -5) }, '#8d9aa0', 5, 3.6); break }
    case 'gutter': { sh(-L, 14, g.w, 12); c.beginPath(); c.moveTo(-L, -8); c.lineTo(L, -8); c.lineTo(L, 4); c.quadraticCurveTo(x < 195 ? L - 3 : L, 15, x < 195 ? L - 16 : L, 15); c.lineTo(x < 195 ? -L : -L + 16, 15); c.quadraticCurveTo(x < 195 ? -L : -L + 3, 15, -L, 4); c.closePath(); paint(c, '#8d9ea6', 4.6); c.fillStyle = '#c9d6da'; c.fillRect(-L + 3, -6, g.w - 6, 5); break }
  }
  c.restore()
}
export const climb: GameDef = {
  id: 'climb', name: 'Hochklettern', title: n => `${gen(n)} Aufstieg`, make: w => new Climb(w),
  intro: f => `${short(f.name)} hat den Schlüssel oben vergessen. Oben ist das Dachgeschoss.`,
  how: 'Irgendwo ziehen wie an einem Gummiband. Loslassen.',
  poster(c, w, h, f, rig) { const k = Math.min(0.5, (h * 0.86) / (topOf(f) + SOLE + 110)); c.save(); c.translate(w * 0.5, 26); box(c, -w * 0.36, -8, w * 0.72, 13, 2); paint(c, '#c9b48f', 4); c.rotate(Math.sin(rig.t * 1.8) * 0.06); drawHang(c, f, rig, k, { pullX: 0, pullY: 0, lean: 0, mood: 'smug', t: rig.t }); c.restore() },
}
