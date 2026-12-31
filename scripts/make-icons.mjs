// Zeichnet App-Icons und iOS-Startbilder mit der echten Figur. Braucht Playwright: npm i -g playwright
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
let pw; try { pw = createRequire(import.meta.url)('playwright') } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright') }
const s = await createServer({ server: { port: 5231 }, logLevel: 'error' }); await s.listen()
const b = await pw.chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:5231/lab.html?n=1')
const draw = (w, h, size, dir) => p.evaluate(async ([w, h, size]) => {
  const { drawFigure, Rig, headScale } = await import('/src/figure/figure.ts'), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')
  const g = x.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(size, w * 0.8)); g.addColorStop(0, '#2f6cb4'); g.addColorStop(1, '#174a8c'); x.fillStyle = size === w && w === h ? g : '#174a8c'; x.fillRect(0, 0, w, h)
  const o = { skin: 3, face: 0, eyes: 1, eyecol: 0, brows: 1, nose: 0, mouth: 1, hair: 2, haircol: 7, beard: 0, glasses: 0, freckles: 2, cloth: 1, clothcol: 3, acc: 0 }, f = { id: 'i', name: 'D', o, q: { head: 7, hand: 5, ears: 6, nose: 5, eyes: 6, feet: 5 }, food: 0, place: 0, foe: 0 }
  const r = new Rig(f), q = r.idle(1); q.blink = 0; q.lx = -0.15; q.ly = 0; q.mood = 'happy'; q.headRot = -0.07; const k = size / 350 / (headScale(f) / 0.86); x.lineJoin = x.lineCap = 'round'; x.translate(w / 2 - size * 0.07, h / 2 + (w === h ? size * 0.27 : 0)); x.scale(k, k); q.hands[1] = { ...q.hands[1], x: 124, y: -26 }; drawFigure(x, f, q, 1)
  return c.toDataURL('image/png').split(',')[1]
}, [w, h, size])
mkdirSync('public/icons', { recursive: true }); mkdirSync('public/splash', { recursive: true })
const put = async (n, ...a) => writeFileSync('public/' + n, Buffer.from(await draw(...a), 'base64'))
await put('icons/icon-512.png', 512, 512, 512); await put('icons/icon-192.png', 192, 192, 192); await put('icons/apple-touch-icon.png', 180, 180, 180); await put('icons/icon-1024.png', 1024, 1024, 1024)
await put('icons/maskable-512.png', 512, 512, 400); await put('icons/boot.png', 400, 400, 340)
const D = [[375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3], [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1194, 2], [1024, 1366, 2]]
let html = ''; for (const [w, h, d] of D) { const n = `splash/${w * d}x${h * d}.png`; await put(n, w * d, h * d, Math.min(300, w * 0.66) * d); html += `<link rel="apple-touch-startup-image" media="(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:${d}) and (orientation:portrait)" href="./${n}">\n` }
writeFileSync('scripts/splash.html', html); await b.close(); await s.close()
