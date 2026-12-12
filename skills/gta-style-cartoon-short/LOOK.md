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

## 7. What separates a film frame from a toy demo (check every shot against this list)
- **Contrast:** the hero is the brightest, most saturated thing in the frame and the background behind the head is at
  least two steps darker or a clearly different colour. A pale face on a pale sky reads as washed out: move the camera,
  darken the sky or put a building behind.
- **Two-colour light:** warm key from one side, strong coloured rim (cyan, pink or orange) from behind on the other side.
  You should see a thin bright edge down the hair and the shoulder in every shot.
- **Real hair, not a cap:** 12-30 chunky overlapping tufts or strands in a slightly varied colour, never one smooth dome.
- **Modelled faces:** eyelids, brows, nose, lips and teeth are 3D shapes that push out of the head and catch light.
  Eyes about a fifth of the face width each; the pupils look at what matters. No floating glasses: hide them if they clip.
- **Clothes with parts:** collar, sleeves with cuffs, a waistband, a belt or pockets, shoes with soles. Trousers never in
  the skin colour.
- **Poses, not standing:** lean, crouch, point, grip, throw the arms up. Shoulders and hips tilt against each other. The
  silhouette alone should tell you what is happening. Arms hanging straight down = not done.
- **Three-quarter angles:** turn the body 25-45 degrees from the camera. Straight-on only for a joke to the lens.
- **Action in the air:** flying dust, coins, papers, sparks or sprinkles near the lens in every action shot.
- **Use the height:** fill the vertical frame. No third of the picture is empty road, empty sky or a plain wall.

## 8. The bar: check before rendering everything
Render one test frame of your best shot and put it next to the best-looking viral cartoon Short frame you can think of.
Ask honestly: "Would someone scrolling stop for mine?" If it looks like a demo, a game prototype or clip art, it's not
done: add texture, light, layers and particles, and look again. Say what you changed.
