---
name: gta-style-cartoon-short
description: Make a funny GTA-style 3D cartoon Short (an open-world crime comedy in a sunny beach city, with toy-like 3D characters, a wanted-stars HUD, a car chase and a mission card), vertical 1080x1920, 20-40 seconds, with a narrator, character voices, sound effects, big captions and a twist, as a real short.mp4. No Blender, no game footage. Use when asked for a GTA-style, GTA 6-style or open-world cartoon Short.
---

# GTA-style cartoon Short (no Blender, no game footage)

You make a finished vertical 3D cartoon Short (short.mp4) in the current folder from ONE idea, like
"A broke guy steals a car to get rich, but it's an ice cream truck."
It looks like an open-world crime game turned into an animated movie: a sunny beach city, neon at night, palm trees,
fast cars, a wanted level that keeps climbing. Everything is built from code: one HTML page draws every frame in 3D with
Three.js, the Mac `say` command makes the voices, ffmpeg makes the sound effects and puts it all together. No Blender,
no downloads of models or images, no image generators, no game footage.

**Our own world, always.** Never a real game's name, logo, font, map, city or character on screen, and no real brands
or people. Make up the city's name, the characters and the shop signs. "GTA-style" is the genre, not the content.

## 1. The story first: story.md
Write the plan before any code.
- **The hook is the first line**, spoken at 0.0 s: the most surprising thing in the story, said plainly. No intro, no
  title card. The main character's face is big on screen while it's said.
- **The open-world crime comedy beats** (use most of them): a small "mission" with a silly goal, a phone call from a
  boss, a car taken from someone, the wanted stars going up one by one, a chase, a crash or a jump, a cop who is more
  confused than angry. Keep it funny and harmless: no blood, no guns pointed at people, nobody really hurt.
- **Fast and relatable.** Short sentences. Something funny every 2 to 3 seconds: a reaction, a sound, a fail, a look to camera.
- **It gets worse three times** (one more star each time), then **the twist at about 70%**: the thing nobody saw coming.
- **The last line goes back to the first line**, so the Short loops.
- 8 to 14 shots, a hard cut about every 2 to 3 seconds. Half of them close-ups on a face reacting.
- Every spoken word is also a big caption.

Write story.md as: the made-up city name, characters (shape, colour, outfit, one prop, voice), places, and a table of
shots with camera, action, HUD (stars, money) and line.

## 2. Voices and timing: build.mjs
- Narrator: one clear voice, fast (`say -v <voice> -r 210` to `-r 235`). Other characters get their own voice
  (`say -v '?'` lists them; Junior, Samantha, Daniel, Fred, Ralph, Kathy work well). Keep their lines short.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.25 s.
- Write the timing to timeline.js (lines, shots, caption words, HUD changes, sound events) so the page and the audio
  share one clock.
- Sound effects made with ffmpeg (no downloads): an engine rev, tyre screech, a siren (two tones swapping), a "star up"
  ding for every new wanted star, a crash thud, a whoosh on cuts, a sting on the twist, a cash "cha-ching". Mix voices +
  effects + a quiet ffmpeg-made beat into audio/mix.wav, voices clearly on top.

## 3. The picture: index.html (Three.js)
- Get Three.js once with `npm i three` and load it through an import map that maps `"three"` and `"three/addons/"`
  (no internet at render time). One page, a 1080x1920 WebGL canvas, `preserveDrawingBuffer: true`, and
  `window.render(t)` that sets up the WHOLE picture for time t in seconds and draws it. No animation loop, no timers,
  no Math.random(): the same t must always give the same frame.
- **Characters that look like toys:** a BIG round head (about 40% of the height), a soft body, short limbs, rounded
  everything. Big eyes with a highlight, lids that blink, brows that act, a mouth that moves with the line. Outfits that
  say "crime comedy": a loud flowered shirt, a tank top and a gold chain, sunglasses pushed up, a cop hat and badge
  shape (no real police logo). One colour + one prop per character.
- **The city (our own):** a beach road with palm trees, pastel low buildings with neon shop signs you invent (no real
  brands), a pier, the ocean, street lamps, parked cars. Golden hour (pink and orange sky) or night (purple sky, neon,
  wet road with reflections). Fill it: 20+ props per place, three layers in every wide shot.
- **Cars:** rounded toy cars from RoundedBoxGeometry (body, cabin, 4 wheels that spin, headlights that glow), a cop car
  with red and blue lights that flash on the beat. Speed lines, dust and sparks when they skid.
- **The HUD (our own design):** small and clean at the TOP of the frame (keep 90 px from every edge): a row of 5 stars
  that fill in when the wanted level goes up (pop + flash), and a money counter that ticks. A big mission card once
  ("MISSION: ...", "MISSION FAILED", "MISSION COMPLETE") in a bold outlined font, centred, for about a second.
- **Every shot moves the camera:** a chase cam behind the car, a low angle on the hero, a whip pan on cuts, a shake on
  crashes, a slow push in on reactions. On the twist: freeze, white flash, zoom.
- **Captions:** an HTML layer on top of the canvas, big rounded white text with a thick black outline, 2 to 4 words at a
  time, in the lower-middle third, never off the edges. The key word of each line in yellow. Captions never cover the HUD.

**Make it look like a film: read LOOK.md in this folder and follow all of it** (cinematic.js finish, film lighting,
textured materials, rounded edges, a full layered set with particles, a moving film camera). A plain box on a flat floor
is never done. Check one test frame against the bar in LOOK.md section 7 before rendering everything.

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
a slow first second, cut-off captions, a HUD that overlaps a caption, faces too small to read, eyes looking the wrong
way, cars or characters sinking into the road or driving through buildings, dark or flat frames, blank or frozen frames,
a caption that doesn't match the voice, anything that looks like a real game's logo or name. Then render again.
Say what you fixed.

## Rules
- Keep every file inside this folder.
- No real game names, logos, fonts, maps or characters; no real brands or people on screen.
- Funny, not violent: no blood, nobody really hurt.
- Don't ask questions: make the calls yourself and say what you chose.
