// Builds voices (say), measures them, writes timeline.js and audio/mix.wav with sound effects.
// usage: node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.dirname(new URL(import.meta.url).pathname)
const A = path.join(DIR, 'audio')
fs.mkdirSync(A, { recursive: true })
const run = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, ...o })
const dur = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()

const VOICE = { noob: ['Junior', '190'], pro: ['Daniel', '170'] }
const LINES = {
  n1: ['noob', 'I spent all my coins on a giant golden sword!'],
  p1: ['pro', 'Cool. Why does it smell like dessert?'],
  n2: ['noob', 'Today, I finally beat you!'],
  n3: ['noob', 'No, no, no! My sword is melting!'],
  p2: ['pro', "Dude. That's chocolate."],
  n4: ['noob', 'What?!'],
  p3: ['pro', 'Honestly? Great chocolate.'],
}
const D = {}, ENV = {}
for (const [id, [who, text]] of Object.entries(LINES)) {
  const aiff = path.join(A, id + '.aiff'), wav = path.join(A, id + '.wav')
  run('say', ['-v', VOICE[who][0], '-r', VOICE[who][1], '-o', aiff, text])
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ar', '44100', '-ac', '1', wav])
  D[id] = dur(wav)
  // mouth levels: loudness per 1/30 s, 0..1
  const raw = run('ffmpeg', ['-v', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-']).buffer
  const f = new Float32Array(raw.buffer ? raw.buffer : raw, raw.byteOffset || 0, Math.floor((raw.byteLength || raw.length) / 4))
  const win = Math.round(44100 / 30), env = []
  for (let i = 0; i + win <= f.length + win - 1; i += win) {
    let s = 0, n = 0
    for (let k = i; k < Math.min(f.length, i + win); k++) { s += f[k] * f[k]; n++ }
    env.push(Math.sqrt(s / Math.max(1, n)))
  }
  const mx = Math.max(...env, 1e-6)
  ENV[id] = env.map((v) => +Math.min(1, v / mx * 1.15).toFixed(2))
}

// ---- timeline ----
const lines = [], shots = [], ev = {}
let c = 0
const say = (id, t) => { lines.push({ id, who: LINES[id][0], text: LINES[id][1], start: +t.toFixed(3), end: +(t + D[id]).toFixed(3) }); return t + D[id] }
const shot = (name, s, e) => shots.push({ name, start: +s.toFixed(3), end: +e.toFixed(3) })
const r3 = (x) => +x.toFixed(3)

// 1 hook
let s = c, e = say('n1', 0.4); c = e + 0.3; shot('hook', s, c)
// 2 pro sniffs
s = c; ev.sniff = r3(s + 0.15); e = say('p1', s + 0.95); c = e + 0.3; shot('pro', s, c)
// 3 duel: cloud slides off the sun
s = c; ev.charge = r3(s + 0.1); e = say('n2', s + 0.3); ev.cloudOut = r3(s + 0.5); ev.sunUp = r3(e + 0.1)
c = e + 1.2; shot('duel', s, c)
// 4 melt
s = c; ev.meltStart = r3(s + 0.05); ev.flash = ev.meltStart
e = say('n3', s + 0.45); c = e + 0.6; shot('melt', s, c)
// 5 reveal
s = c; ev.meltEnd = r3(s + 1.5); e = say('p2', s + 0.25); ev.reveal = r3(s + 0.25)
ev.shock = r3(e + 0.12); e = say('n4', ev.shock + 0.05); c = e + 0.45; shot('reveal', s, c)
// 6 end
s = c; ev.bite = r3(s + 0.15); ev.stamp = r3(s + 0.3); e = say('p3', s + 0.8); ev.trombone = r3(e + 0.15)
c = e + 1.9; shot('end', s, c)
ev.drips = [0, 1, 2, 3, 4, 5].map((k) => r3(ev.meltStart + 0.35 + k * 0.45))
ev.chews = [ev.bite + 0.35, ev.bite + 0.6].map(r3)
const total = r3(c)
fs.writeFileSync(path.join(DIR, 'timeline.js'), 'window.TL = ' + JSON.stringify({ total, shots, lines, ev, env: ENV }) + ';\n')
console.log('total', total, 's'); console.table(shots); console.table(lines.map((l) => ({ id: l.id, start: l.start, end: l.end })))

// ---- sound effects ----
const fx = {
  whoosh: ['anoisesrc=d=0.45:c=pink:a=0.6', 'highpass=f=700,lowpass=f=5000,afade=t=in:d=0.2,afade=t=out:st=0.22:d=0.23,volume=0.35'],
  stamp: ["aevalsrc='0.9*sin(2*PI*(55+160*exp(-t*25))*t)*exp(-t*7)+0.25*(random(0)*2-1)*exp(-t*40)':d=0.6", 'volume=1.0'],
  ting: ["aevalsrc='0.5*(sin(2*PI*2093*t)+0.5*sin(2*PI*3136*t))*exp(-t*9)':d=0.6", 'volume=0.5'],
  sniff: ['anoisesrc=d=0.28:c=pink:a=0.7', 'highpass=f=1200,lowpass=f=6500,tremolo=f=9:d=0.9,afade=t=in:d=0.03,afade=t=out:st=0.15:d=0.13,volume=0.55'],
  swell: ["aevalsrc='0.3*sin(2*PI*(140+150*t)*t)*(t/2.2)+0.12*(random(0)*2-1)*(t/2.2)':d=2.2", 'lowpass=f=2800,afade=t=out:st=2.0:d=0.2,volume=0.7'],
  drip: ["aevalsrc='0.55*sin(2*PI*(1400-1800*t)*t)*exp(-t*22)':d=0.2", 'volume=0.7'],
  squelch: ['anoisesrc=d=0.8:c=brown:a=0.9', 'lowpass=f=700,tremolo=f=13:d=0.9,afade=t=in:d=0.05,afade=t=out:st=0.4:d=0.4,volume=1.1'],
  pop: ["aevalsrc='0.6*sin(2*PI*(900-600*t*8)*t)*exp(-t*18)':d=0.25", 'volume=0.6'],
  chomp: ["aevalsrc='0.9*(random(0)*2-1)*exp(-t*30)':d=0.22", 'lowpass=f=1800,volume=0.9'],
  trombone: ["aevalsrc='0.35*(sin(2*PI*F*t)+0.5*sin(4*PI*F*t)+0.3*sin(6*PI*F*t))*if(lt(mod(t,0.42),0.38),1,0)':d=1.9", 'volume=0.6'],
}
fx.trombone[0] = fx.trombone[0].replace(/F/g, '(if(lt(t,0.42),311,if(lt(t,0.84),294,if(lt(t,1.26),277,262+6*sin(2*PI*6*t)))))')
  .replace('if(lt(mod(t,0.42),0.38),1,0)', 'if(lt(t,1.26),if(lt(mod(t,0.42),0.38),1,0),exp(-(t-1.26)*1.5))')
for (const [name, [src, af]] of Object.entries(fx)) {
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', src, '-af', af, '-ar', '44100', '-ac', '1', path.join(A, 'fx_' + name + '.wav')])
}

// ---- mix ----
const cues = [] // [file, time, gain]
for (const l of lines) cues.push([l.id + '.wav', l.start, 1.6])
for (const sh of shots.slice(1)) cues.push(['fx_whoosh.wav', Math.max(0, sh.start - 0.15), 1])
cues.push(['fx_stamp.wav', 0.0, 1])
;[0.7, 1.0, 1.3, 1.7].forEach((t) => cues.push(['fx_ting.wav', t, 0.5]))
cues.push(['fx_sniff.wav', ev.sniff, 1], ['fx_sniff.wav', ev.sniff + 0.45, 1])
cues.push(['fx_swell.wav', ev.sunUp - 0.9, 1])
cues.push(['fx_stamp.wav', ev.meltStart, 0.6])
ev.drips.forEach((t) => cues.push(['fx_drip.wav', t, 0.9]))
cues.push(['fx_squelch.wav', ev.meltStart + 1.2, 1], ['fx_squelch.wav', ev.meltEnd - 0.3, 1])
cues.push(['fx_pop.wav', ev.reveal, 1], ['fx_pop.wav', ev.shock, 1])
cues.push(['fx_chomp.wav', ev.bite, 1])
ev.chews.forEach((t) => cues.push(['fx_chomp.wav', t, 0.7]))
cues.push(['fx_stamp.wav', ev.stamp, 0.9])
cues.push(['fx_trombone.wav', ev.trombone, 1])
const args = ['-y', '-v', 'error']
cues.forEach(([f]) => args.push('-i', path.join(A, f)))
const parts = cues.map(([, t, g], i) => `[${i}]adelay=${Math.round(t * 1000)}:all=1,volume=${g}[a${i}]`)
const filt = parts.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') +
  `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad,atrim=0:${total}[out]`
args.push('-filter_complex', filt, '-map', '[out]', '-ar', '44100', '-ac', '2', path.join(A, 'mix.wav'))
run('ffmpeg', args)
console.log('mix.wav', dur(path.join(A, 'mix.wav')).toFixed(2), 's')
