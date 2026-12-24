// Compito 51. Coordinate e quote in metri, con la strada a quota +0,15.
import clip from './poligoni39.js';
import {area35, geometria35, nastro35, offset35} from './viabilita35.js';
import {dentro32, distanza32} from './viabilita32.js';
import {puntoVia} from './segnaletica.js';
import {SEMILATO_SEGNI68} from './bivi68.js';

export const QUOTA_PISTA = .130;
export const INTRADOSSO = -.30;
const FONDO = -2.84;
const SEMILARGHEZZA = 1.95;
const MURO = .38;
const RAGGIO = 12.8;
const ID_SOTTOPASSI = ['penisola-est', 'll-4'];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const norm = (a, b) => { const l = dist(a, b); return [(b[0]-a[0])/l, (b[1]-a[1])/l]; };
const proietta = (c, u, v) => [c.cx+c.tx*u+c.px*v, c.cz+c.tz*u+c.pz*v];
const aperti = pol => pol.flatMap(p => p.map(r => r.slice(0, -1)));
const contiene = (mp, x, z) => mp.some(([esterno,...buchi]) =>
  dentro32(x,z,esterno) && !buchi.some(p => dentro32(x,z,p)));

// Preserva i rettilinei tangenti agli archi, compresi quelli nelle due canne.
function raccorda(punti) {
  const via = [punti[0]];
  for (let i = 1; i < punti.length-1; i++) {
    const [a,b,c] = punti.slice(i-1,i+2);
    const u = norm(a,b), v = norm(b,c);
    const angolo = Math.atan2(u[0]*v[1]-u[1]*v[0], u[0]*v[0]+u[1]*v[1]);
    if (Math.abs(angolo) < .001) { via.push(b); continue; }
    const d = RAGGIO*Math.tan(Math.abs(angolo)/2), verso = Math.sign(angolo);
    const x = b[0]-u[0]*d, z = b[1]-u[1]*d;
    const cx = x-u[1]*RAGGIO*verso, cz = z+u[0]*RAGGIO*verso;
    const inizio = Math.atan2(z-cz,x-cx), n = Math.ceil(Math.abs(angolo)*RAGGIO/.9);
    for (let k = 0; k <= n; k++) {
      const t = inizio+angolo*k/n;
      via.push([cx+RAGGIO*Math.cos(t),cz+RAGGIO*Math.sin(t)]);
    }
  }
  return [...via,punti.at(-1)];
}

function bordoScavo(asse,scavo,off) {
  const bordo=offset35(asse,off);
  if(Math.abs(off)<SEMILARGHEZZA)return bordo;
  return bordo.map((q,i)=>q.map((x,k)=>x+(x-asse[i][k])*scavo[i].ala/SEMILARGHEZZA));
}

function profilo(punti) {
  let s = 0;
  return punti.map((p,i) => ({p, s: i ? s += dist(punti[i-1],p) : 0}));
}

function campione(via,s) {
  const i = via.findIndex(q => q.s >= s);
  if (i <= 0) return via[i < 0 ? via.length-1 : 0].p;
  const a = via[i-1], b = via[i], t = (s-a.s)/(b.s-a.s);
  return a.p.map((x,k) => x+(b.p[k]-x)*t);
}

export function preparaSottopassi51(mappa) {
  const canne = ID_SOTTOPASSI.map(id => mappa.attraversamenti42b?.find(c=>c.stradaId===id));
  if (canne.some(c=>!c)) return;
  const [foto, viale] = canne;
  const est = {...foto, cx:foto.cx-3*foto.tx, cz:foto.cz-3*foto.tz, px:-Math.cos(.29), pz:-Math.sin(.29)};
  est.tx = est.pz; est.tz = -est.px;
  canne[0] = est;
  const originale = mappa.piste32[0].punti;
  const prima = originale.findIndex(([x])=>x>113);
  const dopo = originale.findIndex(([x])=>x>286);
  const angolo = proietta(est,0,30);
  const curvaParco = [viale.cx, est.cz+est.pz/est.px*(viale.cx-est.cx)];
  const via = profilo(raccorda([originale[prima], [145,154.5],
    angolo, curvaParco, [viale.cx,105], [246,105], [277,121], originale[dopo]]));
  const lunghezza = via.at(-1).s;
  const portali = canne.map(c => {
    const profondita = c===est ? 9.2 : c.hw+2.2;
    const a = proietta(c,0,profondita);
    const b = proietta(c,0,-profondita);
    const stazione = p => {
      for(let i=1;i<via.length;i++){
        const u=via[i-1],v=via[i];
        if(Math.abs(dist(u.p,p)+dist(p,v.p)-dist(u.p,v.p))<1e-5)return u.s+dist(u.p,p);
      }
      throw Error('Portale 51 fuori dal rettilineo: '+c.stradaId);
    };
    return {...c,inizio:stazione(a),fine:stazione(b),profondita};
  });
  // Anticipa la discesa sotto il bordo della rotatoria est e conserva la quota dei portali.
  const lunghezzaDiscesa = 60, lunghezzaSalita = 54;
  const inizio = portali[0].inizio-lunghezzaDiscesa;
  const fine = portali[1].fine+lunghezzaSalita;
  if(inizio<0||fine>lunghezza)throw Error('Spazio insufficiente per le rampe 51');
  const quota = s => {
    const latoDiscesa = s < portali[0].inizio;
    const lunghezzaRampa = latoDiscesa ? lunghezzaDiscesa : lunghezzaSalita;
    const t = Math.max(0,Math.min(1,(latoDiscesa ? s-inizio : fine-s)/lunghezzaRampa));
    // Raccordo verticale simmetrico di 2 m: pendenza massima della salita 2,97/52.
    const r=2/lunghezzaRampa, u=Math.min(t,1-t);
    const f=u<r ? u*u/(2*r*(1-r)) : (u-r/2)/(1-r);
    return QUOTA_PISTA+(FONDO-QUOTA_PISTA)*(t>.5?1-f:f);
  };
  const stazioni = [...via.map(q=>q.s),inizio,inizio+2,fine-2,fine,...portali.flatMap(p=>
    [p.inizio-1.5,p.inizio-.55,p.inizio,p.fine,p.fine+.55,p.fine+1.5]),
    ...Array.from({length:Math.ceil((fine-inizio)/2)},(_,i)=>inizio+2*i)]
    .sort((a,b)=>a-b).filter((s,i,a)=>!i||s-a[i-1]>.0001);
  const punti = stazioni.map(s=>campione(via,s));
  const scavo = stazioni.flatMap((s,i)=>s>=inizio-.00001&&s<=fine+.00001?
    [{p:punti[i],s,y:quota(s),ala:Math.max(0,...portali.flatMap(c=>
      [c.inizio-s,s-c.fine].map(d=>Math.min(d,(1.5-d)*.58))))}]:[]);
  const tratto = scavo.map(q=>q.p);
  // La diramazione per il faro resta in superficie sul lato lago.
  const ramo = mappa.piste32[2].punti;
  const innesto = originale[prima-2];
  const kRamo = ramo.findIndex(p=>p[1]>178);
  ramo.splice(0,kRamo+1,...raccorda([innesto,[142,162],[161,163],[170,166],[174,175],ramo[kRamo]]));
  mappa.piste32[0].punti = [...originale.slice(0,prima),...punti,...originale.slice(dopo+1)];
  mappa.lungolago.pistaBici = mappa.piste32[0].punti;
  mappa.sottopassi51 = {canne:portali, scavo, profilo:via, inizio, fine};
  mappa.attraversamenti42b = mappa.attraversamenti42b.filter(c=>!ID_SOTTOPASSI.includes(c.stradaId));
  const impronta = [[[
    ...bordoScavo(tratto,scavo,-SEMILARGHEZZA-MURO),
    ...bordoScavo(tratto,scavo,SEMILARGHEZZA+MURO).reverse()
  ]]];
  mappa.sottopassi51.impronta = impronta;
  mappa.sottopassi51.sede = [
    [...originale.slice(0,prima), ...punti.slice(0,punti.indexOf(scavo[0].p)+1)],
    [...punti.slice(punti.indexOf(scavo.at(-1).p)), ...originale.slice(dopo+1)],
    ...mappa.piste32.slice(1).map(v=>v.punti)
  ];
  // Le zebre conservano la posizione del 42b, anche con il portale obliquo.
  mappa.sottopassi51.zebre = [...mappa.attraversamenti42b, ...[foto,viale].map(c => ({...c,sottopasso51:true}))];
  return mappa.sottopassi51;
}

const asfalto = piano => clip.difference(piano.bordo.filter(p=>area35(p)>0).map(p=>[p]),
  ...piano.holes.map(p=>[p]));

export function preparaScavi51(p, piano, mappa) {
  if (!p) return;
  const rettangoli = p.canne.map(c => [[nastro35([proietta(c,0,c.profondita),proietta(c,0,-c.profondita)],8)]]);
  p.aperto = clip.difference(p.impronta,...rettangoli);
  p.bordi = p.aperto.flatMap(([a])=>[a]);
  const terra = clip.union([mappa.costa],...mappa.penisole.map(q=>[q.punti]));
  const banchina = clip.union([[nastro35(p.scavo.map(q=>q.p),5.5)]],
    [[nastro35(mappa.piste32[2].punti,3.5)]]);
  p.raccordoRiva = clip.difference(banchina,terra,p.impronta);
  p.terra = clip.union(terra,banchina);
  p.terraOriginale = terra;
  p.scaviPedoni = clip.union(...p.aperto);
  p.asfalto = asfalto(piano);
  const f = p.scavo.map(q=>q.p);
  p.limiti = [Math.min(...f.map(q=>q[0]))-5, Math.max(...f.map(q=>q[0]))+5,
    Math.min(...f.map(q=>q[1]))-5, Math.max(...f.map(q=>q[1]))+5];
}

export function riserva51(p,x,z,r=0) {
  if (!p || x<p.limiti[0]-r || x>p.limiti[1]+r || z<p.limiti[2]-r || z>p.limiti[3]+r) return false;
  const margine = 1+r;
  return p.bordi.some(b=>dentro32(x,z,b)||distanza32(x,z,b)<margine);
}

// Le celle pedonali sopra le solette restano utilizzabili.
export function bloccaScavi51(T,p) {
  if (!p) return;
  const [x0,x1,z0,z1] = p.limiti;
  for(let z=z0;z<=z1;z+=T.passo) for(let x=x0;x<=x1;x+=T.passo){
    const k=T.indice(x,z), xx=T.x0+(k%T.nx+.5)*T.passo, zz=T.z0+(Math.floor(k/T.nx)+.5)*T.passo;
    if(k>=0&&contiene(p.scaviPedoni,xx,zz))T.bloccato[k]=1;
  }
}

export function quotaPista51(p,x,z,base=QUOTA_PISTA) {
  if (!p || x<p.limiti[0] || x>p.limiti[1] || z<p.limiti[2] || z>p.limiti[3]) return base;
  let d2=1.3**2, y=base;
  for(let i=1;i<p.scavo.length;i++){
    const a=p.scavo[i-1],b=p.scavo[i],dx=b.p[0]-a.p[0],dz=b.p[1]-a.p[1];
    const u=Math.max(0,Math.min(1,((x-a.p[0])*dx+(z-a.p[1])*dz)/(dx*dx+dz*dz)));
    const d=(x-a.p[0]-u*dx)**2+(z-a.p[1]-u*dz)**2;
    if(d<d2){d2=d;y=a.y+(b.y-a.y)*u;}
  }
  return y;
}

// Ritaglia solo i triangoli che toccano lo scavo. UV, normali e colori
// sono interpolati nel triangolo originale, compreso il materiale dell'acqua.
export function tagliaSuperficie51(T,g,buco,limiti,yMin=-Infinity,yMax=Infinity) {
  if (!buco.length) return g;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  if(max.x<limiti[0]||min.x>limiti[1]||max.z<limiti[2]||min.z>limiti[3]||max.y<yMin||min.y>yMax)return g;
  const attributi=Object.entries(g.attributes), pos=g.attributes.position;
  const out=attributi.map(()=>[]);
  const idx=g.index, n=idx?.count??pos.count;
  const [x0,x1,z0,z1]=limiti;
  let tagliato=false;
  for(let i=0;i<n;i+=3){
    const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);
    const valori=ids.map(j=>[pos.getX(j),pos.getZ(j),pos.getY(j)]);
    const [a,b,c]=valori, det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const fuori = Math.abs(det)<1e-9 || valori.some(q=>q[2]<yMin||q[2]>yMax) ||
      valori.every(q=>q[0]<x0)||valori.every(q=>q[0]>x1)||valori.every(q=>q[1]<z0)||valori.every(q=>q[1]>z1);
    const copia = () => attributi.forEach(([,attr],k)=>{
      for(const j of ids) for(let h=0;h<attr.itemSize;h++) out[k].push(attr.array[j*attr.itemSize+h]);
    });
    if(fuori){copia();continue;}
    const triangolo=[valori.map(q=>q.slice(0,2))], pezzi=clip.difference(triangolo,buco);
    if(pezzi.length===1&&pezzi[0].length===1&&Math.abs(Math.abs(area35(pezzi[0][0]))-Math.abs(det)/2)<1e-8){
      copia();continue;
    }
    tagliato=true;
    for(const pol of pezzi){
      const anelli=pol.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)));
      const punti=anelli.flat();
      for(const faccia of T.ShapeUtils.triangulateShape(anelli[0],anelli.slice(1))){
        const [v0,v1,v2]=faccia.map(k=>punti[k]);
        if(((v1.x-v0.x)*(v2.y-v0.y)-(v2.x-v0.x)*(v1.y-v0.y))*det<0)faccia.reverse();
        for(const k of faccia){
          const {x,y:z}=punti[k], u=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det;
          const v=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det;
          attributi.forEach(([,attr],j)=>{
            const [ia,ib,ic]=ids.map(q=>q*attr.itemSize);
            for(let h=0;h<attr.itemSize;h++)out[j].push(attr.array[ia+h]*(1-u-v)+attr.array[ib+h]*u+attr.array[ic+h]*v);
          });
        }
      }
    }
  }
  if(!tagliato)return g;
  const geo=new T.BufferGeometry();
  attributi.forEach(([nome,a],i)=>geo.setAttribute(nome,new T.BufferAttribute(new a.array.constructor(out[i]),a.itemSize,a.normalized)));
  g.dispose();
  return geo;
}

export function incidiLungolago51(T,gruppo,p) {
  if (!p) return;
  gruppo.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!['erba','lago-prato','lago-ghiaia','lago-pavimento','lago-legno','lago-sabbia','lago-acqua'].includes(o.material?.name))return;
    const acqua=o.name==='Lungolago · acqua';
    o.geometry=tagliaSuperficie51(T,o.geometry,(acqua||['erba','lago-prato','lago-sabbia'].includes(o.material.name))?p.impronta:p.aperto,p.limiti,o.material.name==='lago-sabbia'?-.7:-.10,.24);
  });
}

// La linea si misura dal primo bordo incontrato. La sagoma finisce sull'asse
// locale e viene ritagliata solo dove la carreggiata si stringe o curva.
export function arresti51(T,mappa,piano,zb,y,posa) {
  if (zb.bivio68) return [];
  const strada=mappa.strade.find(s=>s.id===zb.stradaId);
  const asf=piano.asfalto51??=asfalto(piano);
  return [1,-1].map(dir=>{
    const bordo=zb.bici42b===dir ? 3.1+1.3 : zb.hl;
    const sDist=zb.sDist-dir*(bordo+1.50+.225);
    const {x,z,fx,fz}=puntoVia(strada.punti,sDist);
    const c={cx:x,cz:z,tx:fx,tz:fz,px:-fz,pz:fx};
    const larg=strada.larghezza/2;
    const margine=mappa.nodi.some(n=>n.bivio68
      && Math.abs(x-n.x)<SEMILATO_SEGNI68 && Math.abs(z-n.z)<SEMILATO_SEGNI68) ? .30 : 0;
    const min=margine*dir, max=(larg-margine)*dir;
    const pol=[proietta(c,-.225,min),proietta(c,.225,min),proietta(c,.225,max),proietta(c,-.225,max)];
    const impronta=clip.intersection([[pol]],asf);
    posa?.(geometria35(T,aperti(impronta),[],y),'strisce');
    const [sx,sz]=proietta(c,0,larg*dir/2);
    return {x:sx,z:sz,tx:fx,tz:fz,dir,larg,stradaId:zb.stradaId,sDist,spessore:.45,punti35:pol,
      impronta,versoNodo:zb.dirVersoNodo===0||zb.dirVersoNodo===dir};
  });
}

export function segnaliAttraversamenti51(mappa,piano,viabilita,zebre,postoLibero) {
  for(const z of zebre)for(const dir of [1,-1]){
    const st=z.stopLinee.find(s=>s.dir===dir);
    if(!st)continue;
    const fx=st.tx*dir,fz=st.tz*dir;
    const px=-fz,pz=fx;
    // posti candidati sul marciapiede destro, poi più indietro (vicino alle rotatorie del 49 lo spazio è poco)
    const posti=[[0,1],[-2,1],[-4,1],[1,1],[0,1.7],[-2,1.7],[-4,1.7],[-6,1],[-8,1],[-6,1.7],[-8,1.7],
      [-10,1],[-12,1],[-10,1.7],[-12,1.7],[2,1],[2,1.7],[0,2.4],[-3,2.4],[-6,2.4],
      [-14,1],[-16,1],[-14,1.7],[-16,1.7],[3,1],[3,1.7],[0,3.1],[-4,3.1],[-8,3.1],[2,2.4],[4,1.7]];
    for(const [u,v] of posti){
      const sx=st.x+u*fx+(st.larg/2+v)*px,sz=st.z+u*fz+(st.larg/2+v)*pz;
      if(!postoLibero(sx,sz,.24)||piano.segnali.some(s=>Math.hypot(s.x-sx,s.z-sz)<1.4))continue;
      piano.segnali.push({x:sx,z:sz,fx,fz,tipo:'attraversamento51',zebra51:z.sDist,senso:dir,nome:z.bici42b?'PEDONI E BICI':'PEDONI',stradaId:z.stradaId});
      break;
    }
  }
  const p=mappa.sottopassi51;
  if(p)for(const c of p.canne)for(const dir of [1,-1]){
    const bordo=dir===1?c.inizio:c.fine;
    for(const distanza of [35,1.6]){
      const s=bordo-dir*distanza, q=campione(p.profilo,s), a=campione(p.profilo,s+dir*.1);
      const [fx,fz]=norm(q,a);
      piano.segnali.push({x:q[0]-fz*1.67,z:q[1]+fx*1.67,fx,fz,
        y51:quotaPista51(p,...q),tipo:distanza>2?'preavviso51':'divieto51',
        nome:distanza>2?'SOTTOPASSO · 35 m':'NO MOTORINI',stradaId:c.stradaId});
    }
  }
  // I denti delle rotatorie appartengono alle immissioni già subordinate.
  // Sul varco ciclabile a raso si aggiunge il simbolo solo sul ramo secondario.
  for(const z of zebre.filter(z=>z.bici42b)){
    const s=mappa.strade.find(s=>s.id===z.stradaId);
    const principale=mappa.strade.some(v=>v!==s&&[s.da,s.a].some(n=>n===v.da||n===v.a)&&
      (v.tipo==='viale'||v.tipo==='lungolago'));
    if(!principale||s.tipo==='viale'||s.tipo==='lungolago')continue;
    for(const st of z.stopLinee){
      const fx=st.tx*st.dir,fz=st.tz*st.dir;
      const x=st.x-fx*.95,zz=st.z-fz*.95;
      const punti=[[.4,-.34],[.4,.34],[-.4,0]].map(([u,v])=>[x+fx*u-fz*v,zz+fz*u+fx*v]);
      if(punti.every(([x,z])=>contiene(viabilita.asfalto51,x,z)))piano.triangoli35.push({punti,stradaId:s.id});
    }
  }
}

function aggiungiColore(T,g,colore,lista) {
  const geo=g.index?g.toNonIndexed():g;
  if(geo!==g)g.dispose();
  for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal')geo.deleteAttribute(k);
  const c=new T.Color(colore),a=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)c.toArray(a,i);
  geo.setAttribute('color',new T.BufferAttribute(a,3));lista.push(geo);
}

export function disegnaSottopassi51(T,merge,p,gruppo) {
  if(!p)return {disegni:0,triangoli:0};
  const fabbrica=[],luci=[],montanti=[];
  const striscia=(a,b,c,d,colore,lista=fabbrica)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
    g.computeVertexNormals();aggiungiColore(T,g,colore,lista);
  };
  const box=(x,y,z,w,h,l,rot,colore,lista=fabbrica)=>
    aggiungiColore(T,new T.BoxGeometry(w,h,l).rotateY(rot).translate(x,y,z),colore,lista);
  const asse=p.scavo.map(q=>q.p);
  const bordo=new Map([-2.33,-1.95,-1.25,1.25,1.95,2.33].map(off=>[off,bordoScavo(asse,p.scavo,off)]));
  const xyz=([x,z],y)=>[x,y,z];
  const coperto=s=>p.canne.some(c=>s>c.inizio&&s<c.fine);
  const larghezze=[-1.95,-1.25,1.25,1.95];
  const ringhiere=[[],[]];
  for(let i=1;i<asse.length;i++){
    const a=p.scavo[i-1],b=p.scavo[i], s=(a.s+b.s)/2;
    for(let j=1;j<larghezze.length;j++){
      const u=larghezze[j-1],v=larghezze[j];
      const y=(q,off)=>q.y+off*.012;
      const L=bordo.get(u),R=bordo.get(v);
      striscia(xyz(L[i-1],y(a,u)),xyz(R[i-1],y(a,v)),xyz(R[i],y(b,v)),xyz(L[i],y(b,u)),
        j===2?'#b96851':'#aba69b');
    }
    for(const lato of [-1,1]){
      const interno=bordo.get(lato*SEMILARGHEZZA),esterno=bordo.get(lato*(SEMILARGHEZZA+MURO));
      const ia=interno[i-1],ib=interno[i],ea=esterno[i-1],eb=esterno[i];
      const ya=.15,yb=.15;
      striscia(xyz(ia,a.y-.15),xyz(ib,b.y-.15),xyz(ib,yb),xyz(ia,ya),'#aaa79e');
      striscia(xyz(ea,ya),xyz(ia,ya),xyz(ib,yb),xyz(eb,yb),'#c9c3b5');
      // 23.12.2026: niente ringhiera dove il muro corre sotto la carreggiata (finiva in mezzo alla rotatoria j-est).
      const inStrada=p.asfalto&&[ea,eb,[(ea[0]+eb[0])/2,(ea[1]+eb[1])/2]].some(q=>contiene(p.asfalto,...q));
      if(!coperto(s)&&!inStrada&&Math.min(a.y,b.y)<-.35){
        const [fx,fz]=norm(ea,eb);
        for(const y of [.69,1.20]){
          striscia(xyz(ea,y-.0275),xyz(eb,y-.0275),xyz(eb,y+.0275),xyz(ea,y+.0275),'#4b555a');
          const a=[ea[0]-fz*.0225,ea[1]+fx*.0225], b=[eb[0]-fz*.0225,eb[1]+fx*.0225];
          const c=[eb[0]+fz*.0225,eb[1]-fx*.0225], d=[ea[0]+fz*.0225,ea[1]-fx*.0225];
          striscia(xyz(a,y+.0275),xyz(b,y+.0275),xyz(c,y+.0275),xyz(d,y+.0275),'#647075');
        }
        const fila=ringhiere[(lato+1)/2], ultima=fila.at(-1);
        if(ultima?.at(-1)===ea)ultima.push(eb);else fila.push([ea,eb]);
      }
    }

  }
  for(const via of ringhiere.flat()){
    const tr=profilo(via), l=tr.at(-1).s, n=Math.max(1,Math.ceil(l/1.9));
    for(let i=0;i<=n;i++)montanti.push(campione(tr,l*i/n));
  }
  for(let s=p.inizio+.65;s<p.fine-2;s+=3){
    const a=campione(p.profilo,s),b=campione(p.profilo,s+1.3),[u,v]=norm(a,b);
    const sp=(q,l)=>xyz([q[0]-v*l,q[1]+u*l],quotaPista51(p,...q)+.028);
    striscia(sp(a,-.055),sp(a,.055),sp(b,.055),sp(b,-.055),'#f7f0e3');
  }
  for(const c of p.canne){
    const rot=Math.atan2(c.px,c.pz);
    box(c.cx,INTRADOSSO+.225,c.cz,2*(SEMILARGHEZZA+MURO),.45,2*c.profondita,rot,'#b9b3a6');
    // La fascia riflettente è sul fronte della soletta; i lumi restano fuori dalla sagoma utile.
    for(const lato of [-1,1]){
      const v=c.profondita*lato;
      const [x,z]=proietta(c,0,v+.025*lato);
      box(x,INTRADOSSO+.055,z,3.9,.08,.035,rot,'#f3e9c0',luci);
      const [lx,lz]=proietta(c,1.9,v+3*lato);
      box(lx,-.44,lz,.08,.15,1,rot,'#fff0c9',luci);
      const [gx,gz]=proietta(c,0,v+.55*lato);
      box(gx,FONDO+.024,gz,3.88,.025,.30,rot,'#43484a');
      for(let u=-1.8;u<1.9;u+=.21){
        const [dx,dz]=proietta(c,u,v+.55*lato);
        box(dx,FONDO+.041,dz,.026,.012,.28,rot,'#8e9290');
      }
    }
    for(let v=-c.profondita+3;v<c.profondita-1;v+=7)
      for(const lato of [-1,1]){
        const [x,z]=proietta(c,lato*1.91,v);
        box(x,FONDO+2.4,z,.08,.15,6,rot,'#fff1cc',luci);
      }
  }
  const monta=(pezzi,mat,nome)=>{
    const mesh=new T.Mesh(merge(pezzi,false),mat);
    mesh.name=nome;mesh.receiveShadow=true;mesh.userData.cittaNuova=1;gruppo.add(mesh);
    for(const g of pezzi)g.dispose();
  };
  // Nel raccordo cieco fra le due canne la curvatura supera 90° e i muri
  // sono alti tre metri. I dischi convessi guardano i due sensi della pista.
  const curva=(p.canne[0].fine+p.canne[1].inizio)/2;
  for(const dir of [-1,1]){
    const s=curva+dir*2.3, q=campione(p.profilo,s);
    const [fx,fz]=norm(q,campione(p.profilo,s+.1));
    const x=q[0]-fz*1.89,z=q[1]+fx*1.89,rot=Math.atan2(fx*dir,fz*dir);
    const g=new T.SphereGeometry(.37,12,5,0,Math.PI*2,0,Math.PI*.38);
    g.rotateX(Math.PI/2).rotateY(rot).translate(x,FONDO+2.05,z);
    aggiungiColore(T,g,'#bacad4',fabbrica);
  }
  if(p.raccordoRiva.length){
    aggiungiColore(T,geometria35(T,aperti(p.raccordoRiva),[],.115),'#d2caba',fabbrica);
    for(const [r] of p.raccordoRiva)for(let i=1;i<r.length;i++){
      const a=r[i-1],b=r[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      if(contiene(p.terraOriginale,x,z))continue;
      striscia(xyz(a,-.55),xyz(b,-.55),xyz(b,.115),xyz(a,.115),'#b4afa2');
    }
  }
  const triangoli=[...fabbrica,...luci].reduce((s,g)=>s+g.attributes.position.count/3,0)+12*montanti.length;
  monta(fabbrica,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,name:'sottopassi51'}),'51 · struttura e rampe');
  monta(luci,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),'51 · luci e fasce');
  const pali=new T.InstancedMesh(new T.BoxGeometry(.07,1.05,.07),new T.MeshLambertMaterial({color:'#4b555a'}),montanti.length);
  const matrice=new T.Matrix4();
  montanti.forEach(([x,z],i)=>pali.setMatrixAt(i,matrice.makeTranslation(x,.675,z)));
  pali.instanceMatrix.needsUpdate=true;pali.computeBoundingSphere();pali.name='51 · montanti';gruppo.add(pali);
  return {disegni:3,triangoli};
}

// Marciapiedi sui fianchi degli scavi, raccordati alle testate e alle solette.
export function percorsi51(T,p,lago,posa) {
  if(!p)return;
  const carreggiata=p.asfalto;
  const vietato=clip.union(p.aperto,carreggiata);
  const tracce=[];
  const dividi=(via,valido)=>{
    let parte=[];
    const salva=()=>{if(parte.length>=2)tracce.push(parte);parte=[];};
    for(let i=1;i<via.length;i++){
      const a=via[i-1],b=via[i],n=Math.ceil(dist(a,b)/.45);
      for(let k=0;k<n;k++){
        const t=k/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(valido(q))parte.push(q);else salva();
      }
    }
    if(valido(via.at(-1)))parte.push(via.at(-1));
    salva();
  };
  for(const via of lago.percorsiPedonali){
    if(!via.some(([x,z])=>x>p.limiti[0]-15&&x<p.limiti[1]+15&&z>p.limiti[2]-15&&z<p.limiti[3]+15)){
      tracce.push(via);continue;
    }
    dividi(via,([x,z])=>!contiene(p.aperto,x,z));
  }
  const nastri=[];
  const valido=([x,z])=>contiene(p.terra,x,z)&&!contiene(vietato,x,z);
  const asse=p.scavo.map(q=>q.p);
  for(const off of [-3.7,3.7]){
    const fianco=offset35(asse,off);
    const n=tracce.length;
    dividi(fianco,valido);
    for(const via of tracce.slice(n))nastri.push([nastro35(via,1.65)]);
  }
  lago.percorsiPedonali.splice(0,Infinity,...tracce);
  if(nastri.length){
    const area=clip.difference(clip.intersection(nastri,p.terra),vietato);
    posa(geometria35(T,aperti(area),[],.122));
  }
}

export function arrediParco51(p,piano,zebre,gruppiAlberi,lampioni) {
  if(!p)return;
  const locale=(x,z)=>x>180&&x<245&&z>119&&z<178;
  const tronchi=[];
  for(const lista of gruppiAlberi)for(let i=lista.length-1;i>=0;i--){
    const {x,z}=lista[i];
    if(locale(x,z)&&(piano.contiene(x,z,1)||riserva51(p,x,z,.45)||
      zebre.some(b=>Math.abs((x-b.cx)*b.tx+(z-b.cz)*b.tz)<b.hl+1&&
        Math.abs((x-b.cx)*b.px+(z-b.cz)*b.pz)<b.hw+1))){
      lista.splice(i,1);continue;
    }
    if(locale(x,z))tronchi.push({x,z});
  }
  const tenuti=[];
  for(let i=0;i<lampioni.length;){
    const l=lampioni[i],{x,z}=l;
    if(locale(x,z)&&(riserva51(p,x,z,.25)||tronchi.some(a=>Math.hypot(a.x-x,a.z-z)<2)||
       tenuti.some(a=>Math.hypot(a.x-x,a.z-z)<6))){
      lampioni.splice(i,1);continue;
    }
    tenuti.push(l);i++;
  }
}

export function bordoVasca51(T,p,x,z,posa) {
  if(!p||x<185||x>255||z<105||z>187||riserva51(p,x,z,4.35))return;
  const g=new T.RingGeometry(3.38,4.3,32);
  g.rotateX(-Math.PI/2).translate(x,.06,z);
  posa(g);
}

export function parapettoLibero51(p,via) {
  if(!p)return true;
  const n=Math.ceil(dist(...via));
  for(let j=0;j<=n;j++){
    const t=j/n, [x,z]=via[0].map((v,k)=>v+(via[1][k]-v)*t);
    if(riserva51(p,x,z,.14))return false;
  }
  return true;
}
