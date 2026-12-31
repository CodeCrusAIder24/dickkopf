/** Leinwand, Größe und Takt. Rechnet alles auf 390 Einheiten Breite um. */
import type { Ctx } from '../core/paint.ts'
import { isActive, onActive } from '../platform/lifecycle.ts'
export interface Scene { draw(c: Ctx, dt: number): void; down?(x: number, y: number): void; move?(x: number, y: number): void; up?(x: number, y: number): void; resize?(): void }
export const stage = { W: 390, H: 780, k: 1, top: 0, bottom: 0 }
let scene: Scene | null = null, cv: HTMLCanvasElement, c: Ctx, last = 0, raf = 0, box: HTMLElement, slow = 0, dprMax = 2.5
export const setScene = (s: Scene | null) => { scene = s; if (!raf && isActive()) { last = 0; raf = requestAnimationFrame(tick) } }
function size() {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? ''), vw = innerWidth, vh = innerHeight; if (typing && box.offsetWidth && Math.abs(vw - lastVw) < 2) return
  lastVw = vw; const w = Math.min(vw, vh * 0.64); box.style.width = w + 'px'; box.style.height = vh + 'px'; const k = w / 390; document.documentElement.style.fontSize = 16 * k + 'px'
  const dpr = Math.min(devicePixelRatio || 1, dprMax); cv.width = Math.round(w * dpr); cv.height = Math.round(vh * dpr); stage.k = k; stage.H = vh / k
  const cs = getComputedStyle(box); stage.top = parseFloat(cs.paddingTop) / k || 0; stage.bottom = parseFloat(cs.paddingBottom) / k || 0; scene?.resize?.()
}
let lastVw = 0
function tick(t: number) {
  raf = 0; if (!isActive()) return; const raw = last ? (t - last) / 1000 : 1 / 60, dt = Math.min(raw, 1 / 24); last = t
  // Auf schwachen Geräten Auflösung senken statt ruckeln
  if (last && raw > 0.024 && raw < 0.2) { if (++slow > 90 && dprMax > 1.25) { dprMax = Math.max(1.25, dprMax - 0.5); slow = 0; size() } } else slow = Math.max(0, slow - 0.5)
  if (scene) { const s = cv.width / 390; c.setTransform(s, 0, 0, s, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round'; scene.draw(c, dt) }
  raf = requestAnimationFrame(tick)
}
export function startStage() {
  cv = document.getElementById('stage') as HTMLCanvasElement; c = cv.getContext('2d', { alpha: false })!; box = document.getElementById('box')!; size()
  addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250)); document.addEventListener('focusout', () => setTimeout(size, 200))
  const pos = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / stage.k, (e.clientY - r.top) / stage.k] }; let id = -1
  cv.addEventListener('pointerdown', e => { if (id >= 0 || e.button > 0) return; id = e.pointerId; try { cv.setPointerCapture(id) } catch { /* */ } e.preventDefault(); (document.activeElement as HTMLElement)?.blur?.(); scene?.down?.(...pos(e)) })
  cv.addEventListener('pointermove', e => { if (e.pointerId === id) scene?.move?.(...pos(e)); else if (id < 0 && e.pointerType === 'mouse') hover = pos(e) })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) cv.addEventListener(n, e => { if (e.pointerId === id) { id = -1; scene?.up?.(...pos(e)) } })
  onActive(a => { if (a && !raf) { last = 0; raf = requestAnimationFrame(tick) } }); if (!raf) raf = requestAnimationFrame(tick)
}
/** Mausposition ohne Klick, damit die Figur hinschauen kann */
export let hover: [number, number] | null = null
