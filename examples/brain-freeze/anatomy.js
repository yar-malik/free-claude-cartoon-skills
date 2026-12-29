// anatomy.js: the "look inside" kit for 3D explainer Shorts (free-claude-cartoon-skills). Everything is code, nothing is downloaded.
//   const X = xray(P); X.set(k)            glass head: k 0 = normal, 0..1 = a glowing scan line runs down the head, 1 = all glass
//   P.head.add(brain({ r: 0.26 }))         a folded, shiny brain. brain().mood(open, look) gives it a small face that talks
//   const v = vessel(points, { r: 0.05 }); v.set(t, width, speed)   a blood vessel you can squeeze and swell, red cells flow inside
//   const n = nerve(points); n.set(t, power)                         a nerve with a signal running along it
//   const u = tunnel({ r: 1 }); u.set(t, squeeze)                    you are INSIDE a vessel / throat / ear, camera on the z axis
//   tissue({ color, wet, veins })          the material for anything soft and wet: tongue, palate, stomach, skin from very close
//   cells(60, { r }) .set(t)               drifting red cells,   studio({ top, bottom }) a smooth colour backdrop, softboxEnv(renderer)
//   tag('PALATE', '#ffd23f')               a small label with a line, for the ONE part that needs a name
// Every set(t) is exact: the same t always gives the same picture.
import { THREE, V3, cl, mix, ss, hash, rng, tex } from './lib.js'

const NOISE = `
float hx(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nx(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hx(i),hx(i+vec3(1,0,0)),f.x),mix(hx(i+vec3(0,1,0)),hx(i+vec3(1,1,0)),f.x),f.y),mix(mix(hx(i+vec3(0,0,1)),hx(i+vec3(1,0,1)),f.x),mix(hx(i+vec3(0,1,1)),hx(i+vec3(1,1,1)),f.x),f.y),f.z); }
float veinH(vec3 p){ p += .7*vec3(nx(p*1.7),nx(p*1.7+9.),nx(p*1.7+21.)); float a = 1.-abs(2.*nx(p)-1.), b = 1.-abs(2.*nx(p*2.3+5.)-1.); return max(smoothstep(.93,.995,a), .7*smoothstep(.94,.995,b)); }
`
// ---------------------------------------------------------------- wet, living surface
// size: how big the detail is (bigger number = finer), rim: colour of the light that shines through the edges
export function tissue(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xe8707a, roughness: o.rough ?? 0.38, clearcoat: o.wet ?? 1, clearcoatRoughness: 0.12, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 0.8 })
  const u = m.userData.u = { uSize: { value: o.size ?? 9 }, uBump: { value: o.bump ?? 0.012 }, uVein: { value: o.veins ?? 0.5 }, uVC: { value: new THREE.Color(o.veinColor ?? 0x9c1f3a) }, uRim: { value: new THREE.Color(o.rim ?? 0xff8a70) }, uRimI: { value: o.rimPower ?? 0.55 },
    uTint: { value: new THREE.Color(0xffffff) }, uTintK: { value: 0 }, uGlow: { value: new THREE.Color(0) } }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'varying vec3 vOB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOB = position;')
    s.fragmentShader = 'uniform mat4 modelViewMatrix; varying vec3 vOB; uniform float uSize,uBump,uVein,uRimI,uTintK; uniform vec3 uVC,uRim,uTint,uGlow;' + NOISE + `float hgT(vec3 p){ return nx(p*uSize)*.7 + nx(p*uSize*2.7)*.3 + .35*veinH(p*uSize*.33); }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float a = nx(vOB*uSize*.4+3.), v = veinH(vOB*uSize*.33); diffuseColor.rgb *= mix(.78, 1.16, a); diffuseColor.rgb = mix(diffuseColor.rgb, uVC, v*uVein); diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTintK); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = .04/uSize, h0 = hgT(vOB); vec3 g = (vec3(hgT(vOB+vec3(e,0,0)),hgT(vOB+vec3(0,e,0)),hgT(vOB+vec3(0,0,e)))-h0)/e; float fade = 1.-smoothstep(.25,.9,length(fwidth(vOB))*uSize);
          g = mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz))*g*uBump*fade; normal = normalize(normal-(g-dot(g,normal)*normal)); }`)
      .replace('#include <opaque_fragment>', `{ float f = 1.-abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight += uRim*uRimI*f*f*f + uGlow; }\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'tissue'
  m.cold = (k) => { u.uTint.value.set(0x9fd8ff); u.uTintK.value = 0.75 * cl(k) }      // frozen
  m.hot = (k) => { u.uGlow.value.set(0xff2a12).multiplyScalar(0.55 * cl(k)) }           // sore, swollen, angry
  return m
}

// ---------------------------------------------------------------- glass (x-ray) skin
const ghostM = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
  uniforms: { uC: { value: new THREE.Color(o.color ?? 0x6fd6ff) }, uLine: { value: new THREE.Color(o.line ?? 0xbff4ff) }, uY: { value: 1e3 }, uI: { value: o.power ?? 1 }, uOn: { value: 0 } },
  vertexShader: 'varying vec3 vN,vV; varying float vY; void main(){ vec4 w = modelMatrix*vec4(position,1.); vY = w.y; vec4 q = viewMatrix*w; vN = normalize(normalMatrix*normal); vV = -q.xyz; gl_Position = projectionMatrix*q; }',
  fragmentShader: `varying vec3 vN,vV; varying float vY; uniform vec3 uC,uLine; uniform float uY,uI,uOn;
    void main(){ if (vY < uY) discard; float f = 1.-clamp(dot(normalize(vN),normalize(vV)),0.,1.);
      vec3 c = uC*(.035 + .3*pow(f,1.6) + 1.25*pow(f,4.5))*uI; float d = vY-uY; c += uLine*uOn*1.6*exp(-d*d*2600.);
      gl_FragColor = vec4(c,1.); }` })
// P = a person from people.js. Eyes, brows and mouth stay solid, so the glass head can still act.
export function xray(P, o = {}) {
  const g = ghostM(o), plane = new THREE.Plane(V3(0, -1, 0), 1e3), solids = [], ghosts = [], keep = new Set()
  for (const q of P.eyes) { q.g.traverse((m) => keep.add(m)); q.bg.traverse((m) => keep.add(m)) }
  for (const k in P.mouth) keep.add(P.mouth[k])
  P.head.traverse((m) => { if (m.isMesh && !keep.has(m) && !(o.keep || []).includes(m)) solids.push(m) })
  const tufts = new Set(P.tufts || [])
  for (const m of solids) {
    m.material = m.material.clone(); m.material.onBeforeCompile = m.material.onBeforeCompile || (() => {}); m.material.clippingPlanes = [plane]; m.material.clipShadows = false
    if (!tufts.has(m)) { const c = new THREE.Mesh(m.geometry, g); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); c.userData.fx = true; c.renderOrder = 5; c.visible = false; m.parent.add(c); ghosts.push(c) }
  }
  const top = V3(), bot = V3(), tp = V3()
  return { plane, ghost: g, set(k) {
    k = cl(k); P.root.updateMatrixWorld(true); P.head.localToWorld(top.set(0, 0.95, 0)); P.head.localToWorld(bot.set(0, -0.5, 0))
    const y = mix(top.y, bot.y, k); plane.constant = k <= 0 ? 1e3 : y; g.uniforms.uY.value = k >= 1 ? -1e3 : y; g.uniforms.uOn.value = k > 0 && k < 1 ? 1 : 0
    for (const m of solids) { m.visible = k < 1; if (tufts.has(m)) { m.visible = k < 1 && m.getWorldPosition(tp).y < y + 0.12; m.userData.fx = k > 0 } }
    for (const c of ghosts) c.visible = k > 0
  } }
}

// ---------------------------------------------------------------- brain
export function brain(o = {}) {
  const r = o.r ?? 0.26, root = new THREE.Group(), m = o.material || tissue({ color: o.color ?? 0xf59aa4, size: 26 * (0.26 / r), bump: 0.004, veins: 0.25, rim: 0xffb090, rough: 0.34 })
  // folds: thin dark valleys along a warped noise, the same maths on the CPU so the shape is real geometry
  const n3 = (() => { const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
    return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c)
      const l = (p, q, t) => p + (q - p) * t
      return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c) } })()
  const fold = (x, y, z, f) => { const w = 0.55, a = n3(x * f * .5 + 7, y * f * .5, z * f * .5) * w * 4, b = n3(x * f * .5, y * f * .5 + 13, z * f * .5) * w * 4, q = Math.abs(2 * n3(x * f + a, y * f + b, z * f + a * .6) - 1); return ss(0, 0.32, q) }   // 0 in a valley, 1 on a ridge
  const half = (s) => {
    const g = new THREE.SphereGeometry(1, 260, 190), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = fold(x + s * 9, y, z, 4.3), k = 0.9 + 0.11 * f
      const flat = y < -0.25 ? 0.72 : 1; p.setXYZ(i, x * k * 0.54 * r, (y < -0.25 ? -0.25 + (y + 0.25) * flat : y) * k * 0.8 * r, z * k * 1.12 * r) }
    g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.position.x = s * r * 0.37; q.castShadow = q.receiveShadow = true; return q
  }
  root.add(half(-1), half(1))
  if (o.stem !== false) { const cg = new THREE.SphereGeometry(1, 90, 60), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.05 * Math.sin(y * 34); p.setXYZ(i, p.getX(i) * k * r * 0.62, y * k * r * 0.34, p.getZ(i) * k * r * 0.42) } cg.computeVertexNormals()
    const ce = new THREE.Mesh(cg, m); ce.position.set(0, -r * 0.66, -r * 0.62); root.add(ce)
    const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, -r * .4, -r * .1), V3(0, -r * .95, -r * .24), V3(0, -r * 1.75, -r * .38)]), 30, r * 0.17, 20), m); root.add(st) }
  // a small face on the front, for the moments the brain has something to say (hidden until mood() is called)
  const face = new THREE.Group(); face.position.set(0, r * 0.05, r * 1.1); face.visible = false; root.add(face)
  const W = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1 }), B = new THREE.MeshPhysicalMaterial({ color: 0x140a12, roughness: 0.2, clearcoat: 1 }), G = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const sp = new THREE.SphereGeometry(1, 32, 24), add = (mat, x, y, z, sx, sy, sz, par = face) => { const q = new THREE.Mesh(sp, mat); q.position.set(x * r, y * r, z * r); q.scale.set(sx * r, sy * r, sz * r); par.add(q); return q }
  const pu = [], br = []; for (const s of [-1, 1]) { add(W, s * .34, .2, 0, .25, .29, .2); const p = new THREE.Group(); face.add(p); add(B, 0, 0, 0, .125, .15, .08, p); add(G, -.04, .06, .065, .035, .035, .03, p); pu.push([p, s]); br.push([add(B, s * .34, .56, .12, .2, .045, .06), s]) }
  const mo = add(B, 0, -.3, .1, .2, .1, .08)
  root.mood = (open = 0, look = [0, 0], brow = 0, on = true) => { face.visible = on; for (const [p, s] of pu) p.position.set((s * .34 + look[0] * .1) * r, (.2 + look[1] * .12) * r, .15 * r); for (const [q, s] of br) { q.rotation.z = s * -brow * .5; q.position.y = (.56 - brow * .04) * r } mo.scale.set((.27 - .07 * open) * r, (.04 + .24 * open) * r, .08 * r) }
  root.material = m; return root
}

// ---------------------------------------------------------------- a blood vessel with moving cells
const cellG = (() => { const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z); p.setXYZ(i, x, y * (0.2 + 0.32 * ss(0.1, 0.75, d)), z) } g.computeVertexNormals(); return g })()
export const cellM = () => new THREE.MeshPhysicalMaterial({ color: 0xd3122b, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x5a0410, emissiveIntensity: 0.6 })
const pts3 = (a) => new THREE.CatmullRomCurve3(a.map((p) => (p.isVector3 ? p : V3(...p))))
export function vessel(points, o = {}) {
  const c = pts3(points), r = o.r ?? 0.05, root = new THREE.Group(), g = new THREE.TubeGeometry(c, o.seg ?? 120, r, 28), U = { uW: { value: 1 }, uT: { value: 0 }, uPulse: { value: 0 } }
  const m = o.glass ? new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xff5566, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }) : tissue({ color: o.color ?? 0xd8283c, size: 1.1 / r, bump: 0.05 * r, veins: 0.2 })
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s) => { prev && prev(s); Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uW,uT,uPulse;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal*${r.toFixed(5)}*((uW-1.) + uPulse*.22*pow(max(0.,sin(uv.x*14.-uT*9.)),3.));`) }
  m.customProgramCacheKey = () => 'vessel' + r + !!o.glass
  const tube = new THREE.Mesh(g, m); tube.castShadow = !o.glass; if (o.glass) { tube.userData.fx = true; tube.renderOrder = 4 } root.add(tube)
  const n = o.cells ?? (o.glass ? Math.round(c.getLength() / r * 2.2) : 0), im = n ? new THREE.InstancedMesh(cellG, cellM(), n) : null; if (im) { im.frustumCulled = false; root.add(im) }
  const fr = c.computeFrenetFrames(200), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  root.set = (t, width = 1, speed = 0.25, pulse = 0) => { U.uW.value = width; U.uT.value = t; U.uPulse.value = pulse
    if (im) for (let i = 0; i < n; i++) { const u = (((hash(i) + t * speed * (0.8 + 0.4 * hash(i + 50))) % 1) + 1) % 1, k = Math.min(199, Math.floor(u * 200)), a = hash(i + 9) * 6.283, d = r * width * 0.5 * Math.sqrt(hash(i + 31)), p = c.getPointAt(u)
      p.addScaledVector(fr.normals[k], Math.cos(a) * d).addScaledVector(fr.binormals[k], Math.sin(a) * d); q.setFromEuler(e.set(t * 2 * hash(i + 3) + i, t * 1.4 + i * 2, i)); const s = r * 0.36 * Math.min(1, 0.45 + 0.55 * width); im.setMatrixAt(i, mt.compose(p, q, V3(s, s, s))) }
    if (im) im.instanceMatrix.needsUpdate = true }
  root.curve = c; root.material = m; root.set(0); return root
}

// ---------------------------------------------------------------- a nerve: pale cord, a bright signal runs from the first point to the last
export function nerve(points, o = {}) {
  const c = pts3(points), r = o.r ?? 0.018, U = { uT: { value: 0 }, uP: { value: 0 }, uC: { value: new THREE.Color(o.signal ?? 0xffe14a) } }, m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0xf6e7a8, roughness: 0.35, clearcoat: 0.8 })
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = 'varying float vAl; uniform float uT,uP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vAl = uv.x; { float d = fract(vAl*1.5-uT); float b = exp(-pow((d-.5)*9.,2.)); transformed += normal*${r.toFixed(5)}*b*uP*.8; }`)
    s.fragmentShader = 'varying float vAl; uniform float uT,uP; uniform vec3 uC;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '{ float d = fract(vAl*1.5-uT); float b = exp(-pow((d-.5)*9.,2.)); outgoingLight += uC*uP*(b*4.+.12); }\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'nerve' + r
  const root = new THREE.Group(), add = (cv, rr, n) => root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, n, rr, 14), m)); add(c, r, 160)
  for (let i = 0; i < (o.branches ?? 0); i++) { const u = 0.08 + 0.84 * hash(i + 4), p = c.getPointAt(u), t = c.getTangentAt(u), a = hash(i + 40) * 6.283, d = V3(Math.cos(a), Math.sin(a), Math.cos(a * 2.3)).addScaledVector(t, 0.8).normalize(), L = r * (6 + 9 * hash(i + 70)); add(new THREE.CatmullRomCurve3([p, p.clone().addScaledVector(d, L * .5).addScaledVector(t, L * .2), p.clone().addScaledVector(d, L)]), r * 0.4, 20) }
  root.set = (t, power = 1) => { U.uT.value = t; U.uP.value = power }; root.curve = c; return root
}

// ---------------------------------------------------------------- inside a tube (vessel, throat, ear). Runs along -z from z = 0. set(t, squeeze 0..1, speed)
export function tunnel(o = {}) {
  const r = o.r ?? 1, L = o.length ?? 14, root = new THREE.Group(), g = new THREE.CylinderGeometry(r, r, L, 120, 300, true).rotateX(Math.PI / 2).translate(0, 0, -L / 2), base = g.attributes.position.array.slice(), m = o.material || tissue({ color: o.color ?? 0xc93648, size: 3.2 / r, bump: 0.05 * r, veins: 0.55, side: THREE.BackSide, rim: 0xff5040, rimPower: 0.25 })
  const w = new THREE.Mesh(g, m); w.receiveShadow = true; root.add(w)
  const cl_ = o.cells === 0 ? null : cells(o.cells ?? 70, { r: r * 0.13 }); if (cl_) root.add(cl_)
  root.set = (t, squeeze = 0, speed = 1) => { const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], a = Math.atan2(y, x), k = 1 - 0.62 * squeeze + 0.05 * Math.sin(z * 3.1 + a * 2) + 0.035 * Math.sin(z * 6.7 - a * 3 + 1) + 0.03 * Math.sin(z * 2 - t * 5); p.setXYZ(i, x * k + 0.35 * r * Math.sin(z * 0.32), y * k + 0.25 * r * Math.sin(z * 0.27 + 1), z) }
    p.needsUpdate = true; g.computeVertexNormals()
    if (cl_) cl_.set(t, (i) => { const z = -(((hash(i) * L - t * speed * 2.2) % L) + L) % L, a = hash(i + 7) * 6.283 + t * 0.2, d = r * (0.25 + 0.5 * hash(i + 21)) * (1 - 0.62 * squeeze); return [Math.cos(a) * d + 0.35 * r * Math.sin(z * 0.32), Math.sin(a) * d + 0.25 * r * Math.sin(z * 0.27 + 1), z] }) }
  root.material = m; root.set(0); return root
}
export function cells(n, o = {}) { const r = o.r ?? 0.1, im = new THREE.InstancedMesh(cellG, o.material || cellM(), n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); im.frustumCulled = false; im.castShadow = true
  im.set = (t, at = (i) => [(hash(i) - .5) * 4, (hash(i + 5) - .5) * 6, (hash(i + 8) - .5) * 4]) => { for (let i = 0; i < n; i++) { q.setFromEuler(e.set(t * (0.6 + hash(i)) + i, t * 0.5 + i * 2, i * 3)); const s = r * (0.8 + 0.4 * hash(i + 13)); im.setMatrixAt(i, mt.compose(V3(...at(i)), q, V3(s, s, s))) } im.instanceMatrix.needsUpdate = true }
  im.set(0); return im }

// ---------------------------------------------------------------- stage
export function studio(o = {}) { // a smooth coloured backdrop (big sphere) with a soft pool of light behind the subject
  const U = { a: { value: new THREE.Color(o.top ?? 0x1b2a6b) }, b: { value: new THREE.Color(o.bottom ?? 0x0a1030) }, g: { value: new THREE.Color(o.glow ?? 0x3f7bff) }, d: { value: V3(...(o.dir ?? [0, 0.05, -1])).normalize() } }
  const s = new THREE.Mesh(new THREE.SphereGeometry(o.r ?? 40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; uniform vec3 a,b,g,d; void main(){ vec3 q = normalize(p); vec3 c = mix(b,a,smoothstep(-.5,.7,q.y)); c += g*.55*pow(max(0.,dot(q,d)),14.); gl_FragColor = vec4(c,1.); }' })); s.userData.stage = U; s.renderOrder = -10; return s
}
export function softboxEnv(renderer, o = {}) { // dark room, a few big soft lamps: clean reflections on wet things and eyes
  const s = new THREE.Scene(), box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.background = new THREE.Color(o.room ?? 0x141a2c); box(-4, 3, 3, 3, 4, 0xfff0dc, 7); box(5, 1, 1, 1.2, 5, 0x9fd0ff, 6); box(0, 6, 0, 5, 3, 0xffffff, 3); box(2, -3, 4, 4, 1, 0xff9a70, 1.2)
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.03).texture
}
export function tag(text, color = '#ffd23f') { // name tag; put it next to the part, tag.line(from, to) draws the pointer
  const t = tex(1024, 256, (g, w, h) => { g.font = '900 120px "Arial Rounded MT Bold","Arial Black",sans-serif'; const q = Math.min(w - 40, g.measureText(text).width + 110); g.fillStyle = color; g.beginPath(); g.roundRect((w - q) / 2, 38, q, 180, 90); g.fill(); g.fillStyle = '#10131f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6) })
  const root = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(0.6, 0.15, 1); s.renderOrder = 20; s.userData.fx = true; root.add(s)
  const lm = new THREE.MeshBasicMaterial({ color, depthTest: false, toneMapped: false }); let ln = null
  root.line = (a, b, r = 0.006) => { if (ln) { ln.geometry.dispose(); root.remove(ln) } const A = V3(...a), B = V3(...b); ln = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A, B), 1, r, 8), lm); ln.renderOrder = 19; ln.userData.fx = true; s.position.copy(A); root.add(ln); return root }
  return root
}
