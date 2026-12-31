import { nb } from '../core/text.ts'
import { sfx } from '../platform/audio.ts'
import { buzz } from '../platform/haptics.ts'
type Kid = Node | string | null | false | undefined
type Attrs = Record<string, unknown> & { onclick?: (e: Event) => void }
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, a: Attrs = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(a)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else if (k in e && typeof v !== 'string') (e as any)[k] = v; else e.setAttribute(k, v === true ? '' : String(v)) }
  e.append(...kids.filter((x): x is Node | string => x !== null && x !== undefined && x !== false)); return e
}
const P: Record<string, string> = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', pause: 'M9 6v12M15 6v12', plus: 'M12 5v14M5 12h14', check: 'M5 13l4 4 10-11',
  dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01', sound: 'M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11', mute: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', edit: 'M5 19l1-4L16 5l3 3L9 18z', share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  name: 'M4 6h16v12H4zM8 14h8M8 10h5', face: 'M12 4a8 8 0 100 16 8 8 0 000-16zM9 10h.01M15 10h.01M9 14.5c2 1.6 4 1.6 6 0', hair: 'M5 13C4 6 9 3 13 4c5 0 7 4 6 9M5 13c2-1 4-3 5-5 2 3 6 4 9 5M7 13v4c1 4 9 4 10 0v-4', shirt: 'M9 4L3 8l2 4 2-1v9h10v-9l2 1 2-4-6-4c-1 2-5 2-6 0z', fun: 'M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4', world: 'M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11zM12 8v4', people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 010 6M17 14c2 .6 4 2.6 4 6',
}
export function icon(n: keyof typeof P | string) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic'); s.innerHTML = `<path d="${P[n]}"/>`; return s }
export function btn(label: string, on: () => void, o: { class?: string; icon?: string; aria?: string } = {}) {
  return h('button', { type: 'button', class: 'btn ' + (o.class ?? ''), 'aria-label': o.aria ?? (label ? undefined : o.icon), onclick: () => { sfx('tap'); buzz('tick'); on() } }, o.icon ? icon(o.icon) : null, label ? h('span', {}, label) : null)
}
export const ui = () => document.getElementById('ui')!
export const hush = () => document.querySelector('.toast')?.remove()
let toastT = 0
export function toast(s: string, act?: { label: string; on: () => void }, ms = 3200) {
  document.querySelector('.toast')?.remove(); clearTimeout(toastT)
  const t = h('div', { class: 'toast', role: 'status' }, h('span', {}, s), act ? h('button', { type: 'button', onclick: () => { t.remove(); act.on() } }, act.label) : null); document.getElementById('box')!.append(t); toastT = window.setTimeout(() => t.remove(), ms)
}
let closeTop: (() => void) | null = null
export const closeSheet = () => { if (!closeTop) return false; closeTop(); return true }
/** Dialog über allem. Gibt eine Schließfunktion zurück. */
export function sheet(title: string, ...kids: Kid[]) {
  closeSheet(); const prev = document.activeElement as HTMLElement | null
  const close = () => { w.remove(); if (closeTop === close) closeTop = null; ui().inert = false; prev?.focus?.({ preventScroll: true }) }
  const w = h('div', { class: 'veil', onclick: (e: Event) => { if (e.target === w) close() } }, h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'sheethead' }, h('h2', {}, title), btn('', () => close(), { icon: 'close', class: 'sq small', aria: 'Schließen' })), h('div', { class: 'sheetbody' }, ...kids)))
  w.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }); document.getElementById('box')!.append(w); ui().inert = true; closeTop = close; (w.querySelector('.sheet button') as HTMLElement)?.focus({ preventScroll: true }); return close
}
export function sign(title: string, sub?: string, cls = '') { return h('div', { class: 'sign ' + cls }, h('h1', { style: `--t:${Array.from(title).length};--n:${Math.max(6, Math.max(...nb(title).split(/\s+|-(?!\u2060)/).map(x => Array.from(x.replace(/\u2060/g, '')).length)))}` }, nb(title)), sub ? h('p', {}, sub) : null) }
