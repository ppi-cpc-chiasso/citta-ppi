// Compito 10: terreno e mobilità dolce della città nuova. Nessuna dipendenza da Three.js.
import {bloccaScavi51} from './sottopassi51.js';
import { campionaTratto } from './rete.js';
import { percorsoGrafo } from './incroci.js';
import { preparaPiste, intersezioniPista, quotaCircuito51 } from './piste-mobilita.js';
// --- citta-nuova-58 fase-pedonale inizio ---
export function semaforoZebra58(z, semafori) {
  let vicino = null, distanza = 45;
  for (const sem of semafori) {
    const d = Math.hypot(z.cx - sem.inc.x, z.cz - sem.inc.z);
    if (d < distanza) { distanza = d; vicino = sem; }
  }
  return vicino;
}

export function verdePedone58(sem, stradaId) {
  return sem.stato === 0 && !!stradaId && !sem.stradeFasi[sem.fase].includes(stradaId);
}
// --- citta-nuova-58 fase-pedonale fine ---
export const CARREGGIATA=1, MARCIAPIEDE=2, PISTA_BICI=4, ZEBRA=8, PARCO_PIAZZA=16, ACQUA=32, LUNGOLAGO=64;
const PEDONALE=MARCIAPIEDE|PARCO_PIAZZA|LUNGOLAGO;
function dentro(x,z,p) { let v=false; for(let i=0,j=p.length-1;i<p.length;j=i++) if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v; return v; }
function dist2(x,z,a,b) { const dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))); return (x-a[0]-u*dx)**2+(z-a[1]-u*dz)**2; }
function casuale(seme) { let s=seme>>>0;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296); }
export function compilaTerreno(mappa, geo, solidi={box:[],cer:[]}) {
// --- citta-nuova-34 generatore-passiTerreno34 inizio ---
  return termina34(passiTerreno34(mappa,geo,solidi));
}
function* passiTerreno34(mappa,geo,solidi) {
// --- citta-nuova-34 generatore-passiTerreno34 fine ---
// --- citta-nuova-38 terreno-leggi inizio ---
  const cache38=geo.cache38,mem38=cache38?.leggi38?.('terreno');
  if(mem38){const {passo,x0,z0,nx,nz,dati,bloccato}=mem38;
    const indice=(x,z)=>{const i=Math.floor((x-x0)/passo),j=Math.floor((z-z0)/passo);return i>=0&&i<nx&&j>=0&&j<nz?j*nx+i:-1;};
    const leggi=(x,z)=>dati[indice(x,z)]??ACQUA;
    const libero=(x,z)=>{const k=indice(x,z),m=dati[k];return k>=0&&!bloccato[k]&&!!(m&PEDONALE)&&!(m&(CARREGGIATA|ACQUA))&&(!(m&PISTA_BICI)||!!(m&ZEBRA));};
    const cammina=(x,z)=>libero(x,z)&&libero(x+.28,z)&&libero(x-.28,z)&&libero(x,z+.28)&&libero(x,z-.28),quota=(x,z)=>leggi(x,z)&LUNGOLAGO?.10:.16;
    const nastro=(p,r,bit)=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];for(let j=Math.max(0,Math.floor((Math.min(a[1],b[1])-r-z0)/passo));j<=Math.min(nz-1,Math.ceil((Math.max(a[1],b[1])+r-z0)/passo));j++)for(let k=Math.max(0,Math.floor((Math.min(a[0],b[0])-r-x0)/passo));k<=Math.min(nx-1,Math.ceil((Math.max(a[0],b[0])+r-x0)/passo));k++)if(dist2(x0+(k+.5)*passo,z0+(j+.5)*passo,a,b)<=r*r)dati[j*nx+k]=(dati[j*nx+k]&~ACQUA)|bit;}};
    const T={passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro,cache38};
    if(geo.preparaTerreno29?.passi34)return yield* geo.preparaTerreno29.passi34(T);return geo.preparaTerreno29?geo.preparaTerreno29(T):T;
  }
// --- citta-nuova-38 terreno-leggi fine ---
  // Mezzo metro: il grafo usa celle alterne, la classificazione e gli ingombri tutte le celle.
  const passo=.5, x0=-460,z0=-360,nx=1840,nz=1600, dati=new Uint8Array(nx*nz), bloccato=new Uint8Array(nx*nz);
  dati.fill(ACQUA);
  const indice=(x,z)=>{const i=Math.floor((x-x0)/passo),j=Math.floor((z-z0)/passo);return i>=0&&i<nx&&j>=0&&j<nz?j*nx+i:-1;};
// --- citta-nuova-34 raster-0-prima inizio ---
/*
// --- citta-nuova-34 raster-0-prima fine ---
  function rettangolo(ax,az,bx,bz,fn) { const i0=Math.max(0,Math.floor((ax-x0)/passo)),i1=Math.min(nx-1,Math.ceil((bx-x0)/passo)),j0=Math.max(0,Math.floor((az-z0)/passo)),j1=Math.min(nz-1,Math.ceil((bz-z0)/passo));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(x0+(i+.5)*passo,z0+(j+.5)*passo,j*nx+i); }
// --- citta-nuova-34 raster-0-dopo inizio ---
*/
  function* rettangolo(ax,az,bx,bz,fn) { const i0=Math.max(0,Math.floor((ax-x0)/passo)),i1=Math.min(nx-1,Math.ceil((bx-x0)/passo)),j0=Math.max(0,Math.floor((az-z0)/passo)),j1=Math.min(nz-1,Math.ceil((bz-z0)/passo));for(let j=j0;j<=j1;j++){if((j&7)===0)yield;for(let i=i0;i<=i1;i++)fn(x0+(i+.5)*passo,z0+(j+.5)*passo,j*nx+i); } }
// --- citta-nuova-34 raster-0-dopo fine ---
// --- citta-nuova-34 raster-1-prima inizio ---
/*
// --- citta-nuova-34 raster-1-prima fine ---
  function poligono(p,bit) { rettangolo(Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1])),(x,z,k)=>{if(dentro(x,z,p))dati[k]=(dati[k]&~ACQUA)|bit;}); }
// --- citta-nuova-34 raster-1-dopo inizio ---
*/
  function* poligono(p,bit) { yield* rettangolo(Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1])),(x,z,k)=>{if(dentro(x,z,p))dati[k]=(dati[k]&~ACQUA)|bit;}); }
// --- citta-nuova-34 raster-1-dopo fine ---
// --- citta-nuova-31 poligono-veloce inizio ---
  const xs31 = [];
// --- citta-nuova-34 raster-2-prima inizio ---
/*
// --- citta-nuova-34 raster-2-prima fine ---
  poligono = function(p,bit) {
// --- citta-nuova-34 raster-2-dopo inizio ---
*/
  poligono = function*(p,bit) {
// --- citta-nuova-34 raster-2-dopo fine ---
    const n=p.length; if(n<3) return;
    let az=Infinity,bz=-Infinity;
    for(let i=0;i<n;i++){const z=p[i][1];if(z<az)az=z;if(z>bz)bz=z;}
    const j0=Math.max(0,Math.floor((az-z0)/passo)),j1=Math.min(nz-1,Math.ceil((bz-z0)/passo));
    for(let j=j0;j<=j1;j++){
// --- citta-nuova-34 scanline-pausa inizio ---
      if((j&7)===0)yield;
// --- citta-nuova-34 scanline-pausa fine ---
      const z=z0+(j+.5)*passo;
      xs31.length=0;
      for(let i=0,k=n-1;i<n;k=i++){
        const zi=p[i][1],zk=p[k][1];
        if((zi>z)!==(zk>z)) xs31.push((p[k][0]-p[i][0])*(z-zi)/(zk-zi)+p[i][0]);
      }
      const m=xs31.length; if(m<2) continue;
      if(m===2){if(xs31[0]>xs31[1]){const t=xs31[0];xs31[0]=xs31[1];xs31[1]=t;}}
      else{for(let a=1;a<m;a++){const v=xs31[a];let b=a-1;while(b>=0&&xs31[b]>v){xs31[b+1]=xs31[b];b--;}xs31[b+1]=v;}}
      const row=j*nx;
      for(let s=0;s+1<m;s+=2){
        const xL=xs31[s],xR=xs31[s+1];
        let i0=Math.max(0,Math.floor((xL-x0)/passo-0.5));
        let i1=Math.min(nx-1,Math.ceil((xR-x0)/passo-0.5));
        while(i0<=i1&&x0+(i0+.5)*passo<xL)i0++;
        while(i1>=i0&&x0+(i1+.5)*passo>=xR)i1--;
        for(let i=i0;i<=i1;i++){const idx=row+i;dati[idx]=(dati[idx]&~ACQUA)|bit;}
      }
    }
  };
// --- citta-nuova-31 poligono-veloce fine ---
// --- citta-nuova-34 raster-3-prima inizio ---
/*
// --- citta-nuova-34 raster-3-prima fine ---
  function nastro(p,r,bit) { for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];rettangolo(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,(x,z,k)=>{if(dist2(x,z,a,b)<=r*r)dati[k]=(dati[k]&~ACQUA)|bit;});} }
// --- citta-nuova-34 raster-3-dopo inizio ---
*/
  function* nastro(p,r,bit) { for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];yield* rettangolo(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,(x,z,k)=>{if(dist2(x,z,a,b)<=r*r)dati[k]=(dati[k]&~ACQUA)|bit;});} }
// --- citta-nuova-34 raster-3-dopo fine ---
// --- citta-nuova-34 raster-call-4-prima inizio ---
/*
// --- citta-nuova-34 raster-call-4-prima fine ---
  poligono(mappa.costa,0); for(const p of mappa.penisole||[])poligono(p.punti,0);if(mappa.isolotto)poligono(mappa.isolotto,0);
// --- citta-nuova-34 raster-call-4-dopo inizio ---
*/
  yield* poligono(mappa.costa,0); for(const p of mappa.penisole||[])yield* poligono(p.punti,0);if(mappa.isolotto)yield* poligono(mappa.isolotto,0);
// --- citta-nuova-34 raster-call-4-dopo fine ---
// --- citta-nuova-34 raster-call-5-prima inizio ---
/*
// --- citta-nuova-34 raster-call-5-prima fine ---
  for(const z of mappa.zone||[])if(z.tipo==='parco'||z.tipo==='piazza')poligono(z.punti,PARCO_PIAZZA);
// --- citta-nuova-34 raster-call-5-dopo inizio ---
*/
  for(const z of mappa.zone||[])if(z.tipo==='parco'||z.tipo==='piazza')yield* poligono(z.punti,PARCO_PIAZZA);
// --- citta-nuova-34 raster-call-5-dopo fine ---
// --- citta-nuova-34 raster-call-6-prima inizio ---
/*
// --- citta-nuova-34 raster-call-6-prima fine ---
  for(const d of geo.strade){nastro(d.marPts,d.larg/2+d.mar,MARCIAPIEDE);nastro(d.pts,d.larg/2,CARREGGIATA);}
// --- citta-nuova-34 raster-call-6-dopo inizio ---
*/
  for(const d of geo.strade){yield* nastro(d.marPts,d.larg/2+d.mar,MARCIAPIEDE);yield* nastro(d.pts,d.larg/2,CARREGGIATA);}
// --- citta-nuova-34 raster-call-6-dopo fine ---
// --- citta-nuova-34 raster-call-7-prima inizio ---
/*
// --- citta-nuova-34 raster-call-7-prima fine ---
  for(const [id,r] of geo.isole){const n=mappa.nodi.find(n=>n.id===id);rettangolo(n.x-r.rMarcia,n.z-r.rMarcia,n.x+r.rMarcia,n.z+r.rMarcia,(x,z,k)=>{const d=Math.hypot(x-n.x,z-n.z);if(d<=r.rMarcia&&d>=r.rStrada1)dati[k]|=MARCIAPIEDE;if(d<=r.rStrada1&&d>=r.rStrada0)dati[k]|=CARREGGIATA;});}
// --- citta-nuova-34 raster-call-7-dopo inizio ---
*/
  for(const [id,r] of geo.isole){const n=mappa.nodi.find(n=>n.id===id);yield* rettangolo(n.x-r.rMarcia,n.z-r.rMarcia,n.x+r.rMarcia,n.z+r.rMarcia,(x,z,k)=>{const d=Math.hypot(x-n.x,z-n.z);if(d<=r.rMarcia&&d>=r.rStrada1)dati[k]|=MARCIAPIEDE;if(d<=r.rStrada1&&d>=r.rStrada0)dati[k]|=CARREGGIATA;});}
// --- citta-nuova-34 raster-call-7-dopo fine ---
// --- citta-nuova-32 terreno-superfici inizio ---
  if(mappa.viabilita32&&mappa.superfici32){
// --- citta-nuova-34 raster-call-8-prima inizio ---
/*
// --- citta-nuova-34 raster-call-8-prima fine ---
    for(const p of mappa.marciapiedi32||[])poligono(p,MARCIAPIEDE);
// --- citta-nuova-34 raster-call-8-dopo inizio ---
*/
    for(const p of mappa.marciapiedi32||[])yield* poligono(p,MARCIAPIEDE);
// --- citta-nuova-34 raster-call-8-dopo fine ---
// --- citta-nuova-34 raster-call-9-prima inizio ---
/*
// --- citta-nuova-34 raster-call-9-prima fine ---
    for(const p of mappa.superfici32)poligono(p.punti,CARREGGIATA);
// --- citta-nuova-34 raster-call-9-dopo inizio ---
*/
    for(const p of mappa.superfici32)yield* poligono(p.punti,CARREGGIATA);
// --- citta-nuova-34 raster-call-9-dopo fine ---
  }
// --- citta-nuova-32 terreno-superfici fine ---
  const ll=mappa.lungolago||{};
// --- citta-nuova-34 raster-call-10-prima inizio ---
/*
// --- citta-nuova-34 raster-call-10-prima fine ---
  if(ll.passeggiata)nastro(ll.passeggiata,1.8,LUNGOLAGO);
// --- citta-nuova-34 raster-call-10-dopo inizio ---
*/
  if(ll.passeggiata)yield* nastro(ll.passeggiata,1.8,LUNGOLAGO);
// --- citta-nuova-34 raster-call-10-dopo fine ---
// --- citta-nuova-34 raster-call-11-prima inizio ---
/*
// --- citta-nuova-34 raster-call-11-prima fine ---
  for(const p of ll.passeggiataPenisole||[])nastro(p,1.4,LUNGOLAGO);
// --- citta-nuova-34 raster-call-11-dopo inizio ---
*/
  for(const p of ll.passeggiataPenisole||[])yield* nastro(p,1.4,LUNGOLAGO);
// --- citta-nuova-34 raster-call-11-dopo fine ---
// --- citta-nuova-34 raster-call-12-prima inizio ---
/*
// --- citta-nuova-34 raster-call-12-prima fine ---
  if(ll.pistaBici)nastro(ll.pistaBici,1.1,PISTA_BICI);
// --- citta-nuova-34 raster-call-12-dopo inizio ---
*/
  if(ll.pistaBici)yield* nastro(ll.pistaBici,1.1,PISTA_BICI);
// --- citta-nuova-34 raster-call-12-dopo fine ---

  // --- citta-nuova-12 percorsi inizio ---
  // Facoltativi: soltanto il montaggio del lago passa queste tracce, prima del grafo.
// --- citta-nuova-34 raster-call-13-prima inizio ---
/*
// --- citta-nuova-34 raster-call-13-prima fine ---
  for(const p of ll.percorsiAggiuntivi||[])if(p.length>=2)nastro(p,.8,LUNGOLAGO);
// --- citta-nuova-34 raster-call-13-dopo inizio ---
*/
  for(const p of ll.percorsiAggiuntivi||[])if(p.length>=2)yield* nastro(p,.8,LUNGOLAGO);
// --- citta-nuova-34 raster-call-13-dopo fine ---
  // --- citta-nuova-12 percorsi fine ---
// --- citta-nuova-34 raster-call-14-prima inizio ---
/*
// --- citta-nuova-34 raster-call-14-prima fine ---
  for(const p of mappa.ponti||[])if(p.tipo==='pedonale')nastro(p.punti,1.2,LUNGOLAGO);
// --- citta-nuova-34 raster-call-14-dopo inizio ---
*/
  for(const p of mappa.ponti||[])if(p.tipo==='pedonale')yield* nastro(p.punti,1.2,LUNGOLAGO);
// --- citta-nuova-34 raster-call-14-dopo fine ---
// --- citta-nuova-34 raster-call-15-prima inizio ---
/*
// --- citta-nuova-34 raster-call-15-prima fine ---
  for(const b of geo.zebre)rettangolo(b.cx-b.hw-5,b.cz-b.hw-5,b.cx+b.hw+5,b.cz+b.hw+5,(x,z,k)=>{const u=(x-b.cx)*b.dx+(z-b.cz)*b.dz,v=-(x-b.cx)*b.dz+(z-b.cz)*b.dx;if(Math.abs(u)<=b.hl&&Math.abs(v)<=b.hw+3.5)dati[k]|=ZEBRA;});
// --- citta-nuova-34 raster-call-15-dopo inizio ---
*/
  for(const b of geo.zebre)yield* rettangolo(b.cx-b.hw-5,b.cz-b.hw-5,b.cx+b.hw+5,b.cz+b.hw+5,(x,z,k)=>{const u=(x-b.cx)*b.dx+(z-b.cz)*b.dz,v=-(x-b.cx)*b.dz+(z-b.cz)*b.dx;if(Math.abs(u)<=b.hl&&Math.abs(v)<=b.hw+3.5)dati[k]|=ZEBRA;});
// --- citta-nuova-34 raster-call-15-dopo fine ---
// --- citta-nuova-34 raster-call-16-prima inizio ---
/*
// --- citta-nuova-34 raster-call-16-prima fine ---
  for(const b of solidi.ruotati||[]){const r=Math.hypot(b.w,b.d)/2+1,cs=Math.cos(b.rot),sn=Math.sin(b.rot);rettangolo(b.x-r,b.z-r,b.x+r,b.z+r,(x,z,k)=>{const dx=x-b.x,dz=z-b.z;if(Math.abs(cs*dx-sn*dz)<b.w/2+.5&&Math.abs(sn*dx+cs*dz)<b.d/2+.5)bloccato[k]=1;});}
// --- citta-nuova-34 raster-call-16-dopo inizio ---
*/
  for(const b of solidi.ruotati||[]){const r=Math.hypot(b.w,b.d)/2+1,cs=Math.cos(b.rot),sn=Math.sin(b.rot);yield* rettangolo(b.x-r,b.z-r,b.x+r,b.z+r,(x,z,k)=>{const dx=x-b.x,dz=z-b.z;if(Math.abs(cs*dx-sn*dz)<b.w/2+.5&&Math.abs(sn*dx+cs*dz)<b.d/2+.5)bloccato[k]=1;});}
// --- citta-nuova-34 raster-call-16-dopo fine ---
// --- citta-nuova-34 raster-call-17-prima inizio ---
/*
// --- citta-nuova-34 raster-call-17-prima fine ---
  for(const b of solidi.box)rettangolo(b.x0-.5,b.z0-.5,b.x1+.5,b.z1+.5,(_x,_z,k)=>bloccato[k]=1);
// --- citta-nuova-34 raster-call-17-dopo inizio ---
*/
  for(const b of solidi.box)yield* rettangolo(b.x0-.5,b.z0-.5,b.x1+.5,b.z1+.5,(_x,_z,k)=>bloccato[k]=1);
// --- citta-nuova-34 raster-call-17-dopo fine ---
// --- citta-nuova-34 raster-call-18-prima inizio ---
/*
// --- citta-nuova-34 raster-call-18-prima fine ---
  for(const b of solidi.cer){const r=b.r+.45;rettangolo(b.x-r,b.z-r,b.x+r,b.z+r,(x,z,k)=>{if((x-b.x)**2+(z-b.z)**2<=r*r)bloccato[k]=1;});}
// --- citta-nuova-34 raster-call-18-dopo inizio ---
*/
  for(const b of solidi.cer){const r=b.r+.45;yield* rettangolo(b.x-r,b.z-r,b.x+r,b.z+r,(x,z,k)=>{if((x-b.x)**2+(z-b.z)**2<=r*r)bloccato[k]=1;});}
// --- citta-nuova-34 raster-call-18-dopo fine ---
// --- citta-nuova-34 nastro-runtime inizio ---
  const nastroSync34=(...a)=>termina34(nastro(...a));
// --- citta-nuova-34 nastro-runtime fine ---
// --- citta-nuova-38 terreno-salva inizio ---
  cache38?.salva38?.('terreno',{passo,x0,z0,nx,nz,dati,bloccato});
// --- citta-nuova-38 terreno-salva fine ---
  const leggi=(x,z)=>dati[indice(x,z)]??ACQUA;
  const libero=(x,z)=>{const k=indice(x,z),m=dati[k];return k>=0&&!bloccato[k]&&!!(m&PEDONALE)&&!(m&(CARREGGIATA|ACQUA))&&(!(m&PISTA_BICI)||!!(m&ZEBRA));};
  // Un centro camminabile deve lasciare anche il raggio del corpo dal bordo stradale.
  const cammina=(x,z)=>libero(x,z)&&libero(x+.28,z)&&libero(x-.28,z)&&libero(x,z+.28)&&libero(x,z-.28);
  const quota=(x,z)=>leggi(x,z)&LUNGOLAGO?.10:.16;
// --- citta-nuova-29 terreno-hook inizio ---
  // Opzione privata del montaggio ?citta=nuova; nessun cambiamento per gli altri chiamanti.
// --- citta-nuova-34 hook-terreno-prima inizio ---
/*
// --- citta-nuova-34 hook-terreno-prima fine ---
  if(geo.preparaTerreno29)return geo.preparaTerreno29({passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro});
// --- citta-nuova-34 hook-terreno-dopo inizio ---
*/

// --- citta-nuova-34 maschera-async inizio ---
// --- citta-nuova-38 grafo-cache-hook inizio ---
  if(cache38){const T={passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro:nastroSync34,cache38};if(geo.preparaTerreno29?.passi34)return yield* geo.preparaTerreno29.passi34(T);return geo.preparaTerreno29?geo.preparaTerreno29(T):T;}
// --- citta-nuova-38 grafo-cache-hook fine ---
  if(geo.preparaTerreno29?.passi34)return yield* geo.preparaTerreno29.passi34({passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro:nastroSync34});
// --- citta-nuova-34 maschera-async fine ---
  if(geo.preparaTerreno29)return geo.preparaTerreno29({passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro:nastroSync34});
// --- citta-nuova-34 hook-terreno-dopo fine ---
// --- citta-nuova-29 terreno-hook fine ---
// --- citta-nuova-34 terreno-return-prima inizio ---
/*
// --- citta-nuova-34 terreno-return-prima fine ---
  return {passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro};
// --- citta-nuova-34 terreno-return-dopo inizio ---
*/
  return {passo,x0,z0,nx,nz,dati,bloccato,indice,leggi,cammina,quota,nastro:nastroSync34};
// --- citta-nuova-34 terreno-return-dopo fine ---
}
export function compilaGrafoPedonale(terreno,zebre) {
// --- citta-nuova-34 generatore-passiGrafo34 inizio ---
  return termina34(passiGrafo34(terreno,zebre));
}
function* passiGrafo34(terreno,zebre) {
// --- citta-nuova-34 generatore-passiGrafo34 fine ---
  const T=terreno,nodi=[],celle=new Int32Array(T.nx*T.nz);celle.fill(-1);
// --- citta-nuova-38 grafo-leggi inizio ---
  const cache38=T.cache38,mem38=cache38?.leggi38?.('grafo');
  if(mem38){celle.set(mem38.celle);for(let i=0;i<mem38.pos.length;i+=3){if(i%3072===0)yield;nodi.push({id:i/3,x:mem38.pos[i],z:mem38.pos[i+1],componente:mem38.pos[i+2],archi:[]});}}
  if(!mem38){
// --- citta-nuova-38 grafo-leggi fine ---
  const aggiungi=(x,z)=>{const n={id:nodi.length,x,z,archi:[],componente:-1};nodi.push(n);return n;};
  const dettaglio=new Uint8Array(T.nx*T.nz);
  for(let k=T.nx+2;k<dettaglio.length-T.nx-2;k++)if(T.bloccato[k])for(const d of [-2,-1,1,2,-T.nx,T.nx,-2*T.nx,2*T.nx])dettaglio[k+d]=1;
  for(const z of zebre){const r=z.hw+5;for(let zz=z.cz-r;zz<=z.cz+r;zz+=.5)for(let xx=z.cx-r;xx<=z.cx+r;xx+=.5){const k=T.indice(xx,zz);if(k>=0)dettaglio[k]=1;}}
// --- citta-nuova-34 grafo-righe-prima inizio ---
/*
// --- citta-nuova-34 grafo-righe-prima fine ---
  for(let j=1;j<T.nz-1;j++)for(let i=1;i<T.nx-1;i++){if((i%2===0||j%2===0)&&!dettaglio[j*T.nx+i])continue;const x=T.x0+(i+.5)*T.passo,z=T.z0+(j+.5)*T.passo;if(T.cammina(x,z)){const n=aggiungi(x,z);celle[j*T.nx+i]=n.id;}}
// --- citta-nuova-34 grafo-righe-dopo inizio ---
*/
  for(let j=1;j<T.nz-1;j++){if((j&7)===0)yield;for(let i=1;i<T.nx-1;i++){if((i%2===0||j%2===0)&&!dettaglio[j*T.nx+i])continue;const x=T.x0+(i+.5)*T.passo,z=T.z0+(j+.5)*T.passo;if(T.cammina(x,z)){const n=aggiungi(x,z);celle[j*T.nx+i]=n.id;}}}
// --- citta-nuova-34 grafo-righe-dopo fine ---
// --- citta-nuova-38 grafo-fine-nodi inizio ---
  }
// --- citta-nuova-38 grafo-fine-nodi fine ---
  const collega=(a,b,tipo='marciapiede',zebra=null)=>{if(a===b)return;const l=Math.hypot(b.x-a.x,b.z-a.z);a.archi.push({a,b,l,tipo,zebra});b.archi.push({a:b,b:a,l,tipo,zebra});};
  const segmento=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);for(let i=1;i<n;i++)if(!T.cammina(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;};
// --- citta-nuova-34 grafo-archi-prima inizio ---
/*
// --- citta-nuova-34 grafo-archi-prima fine ---
  for(const n of nodi){const k=T.indice(n.x,n.z);for(const d of [1,T.nx,T.nx+1,T.nx-1]){const b=nodi[celle[k+d]]||nodi[celle[k+2*d]];if(b&&segmento(n,b)){const m=T.leggi(n.x,n.z),tipo=m&LUNGOLAGO?'lungolago':m&PARCO_PIAZZA?'parco':'marciapiede';collega(n,b,tipo);}}}
// --- citta-nuova-34 grafo-archi-dopo inizio ---
*/
// --- citta-nuova-38 grafo-inizio-archi inizio ---
  if(!mem38){
// --- citta-nuova-38 grafo-inizio-archi fine ---
  for(const n of nodi){if((n.id&127)===0)yield;const k=T.indice(n.x,n.z);for(const d of [1,T.nx,T.nx+1,T.nx-1]){const b=nodi[celle[k+d]]||nodi[celle[k+2*d]];if(b&&segmento(n,b)){const m=T.leggi(n.x,n.z),tipo=m&LUNGOLAGO?'lungolago':m&PARCO_PIAZZA?'parco':'marciapiede';collega(n,b,tipo);}}}
// --- citta-nuova-34 grafo-archi-dopo fine ---
// --- citta-nuova-38 grafo-fine-archi inizio ---
  }
// --- citta-nuova-38 grafo-fine-archi fine ---
  function vicino(x,z,r=8,filtro=null){let best=null,dd=r*r;for(let iz=-Math.ceil(r);iz<=r;iz+=.5)for(let ix=-Math.ceil(r);ix<=r;ix+=.5){const k=T.indice(x+ix,z+iz);if(k<0)continue;const ci=k%T.nx,cj=(k/T.nx)|0;const kk=cj*T.nx+ci,n=nodi[celle[kk]];if(!n)continue;const d=(x-n.x)**2+(z-n.z)**2;if(d<dd&&(!filtro||filtro(n))){best=n;dd=d;}}return best;}
  const attraversamenti=[];
// --- citta-nuova-38 grafo-inizio-zebre inizio ---
  if(mem38){for(const z of mem38.zebre)attraversamenti.push({...z,a:nodi[z.a],b:nodi[z.b],attivi:[],inAttesa:[],corsie:[]});const tipi=['marciapiede','lungolago','parco','zebra'];for(let i=0;i<mem38.archi.length;i+=4){if(i%4096===0)yield;const A=mem38.archi,a=A[i],b=A[i+1],t=A[i+2],z=A[i+3],l=Math.hypot(nodi[b].x-nodi[a].x,nodi[b].z-nodi[a].z);nodi[a].archi.push({a:nodi[a],b:nodi[b],l,tipo:tipi[t],zebra:z<0?null:attraversamenti[z]});}}
  else{
// --- citta-nuova-38 grafo-inizio-zebre fine ---
  for(let i=0;i<zebre.length;i++){
    const b=zebre[i],z={...b,id:i,attivi:[],inAttesa:[],corsie:[],usi:0,riposo:0,fineLotto:0};
    const candidati=segno=>{const xx=b.cx-b.dz*(b.hw+1.05)*segno,zz=b.cz+b.dx*(b.hw+1.05)*segno,es=[];
      vicino(xx,zz,5,n=>{const u=(n.x-b.cx)*b.dx+(n.z-b.cz)*b.dz,v=(-(n.x-b.cx)*b.dz+(n.z-b.cz)*b.dx)*segno;if(Math.abs(u)<1.75&&v>b.hw-.2&&v<b.hw+3.5&&!es.includes(n))es.push(n);return false;});
      es.sort((a,c)=>Math.hypot(a.x-xx,a.z-zz)-Math.hypot(c.x-xx,c.z-zz));return es;
    };
    const accessiA=candidati(-1),accessiB=candidati(1);
    const attraversabile=(a,c)=>{const n=Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/.1);for(let i=0;i<=n;i++){const x=a.x+(c.x-a.x)*i/n,zz=a.z+(c.z-a.z)*i/n,k=T.indice(x,zz),m=T.dati[k];if(k<0||T.bloccato[k]||m&ACQUA||m&CARREGGIATA&&!(m&ZEBRA))return false;}return true;};
    for(const a of accessiA){for(const c of accessiB)if(attraversabile(a,c)){z.a=a;z.b=c;break;}if(z.a)break;}
    if(!z.a||!z.b)throw new Error('Zebra senza accesso pedonale: '+i);
    collega(z.a,z.b,'zebra',z);attraversamenti.push(z);
  }
// --- citta-nuova-38 grafo-fine-zebre inizio ---
  }
// --- citta-nuova-38 grafo-fine-zebre fine ---
  // 23.12.2026: taglia i tratti che passano dentro siepi, rocce, muri e pali (prima si camminava nelle siepi dei parcheggi).
  if(!mem38&&T.ostacoli90){
    const pieno=T.ostacoli90(),capi=new Set(attraversamenti.flatMap(z=>[z.a,z.b]));let tagliati=0;
    const urta=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,n=Math.ceil(l/.2);
      for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(pieno(x,z)||pieno(x-uz*.2,z+ux*.2)||pieno(x+uz*.2,z-ux*.2))return true;}return false;};
    for(const n of nodi){if((n.id&1023)===0)yield;const liberi=n.archi.filter(e=>e.zebra||!urta(e.a,e.b));
      // Un capo delle strisce non resta mai isolato.
      if(liberi.length===n.archi.length||capi.has(n)&&!liberi.some(e=>!e.zebra))continue;
      for(const e of n.archi)if(!liberi.includes(e)&&!(capi.has(e.b)&&e.b.archi.filter(x=>!x.zebra).length<2)){e.via=true;const o=e.b.archi.find(x=>x.b===n&&!x.zebra);if(o)o.via=true;tagliati++;}
    }
    for(const n of nodi)n.archi=n.archi.filter(e=>!e.via);
    // Gli avanzi minuscoli senza strisce non accolgono pedoni.
    const visti=new Uint8Array(nodi.length);
    for(const n of nodi)if(!visti[n.id]){const c=[n];visti[n.id]=1;for(let i=0;i<c.length;i++)for(const e of c[i].archi)if(!visti[e.b.id]){visti[e.b.id]=1;c.push(e.b);}
      if(c.length<40&&!c.some(x=>capi.has(x)))for(const x of c){const k=T.indice(x.x,x.z);if(celle[k]===x.id)celle[k]=-1;}}
    T.tagliati90=tagliati;
  }
  const componenti=[];
  for(const n of nodi)if(n.componente<0){const c=[n];n.componente=componenti.length;for(let i=0;i<c.length;i++)for(const a of c[i].archi)if(a.b.componente<0){a.b.componente=n.componente;c.push(a.b);}componenti.push(c);}
// --- citta-nuova-38 grafo-salva inizio ---
  if(mem38){for(const c of mem38.componenti)componenti.push(Array.from(c,i=>nodi[i]));}
  else if(cache38?.cattura){const tipi=['marciapiede','lungolago','parco','zebra'],archi=[];for(const n of nodi)for(const e of n.archi)archi.push(e.a.id,e.b.id,tipi.indexOf(e.tipo),e.zebra?.id??-1);cache38.salva38('grafo',{celle,pos:new Float64Array(nodi.flatMap(n=>[n.x,n.z,n.componente])),archi:new Int32Array(archi),zebre:attraversamenti.map(({a,b,attivi,inAttesa,corsie,...z})=>({...z,a:a.id,b:b.id})),componenti:componenti.map(c=>new Uint32Array(c.map(n=>n.id)))});}
// --- citta-nuova-38 grafo-salva fine ---
  const coda=new Int32Array(nodi.length),visti=new Uint32Array(nodi.length),padri=new Int32Array(nodi.length);let turno=0;
  function percorso(da,a){if(da.componente!==a.componente)return [];let testa=0,fine=1;coda[0]=a.id;visti[a.id]=++turno;while(testa<fine&&visti[da.id]!==turno){const n=nodi[coda[testa++]];for(const e of n.archi)if(visti[e.b.id]!==turno){visti[e.b.id]=turno;padri[e.b.id]=n.id;coda[fine++]=e.b.id;}}const via=[];for(let n=da;n!==a;){const b=nodi[padri[n.id]],e=n.archi.find(e=>e.b===b);if(!e)return [];via.push(e);n=b;}return via;}
  return {nodi,attraversamenti,componenti,vicino,percorso,segmento};
}
function proietta(tr,x,z){let best=Infinity,s=0;for(let i=1;i<tr.nPunti;i++){const ax=tr.x[i-1],az=tr.z[i-1],dx=tr.x[i]-ax,dz=tr.z[i]-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),d=(x-ax-u*dx)**2+(z-az-u*dz)**2;if(d<best){best=d;s=tr.s[i-1]+u*(tr.s[i]-tr.s[i-1]);}}return {s,d:Math.sqrt(best)};}
// SAT senza allocazioni: usato anche prima di pubblicare le pose corrette dal risolutore auto.
export function contattoMobilita(a,b,x=b.x,z=b.z){const dx=x-a.x,dz=z-a.z;if(Math.abs(dx)+Math.abs(dz)>a.semiL+b.semiL+a.semiW+b.semiW+2)return false;
  for(let i=0;i<4;i++){const ux=i===0?a.fx:i===1?-a.fz:i===2?b.fx:-b.fz,uz=i===0?a.fz:i===1?a.fx:i===2?b.fz:b.fx;
    const r=a.semiL*Math.abs(a.fx*ux+a.fz*uz)+a.semiW*Math.abs(-a.fz*ux+a.fx*uz)+b.semiL*Math.abs(b.fx*ux+b.fz*uz)+b.semiW*Math.abs(-b.fz*ux+b.fx*uz);
    if(Math.abs(dx*ux+dz*uz)>=r+.12)return false;}return true;}
export function creaMobilita(mappa,geo,motore,solidi) {
// --- citta-nuova-34 generatore-passiMobilita34 inizio ---
  return termina34(passiMobilita34(mappa,geo,motore,solidi));
}
function* passiMobilita34(mappa,geo,motore,solidi) {
// --- citta-nuova-34 generatore-passiMobilita34 fine ---
// --- citta-nuova-34 mobilita-passaggi-prima inizio ---
/*
// --- citta-nuova-34 mobilita-passaggi-prima fine ---
  const terreno=compilaTerreno(mappa,geo,solidi),ciclabile=preparaPiste(mappa,terreno),grafo=compilaGrafoPedonale(terreno,geo.zebre),pedoni=[],bici=[],biciPista=[],rng=casuale(10122026),camp=new Float64Array(5);let tempo=0;
// --- citta-nuova-34 mobilita-passaggi-dopo inizio ---
*/
// --- citta-nuova-38 ciclabile-prima inizio ---
/*
// --- citta-nuova-38 ciclabile-prima fine ---
  const terreno=(yield* passiTerreno34(mappa,geo,solidi)),ciclabile=preparaPiste(mappa,terreno),grafo=(yield* passiGrafo34(terreno,geo.zebre)),pedoni=[],bici=[],biciPista=[],rng=casuale(10122026),camp=new Float64Array(5);let tempo=0;
// --- citta-nuova-38 ciclabile-dopo inizio ---
*/
  const preparaPiste38=(m,T)=>{bloccaScavi51(T,m.sottopassi51);const cache=geo.cache38,mem=cache?.leggi38?.('ciclabile');if(mem){T.dati.set(mem.terreno);return mem.ciclabile;}
    const ciclabile=preparaPiste(m,T);cache?.salva38?.('ciclabile',{ciclabile,terreno:T.dati});return ciclabile;};
  const terreno=(yield* passiTerreno34(mappa,geo,solidi)),ciclabile=(terreno.ostacoli90=geo.ostacoli90,preparaPiste38(mappa,terreno)),grafo=(yield* passiGrafo34(terreno,geo.zebre)),pedoni=[],bici=[],biciPista=[],rng=casuale(10122026),camp=new Float64Array(5);let tempo=0;
// --- citta-nuova-38 ciclabile-dopo fine ---
// --- citta-nuova-34 mobilita-passaggi-dopo fine ---
  // --- citta-nuova-12 panchine inizio ---
  grafo.panchine=(mappa.lungolago?.panchine||[]).map(p=>({...p,nodo:grafo.vicino(p.x,p.z,5)})).filter(p=>p.nodo);
  // --- citta-nuova-12 panchine fine ---
  for(const tr of motore.stat.rete.tratti){tr.zebre=[];for(const z of grafo.attraversamenti){if(tr.tipo===0&&z.stradaId&&tr.stradaId!==z.stradaId)continue;const p=proietta(tr,z.cx,z.cz);if(p.d>z.hw+.5)continue;campionaTratto(tr,p.s,camp);if(Math.abs((camp[0]-z.cx)*z.dx+(camp[1]-z.cz)*z.dz)>z.hl+.5)continue;const c={tratto:tr,sCentro:p.s,sStop:p.s-z.hl-1.5,zebra:z};tr.zebre.push(c);z.corsie.push(c);}tr.zebre.sort((a,b)=>a.sCentro-b.sCentro);}
  const varchi=[];
  for(const pista of ciclabile.piste){varchi.push(...intersezioniPista(motore.stat.rete,pista,grafo.attraversamenti));for(const c of pista.zebre)c.zebra.corsie.push({...c,tratto:pista});}
  // Anticipa la zebra anche sui predecessori, senza sommare le corsie affiancate del percorso.
  const rete=motore.stat.rete,predecessori=rete.tratti.map(()=>[]);
  for(let i=0;i<rete.adj.length;i++)for(const j of rete.adj[i]){const a=rete.tratti[i],b=rete.tratti[j];if(a.tipo===0&&b.tipo===0)continue;predecessori[j].push(i);}
  for(const z of [...grafo.attraversamenti,...varchi]){const sensori=z.corsie.slice(),visti=new Set(sensori.map(c=>c.tratto.id));for(let i=0;i<sensori.length;i++){const c=sensori[i];if(c.sCentro>40||c.tratto.tipo===4)continue;for(const id of predecessori[c.tratto.id]){if(visti.has(id))continue;const tr=rete.tratti[id],p={tratto:tr,sCentro:tr.lunghezza+c.sCentro,sStop:tr.lunghezza+c.sStop,zebra:z,virtuale:true};visti.add(id);tr.zebre.push(p);sensori.push(p);}}z.sensori=sensori;}
  const tutteZebre=[...grafo.attraversamenti,...varchi];
// --- citta-nuova-32 pedoni-semafori inizio ---
  function verdePedonale32(z){
    // Verde pedonale trasversale all'asse delle auto verdi; vietato sul giallo/tutto rosso.
    const sem = semaforoZebra58(z, motore.stat.semafori);
    const via = z.stradaId || z.corsie.find(c => c.tratto.tipo === 0)?.tratto.stradaId;
    return !sem || verdePedone58(sem, via);
  }
// --- citta-nuova-32 pedoni-semafori fine ---
  const zebrePerComp=grafo.componenti.map((_,ci)=>grafo.attraversamenti.filter(z=>z.a.componente===ci));
  const zebreAttive=[],pedoniInCross=[];
  let passoId=0,inAggiornaPedoni=false;
  // 101: le pose dei mezzi restano fisse durante l'aggiornamento di pedoni e bici.
  let celleVeicoli = new Int32Array(0), prossimiVeicoli = new Int32Array(0);
  let minX, minZ, nx, nz, semiLMax, semiWMax, indicizzati;
  function toccaVeicolo(ent,x,z){
    const ve = motore.veicoli;
    const r = semiLMax + ent.semiL + semiWMax + ent.semiW + 2.001;
    if (indicizzati && Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(r)) {
      const x0 = Math.max(0, Math.floor((x - r) / 16) - minX);
      const x1 = Math.min(nx - 1, Math.floor((x + r) / 16) - minX);
      const z0 = Math.max(0, Math.floor((z - r) / 16) - minZ);
      const z1 = Math.min(nz - 1, Math.floor((z + r) / 16) - minZ);
      for (let iz = z0; iz <= z1; iz++) {
        for (let ix = x0; ix <= x1; ix++) {
          for (let k = celleVeicoli[iz * nx + ix]; k; k = prossimiVeicoli[k - 1]) {
            if (contattoMobilita(ve[k - 1],ent,x,z)) return true;
          }
        }
      }
      return false;
    }
    for (let i = 0; i < ve.length; i++) {
      const v = ve[i];
      if (!v.fantasma && contattoMobilita(v,ent,x,z)) return true;
    }
    return false;
  }
  function distanzaFisica(v,z){const dx=z.cx-v.x,dz=z.cz-v.z,ux=z.dx??1,uz=z.dz??0,fu=v.fx*ux+v.fz*uz,fv=-v.fx*uz+v.fz*ux,pu=dx*ux+dz*uz,pv=-dx*uz+dz*ux,hu=z.hl+v.semiL*Math.abs(fu)+v.semiW*Math.abs(fv)+.4,hv=z.hw+1.5+v.semiL*Math.abs(fv)+v.semiW*Math.abs(fu)+.4;let lo=-Infinity,hi=Infinity;
    for(let i=0;i<2;i++){const p=i?pv:pu,f=i?fv:fu,h=i?hv:hu;if(Math.abs(f)<1e-5){if(Math.abs(p)>h)return Infinity;}else{const a=(p-h)/f,b=(p+h)/f;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}}return hi<0||lo>hi?Infinity:lo;}
  function sicura(z){
// --- citta-nuova-32 pedoni-verde inizio ---
    if(mappa.viabilita32&&!verdePedonale32(z))return false;
// --- citta-nuova-32 pedoni-verde fine ---
    if(!z.pista)return statoZebra(z)==='libera';
    let ok=true;
    for(let ci=0;ci<z.sensori.length&&ok;ci++){const c=z.sensori[ci],ve=c.tratto.veicoli;for(let vi=0;vi<ve.length;vi++){const v=ve[vi];if(v.fantasma)continue;const d=c.sCentro-v.s;if(d<-v.semiL-3)continue;const stop=c.sStop-v.semiL-v.s;if(stop<-.05||v.v>.15&&stop<v.v*v.v/12+v.v*.25+.8){ok=false;break;}}}
    return ok;
  }
  function statoZebra(z){
    if(inAggiornaPedoni&&z._statoZebraPasso===passoId)return z._statoZebra;
    let ok=true;
    for(let ci=0;ci<z.corsie.length&&ok;ci++){const c=z.corsie[ci];if(c.tratto.tipo!==4)continue;const ve=c.tratto.veicoli,L=c.tratto.lunghezza;for(let bi=0;bi<ve.length;bi++){const b=ve[bi],d=(c.sCentro-b.s+L)%L;if(d<3+b.v*b.v/3&&b.v>.1){ok=false;break;}}}
    let occupata=false;
    for(const v of motore.veicoli){
      if(v.fantasma||Math.abs(v.x-z.cx)+Math.abs(v.z-z.cz)>65)continue;
      const d=distanzaFisica(v,z);
      if(d<0){occupata=true;break;}
      if(v.v>.15&&d<v.v*v.v/12+v.v*.25+.8)ok=false;
    }
    const stato=occupata?'occupata':ok?'libera':'in arrivo';
    if(inAggiornaPedoni){z._statoZebraPasso=passoId;z._statoZebra=stato;}
    return stato;
  }
  function richiedi(p,z){if(!z.inAttesa.includes(p))z.inAttesa.push(p);}
  // citta-nuova-57: chi ha appena attraversato non torna indietro sulle stesse strisce (prima faceva avanti e indietro).
  function scegli(p){const uz=p.ultimaZebra57;if(!uz)return scegli0(p);for(let k=0;k<6;k++){scegli0(p);if(!p.percorso.some(e=>e.zebra===uz))return;}const c=grafo.componenti[p.nodo.componente];for(let k=0;k<8;k++){p.percorso=grafo.percorso(p.nodo,c[(rng()*c.length)|0]);p.i=0;if(p.percorso.length&&!p.percorso.some(e=>e.zebra===uz))return;}scegli0(p);}
  // 24.12.2026 (98): arrivato alla meta non fa dietrofront sul posto (sembrava un girotondo davanti agli ingressi): prova altre mete.
  function scegli0(p){
    for(let k=0;k<4;k++){meta98(p);const e=p.percorso[0];if(!e||((e.b.x-e.a.x)*p.fx+(e.b.z-e.a.z)*p.fz)/(e.l||1)>-.5)return;}
  }
  function meta98(p){const zs=zebrePerComp[p.nodo.componente];let target;if(zs&&zs.length){const z=zs[(p.destinazione++ + p.id)%zs.length];target=z.a===p.nodo?z.b:Math.hypot(p.nodo.x-z.a.x,p.nodo.z-z.a.z)<Math.hypot(p.nodo.x-z.b.x,p.nodo.z-z.b.z)?z.b:z.a;}else{const c=grafo.componenti[p.nodo.componente];target=c[(rng()*c.length)|0];}p.percorso=grafo.percorso(p.nodo,target);p.i=0;}
  function aggiungiPedone(spec={}){let n=spec.nodo||grafo.vicino(spec.x||0,spec.z||0,20);if(!n)n=grafo.componenti.reduce((a,b)=>a.length>b.length?a:b)[pedoni.length%grafo.componenti.reduce((a,b)=>a.length>b.length?a:b).length];const p={id:pedoni.length,nodo:n,x:n.x,z:n.z,fx:0,fz:1,semiL:.28,semiW:.28,v:0,vel:spec.vel||1.3,percorso:[],i:0,s:0,cross:null,attesa:0,fermo:0,maxFermo:0,destinazione:0,attivo:true,...spec};p.x=n.x;p.z=n.z;pedoni.push(p);scegli(p);return p;}
  function aggiornaPedoni(dt){if(!(dt>0))return;tempo+=dt;passoId++;inAggiornaPedoni=true;
    for(let zi=0;zi<tutteZebre.length;zi++){const z=tutteZebre[zi];z.riposo=z.riposo>dt?z.riposo-dt:0;z.inAttesa.length=0;}
    pedoniInCross.length=0;
// --- citta-nuova-32 finestra inizio ---
    if(!mappa.viabilita32){
// --- citta-nuova-32 finestra fine ---
    const finestra=tempo%24<3;
// --- citta-nuova-32 finestra32 inizio ---
    }
    const finestra=mappa.viabilita32||tempo%24<3;
// --- citta-nuova-32 finestra32 fine ---
    for(let pi=0;pi<pedoni.length;pi++){const p=pedoni[pi];p.v=0;if(!p.attivo&&!p.cross)continue;let e=p.percorso[p.i];if(!e){scegli(p);e=p.percorso[p.i];if(!e)continue;}
      if(e.zebra&&!p.cross){
        const z=e.zebra;
        const gruppoAperto=!z.attivi.length||tempo<=z.fineLotto;
        const puoChiedere=finestra&&z.riposo<=0&&gruppoAperto&&(!mappa.viabilita32||verdePedonale32(z));
        const stato=puoChiedere?statoZebra(z):null;
        // Una zebra occupata da un veicolo deve prima sgomberarsi. Chi è già a piedi sulle strisce conserva la precedenza.
        if(puoChiedere&&stato!=='occupata')richiedi(p,z);
        p.attesa+=dt;
        if(stato!=='libera'){
          p.fermo+=dt;
          if(p.fermo>p.maxFermo)p.maxFermo=p.fermo;
          if(p.attesa>28){const a=p.nodo.archi.find(a=>!a.zebra);if(a){p.percorso=[a];p.i=0;p.s=0;p.attesa=0;}}
          continue;
        }
        if(!z.attivi.length)z.fineLotto=tempo+1;
        p.cross=z;p.inizioCross=tempo;z.attivi.push(p);p.attesa=0;z.usi++;
      }
      // 23.12.2026: due persone che vanno nella stessa direzione non camminano una dentro l'altra: la seconda rallenta.
      let passo90=1;if(!e.zebra)for(let qi=0;qi<pi;qi++){const o=pedoni[qi];if(o.cross||Math.abs(o.x-p.x)>.8||Math.abs(o.z-p.z)>.8||!(o.v>0))continue;
        const ex=(e.b.x-e.a.x)/e.l,ez=(e.b.z-e.a.z)/e.l;if(o.fx*ex+o.fz*ez>.2&&(o.x-p.x)*ex+(o.z-p.z)*ez>-.35){passo90=.35;break;}}
      const vel=e.zebra?Math.max(1.8,p.vel):p.vel*passo90,resto=e.l-p.s,ds=Math.min(resto,vel*dt);const xx=e.a.x+(e.b.x-e.a.x)*(p.s+ds)/e.l,zz=e.a.z+(e.b.z-e.a.z)*(p.s+ds)/e.l;
      if(toccaVeicolo(p,xx,zz)){p.fermo+=dt;if(p.fermo>p.maxFermo)p.maxFermo=p.fermo;
// --- citta-nuova-29 attraversamento-bloccato inizio ---
        // Se una coda raggiunge una zebra già impegnata, torna al bordo libero subito.
        // Ripristina anche la prenotazione logica: nessuna persona ferma sulla carreggiata.
        if(geo.preparaTerreno29&&p.cross){
          const a=e.a,b=e.b,da=Math.hypot(p.x-a.x,p.z-a.z),db=Math.hypot(p.x-b.x,p.z-b.z);
          const primo=da<=db?a:b,secondo=primo===a?b:a;
          const target=terreno.cammina(primo.x,primo.z)&&!toccaVeicolo(p,primo.x,primo.z)?primo
            :terreno.cammina(secondo.x,secondo.z)&&!toccaVeicolo(p,secondo.x,secondo.z)?secondo:null;
          if(target){const z=p.cross;z.attivi.splice(z.attivi.indexOf(p),1);if(!z.attivi.length)z.riposo=3;
            p.cross=null;p.nodo=target;p.x=target.x;p.z=target.z;p.s=0;p.percorso=[];p.i=0;p.fermo=0;p.attesa=0;
            p.recuperi=(p.recuperi||0)+1;continue;}
        }
// --- citta-nuova-29 attraversamento-bloccato fine ---
        if(p.cross&&tempo-p.inizioCross>12){const target=!toccaVeicolo(p,e.b.x,e.b.z)?e.b:!toccaVeicolo(p,e.a.x,e.a.z)?e.a:null;if(target){const z=p.cross;z.attivi.splice(z.attivi.indexOf(p),1);if(!z.attivi.length)z.riposo=5;p.cross=null;p.nodo=target;p.x=target.x;p.z=target.z;p.s=0;p.percorso=[];p.i=0;p.fermo=0;p.recuperi=(p.recuperi||0)+1;}}
        else if(!p.cross&&p.fermo>1.5){const target=grafo.vicino(p.x,p.z,5,n=>Math.hypot(n.x-p.x,n.z-p.z)>.35&&n.componente===p.nodo.componente&&!toccaVeicolo(p,n.x,n.z));if(target){p.nodo=target;p.x=target.x;p.z=target.z;p.s=0;p.percorso=[];p.i=0;p.fermo=0;p.recuperi=(p.recuperi||0)+1;}}
        if(p.cross)pedoniInCross.push(p);
        continue;}
      p.s+=ds;p.v=ds/dt;p.fx=(e.b.x-e.a.x)/e.l;p.fz=(e.b.z-e.a.z)/e.l;p.x=e.a.x+p.fx*p.s;p.z=e.a.z+p.fz*p.s;p.fermo=0;
      if(p.s>=e.l-1e-8){p.nodo=e.b;p.i++;p.s=0;if(p.cross){const z=p.cross;p.ultimaZebra57=z;z.attivi.splice(z.attivi.indexOf(p),1);if(!z.attivi.length)z.riposo=3;p.cross=null;}}
      if(p.cross)pedoniInCross.push(p);
    }
    inAggiornaPedoni=false;
    zebreAttive.length=0;
    const zs=grafo.attraversamenti;
    for(let zi=0;zi<zs.length;zi++){const z=zs[zi];if(z.attivi.length||(z.inAttesa.length&&z.riposo<=0))zebreAttive.push(z);}
  }
  // Le bici senza pista condividono prenotazioni, precedenze e distanze del motore.
  const ammessi=rete.tratti.map(t=>{for(let s=0;s<=t.lunghezza;s+=.25){campionaTratto(t,s,camp);if(!(terreno.leggi(camp[0],camp[1])&CARREGGIATA))return false;}return true;});
  const reteBici={...rete,adj:rete.adj.map((a,i)=>ammessi[i]?a.filter(j=>ammessi[j]):[])};
// --- citta-nuova-39 bici-origine-prima inizio ---
/*
// --- citta-nuova-39 bici-origine-prima fine ---
  const origine=rete.tratti.find(t=>t.tipo===0&&t.stradaId==='spina-2');
// --- citta-nuova-39 bici-origine-dopo inizio ---
*/
  const origine=rete.tratti.find(t=>t.tipo===0&&t.stradaId===(rete.viabilita39?'spina-1':'spina-2'));
// --- citta-nuova-39 bici-origine-dopo fine ---
  const corsieBici=rete.tratti.filter(t=>t.tipo===0&&ammessi[t.id]&&percorsoGrafo(reteBici,origine.id,t.id)&&percorsoGrafo(reteBici,t.id,origine.id));
  function aggiungiBiciStrada(spec={}){let v=null;for(let i=0;i<80&&!v;i++){const tr=corsieBici[(rng()*corsieBici.length)|0];v=motore.aggiungiVeicolo({tipo:'bici',lunghezza:1.9,larghezza:1.55,vmax:4.2,trattoId:tr.id,...spec});}if(v){v.bici=true;v.ripianificaMobilita=()=>{let p=null;for(let i=0;i<20&&(!p||p.length<2);i++)p=percorsoGrafo(reteBici,v.tratto.id,corsieBici[(rng()*corsieBici.length)|0].id);if(!p||p.length<2)return false;v.percorso=p;v.iPerc=0;v.nodoDest=-1;return true;};v.ripianificaMobilita();bici.push(v);}return v;}
  function aggiungiBiciPista(spec={}){const pista=spec.pista||ciclabile.piste[biciPista.length%ciclabile.piste.length];if(!pista)return null;let s=spec.s??pista.lunghezza*((biciPista.length+.5)/32);for(let i=0;i<100&&pista.veicoli.some(b=>Math.min(Math.abs(b.s-s),pista.lunghezza-Math.abs(b.s-s))<3);i++)s=(s+3.5)%pista.lunghezza;const b={...spec,id:bici.length+biciPista.length,pista,s,v:0,vmax:spec.vmax||3.5,semiL:.95,semiW:.32,x:0,z:0,fx:1,fz:0,attivo:spec.attivo??true,varco:null};campionaTratto(pista,b.s,camp);[b.x,b.z,b.fx,b.fz]=camp;b.y=quotaCircuito51(pista,b.s);biciPista.push(b);pista.veicoli.push(b);return b;}
  function aggiornaBiciPista(dt){if(!(dt>0))return;for(let bi=0;bi<biciPista.length;bi++){const b=biciPista[bi],pista=b.pista;let libero=b.vmax*dt;
    if(!b.attivo&&!b.varco){b.v=0;continue;}b.riposo=b.riposo>dt?b.riposo-dt:0;
    const L=pista.lunghezza,pv=pista.veicoli;
    // Le bici rientrate a casa restano nel registro, ma non sono ostacoli sulla pista.
    for(let oi=0;oi<pv.length;oi++){const o=pv[oi];if(o===b||!o.attivo&&!o.varco)continue;const d=(o.s-b.s+L)%L;if(d-2.5<libero)libero=d>2.5?d-2.5:0;}
    for(let ci=0;ci<pista.zebre.length;ci++){const c=pista.zebre[ci],z=c.zebra,d=(c.sCentro-b.s+L)%L;if(d<9&&(z.attivi.length||z.inAttesa.length)&&d-2.4<libero)libero=d>2.4?d-2.4:0;}
    if(b.varco){const z=b.varco,d=(b.s-z.sB+L)%L;if(d>z.sOut-z.sIn+3&&d<L/2){z.attivi.splice(z.attivi.indexOf(b),1);b.varco=null;}}
    for(let zi=0;zi<pista.varchiAuto.length;zi++){if(b.varco||b.riposo>0)break;const z=pista.varchiAuto[zi],d=(z.sB-b.s+L)%L;if(d>8||b.varco===z)continue;z.inAttesa.push(b);if(!sicura(z)){b.attesaVarco=(b.attesaVarco||0)+dt;if(b.attesaVarco>3){b.riposo=5;b.attesaVarco=0;}if(d-3<libero)libero=d>3?d-3:0;}else if(d<3.5&&!b.varco){b.varco=z;b.attesaVarco=0;z.attivi.push(b);}}
    if(b.riposo>0)libero=0;
    b.fermo=b.v<.1?(b.fermo||0)+dt:0;if(b.fermo>(b.maxFermo||0))b.maxFermo=b.fermo;
    if(b.fermo>20&&!b.varco){let best=-1,d=3;for(let j=0;j<pista.nPunti;j++){if(pista.tx[j]*b.fx+pista.tz[j]*b.fz>-.8)continue;const dd=Math.hypot(pista.x[j]-b.x,pista.z[j]-b.z);if(dd<d&&!toccaVeicolo(b,pista.x[j],pista.z[j])){best=j;d=dd;}}if(best>=0){b.s=pista.s[best];b.x=pista.x[best];b.z=pista.z[best];b.fx=pista.tx[best];b.fz=pista.tz[best];b.fermo=0;b.riposo=0;}}
    b.v=Math.min(libero/dt,b.v+1.5*dt);const nuovoS=(b.s+b.v*dt)%L;campionaTratto(pista,nuovoS,camp);
    const y=quotaCircuito51(pista,nuovoS);
    if(y>=-1.8&&toccaVeicolo(b,camp[0],camp[1])){b.v=0;continue;}
    b.y=y;b.s=nuovoS;b.x=camp[0];b.z=camp[1];b.fx=camp[2];b.fz=camp[3];
  }}
  // Il motore applica il limite prima dell'integrazione: la posizione di arresto riguarda il centro del mezzo.
  motore.stat.mobilita={ultimaCausa:10,
    libero(v){
      const limP=v.semiL+v.semiW+2.56,vx=v.x,vz=v.z;
      for(let i=0;i<pedoni.length;i++){const p=pedoni[i];if(!p.attivo&&!p.cross)continue;if(Math.abs(p.x-vx)+Math.abs(p.z-vz)>limP)continue;if(contattoMobilita(v,p)){this.ultimaCausa=10;return false;}}
      const limB=v.semiL+v.semiW+3.27;
      for(let i=0;i<biciPista.length;i++){const b=biciPista[i];if(!b.attivo||b.y<-1.8)continue;if(Math.abs(b.x-vx)+Math.abs(b.z-vz)>limB)continue;if(contattoMobilita(v,b)){this.ultimaCausa=11;return false;}}
      return true;
    },
    limite(v){let stop=Infinity;this.ultimaCausa=10;const vx=v.x,vz=v.z;
      for(let i=0;i<zebreAttive.length;i++){const z=zebreAttive[i];if(Math.abs(vx-z.cx)+Math.abs(vz-z.cz)>65)continue;const d=distanzaFisica(v,z);if(d>=0){const s=d>.5?d-.5:0;if(s<stop)stop=s;}}
      for(let i=0;i<pedoniInCross.length;i++){const p=pedoniInCross[i],dx=p.x-vx,dz=p.z-vz,l=dx*v.fx+dz*v.fz,r=Math.abs(-dx*v.fz+dz*v.fx);if(l>v.semiL&&l<50&&r<v.semiW+.5){const s=l-v.semiL-.6;if(s<stop)stop=s>0?s:0;}}
      const tz=v.tratto.zebre;
      if(tz)for(let i=0;i<tz.length;i++){const c=tz[i],z=c.zebra;if(!z.attivi.length&&(!z.inAttesa.length||z.riposo>0))continue;const d=c.sStop-v.semiL-v.s;if(d>=-.05&&d<stop){stop=d>0?d:0;this.ultimaCausa=z.pista?11:10;}}
      return stop;
    }};

  return {terreno,grafo,ciclabile,pedoni,bici,biciPista,varchi,aggiungiPedone,aggiungiBiciStrada,aggiungiBiciPista,aggiorna(dt){
    if (!(dt > 0)) return;
    const ve = motore.veicoli;
    minX = minZ = Infinity;
    let maxX = -Infinity, maxZ = -Infinity;
    semiLMax = semiWMax = 0;
    for (let i = 0; i < ve.length; i++) {
      const v = ve[i];
      if (v.fantasma) continue;
      const x = Math.floor(v.x / 16), z = Math.floor(v.z / 16);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
      semiLMax = Math.max(semiLMax, v.semiL);
      semiWMax = Math.max(semiWMax, v.semiW);
    }
    nx = maxX - minX + 1;
    nz = maxZ - minZ + 1;
    // 101: riusa i buffer e limita l'area indicizzata se i mezzi sono molto distanti.
    const dimensione = nx * nz;
    indicizzati = nx > 0 && nz > 0 && dimensione <= ve.length * 64 && Number.isFinite(semiLMax + semiWMax);
    if (indicizzati) {
      if (celleVeicoli.length < dimensione) celleVeicoli = new Int32Array(dimensione * 2);
      else celleVeicoli.fill(0, 0, dimensione);
      if (prossimiVeicoli.length < ve.length) prossimiVeicoli = new Int32Array(ve.length * 2);
      for (let i = ve.length - 1; i >= 0; i--) {
        const v = ve[i];
        if (v.fantasma) continue;
        const ix = Math.floor(v.x / 16) - minX, iz = Math.floor(v.z / 16) - minZ;
        const k = iz * nx + ix;
        prossimiVeicoli[i] = celleVeicoli[k];
        celleVeicoli[k] = i + 1;
      }
    }
    aggiornaPedoni(dt);
    aggiornaBiciPista(dt);
  },sicura,distanzaFisica,get tempo(){return tempo;}};
}
// --- citta-nuova-34 mobilita-cooperativa inizio ---
// Solo il montaggio ?citta=nuova usa l'API asincrona; API storiche sincrone intatte.
function termina34(it) { let r; do { r=it.next(); } while(!r.done); return r.value; }
export async function creaMobilitaAsync34(mappa,geo,motore,solidi,cedi) {
  const it=passiMobilita34(mappa,geo,motore,solidi); let r;
  do { r=it.next(); if(!r.done)await cedi(); } while(!r.done);
  return r.value;
}
// --- citta-nuova-34 mobilita-cooperativa fine ---
