// voices, timing, sound effects and mix -> timeline.js + audio/mix.wav
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { maxBuffer: 1 << 28 })
const VOICE = { N: ['Daniel', 205, 1], ollie: ['Junior', 180, 1.1], tina: ['Kathy', 185, 1.08], carl: ['Ralph', 175, 1], pete: ['Fred', 185, 1], ruby: ['Samantha', 175, 1] }
// [shot id, lead-in, tail, lines: [who, caption (*key word), spoken text?]]
const SHOTS = [
  [1, 0, 0.12, [['N', 'Every hug this onion gives ends in *tears.']]],
  [2, 0.1, 0.12, [['N', 'Ollie just wants one friend.'], ['N', 'Just *one.']]],
  [3, 0.1, 0.12, [['ollie', 'Hi! *Hug?'], ['tina', 'Aww, *sure!']]],
  [4, 0.1, 0.12, [['tina', 'MY *EYES! IT BURNS!', 'My eyes!! It burns!']]],
  [5, 0.1, 0.12, [['N', 'So he tried the *carrot.'], ['carl', "Relax. I'm *tough. Bring it in."]]],
  [6, 0.1, 0.12, [['carl', 'I WANT MY *MOMMY!', 'I want my mommy!']]],
  [7, 0.1, 0.12, [['N', 'Then he hugged a potato.'], ['N', 'Potatoes have *lots of eyes.']]],
  [8, 0.1, 0.12, [['pete', 'NOT *ALL OF THEM!', 'Not all of them!!']]],
  [9, 0.1, 0.12, [['ollie', "Maybe... I'm just a *bad hug."]]],
  [10, 0.1, 0.12, [['N', 'Then came a *stranger.'], ['ruby', "I'll *hug you."]]],
  [11, 0.1, 0.12, [['ollie', "Wait. You're not *crying?"], ['ruby', '*Nope.']]],
  [12, 0.1, 0.12, [['ollie', 'AAAH! IT *BURNS!', 'Aaaaah! It burns!']]],
  [13, 0.1, 0.12, [['N', 'Turns out, he had never hugged an *onion before.']]],
  [14, 0.1, 0.05, [['ollie', 'Best hug *EVER!', 'Best hug ever!'], ['N', 'And that is why, to this day,']]],
]
const lines = [], shots = [], captions = []
let t = 0
for (const [id, lead, tail, ls] of SHOTS) {
  const start = t; t += lead
  ls.forEach(([who, cap, say], k) => {
    const [v, rate, pitch] = VOICE[who], f = `audio/l${lines.length}`
    execFileSync('say', ['-v', v, '-r', String(rate), '-o', f + '.aiff', say || cap.replace(/\*/g, '')])
    const trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
    const shift = pitch === 1 ? '' : `,asetrate=${Math.round(44100 * pitch)},aresample=44100`
    run(['-i', f + '.aiff', '-af', `aresample=44100,${trim}${shift},loudnorm=I=-15:TP=-2,aresample=44100`, '-ac', '1', f + '.wav'])
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', f + '.wav', '-f', 's16le', '-ac', '1', '-ar', '30000', '-'], { maxBuffer: 1 << 26 })
    const n = pcm.length / 2, dur = n / 30000, env = []
    for (let i = 0; i < n; i += 1000) { let s = 0, c = 0; for (let j = i; j < Math.min(n, i + 1000); j++) { const x = pcm.readInt16LE(j * 2) / 32768; s += x * x; c++ } env.push(Math.sqrt(s / c)) }
    const mx = Math.max(...env)
    if (k) t += 0.12
    lines.push({ who, shot: id, start: t, dur, file: f + '.wav', env: env.map((e) => +(e / mx).toFixed(3)) })
    // caption chunks of 2-4 words, timed by letters
    const words = cap.split(' ').map((w) => ({ w: w.replace(/\*/g, ''), key: w.startsWith('*') }))
    const nc = Math.ceil(words.length / 3), total = words.reduce((s, w) => s + w.w.length + 1, 0)
    let at = t
    for (let i = 0; i < nc; i++) { const g = words.slice(Math.round(i * words.length / nc), Math.round((i + 1) * words.length / nc)), d = dur * g.reduce((s, w) => s + w.w.length + 1, 0) / total; captions.push({ start: at, end: at + d, words: g }); at += d }
    captions.at(-1).end += 0.1
    t += dur
  })
  t += tail; t = Math.round(t * 30) / 30
  shots.push({ id, start, end: t })
}
const total = t
// sound effects
const fx = {
  whoosh: ['anoisesrc=d=0.25:c=pink:s=3', 'highpass=f=500,lowpass=f=3500,afade=t=in:d=0.14,afade=t=out:st=0.14:d=0.11,volume=0.5'],
  pop: ['aevalsrc=sin(2*PI*(500*t+2500*t*t))*exp(-t*30):d=0.14', 'volume=0.5'],
  boing: ['aevalsrc=sin(2*PI*(180*t+220*t*t)+6*sin(2*PI*14*t))*exp(-t*5):d=0.5', 'volume=0.4'],
  squish: ['anoisesrc=d=0.3:c=brown:s=5', 'lowpass=f=900,tremolo=f=25:d=0.9,afade=t=out:st=0.1:d=0.2,volume=1.6'],
  cry: ['aevalsrc=0.5*sin(2*PI*700*t+9*sin(2*PI*7*t))*exp(-t*1.6):d=1.1', 'volume=0.22'],
  drip: ['aevalsrc=sin(2*PI*(900*t+4000*t*t))*exp(-t*45):d=0.1', 'volume=0.35'],
  sad: ['aevalsrc=(sin(2*PI*220*t+3*sin(2*PI*5*t))+0.6*sin(2*PI*261.6*t))*min(1\\,t*4)*exp(-t*0.9):d=2', 'volume=0.13'],
  sting: ['aevalsrc=(sin(2*PI*392*t)+sin(2*PI*523*t)+sin(2*PI*659*t)+sin(2*PI*1046*t))*exp(-t*2.5):d=1.3', 'volume=0.14'],
  thud: ['aevalsrc=sin(2*PI*(110*t-90*t*t))*exp(-t*12):d=0.35', 'volume=0.9'],
}
for (const [k, [src, af]] of Object.entries(fx)) run(['-f', 'lavfi', '-i', src, '-af', af, '-ar', '44100', '-ac', '1', `audio/${k}.wav`])
const S = (id) => shots[id - 1].start, L = (id, k = 0) => lines.filter((l) => l.shot === id)[k]
const ev = shots.slice(1).map((s) => ['whoosh', s.start - 0.12])
ev.push(['drip', 0.3], ['pop', S(3) + 0.02], ['squish', S(4)], ['cry', S(4) + 0.15], ['boing', S(5) + 0.02], ['squish', S(6)], ['cry', S(6) + 0.1],
  ['pop', L(7, 1).start + 0.3], ['pop', L(7, 1).start + 0.45], ['pop', L(7, 1).start + 0.6], ['pop', L(7, 1).start + 0.75], ['squish', S(8)], ['cry', S(8) + 0.1], ['boing', S(8) + 0.1],
  ['sad', S(9)], ['thud', S(10) + 0.1], ['sting', S(10) + 0.1], ['squish', S(11) + 0.05], ['sting', S(12)], ['cry', S(12) + 0.1], ['boing', S(12)], ['cry', S(13) + 0.2], ['drip', S(14) + 0.1], ['pop', L(14).start])
const inputs = [], filt = [], tags = []
const add = (file, at, vol) => { const i = inputs.length / 2; inputs.push('-i', file); filt.push(`[${i}]adelay=${Math.max(0, Math.round(at * 1000))}:all=1,volume=${vol}[a${i}]`); tags.push(`[a${i}]`) }
for (const l of lines) add(l.file, l.start, 1.25)
for (const [k, at] of ev) add(`audio/${k}.wav`, at, 0.6)
// quiet bouncy beat
run(['-f', 'lavfi', '-i', `aevalsrc=sin(2*PI*(if(lt(mod(t\\,1)\\,0.5)\\,110\\,147))*t)*exp(-mod(t\\,0.25)*18)+0.3*sin(2*PI*880*t)*exp(-mod(t+0.25\\,0.5)*60):d=${total}`, '-ar', '44100', 'audio/beat.wav'])
add('audio/beat.wav', 0, 0.07)
run([...inputs, '-filter_complex', filt.join(';') + ';' + tags.join('') + `amix=inputs=${tags.length}:normalize=0,alimiter=limit=0.89:level=false,apad=whole_dur=${total},atrim=0:${total}`, '-ar', '44100', 'audio/mix.wav'])
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ total: +total.toFixed(3), shots, lines, captions }) + '\n')
console.log('total', total.toFixed(2)); for (const s of shots) console.log(s.id, s.start.toFixed(2), s.end.toFixed(2))
