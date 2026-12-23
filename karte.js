/* 2DO · Nervenbahnen der 2D-Mindmap (Canvas #mbahn hinter dem SVG). Zeichnet nur, liest und schreibt keine Daten.
   Bahnen laufen vom Gehirn aus dünner werdend zu den Punkten. Jeder Herzschlag des Gehirns schickt Impulse los,
   die sich Ebene für Ebene durch den Bereich fortpflanzen. Beim Öffnen wächst die Karte aus dem Gehirn heraus (intro). */
const TAU=Math.PI*2,OM=2.6,BEAT=TAU/OM,SEG=26; /* OM = Herzschlag des Gehirns, gleicher Wert in createBrain2D */
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const cl=v=>v<0?0:v>1?1:v,out=u=>1-(1-cl(u))**3,inout=u=>{u=cl(u);return u*u*(3-2*u)};
const pop=u=>u<=0?0:u>=1?1:1+2.4*(u-1)**3+1.4*(u-1)**2;
const norm=(x,y)=>{const l=Math.hypot(x,y)||1;return[x/l,y/l]};
/* Farbe des Gehirns an der Austrittsstelle: links Mint, Mitte Blau, rechts Violett */
const brainCol=x=>{const t=cl((x+75)/150);return t<.5?mix('#8FF5D8','#6FB8FF',t*2):mix('#6FB8FF','#C98BFF',t*2-1)};
const WID=[5.4,3.6,2.5,1.9];

export function createKarte(cv,small){
  const ctx=cv.getContext('2d'),spr={};
  const glow=c=>{if(spr[c])return spr[c];const s=document.createElement('canvas');s.width=s.height=128;const x=s.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,c+'b0');g.addColorStop(.22,c+'58');g.addColorStop(.55,c+'18');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,128,128);return spr[c]=s};
  /* Sterne in Ebenen: z = Tiefe, 0 steht still, 1 läge auf der Karte. Verschiebung und Zoom wirken je Ebene gleich, nur schwächer */
  const stars=Array.from({length:small?150:300},(_,i)=>{const h=(i*.6180339)%1,q=((i*.4142135)%1);return{x:(i*.7548777+.21)%1,y:(i*.5698403+.13)%1,z:.05+h*h*.4,r:.45+q**5*1.5+h*.3,a:.3+q*q*.6,c:i%7===0?'#9fe9ff':i%11===0?'#e9b8ff':'#eaf4ff',p:i*1.9}});
  let L=[],by={},tops=[],I=null,lt=0;

  /* nodes: [{id,par,d,x,y,r,c,on}] – par null = Gehirn, on = nicht abgedunkelt, sel = Auswahl aktiv */
  function set(nodes,sel){
    const old=by;by={};L=nodes.slice().sort((a,b)=>a.d-b.d);tops=[];
    for(const n of L){n.up=by[n.par]||null;const o=old[n.id];n.a=o?o.a:n.on?1:.2;by[n.id]=n;if(!n.up){n.ti=tops.length;tops.push(n)}else n.ti=n.up.ti;geo(n)}
    L.sel=sel;if(I)plan()}
  function geo(n){const p=n.up,ax=p?p.x:0,ay=p?p.y:0,[dx,dy]=norm(n.x-ax,n.y-ay);let ox=dx,oy=dy,ra;
    if(p){[ox,oy]=norm(dx*.78+p.ix*.42,dy*.78+p.iy*.42);ra=p.r}
    else{ra=1/Math.hypot(dx/70,dy/54);const q=.28,s=n.ti%2?1:-1;[ox,oy]=norm(dx-dy*q*s,dy+dx*q*s)}
    const sx=ax+ox*ra*.86,sy=ay+oy*ra*.86,D=Math.hypot(n.x-sx,n.y-sy),c1x=sx+ox*D*.4,c1y=sy+oy*D*.4,[ix,iy]=norm(n.x-c1x,n.y-c1y),ex=n.x-ix*n.r*.86,ey=n.y-iy*n.r*.86,c2x=ex-ix*D*.28,c2y=ey-iy*D*.28;
    n.ix=ix;n.iy=iy;const P=n.P=[];let len=0,qx=sx,qy=sy;
    for(let i=0;i<=SEG;i++){const t=i/SEG,f=1-t,a=f*f*f,b=3*f*f*t,c=3*f*t*t,d=t*t*t,x=a*sx+b*c1x+c*c2x+d*ex,y=a*sy+b*c1y+c*c2y+d*ey;len+=Math.hypot(x-qx,y-qy);P.push([x,y,len]);qx=x;qy=y}
    for(let i=0;i<=SEG;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(SEG,i+1)],[tx,ty]=norm(B[0]-A[0],B[1]-A[1]);P[i].push(-ty,tx)}
    n.len=len;n.ra=p?p.r:15;n.w=WID[Math.min(n.d,3)];n.w0=n.d?Math.max(n.w,WID[Math.min(n.d-1,3)]*.8):n.w*1.25;
    n.dur=Math.max(.42,Math.min(1.05,len/290));n.off=p?p.off+p.dur:0;
    n.c0=p?p.c:brainCol(sx);const g=ctx.createLinearGradient(sx,sy,ex,ey);{const c=mix(n.c0,'#ffffff',.12);if(!p)g.addColorStop(0,c+'00');g.addColorStop(p?0:.16,c)}g.addColorStop(1,n.c);n.g=g;
    n.body=shape(n,1);const m=n.mid=new Path2D;P.forEach((q,i)=>i?m.lineTo(q[0],q[1]):m.moveTo(q[0],q[1]))}
  /* Bahn als Fläche: am Ansatz und am Ziel breiter, wie ein Nerv. g = wie weit sie schon gewachsen ist */
  function shape(n,g){const P=n.P,E=n.len*g,l=[],r=[],at=(q)=>{const s=q[2],u=s/(n.len||1);let w=(n.w0+(n.w-n.w0)*u)/2+n.ra*.2*Math.exp(-s/(n.ra*.5))+(g>=1?n.r*.24*Math.exp(-(n.len-s)/(n.r*.55)):0);if(g<1)w*=Math.min(1,(E-s)/16+.12);l.push([q[0]+q[3]*w,q[1]+q[4]*w]);r.push([q[0]-q[3]*w,q[1]-q[4]*w])};
    for(const q of P){if(q[2]<=E)at(q);else break}if(g<1)at(pos(n,E));
    const p=new Path2D;l.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));for(let i=r.length-1;i>=0;i--)p.lineTo(r[i][0],r[i][1]);p.closePath();return p}
  function pos(n,s){const P=n.P;s=Math.max(0,Math.min(n.len,s));let i=1;while(i<SEG&&P[i][2]<s)i++;const a=P[i-1],b=P[i],t=(s-a[2])/((b[2]-a[2])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,s,b[3],b[4]]}
  const dot=(c,x,y,r,a)=>{if(a<=.004)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(glow(c),x-r,y-r,r*2,r*2)};

  /* Ablauf der Start-Animation: Gehirn bis 0,85 s, dann Bahn für Bahn, Kinder starten sobald ihr Punkt da ist */
  function plan(){const cnt={};let end=1.4;for(const n of L){const k=n.par||'',i=cnt[k]=(cnt[k]||0)+1,st=Math.min(.075,.4/Math.max(1,L.filter(q=>(q.par||'')===k).length));
      n.t0=(n.up?n.up.t1-.04:.8)+(i-1)*st;n.t1=n.t0+[.62,.46,.38,.32][Math.min(n.d,3)];end=Math.max(end,n.t1+.6)}
    tops.forEach(t=>{t.R=170;L.forEach(n=>{if(n.ti===t.ti)t.R=Math.max(t.R,Math.hypot(n.x-t.x,n.y-t.y)+190)});end=Math.max(end,t.t1+1.05)});I.end=end}

  function draw(now,cam,W,H,o){
    const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const T=now/1000,dt=Math.min(.05,Math.max(0,T-lt));lt=T;if(I){I.t+=dt*I.v;if(I.t>=I.end)I=null}
    const it=I?I.t:1e3,still=o.still,ez=still?1:1-Math.exp(-dt*8),K=cam.k,cx=W/2+cam.x,cy=H/2+cam.y,hb=still?.2:Math.max(0,Math.sin(T*OM))**6;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    /* Hintergrund: Sterne vor dem Nebel, das Gehirn leuchtet in den Raum */
    {const e=out((it-.35)/1.6),S=Math.max(W,H)*1.35;for(const p of stars){const k=1+(K-1)*p.z,L=S*k,wr=v=>v-L*Math.floor(v/L+.5),x=W/2+wr((p.x-.5)*L+cam.x*p.z),y=H/2+wr((p.y-.5)*L+cam.y*p.z);if(x<-4||x>W+4||y<-4||y>H+4)continue;
        const r=p.r*(I?e:1);ctx.fillStyle=p.c;ctx.globalAlpha=e*p.a*(still?.8:.7+.3*Math.sin(T*(.5+p.z*2)+p.p));ctx.beginPath();ctx.arc(cx+(x-cx)*e,cy+(y-cy)*e,r,0,TAU);ctx.fill();if(p.r>1.5)dot(p.c,x,y,r*5,e*p.a*.35)}
      const b=I?inout(it/.8):1,r=(330+30*hb)*K;dot('#4f9dff',cx,cy,r,b*(.26+.14*hb));dot('#b48cff',cx+40*K,cy+10*K,r*.7,b*.14)}
    ctx.setTransform(dpr*K,0,0,dpr*K,cx*dpr,cy*dpr);ctx.lineCap='round';ctx.lineJoin='round';
    /* Druckwelle, wenn das Gehirn fertig ist */
    if(I)for(const s of[.72,.92]){const u=(it-s)/1.15;if(u>0&&u<1){const e=out(u);ctx.strokeStyle=s<.8?'#8fe6ff':'#a99bff';ctx.beginPath();ctx.ellipse(0,0,50+e*460,40+e*395,0,0,TAU);for(const q of[1,.45,.12]){ctx.globalAlpha=(1-u)**2*Math.min(1,u*7)*.2/(q+.25);ctx.lineWidth=(46*(1-u)+4)*q;ctx.stroke()}}}
    const n0=Math.floor((T*OM-Math.PI/2)/TAU);
    for(const n of L){const g=I?out((it-n.t0)/(n.t1-n.t0)):1;n.in=I?pop((it-n.t1+.1)/.5):1;n.a+=((n.on?1:.2)-n.a)*ez;if(g<=0)continue;
      const hot=n.id===o.drop,fl=o.flash&&o.flash[n.id]>now?(o.flash[n.id]-now)/1100:0,A=n.a;
      if(hot||fl){ctx.globalAlpha=hot?.9:fl;ctx.strokeStyle='#ffffff';ctx.lineWidth=n.w+(hot?5:6*fl);ctx.stroke(n.mid)}
      ctx.globalAlpha=(L.sel&&n.on?.1:.055)*(K>.85?.55:1)*A*g;ctx.strokeStyle=n.g;if(g>=1)for(const q of K>.85?[1.7,2.4,3.2,4.1,5.2,6.5]:[2.3,4,6.5]){ctx.lineWidth=n.w*q;ctx.stroke(n.mid)}
      ctx.globalAlpha=.88*A;ctx.fillStyle=n.g;ctx.fill(g>=1?n.body:shape(n,g));
      if(g<1){const p=pos(n,n.len*g);dot(n.c,p[0],p[1],30,.9);dot('#ffffff',p[0],p[1],11,1)}
      /* Impulse: rein aus der Uhrzeit berechnet, darum immer im Takt mit dem Gehirn */
      n.lit=0;if(!still&&!I&&(n.on||!L.sel))for(let b=n0;b>n0-4;b--){if(!L.sel&&(b+n.ti)%2)continue;const age=T-(b*TAU+Math.PI/2)/OM-n.off;if(age<0)continue;if(age>n.dur+1.2)break;
        const s=age/n.dur*n.len,TL=Math.min(64,n.len*.55);if(age>=n.dur)n.lit=Math.max(n.lit,Math.exp(-(age-n.dur)*3.4));
        if(s-TL<n.len){const M=9;ctx.strokeStyle=mix(n.c,'#ffffff',.72);for(let j=0;j<M;j++){const s0=s-TL*(j+1)/M,s1=s-TL*j/M;if(s1<=0||s0>=n.len)continue;const p=pos(n,s0),q=pos(n,s1);ctx.globalAlpha=(1-j/M)**1.7*A*.95;ctx.lineWidth=(n.w*.95+1.1)*(1-j/M*.6);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()}
          if(s<n.len){const p=pos(n,s);dot(n.c,p[0],p[1],19+n.w,.95*A);dot('#ffffff',p[0],p[1],5+n.w*.8,.9*A)}}}}
    /* Schein der Punkte, blitzt auf, wenn ein Impuls ankommt */
    for(const n of L){const e=Math.max(0,n.in||0);if(!e)continue;const br=still?0:Math.sin(T*1.1+n.x*.02)*.05,f=n.lit||0,R=n.r*(n.d?3.3:3)*(1+br+f*.35)*Math.min(1,e);dot(n.c,n.x,n.y,R,(n.d>1?.5:.58)*n.a+f*.5);
      if(I){const u=(it-n.t1)/.6;if(u>0&&u<1){ctx.globalAlpha=(1-u)**2*.9;ctx.strokeStyle=mix(n.c,'#ffffff',.4);ctx.lineWidth=2.4*(1-u)+.3;ctx.beginPath();ctx.arc(n.x,n.y,n.r*(1+out(u)*1.9),0,TAU);ctx.stroke()}}
      else if(f>.02&&n.d<2){ctx.globalAlpha=f*f*.7*n.a;ctx.strokeStyle=n.c;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(n.x,n.y,n.r+3+(1-f)*n.r*.8,0,TAU);ctx.stroke()}}
    ctx.globalAlpha=1}

  return{set,draw,
    intro(){I={t:0,v:1,end:9};for(const n of L)n.in=0;plan()},
    skip(){if(I)I.v=5},end(){I=null},
    get on(){return !!I},get t(){return I?I.t:1e3},get len(){return I?I.end:0},
    /* Größe je Punkt während des Starts, 1 = fertig */
    size:id=>!I?1:by[id]?Math.max(0,by[id].in||0):0,
    /* Lichtkreise, in denen die Farbblasen schon sichtbar sind */
    bloom:()=>I?tops.map(t=>({x:t.x,y:t.y,r:t.R*out((I.t-t.t1+.12)/1.1)})):null}}
