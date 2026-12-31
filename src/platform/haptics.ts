/** Einzige Stelle für Vibration. iOS-Safari kann das nicht, die App-Fassung später schon (@capacitor/haptics). */
import { save } from './storage.ts'
const PATTERN = { tick: 8, grab: 14, hit: [40, 30, 60], win: [20, 50, 20, 50, 60] } as const
export function buzz(k: keyof typeof PATTERN) { if (!save.settings.haptics) return; try { navigator.vibrate?.(PATTERN[k] as number | number[]) } catch { /* */ } }
