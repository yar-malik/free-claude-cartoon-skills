// Shadow For Rent: window.render(t) draws the whole picture for second t and returns the shot id
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Stick } from './stick.js'
import { film } from './film.js'
import { mat, sign, glow, box, shaft, dust } from './textures.js'
import { sky, hills, clouds, house, tree, lamp, crate, bush, bulbs, puddle, hash, ease, backOut } from './stage.js'

const TL = window.TL, ev = TL.ev, V3 = THREE.Vector3
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1080, 1920); document.body.prepend(renderer.domElement)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.4, 160)
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
const fx = film(renderer, scene, camera, { aperture: 1.4, bloom: 0.22, bloomThreshold: 1.25, vignette: 0.32 })
const key = new THREE.SpotLight('#FFE3BC', 260, 0, 0.62, 0.5, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.radius = 4
const back = new THREE.DirectionalLight('#7FB4FF', 1.5), hemi = new THREE.HemisphereLight('#A9B8FF', '#5A3A4A', 0.55); scene.add(key, key.target, back, back.target, hemi)
// a second lamp, low like an evening sun: the key throws the shadow on the floor, this one throws it on the wall
const low = new THREE.SpotLight('#FFD2A0', 0, 0, 0.62, 0.6, 2); low.castShadow = true; low.shadow.mapSize.set(2048, 2048); low.shadow.bias = -0.0005; low.shadow.radius = 3; scene.add(low, low.target)

// ---------------------------------------------------------------- people
const gus = new Stick({ top: '#F2B632', outfit: 'hoodie', hair: 'tuft', hairColor: '#2A1A12', bottom: '#31456E', shoes: '#D8452E', height: 1.75 })
const shad = new Stick({ silhouette: '#1C1438', faceInk: '#F4EFFF', hair: 'tuft', height: 1.75, seed: 3 })
const ann = new Stick({ top: '#3FA7A0', outfit: 'apron', accent: '#FFF1D6', hair: 'bun', hairColor: '#8A3B22', bottom: '#3A2B52', shoes: '#2E2A4A', height: 1.65, seed: 5 })
const boss = new Stick({ top: '#6C7488', outfit: 'suit', accent: '#8A2B3A', hair: 'bald', glasses: true, bottom: '#4A5062', shoes: '#22202A', height: 1.6, seed: 9, beard: '#B9B4AE' })
const people = [gus, shad, ann, boss]; people.forEach((p) => scene.add(p.mesh))
// one big triangle per card instead of two: no seam across the face (outside the drawing the texture is transparent)
people.forEach((p) => { const q = p.mesh.geometry; q.computeBoundingBox(); const { min: a, max: b } = q.boundingBox, w = b.x - a.x, h = b.y - a.y, g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, 0, a.x + 2 * w, a.y, 0, a.x, a.y + 2 * h, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); p.mesh.geometry = g })
// light on the people: soft dark shading on the side away from the lamp, then a bright edge from behind around the WHOLE drawing (hair, hands, crown, props)
people.forEach((p) => { const draw = p.draw.bind(p), c = document.createElement('canvas'); c.width = p.canvas.width; c.height = p.canvas.height; const q = c.getContext('2d')
  const crescent = (color, dx, dy, blur) => { q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.drawImage(p.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'destination-out'; q.filter = blur ? `blur(${blur}px)` : 'none'; q.drawImage(p.canvas, dx, dy); q.filter = 'none' }
  const g = p.g, over = (al) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = al; g.drawImage(c, 0, 0); g.restore() }
  const shadeIt = () => { const L = p.light; crescent(L.shadeColor, L.side * 64, -24, 34); over(Math.min(0.9, L.shade * 1.35)) }
  // the shading goes on before the prop, so a gold key or a green bill stays bright; the edge goes on last, around everything
  p.draw = (t, P, M, x) => { const prop = x.prop; draw(t, P, M, { ...x, prop: (...a) => { shadeIt(); if (prop) prop(...a) } }); const L = p.light
    crescent(L.edge || L.rim, L.side * 15, 8, 0); over(1); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, 3); g.restore() } })   // (an inked top row would smear upwards)
gus.mesh.castShadow = shad.mesh.castShadow = false                          // he sold it, and a shadow has none
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(12,6,30,.6)'); r.addColorStop(1, 'rgba(12,6,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
const blobs = [gus, shad].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.3), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m })

// ---------------------------------------------------------------- helpers
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o })
const place = () => { const g = new THREE.Group(); g.ticks = []; scene.add(g)
  g.put = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y += ry; g.add(o); if (o.tick) g.ticks.push(o); return o }; return g }
const cyl = (r1, r2, h, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 28), m); o.castShadow = o.receiveShadow = true; return o }
const ball = (r, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); o.castShadow = true; return o }
const plane = (w, h, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.receiveShadow = true; return o }
const group = (...a) => { const g = new THREE.Group(); for (const [o, x = 0, y = 0, z = 0] of a) { o.position.set(x, y, z); g.add(o) } return g }
const noShadow = (o) => { o.traverse((q) => { q.castShadow = false }); return o }
const walk = (t, r = 2) => 0.5 - 0.5 * Math.cos(t * r * Math.PI * 2)
const picket = (text, bg, fg) => { const m = sign(text, { w: 1024, h: 760, bg, fg }); return group([box(0.92, 0.68, 0.04, m, 0.01), 0, 0.98, 0], [box(0.05, 1.5, 0.05, mat('wood', { color: '#C99A62', repeat: [0.2, 1] }), 0.01), 0, 0.25, -0.03]) }
const billMat = (() => { const m = sign('$10', { w: 512, h: 240, bg: '#7CC48A', fg: '#17472A' }); m.side = THREE.DoubleSide; return m })()
const billProp = (g, h, txt = '$10', n = 1, fan = 0) => { for (let i = 0; i < n; i++) { g.save(); g.translate(h.x, h.y - 20); g.rotate(-0.25 + (i - (n - 1) / 2) * 0.42 + fan); g.fillStyle = '#17130F'; g.fillRect(-74, -262, 148, 270); g.fillStyle = '#8FD69C'; g.fillRect(-60, -248, 120, 242); g.strokeStyle = '#2C7A46'; g.lineWidth = 8; g.strokeRect(-46, -234, 92, 214); g.rotate(-Math.PI / 2); g.fillStyle = '#17472A'; g.font = '900 92px "Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 127, 4); g.restore() }
  g.fillStyle = '#FFF'; g.strokeStyle = '#17130F'; g.lineWidth = 14; g.beginPath(); g.arc(h.x, h.y, 34, 0, 7); g.fill(); g.stroke() }
const tie = (g, man, lean = 0) => { g.translate(640, 1120); g.rotate(lean); g.translate(-640, -1120); g.fillStyle = '#E23B4E'; g.strokeStyle = '#F4EFFF'; g.lineWidth = 7; g.beginPath(); g.moveTo(612, 752); g.lineTo(668, 752); g.lineTo(656, 800); g.lineTo(684, 960); g.lineTo(640, 1010); g.lineTo(596, 960); g.lineTo(624, 800); g.closePath(); g.fill(); g.stroke() }
const crownDraw = (g, dy, lean = 0) => { g.save(); g.translate(640, 1120); g.rotate(lean); g.translate(0, -905 + dy); g.fillStyle = '#FFC93C'; g.strokeStyle = '#17130F'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-150, 0); g.lineTo(-172, -125); g.lineTo(-85, -55); g.lineTo(0, -150); g.lineTo(85, -55); g.lineTo(172, -125); g.lineTo(150, 0); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#E23B4E'; for (const x of [-80, 0, 80]) { g.beginPath(); g.arc(x, -26, 15, 0, 7); g.fill() } g.restore() }
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.32); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); return new THREE.ShapeGeometry(s, 16) })()
const hearts = Array.from({ length: 7 }, () => new THREE.Mesh(heartGeo, glow('#FF5C86', 1.25))); hearts.forEach((h) => scene.add(h))
const setHearts = (t, x, y, z, n = 7, w = 0.9) => hearts.forEach((h, i) => { h.visible = i < n; const u = (t * 0.55 + hash(i * 3)) % 1; h.position.set(x + (hash(i * 7) - 0.5) * w + Math.sin(t * 3 + i) * 0.05, y + u * 0.95, z); h.scale.setScalar(0.17 * Math.sin(u * Math.PI) + 0.001); h.quaternion.copy(camera.quaternion) })
const bills = Array.from({ length: 34 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.125), billMat); m.castShadow = true; scene.add(m); return m })
const papers = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), std(i % 4 ? '#CFC9BC' : '#93B4CC', { side: THREE.DoubleSide })); m.castShadow = true; scene.add(m); return m })
const picketS = picket('SHADOW\nFOR RENT\n$10 A DAY', '#D8C79C', '#2A1748'), picketH = picket('HUMAN\nFOR RENT\n$9 A DAY', '#2A1748', '#FFF4DC'); scene.add(picketS, picketH)
const coin = cyl(0.075, 0.075, 0.018, std('#FFC93C', { metalness: 0.85, roughness: 0.25, emissive: '#7A4A00', emissiveIntensity: 0.5 })); scene.add(coin)
const rentCard = group([box(1.0, 0.56, 0.02, sign('RENT DUE!\n$9,999', { w: 1200, h: 672, bg: '#FFF6E8', fg: '#D5203A' }), 0.01)]); scene.add(rentCard)

// ---------------------------------------------------------------- the street
const street = place(); {
  const P = street.put
  street.skyE = P(sky('#2B2068', '#FF9A73', { stars: 0.8, sun: [-9, 9, 4, '#FFD9A0'] })); street.skyN = P(sky('#0B0E33', '#4A3A86', { stars: 1, sun: [7, 17, 2, '#DDE8FF'] }))
  P(hills('#5A4390', { skyline: true, z: -26 })); P(clouds('#F2A9B5', 7))
  const road = P(plane(40, 40, mat('asphalt', { color: '#4B4A66', repeat: [9, 9], rough: 0.42 }))); road.rotation.x = -Math.PI / 2
  P(box(30, 0.16, 3, mat('tile', { color: '#B7A7B8', repeat: [12, 1.2], rough: 0.5, nx: 6, ny: 6 }), 0.04), 0, 0, -2.2); P(box(30, 0.18, 0.16, mat('concrete', { color: '#D8CCD4', repeat: [12, 0.2] }), 0.03), 0, 0, -0.68)
  P(house({ w: 4.4, h: 7, color: '#C65B4A', shop: 'SOUP', seed: 3 }), -2.6, 0.08, -3.6); P(house({ w: 3.4, h: 6.2, color: '#3E7C8C', shop: 'FLOWERS', signBg: '#6B2347', signFg: '#FFD9E4', awn: '#C23B6B', lit: 0.8, seed: 8, kind: 'plaster' }), 1.4, 0.08, -3.7); P(house({ w: 4, h: 8, color: '#B8693B', seed: 12 }), 5.2, 0.08, -3.8); P(house({ w: 4, h: 8.4, color: '#5F5A9C', seed: 21 }), -7, 0.08, -3.8)
  P(lamp({ light: true }), 1.25, 0.08, -1.0); P(tree({ seed: 4 }), 2.7, 0.08, -1.6); P(tree({ seed: 9, leaf: '#3F8F6B' }), -3.6, 0.08, -1.7)
  P(crate(0.5), -1.5, 0.08, -2.7, 0.3); P(crate(0.38), -1.48, 0.58, -2.7, -0.2); P(bush('#4FA35B', 0.36), 2.1, 0.08, -2.9); P(bush('#3F8F6B', 0.36), -0.45, 0.08, -3.1)
  P(bulbs([-3.2, 3.5, -2.2], [3.2, 3.3, -1.9], 18)); P(bulbs([-3, 4.4, -2.9], [3, 4.7, -2.7], 18)); P(puddle(0.75), 1.1, 0.02, 0.35); P(puddle(0.5), -1.25, 0.02, 0.9); P(puddle(0.6), -0.3, 0.02, 2.1)
  street.children.forEach((o) => { if (o.geometry?.type === 'CircleGeometry') { o.material.color.set('#8E7CC4'); o.material.transparent = true; o.material.opacity = 0.42; o.material.depthWrite = false; const p = o.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 0.78 + 0.13 * Math.sin(a * 3 + o.position.x * 5) + 0.09 * Math.sin(a * 5 + 1); p.setXY(i, p.getX(i) * k, p.getY(i) * k) } } })
  // bins, a hydrant, a bench, a bike, posters, flower buckets
  for (const [x, c] of [[-2.1, '#3E6B4F'], [-2.55, '#39507E']]) P(group([cyl(0.2, 0.17, 0.62, std(c, { roughness: 0.45 })), 0, 0.31], [cyl(0.22, 0.22, 0.07, std('#23273A')), 0, 0.65]), x, 0.08, -1.7)
  P(group([cyl(0.09, 0.11, 0.42, std('#D8452E', { roughness: 0.4 })), 0, 0.21], [ball(0.1, std('#D8452E', { roughness: 0.4 })), 0, 0.44], [box(0.32, 0.09, 0.09, std('#B93422')), 0, 0.29]), -0.95, 0.08, -1.05)
  { const w = mat('wood', { color: '#A66B3C', repeat: [1, 0.3] }); P(group([box(1.1, 0.06, 0.36, w), 0, 0.42], [box(1.1, 0.3, 0.05, w), 0, 0.72, -0.18], [box(0.06, 0.42, 0.34, std('#23273A')), -0.45, 0.21], [box(0.06, 0.42, 0.34, std('#23273A')), 0.45, 0.21]), 0.35, 0.08, -2.7) }
  { const m = std('#3A86B8', { metalness: 0.5, roughness: 0.3 }), b = new THREE.Group(); for (const x of [-0.42, 0.42]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 10, 36), std('#1B1B26')); w.position.set(x, 0.29, 0); w.castShadow = true; b.add(w) } for (const [x, y, l, a] of [[-0.12, 0.45, 0.6, 1.1], [0.12, 0.62, 0.62, -1.4], [0.2, 0.45, 0.55, -0.6], [0.4, 0.55, 0.55, 0.2]]) { const r = cyl(0.018, 0.018, l, m); r.position.set(x, y, 0); r.rotation.z = a; b.add(r) } b.add(group([box(0.24, 0.05, 0.1, std('#5A3424')), -0.18, 0.76])); P(b, 2.35, 0.08, -2.0, 0.25) }
  for (const [s, bg, fg, x, y] of [['LOST\nCAT', '#FFF1D6', '#3A2440', -0.62, 1.75], ['JAZZ\nTONIGHT', '#E0526B', '#FFF', -4.6, 1.6], ['BIG\nSALE', '#3FA7A0', '#FFF', 3.25, 1.7]]) P(box(0.42, 0.56, 0.02, sign(s, { w: 420, h: 560, bg, fg }), 0.005), x, y, -3.5)
  for (let i = 0; i < 6; i++) { const c = ['#FF6B8B', '#C98BFF', '#FF8F5C'][i % 3]; P(group([cyl(0.12, 0.09, 0.24, std('#B9C4D0', { metalness: 0.6, roughness: 0.35 })), 0, 0.12], [ball(0.09, std(c)), -0.06, 0.33], [ball(0.09, std(c)), 0.07, 0.36], [ball(0.07, std('#4FA35B')), 0, 0.28, 0.06]), 0.2 + i * 0.3, 0.08, -3.25 + (i % 2) * 0.14) }
  for (let i = 0; i < 26; i++) { const l = plane(0.07, 0.05, std(['#D9693B', '#B8483A', '#C98A3A'][i % 3], { side: THREE.DoubleSide })); l.rotation.set(-Math.PI / 2, 0, hash(i) * 6); P(l, (hash(i * 3) - 0.5) * 5, i % 2 ? 0.02 : 0.095, i % 2 ? -0.4 + hash(i * 5) * 2.6 : -0.9 - hash(i * 5) * 2) }
  { const c = plane(1.0, 1.0, std('#5E5C76', { roughness: 0.6 })); c.geometry = new THREE.CircleGeometry(0.36, 40); c.rotation.x = -Math.PI / 2; P(c, 1.35, 0.011, 1.35) }
  for (let i = 0; i < 9; i++) { const s = plane(1.1, 0.13, std('#E9DFE0', { roughness: 0.6 })); s.rotation.x = -Math.PI / 2; P(s, -8 + i * 2, 0.008, 2.75) }
  // a bus that passes far behind, between the houses and us
  const bus = group([box(3.2, 1.3, 1, std('#3F63B8', { roughness: 0.3 }), 0.12), 0, 0.95]); for (let i = 0; i < 4; i++) { const w = plane(0.6, 0.5, glow('#FFE3A8', 1.1)); w.position.set(-1.12 + i * 0.75, 1.2, 0.51); bus.add(w) } bus.tick = (t) => { bus.position.x = 5.2 }; bus.visible = false; P(bus, 5, 0, -1)
  street.near = noShadow(lamp({ h: 3, on: false })); P(street.near, -1.15, 0, 2.6)
  street.nearLeaf = noShadow(bush('#2F6B4A', 0.34)); P(street.nearLeaf, 0.9, 0, 2.4)
  // a garden wall right behind the people: close enough to catch a real shadow (only in the shots with Ann)
  street.wall = group([box(3.9, 1.72, 0.14, mat('plaster', { color: '#B9704F', repeat: [2.4, 1] }), 0.02), 0, 0.86], [box(4.0, 0.1, 0.26, mat('concrete', { color: '#D8CCD4', repeat: [4, 0.2] }), 0.02), 0, 1.76], [box(3.92, 0.24, 0.18, mat('brick', { color: '#A8503E', repeat: [3, 0.2] }), 0.02), 0, 0.12])
  for (let i = 0; i < 9; i++) { const b = bush(i % 2 ? '#4FA35B' : '#3F8F6B', 0.17); b.position.set(-1.7 + i * 0.42, 1.8, 0); street.wall.add(b); const p = ball(0.05, std(['#FF6B8B', '#FFF1D6', '#C98BFF'][i % 3])); p.position.set(-1.62 + i * 0.42, 1.98, 0.1); street.wall.add(p) }
  P(street.wall, 0.35, 0.08, -1.5)
  // the dinner table and the bush he hides in
  street.table = group([box(1.0, 0.74, 0.55, sign('', { w: 1000, h: 740, bg: '#F4ECEE', border: false, draw: (g) => { g.fillStyle = 'rgba(200,50,74,.55)'; for (let i = 0; i < 10; i += 2) { g.fillRect(i * 100, 0, 100, 740); g.fillRect(0, i * 100, 1000, 100) } } }), 0.03), 0, 0.37], [box(1.08, 0.05, 0.62, mat('fabric', { color: '#C8324A', repeat: [3, 2] }), 0.02), 0, 0.765], [cyl(0.03, 0.035, 0.2, std('#FFF6E0')), 0, 0.89, 0.02], [ball(0.032, glow('#FFB347', 4)), 0, 1.02, 0.02])
  for (const x of [-0.31, 0.31]) street.table.add(group([cyl(0.15, 0.11, 0.025, std('#FFF', { roughness: 0.25 })), x, 0.805, 0.08], [ball(0.085, std('#E8A23C')), x, 0.83, 0.08], [ball(0.035, std('#A33A22')), x, 0.92, 0.08], [cyl(0.045, 0.01, 0.1, std('#D8465E', { roughness: 0.1 })), x * 0.52, 0.92, 0.12], [cyl(0.008, 0.008, 0.08, std('#EEE')), x * 0.52, 0.83, 0.12]))
  P(street.table, 0, 0, 0.35); street.candle = new THREE.PointLight('#FFB060', 2.2, 3, 1.8); P(street.candle, 0, 1.25, 0.6)
  street.hide = new THREE.Group(); for (let i = 0; i < 130; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + hash(i) * 0.06, 2), std(['#3F8F55', '#4FA35B', '#2F7550', '#6BB565'][i % 4], { roughness: 0.95 })); m.position.set((hash(i * 3) - 0.5) * 2.0, hash(i * 7) * 0.74, 0.28 + hash(i * 11) * 0.35); m.castShadow = m.receiveShadow = true; street.hide.add(m) }
  for (let i = 0; i < 14; i++) { const m = ball(0.035, std('#FF6B8B')); m.position.set((hash(i * 13) - 0.5) * 1.5, 0.25 + hash(i * 17) * 0.55, 0.72); street.hide.add(m) } P(street.hide)
}

// ---------------------------------------------------------------- the office on the top floor
const office = place(); {
  const P = office.put, wall = mat('plaster', { color: '#7A4E68', repeat: [2, 2] }), wood = mat('wood', { color: '#7A4A30', repeat: [1.2, 0.8], rough: 0.4 })
  P(sky('#3B2A78', '#FF8E5E', { stars: 0.4, sun: [5, 7, 4.2, '#FFD08A'] })); P(hills('#4A3A7E', { skyline: true, z: -24, h: 14, lit: 0.45 }), 0, -3.5, 0); P(clouds('#FFB79A', 7, { y: 5 }))
  P(box(9, 0.1, 8, mat('wood', { color: '#9A5E3A', repeat: [3, 3.4], rough: 0.32 }), 0.01), 0, -0.05, 0)
  P(box(9, 0.7, 0.16, wall, 0.01), 0, 0.35, -2.5); P(box(9, 1, 0.16, wall, 0.01), 0, 4.0, -2.5); P(box(3.4, 4.5, 0.16, wall, 0.01), -2.75, 2.25, -2.5); P(box(3, 4.5, 0.16, wall, 0.01), 3.35, 2.25, -2.5)
  for (const x of [-1.05, -0.1, 0.9, 1.85]) P(box(0.07, 2.9, 0.12, std('#2A2338', { metalness: 0.5, roughness: 0.4 }), 0.01), x, 2.1, -2.45); for (const y of [0.72, 2.45, 3.5]) P(box(2.95, 0.07, 0.14, std('#2A2338', { metalness: 0.5, roughness: 0.4 }), 0.01), 0.4, y, -2.44)
  // the chart that only knows one way
  const ch = sign('', { w: 900, h: 700, bg: '#FFF8E8', fg: '#2A1748', draw: (g, w, h) => { g.fillStyle = '#3FA7A0'; for (let i = 0; i < 6; i++) g.fillRect(90 + i * 95, h - 90 - (i + 1) ** 1.5 * 22, 62, (i + 1) ** 1.5 * 22); g.strokeStyle = '#E23B4E'; g.lineWidth = 26; g.lineJoin = 'round'; g.beginPath(); g.moveTo(80, h - 170); g.lineTo(300, h - 260); g.lineTo(430, h - 230); g.lineTo(780, 110); g.stroke(); g.beginPath(); g.moveTo(820, 60); g.lineTo(690, 110); g.lineTo(790, 200); g.closePath(); g.fillStyle = '#E23B4E'; g.fill() } })
  P(box(1.0, 0.78, 0.05, ch, 0.01), -1.68, 2.15, -2.38); P(box(0.5, 0.36, 0.04, sign('WORKER\nOF THE DAY', { w: 640, h: 460, bg: '#2E5E8C', fg: '#FFF' }), 0.01), -1.45, 1.5, -2.38)
  // shelf with binders and a trophy
  for (const y of [0.45, 0.95, 1.45, 1.95]) P(box(1.0, 0.05, 0.36, wood, 0.01), 2.1, y, -2.15); for (let i = 0; i < 26; i++) P(box(0.075, 0.3 + hash(i) * 0.08, 0.24, std(['#D8453E', '#3E7CB1', '#4FA35B', '#E9E2D4', '#8A5BB0'][i % 5]), 0.01), 1.68 + (i % 9) * 0.1, 0.65 + Math.floor(i / 9) * 0.5, -2.15)
  P(group([cyl(0.1, 0.03, 0.16, std('#E8B04A', { metalness: 0.9, roughness: 0.2 })), 0, 0.24], [cyl(0.02, 0.02, 0.1, std('#E8B04A', { metalness: 0.9 })), 0, 0.12], [cyl(0.08, 0.1, 0.07, std('#3A2440')), 0, 0.04]), 2.0, 1.98, -2.1)
  // plant, water cooler, bin, rug, lamps
  const plant = (x, z, s = 1) => { const g = new THREE.Group(); g.add(group([cyl(0.2, 0.14, 0.34, std('#E9E2D4', { roughness: 0.4 })), 0, 0.17])); for (let i = 0; i < 11; i++) { const l = ball(0.16, std(i % 2 ? '#3F8F55' : '#5FB56A')); l.scale.set(0.42, 1.9, 0.16); const a = i * 2.4; l.position.set(Math.cos(a) * 0.17, 0.62 + (i % 4) * 0.1, Math.sin(a) * 0.17); l.rotation.set(Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.55); g.add(l) } g.scale.setScalar(s); g.tick = (t) => { g.rotation.z = Math.sin(t * 1.4 + x) * 0.012 }; return P(g, x, 0, z) }
  plant(-1.35, -1.7, 1.15); plant(1.5, -1.5, 0.95); office.near = noShadow(plant(-0.95, 2.4, 1.25)); office.near2 = noShadow(plant(0.95, 2.5, 1.1))
  P(group([box(0.34, 0.85, 0.34, std('#E6EAF2', { roughness: 0.3 })), 0, 0.42], [cyl(0.15, 0.15, 0.42, std('#6FB8EE', { transparent: true, opacity: 0.75, roughness: 0.05 })), 0, 1.07]), -0.72, 0, -2.1)
  P(box(3.4, 0.02, 2.6, mat('fabric', { color: '#3A5E8C', repeat: [4, 3] }), 0.005), 0, 0.01, 0.7); P(cyl(0.15, 0.12, 0.34, std('#2A2338')), 1.05, 0.17, -0.7)
  for (const x of [-0.85, 0.95]) P(group([cyl(0.01, 0.01, 1.3, std('#1A1A26')), 0, 0.75], [cyl(0.06, 0.26, 0.2, std('#C23B4E', { roughness: 0.35, side: THREE.DoubleSide })), 0, 0.1], [ball(0.08, glow('#FFDFA8', 3)), 0, 0]), x, 2.85, -1.0)
  const pl = new THREE.PointLight('#FFC074', 7, 6, 1.8); P(pl, 0, 2.6, -1.0)
  // desk with things on it (its top is at y 0.78)
  office.desk = group([box(1.9, 0.07, 0.75, wood, 0.02), 0, 0.745], [box(0.42, 0.7, 0.66, wood, 0.02), -0.7, 0.36], [box(0.42, 0.7, 0.66, wood, 0.02), 0.7, 0.36], [box(1.0, 0.5, 0.04, wood, 0.01), 0, 0.46, 0.24], [box(0.4, 0.03, 0.24, std('#B9C0CC', { metalness: 0.6, roughness: 0.3 })), 0, 0.795, 0.08], [box(0.4, 0.24, 0.02, std('#C9D0DC', { metalness: 0.6, roughness: 0.3 })), 0, 0.9, 0.24], [ball(0.03, glow('#8FE0FF', 1.5)), 0, 0.9, 0.25], [cyl(0.055, 0.05, 0.12, std('#E23B4E')), 0.42, 0.84, 0.2], [box(0.88, 0.22, 0.04, std('#2A1748'), 0.01), 0, 0.47, 0.28], [plane(0.86, 0.2, sign('MR. SHADOW', { w: 900, h: 210, bg: '#2A1748', fg: '#FFE9C0' })), 0, 0.47, 0.303])
  for (let i = 0; i < 14; i++) { const p = box(0.25, 0.018, 0.33, std(i % 3 ? '#FFFDF4' : '#BFE3FF')); p.position.set(0.72 + (hash(i) - 0.5) * 0.05, 0.79 + i * 0.019, 0.02); p.rotation.y = (hash(i * 3) - 0.5) * 0.4; office.desk.add(p); const q = p.clone(); q.position.x = -0.72 + (hash(i * 5) - 0.5) * 0.05; if (i < 9) office.desk.add(q) }
  office.plate = office.desk.children.filter((o) => o.position.y === 0.47); P(office.desk, 0, 0, -0.15); P(dust(110, [4, 3, 4], 0.025))
  const sun = shaft('#FFB070', 0.5, 0.9, 3.1, 0.2); sun.rotation.x = -0.5; P(sun, 0.6, 3.4, -2.2)
}

// ---------------------------------------------------------------- Gus's room
const room = place(); {
  const P = room.put
  P(sky('#0A0F33', '#34509A', { stars: 1, sun: [6, 13, 2.6, '#DCE8FF'] })); P(hills('#2A3470', { skyline: true, z: -22, lit: 0.4 }), 0, -2, 0)
  P(box(8, 0.1, 7, mat('wood', { color: '#8A5636', repeat: [3, 3], rough: 0.4 }), 0.01), 0, -0.05, 0)
  const wall = mat('brick', { color: '#5F6C92', repeat: [1.5, 1.6] }); P(box(4, 4.6, 0.16, wall, 0.01), -1.75, 2.3, -2); P(box(3, 4.6, 0.16, wall, 0.01), 3.0, 2.3, -2); P(box(1.4, 1.15, 0.16, wall, 0.01), 0.88, 0.57, -2); P(box(1.4, 1.6, 0.16, wall, 0.01), 0.88, 3.8, -2)
  const fr = mat('wood', { color: '#E8D6BC' }); for (const x of [0.24, 0.88, 1.52]) P(box(0.08, 1.95, 0.14, fr, 0.01), x, 2.07, -1.95); for (const y of [1.12, 2.05, 3.02]) P(box(1.42, 0.08, 0.16, fr, 0.01), 0.88, y, -1.94)
  const red = mat('fabric', { color: '#A8443E', repeat: [3, 1.4] }); P(box(2.1, 0.55, 0.95, red, 0.16), 0, 0.28, -0.85); P(box(2.1, 0.95, 0.32, red, 0.14), 0, 0.85, -1.35); for (const x of [-1.05, 1.05]) P(box(0.3, 0.75, 0.95, red, 0.13), x, 0.42, -0.85); P(box(0.34, 0.34, 0.12, mat('fabric', { color: '#3FA7A0', repeat: [1, 1] }), 0.06), 0.68, 0.75, -0.95, -0.4)
  // shelf, posters, bills, dead plant, cables, bucket
  P(box(1.1, 0.05, 0.26, fr, 0.01), -0.98, 2.35, -1.8); for (let i = 0; i < 11; i++) P(i % 4 === 3 ? ball(0.07, std('#D8693E')) : box(0.07, 0.2 + hash(i) * 0.14, 0.17, std(['#3E7CB1', '#4FA35B', '#D8453E', '#E9E2D4'][i % 4]), 0.01), -1.42 + i * 0.088, i % 4 === 3 ? 2.45 : 2.5, -1.8, (hash(i * 3) - 0.5) * 0.2)
  for (const [s, bg, fg, x, y, w, h] of [['PAY\nNOW', '#FFF1D6', '#D5203A', -0.42, 1.98, 0.32, 0.4], ['LAST\nBILL', '#F5C9C2', '#7A1626', -0.78, 1.9, 0.32, 0.4], ['DREAM\nBIG', '#33508C', '#FFF', -1.3, 1.75, 0.5, 0.66]]) { const b = P(box(w, h, 0.02, sign(s, { w: 480, h: 600, bg, fg }), 0.004), x, y, -1.9); b.rotation.z = (hash(x * 9) - 0.5) * 0.25 }
  P(group([cyl(0.12, 0.09, 0.2, std('#B5613C')), 0, 0.1], [cyl(0.012, 0.012, 0.36, std('#7A6A3A')), 0, 0.36], [ball(0.05, std('#8A7A3A')), 0.07, 0.5]), 1.2, 1.17, -1.85); P(group([cyl(0.2, 0.15, 0.32, std('#8D9BB5', { metalness: 0.6, roughness: 0.35 })), 0, 0.16]), 1.35, 0, 0.2)
  // a crate as a table: pizza boxes, cups
  P(crate(0.55, '#A8743E'), -0.3, 0, 0.35); P(crate(0.55, '#B98348'), 0.3, 0, 0.35); for (let i = 0; i < 4; i++) P(box(0.44, 0.05, 0.44, std(i % 2 ? '#E9D3A8' : '#D9B886'), 0.01), 0.36, 0.58 + i * 0.052, 0.32, (hash(i) - 0.5) * 0.5); for (let i = 0; i < 3; i++) P(cyl(0.06, 0.045, 0.14, std(['#E9E2D4', '#D8453E', '#3E7CB1'][i])), -0.45 + i * 0.16, 0.62, 0.42 + (i % 2) * 0.08)
  const bl = ball(0.075, glow('#FFD9A0', 3)); bl.castShadow = false; room.bulb = group([cyl(0.008, 0.008, 1.6, std('#1A1A26')), 0, 0.88], [cyl(0.035, 0.035, 0.09, std('#1A1A26')), 0, 0.09], [bl]); room.bl = bl; P(room.bulb, -0.62, 2.45, -0.55); room.pl = new THREE.PointLight('#FFC074', 9, 7, 1.7); P(room.pl, -0.62, 2.3, -0.4)
  const moon = shaft('#8FB8FF', 0.4, 0.55, 2.6, 0.3); moon.rotation.x = -0.2; P(moon, 0.9, 3.1, -1.9); P(dust(120, [4, 3, 4], 0.022, '#CFE0FF'))
  room.near = noShadow(lamp({ h: 1.6, on: false })); P(room.near, 0.92, 0, 1.6)
}

// ---------------------------------------------------------------- light per mood
const MOOD = {
  evening: { set: street, fog: ['#8A5A9A', 9, 60], key: ['#FFE3BC', 260], back: ['#7FB4FF', 2.6], hemi: ['#A9B8FF', '#5A3A4A', 0.55], env: 0.22, L: { side: -1, rim: '#8FC2FF', edge: '#3F9BFF', shade: 0.52, shadeColor: '#2A1A58' }, look: { exposure: 1, warm: 0.045, sat: 1.14 } },
  night: { set: street, fog: ['#2A2766', 7, 46], key: ['#FFC48A', 105], back: ['#5FA8FF', 3.6], hemi: ['#5F6FE0', '#2A1A4A', 0.45], env: 0.1, L: { side: -1, rim: '#59B8FF', edge: '#2F9DFF', shade: 0.55, shadeColor: '#1A1550' }, look: { exposure: 1.02, warm: 0.05, sat: 1.18 }, em: 0.36 },
  bushes: { set: street, fog: ['#2A2766', 7, 46], key: ['#D5DCFF', 190], back: ['#FF9A55', 2.8], hemi: ['#6F7FE0', '#2A1A4A', 0.55], env: 0.15, L: { side: 1, rim: '#FFB06A', edge: '#FF8A2E', shade: 0.58, shadeColor: '#1A1550' }, look: { exposure: 1, warm: -0.02, sat: 1.15 }, em: 0.2 },
  gold: { set: office, fog: ['#C9785E', 9, 60], key: ['#FFE0B0', 250], back: ['#8FB4FF', 2.8], hemi: ['#FFC9A8', '#5A3A4A', 0.5], env: 0.24, L: { side: -1, rim: '#9CC4FF', edge: '#4A9CFF', shade: 0.58, shadeColor: '#3A1A50' }, look: { exposure: 1.03, warm: 0.06, sat: 1.15 } },
  red: { set: office, fog: ['#8A3A5E', 8, 50], key: ['#FFC9B0', 205], back: ['#FF5A5A', 3.4], hemi: ['#8A7AE0', '#4A1A3A', 0.45], env: 0.17, L: { side: -1, rim: '#FF7A6A', edge: '#FF4A3C', shade: 0.58, shadeColor: '#2A1050' }, look: { exposure: 1, warm: 0.0, sat: 1.2 } },
  cold: { set: office, fog: ['#4A3A8E', 8, 50], key: ['#D0DCFF', 210], back: ['#FF6A5A', 3.2], hemi: ['#6A8AFF', '#2A1A4A', 0.6], env: 0.17, L: { side: -1, rim: '#FF7A6A', edge: '#FF4A3C', shade: 0.58, shadeColor: '#1A1A60' }, look: { exposure: 1, warm: -0.05, sat: 1.12 } },
  lit: { set: room, fog: ['#3A3560', 7, 40], key: ['#FFD9A0', 190], back: ['#6FA0FF', 2.8], hemi: ['#7F8FE0', '#3A2A4A', 0.45], env: 0.15, L: { side: -1, rim: '#8FB8FF', edge: '#3F8FFF', shade: 0.55, shadeColor: '#221A58' }, look: { exposure: 1, warm: 0.04, sat: 1.12 } },
  dark: { set: room, fog: ['#1A2560', 7, 40], key: ['#8FB0FF', 75], back: ['#7FB0FF', 2.6], hemi: ['#4A6AE0', '#1A1A4A', 0.5], env: 0.08, L: { side: 1, rim: '#8FC8FF', edge: '#6FB8FF', shade: 0.65, shadeColor: '#0A1450' }, look: { exposure: 1, warm: -0.04, sat: 1.05 }, em: 0.16 },
}
let LT = MOOD.evening
const setMood = (n) => { const m = LT = MOOD[n]; for (const s of [street, office, room]) s.visible = s === m.set
  scene.fog = scene.fog || new THREE.Fog('#000', 1, 2); scene.fog.color.set(m.fog[0]); scene.fog.near = m.fog[1]; scene.fog.far = m.fog[2]
  key.color.set(m.key[0]); key.intensity = m.key[1]; back.color.set(m.back[0]); back.intensity = m.back[1]; hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]; scene.environmentIntensity = m.env
  people.forEach((p) => { p.mat.emissiveIntensity = m.em ?? 0.3 }); fx.look(m.look); street.skyE.visible = n === 'evening'; street.skyN.visible = n !== 'evening' }

// camera: point p sits at (sx, sy) of the frame, seen from distance d, azimuth az, height angle el (lens shift keeps the houses straight)
const dir = new V3(), CAM = { az: 0, sx: 0.5 }
let LOW = null                                                              // [azimuth, height angle, power, how much of the key is left] of the low lamp, set per shot
// something big and blurred that the camera slides past: screen x (0..1) at a distance from the lens
const past = (o, sx, dist, y = 0) => { o.visible = true; const w = 2 * dist * Math.tan(camera.fov * Math.PI / 360) * 1080 / 1920, r = (sx - CAM.sx) * w; o.position.set(camera.position.x - Math.sin(CAM.az) * dist + Math.cos(CAM.az) * r, y, camera.position.z - Math.cos(CAM.az) * dist - Math.sin(CAM.az) * r) }
// where a hand has to be on the drawing (from the shoulders, canvas pixels) so it touches world point m on screen
const reach = (p, m) => { const o = p.mesh.position, c = camera.position, a = Math.atan2(c.x - o.x, c.z - o.z), n = new V3(Math.sin(a), 0, Math.cos(a)), d = m.clone().sub(c), k = o.clone().sub(c).dot(n) / d.dot(n), h = c.clone().addScaledVector(d, k).sub(o); return [(h.x * Math.cos(a) - h.z * Math.sin(a)) / p.scale, 1500 - h.y / p.scale - 742] }
const cam = (p, d, fov, sx, sy, az = 0, el = 0, shake = 0, t = 0) => {
  CAM.az = az; CAM.sx = sx; camera.fov = fov; dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); camera.position.copy(p).addScaledVector(dir, d); camera.lookAt(p)
  const q = shake * 26; camera.setViewOffset(1080, 1920, (0.5 - sx) * 1080 + Math.sin(t * 71) * q, (0.5 - sy) * 1920 + Math.cos(t * 83) * q, 1080, 1920); camera.updateMatrixWorld() }
const v = (x, y, z) => new V3(x, y, z)
const at = (p, x, y, z) => { p.mesh.visible = true; p.mesh.position.set(x, y, z) }
const act = (p, t, o) => { if (o.blink === undefined && [4, 9, 12, 15].includes(TL.shot)) o.blink = 1; p.mesh.rotation.set(0, 0, 0); p.update(t, camera, { light: LT.L, ...o }) }
const flat = (p, d, tilt = 0) => { const y = d.clone().normalize(), n = v(0, 1, 0), x = new V3().crossVectors(y, n), y2 = y.multiplyScalar(Math.cos(tilt)).addScaledVector(n, Math.sin(tilt)), z = new V3().crossVectors(x, y2); p.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y2, z)); return y2 }
const mouth = (who, t) => { for (const l of TL.lines) if (l.who === who && t >= l.start && t < l.start + l.dur) return l.env[Math.floor((t - l.start) * 30)] || 0; return 0 }
const hit = (a, t, d = 0.35) => t < a ? 0 : Math.max(0, 1 - (t - a) / d)
const pulse = (t, r) => Math.abs(Math.sin(t * r * Math.PI))

// ---------------------------------------------------------------- the shots: (t, x = seconds in the shot, u = 0..1) -> focus point
const SHOTS = {
  1(t, x, u) { setMood('evening'); street.near.visible = false
    at(gus, 0, 0, 0); at(shad, 0.6, 0, -1.8); fx.look({ aperture: 0.6 }); cam(v(0, 1.4, 0), 4.55 - u * 0.2, 30, 0.35, 0.46, 0.06 + u * 0.05, -0.06); past(street.nearLeaf, -1.18 - u * 0.5, 1.5, 0.5)
    const b = pulse(t, 2) * 0.09; shad.mesh.position.y = b
    act(gus, t, { pose: 'stand', to: { r: [225, 60], br: 1.2, lean: -0.03 }, k: 1, mood: x < 1.25 ? 'smug' : 'proud', turn: x < 1.25 ? 0.1 : 0.45, look: [ease(1.2, 1.35, x) * 0.8, 0], talk: mouth('HERO', t), prop: (g, h) => billProp(g, h, '$10', 1, Math.sin(t * 7) * 0.1), tilt: Math.sin(t * 5) * 0.03 })
    act(shad, t, { pose: 'cheer', to: { l: [-255, -20], r: [235, -330], bl: -0.9, br: 0.7, gr: 'open', fl: [-130, 0], fr: [130, 0] }, k: 1, mood: 'happy', lean: Math.sin(t * 6.28) * 0.08, look: [-0.3, 0] })
    picketS.visible = true; picketS.position.set(0.45, 1.42 + b, -1.86); picketS.scale.setScalar(0.98); picketS.rotation.set(0, 0, -0.06 + Math.sin(t * 6.28) * 0.07); return gus.face() },
  2(t, x, u) { setMood('evening'); LOW = [0.14, 0.08, 480, 0.15]; street.wall.visible = true; const X = -0.5 + u * 0.55
    at(shad, X - 0.32, pulse(t, 2) * 0.05, 0.1); at(ann, X + 0.4, pulse(t + 0.2, 2) * 0.04, -0.25); cam(v(X + 0.05, 1.35, 0), 4.8 - u * 0.12, 36, 0.47, 0.555, 0.28 + u * 0.12, -0.1); past(street.near, 0.1 - u * 0.6, 1.25)
    act(shad, t, { pose: 'carry', to: { l: [-200, -330], r: [200, -330], bl: -0.35, br: 0.35, gl: 'flat', gr: 'flat', fl: [-150 + 260 * walk(t), -30 * walk(t)], fr: [150 - 260 * walk(t), -30 + 30 * walk(t)] }, k: 1, mood: 'proud', turn: 0.4, look: [0.5, 0] })
    act(ann, t, { pose: 'walk1', to: 'walk2', k: walk(t + 0.1), mood: x < 0.7 ? 'happy' : 'hopeful', turn: -0.5, look: [-0.8, -0.2] })
    stack.visible = true; stack.children.forEach((c, i) => { c.position.x = Math.sin(t * 6.28 + i * 0.5) * 0.025 * i; c.rotation.z = Math.sin(t * 6.28 + i * 0.6) * 0.03 * (i + 1) }); stack.position.set(X - 0.32, 1.74 + pulse(t, 2) * 0.05, 0.1); stack.rotation.y = shad.mesh.rotation.y; stack.scale.setScalar(0.76)
    setHearts(t, X + 0.55, 1.75, -0.2, 5, 0.6); return shad.face() },
  3(t, x, u) { setMood('evening'); street.near.visible = false; at(gus, -0.4, 0, 0.2); cam(v(-0.4, 1.4, 0.2), 3.05 - u * 0.3, 30, 0.5, 0.42, 0.12 - u * 0.12, -0.03)
    act(gus, t, { pose: 'stand', to: { r: [260, 40], l: [-280, 40], bl: -1.1, br: 1.1 }, k: backOut(0, 0.22, x), mood: x < 0.75 ? 'laugh' : 'smug', turn: 0.05, look: [0, 0], talk: x < 0.75 ? mouth('HERO', t) : 0, tilt: Math.sin(t * 9) * 0.05, prop: (g, h) => { billProp(g, h, '$10', 3, Math.sin(t * 14) * 0.2) } })
    rain(t, x, -0.4, 0.5, 12, 1.2); return gus.face() },
  4(t, x, u) { setMood('gold'); office.near.position.set(-0.98, 0, 2.2); at(shad, 0, 0.24, -0.62); cam(v(0, 1.62, -0.6), 4.0 - u * 0.35, 34, 0.5, 0.335, -0.22 + u * 0.36, 0.06)
    const f = Math.sin(t * 50) * 26, lean = 0.02 + Math.sin(t * 12) * 0.03
    act(shad, t, { pose: { l: [-150, 205 + f], r: [150, 205 - f], bl: -1.3, br: 1.3 }, mood: x < 1 ? 'serious' : 'smug', look: x < 1 ? [Math.sin(t * 14) * 0.5, 0.5] : [0, 0], lean, front: (g, m) => tie(g, m, lean) })
    papers.forEach((p, i) => { p.visible = true; const q = (t * 0.9 + hash(i * 3)) % 1, s = i % 2 ? 1 : -1; p.position.set(s * (0.3 + q * (0.5 + hash(i) * 0.6)), 1.0 + Math.sin(q * 2.6) * (0.8 + hash(i * 7) * 0.7), -0.45 + (hash(i * 5) - 0.3) * 0.7); p.rotation.set(q * 7 + i, q * 5, i) }); return shad.face() },
  5(t, x, u) { setMood('gold'); at(shad, 0.14, 0.78, -0.2); at(boss, -0.42, 0, 0.55); cam(v(-0.04, 1.6, 0), 4.95 - u * 0.2, 36, 0.525, 0.46, 0.36 - u * 0.16, -0.16 + u * 0.03, hit(ev.crown, t), t); office.near2.visible = false; LOW = [-0.25, 0.2, 380, 0.25]; past(office.near, 1.2 + u * 1.2, 1.4)
    const c = ev.crown, on = t > c
    act(shad, t, { pose: 'hips', to: 'cheer', k: backOut(c, c + 0.22, t), mood: on ? 'laugh' : 'smug', look: [0, on ? 0 : -0.3], lean: Math.sin(t * 6) * 0.03, squash: hit(c, t, 0.25) * 0.09, front: (g, m) => { g.save(); tie(g, m, 0); g.restore(); crownDraw(g, -700 * (1 - ease(c - 0.25, c, t))) } })
    const s = Math.sin(t * 7); act(boss, t, { pose: { l: [90 + s * 50, 150], r: [190 + s * 60, 230], bl: 0.8, br: 0.8, fl: [-100, 0], fr: [100, 0], lean: 0.08 }, mood: 'sad', turn: 0.3, look: [0.5, -0.7], tear: true, prop: (g, h) => mop(g, h) })
    if (on) rain(t, t - c + 0.35, 0, 0, 34, 2.2); return shad.face() },
  6(t, x, u) { const off = t > ev.off, fl = !off && t > ev.off - 0.22 && Math.sin(t * 90) > 0; setMood(off ? 'dark' : 'lit'); const p = off || fl; room.bl.material.emissiveIntensity = p ? 0.05 : 3.2; room.pl.intensity = p ? 0 : 9; if (fl) key.intensity *= 0.35
    room.bulb.rotation.z = Math.sin(t * 2.2) * 0.05; at(gus, 0.02, 0.12, -0.62); cam(v(0.02, 1.27, -0.6), 3.6 - u * 0.4, 32, 0.49, 0.42, 0.14 - u * 0.2, 0.03)
    const slurp = ease(0.15, 0.6, x)
    act(gus, t, { pose: 'sit', to: { l: [-215, 150], r: [235, 70 - 45 * slurp], bl: -1.1, br: 1.1, fl: [160, -150], fr: [300, -150], hip: [0, 150] }, k: 1, mood: off ? (t > ev.off + 0.95 ? 'sad' : 'deadpan') : 'bored', look: off ? [0, 0] : [ease(0.9, 1.05, x) * 0.0, 0.25 - ease(0.7, 0.9, x) * 0.25], talk: mouth('HERO', t), blink: off && t < ev.off + 0.42 && t > ev.off + 0.3 ? 0 : undefined, tilt: off ? 0.05 : 0, prop: (g, h) => noodles(g, h, t) }); return gus.face() },
  7(t, x, u) { setMood('night'); dinner(); LOW = [0.1, 0.08, 240, 0.2]; street.wall.visible = true; cam(v(0, 1.25, -0.1), 4.6 - u * 0.12, 34, 0.485, 0.46, 0.26 + u * 0.18, -0.03); past(street.near, 0.08 - u * 0.6, 1.25)
    act(shad, t, { pose: 'stand', to: { l: [-190, 260], r: [230, 70 - pulse(t, 1) * 40], br: 1.1 }, k: backOut(0.1, 0.35, x), mood: x < 0.9 ? 'smug' : 'happy', turn: 0.5, look: [0.8, 0], front: (g, m) => tie(g, m), prop: (g, h) => glass(g, h) })
    act(ann, t, { pose: 'beg', to: { l: [-70, 40], r: [70, 40], bl: -1.3, br: 1.3 }, k: backOut(0.5, 0.75, x), mood: x < 0.6 ? 'hopeful' : 'laugh', turn: -0.5, look: [-0.8, 0], tilt: -0.08 + Math.sin(t * 4) * 0.04 }); setHearts(t, 0, 1.55, 0.1, 7, 1.0); return shad.face() },
  8(t, x, u) { setMood('night'); dinner(); at(shad, -0.5, 0.0, -1.0); at(ann, 0.2, -0.05, 0.1); LOW = [-0.2, 0.07, 230, 0.2]; street.wall.visible = true; cam(v(0.2, 1.24, 0.1), 3.55 - u * 0.2, 30, 0.61, 0.44, 0.1 + u * 0.07, -0.05); past(street.near, 0 - u * 0.5, 1.3)
    act(shad, t, { pose: 'think', mood: x < 0.85 ? 'serious' : 'smug', turn: 0.4, look: x < 0.85 ? [0.9, 0] : [0.1, 0], tilt: Math.sin(t * 9) * 0.1, front: (g, m) => tie(g, m, -0.04) })
    act(ann, t, { pose: 'beg', to: { l: [-60, 70], r: [60, 70], bl: -1.3, br: 1.3 }, k: 1, mood: x < 0.75 ? 'happy' : 'hopeful', turn: x < 0.8 ? 0 : -0.5, look: x < 0.8 ? [0, 0] : [-0.8, 0], talk: mouth('ANN', t), tilt: 0.06 + Math.sin(t * 5) * 0.04 }); setHearts(t, 0.0, 1.45, -0.2, 6, 1.2); return ann.face() },
  9(t, x, u) { setMood('bushes'); street.near.visible = false; street.hide.visible = true; const up = backOut(0, 0.24, x), end = TL.lines[9].start + TL.lines[9].dur, dn = ease(end + 0.12, end + 0.34, t) * 0.0
    street.hide.position.x = -0.9; street.hide.rotation.z = Math.sin(t * 40) * 0.02 * hit(ev.bush, t, 0.5); at(gus, -0.9, -1.1 + 0.86 * up - dn, 0); cam(v(-0.9, 1.17, 0), 3.35 - ease(0.1, 0.5, x) * 0.35, 30, 0.5, 0.42, 0.1 - u * 0.1, 0.02, mouth('HERO', t) * 0.18, t)
    act(gus, t, { pose: 'shock', to: { l: [-300, 40], r: [300, 40], bl: -1, br: 1, gl: 'open', gr: 'open' }, k: 0.5 + 0.5 * Math.sin(t * 12), mood: t < end ? 'angry' : 'deadpan', turn: t < end ? Math.sin(t * 5) * 0.12 : 0, look: [0, 0], front: undefined, talk: 0, ...(t < end ? { mood: { brow: [-26, 0.42], eye: 0.85, pupil: 0.7, mouth: 'flat', m: 1.3 }, talk: 0.12 + mouth('HERO', t) } : {}), front: (g) => leaves(g) }); return gus.face() },
  10(t, x, u) { setMood('red'); office.near2.visible = false; at(gus, -0.42, 0, 0.6); at(shad, 0.42, 0, 0.6); cam(v(0, 1.3, 0.6), 4.75 - u * 0.12, 34, 0.48, 0.45, 0.26 + u * 0.16, -0.13, hit(ev.point, t) * 0.7, t); past(office.near, -0.3 - u * 1.3, 1.25)
    const k = backOut(ev.point, ev.point + 0.18, t)
    act(gus, t, { pose: 'hips', to: { l: [-190, 270], r: [395, 40], bl: -1, br: 0.2, gr: 'point', fl: [-120, 0], fr: [110, 0], lean: 0.05 }, k, mood: 'angry', turn: 0.5, look: [0.8, 0], talk: 0, squash: hit(ev.point, t, 0.2) * 0.06 + pulse(t, 3) * 0.02, tilt: Math.sin(t * 16) * 0.025 })
    act(shad, t, { pose: 'cross', mood: x < 0.9 ? 'bored' : 'smug', turn: -0.4, look: [-0.7, x < 0.9 ? 0 : 0.1], front: (g, m) => { crownDraw(g, 0) }, tilt: 0.04 }); return gus.face() },
  11(t, x, u) { setMood('red'); office.near.visible = false; at(shad, 0.1, 0, 0.6); cam(v(0.1, 1.4, 0.6), 3.55 - u * 0.3, 30, 0.43, 0.44, -0.16 + u * 0.2, -0.16)
    const k = backOut(0.04, 0.26, x); act(shad, t, { pose: 'stand', to: { r: [335, -235], l: [-165, 250], bl: -1.5, br: 1.2 }, k, mood: x < 0.6 ? 'bored' : 'smug', turn: x < 0.6 ? -0.25 : 0.05, look: [x < 0.6 ? -0.6 : 0, 0], talk: mouth('SHADOW', t), tilt: -0.04 + u * 0.08, front: (g, m) => { g.save(); tie(g, m); g.restore(); crownDraw(g, 0) }, prop: (g, h) => keys(g, h, t) }); return shad.face() },
  12(t, x, u) { setMood('cold'); office.near.visible = false; at(gus, 0, 0, 0.7); const p = ev.paper, k = backOut(p, p + 0.2, t); cam(v(0, 1.4, 0.7), 3.3 - ease(0, 1.7, x) * 0.55, 30, 0.5, 0.42, 0.05 - u * 0.08, 0.03, hit(p + 0.12, t) * 0.8, t)
    const w = t > p + 0.35; act(gus, t, { pose: 'stand', to: 'shock', k: backOut(p + 0.3, p + 0.5, t), mood: w ? 'terrified' : 'worried', sweat: true, turn: w ? 0 : 0.2, look: w ? [Math.sin(t * 60) * 0.05, 0] : [0.7, 0.4], tear: x > 1.4, tilt: Math.sin(t * 45) * 0.012 * (w ? 1 : 0) })
    rentCard.visible = true; rentCard.position.set(0.02 + (1 - k) * 1.2, 0.675 + ease(0, 1.7, x) * 0.135, 1.12); rentCard.rotation.set(0, -0.12, -0.05 + Math.sin(t * 5) * 0.03); rentCard.scale.setScalar(0.43); return gus.face() },
  13(t, x, u) { setMood('gold'); office.near.visible = false; const s = t > ev.shake ? Math.sin((t - ev.shake) * 28) * 0.05 * hit(ev.shake, t, 1.3) : 0, k = backOut(ev.shake - 0.22, ev.shake, t)
    at(gus, -0.43, 0, 0.7); at(shad, 0.43, 0, 0.7); cam(v(0, 1.3, 0.7), 4.85 - u * 0.1, 34, 0.52, 0.42, -0.26 - u * 0.16, -0.13); past(office.near2, 1.2 + u * 1.5, 1.25)
    const m = v(0, 0.98 + s, 0.7), hg = reach(gus, m), hs = reach(shad, m); hg[0] -= 20; hs[0] += 20
    act(gus, t, { pose: 'slump', to: { l: [-190, 300], r: hg, br: 0.2, fl: [-110, 0], fr: [90, 0] }, k, mood: x < 0.75 ? 'confused' : 'hopeful', tear: x > 0.95, turn: 0.45, look: [0.8, 0] })
    act(shad, t, { pose: 'hips', to: { l: hs, r: [165, 250], br: 1.5, bl: -0.2, fl: [-90, 0], fr: [110, 0] }, k, mood: x < 1.35 ? 'happy' : 'smug', turn: x < 1.35 ? -0.45 : 0, look: x < 1.35 ? [-0.8, 0] : [0, 0], front: (g, m) => { crownDraw(g, 0) } }); return gus.face() },
  14(t, x, u) { setMood('evening'); street.near.visible = false; const X = -0.42 + u * 0.12, by = pulse(t, 1.67)
    at(shad, X, by * 0.04, 0.35); at(ann, X + 1.05, 0.08 + by * 0.03, -2.4); at(gus, X + 0.05, 0.035, 0.42); fx.look({ aperture: 0.6 }); const go = ease(0.6, 1.2, x), face = gus.mesh.position.clone().addScaledVector(v(0.608, 0.199, -0.764), 1.41)   // open on the sign, then crane down on his face
    cam(v(X + 0.42, 0.62, 0.1).lerp(face, go), 6.2 - go * 2.7 - u * 0.1, 34, 0.5 + go * 0.09, 0.56 - go * 0.15, -0.04 + u * 0.12, 0.56 + go * 0.34, hit(ev.flat, t) * 0.7, t); street.nearLeaf.visible = false
    const w = walk(t, 0.835 * 2), P = { fl: [-120 + 230 * w, 0], fr: [120 - 230 * w, 0] }
    act(shad, t, { pose: { ...P, l: [-165, 250], bl: -1.5, r: [235, 20], br: 0.9 }, mood: x < 0.8 ? 'smug' : 'laugh', turn: 0.35, look: [0.4, 0], front: (g, m) => crownDraw(g, 0) })
    act(ann, t, { pose: 'cheer', to: 'beg', k: 0.5 + 0.5 * Math.sin(t * 8), mood: 'laugh', turn: -0.4, look: [-0.6, 0.4] })
    act(gus, t, { pose: { ...P, l: [-165, 250], bl: -1.5, r: [235, 20], br: 0.9 }, mood: x < 0.7 ? 'shocked' : 'deadpan', look: [0, 0], turn: 0, light: { ...LT.L } }); flat(gus, v(0.62, 0, -0.78), 0.2); 
    picketH.visible = true; picketH.scale.setScalar(0.92); picketH.position.set(X + 0.3, 1.3 + by * 0.05, 0.42); picketH.rotation.set(0.08, 0, 0.24 + Math.sin(t * 5.2) * 0.06); return face },
  15(t, x, u) { setMood('evening'); street.near.visible = false; at(gus, -0.2, 0.05, 1.7); const c = ev.coin, d = v(0.05, 0, -1); at(ann, 0.62, 0.08, -1.0); at(shad, -0.75, 0.08, -1.0)
    act(gus, t, { pose: 'stand', mood: t < c ? 'deadpan' : t < c + 0.4 ? 'dizzy' : x < 2.0 ? 'deadpan' : 'smug', talk: mouth('HERO', t), look: t < c ? [0, -0.5 * ease(c - 0.4, c - 0.1, t)] : [0, 0], blink: t > c && t < c + 0.12 ? 0 : undefined, squash: hit(c, t, 0.2) * 0.08 })
    const y2 = flat(gus, d, 0.42), f = gus.mesh.position.clone().addScaledVector(y2, 1.41); key.intensity = 135; fx.look({ aperture: 0.7 }); cam(f, 3.45 - u * 0.35, 30, 0.5, 0.45, -0.05 + u * 0.1, 0.78, hit(c, t, 0.25) * 0.6, t)
    act(shad, t, { pose: 'walk1', to: 'walk2', k: walk(t, 1), mood: 'happy', turn: 0.4, look: [0.8, 0], front: (g) => crownDraw(g, 0) }); act(ann, t, { pose: 'walk1', to: 'walk2', k: walk(t + 0.2, 1), mood: 'laugh', turn: -0.4, look: [-0.8, 0] })
    // the coin: falls on his forehead, bounces away
    const fh = gus.mesh.position.clone().addScaledVector(y2, 1.6); coin.visible = t > c - 0.45; const q = t - c; if (q < 0) coin.position.set(fh.x, fh.y + 0.05 + q * q * 9, fh.z + 0.05); else coin.position.set(fh.x + q * 0.75, Math.max(0.03, fh.y + 0.05 + q * 2.6 - q * q * 6), fh.z + 0.05 + q * 0.4); coin.rotation.set(Math.PI / 2 - 0.5 + (q < 0.75 ? q * 14 : 0), q < 0.75 ? q * 5 : 0, 0); if (q > 0.75) { coin.rotation.set(0, 0, 0) }
    return f },
}
const dinner = () => { street.table.visible = street.candle.visible = true; street.candle.intensity = 2.2 + Math.sin(TL.now * 17) * 0.3; at(shad, -0.4, -0.05, -0.1); at(ann, 0.4, -0.05, -0.1) }
const rain = (t, x, cx, cz, n, w) => bills.forEach((b, i) => { b.visible = i < n; const q = (x * (0.55 + hash(i) * 0.25) + hash(i * 3)) % 1; if (x * (0.55 + hash(i) * 0.25) + hash(i * 3) < 0.75) b.visible = b.visible && x > 0.12 * hash(i * 9); b.position.set(cx + (hash(i * 7) - 0.5) * w + Math.sin(t * 3 + i) * 0.1, 3.2 - q * 3.2, cz + (hash(i * 11) - 0.65) * 1.5); b.rotation.set(t * 3 + i, i * 2 + t, t * 2 + i) })
const stack = new THREE.Group(); scene.add(stack); { let y = 0; for (const [s, c] of [[0.46, '#B98348'], [0.4, '#A8743E'], [0.34, '#C9965A']]) { const q = new THREE.Group(); q.add(crate(s, c)); q.position.y = y; y += s + 0.005; stack.add(q) } const top = stack.children[2]; for (let i = 0; i < 6; i++) { const b = ball(0.075, std(['#E8485C', '#7BC45A', '#FF8F5C'][i % 3], { roughness: 0.4 })); b.position.set(-0.11 + (i % 3) * 0.11, 0.37 + (i > 2 ? 0.05 : 0), i > 2 ? -0.06 : 0.07); top.add(b) } const bag = cyl(0.035, 0.035, 0.42, std('#D9A05A')); bag.position.set(0.1, 0.5, 0); bag.rotation.z = -0.4; top.add(bag) }
const INK = '#17130F'
function mop(g, h) { g.lineCap = 'round'; const L = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(h.x - 60, h.y - 330); g.lineTo(h.x + 90, 1440); g.stroke() }; L(38, INK); L(18, '#C99A62'); g.fillStyle = '#E9E2D4'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(h.x + 40, 1420); g.lineTo(h.x + 140, 1420); g.lineTo(h.x + 190, 1500); g.lineTo(h.x - 10, 1500); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(h.x, h.y, 34, 0, 7); g.fill(); g.stroke() }
function noodles(g, h, t) { const l = h.left; g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#E9E2D4'; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(l.x - 40, l.y - 95); g.lineTo(l.x + 130, l.y - 95); g.lineTo(l.x + 105, l.y + 70); g.lineTo(l.x - 15, l.y + 70); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#D8452E'; g.fillRect(l.x - 24, l.y - 40, 138, 40); g.fillStyle = '#FFF'; g.lineWidth = 12; g.beginPath(); g.arc(l.x - 14, l.y, 34, 0, 7); g.fill(); g.stroke()
  g.lineWidth = 14; g.strokeStyle = INK; for (const d of [0, 26]) { g.beginPath(); g.moveTo(h.x + 60, h.y - 40 + d); g.lineTo(h.x - 150, h.y - 70 + d); g.stroke() } for (let i = 0; i < 4; i++) for (const [w, c] of [[20, INK], [10, '#FFE08A']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(h.x - 145 + i * 24, h.y - 70); g.quadraticCurveTo(h.x - 145 + i * 24 + Math.sin(t * 5 + i) * 22, h.y - 10, h.x - 140 + i * 20 + Math.sin(t * 4 + i) * 16, h.y + 55 + i * 8); g.stroke() } g.fillStyle = '#FFF'; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.arc(h.x, h.y, 34, 0, 7); g.fill(); g.stroke() }
function glass(g, h) { g.strokeStyle = '#F4EFFF'; g.lineWidth = 9; g.fillStyle = '#D8465E'; g.beginPath(); g.moveTo(h.x - 42, h.y - 150); g.quadraticCurveTo(h.x - 40, h.y - 60, h.x, h.y - 55); g.quadraticCurveTo(h.x + 40, h.y - 60, h.x + 42, h.y - 150); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(h.x, h.y - 55); g.lineTo(h.x, h.y + 40); g.stroke() }
function keys(g, h, t) { g.save(); g.translate(h.x, h.y + 10); g.rotate(Math.sin(t * 7) * 0.3); g.scale(0.74, 0.74); g.lineCap = g.lineJoin = 'round'; const d = () => { g.beginPath(); g.arc(0, 40, 34, 0, 7); g.moveTo(0, 74); g.lineTo(0, 100); g.moveTo(44, 142); g.arc(0, 142, 44, 0, 7); g.moveTo(0, 186); g.lineTo(0, 330); g.moveTo(0, 325); g.lineTo(50, 325); g.moveTo(0, 275); g.lineTo(42, 275); g.stroke() }; g.strokeStyle = INK; g.lineWidth = 46; d(); g.strokeStyle = '#FFC93C'; g.lineWidth = 22; d(); g.restore() }
function leaves(g) { for (const [x, y, a] of [[430, 270, -0.6], [560, 170, 0.3], [800, 230, 0.9], [890, 330, 1.4]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#5FB56A'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(-58, 0, 0, -70); g.quadraticCurveTo(58, 0, 0, 60); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 55); g.lineTo(0, -30); g.stroke(); g.restore() } }

const capEl = document.getElementById('cap')
function caption(t) { const c = TL.captions.find((q) => t >= q.start && t < q.end); if (!c) { capEl.innerHTML = ''; return } const s = 0.75 + 0.25 * backOut(0, 0.13, t - c.start); capEl.innerHTML = c.words.map((w) => `<span class="${w.key ? 'k' : ''}">${w.w}</span>`).join(' '); capEl.style.transform = `translateY(-50%) scale(${s * (c.words.some((w) => w.key) ? 1.06 : 1)})` }

await document.fonts.ready
window.render = (t) => {
  TL.now = t; const s = TL.shots.find((q) => t < q.end - 1e-4) || TL.shots.at(-1), x = Math.max(0, t - s.start); TL.shot = s.id
  people.forEach((p) => { p.mesh.visible = false }); for (const o of [...bills, ...papers, ...hearts, picketS, picketH, coin, rentCard, stack, street.table, street.candle, street.hide, street.wall]) o.visible = false
  for (const o of [street.near, street.nearLeaf, office.near, office.near2]) o.visible = true
  office.plate.forEach((o) => { o.visible = s.id < 10 })
  fx.flash = 0; fx.fade = 0; LOW = null; fx.look({ aperture: 1.4 }); const f = SHOTS[s.id](t, x, x / (s.end - s.start)); LT.set.ticks.forEach((o) => o.tick(t))
  ;[gus, shad].forEach((p, i) => { const lying = p === gus && s.id >= 14; blobs[i].visible = p.mesh.visible && ![4, 6, 7, 8, 9].includes(s.id) && !lying; const y = p.mesh.position.y; blobs[i].position.set(p.mesh.position.x, (y > 0.5 ? 0.79 : LT.set === office ? 0.03 : s.id === 15 ? 0.095 : 0.016), p.mesh.position.z + 0.02) })
  // the lamps turn with the camera, so the lit side on screen is always the side the people are drawn with
  const sd = LT.L.side, ka = CAM.az + sd * 0.69, ba = CAM.az + Math.PI + sd * 0.64; key.position.set(f.x + Math.sin(ka) * 4.7, f.y + 3.4, f.z + Math.cos(ka) * 4.7); key.target.position.copy(f); back.position.set(f.x + Math.sin(ba) * 5, f.y + 2.5, f.z + Math.cos(ba) * 5)
  low.intensity = LOW ? LOW[2] : 0; low.color.copy(key.color); if (LOW) { key.intensity *= LOW[3]; low.position.set(f.x + Math.sin(LOW[0]) * 7, f.y + Math.sin(LOW[1]) * 7, f.z + Math.cos(LOW[0]) * 7); low.target.position.copy(f) }; back.target.position.copy(f)
  fx.render(t, f); caption(t); return s.id }
