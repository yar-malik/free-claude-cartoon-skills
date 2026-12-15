---
name: claymation-short
description: Make a funny claymation stop-motion cartoon Short (characters of soft modelling clay with fingerprints and lumps, chunky round shapes, shiny bead eyes, moving at 12 poses a second like a hand-animated film, on a small handmade tabletop set under warm studio lamps), vertical 1080x1920, 20-40 seconds, with a narrator, character voices, squishy sound effects, big captions and a twist, as a real short.mp4. Use when asked for a claymation Short, a stop-motion / plasticine / modelling-clay cartoon, or "make it look like clay".
---

# Claymation cartoon Short

You make a finished vertical cartoon Short (short.mp4) in the current folder from ONE idea.
The look: chunky characters pressed together from fat lumps of matte modelling clay, with fingerprints, thumb dents
and slightly uneven features, glossy black bead eyes and little clay-sausage brows; a small handmade tabletop set
(clay ground, painted-cardboard backdrop, cardboard houses, lolly-stick fences, clay trees and mushrooms) lit by warm
studio lamps, shot with a real camera's shallow depth of field so it reads as miniature; everything moves in held
poses at 12 per second, like someone moved it by hand between frames.
Everything is built from code: one HTML page draws every frame (Three.js for the set and characters, canvas 2D for the
captions), the Mac `say` command makes the voices, ffmpeg makes the sound effects and puts it together. No downloads
of models, images or sounds, no image generators. Read LOOK.md in this folder and follow all of it, sections 8 (this
style) and 9 (lessons) most of all. `refs/test-frame.jpg` is the approved look: every Short must look at least that good.

## 0. Start from what's here
Copy `clay.js`, `cinematic.js`, `grab.mjs` and `starter.html` from this skill folder into the Short's folder.
`starter.html` is a working clay scene (lamps, painted backdrop, clay ground, cardboard house, fence, mushrooms,
pebbles, a clay character with bead eyes, a caption): rename it index.html and build the Short from it. Fix the import
map paths in it so `"three"` and `"three/addons/"` point at wherever `node_modules/three` is (`npm i three` in the
Short's folder if there's none above it).

`clay.js` gives you: `clay(hex, {repeat})` (the clay material: matte, fingerprints, mottling), `blob(geo, mat, {amp,
seed, dents, flatBottom})` (lumpy clay mesh), `beadEye(r)`, `stepT(t)` (time snapped to 12 poses a second),
`boil(t)` and `jitter(obj, t, seed)` (the hand-touched wobble per pose), `squash(obj, s)`, `key(T, [[t, v], ...])`
(eased keyframes), `paintedCard(top, bottom, {mid, paint})` (backdrops).

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s: the most surprising thing in the story, said plainly. No intro, no
  title card. The main character's face is big on screen while it's said.
- Small, cosy, everyday problems in a tiny clay world that escalate absurdly (a snail late for its own race, a teapot
  that won't stop boiling, a clay dog that buries the wrong thing). The jokes are physical: things squish, flatten,
  stretch, stick together, get squashed and pushed back into shape; a dry narrator says it straight.
- Something funny every 2 to 3 seconds: a reaction, a squelch, a fail, a look to camera.
- **It gets worse three times**, then **the twist at about 70%**: the thing nobody saw coming. Twists that play with
  the handmade world are the best ones (a giant clay thumb comes in from the top of frame, the character gets
  re-sculpted, the "mountain" was a lump of clay on the animator's table).
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut every 2 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (clay shape, colour from the palette, one prop, voice), places (and what fills them),
and a table of shots with camera, action, expression (brows + which mouth shape) and line.

## 2. Voices and timing: build.mjs
- Narrator: warm, dry, a bit deadpan: `say -v Daniel -r 185`. Each character gets its own higher, funnier voice
  (Junior, Kathy, Fred, Ralph, Bubbles; `say -v '?'` lists them). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.3 s, except one
  deliberate silent beat before the punchline.
- Write the timing to timeline.js (lines, shots, caption words, mouth shapes, sound events) so the page and the audio
  share one clock. Mouth shapes change on pose boundaries only (multiples of 1/12 s).
- Sound effects made with ffmpeg (no downloads): clay squelches (short low-pass filtered noise bursts with a pitch
  bend), boinks (sine pitch drops), wooden taps (very short filtered clicks), felt thumps, a slide whistle for falls,
  a sting on the twist. Music: a quiet plucky loop (plucked triangle/sine notes with fast decay, ukulele-ish, ~110 bpm).
  Mix voices + effects + music (music around -24 dB) into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html
- One page, a 1080x1920 WebGL canvas (`preserveDrawingBuffer: true`) with a 2D caption canvas on top, and
  `window.render(t)` that sets up the WHOLE picture for time t in seconds and draws it. No animation loop, no timers,
  no Math.random() (use `hash` from clay.js): the same t must always give the same frame.
- **12 poses a second:** at the top of render(t): `const T = C.stepT(t); C.boil(t)`. Animate EVERYTHING (characters,
  props, camera, particles, mouths) with T, never with t. Then `C.jitter(obj, t, seed)` on each character and big prop
  after posing it.
- **Characters:** built from a few fat lumps with `blob()` (egg or ball body with the head merged or pressed on, sausage
  arms, flat-bottomed blob feet), head 40-50% of the height, nothing thinner than a finger of clay. Always lumpy
  (amp 0.04-0.06) with 4-8 thumb `dents`, and never symmetric: one eye a little bigger or higher, the belly patch a bit
  off-centre, a tilt. Bead eyes half-sunk into the clay. Brows are clay sausages (inner ends down = angry, up =
  worried, one up = doubt). Mouths are swapped shapes (dark clay sausage or slot: closed, O, wide grin, wobbly frown)
  chosen per pose from the voice loudness, never smoothly morphed. One palette colour + one prop per character, so
  you tell them apart in one glance.
- **The world:** a small tabletop set: lumpy clay ground, a bent painted-cardboard backdrop (sky, hills, clouds, sun,
  visible brush strokes), cardboard buildings with marker-drawn windows, lolly-stick fences, clay trees on wire trunks,
  clay mushrooms, pebbles, buttons and bottle caps as props, 15-30 props, all a little crooked. Two warm tungsten lamps
  (#FFB46E key high left, narrow cone, soft falloff), a weak cool fill from the right (#9FC3E0), a warm rim from behind.
  Three layers in every wide shot (blurry clay lumps close to camera, the action, the backdrop). Something always moves,
  and it's a physical object: a cardboard cloud on a wire, a swaying clay flower, a wobbling fence post, cotton-wool steam.
- **Motion:** stepped, 12 poses a second; snappy anticipation, big squash and stretch on every landing and surprise
  (`squash`), holds of 4-8 poses on a reaction, a tiny boil on every held pose so it's never perfectly still.
- **Camera:** a real camera on a miniature set: lens 35-45 (`PerspectiveCamera(36, ...)`), low, eye level with the
  characters (camera height about 0.6-1x the character's height, looking slightly down at most). Shallow depth of field
  (`cinematic(..., { aperture: 0.0035, maxBlur: 0.016, bloom: 0.03 })`, focus on the face). Mostly locked-off shots or
  slow moves; camera moves are stepped too (use T). Close-ups fill half the frame with one face.
- **Captions:** heavy rounded font (`900 118px "Arial Rounded MT Bold", "Nunito", "Arial Black", sans-serif`), cream
  #F7EBD3 fill, thick #3A2418 outline (lineWidth 26, round joins), soft drop shadow, the word being spoken in mustard
  #F2B33D; 2 to 4 words at a time, centred at about 70% of the height, never over a face, 90 px from every edge; each
  new word pops in with a 2-pose squash (scale 1.25 → 1).

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs needs Playwright once: `npm i playwright && npx playwright install chromium`. It restarts the browser every
120 frames, so a long render doesn't die halfway, and skips frames that already exist (delete frames/ before a full
re-render). Run renders in the foreground and wait for them to finish.
Before the full render, grab one test frame per shot and LOOK at them next to `refs/test-frame.jpg`:
`node stills.mjs test1 1.4 3.5 5.7 ...` renders chosen times in one browser session (copy stills.mjs from this skill),
then tile them into one contact sheet: `ffmpeg -f concat -safe 0 -i list.txt -vf "scale=360:640,tile=5x3" -frames:v 1 sheet.jpg`.
Pick times at each shot's key moment (the splat, the landing, the reveal), not just the middle.
`build-example.mjs` is the build script of the first Short (voices, loudness per pose, caption pages, ffmpeg sound
effects, a plucked music loop, the mix, timeline.js): copy it and change the LINES, POST, ACT and sound events. Save each test
grab under a NEW folder or file name (the image viewer can show a cached old picture for a reused name). Fix, then
render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix: a slow first
second, cut-off captions, a caption over a face, faces too small to read, characters floating or sinking into the clay
ground, dark or flat frames, blank or frozen frames, anything that looks like shiny plastic or a video game instead of
clay, a caption that doesn't match the voice. Also check the motion with numbers: `ffmpeg -ss 1 -i short.mp4 -frames:v 12 -vf "tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null -`
must show one big change (10+) followed by 1-2 tiny ones (~1, grain only): poses hold for 2-3 frames, not glide.
To fix one shot, delete only its frames (frame index = seconds × 30) and run grab.mjs again: it renders just the gaps.
Then render again. Say what you fixed, and write each fix into LOOK.md section 9 "Lessons" as a rule.

## Rules
- Keep every file inside this folder.
- Our own characters and story; no real channel's or studio's characters, no real brands or living people on screen.
- Funny, not cruel: nobody really hurt (clay gets squashed and pushed back into shape, that's all).
- Don't ask questions: make the calls yourself and say what you chose.
