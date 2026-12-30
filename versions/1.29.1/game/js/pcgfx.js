// Kaleb's World PC: the graphics. Loaded before the game so its materials can be built the richer way.
"use strict";
{
const X = window.PCX = { turn: null, wet: 0, rain: 0, weather: 0, q: 1 };
const UP = { pcT: { value: null }, pcWet: { value: 0 }, pcRain: { value: 0 }, pcTime: { value: 0 }, pcOver: { value: 0 }, pcRt: { value: 0 } }; X.u = UP;
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float tn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+vec2(1,1),P)),f.x),f.y);}
float fb(vec2 u,float P){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*tn(u*P,P);P*=2.;a*=.5;}return s;}
float vor(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=mod(i+g,P);vec2 o=vec2(h1(q),h1(q+17.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
`;
const PARS = 'uniform highp sampler2DArray pcT;uniform float pcWet,pcRain,pcTime;float pcR=0.;\n';

// ---------- surfaces, painted by the graphics card at start: bumps in red and green, shade in blue, roughness in alpha
const bricks = (nx, ny, gap) => `float row=floor(u.y*${ny}.);vec2 q=vec2(u.x*${nx}.+mod(row,2.)*.5,u.y*${ny}.);vec2 f=fract(q),b=vec2(mod(floor(q.x),${nx}.),row);id=h1(b+3.);float ex=min(f.x,1.-f.x)/${nx}.,ey=min(f.y,1.-f.y)/${ny}.;float m=smoothstep(${gap},${gap}*3.2,min(ex,ey)+(tn(u*96.,96.)-.5)*${gap});`;
const LAY = [
  ['h=.5+.20*(fb(u,14.)-.5)+.14*(tn(u*180.,180.)-.5)+.10*(fb(vec2(u.x*.6,u.y),30.)-.5);float k=vor(u+.08*fb(u,4.),3.);h-=.16*(1.-smoothstep(0.,.010,k))*smoothstep(.50,.62,fb(u+.2,3.));', 'c=.86+.28*fb(u,5.);c*=mix(.86,1.,smoothstep(.36,.46,h));r=.88;', 2.2],                                                       // 0 plaster
  [bricks(8, 24, '.0016') + 'float ch=smoothstep(.60,.80,fb(u+id*3.,40.));h=mix(.10+.10*fb(u,40.),.62+.16*id+.20*(fb(u+id,22.)-.5)+.12*(tn(u*256.,256.)-.5)-.22*ch,m);', 'float m=smoothstep(.26,.44,h);float bl=fb(u+id*2.,10.);c=mix(1.02+.2*fb(u,30.),.60+.52*id+.34*(bl-.5),m);c*=mix(1.,.55,step(.88,id)*m);c*=mix(1.,1.28,step(id,.10)*m);r=mix(.95,.80,m);', 7.],  // 1 brick
  ['float b=fract(u.y*10.);h=.25+.6*b*step(b,.95)+.06*(fb(vec2(u.x*.25,u.y),40.)-.5);float s=step(abs(fract(u.x*1.+floor(u.y*10.)*.37)-.5),.0016);h-=.3*s;', 'float b=fract(u.y*10.);c=(.84+.2*smoothstep(0.,.2,b))*(.90+.2*fb(u,6.))*(.93+.14*h1(vec2(floor(u.y*10.),3.)));r=.72;', 3.],          // 2 siding
  ['vec2 f=min(u,1.-u);float j=min(f.x,f.y);h=.6+.12*(fb(u,9.)-.5)+.07*(tn(u*240.,240.)-.5)+.05*sin(u.y*6.2832*9.)*fb(u,5.);float pit=smoothstep(.86,.95,tn(u*190.+3.,190.))*step(.45,tn(u*23.,23.));h-=.30*pit;vec2 q=abs(fract(u*2.)-.5);h-=.4*smoothstep(.013,.008,length(q-.38));h=mix(.1,h,smoothstep(.002,.005,j));', 'c=.80+.38*fb(u,5.);c*=.93+.14*fb(vec2(u.x*3.,u.y*.4),12.);c*=mix(.66,1.,smoothstep(.15,.4,h));r=.84;', 3.2], // 3 concrete
  ['float row=floor(u.y*8.);vec2 f=vec2(fract(u.x*9.+mod(row,2.)*.5),fract(u.y*8.));id=h1(vec2(mod(floor(u.x*9.+mod(row,2.)*.5),9.),row)+2.);h=.2+.55*f.y+.2*sin(f.x*3.14159)+.10*id+.05*(tn(u*200.,200.)-.5);h*=smoothstep(0.,.05,min(f.x,1.-f.x));', 'c=(.70+.34*h)*(.80+.40*id)*(.86+.28*fb(u,7.));r=.82;', 7.], // 4 roof tiles
  ['float b=floor(u.x*8.);vec2 f=vec2(fract(u.x*8.),u.y);id=h1(vec2(b,3.));float g=fb(vec2(u.x,u.y*.09+id),48.);vec2 kp=vec2((f.x-.5)*.125,fract(u.y+id)-.5);float kn=smoothstep(.030,.0,length(kp*vec2(1.,.55)))*step(.45,id);g=mix(g,.5+.5*sin(length(kp*vec2(1.,.55))*700.),kn*.6);h=.5+.35*(g-.5);h*=smoothstep(0.,.05,min(f.x,1.-f.x));', 'c=(.60+.64*h)*(.80+.38*id);c*=mix(.5,1.,smoothstep(.05,.3,h));r=.70;', 5.],      // 5 wood
  [bricks(2, 4, '.0042') + 'h=mix(.08,.6+.2*id+.36*(fb(u+id,9.)-.5)+.12*(tn(u*160.,160.)-.5),m);', 'float m=smoothstep(.2,.42,h);c=mix(.55,.74+.40*id+.34*(fb(u,10.)-.5),m);r=.87;', 8.],                    // 6 stone blocks
  ['float a=vor(u,120.),b=vor(u+.31,210.);h=.44+.26*smoothstep(.0,.35,a)*(.5+.5*h1(floor(u*120.)))+.14*smoothstep(0.,.3,b)+.10*(fb(u,6.)-.5);float k=vor(u+.05*fb(u,5.),4.);h-=.55*(1.-smoothstep(0.,.012,k))*smoothstep(.50,.62,fb(u+.3,3.));', 'c=.52+.55*fb(u,5.);float st=smoothstep(.62,.80,h);c+=st*(.10+.55*h1(floor(u*120.)));c*=mix(.5,1.,smoothstep(.12,.36,h));r=.80+.14*tn(u*90.,90.)-.12*st;', 2.6], // 7 asphalt
  ['vec2 f=fract(u*2.);float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));id=h1(floor(u*2.)+2.);h=.55+.05*sin(u.x*6.2832*90.+3.*fb(u,20.))*tn(u*30.,30.)+.09*(tn(u*220.,220.)-.5)+.09*(fb(u,12.)-.5);float k=vor(u+.03*fb(u,8.),3.);h-=.20*(1.-smoothstep(0.,.012,k))*step(.72,id);h=mix(.05,h,smoothstep(.004,.014,j));', 'c=(.80+.36*fb(u,6.))*(.90+.18*id);c*=mix(.50,1.,smoothstep(.1,.4,h));float gum=smoothstep(.93,.96,tn(u*34.+4.,34.));c*=1.-.22*gum;c*=.95+.1*tn(u*200.,200.);r=.80+.12*fb(u,9.);', 4.], // 8 pavement
  ['float bl=fb(vec2(u.x+.12*fb(u,7.),u.y*.45),64.);h=.3+.34*fb(u,22.)+.42*bl+.22*(tn(u*220.,220.)-.5);', 'float d=smoothstep(.56,.74,fb(u+.4,9.));c=.42+.95*h*(.72+.5*fb(u,5.));r=.95;c=mix(c,c*1.16,d);', 5.],                                                                        // 9 grass
  ['vec2 q=u+.10*vec2(fb(u,5.),fb(u+.5,5.));float a=1.-abs(2.*fb(q,5.)-1.),b=1.-abs(2.*fb(q*1.+.37,13.)-1.),k=vor(q,5.),k2=vor(u+.06*fb(u,9.),15.);float la=.5+.5*sin((u.y+.16*fb(u,4.))*6.2832*7.);h=.18+.34*a*a+.20*b*b+.10*la+.12*(tn(u*150.,150.)-.5)+.10*fb(u,40.);h-=.26*(1.-smoothstep(0.,.05,k))+.12*(1.-smoothstep(0.,.05,k2));', 'c=.40+1.05*h;c*=.88+.24*fb(u,4.);float li=smoothstep(.64,.72,fb(u+.7,11.));c=mix(c,c*1.22+.05,li*.6);r=.9;', 9.],    // 10 rock
  ['h=.5+.26*sin((u.y+.06*fb(u,4.))*6.2832*13.)*(.35+.65*fb(u,3.))+.10*(fb(u,30.)-.5)+.2*(tn(u*300.,300.)-.5);', 'c=.86+.26*h+.10*step(.93,tn(u*170.,170.));r=.95;', 2.4],                                                                                 // 11 sand
  ['float a=vor(u,26.),b=vor(u+.4,58.);float s=smoothstep(.02,.34,a)*step(.5,h1(floor(u*26.)));h=.28+.30*fb(u,8.)+.34*s+.14*smoothstep(0.,.3,b)+.12*(tn(u*240.,240.)-.5);', 'float s=smoothstep(.52,.70,h);c=.58+.62*fb(u,6.)+.30*s*h1(floor(u*26.)+5.);c*=mix(.62,1.,smoothstep(.2,.45,h));r=.93;', 5.]];                                                                                 // 12 dirt and gravel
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
  rep('bool roofy=mt==4.;', 'bool roofy=mt==4.; { float l0=dot(w,vec3(.3,.59,.11)); w=mix(vec3(l0),w,mt==1.?.64:mt==0.?.80:mt==2.?.82:roofy?.72:.92); if(mt==1.) w*=vec3(1.02,.97,.93); }'); rep('else if(roofy){ float s=(abs(n.x)>.4?vLP.x:vLP.z);', 'else if(roofy){ w*=mix(.84,1.12,nz.r); } else if(mt==-9.){ float s=(abs(n.x)>.4?vLP.x:vLP.z);');
  // rooms behind the far windows, and real reflections on their glass
  rep("w*=1.-a; em+=a*(gl*mix(1.,.5,night)+on*night*mix(vec3(1.,.62,.28),vec3(.95,.86,.7),fract(h*17.))*(.35+.75*fract(h*9.)));", `
        vec3 day=((hor*.7+top*.3)*(1.-night*.8)+sunCol*.25*(1.-night))*.62;
        vec3 rl=vec3(dot(V,vec3(tu.x,0.,tu.y)),V.y,-dot(V,NN)); float lit=step(.52,h)*night;
        
#ifdef POT
        vec3 rm=day*.16+vec3(.95,.62,.34)*.6*lit;
#else
        vec3 rm=pcRoom(vec2(f.x+cw*.5,f.y),vec2(cw,fh-.12),rl,h,lit,day);
#endif
        rm=mix(rm,mix(day*.16,vec3(.95,.62,.34)*.62,on*night),far);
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
    if(L>=0.){ vec4 tx=texture(pcT,vec3(q*sc,L)); w*=mix(1.,tx.b*2.,inner?.25:.95); if(mt==1.&&!inner&&side){ vec3 mo=vec3(.46,.44,.40)*(.8+.3*nz.g); float mm=smoothstep(.93,1.0,tx.b*2.)*(1.-smoothstep(.74,.86,tx.a))*0.; float bid=texture2D(tN,floor(vec2(u*sc*8.+mod(floor(v*sc*24.),2.)*.5,v*sc*24.)+.001)*.137).g; w*=mix(vec3(1.),mix(vec3(.80,.86,.92),vec3(1.16,1.02,.90),bid),.55*(1.-smoothstep(.02,.09,max(fw.x,fw.y)))); w=mix(w,mo,mm); } 
#ifndef POT
      vec3 N=pcBump(normalize(vWN),vW,q*sc,tx.rg,1.15*k*(1.-pGl)); normal=normalize((viewMatrix*vec4(N,0.)).xyz);
#endif
      roughnessFactor=tx.a; }
    if(mt==13.) roughnessFactor=.42;

#ifndef POT
    if(!inner&&side&&vSc.y>2.5&&mt!=8.&&mt!=15.&&mt!=12.){ float st=texture2D(tN,vec2(u*.32+seed,v*.035)).g; w*=mix(1.,mix(.74,1.06,st),(mt==0.?.2:.55)*smoothstep(0.,2.5,vSc.y)); w=mix(w,w*vec3(.66,.63,.55),(1.-smoothstep(0.,.5+nf.r*1.3,v))*.7); float dr=smoothstep(.52,.80,texture2D(tN,vec2(u*.9+seed*.3,v*.012)).b)*smoothstep(0.,1.6,vSc.y-v); w*=1.-.10*dr; }
#endif
    if(!inner&&n.y>.5&&(roofy||win>0.)){ w*=1.-.35*pcWet; roughnessFactor=mix(roughnessFactor,.22,pcWet*.85); } else if(!inner&&side) roughnessFactor=mix(roughnessFactor,roughnessFactor*.72,pcWet);
    roughnessFactor=mix(roughnessFactor,.05,clamp(pGl*3.,0.,1.)); pcR=max(pcR,pGl*.85); }
  if(side&&vSc.y>1.8) w*=mix(.80,1.,smoothstep(-.1,1.3,v))`);
  rep('(.05+night*.32)', '(.04+night*.30)'); rep('vec3 sk=R.y>0.?mix(hor,top,pow(R.y,.6)):hor*.35; float h=', 'vec3 sk=mix(hor*.42,mix(hor,top,pow(max(R.y,0.),.6)),smoothstep(-.16,.10,R.y)); float h='); rep('vec3 g=sk*(inner?.35:.9)', 'vec3 g=sk*(inner?.25:.62)'); return F;
};

// ---------- land
X.ground = s => {
  link(s); s.uniforms.pcSD = SDF; s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS + SDP + BUMP + NOISE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef POT
  { vec3 q=diffuseColor.rgb; float gr=clamp((q.g-max(q.r,q.b))*9.,0.,1.); vec2 p=vW.xz; float n1=texture2D(tN,p*.013).r,n2=texture2D(tN,p*.047+.3).b,n3=texture2D(tN,p*.19).r,up=inverseTransformDirection(normal,viewMatrix).y;
    vec3 gc=mix(mix(vec3(.070,.102,.028),vec3(.128,.158,.046),n1),vec3(.235,.205,.095),smoothstep(.48,.78,n2)*.62)*(.55+dot(q,vec3(.3,.6,.1))*2.3); q=mix(q,gc,gr*.8); q=mix(q,vec3(.25,.23,.20),smoothstep(.84,.66,up)*(1.-smoothstep(.62,.8,min(q.r,q.b)))*.8); diffuseColor.rgb=q*(.8+.4*n3)*(1.-.45*smoothstep(1.3,.25,vW.y)); roughnessFactor=.95; }
#else
  { vec3 N=inverseTransformDirection(normal,viewMatrix); vec3 q=diffuseColor.rgb; float gr=clamp((q.g-max(q.r,q.b))*9.,0.,1.),snow=smoothstep(.62,.8,min(q.r,q.b)); float ds=length(vViewPosition); vec2 p=vW.xz; float far=smoothstep(14.,80.,ds);
    float n1=texture2D(tN,p*.013).r,n2=texture2D(tN,p*.047+.3).b,n3=texture2D(tN,p*.19).r,rd=rdD(p);
    vec4 g1=texture(pcT,vec3(p*.42,9.)),g2=texture(pcT,vec3(mat2(.8,.6,-.6,.8)*p*.077,9.)),g=mix(g1,g2,far*.7+.18);
    vec4 d1=texture(pcT,vec3(p*.27,12.)),d2=texture(pcT,vec3(p.yx*.061,12.)),dt=mix(d1,d2,far*.6+.2);
    // rock from three sides at once, so cliffs have no seams
    vec3 bw=pow(abs(N),vec3(4.)); bw/=bw.x+bw.y+bw.z; vec4 rx=texture(pcT,vec3(vW.zy*.11,10.))*.6+texture(pcT,vec3(vW.zy*.027+.4,10.))*.4,rz=texture(pcT,vec3(vW.xy*.11,10.))*.6+texture(pcT,vec3(vW.xy*.027+.4,10.))*.4,ry=texture(pcT,vec3(p*.11,10.))*.6+texture(pcT,vec3(p*.027+.2,10.))*.4; vec4 rk=rx*bw.x+rz*bw.z+ry*bw.y; rk.a=.9; vec4 sd=texture(pcT,vec3(p*.3,11.));
    float st=smoothstep(.84,.66,N.y+(rk.b-.4)*.22+(n3-.5)*.12);
    // bare earth shows through on banks, by roads and in worn patches
    float bare=clamp(smoothstep(.95,.80,N.y+(n2-.5)*.18)*(1.-st)+smoothstep(.72,.84,n1*.5+n2*.5)*.45+smoothstep(7.6,6.1,rd+(n3-.5)*1.5)*.85,0.,1.)*gr*smoothstep(.36,.60,dt.b+(n3-.5)*.4+.12);
    float lum=dot(q,vec3(.3,.6,.1)); vec3 gc=mix(mix(vec3(.070,.102,.028),vec3(.128,.158,.046),n1),vec3(.235,.205,.095),smoothstep(.48,.78,n2)*.62)*(.55+lum*2.3); q=mix(q,gc,gr*.80);
    q=mix(q,vec3(.135,.102,.062)*(.75+.5*n2),bare*.85); vec3 rc=mix(vec3(.215,.200,.180),vec3(.300,.262,.215),n1)*(.80+.4*n3); rc=mix(rc,vec3(.115,.120,.075),smoothstep(.55,.75,n2)*smoothstep(.45,.8,N.y)*.7); float desert=clamp((q.r-q.b)*2.2-.3,0.,1.)*(1.-gr); q=mix(q,mix(rc,q*.9,desert),st*(1.-snow*.35));
    vec4 fl=mix(mix(sd,g,gr),dt,bare),tx=mix(fl,rk,st); float sn=snow*(1.-st); tx=mix(tx,vec4(.5,.5,.5,.55),sn*.8);
    diffuseColor.rgb=q*mix(1.,tx.b*2.,mix(.95,1.1,st)*(1.-sn*.7));
    float wetE=smoothstep(1.3,.25,vW.y)*(1.-snow); diffuseColor.rgb*=1.-.45*wetE;
    vec3 B=pcBump(N,vW,p*.42,fl.rg,.9*(1.-st)*smoothstep(260.,20.,ds)); vec3 rn=vec3(0.); rn.zy+=(rx.rg*2.-1.)*bw.x; rn.xy+=(rz.rg*2.-1.)*bw.z; rn.xz+=(ry.rg*2.-1.)*bw.y; B=normalize(B+rn*1.5*st*smoothstep(700.,60.,ds)); normal=normalize((viewMatrix*vec4(B,0.)).xyz); roughnessFactor=mix(mix(tx.a,.62,pcWet*.6),.5,wetE*.6); diffuseColor.rgb*=1.-.32*pcWet*(1.-snow); }
#endif
`);
};
// ---------- roads: asphalt, paint, kerbs, paving, puddles. A map of how far every spot is from the nearest road decides what is roadway and what is pavement, so junctions are seamless at any angle
const RMAP = 4096, SDF = { value: null }; let sdRT, sdS, sdM1, sdM2; X.sdf = SDF;
X.roadMap = () => {
  if (!sdRT) {
    sdRT = new T.WebGLRenderTarget(RMAP, RMAP, { format: T.RedFormat, type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); SDF.value = sdRT.texture; sdS = new T.Scene(); const mat = (vs, fs) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.MinEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor }), q = new T.PlaneGeometry(2, 2);
    const mk = (m, names) => { const g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const M = new T.Mesh(g, m); M.frustumCulled = false; M.names = names; sdS.add(M); return M; };
    sdM1 = mk(mat(`attribute vec4 a;varying vec2 p;varying vec4 s;void main(){vec2 d=a.zw-a.xy;float l=length(d);d/=max(l,.001);vec2 w=mix(a.xy,a.zw,position.x*.5+.5)+d*position.x*9.+vec2(-d.y,d.x)*position.y*9.;p=w;s=a;gl_Position=vec4(w/${HF}.,0.,1.);}`, 'varying vec2 p;varying vec4 s;void main(){vec2 d=s.zw-s.xy;float t=clamp(dot(p-s.xy,d)/max(dot(d,d),.0001),0.,1.);gl_FragColor=vec4(length(p-s.xy-d*t),0.,0.,1.);}'), ['a']);
    sdM2 = mk(mat(`attribute vec4 a;attribute vec2 b;varying vec2 p;varying vec4 s;void main(){p=position.xy*17.;s=vec4(a.zw,b);gl_Position=vec4((a.xy+p)/${HF}.,0.,1.);}`, `varying vec2 p;varying vec4 s;void main(){float l=length(p),d=99.;if(s.z>5.)d=l-3.;else{float t1=dot(p,s.xy),t2=dot(p,s.zw);if(t1<=0.||t2<=0.)discard;float a=abs(p.x*s.y-p.y*s.x),b=abs(p.x*s.w-p.y*s.z),k=5.*smoothstep(0.,3.5,min(t1,t2)),h=max(k-abs(a-b),0.)/max(k,.01);d=min(a,b)-h*h*k*.25+max(0.,l-11.)*1.2;}gl_FragColor=vec4(d,0.,0.,1.);}`), ['a', 'b']);
  }
  const A = [], B = [], C2 = []; for (const r of W.roads) r.p.forEach((p, i) => { if (i) A.push(r.p[i - 1][0], r.p[i - 1][2], p[0], p[2]); }); for (const n of nodes) for (const [u, v] of n.w) { B.push(n.x, n.z, u[0], u[1]); C2.push(...(v ? [v[0], v[1]] : [9, 9])); }
  const set = (M, L, n) => { const g = M.geometry; L.forEach(([k, d, z]) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(d.length ? d : [0, 0, 0, 0].slice(0, z)), z))); g.instanceCount = n; g._maxInstanceCount = n; M.visible = n > 0; }; set(sdM1, [['a', A, 4]], A.length / 4); set(sdM2, [['a', B, 4], ['b', C2, 2]], B.length / 4);
  const cc = new T.Color(), al = R3.getClearAlpha(), tm = R3.toneMapping; R3.getClearColor(cc); R3.setClearColor(new T.Color().setRGB(99, 99, 99), 1); R3.setRenderTarget(sdRT); R3.clear(); const ac = R3.autoClear; R3.autoClear = false; R3.render(sdS, fsC); R3.autoClear = ac; R3.setRenderTarget(null); R3.setClearColor(cc, al);
};
const SDP = `uniform sampler2D pcSD;float rdD(vec2 p){return texture2D(pcSD,(p+960.)/1920.).r;}\n`;
X.road = patch => {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: patch ? 2 : 0, polygonOffsetUnits: patch ? 6 : 0 });
  m.onBeforeCompile = s => { link(s); s.uniforms.tN = U.tN; s.uniforms.pcSD = SDF; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aJ;varying vec3 vW;varying vec2 vR,vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vR=uv;vJ=aJ;');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nvarying vec3 vW;varying vec2 vR,vJ;uniform sampler2D tN;\n' + PARS + SDP + BUMP + NOISE + `vec2 drops(vec2 p){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 i=floor(p),f=fract(p)-.5;float r=h1(i+float(k)*7.),t=fract(pcTime*.8+r);vec2 d=f-(vec2(h1(i+2.),h1(i+5.))-.5)*.5;float l=length(d);o+=d/max(l,.01)*sin((l-t*.42)*58.)*smoothstep(.075,0.,abs(l-t*.42))*(1.-t);p=p*1.31+4.7;}return o;}\n`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p=vW.xz; float d=rdD(p),x=vR.x,ax=abs(x),v=fract(vR.y/9.),ds=length(vW-cameraPosition),j=vJ.x; float skirt=smoothstep(6.0,6.04,ax),fw=max(fwidth(d),.004);
        ${patch ? 'if(d>6.35) discard;' : 'if(skirt>.5&&d<5.8) discard;'}
        float own=${patch ? '0.' : 'smoothstep(.34,.2,ax-d)*(1.-skirt)'},on=own*smoothstep(-.02,.02,j); float wk=smoothstep(4.17-fw,4.17+fw,d);
        vec4 a=texture(pcT,vec3(p*.30,7.)),a2=texture(pcT,vec3(p.yx*.047+.3,7.)); vec2 pq=mix(p,vR.yx,on)*.4; vec4 b=texture(pcT,vec3(pq,8.)); a.b=mix(a.b,a2.b,.4);
        float big=.6*tn(p*.045,9999.)+.4*tn(p*.19+9.,9999.),pat=smoothstep(.71,.73,tn(floor(p*.13+.4*tn(p*.6,9999.)),9999.));
        vec3 as=mix(vec3(.082,.081,.080),vec3(.060,.062,.066),big)*a.b*2.; as=mix(as,vec3(.045,.046,.050)*a.b*1.7,pat*.28);
        float trk=exp(-pow((ax-1.15)*2.6,2.))+exp(-pow((ax-2.75)*2.6,2.)); as*=1.+.16*trk*on; as*=1.-.24*exp(-pow((ax-1.95)*1.9,2.))*on*(.5+big);
        vec3 pv=mix(vec3(.36,.345,.315),vec3(.31,.305,.29),big)*b.b*2.;
        // paint: yellow down the middle, solid near a junction, white at the edges, a stop line and a crossing
        float wear=smoothstep(.10,.36,.55*tn(p*.7,9999.)+.28*tn(p*5.,9999.)+.17*tn(p*23.,9999.)),e1=fwidth(x)*.8,cl=smoothstep(.055+e1,.055,abs(ax-.11)),nearJ=step(j,22.); cl*=mix(step(.06,x)*step(.35,v)*step(v,.75),1.,nearJ); cl+=mix(0.,0.,nearJ);
        float wh=smoothstep(.055+e1,.055,abs(ax-3.40)); float side=step(0.,x*vJ.y)*step(.5,abs(vJ.y)); float st=side*step(.16,ax)*step(ax,3.40)*smoothstep(.24,.21,abs(j-4.0)); float z=step(.5,abs(vJ.y))*smoothstep(1.32,1.29,abs(j-1.55))*step(ax,3.75)*smoothstep(.02,.05,.27-abs(fract(x*.93)-.5)); cl*=step(4.3,mix(99.,j,step(.5,abs(vJ.y)))); wh*=step(4.0,mix(99.,j,step(.5,abs(vJ.y))));
        as=mix(as,vec3(.56,.38,.055),cl*on*wear*.86); as=mix(as,vec3(.60,.59,.55),max(max(wh,st),z)*on*wear*.86);
        // kerb and gutter
        vec3 c=mix(as,pv,wk); float kb=smoothstep(3.97-fw,3.97+fw,d)*smoothstep(4.19+fw,4.19-fw,d); c=mix(c,vec3(.44,.43,.40)*b.b*1.95,kb); float gt=smoothstep(3.62-fw,3.62+fw,d)*smoothstep(3.97+fw,3.97-fw,d); c=mix(c,vec3(.27,.265,.25)*b.b*1.8,gt*.75); c*=1.-.6*smoothstep(.07,0.,abs(d-3.95)); c*=1.-.32*exp(-max(d-4.19,0.)*9.)*wk; c*=mix(1.,.72,smoothstep(5.6,6.05,d)*(.4+big)); c=mix(c,vec3(.33,.32,.30)*(.7+.5*big)*b.b*1.5,skirt);
        float gut=smoothstep(2.6,3.8,d)*(1.-wk)*.17,n=.50*tn(p*.075+40.,9999.)+.27*tn(p*.17+71.,9999.)+.15*tn(p*.41+23.,9999.)+.08*tn(p*1.1,9999.); float flat_=smoothstep(.985,.997,normalize(vWn_).y),pud=smoothstep(.525,.60,n+gut-.05*wk+(tn(p*3.,9999.)-.5)*.03)*smoothstep(.12,.75,pcWet)*flat_*(1.-skirt);
        float rr=mix(a.a,b.a,wk); rr=mix(rr,mix(.36,.46,wk)+.10*smoothstep(8.,45.,ds),pcWet); rr=mix(rr,.035,pud); c*=mix(1.,mix(.60,.36,pud),pcWet); diffuseColor.rgb=c; roughnessFactor=rr;
        vec4 tx=mix(a,b,max(wk,kb)); vec2 uv_=wk>.5?pq:p*.30; vec3 Nw=normalize(vWn_); vec3 N=pcBump(Nw,vW,uv_,tx.rg,1.25*smoothstep(150.,12.,ds)*(1.-pcWet*mix(.45,.93,smoothstep(3.,24.,ds)))); vec2 rp=drops(p*1.7)*pcRain*smoothstep(26.,5.,ds);
        vec2 kd=vec2(rdD(p+vec2(.3,0.))-d,rdD(p+vec2(0.,.3))-d); N=normalize(N-vec3(kd.x,0.,kd.y)/max(length(kd),.02)*.55*smoothstep(.10,.0,abs(d-4.0))*smoothstep(60.,20.,ds)); if(skirt>.5) N=normalize(cross(dFdx(vW),dFdy(vW)));
        N=normalize(mix(N,vec3(rp.x*.2,1.,rp.y*.2),pud*.97)); if(gl_FrontFacing||skirt>.5) normal=normalize((viewMatrix*vec4(N,0.)).xyz); pcR=pcWet*mix(mix(.34,.24,wk),.96,pud); if(!gl_FrontFacing) pcR=0.; }`).replace('varying vec2 vR,vJ;uniform', 'varying vec2 vR,vJ;varying vec3 vWn_;uniform'); s.vertexShader = s.vertexShader.replace('varying vec2 vR,vJ;', 'varying vec2 vR,vJ;varying vec3 vWn_;').replace('vJ=aJ;', 'vJ=aJ;vWn_=normal;'); };
  m.customProgramCacheKey = () => 'pcroad' + patch; return m;
};
// steel and concrete barriers
X.rail = () => { const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, metalness: .0 }); m.onBeforeCompile = s => { link(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWn_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vWn_=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nvarying vec3 vW,vWn_;\n' + PARS + BUMP).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float steel=smoothstep(.0,.03,diffuseColor.b-diffuseColor.r); vec2 q=abs(vWn_.x)>abs(vWn_.z)?vW.zy:vW.xy; vec4 t=texture(pcT,vec3(q*.7,3.)); diffuseColor.rgb*=mix(t.b*1.9,.82+.36*t.b,steel); roughnessFactor=mix(t.a,.42,steel); metalnessFactor=steel*.75; vec3 N=pcBump(normalize(vWn_),vW,q*.7,t.rg,mix(1.1,.12,steel)); if(!gl_FrontFacing) N=-N; normal=normalize((viewMatrix*vec4(N,0.)).xyz); diffuseColor.rgb*=1.-.28*pcWet; }`); }; return m; };

// ---------- quality
X.LV = { pot: { n: 'Super Potato', px: .8, max: 432, sh: 512, aa: 0, ssr: 0, half: 4, grass: 0, tr: 10, tex: 256 }, low: { n: 'Low', px: .8, sh: 2048, aa: 2, ssr: 0, half: 2, grass: 60, tr: 45, tex: 512 }, std: { n: 'Standard', px: 1, sh: 4096, aa: 4, ssr: 34, half: 2, grass: 105, tr: 75, tex: 1024 }, ultra: { n: 'Ultra', px: 1, sh: 8192, aa: 4, ssr: 60, half: 1, grass: 150, tr: 120, tex: 1024 } };
X.gpu = ''; X.pick = () => { try { const g = R3.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); X.gpu = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch { } const s = X.gpu; if (/swiftshader|llvmpipe|basic render|Intel\(?R?\)? HD Graphics|GMA|Mali|Adreno/i.test(s)) return 'pot'; if (/RTX\s?(3080|3090|40[789]0|50[6789]0|5090)|RTX\s?4070|RX\s?(68|69|78|79|90)\d\d/i.test(s)) return 'ultra'; if (/GTX\s?(10[678]0|16\d0)|RTX|RX\s?\d{4}|Arc|Apple M[1-9]/i.test(s)) return 'std'; return /intel|UHD|Iris|Vega|Radeon\(TM\) Graphics/i.test(s) ? 'low' : 'std'; };

// ---------- after the picture: contact shadow, reflections, sun rays, glow, film
let A, B, D2 = [], AO, AB, SR, GR, W1 = 0, H1 = 0, scale = 1, slow = 0, fr = 0; const HT = THREE.HalfFloatType, v2 = () => ({ value: new THREE.Vector2() });
const P0 = { tA: { value: null }, tD: { value: null }, iP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, iV: { value: new THREE.Matrix4() }, px: v2(), t: { value: 0 }, R: { value: 1 }, rain: UP.pcRain };
const POS = `varying vec2 v;uniform sampler2D tA,tD;uniform mat4 iP,P,iV;uniform vec2 px;uniform float t,R,rain;
vec3 at(vec2 u){vec2 f=clamp(floor(u/px+.25),vec2(0.),floor(1./px-.5));u=(f+.5)*px;vec4 p=iP*vec4(vec3(u,texelFetch(tD,ivec2(f),0).r)*2.-1.,1.);return p.xyz/p.w;}
vec3 nor(vec2 u,vec3 c){vec3 l=c-at(u-vec2(px.x,0)),r=at(u+vec2(px.x,0))-c,d=c-at(u-vec2(0,px.y)),e=at(u+vec2(0,px.y))-c;if(u.x+px.x*1.3>1.)r=l;else if(u.x<px.x)l=r;if(u.y+px.y*1.3>1.)e=d;else if(u.y<px.y)d=e;return normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(e.z)?d:e));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const aoM = FS(POS + `void main(){float z=texture2D(tD,v).r;if(z>=1.){gl_FragColor=vec4(1.,9999.,0.,1.);return;}vec3 p=at(v),n=nor(v,p);float a=ign(gl_FragCoord.xy)*6.283,o=0.,rr=R*(1.+max(0.,-p.z-14.)*.03);vec2 s=vec2(P[0][0],P[1][1])*.5*rr/-p.z;s=min(s,vec2(.18));
  for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,r=k*k*.85+.04;a+=2.39996;vec2 u=v+vec2(cos(a),sin(a))*s*r;vec3 d=at(u)-p;float l=dot(d,d);o+=max(0.,dot(d,n)-.012+p.z*.0012)/(l+.02*rr)*smoothstep(rr*rr*2.4,0.,l);}
  gl_FragColor=vec4(clamp(1.-o*rr*.135,.12,1.),-p.z,0.,1.);}`, P0);
const abM = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 d;void main(){vec2 c=texture2D(tS,v).rg;float s=c.r,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec2 q=texture2D(tS,v+d*float(i)).rg;float k=exp(-float(i*i)*.09)*step(abs(q.g-c.g),.03*c.g+.12);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}', { tS: { value: null }, d: v2() });
let srM; const mkSSR = (n, rt) => FS(POS + WAVE + (rt ? X.RAY : '') + `void main(){float m=1.-texture2D(tA,v).a;float z=texture2D(tD,v).r;if(m<.02||z>=1.){gl_FragColor=vec4(0.);return;}vec3 p=at(v),n=nor(v,p),V=normalize(p);vec3 wn=(iV*vec4(n,0.)).xyz,wp=(iV*vec4(p,1.)).xyz;
  if(wn.y>.98){float wa=smoothstep(.06,.0,abs(wp.y));vec3 wv=wa>0.?waves(wp.xz,t,-p.z):vec3(0.);float q=.010*(1.+rain)*smoothstep(60.,6.,-p.z);vec2 g=mix(vec2(sin(wp.x*7.+t*2.),cos(wp.z*6.-t*1.7))*q,wv.xy*vec2(.42),wa);n=normalize(n+(vec4(g.x,0.,g.y,0.)*iV).xyz);}
  float F=pow(1.-max(dot(-V,n),0.),5.);vec3 r=reflect(V,n);float j=ign(gl_FragCoord.xy+fract(t)*0.);r=normalize(r+(vec3(j,fract(j*7.3),fract(j*3.7))-.5)*.055*(1.-m));
  p+=n*(.015-p.z*.004);float st=max(.12,-p.z*.012),l=st*(.4+j),hit=0.;vec2 u;vec3 q;
  for(int i=0;i<${n};i++){q=p+r*l;if(q.z>-.1)break;vec4 c=P*vec4(q,1.);u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float d=at(u).z-q.z,bi=.015+.0005*q.z*q.z;if(d>bi&&d<st*2.2+.25+bi){float a=l-st,b=l;for(int k=0;k<5;k++){float h=(a+b)*.5;q=p+r*h;c=P*vec4(q,1.);u=c.xy/c.w*.5+.5;if(at(u).z>q.z+bi)b=h;else a=h;}hit=1.;break;}st*=${n > 50 ? '1.075' : '1.12'};l+=st;}
  vec2 e=smoothstep(vec2(0.),vec2(.09),u)*smoothstep(vec2(0.),vec2(.09),1.-u);vec3 c=min(texture2D(tA,u).rgb,vec3(14.));float k=hit*e.x*e.y;${rt ? `if(k<.97){vec3 wo=(iV*vec4(at(v)+n*(.03-at(v).z*.004),1.)).xyz,wd=normalize((iV*vec4(r,0.)).xyz),c2;float dt_;vec3 g=vec3(0.);if(!fire(wo,wd,420.,c2,dt_)){c2=skyOf(wd);g.x=.7*(1.-k);}else c2=mix(c2,sH,clamp(dt_*dt_*4e-6,0.,.6));c=mix(min(c2,vec3(8.)),c,k);k=1.-g.x;}else k=1.;` : ''}k*=m*(.30*m+(1.-.30*m)*F);gl_FragColor=vec4(c*k,k);}`, { ...P0, ...(rt ? X.rtU : {}), tW: waveTex });
const grM = FS('varying vec2 v;uniform sampler2D tA,tD;uniform vec2 s;uniform float k;void main(){vec2 d=(s-v)/22.,u=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<22;i++){if(textureLod(tD,u,0.).r>=1.)c+=min(textureLod(tA,u,0.).rgb,vec3(5.))*w;w*=.94;u+=d;}gl_FragColor=vec4(c/22.*k,1.);}', { tA: P0.tA, tD: P0.tD, s: v2(), k: { value: 0 } });
const coM = FS(`varying vec2 v;uniform sampler2D tA,tO,tR,tG,tL;uniform vec2 px,lpx;uniform float on,rt;void main(){vec4 a=texture2D(tA,v);vec2 o=texture2D(tO,v).rg;float ao=mix(o.r,1.,smoothstep(90.,420.,o.g));vec3 c;if(rt>.5&&o.g<3000.){vec2 g=v/lpx-.5,f=fract(g);ivec2 b=ivec2(floor(g));vec4 s=vec4(0.);float w=0.;for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec4 q=texelFetch(tL,b+ivec2(i,j),0);float k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*(step(abs(floor(q.a)/64.-o.g),.06*o.g+.2)+.002);s+=vec4(q.rgb,fract(q.a)/.999)*k;w+=k;}s/=w;float l=dot(a.rgb,vec3(.3,.59,.11));vec3 al=clamp(a.rgb/max(.16,l*1.7),0.,1.);float oc=mix(mix(.40,1.,s.a),1.,smoothstep(200.,700.,o.g));c=a.rgb*oc*mix(1.,ao,.35)+al*s.rgb*.62*mix(1.,.25,smoothstep(.5,2.,l));}else c=a.rgb*mix(vec3(1.),vec3(ao)+(1.-ao)*vec3(.10,.07,.05)*a.rgb,.92);
  if(on>.5){float m=1.-a.a;if(m>.02){vec4 r=vec4(0.);float w=0.,b=(1.-m)*3.2+.35;for(int i=-3;i<=3;i++){float k=1.-abs(float(i))*.22;r+=texture2D(tR,v+vec2(mod(float(i),2.)*.5,float(i))*px*b)*k;w+=k;}r/=w;c=c*(1.-r.a)+r.rgb;}}
  gl_FragColor=vec4(c+texture2D(tG,v).rgb,1.);}`, { tA: P0.tA, tO: { value: null }, tR: { value: null }, tG: { value: null }, tL: { value: null }, lpx: v2(), rt: { value: 0 }, px: P0.px, on: { value: 1 } });
const down = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 e;uniform float k;void main(){vec3 c=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=min(texture2D(tS,v+vec2(x,y)*e).rgb,vec3(30.));float g=(2.-abs(float(x)))*(2.-abs(float(y)));if(k>.5)g/=1.+max(s.r,max(s.g,s.b));c+=s*g;w+=g;}c/=w;if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,3.,l);}gl_FragColor=vec4(c,1.);}', { tS: { value: null }, e: v2(), k: { value: 0 } });
const upM = FS('varying vec2 v;uniform sampler2D tS;uniform vec2 e;void main(){vec3 c=texture2D(tS,v).rgb*4.;c+=(texture2D(tS,v+vec2(e.x,0)).rgb+texture2D(tS,v-vec2(e.x,0)).rgb+texture2D(tS,v+vec2(0,e.y)).rgb+texture2D(tS,v-vec2(0,e.y)).rgb)*2.;c+=texture2D(tS,v+e).rgb+texture2D(tS,v-e).rgb+texture2D(tS,v+vec2(e.x,-e.y)).rgb+texture2D(tS,v+vec2(-e.x,e.y)).rgb;gl_FragColor=vec4(c/16.*1.05,1.);}', { tS: { value: null }, e: v2() }); upM.blending = THREE.AdditiveBlending; upM.transparent = true;
const film = FS(`varying vec2 v;uniform sampler2D tS,tB;uniform float t,ex,ni,hurt;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  
#ifdef POT
void main(){vec3 c=aces(texture2D(tS,v).rgb*ex/.6);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}
#else
void main(){vec2 q=v-.5;float r=dot(q,q);vec3 c=vec3(texture2D(tS,v+q*r*.004).r,texture2D(tS,v).g,texture2D(tS,v-q*r*.004).b);c+=texture2D(tB,v).rgb*mix(.07,.15,ni);c*=ex*mix(1.,.66,smoothstep(.16,.62,r));c=aces(c/.6);
  c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.16);c=mix(c,c*vec3(.94,.99,1.07)+vec3(0.,.003,.012),(1.-l)*.45*ni);c+=(h1(v*vec2(913.,717.)+fract(t*3.1))-.5)*.018;gl_FragColor=vec4(c,1.);}
#endif
`, { tS: { value: null }, tB: { value: null }, t: { value: 0 }, ex: { value: 1 }, ni: { value: 0 } });
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: HT, depthBuffer: false, ...o });
X.size = () => {
  if (!X.L || !W0) return; const L = X.L, dpr = Math.min(devicePixelRatio || 1, 2); PR = (L.max ? Math.min(dpr * L.px, L.max / H0) : dpr * L.px) * scale; R3.setPixelRatio(PR); R3.setSize(W0, H0, false); W1 = Math.max(2, W0 * PR | 0); H1 = Math.max(2, H0 * PR | 0); for (const q of [A, B, AO, AB, SR, GR, ...D2]) q?.dispose(); A?.depthTexture?.dispose();
  A = rt(W1, H1, { depthBuffer: true, samples: L.aa }); A.depthTexture = new T.DepthTexture(W1, H1, T.UnsignedIntType); B = rt(W1, H1, { depthBuffer: true, samples: L.aa }); const h = X.rt > 1 ? Math.min(L.half, 1.34) : L.half; AO = rt(W1 / h, H1 / h); AB = rt(W1 / h, H1 / h); SR = rt(W1 / h, H1 / h); GR = rt(W1 / 4, H1 / 4); D2 = []; for (let i = 1; i <= 6; i++) D2.push(rt(W1 / 2 ** i, H1 / 2 ** i));
  P0.tA.value = A.texture; P0.tD.value = A.depthTexture; P0.px.value.set(1 / W1, 1 / H1); coM.uniforms.tO.value = AO.texture; coM.uniforms.tR.value = SR.texture; coM.uniforms.tG.value = GR.texture; film.uniforms.tS.value = B.texture; film.uniforms.tB.value = D2[0].texture; X.rtSize({ P0, FS, POS }, W1, H1);
}; X.hTex = () => gH; X.ltTex = () => ltRT.texture;
const sp = new THREE.Vector3(); X.render = (dt, real) => { scene.fog.density = (X.fogB || .00046) * clamp(420 / Math.max(cam.position.y, 1), .28, 1);
  if (!A) return; const L = X.L, t = U.time.value, n = U.night.value; P0.t.value = film.uniforms.t.value = UP.pcTime.value = t; P0.iP.value.copy(cam.projectionMatrixInverse); P0.P.value.copy(cam.projectionMatrix); P0.iV.value.copy(cam.matrixWorld); P0.R.value = walking ? 1.1 : clamp(view.dist * .02, 1.1, 5);
  R3.setRenderTarget(A); R3.clear(); R3.render(scene, cam);
  if (L.max) { if (typeof drawGun === 'function') { R3.setRenderTarget(A); drawGun(dt); } film.uniforms.tS.value = A.texture; film.uniforms.ni.value = n; film.uniforms.ex.value = lerp(1.06, 1.18, n); blit(film, null); } else {
  blit(aoM, AO); abM.uniforms.tS.value = AO.texture; abM.uniforms.d.value.set(1 / AO.width, 0); blit(abM, AB); abM.uniforms.tS.value = AB.texture; abM.uniforms.d.value.set(0, 1 / AO.height); blit(abM, AO);
  { const g = X.rt ? X.rtLight(blit) : null; coM.uniforms.rt.value = g ? 1 : 0; if (g) { coM.uniforms.tL.value = g; coM.uniforms.lpx.value.set(1 / g.image.width, 1 / g.image.height); } } const S_ = L.ssr || X.rt; coM.uniforms.on.value = S_ ? 1 : 0; if (S_) blit(srM, SR);
  sp.copy(U.sun.value).multiplyScalar(1000).add(cam.position).project(cam); const vis = sp.z < 1 ? 1 - smooth(.9, 1.7, Math.max(Math.abs(sp.x), Math.abs(sp.y))) : 0; grM.uniforms.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); grM.uniforms.k.value = vis * (.10 + .30 * clamp(1 - U.sun.value.y * 2, 0, 1)) * (1 - n * .75) * (1 - UP.pcOver.value); blit(grM, GR);
  blit(coM, B); if (typeof drawGun === 'function') { R3.setRenderTarget(B); drawGun(dt); }
  let s = B; D2.forEach((b, i) => { down.uniforms.tS.value = s.texture; down.uniforms.e.value.set(1 / s.width, 1 / s.height); down.uniforms.k.value = i ? 0 : 1; blit(down, b); s = b; }); const ac = R3.autoClear; R3.autoClear = false; for (let i = D2.length - 1; i > 0; i--) { upM.uniforms.tS.value = D2[i].texture; upM.uniforms.e.value.set(1 / D2[i].width, 1 / D2[i].height); blit(upM, D2[i - 1]); } R3.autoClear = ac;
  film.uniforms.ni.value = n; film.uniforms.ex.value = lerp(1, 1.12, n); blit(film, null); }
  // keep it smooth: ease the resolution down if the card is struggling, and back up when it isn't
  if (real > 0 && real < 200 && booted) { slow = slow ? slow * .97 + real * .03 : real; X.fps = 1000 / slow; if (++fr > 200) { if (slow > 26 && L.max === undefined && scale < .6 && !X.tip && walking) { X.tip = 1; toast('Running slowly? Settings has Super Potato graphics for laptops and old PCs.'); } if (slow > 21 && scale > .55) { scale = Math.max(.55, scale * .88); fr = 0; X.size(); } else if (slow < 12.5 && scale < 1 && X.auto !== false && fr > 900) { scale = Math.min(1, scale * 1.08); fr = 0; X.size(); } } }
};

// ---------- light at night. Two maps seen from above hold how much light falls on every spot: one for street lamps, shops and signs across the whole world, one around you for headlights and flashes, redrawn every frame.
// Any surface looks itself up, so light reaches roads, walls, people and cars alike, near or far.
const LW = 2048, DWN = 192, dynQ = []; let ltRT, dyRT, ltM, dyM, ltS, dyS, ltC, dyC, ltL, dyL, head, muz, coneM, haloM, litObj = null, litT = 0; const dyn = X.dyn = (x, y, z, r, warm, cool, reach, yaw, long, shape) => { if (dynQ.length < 260) dynQ.push([x, y, z, r, warm, cool, reach, yaw || 0, long || 1, shape || 0]); };
const splat = `attribute vec4 a,b,c;varying vec2 q;varying vec4 k;varying float sh;uniform vec4 vp;void main(){q=position.xy;k=b;sh=c.z;float s=sin(c.x),o=cos(c.x);vec2 l=vec2(position.x*a.w,position.y*a.w*c.y+(c.z>.5?a.w*c.y:0.));vec2 w=a.xz+vec2(l.x*o+l.y*s,-l.x*s+l.y*o);gl_Position=vec4((w-vp.xy)/vp.z,0.,1.);}`;
const splatF = 'varying vec2 q;varying vec4 k;varying float sh;void main(){float w;if(sh>.5){float y=q.y*.5+.5,x=q.x*(1.25-.55*y);float l=exp(-pow((abs(x)-.18*(.35+y))/(.10+.26*y),2.));w=l*smoothstep(0.,.10,y)*pow(1.-y,1.35)*1.5;}else{float d=length(q);if(d>=1.)discard;float e=d*2.5;w=(1./pow(1.+e*e,1.5)-.0511)*1.054;w*=smoothstep(1.,.7,d);}w=max(w,0.);if(w<.0004)discard;gl_FragColor=vec4(k.x*w,k.y*w,k.z*w*(k.x+k.y),k.w*w*(k.x+k.y));}';
function mkSplats(n) { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); for (const k of 'abc') g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); const M = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: splat, fragmentShader: splatF, uniforms: { vp: { value: new T.Vector4(0, 0, HF, 0) } }, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor })); M.frustumCulled = false; M.max = n; return M; }
function putSplats(M, L) { const g = M.geometry, n = Math.min(L.length, M.max), [a, b, c] = 'abc'.split('').map(k => g.attributes[k]); for (let i = 0; i < n; i++) { const [x, y, z, r, w, o, h, yaw, long, sh] = L[i]; a.setXYZW(i, x, y, z, r); b.setXYZW(i, w, o, y / 50, h / 10); c.setXYZW(i, yaw || 0, long || 1, sh || 0, 0); } a.needsUpdate = b.needsUpdate = c.needsUpdate = true; g.instanceCount = n; M.visible = n > 0; }
const drawMap = (sc, rt) => { const cc = new T.Color(), al = R3.getClearAlpha(); R3.getClearColor(cc); R3.setClearColor(0, 0); R3.setRenderTarget(rt); R3.clear(); const ac = R3.autoClear, sh = R3.shadowMap.needsUpdate; R3.shadowMap.needsUpdate = false; R3.autoClear = false; R3.render(sc, fsC); R3.autoClear = ac; R3.shadowMap.needsUpdate = sh; R3.setRenderTarget(null); R3.setClearColor(cc, al); };
X.litMap = () => { litT = .01; };
function buildLit() {
  const L = []; for (const [x, y, z, r] of lamps) L.push([x + Math.sin(r) * 2.2, y, z + Math.cos(r) * 2.2, 17, 1.05, .2, 8.6]);
  for (const o of W.objs) { const s = Math.sin(o.r), c = Math.cos(o.r), f = d => [o.x + s * d, o.z + c * d], put = (d, r, w, k, h = 5) => { const [x, z] = f(d); L.push([x, o.y, z, r, w, k, h]); }; if (o.t === 'shop') { const n = Math.max(1, Math.round(o.w / 6)); for (let i = 0; i < n; i++) { const u = (i + .5) / n * o.w - o.w / 2, [x, z] = f(o.d / 2 + 1.2); L.push([x + c * u, o.y, z - s * u, 6.5, .5, .32, 4.2]); } } else if (o.t === 'gas') { for (const u of [-.25, .25]) L.push([o.x + c * o.w * u + s * o.d * .22, o.y, o.z - s * o.w * u + c * o.d * .22, 11, .5, 1.1, 6]); } else if (o.t === 'sta') { const c2 = c, s2 = s; for (const z of [-12, -4, 4, 12]) L.push([o.x + c2 * 3.4 + s2 * z, o.y + o.f, o.z - s2 * 3.4 + c2 * z, 7.5, .3, .9, 5]); } else if (o.t === 'stop' && !o.m) put(.2, 4.5, .1, .8, 3); else if (o.t === 'garage') { for (const u of [-.3, 0, .3]) L.push([o.x + c * o.w * u, o.y, o.z - s * o.w * u, 14, .25, .4, 60]); } else if (['flats', 'office', 'tower', 'sky'].includes(o.t)) put(o.d / 2 + 1.5, 8, .55, .3, 4.5); else if (DEF[o.t].home) put(o.d / 2 + .8, 5, .42, .05, 3.4); else if (o.t === 'works') put(o.d / 2 + 2, 10, .3, .5, 7); else if (o.t === 'helipad' || o.t === 'park') put(0, 10, .35, .2, 5); }
  putSplats(ltM, L); drawMap(ltS, ltRT); litObj = W.objs;
}
function stepLights(dt) {
  const n = U.night.value, on = n > .12; if ((litT > 0 && (litT -= dt) <= 0) || litObj !== W.objs && !stroke && (X.lw = (X.lw || 0) + dt) > 1.2) { X.lw = 0; buildLit(); }
  const ln = smooth(.14, .8, n); ltL.color.setRGB(ln, ln, ln); coneM.visible = haloM.visible = on; if (on) { coneM.count = haloM.geometry.instanceCount = lampMesh.count; coneM.material.uniforms.k.value = ln * (.55 + X.rain * 1.5 + X.wet * .3); haloM.material.uniforms.k.value = ln * (1 + X.rain * .8); if (coneM.src !== lamps) { coneM.src = lamps; const a = haloM.geometry.attributes.o; lamps.slice(0, LMAX).forEach(([x, y, z, r], i) => { const X_ = x + Math.sin(r) * 1.62, Z_ = z + Math.cos(r) * 1.62; coneM.setMatrixAt(i, M4(X_, y + 5.8, Z_)); a.setXYZ(i, X_, y + 5.74, Z_); }); coneM.instanceMatrix.needsUpdate = a.needsUpdate = true; } }
  if (walking && flash.material.uniforms.a.value > .02 && gun) { muz.intensity = flash.material.uniforms.a.value * 22; const d = new T.Vector3(); cam.getWorldDirection(d); muz.position.copy(cam.position).addScaledVector(d, 1.1); } else muz.intensity = 0;
  head.intensity = on && walking && drv && !['boat', 'jet', 'ship', 'rc'].includes(drv.k) ? 380 * n : 0; if (head.intensity) { const s = Math.sin(drv.yaw), c = Math.cos(drv.yaw), h = drv.k === 'heli' ? 1.2 : .75; head.position.set(drv.x + s * 2.3, drv.y + h, drv.z + c * 2.3); head.target.position.set(drv.x + s * 22, drv.y + h - 1.9 - (drv.k === 'heli' ? 9 : 0), drv.z + c * 22); head.target.updateMatrixWorld(); }
  // headlights and brake lights of everything near by
  const cx = cam.position.x, cz = cam.position.z; if (on && (walking || view.dist < 260)) { const lit = (c, l) => { if (c.k === 'tank') l = 3.4; if (Math.abs(c.x - cx) > 92 || Math.abs(c.z - cz) > 92 || c.y < -5) return; const s = Math.sin(c.yaw), o = Math.cos(c.yaw); dyn(c.x + s * l, c.y, c.z + o * l, 4.6, 0, 1.25 * n, 2.6, c.yaw, 3, 1); dyn(c.x - s * (l + .7), c.y, c.z - o * (l + .7), 2.2, (c.bk > 0 ? 1.1 : .3) * n, 0, 1.4); }; for (const c of cars) if (!(c.dead > 0)) lit(c, 2.1); if (window.NET) for (const c of NET.rides()) if (!RIDE[c.k].sea && !flies(c.k)) lit(c, 2.1); }
  if (X.L.max) { dynQ.length = 0; muz.intensity = head.intensity = 0; muz.visible = head.visible = dyL.visible = false; return; } muz.visible = head.visible = true; dyL.color.setRGB(1, 1, 1); const U_ = dyM.material.uniforms.vp.value; U_.set(DWN / 2, DWN / 2, DWN / 2, 0); const Q = []; for (const q of dynQ) { if (Math.abs(q[0] - cx) > 110 || Math.abs(q[2] - cz) > 110) continue; const x = (q[0] % DWN + DWN) % DWN, z = (q[2] % DWN + DWN) % DWN, R = q[3] * (q[9] ? 2 * q[8] : 1) + 1; for (const a of [-DWN, 0, DWN]) for (const b of [-DWN, 0, DWN]) if (x + a > -R && x + a < DWN + R && z + b > -R && z + b < DWN + R) Q.push([x + a, q[1], z + b, ...q.slice(3)]); } dynQ.length = 0; const had = dyM.visible; putSplats(dyM, Q); if (Q.length || had) drawMap(dyS, dyRT); dyL.visible = true;
}
function initLights() {
  const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; ltRT = new T.WebGLRenderTarget(LW, LW, o); dyRT = new T.WebGLRenderTarget(768, 768, { ...o, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }); ltM = mkSplats(3000); dyM = mkSplats(420); ltS = new T.Scene().add(ltM); dyS = new T.Scene().add(dyM);
  // the maps travel to every lit material as the pictures of two spotlights, and the lighting code reads them by world position instead
  ltL = new T.SpotLight(0xffffff, 1, 0, .5); ltL.map = ltRT.texture; dyL = new T.SpotLight(0xffffff, 1, 0, .5); dyL.map = dyRT.texture; for (const l of [ltL, dyL]) { l.position.set(0, 900, 0); l.decay = 0; scene.add(l, l.target); }
  muz = new T.PointLight(0xffc070, 0, 22, 1.7); head = new T.SpotLight(0xfff0d0, 0, 75, .52, .7, 1.6); scene.add(muz, head, head.target);
  const add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  coneM = new T.InstancedMesh(new T.CylinderGeometry(.16, 2.9, 5.6, 28, 1, true).translate(0, -2.8, 0), new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying float h;varying vec3 n,e;varying float d;void main(){h=-position.y/5.6;vec4 w=instanceMatrix*vec4(position,1.);n=normalize(vec3(position.x,0.,position.z));e=normalize(cameraPosition-w.xyz);d=length(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float k;varying float h,d;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(vec3(e.x,0.,e.z))));float a=pow(f,2.6)*pow(max(1.-h,0.),1.7)*.13*k*smoothstep(2.,9.,d);gl_FragColor=vec4(vec3(1.,.72,.42),a);}' }), LMAX); coneM.frustumCulled = false; coneM.count = 0; coneM.renderOrder = 5;
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(LMAX * 3), 3)); g.instanceCount = 0; haloM = new T.Mesh(g, new T.ShaderMaterial({ ...add, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec3 o;varying vec2 q;varying float d;void main(){q=position.xy;vec4 e=viewMatrix*vec4(o,1.);d=-e.z;e.z+=.35;e.xy+=position.xy*max(.62,d*.0052);gl_Position=projectionMatrix*e;}', fragmentShader: 'uniform float k;varying vec2 q;varying float d;void main(){float r=length(q);if(r>1.)discard;float a=pow(1.-r,3.)*.55+exp(-r*r*40.)*.9;gl_FragColor=vec4(vec3(1.,.74,.45)*1.5,a*k*smoothstep(1.,6.,d)*smoothstep(1500.,500.,d));}' })); haloM.frustumCulled = false; haloM.renderOrder = 6; scene.add(coneM, haloM);
  const C1 = T.ShaderChunk.lights_fragment_begin, i = C1.indexOf('spotLightCoord = vSpotLightCoord'), j = C1.indexOf('#endif', i); if (i < 0) console.warn('light map patch missed'); T.ShaderChunk.lights_fragment_begin = C1.slice(0, i) + `
      { vec3 wp=vec3(dot(viewMatrix[0].xyz,geometryPosition),dot(viewMatrix[1].xyz,geometryPosition),dot(viewMatrix[2].xyz,geometryPosition))+cameraPosition; vec2 uv; float e; vec3 kw,kc;
      #if UNROLLED_LOOP_INDEX == 0
        uv=(wp.xz+${HF}.)/${S}.; e=2.5/${S}.; kw=vec3(1.,.60,.27); kc=vec3(.86,.93,1.);
      #else
        uv=wp.xz/${DWN}.; e=1.2/${DWN}.; kw=vec3(1.,.30,.10); kc=vec3(1.,.93,.80);
      #endif
        spotColor=texture2D(spotLightMap[SPOT_LIGHT_MAP_INDEX],uv); float w=spotColor.r+spotColor.g; directLight.visible=w>.0015; directLight.color=vec3(0.);
        if(directLight.visible){ float y=spotColor.b/w*50.,rc=max(spotColor.a/w*10.,.6),h=wp.y-y; vec2 g=vec2(texture2D(spotLightMap[SPOT_LIGHT_MAP_INDEX],uv+vec2(e,0.)).r+texture2D(spotLightMap[SPOT_LIGHT_MAP_INDEX],uv+vec2(e,0.)).g,texture2D(spotLightMap[SPOT_LIGHT_MAP_INDEX],uv+vec2(0.,e)).r+texture2D(spotLightMap[SPOT_LIGHT_MAP_INDEX],uv+vec2(0.,e)).g)-w;
          float in_=smoothstep(rc,rc*.45,h)*smoothstep(-4.,-1.5,h)*(1.+.5*clamp(h/rc,0.,1.)); vec3 dw=normalize(vec3(g.x*4.,.22+w*.9,g.y*4.)); directLight.direction=normalize((viewMatrix*vec4(dw,0.)).xyz+geometryNormal*.35);
          directLight.color=(kw*spotColor.r+kc*spotColor.g)*in_*spotLight.color*4.2; } }
    ` + C1.slice(j);
}

// ---------- weather
X.WE = ['Clear', 'Wet streets', 'Rain']; let rainM, rainG = null, coverT = 0;
X.setWeather = (i, now) => { X.weather = i; if (now) { X.wet = i ? 1 : 0; X.rain = i === 2 ? 1 : 0; } if (cur) applyTime(cur); };
// what the rain lands on: heights of everything around you, seen from above, so it stops at roofs, awnings and trees
const RCW = 48; let rcRT = null, rcCam = null, rcT = 0; function roofs(dt) {
  const u = rainM.material.uniforms, k = u.bs.value; if (!walking) { u.rc.value.w = 0; return; } if (!rcRT) { rcRT = new T.WebGLRenderTarget(256, 256, { depthBuffer: true }); rcRT.depthTexture = new T.DepthTexture(256, 256, T.UnsignedIntType); u.rh.value = rcRT.depthTexture; rcCam = new T.OrthographicCamera(-RCW / 2, RCW / 2, RCW / 2, -RCW / 2, 1, 200); rcCam.up.set(0, 0, -1); }
  rcT -= dt; const p = cam.position; if (rcT > 0 && Math.hypot(p.x - u.rc.value.x, p.z - u.rc.value.y) < 4 && u.rc.value.w) return; rcT = X.L.max ? 4 : .8; rcCam.position.set(p.x, p.y + 130, p.z); rcCam.lookAt(p.x, p.y, p.z); rcCam.updateMatrixWorld(); const hid = [rainM, sky, grassM, coneM, haloM].filter(m => m?.visible); for (const m of hid) m.visible = false; const sh = R3.shadowMap.needsUpdate; R3.shadowMap.needsUpdate = false; R3.setRenderTarget(rcRT); R3.clear(); R3.render(scene, rcCam); R3.setRenderTarget(null); R3.shadowMap.needsUpdate = sh; for (const m of hid) m.visible = true; u.rc.value.set(p.x, p.z, p.y + 130, 1);
}
function stepWeather(dt) {
  const w = X.weather ? 1 : 0, r = X.weather === 2 ? 1 : 0, mv = Math.abs(X.wet - w) + Math.abs(X.rain - r) > .002; X.wet += clamp(w - X.wet, -dt * .25, dt * .3); X.rain += clamp(r - X.rain, -dt * .5, dt * .5); UP.pcWet.value = X.wet; UP.pcRain.value = X.rain; UP.pcOver.value = X.rain; if (mv && cur) { applyTime(cur); X.envD = 1; } else if (X.envD) { X.envD = 0; refreshEnv(); }
  rainM.visible = X.rain > .02; rainM.geometry.instanceCount = X.L.max ? 2500 : 14000; if (rainM.visible) { rainM.material.uniforms.c.value.copy(cam.position); rainM.material.uniforms.a.value = X.rain; rainM.material.uniforms.bs.value = walking ? 1 : Math.max(1, view.dist / 14); if ((coverT -= dt) < 0) { coverT = .3; const o = walking && !!trail(cam.position.clone(), new T.Vector3(0.001, 1, 0).normalize(), 60, true).k; X.inside = o; } roofs(dt); }
  if (AC && X.rain > .02 && !rainG) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(); rainG = AC.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'lowpass'; f.frequency.value = 2400; rainG.gain.value = 0; s.connect(f).connect(rainG).connect(bus); s.start(); rainG.f = f; } if (rainG) { rainG.gain.value = X.rain * (walking ? X.inside ? .035 : .09 : .04); rainG.f.frequency.value = X.inside ? 700 : 2600; }
}

// ---------- grass that grows wherever the ground is green, drawn entirely by the graphics card
let grassM, gH, gK, gKc, gObj = null, gRd = null, gMk = 0; const MK = 2880;
function mkGrass(R) {
  const P = [], K = [], q = rng(4); for (let i = 0; i < 9; i++) { const x = (q() - .5) * .5, z = (q() - .5) * .5, h = .11 + q() * .2, a = q() * 6.28, w = .0075 + q() * .0065, lx = (q() - .5) * .2, lz = (q() - .5) * .2, dx = Math.sin(a) * w, dz = Math.cos(a) * w, p = [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [x - dx * .75 + lx * .3, h * .55, z - dz * .75 + lz * .3], [x + dx * .75 + lx * .3, h * .55, z + dz * .75 + lz * .3], [x + lx, h, z + lz]]; for (const j of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { P.push(...p[j]); K.push(p[j][1] / h); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? .94 : .24), 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 1)); const I = []; for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) if (i * i + j * j < R * R) I.push(i, j); g.setAttribute('gI', new T.InstancedBufferAttribute(new Float32Array(I), 2)); g.instanceCount = I.length / 2;
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { gH: { value: gH }, gK: { value: gK }, gC: X.gC, gM: X.gM, tN: U.tN, time: U.time, sun: U.sun, sunCol: U.sunCol, pcSD: SDF, pcTime: UP.pcTime, pcWet: UP.pcWet }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec2 gI;attribute float k;uniform highp sampler2D gH;uniform sampler2D gK,pcSD;uniform vec2 gC;uniform vec3 gM;uniform float pcTime;varying vec3 vG;varying float vK;${WIND}float gh(vec2 u){return fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453);}
    float gy(vec2 p){vec2 g=clamp((p+${HF}.)/${C}.,0.,${N}.-.001);ivec2 i=ivec2(g);vec2 f=g-vec2(i);float a=texelFetch(gH,i,0).r,b=texelFetch(gH,i+ivec2(1,0),0).r,c=texelFetch(gH,i+ivec2(0,1),0).r;if(f.x+f.y<1.)return a+(b-a)*f.x+(c-a)*f.y;float d=texelFetch(gH,i+ivec2(1,1),0).r;return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`).replace('#include <begin_vertex>', `
    vec2 ce=gC+gI,wp=(ce+vec2(gh(ce),gh(ce+7.)))*.42; float r1=gh(ce+3.),d=length(wp-gM.xy); float y=gy(wp); vec2 mu=(wp+${HF}.)/${S}.; float ok=step(6.12+r1*.25,texture2D(pcSD,mu).r)*step(.5,texture2D(gK,mu).r)*step(2.4,y)*step(y,60.); float sl=abs(gy(wp+vec2(1.,0.))-gy(wp-vec2(1.,0.)))+abs(gy(wp+vec2(0.,1.))-gy(wp-vec2(0.,1.))); ok*=step(sl,1.5);
    float sc=ok*(.7+r1*.8)*smoothstep(${(R * .42).toFixed(1)},${(R * .28).toFixed(1)},d+r1*6.)*mix(.75,1.35,texture2D(tN,wp*.02).r); float an=r1*6.283,cs=cos(an),sn=sin(an); vec3 transformed=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs)*vec3(1.+d*.02,1.,1.+d*.02)*sc;
    vec2 wi=windAt(wp); float wl=length(wi),wv=sin(pcTime*2.1+wp.x*.55+wp.y*.35+r1*2.)*.5+sin(pcTime*4.7+wp.x*1.7+r1*6.)*.22; vK=k; vec2 aw=wp-gM.xy; float ps=smoothstep(.9,.1,d); transformed.xz+=(wi*(.13+.085*wv)+vec2(wv,-wv)*.018*wl+aw/max(d,.05)*ps*.22)*k*k*sc; transformed.y*=1.-.5*ps; transformed+=vec3(wp.x,y-.02,wp.y); if(sc<.02) transformed=vec3(0.,-999.,0.);
    float a1=texture2D(tN,wp*.011).r,b1=texture2D(tN,wp*.09+.3).b; vG=mix(vec3(.040,.058,.017),mix(vec3(.150,.200,.052),vec3(.225,.250,.075),a1),k)*(.72+.56*r1); float dry=smoothstep(.44,.76,b1+r1*.12-.06); vG=mix(vG,mix(vec3(.075,.062,.028),vec3(.40,.34,.165),k)*(.75+.4*r1),dry*.55); float fw_=gh(ce+11.); if(fw_>.985&&k>.8) vG=fw_>.995?vec3(.85,.62,.10):vec3(.85,.85,.80);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vK;uniform vec3 sun,sunCol;uniform float pcWet;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG*(1.-.25*pcWet);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 Lv=normalize((viewMatrix*vec4(sun,0.)).xyz); reflectedLight.directDiffuse+=diffuseColor.rgb*sunCol*vec3(1.2,1.15,.5)*pow(max(dot(normalize(vViewPosition),-Lv),0.),4.)*vK*.55; }'); };
  const M = new T.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; M.visible = false; return M;
}
X.gC = { value: new THREE.Vector2() }; X.gM = { value: new THREE.Vector3() };
function mask() { const g = gKc.getContext('2d'), k = MK / S; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, MK, MK); g.setTransform(k, 0, 0, k, MK / 2, MK / 2); g.fillStyle = g.strokeStyle = '#000'; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) if (W.B[j * NV + i]) g.fillRect(i * C - HF - 2, j * C - HF - 2, 4.2, 4.2); for (const o of W.objs) { if (DEF[o.t].ride || o.t === 'link') continue; g.save(); g.translate(o.x, o.z); g.rotate(-o.r); g.fillRect(-o.w / 2 - .3, -o.d / 2 - .3, o.w + .6, o.d + .6 + (o.t === 'casino' ? 3.6 : 0)); g.restore(); } gK.needsUpdate = true; gObj = W.objs; gRd = W.roads; }
function stepGrass(dt) { if (!X.L.grass) { grassM.visible = false; return; } grassM.visible = walking && !(drv && flies(drv.k) && drv.y > 60); if (!grassM.visible) return; if (gH.image.data !== W.H) { gH.image.data = W.H; gH.needsUpdate = true; } if (X.hD) { X.hD = 0; gH.needsUpdate = true; } gMk -= dt; if ((gObj !== W.objs || gRd !== W.roads) && gMk < 0) { mask(); gMk = 1.5; } const px = cam.position.x, pz = cam.position.z; X.gC.value.set(Math.floor(px / .42), Math.floor(pz / .42)); X.gM.value.set(px, pz, 0); }

X.env = t => { scene.environment = t; };
X.setRT = n => { X.rtW = n; X.quality(X.qk); }; X.step = dt => { X.rtStep(dt); stepWeather(dt); stepLights(dt); stepGrass(dt); if (walking || ++fr % 5 === 0) shadowDirty = true; X.play?.(dt); };
X.quality = k => { const id = k === 'auto' || !X.LV[k] ? X.pick() : k; X.qk = id; X.L = X.LV[id]; X.rt = X.L.max ? 0 : X.rtW || 0; scale = 1; film.defines = X.L.max ? { POT: '' } : {}; film.needsUpdate = true; potato(!!X.L.max); srM?.dispose(); srM = X.rt ? mkSSR(Math.max(40, X.L.ssr || 0), 1) : X.L.ssr ? mkSSR(X.L.ssr) : null; UP.pcRt.value = X.rt ? 1 : 0; const m = Math.min(X.L.sh, R3.capabilities.maxTextureSize); sunL.shadow.mapSize.set(m, m); sunL.shadow.map?.dispose(); sunL.shadow.map = null; X.sr = m; if (grassM) { scene.remove(grassM); grassM.geometry.dispose(); grassM.material.dispose(); } grassM = mkGrass(X.L.grass); scene.add(grassM); shadowDirty = true; X.size(); };
X.init = () => {
  // light from the sky already comes from the hemisphere light, so reflections add shine only
  T.ShaderChunk.lights_fragment_maps = T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '');
  initLights(); X.gpu = ''; const auto = X.pick(); const pick0 = X.set?.gfx && X.LV[X.set.gfx] ? X.set.gfx : auto; paintSurfaces(pick0 === 'pot' ? 256 : pick0 === 'low' ? 512 : 1024);
  gH = new T.DataTexture(W.H, NV, NV, T.RedFormat, T.FloatType); gH.magFilter = gH.minFilter = T.NearestFilter; gH.needsUpdate = true; gKc = document.createElement('canvas'); gKc.width = gKc.height = MK; gK = new T.CanvasTexture(gKc); gK.flipY = false; gK.generateMipmaps = false; gK.minFilter = T.LinearFilter;
  updateGrass = () => { grass.visible = false; };
  { const f = updateTerrain; updateTerrain = (...a) => { f(...a); X.hD = 1; }; } { const f = aimSun; aimSun = (x, y, z, r) => { f(x, y, z, r); sunL.shadow.normalBias = Math.max(.03, r * 2 / X.sr * 2.2); sunL.shadow.bias = -.00012; }; }
  { const f = applyTime, G0 = new T.Color(); applyTime = v => { f(v); const r = X.rain, n = v.night; if (r > 0) { G0.setRGB(.36, .40, .45).multiplyScalar(lerp(1, .10, n)); U.top.value.lerp(G0, r * .85); G0.setRGB(.56, .60, .64).multiplyScalar(lerp(1, .12, n)); U.hor.value.lerp(G0, r * .8); scene.fog.color.copy(U.hor.value); sunL.intensity *= 1 - r * .72; hemi.intensity *= 1 - r * .18; } scene.fog.density = X.fogB = .00046 * (1 + r * 5); hemi.intensity *= lerp(.86, .74, n); if (n > .8) sunL.intensity *= .95; if (n > .15) { headMesh.material.color.multiplyScalar(1 + n * 5); bulbMesh.material.color.multiplyScalar(1 + n * 6); } tailMesh.material.color.setHex(0xe02818).multiplyScalar(1 + n * 2.5); ownTail.material.color.copy(tailMesh.material.color); }; }
  // water that mirrors what is around it, and lamp pools that hand over to real light up close
  water.material.depthWrite = true; Object.assign(water.material, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }); water.material.fragmentShader = water.material.fragmentShader.replace('pow(dist*.00052,2.)', 'pow(dist*fogD,2.)').replace('varying vec3 vW;', 'varying vec3 vW;uniform float fogD;'); water.material.uniforms.fogD = { get value() { return scene.fog.density; } };
  { const f = signMat.onBeforeCompile; signMat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('(.08+night*.95)', '(.05+night*(.30+1.7*smoothstep(.35,.9,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))))'); }; }
  for (const m of [trace.material]) Object.assign(m, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  // fuller clouds and an overcast sky
  Object.assign(sky.material.uniforms, { pcOver: UP.pcOver }); sky.material.fragmentShader = sky.material.fragmentShader.replace('varying vec3 vD;', 'varying vec3 vD;uniform float pcOver;float cf(vec2 u){return texture2D(tN,u*.045+time*.0007).r*.5+texture2D(tN,u*.13+time*.0011).r*.27+texture2D(tN,u*.37-time*.0009).b*.14+texture2D(tN,u*.9).g*.09;}').replace('uniform sampler2D tN;uniform float time,night;', '').replace('uniform float pcOver;', 'uniform sampler2D tN;uniform float time,night,pcOver;').replace(/float c=texture2D\(tN,u\*\.045[^;]*;\s*float m=[^;]*;\s*float e=[^;]*;/, 'float c=cf(u+.35*cf(u*2.1+3.)); float m=smoothstep(mix(.50,.18,pcOver),mix(.74,.40,pcOver),c)*smoothstep(.015,.2,d.y); float e=cf(u+s.xz*.34+.35*cf(u*2.1+3.))*.9+c*.1;').replace('m*.85', 'm*mix(.92,1.,pcOver)').replace('q+=sunCol*smoothstep(.9993,.9997,k)', 'q+=(1.-pcOver)*sunCol*smoothstep(.9993,.9997,k)').replace('q+=st*night*', 'q+=(1.-pcOver)*st*night*');
  { const n = 14000, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), R = rng(9), P = []; g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) P.push(R(), R(), R(), R()); g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(P), 4)); g.instanceCount = n; rainM = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { bs: { value: 1 }, rh: { value: null }, rc: { value: new T.Vector4() }, t: UP.pcTime, c: { value: new T.Vector3() }, a: { value: 0 }, near: { value: .4 }, hor: U.hor, night: U.night }, vertexShader: `attribute vec4 o;uniform float t,near,bs;uniform vec3 c;uniform vec4 rc;uniform highp sampler2D rh;varying float al;varying vec2 v;void main(){v=position.xy+.5;vec3 b=vec3(40.,26.,40.)*bs;vec3 p=o.xyz*b;p.y-=t*(17.+o.w*6.)*sqrt(bs);p.x+=t*1.6*sqrt(bs);p=mod(p-c+b*.5,b)-b*.5+c;vec4 e=viewMatrix*vec4(p,1.);float d=length(p.xz-c.xz),cv=1.;if(rc.w>.5){vec2 q=vec2(p.x-rc.x,rc.y-p.z)/48.+.5;float hh=rc.z-1.-texture2D(rh,q).r*199.;cv=step(hh-.1,p.y);}al=smoothstep(near,near+1.5,d)*smoothstep(20.*bs,9.*bs,d)*cv;vec3 dn=(viewMatrix*vec4(.08,-1.,0.,0.)).xyz;vec3 sd=normalize(cross(dn,normalize(e.xyz)));e.xyz+=dn*position.y*(.55+o.w*.45)*bs+sd*position.x*max(.008*bs,-e.z*.0019);gl_Position=projectionMatrix*e;}`, fragmentShader: 'uniform float a,night;uniform vec3 hor;varying float al;varying vec2 v;void main(){gl_FragColor=vec4(mix(vec3(1.0,1.04,1.10),vec3(.42,.44,.48),night),al*a*.55*(1.-pow(abs(v.y*2.-1.),2.))*(1.-abs(v.x*2.-1.)*.6));}' })); rainM.frustumCulled = false; rainM.renderOrder = 9; rainM.visible = false; scene.add(rainM); }
  X.quality(X.set?.gfx || 'auto'); X.controls?.();
};
X.ready = () => { X.started?.(); };
X.dbg = { get A() { return A; }, get B() { return B; }, UP, get scale() { return scale; } };
}
