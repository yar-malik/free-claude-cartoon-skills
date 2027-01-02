# LOOK.md: a comic book that moves

Black ink, loud colours, one hard sun. A viewer has to get it in half a second with the sound off. Do all of this before you call a shot finished.

## 1. The people
- Every person is a shape and two colours you'd recognise from across the street: own skin colour, own hair, one strong hoodie colour. Don't reuse the boy
  from starter.html.
- The face does the work: a MOOD, a look direction and a head tilt, and one of them changes inside every shot.
- Head fills 55 to 80% of the width in face shots. The whole person is 60 to 75% of the height in normal shots.
- **Smug is the best face.** Half-closed eyes, one corner of the mouth up, and hold it half a second longer than feels right.
- He gets visibly bigger with every time jump (`hulk` 0, 0.45, 0.7, 1). Change one more thing each time: a headband, a beard, a scar, torn sleeves.
- Strong poses: a clear line from the foot to the fist. Squash before a jump, overshoot after it.

## 2. Ink and colour
- Outline 7 on people, 8 on the thing the shot is about, 5 on the background. Close things get thicker lines by themselves.
- Flat bright colours next to their opposite: a red hoodie against teal, yellow against blue. Never grey, never brown on brown.
- One hard sun from the side (`L.aim(camera, focus, { side: 1 })`, every frame, after the camera). The shadow side is darker, never dirty.
- Each place has its own two main colours. Each time jump gets its own sky: morning, orange sunset, violet night.
- Behind the biggest face shots: `burstSky()` in two warm colours, with speed lines. At most three times in a Short.

## 3. The place
- Three layers: something near the lens, the people, a background that goes on. Fill the top of the picture too.
- Walk 15 to 35 degrees round the person. Never straight from the front at eye level.
- Background blur almost off (aperture 0.01 to 0.03): a comic is sharp.

## 4. The punch
- A hit is always the same five things together: 2 frames of white, a sound word, dust, cracks, and a camera shake (`hit()`). Then one still second.
- Speed lines point AT something: a face, a fist, a label. Strong for 0.3 s, then gone.
- Time cards at the top (y 0.15), straight on the cut, gone after 1.1 s. Never over a head.
- Sound words never cover the face that reacts to them.
- Heavy things move slowly and make the ground shake. Light things fly.

## 5. The camera
- Lens 30 to 38, low for strong people, high for weak ones.
- Every shot moves: a fast push that stops, a slide, a slow creep on a face. A whip to the next place at a time jump.

## 6. The bar
Make one face shot and one hit shot first and look at them at phone size. Would you stop scrolling? If not: bigger face, thicker line, stronger colour.
Say what you changed. Then test the first, middle and last frame of every shot.

## 7. Lessons (add yours here after every Short)
- Things marked `userData.fx` (sky, rays, cracks) stay out of the contact shadows. Don't ink them.
- A glass jar needs its outline as a separate shell: `jar()` does that already. Put nothing see-through in front of a face.
- In `kitchen()` turn off `castShadow` on the walls and use `front: 13` in `L.aim`, or faces and the jar go dark.
- Arms are short (0.49): for a punch or a lift over the head, stretch the arm groups after `pose()`. Keep the fist on the camera side of the head.
- Check labels against the caption line (74% of the height): move the camera target, not the caption.
- **Light edge on people:** the rim in `cel()` is too thin for a phone. For people only (skin, hair, clothes, beard) make it about twice as strong (0.3 to 0.68)
  and start it further in (`step(.8, f)` to `step(.7, f)`). Leave things and places on the thin one, so the people stand out.
- **Fill the background:** `kitchen()` and `mountain()` are only a start. Add 6 or more inked things at different depths (kitchen: clock, pictures, pans, plant,
  bunting; mountain: hills, houses, a gate, lanterns, a tree line, a balloon, birds). Keep them off the labels and away from the edge of a face.
- **Haze in the distance:** `scene.fog` in the sky's horizon colour, from behind the people (about 13 m outdoors) to 78 m, plus two soft bands of mist at the foot
  of the mountains. Fade the `ink()` outlines with the same fog, or far things keep hard black lines. People and labels stay clear.
- **Strong means HUGE:** `buff` alone still looks like a boy: use `toy({ hulk })`. After the last time jump: shoulders twice as wide as before, bare arms with separate round shoulder,
  upper arm and forearm (upper arm about as thick as half the head), a V-shaped chest, a head at 80%. Build one body per time jump (0, 0.45, 0.7, 1), so every
  jump is clearly bigger. Then move the camera back until both shoulders are in the picture, and move him back from the table so the arms have room.
- **A beard is ONE big bushy shape:** a cloud of fat overlapping round tufts from ear to ear, fullest on the chin, merged into one mesh with one outline, plus a few
  short hair strokes. Never a row of separate cones (carrots). It starts under the mouth and ends at mid-chest, narrower than the chest, so the muscles show.
- **Nothing covers a label,** in any frame of the shot: no hand, body, stone, card or caption. If a big body needs the room, put the label in front of everybody
  (a sign on the grass). Read every letter in the first, middle and last frame.
- **Glass needs a drawn edge:** pale glass disappears against a pale background. Dark line down both sides, and round an open top a solid pale lip with a black
  outline. Check it with the lid OFF.
- **Sound words stay out of the caption band** (70 to 78% of the height) and sit next to the thing that makes the sound: take its place with `at(camera, thing.position)`,
  not a fixed number. Not on a face, not on a label, not over the edge of the picture.
