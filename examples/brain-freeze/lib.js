// helpers: seeded numbers, canvas textures, rounded boxes, baking, instanced swarms
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js'
export { THREE, BGU }
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }
export const mix = (a, b, u) => a + (b - a) * u
export const eo = (u) => 1 - (1 - cl(u)) ** 3
export const back = (u) => { u = cl(u); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2 }

export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h, rng(o.seed || 5))
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16
  if (!o.data) t.colorSpace = THREE.SRGBColorSpace
  if (o.rep) t.repeat.set(...o.rep)
  return t
}
// same drawing, grey, for bump
export function grey(t, o = {}) {
  const s = t.image, c = document.createElement('canvas'); c.width = s.width; c.height = s.height
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.4)'; g.drawImage(s, 0, 0)
  const r = new THREE.CanvasTexture(c); r.wrapS = r.wrapT = THREE.RepeatWrapping; r.anisotropy = 8; r.repeat.copy(t.repeat); return r
}
export const speck = (g, w, h, r, n, a, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; g.fillRect(r() * w, r() * h, s * r() + 0.5, s * r() + 0.5) } }
export const M = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.55, ...o })
export const glow = (c, k = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: k, roughness: 0.5 })

// box uvs in metres, so textures keep their size
export function worldUV(g, s = 1) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    let u, v; if (ay > ax && ay > az) { u = p.getX(i); v = p.getZ(i) } else if (ax > az) { u = p.getZ(i); v = p.getY(i) } else { u = p.getX(i); v = p.getY(i) }
    uv[i * 2] = u * s; uv[i * 2 + 1] = v * s
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g
}
export const rboxG = (w, h, d, r = Math.min(w, h, d) * 0.12, s = 1, seg = 2) => worldUV(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) * 0.49)), s)
export function mesh(g, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent && parent.add(o); return o
}
export const rbox = (p, m, w, h, d, x, y, z, r, s) => mesh(rboxG(w, h, d, r, s), m, x, y, z, p)
export const cyl = (p, m, r0, r1, h, x, y, z, seg = 18) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, p)
export const ball = (p, m, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 24) => { const o = mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m, x, y, z, p); o.scale.set(sx, sy, sz); return o }
export const tube = (p, m, pts, r, seg = 24, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((a) => V3(...a)), closed), seg, r, 10, closed), m, 0, 0, 0, p)

// merge a static group into one mesh per material
export function bake(group) {
  group.updateMatrixWorld(true)
  const inv = group.matrixWorld.clone().invert(), by = new Map()
  group.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    const m = inv.clone().multiply(o.matrixWorld); g.applyMatrix4(m)
    if (m.determinant() < 0) { for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], s = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const q = a.array[(i + 1) * s + j]; a.array[(i + 1) * s + j] = a.array[(i + 2) * s + j]; a.array[(i + 2) * s + j] = q } } }
    g.morphAttributes = {}; g.clearGroups()
    if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g)
  })
  const out = new THREE.Group(); out.position.copy(group.position); out.quaternion.copy(group.quaternion); out.scale.copy(group.scale)
  for (const [m, gs] of by) mesh(BGU.mergeGeometries(gs), m, 0, 0, 0, out)
  return out
}
// a shape in the (z, y) plane pushed out along x, centred, with a soft bevel
const zyx = new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0))
export function extrudeX(shape, width, bevel = 0.08, warp) {
  let g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelSize: bevel * 0.8, bevelThickness: bevel, bevelSegments: 5, curveSegments: 18, steps: warp ? 6 : 1 })
  g.translate(0, 0, -(width - 2 * bevel) / 2); g.applyMatrix4(zyx)
  if (warp) { const p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); warp(v); p.setXYZ(i, v.x, v.y, v.z) } }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = BGU.mergeVertices(g, 1e-4)
  g = BGU.toCreasedNormals(g, 0.62); return worldUV(g)
}
export const plateG = (w, h, d, r) => { const s = new THREE.Shape(); const x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const b = d * 0.3; const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -(d - 2 * b) / 2); return g }
export class Swarm {
  constructor(scene, geo, mat, n) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = true; this.n = n; this.i = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color(); for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set(0xffffff)); scene.add(this.m) }
  reset() { this.i = 0 }
  add(x, y, z, s, rx = 0, ry = 0, rz = 0, color) {
    if (this.i >= this.n) return
    const o = this.o; o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.set(rx, ry, rz); o.updateMatrix(); this.m.setMatrixAt(this.i, o.matrix)
    if (color !== undefined) this.m.setColorAt(this.i, this.c.set(color)); this.i++
  }
  commit() { this.m.count = this.i; this.m.visible = this.i > 0; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true }
}
export const FONT = '"Arial Rounded MT Bold","Arial Black",sans-serif'
