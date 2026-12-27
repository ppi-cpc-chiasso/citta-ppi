// Passo 1 - Compilatore rete stradale e corsie curve (JavaScript puro, moduli ES)
// Sistema di coordinate: x verso est (+), z verso sud (+), y verso alto (+), unità = metri.

import {taglio70} from './raccordi70.js';

const RAGGIO_LUT_METRI = 2.0;
const ACCELERAZIONE_LATERALE_MAX = 3.2; // m/s^2 per limite velocità in curva
// --- citta-nuova-33 flag-rete-decl inizio ---
let _usa33Rete = false;
// --- citta-nuova-33 flag-rete-decl fine ---

function distanza2D(x1, z1, x2, z2) {
  return Math.hypot(x2 - x1, z2 - z1);
}

function clampa(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

/**
 * Calcola una polilinea offsettata rispetto a una polilinea centrale (x, z)
 * usando la bisettrice normalizzata con fattore miter limitato per evitare picchi.
 */
function calcolaPolilineaOffset(puntiCentrali, offsetLaterale) {
  const n = puntiCentrali.length;
  if (n === 0) return [];
  if (n === 1) {
    return [[puntiCentrali[0][0], puntiCentrali[0][1]]];
  }

  const segNormali = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const dx = puntiCentrali[i + 1][0] - puntiCentrali[i][0];
    const dz = puntiCentrali[i + 1][1] - puntiCentrali[i][1];
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    segNormali[i] = [-uz, ux];
  }

  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    let nx;
    let nz;
    let scalaMiter = 1.0;

    if (i === 0) {
      [nx, nz] = segNormali[0];
    } else if (i === n - 1) {
      [nx, nz] = segNormali[n - 2];
    } else {
      const [nx0, nz0] = segNormali[i - 1];
      const [nx1, nz1] = segNormali[i];
      let bx = nx0 + nx1;
      let bz = nz0 + nz1;
      const bLen = Math.hypot(bx, bz);
      if (bLen < 1e-6) {
        nx = nx1;
        nz = nz1;
      } else {
        bx /= bLen;
        bz /= bLen;
        const cosMeta = clampa(bx * nx1 + bz * nz1, 0.45, 1.0);
        scalaMiter = clampa(1.0 / cosMeta, 1.0, 2.2);
        nx = bx;
        nz = bz;
      }
    }

    const d = offsetLaterale * scalaMiter;
    out[i] = [
      puntiCentrali[i][0] + nx * d,
      puntiCentrali[i][1] + nz * d
    ];
  }
  return out;
}

/**
 * Ricampiona una polilinea 2D lungo la lunghezza d'arco a passo quasi costante
 * (più fitto sulle curve, più rado sui tratti rettilinei) e calcola tangenti e vCurva.
 */
function costruisciGeometriaTratto(punti2D, vLimite, passoBase = 2.0) {
  const nSrc = punti2D.length;
  if (nSrc === 0) {
    return {
      nPunti: 2,
      lunghezza: 0,
      s: new Float32Array([0, 0]),
      x: new Float32Array([0, 0]),
      z: new Float32Array([0, 0]),
      tx: new Float32Array([1, 1]),
      tz: new Float32Array([0, 0]),
      vCurva: new Float32Array([vLimite, vLimite]),
      lutPasso: RAGGIO_LUT_METRI,
      lutIdx: new Uint16Array([0])
    };
  }

  const puliti = [punti2D[0]];
  for (let i = 1; i < nSrc; i++) {
    const prev = puliti[puliti.length - 1];
    if (distanza2D(prev[0], prev[1], punti2D[i][0], punti2D[i][1]) > 1e-4) {
      puliti.push(punti2D[i]);
    }
  }
  if (puliti.length === 1) {
    const [px, pz] = puliti[0];
    return {
      nPunti: 2,
      lunghezza: 0.1,
      s: new Float32Array([0, 0.1]),
      x: new Float32Array([px, px + 0.1]),
      z: new Float32Array([pz, pz]),
      tx: new Float32Array([1, 1]),
      tz: new Float32Array([0, 0]),
      vCurva: new Float32Array([vLimite, vLimite]),
      lutPasso: RAGGIO_LUT_METRI,
      lutIdx: new Uint16Array([0])
    };
  }

  const m = puliti.length;
  const sCum = new Float64Array(m);
  for (let i = 1; i < m; i++) {
    sCum[i] = sCum[i - 1] + distanza2D(puliti[i - 1][0], puliti[i - 1][1], puliti[i][0], puliti[i][1]);
  }
  const lunghezzaTot = sCum[m - 1];

  const curvVertice = new Float64Array(m);
  for (let i = 1; i < m - 1; i++) {
    const v1x = puliti[i][0] - puliti[i - 1][0];
    const v1z = puliti[i][1] - puliti[i - 1][1];
    const v2x = puliti[i + 1][0] - puliti[i][0];
    const v2z = puliti[i + 1][1] - puliti[i][1];
    const l1 = Math.hypot(v1x, v1z) || 1;
    const l2 = Math.hypot(v2x, v2z) || 1;
    const cross = (v1x * v2z - v1z * v2x) / (l1 * l2);
    const dot = (v1x * v2x + v1z * v2z) / (l1 * l2);
    const ang = Math.abs(Math.atan2(cross, dot));
    const dsMedio = Math.max(1.0, (l1 + l2) * 0.5);
    curvVertice[i] = ang / dsMedio;
  }

  const campioniX = [puliti[0][0]];
  const campioniZ = [puliti[0][1]];
  const campioniS = [0];

  let sCorr = 0;
  let segIdx = 0;
  while (sCorr < lunghezzaTot - 1e-3) {
    while (segIdx < m - 2 && sCum[segIdx + 1] < sCorr) {
      segIdx++;
    }
    const kappaLocal = Math.max(curvVertice[segIdx], curvVertice[segIdx + 1]);
    let passo = clampa(passoBase / (1.0 + kappaLocal * 28.0), 1.25, 3.0);
// --- citta-nuova-33 passo-curva-strada inizio ---
    if (_usa33Rete && kappaLocal > 1e-3) passo = clampa(passoBase / (1.0 + kappaLocal * 28.0), 0.5, 0.95);
// --- citta-nuova-33 passo-curva-strada fine ---
    if (lunghezzaTot - (sCorr + passo) < 0.25) {
      passo = lunghezzaTot - sCorr;
    }
    sCorr = Math.min(lunghezzaTot, sCorr + passo);

    while (segIdx < m - 2 && sCum[segIdx + 1] < sCorr) {
      segIdx++;
    }
    const s0 = sCum[segIdx];
    const s1 = sCum[segIdx + 1];
    const u = s1 > s0 ? clampa((sCorr - s0) / (s1 - s0), 0, 1) : 0;
    const x = puliti[segIdx][0] + (puliti[segIdx + 1][0] - puliti[segIdx][0]) * u;
    const z = puliti[segIdx][1] + (puliti[segIdx + 1][1] - puliti[segIdx][1]) * u;

    campioniX.push(x);
    campioniZ.push(z);
    campioniS.push(sCorr);
  }

  const ultimoX = puliti[m - 1][0];
  const ultimoZ = puliti[m - 1][1];
  const lastIdx = campioniS.length - 1;
  if (distanza2D(campioniX[lastIdx], campioniZ[lastIdx], ultimoX, ultimoZ) > 1e-4) {
    campioniX.push(ultimoX);
    campioniZ.push(ultimoZ);
    campioniS.push(lunghezzaTot);
  }

  const nPunti = campioniS.length;
  const sArr = new Float32Array(nPunti);
  const xArr = new Float32Array(nPunti);
  const zArr = new Float32Array(nPunti);
  const txArr = new Float32Array(nPunti);
  const tzArr = new Float32Array(nPunti);
  const vCurvaArr = new Float32Array(nPunti);

  for (let i = 0; i < nPunti; i++) {
    sArr[i] = campioniS[i];
    xArr[i] = campioniX[i];
    zArr[i] = campioniZ[i];
  }

  for (let i = 0; i < nPunti; i++) {
    let dx;
    let dz;
    if (i === 0) {
      dx = xArr[1] - xArr[0];
      dz = zArr[1] - zArr[0];
    } else if (i === nPunti - 1) {
      dx = xArr[nPunti - 1] - xArr[nPunti - 2];
      dz = zArr[nPunti - 1] - zArr[nPunti - 2];
    } else {
      dx = xArr[i + 1] - xArr[i - 1];
      dz = zArr[i + 1] - zArr[i - 1];
    }
    const len = Math.hypot(dx, dz) || 1;
    txArr[i] = dx / len;
    tzArr[i] = dz / len;
  }

  for (let i = 0; i < nPunti; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(nPunti - 1, i + 1);
    const ds = Math.max(0.5, sArr[i1] - sArr[i0]);
    const cross = txArr[i0] * tzArr[i1] - tzArr[i0] * txArr[i1];
    const dot = txArr[i0] * txArr[i1] + tzArr[i0] * tzArr[i1];
    const dPsi = Math.abs(Math.atan2(cross, dot));
    const kappa = dPsi / ds;
    if (kappa < 1e-4) {
      vCurvaArr[i] = vLimite;
    } else {
      const vMaxCurva = Math.sqrt(ACCELERAZIONE_LATERALE_MAX / kappa);
      vCurvaArr[i] = Math.min(vLimite, vMaxCurva);
    }
  }

  const lutCount = Math.max(1, Math.floor(lunghezzaTot / RAGGIO_LUT_METRI) + 1);
  const lutIdx = new Uint16Array(lutCount);
  let ptr = 0;
  for (let k = 0; k < lutCount; k++) {
    const sq = k * RAGGIO_LUT_METRI;
    while (ptr < nPunti - 2 && sArr[ptr + 1] < sq) {
      ptr++;
    }
    lutIdx[k] = ptr;
  }

  return {
    nPunti,
    lunghezza: lunghezzaTot,
    s: sArr,
    x: xArr,
    z: zArr,
    tx: txArr,
    tz: tzArr,
    vCurva: vCurvaArr,
    lutPasso: RAGGIO_LUT_METRI,
    lutIdx
  };
}

function calcolaTrimNodo(nodo, larghezzaStrada) {
  if (!nodo) return 0;
  if (nodo.tipo === 'rotonda') {
    const r = nodo.raggio || 16;
    return r + 4.0;
  }
  if (nodo.tipo === 'incrocio') {
    const r = nodo.raggio || Math.max(8, larghezzaStrada * 0.85);
    return Math.min(r * 0.65, 16);
  }
  return 0;
}

/**
 * Accorcia una polilinea stradale ai nodi estremi e rimuove eventuali
 * micro-segmenti residui alle estremità (< 2.2 m) per evitare pieghe nell'offset laterale.
 */
function accorciaPolilineaAiNodi(punti, nodoInizio, nodoFine, larghezzaStrada, avvisi, stradaId) {
  if (!Array.isArray(punti) || punti.length < 2) {
    return punti ? punti.slice() : [];
  }

// --- citta-nuova-32 trim inizio ---
  if(nodoInizio?.viabilita32||nodoFine?.viabilita32){
    const length=punti.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-punti[i][0],p[1]-punti[i][1]),0);
    const trim=n=>n?.tipo==='rotonda'?(n.raggio||16)+10:n?.tipo==='incrocio'?(n.id==='j-med'?20:n.id==='j-centro'?20:['j-ovest','j-spina','j-arco','j-diag','anello-ovest','anello-est'].includes(n.id)?10:larghezzaStrada>=14?15:11):0;
// --- citta-nuova-35 trim-curve-prima inizio ---
/*
// --- citta-nuova-35 trim-curve-prima fine ---
    let a=trim(nodoInizio),b=trim(nodoFine);const k=Math.min(1,length*.8/(a+b||1));a*=k;b*=k;
// --- citta-nuova-35 trim-curve-dopo inizio ---
*/
    // Lascia spazio al raccordo fra i due semianelli: gli offset terminali prima si incrociavano.
    const trim35=n=>n?.viabilita35&&n.tipo==='curva'&&(n.curva49c||n.id.startsWith('faro-'))?2:trim(n);
    // La corda fra le due rotatorie lascia 5 m rettilinei e dà più spazio all'innesto di j-arco.
    const traArcoEOvest=nodoInizio?.id==='j-arco'&&nodoFine?.id==='r-ovest'
      ||nodoFine?.id==='j-arco'&&nodoInizio?.id==='r-ovest';
    const taglio=n=>n?.bivio68 ? n.bivio68.ramo===stradaId ? 7 : 12
      : traArcoEOvest?(n.id==='j-arco'?21.5:18.5):taglio70(n,stradaId)??trim35(n);
    let a=taglio(nodoInizio),b=taglio(nodoFine);const k=traArcoEOvest?1:Math.min(1,length*.8/(a+b||1));a*=k;b*=k;
// --- citta-nuova-35 trim-curve-dopo fine ---
    const out=[];let d=0;for(let i=1;i<punti.length;i++){
      const p=punti[i-1],q=punti[i],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
      if(d+l>=a&&d<=length-b){const lo=Math.max(0,(a-d)/l),hi=Math.min(1,(length-b-d)/l);if(hi>=lo){if(!out.length)out.push([p[0]+(q[0]-p[0])*lo,p[1]+(q[1]-p[1])*lo]);out.push([p[0]+(q[0]-p[0])*hi,p[1]+(q[1]-p[1])*hi]);}}
      d+=l;
    }return out;
  }
// --- citta-nuova-32 trim fine ---
  const pts = punti.map((p) => [p[0], p[1]]);
  const trimInizio = calcolaTrimNodo(nodoInizio, larghezzaStrada);
  const trimFine = calcolaTrimNodo(nodoFine, larghezzaStrada);

  let lungTot = 0;
  for (let i = 1; i < pts.length; i++) {
    lungTot += distanza2D(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  }

  if (trimInizio + trimFine >= lungTot * 0.9 && avvisi) {
    avvisi.push({
      tipo: 'accorciamento_eccessivo',
      nodoInizio: nodoInizio ? nodoInizio.id : null,
      nodoFine: nodoFine ? nodoFine.id : null,
      lunghezza: Number(lungTot.toFixed(2)),
      trimInizio: Number(trimInizio.toFixed(2)),
      trimFine: Number(trimFine.toFixed(2))
    });
    return pts;
  }

  let residuoIn = trimInizio;
  while (residuoIn > 1e-4 && pts.length >= 2) {
    const segLen = distanza2D(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
    if (segLen <= residuoIn) {
      residuoIn -= segLen;
      pts.shift();
    } else {
      const u = residuoIn / segLen;
      pts[0] = [
        pts[0][0] + (pts[1][0] - pts[0][0]) * u,
        pts[0][1] + (pts[1][1] - pts[0][1]) * u
      ];
      residuoIn = 0;
    }
  }

  let residuoOut = trimFine;
  while (residuoOut > 1e-4 && pts.length >= 2) {
    const last = pts.length - 1;
    const segLen = distanza2D(pts[last - 1][0], pts[last - 1][1], pts[last][0], pts[last][1]);
    if (segLen <= residuoOut) {
      residuoOut -= segLen;
      pts.pop();
    } else {
      const u = residuoOut / segLen;
      pts[last] = [
        pts[last][0] + (pts[last - 1][0] - pts[last][0]) * u,
        pts[last][1] + (pts[last - 1][1] - pts[last][1]) * u
      ];
      residuoOut = 0;
    }
  }

  // Pulizia micro-segmenti terminali dopo il taglio per prevenire inversioni/pieghe dell'offset
  while (pts.length > 2 && distanza2D(pts[0][0], pts[0][1], pts[1][0], pts[1][1]) < 2.2) {
    pts.splice(1, 1);
  }
  while (
    pts.length > 2 &&
    distanza2D(pts[pts.length - 2][0], pts[pts.length - 2][1], pts[pts.length - 1][0], pts[pts.length - 1][1]) < 2.2
  ) {
    pts.splice(pts.length - 2, 1);
  }

  return pts.length >= 2 ? pts : punti.map((p) => [p[0], p[1]]);
}

function velocitaLimitePerTipo(tipo) {
  if (tipo === 'viale') return 13.5;
  if (tipo === 'lungolago') return 10.5;
  if (tipo === 'vicolo') return 7.5;
  return 11.0;
}

/**
 * Compila la rete stradale a partire da mappa.json.
 */
export function compilaReteStradale(mappa) {
// --- citta-nuova-33 flag-rete inizio ---
  _usa33Rete = !!mappa.viabilita32;
// --- citta-nuova-33 flag-rete fine ---
  const nodiRaw = Array.isArray(mappa.nodi) ? mappa.nodi : [];
  const stradeRaw = Array.isArray(mappa.strade) ? mappa.strade : [];

  const nodiMap = new Map();
  const nodi = [];
  for (let i = 0; i < nodiRaw.length; i++) {
    const n = nodiRaw[i];
    const nodo = {
      id: n.id,
      idx: i,
      x: Number(n.x),
      z: Number(n.z),
      tipo: n.tipo || 'incrocio',
      raggio: n.raggio ? Number(n.raggio) : 0,
      fontana: Boolean(n.fontana),
      trattiEntranti: [],
      trattiUscenti: []
    };
// --- citta-nuova-32 nodo inizio ---
    if(mappa.viabilita32){nodo.viabilita32=true;nodo.piazzola32=n.piazzola32;}
// --- citta-nuova-32 nodo fine ---
// --- citta-nuova-35 nodi inizio ---
    if(mappa.viabilita35){nodo.viabilita35=true;nodo.mini35=n.mini35;nodo.isola35=n.isola35;nodo.curva49c=n.curva49c;nodo.rotonda56=n.rotonda56;}
    nodo.bivio68 = n.bivio68;
// --- citta-nuova-35 nodi fine ---
    nodi.push(nodo);
    nodiMap.set(nodo.id, nodo);
  }

  const avvisi = [];
  const stradeCompilate = [];
  const tratti = [];
  let prossimoTrattoId = 0;

  for (const sRaw of stradeRaw) {
    const puntiOrig = Array.isArray(sRaw.punti) ? sRaw.punti : [];
    if (puntiOrig.length < 2) {
      avvisi.push({ tipo: 'strada_pochi_punti', stradaId: sRaw.id });
      continue;
    }

    const nodoDa = sRaw.da ? nodiMap.get(sRaw.da) || null : null;
    const nodoA = sRaw.a ? nodiMap.get(sRaw.a) || null : null;

    if (sRaw.da && !nodoDa) {
      avvisi.push({ tipo: 'nodo_mancante', stradaId: sRaw.id, estremo: 'da', nodoId: sRaw.da });
    }
    if (sRaw.a && !nodoA) {
      avvisi.push({ tipo: 'nodo_mancante', stradaId: sRaw.id, estremo: 'a', nodoId: sRaw.a });
    }

    if (nodoDa) {
      const p0 = puntiOrig[0];
      const d0 = distanza2D(p0[0], p0[1], nodoDa.x, nodoDa.z);
      if (d0 > 2.5) {
        avvisi.push({
          tipo: 'estremo_distante_da_nodo',
          stradaId: sRaw.id,
          nodoId: nodoDa.id,
          distanza: Number(d0.toFixed(2))
        });
      }
    }
    if (nodoA) {
      const pLast = puntiOrig[puntiOrig.length - 1];
      const d1 = distanza2D(pLast[0], pLast[1], nodoA.x, nodoA.z);
      if (d1 > 2.5) {
        avvisi.push({
          tipo: 'estremo_distante_da_nodo',
          stradaId: sRaw.id,
          nodoId: nodoA.id,
          distanza: Number(d1.toFixed(2))
        });
      }
    }

    const larghezza = Number(sRaw.larghezza) || (sRaw.corsie === 4 ? 14 : 9);
    const corsiePerSenso = Number(sRaw.corsiePerSenso) || (sRaw.corsie === 4 ? 2 : 1);
    const tipoStrada = sRaw.tipo || 'strada';
    const vLimite = sRaw.curva49c ? 30 / 3.6 : velocitaLimitePerTipo(tipoStrada);

    const puntiAccorciati = accorciaPolilineaAiNodi(puntiOrig, nodoDa, nodoA, larghezza, avvisi, sRaw.id);

    const offsetsSenso = corsiePerSenso >= 2 ? [2.25, 5.25] : [2.5];
// --- citta-nuova-32 offset inizio ---
    if(mappa.viabilita32)offsetsSenso.splice(0,Infinity,...sRaw.offsetCorsie32);
// --- citta-nuova-32 offset fine ---
    const corsieStrada = [];

    for (const senso of [1, -1]) {
      const basePts = senso === 1 ? puntiAccorciati : puntiAccorciati.slice().reverse();
      const nCorsie = offsetsSenso.length;
      const trattiSenso = [];

      for (let idxCorsia = 0; idxCorsia < nCorsie; idxCorsia++) {
        const offsetDestro = offsetsSenso[idxCorsia];
        const ptsOffset = calcolaPolilineaOffset(basePts, offsetDestro);
        const geom = costruisciGeometriaTratto(ptsOffset, vLimite, RAGGIO_LUT_METRI);

        const nOrig = senso === 1 ? nodoDa : nodoA;
        const nDest = senso === 1 ? nodoA : nodoDa;

        const tratto = {
          id: prossimoTrattoId++,
          tipo: 0,
          stradaId: sRaw.id,
          tipoStrada,
          senso,
          indiceCorsia: idxCorsia,
          corsiePerSenso: nCorsie,
          corsiaSx: -1,
          corsiaDx: -1,
          nodoDa: nOrig ? nOrig.idx : -1,
          nodoA: nDest ? nDest.idx : -1,
          nodoDaId: nOrig ? nOrig.id : null,
          nodoAId: nDest ? nDest.id : null,
          vLimite,
          nPunti: geom.nPunti,
          lunghezza: geom.lunghezza,
          s: geom.s,
          x: geom.x,
          z: geom.z,
          tx: geom.tx,
          tz: geom.tz,
          vCurva: geom.vCurva,
          lutPasso: geom.lutPasso,
          lutIdx: geom.lutIdx,
          zebre: [],
          varchiBici: [],
          fermateBus: [],
          passaggiLivello: [],
          veicoli: []
        };

// --- citta-nuova-32 offset-tratto inizio ---
        if(mappa.viabilita32)tratto.offset32=offsetDestro;
// --- citta-nuova-32 offset-tratto fine ---
        tratti.push(tratto);
        trattiSenso.push(tratto);
        corsieStrada.push(tratto);

        if (nOrig) nOrig.trattiUscenti.push(tratto.id);
        if (nDest) nDest.trattiEntranti.push(tratto.id);
      }

      for (let c = 0; c < trattiSenso.length; c++) {
        if (c > 0) trattiSenso[c].corsiaDx = trattiSenso[c - 1].id;
        if (c < trattiSenso.length - 1) trattiSenso[c].corsiaSx = trattiSenso[c + 1].id;
      }
    }

    stradeCompilate.push({
      id: sRaw.id,
      tipo: tipoStrada,
      larghezza,
      corsiePerSenso,
      alberi: Boolean(sRaw.alberi),
      nodoDaId: sRaw.da || null,
      nodoAId: sRaw.a || null,
      puntiOriginali: puntiOrig,
      puntiAccorciati,
      corsie: corsieStrada
    });
  }

  return {
    unita: mappa.unita || 'm',
// --- citta-nuova-35 flag inizio ---
// --- citta-nuova-39 rete-flag inizio ---
    viabilita39:!!mappa.viabilita39,
// --- citta-nuova-39 rete-flag fine ---
    viabilita35:!!mappa.viabilita35,
// --- citta-nuova-35 flag fine ---
    assi: mappa.assi || { x: 'est', z: 'sud', nord: 'z negativo' },
    nodi,
    nodiMap,
    strade: stradeCompilate,
// --- citta-nuova-32 flag inizio ---
    viabilita32:!!mappa.viabilita32,
// --- citta-nuova-32 flag fine ---
// --- citta-nuova-33 zebre-rete inizio ---
    zebre33: Array.isArray(mappa.zebre33) ? mappa.zebre33 : [],
// --- citta-nuova-33 zebre-rete fine ---
    tratti,
    avvisi
  };
}

/**
 * Campiona un tratto all'ascissa curvilinea s (in metri) scrivendo in `out`:
 * out[0] = x, out[1] = z, out[2] = tx, out[3] = tz, out[4] = vCurva.
 * Zero allocazioni.
 */
export function campionaTratto(tratto, s, out) {
  const n = tratto.nPunti;
  const sArr = tratto.s;
  const xArr = tratto.x;
  const zArr = tratto.z;
  const txArr = tratto.tx;
  const tzArr = tratto.tz;
  const vArr = tratto.vCurva;

  if (n <= 1) {
    out[0] = xArr[0] || 0;
    out[1] = zArr[0] || 0;
    out[2] = txArr[0] || 1;
    out[3] = tzArr[0] || 0;
    out[4] = vArr[0] || tratto.vLimite || 10;
    return out;
  }

  const maxS = tratto.lunghezza;
  const sClamped = s <= 0 ? 0 : s >= maxS ? maxS : s;

  const lut = tratto.lutIdx;
  const lutSlot = (sClamped / tratto.lutPasso) | 0;
  let i = lutSlot < lut.length ? lut[lutSlot] : n - 2;
  if (i > n - 2) i = n - 2;
  if (i < 0) i = 0;

  while (i < n - 2 && sArr[i + 1] < sClamped) {
    i++;
  }

  const s0 = sArr[i];
  const s1 = sArr[i + 1];
  const span = s1 - s0;
  const u = span > 1e-6 ? (sClamped - s0) / span : 0;

  const x = xArr[i] + (xArr[i + 1] - xArr[i]) * u;
  const z = zArr[i] + (zArr[i + 1] - zArr[i]) * u;

  let dx = txArr[i] + (txArr[i + 1] - txArr[i]) * u;
  let dz = tzArr[i] + (tzArr[i + 1] - tzArr[i]) * u;
  const invLen = 1 / (Math.hypot(dx, dz) || 1);
  dx *= invLen;
  dz *= invLen;
// --- citta-nuova-33 tangente-angolo-breve inizio ---
  const a0 = Math.atan2(tzArr[i], txArr[i]);
  const a1 = Math.atan2(tzArr[i + 1], txArr[i + 1]);
  let da = a1 - a0;
  if (da > Math.PI) da -= Math.PI * 2;
  else if (da < -Math.PI) da += Math.PI * 2;
  const ang = a0 + da * u;
  dx = Math.cos(ang);
  dz = Math.sin(ang);
// --- citta-nuova-33 tangente-angolo-breve fine ---

  const vC = vArr[i] + (vArr[i + 1] - vArr[i]) * u;

  out[0] = x;
  out[1] = z;
  out[2] = dx;
  out[3] = dz;
  out[4] = vC;
  return out;
}
