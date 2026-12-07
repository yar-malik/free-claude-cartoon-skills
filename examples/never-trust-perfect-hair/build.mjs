// Builds all audio + timeline.js. Run: node build.mjs
// Voices from `say`, trimmed with ffmpeg, measured with ffprobe. Shot times come from the real audio lengths.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const SR = 44100
const GAP = 0.14 // pause between lines (s)
const TAIL = 0.6 // hold after the last line
const V = {
  me: ['Samantha', 214],
  baker: ['Ralph', 205],
  mayor: ['Daniel', 195],
}
// '|' splits caption chunks. Words in CAPS-colour list are coloured by the page.
const LINES = [
  ['me', 'In this town, | your hair changes colour | to show how you | really feel.'], // 0
  ['me', 'Yellow means happy. | Blue means sad. | Red means... | run.'], // 1
  ['me', 'This is Benny, | my best friend. | His hair is purple. | Purple means scared.'], // 2
  ['me', 'Because someone smashed | the bakery window, | and everyone thinks | it was Benny.'], // 3
  ['baker', 'Purple hair! | He did it!'], // 4
  ['me', "Benny's scared | of everything. | Even soup."], // 5
  ['me', 'So I stood up | for him. | My hair went | full red.'], // 6
  ['me', 'Then the mayor | showed up. | His hair is always gold. | Always calm. | Always perfect.'], // 7
  ['mayor', 'Case closed. | Take him away.'], // 8
  ['me', 'But wait. | His hair | never changes. | Ever.'], // 9
  ['me', 'So I jumped, | grabbed it... | and PULLED.'], // 10
  ['me', 'A wig! | And under it... | green. | Green means guilty.'], // 11
  ['baker', 'The mayor did it!'], // 12
  ['me', 'Every hair in town | went red. | At him.'], // 13
  ['me', "Benny's hair went yellow. | Mine went pink. | Don't tell him."], // 14
  ['me', 'In this town, | your hair shows | how you really feel. | So never trust | perfect hair.'], // 15
]
// shots: start at [line, chunk]
const SHOTS = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0], [14, 0], [15, 0],
]
// sound effects at [line, chunk, offset s]
const SFX = [
  ['pop', 0, 0, 0.0], ['pop', 0, 1, 0], ['pop', 0, 2, 0], ['pop', 0, 3, 0],
  ['pop', 1, 0, 0], ['pop', 1, 1, 0], ['pop', 1, 2, 0], ['boing', 1, 3, 0],
  ['shiver', 2, 2, 0],
  ['crash', 3, 0, 0.15],
  ['thud', 4, 0, 0], ['thud', 4, 1, 0],
  ['boing', 5, 2, 0],
  ['pop', 6, 2, 0.1], ['thud', 6, 3, 0],
  ['sparkle', 7, 2, 0],
  ['thud', 8, 0, 0.2],
  ['sting', 9, 0, 0],
  ['boing', 10, 0, 0], ['sting', 10, 2, 0],
  ['pop', 11, 2, 0], ['thud', 11, 3, 0],
  ['thud', 12, 0, 0], ['pop', 13, 1, 0], ['thud', 13, 2, 0],
  ['pop', 14, 0, 0.5], ['pop', 14, 1, 0.3],
  ['rise', 14, 2, 0],
  ['pop', 15, 4, 0],
]

fs.mkdirSync('audio/lines', { recursive: true })
fs.mkdirSync('audio/sfx', { recursive: true })
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 30 })
const dur = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()

// ---- voices
const lines = []
let t = 0
LINES.forEach(([who, text], i) => {
  const clean = text.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()
  const aiff = `audio/lines/L${String(i).padStart(2, '0')}.aiff`
  const wav = aiff.replace('.aiff', '.wav')
  run('say', ['-v', V[who][0], '-r', String(V[who][1]), '-o', aiff, clean])
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse'
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af', trim, '-ac', '1', '-ar', String(SR), wav])
  const d = dur(wav)
  // caption chunks: time split proportional to letters (+ a little per chunk for punctuation pauses)
  const parts = text.split('|').map((s) => s.trim()).filter(Boolean)
  const weight = parts.map((p) => p.replace(/[^a-zA-Z]/g, '').length + (/[.,!?]$/.test(p) ? 3 : 0) + 2)
  const W = weight.reduce((a, b) => a + b, 0)
  let c = t
  const chunks = parts.map((p, k) => {
    const s = c
    c += (weight[k] / W) * d
    return { text: p, start: +s.toFixed(3), end: +c.toFixed(3) }
  })
  lines.push({ i, who, text: clean, wav, start: +t.toFixed(3), dur: +d.toFixed(3), end: +(t + d).toFixed(3), chunks })
  t += d + GAP
})
const total = +(lines.at(-1).end + TAIL).toFixed(3)
const at = (l, k, off = 0) => +(lines[l].chunks[k].start + off).toFixed(3)
const shots = SHOTS.map(([l, k], i) => ({ id: i + 1, start: i === 0 ? 0 : at(l, k) - 0.06 }))
shots.forEach((s, i) => (s.end = i < shots.length - 1 ? shots[i + 1].start : total))
const events = SFX.map(([name, l, k, off]) => ({ name, t: at(l, k, off) }))
shots.slice(1).forEach((s) => events.push({ name: 'whoosh', t: +(s.start - 0.12).toFixed(3) }))

// ---- sound effects (ffmpeg aevalsrc / anoisesrc, no downloads)
const esc = (e) => e.replace(/,/g, '\\,')
const fx = {
  pop: ['aevalsrc', '0.8*sin(2*PI*(300*t+3000*t*t))*exp(-t*28):d=0.14'],
  boing: ['aevalsrc', '0.7*sin(2*PI*(180*t+0.9*sin(2*PI*14*t)*(1-t)*6))*exp(-t*3.5):d=0.7'],
  thud: ['aevalsrc', '0.9*sin(2*PI*(70*t-40*t*t))*exp(-t*9)+0.25*(random(0)*2-1)*exp(-t*40):d=0.45'],
  crash: ['aevalsrc', '0.6*(random(0)*2-1)*exp(-t*6)+0.25*sin(2*PI*3100*t)*exp(-t*9)+0.2*sin(2*PI*4700*t)*exp(-mod(t,0.11)*30)*exp(-t*3)+0.6*sin(2*PI*60*t)*exp(-t*14):d=0.9'],
  shiver: ['aevalsrc', '0.25*sin(2*PI*520*t+3*sin(2*PI*22*t))*exp(-t*2):d=0.8'],
  sparkle: ['aevalsrc', '0.35*sin(2*PI*(1800+600*floor(t/0.09))*t)*exp(-mod(t,0.09)*35)*(1-t/0.9):d=0.9'],
  sting: ['aevalsrc', '0.28*(sin(2*PI*98*t)+sin(2*PI*138.6*t)+0.7*sin(2*PI*196*t)+0.6*sin(2*PI*277*t)+0.4*sin(2*PI*392*t))*exp(-t*1.4)*min(t/0.01,1):d=2.0'],
  rise: ['aevalsrc', '0.16*(sin(2*PI*(220*t+40*t*t))+0.5*sin(2*PI*(330*t+60*t*t)))*min(t/1.5,1):d=6'],
}
for (const [name, [src, expr]] of Object.entries(fx)) {
  const [e, d] = expr.split(/:d=/)
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `${src}=${esc(e)}:d=${d}:s=${SR}`, '-ac', '1', `audio/sfx/${name}.wav`])
}
run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `anoisesrc=d=0.4:c=pink:a=0.9:r=${SR}`, '-af', 'highpass=f=500,lowpass=f=5000,afade=t=in:d=0.25,afade=t=out:st=0.25:d=0.15,volume=0.5', '-ac', '1', 'audio/sfx/whoosh.wav'])
// quiet beat, 120 bpm: kick on beats, hat on off-beats, soft bass
const beatExpr = [
  '0.9*sin(2*PI*(45*mod(t,0.5)+90*(1-exp(-mod(t,0.5)*30))/30))*exp(-mod(t,0.5)*10)',
  '0.18*(random(0)*2-1)*exp(-mod(t+0.25,0.5)*70)',
  '0.25*sin(2*PI*if(lt(mod(t,4),2),55,49)*t)*(0.6+0.4*exp(-mod(t,0.5)*6))',
].join('+')
run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `aevalsrc=${esc(beatExpr)}:d=${total}:s=${SR}`, '-af', 'lowpass=f=6000', '-ac', '1', 'audio/sfx/beat.wav'])

// ---- mix in float, voices on top
const load = (f) => {
  const b = run('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'])
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4)
}
const N = Math.ceil(total * SR)
const mix = new Float32Array(N)
const voiceEnv = new Float32Array(N)
const add = (buf, t0, g) => {
  const o = Math.round(t0 * SR)
  for (let i = 0; i < buf.length && o + i < N; i++) if (o + i >= 0) mix[o + i] += buf[i] * g
}
for (const l of lines) {
  const b = load(l.wav)
  add(b, l.start, 1.0)
  const o = Math.round(l.start * SR)
  for (let i = 0; i < b.length && o + i < N; i++) voiceEnv[o + i] = 1
}
const sfxGain = { pop: 0.35, boing: 0.35, thud: 0.5, crash: 0.5, shiver: 0.3, sparkle: 0.35, sting: 0.55, rise: 0.4, whoosh: 0.4 }
const cache = {}
for (const e of events) add((cache[e.name] ??= load(`audio/sfx/${e.name}.wav`)), e.t, sfxGain[e.name])
// beat, ducked under voices (smoothed)
const beat = load('audio/sfx/beat.wav')
let g = 0.12
for (let i = 0; i < N && i < beat.length; i++) {
  const target = voiceEnv[i] ? 0.07 : 0.14
  g += (target - g) * 0.0005
  const fadeOut = Math.min(1, (total - i / SR) / 0.5)
  mix[i] += beat[i] * g * fadeOut
}
let peak = 0
for (const v of mix) peak = Math.max(peak, Math.abs(v))
for (let i = 0; i < N; i++) mix[i] *= 0.92 / peak
fs.writeFileSync('audio/mix.f32', Buffer.from(mix.buffer))
run('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', 'audio/mix.f32', '-c:a', 'pcm_s16le', 'audio/mix.wav'])
fs.unlinkSync('audio/mix.f32')

const TL = { total, lines: lines.map(({ wav, ...r }) => r), shots, events: events.sort((a, b) => a.t - b.t) }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify(TL, null, 1) + '\n')
console.log('total', total, 's')
for (const s of shots) console.log('shot', s.id, s.start.toFixed(2), '->', s.end.toFixed(2), `(${(s.end - s.start).toFixed(2)}s)`)
console.log('twist (shot 10) at', (shots[9].start / total * 100).toFixed(0) + '%')
