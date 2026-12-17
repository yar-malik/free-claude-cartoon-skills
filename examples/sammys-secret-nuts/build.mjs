// Builds the voices, sound effects, music bed, timeline.js and audio/mix.wav.
// Usage: node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const SR = 44100
const FPS = 30
fs.mkdirSync('audio/lines', { recursive: true })
fs.mkdirSync('audio/sfx', { recursive: true })

const VOICES = {
  N: ['Reed (English (UK))', 185],
  S: ['Junior', 210],
  B: ['Flo (English (US))', 185],
  F: ['Grandpa (English (US))', 190],
}

// shot: which shot starts on this line (null = continues the shot). key: the word shown in yellow.
const LINES = [
  { who: 'N', shot: 'hook', text: 'Sammy the squirrel had one rule.', key: ['rule'] },
  { who: 'N', shot: 'pile', text: 'Every nut in the forest was his.', key: ['his'] },
  { who: 'S', shot: 'mine', text: 'Mine! Mine! All mine!', key: ['mine'] },
  { who: 'N', shot: 'hide', text: 'He hid them under rocks, under logs,', key: ['rocks', 'logs'] },
  { who: 'N', shot: 'frog', text: 'and even under a sleeping frog.', key: ['frog'] },
  { who: 'F', shot: null, text: 'Hey!', key: ['hey'] },
  { who: 'B', shot: 'ask', text: 'Can I have just one?', key: ['one'] },
  { who: 'S', shot: 'nope', text: 'Nope! Find your own!', key: ['nope'] },
  { who: 'N', shot: 'others', text: 'Soon, the others had nothing.', key: ['nothing'] },
  { who: 'N', shot: 'alone', text: 'And nobody came to play with Sammy.', key: ['nobody'] },
  { who: 'N', shot: 'winter', text: 'Then winter came. Sammy dug... and dug...', key: ['winter', 'dug'] },
  { who: 'N', shot: 'dug', text: 'and dug.', key: ['dug'] },
  { who: 'S', shot: 'where', text: 'Where did I put them?!', key: ['where'] },
  { who: 'N', shot: 'twist', text: "He'd hidden them so well, even he forgot where.", key: ['forgot'] },
  { who: 'B', shot: 'bramble', text: 'Here. Have half of mine.', key: ['half'] },
  { who: 'N', shot: 'heart', text: 'His tummy was full. And so was his heart.', key: ['full', 'heart'] },
  { who: 'N', shot: 'moral', text: "Share, and you're never alone.", key: ['share', 'alone'], moral: true },
]
const GAP = 0.22, MORAL_GAP = 0.6, TAIL = 2.2

const run = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args])
const decode = (file) => {
  const buf = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 })
  const out = new Float32Array(buf.length / 4)
  for (let i = 0; i < out.length; i++) out[i] = buf.readFloatLE(i * 4)
  return out
}
const dur = (file) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()

// ---------- voices ----------
let t = 0
const lines = []
LINES.forEach((L, i) => {
  const [voice, rate] = VOICES[L.who]
  const aiff = `audio/lines/l${i}.aiff`, wav = `audio/lines/l${i}.wav`
  execFileSync('say', ['-v', voice, '-r', String(rate), '-o', aiff, L.text])
  run(['-i', aiff, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ar', String(SR), '-ac', '1', wav])
  const d = dur(wav)
  if (i > 0) t += L.moral ? MORAL_GAP : GAP
  const samples = decode(wav)
  // mouth envelope per frame
  const env = [], win = Math.round(SR / FPS)
  let mx = 1e-6
  for (let f = 0; f * win < samples.length; f++) {
    let s = 0
    for (let k = f * win; k < Math.min(samples.length, (f + 1) * win); k++) s += samples[k] * samples[k]
    const r = Math.sqrt(s / win); env.push(r); mx = Math.max(mx, r)
  }
  lines.push({ ...L, i, start: +t.toFixed(3), end: +(t + d).toFixed(3), dur: d, env: env.map((v) => +Math.min(1, v / mx * 1.3).toFixed(2)), samples })
  t += d
})
const TOTAL = +(t + TAIL).toFixed(3)

// ---------- caption words (timed by letters, ellipses take longer) ----------
for (const L of lines) {
  const words = L.text.split(/\s+/)
  const weight = words.map((w) => w.replace(/[^a-zA-Z']/g, '').length + 2 + (/[.,!?]$/.test(w) ? 3 : 0) + (/\.\.\.$/.test(w) ? 5 : 0))
  const total = weight.reduce((a, b) => a + b, 0)
  let acc = 0
  L.words = words.map((w, k) => {
    const s = L.start + (acc / total) * L.dur; acc += weight[k]
    const clean = w.replace(/[^a-zA-Z']/g, '').toLowerCase()
    return { w, s: +s.toFixed(3), key: L.key.includes(clean) }
  })
  // chunks of 2-4 words, breaking after punctuation
  const chunks = []; let cur = []
  L.words.forEach((W, k) => {
    cur.push(W)
    const punct = /[.,!?]$/.test(W.w)
    if (cur.length >= 3 || (punct && cur.length >= 1) || k === L.words.length - 1) {
      // avoid a lonely 1-word chunk mid-line unless it ends with punctuation
      chunks.push(cur); cur = []
    }
  })
  L.chunks = chunks.map((c, k) => ({ words: c.map((x) => ({ w: x.w, key: x.key })), s: c[0].s,
    e: k < chunks.length - 1 ? chunks[k + 1][0].s : L.end + 0.15 }))
}

// ---------- shots ----------
const shots = []
lines.forEach((L) => { if (L.shot) shots.push({ n: L.shot, start: shots.length === 0 ? 0 : +(L.start - 0.08).toFixed(3) }) })
shots.forEach((s, k) => { s.end = k < shots.length - 1 ? shots[k + 1].start : TOTAL })

// ---------- sound effects with ffmpeg ----------
const sfx = {
  pop: "sin(2*PI*(900*t-3200*t*t))*exp(-28*t)",
  boing: "sin(2*PI*170*t+9*sin(2*PI*11*t)*exp(-2.5*t))*exp(-3.5*t)*min(1,t*300)",
  whoosh: "(random(0)*2-1)*pow(sin(PI*t/0.38),2)",
  dig: "(random(0)*2-1)*exp(-35*t)",
  chirp: "sin(2*PI*(2600*t+11000*t*t))*sin(PI*t/0.085)",
  sadnote: "(sin(2*PI*110*t)+0.5*sin(2*PI*164.8*t)+0.25*sin(2*PI*220*t))*exp(-1.1*t)*min(1,t*8)",
  chime: "(sin(2*PI*1046.5*t)*exp(-2*t)+0.8*sin(2*PI*1318.5*t)*exp(-2.2*t)+0.7*sin(2*PI*1568*t)*exp(-2.4*t)+0.4*sin(2*PI*2093*t)*exp(-3*t))*min(1,t*200)",
  rumble: "(random(0)*2-1)",
}
const sfxDur = { pop: 0.15, boing: 0.8, whoosh: 0.38, dig: 0.12, chirp: 0.085, sadnote: 2.6, chime: 2.8, rumble: 1.3 }
const sfxFilter = { whoosh: 'bandpass=f=900:width_type=o:w=2.5', dig: 'bandpass=f=2500:width_type=o:w=1.5', rumble: 'lowpass=f=110,lowpass=f=110,volume=4' }
const S = {}
for (const [k, expr] of Object.entries(sfx)) {
  const f = `audio/sfx/${k}.wav`
  run(['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=${SR}:d=${sfxDur[k]}`, ...(sfxFilter[k] ? ['-af', sfxFilter[k]] : []), f])
  S[k] = normalize(decode(f), 1)
}
run(['-f', 'lavfi', '-i', `anoisesrc=color=brown:d=${Math.ceil(TOTAL) + 1}:r=${SR}:a=0.5:seed=7`, '-af', 'lowpass=f=400,highpass=f=60', 'audio/sfx/wind.wav'])
S.wind = normalize(decode('audio/sfx/wind.wav'), 1)

// music-box notes
const noteFreq = (m) => 440 * Math.pow(2, (m - 69) / 12)
const NOTE = {}
function note(m, kind = 'box') {
  const key = kind + m
  if (NOTE[key]) return NOTE[key]
  const f = noteFreq(m), file = `audio/sfx/${key}.wav`
  const expr = kind === 'box'
    ? `(sin(2*PI*${f}*t)*exp(-3.5*t)+0.3*sin(2*PI*${2 * f}*t)*exp(-6*t)+0.12*sin(2*PI*${3 * f}*t)*exp(-9*t))*min(1,t*250)`
    : `(sin(2*PI*${f}*t)+0.4*sin(2*PI*${2 * f}*t)*exp(-4*t))*exp(-2.2*t)*min(1,t*120)`
  run(['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=${SR}:d=1.8`, file])
  return (NOTE[key] = normalize(decode(file), 1))
}
function normalize(a, peak) { let m = 1e-9; for (const v of a) m = Math.max(m, Math.abs(v)); const g = peak / m; return a.map((v) => v * g) }

// ---------- mix ----------
const N = Math.ceil(TOTAL * SR)
const Lc = new Float32Array(N), Rc = new Float32Array(N)
function place(buf, at, gain, pan = 0) {
  const o = Math.round(at * SR), gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan)
  for (let i = 0; i < buf.length && o + i < N; i++) { if (o + i < 0) continue; Lc[o + i] += buf[i] * gl; Rc[o + i] += buf[i] * gr }
}
// voices on top
for (const L of lines) place(normalize(L.samples, 0.85), L.start, 1, 0)

const shotT = (n) => shots.find((s) => s.n === n)
const LN = (txt) => lines.find((l) => l.text.startsWith(txt))
const sad0 = shotT('others').start, sad1 = shotT('bramble').start, moralT = lines.at(-1).start
// music bed (about 18 dB under the voice)
const BED = 0.11
const happyMel = [72, 76, 79, 76, 74, 77, 81, 79, 72, 76, 79, 84, 81, 79, 76, 74]
const happyBass = [48, 43, 45, 41]
const sadMel = [69, 64, 67, 62, 64, 60, 62, 57]
const sadBass = [45, 40, 43, 38]
let bt = 0.0, k = 0
while (bt < TOTAL - 0.8) {
  const sad = bt >= sad0 - 0.1 && bt < sad1 - 0.1
  const step = sad ? 0.62 : (bt >= moralT - 0.6 ? 0.5 : 0.36)
  const mel = sad ? sadMel : happyMel, bass = sad ? sadBass : happyBass
  const fade = Math.min(1, (TOTAL - bt) / 1.5)
  place(note(mel[k % mel.length]), bt, BED * fade * (k % 2 ? 0.75 : 1), (k % 3 - 1) * 0.3)
  if (k % 4 === 0) place(note(bass[(k / 4) % bass.length], 'pluck'), bt, BED * 0.9 * fade, 0)
  bt += step; k++
}

// ambience: birds in the warm places, wind in the grey and snowy ones
const ambAt = (tt) => (tt < sad0 || tt >= moralT - 0.6) ? 'birds' : 'wind'
for (let tt = 0.3; tt < TOTAL - 0.5; tt += 1.3 + 0.9 * Math.abs(Math.sin(tt * 7.3))) {
  if (ambAt(tt) !== 'birds') continue
  const pan = Math.sin(tt * 3.1) * 0.7
  for (let c = 0; c < 3; c++) place(S.chirp, tt + c * 0.11, 0.05, pan)
}
const w0 = Math.round(sad0 * SR), w1 = Math.round((moralT - 0.6) * SR)
for (let i = w0; i < w1 && i < N; i++) {
  const tt = i / SR, edge = Math.min(1, (i - w0) / SR / 0.8, (w1 - i) / SR / 0.8)
  const g = 0.09 * edge * (0.6 + 0.4 * Math.sin(tt * 1.7) * Math.sin(tt * 0.6 + 1))
  Lc[i] += S.wind[i % S.wind.length] * g; Rc[i] += S.wind[(i + 5000) % S.wind.length] * g
}

// events
const events = []
const ev = (type, at, gain, pan = 0) => { events.push({ type, t: +at.toFixed(3) }); place(S[type], at, gain, pan) }
shots.slice(1).forEach((s) => ev('whoosh', s.start - 0.15, 0.12))
const wordT = (li, word) => LN(li).words.find((w) => w.w.toLowerCase().startsWith(word)).s
const mine = LN('Mine').words
ev('pop', mine[0].s, 0.35); ev('pop', mine[1].s, 0.35, 0.3); ev('pop', mine[3].s, 0.4, -0.3)
ev('pop', wordT('He hid', 'rocks'), 0.25, -0.4); ev('pop', wordT('He hid', 'logs'), 0.25, 0.4)
ev('boing', LN('Hey').start - 0.12, 0.45)
ev('whoosh', wordT('Nope', 'nope') + 0.05, 0.25) // tail flick
ev('pop', wordT('Nope', 'nope'), 0.3)
for (const w of LN('Then winter').words.filter((w) => w.w.startsWith('dug'))) for (let c = 0; c < 3; c++) ev('dig', w.s + c * 0.13, 0.22, (c - 1) * 0.4)
for (let c = 0; c < 3; c++) ev('dig', LN('and dug').start + c * 0.13, 0.22)
ev('boing', LN('Where').start - 0.05, 0.3)
ev('sadnote', shotT('twist').start - 0.05, 0.35)
ev('rumble', LN("He'd").end + 0.05, 0.4)
for (let c = 0; c < 4; c++) ev('dig', shotT('bramble').start + 0.1 + c * 0.32, 0.12, 0.3) // soft steps in the snow
ev('chime', moralT - 0.35, 0.3)

// limit and write
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(Lc[i]), Math.abs(Rc[i]))
const g = pk > 0.95 ? 0.95 / pk : 1
const wav = Buffer.alloc(44 + N * 4)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVE', 8); wav.write('fmt ', 12)
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24)
wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) {
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Lc[i] * g)) * 32767), 44 + i * 4)
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rc[i] * g)) * 32767), 46 + i * 4)
}
fs.writeFileSync('audio/mix.wav', wav)

// timeline for the page
const TL = {
  total: TOTAL, fps: FPS,
  lines: lines.map(({ samples, ...L }) => L),
  shots, events,
}
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify(TL) + ';\n')
console.log('total', TOTAL, 's')
for (const s of shots) console.log('shot', s.n.padEnd(8), s.start.toFixed(2), '-', s.end.toFixed(2), '(' + (s.end - s.start).toFixed(2) + 's)')
for (const L of lines) console.log(L.who, L.start.toFixed(2), L.end.toFixed(2), L.text)
