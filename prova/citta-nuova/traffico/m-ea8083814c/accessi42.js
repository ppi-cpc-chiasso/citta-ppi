// --- citta-nuova-42 accessi inizio ---
import clip from './poligoni39.js';
import {area35, geometria35, offset35} from './viabilita35.js';
// --- citta-nuova-43 alias-pianta-prima inizio ---
/*
// --- citta-nuova-43 alias-pianta-prima fine ---
import {piantaParcheggi42} from './parcheggi42.js';
// --- citta-nuova-43 alias-pianta-dopo inizio ---
*/
import {piantaParcheggi42 as piantaPrecedente42} from './parcheggi42.js';
// --- citta-nuova-43 alias-pianta-dopo fine ---

// --- citta-nuova-43 pianta-prima inizio ---
/*
// --- citta-nuova-43 pianta-prima fine ---
export {piantaParcheggi42};
// --- citta-nuova-43 pianta-dopo inizio ---
*/
import {piantaParcheggi43} from './parcheggi42.js';

export function piantaParcheggi42(bassa, nuova=false) {
  return nuova ? piantaParcheggi43(bassa) : piantaPrecedente42(bassa);
}
// --- citta-nuova-43 pianta-dopo fine ---

export function larghezzaAccesso42(q) {
// --- citta-nuova-43 larghezza-passo-prima inizio ---
/*
// --- citta-nuova-43 larghezza-passo-prima fine ---
  return q.tipo === 'casa' ? 2.3 : 5;
// --- citta-nuova-43 larghezza-passo-dopo inizio ---
*/
  return q.tipo === 'casa' ? 2.3 : 6;
// --- citta-nuova-43 larghezza-passo-dopo fine ---
}

export function puntoLotto42(q, x, z) {
  const c = Math.cos(q.rot), s = Math.sin(q.rot);
  return [q.x + c*x + s*z, q.z - s*x + c*z];
}

function sezione(q, x, z) {
  return [q.px + q.fx*z - q.fz*x, q.pz + q.fz*z + q.fx*x];
}

export function boccaAccesso42(q) {
  const w = larghezzaAccesso42(q)/2;
// --- citta-nuova-43 bocca-passo-prima inizio ---
/*
// --- citta-nuova-43 bocca-passo-prima fine ---
  return [sezione(q,-w,q.r-.48), sezione(q,w,q.r-.48)];
// --- citta-nuova-43 bocca-passo-dopo inizio ---
*/
  return [sezione(q,-w,q.r-.22), sezione(q,w,q.r-.22)];
// --- citta-nuova-43 bocca-passo-dopo fine ---
}

export function geometriaAccesso42(T, q) {
  const w = larghezzaAccesso42(q)/2, silo = q.tipo === 'autosilo';
  const terminale = q.tipo === 'raso' ? .24 : silo ? .42 : .23;
  const sezioni = [
    [boccaAccesso42(q), .153],
    [[sezione(q,-w,q.r+.35), sezione(q,w,q.r+.35)], .156]
  ];
// --- citta-nuova-43 passo-autosilo-prima inizio ---
/*
// --- citta-nuova-43 passo-autosilo-prima fine ---
  if (silo) sezioni.push([[puntoLotto42(q,-w,q.d/2+3),puntoLotto42(q,w,q.d/2+3)], .23]);
  const interno = silo ? 4.8 : w;
// --- citta-nuova-43 passo-autosilo-dopo inizio ---
*/
  const interno = w;
// --- citta-nuova-43 passo-autosilo-dopo fine ---
  sezioni.push([[puntoLotto42(q,-interno,q.d/2-.04),puntoLotto42(q,interno,q.d/2-.04)], terminale]);
  const pos = [], colori = [], indici = [];
  const c = new T.Color(q.tipo === 'raso' ? 0x585d64 : 0x55585d);
  for (const [i, [punti,y]] of sezioni.entries()) {
    for (const [x,z] of punti) {pos.push(x,y,z); colori.push(c.r,c.g,c.b);}
    if (i) {const a=2*i-2;indici.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colori,3));
  g.setIndex(indici);
  g.computeVertexNormals();
  const risultato=g.toNonIndexed();
  g.dispose();
  return risultato;
}

export function ritagliaNastroPedonale42(contorno, piano) {
  const xs=contorno.map(p=>p[0]), zs=contorno.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), z0=Math.min(...zs), z1=Math.max(...zs);
  const vicine=piano.asfalto.filter(p=>p.x0<x1&&p.x1>x0&&p.z0<z1&&p.z1>z0);
  if(!vicine.length)return [[contorno]];
  return clip.difference([contorno],...vicine.map(p=>[p.punti]))
    .map(p=>p.map(r=>r.slice(0,-1)));
}

export function troncaPercorsiPedonali42(percorsi, piano, margine=.08) {
  const risultato=[];
  for(const punti of percorsi){
    if(punti.length<2)continue;
    let tratto=[];
    const chiudi=()=>{if(tratto.length>=2)risultato.push(tratto);tratto=[];};
    if(!piano.contiene(...punti[0],margine))tratto.push(punti[0]);
    for(let i=1;i<punti.length;i++){
      const a=punti[i-1], b=punti[i], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25));
      let precedente=a, bloccato=piano.contiene(...a,margine);
      for(let j=1;j<=n;j++){
        const p=j===n?b:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
        const strada=piano.contiene(...p,margine);
        if(strada&&!bloccato){
          if(tratto.at(-1)!==precedente)tratto.push(precedente);
          chiudi();
        }
        if(!strada&&(bloccato||j===n))tratto.push(p);
        precedente=p;
        bloccato=strada;
      }
    }
    chiudi();
  }
  return risultato;
}

export function terminaSentiero42(h, piano) {
  const centro=p=>[(p[0]+p[3])/2,(p[2]+p[5])/2];
  const fineNastro=(nastro)=>{
    for(let i=1;i<nastro.length;i++){
      const a=nastro[i-1], b=nastro[i], [ax,az]=centro(a), [bx,bz]=centro(b);
      const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.25);
      for(let j=1;j<=n;j++){
        const t=j/n;
        if(!piano.contiene(ax+(bx-ax)*t,az+(bz-az)*t,.6))continue;
        const fine=(j-1)/n, salvo=nastro.slice(0,i);
        if(fine>0)salvo.push(a.map((v,k)=>v+(b[k]-v)*fine));
        return salvo;
      }
    }
    return nastro;
  };
  const rilievo=fineNastro(h.rilievo), raccordo=fineNastro(h.raccordo);
  return {...h,rilievo,raccordo,punti:rilievo===h.rilievo?h.punti:rilievo.map(centro)};
}

export function cordoliAccessi42(T, piano, lotti, unisci) {
  const varchi=lotti.map(q=>{
    const w=larghezzaAccesso42(q)/2+.1;
    return [[sezione(q,-w,q.r-1),sezione(q,w,q.r-1),sezione(q,w,q.r+1.5),sezione(q,-w,q.r+1.5)]];
  });
// --- citta-nuova-42b varchi-cordolo inizio ---
  varchi.push(...(arguments[4]||[]));
// --- citta-nuova-42b varchi-cordolo fine ---
  const parti=[];
  for (const p of piano.bordo) {
    const esterno=offset35(p,-.16,true);
    const anello=area35(p)>0?[esterno,p]:[p.slice().reverse(),esterno];
    const ritagli=clip.difference(anello,...varchi);
    for (const [contorno,...fori] of ritagli) {
      const g=geometria35(T,[contorno.slice(0,-1)],fori.map(f=>f.slice(0,-1)),.175);
      if(g)parti.push(g);
    }
  }
  const g=unisci(parti,false);
  for(const p of parti)p.dispose();
  return g;
}
// --- citta-nuova-42 accessi fine ---
// --- citta-nuova-43 accessi inizio ---

export function stalliRaso43(q) {
  const file=q.file||1, n=Math.ceil((q.capacita+(q.ospedale?4:0))/file);
  const stalli=[];
  for(let fila=0;fila<file;fila++)for(let col=0;col<n;col++){
    const x=(col-(n-1)/2)*2.5;
    if(q.ospedale&&fila===1&&Math.abs(x)<4.9)continue;
    stalli.push({x,z:fila===0?-q.d/2+3.95:q.d/2-2.7,rot:fila===0?0:Math.PI});
  }
  return stalli;
}

export function riservaAccessi43(lotti, ospedale) {
  const fasce=ospedale.servizio43?.cammino||[];
  return (x,z,r=0)=>lotti.some(q=>{
    const dx=x-q.x,dz=z-q.z,c=Math.cos(q.rot),s=Math.sin(q.rot);
    const u=Math.abs(dx*c-dz*s), v=dx*s+dz*c;
    return u<q.w/2+r&&Math.abs(v)<q.d/2+r||
      u<larghezzaAccesso42(q)/2+r&&v>=q.d/2-r&&v<q.d/2+q.mar+.3+r;
  })||fasce.some(f=>f.slice(1).some((b,i)=>{
    const a=f[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<1.2+r;
  }));
}

export function spostaLampione43(p,tx,tz,riserva,piano,inTerra) {
  if(!riserva(...p,.25))return p;
  for(let d=1;d<=15;d++)for(const segno of [-1,1]){
    const x=p[0]+tx*d*segno,z=p[1]+tz*d*segno;
    if(inTerra(x,z)&&!piano.contiene(x,z,.22)&&!riserva(x,z,.25))return [x,z];
  }
  return p;
}

export function varchiOspedale43(h) {
  const {x,z0,z1}=h.servizio43.zebra;
  return [[[ [x-1.25,z0-.3],[x+1.25,z0-.3],[x+1.25,z1+.3],[x-1.25,z1+.3] ]]];
}

export function geometriaOspedale43(T,h) {
  const {cammino,zebra}=h.servizio43;
  const color=(g,tinta)=>{
    const c=new T.Color(tinta), a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)a.set([c.r,c.g,c.b],i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    return g;
  };
  const parti=[];
  const g=new T.BufferGeometry(), pos=[];
  const quad=(a,b,c,d)=>pos.push(...a,...b,...c,...a,...c,...d);
  for(const segmento of cammino)for(let i=1;i<segmento.length;i++){
    const [x,z,y]=segmento[i-1], [a,b,k]=segmento[i];
    const dx=a-x,dz=b-z,l=Math.hypot(dx,dz),u=-1.2*dz/l,v=1.2*dx/l;
    quad([x-u,y,z-v],[x+u,y,z+v],[a+u,k,b+v],[a-u,k,b-v]);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  parti.push(color(g,0xe6decb));
  for(let z=zebra.z0+.35;z<zebra.z1;z+=.7){
    const g=new T.PlaneGeometry(2.4,.36).rotateX(-Math.PI/2).translate(zebra.x,.157,z).toNonIndexed();
    g.deleteAttribute('uv');
    parti.push(color(g,0xf6f5f0));
  }
  return parti;
}
// --- citta-nuova-43 accessi fine ---
