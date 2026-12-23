// This Onion Makes Everyone Cry: window.render(t) draws the whole picture for time t. No timers, no Math.random.
import { cinematic } from './cinematic.js'
import { THREE, W, H, V, clamp, lerp, ss, ease, backOut, lerpV, hash, renderer, scene, camera, softTex, EDGE, heroMats, heroLook, add, leafGeo, M, canvas, tex } from './lib.js'
import { CHARS, LIVE, set, garden, fairy, weed, sprout, clods, skies, dome, farM, water, drop, flushDrops, groundY } from './world.js'
const TL = window.TL, EV = TL.ev, { ollie, cora, tank, pops } = CHARS
const HAZE = { gold: new THREE.Color(0x7a5a3c), dusk: new THREE.Color(0x141c36), fresh: new THREE.Color(0x5f8f92) }
scene.fog = new THREE.Fog(0x7a5a3c, 5, 40); scene.background = null

// ------------------------------------------------ light
const hemi = new THREE.HemisphereLight(0xffe0bd, 0x3a2a1c, .5), key = new THREE.DirectionalLight(0xffcf98, 3.4), rim = new THREE.DirectionalLight(0x7fa6ff, 4), fill = new THREE.DirectionalLight(0xffeedd, .3), spot = new THREE.SpotLight(0xffe2b8, 0, 20, .42, .8, 1.5)
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0003; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 60 })
scene.add(hemi, key, key.target, rim, rim.target, fill, fill.target, spot, spot.target)
const MOOD = {
  gold: { key: 0xffc37e, ki: 4.2, hemi: .42, env: .3, rim: 0x8fb4ff, ri: 2.8, eR: 0xa8c8ff, eK: 3.6, eW: 1.9, fill: .26, bulbs: .8, far: 26, fc: 1 },
  dusk: { key: 0x7f9cff, ki: .95, hemi: .2, env: .16, rim: 0x5f86ff, ri: 4.5, eR: 0x7aa0ff, eK: 3.4, eW: .9, fill: .1, bulbs: 1, far: 20, fc: .16, spot: 75 },
  fresh: { key: 0xfff0cc, ki: 4.2, hemi: .6, env: .38, rim: 0xbfe0ff, ri: 2.8, eR: 0xcfeaff, eK: 1.8, eW: 1.6, fill: .32, bulbs: .5, far: 40, fc: 1.25 },
}
function lights(focus, side, mood) {
  const Q = MOOD[mood], F = focus.clone().sub(camera.position), dist = F.length(); F.y = 0; F.normalize(); const R = V().crossVectors(F, V(0, 1, 0)).normalize(), U = V(0, 1, 0)
  key.position.copy(focus).addScaledVector(R, side * 9).addScaledVector(U, 8).addScaledVector(F, -4.5); key.target.position.copy(focus); rim.position.copy(focus).addScaledVector(F, 9).addScaledVector(R, -side * 7).addScaledVector(U, 5); rim.target.position.copy(focus); fill.position.copy(focus).addScaledVector(F, -8).addScaledVector(R, -side * 4); fill.target.position.copy(focus)
  key.color.set(Q.key); key.intensity = Q.ki; hemi.intensity = Q.hemi; scene.environmentIntensity = Q.env; rim.color.set(Q.rim); rim.intensity = Q.ri; fill.intensity = Q.fill
  spot.intensity = Q.spot || 0; spot.position.copy(focus).addScaledVector(R, side * 3.2).addScaledVector(U, 4).addScaledVector(F, -3.2); spot.target.position.copy(focus)
  const tv = (v) => v.normalize().transformDirection(camera.matrixWorldInverse)
  EDGE.uRimV.value.copy(tv(R.clone().multiplyScalar(-side).addScaledVector(U, .75).addScaledVector(F, .35))); EDGE.uRimV2.value.copy(tv(R.clone().multiplyScalar(side).addScaledVector(U, .3).addScaledVector(F, .35))); EDGE.uRimC.value.set(Q.eR).multiplyScalar(Q.eK); EDGE.uRimC2.value.set(0xffb066).multiplyScalar(Q.eW)
  heroMats.forEach((m) => { m.envMapIntensity = m.userData.env * (mood === 'dusk' ? .45 : 1) })
  scene.fog.color.copy(HAZE[mood]); scene.fog.near = dist + 3; scene.fog.far = dist + Q.far; dome.material.map = skies[mood]; farM.forEach((m) => m.color.copy(m.userData.c).multiplyScalar(Q.fc))
  fairy.forEach((f, i) => f.material.color.setRGB(6, 3.2, 1).multiplyScalar(Q.bulbs * (.85 + .15 * Math.sin(st.t * 2 + i * 1.7))))
}

// ------------------------------------------------ acting helpers
const SHOTS = TL.shots
const talk = (who, t) => { for (const l of TL.lines) if (l.who === who && t >= l.start && t < l.start + l.dur + .05) { const f = (t - l.start) * 30, i = Math.floor(f), a = l.env[clamp(i, 0, l.env.length - 1)] || 0, b = l.env[clamp(i + 1, 0, l.env.length - 1)] || 0; return clamp(lerp(a, b, f - i) * 1.05) } return 0 }
const faceOf = (C) => C.eyes[0].g.getWorldPosition(V()).add(C.eyes[1].g.getWorldPosition(V())).multiplyScalar(.5)
function cam(from, to, a, b, k, shake = 0, t = 0, fov = 35) {
  const e = ease(k) * .75 + k * .25, L = lerpV(a, b, e); camera.position.copy(lerpV(from, to, e)); const d = camera.position.distanceTo(L)
  camera.position.add(V(Math.sin(t * 1.3) * .006 * d + Math.sin(t * 61) * shake, Math.sin(t * 1.7 + 1) * .005 * d + Math.sin(t * 53 + 2) * shake, 0)); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(L); camera.updateMatrixWorld(true)
}
// a full ugly cry, blended in by a
const cry = (P, a, t, n = 0) => { if (a <= 0) return P; const w = Math.sin(t * 27 + n), b = Math.sin(t * 9 + n); P.lidT = lerp(P.lidT ?? .9, .5 + .05 * w, a); P.lidB = lerp(.9, .42, a); P.brow = [lerp(P.brow?.[0] ?? 0, -.55 + .05 * w, a), lerp(P.brow?.[1] ?? 0, .5, a)]; P.mouth = Math.max(P.mouth || 0, a * (.62 + .2 * b)); P.wide = lerp(1, 1.18, a); P.skew = a * .1 * b; P.smile = -.4; P.tiltX = (P.tiltX || 0) - .1 * a; P.tiltZ = (P.tiltZ || 0) + a * .045 * w; P.squash = (P.squash || 1) * (1 + a * .035 * b); return P }
const run = (u, sp, amp = .22) => [0, Math.PI].map((o, i) => { const a = u * sp + o; return [(i ? -1 : 1) * .17, Math.max(0, Math.cos(a)) * .16, Math.sin(a) * amp, Math.max(0, Math.cos(a)) * -.5] })
// arms round a friend: one hand in front, one behind
const around = (c, r, y, dir, fr = .55) => [V(c.x + dir * r * .35, y, c.z + r + .07), V(c.x + dir * r * .5, y + .12, c.z - r * .9)]
const hop = (u, a, d, h) => { const k = clamp((u - a) / d); return h * 4 * k * (1 - k) }
const flex = (u) => { const p = .5 + .5 * Math.sin(u * 9); return [[.86, .95 + p * .1, .16], [-.86, .95 + (1 - p) * .1, .16]] }

const st = { t: 0 }
function stage(t) {
  let i = SHOTS.findIndex((s) => t < s.end); if (i < 0) i = SHOTS.length - 1
  const S = SHOTS[i], u = t - S.start, d = S.end - S.start, k = u / d, id = S.id, P = { ollie: { pos: [0, 0, 0] }, cora: { pos: [0, 0, 0], visible: false }, tank: { pos: [0, 0, 0], visible: false }, pops: { pos: [0, 0, 0], visible: false } }
  Object.assign(st, { t, id, u, k, d, S, side: -1, mood: id < 9 ? 'gold' : id < 12 ? 'dusk' : 'fresh', ap: 1, hero: ollie, focus: null, tears: [], fg: null, sign: true })
  LIVE.uWave.value = id < 12 ? -9 : id > 12 ? 60 : lerp(-.5, 17, ss(.04, .9, k) ** 1.25); weed.visible = id === 2; sprout.visible = id === 11 || id === 12
  const show = (n, o) => Object.assign(P[n], { visible: true }, o), O = P.ollie; O.mouth = talk('OLLIE', t); O.brow = [-.3, .25]; O.smile = -.2
  let shoot = () => {}
  const cu = (C, from, to, aim = V(0, -.26, 0), shake = 0) => () => { const f = faceOf(C).add(aim); cam(f.clone().add(from), f.clone().add(to), f, f, k, shake, t) }
  const tears = (C, t0, amt = 1, sp = 1, extra = false) => st.tears.push({ C, t0, amt, sp, extra })

  if (id === 1) {   // he did it. again.
    Object.assign(O, { pos: [-.06, 0, .3], rotY: .22 + Math.sin(u * 2) * .05, tiltZ: Math.sin(u * 3.2) * .05, lidT: .82, brow: [-.5, .55], smile: -.3, hands: [[.4 + ss(.7, .95, u) * .24, .42 + ss(.7, .95, u) * .16, .45], [-.4 - ss(.7, .95, u) * .24, .42 + ss(.7, .95, u) * .16, .45]], squash: 1 - .05 * ss(.7, .9, u) })
    O.look = u < .55 ? V(-1.4, 1.2, -1) : null
    show('cora', cry({ pos: [-1.02, 0, -1.7], rotY: .45, hands: [[.3, 1.55, .3], [-.42, 1.4, .3]] }, 1, t, 1)); show('pops', cry({ pos: [1.02, 0, -1.9], rotY: -.4, hands: [[.75, 1.5, .1], [-.72, 1.55, .1]] }, 1, t, 3))
    tears(cora, -9, .95, .8); tears(pops, -9, 1.05, .8); st.sign = false; shoot = cu(ollie, V(.5, .1, 4.2), V(.36, .06, 3.5), V(.02, -.2, 0))
  } else if (id === 2) {
    const op = ss(1.35, 1.65, u) * (1 - ss(2.2, 2.55, u)), x = u < 1.62 ? lerp(-2.7, -.84, ease(u / 1.62)) : lerp(-.84, -3.4, ss(2.0, 2.75, u) ** 1.4), run_ = x * 2.4
    weed.position.set(x, .42 + Math.abs(Math.sin(x * 5)) * .13 * (u < 1.6 || u > 2.05 ? 1 : 0), .5); weed.rotation.set(0, .3, -run_)
    Object.assign(O, { pos: [.12, 0, 0], rotY: lerp(.25, -.65, ss(.5, 1.1, u)), look: u < .5 ? null : weed.position.clone(), tiltZ: Math.sin(u * 2.4) * .05, lift: -.03 + hop(u, 1.3, .3, .16), brow: [-.4, .3 + op * .5], smile: lerp(-.25, .6, op), lidT: .85 + op * .15, squash: 1 + op * .06 - .08 * ss(2.25, 2.6, u) })
    O.air = hop(u, 1.3, .3, .16); O.hands = op > 0 ? [[lerp(.62, .72, op), lerp(.42, .98, op), lerp(.14, .5, op)], [lerp(-.62, -.72, op), lerp(.42, .98, op), lerp(.14, .5, op)]] : null
    shoot = () => cam(V(.6, .85, 8.0), V(.35, .8, 6.9), V(.08, 1.2, 0), V(.0, .98, 0), k, 0, t); st.ap = 1.5; st.fg = 'leaf'
  } else if (id === 3 || id === 4) {
    const h = id === 4 ? 1 : ss(EV.hug3 - .25, EV.hug3, t), w = id === 4 ? 1 : ss(0, EV.hug3 - .1, t - 0) * 0 + ease(u / .8), cr = id === 4 ? ss(EV.cry4, EV.cry4 + .15, t) : 0, puff = id === 3 ? Math.sin(clamp((t - EV.hug3) / .3) * Math.PI) : 0
    Object.assign(O, { pos: [lerp(-1.9, -.44, w), 0, .06], rotY: lerp(1.3, .75, w), feet: w < 1 ? run(u, 17) : null, lift: w < 1 ? Math.abs(Math.sin(u * 17)) * .05 : 0, tiltZ: w < 1 ? Math.sin(u * 17) * .08 : -.1, brow: [-.2, .5], smile: .7, lidT: lerp(.9, .8, h), lidB: lerp(.9, .28, h), lag: (1 - w) * .3, drop: .1 })
    const c = V(.36, 0, 0); if (h > 0) { const g = around(c, .33, .78, 1); O.handsW = [V(-.02, .55, .5).lerp(g[1], h), V(-.35, .47, .62).lerp(g[0].setY(.5), h)] } else O.hands = [[.5, .5, .5], [-.5, .45, .5]]
    show('cora', { pos: [.36, 0, 0], rotY: -.28, tiltZ: .04 + .06 * h + Math.sin(u * 5) * .025, look: id === 3 ? (u < .75 ? faceOf(ollie) : faceOf(ollie)) : null, squash: 1 + puff * .13, lidT: lerp(.95, .8, h), lidB: id === 3 ? lerp(.9, .28, h) : .9, smile: .7, brow: [-.1, .5 + puff * .5], mouth: talk('CORA', t), lift: hop(u, .72, .3, .1) * (id === 3), lag: puff * .2, hands: [[lerp(.45, .1, h), lerp(.7, .72, h), .42], [lerp(-.45, -.5, h), lerp(.7, .85, h), lerp(.3, -.4, h)]] })
    P.cora.air = P.cora.lift
    if (id === 4) { const q = ss(TL.lines.find((l) => l.text.startsWith('Wait')).start - .05, EV.cry4, t); Object.assign(P.cora, { brow: [lerp(-.1, -.35, q), .5 + .3 * q], smile: lerp(.7, -.25, q), tiltZ: .1 + q * .06, look: q > .3 && cr < .5 ? V(.3, 1.2, 3) : null }); cry(P.cora, cr * .92, t); P.cora.mouth = Math.max(talk('CORA', t), cr * (t > TL.lines.find((l) => l.text.startsWith('Wait')).start + 1.1 ? .8 : .25)); if (cr > .5) P.cora.hands = [[.4, 1.0, .5], [-.5, .85, -.4]]; tears(cora, EV.cry4, 1.05); st.hero = cora; O.look = faceOf(cora); O.smile = lerp(.7, -.2, cr); O.lidT = lerp(.8, 1, cr); O.lidB = lerp(.28, .9, cr); shoot = cu(cora, V(.45, .02, 4.0), V(.3, 0, 3.35), V(.17, -.3, 0), cr * .006) }
    else { shoot = () => cam(V(.5, .95, 7.0), V(.2, 1.05, 6.0), V(-.15, 1.0, 0), V(-.05, .98, 0), k, 0, t); st.ap = 1.3; st.hero = cora }
  } else if (id === 5) {
    O.visible = false; const land = Math.sin(clamp((u - .06) / .25) * Math.PI)
    show('tank', { pos: [0, 0, 0], rotY: -.3 + Math.sin(u * 2.2) * .12, hands: flex(u), elbow: 1.6, brow: [[.4, -.05], [.4, .35 * ss(1, 1.3, u)]], smile: .6, skew: -.1, lidT: .68, squash: 1 - .16 * land + .03 * Math.sin(u * 9), mouth: talk('TANK', t), tiltX: -.08, tiltZ: Math.sin(u * 4.5) * .06, lift: hop(u, -.15, .22, .25), look: null }); P.tank.air = P.tank.lift
    st.hero = tank; st.side = 1; shoot = cu(tank, V(-.45, -.22, 5.0), V(-.3, -.15, 4.45), V(0, -.13, 0))
  } else if (id === 6) {
    const h = ss(EV.hug6 - .2, EV.hug6, t), w = ease(u / .3), cr = ss(EV.cry6, EV.cry6 + .12, t), puff = Math.sin(clamp((t - EV.hug6) / .28) * Math.PI), q = ss(EV.hug6 + .1, EV.cry6 - .02, t) * (1 - cr)
    Object.assign(O, { pos: [lerp(-1.7, -.52, w), 0, .1], rotY: .8, feet: w < 1 ? run(u, 20) : null, brow: [-.2, .5 + cr * .4], smile: lerp(.7, -.3, cr), lidT: lerp(lerp(.9, .8, h), 1, cr), lidB: lerp(lerp(.9, .28, h), .9, cr), drop: .1, tiltZ: -.08, look: cr > .3 ? faceOf(tank) : null }); const g = around(V(.5, 0, 0), .66, .66, 1); O.handsW = [V(O.pos[0] + .55, .72, .3).lerp(g[1], h), V(O.pos[0] + .3, .45, .75).lerp(V(.2, .25, .7), h)]
    show('tank', { pos: [.5, 0, 0], rotY: -.28, squash: 1 + puff * .16, tiltZ: .05 + q * Math.sin(t * 40) * .03, lidT: lerp(.75, 1, q), brow: [lerp(.35, -.3, q), q * .6], smile: lerp(.4, -.5, q), wide: 1 - q * .3, look: null, hands: [[.7, .5, .3], [-.62, .6, -.5]] }); cry(P.tank, cr, t, 2); P.tank.mouth = Math.max(cr * .65, talk('TANK', t)); if (cr > .4) P.tank.hands = [[.82, 1.0 + .08 * Math.sin(t * 19), .2], [-.62, .6, -.5]]
    tears(tank, EV.cry6, 1.25, 1.1); st.hero = tank; st.side = 1; st.ap = 1.2; shoot = () => cam(V(.3, .85, 7.2), V(.32, .85, 6.0), V(.0, .72, 0), V(.12, .74, 0), k, cr * .012, t)
  } else if (id === 7 || id === 8) {
    const h = id === 8 ? 1 : ss(EV.hug7 - .22, EV.hug7, t), w = id === 8 ? 1 : ease(u / .65), puff = id === 7 ? Math.sin(clamp((t - EV.hug7) / .3) * Math.PI) : 0, cr = id === 8 ? ss(EV.cry8, EV.cry8 + .12, t) : 0, dread = id === 7 ? ss(1.15, 1.4, u) : 1
    Object.assign(O, { pos: [lerp(-1.95, -.6, w), 0, .12], rotY: .8, feet: w < 1 ? run(u, 18) : null, lift: w < 1 ? Math.abs(Math.sin(u * 18)) * .05 : 0, tiltZ: w < 1 ? Math.sin(u * 18) * .08 : -.1, brow: [-.2, .5], smile: .7, lidT: lerp(.9, .8, h), lidB: lerp(.9, .28, h), drop: .1 }); const g = around(V(.52, 0, 0), .6, .8, 1); O.handsW = [V(O.pos[0] + .55, .72, .3).lerp(g[1], h), V(O.pos[0] + .3, .45, .75).lerp(V(.22, .33, .66), h)]
    show('pops', { pos: [.52, 0, 0], rotY: -.26, squash: 1 + puff * .1, lidT: lerp(.62, 1, dread), brow: [-.15 - dread * .25, .1 + dread * .7], smile: lerp(.5, -.3, dread), tiltZ: .04, look: id === 7 && u < 1.1 ? faceOf(ollie) : null, hands: [[.72, .68, .25], [-.65, .7, -.5]], mouth: Math.max(talk('POPS', t), id === 8 ? 0 : 0) })
    if (id === 8) { P.pops.extra = pops.extra.map((_, j) => backOut((t - EV.eyes8 - j * .17) / .16)); P.pops.look = t < EV.cry8 - .5 ? V(.5 + Math.sin(u * 9) * 2, 1 + Math.cos(u * 7), 3.4) : null; P.pops.tiltZ += Math.sin(u * 30) * .012 * (1 - cr); cry(P.pops, cr, t, 4); P.pops.extra = P.pops.extra.map((q, j) => lerp(q, .5, cr)); P.pops.hat = cr * .25; if (cr > .3) P.pops.hands = [[.85, 1.45 + .06 * Math.sin(t * 21), .15], [-.75, 1.1, -.5]]; tears(pops, EV.cry8, 1.25, 1.15, true); st.hero = pops; O.look = faceOf(pops); O.lidT = 1; O.lidB = .9; O.brow = [-.3, .9]; O.smile = -.2; shoot = () => { cam(V(.72, 1.15, 5.0), V(.66, 1.1, 4.5), V(.5, .84, 0), V(.5, .84, 0), k, cr * .022, t) } }
    else { st.hero = pops; st.ap = 1.25; shoot = () => cam(V(.3, .95, 7.6), V(.3, 1.0, 6.7), V(-.02, .92, 0), V(.04, .92, 0), k, 0, t) }
  } else if (id === 9 || id === 10) {
    const h = id === 10 ? 1 : ss(EV.self9 - .1, EV.self9 + .3, t), cr = id === 10 ? ss(EV.cry10, EV.cry10 + .15, t) : 0, q = id === 10 ? ss(.08, .4, u) : 0
    Object.assign(O, { pos: [-.05, 0, 0], sit: 1, rotY: .32, tiltX: lerp(.1, -.02, h), tiltZ: Math.sin(t * 2.1) * (.04 + h * .06), lidT: lerp(.52, lerp(.5, 1, q), h), brow: [-.45, lerp(.1, .4, h)], smile: id === 10 ? lerp(.4, -.35, q) : lerp(-.4, .35, h), look: h < .5 ? V(.6, .1, 2.6) : null, elbow: lerp(1, 1.5, h), elbowF: .16 * h })
    O.hands = [[lerp(.5, -.26, h), lerp(.12, .15, h), lerp(.4, .66, h)], [lerp(-.5, .26, h), lerp(.12, .24, h), lerp(.4, .7, h)]]
    if (id === 9) { shoot = () => cam(V(1.0, .75, 5.8), V(.75, .7, 4.6), V(.0, .85, 0), V(.0, .68, 0), k, 0, t); st.ap = 1.3; st.fg = 'leaf' }
    else { O.squash = 1 + .05 * q; O.lidT = lerp(.5, 1, q); cry(O, cr * .9, t, 5); O.mouth = Math.max(talk('OLLIE', t), t > TL.lines.find((l) => l.text === 'Oh, come on!').start + 1.2 ? .7 : 0); if (talk('OLLIE', t) > .02) O.lidT = .72; tears(ollie, EV.cry10, 1.05); shoot = cu(ollie, V(.4, .1, 4.0), V(.3, .05, 3.45), V(0, -.2, 0), cr * .005) }
  } else if (id === 11) {
    const D = V(.42, 0, 1.25), a = ss(.0, .3, t - EV.drop11 - .15), g = clamp((t - EV.drop11 - .12) / .42)
    Object.assign(O, { pos: [-.22, 0, -.35], sit: 1, rotY: .35, look: V(D.x, .15, D.z), lidT: lerp(.6, 1, a), brow: [-.4, .1 + a * .9], mouth: a * .35, smile: lerp(-.45, .4, a), tiltX: .22 - a * .1, hands: [[.6, .1, .35], [-.6, .1, .35]], squash: 1 + .07 * Math.sin(a * 3.14) })
    sprout.position.copy(D); st.sg = g; st.D = D; st.hero = ollie; st.focus = D.clone().add(V(0, .15, 0)); shoot = () => cam(D.clone().add(V(.35, .75, 2.9)), D.clone().add(V(.15, .42, 2.45)), D.clone().add(V(-.1, .14, 0)), D.clone().add(V(-.08, .13, 0)), k, 0, t); st.ap = .55
  } else if (id === 12) {
    const j = Math.abs(Math.sin(Math.max(0, u - .55) * 6.2)) * .34 * ss(.5, .7, u), up = ss(.35, .65, u); sprout.position.set(.42, 0, 1.25); st.sg = 1
    Object.assign(O, { pos: [0, 0, 0], rotY: Math.sin(u * 2.6) * .6, lift: j, air: j, squash: 1 + (j - .12) * .4, brow: [-.25, .9], mouth: .35 + up * .4, smile: .8, lidT: 1, lag: j * .6, look: V(Math.sin(u * 3) * 4, 2, 3), hands: [[lerp(.6, .75, up), lerp(.4, 1.35, up) + j, .1], [lerp(-.6, -.75, up), lerp(.4, 1.35, up) + j, .1]] })
    st.ap = 1.6; shoot = () => cam(V(.2, .7, 5.0), V(-.3, 2.3, 8.6), V(0, .85, 0), V(0, .98, 0), k, 0, t)
  } else if (id === 13) {
    O.visible = false; const rn = (o) => run(u + o, 19, .3), z = (a, b, o = 0) => lerp(a, b, ease(clamp((u + o) / 1.35))), b = (o) => Math.abs(Math.sin((u + o) * 19)) * .07, c2 = ss(.62, .86, u)
    const reach = (o, y, x = .5) => [[x, y + Math.sin(u * 15 + o) * .08, .72], [-x, y + Math.cos(u * 15 + o) * .08, .72]]
    show('tank', { pos: [lerp(-.12, .5, c2), 0, z(-1.9, .75)], rotY: lerp(.05, -.25, c2), feet: rn(0), lift: b(0), tiltX: .12, tiltZ: Math.sin(u * 19) * .07 - c2 * .12, hands: c2 > .4 ? [[.7, .75, .5], [-.62, .4, .1]] : reach(0, .8, .68), brow: [-.2, .8], smile: .8, mouth: Math.max(talk('TANK', t), .12), lidT: 1, look: c2 > .5 ? faceOf(cora) : null })
    show('cora', { pos: [lerp(-1.1, -.36, c2), 0, lerp(-2.6, 1.0, ease(clamp(u / 1.1)))], rotY: .15, feet: rn(.1), lift: b(.1) + hop(u, .55, .4, .22), tiltX: .1, tiltZ: Math.sin(u * 19 + 1) * .06, hands: reach(1, 1.05, .46), brow: [-.15, .8], smile: .8, mouth: Math.max(talk('CORA', t), .1), lidT: 1, lag: .3, look: null })
    show('pops', { pos: [.3, 0, z(-3.4, -.75)], rotY: 0, feet: rn(.2), lift: b(.2), tiltX: .08, tiltZ: Math.sin(u * 17 + 2) * .06, hands: reach(2, 1.2, .7), brow: [-.2, .8], smile: .9, mouth: .5, extra: Array(7).fill(1), lidT: 1 })
    st.sign = false; st.hero = c2 > .5 ? cora : tank; st.side = 1; st.ap = 1.1; shoot = () => cam(V(.1, .8, 5.2), V(-.05, 1.05, 4.75), V(.0, .72, 0), V(.04, .98, 0), k, .006, t)
  } else {
    const h = ss(.05, .3, u), pf = Math.sin(clamp((u - .12) / .3) * Math.PI), sw = Math.sin(u * 3.4) * .05, f = ss(1.0, 1.4, u)
    Object.assign(O, { pos: [0, 0, .55], rotY: .1, tiltZ: sw, squash: 1 + pf * .16, brow: [-.3, .8], smile: .95, lidT: lerp(1, .8, f), lidB: lerp(.9, .28, f), mouth: Math.max(talk('OLLIE', t), .0), hands: [[.6, .92, .32], [-.6, .92, .32]] })
    const H2 = { smile: .95, brow: [-.3, .7], lidT: .8, lidB: .3, mouth: .3 }
    show('cora', { ...H2, pos: [lerp(-1.3, -.8, h), 0, .2], rotY: .55, tiltZ: -.13 + sw, handsW: [V(-.42, .42, 1.1), V(-.6, .34, 1.0)] }); show('tank', { ...H2, pos: [lerp(1.5, .93, h), 0, .4], rotY: -.5, tiltZ: .12 + sw, handsW: [V(.5, .38, 1.12), V(.42, .5, 1.12)] }); show('pops', { ...H2, pos: [.1, 0, -.72], rotY: -.05, tiltZ: sw * .7, tiltX: .08, extra: Array(7).fill(.55), handsW: [V(1.1, 1.05, .3), V(-1.05, 1.2, .3)] })
    tears(cora, S.start + .35, .8, .85); tears(tank, S.start + .3, .8, .85); tears(pops, S.start + .42, .8, .9); st.sign = false; st.ap = 1.1; shoot = () => cam(V(.35, 1.0, 8.0), V(.2, .95, 7.0), V(.05, .95, 0), V(.05, .92, .2), k, 0, t)
  }
  if (![2, 5, 9].includes(id)) for (const q of Object.values(P)) q.nb = true
  const pose = () => { for (const [n, C] of Object.entries(CHARS)) C.pose(P[n], t); scene.updateMatrixWorld(true) }
  pose(); shoot(); pose(); st.focus ||= faceOf(st.hero)
}

// ------------------------------------------------ air: dust, light shafts, falling leaves, petals, butterflies, near-lens leaves
const spr = (map, c, o, blend) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color: c, transparent: true, opacity: o, depthWrite: false, fog: false, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending }))
const dust = Array.from({ length: 80 }, () => { const s = spr(softTex, 0xffd9a0, .6, true); scene.add(s); return s })
const shaftT = tex(canvas(64, 256, (g, w, h) => { for (let x = 0; x < w; x++) { const a = Math.sin(x / w * Math.PI) ** 2, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, 1, h) } }))
const shafts = Array.from({ length: 5 }, (_, i) => { const m = add(scene, new THREE.PlaneGeometry(1.6 + i * .3, 13), new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), [-5 + i * 2.3, 4.2, -4.6 - (i % 2) * 1.6], [0, 0, -.55], null, false); m.receiveShadow = false; return m })
const flyLeaf = Array.from({ length: 16 }, (_, i) => add(scene, leafGeo(.17, .1, .5), new THREE.MeshStandardMaterial({ color: [0xb06a28, 0xc98a3a, 0x8a5a2a][i % 3], side: THREE.DoubleSide, roughness: .8 }), [0, 0, 0], [0, 0, 0], null, false))
const petals = Array.from({ length: 60 }, (_, i) => add(scene, leafGeo(.09, .07, .4), new THREE.MeshStandardMaterial({ color: [0xffffff, 0xff7fae, 0xffd84a, 0xc79aff][i % 4], side: THREE.DoubleSide, roughness: .6, emissive: 0x221111 }), [0, 0, 0], [0, 0, 0], null, false))
const flies = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: [0xff8a1a, 0x4aa8ff, 0xffe680][i % 3], side: THREE.DoubleSide, roughness: .5, emissive: 0x201408 }), dk = new THREE.MeshStandardMaterial({ color: 0x2a1a12 }); add(g, new THREE.CapsuleGeometry(.011, .11, 4, 8), dk, [0, 0, 0], [Math.PI / 2, 0, 0], null, false); g.w = [-1, 1].map((s) => { const p = new THREE.Group(); g.add(p); for (const [r, z, l, w] of [[.085, -.045, 1.25, .95], [.06, .055, 1.15, .9]]) { const c = new THREE.CircleGeometry(r, 24); c.scale(l, w, 1); c.translate(r * l, 0, 0); c.rotateX(-Math.PI / 2); add(p, c, m, [0, 0, z], [0, s * (z < 0 ? .35 : -.35), 0], [s, 1, 1], false); const e = c.clone(); e.scale(1.05, 1, 1.06); add(p, e, dk, [0, -.003, z], [0, s * (z < 0 ? .35 : -.35), 0], [s, 1, 1], false) } p.s = s; return p }); g.scale.setScalar(.85); scene.add(g); return g })
const fg = new THREE.Group(); camera.add(fg); scene.add(camera); const fgM = new THREE.MeshStandardMaterial({ map: M.leaf.map, color: 0xb07a48, side: THREE.DoubleSide, roughness: .7 }); const fgL = Array.from({ length: 5 }, () => add(fg, leafGeo(.9, .34, .4), fgM, [0, 0, 0], [0, 0, 0], .62, false))
function air(t) {
  const { id, u, mood, focus } = st, c = V(focus.x, 0, focus.z), fresh = mood === 'fresh'
  dust.forEach((s, i) => { s.position.set(c.x - 3 + hash(i) * 6 + Math.sin(t * .4 + i) * .4, .1 + hash(i + 100) * 3.6 + Math.sin(t * .35 + i * 2) * .3, c.z - 5 + hash(i + 200) * 7); const z = .02 + hash(i + 300) * .03; s.scale.set(z, z, 1); s.material.opacity = (.3 + .3 * Math.sin(t * 1.5 + i)) * (mood === 'dusk' ? .35 : 1) })
  shafts.forEach((s, i) => { s.visible = mood !== 'dusk' && id !== 11; s.material.color.set(fresh ? 0xfff6d8 : 0xffc070); s.material.opacity = (.1 + .035 * Math.sin(t * .9 + i * 2)) * (fresh ? .7 : 1) })
  flyLeaf.forEach((l, i) => { l.visible = !fresh && id !== 11; const ph = (t * (.16 + hash(i) * .1) + hash(i + 20)) % 1; l.position.set(-3.2 + hash(i + 40) * 5 + ph * 2.2 + Math.sin(ph * 14 + i) * .25, 4 * (1 - ph), -3 + hash(i + 60) * 4); l.rotation.set(t * 2 + i, t * 1.4 + i * 2, t + i) })
  petals.forEach((l, i) => { l.visible = fresh; const ph = (t * (.2 + hash(i) * .13) + hash(i + 20)) % 1; l.position.set(-3 + hash(i + 40) * 6 + Math.sin(ph * 12 + i) * .3, 4.4 * (1 - ph), -3.4 + hash(i + 60) * 5.6); l.rotation.set(t * 2.4 + i, t * 1.7 + i * 2, t + i) })
  flies.forEach((g, i) => { g.visible = fresh; const a = t * (.7 + hash(i) * .4) + i * 1.9; g.position.set(Math.cos(a) * (1.3 + hash(i + 3)), 1.9 + hash(i + 5) * 1.0 + Math.sin(t * 3 + i) * .15, -1.2 + Math.sin(a) * .8); g.rotation.set(1.0, -a, .2); g.w.forEach((p) => { p.rotation.z = p.s * (.25 + .75 * Math.sin(t * 24 + i)) }) })
  fg.visible = st.fg === 'leaf'; fgL.forEach((l, i) => { const L = i < 3; l.position.set((L ? -.5 : .5) - (i % 3) * .05 * (L ? 1 : -1), .86 + (i % 2) * .1, -1.9); l.rotation.set(2.5, i * .5, (L ? .7 : -.7) + (i % 3) * .25 + Math.sin(t * 1.6 + i) * .05) })
  // tears
  const list = []
  for (const e of st.tears) {
    if (t < e.t0) continue; const q = e.C.root.quaternion, src = e.extra ? [...e.C.eyes, ...e.C.extra] : e.C.eyes, wob = 1 + .07 * Math.sin(t * 8)
    src.forEach((y, j) => { const main = j < 2, s = y.s, n = V(0, 0, 1).applyQuaternion(y.g.getWorldQuaternion(new THREE.Quaternion())), p = y.g.getWorldPosition(V()).addScaledVector(n, y.r * .85).add(V(s * y.r * .45, y.r * .1, 0).applyQuaternion(q)); const v = main ? V(s * .62, 1.55 * wob, .5) : V(s * (.35 + hash(j) * .5), 1.0 + hash(j + 5) * .8, .75); list.push({ p, v: v.multiplyScalar(e.sp).applyQuaternion(q), t0: e.t0 + (main ? 0 : .05 * j), amt: e.amt * (main ? 1 : .62) }) })
  }
  water(list, t)
  if (id === 11 || id === 12) {   // the drop, the crown, the sprout
    const D = V(.42, 0, 1.25), a = t - EV.drop11, g = st.sg, s = Math.max(.04, backOut(g)), lf = ss(.35, 1, g)
    if (id === 11 && a < 0) { const y = 2.3 * a * a * 1.6 + -a * .5; if (y < 1.6) drop(D.clone().setY(y + .05), .05, null, 1.35) }
    if (id === 11 && a > 0 && a < .6) for (let i = 0; i < 26; i++) { const an = i / 26 * 6.28 + hash(i), v = .5 + hash(i + 3) * .5, y = (1.1 + hash(i + 7) * .9) * a - 3.2 * a * a; if (y > 0) drop(V(D.x + Math.cos(an) * v * a, y, D.z + Math.sin(an) * v * a), .012 + hash(i) * .012, null, 1.2) }
    sprout.visible = g > 0; sprout.scale.setScalar(s * .92); sprout.rotation.z = Math.sin(t * 6) * .07; sprout.lf.forEach((q) => { q.rotation.z = -q.s * lerp(.15, .95, lf) + Math.sin(t * 5 + q.s) * .06 })
    clods.forEach((c, i) => { const b = a - .14, an = i / 18 * 6.28, v = .25 + hash(i) * .35, y = (.7 + hash(i + 4) * .7) * b - 2.6 * b * b; c.visible = id === 11 && b > 0; const fly = b > 0 && y > 0, end = (.7 + hash(i + 4) * .7) / 2.6, bb = clamp(b, 0, end), r = .05 + v * bb; c.position.set(D.x + Math.cos(an) * r, fly ? y + .01 : .008, D.z + Math.sin(an) * r); c.scale.setScalar(.012 + hash(i + 8) * .016) })
  } else clods.forEach((c) => (c.visible = false))
  if (id >= 12) for (let i = 0; i < 70; i++) { const ph = (t * .55 + hash(i)) % 1; if (id === 12) drop(V(-2.4 + hash(i + 11) * 4.8, 3.6 * (1 - ph), -2 + hash(i + 23) * 4.6), .011, null, 2.4) }
  flushDrops()
}

// ------------------------------------------------ captions + render
const capEl = document.getElementById('cap'); let last = null
function captions(t) {
  const c = TL.captions.find((c) => t >= c.start && t < c.end); if (!c) { capEl.innerHTML = ''; last = null; return }
  if (c !== last) { capEl.innerHTML = c.words.map((w) => w.key ? `<span class="k">${w.w}</span>` : w.w).join(' '); last = c }
  const a = t - c.start; capEl.style.transform = `scale(${(a < .08 ? lerp(.7, 1.08, a / .08) : a < .16 ? lerp(1.08, 1, (a - .08) / .08) : 1).toFixed(3)})`
}
const fx = cinematic(renderer, scene, camera, { width: W, height: H })
{ const use = new Set(), cp = new Map(); for (const C of Object.values(CHARS)) for (const g of [C.root, C.limbs]) g.traverse((m) => m.material && use.add(m.material)); for (const o of [set, fg]) o.traverse((m) => { if (use.has(m.material)) { if (!cp.has(m.material)) cp.set(m.material, m.material.clone()); m.material = cp.get(m.material) } }) }
for (const C of Object.values(CHARS)) { heroLook(C.root); heroLook(C.limbs) } heroLook(sprout, 1)
const signs = []; set.children.forEach((c) => { if (c.userData.sign) signs.push(c) })
const gtao = fx.composer.passes.find((p) => p.constructor.name === 'GTAOPass')
for (const pass of [gtao, fx.bokeh]) { const orig = pass.render.bind(pass), hide = [...dust, ...shafts]; pass.render = (...a) => { const v = hide.map((s) => s.visible); hide.forEach((s) => (s.visible = false)); dome.visible = pass !== gtao; orig(...a); dome.visible = true; hide.forEach((s, i) => (s.visible = v[i])) } }
window.render = (t) => {
  stage(t); garden(t); air(t); signs.forEach((s) => (s.visible = st.sign)); lights(st.focus, st.side, st.mood); fx.setAperture(.09 * st.ap); scene.updateMatrixWorld(true); captions(t); fx.render(t, st.focus); return st.id
}
window.DBG = { scene, fx, st, MOOD, camera, renderer }
