/** Hüpfen: endlos nach oben, das Federn geht von selbst. Lenken per Ziehen, der Rand führt auf die andere Seite. */
import { TAU, clamp, damp, lerp, range } from '../core/math.ts'
import { type Ctx, CREAM, INK, alpha, blob, box, clipTo, ink, light, lin, line, mix, oval, paint, poly } from '../core/paint.ts'
import { DISPLAY, gen, initial, short, textIn } from '../core/text.ts'
import { SOLE, drawFigure, topOf, type Pose, type Rig } from '../figure/figure.ts'
import { drawFood, foodName } from '../world/food.ts'
import { drawFoe, foeName, foeSays } from '../world/foes.ts'
import { TILE, layers } from '../world/places.ts'
import { type Game, type GameDef, type Result, World, W, dizzy, shadow } from './kit.ts'

/** Sprung: 242 Einheiten hoch. Der größte Abstand zweier Tritte bleibt deutlich darunter. */
const G = 1900, JUMP = 960, SPRING = 1480, PX = 14, FULL = 10, P = W + 44, STAR = [250, 700, 1300]
type Kind = 'board' | 'lift' | 'cloud'
interface Step { x: number; y: number; w: number; kind: Kind; home: number; amp: number; ph: number; bed: boolean; sink: number; sv: number; gone: number; mark: number }
interface Bite { x: number; y: number; got: boolean }
interface Nerv { x: number; y: number; home: number; ph: number; out: number; vy: number; rot: number }

function hopPose(rig: Rig, f: World['fig'], vy: number, vx: number, lift: number): Pose {
  const up = clamp(-vy / 700), down = clamp(vy / 600), top = -topOf(f)
  const p = rig.pose({ turn: clamp(vx / 500, -0.7, 0.7), headRot: clamp(vx / 2600, -0.14, 0.14), bodyRot: clamp(vx / 1900, -0.2, 0.2), headY: -up * 4 + down * 3 })
  const fl = Math.sin(rig.t * 22) * 0.22 * down
  p.hands = [{ x: lerp(-66, -92, down), y: lerp(lerp(48, 66, up), -18, down), rot: lerp(Math.PI + 0.3, -0.9, down) + fl, kind: down > 0.4 ? 'palm' : 'relax' }, { x: lerp(66, 92, down), y: lerp(lerp(48, 66, up), -18, down), rot: lerp(Math.PI - 0.3, 0.9, down) - fl, kind: down > 0.4 ? 'palm' : 'relax' }]
  p.feet = [{ x: -17 - down * 9, y: 112 - down * 14, rot: up * 0.55 }, { x: 17 + down * 9, y: 112 - down * 5 + up * 3, rot: -up * 0.35 }]
  if (lift > 0) { p.hands[1] = { x: 52, y: top * 0.9, rot: 0.1, kind: 'fist' }; p.hands[0] = { x: -80, y: 30, rot: -2.2 + Math.sin(rig.t * 9) * 0.3, kind: 'palm' }; const k = Math.sin(rig.t * 11) * 9; p.feet = [{ x: -18, y: 108 + k, rot: 0.3 }, { x: 18, y: 108 - k, rot: -0.3 }] }
  return p
}
class Hop implements Game {
  result: Result | null = null
  L; floor: number; k: number; x = W / 2; tx = W / 2; vx = 0; y = 0; vy = 0; cam: number; topY = 0; max = 0; steps: Step[] = []; bites: Bite[] = []; foes: Nerv[] = []
  food = 0; total = 0; stomps = 0; lift = 0; safe = 0; squash = 0; sv = 0; keyDir = 0; last = NaN; state: 'go' | 'fall' | 'down' = 'go'; wait = 0; nextFoe = -1250; nextMark = 100; clouds = 0; record = false; stage = 0; lives = 3
  constructor(public w: World) {
    this.floor = w.H - Math.max(112, w.bottom + 86); this.L = layers(w.place, w.H, this.floor, w.who, 1.6); this.k = w.k * 0.7; this.cam = -this.floor; this.topY = -40; this.grow()
  }
  get m() { return Math.max(0, Math.floor(this.max / PX)) }
  get X() { return ((((this.x + 22) % P) + P) % P) - 22 }
  down(x: number) { this.last = x }
  move(x: number) { if (!Number.isNaN(this.last)) this.tx += (x - this.last) * 1.45; this.last = x }
  up() { this.last = NaN }
  key(k: string, d: boolean) { const n = k === 'ArrowLeft' || k === 'a' ? -1 : k === 'ArrowRight' || k === 'd' ? 1 : 0; if (n) this.keyDir = d ? n : this.keyDir === n ? 0 : this.keyDir }
  /** Baut nach oben weiter, immer erreichbar */
  grow() {
    const r = this.w.r
    while (this.topY > this.cam - 260) {
      const m = -this.topY / PX, d = clamp(m / 900), y = this.topY - range(r, lerp(58, 104, d), lerp(92, 174, d)); let kind: Kind = 'board'; const q = r()
      if (m > 45) { if (q < lerp(0.1, 0.36, d)) kind = 'lift'; else if (q > lerp(0.88, 0.66, d) && this.clouds < 2) kind = 'cloud' }
      let mark = 0; if (-y / PX >= this.nextMark) { mark = this.nextMark; this.nextMark += 100; kind = 'board' }
      this.clouds = kind === 'cloud' ? this.clouds + 1 : 0
      const w = mark ? 104 : lerp(84, 64, d), x = mark ? range(r, 90, W - 90) : range(r, w / 2 + 8, W - w / 2 - 8), bed = kind === 'board' && !mark && m > 20 && r() < 0.1
      const put = (px: number, py: number, kd: Kind, b: boolean, mk: number) => this.steps.push({ x: px, y: py, w, kind: kd, home: kd === 'lift' ? W / 2 : px, amp: kd === 'lift' ? W / 2 - w / 2 - 14 : 0, ph: r() * TAU, bed: b, sink: 0, sv: 0, gone: 0, mark: mk }); put(x, y, kind, bed, mark)
      if (m < 250 && !mark && r() < lerp(0.45, 0, m / 250)) put((x + W / 2 - 10) % (W - w - 16) + w / 2 + 8, y - range(r, -18, 26), 'board', false, 0)
      if (!bed && !mark && r() < 0.38) this.bites.push({ x: kind === 'lift' ? range(r, 50, W - 50) : x, y: y - 42, got: false })
      if (y < this.nextFoe) { const fx = x < W / 2 ? range(r, W * 0.62, W - 46) : range(r, 46, W * 0.38); this.foes.push({ x: fx, home: fx, y: y - 62, ph: r() * 6, out: 0, vy: 0, rot: 0 }); this.nextFoe = y - lerp(980, 520, d) * range(r, 0.8, 1.25) }
      this.topY = y
    }
  }
  jump(v: number) { this.vy = -v; this.sv = 5.5; this.w.rig.kick(0, 300) }
  update(dt: number) {
    const w = this.w; w.tick(dt); this.safe -= dt; this.sv += (-this.squash * 420 - this.sv * 20) * dt; this.squash += this.sv * dt
    for (const s of this.steps) { if (s.amp) s.x = s.home + Math.sin(w.t * lerp(0.75, 1.15, clamp(-s.y / PX / 900)) + s.ph) * s.amp; s.sv += (-s.sink * 300 - s.sv * 13) * dt; s.sink += s.sv * dt; if (s.gone && (s.gone += dt) > 2.2) s.gone = 0 }
    for (const f of this.foes) { f.x = f.home + Math.sin(w.t * 1.3 + f.ph) * 34; if (f.out) { f.out += dt; f.vy += G * 0.8 * dt; f.y += f.vy * dt; f.rot += dt * 7 } }
    if (this.state !== 'go') return this.ending(dt)
    if (this.keyDir) this.tx += this.keyDir * 430 * dt
    this.tx = clamp(this.tx, this.x - 190, this.x + 190); const px = this.x; this.x = damp(this.x, this.tx, 13, dt); this.vx = damp(this.vx, dt ? (this.x - px) / dt : 0, 14, dt)
    const py = this.y, X = this.X
    if (this.lift > 0) { this.lift -= dt; this.vy = damp(this.vy, -820, 6, dt); if (this.lift <= 0) { this.vy = -700; w.sfx('pop'); w.burst(X + 20, this.y - this.cam - 120, '#e58aa5', 14, 220); w.say(['Und jetzt ohne.', 'Da waren mal Ballons.', 'Das war der bequeme Teil.']) } } else this.vy = Math.min(1150, this.vy + G * dt)
    this.y += this.vy * dt; this.max = Math.max(this.max, -this.y)
    const near = (x: number, d: number) => Math.min(Math.abs(x - X), P - Math.abs(x - X)) < d
    if (this.vy > 0) {
      if (this.y >= 0 && this.cam > -this.floor - 130) { this.y = 0; this.jump(JUMP); w.sfx('jump'); w.dust(X, this.floor, 4) }
      for (const s of this.steps) if (!s.gone && py <= s.y + 3 && this.y >= s.y && near(s.x, s.w / 2 + 13)) {
        this.y = s.y; s.sv = 130
        if (s.bed) { this.jump(SPRING); w.sfx('fling'); w.buzz('grab'); w.rig.feel('happy', 0.9); w.say(['Federkern.', 'Gute Matratze.', 'Ab ins Bett. Und wieder raus.']) } else { this.jump(JUMP); w.sfx('jump') }
        if (s.kind === 'cloud') { s.gone = 0.001; for (let i = 0; i < 2; i++) w.burst(s.x, s.y - this.cam, '#ffffff', 6, 110, 6) } else w.dust(X, s.y - this.cam, 3)
        break
      }
    }
    for (const b of this.bites) if (!b.got && near(b.x, 40) && b.y > this.y - 118 && b.y < this.y + 12) {
      b.got = true; this.total++; w.buzz('tick'); w.burst(b.x, b.y - this.cam, '#ffd66b', 6, 130, 3)
      if (this.lift > 0) { w.sfx('collect', 5); continue } w.sfx('collect', this.food); if (++this.food >= FULL) { this.food = 0; this.lift = 1.7; w.sfx('yum'); w.buzz('win'); w.rig.feel('happy', 1.9); w.pop(W / 2, this.y - this.cam - 150, 'Höhenflug!', '#ffd66b') }
    }
    for (const f of this.foes) if (!f.out && near(f.x, 44) && f.y > this.y - 112 && f.y < this.y + 24) {
      if (this.lift > 0) { f.out = 0.01; f.vy = -500; w.sfx('hit'); continue }
      if (this.vy > 0 && py < f.y + 6) { f.out = 0.01; f.vy = 120; this.stomps++; this.jump(JUMP * 1.16); w.sfx('pop'); w.buzz('grab'); w.burst(f.x, f.y - this.cam, CREAM, 10, 200); w.rig.feel('smug', 1); w.say([`Entschuldigung, ${foeName(w.fig.foe)}.`, 'Danke fürs Festhalten.', 'Das war Absicht.']) }
      else if (this.safe <= 0) { this.safe = 1.3; this.vy = Math.max(this.vy, 90); this.food = Math.max(0, this.food - 3); w.shake = 1; w.sfx('hit'); w.buzz('hit'); w.rig.feel('strain', 1); w.burst(X, this.y - this.cam - 50, CREAM, 10, 220); w.say([...foeSays(w.fig.foe), 'Ich hatte gerade Schwung!'], true) }
    }
    this.cam = Math.min(this.cam, damp(this.cam, this.y - w.H * 0.47, 11, dt)); this.grow()
    const low = this.cam + w.H + 260; this.steps = this.steps.filter(s => s.y < low); this.bites = this.bites.filter(b => !b.got && b.y < low); this.foes = this.foes.filter(f => f.y < low)
    const m = this.m; if (w.best > 0 && m > w.best && !this.record) { this.record = true; w.pop(W / 2, w.top + 170, 'Rekord!', '#ffd66b'); w.confetti(30); w.sfx('go') }
    const T: [number, string[]][] = [[30, ['Wer braucht schon einen Aufzug.', 'Meine Knie schreiben mit.']], [130, [`${short(w.fig.name)}, bitte zum Boden.`, 'Von hier sieht alles aus wie Arbeit.']], [280, ['Ist die Wolke privat?', 'Die Luft wird dünn. Ich nicht.']], [480, ['Hab ich den Herd ausgemacht?', 'Flugverkehr. Kopf einziehen.']], [700, ['Kein Empfang. Endlich.', 'Hier oben ist niemand. Schön.']], [1000, ['Der Mond ist kleiner als gedacht.', 'Mein Kopf hat jetzt eine Umlaufbahn.']]]
    if (T[this.stage] && m >= T[this.stage][0]) { w.say(T[this.stage][1]); this.stage++ }
    w.rig.update(dt, this.x / this.k, this.y / this.k, [clamp(this.vx / 300, -1, 1), this.vy > 250 ? 0.8 : -0.6])
    if (this.y - this.cam > w.H + 30 && this.lives > 1) {
      // Rettung: unten wartet eine Matratze
      this.lives--; this.y = this.cam + w.H - 26; this.steps.push({ x: this.X, y: this.y, w: 84, kind: 'board', home: this.X, amp: 0, ph: 0, bed: true, sink: 0, sv: 160, gone: 0, mark: 0 }); this.jump(SPRING * 1.06); this.safe = 1.2; w.sfx('fling'); w.buzz('hit'); w.rig.feel('oh', 1); w.say(this.lives === 2 ? ['Wer hat die Matratze da hingelegt?', 'Danke, Matratze.'] : ['Letzte Matratze. Wirklich.', 'Mehr Matratzen gibt es nicht.'], true)
    }
    if (this.y - this.cam > w.H + 100) { this.lives = 0; this.state = 'fall'; this.wait = 0; w.sfx('fall'); w.buzz('hit') }
  }
  /** Nach dem Absturz geht es zurück zum Anfang. Unten steht schließlich noch alles. */
  ending(dt: number) {
    const w = this.w; this.wait += dt
    if (this.state === 'fall') {
      if (this.wait < 0.55) this.cam += 2600 * dt
      else if (this.cam !== -this.floor) { this.cam = -this.floor; this.steps = []; this.bites = []; this.foes = []; this.x = W / 2; this.y = -w.H - 80; this.vy = 900; w.rig.feel('oh', 2) }
      else { this.y += this.vy * dt; if (this.y >= 0) { this.y = 0; this.state = 'down'; this.wait = 0; this.sv = 9; w.shake = 1; w.dust(W / 2, this.floor, 14); w.sfx('land'); w.sfx('hit'); const won = this.m >= STAR[0]; w.rig.feel(won ? 'happy' : 'sad', 5); if (won) { w.confetti(50); w.sfx('win') } else w.sfx('lose'); w.say(['Der Boden. Wir kennen uns.', 'Runter ging schneller.', 'Ich wollte eh wieder runter.'], true) } }
    } else if (this.wait > 0.5 && !this.result) this.finish()
    w.rig.update(dt, 0, this.y / this.k, [0, 0])
  }
  finish() {
    const w = this.w, m = this.m, stars = STAR.filter(s => m >= s).length
    this.result = { won: stars > 0, stars, score: m, title: m >= STAR[2] ? `${w.who} war im All` : stars ? `${w.who} war oben` : `${w.who} ist unten`, line: m >= STAR[2] ? 'Ohne Helm. Passt ja keiner.' : m >= STAR[1] ? 'Die Wolken lassen grüßen.' : stars ? 'Und hat die Nachbarn von oben gesehen.' : `Ab ${STAR[0]} m gibt es den ersten Stern.`, stats: [['Höhe', `${m} m`], [foodName(w.fig.food), String(this.total)], ['Draufgetreten', `${this.stomps}×`]] }
  }
  hud() { return { food: 1, hearts: this.lives, items: [`${this.m} m`, `${this.lift > 0 ? FULL : this.food}/${FULL}`] } }
  sky(c: Ctx) {
    const w = this.w, H = w.H, up = -this.cam - this.floor, m = up / PX, base = w.place.sky
    const at = (h: number) => { const S: [number, string][] = [[0, base[0]], [110, mix(base[0], '#4f9fd0', 0.75)], [330, '#4f8fcb'], [560, '#33508f'], [800, '#1f2350'], [1050, '#120e2b']]; for (let i = 1; i < S.length; i++) if (h < S[i][0]) return mix(S[i - 1][1], S[i][1], clamp((h - S[i - 1][0]) / (S[i][0] - S[i - 1][0]))); return S[5][1] }
    c.fillStyle = lin(c, 0, 0, 0, H, at(m + 90), at(m)); c.fillRect(0, 0, W, H)
    const st = clamp((m - 480) / 300); if (st > 0) for (let i = 0; i < 70; i++) { const h = Math.sin(i * 91.7) * 43758.5, q = h - Math.floor(h), y = (((i * 137.5 + up * (0.05 + q * 0.05)) % (H + 20)) + H + 20) % (H + 20) - 10; c.fillStyle = `rgba(255,248,225,${st * (0.35 + q * 0.6)})`; c.fillRect(q * 6151 % W, y, q > 0.8 ? 3 : 2, q > 0.8 ? 3 : 2) }
    const band = (h: number, f: number, d: (y: number) => void) => { const y = H * 0.4 + (up - h * PX) * f; if (y > -190 && y < H + 190) d(y) }
    const cl = (x: number, y: number, k: number, a: number) => { c.fillStyle = `rgba(255,253,247,${a})`; for (const [p, q, r] of [[-34, 4, 16], [-14, -8, 22], [12, -5, 19], [33, 5, 14]]) { oval(c, x + p * k, y + q * k, r * k); c.fill() } box(c, x - 48 * k, y + 2 * k, 94 * k, 17 * k, 9 * k); c.fill() }
    for (let i = 0; i < 20; i++) band(70 + i * 29, 0.34 + (i % 3) * 0.1, y => cl((i * 149) % 360 + 15, y, 0.8 + (i % 4) * 0.28, 0.34 * clamp((700 - m) / 200)))
    band(390, 0.5, y => { const x = ((w.t * 34) % 760) - 190; c.save(); c.translate(x, y); c.globalAlpha = 0.92; const s = `Grüße an ${w.who}`; c.font = `800 20px ${DISPLAY}`; const bw = Math.min(190, c.measureText(s).width + 24); line(c, [[-44, 0], [-64, 2]]); ink(c, 2.5); box(c, -64 - bw, -14, bw, 30, 3); paint(c, CREAM, 3.4); textIn(c, s, -64 - bw / 2, 1, bw - 14, 24, 20); blob(c, [[-44, -4], [-10, -12], [34, -8], [46, 2], [30, 11], [-20, 10]], 0.4); paint(c, '#c8402c', 3.8); poly(c, [[-42, -3], [-54, -20], [-38, -18], [-28, -6]]); paint(c, '#ffc91f', 3.4); poly(c, [[-4, 2], [-22, 20], [-6, 20], [16, 4]]); paint(c, '#ffc91f', 3.4); box(c, 14, -14, 15, 9, 3); paint(c, '#cfeaf2', 3); c.restore() })
    band(1050, 0.3, y => { c.save(); c.translate(292, y); oval(c, 0, 0, 62); paint(c, '#f3e6c0', 4.4); clipTo(c, () => oval(c, 0, 0, 62), () => { c.fillStyle = 'rgba(150,120,90,.22)'; c.beginPath(); c.arc(16, 12, 66, 0, TAU); c.arc(-10, -10, 66, 0, TAU, true); c.fill(); for (const [a, b, r] of [[-24, -16, 13], [14, 8, 17], [-8, 32, 9], [28, -28, 8]]) { oval(c, a, b, r, r * 0.86); c.fill() } }); line(c, [[-30, -58], [-30, -96]]); ink(c, 4); poly(c, [[-30, -96], [6, -90], [-30, -76]]); paint(c, '#c8402c', 3.4); textIn(c, initial(w.fig.name), -21, -87, 12, 14, 13, CREAM); c.restore() })
    for (let i = 0; i < 6; i++) band(1400 + i * 330, 0.3, y => { const x = (i * 211) % 300 + 45, r = 24 + (i % 3) * 12, col = ['#d98a5b', '#7fb0a0', '#b58bd0'][i % 3]; oval(c, x, y, r); paint(c, col, 4); clipTo(c, () => oval(c, x, y, r), () => { c.fillStyle = light(col, 0.25); c.fillRect(x - r, y - r * 0.3, r * 2, r * 0.34) }); if (i % 2) { c.beginPath(); c.ellipse(x, y, r * 1.7, r * 0.42, -0.25, 0.25, Math.PI - 0.25); ink(c, 4, '#efd9a0') } })
    // Startkulisse sinkt in Ebenen weg
    const L = this.L, a = clamp(1 - up / 900), haze = w.place.sky[w.place.sky.length - 1]; if (up < 5200) {
      if (a > 0) { c.globalAlpha = a; c.drawImage(L.sky, 0, 0, W, H); c.globalAlpha = 1 }
      if (w.place.indoor && up < 2600) { const e = up * 0.35; c.drawImage(L.sky, 0, e, W, H); if (e > 0) { c.fillStyle = light(w.place.wall.roof, 0.1); c.fillRect(0, e - 26, W, 26); c.beginPath(); c.rect(-10, e - 26, W + 20, 26); ink(c, 5) } }
      const t = (e: HTMLCanvasElement, f: number, h: number, y = 0) => { const o = y + up * f; if (o < H) c.drawImage(e, 0, o, TILE, h) }
      t(L.far, 0.35, L.g); c.fillStyle = alpha(haze, 0.3 * a); c.fillRect(0, 0, W, H); t(L.mid, 0.68, L.g + 6); t(L.ground, 1, L.h - L.g + 40, L.g)
    }
  }
  step(c: Ctx, s: Step) {
    const y = s.y - this.cam + s.sink * 1, h = s.w / 2, space = -s.y / PX > 620; c.save(); c.translate(s.x, y)
    if (s.kind === 'cloud') { if (s.gone > 0.34 && s.gone < 1.7) { c.restore(); return } c.globalAlpha = s.gone ? (s.gone < 1 ? clamp(1 - s.gone * 3) : 0.45) : 1; const k = s.gone < 1 ? 1 + s.gone * 1.6 : clamp((s.gone - 1.6) * 1.7); c.scale(k, k); const puffs: number[][] = [[-h * 0.78, 9, 10], [-h * 0.36, 7, 13], [h * 0.1, 5, 14], [h * 0.5, 8, 12], [h * 0.84, 11, 9]], all = (o: number) => { c.beginPath(); for (const [x, y, r] of puffs) { c.moveTo(x + r + o, y); c.arc(x, y, r + o, 0, TAU) } c.roundRect(-h * 0.86 - o, 8 - o, h * 1.74 + o * 2, 13 + o * 2, 7) }; all(2.6); c.fillStyle = INK; c.fill(); all(-2); c.fillStyle = '#ffffff'; c.fill(); clipTo(c, () => all(-2), () => { c.fillStyle = '#cfe0ea'; c.fillRect(-h * 1.2, 15, h * 2.4, 10) }); c.restore(); return }
    if (s.mark) { box(c, h - 22, -58, 6, 60, 2); paint(c, '#8a93a0', 3.2); const sw = 84; box(c, h - 19 - sw / 2, -96, sw, 44, 6); paint(c, '#174a8c', 4); box(c, h - 15.5 - sw / 2, -92.5, sw - 7, 37, 4); ink(c, 1.8, CREAM); textIn(c, `${s.mark} m`, h - 19, -81, sw - 16, 22, 23, CREAM); textIn(c, `${this.w.who} war hier`, h - 19, -63, sw - 14, 13, 13, CREAM) }
    if (s.kind === 'lift') { for (const x of [-h + 9, h - 9]) { line(c, [[x, 0], [x * 0.25, -30]]); ink(c, 3) } oval(c, 0, -31, 5); paint(c, '#8a93a0', 3); box(c, -h, 0, s.w, 15, 4); paint(c, '#ffc91f', 0); clipTo(c, () => box(c, -h, 0, s.w, 15, 4), () => { c.fillStyle = INK; for (let x = -h - 10; x < h + 14; x += 20) { poly(c, [[x, 16], [x + 9, 16], [x + 18, -1], [x + 9, -1]]); c.fill() } }); box(c, -h, 0, s.w, 15, 4); ink(c, 4.6); c.restore(); return }
    const col = space ? '#9fb0c0' : '#c98d55'; for (const x of [-h + 15, h - 15]) { poly(c, [[x - 5, 12], [x + 5, 12], [x, 24]]); paint(c, space ? '#64748a' : '#8a5a38', 3.2) }
    box(c, -h, 0, s.w, 14, 4); paint(c, col, 4.6); c.fillStyle = light(col, 0.35); c.fillRect(-h + 4, 2.6, s.w - 8, 3); for (const x of [-h + 9, h - 9]) { oval(c, x, 8.5, 1.8); c.fillStyle = INK; c.fill() }
    if (s.bed) { const q = clamp(s.sink * 0.9, -5, 9); for (const x of [-20, 0, 20]) { line(c, [[x - 5, -1], [x + 5, -4 + q * 0.3], [x - 5, -7 + q * 0.6], [x + 5, -10 + q]], 0.2); ink(c, 2.8) } box(c, -32, -24 + q, 64, 14, 6); paint(c, CREAM, 0); clipTo(c, () => box(c, -32, -24 + q, 64, 14, 6), () => { c.fillStyle = '#5b93c4'; for (let x = -28; x < 32; x += 12) c.fillRect(x, -26 + q, 5, 18) }); box(c, -32, -24 + q, 64, 14, 6); ink(c, 4.4) }
    c.restore()
  }
  figure(c: Ctx, X: number, y: number) {
    const w = this.w, k = this.k, over = this.state === 'down', p = over ? w.rig.idle(this.m >= STAR[0] ? 1 : 0) : hopPose(w.rig, w.fig, this.vy, this.vx, this.lift); p.squash = clamp(p.squash + this.squash, -0.14, 0.3)
    c.save(); c.translate(X, y - SOLE * k); c.scale(k, k)
    if (this.lift > 0) { const hx = 52, hy = -topOf(w.fig) * 0.9, n = ['#c8402c', '#ffc91f', '#5b93c4', '#e58aa5', '#6aa35a']; n.forEach((col, i) => { const a = (i - 2) * 0.36 + Math.sin(w.t * 5 + i) * 0.06, r = 128 + (i % 2) * 42, bx = hx + Math.sin(a) * r, by = hy - Math.cos(a) * r; line(c, [[hx, hy], [(hx + bx) / 2, (hy + by) / 2 + 9], [bx, by + 32]]); ink(c, 3.4); oval(c, bx, by, 29, 35); paint(c, col, 7); oval(c, bx - 10, by - 13, 6, 10, 0.5); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill() }) }
    drawFigure(c, w.fig, p, w.t); c.restore()
  }
  draw(c: Ctx) {
    const w = this.w, H = w.H; c.save(); if (w.shake) c.translate(Math.sin(w.t * 70) * 6 * w.shake, 0); this.sky(c)
    const by = -w.best * PX - this.cam; if (w.best > 20 && by > -20 && by < H) { c.setLineDash([12, 9]); c.beginPath(); c.moveTo(0, by); c.lineTo(W, by); ink(c, 3.4, CREAM); c.setLineDash([]); box(c, 8, by - 13, 70, 26, 5); paint(c, '#ffc91f', 3.6); textIn(c, 'Rekord', 43, by, 58, 20, 19) }
    for (const s of this.steps) this.step(c, s)
    for (const b of this.bites) if (!b.got) { c.save(); c.translate(b.x, b.y - this.cam + Math.sin(w.t * 3 + b.x) * 3); drawFood(c, w.fig.food, 36); c.restore() }
    for (const f of this.foes) { c.save(); c.translate(f.x, f.y - this.cam + (f.out ? 0 : Math.sin(w.t * 2.6 + f.ph) * 6)); c.rotate(f.rot); drawFoe(c, w.fig.foe, w.t + f.ph, 54, true); c.restore() }
    const X = this.X, y = this.y - this.cam; if (this.cam > -this.floor - 300) shadow(c, X, this.floor + 4, 34 * clamp(1 + this.y / 500, 0.3, 1))
    if (!(this.safe > 0 && this.state === 'go' && Math.floor(w.t * 14) % 2 === 0)) { this.figure(c, X, y + 3); if (X < 66) this.figure(c, X + P, y + 3); if (X > W - 66) this.figure(c, X - P, y + 3) }
    const hy = y - (topOf(w.fig) + SOLE) * this.k; if (this.state === 'down' && this.m < STAR[0]) dizzy(c, X, hy - 2, w.t, 38)
    w.drawBits(c); c.restore(); if (this.state !== 'fall') w.drawTalk(c, X, hy - (this.lift > 0 ? 90 : 10))
  }
  auto() {
    if (this.state !== 'go') return; const X = this.X, apex = this.vy < 0 ? this.y - (this.vy * this.vy) / 2 / G : this.y; let best: Step | null = null
    for (const s of this.steps) if (!s.gone && s.y > apex + 14 && s.y < this.cam + this.w.H - 10 && (!best || s.y < best.y)) { const t = (Math.max(0, -this.vy) + Math.sqrt(2 * G * Math.max(0, s.y - apex))) / G, d = Math.min(Math.abs(s.x - X), P - Math.abs(s.x - X)); if (d < 60 + t * 420) best = s }
    if (best) { let d = best.x - X; if (Math.abs(d) > P / 2) d -= Math.sign(d) * P; this.tx = this.x + clamp(d, -60, 60) }
  }
}
export const hop: GameDef = {
  id: 'hop', name: 'Hüpfen', title: n => `${gen(n)} Höhenflug`, make: w => new Hop(w),
  intro: f => `${short(f.name)} hüpft. Warum, weiß keiner. Oben gibt es ${foodName(f.food)}, dazwischen ${foeName(f.foe)}.`,
  how: 'Ziehen, um zu lenken. Hüpfen geht von selbst. Wer am Rand verschwindet, kommt gegenüber raus.',
  poster(c, w, h, f, rig) {
    const k = Math.min(0.48, (h * 0.6) / (topOf(f) + SOLE)); for (const [x, y, r] of [[0.2, 0.2, 0.7], [0.86, 0.36, 0.5]]) { c.fillStyle = 'rgba(255,253,247,.55)'; for (const [p, q, s] of [[-26, 3, 13], [-6, -7, 19], [18, 1, 15]]) { oval(c, w * x + p * r, h * y + q * r, s * r); c.fill() } }
    const board = (x: number, y: number, s: number) => { box(c, x - s / 2, y, s, 13, 4); paint(c, '#c98d55', 4.4); c.fillStyle = '#e6bd8d'; c.fillRect(x - s / 2 + 4, y + 2.4, s - 8, 3) }; board(w * 0.26, h * 0.9, 70); board(w * 0.82, h * 0.62, 50)
    c.save(); c.translate(w * 0.82, h * 0.62 - 22); drawFood(c, f.food, 34); c.restore(); c.save(); c.translate(w * 0.2, h * 0.36); drawFoe(c, f.foe, rig.t, 42, true); c.restore()
    c.save(); c.translate(w * 0.48, h * 0.83 - SOLE * k); c.scale(k, k); const p = hopPose(rig, f, -300, 90, 0); p.mood = 'happy'; drawFigure(c, f, p, rig.t); c.restore()
  },
}
