// --- citta-nuova-39 mappa-import inizio ---
import {preparaMappa39} from './viabilita39.js';
import poligoni39 from './poligoni39.js';
// --- citta-nuova-39 mappa-import fine ---
// Compito 35: una sola planimetria per strade, cordoli, segni e controlli. Metri x/z.
// Gli inviluppi dei veicoli sono controlli, mai tasselli di asfalto.
import {cerchio32,dentro32,distanza32,sezione32} from './viabilita32.js';
import {puntoVia,lunghezzaVia} from './segnaletica.js';
import {campionaTratto} from './rete.js';
import {SEMILATO_SEGNI68} from './bivi68.js';
import {cordolo70, MARCIAPIEDE_ANELLO70, arrotondaMarciapiedi71} from './raccordi70.js';

export function preparaMappa35(m) {
  if(m.viabilita35)return m;
  m.viabilita35=true;m.zoneSistemate35=[];
  const nodo=id=>m.nodi.find(n=>n.id===id),strada=id=>m.strade.find(s=>s.id===id);
  const cambia=(id,punti,nota)=>{const s=strada(id);m.zoneSistemate35.push({id,prima:s.punti.map(p=>p.slice()),dopo:punti,nota});s.punti=punti;};
  const c=nodo('x-diag');c.z=-26;c.tipo='rotonda';c.raggio=24;c.isolaVerde=true;
  for(const s of m.strade)if(s.da===c.id||s.a===c.id){const pts=s.punti.map(p=>p.slice());pts[s.da===c.id?0:pts.length-1]=[c.x,c.z];cambia(s.id,pts,'Nodo centrale arretrato a nord, rotatoria a sette bracci');}
  cambia('spina-5',[[-20,-26],[-20,-112]],'Asse nord continuo dopo lo spostamento del nodo');
  cambia('spina-3',[[-20,40],[-20,-26]],'Asse sud continuo');
  const tr=strada('via-tra-2');tr.a=c.id;
  cambia(tr.id,[[-146,6],[-106,-18],[-70,-26],[-20,-26]],'Settimo braccio continuo; soppressa la piazzola isolata');
  m.nodi=m.nodi.filter(n=>n.id!=='fine-tra');
  // Tangenti terminali distinte: nessun raccordo deve tornare indietro per aggirare l'isola.
  cambia('diag-nw',[[-128,-72],[-94,-72],[-64,-64],[-20,-26]],'Ingresso nordovest separato dal nuovo ingresso ovest');
  cambia('diag-sw',[[-186,108],[-132,48],[-64,18],[-20,-26]],'Ingresso sudovest distinto da via-tra');
  cambia('diag-ne',[[-20,-26],[20,-54],[48,-48],[72,-36]],'Ingresso nordest distinto dall’asse nord');
  cambia('diag-se',[[-20,-26],[24,24],[90,36],[186,2]],'Ingresso sudest distinto dall’asse sud');
  cambia('viale-ovest-3',[[-204,62],[-214,18]],'Eliminato il gomito che generava l’anello esterno alla rotonda');
  const ol=strada('via-olivo');ol.da='j-arco';
  cambia(ol.id,[[-204,62],[-226,62],[-252,56]],'Olivo innestata sull’incrocio j-arco, lontana dalla bocca della rotonda ovest');
  cambia('arco-med-2',[[-128,-72],[-96,-104],[-72,-112],[-20,-112]],'Ingresso ovest rettificato: eliminato il semicerchio vicino al braccio sud');
  cambia('via-nord',[[-20,-112],[-20,-154],[-8,-200]],'Ingresso nord distinto dall’arco nordest');
  nodo('ll-est').tipo='fine';strada('ll-4').corsie=2;
  // I capolinea rimanenti sono vere rotatorie compatte, con anello di inversione e isola.
  for(const n of m.nodi)if(n.tipo==='fine'){
    m.zoneSistemate35.push({id:n.id,prima:[n.x,n.z,'piazzola piena r13'],dopo:[n.x,n.z,'anello r10, isola r2.5'],nota:'Inversione senza strada cieca dentro l’isola'});
    n.tipo='rotonda';n.raggio=8;n.mini35=true;n.isolaVerde=true;n.isola35=2.5;
  }
// --- citta-nuova-39 mappa-applica inizio ---
  preparaMappa39(m);
// --- citta-nuova-39 mappa-applica fine ---
  return m;
}
export function area35(p){let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;}
export function convesso35(p){const q=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),a=[],b=[],cross=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]);for(const v of q){while(a.length>1&&cross(a.at(-2),a.at(-1),v)<=0)a.pop();a.push(v);}for(const v of q.reverse()){while(b.length>1&&cross(b.at(-2),b.at(-1),v)<=0)b.pop();b.push(v);}return a.slice(0,-1).concat(b.slice(0,-1));}
export function offset35(p,d,chiuso=false){
  return p.map((c,i)=>{const a=p[i?i-1:chiuso?p.length-1:0],b=p[i<p.length-1?i+1:chiuso?0:i];let nx=0,nz=0;
    const dx=c[0]-a[0],dz=c[1]-a[1],ex=b[0]-c[0],ez=b[1]-c[1],l=Math.hypot(dx,dz),k=Math.hypot(ex,ez);
    if(l){nx-=dz/l;nz+=dx/l;}if(k){nx-=ez/k;nz+=ex/k;}
    const h=Math.hypot(nx,nz)||1;nx/=h;nz/=h;const dot=k?nx*(-ez/k)+nz*(ex/k):1;
    const s=d/Math.max(.3,dot);return [c[0]+nx*s,c[1]+nz*s];});
}
export function nastro35(p,w){return [...offset35(p,-w/2),...offset35(p,w/2).reverse()];}
export function nastroStrada35(m,s,w){
 const p=s.punti,out=nastro35(p,w),n=p.length;
 for(const [i,id] of [[0,s.da],[n-1,s.a]]){
  const node=m.nodi.find(v=>v.id===id);if(node?.tipo!=='curva'||!(node.curva49c||node.id.startsWith('faro-')))continue;
  const other=m.strade.filter(v=>v!==s&&(v.da===id||v.a===id));if(other.length!==1)continue;
  const o=other[0],v=o.da===id?o.punti[1]:o.punti.at(-2),c=p[i],a=i===0?v:p[i-1],b=i===0?p[1]:v;
  const dx=c[0]-a[0],dz=c[1]-a[1],ex=b[0]-c[0],ez=b[1]-c[1],l=Math.hypot(dx,dz),k=Math.hypot(ex,ez);
  let nx=-dz/l-ez/k,nz=dx/l+ex/k;const den=Math.hypot(nx,nz);nx/=den;nz/=den;const h=w/2/Math.max(.38,nx*(-ez/k)+nz*ex/k);
  out[i]=[c[0]-nx*h,c[1]-nz*h];out[2*n-i-1]=[c[0]+nx*h,c[1]+nz*h];
 }return out;
}
// Isola a goccia sul centro del braccio: non copre la corsia (offset 2 m, veicolo 1,9 m).
function goccia49(n,s){
 const via=s.da===n.id?s.punti:s.punti.slice().reverse(),q=via[1]||via.at(-1);
 if(!q)return null;
 const a=Math.atan2(q[1]-n.z,q[0]-n.x),ux=Math.cos(a),uz=Math.sin(a),px=-uz,pz=ux;
 const u0=n.raggio+1.2,u1=n.raggio+6,hw=.65,pts=[];
 for(let i=0;i<=14;i++){const t=i/14,u=u0+(u1-u0)*t,w=hw*Math.cos(t*Math.PI/2);pts.push([n.x+ux*u+px*w,n.z+uz*u+pz*w]);}
 for(let i=14;i>=0;i--){const t=i/14,u=u0+(u1-u0)*t,w=hw*Math.cos(t*Math.PI/2);pts.push([n.x+ux*u-px*w,n.z+uz*u-pz*w]);}
 if(area35(pts)<0)pts.reverse();
 return pts;
}
// I raccordi dell'ospedale sono archi tangenti ai due cigli, tracciati
// fra bracci consecutivi. Sul lato quasi diritto basta chiudere il giunto dei due nastri.
export function raccordiValle52(n, rami) {
 const lati=rami.map(s=>{
  const q=s.da===n.id?s.punti[1]:s.punti.at(-2);
  const a=Math.atan2(q[1]-n.z,q[0]-n.x);
  return {id:s.id, a, w:s.larghezza/2, x:Math.cos(a), z:Math.sin(a)};
 }).sort((a,b)=>a.a-b.a);
 const R=n.bivio68?.raggio??8, raccordi=[];
 for(const [i,a] of lati.entries()){
  const b=lati[(i+1)%lati.length], delta=(b.a-a.a+2*Math.PI)%(2*Math.PI);
  if(delta>=Math.PI-1e-7){
   if(n.bivio68)continue;
   const bordoA=[n.x-a.z*a.w,n.z+a.x*a.w];
   const bordoB=[n.x+b.z*b.w,n.z-b.x*b.w];
   raccordi.push({punti:[
    [n.x,n.z], [bordoA[0]+a.x*.2,bordoA[1]+a.z*.2], [bordoB[0]+b.x*.2,bordoB[1]+b.z*.2]
   ],tangenti:{}});
   continue;
  }
  const d=(a.w*Math.cos(delta)+b.w)/Math.sin(delta);
  const vertice=[n.x+a.x*d-a.z*a.w,n.z+a.z*d+a.x*a.w];
  const t=R/Math.tan(delta/2);
  const cx=vertice[0]+a.x*t-a.z*R, cz=vertice[1]+a.z*t+a.x*R;
  const arco=(offset=0)=>Array.from({length:17},(_,j)=>{
   const ang=a.a-Math.PI/2-(Math.PI-delta)*j/16;
   return [cx+(R+offset)*Math.cos(ang),cz+(R+offset)*Math.sin(ang)];
  });
  const punti=[[vertice[0]-.05*(a.x+b.x),vertice[1]-.05*(a.z+b.z)],...arco()];
  raccordi.push({punti, arco, lati:[[a.id,1],[b.id,-1]], tangenti:{
   [a.id]:d+t,[b.id]:(b.w*Math.cos(delta)+a.w)/Math.sin(delta)+t
  }});
 }
 return raccordi;
}
function isolaRamo52(n,s,inizio,fine,semi){
 const punti=s.da===n.id?s.punti:s.punti.slice().reverse();
 const c=puntoVia(punti,inizio), b=puntoVia(punti,inizio+1), e=puntoVia(punti,fine);
 return {id:n.id+':'+s.id,r:0,punti:[
  [c.x,c.z],[b.x-b.fz*semi,b.z+b.fx*semi],[e.x,e.z],[b.x+b.fz*semi,b.z-b.fx*semi]
 ]};
}
export function fontiSuperfici35(m,rete){
 const asfalto=[],marciapiedi=[],isole=[],aree=[],bocche=[];
 const add=(p,id,tipo)=>{if(area35(p)<0)p=p.slice().reverse();asfalto.push({punti:p,id,tipo});};
 for(const s of m.strade){add(nastroStrada35(m,s,s.larghezza),s.id,'strada');marciapiedi.push(nastroStrada35(m,s,s.larghezza+2*(s.marciapiede||2.4)));}
 if(m.marciapiedePR56)marciapiedi.push(m.marciapiedePR56);
 for(const n of m.nodi){
  if(n.tipo==='rotonda'){
   const r=n.raggio+2,ri=n.mini35?2.5:n.raggio*.58;
// --- citta-nuova-42 raggio-prima inizio ---
/*
// --- citta-nuova-42 raggio-prima fine ---
   add(cerchio32(n.x,n.z,r,128),n.id,'rotonda');marciapiedi.push(cerchio32(n.x,n.z,r+2.6,128));
// --- citta-nuova-42 raggio-dopo inizio ---
*/
   const bordo=n.id==='j-arco'?n.raggio:n.mini35?r-1:r;
   const raccordi = [];
// --- citta-nuova-42 raggio-dopo fine ---
// --- citta-nuova-42b isole-prima inizio ---
/*
// --- citta-nuova-42b isole-prima fine ---
   isole.push({id:n.id,x:n.x,z:n.z,r:ri,punti:cerchio32(n.x,n.z,ri,128)});
// --- citta-nuova-42b isole-dopo inizio ---
*/
   // --- citta-nuova-71 isola-mini-reale inizio ---
   // L'anello di marcia resta alla stessa quota e sullo stesso asse.
   // Le mini-rotatorie (es. fine-olivo vicino all'ospedale) hanno un'isola centrale vera (r=7,5 m) e un anello regolare.
   const rIsola=n.id==='j-arco'?n.raggio-6:n.mini35?7.5:n.id==='x-diag'?20:ri;
   // --- citta-nuova-71 isola-mini-reale fine ---
   isole.push({id:n.id,x:n.x,z:n.z,r:rIsola,punti:cerchio32(n.x,n.z,rIsola,128)});
   // r:0: il cerchio non va ridisegnato sul centro, il buco è il poligono.
   if(n.gocce49)for(const s of m.strade)if(s.da===n.id||s.a===n.id){
    if(n.id==='j-arco')isole.push(isolaRamo52(n,s,bordo+1,bordo+6,.875));
    else {const g=goccia49(n,s);if(g)isole.push({id:n.id+':'+s.id,x:n.x,z:n.z,r:0,punti:g,goccia:true});}
   }
// --- citta-nuova-42b isole-dopo fine ---
// --- citta-nuova-42 bocche-prima inizio ---
/*
// --- citta-nuova-42 bocche-prima fine ---
   for(const s of m.strade)if(s.da===n.id||s.a===n.id){const b=bocca32(n,s,r);bocche.push(b);add(b.punti,n.id,'bocca');marciapiedi.push(bocca32(n,s,r+2.6,2.6).punti);}
// --- citta-nuova-42 bocche-dopo inizio ---
*/
   // --- citta-nuova-71 raccordi-rotatorie inizio ---
   const raccordiMar = [];
   for(const s of m.strade)if(s.da===n.id||s.a===n.id){
     const da = s.da === n.id;
     const via = da ? s.punti : s.punti.slice().reverse();
     const nastro = nastroStrada35(m,s,s.larghezza);
     const nastroMar = nastroStrada35(m,s,s.larghezza+2*(s.marciapiede||2.4));
     const metà = nastro.length / 2;
     for (const lato of [-1,1]) {
       const ciglio = lato * (da ? 1 : -1) < 0 ? nastro.slice(0, metà) : nastro.slice(metà).reverse();
       const ciglioMar = lato * (da ? 1 : -1) < 0 ? nastroMar.slice(0, metà) : nastroMar.slice(metà).reverse();
       if (!da) { ciglio.reverse(); ciglioMar.reverse(); }
       const cordolo = cordolo70(n,ciglio,bordo,lato,via);
       const punti = cordolo.fascia();
       raccordi.push(cordolo);
       bocche.push({nodo:n.id,strada:s.id,lato,R:cordolo.R,arco:cordolo.arco(),punti});
       add(punti,n.id,'bocca');
       const raggiMar = [cordolo.R, ...(lato<0?[14,13.5,13,12.5,12,14.5,15]:[17,16.5,16,15.5,15,17.5,18,19,20])]
         .map(r => Math.max(8, r - MARCIAPIEDE_ANELLO70));
       const cordoloMar = cordolo70(n,ciglioMar,bordo+MARCIAPIEDE_ANELLO70,lato,via,raggiMar);
       raccordiMar.push(cordoloMar);
       marciapiedi.push(cordoloMar.fascia());
     }
   }
   const corona = (r, lista) => {
     // Campiona anche le tangenti esatte, così anello e fillet non lasciano fessure.
     const uniformi = Array.from({length:128}, (_,i) => i * Math.PI / 64);
     const angoli = lista.map(c => (Math.atan2(c.centro[1]-n.z,c.centro[0]-n.x)+2*Math.PI)%(2*Math.PI));
     return uniformi.concat(angoli).sort((a,b)=>a-b).map(a=>[n.x+r*Math.cos(a),n.z+r*Math.sin(a)]);
   };
   add(corona(bordo, raccordi),n.id,'rotonda');
   marciapiedi.push(corona(bordo+MARCIAPIEDE_ANELLO70, raccordiMar));
   // --- citta-nuova-71 raccordi-rotatorie fine ---
// --- citta-nuova-42 bocche-dopo fine ---
   aree.push({id:n.id,x:n.x,z:n.z,r:r+16,tipo:'rotonda'});
  }else if(n.bivio68){
   const rami=m.strade.filter(s=>s.da===n.id||s.a===n.id);
   const raccordi=raccordiValle52(n,rami);
   for(const r of raccordi){
    add(r.punti,n.id,'incrocio');
    marciapiedi.push([r.punti[0],...r.arco(-2.4)]);
   }
   const punti=convesso35(raccordi.flatMap(r=>r.punti));
   aree.push({id:n.id,punti,x:n.x,z:n.z,r:15,tipo:'incrocio'});
  }else if(n.tipo==='incrocio'||n.tipo==='curva'&&!n.curva49c){
   const pts=[];
   for(const t of rete.tratti)if(t.tipo===1&&t.nodoId===n.id)for(let i=0;i<t.nPunti;i+=Math.max(1,Math.floor(t.nPunti/30)))for(const l of [-6.4,6.4])for(const w of [-1.6,1.6])pts.push([t.x[i]+t.tx[i]*l-t.tz[i]*w,t.z[i]+t.tz[i]*l+t.tx[i]*w]);
// --- citta-nuova-42 biforcazioni-prima inizio ---
/*
// --- citta-nuova-42 biforcazioni-prima fine ---
   if(pts.length){const p=convesso35(pts);add(p,n.id,'incrocio');marciapiedi.push(offset35(p,-2.4,true));aree.push({id:n.id,punti:offset35(p,-3,true),x:n.x,z:n.z,r:Math.max(Math.max(...p.map(q=>Math.hypot(q[0]-n.x,q[1]-n.z)))+3,...m.strade.filter(s=>s.da===n.id||s.a===n.id).map(s=>s.larghezza*1.6)),tipo:'incrocio'});}
// --- citta-nuova-42 biforcazioni-dopo inizio ---
*/
   if(pts.length){
     const p=convesso35(pts);
// --- citta-nuova-42b piazza-prima inizio ---
/*
// --- citta-nuova-42b piazza-prima fine ---
     if(n.id==='j-mezzo'||n.id==='j-cres'){
// --- citta-nuova-42b piazza-dopo inizio ---
*/
     const piazze=['j-med','anello-ovest','anello-est'];
     // All'ospedale i raccordi seguono i cigli dei bracci.
     if(n.id==='j-valle'){
       const rami=m.strade.filter(s=>s.da===n.id||s.a===n.id);
       const raccordi=raccordiValle52(n,rami).map(r=>r.punti);
       for(const fascia of raccordi){
         const p=area35(fascia)>0?fascia:fascia.slice().reverse();
         add(p,n.id,'incrocio');
       }
       // Conserva il sedime pedonale negli spazi liberati fra i rami.
       marciapiedi.push(offset35(p,-2.4,true));
     }else if(n.tipo==='incrocio'){
       // Gli spazi fra i bracci mantengono il perimetro pedonale e una superficie pavimentata.
       if(piazze.includes(n.id))marciapiedi.push(offset35(p,-2.4,true));
// --- citta-nuova-42b piazza-dopo fine ---
       // Unisci fasce spazzate dalle manovre. L'inviluppo convesso di tutti i bracci
       // riempiva anche lo spazio fra le due strade in corrispondenza della biforcazione.
       const fasce=[];
       for(const t of rete.tratti)if(t.tipo===1&&t.nodoId===n.id){
         let prima=null;
         const passo=Math.max(1,Math.floor(t.nPunti/20));
         for(let i=0;;i=Math.min(i+passo,t.nPunti-1)){
           const sezione=sezione32([t.x[i],t.z[i],t.tx[i],t.tz[i]],6.4,1.6);
           if(prima)fasce.push(convesso35([...prima,...sezione]));
           prima=sezione;
           if(i===t.nPunti-1)break;
         }
       }
       for(const fascia of unione35(fasce,true).filter(r=>area35(r)>0)){
         add(fascia,n.id,'incrocio');
         marciapiedi.push(offset35(fascia,-2.4,true));
       }
     }else{
       add(p,n.id,'incrocio');
       marciapiedi.push(offset35(p,-2.4,true));
     }
     aree.push({id:n.id,punti:offset35(p,-3,true),x:n.x,z:n.z,r:Math.max(Math.max(...p.map(q=>Math.hypot(q[0]-n.x,q[1]-n.z)))+3,...m.strade.filter(s=>s.da===n.id||s.a===n.id).map(s=>s.larghezza*1.6)),tipo:'incrocio'});
   }
// --- citta-nuova-42 biforcazioni-dopo fine ---
   if(n.tipo==='curva')aree.push({id:n.id,x:n.x,z:n.z,r:Math.max(...m.strade.filter(s=>s.da===n.id||s.a===n.id).map(s=>s.larghezza))+3,tipo:'confluenza'});
  }
 }
 const h=m.ospedale32;
// --- citta-nuova-43 ospedale-superfici-prima inizio ---
/*
// --- citta-nuova-43 ospedale-superfici-prima fine ---
 asfalto.push({id:'ospedale',tipo:'accesso',punti:nastro35(h.accesso,7)});
 asfalto.push({id:'ospedale',tipo:'parcheggio',punti:[[h.x-18,31],[h.x+18,31],[h.x+18,42],[h.x-18,42]]});
 marciapiedi.push(nastro35(h.accesso,10));
// --- citta-nuova-43 ospedale-superfici-dopo inizio ---
*/
 const servizio=h.servizio43;
 add(nastro35(servizio.strada,7),'servizio-ospedale','strada');
 add(nastro35(servizio.prontoSoccorso,6),'pronto-soccorso','accesso');
 marciapiedi.push(nastro35(servizio.strada,11.8));
// --- citta-nuova-43 ospedale-superfici-dopo fine ---
 return {asfalto,marciapiedi,isole,aree,bocche};
}
// Unione piana dei contorni. Taglia gli spigoli alle intersezioni, conserva solo il bordo
// esterno della copertura; nessuna rasterizzazione, griglia visibile o deformazione da neve.
export function unione35(poligoni){
// --- citta-nuova-39 unione-piana inizio ---
 if(arguments[1])return poligoni39.union(...poligoni.map(p=>[p])).flatMap(poly=>poly.map(ring=>ring.slice(0,-1)));
// --- citta-nuova-39 unione-piana fine ---
 const ps=poligoni.map(p=>area35(p)<0?p.slice().reverse():p).filter(p=>Math.abs(area35(p))>1e-8);
 const edges=[],grid=new Map(),cell=16,key=(x,z)=>x+','+z;
 for(let pi=0;pi<ps.length;pi++){const p=ps[pi];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])<1e-8)continue;const e={a,b,pi,ts:[0,1],idx:edges.length};edges.push(e);
  for(let x=Math.floor(Math.min(a[0],b[0])/cell);x<=Math.floor(Math.max(a[0],b[0])/cell);x++)for(let z=Math.floor(Math.min(a[1],b[1])/cell);z<=Math.floor(Math.max(a[1],b[1])/cell);z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(e);}
 }}
 const cross=(x,z,u,v)=>x*v-z*u,seen=new Set();
 for(const list of grid.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j];if(a.pi===b.pi)continue;const k=Math.min(a.idx,b.idx)+':'+Math.max(a.idx,b.idx);if(seen.has(k))continue;seen.add(k);
  const dx=a.b[0]-a.a[0],dz=a.b[1]-a.a[1],ex=b.b[0]-b.a[0],ez=b.b[1]-b.a[1],rx=b.a[0]-a.a[0],rz=b.a[1]-a.a[1],det=cross(dx,dz,ex,ez);
  if(Math.abs(det)>1e-10){const t=cross(rx,rz,ex,ez)/det,u=cross(rx,rz,dx,dz)/det;if(t>=-1e-9&&t<=1+1e-9&&u>=-1e-9&&u<=1+1e-9){a.ts.push(Math.max(0,Math.min(1,t)));b.ts.push(Math.max(0,Math.min(1,u)));}}
  else if(Math.abs(cross(rx,rz,dx,dz))<1e-7){for(const [e,f] of [[a,b],[b,a]]){const x=e.b[0]-e.a[0],z=e.b[1]-e.a[1],l=x*x+z*z;for(const p of [f.a,f.b]){const t=((p[0]-e.a[0])*x+(p[1]-e.a[1])*z)/l;if(t>0&&t<1)e.ts.push(t);}}}
 }
 const bounds=ps.map(p=>({x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))}));
 const inside=(x,z)=>ps.some((p,i)=>{const b=bounds[i];return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&dentro32(x,z,p);});
 const segments=new Map(),ptkey=p=>Math.round(p[0]*1e7)+','+Math.round(p[1]*1e7);
 for(const e of edges){const ts=[...new Set(e.ts)].sort((a,b)=>a-b),dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],l=Math.hypot(dx,dz),px=-dz/l*1e-8,pz=dx/l*1e-8;
 for(let i=1;i<ts.length;i++){const lo=ts[i-1],hi=ts[i];if((hi-lo)*l<1e-8)continue;const t=(lo+hi)/2,x=e.a[0]+dx*t,z=e.a[1]+dz*t;
  if(inside(x+px,z+pz)&&!inside(x-px,z-pz)){const a=[e.a[0]+dx*lo,e.a[1]+dz*lo],b=[e.a[0]+dx*hi,e.a[1]+dz*hi];segments.set(ptkey(a)+'>'+ptkey(b),{a,b});}
 }}
 const start=new Map();for(const s of segments.values()){const k=ptkey(s.a);if(!start.has(k))start.set(k,[]);start.get(k).push(s);}
 const loops=[];for(const s of segments.values())if(!s.used){const p=[],first=ptkey(s.a);let e=s;for(let guard=0;guard<=segments.size;guard++){if(e.used)throw Error('Contorno 35 ripetuto');e.used=true;p.push(e.a);const k=ptkey(e.b);if(k===first)break;const next=(start.get(k)||[]).filter(v=>!v.used);if(!next.length)throw Error('Contorno 35 aperto in '+k);e=next[0];}if(p.length>=3&&Math.abs(area35(p))>1e-6)loops.push(p);}
 return loops;
}
// --- citta-nuova-72 contorni indicizzati inizio ---
// Il raggio orizzontale incontra solo i lati nella fascia della quota richiesta.
// Il test sul lato conserva formula e convenzione sui vertici di dentro32.
function internoIndicizzato72(punti) {
 const passo = 4, fasce = new Map();
 for (let i = 0, j = punti.length - 1; i < punti.length; j = i++) {
  const a = punti[i], b = punti[j];
  if (a[1] === b[1]) continue;
  const da = Math.floor(Math.min(a[1], b[1]) / passo);
  const aFascia = Math.floor(Math.max(a[1], b[1]) / passo);
  for (let k = da; k <= aFascia; k++) {
   if (!fasce.has(k)) fasce.set(k, []);
   fasce.get(k).push(a[0], a[1], b[0], b[1]);
  }
 }
 return (x,z) => {
  const lati = fasce.get(Math.floor(z / passo));
  if (!lati) return false;
  let dentro = false;
  for (let i = 0; i < lati.length; i += 4) {
   const ax = lati[i], az = lati[i+1], bx = lati[i+2], bz = lati[i+3];
   if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) dentro = !dentro;
  }
  return dentro;
 };
}
// --- citta-nuova-72 contorni indicizzati fine ---
export function compilaPiano35(m,rete){
// --- citta-nuova-38 piano-prima inizio ---
/*
// --- citta-nuova-38 piano-prima fine ---
 const f=fontiSuperfici35(m,rete),bordo=unione35(f.asfalto.map(p=>p.punti)),mar=unione35(f.marciapiedi);
// --- citta-nuova-38 piano-dopo inizio ---
*/
// --- citta-nuova-39 unione-robusta-prima inizio ---
/*
// --- citta-nuova-39 unione-robusta-prima fine ---
 const mem38=arguments[2],f=mem38?{asfalto:mem38.fonti,bocche:mem38.bocche,isole:mem38.isole,aree:mem38.aree}:fontiSuperfici35(m,rete),bordo=mem38?.bordo||unione35(f.asfalto.map(p=>p.punti)),mar=mem38?.mar||unione35(f.marciapiedi);
// --- citta-nuova-39 unione-robusta-dopo inizio ---
*/
 const mem38=arguments[2],f=mem38?{asfalto:mem38.fonti,bocche:mem38.bocche,isole:mem38.isole,aree:mem38.aree}:fontiSuperfici35(m,rete),bordo=mem38?.bordo||unione35(f.asfalto.map(p=>p.punti),m.viabilita39),mar=mem38?.mar||arrotondaMarciapiedi71(unione35(f.marciapiedi,m.viabilita39),m.nodi);
// --- citta-nuova-39 unione-robusta-dopo fine ---
// --- citta-nuova-38 piano-dopo fine ---
 const asfalto=f.asfalto.map(p=>({...p,disegna:false}));
 const holes=bordo.filter(p=>area35(p)<0).concat(f.isole.map(n=>n.punti));
 const bb=p=>({x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))});
 asfalto.forEach(p=>Object.assign(p,bb(p.punti)));
 const grid=new Map(),cell=12,parti=[];
 for(const f0 of f.asfalto){
  const polys=[];
  if(f0.tipo==='strada'){const n=f0.punti.length/2;for(let i=1;i<n;i++)polys.push([f0.punti[i-1],f0.punti[i],f0.punti[2*n-i-1],f0.punti[2*n-i]]);}
  else polys.push(f0.punti);
  for(const points of polys){const rec={punti:points,...bb(points)};parti.push(rec);for(let x=Math.floor(rec.x0/cell);x<=Math.floor(rec.x1/cell);x++)for(let z=Math.floor(rec.z0/cell);z<=Math.floor(rec.z1/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(rec);}}
 }
// --- citta-nuova-72 indice di marciapiedi e fori inizio ---
 const preparaContorno = p => ({...bb(p), dentro: internoIndicizzato72(p)});
 const holesBB=holes.map(preparaContorno);
 const marPositivi = mar.filter(p=>area35(p)>0).map(preparaContorno);
 const marNegativi = mar.filter(p=>area35(p)<0).map(preparaContorno);
 const inContorno = (h,x,z)=>x>=h.x0&&x<=h.x1&&z>=h.z0&&z<=h.z1&&h.dentro(x,z);
// --- citta-nuova-72 indice di marciapiedi e fori fine ---
 const contiene=(x,z,pad=0)=>{
  if(holesBB.some(h=>inContorno(h,x,z)))return false;
  const arr=pad>0?[...new Set([-1,0,1].flatMap(dx=>[-1,0,1].flatMap(dz=>grid.get((Math.floor(x/cell)+dx)+','+(Math.floor(z/cell)+dz))||[])))]:grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
  return arr.some(p=>x>=p.x0-pad&&x<=p.x1+pad&&z>=p.z0-pad&&z<=p.z1+pad&&(dentro32(x,z,p.punti)||pad>0&&distanza32(x,z,[...p.punti,p.punti[0]])<=pad));
 };
 const sulMarciapiede=(x,z)=>!contiene(x,z)&&marPositivi.some(h=>inContorno(h,x,z))&&!marNegativi.some(h=>inContorno(h,x,z));
 const inGiunzione=(x,z,extra=0)=>f.aree.some(n=>Math.hypot(x-n.x,z-n.z)<n.r+extra);
 // Corridoi di verifica calcolati solo su richiesta: nessun inviluppo viene più disegnato.
 const corsie=new class extends Map {
  get(id){if(!this.has(id)){const tr=rete.tratti[id],out=[];let prev=null;
   if(!tr)return undefined;
   for(let i=0;i<tr.nPunti;i++){const sec=sezione32([tr.x[i],tr.z[i],tr.tx[i],tr.tz[i]],6.25,1.6);if(prev)out.push({punti:convesso35([...prev,...sec])});prev=sec;}
   this.set(id,out);
  }return super.get(id);}
 }();
 m.superfici32=asfalto;
 return {rete,asfalto,marciapiedi:[],bocche:f.bocche,piazzole:[],corsie,contiene,bordo,holes,mar,isole:f.isole,aree:f.aree,fonti:f.asfalto,sulMarciapiede,inGiunzione,viabilita35:true};
}
export function geometria35(T,loops,holes=[],y=.15){
 const outer=loops.filter(p=>area35(p)>0),inner=loops.filter(p=>area35(p)<0).concat(holes),assigned=outer.map(()=>[]);
 for(const h of inner){let best=-1,size=Infinity;for(let i=0;i<outer.length;i++){const a=Math.abs(area35(outer[i]));if(a<size&&dentro32(h[0][0],h[0][1],outer[i])){best=i;size=a;}}if(best>=0)assigned[best].push(h);}
 const shapes=outer.map((p,i)=>{const shape=new T.Shape(p.map(q=>new T.Vector2(q[0],-q[1])));for(const h of assigned[i])shape.holes.push(new T.Path(h.map(q=>new T.Vector2(q[0],-q[1]))));return shape;});
 const g=new T.ShapeGeometry(shapes);g.rotateX(-Math.PI/2);g.translate(0,y,0);return g;
}

function incrocioSegni35(m,p,x,z,extra=0){
 // gocce49: il bordo dell'anello è raggio+2, la zebra può arrivare a 5 m da lì.
 return m.nodi.some(n=>n.tipo==='rotonda'&&Math.hypot(x-n.x,z-n.z)<(n.gocce49?n.raggio+7:n.raggio+8)+extra)||p.aree.some(n=>n.tipo==='incrocio'&&(dentro32(x,z,n.punti)||extra>0&&distanza32(x,z,[...n.punti,n.punti[0]])<extra));
}
export function filtraZebre35(m,p,zebre){
 const valide=[];
 const bivi=m.nodi.filter(n=>n.bivio68);
 const ramoDiBivio=(nodoId,stradaId)=>bivi.some(n=>n.id===nodoId
   ||n.bivio68.rotondaZebra===nodoId&&n.bivio68.ramo===stradaId);
 // Due zebre di j-est sono già fissate accanto alle canne ciclabili.
 const zebreConSottopasso=new Set(m.sottopassi51?.zebre.filter(z=>z.sottopasso51).map(z=>z.stradaId));
 const sostituita=(nodoId,stradaId)=>nodoId==='j-est'&&zebreConSottopasso.has(stradaId);
 const valida=b=>{
  if(sostituita(b.nodoId,b.stradaId)||ramoDiBivio(b.nodoId,b.stradaId))return false;
  if(!b.ospedale52&&incrocioSegni35(m,p,b.cx,b.cz,b.hl))return false;
  for(const u of [-b.hl,0,b.hl])for(const v of [-b.hw+.2,0,b.hw-.2])if(!p.contiene(b.cx+b.tx*u+b.px*v,b.cz+b.tz*u+b.pz*v))return false;
  for(const sign of [-1,1])for(const u of [-b.hl,0,b.hl])if(!p.sulMarciapiede(b.cx+b.tx*u+b.px*(b.hw+1)*sign,b.cz+b.tz*u+b.pz*(b.hw+1)*sign))return false;
  return !valide.some(v=>Math.hypot(v.cx-b.cx,v.cz-b.cz)<12);
 };
 for(const n of bivi){
  const {ramo,rotondaZebra}=n.bivio68;
  const s=m.strade.find(s=>s.id===ramo);
  const riferimento=rotondaZebra?m.nodi.find(r=>r.id===rotondaZebra):n;
  const L=lunghezzaVia(s.punti), begin=s.da===riferimento.id;
  const larg=s.larghezza, hl=1.5;
  const raccordi=raccordiValle52(n,m.strade.filter(v=>v.da===n.id||v.a===n.id));
  const bocca=Math.max(...raccordi.map(r=>r.tangenti[s.id]??0));
  let d=bocca+4;
  if(rotondaZebra){
   // Misura il distacco dal bordo dell'anello alla prima striscia, anche su un braccio curvo.
   const r=riferimento.raggio+2, dir=begin?1:-1;
   let a=r, b=r+15;
   for(let i=0;i<22;i++){
    d=(a+b)/2;
    const c=puntoVia(s.punti,begin?d:L-d);
    const x=c.x-hl*dir*c.fx,z=c.z-hl*dir*c.fz;
    const bordo=[-larg/2,larg/2].map(v=>[x-c.fz*v,z+c.fx*v]);
    if(distanza32(riferimento.x,riferimento.z,bordo)<r+5)a=d;
    else b=d;
   }
   d=(a+b)/2;
  }
  const sDist=begin?d:L-d, c=puntoVia(s.punti,sDist);
  valide.push({stradaId:s.id,nodoId:riferimento.id,tipo:riferimento.tipo,sDist,cx:c.x,cz:c.z,
   tx:c.fx,tz:c.fz,px:-c.fz,pz:c.fx,hw:larg/2,hl,larg,y:.152,dirVersoNodo:begin?-1:1,bivio68:true});
 }
 const valle=m.nodi.find(n=>n.id==='j-valle'), collina=m.strade.find(s=>s.id==='via-collina-o'&&s.a==='j-valle');
 if(valle&&collina){
  const rami=m.strade.filter(s=>s.da===valle.id||s.a===valle.id);
  const ciglio=Math.max(...raccordiValle52(valle,rami).map(r=>r.tangenti[collina.id]||0));
  const sDist=lunghezzaVia(collina.punti)-ciglio-4.5, c=puntoVia(collina.punti,sDist);
  const z={stradaId:collina.id,nodoId:valle.id,tipo:valle.tipo,sDist,cx:c.x,cz:c.z,
   tx:c.fx,tz:c.fz,px:-c.fz,pz:c.fx,hw:collina.larghezza/2,hl:1.5,larg:collina.larghezza,
   y:.152,dirVersoNodo:1,ospedale52:true};
  if(valida(z))valide.push(z);
 }
 for(const b of zebre)if(valida(b))valide.push(b);
 for(const n of m.nodi.filter(n=>n.tipo==='rotonda'||n.tipo==='incrocio'))for(const s of m.strade.filter(s=>s.da===n.id||s.a===n.id)){
  if(sostituita(n.id,s.id)||ramoDiBivio(n.id,s.id))continue;
  if(valide.some(b=>b.stradaId===s.id&&Math.hypot(b.cx-n.x,b.cz-n.z)<65))continue;
  const L=lunghezzaVia(s.punti),begin=s.da===n.id;
  // Sulla rotonda nuova la zebra parte a 5 m dall'anello (bordo = raggio+2, metà zebra 1,5).
  for(let d=(n.gocce49?n.raggio+8.5:n.tipo==='rotonda'?n.raggio+13:22);d<Math.min(L-12,65);d+=.5){
   const dist=begin?d:L-d,c=puntoVia(s.punti,dist),a=puntoVia(s.punti,dist-3.5),b=puntoVia(s.punti,dist+3.5);
   if(a.fx*b.fx+a.fz*b.fz<.985)continue;
   const z={stradaId:s.id,nodoId:n.id,tipo:n.tipo,sDist:dist,cx:c.x,cz:c.z,tx:c.fx,tz:c.fz,px:-c.fz,pz:c.fx,hw:s.larghezza/2,hl:1.5,larg:s.larghezza,y:.152,dirVersoNodo:begin?-1:1};
   if(valida(z)){valide.push(z);break;}
  }
 }
 zebre.splice(0,zebre.length,...valide);
}
const rettangolo35=(x,z,fx,fz,l,w)=>[[-l,-w],[l,-w],[l,w],[-l,w]].map(([u,v])=>[x+fx*u-fz*v,z+fz*u+fx*v]);
function sezioniGuida54(punti){
 const lato=offset35(punti,1), cum=[0];
 for(let i=1;i<punti.length;i++)cum.push(cum.at(-1)+Math.hypot(punti[i][0]-punti[i-1][0],punti[i][1]-punti[i-1][1]));
 return (d,off)=>{
  let i=1;
  while(i<cum.length-1&&d>cum[i])i++;
  const t=(d-cum[i-1])/(cum[i]-cum[i-1]);
  return punti[i-1].map((a,k)=>{
   const x=a+off*(lato[i-1][k]-a), b=punti[i][k], y=b+off*(lato[i][k]-b);
   return x+(y-x)*t;
  });
 };
}
export function sovrapposti35(a,b,eps=1e-6){
 for(const p of [a,b])for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],nx=q[1]-r[1],nz=r[0]-q[0],l=Math.hypot(nx,nz)||1;let alo=Infinity,ahi=-Infinity,blo=Infinity,bhi=-Infinity;
  for(const v of a){const t=(v[0]*nx+v[1]*nz)/l;alo=Math.min(alo,t);ahi=Math.max(ahi,t);}for(const v of b){const t=(v[0]*nx+v[1]*nz)/l;blo=Math.min(blo,t);bhi=Math.max(bhi,t);}if(Math.min(ahi,bhi)-Math.max(alo,blo)<=eps)return false;
 }return true;
}

// Gli avvicinamenti proseguono i margini locali e usano la mezzeria continua
// prima delle intersezioni e degli attraversamenti.
function marginiBivio68(s, nodi, raccordi, zebre, posa, fineGuida) {
 const L=lunghezzaVia(s.punti), sezione=sezioniGuida54(s.punti);
 const estremi=[nodi[0]?.id==='j-arco'?fineGuida:0,nodi[1]?.id==='j-arco'?L-fineGuida:L];
 const svolte=[[],[]], limiti=estremi.slice();
 const attraversamenti=zebre.filter(z=>z.stradaId===s.id);
 for (const [i,n] of nodi.entries()) {
  if (!n?.bivio68) continue;
  const bocca=[];
  for (const r of raccordi.get(n.id)) for (const [id,lato] of r.lati) {
   if (id!==s.id) continue;
   const d=r.tangenti[id];
   svolte[i].push([lato*(i===0?1:-1),d]);
   bocca.push(d);
  }
  limiti[i]=i===0?Math.max(...bocca):L-Math.max(...bocca);
 }
 const vertici=[0];
 for(let i=1;i<s.punti.length;i++){
  const a=s.punti[i-1],b=s.punti[i];
  vertici.push(vertici.at(-1)+Math.hypot(b[0]-a[0],b[1]-a[1]));
 }
 const varchi=attraversamenti.map(z=>[z.sDist-z.hl-.5,z.sDist+z.hl+.5]);
 const traccia=(a,b,off,w,tipo,centro=false)=>{
  if (b-a<.001) return;
  const svolgimento=[a,b,...vertici.filter(d=>d>a&&d<b)];
  for(let d=3;d<b;d+=3)if(d>a)svolgimento.push(d);
  for(const [x,y] of varchi)for(const d of [x-18,x,y,y+18])if(d>a&&d<b)svolgimento.push(d);
  if(centro)for(const d of [a+18,b-18])if(d>a&&d<b)svolgimento.push(d);
  svolgimento.sort((x,y)=>x-y);
  for(let i=1;i<svolgimento.length;i++){
   const u=svolgimento[i-1],v=svolgimento[i],d=(u+v)/2;
   if(v-u<.001||varchi.some(([x,y])=>d>x&&d<y))continue;
   const continua=(nodi[0]?.bivio68&&d-a<18)||(nodi[1]?.bivio68&&b-d<18)
     ||varchi.some(([x,y])=>Math.min(Math.abs(d-x),Math.abs(d-y))<18);
   if(centro&&!continua&&Math.floor(d/3)%2)continue;
   const pol=[sezione(u,off-w/2),sezione(v,off-w/2),sezione(v,off+w/2),sezione(u,off+w/2)];
   // Gli altri nodi conservano i loro intervalli di sicurezza per i segni.
   const locale=nodi[0]?.bivio68&&d<L-28||nodi[1]?.bivio68&&d>28;
   posa(pol,centro?(continua?'mezzeria-continua35':'mezzeria-tratteggiata35'):tipo,
    s.id,w,locale,true);
  }
 };
 for(const lato of [-1,1]){
  const a=svolte[0].find(([segno])=>segno===lato)?.[1]??estremi[0];
  const daFine=svolte[1].find(([segno])=>segno===lato)?.[1];
  const b=daFine==null?estremi[1]:L-daFine;
  traccia(a,b,lato*(s.larghezza/2-.2),.13,'margine35');
 }
 traccia(...limiti,0,.13,'mezzeria-continua35',true);
}

function contorniBivi68(piano, zone, zebre, posa) {
 const tagli = zebre.map(z=>rettangolo35(z.cx,z.cz,z.tx,z.tz,z.hl+.5,z.hw+2));
 for (const anello of piano.bordo) {
  // L'unione può lasciare due vertici numericamente coincidenti sul giunto
  // fra il raccordo e il nastro. Per l'offset sono un solo vertice.
  const bordo=anello.filter((q,i)=>{
   const a=anello[(i+anello.length-1)%anello.length];
   return Math.hypot(q[0]-a[0],q[1]-a[1])>1e-6;
  });
  const a=offset35(bordo,.135,true), b=offset35(bordo,.265,true);
  for (let i=0,j=bordo.length-1;i<bordo.length;j=i++) {
   const fascia=[a[j],a[i],b[i],b[j]];
   const vicine=zone.filter(z=>siToccano68(fascia,z));
   if (!vicine.length) continue;
   const pezzi=poligoni39.intersection([[fascia]],vicine.map(z=>[z]));
   const varchi=tagli.filter(z=>siToccano68(fascia,z));
   const visibili=varchi.length?poligoni39.difference(pezzi,...varchi.map(z=>[[z]])):pezzi;
   for(const [contorno] of visibili)posa(contorno.slice(0,-1),'margine35',null,.13,true,true);
  }
 }
}

function siToccano68(a,b) {
 return [0,1].every(k=>Math.min(...a.map(q=>q[k]))<=Math.max(...b.map(q=>q[k]))
   &&Math.max(...a.map(q=>q[k]))>=Math.min(...b.map(q=>q[k])));
}

export function segnaletica35(piano,m,p,zebre,arresti,soloRiferimenti=false){
 const linee=[],triangoli=[],frecce=[],segni=[],grid=new Map(),celle=4;
 const raccordi68=new Map(m.nodi.filter(n=>n.bivio68)
  .map(n=>[n.id,raccordiValle52(n,m.strade.filter(s=>s.da===n.id||s.a===n.id))]));
 const zone68=m.nodi.filter(n=>n.bivio68)
  .map(n=>rettangolo35(n.x,n.z,1,0,SEMILATO_SEGNI68,SEMILATO_SEGNI68));
 const pisteSuperficie=m.sottopassi51?.sede||m.piste32.map(v=>v.punti);
 const cellKeys=pol=>{const x0=Math.floor(Math.min(...pol.map(q=>q[0]))/celle),x1=Math.floor(Math.max(...pol.map(q=>q[0]))/celle),z0=Math.floor(Math.min(...pol.map(q=>q[1]))/celle),z1=Math.floor(Math.max(...pol.map(q=>q[1]))/celle),out=[];for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)out.push(x+','+z);return out;};
 const riserva=(pol,tipo,id,giunzione=false,tagliato=false)=>{
  if(pol.some(([x,z])=>(id!==null&&!p.contiene(x,z))||!giunzione&&incrocioSegni35(m,p,x,z,.3)))return false;
  if(!tagliato&&!['zebra','arresto'].includes(tipo)&&zebre.some(b=>pol.some(([x,z])=>Math.abs((x-b.cx)*b.tx+(z-b.cz)*b.tz)<b.hl+.5&&Math.abs((x-b.cx)*b.px+(z-b.cz)*b.pz)<b.hw+.2)))return false;
  if(!['zebra','arresto'].includes(tipo)&&pisteSuperficie.some(v=>pol.some(([x,z])=>distanza32(x,z,v)<1.55)))return false;
  const keys=cellKeys(pol),near=new Set(keys.flatMap(k=>grid.get(k)||[]));
  if([...near].some(s=>!(id===null&&s.tipo==='margine35')&&sovrapposti35(pol,s.punti)))return false;
  const rec={punti:pol,tipo,stradaId:id};segni.push(rec);for(const k of keys){if(!grid.has(k))grid.set(k,[]);grid.get(k).push(rec);}return true;
 };
 for(const b of zebre)riserva(rettangolo35(b.cx,b.cz,b.tx,b.tz,b.hl,b.hw-.3),'zebra',b.stradaId,true);
 for(let i=arresti.length-1;i>=0;i--){const s=arresti[i],fx=s.tx*s.dir,fz=s.tz*s.dir;
  // Arresti già disegnati dal blocco pagina: il loro inviluppo impedisce sovrapposizioni successive.
  const pol=s.punti35||rettangolo35(s.x,s.z,fx,fz,.19,s.larg/2);riserva(pol,'arresto',s.stradaId,true);
 }
 const linea=(a,b,w,tipo,id,giunzione=false)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l<.005)return false;
  const pol=rettangolo35((a.x+b.x)/2,(a.z+b.z)/2,dx/l,dz/l,l/2,w/2);if(!riserva(pol,tipo,id,giunzione))return false;
  linee.push({a,b,larghezza:w,tipo,stradaId:id,y:.207,punti35:pol});return true;
 };
 const posa68=(pol,tipo,id,w,giunzione,tagliato)=>{
  const zone=id!==null&&tipo==='margine35'?zone68.filter(z=>siToccano68(pol,z)):[];
  const parti=zone.length?poligoni39.difference([[pol]],...zone.map(z=>[[z]])).map(([a])=>a.slice(0,-1)):[pol];
  for(const parte of parti)if(riserva(parte,tipo,id,giunzione,tagliato))
   linee.push({larghezza:w,tipo,stradaId:id,y:.207,punti35:parte,curva49c:true});
 };
 contorniBivi68(p,zone68,zebre,posa68);
 // Compito 67: ogni posizione di attesa è riferita al bordo della vernice.
 const arrestiCorsia = [];
 const campione = new Float64Array(5);
 const strade = new Map(m.strade.map(s => [s.id, s]));
 for (const tr of p.rete.tratti) {
  const nodo = p.rete.nodi[tr.nodoA];
  if (tr.tipo !== 0 || !nodo || !['incrocio','rotonda'].includes(nodo.tipo)) continue;
  const semaforo = p.rete.incrociMap.get(nodo.id)?.semaforo;
  const rotonda = nodo.tipo === 'rotonda';
  const strada = strade.get(tr.stradaId);
  const L = lunghezzaVia(strada.punti);
  if (nodo.bivio68) {
   if (strada.id !== nodo.bivio68.ramo) continue;
   // Intersezione della corsia entrante con il ciglio rettilineo della via principale.
   const principale=strade.get(nodo.bivio68.asse[0]);
   const verso=principale.da===nodo.id?principale.punti[1]:principale.punti.at(-2);
   const dx=verso[0]-nodo.x,dz=verso[1]-nodo.z,l=Math.hypot(dx,dz);
   campionaTratto(tr,tr.lunghezza,campione);
   const [x,z,fx,fz]=campione;
   const versoAsse=(dx*fz-dz*fx)/l;
   const ciglio=-Math.sign(versoAsse)*principale.larghezza/2;
   const alCiglio=(ciglio-(dx*(z-nodo.z)-dz*(x-nodo.x))/l)/versoAsse;
   const denti=[-.99,0,.99].map(v=>[[-.04,v-.32],[-.04,v+.32],[-.48,v]]);
   const zebra68=zebre.find(z=>z.bivio68&&z.stradaId===strada.id);
   if(!nodo.bivio68.rotondaZebra&&zebra68){
    const d=zebra68.sDist-tr.senso*(zebra68.hl+3);
    const c=puntoVia(strada.punti,d,tr.senso*tr.offset32);
    const tx=c.fx*tr.senso,tz=c.fz*tr.senso;
    const pol=[[1,-.67],[1,.67],[-1.1,0]].map(([u,v])=>[c.x+tx*u-tz*v,c.z+tz*u+tx*v]);
    if(riserva(pol,'precedenza35',strada.id,true))triangoli.push({punti:pol,nodoId:nodo.id,stradaId:strada.id});
   }
   for(const dente of denti){
    const pol=dente.map(([u,v])=>{
     const offCiglio=(dx*fx+dz*fz)*v/l/versoAsse;
     const d=alCiglio+u-offCiglio;
     return [x+fx*d-fz*v,z+fz*d+fx*v];
    });
    if(riserva(pol,'precedenza35',strada.id,true))triangoli.push({punti:pol,nodoId:nodo.id,stradaId:strada.id});
   }
   arrestiCorsia.push({trattoId:tr.id,s:tr.lunghezza+alCiglio-.48});
   continue;
  }
  const zebra = arresti.filter(a => a.stradaId === strada.id && a.versoNodo && a.dir === tr.senso
    && (tr.senso === 1 ? L - a.sDist : a.sDist) < 65)
    .sort((a,b) => (b.sDist - a.sDist) * tr.senso)[0];
  if (zebra && !rotonda) {
   const fx = zebra.tx * zebra.dir, fz = zebra.tz * zebra.dir;
   const distanza = i => (tr.x[i]-zebra.x)*fx + (tr.z[i]-zebra.z)*fz + zebra.spessore/2;
   let i = tr.nPunti - 1;
   while (i > 0 && distanza(i - 1) >= 0) i--;
   const da = i > 0 ? distanza(i - 1) : 0, db = distanza(i);
   if (da < 0 && db >= 0) {
    const s = tr.s[i-1] + (tr.s[i]-tr.s[i-1]) * (-da)/(db-da);
    arrestiCorsia.push({trattoId:tr.id, s});
    continue;
   }
  }
  if (!rotonda && !semaforo && !p.rete.manovre.some(man => man.ingressoId === tr.id && man.cedeAMask)) continue;

  // Nelle rotonde il punto di attesa esistente precede il raccordo.
  // Negli incroci il bordo parte dalla posizione prudente già calcolata dal motore.
  const riferimento = rotonda ? tr.lunghezza + .6
    : Math.min(tr.lunghezza, (tr.sSicuroAuto ?? tr.lunghezza) + 3.6,
                             (tr.sSicuroBus ?? tr.lunghezza) + 7.4);
  const tipo = semaforo ? 'arresto' : 'precedenza35';
  for (let arretra = 0; arretra <= Math.min(12, riferimento - 2); arretra += .5) {
   const s = riferimento - arretra;
   const base = Math.min(s, tr.lunghezza);
   campionaTratto(tr, base, campione);
   const [cx,cz,fx,fz] = campione;
   const x = cx + (s-base)*fx, z = cz + (s-base)*fz;
   const pol = semaforo ? rettangolo35(x+.225*fx,z+.225*fz,fx,fz,.225,strada.larghezza/tr.corsiePerSenso/4-.13)
    : [[.9,-.32],[.9,.32],[0,0]].map(([u,v]) => [x+fx*u-fz*v,z+fz*u+fx*v]);
   if (!riserva(pol,tipo,strada.id,true)) continue;
   arrestiCorsia.push({trattoId:tr.id, s});
   if (semaforo) {
    linee.push({larghezza:.45,tipo:'arresto56',stradaId:strada.id,y:.207,punti35:pol,curva49c:true});
    arresti.push({x:x+.225*fx,z:z+.225*fz,tx:fx,tz:fz,dir:1,larg:strada.larghezza/tr.corsiePerSenso/2-.26,
     stradaId:strada.id,spessore:.45,punti35:pol,versoNodo:true,semaforo56:nodo.id});
   } else {
    triangoli.push({punti:pol,nodoId:nodo.id,stradaId:strada.id});
   }
   break;
  }
 }
 piano.arrestiCorsia = arrestiCorsia;
 // Una freccia per corsia in arrivo: si riserva l'intera impronta, non solo il centro.
 for(const t of p.rete.tratti.filter(t=>t.tipo===0)){
  const s=m.strade.find(s=>s.id===t.stradaId),node=p.rete.nodi[t.nodoA];if(!node||node.tipo==='curva')continue;
  const target=node.tipo==='rotonda'?node.raggio+20:30,L=lunghezzaVia(s.punti);
  const deltaPossibili=[0,...Array.from({length:22},(_,i)=>[i+1,-i-1]).flat()];
  for(const delta of deltaPossibili){
   const fromStart=t.senso===1?L-target-delta:target+delta;
   if(fromStart<9||fromStart>L-9)continue;
   const off=t.offset32||2;
   const c=puntoVia(s.punti,fromStart,t.senso*off),fx=c.fx*t.senso,fz=c.fz*t.senso;
   const pol=rettangolo35(c.x,c.z,fx,fz,1.9,.8);
   if(!riserva(pol,'freccia35',s.id))continue;
   const dirs=node.tipo==='rotonda'?[0]:[...new Set(p.rete.tratti.filter(v=>v.tipo===1&&v.ingressoId===t.id).map(v=>v.freccia))];
   frecce.push({trattoId:t.id,x:c.x,z:c.z,fx,fz,direzioni:dirs.length===1?dirs:[0],punti35:pol});break;
  }
 }
 if(!soloRiferimenti)for(const s of m.strade){const L=lunghezzaVia(s.punti),nA=m.nodi.find(n=>n.id===s.da),nB=m.nodi.find(n=>n.id===s.a);
  const vicinaAlNodo=d=>Math.min(nA?.tipo==='curva'?Infinity:d,nB?.tipo==='curva'?Infinity:L-d)<45;
  const nodoGuida=[nA,nB].find(n=>n?.id==='j-arco');
  let fineGuida=0;
  if(nodoGuida){
   const punti=nodoGuida===nA?s.punti:s.punti.slice().reverse();
   const inizio=18;
   fineGuida=Math.min(L,s.id==='viale-ovest-3'?27:32);
   const fase=(d,a,b)=>Math.max(0,Math.min(1,(d-a)/(b-a)));
   const semiIsola=d=>.875*(1-fase(d,23,29));
   const sezione=sezioniGuida54(punti);
   for(let d=inizio;d<fineGuida;d+=.5){
    const e=Math.min(d+.5,fineGuida),centro=(d+e)/2;
    for(const lato of [-1,1]){
     const traccia=(base,tipo,w,oltre=base)=>{
      const off=u=>semiIsola(u)+base+(oltre-base)*fase(u,fineGuida-3,fineGuida);
      const a=lato*off(d),b=lato*off(e);
      const pol=[sezione(d,a-w/2),sezione(e,b-w/2),sezione(e,b+w/2),sezione(d,a+w/2)];
      if(riserva(pol,tipo,s.id,true))linee.push({larghezza:w,tipo,stradaId:s.id,y:.207,punti35:pol,curva49c:true});
     };
     traccia(s.corsie>=4?6.8:3.4,'margine35',.1,s.larghezza/2-.35);
     if(s.corsie>=4)traccia(3.4,'corsia35',.12,3.75);
     if(semiIsola(centro)>.06||lato===1)traccia(0,'mezzeria-continua35',.12);
    }
   }
  }
  if(nA?.bivio68||nB?.bivio68){
   marginiBivio68(s,[nA,nB],raccordi68,zebre,posa68,fineGuida);
   continue;
  }
  if(s.curva49c){
   // Ogni segmento condivide la sezione con il successivo. Al giunto tra le due vie
   // si usa lo stesso vertice a bisettrice del cordolo, anche per i margini.
   for(const off of [-s.larghezza/2+.35,0,s.larghezza/2-.35]){
    const basso=nastroStrada35(m,s,-2*(off-.06));
    const alto=nastroStrada35(m,s,-2*(off+.06));
    let acc=0;
    for(let i=1;i<s.punti.length;i++){
     const a=s.punti[i-1],b=s.punti[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
     const passi=Math.ceil(l/.5);
     const interpola=(p,t)=>p[i-1].map((v,k)=>v+(p[i][k]-v)*t);
     for(let j=0;j<passi;j++){
      const u=j/passi,v=(j+1)/passi,d=acc+l*(u+v)/2;
      const continua=(s.curva49c.daNodo?d:L-d)<=s.curva49c.continua||vicinaAlNodo(d);
      if(off===0&&!continua&&Math.floor(d/3)%2!==0)continue;
      const tipo=off!==0?'margine35':continua?'mezzeria-continua35':'mezzeria-tratteggiata35';
      const pol=[interpola(basso,u),interpola(basso,v),interpola(alto,v),interpola(alto,u)];
      if(riserva(pol,tipo,s.id))linee.push({larghezza:.12,tipo,stradaId:s.id,y:.207,punti35:pol,curva49c:true});
     }
     acc+=l;
    }
   }
   continue;
  }
  const zebraOspedale=zebre.find(z=>z.ospedale52&&z.stradaId===s.id);
  if(zebraOspedale){
   // La mezzeria raggiunge ogni arresto sul lato esterno dell'attraversamento.
   for(const dir of [-1,1]){
    const arrivo=zebraOspedale.sDist+dir*(zebraOspedale.hl+1.725+.225);
    for(let d=0;d<12;d+=.5)
     linea(puntoVia(s.punti,arrivo+dir*d),puntoVia(s.punti,arrivo+dir*(d+.5)),.16,'mezzeria-continua35',s.id,true);
   }
  }
  const separatore=s.corsie>=4?(s.offsetCorsie32[0]+s.offsetCorsie32[1])/2:0;
  for(let d=.5;d<L-.5;d+=.5){const close=vicinaAlNodo(d);
   if(nodoGuida&&(nodoGuida===nA?d:L-d)<fineGuida+.25)continue;
   const offsets=[[-s.larghezza/2+.35,'margine35'],[s.larghezza/2-.35,'margine35']];
   if(close||Math.floor(d/3)%2===0)offsets.push([0,close?'mezzeria-continua35':'mezzeria-tratteggiata35']);
   if(s.corsie>=4&&Math.floor(d/3)%2===0)offsets.push([-separatore,'corsia35'],[separatore,'corsia35']);
   for(const [off,tipo] of offsets)linea(puntoVia(s.punti,d-.25,off),puntoVia(s.punti,d+.25,off),off===0?.16:.1,tipo,s.id);
  }
 }
 piano.linee=linee;piano.frecce=frecce;piano.bici=[];piano.triangoli35=triangoli;piano.segni35=segni;piano.arresti=arresti;
 // Le targhe e le precedenze verticali restano negli stessi buffer del compito 09.
 piano.segnali=piano.segnali.filter(s=>s.tipo!=='semaforo'||!m.nodi.some(n=>n.tipo==='rotonda'&&Math.hypot(s.x-n.x,s.z-n.z)<n.raggio+32));
 p.segnaletica=piano;
 return piano;
}
export function improntaArresto35(s){return rettangolo35(s.x,s.z,s.tx*s.dir,s.tz*s.dir,.19,s.larg/2);}
export function validaArresto35(p,s){return improntaArresto35(s).every(([x,z])=>p.contiene(x,z));}
