---
name: roblox-aura-short
description: Make a viral Roblox-style "aura" Short - blocky game-style people in a cosy golden village, ONE rule nobody may break, a calm hero, a loud villain who breaks the rule, then the sky tears open (purple vortex, glowing eyes, lightning, slow motion, shock waves). Vertical 1080x1920, 20-35 seconds, from ONE rule, as a real short.mp4 with free voices, sound, music and captions. No Blender, no video generators. Use when asked for an aura video, a Roblox-style VFX reel, or an "in this town you never ..." Short with effects.
---

# Roblox-style aura Short (no Blender)

You make a finished vertical Short (short.mp4) in the current folder from ONE rule, like "In this village, you never skip the queue in front of Nils".
A cosy, funny little village. One rule. Somebody big and loud breaks it. The calmest person in town does almost nothing, and the sky tears open.
Everything is built from code: one HTML page draws every frame with Three.js, a free voice runs on this computer (Kokoro), ffmpeg does the sound.
No Blender, no downloaded models, no Roblox logos, items or game footage: our own blocky people.

In this folder (copy them next to index.html, don't rewrite them):
- **block.js**: the people. Square bodies, faces that act (`MOOD.bored`, `.angry`, `.panic` ...), knitted scarves, coats, dresses, armour, crowns, helmets, buns, beards,
  capes that blow, hands that hold things (`P.grip`), any size from a child to a giant.
- **village.js**: the place. Timber houses, cobbles, stalls, lanterns, autumn trees, a clock tower, falling leaves, golden light, and a sky that can turn into a vortex.
- **aura.js**: the big moment. Black silhouette with a burning edge, glowing eyes, aura fire, lightning, cracks in the ground, shock waves, sparks, rocks that rise,
  slow motion, impact frames.
- **depth.js**: more layers. Houses on a slope, a castle, a windmill, smoke, mist, birds, blurred things near the lens, a street that goes dark (`D.ground`), debris and burning crumbs in the sky.
- **cinematic.js**: the movie camera (`fx.vfx()` = flash, black-white impact frame, zoom blur). **face.js, lib.js**: helpers. **voice.mjs**: the voices.
  **build-example.mjs**: voices, captions, sounds and music in one script, with the silence, the boom and the beat already in it.
- **starter.html**: a working page (?part=face | street | cast | clash | vortex | charge | giant | hit). Open a test frame of every part first, and read how it's lit.
- **snap.mjs, snaps.sh, grab.mjs, render.sh, blackcheck.sh**: test frames, frames, the video.

Read the comments at the top of block.js, village.js, aura.js and depth.js before you use them.

example-last-cookie/ is the finished scene of the first Short made with this skill (a knight takes the last cookie from Grandma Dot): story.md, build.mjs, index.html
and main.js. Read its main.js to see how every shot is set up. Copy the technique, never the story or the people: every Short gets its own village.

## 1. The story: story.md
- **0.0 s: the rule.** The hero's face fills the picture, perfectly calm, and the narrator says the rule in under 3 seconds: "In this village, you never ...". No title card, no hello.
- **The hero is the last person you'd be afraid of**, and has one tiny thing they love (a cup, a spoon, a chair). They hardly speak: 0 to 4 words in the whole Short.
- **The villain is the opposite**: huge, shiny, loud, sure of himself. He breaks the rule on purpose, slowly, in close-up. The villagers see it coming: one of them warns him.
- **The freeze.** Right after he breaks it: everything stops. No music, no wind, one leaf hangs in the air, one tiny sound ("tink"). The hero slowly looks up. Hold it a full second.
- **The aura**, 6 to 9 seconds, in steps, each bigger than the last: eyes light up, ground cracks, things rise, the sky turns into a vortex, the silhouette, one giant picture nobody expects.
- **The hit is tiny.** The sky is falling, and the hero uses one finger, one spoon, one word. That's the joke.
- **After:** sunshine, birds, everybody acts as if nothing happened. The villain follows the rule now, and looks it. Last line = a twist that leads back into the rule (loop).
- 12 to 16 shots, a cut every 1.5 to 2.5 seconds. 45 to 70 spoken words. Every spoken word is a caption.
Write a table: shot, seconds, place, camera (lens, distance, height, move), who does which mood, which effect, sound, line.

## 2. Voices, captions, sound: build.mjs
Copy build-example.mjs, change the lines, `ev` (moments that picture and sound share) and the sound list, run `node build.mjs`. It writes timeline.js
(`window.TL`: total, shots, lines with a loudness value per 1/30 s for the mouths, captions, ev) and audio/mix.wav. Needs `npm i kokoro-js` once.
Narrator deep and calm. Villain loud. **The shape is: music, sudden silence, tink, air pulled in, BOOM, choir and rumble, the hit, then a hard beat.** Never use a known song.

## 3. The picture: index.html + main.js
- `npm i three@0.170.0`, the import map from starter.html, a 1080x1920 canvas with `preserveDrawingBuffer: true`, and `window.render(t)` that sets up the WHOLE
  picture for second t and returns the shot id. No timers, no Math.random() (use `hash()`).
- One `village()` for the whole Short. Before each shot: put every effect at k = 0 (or s = -1), `silhouette(root, 0)`, `V.reset()`, then switch on what this shot needs.
- `open` follows `lines[i].env` for whoever talks. The narrator is never seen.
- Captions: an HTML layer, 1 to 4 words at a time, serif capitals (Georgia or Palatino, bold, about 84 px), cream letters with a soft gold glow and a dark outline,
  the key word bigger, centred at 74% of the height, 90 px from both sides, never over a face. In the aura shots they glow in the aura colour.

**Then read LOOK.md and follow all of it.**

## 4. Frames and the video
Once: `npm i playwright && npx playwright install chromium`
```
./snaps.sh test1              # one test frame per shot + a contact sheet (test1/sheet.jpg): LOOK at it, fix, repeat
./render.sh                   # the whole video, 3 workers, in the foreground
./blackcheck.sh short.mp4     # lists frames with a sudden black box (the two impact frames are fine)
```
After changing the scene delete the old frames first (`find frames -name 'frame-*.jpg' -delete`), or they are kept.

## 5. Check it before you say it's done
Pull a frame per second from short.mp4, and 10 frames per second from the aura. LOOK at every one and fix: a head cut off, a caption over a face, a hand that misses the
thing it holds, feet in the floor, a white picture with nothing in it, an effect that hides the hero, a frozen shot. Render again and say what you fixed.

## Rules
- Keep every file inside this folder.
- Cartoon power, never gore: the villain lands somewhere soft and silly.
- Your own hero, rule and story. Never copy another channel's people, names or videos.
- Don't ask questions: make the calls yourself and say what you chose.
