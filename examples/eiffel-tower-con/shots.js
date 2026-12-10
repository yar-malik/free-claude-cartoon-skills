// shots.js: one entry per shot. cfg(lt,d) -> camera effects; draw(lt,d) draws the scene.
const punch = (lt, at) => (at == null ? 0 : 0.15 * smoothstep(at, at + 0.15, lt))
function newspaper(x0, y0, w, h, o = {}) {
  ctx.save(); if (o.rot) { ctx.translate(x0 + w / 2, y0); ctx.rotate(o.rot); ctx.translate(-(x0 + w / 2), -y0) }
  S([[x0, y0], [x0 + w / 2, y0 + 6], [x0 + w, y0], [x0 + w + 6, y0 + h / 2], [x0 + w, y0 + h], [x0 + w / 2, y0 + h - 6], [x0, y0 + h], [x0 - 6, y0 + h / 2]], { fill: '#efe6cf', shade: '#cfc29e', sd: [-14, -10], lw: 10, sharp: true, hatchSp: 12 })
  L([[x0 + w / 2, y0 + 6], [x0 + w / 2, y0 + h - 6]], 4, 'rgba(60,40,20,0.5)')
  // masthead: thick squiggle, no readable words
  ctx.fillStyle = '#2a1e14'; ctx.fillRect(x0 + 40, y0 + 34, w - 80, 10); ctx.fillRect(x0 + 40, y0 + 110, w - 80, 6)
  squiggles(x0 + 80, y0 + 74, w - 160, 1, 30, 'rgba(30,20,10,0.85)', 51)
  const cw = (w - 100) / 3
  for (let k = 0; k < 3; k++) {
    const cx = x0 + 40 + k * (cw + 10)
    if (o.towerPic && k === 1) {
      S(R(cx, y0 + 140, cw * 2, h * 0.42), { fill: '#e0d4b0', lw: 5, sharp: true, hatch: false })
      ctx.save(); ctx.beginPath(); ctx.rect(cx, y0 + 140, cw * 2, h * 0.42); ctx.clip(); tower(cx + cw, y0 + 140 + h * 0.41, (h * 0.39) / 1560, { col: '#8a7a64', shade: '#5a4a38' }); ctx.restore()
      squiggles(cx, y0 + 160 + h * 0.42, cw * 2, 6, 26, 'rgba(40,30,20,0.5)', 60 + k)
      break
    }
    squiggles(cx, y0 + 150, cw, Math.floor((h - 170) / 26), 26, 'rgba(40,30,20,0.5)', 60 + k)
  }
  ctx.restore()
}

const drift = (lt, d, amt = 30) => (lt - d / 2) * amt // slow sideways camera move: makes the layers slide at different speeds
const hotelLight = { x: 0.3, y: -1, rim: 'rgba(255,206,120,0.95)' }
function hotelBack(c, z = 1.3, blur = 6) { layer(() => { ctx.save(); cam({ x: c.x + (c.bx || 0), y: c.by || 960, z }, 0.55); hotelWall(T); ctx.restore() }, { blur, bright: 0.78 }) }

const SHOT = {
  hook: {
    cfg: (lt, d) => ({ grade: ['#ffe6c8', '#ffcf9e'], vig: 0.55, label: ['PARIS, 1925', 0.15] }),
    draw: (lt, d) => {
      const p = lt / d, c = { x: 540 + drift(lt, d, 40), y: lerp(1060, 900, ease(p)), z: lerp(1.12, 1.02, ease(p)) }
      paris(c, lt, { towerX: 400, towerS: 0.85, chars: () => {
        drawLustig(800, 1010, 0.5, { full: true, m: mood('smug'), t: lt, turn: -0.45, talk: talkAt(T, 0.6), arms: [[-360, 60 + Math.sin(lt * 3) * 10], null] })
      } })
    },
  },
  smirk: {
    cfg: (lt) => ({ punch: punch(lt, 0), grade: ['#ffe6c8', '#ffcf9e'], vig: 0.6 }),
    draw: (lt, d) => {
      const c = { x: 540 + drift(lt, d, 50), y: 960, z: 1 + lt * 0.04 }
      const turn = lerp(-0.5, 0.2, easeOut(lt / 0.5))
      paris(c, lt, { towerX: 300, towerS: 0.95, towerY: 1700, towerBlur: 5, midBlur: 6, near: 'close', chars: () => {
        drawLustig(560, 760, 1.3, { m: mood('smug', { brow: [-2, 22 + 12 * smoothstep(0.1, 0.4, lt)] }), t: lt, turn, look: [0.5, 0], headTilt: 0.05 * smoothstep(0.1, 0.4, lt) })
      } })
    },
  },
  paper: {
    cfg: (lt, d) => ({ grade: ['#f2fff4', '#ffd9a8'], vig: 0.55 }),
    draw: (lt, d) => {
      const p = lt / d, c = { x: 540 + drift(lt, d, 40), y: 960, z: 1.0 + p * 0.08 }
      const low = smoothstep(0.42, 0.62, p) // paper lowers
      cafe(c, lt, { chars: () => {
        const s = 1.05, top = lerp(10, 420, low) // local y of paper top
        drawLustig(540, 800, s, { m: low > 0.5 ? mood('sly') : mood('neutral', { lid: 0.3, brow: [8, 14] }), t: lt, look: low > 0.5 ? [0.8, 0] : [0, 0.6], turn: low > 0.5 ? lerp(0, 0.5, smoothstep(0.6, 0.75, p)) : -0.15,
          prop: () => newspaper(-420, top, 840, 640, { towerPic: true, rot: Math.sin(lt * 3) * 0.015 }),
          arms: [[-400, top + 260], [400, top + 260]], grip: true })
      } })
    },
  },
  forger: {
    cfg: (lt, d) => { const ts = 1.2, k = lt - ts; return { grade: ['#fff4d8', '#ffe2b0'], vig: 0.65, shake: k > 0 && k < 0.3 ? (1 - k / 0.3) * 18 : 0 } },
    draw: (lt, d) => {
      const ts = 1.2, c = { x: 560 + drift(lt, d, 30), y: 960, z: 1.0 + lt * 0.04 }
      const lift = lt < ts ? 1 - smoothstep(ts - 0.3, ts, lt) : 0.85 * smoothstep(ts + 0.25, ts + 0.6, lt)
      forgerDesk(c, lt, { stamped: lt >= ts ? 1 : 0 })
      charLayer(c, () => stampTool(670, 1120, 1, lift), { light: { x: -0.3, y: -0.95, rim: 'rgba(255,214,140,0.8)' } })
      inLayer(c, 1.6, () => forgerNear(lt), { blur: 10 })
    },
  },
  official: {
    cfg: (lt) => ({ grade: ['#e8f0ff', '#fff0cc'], vig: 0.55 }),
    draw: (lt, d) => {
      const c = { x: 540 + drift(lt, d, 36), y: 960, z: 1 + lt * 0.03 }
      ministry(c, lt, { chars: () => drawLustig(560, 780, 1.12, { m: mood('proud'), t: lt, turn: 0.35 + Math.sin(lt * 1.5) * 0.08, headTilt: -0.05 + Math.sin(lt * 2) * 0.02, talk: talkAt(T, 0.8), medal: true }) })
    },
  },
  hotel: {
    cfg: (lt) => ({ grade: ['#fff0e0', '#ffd8b0'], vig: 0.55 }),
    draw: (lt, d) => {
      const p = lt / d
      hotelScene({ x: lerp(300, 800, ease(p)), y: 960, z: 1.42 }, lt, {})
    },
  },
  honest: {
    cfg: (lt) => ({ punch: punch(lt, 0), grade: ['#fff0e0', '#ffd8b0'], vig: 0.55 }),
    draw: (lt, d) => {
      const c = { x: 540 + drift(lt, d, 40), y: 960, z: 1, bx: 360 }
      hotelBack(c)
      const spread = smoothstep(0, 0.3, lt)
      charLayer(c, () => drawLustig(540, 760, 1.15, { m: mood('charm', { brow: [16, 20] }), t: lt, talk: talkAt(T, 1), turn: -0.2 + Math.sin(lt * 2.4) * 0.12, arms: [[lerp(-250, -420, spread), lerp(700, 440, spread)], [lerp(250, 420, spread), lerp(700, 440, spread)]] }), { light: hotelLight })
      inLayer(c, 1.6, () => hotelCloseNear(lt, 1), { blur: 10 })
      dust(12, 3, lt)
    },
  },
  scrap: {
    cfg: (lt) => ({ punch: punch(lt, wordTime('scrap', 'For')), grade: ['#fff0e0', '#ffd8b0'], vig: 0.6 }),
    draw: (lt, d) => {
      const shocked = lt >= wordTime('scrap', 'sell') - 0.1
      hotelScene({ x: 465 + drift(lt, d, 20), y: 1030, z: 2.1 + lt * 0.03 }, lt, { shocked })
    },
  },
  mark: {
    cfg: (lt) => ({ punch: punch(lt, wordTime('mark', 'André')), grade: ['#fff0e0', '#ffd8b0'], vig: 0.6 }),
    draw: (lt, d) => {
      const ta = wordTime('mark', 'André')
      const c = { x: 540 + drift(lt, d, 40), y: 960, z: 1 + lt * 0.03, bx: lt < ta ? 460 : -240 }
      hotelBack(c)
      if (lt < ta) { const sw = Math.sin(lt * 4.5); charLayer(c, () => drawLustig(540, 760, 1.2, { m: mood('sly'), t: lt, turn: sw * 0.5, look: [sw > 0 ? 1 : -1, 0] }), { light: hotelLight }) }
      else charLayer(c, () => drawPoisson(540, 780, 1.2, { m: mood('eager', { sweat: 0 }), t: lt, turn: -0.35, look: [-0.1, 0] }), { light: hotelLight })
      inLayer(c, 1.6, () => hotelCloseNear(lt, lt < ta ? 1 : -1), { blur: 10 })
    },
  },
  poisson: {
    cfg: (lt) => ({ punch: punch(lt, 0), grade: ['#fff0e0', '#ffd8b0'], vig: 0.55 }),
    draw: (lt, d) => {
      const c = { x: 540 + drift(lt, d, 40), y: 960, z: 1.05 + lt * 0.03, bx: -340, by: 900 }
      hotelBack(c)
      charLayer(c, () => drawPoisson(540, 760, 1.15, { m: mood('eager'), t: lt, talk: talkAt(T, 0.7), turn: -0.4 + Math.sin(lt * 3) * 0.1, headTilt: Math.sin(lt * 4) * 0.04, look: [-0.6, -0.2],
        arms: [[-300, 640 + Math.sin(lt * 9) * 15], [300, 640 - Math.sin(lt * 9) * 15]] }), { light: hotelLight })
      inLayer(c, 1.6, () => hotelCloseNear(lt, -1), { blur: 10 })
    },
  },
  bribe: {
    cfg: (lt) => ({ punch: punch(lt, wordTime('bribe', 'bribe')), grade: ['#fff0e0', '#ffd8b0'], vig: 0.6 }),
    draw: (lt, d) => {
      const tb = wordTime('bribe', 'bribe'), c = { x: 540 + drift(lt, d, 30), y: 960, z: 1.0 + lt * 0.02, by: 900 }
      hotelBack(c, 1.2, 5)
      const give = smoothstep(tb - 0.35, tb, lt), tuck = smoothstep(tb + 0.25, tb + 0.7, lt)
      charLayer(c, () => {
        const LX = 290, PX = 800, Y = 800, s = 0.78
        // hands: Poisson's right reaches left; Lustig's right takes it, then tucks it in his jacket
        const pHand = [380, 430], lHand = [lerp(lerp(150, 300, give), 140, tuck), lerp(lerp(700, 470, give), 560, tuck)]
        drawPoisson(PX, Y, s, { dir: -1, m: mood('nervous'), t: lt, turn: 0.55, look: [0.8, 0], arms: [null, pHand] })
        drawLustig(LX, Y, s, { m: mood('whisper'), t: lt, talk: talkAt(T, 0.5), turn: 0.55, look: [1, 0], headTilt: 0.06, arms: [null, lHand] })
        // envelope
        const pw = [PX - pHand[0] * s, Y + pHand[1] * s], lw = [LX + lHand[0] * s, Y + lHand[1] * s]
        const ex = lerp(pw[0], lw[0], give), ey = lerp(pw[1], lw[1], give)
        ctx.save(); ctx.translate(ex, ey - 30); ctx.rotate(-0.2 + give * 0.3); const sc = 1 - 0.5 * tuck; ctx.scale(sc, sc)
        S(R(-90, -55, 180, 110), { fill: '#f4e9cc', shade: '#cdbd92', sd: [-8, -8], lw: 8, sharp: true, hatch: false }); L([[-90, -55], [0, 10], [90, -55]], 4)
        S([[-30, -60], [-20, -90], [10, -64]], { fill: '#bfe0b0', lw: 4, sharp: true }); S([[10, -60], [26, -92], [40, -58]], { fill: '#bfe0b0', lw: 4, sharp: true })
        ctx.restore()
      }, { light: hotelLight })
      inLayer(c, 1.6, () => hotelCloseNear(lt, -1), { blur: 10 })
      dust(10, 5, lt)
    },
  },
  austria: {
    cfg: (lt) => ({ grade: ['#e8f4ff', '#fff2dc'], vig: 0.55 }),
    draw: (lt, d) => {
      const ta = wordTime('austria', 'Austria'), c = { x: 540 + drift(lt, d, 30), y: 960 + Math.sin(lt * 22) * 3, z: 1.0 + lt * 0.02 }
      trainInterior(c, lt, { sign: smoothstep(ta - 1.4, ta - 0.1, lt), chars: () => {
        drawLustig(650, 760, 0.9, { m: mood('grin'), t: lt, turn: -0.4, talk: 0.35 + 0.45 * Math.abs(Math.sin(lt * 11)), look: [-0.7, -0.1], headTilt: -0.06 + Math.sin(lt * 22) * 0.01, arms: [[-160, 640], [190, 700]] })
        moneyBag(700, 1520, 1.15, lt)
      } })
    },
  },
  ashamed: {
    cfg: (lt) => ({ punch: punch(lt, 0), grade: ['#f0f0ff', '#ffd2a8'], vig: 0.65 }),
    draw: (lt, d) => {
      const tp = wordTime('ashamed', 'papers'), c = { x: 540 + drift(lt, d, 36), y: 960, z: 1.0 + lt * 0.03 }
      scrapyard(c, lt, { chars: () => {
        const shake = lt > tp ? Math.sin(lt * 50) * 6 * Math.max(0, 1 - (lt - tp) / 0.5) : 0
        drawPoisson(540, 720, 1.1, { m: mood('ashamed'), blushAmt: smoothstep(0, 1.5, lt), t: lt, look: lt < tp ? [0.9, 0.3] : [0, 1], turn: lt < tp ? 0.5 : lerp(0.5, 0.05, smoothstep(tp, tp + 0.3, lt)), headTilt: 0.06,
          prop: () => newspaper(-330 + shake, 470, 660, 500, { rot: -0.05 }), arms: [[-330, 620], [330, 620]], grip: true })
      } })
    },
  },
  twist: {
    cfg: (lt) => { const tt = wordTime('twist', 'tried'), ta = wordTime('twist', 'again'); return { punch: punch(lt, tt) + punch(lt, ta) * 0.5, grade: ['#ffe6c8', '#ffcf9e'], vig: 0.7, shake: lt > ta && lt < ta + 0.45 ? (1 - (lt - ta) / 0.45) * 26 : 0, flash: lt > ta ? Math.max(0, 1 - (lt - ta) / 0.25) : 0 } },
    draw: (lt, d) => {
      const tt = wordTime('twist', 'tried')
      if (lt < tt) {
        const c = { x: 540 + lt * 30, y: 980, z: 1.05 + lt * 0.04 }
        paris(c, lt, { towerX: 540, towerS: 0.85, chars: () => {
          const bob = Math.abs(Math.sin(lt * 7)) * 10
          drawLustig(640 - lt * 30, 1000 - bob, 0.5, { full: true, stride: Math.sin(lt * 7) * 0.6, m: mood('smug'), t: lt, turn: -0.5, arms: [null, [330, 800]],
            after: () => { S(R(300, 800, 220, 160), { fill: '#8a5a2b', shade: '#5a3a18', sd: [-14, -10], lw: 10, sharp: true }); S(R(380, 760, 60, 44), { fill: '#3a2414', lw: 6, sharp: true }) } })
        } })
      } else {
        const c = { x: 540 + (lt - tt) * 40, y: 960, z: 1.0 + (lt - tt) * 0.05 }
        paris(c, lt, { towerX: 540, towerS: 1.05, towerY: 1650, towerBlur: 3, midBlur: 6, near: 'close', chars: () => {
          const rub = Math.sin(lt * 18) * 20
          drawLustig(540, 760, 1.25, { m: mood('grin', { brow: [20, 26] }), t: lt, turn: 0.3, look: [0.2, 0], arms: [[-60 + rub, 560], [60 - rub, 560]] })
        } })
      }
    },
  },
  police: {
    cfg: (lt) => ({ grade: ['#d8e6ff', '#e6eeff'], vig: 0.65, label: ['AMERICA', wordTime('police', 'America')] }),
    draw: (lt, d) => {
      const c = { x: 540 + lt * 30, y: 960, z: 1.05 }
      harbour(c, lt, { lustigOnShip: true, shipX: 700, chars: () => {
        for (let i = 0; i < 3; i++) drawCop(140 + i * 250, 1600 + (i % 2) * 40, 0.42, { arm: [280, -40 + Math.sin(lt * 14 + i) * 50] })
      } })
    },
  },
  alcatraz: {
    cfg: (lt) => { const tf = wordTime('alcatraz', 'for'), tc = wordTime('alcatraz', 'counterfeiting'); return { punch: lt >= tf ? punch(lt, tf) : 0, grade: ['#dfe8ff', '#cfd8ee'], vig: 0.75, label: lt < tf ? ['ALCATRAZ', wordTime('alcatraz', 'Alcatraz')] : null, shake: lt > tc && lt < tc + 0.3 ? (1 - (lt - tc) / 0.3) * 14 : 0 } },
    draw: (lt, d) => {
      const tf = wordTime('alcatraz', 'for'), tc = wordTime('alcatraz', 'counterfeiting')
      if (lt < tf) alcatraz({ x: 540 - lt * 30, y: 960, z: 1.0 + lt * 0.05 }, lt)
      else cell({ x: 540 + (lt - tf) * 30, y: 960, z: 1.0 + (lt - tf) * 0.03 }, lt, { slam: -1200 * (1 - smoothstep(tf, tc, lt)), chars: () => drawLustig(600, 780, 1.15, { m: mood('glum'), t: lt, turn: -0.25, look: [-0.3, 0.5], headTilt: -0.05 }) })
    },
  },
  cert: {
    cfg: (lt) => { const ta = wordTime('cert', 'And'); return { grade: ['#fff0d0', '#f0d8b0'], vig: 0.7, shake: lt > ta && lt < ta + 0.25 ? (1 - (lt - ta) / 0.25) * 12 : 0, punch: punch(lt, ta) * 0.6 } },
    draw: (lt, d) => {
      const ta = wordTime('cert', 'And'), p = smoothstep(0, wordTime('cert', 'apprentice'), lt)
      certificate({ x: lerp(540, 440, ease(p)) + drift(lt, d, 12), y: lerp(860, 1010, p), z: lerp(1.0, 1.18, ease(p)) }, lt, { circle: smoothstep(ta, ta + 0.4, lt) })
    },
  },
  end: {
    cfg: (lt, d) => ({ grade: ['#ffe6c8', '#ffcf9e'], vig: 0.6 + 0.3 * smoothstep(d - 0.8, d, lt), fade: smoothstep(d - 0.5, d, lt) * 0.7 }),
    draw: (lt, d) => {
      const p = lt / d, c = { x: 540 + drift(lt, d, 30), y: lerp(1150, 960, ease(p)), z: lerp(1.3, 1.0, ease(p)) }
      paris(c, lt, { towerX: 540, towerS: 0.85, chars: () => {
        ctx.save(); ctx.translate(560, 1760); ctx.rotate(1.2); carnation(0, 0, 2.2); ctx.restore()
      } })
    },
  },
}

function hotelScene(c, t, o = {}) {
  layer(() => { ctx.save(); cam(c, 0.6); hotelWall(t); ctx.restore() }, { blur: 2.5, bright: 0.82 })
  charLayer(c, () => {
    const sh = o.shocked, tl = talkAt(T, 1)
    drawDealer(0, 60, 960, 0.42, { m: sh ? mood('shock') : mood('neutral', { brow: [6, 10] }), t, turn: sh ? 0.2 : 0.5, look: sh ? [0.3, 0] : [0.9, 0] })
    drawDealer(1, 330, 950, 0.42, { m: sh ? mood('shock') : mood('neutral', { lid: 0.4 }), t, turn: sh ? 0.25 : 0.55, look: sh ? [0.3, 0] : [0.9, 0] })
    drawPoisson(600, 960, 0.42, { m: sh ? mood('shock') : mood('eager', { sweat: 0 }), t, turn: sh ? 0.15 : 0.5, look: sh ? [0.2, 0] : [0.9, 0] })
    drawDealer(2, 870, 950, 0.42, { m: sh ? mood('shock') : mood('neutral'), t, turn: sh ? 0.3 : 0.6, look: sh ? [0.4, 0] : [0.9, 0] })
    drawLustig(1060, 860, 0.44, { m: mood('charm'), t, dir: -1, turn: 0.4, talk: tl, look: [0.6, 0], arms: [null, [380, 380]] })
    hotelTable(-300, 1440, 1150)
    tableProps(-300, 1440, 1150, t)
  }, { light: hotelLight })
  inLayer(c, 1.5, () => hotelNear(t), { blur: 7 })
  dust(14, 2, t)
}

window.render = function (t) {
  T = t; FRAME = Math.round(t * 30); STEP = Math.floor(t * 6); SID = 0; LAYER_I = 0
  let k = TL.shots.findIndex((s) => t >= s.start && t < s.end); if (k < 0) k = TL.shots.length - 1
  const sh = TL.shots[k], lt = t - sh.start, d = sh.end - sh.start, def = SHOT[sh.id]
  ctx = mainCtx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
  const cfg = def.cfg ? def.cfg(lt, d) : {}
  const pz = 1 + (cfg.punch || 0) + (cfg.shake ? 0.04 : 0)
  const sx = cfg.shake ? (h2(FRAME, 31) - 0.5) * 2 * cfg.shake : 0, sy = cfg.shake ? (h2(FRAME, 37) - 0.5) * 2 * cfg.shake : 0
  ctx.save(); ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(pz, pz); ctx.translate(-W / 2, -H / 2)
  def.draw(lt, d)
  ctx.restore()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  finish(cfg)
  if (cfg.flash) { ctx.fillStyle = `rgba(255,255,255,${cfg.flash})`; ctx.fillRect(0, 0, W, H) }
  if (cfg.fade) { ctx.fillStyle = `rgba(0,0,0,${cfg.fade})`; ctx.fillRect(0, 0, W, H) }
  if (cfg.label) { const [txt, at] = cfg.label; placeLabel(txt, smoothstep(at, at + 0.15, lt)) }
  drawCaptions(t)
}
