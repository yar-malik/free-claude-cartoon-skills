// film.js: the movie-camera finish for InkMan worlds. One scene render, then contact shadows (SSAO), depth of field that
// knows the cut-out shape of the drawn people, glow, grade, vignette and grain. Deterministic.
//   import { film } from './film.js'
//   const fx = film(renderer, scene, camera)           // renderer is 1080x1920, pixel ratio 1
//   fx.render(t, joe.face())                           // last line of window.render(t); the 2nd value = what is sharp
//   fx.look({ aperture: 1.4, exposure: 1.1, bloom: .2, warm: .05, sat: 1.15, vignette: .35 })   // change per shot
//   fx.flash = 0..1 (white flash)   fx.fade = 0..1 (to black)
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const COMMON = `uniform sampler2D tColor, tDepth; uniform mat4 uInv; uniform vec2 uRes; uniform float uNear, uFar; varying vec2 vUv;
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).r; vec4 p = uInv * vec4(uv * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; }`
const AO = COMMON + `uniform float uRadius, uProj;
  void main(){ vec3 P = viewPos(vUv); if (-P.z > uFar * .9) { gl_FragColor = vec4(1.); return; }
    vec2 px = 1. / uRes;
    vec3 r = viewPos(vUv + vec2(px.x,0.)) - P, l = P - viewPos(vUv - vec2(px.x,0.)), u = viewPos(vUv + vec2(0.,px.y)) - P, d = P - viewPos(vUv - vec2(0.,px.y));
    vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(u.z) < abs(d.z) ? u : d; vec3 cr = cross(dx, dy); float cl = length(cr); if (!(cl > 1e-12)) { gl_FragColor = vec4(1.); return; } vec3 N = cr / cl;
    float rot = ign(gl_FragCoord.xy) * 6.2831, R = uRadius * uProj / -P.z, o = 0.;
    for (int i = 0; i < 18; i++) { float f = (float(i) + .5) / 18., a = rot + float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a) * uRes.x / uRes.y) * f * min(R, .16);
      vec3 v = viewPos(uv) - P; float q = dot(v, v); float w = smoothstep(uRadius * uRadius, 0., q); o += w * max(0., dot(v, N) - .007 * -P.z) / (sqrt(q) + .02); }
    float a1 = clamp(1. - o / 18. * 2.6, 0., 1.); gl_FragColor = vec4(vec3(a1 >= 0. ? a1 : 1.), 1.); }`
const DOF = COMMON + `uniform sampler2D tAO; uniform float uFocus, uAperture, uAO;
  float coc(float z){ return clamp(abs(z - uFocus) / z * uAperture, 0., 1.) * 20.; }
  vec3 col(vec2 uv){ vec3 c = clamp(texture2D(tColor, uv).rgb, vec3(0.), vec3(12.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); vec2 p = 1.5 / uRes; float a = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) a += texture2D(tAO, uv + vec2(x, y) * p).r; return c * mix(1., a / 9., uAO); }
  void main(){ float z0 = -viewPos(vUv).z, c0 = coc(z0); vec3 acc = col(vUv); float tot = 1., rot = ign(gl_FragCoord.xy) * 6.2831;
    for (int i = 1; i <= 44; i++) { float rd = sqrt(float(i) / 44.) * 20., a = rot + float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * rd / uRes;
      float z = -viewPos(uv).z, c = coc(z); if (z > z0) c = min(c, c0 * 1.6); float m = smoothstep(rd - 1.2, rd + 1.2, c); acc += mix(acc / tot, clamp(texture2D(tColor, uv).rgb, vec3(0.), vec3(12.)) * mix(1., texture2D(tAO, uv).r, uAO), m); tot += 1.; }
    gl_FragColor = vec4(acc / tot, 1.); }`
const END = `uniform sampler2D tColor; uniform float uTime, uVig, uGrain, uWarm, uCon, uSat, uFlash, uFade, uExp; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime * 7.13) * 43758.5453); }
  vec3 tone(vec3 x){ x *= uExp; float s = .76 - .04, d = .15; float m = min(x.r, min(x.g, x.b)); float o = m < .08 ? m - 6.25 * m * m : .04; x -= o; float p = max(x.r, max(x.g, x.b)); if (p < s) return x; float dd = 1. - s; float np = 1. - dd * dd / (p + dd - s); x *= np / p; float g = 1. - 1. / (d * (p - np) + 1.); return mix(x, vec3(np), g); }
  void main(){ vec3 c = tone(texture2D(tColor, vUv).rgb); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, uSat); c = mix(c, c * c * (3. - 2. * c), uCon);
    c = mix(c, c * vec3(1. + uWarm, 1., 1. - uWarm), smoothstep(.25, .9, l)); c = mix(c, c * vec3(1. - uWarm * .8, 1., 1. + uWarm * 1.4), 1. - smoothstep(.05, .45, l));
    vec2 d = vUv - .5; d.x *= .7; c *= 1. - uVig * smoothstep(.28, .78, length(d)); c += (h(vUv * vec2(1080., 1920.)) - .5) * uGrain;
    c = mix(c, vec3(1.), uFlash) * (1. - uFade); gl_FragColor = vec4(c, 1.); }`

export function film(renderer, scene, camera, o = {}) {
  const W = o.width || 1080, H = o.height || 1920, res = new THREE.Vector2(W, H)
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace   // film.js does both at the end
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const hf = { type: THREE.HalfFloatType }
  const rt = new THREE.WebGLRenderTarget(W, H, { ...hf, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType)
  const aoRT = new THREE.WebGLRenderTarget(W / 2, H / 2), dofRT = new THREE.WebGLRenderTarget(W, H, hf), dummy = new THREE.WebGLRenderTarget(W, H, hf)
  const base = () => ({ tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uInv: { value: camera.projectionMatrixInverse }, uRes: { value: res }, uNear: { value: camera.near }, uFar: { value: camera.far } })
  const mk = (frag, u) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }))
  const ao = mk(AO, { ...base(), uRadius: { value: o.aoRadius ?? 0.45 }, uProj: { value: 1 } })
  const dof = mk(DOF, { ...base(), tAO: { value: aoRT.texture }, uFocus: { value: 5 }, uAperture: { value: o.aperture ?? 1 }, uAO: { value: o.ao ?? 0.85 } })
  const bloom = new UnrealBloomPass(res.clone(), o.bloom ?? 0.16, 0.5, o.bloomThreshold ?? 1.9)
  const end = mk(END, { tColor: { value: dofRT.texture }, uTime: { value: 0 }, uVig: { value: o.vignette ?? 0.34 }, uGrain: { value: 0.035 }, uWarm: { value: o.warm ?? 0.045 }, uCon: { value: o.contrast ?? 0.3 }, uSat: { value: o.sat ?? 1.14 }, uFlash: { value: 0 }, uFade: { value: 0 }, uExp: { value: o.exposure ?? 1 } })
  const tmp = new THREE.Vector3()
  return {
    flash: 0, fade: 0,
    look(p = {}) { const u = end.material.uniforms, m = { exposure: 'uExp', warm: 'uWarm', sat: 'uSat', vignette: 'uVig', contrast: 'uCon', grain: 'uGrain' }; for (const k in m) if (p[k] != null) u[m[k]].value = p[k]; if (p.aperture != null) dof.material.uniforms.uAperture.value = p.aperture; if (p.bloom != null) bloom.strength = p.bloom; if (p.ao != null) dof.material.uniforms.uAO.value = p.ao },
    render(t = 0, focus = null) {
      camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      ao.material.uniforms.uProj.value = camera.projectionMatrix.elements[0] / 2
      dof.material.uniforms.uFocus.value = Math.max(0.2, focus ? -tmp.copy(focus).applyMatrix4(camera.matrixWorldInverse).z : 5)
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera)
      renderer.setRenderTarget(aoRT); ao.render(renderer)
      renderer.setRenderTarget(dofRT); dof.render(renderer)
      if (bloom.strength > 0) bloom.render(renderer, dummy, dofRT, 0, false)
      const u = end.material.uniforms; u.uTime.value = Math.round(t * 30) / 30; u.uFlash.value = this.flash; u.uFade.value = this.fade
      renderer.setRenderTarget(null); end.render(renderer)
    },
  }
}
