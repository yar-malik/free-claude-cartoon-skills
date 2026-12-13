---
name: roblox-style-cartoon-short
description: Make a funny blocky (Roblox-style) cartoon Short, vertical 1080x1920, 15-30 seconds, with voices, sound effects and big captions, as a real short.mp4. Use when asked for a Roblox-style, blocky, obby or noob-vs-pro cartoon Short.
---

# Roblox-style cartoon Short

You make a finished vertical cartoon Short (short.mp4) in the current folder, from one idea.
Everything is built from code: a Three.js page draws every frame, the Mac `say` command makes the voices,
ffmpeg makes the sound effects and puts it all together. Never use real game names or logos.

## 1. Write the plan first: story.md
- **Two characters** with clear looks (head colour, shirt, one prop) and one voice each (`say -v Junior`, `say -v Daniel`,
  `say -v Samantha`, ...).
- **A hook in the first second**: something big on screen at once (a stamp like "ATTEMPT #100", a fall, a scream).
- **4 to 6 short shots**, each with: camera, action, and one short spoken line.
- **A twist at the end** that makes people replay it.
- Every spoken line is also a big caption.

Example: examples/attempt-100/story.md (a noob tries a lava obby for the 100th time; the pro walks on the lava; the lava is
"only fake for VIPs").

## 2. Voices and timing: build.mjs
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length.
- **Shot lengths come from the real audio lengths**, never guessed. Write them to timeline.js (lines, shots, events).
- Make simple sound effects with ffmpeg (whoosh on cuts, boing for jumps, thud for landings, a stamp hit, a sad trombone)
  and mix voices + effects into audio/mix.wav.
- Example: examples/attempt-100/build.mjs.

## 3. The picture: index.html
- One HTML page with Three.js as an ES module (`npm i three`, an import map for "three" and "three/addons/" pointing into node_modules, so LOOK.md's add-ons load) that defines `window.render(t)` and draws the WHOLE picture for
  time t in seconds. No animation loop, no timers: the same t must always give the same frame.
- Blocky characters: square heads, faces whose eyes and mouth change with the line, swinging arms and legs.
- Bright colours, a simple set, camera moves per shot, the big caption of the line being spoken.
- Example: examples/attempt-100/index.html.

**Make it look like a film: read LOOK.md in this folder and follow all of it** (cinematic.js finish, film lighting, textured
materials, rounded edges, a full layered set with particles, a moving film camera). A plain box on a flat floor is never
done. Check one test frame against the bar in LOOK.md sections 7 and 8 before rendering everything.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
(grab.mjs needs Playwright once: `npm i playwright && npx playwright install chromium`.)

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), look at them, and fix:
cut-off captions, characters walking through each other, blank or frozen frames, a caption that doesn't match the voice.
Then render again.

## Rules
- Keep every file inside this folder.
- No real game names, logos or real people.
- Don't ask questions: make the calls yourself and say what you chose.
