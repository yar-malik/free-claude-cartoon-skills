// paper.js: the paper-cut toolkit for a 2D Short (paper-cut-short skill). Plain canvas 2D, no libraries, no downloads.
// Everything is a sheet of paper: grain, a pressed edge, a cream cut border, and a real shadow on the sheet behind it.
// Deterministic: no Math.random(), the same t gives the same frame. Screen 1080x1920, world (0,0) = middle of the frame.
window.P = (() => {
  const W = 1080, H = 1920, TAU = Math.PI * 2
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
  const hs = (n) => hash(n) * 2 - 1
  const pose = (t) => Math.floor(t * 12 + 1e-6), stepT = (t) => pose(t) / 12      // 12 poses a second
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u) }
  const back = (u) => { u = clamp(u); return 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2 }   // overshoot (pops, hits)
  // eased keyframes: key(T, [[t0, v0], [t1, v1], ...])
  const key = (T, ks, e = ease) => {
    if (T <= ks[0][0]) return ks[0][1]
    for (let i = 1; i < ks.length; i++) if (T <= ks[i][0]) return mix(ks[i - 1][1], ks[i][1], e((T - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])))
    return ks[ks.length - 1][1]
  }
  const rgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
  const shade = (h, k) => '#' + rgb(h).map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join('')
  const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

  // ---- paper grain: fibres and specks, light and dark, tiled ----
  let _grain
  const grain = (g) => {
    if (!_grain) {
      const S = 512, c = canvas(S, S), x = c.getContext('2d')
      for (let i = 0; i < 9000; i++) { x.fillStyle = hash(i) > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(50,30,15,.10)'; x.fillRect(hash(i + .3) * S, hash(i + .7) * S, 1 + hash(i + .1) * 2.2, 1 + hash(i + .2) * 2.2) }
      for (let i = 0; i < 420; i++) {
        const a = hash(i * 3.1) * TAU, X = hash(i * 1.7) * S, Y = hash(i * 2.3) * S, l = 8 + hash(i) * 26
        x.strokeStyle = hash(i + 9) > 0.45 ? 'rgba(255,255,255,.20)' : 'rgba(60,35,20,.13)'; x.lineWidth = 1 + hash(i + 4)
        x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l * .5 + hs(i) * 6, Y + Math.sin(a) * l * .5 + hs(i + 1) * 6, X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke()
      }
      _grain = c
    }
    return g.createPattern(_grain, 'repeat')
  }

  // ---- shapes (Path2D). All a little hand-cut ----
  const smooth = (pts, closed = true) => {            // smooth closed curve through points
    const p = new Path2D(), n = pts.length, at = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]
    p.moveTo(...pts[0])
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2)
      p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
    }
    if (closed) p.closePath(); return p
  }
  const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p }
  const oval = (x, y, rx, ry = rx, seed = 1, wob = .02) => smooth(Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * TAU, k = 1 + hs(seed * 13 + i) * wob; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] }))
  const rect = (x, y, w, h, r = 10, seed = 1, wob = 3) => {  // rounded box, corners slightly off, like scissors
    const j = (i) => hs(seed * 17 + i) * wob, c = [[x + j(1), y + j(2)], [x + w + j(3), y + j(4)], [x + w + j(5), y + h + j(6)], [x + j(7), y + h + j(8)]]
    const p = new Path2D(); p.moveTo((c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2)
    for (let i = 1; i <= 4; i++) p.arcTo(...c[i % 4], ...c[(i + 1) % 4], Math.min(r, w / 2 - 1, h / 2 - 1)); p.closePath(); return p
  }
  const limb = (x1, y1, x2, y2, w1, w2 = w1, bend = 0) => {  // tapered limb with a bend to one side
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend, m = (w1 + w2) / 2
    const c = Math.cos(a), s = Math.sin(a)
    return smooth([[x1 + nx * w1, y1 + ny * w1], [mx + nx * m, my + ny * m], [x2 + nx * w2, y2 + ny * w2], [x2 + c * w2, y2 + s * w2], [x2 - nx * w2, y2 - ny * w2], [mx - nx * m, my - ny * m], [x1 - nx * w1, y1 - ny * w1], [x1 - c * w1, y1 - s * w1]])
  }
  const torn = (x, y, w, h, seed = 1, rough = 7) => {   // torn strip: ragged on every side
    const pts = [], nx = Math.max(6, Math.round(w / 16)), ny = Math.max(3, Math.round(h / 16)), j = (k) => hs(seed * 31 + k) * rough
    for (let i = 0; i <= nx; i++) pts.push([x + w * i / nx, y + j(i)])
    for (let i = 1; i <= ny; i++) pts.push([x + w + j(i + 200), y + h * i / ny])
    for (let i = 1; i <= nx; i++) pts.push([x + w - w * i / nx, y + h + j(i + 400)])
    for (let i = 1; i < ny; i++) pts.push([x + j(i + 600), y + h - h * i / ny])
    return poly(pts)
  }

  // ---- one sheet of paper ----
  const scaleOf = (g) => { const m = g.getTransform(); return Math.hypot(m.a, m.b) }
  let KEY = 1                                                   // where the key light is: 1 = left of frame, -1 = right. Every shadow falls the other way
  const setKey = (d) => { KEY = d < 0 ? -1 : 1 }
  const shadow = (g, dx, dy, blur, a = .35) => { const k = scaleOf(g); g.shadowColor = `rgba(38,16,14,${a})`; g.shadowOffsetX = dx * k * KEY; g.shadowOffsetY = dy * k; g.shadowBlur = blur * k }
  const noShadow = (g) => { g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0 }
  // piece(g, path, colour, { lift, ink, print(g), edge, border })   lift = height above the sheet behind (0 = printed, 1 = normal, 3 = far)
  const piece = (g, path, color, o = {}) => {
    const lift = o.lift ?? 1
    g.save(); g.lineJoin = g.lineCap = 'round'
    if (lift) shadow(g, 10 * lift, 9 * lift, 11 * lift, o.dark ?? .52)
    if (o.border) { g.strokeStyle = g.fillStyle = '#FBF3E2'; g.lineWidth = o.border * 2; g.stroke(path); g.fill(path); noShadow(g) }
    g.fillStyle = color; g.fill(path); noShadow(g)
    g.save(); g.clip(path)
    if (o.print) o.print(g)
    g.fillStyle = grain(g); g.fill(path)
    const e = o.edge ?? 4                                     // the thickness of the sheet: light from top left
    if (e) {
      g.lineWidth = e * 2
      g.translate(e * .7 * KEY, e * .6); g.strokeStyle = 'rgba(255,250,232,.55)'; g.stroke(path)
      g.translate(-e * 1.5 * KEY, -e * 1.2); g.strokeStyle = 'rgba(60,22,14,.34)'; g.stroke(path)
    }
    g.restore()
    if (o.ink !== 0) { g.strokeStyle = o.inkColor ?? shade(typeof color === 'string' && color[0] === '#' ? color : '#775544', -.62); g.lineWidth = o.ink ?? 4; g.stroke(path) }
    g.restore()
  }
  // cutout(g, draw, opts): everything draw() paints becomes ONE cut-out with a cream scissor border and a shadow on the set.
  const pool = []
  // keeps solid paper, drops the loose shadow around it: so the cream border stays clean and crisp however deep the shadows are
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="solid" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="6" intercept="-5"/></feComponentTransfer></filter></svg>')
  const cutout = (g, draw, o = {}) => {
    const A = pool.pop() || canvas(), B = pool.pop() || canvas(), a = A.getContext('2d'), b = B.getContext('2d'), m = g.getTransform(), k = scaleOf(g)
    for (const x of [a, b]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H) }
    a.save(); a.setTransform(m); draw(a); a.restore()
    b.filter = 'url(#solid)'; b.drawImage(A, 0, 0); b.filter = 'none'; a.clearRect(0, 0, W, H); a.drawImage(B, 0, 0); b.clearRect(0, 0, W, H)
    // side light on the whole figure: a soft dark crescent on the far side, a warm one on the lit side
    if (o.relief !== 0) for (const [d, w, soft, col, al] of [[-1, 24, 13, '#5A2438', .4], [1, 13, 7, '#FFF6DA', .6]]) {
      const C = pool.pop() || canvas(), c = C.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.drawImage(A, 0, 0)
      c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${soft * k}px)`; c.drawImage(A, d * KEY * w * k, d * w * .45 * k); c.filter = 'none'
      a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop'; a.globalAlpha = al; a.drawImage(C, 0, 0); a.restore(); pool.push(C)
    }
    const r = (o.border ?? 9) * k
    if (r > 0) for (let i = 0; i < 20; i++) b.drawImage(A, Math.cos(i / 20 * TAU) * r, Math.sin(i / 20 * TAU) * r)
    else b.drawImage(A, 0, 0)
    b.globalCompositeOperation = 'source-in'; b.fillStyle = o.color ?? '#FBF3E2'; b.fillRect(0, 0, W, H)
    b.globalCompositeOperation = 'source-atop'; b.fillStyle = grain(b); b.fillRect(0, 0, W, H)
    const L = o.lift ?? 1
    g.save(); shadow(g, 34 * L, 26 * L, 24 * L, o.dark ?? .58); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(B, 0, 0); { const q = o.dark; g.shadowColor = `rgba(38,16,14,${q ?? .5})`; g.shadowOffsetX = 9 * L * k * KEY; g.shadowOffsetY = 9 * L * k; g.shadowBlur = 7 * L * k; g.drawImage(B, 0, 0) } noShadow(g); g.drawImage(A, 0, 0); g.restore()
    pool.push(A, B)
  }
  const at = (g, x, y, o, draw) => { if (typeof o === 'function') { draw = o; o = {} } g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.s || o.sx || o.sy) g.scale(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1); draw(g); g.restore() }
  // hand wobble, new every second pose. at(g, x, y, { rot: P.wob(t, 3) }, ...)
  const wob = (t, seed = 0, amp = .008) => hs(Math.floor(pose(t) / 2) + seed * 97.3) * amp

  // ---- printed patterns: piece(g, path, '#fff', { print: P.stripes('#c33', 40) }) ----
  const area = 3000
  const stripes = (c, gap = 40, w = gap / 2, rot = 0) => (g) => { g.save(); g.rotate(rot); g.fillStyle = c; for (let x = -area; x < area; x += gap) g.fillRect(x, -area, w, area * 2); g.restore() }
  const checks = (c, gap = 40) => (g) => { g.save(); g.globalAlpha *= .45; stripes(c, gap)(g); stripes(c, gap, gap / 2, Math.PI / 2)(g); g.restore() }
  const dots = (c, gap = 46, r = 8) => (g) => { g.fillStyle = c; for (let y = -area, i = 0; y < area; y += gap, i++) for (let x = -area + (i % 2) * gap / 2; x < area; x += gap) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() } }
  const lines = (c = '#9DB7D6', gap = 34) => (g) => { g.strokeStyle = c; g.lineWidth = 2.5; for (let y = -area; y < area; y += gap) { g.beginPath(); g.moveTo(-area, y); g.lineTo(area, y); g.stroke() } }

  // ---- type ----
  const text = (g, s, x, y, o = {}) => { g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.font = `${o.weight ?? 900} ${o.size ?? 60}px ${o.font ?? '"Arial Rounded MT Bold", "Nunito", Arial, sans-serif'}`; g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.lw ?? 14; g.strokeText(s, 0, 0) } g.fillStyle = o.color ?? '#2B1D14'; g.fillText(s, 0, 0); g.restore() }

  // ---- faces ----
  // face(g, e): e = { look:[x,y] -1..1, eyes:'open|wide|happy|closed|squint|half', brow: -1 angry .. 1 worried, browUp, mouth:'smile|grin|flat|frown|o|shout|wobble|smirk|talk', open: 0..1, blush, sweat, tears, big }
  const INK = '#2A1A12'
  const face = (g, e = {}) => {
    const lx = clamp((e.look?.[0] ?? 0), -1, 1), ly = clamp((e.look?.[1] ?? 0), -1, 1), S = e.space ?? 62, ox = lx * 14, oy = ly * 9, ew = e.ew ?? 37, eh = e.eh ?? 46
    g.save(); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round'
    if (e.blush !== 0) for (const s of [-1, 1]) { g.fillStyle = `rgba(232,86,70,${e.blush ?? .32})`; g.beginPath(); g.ellipse(s * (S + 42), 58, 29, 19, 0, 0, TAU); g.fill() }
    for (const s of [-1, 1]) {
      const x = s * S, st = Array.isArray(e.eyes) ? e.eyes[s < 0 ? 0 : 1] : e.eyes ?? 'open'
      if (st === 'happy' || st === 'closed') { g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(x, st === 'happy' ? 14 : -10, 27, st === 'happy' ? Math.PI * 1.12 : .12 * Math.PI, st === 'happy' ? Math.PI * 1.88 : .88 * Math.PI); g.stroke(); continue }
      const k = st === 'wide' ? 1.24 : 1, r = (st === 'wide' ? 15 : 22) * (e.pupil ?? 1)
      const w = oval(x, 0, ew * k, eh * k, 3 + s, .012)
      piece(g, w, '#FFFFFF', { lift: .45, edge: 0, ink: 5.5, inkColor: INK })
      g.save(); g.clip(w)
      const px = x + lx * 14, py = ly * 17
      g.fillStyle = INK; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill()
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px - r * .35, py - r * .4, r * .36, 0, TAU); g.fill(); g.beginPath(); g.arc(px + r * .35, py + r * .4, r * .16, 0, TAU); g.fill()
      if (st === 'half' || st === 'squint') { const h = st === 'half' ? .5 : .32
        g.fillStyle = e.lid ?? '#D9975F'; g.fillRect(x - 60, -eh * 1.4, 120, eh * 1.4 - eh + eh * 2 * h * .95); if (st === 'squint') g.fillRect(x - 60, eh * .42, 120, 80)
        g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 60, -eh + eh * 2 * h * .95); g.lineTo(x + 60, -eh + eh * 2 * h * .95); g.stroke() }
      g.restore()
    }
    const by = -eh - 26 - (e.browUp ?? 0) * 30 - ((e.eyes === 'wide') ? 14 : 0)
    for (const s of [-1, 1]) { g.save(); g.translate(s * S, by + ((e.brow1 && s > 0) ? -e.brow1 * 24 : 0)); g.rotate(s * (e.brow ?? 0) * .5); piece(g, rect(-36, -9, 72, 18, 9, 5 + s, 3), e.browColor ?? INK, { lift: .3, edge: 0, ink: 0 }); g.restore() }
    if (e.nose !== 0) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(lx * 10, 36, 12, .15 * Math.PI, .85 * Math.PI); g.stroke() }
    if (!e.noMouth) mouth(g, lx * 6, e.my ?? 92, e)
    if (e.sweat) { const d = (x, y, r) => piece(g, smooth([[x, y - r * 1.6], [x + r * .8, y], [x, y + r], [x - r * .8, y]]), '#7CC7EE', { lift: .5, ink: 4 }); d(S + 78, -46 + (e.sweat % 1) * 40, 17); d(-S - 84, -8 + ((e.sweat + .5) % 1) * 40, 13) }
    if (e.tears) for (const s of [-1, 1]) piece(g, rect(s * S - 13, 34, 26, 90 + 20 * (e.tears % 1), 13, 3, 2), '#7CC7EE', { lift: .4, ink: 4 })
    g.restore()
  }
  const mouth = (g, x, y, e) => {
    const m = e.mouth ?? 'smile', op = e.open ?? 0; g.save(); g.translate(x, y); g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'
    const hole = (p, teeth, tongue) => { piece(g, p, '#5B1620', { lift: 0, edge: 0, ink: 0 }); g.save(); g.clip(p); if (tongue) { g.fillStyle = '#E8636B'; g.beginPath(); g.ellipse(0, tongue, 40, 26, 0, 0, TAU); g.fill() } if (teeth) { g.fillStyle = '#fff'; g.fillRect(-90, teeth - 60, 180, 60) } g.restore(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(p) }
    if (m === 'talk') { const h = 10 + op * 44, w = 34 + (1 - op) * 10; op < .12 ? (g.beginPath(), g.arc(0, -26, 36, .22 * Math.PI, .78 * Math.PI), g.stroke()) : hole(smooth([[-w, -4], [0, -9], [w, -4], [w * .7, h * .7], [0, h], [-w * .7, h * .7]]), op > .35 ? 5 : 0, h * .95) }
    else if (m === 'grin') hole(smooth([[-62, -18], [0, -8], [62, -18], [44, 26], [0, 44], [-44, 26]]), 12, 46)
    else if (m === 'shout') hole(smooth([[-46, -20], [0, -28], [46, -20], [54, 34], [0, 66 + op * 14], [-54, 34]]), -8, 62)
    else if (m === 'o') hole(oval(0, 10, 19 + op * 6, 24 + op * 10, 4), 0, 0)
    else if (m === 'teeth') { const p = rect(-52, -16, 104, 36, 14, 3, 2); piece(g, p, '#FFFFFF', { lift: 0, edge: 0, ink: 7, inkColor: INK }); g.lineWidth = 4; g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(i * 26, -16); g.lineTo(i * 26, 20) } g.moveTo(-50, 2); g.lineTo(50, 2); g.stroke() }
    else { g.beginPath(); if (m === 'smile') g.arc(0, -34, 46, .2 * Math.PI, .8 * Math.PI); else if (m === 'frown') g.arc(0, 40, 40, 1.22 * Math.PI, 1.78 * Math.PI); else if (m === 'flat') { g.moveTo(-28, 2); g.lineTo(28, 2) } else if (m === 'smirk') { g.moveTo(-30, 6); g.quadraticCurveTo(14, 16, 38, -14) } else { g.moveTo(-42, 4); g.bezierCurveTo(-28, -16, -16, 20, 0, 2); g.bezierCurveTo(16, -16, 28, 20, 42, 2) } g.stroke() }
    g.restore()
  }

  // ---- people. person(g, look, pose): feet at (0,0), a kid is ~640 tall, a grown-up ~800 ----
  // look: { skin, hair, hairColor, top, topPrint, collar, tie, bottom, shoes, skirt, adult, glasses, moustache, beard, bag, belly, extra(g) }
  //   hair: 'mop' | 'short' | 'bob' | 'bun' | 'pony' | 'curly' | 'bald' | 'spiky' | 'long'
  // pose: { armL, armR: [shoulder, elbow] degrees (0 = hanging down, 90 = out to the side, 180 = straight up; elbow bends further the same way),
  //         walk (phase, turns), lean (rad), tilt (head rad), squash (1 = normal), sit, face: {...}, hold(g) = drawn in the right hand, holdL(g), front: arms over the body }
  const person = (g, L = {}, q = {}) => {
    const ad = L.adult ? 1 : 0, skin = L.skin ?? '#F0B585', top = L.top ?? '#F2B632', bot = L.bottom ?? '#2F5FA8', leg = ad ? 190 : 118, tor = ad ? 230 : 165, bw = (ad ? 92 : 78) * (L.belly ?? 1), hipY = -leg, shY = hipY - tor, sq = q.squash ?? 1
    g.save(); g.scale(1 / Math.sqrt(sq), sq)
    const ph = (q.walk ?? 0) * TAU, st = q.walk != null ? 1 : 0, bob = st ? -Math.abs(Math.sin(ph)) * 12 : 0
    g.translate(0, bob); if (L.bag) at(g, 0, shY + 95, { rot: (q.lean ?? 0) * .6 }, () => piece(g, rect(-bw - 30, -80, bw * 2 + 60, 170, 40, 7), L.bag))
    // legs
    for (const s of [-1, 1]) {
      const sw = st ? Math.sin(ph + (s > 0 ? Math.PI : 0)) : 0, lift = st ? Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0))) * 26 : 0, fx = s * 40 + sw * 52, fy = -16 - lift - bob
      if (!L.skirt || ad) piece(g, limb(s * 36, hipY + 6, fx, fy, L.shorts ? 25 : 33, L.shorts ? 21 : 28), L.shorts ? skin : bot, { lift: .6 })
      if (L.skirt && !ad) piece(g, limb(s * 34, hipY + 6, fx, fy, 22, 19), skin, { lift: .6 })
      if (L.socks) piece(g, limb(fx, fy - 34, fx, fy, 24, 24), L.socks, { lift: .3 })
      piece(g, smooth([[fx - 34, fy + 18], [fx - 32, fy - 12], [fx + s * 8, fy - 24], [fx + 34, fy - 10], [fx + 38, fy + 18]]), L.shoes ?? '#3B2A22', { lift: .8 })
    }
    g.translate(0, hipY); g.rotate(q.lean ?? 0); g.translate(0, -hipY)
    if (L.shorts && !L.skirt) piece(g, smooth([[-bw + 8, hipY - 34], [bw - 8, hipY - 34], [bw - 2, hipY + 46], [6, hipY + 50], [0, hipY + 12], [-6, hipY + 50], [-bw + 2, hipY + 46]]), bot, { lift: .7 })
    const arm = (s, a) => {
      const [sh, el] = a ?? [12, 8], U = ad ? 104 : 80, F = ad ? 100 : 74, A = (90 - sh) * Math.PI / 180, B = (90 - sh - el) * Math.PI / 180
      const sx = s * (bw - 16), sy = shY + 34, ex = sx + s * Math.cos(A) * U, ey = sy + Math.sin(A) * U, hx = ex + s * Math.cos(B) * F, hy = ey + Math.sin(B) * F
      const h = s > 0 ? q.hold : q.holdL
      if (L.longSleeve ?? ad) { piece(g, limb(ex, ey, hx, hy, 24, 21), top, { lift: .7, print: L.topPrint }) } else piece(g, limb(ex, ey, hx, hy, 21, 18), skin, { lift: .7 })
      if (h) at(g, hx, hy, { rot: s * (Math.PI / 2 - B) * .0 }, h)
      piece(g, oval(hx, hy, 27, 25, 3 + s), skin, { lift: .6 }); piece(g, limb(hx - s * 14, hy - 6, hx - s * 22, hy - 26, 9, 8), skin, { lift: .2, edge: 0 })
      piece(g, limb(sx, sy, ex, ey, 31, 27), top, { lift: .7, print: L.topPrint })
    }
    if (!q.front) { arm(-1, q.armL); arm(1, q.armR) }
    const w2 = L.skirt ? bw + 26 : bw
    piece(g, smooth([[-bw * .72, shY + 6], [0, shY - 6], [bw * .72, shY + 6], [bw, shY + 60], [w2 * (L.belly ?? 1 > 1 ? 1 : .98), hipY - 26], [bw * .8, hipY + 4], [0, hipY + 10], [-bw * .8, hipY + 4], [-w2, hipY - 26], [-bw, shY + 60]]), top, { print: L.topPrint })
    if (L.skirt) piece(g, smooth([[-bw + 10, hipY - 52], [bw - 10, hipY - 52], [bw + 40, hipY + (ad ? 90 : 34)], [0, hipY + (ad ? 104 : 46)], [-bw - 40, hipY + (ad ? 90 : 34)]]), bot, { lift: .8 })
    if (L.jacket) for (const s of [-1, 1]) piece(g, smooth([[s * bw * .7, shY + 4], [s * 18, shY + 6], [s * 40, hipY - 60], [s * 48, hipY + 10], [s * bw, hipY + 2], [s * (bw + 2), shY + 70]]), L.jacket, { lift: .8 })
    if (L.collar) for (const s of [-1, 1]) piece(g, poly([[0, shY + 14], [s * 58, shY - 2], [s * 44, shY + 46]]), L.collar, { lift: .5 })
    if (L.tie) { piece(g, poly([[-15, shY + 20], [15, shY + 20], [9, shY + 44], [24, shY + (ad ? 160 : 112)], [0, shY + (ad ? 186 : 134)], [-24, shY + (ad ? 160 : 112)], [-9, shY + 44]]), L.tie, { lift: .5 }) }
    if (L.buttons) for (let i = 0; i < 3; i++) piece(g, oval(0, shY + 56 + i * 42, 8), L.buttons, { lift: .3, edge: 0 })
    if (L.extra) L.extra(g, { shY, hipY, bw })
    // head
    const hy = shY - (ad ? 108 : 118)
    g.save(); g.translate(0, shY); g.rotate(q.tilt ?? 0); g.translate((q.face?.look?.[0] ?? 0) * 6, hy - shY)
    piece(g, limb(0, 100, 0, 128, 30, 34), shade(skin, -.1), { lift: 0 })
    hairBack(g, L)
    for (const s of [-1, 1]) piece(g, oval(s * 146, 14, 27, 34, 6 + s), skin, { lift: .4, print: (c) => { c.fillStyle = 'rgba(200,80,60,.35)'; c.beginPath(); c.arc(s * 146, 14, 14, 0, TAU); c.fill() } })
    piece(g, smooth([[0, -142], [96, -116], [146, -30], [140, 56], [86, 122], [0, 138], [-86, 122], [-140, 56], [-146, -30], [-96, -116]]), skin)
    if (L.beard) piece(g, smooth([[-138, 26], [-100, 54], [-44, 58], [0, 50], [44, 58], [100, 54], [138, 26], [112, 122], [0, 172], [-112, 122]]), L.beard, { lift: .5 })
    face(g, { lid: shade(skin, -.12), browColor: L.hair === 'bald' ? INK : shade(L.hairColor ?? '#3A241A', -.25), ...q.face, noMouth: true, my: 92 })
    if (L.moustache) { const lx = q.face?.look?.[0] ?? 0; g.save(); g.translate(lx * 20, 0); piece(g, smooth([[0, 50], [40, 44], [84, 74], [62, 76], [34, 80], [0, 68], [-34, 80], [-62, 76], [-84, 74], [-40, 44]]), L.moustache, { lift: .6 }); g.restore() }
    { const lk = q.face?.look ?? [0, 0]; mouth(g, lk[0] * 20, 90 + lk[1] * 9 + (L.moustache ? 14 : 0), q.face ?? {}) }
    hairFront(g, L)
    if (L.glasses) { const lk = q.face?.look ?? [0, 0]; g.save(); g.translate(lk[0] * 14, lk[1] * 9); g.strokeStyle = L.glasses; g.lineWidth = 10; shadow(g, 3, 6, 5, .35); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 62, 2, 57, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(s * 118, -4); g.lineTo(s * 140, -10); g.stroke() } g.beginPath(); g.moveTo(-7, -4); g.lineTo(7, -4); g.stroke(); g.restore() }
    if (L.hat) L.hat(g)
    g.restore()
    if (q.front) { arm(-1, q.armL); arm(1, q.armR) }
    g.restore()
  }
  const hairBack = (g, L) => { const c = L.hairColor ?? '#3A241A', d = shade(c, -.18), h = L.hair ?? 'mop'
    if (h === 'bob') piece(g, smooth([[0, -170], [120, -140], [178, -30], [182, 96], [140, 128], [0, 90], [-140, 128], [-182, 96], [-178, -30], [-120, -140]]), d)
    if (h === 'long') piece(g, smooth([[0, -172], [124, -140], [176, -20], [186, 150], [168, 262], [100, 236], [0, 200], [-100, 236], [-168, 262], [-186, 150], [-176, -20], [-124, -140]]), d)
    if (h === 'bun') { piece(g, oval(0, -190, 62, 56, 4), d); piece(g, smooth([[0, -168], [112, -140], [168, -20], [150, 60], [-150, 60], [-168, -20], [-112, -140]]), d) }
    if (h === 'pony') for (const s of [-1, 1]) piece(g, smooth([[s * 130, -60], [s * 200, -80], [s * 236, 10], [s * 214, 96], [s * 184, 60], [s * 150, 20]]), d)
    if (h === 'curly') for (let i = 0; i < 11; i++) { const a = Math.PI * (.92 + i / 10 * 1.16); piece(g, oval(Math.cos(a) * 146, Math.sin(a) * 128 - 14, 56, 54, i, .05), d, { lift: .5 }) } }
  const hairFront = (g, L) => { const c = L.hairColor ?? '#3A241A', h = L.hair ?? 'mop', hl = { print: (x) => { x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 9; x.lineCap = 'round'; for (const [a, b] of [[-70, -128], [-30, -140], [20, -138]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - 26, b + 20, a - 30, b + 50); x.stroke() } } }
    if (h === 'mop') piece(g, smooth([[-160, -18], [-172, -90], [-120, -166], [-30, -186], [20, -206], [40, -180], [118, -166], [168, -92], [162, -16], [140, -52], [112, -84], [84, -58], [58, -96], [22, -62], [-10, -98], [-44, -60], [-78, -92], [-108, -54], [-138, -66]]), c, hl)
    if (h === 'short') piece(g, smooth([[-154, -20], [-160, -100], [-96, -164], [10, -176], [110, -156], [160, -92], [154, -18], [132, -66], [70, -94], [-20, -88], [-96, -98], [-134, -62]]), c, hl)
    if (h === 'spiky') piece(g, poly([[-156, -20], [-186, -84], [-150, -92], [-164, -158], [-104, -146], [-86, -208], [-34, -168], [6, -222], [42, -168], [98, -202], [106, -146], [166, -148], [150, -88], [184, -76], [154, -20], [128, -78], [84, -62], [50, -94], [8, -66], [-34, -96], [-78, -62], [-120, -84]]), c, hl)
    if (h === 'bob' || h === 'long') piece(g, smooth([[-164, 30], [-172, -80], [-110, -164], [0, -184], [110, -164], [172, -80], [164, 30], [140, -10], [122, -62], [40, -78], [-40, -78], [-122, -62], [-140, -10]]), c, hl)
    if (h === 'bun' || h === 'pony') piece(g, smooth([[-156, 0], [-164, -84], [-104, -160], [0, -176], [104, -160], [164, -84], [156, 0], [130, -56], [60, -106], [0, -124], [-40, -100], [-126, -52]]), c, hl)
    if (h === 'curly') for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + i / 7 * .84); piece(g, oval(Math.cos(a) * 118, Math.sin(a) * 112 - 14, 44, 40, i + 20, .05), c, { lift: .6 }) } }

  // ---- animals. animal(g, look, pose): sitting or standing upright, feet at (0,0), ~430 tall ----
  // look: { color, belly, ear: 'floppy|point|round|long', earColor, snout, nose, tail: 'curl|bushy|thin|none', patch, collar, stripes }   pose: { wag, tilt, lean, squash, pawL, pawR, face, tongue }
  const animal = (g, L = {}, q = {}) => {
    const c = L.color ?? '#C98A4B', b = L.belly ?? '#F6E3C2', sq = q.squash ?? 1; g.save(); g.scale(1 / Math.sqrt(sq), sq); g.rotate(q.lean ?? 0)
    const w = q.wag ?? 0
    if (L.tail !== 'none') at(g, 88, -58, { rot: w * .5 }, () => { const T = L.tail ?? 'curl'; piece(g, T === 'bushy' ? smooth([[-10, 20], [70, 10], [130, -60], [120, -160], [70, -180], [60, -90], [10, -40]]) : T === 'thin' ? limb(0, 0, 110, -90, 14, 9, 40) : limb(0, 0, 86, -96, 26, 15, 26), c) })
    for (const s of [-1, 1]) piece(g, oval(s * 72, -30, 54, 34, 4 + s), c)
    piece(g, smooth([[0, -246], [74, -210], [108, -90], [78, -10], [0, 0], [-78, -10], [-108, -90], [-74, -210]]), c, { print: L.stripes })
    piece(g, oval(0, -82, 58, 78, 5), b, { lift: .3 })
    for (const s of [-1, 1]) { const p = s < 0 ? q.pawL : q.pawR, up = p ?? 0; piece(g, limb(s * 58, -178, s * (64 + up * 60), -46 - up * 190, 27, 25), c, { lift: .8 }) }
    const band = () => { if (L.collar) { piece(g, smooth([[-76, -222], [0, -204], [76, -222], [74, -192], [0, -176], [-74, -192]]), L.collar, { lift: .5 }); piece(g, oval(0, -172, 17), '#F4C63B', { lift: .5 }) } }
    if (q.mid) { band(); q.mid(g) }                            // mid(g): a thing held in front of the body but BEHIND the head: it can never cover the mouth
    g.save(); g.translate(0, -236); g.rotate(q.tilt ?? 0); g.translate(0, -78)
    const ec = L.earColor ?? shade(c, -.28), E = L.ear ?? 'floppy'
    if (E !== 'floppy') for (const s of [-1, 1]) piece(g, E === 'point' ? poly([[s * 40, -92], [s * 138, -30], [s * 128, -172]]) : E === 'long' ? limb(s * 58, -80, s * (80 + w * 8), -240, 32, 24, s * 10) : oval(s * 104, -92, 46, 46, 3), c)
    if (E === 'point') for (const s of [-1, 1]) piece(g, poly([[s * 68, -96], [s * 120, -62], [s * 116, -140]]), L.inner ?? '#F3A9A0', { lift: .3 })
    piece(g, smooth([[0, -122], [92, -100], [140, -14], [116, 70], [0, 100], [-116, 70], [-140, -14], [-92, -100]]), c, { print: L.stripes })
    if (L.patch) piece(g, oval(62, -14, 60, 68, 6), L.patch, { lift: .25 })
    if (E === 'floppy') for (const s of [-1, 1]) at(g, s * 104, -84, { rot: s * -.12 + w * .08 }, () => piece(g, smooth([[-s * 18, -18], [s * 34, -12], [s * 66, 60], [s * 52, 142], [s * 14, 140], [-s * 4, 60]]), ec))
    face(g, { lid: shade(c, -.15), space: 56, nose: 0, blush: .25, ...q.face, noMouth: true })
    const lk = q.face?.look ?? [0, 0]; g.translate(lk[0] * 16, lk[1] * 9)
    piece(g, oval(0, 58, 62, 44, 8), L.snout ?? b, { lift: .4 })
    mouth(g, 0, 70, { ...q.face }); if (q.tongue) piece(g, rect(-15, 76, 32, 46 + q.tongue * 14, 16, 3, 1), '#EE6E78', { lift: .3 })
    piece(g, oval(0, 32, 25, 18, 3), L.nose ?? '#2A1A12', { lift: .4 }); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-8, 26, 7, 4, -.4, 0, TAU); g.fill()
    g.restore()
    if (!q.mid) band()
    g.restore()
  }

  // ---- set pieces ----
  const wall = (g, c, print, seed = 1) => piece(g, rect(-3000, -3000, 6000, 6000, 0, seed, 0), c, { lift: 0, ink: 0, edge: 0, print })
  const floor = (g, y, c, o = {}) => piece(g, poly([[-1400, y + 4], [-700, y - 4], [0, y + 5], [700, y - 3], [1400, y + 4], [1400, 1700], [-1400, 1700]]), c, { lift: -1, print: (x) => { x.strokeStyle = 'rgba(50,20,5,.28)'; x.lineWidth = 5
    if (o.tiles) { for (let i = -14; i < 15; i++) { x.beginPath(); x.moveTo(i * 90, y); x.lineTo(i * 260, y + 900); x.stroke() } for (let i = 0, yy = y; i < 9; i++) { yy += 34 + i * 26; x.beginPath(); x.moveTo(-1400, yy); x.lineTo(1400, yy); x.stroke() } }
    else for (let i = 0, yy = y; i < 9; i++) { const y0 = yy; yy += 40 + i * 24; x.beginPath(); x.moveTo(-1400, yy); x.lineTo(1400, yy + hs(i) * 6); x.stroke(); for (let k = 0; k < 6; k++) { const X = -1300 + k * 520 + hash(i * 7) * 400; x.beginPath(); x.moveTo(X, y0); x.lineTo(X * 1.03, yy); x.stroke() } }; o.print?.(x) }, ...o })
  const skirting = (g, y, c) => piece(g, rect(-1400, y - 44, 2800, 48, 4, 2, 2), c, { lift: .8 })
  const window_ = (g, x, y, w, h, o = {}) => at(g, x, y, () => { piece(g, rect(-w / 2 - 26, -h / 2 - 26, w + 52, h + 52, 14, 3), o.frame ?? '#FFF6E5', { lift: 1.4 }); const p = rect(-w / 2, -h / 2, w, h, 6, 4); g.save(); g.clip(p); piece(g, p, o.sky ?? '#9AD3EA', { lift: 0, ink: 0 }); (o.view ?? ((q) => { sun(q, w * .22, -h * .2, 44); cloud(q, -w * .2, -h * .1, .5); hill(q, 0, h * .5, w * .9, h * .4, '#7DB65A') }))(g); g.restore()
    g.save(); shadow(g, 5, 7, 7); g.strokeStyle = o.frame ?? '#FFF6E5'; g.lineWidth = 18; g.beginPath(); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); g.restore(); if (o.curtain) for (const s of [-1, 1]) piece(g, smooth([[s * (w / 2 + 60), -h / 2 - 50], [s * w * .12, -h / 2 - 50], [s * w * .3, 0], [s * w * .42, h / 2 + 30], [s * (w / 2 + 70), h / 2 + 50]]), o.curtain, { lift: 1.6, print: stripes('rgba(80,20,10,.12)', 34) }); piece(g, rect(-w / 2 - 50, h / 2 + 18, w + 100, 34, 6, 5), o.frame ?? '#FFF6E5', { lift: 1.5 }) })
  const sun = (g, x, y, r, c = '#FFD34E', t = 0) => at(g, x, y, { rot: t * .12 }, () => { const n = 12, pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, k = i % 2 ? r * 1.18 : r * 1.65; pts.push([Math.cos(a) * k, Math.sin(a) * k]) } piece(g, poly(pts), shade(c, .25)); piece(g, oval(0, 0, r), c) })
  const cloud = (g, x, y, s = 1, c = '#FFFDF6') => at(g, x, y, { s }, () => piece(g, smooth([[-150, 40], [-160, 0], [-110, -34], [-70, -30], [-40, -84], [30, -88], [66, -40], [120, -46], [160, 0], [146, 42], [0, 48]]), c, { lift: 1.6 }))
  const hill = (g, x, y, w, h, c, seed = 1) => piece(g, smooth([[x - w, y + 60], [x - w * .8, y - h * .5], [x - w * .3, y - h * (.95 + hs(seed) * .1)], [x + w * .2, y - h * .85], [x + w * .7, y - h * .55], [x + w, y + 60]]), c, { lift: 1.4 })
  const tree = (g, x, y, s = 1, c = '#5FA04E', t = 0, seed = 1) => at(g, x, y, { s, rot: Math.sin(t * 1.6 + seed) * .015 }, () => { piece(g, smooth([[-26, 10], [-18, -200], [-52, -260], [0, -232], [48, -268], [20, -200], [30, 10]]), '#8A5A36'); for (const [X, Y, r, k] of [[-86, -300, 104, -.12], [92, -310, 100, -.06], [0, -400, 128, .06], [-10, -280, 96, .16]]) piece(g, oval(X, Y, r, r * .9, seed + X, .06), shade(c, k), { lift: 1.2 }) })
  const bush = (g, x, y, s = 1, c = '#4E8F45', seed = 1) => at(g, x, y, { s }, () => piece(g, smooth([[-170, 20], [-190, -50], [-130, -110], [-80, -90], [-30, -150], [40, -140], [80, -94], [140, -104], [190, -40], [170, 20]]), c, { lift: 1.5, print: (q) => { q.strokeStyle = 'rgba(255,255,255,.18)'; q.lineWidth = 7; for (let i = 0; i < 16; i++) { const X = hs(seed + i) * 150, Y = -hash(seed + i * 3) * 100; q.beginPath(); q.arc(X, Y, 14, Math.PI, TAU); q.stroke() } } }))
  const house = (g, x, y, s = 1, c = '#F0C987', roof = '#C8503C', seed = 1) => at(g, x, y, { s }, () => { piece(g, rect(-120, -210, 240, 214, 4, seed), c, { lift: 1.2 }); piece(g, poly([[-160, -196], [0, -330], [160, -196]]), roof, { lift: 1.3, print: lines('rgba(60,10,0,.25)', 24) }); piece(g, rect(-28, -104, 56, 108, 8, seed + 1), '#6B3F2A'); for (const X of [-74, 74]) piece(g, rect(X - 26, -160, 52, 52, 4, seed + 2), '#FFE79A', { lift: .5 }) })
  const board = (g, x, y, w, h, o = {}) => at(g, x, y, () => { piece(g, rect(-w / 2 - 24, -h / 2 - 24, w + 48, h + 48, 10, 6), o.frame ?? '#A8672F', { lift: 1.6 }); piece(g, rect(-w / 2, -h / 2, w, h, 4, 5), o.color ?? '#2F6B55', { lift: 0, edge: 5, print: (q) => { q.globalAlpha = .08; q.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { q.beginPath(); q.ellipse(hs(i + 3) * w * .45, hs(i + 8) * h * .4, 120, 26, hs(i) * .6, 0, TAU); q.fill() } q.globalAlpha = 1 } }); o.draw?.(g); piece(g, rect(-w / 2, h / 2 + 10, w, 24, 6, 9), shade(o.frame ?? '#A8672F', .15)) })
  const frame = (g, x, y, w, h, c, draw, rot = 0) => at(g, x, y, { rot }, () => { piece(g, rect(-w / 2 - 16, -h / 2 - 16, w + 32, h + 32, 6, x), c, { lift: 1.2 }); const p = rect(-w / 2, -h / 2, w, h, 3, y); piece(g, p, '#FFF6E2', { lift: 0 }); if (draw) { g.save(); g.clip(p); draw(g); g.restore() } })
  const shelf = (g, x, y, w, seed = 1, cols = ['#C8503C', '#2F8F83', '#F2B632', '#3E6DB5', '#7A4E8C', '#E98A4A']) => at(g, x, y, () => { for (let X = -w / 2 + 16, i = 0; X < w / 2 - 40; i++) { const bw = 22 + hash(seed + i) * 20, bh = 86 + hash(seed + i * 3) * 54; piece(g, rect(X, -bh, bw, bh, 3, seed + i, 2), cols[Math.floor(hash(seed + i * 7) * cols.length)], { lift: .6 }); X += bw + 2; if (hash(seed + i * 11) > .82) X += 34 } piece(g, rect(-w / 2, 0, w, 26, 4, seed), '#9B6236', { lift: 1.4 }) })
  const desk = (g, x, y, w, h, c = '#B9763F') => at(g, x, y, () => { for (const s of [-1, 1]) piece(g, rect(s * (w / 2 - 34) - 15, 0, 30, h, 4, 3 + s), shade(c, -.25)); piece(g, rect(-w / 2 + 20, 26, w - 40, Math.min(110, h * .45), 6, 4), shade(c, -.1)); piece(g, rect(-w / 2, -14, w, 44, 10, 5), c, { lift: 1.4 }) })
  const lamp = (g, x, y, len = 300, c = '#E2574A', swing = 0) => at(g, x, y, { rot: swing }, () => { g.save(); g.strokeStyle = '#3A2A20'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke(); g.restore(); piece(g, oval(0, len + 74, 28), '#FFE9A0', { lift: .4 }); piece(g, smooth([[-22, len], [22, len], [92, len + 76], [-92, len + 76]]), c) })
  const sheet = (g, x, y, w, h, o = {}) => at(g, x, y, { rot: o.rot ?? 0 }, () => piece(g, o.torn ? torn(-w / 2, -h / 2, w, h, o.seed ?? 3, 9) : rect(-w / 2, -h / 2, w, h, 4, o.seed ?? 3), o.color ?? '#FFFDF4', { lift: o.lift ?? 1.2, print: (q) => { if (o.lined !== false) { lines('#A9C2DD', 30)(q); q.fillStyle = 'rgba(220,70,60,.6)'; q.fillRect(-w / 2 + w * .16, -h, 3, h * 2) } o.draw?.(q) } }))

  // ---- the paper theatre: layers at different depths, a moving camera ----
  // stage(g, cam {x, y, zoom, rot}, [{ z, draw(g), blur }]), far to near. z = 0 is where the actors are, 600 = far away, -250 = close to the lens
  const F = 900
  // { screen: 1 } = drawn in frame pixels, (0,0) = bottom middle of the frame: for blurred things right in front of the lens
  const PAD = 60, far = []                                     // blurred layers are drawn bigger than the frame, so the blur has no pale rim
  const stage = (g, cam, layers) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#E9D8B8'; g.fillRect(0, 0, W, H)
    for (const L of layers) {
      const k = (cam.zoom ?? 1) * F / (F + (L.z ?? 0)), set = (q, p) => { if (L.screen) return q.setTransform(1, 0, 0, 1, W / 2 + p, H + p); q.setTransform(1, 0, 0, 1, W / 2 + (cam.sx ?? 0) + p, H / 2 + (cam.sy ?? 0) + p); q.rotate(cam.rot ?? 0); q.scale(k, k); q.translate(-(cam.x ?? 0), -(cam.y ?? 0)) }
      if (!L.blur) { g.save(); set(g, 0); L.draw(g); g.restore(); continue }
      const A = far.pop() || canvas(W + PAD * 2, H + PAD * 2), a = A.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, A.width, A.height); a.save(); set(a, PAD); L.draw(a); a.restore()
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = `blur(${L.blur}px)`; g.drawImage(A, -PAD, -PAD); g.filter = 'none'; g.restore(); far.push(A)
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
  }
  // ---- light: call after stage(), before the caption ----
  // light(g, { tint:'#ffd9a0', amount:.35, x, y, r, glow:.35, vignette:.45, shafts:0..1 })
  const light = (g, o = {}) => {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0)
    if (o.tint) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = o.amount ?? .3; g.fillStyle = o.tint; g.fillRect(0, 0, W, H); g.globalAlpha = 1 }
    const x = o.x ?? 380, y = o.y ?? 620, r = o.r ?? 1000, gl = o.glow ?? .32
    g.globalCompositeOperation = 'soft-light'; let q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,240,200,${gl * 2})`); q.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H)
    // the key side: a warm wash that dies halfway, and real shade on the other side
    const sd = o.side ?? .6; q = KEY > 0 ? g.createLinearGradient(0, H * .3, W, H * .62) : g.createLinearGradient(W, H * .3, 0, H * .62)
    const wash = (mode, stops) => { g.globalCompositeOperation = mode; for (const [at, c] of stops) q.addColorStop(at, c); g.fillStyle = q; g.fillRect(0, 0, W, H); q = KEY > 0 ? g.createLinearGradient(0, H * .3, W, H * .62) : g.createLinearGradient(W, H * .3, 0, H * .62) }
    wash('soft-light', [[0, `rgba(255,236,180,${sd})`], [.55, 'rgba(255,236,180,0)']]); wash('multiply', [[.42, 'rgba(96,52,84,0)'], [1, `rgba(96,52,84,${sd * .7})`]])
    if (o.shafts) { g.globalCompositeOperation = 'soft-light'; for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,246,214,${.5 * o.shafts})`; g.beginPath(); const X = -200 + i * 330, m = (v) => KEY > 0 ? v : W - v; g.moveTo(m(X), -50); g.lineTo(m(X + 170), -50); g.lineTo(m(X + 900), H + 50); g.lineTo(m(X + 560), H + 50); g.fill() } }
    g.globalCompositeOperation = 'multiply'; const v = o.vignette ?? .36; q = g.createRadialGradient(W / 2, H * .45, 560, W / 2, H * .48, 1240); q.addColorStop(0, 'rgba(90,45,20,0)'); q.addColorStop(1, `rgba(60,28,20,${v})`); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore()
  }
  // ---- captions: black type on torn paper, the key word in red. words = [{ w, hot }], age = seconds since this caption appeared ----
  const caption = (g, words, age = 1, o = {}) => {
    if (!words.length) return
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); let size = o.size ?? 92; const font = (s) => `900 ${s}px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif`, up = words.map((q) => ({ ...q, w: q.w.toUpperCase() }))
    const width = () => { g.font = font(size); return up.map((q) => g.measureText(q.w).width) }; let ws = width(), gap = size * .3, tot = ws.reduce((a, b) => a + b, 0) + gap * (up.length - 1)
    if (tot > 860) { size *= 860 / tot; ws = width(); gap = size * .3; tot = ws.reduce((a, b) => a + b, 0) + gap * (up.length - 1) }
    const seed = o.seed ?? up[0].w.length * 3 + up.length, k = age < 1 / 12 ? .86 : age < 2 / 12 ? 1.05 : 1
    g.translate(W / 2, o.y ?? 1510); g.rotate(hs(seed) * .022); g.scale(k, k)
    const hh = size * 1.62; at(g, 9, 9, { rot: .012 }, () => piece(g, torn(-tot / 2 - 48, -hh / 2, tot + 96, hh, seed + 5, 8), '#E9D9B6', { lift: 2, ink: 0 })); piece(g, torn(-tot / 2 - 44, -hh / 2 + 2, tot + 88, hh - 6, seed, 7), '#FFFDF5', { lift: .8, ink: 0, edge: 3 })
    g.font = font(size); g.textBaseline = 'middle'; g.textAlign = 'left'; let x = -tot / 2; up.forEach((q, i) => { g.fillStyle = q.hot ? '#D92B23' : '#1C1410'; g.fillText(q.w, x, size * .04); x += ws[i] + gap }); g.restore()
  }
  // ---- effects ----
  const burst = (g, x, y, r, c = '#FFD34E', age = 1, n = 14) => at(g, x, y, { s: back(age / .25), rot: .1 }, () => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, k = (i % 2 ? .66 : 1) * r * (1 + hs(i) * .08); p.push([Math.cos(a) * k, Math.sin(a) * k]) } piece(g, poly(p), c, { lift: 1.4, border: 8 }) })
  const confetti = (g, t, o = {}) => { for (let i = 0; i < (o.n ?? 40); i++) { const X = hs(i + 2) * 620, sp = 240 + hash(i) * 260, Y = -1050 + ((t * sp + hash(i + 5) * 2100) % 2100); at(g, X + Math.sin(t * 2 + i) * 30, Y, { rot: t * (2 + hash(i) * 4) + i }, () => piece(g, rect(-12, -9, 24, 18, 2, i), (o.colors ?? ['#E2574A', '#F2B632', '#3E8F86', '#3E6DB5', '#FFFDF4'])[i % 5], { lift: .8, ink: 0, edge: 2 })) } }
  const speed = (g, x, y, r, age = 0) => { g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,250,235,.85)'; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + hs(i + Math.floor(age * 12)) * .08, q = r * (1 + hash(i + Math.floor(age * 12)) * .3); g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a - .03) * 1700, Math.sin(a - .03) * 1700); g.lineTo(Math.cos(a + .03) * 1700, Math.sin(a + .03) * 1700); g.fill() } g.restore() }
  return { setKey, W, H, hash, hs, pose, stepT, clamp, mix, ease, back, key, shade, smooth, poly, oval, rect, limb, torn, piece, cutout, at, wob, stripes, checks, dots, lines, text, face, mouth, person, animal, wall, floor, skirting, window: window_, sun, cloud, hill, tree, bush, house, board, frame, shelf, desk, lamp, sheet, stage, light, caption, burst, confetti, speed, INK }
})()
