# LOOK.md: make it look like a film, not a test scene

People decide in one frame. The viral cartoon Shorts look like a still from an animated movie, so a plain coloured box
on a flat floor never makes it, however good the story is. Do everything below before you call a shot finished.

## 1. The finish (cinematic.js, already in this folder)
Load Three.js as an ES module with an import map that maps `"three"` and `"three/addons/"` (`npm i three`), then:
```js
import { cinematic } from './cinematic.js'
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })
// in window.render(t), last line, instead of renderer.render(scene, camera):
fx.render(t, faceOfWhoeverMattersInThisShot)   // a THREE.Vector3 in world space
```
It adds soft contact shadows, depth of field (sharp face, soft background), glow only on real highlights, a warm grade,
a vignette and film grain. Keep the defaults. If a frame looks washed out or milky, turn the glow down
(`{ bloom: 0.06 }`), never the whole look off.

## 2. Light: one mood per shot
- An environment map for reflections: `scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture`
  (`three/addons/environments/RoomEnvironment.js`).
- A strong warm **key** light with soft shadows (shadow map 2048, `radius` 4-6), a cool **rim** light from behind that
  draws a bright edge around every character, a weak fill. Never flat light from the front.
- Pick a time of day per place: golden hour (orange key, blue shadows), night (blue moonlight + a warm lamp), a glowing
  lava/neon set (coloured point lights near the floor). Dark or tense moments get darker, with one bright light on the face.

## 3. Materials: nothing plain
- MeshStandardMaterial / MeshPhysicalMaterial only. Roughness 0.4-0.8, a little clearcoat on plastic and shiny things.
- **Texture every big surface** with a canvas texture you draw yourself (no downloads): wood planks with grain lines,
  stone with cracks, grass with blades, snow with sparkle dots, fabric with a weave, brick with mortar. Also make a
  matching bump/roughness map from the same canvas so light catches the detail.
- Rounded edges on every box: `RoundedBoxGeometry` from `three/addons/geometries/RoundedBoxGeometry.js`
  (radius about 6% of the smallest side). Blocky characters stay blocky, but with soft edges like real toys.

## 4. The set: full, layered, alive
- **Three layers in every wide shot:** something close to the camera (out of focus), the action in the middle, and a big
  background (mountains, a city skyline, trees, clouds). No empty floors, no empty sky.
- At least 15-30 props per place (crates, lamps, plants, signs without real brands, rocks, fences, bunting).
- Something always moves: particles (snow, embers, dust, leaves, sparkles), swaying trees, drifting clouds, flickering
  lights. Use seeded hashes, never Math.random(), so a frame is the same every time.
- Atmosphere: fog matched to the sky colour, light shafts or haze behind the characters.

## 5. Characters: they act
- Big readable faces: eyes with a highlight, lids that blink, brows that move with the emotion, a mouth that moves with
  the voice. Close-ups on reactions fill at least half the frame.
- Clothes and one prop with real material (a leather jacket, a metal sword, a fluffy scarf). A small bevel or seam line
  makes it look made, not generated.
- Secondary motion: hair, scarves and props lag behind the body a little. Squash on landings.

## 6. The camera: a film camera
- Lens 30-40 (`PerspectiveCamera(35, ...)`), never a flat orthographic look.
- Every shot moves (push in, orbit, crane up, a whip pan on cuts, a shake on hits) and is framed on thirds.
- Low angles for big moments, a close-up for every punchline.

## 7. The bar: check before rendering everything
Render one test frame of your best shot and put it next to the best-looking viral cartoon Short frame you can think of.
Ask honestly: "Would someone scrolling stop for mine?" If it looks like a demo, a game prototype or clip art, it's not
done: add texture, light, layers and particles, and look again. Say what you changed.

## 8. This style: claymation stop-motion
Where this section disagrees with sections 1-7, this section wins (clay is matte, the set is a tabletop, motion is stepped).
1. **Shapes:** characters are a few fat clay lumps pressed together (egg/ball body, head merged or pressed on, sausage
   arms, flat-bottomed blob feet); head 40-50% of the height; nothing thinner than a finger of clay (no limb radius under
   12% of body width); no sharp corners; every join shows a pressed-in seam.
2. **Faces:** glossy black bead eyes (`beadEye`) half-sunk into the clay with one white catch-light; brows are separate
   clay sausages that tilt for feelings; mouths are swapped shapes (closed, O, grin, wobbly frown), never morphed;
   feelings show through brows + mouth swap + whole-body squash.
3. **Surfaces:** matte modelling clay everywhere on characters (`clay()`: roughness ~0.74, clearcoat ≤ 0.06,
   fingerprint bump, gentle mottling), lumpy geometry (`blob`, amp 0.04-0.06, 4-8 dents); the set mixes clay with craft
   materials: cardboard, painted card, felt, lolly sticks, wire, buttons, bottle caps.
4. **Outlines:** none. Edges come from lamp light, contact shadows (AO) and the darker seams where pieces join.
5. **Colour:** warm, chalky, medium saturation, never neon: terracotta #D2643A, mustard #E3AE3C, moss #6E9A4B,
   teal #3F8C88, powder blue #86B6D3, cream #F1E2C4, cocoa #4B2F23.
6. **Light:** indoors on a table, always: two warm tungsten lamps (key #FFB46E high left, narrow cone with soft
   falloff so the set's edges go darker), weak cool fill #9FC3E0 from the right, warm rim from behind, soft shadows.
7. **The world:** a 60 cm tabletop set: lumpy clay ground, a bent painted-card backdrop with brush strokes, cardboard
   buildings with marker windows, clay trees on wire trunks, mushrooms, pebbles, fences; 15-30 props, all a bit crooked.
8. **Camera:** lens 35-45, low at the characters' eye level, very shallow depth of field so the set reads miniature,
   locked-off or slow stepped moves, hard cuts every 2-3 s, a face close-up for every reaction.
9. **Motion:** 12 poses a second (`stepT`), each pose held 2-3 output frames; per-pose boil and jitter; big squash and
   stretch, snappy anticipation, 4-8 pose holds on reactions.
10. **Sound:** dry warm narrator (Daniel, rate 185), high funny character voices, squelches, boinks, wooden taps, felt
    thumps, a slide whistle, a quiet plucky ukulele-ish loop.
11. **Captions:** heavy rounded font, cream fill, thick cocoa outline, soft shadow, current word mustard, 2-4 words,
    centred at ~70% height, word pops in with a 2-pose squash.
12. **Story pattern:** small cosy problems in a tiny clay world that escalate physically (squish, flatten, stretch),
    a deadpan narrator, a twist that plays with the handmade world, 20-35 s, last line loops to the first.

## 9. Lessons
(From building the first test frame, 2026-12-15. One line per fix; never delete, only sharpen.)
- Clay looked like a glossy vinyl toy → clay roughness ≥ 0.7, clearcoat ≤ 0.06 with clearcoatRoughness 0.8, bloom ≤ 0.03; a hot white highlight on a character means it's too shiny.
- Fingerprints looked like stamped perfect rings → prints are small (12-26 px on a 1024 map), faint (alpha ≤ 0.13) and only partial arcs; you should notice them only up close.
- Colour mottling looked airbrushed (a peach) → lightness variation ≤ ±3%, blotch alpha ≤ 0.35.
- Character looked like a perfect smooth egg → every clay body uses lumps amp ≥ 0.04 plus 4-8 thumb dents, and the face is deliberately asymmetric (one eye ~10% bigger and a bit higher, belly patch off-centre).
- Small bright particles (dust) read as stars or snow against the backdrop → no floating specks; "something moves" means a physical prop (a card cloud on a wire, a swaying clay flower, cotton-wool steam).
- Painted sky came out grey → (a) many semi-transparent white brush strokes stack up and wash out the paint: ≤ 260 strokes, light AND dark, alpha ≤ 0.05; (b) the camera only sees the middle of a tall backdrop, so keep the sky colour down to ~60% of the canvas (`paintedCard(..., { mid: 0.62 })`); (c) make the backdrop partly self-lit (`color #606060, emissiveMap = map, emissiveIntensity 0.8`) so warm lamps don't turn blue paint grey.
- High camera left an empty bright floor in the bottom third → camera low, at the characters' eye level (y ≈ 0.6-1x their height), looking nearly level.
- Foreground layer was out of frame → a 1080x1920 frame is narrow: at distance d from the camera, only |x| < ~0.18·d is visible (lens 36). Put foreground lumps inside that, at the bottom corners.
- AO shadow grain changed on every page load (GTAOPass seeds its noise from Math.random), so the shadows would jump every 120 frames → this skill's cinematic.js seeds it; always use the skill's copy, and check determinism by rendering the same frame twice and comparing md5.
- `THREE.PCFSoftShadowMap` is removed in the installed three (0.187) → use `THREE.PCFShadowMap` with `shadow.radius` 4-6.
- The image viewer showed a cached old picture when a test frame was saved under the same name → every test grab goes to a new folder or file name.
(From the first Short, "Gus and the Midnight Letter", 2026-12-15.)
- Rain was big bright streaks smeared over the lens and buried every shot → drops are thin (radius 0.008, length 0.24), opacity ≤ 0.3, `depthWrite: false`, ≤ ~380 per shot, spawned only in a box around the subject, and never within 2.2 units of the camera.
- The caption pop (scale 1.25, then 1.12) made words run into each other ("HIMINTO") → the pop is a squash that never gets wider: scale (0.95, 1.22) for 2 poses. Pages are ≤ 3 words and ≤ 15 letters (so the font never shrinks), and a new page always starts after . ! or ?
- A camera-space foreground bush hid the hero → foreground lumps are small (scale ≤ 0.55), at the frame edge on the side away from the subject, about 2.6 units in front of the camera.
- A splat against a wall seen face-on doesn't read flat → film squash/splat gags from at least 55° off the squash direction, so the thickness change shows.
- A flying CU framed the body and cut off the head → always aim CU cameras at the head's world position (root + ~1.1 × the character's scale), never the root or body.
- Flattened Gus had slit eyes and a giant cap disc → bead eyes are hard beads: counter-scale them against the clay's squash so they stay round (see poseGus in the Gus Short). Flatten to ≥ 0.34 of the height, not less.
- A reused prop showed the twist's text again (the second letter said the same address) → every repeated prop gets its own text or look.
- Lowering a camera made a fall happen above the frame → after reframing, check every entrance: things fall or fly in from just above the visible top (≤ 1 unit above), not from far out of frame.
- A sunk-in-the-ground gag put the face right on the caption line → when the face is near ground level, frame the ground high (look target lower) so the face sits above ~60% of the frame height.
- Portrait frames are narrow: a character placed off the camera's line of sight was out of frame → place the action along the camera→look line, then check with a still.
- A reveal shot driven only by a short line ("Thank you!", 1 s) had no time for the action → give action-reveal shots a lead-in (`pre` in build.mjs) filled with sound effects; that's not a dead pause.
- Tools: `-filter_complex_script` is gone in ffmpeg 9 (use `-/filter_complex file`); `Math.max(...bigArray)` overflows the stack on audio buffers (loop instead); with many `-i` inputs the stream index is inputs.length / 2, not inputs.length.
(From the reviewer's notes on "Gus and the Midnight Letter", 2026-12-15.)
- Characters melted into the lit city behind them → place the lights relative to the CAMERA every shot, not the world: key high on camera-left (`F - right*4.5 + up*7 - fwd*4`, intensity ~8, cone 0.36), a cool rim (~16) AND a warm kicker (~9) from BEHIND the subject (`F + fwd*5..6 + up*2.5..4 ± right*3`), fill ≤ 0.35, hemisphere ≤ 0.12, environment ≤ 0.12, self-lit backdrop ≤ 0.6, grade contrast ~1.14. A world-fixed rim stops being a rim the moment the camera turns.
- The set looked flat and in focus all the way back → depth of field `aperture: 0.0065, maxBlur: 0.026` (about twice the old setting), plus a haze: `scene.fog = new THREE.Fog(haze, d + 0.8, d + 20)` with d = camera→subject distance, set per shot (d + 40 for a very wide reveal), so the face stays clean and the city sits back in the air.
- Every shot was a front-facing medium at eye level → plan the camera angle per shot in story.md and use at least: one LOW angle (camera near the ground or a parapet, looking up: hero moments, shouting, flying), one OVER-THE-SHOULDER (subject's back + head soft in the corner, what he looks at sharp; focus on the object until he turns back to us), one TOP-DOWN or steep high angle (falls, puddles, being squashed). At most two plain front mediums in a row.
- Faces were too polite → every reaction pushes past the "normal" pose: eyes pop 1.3-1.4x on shock (`eyes`), squint (`squint`) when proud, brows at ±0.5-0.65 with browUp 0.05-0.08, beak/mouth hinge up to 0.8 rad, head tilt 0.1+; a shouted line keeps the mouth at least half open.
- A low or OTS camera too close cut off the head or hid the action behind it → for low angles keep the camera ≥ 4.5 units from a 1.5-unit character; for OTS ≥ 5 units, on the shoulder SIDE THAT HOLDS THE PROP, and aim below the subject so it sits above the caption line. Check every new angle with a still.
- The letter close-up cut "THE ANIMATOR" at the frame edge → a prop that must be read fills ≤ 75% of the frame width (distance ≥ prop width / (0.183 × 2 × 0.75) at lens 36), and every line of text on it is drawn with a measured fit (`fitText`: shrink until `measureText` fits its box), with ≥ 40 px margin and clear of the stamp/logo.
- The tower top was empty for half a second before Gus flew in → no shot opens on an empty set: the subject is in frame on the FIRST pose of every shot. An entrance starts already overlapping the frame edge (≤ 1 unit outside it, measured with the new camera), never from off-frame.
- The street shot before the puddle showed no Gus (his fall started above the frame) → same rule; and when a fall is the action, film it top-down so he falls AWAY from the camera and is in frame the whole way; start his fall so he is not bigger than ~60% of the frame.
