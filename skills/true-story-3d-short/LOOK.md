# LOOK.md: drawn people, real world

The whole style is a contrast: **flat funny people, rich real places.** If the place is plain, the people look like stickers.
So spend most of your effort on the place and the light.

## Light: every place has a mood
- One strong key light with shadows (2048 map), one coloured light from behind on the other side, very little fill
  (`scene.environmentIntensity` 0.1 to 0.3). Never light everything evenly.
- Lamps are pale, not orange: `#FFE9CC`, `#DCEBFF`. Let the WALLS and the fog carry the colour, so faces and uniforms keep theirs.
- Visible light: `shaft()` under lamps or through windows, `dust()` in the beam, `glow()` for tubes, screens and signals.
- The same light on the people: `light: { side, rim, shade }`. `side: -1` = the key comes from the left of the screen.
  Night or tunnel: rim `#59B8FF` or `#FF5A4A`, shade 0.55, `mat.emissiveIntensity` 0.15. Day: rim `#FFF0C8`, shade 0.35, 0.3.
- Change the mood with the story: warm and bright when it's silly, cold blue or alarm red when it goes wrong.

## Places: build them like a film set
- **Three layers in every shot:** something big and blurred close to the lens (a pillar, a shoulder, a railing, a lamp),
  the people in the middle, a deep background that goes on (a tunnel curving away, a street, a skyline).
- 20 or more things per place, most from `box()` plus cylinders: pipes, cables, rails, benches, bins, clocks, posters you
  made up, vents, bolts, warning stripes. Repeat things into the distance.
- Every big surface uses `mat()` with the right scale (a tile is 15 cm, a brick 20 cm, a plank 12 cm: set `repeat` from the
  size of the wall). Wet or polished floors: `rough: 0.15` so lamps reflect in them.
- Big things that move are worth ten details: a train rushing past, doors sliding, a crowd swaying, water, sparks.

## People
- InkMan cards always face the camera, so stage them side by side, never one in front of the other. Put one clearly
  bigger (closer) than the rest.
- Head big in the frame: in a close-up the head is 45 to 60% of the width. A wide shot lasts 2 seconds at most.
- They act: a pose AND a mood AND a look direction. Change at least one of them inside every shot. Anticipate (a small
  squash), then snap with overshoot. React one beat late: that's the joke.
- Walk and run by blending run1 and run2 and bouncing the position. Shake the person, not only the camera.
- Their feet touch the floor (`mesh.position.y` = floor height). In a window or a cab, hide the legs behind the wall.
- Props belong in the hand (`prop`) or close to it. What they point at is in the frame or in the next shot.

## Camera
- `PerspectiveCamera(30 to 42)`. Low for power, high for small and lost, over the shoulder for "what does he see?".
- Every shot moves: push in, slide past a pillar, crane up, whip to the next thing. Shake on hits.
- At least two shots nobody expects: from inside the tunnel, from the pointed finger, from above, through the closing doors.
- Focus (`fx.render(t, point)`) is on the face, or on the thing he's pointing at when that is the story.
- The frame is tall: use it. Lamps, pipes or a roof on top, floor or rails with reflections at the bottom.

## Check every test frame
1. Would a stranger understand what's happening with the sound off?
2. Is the face or the thing that matters the brightest and sharpest spot?
3. Are there three layers, and is every wall and floor textured?
4. Do two different light colours touch the scene?
5. Is anybody cut off, hidden, floating or tiny?
6. Pick the weakest frame of all and rebuild that shot. Then do it again with the next weakest.
