// cinematic.js: the "movie camera" finish for a Three.js cartoon Short (free-claude-cartoon-skills).
// Soft contact shadows (ambient occlusion), depth of field focused on the face that matters, a gentle glow on bright
// things, a warm colour grade, a vignette and a little film grain. Deterministic: the same t gives the same frame.
//
//   import { cinematic } from './cinematic.js'
//   const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })
//   // in window.render(t), instead of renderer.render(scene, camera):
//   fx.setAperture(0.09)              // per shot: 0.09 for a close-up, 0.15-0.25 for a wide (everything is further away)
//   fx.vfx({ flash, bw, zoom, ca, center:[x,y], tint, dark })   per frame: white flash, impact frame (1 = black-white, -1 = inverted), zoom blur, colour split
//   fx.render(t, focusPoint)          // focusPoint = THREE.Vector3 of the face/subject the shot is about (optional)
//
// Needs three >= 0.160 as an ES module with "three/addons/" in the import map (see the skill's SKILL.md).
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

const Grade = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.035 },
    uWarm: { value: 0.04 }, uContrast: { value: 1.06 }, uSat: { value: 1.12 },
    uFlash: { value: 0 }, uBW: { value: 0 }, uZoom: { value: 0 }, uCA: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.55) }, uTint: { value: new THREE.Color(1, 1, 1) }, uDark: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uWarm, uContrast, uSat, uFlash, uBW, uZoom, uCA, uDark; uniform vec2 uC; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb; vec2 dv = vUv - uC;
      if (uZoom > .001) { float j = h(vUv*vec2(1080.,1920.)); vec3 a = vec3(0.); for (int i = 0; i < 18; i++) a += min(texture2D(tDiffuse, vUv - dv * uZoom * (float(i) + j) / 18.).rgb, vec3(8.)); col = a / 18.; }
      if (uCA > .0002) { col.r = texture2D(tDiffuse, vUv - dv * uCA * 2.).r; col.b = texture2D(tDiffuse, vUv + dv * uCA * 2.).b; }
      col *= uTint * (1. - uDark);
      if (abs(uBW) > .5) { float g = smoothstep(.16, .34, dot(col, vec3(.3, .6, .1))); col = vec3(uBW > 0. ? g : 1. - g) * 1.6; }
      float l = dot(col, vec3(0.2126,0.7152,0.0722));
      col = mix(vec3(l), col, uSat);                       // a bit more colour
      col = (col - 0.5*0.18) * uContrast + 0.5*0.18;      // contrast around mid grey (linear light)
      col *= vec3(1.0 + uWarm, 1.0, 1.0 - uWarm);          // warm highlights
      vec2 d = vUv - 0.5; d.x *= 0.75;
      col *= 1.0 - uVig * smoothstep(0.25, 0.75, length(d)); // vignette
      col += (h(vUv*vec2(1080.,1920.)) - 0.5) * uGrain * (0.4 + l); // film grain
      col += vec3(1., .97, 1.) * uFlash * 4.;
      gl_FragColor = vec4(max(col, 0.0), c.a);
    }`,
}

// Lens blur: a 160-tap golden-angle disc. Blur size follows a real lens (|1/focus - 1/z|), so the wall behind a close-up
// melts away while the whole face stays sharp, bright lamps turn into round discs, and the sharp hero never smears a
// halo into the background (samples that are in focus are not allowed to spread).
const LENS = `#include <common>
  #include <packing>
  varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float focus, aspect, aperture, maxblur, nearClip, farClip;
  float viewDist(vec2 p){ return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(tDepth, p)), nearClip, farClip); }
  float coc(float z){ return min(maxblur, max(0., abs(1./focus - 1./max(z, .05)) - .06/focus) * aperture); }
  vec3 tap(vec2 p){ vec3 c = texture2D(tColor, p).rgb; return any(isnan(c)) || any(isinf(c)) ? vec3(0.) : max(c, 0.); }   // one NaN pixel would become a black box in the glow
  void main(){
    float zc = viewDist(vUv), cc = coc(zc);
    vec3 col = tap(vUv); float tot = 1.;
    for (int i = 1; i < 160; i++) {
      float r = pow(float(i) / 160., .62) * maxblur, a = float(i) * 2.39996323;
      vec2 p = vUv + vec2(cos(a), sin(a) * aspect) * r;
      vec3 s = min(tap(p), vec3(12.)); float z = viewDist(p), c = coc(z);
      if (z > zc) c = min(c, cc * 2.);
      col += mix(col / tot, s, smoothstep(r - .0012, r + .0012, c)); tot += 1.;
    }
    gl_FragColor = vec4(col / tot, 1.);
  }`

export function cinematic(renderer, scene, camera, o = {}) {
  const W = o.width || 1080, H = o.height || 1920
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }))
  composer.setPixelRatio(1); composer.setSize(W, H)
  composer.addPass(new RenderPass(scene, camera))
  let ao = null
  if (o.ao !== false) {
    ao = new GTAOPass(scene, camera, W, H)
    ao.updateGtaoMaterial({ radius: o.aoRadius ?? 0.35, distanceExponent: 1, thickness: 1, scale: 1, samples: 16 })
    ao.blendIntensity = o.aoStrength ?? 0.7
    composer.addPass(ao)
  }
  let bokeh = null
  if (o.dof !== false) {
    bokeh = new BokehPass(scene, camera, { focus: 5, aperture: o.aperture ?? 0.09, maxblur: o.maxBlur ?? 0.02 })
    bokeh.materialBokeh.fragmentShader = LENS; bokeh.materialBokeh.needsUpdate = true
    composer.addPass(bokeh)
  }
  if (o.bloom !== false) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? 0.12, 0.4, o.bloomThreshold ?? 1.25))
  const grade = new ShaderPass(Grade); composer.addPass(grade)
  composer.addPass(new OutputPass())   // tone mapping (renderer.toneMapping, e.g. ACES) + sRGB happen here
  // things marked userData.fx (glass skin, glow, dust, labels) stay out of the contact-shadow and lens-blur passes
  for (const p of [ao, bokeh]) if (p) { const r = p.render.bind(p); p.render = (...a) => { const h = []; scene.traverse((q) => { if (q.visible && q.userData.fx) { q.visible = false; h.push(q) } }); r(...a); for (const q of h) q.visible = true } }
  const tmp = new THREE.Vector3()
  return {
    composer, bokeh,
    vfx(v = {}) { const u = grade.uniforms; u.uFlash.value = v.flash || 0; u.uBW.value = v.bw || 0; u.uZoom.value = v.zoom || 0; u.uCA.value = v.ca || 0; u.uDark.value = v.dark || 0; if (v.center) u.uC.value.set(...v.center); u.uTint.value.set(v.tint ?? 0xffffff) },
    setAperture(a) { if (bokeh) bokeh.uniforms.aperture.value = a },
    render(t = 0, focusPoint = null) {
      grade.uniforms.uTime.value = Math.round(t * 30) / 30
      if (bokeh) {
        const dist = focusPoint ? tmp.copy(focusPoint).applyMatrix4(camera.matrixWorldInverse).z * -1 : 5
        bokeh.uniforms.focus.value = Math.max(0.3, dist)
      }
      composer.render()
    },
  }
}
