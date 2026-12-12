// lens.js: a real lens blur for the BokehPass. Round bokeh, sharp faces that never smear into the background,
// and a background that is a little darker and cooler, so the characters stand out.
export const lensFrag = `
#include <common>
#include <packing>
varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float maxblur, aperture, nearClip, farClip, focus, aspect; uniform vec3 uBg; uniform float uZone;
float Z(vec2 u){ return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(tDepth, u)), nearClip, farClip); }
float coc(float z){ float a = max(abs(z-focus)-uZone, 0.); return maxblur*min(a/max(z,.3)*aperture, 1.); }
void main(){
  float z0 = Z(vUv), c0 = coc(z0), tot = 1., r = .8, ang = 0.; vec3 base = min(texture2D(tColor, vUv).rgb, vec3(6.)), col = base;
  for (int i = 0; i < 110; i++) { if (r > maxblur) break; ang += 2.39996323; r += maxblur*maxblur/(200.*r);
    vec2 u = vUv + vec2(cos(ang), sin(ang))*r/vec2(1080., 1080./aspect); float z = Z(u), c = coc(z); if (z > z0) c = min(c, c0*2.);
    float m = smoothstep(r-1., r+1., c); col += mix(col/tot, min(texture2D(tColor, u).rgb, vec3(6.)), m); tot += 1.; }
  col /= tot; float far = smoothstep(focus+uZone+.8, focus+uZone+11., z0); float l = dot(col, vec3(.2126,.7152,.0722));
  col = mix(col, mix(vec3(l), col, .92)*uBg, far); gl_FragColor = vec4(col, 1.); }`
