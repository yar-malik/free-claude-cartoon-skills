// build.mjs: voices (say), sound effects (ffmpeg), music (plucked synth), mix, and timeline.js.
// node build.mjs   (run in this folder)
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, ...opts })
const ff = (args) => sh('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args])
const dur = (f) => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()
for (const d of ['audio', 'audio/lines', 'audio/sfx']) fs.mkdirSync(d, { recursive: true })

const NARR = ['Daniel', 185], GUS = ['Junior', 210]
// shot: which shot this line belongs to. pre: silence before this line (seconds).
const LINES = [
  { id: 'L1', who: 'narr', v: NARR, shot: 1, text: 'Gus has one letter to deliver before midnight.' },
  { id: 'L2', who: 'gus', v: GUS, shot: 2, text: 'In a storm?! Seriously?!' },
  { id: 'L3', who: 'narr', v: NARR, shot: 3, text: 'First, the wind threw him into a wall.' },
  { id: 'L4', who: 'gus', v: GUS, shot: 4, text: "I'm okay! I'm flat, but okay!" },
  { id: 'L5', who: 'narr', v: NARR, shot: 5, text: 'Then he landed in a puddle. A deep one.' },
  { id: 'L6', who: 'narr', v: NARR, shot: 6, text: 'Then the clock said one minute to midnight.' },
  { id: 'L7', who: 'gus', v: GUS, shot: 7, text: 'Nooo! Flap faster!' },
  { id: 'L8', who: 'narr', v: NARR, shot: 8, text: 'He made it to the top of the tallest tower. With one second to spare.' },
  { id: 'L9', who: 'narr', v: NARR, shot: 9, text: "But the letter wasn't for anyone in the city." },
  { id: 'L10', who: 'narr', v: NARR, shot: 10, pre: 0.7, text: 'It was for the animator.' },   // the one silent beat
  { id: 'L11', who: 'gus', v: GUS, shot: 11, pre: 0.8, text: 'Thank you!' },   // the reveal plays before it (tip + rain stop sounds),
  { id: 'L12', who: 'narr', v: NARR, shot: 12, text: 'Then the animator handed him another letter. Due before midnight.' },
  { id: 'L13', who: 'gus', v: GUS, shot: 13, text: 'Oh no.' },
]
// extra time AFTER a line, so the action in that shot can land (kept ≤ 0.3 s except where the action needs it)
const POST = { L2: 0.25, L3: 0.3, L4: 0.25, L5: 0.3, L7: 0.2, L9: 0.0, L11: 0.3, L13: 0.8 }
const GAP = 0.12

// ---- 1. voices ----
let t = 0
for (const L of LINES) {
  const aiff = `audio/lines/${L.id}.aiff`, wav = `audio/lines/${L.id}.wav`
  sh('say', ['-v', L.v[0], '-r', String(L.v[1]), '-o', aiff, L.text.replace('Nooo', 'Noooo')])
  ff(['-i', aiff, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000', '-ac', '1', wav])
  L.dur = +dur(wav).toFixed(3)
  // loudness per pose (12 per second), 0..1
  const pcm = sh('ffmpeg', ['-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '12000', '-'])
  const n = Math.ceil(L.dur * 12), loud = []
  for (let k = 0; k < n; k++) {
    let s = 0, c = 0
    for (let i = k * 1000; i < Math.min((k + 1) * 1000, pcm.length / 2); i++) { const v = pcm.readInt16LE(i * 2) / 32768; s += v * v; c++ }
    loud.push(c ? Math.sqrt(s / c) : 0)
  }
  const mx = loud.reduce((a, b) => Math.max(a, b), 1e-6); L.loud = loud.map((v) => +(v / mx).toFixed(2))
  t += (L.pre || 0)
  L.start = +t.toFixed(3)
  t += L.dur + (POST[L.id] || 0) + GAP
}
const TOTAL = +(t + 0.1).toFixed(3)

// shots: each starts with its first line (shot 1 at 0); the silent beat belongs to the shot it precedes
const shots = []
for (const L of LINES) if (!shots.find((s) => s.n === L.shot)) shots.push({ n: L.shot, start: L === LINES[0] ? 0 : +(L.start - (L.pre || 0)).toFixed(3) })
shots.forEach((s, i) => { s.end = i + 1 < shots.length ? shots[i + 1].start : TOTAL; s.dur = +(s.end - s.start).toFixed(3) })
const S = (n) => shots.find((s) => s.n === n)

// caption words: timed proportionally to word length inside each line, grouped in pages of 2-4 words
const words = []
for (const L of LINES) {
  const ws = L.text.split(' '), wts = ws.map((w) => w.replace(/[^\w']/g, '').length + 2), sum = wts.reduce((a, b) => a + b, 0)
  let acc = L.start, page = 0, inPage = 0
  ws.forEach((w, i) => {
    const d = L.dur * wts[i] / sum
    const left = ws.length - i, chars = ws.slice(i - inPage, i).join(' ').length
    // max 3 words and ~15 letters per page (so captions never shrink), never leave one word alone at the end
    const endSent = i > 0 && /[.!?]$/.test(ws[i - 1])
    if (inPage >= 1 && (endSent || ((inPage >= 3 || chars + w.length + 1 > 15) && !(left === 1 && w.length <= 4 && chars + w.length < 19)))) { page++; inPage = 0 }
    words.push({ w: w.toUpperCase(), start: +acc.toFixed(3), end: +(acc + d).toFixed(3), line: L.id, page: `${L.id}-${page}` })
    acc += d; inPage++
  })
}

// ---- 2. sound effects (ffmpeg only) ----
const SFX = {
  boink: ['-f', 'lavfi', '-i', 'aevalsrc=0.7*sin(2*PI*(650*t-900*t*t))*exp(-7*t):d=0.35:s=48000'],
  happy: ['-f', 'lavfi', '-i', 'aevalsrc=0.6*sin(2*PI*(380*t+900*t*t))*exp(-5*t):d=0.4:s=48000'],
  tap: ['-f', 'lavfi', '-i', 'aevalsrc=0.8*(sin(2*PI*1700*t)*exp(-70*t)+0.6*sin(2*PI*820*t)*exp(-45*t)):d=0.12:s=48000'],
  thump: ['-f', 'lavfi', '-i', 'aevalsrc=0.9*sin(2*PI*(130*t-90*t*t))*exp(-12*t):d=0.35:s=48000'],
  slide: ['-f', 'lavfi', '-i', 'aevalsrc=0.45*sin(2*PI*(1500*t-1000*t*t))*(1-exp(-40*t)):d=0.65:s=48000', '-af', 'afade=t=out:st=0.5:d=0.15'],
  sting: ['-f', 'lavfi', '-i', 'aevalsrc=0.22*(sin(2*PI*196*t)+sin(2*PI*233*t)+sin(2*PI*294*t)+sin(2*PI*370*t))*exp(-1.8*t)*(1-exp(-60*t)):d=1.6:s=48000'],
  squelch: ['-filter_complex', 'anoisesrc=d=0.32:c=brown:a=0.9:r=48000,lowpass=f=650,afade=t=out:st=0.06:d=0.26[n];aevalsrc=0.7*sin(2*PI*(320*t-420*t*t))*exp(-9*t):d=0.32:s=48000[s];[n][s]amix=inputs=2:normalize=0'],
  splash: ['-filter_complex', 'anoisesrc=d=0.5:c=white:a=0.7:r=48000,bandpass=f=2200:width_type=h:w=2500,afade=t=out:st=0.05:d=0.45[n];aevalsrc=0.6*sin(2*PI*(260*t-300*t*t))*exp(-8*t):d=0.5:s=48000[s];[n][s]amix=inputs=2:normalize=0'],
  whoosh: ['-filter_complex', 'anoisesrc=d=0.35:c=pink:a=0.6:r=48000,bandpass=f=1100:width_type=h:w=1400,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2'],
  thunder: ['-filter_complex', 'anoisesrc=d=0.08:c=white:a=0.9:r=48000,highpass=f=1500[c];anoisesrc=d=2.2:c=brown:a=1:r=48000,lowpass=f=260,afade=t=in:d=0.04,afade=t=out:st=0.3:d=1.9[r];[c][r]concat=n=2:v=0:a=1'],
  wind: ['-filter_complex', 'anoisesrc=d=2.4:c=pink:a=0.8:r=48000,bandpass=f=520:width_type=h:w=450,tremolo=f=1.6:d=0.6,afade=t=in:d=0.3,afade=t=out:st=1.8:d=0.6'],
  rain: ['-filter_complex', `anoisesrc=d=${Math.ceil(TOTAL)}:c=pink:a=0.5:r=48000,highpass=f=900,lowpass=f=7000`],
}
for (const [k, a] of Object.entries(SFX)) ff([...a, '-ac', '1', `audio/sfx/${k}.wav`])

// ---- 3. music: plucked (Karplus-Strong) ukulele-ish loop, 110 bpm, C Am F G arpeggios ----
{
  const SR = 48000, N = Math.ceil(TOTAL * SR), out = new Float32Array(N)
  const bpm = 110, eighth = 60 / bpm / 2
  const chords = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
  const pat = [0, 2, 1, 3, 2, 1, 3, 2]
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let k = 0; k * eighth < TOTAL; k++) {
    const ch = chords[Math.floor(k / 8) % 4], midi = ch[pat[k % 8]], f = 440 * 2 ** ((midi - 69) / 12)
    const L = Math.round(SR / f), buf = Float32Array.from({ length: L }, rnd)
    const s0 = Math.round(k * eighth * SR), len = Math.min(N - s0, Math.round(SR * 0.9))
    for (let i = 0, p = 0; i < len; i++) {
      const nx = (p + 1) % L, v = buf[p]
      buf[p] = 0.996 * 0.5 * (buf[p] + buf[nx]); p = nx
      out[s0 + i] += v * (k % 2 ? 0.5 : 0.7)
    }
  }
  const b = Buffer.alloc(44 + N * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(N * 2, 40)
  let mx = 1e-6; for (const v of out) mx = Math.max(mx, Math.abs(v))
  for (let i = 0; i < N; i++) b.writeInt16LE(Math.round(out[i] / mx * 0.9 * 32767), 44 + i * 2)
  fs.writeFileSync('audio/music.wav', b)
}

// ---- 4. sound events (also used by the page: lightning flashes, timing of actions) ----
const ev = []
const at = (name, time, vol = 1) => ev.push({ name, t: +time.toFixed(3), vol })
for (const s of shots.slice(1)) at('whoosh', s.start - 0.12, 0.25)
const s2 = S(2), s3 = S(3), s4 = S(4), s5 = S(5), s6 = S(6), s7 = S(7), s8 = S(8), s9 = S(9), s11 = S(11), s12 = S(12), s13 = S(13)
// action times inside shots (fractions of the shot), shared with the page
const ACT = {
  flash2: s2.start + 0.05, splat3: s3.start + s3.dur * 0.55, pop4: s4.start + s4.dur * 0.78,
  land5: s5.start + s5.dur * 0.3, flash6: s6.start + 0.05, tick6: s6.start + s6.dur * 0.62,
  land8: s8.start + s8.dur * 0.18, grab9: s9.start + s9.dur * 0.55,
  tilt11: s11.start + 0.08, stop11: s11.start + 0.5,
  pat12: s12.start + s12.dur * 0.25, drop12: s12.start + s12.dur * 0.8, drip13: s13.start + s13.dur * 0.7,
}
for (const k in ACT) ACT[k] = Math.round(ACT[k] * 12) / 12   // actions land on pose boundaries
at('thunder', ACT.flash2 + 0.25, 0.9); at('thunder', ACT.flash6 + 0.25, 0.7)
at('wind', s3.start, 0.7); at('squelch', ACT.splat3, 1)
at('boink', ACT.pop4, 0.9)
at('slide', s5.start, 0.8); at('splash', ACT.land5, 0.9); at('boink', ACT.land5 + 0.6, 0.4); at('boink', ACT.land5 + 0.9, 0.35)
for (let k = 0; k < 3; k++) at('tap', s6.start + 0.3 + k * 0.5, 0.6)
at('tap', ACT.tick6, 1); at('thump', ACT.tick6, 0.5)
for (let k = 0; k < 10; k++) at('tap', s7.start + k * (2 / 12), 0.35)
at('thump', ACT.land8, 0.9)
at('sting', s9.start + 0.1, 0.9)
at('tap', ACT.tilt11, 0.6); at('happy', ACT.stop11 + 0.3, 0.6)
at('squelch', ACT.pat12, 1); at('tap', ACT.drop12, 0.8)
at('tap', ACT.drip13, 0.5)
const RAIN_STOP = ACT.stop11 + 0.6

// ---- 5. mix ----
const inputs = [], filters = []
const add = (file, delay, vol) => {
  const i = inputs.length / 2; inputs.push("-i", file)
  const ms = Math.max(0, Math.round(delay * 1000))
  filters.push(`[${i}:a]aresample=48000,volume=${vol},adelay=${ms}:all=1[a${i}]`)
}
for (const L of LINES) add(`audio/lines/${L.id}.wav`, L.start, 1.0)
for (const e of ev) add(`audio/sfx/${e.name}.wav`, e.t, (0.5 * e.vol).toFixed(3))
// rain bed: on until the can is tipped back, fading out; a little again at the very end (the loop)
{ const i = inputs.length / 2; inputs.push('-i', 'audio/sfx/rain.wav')
  filters.push(`[${i}:a]volume='if(lt(t,${RAIN_STOP}),0.16,if(lt(t,${RAIN_STOP + 0.8}),0.16*(1-(t-${RAIN_STOP})/0.8),if(gt(t,${ACT.drip13}),0.08,0)))':eval=frame[a${i}]`) }
{ const i = inputs.length / 2; inputs.push('-i', 'audio/music.wav'); filters.push(`[${i}:a]volume=0.07[a${i}]`) }
const n = inputs.length / 2
filters.push(`${Array.from({ length: n }, (_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0:duration=longest,atrim=0:${TOTAL},alimiter=limit=0.9,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[out]`)
fs.writeFileSync('audio/mix.filter', filters.join(';\n'))
ff([...inputs, '-/filter_complex', 'audio/mix.filter', '-map', '[out]', '-ac', '2', 'audio/mix.wav'])

// ---- 6. timeline.js ----
const TL = { total: TOTAL, lines: LINES.map(({ v, ...L }) => L), shots, words, events: ev, act: ACT, rainStop: RAIN_STOP }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify(TL) + ';\n')
console.log('total', TOTAL)
for (const s of shots) console.log(`shot ${s.n}: ${s.start.toFixed(2)}-${s.end.toFixed(2)} (${s.dur.toFixed(2)} s)`)
console.log('mix', dur('audio/mix.wav').toFixed(2), 's')
