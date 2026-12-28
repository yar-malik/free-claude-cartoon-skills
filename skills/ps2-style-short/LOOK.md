# LOOK.md: make it look like the best cutscene of 2004

The joke of this style is that a small everyday thing is played like a big console game. It only works if the picture is
convincing at first sight: a low, wide camera, thick warm light, painted faces, a full street, a mission name in the corner.

## 1. What the kit already does (don't undo it)
`game()` renders small (540x960) and softly scales it up, adds the glow, 44 colour steps, a dither and faint scan lines. `person()` has a painted
face with ten moods, folded clothes and jointed arms and legs. Don't replace them with smooth, modern materials: no
MeshStandardMaterial, no depth of field, no film grain. HUD, captions and banners stay sharp: they're drawn on top.

## 2. Light: every place has one mood
- `sunset` for the street (the look people remember), `noon` for a bright joke, `night` for the serious bit, `inside` for homes (amber),
  `shop` for shops and offices (green tube light). Change the mood with the story: a cut from amber home to green shop is half the style.
- The sun side of the face must be visible: turn the person towards the light, or move the camera until one side is lit.
- No face darker than the wall behind it.

## 3. Camera: cutscene, not theatre
- Low and wide: camera at chest height or lower, fov 45-62. Walk behind the hero like the game does for one shot (camera 2.6 m behind, 1.7 m up,
  the map and status corner on screen). Slight tilt (`roll` .06-.12) when it gets tense.
- The camera always moves a little: a slow push in, a drift sideways, a fast zoom on a shock (fov 50 -> 30 in 0.25 s).
- Half the shots are close-ups: the head fills the top 55% of the frame, shoulders cut off, face between y 250 and 1150.
- For talking people use the classic pair: over A's shoulder on B, then over B's shoulder on A.

## 4. Sets: full to the edges
- Three layers in every shot: something near the lens (a shoulder, a shelf, a car), the action, and a far layer (street, window, more shelves).
- Rooms from `room()` are empty: add at least 12 things (table, chairs, fridge, lamp, pictures, a rug, a TV, boxes, plants). `box()`, `loft()`, `sign()` and
  `shelves()` are enough for all of it. Put a texture from `wall()` or `tex()` on every big surface.
- Never a face in front of a plain wall: move the camera or add a poster, a shelf, a window.

## 5. Acting: stiff on purpose, readable always
- Everybody has a `do` that fits the line (point, hips, shrug, headGrab, armsUp, crossed, phone, hold, show) and changes it at the punch line.
- Big moods: swap the mood ON the word that matters. Eyes go first (`look`), then the head (`turn`), 0.1 s later.
- `mouth` follows `line.loud` of whoever speaks; everybody else keeps it shut and reacts.
- Old-game stiffness is funny when it's meant: a person who stands perfectly still and stares, a body that spins on the spot, walking into a door twice.
  Hands must still sit ON things and feet ON the floor.

## 6. Game things on screen (this is why people share it)
- One joke per HUD part: the bar's label is the real stake ("MUM'S PATIENCE"), the money is painfully small, the map blip moves.
- `mission()` in the first 3 seconds, `objective()` when the plan changes, `choice()` once (the wrong option gets picked), one big `banner()` at the end.
- Never more than two HUD parts plus a caption at the same time. Nothing over a face, nothing over the caption (y 1240-1480).
- Make up your own names, icons and jokes. No real game, console, brand or car logos, no known game characters.

## 7. The bar: check before rendering everything
Make one test frame of the best close-up and one street wide. Ask: would someone who had this console at home stop scrolling? Is there
one clear light, a full background, a face you can read at 150 px wide? If not, fix that first.

## 8. Checks
- Start, middle and end of every shot, not only the middle.
- A hand holding something: add the thing to `P.hands.R` so it moves with the hand, about 0.08 m below the wrist.
- People never cut through tables, doors or each other. A caption never covers a mouth.

## 9. Lessons (add yours here after every Short)

From THE CANCELLATION (the finished code for all of this is in example-the-cancellation/index.html):

1. **One bright key from the side.** The stock moods are too flat. Copy the mood and change it: `{ ...G.MOOD.shop, sunI: 4.7, ambI: 1.15, dir: [-.95, .62, .6] }`.
   One cheek is bright, the other clearly darker but still readable. In a room set `castShadow = false` on `room.children[0..4]`, or the side wall blocks the
   light. If somebody's shadow cuts a face in half, turn that person's shadow off for the shot.
2. **A light edge round every person.** The kit's rim light alone is too weak. Go through `P.root` and patch every Lambert material:
   ```js
   m.onBeforeCompile = (q) => { q.uniforms.edgeC = EDGE.c; q.fragmentShader = 'uniform vec3 edgeC;\n' + q.fragmentShader.replace('#include <opaque_fragment>',
     '#include <opaque_fragment>\n float e = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); gl_FragColor.rgb += edgeC * smoothstep(.6, .92, e);') }
   ```
   with `EDGE = { c: { value: new THREE.Color() } }`, coloured per mood: warm gold outside, near white in shops, cold blue at night. For hair (DoubleSide) use
   `smoothstep(.78, 1., e)`, or it turns grey.
3. **Fuller rooms, seen from the close-up.** A close-up only shows about 1 m of the back wall: put the things THERE (shelf, sign, flags, clock, lockers, photos), then
   add one thing near the lens in every shot (plant, tub, dumbbell, cup, a shoulder). Place it on the picture, not in the room: a screen point 0.4-0.5 m from
   the camera, in a bottom corner, sliding a little as the camera moves. Never over the face or on top of a caption or banner.
4. **Dark clothes need two colours of light.** Black suit in a dark office: warm desk lamp (seen in the picture) with a warm key on the same side of the face, a big cold blue
   window right behind the shoulders, a blue edge. No black chair or dark wall behind black clothes. Keep the shirt front narrow, so the suit is seen.
5. **Nobody looks like anybody else.** Put all the people side by side as small heads: each pair must differ in at least three of skin, hair colour, hair shape, beard or
   moustache, and headwear. Two people in the same uniform need it most. Build the big sign of a person (moustache, headband) as a mesh on `P.head`, not only as paint.
   Change their photo on the wall too.
6. **Words on the screen never sit on words in the room.** Before placing a `banner()`, look at what's behind it for the whole shot: move the sign, the clock or the poster, not the banner.
   A sign that is a joke hangs at head height beside the face and is read in full in at least one shot.
7. **In every talking shot the head fills about half of the width** (45-55%), also when two people talk: cut or whip from one face to the other, don't use a two-shot.
   Set the camera from the head: `d = headWidth / (0.5 * 0.5625 * 2 * tan(fov / 2))`, head width about .20 m x height, fov 46-52. Face centre at 40-43% of the
   height, then the chin ends above the caption at y 1330. Only silent moments and one walk from behind may be wider.
   Whoever listens or does the joke in the background stands on a step behind the speaker, in the free half of the picture.
   A paper or a shirt that must be read goes beside or below the head, never over it, about .55 of its real size and nearer the lens.
8. **After moving the camera, check what was planted.** Every plant and every joke on a wall must still be in the picture and readable.
