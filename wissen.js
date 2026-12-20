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
    const k=Math.max(st.cam.k,.9);st.tgt={x:-n.x*k,y:-n.y*k+(st.w<700?-st.h*.18:0),k}}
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

  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function draw(t){
    st.raf=requestAnimationFrame(draw);
    if(st.tgt){const c=st.cam,T=st.tgt;c.x+=(T.x-c.x)*.14;c.y+=(T.y-c.y)*.14;c.k+=(T.k-c.k)*.14;if(Math.abs(T.x-c.x)<.5&&Math.abs(T.y-c.y)<.5&&Math.abs(T.k-c.k)<.003)st.tgt=null}
    if(!reduce){st.alpha=Math.max(.012,st.alpha*.985);step(g,st.alpha*.25)}
    const dpr=st.dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,st.w,st.h);
    ctx.save();ctx.translate(st.w/2+st.cam.x,st.h/2+st.cam.y);ctx.scale(st.cam.k,st.cam.k);
    const foc=st.sel||st.hov,nb=foc?new Set([foc.id,...foc.links]):null;
    ctx.lineWidth=1/st.cam.k;
    g.E.forEach(([i,j])=>{const a=g.N[i],b=g.N[j],on=nb&&(a===foc||b===foc);ctx.globalAlpha=on?.95:(nb?.08:.28);ctx.strokeStyle=on?col(foc.folder):'#8fb3d9';ctx.lineWidth=(on?1.8:1)/st.cam.k;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()});
    g.N.forEach(n=>{
      const c=col(n.folder),dim=(nb&&!nb.has(n.id))||!match(n),pulse=reduce?0:Math.sin(t/900+n.id)*.6,r=n.r+pulse*.6;
      ctx.globalAlpha=dim?.16:1;
      const gl=ctx.createRadialGradient(n.x,n.y,r*.4,n.x,n.y,r*2.6);gl.addColorStop(0,c+'66');gl.addColorStop(1,c+'00');ctx.fillStyle=gl;ctx.beginPath();ctx.arc(n.x,n.y,r*2.6,0,7);ctx.fill();
      const sp=ctx.createRadialGradient(n.x-r*.35,n.y-r*.4,r*.1,n.x,n.y,r);sp.addColorStop(0,'#fff');sp.addColorStop(.25,c);sp.addColorStop(1,'#04101f');ctx.fillStyle=sp;ctx.beginPath();ctx.arc(n.x,n.y,r,0,7);ctx.fill();
      if(n===st.sel){ctx.strokeStyle='#fff';ctx.lineWidth=2/st.cam.k;ctx.beginPath();ctx.arc(n.x,n.y,r+4,0,7);ctx.stroke()}
      if(!dim&&(st.cam.k>.75||n.deg>5||n===foc||(nb&&nb.has(n.id)))){ctx.globalAlpha=dim?.2:.95;ctx.fillStyle='#eaffff';ctx.font=`300 ${Math.max(10,12/Math.max(st.cam.k,.6))}px 'Avenir Next',system-ui,sans-serif`;ctx.textAlign='center';ctx.fillText(n.title,n.x,n.y+r+14/Math.max(st.cam.k,.7))}
    });
    ctx.restore()}
  st.raf=requestAnimationFrame(draw);
}
