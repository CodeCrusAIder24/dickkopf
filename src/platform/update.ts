/** Offline-Betrieb und Aktualisierung. In der App-Fassung ohne Wirkung, dort liegen die Dateien im Paket. */
export const VERSION: string = __VERSION__
let waiting: ServiceWorker | null = null, notify: (() => void) | null = null
export const onUpdate = (f: () => void) => { notify = f; if (waiting) f() }
export const native = () => !/^https?:$/.test(location.protocol) || !!(window as any).Capacitor?.isNativePlatform?.()
export function register() {
  if (import.meta.env.DEV || native() || !('serviceWorker' in navigator)) return
  const had = !!navigator.serviceWorker.controller; let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading && asked) { reloading = true; location.reload() } })
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const seen = (w: ServiceWorker | null) => { if (!w) return; const chk = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; notify?.() } }; chk(); w.addEventListener('statechange', chk) }
    seen(reg.waiting); reg.addEventListener('updatefound', () => seen(reg.installing)); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) })
  }).catch(() => {})
}
let asked = false
/** Neue Fassung aktivieren. Gespeichertes liegt woanders und bleibt unberührt. */
export function apply() { asked = true; if (waiting) waiting.postMessage('aktivieren'); else location.reload() }
/* Installation */
let prompt: (Event & { prompt(): Promise<void> }) | null = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e as typeof prompt })
addEventListener('appinstalled', () => { prompt = null })
export const installed = () => native() || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || (navigator as any).standalone === true
export const canInstall = () => !!prompt
export async function install() { const p = prompt; prompt = null; await p?.prompt() }
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
