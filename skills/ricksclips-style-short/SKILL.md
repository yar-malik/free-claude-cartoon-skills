---
name: ricksclips-style-short
description: Make a funny RicksClips-style cartoon Short (flat 2D characters with round white heads, bold black outlines and thin stick arms and legs, acting inside a rich, lit 3D set like a castle hall, an old train station or a ship deck), vertical 1080x1920, 20-40 seconds, with a narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. No Blender, no downloads. Use when asked for a RicksClips-style, "2D characters in a 3D world" or round-head cartoon Short.
---

# RicksClips-style cartoon Short (2D characters in a 3D world, no Blender)

You make a finished vertical cartoon Short (short.mp4) in the current folder from ONE idea, like
"The king hadn't laughed in ten years. Tonight, one jester gets one try."
The look that goes viral: **flat, hand-drawn-looking characters** (a big round white head, a simple face, bold black
outlines, thin black stick arms and legs, clothes and hats with real colour and texture) **standing inside a detailed,
lit 3D place**, filmed with a moving camera. The contrast between the simple characters and the rich world is the style.
Everything is built from code: one HTML page draws every frame (Three.js for the world, a 2D canvas for each character),
the Mac `say` command makes the voices, ffmpeg makes the sound effects and puts it together. No Blender, no downloads of
models or images, no image generators.

**Our own characters and stories, always.** Never copy a real channel's characters, episodes, names or logos, and no
real brands or living people. "RicksClips-style" is the look, not the content.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s: the most surprising thing in the story, said plainly. No intro, no
  title card. The main character's face is big on screen while it's said.
- **Small, old-timey worlds work best:** a king's throne room, an old steam-train station, a ship's deck, a saloon, a
  bakery in 1900, a lighthouse. One clear goal, one problem, people with funny jobs (a jester, a conductor, a cook).
- **Deadpan comedy.** Short sentences. Characters say very little and look at each other. Something funny every 2 to 3
  seconds: a blank stare, a sweat drop, a slow turn to the camera, a sound effect.
- **It gets worse three times**, then **the twist at about 70%**: the thing nobody saw coming.
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut every 2 to 3 seconds. Half of them close-ups on one face reacting.
- Every spoken word is also a big caption.

Write story.md as: characters (outfit, hat, colour, one prop, voice), the place (and what fills it), and a table of
shots with camera, action, face expression and line.

## 2. Voices and timing: build.mjs
- Narrator: one calm, clear voice (`say -v <voice> -r 190` to `-r 215`). Each character gets its own voice
  (`say -v '?'` lists them; Daniel, Fred, Ralph, Samantha, Kathy, Junior work well). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.3 s, except one
  deliberate silent beat before the punchline.
- Write the timing to timeline.js (lines, shots, caption words, expressions, sound events) so the page and the audio
  share one clock.
- Sound effects made with ffmpeg (no downloads): a whoosh on cuts, a "boing" or pop on a reaction, a sting on the twist,
  a crowd gasp (filtered noise), footsteps, the place's own sound (a train whistle, waves, a crackling fire). Mix voices
  + effects + a very quiet ffmpeg-made bed into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html
- Get Three.js once with `npm i three` and load it through an import map that maps `"three"` and `"three/addons/"`
  (no internet at render time). One page, a 1080x1920 WebGL canvas, `preserveDrawingBuffer: true`, and
  `window.render(t)` that sets up the WHOLE picture for time t in seconds and draws it. No animation loop, no timers,
  no Math.random(): the same t must always give the same frame.

**The characters (2D, drawn every frame):** each character is its own 2D canvas (about 512x1024), drawn fresh in
`render(t)` with the canvas 2D API and shown on a plane (CanvasTexture, `needsUpdate = true`, MeshBasicMaterial,
transparent, `toneMapped: false`) standing in the 3D set. Turn each plane to face the camera. Under it, a soft dark
ellipse on the floor as its shadow.
- **Head:** a big circle (about a third of the character's height), pure white `#FFFFFF` fill, a thick black outline
  (8-10 px at 512 wide), a soft light-grey shade on one side so it reads as round.
- **Face (simple, very readable):** two black dot or short-line eyes, eyebrows that act (flat = bored, slanted = angry,
  raised = surprised), a small mouth (a line, a smirk, an open oval when talking, a grin with teeth). Half-closed eyelids
  for deadpan. A blue sweat drop or pink blush when needed. The mouth opens and closes while the character talks.
- **Body:** the clothes are the body: a coloured tunic, vest, coat or dress shape with a black outline, buttons, a
  collar, a pattern (stripes, checks, gold trim) and a little cloth texture. Arms and legs are thin black lines with
  rounded ends (5-7 px), with small round white hands and black shoes. Arms pose: on hips, pointing, holding a prop,
  thrown up. Legs walk with a simple swing.
- **Hats and props sell the job:** a crown, a jester hat with bells, a conductor cap, a chef hat, a top hat, a bowler.
- Small life: blinks every few seconds, a little body bob, the head tilts on a reaction, the eyes look at who talks.

**The world (3D, rich):** read LOOK.md and follow it. Real places with depth: walls, floors, furniture and props built in
Three.js with textured materials, warm film light, three layers in every wide shot. The characters are flat; the world is not.

**Every shot moves the camera:** a slow push in, a pan across the room, a low angle on the boss, a fast push on the
punchline. Close-ups put one head across half the frame.

**Captions:** an HTML layer on top, big rounded white text with a thick black outline, 2 to 4 words at a time, in the
lower-middle third (never over a face, never off the edges). The key word of each line in yellow.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs and cinematic.js are in this skill's folder (copy them next to index.html). grab.mjs needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
a slow first second, cut-off captions, a caption over a face, faces too small to read, characters floating above the
floor or cut by a wall, a character plane seen from the side (thin sliver), dark or flat frames, blank or frozen
frames, a caption that doesn't match the voice. Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- Our own characters and story; no real channel's characters, no real brands or living people on screen.
- Funny, not cruel: nobody really hurt.
- Don't ask questions: make the calls yourself and say what you chose.
