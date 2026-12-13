---
name: true-story-3d-short
description: Make a viral "why do they do that?" true-story Short (hand-drawn cartoon people with thick ink outlines inside a realistic, textured 3D world, with a calm documentary narrator and a hidden reason revealed), vertical 1080x1920, 30-50 seconds, from ONE true fact, as a real short.mp4 with voice, sound effects and captions. No Blender, no image generator, no paid voice. Use when asked for a Rick's Clips style Short, a hidden-reason Short, a true-story 3D cartoon, or an explainer cartoon Short.
---

# True-story 3D Short: "the hidden reason"

You make a finished vertical Short (short.mp4) in the current folder from ONE true fact, like "why subway conductors
point at nothing". The trick of this style: simple, funny, hand-drawn people inside a world that looks real. Everything is
built from code: one HTML page draws every frame with Three.js, a free voice runs on this computer, ffmpeg makes the
sound. No Blender, no downloads of models or pictures, no image generator.

In this folder (copy them next to index.html, don't rewrite them):
- **inkman.js**: the cartoon people. 16 poses, 12 moods, outfits, hats, hair, pointing hands, talking mouths.
- **film.js**: the movie camera. Soft contact shadows, depth of field, glow, colour grade, grain.
- **textures.js**: real-looking tile, brick, wood, metal, concrete, grass... plus signs, lamps, light beams and dust.
- **voice.mjs**: the narrator (Kokoro, free, runs offline). **grab.mjs**: saves every frame.
Read the comment at the top of each file before you use it. Then follow LOOK.md for every shot.

## 1. Facts first: facts.md
One wrong fact in the comments kills the video.
- Read the source (the link you were given, or the Wikipedia page) and write facts.md: every fact the Short will say or
  show (names, years, places, numbers), each with the exact sentence it comes from.
- Not in facts.md = not in the video. No invented numbers, no "studies show" without the study.
- A silly moment is fine when it's clearly a joke (a pigeon pressing a button). Never put a made-up claim in the narrator's mouth.
- No living person by name, no real logos. Invent the signs.

## 2. The story: story.md
- **First line, at 0.0 s: the strange thing, said plainly.** "At every single stop, this man points at nothing." Show it
  happening, big, in the first frame. No intro, no "did you know", no title card.
- **Beat 2: it looks crazy.** People stare, they laugh, the wrong guess.
- **Beat 3: the hidden reason, shown not told.** What used to go wrong, at its worst moment, in a big set piece.
- **Beat 4: the clever fix, and where it came from** (a real year, a real place).
- **Last line: one dry twist that leads back to the first line**, so it loops.
- 75 to 110 spoken words for 30-45 seconds. Short sentences, normal words, a dry joke every few lines.
- 12 to 18 shots. A new picture every 2 to 3 seconds, and something moves in every one of them.
Write story.md as: the cast (head shape, head colour, outfit, hat, one thing that makes them readable), the places, and a
table of shots: seconds, camera (lens height, distance, move), who does which pose and mood, the light, the line.

**Make it yours.** Keep one main character with your own colours, and reuse him in every Short you make. Don't copy
another channel's characters, stories or titles.

## 3. Voice and timing
- `npm i kokoro-js`, write lines.json, run `node voice.mjs lines.json audio/`. Narrator: `am_michael`, speed 1.1 to 1.2,
  one line per shot. Anyone who talks on screen gets another voice and 2 to 5 words.
- **Shots are as long as their line** (audio/durations.json) plus at most 0.15 s. Never guess, never leave dead air.
- timeline.js holds it all: lines, shots, caption words with times, sound events. The page and the audio share it.
- Sound with ffmpeg only, and play something on every beat: a room tone for each place (a rumble, wind, a crowd made of
  filtered noise), a whoosh on cuts, a pop when someone points, a hit on the reveal, a ding on the fix. Mix to
  audio/mix.wav: voice at -16 LUFS, everything else at least 12 dB under it.

## 4. The picture: index.html
`npm i three`, an import map for `"three"` and `"three/addons/"`, a 1080x1920 canvas with `preserveDrawingBuffer: true`, and
`window.render(t)` that builds the WHOLE picture for second t. No timers, no Math.random() (use a seeded hash).
- One THREE.Group per place, only the current one visible. Each place gets its own light and fog.
- Every person is an InkMan. Pass the camera to `update()`. Blend poses with an ease (`k` from 0 to 1 in about 0.18 s, a
  little overshoot), never jump. Set `light` to match the place.
- Captions: an HTML layer, 1 to 3 words at a time, heavy rounded white letters with a thick black outline, about 92 px,
  centred at 72% of the height. The key word in yellow with a small pop. Never over a face, never off the edges.

## 5. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest short.mp4
```
First save ONE test frame per shot, look at every one, and fix them with the list in LOOK.md. Then render everything.

## 6. Check it before you say it's done
Pull a frame every second from short.mp4 and look at every one. Fix: a person half outside the frame, feet above or in the
floor, someone hiding someone else, a pointing hand that points at the wrong thing, empty walls, a cut-off sign, captions
over faces, a frozen or dark shot, anything that isn't in facts.md. Render again, and say what you fixed.

## Rules
- Keep every file inside this folder.
- Don't ask questions: make the calls yourself and say what you chose.
