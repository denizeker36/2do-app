/* 2DO · Ansicht "Deep Sea": Obsidian-Vault als Kugel-Graph, nur lesen.
   Daten: Tabelle vault_notes (Supabase, nur mit Login lesbar). Kein Schreibzugriff in dieser Datei. */
const COL={'Persönlich':'#b48cf2','Rheinheitsgrad':'#4aa3ff','Apps':'#3ddc97','Musik und Studio':'#ff8a3d','Fahrzeug':'#ff5c6c','':'#cfe8ff'};
const col=f=>COL[f]||'#cfe8ff';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null;

function inline(t){
  t=esc(t);
  t=t.replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g,(m,n)=>`<a class="kwl" data-t="${n.trim()}">${n.trim()}</a>`);
  t=t.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  return t}
function md(src){
  src=String(src||'').replace(/^---\n[\s\S]*?\n---\n?/,'');
  const L=src.split('\n'),o=[];let i=0,list=false;
  const closeList=()=>{if(list){o.push('</ul>');list=false}};
  while(i<L.length){const l=L[i];
    if(/^\s*\|.*\|\s*$/.test(l)){closeList();const rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i])){rows.push(L[i]);i++}
      const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
      let h='<div class="kwt"><table>';rows.forEach((r,k)=>{if(/^\s*\|[\s:|-]+\|\s*$/.test(r))return;const t=k===0?'th':'td';h+='<tr>'+cells(r).map(c=>`<${t}>${inline(c)}</${t}>`).join('')+'</tr>'});
      o.push(h+'</table></div>');continue}
    let m;
    if((m=l.match(/^(#{1,4})\s+(.*)/))){closeList();o.push(`<h${m[1].length+1}>${inline(m[2])}</h${m[1].length+1}>`)}
    else if((m=l.match(/^\s*[-*]\s+\[( |x)\]\s+(.*)/i))){if(!list){o.push('<ul>');list=true}o.push(`<li class="ck ${m[1]===' '?'':'on'}">${inline(m[2])}</li>`)}
    else if((m=l.match(/^\s*[-*]\s+(.*)/))){if(!list){o.push('<ul>');list=true}o.push(`<li>${inline(m[1])}</li>`)}
    else if((m=l.match(/^\s*\d+\.\s+(.*)/))){closeList();o.push(`<p class="ol">${inline(l.trim())}</p>`)}
    else if(/^\s*$/.test(l)){closeList()}
    else if(/^---+$/.test(l.trim())){closeList();o.push('<hr>')}
    else{closeList();o.push(`<p>${inline(l)}</p>`)}
    i++}
  closeList();return o.join('')}

function build(rows){
  const byT={};rows.forEach(r=>byT[r.title.toLowerCase()]=r);
  const N=rows.map((r,i)=>({id:i,title:r.title,folder:r.folder||'',body:r.body||'',links:[],deg:0,x:0,y:0,vx:0,vy:0}));
  const idx={};N.forEach(n=>idx[n.title.toLowerCase()]=n);
  const E=[],seen=new Set();
  rows.forEach((r,i)=>(r.links||[]).forEach(t=>{const b=idx[String(t).toLowerCase()];if(!b||b.id===i)return;const k=Math.min(i,b.id)+'-'+Math.max(i,b.id);if(seen.has(k))return;seen.add(k);E.push([i,b.id]);N[i].deg++;b.deg++;N[i].links.push(b.id);b.links.push(i)}));
  // Startpositionen: Ordner als Cluster auf einem Kreis
  const fs=[...new Set(N.map(n=>n.folder))];
  N.forEach((n,i)=>{const a=(fs.indexOf(n.folder)/fs.length)*Math.PI*2,r=n.folder?260:60;n.x=Math.cos(a)*r+(Math.random()-.5)*160;n.y=Math.sin(a)*r+(Math.random()-.5)*160;n.r=8+Math.sqrt(n.deg)*3.4});
  return{N,E}}

function step(g,alpha){
  const{N,E}=g,n=N.length;
  for(let i=0;i<n;i++){const a=N[i];
    for(let j=i+1;j<n;j++){const b=N[j];let dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy+30;if(d2>360000)continue;const f=(5200/d2)*alpha,d=Math.sqrt(d2);dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}
    a.vx-=a.x*0.0025*alpha;a.vy-=a.y*0.0025*alpha}
  E.forEach(([i,j])=>{const a=N[i],b=N[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1;const f=(d-120)*0.012*alpha;dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f});
  N.forEach(a=>{a.vx*=.82;a.vy*=.82;a.x+=a.vx;a.y+=a.vy})}

export function closeWissen(){if(!S)return;if(S.cnt)S.cnt.remove();cancelAnimationFrame(S.raf);S.ro&&S.ro.disconnect();S.root.remove();removeEventListener('keydown',S.key);S=null}

export async function openWissen(host,api){
  closeWissen();
  const root=document.createElement('div');root.className='wissen';
  root.innerHTML=`<canvas class="kwc"></canvas>
  <div class="kwbar"><button class="kwlupe" aria-label="Suchen" aria-pressed="false"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button><input class="kws" type="search" placeholder="Deep Sea durchsuchen …" aria-label="Deep Sea durchsuchen"><div class="kwleg"></div></div>
  <div class="kwcnt"></div>
  <div class="kwmsg">Tauche ab …</div>
  <aside class="kwread" hidden><button class="kwx" aria-label="Schließen">×</button><div class="kwh"><i></i><span></span></div><h1></h1><div class="kwb"></div></aside>`;
  host.appendChild(root);
  const cv=root.querySelector('canvas'),ctx=cv.getContext('2d'),msg=root.querySelector('.kwmsg'),read=root.querySelector('.kwread'),inp=root.querySelector('.kws');
  S={root,raf:0,sel:null,hov:null,q:'',cam:{x:0,y:0,k:1},alpha:1,g:null,w:0,h:0,dpr:Math.min(devicePixelRatio||1,2)};
  const st=S;
  st.key=e=>{if(e.key==='Escape'&&!read.hidden){read.hidden=true;st.sel=null}};addEventListener('keydown',st.key);
  const size=()=>{const r=root.getBoundingClientRect();const c=st.cnt;if(c){if(matchMedia('(max-width:700px)').matches){if(c.parentNode!==document.body)document.body.appendChild(c);c.classList.add('kfix');c.style.left=(r.left+14)+'px';c.style.top=(r.bottom+10)+'px'}else{if(c.parentNode!==root)root.appendChild(c);c.classList.remove('kfix');c.style.left=c.style.top=''}}st.w=r.width;st.h=r.height;cv.width=r.width*st.dpr;cv.height=r.height*st.dpr;cv.style.width=r.width+'px';cv.style.height=r.height+'px'};
  st.cnt=root.querySelector('.kwcnt');size();st.ro=new ResizeObserver(size);st.ro.observe(root);addEventListener('resize',size);

  let rows;
  try{rows=await api('vault_notes?select=path,title,folder,body,links&order=path')}
  catch(e){msg.textContent=(e&&e.code===401)?'Bitte neu anmelden.':'Deep Sea konnte nicht geladen werden.';return}
  if(S!==st)return;
  if(!rows||!rows.length){msg.textContent='Noch keine Notizen in der Datenbank.';return}
  msg.remove();
  const g=build(rows);st.g=g;
  for(let i=0;i<260;i++)step(g,Math.max(.05,1-i/260));
  st.cnt.textContent=g.N.length+' Notizen';
  const folders=[...new Set(g.N.map(n=>n.folder).filter(Boolean))];
  root.querySelector('.kwleg').innerHTML=folders.map(f=>`<span style="--c:${col(f)}"><i></i>${esc(f)}</span>`).join('');
  // Kamera einpassen
  {let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;g.N.forEach(n=>{x0=Math.min(x0,n.x);x1=Math.max(x1,n.x);y0=Math.min(y0,n.y);y1=Math.max(y1,n.y)});
   const k=Math.min(st.w/(x1-x0+160),st.h/(y1-y0+220));st.cam={x:-(x0+x1)/2*k,y:-(y0+y1)/2*k,k:Math.max(.25,Math.min(k,1.6))}}

  const toW=(px,py)=>({x:(px-st.w/2-st.cam.x)/st.cam.k,y:(py-st.h/2-st.cam.y)/st.cam.k});
  const hit=(px,py)=>{const p=toW(px,py);let best=null,bd=1e9;g.N.forEach(n=>{const d=Math.hypot(n.x-p.x,n.y-p.y);if(d<n.r+10/st.cam.k&&d<bd){bd=d;best=n}});return best};
  const match=n=>!st.q||n.title.toLowerCase().includes(st.q)||n.body.toLowerCase().includes(st.q);
  function openNote(n){st.sel=n;read.hidden=false;read.querySelector('i').style.background=col(n.folder);read.querySelector('.kwh span').textContent=n.folder||'Start';read.querySelector('h1').textContent=n.title;read.querySelector('.kwb').innerHTML=md(n.body)||'<p class="kmu">Leere Notiz.</p>';read.scrollTop=0;
    const k=Math.max(st.cam.k,.9);st.tgt={x:-n.x*k-(st.w>900?200:0),y:-n.y*k+(st.w<700?-st.h*.25:0),k}}
  read.querySelector('.kwx').onclick=()=>{read.hidden=true;st.sel=null};
  read.addEventListener('click',e=>{const a=e.target.closest('.kwl');if(!a)return;const n=g.N.find(x=>x.title.toLowerCase()===a.dataset.t.toLowerCase());if(n)openNote(n)});
  inp.addEventListener('input',()=>{st.q=inp.value.trim().toLowerCase()});
  const bar=root.querySelector('.kwbar'),lupe=root.querySelector('.kwlupe');
  lupe.onclick=()=>{const on=!bar.classList.contains('open');bar.classList.toggle('open',on);lupe.setAttribute('aria-pressed',on);if(on)setTimeout(()=>inp.focus(),30);else{inp.value='';st.q='';inp.blur()}};

  // Eingabe: ziehen = verschieben, Rad/Pinch = zoomen, Tippen = Notiz öffnen
  const P=new Map();let mv=0,pd=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.offsetX,y:e.offsetY});mv=0;st.tgt=null;if(P.size===2){const a=[...P.values()];pd=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}});
  cv.addEventListener('pointermove',e=>{
    if(!P.has(e.pointerId)){st.hov=hit(e.offsetX,e.offsetY);cv.style.cursor=st.hov?'pointer':'grab';return}
    const p=P.get(e.pointerId),dx=e.offsetX-p.x,dy=e.offsetY-p.y;p.x=e.offsetX;p.y=e.offsetY;mv+=Math.abs(dx)+Math.abs(dy);
    if(P.size===1){st.cam.x+=dx;st.cam.y+=dy}
    else if(P.size===2){const a=[...P.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pd)zoom((a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,d/pd);pd=d}});
  const up=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);pd=0;if(p&&mv<8&&P.size===0){const n=hit(e.offsetX,e.offsetY);if(n)openNote(n);else{read.hidden=true;st.sel=null}}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{P.delete(e.pointerId);pd=0});
  function zoom(px,py,f){const c=st.cam,nk=Math.max(.2,Math.min(3,c.k*f)),r=nk/c.k,ox=px-st.w/2,oy=py-st.h/2;c.x=ox-(ox-c.x)*r;c.y=oy-(oy-c.y)*r;c.k=nk}
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(e.offsetX,e.offsetY,Math.exp(-e.deltaY*.0015))},{passive:false});

  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,TAU=Math.PI*2,FONT=getComputedStyle(root).getPropertyValue('--mf').trim()||'system-ui,sans-serif';
  /* Schein und Kugel je Ordnerfarbe einmal vorzeichnen, danach nur noch stempeln (spart Akku am Handy) */
  const spr={},mk=(w,f)=>{const c=document.createElement('canvas');c.width=c.height=w;f(c.getContext('2d'),w/2);return c};
  const orb=(f,w)=>mk(w,(x,r)=>{const e=w/160,R=r-3*e,c=col(f);let g=x.createRadialGradient(r-R*.3,r-R*.36,R*.05,r,r,R);g.addColorStop(0,'#ffffff');g.addColorStop(.16,c);g.addColorStop(.62,c+'b0');g.addColorStop(1,c+'48');
      x.fillStyle='#050d1a';x.beginPath();x.arc(r,r,R,0,TAU);x.fill();x.fillStyle=g;x.beginPath();x.arc(r,r,R,0,TAU);x.fill();
      g=x.createRadialGradient(r,r+R*.5,0,r,r+R*.5,R*.7);g.addColorStop(0,c+'90');g.addColorStop(1,c+'00');x.fillStyle=g;x.beginPath();x.arc(r,r,R-e,0,TAU);x.fill();
      x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=Math.max(.8,3*e);x.beginPath();x.arc(r,r,R-e,0,TAU);x.stroke()});
  const look=f=>spr[f]||(spr[f]={
    glow:mk(128,(x,r)=>{const g=x.createRadialGradient(r,r,0,r,r,r),c=col(f);g.addColorStop(0,c+'70');g.addColorStop(.35,c+'2e');g.addColorStop(.7,c+'0c');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,r*2,r*2)}),
    orbs:[24,48,96,192].map(w=>orb(f,w))});
  const fog=document.createElement('canvas');
  const groups=folders.map(f=>({f,n:g.N.filter(n=>n.folder===f)}));
  const air=Array.from({length:st.w<700?22:42},(_,i)=>({x:Math.random(),y:Math.random(),r:.7+Math.random()*2.1,v:.006+Math.random()*.014,p:i*1.7}));
  g.N.forEach((n,i)=>{n.a=1;n.la=0;n.big=0;n.at=reduce?-1e4:120+Math.hypot(n.x,n.y)*1.1;n.ph=i*2.4});
  const t0=performance.now();let lt=t0;
  const pop=u=>u<=0?0:u>=1?1:1+2.4*(u-1)**3+1.4*(u-1)**2,ctl=(a,b)=>[(a.X+b.X)/2-(b.Y-a.Y)*.1,(a.Y+b.Y)/2+(b.X-a.X)*.1];
  function draw(t){
    st.raf=requestAnimationFrame(draw);
    /* andere Seite offen: Anzeige ausblenden, nichts rechnen */
    if(st.cnt)st.cnt.hidden=!root.isConnected;if(!root.isConnected)return;
    const dt=Math.min(.05,Math.max(0,(t-lt)/1000));lt=t;const ez=reduce?1:1-Math.exp(-dt*7),age=t-t0;
    if(st.tgt){const c=st.cam,T=st.tgt;c.x+=(T.x-c.x)*.14;c.y+=(T.y-c.y)*.14;c.k+=(T.k-c.k)*.14;if(Math.abs(T.x-c.x)<.5&&Math.abs(T.y-c.y)<.5&&Math.abs(T.k-c.k)<.003)st.tgt=null}
    if(!reduce){st.alpha=Math.max(.012,st.alpha*.985);step(g,st.alpha*.25)}
    const dpr=st.dpr,K=st.cam.k;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,st.w,st.h);
    /* Luftblasen steigen langsam auf */
    if(!reduce){ctx.strokeStyle=ctx.fillStyle='#9fdcf5';ctx.lineWidth=.8;air.forEach(b=>{b.y-=b.v*dt;if(b.y<-.03){b.y=1.03;b.x=Math.random()}const x=b.x*st.w+Math.sin(t/1700+b.p)*9,y=b.y*st.h;ctx.globalAlpha=.3*Math.sin(Math.PI*Math.min(1,Math.max(0,b.y)));ctx.beginPath();ctx.arc(x,y,b.r,0,TAU);b.r>1.7?ctx.stroke():ctx.fill()})}
    ctx.save();ctx.translate(st.w/2+st.cam.x,st.h/2+st.cam.y);ctx.scale(K,K);
    const foc=st.sel||st.hov,nb=foc?new Set([foc.id,...foc.links]):null;
    g.N.forEach(n=>{const dim=(nb&&!nb.has(n.id))||!match(n);n.dim=dim;n.a+=((dim?.16:1)-n.a)*ez;n.big+=((n===foc?1:0)-n.big)*ez;
      n.in=pop((age-n.at)/620);n.X=n.x+(reduce?0:Math.sin(t/2300+n.ph)*2.6);n.Y=n.y+(reduce?0:Math.cos(t/1900+n.ph*1.3)*3.2);
      n.R=n.r*Math.max(0,n.in)*(1+n.big*.22+(reduce?0:Math.sin(t/1100+n.ph)*.035))});
    /* Ordner als farbige Lichtwolken, die ineinander laufen */
    {const Q=8,w=Math.ceil(st.w/Q),h=Math.ceil(st.h/Q);if(fog.width!==w||fog.height!==h){fog.width=w;fog.height=h}
      const F=fog.getContext('2d');F.setTransform(1,0,0,1,0,0);F.clearRect(0,0,w,h);F.globalCompositeOperation='lighter';F.setTransform(K/Q,0,0,K/Q,(st.w/2+st.cam.x)/Q,(st.h/2+st.cam.y)/Q);
      groups.forEach(q=>{let x=0,y=0,a=0;q.n.forEach(n=>{x+=n.X;y+=n.Y;a+=n.a*Math.min(1,n.in)});const m=q.n.length;x/=m;y/=m;let s=0;q.n.forEach(n=>s+=Math.hypot(n.X-x,n.Y-y));const R=150+s/m*1.75;F.globalAlpha=Math.max(0,.34*a/m);F.drawImage(look(q.f).glow,x-R,y-R,R*2,R*2)});
      ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.drawImage(fog,0,0,w*Q,h*Q);ctx.restore()}
    ctx.lineCap='round';
    g.E.forEach(([i,j],e)=>{const a=g.N[i],b=g.N[j],on=nb&&(a===foc||b===foc),v=Math.min(a.a,b.a)*Math.min(1,Math.max(0,a.in),Math.max(0,b.in));if(v<.01)return;const[cx,cy]=ctl(a,b);
      const l=ctx.createLinearGradient(a.X,a.Y,b.X,b.Y);l.addColorStop(0,col(a.folder));l.addColorStop(1,col(b.folder));ctx.strokeStyle=l;ctx.globalAlpha=(on?.95:.36)*v;ctx.lineWidth=(on?2:1.1)/Math.sqrt(K);ctx.beginPath();ctx.moveTo(a.X,a.Y);ctx.quadraticCurveTo(cx,cy,b.X,b.Y);ctx.stroke();
      /* Lichtpunkte wandern, bei Auswahl auf allen Verbindungen, sonst vereinzelt */
      if(!reduce&&(on||(!nb&&e%4===0))){const u=(t/(on?1500:5200)+e*.37)%1,f=on&&a!==foc?1-u:u,k=1-f,px=k*k*a.X+2*k*f*cx+f*f*b.X,py=k*k*a.Y+2*k*f*cy+f*f*b.Y,s=(on?9:6)/Math.sqrt(K);ctx.globalAlpha=v*Math.sin(Math.PI*u)*(on?1:.75);ctx.drawImage(look('').glow,px-s,py-s,s*2,s*2);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py,s*.17,0,TAU);ctx.fill()}});
    g.N.forEach(n=>{if(n.R<.3)return;const L=look(n.folder),G=n.R*(3+n.big*.9);ctx.globalAlpha=n.a;ctx.drawImage(L.glow,n.X-G,n.Y-G,G*2,G*2);const o=n.R*80/77;ctx.drawImage(L.orbs[Math.min(3,Math.max(0,Math.ceil(Math.log2(o*2*K*dpr/24)-.35)))],n.X-o,n.Y-o,o*2,o*2);
      if(n===st.sel){const u=reduce?.35:t/1800%1;ctx.strokeStyle='#fff';ctx.globalAlpha=.9;ctx.lineWidth=1.6/K;ctx.beginPath();ctx.arc(n.X,n.Y,n.R+4/K,0,TAU);ctx.stroke();ctx.strokeStyle=col(n.folder);ctx.globalAlpha=(1-u)*.7;ctx.beginPath();ctx.arc(n.X,n.Y,n.R+4/K+u*20/K,0,TAU);ctx.stroke()}});
    ctx.restore();
    /* Namen in Bildschirmgröße: wichtige zuerst, was sich überdecken würde, blendet weich aus */
    const box=[];ctx.textAlign='center';ctx.textBaseline='top';ctx.lineJoin='round';
    [...g.N].sort((a,b)=>(b===foc)-(a===foc)||(nb?nb.has(b.id)-nb.has(a.id):0)||b.deg-a.deg||a.id-b.id).forEach(n=>{
      const px=n===foc?16:Math.max(12,Math.min(st.w<700?14:15,11+n.deg*.35+K)),x=st.w/2+st.cam.x+n.X*K,y=st.h/2+st.cam.y+(n.Y+n.R)*K+5;ctx.font=`${n===foc?600:500} ${px.toFixed(1)}px ${FONT}`;
      if(n.tk!==ctx.font){n.tk=ctx.font;n.tw=ctx.measureText(n.title).width}
      const w=n.tw/2+4,b=[x-w,y-1,x+w,y+px+2],pad=n.la>.5?0:4,want=!n.dim&&n.in>.9&&(K>.38||n.deg>2||nb)&&!box.some(q=>b[0]<q[2]+pad&&b[2]>q[0]-pad&&b[1]<q[3]+pad&&b[3]>q[1]-pad);
      if(want)box.push(b);n.la+=((want?1:0)-n.la)*ez;if(n.la<.02)return;
      ctx.globalAlpha=n.la;ctx.strokeStyle='rgba(4,10,20,.7)';ctx.lineWidth=3;ctx.strokeText(n.title,x,y);ctx.fillStyle=n===foc?'#fff':'#dcf1fb';ctx.fillText(n.title,x,y)});
    ctx.globalAlpha=1}
  st.raf=requestAnimationFrame(draw);
}
