// build.mjs: voices (say) + timing (ffprobe) + lip-sync envelopes + sound effects (ffmpeg) + mix -> audio/mix.wav, timeline.js
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const A = 'audio', SR = 48000, FPS = 30
fs.mkdirSync(path.join(A, 'lines'), { recursive: true })
fs.mkdirSync(path.join(A, 'sfx'), { recursive: true })
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 })

const VOICE = {
  SPUD: ['Fred', 180], ROSIE: ['Junior', 235], COOK: ['Ralph', 185], NARR: ['Daniel', 212],
}
// [speaker, text with **key** word, gap after (s)]
const LINES = [
  ['SPUD', "I'm not a potato. I'm a **rock**."],
  ['NARR', "Spud is the **laziest** potato in the kitchen. He hasn't moved since Tuesday."],
  ['NARR', 'Tonight, the cook is making **soup**. Carl the carrot is already gone.'],
  ['NARR', 'So Spud pulls in his arms and does not **move**.'],
  ['ROSIE', "Spud! Rocks don't have **eyes**!"],
  ['SPUD', "Then I'll just close all **twelve** of them."],
  ['COOK', 'Hmm. A **muddy** potato.'],
  ['NARR', 'And then, out comes the **peeler**.'],
  ['SPUD', 'Smooth rock! Very smooth **rock**!'],
  ['COOK', "A rock? Perfect! I'm making **stone soup**!"],
  ['SPUD', "Oh. It's like a **hot tub**. Ahhh."],
  ['ROSIE', "Spud, just tell him you're a **potato**!"],
  ['SPUD', "I'm not a **potato**."],
]
const GAP = 0.2, TAIL = 0.9

// ---- voices
const lines = []
let t = 0
LINES.forEach(([who, raw], i) => {
  const text = raw.replace(/\*\*/g, '')
  const [v, r] = VOICE[who]
  const aiff = path.join(A, 'lines', `L${i + 1}.aiff`), wav = path.join(A, 'lines', `L${i + 1}.wav`)
  run('say', ['-v', v, '-r', String(r), '-o', aiff, text])
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,' +
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse'
  run('ffmpeg', ['-y', '-v', 'error', '-i', aiff, '-af', trim, '-ac', '1', '-ar', String(SR), wav])
  const dur = +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString().trim()
  // envelope at 30 fps for the mouth
  const pcm = run('ffmpeg', ['-v', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'])
  const f = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4)
  const env = [], hop = SR / FPS
  for (let k = 0; k * hop < f.length; k++) {
    let s = 0, n = 0
    for (let j = k * hop; j < Math.min(f.length, (k + 1) * hop); j++) { s += f[j] * f[j]; n++ }
    env.push(Math.sqrt(s / Math.max(1, n)))
  }
  const mx = Math.max(...env) || 1
  const envN = env.map((e) => +Math.min(1, (e / mx) * 1.35).toFixed(2))
  // caption words timed by letter count
  const words = raw.split(/\s+/)
  const weights = words.map((w) => w.replace(/\*/g, '').length + 2)
  const W = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  let inKey = false
  const ws = words.map((w, k) => {
    const st = t + (acc / W) * dur; acc += weights[k]
    const opens = w.startsWith('**'), closes = w.replace(/[^*a-z]*$/i, '').endsWith('**') || /\*\*[^a-z]*$/i.test(w)
    const key = inKey || opens
    if (opens) inKey = true
    if (closes) inKey = false
    return { w: w.replace(/\*\*/g, ''), t: +st.toFixed(3), key, punct: /[.!?,]$/.test(w.replace(/\*/g, '')) }
  })
  lines.push({ i, who, text, start: +t.toFixed(3), dur: +dur.toFixed(3), env: envN, words: ws })
  t += dur + GAP
})
const total = +(lines.at(-1).start + lines.at(-1).dur + TAIL).toFixed(3)

// shots: one per line, a cut when the line starts (first one at 0)
const shots = lines.map((l, i) => ({ id: i + 1, start: l.start, end: i + 1 < lines.length ? lines[i + 1].start : total }))

// caption chunks: 2 to 3 words (4 if all short), break after punctuation
const captions = []
for (const l of lines) {
  // sentences first (. ! ?), then even chunks of at most 3 words (4 when the words are short)
  const sents = []; let cur = []
  l.words.forEach((w) => { cur.push(w); if (/[.!?]$/.test(w.w)) { sents.push(cur); cur = [] } })
  if (cur.length) sents.push(cur)
  // a one-word sentence joins the next one ("Spud, just..." / "Oh. It's...") unless that makes it long
  for (let k = 0; k < sents.length - 1; k++) if (sents[k].length === 1 && sents[k + 1].length <= 3) { sents[k + 1] = [...sents[k], ...sents[k + 1]]; sents.splice(k, 1); k-- }
  for (const sw of sents) {
    const maxW = sw.every((x) => x.w.length <= 5) ? 4 : 3
    const n = Math.ceil(sw.length / maxW), per = sw.length / n
    for (let c = 0; c < n; c++) {
      let a = Math.round(c * per), b = Math.round((c + 1) * per)
      // never split a key phrase
      while (b < sw.length && sw[b - 1].key && sw[b].key) b++
      if (a >= b) continue
      captions.push({ words: sw.slice(a, b), start: sw[a].t })
      if (b > Math.round((c + 1) * per)) { const rest = sw.slice(b); if (rest.length) captions.push({ words: rest, start: rest[0].t }); break }
    }
  }
}
captions.forEach((c, i) => {
  const line = lines.find((l) => l.words.includes(c.words[0]))
  const nxt = captions[i + 1]
  c.end = nxt ? Math.min(nxt.start, line.start + line.dur + GAP) : total
  if (nxt && nxt.start - c.end < 0.3) c.end = nxt.start // no flicker between lines
})

// ---- sound effects (all made by ffmpeg)
const SFX = {
  whoosh: ['anoisesrc=d=0.38:c=pink:a=0.8:seed=7', 'bandpass=f=1400:w=1200,afade=t=in:d=0.18:curve=exp,afade=t=out:st=0.18:d=0.2'],
  pop: ['aevalsrc=exprs=sin(2*PI*(350*t+5200*t*t))*exp(-t*38):d=0.14:s=48000', null],
  boing: ['aevalsrc=exprs=sin(2*PI*(170*t+260*t*t)+3.2*sin(2*PI*11*t)*exp(-2.5*t))*exp(-t*3.2):d=0.9:s=48000', null],
  thud: ['aevalsrc=exprs=(sin(2*PI*(95*t-70*t*t))*exp(-t*13)+0.25*(random(0)*2-1)*exp(-t*50)):d=0.4:s=48000', 'lowpass=f=900'],
  chop: ['aevalsrc=exprs=(0.8*(random(0)*2-1)*exp(-t*70)+sin(2*PI*170*t)*exp(-t*28)):d=0.25:s=48000', 'highpass=f=120'],
  gleam: ['aevalsrc=exprs=0.5*sin(2*PI*(2600*t+3800*t*t))*exp(-t*3.5)*(0.7+0.3*sin(2*PI*30*t)):d=0.8:s=48000', null],
  stingDark: ['aevalsrc=exprs=0.22*(sin(2*PI*110*t)+sin(2*PI*130.8*t)+sin(2*PI*155.6*t)+sin(2*PI*220*t)+0.6*sin(2*PI*233*t))*min(1\\,t*30)*exp(-t*1.4):d=1.6:s=48000', 'lowpass=f=2500'],
  stingTwist: ['aevalsrc=exprs=0.25*(sin(2*PI*523*t)*exp(-t*3)+sin(2*PI*659*t)*between(t\\,0.09\\,9)*exp(-(t-0.09)*3)+sin(2*PI*784*t)*between(t\\,0.18\\,9)*exp(-(t-0.18)*2.5)+sin(2*PI*1047*t)*between(t\\,0.27\\,9)*exp(-(t-0.27)*2)):d=1.4:s=48000', null],
  splash: ['aevalsrc=exprs=(random(0)*2-1)*(exp(-t*5)*0.8+0.3*exp(-t*1.5))*min(1\\,t*80):d=1.1:s=48000', 'lowpass=f=3200,highpass=f=200'],
  bubbles: [`aevalsrc=exprs=0.5*sin(2*PI*(380+520*mod(t*6.3\\,1))*t)*pow(1-mod(t*6.3\\,1)\\,5)+0.4*sin(2*PI*(260+400*mod(t*4.1+0.3\\,1))*t)*pow(1-mod(t*4.1+0.3\\,1)\\,6)+0.1*(random(0)*2-1):d=${Math.ceil(total)}:s=48000`, 'lowpass=f=1800'],
  beat: [`aevalsrc=exprs=0.9*sin(2*PI*(60*mod(t\\,0.5)-30*mod(t\\,0.5)*mod(t\\,0.5)))*exp(-mod(t\\,0.5)*14)+0.18*(random(0)*2-1)*exp(-mod(t+0.25\\,0.5)*90)+0.35*sin(2*PI*if(lt(mod(t\\,2)\\,1)\\,196\\,147)*mod(t+0.25\\,0.5))*exp(-mod(t+0.25\\,0.5)*9):d=${Math.ceil(total)}:s=48000`, 'lowpass=f=5000'],
}
for (const [name, [src, af]] of Object.entries(SFX)) {
  const args = ['-y', '-v', 'error', '-f', 'lavfi', '-i', src]
  if (af) args.push('-af', af)
  args.push('-ac', '1', '-ar', String(SR), path.join(A, 'sfx', name + '.wav'))
  run('ffmpeg', args)
}

// ---- sound events (seconds)
const S = (n) => shots[n - 1].start
const events = []
shots.forEach((s, i) => { if (i > 0) events.push(['whoosh', s.start - 0.12, 0.35]) })
events.push(
  ['pop', 0.25, 0.5],                     // 1: smug eyebrow
  ['pop', S(2) + 0.9, 0.35],              // 2: yawn
  ['chop', S(3) + 0.75, 0.7], ['chop', S(3) + 1.05, 0.6], ['pop', S(3) + 0.85, 0.4],
  ['thud', S(4) + 0.6, 0.55],             // 4: tucks in
  ['pop', S(5) + 0.15, 0.45],             // 5: Rosie points
  ['pop', S(6) + 0.35, 0.55], ['pop', S(6) + 1.0, 0.4], // 6: eye opens, shuts
  ['thud', S(7) + 0.2, 0.4],              // 7: lifted
  ['stingDark', S(8), 0.6], ['gleam', S(8) + 0.45, 0.45],
  ['boing', S(9) + 0.2, 0.35],
  ['stingTwist', S(10) + 0.5, 0.55], ['boing', S(10) + 1.5, 0.45],
  ['splash', S(11) - 0.05, 0.7],
  ['pop', S(12) + 0.1, 0.4],
  ['pop', S(13) + 0.6, 0.35],
)

// ---- mix with ffmpeg
const inputs = [], filt = [], labels = []
lines.forEach((l, i) => {
  inputs.push('-i', path.join(A, 'lines', `L${i + 1}.wav`))
  filt.push(`[${inputs.length / 2 - 1}]adelay=${Math.round(l.start * 1000)}:all=1,volume=1.0[v${i}]`)
  labels.push(`[v${i}]`)
})
events.forEach(([name, at, vol], k) => {
  inputs.push('-i', path.join(A, 'sfx', name + '.wav'))
  filt.push(`[${inputs.length / 2 - 1}]adelay=${Math.max(0, Math.round(at * 1000))}:all=1,volume=${vol}[e${k}]`)
  labels.push(`[e${k}]`)
})
inputs.push('-i', path.join(A, 'sfx', 'beat.wav'))
filt.push(`[${inputs.length / 2 - 1}]volume=0.09[beat]`); labels.push('[beat]')
inputs.push('-i', path.join(A, 'sfx', 'bubbles.wav'))
filt.push(`[${inputs.length / 2 - 1}]atrim=0:${(total - S(10)).toFixed(2)},adelay=${Math.round(S(10) * 1000)}:all=1,volume=0.16[bub]`); labels.push('[bub]')
filt.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest,atrim=0:${total},asetpts=N/SR/TB[out]`)
const raw = path.join(A, 'mix_raw.wav')
run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', filt.join(';'), '-map', '[out]', '-ac', '2', '-ar', String(SR), raw])

const vdOut = spawnSync('ffmpeg', ['-hide_banner', '-i', raw, '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString()
const peak = +(/max_volume: (-?[\d.]+) dB/.exec(vdOut)?.[1] ?? 0)
const gain = -1 - peak
run('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', `volume=${gain.toFixed(2)}dB`, path.join(A, 'mix.wav')])

fs.writeFileSync('timeline.js', 'window.TL = ' + JSON.stringify({ fps: FPS, total, lines, shots, captions, events }) + '\n')
console.log('total', total, 's | peak before', peak, 'dB, gain', gain.toFixed(2), 'dB')
lines.forEach((l) => console.log(`L${l.i + 1} ${l.who.padEnd(5)} ${l.start.toFixed(2)} +${l.dur.toFixed(2)}  ${l.text}`))
console.log('captions:', captions.map((c) => c.words.map((w) => (w.key ? w.w.toUpperCase() : w.w)).join(' ')).join(' | '))
