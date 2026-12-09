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

const VOICE = { noob: ['Junior', '215'], pro: ['Daniel', '190'] }
const LINES = {
  n1: ['noob', 'I spent all my savings on this!'],
  n2: ['noob', 'Now I can finally beat you!'],
  p1: ['pro', 'Okay. Let\'s go.'],
  p3: ['pro', 'Is your sword... sweating?'],
  n6: ['noob', 'He is just nervous!'],
  n3: ['noob', 'Hiyaaaa!'],
  n4: ['noob', 'Wait... why is it melting?!'],
  p2: ['pro', 'Bro. It\'s chocolate.'],
  n5: ['noob', 'Still worth it.'],
}
const CAPS = { n6: "HE'S JUST NERVOUS!", n4: 'WAIT... WHY IS IT MELTING?!', n5: '...STILL WORTH IT.', n3: 'HIYAAAA!' }
const D = {}
for (const [id, [who, text]] of Object.entries(LINES)) {
  const aiff = path.join(A, id + '.aiff'), wav = path.join(A, id + '.wav')
  run('say', ['-v', VOICE[who][0], '-r', VOICE[who][1], '-o', aiff, text])
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ar', '44100', '-ac', '1', wav])
  D[id] = dur(wav)
}

// ---- timeline ----
const lines = [], shots = [], ev = {}
let c = 0
const say = (id, t) => {
  lines.push({ id, who: LINES[id][0], text: (CAPS[id] || LINES[id][1]).toUpperCase(), start: +t.toFixed(3), end: +(t + D[id]).toFixed(3) })
  return t + D[id]
}
const shot = (name, s, e) => shots.push({ name, start: +s.toFixed(3), end: +e.toFixed(3) })
const r = (x) => +x.toFixed(3)

// 1 hook: sword slams in, stamp, line
let s = 0, e
ev.slam = 0.0; ev.stamp = 0.12
e = say('n1', 0.45); c = e + 0.3; shot('hook', s, c)
// 2 challenge
s = c; e = say('n2', s + 0.2); ev.point = r(s + 0.15); c = e + 0.3; shot('challenge', s, c)
// 3 pro reacts: shrug on "Okay", draws sword after
s = c; e = say('p1', s + 0.25); ev.draw = r(s + 0.25 + D.p1 * 0.45); ev.glint = r(s + 0.15); c = e + 0.45; shot('pro', s, c)
// 3b the sun: tilt down from the sun to the sweating sword
s = c; ev.sweat = r(s); e = say('p3', s + 0.35); e = say('n6', e + 0.3); c = e + 0.35; shot('sun', s, c)
// 4 the swing: wind-up, yell, swing, blade droops and melts
s = c; ev.windup = r(s + 0.1); ev.swing = r(s + 0.75)
e = say('n3', s + 0.25)
ev.meltStart = r(ev.swing + 0.25); ev.droopEnd = r(ev.meltStart + 1.0); ev.splat = r(ev.meltStart + 1.15)
c = Math.max(e, ev.splat) + 0.6; shot('swing', s, c)
// 5 shock
s = c; e = say('n4', s + 0.25); c = e + 0.45; shot('shock', s, c)
// 6 twist
s = c; e = say('p2', s + 0.2); ev.break = r(e + 0.1); ev.bite1 = r(ev.break + 0.45)
ev.bite2 = r(ev.bite1 + 0.75)
e = say('n5', ev.bite2 + 0.55); ev.stamp2 = r(e + 0.15); ev.trombone = r(e + 0.25)
c = e + 2.1; shot('twist', s, c)
ev.meltEnd = r(c)
const total = r(c)
fs.writeFileSync(path.join(DIR, 'timeline.js'), 'window.TL = ' + JSON.stringify({ total, shots, lines, ev }, null, 1) + ';\n')
console.log('total', total, 's'); console.table(shots); console.table(lines.map((l) => ({ id: l.id, start: l.start, end: l.end }))); console.log(ev)

// ---- sound effects ----
const fx = {
  whoosh: ['anoisesrc=d=0.45:c=pink:a=0.6', 'highpass=f=700,lowpass=f=5000,afade=t=in:d=0.2,afade=t=out:st=0.22:d=0.23,volume=0.35'],
  bigwhoosh: ['anoisesrc=d=0.7:c=pink:a=0.8', "highpass=f=300,lowpass=f=3000,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.35,volume=0.7"],
  stamp: ["aevalsrc='0.9*sin(2*PI*(55+160*exp(-t*25))*t)*exp(-t*7)+0.25*(random(0)*2-1)*exp(-t*40)':d=0.6", 'volume=1.0'],
  coins: ["aevalsrc='0.25*sin(2*PI*(2400+800*sin(t*40))*t)*exp(-mod(t,0.07)*40)*exp(-t*3)':d=0.8", 'highpass=f=1500,volume=0.7'],
  sparkle: ["aevalsrc='0.18*sin(2*PI*(1800+1600*t)*t)*(0.6+0.4*sin(2*PI*30*t))*exp(-t*2.5)':d=1.0", 'volume=0.6'],
  shing: ["aevalsrc='0.35*(sin(2*PI*3200*t)+0.6*sin(2*PI*4710*t)+0.4*sin(2*PI*6230*t))*exp(-t*4)+0.3*(random(0)*2-1)*exp(-t*30)':d=0.9", 'highpass=f=1200,volume=0.6'],
  squelch: ["aevalsrc='0.6*sin(2*PI*(220-150*t)*t+3*sin(2*PI*9*t))*exp(-t*3)':d=0.8", 'lowpass=f=900,volume=0.9'],
  drip: ["aevalsrc='0.5*sin(2*PI*(600+1400*t*6)*t)*exp(-t*22)':d=0.25", 'volume=0.6'],
  splat: ['anoisesrc=d=0.5:c=brown:a=0.9', 'lowpass=f=900,afade=t=out:st=0.03:d=0.45,volume=1.4'],
  bite: ['anoisesrc=d=0.35:c=white:a=0.7', "highpass=f=1500,tremolo=f=45:d=0.9,afade=t=out:st=0.05:d=0.3,volume=0.8"],
  trombone: ["aevalsrc='0.35*(sin(2*PI*F*t)+0.5*sin(4*PI*F*t)+0.3*sin(6*PI*F*t))*if(lt(mod(t,0.42),0.38),1,0)':d=1.9", 'volume=0.55'],
  pop: ["aevalsrc='0.6*sin(2*PI*(900-600*t*8)*t)*exp(-t*18)':d=0.25", 'volume=0.6'],
}
fx.trombone[0] = fx.trombone[0].replace(/F/g, '(if(lt(t,0.42),311,if(lt(t,0.84),294,if(lt(t,1.26),277,262+6*sin(2*PI*6*t)))))')
  .replace("if(lt(mod(t,0.42),0.38),1,0)", "if(lt(t,1.26),if(lt(mod(t,0.42),0.38),1,0),exp(-(t-1.26)*1.5))")
for (const [name, [src, af]] of Object.entries(fx)) {
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', src, '-af', af, '-ar', '44100', '-ac', '1', path.join(A, 'fx_' + name + '.wav')])
}
// a light desert music bed: a plucky loop on a pentatonic scale
{
  const notes = [392, 440, 523, 587, 659, 587, 523, 440]
  const expr = notes.map((f, i) => `if(between(mod(t,2.4),${(i * 0.3).toFixed(2)},${(i * 0.3 + 0.3).toFixed(2)}),sin(2*PI*${f}*t)*exp(-(mod(t,0.3))*9),0)`).join('+')
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `aevalsrc='0.12*(${expr})+0.05*sin(2*PI*98*t)*(0.5+0.5*sin(2*PI*t/0.6))':d=${total}`,
    '-af', 'lowpass=f=2500,volume=0.8', '-ar', '44100', '-ac', '1', path.join(A, 'fx_music.wav')])
}

// ---- mix ----
const cues = [] // [file, time, gain]
cues.push(['fx_music.wav', 0, 0.55])
for (const l of lines) cues.push([l.id + '.wav', l.start, 1.7])
for (const sh of shots.slice(1)) cues.push(['fx_whoosh.wav', Math.max(0, sh.start - 0.15), 1])
cues.push(['fx_stamp.wav', ev.stamp, 1]); cues.push(['fx_coins.wav', ev.stamp + 0.05, 1]); cues.push(['fx_sparkle.wav', 0.3, 1])
cues.push(['fx_sparkle.wav', ev.point, 0.7])
cues.push(['fx_shing.wav', ev.draw, 1])
cues.push(['fx_bigwhoosh.wav', ev.swing - 0.25, 1])
cues.push(['fx_squelch.wav', ev.meltStart, 1])
for (let k = 0; k < 6; k++) cues.push(['fx_drip.wav', ev.meltStart + 0.35 + k * 0.42, 0.8])
cues.push(['fx_splat.wav', ev.splat, 1])
for (let k = 0; k < 4; k++) cues.push(['fx_drip.wav', shots[3].start + 0.4 + k * 0.45, 0.5])
for (let k = 0; k < 5; k++) cues.push(['fx_drip.wav', shots[5].start + 0.3 + k * 0.5, 0.6])
cues.push(['fx_pop.wav', ev.break, 1])
cues.push(['fx_bite.wav', ev.bite1, 1]); cues.push(['fx_bite.wav', ev.bite2, 1])
cues.push(['fx_stamp.wav', ev.stamp2, 0.9])
cues.push(['fx_trombone.wav', ev.trombone, 1])
const args = ['-y', '-v', 'error']
cues.forEach(([f]) => args.push('-i', path.join(A, f)))
const parts = cues.map(([, t, g], i) => `[${i}]adelay=${Math.round(t * 1000)}:all=1,volume=${g}[a${i}]`)
const filt = parts.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') +
  `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad,atrim=0:${total}[out]`
args.push('-filter_complex', filt, '-map', '[out]', '-ar', '44100', '-ac', '2', path.join(A, 'mix.wav'))
run('ffmpeg', args)
console.log('mix.wav', dur(path.join(A, 'mix.wav')).toFixed(2), 's')
