// voices + timing + sound: node build.mjs -> timeline.js (window.TL) + audio/mix.wav. Edit CAST, SH and the sound events at the bottom.
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100, TAU = Math.PI * 2
// voice, words per minute, pitch (1 = as is). `say -v '?'` lists the voices on this Mac
const CAST = { TED: ['Daniel', 186, 1], TRISH: ['Samantha', 205, 1.06], KURT: ['Rocko (English (UK))', 205, .97], BOSS: ['Ralph', 165, .93] }
// shot: [id, pad before, pad after, [who, "caption with *key* words|next chunk", "spoken text", gap before]...]
const SH = [
  [1, 0, .15, ['TED', "I'm here to *cancel*|my *gym membership*.", "I'm here to cancel my gym membership."]],
  [2, .08, .15, ['TED', 'I went *twice*.|In *four years*.', 'I went twice. In four years.']],
  [3, .1, .2, ['TRISH', '*Cancel?*|Nobody *cancels!*', 'Cancel? Nobody cancels!']],
  [4, .08, .25, ['TED', "Then I'll be|the *first*.", "Then I'll be the first."]],
  [5, .1, .2, ['TRISH', 'How about a|*free class?*', 'How about a free class?'], ['TED', 'No! *Not that one!*', 'No! Not that one!', .28]],
  [6, .1, .25, ['KURT', '*Side quest!*|One hundred *squats!*', 'Side quest! One hundred squats!']],
  [7, .1, .2, ['TED', "I can't feel|my *knees*.", "I can't feel my knees."], ['KURT', '*Ninety-eight* more!', 'Ninety eight more!', .12]],
  [8, .25, .2, ['BOSS', 'So. You want|to *leave us*.', 'So. You want to leave us.']],
  [9, .08, .15, ['TED', '*Please*. I only|came for the *sauna*.', 'Please. I only came for the sauna.']],
  [10, .15, .2, ['BOSS', 'Fine.|*Sign here*.', 'Fine. Sign here.']],
  [11, .5, .85, ['TED', "*Yes!*|I'm *free!*", "Yes! I'm free!"]],
  [12, .05, .25, ['BOSS', 'That was a|*job contract*.', 'That was a job contract.']],
  [13, .1, .25, ['TRISH', 'I came to *cancel*,|*too*.', 'I came to cancel, too.']],
  [14, .3, .12, ['TED', 'Welcome to|*Grunt Hut*.|How can I *help?*', 'Welcome to Grunt Hut. How can I help?']],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
let T = 0, n = 0; const lines = [], shots = [], captions = [], clips = []
for (const [id, pre, post, ...ls] of SH) {
  const s = T; T += pre
  for (const [who, cap, say, gap = 0] of ls) {
    T += gap; const [v, r, p] = CAST[who], f = `audio/l${String(++n).padStart(2, '0')}_${who}`
    x('say', ['-v', v, '-r', '' + r, '-o', f + '.aiff', say])
    const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    // the squashed voice of an old game disc: narrow band, hard compression, a little grit
    x('ffmpeg', ['-v', 'error', '-y', '-i', f + '.aiff', '-af', `aresample=${SR},asetrate=${SR * p},aresample=${SR},${trim},highpass=f=140,lowpass=f=6800,acompressor=threshold=-24dB:ratio=5:attack=3:release=70,acrusher=bits=11:mix=0.35:samples=2`, '-ac', '1', f + '.wav'])
    const a = pcm(f + '.wav'), dur = a.length / SR; let pk = 0, sum = 0, c = 0; for (const q of a) { pk = Math.max(pk, Math.abs(q)); if (Math.abs(q) > .02) { sum += q * q; c++ } }
    const g = Math.min(.19 / Math.sqrt(sum / c), 1.7 / pk); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * g * 1.15)
    const env = []; for (let i = 0; i < a.length; i += SR / 30) { let e = 0, m = 0; for (let j = i | 0; j < Math.min(a.length, i + SR / 30); j++) { e += a[j] * a[j]; m++ } env.push(Math.sqrt(e / m)) }
    const mx = Math.max(...env); lines.push({ who, shot: id, start: +T.toFixed(3), end: +(T + dur).toFixed(3), text: say, loud: env.map((e) => +Math.pow(e / mx, .8).toFixed(2)) }); clips.push([a, T])   // loud: one value per frame (30 fps) for the mouth
    const ch = cap.split('|'), w = ch.map((q) => q.replace(/\*/g, '').length + 2), tot = w.reduce((p, q) => p + q, 0); let ct = T
    ch.forEach((q, i) => { const e = ct + dur * w[i] / tot; let on = false
      const words = q.split(' ').map((z) => { const st = z.startsWith('*'), key = on || st; if (st) on = true; if (/\*[.,!?]*$/.test(z) && z.length > 1) on = false; return { w: z.replace(/\*/g, '').toUpperCase(), key } })
      captions.push({ start: +ct.toFixed(3), end: +(i === ch.length - 1 ? e + .12 : e).toFixed(3), words }); ct = e })
    T += dur }
  T = Math.round((T + post) * 30) / 30; shots.push({ id, start: +s.toFixed(4), end: +T.toFixed(4) }) }
for (let i = 0; i < captions.length - 1; i++) captions[i].end = Math.min(captions[i].end, captions[i + 1].start)
const total = T, S = (i) => shots[i - 1].start, E = (i) => shots[i - 1].end, L = (i, k = 0) => lines.filter((l) => l.shot === i)[k]
const ev = { slip: L(5, 1).start - .24, sign: S(11) + .05, yes: L(11).start, hush: L(11).end + .1, paper: S(10) + .15 }   // moments the picture and the sound share, e.g. { slap: S(4) + .4 }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ total, shots, lines, captions, ev }, null, 1) + '\n')

// ---------- sound, all made here
const N = Math.ceil(total * SR), voice = new Float32Array(N), bed = new Float32Array(N)
let sd = 7; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1
const put = (t, d, f, g = 1, to = bed) => { const o = Math.round(t * SR); for (let i = 0; i < d * SR; i++) if (o + i >= 0 && o + i < N) to[o + i] += f(i / SR, i / SR / d) * g }
for (const [a, t] of clips) put(t, a.length / SR, (s) => a[Math.min(a.length - 1, Math.round(s * SR))], .95, voice)
const band = () => { let l = 0, b = 0; return (f, q) => { const hh = rnd() - l - q * b; b += f * hh; l += f * b; return b } }, hz = (m) => 440 * 2 ** ((m - 69) / 12)
const sfx = {
  blip: (t, m = 84, g = .16) => put(t, .07, (s, k) => Math.sign(Math.sin(TAU * hz(m) * s)) * (1 - k), g * .6),                                   // menu move
  select: (t, g = .16) => { sfx.blip(t, 79, g); sfx.blip(t + .07, 86, g) },                                                                       // menu choose
  money: (t, g = .16) => [88, 93, 100].forEach((m, i) => put(t + i * .06, .3, (s, k) => Math.sin(TAU * hz(m) * s) * Math.exp(-s * 12), g)),
  passed: (t, g = .15) => [[0, 60], [0, 64], [0, 67], [.18, 65], [.18, 69], [.36, 67], [.36, 72], [.36, 76]].forEach(([d, m]) => put(t + d, d < .3 ? .2 : 1.1, (s, k) => { const q = (s * hz(m)) % 1; return (q * 2 - 1) * Math.min(1, s * 60) * (1 - k) }, g * .55)),   // brass stab
  failed: (t, g = .2) => [55, 54, 53, 48].forEach((m, i) => put(t + i * .24, i === 3 ? 1.0 : .22, (s, k) => { const q = (s * hz(m) * (1 + .006 * Math.sin(s * 38))) % 1; return (q * 2 - 1) * Math.min(1, s * 50) * (1 - k) }, g * .55)),
  whoosh: (t, g = .3) => { const b = band(); put(t - .1, .3, (s, k) => b(.05 + .22 * Math.sin(k * 3.14), .5) * Math.sin(k * 3.14) ** 2, g) },
  thud: (t, g = .5) => { let p = 0; put(t, .22, (s, k) => { p += TAU * (130 - 80 * k) / SR; return Math.sin(p) * (1 - k) ** 2 }, g) },
  slap: (t, g = .5) => { const b = band(); put(t, .1, (s, k) => b(.6, .7) * (1 - k) ** 3, g); sfx.thud(t, g * .5) },
  step: (t, g = .2) => { const b = band(); put(t, .06, (s, k) => b(.22, .8) * (1 - k) ** 2, g) },
  steps: (a, e, per = .2, g = .2) => { for (let t = a; t < e; t += per) sfx.step(t, g) },
  door: (t, g = .16) => [76, 72].forEach((m, i) => put(t + i * .3, .7, (s, k) => Math.sin(TAU * hz(m) * s) * Math.exp(-s * 5), g)),                  // shop bell
  phone: (a, e, g = .1) => { for (let t = a; t < e; t += .5) for (let i = 0; i < 6; i++) sfx.blip(t + i * .045, i % 2 ? 88 : 83, g) },
  engine: (a, e, g = .12) => { let p = 0; put(a, e - a, (s, k) => { p += (52 + 40 * k) / SR; return ((p % 1) * 2 - 1) * .6 + Math.sin(TAU * p * 2) * .4 }, g) },
  horn: (t, g = .13) => put(t, .4, (s, k) => (((s * 392) % 1) + ((s * 494) % 1) - 1) * Math.min(1, s * 80, (1 - k) * 12), g),
  heart: (a, e, per = .5, g = .4) => { for (let t = a; t < e; t += per) { sfx.thud(t, g); sfx.thud(t + .14, g * .6) } },
}
for (const s of shots.slice(1)) sfx.whoosh(s.start, .16)
// >>> your sound events: a sound on every gag
const scrib = (t, d, g = .3) => { const b = band(); put(t, d, (s) => b(.75, .5) * Math.abs(Math.sin(s * 34)), g) }
const clank = (t, g = .12) => [1180, 1730, 2610].forEach((f, i) => put(t, .35, (s) => Math.sin(TAU * f * s) * Math.exp(-s * (14 + i * 6)), g))
sfx.select(.3); sfx.thud(.02, .5)
sfx.steps(S(2) + .1, E(2) - .1, .27, .3)
sfx.door(S(3)); sfx.money(L(3).end - .1, .07)
sfx.select(S(4) + .15)
sfx.blip(S(5) + .35); sfx.blip(ev.slip - .3); sfx.blip(ev.slip - .15); sfx.select(ev.slip, .24)
sfx.passed(S(6), .08); for (let t = S(6) + .3; t < E(7) - .2; t += .62) clank(t, .07)
sfx.heart(S(7), E(7), .4, .3)
sfx.thud(S(8), .9); sfx.failed(S(8) + .02, .07); sfx.heart(S(8) + .5, E(9), .62, .35)
sfx.whoosh(ev.paper + .1, .3); sfx.thud(S(10) + .9, .3)
scrib(ev.sign, .36); sfx.passed(ev.yes, .15)
sfx.slap(S(12), .6); sfx.failed(L(12).end - .25, .16)
sfx.whoosh(S(13) + .15, .25)
sfx.door(S(14)); sfx.money(L(14).start + .1, .08)
// music: a lazy mid-2000s street beat (kick, snare, hats, slow synth bass, a whistle lead). quiet: [from, to] = no music (use it before the twist)
const quiet = [[S(8), S(8) + .5], [ev.hush, S(12) + .9]]
const beat = 60 / 94 / 2, BASS = [33, 33, 36, 31], LEAD = [69, 0, 72, 0, 76, 74, 72, 0, 69, 0, 67, 69, 0, 64, 0, 0]
for (let i = 0; i * beat < total; i++) { const t = i * beat, q = i % 8, bar = i >> 3; if (quiet.some(([a, b]) => t >= a && t < b)) continue
  if (q === 0 || q === 5) sfx.thud(t, .42); if (q === 4) { const b = band(); put(t, .13, (s, k) => b(.42, .7) * (1 - k) ** 2, .26) } { const b = band(); put(t, .035, (s, k) => b(1.1, .9) * (1 - k) ** 3, q % 2 ? .05 : .085) }
  if (q === 0 || q === 3 || q === 6) put(t, beat * 1.9, (s, k) => Math.tanh(Math.sin(TAU * hz(BASS[bar % 4]) * s) * 2.4) * (1 - k) ** .5, .13)
  const m = LEAD[i % 16]; if (m && bar % 2) put(t, beat * 1.6, (s, k) => Math.sin(TAU * hz(m) * s + .25 * Math.sin(s * 34)) * Math.min(1, s * 40) * (1 - k), .045) }
let duck = 0; const out = new Float32Array(N)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.05 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] /= pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=5dB,alimiter=limit=0.88:level=false', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}-${l.end.toFixed(2)} "${l.text}"`).join(' | '))
