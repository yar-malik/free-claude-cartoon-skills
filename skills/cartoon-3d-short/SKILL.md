---
name: cartoon-3d-short
description: Make a funny 3D cartoon Short (soft, toy-like 3D characters with big eyes, like an animated movie), vertical 1080x1920, 20-40 seconds, with a narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. No Blender needed. Use when asked for a 3D cartoon Short, a 3D animated Short or a "Pixar-style" cartoon.
---

# 3D cartoon Short (no Blender)

You make a finished vertical 3D cartoon Short (short.mp4) in the current folder from ONE idea, like
"My dog really ate my homework, and nobody believes me."
Everything is built from code: one HTML page draws every frame in 3D with Three.js, the Mac `say` command makes the
voices, ffmpeg makes the sound effects and puts it all together. No Blender, no downloads of models or images, no image
generators, no real people, brands or film characters.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s, and it is the most surprising thing in the story, said plainly.
  No intro, no title card. A character's face is big on screen while it's said.
- **Fast and relatable.** Short sentences. Something funny every 2 to 3 seconds: a reaction, a sound, a fail, a look to camera.
- **It gets worse three times**, then **the twist at about 70%**: the thing nobody saw coming.
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut about every 2 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (shape, colour, one prop, voice), places, and a table of shots with camera, action and line.

## 2. Voices and timing: build.mjs
- Narrator: one clear voice, fast (`say -v <voice> -r 210` to `-r 235`). Other characters get their own voice
  (`say -v '?'` lists them; Junior, Samantha, Daniel, Fred, Ralph, Kathy work well). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.25 s.
- Write the timing to timeline.js (lines, shots, caption words, sound events) so the page and the audio share one clock.
- Sound effects made with ffmpeg (no downloads): a whoosh on cuts, a pop on reactions, a boing, a thud on falls, a sting
  on the twist. Mix voices + effects (+ an optional quiet ffmpeg-made beat) into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html (Three.js, the soft "animated movie" look)
- Get Three.js once with `npm i three` and load `node_modules/three/build/three.module.js` through an import map
  (no internet at render time). One page, a 1080x1920 WebGL canvas, `preserveDrawingBuffer: true`, and
  `window.render(t)` that sets up the WHOLE picture for time t in seconds and calls `renderer.render`. No animation loop,
  no timers, no Math.random(): the same t must always give the same frame.
- **Characters built from simple shapes that look like toys:** a BIG round head (sphere, about 40% of the height),
  a soft body (capsule), short limbs, rounded everything. MeshStandardMaterial with roughness 0.5-0.8, bright saturated
  colours. One colour + one prop per character, so you tell them apart in one glance.
- **The eyes make it "3D cartoon":** big white eye spheres, dark pupils that look where the character looks, a small
  white highlight in each pupil, eyelids (half spheres) that blink and squint, eyebrows (small capsules) that tilt for
  angry, worried and surprised. A mouth that changes shape with the line (a flattened torus or a dark ellipse).
- **Acting, not sliding:** ease between key poses, anticipation before a move, squash and stretch on jumps and landings,
  a head tilt on every reaction, a little bounce in the walk. Never a stiff pose for more than a second.
- **Light like a film set:** a HemisphereLight for soft fill, one warm key DirectionalLight with soft shadows
  (PCFSoftShadowMap, shadow map 2048), a cool rim light from behind, `renderer.toneMapping = THREE.ACESFilmicToneMapping`,
  sRGB output. A simple bright set: floor, two walls, a few rounded props (bed, desk, sofa, door) in pastel colours.
  Light fog or a gradient background so the far edge never looks empty.
- **Every shot moves the camera:** a slow push in, a pan, a quick zoom on a reaction, a shake on a hit. Close-ups fill
  the frame with the face. On the twist: freeze, white flash, zoom.
- **Captions:** an HTML layer on top of the canvas (or a 2D canvas), big rounded white text with a thick black outline,
  2 to 4 words at a time, in the lower-middle third, never off the edges (keep 90 px from every side). The key word of
  each line in yellow.

**Make it look like a film: read LOOK.md in this folder and follow all of it** (cinematic.js finish, film lighting, textured
materials, rounded edges, a full layered set with particles, a moving film camera). A plain box on a flat floor is never
done. Check one test frame against the bar in LOOK.md section 7 before rendering everything.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs is in this skill's folder (copy it next to index.html). It needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
a slow first second, cut-off captions, faces too small to read, eyes looking the wrong way, characters sinking into the
floor or walking through furniture, dark or flat frames, blank or frozen frames, a caption that doesn't match the voice.
Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- No real brands, logos, game or film characters, or real people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
