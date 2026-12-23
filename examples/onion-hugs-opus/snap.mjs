// Test frames: node snap.mjs <outDir> <t1> <t2> ...   (or "shots" to grab the middle of every shot)
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'
const [out, ...ts] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=angle', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
page.on('pageerror', (e) => { console.log('pageerror:', e.stack); process.exit(1) })   // fail at once, don't sit in the timeout
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text()) })
await page.goto('file://' + path.resolve('index.html'))
await page.waitForFunction(() => typeof window.render === 'function', null, { timeout: 60000 })
let times = ts.map(Number)
if (ts[0] === 'shots') times = await page.evaluate(() => window.TL.shots.map((s) => +(s.start + (s.end - s.start) * 0.55).toFixed(2)))
for (const t of times) {
  const t0 = Date.now()
  const id = await page.evaluate((t) => window.render(t), t)
  const f = path.join(out, `t${t.toFixed(2).padStart(5, '0')}_s${String(id).padStart(2, '0')}.jpg`)
  await page.screenshot({ path: f, type: 'jpeg', quality: 85 })
  console.log(f, Date.now() - t0, 'ms')
}
await browser.close()
