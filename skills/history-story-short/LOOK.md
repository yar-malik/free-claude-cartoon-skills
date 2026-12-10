# LOOK.md: make it look like an illustrated film, not clip art

People decide in one frame. The history Shorts that go viral look like a page from a graphic novel that moves: thick ink
lines, bold flat colour, funny exaggerated faces, rich detailed places. A plain circle-head on an empty background never
makes it, however good the story is. Do everything below before you call a shot finished.

## 1. Ink: the line makes the style
- Every shape gets a **black ink outline** that changes width: thick on the outside of a character (8-12 px), thin on
  inside details (3-5 px). Draw outlines as filled shapes or with a few overlapping strokes, never one even 2 px line.
- Round line caps and joins. Corners of clothes and furniture slightly wobbly, like a hand drew them (seeded jitter of
  1-2 px that changes about 6 times a second, so the lines "boil" a little).

## 2. Colour: bold and flat, with one shadow
- A small palette per place: 2 strong colours + a warm neutral (royal blue + gold, deep red + cream, night teal + lamp
  orange). Saturated, never grey or pastel-washed.
- Every coloured shape gets **one hard cel shadow** (a darker shape on the side away from the light) and, on faces and
  shiny things, one small highlight.
- **Texture** on big areas: hatching lines in shadows, a dry-brush or paper grain over everything (faint), patterns on
  clothes (stripes, little suns, checks, lace dots). Flat empty fills look cheap.

## 3. Characters: exaggerated and consistent
- Faces carry it: big noses, heavy eyelids, strong eyebrows, a clear mouth shape. Long or wide head shapes, not circles.
  Each person has ONE thing you recognise at a glance (a thin moustache, a huge wig, a top hat, round glasses).
- Draw each character with ONE function (`drawLustig(ctx, pose, face)`) and reuse it in every shot so they never change.
- Expressions change with the story: smug, shocked (tiny pupils, raised brows), nervous (sweat drop, side eyes), angry.
  The mouth moves while the narrator talks about them.
- Close-ups fill most of the frame with the face and shoulders. Detailed clothes: collars, buttons, lace, medals, a
  pattern.

## 4. The set: full, layered, with depth
- **Three layers in every wide shot:** something close (a curtain edge, a table, a lamp; a little blurred with
  `ctx.filter = 'blur(6px)'`), the characters in the middle, and a detailed background (a skyline, a room with paintings,
  windows, furniture) slightly blurred and darker than the characters, so they pop.
- 10-20 drawn things per place. No empty walls, no empty sky (clouds, birds, smoke, lights).
- A place sign the first time we arrive somewhere: a small old-paper label "PARIS, 1925" (only facts from facts.md).

## 5. Light and finish
- A soft vignette on every frame, darker on tense moments. A warm or cool colour grade per place (multiply a gradient).
- Faint film grain over everything (seeded noise, changes every frame).
- Something always moves: dust in the light, smoke, a flickering lamp, a flag, birds.

## 6. The camera
- Every shot moves: a slow push in, a pan across the set, a tilt up the tower. Parallax: the near layer moves faster than
  the background.
- A quick punch-in (scale 1.0 → 1.15 in 0.15 s) on every reaction and every shocking line. A shake and a white flash on
  the twist.
- Hard cut every 2-3 seconds, with a short whoosh.

## 7. Captions
- Big bold rounded font, **yellow with a thick black outline** (and a small drop shadow), 2 to 4 words at a time, in the
  lower-middle third (y about 1250-1450), never off the edges (90 px margin). Shown in time with the voice.
- Never cover a face with a caption: move the face up in close-ups.

## 8. Check
Grab one frame per shot before the full render and ask: would this pass as a still from an animated TV show? If it looks
like clip art or a diagram, add ink weight, shadows, texture and set detail first.
