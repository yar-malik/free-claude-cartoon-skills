// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
// who: [Kokoro voice, speed, pitch]. Narrator: bright and quick. Anything silly (a brain, a tongue) gets another voice and a higher pitch.
const VO = { NARR: ['am_puck', 1.02, 1], GUS: ['am_onyx', 1.05, 1.02], BRAIN: ['bm_george', 1.08, 1.16], CELL: ['af_bella', 0.98, 1.28] }
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text, gap before]...]
const SH = [
  [1, 0, .12, ['NARR', 'Brain freeze|does *not* start|in your *brain.*', 'Brain freeze does not start in your brain.']],
  [2, .05, .3, ['NARR', 'It starts on|the *roof* of|your *mouth.*', 'It starts on the roof of your mouth.']],
  [3, .05, .15, ['NARR', 'Ice cream hits it,|and it gets|*cold fast.*', 'Ice cream hits it, and it gets cold fast.']],
  [4, .05, .2, ['NARR', 'Scientists think|the tiny|blood vessels|*squeeze tight.*', 'Scientists think the tiny blood vessels squeeze tight.']],
  [5, .15, .25, ['CELL', '*Hey!*|Who shrank|the *hallway?*', 'Hey! Who shrank the hallway?']],
  [6, .05, .25, ['NARR', 'Then they|*warm up* again,|and *swell up big.*', 'Then they warm up again, and swell up big.']],
  [7, .05, .1, ['NARR', '*Pain sensors*|feel it, and the|*trigeminal nerve*|calls the brain.', 'Pain sensors feel it, and the trigeminal nerve calls the brain.']],
  [8, .05, .3, ['NARR', 'But your brain|gets the *address*|*wrong.*', 'But your brain gets the address wrong.']],
  [9, .1, .2, ['BRAIN', "It is the|*forehead!*|Definitely|the *forehead!*", 'It is the forehead! Definitely the forehead!']],
  [10, .1, .35, ['NARR', 'So eat it|*slowly.*', 'So eat it slowly.']],
  [11, .05, .15, ['NARR', 'In one study,|*slow* eaters got it|less than *half*|as often.', 'In one study, slow eaters got it less than half as often.']],
  [12, .15, 1.15, ['GUS', '*Slowly.*|Got it.', 'Slowly. Got it.']],
  [13, .35, .55, ['BRAIN', '*FOREHEAD!*', 'Forehead!']],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
// every voice line in one go (voice.mjs = Kokoro, free, offline after the first download). Unchanged lines are not made again.
const job = []; for (const [, , , ...ls] of SH) for (const [who, , say] of ls) job.push({ id: 'l' + String(job.length + 1).padStart(2, '0') + '_' + who, voice: VO[who][0], speed: VO[who][1], text: say })
const old = fs.existsSync('lines.json') ? JSON.parse(fs.readFileSync('lines.json', 'utf8')) : []
const todo = job.filter((j) => !fs.existsSync(`audio/${j.id}.wav`) || !old.some((o) => JSON.stringify(o) === JSON.stringify(j)))
if (todo.length) { fs.writeFileSync('audio/todo.json', JSON.stringify(todo, null, 1)); x('node', ['voice.mjs', 'audio/todo.json', 'audio'], { stdio: 'inherit' }); fs.unlinkSync('audio/todo.json'); fs.writeFileSync('lines.json', JSON.stringify(job, null, 1)) }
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
const ev = { scan: S(2) + .08, touch: L(3).start + .45, squeeze: L(4).start + 1.35, walls: S(5) + .1, swell: L(6).start + .95, fire: L(7).start + .35, arrive: S(8) + .9, blame: S(8) + 1.35, lick1: S(10) + .45, lick2: S(10) + 1.05, stack: S(11) + .1, chomp: E(12) - .85, freeze: S(13) + .2 }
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
const shiver = (a, d, g = .1) => { for (let i = 0; i < d * 22; i++) pop(a + i / 22, 1500 + 500 * (i % 3), g * .4) }        // chattering teeth
const ice = (t, g = .1) => { for (let i = 0; i < 9; i++) bell(t + i * .055, 1500 + 420 * ((i * 5) % 7), g * (1 - i * .07), .4) }   // frost growing
for (let i = 2; i <= SH.length; i++) whoosh(S(i), .24)
shiver(.02, 1.1); ice(0, .07); zing(ev.scan); whoosh(E(2) - .15, .3)
thud(ev.touch, .6); ice(ev.touch + .05, .13)
squish(ev.squeeze, .4); squish(ev.squeeze + .2, .25); squish(ev.walls, .35); squish(ev.walls + .5, .3); plip(L(5).start - .08, .3)
beatH(ev.swell, .6); squish(ev.swell, .4); beatH(ev.swell + .62, .5)
for (let i = 0; i < 4; i++) zap(ev.fire + i * .55, .2)
zap(ev.arrive - .5, .22); zap(ev.arrive, .26); boing(ev.blame, .26)
for (const t of [L(9).start - .1, L(9).start]) bell(t, 1900, .1, .3)
plip(ev.lick1); plip(ev.lick2)
for (let i = 0; i < 9; i++) { pop(ev.stack + .1 + i * .13, 420 + i * 60, .22); if (i < 4) pop(ev.stack + .16 + i * .13, 360 + i * 50, .15) }
pop(L(12).start + L(12).dur + .1, 600, .2); whoosh(ev.chomp, .45); thud(ev.chomp, .7); squish(ev.chomp + .06, .5); thud(ev.chomp + .3, .4); squish(ev.chomp + .32, .3)
ice(ev.freeze, .15); boing(L(13).start, .24); shiver(ev.freeze, E(13) - ev.freeze)
// tune: a light curious pluck, brighter in the last shot
const beat = 60 / 126 / 2, CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67], [43, 59, 62, 67]]
for (let i = 0; i * beat < total; i++) { const t = i * beat, c = CH[(i >> 3) % 4], q = i % 8; if (q % 4 === 0) pluck(t, c[0], .13); else pluck(t, c[1 + (i * 5) % 3] + (t > S(SH.length) ? 12 : 0), .07) }
// duck the bed under the voices
let duck = 0, vv = 0, bb = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; const b = bed[i] * 1.15 * (1 - .62 * Math.min(1, duck * 3)); out[i] = voice[i] + b; if (duck > .1) { vv += voice[i] ** 2; bb += b * b } }
console.log('voice above the bed while talking:', (10 * Math.log10(vv / bb)).toFixed(1), 'dB')
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=1.5dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
