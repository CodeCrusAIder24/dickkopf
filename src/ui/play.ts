/** Spielauswahl, Einleitung, Spiel, Pause und Ende. Weiß nichts über die einzelnen Spiele. */
import { damp } from '../core/math.ts'
import { INK, canvas, type Ctx } from '../core/paint.ts'
import { DISPLAY, gen, nb, short, textIn } from '../core/text.ts'
import { encode } from '../figure/code.ts'
import type { Figure } from '../figure/options.ts'
import { Rig, SOLE, drawFigure, topOf } from '../figure/figure.ts'
import { type Game, type GameDef, World, shadow, star } from '../games/kit.ts'
import { GAMES } from '../games/registry.ts'
import { hold, music, sfx } from '../platform/audio.ts'
import { buzz } from '../platform/haptics.ts'
import { isActive, onActive } from '../platform/lifecycle.ts'
import { copy, link, shareImage } from '../platform/share.ts'
import { persist, save } from '../platform/storage.ts'
import { drawFood } from '../world/food.ts'
import { drawLayers, layers, place } from '../world/places.ts'
import { btn, closeSheet, h, hush, sheet, sign, toast, ui } from './dom.ts'
import { Room } from './room.ts'
import { type Scene, setScene, stage } from './stage.ts'
import { setBack } from './nav.ts'

const NS = 'http://www.w3.org/2000/svg'
const svg = (d: string, cls = '') => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.innerHTML = `<path d="${d}"/>`; return s }
export const stars = (n: number) => { const e = h('div', { class: 'stars', role: 'img', 'aria-label': `${n} von 3 Sternen` }); for (let i = 0; i < 3; i++) e.append(svg('M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z', i < n ? 'on' : '')); return e }
const heart = () => svg('M12 20.5C5 15 3 12 3 8.5 3 5.5 5.2 4 7.4 4 9.5 4 11 5.2 12 7c1-1.8 2.5-3 4.6-3C18.8 4 21 5.5 21 8.5 21 12 19 15 12 20.5z')
const best = (f: Figure, g: string) => save.best[f.id]?.[g]

export function select(f: Figure, home: () => void) {
  hush(); music(null); setBack(home); const root = ui(), room = new Room(f, () => stage.H * 0.9, () => stage.H * 0.5); room.wave = 0; setScene({ draw(c, dt) { room.draw(c, dt); c.fillStyle = 'rgba(42,20,28,.5)'; c.fillRect(0, 0, 390, stage.H) }, resize: () => room.resize() })
  root.replaceChildren(h('div', { class: 'row' }, btn('', home, { icon: 'back', class: 'sq', aria: 'Zurück' }), h('h1', { class: 'over' }, `Was soll ${short(f.name)} tun?`)),
    h('div', { class: 'cards' }, ...GAMES.map(g => {
      const W = 170, H = 190, [cv, c] = canvas(W * 2, H * 2), b = best(f, g.id), p = place(f.place); c.scale(2, 2); const gr = c.createLinearGradient(0, 0, 0, H); p.sky.forEach((s, i) => gr.addColorStop(i / (p.sky.length - 1), s)); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; const rig = new Rig(f); rig.t = 1; g.poster(c, W, H, f, rig)
      return h('button', { type: 'button', class: 'card', onclick: () => { sfx('tap'); buzz('tick'); play(f, g, home) } }, cv, h('div', {}, h('h2', { class: g.title(f.name).length > 24 ? 'long' : '' }, nb(g.title(f.name))), h('p', {}, g.name), b?.plays ? stars(b.stars) : h('p', { class: 'note' }, 'Noch nicht gespielt')))
    })))
}

class Play implements Scene {
  state: 'intro' | 'count' | 'play' | 'pause' | 'end' = 'intro'; game: Game; w: World; after = 0; left = 0; private last = 0
  auto = false; panel = 0; private lift = 0
  constructor(public f: Figure, public def: GameDef, public ended: () => void, public hud: (g: Game) => void, public count: (n: number) => void) { this.w = this.world(); this.game = def.make(this.w) }
  private world() { const w = new World(this.f, stage.H, stage.top, stage.bottom); w.best = best(this.f, this.def.id)?.score ?? 0; return w }
  private s() { return stage.H / this.w.H }
  private at(x: number, y: number): [number, number] { const s = this.s(); return [(x - 195) / s + 195, y / s] }
  resize() { if (this.state === 'intro' && Math.abs(stage.H - this.w.H) > 1) { this.w = this.world(); this.game = this.def.make(this.w) } }
  down(x: number, y: number) { if (this.state === 'play') this.game.down?.(...this.at(x, y)) }
  move(x: number, y: number) { if (this.state === 'play') this.game.move?.(...this.at(x, y)) }
  up(x: number, y: number) { if (this.state === 'play') this.game.up?.(...this.at(x, y)) }
  key(k: string, d: boolean) { if (this.state === 'play' || !d) this.game.key?.(k, d) }
  draw(c: Ctx, dt: number) {
    const g = this.game
    if (this.state === 'intro') this.w.rig.update(dt, 0, 0)
    if (this.state === 'count') { this.left -= dt; const n = Math.ceil(this.left / 0.6); if (n !== this.last) { this.last = n; this.count(n); if (n > 0) sfx('count'); else { sfx('go'); this.state = 'play' } } }
    if (this.state === 'play' || this.state === 'end') {
      if (this.auto && !g.result) g.auto?.()
      g.update(dt); if (this.state === 'play') this.hud(g)
      if (g.result && this.state === 'play' && (this.after += dt) > (g.result.won ? 1.7 : 1.3)) { this.state = 'end'; this.ended() }
    }
    const want = (this.state === 'intro' || this.state === 'end') && g.floor ? Math.max(0, this.panel - (this.w.H - g.floor) + 30) : 0; this.lift = this.state === 'intro' ? want : damp(this.lift, want, 7, dt); const up = this.lift > 0.5; if (up) { c.save(); c.translate(0, -this.lift) }
    const s = this.s(); if (Math.abs(s - 1) < 0.002) g.draw(c); else { c.fillStyle = INK; c.fillRect(0, 0, 390, stage.H); c.save(); c.translate(195 * (1 - s), 0); c.scale(s, s); c.beginPath(); c.rect(0, 0, 390, this.w.H); c.clip(); g.draw(c); c.restore() }
    if (up) c.restore()
  }
  start() { this.last = -1; this.left = 1.8; this.state = 'count' }
}
let live: Play | null = null
const KEYS = /^(Arrow(Up|Down|Left|Right)| |[adwsADWS])$/
for (const t of ['keydown', 'keyup'] as const) addEventListener(t, e => {
  if (!live || document.querySelector('.veil')) return; const d = t === 'keydown'
  if (d && (e.key === 'Escape' || e.key === 'p') && !e.repeat) { pauseNow?.(); return }
  if (KEYS.test(e.key) && live.state === 'play') { e.preventDefault(); if (!e.repeat) live.key(e.key.length === 1 ? e.key.toLowerCase() : e.key, d) }
})
let pauseNow: (() => void) | null = null
onActive(a => { if (!a && live && (live.state === 'play' || live.state === 'count')) pauseNow?.() })

export function play(f: Figure, def: GameDef, home: () => void, again = false) {
  const root = ui(), who = short(f.name); closeSheet(); hold(false); music(null)
  const leave = (to: () => void) => { live = null; pauseNow = null; hold(false); music(null); to() }, choose = () => leave(() => select(f, home))
  const plates: HTMLElement[] = [], hearts = h('div', { class: 'plate hearts', role: 'img' }), bar = h('i'), barW = h('div', { class: 'bar', 'aria-hidden': 'true' }, bar), row = h('div', { class: 'hud' }), cnt = h('div', { class: 'count', 'aria-live': 'assertive' }); let lastH = -1
  const p = new Play(f, def, () => end(), g => {
    const s = g.hud(); s.items.forEach((t, i) => { let e = plates[i]; if (!e) { const tx = h('span'); e = plates[i] = h('div', { class: 'plate' }); if (s.food === i) { const [ic, c] = canvas(68, 68); c.translate(34, 34); c.lineJoin = c.lineCap = 'round'; drawFood(c, f.food, 58); e.append(ic) } e.append(tx); row.insertBefore(e, sp) } const tx = e.lastChild as HTMLElement; if (tx.textContent !== t) tx.textContent = t })
    if (s.hearts !== undefined && s.hearts !== lastH) { lastH = s.hearts; if (!hearts.parentNode) { hearts.append(heart(), heart(), heart()); row.insertBefore(hearts, sp) } [...hearts.children].forEach((x, i) => x.classList.toggle('off', i >= s.hearts!)); hearts.setAttribute('aria-label', `${s.hearts} von 3 Herzen`) }
    if (s.progress !== undefined) { if (!barW.parentNode) row.after(barW); bar.style.transform = `scaleX(${s.progress.toFixed(3)})` }
  }, n => { if (n > 0) { cnt.textContent = String(n); if (!cnt.parentNode) root.append(cnt) } else cnt.remove() })
  live = p; (window as any).__play = p; setScene(p)
  const sp = h('div', { class: 'sp' }), pauseB = btn('', () => pause(), { icon: 'pause', class: 'sq', aria: 'Pause' }); row.append(sp, pauseB)
  const keys = p.game.buttons ? h('div', { class: 'keys' }, ...p.game.buttons.map(b => { const e = h('button', { type: 'button', class: 'btn' }, b.label), set = (d: boolean) => { e.classList.toggle('on', d); p.key(b.key, d) }; e.addEventListener('pointerdown', ev => { ev.preventDefault(); try { e.setPointerCapture(ev.pointerId) } catch { /* */ } set(true) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, () => set(false)); e.addEventListener('contextmenu', ev => ev.preventDefault()); return e })) : null
  function begin() { p.hud(p.game); root.replaceChildren(row, h('div', { class: 'sp' }), ...(keys ? [keys] : [])); if (barW.dataset.on === undefined) { barW.dataset.on = ''; } if (p.game.hud().progress !== undefined) row.after(barW); p.start(); music(def.id); setBack(() => pause()); if (!isActive()) pause() }
  /** Tafel am unteren Rand */
  const foot = (...k: HTMLElement[]) => { const e = h('div', { class: 'foot' }, ...k); requestAnimationFrame(() => { p.panel = e.offsetHeight / stage.k }); return e }
  function intro() {
    p.state = 'intro'; setBack(choose)
    root.replaceChildren(h('div', { class: 'row' }, btn('', choose, { icon: 'back', class: 'sq', aria: 'Zurück' })), h('div', { style: 'height:.7rem' }), sign(def.title(f.name), def.intro(f)), h('div', { class: 'sp' }), foot(h('p', { class: 'how' }, def.how), btn('Los', begin, { class: 'go' })))
  }
  function pause() {
    if (p.state !== 'play' && p.state !== 'count') return; if (p.game.result) return
    p.state = 'pause'; cnt.remove(); hold(true); if (keys) [...keys.children].forEach(e => e.classList.remove('on')); for (const b of p.game.buttons ?? []) p.game.key?.(b.key, false)
    const go = () => { hold(false); v.remove(); root.inert = false; p.start(); setBack(() => pause()) }
    const snd = btn('', () => { save.settings.sound = !save.settings.sound; void persist(); lab() }, {}), lab = () => { snd.lastChild?.remove(); snd.append(h('span', {}, save.settings.sound ? 'Ton aus' : 'Ton an')) }; lab()
    const v = h('div', { class: 'veil mid', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pause' }, h('div', { class: 'stack' }, sign('Pause', `${who} wartet. Mehr oder weniger geduldig.`, 'mid'), btn('Weiter', go, { class: 'go' }), btn('Neu starten', () => { v.remove(); root.inert = false; leave(() => play(f, def, home, true)) }), snd, btn('Beenden', () => { v.remove(); root.inert = false; choose() })))
    document.getElementById('box')!.append(v); root.inert = true; setBack(() => { v.remove(); root.inert = false; choose() }); (v.querySelector('.go') as HTMLElement).focus({ preventScroll: true })
  }
  pauseNow = pause
  function end() {
    const r = p.game.result!, b = (save.best[f.id] ??= {})[def.id] ?? { stars: 0, score: 0, plays: 0 }, rec = b.plays > 0 && r.score > b.score; save.best[f.id][def.id] = { stars: Math.max(b.stars, r.stars), score: Math.max(b.score, r.score), plays: b.plays + 1 }; void persist(); music(null); pauseNow = null; setBack(choose)
    const s = sign(r.title, undefined, 'mid pop'); s.append(stars(r.stars), h('p', {}, r.line), h('div', { class: 'stats' }, ...r.stats.map(([k, v]) => h('div', {}, h('b', {}, v), h('span', {}, k))))); if (rec) s.append(h('p', { class: 'rec' }, 'Persönliche Bestleistung'))
    root.replaceChildren(s, h('div', { class: 'sp' }), foot(btn(r.won ? 'Nochmal' : 'Revanche', () => leave(() => play(f, def, home, true)), { class: 'go' }), h('div', { class: 'two' }, btn('Anderes Spiel', choose), btn('Teilen', () => void share(f, def, r), { icon: 'share' }))))
  }
  if (again) begin(); else intro()
}

/** Ergebnis als Bild, 1080 × 1350 */
export async function card(f: Figure, title: string, n: number, line: string, stat: string): Promise<Blob> {
  const [cv, c] = canvas(1080, 1350); c.scale(1080 / 390, 1080 / 390); c.lineJoin = c.lineCap = 'round'; const H = 487.5, g = 420, p = place(f.place); drawLayers(c, layers(p, H, g, f.name, 2.77), 0, 0.2, p)
  c.beginPath(); c.roundRect(14, 14, 362, n >= 0 ? 132 : 104, 14); c.fillStyle = '#174a8c'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff9ee'; c.beginPath(); c.roundRect(19, 19, 352, n >= 0 ? 122 : 94, 10); c.stroke()
  textIn(c, title, 195, 50, 330, 50, 48, '#fff9ee', DISPLAY, 800, 2); textIn(c, line, 195, 96, 330, 30, 17, '#fff9ee', "'Sofia Sans',sans-serif", 500, 2); if (n >= 0) for (let i = 0; i < 3; i++) star(c, 163 + i * 32, 122, 13, i < n)
  const k = Math.min(1, 268 / (topOf(f) + SOLE)), y = g + 22, rig = new Rig(f), q = rig.idle(1); q.mood = n === 0 ? 'grump' : 'happy'; q.blink = 0; q.lx = q.ly = 0; shadow(c, 195, y, 72 * k); c.save(); c.translate(195, y - SOLE * k); c.scale(k, k); drawFigure(c, f, q, 1); c.restore()
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `800 24px ${DISPLAY}`; c.lineWidth = 6; c.strokeStyle = INK; c.fillStyle = '#fff9ee'; c.strokeText('Dickkopf', 16, H - 14); c.fillText('Dickkopf', 16, H - 14); c.textAlign = 'right'; c.strokeText(stat, 374, H - 14); c.fillText(stat, 374, H - 14)
  return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('Bild'))), 'image/png'))
}
async function share(f: Figure, def: GameDef, r: { title: string; stars: number; line: string; stats: [string, string][] }) {
  let blob: Blob; try { blob = await card(f, r.title, r.stars, r.line, `${r.stats[0][0]}: ${r.stats[0][1]}`) } catch { toast('Das Bild hat nicht geklappt.'); return }
  const url = URL.createObjectURL(blob), code = encode(f), text = `${r.title}. ${def.name} mit ${gen(f.name)} Dickkopf: ${link(code) ?? code}`
  const can = !!navigator.canShare?.({ files: [new File([blob], 'x.png', { type: 'image/png' })] })
  sheet('Teilen', h('img', { src: url, class: 'shot', alt: `${r.title}, ${r.stars} von 3 Sternen` }), can ? null : h('p', { class: 'note' }, 'Zum Sichern das Bild lange drücken oder rechts anklicken.'), h('div', { class: 'row w' },
    can ? btn('Bild teilen', async () => { const s = await shareImage(blob, 'dickkopf.png', text); if (s === 'kopiert') toast('Text kopiert.') }, { icon: 'share', class: 'go' }) : null, btn('Text mit Figuren-Code kopieren', async () => toast((await copy(text)) ? 'Kopiert.' : 'Kopieren ist hier gesperrt.'), { icon: 'copy' })))
}
