# LOOK.md: glossy, clean, deep. Like a toy you want to touch

3D explainers get watched because every frame is easy to read and nice to look at: one big thing in the middle, bright colour,
wet shine, and it MOVES. Do everything below before you call a shot finished.

## 1. The finish
- cinematic.js with ACES and sRGB as in starter.html, `bloom` 0.12-0.18. `fx.render(t, focus)` is the last line of render(t).
- Aperture: 0.09 on faces, 0.12 on inside shots with things near the lens, **0.03 in every glass (x-ray) shot**, or the head smears.
- `scene.environment = softboxEnv(renderer)`, `environmentIntensity` 0.4-0.5. Wet things need soft boxes to reflect.
- Set `userData.fx = true` on dust, glows, steam and glass, so they stay out of the shadow and blur passes.

## 2. Colour: outside warm, inside cool or red, never grey
- Outside: a sunny place, saturated (yellow, orange, turquoise).
- Glass shots: deep blue backdrop (`studio()` as it is), pale blue glass, pink brain, yellow nerve. That contrast is the look.
- Inside a vessel or the mouth: red and pink walls, one cold or warm light that tells the story (ice blue for cold, orange for hot).
- The part that matters is the brightest and most saturated thing in the frame.

## 3. Light
- A warm key from one side, high, with soft shadows; a cold rim from behind on the other side; low fill. Call `aimLights()` every
  frame, after the camera is set, or the edge light on the skin points the wrong way.
- Inside a tube: one light travels a little ahead of the camera, so the walls fall away into the dark behind it.

## 4. The inside must be a place
- **Never a part floating in nothing.** Put it in its neighbourhood: tissue walls, vessels crossing behind, cells or bubbles near the
  lens, a dark depth. Three layers in every inside shot, like outside.
- Build bigger organs from soft shapes with `tissue()`: a palate with ridges, a tongue with bumps, teeth with gums. Rounded, thick,
  overlapping. Never a flat plane.
- **Show the change big.** A vessel shrinks to 0.45 and swells to 1.5, not to 0.9. Cold turns the tissue blue-white with frost
  crystals growing on it (`material.cold(k)`), swelling turns it hot red (`material.hot(k)`). Hold the end state 0.3 s.
- One label (`tag()`) at most, only for the one word people will repeat.

## 5. The outside is a real place too
- 25+ props, three layers: something blurred near the lens, the person, a full background (street, kitchen, beach, park).
- Rounded edges on everything, a canvas texture on every big surface, something always moving (flags, birds, steam, leaves).

## 6. Acting
- Head 0.42 radius fills at least half the width in face shots. Eyes wide, brows high, mouth open: twice as much as feels right.
- Pose before the cut, react after it. Squash on every impact, a shiver is 25 times a second and 0.01 big.
- Eyes, brows and mouth stay solid in the glass head: keep acting there. It's the funniest shot you have.
- The brain's face: `brain().mood(open, look, brow)`. Tilt and bounce the whole brain while it talks.

## 7. Camera
- Lens 28-35 outside and for glass, 45-60 inside (it feels bigger). Always moving: a push in, a slow orbit, a dive.
- **The dive:** speed up into the mouth, eye or ear for the last 0.25 s of a shot, cut, and arrive in the next place still moving.
- Fill the height. The subject takes 50-70% of the frame. No third of the picture may be empty.

## 8. The bar
Render one glass shot and one inside shot first and look at them honestly at phone size: do you know what you're looking at in half
a second, would you stop scrolling? If not: bigger, brighter, more shine, more layers. Say what you changed.

## 9. Checks that caught real mistakes
- Look at the start, middle and end of every shot. Never scale a mesh to exactly 0 (black boxes): keep 0.04.
- Hands sit on props and beside the head, never inside it (the head is 0.42 wide each side plus ears).
- During the scan the brain must already be there, or the head is empty behind the line.

## 10. Lessons (add yours here after every Short)

These come from a review of the brain freeze Short. Where one says something else than the text above or SKILL.md, the lesson wins.

- **Strong warm key from ONE side.** Key colour about 0xffd29c, 110+ outside (90+ in glass shots), `hemi` 0.6 or less, `lift` 1.4 in
  `aimLights()` so the dark side keeps its colour. Put the key on the side the camera does NOT come from, about 60 degrees away
  from it: a key next to the camera makes the face flat. No cold key on a frozen face either: only the skin goes blue.
- **A light edge around every character**, all the way round, not only on the rim side: the person, the talking cell, the brain. Warm
  on the key side, pale blue on the other. Call this last, after `finish()` and `xray()`, and turn `ri` in `aimLights()` down to
  about 1.1. Look for parts that go all white (an arm that points at the lens): give those their own material without the edge. On
  a brain use the normal of the round overall shape, or every fold gets a line and it looks like chrome.
  ```js
  import { CH } from './skin.js'
  const EDGE = { uEW: { value: new THREE.Color(0xffd49a) }, uEC: { value: new THREE.Color(0x9fe0ff) }, uEK: CH.uKV }
  function edge(root, k = 1) { root.traverse((o) => { const m = o.isMesh && o.material; if (!m || !m.isMeshStandardMaterial || m.userData.edge) return; m.userData.edge = true
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m), own = { uEM: { value: k } }
    m.onBeforeCompile = (s, r) => { prev.call(m, s, r); Object.assign(s.uniforms, EDGE, own); s.fragmentShader = 'uniform vec3 uEW, uEC, uEK; uniform float uEM;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 eN = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.); float eF = 1. - clamp(dot(eN, normalize(vViewPosition)), 0., 1.);
      outgoingLight += mix(uEC, uEW, smoothstep(-.35, .45, dot(eN, uEK))) * uEM * smoothstep(.62, .92, eF) * smoothstep(.0035, .009, fwidth(eF)); }\n#include <opaque_fragment>`) }
    m.customProgramCacheKey = () => pk() + 'edge'; m.needsUpdate = true }) }
  ```
- **No empty blue.** A sky with two clouds counts as empty. Fill it with big things that move (a Ferris wheel, balloons, kites, flags,
  palms) and put hotels and hills on the horizon, on both sides too: once the camera turns you see what stands beside the set.
- **Behind the glass head is the SAME place, at night.** Never plain blue. Before the glass shot, render the outside group without the
  person, with the same camera, into a half-size render target. Show it as a full-screen quad (`userData.fx = true`, no depth) that
  blurs it (disc of about 1% of the picture) and turns it deep blue: brightness * vec3(.02,.14,.6) + colour * vec3(.075,.085,.12). Add
  lamps that only show at night (on the flags, the wheel, the windows) and let them keep their warm colour. The head stays sharp.
- **One hero tube.** In a blood vessel shot the main vessel is twice as thick as feels right (`r` 1.36 at 7 to 9 m, fov 48), glowing
  a little and with a light edge. Everything else goes into one group, 1.5 m further back and 3 to 4 times darker, nothing in front
  of the lens. One label on the vessel itself: BLOOD VESSEL. A thick tube needs a nearly straight path, or it pinches when it swells.
- **Never film a talker straight from the front.** Walk the camera 20 to 35 degrees round, a bit lower or higher, tilt it 3 to 4
  degrees, and change that from shot to shot. Stand on the side of the prop, so it stays in the picture. The head fills 60 to 80% of
  the width (never under half), and chin and mouth stay above the caption. The brain and the blood cell are talkers too.
- **Say who thinks so.** If the source says "believed to" or "thought to be", the line says "Scientists think ...", not "It looks
  like ...": that sounds like we saw it ourselves. Only on the uncertain part; the rest stays plain.
- **Change one line, make one voice.** Voice only the changed line again, check that the other wav files are the same, and move the
  `ev` moment with the new length (the squeeze must land just before the word "squeeze").
