import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
const splash = { name: 'splash', transformIndexHtml: h => h.replace('<!--splash-->', existsSync('scripts/splash.html') ? readFileSync('scripts/splash.html', 'utf8') : '') }
export default defineConfig({
  base: './', plugins: [splash], define: { __VERSION__: JSON.stringify(JSON.parse(readFileSync('./package.json', 'utf8')).version) },
  build: { target: 'es2021', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
})
