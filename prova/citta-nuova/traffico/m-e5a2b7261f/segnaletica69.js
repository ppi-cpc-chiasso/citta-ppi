// Vernice sul sedime finale, in metri. Le progressive del motore restano nel piano 67.
import clip from './poligoni39.js';
import { area35, convesso35, nastro35, offset35, raccordiValle52 } from './viabilita35.js';
import { dentro32, distanza32, varchiCordolo42b } from './viabilita32.js';
import { lunghezzaVia, puntoVia } from './segnaletica.js';
import { larghezzaAccesso42, varchiOspedale43 } from './accessi42.js';
import { improntaFreccia56 } from './segnaletica56.js';

const Y = .207;
const misura = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const lerp = (a, b, t) => a.map((x, i) => x+(b[i]-x)*t);
const aperto = p => p.slice(0, -1);
const poligono = p => [p];
const rettangolo = (x,z,fx,fz,u,v) =>
  [[-u,-v],[u,-v],[u,v],[-u,v]].map(([d,l])=>[x+fx*d-fz*l,z+fz*d+fx*l]);
const campo = pol => {
  const xs=pol.map(p=>p[0]), zs=pol.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
};
const interseca = (a,b) => a[0]<=b[2] && a[2]>=b[0] && a[1]<=b[3] && a[3]>=b[1];
const sagome = forme => forme.map(punti=>({punti, box:campo(punti[0])}));

function asfaltoLocale(superficie) {
  const celle=new Map(), passo=24, margine=9;
  return ([x,z,X,Z])=>{
    const i=Math.floor(x/passo), j=Math.floor(z/passo);
    const destra=(i+1)*passo+margine, fondo=(j+1)*passo+margine;
    if(X>destra||Z>fondo)return superficie;
    const chiave=i+','+j;
    if(!celle.has(chiave)){
      const sinistra=i*passo, fronte=j*passo;
      celle.set(chiave,clip.intersection(superficie,
        [[[sinistra,fronte],[destra,fronte],[destra,fondo],[sinistra,fondo]]]));
    }
    return celle.get(chiave);
  };
}

export function superficieSegni69(p) {
  // Le vecchie gocce in cemento sono alla quota dell'asfalto nel solo disegno.
  return clip.difference(p.bordo.filter(b=>area35(b)>0).map(poligono),
    ...p.holes.filter(b=>!p.isole.some(i=>!i.r&&i.punti===b)).map(poligono));
}

export function varchiSegni69(m,zebre,lotti) {
  const accessi=lotti.map(q=>{
    const d=q.r+.25, w=larghezzaAccesso42(q)/2+.1;
    return [rettangolo(q.px+q.fx*d,q.pz+q.fz*d,q.fx,q.fz,1.25,w)];
  });
  return [...accessi,...varchiOspedale43(m.ospedale32),...varchiCordolo42b(m),
    ...zebre.map(z=>[rettangolo(z.cx,z.cz,z.tx,z.tz,z.hl+.5,z.hw+2)])];
}

// Un solo buffer con normali verticali, anche per le fasce che circondano un foro.
export function geometriaSegni69(T, segni) {
  const pos=[];
  for(const segno of segni){
    const {punti35,fori35=[],y=Y}=segno;
    const vertice=([x,z])=>new T.Vector2(Math.fround(x),Math.fround(z));
    const contorno=punti35.map(vertice);
    const fori=fori35.map(f=>f.map(vertice));
    const facce=T.ShapeUtils.triangulateShape(contorno,fori), vertici=[...contorno,...fori.flat()];
    for(const [i,j,k] of facce){
      const a=vertici[i], b=vertici[j], c=vertici[k];
      const det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      if(Math.abs(det)<1e-10)continue;
      for(const v of det<0?[a,b,c]:[a,c,b])pos.push(v.x,y,v.y);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const normali=new Float32Array(pos.length);
  for(let i=1;i<normali.length;i+=3)normali[i]=1;
  g.setAttribute('normal',new T.BufferAttribute(normali,3));
  return g;
}

// --- citta-nuova-72 sagome zebra trasferibili inizio ---
export function zebreDipinte69(T,z,asfalto,quota) {
  return geometriaSegni69(T,sagomeZebra72(z,asfalto,quota));
}
export function sagomeZebra72(z,asfalto,quota) {
  const span=Math.max(3.4,z.larg-.6), n=Math.max(4,Math.floor(span/1.12));
  const passo=(span-.54)/(n-1), strisce=[];
  for(let i=0;i<n;i++){
    const v=(i-(n-1)/2)*passo;
    strisce.push([rettangolo(z.cx+z.px*v,z.cz+z.pz*v,z.tx,z.tz,z.hl,.27)]);
  }
  return clip.intersection(strisce,asfalto)
    .map(([a,...fori])=>({punti35:aperto(a),fori35:fori.map(aperto),y:quota}));
}
// --- citta-nuova-72 sagome zebra trasferibili fine ---

function contornoPulito(pts) {
  const unici=pts.filter((p,i)=>misura(p,pts[(i+pts.length-1)%pts.length])>1e-6);
  return unici.filter((p,i)=>{
    const a=unici[(i+unici.length-1)%unici.length], b=unici[(i+1)%unici.length];
    return distanza32(...p,[a,b])>1e-7;
  });
}

function fascia(a,b,chiusa=false) {
  const pezzi=[];
  for(let i=chiusa?0:1;i<a.length;i++){
    const j=(i+a.length-1)%a.length;
    // Su un raccordo molto corto le due bisettrici possono incrociarsi.
    // L'inviluppo raccorda la fascia; il ritaglio successivo conserva solo asfalto.
    const pol=convesso35([a[j],a[i],b[i],b[j]]);
    if(Math.abs(area35(pol))>1e-9)pezzi.push([pol]);
  }
  return pezzi;
}

function* disegnaMargini(p,asfalto,tagli,aggiungi) {
  for(const grezzo of p.bordo){
    yield;
    const bordo=contornoPulito(grezzo);
    const pezzi=fascia(offset35(bordo,.135,true),offset35(bordo,.265,true),true);
    if(!pezzi.length)continue;
    const box=campo(bordo);
    const supporto=asfalto.filter(a=>interseca(a.box,box)).map(a=>a.punti);
    const nastro=clip.intersection(clip.union(pezzi),supporto);
    const varchi=tagli.filter(a=>interseca(a.box,box)).map(a=>a.punti);
    aggiungi(clip.difference(nastro,...varchi),'margine35',null,.13);
  }
}

function progressivaCerchio(punti,x,z,r) {
  // Prima intersezione della polilinea dal centro verso l'esterno.
  let s=0;
  for(let i=1;i<punti.length;i++){
    const a=punti[i-1], b=punti[i], dx=b[0]-a[0], dz=b[1]-a[1];
    const l2=dx*dx+dz*dz, ax=a[0]-x, az=a[1]-z;
    if(!l2)continue;
    const h=ax*dx+az*dz, rad=h*h-l2*(ax*ax+az*az-r*r);
    if(rad>=0){
      const t=(-h+Math.sqrt(rad))/l2;
      if(t>=0&&t<=1)return s+t*Math.sqrt(l2);
    }
    s+=Math.sqrt(l2);
  }
  return s;
}

function boccaStrada(m,p,s,n,raggio) {
  if(n.tipo==='rotonda'){
    const via=s.da===n.id?s.punti:s.punti.slice().reverse();
    return progressivaCerchio(via,n.x,n.z,raggio);
  }
  if(n.tipo!=='incrocio')return 0;
  const rami=m.strade.filter(v=>v.da===n.id||v.a===n.id);
  if(n.bivio68||n.id==='j-valle')
    return Math.max(...raccordiValle52(n,rami).map(r=>r.tangenti[s.id]??0));
  const altre=p.fonti.filter(f=>f.tipo==='strada'&&rami.some(v=>v.id!==s.id&&v.id===f.id));
  const via=s.da===n.id?s.punti:s.punti.slice().reverse();
  const L=lunghezzaVia(via);
  for(let d=.5;d<L;d+=.25){
    const c=puntoVia(via,d);
    if(!altre.some(f=>dentro32(c.x,c.z,f.punti)))return d;
  }
  return L;
}

function lineaStrada(s,nodi,limiti,zebre,posa) {
  const cum=[0];
  for(let i=1;i<s.punti.length;i++)cum.push(cum.at(-1)+misura(s.punti[i-1],s.punti[i]));
  const L=cum.at(-1), [inizio,fine]=limiti;
  if(fine-inizio<.05)return;
  const zone=zebre.flatMap(z=>[z.sDist-z.hl-.5,z.sDist+z.hl+.5]);
  const curve=[];
  for(let i=1;i<s.punti.length-1;i++){
    const a=s.punti[i-1], b=s.punti[i], c=s.punti[i+1];
    const orientamento=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(misura(a,b)*misura(b,c));
    const r=Math.min(misura(a,b),misura(b,c))/(2*Math.sin(Math.acos(Math.max(-1,Math.min(1,orientamento)))/2));
    if(r<28)curve.push(cum[i]);
  }
  const continuo=d=>nodi[0].tipo!=='curva'&&d-inizio<18 ||
    nodi[1].tipo!=='curva'&&fine-d<18 || zone.some(z=>Math.abs(z-d)<18) ||
    curve.some(z=>Math.abs(z-d)<6) || s.curva49c&&
    (s.curva49c.daNodo?d:L-d)<=s.curva49c.continua;
  const tagli=[inizio,fine,...cum,...zone.flatMap(z=>[z-18,z,z+18]),
    ...curve.flatMap(z=>[z-6,z+6]),inizio+18,fine-18];
  for(let d=3;d<fine;d+=3)tagli.push(d);
  const a=[...new Set(tagli.filter(d=>d>=inizio&&d<=fine))].sort((a,b)=>a-b);
  const separatore=s.offsetCorsie32?.length>=2?(s.offsetCorsie32[0]+s.offsetCorsie32[1])/2:0;
  for(const off of separatore?[-separatore,0,separatore]:[0]){
    const w=off?.12:.13, basso=offset35(s.punti,off-w/2), alto=offset35(s.punti,off+w/2);
    let i=1;
    for(let j=1;j<a.length;j++){
      const u=a[j-1],v=a[j],d=(u+v)/2;
      if(v-u<.001)continue;
      while(cum[i]<d)i++;
      const pieno=off===0&&continuo(d);
      if(!pieno&&Math.floor(d/3)%2)continue;
      const t=(u-cum[i-1])/(cum[i]-cum[i-1]), f=(v-cum[i-1])/(cum[i]-cum[i-1]);
      const pol=[lerp(basso[i-1],basso[i],t),lerp(basso[i-1],basso[i],f),
        lerp(alto[i-1],alto[i],f),lerp(alto[i-1],alto[i],t)];
      posa(pol,off?'corsia35':pieno?'mezzeria-continua35':'mezzeria-tratteggiata35',s.id,w);
    }
  }
}

function anelloTratteggiato(x,z,r,larghezza,posa,tipo,id) {
  const circonferenza=2*Math.PI*r, n=Math.round(circonferenza/4.5);
  for(let i=0;i<n;i++){
    const ang=i*2*Math.PI/n, fine=ang+2.4/r;
    const arco=(rad,inv=false)=>Array.from({length:5},(_,j)=>{
      const a=ang+(fine-ang)*(inv?4-j:j)/4;
      return [x+rad*Math.cos(a),z+rad*Math.sin(a)];
    });
    posa([...arco(r+larghezza/2),...arco(r-larghezza/2,true)],tipo,id,larghezza);
  }
}

function spartitraffico(via,d0,d1,w) {
  const fianco=lato=>Array.from({length:13},(_,i)=>{
    const t=(lato===1?i:12-i)/12;
    const semi=w*Math.sin(Math.PI*Math.pow(t,.70));
    const p=puntoVia(via,d0+(d1-d0)*t,lato*semi);
    return [p.x,p.z];
  });
  return [...fianco(1),...fianco(-1).slice(1,-1)];
}

function filoTrasversale(c,l,principali) {
  const x=c.x-c.fz*l, z=c.z+c.fx*l;
  const incontri=[];
  for(const p of principali){
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[j], b=p[i], ax=a[0]-x, az=a[1]-z, bx=b[0]-x, bz=b[1]-z;
      const u=ax*c.fz-az*c.fx, v=bx*c.fz-bz*c.fx;
      if((u>0)===(v>0))continue;
      const t=u/(u-v);
      const d=(ax+(bx-ax)*t)*c.fx+(az+(bz-az)*t)*c.fz;
      if(d>=0&&d<20)incontri.push(d);
    }
  }
  return incontri.length?Math.max(...incontri):null;
}

// --- citta-nuova-72 lotti vernice inizio ---
export function compilaVernice69(...argomenti) {
  const passi = passiVernice72(...argomenti);
  let passo;
  do { passo = passi.next(); } while (!passo.done);
  return passo.value;
}
// --- citta-nuova-72 lotti vernice fine ---
export function* passiVernice72(piano,m,p,zebre,lotti,superficie) {
  const segni=[], ingressi=[], asfalto=sagome(superficie);
  const supportoLocale=asfaltoLocale(superficie);
  const nodi=new Map(m.nodi.map(n=>[n.id,n])), strade=new Map(m.strade.map(s=>[s.id,s]));
  const varchi=sagome(varchiSegni69(m,zebre,lotti));
  const piste=sagome((m.sottopassi51?.sede||m.piste32.map(v=>v.punti))
    .map(v=>[nastro35(v,2.5)]));
  const vincoli=[...varchi,...piste];
  const aggiungi=(parti,tipo,stradaId,larghezza,extra={})=>{
    for(const [contorno,...fori] of parti){
      const pol=aperto(contorno);
      if(Math.abs(area35(pol))>1e-7)
        segni.push({punti35:pol,fori35:fori.map(aperto),tipo,stradaId,larghezza,y:Y,...extra});
    }
  };
  const ritaglia=(pol,tagli=vincoli)=>{
    const box=campo(pol);
    const supporto=supportoLocale(box);
    if(!supporto.length)return [];
    const parti=clip.intersection([pol],supporto);
    const ostacoli=tagli.filter(a=>interseca(a.box,box));
    return ostacoli.length?clip.difference(parti,...ostacoli.map(a=>a.punti)):parti;
  };
  const posa=(pol,tipo,id,w,extra)=>aggiungi(ritaglia(pol),tipo,id,w,extra);
  yield* disegnaMargini(p,asfalto,vincoli,aggiungi);

  const raggi=new Map(p.fonti.filter(f=>f.tipo==='rotonda').map(f=>{
    const n=nodi.get(f.id);
    return [f.id,misura(f.punti[0],[n.x,n.z])];
  }));
  const gocce=new Map(p.isole.filter(i=>!i.r).map(i=>[i.id,i]));
  const limiti=new Map();
  for(const s of m.strade){
    const L=lunghezzaVia(s.punti), a=nodi.get(s.da), b=nodi.get(s.a);
    limiti.set(s.id,[boccaStrada(m,p,s,a,raggi.get(a.id)),L-boccaStrada(m,p,s,b,raggi.get(b.id))]);
  }

  for(const rot of p.rete.rotonde){
    yield;
    const n=nodi.get(rot.id), r=raggi.get(rot.id);
    const isola=p.isole.find(i=>i.id===rot.id);
    anelloTratteggiato(n.x,n.z,isola.r+.43,.13,posa,'bordo-interno69',n.id);
    // Conta le corsie dell'anello, indipendentemente da quelle dei rami.
    const raggiCorsia=[...new Set(rot.archi.map(a=>Math.round(Math.hypot(a.x[0]-n.x,a.z[0]-n.z)*100)/100))];
    if(raggiCorsia.length===2)
      anelloTratteggiato(n.x,n.z,(raggiCorsia[0]+raggiCorsia[1])/2,.12,posa,'corsia-anulare69',n.id);

    for(const ramo of rot.rami){
      yield;
      const s=strade.get(ramo.stradaId), L=lunghezzaVia(s.punti), da=s.da===rot.id;
      const via=da?s.punti:s.punti.slice().reverse(), e=da?0:1;
      const bocca=da?limiti.get(s.id)[0]:L-limiti.get(s.id)[1];
      const opposta=da?L-limiti.get(s.id)[1]:limiti.get(s.id)[0];
      const lunghezzaLibera=L-bocca-opposta;
      const zebra=zebre.filter(z=>z.stradaId===s.id)
        .map(z=>(da?z.sDist:L-z.sDist)-z.hl-.5).filter(d=>d>bocca+1).sort((a,b)=>a-b)[0];
      const goccia=gocce.get(rot.id+':'+s.id);
      const inizio=bocca+.35;
      // --- citta-nuova-71 goccia-simmetrica-libera inizio ---
      // Goccia simmetrica sull'asse con franco per la sagoma del bus (2,55 m) sui bracci a due corsie;
      // sui bracci stretti con curva stretta subito dopo la bocca, termina prima dello sbalzo in curva.
      let curvaVicino = Infinity;
      if (s.larghezza < 12) {
        let acc = 0;
        for (let i = 1; i < via.length - 1; i++) {
          const a = via[i - 1], b = via[i], c = via[i + 1];
          const lab = misura(a, b), lbc = misura(b, c);
          acc += lab;
          if (acc < inizio - 1 || acc > bocca + 9) continue;
          const cosA = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (lab * lbc || 1);
          const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
          if (ang > 0.08 && Math.min(lab, lbc) / (2 * Math.sin(ang / 2)) < 28) {
            curvaVicino = Math.max(inizio + 1.8, acc);
            break;
          }
        }
      }
      const fine=Math.min(bocca+6.8,bocca+lunghezzaLibera*.48,zebra??Infinity,curvaVicino);
      const w=s.larghezza>=12?Math.min(.82,s.larghezza*.065):(Number.isFinite(curvaVicino)?.30:.40);
      // --- citta-nuova-71 goccia-simmetrica-libera fine ---
      const forma=contornoPulito(goccia?.punti||spartitraffico(via,inizio,Math.max(inizio+.8,fine),w));
      const orientata=area35(forma)>0?forma:forma.slice().reverse();
      const dentro=offset35(orientata,.15,true);
      const c=puntoVia(via,bocca), info={nodoId:rot.id};
      const dipinta=ritaglia(orientata);
      const interno=clip.intersection([dentro],[orientata]);
      aggiungi(clip.difference(dipinta,interno),'isola-bordo69',s.id,.15,info);
      for(let d=-1;d<10;d+=.86){
        const pol=rettangolo(c.x+c.fx*d,c.z+c.fz*d,
          (c.fx-c.fz)*Math.SQRT1_2,(c.fz+c.fx)*Math.SQRT1_2,2.3,.09);
        aggiungi(clip.intersection(dipinta,interno,[pol]),'isola-zebrata69',s.id,.18,info);
      }
      limiti.get(s.id)[e]=da?Math.max(fine,bocca):L-Math.max(fine,bocca);

      // Il lato positivo della corsia entrante è, guardando verso l'esterno, quello negativo.
      const mezzo=s.larghezza/2, primo=w+.43, ultimo=mezzo-.55;
      const nDenti=Math.max(1,Math.floor((ultimo-primo)/.76)+1);
      const est=(nDenti-1)*.76;
      const dentiPrima=segni.length;
      const raccordoContinuo=p.bocche.some(b=>b.lato!==undefined&&b.nodo===rot.id&&b.strada===s.id);
      for(let i=0;i<nDenti;i++){
        const v=(primo+ultimo-est)/2+i*.76;
        // Interseca il filo dell'anello con il vero ciglio a questa distanza
        // dalla mezzeria. Sulle bocche curve la sezione centrale non basta.
        const vertice=(l,d)=>{
          if(raccordoContinuo){
            const bordo=offset35(via,l);
            const lungo=progressivaCerchio(bordo,n.x,n.z,r);
            const q=puntoVia(bordo,lungo+d);
            return [q.x,q.z];
          }
          const x=c.x-c.fz*l,z=c.z+c.fx*l;
          const h=(x-n.x)*c.fx+(z-n.z)*c.fz;
          const delta=r*r-(x-n.x)**2-(z-n.z)**2+h*h;
          const u=Math.sqrt(Math.max(0,delta))-h+d;
          return [x+c.fx*u,z+c.fz*u];
        };
        const pol=[vertice(-v-.23,.04),vertice(-v+.23,.04),vertice(-v,.48)];
        posa(pol,'dente-anello69',s.id,.46,info);
      }
      const largo=mezzo>5?2:1;
      for(let j=0;j<largo;j++){
        const d=Math.min(bocca+2.65,(zebra??Infinity)-1.22,bocca+lunghezzaLibera*.6);
        const off=w+.12+(mezzo-w-.12)*(j+.5)/largo;
        const t=puntoVia(via,d,-off);
        const forma=[[-1,-.61],[-1,.61],[1,0]].map(([u,v])=>[t.x+t.fx*u-t.fz*v,t.z+t.fz*u+t.fx*v]);
        const bianco=area35(forma)>0?forma:forma.slice().reverse();
        aggiungi(clip.difference(ritaglia(bianco),[offset35(bianco,.12,true)]),
          'triangolo-anticipo69',s.id,.12,info);
      }
      ingressi.push({nodoId:rot.id,stradaId:s.id,denti:segni.slice(dentiPrima)
        .filter(s=>s.tipo==='dente-anello69').length,forma,bocca,raggio:r});
    }
  }
  const isoleDipinte=sagome(ingressi.map(i=>[i.forma]));
  for(const s of m.strade){
    yield;
    lineaStrada(s,[nodi.get(s.da),nodi.get(s.a)],limiti.get(s.id),zebre.filter(z=>z.stradaId===s.id),
      (pol,tipo,id,w)=>aggiungi(ritaglia(pol,[...vincoli,...isoleDipinte]),tipo,id,w));
  }

  // Nei tre bivi conserviamo esattamente la fila e il triangolo del compito 68.
  for(const t of piano.triangoli35.filter(t=>nodi.get(t.nodoId)?.bivio68))
    posa(t.punti,'precedenza35',t.stradaId,undefined,{nodoId:t.nodoId});

  const fontiStrade=new Map(p.fonti.filter(f=>f.tipo==='strada').map(f=>[f.id,f.punti]));
  for(const inc of p.rete.incroci.filter(i=>i.tipo==='incrocio'&&!i.bivio68&&!i.semaforo)){
    yield;
    const precedenze=new Map();
    for(const man of inc.manovre){
      if(!man.cedeAMask)continue;
      const id=p.rete.tratti[man.ingressoId].stradaId;
      for(const altro of inc.manovre){
        if(altro.localIdx>=31||!(man.cedeAMask&(1<<altro.localIdx))||man.gerarchia>=altro.gerarchia)continue;
        const principale=p.rete.tratti[altro.ingressoId].stradaId;
        if(principale===id)continue;
        if(!precedenze.has(id))precedenze.set(id,new Set());
        precedenze.get(id).add(principale);
      }
    }
    for(const [id,assi] of precedenze){
      const s=strade.get(id), principali=[...assi].map(id=>fontiStrade.get(id));
      const c=puntoVia(s.da===inc.nodoId?s.punti:s.punti.slice().reverse(),0);
      const w=s.larghezza/2, n=Math.max(1,Math.floor((w-.8)/.76));
      for(let i=0;i<n;i++){
        const v=-w/2+(i-(n-1)/2)*.76;
        const pol=[[v-.23,.04],[v+.23,.04],[v,.48]].map(([l,d])=>{
          const filo=filoTrasversale(c,l,principali);
          if(filo===null)return null;
          return [c.x+c.fx*(filo+d)-c.fz*l,c.z+c.fz*(filo+d)+c.fx*l];
        });
        if(pol.every(Boolean))posa(pol,'dente-asse69',id,.46,{nodoId:inc.nodoId});
      }
    }
  }

  for(const zebra of zebre){
    yield;
    const strada=strade.get(zebra.stradaId);
    for(const a of zebra.stopLinee.filter(a=>a.versoNodo)){
      const nodoId=a.dir===1?strada.a:strada.da;
      if(!p.rete.incrociMap.get(nodoId)?.semaforo)continue;
      const d=a.sDist+a.dir*(a.spessore-.35)/2;
      const c=puntoVia(strada.punti,d,a.dir*(a.larg/2));
      posa(rettangolo(c.x,c.z,c.fx,c.fz,.175,a.larg/2-.17),
        'arresto69',strada.id,.35,{nodoId});
    }
  }
  // Bracci semaforizzati senza attraversamento: la barra si riferisce al ciglio trasversale.
  for(const a of piano.arresti.filter(a=>a.semaforo56)){
    const n=nodi.get(a.semaforo56), s=strade.get(a.stradaId);
    if(segni.some(l=>l.tipo==='arresto69'&&l.nodoId===n.id&&l.stradaId===s.id))continue;
    const c=puntoVia(s.da===n.id?s.punti:s.punti.slice().reverse(),0);
    const assi=m.strade.filter(v=>v.id!==s.id&&(v.da===n.id||v.a===n.id)).map(v=>fontiStrade.get(v.id));
    const w=s.larghezza/2;
    const pol=[[.07,-.18],[.07,-w+.18],[.42,-w+.18],[.42,-.18]].map(([d,l])=>{
      const filo=filoTrasversale(c,l,assi);
      if(filo===null)return null;
      return [c.x+c.fx*(filo+d)-c.fz*l,c.z+c.fz*(filo+d)+c.fx*l];
    });
    if(pol.every(Boolean))posa(pol,'arresto-asse69',s.id,.35,{nodoId:n.id});
  }
  // La freccia è un unico simbolo con le direzioni abilitate sulla corsia.
// --- citta-nuova-73 frecce-incroci inizio ---
  const arrestiTratto73=new Map((piano.arrestiCorsia||[]).map(a=>[a.trattoId,a.s]));
  const ostacoliFrecce73=sagome(segni
    .filter(s=>['precedenza35','arresto69','arresto-asse69','dente-asse69','dente-anello69','triangolo-anticipo69','isola-bordo69'].includes(s.tipo))
    .map(s=>[s.punti35]));
  const campiona73=(t,s)=>{
    const u=Math.max(0,Math.min(t.lunghezza,s));
    let i=1;
    while(i<t.nPunti-1&&t.s[i]<u)i++;
    const ds=t.s[i]-t.s[i-1]||1, k=(u-t.s[i-1])/ds;
    const fx=t.tx[i-1]+(t.tx[i]-t.tx[i-1])*k, fz=t.tz[i-1]+(t.tz[i]-t.tz[i-1])*k;
    const fl=Math.hypot(fx,fz)||1;
    return {x:t.x[i-1]+(t.x[i]-t.x[i-1])*k, z:t.z[i-1]+(t.z[i]-t.z[i-1])*k, fx:fx/fl, fz:fz/fl};
  };
  const areaParti73=parti=>parti.reduce((acc,[c,...fori])=>
    acc+Math.abs(area35(aperto(c)))-fori.reduce((h,f)=>h+Math.abs(area35(aperto(f))),0),0);
  for(const f of piano.frecce){
    const t=p.rete.tratti[f.trattoId];
    const n=p.rete.nodi[t.nodoA];
    const nodoMappa=nodi.get(n.id);
    const incrocio73=t.corsiePerSenso<2&&n.tipo==='incrocio'&&(nodoMappa?.bivio68||n.id==='j-valle');
    if(t.corsiePerSenso<2&&n.tipo!=='rotonda'&&!incrocio73)continue;
    const direzioni=new Set(p.rete.tratti.filter(m=>m.tipo===1&&m.ingressoId===t.id).map(m=>m.freccia));
    const avanti=n.tipo==='rotonda'||direzioni.has(0);
    const tipo=avanti
      ?(direzioni.has(-1)&&direzioni.has(1)?'dritto':direzioni.has(-1)?'dritto-sinistra':direzioni.has(1)?'dritto-destra':'dritto')
      :(direzioni.has(-1)&&direzioni.has(1)?'sinistra-destra':direzioni.has(-1)?'sinistra':'destra');
    if(incrocio73){
      const sRef=arrestiTratto73.get(t.id)??t.lunghezza;
      const tagli73=[...vincoli,...ostacoliFrecce73];
      let posata=false;
      for(const arretra of [6,7.5,9,10.5,12,14,16,18]){
        const s=sRef-arretra;
        if(s<3||s>t.lunghezza-1.5)continue;
        const q=campiona73(t,s);
        const tris=improntaFreccia56({...q,ang:Math.atan2(q.fx,q.fz),tipo});
        const tagliate=tris.map(pol=>({pol,parti:ritaglia(pol,tagli73)}));
        if(tagliate.every(({pol,parti})=>areaParti73(parti)>=Math.abs(area35(pol))*.98)){
          for(const {parti} of tagliate)aggiungi(parti,'freccia69',t.stradaId,undefined,{trattoId:t.id,tipoFreccia73:tipo});
          posata=true;
          break;
        }
      }
      if(!posata){
        for(const pol of improntaFreccia56({...f,ang:Math.atan2(f.fx,f.fz),tipo}))
          aggiungi(ritaglia(pol,tagli73),'freccia69',t.stradaId,undefined,{trattoId:t.id,tipoFreccia73:tipo});
      }
      continue;
    }
    for(const pol of improntaFreccia56({...f,ang:Math.atan2(f.fx,f.fz),tipo}))
      posa(pol,'freccia69',t.stradaId,undefined,{trattoId:t.id,tipoFreccia73:tipo});
  }
// --- citta-nuova-73 frecce-incroci fine ---
  return {segni,ingressi};
}
