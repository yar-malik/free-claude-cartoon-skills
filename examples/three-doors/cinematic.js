// cinematic.js: the "movie camera" finish for a Three.js cartoon Short (free-claude-cartoon-skills).
// Soft contact shadows (ambient occlusion), depth of field focused on the face that matters, a gentle glow on bright
// things, a warm colour grade, a vignette and a little film grain. Deterministic: the same t gives the same frame.
//
//   import { cinematic } from './cinematic.js'
//   const fx = cinematic(renderer, scene, camera, { width: 1080, height: 1920 })
//   // in window.render(t), instead of renderer.render(scene, camera):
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
    uWarm: { value: 0.04 }, uContrast: { value: 1.06 }, uSat: { value: 1.12 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uWarm, uContrast, uSat; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126,0.7152,0.0722));
      col = mix(vec3(l), col, uSat);                       // a bit more colour
      col = (col - 0.5*0.18) * uContrast + 0.5*0.18;      // contrast around mid grey (linear light)
      col *= vec3(1.0 + uWarm, 1.0, 1.0 - uWarm);          // warm highlights
      vec2 d = vUv - 0.5; d.x *= 0.75;
      col *= 1.0 - uVig * smoothstep(0.25, 0.75, length(d)); // vignette
      col += (h(vUv*vec2(1080.,1920.)) - 0.5) * uGrain * (0.4 + l); // film grain
      gl_FragColor = vec4(max(col, 0.0), c.a);
    }`,
}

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
    bokeh = new BokehPass(scene, camera, { focus: 5, aperture: o.aperture ?? 0.004, maxblur: o.maxBlur ?? 0.009 })
    composer.addPass(bokeh)
  }
  if (o.bloom !== false) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? 0.12, 0.4, o.bloomThreshold ?? 1.25))
  const grade = new ShaderPass(Grade); composer.addPass(grade)
  composer.addPass(new OutputPass())   // tone mapping (renderer.toneMapping, e.g. ACES) + sRGB happen here
  // Sprites, particles and other see-through things that don't write depth must not enter the depth/normal passes
  // (AO + depth of field draw them with an override material as solid squares -> dark, sharp square patches).
  const hidden = []
  const hideNoDepth = () => { scene.traverseVisible((o) => { const m = o.material; if (m && !Array.isArray(m) && m.depthWrite === false && o !== scene) hidden.push(o) }); hidden.forEach((o) => (o.visible = false)) }
  const restore = () => { hidden.forEach((o) => (o.visible = true)); hidden.length = 0 }
  for (const pass of [ao, bokeh]) if (pass) { const r = pass.render.bind(pass); pass.render = (...a) => { hideNoDepth(); try { r(...a) } finally { restore() } } }
  const tmp = new THREE.Vector3()
  return {
    composer,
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
