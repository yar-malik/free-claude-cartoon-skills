// Spud the Rock: every frame of the Short, drawn by window.render(t). Deterministic: no Math.random, no timers.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cinematic } from './cinematic.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const TL = window.TL
const W = 1080, H = 1920
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

// ---------------------------------------------------------------- math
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

// ---------------------------------------------------------------- textures (canvas, seeded)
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

const tileTex = (() => {
  const draw = (mode) => canvas(512, 512, (g, w, h) => {
    const R = rng(61)
    g.fillStyle = mode === 'color' ? '#172b2d' : '#202020'; g.fillRect(0, 0, w, h)
    const n = 4, s = w / n
    for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) {
      const x = i * s + ((j % 2) * s) / 2, y = (j * s) / 2
      for (const dx of [0, -w]) {
        if (mode === 'color') { const l = 28 + R() * 10; g.fillStyle = `hsl(${178 + R() * 8},${38 + R() * 10}%,${l}%)` } else g.fillStyle = '#c8c8c8'
        g.fillRect(x + dx + 5, y + 5, s - 10, s / 2 - 10)
        if (mode === 'color') { const gr = g.createLinearGradient(0, y, 0, y + s / 2); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = gr; g.fillRect(x + dx + 5, y + 5, s - 10, s / 2 - 10) }
      }
    }
  })
  return { color: tex(draw('color'), { rep: [10, 8] }), bump: tex(draw('bump'), { srgb: false, rep: [10, 8] }) }
})()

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
const capTex = tex(canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#2f5fb3'; g.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 64) { g.fillStyle = '#e9eef8'; g.fillRect(0, y, w, 18) }
  const R = rng(81); for (let i = 0; i < 3000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.fillRect(R() * w, R() * h, 2, 2) }
}), { rep: [3, 2] })
const clothTex = tex(canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f1ece2'; g.fillRect(0, 0, w, h); const s = 32
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(190,30,40,0.55)'; g.fillRect(i * s, 0, s / 2, h); g.fillRect(0, i * s, w, s / 2) }
}), { rep: [5, 4] })
const skyTex = tex(canvas(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c2a5e'); gr.addColorStop(0.55, '#5b4c8a'); gr.addColorStop(0.8, '#e0806a'); gr.addColorStop(1, '#f6b86a')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  const R = rng(91); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.8})`; g.fillRect(R() * w, R() * h * 0.45, 2, 2) }
  g.fillStyle = '#1a1b2c'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.86 - Math.sin(x * 0.03) * 20 - Math.sin(x * 0.11) * 8); g.lineTo(w, h); g.fill()
}))
const weaveTex = tex(canvas(64, 64, (g, w, h) => { g.fillStyle = '#707070'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#b0b0b0' : '#909090'; g.fillRect(x * 8 + 1, y * 8 + 1, (x + y) % 2 ? 8 : 5, (x + y) % 2 ? 5 : 8) } }), { srgb: false, rep: [28, 40] })
const softTex = tex(canvas(128, 128, (g) => { blob(g, 64, 64, 64, 'rgba(255,255,255,A)', 1) }))
const steamTex = tex(canvas(256, 256, (g) => { const R = rng(5); for (let i = 0; i < 26; i++) blob(g, 70 + R() * 116, 70 + R() * 116, 30 + R() * 50, 'rgba(255,255,255,A)', 0.22) }))
const soupTex = tex(canvas(1024, 1024, (g, w, h) => {   // broth: dark in the middle, foam at the pot wall, swirls, herb flecks, golden fat eyes
  const R = rng(121), gr = g.createRadialGradient(512, 512, 60, 512, 512, 512)
  gr.addColorStop(0, '#8a300a'); gr.addColorStop(0.7, '#7c2908'); gr.addColorStop(0.93, '#9a4412'); gr.addColorStop(1, '#d08a45'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 260; i++) blob(g, R() * w, R() * h, 20 + R() * 80, R() < 0.5 ? 'rgba(70,18,4,A)' : 'rgba(205,95,22,A)', 0.28)
  g.lineCap = 'round'
  for (let i = 0; i < 70; i++) { const r = 60 + R() * 430, a = R() * 6.28; g.strokeStyle = `rgba(225,125,45,${0.08 + R() * 0.14})`; g.lineWidth = 4 + R() * 14; g.beginPath(); g.arc(512, 512, r, a, a + 0.3 + R() * 0.9); g.stroke() }
  for (let i = 0; i < 420; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 500, x = 512 + Math.cos(a) * d, y = 512 + Math.sin(a) * d, r = 2 + Math.pow(R(), 3) * 17
    g.fillStyle = 'rgba(232,140,40,0.42)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,200,105,0.75)'; g.lineWidth = 1.5; g.stroke() }
  for (let i = 0; i < 600; i++) { const x = R() * w, y = R() * h; g.save(); g.translate(x, y); g.rotate(R() * 6); g.fillStyle = R() < 0.7 ? '#3f6a1c' : '#2a1408'; g.fillRect(0, 0, 2 + R() * 7, 2 + R() * 3); g.restore() }
  for (let i = 0; i < 500; i++) { const a = R() * 6.28, d = 480 + R() * 28; g.fillStyle = 'rgba(250,215,160,0.45)'; g.beginPath(); g.arc(512 + Math.cos(a) * d, 512 + Math.sin(a) * d, 2 + R() * 7, 0, 7); g.fill() }
}))
const wispTex = tex(canvas(256, 512, (g, w, h) => {   // a curl of steam: two thin sheets that twist round each other
  const R = rng(131)
  for (const o of [0, 2.4]) for (let i = 0; i < 90; i++) { const v = i / 90, e = Math.sin(v * Math.PI); blob(g, 128 + Math.sin(v * 7 + o) * 45 * (0.4 + v) + (R() - 0.5) * 18, h - 50 - v * (h - 100), 14 + v * 34, 'rgba(255,255,255,A)', 0.13 * e) }
}))
const starTex = tex(canvas(256, 256, (g) => {
  blob(g, 128, 128, 40, 'rgba(255,255,255,A)', 1)
  for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const l = a % (Math.PI / 2) ? 70 : 128
    g.save(); g.translate(128, 128); g.rotate(a); const gr = g.createLinearGradient(-l, 0, l, 0)
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.fillRect(-l, -3, 2 * l, 6); g.restore()
  }
}))

// a tiling pore normal map for the wet clearcoat layer: it breaks every highlight into fine skin detail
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

// ---------------------------------------------------------------- materials
const M = {
  potato: new THREE.MeshPhysicalMaterial({ map: potatoSkin.color, bumpMap: potatoSkin.bump, bumpScale: 5, roughnessMap: potatoSkin.rough, roughness: 0.7, clearcoat: 0.45, clearcoatRoughness: 0.38, clearcoatNormalMap: poreNormal, clearcoatNormalScale: new THREE.Vector2(0.5, 0.5) }),
  potatoLimb: new THREE.MeshStandardMaterial({ color: 0x8f6234, roughness: 0.8 }),
  radish: new THREE.MeshPhysicalMaterial({ map: radishSkin.color, bumpMap: radishSkin.bump, bumpScale: 2.4, roughnessMap: radishSkin.rough, roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.1, clearcoatNormalMap: poreNormal, clearcoatNormalScale: new THREE.Vector2(0.16, 0.16) }),
  carrot: new THREE.MeshPhysicalMaterial({ map: carrotSkin.color, bumpMap: carrotSkin.bump, bumpScale: 4.5, roughnessMap: carrotSkin.rough, roughness: 0.6, clearcoat: 0.7, clearcoatRoughness: 0.22, clearcoatNormalMap: poreNormal, clearcoatNormalScale: new THREE.Vector2(0.3, 0.3) }),
  tomato: new THREE.MeshPhysicalMaterial({ map: tomatoSkin.color, bumpMap: tomatoSkin.bump, bumpScale: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, clearcoatNormalMap: poreNormal, clearcoatNormalScale: new THREE.Vector2(0.09, 0.09) }),
  stem: new THREE.MeshStandardMaterial({ color: 0x4f8a2e, roughness: 0.6 }),
  leaf: new THREE.MeshStandardMaterial({ map: leafTex, side: THREE.DoubleSide, roughness: 0.55 }),
  fern: new THREE.MeshStandardMaterial({ map: fernTex, side: THREE.DoubleSide, alphaTest: 0.4, roughness: 0.6 }),
  eyeW: new THREE.MeshPhysicalMaterial({ color: 0xfbfaf3, roughness: 0.2, clearcoat: 1 }),
  pupil: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1 }),
  hl: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  brow: new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.8 }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x3b0b0e, roughness: 0.6 }),
  tongue: new THREE.MeshStandardMaterial({ color: 0xe0606a, roughness: 0.4 }),
  teeth: new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.3 }),
  line: new THREE.MeshStandardMaterial({ color: 0x3a160b, roughness: 0.7, side: THREE.DoubleSide }),
  cap: new THREE.MeshPhysicalMaterial({ map: capTex, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x9fbfff), side: THREE.DoubleSide }),
  fluff: new THREE.MeshPhysicalMaterial({ color: 0xf5f3ee, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff) }),
  bow: new THREE.MeshPhysicalMaterial({ color: 0xffcc22, roughness: 0.45, clearcoat: 0.5 }),
  skinH: new THREE.MeshPhysicalMaterial({ color: 0xc9825c, vertexColors: true, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color(0xff7a5c) }),
  nail: new THREE.MeshPhysicalMaterial({ color: 0xeeb09c, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  nailTip: new THREE.MeshPhysicalMaterial({ color: 0xfbeee4, roughness: 0.25, clearcoat: 1 }),
  cuticle: new THREE.MeshStandardMaterial({ color: 0xa85c40, roughness: 0.6 }),
  sleeve: new THREE.MeshStandardMaterial({ color: 0xfaf8f3, emissive: 0x24262c, roughness: 0.92, bumpMap: weaveTex, bumpScale: 1.2 }),
  stitch: new THREE.MeshStandardMaterial({ color: 0xa9aab0, roughness: 1 }),
  piping: new THREE.MeshStandardMaterial({ color: 0x24406e, roughness: 0.7 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 1, roughness: 0.28 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.5 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc0683a, metalness: 1, roughness: 0.32 }),
  board: new THREE.MeshStandardMaterial({ map: boardWood.color, bumpMap: boardWood.bump, bumpScale: 2, roughnessMap: boardWood.rough, roughness: 0.8 }),
  counter: new THREE.MeshStandardMaterial({ map: counterWood.color, bumpMap: counterWood.bump, bumpScale: 2, roughnessMap: counterWood.rough, roughness: 0.6 }),
  tiles: new THREE.MeshStandardMaterial({ map: tileTex.color, bumpMap: tileTex.bump, bumpScale: 2, roughness: 0.3, color: 0x8b9a98 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false }),
  ceramic: new THREE.MeshPhysicalMaterial({ color: 0xf0e8da, roughness: 0.25, clearcoat: 0.8 }),
  ceramicBlue: new THREE.MeshPhysicalMaterial({ color: 0x2b5aa8, roughness: 0.25, clearcoat: 0.8 }),
  soup: new THREE.MeshPhysicalMaterial({ map: soupTex, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }),
  broth: new THREE.MeshPhysicalMaterial({ color: 0x9c3d0c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.72 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x5f5a55, roughness: 0.85 }),
  cloth: new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.95, side: THREE.DoubleSide }),
  wood: new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.6 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.5 }),
  shade: new THREE.MeshStandardMaterial({ color: 0x24493a, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }),
  bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1.8) }),
  burner: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 0.9, 0.15) }),
  sky: new THREE.MeshBasicMaterial({ map: skyTex, fog: false }),
  drop: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }),
  onion: new THREE.MeshPhysicalMaterial({ color: 0xc9893a, roughness: 0.55, clearcoat: 0.3 }),
  garlic: new THREE.MeshPhysicalMaterial({ color: 0xf1e6da, roughness: 0.5, sheen: 0.5 }),
  lemon: new THREE.MeshPhysicalMaterial({ color: 0xf2cf2a, roughness: 0.35, clearcoat: 0.6 }),
  plant: new THREE.MeshStandardMaterial({ color: 0x3f7a2c, roughness: 0.6, side: THREE.DoubleSide }),
  terracotta: new THREE.MeshStandardMaterial({ color: 0xb4583a, roughness: 0.8 }),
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
function radishGeo() {
  const pts = [[0.004, -1.0], [0.012, -0.86], [0.028, -0.7], [0.07, -0.55], [0.17, -0.44], [0.3, -0.32], [0.4, -0.17], [0.45, 0.0], [0.44, 0.15], [0.38, 0.29], [0.27, 0.4], [0.13, 0.46], [0.04, 0.48], [0.0, 0.485]]
  const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.LatheGeometry(curve.getPoints(60), 96); g.rotateY(Math.PI)
  return lumpy(g, 0.03, 3, 5)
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
const rockGeo = (s) => lumpy(new THREE.IcosahedronGeometry(1, 4), 0.5, 1.3, s)

// ---------------------------------------------------------------- face parts
function makeEye(r, iris, lidMat) {
  const g = new THREE.Group()
  add(g, new THREE.SphereGeometry(r, 32, 24), M.eyeW, [0, 0, 0], [0, 0, 0], null, false)
  const look = new THREE.Group(); g.add(look)
  const onS = (x, y, k) => V(x, y, 1).normalize().multiplyScalar(r * k)
  add(look, new THREE.SphereGeometry(r * 0.55, 24, 16), new THREE.MeshPhysicalMaterial({ color: iris, roughness: 0.25, clearcoat: 1 }), [0, 0, r * 0.84], [0, 0, 0], [1, 1, 0.3], false)
  add(look, new THREE.SphereGeometry(r * 0.33, 20, 12), M.pupil, [0, 0, r * 0.93], [0, 0, 0], [1, 1, 0.25], false)
  add(look, new THREE.SphereGeometry(r * 0.12, 12, 8), M.hl, onS(0.22, 0.26, 0.97).toArray(), [0, 0, 0], [1, 1, 0.4], false)
  add(look, new THREE.SphereGeometry(r * 0.055, 8, 6), M.hl, onS(-0.17, -0.19, 0.99).toArray(), [0, 0, 0], [1, 1, 0.4], false)
  const lidT = add(g, new THREE.SphereGeometry(r * 1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  const lidB = add(g, new THREE.SphereGeometry(r * 1.1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat, [0, 0, 0], [0, 0, 0], null, false)
  // a thin dark lash line along the top lid edge
  const lash = add(lidT, new THREE.TorusGeometry(r * 1.12, r * 0.07, 6, 32, Math.PI), M.brow, [0, 0, 0], [0, 0, 0], null, false)
  lash.rotation.set(0, 0, 0)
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

// ---------------------------------------------------------------- characters
const rc = new THREE.Raycaster()
function makeChar(o) {
  const C = { o }
  C.root = new THREE.Group(); scene.add(C.root)
  C.hipG = new THREE.Group(); C.root.add(C.hipG)
  C.bodyG = new THREE.Group(); C.root.add(C.bodyG)
  C.tilt = new THREE.Group(); C.bodyG.add(C.tilt)
  C.body = mesh(o.geo, o.mat); C.body.position.y = o.bodyY; C.tilt.add(C.body)
  C.root.updateMatrixWorld(true)
  const hit = (from, dir) => { rc.set(from, dir.normalize()); const h = rc.intersectObject(C.body, false)[0]; return { p: C.tilt.worldToLocal(h.point.clone()), n: h.face.normal.clone() } }
  C.hit = hit
  const F = o.face, fwd = (n, k) => n.clone().lerp(V(0, 0, 1), k).normalize()
  C.eyes = [1, -1].map((s) => {
    const h = hit(V(s * F.ex, F.ey + o.bodyY, 5), V(0, 0, -1))
    const e = makeEye(F.er, F.iris, o.lidMat)
    const n = fwd(h.n, 0.5); e.g.position.copy(h.p).addScaledVector(n, -F.er * 0.3)
    e.g.quaternion.setFromUnitVectors(V(0, 0, 1), n); C.tilt.add(e.g); e.s = s; return e
  })
  C.brows = [1, -1].map((s) => {
    const h = hit(V(s * F.ex * 1.08, F.ey + F.er * 1.5 + o.bodyY, 5), V(0, 0, -1))
    const g = new THREE.Group(); g.position.copy(h.p).addScaledVector(h.n, 0.005)
    g.quaternion.setFromUnitVectors(V(0, 0, 1), fwd(h.n, 0.4)); C.tilt.add(g)
    const r = new THREE.Group(); g.add(r)
    const b = add(r, new THREE.CapsuleGeometry(F.er * 0.2, F.er * 1.15, 6, 12), M.brow, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.7], false)
    void b; return { g, r, s, base: g.position.clone() }
  })
  {
    const h = hit(V(0, F.my + o.bodyY, 5), V(0, 0, -1))
    C.mouth = makeMouth(F.mw, o.lipMat || o.lidMat)
    C.mouth.g.position.copy(h.p).addScaledVector(h.n, 0.004)
    C.mouth.g.quaternion.setFromUnitVectors(V(0, 0, 1), fwd(h.n, 0.3)); C.tilt.add(C.mouth.g)
  }
  C.arms = [1, -1].map((s) => {
    const h = hit(V(s * 5, o.shY + o.bodyY, 0.02), V(-s, 0, 0))
    const sh = new THREE.Group(); sh.position.copy(h.p).addScaledVector(h.n, -0.02); C.tilt.add(sh)
    add(sh, capY(o.lr, o.L1), o.limbMat)
    const el = new THREE.Group(); el.position.y = -o.L1; sh.add(el)
    add(el, capY(o.lr * 0.92, o.L2), o.limbMat)
    const hand = new THREE.Group(); hand.position.y = -o.L2 - o.lr * 1.4; el.add(hand)
    add(hand, new THREE.SphereGeometry(o.lr * 2.1, 16, 12), o.limbMat, [0, 0, 0], [0, 0, 0], [1, 1.1, 0.8])
    add(hand, new THREE.SphereGeometry(o.lr * 0.95, 12, 8), o.limbMat, [-s * o.lr * 1.5, o.lr * 0.8, o.lr * 0.7])
    return { sh, el, s }
  })
  C.legs = [1, -1].map((s) => {
    const hp = new THREE.Group(); hp.position.x = s * o.hipX; C.hipG.add(hp)
    const rf = o.lr * 2.4
    add(hp, capY(o.lr * 1.15, o.legLen - rf * 0.55), o.limbMat)
    add(hp, new THREE.SphereGeometry(rf, 16, 12), o.limbMat, [0, -o.legLen + rf * 0.55, rf * 0.5], [0, 0, 0], [1, 0.55, 1.5])
    return { hp, s }
  })
  o.extras?.(C)
  C.seed = o.seed || 0
  C.pose = (p, t) => {
    C.root.visible = p.visible !== false
    C.root.position.set(...p.pos); C.root.rotation.set(0, p.rotY || 0, 0)
    const sq = (p.squash ?? 1) * (1 + Math.sin(t * 2.3 + C.seed) * 0.012)
    const sit = p.sit || 0, tuck = p.tuck || 0
    const hipY = lerp(lerp(o.legLen, o.sitY, sit), o.tuckY, tuck) + (p.lift || 0)
    C.bodyG.position.y = hipY; C.hipG.position.y = hipY
    C.bodyG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
    C.tilt.rotation.set(p.tiltX || 0, p.twist || 0, p.tiltZ || 0)
    const ls = 1 - tuck * 0.9, as = 1 - tuck * 0.93
    C.legs.forEach((L, i) => { const q = (p.legs && p.legs[i]) || [0, 0]; L.hp.rotation.set(q[0], 0, L.s * (q[1] || 0)); L.hp.scale.setScalar(ls) })
    C.arms.forEach((A, i) => {
      const q = (p.arms && p.arms[i]) || [0.35, 0.1, 0.35, 0]
      const sway = Math.sin(t * 1.9 + i * 2 + C.seed) * 0.05
      A.sh.rotation.set(-(q[1] || 0), 0, A.s * (q[0] + sway)); A.el.rotation.set(-(q[3] || 0), 0, A.s * (q[2] || 0)); A.sh.scale.setScalar(as)
    })
    // blink
    const bk = ((t + C.seed * 1.37) / 3.3) % 1, blink = bk < 0.045 ? Math.sin((bk / 0.045) * Math.PI) : 0
    const lidT = Array.isArray(p.lidT) ? p.lidT : [p.lidT ?? 0.9, p.lidT ?? 0.9]
    const lidB = p.lidB ?? 0.9
    const look = p.look || camera.position
    C.eyes.forEach((e, i) => {
      const op = clamp(lidT[i] * (1 - blink))
      e.lidT.rotation.x = lerp(Math.PI / 2 - 0.02, -0.75, op)
      e.lidB.rotation.x = lerp(-Math.PI / 2 + 0.02, 0.8, clamp(lidB * (1 - blink * 0.6)))
      e.g.updateWorldMatrix(true, false)
      const d = e.g.worldToLocal(look.clone()).normalize()
      const yaw = clamp(Math.atan2(d.x, d.z), -0.55, 0.55), pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.45, 0.45)
      e.look.rotation.set(-pitch, yaw, 0)
    })
    const br = p.brow || [0, 0]
    C.brows.forEach((b, i) => {
      const q = Array.isArray(br[0]) ? br[i] : br
      b.r.rotation.z = b.s * q[0]; b.g.position.copy(b.base); b.g.translateY(q[1] * F.er * 0.7)
    })
    C.mouth.set(p.mouth ?? 0, p.smile ?? 0.45, p.wide ?? 1, p.skew ?? 0)
    o.update?.(C, p, t)
  }
  return C
}

// Spud the potato
const spud = makeChar({
  geo: potatoGeo(), mat: M.potato, lidMat: (() => { const m = M.potato.clone(); m.color.set(0xd9bc98); return m })(), lipMat: new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: 0.8 }),
  limbMat: M.potatoLimb, bodyY: 0.38, legLen: 0.34, sitY: 0.1, tuckY: 0.06, hipX: 0.2, shY: 0.0, lr: 0.045, L1: 0.24, L2: 0.22, seed: 1,
  face: { er: 0.135, ex: 0.165, ey: 0.11, my: -0.14, mw: 0.14, iris: 0x2f6fc0 },
  extras: (C) => {
    const top = C.hit(V(-0.05, 5, 0), V(0, -1, 0))
    const cap = new THREE.Group(); cap.position.copy(top.p).add(V(0, 0.07, 0)); cap.rotation.set(-0.15, 0, 0.32); C.tilt.add(cap)
    const cg = new THREE.CylinderGeometry(0.02, 0.31, 0.9, 40, 24, true); cg.translate(0, 0.5, 0)
    const p = cg.attributes.position
    for (let i = 0; i < p.count; i++) { const hh = p.getY(i); p.setXYZ(i, p.getX(i) - 0.45 * Math.pow(hh / 0.9, 2.2), hh * 0.7 - 0.38 * Math.pow(hh / 0.9, 3) - 0.2, p.getZ(i) * (1 + 0.04 * Math.sin(hh * 20))) }
    cg.computeVertexNormals()
    add(cap, cg, M.cap)
    add(cap, new THREE.TorusGeometry(0.31, 0.055, 12, 40), M.fluff, [0, -0.2, 0], [Math.PI / 2, 0, 0], [1, 1, 1])
    add(cap, lumpy(new THREE.IcosahedronGeometry(0.1, 3), 0.35, 6, 2), M.fluff, [-0.45, 0.16, 0])
    C.cap = cap
  },
})
// Rosie the radish
const rosie = makeChar({
  geo: radishGeo(), mat: M.radish, lidMat: new THREE.MeshPhysicalMaterial({ color: 0xd63a72, roughness: 0.4, clearcoat: 0.6 }),
  limbMat: M.stem, bodyY: 0.38, legLen: 0.42, sitY: 0.12, tuckY: 0.1, hipX: 0.16, shY: -0.05, lr: 0.035, L1: 0.22, L2: 0.2, seed: 2,
  face: { er: 0.12, ex: 0.15, ey: 0.1, my: -0.13, mw: 0.11, iris: 0x6b3b1a },
  extras: (C) => {
    C.leaves = []
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(); g.position.set(0, 0.38 + 0.47, 0); C.tilt.add(g)
      const a = (i / 5) * Math.PI * 2 + 0.4
      g.rotation.set(0, a, 0)
      const tiltG = new THREE.Group(); tiltG.rotation.x = -0.35 - (i % 2) * 0.2; g.add(tiltG)
      add(tiltG, new THREE.CylinderGeometry(0.018, 0.028, 0.35, 8), M.stem, [0, 0.17, 0])
      const leaf = add(tiltG, leafGeo(0.75 + (i % 3) * 0.12, 0.34, 0.45), M.leaf, [0, 0.3, 0])
      C.leaves.push({ g: tiltG, base: tiltG.rotation.x, i, leaf })
    }
    const bow = new THREE.Group(); bow.position.set(0, 0.88, 0.1); bow.rotation.x = 0.4; C.tilt.add(bow)
    for (const s of [-1, 1]) add(bow, new THREE.ConeGeometry(0.1, 0.2, 16), M.bow, [s * 0.1, 0, 0], [0, 0, s * Math.PI / 2], [1, 1, 0.45])
    add(bow, new THREE.SphereGeometry(0.05, 12, 8), M.bow)
    // water drops, she was just washed
    for (const [x, y] of [[0.3, 0.05], [-0.25, -0.12], [0.12, -0.3], [-0.35, 0.18], [0.38, -0.18]]) {
      const h = C.hit(V(x, y + 0.38, 5), V(0, 0, -1))
      add(C.tilt, new THREE.SphereGeometry(0.022, 12, 8), M.drop, [h.p.x + h.n.x * 0.012, h.p.y + h.n.y * 0.012, h.p.z + h.n.z * 0.012], [0, 0, 0], [1, 1.25, 0.6], false)
    }
  },
  update: (C, p, t) => { C.leaves.forEach((L) => { L.g.rotation.x = L.base + Math.sin(t * 2.4 + L.i) * 0.07 - (p.leafLag || 0); L.g.rotation.z = Math.sin(t * 1.7 + L.i * 1.3) * 0.06 }) },
})
// Tom the tomato
const tom = makeChar({
  geo: tomatoGeo(), mat: M.tomato, lidMat: new THREE.MeshPhysicalMaterial({ color: 0xc41f15, roughness: 0.25, clearcoat: 1 }),
  limbMat: M.stem, bodyY: 0.36, legLen: 0.32, sitY: 0.1, tuckY: 0.08, hipX: 0.2, shY: -0.02, lr: 0.035, L1: 0.22, L2: 0.2, seed: 3,
  face: { er: 0.12, ex: 0.17, ey: 0.06, my: -0.15, mw: 0.12, iris: 0x2b6a2a },
  extras: (C) => {
    const top = new THREE.Group(); top.position.set(0, 0.36 + 0.36, 0); C.tilt.add(top)
    for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.rotation.y = (i / 5) * Math.PI * 2; top.add(g); add(g, leafGeo(0.32, 0.13, -0.5, 0.1), M.leaf, [0, 0, 0.02], [Math.PI / 2 - 0.25, 0, 0]) }
    add(top, new THREE.CylinderGeometry(0.025, 0.035, 0.18, 8), M.stem, [0, 0.08, 0], [0.2, 0, 0.1])
    for (const [x, y] of [[0.3, 0.1], [-0.28, -0.05], [0.18, -0.25]]) {
      const h = C.hit(V(x, y + 0.36, 5), V(0, 0, -1))
      add(C.tilt, new THREE.SphereGeometry(0.024, 12, 8), M.drop, [h.p.x + h.n.x * 0.012, h.p.y + h.n.y * 0.012, h.p.z + h.n.z * 0.012], [0, 0, 0], [1, 1.25, 0.6], false)
    }
  },
})
// Carl the carrot
const carl = makeChar({
  geo: carrotGeo(), mat: M.carrot, lidMat: new THREE.MeshStandardMaterial({ color: 0xd8650f, roughness: 0.7 }),
  limbMat: M.stem, bodyY: 0.55, legLen: 0.36, sitY: 0.1, tuckY: 0.1, hipX: 0.13, shY: 0.15, lr: 0.032, L1: 0.22, L2: 0.2, seed: 4,
  face: { er: 0.1, ex: 0.11, ey: 0.42, my: 0.2, mw: 0.09, iris: 0x2a4f8a },
  extras: (C) => {
    C.fronds = []
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); g.position.set(0, 0.55 + 0.68, 0); g.rotation.y = (i / 7) * Math.PI * 2; C.tilt.add(g)
      const tg = new THREE.Group(); tg.rotation.x = -0.25 - (i % 3) * 0.15; g.add(tg)
      add(tg, leafGeo(1.0 + (i % 3) * 0.2, 0.5, 0.35, 0.05), M.fern, [0, 0, 0])
      C.fronds.push({ g: tg, base: tg.rotation.x, i })
    }
  },
  update: (C, p, t) => { C.fronds.forEach((L) => { L.g.rotation.x = L.base + Math.sin(t * 2.1 + L.i) * 0.08 }) },
})
const CHARS = { spud, rosie, tom, carl }

// ---------------------------------------------------------------- the cook's hands
// One closed skin, not a pile of capsules: palm, heel, thumb pad, knuckles and fingers are blended as a distance field,
// turned into a single mesh (surface nets) and bent by bones, so the skin stays smooth when the fist closes.
// Local axes: x = along the fingers, +y = back of the hand, +z * mirror = thumb side.
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const FING = [   // index, middle, ring, pinky
  { b: [1.55, 0.02, 0.57], a: 0.12, L: 0.60, r: 0.225 }, { b: [1.66, 0.04, 0.19], a: 0.03, L: 0.66, r: 0.232 },
  { b: [1.60, 0.02, -0.19], a: -0.06, L: 0.61, r: 0.222 }, { b: [1.44, -0.02, -0.54], a: -0.19, L: 0.48, r: 0.192 },
].map((f) => ({ ...f, d: [Math.cos(f.a), 0, Math.sin(f.a)], j: [0, f.L, f.L * 1.72], len: f.L * 2.25 }))
const THUMB = (() => { const d = V(0.74, -0.1, 0.66).normalize(); return { b: [0.3, -0.12, 0.42], d: d.toArray(), L: 0.66, r: 0.25, j: [0, 0.66, 1.16], len: 1.52, thumb: true } })()
const along = (f, x, y, z) => (x - f.b[0]) * f.d[0] + (y - f.b[1]) * f.d[1] + (z - f.b[2]) * f.d[2]
function fingerD(f, x, y, z) {
  const s = clamp(along(f, x, y, z), 0, f.len), dx = x - f.b[0] - f.d[0] * s, dy = y - f.b[1] - f.d[1] * s, dz = z - f.b[2] - f.d[2] * s
  let r = f.r * 0.91
  for (let i = 1; i < 3; i++) { const q = (s - f.j[i]) / 0.13; r += f.r * 0.13 * Math.exp(-q * q) }   // knobbly joints
  const q = (s - f.len) / 0.2; r += f.r * 0.07 * Math.exp(-q * q)                                      // a fat fingertip
  if (f.thumb) r += 0.12 * (1 - ss(0, 0.8, s))
  return Math.hypot(dx, dy, dz) - r
}
const ell = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k = Math.hypot(X, Y, Z); return (k - 1) * Math.min(a, b, c) }
function handD(x, y, z) {
  const hz = lerp(0.56, 0.78, clamp(x / 1.5)), r = 0.27
  const qx = Math.abs(x - 0.8) - (0.86 - r), qy = Math.abs(y) - (0.31 - r), qz = Math.abs(z) - (hz - r)
  let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
  const wx = clamp(x, -1.8, 0.3) - x; d = smin(d, Math.hypot(wx, y * 1.22, z) * 0.95 - 0.5, 0.35)      // wrist
  d = smin(d, ell(x, y, z, 0.55, -0.2, 0.48, 0.55, 0.26, 0.34), 0.2)     // thumb pad
  d = smin(d, ell(x, y, z, 0.5, -0.18, -0.46, 0.55, 0.24, 0.3), 0.2)     // heel of the hand
  for (const f of FING) d = smin(d, ell(x, y, z, f.b[0] - 0.02, 0.17, f.b[2], 0.21, 0.2, 0.17), 0.1)   // knuckles
  d = -smin(-d, ell(x, y, z, 0.98, -0.5, 0.02, 0.5, 0.26, 0.42), 0.16)   // the hollow of the palm
  let fd = 9; for (const f of FING) fd = smin(fd, fingerD(f, x, y, z), 0.035)
  d = smin(d, fd, 0.13)
  return smin(d, fingerD(THUMB, x, y, z), 0.17)
}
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
function makeHand(mirror = 1) {
  const Hd = { root: new THREE.Group() }; scene.add(Hd.root)
  const net = surfaceNet(handD, [-1.3, -0.8, -1.15], [3.5, 0.62, 1.85], 0.03), nV = net.P.length / 3
  // skin weights + painted skin: pink knuckles and fingertips, creases in the palm and at every joint
  const chains = [...FING, THUMB], sI = new Uint16Array(nV * 4), sW = new Float32Array(nV * 4), col = new Float32Array(nV * 3), nor = new Float32Array(nV * 3)
  const lines = [[[1.45, 0.62], [1.15, 0.3], [1.05, -0.1], [1.12, -0.6]], [[1.1, 0.68], [0.85, 0.35], [0.62, -0.15], [0.5, -0.5]], [[1.1, 0.66], [0.8, 0.22], [0.45, 0.12], [0.12, 0.14]]]
  const segD = (x, z, [ax, az], [bx, bz]) => { const ux = bx - ax, uz = bz - az, k = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); return Math.hypot(x - ax - ux * k, z - az - uz * k) }
  for (let i = 0; i < nV; i++) {
    const x = net.P[i * 3], y = net.P[i * 3 + 1], z = net.P[i * 3 + 2]
    let best = 0, bd = 9; chains.forEach((f, c) => { const d = fingerD(f, x, y, z); if (d < bd) { bd = d; best = c } })
    const f = chains[best], s = along(f, x, y, z), w = f.thumb ? 0.2 : 0.13
    let a = f.thumb ? ss(0.02, 0.5, s) * (1 - ss(0.05, 0.22, bd)) : ss(-0.1, 0.18, s); const b = ss(f.j[1] - w, f.j[1] + w, s), c = ss(f.j[2] - w * 0.8, f.j[2] + w * 0.8, s)
    if (x < 0.1) a = 0
    sI.set([0, 1 + best * 3, 2 + best * 3, 3 + best * 3], i * 4); sW.set([1 - a, a * (1 - b), a * b * (1 - c), a * b * c], i * 4)
    const e = 0.004, n = V(handD(x + e, y, z) - handD(x - e, y, z), handD(x, y + e, z) - handD(x, y - e, z), handD(x, y, z + e) - handD(x, y, z - e)).normalize()
    nor.set([n.x, n.y, n.z * mirror], i * 3)
    let pink = 0, dark = 0
    if (a > 0.3) {
      for (const jj of [f.j[1], f.j[2]]) {
        pink = Math.max(pink, Math.exp(-(((s - jj) / 0.13) ** 2)) * ss(-0.2, 0.6, n.y) * 0.8)
        for (const o of n.y > 0 ? [-0.055, 0, 0.055] : [0]) dark = Math.max(dark, Math.exp(-(((s - jj - o) / 0.018) ** 2)) * ss(0.35, 0.8, Math.abs(n.y)) * 0.75)
      }
      pink = Math.max(pink, ss(f.len - 0.25, f.len + 0.1, s) * 0.75)
    }
    for (const g of FING) pink = Math.max(pink, Math.exp(-((x - g.b[0]) ** 2 + (z - g.b[2]) ** 2) / 0.035) * ss(0.2, 0.8, n.y) * 0.8)
    if (y < 0 && n.y < -0.3 && x < 1.55 && a < 0.5) { let d = 9; for (const L of lines) for (let q = 0; q < 3; q++) d = Math.min(d, segD(x, z, L[q], L[q + 1])); dark = Math.max(dark, Math.exp(-((d / 0.022) ** 2))) }
    if (y < 0) pink = Math.max(pink, 0.3 * ss(-0.2, -0.7, -n.y * -1))
    const m = 1 - dark * 0.42 + (fbm(x * 5, y * 5, z * 5, 2) - 0.5) * 0.1
    col.set([m * (1 + 0.1 * pink), m * (1 - 0.24 * pink), m * (1 - 0.27 * pink)], i * 3)
    net.P[i * 3 + 2] = z * mirror
  }
  if (mirror < 0) for (let i = 0; i < net.I.length; i += 3) { const q = net.I[i]; net.I[i] = net.I[i + 1]; net.I[i + 1] = q }
  const geo = new THREE.BufferGeometry(); geo.setIndex(net.I)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(net.P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(sI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sW, 4))
  const sk = new THREE.SkinnedMesh(geo, M.skinH); sk.castShadow = sk.receiveShadow = true; sk.frustumCulled = false; Hd.root.add(sk)
  const palmB = new THREE.Bone(), bones = [palmB]; sk.add(palmB)
  Hd.fingers = chains.map((f) => {
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), V(f.d[0], f.d[1], f.d[2] * mirror)), B = [0, 1, 2].map(() => new THREE.Bone())
    const base = new THREE.Group(); base.position.set(f.b[0], f.b[1], f.b[2] * mirror); base.quaternion.copy(q); palmB.add(base)
    base.add(B[0]); B[0].add(B[1]); B[1].add(B[2]); B[1].position.x = f.j[1]; B[2].position.x = f.j[2] - f.j[1]; bones.push(...B)
    // fingernail: a cuticle rim, the pink nail and a white free edge
    const r = f.r, N = new THREE.Group(), tip = f.len - f.j[2]; N.position.set(tip + r * 0.1, r * 0.6, 0); N.rotation.z = -0.24; B[2].add(N)
    if (f.thumb) { const T = new THREE.Group(); B[2].add(T); T.rotation.x = 0.45 * mirror; T.add(N) }
    add(N, new THREE.SphereGeometry(1, 28, 18), M.cuticle, [-r * 0.1, -r * 0.02, 0], [0, 0, 0], [r * 0.9, r * 0.41, r * 0.75], false)
    add(N, new THREE.SphereGeometry(1, 28, 18), M.nailTip, [0, r * 0.01, 0], [0, 0, 0], [r * 0.79, r * 0.405, r * 0.6], false)
    add(N, new THREE.SphereGeometry(1, 28, 18), M.nail, [-r * 0.075, r * 0.04, 0], [0, 0, 0], [r * 0.79, r * 0.41, r * 0.65], false)
    return B
  })
  Hd.root.updateMatrixWorld(true); sk.bind(new THREE.Skeleton(bones))
  // white chef sleeve: a folded cuff with stitching, blue piping and two buttons, then a wrinkled arm
  const arm = new THREE.Group(); arm.position.x = -0.3; arm.rotation.z = Math.PI / 2; Hd.root.add(arm)   // arm +y runs up the arm
  const sleeveG = new THREE.Group(); sleeveG.scale.set(0.9, 1, 1); arm.add(sleeveG)
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 96)
  const wob = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, up = ss(0.9, 1.6, y), n = (fbm(x * 0.9 + y * 0.35 + 5, y * 2.1, z * 0.9, 3) - 0.5) * 0.34 * up * k + Math.sin(y * 5.5 + (x / r) * 1.6 + (z / r)) * 0.028 * up * k + (fbm(x * 2, y * 2, z * 2, 2) - 0.5) * 0.035; p.setXYZ(i, x * (1 + n), y, z * (1 + n)) } g.computeVertexNormals(); return g }
  add(sleeveG, wob(lathe([[0.55, 0.4], [0.57, 0.1], [0.63, 0.0], [0.73, -0.035], [0.83, 0.0], [0.87, 0.08], [0.885, 0.3], [0.9, 0.6], [0.92, 0.9], [0.935, 1.05], [0.93, 1.14], [0.87, 1.18], [0.78, 1.16]]), 0), M.sleeve)
  const sp = []; for (let i = 0; i <= 150; i++) { const y = 1.08 + i * 0.08; sp.push([0.8 + 0.2 * ss(1, 4, y) + 0.05 * Math.exp(-(((y - 1.5) / 0.25) ** 2)), y]) }
  add(sleeveG, wob(lathe(sp), 1), M.sleeve)
  for (const [y, r, w, m] of [[0.1, 0.885, 0.011, M.stitch], [0.17, 0.89, 0.011, M.stitch], [1.0, 0.94, 0.03, M.piping]]) add(sleeveG, new THREE.TorusGeometry(r, w, 8, 96), m, [0, y, 0], [Math.PI / 2, 0, 0], null, false)
  for (const y of [0.4, 0.74]) {   // buttons on the outer (little finger) side
    const b = new THREE.Group(); b.position.set(0.2, y, -0.875 * mirror); b.rotation.set(-Math.PI / 2 * mirror, 0, 0); sleeveG.add(b)
    add(b, new THREE.CylinderGeometry(0.095, 0.105, 0.05, 28), M.piping); add(b, new THREE.TorusGeometry(0.08, 0.02, 8, 28), M.piping, [0, 0.025, 0], [Math.PI / 2, 0, 0])
    for (const s of [-1, 1]) add(b, new THREE.SphereGeometry(0.016, 8, 6), M.sleeve, [s * 0.03, 0.03, 0], [0, 0, 0], null, false)
  }
  Hd.grip = V(2.0, -0.75, 0)
  const m = new THREE.Matrix4()
  // put the grip point at world position g, fingers pointing along dir, back of the hand toward up
  Hd.palm = V(1.0, -0.27, 0)
  Hd.place = (g, dir, up, curl, anchor = Hd.grip, spread = 0) => {
    const x = dir.clone().normalize(), y = up.clone().sub(x.clone().multiplyScalar(up.dot(x))).normalize(), z = V().crossVectors(x, y)
    m.makeBasis(x, y, z); Hd.root.quaternion.setFromRotationMatrix(m)
    Hd.root.position.copy(g).sub(anchor.clone().applyQuaternion(Hd.root.quaternion))
    Hd.fingers.slice(0, 4).forEach((B, i) => {
      const c = curl * (0.92 + i * 0.07); B[0].rotation.set(0, (i - 1.4) * spread * mirror, -c * 0.95); B[1].rotation.z = -c * 1.15; B[2].rotation.z = -c * 0.75
    })
    const T = Hd.fingers[4]; T[0].rotation.set(0, mirror * (curl * 0.5 - spread), -curl * 0.45); T[1].rotation.set(0, mirror * curl * 0.35, -curl * 0.35); T[2].rotation.set(0, mirror * curl * 0.45, -curl * 0.25)
    Hd.root.visible = true
  }
  Hd.gripWorld = () => Hd.root.localToWorld(Hd.grip.clone())
  return Hd
}
const handR = makeHand(1), handL = makeHand(-1)
// the peeler, gripped across the palm like a real one: the blade comes out on the thumb side
const peeler = new THREE.Group(); handL.root.add(peeler); peeler.position.set(1.52, -0.52, 0.85); peeler.rotation.y = Math.PI / 2
add(peeler, capX(0.2, 1.75), new THREE.MeshPhysicalMaterial({ color: 0x1d6b4f, roughness: 0.35, clearcoat: 0.6 }), [0, 0, 0])
add(peeler, new THREE.CylinderGeometry(0.21, 0.21, 0.12, 24), M.steel, [1.8, 0, 0], [0, 0, Math.PI / 2])
const pf = new THREE.Group(); pf.position.x = 1.85; pf.scale.set(0.68, 1, 1); peeler.add(pf)
const holdPeeler = (tip, blade, back) => {   // tip: where the end of the blade is, blade: the way it points, back: the way the knuckles face
  const B = blade.clone().normalize(), y = back.clone().addScaledVector(B, -back.dot(B)).normalize()
  handL.place(tip.clone().addScaledVector(B, -2.1), V().crossVectors(B, y), y, 1.12, V(1.52, -0.52, 0))
}
for (const s of [-1, 1]) add(pf, capX(0.05, 1.6), M.steel, [0, 0, s * 0.32], [0, s * 0.18, 0])
const blade = add(pf, new RoundedBoxGeometry(1.5, 0.05, 0.34, 2, 0.02), M.chrome, [0.85, 0, 0])
add(pf, new THREE.BoxGeometry(1.3, 0.06, 0.05), M.darkMetal, [0.85, 0.01, 0])
const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
pf.add(glint); glint.position.set(1.3, 0.1, 0.18)

// ---------------------------------------------------------------- the kitchen
const set = new THREE.Group(); scene.add(set)
// counter, wall, board
add(set, new THREE.BoxGeometry(70, 3, 22), M.counter, [0, -1.5, 0], [0, 0, 0], null, false)
counterWood.color.repeat.set(6, 3); counterWood.bump.repeat.set(6, 3); counterWood.rough.repeat.set(6, 3)
const wall = add(set, new THREE.PlaneGeometry(90, 50), M.tiles, [0, 24, -9.5], [0, 0, 0], null, false); void wall
add(set, new RoundedBoxGeometry(8.6, 0.3, 6.2, 3, 0.1), M.board, [-0.5, 0.15, -0.3])
const POT = V(-7.2, 0, -4.2), POT_R = 3.3, RIM = 5.0, SOUP = 4.05
// stove burner + pot
add(set, new THREE.CylinderGeometry(3.7, 3.9, 0.3, 48), M.darkMetal, [POT.x, 0.15, POT.z])
add(set, new THREE.TorusGeometry(2.6, 0.09, 8, 64), M.burner, [POT.x, 0.32, POT.z], [Math.PI / 2, 0, 0], null, false)
add(set, new THREE.TorusGeometry(1.7, 0.08, 8, 64), M.burner, [POT.x, 0.32, POT.z], [Math.PI / 2, 0, 0], null, false)
{
  const pts = [[0, 0.35], [POT_R - 0.15, 0.35], [POT_R, 0.6], [POT_R, RIM], [POT_R - 0.12, RIM], [POT_R - 0.12, 0.62], [0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y))
  add(set, new THREE.LatheGeometry(pts, 96), M.steel, [POT.x, 0, POT.z])
  add(set, new THREE.TorusGeometry(POT_R - 0.06, 0.1, 12, 96), M.steel, [POT.x, RIM, POT.z], [Math.PI / 2, 0, 0])
  for (const s of [-1, 1]) add(set, new THREE.TorusGeometry(0.55, 0.12, 12, 32, Math.PI), M.steel, [POT.x + s * (POT_R + 0.05), RIM - 0.7, POT.z], [0, s > 0 ? Math.PI / 2 : -Math.PI / 2, -Math.PI / 2])
}
// stone soup: rocks in the pot and a bowl of rocks waiting
const rocks = []
;[[-0.9, -1.4, 0.5, 1], [1.5, -1.0, 0.42, 2], [-1.9, 0.3, 0.38, 3], [-1.5, 1.7, 0.45, 4], [2.3, 0.3, 0.3, 5]].forEach(([x, z, s, sd]) => {
  rocks.push(add(set, rockGeo(sd), M.rock, [POT.x + x, SOUP - s * 0.3, POT.z + z], [sd, sd * 2, 0], [s, s * 0.75, s]))
})
add(set, new THREE.LatheGeometry([[0, 0], [1.2, 0.05], [1.6, 0.5], [1.75, 1.0], [1.65, 1.0], [1.45, 0.55], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)), 64), M.ceramicBlue, [-2.6, 0, -6.4])
;[[0.3, 0.6], [-0.5, 0.2], [0.1, -0.5], [-0.3, 0.9]].forEach(([x, z], i) => add(set, rockGeo(10 + i), M.rock, [-2.6 + x, 1.0, -6.4 + z], [i, i * 2, 0], [0.42, 0.32, 0.42]))
// the soup surface: a fine disc whose height really moves, so highlights slide over the ripples
const soupGeo = (() => {
  const nr = 96, na = 160, Rm = POT_R - 0.12, P = [0, 0, 0], uv = [0.5, 0.5], I = []
  for (let r = 1; r <= nr; r++) for (let a = 0; a < na; a++) { const q = (r / nr) * Rm, an = (a / na) * Math.PI * 2, x = Math.cos(an) * q, z = Math.sin(an) * q; P.push(x, 0, z); uv.push(0.5 + x / Rm / 2, 0.5 + z / Rm / 2) }
  const id = (r, a) => r === 0 ? 0 : 1 + (r - 1) * na + (a % na)
  for (let r = 0; r < nr; r++) for (let a = 0; a < na; a++) { if (r) I.push(id(r, a), id(r, a + 1), id(r + 1, a)); I.push(id(r, a + 1), id(r + 1, a + 1), id(r + 1, a)) }
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g
})()
const soupM = add(set, soupGeo, M.soup, [POT.x, SOUP, POT.z], [0, 0, 0], null, false); soupM.frustumCulled = false
const SPUD_IN = [0.3, 0.5]   // where Spud floats, relative to the middle of the pot
const bubblePos = []   // filled below, in the gaps between the floating pieces
const bubbleAt = (i, t) => ({ ph: (t * (0.5 + hash(i) * 0.5) + hash(i + 7)) % 1, x: bubblePos[i][0], z: bubblePos[i][1] })
let ripples = []
function soupWaves(t, st) {   // called once per frame: collects the rings that are alive now
  ripples = []
  for (let i = 0; i < 16; i++) { const b = bubbleAt(i, t); if (b.ph < 0.4) ripples.push([b.x, b.z, b.ph * 1.6, 0.035 * (1 - b.ph / 0.4), 0.09]) }
  const ts = t - SHOTS[10].start; if (ts > 0 && ts < 2.2) for (const o of [0, 0.25, 0.5]) if (ts > o) ripples.push([...SPUD_IN, 0.4 + (ts - o) * 2.2, 0.16 * (1 - (ts - o) / 2.2) ** 2, 0.2])
  ripples.spud = st.id >= 11 ? 1 : 0
}
function soupH(x, z, t) {
  let h = 0.016 * Math.sin(3.1 * x + 1.4 * z + t * 1.7) + 0.014 * Math.sin(-2.3 * x + 3.9 * z - t * 2.1) + 0.007 * Math.sin(8 * x - 5 * z + t * 3.3) + 0.005 * Math.sin(5 * x + 11 * z - t * 3.9)
  for (const [cx, cz, R, a, w] of ripples) { const q = (Math.hypot(x - cx, z - cz) - R) / w; if (q > -3 && q < 3) h += a * Math.exp(-q * q) * Math.cos(q * 2.4) }
  if (ripples.spud) { const d = Math.hypot((x - SPUD_IN[0]) * 0.85, z - SPUD_IN[1]); h += 0.03 * Math.sin(d * 13 - t * 7) * Math.exp(-Math.max(0, d - 0.5) * 1.3) }
  return h
}
// vegetable pieces that float in it
const FM = {
  carrot: new THREE.MeshPhysicalMaterial({ map: tex(canvas(128, 128, (g) => { g.fillStyle = '#e8751a'; g.fillRect(0, 0, 128, 128); blob(g, 64, 64, 34, 'rgba(255,190,80,A)', 0.95); g.strokeStyle = 'rgba(190,75,8,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 32, 0, 7); g.stroke(); g.lineWidth = 1.2; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; g.beginPath(); g.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12); g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.stroke() } })), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
  celery: new THREE.MeshPhysicalMaterial({ color: 0x9cbf4e, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
  pea: new THREE.MeshPhysicalMaterial({ color: 0x4f9a22, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  onion: new THREE.MeshPhysicalMaterial({ color: 0xe6d3c4, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  corn: new THREE.MeshPhysicalMaterial({ color: 0xf0b81e, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  pepper: new THREE.MeshPhysicalMaterial({ color: 0xb5160e, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
}
const coinGeo = (r, h, sd) => { const g = new THREE.CylinderGeometry(r, r * 0.97, h, 36, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.04 * Math.sin(a * 3 + sd) + 0.025 * Math.sin(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } g.computeVertexNormals(); return g }
const celeryGeo = (() => { const c = new THREE.Shape(); c.absarc(0, 0, 0.24, 0.25, Math.PI - 0.25, false); c.absarc(0, -0.02, 0.13, Math.PI - 0.35, 0.35, true); const g = new THREE.ExtrudeGeometry(c, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }); g.translate(0, -0.15, -0.045); g.rotateX(-Math.PI / 2); return g })()
function floatPiece(kind, i) {
  const g = new THREE.Group()
  if (kind === 'carrot') add(g, coinGeo(0.2 + hash(i) * 0.09, 0.09, i), FM.carrot)
  else if (kind === 'celery') add(g, celeryGeo, FM.celery)
  else if (kind === 'pea') { add(g, new THREE.SphereGeometry(0.095, 18, 14), FM.pea) }
  else if (kind === 'corn') add(g, new THREE.SphereGeometry(0.09, 16, 12), FM.corn, [0, 0, 0], [0, 0, 0], [1, 0.75, 0.8])
  else if (kind === 'onion') for (const r of [0.22, 0.14]) add(g, new THREE.TorusGeometry(r, 0.026, 10, 40), FM.onion, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.9, 1.7])
  else if (kind === 'pepper') add(g, new THREE.TorusGeometry(0.2, 0.05, 10, 24, 2.2), FM.pepper, [0, 0, 0.1], [-Math.PI / 2, 0, 0.4], [1, 1, 0.8])
  else for (const a of [-0.8, 0, 0.8]) add(g, leafGeo(0.24, 0.15, 0.15, 0.12), M.leaf, [0, 0.03, 0], [-Math.PI / 2 + 0.12, 0, a])
  return g
}
const floaters = []
{
  const taken = [[...SPUD_IN, 0.88], [-0.9, -1.4, 0.55], [1.5, -1.0, 0.48], [-1.9, 0.3, 0.42], [-1.5, 1.7, 0.5], [2.3, 0.3, 0.35]], R = rng(808)
  const kinds = ['carrot', 'celery', 'pea', 'onion', 'herb', 'carrot', 'pepper', 'corn', 'pea', 'celery']
  for (let n = 0, tries = 0; n < 74 && tries < 4000; tries++) {
    const kind = kinds[n % kinds.length], sz = { pea: 0.11, corn: 0.1, herb: 0.2 }[kind] || 0.26, a = R() * 6.28, d = Math.sqrt(R()) * (POT_R - 0.2 - sz), x = Math.cos(a) * d, z = Math.sin(a) * d
    if (taken.some(([X, Z, r]) => Math.hypot(x - X, z - Z) < r + sz)) continue
    taken.push([x, z, sz]); const g = floatPiece(kind, n); set.add(g); floaters.push({ g, x, z, a: R() * 6.28, i: n }); n++
  }
  for (let need = 0.17; bubblePos.length < 16; need *= 0.998) {
    const a = R() * 6.28, d = Math.sqrt(R()) * (POT_R - 0.4), x = Math.cos(a) * d, z = Math.sin(a) * d
    if (!taken.some(([X, Z, r]) => Math.hypot(x - X, z - Z) < r + need)) { bubblePos.push([x, z]); taken.push([x, z, 0.12]) }
  }
}
// shelves with jars
for (const y of [10.5, 14.5]) {
  add(set, new THREE.BoxGeometry(22, 0.35, 2.4), M.darkWood, [-6, y, -8.2])
  for (const x of [-15, 3]) add(set, new THREE.BoxGeometry(0.3, 1.5, 2), M.darkWood, [x, y - 0.9, -8.6])
}
const jarCols = [0x8a2b1d, 0xd07a2b, 0xe8c46a, 0xf0ece0, 0x4b7a2e, 0x5a3a22, 0xb03030, 0xe0a040]
jarCols.forEach((c, i) => {
  const x = -15 + i * 2.4 + (i > 3 ? 0.6 : 0), y = i % 2 ? 14.68 : 10.68, hgt = 1.6 + (i % 3) * 0.5, r = 0.6 + (i % 2) * 0.15
  add(set, new THREE.CylinderGeometry(r, r, hgt, 32, 1, true), M.glass, [x, y + hgt / 2, -8], [0, 0, 0], null, false)
  add(set, lumpy(new THREE.CylinderGeometry(r * 0.9, r * 0.9, hgt * 0.7, 24, 6), 0.12, 6, i), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), [x, y + hgt * 0.36, -8])
  add(set, new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.3, 32), i % 3 ? M.copper : M.wood, [x, y + hgt + 0.1, -8])
})
// plates standing on the top shelf
for (let i = 0; i < 3; i++) add(set, new THREE.CylinderGeometry(1.4, 1.4, 0.12, 40), M.ceramic, [-1.4 + i * 0.25, 14.68 + 1.4, -8.6 + i * 0.3], [Math.PI / 2 - 0.15, 0, 0])
// hanging rail with pans and a ladle
add(set, new THREE.CylinderGeometry(0.08, 0.08, 14, 12), M.copper, [4, 18, -8.6], [0, 0, Math.PI / 2])
;[[0, 1.6], [3.6, 1.2], [6.4, 0]].forEach(([x, r], i) => {
  const g = new THREE.Group(); g.position.set(x, 18, -8.4); g.rotation.z = Math.sin(i) * 0.05; set.add(g)
  if (r > 0) {
    add(g, new THREE.CylinderGeometry(r, r * 0.85, 0.35, 40), M.copper, [0, -2.2 - r, 0], [Math.PI / 2, 0, 0])
    add(g, new THREE.BoxGeometry(0.25, 2.2, 0.12), M.darkWood, [0, -1.1, 0])
  } else {
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 3.5, 8), M.steel, [0, -1.75, 0])
    add(g, new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.steel, [0, -3.5, 0.1], [0.3, 0, 0])
  }
})
// window with dusk sky
{
  const wx = 12, wy = 9
  add(set, new THREE.PlaneGeometry(9, 10), M.sky, [wx, wy, -9.45], [0, 0, 0], null, false)
  for (const [x, y, w, h] of [[0, 5.1, 9.8, 0.5], [0, -5.1, 9.8, 0.5], [-4.75, 0, 0.5, 10.6], [4.75, 0, 0.5, 10.6], [0, 0, 0.25, 10], [0, 1.2, 9, 0.25]]) add(set, new THREE.BoxGeometry(w, h, 0.5), M.wood, [wx + x, wy + y, -9.3])
  add(set, new THREE.BoxGeometry(10.6, 0.35, 1.6), M.wood, [wx, wy - 5.3, -8.7])
  add(set, new THREE.CylinderGeometry(0.75, 0.55, 1.2, 24), M.terracotta, [wx - 2.5, wy - 4.5, -8.7])
  for (let i = 0; i < 7; i++) add(set, leafGeo(1.6, 0.55, 0.4), M.leaf, [wx - 2.5, wy - 4, -8.7], [-0.4 + (i % 3) * 0.2, (i / 7) * 6.28, 0])
}
// pendant lamp over the board
add(set, new THREE.CylinderGeometry(0.04, 0.04, 10, 6), M.darkMetal, [0.5, 22, -1.5])
add(set, new THREE.ConeGeometry(2.0, 1.6, 40, 1, true), M.shade, [0.5, 16.8, -1.5])
add(set, new THREE.SphereGeometry(0.45, 20, 14), M.bulb, [0.5, 16.2, -1.5], [0, 0, 0], null, false)
// props on the counter
add(set, new THREE.PlaneGeometry(7, 5, 20, 14), M.cloth, [9, 0.03, 0.5], [-Math.PI / 2, 0, 0.3], null, false)
{ // wooden spoon
  const g = new THREE.Group(); g.position.set(5.6, 0.2, 3.2); g.rotation.set(0, 0.7, 0); set.add(g)
  add(g, capX(0.12, 5), M.wood, [0, 0, 0])
  add(g, new THREE.SphereGeometry(0.7, 24, 16), M.wood, [5.6, 0.05, 0], [0, 0, 0], [1.2, 0.25, 0.8])
}
{ // knife on the board
  const g = new THREE.Group(); g.position.set(-1.2, 0.33, -2.5); g.rotation.y = 0.15; set.add(g)
  const bg = new THREE.Shape(); bg.moveTo(0, 0); bg.lineTo(3.6, 0); bg.quadraticCurveTo(3.2, 0.7, 0, 0.8); bg.lineTo(0, 0)
  add(g, new THREE.ExtrudeGeometry(bg, { depth: 0.03, bevelEnabled: false }), M.chrome, [0, 0.02, 0], [-Math.PI / 2, 0, 0])
  add(g, new RoundedBoxGeometry(1.8, 0.28, 0.35, 2, 0.1), M.darkWood, [-0.9, 0.12, -0.38])
}
add(set, new THREE.CylinderGeometry(0.45, 0.5, 1.6, 24), M.glass, [6.8, 0.8, -3.2], [0, 0, 0], null, false)
add(set, new THREE.CylinderGeometry(0.42, 0.42, 1.0, 24), M.ceramic, [6.8, 0.5, -3.2])
add(set, new THREE.SphereGeometry(0.48, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, [6.8, 1.6, -3.2])
add(set, new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.55, 0.6], [0.38, 1.4], [0.5, 2.2], [0.3, 2.6], [0.08, 2.8], [0, 2.8]].map(([x, y]) => new THREE.Vector2(x, y)), 32), M.darkWood, [8.2, 0, -2.4])
add(set, lumpy(new THREE.SphereGeometry(0.75, 40, 30), 0.12, 2, 7), M.onion, [4.6, 0.7, -4.6], [0, 0, 0], [1, 0.95, 1])
add(set, new THREE.ConeGeometry(0.18, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x9a7a4a, roughness: 1 }), [4.6, 1.55, -4.6])
for (let i = 0; i < 7; i++) add(set, new THREE.SphereGeometry(0.32, 20, 14), M.garlic, [3.2 + Math.cos(i) * 0.25, 0.42, -3.6 + Math.sin(i) * 0.25], [0, i, 0], [1, 1.25, 1])
add(set, new THREE.SphereGeometry(0.6, 32, 20), M.lemon, [6.0, 0.5, -1.0], [0, 0.6, Math.PI / 2], [1, 1.35, 1])
add(set, new THREE.SphereGeometry(0.6, 32, 20), M.lemon, [7.1, 0.5, -0.4], [0, -0.3, Math.PI / 2], [1, 1.3, 1])
add(set, capX(0.35, 6), M.wood, [-8, 0.35, 4.8], [0, 0.25, 0])
add(set, new THREE.LatheGeometry([[0, 0], [1.0, 0.05], [1.3, 0.5], [1.4, 0.9], [1.3, 0.9], [1.15, 0.5], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 48), M.ceramic, [10, 0, -5.5])
for (let i = 0; i < 18; i++) { const R = rng(300 + i); add(set, leafGeo(0.4, 0.2, 0.1), M.leaf, [-3 + R() * 9, 0.32 + (Math.abs(-0.5 + R()) < 0.4 ? 0 : -0.29), -3 + R() * 6], [-Math.PI / 2 + 0.1, R() * 6, 0]) }
for (let i = 0; i < 12; i++) { const R = rng(500 + i); add(set, new THREE.IcosahedronGeometry(0.02 + R() * 0.025, 1), new THREE.MeshStandardMaterial({ color: 0x7a5e44, roughness: 1 }), [0.8 + (R() - 0.5) * 2.4, 0.31, 1.0 + (R() - 0.5) * 1.8], [0, R() * 6, 0], [1, 0.35, 1], false) }

set.traverse((m) => { if (m.isMesh && (m.position.y > 6 || m.position.z < -7.4)) m.castShadow = false })
// ---- more kitchen: the wall behind every close-up is full of things (all seeded, all out of focus behind the faces)
{
  const Z = -8.8, cyl = (r0, r1, h, m, x, y, z, p = set) => add(p, new THREE.CylinderGeometry(r0, r1, h, 28), m, [x, y + h / 2, z])
  const lat = (pts, m, x, y, z, p = set) => add(p, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40), m, [x, y, z])
  const std = (c, r = 0.6, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o })
  // low shelf right at the vegetables' backs, with jars, tins, bottles, cups and books
  add(set, new THREE.BoxGeometry(23, 0.28, 1.3), M.wood, [-5.6, 5.3, Z])
  for (const x of [-16, -10.5, -4.2, 1.2, 5]) add(set, new THREE.BoxGeometry(0.22, 1.1, 1.0), M.darkWood, [x, 4.7, Z - 0.1])
  const pal = [0xc8452a, 0xe0a030, 0x4f7f3a, 0xf0dfc0, 0x7a3a5a, 0xd9772a, 0x2f6f86, 0x8c2f22]
  for (let i = 0; i < 21; i++) {
    const x = -16.2 + i * 1.02 + (hash(i + 60) - 0.5) * 0.25, y = 5.44, k = i % 6, c = pal[(i * 5) % 8], h = 1.0 + hash(i + 70) * 0.9
    if (k === 0 || k === 3) { cyl(0.4, 0.4, h * 0.8, std(c, 0.8), x, y, Z); add(set, new THREE.CylinderGeometry(0.44, 0.44, h, 28, 1, true), M.glass, [x, y + h / 2, Z], [0, 0, 0], null, false); cyl(0.46, 0.46, 0.2, k ? M.wood : M.copper, x, y + h, Z) }
    else if (k === 1) lat([[0, 0], [0.34, 0], [0.36, 1.1], [0.3, 1.4], [0.12, 1.75], [0.12, 2.25], [0.17, 2.3], [0, 2.34]], std([0x2c5a2a, 0x6a3510, 0x8a1c1c][i % 3], 0.08, { clearcoat: 1 }), x, y, Z)
    else if (k === 2) { cyl(0.42, 0.42, h, std(c, 0.35, { metalness: 0.3, clearcoat: 0.6 }), x, y, Z); cyl(0.43, 0.43, h * 0.45, std(0xf3e8cf, 0.8), x, y + h * 0.25, Z); cyl(0.45, 0.45, 0.12, M.steel, x, y + h, Z) }
    else if (k === 4) for (let q = 0; q < 3; q++) add(set, new RoundedBoxGeometry(0.26, 1.35 + hash(i + q) * 0.4, 0.95, 2, 0.03), std(pal[(i + q * 3) % 8], 0.8), [x - 0.28 + q * 0.28, y + 0.75, Z], [0, 0, q === 2 ? -0.12 : 0])
    else { for (let q = 0; q < 3; q++) lat([[0, 0], [0.25, 0.02], [0.5, 0.3], [0.54, 0.42], [0.48, 0.42], [0, 0.1]], q % 2 ? M.ceramic : M.ceramicBlue, x, y + q * 0.2, Z) }
  }
  // hooks under the shelf: mugs, whisk, ladle, herb bundles, garlic braid
  for (let i = 0; i < 15; i++) {
    const x = -15.4 + i * 1.4, k = i % 5, g = new THREE.Group(); g.position.set(x, 5.12, Z + 0.5); g.rotation.z = (hash(i + 5) - 0.5) * 0.16; set.add(g)
    if (k === 0) { cyl(0.32, 0.28, 0.62, std(pal[(i * 3) % 8], 0.25, { clearcoat: 1 }), 0, -1.0, 0, g); add(g, new THREE.TorusGeometry(0.2, 0.055, 8, 20), std(pal[(i * 3) % 8], 0.25, { clearcoat: 1 }), [0.02, -0.26, 0]) }
    else if (k === 1 || k === 3) { for (let q = 0; q < 11; q++) add(g, leafGeo(0.9 + hash(q + i) * 0.5, 0.26, 0.2), M.leaf, [0, -0.3, 0], [Math.PI - 0.12 - hash(q) * 0.3, q * 0.6, 0]); cyl(0.09, 0.09, 0.22, M.wood, 0, -0.4, 0, g) }
    else if (k === 2) { cyl(0.05, 0.07, 0.9, M.wood, 0, -0.9, 0, g); for (let q = 0; q < 5; q++) add(g, new THREE.TorusGeometry(0.34, 0.018, 6, 28), M.steel, [0, -1.35, 0], [0, q * 0.63, 0], [0.75, 1.35, 1]) }
    else for (let q = 0; q < 7; q++) add(g, new THREE.SphereGeometry(0.2, 16, 12), q % 3 ? M.garlic : M.onion, [(q % 2 ? 0.14 : -0.14), -0.35 - q * 0.24, q % 3 * 0.06], [0, 0, 0], [1, 1.1, 1])
  }
  // back of the counter: canisters, utensil crock, leaning boards, oil, bread, crates of vegetables
  for (const [x, w, h, m] of [[-3.7, 2.2, 3.4, M.wood], [-2.9, 1.7, 2.6, M.darkWood], [2.4, 2.0, 3.0, M.board]]) add(set, new RoundedBoxGeometry(w, h, 0.16, 3, 0.08), m, [x, h / 2, -9.05 + (h < 3 ? 0.3 : 0)], [-0.12, 0, 0.03])
  ;[[-0.9, 1.9, 0xb8452c], [0.15, 1.5, 0xe5d3ac], [1.0, 1.15, 0x3a6f78]].forEach(([x, h, c]) => { cyl(0.5, 0.5, h, std(c, 0.3, { clearcoat: 0.9 }), x, 0, -7.9); cyl(0.52, 0.52, 0.14, M.wood, x, h, -7.9); add(set, new THREE.SphereGeometry(0.12, 14, 10), M.wood, [x, h + 0.22, -7.9]) })
  cyl(0.62, 0.52, 1.5, M.ceramicBlue, 3.9, 0, -7.6)
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(3.9 + Math.cos(i * 0.9) * 0.28, 1.1, -7.6 + Math.sin(i * 0.9) * 0.28); g.rotation.set(Math.sin(i * 0.9) * 0.2, 0, -Math.cos(i * 0.9) * 0.24); set.add(g); add(g, new THREE.CylinderGeometry(0.06, 0.06, 2.0, 10), i % 2 ? M.wood : M.steel, [0, 1.0, 0]); add(g, new THREE.SphereGeometry(0.28, 18, 12), i % 2 ? M.wood : M.steel, [0, 2.1, 0], [0, i, 0], [1, 1.35, 0.3]) }
  for (const [x, c] of [[-1.9, 0x5a7a1c], [5.3, 0xb87a14]]) { lat([[0, 0], [0.42, 0], [0.45, 1.5], [0.36, 1.9], [0.14, 2.3], [0.14, 2.9], [0, 2.9]], std(c, 0.06, { clearcoat: 1 }), x, 0, -7.7); cyl(0.13, 0.12, 0.3, M.wood, x, 2.9, -7.7) }
  add(set, lumpy(new THREE.SphereGeometry(1, 40, 26), 0.14, 2.2, 31), std(0xa8642a, 0.8), [0.2, 0.55, -5.9], [0, 0.3, 0], [1.5, 0.62, 0.75])
  for (let i = 0; i < 4; i++) add(set, capX(0.05, 0.8), std(0xe8c48a, 0.9), [-0.75 + i * 0.5, 1.1 - Math.abs(i - 1.5) * 0.09, -5.6], [0, 1.0, 0], [1, 0.6, 1.6])
  { // crate with tomatoes, a red onion, greens
    const g = new THREE.Group(); g.position.set(3.0, 0, -5.9); g.rotation.y = -0.2; set.add(g)
    for (let q = 0; q < 3; q++) { for (const z of [-0.7, 0.7]) add(g, new THREE.BoxGeometry(2.4, 0.26, 0.07), M.wood, [0, 0.2 + q * 0.34, z]); for (const x of [-1.2, 1.2]) add(g, new THREE.BoxGeometry(0.07, 0.26, 1.4), M.wood, [x, 0.2 + q * 0.34, 0]) }
    for (let i = 0; i < 9; i++) add(g, new THREE.SphereGeometry(0.36, 24, 18), i % 4 === 3 ? std(0x7a1f45, 0.25, { clearcoat: 1 }) : M.tomato, [-0.8 + (i % 3) * 0.8, 1.0 + (i % 2) * 0.12, -0.35 + Math.floor(i / 3) * 0.36], [i, i, 0], [1, 0.88, 1])
    for (let i = 0; i < 7; i++) add(g, leafGeo(1.3, 0.55, 0.45), M.leaf, [0.9 - (i % 3) * 0.15, 1.0, -0.3], [-0.4 + (i % 3) * 0.3, i, 0])
  }
  // cooking mess on the board, around the actors: peppercorns, salt, carrot coins, cloves, onion rings, parsley
  const R = rng(640)
  for (let i = 0; i < 46; i++) add(set, new THREE.IcosahedronGeometry(0.03 + R() * 0.022, 1), std([0x2a1a12, 0x4a2a1a, 0x7a2a1a][i % 3], 0.6), [-2.4 + R() * 5.6, 0.325, 1.5 + R() * 1.15], [0, 0, 0])
  for (let i = 0; i < 60; i++) add(set, new THREE.BoxGeometry(0.03, 0.03, 0.03), M.ceramic, [1.3 + (R() - 0.5) * 2.2, 0.315, 2.1 + (R() - 0.5) * 0.9], [R(), R(), R()], null, false)
  for (const [x, z, r, up] of [[1.75, 1.75, 0.2, 0], [1.98, 1.55, 0.17, 0.35], [-0.5, 2.15, 0.2, 0], [-1.6, 1.4, 0.21, 0], [0.45, 2.45, 0.16, 0], [2.6, 0.7, 0.21, 0.3]]) add(set, coinGeo(r, 0.09, x), FM.carrot, [x, 0.35 + up * 0.18, z], [up, 0, up * 0.7])
  for (const [x, z, a] of [[-0.05, 2.35, 0.5], [1.35, 2.3, 2.2], [2.35, 1.3, 1], [-1.2, 1.9, 4]]) for (const b of [-0.7, 0, 0.7]) add(set, leafGeo(0.3, 0.17, 0.35, 0.2), M.leaf, [x, 0.33, z], [-Math.PI / 2 + 0.2, 0, a + b])
  for (const [x, z] of [[-0.95, 2.45], [2.2, 2.2]]) for (const r of [0.22, 0.15]) add(set, new THREE.TorusGeometry(r, 0.03, 10, 36), FM.onion, [x, 0.35, z], [Math.PI / 2, 0, 0], [1, 1, 1.8])
  for (const [x, z, a] of [[2.75, 1.4, 0.4], [3.0, 1.15, 2]]) add(set, new THREE.SphereGeometry(0.15, 18, 14), M.garlic, [x, 0.42, z], [0, a, 1.3], [0.75, 1.3, 0.75])
}
// a string of little lamps under the shelf: they melt into warm round discs behind every close-up
const fairy = []
for (let i = 0; i < 34; i++) {
  const x = -16.5 + i * 0.68, sag = Math.abs(Math.sin((i / 34) * Math.PI * 6)) * 0.45
  fairy.push(add(set, new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.3, 1.1), fog: false }), [x, 5.05 - sag, -8.0], [0, 0, 0], null, false))
}
set.traverse((m) => { if (m.isMesh && (m.position.y > 4.5 || m.position.z < -7.4)) m.castShadow = false })

// soup bubbles, steam, dust, splash, sweat
const bubbles = []
for (let i = 0; i < 16; i++) bubbles.push(add(set, new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.broth, [0, 0, 0], [0, 0, 0], null, false))
const spr = (map, col, op, add_ = false) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, opacity: op, depthWrite: false, blending: add_ ? THREE.AdditiveBlending : THREE.NormalBlending }))
const steam = []; for (let i = 0; i < 80; i++) { const s = spr(i % 2 ? wispTex : steamTex, 0xf4e8da, 0.2); scene.add(s); steam.push(s) }
const dust = []; for (let i = 0; i < 90; i++) { const s = spr(softTex, 0xffd9a0, 0.7, true); scene.add(s); dust.push(s) }
const splash = []; for (let i = 0; i < 46; i++) { const s = add(scene, new THREE.SphereGeometry(1, 12, 10), M.broth, [0, 0, 0], [0, 0, 0], null, false); splash.push(s) }
const sweat = []; for (let i = 0; i < 8; i++) sweat.push(add(scene, new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0, clearcoat: 1, transparent: true, opacity: 0.8 }), [0, 0, 0], [0, 0, 0], [1, 1.4, 1], false))
// foreground pieces near the lens (out of focus)
const fg = new THREE.Group(); camera.add(fg)
const fgLeaves = []; for (let i = 0; i < 4; i++) fgLeaves.push(add(fg, leafGeo(0.9, 0.38, 0.3), M.leaf, [0, 0, 0], [0, 0, 0], null, false))
const fgPot = new THREE.Group(); fg.add(fgPot)   // a blurred herb pot at the frame edge for close-ups
for (let i = 0; i < 6; i++) add(fgPot, leafGeo(0.55, 0.26, 0.4), M.leaf, [0, 0, 0], [-0.3 + (i % 3) * 0.3, i * 1.05, (i - 2.5) * 0.28], null, false)
const fgSpoon = add(fg, capX(0.09, 3), M.wood, [0, 0, 0], [0, 0, 0], null, false)

// ---------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight(0xffe0bd, 0x2a1e16, 0.5); scene.add(hemi)
const key = new THREE.DirectionalLight(0xffcf98, 3.4); key.castShadow = true
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02
Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 70 })
scene.add(key, key.target)
const rim = new THREE.DirectionalLight(0x7fa6ff, 5.5); scene.add(rim, rim.target)
const fill = new THREE.DirectionalLight(0xffeedd, 0.45); scene.add(fill, fill.target)
const lampL = new THREE.PointLight(0xffc27a, 160, 34, 1.6); lampL.position.set(0.5, 15.8, -1.5); scene.add(lampL)
const burnerL = new THREE.PointLight(0xff6a1a, 50, 10, 2); burnerL.position.set(POT.x, 0.8, POT.z + 3.8); scene.add(burnerL)
const windowL = new THREE.DirectionalLight(0x9fb4ff, 0.6); windowL.position.set(12, 9, -6); scene.add(windowL)
const faceSpot = new THREE.SpotLight(0xffe2b8, 0, 20, 0.46, 0.8, 1.5); scene.add(faceSpot, faceSpot.target)
const steamGlow = new THREE.PointLight(0xffb070, 0, 9, 2); scene.add(steamGlow)

// One lighting plan for every shot: a hard warm key from high on one side, almost no fill, a strong cool rim from behind on
// the other side, a thin warm kicker, and a background that falls into the dark behind the actors.
function rigLights(focus, side = -1, mood = 'warm', over = false) {
  const camF = focus.clone().sub(camera.position), dist = camF.length(); camF.y = 0; camF.normalize()
  const right = V().crossVectors(camF, V(0, 1, 0)).normalize(), up = V(0, 1, 0), dark = mood === 'dark'
  key.position.copy(focus).addScaledVector(right, side * 9).addScaledVector(up, 8.5).addScaledVector(camF, -4.5); key.target.position.copy(focus)
  rim.position.copy(focus).addScaledVector(camF, 9).addScaledVector(right, -side * 7).addScaledVector(up, 5); rim.target.position.copy(focus)
  if (over) key.position.copy(focus).add(V(side * 6, 13, 4))
  fill.position.copy(focus).addScaledVector(camF, -8).addScaledVector(right, -side * 4); fill.target.position.copy(focus)
  key.intensity = dark ? 0.7 : over ? 2.3 : 3.9; hemi.intensity = dark ? 0.1 : 0.3; scene.environmentIntensity = dark ? 0.12 : 0.27
  rim.intensity = dark ? 6 : 3.2; rim.color.set(dark ? 0x5f86ff : 0x7fa6ff)
  lampL.intensity = dark ? 20 : over ? 45 : 110; fill.intensity = dark ? 0.08 : 0.28
  faceSpot.intensity = dark ? 150 : 0
  if (dark) { faceSpot.position.copy(focus).addScaledVector(right, side * 3.4).add(V(0, 4.5, 0)).addScaledVector(camF, -2.4); faceSpot.target.position.copy(focus) }
  // edge light in the skin shader (view space)
  const toView = (v) => v.normalize().transformDirection(camera.matrixWorldInverse)
  EDGE.uRimV.value.copy(toView(right.clone().multiplyScalar(-side).addScaledVector(up, 0.75).addScaledVector(camF, 0.35)))
  EDGE.uRimV2.value.copy(toView(right.clone().multiplyScalar(side).addScaledVector(up, 0.3).addScaledVector(camF, 0.35)))
  EDGE.uRimC.value.set(dark ? 0x6f98ff : 0x9cc0ff).multiplyScalar(dark ? 3.6 : 4.6); EDGE.uRimC2.value.set(0xffb066).multiplyScalar(dark ? 0.8 : 1.6)
  heroMats.forEach((m) => { m.envMapIntensity = m.userData.env * (dark ? 0.4 : 1) })
  scene.fog.near = dist + 3; scene.fog.far = dist + (dark ? 13 : 17)
}

// ---------------------------------------------------------------- timing helpers
const LINES = TL.lines, SHOTS = TL.shots
function talk(who, t) {
  for (const l of LINES) if (l.who === who && t >= l.start && t < l.start + l.dur + 0.05) {
    const f = (t - l.start) * 30, i = Math.floor(f), k = f - i
    const a = l.env[clamp(i, 0, l.env.length - 1)] || 0, b = l.env[clamp(i + 1, 0, l.env.length - 1)] || 0
    return clamp(lerp(a, b, k) * 1.1)
  }
  return 0
}

// ---------------------------------------------------------------- staging
const BASE = {
  spud: { pos: [0.8, 0.3, 1.0], rotY: -0.25 },
  rosie: { pos: [-0.75, 0.3, 0.45], rotY: 0.55 },
  tom: { pos: [-2.0, 0.3, -0.5], rotY: 0.5 },
  carl: { pos: [0.3, 0.3, -1.35], rotY: 0.2 },
}
const LAZY = { sit: 1, tiltX: -0.3, legs: [[-1.4, 0.18], [-1.4, 0.18]], arms: [[2.45, -0.35, 1.55, 0], [2.45, -0.35, 1.55, 0]], lidT: 0.45, smile: 0.5 }
const faceOf = (C) => C.eyes[0].g.getWorldPosition(V()).add(C.eyes[1].g.getWorldPosition(V())).multiplyScalar(0.5)

function cam(from, to, lookFrom, lookTo, k, fov = 35, shake = 0, t = 0) {
  const e = ease(k)
  camera.position.copy(lerpV(from, to, e))
  const L = lerpV(lookFrom, lookTo, e)
  const d = camera.position.distanceTo(L)
  camera.position.add(V(Math.sin(t * 1.3) * 0.006 * d, Math.sin(t * 1.7 + 1) * 0.005 * d, 0))
  if (shake) camera.position.add(V(Math.sin(t * 61) * shake, Math.sin(t * 53 + 2) * shake, 0))
  camera.fov = fov; camera.updateProjectionMatrix()
  camera.lookAt(L)
  return L
}

// every shot: sets characters, hands and a camera function that runs after the characters are posed
// (so close-ups can aim at the real face). returns { focus, side, mood, fg, over, ap }
const around = (c, off) => c.clone().add(off)
function stage(t) {
  let si = SHOTS.findIndex((s) => t >= s.start && t < s.end); if (si < 0) si = SHOTS.length - 1
  const S = SHOTS[si], u = t - S.start, d = S.end - S.start, k = u / d, id = S.id
  const P = { spud: { ...BASE.spud, ...LAZY }, rosie: { ...BASE.rosie, arms: [[0.8, 0.2, 1.9, 0], [0.8, 0.2, 1.9, 0]] }, tom: { ...BASE.tom }, carl: { ...BASE.carl } }
  let out = { side: -1, mood: 'warm', fg: null, hero: spud, ap: 1, over: false }
  let camFn = () => {}
  handL.root.visible = false; handR.root.visible = false; glint.visible = false
  peeler.visible = id === 8 || id === 9
  const spudTalk = talk('SPUD', t), rosieTalk = talk('ROSIE', t)
  P.spud.mouth = spudTalk; P.rosie.mouth = rosieTalk
  if (id > 3) P.carl.visible = false
  const closeUp = (C, from, to, fov = 35, shake = 0, aim = V(0, -0.05, 0)) => () => {
    const f = faceOf(C).add(aim); return cam(around(f, from), around(f, to), f, f, k, fov, shake, t)
  }

  if (id === 1) {
    P.spud.look = null; P.spud.brow = [[-0.25, 0.7 * ss(0.15, 0.4, u)], [0.15, 0]]; P.spud.skew = -0.12
    P.spud.tiltZ = Math.sin(u * 2) * 0.05; P.spud.lidT = [0.55, 0.45]; P.carl.visible = false
    camFn = closeUp(spud, V(0.55, 0.12, 3.75), V(0.42, 0.08, 3.05), 35, 0, V(0.1, -0.12, 0))
  } else if (id === 2) {
    const y = ss(0.25, 0.4, k) * (1 - ss(0.55, 0.7, k))
    P.spud.mouth = y; P.spud.lidT = 0.45 * (1 - y); P.spud.wide = 0.8
    P.spud.arms = [[lerp(2.45, 2.9, y), -0.35, lerp(1.55, 0.2, y), 0], [lerp(2.45, 2.9, y), -0.35, lerp(1.55, 0.2, y), 0]]
    P.spud.squash = 1 + y * 0.08
    P.rosie.brow = [0.3, 0.1]; P.rosie.tiltZ = Math.sin(u * 5) * 0.08; P.rosie.smile = -0.3
    P.tom.smile = 0.3; P.carl.look = V(POT.x, 4, POT.z); P.carl.brow = [-0.3, 0.4]; P.carl.smile = -0.3
    camFn = () => { P.rosie.look = P.tom.look = faceOf(spud); return cam(V(3.0, 0.75, 6.6), V(2.8, 1.9, 7.4), V(-1.1, 1.05, -1.2), V(-1.5, 2.2, -1.9), k, 40, 0, t) }
    out = { ...out, fg: 'spoon', ap: 1.7 }
  } else if (id === 3) {
    const down = ease(ss(0.0, 0.35, k)), up = ease(ss(0.42, 0.85, k))
    const grabAt = V(0.3, 1.75, -1.35)
    const g = lerpV(V(3.5, 7.5, 2.5), grabAt, down).add(V(-1.0, 6.0, 0.6).multiplyScalar(up))
    handR.place(g, V(-0.6, -0.55, -0.55), V(-0.3, 1, 0.2), lerp(0.25, 0.95, ss(0.33, 0.42, k)))
    if (k > 0.38) { const gw = handR.gripWorld(); P.carl.pos = [gw.x, gw.y - 1.6, gw.z]; P.carl.legs = [[Math.sin(u * 22) * 0.5, 0.2], [-Math.sin(u * 22) * 0.5, 0.2]]; P.carl.mouth = 0.8; P.carl.brow = [-0.4, 0.8]; P.carl.lidT = 1; P.carl.arms = [[2.6, 0.2, 0.4, 0], [2.6, 0.2, 0.4, 0]]; P.carl.look = camera.position }
    else { P.carl.look = g; P.carl.brow = [-0.4, 0.7]; P.carl.lidT = 1; P.carl.mouth = 0.3 }
    const jump = ss(0.3, 0.38, k) * (1 - ss(0.5, 0.62, k))
    for (const n of ['rosie', 'tom']) {
      P[n].lift = jump * 0.5; P[n].squash = 1 + jump * 0.2 - ss(0.62, 0.68, k) * (1 - ss(0.68, 0.78, k)) * 0.25
      P[n].look = k > 0.38 ? handR.gripWorld().add(V(0, -1.2, 0)) : g; P[n].mouth = 0.6 + jump * 0.4; P[n].brow = [-0.45, 0.8]; P[n].lidT = 1
      P[n].arms = [[2.2 + jump, 0.3, 0.6, 0], [2.2 + jump, 0.3, 0.6, 0]]
    }
    P.spud.lidT = [0.15, 0.0]; P.spud.mouth = 0
    camFn = () => cam(V(3.3, 1.1, 6.6), V(3.0, 1.7, 6.2), V(-0.3, 1.3, -0.6), V(-0.2, 1.9 + up * 0.5, -0.7), k, 40, 0, t)
    out = { ...out, side: -1, fg: 'leaf', hero: rosie, ap: 1.7 }
  } else if (id === 4) {
    const tk = ease(ss(0.12, 0.38, k)), land = ss(0.36, 0.42, k) * (1 - ss(0.42, 0.6, k))
    Object.assign(P.spud, { sit: 1 - tk, tiltX: lerp(-0.3, 0, tk), tuck: tk, lidT: lerp(0.5, 0, ss(0.1, 0.25, k)), lidB: 0.9, brow: [0.45 * tk, -0.4 * tk], mouth: 0, smile: -0.15 * tk, squash: 1 - land * 0.3 })
    P.spud.tiltZ = tk * Math.sin(t * 40) * 0.025; P.spud.rotY = -0.45
    camFn = closeUp(spud, V(0.6, 0.25, 3.8), V(0.5, 0.2, 3.2), 35, 0, V(0.32, -0.18, 0)); out.fg = 'herb'
  } else if (id === 5) {
    Object.assign(P.spud, { sit: 0, tuck: 1, tiltX: 0, lidT: 0, brow: [0.45, -0.4], mouth: 0, smile: -0.15 })
    Object.assign(P.rosie, { rotY: 0.95, tiltX: 0.22, tiltZ: -0.08 + Math.sin(u * 6) * 0.04, brow: [-0.45, 0.8], lidT: 1, leafLag: 0.15 })
    P.rosie.arms = [[0.9, 1.5, 0.1, 0], [0.6, 0.2, 2.0, 0.4]]
    P.rosie.lift = 0.08 * Math.abs(Math.sin(u * 7))
    camFn = () => { P.rosie.look = faceOf(spud); return closeUp(rosie, V(1.5, 0.15, 2.6), V(1.3, 0.12, 2.3), 35, 0, V(0.05, -0.15, 0))() }
    out = { ...out, side: -1, hero: rosie }
  } else if (id === 6) {
    const open = ss(0.12, 0.2, k) * (1 - ss(0.62, 0.68, k))
    Object.assign(P.spud, { sit: 0, tuck: 1, tiltX: 0, rotY: -0.3, lidT: [open, 0], brow: [[0.45 - open * 0.8, -0.4 + open * 1.0], [0.45, -0.4]], smile: 0.2 })
    P.spud.look = null
    camFn = closeUp(spud, V(0.35, 0.1, 3.3), V(0.28, 0.08, 2.75), 35, 0, V(0.1, -0.16, 0))
  } else if (id >= 7 && id <= 10) {
    // Spud sits on the cook's open left hand (palm up, coming from the left), so his face stays clear
    const SP = V(0.75, 0.3, 1.0), HELD = V(0.75, 3.3, 1.3), DIR = V(1, 0, 0.5), UP = V(0, -1, 0)
    let g, curl = 0.35, swing = 0, tilt = 0
    if (id === 7) {
      const inn = ease(ss(0, 0.28, k)), lift = ease(ss(0.4, 0.8, k))
      g = lerpV(V(-2.6, 0.66, 3.2), V(0.2, 0.66, 1.25), inn); g.lerp(HELD, lift); swing = lift
    } else if (id === 8 || id === 9) {
      g = HELD.clone().add(V(Math.sin(t * 1.4) * 0.05, Math.sin(t * 1.9) * 0.04, 0)); swing = 1
    } else {
      const mv = ease(ss(0.05, 0.42, k)); g = lerpV(HELD, V(POT.x + 0.3, 7.0, POT.z + 0.6), mv); swing = 1
      tilt = ss(0.86, 0.96, k)
    }
    const dir = DIR.clone().add(V(0, -tilt * 0.9, 0)), up = UP.clone().add(V(tilt * 0.8, 0, 0))
    handR.place(g, dir, up, curl, handR.palm, 0.09)
    const gw = handR.root.localToWorld(handR.palm.clone())
    // the hop onto the palm in shot 7
    const hop = id === 7 ? ss(0.28, 0.38, k) : 1
    const held = id > 7 || k > 0.28
    let drop = 0
    if (id === 10) drop = Math.pow(Math.max(0, u - d * 0.93), 2) * 16
    if (held) {
      const from = V(SP.x, 0.3, SP.z), on = gw.clone().add(V(0.05, -0.02, 0))
      const pp = from.clone().lerp(on, hop).add(V(0, Math.sin(hop * Math.PI) * 0.6, 0))
      if (id === 10) pp.add(V(tilt * 0.6, -drop, 0))
      P.spud = { ...P.spud, pos: pp.toArray(), rotY: -0.3, sit: 1, tiltX: 0, tuck: 1, lidT: 0, brow: [0.45, -0.4], mouth: 0, smile: -0.15, arms: null }
      P.spud.tiltZ = Math.sin(t * 2.5) * 0.05 * swing - tilt * 0.4
      P.spud.squash = 1 - (id === 7 ? ss(0.38, 0.42, k) * (1 - ss(0.42, 0.55, k)) * 0.3 : 0)
    } else Object.assign(P.spud, { pos: [SP.x, 0.3, SP.z], rotY: -0.45, sit: 0, tiltX: 0, tuck: 1, lidT: 0, brow: [0.45, -0.4], mouth: 0, smile: -0.15 })
    P.spud.legs = held ? [[-1.2 + Math.sin(t * 6) * 0.25, 0.15], [-1.2 - Math.sin(t * 6) * 0.25, 0.15]] : null
    if (id === 7) {
      P.spud.tuck = held ? lerp(1, 0.4, ss(0.45, 0.6, k)) : 1
      camFn = () => { const f = faceOf(spud); return cam(V(3.0, 1.1, 6.0), around(f, V(1.5, 0.7, 4.4)), V(0.55, 1.0, 0.8), around(f, V(0.12, -0.1, 0)), k, 40, 0, t) }
      out = { ...out, fg: 'spoon', ap: 1.4 }
    } else if (id === 8) {
      P.spud.tuck = 0.45; P.spud.lidT = [0.35, 0]; P.spud.look = blade.getWorldPosition(V())
      const sw = backOut(ss(0, 0.4, k))
      const tip = gw.clone().add(V(0.5, 1.0, 0.72))   // the end of the blade, right next to his face
      holdPeeler(tip.clone().add(V(1.6, 2.6, 0).multiplyScalar(1 - sw)), V(-0.3, -1, 0.05), V(0.3, 0.15, 1))
      glint.visible = true; const gk = ss(0.35, 0.55, k) * (1 - ss(0.62, 0.85, k)); glint.material.opacity = gk; glint.scale.setScalar(0.15 + gk * 0.9); glint.material.rotation = t * 2
      camFn = () => { const f = faceOf(spud), b = blade.getWorldPosition(V()), m = f.clone().add(V(0.26, 0.3, 0)); P.spud.look = b; return cam(around(m, V(0.7, 0.15, 7.0)), around(m, V(0.6, 0.1, 6.0)), m, m, k, 35, 0, t) }
      out = { ...out, side: 1, mood: 'dark', focus: 'blade' }
    } else if (id === 9) {
      const wave = Math.sin(u * 14)
      Object.assign(P.spud, { tuck: 0, lidT: 1, lidB: 1, brow: [-0.5, 0.9], mouth: Math.max(0.35, spudTalk), wide: 1.1, smile: -0.4 })
      P.spud.arms = [[2.3 + wave * 0.4, 0.4, 0.5, 0], [2.3 - wave * 0.4, 0.4, 0.5, 0]]
      P.spud.legs = [[Math.sin(t * 14) * 0.6, 0.2], [-Math.sin(t * 14) * 0.6, 0.2]]
      P.spud.look = null
      const tip = gw.clone().add(V(0.36, 0.95 - 0.08 * Math.sin(u * 9), 0.72))
      holdPeeler(tip, V(-0.3, -1, 0.05), V(0.3, 0.15, 1))
      camFn = closeUp(spud, V(0.6, 0.12, 4.3), V(0.5, 0.1, 3.5), 35, 0.012, V(0.08, -0.1, 0))
      out = { ...out, mood: 'dark' }
    } else {
      const rel = ss(0.1, 0.2, k) * (1 - ss(0.5, 0.56, k)), hor = ss(0.5, 0.56, k)
      Object.assign(P.spud, { tuck: 0, lidT: lerp(1, 0.6, rel), lidB: 1, brow: [lerp(-0.45, 0.15, rel), lerp(0.9, 0.2, rel) + hor * 0.25], mouth: rel > 0.5 ? 0 : 0.25 + hor * 0.6, smile: lerp(-0.3, 0.6, rel), wide: 1 - hor * 0.25 })
      P.spud.squash = 1 + hor * 0.08 * (1 - ss(0.56, 0.7, k))
      P.spud.arms = [[0.6, 0.3, 0.5, 0], [0.6, 0.3, 0.5, 0]]
      P.spud.look = hor > 0.5 ? null : V(POT.x, SOUP, POT.z)   // the twist: a look to the camera
      if (drop > 0) { P.spud.lidT = 1; P.spud.mouth = 0.9; P.spud.brow = [-0.5, 0.9] }
      camFn = () => {
        const f = faceOf(spud), whip = 1 - ease(ss(0, 0.1, k))
        const L = f.clone().add(V(0, -1.0, 0)); L.x += whip * 6; L.y -= whip * 2
        camera.position.copy(f).add(V(1.5, 2.0, 4.3)); camera.fov = 38; camera.updateProjectionMatrix(); camera.lookAt(L)
      }
      out = { ...out, ap: 1.3, over: true }
    }
    P.rosie.look = gw; P.tom.look = gw; P.rosie.brow = [-0.4, 0.7]; P.tom.brow = [-0.4, 0.7]; P.rosie.lidT = 1; P.tom.lidT = 1; P.rosie.mouth = Math.max(P.rosie.mouth, 0.4); P.tom.mouth = 0.4
  } else {
    // in the pot (11-13)
    const fall = id === 11 ? Math.max(0, 1 - u / 0.14) : 0
    const bob = Math.sin(t * 2.2) * 0.04
    Object.assign(P.spud, { pos: [POT.x + 0.3, SOUP - 0.38 + bob + fall * 1.6, POT.z + 0.5], rotY: 0.15, sit: 1, tiltX: -0.42, tuck: 0, lidT: 0.4, brow: [[-0.1, 0.3], [0.1, 0.1]], smile: 0.6, mouth: spudTalk })
    P.spud.arms = [[2.5, -0.4, 1.6, 0], [2.5, -0.4, 1.6, 0]]
    P.spud.legs = [[-1.5, 0.3], [-1.5, 0.3]]
    P.rosie.visible = id === 12; P.tom.visible = false
    out.over = true
    if (id === 11) {
      if (u < 0.3) { P.spud.lidT = 1; P.spud.brow = [-0.4, 0.8]; P.spud.mouth = 0.7 }
      camFn = () => { const f = faceOf(spud); return cam(around(f, V(2.0, 3.6, 4.4)), around(f, V(1.5, 2.9, 3.6)), around(f, V(0, -0.4, 0)), around(f, V(0, -0.3, 0)), k, 38, u < 0.25 ? 0.05 * (1 - u / 0.25) : 0, t) }
      out.ap = 1.2
    } else if (id === 12) {
      Object.assign(P.rosie, { pos: [POT.x - 0.3, RIM + 0.08, POT.z - POT_R + 0.05], rotY: 0.15, tiltX: 0.3, brow: [-0.45, 0.85], lidT: 1, mouth: rosieTalk, leafLag: 0.2 })
      P.rosie.arms = [[2.4 + Math.sin(u * 13) * 0.4, 0.6, 0.6, 0], [2.4 - Math.sin(u * 13) * 0.4, 0.6, 0.6, 0]]
      P.rosie.lift = 0.06 * Math.abs(Math.sin(u * 8))
      camFn = () => { P.rosie.look = faceOf(spud); return closeUp(rosie, V(0.6, 0.35, 2.9), V(0.5, 0.3, 2.55), 35, 0, V(0, -0.2, 0))() }
      out = { ...out, side: 1, hero: rosie }
    } else {
      P.spud.lidT = lerp(0.45, 0.05, ss(0.55, 0.8, k)); P.spud.brow = [[-0.2, 0.5], [0.1, 0.1]]; P.spud.skew = -0.12
      camFn = closeUp(spud, V(0.45, 1.25, 2.9), V(0.38, 1.05, 2.5), 35, 0, V(0, -0.1, 0))
    }
  }
  const poseAll = () => { for (const [n, C] of Object.entries(CHARS)) C.pose(P[n], t); scene.updateMatrixWorld(true) }
  poseAll(); camFn(); poseAll()
  out.focus = out.focus === 'blade' ? blade.getWorldPosition(V()).lerp(faceOf(spud), 0.5) : faceOf(out.hero)
  out.id = id; out.u = u; out.k = k
  return out
}

// ---------------------------------------------------------------- particles
function particles(t, st) {
  const pc = V(POT.x, SOUP, POT.z)
  const inPot = st.id >= 10, hero = st.focus.clone().project(camera), hd = st.focus.distanceTo(camera.position), q = V()
  steam.forEach((s, i) => {   // rises straight off the soup, curls and thins out; it never covers the face
    const sp = (inPot ? 0.26 : 0.16) + hash(i) * 0.12, ph = (t * sp + hash(i + 50)) % 1, a = hash(i + 9) * 6.28 + t * 0.15
    const r = Math.sqrt(hash(i + 3)) * (POT_R - 0.4)
    s.position.set(pc.x + Math.cos(a) * r + Math.sin(t * 0.7 + i + ph * 3) * ph * 0.7, SOUP + (inPot ? 0.35 + ph * 4.5 : 0.2 + ph * 9), pc.z + Math.sin(a) * r)
    const sc = inPot ? 0.7 + ph * 2.0 : 1.4 + ph * 5; s.scale.set(sc * (i % 2 ? 0.8 : 1), sc * (i % 2 ? 1.7 : 1), 1)
    s.material.rotation = i % 2 ? Math.sin(i + t * 0.6) * 0.3 : i + t * 0.1
    const dc = s.position.distanceTo(camera.position), near = clamp((dc - 1.2) / 2)
    q.copy(s.position).project(camera)
    const clear = dc < hd + 0.4 ? lerp(0.04, 1, ss(0.5, 1.2, Math.hypot(q.x - hero.x, (q.y - hero.y) * 1.5))) : 1
    s.material.opacity = Math.pow(Math.sin(Math.pow(ph, 0.6) * Math.PI), 1.2) * (st.id === 11 || st.id === 13 ? 0.24 : inPot ? 0.13 : 0.2) * near * clear
  })
  dust.forEach((s, i) => {
    const x = -9 + hash(i) * 18 + Math.sin(t * 0.3 + i) * 0.6, y = 0.6 + hash(i + 100) * 13 + Math.sin(t * 0.25 + i * 2) * 0.5, z = -5 + hash(i + 200) * 9
    s.position.set(x, y, z); const sc = 0.025 + hash(i + 300) * 0.05; s.scale.set(sc, sc, 1)
    s.material.opacity = (0.35 + 0.35 * Math.sin(t * 1.5 + i)) * (st.mood === 'dark' ? 0.4 : 1)
  })
  // the soup: moving surface, pieces that bob and tilt with it, bubbles that swell and pop into rings
  soupWaves(t, st)
  const sp = soupGeo.attributes.position
  for (let i = 0; i < sp.count; i++) sp.setY(i, soupH(sp.getX(i), sp.getZ(i), t))
  sp.needsUpdate = true; soupGeo.computeVertexNormals()
  floaters.forEach((f) => {
    const x = f.x + Math.sin(t * 0.5 + f.i) * 0.05, z = f.z + Math.cos(t * 0.43 + f.i * 2) * 0.05, h = soupH(x, z, t), e = 0.12
    f.g.position.set(POT.x + x, SOUP + h + 0.025, POT.z + z)
    f.g.rotation.set((soupH(x, z + e, t) - h) / e + Math.sin(t * 1.3 + f.i) * 0.09, f.a + Math.sin(t * 0.3 + f.i) * 0.25, -(soupH(x + e, z, t) - h) / e + Math.cos(t * 1.1 + f.i) * 0.09)
  })
  bubbles.forEach((b, i) => { const q = bubbleAt(i, t); b.position.set(POT.x + q.x, SOUP + soupH(q.x, q.z, t) - 0.01, POT.z + q.z); b.scale.setScalar(0.015 + Math.sin(Math.pow(q.ph, 1.5) * Math.PI * 0.6) * 0.13 * (q.ph < 0.96 ? 1 : 0)) })
  fairy.forEach((f, i) => f.material.color.setRGB(6, 3.3, 1.1).multiplyScalar((st.mood === 'dark' ? 0.45 : 1) * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7))))
  // splash when Spud lands (start of shot 11)
  const t11 = SHOTS[10].start, ts = t - t11 + 0.02
  splash.forEach((s, i) => {
    const vis = ts > 0 && ts < 1.3
    s.visible = vis; if (!vis) return
    const a = hash(i) * 6.28, sp = 1.5 + hash(i + 1) * 3.0, vy = 4 + hash(i + 2) * 5
    const y = SOUP + 0.1 + vy * ts - 9.8 * ts * ts
    if (y < SOUP) { s.visible = false; return }
    s.position.set(POT.x + 0.3 + Math.cos(a) * sp * ts, y, POT.z + 0.5 + Math.sin(a) * sp * ts)
    const sc = 0.05 + hash(i + 4) * 0.08; s.scale.set(sc, sc * 1.3, sc)
  })
  // sweat in shot 9
  sweat.forEach((s, i) => {
    s.visible = st.id === 9
    if (!s.visible) return
    const ph = (st.u * 1.6 + hash(i)) % 1, side = i % 2 ? 1 : -1
    const c = faceOf(spud)
    s.position.set(c.x + side * (0.35 + ph * 0.6), c.y + 0.3 + ph * 0.5 - ph * ph * 1.2, c.z + 0.1)
  })
  // a warm glow inside the steam in the pot shots
  steamGlow.intensity = st.id >= 10 ? 3 : 0; steamGlow.position.set(POT.x, SOUP + 1.2, POT.z + 1)
  // foreground pieces
  fg.visible = !!st.fg
  fgLeaves.forEach((l, i) => { l.visible = st.fg === 'leaf'; l.scale.setScalar(0.6); l.position.set(i < 2 ? -0.5 - i * 0.08 : 0.48 + (i - 2) * 0.1, -0.98 + (i % 2) * 0.08, -1.7); l.rotation.set(-1.2, 0.4 * i, (i < 2 ? -0.5 : 0.6) + Math.sin(st.u * 2 + i) * 0.05) })
  fgPot.visible = st.fg === 'herb'; fgPot.position.set(-0.36 * (st.side || 1) * -1, -0.62, -1.25); fgPot.rotation.set(0, 0, Math.sin(t * 1.4) * 0.04)
  fgSpoon.visible = st.fg === 'spoon'; fgSpoon.position.set(0.15, -1.05, -2.2); fgSpoon.rotation.set(0.2, 0.3, 0.15)
}

// ---------------------------------------------------------------- captions
const capEl = document.getElementById('cap')
let lastCap = null
function captions(t) {
  const c = TL.captions.find((c) => t >= c.start && t < c.end)
  if (!c) { capEl.innerHTML = ''; return }
  if (c !== lastCap) { capEl.innerHTML = c.words.map((w) => (w.key ? `<span class="k">${w.w}</span>` : w.w)).join(' '); lastCap = c }
  const a = t - c.start, s = a < 0.08 ? lerp(0.7, 1.08, a / 0.08) : a < 0.16 ? lerp(1.08, 1, (a - 0.08) / 0.08) : 1
  capEl.style.transform = `scale(${s.toFixed(3)})`
}

// ---------------------------------------------------------------- render
const fx = cinematic(renderer, scene, camera, { width: W, height: H })
{ // props share materials with the actors: give the props plain copies, so only the actors get the edge light
  const heroUse = new Set(), copy = new Map(); for (const C of Object.values(CHARS)) C.root.traverse((m) => m.material && heroUse.add(m.material))
  for (const o of [set, fg]) o.traverse((m) => { if (!heroUse.has(m.material)) return; if (!copy.has(m.material)) copy.set(m.material, m.material.clone()); m.material = copy.get(m.material) })
}
for (const C of Object.values(CHARS)) heroLook(C.root)
for (const H of [handR, handL]) heroLook(H.root, 0.6)
for (const f of floaters) heroLook(f.g, 0.9, false)
heroLook(soupM, 1.0, false); M.soup.envMap = soupEnv
blade.material = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, envMap: studioEnv, envMapIntensity: 1.1 })   // must gleam in the dark shot too
const gtao = fx.composer.passes.find((p) => p.constructor.name === 'GTAOPass')
for (const pass of [gtao, fx.bokeh]) {   // sprites have no real depth: keep them out of the shadow and lens-blur passes
  const orig = pass.render.bind(pass), sprites = [...steam, ...dust, glint]
  pass.render = (...a) => { const vis = sprites.map((s) => s.visible); sprites.forEach((s) => (s.visible = false)); orig(...a); sprites.forEach((s, i) => (s.visible = vis[i])) }
}
window.DBG = {}
window.render = (t) => {
  const st = stage(t)
  particles(t, st)
  rigLights(st.focus, st.side, st.mood, st.over)
  fx.setAperture(0.09 * (st.ap ?? 1))
  scene.updateMatrixWorld(true)
  window.DBG.hack?.()
  captions(t)
  fx.render(t, st.focus)
  return st.id
}
window.ready = true
Object.assign(window.DBG, { EDGE, heroMats, key, rim, fill, hemi, lampL, burnerL, windowL, steamGlow, faceSpot, scene, fx, renderer, M, set })
