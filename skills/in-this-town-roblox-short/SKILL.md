---
name: in-this-town-roblox-short
description: Make a viral "In this town..." story Short in a blocky (Roblox-style) cartoon look, vertical 1080x1920, 25-45 seconds, with a fast first-person narrator, character voices, sound effects and big captions, as a real short.mp4. Use when asked for an "In this town" or "In this world" Short, or a blocky story Short built on one strange rule.
---

# "In this town" blocky story Short

You make a finished vertical story Short (short.mp4) in the current folder from ONE rule, like
"In this town, your hair shows how you really feel."
Everything is built from code: a Three.js page draws every frame, the Mac `say` command makes the voices,
ffmpeg makes the sound effects and puts it all together. Never use real game names, logos or real people.

## 1. The story first: story.md
Write the plan before any code. The format:
- **The rule is the first words**, spoken at 0.0 s: "In this town, ..." No intro, no title card, no logo.
  The hero's face is on screen while the rule is said.
- **A rule you can SEE** on something everyone has (hair, shadow, voice, height, a number over the head). People watch
  without sound: if you can't draw it, it won't work.
- **First person, fast.** The hero tells the story ("I", "my best friend"). Short sentences, a small joke every few seconds.
- **Someone at stake.** The hero risks something for a friend (or a friend for the hero).
- **It gets worse, then the twist** at about 70% of the video: who really wins, or what the rule really costs.
- **The last line goes back to the rule** (a callback to the first sentence), so it loops and people watch again.
- 8 to 14 shots, a hard cut about every 1.5 to 3 seconds, half of them close-ups on faces.
- Every spoken word is also a big caption.

Write story.md as: characters (look + voice), the town (set), and a table of shots with camera, action and the line.

## 2. Voices and timing: build.mjs
- Narrator: one clear voice, fast (`say -v <voice> -r 210` to `-r 240`). Characters who speak get their own voice
  (`say -v '?'` lists them; Junior, Samantha, Daniel, Fred, Ralph, Kathy work well). Keep character lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pauses longer than 0.25 s.
- Write the timing to timeline.js (lines, shots, caption words, events) so the page and the audio share one clock.
- Sound effects made with ffmpeg (no downloads): a whoosh on cuts, a pop when the rule shows, a boing, a thud, a sting
  for the twist, a soft rising tone under the ending. Mix voices + effects (+ an optional quiet ffmpeg-made beat) into
  audio/mix.wav, voices clearly on top.

## 3. The picture: index.html
- One HTML page with Three.js as an ES module (`npm i three`, an import map for "three" and "three/addons/" pointing into node_modules, so LOOK.md's add-ons load) that defines `window.render(t)`
  and draws the WHOLE picture for time t in seconds. No animation loop, no timers, no randomness that changes between
  calls: the same t must always give the same frame.
- Blocky characters: square heads, faces (eyes, brows, mouth) that change with the line, swinging arms and legs,
  different colours and one prop each so you can tell them apart in one glance.
- **Show the rule on screen** every time it matters (the hair changes colour, the shadow moves, the number changes).
- A small blocky town: a street, houses, a school or a shop, sky with a few clouds, warm light.
- Every shot moves the camera (push in, pan, orbit, shake on hits). Close-ups fill the frame with the face.
- Captions: big, white with a thick black outline, 2 to 5 words at a time, in the middle-lower third, never off the edges
  (keep 90 px from every side). The rule word (e.g. "HAIR") in a colour.

**Make it look like a film: read LOOK.md in this folder and follow all of it** (cinematic.js finish, film lighting, textured
materials, rounded edges, a full layered set with particles, a moving film camera). A plain box on a flat floor is never
done. Check one test frame against the bar in LOOK.md section 7 before rendering everything.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs is in this skill's folder (copy it next to index.html). It needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Tip: before the full render, grab a handful of single test frames (one per shot) and look at them. Fix, then render all.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
the rule not visible in the first second, cut-off captions, faces hidden or cropped, the camera inside a wall,
characters walking through each other, blank or frozen frames, a caption that doesn't match the voice.
Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- No real game names, logos, brands or real people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
