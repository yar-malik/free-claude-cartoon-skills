// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
const VO = { NARR: ['Daniel', 188, .97], PIM: ['Reed (English (UK))', 190, 1.1], BEAR: ['Grandma (English (UK))', 172, 1.2], TOYS: ['', 0, 1] }
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text (null = a synthesised shhh), gap before]...]
const SH = [
  [1, 0, .12, ['NARR', 'This toy museum|has *one rule.*', 'This toy museum has one rule.']],
  [2, .08, .45, ['NARR', '*Never* open|door *13.*', 'Never open door thirteen.']],
  [3, .1, .2, ['NARR', 'Every night, Pim|*squeaks* past it.', 'Every night, Pim squeaks past it.']],
  [4, .35, .15, ['NARR', 'But at *3 a.m...*', 'But at three A M,']],
  [5, .75, .25, ['NARR', 'something *knocked.*', 'something knocked.'], ['NARR', 'Very *politely.*', 'Very politely.', .16]],
  [6, .2, .25, ['PIM', "We're *closed!*", "We're closed!"], ['PIM', 'Come back|*Tuesday!*', 'Come back Tuesday!', .15]],
  [7, .55, .35, ['BEAR', '*Excuse me?*', 'Excuse me?'], ['BEAR', 'Mister *Pim?*', 'Mister Pim?', .2]],
  [8, .15, .45, ['NARR', 'Then the door|*opened.*', 'Then the door opened.'], ['NARR', 'All by *itself.*', 'All by itself.', .15]],
  [9, .75, 0],
  [10, 1.15, 0],
  [11, .04, .3, ['PIM', '*AAAAH!*', '[[rate 90]] Aaaaaaaah!']],
  [12, .5, .4, ['BEAR', 'Good evening, *dear.*', 'Good evening, dear.'], ['BEAR', 'Your shoes *squeak.*', 'Your shoes, squeak.', .2]],
  [13, .12, .3, ['BEAR', "Some of us are|trying to *sleep!*", "Some of us are trying to sleep!"], ['TOYS', '*Shhhh!*', null, .12]],
  [14, .3, .12, ['NARR', 'So now the museum|has *two rules.*', 'So now, the museum has two rules.']],
]
const pcm = (f) => { const b = x('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '' + SR, '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
let T = 0, n = 0; const lines = [], shots = [], captions = [], clips = []
for (const [id, pre, post, ...ls] of SH) {
  const s = T; T += pre
  for (const [who, cap, say, gap = 0] of ls) {
    T += gap; const [v, r, p] = VO[who] || [], f = `audio/l${String(++n).padStart(2, '0')}_${who}`
    if (say) x('say', ['-v', v, '-r', '' + r, '-o', f + '.aiff', say])
    if (!say) x('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=d=0.75:c=white:seed=4:r=44100', '-af', 'highpass=f=1700,lowpass=f=6500,afade=t=in:d=0.07,afade=t=out:st=0.4:d=0.35', '-ac', '1', f + '.aiff'])
    const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    x('ffmpeg', ['-v', 'error', '-y', '-i', f + '.aiff', '-af', `aresample=${SR},asetrate=${SR * p},aresample=${SR},${trim},highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80`, '-ac', '1', f + '.wav'])
    const dur = +x('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f + '.wav']).toString()
    const a = pcm(f + '.wav'); let pk = 0, sum = 0, c = 0; for (const q of a) { pk = Math.max(pk, Math.abs(q)); if (Math.abs(q) > .02) { sum += q * q; c++ } }
    const g = Math.min(.17 / Math.sqrt(sum / c), 1.6 / pk); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * g * 1.15)
    const env = []; for (let i = 0; i < a.length; i += SR / 30) { let e = 0, m = 0; for (let j = i | 0; j < Math.min(a.length, i + SR / 30); j++) { e += a[j] * a[j]; m++ } env.push(Math.sqrt(e / m)) }
    const mx = Math.max(...env); lines.push({ who, shot: id, start: +T.toFixed(3), dur: +dur.toFixed(3), text: say || 'Shhh!', env: env.map((e) => +Math.pow(e / mx, .8).toFixed(2)) })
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
const steps = []; for (let q = S(3) + .1; q < E(3) - .1; q += .42) steps.push(+q.toFixed(3))
const ev = { steps, gong: S(4) + .04, knocks: [S(5) + .1, S(5) + .32, S(5) + .54], knocks2: [L(5, 1).start + L(5, 1).dur + .02], feet: [S(7) + .12, S(7) + .4], creak: S(8) + .08, paw: S(8) + (E(8) - S(8)) * .52, roar: S(10), scream: L(11).start, shh: L(13, 1).start, shuf: [S(14) + .1, S(14) + .55, S(14) + 1.0], end: E(14) }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ total, shots, lines, captions, ev }, null, 1) + '\n')

// ------------------------------------------------ sound effects and a small tune, all synthesised here
const N = Math.ceil(total * SR), voice = new Float32Array(N), bed = new Float32Array(N)
let sd = 7; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1
const put = (t, d, f, g = 1, to = bed) => { const o = Math.round(t * SR); for (let i = 0; i < d * SR; i++) if (o + i >= 0 && o + i < N) to[o + i] += f(i / SR, i / SR / d) * g }
for (const [a, t] of clips) put(t, a.length / SR, (s) => a[Math.min(a.length - 1, Math.round(s * SR))], .95, voice)
const TAU = Math.PI * 2
const band = () => { let l = 0, b = 0; return (f, q) => { const h = rnd() - l - q * b; b += f * h; l += f * b; return b } }
const noise = (t, d, f, q, env, g) => { const b = band(); put(t, d, (s, k) => b(typeof f === 'function' ? f(k) : f, q) * env(k, s), g) }
const thud = (t, g = .5, f = 95) => { let p = 0; put(t, .26, (s, k) => { p += TAU * (f - f * .5 * k) / SR; return Math.sin(p) * (1 - k) ** 2 }, g) }
const knock = (t, g = .6) => { put(t, .3, (s) => (Math.sin(TAU * 172 * s) * Math.exp(-s * 26) + .6 * Math.sin(TAU * 415 * s) * Math.exp(-s * 45) + .35 * Math.sin(TAU * 910 * s) * Math.exp(-s * 80)), g); noise(t, .03, .5, .6, (k) => 1 - k, g * .5) }
const squeak = (t, g = .16, f = 900) => { let p = 0; put(t, .15, (s, k) => { p += TAU * f * (1 + .75 * Math.sin(k * 2.6) + .03 * Math.sin(s * 520)) / SR; return (Math.sin(p) + .4 * Math.sin(2 * p) + .2 * Math.sin(3 * p)) * Math.sin(k * 3.14) ** .7 }, g) }
const creak = (t, d, g = .2) => { let ph = 0, a = 0, b = 0; put(t, d, (s, k) => { ph += (32 + 46 * Math.sin(k * 5.5) ** 2 + 9 * Math.sin(s * 23)) / SR; let e = 0; if (ph >= 1) { ph -= 1; e = 1 + .4 * rnd() } const w = TAU * (520 + 330 * k) / SR, r = .9965; const y = e + 2 * r * Math.cos(w) * a - r * r * b; b = a; a = y; return y * .32 * Math.sin(k * 3.14) ** .5 }, g) }
const tick = (t, g = .1, f = 2100) => { put(t, .05, (s) => Math.sin(TAU * f * s) * Math.exp(-s * 130), g); noise(t, .012, .7, .7, (k) => 1 - k, g) }
const gong = (t, g = .3) => { for (const [m, a, d] of [[1, 1, 1.6], [2.01, .6, 2.2], [2.74, .5, 3], [4.1, .25, 5], [5.4, .15, 7]]) put(t, 2.3, (s, k) => Math.sin(TAU * 196 * m * s) * Math.exp(-s * d) * a * (1 - k), g) }
const bell = (t, f, g = .1, d = 1.1) => put(t, d, (s, k) => (Math.sin(TAU * f * s) + .35 * Math.sin(TAU * f * 3.01 * s) * Math.exp(-s * 11)) * Math.exp(-s * 4.5) * (1 - k), g)
const note = (m) => 440 * 2 ** ((m - 69) / 12)
const pizz = (t, m, g = .12) => { const P = Math.round(SR / note(m)), b = new Float32Array(P).map(rnd); let i = 0; put(t, .4, (s, k) => { const j = i % P, v = b[j]; b[j] = (b[j] + b[(j + 1) % P]) * .494; i++; return v * (1 - k) }, g) }
// room: a drone that rises shot by shot, wind, a clock that stops, a heart that hurries
const dread = S(9), lift = S(12)
{ const b = band(); let p1 = 0, p2 = 0, p3 = 0; put(0, dread, (s, k) => { const r = 1 + .5 * k ** 2, g = .35 + .65 * k; p1 += TAU * 49 * r / SR; p2 += TAU * 51.9 * r / SR; p3 += TAU * 146 * r * (1 + .004 * Math.sin(s * 2)) / SR; return (Math.sin(p1) + .8 * Math.sin(p2) + .35 * k * Math.sin(p3) + .15 * Math.sin(p1 * 3)) * g * Math.min(1, s * 8) }, .11)
  put(0, dread, (s) => b(.02 + .012 * Math.sin(s * 1.1), .25) * (.5 + .5 * Math.sin(s * .9) ** 2) * Math.min(1, s * 4), .16) }
for (let q = .25, i = 0; q < dread; q += .5, i++) tick(q, i % 2 ? .07 : .1, i % 2 ? 1700 : 2200)
for (let q = .1; q < dread - .1; ) { const k = q / dread; thud(q, .2 + .32 * k, 62); thud(q + .17, .13 + .2 * k, 54); q += 1.05 - .55 * k }
bell(.02, note(88), .1); bell(.02, note(89), .08)                      // one sour music-box note under the first word
creak(S(2) + .1, .7, .1); steps.forEach((q, i) => { squeak(q, .17, i % 2 ? 1010 : 880); thud(q, .12, 120) })
gong(ev.gong, .3); ev.knocks.forEach((q) => knock(q, .75)); ev.knocks2.forEach((q) => { knock(q, .5) })
for (let i = 0; i < 9; i++) tick(S(6) + .04 + i * .055, .05, 3100 + 300 * (i % 3))        // the lantern rattles
ev.feet.forEach((q) => { thud(q, .8, 70); creak(q + .03, .25, .07) })
creak(ev.creak, 1.5, .2); [0, .06, .12, .18].forEach((d) => knock(ev.paw + d, .3))
// THE REVEAL
put(ev.roar, 1.25, (s, k) => { let v = 0; for (const m of [38, 44, 45, 50, 56, 62, 63, 69, 75]) { const f = note(m) * (1 + .012 * Math.sin(s * 34 + m)); v += ((s * f) % 1) * 2 - 1 } return Math.tanh(v * .35) * Math.min(1, s * 300) * (1 - k) ** .8 }, .75)
thud(ev.roar, 1.3, 70); noise(ev.roar, .5, (k) => .5 - .4 * k, .5, (k) => (1 - k) ** 2, .9); { const b = band(); put(ev.roar + .08, 1.1, (s, k) => b(.05 + .04 * Math.sin(k * 3), .15) * (1 + .7 * Math.sin(TAU * 31 * s)) * Math.sin(k * 3.14) ** .6, 1.1) }
{ let p = 0; put(ev.scream + .02, .42, (s, k) => { p += TAU * (380 + 900 * k) / SR; return Math.sin(p) * Math.sin(k * 3.14) }, .16) } // the hat goes up
// after the twist: a small sleepy music box over soft plucks
squeak(S(12) + .14, .2, 860); squeak(S(12) + .32, .16, 1080)
const bt = .3, mel = [76, 79, 84, 0, 83, 79, 76, 0, 77, 81, 84, 0, 83, 79, 74, 0], bass = [48, 48, 53, 55]
for (let i = 0; lift + .5 + i * bt < total - .15; i++) { const q = lift + .5 + i * bt; if (mel[i % 16]) bell(q, note(mel[i % 16]), .075); if (i % 2 === 0) pizz(q, bass[(i >> 2) % 4], .2); else { pizz(q, bass[(i >> 2) % 4] + 16, .1) } }
ev.shuf.forEach((q) => noise(q, .28, .12, .7, (k) => Math.sin(k * 3.14), .22)); squeak(total - .3, .13, 1150)
for (let i = 0; i < N; i++) { const q = i / SR; if (q > dread - .02 && q < E(9)) bed[i] *= Math.max(0, 1 - (q - dread + .02) / .05) }   // the silent beat
// duck the bed under the voices
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=4dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
