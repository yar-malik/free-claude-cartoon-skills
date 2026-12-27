// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
const VO = { NARR: ['Daniel', 204, 1], OLLIE: ['Junior', 172, 1.08], CORA: ['Samantha', 188, 1.14], TANK: ['Ralph', 176, 1.0], POPS: ['Grandpa (English (US))', 165, 1] }
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text, gap before]...]
const SH = [
  [1, 0, .2, ['NARR', 'This *onion*|makes everyone *cry!*', 'This onion makes everyone cry!']],
  [2, .08, .45, ['NARR', 'But all he wants|is one *friend.*', 'But all he wants, is one friend.'], ['OLLIE', '*Hug?*', 'Hug?', .15]],
  [3, .08, .3, ['NARR', 'So he *hugs*|a carrot.|She *loves* it!', 'So he hugs a carrot. She loves it!']],
  [4, .05, .6, ['CORA', '*Aww,* a hug!', 'Aww, a hug!'], ['CORA', 'Wait, why am|I *crying?*', 'Wait, why am I crying?', .18]],
  [5, .1, .12, ['TANK', 'Ha! Tough guys|*never* cry.', 'Ha! Tough guys never cry.']],
  [6, .8, .7, ['TANK', '*MOMMY!*', 'Mommy!']],
  [7, .05, .2, ['NARR', 'Then he hugs|a potato.|*Big mistake.*', 'Then he hugs a potato. Big mistake.']],
  [8, .05, .95, ['NARR', 'Potatoes have|a lot of *eyes.*', 'Potatoes have a lot of eyes.'], ['POPS', '*Uh oh!*', 'Uh oh!', .12]],
  [9, .2, .25, ['OLLIE', '*Fine.*', 'Fine.'], ['OLLIE', "I'll hug *myself.*", "I'll hug myself.", .15]],
  [10, .5, .45, ['OLLIE', 'Oh, *come on!*', 'Oh, come on!']],
  [11, .1, .5, ['NARR', "But it hadn't|*rained* in weeks.", "But it hadn't rained in weeks."]],
  [12, .05, .35, ['NARR', 'And all those *tears*|just saved the|whole *garden!*', 'And all those tears, just saved the whole garden!']],
  [13, .1, .12, ['TANK', '*Hug me!*', 'Hug me!'], ['CORA', 'No, me *first!*', 'No, me first!', .05]],
  [14, .1, .05, ['OLLIE', 'I have *friends!*', 'I have friends!'], ['NARR', 'Now *everybody*|wants to *hug...*', 'Now everybody wants to hug', .12]],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
let T = 0, n = 0; const lines = [], shots = [], captions = [], clips = []
for (const [id, pre, post, ...ls] of SH) {
  const s = T; T += pre
  for (const [who, cap, say, gap = 0] of ls) {
    T += gap; const [v, r, p] = VO[who], f = `audio/l${String(++n).padStart(2, '0')}_${who}`
    x('say', ['-v', v, '-r', '' + r, '-o', f + '.aiff', say])
    const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    x('ffmpeg', ['-v', 'error', '-y', '-i', f + '.aiff', '-af', `aresample=${SR},asetrate=${SR * p},aresample=${SR},${trim},highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80`, '-ac', '1', f + '.wav'])
    const dur = +x('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f + '.wav']).toString()
    const a = pcm(f + '.wav'); let pk = 0, sum = 0, c = 0; for (const q of a) { pk = Math.max(pk, Math.abs(q)); if (Math.abs(q) > .02) { sum += q * q; c++ } }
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
const ev = { hug3: S(3) + .85, cry4: L(4, 1).start + .1, cry6: L(6).start - .12, hug6: S(6) + .3, hug7: S(7) + .7, eyes8: S(8) + .2, cry8: L(8, 1).start + .42, self9: L(9, 1).start + .1, cry10: S(10) + .3, drop11: S(11) + .55, wave12: S(12) + .1 }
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
for (let i = 2; i <= 14; i++) whoosh(S(i), i === 9 ? .12 : .26)
spray(0, E(1), .07); pop(.02, 420, .3); boing(L(2, 1).start - .12, .16); squish(ev.hug3); pop(L(4).start, 700, .2); spray(ev.cry4, E(4), .13); pop(ev.cry4, 900, .25)
thud(S(5) + .08, .35); boing(S(5) + .3, .1); squish(ev.hug6); pop(ev.cry6, 800, .3); spray(ev.cry6, E(6), .16); squish(ev.hug7)
for (let i = 0; i < 7; i++) pop(ev.eyes8 + i * .17, 480 + i * 90, .3)
spray(ev.cry8, E(8), .22); squish(ev.self9, .2); spray(ev.cry10, E(10), .12); boing(ev.cry10 - .05, .15)
plip(ev.drop11, .5); [72, 76, 79, 84].forEach((m, i) => bell(ev.drop11 + .22 + i * .07, 440 * 2 ** ((m - 69) / 12), .13))
for (let i = 0; i < 14; i++) bell(ev.wave12 + i * .11, 440 * 2 ** (([0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5) + 3) / 12), .085)
for (let i = 0; i < 6; i++) thud(S(13) + i * .16, .22)
squish(S(14) + .12, .35); spray(S(14) + .3, E(14), .07)
// tune: a bouncy pluck, slow and minor at dusk, bright after the twist
const beat = 60 / 132 / 2, dusk = [S(9), S(11)], CH = [[48, 60, 64, 67], [45, 57, 60, 64], [53, 60, 65, 69], [43, 59, 62, 67]], MI = [[45, 57, 60, 64], [41, 57, 60, 65]]
for (let i = 0; i * beat < total; i++) { const t = i * beat, sad = t >= dusk[0] && t < dusk[1], c = sad ? MI[(i >> 3) % 2] : CH[(i >> 3) % 4], q = i % 8
  if (sad) { if (q % 2 === 0) pluck(t, c[1 + (q / 2) % 3], .09); continue }
  if (q % 4 === 0) pluck(t, c[0], .16); else pluck(t, c[1 + (i * 5) % 3] + (t > S(12) ? 12 : 0), .085); if (t > S(12) && q % 2) { const b = band(); put(t, .04, (s, k) => b(.9, 1) * (1 - k) ** 3, .06) } }
// duck the bed under the voices
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=4dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
