# LOOK.md: make it look like a film, not a test scene

People decide in one frame. The vegetable stories that get millions of views look like a still from an animated movie:
juicy, shiny vegetables with real skin, in a sunny field or a warm kitchen full of things. A smooth coloured ball on a flat
floor never makes it, however good the story is. Do everything below before you call a shot finished.

## 1. The finish (cinematic.js, already in this folder)
Load Three.js as an ES module with an import map that maps `"three"` and `"three/addons/"` (`npm i three@0.170.0`: newer versions dropped GTAOPass), then:
```js
import { cinematic } from './cinematic.js'
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })
// in window.render(t), last line, instead of renderer.render(scene, camera):
fx.render(t, faceOfWhoeverMattersInThisShot)   // a THREE.Vector3 in world space
```
It adds soft contact shadows, depth of field (sharp face, soft background), glow only on real highlights, a warm grade,
a vignette and film grain. Keep the defaults, and set the lens per shot with
`fx.setAperture()` (section 9). If a frame looks washed out or milky, turn the glow down
(`{ bloom: 0.06 }`), never the whole look off.

## 2. Light: one mood per shot
- An environment map for reflections: `scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture`
  (`three/addons/environments/RoomEnvironment.js`).
- A strong warm **key** light with soft shadows (shadow map 2048, `radius` 4-6), a coloured **rim** light from behind
  that draws a bright edge around every vegetable, a weak fill. Never flat light from the front.
- Pick a time of day per place: sunny morning field (warm sun, blue sky, long soft shadows), golden-hour garden, a warm
  kitchen at night (one lamp over the table, steam glowing in it). Scary moments (the pot, the knife) get darker, with one
  bright light on the face.

## 3. Vegetable skins: they must look edible
Draw every skin as a canvas texture yourself (no downloads), plus a matching bump map and roughness map from the same
canvas, so the light catches the detail:
- **Potato:** sandy brown with darker speckles, a few small dark "eyes" (dimples) and soil smudges; rough (0.8), bumpy.
- **Radish / turnip:** white at the bottom running into pink or purple at the top, fine root hairs (thin lines), a long
  thin root tail; slightly shiny (0.35) with a little clearcoat, like it was just washed.
- **Carrot:** orange with darker horizontal rings and tiny root hairs, a feathery green top.
- **Tomato, pepper, eggplant:** very glossy (roughness 0.15-0.25, clearcoat 1), a soft highlight from the environment map,
  a green star of leaves or a stem on top.
- **Onion:** papery gold outer skin with thin vertical lines, a dry tuft on top.
- Leaves and stems: two greens, a lighter vein down the middle, bent (never flat cards), and they sway a little.
- Add a few water drops (small clear spheres, MeshPhysicalMaterial with transmission) on the shiny ones in close-ups.

## 4. The set: full, layered, alive
- **Three layers in every wide shot:** something close to the camera (out of focus leaves, a basket edge, a spoon), the
  action in the middle, and a big background (rows of crops, a barn, hills and clouds, or kitchen shelves with jars and
  pans). No empty floors, no empty sky.
- At least 20-30 props per place. Farm: soil rows with texture, crops, a fence, a wheelbarrow, a scarecrow, a watering
  can, flowers. Kitchen: a wooden chopping board with grain, a big pot with steam, jars, a hanging pan, a window with sky,
  a checked cloth. Give the vegetables their scale: a kitchen is HUGE to a potato.
- Something always moves: dust in the sun, steam, falling leaves, butterflies, bubbles in the pot. Use seeded hashes,
  never Math.random(), so a frame is the same every time.
- Atmosphere: fog matched to the sky colour, light shafts through the window or between the crops.

## 5. Characters: they act
- Big readable faces: eyes with a highlight, lids that blink, brows that move with the emotion, a mouth that moves with
  the voice. Close-ups on reactions fill at least half the frame.
- One piece of clothing or one prop each (a tiny hat, a scarf, sunglasses, a sign) so you tell them apart in one glance.
- Secondary motion: leaves on top lag behind the body and bounce. Squash on landings.

## 6. The camera: a film camera
- Lens 30-40 (`PerspectiveCamera(35, ...)`), at the vegetables' eye height (low, near the ground or the table), so
  the world looks big around them.
- Every shot moves (push in, orbit, crane up, a whip pan on cuts, a shake on hits) and is framed on thirds.
- A close-up for every punchline.

## 7. What separates a film frame from a toy demo (check every shot against this list)
- **Contrast:** the hero is the brightest, most saturated thing in the frame and the background behind the face is at
  least two steps darker or a clearly different colour. A pale potato on a pale floor reads as washed out.
- **Two-colour light:** warm key from one side, a strong coloured rim from behind on the other side. You should see a thin
  bright edge along every vegetable in every shot.
- **Modelled faces:** eyelids, brows and the mouth are 3D shapes that push out of (or into) the skin and catch light. The
  pupils look at what matters.
- **Poses, not standing:** lean, crouch, point, hide, throw the arms up. The silhouette alone should tell you what is
  happening. Arms hanging straight down = not done.
- **Three-quarter angles:** turn the body 25-45 degrees from the camera. Straight-on only for a joke to the lens.
- **Action in the air:** flying soil, water drops, leaves or steam near the lens in every action shot.
- **Use the height:** fill the vertical frame. No third of the picture is empty ground, empty sky or a plain wall.

## 8. The bar: check before rendering everything
Render one test frame of your best shot and put it next to the best-looking viral cartoon Short frame you can think of.
Ask honestly: "Would someone scrolling stop for mine? Does the potato look like a real potato?" If it looks like a demo, a
game prototype or clip art, it's not done: add skin texture, light, layers and particles, and look again. Say what you
changed.

## 9. Rules from past reviews (do these from the first test frame)
Each one is something a reviewer or the owner had to ask for on a finished Short. Don't make them ask twice.
Working code for all of it is in example-scene.js in this folder ("Spud the Rock"): `makeStudio`, `heroLook`, `rigLights`,
`makeHand`, `soupH`, `floatPiece`, `particles`. Reuse the technique, not the story, the characters or the kitchen.

**Light: every vegetable stands out from the background**
- One hard warm key from high on ONE side (about 9 units sideways, 8 up, only 4 toward the camera), fill below 0.3, hemisphere
  about 0.3. Test: switch the key off. If the frame hardly changes, the light is flat.
- Usual cause of flat, milky skin: the environment map works as a giant fill. Give the actors their own `material.envMap`, a
  dark studio (near-black room, 3-5 small bright softboxes, `PMREMGenerator.fromScene`). Keep `RoomEnvironment` weak (0.27)
  for the set only.
- Rim twice: a cool directional light from behind on the side opposite the key, plus an edge light in the actors' shaders
  (`onBeforeCompile`: `pow(1 - dot(N, V), 2.4)` times a mask toward the rim side, a thinner warm one on the key side).
  Actors and the hand only; give props cloned materials without it, or leaves on the floor turn white.
- Flatten the camera direction (y = 0) before placing the rim, or it ends up under the floor in shots that look down.
- If the rim hits a character's whole visible side, that character looks bleached: swap the key and rim sides for that shot.
- Background at least two steps darker: dark walls, and fog per shot from `distance to the face + 3` to `+ 17`.

**Lens: real depth of field**
- Use the lens blur in cinematic.js (`fx.setAperture`): 0.09 for close-ups, 0.12-0.15 for wides. The wall behind a face must
  be soft and the whole face sharp. Hide sprites (steam, dust, glints) in the depth and shadow passes.
- Hang a string of small very bright bulbs (colour above 3, no fog) in the back: they become round glowing discs.
- Something blurred near the lens in most shots (a leaf, a spoon), away from the captions.

**Set: never a plain wall behind a face**
- Aim the camera at each close-up and look at what is behind the head. That strip (table height to just above the head) needs
  its own clutter: a low shelf with 15-20 mixed jars, tins, bottles, books and bowls; hooks with mugs, a whisk, herbs and
  garlic; canisters, leaning boards, oil bottles, bread and a crate of vegetables on the counter.
- Cooking mess around the actors: peppercorns, coarse salt, carrot slices, parsley, onion rings. Keep it out of the path of
  hands and feet.

**Skins: shine plus fine bump**
- Draw skin maps at 2048 px, with 12,000-26,000 tiny pits and pimples in the bump map only.
- A clearcoat on every vegetable (potato 0.45 and rough, carrot 0.7, radish and tomato 1.0 and sharp) with a tiling pore
  `clearcoatNormalMap` (scale 0.1-0.5), so highlights break up into skin.

**Hands: a real cartoon hand, never a pile of capsules**
- One closed skin: blend palm, thumb pad, heel, knuckles and fingers as a distance field, mesh it once (surface nets, step
  0.03), bend it with a SkinnedMesh, three bones per finger. Copy `makeHand()` from example-scene.js.
- It needs a hollow palm with crease lines, four knuckles, thicker finger joints with wrinkles, pink knuckles and
  fingertips, five fingernails (cuticle, glossy nail, a THIN white edge; a thick one reads as claws), and a white chef sleeve
  with a folded cuff, stitching, piping, two buttons and folds.
- Turn it so fingers, nails and cuff are in the picture, not just the edge of the palm. A tool lies across the palm and is
  gripped by the fingers. In a vertical frame bring tools in from above, not from the side.
- Skin colour mid-tone (about 0xc9825c): a pale hand burns out under the key.

**Soup and other liquids: never a flat plane**
- A fine disc (about 96 x 160) whose height moves every frame: small crossing waves, rings from popping bubbles, rings around
  whoever floats in it, a big ring on a splash. Recompute the normals so highlights slide over the ripples.
- Shiny (roughness 0.22, clearcoat 1) and DARK in colour, with a drawn texture: swirls, golden fat eyes, herb flecks, foam at
  the edge. Reflect only soft warm boxes, or rectangles show up on the surface.
- 60-80 floating pieces (carrot slices, celery, peas, corn, onion rings, pepper, parsley), spaced so they never overlap each
  other, the bubbles or the actor, that bob and tilt with the waves.
- Steam that rises off the surface: 60-80 sprites, half of them drawn as curling wisps, fading in and out. Fade the ones
  between the lens and the face to almost nothing. If the frame goes milky, there is too much steam.

**Check**
- Look at the start, middle and end of every shot, not only the middle. A caption must never cover the mouth or eyes.
- Hats sit ON the head: no skin poking through.
- Never scale a mesh to exactly 0 on one axis (a smile passing through zero, a tucked arm): it makes a NaN pixel, and the glow
  turns that into a black box for a few frames. Keep at least 0.04. After the render run `./blackcheck.sh short.mp4` (in this
  folder) and look at every frame it lists: only real cuts to a dark shot may be there.
