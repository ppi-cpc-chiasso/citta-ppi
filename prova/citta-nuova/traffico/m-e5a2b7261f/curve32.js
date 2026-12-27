// Raccordi a curvatura limitata: fillet S-C-S o due archi circolari tangenti a un rettilineo (C-S-C).
// Nessuna iterazione o allocazione durante il moto.
const tau=2*Math.PI,mod=a=>(a%tau+tau)%tau;
function sample32(a,segments,vmax,R){
  const pts=[];let x=a[0],z=a[1],h=Math.atan2(a[3],a[2]),s=0;
  pts.push([s,x,z,Math.cos(h),Math.sin(h),vmax]);
  for(const [sign,len] of segments){
    if(len<1e-6)continue;
    const n=Math.max(1,Math.ceil(len/.25));
    for(let i=0;i<n;i++){
      const step=len/n;
      if(sign){const nh=h+sign*step/R;x+=R/sign*(Math.sin(nh)-Math.sin(h));z+=R/sign*(Math.cos(h)-Math.cos(nh));h=nh;}
      else{x+=Math.cos(h)*step;z+=Math.sin(h)*step;}
      s+=step;pts.push([s,x,z,Math.cos(h),Math.sin(h),sign?Math.min(vmax,Math.sqrt(3*R)):vmax]);
    }
  }
  return {pts,L:s,x,z};
}
export function raccordo32(a,b,vmax,R=11,evita=null,massimo=Infinity){
  const h0=Math.atan2(a[3],a[2]),h1=Math.atan2(b[3],b[2]),candidates=[];
  // 1) Fillet diretto S-C-S quando le due semirette si incontrano con spazio sufficiente per raggio R.
  const det=a[2]*b[3]-a[3]*b[2];
  if(Math.abs(det)>1e-4){
    const rx=b[0]-a[0],rz=b[1]-a[1];
    const u=(rx*b[3]-rz*b[2])/det,v=(rx*a[3]-rz*a[2])/det;
    let dH=h1-h0;while(dH>Math.PI)dH-=tau;while(dH<-Math.PI)dH+=tau;
    const sign=dH>=0?1:-1,ang=Math.abs(dH),tDist=R*Math.tan(ang/2);
    if(ang>1e-3&&ang<Math.PI-0.05&&u>=tDist-1e-3&&-v>=tDist-1e-3){
      const d0=Math.max(0,u-tDist),d1=Math.max(0,-v-tDist);
      const res=sample32(a,[[0,d0],[sign,R*ang],[0,d1]],vmax,R);
      if(res.L<=massimo&&Math.hypot(res.x-b[0],res.z-b[1])<=.01&&(!evita||!res.pts.some(q=>evita(q[1],q[2],q[3],q[4]))))candidates.push(res);
    }
  }
  // 2) Raccordi Dubins C-S-C (quattro combinazioni dei versi).
  for(const s0 of [-1,1])for(const s1 of [-1,1]){
    const c0=[a[0]-s0*R*Math.sin(h0),a[1]+s0*R*Math.cos(h0)],c1=[b[0]-s1*R*Math.sin(h1),b[1]+s1*R*Math.cos(h1)],dx=c1[0]-c0[0],dz=c1[1]-c0[1],D=Math.hypot(dx,dz),off=(s0-s1)*R;
    if(D<Math.abs(off)+1e-6)continue;
    const theta=Math.atan2(dz,dx)+Math.asin(off/D),length=Math.sqrt(D*D-off*off),ang0=mod(s0*(theta-h0)),ang1=mod(s1*(h1-theta));
    if(length+R*(ang0+ang1)>massimo)continue;
    const res=sample32(a,[[s0,R*ang0],[0,length],[s1,R*ang1]],vmax,R);
    if(Math.hypot(res.x-b[0],res.z-b[1])>.01)continue;
    if(evita&&res.pts.some(q=>evita(q[1],q[2],q[3],q[4])))continue;
    candidates.push(res);
  }
  candidates.sort((a,b)=>a.L-b.L);
  if(!candidates.length)throw new Error('Raccordo 32: nessuna traiettoria a raggio '+R);
  const {pts,L}=candidates[0],n=pts.length,lut=new Uint16Array(Math.ceil(L/2)+1);let i=0;
  for(let k=0;k<lut.length;k++){while(i<n-2&&pts[i+1][0]<k*2)i++;lut[k]=i;}
  return {nPunti:n,lunghezza:L,s:Float32Array.from(pts,p=>p[0]),x:Float32Array.from(pts,p=>p[1]),z:Float32Array.from(pts,p=>p[2]),tx:Float32Array.from(pts,p=>p[3]),tz:Float32Array.from(pts,p=>p[4]),vCurva:Float32Array.from(pts,p=>p[5]),lutPasso:2,lutIdx:lut,raggio32:R};
}
