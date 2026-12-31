// Schreibt dist/sw.js mit der vollständigen Dateiliste. Speicherstände fasst der Service Worker nie an.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
const walk = d => readdirSync(d).flatMap(n => { const p = d + '/' + n; return statSync(p).isDirectory() ? walk(p) : [p] })
const files = walk('dist').filter(f => !/dist\/(sw\.js|splash\/)|\.map$|icon-1024/.test(f)).sort(), hash = createHash('sha256'); files.forEach(f => hash.update(f).update(readFileSync(f)))
const v = hash.digest('hex').slice(0, 10), list = files.map(f => './' + f.slice(5))
writeFileSync('dist/sw.js', `const V='dickkopf-${v}',F=${JSON.stringify(list)}
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))))
self.addEventListener('message',e=>{if(e.data==='aktivieren')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dickkopf-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
e.respondWith(caches.open(V).then(c=>r.mode==='navigate'?c.match('./index.html'):c.match(r,{ignoreSearch:true})).then(h=>h||fetch(r)))})
`); console.log(`sw.js: ${list.length} Dateien, ${(files.reduce((a, f) => a + statSync(f).size, 0) / 1024).toFixed(0)} KB, ${v}`)
