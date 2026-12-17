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
export function codifica34(cache) {
  const buffers=[],meta={versione:34,firma:cache.firma,profilo:cache.profilo,domande:{},geometrie:{}};
  let offset=0;
  const put = a => {const d={tipo:a.constructor.name,n:a.length,offset};buffers.push([offset,new Uint8Array(a.buffer,a.byteOffset,a.byteLength)]);offset=align(offset+a.byteLength);return d;};
  for(const [k,v] of cache.domande)meta.domande[k]={larghezza:v.larghezza,input:put(new Float64Array(v.input)),valori:put(new Uint8Array(v.valori))};
  for(const [k,g] of cache.geometrie){
    const a={attributi:{},indice:g.index?put(g.index.array):null};
    for(const [nome,v] of Object.entries(g.attributes))a.attributi[nome]={...put(v.array),itemSize:v.itemSize,normalized:v.normalized};
    meta.geometrie[k]=a;
  }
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
  return {domande,geometrie};
}
export async function preparaCache34({firma,profilo,base,cattura=false,leggi=fetch}) {
  const cache={firma,profilo,cattura,domande:new Map(),geometrie:new Map(),hit:0,miss:0,motivo:'ripiego',nativa:null};
  if(!cattura&&firma){
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
    try{
      const m=await leggi(new URL('manifest.json',base),{signal:abort.signal,cache:'no-cache'});if(!m.ok)throw Error('manifest assente');
      const manifest=await m.json(),p=manifest.profili?.[profilo];
      if(!p||p.firma!==firma||!/^[-\w]+\.cln\.gz$/.test(p.file)||!globalThis.DecompressionStream)throw Error('profilo assente o diverso');
      const r=await leggi(new URL(p.file+'?v='+p.sha256,base),{signal:abort.signal});if(!r.ok)throw Error('file assente');
      const zip=await r.arrayBuffer();if(zip.byteLength>32e6||await firma34(new Uint8Array(zip))!==p.sha256)throw Error('integrità nativa');
      cache.nativa=decodifica34(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),firma,profilo);
      cache.motivo='nativo';
    }catch(e){cache.motivo='ripiego: '+e.message;}finally{clearTimeout(timer);}
  }
  cache.domanda=(tag,input,fn)=>{
    const q=cache.nativa?.domande.get(tag);
    if(q){
      let ok=q.i<q.valori.length&&q.larghezza===input.length;const off=q.i*q.larghezza;
      for(let j=0;ok&&j<input.length;j++)ok=Object.is(q.input[off+j],input[j]);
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
