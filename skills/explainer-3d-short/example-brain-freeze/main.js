import { THREE, V3, cl, ss, mix, eo, back, hash, tex, speck, M, mesh, rbox, ball, cyl, tube, bake, glow, Swarm } from './lib.js'
import { person } from './people.js'
import { aimLights, finish, CH } from './skin.js'
import { cinematic } from './cinematic.js'
import { xray, brain, vessel, nerve, tunnel, tissue, cells, studio, softboxEnv } from './anatomy.js'
const TL = window.TL, ev = TL.ev, PI = Math.PI
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1080, 1920); document.body.prepend(renderer.domElement)
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.05, 120)
scene.environment = softboxEnv(renderer); scene.environmentIntensity = 0.45
const key = new THREE.SpotLight(0xfff0dd, 60, 0, 0.7, 0.6, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5
const rim = new THREE.DirectionalLight(0x6fc0ff, 3), hemi = new THREE.HemisphereLight(0xbfd4ff, 0x40304a, 0.45), sun = new THREE.DirectionalLight(0xfff0d0, 0), pt = new THREE.PointLight(0xffffff, 0, 0, 2)
scene.add(key, key.target, rim, rim.target, hemi, sun, sun.target, pt); sun.position.set(-4, 7, 5)
const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920, bloom: 0.15 })
const place = (n) => { const g = new THREE.Group(); g.name = n; scene.add(g); return g }
const G = Object.fromEntries(['OUT', 'GLASS', 'MOUTH', 'TISSUE', 'TUBE', 'NERVE', 'SKULL', 'STATS'].map((n) => [n, place(n)]))

// a thin light edge all the way round a character: warm on the key side, cool on the other. Call it last, after finish() and xray().
const EDGE = { uEW: { value: new THREE.Color(0xffd49a) }, uEC: { value: new THREE.Color(0x9fe0ff) }, uEK: CH.uKV, uEI: { value: 1 } }
function edge(root, k = 1) { const seen = new Set(); root.traverse((o) => { const m = o.isMesh && o.material; if (!m || !(m.isMeshStandardMaterial) || m.userData.edge || seen.has(m)) return; seen.add(m); m.userData.edge = true
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey.bind(m), own = { uEM: { value: k } }
  m.onBeforeCompile = (s, r) => { prev && prev.call(m, s, r); Object.assign(s.uniforms, EDGE, own); s.vertexShader = 'attribute vec3 eS; varying vec3 vES;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vES = normalMatrix * eS;'); s.fragmentShader = 'varying vec3 vES; uniform vec3 uEW, uEC, uEK; uniform float uEI, uEM;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 eN = dot(vES, vES) > .01 ? normalize(vES) : normalize(vNormal) * (gl_FrontFacing ? 1. : -1.); float eF = 1. - clamp(dot(eN, normalize(vViewPosition)), 0., 1.); outgoingLight += mix(uEC, uEW, smoothstep(-.35, .45, dot(eN, uEK))) * uEI * uEM * smoothstep(.62, .92, eF) * smoothstep(.0035, .009, fwidth(eF)); }\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => pk() + 'edge'; m.needsUpdate = true }) }

// lumpy shapes (the brain): take the edge from the round overall shape, or every fold gets its own line and it looks like chrome
const smoothEdge = (b) => { for (const q of b.children.slice(0, 2)) { const p = q.geometry.attributes.position, a = new Float32Array(p.count * 3), v = V3(); q.geometry.computeBoundingBox(); const z = q.geometry.boundingBox.getSize(V3()); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(v.x / z.x / z.x, v.y / z.y / z.y, v.z / z.z / z.z).normalize().toArray(a, i * 3) } q.geometry.setAttribute('eS', new THREE.BufferAttribute(a, 3)) } }

// ================================================================ ice cream
const waffleT = tex(256, 256, (g, w, h) => { g.fillStyle = '#e09a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8601f'; g.lineWidth = 12; for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 - 256, 256); g.stroke() } }, { rep: [3, 2] })
const waffleM = M({ map: waffleT, bumpMap: waffleT, bumpScale: 4, roughness: 0.7 })
const FL = [0xff6fa8, 0x7fe3c0, 0xfff0c4].map((c) => M({ color: c, roughness: 0.42, clearcoat: 0.6, sheen: 0.4 }))
const scoopG = (() => { const g = new THREE.SphereGeometry(1, 64, 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x)
  const n = 0.025 * Math.sin(x * 11 + Math.sin(y * 9) * 2) * Math.sin(z * 12 + y * 5) + 0.015 * Math.sin(y * 31 + x * 8), sk = Math.exp(-(((y + 0.55) / 0.16) ** 2)) * (0.16 + 0.07 * Math.sin(a * 9) + 0.04 * Math.sin(a * 5 + 1)); const k = 1 + n + sk; p.setXYZ(i, x * k, Math.max(y, -0.75) * (1 + n), z * k) } g.computeVertexNormals(); return g })()
const sprM = [0xff3d5a, 0x3aa0ff, 0xffd23f, 0x8a4bff].map((c) => M({ color: c, roughness: 0.3, clearcoat: 1 }))
function iceCone(n, r = 0.135, gap = 0.17) { // origin = where you hold it
  const g = new THREE.Group(), c = mesh(new THREE.ConeGeometry(r * 0.95, r * 2.9, 40, 1), waffleM, 0, -r * 0.35, 0, g); c.rotation.x = PI
  const ri = mesh(new THREE.TorusGeometry(r * 0.93, r * 0.1, 12, 40), waffleM, 0, r * 1.1, 0, g); ri.rotation.x = PI / 2
  g.scoops = []; for (let i = 0; i < n; i++) { const s = new THREE.Group(); s.position.y = r * 1.55 + i * gap; const q = mesh(scoopG, FL[i % 3], 0, 0, 0, s); q.scale.setScalar(r * (n > 3 ? 1 : 1 - i * 0.05)); q.rotation.y = i * 2
    for (let k = 0; k < 9; k++) { const a = hash(k + i * 20) * 6.28, e = 0.2 + hash(k + 60 + i) * 0.8, d = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), o = mesh(new THREE.CapsuleGeometry(r * 0.045, r * 0.17, 4, 8), sprM[k % 4], d.x * r, d.y * r, d.z * r, s); o.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(d.y, -d.x + 0.2, d.z * 0.4).normalize()) }
    g.add(s); g.scoops.push(s) }
  const ch = ball(g.scoops[n - 1], M({ color: 0xe3122f, roughness: 0.15, clearcoat: 1 }), r * 0.3, 0, r * 1.1, 0); tube(g.scoops[n - 1], M({ color: 0x4a8a2a }), [[0, r * 1.3, 0], [r * 0.1, r * 1.6, 0], [r * 0.35, r * 1.85, 0]], r * 0.04)
  return g
}

// ================================================================ Gus
const P = person({ out: 'tee', shirt: 0xff5a45, trim: 0xfff3d6, pants: 0x1f6f78, stripe: true, style: 'sides', hair: [0xd9691e, 0xc2550f, 0xe88535], brow: 0xc2550f, browS: 1.35, tache: true, skin: 0xf2b08c, lip: 0xc4604f, iris: ['#7fd06a', '#2c7a3a'], nose: 0.095, eye: 0.12, fat: 1.12, freck: 0.6, jaw: 0.1, mouthY: -0.055 }); scene.add(P.root)
const cone = iceCone(3); P.body.add(cone); finish(cone)
const cheeks = [-1, 1].map((s) => { const q = ball(P.head, P.skin.clone(), 0.17, s * 0.25, -0.17, 0.2); return q }); finish(P.head)
const tache = []; P.head.traverse((m) => { if (m.isMesh && Math.abs(m.scale.x - 0.15) < 1e-6) tache.push(m) }); for (const m of tache) { m.position.y += 0.028; m.position.z += 0.02 }
const X = xray(P, { keep: tache })
P.head.traverse((m) => { if (m.isMesh && m.material.userData.done && m.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) m.material.userData.done = false }); finish(P.head)
const skins = []; P.head.traverse((m) => { if (m.isMesh && m.material.userData.kind === 'skin') skins.push([m.material, m.material.color.clone()]) })
const BLUE = new THREE.Color(0x3f9dff), faceCold = (k) => { for (const [m, c] of skins) m.color.copy(c).lerp(BLUE, 0.8 * k) }
const tongue = ball(P.head, M({ color: 0xf0607c, roughness: 0.3, clearcoat: 1 }), 0.05, -0.06, -0.24, 0.4, 0.9, 0.5, 1.7)
const iceM = M({ color: 0xcdf0ff, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.88, emissive: 0x2a7fc0, emissiveIntensity: 0.35 })
const icicles = new THREE.Group(); P.head.add(icicles)
for (const [x, y, L] of [[-0.19, -0.17, 0.11], [-0.15, -0.165, 0.15], [0.16, -0.165, 0.16], [0.2, -0.18, 0.1], [0.02, -0.14, 0.09], [-0.24, 0.2, 0.08], [0.24, 0.2, 0.09], [0.12, 0.21, 0.06]]) { const o = mesh(new THREE.ConeGeometry(0.017, L, 10).translate(0, -L / 2, 0), iceM, x, y, P.zAt(x, y) + (Math.abs(x) < 0.05 ? 0.1 : 0.05), icicles); o.rotation.x = PI * 0 }
const radial = (c) => tex(256, 256, (g, w, h) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(0.35, `rgba(${c},.55)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h) })
const spr = (c, par, blend = true, dt = false) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(c), transparent: true, depthTest: dt, depthWrite: false, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending })); s.userData.fx = true; s.renderOrder = 12; par.add(s); return s }
const pain = spr('255,30,10', P.head, false), painCore = spr('255,150,40', P.head, false); pain.position.set(0, 0.27, 0.26); painCore.position.set(0, 0.255, 0.28)
const boltG = (() => { const s = new THREE.Shape([[0.02, 0.1], [-0.05, -0.01], [-0.005, -0.01], [-0.03, -0.1], [0.05, 0.025], [0.005, 0.025], [0.045, 0.1]].map((p) => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }) })()
const bolts = [0, 1, 2, 3, 4].map((i) => { const o = mesh(boltG, glow(0xffc21a, 1.3), 0, 0, 0, P.head); o.castShadow = false; return o })
const breath = [...Array(9)].map(() => spr('215,240,255', P.head, false, true))
// inside the glass head
const IN = new THREE.Group(); P.head.add(IN)
const hb = brain({ r: 0.29 }); hb.position.set(0, 0.17, -0.06); IN.add(hb)
const hn = nerve([[0.0, -0.12, 0.24], [0.17, -0.13, 0.16], [0.2, -0.03, 0.05], [0.1, 0.07, 0.0]], { r: 0.015, branches: 5, color: 0xffa030, signal: 0xffe880 }); IN.add(hn)
const hn2 = nerve([[0.0, -0.12, 0.24], [-0.17, -0.13, 0.16], [-0.2, -0.03, 0.05], [-0.1, 0.07, 0.0]], { r: 0.015, branches: 5, color: 0xffa030, signal: 0xffe880 }); IN.add(hn2)
const palM = tissue({ color: 0xff7f8c, size: 40, bump: 0.003, side: THREE.DoubleSide })
const pal = mesh(new THREE.SphereGeometry(1, 60, 30, 0, PI * 2, 0, PI / 2), palM, 0, -0.17, 0.13, IN); pal.scale.set(0.25, 0.14, 0.24); pal.castShadow = false
const palGlow = spr('30,140,255', IN, false); palGlow.position.set(0, -0.09, 0.36); palGlow.scale.set(0.62, 0.3, 1)

// the forearm with the cone points at the lens, so all of it counts as "edge" and it turns white: its own skin, no edge light
{ const fo = P.arms.find((q) => q.s < 0).fo; fo.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); Object.assign(m.material.userData, { done: false, rim: 0, edge: true }) } }); finish(fo) }
smoothEdge(hb); edge(P.root, 1)
const env = (who, t) => { for (const l of TL.lines) if (l.who === who && t >= l.start && t < l.start + l.dur) { const f = (t - l.start) * 30, i = Math.floor(f); return mix(l.env[i] || 0, l.env[i + 1] || 0, f - i) } return 0 }
function act(o, t, c = {}) { // pose + ice cream + cold + pain
  const bl = ((t + 0.4) % 2.3) < 0.12 && !c.cold && !c.inside ? 1 : 0
  P.pose({ blink: bl, t, L: { p: [0.42, 0.56, 0.12] }, ...o })
  const h = P.arms.find((q) => q.s < 0).h; cone.position.set(0, 0.075, 0.1).applyQuaternion(h.quaternion).add(h.position); cone.rotation.set(...(c.tilt || [0, 0, 0]))
  cone.scoops.forEach((s, i) => { s.visible = i < (c.scoops ?? 3) }); cone.scoops.forEach((s) => s.scale.setScalar(1))
  const ck = c.cheeks || 0; cheeks.forEach((q) => { q.scale.setScalar(0.15 + 0.95 * ck + 0.04 * ck * Math.sin(t * 22)) })
  const k = c.cold || 0; faceCold(k); icicles.visible = k > 0.05; icicles.children.forEach((q, i) => q.scale.set(1, Math.max(0.04, back(cl(k * 1.6 - i * 0.07))), 1))
  const p = c.pain || 0, b = 0.75 + 0.25 * Math.sin(t * 16); pain.visible = painCore.visible = p > 0.02; pain.scale.set((c.inside ? 0.6 : 0.8) * p * (0.8 + b * 0.25), 0.25 * p * (0.8 + b * 0.25), 1); painCore.scale.setScalar(0.34 * p * b)
  bolts.forEach((q, i) => { q.visible = p > 0.3; const a = (i / 4 - 0.5) * 2.1, d = 0.62 + 0.05 * Math.sin(t * 19 + i * 2); q.position.set(Math.sin(a) * d, 0.1 + Math.cos(a) * d, 0.1); q.rotation.set(0, 0, -a + 0.15 * Math.sin(t * 25 + i)); q.scale.setScalar(1.15 * p * (0.85 + 0.2 * Math.sin(t * 21 + i * 1.7))) })
  breath.forEach((q, i) => { const u = (t * 0.7 + i / 9) % 1; q.visible = k > 0.3 && !c.inside; q.position.set((hash(i) - 0.5) * 0.3 + 0.1 * u, -0.2 + u * 0.12, 0.45 + u * 0.5); q.scale.setScalar(0.1 + 0.3 * u); q.material.opacity = 0.08 * Math.sin(u * PI) * k })
  tongue.visible = (c.lick || 0) > 0.03; { const l = c.lick || 0; tongue.position.set(-0.03 - 0.09 * l, -0.285 + 0.025 * l, 0.3 + 0.1 * l); tongue.rotation.set(-0.2 * l, -0.75, 0.15); tongue.scale.set(1.25, 0.55, 1.1 + 1.6 * l) }
  IN.visible = !!c.inside
}

// ================================================================ OUTSIDE: a beach
{ const O = G.OUT, S = new THREE.Group()
  O.add(studio({ top: 0x0a6fe0, bottom: 0x2fb4ff, glow: 0x4fd0e0, dir: [0, 0.1, -1], r: 60 }))
  const sandT = tex(1024, 1024, (g, w, h, r) => { g.fillStyle = '#f4cf86'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 26000, 0.22, 3); for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(170,110,40,.14)'; g.lineWidth = 8; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(300, y + 40, 700, y - 40, w, y); g.stroke() } }, { rep: [8, 8] })
  const sand = mesh(new THREE.PlaneGeometry(60, 40).rotateX(-PI / 2), M({ map: sandT, bumpMap: sandT, bumpScale: 3, roughness: 0.95 }), 0, 0, 10, O)
  const seaT = tex(512, 512, (g, w, h, r) => { g.fillStyle = '#12a7c4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = r() > 0.4 ? 'rgba(180,255,250,.35)' : 'rgba(0,70,130,.25)'; g.lineWidth = 2 + r() * 5; const x = r() * w, y = r() * h, L = 20 + r() * 70; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 8, x + L, y); g.stroke() } }, { rep: [16, 8] })
  const sea = mesh(new THREE.PlaneGeometry(120, 50).rotateX(-PI / 2), M({ map: seaT, roughness: 0.2, clearcoat: 1 }), 0, 0.02, -31.5, O); O.sea = seaT
  const foam = [0, 1, 2].map((i) => mesh(new THREE.CapsuleGeometry(0.12, 40, 6, 12).rotateZ(PI / 2), M({ color: 0xffffff, roughness: 0.8 }), 0, 0.02, -6.6 - i * 1.6, O)); foam.forEach((f) => { f.scale.y = 0.35 }); O.foam = foam
  const wood = tex(512, 512, (g, w, h, r) => { g.fillStyle = '#c98748'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = ['#d3935199', '#b9773b99', '#c4834699', '#dba06299'][i]; g.fillRect(0, i * 128, w, 122); g.fillStyle = '#6d3f1a'; g.fillRect(0, i * 128 + 122, w, 6) } for (let i = 0; i < 160; i++) { g.strokeStyle = 'rgba(90,45,15,.2)'; g.beginPath(); const y = r() * h; g.moveTo(r() * w, y); g.lineTo(r() * w, y + 3); g.stroke() } })
  const woodM = M({ map: wood, bumpMap: wood, bumpScale: 2, roughness: 0.75 }), white = M({ color: 0xfffaf0, roughness: 0.5 }), red = M({ color: 0xff4d4d, roughness: 0.45, clearcoat: 0.5 }), yel = M({ color: 0xffc928, roughness: 0.45, clearcoat: 0.5 }), teal = M({ color: 0x12b5a6, roughness: 0.4, clearcoat: 0.6 }), pink = M({ color: 0xff7fb0, roughness: 0.4, clearcoat: 0.6 }), green = M({ color: 0x39a845, roughness: 0.6, side: THREE.DoubleSide }), trunk = M({ color: 0xa8713c, roughness: 0.85 })
  const stripe = (a, b, n) => M({ map: tex(512, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h) } }), roughness: 0.75, side: THREE.DoubleSide })
  // ice cream cart
  const C = new THREE.Group(); C.position.set(-1.25, 0, -2.3); C.rotation.y = 0.35; S.add(C)
  rbox(C, pink, 1.3, 0.75, 0.7, 0, 0.72, 0, 0.09); rbox(C, white, 1.42, 0.08, 0.82, 0, 1.13, 0, 0.03); rbox(C, white, 1.0, 0.36, 0.03, 0, 0.74, 0.36, 0.02)
  for (let i = 0; i < 3; i++) { cyl(C, white, 0.13, 0.13, 0.1, -0.35 + i * 0.35, 1.2, 0); const s = mesh(scoopG, FL[i], -0.35 + i * 0.35, 1.3, 0, C); s.scale.setScalar(0.13) }
  for (const x of [-0.42, 0.42]) { const w = mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 30), yel, x, 0.28, 0.4, C); for (let i = 0; i < 4; i++) { const q = cyl(C, yel, 0.014, 0.014, 0.46, x, 0.28, 0.4); q.rotation.z = i * PI / 4 } }
  for (const x of [-0.6, 0.6]) cyl(C, white, 0.025, 0.025, 1.25, x, 1.7, 0); const aw = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.55, 30, 1, true, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), stripe('#ff5a5a', '#fffaf0', 12), 0, 2.2, 0, C); aw.scale.y = 0.55; aw.rotation.y = 0
  // umbrellas and chairs
  for (const [x, z, a, b] of [[1.35, -2.9, '#ffc928', '#fffaf0'], [-2.6, -5, '#12b5a6', '#fffaf0'], [2.7, -5.2, '#ff5a5a', '#ffd9a0']]) { cyl(S, white, 0.035, 0.035, 2.2, x, 1.1, z); const u = mesh(new THREE.SphereGeometry(1.0, 40, 12, 0, PI * 2, 0, PI * 0.38), stripe(a, b, 12), x, 1.42, z, S); u.scale.set(1.05, 0.85, 1.05); ball(S, red, 0.06, x, 2.3, z)
    const c = new THREE.Group(); c.position.set(x + 0.1, 0, z + 0.7); c.rotation.y = -0.4; S.add(c); rbox(c, woodM, 0.6, 0.06, 1.1, 0, 0.32, 0, 0.02); const bk = rbox(c, teal, 0.6, 0.07, 0.75, 0, 0.58, -0.68, 0.03); bk.rotation.x = 0.9; for (const q of [-0.25, 0.25]) for (const w of [-0.45, 0.45]) rbox(c, woodM, 0.05, 0.32, 0.05, q, 0.16, w) }
  // palms
  for (const [x, z, h] of [[2.0, -4.2, 3.0], [-2.7, -6, 3.5], [3.4, -6, 2.6]]) { tube(S, trunk, [[x, 0, z], [x - 0.15, h * 0.5, z], [x + 0.2, h, z]], 0.1, 30); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, g = new THREE.PlaneGeometry(0.42, 1.7, 6, 14), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = (p.getY(k) + 0.85) / 1.7, w = Math.max(0, Math.sin(Math.min(1, v * 1.02) * PI)) ** 0.6; p.setXYZ(k, p.getX(k) * w, 0.35 * v - 1.0 * v * v - Math.abs(p.getX(k)) * 0.5, v * 1.6) } g.computeVertexNormals(); const l = mesh(g, green, x + 0.2, h, z, S); l.rotation.y = a } for (let i = 0; i < 3; i++) ball(S, trunk, 0.11, x + 0.2 + Math.cos(i * 2) * 0.13, h - 0.1, z + Math.sin(i * 2) * 0.13) }
  // small beach things
  ball(S, yel, 0.24, 0.95, 0.24, -1.5); { const bb = mesh(new THREE.SphereGeometry(0.3, 32, 20), stripe('#ff5a5a', '#fffaf0', 6), 0.72, 0.3, -1.1, S); bb.rotation.z = 0.5 }
  for (const [x, z] of [[-0.55, -4.4], [-0.25, -4.6], [0.05, -4.4]]) { cyl(S, M({ map: sandT, roughness: 1 }), 0.13, 0.17, 0.5, x, 0.25, z); mesh(new THREE.ConeGeometry(0.17, 0.25, 20), red, x, 0.62, z, S) } rbox(S, M({ map: sandT, roughness: 1 }), 0.8, 0.28, 0.3, -0.25, 0.14, -4.5)
  cyl(S, teal, 0.14, 0.1, 0.24, 0.45, 0.12, -4.1); const sf = rbox(S, yel, 0.42, 1.9, 0.08, 1.05, 0.98, -5.1, 0.04); sf.rotation.z = 0.12; rbox(S, red, 0.06, 1.8, 0.09, 1.05, 0.98, -5.09, 0.01).rotation.z = 0.12
  { const tw = new THREE.Group(); tw.position.set(-0.75, 0, -5.8); S.add(tw); for (const x of [-0.4, 0.4]) for (const z of [-0.3, 0.3]) rbox(tw, white, 0.08, 1.5, 0.08, x, 0.75, z, 0.02); rbox(tw, white, 1.1, 0.08, 0.9, 0, 1.5, 0, 0.02); rbox(tw, teal, 0.8, 0.6, 0.6, 0, 1.85, 0, 0.05); const rf = mesh(new THREE.ConeGeometry(0.75, 0.4, 4), red, 0, 2.35, 0, tw); rf.rotation.y = PI / 4 }
  // far: lighthouse, island, boats
  { const x = 1.9, z = -19; ball(S, M({ color: 0x4f9a5a, roughness: 0.9 }), 2.6, x, -0.6, z, 1.6, 0.55, 1); for (let i = 0; i < 5; i++) cyl(S, i % 2 ? white : red, 0.42 - i * 0.04, 0.46 - i * 0.04, 0.65, x, 1.1 + i * 0.65, z); cyl(S, yel, 0.24, 0.24, 0.4, x, 4.25, z); mesh(new THREE.ConeGeometry(0.36, 0.4, 20), red, x, 4.65, z, S) }
  // a green headland with hotels, a pier for the big wheel, two more palms: whichever way the camera turns, there is something behind him
  { const hill = M({ color: 0x3f9a62, roughness: 0.95 }), hill2 = M({ color: 0x6fc07a, roughness: 0.95 }), win = M({ color: 0x4a86b8, roughness: 0.2, clearcoat: 1 })
    for (const [x, z, a, b, m] of [[-11, -27, 7, 5.5, hill], [-4, -29, 5, 3.4, hill2], [12, -27, 7, 6.5, hill], [17, -24, 5, 4, hill2]]) ball(S, m, 1, x, -0.8, z, a, b, 3, 40)
    ;[[-8.6, 3.6, 0xff9a76], [-6.9, 5.0, 0xfff0c4], [-5.3, 3.0, 0x7fd8cc], [10.2, 4.4, 0xffc75a], [11.9, 5.8, 0xff8fb0], [13.6, 3.8, 0xfff0c4]].forEach(([x, h, c], i) => { rbox(S, M({ color: c, roughness: 0.6 }), 1.45, h, 1.2, x, 0.4 + h / 2, -20.5, 0.1); rbox(S, white, 1.6, 0.16, 1.35, x, 0.45 + h, -20.5, 0.05); for (let r = 0; r < Math.floor(h / 0.75); r++) for (let k = 0; k < 3; k++) rbox(S, win, 0.27, 0.4, 0.06, x - 0.45 + k * 0.45, 0.95 + r * 0.72, -19.88, 0.03) })
    rbox(S, woodM, 9, 0.18, 2.4, 7.5, 0.55, -13.6, 0.04); for (let i = 0; i < 10; i++) cyl(S, trunk, 0.08, 0.08, 0.9, 3.3 + i * 0.93, 0.2, -12.5)
    for (const s of [-1, 1]) { const l = cyl(S, white, 0.09, 0.09, 4.4, 5.6 + s * 0.85, 2.6, -13.2); l.rotation.z = s * 0.4 }
    for (const [x, z, h] of [[4.4, -7.6, 3.6], [-4.4, -7.8, 4.2]]) { tube(S, trunk, [[x, 0, z], [x - 0.2, h * 0.5, z], [x + 0.25, h, z]], 0.12, 30); for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(0.5, 2, 6, 14), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = (p.getY(k) + 1) / 2, w = Math.max(0, Math.sin(Math.min(1, v * 1.02) * PI)) ** 0.6; p.setXYZ(k, p.getX(k) * w, 0.4 * v - 1.1 * v * v - Math.abs(p.getX(k)) * 0.5, v * 1.8) } g.computeVertexNormals(); mesh(g, green, x + 0.25, h, z, S).rotation.y = i / 9 * 6.28 } } }
  O.add(bake(S))
  // the big wheel, hot air balloons and kites: they fill the sky and never stand still
  O.wheel = new THREE.Group(); O.wheel.position.set(5.6, 4.6, -13.2); O.add(O.wheel); { const W = new THREE.Group(); for (const z of [-0.25, 0.25]) mesh(new THREE.TorusGeometry(2.7, 0.07, 10, 70), white, 0, 0, z, W); for (let i = 0; i < 12; i++) { const q = cyl(W, i % 2 ? red : yel, 0.035, 0.035, 5.4, 0, 0, 0); q.rotation.z = i * PI / 12 } const hb = cyl(W, red, 0.32, 0.32, 0.7, 0, 0, 0, 30); hb.rotation.x = PI / 2; O.wheel.add(bake(W)) }
  O.cabs = [...Array(12)].map((_, i) => { const g = new THREE.Group(); O.add(g); rbox(g, [red, yel, teal, pink][i % 4], 0.6, 0.42, 0.5, 0, -0.38, 0, 0.12); rbox(g, white, 0.68, 0.1, 0.56, 0, 0.02, 0, 0.04); return g })
  O.air = [[-1.9, 7.0, -15, 1.25, '#ff5a5a', '#fffaf0'], [2.4, 8.6, -19, 1.35, '#ffc928', '#ff7fb0'], [9.4, 8.4, -17, 1.4, '#12b5a6', '#fffaf0'], [-5.6, 9.0, -18, 1.3, '#8a5bff', '#ffc928']].map(([x, y, z, r, a, b]) => { const g = new THREE.Group(); O.add(g); const e = new THREE.SphereGeometry(r, 40, 30), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / r, k = v < 0 ? 1 - 0.55 * v * v : 1; p.setXYZ(i, p.getX(i) * k, p.getY(i) * (v < 0 ? 1.25 : 1), p.getZ(i) * k) } e.computeVertexNormals(); mesh(e, stripe(a, b, 12), 0, 0, 0, g); rbox(g, woodM, r * 0.42, r * 0.34, r * 0.42, 0, -r * 1.75, 0, 0.05); for (const s of [-1, 1]) cyl(g, white, 0.02, 0.02, r * 0.6, s * r * 0.2, -r * 1.4, 0); g.userData.p = [x, y, z]; return g })
  O.kites = [[-1.3, 3.9, -6.5, 0xff7fb0], [1.5, 4.5, -7.5, 0xffc928], [3.3, 3.7, -7, 0xff4d4d]].map(([x, y, z, c]) => { const g = new THREE.Group(); O.add(g); const s = new THREE.Shape([[0, 0.42], [0.3, 0.08], [0, -0.5], [-0.3, 0.08]].map((q) => new THREE.Vector2(...q))); mesh(new THREE.ShapeGeometry(s), M({ color: c, side: THREE.DoubleSide, roughness: 0.6 }), 0, 0, 0, g); for (let i = 0; i < 4; i++) { const q = rbox(g, i % 2 ? white : teal, 0.16, 0.07, 0.02, 0.05 * Math.sin(i * 2), -0.62 - i * 0.16, 0, 0.01); q.rotation.z = 0.4 * (i % 2 ? 1 : -1) } g.userData.p = [x, y, z]; return g })
  // only seen at night (behind the glass head): moon, lamps on the bunting, the wheel and the hotels
  O.night = new THREE.Group(); O.night.visible = false; O.add(O.night)
  { const lamp = (c, k, r, x, y, z) => { const q = mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), x, y, z, O.night); q.castShadow = false; return q }
    O.moon = lamp(0xdfeaff, 7, 1.25, 1.2, 11.2, -33); const lc = [0xffc46a, 0xff8a5a, 0xffe2a0]
    for (let i = 0; i < 15; i++) { const u = i / 14; lamp(lc[i % 3], 16, 0.035, -2 + u * 4, 2.66 - 0.45 * Math.sin(u * PI), -1.57) }
    O.wl = [...Array(24)].map((_, i) => lamp(lc[i % 3], 13, 0.11, 0, 0, -12.8))
    for (let i = 0; i < 26; i++) { const l = i % 2, x = (l ? [-8.6, -6.9, -5.3] : [10.2, 11.9, 13.6])[i % 3] - 0.45 + 0.45 * Math.floor(hash(i) * 3); lamp(0xffbf60, 12, 0.13, x, 0.95 + 0.72 * Math.floor(hash(i + 40) * 4), -19.7) }
    lamp(0xffd070, 22, 0.28, 1.9, 4.25, -18.7) }
  O.boats = [[-1.8, -14, 0xffffff], [0.3, -17, 0xffc928], [3.6, -13, 0xff7fb0]].map(([x, z, c]) => { const b = new THREE.Group(); b.position.set(x, 0.1, z); O.add(b); ball(b, red, 0.5, 0, 0.1, 0, 1.2, 0.35, 0.45); const s = new THREE.Shape([[0, 0], [0.75, 0.05], [0, 1.5]].map((p) => new THREE.Vector2(...p))); mesh(new THREE.ShapeGeometry(s), M({ color: c, side: THREE.DoubleSide }), 0.04, 0.32, 0, b); cyl(b, woodM, 0.025, 0.025, 1.7, 0, 1, 0); return b })
  O.clouds = [...Array(6)].map((_, i) => { const c = new THREE.Group(); O.add(c); const m = M({ color: 0xffffff, roughness: 1, emissive: 0x8fb8d8, emissiveIntensity: 0.35 }); for (let k = 0; k < 6; k++) ball(c, m, 0.7 + hash(k + i * 9) * 0.7, (k - 2.5) * 0.75, hash(k + i * 5) * 0.5, 0, 1, 0.75, 0.7, 16).castShadow = false; return c })
  O.gulls = [...Array(5)].map(() => { const g = new THREE.Group(); O.add(g); ball(g, white, 0.09, 0, 0, 0, 0.8, 0.7, 1.9, 12); g.w = [-1, 1].map((s) => { const q = new THREE.Group(); g.add(q); const w = ball(q, white, 0.2, s * 0.2, 0, 0, 1, 0.12, 0.4, 12); return q }); return g })
  // bunting
  O.flags = [...Array(15)].map((_, i) => { const u = i / 14, s = new THREE.Shape([[-0.11, 0], [0.11, 0], [0, -0.26]].map((p) => new THREE.Vector2(...p))), f = mesh(new THREE.ShapeGeometry(s), M({ color: [0xff4d4d, 0xffc928, 0x12b5a6, 0xff7fb0, 0xffffff][i % 5], side: THREE.DoubleSide, roughness: 0.7 }), -2 + u * 4, 2.62 - 0.45 * Math.sin(u * PI), -1.6, O); return f }); tube(O, white, [...Array(15)].map((_, i) => { const u = i / 14; return [-2 + u * 4, 2.62 - 0.45 * Math.sin(u * PI), -1.6] }), 0.01, 40)
  // near the lens: hibiscus and leaves
  O.near = new THREE.Group(); O.add(O.near); for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(0.1, 0.5, 4, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = p.getY(k) + 0.25; p.setX(k, p.getX(k) * Math.sin(v * 2 * PI * 0.98 + 0.03)); p.setZ(k, v * v * 0.5) } g.computeVertexNormals(); const l = mesh(g, green, 0, 0, 0, O.near); l.position.set(0, 0, 0); l.rotation.set(0, 0, -1.1 + i * 0.36) } for (let i = 0; i < 5; i++) ball(O.near, pink, 0.055, Math.cos(i * 1.256) * 0.06, Math.sin(i * 1.256) * 0.06, 0.05, 1, 1, 0.4); ball(O.near, yel, 0.03, 0, 0, 0.09)
  O.set = (t) => { O.wheel.rotation.z = t * 0.22; O.cabs.forEach((c, i) => { const a = t * 0.22 + i * PI / 6; c.position.set(5.6 + 2.7 * Math.cos(a), 4.6 + 2.7 * Math.sin(a), -13.2) }); O.wl.forEach((q, i) => { const a = t * 0.22 + (i + 0.5) * PI / 12; q.position.x = 5.6 + 2.7 * Math.cos(a); q.position.y = 4.6 + 2.7 * Math.sin(a) })
    O.air.forEach((g, i) => { const [x, y, z] = g.userData.p; g.position.set(x + 0.25 * Math.sin(t * 0.5 + i * 2), y + 0.3 * Math.sin(t * 0.8 + i), z); g.rotation.y = t * 0.25 + i }); O.kites.forEach((g, i) => { const [x, y, z] = g.userData.p; g.position.set(x + 0.2 * Math.sin(t * 1.7 + i), y + 0.14 * Math.sin(t * 2.3 + i * 2), z); g.rotation.z = 0.35 * Math.sin(t * 1.9 + i) + 0.2 })
    seaT.offset.set(t * 0.01, t * 0.03); foam.forEach((f, i) => { f.position.z = -6.6 - i * 1.6 + 0.3 * Math.sin(t * 1.3 + i) }); O.boats.forEach((b, i) => { b.rotation.z = 0.06 * Math.sin(t * 1.5 + i); b.position.x += 0; b.position.y = 0.1 + 0.05 * Math.sin(t * 2 + i) })
    O.clouds.forEach((c, i) => c.position.set(-13 + i * 5.2 + t * 0.12, 8 + (i % 3) * 2.6, -34)); O.gulls.forEach((g, i) => { const a = t * 0.5 + i * 1.7; g.position.set(Math.sin(a) * 2.4 + (i - 2) * 0.6, 3.5 + (i % 3) * 0.5, -8 + Math.cos(a) * 1.5); g.rotation.y = a + PI / 2; g.w.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * 0.5 * Math.sin(t * 9 + i) }) })
    O.flags.forEach((f, i) => { f.rotation.x = 0.35 * Math.sin(t * 5 + i * 0.8); f.rotation.y = 0.2 * Math.sin(t * 4 + i) }) } }
// behind the glass head: the same beach from the same camera, drawn first, blurred and turned into a deep blue night. Lamps keep their colour.
const NB = { rt: new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType, samples: 4 }) }
NB.m = new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { tB: { value: NB.rt.texture }, uR: { value: 0.0095 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tB; uniform float uR;
    vec3 night(vec2 p){ vec3 c = max(texture2D(tB, clamp(p, .002, .998)).rgb, 0.); float l = dot(c, vec3(.3, .55, .15)), hot = smoothstep(3.5, 5., max(c.r, max(c.g, c.b))); vec3 n = min(l, 1.6) * vec3(.02, .14, .6) + min(c, 1.6) * vec3(.075, .085, .12); return mix(n, min(c, 14.) * .55, hot); }
    void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = 0; i < 90; i++) { float r = sqrt((float(i) + .5) / 90.) * uR, a = float(i) * 2.39996323; s += night(vUv + vec2(cos(a), sin(a) * .5625) * r); w += 1.; } gl_FragColor = vec4(s / w, 1.); }` })
{ const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), NB.m); q.frustumCulled = false; q.renderOrder = -9; q.userData.fx = true; G.GLASS.add(q) }
NB.draw = (t) => { const keep = [key.intensity, rim.intensity, hemi.intensity, sun.intensity, G.OUT.near.visible, P.root.visible, sun.color.getHex()]
  key.intensity = 0; rim.intensity = 0; hemi.intensity = 0.9; sun.intensity = 2.8; sun.color.set(0xffffff); P.root.visible = G.GLASS.visible = G.OUT.near.visible = false; G.OUT.visible = G.OUT.night.visible = true; G.OUT.set(t); scene.updateMatrixWorld(true)
  renderer.setRenderTarget(NB.rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null)
  ;[key.intensity, rim.intensity, hemi.intensity, sun.intensity, G.OUT.near.visible, P.root.visible] = keep; sun.color.set(keep[6]); G.OUT.visible = G.OUT.night.visible = false; G.GLASS.visible = true }
G.GLASS.add(studio()); const bub = [...Array(16)].map((_, i) => { const s = spr('110,190,255', G.GLASS, true, true); s.position.set((hash(i) - 0.5) * 2.4, 0.4 + hash(i + 3) * 2.2, -1 - hash(i + 9) * 1.5); return s })

// ================================================================ INSIDE THE MOUTH
const mo = {}
{ const O = G.MOUTH; mo.wallM = tissue({ color: 0xb8303f, size: 3.2, bump: 0.05, veins: 0.6, side: THREE.BackSide }); const w = mesh(new THREE.SphereGeometry(1, 90, 60), mo.wallM, 0, 0, -0.8, O); w.scale.set(1.95, 2.7, 3.6); w.castShadow = false
  mesh(new THREE.SphereGeometry(12, 40, 30), tissue({ color: 0x8a1f35, size: 0.8, side: THREE.BackSide }), 0, 0, 0, O)
  mo.at = (u, v) => { const a = u * PI / 2, z = 1.35 - v * 4, rd = 0.085 * (1 - ss(0.4, 0.6, v)) * Math.sin(v * 62 + Math.abs(u) * 3.2) * Math.cos(a) ** 0.5, gr = -0.07 * Math.exp(-((u / 0.05) ** 2)); return V3(1.5 * Math.sin(a), 0.55 + (1.2 - 0.25 * v) * Math.cos(a) - rd - gr * -1, z) }
  const g = new THREE.PlaneGeometry(1, 1, 130, 240), p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) { const v = mo.at(q.getX(i) * 1.996 - 0.998, 1 - q.getY(i)); p.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals()
  mo.palM = tissue({ color: 0xff8d92, size: 4, bump: 0.02, veins: 0.35, side: THREE.DoubleSide }); mesh(g, mo.palM, 0, 0, 0, O)
  const tooth = M({ color: 0xfffbee, roughness: 0.18, clearcoat: 1 }), gum = tissue({ color: 0xf0606e, size: 5, bump: 0.02 })
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = (i - 5.5) / 5.5 * 1.35, x = 1.5 * Math.sin(a), z = 0.35 + 1.25 * Math.cos(a), y = s > 0 ? 1.5 : -1.95, fr = Math.abs(a) < 0.7; const o = rbox(O, tooth, fr ? 0.34 : 0.32, 0.5, fr ? 0.2 : 0.32, x, y, z, 0.09); o.rotation.y = a; ball(O, gum, 0.24, x, y + s * 0.32, z, 1, 1.1, 0.9) }
  mo.tM = tissue({ color: 0xf2647a, size: 7, bump: 0.05, veins: 0.1 }); const tg = new THREE.SphereGeometry(1, 100, 70), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i); tp.setXYZ(i, x * 1.2, y * 0.95 - 0.13 * ss(0, 0.5, y) * Math.exp(-((x / 0.14) ** 2)), z * 2) } tg.computeVertexNormals(); mo.tongue = mesh(tg, mo.tM, 0, -1.4, 0.1, O)
  mo.uv = ball(O, mo.wallM.clone ? tissue({ color: 0xe0485c, size: 5, bump: 0.02 }) : null, 0.2, 0, 0.55, -2.4, 0.8, 1.8, 0.8)
  mo.scoop = new THREE.Group(); O.add(mo.scoop); const s = mesh(scoopG, FL[0], 0, 0, 0, mo.scoop); s.scale.setScalar(0.72); for (let k = 0; k < 22; k++) { const a = hash(k) * 6.28, e = -0.2 + hash(k + 60) * 1.4, d = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), c = mesh(new THREE.CapsuleGeometry(0.03, 0.11, 4, 8), sprM[k % 4], d.x * 0.72, d.y * 0.72, d.z * 0.72, mo.scoop); c.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(d.y, -d.x + 0.2, d.z * 0.4).normalize()) }
  mo.fr = new Swarm(O, new THREE.OctahedronGeometry(1, 0), iceM, 260); mo.fr.m.castShadow = false; mo.mist = [...Array(14)].map(() => spr('190,230,255', O, false, true))
  mo.set = (t) => { const hit = t - ev.touch, up = ss(-0.45, 0, hit), sq = hit > 0 ? 0.16 * Math.exp(-hit * 6) * Math.cos(hit * 24) : 0, k = ss(0.05, 1.3, hit)
    mo.scoop.position.set(0, mix(-0.45, 0.72, up), 0.25); mo.scoop.scale.set(1 + sq, 1 - sq, 1 + sq); mo.scoop.rotation.y = t * 0.25; mo.tongue.position.y = mix(-1.95, -0.78, up) + 0.03 * Math.sin(t * 7); mo.tongue.rotation.x = -0.1 * up
    mo.palM.cold(k * 1.1); mo.wallM.cold(k * 0.2); mo.uv.rotation.z = 0.35 * Math.sin(t * 9)
    mo.fr.reset(); for (let i = 0; i < 260; i++) { const u = (hash(i) - 0.5) * 1.7, v = 0.02 + hash(i + 300) * 0.6, p = mo.at(u, v), d = Math.hypot(p.x, p.z - 0.25), g = back(cl((hit - 0.05 - d * 0.42) * 4)); if (g > 0.02) { const s = (0.035 + 0.07 * hash(i + 77)) * g; mo.fr.add(p.x * 0.985, p.y - 0.02, p.z, [s * 0.55, s * 1.9, s * 0.55], hash(i + 5) - 0.5, i, hash(i + 6) - 0.5) } } mo.fr.commit()
    mo.mist.forEach((q, i) => { const u = (t * 0.6 + i / 14) % 1; q.position.set((hash(i) - 0.5) * 2.2, 0.9 - u * 1.8, 0.9 + hash(i + 3) * 0.8); q.scale.setScalar(0.5 + u * 0.7); q.material.opacity = 0.16 * Math.sin(u * PI) * k }) } }

// ================================================================ TISSUE with the tiny vessel
const ti = {}
{ const O = G.TISSUE; ti.wM = tissue({ color: 0xd9566a, size: 1.6, bump: 0.12, veins: 0.7, rimPower: 0.12, env: 0.15, wet: 0.15, rough: 0.8, side: THREE.BackSide }); const w = mesh(new THREE.SphereGeometry(5.2, 90, 60), ti.wM, 0, 0, 0.6, O); w.scale.set(0.75, 1.1, 0.8); w.castShadow = false
  ti.v = vessel([[-0.75, -7, 0], [-0.3, -3.4, 0.1], [0.08, 0, 0.2], [0.1, 3.4, 0.1], [-0.2, 7, 0]], { r: 1.36, glass: true, seg: 200, cells: 60 }); O.add(ti.v)
  // everything that is not THE vessel sits in one group, pushed back and much darker
  const B = ti.B = new THREE.Group(); B.position.z = -1.5; O.add(B)
  ti.b = [[[0.2, 0.7, 0.1], [1.0, 1.5, -0.4], [1.9, 1.9, -0.8], [3.2, 2.9, -1.0]], [[-0.4, -1.5, 0.2], [-1.2, -0.9, -0.5], [-2.1, 0.4, -0.9], [-3.2, 1.2, -1.0]]].map((p) => { const v = vessel(p, { r: 0.2 }); v.children[0].castShadow = false; B.add(v); return v })
  ti.back = [[[-3.0, -3.6, -1], [-1.6, -1.2, -1.2], [1.2, 0.2, -1.4], [3.2, 2.4, -1.2]], [[3.0, -3.8, -1], [1.8, -1, -1.4], [-1.4, 1.8, -1.4], [-2.6, 4.4, -1]]].map((p, i) => { const v = vessel(p, { r: 0.24 - i * 0.05, color: i ? 0x2c1850 : 0x4a0f1e }); B.add(v); return v })
  ti.n = nerve([[2.6, -4.6, -0.6], [2.3, -1.4, -0.4], [2.5, 0.9, -0.6], [2.2, 4.6, -0.6]], { r: 0.06, branches: 12, color: 0x6a5a34 }); B.add(ti.n)
  ti.fatM = M({ color: 0x6b3a30, roughness: 0.3, clearcoat: 0.6 }); ti.fat = [...Array(30)].map((_, i) => { const s = i % 2 ? 1 : -1; return ball(B, ti.fatM, 0.34 + 0.28 * hash(i), s * (2.0 + hash(i + 3) * 1.1), -4.6 + hash(i + 7) * 9.2, -1.2 + hash(i + 11) * 1.0, 1, 0.9, 1, 28) })
  ti.fr = new Swarm(O, new THREE.OctahedronGeometry(1, 0), M({ color: 0x8fc8f0, roughness: 0.1, clearcoat: 1, emissive: 0x174a80, emissiveIntensity: 0.3 }), 170); ti.fr.m.castShadow = false; ti.W0 = new THREE.Color(0x5e1c2e); ti.WC = new THREE.Color(0x0c2458)
  ti.C0 = new THREE.Color(0xff4a5c); ti.CC = new THREE.Color(0x55c0ff); ti.CH = new THREE.Color(0xff3a18); ti.D0 = new THREE.Color(0x5c1220); ti.DC = new THREE.Color(0x16346e); ti.F0 = new THREE.Color(0x6b3a30); ti.FC = new THREE.Color(0x1c3f78)
  edge(ti.v, 1.5)
  ti.lab = document.createElement('div'); ti.lab.className = 'tag name'; ti.lab.textContent = 'BLOOD VESSEL'; document.body.append(ti.lab)
  ti.set = (t, k, cold, hot, speed) => { ti.v.set(t, k, speed, hot); ti.v.material.color.copy(ti.C0).lerp(ti.CC, cold * 0.9).lerp(ti.CH, hot); ti.v.material.emissive.copy(ti.v.material.color).multiplyScalar(0.16 + 0.12 * hot); ti.v.material.opacity = 0.5
    ti.b.forEach((v) => { v.set(t, mix(0.6, 1, cl(k)) * mix(1, 1.35, hot), speed); v.material.color.copy(ti.D0).lerp(ti.DC, cold) }); ti.back.forEach((v) => v.set(t)); ti.n.set(t * 0.3, 0.02); ti.wM.color.copy(ti.W0).lerp(ti.WC, cold); ti.wM.hot(hot * 0.08); ti.fatM.color.copy(ti.F0).lerp(ti.FC, cold)
    ti.fat.forEach((f, i) => f.scale.setScalar(1 + 0.03 * Math.sin(t * 3 + i)))
    ti.fr.reset(); if (cold > 0.02) for (let i = 0; i < 170; i++) { const a = hash(i) * 6.28, y = -4.4 + hash(i + 200) * 8.8, g = back(cl(cold * 2.2 - hash(i + 90) * 1.1)), s = (0.05 + 0.09 * hash(i + 77)) * Math.max(0.04, g), x = Math.cos(a) * (1.7 + hash(i + 31) * 1.2); ti.fr.add(x, y, -2.4 + hash(i + 55) * 1.4, [s * 0.5, s * 1.8, s * 0.5], i, i * 2, i * 3) } ti.fr.commit() } }
function cellMat() { return new THREE.MeshPhysicalMaterial({ color: 0xd3122b, roughness: 0.3, clearcoat: 1, emissive: 0x5a0410, emissiveIntensity: 0.6 }) }

// ================================================================ INSIDE THE VESSEL: a stuck blood cell
const tu = {}
{ const O = G.TUBE; tu.u = tunnel({ r: 1, cells: 0 }); O.add(tu.u); tu.cx = (z) => 0.35 * Math.sin(z * 0.32); tu.cy = (z) => 0.25 * Math.sin(z * 0.27 + 1)
  tu.cs = cells(44, { r: 0.13 }); O.add(tu.cs)
  const H = tu.H = new THREE.Group(); O.add(H); const m = cellMat(); m.emissiveIntensity = 0.35; m.color.set(0xf0243c); const b = tu.b = new THREE.Mesh(new THREE.SphereGeometry(1, 60, 40), m); { const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, y); p.setZ(i, z * (0.3 + 0.28 * ss(0.15, 0.8, d))) } b.geometry.computeVertexNormals() } b.castShadow = true; H.add(b)
  const W = M({ color: 0xffffff, roughness: 0.12, clearcoat: 1 }), B = M({ color: 0x140a12, roughness: 0.2, clearcoat: 1 })
  tu.eyes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.33, 0.22, 0.36); H.add(g); ball(g, W, 0.27, 0, 0, 0, 1, 1.12, 0.8); const p = new THREE.Group(); g.add(p); ball(p, B, 0.13, 0, 0, 0.18, 1, 1.1, 0.5); ball(p, glow(0xffffff, 1.1), 0.035, -0.04, 0.06, 0.245); return { g, p, br: ball(H, B, 0.2, s * 0.33, 0.62, 0.42, 1, 0.22, 0.3) } })
  tu.mo = ball(H, M({ color: 0x3d0a18, roughness: 0.5 }), 1, 0, -0.34, 0.36, 0.2, 0.1, 0.1); tu.ton = ball(H, M({ color: 0xff7f98, roughness: 0.4, clearcoat: 1 }), 1, 0, -0.42, 0.43, 0.1, 0.05, 0.05)
  tu.hands = [-1, 1].map((s) => ball(H, m, 0.17, s, 0.05, 0.3, 0.8, 1, 0.8))
  edge(H, 1.2)
  tu.set = (t) => { const sq = 0.2 + 0.58 * ss(ev.walls, ev.walls + 0.75, t), R = 1 - 0.62 * sq, j = 0.014 * Math.sin(t * 120) * ss(ev.walls + 0.5, ev.walls + 0.8, t); tu.u.set(t, sq, 1); tu.u.material.cold(0.1 + 0.3 * sq)
    const z = -2.6, w = Math.min(0.56, R * 0.86); H.position.set(tu.cx(z) + j, tu.cy(z), z); H.scale.set(w, 0.56 + (0.56 - w) * 0.9, 0.56); H.rotation.set(0.05 * Math.sin(t * 5), 0.12 * Math.sin(t * 3), 0.1 * Math.sin(t * 4))
    const o = env('CELL', t); tu.mo.scale.set(0.24 - 0.05 * o, 0.05 + 0.2 * o, 0.1); tu.ton.scale.set(0.12, 0.02 + 0.09 * o, 0.05); tu.ton.position.y = -0.36 - 0.1 * o
    const lk = Math.sin((t - ev.walls) * 7); tu.eyes.forEach((e, i) => { e.p.position.set(0.09 * Math.sign(lk) * Math.min(1, Math.abs(lk) * 3), 0.02, 0); e.br.rotation.z = (i ? -1 : 1) * 0.35; e.br.position.y = 0.6 + 0.08 * o })
    tu.hands.forEach((h, i) => { h.position.set((i ? 1 : -1) * 1.08, 0.1 + 0.05 * Math.sin(t * 20 + i * 2), 0.25) })
    tu.cs.set(t, (i) => { const L = 9, z = -3.6 - (((hash(i) * L - t * 1.1) % L) + L) % L, a = hash(i + 7) * 6.283 + t * 0.2, d = (0.2 + 0.5 * hash(i + 21)) * R; return i < 3 ? [tu.cx(-1.2) + [-0.32, 0.34, 0.3][i] * (0.6 + R * 0.5), tu.cy(-1.2) + [0.5, 0.62, -0.62][i] + 0.04 * Math.sin(t * 3 + i), -1.35] : [tu.cx(z) + Math.cos(a) * d, tu.cy(z) + Math.sin(a) * d, z] }) } }

// ================================================================ THE NERVE and its pain sensors
const ne = {}
{ const O = G.NERVE; ne.wM = tissue({ color: 0x8a3560, size: 1.2, bump: 0.12, veins: 0.8, wet: 0.2, rough: 0.7, side: THREE.BackSide }); const w = mesh(new THREE.SphereGeometry(6, 90, 60), ne.wM, 0, 3, 0.8, O); w.scale.set(0.7, 1.7, 0.75); w.castShadow = false
  ne.fl = tissue({ color: 0xe8596a, size: 2, bump: 0.08, veins: 0.6 }); const f = mesh(new THREE.SphereGeometry(1, 90, 60), ne.fl, 0, -4.0, -0.5, O); f.scale.set(4, 1.5, 3)
  ne.v = vessel([[-3.4, -2.5, 0.2], [-1.2, -2.0, 0.3], [0.6, -2.1, 0.2], [3.4, -1.5, -0.2]], { r: 0.5 }); O.add(ne.v)
  ne.main = nerve([[0, -0.1, 0.1], [0.25, 1.6, 0.2], [-0.25, 3.8, 0], [0.2, 6.2, 0.1], [0, 9.5, -0.2]], { r: 0.2, branches: 0, color: 0xff9426, signal: 0xfff2a0 }); O.add(ne.main)
  { const j = M({ color: 0xff9426, roughness: 0.35, clearcoat: 1, emissive: 0xff8a10, emissiveIntensity: 0.25 }); ball(O, j, 0.27, 0, -0.08, 0.1, 1, 1.1, 1) }
  ne.br = brain({ r: 1.25 }); ne.br.position.set(0, 8.3, -0.1); O.add(ne.br); ne.gl = [0, 1].map(() => spr('255,220,110', O, true, true))
  ne.ends = [[-1.05, -1.2, 0.5], [-0.55, -1.38, 0.8], [0, -1.28, 0.9], [0.55, -1.38, 0.75], [1.05, -1.1, 0.4]]
  ne.tw = ne.ends.map((e) => { const n = nerve([e, [e[0] * 0.75, e[1] + 0.55, e[2] * 0.8], [e[0] * 0.15, -0.25, 0.2], [0, 0.15, 0.12]], { r: 0.075, color: 0xff9426, signal: 0xfff2a0 }); O.add(n); return n })
  ne.bulbs = ne.ends.map((e) => { const m = M({ color: 0xffd34a, roughness: 0.2, clearcoat: 1, emissive: 0xff3010, emissiveIntensity: 0 }), g = new THREE.Group(); g.position.set(...e); O.add(g); ball(g, m, 0.2, 0, 0, 0); const h = spr('255,80,30', g, true, true); return { g, m, h } })
  ne.thin = [[[-1.8, -2, -1.6], [-1.5, 1, -1.8], [-1.9, 4, -1.6], [-1.4, 8, -1.8], [-1.9, 14, -1.8]], [[1.9, -2, -1.4], [1.4, 1.6, -1.8], [1.9, 4.4, -1.5], [1.5, 8.5, -1.8], [1.9, 14, -1.8]]].map((p, i) => { const v = vessel(p, { r: 0.24, color: i ? 0xd8283c : 0x5a4fd0 }); O.add(v); return v })
  ne.fat = [...Array(24)].map((_, i) => ball(O, M({ color: 0xff9f9a, roughness: 0.25, clearcoat: 1 }), 0.3 + 0.25 * hash(i), (i % 2 ? 1 : -1) * (1.7 + hash(i + 3) * 1.2), -1 + i * 0.4, -1.8 + hash(i + 11), 1, 0.9, 1, 28)); [[-1.0, 0.9, 3], [1.05, 2.9, 3], [-1.1, 4.4, 2.8]].forEach((p, i) => ball(O, M({ color: 0xffb0a0, roughness: 0.2, clearcoat: 1 }), 0.22, ...p))
  ne.set = (t) => { const k = ss(ev.fire - 0.1, ev.fire + 0.15, t), s = (t - ev.fire) * 1.1; ne.v.set(t, 1.2 + 0.12 * Math.sin(t * 11), 0.2, 1); ne.v.material.hot(0.9); ne.fl.hot(0.35); ne.thin.forEach((v) => v.set(t)); ne.main.set(s * 1.0 - 0.3, k); ne.gl.forEach((q, i) => { const al = ((((s - 0.3 + 0.5) % 1) + 1) % 1 + i) / 1.5; q.visible = al < 1; if (al < 1) { q.position.copy(ne.main.curve.getPointAt(al)); q.position.z += 0.4; q.scale.setScalar(1.9); q.material.opacity = 0.75 * k } }); ne.tw.forEach((n, i) => n.set(s * 1.6 + i * 0.13, k))
    ne.bulbs.forEach((b, i) => { const p = k * (0.5 + 0.5 * Math.sin(t * 20 + i * 1.3)); b.m.emissiveIntensity = 2.2 * p; b.g.scale.setScalar(1 + 0.3 * p); b.g.position.x = ne.ends[i][0] + 0.02 * k * Math.sin(t * 90 + i); b.h.scale.setScalar(0.25 + 0.9 * p); b.h.material.opacity = 0.6 * p }) } }

// ================================================================ INSIDE THE SKULL: the brain at work
const sk = {}
{ const O = G.SKULL; const w = mesh(new THREE.SphereGeometry(5, 90, 60), sk.wM = tissue({ color: 0x3f4fc0, size: 1.3, bump: 0.12, veins: 0.7, veinColor: 0x7a2fc0, rim: 0x5a7bff, wet: 0.2, rough: 0.7, side: THREE.BackSide }), 0, 0, 0, O); w.scale.set(0.8, 1.1, 0.85); w.castShadow = false
  const b = sk.b = brain({ r: 1 }); O.add(b); const dk = M({ color: 0x20243a, roughness: 0.3, clearcoat: 1 }), yl = M({ color: 0xffc928, roughness: 0.3, clearcoat: 1 })
  const band = mesh(new THREE.TorusGeometry(1, 0.065, 14, 60, PI), dk, 0, 0.02, 0.1, b); band.scale.set(0.98, 0.97, 1.6); for (const s of [-1, 1]) { const c = cyl(b, dk, 0.27, 0.27, 0.16, s * 0.98, 0, 0.12, 36); c.rotation.z = PI / 2; const d = cyl(b, yl, 0.18, 0.18, 0.2, s * 1.0, 0, 0.12, 36); d.rotation.z = PI / 2 }
  tube(b, dk, [[0.98, -0.1, 0.2], [0.95, -0.5, 0.75], [0.62, -0.62, 1.2], [0.36, -0.56, 1.36]], 0.032); ball(b, yl, 0.085, 0.34, -0.55, 1.37)
  sk.n = [[[-0.3, -4.2, 0.6], [-0.7, -2.6, 0.5], [-0.35, -1.5, -0.5], [-0.15, -0.3, -0.6]], [[0.9, -4.2, 0.2], [0.9, -2.4, 0.2], [0.4, -1.4, -0.5], [0.15, -0.3, -0.6]]].map((p) => { const n = nerve(p, { r: 0.1 }); O.add(n); return n })
  sk.v = [[[-2.4, -3.6, -1.6], [-1.6, -0.6, -2.2], [-1.4, 1.6, -2.2], [0.2, 3.6, -2]], [[2.4, -3, -1.6], [1.6, 0.4, -2.2], [1.7, 2, -2], [0.6, 4, -2]], [[-3, 1.6, -2], [-1, 2.3, -2.4], [1.2, 1.9, -2.4], [3, 2.6, -2]]].map((p, i) => { const v = vessel(p, { r: 0.17, color: i === 1 ? 0x6a4fe0 : 0xe0304a }); O.add(v); return v })
  sk.bub = new Swarm(O, new THREE.SphereGeometry(1, 24, 18), M({ color: 0xaad4ff, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.35 }), 34)
  sk.al = spr('255,60,40', O, true, true); sk.al.position.set(0, 0.6, -2.4)
  const face = b.children.at(-1).isGroup ? b.children.at(-1) : b.children.find((q) => q.isGroup && q.children.length > 6); sk.mo = face.children.at(-1); sk.mo.material = M({ color: 0x5c0a1c, roughness: 0.75 })
  sk.te = ball(face, M({ color: 0xfffdf2, roughness: 0.25, clearcoat: 1 }), 1, 0, 0, 0); sk.to = ball(face, M({ color: 0xff5f7c, roughness: 0.4, clearcoat: 1 }), 1, 0, 0, 0)
  smoothEdge(b); edge(b, 0.9)
  sk.set = (t) => { const o = env('BRAIN', t), a = t * 13; b.mood(o, [0.25 * Math.sin(t * 6), 0.15], 0.9); { const m = sk.mo.scale, p = sk.mo.position; m.x *= 1.35; sk.te.visible = sk.to.visible = o > 0.12; sk.te.scale.set(m.x * 0.7, Math.min(0.05, m.y * 0.3), 0.05); sk.te.position.set(0, p.y + m.y * 0.6, p.z + 0.045); sk.to.scale.set(m.x * 0.55, m.y * 0.36, 0.05); sk.to.position.set(0, p.y - m.y * 0.52, p.z + 0.045) } b.position.y = 0.45 + 0.07 * Math.abs(Math.sin(a * 0.5)) + 0.05 * o; b.rotation.set(-0.06 - 0.1 * o, 0.16 * Math.sin(t * 3.1), 0.09 * Math.sin(t * 5)); b.scale.set(1 + 0.03 * o, 1 - 0.03 * o, 1)
    sk.n.forEach((n, i) => n.set(t * 1.4 + i * 0.4, 1)); sk.v.forEach((v) => v.set(t)); sk.al.scale.setScalar(5 + 1.2 * Math.sin(t * 14)); sk.al.material.opacity = 0.35 + 0.25 * Math.sin(t * 14)
    sk.bub.reset(); for (let i = 0; i < 34; i++) { const y = ((hash(i) * 6 + t * (0.3 + 0.4 * hash(i + 4))) % 6) - 3, nr = i < 5; sk.bub.add((nr ? (i % 2 ? 1 : -1) * (0.85 + 0.2 * hash(i)) : (hash(i + 9) - 0.5) * 4), y, nr ? 3 : -1.6 + hash(i + 2) * 2.4, nr ? 0.12 : 0.03 + 0.08 * hash(i + 6)) } sk.bub.commit() } }

// ================================================================ 27% against 12%: one scoop = 3%
const st = {}
{ const O = G.STATS; st.c = [[9, -0.44], [4, 0.44]].map(([n, x]) => { const c = iceCone(n, 0.21, 0.187); c.position.set(x, 0.78, 0.9); O.add(c); return c })
  const wd = M({ color: 0xc98748, roughness: 0.7 }), wh = M({ color: 0xfffaf0, roughness: 0.5 }); rbox(O, wd, 1.9, 0.09, 0.6, 0, 0.62, 0.9, 0.03); for (const x of [-0.8, 0.8]) rbox(O, wh, 0.1, 0.6, 0.4, x, 0.3, 0.9, 0.03); for (const s of [-0.44, 0.44]) { const r = mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 40), wh, s, 0.68, 0.9, O); r.rotation.x = PI / 2 }
  st.t = [['fast', 'FAST', '27%'], ['slow', 'SLOW', '12%']].map(([c, a, b]) => { const q = document.createElement('div'); q.className = 'tag ' + c; q.innerHTML = a + '<br><b>' + b + '</b>'; document.body.append(q); return q })
  st.set = (t) => { st.c.forEach((c, j) => { let top = 0; c.scoops.forEach((s, i) => { const a = ev.stack + 0.05 + i * 0.13 + j * 0.06, k = cl((t - a) / 0.22); s.visible = k > 0; s.scale.setScalar(Math.max(0.04, back(k))); if (k > 0) top = i + k; s.position.x = 0.012 * i * Math.sin(t * 2.6 + i * 0.35) }); st.y = st.y || []; st.y[j] = 0.78 + 0.325 + 0.187 * top + 0.4 }) } }

// ================================================================ camera + light helpers
const F = V3(), cam = (p, l, fov, roll = 0) => { camera.position.set(...p); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(...l); camera.updateMatrixWorld() }
function light(o) { const k = o.k, s = o.s || 1; key.color.set(o.kc ?? 0xfff0dd); key.intensity = (o.ki ?? 60) * s * s; key.position.copy(F).add(V3(...k).multiplyScalar(s)); key.target.position.copy(F); key.angle = o.ang ?? 0.7
  rim.color.set(o.rc ?? 0x6fc0ff); rim.intensity = o.ri ?? 3; rim.position.copy(F).add(V3(...(o.r || [2, 1.2, -2]))); rim.target.position.copy(F); hemi.intensity = o.h ?? 0.45; sun.intensity = o.sun ?? 0; sun.position.set(k[0] * 2.4, 7, 5); const p = o.pt; pt.intensity = p ? p[2] : 0; if (p) { pt.position.set(...p[0]); pt.color.set(p[1]) }
  aimLights(camera, { key: k, rim: o.r || [2, 1.2, -2], rc: o.rc ?? 0x6fc0ff, ri: o.fri ?? 2, lift: o.lift }) }
// one strong warm key from the side the camera does NOT come from, weak fill, cool light from behind on the other side
const SUNNY = { k: [1.7, 1.6, 2.3], kc: 0xffd29c, ki: 112, r: [-2.4, 1.3, -1.6], ri: 1.6, h: 0.6, sun: 2.3, fri: 1.1, lift: 1.45 }, XR = { k: [1.7, 1.5, 2.2], kc: 0xffcd94, ki: 92, r: [-2.2, 1.2, -1.8], ri: 1.9, h: 0.5, fri: 1.2, lift: 1.35 }
const orb = (a, y, d, l, fov = 32, roll = 0) => cam([l[0] + Math.sin(a) * d, y, l[2] + Math.cos(a) * d], l, fov, roll)   // a: how far the camera walks round him, 0 = straight from the front
const near = (x, y, z, s = 1) => { G.OUT.near.position.set(x, y, z); G.OUT.near.scale.setScalar(s) }
const HOLD = { p: [-0.5, 0.78, 0.3], dir: [0.5, 0, 0.85], palm: [0.85, 0, -0.5], curl: 0.62 }
const HEADHAND = (t) => ({ p: [0.5, 1.3, 0.16], dir: [-0.12, 1, 0.1], palm: [-1, 0, 0.1], curl: 0.22 })
const freeze = (t, o = {}) => { const j = 0.011 * Math.sin(t * 157), g = Math.sin(t * 60); return { head: [-0.06, 0.05 + j, 0.05 + j * 1.5], lean: [0, j, 0], lid: 0, brow: 1.1, tilt: 0.9, look: [0.06 * Math.sin(t * 13), 0.55], open: 0.42 + 0.06 * g, smile: -0.9, w: 1.25, skew: 0.3 * Math.sin(t * 47) * 0.3, L: HEADHAND(t), R: { ...HOLD, p: [-0.5 + j, 0.78, 0.3] }, ...o } }

const SHOT = {
  1: (t, u, s) => { act(freeze(t), t, { cold: 1, pain: 0.95, scoops: 1 }); near(0.05, 0.6, 2.35); orb(-0.46 + 0.08 * u, 1.02, 3.55 - 0.35 * u, [0.02, 1.2, 0], 32, 0.07); P.facePos(F); fx.setAperture(0.09); light(SUNNY); return 'OUT' },
  2: (t, u, s, r) => { const d = ss(0.3, 0, r); act(freeze(t, { open: mix(0.5, 1.25, ss(0.55, 0.1, r)), smile: -0.2, look: [0, -0.35], w: 1.1, L: { p: [0.46, 0.66, 0.2] } }), t, { cold: 0.5, pain: 0, scoops: 1, inside: true }); X.set(ss(ev.scan, ev.scan + 0.8, t)); palM.cold(ss(ev.scan + 0.6, ev.scan + 1.1, t) * 1.2); palGlow.visible = true; palM.userData.u.uGlow.value.set(0x0a70ff).multiplyScalar(1.1 * ss(ev.scan + 0.6, ev.scan + 1.0, t) * (0.8 + 0.2 * Math.sin(t * 14))); palGlow.material.opacity = 0.7 * ss(ev.scan + 0.6, ev.scan + 1, t) * (0.65 + 0.35 * Math.sin(t * 14)); hn.set(0, 0.05); hn2.set(0, 0.05); icicles.visible = false
    { const a = mix(-0.5, -0.3, u) * (1 - d); orb(a, mix(1.36, 1.2, d), mix(3.45 - 0.3 * u, 0.62, d * d), [0, mix(1.2, 1.17, d), 0], 32, -0.05 * (1 - d)) } P.facePos(F); fx.setAperture(0.03); light(XR); return 'GLASS' },
  3: (t, u) => { mo.set(t); cam([0.12 * Math.sin(t * 1.5), -0.95 + 0.12 * u, 6.0 - 0.7 * u], [0, 0.28, 0], 48); F.set(0, 0.9, 0.8); fx.setAperture(0.05); const k = ss(0, 0.8, t - ev.touch); light({ k: [-0.9, -0.2, 2.6], s: 1.8, ki: 34, ri: 1, r: [1.5, 1, -2], h: 0.5, kc: 0xffe6da, pt: [[0, 0.2, 1.9], k > 0.3 ? 0x7fd0ff : 0xffb090, 5 + 5 * k] }); return 'MOUTH' },
  4: (t, u) => { const c = ss(ev.squeeze - 0.7, ev.squeeze + 0.3, t), k = mix(1.12, 0.45, ss(ev.squeeze - 0.15, ev.squeeze + 0.45, t)); ti.set(t, k, c, 0, 0.12); const a = -0.28 + 0.4 * u; cam([Math.sin(a) * 7.6, 0.1, Math.cos(a) * 7.6 - 0.5 * u], [0, -0.35, 0], 48); F.set(0, 0.2, 1.0); fx.setAperture(0.09); light({ k: [-2.0, 1.2, 1.9], kc: 0xffcf9a, s: 2, ki: 62, h: 0.3, ri: 3, pt: [[1.6, 1.2, 2.4], c > 0.5 ? 0x66c4ff : 0xffb090, 14 * Math.abs(c - 0.5) * 2 + 2] }); return 'TISSUE' },
  5: (t, u) => { tu.set(t); const z = -0.15 + 0.2 * u; cam([tu.cx(-2.6) + 0.42 - 0.1 * u, tu.cy(-2.6) - 0.16, z - 0.12], [tu.cx(-2.6), tu.cy(-2.6) - 0.2, -2.6], 48, 0.1 + 0.04 * Math.sin(t * 2)); F.copy(tu.H.position); F.z += 0.25; fx.setAperture(0.1); light({ k: [-0.75, 0.5, 1.6], kc: 0xffcf9a, s: 0.9, ki: 42, ri: 1, h: 0.3, pt: [[0.1, 0.4, -4.3], 0x6fb8ff, 5] }); return 'TUBE' },
  6: (t, u) => { const h = ss(ev.swell - 0.25, ev.swell + 0.35, t), c = 1 - ss(ev.swell - 0.75, ev.swell, t), k = mix(0.45, 1.5, back(cl((t - ev.swell + 0.1) / 0.5))) + 0.06 * h * Math.sin(t * 12); ti.set(t, k, c, h, 0.3); const a = 0.38 - 0.3 * u; cam([Math.sin(a) * 7.4, -0.3, Math.cos(a) * 7.4 + 1.9 * ss(0.1, 0.75, u)], [0, -0.3, 0], 48, -0.05); F.set(0, 0.2, 1.2); fx.setAperture(0.09); light({ k: [2.0, 1.2, 1.9], kc: 0xffcf9a, s: 2, ki: 62, h: 0.3, ri: 3, r: [-2, 1, -2], rc: 0xff9a50, pt: [[-1.6, 0.8, 2.6], h > 0.4 ? 0xff7a30 : 0x66c4ff, 4 + 14 * Math.abs(h - 0.4)] }); return 'TISSUE' },
  7: (t, u) => { ne.set(t); const m = ss(0.4, 0.98, u), y = mix(-0.9, 6.0, m); cam([0.5 * Math.sin(u * 2.4), y + 0.25, 6.0 - 0.5 * Math.sin(u * PI)], [0, y - 0.95 + 0.95 * m, 0], 46); F.set(0, y, 0.6); fx.setAperture(0.045); light({ k: [-1.9, 1.3, 1.9], kc: 0xffd2a0, s: 1.9, ki: 58, h: 0.35, ri: 3.2, rc: 0x9a7bff, pt: [[0, mix(-1, 6.6, m), 2.0], 0xffc040, 9] }); return 'NERVE' },
  8: (t, u) => { const a = ss(ev.arrive - 0.1, ev.arrive + 0.2, t), b = ss(ev.blame - 0.1, ev.blame + 0.15, t); act({ head: [0, -0.12 + 0.24 * u, 0], lid: 0.02, brow: 0.5 + 0.6 * b, tilt: 0.7, look: [0, mix(-0.4, 0.9, b)], open: mix(0.35, 0.6, b), smile: -0.5, L: { p: [0.46, 0.66, 0.2] }, R: HOLD }, t, { cold: 0, pain: b * 1.0, scoops: 1, inside: true }); X.set(1); palM.cold(0); palM.hot(1.1); palGlow.visible = false; hn.set(t * 1.5, 1); hn2.set(t * 1.5, 1)
    orb(-0.62 + 0.24 * u, 1.05, 3.4 - 0.3 * u, [0, 1.22, 0], 32, 0.06); P.facePos(F); fx.setAperture(0.03); light(XR); return 'GLASS' },
  9: (t, u) => { sk.set(t); { const a = 0.4 - 0.12 * u, d = 7.7 - 0.9 * u; cam([Math.sin(a) * d, 1.1, Math.cos(a) * d], [0, 0.08, 0], 34, -0.07) } F.set(0, 0.4, 1.1); fx.setAperture(0.045); light({ k: [-1.9, 1.4, 2.0], kc: 0xffcf9a, s: 1.9, ki: 92, h: 0.32, ri: 4.5, r: [2.2, 1, -1.6], rc: 0x66a8ff }); return 'SKULL' },
  10: (t, u) => { const L = (a) => Math.max(0, Math.sin(cl((t - a + 0.15) / 0.42) * PI)), k = Math.max(L(ev.lick1), L(ev.lick2)); act({ head: [0.02 + 0.05 * k, -0.2, -0.1 + 0.05 * Math.sin(t * 3)], lid: 0.42 - 0.2 * k, brow: 0.5, tilt: 0.15, look: [-0.35, -0.3], open: 0.16 + 0.35 * k, smile: 0.8, w: 0.95, L: { p: [0.4, 0.72, 0.3], curl: 0.3 }, R: { ...HOLD, p: [-0.56 + 0.03 * k, 0.56 + 0.03 * k, 0.36] } }, t, { scoops: 3, lick: k, tilt: [-0.05, 0, -0.2] }); near(-0.55, 0.5, 2.3); orb(-0.58 + 0.12 * u, 1.55, 3.55 - 0.3 * u, [-0.04, 1.13, 0], 32, -0.05); P.facePos(F); fx.setAperture(0.09); light(SUNNY); return 'OUT' },
  11: (t, u) => { st.set(t); near(0.85, 0.35, 2.3); cam([0.45 - 0.9 * u, 1.75, 7.4 - 0.25 * u], [0, 1.85, 0.9], 32); F.set(0, 1.7, 1.0); fx.setAperture(0.11); light({ ...SUNNY, s: 1.3 }); return 'STATS' },
  12: (t, u) => { const o = env('GUS', t), ln = TL.lines.find((l) => l.who === 'GUS'), end = ln.start + ln.dur, lookc = ss(end - 0.05, end + 0.12, t), c1 = t - ev.chomp, c2 = t - ev.chomp - 0.32
      const go = ss(-0.3, -0.02, c1), hitk = (c) => c > 0 ? Math.exp(-c * 9) : 0, ap = c1 < 0 ? ss(-0.3, -0.05, c1) : c2 < 0 ? ss(-0.2, -0.05, c2) : 0, n = c2 > 0 ? 1 : c1 > 0 ? 2 : 3, nod = 0.1 * Math.sin((t - ln.start) * 9) * (1 - lookc) * ss(0, 0.1, t - ln.start), ate = ss(0, 0.12, c1)
      const topY = [0, 0.21, 0.38, 0.55][n], gx = -0.03, gy = 1.2 - topY * 0.93
      act({ head: [nod - 0.1 * ap, -0.16 * lookc * (1 - go), -0.05 * lookc * (1 - go)], lid: mix(0.3, 0.02, lookc), brow: mix(0.35, 1, lookc), tilt: -0.1 + 0.2 * ate, look: [mix(0, -0.75, lookc * (1 - go)), mix(0.05, -0.2, lookc)], open: Math.max(o * 0.75, ap * 1.35, ate * (0.12 + 0.12 * Math.abs(Math.sin(t * 17)))), smile: mix(0.6, 0.2, ate), w: 1 + 0.3 * ap, squash: 0.06 * (hitk(c1) + hitk(c2)), L: { p: [0.42, mix(1.0, 0.7, lookc), 0.36], dir: [0.1, 1, 0.1], palm: [-0.3, 0, 1], curl: 0.75, point: lookc < 0.5 }, R: { ...HOLD, p: [mix(-0.5, gx, go), mix(0.78, gy, go), mix(0.3, 0.5, go)], dir: [mix(0.5, 0.95, go), 0, mix(0.85, 0.3, go)], palm: [mix(0.85, 0.3, go), 0, mix(-0.5, -0.95, go)] } }, t, { scoops: n, cheeks: ate, tilt: [-0.28 * go, 0, 0] })
      near(0.0, 0.55, 2.35); orb(-0.5 + 0.16 * u, 1.12, 3.6 - 0.35 * u, [0, 1.17, 0], 32, 0.05); P.facePos(F); fx.setAperture(0.09); light(SUNNY); return 'OUT' },
  13: (t, u) => { const k = ss(ev.freeze - 0.1, ev.freeze + 0.25, t), sh = env('BRAIN', t), f = freeze(t); act({ ...f, brow: 1.1 * k + 0.2, open: mix(0.1, f.open, k), smile: mix(0.3, -0.9, k), look: [0, 0.55 * k], L: k > 0.05 ? { ...HEADHAND(t), p: [mix(0.42, 0.5, k), mix(0.7, 1.3, k), 0.18] } : { p: [0.42, 0.7, 0.3] } }, t, { cold: k, pain: ss(ev.freeze, ev.freeze + 0.25, t) * (0.95 + 0.35 * sh), scoops: 1, cheeks: 1 - k }); near(0.05, 0.6, 2.35); orb(-0.34 - 0.12 * u, 1.02, 3.2 + 0.35 * u, [0.02, 1.2, 0], 32, 0.07); P.facePos(F); fx.setAperture(0.09); light(SUNNY); return 'OUT' },
}
// ================================================================ captions
const capEl = document.getElementById('cap')
function caption(t) { const c = TL.captions.find((q) => t >= q.start && t < q.end); if (!c) { capEl.innerHTML = ''; return } const p = back(cl((t - c.start) / 0.14)); capEl.innerHTML = c.words.map((w) => `<span class="${w.key ? 'k' : ''}" style="transform:scale(${(w.key ? 0.7 + 0.36 * p : 0.92 + 0.08 * p).toFixed(3)})">${w.w}</span>`).join(' ') }
window.render = (t) => {
  t = Math.min(t, TL.total - 1e-4); const s = TL.shots.find((q) => t < q.end - 1e-6) || TL.shots.at(-1), u = (t - s.start) / (s.end - s.start)
  X.set(0); const pl = SHOT[s.id](t, cl(u), t - s.start, s.end - t)
  for (const n in G) G[n].visible = n === pl || (n === 'OUT' && pl === 'STATS'); P.root.visible = pl === 'OUT' || pl === 'GLASS'; if (G.OUT.visible) G.OUT.set(t)
  bub.forEach((b, i) => { b.scale.setScalar(0.06 + 0.12 * hash(i + 2)); b.position.y = 0.3 + ((hash(i + 3) * 2.4 + t * 0.12) % 2.4) }); st.t.forEach((q, j) => { q.style.display = pl === 'STATS' ? '' : 'none'; if (pl === 'STATS') { const v = V3(j ? 0.44 : -0.44, st.y[j], 0.9).project(camera); q.style.left = (v.x + 1) * 540 + 'px'; q.style.top = (1 - v.y) * 960 + 'px' } }); ti.lab.style.display = pl === 'TISSUE' ? '' : 'none'; if (pl === 'TISSUE') { const v = V3(0.12, 1.35, 0.4).project(camera), q = back(cl((t - s.start - 0.12) / 0.25)); ti.lab.style.left = (v.x + 1) * 540 + 'px'; ti.lab.style.top = (1 - v.y) * 960 + 'px'; ti.lab.style.transform = `translate(-50%,-50%) scale(${q.toFixed(3)})` } caption(t); if (pl === 'GLASS') NB.draw(t); scene.updateMatrixWorld(true); fx.render(t, F); return s.id
}
