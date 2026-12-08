// Builds voices, sound effects, the mix (audio/mix.wav) and timeline.js from the script below.
// node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const SR = 44100
const FPS = 30
const VOICES = {
  nar: { v: 'Daniel', r: 205, pitch: 1.0 },
  pip: { v: 'Junior', r: 188, pitch: 1.14 },
  frog: { v: 'Ralph', r: 190, pitch: 0.94 },
}

// Shots: lines (who, text with *key* word, optional cap = caption text), lead/tail in seconds, sfx relative to shot start.
// sfx "at" may be a number (s from shot start) or 'L<n>' (start of line n of this shot) + optional offset.
const SHOTS = [
  { id: 1, lead: 0.0, lines: [['nar', 'The slowest snail in town is also the *richest*.']], tail: 0.12,
    sfx: [['kaching', 0.0, 0.35], ['pop', 0.02, 0.5]] },
  { id: 2, lines: [['nar', 'A month ago, Pip had *one* coin.'], ['pip', 'Just *one*.']],
    sfx: [['rain', 0.0, 0.25], ['sad', 'L1', 0.55, -0.05]] },
  { id: 3, lines: [['nar', 'So he started a *delivery* business.'], ['pip', 'Super *fast* delivery! Probably.']],
    sfx: [['pop', 0.12, 0.6], ['boing', 0.55, 0.55], ['zip', 'L1', 0.5, -0.1]] },
  { id: 4, lines: [['nar', 'First order: one *pizza*, next door.'], ['frog', 'Hurry *up*!']], sfx: [['pop', 0.3, 0.4]] },
  { id: 5, lines: [['frog', "I'm *starving*!"]], tail: 0.2, sfx: [['growl', 0.0, 0.7]] },
  { id: 6, lines: [['nar', 'It took him *four days*.'], ['frog', 'I forgot what *pizza* is.']], tail: 0.15,
    sfx: [['tick', 0.0, 0.5], ['tick', 'D1', 0.5], ['tick', 'D2', 0.5], ['tick', 'D3', 0.5]] },
  { id: 7, lines: [['nar', 'Then he *tripped*.']], tail: 0.25,
    sfx: [['boing', 0.05, 0.4], ['whoosh', 0.3, 0.6], ['splat', 0.78, 0.9]] },
  { id: 8, lines: [['frog', "And it's *green*!"]], tail: 0.2, sfx: [['buzz', 0.0, 0.25]] },
  { id: 9, lines: [['nar', 'Then Pip handed him the *bill*.'], ['frog', 'Why is it so *long*?']], sfx: [['unroll', 0.25, 0.6], ['unroll', 'L1', 0.4]] },
  { id: 10, lead: 0.22, lines: [['frog', 'By the *hour*?!']], tail: 0.2, sfx: [['sting', 0.0, 0.8]] },
  { id: 11, lines: [['pip', 'Ninety-six hours. Plus *tip*.', '96 hours. Plus *tip*.']],
    sfx: [['kaching', 0.05, 0.5], ['kaching', 'L0', 0.5, 1.25]] },
  { id: 12, lines: [['nar', 'He *retired* after one delivery.'], ['frog', 'I want a *refund*!']], sfx: [['whoosh', 0.0, 0.3]] },
  { id: 13, lines: [['pip', 'Refunds take *six weeks*.']], sfx: [['pop', 'L0', 0.4, -0.05]] },
  { id: 14, lines: [['pip', '*Richest* snail in town.']], tail: 0.45, sfx: [['ding', 'END', 0.6, -0.4]] },
]

const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { maxBuffer: 1 << 30, ...opts })
for (const d of ['audio', 'audio/lines', 'audio/sfx']) fs.mkdirSync(d, { recursive: true })

// ---------- voices ----------
function decode(file) {
  const buf = sh('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'])
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4)
}
const plain = (s) => s.replace(/\*/g, '')
let n = 0
const lineData = []
for (const shot of SHOTS) for (const L of shot.lines) {
  const [who, text] = L
  const id = `L${String(++n).padStart(2, '0')}`
  const V = VOICES[who]
  const aiff = `audio/lines/${id}.aiff`, wav = `audio/lines/${id}.wav`
  sh('say', ['-v', V.v, '-r', String(V.r), '-o', aiff, plain(text)])
  const trim = 'silenceremove=stop_periods=-1:stop_duration=0.15:stop_threshold=-40dB:stop_silence=0.06,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,' +
    'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03,areverse'
  const pitch = V.pitch !== 1 ? `asetrate=${Math.round(SR * V.pitch)},aresample=${SR},` : ''
  sh('ffmpeg', ['-v', 'error', '-y', '-i', aiff, '-af', `aresample=${SR},${pitch}${trim},afade=t=in:d=0.01`, '-ac', '1', '-ar', String(SR), wav])
  const dur = parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString())
  const pcm = decode(wav)
  // lip-sync envelope: RMS per video frame, normalised to the line's loud parts
  const per = SR / FPS, env = []
  for (let i = 0; i * per < pcm.length; i++) {
    let s = 0, c = 0
    for (let j = Math.floor(i * per); j < Math.min(pcm.length, (i + 1) * per); j++) { s += pcm[j] * pcm[j]; c++ }
    env.push(Math.sqrt(s / Math.max(1, c)))
  }
  const sorted = [...env].sort((a, b) => a - b), ref = sorted[Math.floor(sorted.length * 0.9)] || 1
  lineData.push({ id, who, text, cap: L[2] || text, dur, pcm, env: env.map((e) => +Math.min(1, e / ref).toFixed(2)), shot: shot.id })
}

// ---------- timing ----------
const GAP = 0.12
let t = 0, li = 0
const shots = [], lines = [], sfx = [], captions = []
for (const shot of SHOTS) {
  const start = t
  t += shot.lead ?? 0.06
  const myLines = []
  shot.lines.forEach((_, k) => {
    const L = lineData[li++]
    if (k > 0) t += GAP
    const line = { id: L.id, who: L.who, text: L.text, start: +t.toFixed(3), end: +(t + L.dur).toFixed(3), env: L.env }
    lines.push(line); myLines.push(line)
    t += L.dur
  })
  t += shot.tail ?? 0.1
  const s = { id: shot.id, start: +start.toFixed(3), end: +t.toFixed(3), lines: myLines.map((l) => l.id) }
  shots.push(s)
  for (const [type, at, vol, off] of shot.sfx) {
    let time
    if (typeof at === 'number') time = start + at
    else if (at === 'END') time = t
    else if (at[0] === 'D') time = start + (t - start) * (+at.slice(1) / 4)
    else time = myLines[+at.slice(1)].start
    time += off || 0
    sfx.push({ type, t: +Math.max(0, time).toFixed(3), vol })
  }
  if (shot.id > 1) sfx.push({ type: 'whoosh', t: +Math.max(0, start - 0.08).toFixed(3), vol: 0.18 })
}
const DURATION = +t.toFixed(3)

// captions: 2-4 words per chunk, word times spread by length over the line
lineData.forEach((L, k) => {
  const line = lines[k]
  const words = L.cap.split(/\s+/).map((w) => ({ w: w.replace(/\*/g, ''), key: /\*/.test(w) }))
  const weights = words.map((w) => w.w.replace(/[^A-Za-z0-9]/g, '').length + 2)
  const total = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = weights.map((w) => { const s = line.start + (acc / total) * (line.end - line.start); acc += w; return s })
  // chunking
  const chunks = []
  let i = 0
  while (i < words.length) {
    let size = words.length - i <= 4 ? words.length - i : 3
    // break after sentence punctuation
    for (let j = i; j < i + size - 1; j++) if (/[.!?:,]$/.test(words[j].w)) { size = j - i + 1; break }
    if (size === 1 && words.length - i > 1 && !/[.!?]$/.test(words[i].w)) size = 2
    chunks.push({ i, size }); i += size
  }
  chunks.forEach((c, ci) => {
    const start = times[c.i]
    const end = ci + 1 < chunks.length ? times[chunks[ci + 1].i] : line.end + 0.2
    captions.push({ start: +start.toFixed(3), end: +end.toFixed(3), words: words.slice(c.i, c.i + c.size) })
  })
})
// do not let a caption hang over the next line's first caption
for (let k = 0; k + 1 < captions.length; k++) captions[k].end = Math.min(captions[k].end, captions[k + 1].start)

// events the picture uses (same clock)
const shotOf = (id) => shots.find((s) => s.id === id)
const events = {
  dayTicks: sfx.filter((s) => s.type === 'tick').map((s) => s.t),
}
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ fps: FPS, duration: DURATION, shots, lines, captions, sfx, events }) + ';\n')

// ---------- sound effects (all made with ffmpeg) ----------
const SFX = {
  whoosh: ['anoisesrc=d=0.45:c=pink:a=0.9:r=44100,bandpass=f=1800:w=1500,afade=t=in:d=0.22:curve=exp,afade=t=out:st=0.22:d=0.23'],
  zip: ['anoisesrc=d=0.35:c=white:a=0.7:r=44100,highpass=f=2500,afade=t=in:d=0.05,afade=t=out:st=0.08:d=0.27', 'aevalsrc=0.6*sin(2*PI*(500*t+2500*t*t))*exp(-t*6):d=0.35:s=44100'],
  pop: ['aevalsrc=0.9*sin(2*PI*(380*t+2600*t*t))*exp(-t*28):d=0.18:s=44100'],
  boing: ['aevalsrc=0.8*sin(2*PI*(150*t+190*t*t)+5*sin(2*PI*13*t)*exp(-2*t))*exp(-2.6*t):d=0.8:s=44100'],
  thud: ['aevalsrc=1.0*sin(2*PI*(95*t-70*t*t))*exp(-t*12):d=0.4:s=44100'],
  splat: ['aevalsrc=1.0*sin(2*PI*(110*t-90*t*t))*exp(-t*10):d=0.45:s=44100', 'anoisesrc=d=0.35:c=brown:a=1:r=44100,lowpass=f=1400,afade=t=out:st=0.02:d=0.33:curve=exp'],
  sad: ['aevalsrc=0.5*(sin(2*PI*(392*t-70*t*t))+0.4*sin(4*PI*(392*t-70*t*t)))*(1-exp(-t*30))*exp(-t*1.6):d=1.1:s=44100'],
  growl: ['aevalsrc=0.8*tanh(3*sin(2*PI*72*t+4*sin(2*PI*6*t)))*(1-exp(-t*8))*exp(-t*2.2):d=1.0:s=44100,lowpass=f=600'],
  tick: ['aevalsrc=0.8*sin(2*PI*1760*t)*exp(-t*45)+0.4*sin(2*PI*2640*t)*exp(-t*60):d=0.2:s=44100'],
  buzz: ['aevalsrc=0.25*tanh(4*sin(2*PI*(210+15*sin(2*PI*5*t))*t))*(0.6+0.4*sin(2*PI*3*t)):d=1.4:s=44100,highpass=f=300,afade=t=in:d=0.1,afade=t=out:st=1.1:d=0.3'],
  unroll: ['anoisesrc=d=0.9:c=white:a=0.6:r=44100,highpass=f=3000,volume=0.8*(0.6+0.4*sin(2*PI*28*t)):eval=frame,afade=t=out:st=0.6:d=0.3', 'aevalsrc=0.4*sin(2*PI*(900*t-300*t*t))*exp(-t*3):d=0.9:s=44100'],
  sting: ['aevalsrc=0.28*(sin(2*PI*196*t)+sin(2*PI*233*t)+sin(2*PI*277*t)+0.7*sin(2*PI*392*t)+0.5*sin(2*PI*98*t))*(0.85+0.15*sin(2*PI*7*t))*exp(-t*1.4):d=1.6:s=44100', 'aevalsrc=0.9*sin(2*PI*(70*t-30*t*t))*exp(-t*6):d=0.6:s=44100'],
  kaching: ['anoisesrc=d=0.08:c=white:a=0.9:r=44100,highpass=f=2000', 'aevalsrc=0.5*(sin(2*PI*2093*t)*exp(-t*5)+sin(2*PI*2637*t)*exp(-t*4)+0.6*sin(2*PI*3136*t)*exp(-t*3.5))*gte(t\\,0.07):d=1.1:s=44100'],
  ding: ['aevalsrc=0.6*(sin(2*PI*1568*t)+0.5*sin(2*PI*3136*t))*exp(-t*4):d=0.9:s=44100'],
  rain: ['anoisesrc=d=3.2:c=pink:a=0.5:r=44100,highpass=f=1200,lowpass=f=7000,afade=t=in:d=0.1,afade=t=out:st=2.6:d=0.6'],
  kick: ['aevalsrc=1.0*sin(2*PI*(55*t+70*(1-exp(-t*30))/30*30))*exp(-t*14):d=0.3:s=44100'],
  hat: ['anoisesrc=d=0.06:c=white:a=0.6:r=44100,highpass=f=7000,afade=t=out:d=0.06'],
}
const sfxPcm = {}
for (const [name, parts] of Object.entries(SFX)) {
  const files = parts.map((p, i) => {
    const f = `audio/sfx/${name}_${i}.wav`
    sh('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', p, '-ac', '1', '-ar', String(SR), f])
    return decode(f)
  })
  const len = Math.max(...files.map((f) => f.length)), out = new Float32Array(len)
  for (const f of files) for (let i = 0; i < f.length; i++) out[i] += f[i]
  sfxPcm[name] = out
}
// bass plucks (C - A - F - G), made with ffmpeg
const NOTES = [65.41, 55.0, 43.65, 49.0]
NOTES.forEach((f, i) => {
  const file = `audio/sfx/bass_${i}.wav`
  sh('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i',
    `aevalsrc=0.7*(sin(2*PI*${f}*t)+0.35*sin(4*PI*${f}*t)+0.15*sin(6*PI*${f}*t))*exp(-t*5):d=0.5:s=44100`, '-ac', '1', '-ar', String(SR), file])
  sfxPcm['bass' + i] = decode(file)
})

// ---------- mix ----------
const total = Math.ceil((DURATION + 0.1) * SR)
const voice = new Float32Array(total), fx = new Float32Array(total), music = new Float32Array(total)
const add = (buf, pcm, at, vol) => { const o = Math.round(at * SR); for (let i = 0; i < pcm.length && o + i < total; i++) if (o + i >= 0) buf[o + i] += pcm[i] * vol }
lineData.forEach((L, k) => add(voice, L.pcm, lines[k].start, 1.0))
for (const e of sfx) add(fx, sfxPcm[e.type], e.t, e.vol)
// quiet bouncy beat, 112 bpm, drops out on the twist for one bar
const beat = 60 / 112, twist = shotOf(11)
for (let b = 0; b * beat < DURATION; b++) {
  const bt = b * beat
  if (bt > twist.start - 0.05 && bt < twist.end) continue
  if (b % 2 === 0) add(music, sfxPcm.kick, bt, 0.55)
  add(music, sfxPcm.hat, bt + beat / 2, 0.35)
  if (b % 2 === 0) add(music, sfxPcm['bass' + (Math.floor(b / 4) % 4)], bt, 0.5)
  if (b % 4 === 3) add(music, sfxPcm['bass' + (Math.floor(b / 4) % 4)], bt + beat / 2, 0.35)
}
// duck the beat under voices
const out = new Float32Array(total)
let duck = 1
for (let i = 0; i < total; i++) {
  const v = Math.abs(voice[i])
  duck = v > 0.02 ? Math.max(0.45, duck - 0.0005) : Math.min(1, duck + 0.00002)
  out[i] = voice[i] * 1.0 + fx[i] * 0.85 + music[i] * 0.16 * duck
}
let peak = 0
for (const s of out) peak = Math.max(peak, Math.abs(s))
const g = 0.89 / peak
const wav = Buffer.alloc(44 + total * 2)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + total * 2, 4); wav.write('WAVE', 8); wav.write('fmt ', 12)
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24)
wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(total * 2, 40)
for (let i = 0; i < total; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * g)) * 32767), 44 + i * 2)
fs.writeFileSync('audio/mix.wav', wav)

console.log('duration', DURATION)
for (const s of shots) console.log(`shot ${s.id}: ${s.start.toFixed(2)} - ${s.end.toFixed(2)} (${(s.end - s.start).toFixed(2)} s)`)
for (const l of lines) console.log(`  ${l.id} ${l.who.padEnd(4)} ${l.start.toFixed(2)}-${l.end.toFixed(2)} ${plain(l.text)}`)
