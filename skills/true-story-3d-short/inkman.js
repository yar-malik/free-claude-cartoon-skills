// inkman.js: hand-drawn cartoon people (thick ink outline, flat colours, big acting faces) that stand inside a real 3D
// world, cast shadows and catch the light. Each person is drawn on a canvas every frame and shown on a card that always
// turns to the camera. Deterministic: same t + same pose = same picture.
//
//   import { InkMan, POSES } from './inkman.js'
//   const joe = new InkMan({ head: '#FFE9C7', shape: 'bean', top: '#2F6FDE', bottom: '#22304F', outfit: 'uniform', hat: 'cap', hatColor: '#1D2A4D', height: 1.75 })
//   scene.add(joe.mesh); joe.mesh.position.set(0, 0, 0)          // y = the floor his feet stand on
//   // every frame, BEFORE fx.render():
//   joe.update(t, camera, { pose: 'stand', to: 'point', k: 0.6, mood: 'proud', turn: 0.5, look: [0.6, 0], talk: 0, lean: 0.05 })
//   joe.face()   // THREE.Vector3 of his face, to focus the camera on
//
// pose/to: a name from POSES or your own object; k: 0..1 blend (ease it yourself: back-out = snappy).
// mood: see MOODS. turn: -1 (faces left) .. 1 (faces right). look: pupils [-1..1, -1..1]. talk: 0..1 mouth opening.
// light: { side: -1|1 (where the key light comes from on screen), rim: '#FFB25E', rimPower, shade: 0-1, shadeColor }. Set it per shot
// so every person matches the light of the place (the rim edge is on the OTHER side of the key).
// flip: true mirrors the arms. prop: (ctx, hand, man) => {} draws something at his right hand (hand = {x, y, a}).
// front: (ctx, man) => {} draws on top of everything (a steering wheel, a blanket). wind: 0..1 blows hair and scarf.
import * as THREE from 'three'

const W = 1280, H = 1560, CX = 640, FOOT = 1500, INK = '#17130F'
const SH_Y = 742, HIP_Y = 1120, HEAD_Y = 430          // shoulders, hips, centre of the head (canvas pixels)
const PX = 1330                                        // head top to feet, in canvas pixels = "height" in metres

// hands [x, y] from the middle of the shoulders (y down), feet [x, y] from under the hips. g = hand shape: fist|open|point|flat
export const POSES = {
  stand:    { l: [-205, 330], r: [205, 330], fl: [-85, 0], fr: [85, 0] },
  hips:     { l: [-165, 250], r: [165, 250], bl: -1.5, br: 1.5, fl: [-110, 0], fr: [110, 0] },
  point:    { l: [-190, 300], r: [470, -40], br: 0.25, gr: 'point', fl: [-120, 0], fr: [110, 0], lean: 0.06 },
  pointUp:  { l: [-190, 300], r: [270, -420], br: 0.5, gr: 'point', fl: [-90, 0], fr: [90, 0] },
  shock:    { l: [-330, -190], r: [330, -190], bl: -0.8, br: 0.8, gl: 'open', gr: 'open', fl: [-150, 0], fr: [150, 0], squash: -0.05 },
  shrug:    { l: [-350, 60], r: [350, 60], bl: -1.3, br: 1.3, gl: 'open', gr: 'open', fl: [-85, 0], fr: [85, 0], squash: 0.03 },
  think:    { l: [-60, 190], r: [95, -40], bl: -0.9, br: 1.5, fl: [-80, 0], fr: [90, 0], lean: -0.04 },
  facepalm: { l: [-200, 330], r: [40, -250], br: 1.3, gr: 'flat', fl: [-85, 0], fr: [85, 0], lean: -0.05 },
  cheer:    { l: [-290, -430], r: [290, -430], bl: -0.5, br: 0.5, fl: [-130, 0], fr: [130, 0], squash: -0.06 },
  run1:     { l: [-260, 120], r: [300, 90], bl: 1.2, br: -1.1, fl: [-280, -150], fr: [250, -40], lean: 0.2 },
  run2:     { l: [250, 130], r: [-240, 150], bl: 1.2, br: -1.2, fl: [240, -40], fr: [-270, -150], lean: 0.2 },
  cross:    { l: [110, 165], r: [-110, 190], bl: -1.6, br: 1.6, fl: [-95, 0], fr: [95, 0] },
  hold:     { l: [150, 130], r: [250, 110], bl: 1.1, br: 0.9, fl: [-85, 0], fr: [85, 0] },
  grab:     { l: [330, -120], r: [420, -60], bl: 0.6, br: 0.5, fl: [-190, 0], fr: [100, 0], lean: 0.14 },
  phone:    { l: [-200, 320], r: [185, 60], br: 1.3, fl: [-85, 0], fr: [85, 0], lean: -0.03 },
  fall:     { l: [-420, -260], r: [400, -320], bl: -0.6, br: 0.6, gl: 'open', gr: 'open', fl: [-260, -190], fr: [230, -260], lean: -0.35 },
  sit:      { l: [-120, 270], r: [150, 270], bl: -1, br: 1, fl: [160, -150], fr: [300, -150], hip: [0, 150] },
}

// brow: [height, tilt] (tilt + = angry). eye: how open. pupil size. mouth shape + size.
export const MOODS = {
  normal:    { brow: [0, 0], eye: 1, pupil: 1, mouth: 'smile', m: 0.7 },
  happy:     { brow: [18, -0.08], eye: 1, pupil: 1.1, mouth: 'grin', m: 1 },
  laugh:     { brow: [26, -0.1], eye: 0, pupil: 1, mouth: 'grin', m: 1.25 },
  proud:     { brow: [22, 0.06], eye: 0.72, pupil: 1, mouth: 'smirk', m: 1 },
  serious:   { brow: [-8, 0.16], eye: 0.8, pupil: 1, mouth: 'flat', m: 0.8 },
  angry:     { brow: [-26, 0.42], eye: 0.75, pupil: 0.8, mouth: 'grit', m: 1.1 },
  confused:  { brow: [16, 0], brow2: [-14, 0.1], eye: 1, pupil: 0.9, mouth: 'wavy', m: 0.9 },
  bored:     { brow: [-4, 0], eye: 0.42, pupil: 1, mouth: 'flat', m: 0.7 },
  worried:   { brow: [14, -0.35], eye: 1.1, pupil: 0.8, mouth: 'frown', m: 0.9 },
  shocked:   { brow: [52, -0.12], eye: 1.35, pupil: 0.5, mouth: 'o', m: 1.2 },
  terrified: { brow: [46, -0.4], eye: 1.42, pupil: 0.36, mouth: 'scream', m: 1.2 },
  sad:       { brow: [6, -0.45], eye: 0.75, pupil: 1.1, mouth: 'frown', m: 1 },
}

const lerp = (a, b, k) => a + (b - a) * k
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const shade = (hex, f) => { const c = new THREE.Color(hex); f < 0 ? c.lerp(new THREE.Color('#0B0A20'), -f) : c.lerp(new THREE.Color('#FFFFFF'), f); return '#' + c.getHexString() }
const full = (p) => ({ l: [-205, 330], r: [205, 330], bl: -0.45, br: 0.45, gl: 'fist', gr: 'fist', fl: [-85, 0], fr: [85, 0], hip: [0, 0], lean: 0, squash: 0, ...(typeof p === 'string' ? POSES[p] || (console.error('unknown pose ' + p), {}) : p || {}) })

export class InkMan {
  constructor(o = {}) {
    this.o = { head: '#FFE9C7', shape: 'bean', top: '#E4572E', bottom: '#2B3A55', shoes: '#2A2320', sleeve: null, hand: null, outfit: 'tee',
      hair: 'short', hairColor: '#4A2C17', hat: null, hatColor: '#1D2A4D', accent: '#FFC93C', height: 1.75, width: 1, ink: 14, glasses: false, beard: null, ...o }
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H
    this.g = this.canvas.getContext('2d')
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8
    const s = this.o.height / PX, w = W * s, h = H * s
    this.scale = s
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - (H - FOOT) * s, 0)
    this.mat = new THREE.MeshStandardMaterial({ color: '#c9c9c9', map: this.tex, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: this.o.glow ?? 0.3, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide })
    this.mesh = new THREE.Mesh(geo, this.mat)
    this.mesh.castShadow = true; this.mesh.receiveShadow = false
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide })
    this.faceY = (FOOT - HEAD_Y) * s
  }
  face(out = new THREE.Vector3()) { return out.set(this.mesh.position.x, this.mesh.position.y + this.faceY * this.mesh.scale.y, this.mesh.position.z) }

  update(t, camera, p = {}) {
    const a = full(p.pose || 'stand'), b = p.to ? full(p.to) : a, k = p.to ? (p.k ?? 1) : 0, kk = Math.min(1, Math.max(0, k))
    const P = { l: lerp2(a.l, b.l, k), r: lerp2(a.r, b.r, k), bl: lerp(a.bl, b.bl, kk), br: lerp(a.br, b.br, kk), gl: k > 0.5 ? b.gl : a.gl, gr: k > 0.5 ? b.gr : a.gr,
      fl: lerp2(a.fl, b.fl, kk), fr: lerp2(a.fr, b.fr, kk), hip: lerp2(a.hip, b.hip, kk), lean: lerp(a.lean, b.lean, k) + (p.lean || 0), squash: lerp(a.squash, b.squash, k) + (p.squash || 0) }
    if (p.flip) { [P.l, P.r] = [[-P.r[0], P.r[1]], [-P.l[0], P.l[1]]]; [P.bl, P.br] = [-P.br, -P.bl]; [P.gl, P.gr] = [P.gr, P.gl]; [P.fl, P.fr] = [[-P.fr[0], P.fr[1]], [-P.fl[0], P.fl[1]]]; P.lean = -P.lean; P.hip[0] *= -1 }
    const M = typeof p.mood === 'object' ? { ...MOODS.normal, ...p.mood } : MOODS[p.mood || 'normal'] || MOODS.normal
    this.draw(t, P, M, { turn: p.turn ?? 0, look: p.look || [0, 0], talk: p.talk || 0, wind: p.wind || 0, prop: p.prop, front: p.front, light: p.light, blink: p.blink, sweat: p.sweat, tear: p.tear, tilt: p.tilt || 0 })
    this.tex.needsUpdate = true
    if (camera) this.mesh.rotation.y = Math.atan2(camera.position.x - this.mesh.position.x, camera.position.z - this.mesh.position.z)
  }

  draw(t, P, M, x) {
    const g = this.g, o = this.o, I = o.ink, seed = (o.seed || 1) * 13
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'
    const breathe = Math.sin(t * 2.6 + seed) * 5
    const sq = 1 - P.squash
    // everything above the hips leans around the hips
    const hip = [CX + P.hip[0], HIP_Y + P.hip[1]]
    const up = (px, py) => { const dx = (px - CX) * (1 + P.squash * 0.6) * 1, dy = (py - HIP_Y) * sq, c = Math.cos(P.lean), s = Math.sin(P.lean); return [hip[0] + dx * c - dy * s, hip[1] + dx * s + dy * c] }
    const ink = (path, fill, w = I) => { g.beginPath(); path(); g.lineWidth = w * 2; g.strokeStyle = INK; g.stroke(); if (fill) { g.fillStyle = fill; g.fill() } }
    const limb = (A, B, bend, w, col) => {  // a noodle limb: outline, then colour
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, sl = Math.max(0.25, 1.25 - L / 560)
      const C = [mx + (dy / L) * bend * 190 * sl, my - (dx / L) * bend * 190 * sl]
      const path = () => { g.beginPath(); g.moveTo(...A); g.quadraticCurveTo(C[0], C[1], B[0], B[1]) }
      path(); g.lineWidth = w + I * 2; g.strokeStyle = INK; g.stroke(); path(); g.lineWidth = w; g.strokeStyle = col; g.stroke()
      g.save(); path(); g.lineWidth = w; g.globalAlpha = L.shade * 0.75; g.strokeStyle = L.shadeColor; g.stroke(); g.restore(); g.save(); g.translate(-L.side * -w * 0.1, -w * 0.07); path(); g.lineWidth = w * 0.72; g.strokeStyle = col; g.stroke(); g.restore()
      return Math.atan2(B[1] - C[1], B[0] - C[0])
    }
    // cel shading: a dark crescent on the side away from the light, a bright coloured edge on the rim side
    const L = this.light = { side: -1, rim: '#FFB25E', rimPower: 0.95, shade: 0.42, shadeColor: '#1A1240', ...(o.light || {}), ...(x.light || {}) }
    this.cel = (path, w) => { g.save(); g.beginPath(); path(); g.clip()
      const ring = (dx, dy, lw, col, al) => { g.save(); g.globalAlpha = al; g.translate(dx, dy); g.beginPath(); g.rect(-2000, -2000, 4000, 4000); path(); g.fillStyle = col; g.fill('evenodd'); g.restore() }
      ring(L.side * w * 0.9, -w * 0.42, 0, L.shadeColor, L.shade); ring(L.side * w * 0.42, -w * 0.2, 0, L.shadeColor, L.shade * 0.6)
      ring(L.side * 17, 9, 0, L.rim, L.rimPower); g.restore() }
    const bodyW = 150 * o.width, skin = o.hand || o.head, sleeve = o.sleeve || o.top

    // legs + shoes
    const footY = FOOT - 34
    for (const [f, sgn] of [[P.fl, -1], [P.fr, 1]]) {
      const A = [hip[0] + sgn * 52 * o.width, hip[1] - 12], B = [hip[0] - P.hip[0] + f[0], footY - 10 + f[1]]
      limb(A, B, 0.12 * sgn, 64, o.bottom)
      const dir = x.turn >= 0 ? 1 : -1, sx = B[0] + dir * 24
      ink(() => g.ellipse(sx, B[1] + 8, 70, 34, 0, Math.PI, 0) || g.lineTo(sx - 70, B[1] + 22) || g.closePath(), o.shoes)
      g.fillStyle = shade(o.shoes, 0.75); g.fillRect(sx - 68, B[1] + 8, 136, 12)
    }

    // arms: the one further from the camera goes behind the body
    const shL = up(CX - bodyW + 22, SH_Y + 40), shR = up(CX + bodyW - 22, SH_Y + 40)
    const neck = up(CX, SH_Y)
    const HL = [neck[0] + P.l[0], neck[1] + P.l[1] + breathe * 0.6], HR = [neck[0] + P.r[0], neck[1] + P.r[1] + breathe * 0.6]
    const hand = (h, ang, shape) => {
      const r = 43
      const fingers = shape === 'point' ? [[0, 92, 25]] : shape === 'open' ? [[-0.75, 66, 22], [-0.25, 76, 22], [0.25, 74, 22], [0.85, 60, 22]] : shape === 'flat' ? [[-0.3, 66, 24], [0, 72, 24], [0.3, 66, 24]] : []
      const stroke = (w, col) => { g.strokeStyle = col; for (const [da, L, fw] of fingers) { g.lineWidth = fw + w; g.beginPath(); g.moveTo(...h); g.lineTo(h[0] + Math.cos(ang + da) * L, h[1] + Math.sin(ang + da) * L); g.stroke() } }
      stroke(I * 2, INK); ink(() => g.arc(h[0], h[1], r, 0, 7), skin); stroke(0, skin)
      if (!fingers.length) { g.strokeStyle = INK; g.lineWidth = I * 0.55; g.beginPath(); g.arc(h[0] + Math.cos(ang) * 12, h[1] + Math.sin(ang) * 12, 22, ang - 0.9, ang + 0.9); g.stroke() }
      else if (shape === 'point') { g.strokeStyle = INK; g.lineWidth = I * 0.5; g.beginPath(); g.arc(h[0], h[1], 20, ang + 0.7, ang + 2.4); g.stroke() }
    }
    const arm = (S, Hd, bend, shape) => { const ang = limb(S, Hd, bend, 56, sleeve); const cuff = [Hd[0] - Math.cos(ang) * 46, Hd[1] - Math.sin(ang) * 46]; g.save(); g.translate(...cuff); g.rotate(ang); ink(() => g.roundRect(-13, -38, 26, 76, 9), o.cuff || shade(sleeve, -0.28), I * 0.8); g.restore(); hand(Hd, ang, shape); return ang }
    const leftBehind = x.turn > 0.15, rightBehind = x.turn < -0.15
    if (leftBehind) arm(shL, HL, P.bl, P.gl)
    if (rightBehind) arm(shR, HR, P.br, P.gr)

    // neck (behind the collar and the chin)
    { const n0 = up(CX, SH_Y + 30), n1 = up(CX, HEAD_Y + 190 + breathe); g.lineCap = 'butt'; g.beginPath(); g.moveTo(...n0); g.lineTo(...n1); g.lineWidth = 88 + I * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 88; g.strokeStyle = shade(o.head, -0.2); g.stroke(); g.lineCap = 'round' }

    // body
    g.save(); g.translate(...hip); g.rotate(P.lean); g.scale(1 + P.squash * 0.6, sq)
    const bt = SH_Y - HIP_Y - 10, bb = 34, bw = bodyW
    const body = () => { g.moveTo(-bw * 0.72, bt); g.quadraticCurveTo(-bw * 1.02, bt + 6, -bw * 1.04, bt + 90); g.lineTo(-bw * 0.98, bb - 26); g.quadraticCurveTo(-bw * 0.95, bb, -bw * 0.7, bb); g.lineTo(bw * 0.7, bb); g.quadraticCurveTo(bw * 0.95, bb, bw * 0.98, bb - 26); g.lineTo(bw * 1.04, bt + 90); g.quadraticCurveTo(bw * 1.02, bt + 6, bw * 0.72, bt); g.closePath() }
    ink(body, o.top)
    g.save(); g.beginPath(); body(); g.clip()
    const off = x.turn * 46
    const line = (w = I * 0.6) => { g.lineWidth = w; g.strokeStyle = INK }
    if (o.outfit === 'uniform' || o.outfit === 'suit') {
      g.fillStyle = '#F7F4EC'; g.beginPath(); g.moveTo(off - 62, bt - 10); g.lineTo(off + 62, bt - 10); g.lineTo(off, bt + 170); g.closePath(); g.fill(); line(); g.stroke()
      g.fillStyle = o.accent; g.beginPath(); g.moveTo(off - 20, bt + 8); g.lineTo(off + 20, bt + 8); g.lineTo(off + 12, bt + 46); g.lineTo(off + 24, bt + 140); g.lineTo(off, bt + 168); g.lineTo(off - 24, bt + 140); g.lineTo(off - 12, bt + 46); g.closePath(); g.fill(); line(); g.stroke()
      line(); g.beginPath(); g.moveTo(off, bt + 170); g.lineTo(off, bb); g.stroke()
      g.fillStyle = o.outfit === 'uniform' ? '#FFC93C' : INK; for (const y of [bt + 215, bt + 290]) { g.beginPath(); g.arc(off + 26, y, 12, 0, 7); g.fill(); line(I * 0.35); g.stroke() }
      if (o.outfit === 'uniform') { g.fillStyle = '#FFC93C'; g.beginPath(); const bx = off - 88, by = bt + 130; g.moveTo(bx - 27, by - 30); g.lineTo(bx + 27, by - 30); g.lineTo(bx + 27, by + 8); g.quadraticCurveTo(bx + 20, by + 32, bx, by + 42); g.quadraticCurveTo(bx - 20, by + 32, bx - 27, by + 8); g.closePath(); g.fill(); line(I * 0.45); g.stroke() }
    } else if (o.outfit === 'hoodie') {
      line(); g.fillStyle = shade(o.top, -0.16); g.beginPath(); g.roundRect(off - 95, bb - 150, 190, 116, 34); g.fill(); g.stroke()
      g.strokeStyle = '#F7F4EC'; g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(off + s * 30, bt + 10); g.quadraticCurveTo(off + s * 42, bt + 70, off + s * 28, bt + 122); g.stroke() }
      line(); g.beginPath(); g.arc(off, bt - 30, 92, 0.25, Math.PI - 0.25); g.stroke()
    } else if (o.outfit === 'vest') {
      g.fillStyle = o.accent; g.fillRect(-bw * 1.2, bt + 150, bw * 2.4, 34); g.fillRect(off - 78, bt - 10, 30, 420); g.fillRect(off + 48, bt - 10, 30, 420); line(I * 0.5); g.beginPath(); g.moveTo(off, bt); g.lineTo(off, bb); g.stroke()
    } else if (o.outfit === 'dress') {
      g.fillStyle = shade(o.top, 0.35); for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((hash(i + seed) - 0.5) * 2 * bw, lerp(bt, bb, hash(i * 3 + seed)), 11, 0, 7); g.fill() }
      line(); g.beginPath(); g.arc(off, bt - 22, 70, 0.1, Math.PI - 0.1); g.stroke()
    } else { // tee with a stripe
      g.fillStyle = o.accent; g.fillRect(-bw * 1.2, bt + 165, bw * 2.4, 48); line(I * 0.5); g.strokeRect(-bw * 1.3, bt + 165, bw * 2.6, 48)
      line(); g.beginPath(); g.arc(off, bt - 26, 70, 0.15, Math.PI - 0.15); g.stroke()
    }
    g.fillStyle = shade(o.bottom, -0.35); g.fillRect(-bw * 1.2, bb - 26, bw * 2.4, 30); line(I * 0.5); g.beginPath(); g.moveTo(-bw * 1.2, bb - 26); g.lineTo(bw * 1.2, bb - 26); g.stroke()
    g.fillStyle = 'rgba(20,12,40,.10)'; for (let i = 0; i < 46; i++) g.fillRect(-bw * 1.2, bt + i * 9, bw * 2.4, 3)
    g.restore(); this.cel(body, 62); g.restore()

    if (!leftBehind) arm(shL, HL, P.bl, P.gl)

    // head
    const hc = up(CX, HEAD_Y + breathe); g.save(); g.translate(...hc); g.rotate(P.lean * 0.6 + x.tilt + Math.sin(t * 1.7 + seed) * 0.012)
    this.headDraw(t, M, x, ink, o.head); g.restore()

    let ang = null
    if (!rightBehind) ang = arm(shR, HR, P.br, P.gr); else ang = Math.atan2(HR[1] - shR[1], HR[0] - shR[0])
    if (x.prop) { g.save(); x.prop(g, { x: HR[0], y: HR[1], a: ang, left: { x: HL[0], y: HL[1] } }, this); g.restore() }
    if (x.front) { g.save(); x.front(g, this); g.restore() }
  }

  headDraw(t, M, x, ink, skin) {
    const g = this.g, o = this.o, I = o.ink, seed = (o.seed || 1) * 13, T = x.turn, off = T * 62, R = 236
    const path = { bean: () => { g.moveTo(-R * 0.92, -20); g.bezierCurveTo(-R * 0.98, -R * 1.02, -R * 0.45, -R * 1.12, 0, -R * 1.1); g.bezierCurveTo(R * 0.5, -R * 1.08, R * 0.98, -R * 0.9, R * 0.93, -10); g.bezierCurveTo(R * 1.02, R * 0.62, R * 0.62, R * 1.06, 0, R * 1.05); g.bezierCurveTo(-R * 0.66, R * 1.04, -R * 0.98, R * 0.6, -R * 0.92, -20); g.closePath() },
      round: () => g.arc(0, 0, R, 0, 7), square: () => g.roundRect(-R * 0.94, -R, R * 1.88, R * 2, 96), egg: () => { g.moveTo(0, -R * 1.18); g.bezierCurveTo(R * 0.8, -R * 1.18, R * 1.06, R * 0.1, R * 0.86, R * 0.6); g.bezierCurveTo(R * 0.6, R * 1.16, -R * 0.6, R * 1.16, -R * 0.86, R * 0.6); g.bezierCurveTo(-R * 1.06, R * 0.1, -R * 0.8, -R * 1.18, 0, -R * 1.18); g.closePath() } }[o.shape] || (() => g.arc(0, 0, R, 0, 7))
    const hc = o.hairColor, sway = Math.sin(t * 6 + seed) * 14 * x.wind
    // hair behind the head
    if (o.hair === 'long') ink(() => { g.moveTo(-R * 0.95, -120); g.bezierCurveTo(-R * 1.35, 60, -R * 1.25 + sway, R * 1.1, -R * 1.0 + sway, R * 1.35); g.lineTo(R * 1.0 + sway, R * 1.35); g.bezierCurveTo(R * 1.25 + sway, R * 1.1, R * 1.35, 60, R * 0.95, -120); g.closePath() }, hc)
    if (o.hair === 'bun') ink(() => g.arc(-T * 60, -R * 1.22, 92, 0, 7), hc)
    if (o.hair === 'curly') for (let i = 0; i < 11; i++) { const a = Math.PI * (0.94 + i * 0.112); ink(() => g.arc(Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.95 - 24, 74, 0, 7), hc) }
    // ear on the side that faces us
    for (const s of [-1, 1]) if (s * T < 0.35) ink(() => g.ellipse(s * R * 0.95 - off * 0.3, 26, 36, 48, 0, 0, 7), skin)
    ink(path, skin)
    g.save(); g.beginPath(); path(); g.clip()
    const gr = g.createRadialGradient(-90, -110, 60, 0, 0, R * 1.35); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(70,20,50,.30)')
    g.fillStyle = gr; g.fillRect(-400, -400, 800, 800)
    g.fillStyle = 'rgba(255,110,90,.30)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(off + s * 142, 84, 40, 26, 0, 0, 7); g.fill() }
    // hair on the head
    if (o.hair && o.hair !== 'bald') {
      g.fillStyle = hc; g.strokeStyle = INK; g.lineWidth = I
      const pts = { short: [[-260, -70], [-180, -150], [-110, -108], [-40, -170], [40, -116], [110, -168], [190, -110], [270, -60]], curly: [[-270, -60], [-190, -130], [-100, -118], [0, -140], [100, -118], [190, -130], [270, -60]], long: [[-270, 20], [-190, -110], [-60, -160], [60, -120], [170, -130], [270, 20]], bun: [[-270, -20], [-170, -130], [0, -165], [170, -130], [270, -20]], side: [[-270, -40], [-200, -90], [-60, -120], [90, -175], [190, -100], [270, -70]] }[o.hair] || [[-260, -80], [0, -150], [260, -80]]
      g.beginPath(); g.moveTo(-320, -400); pts.forEach(([px, py], i) => { const qx = px + off * 0.5; if (!i) g.lineTo(qx, py); else { const [ax, ay] = pts[i - 1]; g.quadraticCurveTo((ax + px) / 2 + off * 0.5, Math.max(ay, py) + 22, qx, py) } }); g.lineTo(320, -400); g.closePath(); g.fill(); g.stroke()
      g.strokeStyle = shade(hc, 0.25); g.lineWidth = 8; for (let i = 0; i < 5; i++) { const px = -130 + i * 62 + off * 0.4; g.beginPath(); g.moveTo(px, -215); g.quadraticCurveTo(px + 12, -185, px + 4, -158); g.stroke() }
    }
    g.restore(); this.cel(path, 74)
    if (o.beard) ink(() => { g.moveTo(-R * 0.86 + off * 0.2, 70); g.bezierCurveTo(-R * 0.8, R * 1.2, R * 0.8, R * 1.2, R * 0.86 + off * 0.2, 70); g.bezierCurveTo(R * 0.5, 128, -R * 0.5, 128, -R * 0.86 + off * 0.2, 70) }, o.beard)

    // eyes
    const ph = (t * 0.31 + hash(seed)) % 1, bl = x.blink ?? (ph > 0.965 ? 0 : 1), open = M.eye * bl, ey = -22, ex = 88
    for (const s of [-1, 1]) {
      const cx = off + s * ex * (1 - Math.abs(T) * 0.12), rx = 60, ry = 74 * Math.min(1.25, Math.max(open, 0.001))
      if (open < 0.12) { g.strokeStyle = INK; g.lineWidth = I * 1.1; g.beginPath(); g.arc(cx, ey + (M.mouth === 'grin' ? 30 : 0), 46, M.mouth === 'grin' ? Math.PI * 1.15 : 0.35, M.mouth === 'grin' ? Math.PI * 1.85 : Math.PI - 0.35); g.stroke() }
      else {
        ink(() => g.ellipse(cx, ey, rx, ry, 0, 0, 7), '#FFFFFF', I * 0.72)
        g.save(); g.beginPath(); g.ellipse(cx, ey, rx, ry, 0, 0, 7); g.clip()
        const pr = 31 * M.pupil, px = cx + (x.look[0] * 0.85 + T * 0.2) * (rx - pr * 0.75), py = ey + x.look[1] * Math.max(4, ry - pr)
        g.fillStyle = INK; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(px - pr * 0.3, py - pr * 0.38, Math.max(5, pr * 0.32), 0, 7); g.fill()
        if (M.eye < 0.95) { g.fillStyle = shade(skin, -0.13); g.fillRect(cx - 90, ey - ry - 60, 180, 60 + ry * 0.34); g.fillStyle = INK; g.fillRect(cx - 90, ey - ry + ry * 0.34, 180, I * 0.6) }
        g.restore()
      }
      const bw = s === 1 && M.brow2 ? M.brow2 : M.brow
      g.save(); g.translate(cx, ey - 112 - bw[0]); g.rotate(-s * bw[1]); g.strokeStyle = INK; g.lineWidth = 27; g.beginPath(); g.moveTo(-50, s === 1 ? 0 : 0); g.quadraticCurveTo(0, -20, 50, 0); g.stroke(); g.restore()
    }
    // nose
    const nx = off * 1.5; g.strokeStyle = INK; g.lineWidth = I * 0.8; g.fillStyle = shade(skin, -0.1); g.beginPath(); const nd = T < 0 ? -1 : 1; g.moveTo(nx - nd * 6, 34); g.quadraticCurveTo(nx + nd * 44, 62, nx - nd * 4, 78); g.fill(); g.stroke()
    if (o.beard) { ink(() => { g.moveTo(nx - 96, 112); g.quadraticCurveTo(nx - 50, 70, nx, 92); g.quadraticCurveTo(nx + 50, 70, nx + 96, 112); g.quadraticCurveTo(nx, 128, nx - 96, 112) }, shade(o.beard, -0.2), I * 0.6) }
    if (o.glasses) { g.strokeStyle = INK; g.lineWidth = I * 0.9; for (const s of [-1, 1]) { g.beginPath(); g.arc(off + s * ex, ey, 82, 0, 7); g.stroke(); g.fillStyle = 'rgba(190,230,255,.22)'; g.fill() } g.beginPath(); g.moveTo(off - 10, ey); g.lineTo(off + 10, ey); g.stroke() }

    // mouth
    const mx = off * 1.15, my = 140, m = M.m, talk = x.talk
    const teethMouth = (w, h) => { ink(() => { g.moveTo(mx - w, my - 14); g.quadraticCurveTo(mx, my + 8, mx + w, my - 14); g.quadraticCurveTo(mx + w * 0.8, my + h, mx, my + h); g.quadraticCurveTo(mx - w * 0.8, my + h, mx - w, my - 14) }, '#5B1520', I * 0.75)
      g.save(); g.clip(); g.fillStyle = '#FFFDF5'; g.fillRect(mx - w, my - 30, w * 2, h * 0.28 + 40); g.strokeStyle = 'rgba(23,19,15,.5)'; g.lineWidth = 5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(mx + i * w * 0.33, my - 30); g.lineTo(mx + i * w * 0.33, my + h * 0.28 + 8); g.stroke() } g.fillStyle = '#F2687A'; g.beginPath(); g.ellipse(mx, my + h * 1.02, w * 0.6, h * 0.36, 0, 0, 7); g.fill(); g.restore() }
    const strokeM = (fn) => { g.strokeStyle = INK; g.lineWidth = I * 1.05; g.beginPath(); fn(); g.stroke() }
    if (talk > 0.08 && !['scream', 'o', 'grit'].includes(M.mouth)) ink(() => g.ellipse(mx, my + 6, 46 + 14 * m, 12 + 46 * talk, 0, 0, 7), '#5B1520', I * 0.75), g.save(), g.clip(), (g.fillStyle = '#FFFDF5'), g.fillRect(mx - 80, my - 60, 160, 44), (g.fillStyle = '#F2687A'), g.beginPath(), g.ellipse(mx, my + 18 + 46 * talk, 40, 22, 0, 0, 7), g.fill(), g.restore()
    else if (M.mouth === 'grin') teethMouth(112 * m, 78 * m)
    else if (M.mouth === 'grit') { ink(() => g.roundRect(mx - 88 * m, my - 28, 176 * m, 58, 22), '#FFFDF5', I * 0.75); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(mx - 86 * m, my); g.lineTo(mx + 86 * m, my); for (let i = -2; i <= 2; i++) { g.moveTo(mx + i * 34 * m, my - 26); g.lineTo(mx + i * 34 * m, my + 28) } g.stroke() }
    else if (M.mouth === 'o') ink(() => g.ellipse(mx, my + 14, 34 * m, 46 * m, 0, 0, 7), '#5B1520', I * 0.75)
    else if (M.mouth === 'scream') { ink(() => g.ellipse(mx, my + 14, 74 * m, 62 * m, 0, 0, 7), '#5B1520', I * 0.75); g.save(); g.clip(); g.fillStyle = '#FFFDF5'; g.fillRect(mx - 100, my - 80, 200, 50); g.fillStyle = '#F2687A'; g.beginPath(); g.ellipse(mx, my + 74, 56, 30, 0, 0, 7); g.fill(); g.restore() }
    else if (M.mouth === 'flat') strokeM(() => { g.moveTo(mx - 58 * m, my + 6); g.lineTo(mx + 58 * m, my + 6) })
    else if (M.mouth === 'frown') strokeM(() => { g.moveTo(mx - 62 * m, my + 30); g.quadraticCurveTo(mx, my - 24, mx + 62 * m, my + 30) })
    else if (M.mouth === 'wavy') strokeM(() => { g.moveTo(mx - 66, my + 10); g.bezierCurveTo(mx - 34, my - 22, mx - 14, my + 36, mx + 16, my + 6); g.quadraticCurveTo(mx + 40, my - 14, mx + 66, my + 8) })
    else if (M.mouth === 'smirk') strokeM(() => { g.moveTo(mx - 50, my + 14); g.quadraticCurveTo(mx + 30, my + 36, mx + 78, my - 22) })
    else strokeM(() => { g.moveTo(mx - 72 * m, my - 6); g.quadraticCurveTo(mx, my + 56 * m, mx + 72 * m, my - 6) })
    if (x.sweat) { const d = (t * 1.4) % 1; ink(() => { const sx = -R * 0.78, sy = -120 + d * 130; g.moveTo(sx, sy - 38); g.quadraticCurveTo(sx + 32, sy + 10, sx, sy + 20); g.quadraticCurveTo(sx - 32, sy + 10, sx, sy - 38) }, '#7FD4FF', I * 0.5) }

    // hat
    const hcol = o.hatColor, hx = off * 0.35
    if (o.hat === 'cap') { // a peaked uniform cap
      ink(() => { g.moveTo(hx - R * 0.92, -128); g.bezierCurveTo(hx - R * 1.28, -300, hx - R * 0.6, -352, hx, -352); g.bezierCurveTo(hx + R * 0.6, -352, hx + R * 1.28, -300, hx + R * 0.92, -128); g.closePath() }, hcol); this.cel(() => { g.moveTo(hx - R * 0.92, -128); g.bezierCurveTo(hx - R * 1.28, -300, hx - R * 0.6, -352, hx, -352); g.bezierCurveTo(hx + R * 0.6, -352, hx + R * 1.28, -300, hx + R * 0.92, -128); g.closePath() }, 54)
      ink(() => g.roundRect(hx - R * 0.96, -196, R * 1.92, 68, 20), shade(hcol, -0.3)); g.fillStyle = o.accent; g.fillRect(hx - R * 0.9, -176, R * 1.8, 14)
      ink(() => { g.moveTo(hx - R * 0.8 + off * 0.8, -130); g.quadraticCurveTo(hx + off, -62, hx + R * 0.8 + off * 0.8, -130); g.quadraticCurveTo(hx + off, -152, hx - R * 0.8 + off * 0.8, -130) }, INK)
      ink(() => g.arc(hx + off * 0.7, -238, 33, 0, 7), o.accent, I * 0.6); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(hx - 100, -292, 70, 22, -0.35, 0, 7); g.fill()
    } else if (o.hat === 'hard') { ink(() => { g.moveTo(hx - R * 0.95, -110); g.bezierCurveTo(hx - R * 0.95, -380, hx + R * 0.95, -380, hx + R * 0.95, -110); g.closePath() }, hcol); ink(() => g.roundRect(hx - R * 1.1 + off * 0.5, -138, R * 2.2, 44, 22), shade(hcol, -0.15)); ink(() => g.roundRect(hx - 30, -325, 60, 190, 26), shade(hcol, 0.25), I * 0.5) }
    else if (o.hat === 'top') { ink(() => g.roundRect(hx - 150, -470, 300, 330, 18), hcol); g.fillStyle = o.accent; g.fillRect(hx - 148, -210, 296, 44); ink(() => g.ellipse(hx, -142, R * 1.12, 38, 0, 0, 7), hcol) }
    else if (o.hat === 'wide') { ink(() => { g.moveTo(hx - 150, -150); g.bezierCurveTo(hx - 140, -330, hx - 60, -330, hx, -290); g.bezierCurveTo(hx + 60, -330, hx + 140, -330, hx + 150, -150); g.closePath() }, hcol); g.fillStyle = o.accent; g.fillRect(hx - 142, -198, 284, 30); ink(() => { g.moveTo(hx - R * 1.35, -178); g.quadraticCurveTo(hx, -86, hx + R * 1.35, -178); g.quadraticCurveTo(hx + R * 1.2, -100, hx, -96); g.quadraticCurveTo(hx - R * 1.2, -100, hx - R * 1.35, -178) }, hcol) }
    else if (o.hat === 'beanie') { ink(() => { g.moveTo(hx - R * 0.95, -110); g.bezierCurveTo(hx - R * 0.95, -350, hx + R * 0.95, -350, hx + R * 0.95, -110); g.closePath() }, hcol); ink(() => g.roundRect(hx - R * 1.0, -168, R * 2.0, 70, 30), shade(hcol, 0.22)); ink(() => g.arc(hx, -318, 42, 0, 7), o.accent) }
    else if (o.hat === 'crown') ink(() => { g.moveTo(hx - 170, -170); g.lineTo(hx - 190, -330); g.lineTo(hx - 95, -250); g.lineTo(hx, -360); g.lineTo(hx + 95, -250); g.lineTo(hx + 190, -330); g.lineTo(hx + 170, -170); g.closePath() }, '#FFC93C')
  }
}
