---
name: comic-story-short
description: Make a viral animated story Short in a comic-book look (thick black ink outlines, flat bright colours, printed dots, smug faces, time jumps like "DAY 1" and "10 YEARS LATER", huge labelled weights, comic sound words), vertical 1080x1920, 25-40 seconds, from ONE silly problem, as a real short.mp4 with a free voice, sound, music and captions. No Blender, no image generators. Use when asked for an animated story, a comic-style cartoon, a training or "10 years later" story, or a story Short in the style people know from channels like TOI and Miko.
---

# Comic story Short (no Blender)

You make a finished vertical Short (short.mp4) in the current folder from ONE silly problem, like "a boy can't open a pickle jar".
A tiny problem gets a ridiculous, heroic answer, time jumps forward, and the ending is smaller than everybody expects.
Everything is built from code: one HTML page draws every frame with Three.js, a free voice runs on this computer (Kokoro), ffmpeg does
the sound. No Blender, no downloaded models or pictures, no real people, no brands.

In this folder (copy them next to index.html, don't rewrite them):
- **toon.js**: the people, already inked. A face that acts (`MOOD.smug`, `.fierce`, `.shock` ...), hoodie, hands that reach, `buff: 0..1` for small muscles and `toy({ hulk: 0..1 })` for a
  really strong body (bare arms, wide shoulders; build one person per time jump).
  `cel()` is the comic colour for everything you build, `ink()` its black outline, `face()` puts a face on anything.
- **comic.js**: the punch. Speed lines, comic sound words, the time-jump card, arrows, dust clouds, flying rocks, cracks, a ray background,
  a weight, a barbell, a jar, and two full places: `kitchen()` and `mountain()`.
- **world.js**: light, sky, clouds, a full street (`town()`) and single pieces. `fling`, `float` and `shake` break the street.
- **cinematic.js**: the camera finish. **lib.js**: small helpers. **voice.mjs**: the voice. **build-example.mjs**: voice, captions, sounds, music in one script.
- **starter.html**: a small working page (?part=face | kitchen | mountain | street | hit | cast). Open one test frame of it first.
- **snap.mjs, snaps.sh, grab.mjs, render.sh, blackcheck.sh**: test frames, frames, the video.

example-pickle-jar/ is the finished scene of the first Short made with this skill (a boy trains ten years to open a jar). Its main.js has the bushy beard, the
glass jar with a drawn edge, the haze and the mountain with a face: read it when you need one of those. Always make your OWN character and story.

Read the comment at the top of toon.js, comic.js and world.js before you use them.

## 1. The story: story.md
- **0.0 s: the problem, already happening**, big face, and the first line says it ("This jar has beaten me for ten years."). No hello, no title card.
- **A tiny problem, a far too serious answer.** That gap is the whole joke. Everybody in the story takes it completely seriously.
- **Time jumps.** At least three cards (DAY 1, DAY 100, 10 YEARS LATER). After every jump something you can SEE is different: bigger arms, a beard, a
  heavier weight, a new season, and the thing itself hasn't moved.
- **A label on every heavy thing** ("1000 KG"). People read it before they hear it. Each label is bigger than the last.
- **One person who isn't impressed.** Two words at most.
- **The twist** makes all that work pointless, and it was visible from the first shot. Then the last line runs into the first line.
- 11 to 15 shots, a hard cut every 2 to 3 seconds, half of them close on a face. 65 to 90 spoken words. Every spoken word is also a caption.
Write a table: shot, place, camera (lens, distance, height, move), who does which pose and mood, what moves, card or label, line.

## 2. Voice, captions, sound: build.mjs
Copy build-example.mjs, change the lines, `ev` (moments that picture and sound share) and the sound list, run `node build.mjs`. It writes timeline.js
(`window.TL`: total, shots, lines with a loudness value per frame for the mouths, captions, ev) and audio/mix.wav. Needs `npm i kokoro-js` once.
Narrator fast and very serious, like a sports film. A gong or a big drum on every time card, a deep hit for every weight, a tiny pop for the tiny ending.
**Half a second of total silence** right before the twist.

## 3. The picture: index.html + main.js
- `npm i three@0.170.0` (newer versions dropped a pass cinematic.js needs), the import map and the renderer settings from starter.html (no tone mapping:
  the colours must stay flat and bright), a 1080x1920 canvas with `preserveDrawingBuffer: true`, and `window.render(t)` that sets up the WHOLE picture for
  second t and returns the shot id. No timers, no Math.random() (use `hash()`).
- One THREE.Group per place, only one visible, each with its own sky and light. `O.clear()` first in every frame, then the lines, words and cards of this shot.
- `open` follows `lines[i].env` (one value per 1/30 s) for whoever talks.
- Everything you build yourself: `cel()` colour, then `ink(thing, 6, { one: true })`. People are inked already. Nothing without an outline, except sky and ground.
- Captions: an HTML layer above the overlay, 1 to 4 words at a time, about 96 px, heavy rounded white letters, thick black outline, the key word yellow with a
  small pop, centred at 74% of the height, 90 px from both sides, never over a face.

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
Pull a frame per second from short.mp4, LOOK at every one and fix: a head cut off, a caption, card or word over a face, a label you can't read, hands that
don't touch what they hold, feet in the floor, an empty sky, a frozen shot. Render again and say what you fixed.

## Rules
- Keep every file inside this folder.
- Cartoon strength, never gore.
- Your own characters and stories. Never a plain white ball head in a blue hoodie or a purple head with a curl: those belong to other channels. Don't copy
  anybody's people, titles or videos.
- Don't ask questions: make the calls yourself and say what you chose.
