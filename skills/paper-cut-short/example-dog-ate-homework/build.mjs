// build.mjs: voices (Mac `say`), sound effects + music (ffmpeg / plain maths), the mix, and timeline.js.   node build.mjs
// Edit only CAST, LINES and HOT. Everything below them works for any story.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const CAST = { narr: ['Daniel', 178], kid: ['Junior', 170], plum: ['Moira', 172], cat: ['Kathy', 130], gran: ['Grandma (English (UK))', 170], dog: ['Ralph', 170], head: ['Rocko (English (UK))', 160] }
// pre / post = extra seconds before / after the line. sfx = [name, seconds after the line starts, volume]
const LINES = [
  { who: 'kid', shot: 1, text: 'My dog ate my homework!', post: 0.15, sfx: [['boink', 0, .7], ['paper', .9, .8]] },
  { who: 'plum', shot: 2, text: 'Really? I want to meet him! Tomorrow!', post: 0.2, sfx: [['ding', 0, .7], ['sting', 1.9, .9]] },
  { who: 'narr', shot: 3, text: "Tiny problem. There's no dog.", post: 0.3, sfx: [['slide', 1.0, .6], ['tap', 1.9, .8]] },
  { who: 'narr', shot: 4, text: 'Plan one: the cat.', post: 0.1, sfx: [['pop', .5, 1]] },
  { who: 'cat', shot: 4, text: 'Meow.', post: 0.55, sfx: [['slide', .45, .8], ['tap', .95, 1]] },
  { who: 'narr', shot: 5, text: 'Plan two: Grandma.', post: 0.05, sfx: [['pop', .5, 1]] },
  { who: 'gran', shot: 5, text: 'Woof, dear.', post: 0.45, sfx: [['boink', .1, 1]] },
  { who: 'narr', shot: 6, text: 'Plan three: scissors!', post: 0.35, sfx: [['snip', .1, 1.6], ['snip', .45, 1.6], ['snip', .8, 1.6], ['snip', 1.15, 1.6], ['snip', 1.5, 1.6]] },
  { who: 'narr', shot: 7, text: 'One paper dog. Nobody will notice.', post: 0.2, sfx: [['paper', 0, 1.4], ['pop', .3, 1], ['tada', .5, .8]] },
  { who: 'dog', shot: 8, text: 'Woof!', pre: 0.25, post: 0.55, sfx: [['boink', 0, 1], ['thump', .3, 1], ['up', .35, .6]] },
  { who: 'plum', shot: 9, text: 'Milo. This dog is made of paper.', post: 0.15, sfx: [['sting', .2, .9]] },
  { who: 'kid', shot: 10, text: "Um. Aren't we all?", post: 0.75, sfx: [['whoosh', 1.0, 1], ['paper', 1.05, 1], ['whoosh', 1.85, .8]] },
  { who: 'plum', shot: 11, text: 'That was the homework!', post: 0.3, sfx: [['whoosh', 0, 1], ['ding', .35, 1.1], ['tap', .7, 1]] },
  { who: 'plum', shot: 12, text: 'A plus!', post: 0.8, sfx: [['thump', 0, 1.1], ['tada', .3, 1.2]] },
  { who: 'narr', shot: 13, text: 'But paper dogs eat paper.', post: 0.45, sfx: [['rip', .35, 1.3], ['rip', .95, 1.3], ['rip', 1.5, 1.3], ['pop', 1.95, 1]] },
  { who: 'plum', shot: 14, text: 'Sir, the dog ate it!', post: 0.1, sfx: [['boink', 0, .7]] },
  { who: 'head', shot: 14, text: 'I want to meet him.', post: 0.1, sfx: [['sting', .1, .8]] },
]
const HOT = ['homework', 'meet', 'tomorrow', 'no', 'cat', 'grandma', 'scissors', 'woof', 'paper', 'all', 'plus', 'ate', 'meow', 'problem']
const GAP = 0.09, MUSIC = 0.075, BPM = 118

const run = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 })
const ff = (a) => run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a])
for (const d of ['audio', 'audio/lines', 'audio/sfx']) fs.mkdirSync(d, { recursive: true })
let t = 0
LINES.forEach((L, i) => {
  L.id = 'L' + (i + 1); const f = `audio/lines/${L.id}`, [voice, rate] = CAST[L.who]
  run('say', ['-v', voice, '-r', String(L.rate ?? rate), '-o', f + '.aiff', L.say ?? L.text])
  ff(['-i', f + '.aiff', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-2,aresample=48000', '-ac', '1', f + '.wav'])
  const pcm = run('ffmpeg', ['-v', 'error', '-i', f + '.wav', '-f', 's16le', '-ac', '1', '-ar', '12000', '-']), n = pcm.length / 2, loud = []
  for (let k = 0; k * 1000 < n; k++) { let s = 0, c = 0; for (let j = k * 1000; j < Math.min(n, k * 1000 + 1000); j++, c++) s += (pcm.readInt16LE(j * 2) / 32768) ** 2; loud.push(Math.sqrt(s / c)) }
  const mx = Math.max(...loud); L.loud = loud.map((v) => +(v / mx).toFixed(2))    // mouth opening, 12 a second
  L.dur = +(n / 12000).toFixed(3); t += L.pre ?? 0; L.start = +t.toFixed(3); t += L.dur + (L.post ?? 0) + GAP
})
const TOTAL = +(t + 0.25).toFixed(3), shots = []
for (const L of LINES) if (!shots.some((s) => s.n === L.shot)) shots.push({ n: L.shot, start: shots.length ? +(L.start - (L.pre ?? 0)).toFixed(3) : 0 })
shots.forEach((s, i) => { s.end = shots[i + 1]?.start ?? TOTAL; s.dur = +(s.end - s.start).toFixed(3) })
// captions: pages of 1-3 words, new page after . ! ?
const pages = []
for (const L of LINES) {
  const ws = L.text.split(' '), wt = ws.map((w) => w.length + 2), sum = wt.reduce((a, b) => a + b); let acc = L.start, cur = null
  ws.forEach((w, i) => { const d = L.dur * wt[i] / sum; if (!cur || cur.words.length >= 3 || (cur.words.map((q) => q.w).join(' ') + w).length > 15 || /[.!?]$/.test(ws[i - 1])) pages.push(cur = { start: +acc.toFixed(3), words: [], line: L.id }); cur.words.push({ w, hot: HOT.includes(w.toLowerCase().replace(/[^a-z0-9']/g, '')) ? 1 : 0 }); acc += d; cur.end = +acc.toFixed(3) })
}
pages.forEach((p, i) => { const nx = pages[i + 1]?.start ?? TOTAL; if (nx - p.end < 0.4) p.end = nx })
// sounds, all made here
const E = (x, d) => ['-f', 'lavfi', '-i', `aevalsrc=${x}:d=${d}:s=48000`], N = (d, f, c = 'pink') => ['-f', 'lavfi', '-i', `anoisesrc=d=${d}:c=${c}:a=0.8:r=48000`, '-af', f]
const SFX = {
  pop: E('0.7*sin(2*PI*(420*t+2600*t*t))*exp(-22*t)', .16), boink: E('0.7*sin(2*PI*(650*t-900*t*t))*exp(-7*t)', .35), tap: E('0.8*sin(2*PI*1500*t)*exp(-70*t)+0.4*sin(2*PI*700*t)*exp(-45*t)', .12), thump: E('0.95*sin(2*PI*(130*t-90*t*t))*exp(-12*t)', .35),
  slide: E('0.45*sin(2*PI*(1500*t-1000*t*t))*(1-exp(-40*t))*(1-t/0.65)', .65), up: E('0.45*sin(2*PI*(400*t+900*t*t))*(1-exp(-40*t))*(1-t/0.5)', .5), ding: E('0.5*(sin(2*PI*1568*t)+0.5*sin(2*PI*3136*t))*exp(-5*t)', .9), sting: E('0.22*(sin(2*PI*196*t)+sin(2*PI*233*t)+sin(2*PI*294*t)+sin(2*PI*370*t))*exp(-1.8*t)*(1-exp(-60*t))', 1.6),
  tada: E('0.2*(sin(2*PI*523*t)+sin(2*PI*659*t)+sin(2*PI*784*t)+sin(2*PI*1047*t))*exp(-2.2*t)*(1-exp(-50*t))', 1.3), whoosh: N(.32, 'bandpass=f=1300:width_type=h:w=1500,afade=t=in:d=0.13,afade=t=out:st=0.13:d=0.19'), paper: N(.28, 'highpass=f=2600,tremolo=f=34:d=0.9,afade=t=in:d=0.03,afade=t=out:st=0.08:d=0.2', 'white'), rip: N(.5, 'highpass=f=1500,tremolo=f=70:d=0.95,afade=t=out:st=0.3:d=0.2', 'white'), snip: N(.09, 'highpass=f=3800,afade=t=out:d=0.09', 'white'),
}
for (const k in SFX) ff([...SFX[k], '-ac', '1', `audio/sfx/${k}.wav`])
const ev = shots.slice(1).map((s) => ['paper', s.start - 0.08, 0.5])
for (const L of LINES) for (const [n, d, v = 1] of L.sfx ?? []) { if (!SFX[n]) throw new Error('no sound called ' + n); ev.push([n, L.start + d, v]) }
{ // plucked, playful loop
  const SR = 48000, M = Math.ceil(TOTAL * SR), out = new Float32Array(M), step = 60 / BPM / 2, ch = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], pat = [0, -1, 2, 3, -1, 2, 1, 3]; let sd = 7; const rnd = () => ((sd = sd * 16807 % 2147483647) / 2147483647) * 2 - 1
  const pluck = (m, at, v, len) => { const P = Math.round(SR / (440 * 2 ** ((m - 69) / 12))), b = Float32Array.from({ length: P }, rnd), s0 = Math.round(at * SR); for (let i = 0, p = 0; i < Math.min(M - s0, len * SR); i++) { const q = (p + 1) % P; out[s0 + i] += b[p] * v; b[p] = .498 * (b[p] + b[q]); p = q } }
  for (let k = 0; k * step < TOTAL; k++) { const c = ch[Math.floor(k / 8) % 4]; if (pat[k % 8] >= 0) pluck(c[pat[k % 8]], k * step, .55, .6); if (k % 4 === 0) pluck(c[0] - 24, k * step, .9, .7) }
  let mx = 1e-6; for (const v of out) mx = Math.max(mx, Math.abs(v)); const b = Buffer.alloc(M * 2); out.forEach((v, i) => b.writeInt16LE(Math.round(v / mx * 29000), i * 2)); fs.writeFileSync('audio/music.pcm', b); ff(['-f', 's16le', '-ar', '48000', '-ac', '1', '-i', 'audio/music.pcm', 'audio/music.wav'])
}
const inp = [], fl = []; let n = 0; const add = (f, at, v) => { inp.push('-i', f); fl.push(`[${n}:a]aresample=48000,volume=${v},adelay=${Math.max(0, Math.round(at * 1000))}:all=1[a${n}]`); n++ }
for (const L of LINES) add(`audio/lines/${L.id}.wav`, L.start, 1); for (const [k, at, v] of ev) add(`audio/sfx/${k}.wav`, at, (0.42 * v).toFixed(3)); add('audio/music.wav', 0, MUSIC)
fl.push(`${fl.map((_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0:duration=longest,atrim=0:${TOTAL},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[o]`)
fs.writeFileSync('audio/mix.filter', fl.join(';\n')); ff([...inp, '-/filter_complex', 'audio/mix.filter', '-map', '[o]', '-ac', '2', 'audio/mix.wav'])
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ total: TOTAL, shots, lines: LINES, pages }) + '\n')
console.log('total', TOTAL, 's'); for (const s of shots) console.log(`shot ${s.n}: ${s.start.toFixed(2)}-${s.end.toFixed(2)} (${s.dur.toFixed(2)} s)`)
