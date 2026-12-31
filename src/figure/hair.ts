/**
 * Frisuren. Alle Punkte sind für die runde Grundform entworfen und werden radial
 * auf die jeweilige Kopfform umgerechnet. So sitzt jede Frisur auf jedem Kopf.
 */
import { type P, clamp, lerp } from '../core/math.ts'
import { type Ctx, INK, alpha, blob, clipTo, curve, dark, ink, light, line, luma, mix, oval, paint, tube } from '../core/paint.ts'
import { head, type Head } from './head.ts'

const BASE = head(0)
type Q = readonly [number, number]
export class HC {
  shine: string; shade: string; lw = 5
  constructor(public c: Ctx, public g: Head, public col: string, public sx: number, public sy: number) {
    const l = luma(col)
    this.shine = l < 0.2 ? mix(col, '#7d86c4', 0.5) : light(col, 0.42)
    this.shade = dark(col, l < 0.2 ? 0.45 : 0.28)
  }
  /** Entwurfspunkt → Kopfform + Federung */
  w = (x: number, y: number, a?: number): P => {
    const r = Math.hypot(x, y), deg = (Math.atan2(x, -y) * 180) / Math.PI, b0 = BASE.at(deg), r0 = Math.hypot(b0[0], b0[1]), k = r / r0
    let X: number, Y: number
    if (y <= 20) { const p = this.g.at(deg, k); X = p[0]; Y = p[1] } else { X = (x * this.g.hw(0)) / BASE.hw(0); Y = y + (this.g.chin - BASE.chin) * Math.min(1, (y - 20) / 77) }
    const f = a ?? (y > 40 ? clamp((y - 40) / 90, 0, 1.3) : clamp((k - 1.05) * 1.7, 0, 1.3))
    return [X + this.sx * f, Y + this.sy * f]
  }
  m = (p: readonly Q[], a?: number) => p.map(([x, y]) => this.w(x, y, a))
  fill(path: () => void, w = this.lw, shine = true) {
    const { c } = this; path(); c.fillStyle = this.col; c.fill()
    if (shine) clipTo(c, path, () => { c.fillStyle = alpha(this.shade, 0.55); c.beginPath(); c.rect(-300, -400, 700, 900); c.save(); c.translate(-16, -10); path2(c, path); c.restore() })
    path(); ink(c, w)
  }
  strand(p: Q[], w = 4, col = this.shine, a?: number) { line(this.c, this.m(p, a)); ink(this.c, w, col) }
  /** Wolke aus Kreisen: Locken, Afro */
  cloud(b: [number, number, number][], swirl = true, a?: number) {
    const { c } = this, q = b.map(([x, y, r]) => [...this.w(x, y, a), r] as [number, number, number])
    c.fillStyle = INK; for (const [x, y, r] of q) { oval(c, x, y, r + 4.6); c.fill() }
    c.fillStyle = this.col; for (const [x, y, r] of q) { oval(c, x, y, r); c.fill() }
    if (!swirl) return q
    for (const [x, y, r] of q) {
      c.beginPath(); c.arc(x, y, r * 0.62, 0.1, 2.3); ink(c, 3.2, this.shade)
      c.beginPath(); c.arc(x - r * 0.08, y - r * 0.05, r * 0.58, 3.5, 4.9); ink(c, 3.6, this.shine)
    }
    return q
  }
  /** Lockenbögen auf großen Flächen */
  marks(o: [number, number, number][]) {
    const { c } = this
    o.forEach(([x, y, r], i) => { for (const f of [0.95, 0.72]) { const X = x * f, Y = y * f, a = i * 1.3 + f * 5; c.beginPath(); c.arc(X, Y, r * 0.34, a, a + 2.2); ink(c, 3.4, x < 20 && y < 0 ? this.shine : this.shade) } })
  }
  /** Kurzer Flaum an den Schläfen, wie rasiert */
  fuzz(a = 0.72, low = 4) {
    const { c, g } = this
    clipTo(c, () => g.path(c), () => {
      for (const s of [-1, 1]) {
        c.beginPath(); curve(c, this.m([[s * 30, -112], [s * 58, -66], [s * 74, -48], [s * 88, -22], [s * 90, low]], 0)); const e = this.w(s * 130, low, 0), t = this.w(s * 130, -112, 0)
        c.lineTo(e[0], e[1]); c.lineTo(t[0], t[1]); c.closePath(); c.fillStyle = alpha(this.col, a); c.fill()
      }
      for (const [x, y] of [[-93, -32], [-86, -44]]) { const p = this.w(x, y, 0); c.beginPath(); c.moveTo(p[0] - 4, p[1] + 10); c.lineTo(p[0] + 4, p[1] - 9); ink(c, 3.4, alpha(this.shine, 0.75)) }
    })
  }
}
function path2(c: Ctx, path: () => void) {
  // Fläche minus verschobene Form = Schattenkante rechts unten
  c.beginPath = () => {}; path(); delete (c as Partial<Ctx>).beginPath; c.fill('evenodd')
}
const mir = (p: readonly Q[]): Q[] => [...p, ...p.slice().reverse().filter(q => q[0] !== 0).map(([x, y]) => [-x, y] as Q)]

/** Deckhaar: Außenbogen von -a bis a, dann der Haaransatz von rechts nach links */
function cap(h: HC, a: number, k: number | ((d: number) => number), inner: Q[], w = 5, step = 12) {
  const K = typeof k === 'number' ? () => k : k, out: P[] = []
  for (let d = -a; d <= a + 0.01; d += (2 * a) / Math.round((2 * a) / step)) { const p = BASE.at(d, K(d)); out.push(h.w(p[0], p[1])) }
  h.fill(() => { h.c.beginPath(); curve(h.c, out); curve(h.c, h.m(inner, 0), false, 0.5, false); h.c.closePath() }, w)
}
/** Haaransatz rund ums Gesicht, y = Höhe in der Mitte, low = Ende der Koteletten */
const line0 = (y = -64, low = 0): Q[] => mir([[96, low], [87, -22], [72, -46], [42, y + 5], [0, y]])
/** Zackige Büschel: Punkte abwechselnd Tal und Spitze */
function zig(c: Ctx, p: P[], bow = 0.2, move = true) {
  if (move) c.moveTo(p[0][0], p[0][1]); else c.lineTo(p[0][0], p[0][1])
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], s = i % 2 ? 1 : 0.35
    c.quadraticCurveTo(mx + dy * bow * s, my - dx * bow * s, b[0], b[1])
  }
}
function spike(h: HC, b1: Q, tip: Q, b2: Q, a = 1) {
  const A = h.w(b1[0], b1[1], 0), T = h.w(tip[0], tip[1], a), B = h.w(b2[0], b2[1], 0), { c } = h
  const mid = (p: P, q: P, f: number, o: number): P => [lerp(p[0], q[0], f) + o * (q[1] - p[1]) * 0.1, lerp(p[1], q[1], f) - o * (q[0] - p[0]) * 0.1]
  const L = mid(A, T, 0.5, 1), R = mid(T, B, 0.5, 1)
  c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(L[0], L[1], T[0], T[1]); c.quadraticCurveTo(R[0], R[1], B[0], B[1]); c.closePath(); paint(c, h.col, 4.6)
  const s: P = [lerp(A[0], B[0], 0.36), lerp(A[1], B[1], 0.36)]
  c.beginPath(); c.moveTo(lerp(s[0], T[0], 0.18), lerp(s[1], T[1], 0.18)); c.quadraticCurveTo(lerp(L[0], s[0], 0.45), lerp(L[1], s[1], 0.45), lerp(s[0], T[0], 0.82), lerp(s[1], T[1], 0.82)); ink(c, 4, h.shine)
}
const arcCloud = (a: number, step: number, k: number, r: number, wob = 0): [number, number, number][] => {
  const o: [number, number, number][] = []; let i = 0
  for (let d = -a; d <= a + 0.1; d += step) { const p = BASE.at(d, k + (i % 2 ? wob : 0)); o.push([p[0], p[1], r * (i % 2 ? 0.9 : 1)]); i++ }
  return o
}
const wave = (x0: number, y0: number, x1: number, y1: number, n: number, amp: number): Q[] => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n) + (i % 2 ? amp : -amp), lerp(y0, y1, i / n)] as Q)

function sheet(h: HC, bottom: number, w: number, wavy = 0) {
  // Rückwärtiges langes Haar
  const right: Q[] = wavy ? wave(108, -30, w, bottom - 16, 7, wavy) : [[110, -30], [w * 0.98, 40], [w, bottom - 40], [w - 6, bottom - 8]]
  const pts = [[0, -112], [62, -104], [102, -66], ...right, [w - 40, bottom + 4], [0, bottom - 6]] as Q[]
  h.fill(() => blob(h.c, h.m(mir(pts))))
  for (const s of [-1, 1]) for (const f of [0.62, 0.84]) h.strand(wavy ? wave(s * w * f, 30, s * w * f * 0.95, bottom - 26, 5, wavy * 0.7) : [[s * w * f, 20], [s * w * f * 1.02, bottom * 0.55], [s * w * f * 0.96, bottom - 22]], 3.6, f > 0.7 && s < 0 ? h.shine : h.shade)
}
function curtain(h: HC, low: number, wavy = 0) {
  // Mittelscheitel, vorne am Gesicht entlang
  for (const s of [1, -1]) {
    const edge: Q[] = wavy ? wave(116, 0, 112, low, 5, wavy) : [[115, 6], [119, low * 0.5], [112, low]]
    const back: Q[] = wavy ? wave(88, low - 6, 82, 0, 5, wavy) : [[92, low - 8], [93, low * 0.45], [87, 0]]
    const p = [[0, -78], [-1, -107], [48, -103], [92, -74], [112, -30], ...edge, [102, low + 9], ...back, [74, -32], [40, -58]] as Q[]
    h.fill(() => blob(h.c, h.m(p.map(([x, y]) => [x * s, y] as Q))))
    h.strand([[s * 14, -92], [s * 60, -76], [s * 94, -30], [s * 103, 14]], 4, s < 0 ? h.shine : h.shade)
    h.strand([[s * 30, -98], [s * 76, -76], [s * 104, -26]], 3.4, s < 0 ? h.shine : h.shade)
  }
}
function braid(h: HC, s: number, x: number, y: number, n: number, tie: string) {
  const { c } = h
  for (let i = n; i >= 0; i--) {
    const p = h.w(s * (x + Math.sin(i * 0.7) * 5), y + i * 21), r = i === n ? 11 : 17 - i * 0.7
    if (i === n) { blob(c, [[p[0] - 7, p[1] - 12], [p[0] + 7, p[1] - 12], [p[0] + 13, p[1] + 14], [p[0], p[1] + 24], [p[0] - 13, p[1] + 14]]); paint(c, h.col, 4.6); oval(c, p[0], p[1] - 10, 10, 6); paint(c, tie, 4); continue }
    oval(c, p[0], p[1], r, 14); paint(c, h.col, 4.6)
    c.beginPath(); c.moveTo(p[0] - r * 0.55, p[1] - 6); c.quadraticCurveTo(p[0], p[1] + 1, p[0] + 1, p[1] + 9); ink(c, 3.2, i % 2 ? h.shade : h.shine)
  }
}
function dread(h: HC, p: Q[], w = 15) {
  const q = h.m(p), { c } = h
  tube(c, () => curve(c, q), h.col, w, 4.4)
  for (let i = 0; i < q.length - 1; i++) for (const f of [0.3, 0.75]) {
    const x = lerp(q[i][0], q[i + 1][0], f), y = lerp(q[i][1], q[i + 1][1], f), dx = q[i + 1][0] - q[i][0], dy = q[i + 1][1] - q[i][1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w * 0.34, ny = (dx / l) * w * 0.34
    c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(x + nx + (dx / l) * 4, y + ny + (dy / l) * 4); ink(c, 2.6, f < 0.5 ? h.shine : h.shade)
  }
}
const TIE = '#e8b52c'

export interface Style {
  back?(h: HC): void
  front?(h: HC): void
  /** Ohren verschwinden darunter */
  ears?: boolean
  /** wie weit das Haar oben übersteht, für Kronen und Sprechblasen */
  up: number
}
export const STYLES: Style[] = [
  /* Glatze */ { up: 0, front(h) { const { c } = h, p = h.w(-46, -68, 0); oval(c, p[0], p[1], 19, 9, -0.6); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill() } },
  /* Stoppeln */ {
    up: 4, front(h) {
      const { c, g } = h
      clipTo(c, () => g.path(c), () => {
        c.beginPath(); curve(c, h.m([[-112, 6], [-90, 2], [-84, -26], [-68, -52], [-34, -64], [0, -62], [34, -64], [68, -52], [84, -26], [90, 2], [112, 6]], 0)); c.lineTo(160, -200); c.lineTo(-160, -200); c.closePath(); c.fillStyle = alpha(h.col, 0.8); c.fill()
        for (let i = 0; i < 26; i++) { const d = -78 + i * 6.2, k = 0.8 + ((i * 7) % 5) * 0.045, b = BASE.at(d, k), p = h.w(b[0], b[1], 0); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + d * 0.05, p[1] - 6); ink(c, 2.6, i % 3 ? h.shade : h.shine) }
      })
      g.path(c); ink(c, 5.5)
    },
  },
  /* Stacheln */ {
    up: 58,
    back(h) { for (const [d, k] of [[-84, 1.27], [84, 1.27], [-62, 1.5], [62, 1.5], [-38, 1.62], [38, 1.6], [-13, 1.66], [14, 1.72]]) spike(h, BASE.at(d - 13, 0.9), BASE.at(d * 0.98, k), BASE.at(d + 13, 0.9)) },
    front(h) { h.fuzz(); for (const [x, t, k] of [[-62, -46, 1.34], [62, 47, 1.36], [-36, -27, 1.42], [38, 29, 1.45], [-12, -8, 1.38], [14, 12, 1.46]]) { const y = -70 + Math.abs(x) * 0.18; spike(h, [x - 16, y + 3], BASE.at(t, k), [x + 17, y + 1], 0.8) } },
  },
  /* Seitenscheitel */ {
    up: 16, front(h) {
      cap(h, 88, d => 1.1 + 0.07 * Math.exp(-(((d - 25) / 40) ** 2)), [[97, 0], [87, -20], [80, -40], [56, -50], [18, -54], [-14, -62], [-38, -80], [-52, -62], [-74, -42], [-87, -20], [-97, 0]])
      h.strand([[-36, -84], [10, -72], [60, -62], [84, -38]], 4); h.strand([[-32, -92], [20, -90], [72, -72], [94, -36]], 3.6, h.shade); h.strand([[-46, -86], [-72, -64], [-90, -30]], 3.6)
    },
  },
  /* Tolle */ {
    up: 52, front(h) {
      h.fuzz(0.8)
      h.fill(() => blob(h.c, h.m([[-70, -54], [-84, -88], [-66, -128], [-14, -158], [48, -160], [88, -132], [92, -98], [74, -62], [40, -58], [0, -62], [-36, -58]])))
      h.strand([[-52, -72], [-44, -114], [4, -138], [54, -136]], 4.4); h.strand([[-18, -74], [-4, -108], [34, -120], [70, -110]], 3.8, h.shade); h.strand([[18, -72], [34, -94], [66, -92]], 3.6)
    },
  },
  /* Wuschel */ {
    up: 34, front(h) {
      const out: Q[] = [], inn: Q[] = []
      for (let i = 0; i <= 11; i++) { const d = -96 + i * 17.4; out.push(BASE.at(d, 1.1)); if (i < 11) out.push(BASE.at(d + 12, i % 2 ? 1.38 : 1.29)) }
      const T: Q[] = [[92, -8], [82, -40], [70, -40], [54, -64], [38, -50], [20, -68], [2, -52], [-14, -70], [-32, -50], [-46, -66], [-64, -42], [-80, -48], [-92, -8]]
      inn.push(...T)
      h.fill(() => { h.c.beginPath(); zig(h.c, h.m(out), 0.24); zig(h.c, h.m(inn, 0), -0.14, false); h.c.closePath() })
      for (const [a, b] of [[-50, -58], [-20, -24], [12, 10], [44, 46]]) h.strand([BASE.at(a, 0.86), BASE.at((a + b) / 2, 1), BASE.at(b, 1.16)], 4, a > 20 ? h.shade : h.shine)
    },
  },
  /* Kurze Locken */ { up: 24, front(h) { h.cloud([...arcCloud(92, 23, 1.04, 23), ...arcCloud(64, 21, 0.98, 24), [-58, -58, 19], [-22, -70, 21], [18, -68, 21], [56, -58, 19]]) } },
  /* Afro */ {
    up: 72,
    back(h) { const { c } = h, o = h.cloud(arcCloud(112, 16, 1.42, 32).map(([x, y, r], i, a) => { const e = Math.min(i, a.length - 1 - i), k = e < 3 ? 0.76 + e * 0.08 : 1; return [x * k, y * k, r * (0.7 + 0.3 * Math.min(1, e / 3))] as [number, number, number] }), false, 0.5)!; c.beginPath(); curve(c, o.map(([x, y]) => [x, y] as P), true); c.fillStyle = h.col; c.fill(); h.marks(o) },
    front(h) { h.cloud([...arcCloud(84, 14, 0.94, 17, 0.02), ...arcCloud(60, 15, 1.12, 22)], false, 0.1); const { c } = h; for (const [x, y] of [[-60, -90], [-20, -104], [28, -98], [66, -76], [0, -80], [-38, -74]]) { const p = h.w(x, y); c.beginPath(); c.arc(p[0], p[1], 9, 3.4, 5.6); ink(c, 3.4, x < 10 ? h.shine : h.shade) } },
  },
  /* Bob mit Pony */ {
    up: 18, ears: true,
    back(h) { h.fill(() => blob(h.c, h.m(mir([[0, -112], [66, -102], [110, -58], [124, 0], [126, 58], [106, 84], [60, 80], [0, 78]])))) },
    front(h) {
      cap(h, 96, 1.13, [[121, 34], [118, 74], [100, 82], [86, 66], [88, 20], [84, -20], [76, -42], [40, -44], [0, -45], [-40, -44], [-76, -42], [-84, -20], [-88, 20], [-86, 66], [-100, 82], [-118, 74], [-121, 34]])
      for (const x of [-52, -18, 18, 52]) h.strand([[x * 0.7, -88], [x, -52]], 3.6, x < 0 ? h.shine : h.shade)
      h.strand([[-100, -40], [-106, 10], [-103, 58]], 4); h.strand([[104, -20], [107, 20], [103, 58]], 3.6, h.shade)
    },
  },
  /* Lang glatt */ { up: 14, ears: true, back: h => sheet(h, 168, 128), front: h => curtain(h, 112) },
  /* Lang gewellt */ { up: 14, ears: true, back: h => sheet(h, 164, 134, 9), front: h => curtain(h, 100, 7) },
  /* Pferdeschwanz */ {
    up: 26,
    back(h) {
      h.fill(() => blob(h.c, h.m([[52, -96], [84, -128], [130, -126], [164, -78], [168, -10], [150, 58], [138, 28], [122, 40], [126, -20], [110, -62], [84, -78]])))
      h.strand([[88, -106], [128, -96], [146, -50], [144, 20]], 4); h.strand([[100, -88], [126, -60], [134, 10]], 3.4, h.shade)
      const p = h.w(76, -98), { c } = h; oval(c, p[0], p[1], 13, 17, 0.7); paint(c, TIE, 4.6)
    },
    front(h) { cap(h, 86, 1.06, line0(-68, -2)); for (const x of [-56, -20, 18]) h.strand([[x, -66 + Math.abs(x) * 0.1], [x * 0.5 + 26, -86], [62, -98]], 3.6, x < 0 ? h.shine : h.shade); h.strand([[-88, -28], [-104, -6], [-96, 14]], 5, h.col, 0.2) },
  },
  /* Dutt */ {
    up: 66,
    back(h) { const { c } = h; h.cloud([[0, -134, 34]], false, 0.6); const p = h.w(0, -134, 0.6); c.beginPath(); c.arc(p[0], p[1], 21, 0.6, 5.2); ink(c, 4, h.shade); c.beginPath(); c.arc(p[0] - 2, p[1] - 2, 25, 3.3, 4.7); ink(c, 4, h.shine); const q = h.w(0, -104, 0.2); oval(c, q[0], q[1], 24, 8); paint(c, TIE, 4.6) },
    front(h) { cap(h, 86, 1.06, line0(-68, -2)); for (const x of [-60, -24, 24, 60]) h.strand([[x, -66 + Math.abs(x) * 0.16], [x * 0.55, -86], [x * 0.2, -100]], 3.6, x < 0 ? h.shine : h.shade); for (const s of [-1, 1]) h.strand([[s * 88, -20], [s * 100, 6], [s * 92, 30]], 5, h.col, 0.3) },
  },
  /* Zöpfe */ {
    up: 14,
    back(h) { braid(h, -1, 116, 46, 5, TIE); braid(h, 1, 116, 46, 5, TIE) },
    front(h) {
      cap(h, 100, 1.08, [[112, 26], [98, 28], [88, 0], [84, -26], [66, -46], [30, -62], [0, -80], [-30, -62], [-66, -46], [-84, -26], [-88, 0], [-98, 28], [-112, 26]])
      h.c.beginPath(); const a = h.w(0, -80, 0), b = h.w(0, -104, 0); h.c.moveTo(...a); h.c.lineTo(...b); ink(h.c, 3.6, h.shade)
      for (const s of [-1, 1]) { h.strand([[s * 12, -92], [s * 60, -74], [s * 95, -24]], 4, s < 0 ? h.shine : h.shade); h.strand([[s * 12, -80], [s * 52, -62], [s * 88, -18]], 3.4, s < 0 ? h.shine : h.shade) }
    },
  },
  /* Puffs */ {
    up: 60,
    back(h) { for (const s of [-1, 1]) { const x = s * 84; h.cloud([[x, -112, 32], [x + s * 24, -124, 24], [x + s * 30, -98, 24], [x + s * 4, -142, 24], [x - s * 20, -130, 22], [x + s * 12, -86, 22]], true, 0.7) } },
    front(h) {
      cap(h, 86, 1.05, line0(-68, 0)); h.c.beginPath(); h.c.moveTo(...h.w(0, -67, 0)); h.c.lineTo(...h.w(0, -102, 0)); ink(h.c, 3.6, h.shade)
      for (const s of [-1, 1]) { h.strand([[s * 14, -72], [s * 44, -82], [s * 66, -92]], 3.6, s < 0 ? h.shine : h.shade); h.strand([[s * 74, -46], [s * 80, -66], [s * 76, -86]], 3.6, s < 0 ? h.shine : h.shade); const { c } = h, p = h.w(s * 72, -96, 0.1); oval(c, p[0], p[1], 17, 10, s * 0.7); paint(c, TIE, 4.6) }
    },
  },
  /* Iro */ {
    up: 92, front(h) {
      h.fuzz(0.5)
      h.fill(() => { h.c.beginPath(); zig(h.c, h.m([[-30, -58], [-52, -104], [-34, -112], [-56, -160], [-24, -148], [-24, -200], [0, -164], [22, -204], [26, -150], [56, -164], [36, -112], [54, -106], [30, -58], [10, -48], [0, -60], [-12, -48], [-30, -58]]), 0.1); h.c.closePath() })
      h.strand([[-14, -72], [-20, -120], [-24, -164]], 4.4); h.strand([[2, -76], [2, -140]], 4); h.strand([[16, -72], [20, -120], [24, -166]], 4, h.shade)
    },
  },
  /* Halbglatze */ {
    up: 4,
    back(h) { for (const s of [-1, 1]) h.cloud([[s * 104, 16, 16], [s * 106, -4, 17]], false, 0.4) },
    front(h) {
      const { c } = h
      for (const s of [-1, 1]) h.cloud([[s * 90, -46, 13], [s * 103, -38, 15], [s * 99, -20, 14], [s * 107, -12, 13]], true, 0.3)
      for (const [x, y] of [[-10, -116], [6, -122], [20, -114]]) { line(c, h.m([[x * 0.6, -96], [x, -108], [x + 5, y]])); ink(c, 3.4, h.col) }
      const p = h.w(-44, -68, 0); oval(c, p[0], p[1], 20, 9, -0.6); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill()
    },
  },
  /* Dreads */ {
    up: 22, ears: true,
    back(h) { for (const s of [1, -1]) for (const [x, y] of [[60, 128], [88, 134], [112, 112], [128, 84]]) dread(h, [[s * x * 0.8, -60], [s * x * 1.02, 10], [s * x * 1.04, y * 0.6], [s * x, y]]) },
    front(h) {
      cap(h, 80, 1.12, line0(-66, -10))
      for (const s of [1, -1]) for (const [a, b, e] of [[70, 116, 66], [48, 100, 88], [24, 86, 14]]) dread(h, [[s * a * 0.3, -104], [s * a * 1.2, -88], [s * b * 1.02, -30], [s * b * 1.06, e * 0.4], [s * b, e]], 14)
      dread(h, [[-4, -106], [-26, -84], [-40, -52]], 13); dread(h, [[2, -108], [14, -84], [18, -50]], 13)
    },
  },
  /* Topfschnitt */ {
    up: 16, front(h) {
      cap(h, 92, 1.13, [[104, -4], [90, -12], [78, -36], [44, -46], [0, -49], [-44, -46], [-78, -36], [-90, -12], [-104, -4]])
      const p = h.m([[-84, -60], [-50, -86], [0, -94], [46, -88]], 0); line(h.c, p); ink(h.c, 9, alpha(h.shine, 0.7))
      for (const x of [-46, -16, 16, 46]) h.strand([[x * 0.96, -70], [x, -54]], 3.2, h.shade)
    },
  },
  /* Kopftuch */ {
    up: 18, ears: true,
    back(h) { h.fill(() => blob(h.c, h.m(mir([[0, -118], [70, -106], [116, -58], [128, 6], [120, 74], [104, 124], [50, 138], [0, 140]])))) },
    front(h) {
      const { c } = h, out = h.m(mir([[0, -117], [68, -105], [113, -58], [124, 4], [113, 62], [72, 104], [0, 118]]), 0), inn = h.m(mir([[0, -73], [48, -66], [80, -38], [89, 4], [80, 48], [48, 80], [0, 91]]), 0)
      const p = () => { c.beginPath(); curve(c, out, true); curve(c, inn, true) }
      p(); c.fillStyle = h.col; c.fill('evenodd')
      c.save(); p(); c.clip('evenodd'); c.beginPath(); curve(c, h.m([[20, -120], [96, -70], [108, 0], [92, 60], [30, 108]], 0)); c.lineTo(200, 160); c.lineTo(200, -160); c.closePath(); c.fillStyle = alpha(h.shade, 0.5); c.fill(); c.restore()
      c.beginPath(); curve(c, out, true); ink(c, 5.5); c.beginPath(); curve(c, inn, true); ink(c, 4.6)
      h.strand([[-60, -92], [-98, -46], [-106, 8]], 4); h.strand([[-100, 40], [-74, 82], [-20, 104]], 4, h.shade); h.strand([[86, 66], [52, 96], [4, 108]], 3.6, h.shade); h.strand([[-20, -96], [30, -94], [72, -72]], 3.6, h.shade)
    },
  },
  /* Lange Locken */ {
    up: 30, ears: true,
    back(h) { const s: [number, number, number][] = []; for (const q of [-1, 1]) s.push([q * 112, -40, 27], [q * 126, 0, 28], [q * 128, 42, 28], [q * 122, 84, 27], [q * 100, 116, 25], [q * 76, 92, 26], [q * 84, 50, 26]); h.cloud(s) },
    front(h) { const s: [number, number, number][] = [...arcCloud(78, 19.5, 1.05, 26)]; for (const q of [-1, 1]) s.push([q * 100, -24, 20], [q * 106, 14, 19], [q * 104, 48, 17], [q * 72, -54, 19], [q * 36, -72, 19]); s.push([0, -76, 18]); h.cloud(s) },
  },
  /* Vokuhila */ {
    up: 24,
    back(h) { h.fill(() => { h.c.beginPath(); zig(h.c, h.m([[-96, -40], [-124, 40], [-112, 56], [-122, 112], [-92, 92], [-86, 128], [-58, 100], [0, 110], [58, 100], [86, 128], [92, 92], [122, 112], [112, 56], [124, 40], [96, -40]]), 0.06); h.c.closePath() }); for (const s of [-1, 1]) h.strand([[s * 106, 30], [s * 104, 84]], 3.8, s < 0 ? h.shine : h.shade) },
    front(h) {
      h.fuzz(0.85, 14); const out: Q[] = []
      for (let i = 0; i <= 7; i++) { const d = -56 + i * 16; out.push(BASE.at(d, 1.06)); if (i < 7) out.push(BASE.at(d + 9, 1.27)) }
      h.fill(() => { h.c.beginPath(); zig(h.c, h.m(out), 0.18); zig(h.c, h.m([[72, -56], [58, -40], [44, -60], [28, -42], [14, -62], [-4, -42], [-20, -62], [-36, -42], [-50, -60], [-64, -42], [-74, -56]], 0), -0.12, false); h.c.closePath() })
      for (const x of [-40, -8, 26]) h.strand([[x, -66], [x * 1.1, -96]], 4, x < 20 ? h.shine : h.shade)
    },
  },
  /* Pixie */ {
    up: 18, front(h) {
      cap(h, 84, d => 1.09 + 0.05 * Math.exp(-(((d + 20) / 40) ** 2)), [[95, 2], [93, 26], [84, -4], [82, -26], [72, -50], [60, -34], [34, -46], [20, -30], [-14, -42], [-34, -26], [-58, -44], [-72, -26], [-84, -12], [-93, 26], [-95, 2]], 5, 14)
      h.strand([[52, -98], [6, -78], [-44, -48]], 4); h.strand([[74, -78], [44, -66], [10, -48]], 3.8, h.shade); h.strand([[14, -102], [-46, -84], [-80, -44]], 3.8)
    },
  },
  /* Überkämmt */ {
    up: 8,
    front(h) {
      const { c } = h; h.fuzz(0.9, 8)
for (let i = 0; i < 6; i++) { const k = 1.03 - i * 0.055, q: Q[] = []; for (let d = -62 + i * 2; d <= 58 - i * 5; d += 12) q.push(BASE.at(d, k + Math.sin(d * 0.09) * 0.012)); tube(c, () => curve(c, h.m(q)), h.col, 4.6, 2) }
      const p = h.w(-34, -61, 0); oval(c, p[0], p[1], 14, 5, -0.3); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill()
    },
  },
]
