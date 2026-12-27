---
name: paper-cut-short
description: Make a funny 2D paper cut-out cartoon Short (hand-cut paper characters with a cream scissor border, real paper grain and shadows, a layered paper-theatre set, black captions on torn paper), vertical 1080x1920, 25-40 seconds, from ONE idea, with a story, a narrator, character voices, sound effects and a twist, as a real short.mp4. Use when asked for a paper cut video, a paper cutout cartoon, a 2D paper cartoon story, or a cartoon that looks cut out of paper.
---

# Paper cut Short

You make a finished vertical cartoon Short (short.mp4) in the current folder from ONE idea. Everything looks cut out of
coloured paper. Everything is code: one HTML page draws every frame on a 2D canvas, the Mac `say` command makes the
voices, ffmpeg makes the sounds. No downloads of pictures or sounds, no image generators. Read LOOK.md and follow all of it.

## 0. Start from what's here
Copy `paper.js`, `build.mjs`, `grab.mjs`, `snap.mjs`, `snaps.sh`, `render.sh` and `starter.html` (as index.html) next to
story.md. Run `node snap.mjs look 1 3 5` once and look at the three pictures: that's the bar. Then read paper.js: it has the
people (`P.person`), animals (`P.animal`), faces, rooms, streets, props, layers (`P.stage`), light and captions. Draw anything
that's missing with `P.piece` and `P.smooth` in the same way, so it looks like the same box of paper.

## 1. The story first: story.md
- **The hook is the first line**, spoken at 0.0 s: the trouble, said plainly. No title card, no "once upon a time".
- Everyday trouble everyone knows (school, parents, work, food, a white lie) that gets worse three times.
- Something funny every 2 to 3 seconds: a face, a fail, a look into the camera.
- **A twist at about 75%** that nobody sees coming, but that was planted in an early shot. Paper jokes are the best ones:
  things here ARE paper, so they can be cut, folded, taped, crumpled, torn or wet.
- **The last line leads back to the first**, so it loops.
- 10 to 14 shots, a cut every 2 to 3 seconds, at least a third of them close-ups of a reaction.
Write story.md as: characters (one clear shape, colour and prop each), places, what is planted, and a table of shots with
camera, action, face and line. The main character's big, worried or cheeky face is in shot 1.

## 2. Voices and timing: build.mjs
Edit CAST, LINES and HOT, then `node build.mjs`. Shot lengths come from the real audio. Narrator: Daniel, dry and quick.
Every character gets a voice of their own (Junior, Kathy, Samantha, Ralph, Fred, Grandma, Rishi, Moira; `say -v '?'` lists
them). One red word per caption at most. A sound on every gag.

## 3. The picture: index.html
`<script src="timeline.js">` then paper.js, and `window.render(t)` draws the whole picture for time t and returns the shot
number. `const T = P.stepT(t)`: move people and props with T (12 poses a second). No timers, no Math.random().
Mouths follow the voice: `open = line.loud[Math.floor((t - line.start) * 12)]` with `mouth: 'talk'`, only for whoever speaks.

## 4. Render
Needs Playwright once (`npm i playwright && npx playwright install chromium`). `./snaps.sh test1` makes one picture of every
shot and a sheet. LOOK at the sheet, fix, repeat with a new folder name. Then `./render.sh 3` in the foreground makes short.mp4.
After a change, delete the frames of the changed shots (frame = seconds x 30) and run it again.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and go through the list at the
end of LOOK.md. Fix, render again, and say what you fixed.

## Rules
- Keep every file inside this folder. Your own characters and story: never a known cartoon character, brand or real person.
- Funny, not cruel. Don't ask questions: make the calls yourself and say what you chose.
