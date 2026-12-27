# LOOK.md: make it look like a spooky animated film, not a dark test scene

People decide in one frame, on a phone, often in daylight. A horror Short that is only dark looks like nothing. The ones
that stop people look like a still from an animated movie: a big scared face in warm lamp light, cold blue moonlight behind,
and one strange thing in the back. Do everything below before you call a shot finished.

## 1. The finish (cinematic.js, already in this folder)
Load Three.js as an ES module with an import map (`npm i three@0.170.0`: newer versions dropped GTAOPass), then:
```js
import { cinematic } from './cinematic.js'
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })   // + warm, vignette, contrast, saturation
// in window.render(t), last line, instead of renderer.render(scene, camera):
fx.setAperture(0.09)      // 0.09 for close-ups, 0.12-0.15 for wides
fx.render(t, faceOfWhoeverMattersInThisShot)   // a THREE.Vector3 in world space
```
It adds contact shadows, a real lens blur, glow only on real highlights, a grade, a vignette and film grain. If a frame looks
milky, turn the glow down (`{ bloom: 0.06 }`), never the whole look off.

## 2. Night is a colour, not black
- **Never pure black.** The darkest big area is a deep, saturated blue, teal or violet (about 0x0d1430 to 0x1c1440), and you
  can still see shapes in it. Test: shrink the frame to 150 px wide. If you can't tell what is going on, it's too dark.
- **Two lights that fight:** ONE warm practical lamp you can see in the shot (torch, candle, desk lamp, oven glow: 0xffa548) on
  the face, and cold moonlight (0x6fa8ff to 0x59f0e0) from behind as a strong rim. That warm-against-cold is the whole look.
- One accent colour belongs to the scary thing only (sick green, violet or red light under a door). Nothing else uses it.
- Light from below (torch, candle) for the scariest moments. Long soft shadows on the wall: a shadow that moves on its own
  is the cheapest scare there is.
- Give the characters their own dark studio environment map (near-black room, 3-5 small bright softboxes,
  `PMREMGenerator.fromScene`). The normal RoomEnvironment is a giant fill light and turns night into grey soup: 0.15 at most, set only.
- After the twist the light changes too: warmer, softer, twice as bright. The room was cosy all along.

## 3. Air you can see
- A light cone from the lamp or the window with dust drifting through it (additive sprites or a soft cone mesh, 40-80 specks).
- Low mist over the floor in wide shots, moonlight through a window with bars that falls across the floor.
- Fog in the night colour, per shot, from `distance to the face + 3` to `+ 17`.
- Everything seeded: hashes, never Math.random().

## 4. The set: a full place with a story
- **Three layers in every wide shot:** something blurred near the lens (a shelf edge, a banister, a hanging sign), the action,
  and a deep background (a corridor that goes on, a window with a moon, shelves).
- 30+ props per place, worn and crooked: wooden panels with grain, a patterned rug, wallpaper, picture frames with eyes that seem
  to look, cobwebs in corners, a wall clock, boxes, bottles, books. Rounded edges on everything (RoundedBoxGeometry).
- Real surfaces: every big area gets a canvas texture (wood grain, floorboards with gaps, damask wallpaper, stone) plus a
  matching bump and roughness map from the same canvas. Slightly shiny floors: the lamp must reflect in them.
- Look at what is BEHIND the head in every close-up: never a plain wall. A string of small warm bulbs, a window or a lit
  shelf far back becomes round glowing discs in the blur.
- Something always moves: a pendulum, a swinging lamp, a curtain, a flickering bulb, a toy that slowly turns its head.

## 5. Characters: fear is in the face
- Big heads, big eyes, modelled lids, brows, nose, lips and teeth. Small pupils and wide whites = scared. Lids half down = tired.
- Close-ups on reactions fill at least half the frame. Three-quarter angles (25-45 degrees); straight on only for the reveal
  or a joke to the lens.
- Poses, not standing: hugging the torch, one shoulder against the door, knees together, on tiptoe, hiding behind something
  too small. The silhouette alone should tell the story. Arms hanging straight down = not done.
- One clear costume with parts (collar, cuffs, belt, badge, shoes with soles) and chunky hair made of 12-30 tufts, never a cap.
- Small life on every held pose: breathing, a tremble, a drop of sweat, a blink.
- Rim twice: the cold light from behind plus an edge light in the character shader (people-kit/skin.js does this). If the rim
  covers a whole side of the face, swap key and rim for that shot.

## 6. The camera tells them to be scared
- Lens 28-35, low (chest height or lower). A wide lens close to the face for panic. A slight Dutch tilt (4-8 degrees) that grows
  with every step of the build-up, and snaps back to level at the twist.
- Slow push-ins while waiting, a whip pan on a sound, a hard shake on the reveal, over-the-shoulder shots towards the dark.
- Leave an empty, dark space next to the face now and then: people will stare at it, waiting.
- Use the height: a tall door, a long corridor, a thing that reaches the top of the frame.

## 7. The bar: check before rendering everything
Render one test frame of your best close-up and your best wide and put them next to the best-looking animated film still you can
think of. Ask honestly: "Would someone scrolling stop for this? Can I read it on a phone?" If it looks like a game prototype, it's
not done: add texture, light, layers and air, and look again. Say what you changed.

## 8. Checks that caught real mistakes before
- Look at the start, middle and end of every shot, not only the middle.
- Hats sit ON the head, hands sit ON handles, feet ON the floor. Hands always show their fingers.
- Never scale a mesh to exactly 0 on one axis (it makes a NaN pixel that turns into a black box). Keep at least 0.04.
- Hide sprites (dust, mist, light cones) in the depth and shadow passes, or they draw boxes in the blur.
- A caption must never cover eyes or a mouth, or the thing people are looking for.

## 9. Lessons (add yours here after every Short)
- (Door 13) Floors block key lights that come from below: keep a low key direction above the floor, or the reveal face goes dark.
- (Door 13) Check the first 3 frames of a lunge: a body lowered for the end pose is sunk in the floor at the start.

Rules from the Door 13 review (where they differ from sections 5 and 6, these win):
- **Wide lens, close camera.** Vertical fov 58-70 on faces and doors, and move the camera in so the subject stays the same size:
  `newDistance = oldDistance * tan(oldFov/2) / tan(newFov/2)`. Hands, lamp and nose come at the lens, the room falls away.
  Keep the camera at chin height for a character in a cap: any lower and the shot is all brim.
- **Tilt you can feel.** Dutch tilt 6-7 degrees from the first shot, growing to 13-14 at the silent beat, exactly 0 at the twist.
  Under 5 degrees nobody sees it. Aim a little to the side if the tilt pushes an eye out of the frame.
- **Hard key, dark shadow side.** SpotLight penumbra 0.45 or less, shadow radius 2, key about 30% up and hemisphere light 25% down.
  In skin.js the light-to-shadow edge is `smoothstep(-.1, .32, ...)`, not the soft `(-.3, .55)`.
- **Rim all the way round, on every character.** In skin.js: `side = .25 + .75 * smoothstep(-.1, .55, ...)` and a band of
  `smoothstep(.56, .78, f) * 1.8`. Run `finish()` on toys and background creatures too, with their own cloned materials.
  Hair gets `rim: 0.5`, or red hair turns pink. Double the real rim light as well.
- **Faces bigger and more extreme.** Head scale 1.15. When scared: eyes 1.15-1.3 times bigger, iris smaller (1.3-1.9), wide mouth
  (w 1.3-1.45, open 1.5 for a scream), head stretched up to 13%. Brows sit in front of the hair and under the hat brim: if you
  can't see the brows in a test frame, raise the hat. Both eyes stay in the frame.
- **The reveal is the brightest scary shot, not the darkest.** Near-white key (ki about 46, three times the first try) from the
  front and slightly above, hard cold blue rim (0x5aa6ff, twice the usual), background one step darker than the monster.
- **The monster lunges at the lens.** Burst out (0.2 s), hold so people can read him (0.2 s), pull back a little, then lunge (0.4 s)
  until eyes, nose and mouth fill the frame edge to edge, and hold that to the cut. Level the tilt during the lunge and keep both eyes in.
- **"Something is standing there" means a real body part, not a shadow.** Under a door: two huge modelled furry feet with three pale
  claws each, stepping forward PAST the door edge, lit from the front in the accent colour, with the glow behind them. Raise the door
  for that shot so the gap is about 0.7 m. All claws in the frame. Flat black blobs in a thin gap read as nothing.
- **Fur that lies down.** For feet and paws use many short locks with a strong downward lean (down 1.3-1.5), or it looks like a hedgehog.
- **Captions move with the face.** Bigger faces reach lower: check the caption against the open mouth in every shot.

Rules from the second Door 13 review (newest: where they differ from anything above, these win):
- **Sharp face light, really dark shadow side.** In every face shot the key comes from the SIDE, 60-75 degrees off the nose and a little
  above (direction about `[0.95, 0.3, 0.5]`), never from next to the camera. SpotLight penumbra 0.2, shadow radius 1.2, shader edge
  `smoothstep(0., .17, ...)`, shadow lift about 0.6, hemisphere light 40% down and the lamp's own point light about half, because a lamp under the
  chin fills the shadow side. Aim the key at the FACE (`P.facePos()`), not the belly or the shoes. Keep the light about 1.4 m away: at 3 m to the
  side it stands behind the corridor wall and the face goes dark. Put the shader edge in a uniform, so the monster shots can keep their own light.
- **Clear eyes, ONE crisp highlight in each.** One white dot per eye (0.17 of the eye radius, flat, emissive about 1.6), at the same clock position in
  both eyes: up and towards the key light, on the edge of the pupil. Place it from the iris direction every frame, never at a fixed spot on
  the eyeball. No second dot, `envMapIntensity` 0.25 on the eyeball so reflections don't compete, a dark ring round the iris, and a little emissive
  (0.07, with the iris texture as emissiveMap) so the eyes still read on the shadow side.
- **Both eyes look at ONE point.** Give the gaze a world point (the lens, the door handle, the monster's face), limit the angle once for the whole head,
  then turn each eyeball to that point. Never add a fixed outward angle per eye: with a wide lens it makes him wall-eyed. Set the gaze after
  the camera. people-kit/people.js still has the old way (`q.ball.rotation.set(... - q.s * 0.1 ...)` and two fixed dots): replace both. The working version is in
  example-door-13/people.js (eyes, brows, cap) and example-door-13/skin.js (the hard light edge).
- **Eyes big, not bulging.** Eye radius about 0.11 on a head of radius 0.42 (0.13 was too much), sunk in with `zAt(x, y) - ER * 0.68`, lid shell only
  1.045 times the eye. The 1.15-1.3 "scared" scale goes on top of that and is the maximum.
- **Two separate thick eyebrows.** One tapered arc per eye, thick at the nose end, with a clear gap of bare skin between them, darker than the hair,
  hairs running along the brow. Each one rests on top of its own eye and far enough forward that a low camera sees it. No fringe tufts above
  the eyes: two red locks in the middle of the forehead read as a hair bow. Hair only at the temples and round the ears.
- **Cap tipped back, star in the frame.** Tip the cap back about 0.42 rad and push it back on the head, with a SHORT visor (0.15) that hangs down from the
  band, so the camera sees its edge and not a black disc. Close the cap from below with a lining in the cap's colour. In every close-up the
  badge and both eyebrows are in the picture: check the first and last frame of each shot, and aim the camera higher if not.
- **Keep an approved shot exactly.** The same frame never renders byte for byte the same twice. Copy the approved frames out of frames/, delete the
  rest, put them back, then run render.sh: it skips the frames that already exist.
