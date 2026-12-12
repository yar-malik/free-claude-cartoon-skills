// voices -> timing -> sound effects + beat -> audio/mix.wav + timeline.js
import { execFileSync as run } from 'node:child_process'
import fs from 'node:fs'
const SR = 48000
fs.mkdirSync('audio', { recursive: true })
const V = {
  nar: ['Daniel', 218, 1], benny: ['Reed (English (US))', 200, 1.1], boss: ['Ralph', 192, 0.9],
  cop: ['Rocko (English (US))', 194, 1], gran: ['Grandma (English (US))', 192, 1.06],
}
// caption chunks split by |, key word marked with *
const SH = [
  ['drive', 'nar', '*Benny| stole the| *fastest car| in town,', 0, 0.02],
  ['bills', 'nar', 'and made| *four *dollars.', 0, 0.16],
  ['wallet', 'nar', 'That morning,| all he had| in his wallet| was a *moth.', 0.04, 0.24],
  ['boss', 'boss', 'First *mission,| kid.', 0.06, 0.08],
  ['hero', 'boss', 'Steal the| *fastest car| in town!', 0.02, 0.22],
  ['easy', 'benny', 'Fastest car?| Easy *money!', 0.1, 0.22],
  ['launch', 'nar', 'He hit| the *gas.| *One star.', 0.16, 0.14],
  ['donut', 'nar', 'He hit a| *donut stand.| *Two stars.', 0.02, 0.14],
  ['cop', 'cop', 'Hey!| My *breakfast!', 0.1, 0.14],
  ['jump', 'nar', 'Then he jumped| the *pier.| *Four stars!', 0.04, 0.16],
  ['jail', 'benny', "Oh no!| I'm going| to *jail!", 0.08, 0.2],
  ['twist', 'gran', '*Faster,| dear!', 0.24, 0.24],
  ['rating', 'gran', 'Best *taxi| ever.| *Five stars!', 0.04, 0.2],
  ['bingo', 'cop', '*Grandma?| You’re early| for *bingo!', 0.08, 0.14],
  ['cash', 'gran', 'Keep the| *change,| sweetie.', 0.08, 0.24],
  ['loop', 'nar', 'And *that’s how...', 0.1, 0.06],
]
const readWav = (f) => { const b = fs.readFileSync(f); let p = 12; while (b.toString('ascii', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4)
  const n = Math.min(b.readUInt32LE(p + 4), b.length - p - 8) >> 1, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = b.readInt16LE(p + 8 + i * 2) / 32768; return o }
function speak(id, who, text) {
  const [v, r, pitch] = V[who]
  run('say', ['-v', v, '-r', String(r), '-o', `audio/${id}.aiff`, text])
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB'
  run('ffmpeg', ['-y', '-v', 'error', '-i', `audio/${id}.aiff`, '-af', `aresample=${SR},asetrate=${Math.round(SR * pitch)},aresample=${SR},${trim},areverse,${trim},areverse,loudnorm=I=-16:TP=-2,aresample=${SR}`, '-ac', '1', '-c:a', 'pcm_s16le', `audio/${id}.wav`])
  return readWav(`audio/${id}.wav`)
}
const clean = (s) => s.replace(/[*|]/g, '').replace(/’/g, "'")
let t = 0; const shots = [], lines = [], words = [], voiceAt = []
// line one is one sentence cut over two shots: say it in one breath, cut at the measured comma
for (let i = 0; i < SH.length; i++) {
  const [name, who, txt, pre, post] = SH[i]
  const a = speak(name, who, clean(txt)), dur = a.length / SR
  const start = t, ls = t + pre
  voiceAt.push([a, ls, who])
  const ch = txt.split('|'), cum = [0]
  for (let k = 1; k < ch.length; k++) cum.push(speak('tmp', who, clean(ch.slice(0, k).join(' ')).replace(/[,.!?]+$/, '')).length / SR)
  const L = cum.map((c) => Math.min(c * 0.97, dur - 0.1))
  ch.forEach((c, k) => words.push({ a: +(ls + L[k]).toFixed(3), b: +(k < ch.length - 1 ? ls + L[k + 1] : ls + dur + Math.min(post, 0.12)).toFixed(3), text: c.trim(), who }))
  t = Math.round((ls + dur + post) * 30) / 30
  lines.push({ who, a: +ls.toFixed(3), b: +(ls + dur).toFixed(3), text: clean(txt) })
  shots.push({ name, a: +start.toFixed(4), b: +t.toFixed(4) })
}
const TOTAL = t, N = Math.ceil(TOTAL * SR)
const S = Object.fromEntries(shots.map((s) => [s.name, s])), Ln = Object.fromEntries(SH.map((s, i) => [s[0], lines[i]]))
const W = (shot, k) => words.filter((w) => w.a >= S[shot].a - 0.001 && w.a < S[shot].b)[k].a
// ---- events shared with the picture
const ev = {
  star1: W('launch', 2), crash: W('donut', 1), star2: W('donut', 2), bonk: S.cop.a + 0.5, star3: W('cop', 1),
  land: S.jail.a, star4: W('jump', 2), pop: S.twist.a, star5: W('rating', 2), flip: W('rating', 0), cash: W('cash', 1), shades: S.easy.a + 0.12, bills: W('bills', 1),
}
// mouth envelopes, 30 fps
const env = {}
for (const [a, ls, who] of voiceAt) { const e = (env[who] ||= new Array(Math.ceil(TOTAL * 30) + 2).fill(0))
  for (let f = 0; f < e.length; f++) { const c = Math.floor((f / 30 - ls) * SR); let s = 0, n = 0; for (let i = c - 700; i < c + 700; i += 2) if (i >= 0 && i < a.length) { s += a[i] * a[i]; n++ } if (n) e[f] = Math.max(e[f], +Math.min(1, Math.sqrt(s / n) * 5).toFixed(2)) } }
fs.writeFileSync('timeline.js', 'export default ' + JSON.stringify({ total: TOTAL, shots, lines, words, ev, env }) + '\n')
// ---- sound
const L = new Float32Array(N), R = new Float32Array(N), mus = new Float32Array(N), vo = new Float32Array(N)
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1 }
const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const add = (at, d, g, fn, pan = 0) => { const s = Math.floor(at * SR), n = Math.floor(d * SR); for (let i = 0; i < n && s + i < N; i++) { if (s + i < 0) continue; const v = fn(i / SR, i / n) * g * cl((n - i) / 400); L[s + i] += v * (1 - cl(pan)); R[s + i] += v * (1 + cl(pan, -1, 0)) } }
const osc = (f) => { let p = 0; return (t, u) => { p += f(t, u) / SR; return p } }
const lp = (k) => { let y = 0; return (x, c = k) => (y += c * (x - y)) }
const whoosh = (at, g = 0.3) => { const f = lp(0.1); add(at - 0.12, 0.34, g, (t, u) => f(rnd(), 0.04 + 0.3 * Math.sin(u * Math.PI)) * Math.sin(u * Math.PI) ** 2 * 2) }
const engine = (at, d, g, f0, f1) => { const ph = osc((t, u) => f0 + (f1 - f0) * u ** 0.6 + 4 * Math.sin(t * 31)), f = lp(0.12); add(at, d, g, (t, u) => { const p = ph(t, u); return f(((p % 1) * 2 - 1) * 0.6 + (((p * 0.5) % 1) * 2 - 1) * 0.6 + rnd() * 0.15) * cl(u * 12) * cl((1 - u) * 8) }) }
const screech = (at, d, g) => { const ph = osc((t) => 1250 + 160 * Math.sin(t * 60) - 300 * t), f = lp(0.5); add(at, d, g, (t, u) => f(Math.sin(TAU * ph(t)) * 0.5 + Math.sin(TAU * ph(0) * 1.51) * 0.2 + rnd() * 0.35) * Math.sin(u * Math.PI) ** 0.5) }
const siren = (at, d, g) => { const ph = osc((t) => (Math.floor(t / 0.28) % 2 ? 660 : 880)), f = lp(0.2); add(at, d, g, (t, u) => f(Math.sign(Math.sin(TAU * ph(t))) * 0.5) * cl(u * 10) * cl((1 - u) * 8)) }
const ding = (at, g, f) => [[f, 0], [f * 1.335, 0.07]].forEach(([q, o]) => add(at + o, 0.55, g, (t) => (Math.sin(TAU * q * t) + 0.4 * Math.sin(TAU * q * 2.76 * t) * Math.exp(-t * 20)) * Math.exp(-t * 8)))
const thud = (at, g) => { const ph = osc((t) => 45 + 130 * Math.exp(-t * 22)), f = lp(0.25); add(at, 0.7, g, (t) => Math.sin(TAU * ph(t)) * Math.exp(-t * 7) + f(rnd()) * Math.exp(-t * 11) * 1.2) }
const clat = (at, g) => { for (let k = 0; k < 9; k++) { const q = 500 + 260 * ((k * 7) % 5); add(at + 0.06 + k * 0.055, 0.12, g * (1 - k / 12), (t) => (Math.sin(TAU * q * t) + rnd() * 0.3) * Math.exp(-t * 45), k % 2 ? 0.5 : -0.5) } }
const boing = (at, g) => { const ph = osc((t) => 190 + 260 * t + 70 * Math.sin(t * 55) * Math.exp(-t * 5)); add(at, 0.5, g, (t) => Math.sin(TAU * ph(t)) * Math.exp(-t * 6)) }
const chaching = (at, g) => { ding(at + 0.1, g, 2093); ding(at + 0.2, g * 0.9, 2637); add(at, 0.1, g, (t) => rnd() * Math.exp(-t * 60)) }
const ring = (at, g) => add(at, 0.34, g, (t) => (Math.sin(TAU * 1320 * t) + Math.sin(TAU * 1660 * t)) * 0.5 * (Math.sin(TAU * 22 * t) > 0 ? 1 : 0.25) * cl((0.34 - t) * 20))
shots.slice(1).forEach((s) => !['bills', 'twist', 'loop'].includes(s.name) && whoosh(s.a, 0.22))
engine(0, S.drive.b, 0.2, 120, 170); siren(0, S.drive.b, 0.06); screech(0.02, 0.45, 0.08); chaching(ev.bills, 0.1)
for (let k = 0; k < 16; k++) add(S.wallet.a + 0.9 + k * 0.05, 0.03, 0.09, (t) => rnd() * Math.exp(-t * 90)) // moth flutter
ring(S.wallet.b - 0.36, 0.09)
engine(S.hero.a, S.hero.b - S.hero.a, 0.13, 45, 62); ding(S.hero.a + 0.5, 0.07, 2349)
add(ev.shades, 0.06, 0.2, (t) => rnd() * Math.exp(-t * 120)); ding(ev.shades + 0.35, 0.06, 2800)
screech(S.launch.a, 0.85, 0.12); engine(S.launch.a, S.launch.b - S.launch.a, 0.24, 60, 210); siren(S.launch.a + 1, S.launch.b - S.launch.a - 1, 0.05)
engine(S.donut.a, ev.crash - S.donut.a + 0.1, 0.22, 150, 190); thud(ev.crash, 0.6); clat(ev.crash, 0.2)
boing(ev.bonk, 0.22); siren(S.cop.a, S.cop.b - S.cop.a, 0.035)
engine(S.jump.a, S.jump.b - S.jump.a, 0.2, 230, 130); { const f = lp(0.05); add(S.jump.a, S.jump.b - S.jump.a, 0.35, (t, u) => f(rnd()) * Math.sin(u * Math.PI)) }
thud(ev.land, 0.5); screech(ev.land + 0.05, 0.4, 0.09); engine(S.jail.a, S.jail.b - S.jail.a, 0.16, 130, 165); siren(S.jail.a, S.jail.b - S.jail.a, 0.05)
thud(ev.pop, 0.5);[392, 466, 554, 659].forEach((q) => add(ev.pop, 0.9, 0.07, (t) => (((q * t) % 1) * 2 - 1) * Math.exp(-t * 4))) // sting
{ const ph = osc((t) => 900 * Math.abs(Math.cos(t * 14)) + 200); add(ev.pop - 0.02, 0.22, 0.14, (t) => (((ph(t)) % 1) * 2 - 1) * 0.6 + rnd() * 0.3) } // record scratch
ding(ev.star1, 0.16, 880); ding(ev.star2, 0.16, 988); ding(ev.star3, 0.16, 1109); ding(ev.star4, 0.16, 1245);[0, 0.09, 0.18].forEach((o, k) => ding(ev.star5 + o, 0.14, [1047, 1319, 1568][k]))
ding(ev.flip, 0.08, 1760); screech(S.bingo.a, 0.3, 0.06); chaching(ev.cash, 0.2)
// beat: 112 bpm, bass + drums + plucks; stops dead at the twist, then comes back as a cheesy bingo organ
const beat = 60 / 112, madd = (at, d, g, fn) => { const s = Math.floor(at * SR), n = Math.floor(d * SR); for (let i = 0; i < n && s + i < N; i++) if (s + i >= 0) mus[s + i] += fn(i / SR) * g * cl((n - i) / 300) }
const roots = [45, 45, 41, 43], hz = (m) => 440 * 2 ** ((m - 69) / 12)
for (let b = 0; b * beat / 2 < TOTAL; b++) { const at = b * beat / 2, bar = Math.floor(b / 8), k = b % 8
  if (at > S.twist.a - 0.02 && at < S.rating.a) continue
  if (at < S.twist.a) {
    const r = roots[bar % 4]
    if (k % 4 === 0 || k === 3) { let p = 0; madd(at, 0.3, 0.8, (t) => { p += (48 + 110 * Math.exp(-t * 30)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 11) }) }
    if (k === 2 || k === 6) { const f = lp(0.5); madd(at, 0.2, 0.35, (t) => f(rnd()) * Math.exp(-t * 22)) }
    { let y = 0; madd(at, 0.06, 0.1, (t) => { const n = rnd(), h = n - y; y = n; return h * Math.exp(-t * 70) }) }
    if ([0, 2, 3, 5, 6].includes(k)) { const f = lp(0.07), q = hz(r - 12 + (k === 5 ? 7 : k === 6 ? 12 : 0)); madd(at, beat * 0.45, 0.9, (t) => f(((q * 2 * t) % 1) * 2 - 1) * Math.exp(-t * 5)) }
    if ([1, 4, 7].includes(k))[0, 3 + (bar % 4 > 1 ? 1 : 0), 7].forEach((i) => { const q = hz(r + 24 + i), f = lp(0.2); madd(at, 0.22, 0.12, (t) => f(((q * t) % 1) * 2 - 1) * Math.exp(-t * 12)) })
  } else {
    const r = [48, 53, 55, 48][bar % 4], o = (m, d, g) => { const q = hz(m); madd(at, d, g, (t) => (Math.sin(TAU * q * t) + 0.5 * Math.sin(TAU * q * 2 * t) + 0.3 * Math.sin(TAU * q * 3 * t)) * (1 + 0.2 * Math.sin(40 * t)) * cl(t * 80) * 0.6) }
    if (k % 4 === 0) o(r - 12, 0.2, 0.5); if (k % 2 === 0 && k % 4)[12, 16, 19].forEach((i) => o(r + i, 0.12, 0.16)); if (![2, 5].includes(k)) o(r + 24 + [0, 4, 7, 9, 7, 4, 2, 4][k], 0.2, 0.13)
    { let y = 0; madd(at, 0.05, 0.1, (t) => { const n = rnd(), h = n - y; y = n; return h * Math.exp(-t * 80) }) }
  } }
for (const [a, ls] of voiceAt) { const s = Math.floor(ls * SR); for (let i = 0; i < a.length && s + i < N; i++) vo[s + i] += a[i] }
let duck = 0; const out = Buffer.alloc(N * 4)
for (let i = 0; i < N; i++) { duck += (Math.abs(vo[i]) > duck ? 0.01 : 0.00006) * (Math.abs(vo[i]) - duck); const d = 1 - 0.5 * cl(duck * 5), m = mus[i] * 0.2 * d, e = cl((N - i) / 600)
  for (const [c, x] of [[0, L], [2, R]]) out.writeInt16LE(Math.round(Math.tanh((vo[i] * 1.25 + x[i] * (0.55 + 0.45 * d) + m) * e) * 32000), i * 4 + c) }
fs.writeFileSync('audio/raw.pcm', out)
run('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', 'audio/raw.pcm', '-af', `loudnorm=I=-14:TP=-1.2:LRA=9,aresample=${SR}`, '-c:a', 'pcm_s16le', 'audio/mix.wav'])
fs.rmSync('audio/raw.pcm'); fs.rmSync('audio/tmp.aiff'); fs.rmSync('audio/tmp.wav')
console.log('total', TOTAL); shots.forEach((s, i) => console.log(s.name.padEnd(8), s.a.toFixed(2), (s.b - s.a).toFixed(2), lines[i].text))
