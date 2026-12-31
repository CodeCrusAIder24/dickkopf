import { rng } from '../core/math.ts'
import { canvas } from '../core/paint.ts'
import { NAME_MAX, TEXT_MAX, clean, gen } from '../core/text.ts'
import { CLOTHCOLS, EYECOLS, HAIRCOLS, OPT, SKINS, SLIDERS, SLIDER_KEYS, count, type Figure, type OptKey, type Wish } from '../figure/options.ts'
import type { Mood } from '../figure/face.ts'
import { randomLook, randomName } from '../figure/random.ts'
import { sfx } from '../platform/audio.ts'
import { buzz } from '../platform/haptics.ts'
import { FOODS, drawFood, foodIndex } from '../world/food.ts'
import { FOES, drawFoe, foeIndex } from '../world/foes.ts'
import { PLACES, place, placeIndex } from '../world/places.ts'
import { btn, h, icon, ui } from './dom.ts'
import { Room } from './room.ts'
import { setScene, stage } from './stage.ts'
import { thumb } from './thumbs.ts'

const COLORS: Partial<Record<OptKey, string[]>> = { skin: SKINS, haircol: HAIRCOLS, eyecol: EYECOLS, clothcol: CLOTHCOLS }
const COLNAMES: Partial<Record<OptKey, string[]>> = {
  skin: ['sehr hell', 'hell', 'hell warm', 'mittel hell', 'mittel', 'mittel dunkel', 'dunkel', 'dunkelbraun', 'sehr dunkel', 'hell golden', 'golden'],
  haircol: ['schwarz', 'dunkelbraun', 'braun', 'hellbraun', 'dunkelblond', 'blond', 'hellblond', 'rot', 'orange', 'grau', 'weiß', 'pink', 'lila', 'blau', 'grün'],
  eyecol: ['braun', 'bernstein', 'blaugrau', 'blau', 'grün', 'grau', 'dunkel'], clothcol: ['petrol', 'rot', 'blau', 'gelb', 'grün', 'lila', 'rosa', 'schwarz', 'creme', 'orange', 'braun', 'hellblau'],
}
const REACT: Partial<Record<OptKey, Mood>> = { eyes: 'oh', brows: 'grump', mouth: 'rest', nose: 'oh', beard: 'smug', glasses: 'smug' }
const TABS: [string, string, OptKey[]][] = [['name', 'Name', []], ['face', 'Gesicht', ['skin', 'face', 'eyes', 'eyecol', 'brows', 'nose', 'mouth', 'freckles']], ['hair', 'Haare', ['hair', 'haircol', 'beard']], ['shirt', 'Outfit', ['cloth', 'clothcol', 'glasses', 'acc']], ['fun', 'Quatsch', []], ['world', 'Welt', []]]

/** Kleines Bild eines Ortes, einmal gezeichnet */
const placePics = new Map<string, HTMLCanvasElement>()
function placePic(w: Wish) {
  const key = String(typeof w) + w; let e = placePics.get(key)
  if (!e) { const [cv, c] = canvas(120, 120), p = place(w), g = 380; placePics.set(key, (e = cv)); c.scale(120 / 420, 120 / 420); const gr = c.createLinearGradient(0, 0, 0, g); p.sky.forEach((s, i) => gr.addColorStop(i / (p.sky.length - 1), s)); c.fillStyle = gr; c.fillRect(0, 0, 420, 420); c.save(); c.beginPath(); c.rect(0, 0, 420, 420); c.clip(); p.above?.(c, 420, 420, rng(4)); c.save(); c.translate([-330, -40, -290, -30, -80, -80, -200, -260][placeIndex(w)] ?? -10, 0); p.far(c, g, rng(2)); p.mid(c, g, rng(3), 'Du'); c.restore(); c.translate(0, g); p.ground(c, 420, 60, rng(5)); c.restore() }
  return e
}
const swap = (cv: HTMLCanvasElement, d: (c: CanvasRenderingContext2D) => void) => { const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.lineJoin = c.lineCap = 'round'; c.save(); d(c); c.restore() }

export function builder(fig: Figure, o: { fresh: boolean; change(f: Figure): void; done(f: Figure): void; back(): void; menu(): HTMLElement; tab?: number }) {
  let f = fig, tab = o.tab ?? 0; const undo: string[] = []
  const split = () => stage.H * 0.48, room = new Room(f, () => split() - 34, () => stage.top + 62); room.wave = 0; setScene(room)
  const root = ui(); root.replaceChildren()
  const undoB = btn('', () => { const u = undo.pop(); if (u) { const l = JSON.parse(u); f = { ...f, o: l.o, q: l.q }; room.set(f); room.react('oh'); changed(); show(tab) } undoB.disabled = !undo.length }, { icon: 'back', class: 'sq', aria: 'Rückgängig' }); undoB.querySelector('path')!.setAttribute('d', 'M4 9h10a5 5 0 010 10H9M8 5L4 9l4 4'); undoB.disabled = true
  const remember = () => { const s = JSON.stringify({ o: f.o, q: f.q }); if (undo[undo.length - 1] !== s) undo.push(s); if (undo.length > 40) undo.shift(); undoB.disabled = false }
  const dice = btn('', () => { remember(); f = { ...f, ...randomLook(Math.random) }; room.set(f); room.react(Math.random() < 0.5 ? 'oh' : 'happy'); sfx('dice'); changed(); show(tab) }, { icon: 'dice', class: 'sq', aria: 'Zufallsfigur würfeln' })
  const next = btn('', () => { if (tab < TABS.length - 1) { show(tab + 1); body.scrollTop = 0 } else finish() }, { class: 'go' }), nextL = h('span', {}, 'Weiter'); next.append(nextL); next.style.cssText = 'min-height:3rem;font-size:1.13rem;padding:.4rem 1.1rem'
  const body = h('div', { class: 'body', role: 'tabpanel' })
  const tabs = TABS.map(([ic, l], i) => h('button', { type: 'button', class: 'tab', role: 'tab', onclick: () => { sfx('tap'); show(i); body.scrollTop = 0 } }, icon(ic), h('span', {}, l)))
  root.append(h('div', { class: 'row' }, btn('', () => o.back(), { icon: 'back', class: 'sq', aria: 'Zurück' }), h('div', { class: 'sp' }), undoB, dice, next), h('div', { class: 'sp' }), h('div', { class: 'panel' }, h('div', { class: 'tabs', role: 'tablist' }, ...tabs), body))
  /* Kacheln nur zeichnen, wenn sichtbar, und nie länger als ein paar Millisekunden am Stück */
  let tiles: { cv: HTMLCanvasElement; key: OptKey; i: number; vis: boolean; dirty: boolean }[] = [], job = 0
  const io = new IntersectionObserver(es => { for (const e of es) { const t = tiles.find(t => t.cv === e.target); if (t) t.vis = e.isIntersecting } work() }, { root: body, rootMargin: '80px' })
  const work = () => { if (!job) job = requestAnimationFrame(() => { job = 0; const t0 = performance.now(); for (const t of tiles) if (t.vis && t.dirty) { thumb(t.cv, f, t.key, t.i); t.dirty = false; if (performance.now() - t0 > 7) return work() } }) }
  const changed = () => { tiles.forEach(t => (t.dirty = true)); work(); o.change(f) }
  const set = (k: OptKey, i: number) => { if (f.o[k] === i) return; remember(); f = { ...f, o: { ...f.o, [k]: i } }; room.set(f); room.react(REACT[k] ?? 'happy', 0.7); sfx('pop'); buzz('tick'); changed() }
  const radios = (items: HTMLElement[], cur: () => number) => { const mark = () => items.forEach((e, i) => { e.setAttribute('aria-checked', String(i === cur())); e.tabIndex = i === Math.max(0, cur()) ? 0 : -1 }); items.forEach((e, i) => e.addEventListener('keydown', ev => { const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0; if (d) { ev.preventDefault(); const n = items[(i + d + items.length) % items.length]; n.click(); n.focus() } })); mark(); return mark }
  function options(k: OptKey) {
    const cols = COLORS[k], names = cols ? COLNAMES[k]! : (OPT[k] as { names: readonly string[] }).names, val = h('span', {}, names[f.o[k]]); let mark = () => {}
    const items = Array.from({ length: count(k) }, (_, i) => {
      const on = () => { set(k, i); val.textContent = names[i]; mark() }
      if (cols) return h('button', { type: 'button', class: 'dot', role: 'radio', 'aria-label': names[i], style: `background:${cols[i]}`, onclick: on })
      const cv = h('canvas', { width: 150, height: 150 }); tiles.push({ cv, key: k, i, vis: false, dirty: true }); io.observe(cv); return h('button', { type: 'button', class: 'tile', role: 'radio', 'aria-label': names[i], onclick: on }, cv)
    })
    mark = radios(items, () => f.o[k]); const title = document.createTextNode(''), lab = k === 'haircol' ? () => { title.data = f.o.hair === 19 ? 'Tuchfarbe' : OPT[k].label } : null; title.data = k === 'clothcol' ? 'Farbe der Kleidung' : OPT[k].label; if (k === 'haircol') { lab!(); hairLab = lab! }
    if (k === 'hair') items.forEach(e => e.addEventListener('click', () => hairLab()))
    return h('div', { class: 'sec', role: 'radiogroup', 'aria-label': OPT[k].label }, h('h3', {}, title, val), h('div', { class: cols ? 'dots' : 'tiles' }, ...items))
  }
  let hairLab = () => {}
  function wish(q: string, hint: string, key: 'food' | 'place' | 'foe', names: string[], draw: (cv: HTMLCanvasElement, w: Wish) => void, find: (w: Wish) => number) {
    const pre = h('canvas', { width: 120, height: 120, style: 'width:3.4rem;height:3.4rem;flex:none;border-radius:.6rem' }), note = h('p', { class: 'note', style: 'min-height:2.6em;margin:.35rem .1rem 0' }), id = 'w-' + key
    const inp = h('input', { type: 'text', id, placeholder: hint, maxLength: 60, autocomplete: 'off', enterkeyhint: 'done', value: typeof f[key] === 'string' ? (f[key] as string) : '' })
    const info = () => { const w = f[key]; swap(pre, c => { const [t] = canvas(120, 120); draw(t, w); c.drawImage(t, 0, 0) }); note.textContent = typeof w !== 'string' ? '' : find(w) >= 0 ? 'Dafür gibt es schon eine Zeichnung.' : key === 'food' ? 'Kommt in die Dose, ordentlich beschriftet.' : key === 'place' ? 'Bekommt ein eigenes Ortsschild.' : 'Kommt als schlecht gelauntes Paket.' }
    const put = (w: Wish) => { f = { ...f, [key]: w }; room.set(f); room.react(key === 'food' ? 'chew' : key === 'foe' ? 'grump' : 'happy', 1); info(); mark(); o.change(f) }
    const items = names.map((n, i) => { const cv = h('canvas', { width: 120, height: 120 }); draw(cv, i); return h('button', { type: 'button', class: 'tile w', role: 'radio', onclick: () => { sfx('pop'); inp.value = ''; put(i) } }, cv, h('span', {}, n)) }), mark = radios(items, () => (typeof f[key] === 'number' ? (f[key] as number) : -1))
    inp.addEventListener('input', () => { const c = clean(inp.value, TEXT_MAX); if (c !== inp.value) inp.value = c; put(c.trim() ? c.trim() : 0) }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur() }); info()
    return h('div', { class: 'sec' }, h('h3', {}, q), h('div', { class: 'tiles', role: 'radiogroup', 'aria-label': q }, ...items), h('label', { class: 'lbl', for: id, style: 'margin-top:.7rem' }, 'Oder etwas Eigenes:'), h('div', { class: 'row' }, inp, pre), note)
  }
  const icn = (cv: HTMLCanvasElement, d: (c: CanvasRenderingContext2D) => void) => swap(cv, c => { c.translate(60, 60); d(c) })
  function nameTab() {
    const inp = h('input', { type: 'text', id: 'name', placeholder: 'Name', maxLength: 48, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: 'done', value: f.name }), ex = h('p', { class: 'note', style: 'min-height:2.8em' })
    const upd = () => { ex.textContent = f.name.trim() ? `Demnächst: „${gen(f.name.trim())} Aufstieg“, auf Schildern und in fremden Fenstern.` : 'Steht später auf Schildern, im Titel und in Beschwerden.' }
    const put = (s: string) => { f = { ...f, name: s }; room.set(f); upd(); o.change(f) }; inp.addEventListener('input', () => { const c = clean(inp.value, NAME_MAX); if (c !== inp.value) inp.value = c; put(c) }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { inp.blur(); show(1) } }); upd()
    return h('div', { class: 'sheetbody', style: 'padding:.2rem 0;overflow:visible' }, h('label', { class: 'lbl', for: 'name', style: 'margin:0;font-size:1.2rem' }, 'Wie heißt die Figur?'), inp, ex, h('div', { class: 'row w' }, btn('Überrasch mich', () => { const n = randomName(Math.random); inp.value = n; put(n); room.say(`${n}. Kann man machen.`) }, { icon: 'dice' }), o.menu()))
  }
  function fun() {
    return h('div', {}, ...SLIDER_KEYS.map(k => { const [l, a, b] = SLIDERS[k], r = h('input', { type: 'range', min: 0, max: 10, step: 1, value: String(f.q[k]), 'aria-label': l, id: 'q-' + k }); let first = true; r.addEventListener('pointerdown', () => (first = true)); r.addEventListener('input', () => { if (first) { remember(); first = false } f = { ...f, q: { ...f.q, [k]: +r.value } }; room.set(f); room.rig.kick(90, -120); if (k === 'hand') room.wave = 1; buzz('tick'); changed() }); return h('div', { class: 'sec' }, h('h3', {}, l), r, h('div', { class: 'ends' }, h('span', {}, a), h('span', {}, b))) }), h('div', { class: 'row' }, btn('Alles normal', () => { remember(); f = { ...f, q: { head: 5, hand: 5, ears: 5, nose: 5, eyes: 5, feet: 5 } }; room.set(f); room.react('smug'); changed(); show(4) })))
  }
  function show(i: number) {
    const keep = i === tab ? body.scrollTop : 0; tab = i; io.disconnect(); tiles = []; tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1 }); room.wave = i === 4 ? 1 : 0; room.items = i === 5; nextL.textContent = i === TABS.length - 1 ? 'Fertig' : 'Weiter'
    body.replaceChildren(...(i === 0 ? [nameTab()] : i === 4 ? [fun()] : i === 5 ? [
      wish('Lieblingsessen', 'z. B. Kartoffelsalat', 'food', FOODS.map(x => x.name), (cv, w) => icn(cv, c => drawFood(c, w, 104)), foodIndex),
      wish('Lieblingsort', 'z. B. Bad Oeynhausen', 'place', PLACES.map(x => x.name), (cv, w) => swap(cv, c => { c.beginPath(); c.roundRect(4, 4, 112, 112, 18); c.clip(); c.drawImage(placePic(w), 0, 0) }), placeIndex),
      wish('Was nervt dich?', 'z. B. Elternabende', 'foe', FOES.map(x => x.name), (cv, w) => icn(cv, c => drawFoe(c, w, 0.4, 98)), foeIndex)] : TABS[i][2].map(options))); body.scrollTop = keep
  }
  function finish() { if (!f.name.trim()) { show(0); room.say('Ohne Namen wird’s unpersönlich.'); (document.getElementById('name') as HTMLInputElement)?.focus(); return } f = { ...f, name: f.name.trim() }; o.done(f) }
  show(tab)
}
