// Builds voices (say), measures them, writes timeline.js and audio/mix.wav with sound effects.
// usage: node build.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.dirname(new URL(import.meta.url).pathname)
const A = path.join(DIR, 'audio')
fs.mkdirSync(A, { recursive: true })
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
const dur = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim()

const VOICE = { noob: ['Junior', '225'], pro: ['Daniel', '205'] }
const LINES = {
  n1: ['noob', 'Attempt one hundred. This is the one!'],
  p1: ['pro', 'You said that ninety-nine times.'],
  n2: ['noob', 'Jump! Jump! Jump!'],
  n3: ['noob', 'I made it!'],
  p2: ['pro', 'Nice. Now watch this.'],
  p3: ['pro', 'The lava is fake, bro.'],
  n4: ['noob', 'What?!'],
  n5: ['noob', 'Okay, my turn!'],
  p4: ['pro', "Oh. It's only fake for VIPs."],
}
const D = {}
for (const [id, [who, text]] of Object.entries(LINES)) {
  const aiff = path.join(A, id + '.aiff'), wav = path.join(A, id + '.wav')
  run('say', ['-v', VOICE[who][0], '-r', VOICE[who][1], '-o', aiff, text])
  // trim leading/trailing silence so timing matches what we hear
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ar', '44100', '-ac', '1', wav])
  D[id] = dur(wav)
}

// ---- timeline ----
const lines = [], shots = [], ev = {}
let c = 0
const say = (id, t) => { lines.push({ id, who: LINES[id][0], text: LINES[id][1], start: +t.toFixed(3), end: +(t + D[id]).toFixed(3) }); return t + D[id] }
const shot = (name, s, e) => shots.push({ name, start: +s.toFixed(3), end: +e.toFixed(3) })

// 1 hook
let s = c; let e = say('n1', 0.35); c = e + 0.25; shot('hook', s, c)
// 2 pro reacts
s = c; e = say('p1', s + 0.2); c = e + 0.35; shot('pro', s, c)
// 3 the run: jumps follow the three "Jump!" words
s = c; const n2s = s + 0.25; e = say('n2', n2s)
ev.jumps = [0, 1, 2].map((k) => +(n2s + k * D.n2 / 3).toFixed(3))
ev.jumpDur = +Math.min(0.62, D.n2 / 3).toFixed(3)
ev.land = +(ev.jumps[2] + ev.jumpDur).toFixed(3)
ev.wobbleEnd = +(ev.land + 0.55).toFixed(3)
e = say('n3', ev.wobbleEnd + 0.05); ev.cheer = +(ev.wobbleEnd).toFixed(3)
c = e + 0.3; shot('run', s, c)
// 4 pro walks across lava
s = c; e = say('p2', s + 0.2); ev.walkStart = +(e + 0.1).toFixed(3); ev.walkEnd = +(ev.walkStart + 1.9).toFixed(3)
c = ev.walkEnd + 0.1; shot('walk', s, c)
// 5 reveal + noob tries
s = c; e = say('p3', s + 0.15); ev.shock = +(e + 0.1).toFixed(3)
e = say('n4', ev.shock + 0.05); e = say('n5', e + 0.3)
ev.step = +(e + 0.1).toFixed(3); ev.sink = +(ev.step + 0.45).toFixed(3); ev.burn = +(ev.sink + 0.1).toFixed(3); ev.breakT = +(ev.burn + 0.7).toFixed(3)
c = ev.breakT + 0.6; shot('reveal', s, c)
// 6 respawn + twist
s = c; ev.respawn = +s.toFixed(3); ev.counter101 = +(s + 0.3).toFixed(3)
e = say('p4', s + 0.6); ev.trombone = +(e + 0.1).toFixed(3)
c = e + 1.4; shot('end', s, c)
const total = +c.toFixed(3)
fs.writeFileSync(path.join(DIR, 'timeline.js'), 'window.TL = ' + JSON.stringify({ total, shots, lines, ev }, null, 1) + ';\n')
console.log('total', total, 's'); console.table(shots); console.table(lines.map((l) => ({ id: l.id, start: l.start, end: l.end })))

// ---- sound effects ----
const fx = {
  whoosh: ['anoisesrc=d=0.45:c=pink:a=0.6', 'highpass=f=700,lowpass=f=5000,afade=t=in:d=0.2,afade=t=out:st=0.22:d=0.23,volume=0.35'],
  stamp: ["aevalsrc='0.9*sin(2*PI*(55+160*exp(-t*25))*t)*exp(-t*7)+0.25*(random(0)*2-1)*exp(-t*40)':d=0.6", 'volume=1.0'],
  boing: ["aevalsrc='0.45*sin(2*PI*(180*t+900*t*t)+2*sin(2*PI*18*t))*exp(-t*5)':d=0.4", 'volume=0.8'],
  thud: ["aevalsrc='0.9*sin(2*PI*(70+60*exp(-t*30))*t)*exp(-t*14)':d=0.35", 'volume=0.9'],
  fanfare: ["aevalsrc='0.3*(sgn(sin(2*PI*(if(lt(t,0.14),523,if(lt(t,0.28),659,if(lt(t,0.42),784,1047))))*t)))*exp(-mod(t,0.14)*4)*if(gt(t,0.42),exp(-(t-0.42)*2.5),1)':d=1.2", 'lowpass=f=3500,volume=0.45'],
  sizzle: ['anoisesrc=d=1.3:c=white:a=0.5', "highpass=f=2500,tremolo=f=23:d=0.7,afade=t=in:d=0.05,afade=t=out:st=0.7:d=0.6,volume=0.6"],
  poof: ['anoisesrc=d=0.6:c=brown:a=0.9', 'lowpass=f=1400,afade=t=out:st=0.02:d=0.55,volume=1.2'],
  trombone: ["aevalsrc='0.35*(sin(2*PI*F*t)+0.5*sin(4*PI*F*t)+0.3*sin(6*PI*F*t))*if(lt(mod(t,0.42),0.38),1,0)':d=1.9", 'volume=0.6'],
  pop: ["aevalsrc='0.6*sin(2*PI*(900-600*t*8)*t)*exp(-t*18)':d=0.25", 'volume=0.6'],
}
// sad trombone frequency: four descending notes, last one long with vibrato
fx.trombone[0] = fx.trombone[0].replace(/F/g, '(if(lt(t,0.42),311,if(lt(t,0.84),294,if(lt(t,1.26),277,262+6*sin(2*PI*6*t)))))')
  .replace("if(lt(mod(t,0.42),0.38),1,0)", "if(lt(t,1.26),if(lt(mod(t,0.42),0.38),1,0),exp(-(t-1.26)*1.5))")
for (const [name, [src, af]] of Object.entries(fx)) {
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', src, '-af', af, '-ar', '44100', '-ac', '1', path.join(A, 'fx_' + name + '.wav')])
}

// ---- mix ----
const cues = [] // [file, time, gain]
for (const l of lines) cues.push([l.id + '.wav', l.start, 1.6])
for (const sh of shots.slice(1)) cues.push(['fx_whoosh.wav', Math.max(0, sh.start - 0.15), 1])
cues.push(['fx_stamp.wav', 0.0, 1])
ev.jumps.forEach((j) => cues.push(['fx_boing.wav', j, 1]))
ev.jumps.forEach((j) => cues.push(['fx_thud.wav', j + ev.jumpDur - 0.02, 0.8]))
cues.push(['fx_fanfare.wav', ev.cheer, 1])
cues.push(['fx_pop.wav', ev.shock, 1])
cues.push(['fx_sizzle.wav', ev.sink, 1])
cues.push(['fx_poof.wav', ev.breakT, 1])
cues.push(['fx_pop.wav', ev.respawn + 0.05, 1])
cues.push(['fx_stamp.wav', ev.counter101, 0.9])
cues.push(['fx_trombone.wav', ev.trombone, 1])
const args = ['-y', '-v', 'error']
cues.forEach(([f]) => args.push('-i', path.join(A, f)))
const parts = cues.map(([, t, g], i) => `[${i}]adelay=${Math.round(t * 1000)}:all=1,volume=${g}[a${i}]`)
const filt = parts.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') +
  `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad,atrim=0:${total}[out]`
args.push('-filter_complex', filt, '-map', '[out]', '-ar', '44100', '-ac', '2', path.join(A, 'mix.wav'))
run('ffmpeg', args)
console.log('mix.wav', dur(path.join(A, 'mix.wav')).toFixed(2), 's')
