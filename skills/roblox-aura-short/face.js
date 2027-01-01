// face.js: faces that act, and the material everything is made of (vinyl: soft light + a thin light edge from behind).
//   const f = face(parentGroup, { r:[rx,ry,rz] or zf:(x,y)=>z, s: size }); f.set({ ...MOOD.bored, look:[x,y], open: talk })
//   lid 0 = wide open, 0.45 = bored, 1 = shut. tilt + = worried, - = angry. brow = up/down. open 0..1.3 mouth. smile -1..1.
//   MOOD = { calm, bored, smug, happy, shock, panic, angry, sad, sleep }
import { THREE, V3, cl, mix, ball } from './lib.js'
const PI = Math.PI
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
  const z = c.zf || ((x, y) => C * Math.sqrt(Math.max(0.02, 1 - (x / A) ** 2 - (y / B) ** 2))), g = new THREE.Group(); parent.add(g)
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