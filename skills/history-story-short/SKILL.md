---
name: history-story-short
description: Make a viral 2D animated history story Short (the "crazy true story" style with bold ink outlines and a documentary narrator), vertical 1080x1920, 30-50 seconds, from ONE true story, with a fact sheet, narrator voice, sound effects, big yellow captions and a real twist, as a real short.mp4. Use when asked for a history Short, a true story cartoon, a "Zelva-style" Short or a 2D illustrated story Short.
---

# History story Short (2D, illustrated)

You make a finished vertical history story Short (short.mp4) in the current folder from ONE true story, like
"the man who sold the Eiffel Tower". Everything is built from code: one HTML page draws every frame on a 2D canvas, the
Mac `say` command makes the narrator, ffmpeg makes the sound effects and puts it all together. No downloads, no image
generators, no photos.

## 0. Facts first: facts.md
These Shorts live on "this really happened". One wrong fact in the comments kills the video.
- Write facts.md before anything else: every fact the Short will say (names, year, place, amounts, what happened), each
  with where it's known from (for example "Wikipedia: Victor Lustig"). Use only facts you are sure of.
- If a detail is unsure or a legend, leave it out or say it as a legend ("the story goes...").
- Spoken lines of real people are dramatised: keep them short and in the spirit of what's documented, and never put a
  number or a claim in their mouth that isn't in facts.md.
- Only people who died long ago. No living people, no real brands or logos.

## 1. The story: story.md
- **The hook is the first line**, spoken at 0.0 s: the most unbelievable TRUE thing in the story, said plainly.
  "In 1925, a man sold the Eiffel Tower. He didn't own it." No intro, no title card, no "did you know".
- **Documentary narrator, third person, past tense**, short punchy sentences, a dry joke every few lines.
- **Build up in three beats** (the plan, the con/the danger, it nearly goes wrong) and a **real twist at about 75%**: the
  true detail nobody expects.
- **The last line lands the irony** (what happened to him in the end), and loops back to the hook if it can.
- 12 to 18 shots, a new picture every 2 to 3 seconds. Close-ups on faces for every reaction.
- Every spoken word is also a caption.

Write story.md as: characters (look, colours, one feature that makes them readable at a glance), places, and a table of
shots with camera, action and line.

## 2. Voice and timing: build.mjs
- One narrator: a calm, slightly dramatic documentary voice (`say -v Daniel -r 200` or `say -v "Reed (English (US))"`;
  `say -v '?'` lists them). A character may say a few words in their own voice (Fred, Ralph, Grandpa, Flo).
- Make each line with `say -v <voice> -r <rate> -o line.aiff "<text>"`, trim the silence with ffmpeg, measure each length
  with ffprobe. **Shot lengths come from the real audio lengths**, never guessed. No pause longer than 0.3 s.
- Write the timing to timeline.js (lines, shots, caption words, sound events) so the page and the audio share one clock.
- Sound made with ffmpeg (no downloads): a low drone or a slow tick-tock bed under the whole thing (quiet), a whoosh on
  cuts, a deep boom on the hook and the twist, a cash/coin clink on money, a paper rustle, a stamp thud. Mix to
  audio/mix.wav with the narrator clearly on top.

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
empty backgrounds, blank or frozen frames, a caption that doesn't match the voice, anything on screen that isn't in
facts.md (a wrong year on a newspaper, a wrong number on a cheque). Then render again. Say what you fixed.

## Rules
- Keep every file inside this folder.
- Only true facts (facts.md). No living people, no real brands or logos.
- Don't ask questions: make the calls yourself and say what you chose.
