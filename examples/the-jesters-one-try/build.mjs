// build.mjs: voices + timing + sound effects + mix for "The Jester's One Try".
// node build.mjs  ->  audio/*.wav, audio/mix.wav, timeline.js
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const A = 'audio'
fs.mkdirSync(A + '/lines', { recursive: true })
fs.mkdirSync(A + '/sfx', { recursive: true })
const sh = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
const ff = (args) => sh('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args])
const len = (f) => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim()

const VOICE = {
  narrator: ['Daniel', 190],
  king: ['Ralph', 155],
  pip: ['Junior', 205],
  guard: ['Fred', 185],
}

// Each shot: who speaks what (or a fixed silent length), lead before the line, tail after it, key word for the caption.
const SHOTS = [
  { id: 'hook', who: 'narrator', text: 'The king has not laughed in ten years.', key: 'ten years', lead: 0.0, tail: 0.12 },
  { id: 'enter', who: 'narrator', text: 'Tonight, one very nervous jester gets one try.', key: 'try', lead: 0.05, tail: 0.15 },
  { id: 'knock', who: 'pip', text: 'Knock knock!', key: 'Knock', lead: 0.08, tail: 0.1 },
  { id: 'no', who: 'king', text: 'No.', key: 'No', lead: 0.55, tail: 0.3 },
  { id: 'juggle', who: 'narrator', text: 'He tried juggling.', key: 'juggling', lead: 0.1, tail: 0.6 },
  { id: 'tada', who: 'pip', text: 'Ta... da.', key: 'da', lead: 0.15, tail: 0.3 },
  { id: 'yawn', silent: 1.1 },
  { id: 'pie', who: 'narrator', text: 'So he tried a pie. A big one.', key: 'pie', lead: 0.05, tail: 0.85 },
  { id: 'splat', silent: 1.25 },
  { id: 'reveal', who: 'guard', text: 'Sire! Your mustache!', key: 'mustache', lead: 0.45, tail: 0.15 },
  { id: 'fake', who: 'king', text: "Fake. I've been laughing the whole time.", key: 'laughing', lead: 0.05, tail: 0.15 },
  { id: 'tenyears', who: 'pip', text: 'Ten years?!', key: 'Ten years', lead: 0.05, tail: 0.12 },
  { id: 'nod', who: 'king', text: 'Ten years.', key: 'Ten years', lead: 0.1, tail: 0.35 },
  { id: 'there', who: 'guard', text: 'There.', key: 'There', lead: 0.45, tail: 0.25 },
  { id: 'loop', who: 'narrator', text: 'Officially, though...', key: 'Officially', lead: 0.25, tail: 0.45 },
]

// 1) voices
let t = 0
const shots = [], lines = []
SHOTS.forEach((s, i) => {
  let d
  if (s.silent) d = s.silent
  else {
    const [v, r] = VOICE[s.who]
    const raw = `${A}/lines/${i}-${s.id}.aiff`, wav = `${A}/lines/${i}-${s.id}.wav`
    sh('say', ['-v', v, '-r', String(r), '-o', raw, s.text])
    const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02'
    ff(['-i', raw, '-af', `${trim},areverse,${trim},areverse,loudnorm=I=-16:TP=-2,aresample=48000`, '-ac', '1', wav])
    const L = len(wav)
    const ls = t + s.lead
    // word timing ~ syllable weight (letters), plus a little extra after commas/periods
    const raws = s.text.split(/\s+/)
    const wts = raws.map((w) => w.replace(/[^A-Za-z']/g, '').length + 2 + (/[,.!?]$/.test(w) ? 3 : 0))
    const tot = wts.reduce((a, b) => a + b, 0)
    let acc = 0
    const keyWords = s.key.toLowerCase().split(' ')
    const words = raws.map((w, k) => {
      const ws = ls + (acc / tot) * L; acc += wts[k]
      return { w, s: +ws.toFixed(3), e: +(ls + (acc / tot) * L).toFixed(3), key: keyWords.includes(w.toLowerCase().replace(/[^a-z']/g, '')) }
    })
    lines.push({ shot: s.id, who: s.who, text: s.text, file: wav, start: +ls.toFixed(3), end: +(ls + L).toFixed(3), words })
    d = s.lead + L + s.tail
  }
  shots.push({ id: s.id, start: +t.toFixed(3), end: +(t + d).toFixed(3) })
  t += d
})
const DUR = +t.toFixed(3)

// caption chunks: 2-3 words, never across lines
const captions = []
for (const l of lines) {
  // split at sentence ends first, then into chunks of up to 3 words (4 words -> 2 + 2)
  const clauses = [[]]
  l.words.forEach((x, k) => { clauses.at(-1).push(x); if (/[.!?,]$/.test(x.w) && k < l.words.length - 1) clauses.push([]) })
  const groups = []
  for (const w of clauses) {
    const n = w.length
    for (let k = 0; k < n; ) { const take = n - k === 4 ? 2 : Math.min(3, n - k); groups.push(w.slice(k, k + take)); k += take }
  }
  // "Ta..." + "da." read better together
  for (let k = groups.length - 1; k > 0; k--) if (groups[k].length + groups[k - 1].length <= 2 && l.words.length <= 2) { groups[k - 1].push(...groups[k]); groups.splice(k, 1) }
  groups.forEach((g, k) => {
    const shotEnd = shots.find((x) => x.id === l.shot).end - 0.02
    const end = k < groups.length - 1 ? groups[k + 1][0].s : Math.min(l.end + 0.25, shotEnd)
    captions.push({ s: g[0].s, e: +end.toFixed(3), words: g.map((x) => ({ w: x.w, key: x.key })), who: l.who })
  })
}

// 2) sound effects (all made here, no downloads)
const S = (name, dur, expr) => ff(['-f', 'lavfi', '-i', `aevalsrc=${expr.replace(/,/g, '\\,')}:s=48000:d=${dur}`, '-ac', '1', `${A}/sfx/${name}.wav`])
const N = (name, dur, color, filt) => ff(['-f', 'lavfi', '-i', `anoisesrc=c=${color}:s=48000:d=${dur}:seed=7`, '-af', filt, '-ac', '1', `${A}/sfx/${name}.wav`])
N('whoosh', 0.35, 'pink', 'bandpass=f=1400:w=1800,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2,volume=0.9')
S('boing', 0.6, "0.6*sin(2*PI*(260*t+40*sin(2*PI*14*t)/(2*PI*14)*6))*exp(-4.5*t)")
S('pop', 0.15, "0.7*sin(2*PI*(900-2500*t)*t)*exp(-30*t)")
S('bonk', 0.25, "0.8*sin(2*PI*620*t)*exp(-28*t)+0.4*sin(2*PI*1240*t)*exp(-40*t)")
S('sting', 1.6, "0.22*(sin(2*PI*110*t)+0.6*sin(2*PI*220*t)+0.5*sin(2*PI*277.2*t)+0.5*sin(2*PI*330*t)+0.3*sin(2*PI*440*t)+0.2*sin(2*PI*660*t))*min(1,t*40)*exp(-1.6*t)")
N('gasp', 0.9, 'white', 'bandpass=f=1800:w=1500,afade=t=in:d=0.25,afade=t=out:st=0.3:d=0.6,volume=0.6')
S('cricket', 1.0, "0.18*sin(2*PI*4600*t)*gt(sin(2*PI*45*t),0)*gt(sin(2*PI*3.2*t),0.2)")
N('splatn', 0.4, 'brown', 'lowpass=f=900,afade=t=out:st=0.02:d=0.38,volume=2.2')
S('thump', 0.3, "0.9*sin(2*PI*(120-200*t)*t)*exp(-14*t)")
ff(['-i', `${A}/sfx/splatn.wav`, '-i', `${A}/sfx/thump.wav`, '-filter_complex', 'amix=inputs=2:normalize=0', `${A}/sfx/splat.wav`])
S('slide', 0.5, "0.35*sin(2*PI*(500*t+1400*t*t))*min(1,t*20)*(1-t/0.5)")
S('yawn', 1.0, "0.35*sin(2*PI*(230*t-70*t*t)+3*sin(2*PI*5*t)*0.2)*sin(PI*t)*(1+0.3*sin(2*PI*7*t))")
S('bells', 0.6, "0.12*(sin(2*PI*2400*t)*exp(-9*t)+sin(2*PI*3100*(t-0.08))*gt(t,0.08)*exp(-9*(t-0.08))+sin(2*PI*2750*(t-0.17))*gt(t,0.17)*exp(-9*(t-0.17)))")
S('step', 0.12, "0.5*sin(2*PI*(90-150*t)*t)*exp(-35*t)")
S('drumroll', 1.0, "0.25*sin(2*PI*180*t)*(0.5+0.5*sin(2*PI*26*t))*min(1,t*3)")
// bed: room tone + fire crackle + a soft low drone
ff(['-f', 'lavfi', '-i', `anoisesrc=c=brown:s=48000:d=${DUR + 1}:seed=3`, '-f', 'lavfi',
  '-i', `aevalsrc=if(gt(random(0)\\,0.9985)\\,(random(1)-0.5)*1.6\\,0)+0.05*sin(2*PI*55*t)+0.035*sin(2*PI*82.4*t)*(0.7+0.3*sin(2*PI*0.2*t)):s=48000:d=${DUR + 1}`,
  '-filter_complex', '[0]lowpass=f=300,volume=0.25[a];[1]lowpass=f=5000[b];[a][b]amix=inputs=2:normalize=0,volume=0.5', '-ac', '1', `${A}/bed.wav`])

// 3) place sound events on the shared clock
const at = (id) => shots.find((s) => s.id === id)
const sfx = []
const put = (name, time, vol = 1) => sfx.push({ name, t: +Math.max(0, time).toFixed(3), vol })
shots.forEach((s, i) => { if (i > 0 && !['reveal'].includes(s.id)) put('whoosh', s.start - 0.12, 0.35) })
{ const s = at('enter'); for (let k = 0; k < 5; k++) put('step', s.start + 0.3 + k * 0.42, 0.7); put('bells', s.start + 0.4, 0.6) }
put('bells', at('knock').start + 0.05, 0.8)
put('cricket', at('no').start + 0.0, 1)
put('pop', at('no').start + at('no').end - at('no').start - 0.25, 0.6)
{ const s = at('juggle'); put('pop', s.start + 0.2, 0.4); put('pop', s.start + 0.5, 0.4); put('boing', s.start + 1.15, 0.9); put('bonk', s.start + 1.4, 0.7); put('bonk', s.start + 1.55, 0.6) }
put('bonk', at('tada').start + 0.05, 0.7); put('bonk', at('tada').start + 0.3, 0.6)
put('yawn', at('yawn').start + 0.05, 0.8)
{ const l = lines.find((x) => x.shot === 'pie'); put('slide', l.end + 0.02, 0.8); put('whoosh', l.end + 0.2, 0.7); put('thump', l.end + 0.45, 0.5) }
put('splat', at('splat').start + 0.12, 1)
put('drumroll', at('splat').start + 0.3, 0.6)
put('sting', at('reveal').start, 0.9)
put('gasp', at('reveal').start + 0.05, 0.8)
put('boing', at('tenyears').start + 0.02, 0.5)
put('thump', at('there').start + 0.2, 0.7); put('pop', at('there').start + 0.25, 0.5)
put('pop', at('loop').start + 0.6, 0.5)

// 4) mix
const inputs = [], parts = []
lines.forEach((l) => { inputs.push(l.file); parts.push({ t: l.start, vol: 1.0 }) })
sfx.forEach((e) => { inputs.push(`${A}/sfx/${e.name}.wav`); parts.push({ t: e.t, vol: e.vol * 0.55 }) })
const args = []
inputs.forEach((f) => args.push('-i', f))
args.push('-i', `${A}/bed.wav`)
const fc = parts.map((p, i) => `[${i}]adelay=${Math.round(p.t * 1000)}:all=1,volume=${p.vol.toFixed(3)}[p${i}]`)
fc.push(`[${inputs.length}]volume=0.35[bed]`)
fc.push(parts.map((_, i) => `[p${i}]`).join('') + `[bed]amix=inputs=${parts.length + 1}:normalize=0:duration=longest,atrim=0:${DUR},alimiter=limit=0.9[out]`)
ff([...args, '-filter_complex', fc.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '2', `${A}/mix.wav`])

const TL = { duration: DUR, shots, lines: lines.map(({ file, ...l }) => l), captions, sfx }
fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify(TL, null, 1) + ';\n')
console.log('duration', DUR)
shots.forEach((s) => console.log(s.id.padEnd(9), s.start.toFixed(2), '->', s.end.toFixed(2), (s.end - s.start).toFixed(2)))
