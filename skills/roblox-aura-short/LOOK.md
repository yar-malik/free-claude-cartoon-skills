# LOOK.md: a cosy village, and then the sky opens

The whole trick is the contrast: 15 seconds of warm, soft, funny, then 8 seconds of the biggest thing you've ever seen. Do all of this before you call a shot finished.

## 1. The people
- Square and simple, the clothes are rich: knit, wool, leather, metal. Everybody gets one strong colour, own hair or hat, and one prop.
- The hero is small or sleepy, the villain at least 1.35 times as big. Put them in one picture early, so the size is the joke.
- Face shots: the head fills 55 to 80% of the width. Normal shots: the person is 60 to 75% of the height. Two people: both heads whole.
- One thing in the face changes in every shot: a look, a lid, a brow. The hero changes LESS than everybody else.
- Something always moves in the wind: cape, scarf, hair, coat. `wind` 0.1 to 0.3 on a normal day, 1 in the aura, exactly 0 in the freeze.

## 2. The warm world
- Light like `warm()` in starter.html: low golden key from one side, orange edge from behind, a blue-to-orange sky, leaves past the lens.
- Three layers in every shot: something blurred near the lens (a shoulder, a lantern, a leaf), the people, the street with the clock tower or a house.
- At least two villagers in the back of every wide shot, doing something.

## 3. The freeze
- One full second. Wind 0, leaves stop (stop feeding them time), music off. Camera goes slowly in on the hero's eyes. One tiny sound.
- The colour goes out of the picture a little: `fx.vfx({ tint: 0xb8b8d8, dark: 0.15 })`.

## 4. The aura, in steps
1. **Eyes.** Close-up, normal clothes, `eyes()` from 0 to 1 in 0.3 s. Face stays calm.
2. **Ground.** Low camera at the feet: `crack()` runs out, pebbles rise, the cup trembles.
3. **Sky.** Wide and low: `S.set({ vortex })` from 0 to 1 in 0.8 s behind the hero, lanterns flicker, barrels and pumpkins rise (`liftAll`).
4. **Silhouette.** `silhouette(P.root, 1)` + `eyes` + `flame` + a few `bolts`. Camera low, hero in the middle of the vortex. This is the thumbnail: nothing in front of the eyes.
5. **The giant picture.** Something huge nobody expected in the sky, 8 to 12 times as big as a person, and it must come from the rule.
6. **The hit.** `impact()` for the flash, two impact frames, zoom blur. Then `slowmo()` at 0.1 with sparks and rocks hanging in the air, then back to full speed.
- One effect is the star of each shot, two more help. All of them at once is white mush: if more than a third of the frame is white for longer than 0.15 s, turn `flame` and `rays` down first.
- Dark shots use `dark()` and `darkL()` from starter.html: weak key, strong purple edge. One aura colour for the whole Short (purple, gold, ice blue or red), chosen for the hero.

## 5. The camera
- Lens 28 to 38. Low for power, at eye level for jokes. Never straight from the front: walk 15 to 35 degrees round, except the silhouette, which is dead centre.
- Every shot moves. Slow push in before the freeze, fast push in on the aura, shake on hits that dies in 0.3 s, a roll of 3 to 7 degrees in the chaos.
- Aperture 0.1 on faces, 0.05 for two people or the vortex.

## 6. The bar
Make the hero's face, the clash and the silhouette first and look at them at phone size (150 px wide). Would you stop scrolling? If not: bigger face, stronger colour,
cleaner shape. Say what you changed. Then test the first, middle and last frame of every shot.

## 7. Lessons (add yours here after every Short)
- Two hands folded in front of a big prop hide it: give the prop its own hand and move the other one away.

From "The Last Cookie" (a reviewer and the owner both asked for these, so do them in the FIRST version; where they differ from a number above, these win):
- **Dramatic angles: no shot from chest height by default.** Lens 0.1 to 1 m above the floor and looking up for power, 4 to 5 m up and looking down for fear, 38 to 60 degrees wide
  and close instead of 32 and far away. Roll 3 to 8 degrees in most shots, the other way after a cut. The story may stay calm, the camera may not.
- **Strong poses: you must read them as a black shape at 150 px.** Arms away from the body, chest and hips turned, a lean of 0.15 to 0.45, feet apart. Boasting = both arms up, threatening = bent
  over the small one, panic = hands over the head. Two raised arms seen from the side melt into one: give them different z (0 and 0.6). `lean` turns the legs too, so put the feet back on the floor:
  `plant = (lx, y, feet) => feet.map(([x, h, z, r = 0]) => { const c = Math.cos(lx), s = Math.sin(lx), Y = h - y; return [x, Y * c + z * s, -Y * s + z * c, r, -lx] })`, and sink `y` by 0.1 in a deep lean.
- **More layers: count five in every wide shot.** 1 something blurred at the lens (a branch in a corner, never over a face, hat or hair), 2 the people, 3 villagers who react, 4 the street, 5 a far world
  behind it: houses on a slope, a castle, a windmill that turns, chimney smoke, mist between the rows, birds. In the aura shots: torn-out stones, trees and a whole house that hang at different
  distances. A very low camera sees mostly sky, so the far things must stand HIGH (y 4 to 12) or they are hidden. All of it is ready in `depth.js`.
- **Dark stones in the purple shots: only the cracks glow.** The street turned to snow because `vinyl()` adds a light edge at flat angles, and a street is all flat angles. Swap the material in `dark()`, back in `warm()`:
  `const gr = V.group.children[0], day = gr.material, night = new THREE.MeshStandardMaterial({ color: 0x4e4468, roughness: 1, envMapIntensity: 0.25, map: day.map, bumpMap: day.bumpMap, bumpScale: 9 })`.
  `depth.js` does this swap with `D.ground(dark)`, and `crack()` in aura.js has no soft glow any more. Camera under 0.5 m: multiply its colour by 0.4, end the cracks and the `rings()` in front of the lens (a ring that passes the lens is a white bar), and hide the fallen leaves next to it.
- **The giant thing fills the sky.** Its width is at least 1.5 times the picture, so its edges run out of the frame; 8 to 12 times a person is too small. Put it BEHIND the hills (z -75, radius 49, lens 60), so that
  houses and the tower stand in front of it and show the size. Pull its face to the middle (0.65), so both eyes stay in the picture.
- **It rains burning pieces of itself.** About 130 crumbs with an orange tail, from y 26 down to the street, near and far, past the people but never in front of a face. They keep falling in the next shots and hang in the air in the slow motion.
- **The villain reacts with his whole body when it appears.** Turn him to the side, so you see it: after 0.1 s both arms fly up and he leans far back, after 0.5 s one heavy step back (foot up, down, camera shake),
  the front foot slides after it, he stays braced. Start him nearer the middle, or the step takes his head out of the picture. Standing still is only for the hero.
- **The silhouette is a tower.** Camera 0.07 m above the floor, 2.2 to 2.8 m away, lens about 60, looking up, arms raised, slow push in. Small scared villagers far behind the hero give the size. Nobody else near, feet and head both in the picture.
- Check all of this in the finished video, not only in test frames: one frame per second, and 6 to 10 per second in the aura.
