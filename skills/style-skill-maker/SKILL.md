---
name: style-skill-maker
description: Turn ANY cartoon style you like (described in plain words, or shown with screenshots you took) into your own Claude skill that makes finished vertical Shorts in that style, then improve that skill after every Short. Use when asked to "make a skill for this style", "copy this look", "make Shorts in the style of ..." or to improve a style skill from feedback.
---

# Style skill maker: any cartoon style → your own Claude skill

You turn a style the user likes into a NEW skill in `.claude/skills/<style>-short/` that makes a finished vertical
cartoon Short (short.mp4, 1080x1920, 20-40 s, voices, sound effects, captions, a twist) in that style, from ONE idea.
Then, when the user gives feedback on a Short, you put the fix INTO the skill, so every next Short starts better.

Everything is made from code on this computer: Three.js (3D) and/or the canvas 2D API draw every frame, the Mac `say`
command makes the voices, ffmpeg makes the sound effects and the video. No image generators, no downloads of models,
images or sounds, no Blender.

## 1. Break the style down (style.md)
Read what the user gave you: their words, and any screenshots in this folder (open and LOOK at each one). Then write
`style.md` with one short, concrete line for each of these 12 parts. Concrete means something code can do
("bead eyes: black spheres with one white dot", not "cute eyes").
1. Shapes: what characters are made of, their proportions (head size vs body), how round or blocky.
2. Faces: eyes, brows, mouth, and how they show feelings.
3. Surfaces: the material of characters and the world (clay, plastic, paper, ink, fur, metal) and its texture.
4. Outlines: none, thin, thick black, wobbly.
5. Colour: the palette (5-7 hex colours) and how saturated.
6. Light: where it comes from, its colour, how soft the shadows are, the time of day.
7. The world: what the places look like and what fills them.
8. Camera: lens, angles, how it moves, how often it cuts.
9. Motion: smooth or stepped (stop-motion moves on 12 frames a second), bouncy or stiff, how faces act.
10. Sound: the narrator (speed, tone), character voices, the kind of sound effects, music or not.
11. Captions: font weight, colour, outline, position, how many words at a time.
12. Story pattern: what the stories are about, how they open, the kind of joke, how long.

If the user names a real channel or film as the reference, copy the LOOK only: never its characters, names, logos or
episodes. Our own characters and stories, always.

## 2. Write the new skill
Make `.claude/skills/<style>-short/` with:
- `SKILL.md`: copy TEMPLATE-SKILL.md from this folder and fill in every `<...>` from style.md: the frontmatter name and
  description (say what the style looks like, so Claude picks the skill), the look rules for characters and the world,
  the camera, the motion, the sound and the captions. Delete any template line that doesn't fit the style.
- `LOOK.md`: copy LOOK-BASE.md, then add a section at the end, `## 8. This style`, with the 12 lines of style.md written
  as rules, and `## 9. Lessons` (empty for now: one line per fix you learn later).
- `cinematic.js` and `grab.mjs`: copy them from this folder.
- Copy the user's screenshots (if any) into the skill's `refs/` folder, so the skill can look at them every time.

## 3. Prove it with one test frame
Before the first Short, build ONE still of a character in its world in the new style (a tiny index.html with
`window.render(t)`, grabbed with `node grab.mjs index.html 1080 1920 1 1 test`), LOOK at it next to the style (the
screenshots, or the words in style.md) and fix the skill's rules until the still reads as that style at a glance.
Say what you changed.

## 4. Improve the skill after every Short (the part that makes it yours)
When the user (or a reviewer) says what's wrong with a Short, do two things:
1. Fix the Short and render it again.
2. Write each fix into the skill as a rule, in `LOOK.md` section 9 "Lessons" (or the right part of SKILL.md):
   what went wrong, and the exact rule that stops it ("faces too small in wide shots → every wide shot has a face at
   least 20% of the frame height"). Never delete a lesson; make it sharper.
That's how a skill gets better: every Short teaches it something.

## Rules
- Keep every file inside this folder.
- Our own characters and stories; no real channel's characters, no real brands or living people on screen.
- Don't ask questions: make the calls yourself and say what you chose.
