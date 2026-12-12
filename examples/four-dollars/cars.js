import { THREE, V3, cl, ss, tex, speck, M, mesh, rbox, ball, cyl, tube, rboxG, extrudeX, glow, bake, FONT } from './lib.js'
import { mango } from './people.js'
const rubber = M({ color: 0x17161b, roughness: 0.85 }), chrome = M({ color: 0xdfe4ee, metalness: 1, roughness: 0.16 }), black = M({ color: 0x121118, roughness: 0.5, clearcoat: 0.4 }), gold = M({ color: 0xffb52e, metalness: 1, roughness: 0.25 })
const leather = M({ color: 0xb3263a, roughness: 0.5, clearcoat: 0.3, bumpScale: 1.5, bumpMap: tex(256, 256, (g, w, h, r) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 6000, 0.35, 4); g.strokeStyle = '#111'; g.lineWidth = 5; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() } }, { data: true, rep: [2, 2] }) })
const paintBump = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 4000, 0.1, 2) }, { data: true, rep: [3, 3] })
const paint = (c) => M({ color: c, roughness: 0.34, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, bumpMap: paintBump, bumpScale: 0.12 })
const headL = glow(0xfff0c0, 2.2), tailL = glow(0xff1830, 2.2)
const glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.05, roughness: 0.05, envMapIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false })
const tint = M({ color: 0x1a1c33, roughness: 0.08, metalness: 0.3, clearcoat: 1 })
const FZ = 1.85, RZ = -1.85, WR = 0.42, AR = 0.5
const mix2 = (a, b, u) => a + (b - a) * u
const warp = (v) => { v.x *= 1 - 0.13 * ss(1.7, 2.85, Math.abs(v.z)) - 0.07 * ss(0.55, 1.15, v.y) }
function profile(open) {
  const s = new THREE.Shape(); s.moveTo(2.72, 0.32); s.quadraticCurveTo(2.9, 0.5, 2.78, 0.76); s.quadraticCurveTo(2.6, 0.92, 2.1, 1.0); s.quadraticCurveTo(1.6, 1.07, 1.0, 1.1)
  if (open) { s.lineTo(0.86, 0.46); s.lineTo(-1.46, 0.46); s.lineTo(-1.55, 1.1) } else s.lineTo(-1.5, 1.12)
  s.quadraticCurveTo(-2.2, 1.2, -2.62, 1.1); s.quadraticCurveTo(-2.86, 0.9, -2.72, 0.4); s.lineTo(RZ - AR, 0.32)
  s.absarc(RZ, 0.42, AR, Math.PI, 0, true); s.lineTo(FZ - AR, 0.32); s.absarc(FZ, 0.42, AR, Math.PI, 0, true); s.closePath(); return s
}
function wheel() {
  const g = new THREE.Group(), pr = [[0.25, -0.16], [0.36, -0.17], [0.41, -0.13], [0.42, 0], [0.41, 0.13], [0.36, 0.17], [0.25, 0.16]].map((p) => new THREE.Vector2(...p)); const t = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(24), 40), rubber, 0, 0, 0, g); t.rotation.z = Math.PI / 2
  for (let i = 0; i < 26; i++) { const q = i / 26 * 6.283, o = rbox(g, rubber, 0.24, 0.03, 0.045, 0, Math.cos(q) * 0.415, Math.sin(q) * 0.415, 0.008); o.rotation.x = q }
  const d = cyl(g, black, 0.26, 0.26, 0.2, 0, 0, 0, 30); d.rotation.z = Math.PI / 2
  for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.265, 0.025, 10, 40), chrome, s * 0.13, 0, 0, g); r.rotation.y = Math.PI / 2; for (let i = 0; i < 5; i++) { const o = rbox(g, chrome, 0.04, 0.24, 0.07, s * 0.125, Math.cos(i * 1.2566) * 0.13, Math.sin(i * 1.2566) * 0.13, 0.015); o.rotation.x = i * 1.2566 } ball(g, gold, 0.055, s * 0.15, 0, 0, 0.6, 1, 1) }
  return bake(g)
}
const wproto = wheel()
const label = (txt, bg, fg, w = 512, h = 128, f = 0.7) => M({ roughness: 0.4, clearcoat: 1, map: tex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `bold ${h * f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h * 0.54, w * 0.92) }) })
const checker = M({ roughness: 0.4, clearcoat: 1, map: tex(512, 64, (g, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#14131a' : '#fff6e0'; g.fillRect(x * 32, y * 32, 32, 32) } }) })
export function car({ color = 0xffc800, type = 'hero' } = {}) {
  const root = new THREE.Group(), st = new THREE.Group(), open = type === 'hero', P = paint(color), cop = type === 'cop'
  mesh(extrudeX(profile(open), 2.3, 0.13, warp), P, 0, 0, 0, st); rbox(st, black, 1.7, 0.3, 5.0, 0, 0.48, 0, 0.1); rbox(st, black, 1.9, 0.1, 2.5, 0, 0.2, 0, 0.04); for (const x of [-0.4, 0.4]) { const q = cyl(st, chrome, 0.06, 0.06, 4.6, x, 0.17, -0.3, 14); q.rotation.x = Math.PI / 2 } rbox(st, chrome, 0.7, 0.14, 0.9, 0, 0.2, -1.2, 0.06)
  // nose: grille, bumper, lights
  rbox(st, black, 1.2, 0.22, 0.14, 0, 0.6, 2.93, 0.06); for (let i = 0; i < 9; i++) rbox(st, chrome, 0.03, 0.15, 0.05, (i - 4) * 0.125, 0.6, 2.995, 0.01); rbox(st, black, 2.02, 0.09, 0.34, 0, 0.25, 2.84, 0.04); rbox(st, black, 2.0, 0.14, 0.25, 0, 0.35, -2.84, 0.05)
  for (const s of [-1, 1]) {
    const h = ball(st, chrome, 0.235, s * 0.76, 0.76, 2.81, 1.1, 0.85, 0.6); ball(st, headL, 0.195, s * 0.76, 0.76, 2.87, 1.08, 0.83, 0.5); rbox(st, tailL, 0.5, 0.11, 0.08, s * 0.64, 0.88, -2.93, 0.04); rbox(st, chrome, 0.56, 0.16, 0.05, s * 0.64, 0.88, -2.9, 0.04)
    for (const z of [FZ, RZ]) { const a = mesh(new THREE.TorusGeometry(AR + 0.015, 0.05, 10, 30, Math.PI), type === 'hero' ? black : P, s * 1.1, 0.42, z, st); a.rotation.y = Math.PI / 2 }
    rbox(st, black, 0.1, 0.1, 2.4, s * 1.13, 0.32, 0, 0.04); const m = new THREE.Group(); m.position.set(s * 1.2, 1.2, 0.78); st.add(m); ball(m, P, 0.12, 0, 0, 0, 1, 0.75, 0.7); rbox(m, chrome, 0.17, 0.1, 0.02, 0, 0, -0.08, 0.01); rbox(m, black, 0.14, 0.04, 0.04, -s * 0.09, -0.07, 0, 0.01)
    rbox(st, chrome, 0.025, 0.035, 0.2, s * 1.145, 0.88, -0.1, 0.012)
  }
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.17), label(cop ? 'MB-07' : type === 'hero' ? 'FA5T' : 'MNGO', '#fff3d6', '#1d2a6b', 256, 88)); pl.position.set(0, 0.62, -2.96); pl.rotation.y = Math.PI; st.add(pl); const pf = pl.clone(); pf.position.set(0, 0.38, 3.0); pf.rotation.y = 0; st.add(pf)
  let glass = null, bar = null, wheelRim = null
  if (open) {
    for (const s of [-1, 1]) { // doors
      const d = new THREE.Shape(); d.moveTo(-1.62, 0.34); d.lineTo(1.1, 0.34); d.lineTo(1.06, 1.06); d.quadraticCurveTo(0, 0.98, -0.9, 1.02); d.quadraticCurveTo(-1.4, 1.06, -1.6, 1.1); d.closePath()
      const o = mesh(extrudeX(d, 0.16, 0.06), P, s * 1.04, 0, 0, st); o.rotation.z = s * 0.05
      const ck = rbox(st, checker, 0.012, 0.15, 2.3, s * 1.133, 0.63, -0.12, 0.004, 1); { const uv = ck.geometry.attributes.uv, p = ck.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) / 2.3 + 0.5, p.getY(i) / 0.15 + 0.5) }
      rbox(st, black, 0.012, 0.6, 0.014, s * 1.122, 0.7, 0.92, 0.004); rbox(st, black, 0.012, 0.6, 0.014, s * 1.122, 0.7, -0.62, 0.004)
      const ex = cyl(st, chrome, 0.07, 0.07, 0.2, s * 0.5, 0.36, -2.95, 20); ex.rotation.x = Math.PI / 2; const e2 = cyl(st, chrome, 0.07, 0.07, 0.2, s * 0.32, 0.36, -2.95, 20); e2.rotation.x = Math.PI / 2
      for (const [A, B, C0, D] of [[[1.0, 1.1], [1.6, 1.07], [2.1, 1.0], [2.78, 0.78]], [[-1.6, 1.12], [-2.2, 1.2], [-2.5, 1.14], [-2.62, 1.1]]]) { const c = new THREE.CatmullRomCurve3([A, B, C0, [mix2(C0[0], D[0], 0.6), mix2(C0[1], D[1], 0.42)], D].map((p) => V3(p[0], p[1]))), up = [], dn = []; for (let i = 0; i <= 24; i++) { const p = c.getPoint(i / 24), t = c.getTangent(i / 24), k = Math.sign(t.x), n = [-t.y * k, t.x * k]; up.push(new THREE.Vector2(p.x + n[0] * 0.122, p.y + n[1] * 0.122)); dn.push(new THREE.Vector2(p.x + n[0] * 0.07, p.y + n[1] * 0.07)) } mesh(extrudeX(new THREE.Shape([...up, ...dn.reverse()]), 0.22, 0.004), black, s * 0.19, 0, 0, st) } rbox(st, black, 0.06, 0.36, 0.2, s * 0.7, 1.3, -2.42, 0.02)
    }
    const wg = rbox(st, P, 2.3, 0.07, 0.5, 0, 1.5, -2.5, 0.03); wg.rotation.x = 0.16; for (const s of [-1, 1]) rbox(st, black, 0.05, 0.3, 0.58, s * 1.15, 1.48, -2.5, 0.02)
    const sc = rbox(st, P, 0.46, 0.2, 0.62, 0, 1.22, 1.42, 0.07); rbox(st, black, 0.36, 0.1, 0.05, 0, 1.24, 1.725, 0.02)
    rbox(st, leather, 2.0, 0.22, 0.28, 0, 1.0, 0.82, 0.09); rbox(st, black, 1.9, 0.12, 0.2, 0, 0.9, 0.72, 0.05); for (let i = 0; i < 3; i++) { const q = cyl(st, chrome, 0.07, 0.07, 0.04, 0.3 + i * 0.18, 1.02, 0.67, 20); q.rotation.x = Math.PI / 2 }
    for (const x of [0.5, -0.5]) { rbox(st, leather, 0.72, 0.16, 0.6, x, 0.55, 0.05, 0.07); const b = rbox(st, leather, 0.72, 0.66, 0.17, x, 0.86, -0.33, 0.08); b.rotation.x = -0.14 }
    rbox(st, leather, 1.9, 0.16, 0.5, 0, 0.55, -1.08, 0.07); const b = rbox(st, leather, 1.9, 0.62, 0.16, 0, 0.84, -1.42, 0.07); b.rotation.x = -0.12
    const wf = [[-0.98, 1.1, 0.98], [-0.9, 1.31, 0.82], [0, 1.36, 0.84], [0.9, 1.31, 0.82], [0.98, 1.1, 0.98]]; tube(root, chrome, wf, 0.03, 50)
    glass = new THREE.Group(); const gs = new THREE.PlaneGeometry(1.85, 0.52, 12, 1); { const p = gs.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) > 0 ? 1 : 0; p.setXYZ(i, x * (y ? 0.93 : 1.02), 1.1 + y * (0.21 + 0.05 * (1 - (x / 0.92) ** 2)), 0.98 - y * 0.15) } gs.computeVertexNormals() } const gm = new THREE.Mesh(gs, glassM); glass.add(gm); root.add(glass)
    wheelRim = new THREE.Group(); wheelRim.position.set(0.5, 1.2, 0.52); wheelRim.rotation.x = -0.45; root.add(wheelRim); mesh(new THREE.TorusGeometry(0.19, 0.026, 12, 36), black, 0, 0, 0, wheelRim); for (let i = 0; i < 3; i++) { const o = rbox(wheelRim, chrome, 0.03, 0.18, 0.02, Math.sin(i * 2.094) * 0.09, Math.cos(i * 2.094) * 0.09, 0, 0.008); o.rotation.z = -i * 2.094 } ball(wheelRim, gold, 0.05, 0, 0, 0, 1, 1, 0.5)
  } else {
    const cb = new THREE.Shape(); cb.moveTo(1.1, 1.05); cb.quadraticCurveTo(0.6, 1.66, 0.35, 1.7); cb.quadraticCurveTo(-0.6, 1.78, -1.15, 1.66); cb.quadraticCurveTo(-1.6, 1.4, -1.85, 1.1); cb.closePath(); mesh(extrudeX(cb, 1.86, 0.14, (v) => { v.x *= 1 - 0.14 * ss(1.05, 1.75, v.y) }), tint, 0, 0, 0, st)
    const rf = rbox(st, P, 1.62, 0.12, 1.75, 0, 1.75, -0.4, 0.055); rf.rotation.x = -0.02; for (const s of [-1, 1]) { tube(st, P, [[s * 0.92, 1.1, 1.02], [s * 0.84, 1.5, 0.66], [s * 0.78, 1.72, 0.38]], 0.05); tube(st, P, [[s * 0.93, 1.1, -0.35], [s * 0.8, 1.72, -0.4]], 0.05); tube(st, P, [[s * 0.92, 1.12, -1.78], [s * 0.84, 1.45, -1.5], [s * 0.78, 1.7, -1.12]], 0.06) }
    if (cop) {
      const navy = paint(0x1e3c9a); for (const s of [-1, 1]) { const o = rbox(st, navy, 0.03, 0.56, 2.2, s * 1.125, 0.68, -0.15, 0.012); const l = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3), label('BAY PATROL', '#1e3c9a', '#ffffff', 768, 154)); l.position.set(s * 1.146, 0.68, -0.15); l.rotation.y = s * Math.PI / 2; st.add(l) }
      rbox(st, navy, 1.3, 0.02, 1.2, 0, 1.06, 1.75, 0.008).rotation.x = 0.09; const bd = new THREE.Group(); bd.position.set(0, 1.09, 1.85); bd.rotation.x = -Math.PI / 2 + 0.09; st.add(bd); mango(bd, 0.3)
      rbox(st, chrome, 1.3, 0.05, 0.26, 0, 1.83, -0.35, 0.02); bar = [new THREE.MeshStandardMaterial({ color: 0x500010, emissive: 0xff1030, roughness: 0.2 }), new THREE.MeshStandardMaterial({ color: 0x001050, emissive: 0x1a50ff, roughness: 0.2 })]; bar.forEach((m, i) => rbox(root, m, 0.56, 0.17, 0.24, (i ? -1 : 1) * 0.32, 1.93, -0.35, 0.07)); rbox(st, black, 1.0, 0.36, 0.08, 0, 0.5, 2.95, 0.03)
    } else if (type === 'board') { const q = rbox(st, M({ color: 0xff7a59, roughness: 0.3, clearcoat: 1 }), 0.5, 0.06, 2.3, 0.2, 1.9, -0.4, 0.03) }
  }
  const body = new THREE.Group(); body.add(bake(st)); for (const ch of [...root.children]) body.add(ch); root.add(body)
  const wh = []; for (const z of [FZ, RZ]) for (const s of [-1, 1]) { const w = new THREE.Group(), sp = wproto.clone(); w.position.set(s * 1.0, WR, z); w.add(sp); root.add(w); wh.push({ w, sp, f: z > 0 }) }
  const C = { root, body, glass, rim: wheelRim }
  C.put = (x, y, z, yaw = 0, o = {}) => { root.position.set(x, y, z); root.rotation.set(o.pitch || 0, yaw, o.roll || 0, 'YXZ'); body.position.y = o.bob || 0; body.rotation.set(o.bp || 0, 0, o.br || 0); for (const q of wh) { q.sp.rotation.x = (o.dist || 0) / WR; q.w.rotation.y = q.f ? o.steer || 0 : 0 } if (wheelRim) wheelRim.rotation.z = -(o.steer || 0) * 3 }
  C.flash = (t) => { if (bar) { const k = Math.floor(t / 0.134) % 2; bar[0].emissiveIntensity = k ? 4 : 0.3; bar[1].emissiveIntensity = k ? 0.3 : 5; C.k = k } }
  return C
}
