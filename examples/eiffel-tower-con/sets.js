// sets.js: places. Each draws its own layers (far = blurred/darker, near = blurred more, middle = sharp).

// ---------- shared bits
function cloud(x, y, s, col, sh) {
  const pts = [[-160, 30], [-150, -20], [-100, -50], [-40, -80], [30, -70], [80, -40], [140, -50], [180, 0], [170, 35]]
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  S(pts, { fill: col, shade: sh, sd: [10, -18], lw: 8, hatch: false }); ctx.restore()
}
function birds(t, seed, n, area, col = INK) {
  for (let i = 0; i < n; i++) {
    const x = area[0] + ((h2(seed, i) * area[2] + t * (40 + 30 * h2(seed, i + 5))) % area[2]), y = area[1] + h2(seed, i + 9) * area[3] + Math.sin(t * 2 + i) * 8
    const f = Math.sin(t * 10 + i * 2) * 8, s = 10 + 8 * h2(seed, i + 3)
    L([[x - s, y - f], [x - s * 0.3, y - 2], [x, y + 2], [x + s * 0.3, y - 2], [x + s, y - f]], 3.5, col)
  }
}
function smoke(x, y, t, seed, col = 'rgba(220,210,200,0.5)', s = 1) {
  for (let k = 0; k < 6; k++) {
    const a = (t * 0.35 + k / 6 + h2(seed, k) * 0.1) % 1
    ctx.save(); ctx.globalAlpha = 0.7 * (1 - a)
    circleFill(x + Math.sin(a * 6 + seed) * 20 * s + a * 60 * s, y - a * 220 * s, (14 + a * 40) * s, col); ctx.restore()
  }
}

// ---------- Eiffel Tower (origin at base centre, height ~1500)
function tower(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  const half = (h) => 16 + 290 * Math.pow(1 - h / 1450, 2.3)
  const outer = []
  for (let h = 0; h <= 1450; h += 90) outer.push([half(h), -h])
  outer.push([8, -1470])
  const left = outer.map(([a, b]) => [-a, b]).reverse()
  const body = [...outer, ...left]
  const arch = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); arch.push([Math.cos(a) * 150, -Math.sin(a) * 300]) }
  const archPts = [[170, 0], ...arch, [-170, 0]]
  const col = o.col || '#7b4a2c', sh = o.shade || '#3f2416'
  const cut = () => { ctx.beginPath(); polyPath(jpts(body, 1)); polyPath(archPts); ctx.moveTo(-70, -470); ctx.lineTo(0, -760); ctx.lineTo(70, -470); ctx.closePath() }
  ctx.save(); cut(); ctx.fillStyle = col; ctx.fill('evenodd'); ctx.clip('evenodd')
  // right side in shadow
  ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(400, 0); ctx.lineTo(400, -1600); ctx.lineTo(0, -1600); ctx.fill()
  // lattice
  ctx.strokeStyle = 'rgba(15,8,4,0.75)'; ctx.lineWidth = LW(3); ctx.beginPath()
  for (let k = -1600; k < 400; k += 46) { ctx.moveTo(-400, k); ctx.lineTo(400, k + 400); ctx.moveTo(400, k); ctx.lineTo(-400, k + 400) }
  ctx.stroke()
  // rim light
  if (o.rim) { ctx.strokeStyle = o.rim; ctx.lineWidth = 18; ctx.beginPath(); polyPath(left, false); ctx.stroke() }
  ctx.restore()
  ctx.save(); cut(); ctx.lineWidth = LW(9); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore()
  // platforms
  for (const [h, th, ex] of [[430, 44, 50], [800, 32, 36], [1300, 22, 22]]) {
    const w = half(h) + ex
    S(R(-w, -h - th / 2, w * 2, th), { fill: col, shade: sh, sd: [-14, -6], lw: 7, sharp: true, pattern: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let xx = -w; xx < w; xx += 22) ctx.fillRect(xx, -h - th / 2, 8, th) } })
    if (o.lights) for (let xx = -w + 15; xx < w; xx += 30) circleFill(xx, -h + th / 2 + 6, 5, 'rgba(255,220,140,0.95)')
  }
  L([[0, -1470], [0, -1560]], 7)
  if (o.lights) glow(0, -1340, 120, 'rgba(255,200,120,0.6)', 0.7)
  ctx.restore()
}

// ---------- PARIS at dusk
function haussmann(x, y, w, h, seed, lit = 0.5) {
  // facade
  S(R(x, y, w, h), { fill: '#e7cf9f', shade: '#b89a69', sd: [-26, 0], lw: 9, sharp: true })
  // mansard roof
  S([[x - 14, y + 6], [x + 20, y - 110], [x + w - 20, y - 110], [x + w + 14, y + 6]], { fill: '#46607a', shade: '#2c3e52', sd: [-20, 0], lw: 9, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; for (let k = y - 110; k < y; k += 18) { ctx.beginPath(); ctx.moveTo(x - 20, k); ctx.lineTo(x + w + 20, k); ctx.stroke() } } })
  // chimneys
  for (let k = 0; k < 2; k++) { const cx = x + w * (0.25 + 0.5 * k); S(R(cx - 18, y - 170, 36, 66), { fill: '#a0614a', lw: 7, sharp: true }); smoke(cx, y - 180, T, seed + k, 'rgba(225,215,205,0.45)', 0.8) }
  // dormers
  for (let i = 0; i < 3; i++) { const dx = x + w * (0.2 + i * 0.3) - 22; S([[dx, y - 20], [dx, y - 70], [dx + 22, y - 96], [dx + 44, y - 70], [dx + 44, y - 20]], { fill: '#e7cf9f', lw: 6, sharp: true }); S(R(dx + 10, y - 66, 24, 40), { fill: h2(seed, i + 40) < lit ? '#ffc56b' : '#2e3a4a', lw: 4, sharp: true }) }
  // windows + balconies
  const cols = Math.max(2, Math.floor(w / 95)), rows = Math.floor((h - 60) / 150)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + (w / cols) * (c + 0.5) - 26, wy = y + 50 + r * 150
    const on = h2(seed, r * 10 + c) < lit
    S(R(wx, wy, 52, 92), { fill: on ? '#ffc56b' : '#2b3646', lw: 5, sharp: true })
    if (on) glow(wx + 26, wy + 46, 70, 'rgba(255,180,90,0.5)', 0.6)
    L([[wx + 26, wy], [wx + 26, wy + 92]], 3); L([[wx, wy + 40], [wx + 52, wy + 40]], 3)
    // balcony rail
    L([[wx - 10, wy + 96], [wx + 62, wy + 96]], 5)
    for (let k = 0; k <= 4; k++) L([[wx - 6 + k * 17, wy + 96], [wx - 6 + k * 17, wy + 120]], 3)
    L([[wx - 10, wy + 120], [wx + 62, wy + 120]], 5)
  }
}
function streetLamp(x, y, s, t, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  S(R(-12, -520, 24, 520), { fill: '#1f2a2e', lw: 7, sharp: true })
  S([[-40, 0], [40, 0], [26, -40], [-26, -40]], { fill: '#1f2a2e', lw: 7, sharp: true })
  S([[-34, -560], [34, -560], [44, -640], [-44, -640]], { fill: '#ffd88a', lw: 7, sharp: true })
  S([[-56, -640], [56, -640], [0, -690]], { fill: '#1f2a2e', lw: 7, sharp: true })
  const fl = 0.85 + 0.15 * h2(Math.floor(t * 9), seed)
  glow(0, -600, 260, 'rgba(255,190,90,0.85)', fl)
  ctx.restore()
}
function parisSky(t, o = {}) {
  const g = ctx.createLinearGradient(0, -400, 0, 1500)
  g.addColorStop(0, '#0f2f3f'); g.addColorStop(0.35, '#1f5c69'); g.addColorStop(0.68, '#e9874a'); g.addColorStop(0.85, '#f7be66'); g.addColorStop(1, '#f7cf80')
  ctx.fillStyle = g; ctx.fillRect(-600, -600, W + 1200, H + 1200)
  glow(620, 1180, 520, 'rgba(255,190,110,0.8)', 0.8)
  for (let i = 0; i < 26; i++) circleFill(h2(3, i) * W * 1.4 - 150, -300 + h2(4, i) * 500, 2 + 2 * h2(5, i), `rgba(255,250,220,${0.4 + 0.5 * h2(Math.floor(t * 3), i)})`)
  cloud(160 + t * 12, 260, 1.1, '#f0a77b', '#c9705a'); cloud(860 - t * 9, 470, 0.9, '#f2b98a', '#cf7f60')
  cloud(500 + t * 7, 80, 1.3, '#4f7f86', '#2f5a63'); cloud(-60 + t * 10, 700, 0.8, '#f7c792', '#d98d62')
  birds(t, 7, 6, [0, 300, W, 400])
}
function parisFar(t) {
  // distant roofline
  ctx.fillStyle = '#5d4a5c'
  ctx.beginPath(); ctx.moveTo(-600, 1500)
  for (let x = -600; x <= W + 600; x += 70) { const hh = 1250 - 120 * h2(11, x) - (h2(12, x) < 0.2 ? 120 : 0); ctx.lineTo(x, hh); ctx.lineTo(x + 70, hh) }
  ctx.lineTo(W + 600, 1500); ctx.fill()
  for (let i = 0; i < 70; i++) { const x = -600 + h2(13, i) * (W + 1200), y = 1230 + h2(14, i) * 220; if (h2(15, i) < 0.6) { ctx.fillStyle = 'rgba(255,200,110,0.9)'; ctx.fillRect(x, y, 10, 14) } }
}
function parisMid(t, o = {}) {
  haussmann(-560, 860, 470, 760, 21, 0.55)
  haussmann(-80, 1060, 300, 560, 22, 0.4)
  haussmann(840, 980, 360, 660, 23, 0.5)
  haussmann(1210, 820, 470, 800, 24, 0.55)
  // street
  S([[-700, 1600], [W + 700, 1600], [W + 700, 2500], [-700, 2500]], { fill: '#5b4840', lw: 9, sharp: true, pattern: () => { for (let r = 0; r < 18; r++) for (let c = -12; c < 30; c++) { const x = c * 70 + (r % 2) * 35, y = 1620 + r * 34 + r * r * 1.4; ctx.fillStyle = h2(r, c) < 0.5 ? '#6d574c' : '#4d3c35'; ctx.beginPath(); ctx.ellipse(x, y, 30 + r, 12 + r * 0.6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3; ctx.stroke() } } })
  glow(540, 1640, 500, 'rgba(255,170,80,0.35)', 1)
  streetLamp(140, 1640, 1.0, t, 1); streetLamp(940, 1640, 1.0, t, 2)
}
function parisNear(t, o = {}) {
  // big blurred lamp post + iron railing at the edge
  S(R(-40, -200, 70, 2400), { fill: '#141b1e', lw: 10, sharp: true })
  S([[-100, 1880], [W + 100, 1880], [W + 100, 2300], [-100, 2300]], { fill: '#1a1414', lw: 0 })
  for (let k = 0; k < 14; k++) L([[k * 90, 1760], [k * 90, 1900]], 12, '#1a1414')
  L([[-50, 1770], [W + 50, 1770]], 14, '#1a1414')
  if (o.leaves) for (let i = 0; i < 8; i++) S(E(W - 60 + h2(30, i) * 140, -40 + h2(31, i) * 300, 70, 40, 10, h2(32, i) * 3), { fill: '#24392a', lw: 8 })
}
function parisCloseNear(t) {
  // close-up foreground: a lamp post edge on the left, chestnut leaves top right, a pigeon flapping past low
  S(R(-10, -300, 130, 2600), { fill: '#141b1e', shade: '#0a0f10', sd: [-30, 0], lw: 12, sharp: true })
  S(E(55, 1500, 100, 40, 12), { fill: '#1c2528', lw: 10 })
  for (let i = 0; i < 9; i++) { const a = h2(32, i) * 3 + Math.sin(t * 1.3 + i) * 0.08; S(E(W - 150 + h2(30, i) * 220, 20 + h2(31, i) * 380, 95, 48, 10, a), { fill: i % 2 ? '#2c4a30' : '#22392a', shade: '#16261b', sd: [-12, -10], lw: 10, hatch: false }) }
  const px = ((t * 260 + 200) % 1700) - 300, py = 1650 - Math.sin(t * 2) * 40, f = Math.sin(t * 18) * 40
  S([[px - 80, py - f], [px - 20, py - 10], [px + 60, py - 6], [px + 90, py + 10], [px + 40, py + 26], [px - 30, py + 20]], { fill: '#5b6070', lw: 10 })
}
function paris(c, t, o = {}) {
  inLayer(c, 0.25, () => parisSky(t, o))
  inLayer(c, 0.45, () => parisFar(t), { blur: 3, bright: 0.85 })
  inLayer(c, 0.6, () => tower(o.towerX ?? 540, o.towerY ?? 1420, o.towerS ?? 0.8, { rim: 'rgba(255,170,90,0.85)', lights: true }), { blur: o.towerBlur ?? 1, bright: 0.95 })
  inLayer(c, 0.85, () => parisMid(t, o), { blur: o.midBlur ?? 2, bright: 0.85 })
  if (o.chars) charLayer(c, o.chars, { light: { x: -0.75, y: -0.65, rim: 'rgba(255,176,96,0.95)' } })
  if (o.near === 'close') inLayer(c, 1.6, () => parisCloseNear(t), { blur: 10 })
  else if (o.near !== false) inLayer(c, 1.5, () => parisNear(t, o), { blur: 7 })
}

// ---------- HOTEL SALON (deep red + gold + cream)
function painting(x, y, w, h, seed) {
  S(R(x - 22, y - 22, w + 44, h + 44), { fill: '#d4a032', shade: '#8f6716', sd: [-10, -10], lw: 8, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(90,50,0,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(x - 12, y - 12, w + 24, h + 24) } })
  S(R(x, y, w, h), { fill: '#7aa0a8', lw: 5, sharp: true, pattern: () => {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#9cc2c4'); g.addColorStop(1, '#e8c98a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h)
    ctx.fillStyle = '#4f6e3c'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + h * 0.6); ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.35, x + w * 0.6, y + h * 0.62); ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.5, x + w, y + h * 0.65); ctx.lineTo(x + w, y + h); ctx.fill()
    ctx.fillStyle = '#2f4a2a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x + w * (0.15 + i * 0.22), y + h * 0.72, 14, 30, 0, 0, 7); ctx.fill() }
  } })
}
function chandelier(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  L([[0, -400], [0, 0]], 8)
  S(E(0, 20, 50, 40, 12), { fill: '#d9a835', shade: '#8f6716', lw: 7 })
  for (let i = -3; i <= 3; i++) {
    const ax = i * 70
    L([[0, 30], [ax * 0.6, 70], [ax, 50]], 9, '#d9a835'); L([[0, 30], [ax * 0.6, 70], [ax, 50]], 3)
    S(R(ax - 8, 10, 16, 40), { fill: '#fff4dc', lw: 4, sharp: true })
    const fl = 0.8 + 0.2 * h2(Math.floor(t * 10), i + 9)
    S([[ax, -22], [ax + 8, 0], [ax, 10], [ax - 8, 0]], { fill: '#ffcf5a', lw: 3 })
    glow(ax, -4, 90, 'rgba(255,190,90,0.9)', fl)
  }
  for (let i = 0; i < 9; i++) S(E(-120 + i * 30, 110 + Math.abs(i - 4) * -6, 7, 12, 6), { fill: '#e8f4ff', lw: 3 })
  ctx.restore()
}
function hotelWall(t) {
  S(R(-700, -300, W + 1400, 2700), { fill: '#8c1c26', lw: 0, sharp: true, pattern: () => { diamonds(-700, W + 700, -300, 1300, 80, 18, 'rgba(230,170,70,0.28)'); dots(-660, W + 700, -260, 1300, 80, 4, 'rgba(255,210,120,0.25)') } })
  // wainscot
  S(R(-700, 1000, W + 1400, 1400), { fill: '#4a2616', shade: '#2e170c', sd: [0, -30], lw: 9, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(230,170,70,0.5)'; ctx.lineWidth = 5; for (let x = -680; x < W + 700; x += 200) { ctx.strokeRect(x, 1040, 160, 220); ctx.strokeRect(x, 1300, 160, 220) } } })
  S(R(-700, 1560, W + 1400, 900), { fill: '#3a1a10', lw: 9, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 5; for (let y = 1600; y < 2460; y += 70) { ctx.beginPath(); ctx.moveTo(-700, y); ctx.lineTo(W + 700, y); ctx.stroke() } } })
  L([[-700, 1000], [W + 700, 1000]], 14, '#d4a032')
  painting(-420, 380, 260, 330, 1); painting(380, 330, 320, 250, 2); painting(1080, 380, 240, 320, 3)
  // tall window + curtains
  S(R(-640, 200, 170, 700), { fill: '#1d3354', lw: 8, sharp: true, pattern: () => { for (let i = 0; i < 12; i++) circleFill(-640 + h2(40, i) * 170, 220 + h2(41, i) * 300, 3, '#fff6d0'); stripes(-640, -470, 200, 900, 57, '#3a2a20', 6) } })
  for (const cx of [-690, 1300]) S([[cx, 120], [cx + 150, 120], [cx + 120, 500], [cx + 170, 1000], [cx - 10, 1000], [cx + 30, 500]], { fill: '#e8d6aa', shade: '#b69a62', sd: [-30, 0], lw: 9, pattern: () => stripes(cx - 20, cx + 200, 120, 1000, 36, 'rgba(120,80,30,0.35)', 5) })
  chandelier(540, 150, 1.1, t)
}
function hotelTable(x0, x1, y) {
  S([[x0, y], [x1, y], [x1 + 40, y + 240], [x0 - 40, y + 240]], { fill: '#f4ecd8', shade: '#c9b993', sd: [0, -40], lw: 10, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(150,120,70,0.35)'; ctx.lineWidth = 4; for (let x = x0; x < x1; x += 90) { ctx.beginPath(); ctx.moveTo(x, y + 80); ctx.lineTo(x - 10, y + 240); ctx.stroke() } } })
  S([[x0 - 40, y + 240], [x1 + 40, y + 240], [x1 + 40, y + 600], [x0 - 40, y + 600]], { fill: '#3a1e12', lw: 9, sharp: true })
}
function tableProps(x0, x1, y, t) {
  for (let x = x0 + 80, i = 0; x < x1 - 40; x += 220, i++) {
    // wine glass
    S([[x - 22, y - 70], [x + 22, y - 70], [x + 16, y - 30], [x, y - 20], [x - 16, y - 30]], { fill: 'rgba(160,20,40,0.85)', lw: 5, hl: [x - 8, y - 56, 4, 8] })
    L([[x, y - 20], [x, y + 10]], 5); L([[x - 18, y + 12], [x + 18, y + 12]], 6)
    // papers
    ctx.save(); ctx.translate(x + 90, y + 40); ctx.rotate(-0.1 + 0.2 * h2(i, 2)); S(R(-50, -30, 100, 66), { fill: '#fbf3dd', lw: 5, sharp: true }); squiggles(-38, -14, 76, 4, 13, 'rgba(60,40,30,0.5)', i); ctx.restore()
  }
  // candlesticks
  for (const x of [x0 + 20, x1 - 20]) { S(R(x - 12, y - 120, 24, 120), { fill: '#d9a835', lw: 6, sharp: true }); S(R(x - 8, y - 180, 16, 60), { fill: '#fff4dc', lw: 4, sharp: true }); S([[x, y - 210], [x + 8, y - 186], [x, y - 178], [x - 8, y - 186]], { fill: '#ffcf5a', lw: 3 }); glow(x, y - 192, 120, 'rgba(255,190,90,0.9)', 0.9 + 0.1 * h2(Math.floor(t * 10), x)) }
}
function hotelCloseNear(t, side = 1) {
  // close-up foreground: candle + wine glass at the bottom, curtain fold at the edge
  ctx.save(); if (side < 0) { ctx.translate(W, 0); ctx.scale(-1, 1) }
  S([[W - 120, -200], [W + 200, -200], [W + 200, 2200], [W - 60, 2200], [W - 150, 1100]], { fill: '#6e0f18', shade: '#3e0810', sd: [40, 0], lw: 12, pattern: () => stripes(W - 200, W + 200, -200, 2200, 44, 'rgba(0,0,0,0.25)', 9) })
  S(R(60, 1560, 70, 500), { fill: '#fff4dc', shade: '#d8c8a8', sd: [-14, 0], lw: 10, sharp: true }); S(R(20, 1700, 150, 400), { fill: '#d9a835', shade: '#8f6716', sd: [-20, 0], lw: 10, sharp: true })
  const fl = 0.85 + 0.15 * h2(Math.floor(t * 10), 7)
  S([[95, 1470 - 12 * fl], [118, 1530], [95, 1556], [72, 1530]], { fill: '#ffcf5a', lw: 5 }); glow(95, 1520, 260, 'rgba(255,190,90,0.9)', fl)
  S([[220, 1700], [330, 1700], [318, 1800], [275, 1830], [232, 1800]], { fill: 'rgba(150,20,40,0.85)', lw: 9, hl: [250, 1730, 8, 18] }); L([[275, 1830], [275, 1920]], 10)
  ctx.restore()
}
function hotelNear(t) {
  S([[-200, -100], [40, -100], [10, 900], [70, 2100], [-200, 2100]], { fill: '#6e0f18', shade: '#3e0810', sd: [-40, 0], lw: 10, pattern: () => stripes(-200, 200, -100, 2100, 40, 'rgba(0,0,0,0.25)', 8) })
  S(E(980, 1900, 240, 120, 14), { fill: '#d9a835', shade: '#8f6716', lw: 10 })
}

// ---------- MINISTRY OFFICE (royal blue + gold)
function frenchFlag(x, y, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  S(R(-8, -20, 16, 900), { fill: '#c9a24a', lw: 6, sharp: true }); S(E(0, -30, 18, 18, 8), { fill: '#e2b03c', lw: 5 })
  const cols = ['#24479e', '#f7f2e6', '#d02b36']
  for (let k = 0; k < 3; k++) {
    const pts = []
    for (let i = 0; i <= 6; i++) { const u = i / 6, wav = Math.sin(t * 4 + u * 5) * 14 * u; pts.push([8 + (k + u) * 110, 0 + wav]) }
    for (let i = 6; i >= 0; i--) { const u = i / 6, wav = Math.sin(t * 4 + u * 5) * 14 * u; pts.push([8 + (k + u) * 110, 300 + wav]) }
    const q = []; for (let i = 0; i <= 3; i++) { const u = (k + i / 3) / 3, wv = Math.sin(t * 4 + u * 5 * 3) * 18 * u; q.push([8 + u * 330, wv]) }
    for (let i = 3; i >= 0; i--) { const u = (k + i / 3) / 3, wv = Math.sin(t * 4 + u * 5 * 3) * 18 * u; q.push([8 + u * 330, 300 + wv]) }
    S(q, { fill: cols[k], lw: 6, sharp: true })
  }
  ctx.restore()
}
function ministry(c, t, o = {}) {
  inLayer(c, 0.5, () => {
    S(R(-600, -400, W + 1200, 2600), { fill: '#1f3f8a', lw: 0, sharp: true, pattern: () => { diamonds(-600, W + 600, -400, 2200, 90, 22, 'rgba(226,176,60,0.35)'); stripes(-600, W + 600, -400, 2200, 180, 'rgba(226,176,60,0.25)', 6) } })
    // window with Paris roofs
    S(R(560, 180, 360, 620), { fill: '#e99a55', lw: 10, sharp: true, pattern: () => { const g = ctx.createLinearGradient(0, 180, 0, 800); g.addColorStop(0, '#2a6a76'); g.addColorStop(1, '#f2b46a'); ctx.fillStyle = g; ctx.fillRect(560, 180, 360, 620); ctx.fillStyle = '#5d4a5c'; for (let x = 560; x < 920; x += 50) ctx.fillRect(x, 640 - 80 * h2(x, 1), 50, 200); stripes(560, 920, 180, 800, 120, '#e8dcc0', 10) } })
    L([[560, 490], [920, 490]], 10, '#e8dcc0')
    painting(-260, 260, 300, 380, 4)
    frenchFlag(160, 160, t, 1)
    // bookshelf
    S(R(-560, 820, 420, 900), { fill: '#5a3218', lw: 9, sharp: true, pattern: () => { for (let r = 0; r < 5; r++) for (let b = 0; b < 12; b++) { ctx.fillStyle = ['#8a2a2a', '#2a4a7a', '#c9a24a', '#2f5a3a'][(r + b) % 4]; ctx.fillRect(-540 + b * 33, 840 + r * 170 + 30 * h2(r, b), 26, 130 - 30 * h2(r, b)) } } })
    // desk with telegraph key and letters
    S(R(380, 1180, 900, 700), { fill: '#6a3a1c', shade: '#3e200e', sd: [0, -30], lw: 10, sharp: true })
    S(R(560, 1110, 160, 70), { fill: '#3a3a3a', lw: 7, sharp: true }); S(R(600, 1060, 90, 20), { fill: '#c9a24a', lw: 6, sharp: true }); S(E(700, 1060, 20, 14, 8), { fill: '#1a1a1a', lw: 5 })
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(860 + i * 14, 1150 - i * 12); ctx.rotate(-0.15 + i * 0.08); S(R(-70, -40, 140, 80), { fill: '#f6ecd2', lw: 5, sharp: true }); L([[-70, -40], [0, 5], [70, -40]], 3); ctx.restore() }
  }, { blur: 3, bright: 0.85 })
  if (o.chars) charLayer(c, o.chars, { light: { x: 0.8, y: -0.6, rim: 'rgba(255,224,170,0.9)' } })
  inLayer(c, 1.4, () => { S(R(-200, 1500, 600, 600), { fill: '#3e200e', lw: 10, sharp: true }); S(E(80, 1490, 120, 50, 12), { fill: '#e2b03c', shade: '#a37515', lw: 9 }) }, { blur: 8 })
  dust(18, 4, t)
}

// ---------- CAFE (Lustig reads the paper)
function cafe(c, t, o = {}) {
  inLayer(c, 0.5, () => {
    S(R(-600, -400, W + 1200, 2600), { fill: '#2e5d55', lw: 0, sharp: true, pattern: () => stripes(-600, W + 600, -400, 2200, 64, 'rgba(255,255,255,0.06)', 18) })
    // big window to the street + tower
    S(R(-200, 120, 1400, 980), { fill: '#f0a868', lw: 12, sharp: true, pattern: () => { ctx.save(); ctx.translate(0, 0); const g = ctx.createLinearGradient(0, 120, 0, 1100); g.addColorStop(0, '#2a6a76'); g.addColorStop(0.7, '#f2a160'); g.addColorStop(1, '#f7c37a'); ctx.fillStyle = g; ctx.fillRect(-200, 120, 1400, 980); tower(760, 1130, 0.62, { rim: 'rgba(255,170,90,0.85)' }); ctx.fillStyle = '#5d4a5c'; for (let x = -200; x < 1200; x += 60) ctx.fillRect(x, 950 - 90 * h2(x, 3), 60, 200); ctx.restore() } })
    L([[500, 120], [500, 1100]], 14, '#3a2416'); L([[-200, 560], [1200, 560]], 10, '#3a2416')
    // awning edge
    S([[-300, 40], [1300, 40], [1300, 200], [-300, 200]], { fill: '#b8262f', lw: 10, sharp: true, pattern: () => { for (let x = -300; x < 1300; x += 120) { ctx.fillStyle = '#f2ead6'; ctx.fillRect(x, 40, 60, 160) } } })
    for (let x = -300; x < 1300; x += 60) S([[x, 196], [x + 60, 196], [x + 30, 240]], { fill: (x / 60) % 2 ? '#f2ead6' : '#b8262f', lw: 5, sharp: true })
    // hanging lamp
    L([[200, 240], [200, 380]], 5); S([[150, 380], [250, 380], [270, 440], [130, 440]], { fill: '#2f4a3a', lw: 7, sharp: true }); glow(200, 450, 220, 'rgba(255,200,110,0.8)', 0.8 + 0.1 * h2(Math.floor(t * 8), 3))
    // bottles shelf
    S(R(-200, 1100, 1400, 30), { fill: '#5a3218', lw: 7, sharp: true })
    for (let i = 0; i < 9; i++) { const x = -150 + i * 150; S([[x - 20, 1100], [x - 20, 1020], [x - 8, 990], [x - 8, 960], [x + 8, 960], [x + 8, 990], [x + 20, 1020], [x + 20, 1100]], { fill: ['#2f6b3a', '#7a2a2a', '#c9a24a'][i % 3], lw: 6, sharp: true, hl: [x - 8, 1040, 4, 14] }) }
  }, { blur: 4, bright: 0.85 })
  if (o.chars) charLayer(c, o.chars, { light: { x: -0.6, y: -0.8, rim: 'rgba(255,206,130,0.95)' } })
  inLayer(c, 1.5, () => {
    S(R(-60, -300, 110, 2600), { fill: '#3a2416', lw: 10, sharp: true })
    S(E(860, 1840, 300, 90, 16), { fill: '#e8dcc0', shade: '#b8a880', lw: 10 })
    S([[760, 1760], [880, 1760], [870, 1830], [770, 1830]], { fill: '#f6f0e2', lw: 8 }); S(E(820, 1762, 60, 14, 10), { fill: '#4a2a14', lw: 5 })
    smoke(820, 1740, t, 9, 'rgba(255,255,255,0.4)', 0.6)
  }, { blur: 7 })
}

// ---------- FORGER'S DESK (top-down, deep green + amber)
function forgerDesk(c, t, o = {}) {
  inLayer(c, 0.8, () => {
    S(R(-600, -400, W + 1200, 2700), { fill: '#24402f', lw: 0, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 4; for (let y = -400; y < 2300; y += 26) { ctx.beginPath(); ctx.moveTo(-600, y + Math.sin(y) * 5); ctx.lineTo(W + 600, y); ctx.stroke() } } })
    S(R(-60, 140, 1200, 1700), { fill: '#2f5a3e', shade: '#1d3a28', sd: [-20, -20], lw: 10, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(226,176,60,0.6)'; ctx.lineWidth = 6; ctx.strokeRect(-30, 170, 1140, 1640) } })
    // lamp pool
    glow(560, 900, 900, 'rgba(255,200,110,0.55)', 1)
    // stack of blank letterheads with fancy border
    for (let i = 3; i >= 0; i--) { ctx.save(); ctx.translate(560 + i * 14, 900 + i * 10); ctx.rotate(-0.04 + i * 0.03); S(R(-300, -400, 600, 800), { fill: '#fbf3dd', shade: '#d8c9a2', sd: [-12, -12], lw: 8, sharp: true, hatch: false }); ctx.restore() }
    ctx.save(); ctx.translate(560, 900); ctx.rotate(-0.04)
    ctx.strokeStyle = '#2a4a8a'; ctx.lineWidth = 6; ctx.strokeRect(-270, -370, 540, 740); ctx.lineWidth = 2; ctx.strokeRect(-258, -358, 516, 716)
    S(E(0, -290, 40, 40, 12), { fill: '#2a4a8a', lw: 4 }); diamonds(-250, 250, -340, -330, 40, 8, '#2a4a8a')
    squiggles(-200, -200, 400, 3, 26, 'rgba(42,74,138,0.7)', 3); squiggles(-220, -40, 440, 9, 30, 'rgba(40,30,20,0.45)', 4)
    if (o.stamped) { ctx.save(); ctx.globalAlpha = 0.85 * o.stamped; ctx.translate(110, 230); ctx.rotate(-0.2); ctx.strokeStyle = '#b3141f'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 110, 0, 7); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 88, 0, 7); ctx.stroke(); ctx.fillStyle = '#b3141f'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 22 : 54, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) } ctx.fill(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; circleFill(Math.cos(a) * 99, Math.sin(a) * 99, 5, '#b3141f') } ctx.restore() }
    ctx.restore()
    // ink pots, quill, magnifier, wax stick
    S(E(140, 360, 80, 80, 14), { fill: '#1a1a24', shade: '#000', lw: 9, hl: [116, 330, 18, 10] }); S(E(140, 360, 44, 44, 12), { fill: '#202a5a', lw: 5 })
    S(E(960, 340, 70, 70, 14), { fill: '#3a1010', lw: 9, hl: [940, 316, 14, 8] }); S(E(960, 340, 36, 36, 12), { fill: '#a01a24', lw: 5 })
    S([[170, 380], [380, 600], [400, 590], [190, 360]], { fill: '#f2ead6', lw: 5, sharp: true })
    for (let k = 0; k < 6; k++) L([[190 + k * 32, 380 + k * 34], [150 + k * 32, 420 + k * 34]], 3)
    S(E(970, 1550, 120, 120, 16), { fill: 'rgba(200,230,255,0.25)', lw: 14, ink: '#8a6a2a', hl: [930, 1510, 30, 16] }); S([[1040, 1640], [1180, 1800], [1150, 1830], [1010, 1670]], { fill: '#5a3218', lw: 8, sharp: true })
    S([[90, 1500], [300, 1600], [290, 1630], [80, 1530]], { fill: '#b3141f', lw: 7, sharp: true })
    for (let i = 0; i < 4; i++) S(E(120 + i * 30, 1720 + i * 8, 22, 22, 10), { fill: '#d4a032', lw: 5, hl: [112 + i * 30, 1712, 6, 4] })
  }, { blur: o.blur ?? 0 })
  dust(14, 6, t, 'rgba(255,220,150,0.6)')
}
function stampTool(x, y, s, lift) {
  ctx.save(); ctx.translate(x, y)
  // shadow on paper gets smaller as it lifts
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(lift * 60, lift * 80, 120 * (1 - lift * 0.2), 120 * (1 - lift * 0.2), 0, 0, 7); ctx.fill(); ctx.restore()
  ctx.translate(0, -lift * 260); ctx.scale(s * (1 + lift * 0.35), s * (1 + lift * 0.35))
  S(E(0, 0, 120, 120, 16), { fill: '#3a2414', shade: '#1f120a', sd: [-14, -14], lw: 10 })
  S(E(0, 0, 70, 70, 14), { fill: '#7a4a24', shade: '#4a2a14', sd: [-10, -10], lw: 8, hl: [-20, -24, 18, 10] })
  // forger's hand + sleeve from below-right
  limb([[520, 640], [300, 330], [120, 130]], 170, '#5b4a3a', 12)
  limb([[200, 220], [110, 120]], 150, '#f2ead6', 10)
  S([[-70, -60], [10, -100], [100, -70], [140, 10], [110, 90], [20, 110], [-60, 70], [-90, 0]], { fill: '#e2ad84', shade: '#b97f58', sd: [-16, -14], lw: 10, hatch: false })
  for (let k = 0; k < 4; k++) { L([[-60 + k * 42, -70 + k * 4], [-40 + k * 42, -20 + k * 6]], 5); S(E(-48 + k * 42, -76 + k * 4, 16, 10, 8), { fill: '#eab894', lw: 4 }) }
  S([[-90, 10], [-130, 40], [-120, 70], [-70, 60]], { fill: '#e2ad84', lw: 7 })
  ctx.restore()
}

// ---------- TRAIN TO AUSTRIA (cool blue + cream)
function trainWindow(t, speed, o = {}) {
  // landscape outside: sky, far mountains (slow), trees (fast), poles (fastest)
  ctx.save(); ctx.beginPath(); ctx.rect(120, 260, 840, 700); ctx.clip()
  const g = ctx.createLinearGradient(0, 260, 0, 960); g.addColorStop(0, '#7fb4d6'); g.addColorStop(1, '#e8f0e6'); ctx.fillStyle = g; ctx.fillRect(120, 260, 840, 700)
  cloud(300 - t * 20, 360, 0.6, '#ffffff', '#cfdbe6'); cloud(800 - t * 15, 330, 0.5, '#ffffff', '#cfdbe6')
  const off1 = (t * speed * 0.15) % 600
  for (let k = -1; k < 4; k++) { const x = 120 + k * 300 - off1 * 0.5; S([[x - 60, 900], [x + 140, 470 + 60 * h2(k + 40, 1)], [x + 340, 900]], { fill: '#5d7fa6', shade: '#3e5e86', sd: [-30, 0], lw: 8, sharp: true }); S([[x + 90, 560 + 60 * h2(k + 40, 1)], [x + 140, 470 + 60 * h2(k + 40, 1)], [x + 190, 560 + 60 * h2(k + 40, 1)], [x + 160, 580], [x + 140, 560], [x + 115, 585]], { fill: '#f8fbff', lw: 6, sharp: true }) }
  ctx.fillStyle = '#7ea05a'; ctx.fillRect(120, 860, 840, 120)
  const off2 = (t * speed) % 160
  for (let k = -1; k < 8; k++) { const x = 120 + k * 160 - off2 + 40 * h2(k + Math.floor(t * speed / 160), 2); S([[x, 900], [x + 40, 760], [x + 80, 900]], { fill: '#2f5a32', shade: '#1d3a20', sd: [-10, 0], lw: 6, sharp: true }); L([[x + 40, 900], [x + 40, 930]], 8, '#4a2a14') }
  const off3 = (t * speed * 2.2) % 900
  for (let k = -1; k < 3; k++) { const x = 120 + k * 900 - off3; S(R(x, 280, 30, 700), { fill: '#3a2414', lw: 6, sharp: true }); L([[x - 40, 320], [x + 70, 320]], 8, '#3a2414') }
  if (o.sign != null && o.sign > 0) { const x = 1000 - o.sign * 660; S(R(x - 6, 760, 14, 200), { fill: '#5a3218', lw: 6, sharp: true }); ctx.save(); ctx.translate(x, 780); ctx.rotate(-0.04); S(R(-150, -70, 300, 90), { fill: '#efdfb4', shade: '#c9b07a', sd: [-8, -8], lw: 7, sharp: true, hatch: false }); ctx.fillStyle = '#2a1a10'; ctx.font = 'bold 50px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('AUSTRIA', 0, -24); ctx.restore() }
  ctx.restore()
}
function trainInterior(c, t, o = {}) {
  inLayer(c, 0.7, () => {
    S(R(-600, -400, W + 1200, 2600), { fill: '#7a4524', lw: 0, sharp: true, pattern: () => { stripes(-600, W + 600, -400, 2200, 90, 'rgba(0,0,0,0.25)', 6); stripes(-555, W + 600, -400, 2200, 90, 'rgba(255,220,160,0.12)', 3) } })
    trainWindow(t, 900, o)
    S([[100, 240], [980, 240], [980, 980], [100, 980]], { lw: 30, ink: '#3a1e0e', sharp: true }); S([[100, 240], [980, 240], [980, 980], [100, 980]], { lw: 8, ink: '#d4a032', sharp: true })
    L([[100, 610], [980, 610]], 12, '#3a1e0e')
    // luggage rack + suitcase
    L([[-200, 140], [1300, 140]], 12, '#c9a24a'); for (let x = -180; x < 1300; x += 50) L([[x, 140], [x + 20, 200]], 4, '#c9a24a')
    S(R(640, 20, 300, 130), { fill: '#8a5a2b', shade: '#5a3a18', sd: [-14, -10], lw: 9, sharp: true }); S(R(770, -10, 40, 34), { fill: '#3a2414', lw: 5, sharp: true })
    // seat back
    S(R(-200, 1000, 1500, 900), { fill: '#2b4a7a', shade: '#1c3256', sd: [0, -30], lw: 10, sharp: true, pattern: () => { for (let x = -200; x < 1300; x += 120) for (let y = 1040; y < 1900; y += 120) { ctx.fillStyle = 'rgba(226,176,60,0.35)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill() } } })
  }, { blur: 3, bright: 0.9 })
  if (o.chars) charLayer(c, o.chars, { light: { x: -0.5, y: -0.85, rim: 'rgba(225,240,255,0.9)', core: 'rgba(20,30,60,0.5)' } })
  inLayer(c, 1.4, () => { S(E(260, 1880, 220, 120, 14), { fill: '#8a5a2b', shade: '#5a3a18', lw: 10 }); S(R(-200, -200, 160, 2400), { fill: '#3a1e0e', lw: 10, sharp: true }); S(R(1080 - 60, -200, 260, 2400), { fill: '#3a1e0e', lw: 10, sharp: true }) }, { blur: 8 })
}
function moneyBag(x, y, s, t, label = '70,000 F') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  S([[-150, 120], [-170, 0], [-110, -110], [-50, -150], [50, -150], [110, -110], [170, 0], [150, 120], [0, 150]], { fill: '#c9a96a', shade: '#8f7340', sd: [-24, -14], lw: 11, hl: [-80, -60, 30, 16] })
  S([[-60, -150], [-80, -220], [-30, -190], [0, -230], [30, -190], [80, -220], [60, -150]], { fill: '#c9a96a', shade: '#8f7340', lw: 9, sharp: true })
  L([[-62, -150], [62, -150]], 12, '#6b2a14')
  ctx.save(); ctx.rotate(-0.06); S(R(-130, -30, 260, 90), { fill: '#f4ecd2', lw: 7, sharp: true, hatch: false })
  ctx.fillStyle = '#1e140c'; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 17); ctx.restore()
  // coins popping out
  for (let k = 0; k < 5; k++) { const a = (t * 0.9 + k / 5) % 1, cx = -40 + k * 22 + a * (k - 2) * 60, cy = -220 - Math.sin(a * Math.PI) * 140; ctx.save(); ctx.globalAlpha = 1 - smoothstep(0.8, 1, a); S(E(cx, cy, 22, 14 + 8 * Math.abs(Math.cos(t * 8 + k)), 10), { fill: '#f0c040', shade: '#b0841a', sd: [-4, -4], lw: 5, hatch: false, hl: [cx - 6, cy - 4, 5, 3] }); ctx.restore() }
  ctx.restore()
}

// ---------- SCRAPYARD (dusk, rust + cream)
function scrapyard(c, t, o = {}) {
  inLayer(c, 0.3, () => {
    const g = ctx.createLinearGradient(0, -200, 0, 1400); g.addColorStop(0, '#3d4a5e'); g.addColorStop(0.6, '#d47a46'); g.addColorStop(1, '#f2b668'); ctx.fillStyle = g; ctx.fillRect(-600, -600, W + 1200, H + 1200)
    cloud(200 + t * 10, 240, 1, '#e39a70', '#b8664a'); cloud(820 - t * 8, 420, 0.8, '#eaa77a', '#c27352'); birds(t, 9, 5, [0, 250, W, 300])
    // scrapyard crane: lattice mast, cab, a jib angled up to the left, counterweight, a scrap magnet on a cable
    ctx.save(); ctx.translate(840, 1120)
    const red = '#b85a2a'
    S(R(-34, -700, 68, 700), { fill: red, lw: 8, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(40,16,6,0.75)'; ctx.lineWidth = 5; for (let y = -700; y < 0; y += 68) { ctx.beginPath(); ctx.moveTo(-34, y); ctx.lineTo(34, y + 68); ctx.moveTo(34, y); ctx.lineTo(-34, y + 68); ctx.stroke() } } })
    S([[-20, -720], [-560, -980], [-568, -948], [-20, -672]], { fill: red, lw: 8, sharp: true }) // jib rising left
    S([[20, -720], [220, -700], [220, -662], [20, -680]], { fill: red, lw: 8, sharp: true }) // counter-jib
    S(R(160, -700, 80, 90), { fill: '#5a5a60', lw: 7, sharp: true }) // counterweight
    S(R(-60, -800, 120, 110), { fill: '#e2b04a', shade: '#a87a28', sd: [-14, 0], lw: 8, sharp: true }); S(R(-34, -780, 56, 44), { fill: '#a8d4e0', lw: 5, sharp: true }) // cab + window
    const sw = Math.sin(t * 1.5) * 16
    L([[-540, -960], [-540 + sw * 0.3, -560 + sw]], 4); S(E(-540 + sw * 0.3, -540 + sw, 64, 22, 10), { fill: '#3a3a40', hl: [-560, -548, 18, 6], lw: 7 }) // magnet
    ctx.restore()
  }, { blur: 2, bright: 0.85 })
  inLayer(c, 0.7, () => {
    // heaps of rusty scrap: gears, wheels, pipes
    for (let i = 0; i < 3; i++) { const x = -300 + i * 560, y = 1300; S([[x - 340, y + 200], [x - 200, y - 160 - 80 * h2(i, 1)], [x, y - 300], [x + 220, y - 140], [x + 340, y + 200]], { fill: '#7a4128', shade: '#4a2416', sd: [-40, 0], lw: 10 })
      for (let k = 0; k < 6; k++) { const gx = x - 200 + k * 80, gy = y - 120 + 90 * h2(i, k); gear(gx, gy, 40 + 30 * h2(k, i), t * (k % 2 ? 0.2 : -0.2), ['#9a5a34', '#6e6e6e', '#8a3e22'][k % 3]) }
      L([[x - 260, y - 40], [x + 220, y - 200]], 30, '#5a5a5e'); L([[x - 260, y - 40], [x + 220, y - 200]], 6) }
    S(R(-600, 1440, W + 1200, 900), { fill: '#4a3a30', lw: 9, sharp: true, pattern: () => { for (let i = 0; i < 80; i++) circleFill(-600 + h2(60, i) * (W + 1200), 1460 + h2(61, i) * 600, 4 + 10 * h2(62, i), 'rgba(0,0,0,0.25)') } })
    // fence
    for (let x = -600; x < W + 600; x += 70) S([[x, 1460], [x, 1230], [x + 20, 1200], [x + 40, 1230], [x + 40, 1460]], { fill: '#6b5a48', lw: 6, sharp: true })
  }, { blur: 3, bright: 0.8 })
  if (o.chars) charLayer(c, o.chars, { light: { x: 0.7, y: -0.7, rim: 'rgba(255,170,100,0.95)' } })
  inLayer(c, 1.6, () => {
    // hanging chain on the left, a rusty wheel bottom right
    for (let k = 0; k < 14; k++) { const sw = Math.sin(t * 1.2) * 12; S(E(40 + sw * k / 14, -100 + k * 70, 22, 40, 10, k % 2 ? 0 : 1.57), { fill: 'rgba(0,0,0,0)', lw: 12, ink: '#2a1a12' }) }
    gear(W - 40, 1840, 220, t * 0.1, '#6e3a20')
  }, { blur: 9 })
  dust(16, 11, t, 'rgba(255,200,140,0.5)')
}
function gear(x, y, r, a, col) {
  const pts = []; for (let k = 0; k < 20; k++) { const ang = a + (k / 20) * Math.PI * 2, rr = k % 2 ? r : r * 0.78; pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]) }
  S(pts, { fill: col, shade: 'rgba(0,0,0,0.35)', sd: [-6, -6], lw: 6, sharp: true, hatch: false }); S(E(x, y, r * 0.3, r * 0.3, 8), { fill: '#2a1a10', lw: 4 })
}

// ---------- HARBOUR at night (police + ship to America)
function harbour(c, t, o = {}) {
  inLayer(c, 0.3, () => {
    const g = ctx.createLinearGradient(0, -400, 0, 1200); g.addColorStop(0, '#0b1830'); g.addColorStop(1, '#2d4f6e'); ctx.fillStyle = g; ctx.fillRect(-600, -600, W + 1200, H + 1200)
    for (let i = 0; i < 60; i++) circleFill(-500 + h2(70, i) * (W + 1000), -300 + h2(71, i) * 1300, 2 + 2 * h2(72, i), `rgba(255,250,220,${0.35 + 0.6 * h2(Math.floor(t * 4), i)})`)
    S(E(820, 280, 90, 90, 18), { fill: '#f7eac0', lw: 8, hl: [790, 250, 30, 20] }); glow(820, 280, 300, 'rgba(255,240,190,0.5)', 0.8)
    cloud(300 + t * 10, 420, 1, '#3f5f80', '#2a4562')
  }, { blur: 1 })
  inLayer(c, 0.7, () => {
    // sea
    S(R(-600, 1100, W + 1200, 1200), { fill: '#16304a', lw: 8, sharp: true, pattern: () => { for (let r = 0; r < 24; r++) for (let k = 0; k < 14; k++) { const x = -600 + k * 160 + ((t * 30 + r * 40) % 160), y = 1130 + r * 40; L([[x, y], [x + 30, y - 8], [x + 60, y]], 4, `rgba(140,190,230,${0.25 + 0.2 * h2(r, k)})`) } } })
    // moon path
    ctx.save(); ctx.globalAlpha = 0.6; for (let k = 0; k < 10; k++) { const y = 1130 + k * 40; ctx.fillStyle = '#f7eac0'; ctx.fillRect(820 - 60 + 30 * Math.sin(t * 2 + k), y, 120 - k * 6, 6) } ctx.restore()
    // ship leaving to the right
    const sx = (o.shipX ?? 760) + t * 40
    ctx.save(); ctx.translate(sx, 1110)
    S([[-330, -60], [330, -60], [270, 60], [-280, 60]], { fill: '#1d1a1a', lw: 10, sharp: true, pattern: () => { ctx.fillStyle = '#b3141f'; ctx.fillRect(-340, 30, 680, 40) } })
    S(R(-220, -170, 400, 110), { fill: '#efe6d0', shade: '#bdb39a', sd: [-14, 0], lw: 8, sharp: true, pattern: () => { for (let x = -200; x < 180; x += 50) circleFill(x, -120, 12, '#ffcf6a') } })
    S(R(-110, -320, 70, 150), { fill: '#b3141f', lw: 8, sharp: true, pattern: () => { ctx.fillStyle = '#1d1a1a'; ctx.fillRect(-120, -330, 90, 40) } }); S(R(20, -300, 70, 130), { fill: '#b3141f', lw: 8, sharp: true, pattern: () => { ctx.fillStyle = '#1d1a1a'; ctx.fillRect(10, -310, 90, 40) } })
    smoke(-75, -330, t, 31, 'rgba(200,200,210,0.55)', 1.2); smoke(55, -310, t + 0.3, 32, 'rgba(200,200,210,0.55)', 1.2)
    L([[-300, -60], [-300, -250]], 5); L([[-300, -250], [-110, -320]], 3)
    if (o.lustigOnShip) drawLustig(150, -230, 0.15, { m: mood('grin'), arms: [null, [220, -150 + Math.sin(t * 10) * 40]], t })
    ctx.restore()
    for (let i = 0; i < 6; i++) { const x = -400 + i * 240; glow(x, 1080, 60, 'rgba(255,200,110,0.6)', 0.6) }
  }, { blur: 1.5, bright: 0.9 })
  inLayer(c, 1, () => {
    // dock
    S([[-600, 1450], [620, 1450], [520, 2400], [-600, 2400]], { fill: '#5a3e2a', shade: '#3a2618', sd: [0, -40], lw: 10, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 5; for (let y = 1480; y < 2400; y += 60) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(700, y); ctx.stroke() } } })
    for (const x of [80, 560]) { S(R(x - 30, 1380, 60, 160), { fill: '#3a2618', lw: 8, sharp: true }); S(E(x, 1380, 30, 12, 10), { fill: '#5a3e2a', lw: 6 }) }
    streetLamp(-40, 1460, 0.9, t, 5)
  })
  if (o.chars) charLayer(c, o.chars, { light: { x: 0.6, y: -0.8, rim: 'rgba(205,225,255,0.9)', core: 'rgba(5,10,30,0.55)' } })
  inLayer(c, 1.6, () => {
    // mooring rope across the top corner, a bollard bottom right
    L([[-100, 1500], [120, 1620], [260, 1960]], 34, '#8a6a40'); L([[-100, 1500], [120, 1620], [260, 1960]], 8, '#5a4026') // rope low in the corner, off the sky
    S(R(880, 1700, 220, 400), { fill: '#2a2a30', shade: '#16161a', sd: [-30, 0], lw: 12, sharp: true }); S(E(990, 1700, 130, 40, 12), { fill: '#3a3a42', lw: 10 })
  }, { blur: 9 })
}

// ---------- ALCATRAZ (cold blue-grey + lighthouse yellow)
function alcatraz(c, t, o = {}) {
  inLayer(c, 0.3, () => {
    const g = ctx.createLinearGradient(0, -400, 0, 1300); g.addColorStop(0, '#070e1c'); g.addColorStop(1, '#22344d'); ctx.fillStyle = g; ctx.fillRect(-600, -600, W + 1200, H + 1200)
    for (let i = 0; i < 70; i++) circleFill(-500 + h2(80, i) * (W + 1000), -300 + h2(81, i) * 1200, 1.5 + 2 * h2(82, i), `rgba(230,240,255,${0.3 + 0.6 * h2(Math.floor(t * 4), i + 3)})`)
    cloud(200 + t * 14, 500, 1.2, '#2c3f5a', '#1c2a40'); cloud(900 - t * 10, 300, 1, '#2c3f5a', '#1c2a40')
  })
  inLayer(c, 0.7, () => {
    S(R(-600, 1180, W + 1200, 1200), { fill: '#0f2236', lw: 8, sharp: true, pattern: () => { for (let r = 0; r < 26; r++) for (let k = 0; k < 14; k++) { const x = -600 + k * 160 + ((t * 25 + r * 50) % 160), y = 1200 + r * 38; L([[x, y], [x + 30, y - 8], [x + 60, y]], 4, 'rgba(120,160,210,0.3)') } } })
    // island rock
    S([[-120, 1240], [40, 1010], [260, 960], [520, 900], [800, 950], [1020, 1040], [1180, 1240]], { fill: '#4a4a52', shade: '#2a2a30', sd: [-40, 0], lw: 10, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 4; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(h2(90, i) * 1100, 1000 + h2(91, i) * 200); ctx.lineTo(h2(90, i) * 1100 + 80, 1060 + h2(91, i) * 200); ctx.stroke() } } })
    // prison block
    S(R(240, 720, 560, 230), { fill: '#c9c4b4', shade: '#8f8a7c', sd: [-30, 0], lw: 9, sharp: true, pattern: () => { for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) { ctx.fillStyle = h2(r, k + 50) < 0.25 ? '#ffd27a' : '#2a2f3a'; ctx.fillRect(262 + k * 50, 750 + r * 64, 22, 34) } } })
    S([[220, 720], [820, 720], [790, 690], [250, 690]], { fill: '#8f8a7c', lw: 8, sharp: true })
    S(R(840, 840, 160, 120), { fill: '#b5b0a0', lw: 8, sharp: true })
    // lighthouse + beam
    S([[150, 940], [170, 620], [210, 620], [230, 940]], { fill: '#e6e0d0', shade: '#a8a294', sd: [-10, 0], lw: 8, sharp: true })
    S(R(160, 570, 60, 50), { fill: '#ffe08a', lw: 7, sharp: true }); S([[150, 570], [230, 570], [190, 530]], { fill: '#333', lw: 7, sharp: true })
    const a = Math.sin(t * 1.6) * 0.9
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(190, 595); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 1300, 0); g.addColorStop(0, 'rgba(255,230,140,0.75)'); g.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1300, -170); ctx.lineTo(1300, 170); ctx.fill(); ctx.restore()
    glow(190, 595, 160, 'rgba(255,230,140,0.9)', 1)
    birds(t, 12, 5, [0, 400, W, 300], '#cfd8e6')
  }, { blur: 1.5 })
  inLayer(c, 1.4, () => { for (let i = 0; i < 6; i++) S(E(-60 + i * 230, 1900 + 40 * h2(i, 7), 180, 90, 12), { fill: '#1a2a3a', lw: 9 }) }, { blur: 7 })
}
function cell(c, t, o = {}) {
  inLayer(c, 0.5, () => {
    S(R(-600, -400, W + 1200, 2600), { fill: '#5d6470', lw: 0, sharp: true, pattern: () => { for (let r = 0; r < 30; r++) for (let k = -6; k < 20; k++) { const x = k * 150 + (r % 2) * 75, y = -400 + r * 90; ctx.fillStyle = h2(r, k) < 0.5 ? '#68707c' : '#555c68'; ctx.fillRect(x + 4, y + 4, 142, 82); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; ctx.strokeRect(x + 4, y + 4, 142, 82) } } })
    // small barred window with moonlight
    S(R(620, 200, 260, 200), { fill: '#16243a', lw: 9, sharp: true, pattern: () => { circleFill(760, 270, 30, '#f7eac0'); stripes(640, 880, 200, 400, 60, '#1a1a1a', 14) } })
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(160,190,230,0.18)'; ctx.beginPath(); ctx.moveTo(620, 400); ctx.lineTo(880, 400); ctx.lineTo(500, 1600); ctx.lineTo(-100, 1600); ctx.fill(); ctx.restore()
    S(R(-200, 1300, 700, 120), { fill: '#7a6a58', lw: 8, sharp: true }) // bunk
  }, { blur: 3, bright: 0.75 })
  if (o.chars) charLayer(c, o.chars, { light: { x: 0.5, y: -0.9, rim: 'rgba(200,220,255,0.9)', core: 'rgba(10,15,40,0.55)' } })
  inLayer(c, 1.25, () => {
    const slam = o.slam ?? 0
    for (let k = 0; k < 6; k++) { const x = -110 + k * 260 + slam; limb([[x, -300], [x, 2300]], 44, '#3a3e48', 10); S(R(x - 14, -300, 10, 2600), { fill: 'rgba(200,210,230,0.35)', lw: 0, sharp: true }) }
    S(R(-200, 380, 1500, 50), { fill: '#3a3e48', lw: 9, sharp: true }); S(R(-200, 1620, 1500, 50), { fill: '#3a3e48', lw: 9, sharp: true })
  }, { blur: o.barBlur ?? 2 })
  dust(12, 13, t, 'rgba(200,220,255,0.5)')
}

// ---------- DEATH CERTIFICATE (sepia)
function certificate(c, t, o = {}) {
  inLayer(c, 0.6, () => {
    S(R(-600, -400, W + 1200, 2700), { fill: '#3a2216', lw: 0, sharp: true, pattern: () => { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 5; for (let y = -400; y < 2300; y += 34) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.bezierCurveTo(0, y + 20 * Math.sin(y), 600, y - 15, W + 600, y + 10 * Math.cos(y)); ctx.stroke() } } })
    glow(540, 800, 900, 'rgba(255,200,120,0.35)', 1)
    // pen + glasses
    S([[820, 1500], [1120, 1260], [1140, 1280], [840, 1520]], { fill: '#1e1e22', lw: 8, sharp: true }); S([[820, 1500], [800, 1530], [840, 1520]], { fill: '#d4a032', lw: 5, sharp: true })
  }, { blur: 3 })
  charLayer(c, () => {
    ctx.save(); ctx.translate(540, 860); ctx.rotate(-0.025)
    S([[-440, -620], [440, -630], [452, 640], [-450, 650]], { fill: '#efe0bc', shade: '#cdb78a', sd: [-16, -16], lw: 9, sharp: true, hatch: false, pattern: () => { ctx.save(); ctx.globalAlpha = 0.25; circleFill(300, 470, 90, '#a0784a'); circleFill(300, 470, 70, '#efe0bc'); ctx.restore() } })
    ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 4; ctx.strokeRect(-410, -600, 830, 1220)
    ctx.fillStyle = '#2a1a10'; ctx.textAlign = 'center'; ctx.font = 'bold 50px Georgia, serif'; ctx.fillText('CERTIFICATE OF DEATH', 0, -510)
    L([[-300, -480], [300, -480]], 3, '#5a3a24')
    ctx.textAlign = 'left'
    const field = (y, k, v, hl) => { ctx.font = 'bold 30px "Courier New", monospace'; ctx.fillStyle = '#6a4a30'; ctx.fillText(k, -370, y); ctx.font = 'bold 46px "Courier New", monospace'; ctx.fillStyle = '#16100a'; v.split('\n').forEach((ln, i) => ctx.fillText(ln, -370, y + 54 + i * 54)); L([[-380, y + 70 + (v.split('\n').length - 1) * 54], [390, y + 70 + (v.split('\n').length - 1) * 54]], 2, 'rgba(90,58,36,0.5)') }
    field(-400, 'NAME', 'ROBERT V. MILLER')
    squiggles(-370, -250, 700, 2, 34, 'rgba(60,40,25,0.4)', 21)
    field(-150, 'DATE OF DEATH', '11 MARCH 1947')
    squiggles(-370, 0, 700, 2, 34, 'rgba(60,40,25,0.4)', 22)
    field(110, 'OCCUPATION', 'APPRENTICE SALESMAN\nAND COUNTERFEITER')
    squiggles(-370, 360, 700, 3, 34, 'rgba(60,40,25,0.4)', 23)
    // red scribble circle around "AND COUNTERFEITER"
    if (o.circle > 0) {
      ctx.save(); ctx.strokeStyle = '#c0141f'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath()
      const n = Math.floor(80 * clamp(o.circle))
      for (let i = 0; i <= n; i++) { const a = -2.6 + (i / 80) * Math.PI * 2.25, rx = 270 + 8 * Math.sin(i * 0.7), ry = 31 + 3 * Math.cos(i * 0.9); const x = -135 + Math.cos(a) * rx, y = 201 + Math.sin(a) * ry; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }
      ctx.stroke(); ctx.restore()
    }
    ctx.restore()
  }, { light: { x: 0.5, y: -0.8, rim: 'rgba(255,230,180,0.55)', core: 'rgba(60,30,10,0.35)' } })
  inLayer(c, 1.6, () => {
    // foreground: an ink bottle bottom left and a candle glow top right
    S([[-40, 1640], [200, 1640], [230, 1720], [230, 2000], [-60, 2000], [-60, 1720]], { fill: '#1a1a24', shade: '#000', sd: [-20, 0], lw: 12, hl: [40, 1760, 22, 50] })
    S(R(30, 1560, 100, 90), { fill: '#3a2414', lw: 10, sharp: true })
    glow(W - 60, 160, 340, 'rgba(255,190,90,0.9)', 0.75 + 0.1 * h2(Math.floor(t * 10), 3))
    S(R(W - 100, 150, 80, 400), { fill: '#fff4dc', lw: 10, sharp: true })
  }, { blur: 10 })
}
function forgerNear(t) {
  // foreground: the forger's lamp shade top left, a pencil bottom right
  S([[-120, -80], [380, -80], [300, 180], [-120, 220]], { fill: '#2f5a3e', shade: '#1d3a28', sd: [0, -30], lw: 12 })
  glow(150, 220, 300, 'rgba(255,210,120,0.9)', 0.6)
  S([[700, 1980], [1200, 1700], [1230, 1750], [740, 2030]], { fill: '#e2b03c', shade: '#a37515', sd: [0, -14], lw: 11, sharp: true })
}
