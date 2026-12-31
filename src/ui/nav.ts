/** Zurück-Taste von Android und Zurück-Geste: führt einen Schritt zurück statt aus der App */
import { closeSheet } from './dom.ts'
let back: (() => void) | null = null, guard = false
const arm = () => { if (guard) return; try { history.pushState({ dk: 1 }, ''); guard = true } catch { /* */ } }
export function setBack(f: (() => void) | null) { back = f; if (f) arm() }
addEventListener('popstate', () => { if (!guard) return; guard = false; if (closeSheet()) { if (back) arm(); return } const f = back; if (f) { f(); if (back) arm() } else history.back() })
/** Für Capacitor: App.addListener('backButton', …) ruft diese Funktion auf. false heißt: App schließen. */
export function goBack() { if (closeSheet()) return true; if (!back) return false; back(); return true }
