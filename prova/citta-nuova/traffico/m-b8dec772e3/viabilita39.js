// --- citta-nuova-39 modulo inizio ---
// Compito 39: scioglie le coppie di incroci con raccordi che si sovrapponevano.
export function preparaMappa39(m){
 if(m.viabilita39)return m;
 m.viabilita39=true;m.versioneStrade39='2026-12-17-circolazione39-v1';m.zoneSistemate39=[];
 const unisci=(id,assorbito,x,z,r)=>{
  const n=m.nodi.find(n=>n.id===id);Object.assign(n,{x,z,tipo:'rotonda',raggio:r,isolaVerde:true});
  m.strade=m.strade.filter(s=>!([id,assorbito].includes(s.da)&&[id,assorbito].includes(s.a)));
  m.nodi=m.nodi.filter(n=>n.id!==assorbito);
  for(const s of m.strade){if(s.da===assorbito)s.da=id;if(s.a===assorbito)s.a=id;
   if(s.da===id){s.punti[0]=[x,z];if(s.punti.length>3)s.punti=s.punti.filter((p,i)=>i===0||i===s.punti.length-1||Math.hypot(p[0]-x,p[1]-z)>r+14);}
   if(s.a===id){s.punti[s.punti.length-1]=[x,z];if(s.punti.length>3)s.punti=s.punti.filter((p,i)=>i===0||i===s.punti.length-1||Math.hypot(p[0]-x,p[1]-z)>r+14);}}
  m.zoneSistemate39.push({id,assorbito,x,z,r});
 };
 unisci('j-ovest','j-diag',-182,124,22);

 const vie={"ll-1":[[-258,140],[-224,134],[-182,124]],"ll-2":[[-182,124],[-108,122],[-20,140]],"viale-ovest-2":[[-182,124],[-194,94],[-204,62]],"diag-sw":[[-182,124],[-132,64],[-64,18],[-20,-26]]};
 for(const s of m.strade)if(vie[s.id])s.punti=vie[s.id];
 const centro=m.nodi.find(n=>n.id==='j-centro');Object.assign(centro,{tipo:'rotonda',raggio:22,isolaVerde:true});

 const fronte=m.strade.find(s=>s.id==='via-fronte');fronte.a='r-centro';fronte.punti=[[-108,100],[-78,68],[-52,46],[-20,40]];
 const mezzo=m.strade.find(s=>s.id==='via-mezzo');mezzo.da='r-centro';mezzo.punti=[[-20,40],[24,48],[56,58],[86,88]];
 m.strade=m.strade.filter(s=>s.id!=='via-centro-o');m.nodi=m.nodi.filter(n=>n.id!=='fine-centro-o');
 // I mezzi lunghi devono poter completare l'inversione senza tagliare la coda in arrivo.
 for(const n of m.nodi)if(n.mini35)n.raggio=14;
 const centrale=m.nodi.find(n=>n.id==='x-diag');centrale.z=-44;centrale.raggio=28;
 for(const s of m.strade){if(s.da===centrale.id)s.punti[0]=[centrale.x,centrale.z];if(s.a===centrale.id)s.punti[s.punti.length-1]=[centrale.x,centrale.z];}
 const nord=m.nodi.find(n=>n.id==='r-nord');nord.z=-132;
 for(const s of m.strade){if(s.da===nord.id)s.punti[0]=[nord.x,nord.z];if(s.a===nord.id)s.punti[s.punti.length-1]=[nord.x,nord.z];}
 for(const s of m.strade)if(['j-ovest','j-centro','x-diag','r-ne'].includes(s.da)||['j-ovest','j-centro','x-diag','r-ne'].includes(s.a))s.corsie=2;
 const radiali={
  'diag-nw':[[-128,-72],[-88,-90],[-65,-85],[-20,-44]],
  'via-tra-2':[[-146,6],[-106,-18],[-80,-44],[-20,-44]],
  'diag-sw':[[-182,124],[-132,48],[-65,-1],[-20,-44]],
  'diag-ne':[[-20,-44],[25,-85],[48,-80],[72,-36]],
  'diag-se':[[-20,-44],[25,-1],[90,36],[186,2]]
 };
 for(const s of m.strade){if(radiali[s.id])s.punti=radiali[s.id];if(s.da===nord.id||s.a===nord.id)s.punti=s.punti.filter((p,i)=>i===0||i===s.punti.length-1||Math.hypot(p[0]-nord.x,p[1]-nord.z)>nord.raggio+25);}
 const nordest=m.strade.find(s=>s.id==='diag-ne');nordest.a='r-ne';nordest.punti=[[-20,-44],[25,-85],[95,-85],[164,-64]];
 m.strade=m.strade.filter(s=>!['via-ne','diag-ne-2'].includes(s.id));m.nodi=m.nodi.filter(n=>n.id!=='j-dne');
 const spina=m.strade.find(s=>s.id==='spina-1');spina.a='r-centro';spina.punti=[[-20,140],[-20,40]];
 m.strade=m.strade.filter(s=>s.id!=='spina-2');m.nodi=m.nodi.filter(n=>n.id!=='j-spina');
 m.nodi.find(n=>n.id==='r-ne').raggio=22;
 m.strade.find(s=>s.id==='via-collina-e-1').punti=[[164,-64],[214,-64],[248,-36]];
 m.strade.find(s=>s.id==='viale-est-3').punti=[[186,2],[184,-29],[164,-64]];
 for(const s of m.strade)s.accessi39=s.punti.map(p=>p.slice());
 return m;
}
export function allineaAccessi39(m){
 if(!m.viabilita39)return;
 for(const s of m.strade){
  if(!['j-ovest','j-centro','x-diag','r-ne'].includes(s.da)&&!['j-ovest','j-centro','x-diag','r-ne'].includes(s.a))continue;
  const raw=s.accessi39;if(!raw||raw.length<2)continue;
  const a=raw[0],b=raw.at(-1),ta=[raw[1][0]-a[0],raw[1][1]-a[1]],tb=[raw.at(-2)[0]-b[0],raw.at(-2)[1]-b[1]];
  const la=Math.hypot(...ta),lb=Math.hypot(...tb),length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const richiesta=id=>{const n=m.nodi.find(n=>n.id===id);return n?.tipo==='rotonda'?n.raggio+13:18;};
  const trattoDritto=(list,v,L)=>{let max=L;const o=list[0];for(const p of list.slice(1)){const dx=p[0]-o[0],dz=p[1]-o[1];if(Math.abs(dx*v[1]-dz*v[0])/L>.5)break;max=Math.max(max,Math.hypot(dx,dz));}return max;};
  let da=Math.min(trattoDritto(raw,ta,la)*.98,richiesta(s.da)),db=Math.min(trattoDritto(raw.slice().reverse(),tb,lb)*.98,richiesta(s.a));
  const fattore=Math.min(1,length*.94/(da+db));da*=fattore;db*=fattore;
  if(!la||!lb)continue;
  const pa=[a[0]+ta[0]/la*da,a[1]+ta[1]/la*da],pb=[b[0]+tb[0]/lb*db,b[1]+tb[1]/lb*db];
  const mid=s.punti.slice(1,-1).filter(p=>Math.hypot(p[0]-a[0],p[1]-a[1])>da+.01&&Math.hypot(p[0]-b[0],p[1]-b[1])>db+.01);
  s.punti=[a,pa,...mid,pb,b];
 }
}
// --- citta-nuova-39 modulo fine ---
