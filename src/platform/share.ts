/** Einzige Stelle für Teilen und Kopieren. Für Capacitor gegen @capacitor/share tauschen. */
export type Shared = 'geteilt' | 'kopiert' | 'abgebrochen' | 'nein'
export async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select()
    let ok = false; try { ok = document.execCommand('copy') } catch { /* */ } t.remove(); return ok
  }
}
export async function shareText(text: string): Promise<Shared> {
  if (navigator.share) try { await navigator.share({ text }); return 'geteilt' } catch (e) { if ((e as Error).name === 'AbortError') return 'abgebrochen' }
  return (await copy(text)) ? 'kopiert' : 'nein'
}
export async function shareImage(img: Blob, name: string, text: string): Promise<Shared> {
  const file = new File([img], name, { type: img.type })
  if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], text }); return 'geteilt' } catch (e) { if ((e as Error).name === 'AbortError') return 'abgebrochen' }
  return shareText(text)
}
/** Link, der eine Figur mitbringt. Der Teil hinter # verlässt das Gerät beim Öffnen nicht. */
export function link(code: string): string | null { return /^https?:$/.test(location.protocol) && !/claudeusercontent|claude\.ai|localhost/.test(location.host) ? `${location.origin}${location.pathname}#f=${code}` : null }
