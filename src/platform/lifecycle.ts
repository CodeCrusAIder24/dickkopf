/** Einzige Stelle, die weiß, ob die App im Vordergrund ist. Für Capacitor zusätzlich @capacitor/app „pause“/„resume“ hier einhängen. */
type Fn = (active: boolean) => void
const subs = new Set<Fn>(); let active = true
const set = (a: boolean) => { if (a !== active) { active = a; subs.forEach(f => f(a)) } }
export const onActive = (f: Fn) => { subs.add(f); return () => subs.delete(f) }
export const isActive = () => active
document.addEventListener('visibilitychange', () => set(!document.hidden))
addEventListener('pagehide', () => set(false)); addEventListener('pageshow', () => set(!document.hidden))
addEventListener('blur', () => set(false)); addEventListener('focus', () => set(true))
document.addEventListener('freeze', () => set(false)); document.addEventListener('resume', () => set(true))
