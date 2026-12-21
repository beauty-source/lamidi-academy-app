// Lädt Bilder und PDFs beim Bauen herunter (Quelle: bisherige Academy-Seite).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
const list = JSON.parse(readFileSync(new URL('./assets.json', import.meta.url)))
mkdirSync('public/img', { recursive: true }); mkdirSync('public/pdf', { recursive: true })
const jobs = [...Object.entries(list.img).map(([f, u]) => ['public/img/' + f, u]), ...Object.entries(list.pdf).map(([f, u]) => ['public/pdf/' + f, u])]
let ok = 0
await Promise.all(jobs.map(async ([path, url]) => {
  if (existsSync(path)) { ok++; return }
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); writeFileSync(path, Buffer.from(await r.arrayBuffer())); ok++; return } catch (e) { if (i === 2) console.warn('Fehlt:', url, e.message) }
  }
}))
console.log(`Assets: ${ok}/${jobs.length}`)
