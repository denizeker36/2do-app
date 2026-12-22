/* 2DO · Bereich "Social HQ": Zahlen von TikTok, Instagram und YouTube, nur lesen.
   Daten: Tabelle social_docs (Supabase, nur mit Login lesbar). Kein Schreibzugriff in dieser Datei.
   Fasst Aufgaben, Projekte, Plan und den Obsidian-Abgleich nicht an. */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF=new Intl.NumberFormat('de-DE'),CF=new Intl.NumberFormat('de-DE',{notation:'compact',maximumSignificantDigits:3,useGrouping:'always'});
const nil=n=>n==null||isNaN(n),fmt=n=>nil(n)?'–':NF.format(Math.round(n)),cmp=n=>nil(n)?'–':CF.format(n);
const x1=n=>n.toLocaleString('de-DE',{maximumFractionDigits:1})+'×',sg=n=>(n>0?'+':'')+fmt(n);
const med=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const sum=(a,f)=>a.reduce((s,x)=>s+(f(x)||0),0);
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addD=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return ymd(d)};
const dm=s=>`${s.slice(8,10)}.${s.slice(5,7)}.`,dd=d=>d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'});
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'],WL=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'],wd=d=>(d.getDay()+6)%7;
const PL={tiktok:'TikTok',instagram:'Instagram',youtube:'YouTube',apps:'Apps',website:'Website'};
/* Reihenfolge und Farben sind auf Farbfehlsichtigkeit geprüft, nicht umsortieren */
const COLS=['#14A6BC','#C9761A','#9B7BFF','#3FB950','#C93BE0'];
const SOON={apps:['Apps sind noch nicht verbunden','Hier landen später Downloads, aktive Nutzer und Bewertungen, zum Beispiel von RapGameGO.'],website:['Die Website ist noch nicht verbunden','Hier landen später Besuche, Herkunft und Anfragen von rheinheitsgrad.de.']};
const HQ='https://claude.ai/artifact/MfcAMpMUzuzG6cfgJw6HBd',RUN=[20,17];
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const I={pause:'<path d="M9 6v12M15 6v12"/>',play:'<path d="M8 5.5l10 6.5-10 6.500z"/>',moon:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.400 6M20 4v7h-7"/>',users:'<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>',trend:'<path d="M4 16l5-5 4 4 7-8M15 7h5v5"/>',eye:'<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',star:'<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.700L7 19l1.100-5.500L4 9.700 9.600 9z"/>',sleep:'<path d="M5 8h6l-6 8h6M14 5h5l-5 6h5"/>',day:'<rect x="3.500" y="5" width="17" height="15" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>'};
const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

const D={accounts:[],catalog:[],snaps:[],daily:[]},U={days:7,room:'',sort:'views',all:false,play:true};
let EL=null,API=null,V=[],X=null,at=0,busy=false,ORB=null;
const $=s=>EL.querySelector(s);
const idx=id=>Math.max(0,D.accounts.findIndex(a=>a.id===id)),col=id=>COLS[idx(id)%5],acc=id=>D.accounts.find(a=>a.id===id);
const name=id=>{const a=acc(id);return a?`${PL[a.platform]||a.platform} @${a.handle}`:id};
const link=u=>/^https:\/\//.test(u||'')?u:'';

/* ---------- Daten ---------- */
async function load(){
  if(busy)return;busy=true;
  try{
    const q=p=>API('social_docs?select=coll,id,data&'+p);
    const [base,daily,last]=await Promise.all([q('coll=in.(accounts,catalog)'),q('coll=eq.daily&order=id.desc&limit=900'),q('coll=eq.snaps&order=id.desc&limit=8')]);
    D.accounts=base.filter(r=>r.coll==='accounts').map(r=>({id:r.id,...r.data})).sort((a,b)=>a.order-b.order);
    D.catalog=base.filter(r=>r.coll==='catalog').map(r=>r.data);D.daily=daily.map(r=>r.data);
    const end=last.map(r=>r.data.date).sort().at(-1),n=Math.max(1,D.catalog.length);let old=[];
    if(end){old=await q(`coll=eq.snaps&id=lt.${addD(end,1-U.days)}&order=id.desc&limit=${n}`);if(!old.length)old=await q(`coll=eq.snaps&order=id.asc&limit=${n}`)}
    D.snaps=[...last,...old].map(r=>r.data);at=Date.now();draw();
  }catch(e){if(!at)$('.so-body').innerHTML=`<div class="card plain so-msg"><b>Zahlen konnten nicht geladen werden.</b><p>${navigator.onLine===false?'Du bist gerade offline.':'Versuch es gleich noch einmal.'}</p><button class="btn sm" data-so="reload">Neu laden</button></div>`}
  finally{busy=false}}

function compute(){
  const end=D.daily.map(d=>d.date).sort().at(-1)||ymd(new Date()),start=addD(end,1-U.days);V=[];let since=null;
  D.catalog.forEach(c=>{const sn=D.snaps.filter(s=>s.account===c.account).sort((a,b)=>a.date<b.date?-1:1),cur=sn.at(-1),old=sn.filter(s=>s.date<start).at(-1)||(sn[0]!==cur&&sn[0]?.date<cur?.date?sn[0]:null);
    if(old&&(!since||old.date>since))since=old.date;
    for(const[id,m]of Object.entries(c.videos||{})){const v=cur?.v?.[id]||[],b=old?.v?.[id],n=v[0]??null;
      V.push({id,account:c.account,title:m.t||`${c.account.startsWith('insta')?'Reel':'Video'} vom ${m.p?dd(new Date(m.p)):'?'}`,url:link(m.u),day:(m.p||'').slice(0,10),d:m.p?new Date(m.p):null,views:n,likes:v[1]??null,comments:v[2]??null,gain:n==null||!old?null:b?n-(b[0]||0):(m.p>=old.date?n:null)})}});
  D.accounts.forEach(a=>{const r=D.daily.filter(d=>d.account===a.id).sort((p,q)=>p.date<q.date?-1:1),l=r.at(-1),f=r.filter(d=>d.date<start).at(-1)||r[0],w=V.filter(v=>v.account===a.id&&v.views!=null),c=r.filter(d=>d.date>=start&&d.views!=null);
    a.s={fol:l?.followers,fg:l&&f&&l!==f?(l.followers||0)-(f.followers||0):null,n:w.length,med:med(w.map(v=>v.views)),tv:sum(w,v=>v.views),tl:w.some(v=>v.likes!=null)?sum(w,v=>v.likes):null,nv:c.length?sum(c,d=>d.views):null,last:w.filter(v=>v.d).sort((p,q)=>q.d-p.d)[0],best:[...w].sort((p,q)=>q.views-p.views)[0],wk:w.filter(v=>v.day>=addD(end,-55)).length/8}});
  V.forEach(v=>{v.r=v.views!=null?v.views/(acc(v.account)?.s.med||1):null});
  const accs=D.accounts.filter(a=>!U.room||a.platform===U.room),ids=new Set(accs.map(a=>a.id)),vids=V.filter(v=>ids.has(v.account)&&v.views!=null),t=vids.filter(v=>v.d);
  let best=null;for(let h=0;h<24;h++){const a=t.filter(v=>(v.d.getHours()-h+24)%24<3).map(v=>v.r);if(a.length>=10&&(!best||med(a)>best.m))best={h,to:(h+3)%24,m:med(a),n:a.length}}
  let day=null;for(let i=0;i<7;i++){const a=t.filter(v=>wd(v.d)===i).map(v=>v.r);if(a.length>=5&&(!day||med(a)>day.m))day={i,m:med(a),n:a.length}}
  X={end,start,since,accs,vids,t,best,day};
}

/* ---------- Ansicht ---------- */
const card=(cls,h,sub,body,extra='')=>`<section class="card plain so-c ${cls}"><header><div><h3>${h}</h3>${sub?`<p>${sub}</p>`:''}</div>${extra}</header>${body}</section>`;
function insights(){const o=[],{best,day,accs,vids,end}=X,add=(i,t,s)=>o.push(`<li><span class="so-i">${ic(i)}</span><div><b>${t}</b><p>${s}</p></div></li>`);
  if(best)add('clock',`Poste zwischen ${best.h} und ${best.to} Uhr`,`Dort laufen deine Videos ${x1(best.m)} so stark wie üblich, gerechnet aus ${best.n} Videos.`);
  if(day)add('day',`${WL[day.i]} ist dein stärkster Tag`,`${x1(day.m)} so viele Aufrufe wie üblich, aus ${day.n} Videos.`);
  const p=[...accs].filter(a=>a.s.last).sort((a,b)=>b.s.med-a.s.med).map(a=>({a,d:Math.round((new Date(end+'T12:00')-a.s.last.d)/864e5)})).find(q=>q.d>=21);
  if(p)add('sleep',`@${esc(p.a.handle)} liegt seit ${p.d} Tagen still`,`Ein typisches Video dort bringt ${cmp(p.a.s.med)} Aufrufe.`);
  const h=vids.filter(v=>v.day>=addD(end,-60)&&v.r>1).sort((a,b)=>b.r-a.r)[0];
  if(h)add('star',`Überflieger: ${esc(h.title.slice(0,38))}`,`${cmp(h.views)} Aufrufe bei @${esc(acc(h.account).handle)}, ${x1(h.r)} so viel wie dort üblich.`);
  return o.length?`<ul class="so-ins">${o.join('')}</ul>`:'<p class="so-em">Noch zu wenig Videos für eine Aussage.</p>'}
function accounts(){const mx=Math.max(...X.accs.map(a=>a.s.med),1);return X.accs.map(a=>{const s=a.s,c=col(a.id),row=[['Aufrufe gesamt',fmt(s.tv)],s.tl!=null&&['Likes gesamt',fmt(s.tl)],s.nv!=null&&['Neue Aufrufe',fmt(s.nv)],['Videos',fmt(s.n)],['Uploads pro Woche',s.wk.toLocaleString('de-DE',{maximumFractionDigits:1})],s.last&&['Letzter Upload',dd(s.last.d)],s.best&&['Bestes Video',cmp(s.best.views)]].filter(Boolean);
  return`<details class="so-a" style="--c:${c}"><summary><i class="so-d"></i><div class="so-an"><b>@${esc(a.handle)}</b><span>${PL[a.platform]||esc(a.platform)}</span></div><div class="so-af"><b class="num">${fmt(s.fol)}</b><span>${s.fg?`<em class="${s.fg>0?'up':'dn'}">${sg(s.fg)}</em>`:'Follower'}</span></div>${s.n?`<div class="so-ab"><span class="so-bar"><i style="width:${Math.max(3,s.med/mx*100).toFixed(1)}%"></i></span><span><b class="num">${cmp(s.med)}</b> typisch pro Video</span></div>`:'<div class="so-ab"><span>Keine öffentlichen Videos</span></div>'}</summary>${s.n?`<dl>${row.map(([k,v])=>`<dt>${k}</dt><dd class="num">${v}</dd>`).join('')}</dl>`:''}</details>`}).join('')}
function heat(){const B=8,W=40,H=30,L=30,T=22,g={};X.t.forEach(v=>{(g[wd(v.d)+'_'+(v.d.getHours()/3|0)]??=[]).push(v.r)});const cap=4;let s='';
  for(let b=0;b<B;b++)s+=`<text x="${L+b*W+W/2-2}" y="13" text-anchor="middle">${b*3}–${(b*3+3)%24}</text>`;
  for(let w=0;w<7;w++){s+=`<text x="0" y="${T+w*H+18}">${WD[w]}</text>`;for(let b=0;b<B;b++){const a=g[w+'_'+b],x=L+b*W,y=T+w*H;if(!a){s+=`<rect x="${x}" y="${y}" width="${W-4}" height="${H-4}" rx="7" fill="rgba(166,180,197,.07)"/>`;continue}
    const m=med(a),k=Math.min(1,Math.sqrt(m/cap)),thin=a.length<5;s+=`<g data-tip="${esc(`${WL[w]}, ${b*3} bis ${(b*3+3)%24||24} Uhr\n${x1(m)} so viel wie üblich\n${a.length} Video${a.length>1?'s':''}${thin?', kaum aussagekräftig':''}`)}"><rect x="${x}" y="${y}" width="${W-4}" height="${H-4}" rx="7" fill="#27DCE7" fill-opacity="${thin?.12:(.14+.8*k).toFixed(2)}"/>${!thin?`<text class="v" x="${x+W/2-2}" y="${y+17.5}" text-anchor="middle" style="fill:${k>.62?'#04121C':'#F2F6FB'}">${x1(m)}</text>`:''}</g>`}}
  return`<svg class="so-svg" viewBox="0 0 ${L+B*W} ${T+7*H}" role="img" aria-label="Leistung nach Wochentag und Uhrzeit">${s}</svg>`}
/* gestapelte Säulen: rows=[{l,parts:[[acc,wert]],tip}] */
function cols(rows,unit){const W=360,H=210,B=22,T=18,mx=Math.max(...rows.map(r=>sum(r.parts,p=>p[1])),1),cw=W/rows.length,bw=Math.min(24,cw-4),st=Math.ceil(rows.length/6);
  return`<svg class="so-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${unit}"><line x1="0" x2="${W}" y1="${H-B+.5}" y2="${H-B+.5}" stroke="rgba(166,180,197,.22)"/>${rows.map((r,i)=>{const x=i*cw+(cw-bw)/2,tot=sum(r.parts,p=>p[1]);let y=H-B;const ps=r.parts.filter(p=>p[1]>0);
    return`<g data-tip="${esc(r.tip)}"><rect x="${i*cw}" y="0" width="${cw}" height="${H}" fill="transparent"/>${ps.map(([a,v],j)=>{const h=Math.max(3,(H-B-T)*v/mx);y-=h;return`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5,h-(j<ps.length-1||ps.length>1?2:0)).toFixed(1)}" rx="${Math.min(4,h/2).toFixed(1)}" fill="${col(a)}"/>`}).join('')}${tot===mx&&tot>0?`<text class="v" x="${x+bw/2}" y="${Math.max(11,y-5)}" text-anchor="middle">${cmp(tot)}</text>`:''}${i%st?'':`<text x="${Math.max(15,Math.min(W-15,x+bw/2))}" y="${H-6}" text-anchor="middle">${r.l}</text>`}</g>`}).join('')}</svg>`}
function rhythm(){const e=addD(X.end,-wd(new Date(X.end+'T12:00'))),R=[];for(let i=15;i>=0;i--){const a=addD(e,-7*i),b=addD(a,6),v=X.vids.filter(q=>q.day>=a&&q.day<=b),p=X.accs.map(c=>[c.id,v.filter(q=>q.account===c.id).length]);R.push({l:dm(a),parts:p,tip:`Woche ab ${dm(a)}\n${v.length} Upload${v.length===1?'':'s'}${p.filter(q=>q[1]).map(q=>`\n${name(q[0])}: ${q[1]}`).join('')}`})}return cols(R,'Uploads pro Woche')}
function daily(){const R=[];for(let d=X.start;d<=X.end;d=addD(d,1)){const p=X.accs.map(a=>[a.id,Math.max(0,D.daily.find(q=>q.account===a.id&&q.date===d)?.views||0)]);R.push({l:dm(d),parts:p,tip:`${dm(d)}\n${fmt(sum(p,q=>q[1]))} neue Aufrufe${p.filter(q=>q[1]).map(q=>`\n${name(q[0])}: ${fmt(q[1])}`).join('')}`})}
  return R.some(r=>r.parts.some(p=>p[1]))?cols(R,'Neue Aufrufe pro Tag'):`<div class="so-wait">${ic('trend')}<p>Der Vergleich startet mit der zweiten Abfrage. Danach siehst du hier jeden Tag, wie viele Aufrufe dazugekommen sind.</p></div>`}
function videos(){const L=[...X.vids].sort((a,b)=>(b[U.sort]??-1)-(a[U.sort]??-1)),n=U.all?L.length:8,mx=Math.max(...L.map(v=>v[U.sort]||0),1);
  return`<ol class="so-v">${L.slice(0,n).map(v=>{const t=`<b>${esc(v.title)}</b><span>${esc(name(v.account))}${v.d?` · ${WD[wd(v.d)]} ${dd(v.d)}, ${v.d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}`:''}</span>`,m=v[U.sort],o=[U.sort!=='views'&&`${cmp(v.views)} Aufrufe`,U.sort!=='gain'&&v.gain!=null&&`+${cmp(v.gain)} neu`,U.sort!=='likes'&&v.likes!=null&&`${cmp(v.likes)} Likes`].filter(Boolean).slice(0,2).join(' · ');
    return`<li style="--c:${col(v.account)}"><i class="so-d"></i>${v.url?`<a href="${esc(v.url)}" target="_blank" rel="noopener">${t}</a>`:`<div>${t}</div>`}<div class="so-vn"><b class="num">${m==null?'–':(U.sort==='gain'?'+':'')+cmp(m)}</b><span>${o||'&nbsp;'}</span></div><span class="so-bar"><i style="width:${(Math.max(0,m||0)/mx*100).toFixed(1)}%"></i></span></li>`}).join('')}</ol>${L.length>8?`<button class="btn sm so-more" data-so="all">${U.all?'Weniger zeigen':`Alle ${L.length} Videos zeigen`}</button>`:''}`}

function draw(){
  compute();const live=X.accs.length>0,has=X.vids.length>0,fol=sum(X.accs,a=>a.s.fol),fg=sum(X.accs,a=>a.s.fg),nv=X.accs.some(a=>a.s.nv!=null)?sum(X.accs,a=>a.s.nv):null;
  const up=D.daily.map(d=>d.updatedAt||d.date).sort().at(-1);
  $('.so-st').textContent=up?`Stand ${new Date(up.length>10?up:up+'T12:00').toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · nächste Abfrage ${RUN[0]}:${RUN[1]}`:'Noch keine Daten.';
  EL.querySelectorAll('[data-room]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.room===U.room));
  EL.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.days===U.days));
  $('.so-days').hidden=!live;
  const B=$('.so-body');
  if(!live){ORB?.stop();const s=SOON[U.room]||['Noch keine Daten','Die erste Abfrage füllt diesen Bereich.'];B.innerHTML=`<div class="card plain so-msg"><b>${s[0]}</b><p>${s[1]}</p></div>`;return}
  const k=(i,v,l,c='')=>`<div class="so-k" ${c?`style="--kc:${c}"`:''}>${ic(i)}<div><b class="num">${v}</b><span>${l}</span></div></div>`;
  B.innerHTML=`<div class="so-ks">${k('users',fmt(fol),`Follower${fg?` <em class="${fg>0?'up':'dn'}">${sg(fg)}</em>`:''}`)}${k('trend',nv==null?'–':'+'+cmp(nv),nv==null?'neue Aufrufe, ab der 2. Abfrage':`neue Aufrufe in ${U.days} Tagen`,'#34F27A')}${k('eye',cmp(sum(X.vids,v=>v.views)),`Aufrufe, ${fmt(X.vids.length)} Videos`,'#F044D8')}${k('clock',X.best?`${X.best.h}–${X.best.to}`:'–',X.best?'Uhr, beste Posting-Zeit':'zu wenig Videos für eine Zeit','#FFAC45')}</div>
  <div class="so-g">${has?card('so-orb','Video-Orbit','Winkel ist die Uhrzeit, Größe die Aufrufe. Was über der Scheibe schwebt, lief besser als üblich.',`<div class="so-cv"><canvas aria-label="3D-Ansicht aller Videos nach Uhrzeit und Leistung"></canvas><div class="so-pick" hidden></div></div>`,`<button class="so-ib" data-so="play" aria-label="Drehung anhalten">${ic(U.play?'pause':'play')}</button>`):''}
  ${has?card('so-in','Was gerade zählt','',insights()):''}
  ${card('so-ac','Accounts','Follower rechts oben. Antippen für alle Werte.',`<div class="so-al">${accounts()}</div>`)}
  ${has?card('','Neue Aufrufe pro Tag',`Letzte ${U.days} Tage`,daily()):''}
  ${has?card('','Wann es läuft','1× ist üblich. Ohne Zahl: unter 5 Videos',heat()):''}
  ${has?card('','Upload-Rhythmus','Uploads pro Woche, letzte 16 Wochen',rhythm()):''}
  ${has?card('so-w','Videos','',videos(),`<label class="so-sel"><span class="sr">Sortieren nach</span><select data-so="sort">${[['views','Aufrufe'],['gain','Zuwachs'],['likes','Likes'],['comments','Kommentare']].map(([v,l])=>`<option value="${v}"${U.sort===v?' selected':''}>${l}</option>`).join('')}</select></label>`):''}</div>`;
  if(has){ORB?.stop();ORB=orbit($('.so-cv'))}
}
function redrawVideos(){const s=$('.so-w');s.querySelector('.so-v').outerHTML='<div class="so-tmp"></div>';s.querySelector('.so-more')?.remove();s.querySelector('.so-tmp').outerHTML=videos()}

/* ---------- 3D-Orbit (Canvas, ohne Bibliothek) ---------- */
function orbit(box){
  const cv=box.querySelector('canvas'),g=cv.getContext('2d'),pk=box.querySelector('.so-pick'),A=X.accs.filter(a=>a.s.n),n=A.length,R=i=>n>1?.46+.54*i/(n-1):.8;
  const mx=Math.max(...X.t.map(v=>v.views),1),ang=h=>h/24*Math.PI*2-Math.PI/2;
  const P=X.t.map(v=>{const i=A.findIndex(a=>a.id===v.account),a=ang(v.d.getHours()+v.d.getMinutes()/60),r=R(i)+((v.id.charCodeAt(v.id.length-1)%7)-3)*.008;return{v,x:Math.cos(a)*r,z:Math.sin(a)*r,y:Math.max(-.3,Math.min(.62,Math.log2(Math.max(v.r,.05))*.105)),s:3.2+15*Math.pow(v.views/mx,.36),c:col(v.account)}});
  const top=new Set([...P].sort((a,b)=>b.v.views-a.v.views).slice(0,3));
  const spr={};A.forEach(a=>{const c=col(a.id),o=document.createElement('canvas');o.width=o.height=96;const q=o.getContext('2d');let gr=q.createRadialGradient(48,48,8,48,48,48);gr.addColorStop(0,c+'88');gr.addColorStop(.5,c+'2a');gr.addColorStop(1,c+'00');q.fillStyle=gr;q.fillRect(0,0,96,96);gr=q.createRadialGradient(41,40,1,48,48,20);gr.addColorStop(0,'#fff');gr.addColorStop(.32,c);gr.addColorStop(1,c);q.fillStyle=gr;q.beginPath();q.arc(48,48,19,0,7);q.fill();spr[c]=o});
  let W=0,H=0,yaw=.5,pit=.44,raf=0,last=0,vis=true,sel=null,drag=null,dead=false;
  const size=()=>{const r=box.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);paint()};
  const pr=(x,y,z)=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),X1=x*cy-z*sy,Z1=x*sy+z*cy,cp=Math.cos(pit),sp=Math.sin(pit),Y1=y*cp-Z1*sp,Z2=y*sp+Z1*cp,S=Math.min(W*.35,H*.57),f=3.4/(3.4+Z2*-1);return[W/2+X1*S*f,H*.56-Y1*S*f,Z2,f]};
  const ring=(r,a0,a1,st=72)=>{g.beginPath();for(let i=0;i<=st;i++){const a=a0+(a1-a0)*i/st,p=pr(Math.cos(a)*r,0,Math.sin(a)*r);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}};
  function paint(){if(!W)return;g.clearRect(0,0,W,H);
    if(X.best){const a0=ang(X.best.h),a1=a0+Math.PI/4;ring(1.08,a0,a1,24);const c=pr(0,0,0);g.lineTo(c[0],c[1]);g.closePath();g.fillStyle='rgba(39,220,231,.13)';g.fill();ring(1.08,a0,a1,24);g.strokeStyle='#27DCE7';g.lineWidth=3;g.stroke();g.lineWidth=1}
    A.forEach((a,i)=>{ring(R(i),0,Math.PI*2);g.strokeStyle=col(a.id)+'70';g.lineWidth=1.2;g.stroke()});
    ring(1.08,0,Math.PI*2);g.strokeStyle='rgba(166,180,197,.28)';g.lineWidth=1;g.stroke();
    g.font="500 11px 'JetBrains Mono',monospace";g.textAlign='center';g.textBaseline='middle';
    for(let h=0;h<24;h+=3){const a=ang(h),p=pr(Math.cos(a)*1.19,0,Math.sin(a)*1.19),q=pr(Math.cos(a)*1.05,0,Math.sin(a)*1.05),r=pr(Math.cos(a)*1.11,0,Math.sin(a)*1.11);g.strokeStyle='rgba(166,180,197,.45)';g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(r[0],r[1]);g.stroke();g.fillStyle='#A6B4C5';g.fillText(h+' h',p[0],p[1])}
    const L=P.map(p=>{const q=pr(p.x,p.y,p.z);p.q=q;return p}).sort((a,b)=>a.q[2]-b.q[2]);
    for(const p of L){const b=pr(p.x,0,p.z),on=p===sel,far=Math.max(.42,Math.min(1,.72+p.q[2]*.3));g.globalAlpha=sel&&!on?far*.45:far;g.strokeStyle=p.c;g.lineWidth=on?1.6:.7;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(p.q[0],p.q[1]);g.stroke();const s=p.s*p.q[3]*(on?1.25:1)*(W<480?.8:1)*5;g.drawImage(spr[p.c],p.q[0]-s/2,p.q[1]-s/2,s,s)}
    g.globalAlpha=1;g.font="600 12px 'JetBrains Mono',monospace";const used=[];g.lineJoin='round';for(const p of top){if(sel)break;const t=cmp(p.v.views),y=p.q[1]-p.s*p.q[3]-9;if(used.some(u=>Math.abs(u[0]-p.q[0])<62&&Math.abs(u[1]-y)<18))continue;used.push([p.q[0],y]);g.lineWidth=3;g.strokeStyle='rgba(5,10,18,.85)';g.strokeText(t,p.q[0],y);g.fillStyle='#F2F6FB';g.fillText(t,p.q[0],y)}
  }
  const run=()=>!dead&&U.play&&vis&&!document.hidden&&!calm()&&!sel&&!drag&&cv.isConnected;
  function loop(t){raf=0;if(!run())return;if(t-last>32){yaw+=Math.min(60,t-last||0)*.00011;last=t;paint()}raf=requestAnimationFrame(loop)}
  const kick=()=>{if(!raf&&run()){last=performance.now();raf=requestAnimationFrame(loop)}};
  function pick(p){sel=p;if(!p)pk.hidden=true;else{const v=p.v;pk.hidden=false;pk.style.setProperty('--c',p.c);pk.innerHTML=`<b>${esc(v.title)}</b><span>${esc(name(v.account))} · ${WD[wd(v.d)]} ${dd(v.d)}, ${v.d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}</span><span><b class="num">${fmt(v.views)}</b> Aufrufe, ${x1(v.r)} so viel wie üblich</span>${v.url?`<a href="${esc(v.url)}" target="_blank" rel="noopener">Video öffnen</a>`:''}`}paint();kick()}
  const near=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,bd=e.pointerType==='touch'?26:16;for(const p of P){const d=Math.hypot(p.q[0]-x,p.q[1]-y)-p.s*.6;if(d<bd){bd=d;b=p}}return b};
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pit,m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse')cv.style.cursor=near(e)?'pointer':'grab';return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>5){yaw=drag.yaw-dx*.007;if(e.pointerType!=='touch')pit=Math.max(.12,Math.min(1.45,drag.pit+dy*.005));paint()}});
  cv.addEventListener('pointerup',e=>{const m=drag?.m;drag=null;if(m!=null&&m<=5)pick(near(e));else kick()});cv.addEventListener('pointercancel',()=>{drag=null;kick()});
  const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting;kick()}),ro=new ResizeObserver(()=>{size();kick()});io.observe(cv);ro.observe(box);
  document.addEventListener('visibilitychange',kick);size();kick();
  return{kick,stop(){dead=true;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',kick)}}}

/* ---------- Ruhemodus: Figuren im Büro ---------- */
const SPR=['zippo','bassy','lumi','pixa','brummi'],ROOMS={tiktok:[18,26,46,35],instagram:[54,28,84,35],youtube:[14,80,32,88]};
const Z={on:false,el:null,c:[],t:[],idle:0};
function rest(){if(Z.on||!X)return;Z.on=true;const o=Z.el=document.createElement('div');o.className='so-z';o.setAttribute('role','button');o.setAttribute('aria-label','Ruhemodus beenden');o.tabIndex=0;
  o.innerHTML='<div class="so-zt"><b class="num"></b><span></span></div><div class="so-zr"><img src="social/floorplan.webp" alt=""></div>';document.body.append(o);const box=o.querySelector('.so-zr');
  Z.c=D.accounts.filter(a=>ROOMS[a.platform]).map(a=>{const w=ROOMS[a.platform],m=D.accounts.filter(b=>b.platform===a.platform),e=document.createElement('div'),i=idx(a.id)%5,c={a,i,e,w,x:w[0]+(w[2]-w[0])*((m.indexOf(a)+.5)/m.length),y:(w[1]+w[3])/2,mode:a.s.n?'idle':'sleep',f:0,til:performance.now()+500+Math.random()*2500,k:0};
    e.innerHTML='<div class="bub"><b></b><span></span></div><img alt="">';e.style.cssText=`left:${c.x}%;top:${c.y}%`;box.append(e);pose(c);return c});
  const clock=()=>{const n=new Date(),t=new Date(n);t.setHours(RUN[0],RUN[1],0,0);if(t<=n)t.setDate(t.getDate()+1);const d=t-n;o.querySelector('b').textContent=n.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});o.querySelector('.so-zt span').textContent=`Nächste Abfrage in ${Math.floor(d/36e5)} h ${Math.floor(d%36e5/6e4)} min`};
  let who=0;const say=()=>{Z.c.forEach(c=>c.e.classList.remove('talk'));const c=Z.c[who++%Z.c.length];if(!c)return;const s=c.a.s,f=[[`${fmt(s.fol)} Follower`,'@'+c.a.handle],...(s.n?[[`${cmp(s.med)} Aufrufe`,'typisch pro Video'],[cmp(s.best?.views)+' Aufrufe','bestes Video']]:[['Zzz …','kein Upload']])],p=f[c.k++%f.length];c.e.querySelector('.bub b').textContent=p[0];c.e.querySelector('.bub span').textContent=p[1];c.e.classList.add('talk')};
  clock();say();Z.t=[setInterval(clock,5000),setInterval(say,3400),setInterval(()=>{if(document.hidden||calm())return;const now=performance.now();for(const c of Z.c){if(c.mode==='walk'){c.f++;pose(c)}if(now<c.til||c.mode==='sleep')continue;
    if(c.mode==='walk'||Math.random()<.3){c.mode=Math.random()<.2?'cheer':'idle';c.til=now+1500+Math.random()*3500}else{const w=c.w,x=w[0]+Math.random()*(w[2]-w[0]),y=w[1]+Math.random()*(w[3]-w[1]),t=Math.max(.8,Math.hypot(x-c.x,(y-c.y)*1.8)/5);c.flip=x<c.x;c.x=x;c.y=y;c.mode='walk';c.til=now+t*1000;c.e.style.setProperty('--mv',t+'s');c.e.style.left=x+'%';c.e.style.top=y+'%';c.e.style.zIndex=Math.round(y)}pose(c)}},220)];
  o.focus({preventScroll:true});o.addEventListener('click',wake);o.addEventListener('keydown',wake)}
function pose(c){const t=c.e.classList.contains('talk');c.e.className=`cr ${c.mode}${c.flip?' flip':''}${t?' talk':''}`;const s=`social/${SPR[c.i]}-${c.mode==='walk'?'walk'+(c.f%2+1):c.mode}.webp`,m=c.e.lastElementChild;if(m.getAttribute('src')!==s)m.src=s}
function wake(){if(!Z.on)return;Z.on=false;Z.t.forEach(clearInterval);Z.el.remove();Z.el=null;Z.c=[];Z.idle=Date.now()}

/* ---------- Tooltip ---------- */
let TIP=null;
function tipAt(e){const t=EL?.isConnected&&e.target.closest?.('.so [data-tip]');if(!t){if(TIP)TIP.hidden=true;return}if(!TIP){TIP=document.createElement('div');TIP.className='so-tip';document.body.append(TIP)}TIP.hidden=false;TIP.textContent=t.dataset.tip;TIP.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-TIP.offsetWidth-10))+'px';TIP.style.top=Math.max(8,Math.min(e.clientY+16,innerHeight-TIP.offsetHeight-10))+'px'}

const CSS=`
.so{--gap:14px}.so h1{position:relative;display:inline-block;padding-bottom:8px;letter-spacing:.02em;margin:4px 0 0}.so h1::after{content:"";position:absolute;left:0;bottom:0;width:100%;height:3px;border-radius:3px;background:linear-gradient(90deg,#27DCE7,#B48CFF 55%,transparent)}
.so-h{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap}.so-st{margin:8px 0 0;color:var(--sub);font-size:14px}.so-hb{display:flex;gap:8px}
.so-ib{width:44px;height:44px;flex:none;border-radius:14px;border:1px solid var(--line2);background:rgba(11,20,33,.7);color:var(--sub);display:grid;place-items:center;cursor:pointer}.so-ib:hover{color:var(--ink);border-color:var(--sub)}.so svg{flex:none}.so-ib svg,.so-hb .btn svg{width:20px;height:20px}.so-hb .btn{min-height:44px;text-decoration:none;color:var(--ink)}
.so :focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.so-nav{display:flex;justify-content:space-between;gap:10px;margin:16px 0 14px;align-items:center;flex-wrap:wrap}.so-seg{display:flex;padding:3px;border-radius:99px;background:rgba(8,16,28,.72);border:1px solid rgba(160,200,255,.22);max-width:100%;overflow-x:auto;scrollbar-width:none}.so-seg[hidden]{display:none}.so-seg::-webkit-scrollbar{display:none}
.so-seg button{border:0;background:none;color:#9fb2c8;font:600 13.5px Inter,system-ui,sans-serif;padding:0 15px;border-radius:99px;min-height:44px;cursor:pointer;white-space:nowrap;flex:none}.so-seg button:hover{color:var(--ink)}.so-seg button[aria-pressed=true]{background:linear-gradient(135deg,rgba(39,220,231,.32),rgba(180,140,255,.28));color:#fff;box-shadow:0 0 14px -2px rgba(39,220,231,.6)}
.so-ks{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--line);border-radius:18px;background:linear-gradient(180deg,var(--glass2),var(--glass));margin-bottom:var(--gap)}
.so-k{display:flex;align-items:center;gap:12px;padding:16px 18px;border-left:1px solid var(--line);min-width:0}.so-k:first-child{border-left:0}.so-k>svg{width:26px;height:26px;color:var(--kc,var(--cyan))}.so-k div{min-width:0}.so-k b{display:block;font-size:26px;line-height:1.1;white-space:nowrap}.so-k span{color:var(--sub);font-size:13.5px;line-height:1.3;display:block}
.so em{font-style:normal;font-weight:600}.so .up{color:#34F27A}.so .dn{color:#FF7A83}
.so-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:var(--gap);align-items:stretch}.so-c{grid-column:span 2;padding:16px;min-width:0}.so-orb{grid-column:span 4;display:flex;flex-direction:column}.so-w{grid-column:1/-1}.so-c header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}.so .so-c h3{margin:0;font-size:16px;font-weight:650;letter-spacing:0;text-transform:none;color:var(--ink)}.so-c header p{margin:3px 0 0;font-size:13.5px;line-height:1.4;color:var(--sub)}
.so-cv{position:relative;flex:1;min-height:400px;margin:0 -8px -8px}.so-cv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab}.so-pick{position:absolute;left:8px;bottom:8px;max-width:min(320px,calc(100% - 16px));padding:12px 14px;border-radius:14px;background:rgba(8,16,28,.94);border:1px solid var(--c);display:grid;gap:3px;font-size:13.5px}.so-pick[hidden]{display:none}.so-pick span{color:var(--sub)}.so-pick span b{color:var(--ink)}.so-pick a{color:var(--cyan);padding:8px 0 2px;font-weight:600}
.so-ins{list-style:none;margin:0;padding:0;display:grid;gap:16px}.so-ins li{display:flex;gap:12px}.so-i{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;flex:none;color:var(--cyan);border:1px solid rgba(39,220,231,.4);background:rgba(39,220,231,.1)}.so-i svg{width:20px;height:20px}.so-ins b{font-size:15px;line-height:1.3;font-weight:600;overflow-wrap:anywhere}.so-ins p{margin:3px 0 0;font-size:13.5px;line-height:1.45;color:var(--sub)}
.so-d{width:10px;height:10px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c);flex:none}.so-bar{display:block;height:6px;border-radius:9px;background:rgba(166,180,197,.13);overflow:hidden}.so-bar i{display:block;height:100%;border-radius:9px;background:var(--c)}
.so-ac{grid-column:1/-1}.so-al{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;align-items:start}.so-a{border:1px solid color-mix(in srgb,var(--c) 45%,transparent);border-radius:14px;background:color-mix(in srgb,var(--c) 8%,rgba(8,16,28,.5))}.so-a summary{list-style:none;cursor:pointer;padding:13px 14px;display:grid;grid-template-columns:auto 1fr auto;gap:10px 11px;align-items:center}.so-a summary::-webkit-details-marker{display:none}.so-an b,.so-af b{display:block;font-size:15.5px}.so-an{min-width:0}.so-an span,.so-af span,.so-ab span{color:var(--sub);font-size:13px}.so-af{text-align:right}.so-ab{grid-column:1/-1;display:grid;gap:6px}.so-ab b{color:var(--ink)}
.so-a dl{margin:0;padding:10px 14px 14px;display:grid;grid-template-columns:1fr auto;gap:7px 12px;font-size:13.5px;border-top:1px solid var(--line)}.so-a dt{color:var(--sub)}.so-a dd{margin:0;text-align:right}
.so-svg{width:100%;height:auto;display:block}.so-svg text{font:500 11px Inter,system-ui,sans-serif;fill:#A6B4C5}.so-svg text.v{font:600 10.5px 'JetBrains Mono',monospace;fill:#F2F6FB}
.so-wait{display:grid;justify-items:center;align-content:center;gap:10px;text-align:center;min-height:170px;color:var(--sub);font-size:14px;line-height:1.5}.so-wait svg{width:34px;height:34px;color:#34F27A}.so-wait p{margin:0;max-width:34ch}
.so-v{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 28px}.so-v li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:10px 0;min-height:60px}.so-v a,.so-v li>div:not(.so-vn){color:var(--ink);text-decoration:none;min-width:0}.so-v a:hover b{text-decoration:underline}.so-v a b,.so-v li>div:not(.so-vn) b{display:block;font-weight:600;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.so-v span{color:var(--sub);font-size:12.5px;display:block}.so-vn{text-align:right}.so-vn b{font-size:15.5px}.so-v .so-bar{grid-column:2/-1;height:4px}.so .btn.so-more{margin-top:12px;min-height:44px}.so-v a{padding:3px 0}
.so-sel select{min-height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line2);background:#0B1421;color:var(--ink);font:500 16px Inter,system-ui,sans-serif}.so .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.so-msg{padding:28px 22px;max-width:560px}.so-msg b{font-size:18px}.so-msg p,.so-em{color:var(--sub);line-height:1.5;margin:6px 0 0}.so-msg .btn{margin-top:14px;min-height:44px}.so-ld{height:380px;border-radius:18px;background:linear-gradient(180deg,var(--glass2),var(--glass));border:1px solid var(--line);display:grid;place-items:center;color:var(--sub)}
.so-tip{position:fixed;z-index:70;pointer-events:none;white-space:pre-line;max-width:260px;padding:9px 12px;border-radius:12px;background:rgba(8,16,28,.96);border:1px solid var(--line2);font-size:13px;line-height:1.45;color:var(--ink)}
.so-z{position:fixed;inset:0;z-index:80;background:radial-gradient(ellipse at 50% 45%,#0c1d36,#050A12 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;cursor:pointer;outline:0;animation:soz .8s}@keyframes soz{from{opacity:0}}.so-zt{text-align:center}.so-zt b{display:block;font-size:clamp(40px,8vh,72px);line-height:1;color:#fff;text-shadow:0 0 26px rgba(39,220,231,.55)}.so-zt span{color:var(--sub);font-size:15px;display:block;margin-top:8px}
.so-zr{position:relative;width:min(100vw,128vh);aspect-ratio:16/9}.so-zr>img{width:100%;height:100%;-webkit-mask:radial-gradient(ellipse 62% 66% at 50% 50%,#000 72%,transparent 100%);mask:radial-gradient(ellipse 62% 66% at 50% 50%,#000 72%,transparent 100%)}
.so-z .cr{position:absolute;width:7%;transform:translate(-50%,-100%);transition:left var(--mv,2s) linear,top var(--mv,2s) linear}.so-z .cr img{width:100%;display:block}.so-z .flip img{transform:scaleX(-1)}.so-z .cheer img{animation:sohop .45s ease-in-out infinite alternate}@keyframes sohop{to{translate:0 -14%}}.so-z .bub{position:absolute;left:50%;bottom:104%;transform:translateX(-50%);white-space:nowrap;padding:7px 11px;border-radius:12px;background:rgba(8,16,28,.94);border:1px solid var(--line2);text-align:center;font-size:13px;opacity:0;transition:opacity .3s}.so-z .bub b,.so-z .bub span{display:block}.so-z .bub span{color:var(--sub);font-size:12px}.so-z .talk{z-index:200!important}.so-z .talk .bub{opacity:1}
@media(min-width:1240px){.so-al{grid-template-columns:repeat(5,minmax(0,1fr))}.so-a summary{padding:13px 12px;gap:10px 9px}.so-an b,.so-af b{font-size:14.5px}}
@media(max-width:1099px){.so-g{grid-template-columns:repeat(2,minmax(0,1fr))}.so-c{grid-column:span 1}.so-orb,.so-in,.so-w,.so-ac{grid-column:1/-1}.so-in .so-ins{grid-template-columns:1fr 1fr}.so-ks{grid-template-columns:1fr 1fr}.so-k:nth-child(3){border-left:0}.so-k:nth-child(n+3){border-top:1px solid var(--line)}}
@media(max-width:700px){.so{--gap:12px}.so-c{grid-column:1/-1;padding:14px}.so-cv{min-height:290px}.so-in .so-ins{grid-template-columns:1fr}.so-v{grid-template-columns:1fr}.so-k{padding:13px 12px;gap:9px}.so-k>svg{width:22px;height:22px}.so-k b{font-size:21px}.so-k span{font-size:12.5px}.so-h{flex-wrap:nowrap;align-items:flex-start}.so-hb .btn{width:44px;padding:0;border-radius:14px}.so-hb .btn span{display:none}.so-st{font-size:13.5px}.so-nav{margin:14px 0 12px}.so-seg button{padding:0 14px}.so-days{width:100%}.so-days button{flex:1 0 auto}.so-z .cr{width:10%}}
@media(prefers-reduced-motion:reduce){.so-z,.so-z *{animation:none!important;transition:none!important}}`;

export function mountSocial(el,api){
  EL=el;API=api;at=0;el.className='so';
  if(!document.getElementById('so-css')){const s=document.createElement('style');s.id='so-css';s.textContent=CSS;document.head.append(s);
    for(const ev of['pointermove','pointerdown'])document.addEventListener(ev,tipAt,{passive:true});
    const act=()=>{Z.idle=Date.now()};for(const ev of['pointermove','pointerdown','keydown','wheel','touchmove'])document.addEventListener(ev,act,{passive:true});act();
    addEventListener('hashchange',()=>{wake();if(TIP)TIP.hidden=true});
    setInterval(()=>{if(!EL.isConnected||document.hidden)return;if(at&&Date.now()-at>3e5)load();if(Date.now()-Z.idle>18e4&&!Z.on&&!document.getElementById('scrim'))rest()},15000)}
  el.innerHTML=`<div class="so-h"><div><h1>SOCIAL HQ</h1><p class="so-st">Zahlen werden geladen …</p></div><div class="so-hb"><a class="btn sm" href="${HQ}" target="_blank" rel="noopener" aria-label="In Claude abfragen">${ic('refresh')}<span>In Claude abfragen</span></a><button class="so-ib" data-so="rest" aria-label="Ruhemodus starten" title="Ruhemodus">${ic('moon')}</button></div></div>
  <div class="so-nav"><div class="so-seg" role="group" aria-label="Plattform">${[['','Alle'],...Object.entries(PL)].map(([k,l])=>`<button data-room="${k}" aria-pressed="${k===U.room}">${l}</button>`).join('')}</div><div class="so-seg so-days" role="group" aria-label="Zeitraum">${[7,30,90].map(d=>`<button data-days="${d}" aria-pressed="${d===U.days}">${d} Tage</button>`).join('')}</div></div><div class="so-body"><div class="so-ld">Zahlen werden geladen …</div></div>`;
  el.addEventListener('click',e=>{const r=e.target.closest('[data-room]');if(r){U.room=r.dataset.room;U.all=false;if(at)draw();r.scrollIntoView({block:'nearest',inline:'center'});return}
    const d=e.target.closest('[data-days]');if(d){U.days=+d.dataset.days;if(at)draw();load();return}
    const b=e.target.closest('button[data-so]')?.dataset.so;if(b==='reload')load();else if(b==='rest'){e.stopPropagation();rest()}else if(b==='all'){U.all=!U.all;redrawVideos()}else if(b==='play'){U.play=!U.play;const p=e.target.closest('button');p.innerHTML=ic(U.play?'pause':'play');p.setAttribute('aria-label',U.play?'Drehung anhalten':'Drehung starten');ORB?.kick()}});
  el.addEventListener('change',e=>{if(e.target.dataset.so==='sort'){U.sort=e.target.value;redrawVideos()}});
  load()}
export function resumeSocial(){ORB?.kick();if(at&&Date.now()-at>3e5)load()}
