// build.mjs: makes the narrator lines, the sound effects, audio/mix.wav and timeline.js.
// Run: node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.dirname(new URL(import.meta.url).pathname)
const A = path.join(ROOT, 'audio')
fs.mkdirSync(path.join(A, 'lines'), { recursive: true })
fs.mkdirSync(path.join(A, 'sfx'), { recursive: true })

const NARR = { v: 'Daniel', r: 218 }
const LUSTIG = { v: 'Reed (English (UK))', r: 175 }

// One line per shot. sfx: [type, offset seconds from shot start]
const SHOTS = [
  { id: 'hook',      text: 'In 1925, a man sold the Eiffel Tower.', sfx: [['boom', 0]] },
  { id: 'smirk',     text: "He didn't own it.", hold: 0.2, sfx: [] },
  { id: 'paper',     text: 'Victor Lustig read the tower was in disrepair, and costly to repaint.', sfx: [['rustle', 0.1]] },
  { id: 'forger',    text: 'So he had a forger make fake government paper.', sfx: [['stamp', 1.2]] },
  { id: 'official',  text: 'Then he posed as Deputy Director-General of the Ministry of Posts and Telegraphs.', sfx: [] },
  { id: 'hotel',     text: 'At an expensive hotel, he met a few scrap metal dealers.', sfx: [] },
  { id: 'honest',    text: 'Honest businessmen.', voice: LUSTIG, sfx: [] },
  { id: 'scrap',     text: 'The government, he said, wished to sell the tower. For scrap.', sfx: [['boomSoft', 'For']] },
  { id: 'mark',      text: 'He picked his mark: André Poisson.', sfx: [['whoosh', 'André']] },
  { id: 'poisson',   text: 'Insecure, and eager to rise in Paris business.', hold: 0.15, sfx: [] },
  { id: 'bribe',     text: 'Lustig played a corrupt official, so Poisson paid him a bribe too.', sfx: [['clink', 'bribe']] },
  { id: 'austria',   text: 'He left with about seventy thousand francs, and fled to Austria.', sfx: [['coins', 0.3]] },
  { id: 'ashamed',   text: 'He bet Poisson was too ashamed to tell the police. The papers said nothing.', sfx: [['rustle', 'papers']] },
  { id: 'twist',     text: 'So Lustig came back to Paris, and tried to sell it again.', sfx: [['boom', 'again']] },
  { id: 'police',    text: 'This time, the police were told. He fled to America.', sfx: [['whistle', 0.2]] },
  { id: 'alcatraz',  text: 'He ended up on Alcatraz, for counterfeiting.', sfx: [['boomSoft', 0], ['clank', 'counterfeiting']] },
  { id: 'cert',      text: 'His death certificate listed his job as apprentice salesman. And counterfeiter.', sfx: [['stamp', 'And']] },
  { id: 'end',       text: 'The man who sold the Eiffel Tower.', sfx: [['boomSoft', 0]] },
]
const GAP = 0.1 // pause between lines (s), under 0.3

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
const dur = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim()
const ff = (args) => run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args])

// ---- narrator lines
const SR = 44100
let t = 0
const lines = []
SHOTS.forEach((s, i) => {
  const voice = s.voice || NARR
  const raw = path.join(A, 'lines', `l${i}.aiff`), out = path.join(A, 'lines', `l${i}.wav`)
  // say reads "1925" as "nineteen twenty-five" itself.
  run('say', ['-v', voice.v, '-r', String(voice.r), '-o', raw, s.text])
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse'
  ff(['-i', raw, '-af', trim + ',aresample=' + SR, '-ac', '1', out])
  const d = dur(out)
  // word timings: share the line by letters, with extra weight after punctuation
  const words = s.text.split(/\s+/)
  const weights = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[,.:!?]$/.test(w) ? 4 : 0) + (/\d{4}/.test(w) ? 10 : 0))
  const sum = weights.reduce((a, b) => a + b, 0)
  let wt = t
  const wl = words.map((w, k) => { const a = wt; wt += (weights[k] / sum) * d; return { w, start: +a.toFixed(3), end: +wt.toFixed(3) } })
  lines.push({ i, id: s.id, text: s.text, start: +t.toFixed(3), end: +(t + d).toFixed(3), file: out, words: wl, speaker: s.voice ? 'lustig' : 'narrator' })
  t += d + GAP + (s.hold || 0)
})
const TOTAL = +(t - GAP + 0.6).toFixed(3) // short tail after the last line

const shots = lines.map((l, k) => ({ id: l.id, start: k === 0 ? 0 : l.start - GAP / 2, end: k === lines.length - 1 ? TOTAL : lines[k + 1].start - GAP / 2 }))
shots.forEach((s) => { s.start = +s.start.toFixed(3); s.end = +s.end.toFixed(3) })

// ---- sound events
const events = []
SHOTS.forEach((s, k) => {
  if (k > 0) events.push({ type: 'whoosh', t: Math.max(0, shots[k].start - 0.12) })
  for (const [type, off] of s.sfx) {
    let at
    if (typeof off === 'number') at = shots[k].start + off
    else { const w = lines[k].words.find((x) => x.w.replace(/[^\p{L}]/gu, '').toLowerCase().startsWith(off.toLowerCase())); at = w ? w.start : lines[k].start }
    events.push({ type, t: +at.toFixed(3) })
  }
})

// ---- sound effects made with ffmpeg (no downloads)
const S = (n) => path.join(A, 'sfx', n + '.wav')
const gen = (name, expr, d, extra = '') => ff(['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=${SR}:d=${d}`, ...(extra ? ['-af', extra] : []), '-ac', '1', S(name)])
gen('boom', '0.9*sin(2*PI*(70-40*t)*t)*exp(-2.6*t)+0.3*sin(2*PI*35*t)*exp(-1.5*t)', 2.2, 'lowpass=f=300')
gen('boomSoft', '0.6*sin(2*PI*(60-25*t)*t)*exp(-3*t)', 1.4, 'lowpass=f=250')
gen('stamp', '0.9*sin(2*PI*95*t)*exp(-18*t)+0.5*(random(0)*2-1)*exp(-40*t)', 0.4, 'lowpass=f=1200')
gen('clank', '0.5*(sin(2*PI*420*t)+0.6*sin(2*PI*1130*t)+0.4*sin(2*PI*2210*t))*exp(-6*t)+0.4*(random(0)*2-1)*exp(-50*t)', 1.2)
gen('clink', '0.35*(sin(2*PI*3150*t)+0.7*sin(2*PI*4720*t)+0.4*sin(2*PI*6100*t))*exp(-22*t)', 0.6)
// several coins: three clinks offset
gen('coins', '0.3*(sin(2*PI*3300*t)+0.6*sin(2*PI*5050*t))*(exp(-25*t)+ gt(t,0.12)*exp(-25*(t-0.12)) + gt(t,0.21)*exp(-28*(t-0.21)) + gt(t,0.33)*exp(-30*(t-0.33)))', 0.9)
gen('whistle', '0.25*sin(2*PI*(2600+120*sin(2*PI*28*t))*t)*lt(t,0.7)*(1-exp(-40*t))', 0.8, 'afade=t=out:st=0.55:d=0.2')
gen('whoosh', '(random(0)*2-1)*sin(PI*t/0.35)*0.6', 0.35, 'bandpass=f=900:w=1500,highpass=f=250')
gen('rustle', '(random(0)*2-1)*0.5*(0.5+0.5*sin(2*PI*17*t)*sin(2*PI*5*t))*sin(PI*t/0.6)', 0.6, 'highpass=f=1800,lowpass=f=7000')
// bed: low drone + soft tick-tock, quiet
ff(['-f', 'lavfi', '-i', `aevalsrc='0.22*sin(2*PI*55*t)*(0.7+0.3*sin(2*PI*0.2*t))+0.12*sin(2*PI*82.4*t)+0.06*sin(2*PI*110.2*t)*(0.5+0.5*sin(2*PI*0.13*t))+0.35*sin(2*PI*(1700-500*(mod(floor(t*2),2)))*t)*exp(-90*mod(t,0.5))':s=${SR}:d=${TOTAL}`,
  '-af', `lowpass=f=2500,afade=t=in:d=0.5,afade=t=out:st=${TOTAL - 0.8}:d=0.8`, '-ac', '1', S('bed')])

// ---- mix
const VOL = { boom: 0.9, boomSoft: 0.7, stamp: 0.8, clank: 0.55, clink: 0.6, coins: 0.6, whistle: 0.35, whoosh: 0.35, rustle: 0.5 }
const inputs = [], filters = [], labels = []
lines.forEach((l, k) => { inputs.push('-i', l.file); filters.push(`[${k}]adelay=${Math.round(l.start * 1000)}:all=1,volume=1.0[n${k}]`); labels.push(`[n${k}]`) })
events.forEach((e, k) => { const idx = lines.length + k; inputs.push('-i', S(e.type)); filters.push(`[${idx}]adelay=${Math.round(e.t * 1000)}:all=1,volume=${VOL[e.type]}[e${k}]`); labels.push(`[e${k}]`) })
const bedIdx = lines.length + events.length
inputs.push('-i', S('bed')); filters.push(`[${bedIdx}]volume=0.18[bed]`); labels.push('[bed]')
filters.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest,atrim=0:${TOTAL},alimiter=limit=0.9,loudnorm=I=-14:TP=-1.5:LRA=11[out]`)
ff([...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-ar', String(SR), '-ac', '2', path.join(A, 'mix.wav')])

// ---- timeline.js
const tl = { total: TOTAL, lines: lines.map(({ file, ...rest }) => rest), shots, events }
fs.writeFileSync(path.join(ROOT, 'timeline.js'), 'window.TL = ' + JSON.stringify(tl, null, 1) + ';\n')
console.log('total', TOTAL, 's')
shots.forEach((s) => console.log(s.id.padEnd(10), s.start.toFixed(2), '→', s.end.toFixed(2), (s.end - s.start).toFixed(2)))
