---
name: what-if-short
description: Make a viral 3D "What if ...?" cartoon Short (what if Earth stopped spinning, what if gravity switched off), with smooth vinyl-toy people with big faces that act, a whole toy town that can fly apart, a planet with a face, a big number on top that gets worse, vertical 1080x1920, 25-40 seconds, from ONE question, as a real short.mp4 with a free voice, sound, music and captions. No Blender, no image generators. Use when asked for a "what if" video, a 3D what-if cartoon, or a funny science Short.
---

# 3D "What if ...?" Short (no Blender)

You make a finished vertical 3D Short (short.mp4) in the current folder from ONE question, like "What if gravity took a day off?".
One small, silly decision breaks a law of nature, and it gets worse every three seconds. Real facts, stupid people.
Everything is built from code: one HTML page draws every frame with Three.js, a free voice runs on this computer (Kokoro), ffmpeg does
the sound. No Blender, no downloaded models or pictures, no real people, no brands.

In this folder (copy them next to index.html, don't rewrite them):
- **toy.js**: the people. Smooth toy figures, big round head, a face that acts (`MOOD.bored`, `.panic`, `.smug` ...), hoodie, hands that reach, `P.fly(t)`
  for somebody in the air. `face()` puts the same face on anything: a planet, a cloud, a toaster.
- **world.js**: the world and how it breaks. Earth, moon, sky, a full street (`town()`), an ice world, house, car, cow, penguin, bed, lever, sign, sea,
  a giant wave, and `fling` / `float` / `shake` / `grow`, wind streaks, debris, and `hud()`, the big number on top.
- **cinematic.js**: the movie camera. **lib.js**: small helpers. **voice.mjs**: the voice. **build-example.mjs**: voice, captions, sounds, music in one script.
- **starter.html**: a small working page (?part=face | street | fling | float | earth | ice | wave | cast). Open one test frame of it first.
- **snap.mjs, snaps.sh, grab.mjs, render.sh, blackcheck.sh**: test frames, frames, the video.

example-five-more-minutes/ is the finished scene of the first Short made with this skill (Gus pulls the lever marked EARTH). Its set.js has the patchwork
quilt, the wave that towers and crashes, the volcanoes with rivers of lava, and the haze: read it when you need one of those. Always make your OWN character
and story.

Read the comment at the top of toy.js and world.js before you use them.

## 1. Facts first: facts.md
One wrong number in the comments kills the video.
- Read the source you were given. Write facts.md: every fact the Short says or shows, with the exact sentence it comes from.
- Not in facts.md = not in the Short. If the source says "about", say "about". If it only holds in one place (the equator), say that place.
- No source given? Find one from a museum, a university, a space agency or an encyclopedia, and write down the link.

## 2. The story: story.md
- **0.0 s: it already happens.** First picture = the craziest moment or the decision itself, big face, and the first line is the question ("What if Earth just ...
  stopped?"). No hello, no title card.
- **Somebody stupid causes it, for a tiny reason.** He wants five more minutes of sleep. She doesn't want to walk. That's the joke the whole Short stands on.
- **A ladder.** Every shot is one step worse than the last: him, his street, the whole sea, the planet. Show the number on top (`hud()`) and let it change.
- **One place or person that doesn't care**, because the facts say so. The deadpan face in the middle of the end of the world is the biggest laugh.
- **The twist** comes from a fact, or from the tiny reason in the beginning. Then the last line runs into the first line.
- 10 to 14 shots, a hard cut every 2 to 3 seconds, half of them close on a face. 65 to 90 spoken words. Every spoken word is also a caption.
Write a table: shot, place, camera (lens, distance, height, move), who does which mood, what breaks, number on top, line.

## 3. Voice, captions, sound: build.mjs
Copy build-example.mjs, change the lines, `ev` (moments that picture and sound share) and the sound list, run `node build.mjs`. It writes timeline.js
(`window.TL`: total, shots, lines with a loudness value per frame for the mouths, captions, ev) and audio/mix.wav. Needs `npm i kokoro-js` once.
Narrator dry and calm, the people loud. Every whoosh, crash, moo and pop gets a sound. **Half a second of total silence** right before the worst moment.

## 4. The picture: index.html + main.js
- `npm i three@0.170.0` (newer versions dropped a pass cinematic.js needs), the import map from starter.html, a 1080x1920 canvas with
  `preserveDrawingBuffer: true`, and `window.render(t)` that sets up the WHOLE picture for second t and returns the shot id. No timers, no Math.random() (use `hash()`).
- One THREE.Group per place, only one visible, each with its own sky and light.
- `open` follows `lines[i].env` (one value per 1/30 s) for whoever talks. The narrator is never seen.
- Captions: an HTML layer, 1 to 4 words at a time, about 96 px, heavy rounded white letters, thick black outline, the key word yellow with a small pop, centred
  at 74% of the height, 90 px from both sides, never over a face.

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
Pull a frame per second from short.mp4, LOOK at every one and fix: a head cut off, a person flying out of the picture, a caption or the number over a face,
feet in the floor, an empty sky, a frozen shot, a number that isn't in facts.md. Render again and say what you fixed.

## Rules
- Keep every file inside this folder.
- Cartoon chaos, never gore: everybody lands somewhere soft and silly.
- Your own characters and stories. Never copy another channel's people, titles or videos.
- Don't ask questions: make the calls yourself and say what you chose.
