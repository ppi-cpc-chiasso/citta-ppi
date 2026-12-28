// --- citta-nuova-34 formato-nativo inizio ---
// Cache privata della città nuova: buffer binari, nessun dato PPI o persona.
const MAGIC = 'CLN34001';
const tipi = {Float32Array,Float64Array,Uint8Array,Uint16Array,Uint32Array,Int16Array,Int32Array};
const align = n => Math.ceil(n/8)*8;
export async function firma34(testo) {
  if(!globalThis.crypto?.subtle)return null;
  const b=await crypto.subtle.digest('SHA-256',typeof testo==='string'?new TextEncoder().encode(testo):testo);
  return Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
}
// 104: posizioni a 0,5 mm e direzioni a 1/256: differenze invisibili, meno MB da scaricare.
const PASSI104={position:2048,normal:256,color:1024,uv:4096};
function arrotonda104(nome,a){const q=PASSI104[nome];return q&&a instanceof Float32Array?a.map(v=>Math.round(v*q)/q):a;}
// 105: filtri senza perdita prima di gzip. Gli stessi numeri scritti come interi, come differenza dal precedente dello stesso
// asse e con i byte raggruppati per peso occupano molto meno. Il filtro si sceglie provando (solo in Node); il lettore
// rifà il conto inverso. f: 0 nessuno, 1 byte raggruppati, 2 interi in scala q, differenza a passo s, byte raggruppati.
const byte105=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function mescola105(u,w){const n=u.length/w,o=new Uint8Array(u.length);for(let b=0,k=0;b<w;b++)for(let i=b;i<u.length;i+=w)o[k++]=u[i];return o;}
function ordina105(u,w){const o=new Uint8Array(u.length);for(let b=0,k=0;b<w;b++)for(let i=b;i<u.length;i+=w)o[i]=u[k++];return o;}
function filtra105(a,passi=[1,2,3,4],unico=false){
  const zlib=globalThis.process?.getBuiltinModule?.('node:zlib'),w=a.BYTES_PER_ELEMENT,no={f:0,b:byte105(a)};
  if(!zlib||a.length<32||w===1)return no;
  const peso=b=>zlib.gzipSync(b,{level:3}).length;let meglio=no,min=peso(no.b);
  const prova=(d)=>{const p=peso(d.b);if(p<min*.98){min=p;meglio=d;}};
  prova({f:1,b:mescola105(no.b,w)});
  const fl=a instanceof Float32Array||a instanceof Float64Array;let q=0;
  for(const k of fl?[1,256,1024,2048,4096,10000,1000000]:[1]){let ok=true;for(let i=0;ok&&i<a.length;i++){const v=Math.round(a[i]*k);ok=Math.abs(v)<2147483647&&!Object.is(v,-0)&&(a instanceof Float32Array?Math.fround(v/k):v/k)===a[i];}if(ok){q=k;break;}}
  if(q)for(const s of passi){const z=new Uint32Array(a.length);for(let i=0;i<a.length;i++){const d=(Math.round(a[i]*q)-(i>=s?Math.round(a[i-s]*q):0))|0;z[i]=(d<<1)^(d>>31);}prova({f:2,q,s,b:mescola105(byte105(z),4)});}
  // f 3: gruppi uguali (il vertice comune a più triangoli) scritti una volta sola, più la distanza dall'ultimo gruppo nuovo.
  if(q&&unico){
    const s=passi[0],visti=new Map(),u=[],ix=new Uint32Array(a.length/s);
    for(let i=0;i<ix.length;i++){let k='';for(let j=0;j<s;j++)k+=Math.round(a[i*s+j]*q)+',';let v=visti.get(k);const alto=u.length/s;if(v===undefined){visti.set(k,v=alto);for(let j=0;j<s;j++)u.push(Math.round(a[i*s+j]*q));}ix[i]=v===alto?0:alto-v;}
    const z=new Uint32Array(u.length);for(let i=0;i<u.length;i++){const d=(u[i]-(i>=s?u[i-s]:0))|0;z[i]=(d<<1)^(d>>31);}
    const b=new Uint8Array(4*(u.length+ix.length));b.set(mescola105(byte105(z),4));b.set(mescola105(byte105(ix),4),4*u.length);prova({f:3,q,s,u:u.length,b});
  }
  return meglio;
}
function leggi105(C,n,d,u){
  if(!d.f)return null;
  if(d.f===1){const o=ordina105(u,C.BYTES_PER_ELEMENT);return new C(o.buffer,0,n);}
  if(d.f===3){
    const s=d.s,q=d.q,z=new Uint32Array(ordina105(u.subarray(0,d.u*4),4).buffer),ix=new Uint32Array(ordina105(u.subarray(d.u*4),4).buffer),V=new C(d.u),I=new Int32Array(d.u),a=new C(n);
    for(let i=0;i<d.u;i++){const v=z[i],x=(((v>>>1)^-(v&1))+(i>=s?I[i-s]:0))|0;I[i]=x;V[i]=x/q;}
    let alto=0;for(let i=0,k=0;i<ix.length;i++){let v=ix[i];if(v===0)v=alto++;else v=alto-v;if(v<0||v>=d.u/s)throw Error('vertice nativo');for(let j=0,o=v*s;j<s;j++)a[k++]=V[o+j];}
    return a;
  }
  const z=new Uint32Array(ordina105(u,4).buffer),I=new Int32Array(n),a=new C(n),q=d.q,s=d.s;
  for(let i=0;i<n;i++){const v=z[i],x=(((v>>>1)^-(v&1))+(i>=s?I[i-s]:0))|0;I[i]=x;a[i]=x/q;}
  return a;
}
const lungo105=d=>d.f===3?4*(d.u+d.n/d.s):d.f===2?d.n*4:d.n*tipi[d.tipo].BYTES_PER_ELEMENT;
export function codifica34(cache) {
  const buffers=[],meta={versione:34,firma:cache.firma,profilo:cache.profilo,domande:{},geometrie:{}};
  let offset=0;
  const put = (a,passi,unico) => {const {b,...f}=filtra105(a,passi,unico),d={tipo:a.constructor.name,n:a.length,offset,...f};if(!f.f)delete d.f;buffers.push([offset,b]);offset=align(offset+b.length);return d;};
  for(const [k,v] of cache.domande)meta.domande[k]={larghezza:v.larghezza,input:put(Float64Array.from(v.input,x=>Math.round(x*1e4)/1e4),[v.larghezza]),valori:put(new Uint8Array(v.valori))};
  for(const [k,g] of cache.geometrie){
    const a={attributi:{},indice:g.index?put(g.index.array):null};
    for(const [nome,v] of Object.entries(g.attributes))a.attributi[nome]={...put(arrotonda104(nome,v.array),[v.itemSize,v.itemSize*3],v.itemSize>1),itemSize:v.itemSize,normalized:v.normalized};
    meta.geometrie[k]=a;
  }
// --- citta-nuova-38 codifica-dati inizio ---
  if(cache.dati38)meta.dati38=Object.fromEntries([...cache.dati38].map(([k,v])=>[k,put(v)]));
// --- citta-nuova-38 codifica-dati fine ---
  const head=new TextEncoder().encode(JSON.stringify(meta)),base=align(12+head.length),out=new Uint8Array(base+offset);
  out.set(new TextEncoder().encode(MAGIC));new DataView(out.buffer).setUint32(8,head.length,true);out.set(head,12);
  for(const [off,b] of buffers)out.set(b,base+off);
  return out;
}
export function decodifica34(buffer,firma,profilo) {
  const b=new Uint8Array(buffer);if(b.length<12||new TextDecoder().decode(b.subarray(0,8))!==MAGIC)throw Error('formato nativo');
  const n=new DataView(buffer).getUint32(8,true);if(n>4e6||12+n>b.length)throw Error('intestazione nativa');
  const meta=JSON.parse(new TextDecoder().decode(b.subarray(12,12+n))),base=align(12+n);
  if(meta.versione!==34||meta.firma!==firma||meta.profilo!==profilo)throw Error('firma nativa diversa');
  const get=d=>{const C=tipi[d.tipo];if(!C||!Number.isSafeInteger(d.n)||d.n<0||!Number.isSafeInteger(d.offset)||d.offset<0||d.offset%8||base+d.offset+lungo105(d)>b.length)throw Error('buffer nativo');return d.f?leggi105(C,d.n,d,b.subarray(base+d.offset,base+d.offset+lungo105(d))):new C(buffer,base+d.offset,d.n);};
  const domande=new Map(),geometrie=new Map();
  for(const [k,v] of Object.entries(meta.domande)){
    const input=get(v.input),valori=get(v.valori);
    if(!Number.isInteger(v.larghezza)||v.larghezza<1||input.length!==valori.length*v.larghezza)throw Error('domande native');
    domande.set(k,{larghezza:v.larghezza,input,valori,i:0});
  }
  for(const [k,g] of Object.entries(meta.geometrie)){
    const a={attributes:{},index:g.indice?get(g.indice):null};
    for(const [nome,v] of Object.entries(g.attributi)){
      if(!['position','normal','color','uv','uv1','uv2','tangent'].includes(nome)||!Number.isInteger(v.itemSize)||v.itemSize<1||v.itemSize>4)throw Error('attributo nativo');
      const array=get(v);if(array.length%v.itemSize)throw Error('dimensione attributo');a.attributes[nome]={array,itemSize:v.itemSize,normalized:!!v.normalized};
    }
    if(!a.attributes.position)throw Error('posizioni native');geometrie.set(k,a);
  }
// --- citta-nuova-38 decodifica-dati inizio ---
  const dati38=new Map(Object.entries(meta.dati38||{}).map(([k,v])=>[k,get(v)]));
  return {domande,geometrie,dati38};
// --- citta-nuova-38 decodifica-dati fine ---
  return {domande,geometrie};
}
export async function preparaCache34({firma,profilo,base,cattura=false,leggi=fetch}) {
  const cache={firma,profilo,cattura,domande:new Map(),geometrie:new Map(),hit:0,miss:0,motivo:'ripiego',nativa:null};
  if(!cattura&&firma){
// --- citta-nuova-42 scadenza-prima inizio ---
/*
// --- citta-nuova-42 scadenza-prima fine ---
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
// --- citta-nuova-42 scadenza-dopo inizio ---
*/
    const abort=new AbortController();
    let timer=setTimeout(()=>abort.abort(),4000);
// --- citta-nuova-42 scadenza-dopo fine ---
    try{
      const m=await leggi(new URL('manifest.json',base),{signal:abort.signal,cache:'no-cache'});if(!m.ok)throw Error('manifest assente');
      const manifest=await m.json(),p=manifest.profili?.[profilo];
      if(!p||p.firma!==firma||!/^[-\w]+\.cln\.gz$/.test(p.file)||!globalThis.DecompressionStream)throw Error('profilo assente o diverso');
// --- citta-nuova-42 scadenza-file inizio ---
      // Il manifesto è piccolo. Il profilo occupa diversi MB sulla rete della scuola.
      clearTimeout(timer);
      timer=setTimeout(()=>abort.abort(),30000); // 23.12: scaricato già dall'apertura della pagina
// --- citta-nuova-42 scadenza-file fine ---
      const r=await leggi(new URL(p.file+'?v='+p.sha256,base),{signal:abort.signal});if(!r.ok)throw Error('file assente');
      const zip=await r.arrayBuffer();if(zip.byteLength>32e6||await firma34(new Uint8Array(zip))!==p.sha256)throw Error('integrità nativa');
      cache.nativa=decodifica34(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),firma,profilo);
      cache.motivo='nativo';
// --- citta-nuova-42 diagnostica-prima inizio ---
/*
// --- citta-nuova-42 diagnostica-prima fine ---
    }catch(e){cache.motivo='ripiego: '+e.message;}finally{clearTimeout(timer);}
// --- citta-nuova-42 diagnostica-dopo inizio ---
*/
    }catch(e){cache.motivo='ripiego: '+(abort.signal.aborted?'scadenza precalcolo':e.message);}finally{clearTimeout(timer);}
// --- citta-nuova-42 diagnostica-dopo fine ---
  }
// --- citta-nuova-38 cache-dati inizio ---
  cache.dati38=new Map();cache.fasi38={};
  cache.leggi38=tag=>{const raw=cache.nativa?.dati38?.get(tag);if(!raw)return null;
    const t=performance.now(),v=apri38(raw);cache.hit++;cache.fasi38[tag]={modo:'letto',ms:performance.now()-t};return v;};
  // 105: chi prepara il file prosegue con gli stessi numeri arrotondati che leggerà la pagina.
  cache.salva38=(tag,v)=>{if(!cattura)return v;const raw=chiudi38(v);cache.dati38.set(tag,raw);return apri38(raw);};
  cache.calcola38=async(tag,fn)=>{const v=cache.leggi38(tag);if(v!==null)return v;
    const t=performance.now(),out=await fn();cache.fasi38[tag]={modo:'generato',ms:performance.now()-t};return cache.salva38(tag,out);};
// --- citta-nuova-38 cache-dati fine ---
  cache.domanda=(tag,input,fn)=>{
    const q=cache.nativa?.domande.get(tag);
    if(q){
      let ok=q.i<q.valori.length&&q.larghezza===input.length;const off=q.i*q.larghezza;
      for(let j=0;ok&&j<input.length;j++)ok=Object.is(q.input[off+j],input[j])||Math.abs(q.input[off+j]-input[j])<1e-4; // 105: domande salvate al decimo di millimetro
      if(ok){cache.hit++;return !!q.valori[q.i++];}
      // 105: una sola domanda in più o in meno (ultima cifra diversa tra Node e Chrome) non butta via tutte le altre:
      // si cerca la stessa domanda poco più avanti, altrimenti si risponde col conto vero. Dopo 24 scarti si rinuncia.
      if(q.larghezza===input.length&&(q.scarti=(q.scarti||0)+1)<=24){
        for(let k=q.i+1;k<Math.min(q.valori.length,q.i+400);k++){let si=true;for(let j=0;si&&j<input.length;j++)si=Math.abs(q.input[k*q.larghezza+j]-input[j])<1e-4;if(si){cache.hit++;q.i=k+1;return !!q.valori[k];}}
        cache.miss++;return fn();
      }
      // Una divergenza non applica mai il risultato a un'altra domanda.
      cache.nativa.domande.delete(tag);
    }
    const v=fn();cache.miss++;
    if(cattura){let a=cache.domande.get(tag);if(!a)cache.domande.set(tag,a={larghezza:input.length,input:[],valori:[]});a.input.push(...input);a.valori.push(v?1:0);}
    return v;
  };
  cache.geometria=(THREE,tag,fn)=>{
    const a=cache.nativa?.geometrie.get(tag);
    if(a){const g=new THREE.BufferGeometry();for(const [k,v] of Object.entries(a.attributes))g.setAttribute(k,new THREE.BufferAttribute(v.array.slice(),v.itemSize,v.normalized));if(a.index)g.setIndex(new THREE.BufferAttribute(a.index.slice(),1));cache.hit++;return g;}
    const g=fn();if(cattura&&g)cache.geometrie.set(tag,g.clone());return g;
  };
  return cache;
}
// --- citta-nuova-34 formato-nativo fine ---
// --- citta-nuova-38 dati-binari inizio ---
// Grafo di soli dati: i riferimenti condivisi/ciclici restano tali. Nessun eval o funzione nel file.
// Le tabelle numeriche e gli array tipizzati vivono nel binario, non nell'intestazione JSON.
const tondo105=v=>{if(!Number.isFinite(v)||Number.isInteger(v)||Math.abs(v)>1e6)return v;return Math.round(v*1e6)/1e6;};
export function chiudi38(value){
  const nodes=[],seen=new Map(),buffers=[];let offset=0;
  // 105: un solo blocco per tipo (prima decine di migliaia di pezzetti) e numeri al milionesimo di metro.
  const blocchi=new Map();
  function put(a){const t=a.constructor.name;let p=blocchi.get(t);if(!p)blocchi.set(t,p={n:0,v:[]});const d={t,n:a.length,o:p.n};p.v.push(a instanceof Float64Array?a.map(tondo105):a);p.n+=a.length;return d;}
  function enc(v){if(typeof v==='number')v=tondo105(v);if(v===undefined)return {u:1};if(typeof v==='number'&&!Number.isFinite(v))return {num:String(v)};
// --- citta-nuova-61 zero-con-segno inizio ---
    if(Object.is(v,-0))return {num:'-0'}; // Nei dati di orientamento atan2 distingue i due zeri.
// --- citta-nuova-61 zero-con-segno fine ---
    if(v===null||typeof v!=='object'){if(typeof v==='function')throw Error('Funzione nel precalcolo 38');return v;}
    // 105: [n] è un oggetto già scritto, [] il prossimo nuovo: il lettore li numera nello stesso ordine.
    if(seen.has(v))return [seen.get(v)];const id=nodes.length;seen.set(v,id);nodes.push(null);let d;
    if(ArrayBuffer.isView(v))d={a:put(v)};
    else if(Array.isArray(v)&&v.length&&v.every(x=>typeof x==='number'))d={a:put(new Float64Array(v)),lista:true};
    else if(Array.isArray(v))d={l:v.map(enc)};
    else if(v instanceof Map)d={m:[...v].map(([k,x])=>[enc(k),enc(x)])};
    else if(v instanceof Set)d={s:[...v].map(enc)};
    else {if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error('Tipo nel precalcolo 38: '+v.constructor?.name);
      d={o:Object.entries(v).map(([k,x])=>[k,enc(x)])};}
    nodes[id]=d.lista?d.a.n:d;return [];
  }
  const root=enc(value),pool={};
  for(const [t,p] of blocchi){const a=new tipi[t](p.n);let o=0;for(const x of p.v){a.set(x,o);o+=x.length;}const {b,...f}=filtra105(a);pool[t]={tipo:t,n:p.n,offset,...f};buffers.push([offset,b]);offset=align(offset+b.length);}
  const head=new TextEncoder().encode(JSON.stringify({root,nodes,pool})),base=align(4+head.length),out=new Uint8Array(base+offset);
  new DataView(out.buffer).setUint32(0,head.length,true);out.set(head,4);for(const [i,b] of buffers)out.set(b,base+i);return out;
}
export function apri38(raw){
  const n=new DataView(raw.buffer,raw.byteOffset,raw.byteLength).getUint32(0,true);if(n>raw.length-4)throw Error('Dati 38 troncati');
  const {root,nodes,pool}=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n))),base=align(4+n),out=new Array(nodes.length),blocchi={},inizio=new Uint32Array(nodes.length);
  let prossimo=0;for(let i=0,o=0;i<nodes.length;i++){const d=nodes[i];inizio[i]=o;if(typeof d==='number')o+=d;else if(d?.a?.t==='Float64Array')o+=d.a.n;}
  for(const [t,d] of Object.entries(pool)){const C=tipi[t];if(!C||!Number.isSafeInteger(d.n)||d.n<0||!Number.isSafeInteger(d.offset)||d.offset<0||base+d.offset+lungo105(d)>raw.length)throw Error('Blocco 38');
    const u=raw.slice(base+d.offset,base+d.offset+lungo105(d));blocchi[t]=d.f?leggi105(C,d.n,d,u):new C(u.buffer,0,d.n);}
  function dec(v){if(!v||typeof v!=='object')return v;if(v.u)return undefined;if(v.num)return Number(v.num);if(!Array.isArray(v))throw Error('Riferimento 38');
    if(v.length){if(out[v[0]]===undefined)throw Error('Riferimento 38');return out[v[0]];}
    const id=prossimo++,d=nodes[id];let a;if(id>=nodes.length)throw Error('Riferimento 38');
    if(typeof d==='number'){const B=blocchi.Float64Array,o=inizio[id];if(!B||d<0||o+d>B.length)throw Error('Array 38');a=new Array(d);for(let i=0;i<d;i++)a[i]=B[o+i];return out[id]=a;}
    if(d.a){const b=d.a,B=blocchi[b.t];if(!B||!Number.isSafeInteger(b.n)||b.n<0||!Number.isSafeInteger(b.o)||b.o<0||b.o+b.n>B.length)throw Error('Array 38');
      a=B.slice(b.o,b.o+b.n);out[id]=a;return a;}
    a=d.l?[]:d.m?new Map():d.s?new Set():{};out[id]=a;
    if(d.l)for(const x of d.l)a.push(dec(x));else if(d.m)for(const [k,x]of d.m)a.set(dec(k),dec(x));else if(d.s)for(const x of d.s)a.add(dec(x));else for(const [k,x]of d.o){if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error('Chiave 38');a[k]=dec(x);}return a;
  }
  return dec(root);
}
// --- citta-nuova-38 dati-binari fine ---
