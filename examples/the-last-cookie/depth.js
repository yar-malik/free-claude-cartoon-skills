// depth.js: more layers for the village, and the burning crumbs. Everything is set per frame, no timers.
//   const D = depth(scene, village)   D.set(t, { dark:0..1, wind })   hillside houses, castle, windmill, chimney smoke, mist between the rows, birds
//   D.near(camera, name, x, y, dist, { s, rot })   'branch' | 'lantern' | 'barrel' | 'pumpkin' close to the lens. x, y = -1..1 on the screen
//   D.debris(t, k)    torn-out stones, a house and trees that hang in the sky at different distances (aura shots)
//   D.rain(t, k, o)   burning crumbs that fall out of the sky with a tail of fire
//   D.ground(dark)    the cobbles: dark = matt stone without any light edge, so that only the cracks glow
//   D.reset()         hides the near things, the debris and the rain
import { THREE, V3, mix, hash, rbox, cyl, ball, tube, Swarm, bake } from './lib.js'
import * as W from './village.js'
import { vinyl } from './face.js'
const PI = Math.PI, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o })
export function depth(scene, T) {
  const g = new THREE.Group(); scene.add(g)
  const add = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); g.add(o); return o }
  // ---- the cobbles. vinyl() adds a white edge at flat angles, and a street is ALL flat angles: that was the snow
  const gr = T.group.children[0], cob = gr.material
  const day = vinyl(0xffffff, { edge: 0.06, roughness: 0.85, clearcoat: 0, sheen: 0, map: cob.map, bumpMap: cob.bumpMap, bumpScale: 7 })
  const night = new THREE.MeshStandardMaterial({ color: 0x4e4468, roughness: 1, metalness: 0, envMapIntensity: 0.25, map: cob.map, bumpMap: cob.bumpMap, bumpScale: 9 })
  // ---- a second village on the slope
  const C = [[0xf3dfba, 0xc4503a], [0xefc9a0, 0x5c6f9a], [0xf6d8a8, 0x8a4a5a], [0xf7e8c8, 0xb8622e]]
  const sl = [[-10.5, 2.0, -25, 0.7], [11, 2.4, -24, -0.7], [-14, 4.2, -33, 0.5], [7.6, 3.2, -37, -0.3], [14.5, 5.0, -35, -0.5], [-7.4, 3.6, -39, 0.25], [-19, 6.4, -40, 0.4], [20, 7, -41, -0.4]]
  sl.forEach(([x, y, z, ry], i) => { const [wall, roof] = C[i % 4]; add(W.house({ wall, roof, seed: i + 4, w: 2.8, h: 1.6 }), x, y, z, ry, 1.15); const m = ball(g, std(0x9a6a34), 4.4, x, y - 3.6, z - 0.6, 1.2, 0.85, 0.9, 24); m.castShadow = false })
  // ---- castle on the hill, flags on top
  const cas = new THREE.Group(), st = std(0xb9a08c), rf = std(0x5c5f92), wn = new THREE.MeshBasicMaterial({ color: 0xffc060 }), fl = std(0xd0392b, { side: THREE.DoubleSide })
  rbox(cas, st, 9, 5, 3, 0, 2.5, 0, 0.1); for (let i = 0; i < 8; i++) rbox(cas, st, 0.7, 0.7, 3.1, -4 + i * 1.15, 5.3, 0, 0.05)
  for (const [x, h, r] of [[-4.6, 8, 1.15], [4.6, 9.5, 1.25], [-1.3, 12, 1.35], [1.9, 7.5, 0.95]]) { cyl(cas, st, r, r * 1.1, h, x, h / 2, 0.6, 20); cyl(cas, st, r * 1.2, r * 1.2, 0.6, x, h, 0.6, 20); cyl(cas, rf, 0.02, r * 1.4, r * 2.9, x, h + r * 1.7, 0.6, 20); for (let k = 0; k < 3; k++) rbox(cas, wn, 0.28, 0.6, 0.1, x, h * 0.45 + k * 1.3, 0.6 + r * 1.06, 0.02); rbox(cas, fl, 1.1, 0.5, 0.04, x + 0.6, h + r * 3.3, 0.6, 0.01) }
  const castle = add(bake(cas), 12.5, 7.5, -61, -0.15, 1.05)
  // ---- windmill on the other hill
  const mill = new THREE.Group(); cyl(mill, std(0xf0dcb8), 1.3, 2.1, 6.5, 0, 3.2, 0, 20); cyl(mill, std(0xa8402c), 0.05, 1.6, 1.9, 0, 7.3, 0, 20); const sails = new THREE.Group(); sails.position.set(0, 6.3, 1.9); mill.add(sails)
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * PI / 2; rbox(a, std(0x6a3c22), 0.18, 4.6, 0.12, 0, 2.3, 0, 0.03); rbox(a, std(0xfff0d8), 0.95, 3.6, 0.06, 0.5, 2.6, 0, 0.02); sails.add(a) } add(mill, -15.5, 8.6, -53, 0.25, 1.35)
  // ---- mist between the rows, smoke out of the chimneys, birds
  const soft = W.halo(0xffffff, 1, 1).material.map, mist = [[-4, 1.6, -13, 17, 3.4], [5, 2.2, -21, 24, 5], [-6, 3.4, -30, 34, 7], [7, 6, -43, 60, 10], [-9, 9.5, -52, 80, 12]].map(([x, y, z, w, h]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, fog: false, opacity: 0.4 })); s.userData.fx = true; s.scale.set(w, h, 1); s.userData.p = [x, y, z]; g.add(s); return s })
  const smoke = []; for (const [k, [x, y, z]] of [[-6.2, 6.6, -9.4], [6.3, 6.8, -10.6], [-10.5, 8.4, -25.4], [8.4, 9.6, -37.4]].entries()) for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.3 })); s.userData = { fx: true, p: [x, y, z], i, k }; g.add(s); smoke.push(s) }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0.3, 0, 0, 0, 0.18, 0, 0, -0.18, 1, 0.3, 0, 0, 0, -0.18, 0, 0, 0.18], 3)); bg.computeVertexNormals(); const birds = new Swarm(g, bg, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 16); birds.m.castShadow = false
  // ---- things near the lens
  const lg = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.42, -0.05, 0, 0.55); s.quadraticCurveTo(-0.42, -0.05, 0, -0.5); return new THREE.ShapeGeometry(s, 5) })()
  const branch = new THREE.Group(); { tube(branch, std(0x5a3a24), [[1.6, 0.5, 0], [0.8, 0.2, 0.05], [0, -0.05, 0], [-0.9, -0.5, 0.05]], 0.035); const sw = new Swarm(branch, lg, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.7 }), 150); for (let i = 0; i < 150; i++) { const u = hash(i + 70), x = mix(1.5, -1, u), y = mix(0.45, -0.52, u) + (hash(i + 5) - 0.5) * 0.6; sw.add(x + (hash(i) - 0.5) * 0.3, y, (hash(i + 9) - 0.5) * 0.5, 0.2 + hash(i + 2) * 0.14, hash(i + 3) - 0.5, hash(i + 4) - 0.5, hash(i + 6) * 6, [0xe8762a, 0xf2a032, 0xd9482a, 0xf7c64a][i % 4]) } sw.commit() }
  const near = { branch, lantern: W.lantern(), barrel: W.barrel(), pumpkin: W.pumpkin(1.3) }, h0 = { lantern: 2.43, barrel: 0.5, pumpkin: 0.25, branch: 0 }
  for (const o of Object.values(near)) { const w = new THREE.Group(); scene.add(w); w.add(o); o.userData.w = w; o.traverse((q) => { q.castShadow = false }); w.visible = false }
  // ---- stones, a house and trees in the sky
  const db = new THREE.Group(); scene.add(db); const rk = new Swarm(db, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { roughness: 0.95, flatShading: true }), 90), big = [[W.house({ seed: 3, wall: 0xefc9a0, roof: 0xc4503a, w: 2.6, h: 1.5 }), -8.5, 11, -21, 0.9], [W.tree({ seed: 5, color: 0xd9482a, n: 700 }), 7.6, 9.5, -17, 1], [W.house({ seed: 6, wall: 0xf6d8a8, roof: 0x5c6f9a, w: 2.6, h: 1.5 }), 12.5, 19, -36, 1.2], [W.tree({ seed: 8, n: 500 }), -14, 19, -33, 1.3]]
  for (const [o, , , , s] of big) { o.scale.setScalar(s); const c = ball(o, std(0x6a5474, { flatShading: true }), 1.9, 0, -1.1, 0, 1.15, 0.75, 1, 8); c.castShadow = false; db.add(o) }
  // ---- burning crumbs
  const rn = new THREE.Group(); scene.add(rn); const N = 130, cr = new Swarm(rn, new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff5a10, emissiveIntensity: 1.5, roughness: 0.9, fog: false }), N), tl = new Swarm(rn, new THREE.ConeGeometry(1, 1, 7, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), N * 2); cr.m.castShadow = false; cr.m.userData.fx = true; tl.m.userData.fx = true; tl.m.castShadow = false
  const q = new THREE.Object3D(), R = V3(), U = V3(), Fw = V3(), col = new THREE.Color()
  return {
    set(t, o = {}) { const k = o.dark ?? 0, w = o.wind ?? 0.2; castle.position.y = k > 0.5 ? 7.5 : 11.5; sails.rotation.z = -t * (0.5 + k * 3); wn.color.set(k ? 0xffd080 : 0xffc060).multiplyScalar(1 + k)
      mist.forEach((s, i) => { const [x, y, z] = s.userData.p; s.position.set(x + Math.sin(t * 0.3 + i) * 1.2, y, z); s.material.color.set(k > 0.5 ? 0x7a3fd0 : 0xffc890); s.material.opacity = k > 0.5 ? 0.2 : 0.34 })
      for (const s of smoke) { const { p, i, k: n } = s.userData, a = ((t * 0.22 + i / 7 + n * 0.31) % 1); s.position.set(p[0] + a * a * (1 + w * 4) + Math.sin(t + i) * 0.1, p[1] + a * 3, p[2]); s.scale.setScalar(0.5 + a * 1.9); s.material.opacity = (k > 0.5 ? 0.16 : 0.32) * Math.sin(a * PI); s.material.color.set(k > 0.5 ? 0xa080d0 : 0xfff0e0) }
      birds.reset(); if (k < 0.5) for (let i = 0; i < 9; i++) birds.add(((i * 1.5 + t * 1.6 + hash(i) * 2) % 26) - 13, 15 + Math.abs(i - 4) * -0.5 + hash(i + 4), -34 - hash(i) * 3, [0.42, 0.42 * Math.sin(t * 11 + i * 2), 0.42], 0, 0.3, 0, 0x5a4660); birds.commit() },
    ground(d) { gr.material = d ? night : day },
    near(cam, name, x, y, d, o = {}) { const w = near[name].userData.w, h = Math.tan(cam.fov * PI / 360) * d; cam.matrixWorld.extractBasis(R, U, Fw); w.visible = true; w.position.copy(cam.position).addScaledVector(Fw, -d).addScaledVector(R, x * h * cam.aspect).addScaledVector(U, y * h); w.quaternion.copy(cam.quaternion); w.rotateZ(o.rot ?? 0); w.scale.set((o.s ?? 1) * (o.flip ? -1 : 1), o.s ?? 1, o.s ?? 1); near[name].position.y = -h0[name] },
    debris(t, k) { db.visible = k > 0.01; if (!db.visible) return; rk.reset()
      for (let i = 0; i < 90; i++) { const z = 1 - hash(i + 11) ** 0.8 * 40, sd = i % 2 ? 1 : -1, x = sd * (2.6 + hash(i) * 5 - z * 0.3), y = (1.5 + hash(i + 31) * (5 - z * 0.5)) * k + Math.sin(t * 1.2 + i) * 0.15, s = (0.07 + hash(i + 51) ** 3 * 0.42) * (1 - z * 0.045); rk.add(x, y, z, [s, s * (0.6 + hash(i + 2) * 0.5), s], t * (hash(i + 5) - 0.5) + i, t * 0.5 + i, i, [0x7a6488, 0x5c4a70, 0x94789c][i % 3]) } rk.commit()
      big.forEach(([o, x, y, z], i) => { o.position.set(x, y * k + Math.sin(t * 0.9 + i * 2) * 0.35, z); o.rotation.set(0.18 * Math.sin(t * 0.5 + i), t * 0.15 + i, (i % 2 ? -1 : 1) * 0.28) }) },
    rain(t, k, o = {}) { rn.visible = k > 0.01; if (!rn.visible) return; cr.reset(); tl.reset(); const v0 = o.speed ?? 11, H = 26
      for (let i = 0; i < N; i++) { const far = hash(i + 21), z = (o.z ?? 1.5) - far ** 1.3 * 40, v = v0 * (0.7 + hash(i + 3) * 0.6), y = H - ((t * v + hash(i + 61) * H) % H), sd = hash(i) > 0.5 ? 1 : -1, x = (o.x ?? 0) + sd * ((o.gap ?? 1.9) + hash(i + 8) * (4.5 - z * 0.45)) - (y / H) * 2.5, s = (0.045 + hash(i + 14) ** 2 * 0.15) * k * (1 - z * 0.05)
        cr.add(x, y, z, s, t * 7 + i, t * 5 + i, i, [0xd98a3a, 0xa85a20, 0x5a2a12][i % 3])
        for (const [w, L, c, e] of [[1.15, 9 + hash(i + 7) * 6, 0xff6a18, 1.3], [0.6, 5, 0xffd070, 2.2]]) { tl.add(x, y, z, [s * w, s * L, s * w], 0, 0, 0.096); tl.m.setColorAt(tl.i - 1, col.set(c).multiplyScalar(e * (0.75 + 0.25 * Math.sin(t * 40 + i * 3)))) } } cr.commit(); tl.commit() },
    reset() { for (const o of Object.values(near)) o.userData.w.visible = false; db.visible = rn.visible = false },
  }
}
