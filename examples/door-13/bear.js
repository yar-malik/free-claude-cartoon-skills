// the thing behind door 13: a 3.4 m old teddy, real shaggy fur (instanced locks), button eyes, felt teeth
import { THREE, V3, tex, speck, rng, cl, mix, M, mesh, ball, cyl, tube, rbox, glow } from './lib.js'
import { finish } from './skin.js'
import { aim, ik } from './people.js'
import { nightcap, W } from './set.js'
const lock = (() => { const g = new THREE.ConeGeometry(0.2, 1, 5, 3); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + y * y * 0.35); p.setX(i, p.getX(i) * (1 + 0.8 * y * (1 - y))) } g.computeVertexNormals(); return g })()
const furM = M({ color: 0xffffff, roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color(0xffc890), userData: { kind: 'hard', rim: 0.8 } }), unders = {}, under = (c) => unders[c] ||= M({ color: new THREE.Color(c).multiplyScalar(0.55), roughness: 1 })
const Z = V3(0, 0, 1), UP = V3(0, 1, 0)
// parts: [cx,cy,cz, rx,ry,rz, count, length, colour]
export function fur(parent, parts, skip, seed = 1) {
  const n = parts.reduce((a, p) => a + p[6], 0), im = new THREE.InstancedMesh(lock, furM, n), r = rng(seed), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0
  for (const [cx, cy, cz, rx, ry, rz, k, len, col, down = 0.9] of parts) {
    ball(parent, under(col), 1, cx, cy, cz, rx, ry, rz, 36)
    for (let j = 0; j < k; j++) { const y = 1 - 2 * (j + 0.5) / k, a = j * 2.39996 + r() * 0.5, q = Math.sqrt(1 - y * y), nn = V3(q * Math.cos(a), y, q * Math.sin(a)), p = V3(cx + nn.x * rx * 0.97, cy + nn.y * ry * 0.97, cz + nn.z * rz * 0.97); if (skip && skip(p)) continue
      const N = V3(nn.x / rx, nn.y / ry, nn.z / rz).normalize(), d = N.clone().multiplyScalar(0.75).add(V3((r() - 0.5) * 0.7, -down + (r() - 0.5) * 0.5, (r() - 0.5) * 0.7)); if (d.dot(N) < 0.22) d.addScaledVector(N, 0.3 - d.dot(N)); d.normalize()
      o.position.copy(p); o.quaternion.setFromUnitVectors(UP, d); const L = len * (0.7 + r() * 0.65); o.scale.set(L * 0.95, L, L * 0.95); o.updateMatrix(); im.setMatrixAt(i, o.matrix)
      const patch = Math.sin(p.x * 5 + 1) * Math.sin(p.y * 4.2 + 2) * Math.sin(p.z * 5); im.setColorAt(i, c.set(col).multiplyScalar((0.72 + r() * 0.5) * (patch > 0.25 ? 0.72 : 1))); i++ } }
  im.count = i; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im
}
const BR = 0xb9773c, LT = 0xe6bd86
const clawM = M({ color: 0xe6d6b0, roughness: 0.25, clearcoat: 0.8, userData: { kind: 'hard', rim: 0.6 } }), padM = M({ color: 0x9a5a5a, roughness: 0.9 })
export function paw(parent, seed) { // origin at the wrist, reaches along +y, palm towards +z, fingers curl to +z
  const g = new THREE.Group(); parent.add(g); fur(g, [[0, 0.14, 0, 0.27, 0.27, 0.19, 900, 0.13, BR, 0]], (p) => p.z > 0.12, seed); ball(g, padM, 0.17, 0, 0.13, 0.13, 1, 1, 0.45); const f = []
  for (let i = 0; i < 4; i++) { const t = new THREE.Group(); t.position.set((i - 1.5) * 0.135, 0.33 - Math.abs(i - 1.5) * 0.035, 0.02); g.add(t); fur(t, [[0, 0.1, 0, 0.085, 0.16, 0.085, 190, 0.085, BR, -0.3]], null, seed + i); const c = mesh(new THREE.ConeGeometry(0.05, 0.28, 14, 6).translate(0, 0.14, 0), clawM, 0, 0.21, 0.03, t); c.rotation.x = 0.5; ball(t, padM, 0.06, 0, 0.12, 0.055, 1, 1, 0.6, 12); f.push(t) }
  g.curl = (c) => f.forEach((t, i) => { t.rotation.x = c * 1.5; t.rotation.z = -(i - 1.5) * 0.13 * (1 - c) }); g.curl(0.3); return g
}
export function bear() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head); head.position.set(0, 2.72, 0.12)
  fur(body, [[0, 1.35, 0, 0.92, 1.12, 0.78, 9000, 0.17, BR], [0, 1.28, 0.24, 0.66, 0.82, 0.62, 3600, 0.14, LT]], null, 3)
  for (const s of [-1, 1]) { fur(root, [[s * 0.45, 0.26, 0.12, 0.36, 0.3, 0.52, 1500, 0.13, BR]], null, 8 + s); for (let i = -1; i < 2; i++) { const c = mesh(new THREE.ConeGeometry(0.045, 0.2, 12).translate(0, 0.1, 0), clawM, s * 0.45 + i * 0.17, 0.12, 0.6, root); c.rotation.x = 1.75 } }
  const m0 = V3(0, -0.2, 0.62), sk = (p) => (p.z > 0.3 && [-1, 1].some((s) => Math.hypot(p.x - s * 0.33, p.y - 0.16) < 0.2)) || (p.z > 0.5 && Math.hypot(p.x / 0.36, (p.y + 0.5) / 0.19) < 1)
  fur(head, [[0, 0, 0, 0.86, 0.76, 0.72, 7500, 0.15, BR, 0.5], [0, -0.2, 0.52, 0.43, 0.33, 0.36, 2200, 0.09, LT, 0.4]], sk, 5)
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.68, 0.58, -0.02); e.rotation.z = -s * 0.5; head.add(e); fur(e, [[0, 0, 0, 0.27, 0.29, 0.14, 1000, 0.12, BR, 0]], (p) => p.z > 0.06 && Math.hypot(p.x, p.y) < 0.18, 20 + s); ball(e, padM, 0.18, 0, 0, 0.09, 1, 1, 0.35) }
  // nose, stitched mouth
  ball(head, W.black, 0.15, 0, -0.03, 0.9, 1.25, 0.85, 0.7); const thr = M({ color: 0x1d1014, roughness: 0.8 })
  const eyes = [], eg = M({ color: 0x1a1016, roughness: 0.08, clearcoat: 1, emissive: 0x22ff44, emissiveIntensity: 0, userData: { kind: 'none' } }), lidM = M({ color: 0xa8683a, roughness: 0.95, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color(0xffc890) })
  for (const s of [-1, 1]) { const r = s < 0 ? 0.2 : 0.16, g = new THREE.Group(); g.position.set(s * 0.33, 0.16, 0.66); g.rotation.set(-0.12, s * 0.35, 0); head.add(g); const d = cyl(g, eg, r, r, 0.07, 0, 0, 0, 40); d.rotation.x = Math.PI / 2; const t = mesh(new THREE.TorusGeometry(r * 0.93, 0.03, 12, 40), eg, 0, 0, 0.04, g)
    for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { const h = cyl(g, W.black, r * 0.14, r * 0.14, 0.02, a * r * 0.3, b * r * 0.3, 0.03, 12); h.rotation.x = Math.PI / 2 } for (const q of [0.785, -0.785]) { const b = rbox(g, W.red, r * 0.95, 0.026, 0.02, 0, 0, 0.048, 0.008); b.rotation.z = q }
    const hl = ball(g, glow(0xffffff, 1.3), r * 0.17, -r * 0.42, r * 0.45, 0.055, 1, 1, 0.4, 12); hl.castShadow = false
    const lid = mesh(new THREE.SphereGeometry(r * 1.1, 32, 16, 0, 6.2832, 0, Math.PI / 2), lidM, 0, 0, 0, null); const lg = new THREE.Group(); lg.scale.z = 0.52; lg.add(lid); g.add(lg)
    const bg = new THREE.Group(); head.add(bg); fur(bg, [[0, 0, 0, 0.23, 0.05, 0.06, 260, 0.11, 0x5a3218, -0.3]], null, 40 + s); eyes.push({ s, g, lid, bg, r }) }
  const mo = new THREE.Group(); mo.position.set(0, -0.47, 0.63); mo.rotation.x = 0.28; head.add(mo); const inner = ball(mo, M({ color: 0x4a0d1c, roughness: 0.9, userData: { kind: 'none' } }), 0.33, 0, 0, 0, 1, 1, 0.5), ton = ball(mo, M({ color: 0xe0607a, roughness: 0.8, userData: { kind: 'none' } }), 0.2, 0, -0.1, 0.1, 1, 0.6, 0.5)
  const felt = M({ color: 0xfff4dc, roughness: 0.95, userData: { kind: 'none' } }), teeth = []; for (const up of [1, -1]) for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.115, t = mesh(new THREE.ConeGeometry(0.06, 0.17, 4).translate(0, -0.07, 0), felt, x, 0, 0.17 - x * x * 0.5, mo); t.scale.z = 0.5; t.userData = { up, x }; teeth.push(t) }
  const lip = mesh(new THREE.TorusGeometry(0.33, 0.028, 10, 48), thr, 0, 0, 0.03, mo)
  // patches and stitches
  const stitch = (p, x, y, z, rz) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = rz; p.add(g); tube(g, thr, [[-0.2, 0, 0], [0, 0.015, 0.03], [0.2, 0, 0]], 0.013); for (let i = -2; i < 3; i++) rbox(g, thr, 0.016, 0.1, 0.02, i * 0.075, 0, 0.035, 0.005).rotation.z = 0.2 }
  stitch(body, 0.22, 1.75, 0.98, 0.5); const pt = rbox(body, M({ map: tex(128, 128, (g, w, h, r) => { g.fillStyle = '#35508c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(190,70,70,.55)'; g.fillRect(i * 32, 0, 14, h); g.fillRect(0, i * 32, w, 14) } speck(g, w, h, r, 1500, 0.3) }, { rep: [2.4, 2.4] }), roughness: 1 }), 0.42, 0.38, 0.05, -0.3, 1.3, 1.0, 0.03); pt.rotation.set(0.02, -0.28, 0.15); for (let i = 0; i < 12; i++) { const a = i % 3 - 1, k = Math.floor(i / 3), v = k % 2, o = rbox(pt, thr, v ? 0.07 : 0.016, v ? 0.016 : 0.07, 0.02, v ? (k > 1 ? 0.2 : -0.2) : a * 0.13, v ? a * 0.12 : (k > 1 ? 0.18 : -0.18), 0.026, 0.005) } stitch(head, -0.42, 0.5, 0.62, 0.8)
  const cap = nightcap(head, 0.52, 1, 1); cap.position.set(0, 0.55, -0.02); cap.rotation.set(-0.12, 0, -0.06)
  const arms = [-1, 1].map((s) => { const up = new THREE.Group(), fo = new THREE.Group(); body.add(up, fo); fur(up, [[0, 0.38, 0, 0.31, 0.52, 0.3, 1900, 0.15, BR, -0.8]], null, 50 + s); fur(fo, [[0, 0.36, 0, 0.25, 0.48, 0.25, 1500, 0.15, BR, -0.8]], null, 60 + s); return { s, up, fo, p: paw(body, 70 + s * 5) } })
  // candle on a saucer
  const can = new THREE.Group(); root.add(can); cyl(can, W.brass, 0.2, 0.13, 0.04, 0, 0.02, 0, 30); cyl(can, W.cream, 0.065, 0.07, 0.24, 0, 0.16, 0, 20); const fl = ball(can, glow(0xffa030, 3), 0.045, 0, 0.35, 0, 0.9, 1.9, 0.9, 16); fl.castShadow = false; mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 20), W.brass, 0.23, 0.03, 0, can)
  finish(root)
  const B = { root, body, head, cap, can, fl, eg, eyes }
  B.pose = (o = {}) => {
    const e = { lean: [0, 0, 0], y: 0, head: [0, 0, 0], open: 0, glow: 0, lid: 0, brow: 0, tilt: 0, sq: 0, L: null, R: null, cap: true, candle: null, t: 0, ...o }
    body.position.y = e.y; body.rotation.set(...e.lean); body.scale.set(1 + e.sq * 0.5, 1 - e.sq, 1 + e.sq * 0.5); head.rotation.set(...e.head); cap.visible = e.cap; eg.emissiveIntensity = e.glow
    for (const q of eyes) { q.lid.rotation.x = mix(-1.1, 1.35, e.lid); q.lid.visible = e.lid > 0.02; q.bg.position.set(q.s * 0.35, 0.47 + e.brow * 0.09, 0.66); q.bg.rotation.set(-0.2, q.s * 0.35, -q.s * e.tilt) }
    const op = Math.max(0.05, e.open); inner.scale.set(1, op * 0.85, 0.5); lip.scale.set(1, op * 0.85, 1); ton.visible = op > 0.25; ton.scale.set(1, 0.6 * op, 0.5); ton.position.y = -0.15 * op
    for (const t of teeth) { const { up, x } = t.userData; t.visible = op > 0.3; t.position.y = up * 0.33 * op * 0.85 * Math.sqrt(1 - (x / 0.34) ** 2); t.scale.y = up * cl(op, 0.05, 1) * (up > 0 ? 1.15 : 0.8) }
    for (const a of arms) { const h = (a.s > 0 ? e.L : e.R) || { p: [a.s * 1.12, 0.95, 0.35] }, A = V3(a.s * 0.72, 2.0, 0.1), [el, en] = ik(A, V3(...h.p), 0.76, 0.76, V3(...(h.pole || [a.s, -0.7, -0.4]))); aim(a.up, A, el); aim(a.fo, el, en); a.p.position.copy(en)
      const d = h.dir ? V3(...h.dir).normalize() : en.clone().sub(el).normalize(), pm = V3(...(h.palm || [-a.s, 0, 0.3])); pm.addScaledVector(d, -pm.dot(d)).normalize(); a.p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(pm), d, pm)); a.p.curl(h.curl ?? 0.35) }
    can.visible = !!e.candle; if (e.candle) can.position.set(...e.candle); fl.scale.y = 1.9 + 0.25 * Math.sin(e.t * 21) * Math.sin(e.t * 8.3)
  }
  B.face = (v = V3()) => head.localToWorld(v.set(0, 0.05, 0.8))
  return B
}
