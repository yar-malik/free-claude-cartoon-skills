// voice.mjs: a free narrator that runs on your own computer (Kokoro, Apache-2.0). No account, no key; Mac, Windows, Linux.
// Once: npm i kokoro-js   (the first run downloads the voice model, about 90 MB, then it works offline)
//   node voice.mjs lines.json audio/         lines.json = [{ "id": "01", "voice": "am_michael", "speed": 1.1, "text": "..." }]
// Writes audio/01.wav ..., with the silence trimmed, and audio/durations.json = { "01": 2.31, ... } in seconds.
// Voices: am_michael am_fenrir am_puck am_onyx (US men), af_heart af_bella af_nicole (US women), bm_george bm_fable (UK men), bf_emma (UK woman).
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { KokoroTTS } from 'kokoro-js'
const [file, out] = process.argv.slice(2)
if (!out) { console.error('usage: node voice.mjs lines.json audio/'); process.exit(1) }
fs.mkdirSync(out, { recursive: true })
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' })
const dur = {}
for (const l of JSON.parse(fs.readFileSync(file, 'utf8'))) {
  const raw = path.join(out, l.id + '.raw.wav'), wav = path.join(out, l.id + '.wav')
  const a = await tts.generate(l.text, { voice: l.voice || 'am_michael', speed: l.speed || 1.1 }); await a.save(raw)
  const cut = 'silenceremove=start_periods=1:start_threshold=-45dB', f = `${cut},areverse,${cut},areverse,apad=pad_dur=0.06,loudnorm=I=-16:TP=-1.5`
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', f, '-ar', '48000', '-ac', '1', wav]); fs.rmSync(raw)
  dur[l.id] = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString()
  console.log(l.id, dur[l.id].toFixed(2) + 's', l.text.slice(0, 60))
}
fs.writeFileSync(path.join(out, 'durations.json'), JSON.stringify(dur, null, 1))
