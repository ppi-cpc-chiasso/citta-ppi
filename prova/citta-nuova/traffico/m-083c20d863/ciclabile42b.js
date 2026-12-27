// --- citta-nuova-42b ciclabile inizio ---
import {puntoVia} from './segnaletica.js';
// --- citta-nuova-45 import-piazze inizio ---
import {piazzeCiclabile45} from './riva45.js';
// --- citta-nuova-45 import-piazze fine ---
import {area35,geometria35,nastro35} from './viabilita35.js';
import clip from './poligoni39.js';

export const larghezzaPista42b=2.5;
// --- citta-nuova-83 quota attraversamenti inizio ---
export const QUOTA_PISTA_83=.130;
export const QUOTA_ATTRAV_83=.207;
export const QUOTA_BORDO_RAMPA_83=.1995;
export const LUN_RAMPA_83=1.5;
export const LUN_RACCORDO_IN_83=.25;
export const FRANCO_RUOTA_83=.005;

function smoothstep83(t){
  if(t<=0)return 0;
  if(t>=1)return 1;
  return t*t*(3-2*t);
}
function dentroAnello83(x,z,p){
  let v=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++)
    if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;
  return v;
}
function dentroAsfalto83(mp,x,z){
  return mp.some(([est,...fori])=>dentroAnello83(x,z,est)&&!fori.some(f=>dentroAnello83(x,z,f)));
}
function bordoAsfalto83(c,contiene,u,lato){
  let lo=c.hw*.5,hi=c.hw+1.5;
  if(!contiene(...scarto(c,u,lato*lo)))return c.hw;
  if(contiene(...scarto(c,u,lato*hi)))return hi;
  for(let k=0;k<12;k++){
    const m=(lo+hi)*.5;
    if(contiene(...scarto(c,u,lato*m)))lo=m;else hi=m;
  }
  return lo;
}
export function profiliAttraversamenti83(m,contiene,nu=8){
  const tutti=[...(m.attraversamenti42b||[]),...(m.attraversamentiAnello75||[])];
  const h=larghezzaPista42b/2;
  const fn=typeof contiene==='function'?contiene
    :Array.isArray(contiene)?(x,z)=>dentroAsfalto83(contiene,x,z):null;
  return tutti.map(c=>{
    const vNeg=new Float64Array(nu+1),vPos=new Float64Array(nu+1);
    for(let k=0;k<=nu;k++){
      const u=-h+(2*h*k)/nu;
      vNeg[k]=fn?-bordoAsfalto83(c,fn,u,-1):-c.hw;
      vPos[k]=fn?bordoAsfalto83(c,fn,u,1):c.hw;
    }
    return {c,h,nu,vNeg,vPos};
  });
}
function interpBordo83(arr,u,h,nu){
  const t=Math.max(0,Math.min(1,(u+h)/(2*h)))*nu;
  const i=Math.min(nu-1,Math.floor(t)),f=t-i;
  return arr[i]+(arr[i+1]-arr[i])*f;
}
export function quotaAttraversamenti83(profili,x,z,base=QUOTA_PISTA_83){
  if(!profili?.length||base<QUOTA_PISTA_83-.05)return base;
  let y=base;
  for(let i=0;i<profili.length;i++){
    const p=profili[i],c=p.c;
    const dx=x-c.cx,dz=z-c.cz;
    const u=dx*c.tx+dz*c.tz;
    if(Math.abs(u)>p.h+.08)continue;
    const v=dx*c.px+dz*c.pz;
    const vNeg=interpBordo83(p.vNeg,u,p.h,p.nu);
    const vPos=interpBordo83(p.vPos,u,p.h,p.nu);
    const d=v>vPos?v-vPos:v<vNeg?vNeg-v:-Math.min(vPos-v,v-vNeg);
    if(d>=LUN_RAMPA_83)continue;
    let q;
    if(d>0){
      const s=smoothstep83((LUN_RAMPA_83-d)/LUN_RAMPA_83);
      q=QUOTA_PISTA_83+(QUOTA_BORDO_RAMPA_83-QUOTA_PISTA_83+FRANCO_RUOTA_83)*s;
    }else if(d>-LUN_RACCORDO_IN_83){
      const s=smoothstep83(-d/LUN_RACCORDO_IN_83);
      const yBordo=QUOTA_BORDO_RAMPA_83+FRANCO_RUOTA_83;
      q=yBordo+(QUOTA_ATTRAV_83+FRANCO_RUOTA_83-yBordo)*s;
    }else{
      q=QUOTA_ATTRAV_83+FRANCO_RUOTA_83;
    }
    if(q>y)y=q;
  }
  return y;
}
// --- citta-nuova-83 quota attraversamenti fine ---
const distanzaZebra=3.1;
const hlZebra=1.5;

function scarto(c,u,v){
  return [c.cx+c.tx*u+c.px*v,c.cz+c.tz*u+c.pz*v];
}
function rettangolo(c,u0,u1,v0,v1){
  return [scarto(c,u0,v0),scarto(c,u1,v0),scarto(c,u1,v1),scarto(c,u0,v1)];
}

export function varchiCordolo42b(m){
  const tutti=[...(m.sottopassi51?.zebre||m.attraversamenti42b||[]),...(m.attraversamentiAnello75||[])];
  return tutti.flatMap(c=>{
    // --- citta-nuova-83 varco cordolo fari inizio ---
    const lato=c.hw+(c.soloBici75?1.5:.8);
    // --- citta-nuova-83 varco cordolo fari fine ---
    const spostamento=c.versoZebra*distanzaZebra;
    const intervalli=c.sottopasso51?[[spostamento,hlZebra]]:c.soloBici75?[[0,larghezzaPista42b/2]]:[[0,larghezzaPista42b/2],[spostamento,hlZebra]];
    return intervalli.map(([u,w])=>[rettangolo(c,u-w-.08,u+w+.08,-lato,lato)]);
  });
}

// 104: ogni gomito diventa l'arco tangente più ampio che sta fra i due rettilinei, senza allontanarsi
// più di `scarto` metri dal vertice. Raggio costante in tutta la curva: niente spigoli né strozzature.
export function curva104(pts,raggio=40,scarto=2.2){
  const out=[pts[0]];
  for(let i=1;i<pts.length-1;i++){
    const a=pts[i-1],b=pts[i],c=pts[i+1];
    const ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
    if(ab<.01||bc<.01)continue;
    const u=[(b[0]-a[0])/ab,(b[1]-a[1])/ab],v=[(c[0]-b[0])/bc,(c[1]-b[1])/bc];
    const giro=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),m=Math.abs(giro)/2;
    if(m<.004){out.push(b);continue;}
    const r=Math.min(raggio,scarto/(1/Math.cos(m)-1),.49*ab/Math.tan(m),.49*bc/Math.tan(m));
    const d=r*Math.tan(m),verso=Math.sign(giro),x=b[0]-d*u[0],z=b[1]-d*u[1];
    const cx=x-verso*u[1]*r,cz=z+verso*u[0]*r,t0=Math.atan2(z-cz,x-cx);
    const n=Math.max(2,Math.ceil(Math.abs(giro)*r/1.2),Math.ceil(Math.abs(giro)/.12));
    for(let j=0;j<=n;j++)out.push([cx+r*Math.cos(t0+giro*j/n),cz+r*Math.sin(t0+giro*j/n)]);
  }
  out.push(pts.at(-1));return out;
}
// Tratto finale dei rami verso i fari: stesso disegno a specchio sulle due penisole (x positiva a est).
export const CODA_PENISOLA104=[[187.5,190],[178,197.2],[161,197],[146,200.5],[136,211],[133.2,224],[135.2,236]];
// 104: penisola est senza attraversamento. L'anello del faro entra da ovest e esce a est, verso la nuova galleria.
export const FARO_EST104={entra:[125.6,256.5],versoEntra:[134.2,245.5],esce:[170.4,256.5],versoEsce:[161.8,245.5]};
function anelloEst104(n=48){
  const cx=148,cz=274,r=28.4,{entra,esce}=FARO_EST104;
  const a0=Math.atan2(entra[1]-cz,entra[0]-cx)+2*Math.PI,a1=Math.atan2(esce[1]-cz,esce[0]-cx),pts=[];
  for(let i=1;i<n;i++){const a=a0+(a1-a0)*i/n;pts.push([cx+r*Math.cos(a),cz+r*Math.sin(a)]);}
  return [entra,...pts,esce];
}
// Fazzoletti curvi dove un ramo lascia la dorsale: il bivio non è più uno spigolo vivo.
function raccordiBivio104(piste){
  const h=larghezzaPista42b/2,L=4.5,out=[],dors=piste[0].punti;
  const verso=(pts,i,passo)=>{let j=i,s=0;while(pts[j+passo]&&s<L){s+=Math.hypot(pts[j+passo][0]-pts[j][0],pts[j+passo][1]-pts[j][1]);j+=passo;}
    const l=Math.hypot(pts[j][0]-pts[i][0],pts[j][1]-pts[i][1]);return l<2?null:[(pts[j][0]-pts[i][0])/l,(pts[j][1]-pts[i][1])/l];};
  for(const v of piste.slice(1))for(const capo of v.id==='anello-laghetto'?[0,v.punti.length-1]:[0]){
    const P=v.punti[capo],i=dors.findIndex(q=>q[0]===P[0]&&q[1]===P[1]);if(i<0)continue;
    const d=verso(v.punti,capo,capo?-1:1);if(!d)continue;
    for(const passo of [-1,1]){
      const t=verso(dors,i,passo);if(!t)continue;
      const cr=t[0]*d[1]-t[1]*d[0];if(Math.abs(cr)<.2)continue;
      const s=Math.sign(cr),nt=[-t[1]*s,t[0]*s],nd=[d[1]*s,-d[0]*s];
      const A=[P[0]+t[0]*L+nt[0]*h*.98,P[1]+t[1]*L+nt[1]*h*.98],B=[P[0]+d[0]*L+nd[0]*h*.98,P[1]+d[1]*L+nd[1]*h*.98];
      const k=h*(1+(t[0]*d[0]+t[1]*d[1]))/Math.abs(cr);if(k>L)continue;
      const C=[P[0]+t[0]*k+nt[0]*h,P[1]+t[1]*k+nt[1]*h],pol=[P];
      for(let j=0;j<=8;j++){const q=j/8,w=1-q;pol.push([0,1].map(x=>w*w*A[x]+2*w*q*C[x]+q*q*B[x]));}
      out.push([area35(pol)<0?pol.reverse():pol]);
    }
  }
  return out;
}
// --- citta-nuova-43 curve-ciclabile inizio ---
// Raccordi circolari tangenti ai rettilinei. I punti estremi conservano la direzione delle zebre.
function raccordoCiclabile43(punti,raggio) {
  const out=[punti[0]];
  for(let i=1;i<punti.length-1;i++){
    const a=punti[i-1],b=punti[i],c=punti[i+1];
    const ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const u=[(b[0]-a[0])/ab,(b[1]-a[1])/ab],v=[(c[0]-b[0])/bc,(c[1]-b[1])/bc];
    const giro=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]);
    const d=raggio*Math.tan(Math.abs(giro)/2), verso=Math.sign(giro);
    const x=b[0]-d*u[0],z=b[1]-d*u[1];
    const cx=x-verso*u[1]*raggio,cz=z+verso*u[0]*raggio;
    const theta=Math.atan2(z-cz,x-cx),n=Math.max(2,Math.ceil(Math.abs(giro)*raggio/.75));
    for(let j=0;j<=n;j++){
      const t=theta+giro*j/n;
      out.push([cx+raggio*Math.cos(t),cz+raggio*Math.sin(t)]);
    }
  }
  return [...out,punti.at(-1)];
}
// --- citta-nuova-43 curve-ciclabile fine ---
// --- citta-nuova-75 anello-faro e laghetto inizio ---
function anelloFaro75(cx, cz, r, latoIng, attraversamento, n = 44) {
  // Il ramo e l'anello condividono l'imbocco del varco perpendicolare al collo.
  const lato = latoIng * Math.sign(attraversamento.px);
  const innesto = scarto(attraversamento, 0, lato * 7.8);
  const altroLato = scarto(attraversamento, 0, -lato * 7.8);
  const xSpalla = cx + latoIng * 14.8, xSpallaOpp = cx - latoIng * 14.8;
  const zSpalla = 248.8;
  const aStart = Math.atan2(zSpalla - cz, xSpalla - cx);
  const aEnd = Math.atan2(zSpalla - cz, xSpallaOpp - cx);
  let sweep = aEnd - aStart;
  if (latoIng > 0) { if (sweep < 0) sweep += Math.PI * 2; }
  else { if (sweep > 0) sweep -= Math.PI * 2; }
  const pts = [innesto, [xSpalla, zSpalla]];
  for (let i = 1; i < n; i++) {
    const a = aStart + sweep * (i / n);
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  pts.push([xSpallaOpp, zSpalla], altroLato, [attraversamento.cx, attraversamento.cz], innesto);
  return pts;
}
// --- citta-nuova-75 anello-faro e laghetto fine ---
export function deviaPiste42b(m){
  const attraversamento=(id,sDist,versoZebra)=>{
    const strada=m.strade.find(s=>s.id===id);
    const {x,z,fx,fz}=puntoVia(strada.punti,sDist);
    return {stradaId:id,sDist,cx:x,cz:z,tx:fx,tz:fz,px:-fz,pz:fx,hw:strada.larghezza/2,versoZebra};
  };
  const o=attraversamento('penisola-ovest',32,1);
  const e=attraversamento('penisola-est',34.5,1);
  const r=attraversamento('ll-4',43,1);
  const fo={...attraversamento('penisola-ovest',159.3,-1),soloBici75:true};
  const anelloO=anelloFaro75(-148,274,28.4,1,fo);
  const anelloE=anelloEst104();
// --- citta-nuova-45 bivio-prima inizio ---
  /*
// --- citta-nuova-45 bivio-prima fine ---
  const ovest=scarto(o,0,8),internoO=scarto(o,0,-8);
  const internoE=scarto(e,0,8),est=scarto(e,0,-8);
  const sopra=scarto(r,0,8),sotto=scarto(r,0,-8);
  const innestoO=[-177,157],innestoE=[177,160.7];
// --- citta-nuova-45 bivio-dopo inizio ---
  */
  // Gli imbocchi dell'attraversamento restano a 8 m. Il bivio arretra dal bordo, non verso la rotonda.
  const ovest=scarto(o,0,8),internoO=scarto(o,0,-8);
  const internoE=scarto(e,0,8),est=scarto(e,0,-8);
  const sopra=scarto(r,0,8),sotto=scarto(r,0,-8);
  const distBordo=(x,z)=>{
    let best=Infinity,nx=0,nz=1;
    for(const s of m.strade){
      const hw=(s.larghezza||8.8)/2;
      for(let i=1;i<s.punti.length;i++){
        const a=s.punti[i-1],b=s.punti[i],dx=b[0]-a[0],dz=b[1]-a[1];
        let u=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1);
        if(u<0)u=0;else if(u>1)u=1;
        const qx=a[0]+dx*u,qz=a[1]+dz*u,d=Math.hypot(x-qx,z-qz),margine=d-hw;
        if(margine<best){best=margine;const l=d||1;nx=(x-qx)/l;nz=(z-qz)/l;}
      }
    }
    for(const n of m.nodi||[])if(n.tipo==='rotonda'){
      const dx=x-n.x,dz=z-n.z,d=Math.hypot(dx,dz)||1,margine=d-(n.raggio||0);
      if(margine<best){best=margine;nx=dx/d;nz=dz/d;}
    }
    return {best,nx,nz};
  };
  const arretra=p=>{const q=distBordo(p[0],p[1]),manca=5.2-q.best;return manca<=0?p:[p[0]+q.nx*(manca+0.15),p[1]+q.nz*(manca+0.15)];};
  const innestoO=arretra([-177,157]),innestoE=arretra([177,160.7]);
// --- citta-nuova-45 bivio-dopo fine ---
  const main=m.piste32[0].punti;
  const continua=main.filter(p=>p[0]>-169&&p[0]<152);
  // Sul lato del gomito il tracciato resta in sede propria, con curve tangenti da 20 m.
  const trattoOvest = [main[0],[-327,93],[-310,113],[-291,128],[-272,141],[-252,154],[-241,156],[-214,155.3],scarto(o,0,14),ovest];
  const vie=[
    {id:'lago',punti:[
      ...raccordoCiclabile43(trattoOvest,20),
// --- citta-nuova-45 tracciato-prima inizio ---
/*
// --- citta-nuova-45 tracciato-prima fine ---
      ...via42b([internoO,innestoO,...continua, [163,156],innestoE,internoE]),
// --- citta-nuova-45 tracciato-dopo inizio ---
*/
      // Il bivio è estremo di due tratti: il raccordo non lo smussa verso la rotonda.
      ...curva104([internoO,innestoO,...continua,[163,156],innestoE]),
      ...curva104([innestoE,internoE]),
// --- citta-nuova-45 tracciato-dopo fine ---
// --- citta-nuova-43 est-ciclabile-prima inizio ---
/*
// --- citta-nuova-43 est-ciclabile-prima fine ---
      ...via42b([est,[201,157],[212,150],[218,145],sopra]),
      ...via42b([sotto,[218,117],[229,118],[244,122],[257,121],[270,123],[282,126],...main.filter(p=>p[0]>=286)])
// --- citta-nuova-43 est-ciclabile-dopo inizio ---
*/
      ...raccordoCiclabile43([est,[sopra[0],est[1]+e.pz/e.px*(sopra[0]-est[0])],sopra],11),
      ...raccordoCiclabile43([sotto,[sotto[0],114.2],[243,118.8],[268,122],[286,124],[299,119],...main.filter(p=>p[0]>309)],5.5)
// --- citta-nuova-43 est-ciclabile-dopo fine ---
    ]},
    {id:'penisola-0',punti:[]},{id:'penisola-1',punti:[]},
    // Compito 75: anello rosso attorno al laghetto del lungolago (-89.3, 156.2), collegato a entrambi gli estremi alla dorsale.
    {id:'anello-laghetto',punti:[]}
  ];
  // Le diramazioni condividono un vertice con la dorsale, anche dopo la deserializzazione.
  const agganciaDorsale=(pt,dorsale)=>{
    let i=dorsale.findIndex(q=>q[0]===pt[0]&&q[1]===pt[1]);
    if(i<0)i=dorsale.reduce((k,q,j)=>Math.hypot(q[0]-pt[0],q[1]-pt[1])<Math.hypot(dorsale[k][0]-pt[0],dorsale[k][1]-pt[1])?j:k,0);
    return dorsale[i];
  };
  // 104: i rami partono dal vertice vero della dorsale, così la prima curva è già tangente.
  const specchio=CODA_PENISOLA104.map(([x,z])=>[-x,z]),partenza=q=>agganciaDorsale(q,vie[0].punti);
  vie[1].punti=[...curva104([partenza(innestoO),[-176.3,166],[-183,179],...specchio,anelloO[0]],18,6),...anelloO.slice(1)];
  vie[2].punti=[...curva104([partenza(innestoE),[176.3,168],[183,179],...CODA_PENISOLA104.slice(0,-1),FARO_EST104.versoEntra,anelloE[0]],18,6),...anelloE.slice(1)];
  vie[3].punti=curva104([partenza([-109.5,158]),[-102.5,152],[-94,149],[-84.5,149],[-76.5,153.2],[-72.6,160.5],partenza([-70.9,168])],16,6);
  for(const v of vie)v.arrivi=v===vie[0]?[v.punti[0],v.punti.at(-1)]:v.id==='anello-laghetto'?[]:[v.punti.at(-1)];
  m.piste32=vie;
  m.lungolago.pistaBici=vie[0].punti;
  m.lungolago.pistaBiciPenisole=vie.slice(1).map(v=>v.punti);
  m.attraversamenti42b=[o,e,r];
  m.attraversamentiAnello75=[fo];
// --- citta-nuova-45 piazze inizio ---
  piazzeCiclabile45(m);
// --- citta-nuova-45 piazze fine ---
}

export function affiancaZebre42b(m,zebre){
  for(const c of m.sottopassi51?.zebre||m.attraversamenti42b||[]){
    const s=m.strade.find(s=>s.id===c.stradaId);
    const sDist=c.sDist+c.versoZebra*distanzaZebra;
    const [cx,cz]=scarto(c,c.versoZebra*distanzaZebra,0);
    const vicine=zebre.filter(z=>z.stradaId===s.id&&Math.hypot(z.cx-cx,z.cz-cz)<12);
    for(const z of vicine)zebre.splice(zebre.indexOf(z),1);
    const nodo=m.nodi.find(n=>n.id===s.da);
    zebre.push({...c,cx,cz,sDist,nodoId:s.da,tipo:nodo.tipo,larg:s.larghezza,hl:hlZebra,y:.152,dirVersoNodo:0,bici42b:c.sottopasso51?0:c.versoZebra});
  }
}

export function disegnaPiste42b(T,merge,m,piano,materiale){
  const gruppo=new T.Group();
  gruppo.name='42b · pista e attraversamenti del lungolago';
  const col=new T.Color(),parti=[];
  const loops=ps=>ps.flatMap(p=>p.map(r=>r.slice(0,-1)));
  const red='#b96851',white='#f6eee7';
  const aggiungi=(ps,y,colore)=>{
    if(!ps.length)return;
    const g=geometria35(T,loops(ps),[],y);
    if(!g.index?.count){g.dispose();return;}
    const geo=g.toNonIndexed();g.dispose();
    const a=new Float32Array(geo.attributes.position.count*3);
    col.set(colore);
    for(let i=0;i<a.length;i+=3)col.toArray(a,i);
    geo.setAttribute('color',new T.BufferAttribute(a,3));
    parti.push(geo);
  };
  const contorni=piano.bordo.filter(p=>area35(p)>0).map(p=>[p]);
  const vuoti=piano.holes;
  const asfalto=clip.difference(contorni,...vuoti.map(p=>[p]));
  const sedePiste=m.sottopassi51?.sede||m.piste32.map(v=>v.punti);
  const nastri=sedePiste.map(p=>[nastro35(p,larghezzaPista42b)]);
// --- citta-nuova-46b triangolo-prima inizio ---
/*
// --- citta-nuova-46b triangolo-prima fine ---
  aggiungi(clip.difference(clip.union(...nastri),asfalto),.130,red);
// --- citta-nuova-46b triangolo-dopo inizio ---
*/
  // Bivio est: il nastro arriva in diagonale e lascia un triangolo oltre il bordo
  // esterno del marciapiede, verso la carreggiata. Resta la fascia dell'attraversamento.
  let sede=clip.difference(clip.union(...nastri,...raccordiBivio104(m.piste32)),asfalto);
  const est=m.attraversamenti42b.find(c=>c.stradaId==='penisola-est');
  if(est&&piano.mar){
    const via=m.strade.find(s=>s.id===est.stradaId);
    const mar=via&&via.marciapiede||2.4,h=larghezzaPista42b/2;
    const intorno=[rettangolo(est,-8,3,est.hw-.15,est.hw+mar+.25)];
    const fascia=[rettangolo(est,-h-.02,h+.02,est.hw-.05,est.hw+mar+.05)];
    const marcia=piano.mar.filter(p=>area35(p)>0).map(p=>[p]);
    const sul=clip.intersection(sede,marcia,[intorno]);
    const triangolo=clip.difference(sul,fascia);
    if(triangolo.length)sede=clip.difference(sede,triangolo);
  }
  aggiungi(sede,.130,red);
// --- citta-nuova-46b triangolo-dopo fine ---
  // Il centro tratteggiato appartiene alla sola sede propria.
  // 104: il passo del tratteggio segue la lunghezza percorsa, quindi continua anche nelle curve.
  const mezzerie=sedePiste.flatMap(punti=>{
    const s=[0];for(let i=1;i<punti.length;i++)s.push(s[i-1]+Math.hypot(punti[i][0]-punti[i-1][0],punti[i][1]-punti[i-1][1]));
    const out=[];let k=0;
    const in_=d=>{while(k<s.length-2&&s[k+1]<d)k++;while(k>0&&s[k]>d)k--;const l=s[k+1]-s[k]||1,f=(d-s[k])/l;return punti[k].map((x,j)=>x+(punti[k+1][j]-x)*f);};
    for(let d=2;d+1.45<s.at(-1)-1;d+=3)out.push([nastro35([in_(d),in_(d+.72),in_(d+1.45)],.11)]);
    return out;
  });
  aggiungi(clip.difference(mezzerie,asfalto),.133,white);
  for(const c of [...m.attraversamenti42b,...(m.attraversamentiAnello75||[])]){
    const h=larghezzaPista42b/2,d=c.hw+.75;
    aggiungi(clip.intersection([rettangolo(c,-h,h,-d,d)],asfalto),.207,red);
    const quadri=[];
    for(let v=-c.hw+.05;v<c.hw;v+=1)
      for(const u of [-h,h-.35])quadri.push([rettangolo(c,u,u+.35,v,v+.44)]);
    aggiungi(clip.intersection(quadri,asfalto),.211,white);
  }
// --- citta-nuova-83 rampe attraversamenti inizio ---
  // Raccordi morbidi da 1,5 m (0,130 -> 0,1995 m) prima e dopo ogni attraversamento rosso,
  // fusi nella stessa mesh 42b (0 draw call extra) per eliminare il gradino tra sede e carreggiata.
  {
    const profili83=profiliAttraversamenti83(m,piano.contiene?((x,z)=>piano.contiene(x,z)):asfalto,8);
    const nv=6,pos=[],norm=[],uvs=[],cols=[];
    col.set(red);
    const spingiTri=(a,b,c)=>{
      const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
      let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
      if(ny<0){nx=-nx;ny=-ny;nz=-nz;const t=b;b=c;c=t;}
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      for(const p of [a,b,c]){pos.push(p[0],p[1],p[2]);norm.push(nx,ny,nz);uvs.push(p[0],-p[2]);cols.push(col.r,col.g,col.b);}
    };
    for(const p of profili83){
      const {c,h,nu,vNeg,vPos}=p;
      for(const lato of [-1,1]){
        const bordi=lato<0?vNeg:vPos;
        for(let iu=0;iu<nu;iu++){
          const u0=-h+(2*h*iu)/nu,u1=-h+(2*h*(iu+1))/nu;
          const b0=Math.abs(bordi[iu]),b1=Math.abs(bordi[iu+1]);
          for(let iv=0;iv<nv;iv++){
            const t0=iv/nv,t1=(iv+1)/nv;
            const d0=(1-t0)*LUN_RAMPA_83-t0*.02,d1=(1-t1)*LUN_RAMPA_83-t1*.02;
            const y0=QUOTA_PISTA_83+(QUOTA_BORDO_RAMPA_83-QUOTA_PISTA_83)*smoothstep83(t0);
            const y1=QUOTA_PISTA_83+(QUOTA_BORDO_RAMPA_83-QUOTA_PISTA_83)*smoothstep83(t1);
            const q00=scarto(c,u0,lato*(b0+d0)),q10=scarto(c,u1,lato*(b1+d0));
            const q01=scarto(c,u0,lato*(b0+d1)),q11=scarto(c,u1,lato*(b1+d1));
            const p00=[q00[0],y0,q00[1]],p10=[q10[0],y0,q10[1]];
            const p01=[q01[0],y1,q01[1]],p11=[q11[0],y1,q11[1]];
            spingiTri(p00,p10,p11);
            spingiTri(p00,p11,p01);
          }
        }
      }
    }
    if(pos.length){
      const gRampa=new T.BufferGeometry();
      gRampa.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      gRampa.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      gRampa.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
      gRampa.setAttribute('color',new T.Float32BufferAttribute(cols,3));
      parti.push(gRampa);
    }
  }
// --- citta-nuova-83 rampe attraversamenti fine ---
// --- citta-nuova-45 disegno-piazze inizio ---
  const sabbia='#d9cfb5';
  for(const p of m.piazze45||[]){
    const disco=new T.CircleGeometry(p.r,28).rotateX(-Math.PI/2).translate(p.x,.126,p.z);
    const g=disco.toNonIndexed();disco.dispose();
    const a=new Float32Array(g.attributes.position.count*3);
    col.set(sabbia);
    for(let i=0;i<a.length;i+=3)col.toArray(a,i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    parti.push(g);
    if(p.collegamento?.length>1)aggiungi([nastro35(p.collegamento,1.6)],.124,sabbia);
  }
// --- citta-nuova-45 disegno-piazze fine ---
  const geo=merge(parti,false);
  for(const g of parti)g.dispose();
  const mat=materiale({vertexColors:true,side:T.DoubleSide,roughness:.9});
  mat.name='ciclabile-42b';
  const mesh=new T.Mesh(geo,mat);
  mesh.receiveShadow=true;
  gruppo.add(mesh);
// --- citta-nuova-45 portabici inizio ---
  const pezzi=[];
  for(const p of m.piazze45||[]){
    const [x,z]=p.rastrelliera;
    for(const dx of [-.32,0,.32]){
      const s=new T.CylinderGeometry(.03,.03,.62,5);
      s.translate(x+dx,.48,z);
      pezzi.push(s);
    }
    const barra=new T.BoxGeometry(.78,.05,.05);
    barra.translate(x,.74,z);
    pezzi.push(barra);
  }
  // Compito 75: ringhiera di protezione (fusa nella stessa mesh dei portabici = 0 draw call extra)
  // attorno all'anello del laghetto sul lato verso la strada e lungo i tratti vicini alla carreggiata.
  const aggiungiRinghiera75=(punti,offset)=>{
    if(!punti||punti.length<2)return;
    const bordo=[];
    for(let i=0;i<punti.length;i++){
      const a=punti[Math.max(0,i-1)],b=punti[Math.min(punti.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
      bordo.push([punti[i][0]-dz/l*offset,punti[i][1]+dx/l*offset]);
    }
    let acc=0;
    for(let i=1;i<bordo.length;i++){
      const a=bordo[i-1],b=bordo[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      if(l<0.25)continue;
      const ang=-Math.atan2(dz,dx),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      for(const yBar of [0.92,0.52]){
        const barra=new T.BoxGeometry(l+0.04,0.045,0.045);
        barra.rotateY(ang);barra.translate(mx,yBar,mz);
        pezzi.push(barra);
      }
      if(i===1||acc>=2.2){
        const palo=new T.BoxGeometry(0.055,0.92,0.055);
        palo.translate(a[0],0.48,a[1]);
        pezzi.push(palo);
        acc=0;
      }
      acc+=l;
    }
    const fine=bordo.at(-1);
    const paloFine=new T.BoxGeometry(0.055,0.92,0.055);
    paloFine.translate(fine[0],0.48,fine[1]);
    pezzi.push(paloFine);
  };
  const anelloLaghetto75=m.piste32.find(v=>v.id==='anello-laghetto');
  if(anelloLaghetto75&&anelloLaghetto75.punti.length>4){
    // Offset verso nord (-z, lato strada/parco) lungo la curva dell'anello attorno al laghetto
    aggiungiRinghiera75(anelloLaghetto75.punti.slice(1,-1),-1.55);
  }
  if(pezzi.length){
    const gRack=merge(pezzi,false);
    for(const g of pezzi)g.dispose();
    const matRack=materiale({color:0x4a5258,roughness:.85});
    matRack.name='portabici-45';
    const rack=new T.Mesh(gRack,matRack);
    rack.name='45 · portabici';
    rack.castShadow=true;
    gruppo.add(rack);
  }
// --- citta-nuova-45 portabici fine ---
  return {gruppo,disegni:1,attraversamenti:m.attraversamenti42b};
}
// --- citta-nuova-42b ciclabile fine ---
