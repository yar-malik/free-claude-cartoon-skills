// ps2.js: early-2000s console look for Three.js Shorts (free-claude-cartoon-skills). Everything is drawn in code, no downloads.
//   import * as G from './ps2.js'
//   const game = G.game({ mood: 'sunset' })                     // renderer + soft low-res picture + glow + HUD canvas
//   const P = G.person({ name: 'DEV', hair: 'short', top: 'hoodie' }); game.scene.add(P.root)
//   P.pose({ do: 'talk', t, mood: 'worried', mouth: 0.6, look: [0.3, 0] })
//   game.cam([x, y, z], [lookX, lookY, lookZ], fov); game.hud.*; game.render(t)
// Units are metres, people are about 1.78 tall, face +z, feet at y = 0. Deterministic: the same t gives the same frame.
import * as THREE from 'three'
export { THREE }
export const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, k) => a + (b - a) * k
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k) }
export const h = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }     // seeded "random"
const V = (x, y, z) => new THREE.Vector3(x, y, z)

// ---------- small painted textures ----------
export function tex(w, hh, draw, { repeat, soft = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = hh
  const g = c.getContext('2d'); draw(g, w, hh)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = soft ? THREE.LinearFilter : THREE.NearestFilter; t.anisotropy = 2
  if (repeat) t.repeat.set(...repeat)
  return t
}
export const css = (c) => typeof c === 'string' ? c : '#' + new THREE.Color(c).getHexString()
export const shade = (c, k) => { const q = new THREE.Color(c); const hsl = {}; q.getHSL(hsl); q.setHSL(hsl.h, clamp(hsl.s * (k < 0 ? 1.1 : .95)), clamp(hsl.l * (1 + k))); return '#' + q.getHexString() }
export const grime = (g, w, hh, n = 400, a = .1, seed = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = h(i + seed) > .5 ? `rgba(255,240,210,${a * h(i * 3 + seed)})` : `rgba(20,10,0,${a * h(i * 5 + seed)})`; const s = 1 + h(i * 7 + seed) * w * .05; g.fillRect(h(i * 11 + seed) * w, h(i * 13 + seed) * hh, s, s * (.4 + h(i * 17 + seed))) } }
export const mat = (o = {}) => new THREE.MeshLambertMaterial(o)

// ---------- geometry ----------
// loft: rings from bottom to top [y, rx, rz, cx = 0, cz = 0, square = 0]; `bend(p, angle, k)` may push single points
export function loft(rings, seg = 12, { bend, cap = true, vr } = {}) {
  const pos = [], uv = [], idx = [], n = rings.length, y0 = rings[0][0], y1 = rings[n - 1][0]
  rings.forEach(([y, rx, rz, cx = 0, cz = 0, sq = 0], r) => { for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU - Math.PI, s = Math.sin(a), c = Math.cos(a), e = 1 / (1 + sq)     // u = 0.5 is the front (+z)
    const p = V(cx + rx * Math.sign(s) * Math.abs(s) ** e, y, cz + rz * Math.sign(c) * Math.abs(c) ** e)
    if (bend) bend(p, a, (y - y0) / (y1 - y0)); pos.push(p.x, p.y, p.z); uv.push(i / seg, vr ? (y - vr[0]) / (vr[1] - vr[0]) : (y - y0) / (y1 - y0 || 1)) } })
  const W = seg + 1
  for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const a = r * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, d, a, d, c) }
  if (cap) for (const [r, up] of [[0, 0], [n - 1, 1]]) { const q = rings[r], ci = pos.length / 3; pos.push(q[3] || 0, q[0], q[4] || 0); uv.push(.02, up ? .99 : .01); for (let i = 0; i < seg; i++) up ? idx.push(r * W + i, r * W + i + 1, ci) : idx.push(r * W + i + 1, r * W + i, ci) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  const N = g.attributes.normal   // close the seam at the back so no line shows
  for (let r = 0; r < n; r++) { const a = r * W, b = a + seg, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z) }
  return g
}
export function mesh(geo, m, p = [0, 0, 0], r = [0, 0, 0], s) { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o }
export const box = (w, hh, d, m, p, r) => mesh(new THREE.BoxGeometry(w, hh, d), m && m.isMaterial || Array.isArray(m) ? m : mat({ color: m }), p, r)

// ---------- faces: painted on a texture, repainted for every expression ----------
const MOODS = {   // brow lift, brow tilt (+ = worried, - = angry), eye open, mouth corner (+ smile), mouth width
  calm: [0, 0, 1, .1, 1], happy: [.35, .15, .9, 1, 1.25], smug: [.1, -.25, .62, .7, 1.05], worried: [.5, .9, 1.1, -.6, .85], angry: [-.5, -1, .85, -.7, 1],
  shocked: [1, .4, 1.45, -.1, .8], sad: [.2, 1, .7, -1, .9], tired: [-.1, .3, .45, -.3, .9], scared: [.9, 1, 1.4, -.8, 1.15], laughing: [.5, .2, .25, 1, 1.4],
}
function paintFace(g, W, H, o, f) {
  const [bl, bt, eo, mc, mw] = MOODS[f.mood] || MOODS.calm, open = f.mouth, cx = W / 2, skin = o.skin
  g.fillStyle = skin; g.fillRect(0, 0, W, H)
  const blob = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), k = new THREE.Color(c), s = `${k.r * 255 | 0},${k.g * 255 | 0},${k.b * 255 | 0}`; const cc = new THREE.Color(c).getStyle().match(/[\d.]+/g).slice(0, 3).join(','); q.addColorStop(0, `rgba(${cc},${a})`); q.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore() }
  const dark = shade(skin, -.45), red = '#b0402c', lite = shade(skin, .28)
  for (const s of [-1, 1]) { blob(cx + s * 40, 236, 34, 34, red, o.female ? .42 : .26); blob(cx + s * 31, 186, 30, 19, dark, .62); blob(cx + s * 78, 270, 46, 80, dark, .5); blob(cx + s * 34, 216, 22, 10, lite, .35); blob(cx + s * 13, 226, 9, 26, dark, .34) }
  blob(cx, 120, 60, 34, lite, .5); blob(cx, 210, 8, 38, lite, .75); blob(cx, 338, 50, 24, dark, .55); blob(cx, 311, 20, 11, lite, .4); blob(cx, 290 + open * 12, 26, 8, dark, .4)
  g.fillStyle = shade(skin, -.72); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 7, 245, 4.2, 2.6, s * .4, 0, TAU); g.fill() }      // nostrils
  g.strokeStyle = dark; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 11, 239, 7, s > 0 ? -1.1 : Math.PI - .9, s > 0 ? .9 : Math.PI + 1.1); g.stroke() }
  if (o.age > 45) { g.globalAlpha = .55; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 17, 240); g.quadraticCurveTo(cx + s * 33, 258, cx + s * 31, 280); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx + s * 55, 188 + i * 6); g.lineTo(cx + s * 66, 183 + i * 10); g.stroke() } g.beginPath(); g.arc(cx + s * 32, 198, 15, .5, 2.6); g.stroke() } for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 38, 128 + i * 11); g.quadraticCurveTo(cx, 122 + i * 11, cx + 38, 128 + i * 11); g.stroke() } g.globalAlpha = 1 }
  if (o.beard) { const n = o.beard === 'stubble' ? 900 : 2600; g.fillStyle = shade(o.hairColor, -.1); g.globalAlpha = o.beard === 'stubble' ? .3 : .62; for (let i = 0; i < n; i++) { const a = h(i) * Math.PI, r = .62 + h(i * 3) * .5, x = cx + Math.cos(a) * 66 * r, y = 268 + Math.sin(a) * 66 * r; if (Math.hypot((x - cx) / 25, (y - 287) / 12) > 1) g.fillRect(x, y, 2.4, 3.6) } g.globalAlpha = 1 }
  if (o.moustache) { g.fillStyle = shade(o.hairColor, -.05); g.beginPath(); g.moveTo(cx, 254); g.quadraticCurveTo(cx + 24, 252, cx + 36, 280); g.quadraticCurveTo(cx + 16, 268, cx, 268); g.quadraticCurveTo(cx - 16, 268, cx - 36, 280); g.quadraticCurveTo(cx - 24, 252, cx, 254); g.fill() }
  // eyes
  for (const s of [-1, 1]) { const x = cx + s * 34, y = 188, ew = 22, eh = 13 * eo * (1 - f.blink * .93)
    g.save(); g.beginPath(); g.moveTo(x - ew, y + 1); g.quadraticCurveTo(x, y - eh * 1.5, x + ew, y); g.quadraticCurveTo(x, y + eh * 1.25, x - ew, y + 1); g.closePath(); g.fillStyle = '#efe7dc'; g.fill(); g.clip()
    const ix = x + f.look[0] * 12, iy = y - f.look[1] * 7; g.fillStyle = shade(o.eyes, -.35); g.beginPath(); g.arc(ix, iy, 11, 0, TAU); g.fill(); g.fillStyle = o.eyes; g.beginPath(); g.arc(ix, iy, 8.8, 0, TAU); g.fill(); g.fillStyle = '#0c0806'; g.beginPath(); g.arc(ix, iy, eo > 1.3 ? 3.4 : 5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(ix + 2, iy - 6, 4, 4)
    g.fillStyle = 'rgba(30,10,0,.32)'; g.fillRect(x - ew, y - eh * 1.5, ew * 2, eh * .75 + 1); g.restore()
    g.strokeStyle = o.female ? '#170b07' : shade(skin, -.78); g.lineWidth = o.female ? 4.2 : 2.8; g.beginPath(); g.moveTo(x - ew, y + 1); g.quadraticCurveTo(x, y - eh * 1.5, x + ew, y); if (o.female) g.lineTo(x + s * (ew + 4), y - 5); g.stroke()
    g.lineWidth = 1.5; g.globalAlpha = .6; g.beginPath(); g.moveTo(x - ew, y + 2); g.quadraticCurveTo(x, y + eh * 1.3, x + ew, y + 1); g.stroke(); g.globalAlpha = 1
    const by = 160 - bl * 13 + (eo < .7 ? 6 : 0), inX = cx + s * 12, outX = cx + s * 60, inY = by - bt * 12, outY = by + bt * 9
    g.strokeStyle = shade(o.hairColor, o.hair === 'grey' ? -.2 : -.15); g.lineWidth = o.female ? 6 : 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(inX, inY); g.quadraticCurveTo((inX + outX) / 2, Math.min(inY, outY) - 6, outX, outY); g.stroke(); g.lineCap = 'butt' }
  // mouth
  const w = 29 * mw * (1 - open * .16), my = 284, op = open * 25, c = mc * 11, lip = o.lips || (o.female ? '#b0453f' : shade(skin, -.3))
  g.fillStyle = lip; const lp = o.female ? 13 : 8; g.beginPath(); g.moveTo(cx - w - 2, my - c); g.quadraticCurveTo(cx - 8, my - lp - op * .2, cx, my - lp + 3 - op * .2); g.quadraticCurveTo(cx + 8, my - lp - op * .2, cx + w + 2, my - c); g.quadraticCurveTo(cx, my + lp + 4 + op * 1.7 + c * .5, cx - w - 2, my - c); g.fill()
  g.save(); g.beginPath(); g.moveTo(cx - w, my - c); g.quadraticCurveTo(cx, my - 1 - op * .3 + c * .3, cx + w, my - c); g.quadraticCurveTo(cx, my + 2 + op * 1.7 + c * .45, cx - w, my - c); g.closePath(); g.fillStyle = '#2a0a0a'; g.fill(); g.clip()
  if (open > .12 || (mc > .8)) { g.fillStyle = '#e9e0cf'; g.fillRect(cx - w * .8, my - 9, w * 1.6, 9 + op * .28 + (mc > .8 ? 3 : 0)); g.fillStyle = '#a8473f'; g.beginPath(); g.ellipse(cx, my + op * 1.15 + 4, w * .55, op * .42, 0, 0, TAU); g.fill() } g.restore()
  // hair on the scalp, so nothing shows skin behind the hair mesh
  if (o.hair !== 'bald') { g.fillStyle = o.hairColor; g.fillRect(0, 0, W, 62); for (const s of [0, 1]) { g.fillRect(s ? W - 150 : 0, 0, 150, 216) } g.globalAlpha = .35; g.fillStyle = shade(o.hairColor, -.4); for (let i = 0; i < 300; i++) g.fillRect(h(i) * W, h(i * 3) * 60, 2, 12); g.globalAlpha = 1 }
  if (o.sweat) { g.fillStyle = 'rgba(210,240,255,.75)'; for (const [x, y] of [[-52, 130], [48, 118], [60, 205]]) { g.beginPath(); g.ellipse(cx + x, y, 3.4, 7, 0, 0, TAU); g.fill() } }
  grime(g, W, H, 260, .045, 9)
}
function headGeo(o) {
  const F = o.female, w = F ? .074 : .079, j = (o.build > 1.12 ? 1.2 : 1) * (F ? .87 : 1)
  const R = [[-.012, .036 * j, .04, 0, .02], [.0, .046 * j, .056, 0, .028], [.018, .057 * j, .075, 0, .019], [.04, .064 * j, .086, 0, .011], [.065, .07 * j, .092, 0, .005], [.09, w, .096], [.115, w * 1.02, .098], [.14, w * 1.03, .1, 0, -.003], [.165, w * 1.03, .1, 0, -.006], [.19, w, .098, 0, -.008], [.215, w * .9, .089, 0, -.009], [.237, w * .7, .07, 0, -.01], [.25, w * .36, .038, 0, -.01]]
  const bump = (v, c, s) => Math.exp(-(((v - c) / s) ** 2))
  return loft(R, 28, { vr: [-.03, .25], bend: (p, a) => { const f = Math.max(0, Math.cos(a)), x = Math.abs(a); if (f <= 0) return
    p.z += bump(p.y, .088, .017) * bump(x, 0, .19) * .024 + bump(p.y, .108, .02) * bump(x, 0, .13) * .011                         // nose
    p.z -= bump(p.y, .128, .014) * bump(x, .42, .2) * .0085; p.z += bump(p.y, .15, .012) * bump(x, .3, .45) * .004               // sockets, brow
    p.z += bump(p.y, .052, .014) * bump(x, 0, .3) * .006 - bump(p.y, .034, .008) * bump(x, 0, .35) * .004 + bump(p.y, .014, .014) * bump(x, 0, .35) * .009
    p.x *= 1 + bump(p.y, .098, .018) * bump(x, .95, .35) * .05 } })
}
function hairMesh(o) {
  const g = new THREE.Group(), c = o.hairColor, st = o.hair; if (st === 'bald') return g
  const t = tex(64, 64, (q, w, hh) => { q.fillStyle = c; q.fillRect(0, 0, w, hh); for (let i = 0; i < 90; i++) { q.fillStyle = shade(c, h(i) > .5 ? .35 : -.4); q.globalAlpha = .4; q.fillRect(h(i * 3) * w, 0, 1 + h(i * 5), hh) } }, { repeat: [3, 1] })
  const m = lit(mat({ map: t, side: THREE.DoubleSide }), .2), afro = st === 'afro', long = st === 'long' || st === 'bob', e = afro ? 1.42 : long || st === 'bun' || st === 'pony' ? 1.17 : 1.09
  const low = long ? (st === 'bob' ? .0 : -.14) : .085, R = []
  for (let i = 0; i <= 9; i++) { const k = i / 9, y = lerp(low, afro ? .31 : .268, k), q = clamp((y - .16) / (afro ? .155 : .112)), r = Math.sqrt(Math.max(.02, 1 - q * q)); const fl = long ? 1 + (1 - k) * .12 : 1; R.push([y, .08 * e * r * fl, .101 * e * r * fl, 0, -.008]) }
  // open at the face: pull the front points up to the hairline
  const line = afro ? .192 : st === 'slick' ? .214 : .2
  g.add(mesh(loft(R, 24, { cap: false, bend: (p, a) => { const x = Math.abs(a), lim = x < 1.05 ? line + (st === 'side' ? a * .012 : 0) - x * x * .012 : x < 1.5 ? lerp(line - .013, low, (x - 1.05) / .45) : low; if (p.y < lim) { p.y = lim; if (x < 1.3) p.z = Math.min(p.z, .099) } if (st === 'short' || st === 'messy') p.y += (h(Math.round(a * 40)) - .4) * (st === 'messy' ? .03 : .008) * (p.y > .2 ? 1 : 0); if (st === 'spiky' && p.y > .2) p.y += (Math.round(a * 3.8) % 2 ? .03 : 0) } }), m))
  if (st === 'bun') g.add(mesh(new THREE.SphereGeometry(.052, 10, 8), m, [0, .245, -.075]))
  if (st === 'pony') g.add(mesh(loft([[-.24, .012, .01, 0, -.05], [-.12, .03, .024, 0, -.03], [0, .024, .02]], 8), m, [0, .19, -.105], [.18, 0, 0]))
  return g
}

// ---------- clothes ----------
function clothTex(o, part) {
  const c = part === 'leg' ? o.bottomColor : o.topColor, jeans = part === 'leg' && o.bottom === 'jeans'
  return tex(128, 128, (g, w, hh) => {
    g.fillStyle = c; g.fillRect(0, 0, w, hh)
    if (part === 'body') { g.save(); const mid = w / 2
      if (o.top === 'shirt' || o.top === 'suit') { if (o.top === 'suit') { g.fillStyle = o.shirtColor || '#e8e4da'; g.beginPath(); g.moveTo(mid - 13, 0); g.lineTo(mid + 13, 0); g.lineTo(mid, 66); g.fill(); g.strokeStyle = shade(c, -.45); g.lineWidth = 2; g.beginPath(); g.moveTo(mid - 14, 0); g.lineTo(mid, 68); g.lineTo(mid + 14, 0); g.moveTo(mid, 68); g.lineTo(mid, 128); g.stroke() } else { g.strokeStyle = shade(c, -.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(mid, 0); g.lineTo(mid, 128); g.stroke(); g.fillStyle = shade(c, -.4); for (let i = 0; i < 6; i++) g.fillRect(mid - 1.5, 14 + i * 20, 3, 3); g.strokeRect(mid + 9, 36, 14, 17) }
        if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(mid - 4, 2); g.lineTo(mid + 4, 2); g.lineTo(mid + 6, 72); g.lineTo(mid, 82); g.lineTo(mid - 6, 72); g.fill() } }
      if (o.top === 'hoodie') { g.strokeStyle = shade(c, -.35); g.lineWidth = 2; g.strokeRect(mid - 19, 80, 38, 26); g.strokeStyle = '#efe9da'; g.beginPath(); g.moveTo(mid - 6, 2); g.lineTo(mid - 7, 34); g.moveTo(mid + 6, 2); g.lineTo(mid + 7, 30); g.stroke() }
      if (o.top === 'vest') { g.fillStyle = o.skin; g.fillRect(0, 0, w, 9); for (const s of [-1, 1]) g.fillRect(mid + s * 25 - 7, 0, 14, 26) }
      if (o.top === 'cardigan') { g.fillStyle = o.shirtColor || '#f3d9c9'; g.beginPath(); g.moveTo(mid - 15, 0); g.lineTo(mid + 15, 0); g.lineTo(mid + 7, 128); g.lineTo(mid - 7, 128); g.fill(); g.fillStyle = shade(c, .4); for (let i = 0; i < 7; i++) g.fillRect(mid + 11, 12 + i * 17, 3, 3) }
      if (o.top === 'stripes') { g.fillStyle = o.shirtColor || '#f0ead8'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 17, w, 7) }
      if (o.apron) { g.fillStyle = o.apron; g.fillRect(mid - 24, 22, 48, 106); g.fillRect(mid - 17, 0, 4, 24); g.fillRect(mid + 13, 0, 4, 24) }
      if (o.logo) { g.fillStyle = o.logoColor || '#fff'; g.font = '900 15px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.save(); g.translate(mid, 46); g.scale(.62, 1); g.fillText(o.logo, 0, 0); g.restore() }
      g.restore() }
    if (part === 'arm' && ['shirt', 'suit', 'hoodie', 'cardigan'].includes(o.top)) { g.fillStyle = shade(c, -.25); g.fillRect(0, 116, w, 3) }
    // painted folds and baked shade: the whole trick of the era
    for (let i = 0; i < 16; i++) { const x = h(i + 3) * w, y = h(i * 5 + 1) * hh, l = 16 + h(i * 7) * 34; for (const [d, k] of [[0, 'rgba(0,0,0,.2)'], [3, 'rgba(255,255,255,.12)']]) { g.strokeStyle = k; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + d); g.quadraticCurveTo(x + l * .5, y + d + 9 * (h(i) - .2), x + l, y + d + 14 * (h(i * 9) - .5)); g.stroke() } }
    if (jeans) { g.fillStyle = 'rgba(210,225,255,.2)'; g.fillRect(w * .4, 8, w * .2, hh * .75) }
    const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(.26, 'rgba(0,0,0,.2)'); q.addColorStop(.5, 'rgba(255,255,255,.09)'); q.addColorStop(.74, 'rgba(0,0,0,.2)'); q.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = q; g.fillRect(0, 0, w, hh)
    grime(g, w, hh, 160, .07, 4)
  })
}

const lit = (m, k = .3) => { m.emissive.set(m.map ? '#ffffff' : m.color); m.emissiveMap = m.map || null; m.emissiveIntensity = k; return m }
// ---------- a person ----------
export function person(opt = {}) {
  const o = { skin: '#c98f68', eyes: '#5b3a1e', hair: 'short', hairColor: '#241610', top: 'tee', topColor: '#3d6b8f', bottom: 'jeans', bottomColor: '#35486b', shoes: '#e9e4d8', age: 28, build: 1, height: 1, ...opt }
  if (o.hair === 'grey') { o.hair = 'short'; o.hairColor = '#a8a39a' }
  const B = o.build, F = o.female, skinM = lit(mat({ color: o.skin })), root = new THREE.Group(), body = new THREE.Group(), spine = new THREE.Group(); root.add(body); root.scale.setScalar(o.height)
  body.add(spine)
  const topM = lit(mat({ map: clothTex(o, 'body') }), .2), armM = lit(mat({ map: clothTex(o, 'arm') }), .2), legM = lit(mat({ map: clothTex(o, 'leg') }), .2), shoeM = lit(mat({ color: o.shoes }), .2)
  const belly = Math.max(0, B - 1) * .34
  const TR = F ? [[-.1, .155 * B, .115 * B], [-.03, .165 * B, .12 * B], [.1, .13 * B, .095 * B + belly], [.2, .128 * B, .095 * B + belly * .8, 0, .004], [.32, .148 * B, .118 * B, 0, .02], [.42, .165 * B, .105 * B, 0, .006], [.485, .165, .075, 0, -.008], [.525, .07, .056, 0, -.012]]
    : [[-.1, .155 * B, .112 * B], [-.03, .158 * B, .115 * B], [.1, .15 * B, .105 * B + belly, 0, belly * .5], [.2, .158 * B, .11 * B + belly, 0, belly * .5], [.32, .18 * B, .122 * B + belly * .4, 0, .008], [.42, .196 * B, .115 * B, 0, .002], [.485, .19, .085, 0, -.008], [.53, .078, .066, 0, -.014]]
  if (o.top === 'dress') TR.unshift([-.46, .25 * B, .21 * B], [-.28, .21 * B, .17 * B])
  spine.add(mesh(loft(TR.map((r) => [r[0], r[1], r[2], r[3] || 0, r[4] || 0, .16]), 18), topM))
  spine.add(mesh(loft([[.49, .056, .058, 0, -.014], [.6, .049, .053, 0, .002]], 12), skinM))
  if (o.top === 'hoodie') spine.add(mesh(new THREE.TorusGeometry(.082, .032, 8, 14), armM, [0, .515, -.024], [1.25, 0, 0]))
  if (o.top === 'shirt' || o.top === 'suit') spine.add(mesh(loft([[.5, .078, .078, 0, -.012], [.555, .06, .064, 0, -.006]], 12, { cap: false }), mat({ color: o.top === 'suit' ? (o.shirtColor || '#e8e4da') : shade(o.topColor, .12), side: THREE.DoubleSide })))
  if (o.chain) spine.add(mesh(new THREE.TorusGeometry(.085, .008, 6, 20), new THREE.MeshPhongMaterial({ color: '#e0b23a', shininess: 90, specular: '#fff2b0' }), [0, .47, .045], [1.0, 0, 0]))
  // head
  const neck = new THREE.Group(); neck.position.set(0, .575, .002); spine.add(neck); const head = new THREE.Group(); head.scale.setScalar(o.head || 1.16); neck.add(head)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const cg = cv.getContext('2d'), ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.generateMipmaps = false; ft.minFilter = THREE.LinearFilter
  head.add(mesh(headGeo(o), lit(mat({ map: ft }))), hairMesh(o))
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(.024, 8, 6), skinM, [s * .083, .1, -.012], [0, s * .35, 0], [.38, 1.25, .85]))
  const cap = (c) => { const m = mat({ color: c }), g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(.094, 18, 8, 0, TAU, 0, Math.PI / 2), m, [0, .182, -.008], [-.06, 0, 0], [.96, 1.0, 1.17]), mesh(loft([[0, .076, .075], [.01, .072, .07]], 14), m, [0, .184, .088], [.12, 0, 0])); return g }
  if (o.hat === 'cap') head.add(cap(o.hatColor || '#b3261e'))
  if (o.glasses) { const m = mat({ color: o.glasses === true ? '#1b1512' : o.glasses }); for (const s of [-1, 1]) { head.add(mesh(new THREE.TorusGeometry(.0245, .0034, 6, 16), m, [s * .034, .128, .101], [0, s * .24, 0]), box(.003, .004, .1, m, [s * .079, .13, .045])) } head.add(box(.022, .004, .004, m, [0, .132, .106])) }
  // limbs: [group, upper, lower, end]
  const limb = (r0, r1, r2, r3, L1, L2, m1, m2) => { const a = new THREE.Group(), b = new THREE.Group(); a.add(mesh(new THREE.SphereGeometry(r0 * 1.12, 12, 9), m1, [0, -.008, 0]), mesh(loft([[-L1 - .015, r1, r1], [-L1 * .5, (r0 + r1) / 1.95, (r0 + r1) / 1.95], [-.02, r0, r0], [.03, r0 * .75, r0 * .75]], 10), m1)); b.add(mesh(loft([[-L2, r3, r3], [-L2 * .35, r2 * 1.04, r2 * 1.04], [.012, r2, r2]], 10), m2), mesh(new THREE.SphereGeometry(r1 * 1.0, 10, 8), m1)); return [a, b] }
  const short = ['tee', 'vest', 'stripes', 'dress'].includes(o.top), A1 = .285, A2 = .25, L1 = .43, L2 = .425, sx = (F ? .158 : .188) * Math.max(1, B * .96), limbs = {}
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const [a, b] = limb(F ? .05 : .066 * Math.sqrt(B), short ? .046 : F ? .045 : .053, F ? .039 : .045, short ? .03 : .037, A1, A2, o.top === 'vest' ? skinM : armM, short ? skinM : armM); spine.add(a, b)
    const hand = new THREE.Group(); hand.add(mesh(loft([[-.095, .03, .012, 0, .004, .4], [-.05, .038, .016, 0, 0, .4], [0, .026, .019]], 8), skinM)); for (let i = 0; i < 4; i++) hand.add(mesh(loft([[-.075, .0065, .0075, 0, .012], [-.035, .0085, .0095], [0, .0095, .0105]], 6), skinM, [(-.027 + i * .018), -.09 + Math.abs(i - 1.5) * .004, .004], [-.22, 0, 0])); hand.add(mesh(loft([[-.062, .008, .009], [0, .0125, .013]], 6), skinM, [-s * .03, -.032, .01], [-.3, 0, -s * .62])); spine.add(hand)
    const bare = o.bottom === 'shorts' || o.top === 'dress', [c, d] = limb(.088 * Math.sqrt(B), .064, bare ? .05 : .062, bare ? .036 : .058, L1, L2, legM, bare ? skinM : legM); body.add(c, d)
    const foot = new THREE.Group(); foot.add(mesh(loft([[-.075, .047, .13, 0, .055, .3], [-.05, .05, .132, 0, .055, .3], [-.02, .043, .09, 0, .022], [.03, .042, .048, 0, -.006]], 12), shoeM), mesh(loft([[-.082, .05, .136, 0, .056, .3], [-.066, .05, .136, 0, .056, .3]], 12), mat({ color: '#d9d4c8' }))); body.add(foot)
    limbs[k] = { s, a, b, hand, c, d, foot }; if (k === 'R') { hand.phone = box(.062, .13, .016, '#15161b', [0, -.075, .03], [.1, 0, 0]); hand.add(hand.phone) }
  }
  const bs = mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: tex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) }), transparent: true, depthWrite: false }), [0, .012, 0], [-Math.PI / 2, 0, 0]); bs.castShadow = false; root.add(bs)
  const m4 = new THREE.Matrix4(), aim = (g, from, to, front) => { g.position.copy(from); const y = V().subVectors(from, to).normalize(), x = V().crossVectors(y, front).normalize(), z = V().crossVectors(x, y); g.quaternion.setFromRotationMatrix(m4.makeBasis(x, y, z)) }
  const ik = (g1, g2, a, b, l1, l2, pole) => { const d = V().subVectors(b, a), D = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); const end = a.clone().addScaledVector(d, D), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), r = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = a.clone().addScaledVector(d, k).addScaledVector(p, r); aim(g1, a, e, p.clone()); aim(g2, e, end, p.clone()); return [end, e] }
  let key = ''
  const face = (f) => { const q = { mood: f.mood || 'calm', mouth: Math.round(clamp(f.mouth || 0) * 4) / 4, blink: f.blink ? 1 : 0, look: [Math.round((f.look?.[0] || 0) * 4) / 4, Math.round((f.look?.[1] || 0) * 4) / 4] }, k = JSON.stringify([q, o.sweat]); if (k !== key) { key = k; cg.setTransform(1, 0, 0, 1, 0, 0); paintFace(cg, 512, 400, o, q); ft.needsUpdate = true } }
  // hand targets are in chest space: x + = his left, y 0 = hip, .47 = shoulder, .66 = chin, z + = forward
  const ACT = {
    idle: (t) => ({ L: [.27, -.03 + .008 * Math.sin(t * 2), .06], R: [-.27, -.03 + .008 * Math.sin(t * 2 + 1), .06] }),
    talk: (t) => ({ L: [.24, .2 + .09 * Math.sin(t * 5.2), .3], R: [-.26, .14 + .1 * Math.sin(t * 4.1 + 2), .28] }),
    point: () => ({ L: [.27, -.02, .06], R: [-.12, .44, .55] }), phone: () => ({ L: [.27, -.02, .06], R: [-.17, .6, .09], tilt: -.12, prop: 1 }),
    armsUp: (t) => ({ L: [.36, .93 + .03 * Math.sin(t * 14), .08], R: [-.36, .93 + .03 * Math.cos(t * 14), .08] }), hips: () => ({ L: [.2, .08, .06], R: [-.2, .08, .06], out: 1 }), crossed: () => ({ L: [-.1, .3, .22], R: [.1, .26, .25], out: .4 }),
    headGrab: () => ({ L: [.13, .74, .05], R: [-.13, .74, .05], out: 1 }), hold: () => ({ L: [.11, .22, .34], R: [-.11, .22, .34] }), show: () => ({ L: [.27, -.02, .06], R: [-.14, .5, .4] }), think: () => ({ L: [-.06, .18, .2], R: [-.05, .45, .2] }), shrug: () => ({ L: [.4, .24, .22], R: [-.4, .24, .22], out: .3, tilt: .14 }),
  }
  const P = { root, body, spine, neck, head, o, hands: { L: limbs.L.hand, R: limbs.R.hand }, ACT,
    facePos: () => { root.updateMatrixWorld(true); return head.localToWorld(V(0, .11, .08)) },
    // do, t, mood, mouth 0-1, blink, look [x, y], turn/nod/tilt (head), lean, twist, L/R (hand targets), walk/run (phase in steps), sit (seat height), crouch, hop
    pose(p = {}) {
      const t = p.t || 0, a = (ACT[p.do || 'idle'])(t), st = p.run ?? p.walk, moving = st != null, run = p.run != null, ph = (st || 0) * Math.PI, hip = (p.sit != null ? p.sit + .09 : .925) - (p.crouch || 0) - (run ? .05 : 0)
      const L = p.L || (moving && !p.do ? [.25, run ? .2 : .0, .05 - Math.sin(ph) * (run ? .32 : .2)] : a.L), R = p.R || (moving && !p.do ? [-.25, run ? .2 : .0, .05 + Math.sin(ph) * (run ? .32 : .2)] : a.R)
      body.position.y = (p.hop || 0) + hip + (moving ? Math.abs(Math.cos(ph)) * (run ? .06 : .025) : 0); spine.rotation.set((p.lean || 0) + (run ? .22 : 0) + .008 * Math.sin(t * 2), (p.twist || 0) + (moving ? Math.sin(ph) * .12 : 0), p.side || 0)
      neck.rotation.set((p.nod || 0) - (run ? .16 : 0) + (p.mouth || 0) * -.05, (p.turn || 0) + (p.do === 'talk' ? .05 * Math.sin(t * 3.1) : 0), (p.tilt || 0) + (a.tilt || 0))
      for (const k of ['L', 'R']) { const q = limbs[k], s = q.s, tg = k === 'L' ? L : R, out = p.out ?? a.out ?? 0
        const [w, e] = ik(q.a, q.b, V(s * sx, .452, -.01), V(tg[0] * (tg[1] < .3 && Math.abs(tg[0]) > .16 ? Math.max(1, B * .98) : 1), tg[1], tg[2] + (tg[1] < .45 && Math.abs(tg[0]) < .16 ? belly * 1.5 : 0)), A1, A2, V(s * (.45 + out * 1.6), -.55, -.8 + out * .5)); q.hand.position.copy(w); q.hand.quaternion.copy(q.b.quaternion); q.hand.rotateY(s * (p.palm ?? .5) * -1)
        const sg = k === 'L' ? 1 : -1, sw = Math.sin(ph) * sg, lift = Math.max(0, Math.cos(ph) * sg)
        const ft2 = p.sit != null ? V(s * .13, .085 - body.position.y, .46) : moving ? V(s * .085, .085 - body.position.y + lift * (run ? .3 : .13), sw * (run ? .42 : .3)) : V(s * (.11 + (p.wide || 0)), .085 - (hip) - 0, s * .03)
        const [an] = ik(q.c, q.d, V(s * .085, -.03, 0), ft2, L1, L2, V(s * .12, 0, 1)); q.foot.position.copy(an); q.foot.rotation.set(moving ? -sw * .35 + (run ? lift * .5 : 0) : 0, s * .16, 0) }
      limbs.R.hand.phone.visible = !!(p.phone ?? a.prop); face({ ...p, blink: p.blink ?? ((t + o.age * .37) % 3.3 < .12) }); bs.scale.setScalar(1 - clamp((p.hop || 0) * .6, 0, .7))
      return P
    } }
  P.pose({}); return P
}

// ---------- the world ----------
export const wall = (c, kind = 'stucco', rep = [1, 1], seed = 1) => mat({ map: tex(128, 128, (g, w, hh) => { g.fillStyle = css(c); g.fillRect(0, 0, w, hh)
  if (kind === 'brick') for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = shade(c, (h(x * 7 + y * 13) - .5) * .4); g.fillRect(x * 16 + (y % 2) * 8 + 1, y * 8 + 1, 14, 6) }
  if (kind === 'plank') for (let y = 0; y < 8; y++) { g.fillStyle = shade(c, (h(y + seed) - .5) * .25); g.fillRect(0, y * 16, w, 15); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y * 16 + 14, w, 2) }
  if (kind === 'tile') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? css(c) : shade(c, -.32); g.fillRect(x * 32, y * 32, 31, 31) }
  if (kind === 'wood') for (let x = 0; x < 6; x++) { g.fillStyle = shade(c, (h(x * 3 + seed) - .5) * .35); g.fillRect(x * 21.4, 0, 20.4, hh); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(30,12,0,.16)'; g.fillRect(x * 21.4 + h(i + x * 9) * 19, h(i * 3 + x) * hh, 1.5, 50) } }
  if (kind === 'asphalt') for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${h(i) > .5 ? '255,245,220' : '0,0,0'},.09)`; g.fillRect(h(i * 3) * w, h(i * 7) * hh, 2, 2) }
  if (kind === 'slab') { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke() }
  if (kind === 'wallpaper') for (let x = 0; x < 8; x++) { g.fillStyle = shade(c, x % 2 ? -.12 : .06); g.fillRect(x * 16, 0, 16, hh); g.fillStyle = shade(c, .28); for (let y = 0; y < 4; y++) { g.beginPath(); g.arc(x * 16 + 8, y * 32 + (x % 2) * 16 + 8, 3, 0, TAU); g.fill() } }
  grime(g, w, hh, 260, .1, seed); if (kind === 'stucco' || kind === 'brick') { const q = g.createLinearGradient(0, 0, 0, hh); q.addColorStop(0, 'rgba(0,0,0,.18)'); q.addColorStop(.12, 'rgba(0,0,0,0)'); q.addColorStop(.8, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(40,20,0,.35)'); g.fillStyle = q; g.fillRect(0, 0, w, hh) } }, { repeat: rep }) })
export function sign(text, { w = 2.4, hh = .6, bg = '#b3261e', fg = '#ffe9a8', glow = .25, font = 'Impact, "Arial Black", sans-serif' } = {}) { const t = tex(256, Math.round(256 * hh / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * .62; g.font = `${s}px ${font}`; const k = Math.min(1, (W - 28) / g.measureText(text).width); g.font = `${s * k}px ${font}`; g.fillText(text, W / 2, H / 2 + 2); grime(g, W, H, 120, .12, 5) }); return mesh(new THREE.BoxGeometry(w, hh, .08), mat({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow })) }
export function building({ w = 7, hh = 6, d = 6, color = '#d8a877', kind = 'stucco', floors = 2, shop, seed = 1, lit = .3 } = {}) {
  const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(w, hh, d), wall(color, kind, [w / 4, hh / 4], seed), [0, hh / 2, 0]))
  g.add(box(w + .3, .28, d + .3, shade(color, -.3), [0, hh, 0]), box(w + .12, .4, d + .12, shade(color, -.42), [0, .2, 0]))
  const wt = tex(64, 64, (c) => { const q = c.createLinearGradient(0, 0, 40, 64); q.addColorStop(0, '#8fb4c9'); q.addColorStop(.5, '#33475a'); q.addColorStop(1, '#141e2b'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(240,225,200,.55)'; c.fillRect(0, 0, 64, 18 + h(seed) * 20); c.fillStyle = '#e8e0cf'; c.fillRect(30, 0, 4, 64); c.fillRect(0, 30, 64, 3) }), wm = mat({ map: wt }), wl = mat({ map: wt, emissive: '#ffb04a', emissiveIntensity: .5 })
  for (let f = shop ? 1 : 0; f < floors; f++) for (let i = 0, n = Math.max(1, Math.floor(w / 2.1)); i < n; i++) { const x = (i - (n - 1) / 2) * 2.1, y = 1.65 + f * (hh / floors), k = h(seed * 9 + f * 5 + i) < lit; if (!f && i === n >> 1) { g.add(box(1.05, 2.15, .12, shade(color, -.55), [x, 1.07, d / 2 + .03]), box(1.3, .12, .8, '#8f887a', [x, .08, d / 2 + .4])); continue }
    g.add(box(1.2, 1.3, .08, '#efe6d3', [x, y, d / 2 + .02]), box(1.02, 1.12, .1, k ? wl : wm, [x, y, d / 2 + .035]), box(1.35, .1, .24, shade(color, -.25), [x, y - .7, d / 2 + .1])); if (h(seed + f * 3 + i * 7) > .72) g.add(box(.72, .46, .42, '#c9c4b6', [x, y - .42, d / 2 + .24])) }
  if (shop) { const s = sign(shop.name || 'SHOP', { w: w * .8, hh: .8, bg: shop.bg || '#1f6b3a', fg: shop.fg, glow: .45 }); s.position.set(0, 3.0, d / 2 + .1); g.add(s)
    const aw = tex(64, 16, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f2ead6' : (shop.bg || '#1f6b3a'); c.fillRect(i * 16, 0, 16, 16) } }, { repeat: [w / 3, 1] }); g.add(mesh(new THREE.BoxGeometry(w * .9, .05, 1.2), mat({ map: aw }), [0, 2.42, d / 2 + .55], [.32, 0, 0]))
    const st = tex(128, 96, (c) => { const q = c.createLinearGradient(0, 0, 0, 96); q.addColorStop(0, '#e9c98a'); q.addColorStop(1, '#8a5f38'); c.fillStyle = q; c.fillRect(0, 0, 128, 96); const C = ['#b8362c', '#2f6fa8', '#3f8a4a', '#e8e0cc', '#7d4a92', '#d8872a']; for (let r = 0; r < 3; r++) { c.fillStyle = '#5a3c22'; c.fillRect(0, 28 + r * 30, 128, 4); for (let i = 0; i < 12; i++) { c.fillStyle = C[Math.floor(h(i + r * 13 + seed) * 6)]; const q2 = 9 + h(i * 3 + r) * 12; c.fillRect(i * 10.6 + 1, 28 + r * 30 - q2, 8.6, q2) } } c.fillStyle = 'rgba(200,225,255,.2)'; c.beginPath(); c.moveTo(20, 0); c.lineTo(52, 0); c.lineTo(14, 96); c.lineTo(-18, 96); c.fill(); c.strokeStyle = '#efe6d3'; c.lineWidth = 5; c.strokeRect(0, 0, 128, 96) }), sm = mat({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: .38 }); g.add(box(w * .36, 1.6, .1, sm, [-w * .24, 1.25, d / 2 + .03]), box(w * .3, 1.6, .1, sm, [w * .28, 1.25, d / 2 + .03]), box(1.1, 2.1, .1, '#3a2b22', [w * .02, 1.05, d / 2 + .04]), box(.85, 1.5, .12, wm, [w * .02, 1.25, d / 2 + .05])) }
  return g }
export function palm(hh = 6, seed = 1) { const g = new THREE.Group(), t = tex(32, 128, (c) => { c.fillStyle = '#7a5b3c'; c.fillRect(0, 0, 32, 128); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#5d4229' : '#94744f'; c.fillRect(0, i * 8, 32, 4) } }); const b = h(seed) * .8 - .4
  g.add(mesh(loft([0, .25, .5, .75, 1].map((k) => [k * hh, .17 - k * .07, .17 - k * .07, b * k * k, 0]), 8), mat({ map: t })))
  const lf = tex(128, 32, (c) => { c.clearRect(0, 0, 128, 32); c.strokeStyle = '#3c6b2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 16); c.lineTo(126, 16); c.stroke(); for (let i = 0; i < 40; i++) { c.strokeStyle = h(i) > .5 ? '#4f8a34' : '#2d5722'; const x = i * 3.2, l = 15 * Math.sin(Math.min(1, (i + 5) / 42) * 3); c.lineWidth = 2.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x + 9, 16 + s * l); c.stroke() } } }), lm = mat({ map: lf, alphaTest: .4, side: THREE.DoubleSide })
  for (let i = 0; i < 11; i++) { const q = new THREE.PlaneGeometry(2.5, .75, 4, 1).translate(1.25, 0, 0), p = q.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, .32 * Math.sin(p.getX(j) * 1.1) - .22 * p.getX(j) * p.getX(j) * (.8 + h(i + seed) * .5)); q.computeVertexNormals(); const e = mesh(q, lm); e.rotation.set(-Math.PI / 2, 0, i / 11 * TAU + h(i) * .4); e.position.set(b, hh, 0); e.receiveShadow = false; g.add(e) } return g }
export function car(color = '#8c2f2a', { taxi } = {}) { const g = new THREE.Group(), m = new THREE.MeshPhongMaterial({ color, shininess: 60, specular: '#998877' }), gl = new THREE.MeshPhongMaterial({ color: '#1d2a36', shininess: 120, specular: '#cfe4ff' }), dk = mat({ color: '#17130f' })
  const prof = (pts, w, mm, ins = .1) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return mesh(new THREE.ExtrudeGeometry(s, { depth: w - ins * 2, bevelEnabled: true, bevelSize: ins * .5, bevelThickness: ins, bevelSegments: 2 }).translate(0, 0, -(w - ins * 2) / 2), mm) }
  g.add(prof([[-2.15, .35], [2.1, .35], [2.2, .72], [2.0, .86], [.95, .95], [-1.45, .97], [-2.15, .9]], 1.75, m, .1), prof([[-1.35, .95], [.9, .95], [.28, 1.42], [-.95, 1.44]], 1.5, gl, .08), prof([[-1.0, 1.41], [.32, 1.39], [.24, 1.46], [-.93, 1.48]], 1.5, m, .06))
  for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(.34, .34, .2, 14), dk, [x, .34, s * .82], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.19, .19, .22, 10), new THREE.MeshPhongMaterial({ color: '#b9b4a8', shininess: 80 }), [x, .34, s * .82], [Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) g.add(box(.06, .15, .34, mat({ color: '#fff3c4', emissive: '#ffdd88', emissiveIntensity: .8 }), [2.2, .69, s * .58]), box(.06, .14, .32, mat({ color: '#c8231a', emissive: '#c8231a', emissiveIntensity: .6 }), [-2.2, .75, s * .6])); g.add(box(.12, .13, 1.7, '#a9a498', [2.2, .43, 0]), box(.12, .13, 1.7, '#a9a498', [-2.2, .45, 0])); if (taxi) { const s = sign('TAXI', { w: .6, hh: .2, bg: '#ffd84a', fg: '#1a1208', glow: .6 }); s.position.set(-.3, 1.56, 0); s.rotation.y = Math.PI / 2; g.add(s) } return g }
// a whole street along x: road at z = 0, houses behind at z = -9 (front) and across the road at z = +12; add your own things on top
export function street({ seed = 1, shopName = 'QUICK SHOP', palms = true } = {}) { const g = new THREE.Group()
  const rd = tex(128, 128, (c) => { c.fillStyle = '#4b4742'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(${h(i) > .5 ? '255,240,215' : '0,0,0'},.1)`; c.fillRect(h(i * 3) * 128, h(i * 7) * 128, 2, 2) } c.fillStyle = '#d8b54a'; c.fillRect(8, 61, 70, 5); c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(20, 0); c.lineTo(34, 40); c.lineTo(28, 80); c.lineTo(50, 128); c.stroke() }, { repeat: [14, 1] })
  g.add(mesh(new THREE.PlaneGeometry(90, 7), mat({ map: rd }), [0, 0, 0], [-Math.PI / 2, 0, 0]), mesh(new THREE.PlaneGeometry(240, 240), wall('#8d7a56', 'asphalt', [40, 40]), [0, -.04, 0], [-Math.PI / 2, 0, 0]))
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(90, .16, 3.2), wall('#a59a86', 'slab', [44, 1.6]), [0, .06, s * 5.1]), box(90, .18, .16, '#c9beaa', [0, .07, s * 3.5]))
  const C = ['#d9a066', '#c96f4a', '#e3c78f', '#8fa88a', '#b9806a', '#cdb6a0', '#7f93a8'], K = ['stucco', 'brick', 'plank', 'stucco']
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { const n = i * 3 + s + seed * 7, mid = i === 0 && s < 0, b = building({ w: 7.2, hh: mid ? 5.6 : 4.6 + h(n) * 4.4, floors: 2, color: C[Math.floor(h(n * 3) * C.length)], kind: K[Math.floor(h(n * 5) * 4)], shop: mid ? { name: shopName } : h(n * 11) > .74 ? { name: ['LAUNDRY', 'BARBER', 'BAKERY', 'PHONES', 'DENTIST'][Math.floor(h(n * 13) * 5)], bg: ['#24507e', '#8a2424', '#c0671e'][Math.floor(h(n * 17) * 3)] } : null, seed: Math.abs(n) + 1 }); b.position.set(i * 7.9, 0, s * 9.8); if (s > 0) b.rotation.y = Math.PI; g.add(b) }
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { const x = i * 7.9 + 3.9, z = s * 4.1; if (palms && (i + s) % 2) { const p = palm(5 + h(i * 3 + s) * 2.4, i * 5 + s + 20); p.position.set(x, 0, z); g.add(p) } else { g.add(mesh(new THREE.CylinderGeometry(.06, .09, 5.4, 7), mat({ color: '#4d4a45' }), [x, 2.7, z]), box(1.3, .08, .1, '#4d4a45', [x, 5.4, z - s * .6], [0, Math.PI / 2, 0]), box(.22, .09, .55, mat({ color: '#fff0c0', emissive: '#ffd890', emissiveIntensity: 1 }), [x, 5.34, z - s * 1.2])) } }
  for (let i = -4; i <= 4; i++) { const w = new THREE.CatmullRomCurve3([V(i * 7.9 - 4, 5.9, -4.3), V(i * 7.9, 5.35, -4.3), V(i * 7.9 + 4, 5.9, -4.3)]); g.add(mesh(new THREE.TubeGeometry(w, 8, .015, 4), mat({ color: '#1c1815' }))) }
  const cc = ['#7e2b27', '#2f5a6e', '#c9b48a', '#3e4a35', '#d0c8ba']; for (let i = 0; i < 7; i++) { const c = car(cc[i % 5]); c.position.set(-25 + i * 8.3 + h(i) * 1.6, 0, i % 2 ? 2.6 : -2.6); if (Math.abs(c.position.x) < 3.4) c.position.x += 6; c.rotation.y = i % 2 ? Math.PI : 0; g.add(c) }
  for (let i = 0; i < 16; i++) { const x = -34 + i * 4.4 + h(i) * 2, z = (i % 2 ? 1 : -1) * 6.1; if (Math.abs(x) < 1.4) continue; const k = i % 4; g.add(k === 0 ? mesh(loft([[0, .25, .25], [.75, .29, .29], [.8, .31, .31]], 10), mat({ color: '#5a6157' }), [x, .14, z]) : k === 1 ? mesh(loft([[0, .16, .16], [.5, .13, .13], [.55, .17, .17], [.7, .1, .1]], 8), mat({ color: '#c23a22' }), [x, .14, z - Math.sign(z) * 1.6]) : k === 2 ? box(.6, .42, .5, '#a47a4a', [x, .35, z], [0, h(i) * 2, 0]) : box(1.7, .1, .45, '#7a5232', [x, .58, z])) }
  return g }
// a room: open at the front (+z). floor/walls + skirting; add furniture with box(), shelves(), etc.
export function room({ w = 6, d = 5, hh = 2.8, wallColor = '#d9c79a', wallKind = 'wallpaper', floorColor = '#a9713f', floorKind = 'wood', window: win = true } = {}) { const g = new THREE.Group(), wm = (r) => wall(wallColor, wallKind, r)
  g.add(mesh(new THREE.PlaneGeometry(w, d), wall(floorColor, floorKind, [w / 1.6, d / 1.6]), [0, 0, 0], [-Math.PI / 2, 0, 0]), box(w, hh, .1, wm([w / 1.4, hh / 1.4]), [0, hh / 2, -d / 2]), box(.1, hh, d, wm([d / 1.4, hh / 1.4]), [-w / 2, hh / 2, 0]), box(.1, hh, d, wm([d / 1.4, hh / 1.4]), [w / 2, hh / 2, 0]), mesh(new THREE.PlaneGeometry(w, d), mat({ color: '#cfc4ad' }), [0, hh, 0], [Math.PI / 2, 0, 0]))
  g.children[4].castShadow = false; g.add(box(w, .14, .06, '#efe6d3', [0, .07, -d / 2 + .07]), box(.06, .14, d, '#efe6d3', [-w / 2 + .07, .07, 0]), box(.06, .14, d, '#efe6d3', [w / 2 - .07, .07, 0]))
  if (win) { const t = tex(64, 64, (c) => { const q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#ffd694'); q.addColorStop(1, '#ff9a52'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); c.fillStyle = '#b8653a'; for (let i = 0; i < 6; i++) c.fillRect(i * 11, 44 - h(i) * 16, 10, 40) }); g.add(box(1.5, 1.25, .08, '#efe6d3', [w * .18, 1.6, -d / 2 + .06]), mesh(new THREE.PlaneGeometry(1.32, 1.07), new THREE.MeshBasicMaterial({ map: t }), [w * .18, 1.6, -d / 2 + .11]), box(.05, 1.1, .1, '#efe6d3', [w * .18, 1.6, -d / 2 + .08]), box(1.7, .06, .24, '#efe6d3', [w * .18, .95, -d / 2 + .14])); for (const s of [-1, 1]) g.add(mesh(loft([[.7, .23, .05, 0, 0], [1.5, .21, .06], [2.4, .24, .05]], 10), wall('#a8443a', 'wood', [1, 1]), [w * .18 + s * .88, 0, -d / 2 + .17])) }
  return g }
// shelves full of made-up products (shop, kitchen, garage)
export function shelves({ w = 3, hh = 2, rows = 4, seed = 1, frame = '#8a8578', cans = true } = {}) { const g = new THREE.Group(); g.add(box(w, hh, .06, shade(frame, -.35), [0, hh / 2, -.2])); const N = ['OATS', 'BEANS', 'SOAP', 'RICE', 'FIZZ', 'TEA', 'SNAX', 'JAM'], C = ['#c8372d', '#e0a92e', '#2f6fa8', '#3f8a4a', '#e8e0cc', '#7d4a92', '#d8672a']
  const M = N.map((n, i) => mat({ map: tex(64, 64, (c) => { c.fillStyle = C[(i + seed) % 7]; c.fillRect(0, 0, 64, 64); c.fillStyle = C[(i + 4 + seed) % 7]; c.beginPath(); c.arc(32, 26, 19, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = '900 17px Impact'; c.textAlign = 'center'; c.fillText(n, 32, 33); c.fillRect(8, 50, 48, 4) }) }))
  for (let r = 0; r < rows; r++) { const y = .1 + r * (hh - .15) / rows; g.add(box(w, .04, .42, frame, [0, y, 0]), box(w, .07, .02, '#e8dfae', [0, y - .01, .215])); let x = -w / 2 + .1; let i = 0; while (x < w / 2 - .1) { const n = seed * 31 + r * 17 + i++, q = .12 + h(n) * .12, t = Math.min((hh / rows) * .72, .18 + h(n * 3) * .22), m = M[Math.floor(h((n >> 1) * 5) * 8)]; if (h(n * 7) > .06) g.add(cans && h((n >> 1) * 9) > .55 ? mesh(new THREE.CylinderGeometry(q / 2.1, q / 2.1, t * .7, 9), m, [x + q / 2, y + .02 + t * .35, .08]) : box(q * .92, t, .2, m, [x + q / 2, y + .02 + t / 2, .06])); x += q + .012 } } return g }

// ---------- light, fog, sky per mood ----------
export const MOOD = {
  sunset: { sky: ['#4a4f8c', '#e8875a', '#ffd28a'], sun: '#ffc27a', sunI: 3.6, amb: '#a9a2dc', ground: '#b98a5c', ambI: 2.3, fog: '#eba066', near: 14, far: 85, dir: [-.75, .5, .55], tint: [1.03, 1, .92], glow: .24 },
  noon: { sky: ['#3f86d0', '#8fc4e8', '#e3efe6'], sun: '#fff0cc', sunI: 3.5, amb: '#b4cdf0', ground: '#a08a60', ambI: 1.7, fog: '#cfe0e0', near: 20, far: 110, dir: [-.45, .9, .5], tint: [1.04, 1.02, .92], glow: .24 },
  night: { sky: ['#070b22', '#1b2150', '#5b3b66'], sun: '#9db8ff', sunI: 2.6, amb: '#6f80d8', ground: '#5a4660', ambI: 2.3, fog: '#251f48', near: 8, far: 55, dir: [.6, .8, -.3], tint: [.94, .98, 1.12], glow: .36 },
  inside: { sky: ['#5a4030', '#5a4030', '#5a4030'], sun: '#ffd9a0', sunI: 2.9, amb: '#d8c0a8', ground: '#8a5a34', ambI: 1.9, fog: '#6a4a34', near: 12, far: 40, dir: [.6, .75, .75], tint: [1.06, 1, .88], glow: .26 },
  shop: { sky: ['#dfe8d8', '#dfe8d8', '#dfe8d8'], sun: '#f4ffe8', sunI: 2.6, amb: '#d4e4d8', ground: '#8f9a84', ambI: 1.7, fog: '#cdd8c4', near: 10, far: 40, dir: [.35, 1, .6], tint: [.98, 1.05, .93], glow: .3 },
}
export function game({ mood = 'sunset', w = 1080, hh = 1920, res = .5, fov = 45 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(w, hh); renderer.setPixelRatio(1); document.body.style.cssText = 'margin:0;background:#000;overflow:hidden'; renderer.domElement.style.cssText = 'position:absolute;left:0;top:0'; document.body.append(renderer.domElement)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping
  const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; cv.style.cssText = 'position:absolute;left:0;top:0'; document.body.append(cv); const g = cv.getContext('2d')
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, w / hh, .05, 400), sun = new THREE.DirectionalLight(), amb = new THREE.HemisphereLight(), rim = new THREE.DirectionalLight('#ffffff', 1), target = new THREE.Object3D(); scene.add(sun, amb, rim, target); sun.target = target; rim.target = target
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 2; const sc = sun.shadow.camera; sc.left = sc.bottom = -13; sc.right = sc.top = 13; sc.far = 80
  const skyC = document.createElement('canvas'); skyC.width = 256; skyC.height = 256; const skyT = new THREE.CanvasTexture(skyC); skyT.colorSpace = THREE.SRGBColorSpace; const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -1; scene.add(dome)
  let M = MOOD[mood]
  const setMood = (n) => { M = typeof n === 'string' ? MOOD[n] : { ...MOOD.sunset, ...n }; sun.color.set(M.sun); sun.intensity = M.sunI; amb.color.set(M.amb); amb.groundColor.set(M.ground); amb.intensity = M.ambI; scene.fog = new THREE.Fog(M.fog, M.near, M.far)
    const c = skyC.getContext('2d'), q = c.createLinearGradient(0, 20, 0, 132); q.addColorStop(0, M.sky[0]); q.addColorStop(.72, M.sky[1]); q.addColorStop(1, M.sky[2]); c.fillStyle = q; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,235,215,${.05 + h(i) * .12})`; c.beginPath(); c.ellipse(h(i * 3) * 256, 62 + h(i * 5) * 52, 8 + h(i * 7) * 26, 1.5 + h(i * 9) * 3.4, 0, 0, TAU); c.fill() } skyT.needsUpdate = true }
  const mk = (a, b, t = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(a, b, { type: t }), W = Math.round(w * res), H = Math.round(hh * res), A = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), B1 = mk(W >> 2, H >> 2), B2 = mk(W >> 2, H >> 2)
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', sh = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false })
  const blur = sh('uniform sampler2D a; uniform vec2 d; uniform float cut; void main(){ vec3 c = vec3(0.); float n = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i*i) / 22.); vec3 q = texture2D(a, u + d * float(i)).rgb; q = max(q - cut, 0.) ; c += min(q, 2.) * k; n += k; } gl_FragColor = vec4(c / n, 1.); }', { a: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } })
  const out = sh(`uniform sampler2D a, b; uniform vec3 tint; uniform vec2 sz; uniform float glow, time, scan, fade, sat;
    float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){ vec2 px = 1. / sz; vec3 c = texture2D(a, u).rgb * .8 + (texture2D(a, u + vec2(px.x * .8, 0.)).rgb + texture2D(a, u - vec2(px.x * .8, 0.)).rgb) * .1;
      c += texture2D(b, u).rgb * glow * 2.2; c *= tint; c = c / (1. + max(c - .75, 0.) * .55);
      c = pow(max(c, 0.), vec3(1. / 2.2)); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat); c = mix(c, c * c * (3. - 2. * c), .42);
      vec2 g = floor(u * sz); float di = (mod(g.x + g.y * 2., 4.) / 4. - .375) / 44.; c = floor((c + di) * 44. + .5) / 44.;
      c *= 1. - scan * step(1., mod(gl_FragCoord.y, 4.) - 1.) ; vec2 q = u - .5; c *= 1. - .55 * dot(q, q); c += (hh(g) - .5) * .018; gl_FragColor = vec4(c * fade, 1.); }`,
  { a: { value: A.texture }, b: { value: B2.texture }, tint: { value: V(1, 1, 1) }, sz: { value: new THREE.Vector2(W, H) }, glow: { value: .3 }, time: { value: 0 }, scan: { value: .045 }, fade: { value: 1 }, sat: { value: 1.18 } })
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc) }
  // ---------- HUD: call these every frame, before render() is fine; the canvas is cleared by hud.clear()
  const F = 'Impact, "Arial Black", sans-serif', O = (s, x, y, size, fill = '#fff', al = 'center', lw = .16, font = F) => { g.font = `${size}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0a0705'; g.lineWidth = size * lw * 1.6; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y) }
  const hud = { g, text: O, clear: () => g.clearRect(0, 0, w, hh),
    // caption: words = [{ w, key }], yellow keyword, 2-4 words. y 1330 is the safe place under a face
    caption(words, y = 1330, size = 92) { if (!words?.length) return; g.font = `${size}px ${F}`; const sp = size * .27, ws = words.map((q) => g.measureText(q.w).width); const rows = [[]]; let acc = 0; words.forEach((q, i) => { if (acc + ws[i] > 860 && rows.at(-1).length) { rows.push([]); acc = 0 } rows.at(-1).push(i); acc += ws[i] + sp }); rows.forEach((r, j) => { let x = w / 2 - (r.reduce((s, i) => s + ws[i], 0) + sp * (r.length - 1)) / 2; for (const i of r) { O(words[i].w, x, y + j * size * 1.16, size, words[i].key ? '#ffd23a' : '#fff', 'left'); x += ws[i] + sp } }) },
    // status corner: clock, money, a bar with your own label ("MUM'S PATIENCE")
    status({ clock = '17:42', money = 5, bar = 1, label = 'HEALTH', color = '#c8322a' } = {}) { O(clock, 990, 210, 62, '#e9e2cf', 'right'); O('$' + String(Math.max(0, Math.round(money))).padStart(8, '0'), 990, 282, 62, '#5fae5a', 'right'); g.fillStyle = '#0a0705'; g.fillRect(690, 322, 304, 34); g.fillStyle = shade(color, -.55); g.fillRect(696, 328, 292, 22); g.fillStyle = color; g.fillRect(696, 328, 292 * clamp(bar), 22); O(label, 990, 380, 34, '#e9e2cf', 'right') },
    // round map: blips = [{ x, y (-1..1), color, big }], turn in radians
    map({ turn = 0, blips = [], x = 205, y = 1690, r = 122 } = {}) { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#6f7a56'; g.fill(); g.save(); g.clip(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#2c2a28'; for (const k of [-190, -20, 150]) { g.fillRect(-300, k, 600, 40); g.fillRect(k, -300, 40, 600) } g.fillStyle = '#a99c7e'; for (let i = 0; i < 26; i++) g.fillRect(-180 + (i % 6) * 62, -180 + Math.floor(i / 6) * 74, 30, 30); g.restore(); g.lineWidth = 12; g.strokeStyle = '#0a0705'; g.stroke(); for (const b of blips) { g.fillStyle = b.color || '#ffd23a'; g.strokeStyle = '#0a0705'; g.lineWidth = 5; const q = b.big ? 17 : 12, bx = x + b.x * r, by = y + b.y * r; g.beginPath(); g.rect(bx - q, by - q, q * 2, q * 2); g.fill(); g.stroke() } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 13, y + 14); g.lineTo(x, y + 6); g.lineTo(x - 13, y + 14); g.fill(); g.restore() },
    // mission name (bottom right, tilts in), k 0-1 = how far it has faded in
    mission(name, k = 1) { g.save(); g.globalAlpha = ease(k); g.translate(1000 + (1 - ease(k)) * 220, 1560); g.rotate(-.05); O(name, 0, 0, 96, '#e5a23a', 'right'); g.restore() },
    // black box, top left: what to do now
    objective(s, k = 1) { g.save(); g.globalAlpha = clamp(k); g.font = `40px "Arial Black", ${F}`; const L = s.split('|'), W2 = Math.max(...L.map((q) => g.measureText(q).width)) + 56; g.fillStyle = 'rgba(8,6,5,.78)'; g.fillRect(60, 180, W2, 34 + L.length * 54); g.textAlign = 'left'; g.textBaseline = 'middle'; L.forEach((q, i) => { g.fillStyle = q.startsWith('*') ? '#ffd23a' : '#efe9dc'; g.fillText(q.replace(/^\*/, ''), 88, 225 + i * 54) }); g.restore() },
    // big banner in the middle: MISSION PASSED / FAILED + a smaller line
    banner(a, b = '', k = 1, color = '#e5a23a', y = 900) { g.save(); g.translate(w / 2, y); const s = 1 + (1 - ease(k)) * .6; g.scale(s, s); g.globalAlpha = clamp(k * 1.4); O(a, 0, 0, Math.min(170, 1750 / a.length), color); if (b) O(b, 0, 130, 74, '#f3ecdc'); g.restore() },
    // dialogue menu: options, index of the chosen one
    choice(opts, on = 0, k = 1) { g.save(); g.globalAlpha = clamp(k); opts.forEach((q, i) => { const y = 1430 + i * 104; g.fillStyle = i === on ? 'rgba(229,162,58,.94)' : 'rgba(8,6,5,.78)'; g.fillRect(150, y - 42, 780, 86); g.fillStyle = i === on ? '#160d04' : '#efe9dc'; g.font = `46px "Arial Black", ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText((i === on ? '▶ ' : '   ') + q, 176, y + 2) }); g.restore() } }
  setMood(mood)
  return { renderer, scene, camera, sun, amb, rim, hud, setMood, look: { sat: (v) => { out.uniforms.sat.value = v }, fade: (v) => { out.uniforms.fade.value = v }, scan: (v) => { out.uniforms.scan.value = v } },
    cam(p, l, f = 45, roll = 0) { camera.position.set(...p); camera.fov = f; camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(...l); camera.updateProjectionMatrix(); dome.position.copy(camera.position); target.position.set(...l); const d = V(...M.dir).normalize(); sun.position.copy(target.position).addScaledVector(d, 34); const v = V(p[0] - l[0], 0, p[2] - l[2]).normalize(); rim.position.copy(target.position).add(V(-v.x * 6 + v.z * 5, 4.5, -v.z * 6 - v.x * 5)); rim.color.set(M.sky[2]); rim.intensity = 1.7 },
    render(t = 0) { out.uniforms.time.value = Math.floor(t * 30) % 97; out.uniforms.tint.value.set(...M.tint); out.uniforms.glow.value = M.glow; renderer.setRenderTarget(A); renderer.render(scene, camera); blur.uniforms.a.value = A.texture; blur.uniforms.cut.value = .55; blur.uniforms.d.value.set(1 / (W >> 2), 0); pass(blur, B1); blur.uniforms.a.value = B1.texture; blur.uniforms.cut.value = 0; blur.uniforms.d.value.set(0, 1 / (H >> 2)); pass(blur, B2); pass(out, null) } }
}
