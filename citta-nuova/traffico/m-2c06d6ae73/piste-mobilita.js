// Compito 10: corsie bidirezionali in sede propria e collegamenti geometrici ai flussi auto.
import { campionaTratto } from './rete.js';
import {quotaPista51,QUOTA_PISTA} from './sottopassi51.js';
// --- citta-nuova-83 import attraversamenti inizio ---
import {profiliAttraversamenti83,quotaAttraversamenti83} from './ciclabile42b.js';
// --- citta-nuova-83 import attraversamenti fine ---
function profilo(punti) { const s=[0];for(let i=1;i<punti.length;i++)s.push(s[i-1]+Math.hypot(punti[i][0]-punti[i-1][0],punti[i][1]-punti[i-1][1]));return {punti,s,lunghezza:s.at(-1)}; }
function punto(p,s,out){let i=1;while(i<p.s.length-1&&p.s[i]<s)i++;const a=p.punti[i-1],b=p.punti[i],l=p.s[i]-p.s[i-1],u=Math.max(0,Math.min(1,(s-p.s[i-1])/l));out[0]=a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=(b[0]-a[0])/l;out[3]=(b[1]-a[1])/l;return out;}
// 104: il rientro può seguire un percorso diverso dall'andata (stessi estremi).
export function circuitoPista(punti,rientro=punti) {
  let p=profilo(punti);const q=new Float64Array(4),via=[];
  const lato=dir=>{for(let s=dir>0?1:p.lunghezza-1;dir>0?s<=p.lunghezza-1:s>=1;s+=dir*.5){punto(p,s,q);via.push([q[0]-q[3]*.5*dir,q[1]+q[2]*.5*dir]);}};
  lato(1);punto(p,p.lunghezza-1,q);
  for(let i=1;i<=12;i++){const a=i*Math.PI/12;via.push([q[0]+q[2]*Math.sin(a)*.5-q[3]*Math.cos(a)*.5,q[1]+q[3]*Math.sin(a)*.5+q[2]*Math.cos(a)*.5]);}
  p=profilo(rientro);lato(-1);punto(p,1,q);
  for(let i=1;i<=12;i++){const a=i*Math.PI/12;via.push([q[0]-q[2]*Math.sin(a)*.5+q[3]*Math.cos(a)*.5,q[1]-q[3]*Math.sin(a)*.5-q[2]*Math.cos(a)*.5]);}
  via.push(via[0]);const f=profilo(via),n=via.length;
  const tr={id:-1,tipo:4,nPunti:n,lunghezza:f.lunghezza,s:Float32Array.from(f.s),x:Float32Array.from(via.map(v=>v[0])),z:Float32Array.from(via.map(v=>v[1])),tx:new Float32Array(n),tz:new Float32Array(n),vCurva:new Float32Array(n).fill(4),lutPasso:2,lutIdx:new Uint16Array(Math.ceil(f.lunghezza/2)+1),veicoli:[],varchiAuto:[],zebre:[]};
  let k=0;for(let i=0;i<tr.lutIdx.length;i++){while(k<n-2&&f.s[k+1]<i*2)k++;tr.lutIdx[i]=k;}
  for(let i=0;i<n;i++){const a=via[Math.max(0,i-1)],b=via[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;tr.tx[i]=(b[0]-a[0])/l;tr.tz[i]=(b[1]-a[1])/l;}
  return tr;
}
export function preparaPiste(mappa,terreno) {
  const piste=[],disegni=[],q=new Float64Array(4);
// --- citta-nuova-32 piste inizio ---
  if(mappa.viabilita32){
    // Un solo itinerario continuo visita dorsale e due rami; i ritorni alle mete
    // sono in sede propria. Il centro del circuito resta sempre nel nastro disegnato.
    const main=mappa.piste32[0].punti,via=[];
// --- citta-nuova-42b innesti-prima inizio ---
/*
// --- citta-nuova-42b innesti-prima fine ---
    for(const p of main){via.push(p);for(const branch of mappa.piste32.slice(1))if(branch.punti[0]===p){via.push(...branch.punti.slice(1),...branch.punti.slice(0,-1).reverse());}}
// --- citta-nuova-42b innesti-dopo inizio ---
*/
    const rami=mappa.piste32.slice(1);
    for(const p of main){
      via.push(p);
      for(const {id,punti} of rami)if(!(id==='penisola-1'&&mappa.sottopassi51?.galleria)&&punti[0][0]===p[0]&&punti[0][1]===p[1]){
        via.push(...punti.slice(1),...punti.slice(0,-1).reverse());
      }
    }
// --- citta-nuova-42b innesti-dopo fine ---
    // 104: andata dal faro e dalla nuova galleria, ritorno dal sottopasso diretto: nessuna inversione a U sottoterra.
    let andata=via;const g104=mappa.sottopassi51?.galleria?.completa;
    if(g104){
      const uguali=(a,b)=>a[0]===b[0]&&a[1]===b[1],i0=via.findIndex(p=>uguali(p,g104[0])),i1=via.findIndex((p,i)=>i>i0&&uguali(p,g104.at(-1)));
      if(i0>=0&&i1>i0)andata=[...via.slice(0,i0),...g104,...via.slice(i1+1)];
    }
    const pista=circuitoPista(andata,via);pista.id=0;
    // --- citta-nuova-83 quote pista attraversamenti inizio ---
    const asfalto83=mappa.sottopassi51?.asfalto||(terreno?.leggi?((x,z)=>Boolean(terreno.leggi(x,z)&1)):null);
    const profili83=profiliAttraversamenti83(mappa,asfalto83,8);
    if(mappa.sottopassi51||profili83.length){
      pista.y51=Float32Array.from(pista.x,(x,i)=>{
        const base=mappa.sottopassi51?quotaPista51(mappa.sottopassi51,x,pista.z[i]):QUOTA_PISTA;
        return quotaAttraversamenti83(profili83,x,pista.z[i],base);
      });
    }
    // --- citta-nuova-83 quote pista attraversamenti fine ---
// --- citta-nuova-42b doppio-senso inizio ---
    if(mappa.attraversamenti42b)pista.doppiaSede42b=true;
// --- citta-nuova-42b doppio-senso fine ---
    for(const p of (mappa.sottopassi51?.sede||mappa.piste32.map(v=>v.punti)))terreno.nastro(p,1.3,4);
    if(g104)terreno.nastro(mappa.piste32.find(v=>v.id==='penisola-1').punti,1.3,4); // compresa la rampa aperta della galleria
    return {piste:[pista],disegni:[],rete32:mappa.piste32};
  }
// --- citta-nuova-32 piste fine ---
  if(mappa.lungolago?.pistaBici)piste.push(circuitoPista(mappa.lungolago.pistaBici));
  // I tratti nuovi sono esterni ai marciapiedi e si interrompono prima di solidi o incroci.
  for(const s of mappa.strade.filter(s=>s.tipo==='viale'))for(const lato of [-1,1]){
    const p=profilo(s.punti),off=(s.larghezza/2+(s.marciapiede||2.4)+1.5)*lato;let via=[];
    const chiudi=()=>{if(via.length>24){piste.push(circuitoPista(via));disegni.push(via);terreno.nastro(via,1.1,4);}via=[];};
    for(let u=12;u<p.lunghezza-12;u+=1){punto(p,u,q);const x=q[0]-q[3]*off,z=q[1]+q[2]*off;let libero=true;
      for(const v of [-1.2,0,1.2]){const xx=x-q[3]*v,zz=z+q[2]*v,k=terreno.indice(xx,zz);if(k<0||terreno.bloccato[k]||terreno.leggi(xx,zz)&(1|2|32|64))libero=false;}
      if(libero)via.push([x,z]);else chiudi();
    }chiudi();
  }
  for(let i=0;i<piste.length;i++)piste[i].id=i;
  return {piste,disegni};
}
export function quotaCircuito51(pista,s) {
  if(!pista.y51)return QUOTA_PISTA;
  let i=pista.lutIdx[Math.floor(s/pista.lutPasso)]??pista.nPunti-2;
  while(i<pista.nPunti-2&&pista.s[i+1]<s)i++;
  const a=pista.s[i],b=pista.s[i+1];
  return pista.y51[i]+(pista.y51[i+1]-pista.y51[i])*(b>a?(s-a)/(b-a):0);
}

export function intersezioniPista(rete,pista,zebre) {
// --- citta-nuova-31 intersezioni-pista-griglia inizio ---
  const varchi31=[],camp31=new Float64Array(5);
  const cell31=8,grid31=new Map();
  let pMinX=Infinity,pMaxX=-Infinity,pMinZ=Infinity,pMaxZ=-Infinity;
  for(let j=1;j<pista.nPunti;j++){
    const bx0=pista.x[j-1],bz0=pista.z[j-1],bx1=pista.x[j],bz1=pista.z[j];
    const x0=bx0<bx1?bx0:bx1,x1=bx0>bx1?bx0:bx1,z0=bz0<bz1?bz0:bz1,z1=bz0>bz1?bz0:bz1;
    if(x0<pMinX)pMinX=x0;if(x1>pMaxX)pMaxX=x1;if(z0<pMinZ)pMinZ=z0;if(z1>pMaxZ)pMaxZ=z1;
    for(let cx=Math.floor(x0/cell31);cx<=Math.floor(x1/cell31);cx++)
      for(let cz=Math.floor(z0/cell31);cz<=Math.floor(z1/cell31);cz++){
        const k=cx+','+cz;let a=grid31.get(k);if(!a){a=[];grid31.set(k,a);}a.push(j);
      }
  }
  const seen31=new Int32Array(pista.nPunti);let stamp31=0;
  for(const tr of rete.tratti){
    let tMinX=Infinity,tMaxX=-Infinity,tMinZ=Infinity,tMaxZ=-Infinity;
    for(let i=0;i<tr.nPunti;i++){const x=tr.x[i],z=tr.z[i];if(x<tMinX)tMinX=x;if(x>tMaxX)tMaxX=x;if(z<tMinZ)tMinZ=z;if(z>tMaxZ)tMaxZ=z;}
    if(tMaxX<pMinX||tMinX>pMaxX||tMaxZ<pMinZ||tMinZ>pMaxZ)continue;
    let precedente=-100;
// --- citta-nuova-42b deduplica-stato inizio ---
    const incroci42b=pista.doppiaSede42b?[]:null;
// --- citta-nuova-42b deduplica-stato fine ---
    for(let i=1;i<tr.nPunti;i++){
      const ax=tr.x[i-1],az=tr.z[i-1],tx1=tr.x[i],tz1=tr.z[i];
      const sx0=ax<tx1?ax:tx1,sx1=ax>tx1?ax:tx1,sz0=az<tz1?az:tz1,sz1=az>tz1?az:tz1;
      if(sx1<pMinX||sx0>pMaxX||sz1<pMinZ||sz0>pMaxZ)continue;
      const dx=tx1-ax,dz=tz1-az;
      stamp31++;
      const cands=[];
      for(let cx=Math.floor(sx0/cell31);cx<=Math.floor(sx1/cell31);cx++)
        for(let cz=Math.floor(sz0/cell31);cz<=Math.floor(sz1/cell31);cz++){
          const a=grid31.get(cx+','+cz);if(!a)continue;
          for(let m=0;m<a.length;m++){const j=a[m];if(seen31[j]!==stamp31){seen31[j]=stamp31;cands.push(j);}}
        }
      if(!cands.length)continue;
      if(cands.length>1)cands.sort((a,b)=>a-b);
      for(let ci=0;ci<cands.length;ci++){
        const j=cands[ci],bx=pista.x[j-1],bz=pista.z[j-1],ex=pista.x[j]-bx,ez=pista.z[j]-bz,den=dx*ez-dz*ex;
        if(Math.abs(den)<1e-8)continue;
        const u=((bx-ax)*ez-(bz-az)*ex)/den,v=((bx-ax)*dz-(bz-az)*dx)/den;if(u<0||u>1||v<0||v>1)continue;
// --- citta-nuova-42b deduplica-prima inizio ---
/*
// --- citta-nuova-42b deduplica-prima fine ---
        const s=tr.s[i-1]+u*(tr.s[i]-tr.s[i-1]),sB=pista.s[j-1]+v*(pista.s[j]-pista.s[j-1]);if(Math.abs(s-precedente)<2)continue;precedente=s;
// --- citta-nuova-42b deduplica-dopo inizio ---
*/
        const s=tr.s[i-1]+u*(tr.s[i]-tr.s[i-1]),sB=pista.s[j-1]+v*(pista.s[j]-pista.s[j-1]);
        if(pista.y51&&quotaCircuito51(pista,sB)<-1.8)continue;
        if(incroci42b){
          // La stessa corsia auto incrocia entrambi i sensi della ciclabile a un metro
          // di distanza. Un doppione è vicino anche lungo il circuito della bici.
          if(incroci42b.some(p=>Math.abs(s-p.s)<2&&Math.abs(sB-p.sB)<2))continue;
          incroci42b.push({s,sB});
        }else{
          if(Math.abs(s-precedente)<2)continue;
          precedente=s;
        }
// --- citta-nuova-42b deduplica-dopo fine ---
        const z={id:'bici-'+pista.id+'-'+varchi31.length,attivi:[],inAttesa:[],corsie:[],sensori:[],riposo:0,hl:2,hw:2,usi:0,cx:ax+u*dx,cz:az+u*dz,pista,sB};
        const c={tratto:tr,sCentro:s,sStop:s-3.5,zebra:z};tr.zebre.push(c);z.corsie.push(c);varchi31.push(z);pista.varchiAuto.push(z);
      }
    }
  }
  for(const z of zebre){let d=Infinity,s=0;for(let j=0;j<pista.nPunti;j++){if(pista.y51?.[j]<-.65)continue;const dd=Math.hypot(pista.x[j]-z.cx,pista.z[j]-z.cz);if(dd<d){d=dd;s=pista.s[j];}}if(d<z.hw+3.5){campionaTratto(pista,s,camp31);pista.zebre.push({zebra:z,sCentro:s,sStop:s-3});}}
  varchi31.sort((a,b)=>a.sB-b.sB);
  const gruppi31=[];
  for(const z of varchi31){let g=gruppi31.at(-1);if(!g||z.sB-g.sOut>10){g={...z,sIn:z.sB,sOut:z.sB,corsie:[]};gruppi31.push(g);}g.sOut=Math.max(g.sOut,z.sB);for(const c of z.corsie){c.zebra=g;g.corsie.push(c);}}
  for(const g of gruppi31){g.sB=g.sIn;const s=(g.sIn+g.sOut)/2;campionaTratto(pista,s,camp31);g.cx=camp31[0];g.cz=camp31[1];g.dx=-camp31[3];g.dz=camp31[2];g.hw=(g.sOut-g.sIn)/2+2;}
  pista.varchiAuto=gruppi31;
  return gruppi31;
// --- citta-nuova-31 intersezioni-pista-griglia fine ---
  const varchi=[],camp=new Float64Array(5);
  // Intersezioni segmento-segmento, una sola volta; accorpa l'ingresso e l'uscita della stessa sede.
  for(const tr of rete.tratti){let precedente=-100;
    for(let i=1;i<tr.nPunti;i++)for(let j=1;j<pista.nPunti;j++){
      const ax=tr.x[i-1],az=tr.z[i-1],dx=tr.x[i]-ax,dz=tr.z[i]-az,bx=pista.x[j-1],bz=pista.z[j-1],ex=pista.x[j]-bx,ez=pista.z[j]-bz,den=dx*ez-dz*ex;if(Math.abs(den)<1e-8)continue;
      const u=((bx-ax)*ez-(bz-az)*ex)/den,v=((bx-ax)*dz-(bz-az)*dx)/den;if(u<0||u>1||v<0||v>1)continue;
      const s=tr.s[i-1]+u*(tr.s[i]-tr.s[i-1]),sB=pista.s[j-1]+v*(pista.s[j]-pista.s[j-1]);if(Math.abs(s-precedente)<2)continue;precedente=s;
      const z={id:'bici-'+pista.id+'-'+varchi.length,attivi:[],inAttesa:[],corsie:[],sensori:[],riposo:0,hl:2,hw:2,usi:0,cx:ax+u*dx,cz:az+u*dz,pista,sB};
      const c={tratto:tr,sCentro:s,sStop:s-3.5,zebra:z};tr.zebre.push(c);z.corsie.push(c);varchi.push(z);pista.varchiAuto.push(z);
    }
  }
  // Anche un pedone che attraversa la sede ciclabile sul prolungamento della zebra ha precedenza.
  for(const z of zebre){let d=Infinity,s=0;for(let j=0;j<pista.nPunti;j++){const dd=Math.hypot(pista.x[j]-z.cx,pista.z[j]-z.cz);if(dd<d){d=dd;s=pista.s[j];}}if(d<z.hw+3.5){campionaTratto(pista,s,camp);pista.zebre.push({zebra:z,sCentro:s,sStop:s-3});}}
  // Un'unica prenotazione copre tutte le corsie della stessa strada: la bici non aspetta a metà carreggiata.
  varchi.sort((a,b)=>a.sB-b.sB);
  const gruppi=[];
  for(const z of varchi){let g=gruppi.at(-1);if(!g||z.sB-g.sOut>10){g={...z,sIn:z.sB,sOut:z.sB,corsie:[]};gruppi.push(g);}g.sOut=Math.max(g.sOut,z.sB);for(const c of z.corsie){c.zebra=g;g.corsie.push(c);}}
  for(const g of gruppi){g.sB=g.sIn;const s=(g.sIn+g.sOut)/2;campionaTratto(pista,s,camp);g.cx=camp[0];g.cz=camp[1];g.dx=-camp[3];g.dz=camp[2];g.hw=(g.sOut-g.sIn)/2+2;}
  pista.varchiAuto=gruppi;
  return gruppi;
}
