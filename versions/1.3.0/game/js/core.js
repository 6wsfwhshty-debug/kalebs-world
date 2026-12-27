// Groundwork: shared state, terrain, water, sky, trees.
"use strict";
const S = 960, N = 240, C = 4, HF = S / 2, NV = N + 1;          // world size in metres, grid cells, cell size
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
const G1 = col(0x6f9a45), G2 = col(0x8fae55), G3 = col(0x4f7d3c), SAND = col(0xe2cf9c), WET = col(0xb79f70), ROCK = col(0x857d73), ROCK2 = col(0x6a645e), SNOW = col(0xf4f8fc), DES = col(0xd9a066), DES2 = col(0xb9683c), DIRT = col(0x8d7650);
const CN = 8, CQ = N / CN, chunks = [];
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
const water = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...U },
  vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vW;uniform sampler2D tN,tH;uniform float time,night;uniform vec3 sun,sunCol,top,hor;
  void main(){ vec2 p=vW.xz; vec2 uv=(p+${HF}.)/${S}.; float h=-12.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) h=texture2D(tH,(uv*${N}.+.5)/${NV}.).r*24.-12.;
    float dist=length(vW-cameraPosition); float d=max(-h,0.);
    vec2 a=texture2D(tN,p*.021+time*vec2(.006,.004)).rb, b=texture2D(tN,p*.057-time*vec2(.009,-.007)).br, c=texture2D(tN,p*.23+time*vec2(.02,.013)).rb;
    vec2 g=(a+b-1.)*.55+(c-.5)*.35*smoothstep(260.,20.,dist);
    vec3 n=normalize(vec3(g.x,1.6+dist*.004,g.y)); vec3 V=normalize(vW-cameraPosition); vec3 R=reflect(V,n); R.y=abs(R.y);
    float f=.04+.96*pow(1.-max(dot(-V,n),0.),5.);
    vec3 deep=mix(vec3(.012,.11,.18),vec3(.006,.02,.05),night), sh=mix(vec3(.10,.42,.42),vec3(.01,.05,.08),night);
    vec3 body=mix(sh,deep,smoothstep(.2,7.,d)); vec3 sky=mix(hor,top,pow(clamp(R.y,0.,1.),.6));
    vec3 q=mix(body,sky,clamp(f,0.,.85)); q+=sunCol*pow(max(dot(R,normalize(sun)),0.),380.)*2.2;
    float w=sin(d*7.-time*1.3+a.x*9.)*.5+.5; float foam=smoothstep(.85,.0,d)*smoothstep(.45,.75,w*.6+c.x*.6)*(1.-night*.8); q=mix(q,vec3(.95),foam*.75);
    float al=mix(.55,1.,smoothstep(.0,5.,d)); al=max(al,foam); al*=smoothstep(-.02,.25,d);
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
const TREE_MAX = 4500;
const leafTex = (() => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = rng(8); for (let i = 0; i < 74; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 47, x = 64 + Math.sin(a) * r, y = 62 + Math.cos(a) * r, l = 10 + R() * 9, v = 150 + R() * 105 | 0; g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.fillStyle = `rgb(${v * .96 | 0},${v},${v * .86 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .62, l, 0); g.quadraticCurveTo(0, l * .62, -l, 0); g.fill(); g.restore(); } g.fillStyle = '#fff'; g.fillRect(0, n - 12, 12, 12); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
const swayMat = new T.MeshLambertMaterial({ vertexColors: true, map: leafTex, alphaTest: .42, side: T.DoubleSide });
swayMat.onBeforeCompile = s => { s.uniforms.time = U.time; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { float w=sin(time*1.3+instanceMatrix[3].x*.13+instanceMatrix[3].z*.09); transformed.x+=w*.012*position.y*position.y*.12; }
  #endif`); };
const blob = (r, s) => { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + .28 * vnoise(x * 1.7 + s, y * 1.7 + z * 1.3 + 20, s); p.setXYZ(i, x * k, y * k * .86, z * k); } g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new T.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize().lerp(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i)), .45).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
const leaves = (cx, cy, cz, r, n, s, cols, seed) => { if (window.PCX) { n = Math.round(n * 2.6); s *= .78; } const R = rng(seed), out = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.75, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4 + R(), d = [Math.sin(a) * q, y, Math.cos(a) * q], g = new T.PlaneGeometry(s, s), m = M4(cx + d[0] * r, cy + d[1] * r * .86, cz + d[2] * r, .8 + R() * .5); m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(R() * 6, R() * 6, R() * 6))); g.applyMatrix4(m); const N0 = g.attributes.normal; for (let k = 0; k < 4; k++) N0.setXYZ(k, d[0] * .8, d[1] * .8 + .35, d[2] * .8); out.push({ g, c: cols[R() * cols.length | 0], t: 1 }); } return out; };
const fir = (r, h, s) => { const g = new T.ConeGeometry(r, h, 11, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = i % 2 ? 1.12 : .8; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - (i % 2 ? .22 : 0)); } g.computeVertexNormals(); return g; };
const treeGeo = [
  merge([{ g: new T.CylinderGeometry(.12, .27, 2.2, 6), c: 0x5b4330, m: M4(0, 1.1, 0) }, ...[[2.05, 2.3, 2.3, 0x264c30], [1.8, 2.1, 3.5, 0x2c5836], [1.48, 2, 4.7, 0x34653d], [1.12, 1.8, 5.8, 0x3b7044], [.72, 1.7, 6.9, 0x477d4c]].map(([r, h, y, k], i) => ({ g: fir(r, h), c: k, m: M4(0, y, 0, 1, 1, 1, 0, i * .7) })), ...(window.PCX ? PCX.needles() : [])]),
  merge([{ g: new T.CylinderGeometry(.17, .33, 3.2, 7), c: 0x68503a, m: M4(0, 1.6, 0) }, { g: new T.CylinderGeometry(.07, .13, 1.6, 5), c: 0x68503a, m: M4(.45, 3.4, .2, 1, 1, 1, 0, 0, -.7) }, { g: blob(1.75, 3), c: 0x3f6429, m: M4(0, 4.5, 0) }, { g: blob(1.1, 9), c: 0x4c7532, m: M4(1.1, 5.4, .5) }, { g: blob(1, 5), c: 0x3a5c28, m: M4(-1.2, 4.1, -.5) }, ...leaves(0, 4.5, 0, 1.95, 26, 1.7, [0x5f8f3c, 0x6b9c45, 0x4f7c33], 4), ...leaves(1.1, 5.4, .5, 1.25, 13, 1.45, [0x7cab4c, 0x6b9c45], 6), ...leaves(-1.2, 4.1, -.5, 1.15, 11, 1.4, [0x55853a, 0x4f7c33], 7)]),
  merge([{ g: new T.CylinderGeometry(.13, .2, 3.2, 5), c: 0x8c7352, m: M4(.1, 1.6, 0, 1, 1, 1, 0, 0, -.07) }, { g: new T.CylinderGeometry(.11, .14, 3.2, 5), c: 0x97805c, m: M4(.42, 4.7, 0, 1, 1, 1, 0, 0, -.13) }, ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; const g = new T.ConeGeometry(.42, 2.9, 3, 1); g.translate(0, 1.45, 0); return { g, c: i % 2 ? 0x5d8f3f : 0x4a7a35, m: M4(.63, 6.15, 0, 1, 1, .4, i % 3 ? 1.85 : 1.45, a) }; })]),
  merge([{ g: new T.CylinderGeometry(.3, .34, 3.4, 7), c: 0x4f7d4a, m: M4(0, 1.7, 0) }, { g: new T.SphereGeometry(.3, 7, 4), c: 0x4f7d4a, m: M4(0, 3.4, 0) }, { g: new T.CylinderGeometry(.18, .18, 1, 6), c: 0x588854, m: M4(.6, 1.7, 0, 1, 1, 1, 0, 0, 1.57) }, { g: new T.CylinderGeometry(.18, .2, 1.3, 6), c: 0x588854, m: M4(1, 2.3, 0) }, { g: new T.CylinderGeometry(.17, .17, .8, 6), c: 0x588854, m: M4(-.55, 2.1, 0, 1, 1, 1, 0, 0, 1.57) }, { g: new T.CylinderGeometry(.17, .19, 1, 6), c: 0x588854, m: M4(-.9, 2.6, 0) }])
];
const treeMesh = treeGeo.map(g => { const m = new T.InstancedMesh(g, swayMat, TREE_MAX); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color(1, 1, 1)); return m; });
const treeGroup = new T.Group(); treeGroup.add(...treeMesh);
function updateTrees() {
  const n = [0, 0, 0, 0], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
  for (const t of W.trees) {
    const k = t[3], M = treeMesh[k]; if (n[k] >= TREE_MAX) continue;
    m.compose(v.set(t[0], hAt(t[0], t[1]) - .15, t[1]), q.setFromAxisAngle(up, t[4]), s.set(t[2], t[2] * (.9 + t[4] % 1 * .3), t[2]));
    M.setMatrixAt(n[k], m); const w = .8 + (t[4] * 7.3 % 1) * .4; M.setColorAt(n[k], c.setRGB(w * (t[4] * 3.1 % 1 > .8 ? 1.2 : 1), w, w * .95)); n[k]++;
  }
  treeMesh.forEach((M, k) => { M.count = n[k]; M.visible = n[k] > 0; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; });
}

// ---------- starting landscapes
const STARTS = [['kaleb', 'Kaleb City'], ['island', 'Island'], ['alps', 'Mountains'], ['desert', 'Desert'], ['bays', 'Bays'], ['plains', 'Flat land']];
function generate(kind, seed) {
  const H = new Float32Array(NV * NV), B = new Uint8Array(NV * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
    const x = i / N * 2 - 1, z = j / N * 2 - 1, k = j * NV + i, a = i / N, b = j / N;
    const rad = Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2) + (fbm(a * 5, b * 5, seed + 9, 4) - .5) * .32, e = 1 - smooth(.70, .93, rad); let h;
    const f = fbm(a * 5, b * 5, seed), r = ridge(a * 3.4, b * 3.4, seed + 20);
    if (kind === 'island') { const m = smooth(.18, .62, -z * .75 + x * .35 + (fbm(a * 3, b * 3, seed + 3, 3) - .5) * .5); h = 4 + f * 9 + m * (r * 115 + 8); }
    else if (kind === 'alps') { const v = smooth(.08, .42, Math.hypot(x * .8 + (f - .5) * .5, z - x * .3)); h = 5 + f * 6 + v * (r * 150 + f * 18); }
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
