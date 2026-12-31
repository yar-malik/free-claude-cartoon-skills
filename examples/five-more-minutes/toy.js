// toy.js: smooth vinyl-toy people for a "What if" Short. Big round head, clean face drawn ON the head, hoodie, mitten hands.
//   const P = toy({ skin, hood, pants, shoe, trim, hair: 'tuft'|'spikes'|'bob'|'bun'|'cap'|'none', hairColor, glasses, blush })
//   scene.add(P.root); P.pose({ look:[x,y], lid, low, brow, tilt, open, smile, w, head:[x,y,z], lean:[x,y,z], y, squash, L:{p:[x,y,z]}, R:{p}, feet:[[x,y,z,turn],[..]], limp })
//   P.fly(t, k)  = pose values for somebody who is flying through the air (arms and legs trail behind, cheeks flap). P.facePos() = focus point.
// Faces (also for planets, penguins, cows, the sun): const f = face(parentGroup, { r:[rx,ry,rz], s: size }); f.set({ ...same face values })
//   lid 0 = wide open, 0.45 = bored, 1 = shut. tilt + = worried, - = angry. brow = up/down. open 0..1.3 mouth. smile -1..1.
//   MOOD = { calm, bored, smug, happy, shock, panic, angry, sad, sleep }: face values, use {...MOOD.bored, open: talk}
import { THREE, V3, cl, mix, ss, hash, M, mesh, ball, cyl, rbox, tex } from './lib.js'
const UP = V3(0, 1, 0), PI = Math.PI
export const MOOD = {
  calm: { lid: 0.12, brow: 0.1, smile: 0.4 }, bored: { lid: 0.48, low: 0.12, brow: -0.25, smile: -0.15, tilt: -0.1 }, smug: { lid: 0.42, brow: 0.35, asym: 0.7, smile: 0.8, skew: 0.8 },
  happy: { lid: 0, low: 0.22, brow: 0.6, smile: 1 }, shock: { lid: 0, brow: 1.2, tilt: 0.3, open: 0.75, smile: 0, w: 0.75, pupil: 0.6 }, panic: { lid: 0, brow: 1.1, tilt: 0.9, open: 1.15, smile: -0.6, w: 1.25, pupil: 0.55 },
  angry: { lid: 0.3, low: 0.15, brow: -0.5, tilt: -0.9, smile: -0.7 }, sad: { lid: 0.3, brow: 0.4, tilt: 0.95, smile: -0.8 }, sleep: { lid: 1, brow: 0, smile: 0.1 } }
// ---- vinyl: smooth, soft shine, and a light edge from behind (warm on the lamp side, cool on the other). light() in world.js aims it.
export const EDGE = { uW: { value: new THREE.Color(0xffd9a0) }, uC: { value: new THREE.Color(0x8fd0ff) }, uK: { value: V3(1, 0, 0) }, uI: { value: 1 } }
export function vinyl(color, o = {}) {
  const { edge = 1, ...r } = o, m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.4), ...r }), own = { uE: { value: edge } }
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, EDGE, own); s.fragmentShader = 'uniform vec3 uW, uC, uK; uniform float uI, uE;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 eN = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.); float k = dot(eN, uK), f = 1. - clamp(dot(eN, normalize(vViewPosition)), 0., 1.);
    outgoingLight *= mix(vec3(.62,.56,.78), vec3(1.05), smoothstep(-.5, .5, k)); outgoingLight += mix(uC, uW, smoothstep(-.3, .4, k)) * uI * uE * (smoothstep(.7, .95, f) * (.95 + .55 * smoothstep(-.3, .8, eN.y)) + .1 * f * f); }\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => 'vinyl'; return m
}
const INK = 0x17131f
const ink = () => vinyl(INK, { edge: 0.15, roughness: 0.3 }), flat = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.7, side: THREE.DoubleSide, ...o })
// ---- the face: every part is a shape laid onto an ellipsoid, rebuilt each frame
export function face(parent, c = {}) {
  const [A, B, C] = c.r || [0.5, 0.47, 0.475], S = c.s || 1, ox = c.x || 0, oy = c.y || 0, ex = (c.eyeX ?? 0.155) * S, ew = (c.eyeW ?? 0.115) * S, eh = (c.eyeH ?? 0.15) * S
  const z = (x, y) => C * Math.sqrt(Math.max(0.02, 1 - (x / A) ** 2 - (y / B) ** 2)), g = new THREE.Group(); parent.add(g)
  const mk = (m) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.receiveShadow = true; g.add(o); return o }, inkM = ink()
  const white = flat(0xfffdf6, { emissive: 0xffffff, emissiveIntensity: 0.12 }), pup = flat(c.iris || INK, { roughness: 0.15 }), hl = new THREE.MeshBasicMaterial({ color: 0xffffff }), mou = flat(0x4a0d1e, { roughness: 0.6, clearcoat: 0 }), ton = flat(0xff6f86), tee = flat(0xffffff), bl = new THREE.MeshBasicMaterial({ color: c.blush || 0xff6a6a, transparent: true, opacity: 0.28, depthWrite: false })
  const patch = (o, f, lift, bulge = 0, R = 7, N = 36) => { const p = [], ix = []; for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) { const r = i / R, a = j / N * PI * 2, [x, y] = f(Math.cos(a) * r, Math.sin(a) * r); p.push(x, y, z(x, y) + (lift + bulge * (1 - r * r)) * S) } for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2) } o.geometry.dispose(); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); o.geometry = b }
  const line = (o, pts, r, lift, closed = false) => { o.geometry.dispose(); o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => V3(x, y, z(x, y) + lift * S)), closed), 40, r * S, 10, closed) }
  const eyes = [-1, 1].map((s) => ({ s, rim: mk(inkM), wh: mk(white), pu: mk(pup), h: mk(hl), h2: mk(hl), lid: mk(inkM), brow: mk(c.browColor ? vinyl(c.browColor, { edge: 0.3 }) : inkM), ends: [0, 1].map(() => { const b = ball(g, c.browColor ? vinyl(c.browColor, { edge: 0.3 }) : inkM, 0.024 * S, 0, 0, 0); return b }), blush: mk(bl) }))
  const mo = mk(mou), to = mk(ton), te = mk(tee), lip = mk(inkM), caps = [0, 1].map(() => ball(g, inkM, 0.0125 * S, 0, 0, 0))
  const F = { g, z, set(v = {}) {
    const e = { look: [0, 0], lid: 0.1, low: 0, brow: 0, tilt: 0, asym: 0, open: 0, smile: 0.3, w: 1, skew: 0, pupil: 1, blink: 0, brows: true, ...v }, L = cl(Math.max(e.lid, e.blink)), lo = cl(e.low, 0, 0.6)
    for (const q of eyes) { const cx = ox + q.s * ex, cy = oy + 0.035 * S
      const top = (x) => cy + eh * mix(1.02, -0.55, L) - q.s * e.tilt * 0.22 * (x - cx) * (1 - L * 0.4) * (L > 0.03 || e.tilt < 0 ? 1.6 : 0) + (L < 0.03 && e.tilt >= 0 ? 1 : 0), bot = (x) => cy - eh * mix(1.02, 0.35, lo) + (x - cx) ** 2 * 0.6 / S * (lo > 0.05 ? 1 : 0)
      const cp = (x, y, pad = 0) => [x, Math.max(Math.min(y, top(x) + pad), Math.min(bot(x) - pad, top(x)))]
      patch(q.rim, (a, b) => cp(cx + a * (ew + 0.013 * S), cy + b * (eh + 0.013 * S), 0.012 * S), 0.002, 0); patch(q.wh, (a, b) => cp(cx + a * ew, cy + b * eh), 0.006, 0.012)
      const pr = 0.072 * S * e.pupil, px = cx - q.s * 0.018 * S + cl(e.look[0], -1, 1) * (ew - pr) * 0.85, py = cy + cl(e.look[1], -1, 1) * (eh - pr) * 0.8, shut = L > 0.93
      patch(q.pu, (a, b) => cp(px + a * pr, py + b * pr), 0.0185, 0.002); patch(q.h, (a, b) => cp(px - pr * 0.32 + a * pr * 0.3, py + pr * 0.38 + b * pr * 0.3), 0.023); patch(q.h2, (a, b) => cp(px + pr * 0.35 + a * pr * 0.14, py - pr * 0.35 + b * pr * 0.14), 0.023); q.wh.visible = q.pu.visible = q.h.visible = q.h2.visible = !shut
      q.lid.visible = L > 0.03; if (q.lid.visible) { const y0 = top(cx), k = Math.sqrt(Math.max(0.05, 1 - cl((y0 - cy) / eh, -1, 1) ** 2)), pts = []; for (let i = 0; i <= 8; i++) { const x = cx + (i / 4 - 1) * (ew * k + 0.014 * S); pts.push([x, shut ? cy - eh * 0.3 - 0.05 * S * (1 - (i / 4 - 1) ** 2) : top(x)]) } line(q.lid, pts, 0.0125, 0.012) } if (shut) q.rim.visible = false; else q.rim.visible = true
      const by = cy + eh + (0.05 + e.brow * 0.05 + (q.s > 0 ? e.asym * 0.05 : 0)) * S, bp = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1, x = cx + u * 0.105 * S; bp.push([x, by - u * q.s * e.tilt * 0.05 * S - u * u * 0.022 * S]) }
      q.brow.visible = e.brows; line(q.brow, bp, 0.024, 0.016); q.ends.forEach((b, i) => { const [x, y] = bp[i ? 6 : 0]; b.position.set(x, y, z(x, y) + 0.016 * S); b.visible = e.brows })
      q.blush.visible = c.blush !== 0; if (q.blush.visible) patch(q.blush, (a, b) => [ox + q.s * 0.29 * S + a * 0.06 * S, oy - 0.13 * S + b * 0.04 * S], 0.004) }
    const W = 0.12 * S * e.w, my = oy - 0.215 * S, hh = Math.max(0, e.open) * 0.1 * S, yc = (u) => my + (e.smile * 0.055 * (u * u - 0.4) + u * e.skew * 0.02) * S, half = (u) => Math.sqrt(Math.max(0, 1 - u * u)), up = (u) => yc(u) + hh * 0.5 * half(u), dn = (u) => yc(u) - hh * 1.2 * half(u), on = e.open > 0.1
    mo.visible = lip.visible = true; to.visible = e.open > 0.3; te.visible = e.open > 0.22; mo.visible = on
    if (on) { const at = (a, b, f0, f1) => [ox + a * W, mix(f0(a), f1(a), (b / Math.max(1e-3, half(a)) + 1) / 2)]; patch(mo, (a, b) => at(a, b, dn, up), 0.004)
      if (te.visible) patch(te, (a, b) => { const u = a * 0.8, [, y] = at(u, b * half(u) / Math.max(1e-3, half(a)), (q) => Math.max(dn(q), up(q) - 0.036 * S), up); return [ox + u * W, y] }, 0.007); if (to.visible) patch(to, (a, b) => { const u = a * 0.62, [, y] = at(u, b * half(u) / Math.max(1e-3, half(a)), dn, (q) => dn(q) + hh * 0.62 * half(a)); return [ox + u * W, y] }, 0.007)
      line(lip, Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2, u = Math.cos(a); return [ox + u * W, Math.sin(a) >= 0 ? up(u) : dn(u)] }), 0.0105, 0.006, true); caps.forEach((b) => { b.visible = false }) }
    else { line(lip, Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [ox + u * W, yc(u)] }), 0.0125, 0.006); caps.forEach((b, i) => { const u = i ? 1 : -1, x = ox + u * W, y = yc(u); b.visible = true; b.position.set(x, y, z(x, y) + 0.006 * S) }) }
  } }
  F.set(); return F
}
// ---- limbs
const caps = (r0, r1, L) => { const p = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + i / 16 * PI; p.push(new THREE.Vector2(Math.cos(a) * r0 + 1e-4, Math.sin(a) * r0)) } for (let i = 0; i <= 8; i++) { const a = i / 16 * PI; p.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, L + Math.sin(a) * r1)) } return new THREE.LatheGeometry(p, 24) }
const aim = (o, a, b) => { o.position.copy(a); o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()) }
function ik(a, b, l1, l2, pole) { const d = b.clone().sub(a); let L = d.length(); const m = (l1 + l2) * 0.998; if (L > m) { d.multiplyScalar(m / L); L = m } L = Math.max(L, 0.08); const dir = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(); return [a.clone().addScaledVector(dir, x).addScaledVector(p, h), a.clone().add(d)] }
const lathe = (pts, m, p, sz = 0.85) => { const o = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((q) => new THREE.Vector2(...q))).getPoints(36), 48), m, 0, 0, 0, p); o.scale.z = sz; return o }
const lockG = (() => { const g = new THREE.SphereGeometry(1, 24, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + 1) / 2, r = y < 0.3 ? 1 : 1 - ((y - 0.3) / 0.7) ** 1.7 * 0.85; p.setXYZ(i, p.getX(i) * r * 0.36, y, p.getZ(i) * r * 0.3 + y * y * 0.45) } g.computeVertexNormals(); return g })()
export function toy(c = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(neck); neck.position.y = 0.95; neck.add(head); head.position.y = 0.45
  const pore = tex(512, 512, (g, w, h, r) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 1.8, 0, 7); g.fill() } }, { rep: [4, 2], data: true })
  const skin = vinyl(c.skin ?? 0xffc9a0, { edge: 1.35, roughness: 0.68, clearcoat: 0.07, clearcoatRoughness: 0.6, sheen: 0.6, sheenRoughness: 0.6, bumpMap: pore, bumpScale: 0.35 }), hood = vinyl(c.hood ?? 0xff5a3c, { edge: 1.7, roughness: 0.8, clearcoat: 0, sheen: 0.8 }), hood2 = vinyl(new THREE.Color(c.hood ?? 0xff5a3c).multiplyScalar(0.72), { roughness: 0.8, clearcoat: 0 }), pants = vinyl(c.pants ?? 0x2b3566, { roughness: 0.75, clearcoat: 0.05 }), shoe = vinyl(c.shoe ?? 0xffffff), trim = vinyl(c.trim ?? 0xffffff, { roughness: 0.5 })
  const R = [0.5, 0.47, 0.475], skull = mesh(new THREE.SphereGeometry(1, 96, 72), skin, 0, 0, 0, head); skull.scale.set(...R)
  for (const s of [-1, 1]) { ball(head, skin, 0.085, s * 0.49, -0.03, 0, 0.55, 1, 0.8); ball(head, vinyl(new THREE.Color(c.skin ?? 0xffc9a0).multiplyScalar(0.8), { edge: 0.2 }), 0.05, s * 0.525, -0.03, 0.015, 0.4, 1, 0.8) }
  const f = face(head, { r: R, browColor: c.browColor ?? c.hairColor, blush: c.blush, iris: c.iris }), hm = vinyl(c.hairColor ?? 0x3a2320, { roughness: 0.6, edge: 1.7 }), locks = []
  if (!c.noNose) ball(head, skin, 0.04, 0, -0.085, f.z(0, -0.085) + 0.012, 1.15, 0.85, 0.9)
  const lock = (th, ph, s, sw) => { const n = V3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)), o = mesh(lockG, hm, n.x * R[0] * 0.95, n.y * R[1] * 0.95, n.z * R[2] * 0.95, head); o.scale.setScalar(s); o.quaternion.setFromUnitVectors(UP, n.clone().add(V3(...sw)).normalize()); o.userData.q = o.quaternion.clone(); locks.push(o); return o }
  const shell = (cut, tilt, k = 1.045) => { const g = new THREE.SphereGeometry(1, 72, 40, 0, PI * 2, 0, cut).rotateX(tilt), o = mesh(g, hm, 0, 0, 0, head); o.scale.set(R[0] * k, R[1] * k, R[2] * k); hm.side = THREE.DoubleSide; return o }
  const H = c.hair ?? 'tuft'
  if (H === 'tuft') { lock(0.05, 0, 0.3, [0.3, 0.3, 0.5]); lock(0.22, 2.4, 0.24, [-0.5, 0.2, -0.2]); lock(0.22, -2.2, 0.22, [0.7, 0.1, -0.2]) }
  if (H === 'spikes') { shell(PI * 0.47, -0.5); let k = 0; for (let r = 0; r < 4; r++) for (let i = 0, n = [3, 7, 9, 9][r]; i < n; i++) { const ph = (i + r * 0.5) / n * PI * 2, fr = Math.cos(ph); if (r > 1 && fr > 0.35) continue; k++; lock(0.1 + r * 0.36, ph, 0.27 + hash(k) * 0.08, fr > 0.25 ? [0.35 + hash(k + 3) * 0.3, 1.5, -0.1] : [0.25 + hash(k + 3) * 0.3, 0.35 - r * 0.15, -0.25]) } }
  if (H === 'bob') { shell(PI * 0.46, -0.6, 1.07); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ball(head, hm, 0.17, s * (0.44 - i * 0.07), -0.12 - (i % 2) * 0.05, -0.05 - i * 0.12, 0.75, 1.5, 0.9); for (let i = 0; i < 5; i++) { const q = -0.75 + i * 0.36; ball(head, hm, 0.13, Math.sin(q) * 0.4, 0.33 - Math.abs(q) * 0.06, Math.cos(q) * 0.36, 1.1, 0.75, 0.7) } }
  if (H === 'bun') { shell(PI * 0.45, -0.68, 1.05); ball(head, hm, 0.2, 0, 0.55, -0.1); for (let i = 0; i < 6; i++) ball(head, hm, 0.09, Math.sin(i) * 0.14, 0.55 + Math.cos(i * 2) * 0.05, -0.1 + Math.cos(i) * 0.14) }
  if (H === 'cap') { const cm = vinyl(c.cap ?? 0x2f7bff, { roughness: 0.85, clearcoat: 0, edge: 1.7, side: THREE.DoubleSide }), CUT = PI * 0.46, Q = new THREE.Euler(-0.3, 0, 0), K = [R[0] * 1.09, R[1] * 1.12, R[2] * 1.1]; shell(PI * 0.5, -0.35, 1.02)
    const at = (a, k = 1) => V3(K[0] * Math.sin(CUT) * Math.sin(a) * k, K[1] * Math.cos(CUT), K[2] * Math.sin(CUT) * Math.cos(a) * k).applyEuler(Q).add(V3(0, 0.03, 0))          // a point on the edge of the cap
    const d = mesh(new THREE.SphereGeometry(1, 60, 30, 0, PI * 2, 0, CUT), cm, 0, 0.03, 0, head); d.scale.set(...K); d.rotation.copy(Q)
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => at(i / 48 * PI * 2)), true), 96, 0.022, 10, true), cm, 0, 0, 0, head)                 // the band
    const A = 1.15, n = 40, m = 12, p = [], ix = [], up = V3(0, 1, 0).applyEuler(Q)                                                                                                // the brim grows OUT of the edge: its inner points are the cap's own edge points
    for (const s of [1, -1]) for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = (j / n * 2 - 1) * A, r = i / m, L = 0.31 * Math.cos(a / A * PI / 2) ** 0.55, q = at(a, 0.985).add(V3(Math.sin(a) * 0.45, -0.1 - 0.16 * r, Math.cos(a) + 0.25).multiplyScalar(L * r)).addScaledVector(up, s * 0.017 * Math.sqrt(1 - r ** 6) - 0.05 * (a / A) ** 2 * r); p.push(q.x, q.y, q.z) }
    const N = (m + 1) * (n + 1); for (const s of [0, 1]) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = s * N + i * (n + 1) + j; s ? ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1) : ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2) }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.setIndex(ix); bg.computeVertexNormals(); mesh(bg, cm, 0, 0, 0, head); ball(head, cm, 0.04, 0, 0.03 + K[1] * Math.cos(0.3), -K[2] * Math.sin(0.3)) }
  if (c.glasses) for (const s of [-1, 1]) { const o = mesh(new THREE.TorusGeometry(0.15, 0.016, 12, 48), vinyl(c.glasses), s * 0.165, 0.03, f.z(0.16, 0.03) + 0.05, head); o.rotation.y = s * 0.28; o.scale.y = 1.1 }
  // body: a hoodie with a pocket, a hood behind the neck, two strings
  lathe([[0.02, 0.38], [0.27, 0.4], [0.3, 0.5], [0.285, 0.7], [0.24, 0.88], [0.15, 0.97], [0.05, 1.0]], hood, body); const hem = mesh(new THREE.TorusGeometry(0.283, 0.035, 12, 48), hood2, 0, 0.43, 0, body); hem.rotation.x = PI / 2; hem.scale.y = 0.85
  const hd = mesh(new THREE.TorusGeometry(0.18, 0.075, 16, 48), hood, 0, 0.95, -0.03, body); hd.rotation.x = PI / 2 - 0.25; hd.scale.set(1.1, 1, 1); const pk = mesh(new THREE.SphereGeometry(0.17, 30, 20), hood2, 0, 0.58, 0.2, body); pk.scale.set(1, 0.55, 0.42)
  for (const s of [-1, 1]) { const st = cyl(body, trim, 0.011, 0.011, 0.15, s * 0.065, 0.81, 0.235, 10); st.rotation.x = -0.2; ball(body, trim, 0.018, s * 0.065, 0.735, 0.252) }
  ball(body, pants, 0.245, 0, 0.42, 0, 1.03, 0.62, 0.84)
  const U1 = 0.25, U2 = 0.24, L1 = 0.21, L2 = 0.21
  const arms = [-1, 1].map((s) => { const up = new THREE.Group(), fo = new THREE.Group(), h = new THREE.Group(); body.add(up, fo, h); mesh(caps(0.1, 0.088, U1), hood, 0, 0, 0, up); mesh(caps(0.088, 0.083, U2 - 0.04), hood, 0, 0, 0, fo); const cu = mesh(new THREE.TorusGeometry(0.072, 0.026, 12, 28), hood2, 0, U2 - 0.03, 0, fo); cu.rotation.x = PI / 2
    ball(h, skin, 0.092, 0, 0.065, 0, 0.95, 1.05, 0.75); const th = ball(h, skin, 0.036, -s * 0.075, 0.06, 0.02, 0.85, 1.5, 0.85); th.rotation.z = s * 0.7; for (let i = 0; i < 3; i++) ball(h, skin, 0.036, (i - 1) * 0.052, 0.145 - Math.abs(i - 1) * 0.012, 0, 0.9, 1.25, 0.95); return { s, up, fo, h } })
  const legs = [-1, 1].map((s) => { const up = new THREE.Group(), lo = new THREE.Group(), ft = new THREE.Group(); body.add(up, lo, ft); mesh(caps(0.115, 0.098, L1), pants, 0, 0, 0, up); mesh(caps(0.098, 0.092, L2 - 0.03), pants, 0, 0, 0, lo); ball(ft, shoe, 0.115, 0, 0.075, 0.06, 0.88, 0.62, 1.4); rbox(ft, trim, 0.2, 0.045, 0.34, 0, 0.022, 0.055, 0.02); ball(ft, vinyl(c.hood ?? 0xff5a3c), 0.05, 0, 0.13, 0.1, 1.2, 0.35, 1); return { s, up, lo, ft } })
  const P = { root, body, neck, head, f, locks }
  P.pose = (o = {}) => { const e = { lean: [0, 0, 0], y: 0, head: [0, 0, 0], squash: 0, wind: 0, t: 0, L: null, R: null, feet: null, ...o }
    body.position.y = e.y; body.rotation.set(...e.lean); body.scale.set(1 + e.squash * 0.5, 1 - e.squash, 1 + e.squash * 0.5); neck.rotation.set(...e.head); f.set(e)
    locks.forEach((q, i) => { q.quaternion.copy(q.userData.q); if (e.wind) { q.rotateX(Math.sin(e.t * 26 + i * 1.7) * 0.25 * e.wind); q.rotateZ(Math.sin(e.t * 19 + i) * 0.2 * e.wind) } })
    for (const q of arms) { const h = (q.s > 0 ? e.L : e.R) || { p: [q.s * 0.36, 0.5, 0.1] }, A = V3(q.s * 0.225, 0.84, 0), [el, en] = ik(A, V3(...h.p), U1, U2, V3(...(h.pole || [q.s * 0.8, -0.6, -0.4]))); aim(q.up, A, el); aim(q.fo, el, en); q.h.position.copy(en); const d = h.dir ? V3(...h.dir).normalize() : en.clone().sub(el).normalize(), pm = V3(...(h.palm || [0, 0, 1])); pm.addScaledVector(d, -pm.dot(d)).normalize(); q.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(pm), d, pm)) }
    for (const q of legs) { const v = (e.feet && e.feet[q.s > 0 ? 0 : 1]) || [q.s * 0.14, 0, 0, q.s * 0.2], A = V3(q.s * 0.125, 0.42, 0), T = V3(v[0], v[1] + 0.09 - (e.feet ? 0 : e.y), v[2]), [k, en] = ik(A, T, L1, L2, V3(q.s * 0.2, 0, 1)); aim(q.up, A, k); aim(q.lo, k, en); q.ft.position.set(en.x, en.y - 0.09, en.z); q.ft.rotation.set(v[4] || 0, v[3] || 0, 0) } }
  // flying: feet and hands trail. Turn P.root yourself (root.rotation.z = -1.2 and so on) and move P.root.position.
  P.fly = (t, k = 1) => { const w = (a, b) => Math.sin(t * a + b) * 0.07 * k; return { ...MOOD.panic, look: [w(9, 0) * 4, 0.2], open: 1.1 + w(31, 0) * 2, w: 1.25 + w(27, 1) * 2, wind: 1, t, head: [w(17, 0), w(13, 1), w(15, 2)], L: { p: [0.48 + w(21, 0), 1.18 + w(23, 1), 0.1] }, R: { p: [-0.48 + w(22, 2), 1.18 + w(19, 3), 0.1] }, feet: [[0.24 + w(20, 1), 0.02 + w(18, 2), 0.12, 0, 0.5], [-0.24 + w(19, 3), 0.1 + w(21, 0), -0.12, 0, 0.5]] } }
  P.facePos = (v = V3()) => head.localToWorld(v.set(0, 0, 0.45)); P.pose(); return P
}
