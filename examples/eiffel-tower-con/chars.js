// chars.js: Lustig, Poisson, dealers, police. One function per character, reused everywhere.
const MOODS = {
  neutral: { brow: [0, 0], tilt: 0, lid: 0.25, pupil: 9, mouth: 'flat' },
  smug: { brow: [-2, 18], tilt: 0.12, lid: 0.5, pupil: 9, mouth: 'smirk' },
  sly: { brow: [-6, -6], tilt: 0.28, lid: 0.55, pupil: 8, mouth: 'smirk' },
  charm: { brow: [10, 14], tilt: -0.1, lid: 0.35, pupil: 9, mouth: 'smile' },
  grin: { brow: [16, 16], tilt: 0.15, lid: 0.3, pupil: 9, mouth: 'grin' },
  proud: { brow: [12, 6], tilt: 0.05, lid: 0.55, pupil: 9, mouth: 'smirk' },
  shock: { brow: [32, 32], tilt: -0.25, lid: 0, pupil: 4, mouth: 'o' },
  nervous: { brow: [14, 10], tilt: -0.35, lid: 0.15, pupil: 7, mouth: 'wavy', sweat: 1 },
  eager: { brow: [24, 24], tilt: -0.2, lid: 0, pupil: 10, mouth: 'smile', sweat: 1 },
  ashamed: { brow: [10, 10], tilt: -0.45, lid: 0.55, pupil: 7, mouth: 'frown', sweat: 1, blush: 1 },
  glum: { brow: [4, 4], tilt: -0.3, lid: 0.6, pupil: 8, mouth: 'frown' },
  whisper: { brow: [4, 12], tilt: 0.15, lid: 0.45, pupil: 8, mouth: 'smirk' },
}
function mood(name, extra = {}) { return Object.assign({}, MOODS[name] || MOODS.neutral, extra) }

function eye(x, y, rx, ry, m, skin, look = [0, 0]) {
  look = look || [0, 0]
  const pts = [[x - rx, y], [x - rx * 0.5, y - ry], [x + rx * 0.5, y - ry * 1.05], [x + rx, y - ry * 0.1], [x + rx * 0.5, y + ry * 0.9], [x - rx * 0.5, y + ry * 0.85]]
  S(pts, { fill: '#fbf6ea', lw: 0 })
  ctx.save(); ctx.beginPath(); smoothPath(pts); ctx.clip()
  const px = x + look[0] * rx * 0.45, py = y + look[1] * ry * 0.3
  const pr = m.pupil * Math.min(1, 0.45 + rx / 40)
  ctx.save(); ctx.translate(px, py); ctx.scale(m.pk ?? 1, 1)
  circleFill(0, 0, pr * 1.25, '#3b2414'); circleFill(0, 0, pr * 0.75, '#0e0805')
  circleFill(-pr * 0.35, -pr * 0.4, pr * 0.3, '#fff'); ctx.restore()
  // lid
  const ly = y - ry * 1.1 + ry * 2.1 * m.lid
  ctx.fillStyle = skin; ctx.fillRect(x - rx * 1.5, y - ry * 3, rx * 3, ly - (y - ry * 3))
  ctx.restore()
  S(pts, { lw: 4.5 })
  if (m.lid > 0.05) L([[x - rx * 1.05, ly + 2], [x, ly - 3], [x + rx * 1.05, ly + 1]], 7)
  else L([[x - rx * 1.05, y - ry * 0.3], [x - rx * 0.3, y - ry * 1.25], [x + rx * 0.6, y - ry * 1.2], [x + rx * 1.1, y - ry * 0.4]], 6)
}
function brow(x, y, len, th, tilt, col) {
  const c = Math.cos(tilt), s = Math.sin(tilt), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]
  S([P(-len / 2, th * 0.25), P(-len / 4, -th * 0.6), P(len / 4, -th * 0.55), P(len / 2, -th * 0.1), P(len / 2 - 6, th * 0.35), P(0, th * 0.4)], { fill: col, lw: 4 })
}
function mouth(x, y, w, m, talk, inside = '#5c1414', kx = 1) {
  const open = Math.max(talk, m.mouth === 'o' ? 0.9 : 0)
  if (m.mouth === 'grin' && talk < 0.08) {
    const q = (u, v) => [x + u * kx, y + v]
    const pts = [q(-w / 2, -6), q(0, -2), q(w / 2, -12), q(w * 0.35, w * 0.28), q(0, w * 0.36), q(-w * 0.35, w * 0.22)]
    S(pts, { fill: inside, lw: 0 })
    ctx.save(); ctx.beginPath(); smoothPath(jpts(pts)); ctx.clip(); ctx.fillStyle = '#fbf6ea'; ctx.fillRect(x - w, y - 30, w * 2, 22 + w * 0.06)
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * w * 0.16 * kx, y - 20); ctx.lineTo(x + k * w * 0.16 * kx, y + 8); ctx.stroke() }
    ctx.restore()
    S(pts, { lw: 6 }); return
  }
  if (open > 0.08) {
    const v = visemeAt(T), round = m.mouth === 'o' || (talk > 0.08 && v.round)
    const ww = w * (round ? 0.55 : v.wide) * kx, h = w * (round ? 0.55 : 0.48) * open
    const lift = /smile|smirk|grin/.test(m.mouth) ? -10 : m.mouth === 'frown' ? 10 : 0
    const pts = round ? E(x, y + h * 0.35, ww * 0.42, Math.max(h * 0.62, w * 0.14), 12)
      : [[x - ww / 2, y + lift], [x - ww * 0.22, y - h * 0.12], [x + ww * 0.22, y - h * 0.12], [x + ww / 2, y + lift - (m.mouth === 'smirk' ? 8 : 0)], [x + ww * 0.28, y + h * 0.82], [x, y + h], [x - ww * 0.28, y + h * 0.82]]
    S(pts, { fill: inside, lw: 0 })
    ctx.save(); ctx.beginPath(); smoothPath(pts); ctx.clip()
    if (!round) { ctx.fillStyle = '#fbf6ea'; ctx.fillRect(x - ww, y - h * 0.4 - 4, ww * 2, h * 0.42 + 6) }
    circleFill(x, y + h * 1.05 + 4, ww * 0.3, '#c4505a'); ctx.restore()
    S(pts, { lw: 6 })
    return
  }
  const q = (u, v) => [x + u * kx, y + v]
  const shapes = {
    flat: [q(-w / 2, 2), q(0, 4), q(w / 2, 0)],
    smirk: [q(-w / 2, 6), q(0, 8), q(w * 0.4, -2), q(w * 0.55, -12)],
    smile: [q(-w / 2, -6), q(-w * 0.2, 10), q(w * 0.2, 10), q(w / 2, -6)],
    frown: [q(-w / 2, 10), q(-w * 0.2, -4), q(w * 0.2, -4), q(w / 2, 10)],
    wavy: [q(-w / 2, 0), q(-w / 4, -7), q(0, 6), q(w / 4, -7), q(w / 2, 2)],
  }
  L(shapes[m.mouth] || shapes.flat, 7)
  if (m.mouth === 'smirk') L([q(w * 0.5, -20), q(w * 0.6, -8)], 4)
}
// three-quarter turn: features slide round a cylinder of radius r. turn -1..1 (+ = face turns to screen right)
function headTurn(turn, r) {
  const a = (turn || 0) * 0.62, th = (x) => Math.asin(clamp(x / r, -1, 1))
  const X = (x) => { const u = clamp(x / r, -1, 1); return r * Math.sin(Math.asin(u) + a) + (x - r * u) }
  const K = (x) => clamp(Math.cos(th(x) + a) / Math.max(0.4, Math.cos(th(x))), 0.25, 1.05)
  const V = (x) => Math.cos(th(x) + a)
  return { a, X, K, V, P: (pts, dx = 0) => pts.map(([x, y]) => [X(x) + dx, y]) }
}
// face animation shared by everyone: blink, brows bounce while talking
function liveMood(m, t, seed, talk) {
  const b = blinkAt(t, seed)
  const lift = talk * 7
  return Object.assign({}, m, { lid: lerp(m.lid, 1, b), brow: [m.brow[0] + lift, m.brow[1] + lift * 1.3] })
}
function sweat(x, y, t, seed = 1) {
  const k = (t * 0.7 + h2(seed, 3)) % 1, yy = y + k * 60
  ctx.save(); ctx.globalAlpha = 1 - smoothstep(0.75, 1, k)
  S([[x, yy - 30], [x + 13, yy - 2], [x + 10, yy + 12], [x, yy + 16], [x - 10, yy + 12], [x - 13, yy - 2]], { fill: '#9fd6f2', lw: 5, hl: [x - 4, yy + 2, 3, 6] })
  ctx.restore()
}

// --------- bodies
function torso(o) {
  // shoulders, jacket, lapels, shirt, collar, tie (local: neck base at y=190)
  const J = o.jacket, JS = o.jacketShade
  S([[-70, 185], [70, 185], [190, 232], [242, 292], [258, 420], [246, 600], [262, 826], [130, 834], [-130, 834], [-262, 826], [-246, 600], [-258, 420], [-242, 292], [-190, 232]], { fill: J, shade: JS, sd: [-30, -12], pattern: o.pattern, lw: 11 })
  ctx.save(); ctx.translate((o.turn || 0) * 48, 0); ctx.scale(1 - 0.16 * Math.abs(o.turn || 0), 1)
  // shirt V
  S([[-62, 190], [62, 190], [20, 430], [0, 460], [-20, 430]], { fill: o.shirt || '#f6f0e2', shade: '#cfc6b2', sd: [-8, -6], lw: 6, hatch: false })
  if (o.vest) S([[-75, 300], [75, 300], [60, 520], [0, 560], [-60, 520]], { fill: o.vest, shade: o.vestShade, lw: 6, pattern: () => { dots(-80, 80, 300, 560, 26, 3, 'rgba(90,50,10,0.45)') } })
  if (o.vest) { circleFill(0, 360, 7, '#3b2a1a'); circleFill(0, 420, 7, '#3b2a1a'); circleFill(0, 480, 7, '#3b2a1a') }
  // tie or bow
  if (o.tie) S([[-18, 222], [18, 222], [32, 430], [0, 480], [-32, 430]], { fill: o.tie, shade: o.tieShade, sd: [-8, -4], lw: 6, pattern: () => stripes(-40, 40, 220, 480, 18, 'rgba(0,0,0,0.25)', 5) })
  if (o.bow) { S([[0, 228], [-55, 200], [-62, 255], [0, 236], [62, 258], [55, 198]], { fill: o.bow, shade: o.bowShade, sd: [-6, -4], lw: 6, sharp: true }); S(E(0, 230, 14, 16, 8), { fill: o.bow, lw: 5 }) }
  // collar
  if (o.wing) { S([[-62, 180], [-8, 222], [-50, 250], [-78, 214]], { fill: '#fffaf0', lw: 5, sharp: true }); S([[62, 180], [8, 222], [50, 250], [78, 214]], { fill: '#fffaf0', lw: 5, sharp: true }) }
  else { S([[-64, 178], [-4, 226], [-60, 262], [-82, 206]], { fill: '#fffaf0', lw: 5 }); S([[64, 178], [4, 226], [60, 262], [82, 206]], { fill: '#fffaf0', lw: 5 }) }
  // lapels
  S([[-70, 190], [-25, 470], [-55, 470], [-110, 360], [-80, 330], [-112, 300]], { fill: J, shade: JS, sd: [-10, -8], lw: 7, sharp: true, pattern: o.pattern })
  S([[70, 190], [25, 470], [55, 470], [110, 360], [80, 330], [112, 300]], { fill: J, shade: JS, sd: [-10, -8], lw: 7, sharp: true, pattern: o.pattern })
  // buttons
  circleFill(10, 600, 9, '#141014'); circleFill(10, 700, 9, '#141014')
  L([[-8, 470], [-4, 830]], 4)
  ctx.restore()
  L([[150, 640], [230, 640]], 4) // pocket
}
function arm(sx, sy, hx, hy, side, J, skin, cuff = '#fffaf0', w = 82) {
  const ex = (sx + hx) / 2 + side * 70, ey = (sy + hy) / 2 + 50
  limb([[sx, sy], [ex, ey], [hx, hy]], w, J, 11)
  // cuff + hand
  const a = Math.atan2(hy - ey, hx - ex)
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(a)
  S(R(-14, -36, 26, 72), { fill: cuff, lw: 6 })
  S([[10, -34], [48, -40], [78, -24], [82, 4], [70, 30], [36, 38], [8, 30]], { fill: skin, shade: 'rgba(150,90,60,0.6)', sd: [-8, -8], lw: 7, hatch: false })
  S([[40, -36], [60, -66], [74, -60], [62, -30]], { fill: skin, lw: 6 }) // thumb
  L([[50, -6], [74, -4]], 3); L([[46, 14], [72, 16]], 3)
  ctx.restore()
}
// fingers curled over the front edge of something held (arm itself drawn behind it)
function gripHand(x, y, skin) {
  const sd = x < 0 ? 1 : -1
  ctx.save(); ctx.translate(x + sd * 34, y)
  for (let k = 0; k < 4; k++) S(E(sd * 4, -42 + k * 26, 30, 15, 8, 0), { fill: skin, shade: 'rgba(150,90,60,0.55)', sd: [0, 5], lw: 6, hatch: false })
  ctx.restore()
}
function legs(J, JS, shoe = '#15100c', stride = 0) {
  limb([[-80, 790], [-90 - stride * 40, 1150], [-100 - stride * 60, 1470]], 110, J, 11)
  limb([[80, 790], [90 + stride * 40, 1150], [100 + stride * 60, 1470]], 110, J, 11)
  S(E(-120 - stride * 60, 1500, 85, 36, 12), { fill: shoe, hl: [-140, 1488, 20, 7], lw: 8 })
  S(E(120 + stride * 60, 1500, 85, 36, 12), { fill: shoe, hl: [100, 1488, 20, 7], lw: 8 })
}

// --------- VICTOR LUSTIG: slick black hair, pencil moustache, red carnation, pinstripes
const LUSTIG = { skin: '#eab88c', skinShade: '#c3875f', hair: '#16151d', jacket: '#3a4050', jacketShade: '#22262f', tie: '#b51d28', tieShade: '#7a0f17' }
function carnation(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  S([[0, 0], [10, 40], [-6, 70]], { open: true, lw: 6, ink: '#2f5a24' })
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; S(E(Math.cos(a) * 18, Math.sin(a) * 18, 18, 14, 8, a), { fill: '#d8203a', shade: '#9a0f22', sd: [-5, -5], lw: 5, hatch: false }) }
  S(E(0, 0, 14, 14, 8), { fill: '#ef3550', lw: 4 })
  ctx.restore()
}
function drawLustig(x, y, s, o = {}) {
  const C = LUSTIG, t = o.t ?? 0, talk = o.talk || 0, tn = o.turn || 0
  const m = liveMood(o.m || mood('smug'), t, 11, talk)
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s); noteChar(1)
  if (o.tilt) ctx.rotate(o.tilt)
  const pin = () => stripes(-300, 300, 150, 1500, 34, 'rgba(210,215,230,0.28)', 3)
  if (o.full) legs(C.jacket, C.jacketShade, '#120d0a', o.stride || 0)
  // neck
  S(R(-48 + tn * 14, 120, 92, 110), { fill: C.skin, shade: C.skinShade, lw: 8 })
  ctx.save(); ctx.scale(1 - 0.07 * Math.abs(tn), 1)
  torso({ jacket: C.jacket, jacketShade: C.jacketShade, pattern: pin, tie: C.tie, tieShade: C.tieShade, wing: true, turn: tn * 0.6 })
  carnation(150 + tn * 30, 300, 1.05 * (1 - 0.25 * Math.max(0, -tn)))
  if (o.medal) { L([[-150, 300], [-150, 360]], 18, '#2b4ea3'); L([[-150, 300], [-150, 360]], 6, '#d63a3a'); S(E(-150, 390, 32, 32, 12), { fill: '#e2b03c', shade: '#a37515', sd: [-6, -6], lw: 6, hl: [-160, 380, 8, 5] }) }
  ctx.restore()
  // head
  ctx.save(); ctx.translate(tn * 10, o.headY || 0); if (o.headTilt) ctx.rotate(o.headTilt)
  const ht = headTurn(tn, 112), X = ht.X, K = ht.K
  for (const ex of [-112, 112]) { const v = ht.V(ex); if (v < 0.12) continue; const xx = X(ex) + Math.sign(ex) * 6; S(E(xx, 10, 26 * clamp(1.4 - v, 0.6, 1), 42, 10), { fill: C.skin, shade: C.skinShade, lw: 8 }); L([[xx - 6 * Math.sign(ex), -6], [xx + 6 * Math.sign(ex), 12], [xx - 2 * Math.sign(ex), 30]], 4) }
  const far = (x) => (x * tn > 0 ? 1 - 0.1 * Math.abs(tn) : 1)
  const head = [[-92, -150], [-20, -178], [68, -162], [106, -92], [114, 0], [104, 80], [64, 150], [14, 180], [-48, 158], [-96, 92], [-110, 0], [-108, -90]].map(([hx, hy]) => [hx * far(hx) + (hy > 40 ? tn * 22 * (hy / 180) : 0), hy])
  S(head, { fill: C.skin, shade: C.skinShade, sd: [-26, -12], lw: 11, hatchSp: 14 })
  if (m.blush) { ctx.save(); ctx.beginPath(); smoothPath(head); ctx.clip(); ctx.fillStyle = 'rgba(230,40,40,0.35)'; ctx.fillRect(-150, -60, 300, 260); ctx.restore() }
  // hair (slicked, side part)
  S([[-122, -30], [-124, -118], [-70, -188], [20, -200], [96, -168], [122, -100], [104, -112], [70, -150], [-10, -150], [-40, -138], [-84, -96], [-100, -30]].map(([hx, hy]) => [hx * far(hx) + tn * 10 * (hy < -130 ? 1 : 0.4), hy]), { fill: C.hair, lw: 9, hl: [-30 + tn * 20, -170, 40, 9], hlCol: 'rgba(140,150,190,0.55)' })
  L([[-40 + tn * 10, -186], [-20 + tn * 10, -152]], 3, '#6b7395'); L([[10 + tn * 10, -192], [40 + tn * 10, -158]], 3, '#6b7395'); L([[50 + tn * 10, -182], [80 + tn * 10, -146]], 3, '#6b7395')
  // brows
  const look = o.look || [clamp(tn * 0.8, -1, 1), 0]
  brow(X(-42), -78 - m.brow[0], 64 * K(-42), 18, -m.tilt, C.hair)
  brow(X(52), -80 - m.brow[1], 70 * K(52), 20, m.tilt, C.hair)
  eye(X(-40), -36, 26 * K(-40), 15, { ...m, pk: K(-40) }, C.skin, look); eye(X(52), -38, 28 * K(52), 16, { ...m, pk: K(52) }, C.skin, look)
  L([[X(-70), -10], [X(-50), -2]], 3); L([[X(75), -10], [X(92), -4]], 3) // heavy lid bags
  // nose (long, pointed): points the way the face turns
  const nf = clamp((tn + 0.35) / 0.35, -1, 1) * (1 + 0.25 * Math.max(0, tn)), nb = X(14)
  const NX = (nx) => nb + (nx - 14) * nf
  S([[NX(14), -36], [NX(30), 0], [NX(60), 40], [NX(94), 62], [NX(78), 76], [NX(40), 78], [NX(16), 66]], { fill: C.skin, shade: C.skinShade, sd: [-10, -8], lw: 0, hatch: false })
  L([[NX(22), -20], [NX(34), 6], [NX(62), 40], [NX(94), 62], [NX(80), 76], [NX(46), 78], [NX(22), 68]], 8)
  S(E(NX(46), 66, 9, 5, 8, 0.3), { fill: '#6b3a22', lw: 0 })
  L([[X(-60), 40], [X(-40), 70]], 3) // cheekbone
  // pencil moustache + mouth (sit under the nose)
  const mx = (u) => X(42) + (u - 42) * K(42) + tn * 10
  S([[mx(-12), 98], [mx(14), 86], [mx(42), 88], [mx(40), 98], [mx(-10), 106]], { fill: C.hair, lw: 4, sharp: true }); S([[mx(46), 88], [mx(70), 82], [mx(100), 90], [mx(70), 100], [mx(46), 98]], { fill: C.hair, lw: 4, sharp: true })
  mouth(mx(42), 118, 76, m, talk, '#5c1414', K(42))
  L([[mx(-2), 150], [mx(40), 160], [mx(70), 148]], 3) // chin crease
  if (m.sweat) sweat(X(102) + 10, -60, t, 2)
  ctx.restore()
  if (o.arms && o.grip) { const [l, r] = o.arms; if (l) arm(-205, 300, l[0], l[1], -1, C.jacket, C.skin); if (r) arm(205, 300, r[0], r[1], 1, C.jacket, C.skin) }
  if (o.prop) o.prop()
  if (o.arms && o.grip) { for (const h of o.arms) if (h) gripHand(h[0], h[1], C.skin) }
  else if (o.arms) { const [l, r] = o.arms; if (l) arm(-205, 300, l[0], l[1], -1, C.jacket, C.skin); if (r) arm(205, 300, r[0], r[1], 1, C.jacket, C.skin) }
  if (o.after) o.after()
  ctx.restore()
}

// --------- ANDRE POISSON: bald dome, ginger fringe, walrus moustache, tiny round glasses, brown check
const POISSON = { skin: '#f2c29c', skinShade: '#d08f6b', hair: '#c8612a', hairShade: '#8f3d14', jacket: '#7a4b26', jacketShade: '#4f2e15', vest: '#d9a52b', vestShade: '#a2730f', bow: '#2e8a4f', bowShade: '#195a31' }
function drawPoisson(x, y, s, o = {}) {
  const C = POISSON, t = o.t ?? 0, talk = o.talk || 0, tn = o.turn || 0
  const m = liveMood(o.m || mood('eager'), t, 23, talk)
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s); noteChar(1)
  const chk = () => { checks(-320, 320, 150, 1500, 46, 'rgba(240,200,140,0.35)', 4); checks(-297, 320, 173, 1500, 46, 'rgba(40,20,5,0.25)', 2) }
  if (o.full) legs(C.jacket, C.jacketShade, '#2a1a10', 0)
  S(R(-60 + tn * 14, 120, 120, 100), { fill: C.skin, shade: C.skinShade, lw: 8 })
  ctx.save(); ctx.scale(1 - 0.07 * Math.abs(tn), 1)
  torso({ jacket: C.jacket, jacketShade: C.jacketShade, pattern: chk, vest: C.vest, vestShade: C.vestShade, bow: C.bow, bowShade: C.bowShade, turn: tn * 0.6 })
  ctx.restore()
  ctx.save(); ctx.translate(tn * 10, o.headY || 0); if (o.headTilt) ctx.rotate(o.headTilt)
  const ht = headTurn(tn, 142), X = ht.X, K = ht.K
  for (const ex of [-140, 140]) { const v = ht.V(ex); if (v < 0.12) continue; S(E(X(ex) + Math.sign(ex) * 4, 20, 30 * clamp(1.4 - v, 0.6, 1), 44, 10), { fill: C.skin, shade: C.skinShade, lw: 8 }) }
  const far = (hx) => (hx * tn > 0 ? 1 - 0.08 * Math.abs(tn) : 1)
  const head = [[-80, -150], [0, -172], [80, -150], [122, -80], [142, 10], [142, 92], [102, 158], [0, 184], [-102, 158], [-142, 92], [-142, 10], [-122, -80]].map(([hx, hy]) => [hx * far(hx) + (hy > 40 ? tn * 18 * (hy / 184) : 0), hy])
  S(head, { fill: C.skin, shade: C.skinShade, sd: [-28, -14], lw: 11, hl: [-40 + tn * 30, -125, 42, 18] })
  if (m.blush) { ctx.save(); ctx.beginPath(); smoothPath(head); ctx.clip(); const a = 0.25 + 0.25 * (o.blushAmt ?? 1); ctx.fillStyle = `rgba(225,30,30,${a})`; ctx.fillRect(-160, -200, 320, 400); ctx.restore() }
  circleFill(X(-88), 70, 26 * K(-88), 'rgba(235,90,90,0.35)'); circleFill(X(92), 70, 26 * K(92), 'rgba(235,90,90,0.35)')
  // ginger fringe tufts (the far one tucks in)
  const tuft = (sg) => { const pts = [[146, -50], [120, -84], [112, -40], [96, -70], [96, -10], [120, 10], [150, 0]].map(([hx, hy]) => [sg * hx, hy]); const cxT = sg * 125, k = clamp(ht.V(sg * 125) + 0.5, 0.35, 1.05); return pts.map(([hx, hy]) => [X(cxT) + (hx - cxT) * k + sg * 8, hy]) }
  S(tuft(-1), { fill: C.hair, shade: C.hairShade, sd: [-8, -6], lw: 7, sharp: true })
  S(tuft(1), { fill: C.hair, shade: C.hairShade, sd: [-8, -6], lw: 7, sharp: true })
  L([[X(-20), -150], [X(-10), -170], [X(8), -150]], 4, C.hair) // single sad hair
  const look = o.look || [clamp(tn * 0.8, -1, 1), 0]
  brow(X(-48), -66 - m.brow[0], 66 * K(-48), 22, -m.tilt, C.hair)
  brow(X(52), -66 - m.brow[1], 66 * K(52), 22, m.tilt, C.hair)
  eye(X(-48), -22, 20 * K(-48), 14, { ...m, pk: K(-48) }, C.skin, look); eye(X(52), -22, 20 * K(52), 14, { ...m, pk: K(52) }, C.skin, look)
  // tiny round glasses
  ctx.save(); ctx.lineWidth = LW(5); ctx.strokeStyle = '#2a1d12'
  for (const gx of [-48, 52]) { const k = K(gx); ctx.beginPath(); ctx.ellipse(X(gx), -22, 34 * k, 34, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(X(gx) - 12 * k, -34, 8 * k, 8, 0, 3.6, 4.6); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke(); ctx.strokeStyle = '#2a1d12' }
  ctx.beginPath(); ctx.moveTo(X(-48) + 34 * K(-48), -26); ctx.quadraticCurveTo(X(2), -36, X(52) - 34 * K(52), -26); ctx.stroke(); ctx.restore()
  // bulb nose (pushes out the way he turns)
  const nx = X(4) + tn * 14
  S(E(nx, 34, 40 * (1 - 0.1 * Math.abs(tn)), 32, 12), { fill: '#ec8f7d', shade: '#c4614f', sd: [-10, -8], lw: 8, hl: [nx - 12, 22, 10, 6], hatch: false })
  // mouth under walrus moustache
  const MX = (u) => X(4) + (u - 4) * K(4) + tn * 8
  mouth(MX(4), 132, 70, m, talk, '#5c1414', K(4))
  S([[-96, 102], [-70, 64], [-30, 58], [4, 70], [40, 58], [80, 64], [104, 102], [80, 116], [60, 96], [30, 112], [4, 98], [-24, 112], [-56, 96], [-78, 118]].map(([u, v]) => [MX(u), v - talk * 6]), { fill: C.hair, shade: C.hairShade, sd: [-10, -8], lw: 7 })
  L([[MX(-60), 80], [MX(-50), 100]], 3, C.hairShade); L([[MX(-20), 76], [MX(-14), 98]], 3, C.hairShade); L([[MX(30), 76], [MX(26), 98]], 3, C.hairShade); L([[MX(66), 80], [MX(58), 100]], 3, C.hairShade)
  if (m.sweat) { sweat(X(128), -80, t, 3); sweat(X(-120), -60, t + 0.4, 4) }
  ctx.restore()
  if (o.arms && o.grip) { const [l, r] = o.arms; if (l) arm(-205, 300, l[0], l[1], -1, C.jacket, C.skin); if (r) arm(205, 300, r[0], r[1], 1, C.jacket, C.skin) }
  if (o.prop) o.prop()
  if (o.arms && o.grip) { for (const h of o.arms) if (h) gripHand(h[0], h[1], C.skin) }
  else if (o.arms) { const [l, r] = o.arms; if (l) arm(-205, 300, l[0], l[1], -1, C.jacket, C.skin); if (r) arm(205, 300, r[0], r[1], 1, C.jacket, C.skin) }
  if (o.after) o.after()
  ctx.restore()
}

// --------- background dealers (variants: bowler + beard, flat cap + cigar, top hat + sideburns)
const DEALERS = [
  { skin: '#e6b48a', jacket: '#555a52', js: '#363a34', hat: 'bowler', beard: '#4a3a2c', hair: '#4a3a2c' },
  { skin: '#d9a07a', jacket: '#6d5a3c', js: '#463821', hat: 'cap', cigar: 1, hair: '#2a2420', moustache: 1 },
  { skin: '#f0caa6', jacket: '#3f4f5f', js: '#27323e', hat: 'top', sideburns: 1, hair: '#8a8a8a' },
]
function drawDealer(v, x, y, s, o = {}) {
  const D = DEALERS[v], t = o.t ?? 0, tn = o.turn || 0, talk = o.talk || 0
  const m = liveMood(o.m || mood('neutral'), t, 40 + v, talk)
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s); noteChar(1)
  S(R(-50 + tn * 12, 120, 100, 100), { fill: D.skin, lw: 8 })
  torso({ jacket: D.jacket, jacketShade: D.js, tie: '#5a2a2a', tieShade: '#3a1a1a', turn: tn * 0.6, pattern: () => stripes(-300, 300, 150, 900, 60, 'rgba(255,255,255,0.08)', 6) })
  ctx.save(); ctx.translate(tn * 8, 0)
  const ht = headTurn(tn, 120), X = ht.X, K = ht.K
  const head = [[-90, -130], [0, -150], [90, -130], [120, -40], [118, 60], [80, 140], [0, 165], [-80, 140], [-118, 60], [-120, -40]].map(([hx, hy]) => [hx + (hy > 40 ? tn * 16 * hy / 165 : 0), hy])
  for (const ex of [-118, 118]) { if (ht.V(ex) < 0.12) continue; S(E(X(ex) + Math.sign(ex) * 4, 10, 24, 36, 10), { fill: D.skin, lw: 7 }) }
  S(head, { fill: D.skin, shade: 'rgba(160,90,55,0.7)', sd: [-24, -12], lw: 10 })
  if (D.beard) S([[-118, 20], [-90, 140], [0, 205], [90, 140], [118, 20], [80, 70], [40, 110], [0, 112], [-40, 110], [-80, 70]].map(([u, w]) => [(Math.abs(u) < 118 ? X(u) : u) + tn * 8, w]), { fill: D.beard, shade: '#2a1f16', sd: [-10, -8], lw: 8 })
  if (D.sideburns) { if (ht.V(-105) > 0.15) S(R(X(-118), -40, 26, 110), { fill: D.hair, lw: 6 }); if (ht.V(105) > 0.15) S(R(X(118) - 26, -40, 26, 110), { fill: D.hair, lw: 6 }) }
  brow(X(-42), -60 - m.brow[0], 54 * K(-42), 16, -m.tilt, D.hair); brow(X(42), -60 - m.brow[1], 54 * K(42), 16, m.tilt, D.hair)
  const look = o.look || [clamp(tn * 0.8, -1, 1), 0]
  eye(X(-40), -22, 20 * K(-40), 13, { ...m, pk: K(-40) }, D.skin, look); eye(X(42), -22, 20 * K(42), 13, { ...m, pk: K(42) }, D.skin, look)
  const nb = X(0), nf = 1 + tn * 0.8
  S([[nb, -20], [nb + 26 * nf, 40], [nb + 12 * nf, 56], [nb - 14 * (1 - tn * 0.6), 52]], { fill: D.skin, shade: 'rgba(160,90,55,0.7)', sd: [-6, -6], lw: 7, hatch: false })
  const MX = (u) => X(0) + u * K(0) + tn * 8
  if (D.moustache) S([[MX(-50), 82], [MX(0), 66], [MX(50), 82], [MX(30), 92], [MX(0), 84], [MX(-30), 92]], { fill: D.hair, lw: 5 })
  mouth(MX(0), 100, 56, m, talk, '#5c1414', K(0))
  if (D.cigar && m.mouth !== 'o') { const cx0 = MX(30); S([[cx0, 100], [cx0 + 80, 112], [cx0 + 78, 128], [cx0 - 2, 114]], { fill: '#7a4a24', lw: 5, sharp: true }); glow(cx0 + 82, 120, 26, 'rgba(255,120,40,0.9)', 0.8); for (let k = 0; k < 3; k++) { const a = (t * 0.5 + k / 3) % 1; ctx.save(); ctx.globalAlpha = 0.35 * (1 - a); circleFill(cx0 + 90 + a * 40 + Math.sin(a * 9) * 10, 100 - a * 160, 12 + a * 22, '#d9d0c4'); ctx.restore() } }
  // hats
  if (D.hat === 'bowler') { S([[-150, -100], [150, -100], [130, -82], [-130, -82]], { fill: '#1d1a1a', lw: 8 }); S([[-100, -96], [-95, -170], [-40, -212], [40, -212], [95, -170], [100, -96]], { fill: '#24201f', lw: 9, hl: [-40, -185, 24, 9], hlCol: 'rgba(160,160,170,0.5)' }) }
  if (D.hat === 'cap') S([[-128, -70], [-110, -140], [0, -168], [110, -140], [170, -86], [120, -76], [-128, -60]].map(([u, w]) => [u + tn * 20, w]), { fill: '#5d5146', shade: '#3a3129', sd: [-10, -10], lw: 9, pattern: () => checks(-200, 200, -200, -40, 22, 'rgba(0,0,0,0.25)', 3) })
  if (D.hat === 'top') { S([[-140, -110], [140, -110], [120, -94], [-120, -94]], { fill: '#151313', lw: 8 }); S(R(-88, -300, 176, 196), { fill: '#1a1717', lw: 9, sharp: true }); S(R(-88, -150, 176, 30), { fill: '#6b1d24', lw: 5, sharp: true }) }
  if (m.sweat) sweat(X(110), -70, t, v + 5)
  ctx.restore()
  ctx.restore()
}
// police silhouette in kepi, whistle
function drawCop(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s); noteChar(1)
  const N = '#1d2742', NS = '#121a2e', skin = '#d9a988'
  legs(N, NS, '#0c0c10', o.stride || 0)
  S(R(-45, 120, 90, 100), { fill: skin, lw: 8 })
  torso({ jacket: N, jacketShade: NS, tie: '#121a2e' })
  circleFill(-40, 520, 10, '#d4b04a'); circleFill(-40, 620, 10, '#d4b04a'); circleFill(40, 520, 10, '#d4b04a'); circleFill(40, 620, 10, '#d4b04a')
  S([[-90, -120], [0, -140], [90, -120], [116, -30], [110, 60], [74, 136], [0, 160], [-74, 136], [-110, 60], [-116, -30]], { fill: skin, shade: '#a8735a', sd: [-22, -10], lw: 10 })
  const m = mood('shock', { brow: [-10, -10], tilt: 0.45, mouth: 'o' })
  brow(-40, -56, 56, 18, -m.tilt, '#1a1414'); brow(40, -56, 56, 18, m.tilt, '#1a1414')
  eye(-38, -18, 18, 12, { ...m, lid: 0.2, pupil: 6 }, skin); eye(40, -18, 18, 12, { ...m, lid: 0.2, pupil: 6 }, skin)
  S([[-50, 70], [0, 58], [50, 70], [24, 84], [-24, 84]], { fill: '#1a1414', lw: 4 })
  // whistle
  S(R(-14, 96, 70, 30), { fill: '#d8d8d0', lw: 5 }); L([[56, 110], [130, 160]], 4, '#d8d8d0')
  // kepi
  S([[-100, -80], [-104, -190], [104, -190], [100, -80]], { fill: N, lw: 9, sharp: true, pattern: () => { ctx.fillStyle = '#b2232f'; ctx.fillRect(-110, -200, 220, 40) } })
  S([[-110, -86], [120, -86], [150, -54], [-60, -60]], { fill: '#0e0e12', lw: 7 })
  if (o.arm) arm(205, 300, o.arm[0], o.arm[1], 1, N, skin, '#1d2742')
  ctx.restore()
}
