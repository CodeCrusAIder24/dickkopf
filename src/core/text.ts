import { type Ctx, INK, CREAM, box, paint } from './paint.ts'
export const DISPLAY = "'Sofia Sans Extra Condensed','Arial Narrow',sans-serif"
export const BODY = "'Sofia Sans',system-ui,sans-serif"
export const NAME_MAX = 24
export const TEXT_MAX = 28

export const chars = (s: string) => Array.from(s)
export const cut = (s: string, n: number) => chars(s).slice(0, n).join('')
export const clean = (s: string, n: number) => cut(s.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trimStart(), n)

/** Genitiv: Mia → Mias, Max → Max’, Hans → Hans’ */
export function gen(n: string): string {
  const m = /^(.*[\p{L}\p{N}])([^\p{L}\p{N}]+)$/u.exec(n); if (m) return gen(m[1]) + m[2]
  return !/[\p{L}\p{N}]/u.test(n) ? n + '’s' : /[sßxz]$/i.test(n) || /ce$/i.test(n) ? n + '’' : n + 's'
}
/** Rufname: bei langen Namen nur der erste Teil */
/** Kurze Doppelnamen nicht am Bindestrich umbrechen */
export const nb = (s: string) => s.replace(/\S+/g, w => (chars(w).length <= 14 ? w.replace(/-/g, '\u2060-\u2060') : w))
export function short(n: string) { const f = n.trim().split(/\s+/)[0]; return chars(n).length > 12 && f ? f : n }
export const initial = (n: string) => (chars(n.trim())[0] ?? '?').toLocaleUpperCase('de')

/** Straßenschild-Name. Ein Wort: Mia-Straße, mehrere: Anna-Lena-Meier-Straße */
export const street = (n: string, kind = 'Straße') => n.trim().replace(/\s+/g, '-') + '-' + kind

export interface Fit { size: number; lines: string[] }
const memo = new Map<string, Fit>()
/** Größte Schrift, bei der der Text in Breite und Höhe passt. Bricht an Leerzeichen und Bindestrichen, notfalls hart. */
export function fit(c: Ctx, s: string, w: number, h: number, max: number, font = DISPLAY, weight = 800, maxLines = 3): Fit {
  const key = [s, w | 0, h | 0, max, font, weight, maxLines].join('|'); const m = memo.get(key); if (m) return m
  const words = s.trim().split(/(?<=[\s-])/).map(x => x), old = c.font
  let best: Fit = { size: 6, lines: [s] }
  for (let size = max; size >= 6; size -= Math.max(0.5, size * 0.04)) {
    c.font = `${weight} ${size}px ${font}`
    const lines: string[] = []; let cur = '', ok = true
    for (const word of words) {
      if (c.measureText((cur + word).trimEnd()).width <= w) { cur += word; continue }
      if (cur) lines.push(cur.trimEnd())
      cur = word
      if (c.measureText(word.trimEnd()).width > w) { ok = false; break }
    }
    if (cur) lines.push(cur.trimEnd())
    if (ok && lines.length <= maxLines && lines.length * size * 0.98 <= h) { best = { size, lines }; break }
  }
  c.font = old; if (memo.size > 600) memo.clear(); memo.set(key, best); return best
}
export function textIn(c: Ctx, s: string, cx: number, cy: number, w: number, h: number, max: number, col = INK, font = DISPLAY, weight = 800, maxLines = 3) {
  const f = fit(c, s, w, h, max, font, weight, maxLines)
  c.font = `${weight} ${f.size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col
  f.lines.forEach((l, i) => c.fillText(l, cx, cy + (i - (f.lines.length - 1) / 2) * f.size * 0.98 + f.size * 0.04))
  return f
}
/** Sprechblase. (x,y) ist die Spitze. Bleibt zwischen minX und maxX. */
export function bubble(c: Ctx, s: string, x: number, y: number, minX = 8, maxX = 382, pop = 1, size = 25) {
  const words = fit(c, s, 230, 90, size, DISPLAY, 800, 3)
  c.save(); c.font = `800 ${words.size}px ${DISPLAY}`
  const w = Math.max(56, ...words.lines.map(l => c.measureText(l).width)) + 28, h = words.lines.length * words.size + 18
  const bx = Math.max(minX + w / 2, Math.min(maxX - w / 2, x)), tip = Math.max(bx - w / 2 + 18, Math.min(bx + w / 2 - 18, x))
  c.translate(tip, y); c.scale(pop, pop); c.translate(-tip, -y)
  const top = y - 12 - h
  box(c, bx - w / 2, top, w, h, 12); paint(c, CREAM, 6)
  c.beginPath(); c.moveTo(tip - 9, top + h - 1); c.lineTo(tip, y); c.lineTo(tip + 9, top + h - 1); c.lineJoin = 'round'; paint(c, CREAM, 6)
  c.fillStyle = CREAM; c.fillRect(tip - 10, top + h - 6, 20, 5)
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK
  words.lines.forEach((l, i) => c.fillText(l, bx, top + 9 + (i + 0.54) * words.size))
  c.restore()
}
