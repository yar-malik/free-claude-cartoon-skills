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

const VOICE = { noob: ['Junior', '215'], pro: ['Daniel', '195'] }
// id: [who, caption, what the voice says]
const LINES = {
  n1: ['noob', 'Easy, Hard, or Impossible?', 'Easy... Hard... or Impossible?'],
  n2: ['noob', "Easy. I'm playing it safe!", "Easy. I'm playing it safe!"],
  n3: ['noob', 'THAT is Easy?!', 'THAT is easy?!'],
  p1: ['pro', 'Impossible?', 'Impossible?'],
  p2: ['pro', "Oh. It's just a hallway.", "Oh. It's just a hallway."],
  n4: ['noob', 'Here goes nothing!', 'Here goes nothing!'],
  p3: ['pro', "Should've picked Impossible.", 'Should have picked Impossible.'],
}
const D = {}
for (const [id, [who, , spoken]] of Object.entries(LINES)) {
  const aiff = path.join(A, id + '.aiff'), wav = path.join(A, id + '.wav')
  run('say', ['-v', VOICE[who][0], '-r', VOICE[who][1], '-o', aiff, spoken])
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ar', '44100', '-ac', '1', wav])
  D[id] = dur(wav)
}

// ---- timeline ----
const lines = [], shots = [], ev = {}
const r3 = (x) => +x.toFixed(3)
const say = (id, t) => { lines.push({ id, who: LINES[id][0], text: LINES[id][1], start: r3(t), end: r3(t + D[id]) }); return t + D[id] }
const shot = (name, s, e) => shots.push({ name, start: r3(s), end: r3(e) })
let s, e, c = 0

// 1 hook: stamp + noob asks
s = 0; ev.stamp1 = 0.05
e = say('n1', 0.45); c = e + 0.3; shot('hook', s, c)
// 2 safe choice: tap hat, point, run into Easy
s = c; ev.tap = r3(s + 0.15); e = say('n2', s + 0.2)
ev.point = r3(s + 0.2 + D.n2 * 0.25)
ev.run1 = r3(e + 0.1); ev.run1End = r3(ev.run1 + 1.0)
c = ev.run1End + 0.05; shot('safe', s, c)
// 3 reveal: skid to the ledge, stamp, scream
s = c; ev.skid = r3(s + 0.0); ev.skidEnd = r3(s + 0.55); ev.stamp2 = r3(s + 0.55)
e = say('n3', s + 0.75); c = e + 0.45; shot('reveal', s, c)
// 4 pro: question, door opens, walk three steps, line, trophy
s = c; e = say('p1', s + 0.35)
ev.door = r3(e + 0.1); ev.walk = r3(ev.door + 0.55); ev.walkEnd = r3(ev.walk + 1.25)
e = say('p2', ev.walk + 0.35)
ev.lift = r3(Math.max(e, ev.walkEnd) + 0.1)
c = ev.lift + 1.1; shot('pro', s, c)
// 5 the jump
s = c; e = say('n4', s + 0.2)
ev.run2 = r3(e + 0.05); ev.jump = r3(ev.run2 + 0.7); ev.splash = r3(ev.jump + 1.35); ev.poof = r3(ev.splash + 0.5)
c = ev.poof + 1.25; shot('jump', s, c)
// 6 twist ending
s = c; ev.respawn = r3(s + 0.1)
e = say('p3', s + 0.65); ev.sign = r3(e + 0.15); ev.trombone = r3(e + 0.35)
c = e + 2.8; shot('end', s, c)
const total = r3(c)
fs.writeFileSync(path.join(DIR, 'timeline.js'), 'window.TL = ' + JSON.stringify({ total, shots, lines, ev }, null, 1) + ';\n')
console.log('total', total, 's'); console.table(shots); console.table(lines.map((l) => ({ id: l.id, start: l.start, end: l.end })))

// ---- sound effects ----
const fx = {
  whoosh: ['anoisesrc=d=0.45:c=pink:a=0.6', 'highpass=f=700,lowpass=f=5000,afade=t=in:d=0.2,afade=t=out:st=0.22:d=0.23,volume=0.35'],
  stamp: ["aevalsrc='0.9*sin(2*PI*(55+160*exp(-t*25))*t)*exp(-t*7)+0.25*(random(0)*2-1)*exp(-t*40)':d=0.6", 'volume=1.0'],
  step: ["aevalsrc='0.6*sin(2*PI*(120+80*exp(-t*60))*t)*exp(-t*45)+0.15*(random(0)*2-1)*exp(-t*80)':d=0.12", 'volume=0.7'],
  skid: ['anoisesrc=d=0.6:c=white:a=0.6', "bandpass=f=1800:w=900,tremolo=f=40:d=0.5,afade=t=out:st=0.25:d=0.35,volume=0.7"],
  boing: ["aevalsrc='0.45*sin(2*PI*(180*t+900*t*t)+2*sin(2*PI*18*t))*exp(-t*5)':d=0.4", 'volume=0.8'],
  whistle: ["aevalsrc='0.3*sin(2*PI*(1400*t-500*t*t))':d=1.1", 'afade=t=in:d=0.1,afade=t=out:st=0.9:d=0.2,volume=0.5'],
  sizzle: ['anoisesrc=d=1.3:c=white:a=0.5', 'highpass=f=2500,tremolo=f=23:d=0.7,afade=t=in:d=0.05,afade=t=out:st=0.7:d=0.6,volume=0.6'],
  splash: ['anoisesrc=d=0.7:c=brown:a=0.9', 'lowpass=f=900,afade=t=out:st=0.05:d=0.6,volume=1.3'],
  poof: ['anoisesrc=d=0.6:c=brown:a=0.9', 'lowpass=f=1400,afade=t=out:st=0.02:d=0.55,volume=1.2'],
  creak: ["aevalsrc='0.35*sgn(sin(2*PI*(90+40*sin(2*PI*3*t))*t))*(0.6+0.4*sin(2*PI*11*t))':d=0.7", 'lowpass=f=1800,highpass=f=150,afade=t=in:d=0.05,afade=t=out:st=0.45:d=0.25,volume=0.35'],
  fanfare: ["aevalsrc='0.3*(sgn(sin(2*PI*(if(lt(t,0.14),523,if(lt(t,0.28),659,if(lt(t,0.42),784,1047))))*t)))*exp(-mod(t,0.14)*4)*if(gt(t,0.42),exp(-(t-0.42)*2.5),1)':d=1.2", 'lowpass=f=3500,volume=0.45'],
  pop: ["aevalsrc='0.6*sin(2*PI*(900-600*t*8)*t)*exp(-t*18)':d=0.25", 'volume=0.6'],
  ding: ["aevalsrc='0.4*sin(2*PI*1320*t)*exp(-t*4)+0.2*sin(2*PI*1980*t)*exp(-t*6)':d=0.8", 'volume=0.7'],
  rumble: ['anoisesrc=d=6:c=brown:a=0.5', 'lowpass=f=160,tremolo=f=0.7:d=0.4,volume=0.5'],
  trombone: ["aevalsrc='0.35*(sin(2*PI*F*t)+0.5*sin(4*PI*F*t)+0.3*sin(6*PI*F*t))*if(lt(mod(t,0.42),0.38),1,0)':d=1.9", 'volume=0.6'],
}
fx.trombone[0] = fx.trombone[0].replace(/F/g, '(if(lt(t,0.42),311,if(lt(t,0.84),294,if(lt(t,1.26),277,262+6*sin(2*PI*6*t)))))')
  .replace('if(lt(mod(t,0.42),0.38),1,0)', 'if(lt(t,1.26),if(lt(mod(t,0.42),0.38),1,0),exp(-(t-1.26)*1.5))')
for (const [name, [src, af]] of Object.entries(fx)) {
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', src, '-af', af, '-ar', '44100', '-ac', '1', path.join(A, 'fx_' + name + '.wav')])
}

// ---- mix ----
const S = (n) => shots.find((x) => x.name === n)
const cues = [] // [file, time, gain]
for (const l of lines) cues.push([l.id + '.wav', l.start, 1.6])
for (const sh of shots.slice(1)) cues.push(['fx_whoosh.wav', Math.max(0, sh.start - 0.15), 1])
cues.push(['fx_stamp.wav', ev.stamp1, 1])
cues.push(['fx_pop.wav', ev.tap, 0.7])
for (let k = 0; k < 5; k++) cues.push(['fx_step.wav', ev.run1 + 0.1 + k * 0.18, 0.8])
cues.push(['fx_creak.wav', ev.run1End - 0.2, 0.8])
cues.push(['fx_rumble.wav', S('reveal').start, 0.8])
cues.push(['fx_skid.wav', ev.skid, 1])
cues.push(['fx_stamp.wav', ev.stamp2, 1])
cues.push(['fx_creak.wav', ev.door, 1])
for (let k = 0; k < 4; k++) cues.push(['fx_step.wav', ev.walk + 0.1 + k * 0.32, 0.6])
cues.push(['fx_fanfare.wav', ev.lift, 1])
cues.push(['fx_pop.wav', ev.lift + 0.05, 1])
cues.push(['fx_rumble.wav', S('jump').start, 0.8])
for (let k = 0; k < 4; k++) cues.push(['fx_step.wav', ev.run2 + 0.05 + k * 0.17, 0.8])
cues.push(['fx_boing.wav', ev.jump, 1])
cues.push(['fx_whistle.wav', ev.jump + 0.3, 1])
cues.push(['fx_splash.wav', ev.splash, 1])
cues.push(['fx_sizzle.wav', ev.splash + 0.05, 1])
cues.push(['fx_poof.wav', ev.poof, 1])
cues.push(['fx_pop.wav', ev.respawn, 1])
cues.push(['fx_ding.wav', ev.sign, 1])
cues.push(['fx_trombone.wav', ev.trombone, 1])
const args = ['-y', '-v', 'error']
cues.forEach(([f]) => args.push('-i', path.join(A, f)))
const parts = cues.map(([, t, g], i) => `[${i}]adelay=${Math.round(t * 1000)}:all=1,volume=${g}[a${i}]`)
const filt = parts.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') +
  `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad,atrim=0:${total}[out]`
args.push('-filter_complex', filt, '-map', '[out]', '-ar', '44100', '-ac', '2', path.join(A, 'mix.wav'))
run('ffmpeg', args)
console.log('mix.wav', dur(path.join(A, 'mix.wav')).toFixed(2), 's')
