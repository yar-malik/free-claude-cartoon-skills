// node stills.mjs <outDir> t1 t2 ... : renders single frames of index.html for checking
import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'
const [out, ...ts] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=angle', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('page', m.type() + ':', m.text()) })
page.on('pageerror', (e) => console.log('pageerror:', e.message))
await page.goto('file://' + path.resolve('index.html'))
await page.waitForFunction(() => typeof window.render === 'function', null, { timeout: 60000 })
for (const t of ts) {
  const t0 = Date.now()
  await page.evaluate((t) => window.render(t), +t)
  await page.screenshot({ path: path.join(out, `t${(+t).toFixed(2)}.jpg`), type: 'jpeg', quality: 85 })
  console.log(t, Date.now() - t0, 'ms')
}
await browser.close()
