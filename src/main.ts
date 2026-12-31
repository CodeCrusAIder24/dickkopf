import './style.css'
import { rng } from './core/math.ts'
import { gen, short } from './core/text.ts'
import { decode, encode } from './figure/code.ts'
import { DEFAULTS, newId, type Figure } from './figure/options.ts'
import { randomFigure, randomLook } from './figure/random.ts'
import { music, sync } from './platform/audio.ts'
import { copy, link, shareText } from './platform/share.ts'
import { current, isVolatile, keep, load, persist, save } from './platform/storage.ts'
import { VERSION, apply, canInstall, install, installed, isIOS, onUpdate, register } from './platform/update.ts'
import { foeSays, foeName } from './world/foes.ts'
import { foodName } from './world/food.ts'
import { btn, closeSheet, h, hush, icon, sheet, sign, toast, ui } from './ui/dom.ts'
import { builder } from './ui/builder.ts'
import { setBack } from './ui/nav.ts'
import { play, select } from './ui/play.ts'
import { Room } from './ui/room.ts'
import { setScene, stage, startStage } from './ui/stage.ts'
import { mini } from './ui/thumbs.ts'
import { GAMES } from './games/registry.ts'

let update = false, timer = 0
const store = () => void persist(), clone = (f: Figure): Figure => JSON.parse(JSON.stringify(f))
const greet = (f: Figure) => ['Na endlich.', 'Schon wieder Sport?', `Gibt es ${foodName(f.food)}?`, 'Der Kopf ist nicht groß. Der Rest ist klein.', 'Ich hab nur kurz geblinzelt.', `Ist ${foeName(f.foe)} weg?`, foeSays(f.foe)[0] ? 'Ich hab was gehört.' : 'Hm.', 'Nicht an die Haare.', `${short(f.name)}. Steht auf dem Schild.`]

function home() {
  clearInterval(timer); music(null); setBack(null); const f = current(); if (!f) return welcome()
  const room = new Room(f, () => stage.H - 214 - stage.bottom, () => stage.top + 196); setScene(room); room.wave = 1; let i = Math.floor(Math.random() * 9), n = 0; timer = window.setInterval(() => { n++; room.wave = n % 4 === 3 ? 1 : 0 }, 1700)
  const down = room.down.bind(room); room.down = (x, y) => { down(x, y); const g = greet(f); room.say(g[i++ % g.length]) }
  const snd = btn('', () => { save.settings.sound = !save.settings.sound; sync(); store(); draw() }, { class: 'sq', aria: 'Ton' }), draw = () => { snd.replaceChildren(icon(save.settings.sound ? 'sound' : 'mute')); snd.setAttribute('aria-pressed', String(save.settings.sound)) }; draw()
  ui().replaceChildren(h('div', { class: 'row' }, h('span', { class: 'logo' }, 'Dickkopf'), h('div', { class: 'sp' }), snd, btn('', settings, { icon: 'gear', class: 'sq', aria: 'Einstellungen' })), h('div', { style: 'height:.7rem' }), sign(f.name, undefined, 'mid'), h('div', { class: 'sp' }), h('div', { class: 'stack' }, btn('Spielen', () => { clearInterval(timer); select(f, home) }, { class: 'go' }), h('div', { class: 'two' }, btn('Umbauen', () => build(f), { icon: 'edit' }), btn('Figuren', people, { icon: 'people' }))))
  if (update) offerUpdate()
}
function welcome() {
  setBack(null); let f = parade(); const room = new Room(f, () => stage.H - 210 - stage.bottom, () => stage.top + 226, 1); setScene(room); room.wave = 1; clearInterval(timer); timer = window.setInterval(() => { f = parade(f); room.set(f); room.react(Math.random() < 0.5 ? 'happy' : 'oh', 0.7) }, 1500)
  ui().replaceChildren(h('div', { class: 'row' }, h('div', { class: 'sp' }), btn('', settings, { icon: 'gear', class: 'sq', aria: 'Einstellungen' })), h('div', { style: 'height:.5rem' }), sign('Dickkopf', 'Bau dir eine Figur. Dann hat sie Probleme.'), h('div', { class: 'sp' }), h('div', { class: 'stack' }, btn('Figur bauen', () => build(null), { class: 'go' }), btn('Code einlösen', () => importer())))
}
const parade = (p?: Figure): Figure => ({ ...randomFigure(Math.random), name: 'Dickkopf', place: p?.place ?? 0 })

function build(from: Figure | null, start?: Figure) {
  hush(); clearInterval(timer); music(null); let f = start ?? (from ? clone(from) : { ...randomFigure(rng(Date.now())), ...friendly(), name: '' }), t = 0; const orig = from ? JSON.stringify(from) : ''
  const draft = () => { save.draft = { f, from: from?.id ?? null }; clearTimeout(t); t = window.setTimeout(store, 250) }, done = (g: Figure | null) => { clearTimeout(t); save.draft = null; if (g) { const i = save.figures.findIndex(x => x.id === g.id); if (i >= 0) save.figures[i] = g; else save.figures.push(g); save.current = g.id; void keep() } store() }
  const back = () => {
    if (from && JSON.stringify(f) === orig) { done(null); return home() }
    const c = sheet(from ? 'Umbau behalten?' : 'Figur behalten?', h('p', {}, from ? `${short(from.name)} sieht jetzt anders aus als vorher.` : 'Ohne Speichern ist die Figur weg.'), h('div', { class: 'two' }, btn('Verwerfen', () => { c(); done(null); home() }, { class: 'red' }), btn('Behalten', () => { c(); done({ ...f, name: f.name.trim() || 'Ohne Namen' }); home() }, { class: 'yes' })))
  }
  setBack(back); if (!from) draft()
  builder(f, { fresh: !from, change: g => { f = g; draft() }, done: g => { done(g); if (from) { home(); toast('Umgebaut.') } else { home(); toast(`${short(g.name)} ist fertig. Mehr oder weniger.`) } }, back, menu: () => btn('Code einlösen', () => importer(g => { done(null); build(null, g) })) })
}
/** Startfigur: hübsch gemischt, aber ohne extreme Regler */
const friendly = () => { const l = randomLook(Math.random); return { o: { ...DEFAULTS, ...l.o, beard: 0, glasses: 0, acc: 0 }, q: { head: 5, hand: 5, ears: 5, nose: 5, eyes: 5, feet: 5 } } }

function people() {
  const grid = h('div', { class: 'people' }), acts = h('div', { class: 'row w' })
  const draw = () => {
    const cur = current()
    grid.replaceChildren(...save.figures.map(f => h('button', { type: 'button', class: 'person', 'aria-pressed': String(f.id === cur?.id), onclick: () => { save.current = f.id; store(); home(); draw() } }, mini(f, 110, false), h('span', {}, f.name))), h('button', { type: 'button', class: 'person new', onclick: () => { closeSheet(); build(null) } }, icon('plus'), 'Neue Figur'))
    acts.replaceChildren(...(cur ? [btn('Code', () => codeSheet(cur), { icon: 'share' }), btn('Kopie', () => { const g = { ...clone(cur), id: newId(), name: cur.name }; save.figures.push(g); save.current = g.id; store(); home(); draw() }, { icon: 'copy' }), btn('Löschen', () => remove(cur), { icon: 'trash' })] : []), btn('Code einlösen', () => importer()))
  }
  const remove = (f: Figure) => { const i = save.figures.indexOf(f), b = save.best[f.id]; save.figures.splice(i, 1); delete save.best[f.id]; save.current = save.figures[Math.max(0, i - 1)]?.id ?? null; store(); closeSheet(); home(); toast(`${short(f.name)} ist weg.`, { label: 'Zurückholen', on: () => { save.figures.splice(i, 0, f); if (b) save.best[f.id] = b; save.current = f.id; store(); home() } }, 7000) }
  sheet('Figuren', grid, acts); draw()
}
function codeSheet(f: Figure) {
  const code = encode(f), url = link(code)
  sheet(`${gen(f.name)} Code`, h('p', {}, 'Darin steckt die ganze Figur. Als Sicherung aufheben oder verschicken. Eingelöst wird er unter „Figuren“.'), h('div', { class: 'code' }, code), h('div', { class: 'row w' }, btn('Kopieren', async () => toast((await copy(code)) ? 'Code kopiert.' : 'Bitte von Hand markieren und kopieren.'), { icon: 'copy', class: 'yes' }), btn('Verschicken', async () => { const s = await shareText(`${f.name} zum Nachbauen in Dickkopf: ${url ?? code}`); if (s === 'kopiert') toast('Kopiert. Jetzt in eine Nachricht einfügen.') }, { icon: 'share' })))
}
const WHY = { leer: 'Da steht noch nichts.', 'kein-code': 'Das ist kein Figuren-Code. Er beginnt mit „DK1.“', neuer: 'Der Code stammt aus einer neueren Version. Bitte erst aktualisieren.', beschädigt: 'Im Code fehlt etwas oder ist vertippt. Am besten noch einmal komplett kopieren.' }
function importer(use?: (f: Figure) => void, text = '') {
  const t = h('textarea', { rows: 4, placeholder: 'DK1.…', 'aria-label': 'Figuren-Code', autocapitalize: 'off', spellcheck: 'false' }) as HTMLTextAreaElement, box = h('div', { class: 'found' }), go = btn('Übernehmen', () => take(), { class: 'go' }); t.value = text; let found: Figure | null = null
  const read = () => { const d = decode(t.value); found = d.ok ? d.figure : null; go.disabled = !found; box.replaceChildren(d.ok ? h('div', { class: 'row' }, mini(d.figure, 90), h('div', {}, h('h2', {}, d.figure.name || 'Ohne Namen'), h('p', { class: 'note' }, 'passt.'))) : h('p', { class: 'note' }, WHY[d.why])) }
  const take = () => { if (!found) return; closeSheet(); const f = { ...found, name: found.name.trim() || 'Ohne Namen' }; if (use) return use(f); save.figures.push(f); save.current = f.id; store(); void keep(); home(); toast(`${short(f.name)} ist eingezogen.`) }
  t.addEventListener('input', read); sheet('Code einlösen', t, box, go); read(); if (!text) t.focus()
}
function settings() {
  const sw = (l: string, k: 'sound' | 'haptics') => { const b = h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-label': l, 'aria-checked': String(save.settings[k]), onclick: () => { save.settings[k] = !save.settings[k]; b.setAttribute('aria-checked', String(save.settings[k])); sync(); store() } }); return h('div', { class: 'set' }, h('b', {}, l), b) }
  const inst = installed() ? null : canInstall() ? btn('Als App installieren', async () => { closeSheet(); await install() }, { class: 'yes' }) : h('p', {}, h('b', {}, 'Als App aufs Handy: '), isIOS() ? 'In Safari auf „Teilen“ tippen, dann auf „Zum Home-Bildschirm“.' : 'Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.')
  sheet('Einstellungen', sw('Ton', 'sound'), sw('Vibration', 'haptics'), update ? btn('Neue Version laden', apply, { class: 'yes' }) : null, inst, isVolatile() ? h('p', { class: 'warn' }, 'Hier darf nichts gespeichert werden. Figuren überleben das Schließen nur als Code.') : h('p', { class: 'note' }, 'Figuren und Bestwerte liegen nur auf diesem Gerät. Wer den Browser-Speicher löscht, löscht auch sie. Der Code ist die Sicherung.'), h('p', { class: 'note' }, `Version ${VERSION}`))
}
const offerUpdate = () => toast('Neue Version bereit. Figuren bleiben erhalten.', { label: 'Laden', on: apply }, 9000)

function fromLink() { const m = /[#&]f=([^&]+)/.exec(location.hash); if (!m) return false; try { history.replaceState(null, '', location.pathname + location.search) } catch { /* */ } let s = m[1]; try { s = decodeURIComponent(s) } catch { /* */ } importer(undefined, s); return true }
async function boot() {
  await load(); await Promise.race([Promise.all(["800 40px 'Sofia Sans Extra Condensed'", "500 16px 'Sofia Sans'", "700 16px 'Sofia Sans'"].map(x => document.fonts.load(x, 'AÄß'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {})
  startStage(); const d = save.draft
  if (d?.f) { const from = save.figures.find(f => f.id === d.from) ?? null; build(from, d.f); toast('Weiter, wo du aufgehört hast.') } else home()
  const b = document.getElementById('boot')!; b.style.cssText = 'transition:opacity .25s;opacity:0;pointer-events:none'; setTimeout(() => b.remove(), 260)
  fromLink(); addEventListener('hashchange', fromLink); register(); onUpdate(() => { update = true; if (document.querySelector('.logo')) offerUpdate() })
  if (import.meta.env.DEV) (window as any).__dk = { save, home, play: (id: string) => play(current()!, GAMES.find(g => g.id === id)!, home) }
}
void boot()
