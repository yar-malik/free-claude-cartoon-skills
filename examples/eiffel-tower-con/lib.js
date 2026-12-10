// lib.js: ink-and-colour drawing toolkit (seeded, no Math.random)
const W = 1080, H = 1920, INK = '#17110c'
const MAIN = document.getElementById('c')
const mainCtx = MAIN.getContext('2d')
let ctx = mainCtx
let T = 0, STEP = 0, SID = 0, FRAME = 0

function hash(n) { n = (n | 0) ^ 0x5bd1e995; n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); n ^= n >>> 15; return (n >>> 0) / 4294967296 }
const h2 = (a, b) => hash(Math.imul(a | 0, 7919) + Math.imul(b | 0, 104729) + 17)
const lerp = (a, b, p) => a + (b - a) * p
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (p) => (p = clamp(p), p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)
const easeOut = (p) => 1 - Math.pow(1 - clamp(p), 3)
const smoothstep = (a, b, x) => { const p = clamp((x - a) / (b - a)); return p * p * (3 - 2 * p) }

// current drawing scale (so outlines stay readable at any zoom)
function curScale() { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1 }
function LW(px) { const s = curScale(); return (px * Math.min(1, Math.max(0.5, s))) / s }

// jitter: lines "boil" ~6 times a second
function jpts(pts, amp = 1.5) {
  const id = ++SID, s = curScale(), a = (amp * Math.min(1.4, Math.max(0.6, s))) / s
  return pts.map(([x, y], i) => [x + (h2(id * 31 + i, STEP) - 0.5) * 2 * a, y + (h2(id * 31 + i + 977, STEP) - 0.5) * 2 * a])
}
function smoothPath(p, closed = true) {
  const n = p.length
  if (!closed) {
    ctx.moveTo(p[0][0], p[0][1])
    for (let i = 1; i < n - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my) }
    ctx.lineTo(p[n - 1][0], p[n - 1][1]); return
  }
  const m0 = [(p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2]
  ctx.moveTo(m0[0], m0[1])
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }
  ctx.closePath()
}
function polyPath(p, closed = true) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); if (closed) ctx.closePath() }

// THE shape: fill, pattern, one hard cel shadow (+hatching), highlight, ink outline
function S(pts, o = {}) {
  const p = jpts(pts, o.jit ?? 1.5)
  const path = (dx = 0, dy = 0) => { const q = dx || dy ? p.map(([x, y]) => [x + dx, y + dy]) : p; o.sharp ? polyPath(q, !o.open) : smoothPath(q, !o.open) }
  ctx.save()
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  if (o.fill && !o.open) { ctx.beginPath(); path(); ctx.fillStyle = o.fill; ctx.fill() }
  if (o.pattern && !o.open) { ctx.save(); ctx.beginPath(); path(); ctx.clip(); o.pattern(); ctx.restore() }
  if (o.shade && !o.open) {
    const [dx, dy] = o.sd || [-22, -16]
    ctx.save(); ctx.beginPath(); path(); ctx.clip()
    ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); path(dx, dy)
    ctx.fillStyle = o.shade; ctx.fill('evenodd')
    if (o.hatch !== false) { ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); path(dx, dy); ctx.clip('evenodd'); hatchAll(o.hatchSp || 16, o.hatchCol || 'rgba(20,10,5,0.35)') }
    ctx.restore()
  }
  if (o.hl) { const [x, y, rx, ry] = o.hl; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.5, 0, 7); ctx.fillStyle = o.hlCol || 'rgba(255,250,235,0.75)'; ctx.fill() }
  if (o.lw !== 0) { ctx.beginPath(); path(); ctx.lineWidth = LW(o.lw ?? 10); ctx.strokeStyle = o.ink || INK; ctx.stroke() }
  ctx.restore()
}
function hatchAll(sp, col) {
  const s = curScale(), step = sp / s * Math.min(1, Math.max(0.5, s)) * 1.0
  ctx.strokeStyle = col; ctx.lineWidth = LW(2.5)
  ctx.beginPath()
  const m = ctx.getTransform().inverse()
  // cover the screen in local coords
  const pts = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f])
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  for (let x = x0 - (y1 - y0); x < x1; x += step) { ctx.moveTo(x, y0); ctx.lineTo(x + (y1 - y0), y1) }
  ctx.stroke()
}
// line (open stroke, jittered)
function L(pts, px = 4, col = INK, smooth = true) {
  const p = jpts(pts, 1.2)
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  ctx.beginPath(); smooth ? smoothPath(p, false) : polyPath(p, false)
  ctx.lineWidth = LW(px); ctx.strokeStyle = col; ctx.stroke(); ctx.restore()
}
// limb: ink tube with colour inside (width in local units)
function limb(pts, w, col, outline = 10) {
  const p = jpts(pts, 1.2)
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  ctx.beginPath(); smoothPath(p, false); ctx.lineWidth = w + LW(outline) * 2; ctx.strokeStyle = INK; ctx.stroke()
  ctx.beginPath(); smoothPath(p, false); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke()
  ctx.restore()
}
// point helpers
function E(cx, cy, rx, ry, n = 16, rot = 0) { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; const x = Math.cos(t) * rx, y = Math.sin(t) * ry; a.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]) } return a }
function R(x, y, w, h) { return [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]] }
function circleFill(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill() }
function glow(x, y, r, col, a = 1) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore() }
// patterns (call inside a clip)
function stripes(x0, x1, y0, y1, sp, col, lw = 3) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let x = x0; x < x1; x += sp) { ctx.moveTo(x, y0); ctx.lineTo(x, y1) } ctx.stroke() }
function checks(x0, x1, y0, y1, sp, col, lw = 4) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let x = x0; x < x1; x += sp) { ctx.moveTo(x, y0); ctx.lineTo(x, y1) } for (let y = y0; y < y1; y += sp) { ctx.moveTo(x0, y); ctx.lineTo(x1, y) } ctx.stroke() }
function dots(x0, x1, y0, y1, sp, r, col) { ctx.fillStyle = col; for (let y = y0, k = 0; y < y1; y += sp, k++) for (let x = x0 + (k % 2) * sp / 2; x < x1; x += sp) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() } }
function diamonds(x0, x1, y0, y1, sp, s, col) { ctx.fillStyle = col; for (let y = y0, k = 0; y < y1; y += sp, k++) for (let x = x0 + (k % 2) * sp / 2; x < x1; x += sp) { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.6, y); ctx.fill() } }
function squiggles(x, y, w, rows, gap, col = 'rgba(40,30,20,0.55)', seed = 1) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, gap * 0.22); ctx.lineCap = 'round'; for (let r = 0; r < rows; r++) { let cx = x; const len = w * (r === rows - 1 ? 0.55 : 0.85 + 0.15 * h2(seed, r)); ctx.beginPath(); ctx.moveTo(cx, y + r * gap); while (cx < x + len) { const seg = 18 + 50 * h2(seed * 7 + r, cx | 0); ctx.lineTo(Math.min(cx + seg, x + len), y + r * gap + (h2(seed, cx | 0) - 0.5) * 2); cx += seg + 12; ctx.moveTo(cx, y + r * gap) } ctx.stroke() } }

// offscreen layers so blur happens once per layer
const OFF = []
function offscreen(i) { if (!OFF[i]) { const c = document.createElement('canvas'); c.width = W; c.height = H; OFF[i] = c } return OFF[i] }
let LAYER_I = 0
// scene light: direction TOWARD the light (screen space), rim colour, shadow colour. Set per shot (see shots.js).
let LIGHT = { x: 0.6, y: -0.8, rim: 'rgba(255,214,150,0.9)', core: 'rgba(40,18,40,0.42)', drop: 'rgba(12,6,2,0.5)' }
let CHAR_S = 0 // biggest on-screen scale of a character drawn in the current layer
function noteChar(s) { CHAR_S = Math.max(CHAR_S, curScale() * s) }
const FXC = []
function fxCanvas(i) { if (!FXC[i]) { const c = document.createElement('canvas'); c.width = W; c.height = H; FXC[i] = c } const g = FXC[i].getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); return FXC[i] }
// characters: soft core shadow on the side away from the light, a rim light on the lit edge, a soft shadow behind
function charFX(c, o) {
  const Lt = Object.assign({}, LIGHT, o.light || {}), n = Math.hypot(Lt.x, Lt.y) || 1, lx = Lt.x / n, ly = Lt.y / n
  const k = clamp(CHAR_S || 0.5, 0.25, 1.5), g = c.getContext('2d')
  // 1. soft core shadow (inside the silhouette, away from the light)
  const sh = fxCanvas(0), sg = sh.getContext('2d'), d1 = 70 * k
  sg.drawImage(c, 0, 0); sg.globalCompositeOperation = 'destination-out'; sg.drawImage(c, lx * d1, ly * d1)
  sg.globalCompositeOperation = 'source-in'; sg.fillStyle = Lt.core; sg.fillRect(0, 0, W, H)
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.filter = `blur(${Math.max(4, 26 * k)}px)`; g.drawImage(sh, 0, 0); g.restore()
  // 2. rim light: a band just inside the ink outline on the lit side
  const rm = fxCanvas(1), rg = rm.getContext('2d'), ink = 11 * clamp(k, 0.5, 1) * 0.85, band = 3 + 8 * k
  rg.drawImage(c, -lx * ink, -ly * ink); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(c, -lx * (ink + band), -ly * (ink + band))
  rg.globalCompositeOperation = 'destination-in'; rg.drawImage(c, 0, 0)
  rg.globalCompositeOperation = 'source-in'; rg.fillStyle = Lt.rim; rg.fillRect(0, 0, W, H)
  rg.globalCompositeOperation = 'source-over'
  // 3. soft shadow on the set behind, then the characters, then the rim on top
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1
  if (o.drop !== false) { ctx.shadowColor = Lt.drop; ctx.shadowBlur = 50 * k; ctx.shadowOffsetX = -lx * 34 * k; ctx.shadowOffsetY = Math.abs(ly) * 30 * k + 10 * k }
  ctx.drawImage(c, 0, 0)
  ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0
  ctx.filter = `blur(${Math.max(0.8, 2.2 * k)}px)`; ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = (o.alpha ?? 1) * 0.8; ctx.drawImage(rm, 0, 0)
  ctx.restore()
}
function layer(fn, o = {}) {
  const c = offscreen(LAYER_I++), cx = c.getContext('2d')
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H)
  CHAR_S = 0
  const prev = ctx; ctx = cx; fn(); ctx = prev
  if (o.chars) { charFX(c, o); return }
  ctx.save()
  const f = []
  if (o.blur) f.push(`blur(${o.blur}px)`)
  if (o.bright != null) f.push(`brightness(${o.bright})`)
  if (o.sat != null) f.push(`saturate(${o.sat})`)
  ctx.filter = f.length ? f.join(' ') : 'none'
  ctx.globalAlpha = o.alpha ?? 1
  ctx.drawImage(c, 0, 0)
  ctx.restore()
}
// camera: zoom z around world point (cx,cy); parallax factor f
function cam(c, f = 1) {
  const z = 1 + (c.z - 1) * f
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-(W / 2 + (c.x - W / 2) * f), -(H / 2 + (c.y - H / 2) * f))
}
function inLayer(c, f, fn, o) { layer(() => { ctx.save(); cam(c, f); fn(); ctx.restore() }, o) }
function charLayer(c, fn, o = {}) { inLayer(c, 1, fn, Object.assign({ chars: true }, o)) }

// grain textures (precomputed, seeded)
const GRAIN = []
function makeGrain() {
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = 360; c.height = 640
    const g = c.getContext('2d'), im = g.createImageData(360, 640)
    for (let i = 0; i < 360 * 640; i++) { const v = 128 + (hash(i * 13 + k * 99991) - 0.5) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255 }
    g.putImageData(im, 0, 0); GRAIN.push(c)
  }
  const p = document.createElement('canvas'); p.width = 540; p.height = 960
  const g = p.getContext('2d'), im = g.createImageData(540, 960)
  for (let y = 0; y < 960; y++) for (let x = 0; x < 540; x++) { const i = y * 540 + x; const v = 235 + (hash(i * 7 + 3) - 0.5) * 40 + Math.sin(x * 0.05 + y * 0.013) * 6 + (hash((y >> 2) * 911 + (x >> 3)) - 0.5) * 14; im.data[i * 4] = v; im.data[i * 4 + 1] = v * 0.97; im.data[i * 4 + 2] = v * 0.9; im.data[i * 4 + 3] = 255 }
  g.putImageData(im, 0, 0); GRAIN.paper = p
}
makeGrain()
function finish(o = {}) {
  // colour grade
  if (o.grade) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.grade[0]); g.addColorStop(1, o.grade[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore() }
  // paper grain
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.55; ctx.drawImage(GRAIN.paper, 0, 0, W, H); ctx.restore()
  // vignette
  const v = o.vig ?? 0.55
  const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.28, W / 2, H * 0.5, H * 0.72)
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(10,5,0,${v})`)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // film grain, new every frame
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.16
  const k = FRAME % 6, ox = (h2(FRAME, 1) * 200) | 0, oy = (h2(FRAME, 2) * 300) | 0
  ctx.drawImage(GRAIN[k], -ox, -oy, W * 1.25, H * 1.25); ctx.restore()
}
// floating dust in light
function dust(n, seed, t, col = 'rgba(255,230,170,0.7)', area = [0, 0, W, H]) {
  for (let i = 0; i < n; i++) {
    const x = area[0] + ((h2(seed, i) * area[2] + t * (8 + 14 * h2(seed, i + 50)) + Math.sin(t * 0.8 + i) * 20) % area[2])
    const y = area[1] + ((h2(seed, i + 100) * area[3] - t * (6 + 10 * h2(seed, i + 70))) % area[3] + area[3]) % area[3]
    circleFill(x, y, 2 + 3 * h2(seed, i + 9), col)
  }
}
// old-paper place label
function placeLabel(text, a, y = 250) {
  if (a <= 0) return
  ctx.save(); ctx.globalAlpha = clamp(a)
  ctx.font = 'bold 54px Georgia, serif'
  const w = ctx.measureText(text).width + 70
  const x = 80, h = 92
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.035); ctx.translate(-w / 2, -h / 2)
  S([[0, 4], [w * 0.5, -2], [w, 3], [w + 4, h * 0.5], [w - 2, h], [w * 0.5, h + 3], [2, h - 2], [-3, h * 0.5]], { fill: '#efdfb4', shade: '#d4bd88', sd: [10, 8], lw: 7, sharp: true, hatch: false })
  ctx.fillStyle = '#2a1a10'; ctx.textBaseline = 'middle'; ctx.fillText(text, 35, h / 2 + 3)
  ctx.restore()
}
// captions: yellow, thick black outline, 2-4 words
function chunks(words) {
  const out = []; let cur = []
  words.forEach((w, i) => { cur.push(i); const brk = /[,.:!?]$/.test(w.w) || cur.length >= 3; if (brk) { out.push(cur); cur = [] } })
  if (cur.length) out.push(cur)
  for (let i = out.length - 1; i > 0; i--) if (out[i].length === 1 && out[i - 1].length <= 3 && !/[.:!?]$/.test(words[out[i - 1][out[i - 1].length - 1]].w)) { out[i - 1] = out[i - 1].concat(out[i]); out.splice(i, 1) }
  // avoid a lonely one-word chunk after a 3-word chunk when the next is short
  return out
}
function drawCaptions(t) {
  const line = [...TL.lines].reverse().find((l) => t >= l.start - 0.02)
  if (!line || t > line.end + 0.04) return
  const cs = chunks(line.words)
  let ci = cs.findIndex((c) => t >= line.words[c[0]].start - 0.02 && t < line.words[c[c.length - 1]].end)
  if (ci < 0) ci = t < line.words[0].start ? 0 : cs.length - 1
  const c = cs[ci]
  const text = c.map((i) => line.words[i].w).join(' ').toUpperCase()
  const age = t - line.words[c[0]].start
  const pop = 1 + 0.12 * Math.max(0, 1 - age / 0.12)
  ctx.save()
  let size = 104
  ctx.font = `900 ${size}px "Arial Rounded MT Bold", "Arial Black", sans-serif`
  const maxW = W - 180
  // wrap into up to 2 lines
  let rows = [text]
  if (ctx.measureText(text).width > maxW) {
    const ws = text.split(' '); let best = null
    for (let k = 1; k < ws.length; k++) { const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' '); const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best.m) best = { m, rows: [a, b] } }
    rows = best.rows
    while (Math.max(...rows.map((r) => ctx.measureText(r).width)) > maxW) { size -= 4; ctx.font = `900 ${size}px "Arial Rounded MT Bold", "Arial Black", sans-serif` }
  }
  ctx.translate(W / 2, 1350); ctx.scale(pop, pop)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
  rows.forEach((r, i) => {
    const y = (i - (rows.length - 1) / 2) * size * 1.08
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(r, 6, y + 9)
    ctx.lineWidth = 22; ctx.strokeStyle = '#0d0905'; ctx.strokeText(r, 0, y)
    ctx.fillStyle = '#ffd92e'; ctx.fillText(r, 0, y)
  })
  ctx.restore()
}
// talk amount for mouths: opens and closes once per syllable of the word being spoken
function talkAt(t, amp = 1) {
  const line = TL.lines.find((l) => t >= l.start && t <= l.end)
  if (!line) return 0
  const wi = line.words.findIndex((x) => t >= x.start && t < x.end)
  if (wi < 0) return 0
  const w = line.words[wi], letters = w.w.replace(/[^\p{L}\p{N}]/gu, '').length
  const syl = Math.max(1, Math.round(letters / 3)), u = (t - w.start) / Math.max(0.05, w.end - w.start)
  const ph = u * syl, si = Math.floor(ph)
  return amp * Math.pow(Math.sin(Math.PI * (ph - si)), 0.7) * (0.55 + 0.45 * h2(line.i * 97 + wi, si))
}
// mouth shape variety while talking (width/roundness per syllable)
function visemeAt(t) { const k = Math.floor(t * 9); return { wide: 0.8 + 0.35 * h2(k, 21), round: h2(k, 23) < 0.22 } }
// blinks: quick close about every 2.5-4 s, different per character seed
function blinkAt(t, seed = 1) {
  const period = 2.6 + 1.4 * h2(seed, 77), ph = (t + h2(seed, 78) * period) % period
  return ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0
}
function wordTime(lineId, prefix) {
  const l = TL.lines.find((x) => x.id === lineId)
  const w = l.words.find((x) => x.w.replace(/[^\p{L}]/gu, '').toLowerCase().startsWith(prefix.toLowerCase()))
  const shot = TL.shots.find((s) => s.id === lineId)
  return (w ? w.start : l.start) - shot.start
}
