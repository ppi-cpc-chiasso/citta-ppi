// --- citta-nuova-39 mappa-import inizio ---
import {preparaMappa39} from './viabilita39.js';
import poligoni39 from './poligoni39.js';
// --- citta-nuova-39 mappa-import fine ---
// Compito 35: una sola planimetria per strade, cordoli, segni e controlli. Metri x/z.
// Gli inviluppi dei veicoli sono controlli, mai tasselli di asfalto.
import {cerchio32,bocca32,dentro32,distanza32,sezione32} from './viabilita32.js';
import {puntoVia,lunghezzaVia} from './segnaletica.js';
import {pianoSegnaletica56} from './segnaletica56.js';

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
 const R=8, raccordi=[];
 for(const [i,a] of lati.entries()){
  const b=lati[(i+1)%lati.length], delta=(b.a-a.a+2*Math.PI)%(2*Math.PI);
  if(delta>=Math.PI){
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
  const arco=Array.from({length:17},(_,j)=>{
   const ang=a.a-Math.PI/2-(Math.PI-delta)*j/16;
   return [cx+R*Math.cos(ang),cz+R*Math.sin(ang)];
  });
  const punti=[[vertice[0]-.05*(a.x+b.x),vertice[1]-.05*(a.z+b.z)],...arco];
  raccordi.push({punti, tangenti:{
   [a.id]:d+t,[b.id]:(b.w*Math.cos(delta)+a.w)/Math.sin(delta)+t
  }});
 }
 return raccordi;
}
export function svoltaBusEst52(t,rete){
 const ingresso=rete.tratti[t.ingressoId], uscita=rete.tratti[t.uscitaId];
 // Linea 1 dal lungolago alla corsia esterna del viale.
 return ingresso?.stradaId==='ll-3'&&uscita?.stradaId==='viale-est-1'
   && uscita.indiceCorsia===uscita.corsiePerSenso-1;
}
function corsieEst52(n,rete){
 const fasce=[];
 for(const t of rete.tratti.filter(t=>t.tipo===1&&t.nodoId===n.id)){
  let prima;
  const bus=svoltaBusEst52(t,rete);
  const passo=bus?1:Math.max(1,Math.floor(t.nPunti/28));
  for(let i=0;;i=Math.min(i+passo,t.nPunti-1)){
   const sezione=sezione32([t.x[i],t.z[i],t.tx[i],t.tz[i]],bus?6.15:.5,bus?1.75:2);
   if(prima)fasce.push(convesso35([...prima,...sezione]));
   if(i===t.nPunti-1)break;
   prima=sezione;
  }
 }
 return unione35(fasce,true).filter(p=>area35(p)>0);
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
   add(cerchio32(n.x,n.z,bordo,128),n.id,'rotonda');marciapiedi.push(cerchio32(n.x,n.z,bordo+2.6,128));
// --- citta-nuova-42 raggio-dopo fine ---
// --- citta-nuova-42b isole-prima inizio ---
/*
// --- citta-nuova-42b isole-prima fine ---
   isole.push({id:n.id,x:n.x,z:n.z,r:ri,punti:cerchio32(n.x,n.z,ri,128)});
// --- citta-nuova-42b isole-dopo inizio ---
*/
   // L'anello di marcia resta alla stessa quota e sullo stesso asse.
   const rIsola=n.id==='j-arco'?n.raggio-6:n.mini35?5:n.id==='x-diag'?20:ri;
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
   for(const s of m.strade)if(s.da===n.id||s.a===n.id){
     const b=bocca32(n,s,bordo,0,true);
     bocche.push(b);add(b.punti,n.id,'bocca');
     marciapiedi.push(bocca32(n,s,bordo+2.6,2.6,true).punti);
   }
// --- citta-nuova-42 bocche-dopo fine ---
   aree.push({id:n.id,x:n.x,z:n.z,r:r+16,tipo:'rotonda'});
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
     // Il convesso dei bracci era la macchia: l'asfalto resta solo sulle corsie spazzate.
     if(n.id==='j-est'||n.id==='j-valle'){
       const rami=m.strade.filter(s=>s.da===n.id||s.a===n.id);
       const raccordi=n.id==='j-est'?corsieEst52(n,rete):raccordiValle52(n,rami).map(r=>r.punti);
       for(const fascia of raccordi){
         const p=area35(fascia)>0?fascia:fascia.slice().reverse();
         add(p,n.id,'incrocio');
       }
       // Conserva il sedime pedonale negli spazi liberati fra i rami.
       marciapiedi.push(offset35(p,-2.4,true));
       if(n.id==='j-est')for(const id of ['viale-est-1','ll-4']){
         const via=rami.find(s=>s.id===id), inizio=id==='ll-4'?18:20;
         isole.push(isolaRamo52(n,via,inizio,inizio+5,1));
       }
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
 const mem38=arguments[2],f=mem38?{asfalto:mem38.fonti,bocche:mem38.bocche,isole:mem38.isole,aree:mem38.aree}:fontiSuperfici35(m,rete),bordo=mem38?.bordo||unione35(f.asfalto.map(p=>p.punti),m.viabilita39),mar=mem38?.mar||unione35(f.marciapiedi,m.viabilita39);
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
 const holesBB=holes.map(p=>({punti:p,...bb(p)}));
 const contiene=(x,z,pad=0)=>{
  if(holesBB.some(h=>x>=h.x0&&x<=h.x1&&z>=h.z0&&z<=h.z1&&dentro32(x,z,h.punti)))return false;
  const arr=pad>0?[...new Set([-1,0,1].flatMap(dx=>[-1,0,1].flatMap(dz=>grid.get((Math.floor(x/cell)+dx)+','+(Math.floor(z/cell)+dz))||[])))]:grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
  return arr.some(p=>x>=p.x0-pad&&x<=p.x1+pad&&z>=p.z0-pad&&z<=p.z1+pad&&(dentro32(x,z,p.punti)||pad>0&&distanza32(x,z,[...p.punti,p.punti[0]])<=pad));
 };
 const sulMarciapiede=(x,z)=>!contiene(x,z)&&mar.some(p=>area35(p)>0&&dentro32(x,z,p))&&!mar.some(p=>area35(p)<0&&dentro32(x,z,p));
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
 const valida=b=>{
  if(!b.ospedale52&&incrocioSegni35(m,p,b.cx,b.cz,b.hl))return false;
  for(const u of [-b.hl,0,b.hl])for(const v of [-b.hw+.2,0,b.hw-.2])if(!p.contiene(b.cx+b.tx*u+b.px*v,b.cz+b.tz*u+b.pz*v))return false;
  for(const sign of [-1,1])for(const u of [-b.hl,0,b.hl])if(!p.sulMarciapiede(b.cx+b.tx*u+b.px*(b.hw+1)*sign,b.cz+b.tz*u+b.pz*(b.hw+1)*sign))return false;
  return !valide.some(v=>Math.hypot(v.cx-b.cx,v.cz-b.cz)<12);
 };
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
const raccordoEst54=19;
const semiIsolaEst54=d=>Math.max(0,Math.min(1,(d-18)/3,(30-d)/5));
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
export function segnaletica35(piano,m,p,zebre,arresti){
 const linee=[],triangoli=[],frecce=[],segni=[],grid=new Map(),celle=4;
 const pisteSuperficie=m.sottopassi51?.sede||m.piste32.map(v=>v.punti);
 const cellKeys=pol=>{const x0=Math.floor(Math.min(...pol.map(q=>q[0]))/celle),x1=Math.floor(Math.max(...pol.map(q=>q[0]))/celle),z0=Math.floor(Math.min(...pol.map(q=>q[1]))/celle),z1=Math.floor(Math.max(...pol.map(q=>q[1]))/celle),out=[];for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)out.push(x+','+z);return out;};
 const riserva=(pol,tipo,id,giunzione=false)=>{
  if(pol.some(([x,z])=>!p.contiene(x,z)||!giunzione&&incrocioSegni35(m,p,x,z,.3)))return false;
  if(!['zebra','arresto'].includes(tipo)&&zebre.some(b=>pol.some(([x,z])=>Math.abs((x-b.cx)*b.tx+(z-b.cz)*b.tz)<b.hl+.5&&Math.abs((x-b.cx)*b.px+(z-b.cz)*b.pz)<b.hw+.2)))return false;
  if(!['zebra','arresto'].includes(tipo)&&pisteSuperficie.some(v=>pol.some(([x,z])=>distanza32(x,z,v)<1.55)))return false;
  const keys=cellKeys(pol),near=new Set(keys.flatMap(k=>grid.get(k)||[]));if([...near].some(s=>sovrapposti35(pol,s.punti)))return false;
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
 // Ogni braccio ha denti triangolari bianchi, rivolti verso chi arriva.
 for(const n of m.nodi.filter(n=>n.tipo==='rotonda'))for(const s of m.strade.filter(s=>s.da===n.id||s.a===n.id)){
  const pts=s.da===n.id?s.punti:s.punti.slice().reverse(),hw=s.larghezza/2;
  const arco=n.id==='j-arco';
  for(let off=arco?1.45:.65;off<hw-.35;off+=arco?1.1:1.05){
   // La base di ogni dente è tangente al cerchio e la punta è rivolta a chi arriva.
   const c=puntoVia(pts,n.raggio+8.5);
   const pol=arco?(()=>{
    const asse=Math.atan2(pts[1][1]-n.z,pts[1][0]-n.x);
    const r=n.raggio+.12, a=asse-Math.asin(off/r);
    const x=n.x+r*Math.cos(a),z=n.z+r*Math.sin(a);
    return [[x-.32*Math.sin(a),z+.32*Math.cos(a)],
            [x+.32*Math.sin(a),z-.32*Math.cos(a)],
            [x+.85*Math.cos(a),z+.85*Math.sin(a)]];
   })():[[-.45,off-.32],[-.45,off+.32],[.45,off]].map(([u,v])=>[c.x+c.fx*u+c.fz*v,c.z+c.fz*u-c.fx*v]);
   if(riserva(pol,'precedenza35',s.id,true))triangoli.push({punti:pol,nodoId:n.id,stradaId:s.id});}
 }
 // --- citta-nuova-56 precedenza-incroci inizio ---
 // Incroci senza semaforo: denti di precedenza (modulo segnaletica56 di Gemini) sui rami secondari.
 if(!globalThis.__SENZA56){
  const conSemaforo56=new Set(['j-est','j-est-n','j-valle','j-cres','j-tasca']); // stessi nodi di motore.js (semafori-citta)
  const incroci56=m.nodi.filter(n=>n.tipo==='incrocio'&&!conSemaforo56.has(n.id)).map(n=>{
   const strade=m.strade.filter(s=>s.da===n.id||s.a===n.id);
   const rami=strade.map(s=>{const pts=s.da===n.id?s.punti:s.punti.slice().reverse(),altre=strade.filter(o=>o!==s);
    const larghe=altre.length?Math.max(...altre.map(o=>o.larghezza/2)):4;
    // Bocca: oltre la zebra del ramo, altrimenti appena fuori dalla carreggiata trasversale.
    const zb=zebre.filter(z=>z.stradaId===s.id&&Math.hypot(z.cx-n.x,z.cz-n.z)<larghe+12).map(z=>Math.hypot(z.cx-n.x,z.cz-n.z)+Math.max(z.hl,z.hw)+.4);
    const d0=Math.max(larghe+1,...zb),b=puntoVia(pts,d0);
    return {strada:s.id,bx:b.x,bz:b.z,dx:b.fx,dz:b.fz,larghezza:s.larghezza,corsiePerSenso:1,zebra:false,lunghezza:lunghezzaVia(pts)-d0};});
   for(const r of rami)r.principale=rami.some(o=>o!==r&&r.dx*o.dx+r.dz*o.dz<-.8);
   return {id:n.id,x:n.x,z:n.z,semaforo:false,rami};});
  const piano56=pianoSegnaletica56(incroci56);
  for(const t of piano56.triangoli){const c=Math.cos(t.ang),sn=Math.sin(t.ang),w=(lx,lz)=>[t.x+lx*c+lz*sn,t.z-lx*sn+lz*c];
   // Stessa misura dei denti delle rotonde (0,64 × 0,9 m), punta verso chi arriva.
   const pol=[w(-.32,-.45),w(.32,-.45),w(0,.45)]; // stesso verso dei denti delle rotonde (faccia verso l'alto)
   const n=incroci56.find(i=>i.rami.some(r=>Math.hypot(r.bx-t.x,r.bz-t.z)<10));
   if(riserva(pol,'precedenza35',n?.rami.find(r=>Math.hypot(r.bx-t.x,r.bz-t.z)<10)?.strada,true))triangoli.push({punti:pol,nodoId:n?.id,stradaId:null,incrocio56:true});}
  globalThis.__PIANO_SEGN56=piano56;
  // Linee d'arresto (0,45 m) sui rami con semaforo che non ne hanno già una dalla zebra:
  // entrano in `arresti`, così collegaArresti32 ferma le auto proprio sulla striscia.
  const rami56=[],d056=(strade,s)=>{const altre=strade.filter(o=>o!==s);return (altre.length?Math.max(...altre.map(o=>o.larghezza/2)):4)+1;};
  for(const n of m.nodi.filter(n=>conSemaforo56.has(n.id))){const strade=m.strade.filter(s=>s.da===n.id||s.a===n.id);
   for(const s of strade){const pts=s.da===n.id?s.punti:s.punti.slice().reverse(),altre=strade.filter(o=>o!==s);
    if(arresti.some(a=>a.stradaId===s.id&&a.versoNodo===true&&a.tx*a.dir*(n.x-a.x)+a.tz*a.dir*(n.z-a.z)>0&&Math.hypot(a.x-n.x,a.z-n.z)<52))continue; // c'è già la linea della zebra prima dell'incrocio: niente doppioni
    const larghe=altre.length?Math.max(...altre.map(o=>o.larghezza/2)):4;
    rami56.push({n,s,pts,d0:larghe+1});}}
  for(const {n,s,pts,d0} of rami56){const hw=s.larghezza/2;
   for(let extra=0;extra<=8;extra+=.5){const d=d0+1.5+extra,c=puntoVia(pts,d);
    // Asse -> ciglio destro di chi arriva (verso il nodo la destra è (fz,-fx) rispetto alla direzione uscente).
    const rx=c.fz,rz=-c.fx,mid={x:c.x+rx*hw/2,z:c.z+rz*hw/2};
    const pol=rettangolo35(mid.x,mid.z,rx,rz,hw/2-.05,.225);
    if(!riserva(pol,'arresto',s.id,true))continue;
    const dir=1,fx=-c.fx,fz=-c.fz; // tx*dir punta verso il nodo
    linee.push({larghezza:.45,tipo:'arresto56',stradaId:s.id,y:.207,punti35:pol,curva49c:true});
    arresti.push({x:mid.x,z:mid.z,tx:fx,tz:fz,dir,larg:hw,stradaId:s.id,spessore:.45,punti35:pol,versoNodo:true,semaforo56:n.id});
    break;}
   if(!arresti.some(a=>a.semaforo56===n.id&&a.stradaId===s.id))console.warn('Segnaletica 56: linea d\'arresto non posata',n.id,s.id);
  }
 }
 // --- citta-nuova-56 precedenza-incroci fine ---
 // Una freccia per corsia in arrivo: si riserva l'intera impronta, non solo il centro.
 for(const t of p.rete.tratti.filter(t=>t.tipo===0)){
  const s=m.strade.find(s=>s.id===t.stradaId),node=p.rete.nodi[t.nodoA];if(!node||node.tipo==='curva')continue;
  // Sul viale curvo le frecce precedono di cinque metri l'apertura del ciglio.
  const confluenza=node.id==='j-est'&&s.id==='viale-est-1';
  const target=confluenza?raccordoEst54+5:node.tipo==='rotonda'?node.raggio+20:30,L=lunghezzaVia(s.punti);
  const deltaPossibili=confluenza?[0,1,-1]:[0,...Array.from({length:22},(_,i)=>[i+1,-i-1]).flat()];
  for(const delta of deltaPossibili){
   const fromStart=t.senso===1?L-target-delta:target+delta;
   if(fromStart<9||fromStart>L-9)continue;
   const off=confluenza?semiIsolaEst54(target+delta)+3.4*(t.indiceCorsia+.5):t.offset32||2;
   const c=puntoVia(s.punti,fromStart,t.senso*off),fx=c.fx*t.senso,fz=c.fz*t.senso;
   const pol=rettangolo35(c.x,c.z,fx,fz,1.9,confluenza?1.35:.8);
   if(!riserva(pol,'freccia35',s.id,confluenza))continue;
   const dirs=node.tipo==='rotonda'?[0]:[...new Set(p.rete.tratti.filter(v=>v.tipo===1&&v.ingressoId===t.id).map(v=>v.freccia))];
   frecce.push({trattoId:t.id,x:c.x,z:c.z,fx,fz,direzioni:confluenza?dirs.sort((a,b)=>a-b):dirs.length===1?dirs:[0],punti35:pol});break;
  }
 }
 for(const s of m.strade){const L=lunghezzaVia(s.punti),nA=m.nodi.find(n=>n.id===s.da),nB=m.nodi.find(n=>n.id===s.a);
  const vicinaAlNodo=d=>Math.min(nA?.tipo==='curva'?Infinity:d,nB?.tipo==='curva'?Infinity:L-d)<45;
  const nodoGuida=[nA,nB].find(n=>n?.id==='j-arco'||n?.id==='j-est');
  let fineGuida=0;
  if(nodoGuida){
   const diretta=nodoGuida===nA, punti=diretta?s.punti:s.punti.slice().reverse();
   const arco=nodoGuida.id==='j-arco', ramoDestro=s.id==='ll-4';
   const inizio=arco?18:s.id==='viale-est-1'?raccordoEst54:16;
   fineGuida=Math.min(L,arco?(s.id==='viale-ovest-3'?27:32):ramoDestro?56:45);
   const fase=(d,a,b)=>Math.max(0,Math.min(1,(d-a)/(b-a)));
   const semiIsola=d=>arco ? .875*(1-fase(d,23,29)):
    s.id==='viale-est-1'?semiIsolaEst54(d):
    ramoDestro?fase(d,17,19)*(1-fase(d,23,25)):0;
   const sezione=sezioniGuida54(punti), corsia=ramoDestro?3.3:3.4;
   // Ogni intervallo comprende zebra, arresti e 1,75 m oltre le facce esterne.
   const vuoti=ramoDestro?zebre.filter(z=>z.stradaId===s.id&&z.stopLinee?.length===2).map(z=>{
    const stop=z.stopLinee.map(a=>a.sDist);
    return [Math.min(...stop)-1.975,Math.max(...stop)+1.975];
   }):[];
   const dopoZebre=vuoti.length?Math.max(...vuoti.map(v=>v[1])):Infinity;
   const sezioni=[inizio,fineGuida,...vuoti.flat(),dopoZebre+2.5];
   for(let d=inizio+.5;d<fineGuida;d+=.5)sezioni.push(d);
   const tagli=[...new Set(sezioni.filter(d=>d>=inizio&&d<=fineGuida))].sort((a,b)=>a-b);
   for(let i=1;i<tagli.length;i++){
    const d=tagli[i-1],e=tagli[i],centro=(d+e)/2;
    const pausa=vuoti.some(([a,b])=>centro>a&&centro<b)||centro>dopoZebre+2.5;
    for(const lato of [-1,1]){
     const traccia=(base,tipo,w,oltre=base)=>{
      const off=u=>semiIsola(u)+base+(oltre-base)*fase(u,fineGuida-3,fineGuida);
      const a=lato*off(d),b=lato*off(e);
      const pol=[sezione(d,a-w/2),sezione(e,b-w/2),sezione(e,b+w/2),sezione(d,a+w/2)];
      if(riserva(pol,tipo,s.id,true))linee.push({larghezza:w,tipo,stradaId:s.id,y:.207,punti35:pol,curva49c:true});
     };
     traccia(s.corsie>=4?corsia*2:corsia,'margine35',.1,s.larghezza/2-.35);
     if(pausa)continue;
     if(s.corsie>=4)traccia(corsia,'corsia35',.12,3.75);
     if(semiIsola(centro)>.06||lato===1)traccia(0,centro>=dopoZebre?'mezzeria-tratteggiata35':'mezzeria-continua35',.12);
    }
   }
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
  for(let d=.5;d<L-.5;d+=.5){const close=vicinaAlNodo(d);
   if(nodoGuida&&(nodoGuida===nA?d:L-d)<fineGuida+.25)continue;
   const offsets=[[-s.larghezza/2+.35,'margine35'],[s.larghezza/2-.35,'margine35']];
   if(close||Math.floor(d/3)%2===0)offsets.push([0,close?'mezzeria-continua35':'mezzeria-tratteggiata35']);
   if(s.corsie>=4&&Math.floor(d/3)%2===0)offsets.push([-3.75,'corsia35'],[3.75,'corsia35']);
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
