// 3D-Weltall-Mindmap: Gehirn in der Mitte, Bereiche als Planeten, Unterpunkte als Monde.
// Wird per esbuild zu ../mind3d.js gebündelt (inkl. three.js).  Build: siehe README-3d.txt
import * as THREE from 'three';

const HEM='M-2,-31C-13,-39-33,-33-38,-17C-48,-12-49,6-40,12C-42,26-28,37-16,33C-10,38-4,35-2,31Z';
const FOLD='M-9,-21C-19,-21-23,-12-15,-8M-31,-7C-23,-5-21,3-29,8M-11,6C-19,8-17,18-9,18M-26,-24C-22,-27-17,-27-14,-24';

const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const ease=(k,dt)=>1-Math.exp(-k*dt);

function glowTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.45)');r.addColorStop(.6,'rgba(255,255,255,.1)');r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}

function brainTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);g.scale(4.5,4.5);
  const hem=new Path2D(HEM),fold=new Path2D(FOLD);
  const gr=g.createLinearGradient(-50,-40,50,40);gr.addColorStop(0,'#8FF5D8');gr.addColorStop(.55,'#6FB8FF');gr.addColorStop(1,'#C98BFF');
  for(const m of [1,-1]){g.save();g.scale(m,1);
    g.fillStyle='rgba(30,70,120,.42)';g.fill(hem);
    g.shadowColor='rgba(120,230,255,.9)';g.shadowBlur=9;g.strokeStyle=gr;g.lineWidth=2.1;g.lineJoin='round';g.lineCap='round';g.stroke(hem);g.stroke(fold);
    g.shadowBlur=0;g.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const PLANET_V=`varying vec3 vN;varying vec3 vWP;varying vec3 vV;varying vec3 vO;
void main(){vO=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.);vWP=wp.xyz;vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}`;
// uTy: 0 Gasriese, 1 Fels, 2 Meer mit Wolken, 3 Glutrisse
const PLANET_F=NOISE+`uniform vec3 uC;uniform vec3 uC2;uniform float uT;uniform float uDim;uniform float uSel;uniform float uTy;uniform float uSeed;uniform float uF;
varying vec3 vN;varying vec3 vWP;varying vec3 vV;varying vec3 vO;
void main(){vec3 n=normalize(vN),v=normalize(vV),p=normalize(vO);vec3 s=p*uF+uSeed;float lit=length(vWP)<1.?1.:max(dot(n,normalize(-vWP)),0.);
 vec3 deep=uC*.16+vec3(.004,.008,.02),base,glow=vec3(0.);float spec=.12;
 if(uTy<.5){float w=fbm(s*vec3(2.4,5.,2.4)+vec3(uT*.035,0.,0.));float b=.5+.5*sin(p.y*11.*uF+(w-.5)*7.+uSeed);float fine=fbm(vec3(p.y*16.,w*3.,uSeed));
  base=mix(uC*.42,uC*.95,b);base=mix(base,uC2,smoothstep(.55,.95,b)*fine*1.1);float st=length((p-normalize(vec3(.75,-.32,.6)))*vec3(1.,1.9,1.));base=mix(uC2*.95,base,smoothstep(.1,.3,st+w*.12-.06));}
 else if(uTy<1.5){float a=fbm(s*2.6),c=fbm(s*7.);float m=a*.75+c*.35;base=mix(deep*1.6,uC*.8,smoothstep(.32,.62,m));base=mix(base,uC2*.92,smoothstep(.62,.82,m));base*=.72+c*.62;}
 else if(uTy<2.5){float a=fbm(s*2.1);float land=smoothstep(.49,.54,a);base=mix(uC*.34+vec3(0.,.02,.05),mix(uC*.85,uC2*.9,fbm(s*8.)),land);spec=.75*(1.-land);
  float cl=smoothstep(.52,.74,fbm(s*vec3(3.,4.6,3.)+vec3(uT*.03,0.,uT*.018)));base=mix(base,vec3(.93,.97,1.),cl*.78);spec*=1.-cl;}
 else{float a=abs(fbm(s*2.7)-.47),c=fbm(s*8.);base=mix(uC*.1+.012,uC*.36,c);float k=smoothstep(.055,.0,a)*(.7+.3*sin(uT*.8+c*9.));glow=mix(uC,uC2,.55)*k*1.25;}
 float cam=max(dot(n,v),0.);float day=.2+.24*cam+.98*smoothstep(-.02,.9,lit);
 vec3 col=base*day+glow;float fr=pow(1.-cam,3.2);col+=mix(uC,uC2,.6)*fr*(.35+.95*lit);
 col+=vec3(1.)*pow(max(dot(reflect(-normalize(-vWP),n),v),0.),34.)*spec;
 col+=uC*uSel*.16+uC2*uSel*fr*1.1;gl_FragColor=vec4(col*uDim,1.);}`;
const ATM_F=`uniform vec3 uC;uniform float uO;varying vec3 vN;varying vec3 vWP;varying vec3 vV;varying vec3 vO;
void main(){float i=clamp(-dot(normalize(vN),normalize(vV))/.56,0.,1.);float day=.45+.75*max(dot(normalize(vN),normalize(-vWP)),0.);gl_FragColor=vec4(uC*pow(i,2.6)*day*uO,1.);}`;
const RING_V=`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const RING_F=`uniform vec3 uC;uniform vec3 uC2;uniform float uO;uniform float uSeed;varying vec2 vP;
void main(){float q=length(vP),t=(q-1.45)/1.0;float b=.5+.5*sin(q*21.+uSeed)*sin(q*8.+uSeed*2.);float gap=smoothstep(.0,.03,abs(t-.62)-.02);float a=smoothstep(0.,.08,t)*smoothstep(1.,.72,t)*(.22+.6*b)*gap;gl_FragColor=vec4(mix(uC,uC2,b)*.95,a*uO);}`;
const EDGE_V=`attribute vec3 aCol;attribute float aSide;attribute float aU;attribute float aPh;varying vec3 vC;varying float vS;varying float vU;varying float vP;
void main(){vC=aCol;vS=aSide;vU=aU;vP=aPh;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// feine Linie mit weichem Schein, darauf wandert ein Lichtpuls nach aussen
const EDGE_F=`uniform float uT;varying vec3 vC;varying float vS;varying float vU;varying float vP;
void main(){float s=abs(vS),core=exp(-s*s*46.),halo=pow(1.-s,2.6)*.2;float d=fract(vU-uT*(.1+.05*vP)+vP*7.),k=exp(-(1.-d)*8.)*smoothstep(1.,.9,d)*1.7*smoothstep(0.,.1,vU)*smoothstep(1.,.9,vU);
 float e=smoothstep(0.,.05,vU)*smoothstep(1.,.97,vU);float a=(core*.5+halo)*(.5+.5*vU)*e+k*(core*1.25+halo*2.);gl_FragColor=vec4(mix(vC,vec3(1.),k*core*.75)*a,a);}`;
const ORB_V=`attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const ORB_F=`uniform vec3 uC;uniform float uA;uniform float uS;uniform float uO;varying float vA;
void main(){float d=mod((uA-vA)*uS,6.28318)/6.28318;gl_FragColor=vec4(mix(uC,vec3(1.),exp(-d*26.)*.5),uO*(.3+3.2*exp(-d*6.5)));}`;
const SKY_F=NOISE+`varying vec3 vO;
void main(){vec3 p=normalize(vO);vec3 q=p*2.1;float w=fbm(q+3.1);float a=fbm(q*1.15+w*2.1+8.),b=fbm(q*1.7-w*1.6+21.),band=exp(-pow(dot(p,normalize(vec3(.32,.88,-.3)))*2.1,2.));
 float dust=smoothstep(.38,.62,fbm(p*5.2+w*2.4));vec3 c=vec3(.012,.022,.046);
 c+=vec3(.02,.125,.15)*smoothstep(.42,.78,a)*(.45+band);c+=vec3(.115,.05,.19)*smoothstep(.45,.8,b)*(.35+band);c+=vec3(.15,.05,.09)*pow(smoothstep(.5,.85,a*b*2.),2.)*band;c+=vec3(.045,.065,.12)*band*.55;
 c*=mix(1.,.42,dust*band);gl_FragColor=vec4(c,1.);}`;
const SKYS_F=`uniform samplerCube uS;varying vec3 vO;void main(){gl_FragColor=vec4(textureCube(uS,vO).rgb+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.,1.);}`;
const PT_V=`attribute vec3 aCol;attribute float aSize;uniform float uScale;uniform float uPR;varying vec3 vC;
void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,aSize*uScale*uPR/max(1.,-mv.z));gl_Position=projectionMatrix*mv;}`;
const PT_F=`varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC,a*a);}`;
const STAR_V=`attribute vec3 aCol;attribute float aSize;attribute float aPh;uniform float uT;uniform float uPR;varying vec3 vC;varying float vA;
void main(){vC=aCol;vA=.55+.45*sin(uT*(.6+aPh)+aPh*40.);gl_PointSize=aSize*uPR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const STAR_F=`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vC,a*vA);}`;

// --- 3D Value Noise
const hh=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
const sm=t=>t*t*(3-2*t);
function noise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=sm(x-xi),yf=sm(y-yi),zf=sm(z-zi);const l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(hh(xi,yi,zi),hh(xi+1,yi,zi),xf),l(hh(xi,yi+1,zi),hh(xi+1,yi+1,zi),xf),yf),l(l(hh(xi,yi,zi+1),hh(xi+1,yi,zi+1),xf),l(hh(xi,yi+1,zi+1),hh(xi+1,yi+1,zi+1),xf),yf),zf)}
const fold=(x,y,z)=>{const a=Math.abs(2*noise(x*.085+5,y*.085,z*.085)-1),b=Math.abs(2*noise(x*.17,y*.17+9,z*.17)-1);return Math.min(1,a*.8+b*.35)}; // 0 = Furche
// --- Gehirnform (vorne = +z, oben = +y)
function cerebrum(side,dx,dy,dz){
 const fz=Math.max(0,dz),bz=Math.max(0,-dz);
 const wz=1-.2*fz*fz-.08*bz*bz, hy=(dy>0?1:.55)*(1-.14*fz-.1*bz*bz);
 let x=23+dx*22*wz, y=5+dy*46*hy, z=dz*58;
 if(dy<0)y-=3;
 // Schläfenlappen
 const g=Math.exp(-((dz+.05)*(dz+.05)/.09+(dy+.55)*(dy+.55)/.07));y-=10*g;x+=4*g*(dx>0?1:0);
 // Stirnpol runder, Hinterhauptpol spitzer
 z+=fz>.8?3*(fz-.8):0;
 x=Math.max(3.5,x);
 return [side*x,y,z]}
function withFolds(side,dx,dy,dz,amp=1){const p=cerebrum(side,dx,dy,dz),f=fold(p[0],p[1],p[2]);const n=p.slice();
 // radial nach aussen/innen entlang Richtung vom Zentrum
 const c=[side*22,4,0],v=[p[0]-c[0],p[1]-c[1],p[2]-c[2]],l=Math.hypot(...v)||1,k=(.035+.095*f)*amp*(1)*l/l;
 return {p:[p[0]+v[0]/l*(f*4.2-1.6)*amp,p[1]+v[1]/l*(f*4.2-1.6)*amp,p[2]+v[2]/l*(f*4.2-1.6)*amp],f}}
function cereb(R){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u),dx=Math.cos(a)*r,dy=u,dz=Math.sin(a)*r;const y=-31+dy*14.5,s=.5+.5*Math.sin(y*2.1+Math.sin(dx*4)*.8);return {p:[dx*24,y,-43+dz*17],f:.15+.85*s}}
function stem(R){const t=R(),a=R()*6.283,rad=8-3*t;return {p:[Math.cos(a)*rad+2*t,-22-t*34,-12-t*10+Math.sin(a)*rad*.9],f:1}}
const brainCol=(z,part)=>{if(part==='c')return new THREE.Color(1,.55,.85);if(part==='s')return new THREE.Color(.55,.8,1);const t=Math.max(0,Math.min(1,(z+60)/120)),A=new THREE.Color(.4,.98,.85),B=new THREE.Color(.4,.7,1),C=new THREE.Color(.82,.5,1),c=new THREE.Color();return t<.5?c.copy(C).lerp(B,t*2):c.copy(B).lerp(A,(t-.5)*2)};

const BR_V=`attribute vec3 aCol;attribute float aSize;attribute float aPh;uniform float uT;uniform float uScale;uniform float uPR;uniform float uIn;varying vec3 vC;varying float vA;varying float vB;
void main(){vC=aCol;float q=clamp(uIn*1.45-aPh*.45,0.,1.),e=1.-pow(1.-q,3.),w=(1.-e)*(3.2+aPh*2.4),cw=cos(w),sw=sin(w);vec3 pp=position*(e+.32*sin(3.14159*e)*aPh);pp.xz=mat2(cw,sw,-sw,cw)*pp.xz;float tw=.5+.5*sin(uT*(1.2+aPh*2.)+aPh*30.);
 float d=length(position*vec3(1.,1.15,.8));float ring=exp(-pow((d-fract(uT*.16)*80.)/5.,2.));
 float wave=exp(-pow((position.z-sin(uT*.7)*55.)/8.,2.));
 float wave2=exp(-pow((position.y-(fract(uT*.11+.35)*100.-50.))/5.,2.))*.8;
 float spark=step(fract(uT*.33+aPh*7.),.035)*(1.-smoothstep(0.,.035,fract(uT*.33+aPh*7.)));
 vB=(ring*1.5+wave*1.1+wave2+spark*2.4)*e+(1.-e)*.5;vA=(.34+.4*tw)*min(1.,q*6.);
 vec4 mv=modelViewMatrix*vec4(pp,1.);gl_PointSize=max(1.6,aSize*(1.+.5*tw+vB*.9)*uScale*uPR/max(1.,-mv.z));gl_Position=projectionMatrix*mv;}`;
const BR_F=`varying vec3 vC;varying float vA;varying float vB;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);float core=smoothstep(.2,0.,d);
 vec3 c=vC*(.75+core*1.1)+vec3(.8,1.,1.)*vB*.9*core;gl_FragColor=vec4(c,a*a*(vA+vB*.8));}`;

export function createMind3D(host,api){
  const coarse=matchMedia('(pointer:coarse)').matches;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  let PR=Math.min(devicePixelRatio||1,2);
  renderer.setPixelRatio(PR);renderer.setClearColor(0x000000,0);
  const canvas=renderer.domElement;canvas.id='m3c';host.appendChild(canvas);
  const labels=document.createElement('div');labels.className='l3host';host.appendChild(labels);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(48,1,1,9000);
  const FOV_T=Math.tan(48/2*Math.PI/180);
  const gtex=glowTex();
  const shared={uT:{value:0},uScale:{value:600},uPR:{value:PR},uIn:{value:1}};
  let W=1,H=1;
  const resize=()=>{W=host.clientWidth||600;H=host.clientHeight||500;renderer.setSize(W,H,false);canvas.style.width='100%';canvas.style.height='100%';cam.aspect=W/H;cam.updateProjectionMatrix();shared.uScale.value=H/(2*FOV_T)};
  const ro=new ResizeObserver(resize);ro.observe(host);resize();

  // ---------- Hintergrund: Sterne + Nebel ----------
  {const n=coarse?900:1800,pos=new Float32Array(n*3),col=new Float32Array(n*3),siz=new Float32Array(n),ph=new Float32Array(n),R=rng(7);
   for(let i=0;i<n;i++){const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u),d=2200+R()*2600;pos[i*3]=Math.cos(a)*r*d;pos[i*3+1]=u*d;pos[i*3+2]=Math.sin(a)*r*d;
    const k=R(),c=k<.6?[.8,.9,1]:k<.85?[.6,.9,1]:[1,.8,.95];col.set(c,i*3);siz[i]=.8+R()*R()*3.2;ph[i]=R()}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aCol',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));
   const m=new THREE.ShaderMaterial({vertexShader:STAR_V,fragmentShader:STAR_F,uniforms:shared,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
   const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);}
  // Nebel einmal in eine Würfeltextur rechnen, danach kostet der Himmel fast nichts
  const skyRT=new THREE.WebGLCubeRenderTarget(coarse?512:1024,{generateMipmaps:false}),skyG=new THREE.SphereGeometry(1,48,32);
  {const s=new THREE.Scene(),m=new THREE.ShaderMaterial({defines:{OCT:6},vertexShader:PLANET_V,fragmentShader:SKY_F,side:THREE.BackSide,depthWrite:false});const k=new THREE.Mesh(skyG,m);k.scale.setScalar(10);s.add(k);new THREE.CubeCamera(.1,50,skyRT).update(renderer,s);m.dispose()}
  const sky=new THREE.Mesh(skyG,new THREE.ShaderMaterial({vertexShader:PLANET_V,fragmentShader:SKYS_F,uniforms:{uS:{value:skyRT.texture}},side:THREE.BackSide,depthWrite:false,depthTest:false}));sky.scale.setScalar(6000);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

  // ---------- Gehirn (Zentrum) ----------
  const brain=new THREE.Group();scene.add(brain);
  const bSpr={scale:{setScalar(){}}};
  const bGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:0x6fe8ff,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));bGlow.scale.setScalar(420);brain.add(bGlow);
  const bGlow2=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:0xb48cff,transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending}));bGlow2.scale.setScalar(700);brain.add(bGlow2);
  const bCore=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:0xffffff,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));bCore.scale.setScalar(26);brain.add(bCore);
  const shock=[0,1].map(i=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:0x8ff5d8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));brain.add(s);return s});
  const bnet=new THREE.Group();brain.add(bnet);bnet.scale.setScalar(1.7);
  {const R=rng(5),n=coarse?5200:11000,P=[];let guard=0;
   const rd=()=>{const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);return[Math.cos(a)*r,u,Math.sin(a)*r]};
   while(P.length<n&&guard++<n*8){const side=R()<.5?-1:1,d=rd(),w=withFolds(side,d[0],d[1],d[2],1.6);if(w.f<.16&&R()<.85)continue;P.push({p:w.p,f:w.f,part:'h'})}
   for(let i=0;i<n*.17;i++){const c=cereb(R);if(c.f<.35&&R()<.7)continue;P.push({p:c.p,f:c.f,part:'c'})}
   for(let i=0;i<n*.08;i++)P.push({p:stem(R).p,f:1,part:'s'});
   const N=P.length,pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N),ph=new Float32Array(N);
   P.forEach((q,i)=>{pos.set(q.p,i*3);const c=brainCol(q.p[2],q.part);col.set([c.r,c.g,c.b],i*3);siz[i]=.62*(.5+R()*R()*2+(q.f>.6?.4:0));ph[i]=R()});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aCol',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));
   const pts=new THREE.Points(g,new THREE.ShaderMaterial({vertexShader:BR_V,fragmentShader:BR_F,uniforms:shared,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;bnet.add(pts)}
  const cloud=null;

  // ---------- Daten ----------
  const SEG=22;let nodes=[],byId={},edgeMesh=null,rings=[],sig='',dynObjs=[];
  const sel={id:null},st={lastR:0,calm:false,hover:null,focus:null,tScale:1,tour:false,tourI:0,tourT:0};
  const V=new THREE.Vector3(),V2=new THREE.Vector3(),V3=new THREE.Vector3();

  const GEO=new THREE.SphereGeometry(1,coarse?40:64,coarse?26:42),GEOR=new THREE.RingGeometry(1.45,2.45,coarse?72:128,1);
  function planet(color,c2,ty,seed,radius,ring){const u={uC:{value:color},uC2:{value:c2},uT:shared.uT,uDim:{value:1},uSel:{value:0},uTy:{value:ty},uSeed:{value:seed},uF:{value:radius<12?.55:radius<22?.8:1}};color=u.uC.value=color.clone().convertLinearToSRGB();c2=u.uC2.value=c2.clone().convertLinearToSRGB();
    const mesh=new THREE.Mesh(GEO,new THREE.ShaderMaterial({defines:{OCT:coarse?3:4},vertexShader:PLANET_V,fragmentShader:PLANET_F,uniforms:u}));mesh.scale.setScalar(radius);
    const atm=new THREE.Mesh(GEO,new THREE.ShaderMaterial({vertexShader:PLANET_V,fragmentShader:ATM_F,uniforms:{uC:{value:color.clone().lerp(c2,.4)},uO:{value:1}},side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));atm.scale.setScalar(1.2);mesh.add(atm);
    let rg=null;if(ring){rg=new THREE.Mesh(GEOR,new THREE.ShaderMaterial({vertexShader:RING_V,fragmentShader:RING_F,uniforms:{uC:{value:color},uC2:{value:c2},uO:{value:1},uSeed:{value:seed}},side:THREE.DoubleSide,transparent:true,depthWrite:false}));rg.rotation.set(1.25,.28,0)}
    return{mesh,atm,rg}}
  function orbitLine(color,R,dir,plane){const n=160,pos=new Float32Array((n+1)*3),an=new Float32Array(n+1);for(let i=0;i<=n;i++){const a=i/n*6.28318;an[i]=a;if(plane)pos.set([Math.sin(a)*R,Math.cos(a)*R,0],i*3);else pos.set([Math.cos(a)*R,0,Math.sin(a)*R],i*3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aA',new THREE.BufferAttribute(an,1));
    return new THREE.Line(g,new THREE.ShaderMaterial({vertexShader:ORB_V,fragmentShader:ORB_F,uniforms:{uC:{value:color},uA:{value:0},uS:{value:dir},uO:{value:.2}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}))}
  function clearData(){for(const o of dynObjs){scene.remove(o);o.traverse&&o.traverse(x=>{if(x.geometry&&x.geometry!==GEO&&x.geometry!==GEOR)x.geometry.dispose();if(x.material){x.material.map&&0;x.material.dispose&&x.material.dispose()}})}dynObjs=[];labels.innerHTML='';nodes=[];byId={};edgeMesh=null;rings=[]}

  function sync(N,PL){
    PL=PL||{};const rel2=k=>{const pk=N[k].par&&N[N[k].par]?N[k].par:'root',a=PL[k]||[0,0],b=PL[pk]||[0,0];return [a[0]-b[0],a[1]-b[1]]};
    const ids=Object.keys(N);
    const s=ids.map(k=>{const r=rel2(k);return k+'|'+(N[k].par||'root')+'|'+(N[k].t||'')+'|'+(N[k].note?1:0)+'|'+api.color(N,k)+'|'+Math.round(r[0]/6)+','+Math.round(r[1]/6)}).sort().join(';');
    if(s===sig)return;sig=s;clearData();
    const dep={};ids.forEach(k=>dep[k]=api.depth(N,k));
    ids.sort((a,b)=>dep[a]-dep[b]||a.localeCompare(b));
    const kidsOf={};ids.forEach(k=>{const p=N[k].par&&N[N[k].par]?N[k].par:'root';(kidsOf[p]=kidsOf[p]||[]).push(k)});
    for(const k of ids){
      const p=N[k].par&&N[N[k].par]?N[k].par:'root',sibs=kidsOf[p],j=sibs.indexOf(k),m=sibs.length,d=dep[k],R=rng(hash(k)),kc=(kidsOf[k]||[]).length;
      const par=p==='root'?null:byId[p];
      const radius=d===0?34:d===1?13+Math.min(kc,6)*1.1:d===2?8.6:6.6;
      const pr=par?par.radius:0;
      const rv=rel2(k),dist2=Math.hypot(rv[0],rv[1])||180;
      const orbitR=d===0?Math.max(260,dist2*2.1)*(W<H?.72:1):Math.max(pr*1.8+30,dist2*.95);
      const tilt=d===0?.18+R()*.42:.3+R()*1.1,az=R()*6.283;
      const n=new THREE.Vector3(Math.sin(tilt)*Math.cos(az),Math.cos(tilt),Math.sin(tilt)*Math.sin(az)).normalize();
      const u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),v=new THREE.Vector3().crossVectors(n,u).normalize();
      const speed=(d===0?.05+R()*.025:d===1?.15+R()*.08:.26+R()*.1)*(R()<.2?-1:1);
      const phase=(rv[0]||rv[1])?Math.atan2(rv[1],rv[0]):(j/m)*6.283+R()*.7;
      const vr=d===0?j%4:hash(k)%4,color=new THREE.Color(api.color(N,k)),c2=color.clone().lerp(new THREE.Color(1,1,1),.35+R()*.3);{const hsl={};color.getHSL(hsl);c2.offsetHSL((R()-.5)*.16,.05,.06)}
      const o={id:k,par:p,d,radius,orbitR,u,v,n,speed,phase,color,c2,pos:new THREE.Vector3(),kc,dim:1,dimG:1,sx:0,sy:0,pxR:10,vis:true,selA:0,text:api.text(N[k].t||''),note:!!N[k].note,kids:kidsOf[k]||[]};
      o.parent=par||null;
      o.vr=vr;o.spin=(.12+R()*.16)*(R()<.3?-1:1);const pl=planet(color,c2,d===0?[0,2,0,3,1][j%5]:vr,R()*40+3,radius,d===0?j%2===0:d===1&&vr===0&&R()<.5);
      o.mesh=pl.mesh;o.atm=pl.atm;o.rg=pl.rg;o.mesh.rotation.z=(R()-.5)*.7;o.mesh.userData.id=k;
      o.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color,transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending}));o.glowS=radius*(d===0?6.4:5.6);
      scene.add(o.mesh,o.glow);dynObjs.push(o.mesh,o.glow);if(o.rg){o.rg.scale.setScalar(radius);scene.add(o.rg);dynObjs.push(o.rg)}
      // Umlaufbahn mit Lichtschweif hinter dem Planeten
      const ring=orbitLine(color,orbitR,speed<0?-1:1);ring.matrixAutoUpdate=false;ring.userData.basis=new THREE.Matrix4().makeBasis(u,n,v);o.ring=ring;scene.add(ring);dynObjs.push(ring);rings.push(o);
      // Label
      const el=document.createElement('div');el.className='l3 d'+Math.min(d,2);el.style.setProperty('--c','#'+color.getHexString());el.textContent=o.text;if(o.note){const dt=document.createElement('i');el.appendChild(dt)}labels.appendChild(el);o.el=el;
      nodes.push(o);byId[k]=o}
    EXT=TOP=0;for(const o of nodes){if(!o.parent)TOP=Math.max(TOP,o.orbitR);let e=o.orbitR+o.radius*2,q=o.parent;while(q){e+=q.orbitR;q=q.parent}EXT=Math.max(EXT,e)};if(!firstFit&&nodes.length){firstFit=1;C.gdist=DEF();C.dist=C.gdist*1.5}
    // Kanten (Lichtbahnen) + Impulse
    const E=nodes.length,VN=(SEG+1)*2;const pos=new Float32Array(E*VN*3),col=new Float32Array(E*VN*3),side=new Float32Array(E*VN),uu=new Float32Array(E*VN),ph=new Float32Array(E*VN),idx=new Uint32Array(E*SEG*6);
    for(let i=0;i<E;i++)for(let q=0;q<=SEG;q++){const b=i*VN+q*2;side[b]=-1;side[b+1]=1;uu[b]=uu[b+1]=q/SEG;ph[b]=ph[b+1]=(i*.37)%1;if(q<SEG)idx.set([b,b+1,b+3,b,b+3,b+2],(i*SEG+q)*6)}
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));eg.setAttribute('aCol',new THREE.BufferAttribute(col,3).setUsage(THREE.DynamicDrawUsage));eg.setAttribute('aSide',new THREE.BufferAttribute(side,1));eg.setAttribute('aU',new THREE.BufferAttribute(uu,1));eg.setAttribute('aPh',new THREE.BufferAttribute(ph,1));eg.setIndex(new THREE.BufferAttribute(idx,1));
    edgeMesh=new THREE.Mesh(eg,new THREE.ShaderMaterial({vertexShader:EDGE_V,fragmentShader:EDGE_F,uniforms:shared,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,side:THREE.DoubleSide}));edgeMesh.frustumCulled=false;scene.add(edgeMesh);dynObjs.push(edgeMesh);
    if(IN){introPlan();introStep(0)}
    updateOrbits(T);
  }

  // ---------- Start-Animation: Gehirn entsteht, Planeten fliegen aus ihm heraus auf ihre Bahn, Monde aus den Planeten ----------
  let IN=null; // {t,v,end}, null = fertig
  const c01=x=>x<0?0:x>1?1:x,eo=x=>1-Math.pow(1-c01(x),3),back=x=>{x=c01(x);return x===0?0:1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)};
  function introPlan(){const cnt={};let end=2;for(const o of nodes){const i=cnt[o.par]=(cnt[o.par]||0)+1,m=o.parent?o.parent.kids.length:nodes.filter(x=>!x.parent).length;
      o.t0=(o.parent?o.parent.t0+.72:.85)+(i-1)*Math.min(.09,.5/m);o.dur=o.d===0?1.25:.85;end=Math.max(end,o.t0+o.dur+.3)}IN.end=end}
  function introStep(dt){if(!IN)return;IN.t+=dt*IN.v;if(IN.t>=IN.end)IN=null;shared.uIn.value=IN?c01(IN.t/1.05):1;
    for(const o of nodes){const x=IN?(IN.t-o.t0)/o.dur:1;o.gr=IN?eo(x):1;o.sc=Math.max(.001,IN?back(x*1.25):1)*o.radius;o.mesh.scale.setScalar(o.sc);if(o.rg)o.rg.scale.setScalar(o.sc)}}
  let T=0;
  function updateOrbits(t){
    for(const o of nodes){const g=o.gr===undefined?1:o.gr,a=o.phase+o.speed*t-(1-g)*1.7*Math.sign(o.speed),pp=o.parent?o.parent.pos:null,r=Math.max(.001,o.orbitR*g);
      o.pos.set(0,0,0).addScaledVector(o.u,Math.cos(a)*r).addScaledVector(o.v,Math.sin(a)*r);if(pp)o.pos.add(pp);
      o.mesh.position.copy(o.pos);o.glow.position.copy(o.pos);o.mesh.rotation.y=o.spin*t;if(o.rg)o.rg.position.copy(o.pos);o.ring.material.uniforms.uA.value=a;
      o.ring.matrix.copy(o.ring.userData.basis);if(g<1)o.ring.matrix.scale(V.setScalar(Math.max(.001,g)));if(pp)o.ring.matrix.setPosition(pp);
      o.ring.matrixWorldNeedsUpdate=true;o.ring.updateMatrixWorld(true)}
  }

  // ---------- Kamera ----------
  const C={yaw:.6,pitch:.55,dist:760,tx:0,ty:0,tz:0,gyaw:.6,gpitch:.55,gdist:760,gt:new THREE.Vector3(),vyaw:0,vpitch:0,free:new THREE.Vector3()};
  let EXT=0,TOP=0,firstFit=0;
  const DEF=()=>{const base=Math.max(560,Math.min(1100,(W<H?1560:900))),asp=Math.max(.3,Math.min(1.6,W/Math.max(1,H)));return W>=H?Math.min(1900,Math.max(base,TOP*1.7)):Math.min(3600,Math.max(base,EXT*1.2/(.445*asp)))};
  C.dist=C.gdist=DEF()*1.5;C.gdist=DEF();
  function setFocus(id){
    st.focus=id;const o=id&&byId[id];
    if(id==='root'){C.gdist=520;return}
    if(!id||!o){C.free.set(0,0,0);C.gdist=DEF();return}
    C.gdist=o.d===0?560:o.d===1?380:260;
  }
  let relD=null;
  function related(id){const s=new Set();relD=new Map();if(!id)return null;
    if(id==='root'){nodes.forEach(o=>{s.add(o.id);relD.set(o.id,o.d+1)});s.add('root');relD.set('root',0);return s}
    s.add(id);relD.set(id,0);
    const walk=(x,d)=>{for(const k of x.kids){s.add(k);relD.set(k,d);byId[k]&&walk(byId[k],d+1)}};byId[id]&&walk(byId[id],1);return s}
  let rel=null;

  function project(o){V.copy(o.pos).project(cam);o.sx=(V.x*.5+.5)*W;o.sy=(-V.y*.5+.5)*H;o.behind=V.z>1;V2.copy(o.pos).sub(cam.position);const dz=V2.dot(V3.set(0,0,-1).applyQuaternion(cam.quaternion));o.dz=dz;o.pxR=dz>1?o.radius*(H/2)/(FOV_T*dz):1}

  function hitTest(px,py){
    let best=null,bd=1e9;
    // Gehirn
    {V.set(0,0,0).project(cam);const bx=(V.x*.5+.5)*W,by=(-V.y*.5+.5)*H,dz=V2.set(0,0,0).sub(cam.position).dot(V3.set(0,0,-1).applyQuaternion(cam.quaternion)),r=dz>1?56*(H/2)/(FOV_T*dz):20,d=Math.hypot(px-bx,py-by);if(V.z<1&&d<Math.max(r,coarse?34:24)){best='root';bd=d-r}}
    for(const o of nodes){if(o.behind)continue;const r=Math.max(o.pxR+(coarse?16:9),coarse?26:16),d=Math.hypot(px-o.sx,py-o.sy);if(d<r&&d-r<bd){best=o.id;bd=d-r}}
    return best}

  // ---------- Eingabe ----------
  const ptrs=new Map();let down=null,pinch0=0,lastMid=null,panMode=false;
  canvas.style.touchAction='none';canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();api.lost&&api.lost()});
  const clampD=d=>Math.max(45,Math.min(2400,d));
  function rayPoint(px,py){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(px/W*2-1,-(py/H)*2+1),cam);
    const tgt=new THREE.Vector3(C.tx,C.ty,C.tz),nrm=cam.position.clone().sub(tgt).normalize(),pl=new THREE.Plane().setFromNormalAndCoplanarPoint(nrm,tgt),out=new THREE.Vector3();return ray.ray.intersectPlane(pl,out)?out:tgt}
  function releaseFocus(){if(st.focus){C.free.set(C.tx,C.ty,C.tz);st.focus=null}}
  function zoomAt(px,py,f,keepFocus){
    const nd=clampD(C.gdist/f),k=1-nd/C.gdist;
    if(!keepFocus){releaseFocus();
      if(k>0){let p=null,bd=90;for(const o of nodes){if(o.behind)continue;const d=Math.hypot(px-o.sx,py-o.sy);if(d<bd){bd=d;p=o.pos.clone()}}
        if(!p)p=rayPoint(px,py);C.free.lerp(p,Math.min(.65,k*1.15))}
      else C.free.multiplyScalar(1+Math.max(-.3,k*.6));
      if(C.free.length()>1100)C.free.setLength(1100)}
    C.gdist=nd}
  function panBy(dx,dy){releaseFocus();const s=C.dist*2*FOV_T/H,e=cam.matrixWorld.elements;
    C.free.x+=(-e[0]*dx+e[4]*dy)*s;C.free.y+=(-e[1]*dx+e[5]*dy)*s;C.free.z+=(-e[2]*dx+e[6]*dy)*s;if(C.free.length()>1100)C.free.setLength(1100)}
  canvas.addEventListener('pointerdown',e=>{api.active();ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{canvas.setPointerCapture(e.pointerId)}catch(_){}
    panMode=e.button===2||e.shiftKey;
    if(ptrs.size===1)down={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);lastMid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};down=null}});
  canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);const r=canvas.getBoundingClientRect();
    if(!p){const h=hitTest(e.clientX-r.left,e.clientY-r.top);if(h!==st.hover){st.hover=h;api.hover&&api.hover(h);canvas.style.cursor=h?'pointer':'grab'}return}
    api.active();const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      if(pinch0>0&&d>0)zoomAt(mid.x-r.left,mid.y-r.top,d/pinch0);pinch0=d;
      if(lastMid)panBy(mid.x-lastMid.x,mid.y-lastMid.y);lastMid=mid;return}
    if(down)down.moved+=Math.abs(dx)+Math.abs(dy);
    if(panMode){panBy(dx,dy);return}
    C.gyaw-=dx*.0058;C.gpitch=Math.max(-1.3,Math.min(1.3,C.gpitch+dy*.0058));C.vyaw=-dx*.0058;C.vpitch=dy*.0058;canvas.style.cursor='grabbing'});
  const up=e=>{const had=ptrs.delete(e.pointerId);if(!had)return;canvas.style.cursor='grab';
    if(down&&down.moved<8&&performance.now()-down.t<450&&ptrs.size===0&&!panMode){const r=canvas.getBoundingClientRect(),id=hitTest(e.clientX-r.left,e.clientY-r.top);api.select(id,true);setFocus(id)}
    down=null;if(ptrs.size<2){pinch0=0;lastMid=null}};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();ctrl.skip();api.active();const r=canvas.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0012)))},{passive:false});

  // ---------- Bildschirmschoner: flug | uhr | gehirn ----------
  let dial=null;
  function buildDial(){dial=new THREE.Group();scene.add(dial);const c=x=>new THREE.Color(x);dial.userData.h=[];
    const mk=(col,c2,ty,seed,rad,R,ring,o)=>{const p=planet(c(col),c(c2),ty,seed,rad,ring),l=orbitLine(c(col),R,1,true);l.material.uniforms.uO.value=o;dial.add(p.mesh,l);if(p.rg){p.rg.scale.setScalar(rad);dial.add(p.rg)}
      const g=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,color:c(col),transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending}));g.scale.setScalar(rad*6);dial.add(g);dial.userData.h.push({p,l,g,R})};
    mk(0xa78bfa,0xe6dcff,0,5,24,190,true,.3);mk(0x27dce7,0xd8fbff,2,11,17,272,false,.3);mk(0xffac45,0xffe6bf,1,19,6,338,false,.2);
    const n=60,pos=[],col=[];for(let i=0;i<n;i++){const a=i/n*6.28318,big=i%5===0,q=i%15===0,r0=big?(q?356:362):366,r1=q?388:376,k=q?.95:big?.6:.24;for(const R of[r0,r1]){pos.push(Math.sin(a)*R,Math.cos(a)*R,0);col.push(k*.8,k*.93,k)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));dial.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})))}
  function dialTick(){const d=new Date(),s=d.getSeconds()+d.getMilliseconds()/1000,m=d.getMinutes()+s/60,hr=d.getHours()%12+m/60;
    [hr/12,m/60,s/60].forEach((f,i)=>{const a=f*6.28318,q=dial.userData.h[i],x=Math.sin(a)*q.R,y=Math.cos(a)*q.R;q.p.mesh.position.set(x,y,0);q.g.position.set(x,y,0);if(q.p.rg)q.p.rg.position.set(x,y,0);q.p.mesh.rotation.y=T*.25;q.l.material.uniforms.uA.value=a})}
  function saverCam(now){const asp=W/Math.max(1,H);
    if(st.sv==='uhr'){if(!dial)buildDial();dialTick();C.gyaw=Math.sin(now*.00013)*.36;C.gpitch=.1+Math.sin(now*.00019)*.17;C.gdist=Math.max(1090,470/(.445*Math.min(1,asp)));C.free.set(0,asp<1?-60:-66,0)}
    else if(st.sv==='gehirn'){C.gyaw+=.0011;C.gpitch=.14+Math.sin(now*.00021)*.16;C.gdist=(440+Math.sin(now*.00016)*50)/Math.min(1,asp*1.25);C.free.set(0,asp<1?-46:-44,0)}}

  // ---------- Frame ----------
  let raf=0,last=0,running=false,fpsA=60,lowT=0,t0=performance.now();
  function frame(now){
    if(!running)return;raf=requestAnimationFrame(frame);
    const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;
    if(st.calm&&!ptrs.size&&Math.abs(C.yaw-C.gyaw)+Math.abs(C.pitch-C.gpitch)+Math.abs(Math.log(C.dist/C.gdist))+Math.abs(C.tx-C.gt.x)<.004&&now-st.lastR<120)return;st.lastR=now;
    fpsA+=(1/dt-fpsA)*.05;
    if(fpsA<28&&PR>1){lowT+=dt;if(lowT>2){PR=1;renderer.setPixelRatio(1);shared.uPR.value=1;resize();lowT=0}}else lowT=0;
    // Zeit
    const selId=api.getSel();
    const target=st.calm?0:selId?(selId==='root'?.35:.3):1;st.tScale+=(target-st.tScale)*ease(2.5,dt);
    if(st.calm&&st.tScale<.03)st.tScale=0;T+=dt*st.tScale;shared.uT.value=T;
    // Tour
    if(st.tour&&now>st.tourT){const list=[null];const tops=nodes.filter(o=>o.d===0);const dfs=(id)=>{list.push(id);let c=0;for(const k of (byId[id]&&byId[id].kids)||[]){if(c++<5)dfs(k)}};tops.forEach(t=>{dfs(t.id);list.push(null)});
      const id=list[st.tourI++%list.length];if(id===null){st.focus=null;C.free.set(0,0,0);C.gdist=DEF()*1.05}else setFocus(id);st.tourT=now+(st.sv?(id===null?9000:8000):id===null?4200:5200)}
    introStep(dt);updateOrbits(T);
    if(st.sv)saverCam(now);
    // Kamera
    if(!ptrs.size){C.gyaw+=C.vyaw;C.gpitch=Math.max(-1.3,Math.min(1.3,C.gpitch+C.vpitch));C.vyaw*=Math.pow(.02,dt);C.vpitch*=Math.pow(.02,dt);if(!selId&&!st.tour&&!st.calm)C.gyaw+=dt*.025;if(st.tour)C.gyaw+=dt*.06}
    const f=st.focus&&byId[st.focus];C.gt.copy(f?f.pos:C.free);
    const k=ease(st.sv==='flug'?1.1:IN?.12+4.2*Math.pow(c01(IN.t/3),2):5,dt),kt=ease(st.sv==='flug'?1.3:4,dt);C.yaw+=(C.gyaw-C.yaw)*k;C.pitch+=(C.gpitch-C.pitch)*k;C.dist*=Math.pow(C.gdist/C.dist,k);
    C.tx+=(C.gt.x-C.tx)*kt;C.ty+=(C.gt.y-C.ty)*kt;C.tz+=(C.gt.z-C.tz)*kt;
    cam.position.set(C.tx+C.dist*Math.cos(C.pitch)*Math.sin(C.yaw),C.ty+C.dist*Math.sin(C.pitch),C.tz+C.dist*Math.cos(C.pitch)*Math.cos(C.yaw));cam.lookAt(C.tx,C.ty,C.tz);cam.updateMatrixWorld();
    // Auswahl-Hervorhebung
    const hid=selId||st.hover||(st.tour&&st.focus&&st.focus!=='root'?st.focus:null);
    if(hid!==sel.id){sel.id=hid;rel=related(hid);const fs=[19,15,13,12,11];for(const o of nodes){const r=rel?relD.get(o.id):undefined;o.el.style.fontSize=r!==undefined?fs[Math.min(r,4)]+'px':''}}
    for(const o of nodes){const on=!rel||rel.has(o.id),h=st.hover===o.id;o.dimG=on?1:st.sv?.5:.1;o.dim+=(o.dimG-o.dim)*ease(5,dt);o.selA+=(((selId===o.id)||h?1:0)-o.selA)*ease(8,dt);
      const u=o.mesh.material.uniforms;u.uDim.value=o.dim;u.uSel.value=o.selA;o.atm.material.uniforms.uO.value=o.dim*(1+o.selA*.8);if(o.rg)o.rg.material.uniforms.uO.value=o.dim;
      const pulseS=1+.07*Math.sin(T*1.6+o.phase*3);o.glow.scale.setScalar(o.glowS*pulseS*(1+o.selA*.35)*Math.max(.001,o.gr===undefined?1:o.sc/o.radius));o.glow.material.opacity=(.26+o.selA*.4)*o.dim;
      o.ring.material.uniforms.uO.value=(o.d===0?.2:.13)*(on?1:.3)*(1+o.selA)*(IN?o.gr**3:1)}
    // Gehirn
    {const s=1+.04*Math.sin(T*1.8),hb=Math.pow(Math.max(0,Math.sin(T*2.6)),6);bnet.scale.setScalar(1.7*s);bCore.scale.setScalar(24+hb*20);bCore.material.opacity=.65+.3*hb;if(IN){const f=Math.exp(-Math.pow((IN.t-.95)/.2,2));bCore.scale.setScalar(26*eo(IN.t/.3)+80*f+hb*20);bCore.material.opacity=1}bGlow.material.opacity=(.4+.2*Math.sin(T*1.8)+hb*.25)*(rel&&selId!=='root'?.7:1)*shared.uIn.value;bGlow2.material.opacity=.25*shared.uIn.value;brain.rotation.y=-1.1+Math.sin(T*.22)*.85;brain.rotation.x=.08;
      shock.forEach((sp,i)=>{const ph=((T*.22+i*.5)%1);sp.scale.setScalar(110+ph*380);sp.material.opacity=(1-ph)*(1-ph)*.34;if(IN){const u=c01((IN.t-.92-i*.2)/1.3);sp.scale.setScalar(120+eo(u)*1500);sp.material.opacity=u>0?Math.pow(1-u,2)*.55:0}})}
    // Kanten
    if(edgeMesh&&nodes.length){const P=edgeMesh.geometry.attributes.position.array,Cc=edgeMesh.geometry.attributes.aCol.array,cp=cam.position,VN=(SEG+1)*2;
     nodes.forEach((o,i)=>{const a=o.parent?o.parent.pos:V2.set(0,0,0),b=o.pos,pa=o.parent?o.parent.color:BR,w=(o.d===0?5.2:o.d===1?3.4:2.3)*(1+o.selA*.5);
       const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz)||1,ra=Math.min(.6,(o.parent?o.parent.radius:34)/len),rb=Math.min(.4,o.radius/len);
       // Bogen quer zur Bahnebene
       V.set(dx,dy,dz).cross(o.n).normalize().multiplyScalar(len*(i%2?.15:-.15));const cx=a.x+dx*.5+V.x,cy=a.y+dy*.5+V.y+len*.05,cz=a.z+dz*.5+V.z;
       const pd=o.parent?o.parent.dim:1,dm=(IN?Math.min(1,o.gr*2.5)*(1+1.4*(1-o.gr)):1)*Math.min(pd,o.dim)*(rel&&rel.has(o.id)&&rel.has(o.par==='root'?'root':o.par)?1.35:1);
       for(let q=0;q<=SEG;q++){const e=ra*.8+(1-ra*.8-rb*1.02)*q/SEG,f=1-e,px=f*f*a.x+2*f*e*cx+e*e*b.x,py=f*f*a.y+2*f*e*cy+e*e*b.y,pz=f*f*a.z+2*f*e*cz+e*e*b.z;
         const tx=2*f*(cx-a.x)+2*e*(b.x-cx),ty=2*f*(cy-a.y)+2*e*(b.y-cy),tz=2*f*(cz-a.z)+2*e*(b.z-cz),ex=cp.x-px,ey=cp.y-py,ez=cp.z-pz;
         let sx=ey*tz-ez*ty,sy=ez*tx-ex*tz,sz=ex*ty-ey*tx;const l=w*(1.15-.35*e)*Math.min(1,Math.hypot(ex,ey,ez)/320)/(Math.hypot(sx,sy,sz)||1);sx*=l;sy*=l;sz*=l;
         const j=(i*VN+q*2)*3,m=q/SEG;P[j]=px-sx;P[j+1]=py-sy;P[j+2]=pz-sz;P[j+3]=px+sx;P[j+4]=py+sy;P[j+5]=pz+sz;
         Cc[j]=Cc[j+3]=(pa.r+(o.color.r-pa.r)*m)*dm;Cc[j+1]=Cc[j+4]=(pa.g+(o.color.g-pa.g)*m)*dm;Cc[j+2]=Cc[j+5]=(pa.b+(o.color.b-pa.b)*m)*dm}});
     edgeMesh.geometry.attributes.position.needsUpdate=true;edgeMesh.geometry.attributes.aCol.needsUpdate=true}
    sky.position.copy(cam.position);
    renderer.render(scene,cam);
    // Beschriftungen (mit Überlappungs-Vermeidung)
    V.set(0,0,0).project(cam);const bsx=(V.x*.5+.5)*W,bsy=(-V.y*.5+.5)*H,dB=cam.position.length();
    const cand=[];
    for(const o of nodes){project(o);
      const near=o.d===0||o.dz<(o.d===1?2200:520);const sh=hid&&rel?rel.has(o.id):true;
      const show=(!IN||o.gr>.93)&&!o.behind&&o.dz>4&&near&&(!hid||sh||o.d===0);
      if(!show){if(o.vis){o.el.style.opacity=0;o.vis=false}continue}
      cand.push(o)}
    cand.sort((a,b)=>((b.id===selId||b.id===st.hover)-(a.id===selId||a.id===st.hover))||a.d-b.d||a.dz-b.dz);
    const placed=[];
    for(const o of cand){const el=o.el,w=o.text.length*(o.d===0?10:7.2)+10,h=o.d===0?24:18,x0=o.sx-w/2,y0=o.sy+o.pxR+5;
      const must=o.id===selId||o.id===st.hover;let hit=false;if(!must)for(const q of placed){if(x0<q[2]&&x0+w>q[0]&&y0<q[3]&&y0+h>q[1]){hit=true;break}}
      if(hit){if(o.vis){el.style.opacity=0;o.vis=false}continue}
      placed.push([x0,y0,x0+w,y0+h]);o.vis=true;
      const al=Math.max(.5,Math.min(1,1.6-o.dz/(o.d===0?3200:o.d===1?2000:600)))*(rel&&!rel.has(o.id)?.3:1);
      const hid=Math.hypot(o.sx-bsx,o.sy-bsy)<80&&o.dz>dB+10?.12:1;
      el.style.opacity=(al*hid).toFixed(2);el.style.transform=`translate3d(${o.sx.toFixed(1)}px,${y0.toFixed(1)}px,0) translateX(-50%)`;el.classList.toggle('on',selId===o.id||st.hover===o.id)}
  }
  const BR=new THREE.Color(0x8ff5d8);

  const ctrl={
    sync(N,PL){sync(N,PL)},
    start(){if(running)return;running=true;last=performance.now();resize();raf=requestAnimationFrame(frame)},
    stop(){running=false;cancelAnimationFrame(raf)},
    has(id){return id==='root'||!!byId[id]},go(id){if(!(id==='root'||byId[id]))return false;api.select(id);setFocus(id);return true},
    zoom(f){zoomAt(W/2,H/2,f,true)},calm(on){st.calm=!!on;if(on&&IN){IN.t=1e3;introStep(0)}},
    intro(){IN={t:0,v:1,end:9};introPlan();introStep(0);C.dist=Math.min(300,C.gdist*.55);C.yaw=C.gyaw-.9;C.vyaw=C.vpitch=0},skip(){if(IN)IN.v=4},
    fit(){api.select(null);st.focus=null;C.free.set(0,0,0);C.gyaw=C.yaw%(Math.PI*2);C.gpitch=.55;C.gdist=DEF()},
    saver(k){st.sv=k;st.first=1;if(k==='flug'){st.tour=true;st.tourI=0;st.tourT=0}else{C.yaw=C.gyaw=0;C.dist=k==='uhr'?1500:620}},
    tour(on){if(on===st.tour)return;st.tour=on;if(on){st.tourT=0;st.tourI=0}else if(!api.getSel())setFocus(null)},
    focus(id){setFocus(id)},
    dispose(){ctrl.stop();ro.disconnect();clearData();skyRT.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();labels.remove()},
    get fps(){return fpsA},get orbits(){return nodes.map(o=>[o.id,Math.round(o.orbitR)])}
  };
  return ctrl;
}

// ---------- Nebel des 3D-Himmels als stehendes Bild für die 2D-Ansicht. Einmal rechnen, Grafikspeicher sofort wieder frei ----------
export function drawSky2D(canvas,small){
  let r=null;try{const w=small?720:1600,h=small?1280:1000;r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(w,h,false);
    const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(small?88:64,w/h,.1,50);cam.rotation.set(SKY_VIEW[0],SKY_VIEW[1],0,'YXZ');
    const g=new THREE.SphereGeometry(1,48,32),m=new THREE.ShaderMaterial({defines:{OCT:6},vertexShader:PLANET_V,side:THREE.BackSide,depthWrite:false,fragmentShader:SKY_F.replace('gl_FragColor=vec4(c,1.)','gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/170.,1.)')}),k=new THREE.Mesh(g,m);k.scale.setScalar(10);s.add(k);
    r.render(s,cam);canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(r.domElement,0,0);g.dispose();m.dispose();return true}
  catch(e){return false}finally{if(r){r.dispose();r.forceContextLoss()}}}
const SKY_VIEW=[-.25,.6];

// ---------- Plattgedrücktes Partikel-Gehirn für die 2D-Ansicht ----------
export function createBrain2D(canvas,coarse){
  const ctx=canvas.getContext('2d'),Q=coarse?1.25:1.6,W=720,H=600,R=rng(5),n=coarse?2200:4200,P=[];let guard=0;
  const rd=()=>{const u=R()*2-1,a=R()*6.283,r=Math.sqrt(1-u*u);return[Math.cos(a)*r,u,Math.sin(a)*r]};
  while(P.length<n&&guard++<n*8){const side=R()<.5?-1:1,d=rd(),w=withFolds(side,d[0],d[1],d[2],1.6);if(w.f<.16&&R()<.85)continue;P.push({p:w.p,f:w.f,part:'h'})}
  for(let i=0;i<n*.17;i++){const c=cereb(R);if(c.f<.35&&R()<.7)continue;P.push({p:c.p,f:c.f,part:'c'})}
  for(let i=0;i<n*.08;i++)P.push({p:stem(R).p,f:1,part:'s'});
  const N=P.length,K=3.2,cx=W/2,cy=H/2+8,X=new Float32Array(N),Y=new Float32Array(N),PX=new Float32Array(N),PY=new Float32Array(N),PZ=new Float32Array(N),SZ=new Float32Array(N),PH=new Float32Array(N),BK=new Uint8Array(N);
  const NB=14,cols=[];for(let b=0;b<NB;b++){const c=brainCol(-60+b/(NB-1)*120,'h');cols.push(`rgb(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)})`)}
  const cC=brainCol(0,'c'),cS=brainCol(0,'s');cols.push(`rgb(${Math.round(cC.r*255)},${Math.round(cC.g*255)},${Math.round(cC.b*255)})`,`rgb(${Math.round(cS.r*255)},${Math.round(cS.g*255)},${Math.round(cS.b*255)})`);
  P.forEach((q,i)=>{PX[i]=q.p[0];PY[i]=q.p[1];PZ[i]=q.p[2];X[i]=cx-q.p[2]*K;Y[i]=cy-q.p[1]*K;SZ[i]=.9+R()*R()*2.2+(q.f>.6?.3:0);PH[i]=R();BK[i]=q.part==='c'?NB:q.part==='s'?NB+1:Math.max(0,Math.min(NB-1,Math.floor((q.p[2]+60)/120*NB)))});
  const order=[];for(let b=0;b<NB+2;b++){const a=[];for(let i=0;i<N;i++)if(BK[i]===b)a.push(i);order.push(a)}
  /* it = Sekunden seit Start der Animation, ohne Angabe steht das Gehirn fertig da */
  canvas.width=W*Q;canvas.height=H*Q;ctx.setTransform(Q,0,0,Q,0,0);
  /* runde Punkte, damit beim Reinzoomen keine Kästchen zu sehen sind (k = Zoom); kleine bleiben Rechtecke (schneller) */
  const pt=(x,y,s)=>{if(!rund||s<1.7)ctx.fillRect(x-s/2,y-s/2,s,s);else{ctx.beginPath();ctx.arc(x,y,s*.56,0,6.2832);ctx.fill()}};
  let rund=true;
  return {draw(T,it,k=1){rund=k>.85;const on=it!==undefined&&it<1.3;
    ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    const hb=Math.pow(Math.max(0,Math.sin(T*2.6)),6),g=ctx.createRadialGradient(cx,cy,0,cx,cy,170);
    g.addColorStop(0,`rgba(255,255,255,${.5+.3*hb})`);g.addColorStop(.12,'rgba(140,235,255,.32)');g.addColorStop(.5,'rgba(120,150,255,.09)');g.addColorStop(1,'rgba(120,150,255,0)');ctx.globalAlpha=on?Math.min(1,it/.25):1;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const ringR=((T*.16)%1)*80,zw=Math.sin(T*.7)*55,yw=((T*.11+.35)%1)*100-50;
    for(let b=0;b<order.length;b++){ctx.fillStyle=cols[b];const arr=order[b];
      for(let q=0;q<arr.length;q++){const i=arr[q],tw=.5+.5*Math.sin(T*(1.2+PH[i]*2)+PH[i]*30);
        const d=Math.hypot(PX[i],PY[i]*1.15,PZ[i]*.8),ring=Math.exp(-Math.pow((d-ringR)/5,2)),wave=Math.exp(-Math.pow((PZ[i]-zw)/8,2)),w2=Math.exp(-Math.pow((PY[i]-yw)/5,2))*.8,ph=(T*.33+PH[i]*7)%1,spark=ph<.035?1-ph/.035:0;
        const bst=ring*1.5+wave*1.1+w2+spark*2.4,a=Math.min(1,.4+.4*tw+bst*.7),s=(SZ[i]*(1+.4*tw+bst*.8))*1.05;
        if(on){const u=Math.max(0,Math.min(1,(it-.08-PH[i]*.34)/.72)),e=1-Math.pow(1-u,3),w=(1-e)*(2.6+PH[i]*1.6),c=Math.cos(w),z=Math.sin(w),dx=(X[i]-cx)*e,dy=(Y[i]-cy)*e,s2=s*(1+(1-e)*.9);
          ctx.globalAlpha=Math.min(1,a+(1-e)*.5)*Math.min(1,u*5);pt(cx+dx*c-dy*z,cy+dx*z+dy*c,s2);continue}
        ctx.globalAlpha=a;pt(X[i],Y[i],s)}}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}}}
