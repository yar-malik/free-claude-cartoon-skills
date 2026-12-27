// toy characters: big heads, modelled faces, IK arms and legs
import { finish } from './skin.js'
import { THREE, V3, cl, mix, ss, hash, rng, tex, grey, speck, M, mesh, rbox, ball, cyl, tube, rboxG, extrudeX, glow, plateG } from './lib.js'
const UP = V3(0, 1, 0)
const weave = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y) / 8 % 2 ? '#c4c4c4' : '#6e6e6e'; g.fillRect(x + 1, y + 1, 6, 6) } speck(g, w, h, r, 900, 0.25) }, { data: true, rep: [7, 7] })
const pores = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 5000, 0.18, 3) }, { data: true, rep: [3, 3] })
export const cloth = (c, o = {}) => M({ color: c, roughness: 0.86, bumpMap: weave, bumpScale: 2.0, userData: { kind: 'cloth' }, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5), ...o })
export const gold = M({ color: 0xffc23a, metalness: 0.75, roughness: 0.24 }), dark = M({ color: 0x14131c, roughness: 0.35, clearcoat: 1 })
const teethM = M({ userData: { kind: 'none' }, color: 0xfffdf2, roughness: 0.25, clearcoat: 1 }), tongueM = M({ userData: { kind: 'none' }, color: 0xe8566e, roughness: 0.4, clearcoat: 0.6 }), inM = M({ userData: { kind: 'none' }, color: 0x3d0a18, roughness: 0.7 })

const strand = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const q = Math.floor(r() * 255); g.fillStyle = `rgba(${q},${q},${q},.5)`; g.fillRect(r() * w, 0, 1 + r() * 6, h) } }, { data: true, rep: [2, 1] })
const hairM = (c) => M({ color: c, roughness: 0.5, bumpMap: strand, bumpScale: 4, userData: { kind: 'hair', rim: 0.5 }, clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.3 })
const browG = (() => { // one thick eyebrow: fat at the nose end (x = -1), tapering outwards, gently arched. Mirrored for the other eye
  const g = new THREE.SphereGeometry(1, 24, 40).rotateZ(Math.PI / 2), p = g.attributes.position // poles left and right: the hairs run along the brow
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1.05 - 0.4 * ss(-0.1, 1, x); p.setXYZ(i, x * 0.108, p.getY(i) * 0.034 * k - x * x * 0.03, p.getZ(i) * 0.03 * k - x * x * 0.035) }
  g.computeVertexNormals(); return g
})()
const tuftG = (() => { // a fat curved lock of hair, root at 0, tip along +y bending to +z
  const g = new THREE.SphereGeometry(1, 28, 24); const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = (p.getY(i) + 1) / 2, z = p.getZ(i); const r = y < 0.35 ? 1 : 1 - ((y - 0.35) / 0.65) ** 1.6 * 0.75; p.setXYZ(i, x * r * 0.34, y, z * r * 0.26 + y * y * 0.42) }
  g.computeVertexNormals(); return g
})()
const eyeG = new THREE.SphereGeometry(1, 40, 40).rotateX(Math.PI / 2)
const irisTex = (c) => tex(256, 512, (g, w, h, r) => { // v=1 (top of canvas) is the pole = centre of the iris
  g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h)
  const R = h * 0.2; const gr = g.createLinearGradient(0, 0, 0, R); gr.addColorStop(0, c[0]); gr.addColorStop(0.72, c[1]); gr.addColorStop(0.86, '#0c2430'); gr.addColorStop(1, '#0a0c16'); g.fillStyle = gr; g.fillRect(0, 0, w, R)
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.25})`; const x = r() * w; g.beginPath(); g.moveTo(x, R * 0.5); g.lineTo(x, R * 0.9); g.stroke() }
  g.fillStyle = '#08060c'; g.fillRect(0, 0, w, h * 0.1)
})
export const seg = (r0, r1, L) => { const pts = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r0 + 1e-4, Math.sin(a) * r0)) } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, L + Math.sin(a) * r1)) } return new THREE.LatheGeometry(pts, 20) }
export const aim = (o, a, b) => { o.position.copy(a); o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()) }
export function ik(a, b, l1, l2, pole) {
  const d = b.clone().sub(a); let L = d.length(); const m = (l1 + l2) * 0.998; if (L > m) { d.multiplyScalar(m / L); L = m } L = Math.max(L, 0.08)
  const dir = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
  return [a.clone().addScaledVector(dir, x).addScaledVector(p, h), a.clone().add(d)]
}
const U1 = 0.27, U2 = 0.26, L1 = 0.24, L2 = 0.24
function makeHand(skin, side) {
  const h = new THREE.Group(); ball(h, skin, 0.082, 0, 0.06, 0, 0.95, 1.05, 0.6)
  const fs = []
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * 0.043, 0.115 - Math.abs(i - 1.4) * 0.012, 0); mesh(seg(0.028, 0.027, 0.055), skin, 0, 0, 0, f); const k = new THREE.Group(); k.position.y = 0.055; mesh(seg(0.027, 0.025, 0.045), skin, 0, 0, 0, k); f.add(k); h.add(f); fs.push([f, k]) }
  const th = new THREE.Group(); th.position.set(-0.07 * side, 0.04, 0.01); mesh(seg(0.032, 0.028, 0.075), skin, 0, 0, 0, th); h.add(th)
  h.curl = (c, point) => { fs.forEach(([f, k], i) => { const q = point && i === (side > 0 ? 0 : 3) ? 0.05 : c; f.rotation.x = q * 1.5; k.rotation.x = q * 1.7 }); th.rotation.set(c * 0.9, 0, 0.75 * side - c * 0.5 * side) }
  return h
}
export const latheTorso = (pts, m, parent, zs = 0.82, a = 0, len = Math.PI * 2) => { const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))); const o = mesh(new THREE.LatheGeometry(c.getPoints(30), 48, a, len), m, 0, 0, 0, parent); o.scale.z = zs; return o }

export function person(c) {
  const root = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group()
  root.add(body); body.add(neck); neck.add(head)
  const skin = M({ color: c.skin, roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.6, bumpMap: pores, bumpScale: 0.8, userData: { kind: 'skin', freck: c.freck || 0 }, sheen: 0.3, sheenColor: new THREE.Color(0xff9a70) })
  const lidM = M({ color: new THREE.Color(c.skin).multiplyScalar(0.88), roughness: 0.6, userData: { kind: 'skin', rim: 0.12 } }), lipM = M({ color: c.lip, roughness: 0.45, clearcoat: 0.3, userData: { kind: 'skin', rim: 0.1 } }), noseM = skin.clone(); noseM.userData.rim = 0.3
  const fat = c.fat || 1
  // ---- head
  const a = 0.42 * (c.headW || 1), b = 0.42, cz = 0.39, jaw = c.jaw || 0.05, HY = 0.41
  const wd = (yn) => 1 + jaw * ss(0.25, -0.75, yn) - 0.06 * ss(0.2, 1, yn)
  const zAt = (x, y) => { const yn = y / b, w = wd(yn); return cz * (1 + (w - 1) * 0.5) * Math.sqrt(Math.max(0.0004, 1 - yn * yn - (x / (a * w)) ** 2)) }
  const hg = new THREE.SphereGeometry(1, 96, 72).rotateY(Math.PI / 2), hp = hg.attributes.position, col = new Float32Array(hp.count * 3)
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), w = wd(y), X = x * a * w, Y = y * b, Z = z * cz * (1 + (w - 1) * 0.5); hp.setXYZ(i, X, Y, Z)
    const bl = Math.exp(-(((Math.abs(X) - 0.235) / 0.085) ** 2 + ((Y + 0.095) / 0.07) ** 2)) * (Z > 0 ? 1 : 0) * 0.55, st = (c.stubble || 0) * ss(-0.1, -0.2, Y + 0.25 * Math.abs(X)) * (Z > -0.1 ? 1 : 0)
    col.set([(1 - st * 0.35), (1 - bl * 0.42) * (1 - st * 0.33), (1 - bl * 0.4) * (1 - st * 0.25)], i * 3)
  }
  hg.computeVertexNormals(); hg.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const hs = skin.clone(); hs.vertexColors = true
  head.position.y = HY + 0.045; head.scale.setScalar(1.15); mesh(hg, hs, 0, 0, 0, head)
  cyl(body, skin, 0.12, 0.14, 0.2, 0, 1.0, 0); neck.position.y = 1.02
  for (const s of [-1, 1]) { const e = ball(head, skin, 0.1, s * a * 0.99, -0.02, -0.01, 0.45, 1, 0.8); e.rotation.y = s * -0.4; const e2 = ball(head, lidM, 0.06, s * a * 1.07, -0.02, 0.015, 0.35, 0.9, 0.75); e2.rotation.y = s * -0.4 }
  const nz = zAt(0, -0.05); ball(head, noseM, c.nose || 0.07, 0, -0.06, nz + 0.025, 1.05, 0.9, 1)
  for (const s of [-1, 1]) ball(head, noseM, (c.nose || 0.07) * 0.55, s * (c.nose || 0.07) * 0.8, -0.075, nz + 0.005)
  const ER = c.eye || 0.115, eyes = [], irT = irisTex(c.iris), EM = M({ map: irT, emissive: 0xffffff, emissiveMap: irT, emissiveIntensity: 0.07, envMapIntensity: 0.25, userData: { kind: 'hard', rim: 0 }, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), hl = glow(0xffffff, 1.6)
  const domeG = new THREE.SphereGeometry(ER * 1.045, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)
  for (const s of [-1, 1]) {
    const x = s * (c.eyeX || 0.15), y = 0.055, g = new THREE.Group(); g.position.set(x, y, zAt(x, y) - ER * 0.68); g.rotation.y = s * 0.16; head.add(g)
    const ball_ = mesh(eyeG, EM, 0, 0, 0, g); ball_.scale.setScalar(ER); ball_.castShadow = false
    const gl = ball(g, hl, ER * 0.17, 0, 0, ER, 1, 1, 0.3, 24); gl.castShadow = gl.receiveShadow = false // the one highlight, placed by gaze()
    const up = mesh(domeG, lidM, 0, 0, 0, g), lo = mesh(domeG, lidM, 0, 0, 0, g); lo.material = lidM
    if (c.lashes) for (let i = 0; i < 4; i++) { const q = (-0.5 + i / 3) * 1.5, l = mesh(new THREE.ConeGeometry(0.009, 0.045, 8), dark, Math.sin(q) * ER * 1.08, 0.01, Math.cos(q) * ER * 1.08, up); l.rotation.set(1.2, 0, -q * 0.6) }
    const bg = new THREE.Group(); head.add(bg); const hm = hairM(c.brow)
    const bo = mesh(browG, hm, 0, 0, 0.012, bg); bo.scale.set(s, c.browS || 1, 1); bo.rotation.y = s * 0.3
    eyes.push({ g, gl, ball: ball_, up, lo, bg, s, x })
  }
  // ---- mouth, rebuilt every frame so lips, teeth and tongue follow the voice
  const mouth = { lip: mesh(new THREE.BufferGeometry(), lipM, 0, 0, 0, head), ins: mesh(new THREE.BufferGeometry(), inM, 0, 0, 0, head), teeth: mesh(new THREE.BufferGeometry(), teethM, 0, 0, 0, head), ton: mesh(new THREE.BufferGeometry(), tongueM, 0, 0, 0, head) }
  for (const k in mouth) mouth[k].castShadow = false
  const strip = (f, n, off) => { const pos = [], idx = []; const rows = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= rows; j++) { const [x, y0, y1, bulge] = f(i / n * 2 - 1); const y = mix(y0, y1, j / rows); pos.push(x, y, zAt(x, y) + off + (bulge || 0) * Math.sin(j / rows * Math.PI)) } for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const p = i * (rows + 1) + j; idx.push(p, p + rows + 1, p + 1, p + 1, p + rows + 1, p + rows + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
  inM.side = teethM.side = tongueM.side = THREE.DoubleSide
  function setMouth(open, smile, w, skew) {
    const W = 0.135 * w, cy = -0.215 + (c.mouthY || 0), yc = (u) => cy + smile * 0.075 * (u * u - 0.35) + skew * u * 0.03, hh = Math.max(0.004, open * 0.105)
    const up = (u) => yc(u) + hh * 0.55 * Math.sqrt(Math.max(0, 1 - u * u)), dn = (u) => yc(u) - hh * 1.15 * Math.sqrt(Math.max(0, 1 - u * u))
    const pts = []; for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2, u = Math.cos(q), x = u * W, y = Math.sin(q) >= 0 ? up(u) : dn(u); pts.push(V3(x, y, zAt(x, y) + 0.006)) }
    for (const k in mouth) mouth[k].geometry.dispose()
    mouth.lip.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.017 * (c.lipR || 1), 10, true)
    const show = open > 0.12; mouth.ins.visible = show; mouth.teeth.visible = show; mouth.ton.visible = open > 0.3
    if (show) { mouth.ins.geometry = strip((u) => [u * W, dn(u), up(u)], 24, 0.004); mouth.teeth.geometry = strip((u) => { const q = u * 0.86; return [q * W, Math.max(dn(q), up(q) - 0.042), up(q), 0.006] }, 24, 0.008) }
    if (open > 0.3) mouth.ton.geometry = strip((u) => { const q = u * 0.6; return [q * W, dn(q), dn(q) + hh * 0.6 * Math.sqrt(1 - u * u), 0.012] }, 16, 0.006)
  }
  // ---- hair
  const tufts = [], hairMs = (c.hair || []).map((h) => { const m = hairM(h); if (c.style === 'curls') m.userData.kind = 'curl'; return m })
  if (['messy', 'slick', 'guard'].includes(c.style)) { const cg = new THREE.SphereGeometry(1, 60, 30, 0, Math.PI * 2, 0, Math.PI * 0.53).rotateX(-0.72), q = cg.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), w = wd(y); q.setXYZ(i, q.getX(i) * a * w * 1.025, y * b * 1.025, q.getZ(i) * cz * (1 + (w - 1) * 0.5) * 1.025) } cg.computeVertexNormals(); mesh(cg, hairMs[0], 0, 0, 0, head) }
  const tuft = (th, ph, s, sweep, k = 0) => { // th: angle from the top, ph: 0 = front
    const n = V3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)), p = V3(n.x * a * 0.95, n.y * b * 0.95, n.z * cz * 0.95)
    const o = mesh(tuftG, hairMs[k % hairMs.length], p.x, p.y, p.z, head); o.scale.set(s * (c.style === 'guard' ? 0.72 : 1.1), s, s * (c.style === 'guard' ? 0.85 : 1.1))
    const d = n.clone().add(V3(...sweep)).normalize(); o.quaternion.setFromUnitVectors(UP, d); o.userData.q = o.quaternion.clone(); o.userData.k = k; tufts.push(o); return o
  }
  if (c.style === 'guard') { // ginger hair bursting out under the cap
    let k = 0
    for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) { const ph = 1.22 + (i + 0.5 * (r % 2)) / 15 * (Math.PI * 2 - 2.44); k++; tuft(1.12 + r * 0.22 + hash(k) * 0.1, ph + hash(k + 40) * 0.14, 0.17 + hash(k + 9) * 0.1, [Math.sin(ph) * 0.5, -0.75 - r * 0.2, Math.cos(ph) * 0.3 + (hash(k + 3) - 0.5) * 0.5], k) }
    for (const [ph, s, sx] of [[-1.15, 0.17, -0.7], [-0.95, 0.15, -0.6], [0.95, 0.15, 0.6], [1.15, 0.17, 0.7]]) { k++; tuft(0.86 + hash(k) * 0.06, ph, s * 0.72, [sx, -0.3, 0.2], k) }
  } else if (c.style === 'messy') {
    let k = 0; for (let r = 0; r < 5; r++) { const th = 0.1 + r * 0.36, n = [3, 8, 11, 12, 10][r]; for (let i = 0; i < n; i++) { const ph = (i + 0.5 * (r % 2)) / n * Math.PI * 2; const fr = Math.cos(ph); if (r >= 3 && fr > -0.1) continue; if (r === 2 && fr > 0.2) continue; k++; tuft(th + hash(k) * 0.1, ph + hash(k + 50) * 0.2, (r > 2 ? 0.19 : 0.24) + hash(k + 9) * 0.07, [(hash(k + 3) - 0.5) * 1.1 + 0.25, 0.25 + (r < 2 ? 0.4 : -0.2), fr > 0.4 ? 0.75 : -0.35], k) } }
  } else if (c.style === 'curls') {
    let k = 0; for (let r = 0; r < 6; r++) { const th = 0.12 + r * 0.34, n = [2, 7, 11, 13, 12, 9][r]; for (let i = 0; i < n; i++) { const ph = (i + 0.5 * (r % 2)) / n * Math.PI * 2, fr = Math.cos(ph); if (r >= 3 && fr > 0.2) continue; if (r === 2 && fr > 0.97) continue; k++; const s = 0.1 + hash(k) * 0.03, R = 1.06, t2 = th + hash(k + 7) * 0.08; const g = new THREE.Group(); g.position.set(Math.sin(t2) * Math.sin(ph) * a * R, Math.cos(t2) * b * R + 0.02, Math.sin(t2) * Math.cos(ph) * cz * R); head.add(g); g.lookAt(g.position.clone().multiplyScalar(2)); const m = hairMs[k % hairMs.length]; mesh(new THREE.TorusGeometry(s * 0.62, s * 0.45, 12, 20), m, 0, 0, 0, g); ball(g, m, s * 0.48, 0, 0, s * 0.18) } }
    const bun = new THREE.Group(); bun.position.set(0, 0.5, -0.12); head.add(bun); for (let i = 0; i < 7; i++) { const q = i / 7 * 6.283; ball(bun, hairMs[i % hairMs.length], 0.085, Math.cos(q) * 0.09, 0, Math.sin(q) * 0.09) } ball(bun, hairMs[0], 0.1, 0, 0.06, 0)
  } else if (c.style === 'slick') {
    let k = 0; for (let r = 0; r < 4; r++) { const n = [3, 8, 10, 10][r], th = 0.08 + r * 0.33; for (let i = 0; i < n; i++) { const ph = (i + 0.5 * (r % 2)) / n * 6.283, fr = Math.cos(ph); if (r === 3 && fr > -0.2) continue; k++; tuft(th, ph, 0.3, [0, -0.35, -1.5], k) } }
  } else if (c.style === 'sides') { let k = 0; for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { k++; tuft(1.35 + r * 0.25, s * (1.5 + i * 0.36), 0.2, [0, -1.1, -0.4], k) } }
  if (c.tache) { const hm = hairM(c.brow); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (0.03 + i * 0.035), y = -0.148 - i * i * 0.0028; const o = mesh(tuftG, hm, x, y, zAt(x, y) + 0.005, head); o.scale.set(0.15, 0.15, 0.17); o.rotation.set(0.5, 0, -s * (2.5 - i * 0.2)) } }
  // ---- body
  const cM = {}
  const T = [[0.05, 0.4], [0.24, 0.42], [0.285, 0.55], [0.27, 0.72], [0.25, 0.88], [0.17, 0.985], [0.1, 1.02]].map(([r, y]) => [r * fat, y])
  const puff = (k) => T.slice(1).map(([r, y]) => [r + k, y + k * 0.2])
  let upM, foM, thM, shM
  { // Pim's museum uniform
    const s1 = cloth(c.cloth), s2 = cloth(c.pants), br = M({ color: 0x1a1210, roughness: 0.4, clearcoat: 0.6 }), must = cloth(0xf0b429)
    latheTorso(T, s1, body); latheTorso([[0.3, 0.4], [0.3, 0.46], [0.27, 0.58]].map(([r, y]) => [r * fat, y]), s1, body, 0.86).material.side = THREE.DoubleSide; ball(body, s2, 0.25 * fat, 0, 0.45, 0, 1.06, 0.62, 0.86)
    const bt = mesh(new THREE.TorusGeometry(0.274 * fat, 0.026, 10, 48), br, 0, 0.6, 0, body); bt.rotation.x = Math.PI / 2; bt.scale.set(1, 0.84, 1.4); rbox(body, gold, 0.1, 0.075, 0.03, 0, 0.6, 0.24 * fat, 0.012)
    rbox(body, must, 0.012, 0.36, 0.012, 0, 0.8, 0.224 * fat, 0.004).rotation.x = -0.1
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ball(body, gold, 0.02, s * 0.075, 0.69 + i * 0.085, (0.232 - i * 0.012) * fat, 1, 1, 0.6, 14)
    for (const s of [-1, 1]) { rbox(body, must, 0.12, 0.028, 0.14, s * 0.235 * fat, 0.965, 0, 0.012).rotation.z = -s * 0.35; for (let i = 0; i < 6; i++) ball(body, gold, 0.013, s * (0.285 + 0.01 * Math.sin(i)) * fat, 0.925, -0.06 + i * 0.024, 1, 1.6, 1, 8) }
    for (const s of [-1, 1]) { const w = ball(body, must, 0.07, s * 0.062, 0.985, 0.2, 1, 0.72, 0.5); w.rotation.z = s * 0.25 } ball(body, must, 0.03, 0, 0.985, 0.225)
    const bd = rbox(body, gold, 0.09, 0.055, 0.015, 0.16 * fat, 0.85, 0.165 * fat, 0.006); bd.rotation.set(-0.15, 0.6, 0)
    upM = foM = s1; thM = shM = s2
  }
  // ---- limbs
  const arms = [], legs = [], sw = 0.25 * (fat * 0.6 + 0.4)
  for (const s of [-1, 1]) {
    const up = new THREE.Group(), fo = new THREE.Group(), h = makeHand(skin, s); body.add(up, fo, h)
    if (cM.short) { mesh(seg(0.07, 0.062, U1), skin, 0, 0, 0, up); const sl = cyl(up, upM, 0.118, 0.1, 0.23, 0, 0.1, 0, 24); const cf = mesh(new THREE.TorusGeometry(0.117, 0.014, 10, 28), cloth(0xffcf33), 0, 0.212, 0, up); cf.rotation.x = Math.PI / 2; ball(up, upM, 0.108, 0, 0, 0) ; mesh(seg(0.062, 0.052, U2), skin, 0, 0, 0, fo); if (s > 0) { const w = mesh(new THREE.TorusGeometry(0.058, 0.014, 10, 24), gold, 0, 0.21, 0, fo); w.rotation.x = Math.PI / 2 } }
    else { mesh(seg(0.098 * (fat * 0.5 + 0.5), 0.08, U1), upM, 0, 0, 0, up); mesh(seg(0.08, 0.072, U2 - 0.03), foM, 0, 0, 0, fo); const cf = mesh(new THREE.TorusGeometry(0.066, 0.02, 10, 24), cloth(0xf0b429), 0, U2 - 0.005, 0, fo); cf.rotation.x = Math.PI / 2 }
    arms.push({ s, up, fo, h })
    const th = new THREE.Group(), sh = new THREE.Group(), ft = new THREE.Group(); body.add(th, sh); root.add(ft)
    if (cM.short) { mesh(seg(0.085, 0.075, L1), skin, 0, 0, 0, th); const q = cyl(th, thM, 0.132, 0.118, 0.22, 0, 0.09, 0, 24); const cf = mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 28), cloth(0xd98a10), 0, 0.2, 0, th); cf.rotation.x = Math.PI / 2; mesh(seg(0.075, 0.06, L2), skin, 0, 0, 0, sh) }
    else { mesh(seg(0.12, 0.095, L1), thM, 0, 0, 0, th); mesh(seg(0.095, 0.085, L2), shM, 0, 0, 0, sh) }
    const rub = M({ color: 0xe8202a, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 }); rbox(ft, cloth(0xfff2dc), 0.2, 0.055, 0.36, 0, 0.0275, 0.06, 0.026)
    const sq = new THREE.Group(); ft.add(sq); ball(sq, rub, 0.115, 0, 0.085, 0.13, 0.95, 0.78, 1.15); ball(sq, rub, 0.095, 0, 0.09, -0.02, 0.95, 1, 1); for (let i = 0; i < 3; i++) rbox(sq, cloth(0xffffff), 0.1, 0.014, 0.018, 0, 0.165 - i * 0.004, 0.05 + i * 0.04, 0.006); ft.userData.sq = sq
    legs.push({ s, th, sh, ft })
  }
  // ---- things on the head
  const ex = {}
  { // a cap one size too big
    const h = new THREE.Group(); h.position.set(0, 0.17, -0.01); h.rotation.set(-0.13, 0, 0.06); head.add(h); ex.hat = h; ex.hat0 = h.position.clone()
    const n = cloth(c.cloth), bk = M({ userData: { kind: 'hard', rim: 0.2 }, color: 0x120c10, roughness: 0.18, clearcoat: 1 })
    mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0.445, 0], [0.45, 0.1], [0.47, 0.2], [0.455, 0.27], [0.3, 0.315], [0.001, 0.32]].map((p) => new THREE.Vector2(...p))).getPoints(30), 48), n, 0, 0, 0, h).material.side = THREE.DoubleSide
    h.scale.setScalar(0.9); cyl(h, cloth(0x7a1c34, { emissive: 0x5a1024, emissiveIntensity: 0.55 }), 0.44, 0.44, 0.02, 0, 0.012, 0, 48) // lining: closes the cap from below
    cyl(h, bk, 0.457, 0.452, 0.07, 0, 0.045, 0, 48); for (const y of [0.012, 0.085]) { const o = mesh(new THREE.TorusGeometry(0.458, 0.009, 8, 64), gold, 0, y, 0, h); o.rotation.x = Math.PI / 2 }
    { // short visor that hangs down from the band: tipped back it is seen edge-on, never as a black disc
      const NU = 48, NV = 8, pos = [], idx = [], A = 1.2, edge = []
      for (let i = 0; i <= NU; i++) { const q = (i / NU * 2 - 1) * A, L = 0.15 * Math.sqrt(Math.max(0.001, 1 - (q / A) ** 2)); for (let j = 0; j <= NV; j++) { const v = j / NV, r = 0.452 + L * v * 0.8, y = 0.02 - L * (0.45 * v + 0.35 * v * v); pos.push(Math.sin(q) * r, y, Math.cos(q) * r); if (j === NV) edge.push(V3(Math.sin(q) * r, y, Math.cos(q) * r)) } }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j; idx.push(a, a + 1, a + NV + 1, a + 1, a + NV + 2, a + NV + 1) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const vm = bk.clone(); vm.side = THREE.DoubleSide; mesh(g, vm, 0, 0, 0, h); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 60, 0.01, 8), gold, 0, 0, 0, h)
    }
    const bd = new THREE.Group(); bd.position.set(0, 0.175, 0.468); bd.scale.setScalar(1.15); h.add(bd); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? 0.045 : 0.1; st[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r) } mesh(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), gold, 0, 0, 0, bd)
  }
  const P = { root, body, neck, head, skin, ex, arms, legs, tufts, zAt }
  P.pose = (o = {}) => {
    const e = { lean: [0, 0, 0], y: 0, head: [0, 0, 0], look: [0, 0], lid: 0.12, low: 0, blink: 0, brow: 0, tilt: 0, asym: 0, open: 0, smile: 0.3, w: 1, skew: 0, squash: 0, wind: 0, t: 0, shades: 0, eyes: 1, pupil: 1, stretch: 0, feet: null, L: null, R: null, ...o }
    body.position.set(0, e.y, 0); body.rotation.set(...e.lean); body.scale.set(1 + e.squash * 0.5, 1 - e.squash, 1 + e.squash * 0.5)
    neck.rotation.set(e.head[0], e.head[1], e.head[2])
    head.scale.set(1.15 * (1 - e.stretch * 0.35), 1.15 * (1 + e.stretch), 1.15); head.position.y = HY + 0.045 + e.stretch * 0.42
    EM.map.repeat.y = e.pupil; EM.map.offset.y = 1 - e.pupil // pupil > 1 = smaller iris, more white
    for (const q of eyes) { q.g.scale.setScalar(e.eyes); q.g.position.x = q.x + q.s * (e.eyes - 1) * 0.1
      const l = Math.max(e.lid, e.blink); q.up.rotation.set(mix(-0.95, 1.3, l), 0, -q.s * e.tilt * 0.25); q.lo.rotation.set(Math.PI + mix(0.75, 0.0, e.low), 0, 0); q.lo.scale.setScalar(0.985)
      const er = ER * e.eyes, by = 0.055 + er * 0.98 + 0.03 + e.brow * 0.014 + q.s * e.asym * 0.03; q.bg.position.set(q.x * 1.08, by, q.g.position.z + er * 0.62); q.bg.rotation.z = -q.s * e.tilt * 0.3 // rests on top of its own eye, so a low camera still sees it
    }
    setMouth(e.open, e.smile, e.w, e.skew); P.look = e.look
    for (const o2 of tufts) { const k = o2.userData.k; o2.quaternion.copy(o2.userData.q); if (e.wind) { const f = Math.sin(e.t * 23 + k * 1.7) * 0.16 * e.wind; o2.rotateX(f); o2.rotateZ(Math.sin(e.t * 17 + k) * 0.1 * e.wind) } }
    if (ex.shades) { const s = e.shades; ex.shades.position.set(0, mix(0.35, 0.06, s), mix(0.315, zAt(0, 0.05) + 0.085, s)); ex.shades.rotation.x = mix(-0.6, 0.03, s) }
    const def = { L: { p: [0.37, 0.52, 0.08] }, R: { p: [-0.37, 0.52, 0.08] } }
    for (const q of arms) {
      const h = (q.s > 0 ? e.L : e.R) || def[q.s > 0 ? 'L' : 'R'], A = V3(q.s * sw, 0.9, 0)
      const [el, en] = ik(A, V3(...h.p), U1, U2, V3(...(h.pole || [q.s * 0.7, -0.8, -0.4])))
      aim(q.up, A, el); aim(q.fo, el, en); q.h.position.copy(en)
      const d = h.dir ? V3(...h.dir).normalize() : en.clone().sub(el).normalize(), pm = V3(...(h.palm || [-q.s, 0, 0])); pm.addScaledVector(d, -pm.dot(d)).normalize()
      q.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(pm), d, pm)); q.h.curl(h.curl ?? 0.35, h.point)
    }
    for (const q of legs) {
      const f = (e.feet && e.feet[q.s > 0 ? 0 : 1]) || [q.s * 0.14, 0, 0.0, 0], A = V3(q.s * 0.13, 0.46, 0), T2 = V3(f[0], f[1] + 0.1, f[2]); T2.y -= e.y
      const [k, en] = ik(A, T2, L1, L2, V3(q.s * 0.25, 0.2, 1)); aim(q.th, A, k); aim(q.sh, k, en); q.ft.position.set(en.x, en.y - 0.1 + e.y, en.z); q.ft.rotation.set(f[4] || 0, f[3] ?? q.s * 0.25, 0)
      if (e.lean[0] || e.lean[1] || e.lean[2]) { /* feet stay planted, the hips move a little */ }
    }
  }
  // both eyes turn to ONE point (world), so they can never drift apart. Call after the camera is set.
  // at: world point or null (= use look), k: 0..1 how much of `at`, kd: direction to the key light (world)
  const ZF = V3(0, 0, 1), qi = new THREE.Quaternion(), qh = new THREE.Quaternion(), mid = V3(0, 0.055, 0.3)
  P.gaze = (at, k, camera, kd) => {
    root.updateMatrixWorld(true); head.getWorldQuaternion(qh).invert()
    const yaw0 = P.look[0] * 0.6, pit0 = P.look[1] * 0.6; let yaw = yaw0, pit = pit0, dist = 1.6
    if (at) { const d = head.worldToLocal(at.clone()).sub(mid); yaw = mix(yaw0, cl(Math.atan2(d.x, d.z), -0.62, 0.62), k); pit = mix(pit0, cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.4, 0.42), k); dist = Math.max(1.6, d.length()) }
    const T = V3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(dist).add(mid)
    const cx = V3().setFromMatrixColumn(camera.matrixWorld, 0), cy = V3().setFromMatrixColumn(camera.matrixWorld, 1), side = kd.dot(cx) >= 0 ? 1 : -1
    const off = cx.multiplyScalar(0.2 * side).addScaledVector(cy, 0.24).applyQuaternion(qh)
    for (const q of eyes) {
      qi.copy(q.g.quaternion).invert(); const d = T.clone().sub(q.g.position).normalize(); q.ball.quaternion.setFromUnitVectors(ZF, d.clone().applyQuaternion(qi))
      const h = d.add(off).normalize().applyQuaternion(qi); q.gl.position.copy(h).multiplyScalar(ER * 0.985); q.gl.quaternion.setFromUnitVectors(ZF, h)
    }
  }
  finish(root)
  P.facePos = (v = V3()) => head.localToWorld(v.set(0, 0, 0.36))
  return P
}
export const cast = () => ({
  pim: person({ style: 'guard', cloth: 0x8c1f38, pants: 0x3a4468, freck: 0.75, skin: 0xf4b08a, lip: 0xc4685a, hair: [0xc8501c, 0xdd6a26, 0xb34416], brow: 0x86300e, iris: ['#6fd0e8', '#1f6f8c'], nose: 0.088, jaw: -0.06, headW: 0.98, eye: 0.1105, eyeX: 0.152, fat: 0.95, browS: 1.1 }),
})
