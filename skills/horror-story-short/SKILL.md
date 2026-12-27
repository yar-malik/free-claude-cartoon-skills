---
name: horror-story-short
description: Make a funny-scary 3D horror story cartoon Short (cartoon people with big faces, a spooky place at night full of things, moonlight and one warm lamp, something at the door), vertical 1080x1920, 30-40 seconds, with a whispering narrator, character voices, creaks and heartbeats, big captions and a twist that turns the fear into a laugh, as a real short.mp4. No Blender, no image generators. Use when asked for a horror story Short, a scary cartoon, a ghost story animation or a "one rule: never open that door" style Short.
---

# 3D horror story Short (no Blender)

You make a finished vertical 3D cartoon Short (short.mp4) in the current folder from ONE idea, like
"A baker's oven keeps whispering her name after closing time."
It is campfire scary: real tension, a real jump, then a laugh. No blood, no gore, nobody gets hurt.
Everything is built from code: one HTML page draws every frame in 3D with Three.js, the Mac `say` command makes the voices,
ffmpeg makes the sound effects and puts it all together. No Blender, no downloaded models or images, no image generators,
no real people, brands or film characters.

In this folder: LOOK.md (how it must look), cinematic.js (the movie camera), people-kit/ (working cartoon people: modelled
faces, skin and cloth shaders, arms and legs that reach), build-example.mjs (voices, captions, sounds in one script),
grab.mjs, snap.mjs, snaps.sh, render.sh, blackcheck.sh (frames, test frames, the video).
example-door-13/ is the finished scene of the first Short made with this skill (a night guard, a toy museum, a giant bear): read its
people.js, skin.js and bear.js for the newest eyes, brows, light and fur, but always make your OWN characters, place and story.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s: the strange rule or the wrong thing, said plainly ("This bakery has one
  rule. Never answer the oven."). No intro, no title card, no "it was a dark night". The scared face or the thing itself is
  big on screen while it's said.
- **One place, one person, one wrong thing.** The viewer must get it in one second with the sound off.
- **Fear is waiting, then a reaction.** Build it in three steps, each one closer or stranger than the last (a sound, a
  shadow, a hand). Cut to the face after every step. Something new every 2 to 3 seconds.
- **One silent beat** (0.5 to 0.8 s) right before the reveal. That's the only pause in the Short.
- **The reveal at about 65%:** big, close, sudden, with the loudest sound in the Short.
- **Then the twist that turns it into a laugh**, about 2 seconds later: the scary thing wants something small and normal, or
  the person is the scary one, or the rule was there to protect the monster. It has to be planted early, in plain sight
  (a sign, a prop, a line), so people go back to check.
- **The last line goes back to the first line**, so the Short loops.
- 10 to 14 shots, a hard cut every 2 to 3 seconds. Half of them close-ups on a face.
- Every spoken word is also a big caption.

Write story.md as: characters (one clear shape, colours, one prop, voice), the place, what is planted and where it pays off,
and a table of shots with camera, light, action and line.

## 2. Voices and timing: build.mjs
Copy build-example.mjs (a finished build script from another cartoon) and change the lines, voices, sound events and music.
- Narrator: low and close, like telling it by a campfire (`say -v Daniel -r 185` to `-r 200`), never slower. Characters get
  their own voices (`say -v '?'` lists them) and short lines. The monster's voice should be the opposite of what it looks like.
- **Shot lengths come from the real audio lengths**, never guessed. No pause over 0.25 s except the one silent beat.
- Write timeline.js (lines, shots, caption words, loudness per frame for the mouths, sound events) so page and audio share
  one clock.
- **Sound is half the fear.** Made with ffmpeg or in the script, no downloads: a low room drone that rises shot by shot, a
  slow heartbeat that gets faster, floorboard and door creaks, a ticking clock that STOPS at the silent beat, wind, polite
  or heavy knocks, a hard sting on the reveal, then something silly and light after the twist. The voices stay clearly on
  top; the final mix peaks near -1 dB.

## 3. The picture: index.html (Three.js)
- `npm i three@0.170.0` (newer versions dropped GTAOPass, which cinematic.js needs), loaded through an import map (`"three"` and
  `"three/addons/"` → node_modules/three/...; no internet at render time). One page, a 1080x1920 WebGL canvas,
  `preserveDrawingBuffer: true`, and `window.render(t)` that sets up the WHOLE picture for time t in seconds. No animation
  loop, no timers, no Math.random(): the same t must always give the same frame.
- **People:** start from people-kit/ (copy lib.js, skin.js and people.js next to index.html). `person({...})` builds one, and
  `P.pose({...})` acts: lean, head, look, lids, brows, mouth, both hands. `aimLights()` in skin.js needs the key and rim
  direction every shot. Its `cast()` belongs to another cartoon: write your OWN cast, outfits, hair and hats. Never reuse those four.
- **The thing** (ghost, monster, shadow): one simple silhouette you can read in half a second, with a real material (cloth
  with folds, fur, wood, clay) and eyes that catch light. Show parts first (a hand, a shadow, two eyes in the dark), all of it only
  at the reveal.
- **Acting, not sliding:** anticipation, squash and stretch, trembling hands, a gulp, eyes that move before the head does.
- **Captions:** an HTML layer on top of the canvas, big rounded white text with a thick black outline, 2 to 4 words at a
  time, in the lower-middle third, 90 px from every side, never over a face. The scary word of each line in yellow.

**Make it look like a film: read LOOK.md in this folder and follow all of it.** Check one test frame against the bar in
LOOK.md section 7 before building every shot.

## 4. Frames and the video
Copy grab.mjs, snap.mjs, snaps.sh, render.sh and blackcheck.sh next to index.html. They need Playwright once:
`npm i playwright && npx playwright install chromium`.
```
./snaps.sh test1            # one test frame per shot + a contact sheet: LOOK at it, fix, repeat with test2...
./render.sh                 # the full render, three workers in the foreground, then short.mp4 (run again after a crash)
./blackcheck.sh short.mp4   # lists frames with a sudden black box
```
After changing the scene, delete the old frames first, or they are kept.
**Run every render in the foreground and wait for it to finish.**

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix: a slow first
second, a frame so dark you can't tell what's happening on a phone, cut-off captions, faces too small to read, eyes looking
the wrong way, hands going through things, people floating above the floor, blank or frozen frames, a caption that doesn't
match the voice, a twist that wasn't planted. Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- Scary, never cruel: no blood, no weapons used on anyone, no real tragedies.
- No real brands, logos, game or film characters, or real people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
