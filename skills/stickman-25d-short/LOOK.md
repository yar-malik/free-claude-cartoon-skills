# LOOK.md: simple people, rich world

The whole style is one contrast. **The people are simple, so everything around them must be rich.** If the place is plain, it's a doodle.
If the place is a film set, it's 2.5D. Spend most of your effort on the place and the light.

## 1. The people
- White ball head, big. In a face shot the head fills 60 to 80% of the width. In a normal shot the person is 55 to 75% of the height. Real wide
  shots: 2 seconds at most, once or twice.
- One strong colour per person (a yellow hoodie), and nobody else and nothing big in the set has that colour.
- They act: a pose AND a mood AND a look direction, and one of them changes inside every shot. Squash a little before a move, then snap with
  overshoot (`backOut`). React one beat late, straight into the lens: that's the joke.
- `turn` 0.3 to 0.7 towards whoever they talk to. Never two people both looking at the camera, unless that is the joke.
- They always face the camera, so stage them side by side, never one in front of the other, and one clearly closer.
- Feet touch the floor (`mesh.position.y` = floor height). Walk by blending walk1 and walk2 and bouncing the position. Shake the person, not only the camera.
- Things they hold are drawn with `prop`, in the same thick black outline as they are.

## 2. The light: this is what makes it 2.5D
- **One warm key** from one side and above, with soft shadows (2048 map), so every person throws a shadow on the floor AND on the wall behind him.
- **One cold light from behind** on the other side. Give the people the same: `light: { side, rim, shade }`. Evening: rim `#8FC2FF`, shade 0.4.
  Night: rim `#59B8FF`, shade 0.55, `mat.emissiveIntensity` 0.15. Sunny: rim `#FFF0C8`, shade 0.3.
- Lights you can see: lit windows, a lamp, string lights, a glowing sign, a beam through a window (`shaft`) with `dust` in it.
- Two light colours in every shot. Evening (purple sky, orange windows) beats a grey day every time.
- The mood follows the story: warm when it goes well, cold blue or red when it goes wrong.

## 3. The places
- **Three layers in every shot:** something big and blurred close to the lens (a lamp post, a plant, a shoulder, a shelf), the people, and a
  background that goes on (a street, a skyline, a hall behind a door).
- 25 or more things per place. A street: houses with shops, a lamp, bulbs, trees, crates, bins, a bike, posters, puddles. A room: a window
  with something outside, a sofa, a rug, shelves with 15 small things, a lamp, pictures, a plant, a cable on the floor.
- Every big surface uses `mat()` with the right scale. Set `repeat` from the size of the wall (a brick 20 cm, a tile 15 cm, a plank 12 cm).
- Floors a little wet or polished (`rough: 0.3 to 0.5`), so lamps shine in them.
- Something always moves in the background: a cloud, a tree, blinking bulbs, a passing bus, steam, a cat's tail.

## 4. The camera
- Lens 30 to 40. Low looks strong, high looks small and lost.
- Every shot moves: a push in, a slide past the thing in front, a crane up, a quick whip. Because the people are flat and the world is not, a
  **sideways slide** shows the depth best. Use it at least three times. Shake on hits.
- Sharp on the face, or on the thing he looks at when that is the story (`fx.render(t, point)`).
- The frame is tall: bulbs, a roof, a lamp or a sky on top, a shiny floor at the bottom. No third of the picture may be empty.

## 5. The bar
Make two test frames first, one face and one with two people in the best place, and look at them at phone size. Would you stop scrolling? Do you know
what's happening in half a second? If not: closer, more light contrast, more things in the set. Say what you changed.

## 6. Check every test frame
1. Would a stranger understand it with the sound off?
2. Is the face the brightest and sharpest spot?
3. Three layers, every wall and floor textured, two light colours?
4. Is anybody cut off, hidden, floating or tiny?
5. Pick the weakest frame and rebuild that shot. Then the next weakest.

## 7. Lessons (add yours here after every Short)

### From "Shadow For Rent"
1. **Light the whole person, not only the head and the shirt.** stick.js alone leaves hair, hands, crown and props without a bright edge. In main.js wrap
   `p.draw` and paint two crescents on the drawing (cut out by a shifted copy of itself), both with `source-atop`:
   - soft dark shading on the side away from the lamp: `shadeColor`, shifted `side * 64, -24` px, blur 34, alpha `shade * 1.35` (shade 0.5 to 0.6).
     Put it on BEFORE the prop, or a gold key turns brown.
   - a hard bright edge from behind, last of all, around everything: shifted `side * 15, 8` px, no blur, alpha 1. Use a strong colour (`#3F9BFF` blue,
     `#FF4A3C` red, `#FF8A2E` orange). A pale one washes out to white and looks like a sticker outline. Clear the top 3 rows of the canvas after it,
     or hair that touches the top smears a line up the picture.
2. **Turn the lamps with the camera.** Set the key and back light from the camera's azimuth, so the lit side on screen is the side the people are drawn with.
3. **Everybody who has a shadow shows it on the floor AND on a wall.** Two shadow lamps: the high key for the floor, and a low one (about 5 degrees up, 0.2 to 0.35
   radians to the lit side of the camera) for the wall, with the key turned down to 15 to 25% in that shot. The wall must be 1 to 1.5 m behind the person, plain and
   medium dark. On a shop front 3 m away the shadow falls out of the picture or on a glowing window, so build a garden wall. No room for the
   shadow in a face shot? Show it in the shot before. If the story says somebody has NO shadow, keep it that way: next to a clear one it's a joke.
4. **Whole heads, always.** Hair, crown and both sides of the head stay 3% or more inside the frame, at the first AND the last frame of the shot, and the first
   shot of the video most of all. Need room? Move the person in or the camera back a little, never crop the head.
5. **Two people: never straight from the front.** Camera 0.25 to 0.45 radians to the side, below their eyes (height angle -0.05 to -0.15), about 4.6 to 4.8 m away with
   a 34 lens, so the two heads almost fill the width. The nearer one gets bigger: put the one who has the power in the scene there.
6. **Slide past something big and blurred in every shot with two people.** A lamp post, a plant or a bush 1.2 to 1.5 m from the lens, placed by screen position
   (`past(object, screenX, distance)`), covers up to a third of the picture on the first frame and is off the faces within about 0.4 s. It never comes back over a face.
7. **Hands that tell the story stay above the caption.** The caption sits at 70 to 78% of the height, so a handshake, a key or a coin belongs at 65% or higher.
   Give both people ONE point in the world to grab and work out the arm from the camera (`reach(person, point)`), so the hands still meet when the camera moves.
8. **A face must be readable on a phone, also when he lies down.** At least 45% of the width at some moment of the shot. If a sign and a face don't fit
   together: open on the sign for 0.6 s, then crane down and in on the face in 0.6 s and stay there.
9. **Test the first, middle and last frame of every shot**, not only the middle. Cut-off heads and plants over faces hide at the ends.

Working code for 1, 2, 3, 6 and 7 (copy it into main.js):
```js
// 1. light on the people (add `edge` to every light: { side, rim, edge, shade, shadeColor })
people.forEach((p) => { const draw = p.draw.bind(p), c = document.createElement('canvas'); c.width = p.canvas.width; c.height = p.canvas.height; const q = c.getContext('2d'), g = p.g
  const crescent = (color, dx, dy, blur) => { q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.drawImage(p.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'destination-out'; q.filter = blur ? `blur(${blur}px)` : 'none'; q.drawImage(p.canvas, dx, dy); q.filter = 'none' }
  const over = (al) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = al; g.drawImage(c, 0, 0); g.restore() }
  p.draw = (t, P, M, x) => { const prop = x.prop; draw(t, P, M, { ...x, prop: (...a) => { const L = p.light; crescent(L.shadeColor, L.side * 64, -24, 34); over(Math.min(0.9, L.shade * 1.35)); if (prop) prop(...a) } })
    const L = p.light; crescent(L.edge || L.rim, L.side * 15, 8, 0); over(1); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, 3); g.restore() } })
// 2 + 3. f = the focus point, CAM = { az, sx } of this shot (camera azimuth, screen x of the target), side = light.side, LOW = [azimuth, height angle, power, key left] or null
const ka = CAM.az + side * 0.69, ba = CAM.az + Math.PI + side * 0.64
key.position.set(f.x + Math.sin(ka) * 4.7, f.y + 3.4, f.z + Math.cos(ka) * 4.7); back.position.set(f.x + Math.sin(ba) * 5, f.y + 2.5, f.z + Math.cos(ba) * 5)
low.intensity = LOW ? LOW[2] : 0; if (LOW) { key.intensity *= LOW[3]; low.position.set(f.x + Math.sin(LOW[0]) * 7, f.y + Math.sin(LOW[1]) * 7, f.z + Math.cos(LOW[0]) * 7) }   // low = a second SpotLight with castShadow
for (const l of [key, back, low]) l.target.position.copy(f)                    // key.target, back.target and low.target are in the scene; power 240 (night) to 480 (evening)
// 6. call it after the camera is set
const past = (o, sx, dist, y = 0) => { o.visible = true; const w = 2 * dist * Math.tan(camera.fov * Math.PI / 360) * 1080 / 1920, r = (sx - CAM.sx) * w; o.position.set(camera.position.x - Math.sin(CAM.az) * dist + Math.cos(CAM.az) * r, y, camera.position.z - Math.cos(CAM.az) * dist - Math.sin(CAM.az) * r) }
// 7. gives the l or r of a pose for a world point m
const reach = (p, m) => { const o = p.mesh.position, c = camera.position, a = Math.atan2(c.x - o.x, c.z - o.z), n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), d = m.clone().sub(c), k = o.clone().sub(c).dot(n) / d.dot(n), h = c.clone().addScaledVector(d, k).sub(o); return [(h.x * Math.cos(a) - h.z * Math.sin(a)) / p.scale, 1500 - h.y / p.scale - 742] }
```
