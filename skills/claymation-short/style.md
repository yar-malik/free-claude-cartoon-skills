# Style breakdown: claymation stop-motion

From the user's words: soft modelling clay with fingerprints and little lumps, chunky round shapes, shiny bead eyes,
everything moves at 12 frames a second like someone posed it by hand, a small handmade set under warm studio lamps.

1. **Shapes:** characters are built from a few fat primitives pressed together (egg or squashed-sphere body, ball head
   or head merged into body, sausage arms, flat-bottomed blob feet); head is 40-50% of total height; nothing thinner
   than a finger of clay (no limb radius under 12% of body width); no sharp corners anywhere, every join has a visible
   pressed-in seam.
2. **Faces:** bead eyes = glossy black spheres (roughness 0.05, clearcoat 1) half-sunk into the clay, each with one
   small white catch-light sphere; brows = separate little clay sausages that tilt for feelings (inner ends down =
   angry, up = worried); mouth = a dark pressed-in slot or a swapped flat clay mouth shape (replacement mouths: closed,
   O, wide grin, wobbly frown); emotion shown by brows + mouth swap + whole-body squash, not by eyes changing shape.
3. **Surfaces:** everything is matte-satin modelling clay (MeshPhysicalMaterial, roughness 0.5-0.65, clearcoat 0.1-0.2
   for the waxy sheen, sheen 0.3); a bump map of fingerprint whorls and tool smudges on every clay surface, geometry
   displaced with low-frequency seeded noise (2-3% of radius) for lumps, slight colour mottling; the set mixes clay
   with craft materials: corrugated cardboard, felt, painted card, wooden blocks, wire.
4. **Outlines:** none; edges come from light, contact shadows and the darker seams where clay pieces are pressed together.
5. **Colour:** warm, chalky, medium saturation (clay pigment, never neon): terracotta `#D2643A`, mustard `#E3AE3C`,
   moss green `#6E9A4B`, teal `#3F8C88`, powder blue `#86B6D3`, cream `#F1E2C4`, cocoa brown `#4B2F23`.
6. **Light:** two warm tungsten studio lamps (~3200 K, `#FFB46E`), key from high left, soft-edged shadows (big lamp,
   not the sun), a cooler weak bounce `#9FC3E0` from the right, a warm rim from behind; light falls off at the edges
   of the set like a lamp-lit tabletop; no sky light, it's always "indoors on a table".
7. **The world:** a small tabletop set about 60 cm across, seen at miniature scale: a felt or clay ground with lumps,
   a painted cardboard backdrop (sky/wall with visible brush strokes and a slight curl at the edge), clay trees
   (stacked cones/balls on a wire trunk), cardboard houses with drawn windows, pebbles, clay mushrooms, bottle caps
   and buttons used as props; 15-30 props; things are slightly crooked, as if glued by hand.
8. **Camera:** a real camera on a miniature set: lens 40-50, very shallow depth of field (strong background blur,
   so the set reads as tiny), mostly eye-level or slightly above, locked-off shots or slow stepped moves (camera also
   moves on 12 fps), hard cuts every 2-3 s, close-ups on faces for every reaction.
9. **Motion:** stepped at 12 poses per second ("on twos" of a 24 fps film; at 30 fps output each pose holds 2-3
   frames); a tiny per-pose "boil" (each pose, the clay surface shifts its lumps by a hair and the whole character
   jitters ~0.5% in position/rotation) because hands touched it between frames; big squash and stretch, snappy
   anticipation, holds of 4-8 poses on a reaction; mouths swap shapes instead of sliding smoothly.
10. **Sound:** narrator warm and a bit dry, moderate pace (`say -v Daniel -r 185`); characters in high, funny voices
    (Junior, Kathy, Fred, Ralph, Bubbles); squishy foley: clay squelches (low filtered noise bursts), boinks (short
    sine pitch drops), wooden taps, felt thumps, a little whistle; music: a quiet plucky ukulele-like loop (plucked
    sine/triangle notes with fast decay) under everything.
11. **Captions:** chunky rounded heavy font (Arial Rounded MT Bold / heavy sans), cream `#F7EBD3` fill with a thick
    cocoa `#3A2418` outline and a soft drop shadow, like letters cut from clay; 2-4 words at a time, lower-middle of
    the frame (around 68% height), the current word in mustard `#F2B33D`; each word pops in with a stepped squash.
12. **Story pattern:** small, cosy, everyday problems in a tiny world that escalate absurdly (a snail late for a
    race, a teapot that won't stop boiling, a clay dog that buries the wrong thing); opens on the character mid-problem;
    the joke is physical (things squish, fall, stretch, get flattened and reshaped) plus a dry narrator; 20-35 s with a
    twist that reveals something about the handmade world (e.g. a giant clay thumb, a character re-sculpted) and loops.
