// Groundwork: everything you can build. Each piece returns a list of simple parts; all parts are drawn in a few instanced meshes.
"use strict";
const wedge = () => { const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [.5, 1, -.5], f = [-.5, 1, -.5]; const t = [a, b, e, a, e, f, c, d, f, c, f, e, d, a, f, b, c, e, a, d, c, a, c, b]; g.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g; };
const prism = () => { const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [.5, 1, 0], f = [-.5, 1, 0]; const t = [a, b, e, a, e, f, c, d, f, c, f, e, d, a, f, b, c, e, a, d, c, a, c, b]; g.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g; };
const hip = () => { const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [.18, 1, 0], f = [-.18, 1, 0]; const t = [a, b, e, a, e, f, c, d, f, c, f, e, d, a, f, b, c, e, a, d, c, a, c, b]; g.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g; };
const up5 = g => g.translate(0, .5, 0);
const dome = new T.SphereGeometry(.5, 20, 8, 0, 6.2832, 0, Math.PI / 2); dome.scale(1, 2, 1);
const pyr = new T.ConeGeometry(.7071, 1, 4, 1); pyr.rotateY(Math.PI / 4); up5(pyr);
const GEO = { box: up5(new T.BoxGeometry(1, 1, 1)), prism: prism(), hip: hip(), wedge: wedge(), cyl: up5(new T.CylinderGeometry(.5, .5, 1, 20)), cone: up5(new T.ConeGeometry(.5, 1, 20)), pyr: pyr.toNonIndexed(), dome };
GEO.pyr.computeVertexNormals();
{ const a = up5(new T.CylinderGeometry(.5, .5, 1, 28, 1, true)).toNonIndexed(), b = up5(new T.CylinderGeometry(.485, .485, 1, 28, 1, true)).toNonIndexed(), P = [...a.attributes.position.array], Q = [...a.attributes.normal.array], p = b.attributes.position.array, q = b.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (const k of [0, 6, 3]) { P.push(p[i + k], p[i + k + 1], p[i + k + 2]); Q.push(-q[i + k], -q[i + k + 1], -q[i + k + 2]); }
  const g = GEO.tube = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); }
const KINDS = Object.keys(GEO);
// windows, shared by the drawing code and by bullets: [cell width, y0, y1 from top, half width rule]
const winBase = w => w > 10 && w < 14 || w === 17 ? w - 10 : w, winReal = w => w >= 4 && w < 7 || w > 10 && w < 14 || w === 17;
function winCell(win, fh, len) { const b = winBase(win), n = Math.max(1, Math.floor(len / (b === 1 ? 2.9 : b === 2 ? 1.6 : b === 3 ? 3 : b === 4 ? 2.7 : b === 5 ? 3.4 : b === 6 ? 3 : 2.2) + .5)), cw = len / n;
  const [hw, y0, y1] = b === 1 || b === 7 ? [Math.min(.68, cw * .34), .85, fh - .55] : b === 2 ? [cw * .5 - .05, .5, fh - .06] : b === 3 ? [cw * .5 - .06, .8, fh - .5] : b === 4 ? [Math.min(.62, cw * .34), .95, 2.25] : b === 5 ? [cw * .5 - .28, .35, 2.6] : [cw * .5 - .1, .5, 3.1]; return { cw, hw, y0, y1 }; }
// damage: spheres cut out of parts. Kept in one small float texture that each part points into.
const DW = 256, DH = 64, dmData = new Float32Array(DW * DH * 4), dmTex = new T.DataTexture(dmData, DW, DH, T.RGBAFormat, T.FloatType); dmTex.magFilter = dmTex.minFilter = T.NearestFilter; dmTex.needsUpdate = true; let dmN = 0;

const FACADE = `
{ vec3 n=vLN; vec3 c2=vC2; float win=floor(vP.x+.5), mt=floor(vP.y+.5), fh=vP.z, seed=floor(vP.w+.5); vec3 w=diffuseColor.rgb; vec3 em=vec3(0.);
  if(win==9.||win==10.){ vec2 hk=floor((vP.zw+50.)/100.),q=abs(vLP.xz-(vP.zw-100.*hk)); if(q.x<hk.x*.05&&q.y<hk.y*.05) discard; }
  vec4 nz=texture2D(tN,vW.xz*.07+vW.y*.05); vec4 nf=texture2D(tN,(vW.xz+vW.yy*vec2(1.,.7))*.6);
  bool side=abs(n.y)<.5; float u,len,v=vLP.y,fs=0.; bool real=(win>=4.&&win<7.)||(win>10.&&win<14.)||win==17.; float bw=win>10.?win-10.:win;
  bool inner=real&&n.z<-.5; vec2 tu;
#ifdef ROUND
  float rr=vSc.x*.5; len=6.2832*rr; u=atan(vLP.x,vLP.z)*rr+len*.5; inner=dot(n.xz,vLP.xz)<0.; vec2 rd=normalize(vLP.xz); tu=vD.zw*rd.y+vec2(vD.w,-vD.z)*rd.x;
  if(win==14.&&vLP.z>0.&&abs(vLP.x)<.7&&v<2.3) discard;
#else
  fs=floor(n.x+.5)+floor(n.z+.5)*2.; bool xf=abs(n.x)>.5; len=xf?vSc.z:vSc.x; u=(xf?vLP.z:vLP.x)+len*.5; tu=xf?vec2(-vD.w,vD.z):vD.zw;
#endif
  float cw=1.,hw=0.,y0=0.,y1=0.; vec2 id=vec2(0.),f=vec2(9.); bool cell=side&&win>0.&&win!=9.&&win!=10.&&win!=14.&&len>1.3; vec2 fw=fwidth(vec2(u,v));
  if(cell){ cw=bw==1.?2.9:bw==2.?1.6:bw==3.?3.:bw==4.?2.7:bw==5.?3.4:bw==6.?3.:2.2; float nc=max(1.,floor(len/cw+.5)); cw=len/nc;
    id=vec2(floor(u/cw),floor(v/fh)); f=vec2(fract(u/cw)*cw-cw*.5,fract(v/fh)*fh);
    if(bw==1.||bw==7.){hw=min(.68,cw*.34);y0=.85;y1=fh-.55;} else if(bw==2.){hw=cw*.5-.05;y0=.5;y1=fh-.06;} else if(bw==3.){hw=cw*.5-.06;y0=.8;y1=fh-.5;}
    else if(bw==4.){hw=min(.62,cw*.34);y0=.95;y1=2.25;} else if(bw==5.){hw=cw*.5-.28;y0=.35;y1=2.6;} else {hw=cw*.5-.1;y0=.5;y1=3.1;} }
  // damage
  float edge=9.; bool broke=false; int cnt=int(vD.y+.5);
  if(cnt>0){ vec2 uvc=vec2((id.x+.5)*cw,id.y*fh+(y0+y1)*.5);
    for(int i=0;i<64;i++){ if(i>=cnt) break; int k=int(vD.x+.5)+i; vec4 D=texelFetch(tD,ivec2(k%256,k/256),0); vec3 q=D.xyz-vW;
      if(D.w>0.) edge=min(edge,length(q)+(nf.r-.5)*min(D.w,2.)*.55+(nf.b-.5)*min(D.w,2.)*.3-D.w);
      if(cell){ vec2 P=vec2(u+dot(q.xz,tu),v+q.y); vec2 e=abs(P-uvc); float dn=abs(dot(q.xz,vec2(-tu.y,tu.x))); if(D.w>0.? length(vec3(e,dn))<D.w*1.8+.5 : (e.x<cw*.5&&e.y<fh*.5&&dn<1.2)) broke=true; } }
    if(edge<0.) discard; }
#ifdef GLASS
  if(!cell) discard; vec2 gq=vec2(hw-abs(f.x),min(f.y-y0,y1-f.y)); float ge=min(gq.x,gq.y); if(ge<0.) discard;
  float sh=abs(fract((f.x+f.y*.6)*2.3+seed*.3)-.5)+abs(fract((f.y-f.x*.7)*1.9+id.x*.37)-.5); if(broke&&ge>.05+sh*sh*.32) discard;
  vec3 V=normalize(vW-cameraPosition),NN=normalize(vWN); vec3 R=reflect(V,NN); float fz=pow(1.-min(abs(dot(V,NN)),1.),3.5);
  vec3 sk=R.y>0.?mix(hor,top,pow(R.y,.6)):hor*.35; float h=fract(sin(dot(id+vec2(seed*7.+fs*13.,seed*3.),vec2(12.98,78.23)))*43758.5); float on=step(.55,h);
  vec3 g=sk*(inner?.35:.9)+sunCol*pow(max(dot(R,normalize(sun)),0.),260.)*2.5*(1.-night); float al=inner?.07+.25*fz:(bw==2.?.34:.2)+.62*fz;
  if(bw==2.) g=mix(g,w*.6,.35); if(!inner){ g=mix(g,vec3(1.,.66,.32)*.8,on*night*.7); al=mix(al,.42,on*night); }
  if(broke){ g=mix(g,vec3(.8,.95,1.),.5); al=.7; }
  diffuseColor=vec4(vec3(0.),al); totalEmissiveRadiance+=g; }
#else
  if(cell&&real){ float hx=fw.x*.75+.004; bool bar=!broke&&(bw==1.||bw==4.||bw==5.||bw==7.)&&(abs(f.x)<.025||abs(f.y-mix(y0,y1,.6))<.025); if(abs(f.x)<hw&&f.y>y0&&f.y<y1&&!bar) discard; }
  if(!gl_FrontFacing){ diffuseColor.rgb=vec3(.20,.185,.17)*mix(.7,1.3,nf.g); totalEmissiveRadiance+=vec3(.03); } else {
  bool roofy=mt==4.;
  if(roofy&&(abs(n.x)>.9||n.y<-.5)) { w=c2; }
  else if(win>0.&&win!=9.&&win!=10.&&n.y>.5) { w=c2*mix(.85,1.1,nz.r); }
  else {
    float lod=1.-smoothstep(.02,.10,max(fw.x,fw.y));
    if(mt==0.) w*=mix(.93,1.07,nz.r)*mix(.97,1.03,nf.g);
    else if(mt==1.){ float r=floor(v/.09); vec2 b=vec2(fract(u/.26+mod(r,2.)*.5),fract(v/.09)); float h=fract(sin(dot(vec2(floor(u/.26+mod(r,2.)*.5),r),vec2(12.98,78.2)))*4375.5); float m=step(.06,b.x)*step(.14,b.y); w*=mix(1.,mix(1.25,.82+.3*h,m),lod)*mix(.85,1.12,nz.r); }
    else if(mt==2.){ float b=fract(v/.2); w*=mix(1.,.82+.22*smoothstep(0.,.25,b),1.-smoothstep(.05,.2,fw.y)); }
    else if(mt==3.){ vec2 b=abs(fract(vec2(u/3.,v/3.))-.5)*3.; float l=max(smoothstep(1.46-fw.x,1.49,b.x),smoothstep(1.46-fw.y,1.49,b.y)); w*=mix(.86,1.08,nz.b)*(1.-.22*l); }
    else if(roofy){ float s=(abs(n.x)>.4?vLP.x:vLP.z); float s2=(abs(n.x)>.4?vLP.z:vLP.x); float f2=fwidth(s); float row=floor(s/.34); float b=fract(s/.34); float h=fract(sin(dot(vec2(row,floor(s2/.3+mod(row,2.)*.5)),vec2(12.98,78.2)))*4375.5); w*=mix(1.,(.78+.3*b)*(.88+.24*h),1.-smoothstep(.06,.25,f2))*mix(.86,1.1,nz.r); }
    else if(mt==5.){ float b=fract(u/.22); w*=mix(1.,.8+.25*smoothstep(0.,.15,b),1.-smoothstep(.04,.2,fw.x))*mix(.85,1.12,texture2D(tN,vec2(u*.5,v*.04+vLP.z*.04)).r); }
    else if(mt==6.) w*=mix(.75,1.25,nz.b)*mix(.8,1.2,nf.g);
    else if(mt==8.) { em+=w*mix(.15,2.6,night); }
    else if(mt==15.){ vec2 q=side?vec2(u,v):vLP.xz+vSc.xz*.5; vec2 S=side?vec2(len,vSc.y):vSc.xz; if(S.y>S.x){ q=q.yx; S=S.yx; } float m=max(1.,floor(S.x/.42+.5)),cl=S.x/m,k=floor(q.x/cl); vec2 e=vec2(fract(q.x/cl)-.5,0.)*cl; e.y=q.y-S.y*.5; float px=max(fw.x,fw.y),r=min(.13,S.y*.42); float a=1.-smoothstep(r-px,r+px,length(e)); a=mix(a,.32,smoothstep(.12,.4,px)); float on=.3+.7*step(mod(k-floor(bT*5.),3.),.5); vec3 L=c2*(.55+on); w=mix(w*.5,L*.8,a); em+=a*L*mix(.35,2.8,night)+w*night*.25; }
    else if(mt==16.){ vec2 q=vLP.xz/1.6,g=fract(q)-.5,h2=fract(q+.5)-.5; float d=abs(g.x)+abs(g.y),r1=length(g),r2=length(h2),px=max(fwidth(q.x),fwidth(q.y)),fd=1.-smoothstep(.1,.4,px); float a=1.-smoothstep(.018,.03+px,abs(d-.5)),s1=1.-smoothstep(.13,.14+px,r1),s2=1.-smoothstep(.02,.03+px,abs(r1-.2)),s3=1.-smoothstep(.09,.1+px,abs(h2.x)+abs(h2.y)); w=mix(w,c2,fd*max(max(a,s2)*.8,s3)); w=mix(w,vec3(.05,.16,.2),fd*s1); w*=mix(.85,1.1,nf.g); em+=w*mix(.32,1.4,night); }
    else if(mt==10.){ float r=floor(v/.55); vec2 b=vec2(fract(u/1.1+mod(r,2.)*.5),fract(v/.55)); float h=fract(sin(dot(vec2(floor(u/1.1+mod(r,2.)*.5),r),vec2(12.98,78.2)))*4375.5); float m=step(.03,b.x)*step(.05,b.y); w*=mix(1.,mix(.7,.86+.26*h,m),1.-smoothstep(.1,.4,max(fw.x,fw.y)))*mix(.85,1.1,nz.r); }
    else if(mt==11.) w=mix(w,vec3(.93),step(.5,fract(u/1.1)));
    else if(mt==12.){ if(n.y<-.5) w=vec3(.86,.83,.77); w*=mix(.96,1.04,nz.r); em+=w*(.07+night*.24); }
    else if(mt==13.){ vec2 b=fract(vLP.xz/.9); w*=mix(1.,.86,step(.965,max(b.x,b.y)))*mix(.92,1.06,nz.r); if(n.y<-.5) w=vec3(.86,.83,.77); em+=w*(.05+night*.2); }
    if(mt==5.&&n.y<-.5) { w=vec3(.86,.82,.74); em+=vec3(.9,.6,.3)*(.04+night*.25); }
    if(inner){ w=vec3(.86,.82,.74)*mix(.97,1.03,nf.g); em+=vec3(.9,.6,.3)*(.05+night*.32); }
    if(cell){
      vec2 hf=max(fw*.75,vec2(.004)); vec2 q=vec2(abs(f.x)-hw, max(y0-f.y,f.y-y1));
      float a=(1.-smoothstep(-hf.x,hf.x,q.x))*(1.-smoothstep(-hf.y,hf.y,q.y));
      float fr=(1.-smoothstep(-hf.x,hf.x,q.x-.11))*(1.-smoothstep(-hf.y,hf.y,q.y-.11));
      float far=smoothstep(.35,.9,max(fw.x/cw,fw.y/fh)*1.6); float av=(2.*hw/cw)*((y1-y0)/fh); a=mix(a,av,far); fr=mix(fr,av,far);
      if(v>vSc.y-.25&&!real) {a=0.;fr=0.;}
      float mul=1.; if(bw!=2.&&bw!=6.&&bw!=3.&&!broke){ mul=smoothstep(.02,.03+hf.x,abs(f.x))*smoothstep(.02,.03+hf.y,abs(f.y-mix(y0,y1,.6))); mul=mix(mul,1.,smoothstep(.02,.08,fw.x)); }
      if(real){ w=mix(w,bw==2.?w*.7:vec3(.9),(1.-step(.11,q.x))*(1.-step(.11,q.y))); }
      else { w=mix(w,bw==2.?w*.75:vec3(.86),fr*(1.-a*mul)); a*=mul;
        vec3 V=normalize(vW-cameraPosition),NN=normalize(vWN); vec3 R=reflect(V,NN); float fz=.12+.88*pow(1.-max(dot(-V,NN),0.),4.);
        vec3 sk=R.y>0.?mix(hor,top,pow(R.y,.6)):hor*.35; vec3 gl=mix(bw==2.?w*.28:vec3(.035,.05,.06),sk,fz*(bw==2.?.95:.7)); gl+=sunCol*pow(max(dot(R,normalize(sun)),0.),260.)*2.5*(1.-night);
        float h=fract(sin(dot(id+vec2(seed*7.+fs*13.,seed*3.),vec2(12.98,78.23)))*43758.5); float on=mix(step(.55,h),.45,far);
        w*=1.-a; em+=a*(gl*mix(1.,.5,night)+on*night*mix(vec3(1.,.62,.28),vec3(.95,.86,.7),fract(h*17.))*(.35+.75*fract(h*9.))); } }
  }
  if(side&&vSc.y>1.8) w*=mix(.66,1.,smoothstep(-.1,1.3,v))*mix(.9,1.,smoothstep(0.,.8,vSc.y-v));
  if(cnt>0){ w=mix(vec3(.30,.27,.24),w,smoothstep(.04,.10,edge)); w*=mix(.32,1.,smoothstep(0.,.9,edge)); }
  diffuseColor.rgb=w; totalEmissiveRadiance+=em; } }
#endif
`;
function partMat(round, glass) {
  const m = new (window.PCX ? T.MeshStandardMaterial : T.MeshLambertMaterial)({ side: glass ? T.FrontSide : T.DoubleSide, transparent: !!glass, depthWrite: !glass }); m.defines = {}; if (round) m.defines.ROUND = 1; if (glass) m.defines.GLASS = 1;
  m.onBeforeCompile = s => {
    for (const k of ['tN', 'night', 'sun', 'sunCol', 'top', 'hor']) s.uniforms[k] = U[k]; s.uniforms.tD = { value: dmTex }; s.uniforms.bT = U.time;
    const vr = 'varying vec3 vLP,vLN,vSc,vW,vWN,vC2;varying vec4 vP,vD;';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iP;attribute vec3 iC2;attribute vec2 iD;' + vr).replace('#include <begin_vertex>', `#include <begin_vertex>
      vP=iP; vC2=iC2; vD=vec4(iD,normalize(instanceMatrix[0].xz)); vSc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vLP=position*vSc; vLN=normalize(normal/vSc);
      vec4 pw=instanceMatrix*vec4(position,1.); vW=pw.xyz; vWN=normalize(mat3(instanceMatrix)*(normal/(vSc*vSc)));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tN;uniform highp sampler2D tD;uniform float night,bT;uniform vec3 sun,sunCol,top,hor;' + vr).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (window.PCX ? PCX.facade(FACADE) : FACADE)); window.PCX?.part(s, glass);
  };
  m.customProgramCacheKey = () => 'part' + !!round + !!glass; return m;
}
const matFlat = partMat(false), matRound = partMat(true), glsFlat = partMat(false, true), glsRound = partMat(true, true);
class PartSet {
  constructor(glass) { this.glass = glass; this.group = new T.Group(); this.m = {}; }
  fill(parts) {
    const by = {}; for (const k of KINDS) by[k] = []; for (const p of parts) if (!POT.on || potPart(p)) by[p.k].push(p);
    for (const k of KINDS) {
      const L = by[k]; let m = this.m[k];
      if (!L.length) { if (m) { m.count = 0; m.visible = false; } continue; }
      if (!m || m.cap < L.length) {
        if (m) { this.group.remove(m); m.geometry.dispose(); m.dispose(); }
        const cap = Math.ceil(L.length * 1.4 + 16), g = GEO[k].clone(); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); g.setAttribute('iD', new T.InstancedBufferAttribute(new Float32Array(cap * 2), 2)); g.setAttribute('iC2', new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
        m = new T.InstancedMesh(g, k === 'cyl' || k === 'cone' || k === 'dome' || k === 'tube' ? (this.glass ? glsRound : matRound) : this.glass ? glsFlat : matFlat, cap); m.cap = cap; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.frustumCulled = false; m.castShadow = m.receiveShadow = !this.glass; if (this.glass) m.renderOrder = 4; this.m[k] = m; this.group.add(m);
      }
      const A = m.instanceMatrix.array, K = m.instanceColor.array, P = m.geometry.attributes.iP.array, Q = m.geometry.attributes.iC2.array, E = m.geometry.attributes.iD.array;
      L.forEach((p, i) => { A.set(p.m, i * 16); K.set(p.c, i * 3); P.set(p.p, i * 4); Q.set(p.c2, i * 3); E[i * 2] = p.d0 || 0; E[i * 2 + 1] = p.dn || 0; });
      m.count = L.length; m.visible = true; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.iP.needsUpdate = m.geometry.attributes.iC2.needsUpdate = m.geometry.attributes.iD.needsUpdate = true;
    }
  }
}
const colCache = new Map(); const kcol = h => { let c = colCache.get(h); if (!c) colCache.set(h, c = col(h)); return c; };

// win: 0 none 1 windows 2 glass wall 3 strip windows, real openings: 4 small 5 large 6 shopfront
// mat: 0 plaster 1 brick 2 siding 3 concrete 4 roof tile 5 wood 6 grass 8 light 10 stone 11 stripes 15 running bulbs 16 casino carpet
const WALLS = [0xf2ead9, 0xd9c3a0, 0xb8553f, 0x9fb5bd, 0x7f9a80, 0xe3b04f, 0x5d6b78, 0xffffff, 0x3c4349, 0xd98f8a];
const ROOFS = [0x7a3b30, 0x4a4f57, 0x9a5a3c, 0x35586b, 0x4f6b4a, 0x2d2b2d, 0xc9c2b4, 0xc9563c];


// a floor with an opening: up to four slabs around it
function ringSlab(b, x0, x1, z0, z1, a0, a1, c0, c1, y, h, c, mat) { const q = (p, r, s, t) => { if (r - p > .02 && t - s > .02) b('box', (p + r) / 2, y, (s + t) / 2, r - p, h, t - s, c, { mat, solid: 1 }); }; q(x0, x1, c1, z1); q(x0, x1, z0, c0); q(x0, a0, c0, c1); q(a1, x1, c0, c1); }
// a closed stairwell in the back right corner, with the floors above it. The last level is the roof when roof is set.
const well = (x, z, hw, hd, k = 10) => ({ win: k, fh: x + 100 * Math.round(hw * 20), seed: z + 100 * Math.round(hd * 20) });
const stairFor = (w, d) => { const W = Math.round(clamp((w - .5) * .18, 1.2, 1.6) * 20) / 20, K = clamp(.65 + d * .065, 1.05, 1.25), R = clamp(d - 2.3 - 2 * K, 2, 3); return { W, K, R, hw: W + .05, hd: R / 2 + K }; };
function cornerStairs(b, w, d, t, ys, roof) {
  const S = stairFor(w, d), x = w / 2 - t - S.hw, z = -d / 2 + t + S.hd, H = ys[ys.length - 1] - ys[0];
  for (let i = 1; i < ys.length; i++) { const top = roof && i === ys.length - 1, e = top ? roof.over * 2 : -2 * t; b('box', 0, ys[i] - .2, 0, w + e, .2, d + e, top ? roof.c : 0xb98a5c, { ...well(x, z, S.hw, S.hd), mat: top ? 3 : 12, solid: 1 }); }
  foldStairs(b, x, z, ys, undefined, S); b('box', x - S.hw - .04, ys[0], z - S.K / 2, .08, H + (roof ? .95 : 0), S.R + S.K, 0xe9e2d3, { mat: 12, solid: 1 });
  if (roof) b('box', x - S.hw / 2, ys[ys.length - 1], z + S.R / 2, S.hw, .95, .08, 0xd8d2c6, { solid: 1 });
}
// two flights and landings between each pair of levels. W: how wide a flight is, R: how long, K: how deep a landing is
function foldStairs(b, x, z, ys, L, S = { W: 1.5, R: 3, K: 1.2 }) {
  const { W, R, K } = S, o = W / 2 + .03, F = W * 2 + .1, zf = R / 2 + K / 2;
  { const a = L === undefined ? 0 : clamp(L - 3, 0, ys.length - 1), e = L === undefined ? ys.length - 1 : clamp(L + 3, 0, ys.length - 1); if (e > a) b('box', x, ys[a], z, .06, ys[e] - ys[a] + .9, R, 0xcfc8ba, { mat: 12, solid: 1 }); if (a === 0) b('box', x + o, ys[0], z + R / 2 - .02, W, 2.05, .06, 0xcfc8ba, { mat: 12, solid: 1 }); }
  for (let i = 0; i < ys.length; i++) { if (L !== undefined && Math.abs(i - L) > 3) continue; if (i) b('box', x, ys[i] - .2, z + zf, F, .2, K, 0xb9b2a4, { mat: 12, solid: 1 }); if (i === ys.length - 1) break;
    const h = ys[i + 1] - ys[i], n = Math.ceil(h / 2 / .25), r = h / 2 / n, q = R / n; b('box', x, ys[i] + h / 2 - .2, z - zf, F, .2, K, 0xb9b2a4, { mat: 12, solid: 1 });
    for (let k = 0; k < n; k++) { b('box', x - o, ys[i] + k * r, z + R / 2 - (k + .5) * q, W, r, q + .02, 0xa39c8e, { mat: 12, solid: 1 }); b('box', x + o, ys[i] + h / 2 + k * r, z - R / 2 + (k + .5) * q, W, r, q + .02, 0xa39c8e, { mat: 12, solid: 1 }); } }
}
// four thin walls with a doorway in front
function shell(b, x, z, w, d, y, h, c, q) { const t = .3, [dw, dh] = q.door || [0, 0], L = (w - dw) / 2, W = (px, pz, l, py, ph, ry) => b('box', px, py, pz, l, ph, t, c, { win: q.win || 0, mat: q.mat || 0, fh: q.fh || 3, ry, solid: 1, c2: q.c2 ?? c, seed: q.seed });
  if (dw) { W(x - w / 2 + L / 2, z + d / 2 - t / 2, L, y, h, 0); W(x + w / 2 - L / 2, z + d / 2 - t / 2, L, y, h, 0); b('box', x, y + dh, z + d / 2 - t / 2, dw, h - dh, t, c, { mat: q.mat || 0, solid: 1 }); } else W(x, z + d / 2 - t / 2, w, y, h, 0);
  if (q.back) { const M = (w - q.back) / 2; for (const s of [-1, 1]) W(x + s * (w / 2 - M / 2), z - d / 2 + t / 2, M, y, h, Math.PI); b('box', x, y + dh, z - d / 2 + t / 2, q.back, h - dh, t, c, { mat: q.mat || 0, solid: 1 }); } else W(x, z - d / 2 + t / 2, w, y, h, Math.PI);
  W(x + w / 2 - t / 2, z, d - 2 * t, y, h, Math.PI / 2); W(x - w / 2 + t / 2, z, d - 2 * t, y, h, -Math.PI / 2); }
const rail = (b, x, y, z, sx, sz, c = 0xd8dde0) => { for (const h of [.5, .98]) b('box', x, y + h, z, sx, .06, sz, c, { solid: 1 }); const L = Math.max(sx, sz), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) { const q = (i / n - .5) * (L - .06); b('box', x + (sx > sz ? q : 0), y, z + (sx > sz ? 0 : q), .06, 1.02, .06, c, {}); } };
const cover = (b, x, y, z, sx, sz, c) => b('box', x, y, z, sx, .98, sz, c, { mat: 3, solid: 1 });
// back patio, with a deck above it on taller houses
function patioParts(b, w, d, f, F, o) {
  const z = -d / 2, W = w * .84, x = -w * .06, D = 3.3; b('box', x, -1.4, z - D / 2 - .16, W, 1.52, D, 0xb5a794, { mat: 10, solid: 1 }); cover(b, x, .12, z - D - .08, W, .16, 0xc9bda8); cover(b, x + W / 2 - .08, .12, z - D / 2 - .7, .16, D - 1.1, 0xc9bda8);
  b('cyl', x + W * .2, .12, z - 1.9, 1.1, .74, 1.1, 0x7b5836, { mat: 5, solid: 1 }); for (const s of [-1, 1]) b('box', x + W * .2 + s * .95, .12, z - 1.9, .45, .48, .45, 0x486b7a, { solid: 1 }); if (f < 2) { b('cyl', x + W * .2, .8, z - 1.9, .06, 1.7, .06, 0xd8d2c6, {}); b('pyr', x + W * .2, 2.4, z - 1.9, 2.5, .5, 2.5, o.rc, { mat: 11 }); } b('box', -w * .36, .12, z - 2.7, .8, .9, .55, 0x2d3236, { solid: 1 });
  if (f > 1) { const y = F + 3, K = 2.5, V = w * .62, u = -w / 2 + V / 2; b('box', u, y - .18, z - K / 2 - .02, V, .16, K, 0xa9794f, { mat: 5, solid: 1 }); for (const s of [-1, 1]) b('box', u + s * (V / 2 - .1), .1, z - K + .1, .16, y - .26, .16, 0xf4f0e6, { solid: 1 }); cover(b, u, y - .02, z - K + .06, V, .12, 0xf4f0e6); for (const s of [-1, 1]) cover(b, u + s * (V / 2 - .06), y - .02, z - K / 2 + .04, .12, K - .22, 0xf4f0e6); }
}
// scaffolding against a wall that faces -z: planks at each level, stairs in the outer lane
function scaffold(b, cx, z0, len, ys, near = true) {
  ys = ys.slice(); ys[0] -= .12; const L = Math.max(6.4, len), a = -2.05, e = 2.05, I_ = z0 - .66, O_ = z0 - 1.86, zo = z0 - 2.55, PL = 0xa9adb0, WD_ = 0xb98a5c, top = ys[ys.length - 1];
  const np = Math.max(2, Math.round(L / 2.4)); for (let i = 0; i <= np; i++) { const x = cx - L / 2 + i * L / np; for (const z of [z0 - .14, zo]) b('cyl', x, -1.2, z, .09, top + 2.25, .09, PL, {}); }
  for (let k = 0; k < ys.length; k++) { const y = ys[k]; if (k) { b('box', cx, y - .08, I_, L, .07, 1.08, WD_, { mat: 5, solid: 1 }); b('box', cx + (a - L / 2) / 2, y - .08, O_, L / 2 + a, .07, 1.3, WD_, { mat: 5, solid: 1 }); b('box', cx + (e + L / 2) / 2, y - .08, O_, L / 2 - e, .07, 1.3, WD_, { mat: 5, solid: 1 });
      for (const h of [.5, 1]) { b('box', cx, y + h, zo, L, .05, .05, h > .9 ? 0xe08a2c : PL, { solid: 1 }); for (const s of [-1, 1]) b('box', cx + s * L / 2, y + h, z0 - 1.33, .05, .05, 2.38, PL, { solid: 1 }); } }
    if (k < ys.length - 1) { const h = ys[k + 1] - y, n = Math.ceil(h / .26); if (near) for (let i = 0; i < n; i++) b('box', cx + a + (i + .5) * (e - a) / n, y + (i + 1) * h / n - .08, O_, (e - a) / n + .05, .07, 1.28, 0x8f9498, { mat: 12, solid: 1 }); else { const l = Math.hypot(h, e - a); b('box', cx, y + h / 2, O_, l, .08, 1.28, 0x8f9498, { rz: Math.atan2(h, e - a) }); }
      if (near) for (let i = 0; i < np; i++) if ((i + k) % 2) { const w = L / np, l = Math.hypot(h, w); b('box', cx - L / 2 + (i + .5) * w, y + h / 2 - .02, zo - .05, l, .045, .045, PL, { rz: Math.atan2(h, w) }); } } }
}
// a walk-round ledge outside a storey, with a wall to shoot over
function ledge(b, t, y, sides, back, c) {
  const K = 1.4, X = t.w / 2, Z = t.d / 2; for (const s of back ? [-1, 1] : [1]) { b('box', t.x, y - .2, s * (Z + K / 2 + .01), t.w + (sides ? 2 * K : 0), .18, K, 0xc9c3b6, { mat: 3, solid: 1 }); cover(b, t.x, y - .02, s * (Z + K - .07), t.w + (sides ? 2 * K : 0), .13, c); if (!sides) for (const e of [-1, 1]) cover(b, t.x + e * (X - .07), y - .02, s * (Z + K / 2 - .06), .13, K - .15, c); }
  if (sides) for (const s of [-1, 1]) { b('box', t.x + s * (X + K / 2 + .01), y - .2, 0, K - .02, .18, t.d, 0xc9c3b6, { mat: 3, solid: 1 }); cover(b, t.x + s * (X + K - .07), y - .02, back ? 0 : -K / 2, .13, t.d + (back ? 2 * K - .28 : K - .28), c); if (!back) cover(b, t.x + s * (X + K / 2), y - .02, -Z + .07, K - .15, .13, c); }
}
function houseParts(o, b) {
  const w = o.w, d = o.d, f = o.f, fh = 3, t = .25, F = .25, H = f * fh, R = rng(o.s * 97 + 5), wc = o.c, W2 = o.ws === 5 ? 5 : 4;
  const wall = (x, y, z, l, h, ry, win = W2) => b('box', x, y, z, l, h, t, wc, { win, mat: o.m, fh, ry, solid: 1, c2: 0xe9e2d3 });
  b('box', 0, -(o.l ? .5 : 4), 0, w + .3, (o.l ? .5 : 4) + F, d + .3, 0x9a948b, { mat: 3, solid: 1 });
  b('box', 0, F, 0, w - .5, .03, d - .5, 0xa9794f, { mat: 5 });
  const dx = -w * .16, L = dx - .6 + w / 2, Q = w / 2 - dx - .6, z = d / 2 - t / 2;
  wall(-w / 2 + L / 2, F, z, L, H, 0); wall(w / 2 - Q / 2, F, z, Q, H, 0); wall(dx, F + 2.2, z, 1.2, H - 2.2, 0);
  wall(w / 2 - t / 2, F, 0, d - 2 * t, H, Math.PI / 2); wall(-w / 2 + t / 2, F, 0, d - 2 * t, H, -Math.PI / 2);
  const pat = o.pat ?? 1, bd = -w * .2; if (!pat) wall(0, F, -z, w, H, Math.PI); else { const n = Math.min(f, 2), a = bd - .6 + w / 2, c = w / 2 - bd - .6; for (let i = 0; i < n; i++) { const y = F + i * fh; wall(-w / 2 + a / 2, y, -z, a, fh, Math.PI); wall(w / 2 - c / 2, y, -z, c, fh, Math.PI); wall(bd, y + 2.2, -z, 1.2, fh - 2.2, Math.PI); } if (f > n) wall(0, F + n * fh, -z, w, H - n * fh, Math.PI); patioParts(b, w, d, f, F, o); }
  b('box', dx - .62, F, d / 2 + .55, .07, 2.1, 1.1, o.rc, { mat: 5 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) b('box', s * w / 2, F, e * d / 2, .3, H, .3, 0xf4f0e6, {});
  const ys = []; for (let i = 0; i < f; i++) ys.push(F + i * fh); const flat = o.rt === 'flat'; if (flat) ys.push(F + H + .2); cornerStairs(b, w, d, t, ys, flat ? { c: o.rc, over: .35 } : null);
  // rooms
  const fc = [0x486b7a, 0xb5533c, 0x6c7f4e, 0xc99a3b, 0x7a5a78][R() * 5 | 0], st = ys.length > 1, zz = d / 2 - t;
  for (let i = 0; i < f; i++) {
    const y = F + i * fh + .02, fr = d / 2 - t;
    b('box', w * .16, y, zz - 1.7, 2.6, .025, 2.2, fc, { mat: 6 });
    if (i === 0) {
      b('box', w * .2, y, zz - .85, 2, .42, .8, fc, { solid: 1 }); b('box', w * .2, y + .4, zz - .5, 2, .45, .18, fc, {}); if (d > 9.5) b('box', w * .2, y, zz - 2, 1.1, .38, .6, 0x7b5836, { mat: 5, solid: 1 });
      b('box', -w / 2 + t + .32, y, -d * .12, .62, .92, Math.min(3, d * .4), 0xe8e4da, { mat: 5, solid: 1 }); b('box', -w / 2 + t + .32, y + .92, -d * .12, .66, .05, Math.min(3, d * .4) + .05, 0x4b4f54, {});
    } else {
      const bq = d > 9.5 ? w * .22 : -w * .2; b('box', bq, y, fr - 1.15, 1.6, .5, 2.1, 0xf2efe8, { solid: 1 }); b('box', bq, y + .48, fr - 1.5, 1.64, .08, 1.45, fc, {}); b('box', bq, y, fr - .06, 1.7, 1, .1, 0x7b5836, { mat: 5 });
      b('box', -w / 2 + t + .3, y, d * .12, .55, 1.9, 1.5, 0x8a6542, { mat: 5, solid: 1 });
    }
    b('cyl', 0, y + 2.45, .3, .34, .16, .34, 0xffd9a0, { mat: 8 });
  }
  const top = F + H;
  if (o.rt === 'flat') { b('box', -w * .3, top + .2, d * .15, 1.6, .7, 1.2, 0xc4c6c6, { mat: 3, solid: 1 }); }
  else { const rh = Math.min(w, d) * (o.rt === 'steep' ? .75 : .42); b(o.rt === 'hip' ? 'hip' : 'prism', 0, top - .02, 0, w + (o.rt === 'hip' ? 1 : .8), rh, d + 1, o.rc, { mat: 4, c2: o.rt === 'hip' ? 0xf4f0e6 : wc, solid: 1 }); b('box', w * .3, top + rh * .3, -d * .16, .7, rh * .95, .7, 0x9c5a45, { mat: 1 }); }
  // porch
  b('box', dx, -.6, d / 2 + .85, 2.4, .72, 1.5, 0xa8a197, { mat: 3, solid: 1 });
  if (o.rt !== 'flat') { b('prism', dx, F + 2.5, d / 2 + .7, 2.7, .6, 1.6, o.rc, { mat: 4, c2: 0xf4f0e6 }); for (const s of [-1, 1]) b('box', dx + s * 1.15, .1, d / 2 + 1.35, .13, 2.6, .13, 0xf4f0e6, { solid: 1 }); }
  else b('box', dx + .4, F + 2.5, d / 2 + .8, 3.4, .15, 1.7, o.rc, {});
}
function shopParts(o, b, _L, info) {
  const w = o.w, d = o.d, f = o.f, t = .25, F = .15, g = 4, R = rng(o.s * 31 + 7), sign = [0xc4412f, 0x1f6f6b, 0xd9952b, 0x2f4f8a, 0x7a2f56][R() * 5 | 0];
  b('box', 0, -4, 0, w, 4 + F, d, 0x9a948b, { mat: 3, solid: 1 }); b('box', 0, F, 0, w - .5, .02, d - .5, 0xcfc6b4, { mat: 3 });
  const z = d / 2 - t / 2, L = w / 2 - .75, wl = (x, z, l, ry, win) => b('box', x, F, z, l, g, t, o.c, { win, mat: o.m, fh: 4, ry, solid: 1 });
  wl(-w / 2 + L / 2, z, L, 0, 6); wl(w / 2 - L / 2, z, L, 0, 6); b('box', 0, F + 2.6, z, 1.5, g - 2.6, t, o.c, { mat: o.m, solid: 1 });
  wl(0, -z, w, Math.PI, 4); wl(w / 2 - t / 2, 0, d - 2 * t, Math.PI / 2, 4); wl(-w / 2 + t / 2, 0, d - 2 * t, -Math.PI / 2, 4);
  b('box', 0, F + 3.25, d / 2 + .12, w - .3, .6, .16, sign, {}); info.signs.push([3 + o.s % 7, 0, F + 3.55, d / 2 + .215, 2.32, .58, 0]); if (o.scf ?? (o.s % 4 === 0 ? 1 : 0)) scaffold(b, 0, -d / 2 - .14, Math.min(w, 8), [0, F + g + .25, ...Array.from({ length: f - 1 }, (_, i) => F + g + .25 + (i + 1) * 3.1)].map((v, i, a) => i === a.length - 1 ? v + .5 : v));
  b('wedge', 0, F + 2.75, d / 2 + .7, w - .4, .5, 1.3, sign, { mat: 11 });
  for (let i = 0; i < Math.max(1, w / 3.4 | 0); i++) { const x = -w / 2 + 2 + i * 3.2; if (Math.abs(x) < 1 || x > w / 2 - 2 * stairFor(w, d).W - 1.3) continue; b('box', x, F, -d * .12, .6, 1.7, d * .4, 0x8a6542, { mat: 5, solid: 1 }); for (let k = 0; k < 3; k++) b('box', x, F + .35 + k * .5, -d * .12, .72, .26, d * .36, [sign, 0xe3b04f, 0x7f9a80][k], {}); }
  b('box', w * .25, F, d * .3, 2, 1, .6, 0x6b4a30, { mat: 5, solid: 1 }); for (const x of [-w * .25, w * .25]) b('box', x, F + 3.6, 0, 1.4, .1, .4, 0xffe8c0, { mat: 8 });
  const H = (f - 1) * 3.1, ys = [F, F + g + .25]; for (let i = 1; i < f; i++) ys.push(ys[1] + i * 3.1); cornerStairs(b, w, d, t, ys, { c: o.rc, over: .1 });
  for (const s of [-1, 1]) { b('box', 0, F + g - .02, s * (d / 2 - .06), w + .24, .3, .34, 0xe9e2d3, { solid: 1 }); b('box', s * (w / 2 - .06), F + g - .02, 0, .34, .3, d - .5, 0xe9e2d3, { solid: 1 }); }
  if (f > 1) { shell(b, 0, 0, w, d, F + g + .27, H - .02, o.c, { win: 10 + (o.ws < 4 ? o.ws : 1), mat: o.m, fh: 3.1, c2: o.rc, seed: o.s % 50 }); for (let i = 1; i < f; i++) { const y = ys[i], fc = [0x486b7a, 0xb5533c, 0x6c7f4e][(o.s + i) % 3]; b('box', w * .16, y, d / 2 - 1.9, 2.4, .02, 2, fc, { mat: 6 }); b('box', w * .2, y, d / 2 - 1.1, 2, .42, .8, fc, { solid: 1 }); b('box', w * .2, y + .4, d / 2 - .75, 2, .45, .18, fc, {}); b('box', -w * .28, y, d * .22, 1.6, .5, 2, 0xf2efe8, { solid: 1 }); b('box', -w * .28, y + .48, d * .22 - .3, 1.64, .08, 1.4, fc, {}); b('cyl', 0, y + 2.5, 0, .34, .16, .34, 0xffd9a0, { mat: 8 }); } }
  const y = F + g + .25 + (f > 1 ? H : 0); b('box', 0, y, d / 2 - .1, w + .3, .75, .3, 0xe9e2d3, { solid: 1 }); b('box', 0, y, -d / 2 + .1, w + .1, .5, .2, o.c, { solid: 1 }); for (const s of [-1, 1]) b('box', s * (w / 2 - .1), y, 0, .2, .5, d, o.c, { solid: 1 });
}
function tiersOf(o) { const { w, d, f } = o, v = o.s % 4, g = o.ws === 2, m = Math.max; if (f >= 14 && v === 1) { const a = Math.round(f * .5), c = a + Math.round(f * .3); return [{ x: 0, w, d, a: 1, b: a }, { x: 0, w: m(w * .78, 6.6), d: m(d * .78, 6.6), a: a + 1, b: c }, { x: 0, w: m(w * .55, 6.4), d: m(d * .55, 6.4), a: c + 1, b: f }]; }
  if (f >= 14 && v === 2 && g) { const q = Math.min(w, d); return [{ x: 0, w: q, d: q, a: 1, b: f, round: 1 }]; }
  if (f >= 14 && v === 3 && w > 10) { const a = Math.round(f * .72); return [{ x: 0, w, d, a: 1, b: a }, { x: -w * .14, w: w * .72, d, a: a + 1, b: f }]; } return [{ x: 0, w, d, a: 1, b: f }]; }
// L is the storey you are near. Without it the building is a plain far-off shell; with it, it is hollow, with floors, stairs and an elevator.
function blockParts(o, b, L, info) {
  const w = o.w, d = o.d, f = o.f, ws = o.ws > 3 ? 1 : o.ws, glass = ws === 2, fh = glass ? 3.6 : 3.1, y0 = .15, T_ = tiersOf(o), last = T_[T_.length - 1], kx = last.x, sd = o.s % 50, ys = [y0]; for (let i = 1; i <= f + 1; i++) ys.push(y0 + 4.2 + (i - 1) * fh);
  const top = ys[f + 1], tier = i => T_.find(t => i >= t.a && i <= t.b), pc = glass ? 0x3c4349 : 0xd8cfbf; const cE = Math.round(clamp((last.w - 6.6) / 2, 0, .5) * 20) / 20, cG = Math.round(clamp((last.d - 6.1) / 2, 0, .65) * 20) / 20, cS = { W: 1.05 + cE, R: 2 + cG * 1.55, K: 1.1 + cG * .225 }; info.lift = { x: kx + 1.2 + cE, z: .95 + cG, ys };
  const rim = (y, t) => { const c = glass ? 0x59636b : 0xe4ddd0; if (t.round) { b('tube', 0, y - .1, 0, t.w + .1, 1, t.d + .1, c, { solid: 1 }); return; } for (const s of [-1, 1]) { b('box', t.x, y - .1, s * (t.d / 2 - .12), t.w + .2, 1, .3, c, { solid: 1 }); b('box', t.x + s * (t.w / 2 - .12), y - .1, 0, .3, 1, t.d + .2, c, { solid: 1 }); } };
  b('box', 0, -4, 0, w + .6, 4 + y0, d + .6, 0x9a948b, { mat: 3, solid: 1 });
  b('box', 0, y0 + 3.1, d / 2 + 1, Math.min(5, w * .5), .2, 2, 0x3c4349, {}); b('box', 0, y0 + 3.02, d / 2 + 1, Math.min(4, w * .4), .08, 1.4, 0xffe2b0, { mat: 8 });
  for (const t of T_) rim(ys[t.b + 1], t);
  const near = L !== undefined, scf = o.scf ?? (o.s % 4 === 0 && f <= 12 ? 1 : 0), led = o.led ?? 1, sides = f >= 8, LG = new Set(); if (led) for (let i = 1; i <= f; i++) { const t = tier(i); if (!t.round && (f <= 4 ? i === Math.min(2, f) : i % 4 === 2) && !(i === t.a && t.a > 1)) LG.add(i); } const T0 = T_[0], doorL = i => LG.has(i) || !tier(i).round && i === tier(i).a && i > 1;
  for (const i of LG) ledge(b, tier(i), ys[i], sides, !(scf && tier(i) === T0), glass ? 0x59636b : 0xe4ddd0);
  if (scf && !T0.round) scaffold(b, 0, -d / 2 - .02, Math.min(w, 10), [0, ...ys.slice(1, T0.b + 1), ys[T0.b + 1] + .5], near);
  const sg = Math.min(w * .62, 7.2); info.signs.push([glass ? 0 : o.t === 'flats' ? 2 : 1, 0, y0 + 3.42 + sg / 8, d / 2 + .24, sg, sg / 4, 0]); if (f >= 9 && o.s % 3 !== 1) { const t = last, q = Math.min(t.w * (t.round ? .5 : .78), 15); for (const s of [0, Math.PI]) info.signs.push([glass ? 0 : 1, t.x, top - 1.2 - q / 8, (s ? -1 : 1) * (t.d / 2 + (t.round ? .12 : .1)), q, q / 4, s]); }
  if (!near) {
    b('box', 0, y0, 0, w + .3, 4.2, d + .3, pc, { win: 2, mat: 3, fh: 4.2, c2: 0x8b8f92, solid: 1 });
    for (const t of T_) b(t.round ? 'cyl' : 'box', t.x, ys[t.a], 0, t.w, ys[t.b + 1] - ys[t.a], t.d, o.c, { win: ws, mat: o.m, fh, c2: o.rc, seed: sd, solid: 1 });
    b('box', kx, top, 0, 4.8 + 2 * cE, 2.8, 4.4 + 2 * cG, 0xc9c3b6, { mat: 0, solid: 1 });
  } else {
    shell(b, 0, 0, w + .3, d + .3, y0, 4.17, pc, { win: 12, mat: 3, fh: 4.2, door: [2.4, 2.8], c2: 0x8b8f92 }); b('box', 0, y0, 0, w - .32, .03, d - .32, 0xd9d2c4, { mat: 13 });
    for (const t of T_) { const y = ys[t.a], h = ys[t.b + 1] - y - .02, q = { win: 10 + ws, mat: o.m, fh, c2: o.rc, seed: sd }; if (t.round) { b('tube', 0, y, 0, t.w, h, t.d, o.c, { ...q, solid: 1 }); continue; }
      for (let i = t.a; i <= t.b;) { if (doorL(i)) { shell(b, t.x, 0, t.w, t.d, ys[i], ys[i + 1] - ys[i] - .02, o.c, { ...q, door: [1.6, 2.3], back: 1.6 }); i++; } else { let j = i; while (j < t.b && !doorL(j + 1)) j++; shell(b, t.x, 0, t.w, t.d, ys[i], ys[j + 1] - ys[i] - .02, o.c, q); i = j + 1; } } }
    for (let i = 1; i <= f + 1; i++) { const t = i > 1 ? tier(i - 1) : { x: 0, w: w - .22, d: d - .22 }, rf = i === f + 1; b(t.round ? 'cyl' : 'box', t.x, ys[i] - .22, 0, t.w - .12, .22, t.d - .12, rf ? 0x8b8f92 : glass || ws === 3 ? 0x8d949a : 0xb98a5c, { ...well(kx - t.x, 0, 2.3 + cE, 2.1 + cG, 9), mat: rf ? 3 : glass || ws === 3 ? 13 : 12, solid: 1 }); }
    // the core: stairs on the left, elevator on the right, running through to the roof
    const H = top - y0 + 2.6, cw = 0xddd6c8, W = (x, z, sx, sz) => b('box', kx + x, y0, z, sx, H, sz, cw, { mat: 12, solid: 1 });
    W(-2.3 - cE, 0, .16, 4.3 + 2 * cG); W(2.3 + cE, 0, .16, 4.3 + 2 * cG); W(0, -2.12 - cG, 4.7 + 2 * cE, .16); W(.1 + cE, 0, .16, 4.2 + 2 * cG); W(1.2 + cE, -.35 + cG, 2.1, .14); W((-.2 + cE) / 2, 2.1 + cG, 1.28 + cE, .18); W(2.12 + cE, 2.1 + cG, .4, .18);
    b('box', kx, top + 2.6, 0, 5 + 2 * cE, .22, 4.7 + 2 * cG, 0x8b8f92, { mat: 3, solid: 1 });
    for (let i = 0; i <= f + 1; i++) { const nx = i <= f ? ys[i + 1] : top + 2.6; b('box', kx, ys[i] + 2.25, 2.1 + cG, 4.5 + 2 * cE, nx - ys[i] - 2.25, .15, cw, { mat: 12, solid: 1 }); if (Math.abs(i - L) < 3) b('box', kx + 1.2 + cE, ys[i] + 2.36, 2.21 + cG, .5, .16, .05, 0xffc46a, { mat: 8 }); }
    foldStairs(b, kx - 1.1, 0, ys, L, cS);
    for (let i = Math.max(0, L - 1); i <= Math.min(f, L + 1); i++) furnish(b, i, i ? tier(i) : { x: 0, w, d }, ys[i] + .02, kx, glass || ws === 3, o.s + i * 7, i ? fh : 4.2, cE, cG);
  }
  const mx = last.w / 2 - 2; if (last.w > 13) b('box', last.x + mx, top, -last.d * .28, 1.8, 1.2, 1.8, 0xc4c6c6, { mat: 3, solid: 1 });
  if (f >= 26) { b('cyl', kx, top + 2.8, 0, .7, f * .55, .7, 0xb8bec2, {}); b('cyl', kx, top + 2.8 + f * .55, 0, .4, .5, .4, 0xff3a2a, { mat: 8 }); }
  if (!glass && f < 14) {
    if (o.s % 4 !== 0) for (let i = 1; i <= Math.min(f, 12); i++) for (const s of [-1, 1]) { if (LG.has(i)) continue; const x = s * w * .27; b('box', x, ys[i], d / 2 + .6, 2.8, .16, 1.2, 0xcfc8bb, { solid: 1 }); b('box', x, ys[i] + .16, d / 2 + 1.17, 2.8, .9, .06, 0x3c4349, { solid: 1 }); }
    else if (w > 11) { const x = w / 2 - 2.2, z = d / 2 - 2; b('cyl', x, top + 1, z, 2.4, 2.6, 2.4, 0x8a6542, { mat: 5, solid: 1 }); b('cone', x, top + 3.6, z, 2.7, 1, 2.7, 0x4a4f57, {}); for (const s of [-1, 1]) for (const e of [-1, 1]) b('box', x + s * .8, top, z + e * .8, .14, 1.1, .14, 0x3c4349, {}); }
  }
}
function furnish(b, i, t, y, kx, office, seed, fh, cE, cG) {
  const R = rng(seed * 91 + 3), k = t.round ? .68 : 1, X = t.w / 2 * k, Z = t.d / 2 * k, fc = [0x486b7a, 0xb5533c, 0x6c7f4e, 0xc99a3b, 0x7a5a78][R() * 5 | 0], ok = (x, z) => Math.abs(x - kx) > 3.4 + cE || Math.abs(z) > 3.6 + cG;
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = t.x + s * (X * .5 + 1.1), z = e * (Z * .5 + .9); b('box', x, y + fh - .34, z, 1.5, .06, .5, 0xfff1d8, { mat: 8 }); if (!ok(x, z)) continue;
    if (i === 0) { if (e > 0) { b('box', x, y, z, 2.2, .42, .9, fc, { solid: 1 }); b('box', x, y + .4, z + .38 * s, 2.2, .42, .2, fc, {}); b('box', x, y, z - 1.4, 1, .35, 1, 0x7b5836, { mat: 5, solid: 1 }); } else { b('cyl', x, y, z, .7, .6, .7, 0xd8d2c6, { solid: 1 }); b('dome', x, y + .5, z, 1.3, 1.5, 1.3, 0x4a7a35, { mat: 6 }); } }
    else if (office) for (const q of [-1, 1]) { b('box', x + q * 1.1, y, z, 1.7, .74, .8, 0xe9e4d8, { solid: 1 }); b('box', x + q * 1.1, y + .8, z, .62, .4, .05, 0x20262b, {}); b('box', x + q * 1.1, y, z + .85, .5, .5, .5, fc, {}); b('box', x + q * 1.1, y + .48, z + 1.07, .5, .5, .07, fc, {}); }
    else if (e > 0) { b('box', x, y, z, 2, .42, .85, fc, { solid: 1 }); b('box', x, y + .4, z + .36, 2, .42, .18, fc, {}); b('box', x, y, z - 1.3, 1.1, .38, .6, 0x7b5836, { mat: 5, solid: 1 }); }
    else { b('box', x, y, z, 1.6, .5, 2, 0xf2efe8, { solid: 1 }); b('box', x, y + .48, z + .3, 1.64, .08, 1.4, fc, {}); b('box', x, y, z - 1, 1.7, 1, .1, 0x7b5836, { mat: 5 }); } }
  if (i === 0) { const x = kx + 4.7 + cE; if (x < X / k - .7) { b('box', x, y, 1, .9, 1.05, 3, 0x7b5836, { mat: 5, solid: 1 }); b('box', x, y + 1.05, 1, 1, .06, 3.1, 0xf2efe8, {}); } }
  else if (!office) for (const s of [-1, 1]) { const a = kx + s * (3.7 + cE), e = t.x + s * (t.w / 2 - .2); if ((e - a) * s > 1) b('box', (a + e) / 2, y, 0, Math.abs(e - a), fh - .25, .14, 0xe9e2d3, { mat: 12, solid: 1 }); }
}
const steps = (b, w, h, d, c, m) => { const n = Math.max(2, Math.round(h / .25)); for (let i = 0; i < n; i++) b('box', 0, 0, d / 2 - (i + .5) * d / n, w, (i + 1) * h / n, d / n + .01, c, { mat: m, solid: 1 }); };

// name, group, size, builder. fixed: drawn at its own size and stretched. unit: what height counts.
const DEF = {
  house: { n: 'House', g: 'Homes', w: 10, d: 8, f: 2, c: 0xf2ead9, rc: 0x7a3b30, rt: 'gable', ws: 4, m: 2, home: 1, make: houseParts },
  cottage: { n: 'Cottage', g: 'Homes', w: 8, d: 7, f: 1, c: 0x9fb5bd, rc: 0x4a4f57, rt: 'steep', ws: 4, m: 2, home: 1, make: houseParts },
  brick: { n: 'Brick house', g: 'Homes', w: 12, d: 9, f: 2, c: 0xb8553f, rc: 0x4a4f57, rt: 'hip', ws: 4, m: 1, home: 1, make: houseParts },
  villa: { n: 'Modern villa', g: 'Homes', w: 14, d: 9, f: 2, c: 0xffffff, rc: 0x3c4349, rt: 'flat', ws: 5, m: 0, home: 1, make: houseParts },
  shop: { n: 'Shop', g: 'City', w: 9, d: 11, f: 2, c: 0xb8553f, rc: 0x4a4f57, ws: 1, m: 1, make: shopParts },
  flats: { n: 'Apartments', g: 'City', w: 16, d: 13, f: 6, c: 0xd9c3a0, rc: 0x6b6f72, ws: 1, m: 1, make: blockParts },
  office: { n: 'Office', g: 'City', w: 20, d: 16, f: 9, c: 0xcfc8bb, rc: 0x6b6f72, ws: 3, m: 3, make: blockParts },
  tower: { n: 'Glass tower', g: 'City', w: 20, d: 20, f: 24, c: 0x6f93a8, rc: 0x6b6f72, ws: 2, m: 3, make: blockParts },
  sky: { n: 'Skyscraper', g: 'City', w: 26, d: 26, f: 44, c: 0x7f8d96, rc: 0x6b6f72, ws: 2, m: 3, s: 1, make: blockParts },
  works: { n: 'Warehouse', g: 'City', w: 24, d: 16, f: 8, c: 0x9fb5bd, rc: 0x5d6b78, fixed: 1, make(o, b, L, info) { info.signs.push([11, 0, 5.1, 8.18, 8, 2 * .8, 0]); { const y = 3.1, c = 0x8f9498; b('box', -11.03, y - .1, -2.75, 1.3, .1, 9.8, c, { mat: 12, solid: 1 }); b('box', 11.03, y - .1, -.4, 1.3, .1, 14.5, c, { mat: 12, solid: 1 }); b('box', 0, y - .1, -7.03, 20.7, .1, 1.3, c, { mat: 12, solid: 1 }); rail(b, -10.4, y, -2.1, .05, 8.4, 0xe08a2c); rail(b, 10.4, y, .4, .05, 12.8, 0xe08a2c); rail(b, 0, y, -6.4, 20.7, .05, 0xe08a2c); for (let i = 0; i < 12; i++) b('box', -10.8, .1 + (i + 1) * .25 - .1, 6 - (i + .5) * .325, 1.75, .1, .36, c, { mat: 12, solid: 1 }); scaffold(b, 0, -8.05, 10, [0, 3.1, 6.3, 8.1]); b('box', 0, 7.98, -7.1, 23.4, .11, 1.9, c, { mat: 12, solid: 1 }); rail(b, 0, 8.09, -6.2, 23.4, .05, 0xe08a2c); for (const s of [-1, 1]) rail(b, s * 8.4, 8.09, -8.05, 6.6, .05, 0xe08a2c); } b('box', 0, -4, 0, 24, 4.1, 16, 0x9a948b, { mat: 3, solid: 1 }); shell(b, 0, 0, 24, 16, .1, 6, o.c, { mat: 2, win: 13, fh: 6, door: [4.4, 4.2] }); for (const x of [-8, 0, 8]) b('prism', x, 6.1, 0, 16.4, 1.9, 8, o.rc, { mat: 5, ry: Math.PI / 2, c2: o.c, solid: 1 }); for (const x of [-9, -5.5, 5.5, 9]) for (let k = 0; k < 3; k++) { b('box', x, .1 + k * 1.3, -2, 1.3, .1, 9, 0xc9563c, { solid: 1 }); b('box', x, .2 + k * 1.3, -4.5 + k, 1.1, .8, 2.2, 0xb98a5c, { mat: 5, solid: 1 }); b('box', x, .2 + k * 1.3, .4 - k * .7, 1.1, .7, 1.6, 0xd9c3a0, { mat: 5, solid: 1 }); } for (const x of [-6, 0, 6]) b('box', x, 5.6, 1, 2, .08, .4, 0xfff1d8, { mat: 8 }); b('box', 0, 4.9, 8.1, 20, .4, .1, 0xe3b04f, {}); } },
  gas: { n: 'Gas station', g: 'City', w: 16, d: 14, f: 5, c: 0xf2f2ee, rc: 0xc9563c, fixed: 1, make(o, b, L, info) { info.signs.push([10, 0, 4.6, 6.3, 3.6, .72, 0]); for (let i = 0; i < 20; i++) b('box', 7.86, .12 + (i + 1) * .245 - .1, 6 - (i + .5) * .27, 1.5, .1, .31, 0x8f9498, { mat: 12, solid: 1 }); b('box', 7.86, 4.9, .1, 1.5, .1, 1.3, 0x8f9498, { mat: 12, solid: 1 }); for (const s of [-1, 1]) cover(b, 0, 5, 3 + s * 3.15, 13.8, .14, o.c); cover(b, -6.9, 5, 3, .14, 6.1, o.c); cover(b, 6.9, 5, 4, .14, 4.2, o.c); b('box', 0, -4, 0, 16, 4.12, 14, 0x8b8d8e, { mat: 3, solid: 1 }); shell(b, 0, -4.5, 10, 4.6, .12, 3.4, o.c, { win: 12, mat: 0, fh: 3.4, door: [1.6, 2.4] }); b('box', 0, 3.52, -4.5, 10.3, .25, 4.9, 0xb0b0aa, { mat: 3, solid: 1 }); for (const x of [-3.4, 3.4]) { b('box', x, .12, -5.2, .6, 1.4, 2.4, 0xd9952b, { solid: 1 }); b('box', x, 3.4, -4.4, 1.4, .06, .4, 0xfff1d8, { mat: 8 }); } b('box', 2, .12, -3.4, 2, 1, .5, 0x3c4349, { solid: 1 }); b('box', 0, 4.2, 3, 14, .8, 6.5, o.rc, { solid: 1 }); b('box', 0, 4.12, 3, 13, .08, 5.6, 0xfff3d8, { mat: 8 }); for (const x of [-4.5, 4.5]) { b('box', x, .12, 3, .5, 4.1, .5, 0xe0e0dc, { solid: 1 }); b('box', x, .12, 4.6, .8, 1.7, .6, o.rc, { solid: 1 }); b('box', x, .12, 1.4, .8, 1.7, .6, o.rc, { solid: 1 }); } } },
  garage: { n: 'Parking garage', g: 'City', w: 38, d: 30, f: 4, c: 0xb9b4a9, rc: 0x0c4f9e, m: 3, make(o, b, L, info) {
    const w = o.w, d = o.d, H = 3.3, n = Math.max(1, o.f), X = w / 2, Z = d / 2, rx = -X + 4.1, rw = 6.2, rl = Math.min(20, d - 9), z0 = rl / 2, G = o.c, DK = 0x8f8b82, top = .1 + n * H; b('box', 0, -4, 0, w, 4.1, d, 0x77756f, { mat: 3, solid: 1 });
    for (let i = 1; i <= n; i++) { const y = .1 + i * H; ringSlab(b, -X, X, -Z, Z, rx - rw / 2, rx + rw / 2, -z0, z0, y - .3, .3, DK, 3); }
    // ramps: smooth to look at, fine steps to drive on
    for (let i = 0; i < n; i++) { const y = .1 + i * H, k = 40; for (let j = 0; j < k; j++) b('box', rx, y + (j + 1) * H / k - .26, z0 - (j + .5) * rl / k, rw, .25, rl / k + .02, 0x9c988e, { mat: 3, solid: 1 }); for (const s of [-1, 1]) { b('box', rx + s * (rw / 2 + .08), y, i ? 0 : -z0 / 2 - .5, .16, i ? .95 : H, i ? rl : z0 - 1, G, { mat: 3, solid: 1 }); } if (i) b('box', rx, y, z0 + .08, 0, 0, 0, G, {}); }
    for (const s of [-1, 1]) b('box', rx + s * (rw / 2 + .08), top, 0, .16, .95, rl, G, { mat: 3, solid: 1 }); b('box', rx, top, z0 + .08, rw + .3, .95, .16, G, { mat: 3, solid: 1 });
    // columns, open sides with solid rails, lights, bay lines, arrows
    const cx = [], cz = [-Z + .5, -Z / 3, Z / 3, Z - .5]; for (let x = X - .5; x > rx + rw / 2 + 1; x -= 7.6) cx.push(x); cx.push(-X + .45); for (let i = 0; i < n; i++) { const y = .1 + i * H; for (const x of cx) for (const z of cz) b('box', x, y, z, .55, H - .3, .55, G, { mat: 3, solid: 1 }); for (const x of cx.slice(0, -1)) b('box', x, y + H - .72, 0, .4, .42, d - .4, DK, { mat: 3 }); for (let x = X - 4.3; x > rx + rw / 2 + 2; x -= 7.6) for (const z of [-Z * .6, Z * .6]) b('box', x, y + H - .42, z, 2.2, .07, .22, 0xfff3d8, { mat: 8 }); }
    for (let i = 0; i <= n; i++) { const y = .1 + i * H; if (i) { for (const s of [-1, 1]) { b('box', 0, y - .3, s * (Z - .1), w, 1.35, .22, G, { mat: 3, solid: 1 }); if (s < 0) b('box', -X + .1, y - .3, 0, .22, 1.35, d, G, { mat: 3, solid: 1 }); else { b('box', X - .1, y - .3, -1.55, .22, 1.35, d - 3.1, G, { mat: 3, solid: 1 }); b('box', X - .1, y - .3, Z - .3, .22, 1.35, .6, G, { mat: 3, solid: 1 }); } b('box', 0, y + .72, s * (Z + .03), w, .16, .05, o.rc, {}); } } else { b('box', 6, y, -Z + .1, w - 12, 1.05, .22, G, { mat: 3, solid: 1 }); b('box', X - .1, y, -1.55, .22, 1.05, d - 3.1, G, { mat: 3, solid: 1 }); b('box', (X + rx + 13) / 2, y, Z - .1, X - rx - 13, 1.05, .22, G, { mat: 3, solid: 1 }); }
      for (const s of [-1, 1]) for (let x = X - 1.2; x > rx + rw / 2 + 5.5; x -= 2.75) b('box', x, y, s * (Z - 2.9), .09, .012, 5, 0xefece0, {}); for (const [x, z, r_] of [[rx + rw / 2 + 3, 0, 0], [6, 0, 0]]) { b('box', x + .0, y, z, .22, .013, 2.4, 0xf2c21c, {}); for (const s of [-1, 1]) b('box', x + s * .35, y, z + (x < 0 ? -.85 : .85), .2, .014, 1, 0xf2c21c, { ry: s * (x < 0 ? .75 : -.75) }); } }
    // stair tower at the front corner
    const sx = X + 2.05, sz = Z - 4, ys = Array.from({ length: n + 1 }, (_, i) => .1 + i * H); b('box', sx, -4, sz, 4.2, 4.1, 7, 0x77756f, { mat: 3, solid: 1 }); foldStairs(b, sx, sz, ys, undefined, { W: 1.55, R: 3, K: 1.25 }); for (const s of [-1, 1]) b('box', sx, .1, sz + s * 3.42, 4.2, top + (s < 0 ? 2.7 : 1), .16, G, { mat: 3, solid: 1, win: s > 0 ? 0 : 0 }); b('box', X + 4.08, .1, sz, .16, top + 1, 6.7, 0x9fb5bd, { mat: 3, solid: 1, win: 13, fh: H });
    for (let i = 0; i <= n; i++) if (i) b('box', X - .02, ys[i] + .02, sz + 2.1, .5, .02, 1.6, 0xf2c21c, {}); b('box', X + 1.2, top + 1.6, Z + .02, 2.7, 2.7, .3, o.rc, {}); const ph = top + 1.75, px = X + .75; for (const [x, y, a, c] of [[0, 0, .42, 2.35], [.5, 1.95, .9, .4], [.5, .95, .9, .4], [.86, 1.1, .38, 1.1]]) b('box', px + x, ph + y, Z + .2, a, c, .06, 0xffffff, {}); info.signs.push([9, -3, .1 + H + .3, Z + .04, 7, 1.05, 0]);
  } },
  church: { n: 'Church', g: 'Landmarks', w: 12, d: 24, f: 26, c: 0xe9e2d3, rc: 0x4a4f57, fixed: 1, make(o, b) { b('box', 0, -4, 0, 12.4, 4.3, 24, 0x9a948b, { mat: 10, solid: 1 }); shell(b, 0, -2, 11, 19, .3, 8, o.c, { win: 17, mat: 10, fh: 8, door: [5, 7.99] }); b('prism', 0, 8.2, -2, 19.8, 5.4, 12, o.rc, { mat: 4, ry: Math.PI / 2, c2: o.c, solid: 1 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { b('box', s * 2.8, .3, 3.4 - i * 1.7, 3.6, .48, .45, 0x7b5836, { mat: 5, solid: 1 }); b('box', s * 2.8, .75, 3.64 - i * 1.7, 3.6, .5, .08, 0x7b5836, { mat: 5 }); } b('box', 0, .3, -9.4, 2.6, 1, 1, 0xf2efe8, { mat: 10, solid: 1 }); b('box', 0, .31, -1, 1.4, .02, 17, 0xb5533c, { mat: 6 }); shell(b, 0, 8.6, 5.4, 5.4, .3, 11.95, o.c, { win: 11, mat: 10, fh: 5, door: [1.8, 3.2], back: 1.8 }); shell(b, 0, 8.6, 5.4, 5.4, 12.28, 3.05, o.c, { win: 11, mat: 10, fh: 3, door: [1.5, 2.2], back: 1.5 }); { const K = 1.3; for (const s of [-1, 1]) { b('box', 0, 12.1, 8.6 + s * (2.7 + K / 2), 5.4 + 2 * K, .18, K, 0xc9c3b6, { mat: 10, solid: 1 }); b('box', s * (2.7 + K / 2), 12.1, 8.6, K, .18, 5.38, 0xc9c3b6, { mat: 10, solid: 1 }); cover(b, 0, 12.27, 8.6 + s * (2.7 + K - .08), 5.4 + 2 * K, .15, o.c); cover(b, s * (2.7 + K - .08), 12.27, 8.6, .15, 5.4 + 2 * K - .34, o.c); } } const ys = [.3, 3.3, 6.3, 9.3, 12.3]; foldStairs(b, 1.15, 8.6, ys, undefined, { W: 1.2, R: 2.5, K: 1.1 }); b('box', 0, 12.08, 8.6, 5, .22, 5, 0xb98a5c, { ...well(1.15, 0, 1.25, 2.35), mat: 5, solid: 1 }); b('dome', -1.2, 13.2, 8.6, 1.2, 1.1, 1.2, 0xd9a53b, {}); b('pyr', 0, 15.3, 8.6, 6, 9, 6, o.rc, { mat: 4, solid: 1 }); b('box', 0, 24, 8.6, .16, 2, .16, 0xe3b04f, {}); b('box', 0, 25.1, 8.6, 1, .16, .16, 0xe3b04f, {}); } },
  light: { n: 'Lighthouse', g: 'Landmarks', w: 9, d: 9, f: 24, c: 0xf6f3ec, rc: 0xc4412f, fixed: 1, make(o, b) { b('cyl', 0, -4, 0, 9, 5, 9, 0x8d867c, { mat: 10, solid: 1 }); b('box', 0, 0, 4.7, 1.8, .5, 1.6, 0x8d867c, { mat: 10, solid: 1 }); for (let i = 0; i < 6; i++) { const r = 6.2 - i * .3; b('tube', 0, 1 + i * 2.8, 0, r, 2.8, r, i % 2 ? o.rc : o.c, { mat: 0, win: i ? 0 : 14, solid: 1 }); } const n = 68; for (let k = 0; k < n; k++) { const a = Math.PI / 2 - (n - 1 - k) * .2058; b('box', Math.sin(a) * 1.15, 1 + k * 16.9 / n, Math.cos(a) * 1.15, .5, .16, 1.5, 0xa39c8e, { mat: 12, ry: a, solid: 1 }); } b('cyl', 0, 1, 0, .5, 16.4, .5, 0xd8d2c6, { mat: 12, solid: 1 }); b('cyl', 0, 17.6, 0, 6.4, .3, 6.4, 0x3c4349, { ...well(0, 0, 1.1, 2.1), mat: 0, solid: 1 }); b('cyl', 0, 20.2, 0, 1.4, 1, 1.4, 0xffe9b0, { mat: 8 }); for (let i = 0; i < 8; i++) { const a = i * .7854; b('box', Math.sin(a) * 2.2, 17.9, Math.cos(a) * 2.2, .1, 2.9, .1, 0x3c4349, {}); } b('tube', 0, 17.9, 0, 6.4, .95, 6.4, 0x3c4349, { solid: 1 }); b('cone', 0, 20.8, 0, 5.4, 2.3, 5.4, o.rc, {}); } },
  mill: { n: 'Windmill', g: 'Landmarks', w: 10, d: 10, f: 18, c: 0xeee6d6, rc: 0x6b4a30, fixed: 1, make(o, b) { b('cyl', 0, -4, 0, 9, 4.6, 9, 0x8d867c, { mat: 10, solid: 1 }); b('box', 0, -.4, 4.7, 1.8, .7, 1.5, 0x8d867c, { mat: 10, solid: 1 }); for (let i = 0; i < 4; i++) b('tube', 0, .6 + i * 2.5, 0, 7.6 - i * .6, 2.5, 7.6 - i * .6, o.c, { mat: 0, win: i ? 0 : 14, solid: 1 }); b('cyl', 0, .6, -.6, 2.2, .7, 2.2, 0xa39c8e, { mat: 10, solid: 1 }); b('cyl', 0, 1.3, -.6, .3, 9, .3, 0x6b4a30, { mat: 5, solid: 1 }); b('box', -1.9, .6, -1.6, .9, .7, .9, 0xd9c3a0, { mat: 6, solid: 1 }); b('cyl', 1.6, 3.2, 1, .3, .2, .3, 0xffd9a0, { mat: 8 }); b('dome', 0, 10.6, 0, 5.8, 2.6, 5.8, o.rc, { mat: 5 }); b('box', 0, 11, 3, .5, .5, 1.4, 0x3c4349, {}); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .5; b('box', Math.sin(a) * -.2, 11.25, 3.6, .22, 7.4, .12, 0x6b4a30, { rz: a }); b('box', -Math.sin(a) * 1.7 + Math.cos(a) * .7, 11.25 + Math.cos(a) * 1.7 + Math.sin(a) * .7, 3.62, 1.2, 5.4, .05, 0xf6f0e0, { rz: a }); } } },
  castle: { n: 'Castle', g: 'Landmarks', w: 34, d: 34, f: 20, c: 0xa9a294, rc: 0x35586b, fixed: 1, make(o, b) {
    b('box', 0, -4, 0, 34, 4.2, 34, 0x8d867c, { mat: 10, solid: 1 }); b('box', 0, .2, 0, 28, .04, 28, 0x7d9a58, { mat: 6 });
    const cren = (x, z, l, y, ry) => { const n = Math.floor(l / 1.8); for (let i = 0; i < n; i++) { const q = -l / 2 + (i + .5) * l / n; b('box', x + (ry ? 0 : q), y, z + (ry ? q : 0), ry ? .5 : .9, .9, ry ? .9 : .5, o.c, { mat: 10 }); } };
    for (const s of [-1, 1]) { b('box', s * 14.5, .2, 0, 2, 7.5, 27, o.c, { mat: 10, solid: 1 }); cren(s * 15.2, 0, 24, 7.7, 1); b('box', s * 8.4, .2, 14.5, 12, 7.5, 2, o.c, { mat: 10, solid: 1 }); cren(s * 8.4, 15.2, 10, 7.7, 0); }
    b('box', 0, .2, -14.5, 28, 7.5, 2, o.c, { mat: 10, solid: 1 }); cren(0, -15.2, 24, 7.7, 0); b('box', 0, 4.4, 14.5, 5, 3.3, 2, o.c, { mat: 10, solid: 1 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) { b('cyl', s * 14, .2, e * 14, 6, 11, 6, o.c, { mat: 10, solid: 1 }); b('cone', s * 14, 11.2, e * 14, 7, 5.6, 7, o.rc, { mat: 0 }); }
    for (let i = 0; i < 30; i++) b('box', -12.75, .2 + i * .25, 11 - (i + .5) * .28, 1.5, .25, .3, 0x8d867c, { mat: 10, solid: 1 }); shell(b, 0, -6, 12, 10, .2, 13, o.c, { win: 17, mat: 10, fh: 4.33, door: [2, 3] }); { const ys = [.2, 4.53, 8.86, 13.2]; foldStairs(b, -4.05, -6, ys, undefined, { W: 1.55, R: 3, K: 1.25 }); for (let i = 1; i < 4; i++) b('box', 0, ys[i] - .22, -6, 11.6, .22, 9.6, i < 3 ? 0x8a6542 : 0x8d867c, { ...well(-4.05, 0, 1.6, 2.75), mat: i < 3 ? 5 : 10, solid: 1 }); b('box', 1.4, .22, -6, 1.6, .02, 8, 0xb5533c, { mat: 6 }); b('box', 1.4, .2, -9.6, 1.3, .9, 1, 0xd9a53b, { solid: 1 }); b('box', 1.4, .2, -10.1, 1.5, 2.4, .2, 0x6b4a30, { mat: 5 }); b('box', 2, 4.53, -6, 4, .8, 1.4, 0x6b4a30, { mat: 5, solid: 1 }); for (const y of [3.6, 7.9, 12.2]) b('cyl', 1.5, y, -6, .8, .2, .8, 0xffc46a, { mat: 8 }); } cren(0, -1.2, 12, 13.2, 0); cren(0, -10.8, 12, 13.2, 0); cren(5.8, -6, 9, 13.2, 1); cren(-5.8, -6, 9, 13.2, 1); b('box', 0, 13.2, -6, .14, 6.4, .14, 0x3c4349, {}); b('box', .95, 18.1, -6, 1.8, 1.2, .05, 0xc4412f, {}); } },
  wheel: { n: 'Ferris wheel', g: 'Landmarks', w: 26, d: 8, f: 29, c: 0xf2f2ee, rc: 0xc9563c, fixed: 1, make(o, b) {
    b('box', 0, -4, 0, 16, 4.3, 8, 0x9a948b, { mat: 3, solid: 1 }); const cy = 15, r = 12, n = 16; for (const s of [-1, 1]) for (const e of [-1, 1]) b('box', e * 5.4, .2, s * 2.2, .55, 16, .55, o.c, { rz: e * .35 });
    b('box', 0, cy - .4, 0, .9, .9, 5, 0x3c4349, {}); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; for (const s of [-1, 1]) { b('box', 0, cy, s * 1.1, .14, r, .14, o.c, { rz: a }); b('box', -Math.sin(a) * r * .98, cy + Math.cos(a) * r * .98 - .15, s * 1.1, r * .41, .3, .3, o.c, { rz: a }); } b('box', -Math.sin(a) * r, cy + Math.cos(a) * r - 2, 0, 1.6, 1.7, 1.6, [o.rc, 0xe3b04f, 0x1f6f6b, 0x35586b][i % 4], {}); b('box', -Math.sin(a) * r, cy + Math.cos(a) * r - .2, 1.35, .3, .3, .2, 0xffe2a0, { mat: 8 }); } } },
  barn: { n: 'Barn', g: 'Landmarks', w: 12, d: 16, f: 9, c: 0xa33d30, rc: 0x5d6b78, fixed: 1, make(o, b, L, info) { info.signs.push([12, 0, 5.4, 8.16, 5.6, 1.4, 0]); b('box', 0, 2.9, -4.6, 11.4, .14, 6.2, 0x8a6542, { mat: 5, solid: 1 }); cover(b, 1, 3.04, -1.55, 9.4, .12, 0x8a6542); for (let i = 0; i < 12; i++) b('box', -4.75, .2 + (i + 1) * .237 - .1, 1.6 - (i + .5) * .265, 1.6, .1, .3, 0x8a6542, { mat: 5, solid: 1 });  b('box', 0, -4, 0, 12.2, 4.2, 16.2, 0x9a948b, { mat: 3, solid: 1 }); for (const s of [-1, 1]) { b('box', s * 5.9, .2, 0, .25, 4.6, 16, o.c, { mat: 5, solid: 1 }); b('box', s * 4, .2, 7.9, 4, 4.6, .25, o.c, { mat: 5, solid: 1 }); b('box', s * 3.3, .2, 8.1, 2.6, 3.6, .12, 0xf4f0e6, { mat: 5 }); for (let i = 0; i < 3; i++) b('box', s * 4.6, i < 2 ? .2 + i : 3.04, i < 2 ? -6 + i * .4 : -6.6, 2, 1, 1.4, 0xd9b65c, { mat: 6, solid: 1 }); } b('box', 0, .2, -7.9, 12, 4.6, .25, o.c, { mat: 5, solid: 1 }); b('box', 0, 3.8, 7.9, 4.1, 1, .25, o.c, { mat: 5, solid: 1 }); b('prism', 0, 4.75, 0, 17, 4.4, 13, o.rc, { mat: 5, ry: Math.PI / 2, c2: o.c, solid: 1 }); } },
  park: { n: 'Park', g: 'Outdoors', w: 28, d: 28, f: 5, c: 0x7fa850, rc: 0xd8c9a4, fixed: 1, make(o, b) { b('box', 0, -4, 0, 28, 4.12, 28, o.c, { mat: 6, solid: 1 }); b('box', 0, .1, 0, 3, .05, 28, o.rc, { mat: 3 }); b('box', 0, .1, 0, 28, .05, 3, o.rc, { mat: 3 }); b('cyl', 0, .1, 0, 11, .06, 11, o.rc, { mat: 3 }); b('cyl', 0, .1, 0, 6, .7, 6, 0xb8b0a2, { mat: 10, solid: 1 }); b('cyl', 0, .82, 0, 5.3, .02, 5.3, 0x3f8fa8, {}); b('cyl', 0, .8, 0, .7, 1.8, .7, 0xb8b0a2, { solid: 1 }); b('cyl', 0, 2.5, 0, 2.4, .25, 2.4, 0xb8b0a2, {}); b('cone', 0, 2.75, 0, .7, 1.6, .7, 0xd8eef4, {}); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, x = Math.sin(a), z = Math.cos(a); b('box', x * 7.2, .55, z * 7.2, 2, .1, .6, 0x8a6542, { ry: a, mat: 5, solid: 1 }); b('box', x * 7.55, .6, z * 7.55, 2, .7, .08, 0x8a6542, { ry: a, mat: 5 }); b('cyl', x * 13, .1, z * 13, .4, 2.4, .4, 0x68503a, { solid: 1 }); b('dome', x * 13, 1.9, z * 13, 5, 3.3, 5, 0x55843a, { mat: 6 }); b('cyl', x * 10.6, .1, z * 16.2 * .7, 1.4, .5, 1.4, [0xd98f8a, 0xe3b04f][i % 2], { mat: 6 }); } } },
  pool: { n: 'Pool', g: 'Outdoors', w: 12, d: 8, f: 1.2, c: 0xe6ddca, rc: 0x35a5bf, fixed: 1, make(o, b) { b('box', 0, -4, 0, 12, 4.15, 8, o.c, { mat: 3, solid: 1 }); b('box', 0, .1, 0, 8, .08, 4.4, o.rc, {}); for (const s of [-1, 1]) { b('box', s * 2, .15, 3.1, .8, .35, 1.6, 0xffffff, { mat: 5, solid: 1 }); b('box', s * 2, .45, 2.5, .8, .5, .12, 0xffffff, { rx: -.5 }); } } },
  pier: { n: 'Pier', g: 'Outdoors', w: 5, d: 30, f: 1.2, c: 0xa07c55, rc: 0x6b4a30, fixed: 1, make(o, b) { b('box', 0, 0, 0, 5, .3, 30, o.c, { mat: 5, solid: 1 }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b('cyl', s * 2.3, -8, -14 + i * 4.67, .35, 9, .35, o.rc, {}); } },
  boat: { n: 'Sailboat', g: 'Outdoors', w: 3.4, d: 10, f: 13, c: 0xffffff, rc: 0xc9563c, fixed: 1, float: 1, make(o, b) { b('box', 0, -.4, -1, 3.2, 1.4, 6, o.c, { solid: 1 }); b('prism', 0, -.4, 3, 1.4, 3, 3.2, o.c, { ry: 1.5708, rz: 1.5708 * 0 }); b('box', 0, 1, -1, 2.9, .06, 5.8, 0xb98a5c, { mat: 5 }); b('box', 0, 1, .4, 1.8, .8, 2.4, o.c, {}); b('box', 0, .5, -1, 3.26, .25, 6.04, o.rc, {}); b('cyl', 0, 1, .6, .16, 11, .16, 0xd8dadb, {}); b('wedge', 0, 2.4, -1.6, .06, 9, 4.2, 0xf8f4ea, { ry: Math.PI }); } },
  fence: { n: 'Fence', g: 'Outdoors', w: 10, d: .3, f: 1.2, c: 0xf4f0e6, rc: 0xf4f0e6, fixed: 1, make(o, b) { for (let i = 0; i <= 20; i++) b('box', -5 + i * .5, -.3, 0, .16, 1.5, .08, o.c, {}); for (const y of [.3, .85]) b('box', 0, y, 0, 10, .1, .12, o.c, { solid: 1 }); } },
  letters: { n: 'KALEB letters', g: 'Kaleb', w: 34, d: 6, f: 13, c: 0xffffff, rc: 0x0c4f9e, fixed: 1, make(o, b) { const F = { K: ['1..11', '1.11.', '111..', '11...', '111..', '1.11.', '1..11'], A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'], L: ['1....', '1....', '1....', '1....', '1....', '1....', '11111'], E: ['11111', '1....', '1....', '1111.', '1....', '1....', '11111'], B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'] }; const u = 1.12; [...'KALEB'].forEach((c, i) => { const x0 = -16.2 + i * 6.75; F[c].forEach((r, j) => { for (const m of r.matchAll(/1+/g)) { const l = m[0].length; b('box', x0 + (m.index + l / 2) * u, 12.6 - (j + 1) * 1.45, 1, l * u, 1.47, 1.1, o.c, { solid: 1 }); } }); b('box', x0 + 2.8, -3, 1, .5, 5.6, .5, 0x8f9498, { solid: 1 }); });
    b('box', 0, 2.2, 1, 34, .25, 1.4, 0x8f9498, { solid: 1 }); scaffold(b, 0, .3, 33.6, [0, 2.6, 5.6, 8.6]); } },
  water: { n: 'Water tower', g: 'Kaleb', w: 11, d: 11, f: 22, c: 0xf2f2ee, rc: 0x0c4f9e, fixed: 1, make(o, b, L, info) { const ys = [.1, 3.3, 6.6, 9.9, 13.2]; b('box', 0, -4, 0, 9, 4.1, 9, 0x9a948b, { mat: 3, solid: 1 }); for (const s of [-1, 1]) for (const e of [-1, 1]) b('cyl', s * 3.9, .1, e * 3.9, .5, 16, .5, 0x8f9498, { solid: 1 }); foldStairs(b, 0, 0, ys); b('cyl', 0, 13, 0, 11, .2, 11, 0x8f9498, { ...well(0, 0, 1.55, 2.7), mat: 0, solid: 1 }); b('tube', 0, 13.2, 0, 11, .98, 11, o.rc, { solid: 1 }); b('cyl', 0, 15.8, 0, 9, 4.6, 9, o.c, { solid: 1 }); b('cyl', 0, 16, 0, 9.06, .35, 9.06, o.rc, {}); b('cone', 0, 20.4, 0, 9.4, 1.8, 9.4, o.rc, {}); for (const s of [0, Math.PI]) for (const q of [0, 1]) info.signs.push([13, q ? (s ? -1 : 1) * 4.62 : 0, 18.2, q ? 0 : (s ? -1 : 1) * 4.62, 6, 1.5, s + q * Math.PI / 2]); } },
  board: { n: 'Billboard', g: 'Kaleb', w: 14, d: 5, f: 11, c: 0x8f9498, rc: 0x0c4f9e, fixed: 1, make(o, b, L, info) { for (const s of [-1, 1]) b('cyl', s * 5, -4, 0, .5, 14, .5, o.c, { solid: 1 }); b('box', 0, 5.6, 0, 14, 3.9, .3, o.rc, { solid: 1 }); for (const s of [0, Math.PI]) info.signs.push([16, 0, 7.55, s ? -.17 : .17, 13.6, 3.4, s]); b('box', 0, 4.4, 1, 14, .1, 1.5, o.c, { mat: 12, solid: 1 }); cover(b, 0, 4.5, 1.7, 14, .12, o.rc); scaffold(b, 0, -.2, 8, [0, 4.5]); for (const s of [-1, 1]) b('box', s * 6, 4.4, -.7, 2, .1, 2, o.c, { mat: 12, solid: 1 }); for (const s of [-1, 1]) b('box', s * 4.6, 4.42, -1.2, 1.4, .08, 1.6, o.c, { mat: 12, solid: 1 }); } },
  scaf: { n: 'Scaffold', g: 'Structures', w: 9, d: 2.7, f: 9, c: 0xb98a5c, rc: 0xb98a5c, m: 5, blk: 1, make(o, b) { const n = Math.max(1, Math.round(o.f / 3)); scaffold(b, 0, 1.35, o.w, Array.from({ length: n + 1 }, (_, i) => i * o.f / n)); } },
  catw: { n: 'Catwalk', g: 'Structures', w: 1.9, d: 16, f: 4, c: 0x8f9498, rc: 0xe08a2c, m: 12, blk: 1, make(o, b) { const n = Math.ceil(o.f / .25), run_ = Math.min(o.d * .5, n * .27), D = o.d - run_, z = -o.d / 2 + D / 2; b('box', 0, o.f - .12, z, o.w, .12, D, o.c, { mat: 12, solid: 1 }); for (const s of [-1, 1]) rail(b, s * (o.w / 2 - .04), o.f, z, .05, D, o.rc); rail(b, 0, o.f, -o.d / 2 + .04, o.w, .05, o.rc); for (let i = 0; i < n; i++) b('box', 0, o.f - i * o.f / n - .12, -o.d / 2 + D + (i + .5) * run_ / n, o.w, .1, run_ / n + .05, o.c, { mat: 12, solid: 1 }); const k = Math.max(1, Math.round(D / 5)); for (let i = 0; i <= k; i++) for (const s of [-1, 1]) b('box', s * (o.w / 2 - .1), -1.5, -o.d / 2 + .2 + i * (D - .4) / k, .16, o.f + 1.4, .16, o.c, { solid: 1 }); } },
  watch: { n: 'Watchtower', g: 'Structures', w: 7, d: 7, f: 9, c: 0x8a6542, rc: 0x4a4f57, m: 5, blk: 1, make(o, b) { const n = Math.max(1, Math.round(o.f / 3)), ys = Array.from({ length: n + 1 }, (_, i) => i * o.f / n), W = Math.max(5, o.w), D = Math.max(5, o.d); const Wf = Math.round(clamp((W - 3.4) / 2, 1.05, 1.5) * 20) / 20, Rf = clamp(D - 3.8, 2, 3), Kf = clamp((D - Rf) / 2 - .9, 1.05, 1.2); foldStairs(b, 0, 0, ys, undefined, { W: Wf, R: Rf, K: Kf }); b('box', 0, o.f - .2, 0, W, .2, D, o.c, { ...well(0, 0, Wf + .05, Rf / 2 + Kf), mat: 5, solid: 1 }); for (const s of [-1, 1]) { cover(b, 0, o.f, s * (D / 2 - .07), W, .14, o.c); cover(b, s * (W / 2 - .07), o.f, 0, .14, D - .3, o.c); for (const e of [-1, 1]) b('box', s * (W / 2 - .15), -1.5, e * (D / 2 - .15), .26, o.f + 4.2, .26, o.c, { mat: 5, solid: 1 }); } b('pyr', 0, o.f + 2.7, 0, W + .8, 1.5, D + .8, o.rc, { mat: 4, solid: 1 }); } },
  nest: { n: 'Sniper nest', g: 'Structures', w: 5.6, d: 4.4, f: 1, c: 0xa79f90, rc: 0xc2ab7c, m: 10, blk: 1, make(o, b) { const w = o.w, d = o.d; b('box', 0, -1.6, 0, w, 1.7, d, o.c, { mat: 10, solid: 1 }); const bag = (x, z, l, ry) => { b('box', x, .1, z, ry ? .42 : l, .86, ry ? l : .42, o.rc, { mat: 3, solid: 1 }); const n = Math.max(1, Math.round(l / .62)); for (let k = 0; k < 3; k++) for (let i = 0; i < n - k % 2; i++) { const q = -l / 2 + (i + .5 + (k % 2) * .5) * l / n; b('box', x + (ry ? 0 : q), .1 + k * .29, z + (ry ? q : 0), ry ? .52 : l / n - .03, .27, ry ? l / n - .03 : .52, [0xc2ab7c, 0xb39b6c, 0xcdb88c][(i + k) % 3], {}); } }; bag(0, d / 2 - .3, w - .1, 0); for (const s of [-1, 1]) bag(s * (w / 2 - .3), d / 2 - 1.35, 1.5, 1); b('box', -w / 2 + .6, .1, -d / 2 + .6, .8, .55, .6, 0x5b6a3e, { mat: 5, solid: 1 }); } },
  ladder: { n: 'Ladder', g: 'Structures', w: .8, d: .3, f: 6, c: 0xe08a2c, rc: 0xe08a2c, blk: 1, make(o, b) { for (const s of [-1, 1]) b('box', s * .32, -.4, 0, .07, o.f + .4, .07, o.c, {}); const n = Math.round(o.f / .33); for (let i = 1; i <= n; i++) b('box', 0, i * o.f / n - .12, 0, .62, .045, .045, 0xc9cdd0, {}); } },
  pow: { n: 'Ammo power-up', g: 'Structures', w: 1.6, d: 1.6, f: .3, c: 0x2c3742, rc: 0xffd21f, blk: 1, fixed: 1, make(o, b) { b('cyl', 0, -.6, 0, 1.5, .78, 1.5, o.c, { mat: 3, solid: 1 }); b('cyl', 0, .16, 0, 1.2, .06, 1.2, o.rc, { mat: 8 }); } },
  deck: { n: 'Patio', g: 'Structures', w: 8, d: 5, f: .4, c: 0xb5a794, rc: 0x7a3b30, m: 10, blk: 1, make(o, b) { b('box', 0, -1.5, 0, o.w, o.f + 1.5, o.d, o.c, { mat: o.m, solid: 1 }); const y = o.f, c = o.c; cover(b, 0, y, -o.d / 2 + .08, o.w, .16, c); for (const s of [-1, 1]) cover(b, s * (o.w / 2 - .08), y, .1, .16, o.d - .4, c); for (const s of [-1, 1]) cover(b, s * (o.w / 4 + .5), y, o.d / 2 - .08, o.w / 2 - 1.1, .16, c); b('cyl', o.w * .2, y, -.3, 1.1, .74, 1.1, 0x7b5836, { mat: 5, solid: 1 }); b('cyl', o.w * .2, y + .7, -.3, .06, 1.7, .06, 0xd8d2c6, {}); b('pyr', o.w * .2, y + 2.3, -.3, 2.6, .5, 2.6, o.rc, { mat: 11 }); } },
  link: { n: 'Catwalk', g: '', w: 1.8, d: 8, f: 1.2, c: 0x8f9498, rc: 0xe08a2c, m: 12, blk: 1, make(o, b) { const dh = o.dh || 0, lo = Math.min(0, dh), n = Math.max(1, Math.ceil(Math.abs(dh) / .24), Math.round(o.d / 3)), q = o.d / n; for (let i = 0; i < n; i++) { const y = -lo + dh * (n > 1 ? i / (n - 1) : 0), z = -o.d / 2 + (i + .5) * q; b('box', 0, y - .12, z, o.w, .12, q + .03, o.c, { mat: 12, solid: 1 }); for (const s of [-1, 1]) for (const h of [.5, .98]) b('box', s * (o.w / 2 - .04), y + h, z, .05, .06, q + .02, o.rc, { solid: 1 }); if (i % Math.max(1, Math.round(1.6 / q)) === 0) for (const s of [-1, 1]) b('box', s * (o.w / 2 - .04), y, z, .06, 1, .06, o.rc, {}); } b('box', 0, -lo - 1, -o.d / 2 - .32, o.w, .5, .66, o.c, { mat: 12, solid: 1 }); b('box', 0, -lo + dh - 1, o.d / 2 + .32, o.w, .5, .66, o.c, { mat: 12, solid: 1 }); } },
  rubble: { n: 'Rubble', g: '', w: 10, d: 8, f: 2, c: 0x9a8f82, rc: 0x7a3b30, fixed: 0, make(o, b) { const R = rng(o.s + 9), n = clamp(o.w * o.d / 5 | 0, 14, 60); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()), h = (1 - r) * o.f, q = .5 + R() * 1.9; b('box', Math.sin(a) * r * o.w * .48, h * .6 - .7, Math.cos(a) * r * o.d * .48, q * 1.4, q * .6 + h * .4, q, [o.c, 0x8b8f92, 0x6f665c, o.rc][R() * 4 | 0], { mat: [3, 1, 3, 0][i % 4], ry: R() * 3, rx: (R() - .5) * .9, rz: (R() - .5) * .8, solid: R() < .6 }); } } },
  block: { n: 'Block', g: 'Blocks', w: 4, d: 4, f: 4, c: 0xd9c3a0, rc: 0xd9c3a0, m: 3, blk: 1, make(o, b) { b('box', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, win: o.ws || 0, fh: 3.1, c2: o.rc, solid: 1 }); } },
  wall: { n: 'Wall', g: 'Blocks', w: 8, d: .5, f: 3, c: 0xb8553f, rc: 0xb8553f, m: 1, blk: 1, make(o, b) { b('box', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, win: o.ws || 0, fh: 3.1, c2: o.rc, solid: 1 }); } },
  ramp: { n: 'Ramp', g: 'Blocks', w: 4, d: 8, f: 4, c: 0xcfc8bb, rc: 0xcfc8bb, m: 3, blk: 1, make(o, b) { b('wedge', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, solid: 1 }); } },
  stair: { n: 'Stairs', g: 'Blocks', w: 4, d: 6, f: 4, c: 0xcfc8bb, rc: 0xcfc8bb, m: 3, blk: 1, make(o, b) { steps(b, o.w, o.f, o.d, o.c, o.m); } },
  col: { n: 'Column', g: 'Blocks', w: 2, d: 2, f: 8, c: 0xe9e2d3, rc: 0xe9e2d3, m: 0, blk: 1, make(o, b) { b('cyl', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, win: o.ws || 0, fh: 3.1, solid: 1 }); } },
  roof: { n: 'Roof', g: 'Blocks', w: 8, d: 8, f: 3.5, c: 0x7a3b30, rc: 0xe9e2d3, m: 4, blk: 1, make(o, b) { b('prism', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, c2: o.rc, solid: 1 }); } },
  pyra: { n: 'Pyramid', g: 'Blocks', w: 12, d: 12, f: 9, c: 0xdcb878, rc: 0xdcb878, m: 10, blk: 1, make(o, b) { b('pyr', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m, solid: 1 }); } },
  domeb: { n: 'Dome', g: 'Blocks', w: 10, d: 10, f: 5, c: 0x7fb0a4, rc: 0x7fb0a4, m: 0, blk: 1, make(o, b) { b('dome', 0, 0, 0, o.w, o.f, o.d, o.c, { mat: o.m }); } }
};
const SIGNS = [['KALEB TOWER', '#0c4f9e', '#fff'], ['KALEB CORP', '#10243c', '#fff'], ['THE KALEB', '#6b2f24', '#ffe9c4'], ["KALEB'S DINER", '#c4342a', '#fff'], ["KALEB'S PIZZA", '#1f6f3f', '#fff'], ["KALEB'S ARCADE", '#5a2f8f', '#ffd21f'], ['KALEB SPORTS', '#10243c', '#ffd21f'], ["KALEB'S BOOKS", '#1f6f6b', '#fff'], ['KALEB MART', '#0c4f9e', '#ffd21f'], ["KALEB'S GARAGE", '#33383c', '#ff9b3a'], ['KALEB GAS', '#c9563c', '#fff'], ['KALEB STEEL', '#3c4349', '#ffd21f'], ['KALEB FARMS', '#f4f0e6', '#a33d30'], ['KALEB', '#f2f2ee', '#0c4f9e'], ['Kaleb Ave', '#1f6f3f', '#fff'], ['Kaleb Blvd', '#1f6f3f', '#fff'], ['', '#1d1026', '#1d1026'], ['CASINO', '#1d1026', '#ffd84a'], ['ROULETTE', '#6b1020', '#ffe27a'], ['SLOTS', '#0f4a38', '#ffe27a'], ['BLACKJACK', '#1b2560', '#ffe27a'], ['CRAPS', '#1d1026', '#ff6ab5'], ['POKER', '#1d1026', '#46d9ff'], ["TEXAS HOLD'EM", '#14402a', '#ffe27a'], ["KALEB'S GUNS", '#1b1e22', '#ffc81f'], ['ATTACHMENTS', '#0c4f9e', '#fff'], ['GUNS', '#0c4f9e', '#fff'], ['MELEE WEAPONS', '#0c4f9e', '#fff'], ['AMMO', '#0c4f9e', '#fff'], ['COMING SOON', '#ffc81f', '#1b1e22']];
const signCv = document.createElement('canvas'); signCv.width = 1024; signCv.height = 2176; const signRow = i => (i / 2 | 0) + (i > 23 ? 2 : 0); // the welcome board sits in rows 12 and 13
const signTex = new T.CanvasTexture(signCv); signTex.colorSpace = T.SRGBColorSpace; signTex.anisotropy = 8;
function drawSigns() {
  const g = signCv.getContext('2d'), F = '"Overpass","Avenir Next",Arial,sans-serif', fit = (s, w, px) => { do { g.font = `800 ${px}px ${F}`; px -= 2; } while (g.measureText(s).width > w); }; g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach(([s, bg, fg], i) => { const x = i % 2 * 512, y = signRow(i) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 10, y + 10, 492, 108); g.fillStyle = fg; fit(s, 440, 84); g.fillText(s, x + 256, y + 70); });
  const y = 1536, q = g.createLinearGradient(0, y, 0, y + 256); q.addColorStop(0, '#0a3f82'); q.addColorStop(1, '#2f86d0'); g.fillStyle = q; g.fillRect(0, y, 1024, 256); const R = rng(5); g.fillStyle = '#0a2c5a'; for (let x = 0; x < 1024;) { const w = 26 + R() * 44, h = 30 + R() * 92; g.fillRect(x, y + 256 - h, w - 4, h); x += w; } g.fillStyle = '#ffd21f'; g.fillRect(0, y + 246, 1024, 10); g.fillStyle = '#fff'; fit('WELCOME TO', 420, 50); g.fillText('WELCOME TO', 512, y + 48); g.fillStyle = '#ffd21f'; g.font = `800 128px ${F}`; fit('KALEB CITY', 860, 128); g.fillText('KALEB CITY', 512, y + 134); signTex.needsUpdate = true;
}
drawSigns(); try { document.fonts.load('800 60px Overpass').then(drawSigns).catch(() => { }); } catch { }
let signMesh = null; const signGroup = new T.Group(), signMat = new T.MeshLambertMaterial({ map: signTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); signMat.onBeforeCompile = s => { s.uniforms.night = U.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iU;').replace('#include <uv_vertex>', 'vMapUv=iU.xy+uv*iU.zw;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.08+night*.95);'); };
function fillSigns(L) {
  if (!signMesh || signMesh.cap < L.length) { if (signMesh) { signGroup.remove(signMesh); signMesh.geometry.dispose(); signMesh.dispose(); } const cap = L.length * 1.4 + 40 | 0, g = new T.PlaneGeometry(1, 1); g.setAttribute('iU', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); signMesh = new T.InstancedMesh(g, signMat, cap); signMesh.cap = cap; signMesh.frustumCulled = false; signGroup.add(signMesh); }
  const A = signMesh.geometry.attributes.iU; L.forEach((s, k) => { signMesh.setMatrixAt(k, s.m); if (s.i === 16) A.setXYZW(k, 0, 3 / 17, 1, 2 / 17); else A.setXYZW(k, s.i % 2 * .5, 1 - (signRow(s.i) + 1) / 17, .5, 1 / 17); }); signMesh.count = L.length; signMesh.instanceMatrix.needsUpdate = A.needsUpdate = true;
}
let uid = 1;
DEF.tflag = { n: 'Team banner', g: 'Kaleb', w: 1.6, d: 1.6, f: 9.6, c: 0xd8dde0, rc: 0xffffff, fixed: 1, make(o, b, L, info) { b('box', 0, -2, 0, 1.4, 2.35, 1.4, 0x9a948b, { mat: 10, solid: 1 }); b('cyl', 0, .3, 0, .2, 9.2, .2, o.c, { solid: 1 }); b('cyl', 0, 9.5, 0, .36, .2, .36, 0xffd21f, {}); b('box', 2.35, 7.98, 0, 4.4, 1.14, .05, 0x3c4349, {}); info.signs.push([13, 2.35, 8.55, .04, 4.3, 1.075, 0], [13, 2.35, 8.55, -.04, 4.3, 1.075, Math.PI]); } };
const newObj = (t, x, y, z, r, extra) => { const D = DEF[t]; return Object.assign({ id: uid++, t, x, y, z, r, w: D.w, d: D.d, f: D.f, c: D.c, rc: D.rc, rt: D.rt, ws: D.ws, m: D.m, s: D.s ?? (Math.random() * 1000 | 0), l: 0 }, extra); };
const partCache = new WeakMap(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
function makePart(k, m4, c, o, solid) { return { k, m: m4.elements.slice ? new Float32Array(m4.elements) : m4.elements, c: kcol(c), c2: kcol(o.c2 ?? c), p: [o.win || 0, o.mat || 0, o.fh ?? 3, o.seed || 0], solid }; }
const isLod = o => DEF[o.t].make === blockParts;
function worldDm(o) { const c = Math.cos(o.r), s = Math.sin(o.r); return (o.dm || []).map(q => [o.x + q[0] * c + q[2] * s, o.y + q[1], o.z - q[0] * s + q[2] * c, q[3]]); }
function partsOf(o, L) {
  let M = partCache.get(o); if (!M) partCache.set(o, M = new Map()); const key = isLod(o) ? L : undefined; let P = M.get(key); if (P) return P; P = []; P.top = 0; if (M.size > 6) M.clear(); M.set(key, P);
  const D = DEF[o.t], kx = D.fixed ? o.w / D.w : 1, ky = D.fixed ? o.f / D.f : 1, kz = D.fixed ? o.d / D.d : 1, base = M4(o.x, o.y, o.z, kx, ky, kz, 0, o.r, 0), cr = Math.cos(o.r), sr = Math.sin(o.r), dm = worldDm(o);
  let nth = 0; P.signs = []; D.make(o, (k, x, y, z, sx, sy, sz, c, q = {}) => {
    const hair = (nth++ % 7) * .0035; if (k === 'box' && !winReal(q.win || 0)) { if (sx > .3) sx -= hair; if (sz > .3) sz -= hair; if (sy > .3) { sy -= hair; } }
    const m = new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YXZ')), _s.set(Math.max(sx, .01), Math.max(sy, .01), Math.max(sz, .01))).premultiply(base); let sol = null; const quarter = Math.abs(Math.sin(q.ry || 0)) > .7, X = x * kx, Z = z * kz, wx = o.x + X * cr + Z * sr, wz = o.z - X * sr + Z * cr, hx = sx * (quarter ? kz : kx) / 2, hz = sz * (quarter ? kx : kz) / 2, wy = o.y + y * ky, hy = sy * ky / 2;
    let hit = null; if (dm.length) { const r = Math.hypot(hx, hz, hy); hit = dm.filter(e => { if (Math.hypot(e[0] - wx, e[1] - wy - hy, e[2] - wz) > r + Math.max(e[3], .6) * 1.9 + .6) return false; const dx = e[0] - wx, dz = e[2] - wz, ry = o.r + (q.ry || 0), a = Math.abs(dx * Math.cos(ry) - dz * Math.sin(ry)), b = Math.abs(dx * Math.sin(ry) + dz * Math.cos(ry)), g = Math.max(e[3] * 1.9 + .5, .7); return q.rz || q.rx || a < hx + g && b < hz + g && Math.abs(e[1] - wy - hy) < hy + g; }).slice(-64); }
    if (q.solid) { const ry = o.r + (q.ry || 0); sol = { k, x: wx, z: wz, c: Math.cos(ry), s: Math.sin(ry), hx, hz, y0: wy, y1: wy + 2 * hy, win: q.win || 0, fh: q.fh || 3, ...(q.win === 9 || q.win === 10 ? { ox: q.fh - 100 * Math.floor((q.fh + 50) / 100), oz: q.seed - 100 * Math.floor((q.seed + 50) / 100), hw: Math.floor((q.fh + 50) / 100) * .05, hd: Math.floor((q.seed + 50) / 100) * .05 } : 0), id: o.id, dm: hit && hit.length ? hit : null }; }
    const p = makePart(k, m, c, q, sol); if (hit && hit.length) p.dm = hit; if (winReal(q.win || 0)) p.gl = 1; P.push(p); if (!q.rz) P.top = Math.max(P.top, (y + sy) * ky);
  }, key, P);
  P.top = Math.max(P.top, D.fixed ? o.f : 0); P.signs = P.signs.map(([i, x, y, z, w, h, ry]) => ({ i, m: new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0, 'YXZ')), _s.set(w, h, 1)).premultiply(base) })); return P;
}
const plainTop = o => partsOf(o).top;
function writeDamage(parts) { dmN = 0; for (const p of parts) { p.d0 = p.dn = 0; if (!p.dm || dmN + p.dm.length > DW * DH) continue; p.d0 = dmN; p.dn = p.dm.length; for (const e of p.dm) dmData.set(e, dmN++ * 4); } dmTex.needsUpdate = true; }

// ---------- roads: { p: [[x, h, z], ...] } sampled every 4 m
const RW = 6;                                      // half width with pavements
const roadHash = new Map(), rk = (x, z) => ((x + 2000) / 16 | 0) * 1000 + ((z + 2000) / 16 | 0);
function rehashRoads() { roadHash.clear(); W.roads.forEach((r, ri) => r.p.forEach((p, i) => { if (i === r.p.length - 1) return; const k = rk(p[0], p[2]); let a = roadHash.get(k); if (!a) roadHash.set(k, a = []); a.push([ri, i]); })); }
const _nr = new Map();
// the nearest road, and the height of the road surface here. Where roads come together their heights are blended, so they always meet flush
function nearRoad(x, z, max = 16) {
  let best = null, bd = max; _nr.clear(); const sp = Math.max(1, Math.ceil(max / 16)); const cx = (x + 2000) / 16 | 0, cz = (z + 2000) / 16 | 0;
  for (let i = -sp; i <= sp; i++) for (let j = -sp; j <= sp; j++) for (const [ri, k] of roadHash.get((cx + i) * 1000 + cz + j) || []) {
    const p = W.roads[ri]?.p; if (!p) continue; const a = p[k], b = p[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = a[0] + dx * t, pz = a[2] + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < 15) { const q = _nr.get(ri); if (!q || d < q[0]) _nr.set(ri, [d, a[1] + (b[1] - a[1]) * t]); }
    if (d < bd) { bd = d; best = { d, x: px, z: pz, h: lerp(a[1], b[1], t), ri, k, dx, dz }; }
  }
  if (best && _nr.size > 1) { let s = 0, w = 0; for (const [d, h] of _nr.values()) { const f = 1 - d / 15, q = f * f / (d * d * d + .06); s += q * h; w += q; } if (w) best.h = s / w; } return best;
}
const dirAt = (p, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; };
const roadMesh = new T.Mesh(new T.BufferGeometry(), [PCX.road(0), PCX.road(1)]), railMesh = new T.Mesh(new T.BufferGeometry(), PCX.rail()); for (const m of [roadMesh, railMesh]) { m.receiveShadow = true; m.frustumCulled = false; } railMesh.castShadow = true;
let lampsAll = []; function trimLamps() { const L = W.objs.filter(o => o.t === 'sta' || o.t === 'stop'); lamps = lampsAll.filter(([x, , z]) => !L.some(o => inObj(o, x, z, o.t === 'sta' ? .4 : .5))); updateLamps(); PCX.litMap?.(); }
let roadParts = [], lamps = [], nodes = [], roadSigns = [];
// how far a spot is from the middle of the nearest road, with the corners of junctions rounded off. Under 4 is roadway, under 6 is pavement
const roadWedge = (x, z, a, b) => { const l = Math.hypot(x, z); if (!b) return l - 3; const t1 = x * a[0] + z * a[1], t2 = x * b[0] + z * b[1]; if (t1 <= 0 || t2 <= 0) return 99; const d1 = Math.abs(x * a[1] - z * a[0]), d2 = Math.abs(x * b[1] - z * b[0]), k = 5 * smooth(0, 3.5, Math.min(t1, t2)), h = Math.max(k - Math.abs(d1 - d2), 0) / Math.max(k, .01); return Math.min(d1, d2) - h * h * k * .25 + Math.max(0, l - 11) * 1.2; };
const roadD = (x, z) => { let d = nearRoad(x, z, 16)?.d ?? 99; for (const n of nodes) if (Math.abs(n.x - x) < 17 && Math.abs(n.z - z) < 17) for (const [a, b] of n.w) d = Math.min(d, roadWedge(x - n.x, z - n.z, a, b)); return d; };
function updateRoads() {
  rehashRoads(); roadParts = []; lamps = []; roadSigns = [];
  const part = (x, y, z, sx, sy, sz, ry, c, mat) => roadParts.push(makePart('box', M4(x, y, z, sx, sy, sz, 0, ry), c, { mat }, null));
  // find every place roads meet or stop
  nodes = []; const node = (x, y, z) => { if (!nodes.some(n => Math.hypot(n.x - x, n.z - z) < 6)) nodes.push({ x, y, z, arms: [], ends: [], w: [] }); };
  W.roads.forEach((r, ri) => { const p = r.p; for (let j = 0; j < ri; j++) { const b = W.roads[j].p; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < b.length - 1; k++) {
    const a0 = p[i], a1 = p[i + 1], b0 = b[k], b1 = b[k + 1]; if (Math.abs(a0[0] - b0[0]) > 9 || Math.abs(a0[2] - b0[2]) > 9) continue;
    const rx = a1[0] - a0[0], rz = a1[2] - a0[2], sx = b1[0] - b0[0], sz = b1[2] - b0[2], den = rx * sz - rz * sx; if (Math.abs(den) < 1) continue; const t = ((b0[0] - a0[0]) * sz - (b0[2] - a0[2]) * sx) / den, u = ((b0[0] - a0[0]) * rz - (b0[2] - a0[2]) * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue; node(a0[0] + rx * t, lerp(a0[1], a1[1], t), a0[2] + rz * t); } } });
  W.roads.forEach(r => { for (const q of [r.p[0], r.p[r.p.length - 1]]) node(q[0], q[1], q[2]); });
  const stops = W.roads.map(() => []);   // where along each road its markings stop for a junction
  for (const n of nodes) {
    W.roads.forEach((r, ri) => { let bi = -1, bd = 5; r.p.forEach((q, i) => { const d = Math.hypot(q[0] - n.x, q[2] - n.z); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) return; const L = r.p.length - 1; for (const [ok, e] of [[bi > 0, -1], [bi < L, 1]]) { if (!ok) continue; const q = r.p[clamp(bi + e * 3, 0, L)], dx = q[0] - n.x, dz = q[2] - n.z, l = Math.hypot(dx, dz); if (l < 6) continue; const a = Math.atan2(dx, dz); n.ends.push([ri, bi, e, a]); if (!n.arms.some(m => Math.abs(wrapA(m[2] - a)) < .3)) n.arms.push([dx / l, dz / l, a]); } });
    const A = n.arms, y = n.y = nearRoad(n.x, n.z)?.h ?? n.y; n.r = 0; if (!A.length) continue; if (A.length === 1) { n.w.push([A[0], null]); n.r = 9.6; stops[n.ends[0][0]].push([n.ends[0][1], n.ends[0][2], 5, 0]); continue; }
    if (A.length === 2 && Math.abs(wrapA(A[0][2] - A[1][2])) > 2.77) continue; n.r = 15;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) { const d = Math.abs(wrapA(A[i][2] - A[j][2])); if (d < 2.7) n.w.push([A[i], A[j]]); }
    for (const [ri, bi, e, a] of n.ends) { let st = A.length > 2 ? 6.6 : 5; for (const m of A) { const d = Math.abs(wrapA(m[2] - a)); if (d > .3 && d < 2.7) st = Math.max(st, (6.2 + 4 * Math.cos(d)) / Math.sin(d)); } stops[ri].push([bi, e, Math.min(st, 24), A.length > 2 ? 1 : 0]); }
    if (A.length > 2) { const [ax, az, an] = A[0]; for (let q = 6.6; q < 15; q += .6) { const x = n.x + (ax - az) * q, z = n.z + (az + ax) * q; if (roadD(x, z) < 5) continue; roadParts.push(makePart('cyl', M4(x, y - .4, z, .09, 3.7, .09), 0x8f9498, {}, null)); for (const k of [0, 1]) for (const s of [0, 1]) roadSigns.push({ i: 14 + k, m: M4(x + Math.sin(an + k * Math.PI / 2 + s * Math.PI) * .03, y + 3.05 - k * .52, z + Math.cos(an + k * Math.PI / 2 + s * Math.PI) * .03, 1.9, .475, 1, 0, an + k * Math.PI / 2 + s * Math.PI) }); break; } }
  }
  // a lamp on two corners of every junction, and one at the end of a dead end
  for (const n of nodes) { if (!n.r) continue; let k = 0; const A = [...n.arms].sort((a, b) => a[2] - b[2]); for (let i = 0; i < A.length && k < 2; i++) { const a = A[i][2], b = A[(i + 1) % A.length][2] + (i === A.length - 1 ? 6.2832 : 0); if (A.length > 1 && b - a < .7) continue; const m = A.length > 1 ? (a + b) / 2 : a + Math.PI; if (A.length > 2 && k === 1 && Math.abs(wrapA(m - n.la)) < 1.6) continue; for (let q = 5; q < 14; q += .4) { const x = n.x + Math.sin(m) * q, z = n.z + Math.cos(m) * q; if (roadD(x, z) < 5.15) continue; lamps.push([x, nearRoad(x, z, 24).h - .05, z, m + Math.PI]); n.la = m; k++; break; } } }
  const P = [], Q = [], UV = [], J = [], I = [], I1 = [], RP = [], RN = [], RC = [], RI = [], XS = [-RW, -RW, -4, 0, 4, RW, RW];
  W.roads.forEach((r, ri) => {
    const p = r.p, S = [], SL = [0]; for (let i = 1; i < p.length; i++) SL.push(SL[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); const mk = stops[ri].map(([bi, e, st, x]) => [SL[bi], e, st, x]);
    // a cross-section every two metres
    for (let i = 0; i < p.length; i++) for (const t of i < p.length - 1 ? [0, .5] : [0]) { const a = p[i], b = p[Math.min(i + 1, p.length - 1)], d0 = dirAt(p, i), d1 = dirAt(p, Math.min(i + 1, p.length - 1)), dx = lerp(d0[0], d1[0], t), dz = lerp(d0[1], d1[1], t), l = Math.hypot(dx, dz) || 1, s = { x: lerp(a[0], b[0], t), z: lerp(a[2], b[2], t), dx: dx / l, dz: dz / l, s: lerp(SL[i], SL[Math.min(i + 1, p.length - 1)], t), i: i + t }; s.y = XS.map(o => nearRoad(s.x - s.dz * o, s.z + s.dx * o, 20)?.h ?? lerp(a[1], b[1], t)); S.push(s); }
    S.forEach((s, i) => {
      const o = P.length / 3, A = S[Math.max(0, i - 1)], B = S[Math.min(S.length - 1, i + 1)], ds = (B.s - A.s) || 1; let j = 99, jd = 0; for (const [at, e, st, x] of mk) { const v = Math.abs(s.s - at) - st, side = Math.sign(s.s - at) || e; if (side === e && v < j) { j = v; jd = x ? -e : 0; } else if (Math.abs(s.s - at) < 1 && -st < j) { j = -st; } }
      XS.forEach((q, k) => { const sk = k === 0 || k === 6, g = (B.y[k] - A.y[k]) / ds, h = (s.y[5] - s.y[1]) / 12, nx = -s.dx * g + s.dz * h, nz = -s.dz * g - s.dx * h, l = Math.hypot(nx, 1, nz); P.push(s.x - s.dz * q, s.y[k] - (sk ? 1.1 : 0), s.z + s.dx * q); Q.push(nx / l, 1 / l, nz / l); UV.push(sk ? q * 1.02 : q, s.s); J.push(j, jd); if (i && k < 6) { const a = o - 7 + k, b = o + k; I.push(a, a + 1, b, a + 1, b + 1, b); } });
    });
    // lamps, one side then the other
    for (let i = 3; i < p.length - 1; i += 7) { const [dx, dz] = dirAt(p, i), e = (i / 7 | 0) % 2 ? 1 : -1, x = p[i][0] - dz * e * 5.2, z = p[i][2] + dx * e * 5.2; if (roadD(x, z) < 5 || nodes.some(n => n.r && Math.hypot(n.x - x, n.z - z) < 9.5)) continue; lamps.push([x, nearRoad(x, z).h - .05, z, Math.atan2(dz * e, -dx * e)]); }
    // piers under bridges
    for (let i = 2; i < p.length; i += 5) { const q = p[i], g = hAt(q[0], q[2]), [dx, dz] = dirAt(p, i), ry = Math.atan2(dx, dz); if (g < q[1] - 2.2) { part(q[0], g - 3, q[2], 8.5, q[1] - g + 1.9, 1.5, ry, 0xb8b2a6, 3); part(q[0], q[1] - 1.75, q[2], 12.2, .9, 1.9, ry, 0xc4beb2, 3); } }
    // barriers: one smooth ribbon that follows the grade, steel on a drop and concrete on a bridge
    for (const e of [-1, 1]) {
      const K = S.map(s => { const at = o => [s.x - s.dz * o * e, s.z + s.dx * o * e], y = s.y[e < 0 ? 1 : 5], [ax, az] = at(5.75), D = roadD(ax, az); s.r = [ax, y, az]; s.no = D < 5.45; s.br = y - hAt(ax, az) > 2.2; const [bx, bz] = at(12.5), [cx, cz] = at(16.5); return !s.no && (s.br || y - hAt(bx, bz) > 1.2 && y - hAt(cx, cz) > 2); });
      let lastOn = -99; for (let i = 0; i < K.length; i++) if (K[i]) { if (i - lastOn < 12) { let ok = true; for (let k = lastOn + 1; k < i; k++) if (S[k].no) ok = false; if (ok) for (let k = lastOn + 1; k < i; k++) K[k] = true; } lastOn = i; }
      for (let i = 0; i < K.length; i++) { if (!K[i]) continue; let j = i; while (j + 1 < K.length && K[j + 1]) j++; if (j - i >= 4) { const run_ = []; for (let k = Math.max(0, i - 1); k <= Math.min(K.length - 1, j + 1); k++) if (!S[k].no) run_.push({ ...S[k], p: S[k].r }); ribbon(run_, e, run_.filter(q => q.br).length > run_.length * .3); } i = j; }
    }
  });
  // [out, up] outline of each barrier, wound the same way
  function ribbon(L, e, conc) {
    if (L.length < 3) return; const F = conc ? [[-.24, -.3], [-.24, .1], [-.13, .34], [-.09, .84], [-.15, .86], [-.15, .99], [.15, .99], [.15, .86], [.09, .84], [.24, -.3]] : [[-.03, .42], [-.085, .47], [-.085, .52], [-.02, .58], [-.02, .62], [-.085, .68], [-.085, .73], [-.03, .78], [.0, .78], [.0, .42]], n = L.length, dy = k => conc ? 0 : -(k < 1 || k > n - 2 ? .85 : k < 2 || k > n - 3 ? .22 : 0), col_ = conc ? [.60, .585, .55] : [.60, .625, .64];
    const vert = (q, u, v, nx, ny, c, k) => { const ox = -q.dz * e, oz = q.dx * e; RP.push(q.p[0] + ox * u, q.p[1] + v + dy(k), q.p[2] + oz * u); RN.push(ox * nx, ny, oz * nx); RC.push(...c); return RP.length / 3 - 1; };
    for (let f = 0; f < F.length; f++) { const a = F[f], b = F[(f + 1) % F.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; L.forEach((q, k) => { const i = vert(q, a[0], a[1], nx, ny, col_, k); vert(q, b[0], b[1], nx, ny, col_, k); if (k) RI.push(i - 2, i - 1, i, i - 1, i + 1, i); }); }
    const box = (q, u, v0, v1, w, d, c) => { const o = RP.length / 3, ox = -q.dz * e, oz = q.dx * e; for (const [nx, ny, nz, C4_] of [[1, 0, 0, [[1, 0, -1], [1, 0, 1], [1, 1, 1], [1, 1, -1]]], [-1, 0, 0, [[-1, 0, 1], [-1, 0, -1], [-1, 1, -1], [-1, 1, 1]]], [0, 0, 1, [[1, 0, 1], [-1, 0, 1], [-1, 1, 1], [1, 1, 1]]], [0, 0, -1, [[-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1]]], [0, 1, 0, [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]]]) { const i = RP.length / 3; for (const [a, b, g] of C4_) { RP.push(q.p[0] + ox * (u + a * w) + q.dx * g * d, q.p[1] + (b ? v1 : v0), q.p[2] + oz * (u + a * w) + q.dz * g * d); RN.push(ox * nx + q.dx * nz, ny, oz * nx + q.dz * nz); RC.push(...c); } RI.push(i, i + 1, i + 2, i, i + 2, i + 3); } };
    L.forEach((q, k) => { if (!conc && k > 1 && k < n - 2) { box(q, .1, -.6, .74, .04, .055, [.46, .48, .49]); box(q, .03, .48, .72, .035, .05, [.40, .42, .43]); } if (conc && (k === 0 || k === n - 1)) box(q, 0, -.3, 1.12, .27, .3, [.64, .62, .585]);
      if (!k) return; const a = L[k - 1], hz = Math.hypot(q.p[0] - a.p[0], q.p[2] - a.p[2]) / 2 + .05, ry = Math.atan2(q.p[0] - a.p[0], q.p[2] - a.p[2]), top = Math.min(a.p[1] + dy(k - 1), q.p[1] + dy(k)) + (conc ? .97 : .76); if (top - Math.min(a.p[1], q.p[1]) > .3) roadParts.push({ solid: { k: 'box', x: (a.p[0] + q.p[0]) / 2, z: (a.p[2] + q.p[2]) / 2, c: Math.cos(ry), s: Math.sin(ry), hx: .14, hz, y0: Math.min(a.p[1], q.p[1]) - .4, y1: top } }); });
  }
  // junctions and turning circles: one patch each, cut to the rounded outline by the material
  for (const n of nodes) { if (!n.r) continue; const NA = 48, st = n.r > 10 ? 1.15 : .96, NR_ = Math.round(n.r / st), o = P.length / 3; for (let a = 0; a <= NR_; a++) for (let b = 0; b < (a ? NA : 1); b++) { const t = b / NA * 6.2832, R = a * st, x = n.x + Math.sin(t) * R, z = n.z + Math.cos(t) * R, h = (u, v) => nearRoad(u, v, 32)?.h ?? n.y, y = h(x, z), gx = h(x + .6, z) - h(x - .6, z), gz = h(x, z + .6) - h(x, z - .6), l = Math.hypot(gx / 1.2, 1, gz / 1.2), D = roadD(x, z); P.push(x, y - .012 - .7 * smooth(5.6, 7.4, D), z); Q.push(-gx / 1.2 / l, 1 / l, -gz / 1.2 / l); UV.push(0, 0); J.push(-9, 0); if (!a) continue; const at = (i, k) => i ? o + 1 + (i - 1) * NA + k % NA : o; if (a === 1) I1.push(o, at(1, b), at(1, b + 1)); else I1.push(at(a - 1, b), at(a, b), at(a, b + 1), at(a - 1, b), at(a, b + 1), at(a - 1, b + 1)); } }
  const geo = (m, A, idx, gr) => { m.geometry.dispose(); const g = new T.BufferGeometry(); for (const [k, v, n] of A) g.setAttribute(k, new T.Float32BufferAttribute(v, n)); g.setIndex(idx); if (gr) for (const q of gr) g.addGroup(...q); m.geometry = g; m.visible = idx.length > 0; };
  geo(roadMesh, [['position', P, 3], ['normal', Q, 3], ['uv', UV, 2], ['aJ', J, 2]], I.concat(I1), [[0, I.length, 0], [I.length, I1.length, 1]]); geo(railMesh, [['position', RP, 3], ['normal', RN, 3], ['color', RC, 3]], RI);
  lampsAll = lamps; trimLamps(); PCX.roadMap?.(); updateCars();
}
// street lamps: a tapered pole on a base, a curved arm and a lit head. The light itself comes from the light map
const LMAX = 700, lampMesh = new T.InstancedMesh(merge([{ g: new T.CylinderGeometry(.13, .19, .5, 12), c: 0x33393e, m: M4(0, .25, 0) }, { g: new T.CylinderGeometry(.055, .1, 5, 10), c: 0x3c4349, m: M4(0, 2.9, 0) }, { g: new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 5.3, 0), new T.Vector3(0, 5.95, .25), new T.Vector3(0, 5.92, 1.35)), 10, .045, 8), c: 0x3c4349 }, { g: new T.CylinderGeometry(.1, .16, .9, 4).rotateY(.785).rotateX(1.5708).scale(1.35, .62, 1), c: 0x2d3338, m: M4(0, 5.9, 1.6) }]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5 }), LMAX);
const bulbMesh = new T.InstancedMesh(new T.BoxGeometry(.24, .05, .62), new T.MeshBasicMaterial({ color: 0xffd9a0 }), LMAX);
for (const m of [lampMesh, bulbMesh]) { m.frustumCulled = false; m.count = 0; } lampMesh.castShadow = true;
function updateLamps() { const n = Math.min(LMAX, lamps.length); for (let i = 0; i < n; i++) { const [x, y, z, r] = lamps[i], fx = x + Math.sin(r) * 1.62, fz = z + Math.cos(r) * 1.62; lampMesh.setMatrixAt(i, M4(x, y, z, 1, 1, 1, 0, r)); bulbMesh.setMatrixAt(i, M4(fx, y + 5.82, fz, 1, 1, 1, 0, r)); } for (const m of [lampMesh, bulbMesh]) { m.count = n; m.instanceMatrix.needsUpdate = true; } PCX.litMap?.(); }
// traffic
const prof = (pts, w, c, bv = .05) => { const s = new T.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, w - bv * 2), bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(-Math.PI / 2); return { g, c }; };
const carGeo = new T.BoxGeometry(1.8, 1.4, 4.4);
const shinyMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .25, envMapIntensity: .9 });
const CMAX = 80, carMesh = new T.InstancedMesh(carGeo, shinyMat, CMAX); carMesh.castShadow = true;
const headMesh = new T.InstancedMesh(new T.BoxGeometry(1.6, .14, .06), new T.MeshBasicMaterial({ color: 0xfff2cf }), CMAX), tailMesh = new T.InstancedMesh(new T.BoxGeometry(1.6, .12, .06), new T.MeshBasicMaterial({ color: 0xe02818 }), CMAX);
for (const m of [carMesh, headMesh, tailMesh]) { m.frustumCulled = false; m.count = 0; } let cars = [];
const CARC = [0xa82a1f, 0xe9e9e4, 0x1f3f78, 0x2a2f34, 0x8f969b, 0x15181b, 0xb9bec2, 0x1f5a57, 0xd9a22c, 0x4a1f28];
// each car chases a point that runs ahead of it along its lane, keeps its distance, takes turns at junctions, and goes round anything left in the road
let roadN = []; const laneAt = (c, s, off = c.off) => { const p = W.roads[c.ri].p, L = p.length - 1, q = clamp(s, 0, L), k = Math.min(L - 1, q | 0), t = q - k, a = p[k], b = p[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, o = off * c.dir / l; return [lerp(a[0], b[0], t) - dz * o, lerp(a[2], b[2], t) + dx * o, Math.atan2(dx * c.dir, dz * c.dir), lerp(a[1], b[1], t)]; };
function putCar(c, ri, s, dir) { Object.assign(c, { ri, s, dir, off: 2, wait: 0, jam: 0, side: 0, v: c.top * .7, lost: 0, nd: null, by: null }); const q = laneAt(c, s); c.x = q[0]; c.z = q[1]; c.yaw = q[2]; c.y = q[3] + .06; c.pitch = 0; }
function updateCars() {
  const R = rng(7), c = new T.Color(); cars = []; roadN = W.roads.map(() => []); for (const n of nodes) { n.busy = null; n.bt = 0; for (const [ri, bi] of n.ends) if (!roadN[ri].some(q => q[0] === bi)) roadN[ri].push([bi, n]); }
  W.roads.forEach((r, ri) => { const L = r.p.length - 1; if (L < 8) return; const m = Math.ceil(L / 24); for (let k = 0; k < m && cars.length < CMAX; k++) { const t_ = R(), q = { top: 7 + R() * 4, hp: 8, st: 0, sw: 0, ty: t_ < .14 ? 0 : t_ < .40 ? 1 : t_ < .62 ? 2 : t_ < .76 ? 3 : t_ < .84 ? 4 : t_ < .93 ? 5 : 6 }; putCar(q, ri, (k + .2 + R() * .6) / m * L, R() < .5 ? 1 : -1); cars.push(q); } });
  cars.forEach((k, i) => { k.c = CARC[R() * CARC.length | 0]; carMesh.setColorAt(i, c.setHex(k.c)); }); for (const m of [carMesh, headMesh, tailMesh]) m.count = cars.length; busFleet(); if (carMesh.instanceColor) carMesh.instanceColor.needsUpdate = true;
}
// start again somewhere else, out of the way and out of sight
function moveOn(c) { if (me.bus && cars[me.bus.i] === c) { c.jam = c.lost = 0; return; } const L = W.roads.map((r, i) => i).filter(i => W.roads[i].p.length > 8); if (!L.length) return; for (let t = 0; t < 24; t++) { const ri = L[Math.random() * L.length | 0], s = 1 + Math.random() * (W.roads[ri].p.length - 3); c.dir = Math.random() < .5 ? 1 : -1; c.ri = ri; c.off = 2; const q = laneAt(c, s); if (t < 20 && (walking && Math.hypot(q[0] - me.x, q[1] - me.z) < 55 || cars.some(o => o !== c && !(o.dead > 0) && Math.hypot(o.x - q[0], o.z - q[1]) < 14))) continue; return putCar(c, ri, s, c.dir); } }
function turnAt(c, n) { const O = n ? n.ends.filter(q => !(q[0] === c.ri && q[2] === -c.dir) && W.roads[q[0]]) : []; if (!O.length) { c.dir = -c.dir; c.s = clamp(c.s, .5, W.roads[c.ri].p.length - 1.5); return; } const [ri, bi, e] = O[Math.random() * O.length | 0]; c.ri = ri; c.dir = e; c.s = clamp(bi + e * 1.4, .1, W.roads[ri].p.length - 1.1); }
function moveCars(dt) {
  carsBegin(); if (window.NET?.guest) return NET.moveCars(dt);
  for (const n of nodes) if (n.busy && (n.bt -= dt) < 0) n.busy = null; const foot = walking && !drv && !me.dead, B = walking ? (drv ? parked.concat(drv) : parked).filter(b => !flies(b.k) || !b.air && !b.fl) : []; if (window.NET) B.push(...NET.rides().filter(b => !flies(b.k))); const more_ = window.NET ? NET.walkers() : [];
  cars.forEach((c, i) => {
    if (!W.roads[c.ri]) return; if (c.dead > 0) { c.gone = 1; const h = M4(0, -99, 0, .001); carMesh.setMatrixAt(i, h); return; } if (c.gone) { c.gone = 0; c.hp = 8; moveOn(c); }
    // where to head for
    let q = laneAt(c, c.s); for (let k = 0; k < 14 && Math.hypot(q[0] - c.x, q[1] - c.z) < 5.6 + c.v * .22; k++) {
      const L = W.roads[c.ri].p.length - 1, a = c.s, b = a + c.dir * .22; c.s = b; const N_ = roadN[c.ri], n = N_ && N_.find(([bi]) => (bi - a) * (bi - b) <= 0 && bi !== a); if (b < .1 || b > L - .1) turnAt(c, n ? n[1] : nodes.find(m => { const e = W.roads[c.ri].p[b < 1 ? 0 : L]; return Math.hypot(m.x - e[0], m.z - e[2]) < 7; })); else if (n && n[1].arms.length > 2) turnAt(c, n[1]); q = laneAt(c, c.s); }
    c.side -= dt; c.off = lerp(c.off, c.side > 0 ? -1.9 : 2, 1 - Math.exp(-dt * 1.6)); const S_ = Math.sin(c.yaw), C_ = Math.cos(c.yaw); let da = Math.atan2(q[0] - c.x, q[1] - c.z) - c.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); let want = Math.abs(da) > 1.4 ? 3 : Math.abs(da) > .45 ? 4.6 : c.top, gap = 99, by = null;
    // what is in front
    for (let j = 0; j < cars.length; j++) { const o = cars[j]; if (o === c || o.dead > 0) continue; const x = o.x - c.x, z = o.z - c.z; if (x > 22 || x < -22 || z > 22 || z < -22 || Math.abs(o.y - c.y) > 3) continue; const a = x * S_ + z * C_, b = Math.abs(x * C_ - z * S_); if (a < .5 || a > 22 || b > 2) continue; const hd = Math.cos(o.yaw - c.yaw); if (hd < -.4 && b > .9 || o.by === c && j > i) continue; const g = a - (Math.abs(hd) > .7 ? 4.9 : 3.9) - (c.bus ? 3.2 : 0) - (o.bus && Math.abs(hd) > .7 ? 3.2 : 0); if (g < gap) { gap = g; by = o; } }
    if (foot && Math.abs(me.y - c.y) < 2.4) { const x = me.x - c.x, z = me.z - c.z, a = x * S_ + z * C_, b = Math.abs(x * C_ - z * S_); if (a > 0 && a < 16 && b < 1.5 && a - 3.6 < gap) { gap = a - 3.6; by = me; } }
    for (const w of more_) { if (Math.abs(w.y - c.y) > 2.4) continue; const x = w.x - c.x, z = w.z - c.z, a = x * S_ + z * C_, b = Math.abs(x * C_ - z * S_); if (a > 0 && a < 16 && b < 1.5 && a - 3.6 < gap) { gap = a - 3.6; by = w; } }
    for (const o of B) { const x = o.x - c.x, z = o.z - c.z; if (x * x + z * z > 400 || Math.abs(o.y - c.y) > 2.4) continue; const a = x * S_ + z * C_, b = Math.abs(x * C_ - z * S_), R = RIDE[o.k], hd = Math.abs(Math.cos(o.yaw - c.yaw)), l = lerp(R.w, R.d, hd) / 2, w = lerp(R.d, R.w, hd) / 2; if (a > 0 && a < 20 && b < w + 1 && a - l - 2.6 < gap) { gap = a - l - 2.6; by = o; } }
    c.by = by && by.top ? by : null; const block = by && !by.top;
    // one car at a time through a junction
    if (c.nd) { const x = c.nd.x - c.x, z = c.nd.z - c.z; if (c.nd.busy !== c) c.nd = null; else if (x * S_ + z * C_ < 0 && x * x + z * z > 90 || x * x + z * z > 400) { c.nd.busy = null; c.nd = null; } }
    else for (const [bi, n] of roadN[c.ri]) { if (n.arms.length < 3) continue; const x = n.x - c.x, z = n.z - c.z, d = Math.hypot(x, z); if (d > 19 || d < 7 || x * S_ + z * C_ < d * .6) continue; if (n.busy && n.busy !== c && !(n.busy.dead > 0)) { if (d - 9.5 < gap) { gap = d - 9.5; c.by = n.busy; } } else if (gap > 1.5) { n.busy = c; n.bt = 6; c.nd = n; } }
    if (c.bus) { gap -= gap < 98 && c.by !== c.nd?.busy && (!c.by || !c.by.top) ? 3 : 0; const g = busStop(c, dt); if (g < 99) want = g ? Math.min(want, Math.sqrt(5 * g)) : 0; } want = Math.min(want, gap < .6 ? 0 : Math.sqrt(7 * (gap - .5))); c.v = c.v < want ? Math.min(want, c.v + 3.6 * dt) : Math.max(want, c.v - 15 * dt);
    if (c.v < .4) { if (block) c.wait += dt; else c.jam += dt; } else { c.wait = Math.max(0, c.wait - dt); c.jam = Math.max(0, c.jam - dt * 3); }
    if (block && c.wait > 1.3 && c.side < 0) { c.side = 4.2; if (by === me && Math.random() < .6) honk(c); } if (block && c.side > 0 && c.v < 2.2 && gap > -1.5) { c.v = 2.2; } if (c.wait > 5) { c.wait = 0; c.side = 0; c.dir = -c.dir; } const near_ = walking && Math.hypot(c.x - me.x, c.z - me.z) < 45; if (c.jam > (near_ ? 14 : 6)) moveOn(c);
    c.yaw += clamp(da, -1, 1) * Math.min(1, dt * 6) * clamp(c.v / 2.5, 0, 1.4) * .8; const S2 = Math.sin(c.yaw), C2 = Math.cos(c.yaw); if (!(block && by === me && gap < .2)) { c.x += S2 * c.v * dt; c.z += C2 * c.v * dt; }
    const n = nearRoad(c.x, c.z, 10); if (n) { c.lost = 0; c.y = lerp(c.y, n.h + .06, 1 - Math.exp(-dt * 14)); const p = W.roads[n.ri].p, sl = (p[n.k + 1][1] - p[n.k][1]) / (Math.hypot(n.dx, n.dz) || 1), f = (n.dx * S2 + n.dz * C2) / (Math.hypot(n.dx, n.dz) || 1); c.pitch = lerp(c.pitch, -Math.atan(sl * f), 1 - Math.exp(-dt * 8)); } else if ((c.lost += dt) > 2) moveOn(c);
    const m = M4(c.x, c.y, c.z, 1, 1, 1, c.pitch, c.yaw); carMesh.setMatrixAt(i, m); c.sw += c.v * dt; c.st = lerp(c.st, clamp(da * 1.3, -.55, .55), 1 - Math.exp(-dt * 7)); c.bk = c.v < (c.pv ?? 0) - .03 || c.v < .25 ? .25 : (c.bk || 0) - dt; c.pv = c.v; drawCar(c.ty, m, c.c, c.sw, c.st, c.bk > 0);
  });
  for (const m of [carMesh, headMesh, tailMesh]) m.instanceMatrix.needsUpdate = true;
}
let honkT = 0; function honk(c) { const n = performance.now(), d = Math.hypot(c.x - me.x, c.z - me.z); if (n - honkT < 900 || d > 40) return; honkT = n; blip(392, .28, .07); blip(494, .28, .06); }
