// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
// who: [Kokoro voice, speed, pitch]. Narrator: bright and quick. Anything silly (a brain, a tongue) gets another voice and a higher pitch.
const VO = { NARR: ['am_puck', 1.16, 1], PIP: ['am_michael', 1.12, 1.16], OLD: ['am_onyx', 1.1, .96], SIS: ['af_bella', 1.0, 1.14], ROCK: ['bm_george', 1.0, .82] }
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text, gap before]...]
const SH = [
  [1, .12, .12, ['PIP', 'This jar|has *beaten* me!', 'This jar has beaten me!']],
  [2, .05, .15, ['NARR', 'One boy.|One jar.|*Zero* pickles.', 'One boy. One jar. Zero pickles.']],
  [3, .08, .3, ['PIP', 'Then I|will *train!*', 'Then I will train!']],
  [4, .3, .45, ['NARR', 'Day one.|He could not lift|*ten kilos.*', 'Day one. He could not lift ten kilos.']],
  [5, .3, .2, ['NARR', 'Day one hundred.|*A hundred kilos,*|before breakfast.', 'Day one hundred. A hundred kilos, before breakfast.']],
  [6, .3, .35, ['NARR', 'Year five.|A *thousand* kilos.|*One* finger.', 'Year five. A thousand kilos. One finger.']],
  [7, .1, .75, ['NARR', 'Then he punched|a *mountain.*', 'Then he punched a mountain.']],
  [8, .25, .35, ['ROCK', '*Sorry!*', 'Sorry!']],
  [9, .3, .3, ['NARR', 'Ten years later,|he came *home.*', 'Ten years later, he came home.']],
  [10, .15, .2, ['NARR', 'The jar|had *not* moved.', 'The jar had not moved.']],
  [11, .1, 1.15, ['NARR', 'He gave it|*everything.*', 'He gave it everything.']],
  [12, .62, .25, ['SIS', 'Other *way.*', 'Other way.']],
  [13, .95, .3, ['OLD', '*What?*', 'What?']],
  [14, .1, .3, ['NARR', 'Ten years|of *muscle.*|And now|his hand|*didn\'t fit.*', "Ten years of muscle. And now his hand didn't fit."]],
  [15, .6, .06, ['NARR', 'So he looked|at the jar,|and *said...*', 'So he looked at the jar, and said,']],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
// every voice line in one go (voice.mjs = Kokoro, free, offline after the first download). Unchanged lines are not made again.
const job = []; for (const [, , , ...ls] of SH) for (const [who, , say] of ls) job.push({ id: 'l' + String(job.length + 1).padStart(2, '0') + '_' + who, voice: VO[who][0], speed: VO[who][1], text: say })
const old = fs.existsSync('lines.json') ? fs.readFileSync('lines.json', 'utf8') : ''; if (old !== JSON.stringify(job, null, 1)) { fs.writeFileSync('lines.json', JSON.stringify(job, null, 1)); x('node', ['voice.mjs', 'lines.json', 'audio'], { stdio: 'inherit' }) }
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
// moments the picture and the sound share (put every squeeze, scan, pop and hit here, then use TL.ev in the page)
const ev = { fall4: E(4) - .62, lift5: S(5) + .85, punch7: E(7) - .85, step9a: S(9) + .25, step9b: S(9) + .95, pull11: L(11).start + L(11).dur + .05, quiet0: S(12), quiet1: S(12) + .55, turn13: S(13) + .22, pop13: S(13) + .55, push14: L(14).start + L(14).dur * .55, crunch15: S(15) + .28, cards: [S(4), S(5), S(6), S(9)] }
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
const gong = (t, g = .3) => { thud(t, .55); for (const [f, a] of [[98, 1], [147, .6], [233, .5], [311, .3], [419, .2]]) put(t, 1.6, (s, k) => Math.sin(TAU * f * s + 2 * Math.sin(s * 5)) * Math.exp(-s * 2.6) * (1 - k) * a, g * .5) }
const boom = (t, g = .8) => { let p = 0; const b = band(); put(t, .8, (s, k) => { p += TAU * (95 - 62 * Math.min(1, k * 2)) / SR; return (Math.sin(p) + b(.12, .6) * .6 * (1 - k)) * (1 - k) ** 2 }, g) }
const crack = (t, g = .5) => { for (let i = 0; i < 5; i++) put(t + i * .035 + .02 * Math.abs(rnd()), .07, (s, k) => rnd() * (1 - k) ** 4, g) }
const creak = (a, d, g = .1) => { let p = 0; put(a, d, (s, k) => { p += TAU * (150 + 60 * Math.sin(s * 9) + 160 * k) / SR; return ((p / TAU) % 1 - .5) * (Math.sin(s * 70) > .1 ? 1 : .15) * Math.sin(k * 3.14) }, g) }
const rumble = (a, d, g = .4) => { const b = band(); put(a, d, (s, k) => b(.02, .5) * 2 * k * (.7 + .3 * Math.sin(s * 60)), g) }
const munch = (t, g = .4) => { for (let i = 0; i < 9; i++) put(t + i * .018, .03, (s, k) => rnd() * (1 - k) ** 3, g * (1 - i / 11)) }
for (let i = 2; i <= SH.length; i++) if (i !== 12 && i !== 13) whoosh(S(i), .22)
creak(S(1), 1.5, .09); creak(S(2), 1.2, .05); thud(S(3) + .1, .4)
for (const t of ev.cards) gong(t + .06)
boing(ev.fall4 - .15, .18); thud(ev.fall4, .6); boom(ev.lift5, .5); bell(ev.lift5, 880, .06)
boom(S(6) + .45, .6); boom(ev.punch7, 1); crack(ev.punch7, .55)
boom(ev.step9a, .6); boom(ev.step9b, .7)
rumble(ev.pull11, E(11) - ev.pull11, .55); creak(ev.pull11, E(11) - ev.pull11, .16)
creak(ev.turn13, .22, .04); pop(ev.pop13, 900, .42); bell(ev.pop13 + .05, 1760, .05, .5)
squish(ev.push14, .25); squish(ev.push14 + .4, .25); munch(ev.crunch15, .5); munch(ev.crunch15 + .32, .28); pop(S(15) + .1, 600, .15)
// tune: a heroic march on drums and low strings while he trains, small plucks for the joke
const beat = 60 / 132 / 2, CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67], [43, 59, 62, 67]]
const low = (t, m, d, g) => { const f = 440 * 2 ** ((m - 69) / 12); let y = 0; put(t, d, (s, k) => { const v = ((f * s) % 1) + ((f * 1.006 * s) % 1) - 1; y += (v - y) * .07; return y * Math.min(1, s * 40) * (1 - k) ** .6 }, g) }
for (let i = 0; i * beat < total; i++) { const t = i * beat, c = CH[(i >> 3) % 4], q = i % 8, epic = t >= S(4) && t < S(8) || t >= S(9) && t < S(12)
  if (t >= S(12) - .02 && t < S(14)) continue
  if (epic) { low(t, c[0] - (q % 4 ? 0 : 12), beat * .95, .17); if (q % 4 === 0) thud(t, .34); if (q === 6 || q === 7) thud(t, .2); if (q % 2 === 0) for (const m of c.slice(1)) low(t, m, beat * 1.5, .035); put(t, .04, (s, k) => rnd() * (1 - k) ** 3, .035) }
  else { if (q % 4 === 0) pluck(t, c[0], .13); else pluck(t, c[1 + (i * 5) % 3] + (t > S(14) ? 12 : 0), .07) } }
// half a second of total silence right before the twist
for (let i = Math.round(ev.quiet0 * SR); i < Math.round(ev.quiet1 * SR); i++) bed[i] = voice[i] = 0
// duck the bed under the voices
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=4dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
