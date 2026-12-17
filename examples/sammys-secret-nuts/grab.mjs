// Frame grabber: node grab.mjs <page.html> <width> <height> <fps> <seconds> <outDir> [fromFrame] [toFrame]
// Opens the page, calls window.render(t) for every frame (t = seconds) and saves frame-00001.jpg ... into outDir.
// The page must define window.render(t) (it may return a Promise) and draw its whole picture for time t.
// Needs Playwright once: npm i playwright && npx playwright install chromium
// Then: ffmpeg -framerate <fps> -i outDir/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -shortest short.mp4
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'
const [file, w, h, fps, secs, out, from, to] = process.argv.slice(2)
if (!out) { console.error('usage: node grab.mjs <page.html> <width> <height> <fps> <seconds> <outDir>'); process.exit(1) }
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=angle', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: +w, height: +h } })
page.on('console', (m) => { if (m.type() === 'error') console.log('page error:', m.text()) })
await page.goto('file://' + path.resolve(file))
await page.waitForFunction(() => typeof window.render === 'function', null, { timeout: 30000 })
const n = Math.round(+fps * +secs), t0 = Date.now()
const i0 = from ? +from : 0, i1 = to ? Math.min(+to, n) : n
for (let i = i0; i < i1; i++) {
  await page.evaluate((t) => window.render(t), i / +fps)
  await page.screenshot({ path: path.join(out, `frame-${String(i + 1).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 })
  if ((i + 1) % 100 === 0) console.log(`${i + 1}/${n} frames`)
}
await browser.close()
console.log('frames:', n, 'in', ((Date.now() - t0) / 1000).toFixed(0), 's')
