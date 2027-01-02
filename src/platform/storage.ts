/**
 * Einzige Stelle, die speichert. Für Capacitor: `backend` gegen
 * @capacitor/preferences tauschen (get/set/remove sind bereits asynchron).
 */
import { sanitize, type Figure } from '../figure/options.ts'
export interface Backend { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; remove(k: string): Promise<void> }
const memory = new Map<string, string>()
let volatile = false
export const webBackend: Backend = {
  async get(k) { try { return localStorage.getItem(k) } catch { volatile = true; return memory.get(k) ?? null } },
  async set(k, v) { try { localStorage.setItem(k, v) } catch { volatile = true; memory.set(k, v) } },
  async remove(k) { try { localStorage.removeItem(k) } catch { memory.delete(k) } },
}
let backend: Backend = webBackend
export const useBackend = (b: Backend) => { backend = b }

export interface Best { stars: number; score: number; plays: number }
export interface Save { schema: number; figures: Figure[]; current: string | null; best: Record<string, Record<string, Best>>; settings: { sound: boolean; haptics: boolean }; seen: Record<string, boolean>; /** angefangene Figur im Baukasten */ draft?: { f: Figure; from: string | null } | null }
const KEY = 'dickkopf.save', BAK = 'dickkopf.backup', SCHEMA = 1
const empty = (): Save => ({ schema: SCHEMA, figures: [], current: null, best: {}, settings: { sound: true, haptics: true }, seen: {} })
export let save: Save = empty()

/** Umbauschritte von Schema n nach n+1. Nie entfernen. */
const MIGRATE: Record<number, (s: any) => any> = {}
function read(raw: string | null): Save | null {
  if (!raw) return null
  try {
    let s = JSON.parse(raw); if (!s || typeof s !== 'object' || !Array.isArray(s.figures)) return null
    while (s.schema < SCHEMA && MIGRATE[s.schema]) s = MIGRATE[s.schema](s)
    const e = empty(), figures = s.figures.map(sanitize).filter(Boolean) as Figure[]
    return { ...e, ...s, schema: Math.max(SCHEMA, s.schema | 0), figures, best: s.best && typeof s.best === 'object' ? s.best : {}, settings: { ...e.settings, ...s.settings }, seen: { ...s.seen }, draft: s.draft && sanitize(s.draft.f) ? { f: sanitize(s.draft.f)!, from: s.draft.from ?? null } : null }
  } catch { return null }
}
export async function load() {
  const raw = await backend.get(KEY), s = read(raw)
  if (s) { save = s; if (raw) await backend.set(BAK, raw) } else {
    // Hauptstand unlesbar: wegsichern statt überschreiben und auf die Kopie zurückgreifen
    if (raw) await backend.set(KEY + '.defekt', raw)
    save = read(await backend.get(BAK)) ?? empty()
  }
  return save
}
let queue = Promise.resolve()
export function persist() { const v = JSON.stringify(save); queue = queue.then(() => backend.set(KEY, v)).then(() => backend.set(BAK, v)).catch(() => {}); return queue }
/** Bittet den Browser, die Daten nicht aufzuräumen */
export async function keep() { try { return (await navigator.storage?.persist?.()) ?? false } catch { return false } }
export const isVolatile = () => volatile
export const current = () => save.figures.find(f => f.id === save.current) ?? save.figures[0] ?? null
