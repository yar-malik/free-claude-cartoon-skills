// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x, spawn } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
// who: [Kokoro voice, speed, pitch]
const VO = { NARR: ['bm_george', 1.32, 1], GUS: ['am_michael', 1.0, .97], DOT: ['af_bella', 1.1, 1.1], KID: ['am_puck', 1.1, 1.24], PENG: ['bm_fable', 1.15, 1.1], MOON: ['am_onyx', 1.0, .9] }
const SH = [
  [1, .05, .12, ['NARR', 'What if Earth|just... *stopped?*', 'What if Earth just, stopped?']],
  [2, .12, .3, ['GUS', '*Five more*|*minutes!*', 'Five more minutes!']],
  [3, .1, .1, ['NARR', 'The *ground* stops.|Nothing else *does.*', 'The ground stops. Nothing else does.']],
  [4, .1, .12, ['NARR', 'At the *equator,*|everything flies off|at about *1,100*|*miles an hour.*', 'At the equator, everything flies off at about eleven hundred miles an hour.']],
  [5, .3, .3, ['DOT', 'My *coffee!*', 'My coffee!']],
  [6, .1, .2, ['NARR', 'So does the *sea.*', 'So does the sea.'], ['KID', 'That is *not*|a puddle!', 'That is not a puddle!', .12]],
  [7, .15, .55, ['NARR', 'And at the *poles?*', 'And at the poles?'], ['NARR', '*Zero.*', 'Zero.', .12], ['PENG', 'Did something|*happen?*', 'Did something happen?', .25]],
  [8, .1, .15, ['NARR', 'The surface|*rips apart,*|and shards fly|into *space.*', 'The surface rips apart, and shards fly into space.']],
  [9, .2, .45, ['NARR', '*Gus?*|Still *asleep.*', 'Gus? Still asleep.']],
  [10, .1, .2, ['NARR', 'Some of it|hits the *Moon.*', 'Some of it hits the Moon.'], ['MOON', 'What did *I* do?', 'What did I do?', .12]],
  [11, .1, .3, ['NARR', 'The rest falls back,|and the crust *melts.*', 'The rest falls back, and the crust melts.'], ['GUS', 'Ooh. *Toasty.*', 'Ooh. Toasty.', .15]],
  [12, .15, .15, ['NARR', 'But the pieces|get some *spin* back.', 'But the pieces get some spin back.']],
  [13, .1, .5, ['NARR', 'And spin|means...', 'And spin means'], ['NARR', '*morning.*', 'morning.', .2]],
  [14, .3, .3, ['GUS', '*Five more*|*minutes.*', 'Five more minutes.']],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
// every voice line in one go (voice.mjs = Kokoro, free, offline after the first download). Unchanged lines are not made again.
const job = []; for (const [, , , ...ls] of SH) for (const [who, , say] of ls) job.push({ id: 'l' + String(job.length + 1).padStart(2, '0') + '_' + who, voice: VO[who][0], speed: VO[who][1], text: say })
// only new or changed lines are spoken, in 3 processes side by side
const sig = (j) => JSON.stringify(j), old = new Set(fs.existsSync('lines.json') ? JSON.parse(fs.readFileSync('lines.json', 'utf8')).map(sig) : [])
const todo = job.filter((j) => !old.has(sig(j)) || !fs.existsSync(`audio/${j.id}.wav`)), parts = [0, 1, 2].map((k) => todo.filter((_, i) => i % 3 === k)).filter((p) => p.length)
await Promise.all(parts.map((p, k) => new Promise((ok, no) => { fs.writeFileSync(`audio/part${k}.json`, JSON.stringify(p)); spawn('node', ['voice.mjs', `audio/part${k}.json`, 'audio'], { stdio: 'inherit' }).on('exit', (c) => c ? no(new Error('voice failed')) : ok()) })))
fs.writeFileSync('lines.json', JSON.stringify(job, null, 1))
let T = 0, n = 0; const lines = [], shots = [], captions = [], clips = []
for (const [id, pre, post, ...ls] of SH) {
  const s = T; T += pre
  for (const [who, cap, say, gap = 0] of ls) {
    T += gap; const p = VO[who][2], f = `audio/l${String(++n).padStart(2, '0')}_${who}`, src = f + '.wav'
    const o2 = f + '_v'; x('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', `aresample=${SR},asetrate=${SR * p},aresample=${SR},highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80`, '-ac', '1', o2 + '.wav'])
    const dur = +x('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o2 + '.wav']).toString()
    const a = pcm(o2 + '.wav'); let pk = 0, sum = 0, c = 0; for (const q of a) { pk = Math.max(pk, Math.abs(q)); if (Math.abs(q) > .02) { sum += q * q; c++ } }
    const g = Math.min(.17 / Math.sqrt(sum / c), 1.6 / pk); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * g * 1.15)
    const env = []; for (let i = 0; i < a.length; i += SR / 30) { let e = 0, m = 0; for (let j = i | 0; j < Math.min(a.length, i + SR / 30); j++) { e += a[j] * a[j]; m++ } env.push(Math.sqrt(e / m)) }
    const mx = Math.max(...env); lines.push({ who, shot: id, start: +T.toFixed(3), dur: +dur.toFixed(3), text: say, env: env.map((e) => +Math.pow(e / mx, .8).toFixed(2)) })
    clips.push([a, T])
    const ch = cap.split('|'), w = ch.map((q) => q.replace(/\*/g, '').length + 2), tot = w.reduce((p, q) => p + q, 0); let ct = T
    ch.forEach((q, i) => { const e = ct + dur * w[i] / tot; let on = false
      const words = q.split(' ').map((z) => { const st = z.startsWith('*'), key = on || st; if (st) on = true; if (z.endsWith('*')) on = false; return { w: z.replace(/\*/g, ''), key } })
      captions.push({ start: +ct.toFixed(3), end: +(i === ch.length - 1 ? e + .12 : e).toFixed(3), words }); ct = e })
    T += dur
  }
  T += post; T = Math.round(T * 30) / 30
  shots.push({ id, start: +s.toFixed(4), end: +T.toFixed(4) })
}
for (let i = 0; i < captions.length - 1; i++) captions[i].end = Math.min(captions[i].end, captions[i + 1].start)
const total = T, S = (i) => shots[i - 1].start, E = (i) => shots[i - 1].end, L = (i, k) => lines.filter((l) => l.shot === i)[k || 0]
// moments the picture and the sound share
const word = (l, k) => l.start + l.dur * k
const ev = { pull: .28, die: S(2) + .1, brake: L(3).start + .1, fling: word(L(4), .3), wave: S(6), crash: +(E(6) - .3).toFixed(3), rip: word(L(8), .32),
  hits: [0, 1, 2, 3, 4, 5].map((i) => +(word(L(10), .45) + i * .27).toFixed(3)), meteors: [0, 1, 2, 3, 4].map((i) => +(S(11) + .15 + i * .5).toFixed(3)),
  spin: S(12) + .15, sun: S(13) + .1, alarm: L(13, 1).start + L(13, 1).dur * .75, slap: S(14) + .14, pull2: E(14) - .12, hush: [E(7) - .55, E(7)] }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ total, shots, lines, captions, ev }, null, 1) + '\n')

// ------------------------------------------------ sound effects and a small tune, all synthesised here
const N = Math.ceil(total * SR), voice = new Float32Array(N), bed = new Float32Array(N)
let sd = 7; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1
const put = (t, d, f, g = 1, to = bed) => { const o = Math.round(t * SR); for (let i = 0; i < d * SR; i++) if (o + i >= 0 && o + i < N) to[o + i] += f(i / SR, i / SR / d) * g }
for (const [a, t] of clips) put(t, a.length / SR, (s) => a[Math.min(a.length - 1, Math.round(s * SR))], .95, voice)
const TAU = Math.PI * 2
const band = () => { let l = 0, b = 0; return (f, q) => { const h = rnd() - l - q * b; b += f * h; l += f * b; return b } }
const whoosh = (t, g = .3) => { const b = band(); put(t - .12, .32, (s, k) => b(.05 + .22 * Math.sin(k * 3.14), .5) * Math.sin(k * 3.14) ** 2, g) }
const pop = (t, f = 500, g = .3) => { let p = 0; put(t, .09, (s, k) => { p += TAU * f * (1 + 1.6 * k) / SR; return Math.sin(p) * (1 - k) ** 1.5 }, g) }
const boing = (t, g = .22) => { let p = 0; put(t, .5, (s, k) => { p += TAU * (190 + 110 * Math.sin(s * 42) * (1 - k) + 130 * k) / SR; return Math.sin(p) * (1 - k) ** 1.6 }, g) }
const thud = (t, g = .5) => { let p = 0; put(t, .2, (s, k) => { p += TAU * (120 - 70 * k) / SR; return Math.sin(p) * (1 - k) ** 2 }, g) }
const squish = (t, g = .3) => { const b = band(); let p = 0; put(t, .28, (s, k) => { p += TAU * (330 + 260 * k) / SR; return (b(.12 + .1 * k, .3) * .7 + Math.sin(p) * .25 * Math.sin(k * 28)) * Math.sin(k * 3.14) }, g) }
const spray = (a, e, g = .1) => { const b = band(), d = e - a; put(a, d, (s) => b(.42 + .06 * Math.sin(s * 31), .8) * Math.min(1, s * 14, (d - s) * 20) * (.8 + .2 * Math.sin(s * 47)), g) }
const bell = (t, f, g = .12, d = .9) => put(t, d, (s, k) => (Math.sin(TAU * f * s) + .4 * Math.sin(TAU * f * 2.76 * s) * Math.exp(-s * 9)) * Math.exp(-s * 5) * (1 - k), g)
const plip = (t, g = .4) => { let p = 0; put(t, .13, (s, k) => { p += TAU * (700 + 1500 * k * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) }, g) }
const pluck = (t, m, g = .1) => { const f = 440 * 2 ** ((m - 69) / 12), P = Math.round(SR / f), b = new Float32Array(P).map(rnd); let i = 0; put(t, .45, (s, k) => { const j = i % P, v = b[j]; b[j] = (b[j] + b[(j + 1) % P]) * .496; i++; return v * (1 - k) }, g) }
const zing = (t, d = 1.1, g = .16) => { let p = 0; put(t, d, (s, k) => { p += TAU * (500 + 1500 * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) * (.6 + .4 * Math.sin(s * 90)) }, g) }          // the x-ray scan
const zap = (t, g = .3) => { put(t, .22, (s, k) => (rnd() * .6 + Math.sign(Math.sin(TAU * 130 * s))) * (1 - k) ** 2 * (Math.sin(s * 260) > 0 ? 1 : .2), g) }                                          // a nerve signal
const beatH = (t, g = .5) => { thud(t, g); thud(t + .17, g * .7) }                                                                                                                                         // heartbeat
const noise = (a, d, f, q, g, sh = (k) => Math.sin(k * 3.14)) => { const b = band(); put(a, d, (s, k) => b(typeof f === 'function' ? f(k, s) : f, q) * sh(k, s), g) }
const rumble = (a, d, g = .5) => { noise(a, d, (k, s) => .02 + .008 * Math.sin(s * 9), .7, g * 3, (k) => Math.min(1, k * 8) * (1 - k) ** .5); let p = 0; put(a, d, (s, k) => { p += TAU * (48 + 9 * Math.sin(s * 23)) / SR; return Math.sin(p) * Math.min(1, k * 8) * (1 - k) }, g * .6) }
const wind = (a, d, g = .2) => noise(a, d, (k, s) => .09 + .05 * Math.sin(s * 5.1) + .03 * Math.sin(s * 11), .35, g, (k) => Math.min(1, k * 10) * Math.min(1, (1 - k) * 10))
const crash = (t, g = .4) => { thud(t, g); noise(t, .4, (k) => .4 - .3 * k, .9, g, (k) => (1 - k) ** 2.5); for (let i = 0; i < 4; i++) bell(t + .03 + i * .05 * (1 + rnd() * .3), 700 + 500 * i, .03, .25) }
const clunk = (t, g = .5) => { thud(t, g); bell(t, 310, .12, .3); bell(t + .02, 477, .08, .25) }
const screech = (t, d, g = .1) => { let p = 0; put(t, d, (s, k) => { p += TAU * (1500 - 900 * k + 60 * Math.sin(s * 190)) / SR; return (Math.sin(p) + .5 * Math.sin(p * 2.01) + rnd() * .3) * Math.min(1, k * 12) * (1 - k) ** .7 }, g) }
const moo = (t, g = .2, d = .8, f = 150) => { let p = 0, l = 0; put(t, d, (s, k) => { p += TAU * (f + 45 * Math.sin(k * 3.14) - 25 * k + 3 * Math.sin(s * 35)) / SR; const saw = (p / TAU % 1) * 2 - 1; l += (.05 + .09 * Math.sin(k * 3.14)) * (saw - l); return l * Math.min(1, k * 8) * Math.min(1, (1 - k) * 6) * 2 }, g) }
const snore = (t, g = .2) => { noise(t, .5, .06, .25, g, (k, s) => Math.sin(k * 3.14) * (.5 + .5 * Math.sign(Math.sin(TAU * 27 * s)))); let p = 0; put(t + .55, .3, (s, k) => { p += TAU * (900 + 250 * Math.sin(k * 3)) / SR; return Math.sin(p) * Math.sin(k * 3.14) }, g * .22) }
const bubble = (t, g = .2, f = 160) => { let p = 0; put(t, .16, (s, k) => { p += TAU * f * (1 + 1.4 * k * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) }, g) }
const beep = (t, g = .16) => { for (let i = 0; i < 2; i++) put(t + i * .11, .075, (s) => Math.sign(Math.sin(TAU * 1980 * s)) * .5 + Math.sin(TAU * 990 * s) * .5, g) }
const swell = (t, d, g = .12) => { for (const f of [262, 330, 392, 523]) put(t, d, (s, k) => Math.sin(TAU * f * s + .4 * Math.sin(s * 30)) * Math.sin(k * 3.14) ** 1.5, g * .5) }
for (let i = 2; i <= SH.length; i++) if (![7, 8, 14].includes(i)) whoosh(S(i), .2)
beep(.0, .1); clunk(ev.pull); screech(ev.pull + .05, .35, .04)                                     // 1 lever
boing(ev.die, .15); { let p = 0; put(ev.die, .5, (s, k) => { p += TAU * (1900 - 1700 * k) / SR; return Math.sign(Math.sin(p)) * (1 - k) }, .06) }   // 2 the clock dies
swell(S(3) - .05, .5, .08); screech(ev.brake, 1.0, .1); clunk(ev.brake + .95, .5); boing(ev.brake + 1.0, .16)     // 3 brakes
rumble(S(4), ev.fling - S(4), .25); wind(ev.fling, E(5) - ev.fling, .26); crash(ev.fling, .5); crash(ev.fling + .45, .32); crash(ev.fling + 1.0, .36); crash(ev.fling + 1.7, .28); moo(ev.fling + .75, .3)
noise(ev.fling + 1.2, .5, (k) => .3 - .2 * k, .3, .3); bell(S(5) + .2, 1900, .07, .4); plip(L(5).start - .1, .2)   // 5 the mug
rumble(S(6), E(6) - S(6), .4); noise(S(6), E(6) - S(6), (k) => .08 + .12 * k, .8, .3, (k) => .3 + .7 * k)            // 6 the wave
crash(ev.crash, .6); noise(ev.crash - .05, .5, (k) => .35 - .25 * k, .8, .4, (k) => (1 - k) ** 1.5)                    // it breaks over him
wind(S(7) + .1, ev.hush[0] - S(7) - .15, .035); pop(L(7, 1).start - .03, 420, .16); plip(L(7, 2).start - .16, .12)     // 7 calm
rumble(S(8), E(8) - S(8), .55); crash(ev.rip, .7); crash(ev.rip + .4, .5); crash(ev.rip + .9, .45); for (let i = 0; i < 7; i++) whoosh(ev.rip + .1 + i * .2, .2)
snore(S(9) + .05, .3); snore(S(9) + 1.25, .3); swell(S(9), E(9) - S(9), .05); moo(E(9) - .5, .12, .45, 170)          // 9 asleep
for (const [i, t] of ev.hits.entries()) { thud(t, .5); squish(t, .1); if (i === 2) { crash(t, .3) } }                 // 10 the Moon
rumble(S(11), E(11) - S(11), .3); noise(S(11), 1.6, (k) => .1 - .06 * k, .6, .3, (k) => Math.min(1, k * 9) * (1 - k));  for (const t of ev.meteors) { whoosh(t + .1, .25); crash(t + .45, .3) } for (let t = S(11); t < E(11); t += .23) bubble(t, .16, 120 + 90 * rnd())
swell(ev.spin, E(12) - ev.spin, .16); for (let i = 0; i < 5; i++) whoosh(ev.spin + .15 + i * .32, .1 + i * .03)                    // 12 spinning again
swell(ev.sun, 1.3, .16); [0, 1, 2, 3].forEach((i) => bell(ev.sun + .1 + i * .12, 523 * 2 ** ([0, 4, 7, 12][i] / 12), .08)); for (let t = S(13) + .3; t < E(13); t += .4) bubble(t, .08, 140)
for (let t = ev.alarm; t < ev.slap - .02; t += .27) beep(t, .15); thud(ev.slap, .5); bell(ev.slap, 1500, .08, .3); squish(ev.pull2 - .25, .12); clunk(ev.pull2, .35)
// tune: a sleepy lullaby, a chase when it breaks, nothing at the pole, slow in space, morning again
const LUL = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]], RUN = [[45, 57, 60, 64], [41, 57, 60, 65], [43, 59, 62, 67], [40, 56, 59, 64]]
const tune = (a, e, bt, CH, up, g) => { for (let i = 0; a + i * bt < e - .05; i++) { const c = CH[(i >> 3) % 4], q = i % 8; pluck(a + i * bt, q % 4 === 0 ? c[0] : c[1 + (i * 5) % 3] + up, q % 4 === 0 ? g * 1.7 : g) } }
tune(0, S(3), .2, LUL, 12, .075); tune(S(4), S(7), .145, RUN, 0, .11); tune(S(8), S(9), .135, RUN, 0, .12); tune(S(9), S(10), .3, LUL, 12, .06); tune(S(10), S(12), .15, RUN, 0, .1); tune(S(12), ev.alarm, .19, LUL, 12, .085); tune(ev.slap + .1, total, .2, LUL, 12, .075)
for (let i = Math.round(ev.hush[0] * SR); i < Math.round(ev.hush[1] * SR); i++) bed[i] = voice[i] = 0                  // total silence before the worst moment
// duck the bed under the voices
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=0.5dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
