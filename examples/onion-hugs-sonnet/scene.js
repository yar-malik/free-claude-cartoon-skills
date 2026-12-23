// Onion Hugs: window.render(t) draws the whole picture for time t. Deterministic.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { cinematic } from './cinematic.js'

const TL = window.TL, W = 1080, H = 1920
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, k) => a + (b - a) * k
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2 }
const backOut = (k) => { k = clamp(k); return 1 + 2.9 * Math.pow(k - 1, 3) + 1.9 * Math.pow(k - 1, 2) }
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const h3 = (i, j, k) => hash(i * 157.31 + j * 113.97 + k * 271.11)
function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (a) => a * a * (3 - 2 * a)
  const u = f(x - i), v = f(y - j), w = f(z - k)
  return lerp(lerp(lerp(h3(i, j, k), h3(i + 1, j, k), u), lerp(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), lerp(lerp(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), lerp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w)
}

// ---- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1); renderer.setSize(W, H)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08
renderer.outputColorSpace = THREE.SRGBColorSpace
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0f1a1d); scene.fog = new THREE.Fog(0x0f1a1d, 12, 30)
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 100); scene.add(camera)
const pm = new THREE.PMREMGenerator(renderer)
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
const studioEnv = (() => {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x231b14)
  const box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  box(-5, 5, 5, 3, 3, 0xffe2bd, 12); box(5.5, 4, 4.5, 1.4, 3.4, 0xffe9d0, 8); box(0, 8, -1, 5, 1.4, 0xfff0dd, 7); box(7, 2, -4, 1.3, 6, 0x9cc0ff, 8); box(-7, 2, -4, 1.3, 6, 0x9cc0ff, 6)
  return pm.fromScene(s, 0.01).texture
})()

// ---- textures
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c }
function tex(c, { srgb = true, rep = null } = {}) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t }
const blob = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
function skin(seed, draw, fine = 16) {
  const maps = {}
  for (const m of ['color', 'bump', 'rough']) maps[m] = tex(canvas(2048, 1024, (g) => {
    g.scale(2, 2); draw(g, 1024, 512, m, rng(seed)); g.setTransform(1, 0, 0, 1, 0, 0)
    if (m === 'bump') { const R = rng(seed + 900); for (let i = 0; i < fine * 1000; i++) { g.fillStyle = R() < 0.6 ? 'rgba(20,20,20,.4)' : 'rgba(240,240,240,.35)'; g.beginPath(); g.arc(R() * 2048, R() * 1024, 0.8 + R() * 1.8, 0, 7); g.fill() } }
  }), { srgb: m === 'color' })
  return maps
}
const onionSkin = (seed, base, a, b, line, hi) => skin(seed, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? base : m === 'bump' ? '#808080' : '#666'; g.fillRect(0, 0, w, h)
  if (m === 'color') for (let i = 0; i < 260; i++) blob(g, R() * w, R() * h, 20 + R() * 70, R() < 0.5 ? a : b, 0.4)
  for (let i = 0; i < 150; i++) {   // papery veins running from root to tip
    const x = (i + R()) * (w / 150), big = R() < 0.25
    g.strokeStyle = m === 'color' ? (R() < 0.6 ? line : hi) : m === 'bump' ? (R() < 0.5 ? 'rgba(10,10,10,.7)' : 'rgba(250,250,250,.6)') : 'rgba(200,200,200,.4)'
    g.lineWidth = big ? 3.5 : 1.3; g.beginPath()
    for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 3, y); g.stroke()
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = m === 'color' ? 'rgba(110,55,20,.3)' : 'rgba(30,30,30,.5)'; g.fillRect(R() * w, R() * h, 1.5, 3 + R() * 5) }
}, 12)
const goldSkin = onionSkin(3, '#d98f2c', 'rgba(176,98,22,A)', 'rgba(250,196,90,A)', 'rgba(128,62,12,.55)', 'rgba(255,226,150,.6)')
const redSkin = onionSkin(7, '#8e2160', 'rgba(95,10,60,A)', 'rgba(190,60,130,A)', 'rgba(60,0,35,.6)', 'rgba(255,170,215,.45)')
const tomatoSkin = skin(41, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#d32417' : m === 'bump' ? '#808080' : '#303030'; g.fillRect(0, 0, w, h)
  if (m === 'color') for (let i = 0; i < 300; i++) blob(g, R() * w, R() * h, 20 + R() * 60, R() < 0.5 ? 'rgba(170,15,8,A)' : 'rgba(250,80,40,A)', 0.35)
  for (let i = 0; i < 2000; i++) { g.fillStyle = m === 'color' ? 'rgba(255,200,170,.25)' : 'rgba(180,180,180,.35)'; g.fillRect(R() * w, R() * h, 1.5, 1.5) }
}, 10)
const carrotSkin = skin(37, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#ee7518' : m === 'bump' ? '#808080' : '#909090'; g.fillRect(0, 0, w, h)
  if (m === 'color') for (let i = 0; i < 220; i++) blob(g, R() * w, R() * h, 10 + R() * 40, R() < 0.5 ? 'rgba(210,80,5,A)' : 'rgba(255,160,60,A)', 0.35)
  for (let i = 0; i < 130; i++) { const y = R() * h, l = 40 + R() * 220, x = R() * w; g.strokeStyle = m === 'color' ? 'rgba(150,62,8,.6)' : m === 'bump' ? 'rgba(10,10,10,.75)' : 'rgba(255,255,255,.5)'; g.lineWidth = 1.5 + R() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (R() - 0.5) * 7, x + l, y); g.stroke() }
})
const potatoSkin = skin(11, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#bd8b55' : m === 'bump' ? '#808080' : '#d0d0d0'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 500; i++) blob(g, R() * w, R() * h, 12 + R() * 60, m === 'color' ? (R() < 0.5 ? 'rgba(140,95,52,A)' : 'rgba(216,172,112,A)') : (R() < 0.5 ? 'rgba(40,40,40,A)' : 'rgba(220,220,220,A)'), 0.35)
  for (let i = 0; i < 7000; i++) { g.fillStyle = m === 'color' ? 'rgba(85,52,22,.55)' : m === 'bump' ? 'rgba(30,30,30,.6)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(R() * w, R() * h, 0.5 + R() * 1.8, 0, 7); g.fill() }
}, 24)
const wood = (seed, base, dark) => skin(seed, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? base : m === 'bump' ? '#808080' : '#a0a0a0'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 240; i++) { const y0 = R() * h, amp = 3 + R() * 9, f = 0.004 + R() * 0.01, ph = R() * 6; g.strokeStyle = m === 'color' ? dark.replace('A', 0.15 + R() * 0.3) : 'rgba(20,20,20,.3)'; g.lineWidth = 0.6 + R() * 2.2; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x * f + ph) * amp); g.stroke() }
}, 2)
const boardW = wood(51, '#c8965e', 'rgba(105,62,28,A)'), counterW = wood(52, '#6e4225', 'rgba(34,18,8,A)')
const tileTex = tex(canvas(512, 512, (g, w) => { const R = rng(61); g.fillStyle = '#112426'; g.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { g.fillStyle = `hsl(${180 + R() * 10},42%,${24 + R() * 11}%)`; g.fillRect(i * 128 + (j % 2) * 64 + 5, j * 64 + 5, 118, 54) } }), { rep: [8, 5] })
const clothTex = tex(canvas(256, 256, (g, w) => { g.fillStyle = '#f0e9dc'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(185,30,40,.55)'; g.fillRect(i * 32, 0, 16, w); g.fillRect(0, i * 32, w, 16) } }), { rep: [3, 2] })
const leafTex = tex(canvas(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2c661c'); gr.addColorStop(0.5, '#62a236'); gr.addColorStop(1, '#2c661c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#bcdc8c'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke(); g.lineWidth = 2.5; for (let y = 40; y < h; y += 45) { g.beginPath(); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * 0.3, y + 10, 0, y - 15); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * 0.7, y + 10, w, y - 15); g.stroke() } }))
const skyTex = tex(canvas(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3f7c'); gr.addColorStop(0.55, '#8a6398'); gr.addColorStop(0.85, '#f29a6a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#20223a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.84 - Math.sin(x * 0.03) * 20); g.lineTo(w, h); g.fill() }))
const knitTex = tex(canvas(256, 64, (g, w, h) => { g.fillStyle = '#1f63d6'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = '#f4f1e8'; g.fillRect(x, 0, 9, h) } g.strokeStyle = 'rgba(0,0,30,.35)'; g.lineWidth = 2; for (let x = 0; x < w; x += 6) for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 5); g.lineTo(x + 6, y); g.stroke() } }), { rep: [6, 1] })
const softTex = tex(canvas(128, 128, (g) => blob(g, 64, 64, 64, 'rgba(255,255,255,A)', 1)))
const steamTex = tex(canvas(256, 256, (g) => { const R = rng(5); for (let i = 0; i < 26; i++) blob(g, 70 + R() * 116, 70 + R() * 116, 30 + R() * 50, 'rgba(255,255,255,A)', 0.22) }))
const poreN = (() => { const n = 256, H0 = new Float32Array(n * n), R = rng(77); for (let i = 0; i < 1500; i++) { const cx = R() * n | 0, cy = R() * n | 0, r = 2 + R() * 5, a = R() < 0.6 ? -1 : 0.8; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const k = 1 - (x * x + y * y) / (r * r); if (k > 0) H0[((cy + y + n) % n) * n + (cx + x + n) % n] += a * k * k } } return tex(canvas(n, n, (g) => { const im = g.createImageData(n, n), at = (x, y) => H0[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = V(at(x - 1, y) - at(x + 1, y), at(x, y + 1) - at(x, y - 1), 1.6).normalize(), o = (y * n + x) * 4; im.data.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], o) } g.putImageData(im, 0, 0) }), { srgb: false, rep: [7, 4] }) })()

// ---- materials
const P = (o) => new THREE.MeshPhysicalMaterial(o), S = (o) => new THREE.MeshStandardMaterial(o)
const veg = (s, bump, rough, cc, ccr, n) => P({ map: s.color, bumpMap: s.bump, bumpScale: bump, roughnessMap: s.rough, roughness: rough, clearcoat: cc, clearcoatRoughness: ccr, clearcoatNormalMap: poreN, clearcoatNormalScale: new THREE.Vector2(n, n) })
const M = {
  gold: veg(goldSkin, 4, 0.75, 0.8, 0.2, 0.2), red: veg(redSkin, 4, 0.7, 0.9, 0.16, 0.18), tomato: veg(tomatoSkin, 1, 0.5, 1, 0.06, 0.09), carrot: veg(carrotSkin, 4.5, 0.6, 0.7, 0.22, 0.3), potato: veg(potatoSkin, 5, 0.72, 0.45, 0.38, 0.5),
  goldLimb: S({ color: 0x9a5a1c, roughness: 0.6 }), redLimb: S({ color: 0x5e1842, roughness: 0.6 }), potatoLimb: S({ color: 0x86592f, roughness: 0.8 }), stem: S({ color: 0x4a862a, roughness: 0.55 }),
  leaf: S({ map: leafTex, side: THREE.DoubleSide, roughness: 0.55 }), tuft: S({ color: 0xd9bd84, roughness: 0.9 }),
  eyeW: P({ color: 0xfbfaf3, roughness: 0.2, clearcoat: 1 }), pupil: S({ color: 0x050505, roughness: 0.1 }), hl: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  brow: S({ color: 0x35200f, roughness: 0.8 }), mouth: S({ color: 0x3b0b0e, roughness: 0.6 }), tongue: S({ color: 0xe0606a, roughness: 0.4 }), teeth: S({ color: 0xfffdf5, roughness: 0.3 }), line: S({ color: 0x35120a, roughness: 0.7, side: THREE.DoubleSide }),
  scarf: P({ map: knitTex, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x9fc4ff) }), band: S({ color: 0xd8232a, roughness: 0.8 }), pearl: P({ color: 0xfff4e6, roughness: 0.12, clearcoat: 1 }), cap: P({ color: 0x3f6b4a, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x9fd0a8) }), petal: P({ color: 0xffcf1f, roughness: 0.4, clearcoat: 0.6 }),
  water: P({ color: 0x8fd6ff, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.82, emissive: 0x1a4a70 }),
  board: S({ color: 0x9a7c66, map: boardW.color, bumpMap: boardW.bump, bumpScale: 2, roughness: 0.65 }), counter: S({ map: counterW.color, bumpMap: counterW.bump, bumpScale: 2, roughness: 0.55 }), tiles: S({ map: tileTex, roughness: 0.3, color: 0x93a3a2 }), cloth: S({ map: clothTex, roughness: 0.95 }),
  glass: P({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, depthWrite: false }), copper: S({ color: 0xc0683a, metalness: 1, roughness: 0.32 }), steel: S({ color: 0xc8ccd0, metalness: 1, roughness: 0.28 }), dark: S({ color: 0x222222, metalness: 0.7, roughness: 0.5 }),
}
const clay = {}; const col = (c, r = 0.45) => clay[c + '_' + r] ||= P({ color: c, roughness: r, clearcoat: 0.4 })
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m }
function add(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = null, cast = true) { const m = mesh(geo, mat, cast); m.position.set(...p); m.rotation.set(...r); if (s) m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); parent.add(m); return m }
const sph = new THREE.SphereGeometry(1, 24, 16), box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n)
const capY = (r, L) => { const g = new THREE.CapsuleGeometry(r, L, 6, 14); g.translate(0, -L / 2, 0); return g }
function lumpy(geo, amp, freq, seed) { if (!geo.index) { geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo) } const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * freq + seed, v.y * freq, v.z * freq); v.multiplyScalar(1 + (n - 0.5) * amp); p.setXYZ(i, v.x, v.y, v.z) } geo.computeVertexNormals(); return geo }
function leafGeo(len, wid, curl) { const g = new THREE.PlaneGeometry(wid, len, 6, 16); g.translate(0, len / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), v = y / len, x = p.getX(i) * Math.pow(Math.sin(Math.PI * clamp(v * 0.95 + 0.03)), 0.8); p.setXYZ(i, x, y, curl * v * v * len - 0.25 * Math.abs(x)) } g.computeVertexNormals(); return g }
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 20, r, 7)

// ---- bodies
function onionGeo() {
  const pts = [[0.004, -0.5], [0.16, -0.49], [0.37, -0.42], [0.53, -0.27], [0.61, -0.07], [0.59, 0.11], [0.49, 0.27], [0.33, 0.39], [0.18, 0.48], [0.09, 0.57], [0.05, 0.66], [0.02, 0.72], [0.0, 0.725]]
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80), 128); g.rotateY(Math.PI)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.014 * Math.sin(Math.atan2(z, x) * 14); p.setX(i, x * k); p.setZ(i, z * k) }
  g.computeVertexNormals(); return g
}
function potatoGeo() { const g = new THREE.SphereGeometry(1, 128, 96); g.rotateY(-Math.PI / 2); const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (vnoise(v.x * 1.8 + 3, v.y * 1.8, v.z * 1.8) - 0.5) * 0.22; p.setXYZ(i, v.x * k * 0.66, v.y * k * 0.56, v.z * k * 0.52) } g.computeVertexNormals(); return g }
function tomatoGeo() { const g = new THREE.SphereGeometry(0.58, 96, 64); g.rotateY(-Math.PI / 2); const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.05 * Math.cos(5 * Math.atan2(v.z, v.x)) * (Math.hypot(v.x, v.z) / 0.58); let y = v.y * 0.82; if (v.y > 0.4) y -= (v.y - 0.4) * 0.55; p.setXYZ(i, v.x * k, y, v.z * k) } g.computeVertexNormals(); return g }
function carrotGeo() { const pts = []; for (let i = 0; i <= 60; i++) { const v = i / 60; let r = 0.4 * Math.pow(v, 0.6); if (v > 0.88) r *= Math.sqrt(1 - Math.pow((v - 0.88) / 0.12, 2) * 0.9); r *= 1 + 0.03 * Math.sin(v * 70); pts.push(new THREE.Vector2(Math.max(0.004, r), -0.75 + v * 1.5)) } pts.push(new THREE.Vector2(0, 0.75)); const g = new THREE.LatheGeometry(pts, 80); g.rotateY(Math.PI); return lumpy(g, 0.025, 4, 9) }

// ---- face
function makeEye(r, iris, lidMat) {
  const g = new THREE.Group(); add(g, new THREE.SphereGeometry(r, 32, 24), M.eyeW, [0, 0, 0], [0, 0, 0], null, false)
  const look = new THREE.Group(); g.add(look)
  const on = (x, y, k) => V(x, y, 1).normalize().multiplyScalar(r * k).toArray()
  add(look, new THREE.SphereGeometry(r * 0.56, 24, 16), P({ color: iris, roughness: 0.2, clearcoat: 1 }), [0, 0, r * 0.84], [0, 0, 0], [1, 1, 0.3], false)
  add(look, new THREE.SphereGeometry(r * 0.36, 20, 12), M.pupil, [0, 0, r * 0.93], [0, 0, 0], [1, 1, 0.25], false)
  add(look, new THREE.SphereGeometry(r * 0.13, 12, 8), M.hl, on(0.22, 0.26, 0.98), [0, 0, 0], [1, 1, 0.4], false)
  add(look, new THREE.SphereGeometry(r * 0.06, 8, 6), M.hl, on(-0.18, -0.2, 0.99), [0, 0, 0], [1, 1, 0.4], false)
  const lidT = add(g, new THREE.SphereGeometry(r * 1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  const lidB = add(g, new THREE.SphereGeometry(r * 1.1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  add(lidT, new THREE.TorusGeometry(r * 1.12, r * 0.07, 6, 32, Math.PI), M.brow, [0, 0, 0], [Math.PI / 2, 0, 0], null, false)
  const shut = new THREE.Group(); g.add(shut); shut.visible = false
  for (const k of [-1, 1]) add(shut, new THREE.CapsuleGeometry(r * 0.11, r * 1.05, 6, 10), M.line, [0, k * r * 0.24, r * 1.16], [0, 0, Math.PI / 2 - k * 0.42], null, false)
  return { g, look, lidT, lidB, r, shut }
}
const setLids = (e, top, bot) => { e.lidT.rotation.x = lerp(Math.PI / 2 - 0.02, -0.75, clamp(top)); e.lidB.rotation.x = lerp(-Math.PI / 2 + 0.02, 0.8, clamp(bot)) }
function makeMouth(w, lipMat) {
  const g = new THREE.Group(), cav = new THREE.Group(); g.add(cav)
  add(cav, new THREE.SphereGeometry(1, 32, 16), M.mouth, [0, 0, -0.2], [0, 0, 0], [1, 1, 0.3], false)
  add(cav, new THREE.TorusGeometry(1, 0.11, 8, 40), lipMat, [0, 0, -0.02], [0, 0, 0], [1, 1, 1.4], false)
  add(cav, new THREE.SphereGeometry(1, 20, 12), M.tongue, [0, -0.45, -0.1], [0, 0, 0], [0.55, 0.42, 0.2], false)
  const teeth = add(cav, new THREE.BoxGeometry(1.2, 0.22, 0.1), M.teeth, [0, 0.66, -0.06], [0, 0, 0], null, false)
  const arc = add(g, new THREE.TorusGeometry(0.85, 0.09, 8, 24, Math.PI), M.line, [0, 0, 0.01], [0, 0, Math.PI], null, false)
  return { g, set(open, smile = 0.45, wide = 1) {
    const o = clamp(open); cav.visible = o > 0.06; arc.visible = !cav.visible
    const mw = w * wide * (1 - 0.15 * o), mh = w * (0.18 + 0.95 * o)
    cav.scale.set(mw, mh, w); teeth.scale.set(1, clamp(0.6 * w / mh, 0.1, 1.5), 1)
    arc.scale.set(w * wide, w * 1.2 * (smile < 0 ? Math.min(smile, -0.08) : Math.max(smile, 0.08)), w); arc.position.y = smile > 0 ? w * 0.1 : -w * 0.25
  } }
}

// ---- characters
const rc = new THREE.Raycaster()
function makeChar(o) {
  const C = { o }, sc = o.scale || 1
  C.root = new THREE.Group(); scene.add(C.root)
  C.hipG = new THREE.Group(); C.bodyG = new THREE.Group(); C.tilt = new THREE.Group(); C.root.add(C.hipG, C.bodyG); C.bodyG.add(C.tilt)
  C.body = mesh(o.geo, o.mat); C.body.position.y = o.bodyY; C.tilt.add(C.body); C.root.updateMatrixWorld(true)
  C.hit = (from, dir) => { rc.set(from, dir.normalize()); const h = rc.intersectObject(C.body, false)[0]; return { p: C.tilt.worldToLocal(h.point.clone()), n: h.face.normal.clone() } }
  const front = (x, y) => C.hit(V(x, y + o.bodyY, 5), V(0, 0, -1))
  C.front = front
  const F = o.face, fwd = (n, k) => n.clone().lerp(V(0, 0, 1), k).normalize()
  C.eyes = [1, -1].map((s) => { const h = front(s * F.ex, F.ey), e = makeEye(F.er, F.iris, o.lidMat), n = fwd(h.n, 0.55); e.g.position.copy(h.p).addScaledVector(n, -F.er * 0.22); e.g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(e.g); e.s = s; return e })
  C.brows = [1, -1].map((s) => { const h = front(s * F.ex * 1.05, F.ey + F.er * 1.55), g = new THREE.Group(), n = fwd(h.n, 0.45); g.position.copy(h.p).addScaledVector(n, 0.045); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(g); const r = new THREE.Group(); g.add(r); add(r, new THREE.CapsuleGeometry(F.er * 0.19, F.er * 1.15, 6, 12), M.brow, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.7], false); return { g, r, s, base: g.position.clone() } })
  { const h = front(0, F.my), n = fwd(h.n, 0.4); C.mouth = makeMouth(F.mw, o.lipMat); C.mouth.g.position.copy(h.p).addScaledVector(n, 0.035); C.mouth.g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(C.mouth.g) }
  C.arms = [1, -1].map((s) => {
    const h = C.hit(V(s * 5, o.shY + o.bodyY, 0.02), V(-s, 0, 0)), sh = new THREE.Group(); sh.position.copy(h.p).addScaledVector(h.n, -0.03); C.tilt.add(sh)
    add(sh, capY(o.lr, o.L1), o.limbMat); const el = new THREE.Group(); el.position.y = -o.L1; sh.add(el); add(el, capY(o.lr * 0.92, o.L2), o.limbMat)
    const hand = new THREE.Group(); hand.position.y = -o.L2 - o.lr; el.add(hand)
    add(hand, sph, o.limbMat, [0, 0, 0], [0, 0, 0], [o.lr * 2.1, o.lr * 2.3, o.lr * 1.6])
    for (const k of [-1, 0, 1]) add(hand, sph, o.limbMat, [k * o.lr * 1.3, -o.lr * 1.9, 0], [0, 0, 0], o.lr * 0.85)
    add(hand, sph, o.limbMat, [-s * o.lr * 2.1, o.lr * 0.3, o.lr * 0.5], [0, 0, 0], o.lr * 0.95)
    return { sh, el, s }
  })
  C.legs = [1, -1].map((s) => { const hp = new THREE.Group(); hp.position.x = s * o.hipX; C.hipG.add(hp); const rf = o.lr * 2.4; add(hp, capY(o.lr * 1.15, o.legLen - rf * 0.55), o.limbMat); add(hp, new THREE.SphereGeometry(rf, 16, 12), o.limbMat, [0, -o.legLen + rf * 0.55, rf * 0.5], [0, 0, 0], [1, 0.55, 1.5]); return { hp, s } })
  o.extras?.(C)
  C.pose = (p, t) => {
    C.root.visible = true; C.root.position.set(...p.pos); C.root.rotation.set(0, p.rotY || 0, 0); C.root.scale.setScalar(sc)
    const sq = (p.squash ?? 1) * (1 + Math.sin(t * 3.1 + o.seed) * 0.018), sit = p.sit || 0
    const hipY = lerp(o.legLen, 0.09, sit) + (p.lift || 0)
    C.bodyG.position.y = hipY; C.hipG.position.y = hipY; C.bodyG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
    C.tilt.rotation.set(p.tiltX || 0, 0, p.tiltZ || 0)
    C.legs.forEach((L) => L.hp.rotation.set(-1.45 * sit, 0, L.s * (0.25 * sit)))
    C.arms.forEach((A, i) => { const q = (p.arms && p.arms[i]) || [0.45, 0.15, 0.3, 0.2], sway = Math.sin(t * 2.3 + i * 2 + o.seed) * 0.08; A.sh.rotation.set(-q[1], 0, A.s * (q[0] + sway)); A.el.rotation.set(-q[3], 0, A.s * q[2]) })
    C.root.updateMatrixWorld(true)
    const bk = ((t + o.seed * 1.37) / 3.1) % 1, blink = bk < 0.05 ? Math.sin((bk / 0.05) * Math.PI) : 0
    const look = p.look || camera.position
    C.eyes.forEach((e, i) => {
      const lt = Array.isArray(p.lidT) ? p.lidT[i] : p.lidT ?? 0.88
      setLids(e, lt * (1 - blink), (p.lidB ?? 0.9) * (1 - blink * 0.5))
      e.shut.visible = !!p.squeeze; e.shut.scale.x = -e.s
      if (p.squeeze) setLids(e, 0, 0)
      const d = e.g.worldToLocal(look.clone()).normalize()
      e.look.rotation.set(-clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.4, 0.4), clamp(Math.atan2(d.x, d.z), -0.5, 0.5), 0)
    })
    const br = p.brow || [0, 0]
    C.brows.forEach((b) => { b.r.rotation.z = b.s * br[0]; b.g.position.copy(b.base); b.g.translateY(br[1] * F.er * 0.7) })
    C.mouth.set(p.mouth ?? 0, p.smile ?? 0.45, p.wide ?? 1)
    o.update?.(C, p, t)
    C.root.updateMatrixWorld(true)
  }
  return C
}

const onion = (mat, lid, limb, seed, iris, extras) => makeChar({ geo: onionGeo(), mat, lidMat: P({ color: lid, roughness: 0.4, clearcoat: 0.6 }), lipMat: S({ color: limb.color, roughness: 0.6 }), limbMat: limb, bodyY: 0.47, legLen: 0.34, hipX: 0.22, shY: -0.06, lr: 0.042, L1: 0.28, L2: 0.26, seed, face: { er: 0.14, ex: 0.175, ey: 0.08, my: -0.18, mw: 0.13, iris }, extras,
  update: (C, p, t) => C.tuft.forEach((g, i) => { g.rotation.z = g.userData.z + Math.sin(t * 2.6 + i) * 0.1 }) })
const tuftOf = (C) => { C.tuft = [-0.5, -0.15, 0.2, 0.55].map((z, i) => { const g = new THREE.Group(); g.position.set(0, 0.47 + 0.69, 0); g.userData.z = z; C.tilt.add(g); add(g, tube([[0, 0, 0], [0, 0.1, 0.02 * i], [-z * 0.1, 0.19 + i % 2 * 0.06, 0]], 0.014), M.tuft); return g })
  for (let i = 0; i < 9; i++) { const a = i * 0.7; add(C.tilt, tube([[Math.cos(a) * 0.09, -0.01, Math.sin(a) * 0.09], [Math.cos(a) * 0.14, -0.07, Math.sin(a) * 0.14], [Math.cos(a) * 0.2, -0.09 - (i % 3) * 0.02, Math.sin(a) * 0.2]], 0.006), M.tuft) } }
const ollie = onion(M.gold, 0xc47a1e, M.goldLimb, 1, 0x2f6fc0, (C) => {
  tuftOf(C)
  add(C.tilt, new THREE.TorusGeometry(0.52, 0.095, 16, 80), M.scarf, [0, 0.47 - 0.31, 0], [Math.PI / 2 + 0.09, 0.05, 0])
  const h = C.front(0.25, -0.33)
  add(C.tilt, box(0.15, 0.3, 0.06, 0.03), M.scarf, [h.p.x, h.p.y - 0.12, h.p.z + 0.09], [-0.15, 0, 0.15])
  for (let i = 0; i < 4; i++) add(C.tilt, capY(0.012, 0.06), M.scarf, [h.p.x - 0.07 + i * 0.043, h.p.y - 0.27, h.p.z + 0.11], [-0.15, 0, 0.15])
})
const ruby = onion(M.red, 0x7a1a52, M.redLimb, 6, 0x2b8a4a, (C) => {
  tuftOf(C)
  const h = C.hit(V(0.3, 5, 0.12), V(0, -1, 0)), f = new THREE.Group(); f.position.copy(h.p).add(V(0.02, 0.05, 0.03)); f.rotation.set(-0.5, 0, -0.45); C.tilt.add(f)
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(f, sph, M.petal, [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], [0, 0, a], [0.09, 0.055, 0.03]) }
  add(f, sph, M.band, [0, 0, 0.025], [0, 0, 0], 0.055)
  C.eyes.forEach((e) => [-0.5, -0.15, 0.2].forEach((a) => add(e.lidT, capY(0.008, 0.06), M.brow, [e.s * Math.cos(a) * e.r * 1.1, 0.01, Math.sin(-a) * e.r * 0.8 + 0.05], [0, 0, e.s * 2.1 + a * e.s], null, false)))
})
const tina = makeChar({ geo: tomatoGeo(), mat: M.tomato, lidMat: P({ color: 0xbd1d13, roughness: 0.25, clearcoat: 1 }), lipMat: S({ color: 0x8a0c10, roughness: 0.4 }), limbMat: M.stem, bodyY: 0.45, legLen: 0.34, hipX: 0.21, shY: -0.04, lr: 0.038, L1: 0.25, L2: 0.23, seed: 3, face: { er: 0.13, ex: 0.18, ey: 0.07, my: -0.17, mw: 0.12, iris: 0x2b6a2a },
  extras: (C) => {
    const top = new THREE.Group(); top.position.set(0, 0.45 + 0.39, 0); C.tilt.add(top)
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.rotation.y = i / 6 * 6.283; top.add(g); add(g, leafGeo(0.36, 0.14, -0.45), M.leaf, [0, 0, 0.02], [Math.PI / 2 - 0.25, 0, 0]) }
    add(top, cyl(0.025, 0.04, 0.2, 8), M.stem, [0, 0.09, 0], [0.2, 0, 0.1])
    for (let i = -7; i <= 7; i++) { const a = i * 0.13, h = C.front(Math.sin(a) * 0.5, -0.33 + 0.1 * (1 - Math.cos(a))); add(C.tilt, sph, M.pearl, [h.p.x + h.n.x * 0.025, h.p.y + h.n.y * 0.025, h.p.z + h.n.z * 0.025], [0, 0, 0], 0.033) }
  } })
const carl = makeChar({ geo: carrotGeo(), mat: M.carrot, lidMat: S({ color: 0xd8650f, roughness: 0.6 }), lipMat: S({ color: 0x9c3d0a, roughness: 0.6 }), limbMat: M.stem, bodyY: 0.56, legLen: 0.4, hipX: 0.14, shY: 0.05, lr: 0.044, L1: 0.28, L2: 0.25, seed: 4, face: { er: 0.12, ex: 0.135, ey: 0.3, my: 0.02, mw: 0.12, iris: 0x2a4f8a },
  extras: (C) => {
    C.fronds = []
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(0, 1.27, 0); g.rotation.y = i / 9 * 6.283; C.tilt.add(g); const tg = new THREE.Group(); tg.rotation.x = -0.25 - (i % 3) * 0.18; g.add(tg); add(tg, tube([[0, 0, 0], [0, 0.3, 0], [0, 0.55, -0.08]], 0.016), M.stem); for (let k = 1; k < 7; k++) for (const s of [-1, 1]) add(tg, leafGeo(0.2, 0.07, 0.3), M.leaf, [0, k * 0.085, -0.002 * k * k], [0, 0, -s * 0.85]); C.fronds.push({ g: tg, base: tg.rotation.x, i }) }
    add(C.tilt, new THREE.TorusGeometry(0.36, 0.05, 12, 60), M.band, [0, 0.56 + 0.52, 0], [Math.PI / 2, 0, 0])
  },
  update: (C, p, t) => C.fronds.forEach((L) => { L.g.rotation.x = L.base + Math.sin(t * 2.1 + L.i) * 0.08 }) })
const pete = makeChar({ geo: potatoGeo(), mat: M.potato, lidMat: P({ color: 0xb48353, roughness: 0.7 }), lipMat: S({ color: 0x7a4a22, roughness: 0.8 }), limbMat: M.potatoLimb, bodyY: 0.52, legLen: 0.32, hipX: 0.23, shY: -0.08, lr: 0.048, L1: 0.25, L2: 0.23, seed: 5, face: { er: 0.125, ex: 0.155, ey: 0.07, my: -0.2, mw: 0.12, iris: 0x5a3a1a },
  extras: (C) => {
    C.extra = [[-0.43, 0.17], [0.44, 0.2], [0.04, 0.34], [-0.45, -0.14], [0.45, -0.12], [0.29, -0.33], [-0.27, -0.33]].map(([x, y], i) => { const h = C.front(x, y), r = 0.062 + (i % 3) * 0.008, e = makeEye(r, 0x5a3a1a, C.o?.lidMat || P({ color: 0xa9784a, roughness: 0.7 })), n = h.n.clone().lerp(V(0, 0, 1), 0.35).normalize(); e.g.position.copy(h.p).addScaledVector(n, -r * 0.3); e.g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(e.g); return e })
    const top = C.hit(V(0.02, 5, 0), V(0, -1, 0)), cap = new THREE.Group(); cap.position.copy(top.p).add(V(0, -0.04, 0)); cap.rotation.set(-0.12, 0, -0.14); C.tilt.add(cap)
    add(cap, sph, M.cap, [0, 0.03, 0], [0, 0, 0], [0.34, 0.13, 0.33]); add(cap, sph, M.cap, [0, 0.0, 0.25], [0.1, 0, 0], [0.22, 0.03, 0.17]); add(cap, sph, M.cap, [0, 0.16, 0], [0, 0, 0], 0.035)
  },
  update: (C, p, t) => C.extra.forEach((e, i) => { const o = p.xo ? p.xo(i) : 0; setLids(e, o * 0.9, o * 0.9); e.shut.visible = !!p.squeeze; if (p.squeeze) setLids(e, 0, 0); e.g.scale.setScalar(0.85 + 0.3 * backOut(o)) }) })
const CHARS = { ollie, ruby, tina, carl, pete }

// ---- the kitchen
const set = new THREE.Group(); scene.add(set)
add(set, new THREE.PlaneGeometry(30, 16), M.counter, [0, -0.04, 2], [-Math.PI / 2, 0, 0], null, false)
add(set, new THREE.PlaneGeometry(30, 16), M.tiles, [0, 7, -5.2], [0, 0, 0], null, false)
add(set, box(10, 0.08, 4.2, 0.03), M.board, [0, -0.04, 0.3])
add(set, box(2.6, 0.02, 1.8, 0.01), M.cloth, [-5, 0, -1.8], [0, 0.25, 0])
const R = rng(2024), PAL = [0xc63d2f, 0x2f7d8c, 0xe2a62b, 0x6f8f3a, 0xe8dcc4, 0x8a4f9e, 0x2b5aa8, 0xd9731f]
const pick = () => PAL[R() * PAL.length | 0]
function jar(g, x, y, z) {
  const k = R(), c = pick()
  if (k < 0.35) { const h = 0.55 + R() * 0.5, r = 0.2 + R() * 0.1; add(g, cyl(r * 0.85, r * 0.85, h * 0.75), col(c, 0.7), [x, y + h * 0.39, z]); add(g, cyl(r, r, h), M.glass, [x, y + h / 2, z], [0, 0, 0], null, false); add(g, cyl(r * 1.05, r * 1.05, 0.1), M.copper, [x, y + h + 0.05, z]) }
  else if (k < 0.55) { const h = 0.4 + R() * 0.45; add(g, box(0.42, h, 0.4), col(c), [x, y + h / 2, z]); add(g, box(0.3, h * 0.35, 0.02, 0.008), col(0xf0e6cc), [x, y + h * 0.5, z + 0.21]) }
  else if (k < 0.75) { add(g, cyl(0.15, 0.2, 0.6), col(c, 0.2), [x, y + 0.3, z]); add(g, cyl(0.06, 0.09, 0.32), col(c, 0.2), [x, y + 0.75, z]) }
  else if (k < 0.88) { for (let i = 0; i < 3; i++) add(g, cyl(0.32 - i * 0.02, 0.2, 0.1), col(pick(), 0.25), [x, y + 0.06 + i * 0.11, z]) }
  else { let ox = -0.2; for (let i = 0; i < 4; i++) { const h = 0.6 + R() * 0.3; add(g, box(0.12, h, 0.4, 0.015), col(pick(), 0.6), [x + ox, y + h / 2, z]); ox += 0.135 } }
}
for (const [y, z] of [[1.45, -4.8], [3.0, -4.85], [4.65, -4.9]]) { add(set, box(20, 0.12, 0.8), M.board, [0, y - 0.06, z]); for (let x = -9.6; x < 9.6; x += 0.62 + R() * 0.2) if (!(x > 1.4 && x < 3.9 && y > 2)) jar(set, x, y, z) }
for (let x = -8.5; x < 8.5; x += 0.75 + R() * 0.45) jar(set, x, 0, -4.3 + R() * 0.6)
// window
add(set, new THREE.PlaneGeometry(2.3, 2.8), new THREE.MeshBasicMaterial({ map: skyTex, color: 0xcccccc, fog: false }), [2.65, 3.5, -5.05], [0, 0, 0], null, false)
for (const [w, h, x, y] of [[2.5, 0.14, 2.65, 4.95], [2.5, 0.2, 2.65, 2.05], [0.14, 2.9, 1.45, 3.5], [0.14, 2.9, 3.85, 3.5], [0.07, 2.8, 2.65, 3.5], [2.3, 0.07, 2.65, 3.5]]) add(set, box(w, h, 0.18, 0.02), col(0xe9dcc0), [x, y, -4.98])
// hanging pans, ladle, herbs, garlic
add(set, cyl(0.03, 0.03, 16, 8), M.dark, [0, 2.75, -4.3], [0, 0, Math.PI / 2])
for (const [i, x] of [-7, -5.4, -3.9, -2.3, -0.7, 0.8, 4.6, 6.2].entries()) {
  add(set, cyl(0.01, 0.01, 0.35, 6), M.dark, [x, 2.55, -4.3])
  if (i % 3 === 0) { add(set, cyl(0.36, 0.3, 0.1), M.copper, [x, 1.95, -4.3], [Math.PI / 2, 0, 0]); add(set, cyl(0.28, 0.28, 0.02), M.dark, [x, 1.95, -4.23], [Math.PI / 2, 0, 0]); add(set, new THREE.TorusGeometry(0.34, 0.035, 8, 40), M.steel, [x, 1.95, -4.23]); add(set, box(0.09, 0.45, 0.05), M.dark, [x, 2.28, -4.3]) }
  else if (i % 3 === 1) for (let k = 0; k < 14; k++) add(set, leafGeo(0.5, 0.14, 0.3), M.leaf, [x, 2.4, -4.3], [Math.PI + (R() - 0.5) * 0.8, R() * 6, (R() - 0.5) * 0.7])
  else for (let k = 0; k < 6; k++) add(set, sph, col(0xe8ddca, 0.6), [x + (R() - 0.5) * 0.25, 2.3 - k * 0.14, -4.3], [0, 0, 0], [0.12, 0.11, 0.12])
}
// big pot with steam, crate, bread
add(set, cyl(0.85, 0.78, 1.15, 48), M.copper, [-4.4, 0.58, -3]); add(set, new THREE.TorusGeometry(0.85, 0.06, 10, 48), M.copper, [-4.4, 1.16, -3], [Math.PI / 2, 0, 0])
for (const s of [-1, 1]) add(set, new THREE.TorusGeometry(0.2, 0.05, 10, 24, Math.PI), M.dark, [-4.4 + s * 0.86, 0.85, -3], [0, 0, -s * Math.PI / 2])
for (let i = 0; i < 3; i++) add(set, box(1.7, 0.18, 0.08), M.board, [4.6, 0.12 + i * 0.25, -2.6], [0, -0.2, 0])
for (let i = 0; i < 14; i++) add(set, sph, col([0xc63d2f, 0x6f8f3a, 0xe2a62b][i % 3], 0.25), [4 + R() * 1.3, 0.72 + R() * 0.2, -2.9 + R() * 0.3], [0, 0, 0], 0.2 + R() * 0.07)
add(set, new THREE.CapsuleGeometry(0.33, 0.9, 8, 20), col(0xc4823c, 0.8), [-2.6, 0.3, -3.5], [0, 0.3, Math.PI / 2])
// scraps on the counter, kept away from the actors' feet
for (let i = 0; i < 260; i++) {
  const x = (R() - 0.5) * 13, z = -3.4 + R() * 7; if (Math.abs(z - 0.3) < 0.9 && Math.abs(x) < 4) continue
  const k = R()
  if (k < 0.45) add(set, sph, col(0x3a2b20, 0.8), [x, 0.03, z], [0, 0, 0], 0.03 + R() * 0.02)
  else if (k < 0.65) add(set, box(0.05, 0.04, 0.05, 0.008), col(0xf4f0e6), [x, 0.03, z], [0, R() * 3, 0])
  else if (k < 0.82) add(set, leafGeo(0.22, 0.12, 0.3), M.leaf, [x, 0.03, z], [-1.45, 0, R() * 6])
  else { add(set, cyl(0.13, 0.13, 0.06, 20), col(0xee7a1e), [x, 0.035, z]); add(set, cyl(0.06, 0.06, 0.064, 16), col(0xf6a54a), [x, 0.036, z]) }
}
for (const [x, z, a] of [[-1.9, 2.1, 0.5], [2.0, 1.9, -0.6], [-4.2, 1.5, -0.3], [4.3, 1.6, 0.4]]) {   // spoons, garlic and tomatoes in front of the action
  add(set, new THREE.CapsuleGeometry(0.06, 1.3, 6, 12), M.board.clone(), [x, 0.08, z], [0, a, Math.PI / 2]); add(set, sph, M.board.clone(), [x + Math.cos(a) * 0.75, 0.1, z - Math.sin(a) * 0.75], [0, a, 0], [0.27, 0.08, 0.19])
  if (Math.abs(x) > 3) add(set, sph, col(0xe8ddca, 0.6), [x * 1.3, 0.14, z - 0.55], [0, 0, 0], [0.17, 0.15, 0.17]); if (Math.abs(x) > 3) add(set, cyl(0.01, 0.06, 0.13, 8), col(0xd8c7a4, 0.8), [x * 1.3, 0.32, z - 0.55])
}
// string lights
const bulbs = []
for (let i = 0; i < 30; i++) { const x = -8 + i * 0.56, y = 3.95 + Math.pow(((i % 7) - 3) / 3, 2) * 0.3; bulbs.push(add(set, sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb45a).multiplyScalar(5), fog: false }), [x, y, -3.9], [0, 0, 0], 0.045, false)) }
// near the lens
const fg = new THREE.Group(); camera.add(fg)
const fgLeaves = [0, 1, 2, 3, 4, 5].map((i) => add(fg, leafGeo(0.42, 0.17, 0.3), M.leaf.clone(), [0, 0, 0], [0, 0, 0], null, false))

// ---- particles: tears, puddles, dust, steam, onion fumes
const NT = 1100
const tears = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), M.water, NT); tears.frustumCulled = false; scene.add(tears)
const puddles = [0, 1, 2].map(() => add(scene, (() => { const g = new THREE.CircleGeometry(1, 96), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 11); p.setXY(i, p.getX(i) * k, p.getY(i) * k) } return g })(), P({ color: 0x2f7fb0, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false }), [0, 0, 0], [-Math.PI / 2, 0, 0], null, false))
const spr = (map, color, op, addv) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, blending: addv ? THREE.AdditiveBlending : THREE.NormalBlending })); scene.add(s); return s }
const dust = Array.from({ length: 80 }, () => spr(softTex, 0xffd9a0, 0.5, true))
const steam = Array.from({ length: 30 }, () => spr(steamTex, 0xf4e8da, 0.1))
const fumes = Array.from({ length: 18 }, () => spr(steamTex, 0xd6f06a, 0.1))
let emitters = [], nPud = 0
const eyeEmit = (e, side, str = 1) => emitters.push({ e, side, str })
function drawTears(t) {
  let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0)
  for (const [j, { e, side, str }] of emitters.entries()) {
    const p0 = e.g.localToWorld(V(side * e.r * 0.8, -e.r * 0.25, e.r * 0.9))
    const right = V(1, 0, 0).applyQuaternion(camera.quaternion), toCam = camera.position.clone().sub(p0).normalize()
    const N = Math.round(75 * Math.min(1, str + 0.3))
    for (let i = 0; i < N && n < NT; i++) {
      const ph = (t * 1.5 + i / N + hash(j * 9.1)) % 1, a = ph * 0.7, jit = hash(i * 3.7 + j)
      const vel = right.clone().multiplyScalar(side * (0.75 + 0.2 * jit) * str).addScaledVector(up, 1.15 * str + 0.15 * jit).addScaledVector(toCam, 0.35)
      const p = p0.clone().addScaledVector(vel, a); p.y -= 3.6 * a * a; if (p.y < 0.03) continue
      const v2 = vel.clone(); v2.y -= 7.2 * a; q.setFromUnitVectors(up, v2.normalize())
      const s = e.r * (0.17 + 0.07 * jit) * (1 - 0.25 * ph)
      tears.setMatrixAt(n++, m.compose(p, q, V(s, s * 2.1, s)))
    }
  }
  tears.count = n; tears.instanceMatrix.needsUpdate = true
}
function puddle(C, since) { if (since <= 0) return; const d = puddles[nPud++]; d.visible = true; const s = 0.15 + Math.min(1, since * 0.7) * 0.8; d.position.set(C.root.position.x, 0.006 + nPud * 0.001, C.root.position.z + 0.15); d.scale.set(s * 1.15, s * 0.8, 1) }

// ---- lights
const EDGE = { uRimC: { value: new THREE.Color() }, uRimV: { value: V() }, uRimC2: { value: new THREE.Color() }, uRimV2: { value: V() } }
const heroMats = new Set()
for (const C of Object.values(CHARS)) C.root.traverse((m) => {
  const x = m.material; if (!x || !x.isMeshStandardMaterial || heroMats.has(x)) return
  heroMats.add(x); x.envMap = studioEnv; x.userData.env = x.clearcoat ? 0.4 + 0.45 * x.clearcoat : 0.45
  x.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, EDGE); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRimC, uRimV, uRimC2, uRimV2;').replace('#include <opaque_fragment>', `{ float e = 1. - saturate(dot(normal, normalize(vViewPosition)));
    outgoingLight += (uRimC * pow(e, 2.4) * smoothstep(-.15, .65, dot(normal, uRimV)) + uRimC2 * pow(e, 3.) * smoothstep(0., .8, dot(normal, uRimV2))) * (diffuseColor.rgb * .65 + .35); }
    #include <opaque_fragment>`) }
  x.customProgramCacheKey = () => 'heroRim'
})
{ const copy = new Map(); for (const o of [set, fg]) o.traverse((m) => { if (!heroMats.has(m.material)) return; if (!copy.has(m.material)) { const c = m.material.clone(); c.envMap = null; c.onBeforeCompile = () => {}; c.customProgramCacheKey = () => 'prop'; copy.set(m.material, c) } m.material = copy.get(m.material) }) }
const hemi = new THREE.HemisphereLight(0xffe0bd, 0x2a1e16, 0.3); scene.add(hemi)
const key = new THREE.DirectionalLight(0xffcf98, 3.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 40 }); scene.add(key, key.target)
const rim = new THREE.DirectionalLight(0x7fa6ff, 3); scene.add(rim, rim.target)
const fill = new THREE.DirectionalLight(0xffeedd, 0.3); scene.add(fill, fill.target)
const lamps = [[-4, 3.4, -3.2], [0, 3.6, -3.4], [4.5, 3.2, -3.2]].map((p) => { const l = new THREE.PointLight(0xffb066, 14, 12, 1.6); l.position.set(...p); scene.add(l); return l })
const spot = new THREE.SpotLight(0xffe2b8, 0, 20, 0.4, 0.8, 1.4); scene.add(spot, spot.target)
function rigLights(focus, side, mood) {
  const f = focus.clone().sub(camera.position), dist = f.length(); f.y = 0; f.normalize()
  const right = V().crossVectors(f, V(0, 1, 0)).normalize(), up = V(0, 1, 0), dark = mood === 'dark'
  key.position.copy(focus).addScaledVector(right, side * 9).addScaledVector(up, 8).addScaledVector(f, -4.5); key.target.position.copy(focus)
  rim.position.copy(focus).addScaledVector(f, 9).addScaledVector(right, -side * 7).addScaledVector(up, 5); rim.target.position.copy(focus)
  fill.position.copy(focus).addScaledVector(f, -8).addScaledVector(right, -side * 4); fill.target.position.copy(focus)
  key.intensity = dark ? 0.5 : 3.6; hemi.intensity = dark ? 0.12 : 0.32; scene.environmentIntensity = dark ? 0.08 : 0.27
  key.color.set(dark ? 0x9ab4ff : 0xffcf98); rim.intensity = dark ? 5 : 3.2; fill.intensity = dark ? 0.08 : 0.28
  lamps.forEach((l) => (l.intensity = dark ? 2 : 16))
  spot.intensity = dark ? 90 : 0; spot.position.copy(focus).addScaledVector(right, side * 2.2).add(V(0, 4.5, 0)).addScaledVector(f, -1.8); spot.target.position.copy(focus)
  const view = (v) => v.normalize().transformDirection(camera.matrixWorldInverse)
  EDGE.uRimV.value.copy(view(right.clone().multiplyScalar(-side).addScaledVector(up, 0.75).addScaledVector(f, 0.35)))
  EDGE.uRimV2.value.copy(view(right.clone().multiplyScalar(side).addScaledVector(up, 0.3).addScaledVector(f, 0.35)))
  EDGE.uRimC.value.set(dark ? 0x6f98ff : 0x9cc0ff).multiplyScalar(dark ? 3 : 4); EDGE.uRimC2.value.set(0xffb066).multiplyScalar(dark ? 0.5 : 1.3)
  heroMats.forEach((m) => (m.envMapIntensity = m.userData.env * (dark ? 0.4 : 1)))
  scene.fog.near = dist + 3; scene.fog.far = dist + (dark ? 11 : 19)
}

// ---- staging
const talk = (who, t) => { for (const l of TL.lines) if (l.who === who && t >= l.start && t < l.start + l.dur) { const f = (t - l.start) * 30, i = Math.floor(f); return clamp(lerp(l.env[i] || 0, l.env[i + 1] || 0, f - i) * 1.15) } return 0 }
const lineAt = (shot, k) => TL.lines.filter((l) => l.shot === shot)[k].start
const faceOf = (C) => C.eyes[0].g.getWorldPosition(V()).add(C.eyes[1].g.getWorldPosition(V())).multiplyScalar(0.5)
function cam(target, dist, az, el = 0.06, t = 0, shake = 0, drop = dist > 6 ? 0.008 : 0.028) {
  const L = target.clone(); L.y -= drop * dist
  camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(target)
  camera.position.x += Math.sin(t * 1.3) * 0.006 * dist + Math.sin(t * 61) * shake
  camera.position.y += Math.sin(t * 1.7) * 0.004 * dist + Math.sin(t * 53) * shake
  camera.lookAt(L); camera.updateMatrixWorld(true)
}
const SAD = { brow: [-0.38, 0.15], smile: -0.5, lidT: 0.8 }
const HAPPY = { brow: [-0.05, 0.3], smile: 0.75 }
const wail = (t, extra = {}) => ({ brow: [-0.5, 0.2], squeeze: true, mouth: 0.75 + 0.2 * Math.sin(t * 17), wide: 1.25, smile: -0.8, ...extra })
const OPEN = [[1.5, 0.5, 0.4, 0.3], [1.5, 0.5, 0.4, 0.3]]
const FLAIL = (t) => [[2.0 + Math.sin(t * 15) * 0.4, 0.4, 0.7, 0.3], [2.0 - Math.sin(t * 15) * 0.4, 0.4, 0.7, 0.3]]
const say = (who, t, p) => { const m = talk(who, t); return { ...p, mouth: m > 0.05 ? Math.max(m, p.mouth ?? 0) : p.mouth ?? 0 } }
const hop = (u, h = 0.22, d = 0.4) => (u > 0 && u < d ? Math.sin(u / d * Math.PI) * h : 0)
const land = (u) => (u > 0 && u < 0.5 ? 1 - 0.2 * Math.sin(u * 22) * Math.exp(-u * 7) : 1)
const pose = (name, t, p) => CHARS[name].pose(say(name, t, p), t)
const tearsFor = (C, str = 1) => C.eyes.forEach((e) => eyeEmit(e, e.s, str))

function stage(t) {
  const sh = TL.shots.find((s) => t >= s.start && t < s.end) || TL.shots.at(-1)
  const u = t - sh.start, d = sh.end - sh.start, k = ease(u / d), id = sh.id
  for (const C of Object.values(CHARS)) C.root.visible = false
  emitters = []; nPud = 0; puddles.forEach((p) => (p.visible = false))
  let focus, side = -1, mood = 'warm', ap = 1, fumeAt = null
  const two = (A, B) => faceOf(A).add(faceOf(B)).multiplyScalar(0.5)
  // a pair hugging: the other one on the left, ollie on the right, g = 0 (apart) .. 1 (squashed together)
  const pair = (other, x, g, pa, pb) => {
    const gap = lerp(0.8, 0.5, g)
    pose(other, t, { pos: [x - gap, 0, 0], rotY: 0.42, tiltZ: -0.1 * g, look: V(x + 0.6, 1, 1.5), ...pa, arms: pa.arms || [g > 0.5 ? [1.25, 1.15, -0.35, 0.25] : OPEN[0], OPEN[1]] })
    pose('ollie', t, { pos: [x + gap, 0, 0.06], rotY: -0.42, tiltZ: 0.12 * g, look: V(x - 0.6, 1, 1.5), ...pb, arms: pb.arms || [OPEN[0], g > 0.5 ? [1.25, 1.15, -0.35, 0.25] : OPEN[1]] })
  }
  if (id === 1) {
    pose('ollie', t, { pos: [0, 0, 0], rotY: 0.06, ...SAD, lidT: 0.82, tiltZ: Math.sin(t * 2) * 0.05, arms: [[0.7, 0.9, -0.9, 0.7], [0.7, 0.9, -0.9, 0.7]] })
    tearsFor(ollie, 0.25); focus = faceOf(ollie); fumeAt = ollie
    cam(focus, lerp(4.5, 3.5, k), lerp(-0.2, 0.05, k), 0.08, t)
  } else if (id === 2) {
    pose('ollie', t, { pos: [0.1, 0, 1.1], rotY: -0.05, ...SAD, look: u < d * 0.55 ? V(-4, 1, -2) : undefined, squash: land(u) })
    pose('tina', t, { pos: [-1.35, 0, -1.9], rotY: 0.7, ...HAPPY, look: V(0, 1, -2), lift: hop((u * 1.3) % 1, 0.1) })
    pose('carl', t, { pos: [-0.35, 0, -2.3], rotY: -0.5, ...HAPPY, look: V(-2, 1, -2), arms: [[2.2, 0.3, 0.9, 0], [0.5, 0.1, 0.3, 0.2]] })
    pose('pete', t, { pos: [1.55, 0, -2.0], rotY: -0.45, ...HAPPY, look: V(0, 1, -2) })
    focus = faceOf(ollie); fumeAt = ollie; side = 1; ap = 1.1
    cam(focus.clone().add(V(0, 0.05, -0.5)), lerp(7.6, 6.2, k), 0.03, lerp(0.22, 0.1, k), t)
  } else if (id === 3 || id === 5) {
    const other = id === 3 ? 'tina' : 'carl', O = CHARS[other], x = id === 3 ? -2.2 : 2.2
    const reply = lineAt(id, 1) - sh.start, g = ss(d - 0.4, d - 0.05, u)
    pair(other, x, g, id === 3 ? { ...HAPPY, squash: land(u - reply), lift: hop(u - reply, 0.18) }
      : { brow: [0.3, 0], smile: 0.5, lidT: 0.6, arms: u > reply && g < 0.5 ? [[1.7, 0.3, 1.5, 0.2], [1.7, 0.3, 1.5, 0.2]] : undefined, squash: land(u - reply) }, { ...HAPPY, lift: hop(u - 0.05, 0.25), squash: land(u - 0.45) })
    focus = two(O, ollie); fumeAt = ollie; side = id === 3 ? -1 : 1
    if (id === 5 && u > reply - 0.1) { focus = faceOf(O); cam(focus, lerp(5.0, 4.4, ss(reply, d - 0.4, u)), 0.2, -0.01, t) }
    else cam(focus.clone().add(V(id === 3 ? -0.05 : 0.18, 0, 0)), id === 3 ? lerp(8.5, 7.8, k) : lerp(8.7, 8.1, k), id === 3 ? -0.08 : 0.1, id === 3 ? 0.08 : 0.04, t)
  } else if (id === 4 || id === 6) {
    const other = id === 4 ? 'tina' : 'carl', O = CHARS[other], x = id === 4 ? -2.2 : 2.2
    pair(other, x - 0.0, 1 - ss(0, 0.3, u) * 0.7, wail(t, { arms: FLAIL(t), squash: 1 + 0.09 * Math.sin(u * 24) * Math.exp(-u * 2), tiltX: -0.1 }), { brow: [-0.4, 0.5], smile: -0.3, mouth: 0.25, wide: 0.6 })
    tearsFor(O, 1); puddle(O, u); focus = faceOf(O); side = id === 4 ? -1 : 1; fumeAt = ollie
    cam(focus, lerp(5.0, 4.4, k), id === 4 ? 0.3 : 0.05, 0.05, t, 0.012 * Math.exp(-u * 2))
  } else if (id === 7) {
    const at = lineAt(7, 1) - sh.start + 0.25
    pose('pete', t, { pos: [0, 0, 0], rotY: 0.04, ...(u < at ? { ...HAPPY, brow: [0, 0.3] } : { brow: [-0.2, 0.6], smile: -0.4, lidT: 0.95 }), xo: (i) => clamp((u - at - i * 0.11) / 0.14), squash: land(u - at), arms: u < at ? [[1.0, 1.2, -1.2, 0.3], [1.0, 1.2, -1.2, 0.3]] : [[1.3, 0.4, 0.8, 0.2], [1.3, 0.4, 0.8, 0.2]] })
    pose('ollie', t, { pos: [1.28, 0, -0.25], rotY: -0.55, ...HAPPY, look: faceOf(pete) })
    focus = faceOf(pete); side = 1
    cam(focus.clone().add(V(0, -0.03, 0)), lerp(5.0, 4.0, k), lerp(-0.18, -0.05, k), 0.05, t)
  } else if (id === 8) {
    pose('pete', t, { pos: [0, 0, 0], rotY: 0.04, ...wail(t, { arms: FLAIL(t), squash: 1 + 0.1 * Math.sin(u * 26) * Math.exp(-u * 2) }), xo: () => 1 })
    pose('ollie', t, { pos: [1.45, 0, -0.3], rotY: -0.55, brow: [-0.4, 0.5], smile: -0.4, mouth: 0.3, wide: 0.6, look: faceOf(pete) })
    tearsFor(pete, 0.95); pete.extra.forEach((e) => eyeEmit(e, e.g.position.x < 0 ? -1 : 1, 0.7)); puddle(pete, u + 0.2)
    focus = faceOf(pete); side = 1
    cam(focus.clone().add(V(0, -0.05, 0)), lerp(4.3, 5.6, backOut(u / 0.5)), -0.05, 0.08, t, 0.015 * Math.exp(-u * 2.5))
  } else if (id === 9) {
    pose('ollie', t, { pos: [0, 0, 0.2], rotY: -0.3, sit: 1, ...SAD, lidT: 0.76, tiltX: 0.14, tiltZ: 0.08, look: V(-1, -0.5, 3), arms: [[0.55, 0.5, -0.2, 0.4], [0.55, 0.5, -0.2, 0.4]] })
    tearsFor(ollie, 0.2); focus = faceOf(ollie); mood = 'dark'; side = 1; fumeAt = ollie
    cam(focus, lerp(4.4, 5.3, k), 0.15, lerp(0.22, 0.34, k), t)
  } else if (id === 10) {
    const say2 = lineAt(10, 1) - sh.start, walk = ss(0, say2 - 0.05, u)
    pose('ruby', t, { pos: [-0.2, 0, lerp(-1.6, 0.4, walk)], rotY: lerp(0.5, 0.12, walk), lift: Math.abs(Math.sin(walk * Math.PI * 4)) * 0.09, brow: [0.05, 0.2], smile: 0.65, lidT: 0.75, squash: land(u - say2), arms: u > say2 ? OPEN : [[0.7, 0.2, -0.5, 0.4], [0.7, 0.2, -0.5, 0.4]] })
    focus = faceOf(ruby); side = u < say2 - 0.3 ? 1 : -1; mood = u < say2 - 0.35 ? 'dark' : 'warm'
    cam(focus, lerp(5.0, 4.0, k), -0.12, -0.02, t)
  } else if (id === 11) {
    const nope = lineAt(11, 1) - sh.start
    pair('ruby', 0, ss(0, 0.25, u), { ...HAPPY, lidT: 0.75, squash: land(u - nope), ...(u > nope ? { look: camera.position.clone(), brow: [0.1, 0.4] } : {}) }, { brow: [-0.2, 0.6], lidT: 1, smile: -0.2, mouth: 0.05, look: faceOf(ruby) })
    focus = two(ruby, ollie); side = -1
    cam(focus, lerp(7.6, 6.7, k), 0.06, 0.07, t)
  } else if (id === 12) {
    pose('ruby', t, { pos: [-1.25, 0, -0.15], rotY: 0.6, brow: [0, 0.5], smile: 0.3, lidT: 1, look: V(0.4, 1, 0.5) })
    pose('ollie', t, { pos: [0.1, 0, 0.25], rotY: -0.06, ...wail(t, { arms: FLAIL(t), squash: 1 + 0.14 * Math.sin(u * 25) * Math.exp(-u * 2), lift: hop(u, 0.3, 0.45) }) })
    tearsFor(ollie, 1.1); puddle(ollie, u); focus = faceOf(ollie); side = 1
    cam(focus, lerp(5.2, 4.3, backOut(u / 0.45)), 0.03, 0.06, t, 0.022 * Math.exp(-u * 1.6))
  } else if (id === 13) {
    const sob = { brow: [-0.45, 0.3], squeeze: true, smile: 0.9, mouth: 0.4 + 0.15 * Math.sin(t * 11), wide: 1.2 }
    pair('ruby', 0, 1, { ...HAPPY, lidT: 0.62, squash: 1 + 0.04 * Math.sin(t * 9) }, { ...sob, squash: 1 - 0.04 * Math.sin(t * 9) })
    tearsFor(ollie, 0.7); puddle(ollie, u + 1); focus = two(ruby, ollie); side = -1
    cam(focus, lerp(6.8, 8.0, k), -0.18, lerp(0.1, 0.2, k), t)
  } else {
    const and = lineAt(14, 1) - sh.start
    const after = u > and - 0.05
    pose('ollie', t, after ? { pos: [0, 0, 0], rotY: 0.06, ...SAD, lidT: 0.82, arms: [[0.7, 0.9, -0.9, 0.7], [0.7, 0.9, -0.9, 0.7]] } : { pos: [0, 0, 0], rotY: 0.06, brow: [-0.3, 0.35], lidT: 0.8, smile: 0.9, mouth: 0.25, wide: 1.2, lift: hop(u, 0.2), squash: land(u - 0.4), arms: [[2.3, 0.3, 0.5, 0], [2.3, 0.3, 0.5, 0]] })
    pose('ruby', t, { pos: [-1.5, 0, -1.4], rotY: 0.6, ...HAPPY, look: V(0, 1, 0) })
    tearsFor(ollie, after ? 0.25 : 0.6); focus = faceOf(ollie); fumeAt = ollie
    cam(focus, after ? lerp(3.9, 4.5, ss(and, d, u)) : lerp(4.6, 3.9, ss(0, and, u)), after ? -0.2 : 0.05, 0.08, t)
  }
  camera.fov = [1, 4, 6, 9, 12, 14].includes(id) ? 32 : 35; camera.updateProjectionMatrix()
  return { id, focus, side, mood, ap, fumeAt, u }
}

function ambience(t, st) {
  dust.forEach((s, i) => { s.position.set((hash(i) - 0.5) * 9 + Math.sin(t * 0.3 + i) * 0.3, ((hash(i + 3) * 4 + t * (0.04 + hash(i + 5) * 0.06)) % 4) + 0.1, -3.5 + hash(i + 9) * 4.5); s.scale.setScalar(0.015 + hash(i + 2) * 0.025); s.material.opacity = st.mood === 'dark' ? 0.25 : 0.55 })
  steam.forEach((s, i) => { const ph = (t * 0.22 + hash(i)) % 1; s.position.set(-4.4 + (hash(i + 1) - 0.5) * 0.9 + Math.sin(ph * 6 + i) * 0.2, 1.2 + ph * 2.4, -3); s.scale.setScalar(0.4 + ph * 0.9); s.material.opacity = 0.17 * Math.sin(ph * Math.PI) })
  fumes.forEach((s, i) => {
    s.visible = !!st.fumeAt; if (!s.visible) return
    const c = st.fumeAt.root.position, ph = (t * 0.55 + hash(i + 40)) % 1, a = i * 2.4
    s.position.set(c.x + Math.cos(a) * (0.55 + ph * 0.3) + Math.sin(ph * 9 + i) * 0.08, 0.55 + ph * 1.4, c.z + Math.sin(a) * 0.4 - 0.25); s.scale.setScalar(0.22 + ph * 0.35); s.material.opacity = 0.22 * Math.sin(ph * Math.PI)
  })
  fgLeaves.forEach((m, i) => { const s = i < 3 ? -1 : 1, j = i % 3; m.visible = j < 2; m.position.set(s * (0.33 + j * 0.03), -0.6 + j * 0.06 + (s > 0 ? 0.04 : 0), -1.5 - j * 0.05); m.rotation.set(-0.2, 0, -s * (0.1 + j * 0.45) + Math.sin(t * 1.5 + i) * 0.04) })
}

const capEl = document.getElementById('cap')
function captions(t) {
  const c = TL.captions.find((c) => t >= c.start && t < c.end)
  if (!c) { capEl.innerHTML = ''; return }
  capEl.innerHTML = c.words.map((w) => (w.key ? `<span class="k">${w.w}</span>` : w.w)).join(' ')
  const a = t - c.start, s = a < 0.08 ? lerp(0.8, 1.08, a / 0.08) : a < 0.16 ? lerp(1.08, 1, (a - 0.08) / 0.08) : 1
  capEl.style.transform = `scale(${s.toFixed(3)})`
}

const fx = cinematic(renderer, scene, camera, { width: W, height: H })
const gtao = fx.composer.passes.find((p) => p.constructor.name === 'GTAOPass')
for (const pass of [gtao, fx.bokeh]) { const orig = pass.render.bind(pass), sprites = [...dust, ...steam, ...fumes]; pass.render = (...a) => { const vis = sprites.map((s) => s.visible); sprites.forEach((s) => (s.visible = false)); orig(...a); sprites.forEach((s, i) => (s.visible = vis[i])) } }
window.render = (t) => {
  const st = stage(t)
  ambience(t, st); drawTears(t); rigLights(st.focus, st.side, st.mood)
  fx.setAperture(0.095 * st.ap)
  scene.updateMatrixWorld(true); captions(t); fx.render(t, st.focus)
  return st.id
}
