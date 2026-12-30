---
name: stickman-25d-short
description: Make a viral 2.5D stickman Short (hand-drawn stick people with big white heads and faces that act, standing in a real, lit 3D street or room with shadows and depth), vertical 1080x1920, 25-40 seconds, from ONE idea, as a real short.mp4 with a free voice, sound, music and captions. No Blender, no image generators. Use when asked for a 2.5D stickman Short, a 3D stickman, or a stickman story that should look like a film instead of a doodle.
---

# 2.5D stickman Short (no Blender)

You make a finished vertical Short (short.mp4) in the current folder from ONE idea, like "a man rents out his own shadow".
The trick of this style: **the people are simple drawings, the world is real.** Flat stick people act like crazy inside a 3D street
with evening light, shadows, wet floors and blur. Everything is built from code: one HTML page draws every frame with Three.js, a free voice
runs on this computer (Kokoro), ffmpeg does the sound. No Blender, no downloaded pictures, no real people, no brands.

In this folder (copy them next to index.html, don't rewrite them):
- **stick.js**: the stick people. 27 poses, 16 moods, outfits, hats, hair, talking mouths, tears, sweat, and a silhouette mode (a living shadow).
- **stage.js**: pieces of a set. Sky, skyline, hills, clouds, houses with lit windows and shops, trees, lamps, light bulbs, crates, puddles.
- **textures.js**: brick, wood, tile, metal, fabric... plus signs, glowing things, light beams, dust. **film.js**: the movie camera.
- **voice.mjs**: the voice. **build-example.mjs**: voice, captions, sounds and music in one script.
- **starter.html**: a small working page (?part=street | face | room). Open one test frame of it first, then write your own.
- **snap.mjs, snaps.sh, grab.mjs, render.sh, blackcheck.sh**: test frames, frames, the video.
Read the comment at the top of each file before you use it.

example-shadow-for-rent/ is the finished scene of the first Short made with this skill (Gus rents out his shadow). Read it for the light, the camera
slides and the props, but always make your OWN character, places and story.

## 1. The story: story.md
- **0.0 s: the strange thing, already happening**, big face, and the first line says it plainly ("I rented out my shadow for ten dollars a day.").
  No hello, no question, no title card.
- **It goes well, then too well, then wrong.** Three steps, each one bigger than the last. Something funny every 3 seconds: a face, a sound, a fail.
- **The twist at about 75%** comes from something we already saw.
- **The last line runs into the first line**, so people watch it twice.
- One main character with ONE bright colour you know him by, one other character, 2 or 3 places. 70 to 100 spoken words.
- 11 to 15 shots, a hard cut every 2 to 3 seconds, half of them close on a face. Every spoken word is also a caption.
Write a table: shot, place, camera (lens, distance, height, move), who does which pose and mood, light, line.

## 2. Voice, captions, sound: build.mjs
Copy build-example.mjs, change the lines, `ev` (moments that picture and sound share) and the sound list, run `node build.mjs`. It writes
timeline.js (`window.TL`: total, shots, lines with a loudness value per frame for the mouths, captions, ev) and audio/mix.wav.
Needs `npm i kokoro-js` once. Shots are exactly as long as their voice. Every step, pop, fall and coin gets a sound.

## 3. The picture: index.html + main.js
- `npm i three@0.170.0`, the import map from starter.html, a 1080x1920 canvas with `preserveDrawingBuffer: true`, and `window.render(t)` that sets up
  the WHOLE picture for second t and returns the shot id. No timers, no Math.random() (use `hash()`).
- One THREE.Group per place, only one visible. Each place has its own sky, fog, light and camera.
- `talk` follows `lines[i].env` (one value per 1/30 s) for whoever talks. When the hero tells the story himself, his mouth moves only in the shots
  where he looks at us.
- Blend poses with `k` from `backOut()` in about 0.2 s. Never jump, never stand still.
- Captions: an HTML layer, 1 to 3 words at a time, about 96 px, heavy rounded white letters with a thick black outline, the key word yellow
  with a small pop, centred at 74% of the height, 90 px from both sides, never over a face.

**Then read LOOK.md and follow all of it.**

## 4. Frames and the video
Once: `npm i playwright && npx playwright install chromium`
```
./snaps.sh test1              # one test frame per shot + a contact sheet (test1/sheet.jpg): LOOK at it, fix, repeat
./render.sh                   # the whole video, 3 workers, in the foreground
./blackcheck.sh short.mp4     # lists frames with a sudden black box
```
After changing the scene delete the old frames first (`find frames -name 'frame-*.jpg' -delete`), or they are kept.

## 5. Check it before you say it's done
Pull a frame per second from short.mp4, LOOK at every one and fix: feet in the air or in the floor, a person half outside the picture or hidden
behind another one, a hand that points at nothing, an empty wall, a cut-off sign, a caption over a face, a frozen shot, a joke you can't see with
the sound off. Render again and say what you fixed.

## Rules
- Keep every file inside this folder.
- Your own characters and stories. Never copy another channel's people, titles or videos.
- Don't ask questions: make the calls yourself and say what you chose.
