// Kaleb's World PC: ray tracing. The whole city is kept as a tree of boxes, roofs, columns and tree crowns that the graphics card can fire rays through.
// Reflections: what a wet street, glass, water or car paint really sees, on screen or not. Bounced light: each spot looks around itself for shade and for color coming off what's near it, gathered over many frames.
"use strict";
{
const X = window.PCX, T = THREE, WID = 1024; X.rt = 0; X.RTN = ['Off', 'On', 'Max'];
const tex = n => { const h = Math.max(1, Math.ceil(n / WID)), t = new T.DataTexture(new Float32Array(WID * h * 4), WID, h, T.RGBAFormat, T.FloatType); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; return t; };
const U3 = { bN: { value: tex(4) }, bP: { value: tex(4) }, dN: { value: tex(256) }, dP: { value: tex(512) }, bOn: { value: 0 }, dOn: { value: 0 }, gH: { value: null }, pcSD: X.sdf, ltM: { value: null }, shM: { value: null }, shX: { value: new T.Matrix4() }, sunD: { value: new T.Vector3() }, sunC: { value: new T.Color() }, hS: { value: new T.Color() }, hG: { value: new T.Color() }, sT: { value: new T.Color() }, sH: { value: new T.Color() }, nit: { value: 0 }, wetU: { value: 0 }, camW: { value: new T.Vector3() } }; X.rtU = U3;
const KT = { box: 0, cyl: 1, tube: 1, prism: 2, hip: 2, dome: 3, cone: 4, pyr: 4, wedge: 5 };

// ---------- one shape: its place undone, its color, what kind it is and the windows on it
const _m = new T.Matrix4(), _i = new T.Matrix4(); function putPrim(A, k, m, type, r, g, b, win, fh, seed, glow) { _m.fromArray(m); _i.copy(_m).invert(); const e = _i.elements, o = k * 16; A[o] = e[0]; A[o + 1] = e[4]; A[o + 2] = e[8]; A[o + 3] = e[12]; A[o + 4] = e[1]; A[o + 5] = e[5]; A[o + 6] = e[9]; A[o + 7] = e[13]; A[o + 8] = e[2]; A[o + 9] = e[6]; A[o + 10] = e[10]; A[o + 11] = e[14]; const q = v => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255); A[o + 12] = q(r) * 65536 + q(g) * 256 + q(b); A[o + 13] = type + win * 8 + (glow ? 256 : 0); A[o + 14] = fh; A[o + 15] = seed; }
const boundsOf = (m, B, k) => { const o = k * 6; for (let a = 0; a < 3; a++) { const ex = Math.abs(m[a]) / 2, ey = m[4 + a], ez = Math.abs(m[8 + a]) / 2, c = m[12 + a] + ey / 2, h = ex + Math.abs(ey) / 2 + ez; B[o + a] = c - h; B[o + 3 + a] = c + h; } };
// split the biggest side in half, again and again; the result is read front to back with a jump past each branch
function* grow(B, n, leaf) {
  const ids = new Uint32Array(n), N_ = []; for (let i = 0; i < n; i++) ids[i] = i; const order = new Uint32Array(n); let made = 0, work = 0; const stack = [[0, n, -1]], fix = [];
  const cen = (i, a) => B[i * 6 + a] + B[i * 6 + 3 + a];
  while (stack.length) {
    const [s, e, post] = stack.pop(); if (post >= 0) { N_[post][3] = N_.length; continue; } const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s; i < e; i++) { const k = ids[i]; for (let a = 0; a < 3; a++) { const lo = B[k * 6 + a], hi = B[k * 6 + 3 + a], m = lo + hi; if (lo < b[a]) b[a] = lo; if (hi > b[a + 3]) b[a + 3] = hi; if (m < c[a]) c[a] = m; if (m > c[a + 3]) c[a + 3] = m; } } work += e - s; if (work > 9000) { work = 0; yield; }
    const me_ = N_.length; if (e - s <= leaf) { for (let i = s; i < e; i++) order[made + i - s] = ids[i]; N_.push([b[0], b[1], b[2], me_ + 1, b[3], b[4], b[5], made * 4 + (e - s - 1)]); made += e - s; continue; }
    N_.push([b[0], b[1], b[2], 0, b[3], b[4], b[5], -1]); let ax = 0, w = c[3] - c[0]; for (let a = 1; a < 3; a++) if (c[a + 3] - c[a] > w) { w = c[a + 3] - c[a]; ax = a; }
    let mid = s; if (w > 1e-4) { const p = (c[ax] + c[ax + 3]) / 2; let i = s, j = e - 1; while (i <= j) { if (cen(ids[i], ax) < p) i++; else { const t = ids[i]; ids[i] = ids[j]; ids[j] = t; j--; } } mid = i; } if (mid <= s + (e - s >> 4) || mid >= e - (e - s >> 4)) { const q = Array.from(ids.subarray(s, e)).sort((x, y) => cen(x, ax) - cen(y, ax)); ids.set(q, s); mid = s + e >> 1; }
    stack.push([0, 0, me_], [mid, e, -1], [s, mid, -1]);
  }
  return { N_, order };
}
const fillNodes = (t, N_) => { const A = t.image.data; N_.forEach((q, i) => A.set(q, i * 8)); t.needsUpdate = true; };
let job = null, src = '', still = 0, dkey = null; function* gather() {
  const L = []; let c = 0; for (const o of W.objs) { if (DEF[o.t].ride) continue; for (const p of partsOf(o, undefined)) { const m = p.m, sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]), s = [sx, sy, sz].sort((a, b) => b - a); if (s[0] < .5 || s[1] < .10 || s[0] * s[1] < .28) continue; const w = winReal(p.p[0]) ? winBase(p.p[0]) : p.p[0]; L.push([m, KT[p.k] ?? 0, p.c[0], p.c[1], p.c[2], w === 9 || w === 10 || w > 20 ? 0 : Math.min(15, w | 0), p.p[2] || 3, (p.p[3] || 0) % 97, p.p[1] === 8 ? 1 : 0]); } if ((c += 1) % 24 === 0) yield; }
  for (const p of roadParts) if (p.k) L.push([p.m, KT[p.k] ?? 0, p.c[0], p.c[1], p.c[2], 0, 3, 0, 0]); for (const [x, z, s, k] of W.trees) { const h = hAt(x, z), g = k === 0 ? [.030, .060, .024] : k === 3 ? [.09, .12, .05] : [.055, .105, .028]; L.push([M4(x, h + s * (k ? 2.6 : .9), z, s * (k ? 5.2 : 4.2), s * (k ? 5.4 : 8.4), s * (k ? 5.2 : 4.2)).elements, k ? 3 : 4, ...g, 0, 3, 0, 0]); }
  const n = L.length, B = new Float32Array(n * 6); L.forEach((q, i) => boundsOf(q[0], B, i)); yield; const { N_, order } = yield* grow(B, n, 2); const tp = tex(n * 4), tn = tex(N_.length * 2), A = tp.image.data; for (let i = 0; i < n; i++) { const q = L[order[i]]; putPrim(A, i, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]); if (i % 3000 === 2999) yield; } fillNodes(tn, N_); U3.bN.value.dispose(); U3.bP.value.dispose(); U3.bN.value = tn; U3.bP.value = tp; U3.bOn.value = n; X.rtN = [n, N_.length];
}
function stepScene(dt, all) {
  if (dkey !== W.objs || src !== W.roads.length + '_' + W.trees.length) { dkey = W.objs; src = W.roads.length + '_' + W.trees.length; still = U3.bOn.value ? 1.2 : 0; job = null; X.rtD = 1; } if (X.rtD && !job && (still -= dt) <= 0) { X.rtD = 0; job = gather(); }
  if (job) { const t = performance.now(); while (all || performance.now() - t < 3) if (job.next().done) { job = null; break; } }
}
// things that move: cars, trains, people
const DM = 120, dB = new Float32Array(DM * 6), dL = []; function movers() {
  dL.length = 0; const c0 = cam.position, add = (m, t, c, near_) => { if (dL.length < DM) dL.push([m.elements, t, c[0], c[1], c[2], near_ || 0]); }, car = (c, len, h, w) => { if (Math.hypot(c.x - c0.x, c.z - c0.z) > 90) return; const k = kcol(c.c ?? 0xffffff), M = M4(c.x, c.y, c.z, 1, 1, 1, c.pitch || 0, c.yaw, c.roll || 0); add(M.clone().multiply(M4(0, .32, 0, w, h * .42, len)), 0, k); add(M.clone().multiply(M4(0, .32 + h * .42, -len * .06, w * .82, h * .40, len * .52)), 0, [.012, .014, .018]); };
  for (const c of cars) if (!(c.dead > 0 || c.gone)) c.bus ? car(c, 11, 3.1, 2.5) : car(c, 4.6, 1.5, 1.85); for (const c of [...parked, ...(drv ? [drv] : []), ...(window.NET ? NET.rides() : [])]) { const R = RIDE[c.k]; car(c, R.d, R.h, R.w * .92); }
  for (const c of TR.cars) if (c.m && Math.hypot(c.x - c0.x, c.z - c0.z) < 140) { add(c.m.clone().multiply(M4(0, .7, 0, 3.05, 1.25, 10)), 0, [.55, .60, .62]); add(c.m.clone().multiply(M4(0, 1.95, 0, 3.0, .95, 9.9)), 0, [.02, .025, .03]); add(c.m.clone().multiply(M4(0, 2.9, 0, 3.0, .65, 10)), 0, [.45, .48, .50]); }
  const fig = (b, c) => { if (Math.hypot(b.x - c0.x, b.z - c0.z) < 60) add(M4(b.x, b.y + .02, b.z, .46, 1.78 * (b.cr ? .7 : 1), .34, 0, b.yaw || 0), 3, c); }; for (const f of folk) if (f.on) fig(f, [.10, .12, .16]); for (const b of bots) if (!b.dead) fig(b, [.05, .05, .04]); if (walking && !drv && !me.dead && !me.tr && !me.bus) fig({ x: me.x, y: me.y, z: me.z, yaw: me.yaw }, [.03, .07, .20]);
  const n = dL.length; U3.dOn.value = n; if (!n) return; dL.forEach((q, i) => boundsOf(q[0], dB, i)); const g = grow(dB, n, 1); let r; do r = g.next(); while (!r.done); const { N_, order } = r.value, A = U3.dP.value.image.data; for (let i = 0; i < n; i++) { const q = dL[order[i]]; putPrim(A, i, q[0], q[1], q[2], q[3], q[4], 0, 3, 0, 0); } U3.dP.value.needsUpdate = true; fillNodes(U3.dN.value, N_);
}

// ---------- firing a ray
const RAY = `uniform highp sampler2D bN,bP,dN,dP,gH;uniform sampler2D pcSD,ltM,shM;uniform int bOn,dOn;uniform mat4 shX;uniform vec3 sunD,sunC,hS,hG,sT,sH,camW;uniform float nit,wetU;
#define TX(s,i) texelFetch(s,ivec2((i)&1023,(i)>>10),0)
float hT;vec3 hN;vec4 hI;vec3 hP,hS_;
void prim(highp sampler2D P,int i,vec3 o,vec3 d){vec4 a=TX(P,i*4),b=TX(P,i*4+1),c=TX(P,i*4+2),q=TX(P,i*4+3);vec3 O=vec3(dot(a.xyz,o)+a.w,dot(b.xyz,o)+b.w,dot(c.xyz,o)+c.w),D=vec3(dot(a.xyz,d),dot(b.xyz,d),dot(c.xyz,d));D=mix(D,vec3(1e-6),vec3(lessThan(abs(D),vec3(1e-6))));int ty=int(q.y)&7;float t=-1.;vec3 n=vec3(0.);
  if(ty==3){vec3 e=O-vec3(0.,.5,0.);float A=dot(D,D),B=dot(e,D),C_=dot(e,e)-.25,h=B*B-A*C_;if(h<0.)return;t=(-B-sqrt(h))/A;n=e+D*t;}
  else{vec3 iD=1./D,p=(vec3(-.5,0.,-.5)-O)*iD,r=(vec3(.5,1.,.5)-O)*iD,mi=min(p,r),ma=max(p,r);float t0=max(mi.x,max(mi.y,mi.z)),t1=min(ma.x,min(ma.y,ma.z));if(t0>t1)return;n=mi.x>=t0?vec3(-sign(D.x),0.,0.):mi.y>=t0?vec3(0.,-sign(D.y),0.):vec3(0.,0.,-sign(D.z));
    if(ty==1){float A=dot(D.xz,D.xz),B=dot(O.xz,D.xz),C_=dot(O.xz,O.xz)-.25,h=B*B-A*C_;if(h<0.)return;h=sqrt(h);float u=(-B-h)/A,v=(-B+h)/A;float y0=max(mi.y,u);t1=min(ma.y,v);if(y0>t1)return;n=u>=mi.y?vec3(O.x+D.x*u,0.,O.z+D.z*u):vec3(0.,-sign(D.y),0.);t0=y0;}
    else if(ty>1){vec4 pl[4];int m=2;if(ty==5){pl[0]=vec4(0.,1.,1.,.5);m=1;}else{pl[0]=vec4(0.,.5,1.,.5);pl[1]=vec4(0.,.5,-1.,.5);if(ty==4){pl[2]=vec4(1.,.5,0.,.5);pl[3]=vec4(-1.,.5,0.,.5);m=4;}}for(int k=0;k<m;k++){float g=dot(pl[k].xyz,D),f=pl[k].w-dot(pl[k].xyz,O);if(abs(g)<1e-7){if(f<0.)return;continue;}float u=f/g;if(g<0.){if(u>t0){t0=u;n=pl[k].xyz;}}else t1=min(t1,u);}if(t0>t1)return;}
    t=t0;}
  if(t<.015||t>=hT)return;hT=t;hP=O+D*t;hN=normalize(n.x*a.xyz+n.y*b.xyz+n.z*c.xyz);hS_=1./vec3(length(a.xyz),length(b.xyz),length(c.xyz));hI=q;}
void walk(highp sampler2D N,highp sampler2D P,int cnt,int lim,vec3 o,vec3 d){vec3 iD=1./mix(d,vec3(1e-6),vec3(lessThan(abs(d),vec3(1e-6))));int i=0,end=0;{end=int(TX(N,0).w);}for(int g=0;g<lim;g++){if(i>=end)break;vec4 a=TX(N,i*2),b=TX(N,i*2+1);vec3 p=(a.xyz-o)*iD,q=(b.xyz-o)*iD,mi=min(p,q),ma=max(p,q);float e=max(max(mi.x,mi.y),max(mi.z,0.)),f=min(min(ma.x,ma.y),min(ma.z,hT));if(e<=f){if(b.w>=0.){int k=int(b.w),s=k>>2,n=(k&3)+1;for(int j=0;j<n;j++)prim(P,s+j,o,d);i=int(a.w);}else i++;}else i=int(a.w);}}
float landY(vec2 p){vec2 g=clamp((p+960.)/4.,0.,479.99);ivec2 i=ivec2(g);vec2 f=g-vec2(i);return mix(mix(texelFetch(gH,i,0).r,texelFetch(gH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(gH,i+ivec2(0,1),0).r,texelFetch(gH,i+ivec2(1,1),0).r,f.x),f.y);}
float land(vec3 o,vec3 d,float mx){float t=.3,pt=0.;for(int i=0;i<34;i++){vec3 p=o+d*t;if(t>mx||p.y>175.&&d.y>0.||max(abs(p.x),abs(p.z))>958.)return -1.;float h=max(landY(p.xz),0.),g=p.y-h;if(g<.05){float a=pt,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;vec3 q=o+d*m;if(q.y<max(landY(q.xz),0.))b=m;else a=m;}return b;}pt=t;t+=max(.35+t*.02,g*.7);}return -1.;}
vec3 skyOf(vec3 d){float y=max(d.y,0.);return mix(sH,sT,pow(y,.55))*(d.y<0.?.35:1.)+sunC*.9*pow(max(dot(d,sunD),0.),900.);}
float sunAt(vec3 p){vec4 s=shX*vec4(p+sunD*.12,1.);if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.)return 1.;vec4 q=texture2D(shM,s.xy);float z=dot(q,vec4(1.,1./256.,1./65536.,1./16777216.)*(255./256.));return step(s.z-.0022,z);}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
// what the ray lands on, lit
vec3 shade(vec3 p,vec3 n,vec3 al,vec3 em){float s=max(dot(n,sunD),0.);if(s>0.)s*=sunAt(p);vec3 L=sunC*s+mix(hG,hS,n.y*.5+.5);vec4 l=texture2D(ltM,(p.xz+960.)/1920.);float w=l.r+l.g;if(w>.002&&nit>.1){float y=l.b/w*50.,rc=max(l.a/w*10.,.6),h=p.y-y;L+=(vec3(1.,.60,.27)*l.r+vec3(.86,.93,1.)*l.g)*smoothstep(rc,rc*.45,h)*smoothstep(-4.,-1.5,h)*4.2*smoothstep(.14,.8,nit)*(.5+.5*n.y+.3);}return al*L*.3183+em;}
bool fire(vec3 o,vec3 d,float mx,out vec3 col,out float dist){hT=mx;hI=vec4(-1.);if(bOn>0)walk(bN,bP,bOn,420,o,d);if(dOn>0)walk(dN,dP,dOn,90,o,d);float g=land(o,d,hT);vec3 al,em=vec3(0.),n,p;
  if(g>0.&&g<hT){hT=g;p=o+d*g;float rd=texture2D(pcSD,(p.xz+960.)/1920.).r;n=normalize(vec3(landY(p.xz-vec2(1.,0.))-landY(p.xz+vec2(1.,0.)),2.,landY(p.xz-vec2(0.,1.))-landY(p.xz+vec2(0.,1.))));if(landY(p.xz)<0.){col=mix(vec3(.02,.06,.07),skyOf(reflect(d,vec3(0.,1.,0.))),.45);dist=g;return true;}al=rd<4.?vec3(.045):rd<6.?vec3(.28,.27,.25):p.y<2.2?vec3(.42,.36,.24):p.y>62.?vec3(.7):vec3(.085,.115,.036);al*=1.-.3*wetU;}
  else if(hI.x<0.){dist=mx;return false;}
  else{p=o+d*hT;n=hN;float c=hI.x;al=vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;al*=al;int k=int(hI.y);if((k&256)!=0){em=al*(.6+nit*2.4);}int w=(k>>3)&31;if(w>0&&abs(n.y)<.4){float u=(abs(dot(n.xz,n.xz))>0.&&abs(hP.x)>.4985?hP.z*hS_.z:hP.x*hS_.x),y=hP.y*hS_.y,W_=w==2?1.7:2.8;vec2 ce=vec2(floor(u/W_),floor(y/hI.z)),f=vec2(fract(u/W_),fract(y/hI.z));float in_=w==2?step(.04,f.x)*step(.10,f.y):w==3?step(.28,f.y)*step(f.y,.86):step(.22,f.x)*step(f.x,.78)*step(.26,f.y)*step(f.y,.84);if(in_>.5){float h=h3(vec3(ce,hI.w));al=vec3(.03,.04,.05);em=skyOf(reflect(d,n))*.35+step(.52,h)*nit*mix(vec3(1.,.62,.30),vec3(.9,.88,.8),step(.8,h))*.95;}}}
  col=shade(p,n,al,em);dist=hT;return true;}
`; X.RAY = RAY;

// ---------- light bouncing around, gathered over time
let GA, GB, G2, giM, blM, flip = 0; const PV = new T.Matrix4(), mkG = P0 => {
  const nor = P0.POS; giM = P0.FS(nor + RAY + `uniform sampler2D hist;uniform mat4 pvM;uniform float fr;uniform vec2 gpx;uniform int N;
    vec2 rnd2(vec2 p,float k){return fract(vec2(ign(p+k*5.588238),ign(p.yx+k*3.7373+17.))+vec2(.754877,.569840)*k);}
    void main(){float z=texture2D(tD,v).r;if(z>=1.){gl_FragColor=vec4(0.,0.,0.,.999);return;}vec3 p=at(v),n=nor(v,p);if(dot(n,p)>0.)n=-n;vec3 wp=(iV*vec4(p,1.)).xyz,wn=normalize((iV*vec4(n,0.)).xyz);float dz=-p.z;vec3 up=abs(wn.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),tx=normalize(cross(up,wn)),ty=cross(wn,tx);vec3 o=wp+wn*(.03+dz*.004);vec4 s=vec4(0.);
      for(int i=0;i<N;i++){vec2 r=rnd2(gl_FragCoord.xy,fr+float(i)*.5);float a=6.2832*r.x,q=sqrt(r.y);vec3 d=normalize(tx*cos(a)*q+ty*sin(a)*q+wn*sqrt(max(0.,1.-r.y))),c;float t;if(fire(o,d,48.,c,t))s+=vec4(min(c,vec3(3.)),smoothstep(0.,9.,t)*.55);else s+=vec4(0.,0.,0.,1.);}s/=float(N);if(!(dot(s,s)<1e4))s=vec4(0.,0.,0.,1.);
      float dep=floor(dz*64.),w=0.;vec4 h=vec4(0.);vec4 c=pvM*vec4(wp,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&c.w>0.){vec2 g=u/gpx-.5,f=fract(g);ivec2 b=ivec2(floor(g));for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec4 q=texelFetch(hist,b+ivec2(i,j),0);float hd=floor(q.a)/64.,k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*step(abs(hd-c.w),.05*c.w+.15);h+=vec4(q.rgb,fract(q.a)/.999)*k;w+=k;}}
      if(w>.08)s=mix(h/w,s,N>1?.10:.07);gl_FragColor=vec4(s.rgb,dep+clamp(s.a,0.,1.)*.999);}`, { ...P0.P0, ...U3, hist: { value: null }, pvM: { value: new T.Matrix4() }, fr: { value: 0 }, gpx: { value: new T.Vector2() }, N: { value: 1 } });
  blM = P0.FS(`varying vec2 v;uniform sampler2D tS;uniform vec2 d;uniform float raw;void main(){vec4 c=texture2D(tS,v);float cd=raw>.5?floor(c.a)/64.:floor(c.a);vec4 s=vec4(0.);float w=0.;for(int i=-5;i<=5;i++){vec4 q=texture2D(tS,v+d*float(i));float qd=raw>.5?floor(q.a)/64.:floor(q.a)/64.;float k=exp(-float(i*i)*.07)*step(abs(qd-(raw>.5?cd:cd/64.)),.03*(raw>.5?cd:cd/64.)+.10);s+=vec4(q.rgb,fract(q.a)/.999)*k;w+=k;}s/=max(w,.001);gl_FragColor=vec4(s.rgb,floor(c.a)+clamp(s.a,0.,1.)*.999);}`, { tS: { value: null }, d: { value: new T.Vector2() }, raw: { value: 1 } });
};
X.rtSize = (P0, w, h) => { for (const q of [GA, GB, G2]) q?.dispose(); if (!X.rt) { GA = GB = G2 = null; return; } if (!giM) mkG(P0); const k = 2, mk = () => new T.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), { type: T.FloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); GA = mk(); GB = mk(); G2 = mk(); };
X.rtStep = dt => {
  if (!X.rt) return; stepScene(dt, X.rtNow); movers(); U3.gH.value = X.hTex(); U3.ltM.value = X.ltTex(); if (sunL.shadow.map) { U3.shM.value = sunL.shadow.map.texture; U3.shX.value.copy(sunL.shadow.matrix); } U3.sunD.value.copy(U.sun.value); U3.sunC.value.copy(sunL.color).multiplyScalar(sunL.intensity); U3.hS.value.copy(hemi.color).multiplyScalar(hemi.intensity); U3.hG.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity); U3.sT.value.copy(U.top.value); U3.sH.value.copy(U.hor.value); U3.nit.value = U.night.value; U3.wetU.value = X.wet;
};
let fr = 0; X.rtLight = blit => {
  if (!GA || !U3.bOn.value) return null; const src_ = flip ? GA : GB, dst = flip ? GB : GA; flip ^= 1; giM.uniforms.hist.value = src_.texture; giM.uniforms.pvM.value.copy(PV); giM.uniforms.fr.value = fr = (fr + 1) % 64; giM.uniforms.gpx.value.set(1 / dst.width, 1 / dst.height); giM.uniforms.N.value = X.rt > 1 ? 2 : 1; blit(giM, dst); PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  blM.uniforms.tS.value = dst.texture; blM.uniforms.d.value.set(1.4 / dst.width, 0); blit(blM, G2); X.rtB ??= null; const o = X.rtO && X.rtO.width === dst.width && X.rtO.height === dst.height ? X.rtO : (X.rtO?.dispose(), X.rtO = new T.WebGLRenderTarget(dst.width, dst.height, { type: T.FloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter })); blM.uniforms.tS.value = G2.texture; blM.uniforms.d.value.set(0, 1.4 / dst.height); blit(blM, o); return o.texture;
};
}
