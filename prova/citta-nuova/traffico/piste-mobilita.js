// Compito 10: corsie bidirezionali in sede propria e collegamenti geometrici ai flussi auto.
import { campionaTratto } from './rete.js';
function profilo(punti) { const s=[0];for(let i=1;i<punti.length;i++)s.push(s[i-1]+Math.hypot(punti[i][0]-punti[i-1][0],punti[i][1]-punti[i-1][1]));return {punti,s,lunghezza:s.at(-1)}; }
function punto(p,s,out){let i=1;while(i<p.s.length-1&&p.s[i]<s)i++;const a=p.punti[i-1],b=p.punti[i],l=p.s[i]-p.s[i-1],u=Math.max(0,Math.min(1,(s-p.s[i-1])/l));out[0]=a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=(b[0]-a[0])/l;out[3]=(b[1]-a[1])/l;return out;}
export function circuitoPista(punti) {
  const p=profilo(punti),q=new Float64Array(4),via=[];
  const lato=dir=>{for(let s=dir>0?1:p.lunghezza-1;dir>0?s<=p.lunghezza-1:s>=1;s+=dir*.5){punto(p,s,q);via.push([q[0]-q[3]*.5*dir,q[1]+q[2]*.5*dir]);}};
  lato(1);punto(p,p.lunghezza-1,q);
  for(let i=1;i<=12;i++){const a=i*Math.PI/12;via.push([q[0]+q[2]*Math.sin(a)*.5-q[3]*Math.cos(a)*.5,q[1]+q[3]*Math.sin(a)*.5+q[2]*Math.cos(a)*.5]);}
  lato(-1);punto(p,1,q);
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
    for(const p of main){via.push(p);for(const branch of mappa.piste32.slice(1))if(branch.punti[0]===p){via.push(...branch.punti.slice(1),...branch.punti.slice(0,-1).reverse());}}
    const pista=circuitoPista(via);pista.id=0;
    for(const p of mappa.piste32)terreno.nastro(p.punti,1.3,4);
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
export function intersezioniPista(rete,pista,zebre) {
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
