// toolkit: seeded maths, textures, skins, shapes, face parts (technique from the skill's example-scene.js)
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
const W = 1080, H = 1920
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, k) => a + (b - a) * k
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2 }
const backOut = (k) => { k = clamp(k); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2) }
const lerpV = (a, b, k) => a.clone().lerp(b, k)
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const h3 = (i, j, k) => hash(i * 157.31 + j * 113.97 + k * 271.11)
function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const fx = x - i, fy = y - j, fz = z - k
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz)
  const L = (a, b, t) => a + (b - a) * t
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v),
    L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w)
}
const fbm = (x, y, z, o = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2 } return s / n }

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1); renderer.setSize(W, H)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = THREE.SRGBColorSpace
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene()
const BG = new THREE.Color(0x10181c)
scene.background = BG
scene.fog = new THREE.Fog(BG, 26, 62)
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 200)
scene.add(camera)
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.4
// what the actors reflect: a dark studio with a few bright softboxes. Crisp highlights, and no flat fill that kills the key.
const makeStudio = (strips) => {
  const s = new THREE.Scene(), box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.background = new THREE.Color(0x2a2119).multiplyScalar(0.9)
  box(-5, 5, 5, 3.4, 3.4, 0xffe2bd, 13); box(5.5, 4, 4.5, 1.6, 3.6, 0xffe9d0, 9); box(0, 8, -1, 5, 1.6, 0xfff0dd, 8); if (strips) { box(7, 2, -4, 1.4, 6, 0x9cc0ff, 9); box(-7, 2, -4, 1.4, 6, 0x9cc0ff, 7) }
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.01).texture
}
const studioEnv = makeStudio(true), soupEnv = makeStudio(false)   // the cool strips would show up as white boxes on the flat soup

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c }
function tex(c, { srgb = true, rep = null } = {}) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep[0], rep[1]); return t
}
// one drawing function, three passes (colour, bump, roughness) from the same seed
function skin(w, h, seed, draw, opt) {
  const maps = {}
  const fine = opt?.fine, q = fine ? 2 : 1
  for (const mode of ['color', 'bump', 'rough']) maps[mode] = tex(canvas(w * q, h * q, (g) => {
    g.scale(q, q); draw(g, w, h, mode, rng(seed)); g.setTransform(1, 0, 0, 1, 0, 0)
    if (fine && mode === 'bump') {   // skin pores: thousands of tiny pits and pimples, only seen in the highlights
      const R = rng(seed + 900)
      for (let i = 0; i < fine * 1000; i++) { const x = R() * w * 2, y = R() * h * 2, r = 0.8 + R() * 1.8; g.fillStyle = R() < 0.6 ? 'rgba(20,20,20,0.4)' : 'rgba(240,240,240,0.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    }
  }), { srgb: mode === 'color', rep: opt?.rep })
  return maps
}
const blob = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }

const potatoSkin = skin(1024, 512, 11, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#c39260' : m === 'bump' ? '#808080' : '#d0d0d0'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 500; i++) {
    const x = R() * w, y = R() * h, r = 12 + R() * 60, k = R()
    if (m === 'color') blob(g, x, y, r, k < 0.5 ? 'rgba(150,104,60,A)' : 'rgba(214,170,112,A)', 0.35)
    else if (m === 'bump') blob(g, x, y, r, k < 0.5 ? 'rgba(40,40,40,A)' : 'rgba(220,220,220,A)', 0.35)
  }
  for (let i = 0; i < 9000; i++) {
    const x = R() * w, y = R() * h, r = 0.5 + R() * 1.8
    g.fillStyle = m === 'color' ? `rgba(${70 + R() * 40},${45 + R() * 20},${20},0.55)` : m === 'bump' ? 'rgba(30,30,30,0.6)' : 'rgba(255,255,255,0.5)'
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  }
  // potato "eyes": dimples, kept off the face (front is u = 0.5)
  for (let i = 0; i < 14; i++) {
    let u = R(), v = 0.15 + R() * 0.7
    if (Math.abs(u - 0.5) < 0.14 && v > 0.3 && v < 0.75) u = (u + 0.3) % 1
    const x = u * w, y = v * h, r = 5 + R() * 6
    if (m === 'color') { blob(g, x, y, r * 2.4, 'rgba(120,80,40,A)', 0.6); g.fillStyle = '#4d2f15'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, R() * 3, 0, 7); g.fill() }
    else if (m === 'bump') { blob(g, x, y, r * 2.6, 'rgba(255,255,255,A)', 0.5); blob(g, x, y, r * 1.2, 'rgba(0,0,0,A)', 1) }
  }
  // soil smudges, lower half
  for (let i = 0; i < 40; i++) {
    const x = R() * w, y = h * (0.55 + R() * 0.45), r = 15 + R() * 50
    if (m === 'color') blob(g, x, y, r, 'rgba(70,50,32,A)', 0.4)
    else if (m === 'rough') blob(g, x, y, r, 'rgba(255,255,255,A)', 0.6)
  }
  // fine scratches
  g.lineWidth = 1
  for (let i = 0; i < 160; i++) {
    const x = R() * w, y = R() * h, l = 5 + R() * 25, a = R() * 6.28
    g.strokeStyle = m === 'color' ? 'rgba(110,75,40,0.35)' : m === 'bump' ? 'rgba(20,20,20,0.5)' : 'rgba(255,255,255,0.3)'
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
}, { fine: 26 })

const radishSkin = skin(512, 1024, 23, (g, w, h, m, R) => {
  if (m === 'color') {
    const gr = g.createLinearGradient(0, 0, 0, h)   // canvas top = v 1 = top of the radish
    gr.addColorStop(0, '#9c1446'); gr.addColorStop(0.3, '#d42a66'); gr.addColorStop(0.52, '#e85a8c')
    gr.addColorStop(0.62, '#f6d9e2'); gr.addColorStop(0.7, '#fbf6f2'); gr.addColorStop(1, '#efe6dc')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 300; i++) blob(g, R() * w, R() * h * 0.6, 10 + R() * 30, R() < 0.5 ? 'rgba(170,20,70,A)' : 'rgba(255,120,160,A)', 0.25)
  } else { g.fillStyle = m === 'bump' ? '#808080' : '#5a5a5a'; g.fillRect(0, 0, w, h) }
  // fine root hairs and lenticels
  for (let i = 0; i < 260; i++) {
    const x = R() * w, y = h * (0.35 + R() * 0.65), l = 6 + R() * 18
    g.strokeStyle = m === 'color' ? 'rgba(255,255,255,0.7)' : m === 'bump' ? 'rgba(255,255,255,0.8)' : 'rgba(200,200,200,0.6)'
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y + l); g.stroke()
  }
  for (let i = 0; i < 400; i++) {
    const x = R() * w, y = R() * h * 0.62
    g.fillStyle = m === 'color' ? 'rgba(110,10,45,0.5)' : m === 'bump' ? 'rgba(40,40,40,0.6)' : 'rgba(120,120,120,0.5)'
    g.fillRect(x, y, 4 + R() * 6, 1.2)
  }
}, { fine: 12 })

const carrotSkin = skin(512, 1024, 37, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#ef7b1c' : m === 'bump' ? '#808080' : '#909090'; g.fillRect(0, 0, w, h)
  if (m === 'color') for (let i = 0; i < 200; i++) blob(g, R() * w, R() * h, 10 + R() * 40, R() < 0.5 ? 'rgba(220,90,10,A)' : 'rgba(255,160,60,A)', 0.3)
  for (let i = 0; i < 90; i++) {   // rings
    const y = R() * h, l = 40 + R() * 200, x = R() * w
    g.strokeStyle = m === 'color' ? 'rgba(160,70,10,0.55)' : m === 'bump' ? 'rgba(10,10,10,0.7)' : 'rgba(255,255,255,0.5)'
    g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (R() - 0.5) * 6, x + l, y); g.stroke()
  }
  for (let i = 0; i < 120; i++) {
    const x = R() * w, y = R() * h
    g.strokeStyle = m === 'color' ? 'rgba(255,210,150,0.6)' : 'rgba(220,220,220,0.6)'; g.lineWidth = 1
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + 8 + R() * 10); g.stroke()
  }
}, { fine: 16 })

const tomatoSkin = skin(1024, 512, 41, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? '#d8261a' : m === 'bump' ? '#808080' : '#303030'; g.fillRect(0, 0, w, h)
  if (m === 'color') {
    for (let i = 0; i < 300; i++) blob(g, R() * w, R() * h, 20 + R() * 60, R() < 0.5 ? 'rgba(180,20,10,A)' : 'rgba(250,70,40,A)', 0.3)
    const gr = g.createLinearGradient(0, 0, 0, h * 0.2); gr.addColorStop(0, 'rgba(230,120,30,0.7)'); gr.addColorStop(1, 'rgba(230,120,30,0)')
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.2)
  }
  for (let i = 0; i < 2000; i++) { g.fillStyle = m === 'bump' ? 'rgba(200,200,200,0.4)' : m === 'color' ? 'rgba(255,200,170,0.25)' : 'rgba(80,80,80,0.3)'; g.fillRect(R() * w, R() * h, 1.5, 1.5) }
}, { fine: 12 })

const woodSkin = (seed, base, dark) => skin(1024, 512, seed, (g, w, h, m, R) => {
  g.fillStyle = m === 'color' ? base : m === 'bump' ? '#808080' : '#b0b0b0'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 260; i++) {
    const y0 = R() * h, amp = 3 + R() * 10, f = 0.004 + R() * 0.01, ph = R() * 6
    g.strokeStyle = m === 'color' ? dark.replace('A', 0.12 + R() * 0.3) : m === 'bump' ? 'rgba(20,20,20,0.35)' : 'rgba(255,255,255,0.25)'
    g.lineWidth = 0.6 + R() * 2.2; g.beginPath()
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * 0.3)
    g.stroke()
  }
  for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h; for (let k = 6; k > 0; k--) { g.strokeStyle = m === 'color' ? dark.replace('A', 0.25) : 'rgba(20,20,20,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, k * 7, k * 3, 0, 0, 7); g.stroke() } }
  for (let i = 0; i < 70; i++) { // knife marks
    const x = R() * w, y = R() * h, l = 20 + R() * 80, a = (R() - 0.5) * 0.8
    g.strokeStyle = m === 'color' ? 'rgba(90,60,35,0.25)' : m === 'bump' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.4)'
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
  }
})
const boardWood = woodSkin(51, '#c99b66', 'rgba(110,70,35,A)')
const counterWood = woodSkin(52, '#7a4d2b', 'rgba(40,22,10,A)')
const leafTex = tex(canvas(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2f6a1f'); gr.addColorStop(0.5, '#5e9c35'); gr.addColorStop(1, '#2f6a1f')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  const R = rng(71); for (let i = 0; i < 200; i++) blob(g, R() * w, R() * h, 8 + R() * 25, R() < 0.5 ? 'rgba(30,80,20,A)' : 'rgba(140,190,80,A)', 0.3)
  g.strokeStyle = '#b9d98a'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke()
  g.lineWidth = 2.5; for (let y = 40; y < h; y += 45) { g.beginPath(); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * 0.3, y + 10, 0, y - 15); g.moveTo(w / 2, y + 30); g.quadraticCurveTo(w * 0.7, y + 10, w, y - 15); g.stroke() }
}))
const fernTex = tex(canvas(256, 512, (g, w, h) => {   // feathery carrot top, with alpha
  g.clearRect(0, 0, w, h); g.strokeStyle = '#3d7a24'; g.lineCap = 'round'
  g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke()
  for (let y = 30; y < h - 30; y += 22) {
    const s = (1 - y / h) * 0.3 + 0.7, len = (w / 2 - 10) * Math.sin((y / h) * Math.PI) * s
    for (const d of [-1, 1]) {
      g.strokeStyle = y % 44 ? '#4f9a2c' : '#6db83e'; g.lineWidth = 4
      g.beginPath(); g.moveTo(w / 2, y + 12); g.lineTo(w / 2 + d * len, y - 8); g.stroke()
      for (let k = 0.3; k < 1; k += 0.22) { g.lineWidth = 2.5; g.beginPath(); const px = w / 2 + d * len * k, py = y + 12 - 20 * k; g.moveTo(px, py); g.lineTo(px + d * 10, py - 12); g.stroke() }
    }
  }
}))
const softTex = tex(canvas(128, 128, (g) => { blob(g, 64, 64, 64, 'rgba(255,255,255,A)', 1) }))
const poreNormal = (() => {
  const n = 256, H0 = new Float32Array(n * n), R = rng(77)
  for (let i = 0; i < 1500; i++) {
    const cx = R() * n, cy = R() * n, r = 2 + R() * 5, a = R() < 0.6 ? -1 : 0.8
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const k = 1 - (x * x + y * y) / (r * r); if (k > 0) H0[((Math.floor(cy) + y + n) % n) * n + ((Math.floor(cx) + x + n) % n)] += a * k * k }
  }
  const c = canvas(n, n, (g) => {
    const im = g.createImageData(n, n), at = (x, y) => H0[((y + n) % n) * n + ((x + n) % n)]
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = V((at(x - 1, y) - at(x + 1, y)), (at(x, y + 1) - at(x, y - 1)), 1.6).normalize(), o = (y * n + x) * 4; im.data[o] = v.x * 127 + 128; im.data[o + 1] = v.y * 127 + 128; im.data[o + 2] = v.z * 127 + 128; im.data[o + 3] = 255 }
    g.putImageData(im, 0, 0)
  })
  return tex(c, { srgb: false, rep: [7, 4] })
})()
// Edge light that never fails: added in the shader of everything that must stand out (vegetables, the hand).
// A cool edge on the side of the rim lamp, a thin warm one on the key side. The directions are set per shot in rigLights().
const EDGE = { uRimC: { value: new THREE.Color() }, uRimV: { value: V() }, uRimC2: { value: new THREE.Color() }, uRimV2: { value: V() } }
const heroMats = new Set()
function heroLook(obj, k = 1, edge = true) {
  obj.traverse((m) => {
    const x = m.material; if (!x || !x.isMeshStandardMaterial || heroMats.has(x)) return
    heroMats.add(x); x.envMap = studioEnv; x.userData.env = (x.clearcoat ? 0.4 + 0.45 * x.clearcoat : 0.45) * k
    if (edge) x.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, EDGE)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRimC, uRimV, uRimC2, uRimV2;')
        .replace('#include <opaque_fragment>', `{ float e = 1. - saturate(dot(normal, normalize(vViewPosition)));
          outgoingLight += (uRimC * pow(e, 2.4) * smoothstep(-.15, .65, dot(normal, uRimV)) + uRimC2 * pow(e, 3.) * smoothstep(0., .8, dot(normal, uRimV2))) * (diffuseColor.rgb * .65 + .35); }
          #include <opaque_fragment>`)
    }
    if (edge) x.customProgramCacheKey = () => 'heroRim'; x.needsUpdate = true
  })
}
const phys = (c, r = 0.6, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o })
const pore = (k) => ({ clearcoatNormalMap: poreNormal, clearcoatNormalScale: new THREE.Vector2(k, k) })
const M = {
  potato: new THREE.MeshPhysicalMaterial({ map: potatoSkin.color, bumpMap: potatoSkin.bump, bumpScale: 5, roughnessMap: potatoSkin.rough, roughness: 0.7, clearcoat: 0.45, clearcoatRoughness: 0.38, ...pore(0.5) }),
  carrot: new THREE.MeshPhysicalMaterial({ map: carrotSkin.color, bumpMap: carrotSkin.bump, bumpScale: 4.5, roughnessMap: carrotSkin.rough, roughness: 0.6, clearcoat: 0.7, clearcoatRoughness: 0.22, ...pore(0.3) }),
  tomato: new THREE.MeshPhysicalMaterial({ map: tomatoSkin.color, bumpMap: tomatoSkin.bump, bumpScale: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, ...pore(0.09) }),
  stem: phys(0x4f8a2e, 0.6), leaf: new THREE.MeshStandardMaterial({ map: leafTex, side: THREE.DoubleSide, roughness: 0.55 }),
  fern: new THREE.MeshStandardMaterial({ map: fernTex, side: THREE.DoubleSide, alphaTest: 0.4, roughness: 0.6 }),
  eyeW: phys(0xfbfaf3, 0.2, { clearcoat: 1 }), pupil: phys(0x050505, 0.1), hl: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  brow: phys(0x3a2412, 0.8), mouth: phys(0x3b0b0e, 0.6), tongue: phys(0xe0606a, 0.4), teeth: phys(0xfffdf5, 0.3),
  line: new THREE.MeshStandardMaterial({ color: 0x3a160b, roughness: 0.7, side: THREE.DoubleSide }),
}
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m }
function add(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = null, cast = true) {
  const m = mesh(geo, mat, cast); m.position.set(...p); m.rotation.set(...r); if (s) m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); parent.add(m); return m
}
const capY = (r, L) => { const g = new THREE.CapsuleGeometry(r, L, 6, 14); g.translate(0, -L / 2, 0); return g }     // hangs down from 0
const capX = (r, L) => { const g = new THREE.CapsuleGeometry(r, L, 6, 14); g.rotateZ(-Math.PI / 2); g.translate(L / 2, 0, 0); return g } // 0 -> +x
function lumpy(geo, amp, freq, seed) {
  if (!geo.index) { geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo) }
  const p = geo.attributes.position, v = V()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * freq + seed, v.y * freq, v.z * freq, 3); v.multiplyScalar(1 + (n - 0.5) * amp); p.setXYZ(i, v.x, v.y, v.z) }
  geo.computeVertexNormals(); return geo
}
function leafGeo(len, wid, curl, cup = 0.25) {
  const g = new THREE.PlaneGeometry(wid, len, 6, 16); g.translate(0, len / 2, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i); const v = y / len
    x *= Math.pow(Math.sin(Math.PI * clamp(v * 0.95 + 0.03)), 0.8) * (1 - 0.25 * v)
    const z = curl * v * v * len + cup * Math.abs(x) * -1 + Math.sin(v * 9) * 0.01
    p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals(); return g
}

// ---------------------------------------------------------------- vegetable bodies
function potatoGeo() {
  const g = new THREE.SphereGeometry(1, 128, 96); g.rotateY(-Math.PI / 2)
  const p = g.attributes.position, v = V()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = fbm(v.x * 1.4 + 3.1, v.y * 1.4 + 0.7, v.z * 1.4, 4)
    const k = 1 + (n - 0.5) * 0.3 + 0.03 * Math.sin(v.x * 4.0 + v.y * 2)
    p.setXYZ(i, v.x * k * 0.64, v.y * k * 0.52, v.z * k * 0.5)
  }
  g.computeVertexNormals(); return g
}
function carrotGeo() {
  const pts = []
  for (let i = 0; i <= 60; i++) {
    const v = i / 60, y = -0.85 + v * 1.55
    let r = 0.33 * Math.pow(v, 0.75)
    if (v > 0.9) r *= Math.sqrt(1 - Math.pow((v - 0.9) / 0.1, 2) * 0.9)
    r *= 1 + 0.035 * Math.sin(v * 70)
    pts.push(new THREE.Vector2(Math.max(0.003, r), y))
  }
  pts.push(new THREE.Vector2(0, 0.7))
  const g = new THREE.LatheGeometry(pts, 80); g.rotateY(Math.PI); return lumpy(g, 0.03, 4, 9)
}
function tomatoGeo() {
  const g = new THREE.SphereGeometry(0.56, 96, 64); g.rotateY(-Math.PI / 2)
  const p = g.attributes.position, v = V()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const r = Math.hypot(v.x, v.z), ph = Math.atan2(v.z, v.x)
    const k = 1 + 0.05 * Math.cos(5 * ph) * (r / 0.56)
    let y = v.y * 0.8; if (v.y > 0.4) y -= (v.y - 0.4) * 0.55
    p.setXYZ(i, v.x * k, y, v.z * k)
  }
  g.computeVertexNormals(); return g
}
function makeEye(r, iris, lidMat) {
  const g = new THREE.Group()
  add(g, new THREE.SphereGeometry(r, 32, 24), M.eyeW, [0, 0, 0], [0, 0, 0], null, false)
  const look = new THREE.Group(); g.add(look)
  const onS = (x, y, k) => V(x, y, 1).normalize().multiplyScalar(r * k)
  add(look, new THREE.SphereGeometry(r * 0.55, 24, 16), new THREE.MeshPhysicalMaterial({ color: iris, roughness: 0.25, clearcoat: 1 }), [0, 0, r * 0.84], [0, 0, 0], [1, 1, 0.3], false)
  add(look, new THREE.SphereGeometry(r * 0.33, 20, 12), M.pupil, [0, 0, r * 0.965], [0, 0, 0], [1, 1, 0.25], false)
  add(look, new THREE.SphereGeometry(r * 0.12, 12, 8), M.hl, onS(0.22, 0.26, 0.97).toArray(), [0, 0, 0], [1, 1, 0.4], false)
  add(look, new THREE.SphereGeometry(r * 0.055, 8, 6), M.hl, onS(-0.17, -0.19, 0.99).toArray(), [0, 0, 0], [1, 1, 0.4], false)
  const lidT = add(g, new THREE.SphereGeometry(r * 1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  const lidB = add(g, new THREE.SphereGeometry(r * 1.1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  // a thin dark lash line along the top lid edge
  const lash = add(lidT, new THREE.TorusGeometry(r * 1.12, r * 0.055, 8, 40, Math.PI), M.brow, [0, 0, 0], [0, 0, 0], null, false)
  lash.rotation.set(Math.PI / 2, 0, 0); g.scale.set(1, 1, 0.62)
  return { g, look, lidT, lidB, r }
}
function makeMouth(w, lipMat) {
  const g = new THREE.Group(), cav = new THREE.Group(); g.add(cav)
  add(cav, new THREE.SphereGeometry(1, 32, 16), M.mouth, [0, 0, -0.2], [0, 0, 0], [1, 1, 0.3], false)
  const lip = add(cav, new THREE.TorusGeometry(1, 0.1, 8, 40), lipMat, [0, 0, -0.02], [0, 0, 0], [1, 1, 1.4], false)
  const tongue = add(cav, new THREE.SphereGeometry(1, 20, 12), M.tongue, [0, -0.45, -0.1], [0, 0, 0], [0.55, 0.42, 0.2], false)
  const teeth = add(cav, new THREE.BoxGeometry(1.2, 0.22, 0.1), M.teeth, [0, 0.66, -0.06], [0, 0, 0], null, false)
  const arc = add(g, new THREE.TorusGeometry(0.85, 0.07, 8, 24, Math.PI), M.line, [0, 0.05, 0.0], [0, 0, Math.PI], null, false)
  const set = (open, smile = 0.45, wide = 1, skew = 0) => {
    const o = clamp(open)
    cav.visible = o > 0.05; arc.visible = !cav.visible
    const mw = w * wide * (1 - 0.18 * o), mh = w * (0.18 + 0.95 * o)
    cav.scale.set(mw, mh, w); cav.rotation.z = skew
    lip.scale.set(1, 1, 1.4); teeth.scale.set(1, 1 / Math.max(0.3, mh / w) * 0.6, 1)
    arc.scale.set(w * wide, w * 1.2 * (smile < 0 ? Math.min(smile, -0.04) : Math.max(smile, 0.04)), w); arc.rotation.z = Math.PI + skew
    arc.position.y = smile > 0 ? w * 0.08 : -w * 0.05
  }
  return { g, set }
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
function surfaceNet(f, lo, hi, h) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k)
  const v = new Float32Array(nx * ny * nz), vi = new Int32Array(nx * ny * nz).fill(-1), P = [], I = []
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h)
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b])
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let m = 0
    for (let q = 0; q < 8; q++) { c[q] = v[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q }
    if (m === 0 || m === 255) continue
    let x = 0, y = 0, z = 0, w = 0
    for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); x += lerp(a & 1, b & 1, t); y += lerp((a >> 1) & 1, (b >> 1) & 1, t); z += lerp(a >> 2, b >> 2, t); w++ }
    vi[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / w) * h, lo[1] + (j + y / w) * h, lo[2] + (k + z / w) * h)
  }
  const st = [1, nx, nx * ny]
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k)
    for (let a = 0; a < 3; a++) {
      const A = v[o] < 0, B = v[o + st[a]] < 0; if (A === B) continue
      const u = st[(a + 1) % 3], w = st[(a + 2) % 3], q = [vi[o], vi[o - u], vi[o - u - w], vi[o - w]]
      if (q.some((e) => e < 0)) continue
      if (A) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2])
    }
  }
  return { P, I }
}
export { THREE, W, H, V, clamp, lerp, ss, ease, backOut, lerpV, rng, hash, fbm, renderer, scene, camera, BG, studioEnv, canvas, tex, skin, blob, woodSkin, leafTex, softTex, EDGE, heroMats, heroLook, poreNormal, phys, pore, M, mesh, add, capY, capX, lumpy, leafGeo, potatoGeo, carrotGeo, tomatoGeo, makeEye, makeMouth, smin, surfaceNet }
