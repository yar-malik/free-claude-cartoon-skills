// characters, garden, water. Everything here is posed by scene.js for a time t.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { THREE, V, clamp, lerp, ss, rng, hash, fbm, scene, camera, studioEnv, canvas, tex, skin, blob, woodSkin, leafTex, softTex, phys, pore, M, mesh, add, lumpy, leafGeo, potatoGeo, carrotGeo, tomatoGeo, makeEye, makeMouth, smin, surfaceNet } from './lib.js'

// ------------------------------------------------ bending tubes: arms, legs, water
export class Tube {
  constructor(mat, n = 18, r = 10, parent = scene) {
    this.n = n; this.r = r; const g = new THREE.BufferGeometry(), I = []
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * (r + 1) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * (r + 1) * 3), 3))
    const uv = new Float32Array(n * (r + 1) * 2); for (let i = 0; i < n; i++) for (let j = 0; j <= r; j++) { uv[(i * (r + 1) + j) * 2] = j / r; uv[(i * (r + 1) + j) * 2 + 1] = i / n }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j, b = a + r + 1; I.push(a, a + 1, b, b, a + 1, b + 1) }
    g.setIndex(I); this.m = mesh(g, mat); this.m.frustumCulled = false; parent.add(this.m)
  }
  set(P, rad) {
    const p = this.m.geometry.attributes.position, q = this.m.geometry.attributes.normal, T = V(), B = V(), N = V(1, 0.13, 0.21), o = V()
    for (let i = 0; i < this.n; i++) {
      T.copy(P[Math.min(i + 1, this.n - 1)]).sub(P[Math.max(i - 1, 0)]); if (T.lengthSq() < 1e-10) T.set(0, 1, 0); T.normalize()
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); B.crossVectors(T, N)
      for (let j = 0; j <= this.r; j++) { const a = (j / this.r) * Math.PI * 2; o.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); const k = i * (this.r + 1) + j; q.setXYZ(k, o.x, o.y, o.z); p.setXYZ(k, P[i].x + o.x * rad(i), P[i].y + o.y * rad(i), P[i].z + o.z * rad(i)) }
    }
    p.needsUpdate = q.needsUpdate = true
  }
}
const bez = (a, b, c, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t; return V(a.x * u * u + 2 * b.x * u * t + c.x * t * t, a.y * u * u + 2 * b.y * u * t + c.y * t * t, a.z * u * u + 2 * b.z * u * t + c.z * t * t) })

// a small cartoon hand, one closed skin: palm, three fingers and a thumb blended as a distance field
const handGeo = (() => {
  const cap = (x, y, z, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [x - a[0], y - a[1], z - a[2]], h = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - r }
  const f = (x, y, z) => {
    let d = Math.hypot(x / 1.05, (y - 0.5), z / 0.62) * 0.8 - 0.36
    for (const [a, b, r] of [[[-.26, .75, 0], [-.46, 1.32, .12], .165], [[0, .8, 0], [0, 1.5, .1], .175], [[.26, .75, 0], [.45, 1.33, .12], .165]]) d = smin(d, cap(x, y, z, a, b, r), .16)
    d = smin(d, cap(x, y, z, [.3, .35, .1], [.8, .8, .3], .16), .2)
    return smin(d, cap(x, y, z, [0, -.25, 0], [0, .3, 0], .3), .25)
  }
  const { P, I } = surfaceNet(f, [-1, -.6, -.8], [1.2, 1.9, .8], .06), g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((_, i) => i % 3 ? [] : [P[i], P[i + 1]]), 2)); g.setIndex(I); g.computeVertexNormals(); return g
})()

// ------------------------------------------------ onion
const onionSkin = skin(1024, 1024, 17, (g, w, h, m, R) => {
  if (m === 'color') {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a5a24'); gr.addColorStop(.2, '#b8701f'); gr.addColorStop(.42, '#d68a2a'); gr.addColorStop(.7, '#d9902f'); gr.addColorStop(1, '#a8682a'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) { g.save(); g.translate(R() * w, R() * h); g.scale(.35, 1.8); blob(g, 0, 0, 20 + R() * 60, R() < .55 ? 'rgba(150,72,20,A)' : 'rgba(250,186,86,A)', .32); g.restore() }
  } else { g.fillStyle = m === 'bump' ? '#808080' : '#8c8c8c'; g.fillRect(0, 0, w, h) }
  for (let i = 0; i < 210; i++) {   // the veins that run from root to tip
    const x = (i + R() * .8) / 210 * w, b = R(); g.lineWidth = .8 + R() * 3; g.strokeStyle = m === 'color' ? (b < .7 ? `rgba(128,60,16,${.12 + R() * .3})` : 'rgba(255,206,120,.24)') : m === 'bump' ? (b < .7 ? 'rgba(15,15,15,.6)' : 'rgba(240,240,240,.6)') : 'rgba(210,210,210,.35)'
    g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * .008 + i) * 5, y); g.stroke()
  }
  for (let i = 0; i < 9; i++) {   // torn papery patches, kept off the face (u = .5)
    let x = R(); if (Math.abs(x - .5) < .2) x = (x + .42) % 1; x *= w; const y = h * (.45 + R() * .45), r = 30 + R() * 60
    g.fillStyle = m === 'color' ? 'rgba(240,190,112,.75)' : m === 'bump' ? 'rgba(60,60,60,.9)' : 'rgba(40,40,40,.9)'; g.strokeStyle = m === 'color' ? 'rgba(110,58,20,.8)' : 'rgba(255,255,255,.9)'; g.lineWidth = 4
    g.beginPath(); for (let a = 0; a < 6.28; a += .3) { const q = r * (.7 + R() * .5); g.lineTo(x + Math.cos(a) * q * .6, y + Math.sin(a) * q * 1.5) } g.closePath(); g.fill(); g.stroke()
  }
}, { fine: 14 })
const onionM = new THREE.MeshPhysicalMaterial({ map: onionSkin.color, bumpMap: onionSkin.bump, bumpScale: 1.8, roughnessMap: onionSkin.rough, roughness: .75, clearcoat: .6, clearcoatRoughness: .26, ...pore(.25) })
function onionGeo() {
  const c = new THREE.SplineCurve([[.004, -.47], [.13, -.465], [.31, -.41], [.46, -.27], [.54, -.05], [.53, .12], [.43, .29], [.27, .41], [.145, .5], [.09, .6], [.07, .72], [.045, .77], [.002, .775]].map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.LatheGeometry(c.getPoints(90), 140); g.rotateY(Math.PI); const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + .011 * Math.cos(a * 13) + .012 * Math.sin(a * 3 + 1); p.setXYZ(i, x * k, y, z * k) }
  g.computeVertexNormals(); return g
}

// ------------------------------------------------ characters
const rc = new THREE.Raycaster()
const browGeo = (e) => { const c = new THREE.QuadraticBezierCurve3(V(-e * .72, -e * .06, 0), V(0, e * .2, e * .1), V(e * .72, -e * .06, 0)), g = new THREE.TubeGeometry(c, 24, e * .15, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 13) / 24, q = c.getPoint(k), f = .25 + .9 * Math.sin(Math.PI * clamp(k, .03, .97)) ** .6; p.setXYZ(i, q.x + (p.getX(i) - q.x) * f, q.y + (p.getY(i) - q.y) * f, q.z + (p.getZ(i) - q.z) * f) } g.computeVertexNormals(); return g }
function makeChar(o) {
  const C = { o, seed: o.seed }; C.root = new THREE.Group(); C.limbs = new THREE.Group(); scene.add(C.root, C.limbs)
  C.bodyG = new THREE.Group(); C.root.add(C.bodyG); C.tilt = new THREE.Group(); C.bodyG.add(C.tilt)
  C.body = mesh(o.geo, o.mat); C.body.position.y = o.bodyY; C.tilt.add(C.body); C.root.updateMatrixWorld(true)
  const hit = C.hit = (from, dir) => { dir.normalize(); let h; for (let q = 0; q < 6 && !h; q++) { rc.set(from.clone().add(V(q * .0017, q * .0011, q * .0013)), dir); h = rc.intersectObject(C.body, false)[0] } return { p: C.tilt.worldToLocal(h.point.clone()), n: h.face.normal.clone() } }
  const F = o.face, fwd = (n, k) => n.clone().lerp(V(0, 0, 1), k).normalize()
  const eyeAt = C.eyeAt = (x, y, r, iris, k = .22) => { const h = hit(V(x, y + o.bodyY, 5), V(0, 0, -1)), e = makeEye(r, iris, o.lidMat), n = fwd(h.n, .5); e.g.position.copy(h.p).addScaledVector(n, -r * k); e.g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(e.g); e.s = x < 0 ? -1 : 1; return e }
  C.eyes = [1, -1].map((s) => eyeAt(s * F.ex, F.ey, F.er, F.iris))
  C.brows = [1, -1].map((s) => {
    const h = hit(V(s * F.ex * 1.08, F.ey + F.er * 1.42 + o.bodyY, 5), V(0, 0, -1)), g = new THREE.Group(); g.position.copy(h.p).addScaledVector(h.n, .02); g.quaternion.setFromUnitVectors(V(0, 0, 1), fwd(h.n, .4)); C.tilt.add(g)
    const r = new THREE.Group(); g.add(r); add(r, browGeo(F.er), o.browMat || M.brow, [0, 0, 0], [0, 0, 0], [1, 1, .7], false); return { g, r, s, base: g.position.clone() }
  })
  { const h = hit(V(0, F.my + o.bodyY, 5), V(0, 0, -1)); C.mouth = makeMouth(F.mw, o.lipMat || o.lidMat); C.mouth.g.position.copy(h.p).addScaledVector(h.n, .006); C.mouth.g.quaternion.setFromUnitVectors(V(0, 0, 1), fwd(h.n, .3)); C.tilt.add(C.mouth.g) }
  const lr = o.lr
  C.arms = [1, -1].map((s) => { const h = hit(V(s * 5, o.shY + o.bodyY, .03), V(-s, 0, 0)); const hand = mesh(handGeo, o.limbMat); hand.scale.set(-s * lr * 2.5, lr * 2.5, lr * 2.5); C.limbs.add(hand); return { s, sh: h.p.addScaledVector(h.n, -.05), hand, tube: new Tube(o.limbMat, 18, 12, C.limbs) } })
  C.legs = [1, -1].map((s) => { const foot = new THREE.Group(); add(foot, new THREE.SphereGeometry(lr * 2.4, 24, 16), o.shoeMat || o.limbMat, [0, lr * 1.25, lr * 1.1], [0, 0, 0], [1, .62, 1.55]); C.limbs.add(foot); return { s, foot, tube: new Tube(o.limbMat, 14, 12, C.limbs) } })
  o.extras?.(C)
  C.pose = (p, t) => {
    C.root.visible = C.limbs.visible = p.visible !== false
    C.root.position.set(...p.pos); C.root.rotation.set(0, p.rotY || 0, 0)
    const sq = clamp((p.squash ?? 1) * (1 + Math.sin(t * 2.6 + C.seed) * .014), .6, 1.5), hip = (p.sit ? lerp(o.legLen, .07, p.sit) : o.legLen) + (p.lift || 0)
    C.bodyG.position.y = hip; C.bodyG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); C.tilt.rotation.set(p.tiltX || 0, p.twist || 0, p.tiltZ || 0); C.root.updateMatrixWorld(true)
    const bk = ((t + C.seed * 1.37) / 3.1) % 1, blink = p.nb ? 0 : bk < .05 ? Math.sin(bk / .05 * Math.PI) : 0, look = p.look || camera.position
    const lidT = Array.isArray(p.lidT) ? p.lidT : [p.lidT ?? .9, p.lidT ?? .9], lidB = p.lidB ?? .9
    const aim = (e, T, B, bl) => {
      e.lidT.rotation.x = lerp(Math.PI / 2 - .02, -.75, clamp(T * (1 - bl))); e.lidB.rotation.x = lerp(-Math.PI / 2 + .02, .8, clamp(B * (1 - bl * .6)))
      e.g.updateWorldMatrix(true, false); const d = e.g.worldToLocal(look.clone()).normalize(); e.look.rotation.set(-clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.42, .42), clamp(Math.atan2(d.x, d.z), -.5, .5), 0)
    }
    C.eyes.forEach((e, i) => aim(e, lidT[i], lidB, blink)); C.extra?.forEach((e, i) => { const q = p.extra?.[i] ?? 0; aim(e, q * .95, q * .95, 0); { const z = 1 + .12 * Math.sin(q * Math.PI); e.g.scale.set(z, z, z * .7) } })
    const br = p.brow || [0, 0]; C.brows.forEach((b, i) => { const q = Array.isArray(br[0]) ? br[i] : br; b.r.rotation.z = b.s * q[0]; b.g.position.copy(b.base); b.g.translateY(q[1] * F.er * .55) })
    C.mouth.set(p.mouth ?? 0, p.smile ?? .45, p.wide ?? 1, p.skew ?? 0)
    const L = (a) => C.root.localToWorld(V(...a)), side = V(1, 0, 0).applyQuaternion(C.root.quaternion), front = V(0, 0, 1).applyQuaternion(C.root.quaternion)
    C.arms.forEach((A, i) => {
      const s = A.s, a = C.tilt.localToWorld(A.sh.clone()), sway = Math.sin(t * 2 + i * 2 + C.seed) * .025
      const c = p.handsW?.[i] ? p.handsW[i].clone() : L(p.hands?.[i] || [s * (Math.abs(A.sh.x) + .2), hip + o.bodyY + o.shY - .36, .14]); c.y += sway
      const d = a.distanceTo(c), sl = Math.sqrt(Math.max(.01, .62 * .62 - d * d)) * .62, b = a.clone().lerp(c, .5).addScaledVector(side, s * sl * .8 * (p.elbow ?? 1)).add(V(0, -sl * .7 - (p.drop || 0), 0)).addScaledVector(front, p.elbowF ?? -.03)
      A.tube.set(bez(a, b, c, 18), (k) => k === 17 ? lr * .1 : lr * (1.12 - .3 * k / 17)); A.hand.position.copy(c); A.hand.quaternion.setFromUnitVectors(V(0, 1, 0), c.clone().sub(b).normalize())
    })
    C.legs.forEach((G, i) => {
      const s = G.s, f = p.feet?.[i] || [s * o.hipX * 1.15, p.air || 0, p.sit ? .52 * p.sit : .04], c = L(f), a = C.bodyG.localToWorld(V(s * o.hipX, .09, 0)), an = c.clone().add(V(0, lr * 1.6, 0)), b = a.clone().lerp(an, .5).addScaledVector(front, .05 + (p.sit || 0) * .02).add(V(0, .16 * (p.sit || 0), 0))
      G.tube.set(bez(a, b, an, 14), () => lr * 1.15); G.foot.position.copy(c); G.foot.rotation.set(p.sit ? -.9 * p.sit : -(f[3] || 0), C.root.rotation.y + s * .18, 0)
    })
    o.update?.(C, p, t); C.limbs.updateMatrixWorld(true)
  }
  return C
}
// a ring of cloth that fits the body exactly: measured by casting rays at it
function band(C, y, hh, th, mat, wob = 0) {
  const n = 128, m = 18, P = [], U = [], I = []
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, yy = y + wob * Math.sin(a * 3), h = C.hit(V(Math.sin(a) * 4, yy + C.o.bodyY, Math.cos(a) * 4), V(-Math.sin(a), 0, -Math.cos(a))), r = Math.hypot(h.p.x, h.p.z), l = Math.hypot(h.n.x, h.n.z), nr = l, ny = h.n.y, w = 1 + .1 * Math.sin(a * 9) * (th > .05 ? 1 : 0)
    for (let j = 0; j <= m; j++) { const b = j / m * Math.PI * 2, c = Math.cos(b) * th * w + th * .35, v = Math.sin(b) * hh * w, q = r + nr * c - ny * v; P.push(Math.sin(a) * q, yy + C.o.bodyY + ny * c + nr * v, Math.cos(a) * q); U.push(i / n * 11, j / m * 2) }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); add(C.tilt, g, mat)
}
const knit = (a, b) => { const d = (bump) => tex(canvas(128, 128, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = bump ? '#444' : x < 4 ? a : b; g.fillRect(x * 16, y * 16, 16, 16); g.fillStyle = bump ? '#ddd' : 'rgba(255,255,255,.2)'; for (const s of [-1, 1]) { g.save(); g.translate(x * 16 + 8 + s * 3.5, y * 16 + 8); g.rotate(s * .5); g.beginPath(); g.ellipse(0, 0, 3, 8, 0, 0, 7); g.fill(); g.restore() } } }), { srgb: !bump }); return new THREE.MeshPhysicalMaterial({ map: d(false), bumpMap: d(true), bumpScale: 3, roughness: .9, sheen: .6, side: THREE.DoubleSide }) }
const drops = (C, L) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: .25, clearcoat: 1, depthWrite: false }); for (const [x, y] of L) { const h = C.hit(V(x, y + C.o.bodyY, 5), V(0, 0, -1)); add(C.tilt, new THREE.SphereGeometry(.022, 12, 8), m, h.p.addScaledVector(h.n, .01).toArray(), [0, 0, 0], [1, 1.25, .6], false) } }
const straw = (() => { const d = (b) => tex(canvas(128, 128, (g) => { g.fillStyle = b ? '#555' : '#c9a050'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = b ? ((x + y) % 2 ? '#ddd' : '#999') : ['#e0bc6c', '#d2a955', '#c4984a'][(x * 3 + y * 5 + x * y) % 3]; g.fillRect(x * 8 + 1, y * 8 + 1, 7, 6) } }), { srgb: !b, rep: [9, 5] }); return new THREE.MeshStandardMaterial({ map: d(false), bumpMap: d(true), bumpScale: 3, roughness: .85, side: THREE.DoubleSide }) })()

const lid = (c, r = .5, cc = .4) => phys(c, r, { clearcoat: cc, side: THREE.DoubleSide })
const ollie = makeChar({
  geo: onionGeo(), mat: onionM, lidMat: lid(0xc87d2c), lipMat: phys(0x9a5520, .6), limbMat: phys(0xc98a45, .6, { clearcoat: .3 }), shoeMat: phys(0x7a4420, .45, { clearcoat: .6 }), bodyY: .44, legLen: .27, hipX: .17, shY: -.17, lr: .048, seed: 1,
  face: { er: .15, ex: .175, ey: .12, my: -.13, mw: .12, iris: 0x3f8fc8 },
  extras: (C) => {
    const dry = new THREE.MeshStandardMaterial({ color: 0xb08a4e, roughness: .9, side: THREE.DoubleSide }); C.tuft = new THREE.Group(); C.tuft.position.y = .44 + .72; C.tilt.add(C.tuft)
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.rotation.y = i * .72; C.tuft.add(g); add(g, leafGeo(.22 + hash(i) * .2, .075, .5 + hash(i + 4) * .5, .5), dry, [0, 0, .02], [.1, 0, 0]) }
    const k = knit('#2866c8', '#e9eef8'); band(C, -.3, .08, .075, k)
    C.tail = new THREE.Group(); const h = C.hit(V(.2, -.3 + .44, 5), V(0, 0, -1)); C.tail.position.copy(h.p).add(V(0, -.03, .15)); C.tilt.add(C.tail)
    const tg = new THREE.PlaneGeometry(.16, .28, 6, 12); tg.translate(0, -.14, 0); { const p = tg.attributes.position, u = tg.attributes.uv; for (let i = 0; i < p.count; i++) { p.setZ(i, .03 * Math.sin(p.getY(i) * 9) - 1.4 * p.getX(i) ** 2); const a = u.getX(i); u.setXY(i, u.getY(i) * 2, a) } tg.computeVertexNormals() } add(C.tail, tg, k, [0, 0, 0], [-.1, .25, .12]); add(C.tail, new THREE.SphereGeometry(.075, 18, 12), k, [0, .0, .0], [0, 0, 0], [1.1, .9, .7])
  },
  update: (C, p, t) => { C.tuft.rotation.set(Math.sin(t * 2.4) * .06 - (p.lag || 0), 0, Math.sin(t * 1.9) * .08 - (p.tiltZ || 0) * .8); C.tail.rotation.z = Math.sin(t * 2.2) * .07 - (p.tiltZ || 0) },
})
const cg = (() => { const pts = []; for (let i = 0; i <= 110; i++) { const v = i / 110; let q = .405 * Math.pow(v, .7); if (v > .8) q *= Math.sqrt(Math.max(0, 1 - ((v - .8) / .2) ** 2.4)); q *= 1 + .016 * Math.sin(v * 58) + .012 * Math.sin(v * 131); pts.push(new THREE.Vector2(Math.max(.002, q), -.87 + v * 1.62 - .05 * Math.exp(-((q / .1) ** 2)) * (v > .9 ? 1 : 0))) } const g = new THREE.LatheGeometry(pts, 110); g.rotateY(Math.PI); return lumpy(g, .06, 3, 9) })()
const cora = makeChar({
  geo: cg, mat: M.carrot, lidMat: lid(0xe07414), lipMat: phys(0xb04f0c, .5), limbMat: phys(0x4f8a2e, .55, { clearcoat: .3 }), bodyY: .88, legLen: .22, hipX: .1, shY: .12, lr: .038, seed: 2,
  face: { er: .125, ex: .135, ey: .33, my: .1, mw: .1, iris: 0x2f8f56 },
  extras: (C) => {
    C.fronds = []; const G = [], frM = new THREE.MeshPhysicalMaterial({ map: leafTex, color: new THREE.Color(1.5, 1.7, 1.1), side: THREE.DoubleSide, roughness: .5, clearcoat: .2 })
    for (let k = 0; k < 13; k++) { const y = .16 + k * .055, l = .17 * Math.sin((k + 2) / 15 * 3.14) + .05; for (const s of [-1, 1]) for (const q of [0, 1]) { const g = leafGeo(l * (q ? .7 : 1), .05, .3); g.rotateZ(-s * (q ? .5 : 1.05)); g.rotateX(q ? -.5 : .35); g.translate(0, y, .35 * y * y); G.push(g) } }
    const st = new THREE.CylinderGeometry(.01, .022, .85, 8, 12); st.translate(0, .42, 0); { const p = st.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + .35 * p.getY(i) ** 2) } G.push(st); const fr = mergeGeometries(G); fr.computeVertexNormals()
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.y = .88 + .68; g.rotation.y = i * 2.4; C.tilt.add(g); const q = new THREE.Group(); q.rotation.x = .08 + (i % 3) * .24; g.add(q); add(q, fr, frM, [0, 0, .03], [0, 0, 0], .72 + hash(i) * .3); C.fronds.push({ q, b: q.rotation.x, i }) }
    const h = C.hit(V(0, .88 - .1, 5), V(0, 0, -1)), b = new THREE.Group(); b.position.copy(h.p).add(V(0, 0, .04)); C.tilt.add(b); const bm = phys(0xffcc22, .5, { clearcoat: .4 })
    for (const s of [-1, 1]) add(b, lumpy(new THREE.ConeGeometry(.095, .19, 24, 6), .12, 9, s + 2), bm, [s * .1, 0, 0], [0, 0, s * Math.PI / 2], [1, 1, .5]); add(b, new THREE.SphereGeometry(.045, 16, 12), bm, [0, 0, .02])
  },
  update: (C, p, t) => C.fronds.forEach((f) => { f.q.rotation.x = f.b + Math.sin(t * 2.3 + f.i) * .06 + (p.lag || 0); f.q.rotation.z = Math.sin(t * 1.8 + f.i * 1.3) * .05 }),
})
const tg = (() => { const g = new THREE.SphereGeometry(.62, 128, 96); g.rotateY(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z) / .62, a = Math.atan2(z, x), k = 1 + .035 * Math.cos(5 * a + .3) * q * (y > 0 ? 1 : .4) + .015 * Math.sin(3 * a); p.setXYZ(i, x * k, y * .84 - (y > 0 ? .12 * Math.exp(-((q / .3) ** 2)) : 0), z * k) } g.computeVertexNormals(); return g })()
const tank = makeChar({
  geo: tg, mat: M.tomato, lidMat: lid(0xc41f15, .25, 1), lipMat: phys(0x8e120c, .3, { clearcoat: 1 }), limbMat: phys(0x4c8530, .55, { clearcoat: .3 }), bodyY: .47, legLen: .24, hipX: .22, shY: .02, lr: .052, seed: 3,
  face: { er: .13, ex: .175, ey: .02, my: -.21, mw: .13, iris: 0x7a4a1c },
  extras: (C) => {
    const w = knit('#f4f1ea', '#f4f1ea'); band(C, .285, .06, .028, w, .004)
    const top = new THREE.Group(); top.position.y = .47 + .415; C.tilt.add(top); for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.rotation.y = i * 1.047; top.add(g); add(g, leafGeo(.36, .13, -.45, .1), M.leaf, [0, .01, .02], [Math.PI / 2 - .3, 0, 0]) } add(top, new THREE.CylinderGeometry(.028, .045, .2, 12), M.stem, [0, .09, 0], [.2, 0, .12])
  },
})
const pg = potatoGeo(); pg.scale(.98, 1.36, 1.05)
const pops = makeChar({
  geo: pg, mat: M.potato, lidMat: lid(0xb98a5a, .75, .2), lipMat: phys(0x7a4c24, .7), limbMat: phys(0x9a6b3c, .7), browMat: phys(0xd8d2c6, .9), bodyY: .66, legLen: .24, hipX: .2, shY: -.02, lr: .05, seed: 5,
  face: { er: .14, ex: .185, ey: .2, my: -.09, mw: .13, iris: 0x4a6a8a },
  extras: (C) => {
    C.extra = [[-.42, -.02, .07], [.42, .02, .062], [.3, -.27, .08], [-.28, -.31, .085], [.02, -.36, .068], [.02, .4, .06], [-.43, .24, .055]].map(([x, y, r], i) => C.eyeAt(x, y, r, [0x4a6a8a, 0x3f8a4a, 0x8a5a2a][i % 3], .25))
    const h = C.hit(V(0, 5, 0), V(0, -1, 0)), g = new THREE.Group(); g.position.copy(h.p).add(V(0, -.2, -.02)); g.rotation.set(-.06, 0, .08); C.tilt.add(g); const L = (a) => new THREE.LatheGeometry(new THREE.SplineCurve(a.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40), 72)
    const brim = L([[.3, .06], [.45, .035], [.6, .03], [.72, .09], [.725, .1], [.6, .05], [.3, .085]]); { const p = brim.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .035 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 2 + .6)) } brim.computeVertexNormals()
    add(g, brim, straw); add(g, L([[.36, .0], [.35, .12], [.32, .27], [.24, .35], [.1, .34], [.002, .33]]), straw); add(g, new THREE.CylinderGeometry(.352, .366, .085, 60, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a2420, roughness: .7, side: THREE.DoubleSide }), [0, .115, 0]); C.hat = g
  },
  update: (C, p) => { C.hat.rotation.x = -.06 - (p.hat || 0) },
})
M.potato.bumpScale = 3.2; M.leaf.color.setRGB(1.35, 1.5, 1.05)
export const CHARS = { ollie, cora, tank, pops }

// ------------------------------------------------ the garden: dry first, then a green wave runs out from the middle
export const LIVE = { uWave: { value: -9 } }
export function living(mat, dry) {   // dry tint outside the wave, real colour inside
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWave = LIVE.uWave; s.uniforms.uDry = { value: new THREE.Vector3(...dry) }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWP = (modelMatrix * wq).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWave; uniform vec3 uDry; varying vec3 vWP;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat lv = smoothstep(0., 2.5, uWave - length(vWP.xz)); diffuseColor.rgb *= mix(uDry, vec3(1.), lv);')
  }
  mat.customProgramCacheKey = () => 'live'; return mat
}
export const alive = (x, z) => ss(0, 3, LIVE.uWave.value - Math.hypot(x, z))
export const set = new THREE.Group(); scene.add(set)
const RG = rng(2024), DRY = [1.5, .86, .55]
const leafL = living(new THREE.MeshPhysicalMaterial({ map: leafTex, side: THREE.DoubleSide, roughness: .55, clearcoat: .25, clearcoatRoughness: .4, color: 0xc8d8b8 }), DRY), stemL = living(new THREE.MeshStandardMaterial({ color: 0x5a8a34, roughness: .7 }), [1.9, 1.0, .8]), cabL = living(new THREE.MeshPhysicalMaterial({ map: leafTex, color: 0xd8ffd0, side: THREE.DoubleSide, roughness: .5, clearcoat: .3 }), DRY)

// soil: cracked clay, and dark wet earth under the wave
const N = 1024
const cell = (() => { const n = 9, P = [], R = rng(88); for (let i = 0; i < n * n; i++) P.push([R(), R()]); const F = new Float32Array(N * N), D = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * n + .22 * Math.sin(y * .0307 * 2) * Math.sin(x * Math.PI * 8 / N), Y = y / N * n + .2 * Math.sin(x * Math.PI * 12 / N), cx = Math.floor(X), cy = Math.floor(Y); let a = 9, b = 9, id = 0
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((cy + j + n) % n) * n + (cx + i + n) % n, d = Math.hypot(cx + i + P[q][0] - X, cy + j + P[q][1] - Y); if (d < a) { b = a; a = d; id = q } else if (d < b) b = d } F[y * N + x] = b - a; D[y * N + x] = id } return { F, D } })()
const fine = (() => { const n = 30, P = [], R = rng(89), F = new Float32Array(N * N); for (let i = 0; i < n * n; i++) P.push([R(), R()]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * n, Y = y / N * n, cx = X | 0, cy = Y | 0; let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = P[((cy + j + n) % n) * n + (cx + i + n) % n], d = Math.hypot(cx + i + q[0] - X, cy + j + q[1] - Y); if (d < a) { b = a; a = d } else if (d < b) b = d } F[y * N + x] = b - a } return F })()
const soil = (f) => canvas(N, N, (g) => { const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const c = f(cell.F[i], cell.D[i], hash(i * .731) - .5, fbm((i % N) / 60, (i / N | 0) / 60, 3, 2), fine[i]); im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255 } g.putImageData(im, 0, 0) })
const dryC = tex(soil((f, d, n, c, q) => { const e = .03 + .09 * c, k = lerp(.16, 1, ss(e * .3, e * 1.7, f)) * lerp(.62 + .2 * c, 1, ss(.01, .1, q)) * (.78 + hash(d) * .2 + n * .2 + (c - .5) * .7); return [139 * k, 104 * k, 74 * k] }), { rep: [15, 15] }), wetC = tex(soil((f, d, n, c) => { const k = .75 + n * .4 + (c - .5) * .9; return [66 * k, 44 * k, 28 * k] }), { rep: [15, 15] }), dryB = tex(soil((f, d, n, c, q) => { const k = 130 * ss(0, .2, f) + 34 * ss(0, .14, q) + n * 44 + c * 60; return [k, k, k] }), { srgb: false, rep: [15, 15] })
const gm = new THREE.MeshStandardMaterial({ map: dryC, bumpMap: dryB, bumpScale: 9, roughness: .92 })
gm.onBeforeCompile = (s) => { s.uniforms.uWave = LIVE.uWave; s.uniforms.uWet = { value: wetC }
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWave; uniform sampler2D uWet; varying vec3 vWP;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat lv = smoothstep(0., 2., uWave - length(vWP.xz)); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uWet, vMapUv).rgb, lv);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .55, lv);') }
export const groundY = (x, z) => { const o = ss(1.8, 4, Math.hypot(x, z * .8)); return o * (.12 * Math.sin(x * 1.9) * ss(-1.5, -4, z) + .22 * (fbm(x * .5, z * .5, 7, 3) - .5)) }
{ const g = new THREE.PlaneGeometry(70, 70, 220, 220); g.rotateX(-Math.PI / 2); g.translate(0, 0, -14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); g.computeVertexNormals(); add(set, g, gm, [0, 0, 0], [0, 0, 0], null, false) }

// plants: one merged mesh each, so they are cheap; they stand up when the wave arrives
export const plants = []
const plant = (geos, mats, x, z, s, wilt = .62) => { const g = new THREE.Group(); g.position.set(x, groundY(x, z) - .02, z); g.rotation.y = RG() * 6.28; geos.forEach((q, i) => add(g, q, mats[i])); set.add(g); plants.push({ g, x, z, s, wilt, i: plants.length }) }
const bushG = (n, len, wid, sd) => { const R = rng(sd), G = []; for (let i = 0; i < n; i++) { const a = leafGeo(len * (.65 + R() * .5), wid * (.7 + R() * .5), .35 + R() * .3); a.rotateX(.15 + (i / n) * .85); a.translate(0, .02, .04); a.rotateY(i * 2.4 + R()); G.push(a) } return mergeGeometries(G) }
const cabG = (sd) => { const R = rng(sd), G = [lumpy(new THREE.SphereGeometry(.34, 24, 18), .12, 4, sd)]; G[0].translate(0, .34, 0); for (let i = 0; i < 13; i++) { const a = leafGeo(.62 + R() * .3, .62, .1 + (i / 13) * .5, -.35); a.rotateX(.1 + (i / 13) * .8); a.translate(0, .02, .16); a.rotateY(i * 2.4); G.push(a) } return mergeGeometries(G.map((q) => q.index ? q.toNonIndexed() : q)) }
const stalkG = (h, sd, leaves, len, wid) => { const R = rng(sd), G = []; for (let i = 0; i < leaves; i++) { const a = leafGeo(len * (.7 + R() * .5), wid, .7 + R() * .5, .2); a.rotateX(.5 + R() * .4); a.rotateY(i * 2.2 + R()); a.translate(0, h * (.08 + .85 * i / leaves), 0); G.push(a) } const s = new THREE.CylinderGeometry(.05, .08, h, 10, 4); s.translate(0, h / 2, 0); return [mergeGeometries(G), s] }
const BU = [1, 2, 3].map((i) => bushG(16, 1, .36, i)), CB = [4, 5].map(cabG), CO = [6, 7, 8].map((i) => stalkG(3.6 + i * .15, i, 12, 1.5, .24)), SU = [9, 10].map((i) => stalkG(3.4, i, 7, .8, .55))
const bandX = (n, z, w, j, f) => { for (let i = 0; i < n; i++) f((i + .5) / n * 2 * w - w + (RG() - .5) * j, z + (RG() - .5) * j, i) }
bandX(7, -2.7, 4.2, .5, (x, z, i) => plant([(i % 2 ? CB : BU)[i % 2]], [i % 2 ? cabL : leafL], x, z, .8 + RG() * .3)); bandX(9, -4.1, 6, .5, (x, z, i) => plant([BU[i % 3]], [leafL], x, z, 1.25 + RG() * .5)); bandX(11, -5.7, 7.5, .6, (x, z, i) => plant(CO[i % 3], [leafL, stemL], x, z, .7 + RG() * .3, .78)); bandX(14, -8, 10, .8, (x, z, i) => plant(CO[(i + 1) % 3], [leafL, stemL], x, z, 1 + RG() * .25, .85))
for (const s of [-1, 1]) for (let i = 0; i < 7; i++) plant([(i % 3 ? BU : CB)[i % 2]], [i % 3 ? leafL : cabL], s * (2.7 + RG() * 2), 1.6 - i * .75, .75 + RG() * .4)
// sunflowers with hanging heads
const petL = living(phys(0xffb814, .5, { side: THREE.DoubleSide, emissive: 0x3a2000 }), [.62, .5, .5]), cenM = new THREE.MeshStandardMaterial({ color: 0x3b2110, roughness: .9 }), petG = mergeGeometries(Array.from({ length: 34 }, (_, i) => { const a = leafGeo(.42 + (i % 2) * .06, .15, .15); a.translate(0, .24, i % 2 ? .02 : -.02); a.rotateZ(i / 34 * 6.283); return a })), cenG = lumpy(new THREE.SphereGeometry(.3, 40, 24), .1, 20, 3)
export const suns = []
for (const [x, z, h] of [[-1.35, -4.9, 1], [1.5, -5.1, 1.12], [-3.1, -5.2, 1.2], [3.4, -4.8, .95], [.2, -6.8, 1.35], [-2.1, -7, 1.42], [2.5, -7, 1.3], [5, -6.4, 1.2], [-5, -6.2, 1.2]]) { plant(SU[suns.length % 2], [leafL, stemL], x, z, h, .82); const P = plants.at(-1); P.g.rotation.y = 0; const hd = new THREE.Group(); hd.position.y = 3.42; P.g.add(hd); add(hd, petG, petL, [0, 0, .1]); add(hd, cenG, cenM, [0, 0, .12], [0, 0, 0], [1, 1, .4]); suns.push({ hd, P }) }
// flowers and grass that only exist after the wave
const petal5 = mergeGeometries(Array.from({ length: 8 }, (_, i) => { const a = leafGeo(.13, .07, .2); a.rotateX(1.2); a.rotateY(i * .785); a.translate(0, .3, 0); return a })), flowM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, side: THREE.DoubleSide }), midG = mergeGeometries([new THREE.SphereGeometry(.035, 10, 8).translate(0, .31, 0)]), fst = new THREE.CylinderGeometry(.008, .011, .3, 5).translate(0, .15, 0)
const NF = 170, NB = 2600, inst = (g, m, n, sh = false) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = sh; q.receiveShadow = true; set.add(q); return q }
const fl = [inst(petal5, flowM, NF), inst(midG, phys(0xf6b91a, .6), NF), inst(fst, phys(0x4c8a2c, .6), NF)], blade = leafGeo(.24, .022, .4, 0), grass = inst(blade, new THREE.MeshStandardMaterial({ color: 0x5d9a34, roughness: .7, side: THREE.DoubleSide }), NB), weeds = inst(blade, new THREE.MeshStandardMaterial({ color: 0xa98a4c, roughness: .9, side: THREE.DoubleSide }), 700)
const spot = (R, r0) => { for (;;) { const x = (R() - .5) * 13, z = 3.4 - R() * 9; if (Math.hypot(x, z) > r0) return [x, z] } }, R7 = rng(7), fp = Array.from({ length: NF }, () => [...spot(R7, 1.25), .8 + R7() * .7, R7() * 6]), gp = Array.from({ length: NB }, () => [...spot(R7, .9), .5 + R7() * .8, R7() * 6])
fp.forEach((_, i) => fl[0].setColorAt(i, new THREE.Color([0xffffff, 0xff6fa0, 0xb58cff, 0xffe45a, 0xff8a4a][i % 5]))); { const q = new THREE.Object3D(); for (let i = 0; i < 700; i++) { const c = spot(R7, 1.2), k = i % 7; q.position.set(c[0], 0, c[1]); if (k) { q.position.set(weeds.px + (R7() - .5) * .12, 0, weeds.pz + (R7() - .5) * .12) } else { weeds.px = c[0]; weeds.pz = c[1] } q.position.y = groundY(q.position.x, q.position.z); q.rotation.set((R7() - .5) * .8, R7() * 6, (R7() - .5) * .8); q.scale.setScalar(.7 + R7() * .9); q.updateMatrix(); weeds.setMatrixAt(i, q.matrix) } }
let lastW = null; const O3 = new THREE.Object3D()
export function garden(t) {
  plants.forEach((p) => { const a = alive(p.x, p.z), b = a + Math.sin(a * Math.PI) * .22; p.g.scale.set(p.s * lerp(1.04, 1, a), p.s * lerp(p.wilt, 1, b), p.s * lerp(1.04, 1, a)); p.g.rotation.x = lerp((hash(p.i) - .5) * .28, 0, a) + Math.sin(t * 1.3 + p.i) * .02; p.g.rotation.z = lerp((hash(p.i + 9) - .5) * .28, 0, a) + Math.sin(t * 1.1 + p.i * 2) * .025 })
  suns.forEach(({ hd, P }, i) => { const a = alive(P.x, P.z); hd.rotation.set(lerp(1.15, .05, a) + Math.sin(t * 1.4 + i) * .04, lerp(0, -P.x * .06, a), Math.sin(t + i) * .05); hd.position.z = lerp(.16, .03, a); hd.scale.setScalar(lerp(.8, 1.12, a)) })
  const w = LIVE.uWave.value; weeds.visible = w < 30; if (w === lastW) return; lastW = w
  fp.forEach(([x, z, s, r], i) => { const a = alive(x, z); O3.position.set(x, groundY(x, z) - (a < .02 ? .5 : 0), z); O3.rotation.set(.12 * Math.sin(r * 3), r, .12); O3.scale.setScalar(Math.max(.04, s * (a + Math.sin(a * 3.14) * .3))); O3.updateMatrix(); fl.forEach((m) => m.setMatrixAt(i, O3.matrix)) }); fl.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.visible = w > 0 })
  gp.forEach(([x, z, s, r], i) => { const a = alive(x, z); O3.position.set(x, groundY(x, z) - (a < .02 ? .5 : 0), z); O3.rotation.set(.3 * Math.sin(r * 5), r, .3 * Math.cos(r * 7)); O3.scale.setScalar(Math.max(.04, s * a)); O3.updateMatrix(); grass.setMatrixAt(i, O3.matrix) }); grass.instanceMatrix.needsUpdate = true; grass.visible = w > 0
}
// props
const wA = woodSkin(51, '#a8794a', 'rgba(70,42,20,A)'), woodM = new THREE.MeshStandardMaterial({ map: wA.color, bumpMap: wA.bump, bumpScale: 3, roughness: .85 }), dkW = new THREE.MeshStandardMaterial({ map: wA.color, bumpMap: wA.bump, bumpScale: 3, roughness: .9, color: 0x8a7a6a }), terra = phys(0xb4583a, .8), tin = new THREE.MeshStandardMaterial({ color: 0x5f8f96, metalness: .55, roughness: .42 }), rust = new THREE.MeshStandardMaterial({ color: 0x8a4a2a, metalness: .3, roughness: .8 }), rock = new THREE.MeshStandardMaterial({ color: 0x7d7064, roughness: .9 }), clod = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 1 })
{ // the sign that plants the twist
  const g = new THREE.Group(); g.position.set(.9, 0, -1.55); g.rotation.set(-.04, -.12, -.05); set.add(g)
  add(g, new RoundedBoxGeometry(.13, 2, .1, 3, .03), woodM, [0, .95, -.07]); const face = tex(canvas(1024, 640, (c, w, h) => { c.drawImage(wA.color.image, 0, 0, w, h); c.fillStyle = 'rgba(247,232,200,.86)'; c.fillRect(26, 26, w - 52, h - 52); c.globalAlpha = .28; c.drawImage(wA.color.image, 0, 0, w, h); c.globalAlpha = 1; c.fillStyle = '#7a1d12'; c.textAlign = 'center'; c.font = '900 250px "Arial Black",Arial'; c.fillText('NO RAIN', w / 2, 290, 920); c.fillStyle = '#2c1a10'; c.font = '900 210px "Arial Black",Arial'; c.fillText('DAY 40', w / 2, 535, 800) }))
  const m = new THREE.MeshStandardMaterial({ map: face, bumpMap: wA.bump, bumpScale: 2, roughness: .85 }); add(g, new RoundedBoxGeometry(1.34, .84, .07, 3, .03), [woodM, woodM, woodM, woodM, m, woodM][0], [0, 1.6, 0]); add(g, new THREE.PlaneGeometry(1.26, .78), m, [0, 1.6, .038], [0, 0, 0], null, false); for (const [x, y] of [[-.55, 1.9], [.55, 1.9], [-.55, 1.3], [.55, 1.3]]) add(g, new THREE.SphereGeometry(.022, 10, 8), rust, [x, y, .045]); g.traverse((q) => { q.userData.sign = 1 }) }
{ // empty watering can on its side
  const g = new THREE.Group(); g.position.set(-1.75, .42, -1.75); g.rotation.set(0, .5, 1.42); set.add(g); add(g, new THREE.CylinderGeometry(.42, .5, .85, 40, 1, true), Object.assign(tin.clone(), { side: THREE.DoubleSide }), [0, .1, 0]); add(g, new THREE.CylinderGeometry(.5, .5, .03, 40), tin, [0, -.32, 0]); for (const y of [-.2, .48]) add(g, new THREE.TorusGeometry(y > 0 ? .43 : .49, .025, 8, 40), tin, [0, y, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(.05, .1, .95, 16), tin, [.72, .3, 0], [0, 0, -.85]); add(g, new THREE.CylinderGeometry(.2, .06, .16, 24), tin, [1.12, .65, 0], [0, 0, -.85]); add(g, new THREE.TorusGeometry(.36, .035, 8, 30, 3.5), tin, [-.45, .15, 0], [0, 0, 1.4]) }
for (const [x, z, s, r] of [[2.15, -1.2, .8, 0], [2.65, -.6, .6, 0], [-2.5, -.9, .75, 0], [-2.3, .5, .55, 1.5], [3.3, .6, .9, 0]]) { const g = new THREE.Group(); g.position.set(x, r ? .22 : .0, z); g.rotation.set(0, x, r); g.scale.setScalar(s); set.add(g); add(g, new THREE.LatheGeometry([[0, 0], [.3, 0], [.42, .6], [.48, .6], [.49, .76], [.42, .76], [.38, .6], [0, .55]].map(([a, b]) => new THREE.Vector2(a, b)), 40), terra); if (!r) { const q = add(g, BU[1], leafL, [0, .55, 0], [0, 0, 0], .55); plants.push({ g: q, x, z, s: .62, wilt: .55, i: plants.length }) } }
for (let i = 0; i < 24; i++) { const x = -11.5 + i; add(set, new RoundedBoxGeometry(.62, 2.6 + hash(i) * .3, .12, 2, .04), dkW, [x, 1.2, -9.6], [0, 0, (hash(i + 3) - .5) * .07]) } for (const y of [.8, 2]) add(set, new THREE.BoxGeometry(25, .2, .1), dkW, [0, y, -9.72])
{ // wheelbarrow, scarecrow, barn, trees, hills
  const g = new THREE.Group(); g.position.set(3.6, 0, -3.2); g.rotation.y = -.7; set.add(g); add(g, new RoundedBoxGeometry(1.7, .6, 1.1, 3, .1), rust, [0, .85, 0]); add(g, new THREE.TorusGeometry(.33, .09, 12, 32), M.pupil, [1.2, .36, 0]); for (const z of [-.45, .45]) { add(g, new THREE.CylinderGeometry(.05, .05, 2.8, 8), woodM, [-.4, .62, z], [0, 0, 1.45]); add(g, new THREE.CylinderGeometry(.05, .05, .7, 8), woodM, [-.6, .3, z]) }
  const s = new THREE.Group(); s.position.set(-3.7, 0, -8.8); s.scale.setScalar(1.5); set.add(s); add(s, new THREE.CylinderGeometry(.06, .08, 3.6, 8), woodM, [0, 1.8, 0]); add(s, new THREE.CylinderGeometry(.05, .05, 2.6, 8), woodM, [0, 2.4, 0], [0, 0, 1.55]); add(s, lumpy(new THREE.SphereGeometry(.4, 24, 16), .15, 4, 2), straw, [0, 3.3, 0]); add(s, lumpy(new THREE.CylinderGeometry(.45, .6, 1.4, 20, 8), .2, 3, 5), phys(0x8c3a34, .95), [0, 2.1, 0]); add(s, new THREE.ConeGeometry(.42, .6, 24), straw, [0, 3.8, 0]); add(s, new THREE.CylinderGeometry(.75, .75, .05, 30), straw, [0, 3.55, 0]); for (const q of [-1, 1]) add(s, lumpy(new THREE.CylinderGeometry(.18, .26, 1, 14, 5), .2, 4, q + 3), phys(0x8c3a34, .95), [q * .7, 2.4, 0], [0, 0, q * 1.5])
}
export const farM = []
const far = (geo, c, p, r, s) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false }); m.userData.c = new THREE.Color(c); farM.push(m); return add(set, geo, m, p, r, s, false) }
for (const [x, z, sx, sy, c] of [[-22, -62, 34, 9, 0x5a6a4e], [20, -66, 40, 11, 0x66705a], [-6, -54, 26, 5.5, 0x4a5a3a], [26, -50, 24, 5, 0x44542f]]) far(lumpy(new THREE.SphereGeometry(1, 48, 24), .25, 2, x), c, [x, -.5, z], [0, 0, 0], [sx, sy, 8])
{ const x = 6.8, z = -34; far(new THREE.BoxGeometry(7, 5, 5), 0x7c2a1c, [x, 2.5, z]); const sh = new THREE.Shape(); sh.moveTo(-3.9, 0); sh.lineTo(-2.6, 2); sh.lineTo(0, 3.2); sh.lineTo(2.6, 2); sh.lineTo(3.9, 0); far(new THREE.ExtrudeGeometry(sh, { depth: 5.4, bevelEnabled: false }), 0x4a2b22, [x, 4.9, z - 2.7]); far(new THREE.BoxGeometry(2.2, 3, .1), 0x3b1712, [x, 1.5, z + 2.6]); far(new THREE.BoxGeometry(1.3, 1.2, .1), 0xd9a850, [x, 5.9, z + 2.8]) }
for (let i = 0; i < 9; i++) { const x = -18 + i * 4.4 + hash(i) * 2, h = 2.2 + hash(i + 5) * 1.8; if (Math.abs(x - 6) < 5) continue; far(lumpy(new THREE.IcosahedronGeometry(1, 4), .5, 2, i), [0x3f5230, 0x4a5c33, 0x384a2c][i % 3], [x, h + .6, -30 - hash(i + 2) * 6], [0, 0, 0], [2.2, h, 2]); }
// clods, pebbles, dead leaves around the actors
{ const R = rng(31), CG = [1, 2, 3].map((s) => lumpy(new THREE.IcosahedronGeometry(1, 2), .6, 1.5, s)), dead = new THREE.MeshStandardMaterial({ map: leafTex, color: 0xffa860, side: THREE.DoubleSide, roughness: .9 })
  for (let i = 0; i < 150; i++) { const [x, z] = spot(R, .75), s = (.015 + R() ** 3 * .09); add(set, CG[i % 3], i % 3 ? clod : rock, [x, groundY(x, z) + s * .3, z], [R() * 6, R() * 6, 0], [s, s * .7, s]) }
  for (let i = 0; i < 40; i++) { const [x, z] = spot(R, .95); add(set, leafGeo(.2 + R() * .12, .11, .5), dead, [x, groundY(x, z) + .025, z], [-1.45, 0, R() * 6]) } }
export const fairy = []   // string lights on the fence: round glowing discs behind the faces
for (let i = 0; i < 30; i++) { const x = -8.7 + i * .6, sag = Math.sin(((i % 6) / 6) * Math.PI) * .45; fairy.push(add(set, new THREE.SphereGeometry(.07, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), [x, 3.75 - sag, -9.2], [0, 0, 0], null, false)) }
export const weed = new THREE.Group(); scene.add(weed)   // tumbleweed
{ const m = new THREE.MeshStandardMaterial({ color: 0xa27a42, roughness: 1 }), R = rng(66), G = []; for (let i = 0; i < 60; i++) { const g = new THREE.TorusGeometry(.2 + R() * .24, .008 + R() * .007, 5, 30, 3 + R() * 3); const p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) + .05 * Math.sin(p.getX(j) * 14 + i)); g.rotateX(R() * 6); g.rotateY(R() * 6); g.rotateZ(R() * 6); G.push(g) } const q = mergeGeometries(G); q.computeVertexNormals(); add(weed, q, m) }
export const sprout = new THREE.Group(); scene.add(sprout)
{ const c = new THREE.QuadraticBezierCurve3(V(0, -.02, 0), V(.05, .16, 0), V(0, .3, .02)); add(sprout, new THREE.TubeGeometry(c, 20, .02, 10), phys(0x9ad650, .35, { clearcoat: 1 })); const lm = new THREE.MeshPhysicalMaterial({ map: leafTex, color: 0xeaffb0, emissive: 0x1c3a08, side: THREE.DoubleSide, roughness: .35, clearcoat: 1 }); sprout.lf = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0, .29, .02); sprout.add(g); const q = leafGeo(.27, .19, .3, .3); add(g, q, lm, [0, 0, 0], [.35, -s * .35, 0]); g.s = s; return g }) }
export const clods = Array.from({ length: 18 }, (_, i) => add(scene, lumpy(new THREE.IcosahedronGeometry(1, 2), .6, 1.5, i), clod, [0, 0, 0], [i, i, 0], .02))
export const skies = (() => { const mk = (st, cl, seed) => tex(canvas(2048, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, h * .31, 0, h * .52); st.forEach(([k, c]) => gr.addColorStop(k, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = rng(seed); for (let i = 0; i < 44; i++) { const x = R() * w, y = h * (.33 + R() * .14), s = 26 + R() * 44; for (let k = 0; k < 22; k++) blob(g, x + (R() - .5) * s * 6, y + (R() - .7) * s * .8, s * (.4 + R() * .6), cl[k % 2], .16) } }))
  return { gold: mk([[0, '#2f6a94'], [.4, '#5f8fa0'], [.72, '#c99a6e'], [1, '#e29548']], ['rgba(255,214,160,A)', 'rgba(214,128,84,A)'], 3), dusk: mk([[0, '#0b1430'], [.5, '#1c2b58'], [.85, '#4a4678'], [1, '#7a5574']], ['rgba(70,80,130,A)', 'rgba(110,86,130,A)'], 4), fresh: mk([[0, '#1f6fb4'], [.5, '#4b9ed2'], [.85, '#93cbe0'], [1, '#c9e2d2']], ['rgba(255,255,255,A)', 'rgba(226,236,246,A)'], 5) } })()
export const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), new THREE.MeshBasicMaterial({ map: skies.gold, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -1; dome.rotation.y = 1; scene.add(dome)

// ------------------------------------------------ water: every tear is a stream on a throwing curve, with drops, splashes and puddles
const waterM = new THREE.MeshPhysicalMaterial({ color: 0x9fdcff, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .58, envMap: studioEnv, envMapIntensity: 1.5, emissive: 0x1a5a80, emissiveIntensity: .7 })
waterM.color.set(0x6cc4ff); waterM.opacity = 1; waterM.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float e = 1. - saturate(abs(dot(normal, normalize(vViewPosition)))); gl_FragColor.a = clamp(mix(.26, .92, pow(e, 1.3)) + .7 * max(0., dot(outgoingLight, vec3(.33)) - .55), 0., 1.); }') }
const pudM = new THREE.MeshPhysicalMaterial({ color: 0x24424e, roughness: .06, clearcoat: 1, transparent: true, opacity: .82, envMap: studioEnv, envMapIntensity: .8 })
const NS = 26, streams = Array.from({ length: NS }, () => new Tube(waterM, 22, 8)), pudG = (() => { const g = new THREE.SphereGeometry(1, 40, 10, 0, 6.2832, 0, 1.5708), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + .13 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k) } g.computeVertexNormals(); return g })(), puds = Array.from({ length: NS }, () => add(scene, pudG, pudM, [0, 0, 0], [0, 0, 0], null, false))
streams.forEach((s) => { s.m.castShadow = false })
const ND = 900, dropI = new THREE.InstancedMesh((() => { const g = new THREE.SphereGeometry(1, 20, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 - .62 * y * y : 1; p.setXYZ(i, p.getX(i) * k, y > 0 ? y * 1.5 : y, p.getZ(i) * k) } g.computeVertexNormals(); return g })(), waterM, ND); dropI.frustumCulled = false; scene.add(dropI)
const UP = V(0, 1, 0), GR = 4.6; let nd = 0
export const drop = (p, r, dir, st = 1) => { if (nd >= ND || r < .002) return; O3.position.copy(p); O3.quaternion.setFromUnitVectors(UP, dir && dir.lengthSq() > 1e-6 ? dir.clone().normalize() : UP); O3.scale.set(r, r * st, r); O3.updateMatrix(); dropI.setMatrixAt(nd++, O3.matrix) }
export function water(list, t) {   // list: {p, v, t0, amt}
  nd = 0; streams.forEach((s) => (s.m.visible = false)); puds.forEach((s) => (s.visible = false))
  list.slice(0, NS).forEach(({ p, v, t0, amt = 1 }, n) => {
    const age = t - t0; if (age < .03) return
    const tl = (v.y + Math.sqrt(v.y * v.y + 2 * GR * Math.max(.02, p.y))) / GR, A = Math.min(age, tl), at = (a) => V(p.x + v.x * a + Math.sin(a * 9 - t * 17 + n) * .02 * a, p.y + v.y * a - .5 * GR * a * a, p.z + v.z * a + Math.cos(a * 8 - t * 15 + n) * .02 * a)
    const s = streams[n]; s.m.visible = true; s.set(Array.from({ length: 22 }, (_, i) => at(A * i / 21)), (i) => .044 * amt * (.8 + .16 * Math.sin(i * .85 - t * 34 + n)) * (i === 0 ? .7 : 1) * (1 - .55 * (i / 21) ** 2) * (i === 21 && age < tl ? .1 : 1))
    for (let j = 0; j < 22; j++) { const a = ((t * .9 + j / 22 + hash(n * 7 + j) * .06) % 1) * tl; if (a > age) continue; const q = at(a), e = .22 * a; q.add(V((hash(j + n * 31) - .5) * e, (hash(j + n * 17) - .5) * e, (hash(j + n * 13) - .5) * e)); if (q.y > .01) drop(q, .019 * amt * (.6 + hash(j * 3 + n)), V(-v.x, GR * a - v.y, -v.z), 1.25) }
    if (age > tl) { const L = at(tl), g = ss(0, 2, age - tl); puds[n].visible = true; puds[n].position.set(L.x, .004, L.z); puds[n].scale.set(.1 + .32 * g * amt, .014, .1 + .28 * g * amt); for (let j = 0; j < 9; j++) { const ph = (t * 2.4 + hash(j + n * 9)) % 1, a = hash(j * 5 + n) * 6.28, r = ph * (.12 + hash(j) * .2); drop(V(L.x + Math.cos(a) * r, .02 + ph * (1 - ph) * (.5 + hash(j + 2) * .6), L.z + Math.sin(a) * r), .015 * (1 - ph * .5) * amt) } }
  })
}
export const flushDrops = () => { dropI.count = nd; dropI.instanceMatrix.needsUpdate = true }
