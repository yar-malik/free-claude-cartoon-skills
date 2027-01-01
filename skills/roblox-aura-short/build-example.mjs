// voices + timing + sound: node build.mjs  -> timeline.js, audio/mix.wav
import { execFileSync as x } from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('audio', { recursive: true })
const SR = 44100
// who: [Kokoro voice, speed, pitch]. Narrator: bright and quick. Anything silly (a brain, a tongue) gets another voice and a higher pitch.
const VO = { NARR: ['am_onyx', 1.08, 0.96], KING: ['bm_george', 1.1, 0.86], BOY: ['am_michael', 1, 1.06], GIRL: ['af_heart', 1.15, 1.08] }
// EXAMPLE lines (the king who cut a queue), to show the format: write your OWN from your story.md.
// shot: [id, pad before, pad after, [who, "caption with *key*|chunks", spoken text, gap before]...]
const SH = [
  [1, 0, .1, ['NARR', 'In this village,|you *never* skip|the queue.', 'In this village, you never skip the queue.']],
  [2, .05, .2, ['KING', 'Kings go *FIRST!*', 'Kings go first!']],
  [3, .5, .4, ['BOY', '*No.*', 'No.']],
  [4, .3, 2.6],
  [5, .1, .2, ['NARR', 'He used|one *finger.*', 'He used one finger.']],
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
// moments the picture and the sound share (every step, hit, freeze and the aura go here, then use TL.ev in the page)
const ev = { freeze: S(3) - .05, aura: S(4) + .25, hit: S(4) + 1.9 }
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
const beatH = (t, g = .5) => { thud(t, g); thud(t + .17, g * .7) }                                                                    // heartbeat
const boom = (t, g = .45, d = 1.8) => { let p = 0; const b = band(); put(t, d, (s, k) => { p += TAU * (34 + 90 * Math.exp(-s * 9)) / SR; return (Math.sin(p) * 1.1 + Math.tanh(Math.sin(p) * 3) * .25) * (1 - k) ** 2 + b(.10 * (1 - k) + .01, .7) * Math.exp(-s * 5) * 1.2 }, g) }     // the big hit
const suck = (t, d = .9, g = .35) => { const b = band(); put(t - d, d, (s, k) => b(.02 + .35 * k * k, .5) * k ** 3, g) }                  // air pulled in, ENDS at t: put it right before a hit
const riser = (t, d = 2, g = .16) => { let p = 0, q = 0; put(t - d, d, (s, k) => { p += TAU * (70 + 420 * k * k) / SR; q += TAU * (70.8 + 424 * k * k) / SR; return (Math.sin(p) + .6 * Math.sign(Math.sin(q)) * .4) * k ** 1.6 }, g) }   // tension, ends at t
const tink = (t, g = .35) => { for (const [f, a] of [[2637, 1], [5274, .5], [7911, .25], [3951, .35]]) put(t, 1.6, (s, k) => Math.sin(TAU * f * s) * a * Math.exp(-s * 5) * (1 - k), g) }   // one tiny, clean sound in the silence
const drone = (a, d, m = 33, g = .1) => { const f = 440 * 2 ** ((m - 69) / 12); put(a, d, (s, k) => { let v = 0; for (const [x, q] of [[1, 1], [1.006, .8], [2.01, .4], [1.498, .5], [3.0, .15]]) v += Math.sin(TAU * f * x * s + Math.sin(s * .7) * .8) * q; return Math.tanh(v) * Math.min(1, s * 2, (d - s) * 3) }, g) }
const choir = (a, d, ms, g = .07) => { for (const m of ms) for (const q of [-.06, 0, .07]) { const f = 440 * 2 ** ((m + q - 69) / 12); let l = 0; put(a, d, (s) => { const w = ((s * f + q * 9) % 1) * 2 - 1; l += .09 * (w * (1 + .1 * Math.sin(s * 31)) - l); return l * Math.min(1, s * 3, (d - s) * 2.5) }, g) } }                      // "aaah" behind the aura
const thunder = (t, g = .4) => { const b = band(); put(t, 1.6, (s, k) => b(.035 + .2 * Math.exp(-s * 16), .6) * (Math.exp(-s * 3) + .4 * Math.exp(-(((s - .5) * 5) ** 2))) * (.7 + .3 * Math.sin(s * 40)), g) }
const rumble = (a, d, g = .3) => { const b = band(); put(a, d, (s) => b(.012, .5) * Math.min(1, s * 2, (d - s) * 4) * (.8 + .2 * Math.sin(s * 23)), g) }
const step = (t, g = .5) => { thud(t, g); const b = band(); put(t, .12, (s, k) => b(.3, .6) * (1 - k) ** 3, g * .3) }
const bass = (t, m, d = .4, g = .4) => { const f = 440 * 2 ** ((m - 69) / 12); let p = 0; put(t, d, (s, k) => { p += TAU * f * (1 + .5 * Math.exp(-s * 30)) / SR; return Math.tanh(Math.sin(p) * 2.6) * (1 - k) ** .6 }, g) }
const cow = (t, m, g = .1) => { const f = 440 * 2 ** ((m - 69) / 12); put(t, .28, (s, k) => (Math.sign(Math.sin(TAU * f * s)) + Math.sign(Math.sin(TAU * f * 1.48 * s))) * Math.exp(-s * 13) * (1 - k), g) }
const hat = (t, g = .06) => { let l = 0; put(t, .05, (s, k) => { const r = rnd(), v = r - l; l = r; return v * (1 - k) ** 3 }, g) }
const snare = (t, g = .25) => { const b = band(); put(t, .18, (s, k) => (b(.5, .8) + Math.sin(TAU * 190 * s) * .5) * (1 - k) ** 2.5, g) }
for (let i = 2; i <= SH.length; i++) if (i !== 3) whoosh(S(i), .2)
// the shape every aura Short needs: a beat, then NOTHING, then one tiny sound, then everything
tink(ev.freeze + .25, .25); suck(ev.aura, .7); boom(ev.aura, .42); choir(ev.aura, ev.hit - ev.aura + .1, [45, 57, 60, 64]); rumble(ev.aura, ev.hit - ev.aura, .3); thunder(ev.aura + .5); riser(ev.hit, 1.4); boom(ev.hit, .5, 2.2); thunder(ev.hit + .1, .3)
// tune (your own notes, never a known song): plucks before the freeze, a hard beat after the hit
const beat = 60 / 140 / 2, AM = [[33, 57, 60, 64], [29, 53, 57, 60], [36, 55, 60, 64], [31, 55, 59, 62]]
for (let i = 0; i * beat < ev.freeze - .1; i++) { const t = i * beat, c = AM[(i >> 4) % 4]; if (i % 8 === 0) pluck(t, c[0] + 12, .14); if (i % 2 === 0) pluck(t, c[1 + (i >> 1) % 3], .07) }
const MEL = [69, 0, 72, 69, 0, 67, 69, 0, 64, 0, 67, 64, 62, 0, 60, 62]
for (let i = 0; ev.hit + .35 + i * beat < total - .1; i++) { const t = ev.hit + .35 + i * beat, c = AM[(i >> 4) % 4]; if ([0, 3, 6, 10].includes(i % 16)) bass(t, c[0], .34, .34); if (i % 8 === 4) snare(t, .2); hat(t, i % 2 ? .04 : .06); const m = MEL[i % 16]; if (m) cow(t, m, .05) }
// duck the bed under the voices (keep booms at 0.5 or less, or they push every voice down)
let duck = 0; const out = new Float32Array(N * 1)
for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); duck = v > duck ? duck + (v - duck) * .01 : duck * .99992; out[i] = voice[i] + bed[i] * 1.15 * (1 - .55 * Math.min(1, duck * 3)) }
let pk = 0; for (const q of out) pk = Math.max(pk, Math.abs(q)); for (let i = 0; i < N; i++) out[i] = out[i] / pk
fs.writeFileSync('audio/mix.f32', Buffer.from(out.buffer))
x('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '' + SR, '-ac', '1', '-i', 'audio/mix.f32', '-af', 'pan=stereo|c0=c0|c1=c0,volume=4dB,alimiter=limit=0.88:level=false', '-ac', '2', '-c:a', 'pcm_s16le', 'audio/mix.wav']); fs.unlinkSync('audio/mix.f32')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), (s.end - s.start).toFixed(2), lines.filter((l) => l.shot === s.id).map((l) => `${l.who} ${l.start.toFixed(2)}+${l.dur.toFixed(2)} "${l.text}"`).join(' | '))
