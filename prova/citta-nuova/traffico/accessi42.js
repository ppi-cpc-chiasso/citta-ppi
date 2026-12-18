// --- citta-nuova-42 accessi inizio ---
import clip from './poligoni39.js';
import {area35, geometria35, offset35} from './viabilita35.js';
import {piantaParcheggi42} from './parcheggi42.js';

export {piantaParcheggi42};

export function larghezzaAccesso42(q) {
  return q.tipo === 'casa' ? 2.3 : 5;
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
  return [sezione(q,-w,q.r-.48), sezione(q,w,q.r-.48)];
}

export function geometriaAccesso42(T, q) {
  const w = larghezzaAccesso42(q)/2, silo = q.tipo === 'autosilo';
  const terminale = q.tipo === 'raso' ? .24 : silo ? .42 : .23;
  const sezioni = [
    [boccaAccesso42(q), .153],
    [[sezione(q,-w,q.r+.35), sezione(q,w,q.r+.35)], .156]
  ];
  if (silo) sezioni.push([[puntoLotto42(q,-w,q.d/2+3),puntoLotto42(q,w,q.d/2+3)], .23]);
  const interno = silo ? 4.8 : w;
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
