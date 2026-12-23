/* 2DO · Lebendiger Hintergrund der 2D-Mindmap (Canvas #mgewebe ganz unten in .mbg). Zeichnet nur, liest und schreibt keine Daten.
   Nervenzellen als Vektorformen auf der Grafikkarte: in jeder Zoomstufe scharf. Die Arme wiegen sich, Signale laufen im Takt
   des Gehirns durch das Gewebe, dahinter fließen Farben. Beim Öffnen wächst alles vom Gehirn nach außen.
   Ohne WebGL2 bleibt der Farbverlauf aus .mbg stehen. */
const TAU=Math.PI*2,OM=2.6,PB=TAU/OM; /* OM = Herzschlag des Gehirns wie in karte.js, jeder Schlag löst eine Welle aus */
const COL=['#a48bff','#5fd0dc','#d58ae6','#7fa2ff'].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));

/* Lage einer Zelle, Wiegen, Maus und Zeitpunkt des Wachsens: gleich für Arme und Punkte */
const POS=`#version 300 es
precision highp float;
layout(location=0) in vec4 aO; /* Ort im Feld (0..1), Tiefe, Zufall */
layout(location=1) in vec4 aP; /* Lage zur Zelle, Weg ab Zellkern, Breite */
layout(location=2) in vec3 aC;
layout(location=3) in vec3 aN;
uniform vec2 uR,uTile,uMouse;uniform vec3 uCam;uniform float uT,uIt,uBeat,uSc,uMa,uPx;
out vec3 vC;out float vS,vQ,vG,vA,vM,vD;
vec2 lage(float w,out float k){
  k=max(.8,1.+(uCam.z-1.)*aO.z)*uSc;float sd=aO.w*6.2832;vec2 Q=uTile*k,c=(aO.xy-.5)*Q+uCam.xy*aO.z;
  c-=Q*floor(c/Q+.5);
  vec2 b=c-uCam.xy;float d=length(b)/uSc;
  c+=vec2(sin(uT*.13+sd),cos(uT*.11+sd*2.))*16.*uSc;
  vec2 p=aP.xy;p+=vec2(sin(p.y*.014+uT*.62+sd),cos(p.x*.013+uT*.51+sd*3.))*min(aP.z*.06,11.)*w;
  float a=.09*sin(uT*.17+sd*2.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  vec2 s=c+p*k,m=s-uMouse;float f=exp(-dot(m,m)/26000.)*uMa;s+=m/(length(m)+1.)*f*12.;
  vM=f;vD=d;vS=aP.z;vC=aC;vA=mix(.55,1.,aO.z/.45)*(.86+.14*sin(uT*.4+sd*4.));
  vG=(uIt-.3-d/620.)*330.;                       /* so weit ist der Arm schon gewachsen */
  vQ=uBeat-d/520./${PB.toFixed(4)}-aO.w*.07;return s;}
`;
const HASH=`float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
const FR=`#version 300 es
precision highp float;in vec3 vC;in float vS,vQ,vG,vA,vM,vD;out vec4 o;uniform float uIt;
${HASH}
const float L=${(190*PB).toFixed(1)}; /* Signal läuft mit 190 px/s */
float signal(){float q=vQ-vS/L,n=floor(q),f=(q-n)*L;return hash(vec2(n,floor(vC.x*97.+vC.y*31.)))>.45?exp(-f/26.)*(1.-smoothstep(330.,430.,vS)*.6):0.;}
float front(){float f=(vD-(uIt-.3)*620.)/80.;return exp(-f*f);}
`;
const ARM_V=POS+`out float vE,vW;void main(){float k;vec2 s=lage(1.,k);float w=aP.w*k*.5*smoothstep(-2.,46.,vG-vS),h=max(w,.55),f=uPx;
  float a=.09*sin(uT*.17+aO.w*12.5664);vec2 n=mat2(cos(a),sin(a),-sin(a),cos(a))*aN.xy;s+=n*aN.z*(h+f);vE=aN.z*(h+f);vW=h;vA*=min(1.,w/h+.25);
  gl_Position=vec4(s/uR*vec2(2.,-2.),0.,1.);}`;
const ARM_F=FR+`in float vE,vW;uniform float uPx;void main(){float g=vG-vS;if(g<0.)discard;float e=1.-smoothstep(vW-uPx*.5,vW+uPx,abs(vE));
  float sg=signal()*smoothstep(4.,34.,vS),tip=exp(-g/15.),far=1.-smoothstep(120.,460.,vS)*.55;
  vec3 c=vC*(mix(.68,.44,smoothstep(2.4,5.,uIt))*far+.35*vM+.25*front())*vA+mix(vC,vec3(1.),.45)*sg*.62*vA+mix(vC,vec3(1.),.6)*tip*.95;o=vec4(c*e,1.);}`;
const PKT_V=POS+`out float vK;void main(){float k;vec2 s=lage(1.,k);
  if(aN.x>1.5){s+=vec2(sin(uT*.21+aO.w*40.),cos(uT*.18+aO.w*70.))*34.*uSc;}
  vK=aN.x;float g=clamp((vG-vS)/60.,0.,1.);float r=aP.w*k*(1.+.35*exp(-max(0.,vG-vS)/90.));
  gl_PointSize=max(2.,r*2.*g/uPx);gl_Position=g<=0.?vec4(9.):vec4(s/uR*vec2(2.,-2.),0.,1.);}`;
/* Punkte: 0 = Zellkern, 1 = Synapse am Ende eines Arms, 2 = schwebendes Teilchen */
const PKT_F=FR+`in float vK;uniform float uT;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float h=(1.-r)*(1.-r),sg=signal();vec3 w=mix(vC,vec3(1.),.6);vec3 c;
  if(vK<.5)c=vC*h*(.26+.2*vM+sg*.55)+w*exp(-r*r*70.)*(.5+sg*.6);
  else if(vK<1.5)c=vC*h*(.1+.4*vM+sg*1.1)+w*exp(-r*r*22.)*(.05+sg*.9);
  else c=vC*h*h*.55*(.35+.65*sin(uT*.6+vC.y*40.+vD*.02))+w*exp(-r*r*40.)*.18;
  o=vec4(max(c,0.)*vA,1.);}`;
const BG_V=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
/* Fließende Farben, Licht vom Gehirn und die Welle bei jedem Herzschlag. Feines Korn gegen Farbstufen */
const BG_F=`#version 300 es
precision highp float;out vec4 o;uniform vec2 uR;uniform vec3 uCam;uniform float uT,uIt,uBeat,uSc,uPx;
${HASH}
void main(){vec2 s=vec2(gl_FragCoord.x,-gl_FragCoord.y)*uPx+vec2(-.5,.5)*uR;float S=max(uR.x,uR.y);
  vec2 p=(s-uCam.xy*.1)/S*3.4;for(int i=0;i<4;i++){float f=float(i);p+=.62*sin(p.yx*(1.15+f*.32)+vec2(uT*.11,-uT*.09)+f*1.9);}
  float a=.5+.5*sin(p.x*1.1+uT*.05),b=.5+.5*sin(p.y*1.2-uT*.07+1.),c=.5+.5*sin((p.x+p.y)*.9+uT*.06+4.);
  vec3 col=vec3(.03,.022,.062)+vec3(.075,.03,.15)*a*a+vec3(.006,.075,.095)*b*b*b+vec3(.105,.018,.08)*c*c*c;
  float d=length(s-uCam.xy)/uSc,q=fract(uBeat)*${PB.toFixed(4)},w=(d-q*520.)/120.,fr=(d-(uIt-.3)*620.)/90.;
  col+=vec3(.06,.06,.17)*exp(-d*d/60000.);
  col*=1.+.42*exp(-w*w)*exp(-d/900.);
  col*=mix(.3,1.,1.-smoothstep(-.5,2.2,fr));col+=vec3(.08,.12,.24)*exp(-fr*fr)*exp(-d/600.)*step(0.,uIt);
  col*=1.-.3*smoothstep(.45,1.,length(s/uR)*1.35);
  o=vec4(col+(hash(gl_FragCoord.xy)-.5)/150.,1.);}`;

function bau(small){
  let a=small?77:41;const R=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const TW=small?1060:2250,TH=small?1550:1850,N=small?28:66,MIN=small?195:205,Z=[],V=[],X=[],K=[];
  /* Abstand gilt auch über den Rand hinweg, weil sich das Feld wiederholt */
  const ab=(p,q)=>{let x=Math.abs(p[0]-q[0]),y=Math.abs(p[1]-q[1]);x=Math.min(x,1-x)*TW;y=Math.min(y,1-y)*TH;return Math.hypot(x,y)};
  for(let g=0;Z.length<N&&g<4000;g++){const q=[R(),R()];if(Z.every(p=>ab(p,q)>MIN))Z.push(q)}
  Z.forEach((o,i)=>{const z=.1+((i*.618)%1)*.35,sd=R(),c=COL[i%4],r=(5+R()*4.5)*(small?.85:1),O=[o[0],o[1],z,sd];
    const zug=P=>{const n0=V.length/14;P.forEach((p,j)=>{const u=P[Math.max(0,j-1)],v=P[Math.min(P.length-1,j+1)],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1,nx=-(v[1]-u[1])/l,ny=(v[0]-u[0])/l;
      for(const s of[-1,1])V.push(...O,p[0],p[1],p[2],p[3],...c,nx,ny,s);if(j){const b=n0+j*2;X.push(b-2,b-1,b,b-1,b+1,b)}})};
    const synapse=(x,y,s,q)=>K.push(...O,x,y,s,q,...c,1,0,0);
    const arm=(x,y,s,w,len,b,t,ruhig)=>{const P=[[x,y,s,w]],n=Math.ceil(len/8),we=w*.55;let k=(R()-.5)*.05;for(let j=1;j<=n;j++){k=(k+(R()-.5)*(ruhig?.018:.036))*.94;b+=k;x+=Math.cos(b)*8;y+=Math.sin(b)*8;s+=8;P.push([x,y,s,w+(we-w)*j/n])}zug(P);
      if(t<4&&we>.4){for(const q of[-1,1])arm(x,y,s,we,len*(.5+R()*.28)*(ruhig?.3:1),b+q*(.28+R()*.42),t+1)}else if(R()<.55)synapse(x,y,s,5+R()*4)};
    const n=4+Math.floor(R()*3),o0=R()*TAU;for(let j=0;j<n;j++)arm(0,0,0,r*.72,r*(5.5+R()*4),o0+j/n*TAU+(R()-.5)*.5,0);
    arm(0,0,0,r*.4,small?170:260,o0+(R()+.5)/n*TAU,1,true); /* lange Faser */
    K.push(...O,0,0,0,r*5.2,...c,0,0,0)});
  for(let i=0;i<(small?20:46);i++)K.push(R(),R(),.12+R()*.4,R(),0,0,0,3+R()**3*13,...COL[i%4],2,0,0);
  return{V:new Float32Array(V),X:new Uint32Array(X),K:new Float32Array(K),TW,TH}}

export function createGewebe(cv,small){
  const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});if(!gl)return null;
  const G=bau(small);let P=null,tot=false,t0=0,T=0,it=1e3,lang=.016,fein=1,ma=0,mx=0,my=0;
  const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('gewebe '+(gl.getProgramInfoLog(p)||'')+gl.getAttachedShaders(p).map(h=>gl.getShaderInfoLog(h)).join());
    const u={};for(const n of['uR','uTile','uMouse','uCam','uT','uIt','uBeat','uSc','uMa','uPx'])u[n]=gl.getUniformLocation(p,n);return{p,u}};
  const feld=d=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
    [[4,0],[4,16],[3,32],[3,44]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,56,o)});return a};
  const start=()=>{const arm=feld(G.V);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,G.X,gl.STATIC_DRAW);
    P={bg:prog(BG_V,BG_F),arm:prog(ARM_V,ARM_F),pkt:prog(PKT_V,PKT_F),va:arm,vk:feld(G.K),v0:gl.createVertexArray()}};
  start();
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();tot=true});cv.addEventListener('webglcontextrestored',()=>{start();tot=false});

  /* o: {still, it: Zeit der Start-Animation oder null, maus:[x,y] oder null} */
  function draw(now,cam,W,H,o){if(tot)return;
    const n=now/1000,dt=Math.min(.05,Math.max(0,n-t0));t0=n;if(!o.still)T=n;it=o.still?1e3:o.it!=null?o.it:Math.min(1e3,it+dt);
    /* Wird das Gerät zu langsam (unter 38 Bildern pro Sekunde), sinkt die Auflösung stufenweise, nie unter 1 Pixel je Punkt */
    if(!o.still&&dt>0){lang+=(dt-lang)*.03;if(lang>.026&&fein>.5){fein*=.8;lang=.016}}
    if(o.maus){mx=o.maus[0]-W/2;my=o.maus[1]-H/2}ma+=((o.maus&&!o.still?1:0)-ma)*(1-Math.exp(-dt*5));
    const ro=Math.min(window.devicePixelRatio||1,2,Math.sqrt(45e5/(W*H))),dpr=Math.max(Math.min(1,ro),ro*fein),w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);
    const sc=Math.min(1.6,Math.max(.85,Math.sqrt(W*H/(small?282e3:913e3)))),R=small?600:840;
    const an=q=>{const u=q.u;gl.useProgram(q.p);gl.uniform2f(u.uR,W,H);gl.uniform2f(u.uTile,Math.max(G.TW,W*1.25/sc+R),Math.max(G.TH,H*1.25/sc+R));gl.uniform2f(u.uMouse,mx,my);gl.uniform3f(u.uCam,cam.x,cam.y,cam.k);
      gl.uniform1f(u.uT,T%(TAU*100));gl.uniform1f(u.uIt,it);gl.uniform1f(u.uBeat,((T-Math.PI/2/OM)/PB)%512+1);gl.uniform1f(u.uSc,sc);gl.uniform1f(u.uMa,ma);gl.uniform1f(u.uPx,1/dpr)};
    gl.disable(gl.BLEND);an(P.bg);gl.bindVertexArray(P.v0);gl.drawArrays(gl.TRIANGLES,0,3);
    /* MAX statt Addieren: Gabelungen und Überlappungen werden nicht heller */
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.blendEquation(gl.MAX);an(P.arm);gl.bindVertexArray(P.va);gl.drawElements(gl.TRIANGLES,G.X.length,gl.UNSIGNED_INT,0);
    gl.blendEquation(gl.FUNC_ADD);an(P.pkt);gl.bindVertexArray(P.vk);gl.drawArrays(gl.POINTS,0,G.K.length/14)}
  return{draw,info:()=>({ecken:G.V.length/14,punkte:G.K.length/14})}}
