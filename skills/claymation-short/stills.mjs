// node stills.mjs <outDir> t1 t2 ...   : render chosen times to <outDir>/s-<t>.jpg in one browser session
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'
const [out, ...ts] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=angle', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
p.on('pageerror', (e) => console.log('pageerror:', e.message))
p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()) })
await p.goto('file://' + path.resolve('index.html'))
await p.waitForFunction(() => typeof window.render === 'function', null, { timeout: 60000 })
for (const t of ts) { await p.evaluate((t) => window.render(t), +t); await p.screenshot({ path: `${out}/s-${(+t).toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }) }
await b.close(); console.log('ok', ts.length)
