export type P = [number, number]
export const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
export const rad = (d: number) => (d * Math.PI) / 180
/** Bildratenunabhängiges Annähern */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt))

export type Rng = () => number
export function rng(seed: number): Rng {
  let s = seed >>> 0 || 1
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)]
export const range = (r: Rng, a: number, b: number) => a + r() * (b - a)
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0 }

/** Gedämpfte Feder, halbimplizit integriert */
export class Spring {
  x = 0; v = 0
  constructor(public k: number, public c: number, public max = 1e9) {}
  step(target: number, dt: number, kick = 0) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n
    for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.c + kick) * h; this.x += this.v * h }
    if (this.x > this.max) { this.x = this.max; this.v = Math.min(0, this.v) }
    if (this.x < -this.max) { this.x = -this.max; this.v = Math.max(0, this.v) }
    return this.x
  }
}
