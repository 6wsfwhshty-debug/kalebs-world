// Groundwork: shared state, terrain, water, sky, trees.
"use strict";
const S = 1920, N = 480, C = 4, HF = S / 2, NV = N + 1;          // world size in metres, grid cells, cell size
const T = THREE;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j, s), hash2(i + 1, j, s), u), lerp(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), u), v);
}
function fbm(x, y, s, o = 5) { let a = .5, t = 0, n = 0; for (let k = 0; k < o; k++) { t += a * vnoise(x, y, s + k); n += a; a *= .5; x = x * 2.03 + 7; y = y * 2.03 + 3; } return t / n; }
function ridge(x, y, s, o = 5) { let a = .5, t = 0, n = 0; for (let k = 0; k < o; k++) { const r = 1 - Math.abs(2 * vnoise(x, y, s + k) - 1); t += a * r * r; n += a; a *= .5; x = x * 2.07 + 5; y = y * 2.07 + 9; } return t / n; }

// The world. Everything here is replaced, never edited in place, once an undo step holds it.
const W = { name: 'Kaleb City', id: null, H: new Float32Array(NV * NV), B: new Uint8Array(NV * NV), objs: [], trees: [], roads: [] };

function hAt(x, z) {
  const gx = clamp((x + HF) / C, 0, N - .001), gz = clamp((z + HF) / C, 0, N - .001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = j * NV + i, H = W.H;
  const b = H[k + 1], c = H[k + NV];
  if (u + v < 1) return H[k] + (b - H[k]) * u + (c - H[k]) * v;
  const d = H[k + NV + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const isJet = k => k === 'fj' || k === 'fb', roars = k => isJet(k) || k === 'rk', flies = k => k === 'heli' || roars(k);
const slopeAt = (x, z) => Math.hypot(hAt(x + 3, z) - hAt(x - 3, z), hAt(x, z + 3) - hAt(x, z - 3)) / 6;
const biomeAt = (x, z) => W.B[Math.round(clamp((z + HF) / C, 0, N)) * NV + Math.round(clamp((x + HF) / C, 0, N))];
const inWorld = (x, z, m = 24) => Math.abs(x) < HF - m && Math.abs(z) < HF - m;

// ---------- shared uniforms and noise texture
const U = {
  time: { value: 0 }, night: { value: 0 }, sun: { value: new T.Vector3(.5, .6, .3) }, sunCol: { value: new T.Color(1, 1, 1) },
  top: { value: new T.Color(0x3f7fd0) }, hor: { value: new T.Color(0xcfe3ee) }, tN: { value: null }, tH: { value: null }
};
{
  const n = 256, d = new Uint8Array(n * n * 4);
  const pn = (x, y, p, s) => { const f = p / n, X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = (a, b) => hash2((a + p) % p, (b + p) % p, s); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4;
    d[k] = 255 * (pn(x, y, 8, 1) * .5 + pn(x, y, 16, 2) * .25 + pn(x, y, 32, 3) * .15 + pn(x, y, 64, 4) * .1);
    d[k + 1] = 255 * (pn(x, y, 64, 5) * .5 + pn(x, y, 128, 6) * .5);
    d[k + 2] = 255 * (pn(x, y, 12, 7) * .6 + pn(x, y, 24, 8) * .4); d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tN.value = t;
}

// ---------- terrain mesh, 8 x 8 chunks
const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const G1 = col(0x6d8a45), G2 = col(0x8c9c55), G3 = col(0x55753e), SAND = col(0xe2cf9c), WET = col(0xb79f70), ROCK = col(0x857d73), ROCK2 = col(0x6a645e), SNOW = col(0xf4f8fc), DES = col(0xd9a066), DES2 = col(0xb9683c), DIRT = col(0x8d7650);
const CN = 16, CQ = N / CN, chunks = [];
const terrainGroup = new T.Group();
const terrainMat = new (window.PCX ? T.MeshStandardMaterial : T.MeshLambertMaterial)({ vertexColors: true });
terrainMat.onBeforeCompile = s => {
  s.uniforms.tN = U.tN;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D tN;')
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float a=texture2D(tN,vW.xz*.011).r, b=texture2D(tN,vW.xz*.09+.3).b, c=texture2D(tN,vW.xz*.55).g;
      float str=texture2D(tN,vec2(vW.x*.02+vW.z*.013,vW.y*.075)).r;
      vec3 q=diffuseColor.rgb; float green=clamp((q.g-max(q.r,q.b))*7.,0.,1.);
      q*=mix(.80,1.22,a)*mix(.86,1.14,b)*mix(.82,1.18,c);
      q=mix(q,q*vec3(1.18,1.05,.72),green*smoothstep(.45,.75,b)*.55);
      q*=mix(1.,mix(.72,1.25,str),(1.-green)*smoothstep(4.,9.,vW.y));
      diffuseColor.rgb=q; }`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
    { float ds=length(vViewPosition), k=smoothstep(150.,8.,ds); if(k>.01){ vec2 p=vW.xz; float e=.05; float h0=texture2D(tN,p*.42).g*.6+texture2D(tN,p*.13).b, hx=texture2D(tN,(p+vec2(e*3.,0.))*.42).g*.6+texture2D(tN,(p+vec2(e*3.,0.))*.13).b, hz=texture2D(tN,(p+vec2(0.,e*3.))*.42).g*.6+texture2D(tN,(p+vec2(0.,e*3.))*.13).b; normal=normalize(normal+(viewMatrix*vec4(vec3(h0-hx,0.,h0-hz)*2.4*k,0.)).xyz); } }`); window.PCX?.ground(s);
};
{
  const idx = []; const q = CQ + 1;
  for (let j = 0; j < CQ; j++) for (let i = 0; i < CQ; i++) { const a = j * q + i; idx.push(a, a + q, a + 1, a + 1, a + q, a + q + 1); }
  for (let cj = 0; cj < CN; cj++) for (let ci = 0; ci < CN; ci++) {
    const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new T.BufferAttribute(new Float32Array(q * q * 3), 3));
    g.setIndex(idx); const m = new T.Mesh(g, terrainMat); m.receiveShadow = m.castShadow = true; terrainGroup.add(m); chunks.push(m);
  }
}
const hTexData = new Uint8Array(NV * NV * 4);
{ const t = new T.DataTexture(hTexData, NV, NV); t.magFilter = t.minFilter = T.LinearFilter; U.tH.value = t; }
function share(k, i, j, t) { let n = 0, s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (i + a < 0 || j + b < 0 || i + a > N || j + b > N) continue; n++; if (W.B[k + b * NV + a] === t) s++; } return s / n; }
function vertColor(k, i, j, sl, out, o) {
  const h = W.H[k], b = W.B[k], n = vnoise(i * .13, j * .13, 50), n2 = vnoise(i * .45, j * .45, 51);
  let c, r, t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const ds = share(k, i, j, 2), sw = share(k, i, j, 3), bs = b === 4 || share(k, i, j, 4) ? share(k, i, j, 4) : 0;
  { c = n < .5 ? mix(G3, G1, n * 2) : mix(G1, G2, n * 2 - 1); r = mix(ROCK, ROCK2, n2); c = mix(c, DIRT, smooth(26, 70, h) * .55); if (ds) { c = mix(c, mix(SAND, DES, smooth(1, 9, h)), ds); r = mix(r, DES2, ds); } }
  t = smooth(.62, .95, sl + (n2 - .5) * .2); c = mix(c, r, t);
  const sn = Math.max(sw * (1 - smooth(.95, 1.5, sl)), (1 - ds) * smooth(66, 88, h + (n - .5) * 26) * (1 - smooth(.95, 1.6, sl))); c = mix(c, SNOW, sn);
  c = mix(c, SAND, (1 - smooth(1.0, 2.6, h + (n2 - .5))) * (h < .2 ? 1 : 1 - sw));
  if (h < .1) c = mix(WET, c, smooth(-3, .1, h));
  const tr = b === 5 ? .95 : share(k, i, j, 5) * .4; if (tr) c = mix(c, mix([.235, .15, .075], [.31, .215, .115], n2), tr);
  if (bs) c = mix(c, [.045, .036, .028], Math.min(1, bs * 1.7) * .93);
  out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
}
function updateTerrain(x0 = -HF, z0 = -HF, x1 = HF, z1 = HF) {
  const i0 = clamp(Math.floor((x0 + HF) / C) - 1, 0, N), i1 = clamp(Math.ceil((x1 + HF) / C) + 1, 0, N), j0 = clamp(Math.floor((z0 + HF) / C) - 1, 0, N), j1 = clamp(Math.ceil((z1 + HF) / C) + 1, 0, N);
  const H = W.H, q = CQ + 1;
  for (let cj = Math.max(0, Math.floor((j0 - 1) / CQ)); cj <= Math.min(CN - 1, Math.floor(j1 / CQ)); cj++)
    for (let ci = Math.max(0, Math.floor((i0 - 1) / CQ)); ci <= Math.min(CN - 1, Math.floor(i1 / CQ)); ci++) {
      const m = chunks[cj * CN + ci], g = m.geometry, P = g.attributes.position.array, Q = g.attributes.normal.array, K = g.attributes.color.array;
      for (let b = 0; b < q; b++) for (let a = 0; a < q; a++) {
        const i = ci * CQ + a, j = cj * CQ + b, k = j * NV + i, o = (b * q + a) * 3;
        P[o] = i * C - HF; P[o + 1] = H[k]; P[o + 2] = j * C - HF;
        const dx = (H[i < N ? k + 1 : k] - H[i ? k - 1 : k]) / (C * 2), dz = (H[j < N ? k + NV : k] - H[j ? k - NV : k]) / (C * 2), l = 1 / Math.hypot(dx, 1, dz);
        Q[o] = -dx * l; Q[o + 1] = l; Q[o + 2] = -dz * l; vertColor(k, i, j, Math.hypot(dx, dz), K, o);
      }
      for (const n of ['position', 'normal', 'color']) g.attributes[n].needsUpdate = true;
      g.computeBoundingSphere();
    }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NV + i; hTexData[k * 4] = clamp((H[k] + 12) / 24 * 255, 0, 255); }
  U.tH.value.needsUpdate = true;
}

// ---------- water
// ripples built from many small waves that lean with the wind, tiled seamlessly: slopes in red and green, height in blue
const waveTex = (() => {
  const n = 256, H = new Float32Array(n * n), GX = new Float32Array(n * n), GZ = new Float32Array(n * n), R = rng(31), L = []; for (let i = 0; i < 46; i++) { const a = .62 + (R() + R() + R() - 1.5) * 1.5, k = 2 + Math.pow(R(), 1.35) * 26, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k), l = Math.hypot(kx, kz) || 1; L.push([kx, kz, 1 / Math.pow(l, 1.18), R() * 6.283]); }
  for (const [kx, kz, A, p] of L) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = (kx * x + kz * y) / n * 6.2832 + p, s = Math.sin(t), c = Math.cos(t), e = Math.exp(s - 1), i = y * n + x; H[i] += A * e; GX[i] += A * e * c * kx; GZ[i] += A * e * c * kz; }
  let m = 0; for (let i = 0; i < n * n; i++) m = Math.max(m, Math.abs(GX[i]), Math.abs(GZ[i])); const h0 = Math.min(...H.subarray(0, 4096)), h1 = Math.max(...H.subarray(0, 4096)), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = 127.5 + GX[i] / m * 127; d[i * 4 + 1] = 127.5 + GZ[i] / m * 127; d[i * 4 + 2] = clamp((H[i] - h0) / (h1 - h0), 0, 1) * 255; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return { value: t };
})();
const WAVE = `uniform sampler2D tW;vec3 waves(vec2 p,float t,float ds){vec2 w=vec2(.82,.57);
  vec3 a=texture2D(tW,p/61.+w*t*.011).rgb,b=texture2D(tW,mat2(.8,-.6,.6,.8)*p/23.+w*t*.031).rgb,c=texture2D(tW,mat2(.6,.8,-.8,.6)*p/7.3-w*t*.055).rgb,d=texture2D(tW,p.yx/2.3+w.yx*t*.12).rgb;
  float f=1./(1.+ds*.012); vec2 g=(a.rg-.5)*1.05+(b.rg-.5)*1.35*mix(.6,1.,f)+(c.rg-.5)*1.25*f+(d.rg-.5)*.85*smoothstep(70.,6.,ds); return vec3(g,a.b*.45+b.b*.35+c.b*.2);}\n`;
const water = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...U, tW: waveTex },
  vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vW;uniform sampler2D tN,tH;uniform float time,night;uniform vec3 sun,sunCol,top,hor;
  ` + WAVE + `
  void main(){ vec2 p=vW.xz; vec2 uv=(p+${HF}.)/${S}.; float h=-12.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) h=texture2D(tH,(uv*${N}.+.5)/${NV}.).r*24.-12.;
    float dist=length(vW-cameraPosition),d=max(-h,0.); vec3 V=normalize(vW-cameraPosition);
    float gust=.42+.72*smoothstep(.3,.75,texture2D(tN,p*.0021-time*vec2(.006,.004)).r),calm=smoothstep(.0,2.2,d)*.75+.25;
    vec3 wv=waves(p,time,dist); vec2 g=wv.xy*gust*calm; float gr=clamp(-V.y*3.+.45,.5,1.); vec3 n=normalize(vec3(g.x*gr,1.,g.y*gr)); vec3 R=reflect(V,n); R.y=abs(R.y)+.012; R=normalize(R);
    float f=.021+.979*pow(1.-max(dot(-V,n),0.),5.); f=min(f,mix(.66,.58,smoothstep(60.,700.,dist)));
    // light sinks away with depth: red first, blue last, over a bed that is green in the shallows
    float day=1.-night*.93; vec3 amb=(hor*.5+top*.6)*day+top*night*.6; float path=d*(1.+.35/max(-V.y,.18)); vec3 body=mix(vec3(.075,.165,.140),vec3(.010,.052,.070),1.-exp(-path*.24))*(amb*1.15+sunCol*.42*max(sun.y,0.)*day);
    body+=vec3(.02,.13,.11)*sunCol*day*pow(clamp(wv.z*1.25-.25,0.,1.),2.)*.45*gust;
    vec3 sky=mix(hor,top,pow(clamp(R.y,0.,1.),.55)); vec3 s=normalize(sun); float sd=max(dot(R,s),0.);
    vec3 q=mix(body,sky,f); q+=sunCol*(pow(sd,900.)*14.+pow(sd,120.)*.55)*mix(1.,.45,night)*smoothstep(-.02,.06,sun.y);
    // foam: lapping lines at the shore, and flecks where a gust passes over deep water
    float la=sin(d*9.-time*1.15+wv.z*7.)*.5+.5,fn=texture2D(tN,p*.42+time*.02).g*.55+texture2D(tN,p*1.3-time*.03).g*.45; float foam=smoothstep(.55,.02,d)*smoothstep(.42,.72,la*.55+fn*.62)+smoothstep(.16,.0,d)*.55; foam+=smoothstep(.86,1.,wv.z*gust*.82)*smoothstep(2.,6.,d)*fn*.22*smoothstep(300.,60.,dist); foam=clamp(foam,0.,1.);
    q=mix(q,(amb*.9+sunCol*.55*day)*vec3(.92,.96,.97),foam*.78);
    float al=1.-exp(-path*.62); al=max(max(al,f),foam*.9); al*=smoothstep(-.03,.10,d);
    float fg=1.-exp(-pow(dist*.00052,2.)); q=mix(q,hor,fg);
    gl_FragColor=vec4(q,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
water.rotation.x = -Math.PI / 2; water.renderOrder = 2;

// ---------- sky
const sky = new T.Mesh(new T.SphereGeometry(4000, 24, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, uniforms: { ...U },
  vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 vD;uniform sampler2D tN;uniform float time,night;uniform vec3 sun,sunCol,top,hor;
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 q=mix(hor,top,pow(y,.55)); vec3 s=normalize(sun); float k=max(dot(d,s),0.);
    q+=sunCol*(pow(k,8.)*.10+pow(k,90.)*.25)*(1.-night*.7); q+=sunCol*smoothstep(.9993,.9997,k)*mix(9.,2.5,night);
    if(night>.02&&d.y>0.){ vec2 u=d.xz/(d.y+.4)*70.; vec2 i=floor(u); float h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); float st=smoothstep(.45,.0,length(fract(u)-.5))*step(.975,h); q+=st*night*fract(h*91.)*1.1*smoothstep(0.,.25,d.y); }
    if(d.y>.015){ vec2 u=d.xz/(d.y+.12); float c=texture2D(tN,u*.045+time*.0007).r*.62+texture2D(tN,u*.16+time*.0011).r*.38; float m=smoothstep(.54,.78,c)*smoothstep(.015,.2,d.y);
      float e=texture2D(tN,(u+s.xz*.18)*.045+time*.0007).r; vec3 cl=mix(hor*1.02+sunCol*.42,mix(top,hor,.55)*.86,smoothstep(.42,.75,e)); cl=mix(cl,top*1.6+.012,night); q=mix(q,cl,m*.85); }
    gl_FragColor=vec4(q,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
sky.frustumCulled = false; sky.renderOrder = -1;

// ---------- geometry helpers
function merge(list) {   // [{g, c, m, t}] to one geometry with vertex colours; t keeps the piece's own texture coordinates
  const P = [], Q = [], K = [], V = [];
  for (const { g, c, m, t } of list) { const n = g.index ? g.toNonIndexed() : g.clone(); if (m) n.applyMatrix4(m); const k = col(c), uv = t && n.attributes.uv; for (const v of n.attributes.position.array) P.push(v); for (const v of n.attributes.normal.array) Q.push(v); for (let i = 0; i < n.attributes.position.count; i++) { K.push(...k); if (uv) V.push(uv.getX(i), uv.getY(i)); else V.push(.03, .03); } }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); o.setAttribute('color', new T.Float32BufferAttribute(K, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); return o;
}
const M4 = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));

// ---------- trees: 0 pine, 1 leafy, 2 palm, 3 cactus. Stored as [x, z, size, type, turn]
const TREE_MAX = 9000;
// one picture holds a spray of leaves, a fir bough and a palm frond; the last quarter is plain, for bark
const leafTex = (() => {
  const n = 1024, h = n / 2, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = rng(8), q3 = (x, y, a, l, w, v, k) => { g.save(); g.translate(x, y); g.rotate(a); const L = g.createLinearGradient(0, -w, 0, w); L.addColorStop(0, `rgb(${v * .80 * k | 0},${v * .84 | 0},${v * .66 | 0})`); L.addColorStop(.48, `rgb(${v * k | 0},${v},${v * .78 | 0})`); L.addColorStop(.52, `rgb(${v * .72 * k | 0},${v * .78 | 0},${v * .60 | 0})`); L.addColorStop(1, `rgb(${v * .92 * k | 0},${v * .94 | 0},${v * .74 | 0})`); g.fillStyle = L; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, -w * 1.25, l * .72, -w * .95, l, 0); g.bezierCurveTo(l * .72, w * .95, l * .22, w * 1.25, 0, 0); g.fill(); g.strokeStyle = `rgba(${v * .95 | 0},${v},${v * .7 | 0},.5)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92, 0); g.stroke(); g.restore(); };
  // leaves on twigs, bottom of each quarter is where it joins the branch
  g.save(); g.beginPath(); g.rect(2, 2, h - 4, h - 4); g.clip(); const tw = (x, y, a, l, d) => { let px = x, py = y; const n_ = Math.round(l / 17); g.strokeStyle = '#6d5a3c'; for (let i = 0; i < n_; i++) { a += (R() - .5) * .22; const nx = px + Math.sin(a) * 17, ny = py - Math.cos(a) * 17; g.lineWidth = Math.max(1.5, (d ? 3 : 6) * (1 - i / n_)); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (!d && i > 2 && i % 2) tw(px, py, a + (i % 4 < 2 ? 1 : -1) * (.6 + R() * .5), l * (.55 - i / n_ * .25), 1); for (const e of [-1, 1]) if (R() < .93) q3(px, py, a - Math.PI / 2 + e * (.55 + R() * .75), 30 + R() * 20, 8.5 + R() * 5, 120 + R() * 130, .78 + R() * .24); } q3(px, py, a - Math.PI / 2, 42, 11, 200, .9); }; tw(h / 2, h - 6, 0, h * .92, 0); tw(h / 2, h - 40, -.75, h * .62, 0); tw(h / 2, h - 40, .75, h * .62, 0); g.restore();
  // fir: needles along a drooping stem with side shoots
  g.save(); g.beginPath(); g.rect(h + 2, 2, h - 4, h - 4); g.clip(); const nd = (x, y, a, l, k) => { for (let i = 0; i < l; i += 2.1) { const t = i / l, px = x + Math.sin(a) * i, py = y - Math.cos(a) * i, m = (24 + R() * 10) * k * (1 - t * .55); for (const e of [-1, 1]) { const b = a + e * (.62 + R() * .5), v = 90 + R() * 150; g.strokeStyle = `rgb(${v * .72 | 0},${v * .95 | 0},${v * .74 | 0})`; g.lineWidth = 2 + R(); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(b) * m, py - Math.cos(b) * m); g.stroke(); } } g.strokeStyle = '#6a5136'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l * .93, y - Math.cos(a) * l * .93); g.stroke(); }; { const x = h * 1.5, y = h - 4; for (let i = 0; i < 9; i++) for (const e of [-1, 1]) nd(x, y - 34 - i * 47, e * (1.02 - i * .045), (218 - i * 21) * (.9 + R() * .2), .86); nd(x, y, 0, h - 14, 1); } g.restore();
  // palm: thin leaflets down both sides
  g.save(); g.beginPath(); g.rect(2, h + 2, h - 4, h - 4); g.clip(); { const x = h / 2; for (let i = 0; i < h - 20; i += 6.5) { const t = i / h, y = n - 6 - i, l = h * .47 * Math.sin(Math.min(1, t * 3 + .25) * 1.57) * (1 - t * t * .72); for (const e of [-1, 1]) q3(x, y, -Math.PI / 2 + e * (1.02 - t * .5) + (R() - .5) * .1, l * (.9 + R() * .15), 5.4, 135 + R() * 105, .9); } g.strokeStyle = '#a8a45e'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, n - 2); g.lineTo(x, h + 8); g.stroke(); } g.restore();
  // fill the gaps with leaf color so edges stay clean from far away
  const D = g.getImageData(0, 0, n, n), d = D.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (x >= h && y >= h) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 255; } else if (d[i + 3] < 8) { d[i] = 126; d[i + 1] = 150; d[i + 2] = 106; } else if (d[i + 3] < 255) { d[i + 3] = d[i + 3] > 110 ? 255 : d[i + 3]; } }
  const L = [D]; let w = n, S0 = d; while (w > 1) { const m = w >> 1, o = new Uint8ClampedArray(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let r = 0, G = 0, b_ = 0, A = 0, W_ = 0; for (const k of [0, 4, w * 4, w * 4 + 4]) { const j = (y * 2 * w + x * 2) * 4 + k, a_ = S0[j + 3] + 1; r += S0[j] * a_; G += S0[j + 1] * a_; b_ += S0[j + 2] * a_; A += S0[j + 3]; W_ += a_; } const i = (y * m + x) * 4; o[i] = r / W_; o[i + 1] = G / W_; o[i + 2] = b_ / W_; o[i + 3] = Math.min(255, A / 4 * 1.13); } L.push(new ImageData(o, m, m)); S0 = o; w = m; }
  const t = new T.DataTexture(new Uint8Array(d.buffer), n, n); t.mipmaps = L.map(q => ({ data: new Uint8Array(q.data.buffer), width: q.width, height: q.height })); t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
// the wind: slow gusts that travel across the land, shared by trees and grass
const WIND = `uniform float time;uniform sampler2D tN;vec2 windAt(vec2 p){float g=texture2D(tN,p*.0031-time*vec2(.0125,.0085)).r,f=texture2D(tN,p*.011-time*vec2(.03,.02)).b;float w=smoothstep(.28,.78,g)*.85+.22;return vec2(.82,.57)*w*(.75+.5*f);}\n`;
const treeWave = `
  #ifdef USE_INSTANCING
  { vec3 o=instanceMatrix[3].xyz; float sc=length(instanceMatrix[0].xyz); vec2 w=windAt(o.xz); float g=length(w),ph=dot(o.xz,vec2(.13,.09)); mat2 inv=mat2(instanceMatrix[0].x,instanceMatrix[2].x,instanceMatrix[0].z,instanceMatrix[2].z)/(sc*sc)*sc; vec2 lw=inv*w; float y=max(position.y,0.);
    float s1=sin(time*1.15+ph)*.5+sin(time*.63+ph*1.7)*.35; transformed.xz+=lw*y*y*.0042*(.55+s1*.9);
    float k=aK.x,p2=aK.y*6.283; transformed+=vec3(sin(time*1.9+p2+ph),cos(time*2.3+p2*1.7)*.6,cos(time*1.6+p2+ph))*k*.075*(.35+g); transformed+=normal*sin(time*6.5+p2*3.+position.x*3.)*k*.018*g; }
  #endif`;
const swayMat = new T.MeshStandardMaterial({ vertexColors: true, map: leafTex, alphaTest: .5, side: T.DoubleSide, roughness: .82, envMapIntensity: .35 });
swayMat.onBeforeCompile = s => {
  s.uniforms.time = U.time; s.uniforms.tN = U.tN; s.uniforms.sun = U.sun; s.uniforms.sunCol = U.sunCol; s.uniforms.night = U.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK;varying float vB;varying vec3 vTp;\n' + WIND).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aK.x<.001?1.:0.;vTp=position;' + treeWave);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;varying vec3 vTp;uniform sampler2D tN;uniform vec3 sun,sunCol;uniform float night;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vB>.5){float a=atan(vTp.x,vTp.z),r=texture2D(tN,vec2(a*.5,vTp.y*.10)).r,f=texture2D(tN,vec2(a*1.3,vTp.y*.55)).g;diffuseColor.rgb*=.45+.75*smoothstep(.3,.7,r)+.35*(f-.5);}')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vB<.5) normal=normalize(vNormal);')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vB<.5){ vec3 Lv=normalize((viewMatrix*vec4(sun,0.)).xyz); float t=pow(max(dot(normalize(vViewPosition),-Lv),0.),3.)*.55+.12; reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.2,.45)*sunCol*t*(1.-night)*.55; }'); window.PCX?.leafy?.(s);
};
const leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafTex, alphaTest: .5, side: T.DoubleSide }); leafDepth.onBeforeCompile = s => { s.uniforms.time = U.time; s.uniforms.tN = U.tN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK;\n' + WIND).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 objN=normal;' + treeWave.replace('+=normal*', '+=objN*')); };
// growing them: real branches, then cards of foliage hung on the ends
const treeB = () => {
  const P = [], N_ = [], C_ = [], V = [], K = [], I = [], bark = (pts, rs, c, n = 7) => { const b0 = P.length / 3, cc = col(c); let X_ = new T.Vector3(1, 0, 0); pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); X_.addScaledVector(d, -X_.dot(d)).normalize(); const Y = d.clone().cross(X_); for (let k = 0; k <= n; k++) { const t = k / n * 6.2832, x = Math.cos(t), y = Math.sin(t), nx = X_.x * x + Y.x * y, ny = X_.y * x + Y.y * y, nz = X_.z * x + Y.z * y; P.push(p[0] + nx * rs[i], p[1] + ny * rs[i], p[2] + nz * rs[i]); N_.push(nx, ny, nz); C_.push(...cc); V.push(.75, .25); K.push(0, 0); if (i && k) { const o = b0 + i * (n + 1) + k; I.push(o - n - 2, o - n - 1, o - 1, o - 1, o - n - 1, o); } } }); };
  // a card: from its foot along `up`, w wide and l long, bent by `drop`, lit as if part of the round crown
  const card = (p, up, side, w, l, uv, c, n, ph, seg = 1, drop = 0) => { const b0 = P.length / 3, cc = col(c); for (let i = 0; i <= seg; i++) { const t = i / seg; for (const e of [-1, 1]) { P.push(p.x + up.x * l * t + side.x * w * e / 2, p.y + up.y * l * t + side.y * w * e / 2 - drop * t * t, p.z + up.z * l * t + side.z * w * e / 2); N_.push(n.x, n.y, n.z); C_.push(...cc); V.push(uv[0] + (e + 1) / 2 * .5, 1 - (uv[1] + .5 - t * .5)); K.push(.35 + .65 * t, ph); } if (i) { const o = b0 + i * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1); } } };
  return { bark, card, geo() { const g = new T.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N_, 3], ['color', C_, 3], ['uv', V.map((q, i) => i % 2 ? 1 - q : q), 2], ['aK', K, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n)); g.setIndex(I); return g; } };
};
const tV = (x, y, z) => new T.Vector3(x, y, z), tDir = (a, e) => tV(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
const treeGrow = [
  far => { const b = treeB(), R = rng(12), H = 8.6; b.bark([[0, -.4, 0], [0, .3, 0], [.03, 3, .02], [0, 6, 0], [0, H - .4, 0]], [.32, .23, .17, .09, .02], 0x5e4835, far ? 5 : 9); const n = far ? 8 : 17; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 1.35 + t * (H - 2.0), l = lerp(2.75, .55, Math.pow(t, .82)), m = far ? 6 : Math.round(lerp(10, 6, t)); for (let k = 0; k < m; k++) { const a = k / m * 6.283 + i * 1.9 + R() * .35, e = lerp(-.24, .52, t) + (R() - .5) * .16, d = tDir(a, e), sd = tV(Math.cos(a), 0, -Math.sin(a)), nn = tV(d.x * .7, .72, d.z * .7).normalize(), L = l * (.86 + R() * .28), c = [0x74875a, 0x687c50, 0x829262, 0x5e724a][R() * 4 | 0]; const ro = far ? 0 : (R() - .5) * .7, s2 = sd.clone().multiplyScalar(Math.cos(ro)).add(tV(0, Math.sin(ro), 0)); b.card(tV(d.x * .05, y, d.z * .05), d, s2, L * (far ? 1.5 : 1.02), L, [.5, 0], c, nn, R(), far ? 1 : 2, L * .17); if (!far && k % 2 === 0) b.card(tV(0, y + .12, 0), d, tV(sd.x * .25, .97, sd.z * .25), L * .62, L * .92, [.5, 0], c, nn, R(), 1, L * .1); } } b.card(tV(0, H - 1.15, 0), tV(0, 1, 0), tV(1, 0, 0), .8, 1.35, [.5, 0], 0x8c9a68, tV(0, 1, 0), 0); b.card(tV(0, H - 1.15, 0), tV(0, 1, 0), tV(0, 0, 1), .8, 1.35, [.5, 0], 0x8c9a68, tV(0, 1, 0), 0); return b.geo(); },
  far => { const b = treeB(), R = rng(4), bk = 0x6d5a48, top = tV(0, 4.75, 0), ends = []; b.bark([[0, -.4, 0], [.02, .25, 0], [.05, 1.3, .03], [-.03, 2.5, -.03], [.03, 3.7, .04], [0, 4.8, 0]], [.5, .3, .23, .18, .12, .05], bk, far ? 6 : 11);
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + R() * .5, y0 = 1.95 + i * .24, e = .32 + R() * .42 + i * .045, L = lerp(2.3, 1.3, i / 8), d = tDir(a, e), p = [0, 1, 2, 3].map(k => { const t = k / 3; return [d.x * L * t, y0 + d.y * L * t + .28 * t * t, d.z * L * t]; }); b.bark(p, [.095, .07, .045, .018], bk, far ? 3 : 6); ends.push(p[3], p[2]); if (!far) for (const s of [-1, 1]) { const q = p[2], d2 = tDir(a + s * .85, e + .25), z = [q[0] + d2.x * .95, q[1] + d2.y * .95, q[2] + d2.z * .95]; b.bark([q, [(q[0] + z[0]) / 2, (q[1] + z[1]) / 2 + .04, (q[2] + z[2]) / 2], z], [.04, .026, .01], bk, 4); ends.push(z); } }
    const m = far ? 88 : 390; for (let i = 0; i < m; i++) { const y = 1 - (i + .5) / m * 1.72, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, lob = 1 + .17 * Math.sin(a * 3 + y * 4) + .12 * Math.sin(a * 5 - y * 7), rr = (far ? .92 : i % 4 === 0 ? .55 : .8 + R() * .2) * lob, d = tV(Math.sin(a) * q, y, Math.cos(a) * q), p = tV(d.x * 2.15 * rr, top.y - .15 + d.y * 1.95 * rr, d.z * 2.15 * rr), u = d.clone().multiplyScalar(.8).add(tV((R() - .5) * 1.3, .25 + (R() - .5) * 1.1, (R() - .5) * 1.3)).normalize(), sd = tV(R() - .5, R() - .5, R() - .5).cross(u).normalize(), sz = (far ? 1.75 : .92) * (.8 + R() * .45), nn = d.clone().multiplyScalar(.85).add(tV(0, .42, 0)).normalize(), sh = .62 + .38 * clamp(rr * .6 + d.y * .4 + .25, 0, 1), c = new T.Color([0x7fa04e, 0x8aac55, 0x6e9145, 0x94b05c, 0x779a49][R() * 5 | 0]).multiplyScalar(sh).getHex(); b.card(p.addScaledVector(u, -sz * .45), u, sd, sz, sz, [0, 0], c, nn, R()); } return b.geo(); },
  far => { const b = treeB(), R = rng(6), pt = [], rr = [], n = far ? 4 : 16; for (let i = 0; i <= n; i++) { const t = i / n; pt.push([.7 * t * t, 6.2 * t - .2, .06 * Math.sin(t * 3)]); rr.push((.21 - t * .08 + (i ? 0 : .09)) * (i % 2 && !far ? .93 : 1.05)); } b.bark(pt, rr, 0x9a8464, far ? 5 : 10); const m = far ? 9 : 19; for (let i = 0; i < m; i++) { const a = i * 2.4 + R() * .3, e = lerp(-.12, 1.05, i / m), d = tDir(a, e), sd = tV(Math.cos(a), 0, -Math.sin(a)), L = 2.7 + R() * .5, c = [0x8fae5c, 0x7f9f50, 0x9ab768][i % 3]; for (const s of far ? [0] : [-.45, .45]) b.card(tV(.7, 6.0, 0), d, sd.clone().multiplyScalar(Math.cos(s)).add(tV(0, Math.sin(s), 0)), 1.25, L, [0, .5], c, tV(d.x * .5, .85, d.z * .5).normalize(), i * .137 % 1, far ? 3 : 6, 1.5 + (1 - i / m) * .9); } for (let i = 0; i < 4; i++) { const a = i * 1.7; b.bark([[.7 + Math.sin(a) * .16, 5.98, Math.cos(a) * .16], [.7 + Math.sin(a) * .2, 5.83, Math.cos(a) * .2], [.7 + Math.sin(a) * .17, 5.7, Math.cos(a) * .17]], [.03, .11, .02], 0x6d5a34, 6); } return b.geo(); },
  far => { const b = treeB(), g = 0x5c8a50, n = far ? 7 : 14; b.bark([[0, -.2, 0], [0, .2, 0], [0, 1.8, 0], [0, 3.2, 0], [0, 3.6, 0], [0, 3.74, 0]], [.29, .33, .35, .32, .2, .02], g, n); b.bark([[.25, 1.6, 0], [.7, 1.65, 0], [.95, 1.9, 0], [1.0, 2.5, 0], [1, 2.95, 0], [1, 3.08, 0]], [.17, .2, .21, .2, .14, .01], g, n); b.bark([[-.25, 2.05, 0], [-.6, 2.1, 0], [-.85, 2.35, 0], [-.9, 2.8, 0], [-.9, 3.15, 0], [-.9, 3.27, 0]], [.15, .18, .19, .18, .12, .01], g, n); return b.geo(); }];
// three of each: full detail near you, a lighter one farther out, and the same again with no shadow beyond that
const treeMesh = treeGrow.map(f => { const near = f(0), far = f(1); return [near, far, far].map((g, i) => { const m = new T.InstancedMesh(g, swayMat, i ? TREE_MAX : 900); m.customDepthMaterial = leafDepth; m.castShadow = i < 2; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color(1, 1, 1)); return m; }); });
const treeGroup = new T.Group(); treeGroup.add(...treeMesh.flat()); let trL = [], trX = 1e9, trZ = 0, trR = 0;
function updateTrees() {
  const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), s = new T.Vector3(); trL = W.trees.map(t => { const m = new T.Matrix4().compose(v.set(t[0], hAt(t[0], t[1]) - .12, t[1]), q.setFromAxisAngle(up, t[4]), s.set(t[2], t[2] * (.9 + t[4] % 1 * .3), t[2])), w = .82 + (t[4] * 7.3 % 1) * .36, h = t[4] * 3.1 % 1; return [t[0], t[1], t[3], m, w * (h > .8 ? 1.18 : 1), w, w * (h < .2 ? .82 : .94)]; }); trX = 1e9;
}
// choose which trees get full detail as you move
function sortTrees(x, z, near, cast) {
  if (Math.hypot(x - trX, z - trZ) < near * .08 && near === trR) return; trX = x; trZ = z; trR = near; const n = treeMesh.map(() => [0, 0, 0]);
  for (const [tx, tz, k, m, r, g, b] of trL) { const d = Math.hypot(tx - x, tz - z); let l = d < near ? 0 : d < cast ? 1 : 2; if (!l && n[k][0] >= 900) l = 1; const M = treeMesh[k][l], i = n[k][l]; if (i >= M.instanceMatrix.count) continue; n[k][l]++; m.toArray(M.instanceMatrix.array, i * 16); const c = M.instanceColor.array; c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
  treeMesh.forEach((L, k) => L.forEach((M, l) => { M.count = n[k][l]; M.visible = M.count > 0; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true; }));
}

// ---------- starting landscapes
const STARTS = [['kaleb', 'Kaleb City'], ['island', 'Island'], ['alps', 'Mountains'], ['desert', 'Desert'], ['bays', 'Bays'], ['plains', 'Flat land']];
function generate(kind, seed) {
  const H = new Float32Array(NV * NV), B = new Uint8Array(NV * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
    const X = i * C - HF, Z = j * C - HF, x = X / 480, z = Z / 480, k = j * NV + i, a = X / 960 + .5, b = Z / 960 + .5, X1 = X / HF, Z1 = Z / HF;
    const rad = Math.pow(Math.pow(Math.abs(X1), 3.2) + Math.pow(Math.abs(Z1), 3.2), 1 / 3.2) + (fbm(a * 3.2, b * 3.2, seed + 9, 5) - .5) * .34, e = 1 - smooth(.79, .93, rad); let h;
    const f = fbm(a * 5, b * 5, seed), r = ridge(a * 3.4, b * 3.4, seed + 20);
    if (kind === 'island') { const m = smooth(.18, .62, -z * .75 + x * .35 * (1 - smooth(.6, 1.2, x)) + (fbm(a * 3, b * 3, seed + 3, 3) - .5) * .5) * (1 - smooth(1.15, 1.7, -z) * smooth(.5, .62, fbm(a * 2, b * 2, seed + 6, 3)) * .9); h = 4 + f * 9 + m * (r * 115 + 8); }
    else if (kind === 'alps') { const v = smooth(.08, .42, Math.abs(Math.sin(Math.hypot(x * .8 + (f - .5) * .5, z - x * .3) * 1.9)) * .62); h = 5 + f * 6 + v * (r * 150 + f * 18); }
    else if (kind === 'desert') { const p = fbm(a * 4.5, b * 4.5, seed + 4, 4); h = 5 + f * 7 + smooth(.55, .585, p) * 26 + smooth(.63, .655, p) * 22; B[k] = 2; }
    else if (kind === 'bays') h = (fbm(a * 4, b * 4, seed + 2, 5) - .46) * 90;
    else h = 4.5 + f * 2.5;
    if (kind === 'bays' && h > 6) h = 6 + (h - 6) * .6;
    H[k] = lerp(-13, h, e);
  }
  return { H, B };
}
function scatterTrees(kind, seed, n) {
  const R = rng(seed), out = [];
  for (let t = 0; t < n * 6 && out.length < n; t++) {
    const x = (R() - .5) * S * .92, z = (R() - .5) * S * .92, h = hAt(x, z); if (h < 2.4 || h > 74 || slopeAt(x, z) > .75) continue;
    if (fbm(x * .012 + 40, z * .012 + 40, seed + 5, 3) < (kind === 'desert' ? .4 : .52)) continue;
    out.push([+x.toFixed(1), +z.toFixed(1), +(.75 + R() * .7).toFixed(2), kind === 'desert' ? 3 : h > 26 || R() < .25 ? 0 : 1, +(R() * 6.28).toFixed(2)]);
  }
  return out;
}
