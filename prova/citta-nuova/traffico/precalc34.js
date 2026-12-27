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
export function codifica34(cache) {
  const buffers=[],meta={versione:34,firma:cache.firma,profilo:cache.profilo,domande:{},geometrie:{}};
  let offset=0;
  const put = a => {const d={tipo:a.constructor.name,n:a.length,offset};buffers.push([offset,new Uint8Array(a.buffer,a.byteOffset,a.byteLength)]);offset=align(offset+a.byteLength);return d;};
  for(const [k,v] of cache.domande)meta.domande[k]={larghezza:v.larghezza,input:put(new Float64Array(v.input)),valori:put(new Uint8Array(v.valori))};
  for(const [k,g] of cache.geometrie){
    const a={attributi:{},indice:g.index?put(g.index.array):null};
    for(const [nome,v] of Object.entries(g.attributes))a.attributi[nome]={...put(arrotonda104(nome,v.array)),itemSize:v.itemSize,normalized:v.normalized};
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
  const get=d=>{const C=tipi[d.tipo];if(!C||!Number.isSafeInteger(d.n)||d.n<0||!Number.isSafeInteger(d.offset)||d.offset<0||d.offset%8||base+d.offset+d.n*C.BYTES_PER_ELEMENT>b.length)throw Error('buffer nativo');return new C(buffer,base+d.offset,d.n);};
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
  cache.salva38=(tag,v)=>{if(cattura)cache.dati38.set(tag,chiudi38(v));return v;};
  cache.calcola38=async(tag,fn)=>{const v=cache.leggi38(tag);if(v!==null)return v;
    const t=performance.now(),out=await fn();cache.fasi38[tag]={modo:'generato',ms:performance.now()-t};return cache.salva38(tag,out);};
// --- citta-nuova-38 cache-dati fine ---
  cache.domanda=(tag,input,fn)=>{
    const q=cache.nativa?.domande.get(tag);
    if(q){
      let ok=q.i<q.valori.length&&q.larghezza===input.length;const off=q.i*q.larghezza;
      for(let j=0;ok&&j<input.length;j++)ok=Object.is(q.input[off+j],input[j])||Math.abs(q.input[off+j]-input[j])<1e-7; // 23.12: ultima cifra diversa tra Node e Chrome
      if(ok){cache.hit++;return !!q.valori[q.i++];}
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
export function chiudi38(value){
  const nodes=[],seen=new Map(),buffers=[];let offset=0;
  function put(a){const d={t:a.constructor.name,n:a.length,o:offset};buffers.push([offset,new Uint8Array(a.buffer,a.byteOffset,a.byteLength)]);offset=align(offset+a.byteLength);return d;}
  function enc(v){if(v===undefined)return {u:1};if(typeof v==='number'&&!Number.isFinite(v))return {num:String(v)};
// --- citta-nuova-61 zero-con-segno inizio ---
    if(Object.is(v,-0))return {num:'-0'}; // Nei dati di orientamento atan2 distingue i due zeri.
// --- citta-nuova-61 zero-con-segno fine ---
    if(v===null||typeof v!=='object'){if(typeof v==='function')throw Error('Funzione nel precalcolo 38');return v;}
    if(seen.has(v))return {r:seen.get(v)};const id=nodes.length;seen.set(v,id);nodes.push(null);let d;
    if(ArrayBuffer.isView(v))d={a:put(v)};
    else if(Array.isArray(v)&&v.length&&v.every(x=>typeof x==='number'))d={a:put(new Float64Array(v)),lista:true};
    else if(Array.isArray(v))d={l:v.map(enc)};
    else if(v instanceof Map)d={m:[...v].map(([k,x])=>[enc(k),enc(x)])};
    else if(v instanceof Set)d={s:[...v].map(enc)};
    else {if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error('Tipo nel precalcolo 38: '+v.constructor?.name);
      d={o:Object.entries(v).map(([k,x])=>[k,enc(x)])};}
    nodes[id]=d;return {r:id};
  }
  const root=enc(value),head=new TextEncoder().encode(JSON.stringify({root,nodes})),base=align(4+head.length),out=new Uint8Array(base+offset);
  new DataView(out.buffer).setUint32(0,head.length,true);out.set(head,4);for(const [i,b] of buffers)out.set(b,base+i);return out;
}
export function apri38(raw){
  const n=new DataView(raw.buffer,raw.byteOffset,raw.byteLength).getUint32(0,true);if(n>raw.length-4)throw Error('Dati 38 troncati');
  const {root,nodes}=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n))),base=align(4+n),out=new Array(nodes.length);
  function dec(v){if(!v||typeof v!=='object')return v;if(v.u)return undefined;if(v.num)return Number(v.num);if(!Number.isInteger(v.r)||v.r<0||v.r>=nodes.length)throw Error('Riferimento 38');
    const id=v.r;if(out[id]!==undefined)return out[id];const d=nodes[id];let a;
    if(d.a){const b=d.a,C=tipi[b.t];if(!C||!Number.isSafeInteger(b.n)||b.n<0||!Number.isSafeInteger(b.o)||b.o<0||b.o%8||base+b.o+b.n*C.BYTES_PER_ELEMENT>raw.length)throw Error('Array 38');
      a=new C(raw.buffer,raw.byteOffset+base+b.o,b.n).slice();if(d.lista)a=Array.from(a);out[id]=a;return a;}
    a=d.l?[]:d.m?new Map():d.s?new Set():{};out[id]=a;
    if(d.l)for(const x of d.l)a.push(dec(x));else if(d.m)for(const [k,x]of d.m)a.set(dec(k),dec(x));else if(d.s)for(const x of d.s)a.add(dec(x));else for(const [k,x]of d.o){if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error('Chiave 38');a[k]=dec(x);}return a;
  }
  return dec(root);
}
// --- citta-nuova-38 dati-binari fine ---
