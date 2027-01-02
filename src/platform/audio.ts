/** Alle Töne werden berechnet, es gibt keine Audiodateien. */
import { save } from './storage.ts'
import { isActive, onActive } from './lifecycle.ts'
let ac: AudioContext | null = null, master: GainNode, mus: GainNode, noiseBuf: AudioBuffer, held = false
function init() {
  if (ac) return ac
  const A = window.AudioContext ?? (window as any).webkitAudioContext; if (!A) return null
  try { ac = new A() } catch { return null }
  const cmp = ac.createDynamicsCompressor(); cmp.connect(ac.destination); master = ac.createGain(); master.gain.value = 0.5; master.connect(cmp); mus = ac.createGain(); mus.gain.value = 0.34; mus.connect(master)
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return ac
}
const should = () => save.settings.sound && isActive() && !held
export function sync() { if (!ac) return; if (should()) ac.resume().catch(() => {}); else ac.suspend().catch(() => {}) }
/** Spiel pausiert: auch der Ton hält an */
export function hold(h: boolean) { held = h; sync() }
onActive(() => sync())
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => { if (save.settings.sound) { init(); sync() } }, { passive: true })

function tone(f0: number, f1: number, dur: number, type: OscillatorType = 'triangle', vol = 0.3, at = 0, out?: AudioNode) {
  if (!ac) return; const t = Math.max(ac.currentTime + at, ac.currentTime), o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur)
  o.connect(g).connect(out ?? master); o.start(t); o.stop(t + dur + 0.02)
}
function hiss(dur: number, freq: number, vol = 0.25, at = 0, q = 1, out?: AudioNode) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(out ?? master); s.start(t, Math.random() * 0.2); s.stop(t + dur)
}
const S = {
  tap: () => tone(520, 640, 0.06, 'triangle', 0.16), pop: () => tone(300, 760, 0.09, 'sine', 0.3),
  dice: () => [0, 0.06, 0.13].forEach((a, i) => { hiss(0.04, 1800 + i * 500, 0.3, a, 3); tone(300 + i * 90, 260, 0.05, 'square', 0.05, a) }),
  collect: (n = 0) => { const f = 620 * Math.pow(2, [0, 2, 4, 7, 9, 12][n % 6] / 12); tone(f, f, 0.12, 'triangle', 0.26); tone(f * 2, f * 2, 0.16, 'sine', 0.12, 0.05) },
  fling: () => { tone(170, 620, 0.16, 'sawtooth', 0.09); hiss(0.2, 1100, 0.22) }, grab: () => { tone(230, 140, 0.09, 'square', 0.1); hiss(0.05, 900, 0.3) },
  jump: () => tone(260, 640, 0.16, 'triangle', 0.24), duck: () => tone(380, 170, 0.12, 'triangle', 0.22), land: () => { tone(130, 70, 0.09, 'sine', 0.35); hiss(0.05, 500, 0.15) },
  hit: () => { tone(320, 70, 0.3, 'square', 0.13); hiss(0.16, 700, 0.4) }, fall: () => tone(720, 130, 0.6, 'triangle', 0.2),
  yum: () => { [0, 0.09, 0.18].forEach(a => { hiss(0.05, 1500, 0.34, a, 2); tone(180, 130, 0.06, 'square', 0.07, a) }); tone(620, 930, 0.18, 'triangle', 0.22, 0.28) },
  warn: () => { tone(440, 440, 0.1, 'square', 0.08); tone(440, 440, 0.1, 'square', 0.08, 0.16) }, count: () => tone(440, 440, 0.12, 'triangle', 0.25), go: () => tone(880, 880, 0.26, 'triangle', 0.28),
  win: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.22, 'triangle', 0.26, i * 0.11)), lose: () => [0, -1, -2, -5].forEach((n, i) => tone(330 * 2 ** (n / 12), 322 * 2 ** (n / 12), 0.28, 'triangle', 0.24, i * 0.2)),
}
export type Sfx = keyof typeof S
export function sfx(k: Sfx, n?: number) { if (ac && should()) (S[k] as (n?: number) => void)(n) }

/* Kleine Begleitband: Zupfbass, Klimpern, Besen */
const SONG: Record<string, { bpm: number; root: number; bass: number[]; mel: (number | null)[]; swing: number }> = {
  climb: { bpm: 104, root: 98, bass: [0, 7, 3, 7, 5, 0, 7, 10], mel: [12, null, 15, null, 19, null, 15, 17, null, 12, null, 10, 12, null, null, null, 17, null, 15, null, 12, null, 10, 7, null, 10, null, 12, null, null, null, null], swing: 0.16 },
  catch: { bpm: 120, root: 110, bass: [0, 4, 7, 4, 5, 9, 7, 4], mel: [16, null, null, 19, null, 16, 12, null, 14, null, null, 17, null, 14, null, null, 19, null, 21, null, 19, null, 16, null, 14, 12, null, null, null, null, null, null], swing: 0.1 },
  hop: { bpm: 126, root: 116, bass: [0, 7, 12, 7, 5, 9, 7, 2], mel: [12, null, 16, null, 19, null, null, 16, 21, null, 19, null, 16, null, null, null, 14, null, 17, null, 21, null, null, 17, 19, null, 16, null, 12, null, null, null], swing: 0.12 },
  run: { bpm: 138, root: 104, bass: [0, 0, 7, 7, 5, 5, 3, 7], mel: [12, null, 12, 15, null, 12, null, 10, null, 7, null, 10, 12, null, null, null, 15, null, 15, 17, null, 15, null, 12, null, 10, null, 7, 12, null, null, null], swing: 0 },
}
let timer = 0
export function music(id: string | null) {
  clearInterval(timer); timer = 0; if (!id || !SONG[id]) return
  const s = SONG[id], st = 60 / s.bpm / 2; let i = 0, next = 0
  timer = window.setInterval(() => {
    if (!ac || ac.state !== 'running') { next = 0; return }
    if (!next || next < ac.currentTime - 0.3) next = ac.currentTime + 0.06
    while (next < ac.currentTime + 0.2) {
      const a = next - ac.currentTime + (i % 2 ? s.swing * st : 0)
      if (i % 2 === 0) { const f = s.root * 2 ** (s.bass[(i / 2) % 8] / 12); tone(f, f * 0.99, 0.24, 'triangle', 0.5, a, mus) }
      const m = s.mel[i % 32]; if (m !== null && Math.floor(i / 32) % 4 !== 3) { const f = s.root * 2 * 2 ** (m / 12); tone(f, f, 0.2, 'triangle', 0.24, a, mus); tone(f * 3, f * 3, 0.05, 'sine', 0.07, a, mus) }
      hiss(0.03, i % 4 === 2 ? 2600 : 6500, i % 4 === 2 ? 0.26 : 0.1, a, 0.8, mus); next += st; i++
    }
  }, 60)
}
