// Kaleb's World: the people themselves. Bodies, clothes and faces come from the Microsoft Rocketbox avatar library (MIT License, copyright 2020 Microsoft), converted for this game.
/*
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
"use strict";
const AV = {}, AVN = ['me', 'e0', 'c0', 'c1', 'e1', 'c2', 'c3', 'e2', 'c4', 'c5', 'e3', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11'], CIVS = AVN.filter(k => k[0] === 'c'), PCAP = 40;
const PPLV = `attribute vec4 bI,bW,bS;attribute float iR;uniform highp sampler2D fT;varying float vHd,vRb;flat varying float fRb;flat varying vec4 vTi;
mat4 fbone(float i){int y=int(iR+.5),x=int(i+.5)*3;vec4 a=texelFetch(fT,ivec2(x,y),0),b=texelFetch(fT,ivec2(x+1,y),0),c=texelFetch(fT,ivec2(x+2,y),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
vec4 fmeta(){return texelFetch(fT,ivec2(${FB * 3 + 10},int(iR+.5)),0);}
mat4 fskin(){if(fmeta().y>.5)return fbone(bS.y);vec4 w=bW/dot(bW,vec4(1.));mat4 m=fbone(bI.x)*w.x;if(w.y>0.)m+=fbone(bI.y)*w.y;if(w.z>0.)m+=fbone(bI.z)*w.z;if(w.w>0.)m+=fbone(bI.w)*w.w;return m;}
bool fhide(float k){vec4 m=fmeta();float a=k>.5?m.z:m.x;return bS.x>.5&&mod(floor(a/exp2(bS.x)+.01),2.)<.5;}`;
const pplMat = av => {
  const m = new T.MeshStandardMaterial({ map: av.c, normalMap: av.n, roughness: .85, metalness: 0, envMapIntensity: .55, side: T.DoubleSide }); if (av.a) m.alphaTest = .42; m.normalScale.set(1.25, 1.25);
  m.onBeforeCompile = s => { s.uniforms.fT = { value: figT }; s.uniforms.uMode = { value: av.id === 'me' ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PPLV).replace('#include <beginnormal_vertex>', `mat4 fk=fskin();vec3 objectNormal=normalize(mat3(fk)*normal);vHd=fhide(0.)?1.:0.;vRb=fRb=fmeta().y>.5?bS.y:0.;vTi=texelFetch(fT,ivec2(${FB * 3 + 1},int(iR+.5)),0);`).replace('#include <begin_vertex>', 'vec3 transformed=(fk*vec4(position*2.2,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHd,vRb;flat varying float fRb;flat varying vec4 vTi;uniform float uMode;float skn=0.;').replace('#include <map_fragment>', `if(vHd>.001||abs(vRb-fRb)>.001) discard; vec4 tx_=texture2D(map,vMapUv);
      float mx_=max(tx_.r,max(tx_.g,tx_.b)),wm_=(tx_.r-tx_.b)/(mx_+.02);skn=smoothstep(.30,.50,wm_)*smoothstep(.02,.10,mx_)*step(tx_.b,tx_.g+.02);
      if(uMode>.5){float k=clamp((1.-tx_.a)*2.,0.,1.),l=dot(tx_.rgb,vec3(.3,.59,.11));tx_.rgb=mix(tx_.rgb,l*(vTi.rgb*1.9+.10)*1.15,k*.72);tx_.a=1.;}
      diffuseColor.rgb=mix(tx_.rgb*1.6+.006,tx_.rgb*1.12,skn);diffuseColor.a=tx_.a;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.62,.90,smoothstep(.01,.10,mx_)),.50,skn);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.10,.025,.012)*skn*length(reflectedLight.directDiffuse);'); };
  m.customProgramCacheKey = () => 'ppl' + (av.a ? 1 : 0); return m;
};
const pplDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); pplDepth.onBeforeCompile = s => { s.uniforms.fT = { value: figT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PPLV).replace('#include <begin_vertex>', 'vHd=fhide(1.)?1.:0.;vRb=fRb=fmeta().y>.5?bS.y:0.;vTi=vec4(0.);vec3 transformed=(fskin()*vec4(position*2.2,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHd,vRb;flat varying float fRb;').replace('#include <clipping_planes_fragment>', 'if(vHd>.001||abs(vRb-fRb)>.001) discard;'); }; pplDepth.customProgramCacheKey = () => 'ppld';
// each person was modelled in their own standing pose. These carry each limb from that pose to the one the game's skeleton starts from
function avatarRest(av) {
  const J = av.j.map(p => V3(...p)), R = RJ.map(() => new T.Matrix4()); for (const B of [3, 4, 6, 7, 9, 10, 12, 13]) R[B].copy(frameOf(RJ[B], RJ[B + 1], YZ)).multiply(M4(0, 0, 0, 1, RJ[B].distanceTo(RJ[B + 1]) / J[B].distanceTo(J[B + 1]), 1)).multiply(frameOf(J[B], J[B + 1], YZ).invert());
  for (const B of [11, 14]) R[B].makeTranslation(RJ[B].x - J[B].x, RJ[B].y - J[B].y, RJ[B].z - J[B].z);
  for (const [B, h, s] of [[5, 'R', 1], [8, 'L', -1]]) { const [n, d, q] = av.h[h].map(v => V3(...v)); R[B].makeBasis(V3(s, 0, 0), V3(0, -1, 0), YZ.clone()).setPosition(RJ[B]).multiply(new T.Matrix4().makeBasis(n, d, q).setPosition(J[B]).invert()); }
  return R;
}
const pplQ = []; window.PPL = d => {
  const s = atob(d.bin), U_ = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) U_[i] = s.charCodeAt(i); const b = U_.buffer, n = d.nv; let o = 0; const take = (C, k) => { const a = new C(b, o, k); o += a.byteLength; o += (4 - o % 4) % 4; return a; };
  const at = { position: new T.BufferAttribute(take(Int16Array, n * 4), 4, true), uv: new T.BufferAttribute(take(Uint16Array, n * 2), 2, true), normal: new T.BufferAttribute(take(Int8Array, n * 4), 4, true), bI: new T.BufferAttribute(take(Uint8Array, n * 4), 4), bW: new T.BufferAttribute(take(Uint8Array, n * 4), 4, true), bS: new T.BufferAttribute(take(Uint8Array, n * 4), 4) }, ix = d.ni.map(k => new T.BufferAttribute(take(Uint16Array, k), 1));
  const pic = (u, srgb) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = u; });
  Promise.all([pic(d.c, true), pic(d.n)]).then(([c, nm]) => pplQ.push(() => { const av = { id: d.id, a: d.a, c, n: nm, j: d.j, h: d.h }; av.R = avatarRest(av); const m = pplMat(av); av.M = ix.map((q, l) => { const g = new T.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(q); g.setAttribute('iR', new T.InstancedBufferAttribute(new Float32Array(PCAP), 1)); g.instanceCount = 0; const M = new T.Mesh(g, m); M.frustumCulled = false; M.castShadow = l < 2; M.receiveShadow = true; M.customDepthMaterial = pplDepth; M.visible = false; M.L = []; scene.add(M); return M; }); try { R3.initTexture(c); R3.initTexture(nm); } catch (e) { } AV[d.id] = av; })).catch(e => console.error('person', d.id, e?.message || e));
};
const avOf = k => AV[k] || AV[AVN.find(q => q[0] === k[0] && AV[q])] || AV.me || Object.values(AV)[0];
function pplBegin() { pplQ.shift()?.(); for (const k in AV) for (const M of AV[k].M) M.L.length = 0; }
function pplEnd() { for (const k in AV) for (const M of AV[k].M) { const n = Math.min(PCAP, M.L.length); M.visible = n > 0; M.geometry.instanceCount = n; if (n) { const a = M.geometry.attributes.iR; for (let i = 0; i < n; i++) a.array[i] = M.L[i]; a.needsUpdate = true; } } }
const pplGot = new Set(); function pplLoad(civ) { for (const k of AVN) { if (pplGot.has(k) || k[0] === 'c' && k !== 'c7' && !civ) continue; pplGot.add(k); const s = document.createElement('script'); s.async = true; s.src = `js/people/${k}.js`; document.head.appendChild(s); } }
pplLoad((() => { try { return JSON.parse(localStorage.getItem('gw:pc'))?.gfx !== 'pot'; } catch { return true; } })());
