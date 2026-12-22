---
name: vegetable-story-short
description: Make a funny 3D vegetable cartoon story Short (talking potatoes, radishes, tomatoes, carrots with big faces, in a lit farm, garden or kitchen set), vertical 1080x1920, 25-40 seconds, with a narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. No Blender, no image generators. Use when asked for a vegetable story, a fruit or veggie cartoon, a "potato and radish" style Short or a talking-food cartoon.
---

# 3D vegetable story Short (no Blender)

You make a finished vertical 3D cartoon Short (short.mp4) in the current folder from ONE idea, like
"A lazy potato pretends to be a rock so the cook won't put him in the soup."
The characters are vegetables (and fruit) with faces: they look like real vegetables first (real skin, real shape, real
leaves) and like cartoon characters second (big eyes, brows, a mouth, little arms and legs).
Everything is built from code: one HTML page draws every frame in 3D with Three.js, the Mac `say` command makes the voices,
ffmpeg makes the sound effects and puts it all together. No Blender, no downloaded models or images, no image generators,
no real people, brands or film characters.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s, and it is the most surprising thing in the story, said plainly.
  No intro, no title card. A vegetable's face is big on screen while it's said.
- **Vegetable logic is the joke.** The best stories use what the vegetable really is: potatoes have eyes, onions make
  people cry, tomatoes go red, a radish is hot inside, peas live in a pod with their family, everyone fears the pot,
  the peeler and the blender. Build the problem and the twist from that.
- **Fast and relatable.** Short sentences. Something funny every 2 to 3 seconds: a reaction, a sound, a fail, a look to camera.
- **It gets worse three times**, then **the twist at about 70%**: the thing nobody saw coming.
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut about every 2 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (which vegetable, size, one prop or piece of clothing, voice), places, and a table of shots
with camera, action and line.

## 2. Voices and timing: build.mjs
- Narrator: one clear voice, fast (`say -v <voice> -r 210` to `-r 235`). Every vegetable gets its own voice
  (`say -v '?'` lists them; Junior, Samantha, Daniel, Fred, Ralph, Kathy work well; small vegetables get a higher,
  faster voice). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.25 s.
- Write the timing to timeline.js (lines, shots, caption words, sound events) so the page and the audio share one clock.
- Sound effects made with ffmpeg (no downloads): a whoosh on cuts, a pop on reactions, a boing, a thud on falls, a
  bubbling pot, a knife chop, a sting on the twist. Mix voices + effects (+ an optional quiet ffmpeg-made beat) into
  audio/mix.wav, voices clearly on top. Make the voices loud: the final mix should peak near -1 dB.

## 3. The picture: index.html (Three.js)
- Get Three.js once with `npm i three@0.170.0` (newer versions, like 0.188, dropped GTAOPass, which cinematic.js needs) and load it through an import map (`"three"` and `"three/addons/"` →
  node_modules/three/...; no internet at render time). One page, a 1080x1920 WebGL canvas,
  `preserveDrawingBuffer: true`, and `window.render(t)` that sets up the WHOLE picture for time t in seconds. No animation
  loop, no timers, no Math.random(): the same t must always give the same frame.
- **Vegetable bodies** are real shapes, not spheres with a colour: a LatheGeometry or a sphere you push out of round with
  a seeded noise (a lumpy potato, a radish that is round at the top and runs into a thin root tail, a carrot cone with
  rings, a tomato a little flat with a green star of leaves on top). Leaves are separate bent planes or tubes that sway.
- **Faces:** big eye whites with dark pupils that look where the character looks and a white highlight, lids that
  blink, brows that tilt for angry, scared and smug, a mouth that opens with the voice. The face sits ON the skin, a
  little pushed in, and catches the same light.
- **Little arms and legs** (thin capsules with round hands and feet) so they can point, run, hide and grab things.
- **Acting, not sliding:** ease between key poses, anticipation, squash and stretch on jumps and landings (vegetables
  squash a lot), a head tilt on every reaction. Never a stiff pose for more than a second.
- **Captions:** an HTML layer on top of the canvas, big rounded white text with a thick black outline, 2 to 4 words at a
  time, in the lower-middle third, never off the edges (keep 90 px from every side). The key word of each line in yellow.

**Make it look like a film: read LOOK.md in this folder and follow all of it** (cinematic.js finish, film light,
vegetable skins, a full layered set, particles, a moving film camera), including section 9, the rules from past reviews. Check one test frame against the bar in LOOK.md
before rendering everything.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs is in this skill's folder (copy it next to index.html). It restarts the browser every 120 frames and skips frames
that already exist, so a crash never loses the render: just run it again. Faster: copy render.sh, snaps.sh and
snap.mjs too. `./render.sh` runs three workers at once in the foreground, checks the frame count and makes short.mp4;
`./snaps.sh test` makes one test frame per time you give it, plus a contact sheet. After changing the scene, delete the old
frames first, or they are kept. It needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.
**Run every render in the foreground and wait for it to finish.** A render left running in the background dies when the
session ends.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
a slow first second, cut-off captions, faces too small to read, eyes looking the wrong way, vegetables sinking into the
ground or floating above it, dark or flat frames, blank or frozen frames, a caption that doesn't match the voice.
Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- No real brands, logos, game or film characters, or real people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
