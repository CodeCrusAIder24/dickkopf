/**
 * Katalog aller Bausteine.
 * WICHTIG: Reihenfolge nie ändern und nichts löschen, nur hinten anhängen.
 * Gespeicherte Figuren und verschickte Codes merken sich die Nummer.
 */
export const SKINS = ['#fbdcc9', '#f6cfb5', '#eebb98', '#dfa27c', '#c98a62', '#ad6f49', '#8f5638', '#70412c', '#553024', '#f3d3a6', '#d8b083']
export const HAIRCOLS = ['#17141b', '#38231d', '#5f3a26', '#8a5a34', '#b98a4c', '#e6bf67', '#f3e2b0', '#b9481f', '#e0752d', '#8f8d93', '#e7e4e0', '#d8568f', '#6a4bb0', '#2f86b8', '#3f9a5b']
export const EYECOLS = ['#5a3420', '#8a5a2b', '#4f7f94', '#3f86c4', '#5c8f4a', '#7c8a8f', '#2b1c18']
export const CLOTHCOLS = ['#20717f', '#c8402c', '#2d5fa8', '#efb01f', '#4a8a4c', '#8a4f9e', '#e58aa5', '#33313d', '#f1e8d8', '#e27a32', '#7a4a32', '#7fb8c4']

export const OPT = {
  skin: { label: 'Hautton', n: SKINS.length },
  face: { label: 'Gesichtsform', names: ['Rund', 'Oval', 'Eckig', 'Breit', 'Herz', 'Birne', 'Lang', 'Kantig'] },
  eyes: { label: 'Augen', names: ['Rund', 'Verschlafen', 'Mandel', 'Schmal', 'Knopf', 'Riesig', 'Wimpern', 'Dackelblick', 'Katze', 'Sanft'] },
  eyecol: { label: 'Augenfarbe', n: EYECOLS.length },
  brows: { label: 'Augenbrauen', names: ['Normal', 'Dick', 'Dünn', 'Gerade', 'Bogen', 'Buschig', 'Durchgehend', 'Kritisch', 'Keine'] },
  nose: { label: 'Nase', names: ['Knolle', 'Stups', 'Lang', 'Haken', 'Breit', 'Knopf', 'Spitz', 'Dezent'] },
  mouth: { label: 'Mund', names: ['Schmunzeln', 'Lachen', 'Grinsen', 'Klein', 'Volle Lippen', 'Zahnlücke', 'Schnute', 'Schief', 'Zunge raus', 'Zahnspange'] },
  hair: {
    label: 'Frisur', names: ['Glatze', 'Stoppeln', 'Stacheln', 'Seitenscheitel', 'Tolle', 'Wuschel', 'Kurze Locken', 'Afro', 'Bob mit Pony', 'Lang glatt', 'Lang gewellt', 'Pferdeschwanz',
      'Dutt', 'Zöpfe', 'Puffs', 'Iro', 'Halbglatze', 'Dreads', 'Topfschnitt', 'Kopftuch', 'Lange Locken', 'Vokuhila', 'Pixie', 'Überkämmt'],
  },
  haircol: { label: 'Haarfarbe', n: HAIRCOLS.length },
  beard: { label: 'Bart', names: ['Keiner', 'Stoppeln', 'Schnauzer', 'Walross', 'Zwirbel', 'Kinnbart', 'Vollbart', 'Rauschebart', 'Ziegenbart', 'Koteletten'] },
  glasses: { label: 'Brille', names: ['Keine', 'Rund', 'Eckig', 'Dicker Rand', 'Katzenauge', 'Sonnenbrille', 'Pilot', 'Lesebrille', 'Flaschenboden'] },
  freckles: { label: 'Sommersprossen', names: ['Keine', 'Ein paar', 'Viele', 'Schönheitsfleck', 'Lachfältchen'] },
  cloth: { label: 'Kleidung', names: ['T-Shirt', 'Ringelshirt', 'Hoodie', 'Jacke', 'Hemd', 'Kleid', 'Latzhose', 'Anzug', 'Strickpulli', 'Trikot', 'Regenjacke', 'Blumenkleid'] },
  clothcol: { label: 'Farbe', n: CLOTHCOLS.length },
  acc: { label: 'Accessoire', names: ['Nichts', 'Ohrring', 'Mütze', 'Cap', 'Blume', 'Stirnband', 'Kopfhörer', 'Schleife', 'Schal', 'Krone', 'Fliege', 'Goldkette', 'Partyhut', 'Kochmütze'] },
} as const
export type OptKey = keyof typeof OPT
export const OPT_KEYS = Object.keys(OPT) as OptKey[]
export const count = (k: OptKey) => { const o = OPT[k] as { n?: number; names?: readonly string[] }; return o.n ?? o.names!.length }

/** Quatsch-Regler, 0 bis 10, Mitte 5 */
export const SLIDERS = {
  head: ['Kopfgröße', 'Erbse', 'Zeppelin'], hand: ['Handgröße', 'Puppe', 'Bratpfanne'], ears: ['Ohren', 'Knöpfe', 'Segel'],
  nose: ['Nase', 'Punkt', 'Gurke'], eyes: ['Augen', 'Schlitze', 'Teller'], feet: ['Füße', 'Trippel', 'Flossen'],
} as const
export type SliderKey = keyof typeof SLIDERS
export const SLIDER_KEYS = Object.keys(SLIDERS) as SliderKey[]

/** Nummer eines gezeichneten Vorschlags oder freier Text */
export type Wish = number | string
export interface Figure {
  id: string; name: string
  o: Record<OptKey, number>
  q: Record<SliderKey, number>
  food: Wish; place: Wish; foe: Wish
}
export const DEFAULTS: Record<OptKey, number> = { skin: 1, face: 0, eyes: 0, eyecol: 2, brows: 0, nose: 0, mouth: 0, hair: 5, haircol: 2, beard: 0, glasses: 0, freckles: 0, cloth: 3, clothcol: 0, acc: 0 }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

/** Bringt beliebige (alte, kaputte) Daten in Form, ohne Bekanntes zu verlieren */
export function sanitize(x: unknown): Figure | null {
  if (!x || typeof x !== 'object') return null
  const f = x as Partial<Figure>
  const int = (v: unknown, max: number, d: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max ? v : d)
  const o = {} as Figure['o'], q = {} as Figure['q']
  for (const k of OPT_KEYS) o[k] = int(f.o?.[k], count(k), DEFAULTS[k])
  for (const k of SLIDER_KEYS) q[k] = int(f.q?.[k], 11, 5)
  const wish = (w: unknown): Wish => (typeof w === 'string' && w.trim() ? Array.from(w).slice(0, 28).join('') : int(w, 64, 0))
  return { id: typeof f.id === 'string' && f.id ? f.id : newId(), name: typeof f.name === 'string' ? Array.from(f.name).slice(0, 24).join('') : '', o, q, food: wish(f.food), place: wish(f.place), foe: wish(f.foe) }
}
