// --- citta-nuova-32 curve-import inizio ---
import {raccordo32} from "./curve32.js";
// --- citta-nuova-32 curve-import fine ---
// --- citta-nuova-35 import-mini inizio ---
import {raccordo32 as raccordoBase35} from "./curve32.js";
import {traiettorie70} from "./raccordi70.js";
// --- citta-nuova-35 import-mini fine ---
// --- citta-nuova-33 flag-rotonde-decl inizio ---
let _usa33Rotonde = false;
// --- citta-nuova-33 flag-rotonde-decl fine ---
// Passo 3 - Rotonde: anello antiorario, raccordi tangenti ingresso/uscita e precedenza (moduli ES)
// Sistema di coordinate: x verso est (+), z verso sud (+), unità = metri.

const RAGGIO_LUT_METRI = 2.0;
const VELOCITA_ANELLO = 7.0; // m/s
const VELOCITA_RACCORDO = 6.5; // m/s

function clampa(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function normalizzaAngolo2Pi(ang) {
  const duePi = Math.PI * 2;
  let a = ang % duePi;
  if (a < 0) a += duePi;
  return a;
}

function creaTrattoHermite(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, vLimite, pesoTangente = 0.32) {
  const dist = Math.hypot(p1x - p0x, p1z - p0z);
  const lambda = clampa(dist * pesoTangente, 1.8, 10.0);

  const c1x = p0x + t0x * lambda;
  const c1z = p0z + t0z * lambda;
  const c2x = p1x - t1x * lambda;
  const c2z = p1z - t1z * lambda;

  const passiEval = Math.max(10, Math.ceil(dist / 0.75));
  const rawX = new Float64Array(passiEval + 1);
  const rawZ = new Float64Array(passiEval + 1);
  const rawS = new Float64Array(passiEval + 1);

  rawX[0] = p0x;
  rawZ[0] = p0z;
  rawS[0] = 0;

  for (let i = 1; i <= passiEval; i++) {
    const u = i / passiEval;
    const om = 1 - u;
    const b0 = om * om * om;
    const b1 = 3 * om * om * u;
    const b2 = 3 * om * u * u;
    const b3 = u * u * u;
    const x = b0 * p0x + b1 * c1x + b2 * c2x + b3 * p1x;
    const z = b0 * p0z + b1 * c1z + b2 * c2z + b3 * p1z;
    rawX[i] = x;
    rawZ[i] = z;
    rawS[i] = rawS[i - 1] + Math.hypot(x - rawX[i - 1], z - rawZ[i - 1]);
  }

  rawX[passiEval] = p1x;
  rawZ[passiEval] = p1z;
  rawS[passiEval] = rawS[passiEval - 1] + Math.hypot(p1x - rawX[passiEval - 1], p1z - rawZ[passiEval - 1]);

  const lunghezza = rawS[passiEval];
// --- citta-nuova-33 passo-hermite-0 inizio ---
  if (!_usa33Rotonde) {
// --- citta-nuova-33 passo-hermite-0 fine ---
  const nPunti = Math.max(2, Math.ceil(lunghezza / 1.4) + 1);
// --- citta-nuova-33 passo-hermite-1 inizio ---
  }
  const nPunti = _usa33Rotonde ? Math.max(3, Math.ceil(lunghezza / 0.5) + 1) : Math.max(2, Math.ceil(lunghezza / 1.4) + 1);
// --- citta-nuova-33 passo-hermite-1 fine ---

  const sArr = new Float32Array(nPunti);
  const xArr = new Float32Array(nPunti);
  const zArr = new Float32Array(nPunti);
  const txArr = new Float32Array(nPunti);
  const tzArr = new Float32Array(nPunti);
  const vArr = new Float32Array(nPunti);

  let seg = 0;
  for (let i = 0; i < nPunti; i++) {
    const st = i === nPunti - 1 ? lunghezza : (i / (nPunti - 1)) * lunghezza;
    while (seg < passiEval - 1 && rawS[seg + 1] < st) seg++;
    const ds = rawS[seg + 1] - rawS[seg];
    const u = ds > 1e-6 ? clampa((st - rawS[seg]) / ds, 0, 1) : 0;
    sArr[i] = st;
    xArr[i] = rawX[seg] + (rawX[seg + 1] - rawX[seg]) * u;
    zArr[i] = rawZ[seg] + (rawZ[seg + 1] - rawZ[seg]) * u;
    vArr[i] = vLimite;
  }

  txArr[0] = t0x;
  tzArr[0] = t0z;
  txArr[nPunti - 1] = t1x;
  tzArr[nPunti - 1] = t1z;
  for (let i = 1; i < nPunti - 1; i++) {
    const dx = xArr[i + 1] - xArr[i - 1];
    const dz = zArr[i + 1] - zArr[i - 1];
    const len = Math.hypot(dx, dz) || 1;
    txArr[i] = dx / len;
    tzArr[i] = dz / len;
  }

  const lutCount = Math.max(1, Math.floor(lunghezza / RAGGIO_LUT_METRI) + 1);
  const lutIdx = new Uint16Array(lutCount);
  let ptr = 0;
  for (let k = 0; k < lutCount; k++) {
    const sq = k * RAGGIO_LUT_METRI;
    while (ptr < nPunti - 2 && sArr[ptr + 1] < sq) ptr++;
    lutIdx[k] = ptr;
  }

  return {
    nPunti,
    lunghezza,
    s: sArr,
    x: xArr,
    z: zArr,
    tx: txArr,
    tz: tzArr,
    vCurva: vArr,
    lutPasso: RAGGIO_LUT_METRI,
    lutIdx
  };
}

function creaArcoAnelloAntiorario(cx, cz, rCorsia, thetaInizio, thetaFine, vLimite) {
  let delta = normalizzaAngolo2Pi(thetaInizio - thetaFine);
  if (delta < 1e-4) delta = Math.PI * 2;

  const lunghezza = delta * rCorsia;
// --- citta-nuova-33 passo-arco-0 inizio ---
  if (!_usa33Rotonde) {
// --- citta-nuova-33 passo-arco-0 fine ---
  const nPunti = Math.max(4, Math.ceil(lunghezza / 1.5) + 1);
// --- citta-nuova-33 passo-arco-1 inizio ---
  }
  const nPunti = _usa33Rotonde ? Math.max(4, Math.ceil(lunghezza / 0.5) + 1) : Math.max(4, Math.ceil(lunghezza / 1.5) + 1);
// --- citta-nuova-33 passo-arco-1 fine ---

  const sArr = new Float32Array(nPunti);
  const xArr = new Float32Array(nPunti);
  const zArr = new Float32Array(nPunti);
  const txArr = new Float32Array(nPunti);
  const tzArr = new Float32Array(nPunti);
  const vArr = new Float32Array(nPunti);

  for (let i = 0; i < nPunti; i++) {
    const u = i / (nPunti - 1);
    const theta = thetaInizio - u * delta;
    sArr[i] = u * lunghezza;
    xArr[i] = cx + rCorsia * Math.cos(theta);
    zArr[i] = cz + rCorsia * Math.sin(theta);
    txArr[i] = Math.sin(theta);
    tzArr[i] = -Math.cos(theta);
    vArr[i] = vLimite;
  }

  const lutCount = Math.max(1, Math.floor(lunghezza / RAGGIO_LUT_METRI) + 1);
  const lutIdx = new Uint16Array(lutCount);
  let ptr = 0;
  for (let k = 0; k < lutCount; k++) {
    const sq = k * RAGGIO_LUT_METRI;
    while (ptr < nPunti - 2 && sArr[ptr + 1] < sq) ptr++;
    lutIdx[k] = ptr;
  }

  return {
    nPunti,
    lunghezza,
    s: sArr,
    x: xArr,
    z: zArr,
    tx: txArr,
    tz: tzArr,
    vCurva: vArr,
    lutPasso: RAGGIO_LUT_METRI,
    lutIdx,
    thetaInizio: normalizzaAngolo2Pi(thetaInizio),
    thetaFine: normalizzaAngolo2Pi(thetaFine),
    deltaAngolo: delta
  };
}

/**
 * Compila tutte le rotonde di `rete`.
 */
export function compilaRotonde(rete) {
// --- citta-nuova-34 generatore-compilaRotonde inizio ---
  const it34=passiCompilaRotonde34(rete);let r34;do{r34=it34.next();}while(!r34.done);return r34.value;
}
export function* passiCompilaRotonde34(rete) {
// --- citta-nuova-34 generatore-compilaRotonde fine ---
// --- citta-nuova-33 flag-rotonde inizio ---
  _usa33Rotonde = !!rete.viabilita32;
// --- citta-nuova-33 flag-rotonde fine ---
  const rotonde = [];
  const rotondeMap = new Map();

  for (const nodo of rete.nodi) {
// --- citta-nuova-34 pausa-compilaRotonde-0 inizio ---
    yield; _usa33Rotonde=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaRotonde-0 fine ---
    if (nodo.tipo !== 'rotonda') continue;

// --- citta-nuova-35 raccordo-mini inizio ---
// --- citta-nuova-39 raccordi-coerenti-prima inizio ---
/*
// --- citta-nuova-39 raccordi-coerenti-prima fine ---
    const raccordo32=(a,b,v,R,evita)=>raccordoBase35(a,b,v,nodo.mini35?4.5:R,nodo.mini35?(x,z,tx,tz)=>{for(const l of [-2.7,0,2.7])for(const w of [-1.1,1.1])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<nodo.isola35+.22)return true;return false;}:evita);
// --- citta-nuova-39 raccordi-coerenti-dopo inizio ---
*/
    const raccordo32=(a,b,v,R,evita)=>raccordoBase35(a,b,v,nodo.mini35?4.5:rete.viabilita39&&(['j-ovest','j-centro','x-diag','r-ne'].includes(nodo.id)||nodo.rotonda56)?8:R,nodo.mini35?(x,z,tx,tz)=>{for(const l of [-2.7,0,2.7])for(const w of [-1.1,1.1])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<nodo.isola35+.22)return true;return false;}:evita);
// --- citta-nuova-39 raccordi-coerenti-dopo fine ---
// --- citta-nuova-35 raccordo-mini fine ---
    const rEsterno = nodo.raggio || 16;
    const cordoli = rete.cordoli70?.get(nodo.id);
    const rCorsia = nodo.id==='j-arco'?rEsterno-(cordoli?3.7:3):Math.max(6.5, rEsterno - 2.5);

    const ramiMap = new Map();
    for (const idIn of nodo.trattiEntranti) {
      const tr = rete.tratti[idIn];
      if (!ramiMap.has(tr.stradaId)) {
        ramiMap.set(tr.stradaId, { stradaId: tr.stradaId, entranti: [], uscenti: [] });
      }
      ramiMap.get(tr.stradaId).entranti.push(tr);
    }
    for (const idOut of nodo.trattiUscenti) {
      const tr = rete.tratti[idOut];
      if (!ramiMap.has(tr.stradaId)) {
        ramiMap.set(tr.stradaId, { stradaId: tr.stradaId, entranti: [], uscenti: [] });
      }
      ramiMap.get(tr.stradaId).uscenti.push(tr);
    }

    const rami = Array.from(ramiMap.values());
    if (rami.length === 0) continue;

    for (const ramo of rami) {
      let vx = 0;
      let vz = 0;
      if (ramo.uscenti.length > 0) {
        const u = ramo.uscenti[0];
        vx = u.tx[0];
        vz = u.tz[0];
      } else {
        const e = ramo.entranti[0];
        vx = -e.tx[e.nPunti - 1];
        vz = -e.tz[e.nPunti - 1];
      }
      ramo.angoloRamo = normalizzaAngolo2Pi(Math.atan2(vz, vx));
    }

    rami.sort((a, b) => b.angoloRamo - a.angoloRamo);

    const kRami = rami.length;
// --- citta-nuova-32 angolo-raccordo inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 angolo-raccordo fine ---
    const semiOffsetAng = clampa(4.4 / rCorsia, 0.22, 0.45);
// --- citta-nuova-32 angolo-raccordo32 inizio ---
    }
    const gaps=rami.map((r,i)=>normalizzaAngolo2Pi(r.angoloRamo-rami[(i+1)%rami.length].angoloRamo));
    const semiOffsetAng=rete.viabilita32?Math.min(Math.asin(17.5/(rCorsia+12)),Math.min(...gaps)*.42):clampa(4.4/rCorsia,.22,.45);
// --- citta-nuova-32 angolo-raccordo32 fine ---

    for (let i = 0; i < kRami; i++) {
// --- citta-nuova-34 pausa-compilaRotonde-1 inizio ---
    yield; _usa33Rotonde=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaRotonde-1 fine ---
      const r = rami[i];
      r.indice = i;
      r.thetaUscita = normalizzaAngolo2Pi(r.angoloRamo + semiOffsetAng);
      r.thetaIngresso = normalizzaAngolo2Pi(r.angoloRamo - semiOffsetAng);
      if (cordoli) {
        const cerca = lato => {
          const separa = nodo.id==='x-diag' || nodo.id==='r-nord';
          const settore = separa ? gaps[lato<0?i:(i+kRami-1)%kRami]*.48 : 1.3;
          const via71 = cordoli.vie?.get(r.stradaId) || null;
          return traiettorie70(nodo,r,rCorsia,lato,cordoli.spigoli,cordoli.rIsola,VELOCITA_RACCORDO,settore,via71)
            ?? (separa ? traiettorie70(nodo,r,rCorsia,lato,cordoli.spigoli,cordoli.rIsola,VELOCITA_RACCORDO,1.3,via71) : null);
        };
        const ingresso = cerca(-1);
        const uscita = cerca(1);
        if (!ingresso || !uscita) throw Error('Sagoma fuori dal raccordo a '+nodo.id+' su '+r.stradaId);
        r.thetaIngresso = ingresso.theta;
        r.thetaUscita = uscita.theta;
        r.curve70 = new Map([...ingresso.curve,...uscita.curve]);
        r.raccordiIngressoIds = [];
        r.raccordiUscitaIds = [];
        continue;
      }
// --- citta-nuova-32 tangenti-rotonda inizio ---
      if(rete.viabilita32){
        const outerIn=r.entranti.at(-1),outerOut=r.uscenti.at(-1),k=outerIn.nPunti-1;
        const evita=(x,z,tx,tz)=>{for(const l of [-6.3,0,6.3])for(const w of [-1.6,1.6])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<nodo.raggio*.58+.22)return true;return false;};
        for(const dir of [-1,1]){let best=null;
          for(const off of [.45,.55,.65,.75,.85,.95,1.05,1.15]){
            const theta=normalizzaAngolo2Pi(r.angoloRamo+dir*off),q=[nodo.x+rCorsia*Math.cos(theta),nodo.z+rCorsia*Math.sin(theta),Math.sin(theta),-Math.cos(theta)];
            const a=dir<0?[outerIn.x[k],outerIn.z[k],outerIn.tx[k],outerIn.tz[k]]:q,b=dir<0?q:[outerOut.x[0],outerOut.z[0],outerOut.tx[0],outerOut.tz[0]];
            try{const g=raccordo32(a,b,VELOCITA_RACCORDO,11,evita);if(!best||g.lunghezza<best.l)best={theta,l:g.lunghezza};}catch{}
          }
          // Sulla corda di 45 m il blocco sotto cerca tangenti con raggi distinti ai due estremi.
          const cordaCorta=rete.viabilita35&&r.stradaId==='viale-ovest-3'&&(nodo.id==='j-arco'||nodo.id==='r-ovest');
          if(!best){if(!cordaCorta&&!nodo.rotonda56)throw new Error('Rotonda 32 senza raccordo '+nodo.id);}
          else if(dir<0)r.thetaIngresso=best.theta;else r.thetaUscita=best.theta;
        }
      }
// --- citta-nuova-32 tangenti-rotonda fine ---
// --- citta-nuova-35 tangenti-tutte-corsie inizio ---
      if(rete.viabilita35){
// --- citta-nuova-39 raggio-raccordi-prima inizio ---
/*
// --- citta-nuova-39 raggio-raccordi-prima fine ---
        const R=nodo.mini35?4.5:11,halfL=nodo.mini35?2.7:6.3,halfW=nodo.mini35?1.1:1.6,isola=nodo.isola35??nodo.raggio*.58;
// --- citta-nuova-39 raggio-raccordi-dopo inizio ---
*/
        // La corda corta riserva più spazio a j-arco, dove l'ingresso richiede 10 m.
        const cordaCorta=r.stradaId==='viale-ovest-3'&&(nodo.id==='j-arco'||nodo.id==='r-ovest');
        const R=nodo.id==='j-arco'?(cordaCorta?10:11):nodo.mini35||cordaCorta||nodo.rotonda56?4.5:rete.viabilita39&&(['j-ovest','j-centro','x-diag','r-ne'].includes(nodo.id)||nodo.rotonda56)?8:11,halfL=nodo.mini35?2.7:6.3,halfW=nodo.mini35?1.1:1.6,isola=nodo.isola35??nodo.raggio*.58;
// --- citta-nuova-39 raggio-raccordi-dopo fine ---
        const evita=(x,z,tx,tz)=>{for(const l of [-halfL,0,halfL])for(const w of [-halfW,halfW])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<isola+.22)return true;return false;};
        for(const dir of [-1,1]){let best=null;
// --- citta-nuova-39 settori-prima inizio ---
/*
// --- citta-nuova-39 settori-prima fine ---
          for(let k=7;k<=24;k++){
// --- citta-nuova-39 settori-dopo inizio ---
*/
          for(let k=rete.viabilita39?1:7;k<=24;k++){
            if(rete.viabilita39&&(['j-ovest','j-centro','x-diag','r-ne'].includes(nodo.id)||nodo.rotonda56)&&kRami>1&&k*.05>gaps[dir<0?i:(i+kRami-1)%kRami]*.48)continue;
// --- citta-nuova-39 settori-dopo fine ---
            const theta=normalizzaAngolo2Pi(r.angoloRamo+dir*k*.05),q=[nodo.x+rCorsia*Math.cos(theta),nodo.z+rCorsia*Math.sin(theta),Math.sin(theta),-Math.cos(theta)];let costo=0,ok=true;
            for(const lane of dir<0?r.entranti:r.uscenti){const j=dir<0?lane.nPunti-1:0,p=[lane.x[j],lane.z[j],lane.tx[j],lane.tz[j]];
              try{const g=raccordo32(dir<0?p:q,dir<0?q:p,VELOCITA_RACCORDO,R,evita);costo=Math.max(costo,g.lunghezza);}catch{ok=false;break;}}
            if(ok&&(!best||costo<best.costo))best={theta,costo};
          }
          if(!best||best.costo>55)throw Error('Innesto 35 non realizzabile '+nodo.id+' '+r.stradaId);
          if(dir<0)r.thetaIngresso=best.theta;else r.thetaUscita=best.theta;
        }
      }
// --- citta-nuova-35 tangenti-tutte-corsie fine ---
      r.raccordiIngressoIds = [];
      r.raccordiUscitaIds = [];
    }

    const archi = [];
    for (let i = 0; i < kRami; i++) {
// --- citta-nuova-34 pausa-compilaRotonde-1 inizio ---
    yield; _usa33Rotonde=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaRotonde-1 fine ---
      const rCurr = rami[i];
      const rNext = rami[(i + 1) % kRami];

      const geomIntra = creaArcoAnelloAntiorario(
        nodo.x,
        nodo.z,
        rCorsia,
        rCurr.thetaUscita,
        rCurr.thetaIngresso,
        VELOCITA_ANELLO
      );
      const arcoIntra = {
        id: rete.tratti.length,
        tipo: 2,
        rotondaId: nodo.id,
        rotondaIdx: rotonde.length,
        indiceArco: archi.length,
        ramoUscitaDopoId: -1,
        ramoIngressoAllaFineId: rCurr.indice,
        prossimoArcoId: -1,
        vLimite: VELOCITA_ANELLO,
        ...geomIntra,
        zebre: [],
        varchiBici: [],
        fermateBus: [],
        passaggiLivello: [],
        veicoli: []
      };
      rete.tratti.push(arcoIntra);
      archi.push(arcoIntra);

      const geomInter = creaArcoAnelloAntiorario(
        nodo.x,
        nodo.z,
        rCorsia,
        rCurr.thetaIngresso,
        rNext.thetaUscita,
        VELOCITA_ANELLO
      );
      const arcoInter = {
        id: rete.tratti.length,
        tipo: 2,
        rotondaId: nodo.id,
        rotondaIdx: rotonde.length,
        indiceArco: archi.length,
        ramoUscitaDopoId: rNext.indice,
        ramoIngressoAllaFineId: -1,
        prossimoArcoId: -1,
        vLimite: VELOCITA_ANELLO,
        ...geomInter,
        zebre: [],
        varchiBici: [],
        fermateBus: [],
        passaggiLivello: [],
        veicoli: []
      };
      rete.tratti.push(arcoInter);
      archi.push(arcoInter);

      rCurr.arcoIngressoId = arcoInter.id;
      rNext.arcoPrimaUscitaId = arcoInter.id;
    }

// --- citta-nuova-32 ordine-anello inizio ---
    if(rete.viabilita32){
      // Ordina TUTTI i punti tangenti lungo il cerchio: i bracci vicini possono
      // avere ingresso/uscita intercalati, senza archi che rifanno un giro intero.
      const events=rami.flatMap(r=>[{r,t:r.thetaIngresso,in:true},{r,t:r.thetaUscita,in:false}]).sort((a,b)=>b.t-a.t);
      for(let i=0;i<events.length;i++){
        const a=events[i],b=events[(i+1)%events.length],tr=archi[i];
        Object.assign(tr,creaArcoAnelloAntiorario(nodo.x,nodo.z,rCorsia,a.t,b.t,Math.min(VELOCITA_ANELLO,Math.sqrt(3*rCorsia))));
        tr.ramoUscitaDopoId=b.in?-1:b.r.indice;tr.ramoIngressoAllaFineId=b.in?b.r.indice:-1;
        if(a.in)a.r.arcoIngressoId=tr.id;if(!b.in)b.r.arcoPrimaUscitaId=tr.id;
      }
    }
// --- citta-nuova-32 ordine-anello fine ---
    for (let a = 0; a < archi.length; a++) {
      archi[a].prossimoArcoId = archi[(a + 1) % archi.length].id;
    }

    const raccordiIngresso = [];
    const raccordiUscita = [];

    for (let i = 0; i < kRami; i++) {
// --- citta-nuova-34 pausa-compilaRotonde-1 inizio ---
    yield; _usa33Rotonde=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaRotonde-1 fine ---
      const r = rami[i];
      // Stesso raggio usato per scegliere le tangenti.
      const cordaCorta = r.stradaId==='viale-ovest-3';
      const raggioRaccordo = nodo.id==='j-arco'?(cordaCorta?10:11):cordaCorta&&nodo.id==='r-ovest'?4.5:11;
      const pAnelloInX = nodo.x + rCorsia * Math.cos(r.thetaIngresso);
      const pAnelloInZ = nodo.z + rCorsia * Math.sin(r.thetaIngresso);
      const tAnelloInX = Math.sin(r.thetaIngresso);
      const tAnelloInZ = -Math.cos(r.thetaIngresso);

      const entrantiOrdinate = r.entranti.slice().sort((a, b) => a.indiceCorsia - b.indiceCorsia);
      for (let cIdx = 0; cIdx < entrantiOrdinate.length; cIdx++) {
        const inLn = entrantiOrdinate[cIdx];
        const nP = inLn.nPunti;

        const geomIn = creaTrattoHermite(
          inLn.x[nP - 1],
          inLn.z[nP - 1],
          inLn.tx[nP - 1],
          inLn.tz[nP - 1],
          pAnelloInX,
          pAnelloInZ,
          tAnelloInX,
          tAnelloInZ,
          VELOCITA_RACCORDO,
          0.32
        );
// --- citta-nuova-32 curve-ingresso inizio ---
        if(rete.viabilita32)Object.assign(geomIn,r.curve70?.get(inLn.id)??raccordo32([inLn.x[nP-1],inLn.z[nP-1],inLn.tx[nP-1],inLn.tz[nP-1]],[pAnelloInX,pAnelloInZ,tAnelloInX,tAnelloInZ],VELOCITA_RACCORDO,raggioRaccordo,(x,z,tx,tz)=>{
          for(const l of [-6.2,0,6.2])for(const w of [-1.5,1.5])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<nodo.raggio*.58+.22)return true;return false;
        }));
// --- citta-nuova-32 curve-ingresso fine ---
        const raccIn = {
          id: rete.tratti.length,
          tipo: 3,
          sottoTipo: 'ingresso',
          rotondaId: nodo.id,
          ramoIdx: i,
          indiceCorsia: inLn.indiceCorsia,
          ingressoId: inLn.id,
          uscitaId: r.arcoIngressoId,
          freccia: 1,
          vLimite: VELOCITA_RACCORDO,
          ...geomIn,
          zebre: [],
          varchiBici: [],
          fermateBus: [],
          passaggiLivello: [],
          veicoli: []
        };
        rete.tratti.push(raccIn);
        raccordiIngresso.push(raccIn);
        inLn.raccordoRotondaId = raccIn.id;
        r.raccordiIngressoIds.push(raccIn.id);
// --- citta-nuova-74 zona-conflitto-raccordo inizio ---
        let sConf74 = raccIn.lunghezza;
        let thetaConf74 = r.thetaIngresso;
        for (let pIdx = 0; pIdx < raccIn.nPunti; pIdx++) {
          const dCentro = Math.hypot(raccIn.x[pIdx] - nodo.x, raccIn.z[pIdx] - nodo.z);
          if (Math.abs(dCentro - rCorsia) <= 2.45) {
            sConf74 = raccIn.s[pIdx];
            thetaConf74 = normalizzaAngolo2Pi(Math.atan2(raccIn.z[pIdx] - nodo.z, raccIn.x[pIdx] - nodo.x));
            break;
          }
        }
        const dAngZona = normalizzaAngolo2Pi(thetaConf74 - r.thetaIngresso);
        raccIn.sConflitto74 = sConf74;
        raccIn.thetaConflitto74 = dAngZona < Math.PI ? thetaConf74 : r.thetaIngresso;
        raccIn.arcZona74 = dAngZona < Math.PI ? dAngZona * rCorsia : 0;
// --- citta-nuova-74 zona-conflitto-raccordo fine ---
      }
      if (r.raccordiIngressoIds.length > 0) {
        r.raccordoIngressoId = r.raccordiIngressoIds[0];
      }

      const pAnelloOutX = nodo.x + rCorsia * Math.cos(r.thetaUscita);
      const pAnelloOutZ = nodo.z + rCorsia * Math.sin(r.thetaUscita);
      const tAnelloOutX = Math.sin(r.thetaUscita);
      const tAnelloOutZ = -Math.cos(r.thetaUscita);

      const uscentiOrdinate = r.uscenti.slice().sort((a, b) => a.indiceCorsia - b.indiceCorsia);
      for (let uIdx = 0; uIdx < uscentiOrdinate.length; uIdx++) {
        const outLn = uscentiOrdinate[uIdx];

        const geomOut = creaTrattoHermite(
          pAnelloOutX,
          pAnelloOutZ,
          tAnelloOutX,
          tAnelloOutZ,
          outLn.x[0],
          outLn.z[0],
          outLn.tx[0],
          outLn.tz[0],
          VELOCITA_RACCORDO,
          0.32
        );
// --- citta-nuova-32 curve-uscita inizio ---
        if(rete.viabilita32)Object.assign(geomOut,r.curve70?.get(outLn.id)??raccordo32([pAnelloOutX,pAnelloOutZ,tAnelloOutX,tAnelloOutZ],[outLn.x[0],outLn.z[0],outLn.tx[0],outLn.tz[0]],VELOCITA_RACCORDO,raggioRaccordo,(x,z,tx,tz)=>{
          for(const l of [-6.2,0,6.2])for(const w of [-1.5,1.5])if(Math.hypot(x+tx*l-tz*w-nodo.x,z+tz*l+tx*w-nodo.z)<nodo.raggio*.58+.22)return true;return false;
        }));
// --- citta-nuova-32 curve-uscita fine ---
        const raccOut = {
          id: rete.tratti.length,
          tipo: 3,
          sottoTipo: 'uscita',
          rotondaId: nodo.id,
          ramoIdx: i,
          indiceCorsia: outLn.indiceCorsia,
          ingressoId: r.arcoPrimaUscitaId,
          uscitaId: outLn.id,
          freccia: 1,
          vLimite: VELOCITA_RACCORDO,
          ...geomOut,
          zebre: [],
          varchiBici: [],
          fermateBus: [],
          passaggiLivello: [],
          veicoli: []
        };
        rete.tratti.push(raccOut);
        raccordiUscita.push(raccOut);
        outLn.raccordoRotondaUscitaId = raccOut.id;
        r.raccordiUscitaIds.push(raccOut.id);
// --- citta-nuova-74 zona-uscita-raccordo inizio ---
        let sLib74 = Math.min(6.5, raccOut.lunghezza);
        for (let pIdx = 0; pIdx < raccOut.nPunti; pIdx++) {
          const dCentro = Math.hypot(raccOut.x[pIdx] - nodo.x, raccOut.z[pIdx] - nodo.z);
          if (Math.abs(dCentro - rCorsia) > 2.45) {
            sLib74 = raccOut.s[pIdx];
            break;
          }
        }
        raccOut.sLibero74 = sLib74;
// --- citta-nuova-74 zona-uscita-raccordo fine ---
      }
      if (r.raccordiUscitaIds.length > 0) {
        r.raccordoUscitaId = r.raccordiUscitaIds[0];
      }
      delete r.curve70;
    }

    const rotObj = {
      id: nodo.id,
      nodoIdx: nodo.idx,
      cx: nodo.x,
      cz: nodo.z,
      rEsterno,
      rCorsia,
      circonferenza: Math.PI * 2 * rCorsia,
      rami,
      archi,
      raccordiIngresso,
      raccordiUscita
    };

    rotonde.push(rotObj);
    rotondeMap.set(nodo.id, rotObj);
  }

  rete.rotonde = rotonde;
  rete.rotondeMap = rotondeMap;
  return rotonde;
}

/**
 * Cerca a zero allocazioni il veicolo più vicino davanti a `veicolo` lungo la rotonda
 * fino a `orizzonteMetri` (default 24 m), includendo:
 * - il tratto corrente (arco anello o raccordo di ingresso/uscita),
 * - gli archi successivi dell'anello (o raccordo di uscita se il veicolo esce),
 * - i veicoli sui raccordi di uscita nei primi ~6.5 m dal punto di uscita (dove il raccordo
 *   è ancora quasi sovrapposto all'anello),
 * - i veicoli sui raccordi di ingresso che confluiscono negli archi davanti (fino a 8.0 m dalla fine).
 */
// --- citta-nuova-74 precedenza-e-inseguimento-rotonda inizio ---
function veicoloIgnorato74(a, veicolo) {
  return !a || a === veicolo || (a.fantasma && !a.inAtterraggio);
}

function raccordoDiVeicolo74(rotonda, indiceRamoIngresso, veicolo, rete) {
  const tr = veicolo && veicolo.tratto;
  if (tr && tr.tipo === 3 && tr.sottoTipo === 'ingresso') return tr;
  if (tr && typeof tr.raccordoRotondaId === 'number') return rete.tratti[tr.raccordoRotondaId] || null;
  const ramoIn = rotonda.rami[indiceRamoIngresso];
  return ramoIn && typeof ramoIn.raccordoIngressoId === 'number' ? rete.tratti[ramoIn.raccordoIngressoId] || null : null;
}

function tempoPercorso74(dist, v0, vMax, acc) {
  if (dist <= 0) return 0;
  const vStart = v0 > 0 ? Math.min(v0, vMax) : 0;
  const dAcc = (vMax * vMax - vStart * vStart) / (2 * acc);
  if (dist <= dAcc) {
    return (-vStart + Math.sqrt(vStart * vStart + 2 * acc * dist)) / acc;
  }
  return (vMax - vStart) / acc + (dist - dAcc) / vMax;
}

export function distanzaDavantiInRotonda(rotonda, veicolo, rete, out, orizzonteMetri = 24.0) {
  let minGap = Infinity;
  let velDavanti = 0;

  const tr = veicolo.tratto;
  const lungoV = veicolo._lungo || 2.2;
  const maxArco = Math.min(orizzonteMetri, rotonda.circonferenza * 0.45);

  // 1. Stesso tratto (già ordinato per s crescente)
  const vList = tr.veicoli;
  for (let i = 0; i < vList.length; i++) {
    if (vList[i] === veicolo) {
      for (let k = i + 1; k < vList.length; k++) {
        const dav = vList[k];
        if (veicoloIgnorato74(dav, veicolo)) continue;
        const gap = dav.s - veicolo.s - (lungoV + (dav._lungo || 2.2));
        if (gap < minGap) {
          minGap = gap;
          velDavanti = dav.v;
        }
        break;
      }
      break;
    }
  }

  // Helper per controllare i raccordi di uscita agganciati alla fine di un arco `arcoUscita`
  function controllaRaccordiUscitaSuArco(arcoUscita, distFinoFineArco) {
    if (!arcoUscita || arcoUscita.ramoUscitaDopoId < 0) return;
    const ramoOut = rotonda.rami[arcoUscita.ramoUscitaDopoId];
    if (!ramoOut || !ramoOut.raccordiUscitaIds) return;
    for (let k = 0; k < ramoOut.raccordiUscitaIds.length; k++) {
      const raccOut = rete.tratti[ramoOut.raccordiUscitaIds[k]];
      if (!raccOut || raccOut === tr) continue;
      const sogliaOut = Math.max(6.5, raccOut.sLibero74 || 6.5);
      for (let j = 0; j < raccOut.veicoli.length; j++) {
        const uVeic = raccOut.veicoli[j];
        if (veicoloIgnorato74(uVeic, veicolo)) continue;
        if (uVeic.s <= sogliaOut) {
          const gap = distFinoFineArco + uVeic.s - (lungoV + (uVeic._lungo || 2.2));
          if (gap < minGap) {
            minGap = gap;
            velDavanti = uVeic.v;
          }
        }
      }
    }
  }

  // Se il veicolo è sull'ultimo arco prima di un raccordo di uscita, controlla subito quel raccordo
  if (tr.tipo === 2) {
    controllaRaccordiUscitaSuArco(tr, tr.lunghezza - veicolo.s);
  }

  // 2. Attraversamento multi-arco davanti fino a `orizzonteMetri`
  let distAccumulata = tr.lunghezza - veicolo.s;
  let currTr = tr;
  let passi = 0;

  while (distAccumulata < orizzonteMetri && passi < 6) {
    passi++;
    let nextTr = null;
    if (currTr.tipo === 3 && currTr.sottoTipo === 'ingresso') {
      nextTr = rete.tratti[currTr.uscitaId] || null;
    } else if (currTr.tipo === 2) {
      if (currTr.ramoUscitaDopoId === veicolo.uscitaRotonda) {
        const ramoOut = rotonda.rami[veicolo.uscitaRotonda];
        const idOut = ramoOut ? (ramoOut.raccordiUscitaIds[0] ?? ramoOut.raccordoUscitaId) : -1;
        nextTr = rete.tratti[idOut] || null;
        // Nei primi metri del raccordo di uscita la sagoma sfiora ancora l'inizio dell'arco successivo dell'anello.
        const arcoCont = rete.tratti[currTr.prossimoArcoId];
        if (arcoCont && arcoCont.veicoli.length > 0) {
          const sogliaCont = Math.max(6.5, (nextTr && nextTr.sLibero74) || 6.5);
          for (let k = 0; k < arcoCont.veicoli.length; k++) {
            const cVeic = arcoCont.veicoli[k];
            if (veicoloIgnorato74(cVeic, veicolo)) continue;
            if (cVeic.s <= sogliaCont) {
              const gap = distAccumulata + cVeic.s - (lungoV + (cVeic._lungo || 2.2));
              if (gap < minGap) {
                minGap = gap;
                velDavanti = cVeic.v;
              }
            }
            break;
          }
        }
      } else {
        nextTr = rete.tratti[currTr.prossimoArcoId] || null;
      }
    } else if (currTr.tipo === 3 && currTr.sottoTipo === 'uscita') {
      nextTr = rete.tratti[currTr.uscitaId] || null;
    }

    if (!nextTr || nextTr === tr) break;

    for (let k = 0; k < nextTr.veicoli.length; k++) {
      const primo = nextTr.veicoli[k];
      if (veicoloIgnorato74(primo, veicolo)) continue;
      const gap = distAccumulata + primo.s - (lungoV + (primo._lungo || 2.2));
      if (gap < minGap) {
        minGap = gap;
        velDavanti = primo.v;
      }
      break;
    }

    if (nextTr.tipo === 2) {
      controllaRaccordiUscitaSuArco(nextTr, distAccumulata + nextTr.lunghezza);
    }

    distAccumulata += nextTr.lunghezza;
    currTr = nextTr;
  }

  // 3. Interazione geometrica nell'anello: veicoli sull'anello vedono chi è già impegnato
  //    nella zona di confluenza di un raccordo di ingresso, e chi sta confluendo vede chi precede sull'anello.
  const thetaV = normalizzaAngolo2Pi(Math.atan2(veicolo.z - rotonda.cz, veicolo.x - rotonda.cx));
  const rCorsia = rotonda.rCorsia;

  if (tr.tipo === 2) {
    const raccordiIn = rotonda.raccordiIngresso;
    for (let r = 0; r < raccordiIn.length; r++) {
      const racc = raccordiIn[r];
      const vRacc = racc.veicoli;
      if (!vRacc.length) continue;
      const sConf = racc.sConflitto74 != null ? racc.sConflitto74 : Math.max(0, racc.lunghezza - 8.0);
      for (let j = 0; j < vRacc.length; j++) {
        const entr = vRacc[j];
        if (veicoloIgnorato74(entr, veicolo)) continue;
        const lEntr = entr._lungo || 2.2;
        if (entr.s < sConf - lEntr - 0.5) continue;
        const thetaE = normalizzaAngolo2Pi(Math.atan2(entr.z - rotonda.cz, entr.x - rotonda.cx));
        const distArco = normalizzaAngolo2Pi(thetaV - thetaE) * rCorsia;
        if (distArco <= 0.1 || distArco >= maxArco) continue;
        const projAvanti = (entr.x - veicolo.x) * veicolo.fx + (entr.z - veicolo.z) * veicolo.fz;
        if (projAvanti < -0.5) continue;
        const gap = distArco - (lungoV + lEntr);
        if (gap < minGap) {
          minGap = gap;
          velDavanti = entr.v;
        }
      }
    }
    // Controlla anche veicoli su qualsiasi raccordo di uscita ancora nella fascia dell'anello
    const raccordiOut = rotonda.raccordiUscita;
    for (let r = 0; r < raccordiOut.length; r++) {
      const rOut = raccordiOut[r];
      const vOut = rOut.veicoli;
      if (!vOut.length) continue;
      const sogliaOut = Math.max(6.5, rOut.sLibero74 || 6.5);
      for (let j = 0; j < vOut.length; j++) {
        const u = vOut[j];
        if (veicoloIgnorato74(u, veicolo) || u.s > sogliaOut) continue;
        const dCentro = Math.hypot(u.x - rotonda.cx, u.z - rotonda.cz);
        if (Math.abs(dCentro - rCorsia) > 2.45) continue;
        const thetaU = normalizzaAngolo2Pi(Math.atan2(u.z - rotonda.cz, u.x - rotonda.cx));
        const distArco = normalizzaAngolo2Pi(thetaV - thetaU) * rCorsia;
        if (distArco <= 0.1 || distArco >= maxArco) continue;
        const projAvanti = (u.x - veicolo.x) * veicolo.fx + (u.z - veicolo.z) * veicolo.fz;
        if (projAvanti < -0.5) continue;
        const gap = distArco - (lungoV + (u._lungo || 2.2));
        if (gap < minGap) {
          minGap = gap;
          velDavanti = u.v;
        }
      }
    }
  } else if (tr.tipo === 3 && tr.sottoTipo === 'ingresso') {
    const sConfSelf = tr.sConflitto74 != null ? tr.sConflitto74 : Math.max(0, tr.lunghezza - 8.0);
    if (veicolo.s >= sConfSelf - lungoV - 1.5) {
      const archi = rotonda.archi;
      for (let i = 0; i < archi.length; i++) {
        const vArco = archi[i].veicoli;
        for (let j = 0; j < vArco.length; j++) {
          const a = vArco[j];
          if (veicoloIgnorato74(a, veicolo)) continue;
          const thetaA = normalizzaAngolo2Pi(Math.atan2(a.z - rotonda.cz, a.x - rotonda.cx));
          const distArco = normalizzaAngolo2Pi(thetaV - thetaA) * rCorsia;
          if (distArco <= 0.1 || distArco >= maxArco) continue;
          const projAvanti = (a.x - veicolo.x) * veicolo.fx + (a.z - veicolo.z) * veicolo.fz;
          if (projAvanti < -0.5) continue;
          const gap = distArco - (lungoV + (a._lungo || 2.2));
          if (gap < minGap) {
            minGap = gap;
            velDavanti = a.v;
          }
        }
      }
      // Controlla anche veicoli in uscita sui raccordi di uscita ancora vicini alla zona di confluenza
      const raccordiOut = rotonda.raccordiUscita;
      for (let i = 0; i < raccordiOut.length; i++) {
        const rOut = raccordiOut[i];
        const vOut = rOut.veicoli;
        if (!vOut.length) continue;
        const sogliaOut = Math.max(8.0, rOut.sLibero74 || 8.0);
        for (let j = 0; j < vOut.length; j++) {
          const u = vOut[j];
          if (veicoloIgnorato74(u, veicolo) || u.s > sogliaOut) continue;
          const dx = u.x - veicolo.x;
          const dz = u.z - veicolo.z;
          const proj = dx * veicolo.fx + dz * veicolo.fz;
          const lat = Math.abs(-dx * veicolo.fz + dz * veicolo.fx);
          if (proj > 0 && proj < orizzonteMetri && lat < 3.6) {
            const gap = proj - (lungoV + (u._lungo || 2.2));
            if (gap < minGap) {
              minGap = gap;
              velDavanti = u.v;
            }
          }
        }
      }
    }
  }

  out[0] = minGap;
  out[1] = velDavanti;
  return Number.isFinite(minGap);
}

/**
 * Verifica a zero allocazioni se un veicolo può immettersi nella rotonda dal ramo `indiceRamoIngresso`.
 */
// --- citta-nuova-71 precedenza-rotonda inizio ---
export function immissioneSicura71(rotonda, indiceRamoIngresso, veicolo, rete) {
  const rami = rotonda.rami;
  const ramoIn = rami[indiceRamoIngresso];
  if (!ramoIn) return true;
  const rCorsia = rotonda.rCorsia;
  const thetaIn = ramoIn.thetaIngresso;
  const raccIn = raccordoDiVeicolo74(rotonda, indiceRamoIngresso, veicolo, rete);
  const thetaConf = raccIn && raccIn.thetaConflitto74 != null ? raccIn.thetaConflitto74 : thetaIn;
  const deltaZona = normalizzaAngolo2Pi(thetaConf - thetaIn);
  const largoVeicolo = (veicolo && veicolo._lungo ? veicolo._lungo : 2.2) * 2;
  const arcoImm = rete.tratti[ramoIn.arcoIngressoId];
  if (arcoImm && arcoImm.veicoli.length > 0) {
    for (let k = 0; k < arcoImm.veicoli.length; k++) {
      const primo = arcoImm.veicoli[k];
      if (veicoloIgnorato74(primo, veicolo)) continue;
      const lPrimo = (primo._lungo || 2.2) * 2;
      if (primo.s - lPrimo * 0.5 < largoVeicolo * 0.5 + 2.5) return false;
      break;
    }
  }
  const archi = rotonda.archi;
  for (let i = 0; i < archi.length; i++) {
    const arco = archi[i];
    const vList = arco.veicoli;
    for (let j = 0; j < vList.length; j++) {
      const a = vList[j];
      if (veicoloIgnorato74(a, veicolo)) continue;
      const u = arco.lunghezza > 1e-4 ? a.s / arco.lunghezza : 0;
      const thetaA = normalizzaAngolo2Pi(arco.thetaInizio - u * arco.deltaAngolo);
      const lA = (a._lungo || 2.2) * 2;
      if (deltaZona > 1e-4 && normalizzaAngolo2Pi(thetaConf - thetaA) <= deltaZona + 0.06) return false;
      const deltaMonte = normalizzaAngolo2Pi(thetaA - thetaConf);
      const distMonte = deltaMonte * rCorsia;
      const deltaValle = normalizzaAngolo2Pi(thetaIn - thetaA);
      const distValle = deltaValle * rCorsia;
      if (distValle < (lA + largoVeicolo) * 0.5 + 2.5) return false;
      const vA = a.v > 1.5 ? a.v : 3.5;
      const sogliaMonte = (lA + largoVeicolo) * 0.5 + Math.max(5.0, vA * 1.25);
      if (distMonte < sogliaMonte) {
        if (typeof a.uscitaRotonda === 'number' && a.uscitaRotonda >= 0 && a.uscitaRotonda < rami.length) {
          const thetaOutA = rami[a.uscitaRotonda].thetaUscita;
          const deltaFinoUscitaA = normalizzaAngolo2Pi(thetaA - thetaOutA);
          if (deltaFinoUscitaA + 0.12 < deltaMonte) continue;
        }
        return false;
      }
    }
  }
  // Controlla anche raccordi di altri rami già impegnati in confluenza subito a monte
  const raccordiIn = rotonda.raccordiIngresso;
  for (let i = 0; i < raccordiIn.length; i++) {
    const rIn = raccordiIn[i];
    if (rIn.ramoIdx === indiceRamoIngresso) continue;
    const sConfR = rIn.sConflitto74 != null ? rIn.sConflitto74 : Math.max(0, rIn.lunghezza - 8.0);
    const vList = rIn.veicoli;
    for (let j = 0; j < vList.length; j++) {
      const a = vList[j];
      if (veicoloIgnorato74(a, veicolo)) continue;
      if (a.s < sConfR - (a._lungo || 2.2) - 0.5) continue;
      const thetaA = normalizzaAngolo2Pi(Math.atan2(a.z - rotonda.cz, a.x - rotonda.cx));
      const distMonte = normalizzaAngolo2Pi(thetaA - thetaConf) * rCorsia;
      const lA = (a._lungo || 2.2) * 2;
      if (distMonte < (lA + largoVeicolo) * 0.5 + 7.5) return false;
    }
  }
  // Controlla anche veicoli in uscita vicini alla bocca di immissione
  const raccordiOut = rotonda.raccordiUscita;
  for (let i = 0; i < raccordiOut.length; i++) {
    const rOut = raccordiOut[i];
    const vList = rOut.veicoli;
    if (!vList.length) continue;
    const sogliaOut = Math.max(6.5, rOut.sLibero74 || 6.5);
    for (let j = 0; j < vList.length; j++) {
      const u = vList[j];
      if (veicoloIgnorato74(u, veicolo) || u.s > sogliaOut) continue;
      const dCentro = Math.hypot(u.x - rotonda.cx, u.z - rotonda.cz);
      if (Math.abs(dCentro - rCorsia) > 2.45) continue;
      const thetaU = normalizzaAngolo2Pi(Math.atan2(u.z - rotonda.cz, u.x - rotonda.cx));
      const distMonte = normalizzaAngolo2Pi(thetaU - thetaConf) * rCorsia;
      const distValle = normalizzaAngolo2Pi(thetaIn - thetaU) * rCorsia;
      const lU = (u._lungo || 2.2) * 2;
      if (distMonte < (lU + largoVeicolo) * 0.5 + 5.0 || distValle < (lU + largoVeicolo) * 0.5 + 2.5) return false;
    }
  }
  return true;
}

export function rotondaLiberaPerIngresso(rotonda, indiceRamoIngresso, veicolo, rete, metriAlPuntoImmissione = 0) {
  const rami = rotonda.rami;
  const ramoIn = rami[indiceRamoIngresso];
  if (!ramoIn) return true;

  const rCorsia = rotonda.rCorsia;
  const thetaIn = ramoIn.thetaIngresso;
  const raccIn = raccordoDiVeicolo74(rotonda, indiceRamoIngresso, veicolo, rete);
  const sConf = raccIn && raccIn.sConflitto74 != null ? raccIn.sConflitto74 : Math.max(0, (raccIn ? raccIn.lunghezza : 7.0) - 4.0);
  const thetaConf = raccIn && raccIn.thetaConflitto74 != null ? raccIn.thetaConflitto74 : thetaIn;
  const deltaZona = normalizzaAngolo2Pi(thetaConf - thetaIn);
  const arcZona = raccIn && raccIn.arcZona74 != null ? raccIn.arcZona74 : (deltaZona < Math.PI ? deltaZona * rCorsia : 0);

  const semiL = veicolo && veicolo._lungo ? veicolo._lungo : 2.2;
  const largoVeicolo = semiL * 2;
  const distToEnd = metriAlPuntoImmissione > 0 ? metriAlPuntoImmissione : 0;
  const remAfterConf = raccIn ? Math.max(0, raccIn.lunghezza - sConf) : 4.0;
  const distToConf = Math.max(0, distToEnd - remAfterConf - semiL);

  const v0 = veicolo && veicolo.v > 0 ? veicolo.v : 0;
  const accIn = veicolo && veicolo.tipo === 'bus' ? 1.8 : 3.0;
  const tStart = tempoPercorso74(distToConf, v0, VELOCITA_RACCORDO, accIn);
  const tEnd = tempoPercorso74(distToConf + Math.min(largoVeicolo, 7.5) + 1.5, v0, VELOCITA_RACCORDO, accIn);

  const attesa = Math.max(veicolo?.attesaRotonda || 0, veicolo?.attesaFerma || 0);
  const margT = largoVeicolo > 6.5 ? (attesa > 4 ? 0.65 : 0.90) : (attesa > 5 ? 0.60 : 0.90);

  // 1. Controlla i raccordi di ingresso (proprio ramo e rami a monte in movimento o impegnati)
  const raccordiIn = rotonda.raccordiIngresso;
  for (let i = 0; i < raccordiIn.length; i++) {
    const rIn = raccordiIn[i];
    const sConfR = rIn.sConflitto74 != null ? rIn.sConflitto74 : Math.max(0, rIn.lunghezza - 6.0);
    const vList = rIn.veicoli;
    for (let j = 0; j < vList.length; j++) {
      const a = vList[j];
      if (veicoloIgnorato74(a, veicolo)) continue;

      if (rIn.ramoIdx === indiceRamoIngresso) {
        const remA = rIn.lunghezza - a.s;
        if (rIn === raccIn && veicolo.tratto === rIn) continue;
        if (remA < distToEnd + 2.0) {
          const gap = Math.abs(distToEnd - remA) - ((a._lungo || 2.2) * 2 + semiL);
          if (gap < 5.0) return false;
        }
        continue;
      }

      const impegnato = a.s >= sConfR - (a._lungo || 2.2) - 0.5;
      if (!impegnato && a.v < 0.4 && rIn.lunghezza - a.s > 3.0) continue;

      const ramoA = rami[rIn.ramoIdx];
      if (!ramoA) continue;
      const deltaRami = normalizzaAngolo2Pi(ramoA.thetaIngresso - thetaConf);
      const distArcoTraRami = deltaRami * rCorsia;
      if (distArcoTraRami > Math.min(rotonda.circonferenza * 0.65, 48)) continue;

      if (typeof a.uscitaRotonda === 'number' && a.uscitaRotonda >= 0 && a.uscitaRotonda < rami.length) {
        const deltaUscitaA = normalizzaAngolo2Pi(ramoA.thetaIngresso - rami[a.uscitaRotonda].thetaUscita);
        if (deltaUscitaA + 0.14 < deltaRami) continue;
      }

      const lA = (a._lungo || 2.2) * 2;
      const remA = Math.max(0, rIn.lunghezza - a.s);
      const vMaxA = Math.max(a.v, Math.min(a.vmax || VELOCITA_ANELLO, VELOCITA_ANELLO));
      const vMinA = a.v > 2.2 ? a.v : 4.0;
      const tFastA = Math.max(0, remA + distArcoTraRami - (lA + largoVeicolo) * 0.5) / vMaxA;
      const tSlowA = (remA + distArcoTraRami + (lA + largoVeicolo) * 0.5) / vMinA;
      if (tFastA <= tEnd + margT && tSlowA >= tStart - margT) {
        return false;
      }
    }
  }

  // 2. Controllo anti-gridlock sull'arco di immissione
  const arcoImm = rete.tratti[ramoIn.arcoIngressoId];
  if (arcoImm && arcoImm.veicoli.length > 0) {
    for (let k = 0; k < arcoImm.veicoli.length; k++) {
      const primo = arcoImm.veicoli[k];
      if (veicoloIgnorato74(primo, veicolo)) continue;
      const lPrimo = (primo._lungo || 2.2) * 2;
      const soglia = primo.v > 2.5 ? semiL + 3.0 : largoVeicolo + 3.0;
      if (primo.s - lPrimo < soglia) {
        return false;
      }
      break;
    }
  }

  // 3. Controllo anti-gridlock solo se il veicolo esce davvero al ramo immediatamente successivo (< 22 m)
  // ed è bloccato in bocca da un mezzo fermo o molto lento.
  if (typeof veicolo.uscitaRotonda === 'number' && veicolo.uscitaRotonda >= 0) {
    const ramoOut = rami[veicolo.uscitaRotonda];
    if (ramoOut && ramoOut.uscenti.length > 0) {
      const distUscitaArco = normalizzaAngolo2Pi(thetaIn - ramoOut.thetaUscita) * rCorsia;
      if (distUscitaArco < 22.0) {
        const corsiaOut = ramoOut.uscenti[0];
        for (let k = 0; k < corsiaOut.veicoli.length; k++) {
          const primoOut = corsiaOut.veicoli[k];
          if (veicoloIgnorato74(primoOut, veicolo)) continue;
          const lOut = (primoOut._lungo || 2.2) * 2;
          const spazioMin = Math.min(corsiaOut.lunghezza * 0.55, largoVeicolo * 0.65 + 2.5);
          if (primoOut.v < 2.5 && primoOut.s - lOut * 0.5 < spazioMin) {
            return false;
          }
          break;
        }
      }
    }
  }

  // 4. Controllo temporale e spaziale sui veicoli già presenti negli archi dell'anello
  const maxOrizzonteMonte = Math.min(rotonda.circonferenza * 0.78, 56.0);
  const archi = rotonda.archi;
  for (let i = 0; i < archi.length; i++) {
    const arco = archi[i];
    const vList = arco.veicoli;
    for (let j = 0; j < vList.length; j++) {
      const a = vList[j];
      if (veicoloIgnorato74(a, veicolo)) continue;

      const u = arco.lunghezza > 1e-4 ? a.s / arco.lunghezza : 0;
      const thetaA = normalizzaAngolo2Pi(arco.thetaInizio - u * arco.deltaAngolo);
      const lA = (a._lungo || 2.2) * 2;
      const sommaMezzi = (lA + largoVeicolo) * 0.5;

      // Se `a` è già dentro la zona di confluenza [thetaConf .. thetaIn]
      if (deltaZona > 1e-4 && normalizzaAngolo2Pi(thetaConf - thetaA) <= deltaZona + 0.06) {
        const distClear = normalizzaAngolo2Pi(thetaA - thetaIn) * rCorsia + sommaMezzi + 2.5;
        const tClear = a.v > 1.5 ? distClear / a.v : 99;
        if (tClear > Math.max(0, tStart - 0.8)) return false;
        continue;
      }

      const deltaValle = normalizzaAngolo2Pi(thetaIn - thetaA);
      const distValle = deltaValle * rCorsia;
      if (distValle < 14.0 && distToEnd < 24.0) {
        if (distValle < sommaMezzi + 3.0 && (a.v < VELOCITA_RACCORDO * 0.9 || distToConf < 8.0)) {
          return false;
        }
      }

      const deltaMonte = normalizzaAngolo2Pi(thetaA - thetaConf);
      const distMonte = deltaMonte * rCorsia;
      if (distMonte > maxOrizzonteMonte) continue;

      if (typeof a.uscitaRotonda === 'number' && a.uscitaRotonda >= 0 && a.uscitaRotonda < rami.length) {
        const thetaOutA = rami[a.uscitaRotonda].thetaUscita;
        const deltaFinoUscitaA = normalizzaAngolo2Pi(thetaA - thetaOutA);
        if (deltaFinoUscitaA + 0.14 < deltaMonte) {
          continue;
        }
      }

      if (distMonte - sommaMezzi < 6.0 && distToConf < 10.0) {
        return false;
      }

      const vMaxA = Math.max(a.v, Math.min(a.vmax || VELOCITA_ANELLO, VELOCITA_ANELLO));
      const vMinA = a.v > 2.2 ? a.v : 4.0;
      const tFastA = Math.max(0, distMonte - sommaMezzi) / vMaxA;
      const tSlowA = (distMonte + sommaMezzi) / vMinA;
      if (tFastA <= tEnd + margT && tSlowA >= tStart - margT) {
        return false;
      }
    }
  }

  // 5. Controllo sui raccordi di uscita ancora vicini alla fascia dell'anello / bocca di ingresso
  const raccordiOut = rotonda.raccordiUscita;
  for (let i = 0; i < raccordiOut.length; i++) {
    const rOut = raccordiOut[i];
    const vList = rOut.veicoli;
    if (!vList.length) continue;
    const sogliaOut = Math.max(6.5, rOut.sLibero74 || 6.5);
    for (let j = 0; j < vList.length; j++) {
      const u = vList[j];
      if (veicoloIgnorato74(u, veicolo)) continue;
      // Compito 75: sullo stesso ramo, un mezzo lungo (bus/camion) in uscita impegna la curva della bocca;
      // chi arriva dalla corsia opposta attende un istante prima di impegnare il raccordo d'ingresso.
      const lU = (u._lungo || 2.2) * 2;
      if (rOut.ramoIdx === indiceRamoIngresso && lU > 6.5 && u.s < rOut.lunghezza - 1.0 && distToEnd < (raccIn ? raccIn.lunghezza + 5.0 : 24.0)) {
        return false;
      }
      if (u.s > sogliaOut) continue;
      const dCentro = Math.hypot(u.x - rotonda.cx, u.z - rotonda.cz);
      if (Math.abs(dCentro - rCorsia) > 2.45) continue;
      const thetaU = normalizzaAngolo2Pi(Math.atan2(u.z - rotonda.cz, u.x - rotonda.cx));
      const sommaMezzi = (lU + largoVeicolo) * 0.5;
      const inZona = deltaZona > 1e-4 && normalizzaAngolo2Pi(thetaConf - thetaU) <= deltaZona + 0.08;
      const distMonte = normalizzaAngolo2Pi(thetaU - thetaConf) * rCorsia;
      const distValle = normalizzaAngolo2Pi(thetaIn - thetaU) * rCorsia;
      if (inZona || (distMonte < sommaMezzi + 5.5 && distToConf < 10.0) || (distValle < sommaMezzi + 2.5 && distToEnd < 18.0)) {
        const distClear = Math.max(0, sogliaOut - u.s) + sommaMezzi;
        const tClear = u.v > 1.5 ? distClear / u.v : 99;
        if (tClear > Math.max(0, tStart - 0.6)) return false;
      }
    }
  }

  return true;
}
// --- citta-nuova-71 precedenza-rotonda fine ---
// --- citta-nuova-74 precedenza-e-inseguimento-rotonda fine ---
