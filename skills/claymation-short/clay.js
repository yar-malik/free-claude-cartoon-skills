// clay.js: the claymation toolkit for a Three.js Short (claymation-short skill).
// Fingerprinted, lumpy, slightly mottled modelling clay, stepped 12 fps time and the per-pose "boil".
// Deterministic: no Math.random(), the same t gives the same frame.
//
//   import * as C from './clay.js'
//   const mat = C.clay('#D2643A')                      // clay material (fingerprints, sheen, mottling)
//   const body = C.lumpy(new THREE.SphereGeometry(1, 64, 48), { amp: 0.03, seed: 1 })
//   const T = C.stepT(t)        // time snapped to 12 poses per second: animate EVERYTHING with T, never with t
//   C.boil(t)                   // call once per frame: shifts the fingerprints a hair per pose (hand-touched clay)
//   C.jitter(obj, t, seed)      // tiny per-pose wobble of an object's position/rotation (call AFTER posing it)
import * as THREE from 'three'

export const FPS_POSE = 12
export const pose = (t) => Math.floor(t * FPS_POSE + 1e-6)          // pose index
export const stepT = (t) => pose(t) / FPS_POSE                      // stepped time
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) } // 0..1
export const hs = (n) => hash(n) * 2 - 1                            // -1..1

// smooth 3D value noise
function h3(x, y, z, s) { return hash(x * 157 + y * 113 + z * 71 + s * 19.19) }
export function noise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const f = (v) => v * v * (3 - 2 * v), u = f(x - xi), v = f(y - yi), w = f(z - zi)
  const L = (a, b, k) => a + (b - a) * k
  const c = (dx, dy, dz) => h3(xi + dx, yi + dy, zi + dz, s)
  return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v),
           L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w) * 2 - 1
}

// ---- textures (drawn once, shared) ----
let _bump = null
// Grey bump map: fingerprint whorls, thumb smudges, tool scrapes and tiny pits. Also used as roughness map.
export function fingerprintTexture(size = 1024) {
  if (_bump) return _bump
  const cv = document.createElement('canvas'); cv.width = cv.height = size
  const g = cv.getContext('2d')
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size)
  // soft low-frequency dents (thumb presses)
  for (let i = 0; i < 70; i++) {
    const x = hash(i + 1) * size, y = hash(i + 2.3) * size, r = 30 + hash(i + 5.1) * 90
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    const d = hash(i + 7) > 0.5 ? 255 : 0
    gr.addColorStop(0, `rgba(${d},${d},${d},0.10)`); gr.addColorStop(1, `rgba(${d},${d},${d},0)`)
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      g.save(); g.translate(ox, oy); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore()
    }
  }
  // fingerprints: wobbly concentric ellipses
  for (let i = 0; i < 130; i++) {
    const x = hash(i * 3.7 + 11) * size, y = hash(i * 5.3 + 2) * size
    const rx = 12 + hash(i + 40) * 14, ry = rx * (1.25 + hash(i + 41) * 0.4), rot = hash(i + 42) * Math.PI
    const rings = 5 + Math.floor(hash(i + 43) * 5)
    const a0 = hash(i + 44) * 6.28, a1 = a0 + 2 + hash(i + 45) * 3   // only part of each print is pressed in
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      g.save(); g.translate(x + ox, y + oy); g.rotate(rot)
      for (let k = 1; k <= rings; k++) {
        const f = k / rings
        g.strokeStyle = k % 2 ? 'rgba(40,40,40,0.13)' : 'rgba(220,220,220,0.10)'
        g.lineWidth = 1.2
        g.beginPath()
        for (let a = a0; a <= a1; a += 0.15) {
          const wob = 1 + 0.08 * Math.sin(a * 3 + i + k * 0.7)
          const px = Math.cos(a) * rx * f * wob, py = Math.sin(a) * ry * f * wob
          a === a0 ? g.moveTo(px, py) : g.lineTo(px, py)
        }
        if (hash(i * 9 + k) > 0.3) g.stroke()   // broken prints, not perfect rings
      }
      g.restore()
    }
  }
  // tool scrapes / smoothing strokes
  for (let i = 0; i < 90; i++) {
    const x = hash(i + 200) * size, y = hash(i + 201) * size, len = 20 + hash(i + 202) * 70, a = hash(i + 203) * 6.28
    g.strokeStyle = hash(i + 204) > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)'
    g.lineWidth = 2 + hash(i + 205) * 5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * len * 0.5, y + Math.sin(a + 0.5) * len * 0.5,
      x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke()
  }
  // pits and specks
  for (let i = 0; i < 1400; i++) {
    const x = hash(i + 900) * size, y = hash(i + 901) * size
    g.fillStyle = hash(i + 902) > 0.4 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.2)'
    g.beginPath(); g.arc(x, y, 0.6 + hash(i + 903) * 1.6, 0, 7); g.fill()
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8
  _bump = tex
  return tex
}

// Colour map: the base clay colour, mottled (kneaded pigment, slightly uneven), with darker specks of dust.
export function mottleTexture(hex, seed = 0, size = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size
  const g = cv.getContext('2d'), base = new THREE.Color(hex)
  g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, size, size)
  for (let i = 0; i < 60; i++) {
    const x = hash(seed * 31 + i) * size, y = hash(seed * 17 + i + 0.5) * size, r = 20 + hash(seed + i * 3) * 80
    const c = base.clone().offsetHSL(hs(seed + i) * 0.012, hs(seed + i + 9) * 0.03, hs(seed + i + 4) * 0.025)
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},0.35)`)
    gr.addColorStop(1, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},0)`)
    g.fillStyle = gr; g.fillRect(0, 0, size, size)
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(40,25,15,${0.15 + hash(seed + i * 7) * 0.25})`
    g.beginPath(); g.arc(hash(seed + i * 1.3) * size, hash(seed + i * 2.1) * size, 0.5 + hash(seed + i) * 1.2, 0, 7); g.fill()
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const _mats = []
// Modelling-clay material. repeat = how many fingerprint tiles over the UVs (bigger objects: bigger repeat).
export function clay(hex, o = {}) {
  const bump = fingerprintTexture().clone()          // shares the image, own repeat/offset
  const map = mottleTexture(hex, o.seed ?? (parseInt(String(hex).replace('#', ''), 16) % 97))
  const rep = o.repeat ?? 1.5
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map, roughness: o.roughness ?? 0.74, roughnessMap: bump,
    bumpMap: bump, bumpScale: o.bump ?? 1.8,
    clearcoat: o.clearcoat ?? 0.06, clearcoatRoughness: 0.8,
    sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.5),
  })
  map.repeat.set(rep, rep); bump.repeat.set(rep * 1.6, rep * 1.6); bump.needsUpdate = true
  _mats.push(m)
  return m
}

// Glossy bead eye: black sphere + white catch-light. Returns a Group; radius r.
export function beadEye(r = 0.12) {
  const g = new THREE.Group()
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x070707, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }))
  const spark = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }))
  spark.position.set(-r * 0.35, r * 0.4, r * 0.82)
  ball.castShadow = true
  g.add(ball, spark)
  return g
}

// Push vertices along their normals with seeded noise: hand-made lumps. Seam-safe normals.
export function lumpy(geo, { amp = 0.045, freq = 2.6, seed = 0, flatBottom = null, dents = 0 } = {}) {
  // dents: number of thumb presses (shallow round hollows) pushed into the surface
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(), nn = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i)
    const d = amp * (noise3(v.x * freq, v.y * freq, v.z * freq, seed) + 0.5 * noise3(v.x * freq * 2.3, v.y * freq * 2.3, v.z * freq * 2.3, seed + 5))
    let dd = 0
    for (let j = 0; j < dents; j++) {               // thumb presses: shallow hollows at seeded spots
      const c = new THREE.Vector3(hs(seed * 7 + j), hs(seed * 7 + j + 0.5), hs(seed * 7 + j + 0.9)).normalize()
      const q = v.clone().normalize(), dot = q.dot(c)
      if (dot > 0.93) { const u = (dot - 0.93) / 0.07; dd -= amp * 1.3 * u * u * (3 - 2 * u) }
    }
    v.addScaledVector(nn, d + dd)
    if (flatBottom !== null && v.y < flatBottom) v.y = flatBottom + (v.y - flatBottom) * 0.15  // squashed on the table
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  // average normals of vertices that share a position (UV seams), so no seam line shows
  const key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`
  const sum = new Map(), N = geo.attributes.normal
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(k, s) }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)); v.set(s[0], s[1], s[2]).normalize(); N.setXYZ(i, v.x, v.y, v.z) }
  N.needsUpdate = true
  return geo
}

// Clay mesh helper: lumpy geometry + clay material, casts and receives shadows.
export function blob(geo, mat, o = {}) {
  const m = new THREE.Mesh(lumpy(geo, o), mat)
  m.castShadow = m.receiveShadow = true
  return m
}

// Per-pose boil: the fingerprints shift a hair every pose, like the clay was touched between frames.
export function boil(t) {
  const k = pose(t)
  for (const m of _mats) {
    m.bumpMap.offset.set(hash(k * 1.7) * 0.004, hash(k * 2.9) * 0.004)
    m.map.offset.set(hash(k * 3.1) * 0.003, hash(k * 4.3) * 0.003)
  }
}

// Tiny per-pose wobble of an object (an animator's hand is never perfectly repeatable). Call after posing.
export function jitter(obj, t, seed = 0, amount = 1) {
  const k = pose(t) + seed * 1000
  obj.position.x += hs(k + 0.1) * 0.006 * amount
  obj.position.y += hs(k + 0.2) * 0.004 * amount
  obj.rotation.z += hs(k + 0.3) * 0.006 * amount
  obj.rotation.y += hs(k + 0.4) * 0.008 * amount
}

// Squash & stretch keeping volume: s > 1 stretches up, s < 1 squashes.
export function squash(obj, s) { const w = 1 / Math.sqrt(s); obj.scale.set(w, s, w) }

// Eased keyframe helper on stepped time: key(T, [[t0, v0], [t1, v1], ...]) with ease in-out.
export function key(T, ks) {
  if (T <= ks[0][0]) return ks[0][1]
  for (let i = 1; i < ks.length; i++) if (T <= ks[i][0]) {
    const [a, va] = ks[i - 1], [b, vb] = ks[i], u = (T - a) / (b - a), e = u * u * (3 - 2 * u)
    return va + (vb - va) * e
  }
  return ks[ks.length - 1][1]
}

// Painted-cardboard texture (backdrops): a base gradient, brush strokes, and card fibre specks.
export function paintedCard(top, bottom, o = {}) {
  const W = o.w ?? 1024, H = o.h ?? 1024
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  // o.mid: where the bottom colour starts (0..1). The camera usually sees only the middle of a tall backdrop,
  // so keep the top colour most of the way down, or the sky turns into a grey blend.
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(o.mid ?? 0.6, top); gr.addColorStop(1, bottom)
  g.fillStyle = gr; g.fillRect(0, 0, W, H)
  // brush strokes: few and faint, light AND dark, or they stack up and wash the paint out to grey
  for (let i = 0; i < 260; i++) {
    const x = hash(i + 3000) * W, y = hash(i + 3001) * H, l = 30 + hash(i + 3002) * 90
    g.strokeStyle = hash(i + 3003) > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,20,40,0.05)'
    g.lineWidth = 3 + hash(i + 3004) * 8; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + hs(i + 3005) * 8); g.stroke()
  }
  o.paint?.(g, W, H)
  for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(70,50,30,0.12)'; g.fillRect(hash(i + 5000) * W, hash(i + 5001) * H, 1.2, 1.2) }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
