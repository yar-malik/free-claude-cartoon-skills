// textures.js: real-looking materials drawn in code (no downloads). Colour + bump + roughness from the same drawing, so
// the light catches every joint and scratch.
//   import { mat, sign, glow, box } from './textures.js'
//   mat('tile', { color: '#E9E4D6', line: '#8C8778', repeat: [4, 2], size: [8, 4] })   // repeat = copies over the surface
// kinds: tile brick concrete plaster wood metal asphalt grass sand fabric rust water. All take { color, repeat, seed, dirt, rough, metal }.
//   box(w, h, d, material, r)         a rounded box mesh (casts + receives shadows); never use plain sharp boxes up close
//   sign(text, { bg, fg, w, h })      a material with your text on it (a shop sign, a poster, a screen)
//   shaft(color, rTop, rBottom, h, power)   a soft visible beam of light (a lamp cone, sun through a window); put its top at the lamp
//   dust(n, [w, h, d], size, color)         floating dust; call .tick(t) every frame
//   glow(color, power)                a lamp / neon / screen material that blooms
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const S = 1024, cache = new Map()
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const cv = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d', { willReadFrequently: true })] }
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()

// tileable soft noise
function clouds(R, cells) {
  const n = cells, v = Array.from({ length: n * n }, R), f = (x) => x * x * (3 - 2 * x)
  return (px, py) => { const x = px / S * n, y = py / S * n, i = Math.floor(x), j = Math.floor(y), a = f(x - i), b = f(y - j), g = (p, q) => v[((q + n) % n) * n + (p + n) % n]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b }
}
function build(kind, o) {
  const R = rng((o.seed || 7) * 7919 + kind.length * 131), [c, g] = cv(), [bc, b] = cv(), col = o.color, line = o.line || mix(col, '#000000', 0.5)
  g.fillStyle = col; g.fillRect(0, 0, S, S); b.fillStyle = '#808080'; b.fillRect(0, 0, S, S)
  const cellsOf = (nx, ny, gap, stagger) => {
    g.fillStyle = line; g.fillRect(0, 0, S, S); b.fillStyle = '#303030'; b.fillRect(0, 0, S, S)
    const w = S / nx, h = S / ny
    for (let y = 0; y < ny; y++) for (let x = -1; x <= nx; x++) { const ox = stagger && y % 2 ? w / 2 : 0, px = x * w + ox + gap / 2, py = y * h + gap / 2, id = ((x + nx) % nx) * 31 + y * 17, q = ((Math.sin(id * 12.9) * 43758.5) % 1 + 1) % 1
      g.fillStyle = mix(col, q > 0.5 ? '#FFFFFF' : '#1A1208', Math.abs(q - 0.5) * (o.vary ?? 0.28)); g.beginPath(); g.roundRect(px, py, w - gap, h - gap, gap * 0.7); g.fill()
      const gr = b.createLinearGradient(0, py, 0, py + h); gr.addColorStop(0, '#E8E8E8'); gr.addColorStop(0.15, '#C4C4C4'); gr.addColorStop(0.85, '#BDBDBD'); gr.addColorStop(1, '#909090'); b.fillStyle = gr; b.beginPath(); b.roundRect(px, py, w - gap, h - gap, gap * 0.7); b.fill() }
  }
  let grain = 14, big = 26, bump = 26, rough = 0.75, metal = 0
  if (kind === 'tile') { cellsOf(o.nx || 8, o.ny || 8, 9, o.stagger); grain = 5; big = 20; bump = 5; rough = 0.28 }
  else if (kind === 'brick') { cellsOf(4, 10, 14, true); grain = 26; bump = 70; rough = 0.85 }
  else if (kind === 'wood') {
    const n = o.planks || 6, h = S / n; b.fillStyle = '#B0B0B0'; b.fillRect(0, 0, S, S)
    for (let i = 0; i < n; i++) { g.fillStyle = mix(col, R() > 0.5 ? '#FFFFFF' : '#1E0E04', R() * 0.22); g.fillRect(0, i * h, S, h)
      for (let k = 0; k < 34; k++) { const y0 = i * h + R() * h, A = 2 + R() * 7, ph = R() * 6, dark = R() > 0.35; for (const [q, st] of [[g, dark ? 'rgba(40,18,4,.28)' : 'rgba(255,225,180,.16)'], [b, dark ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.12)']]) { q.strokeStyle = st; q.lineWidth = 1 + R() * 3.5; q.beginPath(); for (let x = 0; x <= S; x += 32) q.lineTo(x, y0 + Math.sin(x / S * Math.PI * 4 + ph) * A); q.stroke() } }
      g.fillStyle = 'rgba(15,7,2,.85)'; g.fillRect(0, i * h, S, 7); b.fillStyle = '#101010'; b.fillRect(0, i * h, S, 9)
      const jx = R() * S; g.fillRect(jx, i * h, 6, h); b.fillRect(jx, i * h, 7, h); for (const s of [-24, 28]) for (const yy of [0.25, 0.75]) { g.beginPath(); g.arc(jx + s, i * h + h * yy, 5, 0, 7); g.fill() } }
    grain = 10; bump = 30; rough = 0.62 }
  else if (kind === 'metal' || kind === 'rust') { for (let i = 0; i < 900; i++) { const y = R() * S; g.strokeStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.09})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(R() * S - 200, y); g.lineTo(R() * S + 300, y); g.stroke() }
    if (o.panels) { const n = o.panels; g.strokeStyle = 'rgba(0,0,0,.55)'; b.strokeStyle = '#202020'; for (let i = 0; i <= n; i++) for (const q of [g, b]) { q.lineWidth = 8; q.strokeRect(i * S / n, -20, S / n, S + 40) } for (let i = 0; i < n; i++) for (let y = 40; y < S; y += 118) for (const s of [26, S / n - 26]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(i * S / n + s, y + 3, 9, 0, 7); g.fill(); g.fillStyle = mix(col, '#FFFFFF', 0.35); g.beginPath(); g.arc(i * S / n + s, y, 8, 0, 7); g.fill(); b.fillStyle = '#FFF'; b.beginPath(); b.arc(i * S / n + s, y, 8, 0, 7); b.fill() } }
    grain = 7; big = kind === 'rust' ? 70 : 22; bump = 14; rough = kind === 'rust' ? 0.8 : 0.36; metal = kind === 'rust' ? 0.3 : 0.75 }
  else if (kind === 'asphalt') { grain = 46; bump = 60; big = 30; rough = 0.9 }
  else if (kind === 'sand') { grain = 30; bump = 40; big = 34; rough = 0.95; for (let i = 0; i < 40; i++) { const y = i * S / 40; b.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.2)'; b.lineWidth = 12; b.beginPath(); for (let x = 0; x <= S; x += 32) b.lineTo(x, y + Math.sin(x / S * Math.PI * 4 + i) * 9); b.stroke() } }
  else if (kind === 'grass') { b.fillStyle = '#404040'; b.fillRect(0, 0, S, S); for (let i = 0; i < 15000; i++) { const x = R() * S, y = R() * S, L = 8 + R() * 20, a = -Math.PI / 2 + (R() - 0.5) * 1.5, q = R(); g.strokeStyle = mix(col, q > 0.5 ? '#E9F27A' : '#0B2A10', Math.abs(q - 0.5) * 0.9); b.strokeStyle = `rgba(255,255,255,${0.2 + q * 0.5})`; for (const k of [g, b]) { k.lineWidth = 2 + q * 2; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); k.stroke() } } grain = 8; bump = 30; rough = 0.9 }
  else if (kind === 'fabric') { for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) { const u = (x / 8 + y / 8) % 2; g.fillStyle = u ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)'; g.fillRect(x, y, 8, 8); b.fillStyle = u ? '#B5B5B5' : '#5A5A5A'; b.fillRect(x, y, 7, 7) } grain = 8; bump = 8; rough = 0.95 }
  else if (kind === 'water') { rough = 0.08; metal = 0.1; grain = 2; bump = 0; big = 40; for (let i = 0; i < 700; i++) { const x = R() * S, y = R() * S, w = 30 + R() * 110; for (const dx of [0, -S]) { b.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},.14)`; b.beginPath(); b.ellipse(x + dx, y, w, 6 + R() * 9, 0, 0, 7); b.fill() } } }
  else { // concrete, plaster
    grain = kind === 'plaster' ? 9 : 22; big = kind === 'plaster' ? 18 : 42; bump = kind === 'plaster' ? 22 : 40; rough = 0.88
    if (kind === 'concrete') for (let i = 0; i < 7; i++) { let x = R() * S, y = R() * S, a = R() * 7; g.strokeStyle = 'rgba(20,16,12,.4)'; b.strokeStyle = '#202020'; for (const q of [g, b]) { q.lineWidth = 2.5; q.beginPath(); q.moveTo(x, y) } for (let k = 0; k < 12; k++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); b.lineTo(x, y) } g.stroke(); b.stroke() } }
  // dirt clouds + grain on the colour, grain on the bump
  const id = g.getImageData(0, 0, S, S), bd = b.getImageData(0, 0, S, S), D = id.data, B = bd.data, n1 = clouds(R, 5), n2 = clouds(R, 18), dirt = (o.dirt ?? 1) * big
  const rc = cv(), rd = rc[1].createImageData(S, S), RD = rd.data
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { const q = (n1(x, y) * 0.65 + n2(x, y) * 0.35 - 0.55) * 2 * dirt, r = (R() - 0.5), e = q + r * grain
    D[i] += e; D[i + 1] += e * 0.98; D[i + 2] += e * 0.92
    const h = B[i] + r * bump + q * 0.5; B[i] = B[i + 1] = B[i + 2] = h
    const ro = 255 * Math.min(1, Math.max(0.04, (o.rough ?? rough) + (-q / 255) * 1.6 + (B[i] < 90 ? 0.25 : 0) + r * 0.06)); RD[i] = RD[i + 1] = RD[i + 2] = ro; RD[i + 3] = 255 }
  g.putImageData(id, 0, 0); b.putImageData(bd, 0, 0); rc[1].putImageData(rd, 0, 0)
  return { c, bc, rc: rc[0], metal: o.metal ?? metal }
}
export function mat(kind, o = {}) {
  o = { color: '#B8B2A5', repeat: [1, 1], ...o }
  const key = kind + JSON.stringify({ ...o, repeat: 0, extra: 0 }); if (!cache.has(key)) cache.set(key, build(kind, o))
  const q = cache.get(key), T = (c, srgb) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...o.repeat); x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x }
  return new THREE.MeshStandardMaterial({ map: T(q.c, true), bumpMap: T(q.bc), bumpScale: o.bump ?? 2.2, roughnessMap: T(q.rc), roughness: 1, metalness: q.metal, ...(o.extra || {}) })
}
export const glow = (color, power = 3) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: power, roughness: 0.4 })
export function box(w, h, d, material, r) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r ?? Math.min(w, h, d) * 0.08), material); m.castShadow = m.receiveShadow = true; return m }
export function sign(text, o = {}) {
  const w = o.w || 1024, h = o.h || 256, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')
  g.fillStyle = o.bg || '#14213D'; g.fillRect(0, 0, w, h); if (o.border !== false) { g.strokeStyle = o.fg || '#FFF'; g.lineWidth = h * 0.035; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12) }
  const lines = String(text).split('\n'); let fs = h / lines.length * 0.66; const font = o.font || '"Arial Black", "Helvetica Neue", Arial, sans-serif'; g.font = `900 ${fs}px ${font}`
  const widest = Math.max(...lines.map((l) => g.measureText(l).width)); if (widest > w * 0.86) { fs *= w * 0.86 / widest; g.font = `900 ${fs}px ${font}` }
  g.fillStyle = o.fg || '#FFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.12))
  if (o.draw) o.draw(g, w, h)
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8
  return new THREE.MeshStandardMaterial({ map: x, roughness: 0.5, ...(o.glow ? { emissive: '#fff', emissiveMap: x, emissiveIntensity: o.glow } : {}) })
}

export function shaft(color = '#FFE2B0', rTop = 0.15, rBottom = 1.4, h = 4, power = 0.35) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, h, 48, 1, true); geo.translate(0, -h / 2, 0)
  const m = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, p: { value: power } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform vec3 c; uniform float p; varying vec2 vUv; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(c, e * p * pow(vUv.y, 1.4)); }' })
  return new THREE.Mesh(geo, m)
}
export function dust(n = 120, size3 = [6, 4, 6], size = 0.03, color = '#FFE9C0') {
  const R = rng(4242), pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [R(), R(), R(), R()]), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const [c, g] = cv(); c.width = c.height = 64; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }))
  pts.tick = (t) => { seed.forEach(([a, b, d, e], i) => { pos[i * 3] = ((a + t * 0.012 * (e - 0.5)) % 1 - 0.5) * size3[0] + Math.sin(t * 0.7 + a * 40) * 0.08; pos[i * 3 + 1] = ((b - t * 0.02 * (0.4 + e) + 10) % 1) * size3[1]; pos[i * 3 + 2] = (d - 0.5) * size3[2] }); geo.attributes.position.needsUpdate = true }
  pts.frustumCulled = false; pts.tick(0); return pts
}
