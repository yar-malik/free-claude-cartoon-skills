// stage.js: ready-made pieces of a 2.5D set, so no place is ever empty. All take plain colours, all are deterministic.
//   import { sky, hills, clouds, house, tree, lamp, crate, bush, awning, bulbs, puddle, hash, ease, backOut } from './stage.js'
//   scene.add(sky('#2A1B5E', '#FF8E6B'))                    a gradient sky that surrounds the set (stars: 0-1, sun: [x, y, size, colour])
//   scene.add(hills('#4B3B7A', { z: -30 }))                 a soft row of hills (or skyline: true for far city blocks with lit windows)
//   const c = clouds('#FFD9C0', 6); scene.add(c); c.tick(t) puffy clouds that drift
//   scene.add(house({ w: 4, h: 6, color: '#C65B4A', lit: 0.6, shop: 'SOUP' }))   front at z = 0, windows, door or shop front with a sign
//   tree({ leaf: '#4FA35B' }) bush('#4FA35B') lamp({ on: true, light: true }) crate(0.6) awning(2, '#D8452E') bulbs([x,y,z], [x,y,z], 12) puddle(1.2)
// Everything stands on y = 0. tree() and bulbs() have .tick(t).
import * as THREE from 'three'
import { mat, sign, glow, box } from './textures.js'

export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
export const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
export const backOut = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k }
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()

export function sky(top = '#2A1B5E', bottom = '#FF8E6B', o = {}) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')
  const gr = g.createLinearGradient(0, 180, 0, 560); gr.addColorStop(0, top); gr.addColorStop(0.62, mix(top, bottom, 0.55)); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024)
  if (o.stars) for (let i = 0; i < 700; i++) { const y = hash(i * 3) ** 1.4 * 470, r = 0.6 + hash(i * 7) * 1.7; g.globalAlpha = o.stars * (1 - y / 520) * (0.4 + 0.6 * hash(i * 11)); g.fillStyle = '#FFF'; g.beginPath(); g.arc(hash(i) * 2048, y, r, 0, 7); g.fill() } g.globalAlpha = 1
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), new THREE.MeshBasicMaterial({ map: x, side: THREE.BackSide, fog: false, depthWrite: false })); s.rotation.y = Math.PI / 2
  const grp = new THREE.Group(); grp.add(s)
  if (o.sun) { const [sx, sy, size = 5, col = '#FFF1C2'] = o.sun; const q = new THREE.Mesh(new THREE.CircleGeometry(size, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.7), fog: false })); q.position.set(sx, sy, -70); grp.add(q) }
  return grp
}

export function hills(color = '#4B3B7A', o = {}) {
  const grp = new THREE.Group(), z = o.z ?? -30
  if (o.skyline) { for (let i = 0; i < 34; i++) { const h = 4 + hash(i * 5 + 1) * (o.h || 11), w = 2 + hash(i * 3) * 2.4, c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = mix(color, '#000000', hash(i) * 0.25); g.fillRect(0, 0, 128, 256)
      for (let y = 0; y < 14; y++) for (let k = 0; k < 6; k++) if (hash(i * 97 + y * 13 + k) < (o.lit ?? 0.35)) { g.fillStyle = hash(i + y * k) > 0.3 ? '#FFD98A' : '#9FD8FF'; g.fillRect(10 + k * 19, 10 + y * 17, 11, 9) }
      const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), new THREE.MeshStandardMaterial({ map: x, emissive: '#FFF', emissiveMap: x, emissiveIntensity: o.power ?? 0.6, roughness: 1 })); m.position.set((i - 17) * 2.5, h / 2 - 0.5, z - hash(i * 9) * 6); grp.add(m) } }
  else for (let k = 0; k < 3; k++) { const sh = new THREE.Shape(); sh.moveTo(-60, -6); for (let x = -60; x <= 60; x += 2) sh.lineTo(x, 2.6 - k * 0.8 + Math.sin(x * 0.13 + k * 2.1) * 1.5 + Math.sin(x * 0.31 + k) * 0.7); sh.lineTo(60, -6); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: mix(color, '#FFFFFF', 0.22 - k * 0.11), roughness: 1 })); m.position.z = z + k * 3; grp.add(m) }
  return grp
}

export function clouds(color = '#FFFFFF', n = 6, o = {}) {
  const grp = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 1, emissive: color, emissiveIntensity: 0.25 })
  for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 6; k++) { const r = 0.7 + hash(i * 7 + k) * 0.9; const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); b.position.set((k - 2.5) * 0.95, hash(i + k * 3) * 0.6, hash(k * 5 + i) * 0.7); b.scale.y = 0.72; c.add(b) } c.userData.x = (hash(i * 13) - 0.5) * 36; c.position.set(0, (o.y ?? 8) + hash(i * 17) * 6, (o.z ?? -22) - hash(i * 5) * 8); grp.add(c) }
  grp.tick = (t) => grp.children.forEach((c, i) => { c.position.x = ((c.userData.x + t * (0.25 + hash(i) * 0.3) + 20) % 40) - 20 }); grp.tick(0); return grp
}

export function house(o = {}) {
  const { w = 4, h = 6, d = 3, color = '#C65B4A', trim = '#F4E7CF', lit = 0.5, shop = null, kind = 'brick', seed = 1 } = o, grp = new THREE.Group()
  const body = box(w, h, d, mat(kind, { color, repeat: [w / 1.6, h / 2], seed }), 0.05); body.position.set(0, h / 2, -d / 2); grp.add(body)
  const T = mat('plaster', { color: trim, repeat: [1, 1] }); const cor = box(w + 0.35, 0.28, d + 0.35, T, 0.05); cor.position.set(0, h, -d / 2 + 0.05); grp.add(cor); const base = box(w + 0.12, 0.35, 0.3, T, 0.04); base.position.set(0, 0.17, 0); grp.add(base)
  const win = (x, y, on) => { const f = box(0.78, 1.08, 0.12, T, 0.03), gl = mesh(new THREE.PlaneGeometry(0.6, 0.9), on ? glow('#FFC877', 1.25) : new THREE.MeshStandardMaterial({ color: '#25304F', roughness: 0.12, metalness: 0.5 }), x, y, 0.075); gl.castShadow = false; f.position.set(x, y, 0); grp.add(f, gl)
    for (const [bw, bh] of [[0.05, 0.9], [0.6, 0.05]]) { const b = box(bw, bh, 0.05, T, 0.01); b.position.set(x, y, 0.1); grp.add(b) } const s = box(0.95, 0.09, 0.26, T, 0.02); s.position.set(x, y - 0.58, 0.08); grp.add(s)
    if (hash(x * 9 + y * 5 + seed) > 0.62) for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: ['#E8485C', '#4FA35B', '#FFC93C'][i % 3], roughness: 0.8 }), x - 0.3 + i * 0.15, y - 0.46, 0.17); grp.add(p) } }
  const n = Math.max(1, Math.floor(w / 1.35)), y0 = shop ? 3.7 : 1.7
  for (let r = 0; y0 + r * 1.75 < h - 0.6; r++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n); if (!shop && r === 0 && i === Math.floor(n / 2)) continue; win(x, y0 + r * 1.75, hash(seed * 31 + r * 7 + i * 3) < lit) }
  const door = (x) => { const f = box(1.05, 2.15, 0.14, T, 0.04); f.position.set(x, 1.07, 0.02); const dd = box(0.85, 2, 0.12, mat('wood', { color: o.door || '#2E6E63', repeat: [0.5, 1], planks: 4 }), 0.03); dd.position.set(x, 1, 0.07); const k = mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: '#FFD36B', metalness: 0.9, roughness: 0.25 }), x + 0.3, 1, 0.16); grp.add(f, dd, k) }
  if (shop) { const gl = mesh(new THREE.PlaneGeometry(w * 0.56, 1.5), glow(o.shopLight || '#FFC877', 1.05), -w * 0.16, 1.4, 0.09), fr = box(w * 0.6, 1.66, 0.12, mat('wood', { color: o.door || '#2E6E63', repeat: [1, 1] }), 0.03); fr.position.set(-w * 0.16, 1.4, 0.02); gl.castShadow = false; grp.add(fr, gl); door(w * 0.32)
    for (let i = 0; i < 6; i++) { const b = box(0.2, 0.2 + hash(i + seed) * 0.35, 0.2, new THREE.MeshStandardMaterial({ color: ['#E8485C', '#3E7CB1', '#FFC93C', '#4FA35B'][i % 4], roughness: 0.6 }), 0.04); b.position.set(-w * 0.16 + (i - 2.5) * w * 0.085, 0.82, 0.18); grp.add(b) }
    const s = mesh(new THREE.BoxGeometry(w * 0.86, 0.62, 0.12), sign(shop, { w: 1024, h: Math.round(1024 * 0.62 / (w * 0.86)), bg: o.signBg || '#1D2A4D', fg: o.signFg || '#FFE08A', glow: 0.35 }), 0, 3.06, 0.14); grp.add(s); const a = awning(w * 0.9, o.awn || '#D8452E'); a.position.set(0, 2.62, 0.1); grp.add(a) }
  else door(n > 1 ? (Math.floor(n / 2) - (n - 1) / 2) * (w / n) : 0)
  return grp
}

export function awning(w = 2, color = '#D8452E') { const grp = new THREE.Group(), n = Math.max(4, Math.round(w / 0.3)); for (let i = 0; i < n; i++) { const m = new THREE.MeshStandardMaterial({ color: i % 2 ? '#FFF6E5' : color, roughness: 0.85, side: THREE.DoubleSide }), q = w / n, b = box(q, 0.04, 0.95, m, 0.01); b.position.set((i - (n - 1) / 2) * q, -0.16, 0.45); b.rotation.x = 0.36; const c = mesh(new THREE.CylinderGeometry(q / 2, q / 2, 0.03, 18, 1, false, 0, Math.PI), m, (i - (n - 1) / 2) * q, -0.33, 0.9); c.rotation.set(Math.PI / 2, 0, -Math.PI / 2); grp.add(b, c) } return grp }

export function tree(o = {}) { const grp = new THREE.Group(), h = o.h || 2.2, top = new THREE.Group(); const tr = mesh(new THREE.CylinderGeometry(0.1, 0.18, h, 12), mat('wood', { color: '#7A5236', repeat: [1, 2] }), 0, h / 2, 0); top.position.y = h
  for (let i = 0; i < 9; i++) { const r = 0.55 + hash(i * 3 + (o.seed || 1)) * 0.4, b = mesh(new THREE.IcosahedronGeometry(r, 3), new THREE.MeshStandardMaterial({ color: mix(o.leaf || '#4FA35B', i % 2 ? '#FFF27A' : '#123A3A', hash(i) * 0.28), roughness: 0.95 }), Math.cos(i * 2.4) * 0.62 * (i ? 1 : 0), 0.25 + hash(i * 7) * 1.0, Math.sin(i * 2.4) * 0.5 * (i ? 1 : 0)); top.add(b) }
  grp.add(tr, top); grp.tick = (t) => { top.rotation.z = Math.sin(t * 1.3 + (o.seed || 1)) * 0.025 }; return grp }
export function bush(color = '#4FA35B', s = 0.5) { const grp = new THREE.Group(); for (let i = 0; i < 6; i++) grp.add(mesh(new THREE.IcosahedronGeometry(s * (0.6 + hash(i) * 0.4), 3), new THREE.MeshStandardMaterial({ color: mix(color, '#123A3A', hash(i * 3) * 0.3), roughness: 0.95 }), (i - 2.5) * s * 0.55, s * 0.45, hash(i * 9) * s * 0.4)); return grp }
export function lamp(o = {}) { const grp = new THREE.Group(), h = o.h || 3.2, I = new THREE.MeshStandardMaterial({ color: '#23273A', metalness: 0.7, roughness: 0.4 }); grp.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, h, 14), I, 0, h / 2, 0), mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.25, 16), I, 0, 0.12, 0), mesh(new THREE.ConeGeometry(0.3, 0.22, 16), I, 0, h + 0.46, 0)); const b = mesh(new THREE.SphereGeometry(0.2, 20, 14), glow(o.color || '#FFDFA8', o.on === false ? 0.1 : 3.4), 0, h + 0.2, 0); b.castShadow = false; grp.add(b); if (o.light) { const l = new THREE.PointLight(o.color || '#FFD9A0', o.power || 14, 9, 1.8); l.position.set(0, h + 0.1, 0.25); grp.add(l) } return grp }
export function crate(s = 0.6, color = '#B98348') { const grp = new THREE.Group(), m = mat('wood', { color, repeat: [0.6, 0.6], planks: 5 }), b = box(s, s, s, m, 0.02); b.position.y = s / 2; grp.add(b); for (const x of [-1, 1]) { const e = box(s * 0.13, s * 1.02, s * 1.04, m, 0.01); e.position.set(x * s * 0.45, s / 2, 0); grp.add(e) } return grp }
export function bulbs(a, b, n = 12, o = {}) { const grp = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = [], sag = o.sag ?? 0.5; for (let i = 0; i <= 24; i++) { const k = i / 24, p = A.clone().lerp(B, k); p.y -= Math.sin(k * Math.PI) * sag; pts.push(p) } const cu = new THREE.CatmullRomCurve3(pts); grp.add(mesh(new THREE.TubeGeometry(cu, 40, 0.012, 6), new THREE.MeshStandardMaterial({ color: '#1A1A26' }))); const col = o.colors || ['#FFD27A', '#FF7A6B', '#7AD8FF', '#9BE07A'], bs = []; for (let i = 0; i < n; i++) { const p = cu.getPoint((i + 0.5) / n), m = mesh(new THREE.SphereGeometry(0.065, 14, 10), glow(col[i % col.length], 2.4), p.x, p.y - 0.07, p.z); m.castShadow = false; bs.push(m); grp.add(m) } grp.tick = (t) => bs.forEach((m, i) => { m.material.emissiveIntensity = 1.9 + 1.1 * Math.sin(t * 3 + i * 1.7) }); return grp }
export function puddle(r = 1, color = '#2A3355') { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.55 })); m.rotation.x = -Math.PI / 2; m.scale.y = 0.55; m.position.y = 0.012; m.receiveShadow = true; return m }
