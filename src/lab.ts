import './style.css'
import { canvas } from './core/paint.ts'
import { rng } from './core/math.ts'
import { randomFigure, randomLook } from './figure/random.ts'
import { Rig, drawFigure, portrait, topOf } from './figure/figure.ts'
import { DEFAULTS, OPT, OPT_KEYS, count, type OptKey } from './figure/options.ts'
document.body.style.cssText = 'position:static;display:block;overflow:auto'; document.documentElement.style.overflow = 'auto'
;(window as any).lab = 1
const q = new URLSearchParams(location.search), n = +(q.get('n') ?? 32), cols = +(q.get('cols') ?? 8), cell = +(q.get('cell') ?? 240), seed = +(q.get('seed') ?? 1)
await Promise.all(['800 20px "Sofia Sans Extra Condensed"', '500 20px "Sofia Sans"', '700 20px "Sofia Sans"'].map(f => document.fonts.load(f)))
if (q.has('items')) {
  const { FOODS, drawFood } = await import('./world/food.ts'), { FOES, drawFoe } = await import('./world/foes.ts')
  const [e, c] = canvas(1560, 520); document.body.append(e); c.scale(2, 2)
  const fo = [...FOODS.map((_, i) => i), 'Kartoffelsalat'], fe = [...FOES.map((_, i) => i), 'Elternabend', 'Leute, die im Bus laut telefonieren', 'Ex']
  fo.forEach((f, i) => { c.save(); c.translate(30 + i * 59, 60); drawFood(c, f as any, 54); c.restore() })
  ;['Omas Königsberger Klopse', 'Tofu', 'Pizza Funghi'].forEach((f, i) => { c.save(); c.translate(40 + i * 90, 215); drawFood(c, f, 80); c.restore() })
  fe.forEach((f, i) => { c.save(); c.translate(32 + i * 59, 140); drawFoe(c, f as any, 1, 54); c.restore() })
  ;[0, 1, 9, 'Montagsmeeting mit Kamera'].forEach((f, i) => { c.save(); c.translate(340 + i * 100, 215); drawFoe(c, f as any, 1, 70, true); c.restore() })
  document.title = 'ok'; throw 0
}
if (q.has('places')) {
  const { PLACES, place, layers, drawLayers } = await import('./world/places.ts')
  const [e, c] = canvas(5 * 392, 2 * 700); document.body.append(e)
  ;[...PLACES.map((_, i) => i), 'Bad Oeynhausen', 'Bei Tante Ingrid in der Küche hinten'].forEach((w, i) => { const p = place(w), L = layers(p, 780, 650, i % 3 ? 'Mia' : 'Maximiliane-Sophie', 1); c.save(); c.translate((i % 5) * 392, Math.floor(i / 5) * 700); c.beginPath(); c.rect(0, 0, 390, 698); c.clip(); c.scale(+(q.get('z') ?? 1), 1); c.translate(0, -80); drawLayers(c, L, +(q.get('x') ?? 0), 0.24, p); c.restore() })
  document.title = 'ok'; throw 0
}
if (q.has('mx')) {
  // Tabelle: jede Option der einen Liste mit jeder der anderen, z. B. ?mx=glasses,nose
  const [a, b] = q.get('mx')!.split(',') as OptKey[], na = count(a), nb = count(b), S = +(q.get('cell') ?? 110), cv = document.createElement('canvas'); cv.width = nb * S; cv.height = na * S; document.body.append(cv); const c = cv.getContext('2d')!; c.fillStyle = '#d9b98f'; c.fillRect(0, 0, cv.width, cv.height); c.lineJoin = c.lineCap = 'round'
  const sl = q.get('q')?.split('').map(x => (x === 'a' ? 10 : +x)) ?? [5, 5, 5, 5, 5, 5]
  const ys = q.get('ys')?.split(',').map(Number); for (let y = 0; y < na; y++) for (let x = 0; x < nb; x++) { if (ys && !ys.includes(y)) continue; const r = rng(y * 31 + x * 7 + 3), l = randomLook(r); l.o.acc = 0; l.o.glasses = 0; l.o.beard = 0; if (a !== 'hair' && b !== 'hair') l.o.hair = 3; l.o[a] = y; l.o[b] = x; const f = { id: '', name: 'M', o: l.o, q: { head: sl[0], hand: sl[1], ears: sl[2], nose: sl[3], eyes: sl[4], feet: sl[5] }, food: 0, place: 0, foe: 0 }; c.save(); c.translate(x * S, y * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); portrait(c, f, S); c.restore() }
  document.title = 'ok'; throw 0
}
if (q.has('game')) {
  const { GAMES } = await import('./games/registry.ts'), { World } = await import('./games/kit.ts')
  const def = GAMES.find(g => g.id === q.get('game'))!, times = (q.get('at') ?? '1').split(',').map(Number), H = +(q.get('h') ?? 780)
  const [e, c] = canvas(times.length * 392 * 1.25, H * 1.25); document.body.append(e); c.scale(1.25, 1.25)
  const f = randomFigure(rng(seed)); for (const k of ['food', 'place', 'foe'] as const) if (q.has(k)) f[k] = isNaN(+q.get(k)!) ? q.get(k)! : +q.get(k)!; if (q.has('name')) f.name = q.get('name')!
  const g = def.make(new World(f, H, 0, 0, seed)); let t = 0, i = 0
  const shot = (i: number) => { c.save(); c.translate(i * 392, 0); c.beginPath(); c.rect(0, 0, 390, H); c.clip(); g.draw(c); c.restore(); c.fillStyle = '#000'; c.font = '14px sans-serif'; c.textAlign = 'left'; c.fillText(times[i] + 's ' + JSON.stringify(g.hud()), i * 392 + 4, 14) }
  while (i < times.length && t < 400) { if (!q.has('noauto')) g.auto?.(); g.update(1 / 60); t += 1 / 60; if (times[i] > 0 ? t >= times[i] : g.result) { if (q.has('pull') && 'pull' in g) (g as any).pull = [40, 100]; shot(i++) } }
  console.error('RES ' + t.toFixed(0) + ' ' + JSON.stringify(g.result)); document.title = 'ok'; throw 0
}
const key = q.get('key') as OptKey | null, N = key ? count(key) : n
const [e, c] = canvas(cols * cell, Math.ceil(N / cols) * cell * 1.25); document.body.append(e)
const r = rng(seed), base = randomFigure(r); if (q.has('plain')) { base.o = { ...DEFAULTS }; for (const k in base.q) (base.q as any)[k] = 5 }
for (const k of OPT_KEYS) if (q.has(k)) base.o[k] = +q.get(k)!
for (let i = 0; i < N; i++) {
  const f = key ? { ...base, o: { ...base.o, [key]: i } } : randomFigure(r)
  for (const k in f.q) if (q.has('q' + k)) (f.q as any)[k] = +q.get('q' + k)!
  const rig = new Rig(f); rig.t = i; const p = q.get('mood') ? rig.pose({ mood: q.get('mood') as any }) : rig.idle(q.has('wave') || i % 3 === 0 && !key ? 1 : 0)
  if (q.has('sway')) { p.hairX = 30; p.hairY = 20 } if (q.has('turn')) p.turn = +q.get('turn')!
  if (q.has('hang')) p.hands = [{ x: -30, y: -topOf(f) - 10, rot: -0.1, kind: 'back' }, { x: 30, y: -topOf(f) - 10, rot: 0.1, kind: 'back' }]
  const k = cell / 400
  c.save(); c.translate((i % cols + 0.5) * cell, (Math.floor(i / cols) + 1) * cell * 1.25 - 160 * k); c.scale(k, k); drawFigure(c, f, p, 0); c.restore()
  c.fillStyle = '#2a1715'; c.font = '700 13px "Sofia Sans"'; const nm = key ? (OPT[key] as any).names?.[i] ?? i : f.name; c.fillText(i + ' ' + nm, (i % cols) * cell + 6, Math.floor(i / cols) * cell * 1.25 + 16)
}
document.title = 'ok'
