---
name: explainer-3d-short
description: Make a viral 3D explainer Short ("what really happens inside your body when..."), with a funny cartoon person, a head that turns to glass, a talking brain, blood vessels and nerves, vertical 1080x1920, 25-40 seconds, from ONE true fact, as a real short.mp4 with a free voice, sound and captions. No Blender, no image generators. Use when asked for a 3D explainer Short, a "what happens if" video, a body or science animation, or a satisfying educational 3D Short.
---

# 3D explainer Short (no Blender)

You make a finished vertical 3D Short (short.mp4) in the current folder from ONE true fact, like "why you get goosebumps".
Something silly happens to a cartoon person, the camera dives INSIDE, we see the real reason, and it ends on a laugh.
Everything is built from code: one HTML page draws every frame with Three.js, a free voice runs on this computer (Kokoro), ffmpeg
does the sound. No Blender, no downloaded models or pictures, no real people, no brands.

In this folder (copy them next to index.html, don't rewrite them):
- **anatomy.js**: the inside of the body. Glass head with a scan line, a brain that can talk, vessels you can squeeze and swell,
  nerves with a running signal, the inside of a tube, wet tissue, backdrop, reflections, labels. Read the comment at the top.
- **people.js + skin.js + lib.js**: the cartoon person. `person({ out: 'tee', ... })`, then `P.pose({...})`.
- **cinematic.js**: the movie camera. **voice.mjs**: the voice. **build-example.mjs**: voice, captions, sounds and music in one script.
- **starter.html**: a small working page that uses all of it. Open one test frame of it first, then write your own.
- **snap.mjs, snaps.sh, grab.mjs, render.sh, blackcheck.sh**: test frames, frames, the video.

example-brain-freeze/ is the finished scene of the first Short made with this skill (Gus, a beach dad, and his brain freeze). Read it for the
light, the glass shots, the vessel and the talking brain, but always make your OWN character, place and story.

## 1. Facts first: facts.md
One wrong fact in the comments kills the video.
- Read the source you were given and write facts.md: each fact the Short says or shows, with the exact sentence it comes from.
- Not in facts.md = not in the Short. If the source says "believed to", don't say it as certain: say "Scientists think ...", or pick a surer fact.

## 2. The story: story.md
- **0.0 s: the weird thing, already happening**, big face, with the first line saying what the viewer never knew ("Brain freeze isn't
  in your brain."). No hello, no question, no title card.
- **A chain, not a list:** this happens, SO that happens, SO that happens. One step per shot. Each step must be something you can SEE
  move: a vessel that shrinks, a signal that runs, a wall that turns blue.
- **Dive in by shot 3.** Outside, then the glass scan, then deeper each time. Come back out for the pay-off.
- **The parts have opinions.** The brain, the tongue or a red blood cell says one short, silly line. 1 or 2 of these, no more.
- **The useful bit** near the end (the fix, the trick), in one line, done by the person on screen.
- **Then a last joke** that breaks the fix or repeats the mistake, so the end runs into the start.
- 9 to 13 shots, a hard cut every 2 to 3.5 seconds. Every spoken word is also a caption.
Write a table: shot, place (outside / glass / inside), camera, what moves, line.

## 3. Voice, captions, sound: build.mjs
Copy build-example.mjs, change the lines, `ev` (moments that picture and sound share) and the sound list, run `node build.mjs`. It
writes timeline.js (`window.TL`: total, shots, lines with a loudness value per frame for the mouths, captions, ev) and audio/mix.wav.
Needs `npm i kokoro-js` once. Shots are exactly as long as their voice. Every squeeze, scan, zap and gulp gets a sound.

## 4. The picture: index.html + main.js
- `npm i three@0.170.0` (newer versions dropped a pass cinematic.js needs), the import map from starter.html, a 1080x1920 canvas with
  `preserveDrawingBuffer: true`, `renderer.localClippingEnabled = true`, and `window.render(t)` that sets up the WHOLE picture for second
  t and returns the shot id. No timers, no Math.random() (use `hash()`).
- One THREE.Group per place, only one visible. Each place has its own backdrop, light and camera.
- Your person: own clothes, colours and hair, one prop he holds the whole time. `out: 'tee'` is the simple outfit. Don't reuse the
  boy from starter.html.
- Mouths follow `lines[i].env` (value per 1/30 s) for whoever talks. The narrator is never seen.
- Captions: an HTML layer, 2 to 4 words at a time, about 92 px, heavy rounded white letters with a thick black outline, the key word
  yellow with a small pop, centred at 74% of the height, 90 px from both sides, never over a face or over the thing that's explained.

**Then read LOOK.md and follow all of it.**

## 5. Frames and the video
Once: `npm i playwright && npx playwright install chromium`
```
./snaps.sh test1              # one test frame per shot + a contact sheet (test1/sheet.jpg): LOOK at it, fix, repeat
./render.sh                   # the whole video, 3 workers, in the foreground
./blackcheck.sh short.mp4     # lists frames with a sudden black box
```
After changing the scene delete the old frames first (`find frames -name 'frame-*.jpg' -delete`), or they are kept.

## 6. Check it before you say it's done
Pull a frame per second from short.mp4, LOOK at every one and fix: an inside shot where you can't tell what you're looking at, a part
that doesn't visibly move, a face cut off, a caption over a face, hands through the head, an empty backdrop, a frozen shot, anything
that isn't in facts.md. Render again and say what you fixed.

## Rules
- Keep every file inside this folder.
- Clean, never gross: no blood outside a vessel, no wounds, nobody hurt for real.
- It explains, it doesn't give medical advice.
- Don't ask questions: make the calls yourself and say what you chose.
