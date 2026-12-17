---
name: moral-story-short
description: Make a viral 2D animated moral story Short (a storybook fable with talking animals, a warm narrator and a lesson at the end), vertical 1080x1920, 30-45 seconds, from ONE idea, with a story, narrator and character voices, sound effects, big captions, a twist and a moral card, as a real short.mp4. Use when asked for a moral story Short, a fable, a kids' story cartoon, a bedtime story Short or a 2D storybook cartoon.
---

# Moral story Short (2D storybook fable)

You make a finished vertical moral story Short (short.mp4) in the current folder from ONE idea, like "a greedy squirrel
hides every nut in the forest". Everything is built from code: one HTML page draws every frame on a 2D canvas, the Mac
`say` command makes the voices, ffmpeg makes the sound effects and puts it all together. No downloads, no image
generators, no photos.

## 1. The story: story.md
Moral stories go viral when you feel the lesson instead of being told it. Write story.md before anything else.
- **The hook is the first line**, spoken at 0.0 s: the character and the bad choice, said plainly.
  "Sammy the squirrel had one rule. Every nut in the forest was his." No intro, no title card, no "once upon a time".
- **One small hero with one flaw** (greedy, lazy, proud, a liar, impatient) and **one friend or rival** who does the
  opposite. Animals, kids or objects, never real people, never famous characters from other stories, films or games.
- **Three beats:** the flaw pays off at first (he looks clever), it starts to cost him (he's alone, tired, lost), then it
  goes really wrong.
- **A real twist at about 75%**: the consequence nobody expects, and it comes FROM the flaw (the hidden nuts grow into
  trees; the lie comes back as a joke on him).
- **The last 3 seconds are the moral**, on its own card, in 6 words or fewer, spoken by the narrator
  ("Share, and you'll never be alone."). Then a final picture that shows the hero changed.
- Warm storyteller narrator, third person, past tense, short sentences, a gentle joke every few lines. Characters say a
  few words each in their own voice.
- 12 to 18 shots, a new picture every 2 to 3 seconds. A close-up on a face for every feeling.
- Every spoken word is also a caption.

Write story.md as: characters (species, colours, one thing that makes them readable at a glance), places, and a table
of shots with camera, action, line and feeling.

## 2. Voice and timing: build.mjs
- Narrator: warm and calm (`say -v "Reed (English (UK))" -r 185`, or `say -v Daniel -r 185`; `say -v '?'` lists them).
  Each character has their own voice and rate (for example a small animal `say -v "Junior" -r 210`, an old one
  `say -v "Grandpa (English (US))" -r 170`). Check the voices exist before you use them.
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.3 s, except
  0.6 s before the moral.
- Write the timing to timeline.js (lines, shots, caption words, sound events) so the page and the audio share one clock.
- Sound made with ffmpeg (no downloads): a soft music-box or plucked bed under the whole thing (quiet, a few notes on a
  happy scale, slower and lower when things go wrong), birds and wind for the place, a pop or boing on every gag, a soft
  whoosh on cuts, a sad low note before the twist, a warm chime on the moral. Mix to audio/mix.wav with the voices
  clearly on top (bed about 18 dB under the voice).

## 3. The picture: index.html (2D canvas)
One HTML page with a 1080x1920 `<canvas>` that defines `window.render(t)` and draws the WHOLE picture for time t in
seconds. No animation loop, no timers, no Math.random() (use a small seeded hash). **Follow LOOK.md** for how it must look.

## 4. Frames and the video
```
node grab.mjs index.html 1080 1920 30 <seconds> frames
ffmpeg -y -framerate 30 -i frames/frame-%05d.jpg -i audio/mix.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest short.mp4
```
grab.mjs is in this skill's folder (copy it next to index.html). It needs Playwright once:
`npm i playwright && npx playwright install chromium`.
Before the full render, grab one test frame per shot and LOOK at them. Fix, then render everything.

## 5. Check it yourself before you say it's done
Pull frames from short.mp4 (`ffmpeg -i short.mp4 -vf fps=1 check/%02d.png`), LOOK at every one, and fix:
a slow first second, cut-off captions, faces too small to read, a character who looks different from shot to shot,
empty backgrounds, blank or frozen frames, a caption that doesn't match the voice, a moral card that's hard to read.
Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- Your own characters and story. No real people, no famous characters, no brands or logos.
- Kind to kids: no blood, nothing scary for long, the hero is never humiliated at the end, he learns.
- Don't ask questions: make the calls yourself and say what you chose.
