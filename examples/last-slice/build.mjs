// build.mjs — makes the voices (Mac `say`), sound effects (ffmpeg), the shared timeline (timeline.js)
// and the final audio mix (audio/mix.wav). Shot lengths come from the real, trimmed voice lengths.
// Run: node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const SR = 48000
const NARR = { voice: 'Daniel', rate: 220 }
const MUM = { voice: 'Moira', rate: 185 }

// Each shot has one or more spoken parts. key = the word shown in yellow.
// sfx: {at:'start'|'end'|<sec from first line start>, or word:<word>, name, gain, shift}
const P = (who, text, key, extra = {}) => ({ who, text, key, ...extra })
const SHOTS = [
  { scene: 'cuHook', pre: 0, parts: [P(NARR, 'I got grounded for a slice of pizza.', 'grounded'), P(NARR, 'I never even ate it.', 'never')],
    sfx: [{ at: 'start', name: 'pop', gain: 0.5 }, { word: 'never', name: 'pop', gain: 0.35 }] },
  { scene: 'bedroom', parts: [P(NARR, 'Three a.m. I wake up starving.', 'starving.', { say: 'Three A M. I wake up starving.' }), P(NARR, 'And there is one slice left in the fridge.', 'one')],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 0.05, name: 'boing', gain: 0.6 }, { word: 'one', name: 'pop', gain: 0.4 }] },
  { scene: 'cuGrin', parts: [P(NARR, 'Mission: get the slice.', 'Mission:'), P(NARR, 'Do not wake up Mum.', 'Mum.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 0.2, name: 'pop', gain: 0.6 }] },
  { scene: 'hallway', parts: [P(NARR, 'Mum sleeps like a guard dog.', 'guard'), P(NARR, 'I tiptoed past her room.', 'tiptoed')],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 'start', name: 'tiptoe', gain: 0.7 }] },
  { scene: 'stairs', parts: [P(NARR, 'Step one.', 'one.'), P(NARR, 'Creak!', 'Creak!', { gap: 0.25 })],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'Creak!', name: 'creak', gain: 0.9, shift: -0.3 }] },
  { scene: 'cuSweat', parts: [P(NARR, 'The snoring stopped.', 'stopped.'), P(NARR, 'So did my heart.', 'heart.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'stopped.', name: 'sting', gain: 0.4 }] },
  { scene: 'cuPhew', parts: [P(NARR, 'Then it started again. Phew.', 'Phew.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'Phew.', name: 'pop', gain: 0.5 }] },
  { scene: 'fridge', parts: [P(NARR, 'I opened the fridge.', 'fridge.'), P(NARR, 'It was like opening the sun.', 'sun.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 0.3, name: 'aah', gain: 0.55 }] },
  { scene: 'crash', parts: [P(NARR, 'I grabbed the box, and my elbow hit every pan we own.', 'every')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'hit', name: 'crash', gain: 0.85 }, { at: 'end', name: 'thud', gain: 0.9, shift: -0.15 }] },
  { scene: 'cuDead', parts: [P(NARR, 'So I did the smart thing.', 'smart'), P(NARR, 'I played dead.', 'dead.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'dead.', name: 'boing', gain: 0.55 }] },
  { scene: 'twist', post: 0.6, parts: [P(NARR, 'Then the light came on.', 'light')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'on.', name: 'click', gain: 0.9 }, { word: 'on.', name: 'scratch', gain: 0.8, shift: 0.12 }] },
  { scene: 'cuMum', parts: [P(MUM, 'Looking for this?', 'this?'), P(MUM, 'Mmm. Still warm.', 'warm.')],
    sfx: [{ at: 'start', name: 'sting', gain: 0.6 }] },
  { scene: 'cuShock', parts: [P(NARR, 'She was never asleep.', 'never'), P(NARR, 'The snoring was a recording!', 'recording!')],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 0.02, name: 'pop', gain: 0.6 }, { word: 'recording!', name: 'boing', gain: 0.45 }] },
  { scene: 'cuPoint', parts: [P(MUM, "You're grounded.", 'grounded.')],
    sfx: [{ at: 'start', name: 'whoosh' }, { word: 'grounded.', name: 'thud', gain: 0.6 }] },
  { scene: 'cuWhat', parts: [P(NARR, 'For what?!', 'what?!', { say: 'For WHAT?' }), P(MUM, 'For being up at three a.m.', 'three', { say: 'For being up at three A M.' })],
    sfx: [{ at: 'start', name: 'whoosh' }, { at: 0.0, name: 'pop', gain: 0.6 }] },
  { scene: 'cuOutro', post: 0.35, parts: [P(NARR, 'So yeah. I got grounded for a slice of pizza.', 'grounded'), P(NARR, 'I never even ate it.', 'never')],
    sfx: [{ at: 'start', name: 'whoosh' }] },
]

const run = (cmd, args, opts = {}) => { try { return execFileSync(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 30, ...opts }) } catch (e) { console.error(cmd, args.join(' ').slice(0, 300), '\n', String(e.stderr)); process.exit(1) } }
fs.mkdirSync('audio/lines', { recursive: true })
fs.mkdirSync('audio/sfx', { recursive: true })

const readPCM = (file) => {
  const buf = run('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1'])
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4).slice()
}
const probe = (file) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()

// ---------- 1. voices ----------
const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,' +
             'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse'
let n = 0
for (const s of SHOTS) for (const p of s.parts) {
  const id = String(++n).padStart(2, '0')
  p.wav = `audio/lines/L${id}.wav`
  run('say', ['-v', p.who.voice, '-r', String(p.who.rate), '-o', `audio/lines/L${id}.aiff`, p.say || p.text])
  run('ffmpeg', ['-y', '-v', 'error', '-i', `audio/lines/L${id}.aiff`, '-af', trim, '-ar', String(SR), '-ac', '1', p.wav])
  p.dur = probe(p.wav)
}

// ---------- 2. timeline ----------
const PUNCT = /[.,?!:]$/
let cursor = 0
const shots = [], lines = [], captions = [], events = [], voices = []
SHOTS.forEach((s, i) => {
  const pre = s.pre ?? 0.08, post = s.post ?? 0.12
  const start = cursor
  let t = start + pre
  const allWords = []
  const shotLines = s.parts.map((p, j) => {
    if (j > 0) t += p.gap ?? 0.12
    const ls = t, le = t + p.dur; t = le
    voices.push({ wav: p.wav, t: ls })
    lines.push({ shot: i, speaker: p.who === MUM ? 'mum' : 'me', text: p.text, start: r3(ls), end: r3(le) })
    // word times: spread the line duration by character weight (+ a pause weight after punctuation)
    const words = p.text.split(/\s+/)
    const weights = words.map((w) => w.length + 1.5 + (PUNCT.test(w) ? 3 : 0))
    const total = weights.reduce((a, b) => a + b, 0)
    let acc = 0
    const wt = words.map((w, k) => { const x = ls + (acc / total) * p.dur; acc += weights[k]; return { w, t: x } })
    allWords.push(...wt)
    return { p, ls, le, wt }
  })
  const lineStart = shotLines[0].ls, lineEnd = t, end = lineEnd + post
  cursor = end
  shots.push({ i, scene: s.scene, start: r3(start), end: r3(end), lineStart: r3(lineStart), lineEnd: r3(lineEnd),
    lines: shotLines.map((x) => ({ speaker: x.p.who === MUM ? 'mum' : 'me', start: r3(x.ls), end: r3(x.le) })) })
  shotLines.forEach(({ p, wt }, j) => {
    // caption chunks of up to 3 words, closing early on punctuation
    const chunks = []; let cur = []
    wt.forEach((x) => { cur.push(x); if (cur.length >= 3 || PUNCT.test(x.w)) { chunks.push(cur); cur = [] } })
    if (cur.length) chunks.push(cur)
    for (let k = chunks.length - 2; k >= 0; k--) if (chunks[k].length === 1 && !PUNCT.test(chunks[k][0].w)) chunks.splice(k, 2, [...chunks[k], ...chunks[k + 1]])
    const nextStart = j < shotLines.length - 1 ? shotLines[j + 1].ls : end
    chunks.forEach((c, k) => {
      const cs = c[0].t, ce = k < chunks.length - 1 ? chunks[k + 1][0].t : nextStart
      captions.push({ shot: i, speaker: p.who === MUM ? 'mum' : 'me', start: r3(cs), end: r3(ce), words: c.map((x) => ({ w: x.w, key: x.w === p.key })) })
    })
  })
  for (const fx of s.sfx || []) {
    let x
    if (fx.at === 'start') x = start
    else if (fx.at === 'end') x = lineEnd
    else if (typeof fx.at === 'number') x = lineStart + fx.at
    else if (fx.word) { const hit = allWords.find((w) => w.w === fx.word); x = hit ? hit.t : lineStart }
    x += fx.shift || 0
    events.push({ t: r3(Math.max(0, x)), name: fx.name, gain: fx.gain ?? 0.35, shot: i })
  }
})
const DURATION = r3(cursor)
function r3(x) { return Math.round(x * 1000) / 1000 }

// snoring under the hallway + stairs, stops on shot 6, back on shot 7
const S = (name) => shots.find((x) => x.scene === name)
const snore = [{ from: S('hallway').start, to: S('cuSweat').lineStart + 0.3 }, { from: S('cuPhew').start + 0.15, to: S('cuPhew').end }]
for (const z of snore) for (let t = z.from; t < z.to - 0.6; t += 1.6) events.push({ t: r3(t), name: 'snore', gain: 0.45, shot: -1 })

fs.writeFileSync('timeline.js', '// generated by build.mjs — do not edit\nwindow.TIMELINE = ' +
  JSON.stringify({ duration: DURATION, fps: 30, shots, lines, captions, events, snore }, null, 1) + '\n')

// ---------- 3. sound effects (all made with ffmpeg) ----------
const SFX = {
  whoosh: ['anoisesrc=d=0.35:c=pink:a=0.6:seed=7', 'highpass=f=600,lowpass=f=5000,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2'],
  pop: ["aevalsrc='sin(2*PI*(300*t+5000*t*t))*exp(-28*t)':d=0.15", 'volume=0.9'],
  boing: ["aevalsrc='sin(2*PI*(180*t+1.6*sin(2*PI*14*t)*(1-exp(-2*t))*12))*exp(-4*t)*0.8':d=0.7", 'lowpass=f=2500'],
  thud: ["aevalsrc='(sin(2*PI*(90*t-60*t*t))*exp(-10*t)+0.5*(random(1)*2-1)*exp(-35*t))':d=0.45", 'lowpass=f=900,volume=1.4'],
  click: ["aevalsrc='(random(3)*2-1)*exp(-300*t)+0.4*sin(2*PI*2200*t)*exp(-120*t)':d=0.06", 'volume=1.0'],
  creak: ["aevalsrc='0.45*sin(2*PI*(140*t+25*sin(2*PI*2.5*t)/6)+4*sin(2*PI*38*t))*(1-exp(-30*t))*exp(-1.6*t)':d=0.75", 'highpass=f=150,lowpass=f=3000'],
  scratch: ["aevalsrc='0.7*sin(2*PI*(1100*t-900*t*t*3))*lt(t,0.32)+0.35*(random(5)*2-1)*lt(t,0.32)':d=0.4", 'bandpass=f=1400:w=1500,volume=1.6,afade=t=out:st=0.25:d=0.13'],
  sting: ["aevalsrc='0.5*(sin(2*PI*110*t)+0.6*sin(2*PI*116.5*t)+0.4*sin(2*PI*220*t))*exp(-2.2*t)':d=1.2", 'volume=1.0'],
  aah: ["aevalsrc='0.22*(sin(2*PI*523*t)+sin(2*PI*659*t)+sin(2*PI*784*t)+0.6*sin(2*PI*1046*t))*(1+0.15*sin(2*PI*5*t))*min(1,t*4)*min(1,(1.6-t)*3)':d=1.6", 'lowpass=f=4000'],
  snore: ["aevalsrc='(random(9)*2-1)*0.6*pow(sin(PI*t/1.25),4)*lt(t,1.25)+0.25*sin(2*PI*70*t)*pow(sin(PI*t/1.25),4)*lt(t,1.25)':d=1.5", 'lowpass=f=500,volume=1.2'],
  tiptoe: ["aevalsrc='0.9*lt(mod(t,0.32),0.02)*(random(4)*2-1)*exp(-60*mod(t,0.32))+0.4*sin(2*PI*1800*t)*exp(-90*mod(t,0.32))':d=" + (S('hallway').end - S('hallway').start + 0.1).toFixed(2), 'highpass=f=800'],
}
// a pan crash = several metal clangs, built from inharmonic sines
const clang = (f, d) => `(sin(2*PI*${f}*(t-${d}))+0.7*sin(2*PI*${(f * 2.76).toFixed(0)}*(t-${d}))+0.5*sin(2*PI*${(f * 5.4).toFixed(0)}*(t-${d})))*exp(-5*(t-${d}))*gte(t,${d})`
SFX.crash = [`aevalsrc='0.22*(${clang(420, 0)}+${clang(610, 0.11)}+${clang(350, 0.24)}+${clang(780, 0.37)}+${clang(500, 0.55)})+0.5*(random(2)*2-1)*exp(-14*t)':d=1.5`, 'volume=1.0']
for (const [name, [src, af]] of Object.entries(SFX)) {
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', src, '-af', af, '-ar', String(SR), '-ac', '1', `audio/sfx/${name}.wav`])
}

// quiet sneaky beat: kick + hat + plucky bass (ffmpeg-made), muted during the twist freeze
const B = 0.44 // seconds per beat (~136 bpm)
const bassNotes = [55, 55, 65.4, 61.7, 55, 55, 49, 51.9].map((f) => f * 2)
const bassExpr = bassNotes.map((f, k) => `${f}*eq(mod(floor(t/${B}),8),${k})`).join('+')
run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
  `aevalsrc='0.55*sin(2*PI*55*mod(t,${B * 2}))*exp(-14*mod(t,${B * 2}))+0.12*(random(11)*2-1)*exp(-70*mod(t+${B / 2},${B}))+0.22*sin(2*PI*(${bassExpr})*t)*exp(-7*mod(t,${B}))':d=${(DURATION + 1).toFixed(2)}`,
  '-af', 'lowpass=f=6000', '-ar', String(SR), '-ac', '1', 'audio/sfx/beat.wav'])

// ---------- 4. mix ----------
const N = Math.ceil((DURATION + 0.05) * SR)
const mix = new Float32Array(N)
const add = (pcm, t, gain) => { const o = Math.round(t * SR); for (let k = 0; k < pcm.length && o + k < N; k++) if (o + k >= 0) mix[o + k] += pcm[k] * gain }
// beat (with a gap at the twist)
const beat = readPCM('audio/sfx/beat.wav')
const tw = S('twist'), twistHit = events.find((e) => e.name === 'click').t
for (let k = 0; k < N; k++) {
  const t = k / SR
  let g = 0.16
  if (t > twistHit - 0.05 && t < S('cuMum').start + 0.6) g = 0
  if (t > DURATION - 0.3) g *= Math.max(0, (DURATION - t) / 0.3)
  mix[k] += (beat[k] || 0) * g
}
const cache = {}
for (const e of events) add(cache[e.name] ||= readPCM(`audio/sfx/${e.name}.wav`), e.t, e.gain)
for (const v of voices) add(readPCM(v.wav), v.t, 1.0)
let peak = 0; for (const v of mix) peak = Math.max(peak, Math.abs(v))
const g = 0.95 / peak
for (let k = 0; k < N; k++) mix[k] = Math.tanh(mix[k] * g * 1.1) / Math.tanh(1.1)
run('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'pcm_s16le', 'audio/mix.wav'], { input: Buffer.from(mix.buffer) })

console.log('duration', DURATION, 's')
shots.forEach((s) => console.log(String(s.i + 1).padStart(2), s.scene.padEnd(9), s.start.toFixed(2), '→', s.end.toFixed(2), `(${(s.end - s.start).toFixed(2)}s)`, SHOTS[s.i].parts.map((p) => p.text).join(' / ')))
