import { type P, TAU, clamp, lerp } from '../core/math.ts'
import { type Ctx, curve } from '../core/paint.ts'

/** Rechte Kopfhälfte, Scheitel bis Kinn. Nullpunkt ist die Kopfmitte. */
const SHAPES: P[][] = [
  [[0, -98], [56, -88], [94, -50], [107, 2], [95, 52], [58, 85], [0, 97]],
  [[0, -103], [50, -92], [85, -56], [96, 0], [85, 54], [50, 92], [0, 107]],
  [[0, -96], [62, -90], [98, -58], [103, 0], [101, 50], [74, 86], [0, 95]],
  [[0, -90], [66, -81], [107, -46], [119, 6], [108, 53], [66, 82], [0, 91]],
  [[0, -98], [62, -89], [104, -48], [109, 0], [86, 48], [42, 86], [0, 101]],
  [[0, -100], [48, -90], [81, -54], [97, 0], [112, 48], [76, 87], [0, 97]],
  [[0, -108], [51, -98], [84, -60], [93, 0], [89, 58], [57, 100], [0, 113]],
  [[0, -98], [57, -90], [93, -54], [101, 0], [95, 46], [62, 86], [28, 101], [0, 103]],
]
export interface Head {
  top: number; chin: number
  /** halbe Breite auf Höhe y */
  hw(y: number): number
  /** Punkt auf dem Umriss: 0° oben, 90° rechts, mal k nach außen */
  at(deg: number, k?: number): P
  path(c: Ctx): void
  poly: P[]
}
const cache: Head[] = []
export function head(i: number): Head {
  if (cache[i]) return cache[i]
  const h = SHAPES[i] ?? SHAPES[0], pts: P[] = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y] as P)], n = pts.length
  const poly: P[] = [], k = 0.5 / 3 * 1
  for (let j = 0; j < n; j++) {
    const a = pts[(j + n - 1) % n], b = pts[j], d = pts[(j + 1) % n], e = pts[(j + 2) % n]
    const c1: P = [b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k], c2: P = [d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k]
    for (let s = 0; s < 10; s++) {
      const t = s / 10, u = 1 - t, f = (q: 0 | 1) => u * u * u * b[q] + 3 * u * u * t * c1[q] + 3 * u * t * t * c2[q] + t * t * t * d[q]
      poly.push([f(0), f(1)])
    }
  }
  const top = h[0][1], chin = h[h.length - 1][1], half = poly.slice(0, poly.length / 2 + 1)
  // Radius je Winkel vorab, damit Haare und Bärte auf jeder Kopfform sitzen
  const R: number[] = []
  for (let a = 0; a <= 180; a++) {
    const dx = Math.sin((a * TAU) / 360), dy = -Math.cos((a * TAU) / 360); let r = 100
    for (let j = 0; j < half.length - 1; j++) {
      const [x1, y1] = half[j], [x2, y2] = half[j + 1], ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex
      if (Math.abs(den) < 1e-9) continue
      const t = (x1 * ey - y1 * ex) / den, s = (x1 * dy - y1 * dx) / den
      if (t > 0 && s >= -0.001 && s <= 1.001) { r = t; break }
    }
    R.push(r)
  }
  const H: Head = {
    top, chin, poly,
    hw(y) {
      if (y <= top || y >= chin) return 0
      for (let j = 0; j < half.length - 1; j++) if (half[j][1] <= y && half[j + 1][1] >= y) return lerp(half[j][0], half[j + 1][0], (y - half[j][1]) / (half[j + 1][1] - half[j][1] || 1))
      return 0
    },
    at(deg, k = 1) {
      deg = ((deg + 540) % 360) - 180
      const a = clamp(Math.abs(deg), 0, 180), f = Math.floor(a), r = lerp(R[f], R[Math.min(180, f + 1)], a - f) * k
      return [Math.sin((deg * TAU) / 360) * r, -Math.cos((deg * TAU) / 360) * r]
    },
    path(c) { c.beginPath(); curve(c, pts, true) },
  }
  return (cache[i] = H)
}
