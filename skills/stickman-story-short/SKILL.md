---
name: stickman-story-short
description: Make a funny stickman story Short (2D, hand-drawn look), vertical 1080x1920, 20-45 seconds, with a fast first-person narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. Use when asked for a stickman Short, a stick figure cartoon, or a "story time" cartoon Short.
---

# Stickman story Short

You make a finished vertical stickman story Short (short.mp4) in the current folder from ONE idea, like
"I tried to sneak the last slice of pizza at 3 a.m."
Everything is built from code: one HTML page draws every frame on a 2D canvas, the Mac `say` command makes the voices,
ffmpeg makes the sound effects and puts it all together. No downloads, no image generators, no real people or brands.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s, and it is the most surprising thing in the story, said plainly:
  "I got grounded for eating a slice of pizza. At three a.m." No intro, no title card, no "story time".
  The hero's face is big on screen while it's said.
- **First person, fast, relatable.** The hero tells it ("I", "my mum", "my brother"). Short sentences. Something funny
  every 2 to 3 seconds: a reaction, a sound, a fail, a look to camera.
- **It gets worse three times.** Each try fails bigger than the last.
- **The twist at about 70%:** the thing nobody saw coming (who was watching, what was really going on).
- **The last line goes back to the first line**, so the Short loops and people watch again.
- 10 to 16 shots, a hard cut about every 1.5 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (look + one colour + voice), places, and a table of shots with camera, action and line.

## 2. Voices and timing: build.mjs
- Narrator: one clear voice, fast (`say -v <voice> -r 215` to `-r 240`). Other characters get their own voice
  (`say -v '?'` lists them; Junior, Samantha, Daniel, Fred, Ralph, Kathy work well). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.25 s.
- Write the timing to timeline.js (lines, shots, caption words, sound events) so the page and the audio share one clock.
- Sound effects made with ffmpeg (no downloads): a whoosh on cuts, a pop on reactions, a boing, a thud on falls,
  a record-scratch or sting on the twist, tiptoe ticks for sneaking. Mix voices + effects (+ an optional quiet ffmpeg-made
  beat) into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html (2D canvas, hand-drawn look)
- One HTML page with a 1080x1920 `<canvas>` that defines `window.render(t)` and draws the WHOLE picture for time t in
  seconds. No animation loop, no timers, no Math.random(): the same t must always give the same frame
  (use a small seeded hash for any wobble).
- **Stick figures that act:** a big round head (about a third of the body height), thick black lines (14-18 px, round caps
  and joins), arms and legs with elbows and knees. Pose them with joint angles and ease between key poses: anticipation
  before a move, squash when landing, a little overshoot. Never a stiff T-pose.
- **Faces do the comedy:** dot eyes that go wide or squint, eyebrows that tilt, mouths that change shape (smile, O, wobbly
  line, scream). Sweat drops, a red blush, motion lines, "!" and "?" pop-ups over the head.
- **Tell characters apart in one glance:** each one has ONE colour item (a red cap, a yellow hair tuft, a blue scarf).
- **Hand-drawn feel:** lines "boil" a little: re-jitter every point by 1-2 px, changing 8 times a second (seeded by
  floor(t*8)). Off-white paper background, flat colour props with a black outline (fridge, bed, door, pizza box), and a
  soft colour wash that changes per place (kitchen yellow, bedroom blue).
- **Every shot moves the camera:** push in, pan, a quick zoom on a reaction, a shake on a hit. Close-ups fill the frame with
  the face. On the twist: freeze, white flash, zoom.
- Captions: big, white with a thick black outline, 2 to 4 words at a time, in the lower-middle third, never off the
  edges (keep 90 px from every side). The key word of each line in yellow.

**Make every frame look finished, not like a sketch** (people decide in one frame):
- Paper feel: a faint paper grain over the whole frame and lines with a little width change, like a real marker.
- Light: a soft gradient on every background, a soft shadow under every character and prop, and a darker vignette on
  tense moments. Night scenes get a warm lamp glow on the face.
- Full rooms: 8-15 drawn props per place (pictures on the wall, a plant, a rug, a clock), a window with something
  outside. No empty walls.
- Motion everywhere: a slow camera push or drift in every shot, a punch-in on each reaction, speed lines and dust puffs on
  moves, a shake on crashes.
- Check one test frame per place before rendering everything: if it looks like a quick doodle, add light, props and
  texture first.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs is in this skill's folder (copy it next to index.html). It needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
a slow first second, cut-off captions, faces too small to read, limbs that bend the wrong way, characters you can't tell
apart, blank or frozen frames, a caption that doesn't match the voice. Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- No real brands, logos, game names or real people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
