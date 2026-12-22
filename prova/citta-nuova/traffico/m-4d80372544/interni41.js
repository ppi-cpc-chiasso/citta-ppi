// --- citta-nuova-41 modulo inizio ---
// Compito 41: vetrine della città nuova, un solo disegno e tre atlanti condivisi.
export function creaInterni41(T,o){
 const inizio=performance.now();
 const tipi=['cibo','farmacia','ufficio','palestra','moda','verde','negozio','lab_royal','lab_sapori','lab_spaceoffice','lab_sportime','lab_streetwear'];
 const nTipi=tipi.length;
 const testi=tipi.map(t=>o.texInterno(t)),W=o.bassa?256:512,H=W/2;
 const atlanti={};
 for(const key of ['tb','tm','tp']){
  const c=document.createElement('canvas');c.width=W;c.height=H*tipi.length;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  testi.forEach((t,i)=>{const im=t[key]?.image;if(im&&!im.data)x.drawImage(im,0,i*H,W,H);});
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;atlanti[key]=tex;
 }
 const declarations='varying float uOpen; varying vec2 uSize; varying float uOff; varying vec3 uTint; varying float uDim; varying vec4 uPpl0; varying vec4 uPpl1; varying vec4 uPpl2; varying float vType41;';
 let fs=o.fragmentShader;
 for(const [type,name]of [['float','uOpen'],['vec2','uSize'],['float','uOff'],['vec3','uTint'],['float','uDim'],['vec4','uPpl0'],['vec4','uPpl1'],['vec4','uPpl2']])fs=fs.replace('uniform '+type+' '+name+';','varying '+type+' '+name+';');
 for(const [sampler,fn]of [['tBack','fondale41'],['tMid','arredo41'],['tPpl','persone41']])fs=fs.replaceAll('texture2D('+sampler+',',fn+'(');
 const samples=`varying float vType41;
 vec2 atlas41(vec2 p){return vec2(fract(p.x),(${nTipi-1}.0-vType41+clamp(p.y,0.002,0.998))/${nTipi}.0);}
 vec4 fondale41(vec2 p){return texture2D(tBack,atlas41(p));}
 vec4 arredo41(vec2 p){return texture2D(tMid,atlas41(p));}
 vec4 persone41(vec2 p){return texture2D(tPpl,atlas41(p));}
 `;
 fs=fs.replace('vec4 sampleSlot(',samples+'vec4 sampleSlot(');
 const vs=`#include <common>
 #include <logdepthbuf_pars_vertex>
 uniform float uNight;
 attribute vec2 iSize41;attribute float iType41;attribute float iOpen41;attribute float iOff41;attribute vec3 iTint41;attribute vec4 iPpl041;attribute vec4 iPpl141;attribute vec4 iPpl241;
 varying vec3 vP;varying vec3 vC;varying float vDistanza125;
 ${declarations}
 void main(){
  mat4 M=modelMatrix*instanceMatrix;
  vP=position*vec3(iSize41,1.0);vC=(inverse(M)*vec4(cameraPosition,1.0)).xyz;
  vec4 wp=M*vec4(vP,1.0);vDistanza125=length(wp.xyz-cameraPosition);
  uSize=iSize41;uOpen=iOpen41;uOff=iOff41;uTint=iTint41;
  float labDim=mix(mix(0.58,1.08,uNight),1.0,iOpen41);
  uDim=mix(mix(0.3,1.0,iOpen41),labDim,step(6.5,iType41));
  uPpl0=iPpl041;uPpl1=iPpl141;uPpl2=iPpl241;vType41=iType41;
  vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
  #include <logdepthbuf_vertex>
 }`;
 const uniforms={tBack:{value:atlanti.tb},tMid:{value:atlanti.tm},tPpl:{value:atlanti.tp},uD:{value:3.6},uNight:o.notte,uTime:o.tempo,uHidePpl:o.nascondiPersone};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs});mat.name='41: interni nuovi';mat.userData.noPastello=1;
 const geo=new T.PlaneGeometry(1,1),n=o.lotti.length,attr={};
 for(const [name,size]of [['iSize41',2],['iType41',1],['iOpen41',1],['iOff41',1],['iTint41',3],['iPpl041',4],['iPpl141',4],['iPpl241',4]]){attr[name]=new T.InstancedBufferAttribute(new Float32Array(n*size),size);geo.setAttribute(name,attr[name]);}
 attr.iOpen41.setUsage(T.DynamicDrawUsage);
 const mesh=new T.InstancedMesh(geo,mat,n);mesh.name='41: vetrine città nuova';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.raycast=()=>{};mesh.userData.cittaNuova=1;
 const record=[],M=new T.Matrix4(),color=new T.Color();
 o.lotti.forEach((l,i)=>{
  const a=o.aziende[l.ci],tipo=o.tipoInterno((a?.type||'')+' '+(a?.name||'')),idx=Math.max(0,tipi.indexOf(tipo)),t=testi[idx],rot=l.rot||0;
  const isLab=idx>=7;
  const z=l.d*.5+(isLab?.10:.215),y=isLab?1.49:1.5;
  const wV=isLab?Math.max(4.0,Math.min(l.w,9.6)-1.1):Math.max(2.6,Math.min(l.w*.84,13.5)-1.6),hV=isLab?2.54:2.35;
  M.makeRotationY(rot);M.setPosition(l.x+Math.sin(rot)*z,y,l.z+Math.cos(rot)*z);mesh.setMatrixAt(i,M);
  attr.iSize41.setXY(i,wV,hV);attr.iType41.setX(i,idx);attr.iOff41.setX(i,isLab?0:((i*37)%101)/101);
  color.set(a?.color||'#888888');attr.iTint41.setXYZ(i,color.r,color.g,color.b);
  for(const [key,k]of [['p0','iPpl041'],['p1','iPpl141'],['p2','iPpl241']]){const v=t[key]?.toArray?t[key].toArray():t[key];attr[k].setXYZW(i,...v);}
  record.push({ci:l.ci,nome:l.nome,tipo,idx,sched:a?.sched??o.orari(a?.hours||'')});
 });
 mesh.instanceMatrix.needsUpdate=true;
 let chiave='',prossimo=0;
 function aggiorna(){const now=performance.now(),forza=o.forzaNotte();if(now<prossimo&&forza===aggiorna.forza)return;aggiorna.forza=forza;prossimo=now+1000;const ora=o.orologio(),key=ora.day+':'+ora.min+':'+forza;if(key===chiave)return;chiave=key;record.forEach((a,i)=>attr.iOpen41.setX(i,!forza&&o.aperta(a,ora)?1:0));attr.iOpen41.needsUpdate=true;}
 aggiorna();return{mesh,attributi:attr,atlanti,tipi,record,conteggio:n,costruzioneMs:performance.now()-inizio,aggiorna};
}
// --- citta-nuova-41 modulo fine ---
