/* 2DO · Bildschirmschoner (genau einer, gilt für die ganze App). Zeigt nur an, schreibt keine Daten.
   Stile: flug = Flug durch die Mindmap, uhr = Planetenuhr, gehirn = Gehirn in Nahaufnahme. */
const CSS=`.sv{position:fixed;inset:0;z-index:500;background:#03060d;overflow:hidden;cursor:none;opacity:0;transition:opacity .9s ease;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}.sv.on{opacity:1}.sv.off{opacity:0;transition-duration:.3s}
.sv-h{position:absolute;inset:0}.sv::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(2,4,9,.62) 100%)}
.sv-t{position:absolute;z-index:3;color:#f4fbff;font-family:'Avenir Next','Segoe UI',Inter,system-ui,sans-serif;text-shadow:0 0 34px rgba(3,6,13,.95),0 0 60px rgba(39,220,231,.28);transition:transform 6s ease-in-out}
.sv-t b{display:block;font-weight:200;font-size:clamp(84px,15vmin,190px);line-height:.92;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.sv-t span{display:block;margin-top:14px;font-weight:400;font-size:clamp(17px,2.4vmin,25px);color:#b9cbdc}
.sv.flug .sv-t{left:max(34px,5vw);bottom:calc(max(38px,6vh) + env(safe-area-inset-bottom,0px))}
.sv.uhr .sv-t,.sv.gehirn .sv-t{left:0;right:0;text-align:center;bottom:calc(max(30px,4.5vh) + env(safe-area-inset-bottom,0px))}.sv.uhr .sv-t b{font-size:clamp(46px,7.5vmin,88px)}.sv.uhr .sv-t span{margin-top:6px;font-size:clamp(15px,2vmin,20px)}
@media(orientation:portrait){.sv.flug .sv-t{left:28px;bottom:calc(64px + env(safe-area-inset-bottom,0px))}.sv.uhr .sv-t,.sv.gehirn .sv-t{bottom:calc(12vh + env(safe-area-inset-bottom,0px))}.sv.uhr .sv-t b{font-size:64px}}
.sv .l3{letter-spacing:.01em}`;
export function startSchoner({mod,N,P,stil,api}){
  if(!document.getElementById('sv-css')){const s=document.createElement('style');s.id='sv-css';s.textContent=CSS;document.head.append(s)}
  const el=document.createElement('div');el.className='sv '+stil;el.setAttribute('role','img');el.setAttribute('aria-label','Bildschirmschoner mit Uhrzeit. Eine Berührung oder Taste beendet ihn.');
  el.innerHTML='<div class="sv-h"></div><div class="sv-t"><b></b><span></span></div>';document.body.append(el);
  const t=el.querySelector('.sv-t');let n=0,c3=null;
  const tick=()=>{const d=new Date();t.firstChild.textContent=d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});t.lastChild.textContent=d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
    if(n++%20===0)t.style.transform=`translate(${(Math.random()*18-9).toFixed(0)}px,${(-Math.random()*16).toFixed(0)}px)`};
  tick();const iv=setInterval(tick,1000);
  try{c3=mod.createMind3D(el.querySelector('.sv-h'),{...api,active(){},getSel:()=>null,select(){},hover(){},lost(){}});c3.sync(stil==='flug'?N:{},P);c3.saver(stil);c3.calm(matchMedia('(prefers-reduced-motion:reduce)').matches);c3.start()}catch(e){console.warn('Bildschirmschoner ohne 3D',e)}
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
  return{el,stop(){clearInterval(iv);el.classList.remove('on');el.classList.add('off');setTimeout(()=>{try{c3&&c3.dispose()}catch(e){}el.remove()},420)}}}
