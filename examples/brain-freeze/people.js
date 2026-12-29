// cartoon people: big heads, modelled faces, arms and legs that reach.
// const P = person({ out: 'tee', shirt, trim, pants, stripe, style: 'messy'|'curls'|'slick'|'sides', hair: [..], brow, skin, lip, iris: [light, dark], nose, eye, jaw, fat, freck })
// P.root goes in the scene, P.pose({ lean, head, look, lid, blink, brow, tilt, open, smile, w, squash, L: { p, dir, palm, curl, point }, R }) acts, P.facePos() = focus point
import { finish } from './skin.js'
import { THREE, V3, cl, mix, ss, hash, rng, tex, grey, speck, M, mesh, rbox, ball, cyl, tube, rboxG, extrudeX, glow, plateG } from './lib.js'
const UP = V3(0, 1, 0)
const weave = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y) / 8 % 2 ? '#c4c4c4' : '#6e6e6e'; g.fillRect(x + 1, y + 1, 6, 6) } speck(g, w, h, r, 900, 0.25) }, { data: true, rep: [7, 7] })
const pores = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 5000, 0.18, 3) }, { data: true, rep: [3, 3] })
export const cloth = (c, o = {}) => M({ color: c, roughness: 0.86, bumpMap: weave, bumpScale: 2.0, userData: { kind: 'cloth' }, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5), ...o })
const gold = M({ color: 0xffc23a, metalness: 0.75, roughness: 0.24 }), dark = M({ color: 0x14131c, roughness: 0.35, clearcoat: 1 })
const teethM = M({ userData: { kind: 'none' }, color: 0xfffdf2, roughness: 0.25, clearcoat: 1 }), tongueM = M({ userData: { kind: 'none' }, color: 0xe8566e, roughness: 0.4, clearcoat: 0.6 }), inM = M({ userData: { kind: 'none' }, color: 0x3d0a18, roughness: 0.7 })
export const aloha = tex(1024, 512, (g, w, h, r) => {
  g.fillStyle = '#08a7a0'; g.fillRect(0, 0, w, h)
  const leaf = (x, y, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * 0.32); g.beginPath(); g.ellipse(0, -38, 8, 40, 0, 0, 7); g.fill(); g.restore() } g.restore() }
  const fl = (x, y, s, c) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.2566 + x); g.fillStyle = c; g.beginPath(); g.ellipse(0, -s * 0.62, s * 0.42, s * 0.6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,80,60,.5)'; g.beginPath(); g.ellipse(0, -s * 0.35, s * 0.13, s * 0.35, 0, 0, 7); g.fill(); g.restore() } g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill() }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 128 + (j % 2) * 64, y = j * 128 + 40; leaf(x + 60, y + 50, i * 2.1 + j, '#05736f'); leaf(x + 74, y + 30, i + j * 3, '#37d6b8') }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 128 + (j % 2) * 64 + 10, y = j * 128 + 64; fl(x, y, 44, (i + j) % 3 ? '#fff3df' : '#ffcf33') }
  speck(g, w, h, r, 6000, 0.08)
}, { seed: 3 })
const knit = tex(256, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.strokeStyle = '#eee'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + 16, y + 26); g.lineTo(x + 28, y + 4); g.stroke() } }, { data: true, rep: [9, 6] })

const strand = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const q = Math.floor(r() * 255); g.fillStyle = `rgba(${q},${q},${q},.5)`; g.fillRect(r() * w, 0, 1 + r() * 6, h) } }, { data: true, rep: [2, 1] })
const hairM = (c) => M({ color: c, roughness: 0.5, bumpMap: strand, bumpScale: 4, userData: { kind: 'hair' }, clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.3 })
const browG = (() => { const g = new THREE.SphereGeometry(1, 28, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 - 0.35 * ss(-0.2, 1, x); p.setXYZ(i, x * 0.115, p.getY(i) * 0.036 * k - x * x * 0.03, p.getZ(i) * 0.035 * k - x * x * 0.03) } g.computeVertexNormals(); return g })()
const tuftG = (() => { // a fat curved lock of hair, root at 0, tip along +y bending to +z
  const g = new THREE.SphereGeometry(1, 28, 24); const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = (p.getY(i) + 1) / 2, z = p.getZ(i); const r = y < 0.35 ? 1 : 1 - ((y - 0.35) / 0.65) ** 1.6 * 0.75; p.setXYZ(i, x * r * 0.34, y, z * r * 0.26 + y * y * 0.42) }
  g.computeVertexNormals(); return g
})()
const eyeG = new THREE.SphereGeometry(1, 40, 40).rotateX(Math.PI / 2)
const irisTex = (c) => tex(256, 512, (g, w, h, r) => { // v=1 (top of canvas) is the pole = centre of the iris
  g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h)
  const R = h * 0.2; const gr = g.createLinearGradient(0, 0, 0, R); gr.addColorStop(0, c[0]); gr.addColorStop(0.75, c[1]); gr.addColorStop(1, '#1a1020'); g.fillStyle = gr; g.fillRect(0, 0, w, R)
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.25})`; const x = r() * w; g.beginPath(); g.moveTo(x, R * 0.5); g.lineTo(x, R * 0.9); g.stroke() }
  g.fillStyle = '#08060c'; g.fillRect(0, 0, w, h * 0.1)
})
const seg = (r0, r1, L) => { const pts = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r0 + 1e-4, Math.sin(a) * r0)) } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, L + Math.sin(a) * r1)) } return new THREE.LatheGeometry(pts, 20) }
const aim = (o, a, b) => { o.position.copy(a); o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()) }
function ik(a, b, l1, l2, pole) {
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
const latheTorso = (pts, m, parent, zs = 0.82, a = 0, len = Math.PI * 2) => { const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))); const o = mesh(new THREE.LatheGeometry(c.getPoints(30), 48, a, len), m, 0, 0, 0, parent); o.scale.z = zs; return o }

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
  head.position.y = HY; mesh(hg, hs, 0, 0, 0, head)
  cyl(body, skin, 0.12, 0.14, 0.2, 0, 1.0, 0); neck.position.y = 1.02
  for (const s of [-1, 1]) { const e = ball(head, skin, 0.1, s * a * 0.99, -0.02, -0.01, 0.45, 1, 0.8); e.rotation.y = s * -0.4; const e2 = ball(head, lidM, 0.06, s * a * 1.07, -0.02, 0.015, 0.35, 0.9, 0.75); e2.rotation.y = s * -0.4 }
  const nz = zAt(0, -0.05); ball(head, noseM, c.nose || 0.07, 0, -0.06, nz + 0.025, 1.05, 0.9, 1)
  for (const s of [-1, 1]) ball(head, noseM, (c.nose || 0.07) * 0.55, s * (c.nose || 0.07) * 0.8, -0.075, nz + 0.005)
  const ER = c.eye || 0.115, eyes = [], EM = M({ map: irisTex(c.iris), userData: { kind: 'hard', rim: 0 }, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), hl = glow(0xffffff, 1.15)
  const domeG = new THREE.SphereGeometry(ER * 1.09, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)
  for (const s of [-1, 1]) {
    const x = s * (c.eyeX || 0.15), y = 0.055, g = new THREE.Group(); g.position.set(x, y, zAt(x, y) - ER * 0.42); g.rotation.y = s * 0.16; head.add(g)
    const ball_ = mesh(eyeG, EM, 0, 0, 0, g); ball_.scale.setScalar(ER); ball_.castShadow = false
    ball(g, hl, ER * 0.17, -ER * 0.26, ER * 0.36, ER * 0.9, 1, 1, 0.4, 12).castShadow = false; ball(g, hl, ER * 0.08, ER * 0.25, -ER * 0.2, ER * 0.94, 1, 1, 0.4, 10).castShadow = false
    const up = mesh(domeG, lidM, 0, 0, 0, g), lo = mesh(domeG, lidM, 0, 0, 0, g); lo.material = lidM
    if (c.lashes) for (let i = 0; i < 4; i++) { const q = (-0.5 + i / 3) * 1.5, l = mesh(new THREE.ConeGeometry(0.009, 0.045, 8), dark, Math.sin(q) * ER * 1.08, 0.01, Math.cos(q) * ER * 1.08, up); l.rotation.set(1.2, 0, -q * 0.6) }
    const bg = new THREE.Group(); head.add(bg); const hm = hairM(c.brow)
    const bo = mesh(browG, hm, 0, 0, 0.012, bg); bo.scale.set(s, c.browS || 1, 1); bo.rotation.y = s * 0.3
    eyes.push({ g, ball: ball_, up, lo, bg, s, x })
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
  if (['messy', 'slick'].includes(c.style)) { const cg = new THREE.SphereGeometry(1, 60, 30, 0, Math.PI * 2, 0, Math.PI * 0.53).rotateX(-0.72), q = cg.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), w = wd(y); q.setXYZ(i, q.getX(i) * a * w * 1.025, y * b * 1.025, q.getZ(i) * cz * (1 + (w - 1) * 0.5) * 1.025) } cg.computeVertexNormals(); mesh(cg, hairMs[0], 0, 0, 0, head) }
  const tuft = (th, ph, s, sweep, k = 0) => { // th: angle from the top, ph: 0 = front
    const n = V3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)), p = V3(n.x * a * 0.95, n.y * b * 0.95, n.z * cz * 0.95)
    const o = mesh(tuftG, hairMs[k % hairMs.length], p.x, p.y, p.z, head); o.scale.set(s * 1.1, s, s * 1.1)
    const d = n.clone().add(V3(...sweep)).normalize(); o.quaternion.setFromUnitVectors(UP, d); o.userData.q = o.quaternion.clone(); o.userData.k = k; tufts.push(o); return o
  }
  if (c.style === 'messy') {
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
  if (c.out === 'benny') {
    latheTorso(T, cloth(0xfff8ec), body)
    for (let i = 0; i < 3; i++) { const o = mesh(new THREE.TorusGeometry(0.27 + i * 0.0, 0.004, 6, 60), cloth(0xe6dccb), 0, 0.6 + i * 0.1, 0, body); o.rotation.x = Math.PI / 2; o.scale.y = 0.84 }
    const sh = M({ map: aloha, roughness: 0.84, bumpMap: weave, bumpScale: 1.6, userData: { kind: 'cloth' }, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color(0x9fffe8) }); aloha.repeat.set(1, 0.5)
    const PS = [[0.335, 0.37], [0.325, 0.5], [0.31, 0.7], [0.29, 0.87], [0.2, 0.99], [0.15, 1.03]]; latheTorso(PS, sh, body, 0.84, 0.5, Math.PI * 2 - 1.0)
    const trim = cloth(0xffcf33); for (const s of [-1, 1]) { tube(body, trim, PS.map(([r, y]) => [s * Math.sin(0.5) * (r + 0.005), y, Math.cos(0.5) * (r + 0.005) * 0.84]), 0.014, 24) }
    const hem = []; for (let i = 0; i <= 30; i++) { const q = 0.5 + i / 30 * (Math.PI * 2 - 1); hem.push([Math.sin(q) * 0.337, 0.37, Math.cos(q) * 0.337 * 0.84]) } tube(body, trim, hem, 0.014, 60)
    for (const s of [-1, 1]) { const q = new THREE.Shape([[0, 0], [0.17, 0.03], [0.13, -0.13], [0.04, -0.17]].map((p) => new THREE.Vector2(...p))); const o = mesh(new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), cloth(0x0bbdb2), s * 0.035, 1.01, 0.19, body); o.scale.x = s; o.rotation.set(-0.5, s * 0.35, 0) ; o.material.side = THREE.DoubleSide }
    const ch = []; for (let i = 0; i <= 20; i++) { const q = i / 20 * Math.PI; ch.push([Math.cos(q) * 0.15, 1.0 - Math.sin(q) * 0.21, 0.14 + Math.sin(q) * 0.11]) }
    for (let i = 0; i < 23; i++) { const p = new THREE.CatmullRomCurve3(ch.map((e) => V3(...e))).getPoint(i / 22), o = mesh(new THREE.TorusGeometry(0.018, 0.007, 8, 12), gold, p.x, p.y, p.z, body); o.rotation.set(0, i % 2 ? 1.2 : 0, i * 0.3) } const md = cyl(body, gold, 0.045, 0.045, 0.02, 0, 0.765, 0.262, 24); md.rotation.x = Math.PI / 2
    const sho = cloth(0xf2a51f); upM = sh; foM = null; thM = sho; shM = skin; ball(body, sho, 0.25, 0, 0.47, 0, 1.06, 0.6, 0.86); cM.short = true
    { const pk = new THREE.Group(); pk.position.set(0.2, 0.735, 0.203); pk.rotation.set(-0.05, 0.78, 0); body.add(pk); rbox(pk, cloth(0x0bb3a8), 0.12, 0.12, 0.014, 0, 0, 0, 0.006); rbox(pk, trim, 0.126, 0.022, 0.02, 0, 0.056, 0, 0.006); const sm = cloth(0xfff4d8); for (let i = 0; i < 7; i++) { rbox(pk, sm, 0.009, 0.004, 0.006, -0.045 + i * 0.015, -0.05, 0.008, 0.001); for (const q of [-1, 1]) if (i < 6) rbox(pk, sm, 0.004, 0.009, 0.006, q * 0.05, -0.04 + i * 0.015, 0.008, 0.001) } }
    const bt = mesh(new THREE.TorusGeometry(0.262, 0.022, 10, 48), cloth(0xd9463c), 0, 0.52, 0, body); bt.rotation.x = Math.PI / 2; bt.scale.y = 0.86; 
  } else if (c.out === 'tee') { // plain T-shirt, trousers, sneakers: { shirt, trim, pants }
    const s1 = cloth(c.shirt || 0x2f7bff), tr = cloth(c.trim || 0xffffff); latheTorso(T, s1, body); latheTorso(puff(0.012), s1, body); ball(body, cloth(c.pants || 0x2a3350), 0.262 * fat, 0, 0.455, 0, 1.06, 0.62, 0.88)
    const nk = mesh(new THREE.TorusGeometry(0.128, 0.017, 10, 40), tr, 0, 1.0, 0.004, body); nk.rotation.x = Math.PI / 2 - 0.12; nk.scale.y = 0.95
    if (c.stripe) for (const y of [0.66, 0.735]) { const o = mesh(new THREE.TorusGeometry(0.287 * fat, 0.017, 8, 60), tr, 0, y, 0, body); o.rotation.x = Math.PI / 2; o.scale.set(1, 0.83, 1.4) }
    upM = s1; foM = null; thM = cloth(c.pants || 0x2a3350); shM = skin; cM.short = true
  } else if (c.out === 'suit') {
    const s1 = cloth(c.cloth); latheTorso(T, s1, body); latheTorso(T.slice(2).map(([r, y]) => [r * 0.99 + 0.004, y]), cloth(0x1b1426), body, 0.86, -0.36, 0.72)
    for (const s of [-1, 1]) { const q = new THREE.Shape([[0, 0], [0.15, 0.05], [0.2, -0.08], [0.15, -0.1], [0.0, -0.4]].map((p) => new THREE.Vector2(...p))); const o = mesh(new THREE.ExtrudeGeometry(q, { depth: 0.015, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), cloth(c.cloth2), s * 0.03, 0.98, 0.21 * fat, body); o.scale.x = s; o.rotation.set(-0.17, s * 0.3, 0); o.material.side = THREE.DoubleSide }
    const tie = rbox(body, cloth(0xff4f8b), 0.07, 0.3, 0.03, 0, 0.8, 0.245 * fat, 0.012); tie.rotation.x = -0.1; upM = foM = thM = shM = s1; ball(body, s1, 0.25 * fat, 0, 0.47, 0, 1.06, 0.6, 0.86)
  } else if (c.out === 'cop') {
    const s1 = cloth(0x23459c), s2 = cloth(0x141d42); latheTorso(T, s1, body); ball(body, s2, 0.25 * fat, 0, 0.47, 0, 1.06, 0.62, 0.86)
    const bt = mesh(new THREE.TorusGeometry(0.28 * fat, 0.03, 10, 48), M({ color: 0x15110f, roughness: 0.4, clearcoat: 0.6 }), 0, 0.555, 0, body); bt.rotation.x = Math.PI / 2; bt.scale.set(1, 0.85, 1.3); rbox(body, gold, 0.1, 0.08, 0.03, 0, 0.555, 0.247 * fat, 0.015); for (const x of [-0.17, 0.17]) rbox(body, M({ color: 0x15110f, roughness: 0.5 }), 0.08, 0.1, 0.06, x * fat, 0.54, 0.2 * fat)
    for (const s of [-1, 1]) { const q = new THREE.Shape([[0, 0], [0.16, 0.04], [0.12, -0.11], [0.03, -0.1]].map((p) => new THREE.Vector2(...p))); const o = mesh(new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }), cloth(0x2f5abf), s * 0.02, 1.0, 0.2 * fat, body); o.scale.x = s; o.rotation.set(-0.45, s * 0.35, 0); o.material.side = THREE.DoubleSide; rbox(body, s2, 0.1, 0.03, 0.13, s * 0.26 * fat, 0.955, 0, 0.012) ; const pk = rbox(body, cloth(0x1c3a86), 0.12, 0.11, 0.02, s * 0.13 * fat, 0.79, 0.215 * fat, 0.01); pk.rotation.set(-0.08, s * 0.45, 0) }
    rbox(body, s2, 0.06, 0.26, 0.02, 0, 0.83, 0.222 * fat, 0.01); for (let i = 0; i < 4; i++) ball(body, gold, 0.013, 0, 0.64 + i * 0.05, 0.245 * fat)
    const bd = new THREE.Group(); bd.position.set(0.13 * fat, 0.88, 0.2 * fat); bd.rotation.set(-0.25, 0.45, 0); body.add(bd); mango(bd, 0.05); upM = foM = s1; thM = shM = s2
  } else {
    const s1 = M({ color: 0xff6f9c, roughness: 0.95, bumpMap: knit, bumpScale: 5, userData: { kind: 'cloth' }, sheen: 1, sheenColor: new THREE.Color(0xffd0e0) }), s2 = cloth(0x7a4fb5); latheTorso(T, cloth(0xfff1da), body); latheTorso(puff(0.02), s1, body, 0.84, 0.3, Math.PI * 2 - 0.6).material.side = THREE.DoubleSide
    latheTorso([[0.38, 0.2], [0.36, 0.28], [0.31, 0.42], [0.24, 0.56]], s2, body, 0.92).material.side = THREE.DoubleSide
    for (let i = 0; i < 4; i++) ball(body, gold, 0.018, 0.1, 0.62 + i * 0.08, 0.24)
    for (let i = 0; i < 19; i++) { const q = (i / 18 - 0.5) * 2.7; ball(body, M({ color: 0xfff6ea, roughness: 0.15, clearcoat: 1, sheen: 1 }), 0.027, Math.sin(q) * 0.17, 0.985 - Math.cos(q) * 0.05, Math.cos(q) * 0.2 + 0.01, 1, 1, 1, 14) }
    upM = foM = s1; thM = skin; shM = cloth(0xcfe7ff)
  }
  // ---- limbs
  const arms = [], legs = [], sw = 0.25 * (fat * 0.6 + 0.4)
  for (const s of [-1, 1]) {
    const up = new THREE.Group(), fo = new THREE.Group(), h = makeHand(skin, s); body.add(up, fo, h)
    if (cM.short) { mesh(seg(0.07, 0.062, U1), skin, 0, 0, 0, up); const sl = cyl(up, upM, 0.118, 0.1, 0.23, 0, 0.1, 0, 24); const cf = mesh(new THREE.TorusGeometry(0.117, 0.014, 10, 28), cloth(c.trim || 0xffcf33), 0, 0.212, 0, up); cf.rotation.x = Math.PI / 2; ball(up, upM, 0.108, 0, 0, 0) ; mesh(seg(0.062, 0.052, U2), skin, 0, 0, 0, fo); if (s > 0 && c.out === 'benny') { const w = mesh(new THREE.TorusGeometry(0.058, 0.014, 10, 24), gold, 0, 0.21, 0, fo); w.rotation.x = Math.PI / 2 } }
    else { mesh(seg(0.098 * (fat * 0.5 + 0.5), 0.08, U1), upM, 0, 0, 0, up); mesh(seg(0.08, 0.072, U2 - 0.03), foM, 0, 0, 0, fo); const cf = mesh(new THREE.TorusGeometry(0.066, 0.02, 10, 24), c.out === 'suit' ? cloth(0xfff4e6) : foM, 0, U2 - 0.005, 0, fo); cf.rotation.x = Math.PI / 2 }
    arms.push({ s, up, fo, h })
    const th = new THREE.Group(), sh = new THREE.Group(), ft = new THREE.Group(); body.add(th, sh); root.add(ft)
    if (cM.short) { mesh(seg(0.085, 0.075, L1), skin, 0, 0, 0, th); const q = cyl(th, thM, 0.132, 0.118, 0.22, 0, 0.09, 0, 24); const cf = mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 28), cloth(c.pants || 0xd98a10), 0, 0.2, 0, th); cf.rotation.x = Math.PI / 2; mesh(seg(0.075, 0.06, L2), skin, 0, 0, 0, sh) }
    else { mesh(seg(0.12, 0.095, L1), thM, 0, 0, 0, th); mesh(seg(0.095, 0.085, L2), shM, 0, 0, 0, sh) }
    const shoe = c.out === 'benny' ? 0xff5a4a : c.out === 'gran' ? 0x8a3d6a : 0x17131a; const so = rbox(ft, cloth(c.out === 'benny' ? 0xfff4e0 : 0x2a2026), 0.17, 0.05, 0.31, 0, 0.025, 0.05, 0.024); so.castShadow = true
    ball(ft, M({ color: shoe, roughness: 0.4, clearcoat: 0.7 }), 0.09, 0, 0.075, 0.1, 0.92, 0.75, 1.25); ball(ft, M({ color: shoe, roughness: 0.4, clearcoat: 0.7 }), 0.085, 0, 0.08, -0.02, 0.9, 0.95, 1); for (let i = 0; i < 3; i++) rbox(ft, cloth(0xffffff), 0.08, 0.012, 0.016, 0, 0.135 - i * 0.008, 0.06 + i * 0.035, 0.005)
    legs.push({ s, th, sh, ft })
  }
  // ---- things on the head
  const ex = {}
  if (c.out === 'benny') { // sunglasses, up in the hair or down on the nose
    const g = new THREE.Group(); head.add(g); const lens = M({ color: 0x1b0f2a, roughness: 0.05, clearcoat: 1, metalness: 0.5 }), fr = M({ color: 0xff3d6e, roughness: 0.25, clearcoat: 1 })
    for (const s of [-1, 1]) { const o = mesh(plateG(0.27, 0.19, 0.035, 0.07), fr, s * 0.145, 0, 0, g); o.rotation.y = s * 0.22; const l = mesh(plateG(0.222, 0.142, 0.03, 0.055), lens, s * 0.148, 0, 0.014, g); l.rotation.y = s * 0.22; const q = rbox(g, fr, 0.025, 0.035, 0.36, s * 0.285, 0.03, -0.2, 0.01); q.rotation.y = s * 0.3 } rbox(g, fr, 0.08, 0.03, 0.035, 0, 0.03, 0.02, 0.01); ex.shades = g
  }
  if (c.out === 'cop') { const h = new THREE.Group(); h.position.set(0, 0.2, -0.01); h.rotation.x = -0.1; head.add(h); const n = M({ color: 0x22409c, roughness: 0.85, bumpMap: weave, bumpScale: 2, userData: { kind: 'cloth' }, sheen: 0.6, sheenColor: new THREE.Color(0x7f9aff) }), bk = M({ userData: { kind: 'hard', rim: 0.15 }, color: 0x0c0c14, roughness: 0.15, clearcoat: 1 })
    mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0.425, 0], [0.43, 0.1], [0.56, 0.25], [0.5, 0.33], [0.25, 0.36], [0.001, 0.365]].map((p) => new THREE.Vector2(...p))).getPoints(30), 48), n, 0, 0, 0, h); cyl(h, bk, 0.437, 0.435, 0.075, 0, 0.045, 0, 48); for (let i = 0; i < 40; i += 1) { const q = i / 40 * 6.283; const o = rbox(h, gold, 0.03, 0.012, 0.01, Math.sin(q) * 0.44, 0.045, Math.cos(q) * 0.44, 0.003); o.rotation.y = q }
    const v = mesh(new THREE.SphereGeometry(0.46, 40, 12, 0, Math.PI, Math.PI * 0.44, Math.PI * 0.06), bk, 0, 0, 0, h); const vs = new THREE.Shape(); vs.absellipse(0, 0, 0.43, 0.6, Math.PI * 0.0, Math.PI, false); vs.absellipse(0, 0, 0.42, 0.41, Math.PI, 0, true); const vg = mesh(new THREE.ExtrudeGeometry(vs, { depth: 0.012, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 40 }), bk, 0, 0.01, 0, h); vg.rotation.x = Math.PI / 2 + 0.22; v.visible = false
    const bd = new THREE.Group(); bd.position.set(0, 0.19, 0.515); bd.rotation.x = 0.35; h.add(bd); mango(bd, 0.085); ex.hat = h }
  if (c.out === 'gran') { const fr = M({ color: 0x0f8f8a, roughness: 0.2, clearcoat: 1 }); for (const s of [-1, 1]) { const z = zAt(0.15, 0.05) + 0.07; const o = mesh(new THREE.TorusGeometry(0.135, 0.016, 12, 40), fr, s * 0.15, 0.05, z, head); o.rotation.y = s * 0.16; tube(head, fr, [[s * 0.28, 0.07, z - 0.02], [s * 0.4, 0.07, z - 0.2], [s * 0.44, 0.04, 0]], 0.012) } tube(head, fr, [[-0.03, 0.07, zAt(0, 0.05) + 0.085], [0, 0.085, zAt(0, 0.05) + 0.1], [0.03, 0.07, zAt(0, 0.05) + 0.085]], 0.012)
    const h = new THREE.Group(); h.position.set(0.02, 0.3, -0.03); h.rotation.set(-0.12, 0, -0.12); head.add(h); const st = M({ color: 0xffdc90, roughness: 0.9, bumpMap: knit, bumpScale: 4, userData: { kind: 'cloth' } }); mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0.64, 0.02], [0.5, 0.05], [0.4, 0.06], [0.37, 0.2], [0.26, 0.3], [0.001, 0.33]].map((p) => new THREE.Vector2(...p))).getPoints(30), 48), st, 0, 0, 0, h).material.side = THREE.DoubleSide; cyl(h, cloth(0xd9317a), 0.405, 0.415, 0.07, 0, 0.1, 0, 40); flower(h, 0.28, 0.14, 0.32, 0.1, 0xff5a7a); flower(h, 0.16, 0.12, 0.4, 0.075, 0xfff4e0); flower(h, 0.38, 0.11, 0.2, 0.07, 0xffc93a); ex.hat = h }
  if (c.out === 'suit') { const tie = cyl(head, gold, 0.018, 0.018, 0.02, 0.05, 0, 0); tie.visible = false }

  const P = { eyes, mouth, root, body, neck, head, skin, ex, arms, legs, tufts, zAt }
  P.pose = (o = {}) => {
    const e = { lean: [0, 0, 0], y: 0, head: [0, 0, 0], look: [0, 0], lid: 0.12, low: 0, blink: 0, brow: 0, tilt: 0, asym: 0, open: 0, smile: 0.3, w: 1, skew: 0, squash: 0, wind: 0, t: 0, shades: 0, feet: null, L: null, R: null, ...o }
    body.position.set(0, e.y, 0); body.rotation.set(...e.lean); body.scale.set(1 + e.squash * 0.5, 1 - e.squash, 1 + e.squash * 0.5)
    neck.rotation.set(e.head[0], e.head[1], e.head[2])
    for (const q of eyes) {
      q.ball.rotation.set(-e.look[1] * 0.6, e.look[0] * 0.6 - q.s * 0.1, 0)
      const l = Math.max(e.lid, e.blink); q.up.rotation.set(mix(-0.95, 1.3, l), 0, -q.s * e.tilt * 0.25); q.lo.rotation.set(Math.PI + mix(0.75, 0.0, e.low), 0, 0); q.lo.scale.setScalar(0.985)
      const by = 0.235 + e.brow * 0.07 + q.s * e.asym * 0.05; q.bg.position.set(q.x, by, zAt(q.x, by) + 0.02); q.bg.rotation.z = -q.s * e.tilt * 0.5
    }
    setMouth(e.open, e.smile, e.w, e.skew)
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
  finish(root)
  P.facePos = (v = V3()) => head.localToWorld(v.set(0, 0, 0.36))
  return P
}
export function flower(p, x, y, z, s, c) { const g = new THREE.Group(); g.position.set(x, y, z); g.lookAt(x * 3, y * 1.4, z * 3); p.add(g); const m = cloth(c); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283; ball(g, m, s * 0.5, Math.cos(q) * s * 0.6, Math.sin(q) * s * 0.6, 0, 1, 1, 0.4, 12) } ball(g, gold, s * 0.35, 0, 0, s * 0.15, 1, 1, 0.7, 12) }
export function mango(p, s) { // the patrol badge of Mango Bay: a gold disc with a mango on it
  const d = cyl(p, gold, s, s, s * 0.22, 0, 0, 0, 32); d.rotation.x = Math.PI / 2; const r = mesh(new THREE.TorusGeometry(s, s * 0.12, 10, 32), gold, 0, 0, 0, p); ball(p, M({ color: 0xff7a1f, roughness: 0.35, clearcoat: 1 }), s * 0.6, 0, -s * 0.05, s * 0.1, 0.85, 1, 0.5); const l = ball(p, M({ color: 0x3dbb4a, roughness: 0.5 }), s * 0.3, s * 0.25, s * 0.55, s * 0.16, 1.3, 0.5, 0.4); l.rotation.z = 0.5 }
