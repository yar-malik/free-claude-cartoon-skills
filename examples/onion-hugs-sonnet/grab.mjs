// Frame grabber (crash-proof): node grab.mjs <page.html> <w> <h> <fps> <seconds> <outDir> [worker] [workers]
// Faster: start 3 of them at once (worker 0, 1, 2 of 3) in ONE foreground command and `wait` for all; each takes every 3rd batch.
// Relaunches the browser every BATCH frames and retries a batch if the browser dies. Skips frames that already exist.
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'
const [file, w, h, fps, secs, out, worker = 0, workers = 1] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const n = Math.round(+fps * +secs), BATCH = +workers > 1 ? 60 : 120, t0 = Date.now()
const name = (i) => path.join(out, `frame-${String(i + 1).padStart(5, '0')}.jpg`)
for (let start = 0; start < n; start += BATCH) {
  if ((start / BATCH) % +workers !== +worker) continue
  const end = Math.min(n, start + BATCH)
  for (let attempt = 1; ; attempt++) {
    let browser
    try {
      browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=angle', '--ignore-gpu-blocklist'] })
      const page = await browser.newPage({ viewport: { width: +w, height: +h } })
      page.on('pageerror', (e) => console.log('pageerror:', e.message))
      await page.goto('file://' + path.resolve(file))
      await page.waitForFunction(() => typeof window.render === 'function', null, { timeout: 60000 })
      for (let i = start; i < end; i++) {
        if (fs.existsSync(name(i))) continue
        await page.evaluate((t) => window.render(t), i / +fps)
        const tmp = name(i) + '.part'
        await page.screenshot({ path: tmp, type: 'jpeg', quality: 92 }); fs.renameSync(tmp, name(i))
      }
      await browser.close(); break
    } catch (e) {
      console.log(`batch ${start}-${end} attempt ${attempt} failed: ${e.message.split('\n')[0]}`)
      try { await browser?.close() } catch {}
      if (attempt >= 5) throw e
    }
  }
  console.log(`${end}/${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`)
}
console.log('done', n)
