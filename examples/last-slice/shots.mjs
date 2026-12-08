// shots.mjs: node shots.mjs <outDir> [t1 t2 ...]  -> PNG test frames at given times (default: middle of each shot)
import path from 'node:path'; import fs from 'node:fs'; import { chromium } from 'playwright'
const [out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
p.on('console', (m) => { if (m.type() === 'error') console.log('page error:', m.text()) }); p.on('pageerror', (e) => console.log('pageerror', e.message))
await p.goto('file://' + path.resolve('index.html')); await p.waitForFunction(() => typeof window.render === 'function')
const times = ts.length ? ts.map(Number) : await p.evaluate(() => TIMELINE.shots.map((s) => +((s.start + s.end) / 2).toFixed(2)))
for (const t of times) { await p.evaluate((t) => window.render(t), t); await p.screenshot({ path: path.join(out, `t${t.toFixed(2).padStart(6, '0')}.png`) }) }
await b.close(); console.log(times.join(' '))
