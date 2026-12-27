// skin.js: the character finish. Patches the toy materials so every character gets
//  - a key side and a clearly darker, tinted shadow side
//  - a strong coloured rim light from behind, on one side only
//  - real surface detail made in the shader, in metres: pores + blotches + freckles, fabric folds + threads, hair strands
import { THREE, V3 } from './lib.js'
export const CH = { uKV: { value: V3(1, 0, 0) }, uRV: { value: V3(-1, 0, 0) }, uRC: { value: new THREE.Color(0x55d8ff) }, uRI: { value: 1 }, uLift: { value: 1 }, uEdge: { value: new THREE.Vector2(-0.1, 0.32) } }
const KIND = { skin: 0, cloth: 1, hair: 2, curl: 3, hard: 4 }
const SHADE = { skin: [0.5, 0.31, 0.27], cloth: [0.36, 0.32, 0.48], hair: [0.42, 0.36, 0.5], curl: [0.55, 0.47, 0.7], hard: [0.42, 0.36, 0.5] }
const head = `
#define KIND %K
uniform mat4 modelViewMatrix; uniform vec3 uKV, uRV, uRC, uSh; uniform vec2 uEdge; uniform float uRI, uLift, uRimK, uFreck; varying vec3 vOP;
float hh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float foldH(vec3 p){ vec3 q = p*vec3(9.,6.,9.) + 3.7; q += .9*n3(q*.8); return pow(1.-abs(2.*n3(q)-1.), 2.2); }
float hgt(vec3 p){ p += 11.3;
#if KIND == 0
  return -.00042*smoothstep(.58,.9,n3(p*125.)) + .0008*n3(p*24.) + .00022*n3(p*260.);
#elif KIND == 1
  return .010*foldH(p) + .0011*n3(p*170.);
#else
  return 0.;
#endif
}
`
export function finish(root) {
  root.traverse((o) => {
    const m = o.isMesh && o.material; if (!m || !m.isMeshPhysicalMaterial || m.userData.done || m.userData.kind === 'none') return
    const kind = m.userData.kind || 'hard'; m.userData.done = true
    const own = { uSh: { value: new THREE.Vector3(...SHADE[kind]) }, uRimK: { value: m.userData.rim ?? 1 }, uFreck: { value: m.userData.freck || 0 } }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, CH, own)
      s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));')
      s.fragmentShader = head.replace('%K', KIND[kind]) + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vOP + 11.3;
        #if KIND == 0
          float a = n3(q*11.), b = n3(q*38.), c = n3(q*120.); diffuseColor.rgb *= mix(vec3(.95,.82,.76), vec3(1.12,1.1,1.06), a*.55+b*.3+c*.15);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.66,.5,.4), uFreck*smoothstep(.73,.82,n3(q*52.+4.)));
        #elif KIND == 1
          diffuseColor.rgb *= mix(.74, 1.1, foldH(q)) * mix(.84, 1.14, n3(q*150.));
          #ifdef USE_BUMPMAP
            diffuseColor.rgb *= mix(.72, 1.22, texture2D(bumpMap, vBumpMapUv).r);
          #endif
        #elif KIND == 2 || KIND == 3
          #ifdef USE_BUMPMAP
            float u = KIND == 2 ? vBumpMapUv.x : vBumpMapUv.y*2.; float st = n3(vec3(u*26., 1., 2.))*.6 + n3(vec3(u*70., 5., 2.))*.4;
            diffuseColor.rgb *= (KIND == 2 ? mix(.65, 1.8, smoothstep(.2,.8,st)) : mix(.82, 1.18, st));
          #endif
        #endif
        }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 gN = normal;
        #if KIND < 2
        { const float e = .0016; float h0 = hgt(vOP); vec3 g = vec3(hgt(vOP+vec3(e,0,0)), hgt(vOP+vec3(0,e,0)), hgt(vOP+vec3(0,0,e))) - h0; g /= e;
          float far = 1. - smoothstep(.004, .012, length(fwidth(vOP)));
          g = mat3(normalize(modelViewMatrix[0].xyz), normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz)) * g * mix(.35, 1., far);
          normal = normalize(normal - (g - dot(g, normal)*normal)); }
        #endif`)
        .replace('#include <opaque_fragment>', `
        { vec3 N = normalize(mix(gN, normal, .5)), V = normalize(vViewPosition); float kd = smoothstep(uEdge.x, uEdge.y, dot(N, uKV));
          outgoingLight *= mix(min(uSh*uLift, vec3(1.)), vec3(1.), kd);
        #if KIND == 0
          outgoingLight *= 1. + 4.*kd*(1.-kd)*vec3(.2, -.02, -.07);          // light bleeding red through skin
        #endif
          float f = 1. - clamp(dot(N, V), 0., 1.), side = .25 + .75 * smoothstep(-.1, .55, dot(normalize(N.xy + 1e-4), normalize(uRV.xy + 1e-4)));
          outgoingLight += uRC * uRI * uRimK * side * (smoothstep(.56, .78, f) * 1.8 + .16 * f * f);
        #if KIND == 1
          outgoingLight += diffuseColor.rgb * f*f*f * .22;                     // fuzz
        #endif
        }
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'ch' + kind
  })
}
const tv = V3()
export function aimLights(camera, o) { // directions from the shot, turned into what the camera sees
  for (const [k, d] of [['uKV', o.key], ['uRV', o.rim]]) CH[k].value.copy(tv.set(...d)).transformDirection(camera.matrixWorldInverse)
  CH.uRC.value.set(o.rc || 0x55d8ff); CH.uRI.value = (o.ri ?? 3) * 0.32; CH.uLift.value = o.lift ?? 1; CH.uEdge.value.set(...(o.edge || [-0.1, 0.32]))
}
