# LOOK.md: make it look like a painted storybook that moves, not clip art

People decide in one frame. The moral story Shorts that go viral look like a page from a picture book: soft painted
colour, round friendly characters with huge eyes, warm light, a place full of little details. A circle-head on a flat
green rectangle never makes it, however good the story is. Do everything below before you call a shot finished.

## 1. Shapes and line
- Round, soft, chunky shapes. Characters are built from overlapping ellipses and curves (`bezierCurveTo`), never boxes.
- A soft dark outline that is a darker shade of the fill colour (not pure black), 4-7 px on the outside of a
  character, 2-3 px inside. Round caps and joins.
- A tiny seeded wobble (1 px, changing about 6 times a second) on outlines, so it feels drawn by hand.

## 2. Colour: painted, warm, with light and shadow
- A storybook palette per place: a warm main colour, a cool shadow colour, a bright accent (forest: leaf green + deep teal
  shadow + sunflower yellow; autumn: orange + plum + cream; night: indigo + lamp gold).
- Every shape is shaded like paint: a soft gradient from the lit side to the shadow side (radial gradients), one darker
  shadow shape under it, and a small white highlight on eyes, noses and round things.
- **Texture over everything:** a faint paper grain and a few soft brush blotches in big areas (seeded), so nothing is a
  flat empty fill. Fur gets a few short strokes on the edge; leaves get veins.

## 3. Characters: cute, readable, acting
- Big head (about 40% of the body), BIG eyes with two white highlights each, a small nose, eyebrows that act. Each
  character has ONE thing you recognise at a glance (a huge fluffy tail, a red scarf, round glasses, a patched hat).
- Draw each character with ONE function (`drawSammy(ctx, pose, face)`) and reuse it in every shot so they never change.
- Feelings are big: greedy (narrow eyes, sly grin, hugging the pile), shocked (eyes 1.4x, tiny pupils, mouth an O),
  sad (brows up in the middle, eyes wet, ears down), happy (eyes closed in arcs, cheeks pink). The mouth moves on
  every word the character speaks; they blink every few seconds.
- Squash and stretch on every jump, landing and surprise. Tails, ears and scarves follow through a moment late.
- In close-ups the face fills at least a third of the frame width.

## 4. The set: full, layered, with depth
- **Four layers in every wide shot:** something close and blurred at the bottom edge (grass, leaves, a branch,
  `ctx.filter = 'blur(8px)'`), the characters, the middle ground (trees, a stream, a house), and a soft painted sky or
  hills far back, lighter and a bit blue (air in between).
- 15-30 drawn things per place: flowers, mushrooms, stones, fences, bushes, a sign. No empty grass, no empty sky
  (clouds, birds, sun rays, falling leaves, fireflies at night).
- Each place has its own time of day and light, and the light tells the feeling: golden and warm when all is well, grey
  and blue when it goes wrong, sunrise gold for the moral.

## 5. Light and finish
- Soft sun rays or a glow from the light side; characters get a light rim on that side so they pop off the background.
- A soft vignette on every frame. A colour grade per place.
- Faint paper grain over everything (seeded, changes every frame).
- Something always moves: leaves falling, grass swaying, a butterfly, clouds drifting, a river shimmering.

## 6. The camera
- Every shot moves: a slow push in, a pan across the set, a tilt. Parallax: the near layer moves faster than the
  background.
- A quick punch-in (scale 1.0 → 1.12 in 0.15 s) on every reaction and every gag line. A gentle shake on the twist.
- Hard cut every 2-3 seconds, with a soft whoosh. At least one high shot looking down and one low shot looking up.
- The subject is in frame on the FIRST frame of every shot. No shot opens on an empty set.

## 7. Captions
- Big bold rounded font, **white with a thick dark outline** and the key word of each line in **yellow**, 2 to 4 words at
  a time, in the lower-middle third (y about 1250-1450), never off the edges (90 px margin). Shown in time with the voice.
- Never cover a face with a caption: move the face up in close-ups.

## 8. The moral card
- The last 3 seconds: the moral in 6 words or fewer, big, in the middle, on a soft painted banner or a wooden sign, over
  the final picture (slightly blurred). It fades in, and a few sparkles drift around it.

## 9. Check
Grab one frame per shot before the full render and ask: would this pass as a page from a picture book? If it looks like
clip art or a diagram, add shading, texture, set detail and a bigger feeling on the face first.

## 10. Lessons
(Write one line here for every fix you make, so the next Short starts better. Never delete, only sharpen.)
- Fluffy tails and tree canopies built from overlapping circles: fill the union as ONE path with ONE gradient (outline = bigger circles in the outline colour first); per-circle gradients or rim arcs make caterpillar stripes and stacked discs.
- A character hugging a pile: put the objects below the chin and the paws on the sides; arms across the front hide the pile and read as a zombie reach.
- Big set props the character works on (a rock, a log) go on the side he faces, never behind a huge tail.
- Mounds of small things: sample more of them where the mound is wide (bias to the bottom), or the base reads as an empty brown triangle.
- Wide shots with several friends: at least scale 1.3, or the faces are too small to read on a phone.
- The first caption is full size on frame 0 (no pop-in on the hook), and a caption never lingers across a cut into the next shot.
- Snow on a head is a lumpy pile that sits above the ears, not a band across the forehead.
- Depth in EVERY shot (atmospheric perspective): draw each depth layer into its own offscreen canvas (80 px margin so the blur has no dark edge) and blur it ONCE with ctx.filter; per-path blur is slow and leaves fringes. Far (sky, hills): sky-coloured haze laid on with 'source-atop', about 0.45-0.55 at the horizon, lighter and bluer, blur 4-12 px. Middle (ground, trees, back props): haze about 0.3 at the horizon fading to 0 in front, blur 1-6 px. Characters and front props: sharp. Near (grass or snow along the bottom AND an overhanging branch in a top corner): blur 13-19 px.
- Focal blur: give every shot a depth-of-field amount (close-ups 1, mediums 0.4-0.6, wides 0.15) that scales the far and middle blur; in close-ups, move more back props into the blurred middle layer so only the character is crisp.
- Soft sun shafts: 5-6 wide wedges drawn on a quarter-size canvas and scaled up with blur, 'screen' blend, one full pass between the set and the characters and a weak pass (about 0.3) in front. Warm gold when things are good, faint cool shafts in grey and snowy places, warm shafts breaking in when kindness arrives.
- Shadows under characters and props are never a hard ellipse: stack three radial blobs in 'multiply' (a wide cast shadow pushed away from the light, a medium one, a dark contact core).
- No flat fills: every painted shape gets a brush texture on top (a seeded 512 px tile of flow-field dabs plus soft mottling on neutral grey, 'overlay', alpha about 0.55, scaled by 1/character scale). The sky, hills, ground and tree canopies get it too, plus painted dabs on the ground that get bigger toward the camera. Skip eye whites and teeth.
- Camera: no straight-on, centred shots. Give each shot a slight Dutch roll (0.01-0.05 rad, up to 0.09 on a shock) that drifts a little during the shot, put the subject on a third, and lower the horizon in close-ups for a low angle looking up. Roll is applied around the frame centre before the punch-in; the set must over-cover the edges.
- Fluffy tails: union of circles PLUS a ring of soft flame-shaped tufts (bezier with rounded shoulders, 13-30 px long, about 19 px apart, swept toward the tip, swaying) on EVERY exposed edge, all in one path with one gradient, outline = the same path filled and stroked in the outline colour first. Inside: staggered soft comma strokes (one wide faint pass, one thin pass), lighter on the lit side. Long parallel strokes read as stripes on a sausage; triangle tufts read as hedgehog spikes.
- Captions never sit on a mouth: each character registers its eyes-to-chin box in screen pixels (after camera, roll and punch-in) and the caption takes the first free row (1400, 1530, 1650, 1270). In close-ups, stage the mouth above y 1150 so even punched in it clears the 1400 row; check the close-up frames with the mouth open.
