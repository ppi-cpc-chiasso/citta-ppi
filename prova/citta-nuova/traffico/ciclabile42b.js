// --- citta-nuova-42b ciclabile inizio ---
import {puntoVia} from './segnaletica.js';
import {area35,geometria35,nastro35} from './viabilita35.js';
import clip from './poligoni39.js';

export const larghezzaPista42b=2.6;
const distanzaZebra=3.1;
const hlZebra=1.5;

function scarto(c,u,v){
  return [c.cx+c.tx*u+c.px*v,c.cz+c.tz*u+c.pz*v];
}
function rettangolo(c,u0,u1,v0,v1){
  return [scarto(c,u0,v0),scarto(c,u1,v0),scarto(c,u1,v1),scarto(c,u0,v1)];
}

export function varchiCordolo42b(m){
  return (m.attraversamenti42b||[]).flatMap(c=>{
    const lato=c.hw+.8;
    const spostamento=c.versoZebra*distanzaZebra;
    const intervalli=[[0,larghezzaPista42b/2],[spostamento,hlZebra]];
    return intervalli.map(([u,w])=>[rettangolo(c,u-w-.08,u+w+.08,-lato,lato)]);
  });
}

function via42b(pts){
  // Raccordo quadratico locale. Gli estremi dei rettilinei di attraversamento
  // restano fermi e la curva si esaurisce prima del bordo della strada.
  const out=[pts[0]];
  for(let i=1;i<pts.length-1;i++){
    const a=pts[i-1],b=pts[i],c=pts[i+1];
    const l=Math.hypot(a[0]-b[0],a[1]-b[1]),r=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const d=Math.min(3,l*.26,r*.26);
    const u=b.map((x,j)=>x+(a[j]-x)*d/l),v=b.map((x,j)=>x+(c[j]-x)*d/r);
    for(let k=0;k<=4;k++){
      const t=k/4,s=1-t;
      out.push(b.map((x,j)=>s*s*u[j]+2*s*t*x+t*t*v[j]));
    }
  }
  return [...out,pts.at(-1)];
}

export function deviaPiste42b(m){
  const attraversamento=(id,sDist,versoZebra)=>{
    const strada=m.strade.find(s=>s.id===id);
    const {x,z,fx,fz}=puntoVia(strada.punti,sDist);
    return {stradaId:id,sDist,cx:x,cz:z,tx:fx,tz:fz,px:-fz,pz:fx,hw:strada.larghezza/2,versoZebra};
  };
  const o=attraversamento('penisola-ovest',32,1);
  const e=attraversamento('penisola-est',34.5,1);
  const r=attraversamento('ll-4',43,1);
  const ovest=scarto(o,0,8),internoO=scarto(o,0,-8);
  const internoE=scarto(e,0,8),est=scarto(e,0,-8);
  const sopra=scarto(r,0,8),sotto=scarto(r,0,-8);
  const innestoO=[-177,157],innestoE=[177,160.7];
  const main=m.piste32[0].punti;
  const continua=main.filter(p=>p[0]>-169&&p[0]<152);
  const vie=[
    {id:'lago',punti:[
      ...via42b([main[0],[-327,93],[-310,113],[-291,128],[-272,141],[-252,154],[-241,156],[-207,156],ovest]),
      ...via42b([internoO,innestoO,...continua, [163,156],innestoE,internoE]),
      ...via42b([est,[201,157],[212,150],[218,145],sopra]),
      ...via42b([sotto,[218,117],[229,118],[244,122],[257,121],[270,123],[282,126],...main.filter(p=>p[0]>=286)])
    ]},
    {id:'penisola-0',punti:via42b([innestoO,[-175.5,163.5],[-181,174],[-187,185],[-188,191],[-186,196],[-181,197],[-160,197],[-150,199],[-140,205],[-133,217],[-134,230],[-135,236],[-132,241]])},
    {id:'penisola-1',punti:via42b([innestoE,[176,169],[181,177],[187,188],[188,192],[186,196],[181,197],[160,197],[150,199],[140,205],[133,217],[134,230],[135,236],[132,241]])}
  ];
  for(const v of vie)v.arrivi=v===vie[0]?[v.punti[0],v.punti.at(-1)]:[v.punti.at(-1)];
  // Le diramazioni condividono un vertice con la dorsale, anche dopo la deserializzazione.
  for(const v of vie.slice(1)){
    const p=v.punti[0],dorsale=vie[0].punti;
    let i=dorsale.findIndex(q=>q[0]===p[0]&&q[1]===p[1]);
    if(i<0)i=dorsale.reduce((k,q,j)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(dorsale[k][0]-p[0],dorsale[k][1]-p[1])?j:k,0);
    v.punti[0]=dorsale[i];
  }
  m.piste32=vie;
  m.lungolago.pistaBici=vie[0].punti;
  m.lungolago.pistaBiciPenisole=vie.slice(1).map(v=>v.punti);
  m.attraversamenti42b=[o,e,r];
}

export function affiancaZebre42b(m,zebre){
  for(const c of m.attraversamenti42b||[]){
    const s=m.strade.find(s=>s.id===c.stradaId);
    const sDist=c.sDist+c.versoZebra*distanzaZebra;
    const [cx,cz]=scarto(c,c.versoZebra*distanzaZebra,0);
    const vicine=zebre.filter(z=>z.stradaId===s.id&&Math.hypot(z.cx-cx,z.cz-cz)<12);
    for(const z of vicine)zebre.splice(zebre.indexOf(z),1);
    zebre.push({...c,cx,cz,sDist,nodoId:s.da,tipo:'incrocio',larg:s.larghezza,hl:hlZebra,y:.152,dirVersoNodo:0,bici42b:c.versoZebra});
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
  const nastri=m.piste32.map(v=>[nastro35(v.punti,larghezzaPista42b)]);
  aggiungi(clip.difference(clip.union(...nastri),asfalto),.130,red);
  // Il centro tratteggiato appartiene alla sola sede propria.
  const mezzerie=m.piste32.flatMap(v=>v.punti.slice(1).flatMap((b,i)=>{
    const a=v.punti[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return l<3?[]:Array.from({length:Math.floor(l/3)},(_,j)=>{
      const p=d=>a.map((x,k)=>x+(b[k]-x)*d/l);
      return [nastro35([p(3*j+.45),p(3*j+1.9)],.11)];
    });
  }));
  aggiungi(clip.difference(mezzerie,asfalto),.133,white);
  for(const c of m.attraversamenti42b){
    const h=larghezzaPista42b/2,d=c.hw+.75;
    aggiungi(clip.intersection([rettangolo(c,-h,h,-d,d)],asfalto),.207,red);
    const quadri=[];
    for(let v=-c.hw+.05;v<c.hw;v+=1)
      for(const u of [-h,h-.35])quadri.push([rettangolo(c,u,u+.35,v,v+.44)]);
    aggiungi(clip.intersection(quadri,asfalto),.211,white);
  }
  const geo=merge(parti,false);
  for(const g of parti)g.dispose();
  const mat=materiale({vertexColors:true,side:T.DoubleSide,roughness:.9});
  mat.name='ciclabile-42b';
  const mesh=new T.Mesh(geo,mat);
  mesh.receiveShadow=true;
  gruppo.add(mesh);
  return {gruppo,disegni:1,attraversamenti:m.attraversamenti42b};
}
// --- citta-nuova-42b ciclabile fine ---
