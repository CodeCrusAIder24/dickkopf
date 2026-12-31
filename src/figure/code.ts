/**
 * Figur ⇄ kurzer Code. Aufbau: „DK1.“ + Base64url aus Bitfeldern + Prüfsumme.
 * Neue Felder: Version erhöhen und hinten anhängen, alte Versionen weiter lesen.
 */
import { newId, sanitize, type Figure, type Wish } from './options.ts'
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const PREFIX = 'DK', VERSION = 1
/** Feste Feldliste von Version 1, unabhängig von späteren Ergänzungen */
const KEYS1 = ['skin', 'face', 'eyes', 'eyecol', 'brows', 'nose', 'mouth', 'hair', 'haircol', 'beard', 'glasses', 'freckles', 'cloth', 'clothcol', 'acc'] as const
const SLIDE1 = ['head', 'hand', 'ears', 'nose', 'eyes', 'feet'] as const
const crc = (b: ArrayLike<number>, n: number) => { let c = 0xffff; for (let i = 0; i < n; i++) { c ^= b[i] << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff } return c }

export function encode(f: Figure): string {
  const bits: number[] = [], put = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1) }
  const str = (s: string) => { const b = new TextEncoder().encode(s); put(b.length, 7); b.forEach(x => put(x, 8)) }
  const wish = (w: Wish) => { if (typeof w === 'number') { put(0, 1); put(w, 6) } else { put(1, 1); str(w) } }
  for (const k of KEYS1) put(f.o[k], 6)
  for (const k of SLIDE1) put(f.q[k], 4)
  wish(f.food); wish(f.place); wish(f.foe); str(f.name)
  while (bits.length % 8) bits.push(0)
  const by: number[] = []; for (let i = 0; i < bits.length; i += 8) by.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0))
  const x = crc(by, by.length); by.push(x >> 8, x & 255)
  let s = '', acc = 0, n = 0; for (const b of by) { acc = (acc << 8) | b; n += 8; while (n >= 6) { n -= 6; s += ABC[(acc >> n) & 63] } acc &= (1 << n) - 1 } if (n) s += ABC[(acc << (6 - n)) & 63]
  return `${PREFIX}${VERSION}.${s}`
}
export type Decoded = { ok: true; figure: Figure } | { ok: false; why: 'leer' | 'kein-code' | 'neuer' | 'beschädigt' }
/** Liest einen Code, auch mitten aus einer Nachricht oder einem Link */
export function decode(text: string): Decoded {
  if (!text.trim()) return { ok: false, why: 'leer' }
  const m = /DK(\d+)\.([A-Za-z0-9_-]{20,})/.exec(text.replace(/[\u200b-\u200d\ufeff]/g, '')); if (!m) return { ok: false, why: 'kein-code' }
  if (+m[1] > VERSION) return { ok: false, why: 'neuer' }
  const by: number[] = []; let acc = 0, n = 0; for (const ch of m[2]) { acc = (acc << 6) | ABC.indexOf(ch); n += 6; if (n >= 8) { n -= 8; by.push((acc >> n) & 255); acc &= (1 << n) - 1 } }
  const len = by.length - 2; if (len < 14 || crc(by, len) !== ((by[len] << 8) | by[len + 1])) return { ok: false, why: 'beschädigt' }
  let p = 0; const get = (k: number) => { let v = 0; while (k--) { v = v * 2 + ((by[p >> 3] >> (7 - (p & 7))) & 1); p++ } return v }
  const str = () => { const b = new Uint8Array(get(7)); for (let i = 0; i < b.length; i++) b[i] = get(8); return new TextDecoder().decode(b) }
  const wish = (): Wish => (get(1) ? str() : get(6)), o: Record<string, number> = {}, q: Record<string, number> = {}
  for (const k of KEYS1) o[k] = get(6)
  for (const k of SLIDE1) q[k] = get(4)
  const food = wish(), place = wish(), foe = wish(), name = str()
  const figure = sanitize({ id: newId(), name, o, q, food, place, foe }); return figure ? { ok: true, figure } : { ok: false, why: 'beschädigt' }
}
