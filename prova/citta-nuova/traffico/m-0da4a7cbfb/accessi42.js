// --- citta-nuova-42 accessi inizio ---
import clip from './poligoni39.js';
import {area35, geometria35, offset35} from './viabilita35.js';
// --- citta-nuova-73 lampioni-vialetti-import inizio ---
import {distanza32} from './viabilita32.js';
// --- citta-nuova-73 lampioni-vialetti-import fine ---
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
  return q.larghezzaPasso ?? (q.tipo === 'casa' ? 2.3 : 6);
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
  const file=q.file||1, varco=!!(q.ospedale||q.varco), n=Math.ceil((q.capacita+(varco?4:0))/file);
  const stalli=[];
  for(let fila=0;fila<file;fila++)for(let col=0;col<n;col++){
    const x=(col-(n-1)/2)*2.5;
    if(varco&&fila===1&&Math.abs(x)<4.9)continue;
    stalli.push({x,z:fila===0?-q.d/2+3.95:q.d/2-2.7,rot:fila===0?0:Math.PI});
  }
  return stalli;
}

export function riservaAccessi43(lotti, ospedale) {
  const fasce=ospedale.servizio43?.cammino||[];
  const s45b=servizioAutosilo45b();
  const parchi45b=datiParcoAnelliFaro45b();
  return (x,z,r=0)=>lotti.some(q=>{
    const dx=x-q.x,dz=z-q.z,c=Math.cos(q.rot),s=Math.sin(q.rot);
    const u=Math.abs(dx*c-dz*s), v=dx*s+dz*c;
    return u<q.w/2+r&&Math.abs(v)<q.d/2+r||
      u<larghezzaAccesso42(q)/2+r&&v>=q.d/2-r&&v<q.d/2+q.mar+.3+r;
  })||fasce.some(f=>f.slice(1).some((b,i)=>{
    const a=f[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<1.2+r;
  }))||s45b.riserva(x,z,r)||parchi45b.riserva(x,z,r);
}

// --- citta-nuova-73 lampioni-vialetti inizio ---
export function spostaLampione43(p,tx,tz,riserva,piano,inTerra,vialetti=null) {
  const vicinoVialetto=(x,z)=>Array.isArray(vialetti)&&vialetti.some(v=>v?.punti?.length>=2&&distanza32(x,z,v.punti)<1.0);
  if(!riserva(...p,.25)&&!vicinoVialetto(...p))return p;
  const suMar=piano.sulMarciapiede?.(...p);
  for(let d=.5;d<=15;d+=.5)for(const segno of [-1,1]){
    const x=p[0]+tx*d*segno,z=p[1]+tz*d*segno;
    if(inTerra(x,z)&&!piano.contiene(x,z,.22)&&(!suMar||piano.sulMarciapiede(x,z))&&!riserva(x,z,.25)&&!vicinoVialetto(x,z))return [x,z];
  }
  return p;
}
// --- citta-nuova-73 lampioni-vialetti fine ---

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
// --- citta-nuova-45b accessi inizio ---
export const ANELLI_FARO_45B = [[-148, 274], [148, 274]];

function distSeg45b(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

function distPoli45b(x, z, pts) {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, distSeg45b(x, z, pts[i - 1], pts[i]));
  return d;
}

function colora45b(T, g, hex) {
  const out = g.index ? g.toNonIndexed() : g;
  if (out.getAttribute('uv')) out.deleteAttribute('uv');
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  const c = new T.Color(hex), n = out.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  out.setAttribute('color', new T.BufferAttribute(arr, 3));
  if (out !== g) g.dispose();
  return out;
}

function nastroPiano45b(T, pts, larg, y, hex, bordo) {
  const pos = [], ind = [];
  const half = larg / 2;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    pos.push(pts[i][0] + nx * half, y, pts[i][1] + nz * half, pts[i][0] - nx * half, y, pts[i][1] - nz * half);
    if (i) { const k = (i - 1) * 2; ind.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  const n = g.attributes.position.count, norm = new Float32Array(n * 3);
  for (let i = 0; i < norm.length; i += 3) norm[i + 1] = 1;
  g.setAttribute('normal', new T.BufferAttribute(norm, 3));
  const out = [colora45b(T, g, hex)];
  if (bordo) {
    const bw = 0.14;
    for (const lato of [-1, 1]) {
      const bp = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l * lato, nz = dx / l * lato;
        bp.push([pts[i][0] + nx * (half + bw / 2), pts[i][1] + nz * (half + bw / 2)]);
      }
      out.push(...nastroPiano45b(T, bp, bw, y + 0.008, bordo, null));
    }
  }
  return out;
}

let _cacheServizio45b = null;
export function servizioAutosilo45b() {
  if (_cacheServizio45b) return _cacheServizio45b;
  const strada = [[5.8, -204.0], [15.0, -204.0], [25.0, -204.0]];
  for (let i = 1; i <= 12; i++) {
    const t = i / 12, s = 3 * t * t - 2 * t * t * t;
    strada.push([25.0 + 19.0 * t, -204.0 + 12.4 * s]);
  }
  strada.push([58.0, -191.6], [72.0, -191.6]);
  // 23.12.2026: la strada finiva nel prato e il parcheggio dello stadio non aveva accesso: ora li collega.
  for (let i = 1; i <= 10; i++) {
    const t = i / 10, s = 3 * t * t - 2 * t * t * t;
    strada.push([72.0 + 24.0 * t, -191.6 + 13.3 * s]);
  }
  strada.push([101.4, -178.3]);
  const larg = 7.0, mar = 2.4;
  // Vialetto pedonale da 2 m dall'angolo NW (scala/ascensore) al piazzale della stazione (x = 22).
  const cammino = [[44.3, -219.2], [21.8, -219.2]];
  const suAsfalto = (x, z) => distPoli45b(x, z, strada) <= larg / 2 + 0.05;
  const suMarciapiede = (x, z) => {
    const d = distPoli45b(x, z, strada);
    return d > larg / 2 - 0.05 && d <= larg / 2 + mar + 0.12;
  };
  const riserva = (x, z, r = 0) =>
    distPoli45b(x, z, strada) < larg / 2 + mar + 0.4 + r ||
    distPoli45b(x, z, cammino) < 1.3 + r;
  _cacheServizio45b = {
    strada, larg, mar, cammino,
    lotto: { x: 58.0, z: -209.5, w: 28, d: 24, rot: 0 },
    varcoFineNord: [[[4.8, -207.7], [8.6, -207.7], [8.6, -200.3], [4.8, -200.3]]],
    suAsfalto, suMarciapiede, riserva
  };
  return _cacheServizio45b;
}

export function varchiAutosilo45b() {
  return [servizioAutosilo45b().varcoFineNord];
}

export function geometriaAutosilo45b(T, servizio = servizioAutosilo45b()) {
  const { strada, larg, mar, cammino } = servizio;
  const parti = [];
  // Carreggiata di servizio da fine-nord all'autosilo (7 m) + testata arrotondata.
  parti.push(...nastroPiano45b(T, strada, larg, 0.156, 0x55585d, null));

  // Marciapiedi su entrambi i lati (2,4 m); sul lato nord lascia aperto il passo carraio x in [55..61].
  const off = larg / 2 + mar / 2;
  const nordA = [], nordB = [], sud = [];
  for (let i = 0; i < strada.length; i++) {
    const a = strada[Math.max(0, i - 1)], b = strada[Math.min(strada.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    // Per strada verso +x: normale sinistra (nord, -z) = (dz/l, -dx/l)
    const nx = dz / l, nz = -dx / l;
    const pN = [strada[i][0] + nx * off, strada[i][1] + nz * off];
    const pS = [strada[i][0] - nx * off, strada[i][1] - nz * off];
    if (i > 0) sud.push(pS);
    if (i > 0 && strada[i][0] <= 54.8) nordA.push(pN);
  }
  nordA.push([54.9, -191.6 - off]);
  nordB.push([61.1, -191.6 - off], [72.0, -191.6 - off]);
  for (let i = 1; i < strada.length - 1; i++) if (strada[i][0] > 73) {
    const a = strada[i - 1], b = strada[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    nordB.push([strada[i][0] + dz / l * off, strada[i][1] - dx / l * off]);
  }
  nordB.push([99.4, -178.3 - off]); sud[sud.length - 1][0] = 99.4;
  if (nordA.length >= 2) parti.push(...nastroPiano45b(T, nordA, mar, 0.175, 0xd9d2c3, 0xb4afa4));
  if (nordB.length >= 2) parti.push(...nastroPiano45b(T, nordB, mar, 0.175, 0xd9d2c3, 0xb4afa4));
  if (sud.length >= 2) parti.push(...nastroPiano45b(T, sud, mar, 0.175, 0xd9d2c3, 0xb4afa4));

  // Vialetto pedonale da 2 m (scala/ascensore NW -> piazzale stazione).
  parti.push(...nastroPiano45b(T, cammino, 2.0, 0.162, 0xe6decb, 0xb7b1a6));
  return parti;
}

export function filtraLotti45b(lots, paths, edificiOBB, zebre, nodi) {
  const mappa = new Map();
  const tenuti = [];
  for (let i = 0; i < lots.length; i++) {
    const q = lots[i];
    // Regola 4: nessun parcheggio dentro un anello stradale chiuso (penisole del faro).
    if (ANELLI_FARO_45B.some(([ax, az]) => Math.hypot(q.x - ax, q.z - az) < 16)) continue;
    // Regola 6: nessuna piazzola privata orfana o entro 7 m da zebre/incroci.
    if (q.tipo === 'casa') {
      const casa = paths.find(p => p.posto === i && p.casa === q.casa) || paths.find(p => p.casa === q.casa);
      const edif = casa && edificiOBB.find(e => e.tipo === 'casa' && Math.hypot(e.cx - casa.cx, e.cz - casa.cz) < 1.0);
      if (!edif || Math.hypot(edif.cx - q.x, edif.cz - q.z) > 14) continue;
      const vicinoZebra = (zebre || []).some(z => Math.hypot(z.cx - q.px, z.cz - q.pz) < 7 + (z.hl || 1.5));
      const vicinoNodo = (nodi || []).some(n => (n.tipo === 'rotonda' || n.tipo === 'incrocio') &&
        Math.hypot(n.x - q.px, n.z - q.pz) < (n.raggio || 8) + 7);
      if (vicinoZebra || vicinoNodo) continue;
    }
    mappa.set(i, tenuti.length);
    tenuti.push(q);
  }
  const percorsi = paths.map(p => {
    if (p.posto == null) return p;
    const nuovo = mappa.get(p.posto);
    if (nuovo == null) { const { posto, stallo, distanza, ...resto } = p; return resto; }
    return nuovo === p.posto ? p : { ...p, posto: nuovo };
  });
  return { lots: tenuti, paths: percorsi, rimossi: lots.length - tenuti.length };
}

let _cacheParchi45b = null;
export function datiParcoAnelliFaro45b() {
  if (_cacheParchi45b) return _cacheParchi45b;
  const parchi = ANELLI_FARO_45B.map(([cx, cz], idx) => {
    const s = idx === 0 ? 1 : -1; // simmetrico tra penisola ovest ed est
    const sentiero = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const dx = (-14.5 + 29.0 * t) * s;
      const dz = Math.sin(t * Math.PI * 2) * 3.6 - Math.cos(t * Math.PI) * 0.4;
      sentiero.push([cx + dx, cz + dz]);
    }
    const panchine = [
      { x: cx - 5.8 * s, z: cz + 5.6, rot: idx === 0 ? 2.65 : -2.65 },
      { x: cx + 0.0 * s, z: cz - 2.6, rot: 0 },
      { x: cx + 5.8 * s, z: cz - 5.6, rot: idx === 0 ? -0.45 : 0.45 }
    ];
    const alberi = [
      { x: cx + 7.2 * s, z: cz + 4.4, scala: 1.05, tinta: 0x6ea64d },
      { x: cx + 8.6 * s, z: cz - 3.6, scala: 0.92, tinta: 0x7cb358 },
      { x: cx + 2.4 * s, z: cz + 7.8, scala: 1.0, tinta: 0x649a47 },
      { x: cx - 6.8 * s, z: cz - 5.2, scala: 0.88, tinta: 0x7bb054 }
    ];
    const cespugli = [
      { x: cx + 4.5 * s, z: cz + 6.2, r: 0.85, tinta: 0x5c9442 },
      { x: cx - 3.2 * s, z: cz + 7.4, r: 0.78, tinta: 0x69a34c },
      { x: cx + 9.4 * s, z: cz + 1.2, r: 0.72, tinta: 0x5a9140 },
      { x: cx - 9.2 * s, z: cz - 1.5, r: 0.80, tinta: 0x67a04a },
      { x: cx + 3.2 * s, z: cz - 7.6, r: 0.75, tinta: 0x5f9644 }
    ];
    const fiori = [
      { x: cx - 2.2 * s, z: cz + 4.2, tinta: 0xf2b5c4 },
      { x: cx + 3.6 * s, z: cz - 4.4, tinta: 0xf7dc79 },
      { x: cx + 6.6 * s, z: cz + 1.8, tinta: 0xf2b5c4 },
      { x: cx - 7.4 * s, z: cz + 2.2, tinta: 0x9fc8f0 }
    ];
    return { cx, cz, sentiero, panchine, alberi, cespugli, fiori };
  });
  const riserva = (x, z, r = 0) => parchi.some(p =>
    distPoli45b(x, z, p.sentiero) < 1.25 + r ||
    p.panchine.some(b => Math.hypot(x - b.x, z - b.z) < 1.35 + r) ||
    p.alberi.some(a => Math.hypot(x - a.x, z - a.z) < 1.5 + r)
  );
  _cacheParchi45b = { parchi, riserva };
  return _cacheParchi45b;
}

export function parcoAnelliFaro45b(T, merge) {
  const { parchi } = datiParcoAnelliFaro45b();
  const parti = [], solidi = [];
  const box = (w, h, d, x, y, z, hex, ry = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    parti.push(colora45b(T, g, hex));
  };
  for (const p of parchi) {
    // Compito 88: il prato del parco è a 0,045 m e l'anello pavimentato a 0,119: il vialetto sta appena sopra il prato
    // e alle estremità passa sotto la pavimentazione (prima galleggiava a 0,165 sopra entrambi).
    parti.push(...nastroPiano45b(T, p.sentiero, 1.6, 0.06, 0xe6decb, 0xc8c1b2));
    for (const b of p.panchine) {
      const c = Math.cos(b.rot), s = Math.sin(b.rot);
      box(1.75, 0.09, 0.48, b.x, 0.62, b.z, 0xb07d50, b.rot);
      box(1.75, 0.36, 0.08, b.x - s * 0.22, 0.88, b.z - c * 0.22, 0xa27045, b.rot);
      for (const lx of [-0.72, 0.72]) {
        box(0.10, 0.55, 0.44, b.x + c * lx, 0.325, b.z - s * lx, 0x3f464f, b.rot); // gambe fino al prato (88)
      }
      solidi.push({ x: b.x, z: b.z, r: 0.95, top: 1.1, tipo: 'panchina45b' });
    }
    for (const a of p.alberi) {
      const hT = 2.0 * a.scala;
      const tr = new T.CylinderGeometry(0.14 * a.scala, 0.22 * a.scala, hT, 6);
      tr.scale(1, (hT + 0.12) / hT, 1); tr.translate(a.x, 0.04 + (hT + 0.12) / 2, a.z); // tronco fino al prato (88)
      parti.push(colora45b(T, tr, 0x7b563a));
      const ch1 = new T.IcosahedronGeometry(1.55 * a.scala, 0);
      ch1.scale(1.0, 0.92, 1.0);
      ch1.translate(a.x, 0.16 + hT + 1.05 * a.scala, a.z);
      parti.push(colora45b(T, ch1, a.tinta));
      const ch2 = new T.IcosahedronGeometry(1.05 * a.scala, 0);
      ch2.translate(a.x + 0.55 * a.scala, 0.16 + hT + 1.75 * a.scala, a.z - 0.35 * a.scala);
      parti.push(colora45b(T, ch2, a.tinta));
      solidi.push({ x: a.x, z: a.z, r: 0.45, top: 0.16 + hT + 2.4 * a.scala, tipo: 'albero45b' });
    }
    for (const c of p.cespugli) {
      const g = new T.IcosahedronGeometry(c.r, 0);
      g.scale(1.1, 0.75, 1.1);
      g.translate(c.x, 0.16 + c.r * 0.45, c.z);
      parti.push(colora45b(T, g, c.tinta));
    }
    for (const f of p.fiori) {
      const b = new T.IcosahedronGeometry(0.55, 0);
      b.scale(1.2, 0.45, 1.2);
      b.translate(f.x, 0.16 + 0.18, f.z);
      parti.push(colora45b(T, b, 0x5c9644));
      for (const [ox, oz] of [[-0.22, 0.12], [0.20, -0.14], [0.02, 0.22]]) {
        const d = new T.IcosahedronGeometry(0.18, 0);
        d.translate(f.x + ox, 0.16 + 0.42, f.z + oz);
        parti.push(colora45b(T, d, f.tinta));
      }
    }
  }
  const geometry = merge(parti, false);
  for (const g of parti) g.dispose();
  return { geometry, parchi, solidi };
}
// --- citta-nuova-45b accessi fine ---
