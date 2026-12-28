// --- citta-nuova-42b import inizio ---
import {deviaPiste42b,disegnaPiste42b} from './ciclabile42b.js';
export {deviaPiste42b,disegnaPiste42b,affiancaZebre42b,varchiCordolo42b} from './ciclabile42b.js';
// --- citta-nuova-42b import fine ---
// --- citta-nuova-39 accessi-import inizio ---
import {allineaAccessi39} from './viabilita39.js';
// --- citta-nuova-39 accessi-import fine ---
// --- citta-nuova-34 import-passaggi inizio ---
import {passiCompilaIncroci34} from './incroci.js';
import {passiCompilaRotonde34} from './rotonde.js';
// --- citta-nuova-34 import-passaggi fine ---
// Compito 32. Coordinate della mappa, metri; nessuno stato globale, DOM o RNG.
import {compilaReteStradale, campionaTratto} from './rete.js';
import {compilaIncroci, costruisciAdiacenzeGrafo} from './incroci.js';
import {compilaRotonde} from './rotonde.js';
import {puntoVia} from './segnaletica.js';
// --- citta-nuova-35 import-piano inizio ---
import {compilaPiano35, fontiSuperfici35, unione35} from './viabilita35.js';
// --- citta-nuova-71 import-marciapiedi inizio ---
import {arrotondaMarciapiedi71} from './raccordi70.js';
// --- citta-nuova-71 import-marciapiedi fine ---
// --- citta-nuova-35 import-piano fine ---
import {preparaBivi49} from './bivi49.js';
import {preparaBivi68} from './bivi68.js';
import {preparaOspedale49b} from './ospedale49b.js';
import {preparaCurve49c} from './curve49c.js';

export function cerchio32(x,z,r,n=96) {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
}
export function dentro32(x,z,p) {
  let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])yes=!yes;return yes;
}
export function distanza32(x,z,p) {
  let d=Infinity;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u));}return d;
}
// 105: come distanza32(x,z,p)<r, ma scarta prima col rettangolo d'ingombro (la gran parte delle domande).
const ingombri105=new WeakMap();
function ingombro105(p) {
  let b=ingombri105.get(p);
  if(!b||b[4]!==p.length){b=[Infinity,Infinity,-Infinity,-Infinity,p.length];for(const q of p){b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1]);}ingombri105.set(p,b);}
  return b;
}
// Come dentro32, con lo stesso scarto rapido.
export function dentro105(x,z,p) {const b=ingombro105(p);return x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&dentro32(x,z,p);}
export function vicino105(x,z,p,r) {
  const b=ingombro105(p);
  return x>=b[0]-r&&x<=b[2]+r&&z>=b[1]-r&&z<=b[3]+r&&distanza32(x,z,p)<r;
}
function convesso(p) {
  const q=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  const a=[],b=[];for(const v of q){while(a.length>1&&cross(a.at(-2),a.at(-1),v)<=0)a.pop();a.push(v);}for(const v of q.reverse()){while(b.length>1&&cross(b.at(-2),b.at(-1),v)<=0)b.pop();b.push(v);}return [...a.slice(0,-1),...b.slice(0,-1)];
}
// La sezione spazzata include gli sbalzi del bus, non solo il suo centro.
// I poligoni adiacenti condividono la sezione: nessun buco ai giunti di tratto.
export function sezione32(q,l=6.25,w=1.6) {
  return [[-l,-w],[-l,w],[l,w],[l,-w]].map(([u,v])=>[q[0]+q[2]*u-q[3]*v,q[1]+q[3]*u+q[2]*v]);
}
function raccordaPolilinea(p) {
  // Corner cutting locale, due passaggi: conserva gli estremi e toglie i gomiti interni.
  for(let k=0;k<2;k++){const out=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}out.push(p.at(-1));p=out;}return p;
}
export function preparaMappa32(m) {
  if(m.viabilita32)return m;
  m.viabilita32=true;
  for(const s of m.strade){s.larghezza=s.corsie>=4?15:8;s.offsetCorsie32=s.corsie>=4?[2,5.5]:[2];s.punti=raccordaPolilinea(s.punti);}
// --- citta-nuova-39 accessi-rettilinei inizio ---
  allineaAccessi39(m);
// --- citta-nuova-39 accessi-rettilinei fine ---
  for(const n of m.nodi)if(n.tipo==='fine')n.piazzola32=13;
// --- citta-nuova-35 larghezze inizio ---
  if(m.viabilita35)for(const s of m.strade)s.larghezza=s.corsie>=4?16.5:8.8;
// --- citta-nuova-35 larghezze fine ---
  // Impronta iniziale dell'ospedale: preparaOspedale49b la sostituisce con la via passante.
  m.ospedale32={x:-294,z:20,w:26,d:16,piani:4,accesso:[[-328,42],[-314,42],[-310,34],[-294,34]]};
// --- citta-nuova-43 ospedale-mappa inizio ---
  const osp=m.ospedale32;
  osp.servizio43={
    strada:[[-321.5,42],[-266.7,42]],
    prontoSoccorso:[[-303,41],[-303,34]],
    zebra:{x:-269.7,z0:38.5,z1:45.5},
    cammino:[
      [[-271.4,56.7,.24],[-269.7,56.7,.24],[-269.7,53.7,.136],[-269.7,46.1,.136],[-269.7,45.5,.153]],
      [[-269.7,38.5,.153],[-269.7,37.9,.136],[-269.7,34,.136]],
      [[-269.7,34,.136],[-294,34,.136],[-294,28.01,.2]]
    ]
  };
// --- citta-nuova-43 ospedale-mappa fine ---
  // Dopo lo smoothing: la rotatoria e i T non vengono più raddrizzati.
  if(m.viabilita39)preparaBivi49(m);
  // Una rete continua sul lago. I frammenti dei viali vengono soppressi, non chiusi a circuito.
  // I due rami già previsti sulle penisole si innestano sul punto più vicino della dorsale.
  const main=m.lungolago.pistaBici;
  m.piste32=[{id:'lago',punti:main,arrivi:[main[0],main.at(-1)]}];
  for(const [i,p] of (m.lungolago.pistaBiciPenisole||[]).entries()){
    let best=main[0],d=Infinity;for(const q of main){const dd=Math.hypot(q[0]-p[0][0],q[1]-p[0][1]);if(dd<d){best=q;d=dd;}}
    p.unshift(best);m.piste32.push({id:'penisola-'+i,punti:p,arrivi:[p.at(-1)]});
  }
// --- citta-nuova-42b itinerario inizio ---
  if(m.viabilita39)deviaPiste42b(m);
// --- citta-nuova-42b itinerario fine ---
  // Via continua davanti all'ospedale: dopo i bivi, così la curva non viene riscritta.
  preparaOspedale49b(m);
  if(m.viabilita39)preparaCurve49c(m);
  if(m.viabilita39)preparaBivi68(m);
  if(m.viabilita35) {
    const rotonde = new Set(m.nodi.filter(n=>n.tipo==='rotonda').map(n=>n.id));
    for(const s of m.strade) {
      if(s.larghezza === 14 && s.corsie === 4) s.offsetCorsie32 = [1.65,4.8];
      if(s.larghezza === 6.5 && (rotonde.has(s.da)||rotonde.has(s.a))) s.larghezza = 7.8;
      if(s.id==='arco-med-2') s.larghezza = 10;
      if(s.id==='via-trasv-2') s.larghezza = 9.6;
      if(s.id==='viale-ovest-3') s.offsetCorsie32 = [2.2];
    }
    // 23.12.2026: le due vie di una curva continua hanno la stessa larghezza (a ll-ovest c'era uno scalino di 65 cm per lato).
    for(const n of m.nodi)if(n.curva49c){const vie=m.strade.filter(s=>s.da===n.id||s.a===n.id),w=Math.max(...vie.map(s=>s.larghezza));for(const s of vie)s.larghezza=w;}
    // Verso l'ospedale (j-valle) la via prosegue nell'arco esterno: stessa carreggiata e stesso marciapiede, senza scalino.
    for(const s of m.strade)if(s.id==='via-collina-o'||s.id==='ll-1'){s.larghezza=8.8;s.marciapiede=2.4;}
  }
  return m;
}
// Raccordo esatto fra cerchio esterno e bordo rettilineo del braccio: R=12 m.
export function bocca32(n,s,r,mar=0) {
  const via=s.da===n.id?s.punti:s.punti.slice().reverse();
// --- citta-nuova-42 tangente-prima inizio ---
/*
// --- citta-nuova-42 tangente-prima fine ---
  const q=via.find(p=>Math.hypot(p[0]-n.x,p[1]-n.z)>r+17)||via.at(-1);
  const a=Math.atan2(q[1]-n.z,q[0]-n.x),ux=Math.cos(a),uz=Math.sin(a),hw=s.larghezza/2+mar,R=12-mar;
// --- citta-nuova-42 tangente-dopo inizio ---
*/
  const ridisegnata=arguments[4];
  const q=ridisegnata?via[1]:via.find(p=>Math.hypot(p[0]-n.x,p[1]-n.z)>r+17)||via.at(-1);
  const a=Math.atan2(q[1]-n.z,q[0]-n.x),ux=Math.cos(a),uz=Math.sin(a),hw=s.larghezza/2+mar;
  const R=(ridisegnata?(n.id==='j-arco'?11:n.mini35?5.5:s.corsie===2?8:12):12)-mar;
// --- citta-nuova-42 tangente-dopo fine ---
  const raccordoArco=ridisegnata&&n.id==='j-arco';
  const cy=hw+R,cx=Math.sqrt((r+R)**2-cy*cy),end=cx+(raccordoArco ? .5 : 4),side=[];
  for(const sign of [-1,1]){
    const points=[[end,sign*hw],[cx,sign*hw]],tx=cx*r/(r+R),ty=sign*cy*r/(r+R);
    const a0=-sign*Math.PI/2,a1=Math.atan2(ty-sign*cy,tx-cx);
    let delta=a1-a0;while(delta>Math.PI)delta-=2*Math.PI;while(delta< -Math.PI)delta+=2*Math.PI;
    for(let i=1;i<=32;i++){const t=a0+delta*i/32;points.push([cx+R*Math.cos(t),sign*cy+R*Math.sin(t)]);}
    side.push(points);
  }
  const lati=side.map((points,i)=>points.map(([x,z],j)=>{
    // Chiudi il raccordo sul ciglio vero: viale-ovest-2 curva prima del punto di tangenza.
    if(raccordoArco&&j===0){
      const {x:px,z:pz}=puntoVia(via,end,i===0?-hw:hw);
      return [px,pz];
    }
    return [n.x+ux*x-uz*z,n.z+uz*x+ux*z];
  }));
  return {nodo:n.id,strada:s.id,R,cx,cy,asse:a,punti:[...lati[0],...lati[1].reverse()]};
}
export function compilaViabilita32(m) {
// --- citta-nuova-34 viabilita-generatore inizio ---
  const it34=passiViabilita34(m);let r34;do{r34=it34.next();}while(!r34.done);return r34.value;
}
function* passiViabilita34(m) {
// --- citta-nuova-34 viabilita-generatore fine ---
// --- citta-nuova-31 compila-viab-veloce inizio ---
// --- citta-nuova-34 rete-unica-prima inizio ---
/*
// --- citta-nuova-34 rete-unica-prima fine ---
  const rete31=compilaReteStradale(m);compilaIncroci(rete31);compilaRotonde(rete31);costruisciAdiacenzeGrafo(rete31);
// --- citta-nuova-34 rete-unica-dopo inizio ---
*/
  const rete31=compilaReteStradale(m);
  yield;
  yield* passiCompilaIncroci34(rete31);
  let contorni;
  if (m.viabilita35) {
    const f = fontiSuperfici35(m,rete31);
    const unisci = poligoni => unione35(poligoni,m.viabilita39).map(p=>
      p.filter((v,i)=>Math.hypot(v[0]-p[(i+p.length-1)%p.length][0],v[1]-p[(i+p.length-1)%p.length][1])>.0001)
    ).filter(p=>p.length>=3);
    const bordo = unisci(f.asfalto.map(s=>s.punti));
    const spigoli = bordo.flatMap(p=>p.map((b,i)=>[p[(i+p.length-1)%p.length],b]));
    // --- citta-nuova-71 vie-goccia-cordoli inizio ---
    rete31.cordoli70 = new Map(f.isole.filter(i=>i.r).map(i=>[i.id, {
      rIsola:i.r,
      spigoli:spigoli.filter(e=>distanza32(i.x,i.z,e)<64),
      vie:new Map(m.strade.filter(s=>s.da===i.id||s.a===i.id).map(s=>[s.id,s.da===i.id?s.punti:s.punti.slice().reverse()]))
    }]));
    // --- citta-nuova-71 vie-goccia-cordoli fine ---
    // --- citta-nuova-71 marciapiedi-lisci inizio ---
    contorni = {fonti:f.asfalto,bocche:f.bocche,isole:f.isole,aree:f.aree,bordo,mar:arrotondaMarciapiedi71(unisci(f.marciapiedi),m.nodi)};
    // --- citta-nuova-71 marciapiedi-lisci fine ---
    yield;
  }
  yield* passiCompilaRotonde34(rete31);
  delete rete31.cordoli70;
  costruisciAdiacenzeGrafo(rete31);
// --- citta-nuova-34 rete-unica-dopo fine ---
// --- citta-nuova-35 piano inizio ---
  if(m.viabilita35)return compilaPiano35(m,rete31,contorni);
// --- citta-nuova-35 piano fine ---
  const asfalto31=[],marciapiedi31=[],bocche31=[],piazzole31=[],corsie31=new Map(),q31=new Float64Array(5);
  const aggiungi31=(p,tipo,tratto=-1,disegna=true)=>{const v={punti:p,tipo,tratto,disegna};asfalto31.push(v);return v;};
  const stradeById31=new Map(m.strade.map(s=>[s.id,s]));
  const bbStr31=new Map();
  for(const s of m.strade){
    const pts=s.punti;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<pts.length;i++){const px=pts[i][0],pz=pts[i][1];if(px<x0)x0=px;if(px>x1)x1=px;if(pz<z0)z0=pz;if(pz>z1)z1=pz;}
    bbStr31.set(s.id,{pts,x0,x1,z0,z1});
  }
  const dist2Str31=(x,z,pts)=>{
    let best=Infinity;
    for(let i=1;i<pts.length;i++){
      const ax=pts[i-1][0],az=pts[i-1][1],dx=pts[i][0]-ax,dz=pts[i][1]-az,den=dx*dx+dz*dz||1;
      let u=((x-ax)*dx+(z-az)*dz)/den;if(u<0)u=0;else if(u>1)u=1;
      const ex=x-ax-dx*u,ez=z-az-dz*u,d2=ex*ex+ez*ez;if(d2<best)best=d2;
    }
    return best;
  };
  const buf8=new Array(8),aH=[],bH=[];
  const convesso8=(pA,pB)=>{
    buf8[0]=pA[0];buf8[1]=pA[1];buf8[2]=pA[2];buf8[3]=pA[3];
    buf8[4]=pB[0];buf8[5]=pB[1];buf8[6]=pB[2];buf8[7]=pB[3];
    for(let i=1;i<8;i++){const v=buf8[i];let j=i-1;while(j>=0&&(buf8[j][0]>v[0]||(buf8[j][0]===v[0]&&buf8[j][1]>v[1]))){buf8[j+1]=buf8[j];j--;}buf8[j+1]=v;}
    aH.length=0;bH.length=0;
    for(let i=0;i<8;i++){const v=buf8[i];while(aH.length>1){const o=aH[aH.length-2],u=aH[aH.length-1];if((u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0])<=0)aH.pop();else break;}aH.push(v);}
    for(let i=7;i>=0;i--){const v=buf8[i];while(bH.length>1){const o=bH[bH.length-2],u=bH[bH.length-1];if((u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0])<=0)bH.pop();else break;}bH.push(v);}
    const out=new Array(aH.length+bH.length-2);let k=0;
    for(let i=0;i<aH.length-1;i++)out[k++]=aH[i];
    for(let i=0;i<bH.length-1;i++)out[k++]=bH[i];
    return out;
  };
  for(const tr of rete31.tratti){
// --- citta-nuova-34 inviluppi-pausa inizio ---
    yield;
// --- citta-nuova-34 inviluppi-pausa fine ---
    const polys=[];let prev=null;const step=tr.tipo===0?.5:.25;
    const sObj=tr.tipo===0?stradeById31.get(tr.stradaId):null;
    const hwStr2=sObj?(sObj.larghezza/2-.15)**2:0;
    const sPts=sObj?sObj.punti:null;
    const nSteps=Math.ceil(tr.lunghezza/step);
    for(let k=0;k<=nSteps;k++){
      campionaTratto(tr,k*step<tr.lunghezza?k*step:tr.lunghezza,q31);
      const qx=q31[0],qz=q31[1],fx=q31[2],fz=q31[3];
      const lx=fx*6.25,lz=fz*6.25,wx=fz*1.6,wz=fx*1.6;
      const sec=[[qx-lx+wx,qz-lz-wz],[qx-lx-wx,qz-lz+wz],[qx+lx-wx,qz+lz+wz],[qx+lx+wx,qz+lz-wz]];
      if(prev){
        const p=convesso8(prev,sec);
        let dis=tr.tipo!==0&&tr.tipo!==2;
        if(tr.tipo===0&&sPts){for(let pi=0;pi<p.length;pi++)if(dist2Str31(p[pi][0],p[pi][1],sPts)>hwStr2){dis=true;break;}}
        const rec=aggiungi31(p,'inviluppo',tr.id,dis);polys.push(rec);
      }
      prev=sec;
    }
    corsie31.set(tr.id,polys);
  }
  for(const sComp of rete31.strade){
    const pts=sComp.puntiAccorciati||[],hw=sComp.larghezza/2;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-3)continue;
      const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
      aggiungi31(sezione32([(a[0]+b[0])/2,(a[1]+b[1])/2,tx,tz],l/2,hw),'carreggiata33',-1,false);
    }
  }
  for(const n of m.nodi){
    if(n.tipo==='fine'){
      const p=cerchio32(n.x,n.z,n.piazzola32);piazzole31.push({id:n.id,x:n.x,z:n.z,r:n.piazzola32,punti:p});aggiungi31(p,'piazzola');marciapiedi31.push(cerchio32(n.x,n.z,n.piazzola32+1.8));
    }
    if(n.tipo==='rotonda'){
      const r=n.raggio+2;
      for(const s of m.strade)if(s.da===n.id||s.a===n.id){
        const b=bocca32(n,s,r);bocche31.push(b);aggiungi31(b.punti,'bocca');marciapiedi31.push(bocca32(n,s,r+2.6,2.6).punti);
      }
    }
  }
  const osp31=m.ospedale32;
  for(let i=1;i<osp31.accesso.length;i++){
    const a=osp31.accesso[i-1],b=osp31.accesso[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
    aggiungi31(sezione32([(a[0]+b[0])/2,(a[1]+b[1])/2,tx,tz],l/2+1,3.5),'ospedale');
  }
  aggiungi31([[osp31.x-18,31],[osp31.x+18,31],[osp31.x+18,42],[osp31.x-18,42]],'parcheggio');
  const grid31=new Map(),cell31=8;
  for(let pi=0;pi<asfalto31.length;pi++){
    const p=asfalto31[pi],pts=p.punti;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<pts.length;i++){const px=pts[i][0],pz=pts[i][1];if(px<x0)x0=px;if(px>x1)x1=px;if(pz<z0)z0=pz;if(pz>z1)z1=pz;}
    p.x0=x0;p.x1=x1;p.z0=z0;p.z1=z1;
    const gx0=Math.floor(x0/cell31),gx1=Math.floor(x1/cell31),gz0=Math.floor(z0/cell31),gz1=Math.floor(z1/cell31);
    for(let gx=gx0;gx<=gx1;gx++)for(let gz=gz0;gz<=gz1;gz++){const key=gx*4096+gz;let arr=grid31.get(key);if(!arr){arr=[];grid31.set(key,arr);}arr.push(p);}
  }
  const contiene31=(x,z,pad=0)=>{
    const lista=grid31.get(Math.floor(x/cell31)*4096+Math.floor(z/cell31));
    if(!lista)return false;
    const pad2=pad*pad;
    for(let li=0;li<lista.length;li++){
      const p=lista[li];
      if(x<p.x0-pad||x>p.x1+pad||z<p.z0-pad||z>p.z1+pad)continue;
      if(dentro32(x,z,p.punti))return true;
      if(pad>0){
        const pts=p.punti,n=pts.length;
        for(let i=0,j=n-1;i<n;j=i++){
          const a=pts[j],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz||1;
          let u=((x-a[0])*dx+(z-a[1])*dz)/den;if(u<0)u=0;else if(u>1)u=1;
          const ex=x-a[0]-dx*u,ez=z-a[1]-dz*u;
          if(ex*ex+ez*ez<pad2)return true;
        }
      }
    }
    return false;
  };
  m.superfici32=asfalto31;
  return {rete:rete31,asfalto:asfalto31,marciapiedi:marciapiedi31,bocche:bocche31,piazzole:piazzole31,corsie:corsie31,contiene:contiene31};
// --- citta-nuova-31 compila-viab-veloce fine ---
  const rete=compilaReteStradale(m);compilaIncroci(rete);compilaRotonde(rete);costruisciAdiacenzeGrafo(rete);
  const asfalto=[],marciapiedi=[],bocche=[],piazzole=[],corsie=new Map(),q=new Float64Array(5),seg=[];
  const aggiungi=(p,tipo,tratto=-1,disegna=true)=>{const v={punti:p,tipo,tratto,disegna};asfalto.push(v);return v;};
  const stradeById=new Map(m.strade.map(s=>[s.id,s]));
  // Inviluppi spazzati dei raccordi: le strade restano 15/8 m sui rettilinei.
  // La corsia si allarga dove serve a contenere bus 12×2,55 m più 0,2 m per lato.
  for(const tr of rete.tratti){
    const polys=[];let prev=null;const step=tr.tipo===0?.5:.25;
    const sObj=tr.tipo===0?stradeById.get(tr.stradaId):null;
    const hwStr=sObj?sObj.larghezza/2-.15:0;
    for(let k=0;k<=Math.ceil(tr.lunghezza/step);k++){campionaTratto(tr,Math.min(k*step,tr.lunghezza),q);const sec=sezione32(q);
      if(prev){
        const p=convesso([...prev,...sec]);
        // Sui rettilinei (tipo 0) il nastro 15/8 m copre già la corsia; disegna l'inviluppo solo dove sporge o su raccordi/curve.
        let dis=tr.tipo!==0&&tr.tipo!==2;
        if(tr.tipo===0&&sObj)dis=p.some(([x,z])=>distanza32(x,z,sObj.punti)>hwStr);
        const rec=aggiungi(p,'inviluppo',tr.id,dis);polys.push(rec);
      }
      prev=sec;
    }
    corsie.set(tr.id,polys);
  }
// --- citta-nuova-33 carreggiata-continua inizio ---
  // Include nella verifica contiene() anche la fascia centrale continua tra le due corsie dello stesso senso sui viali da 15 m (solo su puntiAccorciati fuori da rotonde/isole; disegna=false: 0 triangoli extra).
  for(const sComp of rete.strade){
    const pts=sComp.puntiAccorciati||[],hw=sComp.larghezza/2;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-3)continue;
      const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
      aggiungi(sezione32([(a[0]+b[0])/2,(a[1]+b[1])/2,tx,tz],l/2,hw),'carreggiata33',-1,false);
    }
  }
// --- citta-nuova-33 carreggiata-continua fine ---
  for(const n of m.nodi){
    if(n.tipo==='fine'){
      const p=cerchio32(n.x,n.z,n.piazzola32);piazzole.push({id:n.id,x:n.x,z:n.z,r:n.piazzola32,punti:p});aggiungi(p,'piazzola');marciapiedi.push(cerchio32(n.x,n.z,n.piazzola32+1.8));
    }
    if(n.tipo==='rotonda'){
      const r=n.raggio+2;
      for(const s of m.strade.filter(s=>s.da===n.id||s.a===n.id)){
        const b=bocca32(n,s,r);bocche.push(b);aggiungi(b.punti,'bocca');marciapiedi.push(bocca32(n,s,r+2.6,2.6).punti);
      }
    }
  }
  // Rampa ambulanze e parcheggio; niente traffico casuale sul piazzale.
  const osp=m.ospedale32;
  for(let i=1;i<osp.accesso.length;i++){
    const a=osp.accesso[i-1],b=osp.accesso[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
    aggiungi(sezione32([(a[0]+b[0])/2,(a[1]+b[1])/2,tx,tz],l/2+1,3.5),'ospedale');
  }
  aggiungi([[osp.x-18,31],[osp.x+18,31],[osp.x+18,42],[osp.x-18,42]],'parcheggio');
  // Indice spaziale sui poligoni effettivamente disegnati, riusato da posa e prove.
  const grid=new Map(),cell=8;
  for(const p of asfalto){const xs=p.punti.map(q=>q[0]),zs=p.punti.map(q=>q[1]);p.x0=Math.min(...xs);p.x1=Math.max(...xs);p.z0=Math.min(...zs);p.z1=Math.max(...zs);
    for(let x=Math.floor(p.x0/cell);x<=Math.floor(p.x1/cell);x++)for(let z=Math.floor(p.z0/cell);z<=Math.floor(p.z1/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p);}}
  const contiene=(x,z,pad=0)=>{for(const p of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[])if(x>=p.x0-pad&&x<=p.x1+pad&&z>=p.z0-pad&&z<=p.z1+pad&&(dentro32(x,z,p.punti)||pad>0&&distanza32(x,z,[...p.punti,p.punti[0]])<pad))return true;return false;};
  m.superfici32=asfalto;
  return {rete,asfalto,marciapiedi,bocche,piazzole,corsie,contiene};
}

export function creaOspedale32(T,merge,h,materiale) {
  const gruppo=new T.Group();gruppo.name='32 · Ospedale City Lab';const parts=[],col=new T.Color();let finestre=0;
  const box=(x,y,z,w,hh,d,c)=>{let g=new T.BoxGeometry(w,hh,d).toNonIndexed();g.deleteAttribute('uv');g.translate(h.x+x,y,h.z+z);col.set(c);const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=col.r;a[i+1]=col.g;a[i+2]=col.b;}g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);};
  box(0,6.6,0,26,12.8,16,'#f5f4ed');box(0,13.1,0,26.6,.35,16.6,'#b8c8cf');
  for(let p=0;p<4;p++){
    box(0,.4+p*3.2,0,26.2,.18,16.2,'#cbd6da');
    for(const z of [-8.03,8.03])for(let x=-10.5;x<=10.5;x+=3){box(x,1.9+p*3.2,z,1.7,1.6,.08,'#658ba1');box(x+.16,2.18+p*3.2,z*1.001,.95,.85,.09,'#a6cbd6');finestre++;}
    for(const x of [-13.03,13.03])for(let z=-5.5;z<=5.5;z+=3.6){box(x,1.9+p*3.2,z,.08,1.6,1.8,'#658ba1');finestre++;}
  }
  box(0,1.6,8.12,4,2.8,.2,'#506f7d');box(0,3.4,10,8,.28,4,'#86abb9');
  for(const x of [-3.5,3.5])box(x,1.75,11.4,.14,3.2,.14,'#748d98');
  // Croce visibile sulla facciata e sul tetto.
  box(0,10,8.13,2.8,.7,.16,'#c83239');box(0,10,8.14,.7,2.8,.18,'#c83239');
  box(0,13.31,0,5.2,0.12,1.5,'#c83239');box(0,13.32,0,1.5,0.12,5.2,'#c83239');
  // Pronto soccorso laterale, rampa accessibile dalla piazzola a ovest.
  box(-9,1.6,9.2,5,2.8,2,'#cadbe2');box(-9,3.3,11,7,.3,4,'#c83239');
  box(-9,.24,11.6,7,.2,5,'#b8c0c1');box(-9,.19,14.7,7,.1,1.2,'#b8c0c1');
  for(const x of [-12.6,-5.4])box(x,.65,12.4,.1,.9,4.8,'#778b91');
  // Ambulanza stilizzata parcheggiata sotto la pensilina PS.
  box(-9,1,12,2.4,1.8,4.4,'#faf8ed');box(-9,1.7,13.6,2.1,.65,.1,'#7195a6');box(-9,2,12,1.4,.18,.35,'#537cc4');
  box(-7.76,1.2,11.8,.08,.25,.9,'#c83239');box(-7.75,1.2,11.8,.09,.9,.25,'#c83239');
  for(const x of [-10.2,-7.8])for(const z of [10.5,13.5])box(x,.45,z,.18,.55,.55,'#303940');
  // Sei stalli bianchi sul parcheggio, tutti nel medesimo buffer a colori.
// --- citta-nuova-43 ospedale-stalli-prima inizio ---
/*
// --- citta-nuova-43 ospedale-stalli-prima fine ---
  for(let i=0;i<=6;i++)box(-1+i*2.7,.18,18,.09,.02,4.7,'#f5f4ed');
// --- citta-nuova-43 ospedale-stalli-dopo inizio ---
*/
  // Gli stalli sono nel lotto pubblico, separato dal piazzale del pronto soccorso.
// --- citta-nuova-43 ospedale-stalli-dopo fine ---
  const geo=merge(parts,false);for(const p of parts)p.dispose();const mesh=new T.Mesh(geo,materiale({vertexColors:true,roughness:.86}));mesh.castShadow=true;mesh.receiveShadow=true;gruppo.add(mesh);
  return {gruppo,disegni:1,triangoli:geo.attributes.position.count/3,finestre,piani:4,x:h.x,z:h.z};
}
export function scogliera32(m) {
  const out=[];
  for(const p of [m.costa,...m.penisole.map(p=>p.punti)]){
    let resto=0;for(let i=1;i<=p.length;i++){
      const a=p[i-1],b=p[i%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;
      for(let s=resto;s<l;s+=4.2){const u=s/l,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;if(z<75)continue;
        const h=.65+(out.length%5)*.09;
        out.push({x,z,y:-.12,sx:1.35,sy:h/1.72,sz:1.1,rot:(out.length%9)*.7,fonte:'scogliera32',altezza32:h});}
      resto=(resto-l)%4.2;if(resto<0)resto+=4.2;
    }
  }
  return out;
}

// Semafori: tutti i pali, lanterne e lenti sono istanze dello stesso cubo.
// L'emissione è un attributo per istanza, così il palo resta opaco e le lenti emettono luce.
export function creaSemafori32(T,motore,piano,parent,viabilita,zebre,pali=[]) {
  const signals=[];const rete=motore.stat.rete,q=new Float64Array(5);
  for(const sem of motore.stat.semafori){
    const n=rete.nodi[sem.inc.nodoIdx];
    const seen=new Set();for(const tr of sem.inc.ingressi){const key=tr.stradaId+':'+tr.senso;if(seen.has(key))continue;seen.add(key);
      const strada=rete.strade.find(s=>s.id===tr.stradaId),esterna=sem.inc.ingressi.filter(t=>t.stradaId===tr.stradaId&&t.senso===tr.senso).at(-1);
      let s=Math.max(0,esterna.lunghezza-4),pos;
      for(let back=0;back<25;back++){
        campionaTratto(esterna,Math.max(0,s-back),q);const off=strada.larghezza/2-(esterna.offset32??5.5)+1.15;
        const x=q[0]-q[3]*off,z=q[1]+q[2]*off;
        if(!viabilita.contiene(x,z,.3)){pos={x,z,fx:q[2],fz:q[3]};break;}
      }
      if(!pos){campionaTratto(esterna,0,q);const off=strada.larghezza/2-(esterna.offset32??2)+2;pos={x:q[0]-q[3]*off,z:q[1]+q[2]*off,fx:q[2],fz:q[3]};}
      const palo=pali.find(p=>p.supporti.some(v=>v.tipo==='semaforo'&&v.nodoId===n.id&&v.stradaId===tr.stradaId&&v.senso===tr.senso));
      if(palo)pos={...pos,x:palo.x,z:palo.z,base:palo.base,fine:palo.fine,lanterna:palo.lanterna,paloCondiviso:!!palo.tratti};
      signals.push({...pos,semaforo:sem,stradaId:tr.stradaId,nodoId:n.id});
    }
  }
  const count=signals.length*5,mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:1}),count);
  mesh.name='32 · semafori · pali lanterne e tre luci';mesh.userData.cittaNuova=1;
  const emiss=new T.InstancedBufferAttribute(new Float32Array(count*3),3);mesh.geometry.setAttribute('emissione32',emiss);
  mesh.material.onBeforeCompile=sh=>{sh.vertexShader='attribute vec3 emissione32; varying vec3 vEmissione32;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEmissione32=emissione32;');sh.fragmentShader='varying vec3 vEmissione32;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive * vEmissione32;');};
  mesh.material.customProgramCacheKey=()=> 'semafori32-v1';const obj=new T.Object3D(),col=new T.Color();
  for(let i=0;i<signals.length;i++)for(let k=0;k<5;k++){
    const sig=signals[i],base=sig.base??0,fine=sig.fine??3,lanterna=sig.lanterna??3;
    obj.rotation.set(0,Math.atan2(-sig.fx,-sig.fz),0);
    obj.position.set(sig.x-(k>1?sig.fx*.17:0),k===0?(base+fine)/2:k===1?lanterna:lanterna+.37-(k-2)*.34,sig.z-(k>1?sig.fz*.17:0));
    obj.scale.set(k===0?.10:k===1?.42:.24,k===0?(sig.paloCondiviso?0:fine-base):k===1?1.25:.24,k===0?.10:k===1?.3:.07);
    obj.updateMatrix();mesh.setMatrixAt(i*5+k,obj.matrix);mesh.setColorAt(i*5+k,col.set(k<2?'#38434a':'#171e22'));
  }
  parent.add(mesh);let previous='';
  const aggiorna=()=>{const key=motore.stat.semafori.map(s=>s.fase+':'+s.stato).join(',');if(key===previous)return;previous=key;
    for(let i=0;i<signals.length;i++){const s=signals[i],sem=s.semaforo,green=sem.stato!==2&&sem.stradeFasi[sem.fase].includes(s.stradaId),on=!green?0:sem.stato===1?1:2;
      for(let k=0;k<3;k++){const idx=i*5+2+k;col.set(k===on?['#ff2929','#ffbe24','#32e079'][k]:'#171e22');mesh.setColorAt(idx,col);emiss.setXYZ(idx,k===on?col.r:0,k===on?col.g:0,k===on?col.b:0);}}
    mesh.instanceColor.needsUpdate=true;emiss.needsUpdate=true;
  };aggiorna();
  return {mesh,segnali:signals,disegni:1,aggiorna};
}

export function collegaArresti32(motore,linee,zebre,arrestiCorsia,vernice69) {
  if (arrestiCorsia) {
    const rete = motore.stat.rete;
    // --- citta-nuova-82 arresto-dare-precedenza inizio ---
    const MARGINE_PRECEDENZA82 = 0.55;
    for (const {trattoId,s} of arrestiCorsia) {
      const tr = rete.tratti[trattoId];
      const haSemaforo = !!rete.incrociMap.get(tr.nodoAId)?.semaforo;
      tr.arresto67 = haSemaforo ? s - 1.5 : s - MARGINE_PRECEDENZA82;
      if (haSemaforo) tr.stopSemaforo32 = tr.arresto67;
    }
    // Allinea i punti di attesa del dare precedenza alla fila reale di triangoli (vernice69).
    if (vernice69 && Array.isArray(vernice69.segni)) {
      const areaPol82 = p => {
        let a = 0;
        for (let i = 0; i < p.length; i++) {
          const q = p[(i + 1) % p.length];
          a += p[i][0] * q[1] - q[0] * p[i][1];
        }
        return Math.abs(a) * 0.5;
      };
      const dentiTipi82 = new Set(['dente-anello69', 'dente-asse69', 'precedenza35']);
      const denti82 = vernice69.segni.filter(s => dentiTipi82.has(s.tipo) && Array.isArray(s.punti35) && areaPol82(s.punti35) < 0.4);
      const gruppi82 = new Map();
      for (const tr of rete.tratti) {
        if (tr.tipo !== 0) continue;
        const nodo = rete.nodi[tr.nodoA];
        if (!nodo || !['incrocio', 'rotonda'].includes(nodo.tipo)) continue;
        if (rete.incrociMap.get(nodo.id)?.semaforo) continue;
        const rot = rete.rotondeMap.get(nodo.id);
        const dentiNodo = denti82.filter(d => d.nodoId === nodo.id && d.stradaId === tr.stradaId);
        if (!dentiNodo.length) continue;
        const key = nodo.id + ':' + tr.stradaId;
        if (!gruppi82.has(key)) gruppi82.set(key, { denti: dentiNodo, lanes: [] });
        const racc = rot && typeof tr.raccordoRotondaId === 'number' ? rete.tratti[tr.raccordoRotondaId] : null;
        const pts = [];
        for (let i = 0; i < tr.nPunti; i++) pts.push([tr.x[i], tr.z[i], tr.s[i], tr.tx[i], tr.tz[i]]);
        if (racc) {
          for (let i = 1; i < racc.nPunti; i++) pts.push([racc.x[i], racc.z[i], tr.lunghezza + racc.s[i], racc.tx[i], racc.tz[i]]);
        } else {
          const u = tr.nPunti - 1;
          for (let d = 0.5; d <= 16; d += 0.5) pts.push([tr.x[u] + tr.tx[u] * d, tr.z[u] + tr.tz[u] * d, tr.lunghezza + d, tr.tx[u], tr.tz[u]]);
        }
        gruppi82.get(key).lanes.push({ tr, racc, pts, minS: Infinity });
      }
      for (const g of gruppi82.values()) {
        for (const d of g.denti) {
          const nV = d.punti35.length;
          let cx = 0, cz = 0;
          for (let i = 0; i < nV; i++) { cx += d.punti35[i][0]; cz += d.punti35[i][1]; }
          cx /= nV; cz /= nV;
          let bestLane = null, bestLat = Infinity, bestPt = null;
          for (const ln of g.lanes) {
            let bd = Infinity, bi = 0;
            for (let i = 0; i < ln.pts.length; i++) {
              const dd = Math.hypot(ln.pts[i][0] - cx, ln.pts[i][1] - cz);
              if (dd < bd) { bd = dd; bi = i; }
            }
            const p = ln.pts[bi];
            const lat = Math.abs(-(cx - p[0]) * p[4] + (cz - p[1]) * p[3]);
            if (bd < 2.4 && lat < bestLat) { bestLat = lat; bestLane = ln; bestPt = p; }
          }
          if (bestLane) {
            for (const [vx, vz] of d.punti35) {
              const vs = bestPt[2] + (vx - bestPt[0]) * bestPt[3] + (vz - bestPt[1]) * bestPt[4];
              if (vs < bestLane.minS) bestLane.minS = vs;
            }
          }
        }
        for (const ln of g.lanes) {
          if (!Number.isFinite(ln.minS)) continue;
          ln.tr.sDenti82 = ln.minS;
          ln.tr.arresto67 = ln.minS - MARGINE_PRECEDENZA82;
          if (ln.racc) {
            ln.racc.sDenti82 = ln.minS - ln.tr.lunghezza;
            ln.racc.arresto82 = ln.tr.arresto67 - ln.tr.lunghezza;
          }
        }
      }
      // Rileva eventuali incroci geometrici fra zona di attesa su raccordo d'ingresso e raccordi d'uscita della stessa rotonda.
      for (const rot of rete.rotonde) {
        for (const rIn of rot.raccordiIngresso) {
          if (rIn.arresto82 == null || rIn.arresto82 <= 0) continue;
          for (const rOut of rot.raccordiUscita) {
            const stessoRamo = rIn.ramoIdx === rOut.ramoIdx;
            const soglia = stessoRamo ? 2.75 : 2.8;
            let firstIn = Infinity, lastOut = -1;
            for (let i = 0; i < rIn.nPunti; i++) {
              if (rIn.s[i] > rIn.arresto82) break;
              for (let j = 0; j < rOut.nPunti; j++) {
                if (Math.hypot(rIn.x[i] - rOut.x[j], rIn.z[i] - rOut.z[j]) < soglia) {
                  if (rIn.s[i] < firstIn) firstIn = rIn.s[i];
                  if (rOut.s[j] > lastOut) lastOut = rOut.s[j];
                }
              }
            }
            if (Number.isFinite(firstIn)) {
              if (!rOut.incrociaIngresso82) rOut.incrociaIngresso82 = [];
              rOut.incrociaIngresso82.push({
                raccInId: rIn.id,
                sMinIn: Math.max(0, firstIn - 1.5),
                soloLungo: stessoRamo
              });
              if (!stessoRamo) {
                if (!rIn.incrociaUscita82) rIn.incrociaUscita82 = [];
                rIn.incrociaUscita82.push({
                  raccOutId: rOut.id,
                  sStopPrimaIn: Math.max(0, firstIn - 2.6),
                  sMaxOut: Math.min(rOut.lunghezza, lastOut + 2.6)
                });
              }
            }
          }
        }
      }
    }
    // --- citta-nuova-82 arresto-dare-precedenza fine ---
    return;
  }
  const rete=motore.stat.rete;
  for(const tr of rete.tratti){if(tr.tipo!==0)continue;const sem=rete.incroci.find(i=>i.nodoIdx===tr.nodoA)?.semaforo;if(!sem)continue;
    let best=null,d=Infinity;
    // citta-nuova-56: la linea del semaforo vicino all'incrocio vale più di quella della zebra lontana.
    for(const solo56 of [true,false]){if(best!=null&&d<5)break;best=null;d=Infinity;
    for(const st of linee){if(solo56!==!!st.semaforo56)continue;if(st.versoNodo===false)continue;if(st.tx*st.dir*tr.tx.at(-1)+st.tz*st.dir*tr.tz.at(-1)<.5)continue;
      for(let i=0;i<tr.nPunti;i++){const dd=Math.hypot(st.x-tr.x[i],st.z-tr.z[i]);if(tr.lunghezza-tr.s[i]<40&&dd<(solo56?st.larg:d)&&dd<d){d=dd;best=tr.s[i];}}}}
    if(best!=null&&d<5){tr.stopSemaforo32=best;tr.sSicuroAuto=Math.min(tr.sSicuroAuto,best-2.2);tr.sSicuroBus=Math.min(tr.sSicuroBus,best-6);}
    else{const fallback=Math.max(0,tr.lunghezza-.5);tr.stopSemaforo32=fallback;}
  }
}

export function creaPiste32(T,merge,m,piano,materiale) {
// --- citta-nuova-42b disegno inizio ---
  if(m.attraversamenti42b)return disegnaPiste42b(T,merge,m,piano,materiale);
// --- citta-nuova-42b disegno fine ---
  const parts=[],col=new T.Color(),cross=[];
  const quad=(a,b,w,c,y)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.001)return;const nx=-dz/l*w/2,nz=dx/l*w/2;
    const g=new T.BufferGeometry(),p=[[a[0]+nx,y,a[1]+nz],[a[0]-nx,y,a[1]-nz],[b[0]-nx,y,b[1]-nz],[b[0]+nx,y,b[1]+nz]];
    g.setAttribute('position',new T.Float32BufferAttribute([p[0],p[2],p[1],p[0],p[3],p[2]].flat(),3));g.computeVertexNormals();col.set(c);const cc=[];for(let i=0;i<6;i++)cc.push(col.r,col.g,col.b);g.setAttribute('color',new T.Float32BufferAttribute(cc,3));parts.push(g);};
  for(const route of m.piste32){const p=route.punti;for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    // Nastro continuo sopra i marciapiedi (y=0.126) ma sotto l'asfalto (0.15): nessuna interruzione.
    quad(a,b,2.6,'#c46a55',.126);
    quad(a,b,.14,'#f6eee7',.129);
    for(let d=0;d<l;d+=.5){const e=Math.min(l,d+.5),u=d/l,v=e/l,aa=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],bb=[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v];
      if(!piano.contiene((aa[0]+bb[0])/2,(aa[1]+bb[1])/2,.2))continue;
      quad(aa,bb,2.6,'#c46a55',.208);if(Math.floor(d)%2===0)quad(aa,bb,2.6,'#f6eee7',.211);
      cross.push({route:route.id,a:aa,b:bb});
    }
  }}
  const geo=merge(parts,false);parts.forEach(p=>p.dispose());const gruppo=new T.Group();gruppo.name='32 · piste e attraversamenti continui';
  if(geo){const mesh=new T.Mesh(geo,materiale({vertexColors:true,side:T.DoubleSide,roughness:.9}));mesh.receiveShadow=true;gruppo.add(mesh);}
  return {gruppo,disegni:geo?1:0,attraversamenti:cross};
}
// --- citta-nuova-34 driver-viabilita inizio ---
export async function compilaViabilitaAsync34(m,cedi) {
// --- citta-nuova-38 rete-leggi inizio ---
  const cache38=arguments[2],r38=cache38?.leggi38?.('rete');
  if(r38){Object.assign(m,r38.mappa);return compilaPiano35(m,r38.piano.rete,r38.piano);}
// --- citta-nuova-38 rete-leggi fine ---
// --- citta-nuova-38 rete-genera-prima inizio ---
/*
// --- citta-nuova-38 rete-genera-prima fine ---
  const it=passiViabilita34(m);let r;do{r=it.next();if(!r.done)await cedi();}while(!r.done);return r.value;
// --- citta-nuova-38 rete-genera-dopo inizio ---
*/
  const it=passiViabilita34(m);let r;do{r=it.next();if(!r.done)await cedi();}while(!r.done);
  const piano=Object.fromEntries(Object.entries(r.value).filter(([k,v])=>typeof v!=='function'&&k!=='corsie'));
  cache38?.salva38?.('rete',{piano,mappa:Object.fromEntries(['superfici32','marciapiedi32','piste32','bocche35','corsie35','isole35','bordi35','zebre33'].filter(k=>m[k]!==undefined).map(k=>[k,m[k]]))});return r.value;
// --- citta-nuova-38 rete-genera-dopo fine ---
}
// --- citta-nuova-34 driver-viabilita fine ---
