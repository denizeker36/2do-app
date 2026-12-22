/* 2DO · Blasen der 2D-Mindmap. Zeichnet nur, liest und schreibt keine Daten.
   Jeder Bereich ist ein weiches Feld um seine Punkte. Wo sich Felder treffen, verschmilzt der Rand
   und die Farben mischen sich wie echte Farbe (Kubelka-Munk über 13 Lichtbänder statt RGB-Mittelwert).
   Spektren verdichtet aus spectral.js, MIT License, Copyright (c) 2025 Ronald van Wijnen. */
const SP={W:[1.0011,1.001,1.0008,1.0004,1,0.9998,0.9997,0.9999,1.0001,1.0003,1.0004,1.0005,1.0005],C:[0.9723,0.9793,0.9879,0.9931,0.9955,0.9957,0.9933,0.9769,0.7208,0.1087,0.0277,0.0175,0.0151],M:[0.9901,0.9862,0.9601,0.6683,0.094,0.0248,0.0223,0.057,0.3667,0.8614,0.9519,0.9674,0.9714],Y:[0.0221,0.0299,0.073,0.3536,0.8574,0.9636,0.9815,0.986,0.9867,0.9861,0.9854,0.9849,0.9848],R:[0.0296,0.0218,0.0125,0.007,0.0045,0.0042,0.0066,0.0228,0.2788,0.8922,0.9726,0.9827,0.9851],G:[0.0101,0.0142,0.0409,0.3349,0.9057,0.9749,0.9774,0.9423,0.633,0.1398,0.0487,0.0331,0.0291],B:[0.9783,0.9707,0.9283,0.6481,0.1418,0.036,0.0184,0.014,0.0135,0.0142,0.015,0.0155,0.0157]};
const TO=[[0.0311,0.0384,-0.0142,-0.08,-0.1476,-0.1743,-0.0656,0.129,0.3293,0.4205,0.3132,0.1508,0.069],[-0.0283,-0.042,-0.0074,0.0611,0.1594,0.2749,0.2915,0.2176,0.1031,0.0108,-0.0193,-0.014,-0.0072],[0.2084,0.3933,0.3442,0.1382,0.0296,-0.0182,-0.0322,-0.0293,-0.0194,-0.0098,-0.0039,-0.0013,-0.0005]];
const B=13,TINT={};
const lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const GAM=new Uint8ClampedArray(1025);for(let i=0;i<=1024;i++){const v=i/1024;GAM[i]=Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055))}
const gam=v=>GAM[v<=0?0:v>=1?1024:v*1024|0];
/* Farbe einmal in Bänder zerlegen: K/S je Band, gewichtet mit der Helligkeit */
function tint(hex){if(TINT[hex])return TINT[hex];
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),l=rgb.map(lin),w=Math.min(...l),[r,g,b]=l.map(v=>v-w),
    p={W:w,C:Math.min(g,b),M:Math.min(r,b),Y:Math.min(r,g),R:Math.max(0,Math.min(r-b,r-g)),G:Math.max(0,Math.min(g-b,g-r)),B:Math.max(0,Math.min(b-g,b-r))},ks=new Float64Array(B);
  for(let i=0;i<B;i++){let R=1e-4;for(const k in p)R+=p[k]*SP[k][i];ks[i]=(1-R)**2/(2*R)}
  return TINT[hex]={rgb,ks,y:Math.max(.02,.2126*l[0]+.7152*l[1]+.0722*l[2])}}
/* n Farben mit Gewichten mischen, Ergebnis sRGB in out */
function mix(t,w,n,out){let s=0;for(let j=0;j<n;j++)s+=w[j]*t[j].y;let r=0,g=0,b=0;
  for(let i=0;i<B;i++){let k=0;for(let j=0;j<n;j++)k+=t[j].ks[i]*w[j]*t[j].y;k/=s;const R=1+k-Math.sqrt(k*k+2*k);r+=TO[0][i]*R;g+=TO[1][i]*R;b+=TO[2][i]*R}
  out[0]=gam(r);out[1]=gam(g);out[2]=gam(b)}

const SY=1.16,RAD=104,TOP=138,PAD=190,smin=(a,b,k)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.min(a,b)-h*h*k*.25};
/* Abstand zur konvexen Hülle (innen negativ), Punkte gegen den Uhrzeigersinn oder umgekehrt */
function dHull(h,x,y){const n=h.length;if(n===1)return Math.hypot(x-h[0][0],y-h[0][1]);let d=1e18,pos=true,neg=true;
  for(let i=0,j=n-1;i<n;j=i++){const ax=h[j][0],ay=h[j][1],ex=h[i][0]-ax,ey=h[i][1]-ay,wx=x-ax,wy=y-ay,c=ex*wy-ey*wx;
    let t=(wx*ex+wy*ey)/(ex*ex+ey*ey||1);t=t<0?0:t>1?1:t;const qx=wx-ex*t,qy=wy-ey*t,q=qx*qx+qy*qy;if(q<d)d=q;if(c<0)pos=false;if(c>0)neg=false}
  d=Math.sqrt(d);return n>2&&(pos||neg)?-d:d}

/* areas: [{c:'#hex',top:[x,y],hull:[[x,y],…]}]. Gibt die Lage der Fläche in Mindmap-Koordinaten zurück */
export function drawBlasen(cv,areas,fast){
  if(!areas.length){cv.width=cv.height=1;return{x:0,y:0,s:1}}
  const A=areas.map(a=>{const hull=a.hull.map(p=>[p[0],p[1]*SY]),t=[a.top[0],a.top[1]*SY],xs=hull.map(p=>p[0]),ys=hull.map(p=>p[1]);
    return{hull,t,k:tint(a.c),x0:Math.min(...xs)-PAD,x1:Math.max(...xs)+PAD,y0:Math.min(...ys)-PAD,y1:Math.max(...ys)+PAD}});
  const x0=Math.min(...A.map(a=>a.x0)),x1=Math.max(...A.map(a=>a.x1)),y0=Math.min(...A.map(a=>a.y0))/SY,y1=Math.max(...A.map(a=>a.y1))/SY;
  const s=Math.max(fast?10:3.2,Math.sqrt((x1-x0)*(y1-y0)/(fast?3e4:5e5))),W=Math.ceil((x1-x0)/s),H=Math.ceil((y1-y0)/s);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const ctx=cv.getContext('2d'),im=ctx.createImageData(W,H),px=im.data,n=A.length,T=[],w=[],o=[0,0,0],rim=Math.max(4,s*(fast?.7:1.2));
  for(let j=0,p=0;j<H;j++){const y=(y0+(j+.5)*s)*SY,row=A.filter(a=>y>a.y0&&y<a.y1);
    for(let i=0;i<W;i++,p+=4){const x=x0+(i+.5)*s;let u=1e9,m=0,sum=0,mx=0;
      for(const a of row){if(x<a.x0||x>a.x1)continue;
        const d=smin(dHull(a.hull,x,y)-RAD,Math.hypot(x-a.t[0],y-a.t[1])-TOP,60);if(d>85)continue;
        u=u>1e8?d:smin(u,d,64);const q=1/(1+Math.exp(d/17));if(q>.012){T[m]=a.k;w[m++]=q;sum+=q;if(q>mx)mx=q}}
      if(!m||u>26)continue;
      if(m===1){o[0]=T[0].rgb[0];o[1]=T[0].rgb[1];o[2]=T[0].rgb[2]}else mix(T,w,m,o);
      /* Seifenblase: Mitte zart, zum Rand hin satter, feine helle Haut, außen ein Hauch Schein */
      const ins=1/(1+Math.exp(u/2.2)),dep=u<0?-u:0,over=Math.min(1,sum-mx),skin=Math.exp(-(((u+3)/rim)**2)),al=ins*(.15+.17*Math.exp(-dep/46)+.27*over)+(1-ins)*.12*Math.exp(-Math.max(0,u)/9)+skin*.34,li=skin*.35;
      px[p]=o[0]+(255-o[0])*li;px[p+1]=o[1]+(255-o[1])*li;px[p+2]=o[2]+(255-o[2])*li;px[p+3]=al*255}}
  ctx.putImageData(im,0,0);return{x:x0,y:y0,s}}
