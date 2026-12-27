import { THREE, V3, hash, cl, ss, mix, eo, back, tex } from './lib.js'
import { cinematic } from './cinematic.js'
import { cast } from './people.js'
import { aimLights } from './skin.js'
import { buildSet, lantern } from './set.js'
import { bear } from './bear.js'
const TL = window.TL, ev = TL.ev
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.08, 60); scene.background = new THREE.Color(0x131c48); scene.fog = new THREE.Fog(0x131c48, 6, 20)
{ // a dark studio for reflections: a few small softboxes
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0a0e24, side: THREE.BackSide })))
  for (const [x, y, z, w, h, c, k] of [[-7, 5, 4, 3, 4, 0x7fb0ff, 9], [7, 3, 5, 2, 3, 0xffb060, 9], [0, 8, -4, 5, 2, 0x6f9cff, 7], [5, 5, -7, 2, 4, 0x8fd0ff, 7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.03).texture
}
const R = buildSet(scene), pim = cast().pim, B = bear(), lan = lantern(scene); scene.add(pim.root, B.root)
// ---- lights: always the same number, only their strength changes
const hemi = new THREE.HemisphereLight(0x5570d8, 0x2a1c50, 1); scene.add(hemi)
const spot = (c, ang, pen, map) => { const l = new THREE.SpotLight(c, 0, 0, ang, pen, 2); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; l.shadow.radius = 2; l.shadow.camera.near = 0.3; l.shadow.camera.far = 22; if (map) l.map = map; scene.add(l, l.target); return l }
const bars = tex(512, 512, (g, w, h) => { g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(256, 256, 170, 235, 0, 0, 7); g.fill(); g.fillStyle = '#05070c'; for (const x of [170, 256, 342]) g.fillRect(x - 11, 0, 22, h); for (const y of [150, 256, 362]) g.fillRect(0, y - 11, w, 22) }, {})
const key = spot(0xffa95c, 0.6, 0.45), moon = spot(0x7fb0ff, 0.42, 0.3, bars), rim = new THREE.DirectionalLight(0x6fa8ff, 2); scene.add(rim, rim.target)
const pt = (c, d) => { const l = new THREE.PointLight(c, 0, d, 2); scene.add(l); return l }
const lp = pt(0xff9a45, 7), gp = pt(0x3dff78, 9), room = pt(0xffb060, 14), sc1 = pt(0xff9440, 5), sc2 = pt(0xff9440, 5), can = pt(0xffa04a, 6); const doorSc = [[-1.5, 2.1, 0.55], [1.5, 2.1, 0.55]], hallSc = [[-0.9, 3.0, 8.2], [0.9, 2.6, 11.5]]
// ---- air
const dotT = tex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.4, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) }, {})
const air = new THREE.Group(); scene.add(air); const ND = 170, dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3))
const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotT, size: 0.032, color: 0xaec8ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; air.add(dust)
const FD = 60, fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FD * 3), 3)); const fall = new THREE.Points(fg, new THREE.PointsMaterial({ map: dotT, size: 0.05, color: 0xcfd8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })); fall.frustumCulled = false; air.add(fall)
const shaftT = tex(128, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h) }, {})
const shafts = []; for (const z of [4.95, 9.75]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 4.6), new THREE.MeshBasicMaterial({ map: shaftT, color: 0x6f9cff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); const a = V3(-2.05, 3.1, z - 0.3 + i * 0.2), b = V3(1.4, 0, z - 1.5 + i * 0.25); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V3(0, -1, 0), b.clone().sub(a).normalize()); m.rotateY(i * 0.8); air.add(m); shafts.push(m) }
const mistT = tex(512, 512, (g, w, h, r) => { for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, R0 = 30 + r() * 70; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R0); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x + dx - R0, y + dy - R0, R0 * 2, R0 * 2) } } }, { rep: [1, 3] })
const mist = [0, 1, 2].map((i) => { const t = mistT.clone(); t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 15), new THREE.MeshBasicMaterial({ map: t, color: 0x5f7fd8, transparent: true, opacity: 0.17, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.08 + i * 0.1, 7.6); air.add(m); return m })
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, color: 0xff8a30, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); air.add(halo)
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920, bloom: 0.1, vignette: 0.34, contrast: 1.08 })
for (const p of fx.composer.passes) if (p === fx.bokeh || p.constructor.name === 'GTAOPass') { const f = p.render.bind(p); p.render = (...a) => { air.visible = false; f(...a); air.visible = true } }
// ---- helpers
const line = (who, t) => { for (const l of TL.lines) if (l.who === who && t >= l.start && t < l.start + l.dur) { const x = (t - l.start) * 30, i = Math.floor(x); return mix(l.env[i] || 0, l.env[i + 1] || 0, x - i) } return 0 }
const N = (t, k) => Math.sin(t * 1.7 + k) * 0.5 + Math.sin(t * 2.9 + k * 2.3) * 0.3 + Math.sin(t * 5.1 + k * 3.1) * 0.2
const blinkAt = (t, ts) => Math.max(0, ...ts.map((b) => 1 - Math.abs(t - b) / 0.07))
const sig = [0, 0, 0], LK = V3(), foc = V3()
// WIDE: per shot [lens x, size (< 1 = bigger subject), roll, metres lower, aim shift x]. Wider lens + closer camera keeps the framing and exaggerates depth
let sid = 1
const WIDE = { 1: [1.55, 1.08, 6, 0.06, 0.03], 2: [1.45, 0.95, -7, 0.35], 3: [1.25, 1.12, 9, 0.0], 4: [1.5, 0.95, -10, 0.35], 5: [1.45, 0.95, -11, 0.35], 6: [1.55, 1.05, 10, 0.05, -0.08], 8: [1.45, 0.95, -13, 0.4], 9: [1.6, 1.2, 14, -0.1, -0.13], 11: [1.55, 0.9, -10, 0.05], 12: [1.45, 0.9, 0, 0.4], 13: [1.18, 1.08, 0, -0.35], 14: [1.45, 0.93, 4, 0.2] }
function cam(p, q, fov, roll = 0, sh = 0, t = 0) {
  const w = WIDE[sid]; if (w) { const nf = fov * w[0], k = Math.tan(fov * Math.PI / 360) / Math.tan(nf * Math.PI / 360) * w[1]; p = p.map((v, i) => q[i] + (v - q[i]) * k); p[1] = Math.max(0.12, p[1] - w[3]); fov = nf; roll = w[2]; if (w[4]) q = [q[0] + w[4], q[1], q[2]] }
  camera.position.set(p[0] + N(t * 0.6, 1) * 0.012, p[1] + N(t * 0.6, 2) * 0.012, p[2]); if (sh) { camera.position.x += Math.sin(t * 91) * sh; camera.position.y += Math.sin(t * 77 + 1) * sh } camera.fov = fov; camera.up.set(0, 1, 0); camera.lookAt(LK.set(...q)); camera.rotateZ(roll * Math.PI / 180); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true) }
let flick = 1
function pimAt(x, z, yaw, o, t, lanOn = true) {
  pim.root.visible = true; pim.root.position.set(x, o.up || 0, z); pim.root.rotation.y = yaw
  const tr = o.tremble || 0, sp = line('PIM', t), b = Math.sin(t * 2.6) * 0.008
  const q = { ...o, t, lean: [(o.lean?.[0] || 0) + b, o.lean?.[1] || 0, (o.lean?.[2] || 0) + Math.sin(t * 47) * 0.006 * tr], head: [(o.head?.[0] || 0) + Math.sin(t * 53) * 0.008 * tr, (o.head?.[1] || 0) + Math.sin(t * 41) * 0.012 * tr, o.head?.[2] || 0], open: Math.max(o.open || 0, sp * 0.95) }
  for (const k of ['L', 'R']) if (q[k]) q[k] = { ...q[k], p: q[k].p.map((v, i) => v + Math.sin(t * (49 + i * 7) + i) * 0.007 * tr) }
  pim.pose(q); pim.ex.hat.position.copy(pim.ex.hat0); pim.ex.hat.position.y += 0.06; pim.ex.hat.position.z -= 0.07; pim.ex.hat.rotation.set(-0.42, 0, 0.06); pim.legs.forEach((l, i) => l.ft.userData.sq.scale.set(1 + (o.sq?.[i] || 0) * 0.35, 1 - (o.sq?.[i] || 0) * 0.4, 1 + (o.sq?.[i] || 0) * 0.2))
  pim.root.updateMatrixWorld(true)
  if (lanOn) { const h = pim.arms[1].h; lan.g.visible = true; h.localToWorld(lan.g.position.set(0, 0.1, 0.035)); lan.g.rotation.set(Math.sin(t * 3.1) * 0.07 * (1 + tr) + Math.sin(t * 43) * 0.02 * tr, yaw, Math.sin(t * 3.7 + 1) * 0.09 * (1 + (o.swing || 0))); lan.g.updateMatrixWorld(true) }
}
const lf = V3(), keyDir = V3()
// L: strengths and directions for this shot. key/rim = directions from the subject to the light
function light(s, o) {
  const H = o.hard; if (H) o = { ...o, lan: (o.lan ?? 4.5) * 0.45, amb: (o.amb ?? 1.25) * 0.6, env: (o.env ?? 0.8) * 0.7, ki: (o.ki ?? 38) * 1.15, lift: 0.62, edge: [0.0, 0.17] } // hard = face shots: crisp key, dark shadow side
  key.penumbra = H ? 0.2 : 0.45; key.shadow.radius = H ? 1.2 : 2; keyDir.set(...o.key)
  const f = o.flick ?? flick, lpw = (o.lan ?? 4.5) * f
  lan.gl.emissiveIntensity = 3 * f + 0.02; lan.gs.material.opacity = 0.32 * f; lan.g.localToWorld(lf.set(0, -0.29, 0)); lp.position.copy(lf); lp.intensity = lan.g.visible ? lpw : 0; halo.position.copy(lf); halo.visible = lan.g.visible; halo.material.opacity = 0.32 * f; halo.scale.setScalar(1.25)
  key.color.set(o.kc || 0xffa95c); key.intensity = 1.3 * (o.ki ?? 38) * (o.kf ?? f); const kD = H === 1 ? 1.4 : 3; if (H) key.intensity *= (kD / 3) ** 2; key.position.set(s.x + o.key[0] * kD, s.y + o.key[1] * kD, s.z + o.key[2] * kD); key.target.position.copy(s); key.target.updateMatrixWorld(); key.angle = o.ka || (H === 1 ? 0.95 : 0.6)
  rim.color.set(o.rc || 0x6fa8ff); rim.intensity = 2 * (o.ri ?? 3.2); rim.position.set(s.x + o.rim[0] * 6, s.y + o.rim[1] * 6, s.z + o.rim[2] * 6); rim.target.position.copy(s); rim.target.updateMatrixWorld()
  moon.intensity = o.moon ?? 160; moon.position.set(...(o.mp || [-3.6, 5.2, 6.6])); moon.target.position.set(...(o.mt || [0.6, 1.2, 0])); moon.target.updateMatrixWorld()
  hemi.intensity = 0.75 * (o.amb ?? 1.25); hemi.color.set(o.hc || 0x5570d8); hemi.groundColor.set(o.gc || 0x2a1c50); scene.environmentIntensity = o.env ?? 0.8
  gp.intensity = o.green || 0; gp.position.set(...(o.gpos || [0, 0.35, 0.5])); room.intensity = o.room || 0; room.position.set(...(o.rp || [0, 3.4, -3.2])); room.color.set(o.roomc || 0xffb060); sc1.intensity = sc2.intensity = o.hall ?? o.sc ?? 5; sc1.distance = sc2.distance = o.hall ? 9 : 5; [sc1, sc2].forEach((l, i) => l.position.set(...(o.hall ? hallSc : doorSc)[i]))
  can.intensity = o.can || 0; if (o.can) B.can.localToWorld(can.position.set(0, 0.42, 0.05))
  const fd = camera.position.distanceTo(s); scene.fog.near = fd + (o.near ?? 3); scene.fog.far = fd + (o.far || 17); scene.fog.color.set(o.fog || 0x16215a); scene.background.set(o.fog || 0x16215a)
  aimLights(camera, { key: o.key, rim: o.rim, rc: o.rrc || o.rc || 0x7fb4ff, ri: 1.3 * (o.rs ?? 2.6), lift: o.lift ?? 1.1, edge: o.edge }); fx.setAperture(o.ap ?? 0.09)
}
const reset = () => { lan.g.visible = pim.root.visible = B.root.visible = false; R.door.rotation.y = 0; R.door.position.x = -1.07; R.sign.rotation.z = 0; R.num.position.z = 0.09; R.handle.rotation.set(0, 0, 0); R.gap.visible = R.spill.visible = false; R.feet.forEach((f, i) => { f.visible = R.fsh[i].visible = false }); R.dorm.visible = false; dust.material.color.set(0xaec8ff); fall.visible = false; doorPaw.visible = eyeA.visible = false; bigFeet.forEach((f) => { f.visible = false }); R.door.position.y = 0; R.gap.scale.set(1, 1, 1); R.gap.position.set(0, 0.1, -0.3); R.slip.forEach((s, i) => { s.position.set(1.0 + i * 0.45, 0.035, 0.62); s.rotation.set(0, 0.12 - i * 0.3, 0); s.scale.setScalar(1.05) }); R.dolls.forEach((d, i) => d.head.rotation.set(0, 0, i ? 0.1 : -0.05)); pim.legs.forEach((l) => { l.ft.visible = true }) }
import { paw, fur } from './bear.js'
import { finish } from './skin.js'
const doorPaw = new THREE.Group(); { const p = paw(doorPaw, 5); doorPaw.p = p; fur(p, [[0, -0.3, -0.05, 0.21, 0.5, 0.2, 1100, 0.13, 0xb9773c, -0.8]], null, 9); finish(doorPaw); R.door.add(doorPaw) }
const eyeA = new THREE.Group(); scene.add(eyeA); eyeA.m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.9, 0.45), fog: false }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.CircleGeometry(s < 0 ? 0.12 : 0.095, 30), eyeA.m); o.position.x = s * 0.2; eyeA.add(o) }
{ // every toy that acts gets the character shader too (own copies of the materials, so the props keep theirs)
  const own = new Map(); for (const g of [...R.dolls.map((d) => d.g), ...R.kids.map((k) => k.h)]) { g.traverse((o) => { if (o.isMesh && o.material.isMeshPhysicalMaterial) { if (!own.has(o.material)) { const c = o.material.clone(); c.userData = { kind: 'hard', rim: 0.8 }; own.set(o.material, c) } o.material = own.get(o.material) } }); finish(g) }
}
// the two huge feet under the door
const bigFeet = [-1, 1].map((s) => { const g = new THREE.Group(); scene.add(g); g.toes = []
  fur(g, [[0, 0.23, -0.1, 0.4, 0.29, 0.5, 5200, 0.12, 0xb06a32, 1.5]], null, 90 + s)
  const cm = new THREE.MeshPhysicalMaterial({ color: 0xfff0c8, roughness: 0.22, clearcoat: 1, userData: { kind: 'hard', rim: 0.6 } })
  for (let i = -1; i < 2; i++) { const q = new THREE.Group(); q.position.set(i * 0.29, 0.17, 0.36 - Math.abs(i) * 0.09); q.rotation.y = i * 0.32; g.add(q); fur(q, [[0, 0, 0, 0.15, 0.16, 0.2, 1300, 0.075, 0xc98a4a, 1.3]], null, 95 + s * 4 + i); const c = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.4, 18, 8).translate(0, 0.2, 0), cm); { const a = c.geometry.attributes.position; for (let k = 0; k < a.count; k++) a.setZ(k, a.getZ(k) - a.getY(k) ** 2 * -0.9); c.geometry.computeVertexNormals() } c.rotation.x = 1.3; c.position.set(0, 0.03, 0.14); c.castShadow = true; q.add(c); g.toes.push(q) }
  finish(g); return g })
const LANT = { p: [0.42, 1.17, 0.3], dir: [0.15, 0.1, 1], palm: [-1, 0, 0], curl: 0.95 }
const falls = (t, ts, y, w) => { fall.visible = true; const a = fg.attributes.position; for (let i = 0; i < FD; i++) { const q = t - ts[i % ts.length] - hash(i) * 0.1; if (q < 0) a.setXYZ(i, 0, -5, 0); else a.setXYZ(i, (hash(i + 7) - 0.5) * w + Math.sin(q * 3 + i) * 0.03, y - 0.25 * hash(i + 3) - q * (0.5 + hash(i + 1) * 1.2), 0.12 + hash(i + 2) * 0.35) } a.needsUpdate = true }
const hit = (t, ts, d = 14) => ts.reduce((s, k) => t >= k ? s + Math.exp(-(t - k) * d) * Math.cos((t - k) * 60) : s, 0)

const SHOTS = {
  1(t, u) { // hook: the whisper to the lens
    const d = ss(0.95, 1.2, t) * (1 - ss(1.5, 1.65, t)), z = mix(3.15, 2.85, ss(0, 1, u))
    pimAt(-0.08, 3.6, 0.3 + d * 0.12, { tremble: 1, lean: [0.12, 0, 0.03], head: [-0.08, -0.2 - d * 0.35, -0.08], look: [mix(0.12, -1, d), 0.02], lid: -0.05, brow: 0.7, tilt: 1.1, smile: -0.6, w: 1.05, blink: 0, eyes: 1.14, pupil: 1.3, open: 0.15 + line('NARR', t) * 0.95, L: LANT, R: { p: [-0.36, 1.03, 0.36], dir: [0.22, 1, 0.1], palm: [0.9, 0, -0.4], curl: 0.12 } }, t)
    cam([0.42, 1.2, 3.6 + z], [0.03, 1.3, 3.6], 40, 2, 0, t); light(pim.facePos(foc), { hard: 1, key: [0.95, 0.3, 0.5], rim: [-0.75, 0.5, -0.6], sc: 9, ki: 30, moon: 220 })
  },
  2(t, u) {
    R.sign.rotation.z = Math.sin(t * 3.2) * 0.05; const q = ss(0.35, 0.75, u); R.dolls[0].head.rotation.y = mix(-0.5, 0.75, q); R.dolls[1].head.rotation.y = mix(0.4, -0.5, q)
    cam([mix(0.35, 0.2, u), 0.95, mix(7.0, 5.7, ss(0, 1, u))], [0.1, 1.72, 0], 46, -2.5, 0, t); foc.set(0, 2, 0.1); light(foc, { key: [0.2, 0.3, 0.9], rim: [-0.6, 0.6, 0.4], ki: 26, kf: 1, ri: 0.7, moon: 420, sc: 7, ap: 0.12, amb: 1.5 }); R.gap.visible = false
  },
  3(t, u) { // red shoes
    const T0 = ev.steps, w = 0.42; let i = Math.floor((t - T0[0]) / w + 1e-6); const k = cl((t - T0[0]) / w - i), feet = [], sq = [], Z = 5.2 - (t - T0[0]) * 0.62
    for (let s = 0; s < 2; s++) { const on = (((i % 2) + 2) % 2) === s, m = cl((k - 0.35) / 0.65), z0 = 0.24; feet.push(on ? [s ? -0.15 : 0.15, 0, mix(z0, 0, k), s ? -0.25 : 0.25, 0] : [s ? -0.15 : 0.15, Math.sin(m * Math.PI) * 0.17, mix(0, z0, ss(0, 1, m)), s ? -0.25 : 0.25, mix(0, -0.45, Math.sin(m * Math.PI))]); sq.push(on ? Math.exp(-k * 7) * 1.1 : 0) }
    pimAt(0.02, Z, Math.PI, { tremble: 0.6, feet, sq, y: -0.03 - 0.03 * Math.cos(k * 6.28), lean: [0.05, 0, Math.sin((i + k) * Math.PI) * 0.06], head: [0.22, Math.sin(t * 2.2) * 0.25, 0.05], look: [Math.sin(t * 4) * 0.7, -0.35], lid: -0.02, brow: 1.1, tilt: 1.1, smile: -0.8, w: 1, eyes: 1.12, pupil: 1.25, swing: 2, L: { ...LANT, p: [0.45, 0.98, 0.34] }, R: { p: [-0.42, 0.95, 0.2], dir: [-0.5, 0.6, 0.6], palm: [0, -1, 0.4], curl: 0.1 } }, t)
    cam([0.42, 0.2, Z - 2.0], [-0.02, 0.98, Z], 60, 3, 0, t); foc.set(0, 0.5, Z - 0.1); light(pim.facePos(), { hard: 1, key: [-0.75, 0.35, -0.85], rim: [0.7, 0.6, 0.55], ki: 42, moon: 260, mt: [0.4, 0, 3.2], hall: 26, ap: 0.1, amb: 1.5 })
  },
  4(t, u) { // three o'clock
    const q = ss(0.45, 0.62, u); R.ceyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.135 + mix(Math.sin(t * Math.PI * 2) * 0.03, -0.037, q) })
    const g = hit(t, [ev.gong], 6) * 0.02; R.clock.rotation.z = g
    cam([mix(-1.25, -0.95, ss(0, 1, u)), 2.1, 5.85], [2.0, 2.55, 4.93], 38, -5, 0, t); foc.set(1.9, 2.77, 4.95); light(foc, { key: [-0.9, -0.1, 0.45], rim: [-0.5, 0.4, -0.7], ki: 30, kf: 1, ri: 1.8, moon: 60, sc: 6, amb: 1.6 })
  },
  5(t, u) { // knock, knock, knock
    const h = hit(t, ev.knocks) + hit(t, ev.knocks2) * 0.6; R.door.rotation.y = -h * 0.012; R.sign.rotation.z = h * 0.13 + Math.sin(t * 9) * 0.03 * ss(0, 0.1, u) * (1 - u * 0.7); R.num.position.z = 0.09 + Math.abs(h) * 0.05
    falls(t, ev.knocks, 3.6, 2.2); R.gap.visible = R.spill.visible = true; const g = ss(0.1, 0.5, u); R.gap.material.color.setRGB(0.16 * g, 1.6 * g, 0.4 * g); R.spill.material.opacity = 0.5 * g
    const a = ss(ev.knocks[0] - 0.05, ev.knocks[0] + 0.1, t); R.dolls.forEach((d, i) => { d.head.rotation.y = mix(-0.4, i ? 0.75 : 0.95, a); d.g.position.y = 0.44 + Math.abs(hit(t, ev.knocks, 9)) * 0.03 })
    cam([-0.45, 0.8, mix(5.3, 4.1, ss(0, 1, u))], [0.02, 1.78, 0], 47, -6, Math.abs(h) * 0.008, t); foc.set(0, 1.9, 0.1); light(foc, { key: [0.3, 0.2, 0.9], rim: [-0.6, 0.6, 0.4], ki: 20, kf: 1, ri: 0.7, moon: 420, sc: 5 + h * 1.5, green: 2.2 * g, gpos: [0, 0.35, 0.8], ap: 0.12, amb: 1.5 })
  },
  6(t, u, s) { // we're closed!
    const gulp = ss(0.0, 0.1, t - s) * (1 - ss(0.1, 0.22, t - s)), two = ss(1.0, 1.15, t - s)
    pimAt(0.05, 4.2, Math.PI + 0.42, { tremble: 1.6, lean: [-0.1 + 0.12 * two, 0, -0.04], squash: 0.03 + gulp * 0.05, head: [0.02, -0.16, 0.1 - 0.12 * two], look: [-0.25, 0.28], lid: -0.08, brow: 1.1, tilt: 1, smile: mix(-0.9, 0.1, two), w: 1.3, eyes: 1.15 + 0.08 * two, pupil: 1.4, blink: blinkAt(t, [s + 0.95]), L: { ...LANT, p: [0.35, 1.15, 0.36] }, R: { p: [0.12, 1.03, 0.4], dir: [0.8, 0.45, 0.2], palm: [0, 0, -1], curl: 0.6 } }, t)
    cam([-0.42, 1.12, 4.2 - mix(2.95, 2.65, u)], [0.0, 1.32, 4.2], 40, 5, 0, t); light(pim.facePos(foc), { hard: 1, key: [-0.9, 0.35, -0.45], rim: [0.75, 0.5, 0.6], moon: 200, mt: [0.4, 0, 6], hall: 26 })
  },
  7(t, u) { // the gap: two huge furry feet step into the green light
    R.door.position.y = 0.52; R.gap.visible = R.spill.visible = true; R.gap.scale.set(2, 3.4, 1); R.gap.position.set(0, 0.5, -1.25); R.gap.material.color.setRGB(0.06, 0.62, 0.17); R.spill.material.opacity = 0.55
    const mp = TL.lines.find((l) => l.text === 'Mister Pim?').start
    bigFeet.forEach((f, i) => { const k = (t - ev.feet[i]) / 0.2 + 1, q = eo(k), sh = hit(t, [ev.feet[i]], 10); f.visible = k > 0; f.position.set(i ? 0.51 : -0.51, 0.3 * Math.sin(cl(k) * Math.PI), mix(-0.95, 0.12, q)); f.rotation.y = i ? 0.14 : -0.14; f.scale.set(1 + sh * 0.08, 1.28 - sh * 0.12, 1.05); f.toes.forEach((c, j) => { c.rotation.x = -0.45 * Math.max(0, Math.sin((t - mp) * 13 - j * 0.9)) * ss(-0.05, 0.05, t - mp) * (i ? 1 : 0) }) })
    R.slip.forEach((o) => { o.position.x += 0.35 }); const h = hit(t, ev.feet, 12); falls(t, ev.feet, 2.0, 2)
    cam([mix(-0.17, -0.1, u), 0.46, mix(3.6, 3.35, ss(0, 1, u))], [0.0, 0.26, 0.2], 66, -9, Math.abs(h) * 0.02, t); foc.set(0, 0.2, 0.4); light(foc, { key: [-0.55, 0.45, 0.75], rim: [0.6, 0.6, -0.5], kc: 0x8dff96, ki: 11, kf: 1, rc: 0x4dff8a, ri: 3, rrc: 0x6affa0, rs: 3, moon: 160, mt: [0.7, 0.8, 0], sc: 3, green: 3, gpos: [0, 0.4, -0.75], ap: 0.05, amb: 1.4 })
  },
  8(t, u, s) { // it opens by itself
    const o = ss(ev.creak - 0.05, ev.paw + 0.1, t) * 0.5 + 0.08 * ss(ev.paw, ev.paw + 0.5, t); R.handle.rotation.z = 0.75 * ss(s, s + 0.12, t) * (1 - ss(s + 0.7, s + 0.9, t)); R.door.rotation.y = o; R.gap.visible = false; R.spill.visible = true; R.spill.material.opacity = 0.7
    doorPaw.visible = t > ev.paw - 0.12; const q = back((t - ev.paw + 0.12) / 0.2); doorPaw.position.set(2.62 - 0.14 * q, 2.25, mix(-0.75, -0.3, q)); doorPaw.rotation.set(0, 0, 0); doorPaw.p.position.set(0, 0, 0); doorPaw.p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, -1, 0), V3(-0.3, 0, 0.95).normalize(), V3(-0.95, 0, -0.3).normalize())); doorPaw.p.scale.setScalar(1.25); doorPaw.p.children.length && doorPaw.p.curl(mix(-0.1, 0.46 + 0.05 * Math.sin(t * 9), cl((t - ev.paw) / 0.3)))
    const e = ss(ev.paw + 0.3, ev.paw + 0.42, t); B.root.visible = true; B.root.position.set(1.42, 0, -3.9); B.root.rotation.y = -0.2; B.pose({ t, lean: [0.12, 0, 0.06], head: [0.05, 0, 0.14], glow: 7 * e, lid: Math.max(1 - e, blinkAt(t, [ev.paw + 0.85])), brow: -0.3, tilt: -0.5, cap: false }); B.root.visible = false; eyeA.visible = e > 0; eyeA.position.set(1.2, 3.12, -1.5); eyeA.scale.set(1, Math.max(0.05, e * (1 - blinkAt(t, [ev.paw + 0.85]))), 1); eyeA.rotation.y = -0.25
    cam([mix(-0.35, -0.2, u), 1.25, mix(4.3, 3.5, ss(0, 1, u))], [0.5, 2.05, -0.3], 46, -8, 0, t); foc.set(0.75, 2.2, -0.6); light(foc, { key: [-0.3, 0.15, 0.95], rim: [0.6, 0.5, -0.6], ki: 22, kf: 1, rc: 0x59ffa0, ri: 1.4, moon: 330, sc: 4, green: 9, gpos: [1.6, 0.7, -5.4], near: 0.6, far: 5.2, ap: 0.1, amb: 1.3, fog: 0x0a2436, rs: 1.2 })
  },
  9(t, u) { // silence
    flick = Math.max(0.22, 1 - ss(0, 0.35, u) * 0.75 + (hash(Math.floor(t * 30)) > 0.75 ? 0.25 : 0)); const a = ss(0.15, 0.4, u), b = ss(0.32, 0.8, u)
    pimAt(0, 4.2, Math.PI + 0.25, { tremble: 2, lean: [-0.1 * b, 0, 0], head: [0.12 - 0.2 * b, -0.1, 0.03], look: [-0.1, mix(0, 0.42, a)], lid: -0.12, brow: 1.4, tilt: 1.1, smile: -1, w: 0.8, eyes: mix(1.1, 1.32, b), pupil: mix(1.2, 1.85, b), stretch: 0.05 * b, open: 0.16 + 0.22 * b, L: { ...LANT, p: [0.36, 1.12, 0.34] }, R: { p: [0.1, 1.0, 0.4], dir: [0.8, 0.45, 0.2], palm: [0, 0, -1], curl: 0.6 } }, t)
    cam([-0.22, 1.12, 4.2 - 2.35], [0.02, 1.47, 4.2], 40, 8, 0, t); light(pim.facePos(foc), { hard: 1, key: [-0.9, 0.3, -0.4], rim: [0.75, 0.5, 0.6], kc: 0xf2ffb0, ki: 30, kf: 0.85, moon: 160, mt: [0.4, 0, 6], hall: 16, green: 2.2, gpos: [0, 0.6, 2.4], amb: 1.4 })
  },
  10(t, u, s) { // THE REVEAL: bursts out, one beat to read him, then he lunges until his face fills the frame
    const k = t - s, q = back(k / 0.22), g = ss(0.42, 0.82, k), r = Math.sin(t * 40) * 0.015; R.door.rotation.y = 1.75; B.root.visible = true; B.root.position.set(0, 0, mix(-1.5, 0.1, q) - 0.18 * ss(0.3, 0.45, k) * (1 - g) + 0.9 * g); B.root.rotation.y = 0
    B.pose({ t, lean: [mix(-0.15, 0.2, q) - 0.1 * ss(0.3, 0.45, k) * (1 - g) + 0.24 * g, Math.sin(t * 6) * 0.03, 0], head: [mix(-0.14, -0.3, g), r, Math.sin(t * 5) * 0.08 * (1 - g)], open: mix(0.2, 1.0, eo(k / 0.18)) + 0.25 * g + Math.sin(t * 50) * 0.03, glow: 1.5, brow: -0.15, tilt: -0.7, cap: false, sq: 0.08 * Math.sin(cl(k / 0.35) * 9) * (1 - cl(k / 0.35)), L: { p: [mix(0.85, 1.15, g), 2.0 + r, 1.15], dir: [-0.12, 1, 0.25], palm: [-0.25, -0.2, 1], curl: 0.3 + r * 4 }, R: { p: [mix(-0.85, -1.15, g), 2.1 - r, 1.15], dir: [0.12, 1, 0.25], palm: [0.25, -0.2, 1], curl: 0.3 - r * 4 } })
    falls(t, [s, s + 0.1], 3.8, 3.2); B.root.updateMatrixWorld(true); B.face(foc)
    cam([mix(0.3, 0.1, g), mix(0.9, 2.0, g), mix(4.3, 4.0, eo(k / 0.3))], [(foc.x + 0.03) * g, mix(1.72, foc.y - 0.2, g), foc.z], 70, mix(12, 5, g), 0.06 * Math.exp(-k * 4) + 0.03 * Math.sin(cl((k - 0.5) / 0.6) * Math.PI), t)
    light(foc, { key: [0.5, 0.25, 0.85], rim: [-0.75, 0.55, -0.45], kc: 0xe6ffd0, ki: 46, kf: 1, ka: 0.95, rc: 0x5aa6ff, ri: 10, rrc: 0x62b0ff, rs: 5, moon: 60, sc: 3, green: 6, gpos: [0, 0.6, -1.6], ap: 0.07, amb: 0.95, env: 0.7, fog: 0x0f2c5c, near: 2 })
  },
  11(t, u, s) { // scream
    const k = t - s, e = eo(k / 0.14); flick = 1.15; const j = Math.sin(cl(k / 0.42) * Math.PI) * 0.3
    pimAt(0, 4.4, Math.PI + 0.12, { up: j, tremble: 3, squash: -0.09 * e + 0.12 * ss(0.42, 0.47, k) * (1 - ss(0.47, 0.62, k)), lean: [-0.14, 0, Math.sin(t * 30) * 0.03], head: [-0.05, Math.sin(t * 34) * 0.09, 0], look: [0, 0.2], lid: -0.2, brow: 1.7, tilt: 0.7, smile: -0.2, w: 1.45, eyes: 1 + 0.32 * e, pupil: 1.85, stretch: 0.13 * e, open: 1.55 * e * (1 - 0.35 * ss(1.1, 1.35, k)), wind: 1.6, L: { p: [0.52, 1.18, 0.16], dir: [0.4, 0.9, 0.35], palm: [0, 0, 1], curl: 0.02 }, R: { p: [-0.52, 1.2, 0.16], dir: [-0.4, 0.9, 0.35], palm: [0, 0, 1], curl: 0.02 }, feet: [[0.2, 0, 0, 0.5, 0.3 * j * 3], [-0.2, 0, 0, -0.5, 0.3 * j * 3]] }, t, false)
    const f = cl(k / 1.0), H = Math.sin(f * Math.PI) * 0.62; pim.ex.hat.position.y += H * (f < 1 ? 1 : 0); pim.ex.hat.rotation.y = f * 6.283; pim.ex.hat.rotation.z = 0.06 + Math.sin(f * 6.283) * 0.4
    lan.g.visible = true; lan.g.position.set(0.72, 1.05 + j + Math.sin(cl(k / 0.9) * Math.PI) * 0.45, 4.05); lan.g.rotation.set(k * 5, 0, 0.7); lan.g.updateMatrixWorld(true)
    cam([-0.08, 1.05, 4.4 - mix(3.6, 2.85, eo(k / 0.18))], [0.02, 1.56, 4.4], 44, 6 * (1 - e), 0.03 * Math.exp(-k * 3), t); light(pim.facePos(foc), { hard: 1, key: [-1, 0.3, -0.25], rim: [0.75, 0.5, 0.6], ki: 54, moon: 200, mt: [0.4, 0, 6], hall: 26 })
  },
  12(t, u, s) { // good evening, dear
    const q = back((t - s) / 0.35), sp = line('BEAR', t), a = ss(2.0, 2.2, t - s); R.door.rotation.y = 1.75; R.dorm.visible = true; B.root.visible = true; B.root.position.set(0.05, 0, -0.75); B.root.rotation.y = 0.12
    B.pose({ t, lean: [0.2, 0, 0.03 + 0.02 * Math.sin(t * 2)], head: [0.12 + 0.05 * Math.sin(t * 3.1), 0.12 - a * 0.1, mix(-0.12, 0.1, a)], open: 0.05 + sp * 0.55, lid: mix(0.32, 0.5, ss(0, 0.5, u)) + blinkAt(t, [s + 1.3]) * 0.6, brow: 0.7, tilt: 0.45, sq: 0.03 * (1 - q), L: { p: [0.62, 1.45, 0.95], dir: [-0.6, 0.8, 0.2], palm: [-0.4, 0, -1], curl: 0.5 }, R: { p: [-0.98, 1.38, 0.95], dir: [0.1, 0.3, 1], palm: [0, 1, 0], curl: 0.25 }, candle: [-1.0, 1.82, 1.4] })
    cam([0.45, 1.7, mix(5.0, 4.15, ss(0, 1, u))], [-0.08, mix(2.4, 2.5, u), 0], 45, 0, 0, t); B.root.updateMatrixWorld(true); light(B.face(foc), { hard: 2, key: [-0.85, 0.3, 0.6], rim: [0.7, 0.55, -0.5], kc: 0xffb468, ki: 34, kf: 1, ka: 0.8, rc: 0x9fb4ff, ri: 2.6, moon: 60, sc: 5, room: 26, can: 4, ap: 0.12, amb: 1.7, hc: 0x9a86d8, gc: 0x6a4038, fog: 0x3a2a5c, rs: 1.4 })
  },
  13(t, u, s) { // the bedroom
    const sp = line('BEAR', t), sh = ss(ev.shh - 0.08, ev.shh + 0.06, t); R.door.rotation.y = 1.75; R.dorm.visible = true; B.root.visible = true; B.root.position.set(0.05, 0, -4.9); B.root.rotation.y = 0
    B.pose({ t, lean: [0.06, 0, 0], head: [0.08, 0, Math.sin(t * 5) * 0.04 * sp], open: 0.05 + sp * 0.6, lid: 0.42, brow: 0.5, tilt: mix(0.45, -0.1, sh), L: { p: [mix(1.1, 0.12, sh), mix(1.35, 2.2, sh), mix(0.7, 1.2, sh)], dir: [mix(0.4, -0.25, sh), 1, 0.1], palm: [-0.6, 0, mix(1, -0.4, sh)], curl: mix(0.1, 0.55, sh) }, R: { p: [-0.75, 1.3, 0.95], dir: [0.35, 0.3, 1], palm: [0, 1, 0], curl: 0.25 }, candle: [-0.66, 1.7, 1.2] })
    R.kids.forEach(({ h, t: ty, ar, k }) => { const d = hash(k) * 0.12, up = back((t - s - 0.15 - hash(k + 3) * 0.7) / 0.3), z = ss(ev.shh - 0.08 + d, ev.shh + 0.06 + d, t); ty.g.position.y = mix(-0.3, k === 3 ? -0.12 : 0, up); ty.g.rotation.x = z * 0.16; ty.head.rotation.set(0.1 * z, 0, Math.sin(t * 3 + k) * 0.05); ar.rotation.set(0.5 * z, 0, mix(-2.6, 0.95, z)); ar.fi.rotation.z = -0.95 * z })
    pimAt(-0.42, -1.25, Math.PI - 0.1, { tremble: 0.5, y: -0.05, lean: [0, 0, 0.03], head: [-0.05, mix(0.3, -0.3, ss(0.2, 0.7, u)), 0], look: [0, 0], brow: 1, squash: 0.03 + 0.07 * sh, L: { p: [0.34, 1.0, 0.3], dir: [0, 1, 0.2], palm: [0, 0, -1], curl: 0.3 }, R: { p: [-0.34, 1.0, 0.3], dir: [0, 1, 0.2], palm: [0, 0, -1], curl: 0.3 } }, t, false)
    cam([0.25, 2.4, mix(2.2, 1.85, ss(0, 1, u))], [0.02, 1.85, -4], 58, 0, 0, t); foc.set(0, 2.4, -3.2); light(foc, { key: [-0.35, 0.35, 0.9], rim: [0.6, 0.6, -0.5], kc: 0xffbd78, ki: 17, kf: 1, ka: 1.0, rc: 0xa9b4ff, ri: 1.6, moon: 0, sc: 5, room: 34, rp: [0, 3.5, -1.6], can: 4, ap: 0.07, amb: 2.2, hc: 0xb49ae0, gc: 0x8a5548, fog: 0x3a2a5c, rs: 1.4 })
  },
  14(t, u, s) { // two rules
    const k = t - s, W0 = 0.45, i = Math.min(2, Math.floor(Math.max(0, k - 0.1) / W0)), m = k < 0.1 || k > 0.1 + 3 * W0 ? 0 : cl((k - 0.1) / W0 - i), Z = 2.3 + 1.3 * ss(0.05, 1.55, k), e = ss(0.45, 0.9, u)
    const f = [[0.21, i % 2 ? 0 : Math.sin(m * Math.PI) * 0.06, i % 2 ? 0.06 - m * 0.06 : -0.06 + m * 0.12, 0.1, 0], [-0.21, i % 2 ? Math.sin(m * Math.PI) * 0.06 : 0, i % 2 ? -0.06 + m * 0.12 : 0.06 - m * 0.06, -0.1, 0]]
    flick = 1; pimAt(-0.05, Z, 0.24, { tremble: 0.15, up: 0.045, feet: f, lean: [0.06 + 0.06 * e, 0, Math.sin(k * 7) * 0.035 * (1 - e)], head: [-0.05, -0.14, -0.06], look: [0.1, mix(-0.1, 0.03, e)], lid: 0.12, brow: 0.5, tilt: 0.35, asym: 0.4 * e, smile: mix(0.9, 1.35, e), w: 1.2, eyes: 1.08, open: line('NARR', t) * 0.45, blink: blinkAt(t, [s + 1.35]), L: LANT, R: { p: [-0.07, 1.02, 0.5], dir: [0.1, 1, -0.02], palm: [0.3, 0, -1], curl: 0.95, point: true } }, t)
    pim.legs.forEach((l, j) => { l.ft.visible = false; const sl = R.slip[1 - j]; pim.root.localToWorld(sl.position.set(j ? f[0][0] : f[1][0], (j ? f[0][1] : f[1][1]) - 0.03, (j ? f[0][2] : f[1][2]) + 0.0)); sl.rotation.set(0, 0.24 + (j ? 0.1 : -0.1), 0) })
    R.door.rotation.y = 1.15; R.dorm.visible = true; B.root.visible = true; B.root.position.set(0.72, 0, -1.0); B.root.rotation.y = -0.15; B.pose({ t, lean: [0.12, 0, 0.12], head: [0.12, -0.1, 0.12], open: 0.1, lid: 0.5, brow: 0.6, tilt: 0.4, L: { p: [1.0 + 0.0, 2.35, 0.9], dir: [0.3 * Math.sin(t * 9), 1, 0.2], palm: [0, 0, 1], curl: 0.05 } })
    cam([mix(0.75, 0.42, ss(0.2, 0.85, u)), mix(0.85, 1.22, ss(0.2, 0.85, u)), 3.6 + mix(3.2, 3.15, u)], [mix(0.05, 0.12, u), mix(0.98, 1.4, ss(0.2, 0.85, u)), Z], mix(47, 40, ss(0.2, 0.85, u)), 2 * ss(0.6, 1, u), 0, t); light(pim.facePos(foc), { hard: 1, key: [0.95, 0.3, 0.5], rim: [-0.75, 0.5, -0.6], ki: 36, moon: 160, sc: 7, room: 20, amb: 1.7, hc: 0x7f7ad8, gc: 0x4a3040, fog: 0x2a2660, rs: 2 })
  },
}
// where Pim looks: ONE world point per shot + how much of it (the rest is his pose's `look`)
const GAZE = {
  1: (t) => [camera.position, 1 - ss(0.95, 1.2, t) * (1 - ss(1.5, 1.65, t))], 6: () => [V3(0, 2.1, 0), 1], 9: (t, u) => [V3(0, mix(1.35, 3.4, ss(0.15, 0.5, u)), 0.6), 1],
  11: () => [V3(0, 2.5, 0.6), 1], 14: () => [camera.position, 1],
}
const capEl = document.getElementById('cap'), CY = { 2: 1500, 3: 1190, 8: 1500, 5: 1480, 10: 1400, 11: 1500, 12: 1500, 13: 1560, 7: 1430 }
let last = ''
window.render = (t) => {
  t = Math.min(t, TL.total - 1e-3); let S = TL.shots[0]; for (const s of TL.shots) if (t >= s.start - 1e-4) S = s
  const u = cl((t - S.start) / (S.end - S.start)); sid = S.id; reset(); flick = 0.93 + 0.07 * N(t * 5, 3)
  const stop = Math.min(t, ev.creak + 2.6); R.pend.rotation.z = Math.sin(stop * Math.PI * 2) * 0.17; R.hh.rotation.z = -Math.PI / 2; R.hm.rotation.z = -0.0; R.ceyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.135 })
  const a = dg.attributes.position; for (let i = 0; i < ND; i++) a.setXYZ(i, (hash(i) - 0.5) * 3.6 + Math.sin(t * 0.5 + i) * 0.1, (hash(i + 200) * 4 + t * 0.05 * (hash(i + 9) - 0.6) + 8) % 4, 0.4 + hash(i + 400) * 9 + Math.cos(t * 0.4 + i) * 0.1); a.needsUpdate = true
  mist.forEach((m, i) => m.material.map.offset.set(t * 0.012 * (i - 1), t * 0.02 * (i + 1) + i * 0.3))
  SHOTS[S.id](t, u, S.start); if (pim.root.visible) { const [at, k] = GAZE[S.id]?.(t, u) || [null, 0]; pim.gaze(at, k, camera, keyDir) }
  scene.updateMatrixWorld(true)
  const c = TL.captions.find((q) => t >= q.start - 1e-4 && t < q.end), html = c ? c.words.map((w) => w.key ? `<b>${w.w}</b>` : w.w).join(' ') : ''
  if (html !== last) { capEl.innerHTML = html; last = html } const p = c ? cl((t - c.start) / 0.1) : 1; capEl.style.top = (S.id === 14 ? (u < 0.5 ? 1150 : 1370) : CY[S.id] || 1350) + 'px'; capEl.style.transform = `translateY(-50%) scale(${(0.86 + 0.14 * back(p)).toFixed(4)})`
  fx.render(t, foc); return S.id
}
