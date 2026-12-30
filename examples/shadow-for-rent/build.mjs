// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
// who: [Kokoro voice, speed, pitch]. Narrator: bright and quick. Anything silly (a shadow, a cat) gets another voice and a higher pitch.
const VO = { HERO: ['am_puck', 1.04, 1.03], SHADOW: ['bm_george', 1.08, .94], ANN: ['af_bella', 1.0, 1.05] }
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text, gap before]...]
const H = 'HERO'
const SH = [
  [1, .02, .08, [H, 'I rented out|my *shadow*|for *ten dollars*|a day.', 'I rented out my shadow for ten dollars a day.']],
  [2, 0.1, 0.2, [H, '*Day one,*|he carried|my *crush\'s*|groceries.', "Day one, he carried my crush's groceries."]],
  [3, 0.12, 0.55, [H, 'Easy *money!*', 'Easy money!']],
  [4, 0.1, 0.4, [H, '*Day two,*|he got *a job.*', 'Day two, he got a job.']],
  [5, 0.1, 0.55, [H, '*Day three,*|he was|*the boss.*', 'Day three, he was the boss.']],
  [6, 0.15, 0.6, [H, 'I had|*cold noodles.*', 'I had cold noodles.'], [H, 'In the *dark.*', 'In the dark.', .22]],
  [7, 0.1, 0.25, [H, '*Day four,*|he took|my *crush*|to dinner.', 'Day four, he took my crush to dinner.']],
  [8, 0.1, 0.3, ['ANN', "He's such|a *good listener!*", "He's such a good listener!"]],
  [9, 0.2, 0.35, [H, "He doesn't|even have|*ears!*", "He doesn't even have ears!"]],
  [10, 0.1, 0.25, [H, 'So I told him:|*come home!*', 'So I told him: come home!']],
  [11, .1, .12, ['SHADOW', '*Home?*|I bought|*your building.*', 'Home? I bought your building.']],
  [12, 0.1, 0.35, ['SHADOW', 'And *rent*|is *due.*', 'And rent is due.']],
  [13, 0.1, 0.3, [H, 'But he|was *nice.*|He gave me|*a job.*', 'But he was nice. He gave me a job.']],
  [14, 0.2, 0.6, [H, "Now, I'm|*HIS* shadow.", "Now, I'm his shadow."]],
  [15, 0.1, 0.02, [H, 'For *nine* dollars|a day.', 'For nine dollars a day.'], [H, "And it's all|*because...*", "And it's all because", .12]],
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
// moments the picture and the sound share (put every coin, step, pop and hit here, then use TL.ev in the page)
const ev = { crown: S(5) + .75, off: L(6, 1).start + .08, bush: S(9) + .04, point: L(10).start + L(10).dur * .55, key: S(11) + .12, paper: L(12).start + .1, shake: S(13) + .55, flat: S(14) + .06, coin: L(15).start + .55 }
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
const zing = (t, d = 1.1, g = .16) => { let p = 0; put(t, d, (s, k) => { p += TAU * (500 + 1500 * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) * (.6 + .4 * Math.sin(s * 90)) }, g) }          // a shimmer
const zap = (t, g = .3) => { put(t, .22, (s, k) => (rnd() * .6 + Math.sign(Math.sin(TAU * 130 * s))) * (1 - k) ** 2 * (Math.sin(s * 260) > 0 ? 1 : .2), g) }                                          // electricity
const beatH = (t, g = .5) => { thud(t, g); thud(t + .17, g * .7) }                                                                                                                                         // heartbeat
const tick = (t, g = .12) => { const b = band(); put(t, .035, (s, k) => b(.7, .6) * (1 - k) ** 2, g) }
const step = (t, g = .2) => { thud(t, g); tick(t, g * .5) }
const jingle = (t) => { for (let i = 0; i < 6; i++) bell(t + i * .07, 2300 + (i * 733) % 1500, .045, .35) }
const slideDown = (t, d = .5, g = .15) => { let p = 0; put(t, d, (s, k) => { p += TAU * (900 - 650 * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) ** .5 }, g) }
for (let i = 2; i <= SH.length; i++) whoosh(S(i), .2)
pop(.05, 600, .25); pop(S(1) + .5, 700, .12); pop(S(1) + 1.0, 800, .12); pop(S(1) + 1.5, 900, .12)
for (let t = S(2) + .1; t < E(2); t += .25) step(t, .2)
for (const q of [0, .1, .2]) bell(L(3).start + q, 1318 + q * 3000, .1); bell(L(3).start + .32, 2637, .1)
for (let t = S(4) + .05, i = 0; t < E(4) - .05; t += .062, i++) tick(t, .16 + (i * 7 % 5) * .02); bell(E(4) - .35, 1760, .09)
thud(S(5) + .06, .45); bell(ev.crown, 1568, .16); bell(ev.crown + .09, 2093, .16); zing(ev.crown, .9, .06)
squish(S(6) + .15, .14); zap(ev.off - .1, .16); pop(ev.off, 240, .35); for (const q of [.5, .95]) plip(ev.off + q, .16)
for (const q of [.3, .8, 1.3]) pop(S(7) + q, 760 + q * 200, .13); bell(S(7) + .15, 2093, .07); bell(S(8) + .1, 1760, .07); pop(S(8) + .5, 950, .12); pop(S(8) + .9, 1100, .12)
spray(ev.bush, ev.bush + .28, .3); boing(ev.bush, .2); spray(E(9) - .3, E(9) - .12, .16)
whoosh(ev.point, .4); thud(ev.point + .12, .4)
jingle(ev.key); beatH(E(11) - .5, .35)
whoosh(ev.paper, .35); thud(ev.paper + .14, .55); slideDown(ev.paper + .3, .7, .1)
for (const q of [0, .22, .44, .66]) thud(ev.shake + q, .16); bell(ev.shake, 1568, .07)
squish(ev.flat, .4); thud(ev.flat + .05, .7); for (let t = ev.flat + .3; t < E(14); t += .3) { step(t, .18); spray(t, t + .2, .05) }
bell(ev.coin, 2349, .18); pop(ev.coin, 330, .35); bell(ev.coin + .22, 2793, .08)
// tune: a cheeky pluck with a soft beat; thin and slow in the dark room, a proud beat for the boss
const beat = 60 / 126 / 2, CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67], [43, 59, 62, 67]]
for (let i = 0; i * beat < total; i++) { const t = i * beat, c = CH[(i >> 3) % 4], q = i % 8, sh = shots.find((z) => t < z.end) || shots.at(-1), dark = sh.id === 6 || sh.id === 12, hi = [3, 5, 13].includes(sh.id) ? 12 : 0
  if (q % 4 === 0) { pluck(t, c[0], .15); if (!dark) thud(t, .16) }
  if (!dark || q % 4 === 2) pluck(t, c[1 + (i * 5) % 3] + hi, .08)
  if (!dark && q % 2 === 1) tick(t, .05) }
// duck the bed under the voices
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=0.5dB,alimiter=limit=0.82:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
