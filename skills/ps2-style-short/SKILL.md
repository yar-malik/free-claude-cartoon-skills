---
name: ps2-style-short
description: Make a funny PS2 style cartoon Short (early-2000s console game look, low-poly people with painted faces, a warm hazy street, mission names, a map, money and a silly health bar), vertical 1080x1920, 25-40 seconds, from ONE everyday idea played like a video game mission, with character voices, sound effects, music, captions and a twist, as a real short.mp4. No Blender, no image or video generators. Use when asked for a PS2 style video, PS2 graphics, a retro game cutscene, a "life as a video game" Short, or a 2004 game look.
---

# PS2 style Short (no Blender)

You make a finished vertical Short (short.mp4) in the current folder from ONE everyday idea, like "a boy is sent to buy milk",
played as if it were a mission in an old console game. Everything is code: one HTML page draws every frame with Three.js, the Mac `say` command
makes the voices, build.mjs makes the sounds and the music. No Blender, no downloads of models, pictures or sounds, no image generators.
Read LOOK.md and follow all of it.

## 0. Start from what's here
Copy `ps2.js`, `build.mjs`, `grab.mjs`, `snap.mjs`, `snaps.sh`, `render.sh` and `starter.html` (as index.html) into the folder. Run
`npm i three@0.170.0 playwright && npx playwright install chromium`, then `./snaps.sh look 0.5 1.5 2.5 3.5 4.5 5.5 6.5` and look at look/sheet.jpg: that's the bar.
example-the-cancellation/ is the finished Short this skill was taught on (a man tries to cancel his gym membership): read its index.html for the
bright side light, the light edge round every person and the things near the lens, but always make your OWN people, places and story.
Then read ps2.js: `person()` (looks, clothes, `pose()`), the places (`street()`, `room()`, `building()`, `car()`, `shelves()`, `sign()`), `game()` (camera, moods, HUD).

## 1. The story first: story.md
- **The hook is the first line**, spoken at 0.0 s: the small problem said like it's life or death. The mission name is on screen in the first 3 seconds.
- An everyday thing everyone knows (parents, work, food, school, neighbours) that gets worse three times, each time in game language: a new objective,
  a wrong choice, a bar that drops, a side quest nobody wanted.
- Something funny every 2 to 3 seconds: a face, a fail, a HUD joke, somebody who stands and stares like a background character.
- **A twist at about 75%** that nobody sees coming but that was planted early, in plain sight.
- **The last line leads back to the first**, so it loops ("mission failed, try again" is a loop by itself, but find a better one).
- 10 to 14 shots, a cut every 2 to 3 seconds, half of them close-ups.
Write story.md as: characters (looks, clothes, voice), places and moods, what is planted, and a table of shots with camera, action, mood, HUD and line.

## 2. Voices and timing: build.mjs
Edit CAST, SH, the sound events and `quiet`, then `node build.mjs`. Shot lengths come from the real audio, never guessed. Short lines (2 to 9 words), a voice
of their own for everybody, no pause over 0.3 s except the one silent beat before the twist (put it in `quiet`, so the music stops too).

## 3. The picture: index.html
Load timeline.js, then ps2.js. `window.render(t)` sets up the WHOLE picture for time t and returns the shot number. No timers, no Math.random() (use `h(n)`).
Build all places and people once, then show only what the shot needs. For whoever speaks: `mouth = line.loud[Math.floor((t - line.start) * 30)]`.
Captions: `hud.caption(words)` for the caption whose start <= t < end.

## 4. Render
`./snaps.sh test1` makes one picture of every shot and a sheet. LOOK at it, fix, repeat with a new folder name. Then `./render.sh 3` in the foreground makes short.mp4.
After a change, delete the old frames first (`find frames -name 'frame-*.jpg' -delete`) and run it again.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and go through section 8 of LOOK.md. Also check that every caption
matches the voice and that the twist was planted. Fix, render again, and say what you fixed.

## Rules
- Keep every file inside this folder. Your own characters, places and names: never a real game, brand, console logo or person.
- Funny, not cruel. No weapons, no blood. Don't ask questions: make the calls yourself and say what you chose.
