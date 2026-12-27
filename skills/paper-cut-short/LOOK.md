# LOOK.md: it has to look cut out of real paper

1. **Everything is a sheet.** Draw with `P.piece` (grain, pressed edge, dark outline, shadow). Never a bare flat fill.
2. **Actors are cut-outs.** Wrap every person, animal and hero prop in `P.cutout`: the cream scissor border and the shadow make
   them pop off the set. Set pieces have no cream border, so your eye goes to the actors.
3. **Depth, like a paper theatre.** Every shot has 4+ layers in `P.stage`: far wall or sky (z 260-900), middle (z 100-350), actors
   (z 0), and something close to the lens at a bottom or side corner (z -250, blur 5). The camera always drifts or pushes in.
4. **Full rooms.** At least 8 things per place that say where we are: window with a view, pictures, books, lamp, plant, posters.
   No big empty wall, no big empty floor. Fill the top third too.
5. **Colour:** warm school-paper colours: mustard #F2B632, brick #C8503C, teal #3E8F86, blue #3E6DB5, leaf #5FA04E, cream
   #FBF3E2, wood #A8672F. One main wall colour per place, and the actor's clothes a different colour from that wall.
6. **Faces first.** Big heads. Push every feeling too far: `eyes:'wide'`, brows at 0.8, `mouth:'shout'`, sweat. Look directions tell
   the story: people look at whoever they talk to. Close-ups at zoom 1.7-2.1, so the head fills most of the width.
7. **Size and place.** Actors stand with their feet at world y 380-480 at zoom 1.15-1.35, so heads sit in the middle of the
   frame. Captions live at y 1510 on torn paper: no face, hand or key prop underneath. Nothing important below y 1620.
8. **Motion:** 12 poses a second, small `P.wob` on everyone, a hop or squash on every reaction, `P.back` for things that pop in. New
   things enter like paper: slide in from the side, unfold, flip, get slapped down. Never a still hold longer than 0.6 s.
9. **Light:** `P.light` on every frame, coming from the window or lamp of that place. Evening: tint #FFB98A. Night: tint #7F8FD0.
10. **Shot 1 is the thumbnail:** the big face, the trouble and strong colours, in the first frame.

## Check before you call it done
Is every face readable at 150 pixels wide? Any caption over a face or hand? Any empty third of the frame? Do arms and props touch
what they should touch? Does the same person look the same in every shot? Is anyone floating? Does the twist read with the sound off?

## Lessons
(One line per fix. Never delete, only sharpen.)
(Where a lesson and a rule above disagree, the lesson wins. Worked example of all four: `example-dog-ate-homework/index.html` in this skill; `paper.js` here already has its light and shadows.)
- **One side light, deep shadows.** Pick ONE key side per place (window, sun or lamp) and make every shadow fall away from it. In paper.js: `piece` shadow about 10 across, 9 down, blur 11, alpha .5 (x lift); `cutout` shadow about 34 across, 26 down, blur 24, alpha .58, plus a tight one (9, 9, blur 7). Give each figure a warm rim on the lit side and a soft dark edge on the far side, and shade the far side of the frame. Stop before white paper goes grey or skin changes colour, and keep inner shadows off the cream border.
- **Only the actors are sharp.** In EVERY shot, wide ones too: far wall blur 9, middle row blur 5, things at the lens blur 13. Draw blurred layers about 60 px bigger than the frame, or the edges go pale. A sign the story needs is a layer of its own: blur 4 or less, and pull it sharp (about 1) when it is the joke.
- **Camera close, no empty floor.** Two-shots at zoom 1.5-1.75, close-ups at 2.0-2.4 (not 1.15-1.35 and 1.7-2.1). Actors stand 300-340 apart, the taller one behind, chins above y 1420, feet at y 1650-1800. Visible floor under 8% of the frame: fill the bottom with a desk front or big blurred props in the corners. After moving in, check again that no hand, prop or caption covers a face or a word.
- **Eating = a clean bite per chomp.** Never hold food over the mouth: draw it in front of the body but BEHIND the head. For each bite: swing a corner up to the wide-open mouth, shut the teeth exactly on the sound, then lower the sheet so the new round, tooth-edged hole shows. Each bite stays and the next lands beside it. About 12 bits burst out sideways on every chomp and fall, never across the face. Keep the key word (A+) below the bites.
