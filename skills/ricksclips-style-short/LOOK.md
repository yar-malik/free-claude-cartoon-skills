# LOOK.md: simple characters, a world that looks like a film

The style works because of contrast: flat, clean, white-headed characters inside a warm, detailed, lit 3D place. If the
place is a plain box with a flat floor, it looks like a test. Do everything below before you call a shot finished.

## 1. The finish (cinematic.js, already in this folder)
Load Three.js as an ES module with an import map that maps `"three"` and `"three/addons/"` (`npm i three`), then:
```js
import { cinematic } from './cinematic.js'
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })
// in window.render(t), last line, instead of renderer.render(scene, camera):
fx.render(t, faceOfWhoeverMattersInThisShot)   // a THREE.Vector3 in world space
```
It adds soft contact shadows, depth of field (sharp face, soft background), glow on real highlights, a warm grade, a
vignette and film grain. Keep the defaults.
**The characters must stay pure white and black:** their planes use MeshBasicMaterial with `toneMapped: false`, so the
grade doesn't turn the heads grey or yellow. If a head still looks grey, lift the grade's vignette near the centre or put
a brighter wall behind it; never make the faces darker than the world.

## 2. Light: warm and directional
- An environment map: `scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture`
  (`three/addons/environments/RoomEnvironment.js`).
- A strong warm key (a window, a sunset, torches, lamps) with soft shadows (shadow map 2048, `radius` 4-6), a weak cool
  fill, and visible light sources in the set (candles, lanterns, windows that glow). Never flat light from the front.
- Golden late-afternoon or warm lamp light suits this style best. Tense moments: darker room, one light on the character.

## 3. Materials: nothing plain in the world
- MeshStandardMaterial / MeshPhysicalMaterial for the set. Roughness 0.4-0.8.
- **Texture every big surface** with a canvas texture you draw yourself (no downloads): wood planks with grain, stone
  blocks with cracks, red carpet with a pattern and gold edge, brick with mortar, gravel with stones, painted plaster with
  stains, velvet curtains with folds. Make a matching bump map from the same canvas.
- Rounded edges on furniture and boxes: `RoundedBoxGeometry` from `three/addons/geometries/RoundedBoxGeometry.js`.
- Gold, brass and polished wood get a little metalness/clearcoat so they shine.

## 4. The set: full, layered, alive
- **Three layers in every wide shot:** something close to the camera (out of focus: a pillar, a crate, a curtain), the
  characters in the middle, a detailed background (a throne and banners, a train and a station clock, masts and sky).
- 20-40 props per place: chairs, tables, barrels, crates, lamps, banners, paintings, plants, rugs, signs with made-up words.
- Something always moves: dust in the light, candle flames, a flag, steam, birds, drifting clouds. Seeded hashes, never
  Math.random().
- Atmosphere: fog matched to the background colour, warm haze behind the characters.

## 5. The characters: clean, bold, acting
- Pure white head, thick black outline, a subtle grey shade on one side. Never a skin colour, never a gradient face.
- Outline width the same on every character. Lines are smooth (draw with `lineCap = 'round'`, `lineJoin = 'round'`).
- The character's feet touch the floor exactly (match the plane's bottom to the floor height). A soft shadow under them.
- Clothes carry the colour: saturated, with a pattern or trim, so each character is readable from its silhouette.
- Poses tell the story: hands on hips, a finger raised, arms thrown up, a slump. Arms hanging straight = not done.
- Close-ups: the head fills at least a third of the frame width. Deadpan stares get a slow push in.
- Size the canvas big enough (512x1024 or more) so lines stay crisp in a close-up.

## 6. The camera
- Lens 30-40 (`PerspectiveCamera(35, ...)`).
- Every shot moves (push in, pan, crane) and is framed on thirds. Low angle for the boss, eye level for the hero.
- The camera never goes so far to the side that a character plane looks thin: keep it within ~35 degrees of the
  plane's front, or turn the plane to the camera every frame.

## 7. Check every shot against this list
- Would this frame look good as a still in a thumbnail? Big white face, a clear expression, a rich warm place behind.
- The heads are the brightest things in the frame, and the background behind them is darker or a clearly different colour.
- No third of the picture is an empty wall, floor or sky.
- Text on signs is made up, readable and spelled right.

## 8. The bar: check before rendering everything
Render one test frame of your best shot and ask honestly: "Would someone scrolling stop for this?" If it looks like a
demo, clip art or a game prototype, it's not done: add texture, light, props and layers, and look again. Say what you changed.
