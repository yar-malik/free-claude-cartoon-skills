---
name: <style>-short
description: Make a funny <style> cartoon Short (<one line: what it looks like>), vertical 1080x1920, 20-40 seconds, with a narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. Use when asked for a <style> Short or "<the words people would use for this look>".
---

# <Style> cartoon Short

You make a finished vertical cartoon Short (short.mp4) in the current folder from ONE idea.
The look: <two or three sentences from style.md: shapes, surfaces, light, what makes it this style>.
Everything is built from code: one HTML page draws every frame (<Three.js / canvas 2D / both>), the Mac `say` command
makes the voices, ffmpeg makes the sound effects and puts it together. No downloads of models, images or sounds, no
image generators. Read LOOK.md in this folder and follow all of it, sections 8 (this style) and 9 (lessons) most of all.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s: the most surprising thing in the story, said plainly. No intro, no
  title card. The main character's face is big on screen while it's said.
- <story pattern from style.md: what the stories are about, the kind of joke>.
- Something funny every 2 to 3 seconds: a reaction, a sound, a fail, a look to camera.
- **It gets worse three times**, then **the twist at about 70%**: the thing nobody saw coming.
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut every 2 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (shape, colour, one prop, voice), places (and what fills them), and a table of shots with
camera, action, expression and line.

## 2. Voices and timing: build.mjs
- Narrator: <narrator from style.md> (`say -v <voice> -r <rate>`). Each character gets its own voice
  (`say -v '?'` lists them; Daniel, Fred, Ralph, Samantha, Kathy, Junior work well). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.3 s, except one
  deliberate silent beat before the punchline.
- Write the timing to timeline.js (lines, shots, caption words, expressions, sound events) so the page and the audio
  share one clock.
- Sound effects made with ffmpeg (no downloads): <the kind of effects from style.md>, a whoosh on cuts, a sting on the
  twist. Mix voices + effects (+ <music from style.md, quiet>) into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html
- Get Three.js once with `npm i three` and load it through an import map that maps `"three"` and `"three/addons/"`
  (no internet at render time). One page, a 1080x1920 canvas (`preserveDrawingBuffer: true` for WebGL), and
  `window.render(t)` that sets up the WHOLE picture for time t in seconds and draws it. No animation loop, no timers,
  no Math.random() (use seeded hashes): the same t must always give the same frame.
- **Characters:** <shapes, proportions, faces, surfaces and outlines from style.md>. One colour + one prop per
  character, so you tell them apart in one glance. Faces act: eyes look at who talks, brows move with the feeling, the
  mouth moves with the voice, blinks.
- **The world:** <the places, what fills them, the light and the palette from style.md>. Three layers in every wide
  shot (close, middle, far). Something always moves.
- **Motion:** <smooth or stepped, bouncy or stiff, from style.md>.
- **Camera:** <camera from style.md>. Every shot moves. Close-ups fill half the frame with one face.
- **Captions:** <captions from style.md>, 2 to 4 words at a time, never over a face, 90 px from every edge.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs and cinematic.js are in this skill's folder (copy them next to index.html). grab.mjs needs Playwright once:
`npm i playwright && npx playwright install chromium`. It restarts the browser every 120 frames, so a long render
doesn't die halfway, and skips frames that already exist (delete frames/ before a full re-render).
Run renders in the foreground and wait for them to finish.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix: a slow first
second, cut-off captions, a caption over a face, faces too small to read, characters floating or sinking, dark or flat
frames, blank or frozen frames, a frame that doesn't look like this style, a caption that doesn't match the voice.
Then render again. Say what you fixed, and write each fix into LOOK.md section 9 "Lessons" as a rule.

## Rules
- Keep every file inside this folder.
- Our own characters and story; no real channel's characters, no real brands or living people on screen.
- Funny, not cruel: nobody really hurt.
- Don't ask questions: make the calls yourself and say what you chose.
