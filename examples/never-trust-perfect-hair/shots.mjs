// Test frames: node shots.mjs out t1 t2 ...  (or no times = middle of every shot)
import path from 'node:path'; import fs from 'node:fs'; import { chromium } from 'playwright'
const [out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
p.on('console', (m) => { if (m.type() === 'error') console.log('page error:', m.text()) })
p.on('pageerror', (e) => console.log('pageerror:', e.message))
await p.goto('file://' + path.resolve('index.html'))
await p.waitForFunction(() => typeof window.render === 'function', null, { timeout: 30000 })
let times = ts.map(Number)
if (!times.length) times = await p.evaluate(() => TL.shots.map((s) => +((s.start + s.end) / 2).toFixed(2)))
for (const t of times) {
  const t0 = Date.now(); await p.evaluate((t) => window.render(t), t)
  await p.screenshot({ path: path.join(out, `t${t.toFixed(2).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 80 })
  console.log(t, Date.now() - t0, 'ms')
}
await b.close()
