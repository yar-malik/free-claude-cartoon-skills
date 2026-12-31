# LOOK.md: a toy shop having a very bad day

Shiny, round, colourful, and everything is in the air. A viewer has to get it in half a second with the sound off. Do all of this before you call a shot finished.

## 1. The people
- Smooth and simple. The face does the work: a MOOD, a look direction and a head tilt, and one of them changes inside every shot.
- Head fills 55 to 80% of the width in face shots. The whole person is 60 to 75% of the height in normal shots.
- **Contrast is the joke:** bored in the disaster, or panic about something tiny. Hold the bored face half a second longer than feels right.
- One strong colour per person (hoodie), nobody else has it. Own hair, own prop. Don't reuse the boy from starter.html.
- Squash before a jump, overshoot after it. Hair and cheeks flap in wind (`wind: 1`, `P.fly`).

## 2. Light and colour
- `softEnv()` with `environmentIntensity` 0.4, ACES, bloom 0.14. `L.aim(camera, focus, ...)` every frame, AFTER the camera is set. `fx.render(t, focus)` last.
- One warm key from one side (`side`), a cool edge from behind. The dark side keeps its colour. Never flat light from the front.
- Saturated toy colours on a deep blue sky. Never a grey or white background behind a face.
- **The light follows the ladder:** sunny, then orange, then a dark blue storm, and warm again for the last laugh.

## 3. The place
- Use `town()` or build a place with 40 or more things. Three layers: something blurred near the lens, the people, a background that goes on.
- Fill the top of the picture too: roofs, trees, clouds, birds, things in the air. No third of the frame may be empty.
- Space: Earth fills most of the width, its face looks AT something, the moon reacts.

## 4. Breaking it
- Start `fling`, `float` or `shake` ON a word. Light things go first, then trees, cars, houses.
- Throw things **past the lens** and from one side to the other. The same direction in every shot (`dir`), so we feel it's one force.
- `streaks` + `debris` + camera shake + a roll of 3 to 6 degrees. Then cut to somebody calm: silence.
- A person who flies stays in the picture: the camera flies with him, and the world rushes past.
- Water: a low camera, a small person in front, the wave higher than the frame.

## 5. The number
- `hud()` on top, one short label and one big number, only while the shot is about it. It pops when it changes. It must come from facts.md.
- Never over a head: move the camera down or the person lower.

## 6. The camera
- Lens 28 to 36. Low and close for people, never eye level and straight from the front: walk 15 to 35 degrees round.
- Every shot moves: a push in, a slide, a flight along. Shake on hits, decays in 0.3 s.
- Aperture 0.09 on faces, 0.14 wide, 0.05 in space.

## 7. The bar
Make one face shot and one chaos shot first and look at them at phone size. Would you stop scrolling? If not: bigger face, more things in the air, stronger
colour. Say what you changed. Then test the first, middle and last frame of every shot.

## 8. Lessons (add yours here after every Short)
- (Five More Minutes) Planet faces: aim the camera about 0.3 below the planet's centre, or the caption covers the mouth.
- Never use `flatShading` with `vinyl()`: the shader breaks. Un-index the geometry and call computeVertexNormals() instead.
- The penguin can't close its eyes (they go blank white): keep `lid` under 0.75 and don't use `blink` on it.
- Shards and flying things: start them at the rim of the planet, not in front of its eyes.
- **Light edge:** the people need a clearly brighter edge from behind than the world has. In `vinyl()` use `edge` about 1.4 for skin, 1.7 for hoodie, hair and hat, 0.2 to 0.4 for houses and ground. Keep it thin (`smoothstep(.7, .95, f)`): a wide edge turns foreheads and white hair into a white patch.
- **Haze:** every place on the ground gets `scene.fog` in the colour of its sky, starting just behind the hero, plus something in the air (sun rays, dust, embers). Space gets big soft coloured glows instead of fog. Too much fog wipes the background out: the icebergs vanished at far = 32 and came back at 75. Glowing and additive things need `fog: false`.
- **Fuller backgrounds:** add at least five more things per place, in the parts of the frame the hero does NOT cover (room: bunting, teddy, plane, a view in the window; street: skyline, big wheel, balloons, birds; pole: more penguins; space: ringed planet, satellite, asteroids). Look at a test frame: half of them end up hidden behind the hero.
- **Not shiny plastic:** skin has `roughness` about 0.68, `clearcoat` under 0.1 and a very fine bump; planets have `roughness` about 0.8, no clearcoat and small relief on the land. Only eyes, knobs, cars and mugs may really shine.
- **Cloth is never a squashed ball.** A blanket is one sheet (a fine PlaneGeometry) that follows the body and legs under it, falls over the sides and foot of the bed, and waves at the hem. Add wrinkles, a patchwork texture with stitches, puffs between the seams, roughness 0.95, no clearcoat, and a colour darker than you think (the key light washes it out).
- **A sign that matters is read whole**, from the first frame to the last of its shot: no blanket, hand, frame edge or CAPTION over it. Captions cover 71 to 77% of the height, so aim the camera until the sign sits below 79% or above 69%. Check it once per caption.
- **A giant wave stands right behind the person**, sharp (aperture about 0.01 in that shot) and about 14 high, twice the default `wave()`. Use a low camera and a wide lens (66 to 68), a hollow front with a lip that curls over, a crest line that slopes across the frame (without it the wave looks like sky), small foam, and a house, car and cow in it. It must CRASH before the cut: the lip falls over the person in the last half second, foam fills the frame, with a crash sound.
- **Heads stay whole.** For somebody who flies or leans, aim at the middle between the head and the prop, not at the prop, and go back until there is air on both sides. Test the first, middle and last frame: the camera shake eats the edge.
- **Lava is never an empty orange floor.** Dark rock so the glow shows, rivers of lava that flow (scrolling texture) through ground that rises to the back, at least three volcanoes with their craters INSIDE the frame, fountains, smoke, and burning rocks falling all the time. Flames fade out at their outline and tail; a plain cone looks like paper.
- **A cap's brim grows out of the cap.** `hair: 'cap'` in toy.js does this now; do the same for any other hat. Build the brim from the points on the cap's own front edge outwards, add a band round the edge, tilt the cap back about 0.3, then look at it from the front, the side and below.
