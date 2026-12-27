// Kaleb's World PC: the graphics. Loaded before the game so its materials can be built the richer way.
"use strict";
{
const X = window.PCX = { turn: null, wet: 0, rain: 0, weather: 0, q: 1 };
const UP = { pcT: { value: null }, pcWet: { value: 0 }, pcRain: { value: 0 }, pcTime: { value: 0 }, pcOver: { value: 0 } }; X.u = UP;
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float tn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+vec2(1,1),P)),f.x),f.y);}
float fb(vec2 u,float P){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*tn(u*P,P);P*=2.;a*=.5;}return s;}
float vor(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=mod(i+g,P);vec2 o=vec2(h1(q),h1(q+17.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
`;
const PARS = 'uniform highp sampler2DArray pcT;uniform float pcWet,pcRain,pcTime;float pcR=0.;\n';

// ---------- surfaces, painted by the graphics card at start: bumps in red and green, shade in blue, roughness in alpha
const bricks = (nx, ny, gap) => `float row=floor(u.y*${ny}.);vec2 q=vec2(u.x*${nx}.+mod(row,2.)*.5,u.y*${ny}.);vec2 f=fract(q),b=vec2(mod(floor(q.x),${nx}.),row);id=h1(b+3.);float ex=min(f.x,1.-f.x)/${nx}.,ey=min(f.y,1.-f.y)/${ny}.;float m=smoothstep(${gap},${gap}*3.2,min(ex,ey)+(tn(u*96.,96.)-.5)*${gap});`;
const LAY = [
  ['h=.5+.22*(fb(u,14.)-.5)+.16*(tn(u*180.,180.)-.5);', 'c=.88+.24*fb(u,5.);r=.86;', 2.2],                                                                                                  // 0 plaster
  [bricks(8, 24, '.0016') + 'h=mix(.12+.08*fb(u,32.),.62+.14*id+.16*(fb(u+id,16.)-.5)+.1*(tn(u*256.,256.)-.5),m);', 'float m=smoothstep(.28,.45,h);c=mix(1.18,.72+.42*id+.22*(fb(u+id,8.)-.5),m);c*=mix(1.,.62,step(.9,id)*m);r=mix(.95,.76,m);', 7.],  // 1 brick
  ['float b=fract(u.y*10.);h=.25+.6*b*step(b,.95)+.05*(fb(vec2(u.x*.25,u.y),40.)-.5);', 'float b=fract(u.y*10.);c=(.86+.2*smoothstep(0.,.2,b))*(.92+.16*fb(u,6.));r=.7;', 3.],          // 2 siding
  ['vec2 f=min(u,1.-u);float j=min(f.x,f.y);h=.6+.16*(fb(u,9.)-.5)+.1*(tn(u*240.,240.)-.5)-.25*step(.8,tn(u*70.,70.));vec2 q=abs(fract(u*2.)-.5);h-=.4*smoothstep(.02,.012,length(q-.38));h=mix(.1,h,smoothstep(.003,.007,j));', 'c=.84+.32*fb(u,5.);c*=mix(.62,1.,smoothstep(.15,.4,h));r=.8;', 4.], // 3 concrete
  ['float row=floor(u.y*8.);vec2 f=vec2(fract(u.x*9.+mod(row,2.)*.5),fract(u.y*8.));id=h1(vec2(mod(floor(u.x*9.+mod(row,2.)*.5),9.),row)+2.);h=.2+.55*f.y+.2*sin(f.x*3.14159)+.08*id;h*=smoothstep(0.,.05,min(f.x,1.-f.x));', 'c=(.74+.3*h)*(.86+.3*id)*(.9+.2*fb(u,7.));r=.78;', 7.], // 4 roof tiles
  ['float b=floor(u.x*8.);vec2 f=vec2(fract(u.x*8.),u.y);id=h1(vec2(b,3.));float g=fb(vec2(u.x,u.y*.09+id),48.);h=.5+.35*(g-.5);h*=smoothstep(0.,.05,min(f.x,1.-f.x));', 'c=(.62+.6*h)*(.84+.32*id);c*=mix(.55,1.,smoothstep(.05,.3,h));r=.66;', 5.],      // 5 wood
  [bricks(2, 4, '.0042') + 'h=mix(.08,.6+.2*id+.34*(fb(u+id,9.)-.5)+.1*(tn(u*160.,160.)-.5),m);', 'float m=smoothstep(.2,.42,h);c=mix(.55,.78+.34*id+.3*(fb(u,10.)-.5),m);r=.85;', 8.],                    // 6 stone blocks
  ['float s=1.-vor(u,190.);h=.5+.30*(s-.5)+.12*(tn(u*400.,400.)-.5)+.15*(fb(u,6.)-.5);float k=vor(u+.05*fb(u,5.),4.);h-=.7*(1.-smoothstep(0.,.018,k))*smoothstep(.47,.6,fb(u+.3,3.));', 'c=.55+.75*fb(u,5.);c+=.55*smoothstep(.62,.8,h)*tn(u*150.,150.);r=.72+.2*tn(u*90.,90.);', 3.4], // 7 asphalt
  ['vec2 f=fract(u*2.);float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));id=h1(floor(u*2.)+2.);h=.55+.14*(tn(u*220.,220.)-.5)+.12*(fb(u,12.)-.5);float k=vor(u+.03*fb(u,8.),3.);h-=.25*(1.-smoothstep(0.,.022,k))*step(.6,id);h=mix(.05,h,smoothstep(.004,.018,j));', 'c=(.78+.4*fb(u,6.))*(.88+.22*id);c*=mix(.45,1.,smoothstep(.1,.4,h));c*=1.-.35*smoothstep(.70,.76,tn(u*26.+4.,26.));r=.72+.2*fb(u,9.);', 5.], // 8 pavement
  ['h=.3+.5*fb(vec2(u.x,u.y),22.)+.4*(tn(u*190.,190.)-.5)+.25*(tn(u*90.,90.)-.5);', 'c=.5+.95*h*(.75+.5*fb(u,5.));r=.95;', 5.],                                                                        // 9 grass
  ['float k=vor(u+.12*fb(u,6.),6.),k2=vor(u+.05*fb(u,9.),17.);h=.35+.55*fb(u,7.)+.12*(tn(u*120.,120.)-.5);h-=.35*(1.-smoothstep(0.,.09,k))+.14*(1.-smoothstep(0.,.07,k2));', 'c=.45+.95*h;r=.9;', 9.],    // 10 rock
  ['h=.5+.3*sin((u.y+.05*fb(u,4.))*6.2832*14.)*(.4+.6*fb(u,3.))+.2*(tn(u*300.,300.)-.5);', 'c=.88+.24*h;r=.95;', 2.4]];                                                                                 // 11 sand
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fsQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene().add(fsQ), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsQ.frustumCulled = false;
const FS = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const blit = (m, rt) => { fsQ.material = m; R3.setRenderTarget(rt); R3.render(fsS, fsC); };
function paintSurfaces(n) {
  const mk = t => new T.WebGLRenderTarget(n, n, { type: t, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }), H = mk(T.HalfFloatType), O = mk(T.UnsignedByteType), all = new Uint8Array(n * n * 4 * LAY.length), one = new Uint8Array(n * n * 4);
  LAY.forEach(([h, look, b], i) => {
    const a = FS(`varying vec2 v;${NOISE}void main(){vec2 u=v;float h=0.,id=0.;${h}gl_FragColor=vec4(h,id,0.,1.);}`, {}), k = (b * n / 1024 * 1.6).toFixed(3), c = FS(`varying vec2 v;uniform sampler2D t;${NOISE}void main(){vec2 u=v;float h=texture2D(t,u).r,id=texture2D(t,u).g,r=.8,c=1.;${look}float e=1./${n}.;float x=texture2D(t,v+vec2(e,0)).r-texture2D(t,v-vec2(e,0)).r,y=texture2D(t,v+vec2(0,e)).r-texture2D(t,v-vec2(0,e)).r;vec3 q=normalize(vec3(-x*${k},-y*${k},1.));gl_FragColor=vec4(q.xy*.5+.5,clamp(c*.5,0.,1.),r);}`, { t: { value: H.texture } });
    blit(a, H); blit(c, O); R3.readRenderTargetPixels(O, 0, 0, n, n, one); all.set(one, i * n * n * 4); a.dispose(); c.dispose();
  }); R3.setRenderTarget(null); H.dispose(); O.dispose();
  const t = new T.DataArrayTexture(all, n, n, LAY.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R3.capabilities.getMaxAnisotropy()); t.needsUpdate = true; UP.pcT.value = t;
}
const BUMP = `vec3 pcBump(vec3 N,vec3 P,vec2 q,vec2 t,float k){vec3 a=dFdx(P),b=dFdy(P);vec2 c=dFdx(q),d=dFdy(q);vec3 e=cross(b,N),f=cross(N,a);vec3 X=e*c.x+f*d.x,Y=e*c.y+f*d.y;float s=max(dot(X,X),dot(Y,Y));if(s<1e-14)return N;s=inversesqrt(s);vec2 m=(t*2.-1.)*k;return normalize((X*m.x+Y*m.y)*s+N);}
`;
const link = s => { Object.assign(s.uniforms, UP); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=clamp(1.-pcR,0.,1.);'); };

// ---------- buildings
X.part = (s, glass) => {
  s.uniforms.pcT = UP.pcT; s.uniforms.pcWet = UP.pcWet; s.uniforms.pcRain = UP.pcRain; s.uniforms.pcTime = UP.pcTime;
  s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS + BUMP + ROOM); if (!glass) link(s);
};
const ROOM = `vec3 pcRoom(vec2 p,vec2 sz,vec3 rd,float h,float lit,vec3 day){
  float D=2.6+2.2*fract(h*37.);rd.z=max(rd.z,.02);rd.xy=mix(rd.xy,sign(rd.xy)*1e-3,vec2(lessThan(abs(rd.xy),vec2(1e-3))));
  float tx=((rd.x>0.?sz.x:0.)-p.x)/rd.x,ty=((rd.y>0.?sz.y:0.)-p.y)/rd.y,tz=D/rd.z,t=min(tz,min(tx,ty));vec3 q=vec3(p,0.)+rd*t;
  vec3 wl=mix(vec3(.62,.55,.45),vec3(.42,.50,.55),fract(h*71.));wl=mix(wl,vec3(.6,.42,.36),step(.8,fract(h*13.)));vec3 c;
  if(t==tz){c=wl;vec2 e=abs(q.xy/sz-vec2(.3+.4*fract(h*5.),.6));if(e.x<.14&&e.y<.13)c=mix(vec3(.08),.35+.3*cos(h*40.+vec3(0.,2.,4.)+q.x*3.),step(e.x,.125)*step(e.y,.11));
    if(fract(h*19.)>.45&&q.y<sz.y*.34&&abs(q.x-sz.x*.5)<sz.x*.34)c=mix(vec3(.30,.18,.12),vec3(.16,.22,.32),step(.5,fract(h*23.)))*(.6+.5*smoothstep(0.,sz.y*.3,q.y));}
  else if(t==tx)c=wl*.72;else if(rd.y>0.){c=vec3(.72);vec2 g=abs(vec2(q.x/sz.x-.5,q.z/D-.5));c+=vec3(2.4,2.,1.5)*lit*step(g.x,.18)*step(g.y,.12);}
  else c=vec3(.26,.17,.11)*(.75+.25*step(.5,fract(q.x*3.)));
  vec3 w=mix(vec3(1.,.66,.36),vec3(.95,.90,.80),step(.6,fract(h*29.)));float fall=1.15/(1.+.10*dot(q-vec3(sz*vec2(.5,.9),D*.5),q-vec3(sz*vec2(.5,.9),D*.5)));
  vec3 L=w*lit*fall*1.5+day*(.34*exp(-q.z*.55)+.05);
  float cu=min(p.x,sz.x-p.x),cw=sz.x*(.07+.14*fract(h*47.));if(cu<cw&&fract(h*53.)>.3){c=mix(vec3(.75,.70,.62),vec3(.5,.42,.40),fract(h*59.))*(.75+.25*sin(cu*46.));L=w*lit*.9+day*.42;}
  if(fract(h*61.)>.84&&p.y>sz.y*(.25+.5*fract(h*67.))){c=vec3(.80,.77,.70)*(.86+.14*step(.5,fract(p.y*14.)));L=w*lit*.75+day*.5;}
  return c*L;}
`;
X.facade = F => {
  const rep = (a, b) => { if (!F.includes(a)) console.warn('graphics patch missed:', a.slice(0, 60)); F = F.replace(a, b); };
  rep('vec3 em=vec3(0.);', 'vec3 em=vec3(0.);float pGl=0.;');
  // painted patterns are replaced by the textured surfaces
  rep('if(mt==0.) w*=mix(.93,1.07,nz.r)*mix(.97,1.03,nf.g);', 'if(mt<=3.||mt==5.||mt==10.) w*=mix(.88,1.08,nz.r);');
  rep('else if(roofy){ float s=(abs(n.x)>.4?vLP.x:vLP.z);', 'else if(roofy){ w*=mix(.84,1.12,nz.r); } else if(mt==-9.){ float s=(abs(n.x)>.4?vLP.x:vLP.z);');
  // rooms behind the far windows, and real reflections on their glass
  rep("w*=1.-a; em+=a*(gl*mix(1.,.5,night)+on*night*mix(vec3(1.,.62,.28),vec3(.95,.86,.7),fract(h*17.))*(.35+.75*fract(h*9.)));", `
        vec3 day=((hor*.7+top*.3)*(1.-night*.8)+sunCol*.25*(1.-night))*.62;
        vec3 rl=vec3(dot(V,vec3(tu.x,0.,tu.y)),V.y,-dot(V,NN)); float lit=step(.52,h)*night;
        vec3 rm=pcRoom(vec2(f.x+cw*.5,f.y),vec2(cw,fh-.12),rl,h,lit,day); rm=mix(rm,mix(day*.16,vec3(.95,.62,.34)*.62,on*night),far);
        vec3 Rr=normalize(R+(vec3(fract(h*83.),fract(h*89.),fract(h*97.))-.5)*.035); vec3 er=sk;
#ifdef ENVMAP_TYPE_CUBE_UV
        er=textureCubeUV(envMap,Rr,.06).rgb;
#endif
        float Fr=.05+.95*pow(1.-max(dot(-V,NN),0.),4.6); if(bw==2.) Fr=mix(.17,1.,Fr); er*=mix(vec3(1.),bw==2.?w*1.1+.25:vec3(1.),.5); rm*=bw==2.?mix(vec3(.60),w*1.5,.4):vec3(1.);
        w*=1.-a; pGl=a*Fr; em+=a*(mix(rm,er,Fr)+sunCol*pow(max(dot(Rr,normalize(sun)),0.),900.)*9.*(1.-night));`);
  rep('  if(side&&vSc.y>1.8) w*=mix(.66,1.,smoothstep(-.1,1.3,v))', `  { float L=-1.,sc=.5,k=1.; vec2 q=side?vec2(u,v):vW.xz;
    if(win>0.&&win!=9.&&win!=10.&&n.y>.5){ L=3.; sc=.33; } else if(roofy){ float s=(abs(n.x)>.4?vLP.x:vLP.z),s2=(abs(n.x)>.4?vLP.z:vLP.x); q=vec2(s2,s*-sign(abs(n.x)>.4?n.x:n.z)); L=4.; sc=.37; }
    else if(mt==0.) L=0.; else if(mt==1.) L=1.; else if(mt==2.) L=2.; else if(mt==3.){ L=3.; sc=.333; } else if(mt==5.){ L=5.; sc=.568; } else if(mt==6.){ L=9.; sc=.4; } else if(mt==10.){ L=6.; sc=.4545; }
    if(inner||mt==12.||mt==13.) k=.25; float dirt=fract(nz.r+nz.b*.5);
    if(L>=0.){ vec4 tx=texture(pcT,vec3(q*sc,L)); w*=mix(1.,tx.b*2.,inner?.25:.92); vec3 N=pcBump(normalize(vWN),vW,q*sc,tx.rg,1.15*k*(1.-pGl)); normal=normalize((viewMatrix*vec4(N,0.)).xyz); roughnessFactor=tx.a; }
    if(mt==13.) roughnessFactor=.42;
    if(!inner&&side&&vSc.y>2.5&&mt!=8.&&mt!=12.){ float st=texture2D(tN,vec2(u*.32+seed,v*.035)).g; w*=mix(1.,mix(.70,1.06,st),.65*smoothstep(0.,2.5,vSc.y)); w=mix(w,w*vec3(.72,.68,.60),(1.-smoothstep(0.,1.1+nf.r,v))*.55); }
    if(!inner&&n.y>.5&&(roofy||win>0.)){ w*=1.-.35*pcWet; roughnessFactor=mix(roughnessFactor,.22,pcWet*.85); } else if(!inner&&side) roughnessFactor=mix(roughnessFactor,roughnessFactor*.72,pcWet);
    roughnessFactor=mix(roughnessFactor,.05,clamp(pGl*3.,0.,1.)); pcR=max(pcR,pGl*.85); }
  if(side&&vSc.y>1.8) w*=mix(.80,1.,smoothstep(-.1,1.3,v))`);
  rep('(.05+night*.32)', '(.04+night*.30)'); rep('vec3 sk=R.y>0.?mix(hor,top,pow(R.y,.6)):hor*.35; float h=', 'vec3 sk=mix(hor*.42,mix(hor,top,pow(max(R.y,0.),.6)),smoothstep(-.16,.10,R.y)); float h='); rep('vec3 g=sk*(inner?.35:.9)', 'vec3 g=sk*(inner?.25:.62)'); return F;
};

// ---------- land
X.ground = s => {
  link(s); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS + BUMP).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 N=inverseTransformDirection(normal,viewMatrix); vec3 q=diffuseColor.rgb; float gr=clamp((q.g-max(q.r,q.b))*9.,0.,1.),lum=dot(q,vec3(.3,.6,.1)),snow=smoothstep(.62,.8,min(q.r,q.b)); float st=smoothstep(.80,.62,N.y);
    float ds=length(vViewPosition); vec2 p=vW.xz; vec4 g1=texture(pcT,vec3(p*.42,9.)),g2=texture(pcT,vec3(p.yx*.083+.3,9.)); vec4 g=mix(g1,g2,smoothstep(12.,70.,ds)*.7+.15);
    vec2 rp=abs(N.x)>abs(N.z)?vW.zy:vW.xy; vec4 r1=texture(pcT,vec3(rp*.16,10.)),r2=texture(pcT,vec3(rp*.035+.4,10.)); vec4 rk=vec4(mix(r1.rg,r2.rg,.5),r1.b*.5+r2.b*.5,.9); vec4 sd=texture(pcT,vec3(p*.3,11.));
    vec4 fl=mix(sd,g,gr); vec2 uv=st>.5?rp*.16:p*.42; vec4 tx=mix(fl,rk,st); tx=mix(tx,vec4(.5,.5,.5,.6),snow*(1.-st));
    diffuseColor.rgb*=mix(1.,tx.b*2.,mix(.85,1.,st)); diffuseColor.rgb*=mix(vec3(1.),vec3(.92,.80,.80),gr*(1.-st));
    vec3 B=pcBump(N,vW,uv,tx.rg,mix(.8,1.7,st)*smoothstep(420.,30.,ds)); normal=normalize((viewMatrix*vec4(B,0.)).xyz); roughnessFactor=mix(tx.a,.62,pcWet*.6); diffuseColor.rgb*=1.-.32*pcWet*(1.-snow); }`);
};
X.needles = () => { const R = rng(12), out = []; for (const [r, y, n, k] of [[2.15, 1.75, 30, 0x2a5233], [1.9, 2.9, 26, 0x2f5c39], [1.55, 4.05, 22, 0x376a41], [1.2, 5.2, 18, 0x3f7648], [.8, 6.3, 13, 0x4a8350]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .3, g = new T.PlaneGeometry(1.15, .8), d = [Math.sin(a), Math.cos(a)], q = r * (.72 + R() * .3); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-.9 + R() * .5, a, R() * 1.2 - .6, 'YXZ'))); g.translate(d[0] * q, y + R() * .5 - (q - r * .7) * .3, d[1] * q); const N0 = g.attributes.normal; for (let j = 0; j < 4; j++) N0.setXYZ(j, d[0] * .75, .62, d[1] * .75); out.push({ g, c: k, t: 1 }); } return out; };

// ---------- roads: asphalt, paint, paving, puddles
X.road = (i, map) => {
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -i * 2, polygonOffsetUnits: -i * 4 });
  m.onBeforeCompile = s => { link(s); s.uniforms.tN = U.tN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nvarying vec3 vW;uniform sampler2D tN;\n' + PARS + BUMP + NOISE + `vec2 drops(vec2 p){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*7.),t=fract(pcTime*.8+r);vec2 d=f-(vec2(h1(i+2.),h1(i+5.))-.5)*.5;float l=length(d);o+=d/max(l,.01)*sin((l-t*.42)*58.)*smoothstep(.075,0.,abs(l-t*.42))*(1.-t);p=p*1.31+4.7;}return o;}\n`)
      .replace('#include <map_fragment>', '').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float x=(vMapUv.x-.5)*12.,ax=abs(x),v=fract(vMapUv.y); vec2 p=vW.xz; float ds=length(vW-cameraPosition); float wk=smoothstep(4.12,4.16,ax); float side=step(5.9,ax);
        vec4 a=texture(pcT,vec3(p*.25,7.)),a2=texture(pcT,vec3(p.yx*.061,7.)),b=texture(pcT,vec3(p*.3333,8.)); a.b=mix(a.b,a2.b,.35);
        vec3 as=vec3(.072,.074,.079)*a.b*2.; float trk=exp(-pow((ax-1.15)*2.6,2.))+exp(-pow((ax-2.75)*2.6,2.)); as*=1.-.20*trk*${i ? '0.' : '1.'}; vec3 pv=vec3(.34,.325,.30)*b.b*2.;
        float wear=smoothstep(.20,.50,.6*tn(p*.7,9999.)+.4*tn(p*9.,9999.)),ln=0.; ${i === 3 ? 'ln=1.;' : i ? '' : 'ln=smoothstep(.085,.065,ax)*step(.39,v)*step(v,.86); ln=max(ln,smoothstep(.06,.045,abs(ax-3.55)));'}
        as=mix(as,vec3(.62,.60,.54),ln*wear*.85); vec3 c=mix(as,pv,wk); float kb=smoothstep(.17,.13,abs(ax-4.02))*${i ? '0.' : '1.'}; c=mix(c,vec3(.42,.41,.38)*b.b*1.9,kb); c*=1.-.55*smoothstep(.10,0.,abs(ax-3.86))*${i ? '0.' : '1.'}; c=mix(c,c*.5,side);
        float gut=smoothstep(2.6,3.8,ax)*(1.-wk)*.17,n=.50*tn(p*.075+40.,9999.)+.27*tn(p*.17+71.,9999.)+.15*tn(p*.41+23.,9999.)+.08*tn(p*1.1,9999.); float pud=smoothstep(.525,.60,n+gut-.05*wk+(tn(p*3.,9999.)-.5)*.03)*smoothstep(.12,.75,pcWet);
        float rr=mix(a.a,b.a,wk); rr=mix(rr,mix(.36,.46,wk)+.10*smoothstep(8.,45.,ds),pcWet); rr=mix(rr,.035,pud); c*=mix(1.,mix(.60,.36,pud),pcWet); diffuseColor.rgb=c; roughnessFactor=rr;
        vec4 tx=mix(a,b,max(wk,kb)); vec2 uv=wk>.5?p*.3333:p*.25; vec3 N=pcBump(vec3(0.,1.,0.),vW,uv,tx.rg,1.1*smoothstep(130.,12.,ds)*(1.-pcWet*mix(.45,.93,smoothstep(3.,24.,ds)))); vec2 rp=drops(p*1.7)*pcRain*smoothstep(26.,5.,ds);
        N=normalize(mix(N,vec3(rp.x*.2,1.,rp.y*.2),pud*.97)); if(gl_FrontFacing) normal=normalize((viewMatrix*vec4(N,0.)).xyz); pcR=pcWet*mix(mix(.34,.24,wk),.96,pud); if(!gl_FrontFacing) pcR=0.; }`); };
  m.customProgramCacheKey = () => 'pcroad' + i; return m;
};

// ---------- quality
X.LV = { low: { n: 'Low', px: .8, sh: 2048, aa: 2, ssr: 0, half: 2, grass: 55, lights: 3, tex: 512 }, std: { n: 'Standard', px: 1, sh: 4096, aa: 4, ssr: 34, half: 2, grass: 100, lights: 6, tex: 1024 }, ultra: { n: 'Ultra', px: 1, sh: 8192, aa: 4, ssr: 60, half: 1, grass: 140, lights: 12, tex: 1024 } };
X.gpu = ''; X.pick = () => { try { const g = R3.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); X.gpu = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch { } const s = X.gpu; if (/swiftshader|llvmpipe|basic render/i.test(s)) return 'low'; if (/RTX\s?(3080|3090|40[789]0|50[6789]0|5090)|RTX\s?4070|RX\s?(68|69|78|79|90)\d\d/i.test(s)) return 'ultra'; if (/GTX\s?(10[678]0|16\d0)|RTX|RX\s?\d{4}|Arc|Apple M[1-9]/i.test(s)) return 'std'; return /intel|UHD|Iris|Vega|Radeon\(TM\) Graphics/i.test(s) ? 'low' : 'std'; };

// ---------- after the picture: contact shadow, reflections, sun rays, glow, film
let A, B, D2 = [], AO, AB, SR, GR, W1 = 0, H1 = 0, scale = 1, slow = 0, fr = 0; const HT = THREE.HalfFloatType, v2 = () => ({ value: new THREE.Vector2() });
const P0 = { tA: { value: null }, tD: { value: null }, iP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, iV: { value: new THREE.Matrix4() }, px: v2(), t: { value: 0 }, R: { value: 1 }, rain: UP.pcRain };
const POS = `varying vec2 v;uniform sampler2D tA,tD;uniform mat4 iP,P,iV;uniform vec2 px;uniform float t,R,rain;
vec3 at(vec2 u){vec2 f=clamp(floor(u/px+.25),vec2(0.),floor(1./px-.5));u=(f+.5)*px;vec4 p=iP*vec4(vec3(u,texelFetch(tD,ivec2(f),0).r)*2.-1.,1.);return p.xyz/p.w;}
vec3 nor(vec2 u,vec3 c){vec3 l=c-at(u-vec2(px.x,0)),r=at(u+vec2(px.x,0))-c,d=c-at(u-vec2(0,px.y)),e=at(u+vec2(0,px.y))-c;return normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(e.z)?d:e));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const aoM = FS(POS + `void main(){float z=texture2D(tD,v).r;if(z>=1.){gl_FragColor=vec4(1.,9999.,0.,1.);return;}vec3 p=at(v),n=nor(v,p);float a=ign(gl_FragCoord.xy)*6.283,o=0.,rr=R*(1.+max(0.,-p.z-14.)*.03);vec2 s=vec2(P[0][0],P[1][1])*.5*rr/-p.z;s=min(s,vec2(.18));
  for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,r=k*k*.85+.04;a+=2.39996;vec2 u=v+vec2(cos(a),sin(a))*s*r;vec3 d=at(u)-p;float l=dot(d,d);o+=max(0.,dot(d,n)-.012+p.z*.0012)/(l+.02*rr)*smoothstep(rr*rr*2.4,0.,l);}
  gl_FragColor=vec4(clamp(1.-o*rr*.135,.12,1.),-p.z,0.,1.);}`, P0);
const abM = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 d;void main(){vec2 c=texture2D(tS,v).rg;float s=c.r,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec2 q=texture2D(tS,v+d*float(i)).rg;float k=exp(-float(i*i)*.09)*step(abs(q.g-c.g),.03*c.g+.12);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}', { tS: { value: null }, d: v2() });
let srM; const mkSSR = n => FS(POS + `void main(){float m=1.-texture2D(tA,v).a;float z=texture2D(tD,v).r;if(m<.02||z>=1.){gl_FragColor=vec4(0.);return;}vec3 p=at(v),n=nor(v,p),V=normalize(p);vec3 wn=(iV*vec4(n,0.)).xyz,wp=(iV*vec4(p,1.)).xyz;
  if(wn.y>.9){float q=.010*(1.+rain)*smoothstep(60.,6.,-p.z);n=normalize(n+(vec4(sin(wp.x*7.+t*2.)*q,0.,cos(wp.z*6.-t*1.7)*q,0.)*iV).xyz);}
  float F=pow(1.-max(dot(-V,n),0.),5.);vec3 r=reflect(V,n);float j=ign(gl_FragCoord.xy+fract(t)*0.);r=normalize(r+(vec3(j,fract(j*7.3),fract(j*3.7))-.5)*.055*(1.-m));
  p+=n*(.015-p.z*.004);float st=max(.12,-p.z*.012),l=st*(.4+j),hit=0.;vec2 u;vec3 q;
  for(int i=0;i<${n};i++){q=p+r*l;if(q.z>-.1)break;vec4 c=P*vec4(q,1.);u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float d=at(u).z-q.z,bi=.015+.0005*q.z*q.z;if(d>bi&&d<st*2.2+.25+bi){float a=l-st,b=l;for(int k=0;k<5;k++){float h=(a+b)*.5;q=p+r*h;c=P*vec4(q,1.);u=c.xy/c.w*.5+.5;if(at(u).z>q.z+bi)b=h;else a=h;}hit=1.;break;}st*=${n > 50 ? '1.075' : '1.12'};l+=st;}
  vec2 e=smoothstep(vec2(0.),vec2(.09),u)*smoothstep(vec2(0.),vec2(.09),1.-u);float k=hit*e.x*e.y*m*(.30*m+(1.-.30*m)*F);vec3 c=min(texture2D(tA,u).rgb,vec3(14.));gl_FragColor=vec4(c*k,k);}`, P0);
const grM = FS('varying vec2 v;uniform sampler2D tA,tD;uniform vec2 s;uniform float k;void main(){vec2 d=(s-v)/22.,u=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<22;i++){if(textureLod(tD,u,0.).r>=1.)c+=min(textureLod(tA,u,0.).rgb,vec3(5.))*w;w*=.94;u+=d;}gl_FragColor=vec4(c/22.*k,1.);}', { tA: P0.tA, tD: P0.tD, s: v2(), k: { value: 0 } });
const coM = FS(`varying vec2 v;uniform sampler2D tA,tO,tR,tG;uniform vec2 px;uniform float on;void main(){vec4 a=texture2D(tA,v);vec2 o=texture2D(tO,v).rg;float ao=mix(o.r,1.,smoothstep(90.,420.,o.g));vec3 c=a.rgb*mix(vec3(1.),vec3(ao)+(1.-ao)*vec3(.10,.07,.05)*a.rgb,.92);
  if(on>.5){float m=1.-a.a;if(m>.02){vec4 r=vec4(0.);float w=0.,b=(1.-m)*3.2+.35;for(int i=-3;i<=3;i++){float k=1.-abs(float(i))*.22;r+=texture2D(tR,v+vec2(mod(float(i),2.)*.5,float(i))*px*b)*k;w+=k;}r/=w;c=c*(1.-r.a)+r.rgb;}}
  gl_FragColor=vec4(c+texture2D(tG,v).rgb,1.);}`, { tA: P0.tA, tO: { value: null }, tR: { value: null }, tG: { value: null }, px: P0.px, on: { value: 1 } });
const down = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 e;uniform float k;void main(){vec3 c=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=min(texture2D(tS,v+vec2(x,y)*e).rgb,vec3(30.));float g=(2.-abs(float(x)))*(2.-abs(float(y)));if(k>.5)g/=1.+max(s.r,max(s.g,s.b));c+=s*g;w+=g;}c/=w;if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,3.,l);}gl_FragColor=vec4(c,1.);}', { tS: { value: null }, e: v2(), k: { value: 0 } });
const upM = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 e;void main(){vec3 c=texture2D(tS,v).rgb*4.;c+=(texture2D(tS,v+vec2(e.x,0)).rgb+texture2D(tS,v-vec2(e.x,0)).rgb+texture2D(tS,v+vec2(0,e.y)).rgb+texture2D(tS,v-vec2(0,e.y)).rgb)*2.;c+=texture2D(tS,v+e).rgb+texture2D(tS,v-e).rgb+texture2D(tS,v+vec2(e.x,-e.y)).rgb+texture2D(tS,v+vec2(-e.x,e.y)).rgb;gl_FragColor=vec4(c/16.*1.05,1.);}', { tS: { value: null }, e: v2() }); upM.blending = THREE.AdditiveBlending; upM.transparent = true;
const film = FS(`varying vec2 v;uniform sampler2D tS,tB;uniform float t,ex,ni,hurt;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 q=v-.5;float r=dot(q,q);vec3 c=vec3(texture2D(tS,v+q*r*.004).r,texture2D(tS,v).g,texture2D(tS,v-q*r*.004).b);c+=texture2D(tB,v).rgb*mix(.07,.15,ni);c*=ex*mix(1.,.66,smoothstep(.16,.62,r));c=aces(c/.6);
  c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.16);c=mix(c,c*vec3(.94,.99,1.07)+vec3(0.,.003,.012),(1.-l)*.45*ni);c+=(h1(v*vec2(913.,717.)+fract(t*3.1))-.5)*.018;gl_FragColor=vec4(c,1.);}`, { tS: { value: null }, tB: { value: null }, t: { value: 0 }, ex: { value: 1 }, ni: { value: 0 } });
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: HT, depthBuffer: false, ...o });
X.size = () => {
  if (!X.L || !W0) return; const L = X.L, dpr = Math.min(devicePixelRatio || 1, 2); PR = dpr * L.px * scale; R3.setPixelRatio(PR); R3.setSize(W0, H0, false); W1 = Math.max(2, W0 * PR | 0); H1 = Math.max(2, H0 * PR | 0); for (const q of [A, B, AO, AB, SR, GR, ...D2]) q?.dispose(); A?.depthTexture?.dispose();
  A = rt(W1, H1, { depthBuffer: true, samples: L.aa }); A.depthTexture = new T.DepthTexture(W1, H1, T.UnsignedIntType); B = rt(W1, H1, { depthBuffer: true, samples: L.aa }); const h = L.half; AO = rt(W1 / h, H1 / h); AB = rt(W1 / h, H1 / h); SR = rt(W1 / h, H1 / h); GR = rt(W1 / 4, H1 / 4); D2 = []; for (let i = 1; i <= 6; i++) D2.push(rt(W1 / 2 ** i, H1 / 2 ** i));
  P0.tA.value = A.texture; P0.tD.value = A.depthTexture; P0.px.value.set(1 / W1, 1 / H1); coM.uniforms.tO.value = AO.texture; coM.uniforms.tR.value = SR.texture; coM.uniforms.tG.value = GR.texture; film.uniforms.tS.value = B.texture; film.uniforms.tB.value = D2[0].texture;
};
const sp = new THREE.Vector3(); X.render = (dt, real) => {
  if (!A) return; const L = X.L, t = U.time.value, n = U.night.value; P0.t.value = film.uniforms.t.value = UP.pcTime.value = t; P0.iP.value.copy(cam.projectionMatrixInverse); P0.P.value.copy(cam.projectionMatrix); P0.iV.value.copy(cam.matrixWorld); P0.R.value = walking ? 1.1 : clamp(view.dist * .02, 1.1, 5);
  R3.setRenderTarget(A); R3.clear(); R3.render(scene, cam);
  blit(aoM, AO); abM.uniforms.tS.value = AO.texture; abM.uniforms.d.value.set(1 / AO.width, 0); blit(abM, AB); abM.uniforms.tS.value = AB.texture; abM.uniforms.d.value.set(0, 1 / AO.height); blit(abM, AO);
  coM.uniforms.on.value = L.ssr ? 1 : 0; if (L.ssr) blit(srM, SR);
  sp.copy(U.sun.value).multiplyScalar(1000).add(cam.position).project(cam); const vis = sp.z < 1 ? 1 - smooth(.9, 1.7, Math.max(Math.abs(sp.x), Math.abs(sp.y))) : 0; grM.uniforms.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); grM.uniforms.k.value = vis * (.10 + .30 * clamp(1 - U.sun.value.y * 2, 0, 1)) * (1 - n * .75) * (1 - UP.pcOver.value); blit(grM, GR);
  blit(coM, B); if (typeof drawGun === 'function') { R3.setRenderTarget(B); drawGun(dt); }
  let s = B; D2.forEach((b, i) => { down.uniforms.tS.value = s.texture; down.uniforms.e.value.set(1 / s.width, 1 / s.height); down.uniforms.k.value = i ? 0 : 1; blit(down, b); s = b; }); const ac = R3.autoClear; R3.autoClear = false; for (let i = D2.length - 1; i > 0; i--) { upM.uniforms.tS.value = D2[i].texture; upM.uniforms.e.value.set(1 / D2[i].width, 1 / D2[i].height); blit(upM, D2[i - 1]); } R3.autoClear = ac;
  film.uniforms.ni.value = n; film.uniforms.ex.value = lerp(1, 1.12, n); blit(film, null);
  // keep it smooth: ease the resolution down if the card is struggling, and back up when it isn't
  if (real > 0 && real < 200 && booted) { slow = slow ? slow * .97 + real * .03 : real; X.fps = 1000 / slow; if (++fr > 200) { if (slow > 21 && scale > .55) { scale = Math.max(.55, scale * .88); fr = 0; X.size(); } else if (slow < 12.5 && scale < 1 && X.auto !== false && fr > 900) { scale = Math.min(1, scale * 1.08); fr = 0; X.size(); } } }
};

// ---------- lamps, headlights and muzzle flash that really light things
const PL = []; let head, muz, lt = 0; function stepLights(dt) {
  const n = U.night.value, on = n > .15; muz.intensity = flash.material.uniforms.a.value * (walking && gun ? 26 : 0); if (muz.intensity > .1) { const d = new T.Vector3(); cam.getWorldDirection(d); muz.position.copy(cam.position).addScaledVector(d, 1.1); }
  head.intensity = on && walking && drv && drv.k !== 'boat' ? 420 * n : 0; if (head.intensity) { const s = Math.sin(drv.yaw), c = Math.cos(drv.yaw), h = drv.k === 'heli' ? 1.2 : .75; head.position.set(drv.x + s * 2.3, drv.y + h, drv.z + c * 2.3); head.target.position.set(drv.x + s * 22, drv.y + h - 1.9 - (drv.k === 'heli' ? 9 : 0), drv.z + c * 22); head.target.updateMatrixWorld(); }
  if ((lt -= dt) < 0) { lt = .25; const fx = walking ? me.x - Math.sin(me.yaw) * 9 : view.x, fz = walking ? me.z - Math.cos(me.yaw) * 9 : view.z; if (on && (walking || view.dist < 190)) { const L = lamps.map(l => [Math.hypot(l[0] - fx, l[2] - fz), l]).sort((a, b) => a[0] - b[0]).slice(0, PL.length); PL.forEach((p, i) => { const q = L[i]; if (!q) { p.w = 0; return; } p.position.set(q[1][0] + Math.sin(q[1][3]) * 1.5, q[1][1] + 5, q[1][2] + Math.cos(q[1][3]) * 1.5); p.w = 1 - smooth(48, 85, q[0]); }); } else PL.forEach(p => p.w = 0); }
  for (const p of PL) p.intensity = p.w * n * 62;
}

// ---------- weather
X.WE = ['Clear', 'Wet streets', 'Rain']; let rainM, rainG = null, coverT = 0;
X.setWeather = (i, now) => { X.weather = i; if (now) { X.wet = i ? 1 : 0; X.rain = i === 2 ? 1 : 0; } if (cur) applyTime(cur); };
function stepWeather(dt) {
  const w = X.weather ? 1 : 0, r = X.weather === 2 ? 1 : 0, mv = Math.abs(X.wet - w) + Math.abs(X.rain - r) > .002; X.wet += clamp(w - X.wet, -dt * .25, dt * .3); X.rain += clamp(r - X.rain, -dt * .5, dt * .5); UP.pcWet.value = X.wet; UP.pcRain.value = X.rain; UP.pcOver.value = X.rain; if (mv && cur) { applyTime(cur); X.envD = 1; } else if (X.envD) { X.envD = 0; refreshEnv(); }
  rainM.visible = X.rain > .02; if (rainM.visible) { rainM.material.uniforms.c.value.copy(cam.position); rainM.material.uniforms.a.value = X.rain; if ((coverT -= dt) < 0) { coverT = .3; const o = walking && !!trail(cam.position.clone(), new T.Vector3(0.001, 1, 0).normalize(), 60, true).k; rainM.material.uniforms.near.value = o ? 9 : .4; X.inside = o; } }
  if (AC && X.rain > .02 && !rainG) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(); rainG = AC.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'lowpass'; f.frequency.value = 2400; rainG.gain.value = 0; s.connect(f).connect(rainG).connect(AC.destination); s.start(); rainG.f = f; } if (rainG) { rainG.gain.value = X.rain * (walking ? X.inside ? .035 : .09 : .04); rainG.f.frequency.value = X.inside ? 700 : 2600; }
}

// ---------- grass that grows wherever the ground is green, drawn entirely by the graphics card
let grassM, gH, gK, gKc, gObj = null, gRd = null, gMk = 0; const MK = 1920;
function mkGrass(R) {
  const P = [], K = [], q = rng(4); for (let i = 0; i < 6; i++) { const x = (q() - .5) * .5, z = (q() - .5) * .5, h = .12 + q() * .17, a = q() * 6.28, w = .011 + q() * .008, lx = (q() - .5) * .2, lz = (q() - .5) * .2, dx = Math.sin(a) * w, dz = Math.cos(a) * w, p = [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [x - dx * .75 + lx * .3, h * .55, z - dz * .75 + lz * .3], [x + dx * .75 + lx * .3, h * .55, z + dz * .75 + lz * .3], [x + lx, h, z + lz]]; for (const j of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { P.push(...p[j]); K.push(p[j][1] / h); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 1)); const I = []; for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) if (i * i + j * j < R * R) I.push(i, j); g.setAttribute('gI', new T.InstancedBufferAttribute(new Float32Array(I), 2)); g.instanceCount = I.length / 2;
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { gH: { value: gH }, gK: { value: gK }, gC: X.gC, gM: X.gM, tN: U.tN, pcTime: UP.pcTime, pcWet: UP.pcWet }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec2 gI;attribute float k;uniform highp sampler2D gH;uniform sampler2D gK,tN;uniform vec2 gC;uniform vec3 gM;uniform float pcTime;varying vec3 vG;float gh(vec2 u){return fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453);}
    float gy(vec2 p){vec2 g=clamp((p+${HF}.)/${C}.,0.,${N}.-.001);ivec2 i=ivec2(g);vec2 f=g-vec2(i);float a=texelFetch(gH,i,0).r,b=texelFetch(gH,i+ivec2(1,0),0).r,c=texelFetch(gH,i+ivec2(0,1),0).r;if(f.x+f.y<1.)return a+(b-a)*f.x+(c-a)*f.y;float d=texelFetch(gH,i+ivec2(1,1),0).r;return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`).replace('#include <begin_vertex>', `
    vec2 ce=gC+gI,wp=(ce+vec2(gh(ce),gh(ce+7.)))*.42; float r1=gh(ce+3.),d=length(wp-gM.xy); float y=gy(wp); vec2 mu=(wp+${HF}.)/${S}.; float ok=step(.5,texture2D(gK,mu).r)*step(2.4,y)*step(y,60.); float sl=abs(gy(wp+vec2(1.,0.))-gy(wp-vec2(1.,0.)))+abs(gy(wp+vec2(0.,1.))-gy(wp-vec2(0.,1.))); ok*=step(sl,1.5);
    float sc=ok*(.7+r1*.8)*smoothstep(${(R * .42).toFixed(1)},${(R * .28).toFixed(1)},d+r1*6.)*mix(.75,1.35,texture2D(tN,wp*.02).r); float an=r1*6.283,cs=cos(an),sn=sin(an); vec3 transformed=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs)*vec3(1.+d*.02,1.,1.+d*.02)*sc;
    float wv=sin(pcTime*1.7+wp.x*.35+wp.y*.22)*.6+sin(pcTime*3.9+wp.x*1.1)*.25; vec2 aw=wp-gM.xy; float ps=smoothstep(.9,.1,d); transformed.xz+=(vec2(.07,.045)*wv+aw/max(d,.05)*ps*.22)*k*k*sc; transformed.y*=1.-.5*ps; transformed+=vec3(wp.x,y-.02,wp.y); if(sc<.02) transformed=vec3(0.,-999.,0.);
    float a1=texture2D(tN,wp*.011).r,b1=texture2D(tN,wp*.09+.3).b; vG=mix(vec3(.045,.085,.022),vec3(.24,.36,.10),k)*mix(.75,1.25,a1)*mix(.8,1.2,b1)*(.8+.4*r1); vG=mix(vG,vG*vec3(1.35,1.1,.7),smoothstep(.45,.75,b1)*.5);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform float pcWet;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG*(1.-.25*pcWet);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'); };
  const M = new T.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; M.visible = false; return M;
}
X.gC = { value: new THREE.Vector2() }; X.gM = { value: new THREE.Vector3() };
function mask() { const g = gKc.getContext('2d'), k = MK / S; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, MK, MK); g.setTransform(k, 0, 0, k, MK / 2, MK / 2); g.fillStyle = g.strokeStyle = '#000'; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) if (W.B[j * NV + i]) g.fillRect(i * C - HF - 2, j * C - HF - 2, 4.2, 4.2); g.lineWidth = RW * 2 + .5; g.lineCap = 'round'; g.lineJoin = 'round'; for (const r of W.roads) { g.beginPath(); r.p.forEach((p, i) => i ? g.lineTo(p[0], p[2]) : g.moveTo(p[0], p[2])); g.stroke(); } for (const n of nodes) { g.beginPath(); g.arc(n.x, n.z, n.arms.length === 1 ? 9.2 : 7.5, 0, 7); g.fill(); } for (const o of W.objs) { if (DEF[o.t].ride || o.t === 'link') continue; g.save(); g.translate(o.x, o.z); g.rotate(-o.r); g.fillRect(-o.w / 2 - .3, -o.d / 2 - .3, o.w + .6, o.d + .6); g.restore(); } gK.needsUpdate = true; gObj = W.objs; gRd = W.roads; }
function stepGrass(dt) { grassM.visible = walking && !(drv && drv.k === 'heli' && drv.y > 60); if (!grassM.visible) return; if (gH.image.data !== W.H) { gH.image.data = W.H; gH.needsUpdate = true; } if (X.hD) { X.hD = 0; gH.needsUpdate = true; } gMk -= dt; if ((gObj !== W.objs || gRd !== W.roads) && gMk < 0) { mask(); gMk = 1.5; } const px = cam.position.x, pz = cam.position.z; X.gC.value.set(Math.floor(px / .42), Math.floor(pz / .42)); X.gM.value.set(px, pz, 0); }

X.env = t => { scene.environment = t; };
X.step = dt => { stepWeather(dt); stepLights(dt); stepGrass(dt); if (walking || ++fr % 5 === 0) shadowDirty = true; X.play?.(dt); };
X.quality = k => { const id = k === 'auto' || !X.LV[k] ? X.pick() : k; X.qk = id; X.L = X.LV[id]; scale = 1; srM?.dispose(); srM = X.L.ssr ? mkSSR(X.L.ssr) : null; const m = Math.min(X.L.sh, R3.capabilities.maxTextureSize); sunL.shadow.mapSize.set(m, m); sunL.shadow.map?.dispose(); sunL.shadow.map = null; X.sr = m; if (grassM) { scene.remove(grassM); grassM.geometry.dispose(); grassM.material.dispose(); } grassM = mkGrass(X.L.grass); scene.add(grassM); PL.forEach((p, i) => p.visible = i < X.L.lights); while (PL.length < X.L.lights) { const p = new T.PointLight(0xffb676, 0, 26, 1.7); p.w = 0; scene.add(p); PL.push(p); } shadowDirty = true; X.size(); };
X.init = () => {
  // light from the sky already comes from the hemisphere light, so reflections add shine only
  T.ShaderChunk.lights_fragment_maps = T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '');
  X.gpu = ''; const auto = X.pick(); paintSurfaces(auto === 'low' ? 512 : 1024);
  gH = new T.DataTexture(W.H, NV, NV, T.RedFormat, T.FloatType); gH.magFilter = gH.minFilter = T.NearestFilter; gH.needsUpdate = true; gKc = document.createElement('canvas'); gKc.width = gKc.height = MK; gK = new T.CanvasTexture(gKc); gK.flipY = false; gK.generateMipmaps = false; gK.minFilter = T.LinearFilter;
  muz = new T.PointLight(0xffc070, 0, 22, 1.7); head = new T.SpotLight(0xfff0d0, 0, 75, .52, .7, 1.6); scene.add(muz, head, head.target); updateGrass = () => { grass.visible = false; };
  { const f = updateTerrain; updateTerrain = (...a) => { f(...a); X.hD = 1; }; } { const f = aimSun; aimSun = (x, y, z, r) => { f(x, y, z, r); sunL.shadow.normalBias = Math.max(.03, r * 2 / X.sr * 2.2); sunL.shadow.bias = -.00012; }; }
  { const f = applyTime, G0 = new T.Color(); applyTime = v => { f(v); const r = X.rain, n = v.night; if (r > 0) { G0.setRGB(.36, .40, .45).multiplyScalar(lerp(1, .10, n)); U.top.value.lerp(G0, r * .85); G0.setRGB(.56, .60, .64).multiplyScalar(lerp(1, .12, n)); U.hor.value.lerp(G0, r * .8); scene.fog.color.copy(U.hor.value); sunL.intensity *= 1 - r * .72; hemi.intensity *= 1 - r * .18; } scene.fog.density = .00052 * (1 + r * 5); hemi.intensity *= lerp(.86, .52, n); if (n > .8) sunL.intensity *= .72; if (n > .15) { headMesh.material.color.multiplyScalar(1 + n * 5); bulbMesh.material.color.multiplyScalar(1 + n * 6); } tailMesh.material.color.setHex(0xe02818).multiplyScalar(1 + n * 2.5); ownTail.material.color.copy(tailMesh.material.color); }; }
  // water that mirrors what is around it, and lamp pools that hand over to real light up close
  water.material.depthWrite = true; Object.assign(water.material, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }); water.material.fragmentShader = water.material.fragmentShader.replace('pow(dist*.00052,2.)', 'pow(dist*fogD,2.)').replace('varying vec3 vW;', 'varying vec3 vW;uniform float fogD;'); water.material.uniforms.fogD = { get value() { return scene.fog.density; } };
  glowMat.vertexShader = glowMat.vertexShader.replace('varying vec2 v;', 'varying vec2 v;varying float d;').replace('v=uv*2.-1.;', 'v=uv*2.-1.;d=length(instanceMatrix[3].xyz-cameraPosition);'); glowMat.fragmentShader = glowMat.fragmentShader.replace('varying vec2 v;', 'varying vec2 v;varying float d;').replace('float d=length(v);', 'float e=length(v);').replace('1.-d,0.', '1.-e,0.').replace('night*1.5', 'night*.9*smoothstep(42.,85.,d)');
  { const f = signMat.onBeforeCompile; signMat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('(.08+night*.95)', '(.05+night*(.30+1.7*smoothstep(.35,.9,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))))'); }; }
  for (const m of [glowMat, trace.material]) Object.assign(m, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  // fuller clouds and an overcast sky
  Object.assign(sky.material.uniforms, { pcOver: UP.pcOver }); sky.material.fragmentShader = sky.material.fragmentShader.replace('varying vec3 vD;', 'varying vec3 vD;uniform float pcOver;float cf(vec2 u){return texture2D(tN,u*.045+time*.0007).r*.5+texture2D(tN,u*.13+time*.0011).r*.27+texture2D(tN,u*.37-time*.0009).b*.14+texture2D(tN,u*.9).g*.09;}').replace('uniform sampler2D tN;uniform float time,night;', '').replace('uniform float pcOver;', 'uniform sampler2D tN;uniform float time,night,pcOver;').replace(/float c=texture2D\(tN,u\*\.045[^;]*;\s*float m=[^;]*;\s*float e=[^;]*;/, 'float c=cf(u+.35*cf(u*2.1+3.)); float m=smoothstep(mix(.50,.18,pcOver),mix(.74,.40,pcOver),c)*smoothstep(.015,.2,d.y); float e=cf(u+s.xz*.34+.35*cf(u*2.1+3.))*.9+c*.1;').replace('m*.85', 'm*mix(.92,1.,pcOver)').replace('q+=sunCol*smoothstep(.9993,.9997,k)', 'q+=(1.-pcOver)*sunCol*smoothstep(.9993,.9997,k)').replace('q+=st*night*', 'q+=(1.-pcOver)*st*night*');
  { const n = 7000, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), R = rng(9), P = []; g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) P.push(R(), R(), R(), R()); g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(P), 4)); g.instanceCount = n; rainM = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { t: UP.pcTime, c: { value: new T.Vector3() }, a: { value: 0 }, near: { value: .4 }, hor: U.hor, night: U.night }, vertexShader: `attribute vec4 o;uniform float t,near;uniform vec3 c;varying float al;varying vec2 v;void main(){v=uv;vec3 b=vec3(34.,24.,34.);vec3 p=o.xyz*b;p.y-=t*(17.+o.w*6.);p.x+=t*1.6;p=mod(p-c+b*.5,b)-b*.5+c;vec4 e=viewMatrix*vec4(p,1.);float d=length(p.xz-c.xz);al=smoothstep(near,near+1.5,d)*smoothstep(17.,9.,d);vec3 dn=(viewMatrix*vec4(.08,-1.,0.,0.)).xyz;vec3 sd=normalize(cross(dn,normalize(e.xyz)));e.xyz+=dn*position.y*(.45+o.w*.3)+sd*position.x*(.010+.0009*d);gl_Position=projectionMatrix*e;}`, fragmentShader: 'uniform float a,night;uniform vec3 hor;varying float al;varying vec2 v;void main(){gl_FragColor=vec4(mix(hor*1.7,vec3(.62,.60,.62),night),al*a*.42*(1.-abs(v.y*2.-1.)));}' })); rainM.frustumCulled = false; rainM.renderOrder = 9; rainM.visible = false; scene.add(rainM); }
  X.quality('auto'); X.controls?.();
};
X.ready = () => { X.started?.(); };
X.dbg = { get A() { return A; }, get B() { return B; }, UP, get scale() { return scale; } };
}
