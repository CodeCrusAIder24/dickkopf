import { decode, encode } from '../src/figure/code.ts'
import { randomFigure } from '../src/figure/random.ts'
import { rng } from '../src/core/math.ts'
import { sanitize } from '../src/figure/options.ts'
const r = rng(5); let n = 0, max = 0, bad = 0
const names = ['', 'X', 'Maximiliane-Sophie von T', '🦄🦄🦄', 'Zoë Łukasz', '李小龙']
for (let i = 0; i < 3000; i++) {
  const f = randomFigure(r); f.name = names[i % 6] || f.name; if (i % 3 === 0) { f.food = 'Omas Königsberger Klopse'; f.foe = 'Leute, die laut telefoniere' }
  const c = encode(f), d = decode(`Hier: https://x.de/#f=${c} viel Spaß`); max = Math.max(max, c.length)
  if (!d.ok || JSON.stringify({ ...d.figure, id: 0 }) !== JSON.stringify({ ...f, id: 0 })) { console.error('Fehler', f, d); process.exit(1) }
  const p = 4 + Math.floor(r() * (c.length - 4)), x = c.slice(0, p) + (c[p] === 'A' ? 'B' : 'A') + c.slice(p + 1), e = decode(x)
  if (e.ok && JSON.stringify({ ...e.figure, id: 0 }) !== JSON.stringify({ ...f, id: 0 })) bad++
  n++
}
if (bad) { console.error('Unerkannte Tippfehler:', bad); process.exit(1) }
for (const t of ['', 'hallo', 'DK9.' + 'A'.repeat(30), 'DK1.AAAA']) if (decode(t).ok) process.exit(1)
if (sanitize({ o: { skin: 99, hair: -1 }, q: null, name: 7 })!.o.skin !== 1) process.exit(1)
console.log(`${n} Codes hin und zurück, längster ${max} Zeichen, Beispiel: ${encode({ ...randomFigure(rng(1)), name: 'Mia' })}`)
