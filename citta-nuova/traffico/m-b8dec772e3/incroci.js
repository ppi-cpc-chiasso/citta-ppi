// --- citta-nuova-32 curve-import inizio ---
import {raccordo32} from "./curve32.js";
// --- citta-nuova-32 curve-import fine ---
// --- citta-nuova-33 flag-incroci-decl inizio ---
let _usa33Incroci = false;
// --- citta-nuova-33 flag-incroci-decl fine ---
// Passo 2 - Manovre agli incroci, matrice dei conflitti, precedenze e Dijkstra (moduli ES)
// Sistema di coordinate: x verso est (+), z verso sud (+), unità = metri.

const RAGGIO_LUT_METRI = 2.0;
const DISTANZA_CONFLITTO_METRI = 2.8;
const ACCELERAZIONE_LATERALE_MAX = 3.2;

function clampa(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function gerarchiaStrada(tipoStrada) {
  if (tipoStrada === 'viale' || tipoStrada === 'lungolago') return 2;
  if (tipoStrada === 'strada' || tipoStrada === 'penisola') return 1;
  return 0;
}

function costruisciCurvaHermite(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, vLimite) {
// --- citta-nuova-33 hermite-c1 inizio ---
  if (_usa33Incroci) {
    const dist = Math.hypot(p1x - p0x, p1z - p0z);
    let lam0 = clampa(dist * 0.42, 0.8, 16.0), lam1 = lam0;
    const det = t0x * t1z - t0z * t1x;
    if (Math.abs(det) > 1e-4) {
      const rx = p1x - p0x, rz = p1z - p0z;
      const uRay = (rx * t1z - rz * t1x) / det;
      const vRay = (rx * t0z - rz * t0x) / det;
      if (uRay > 0.25 && -vRay > 0.25) {
        lam0 = Math.min(lam0, uRay * 0.65);
        lam1 = Math.min(lam1, -vRay * 0.65);
      }
    }
    const c1x = p0x + t0x * lam0, c1z = p0z + t0z * lam0;
    const c2x = p1x - t1x * lam1, c2z = p1z - t1z * lam1;
    const passiEval = Math.max(24, Math.min(96, Math.ceil(dist / 0.25)));
    const rawX = new Float64Array(passiEval + 1), rawZ = new Float64Array(passiEval + 1);
    const rawTx = new Float64Array(passiEval + 1), rawTz = new Float64Array(passiEval + 1);
    const rawS = new Float64Array(passiEval + 1);
    rawX[0] = p0x; rawZ[0] = p0z; rawTx[0] = t0x; rawTz[0] = t0z; rawS[0] = 0;
    for (let i = 1; i <= passiEval; i++) {
      const u = i / passiEval, om = 1 - u;
      const b0 = om * om * om, b1 = 3 * om * om * u, b2 = 3 * om * u * u, b3 = u * u * u;
      const x = b0 * p0x + b1 * c1x + b2 * c2x + b3 * p1x;
      const z = b0 * p0z + b1 * c1z + b2 * c2z + b3 * p1z;
      rawX[i] = x; rawZ[i] = z;
      const dtx = 3 * om * om * (c1x - p0x) + 6 * om * u * (c2x - c1x) + 3 * u * u * (p1x - c2x);
      const dtz = 3 * om * om * (c1z - p0z) + 6 * om * u * (c2z - c1z) + 3 * u * u * (p1z - c2z);
      const dtl = Math.hypot(dtx, dtz) || 1;
      rawTx[i] = dtx / dtl; rawTz[i] = dtz / dtl;
      rawS[i] = rawS[i - 1] + Math.hypot(x - rawX[i - 1], z - rawZ[i - 1]);
    }
    rawX[passiEval] = p1x; rawZ[passiEval] = p1z; rawTx[passiEval] = t1x; rawTz[passiEval] = t1z;
    rawS[passiEval] = rawS[passiEval - 1] + Math.hypot(p1x - rawX[passiEval - 1], p1z - rawZ[passiEval - 1]);
    const lunghezza = rawS[passiEval];
    const nPunti = Math.max(3, Math.ceil(lunghezza / 0.5) + 1);
    const sArr = new Float32Array(nPunti), xArr = new Float32Array(nPunti), zArr = new Float32Array(nPunti);
    const txArr = new Float32Array(nPunti), tzArr = new Float32Array(nPunti), vCurvaArr = new Float32Array(nPunti);
    let seg = 0;
    for (let i = 0; i < nPunti; i++) {
      const sTarget = i === nPunti - 1 ? lunghezza : (i / (nPunti - 1)) * lunghezza;
      while (seg < passiEval - 1 && rawS[seg + 1] < sTarget) seg++;
      const ds = rawS[seg + 1] - rawS[seg];
      const u = ds > 1e-6 ? clampa((sTarget - rawS[seg]) / ds, 0, 1) : 0;
      sArr[i] = sTarget;
      xArr[i] = rawX[seg] + (rawX[seg + 1] - rawX[seg]) * u;
      zArr[i] = rawZ[seg] + (rawZ[seg + 1] - rawZ[seg]) * u;
      const a0 = Math.atan2(rawTz[seg], rawTx[seg]), a1 = Math.atan2(rawTz[seg + 1], rawTx[seg + 1]);
      let da = a1 - a0;
      if (da > Math.PI) da -= Math.PI * 2;
      else if (da < -Math.PI) da += Math.PI * 2;
      const ang = a0 + da * u;
      txArr[i] = Math.cos(ang); tzArr[i] = Math.sin(ang);
    }
    txArr[0] = t0x; tzArr[0] = t0z; txArr[nPunti - 1] = t1x; tzArr[nPunti - 1] = t1z;
    for (let i = 0; i < nPunti; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(nPunti - 1, i + 1);
      const ds = Math.max(0.25, sArr[i1] - sArr[i0]);
      const cross = txArr[i0] * tzArr[i1] - tzArr[i0] * txArr[i1];
      const dot = txArr[i0] * txArr[i1] + tzArr[i0] * tzArr[i1];
      const kappa = Math.abs(Math.atan2(cross, dot)) / ds;
      vCurvaArr[i] = kappa < 1e-4 ? vLimite : Math.min(vLimite, Math.sqrt(3.0 / kappa), 1.8 / kappa);
    }
    const lutCount = Math.max(1, Math.floor(lunghezza / RAGGIO_LUT_METRI) + 1);
    const lutIdx = new Uint16Array(lutCount);
    let ptr = 0;
    for (let k = 0; k < lutCount; k++) {
      const sq = k * RAGGIO_LUT_METRI;
      while (ptr < nPunti - 2 && sArr[ptr + 1] < sq) ptr++;
      lutIdx[k] = ptr;
    }
    return { nPunti, lunghezza, s: sArr, x: xArr, z: zArr, tx: txArr, tz: tzArr, vCurva: vCurvaArr, lutPasso: RAGGIO_LUT_METRI, lutIdx };
  }
// --- citta-nuova-33 hermite-c1 fine ---
  const dist = Math.hypot(p1x - p0x, p1z - p0z);
  const lambda = clampa(dist * 0.42, 2.5, 16.0);

  const c1x = p0x + t0x * lambda;
  const c1z = p0z + t0z * lambda;
  const c2x = p1x - t1x * lambda;
  const c2z = p1z - t1z * lambda;

  const passiEval = Math.max(12, Math.min(48, Math.ceil(dist / 0.75)));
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
  const nPunti = Math.max(2, Math.ceil(lunghezza / 1.5) + 1);

  const sArr = new Float32Array(nPunti);
  const xArr = new Float32Array(nPunti);
  const zArr = new Float32Array(nPunti);
  const txArr = new Float32Array(nPunti);
  const tzArr = new Float32Array(nPunti);
  const vCurvaArr = new Float32Array(nPunti);

  let seg = 0;
  for (let i = 0; i < nPunti; i++) {
    const sTarget = i === nPunti - 1 ? lunghezza : (i / (nPunti - 1)) * lunghezza;
    while (seg < passiEval - 1 && rawS[seg + 1] < sTarget) {
      seg++;
    }
    const ds = rawS[seg + 1] - rawS[seg];
    const u = ds > 1e-6 ? clampa((sTarget - rawS[seg]) / ds, 0, 1) : 0;
    sArr[i] = sTarget;
    xArr[i] = rawX[seg] + (rawX[seg + 1] - rawX[seg]) * u;
    zArr[i] = rawZ[seg] + (rawZ[seg + 1] - rawZ[seg]) * u;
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

  for (let i = 0; i < nPunti; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(nPunti - 1, i + 1);
    const ds = Math.max(0.5, sArr[i1] - sArr[i0]);
    const cross = txArr[i0] * tzArr[i1] - tzArr[i0] * txArr[i1];
    const dot = txArr[i0] * txArr[i1] + tzArr[i0] * tzArr[i1];
    const dPsi = Math.abs(Math.atan2(cross, dot));
    const kappa = dPsi / ds;
    vCurvaArr[i] = kappa < 1e-4 ? vLimite : Math.min(vLimite, Math.sqrt(ACCELERAZIONE_LATERALE_MAX / kappa));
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
    vCurva: vCurvaArr,
    lutPasso: RAGGIO_LUT_METRI,
    lutIdx
  };
}

function costruisciInversioneCapolinea(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, vLimite) {
  const lx = t0z;
  const lz = -t0x;
  const raggio = Math.max(4.5, Math.hypot(p1x - p0x, p1z - p0z) * 0.7);

  const pMidX = (p0x + p1x) * 0.5 + t0x * raggio * 1.5 + lx * 0.6;
  const pMidZ = (p0z + p1z) * 0.5 + t0z * raggio * 1.5 + lz * 0.6;

  const primaMeta = costruisciCurvaHermite(p0x, p0z, t0x, t0z, pMidX, pMidZ, lx, lz, vLimite);
  const secondaMeta = costruisciCurvaHermite(pMidX, pMidZ, lx, lz, p1x, p1z, t1x, t1z, vLimite);

  const nTot = primaMeta.nPunti + secondaMeta.nPunti - 1;
  const sArr = new Float32Array(nTot);
  const xArr = new Float32Array(nTot);
  const zArr = new Float32Array(nTot);
  const txArr = new Float32Array(nTot);
  const tzArr = new Float32Array(nTot);
  const vArr = new Float32Array(nTot);

  for (let i = 0; i < primaMeta.nPunti; i++) {
    sArr[i] = primaMeta.s[i];
    xArr[i] = primaMeta.x[i];
    zArr[i] = primaMeta.z[i];
    txArr[i] = primaMeta.tx[i];
    tzArr[i] = primaMeta.tz[i];
    vArr[i] = primaMeta.vCurva[i];
  }
  const sOff = primaMeta.lunghezza;
  for (let i = 1; i < secondaMeta.nPunti; i++) {
    const idx = primaMeta.nPunti - 1 + i;
    sArr[idx] = sOff + secondaMeta.s[i];
    xArr[idx] = secondaMeta.x[i];
    zArr[idx] = secondaMeta.z[i];
    txArr[idx] = secondaMeta.tx[i];
    tzArr[idx] = secondaMeta.tz[i];
    vArr[idx] = secondaMeta.vCurva[i];
  }

  const lunghezza = sArr[nTot - 1];
  const lutCount = Math.max(1, Math.floor(lunghezza / RAGGIO_LUT_METRI) + 1);
  const lutIdx = new Uint16Array(lutCount);
  let ptr = 0;
  for (let k = 0; k < lutCount; k++) {
    const sq = k * RAGGIO_LUT_METRI;
    while (ptr < nTot - 2 && sArr[ptr + 1] < sq) ptr++;
    lutIdx[k] = ptr;
  }

  return {
    nPunti: nTot,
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

function puntoSuTratto(tratto, s, out) {
  const n = tratto.nPunti;
  const sClamped = clampa(s, 0, tratto.lunghezza);
  let i = 0;
  while (i < n - 2 && tratto.s[i + 1] < sClamped) i++;
  const ds = tratto.s[i + 1] - tratto.s[i];
  const u = ds > 1e-6 ? (sClamped - tratto.s[i]) / ds : 0;
  out[0] = tratto.x[i] + (tratto.x[i + 1] - tratto.x[i]) * u;
  out[1] = tratto.z[i] + (tratto.z[i + 1] - tratto.z[i]) * u;
}

function calcolaIntersezioneManovre(manA, manB) {
  const passo = 0.5;
  const nA = Math.max(2, Math.ceil(manA.lunghezza / passo) + 1);
  const nB = Math.max(2, Math.ceil(manB.lunghezza / passo) + 1);

  const ptsA = new Float64Array(nA * 2);
  const ptsB = new Float64Array(nB * 2);
  const tmp = new Float64Array(2);

  for (let i = 0; i < nA; i++) {
    const s = (i / (nA - 1)) * manA.lunghezza;
    puntoSuTratto(manA, s, tmp);
    ptsA[i * 2] = tmp[0];
    ptsA[i * 2 + 1] = tmp[1];
  }
  for (let j = 0; j < nB; j++) {
    const s = (j / (nB - 1)) * manB.lunghezza;
    puntoSuTratto(manB, s, tmp);
    ptsB[j * 2] = tmp[0];
    ptsB[j * 2 + 1] = tmp[1];
  }

  let sInA = Infinity;
  let sOutA = -Infinity;
  let sInB = Infinity;
  let sOutB = -Infinity;
  let trovato = false;

  const d2Soglia = DISTANZA_CONFLITTO_METRI * DISTANZA_CONFLITTO_METRI;

  for (let i = 0; i < nA; i++) {
    const ax = ptsA[i * 2];
    const az = ptsA[i * 2 + 1];
    const sA = (i / (nA - 1)) * manA.lunghezza;
    for (let j = 0; j < nB; j++) {
      const dx = ax - ptsB[j * 2];
      const dz = az - ptsB[j * 2 + 1];
      if (dx * dx + dz * dz <= d2Soglia) {
        const sB = (j / (nB - 1)) * manB.lunghezza;
        if (sA < sInA) sInA = sA;
        if (sA > sOutA) sOutA = sA;
        if (sB < sInB) sInB = sB;
        if (sB > sOutB) sOutB = sB;
        trovato = true;
      }
    }
  }

  if (!trovato) return null;
  return { sInA, sOutA, sInB, sOutB };
}

/**
 * Compila tutte le manovre agli incroci e alle estremità/vicoli ciechi,
 * garantendo l'inversione a U sui vicoli senza uscita.
 */
export function compilaIncroci(rete) {
// --- citta-nuova-34 generatore-compilaIncroci inizio ---
  const it34=passiCompilaIncroci34(rete);let r34;do{r34=it34.next();}while(!r34.done);return r34.value;
}
export function* passiCompilaIncroci34(rete) {
// --- citta-nuova-34 generatore-compilaIncroci fine ---
// --- citta-nuova-33 flag-incroci inizio ---
  _usa33Incroci = !!rete.viabilita32;
// --- citta-nuova-33 flag-incroci fine ---
  const incroci = [];
  const incrociMap = new Map();
  const manovre = [];

  for (const nodo of rete.nodi) {
// --- citta-nuova-34 pausa-compilaIncroci-0 inizio ---
    yield; _usa33Incroci=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaIncroci-0 fine ---
    if (nodo.tipo === 'rotonda') continue;

    const entranti = nodo.trattiEntranti.map((id) => rete.tratti[id]);
    const uscenti = nodo.trattiUscenti.map((id) => rete.tratti[id]);
    if (entranti.length === 0 || uscenti.length === 0) continue;

    const manovreNodo = [];
    const eCapolinea = nodo.tipo === 'fine' || uscenti.length === 1;

    for (const inLn of entranti) {
      let candidate = uscenti.filter((outLn) => {
        if (!eCapolinea && outLn.stradaId === inLn.stradaId) return false;
        if (inLn.corsiePerSenso >= 2 && outLn.corsiePerSenso >= 2) {
          return inLn.indiceCorsia === outLn.indiceCorsia;
        }
        if (inLn.corsiePerSenso === 1 && outLn.corsiePerSenso >= 2) {
// --- citta-nuova-33 accesso-corsia-esterna inizio ---
          if (rete.viabilita32) return true;
// --- citta-nuova-33 accesso-corsia-esterna fine ---
          return outLn.indiceCorsia === 0;
        }
        return true;
      });

      if (candidate.length === 0) {
        candidate = uscenti.slice();
      }

      const nIn = inLn.nPunti;
      const p0x = inLn.x[nIn - 1];
      const p0z = inLn.z[nIn - 1];
      const t0x = inLn.tx[nIn - 1];
      const t0z = inLn.tz[nIn - 1];

      for (const outLn of candidate) {
// --- citta-nuova-34 pausa-compilaIncroci-2 inizio ---
    yield; _usa33Incroci=!!rete.viabilita32;
// --- citta-nuova-34 pausa-compilaIncroci-2 fine ---
        const p1x = outLn.x[0];
        const p1z = outLn.z[0];
        const t1x = outLn.tx[0];
        const t1z = outLn.tz[0];

        const cross = t0x * t1z - t0z * t1x;
        const dot = t0x * t1x + t0z * t1z;
        const dPsi = Math.atan2(cross, dot);
        const deg = (dPsi * 180) / Math.PI;

        const eInversione = inLn.stradaId === outLn.stradaId || (nodo.tipo === 'fine' && Math.abs(deg) > 135);
// --- citta-nuova-32 inversioni inizio ---
        if(rete.viabilita32&&eInversione&&nodo.tipo!=='fine')continue;
// --- citta-nuova-32 inversioni fine ---

        let freccia = 0;
        let tipoSvolta = 'diritto';
        if (eInversione) {
          freccia = -1;
          tipoSvolta = 'inversione';
        } else if (deg >= 25) {
          freccia = 1;
          tipoSvolta = 'destra';
        } else if (deg <= -25) {
          freccia = -1;
          tipoSvolta = 'sinistra';
        }

        const vLimite = tipoSvolta === 'inversione'
          ? 5.0
          : tipoSvolta === 'diritto'
            ? Math.min(inLn.vLimite, outLn.vLimite)
            : 6.8;

        const geom = tipoSvolta === 'inversione'
          ? costruisciInversioneCapolinea(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, vLimite)
          : costruisciCurvaHermite(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, vLimite);

// --- citta-nuova-32 curve-incrocio inizio ---
        if(rete.viabilita32&&!eInversione){
          const curve=raccordo32([p0x,p0z,t0x,t0z],[p1x,p1z,t1x,t1z],vLimite);
          // Le auto possono conservare le manovre strette; i bus seguono solo
          // gli assi e le svolte ampie della Linea 1, compresa l'estensione a nord.
          if(curve.lunghezza<geom.lunghezza*1.8)Object.assign(geom,curve);
        }
// --- citta-nuova-32 curve-incrocio fine ---
        const localIdx = manovreNodo.length;
        const trattoManovra = {
          id: rete.tratti.length,
          tipo: 1,
          stradaId: null,
          nodoId: nodo.id,
          nodoIdx: nodo.idx,
          localIdx,
          ingressoId: inLn.id,
          uscitaId: outLn.id,
          nodoDa: nodo.idx,
          nodoA: nodo.idx,
          freccia,
          tipoSvolta,
          angoloDeg: Number(deg.toFixed(1)),
          gerarchia: Math.min(gerarchiaStrada(inLn.tipoStrada), gerarchiaStrada(outLn.tipoStrada)),
          conflittiMask: 0,
          cedeAMask: 0,
          conflittiDettaglio: [],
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

        rete.tratti.push(trattoManovra);
        manovre.push(trattoManovra);
        manovreNodo.push(trattoManovra);
      }
    }

    const mCount = manovreNodo.length;
    for (let i = 0; i < mCount; i++) {
      const mA = manovreNodo[i];
      const inA = rete.tratti[mA.ingressoId];
      for (let j = i + 1; j < mCount; j++) {
        const mB = manovreNodo[j];
        if (mA.ingressoId === mB.ingressoId) continue;
        const inB = rete.tratti[mB.ingressoId];

        const hit = calcolaIntersezioneManovre(mA, mB);
        if (!hit) continue;

        if (i < 31 && j < 31) {
          mA.conflittiMask |= 1 << j;
          mB.conflittiMask |= 1 << i;
        }

        mA.conflittiDettaglio.push({
          bIdx: j,
          bId: mB.id,
          sInA: hit.sInA,
          sOutA: hit.sOutA,
          sInB: hit.sInB,
          sOutB: hit.sOutB
        });
        mB.conflittiDettaglio.push({
          bIdx: i,
          bId: mA.id,
          sInA: hit.sInB,
          sOutA: hit.sOutB,
          sInB: hit.sInA,
          sOutB: hit.sOutA
        });

        if (nodo.bivio68) {
          if (inA.stradaId === nodo.bivio68.ramo) mA.cedeAMask |= 1 << j;
          if (inB.stradaId === nodo.bivio68.ramo) mB.cedeAMask |= 1 << i;
        } else if (mA.gerarchia !== mB.gerarchia) {
          if (mA.gerarchia < mB.gerarchia && j < 31) mA.cedeAMask |= 1 << j;
          else if (mB.gerarchia < mA.gerarchia && i < 31) mB.cedeAMask |= 1 << i;
        } else if (mA.tipoSvolta === 'sinistra' && mB.tipoSvolta !== 'sinistra') {
          if (j < 31) mA.cedeAMask |= 1 << j;
        } else if (mB.tipoSvolta === 'sinistra' && mA.tipoSvolta !== 'sinistra') {
          if (i < 31) mB.cedeAMask |= 1 << i;
        } else {
          const tAx = inA.tx[inA.nPunti - 1];
          const tAz = inA.tz[inA.nPunti - 1];
          const tBx = inB.tx[inB.nPunti - 1];
          const tBz = inB.tz[inB.nPunti - 1];
          const crossRami = tAx * tBz - tAz * tBx;
          if (crossRami > 0.15 && j < 31) {
            mA.cedeAMask |= 1 << j;
          } else if (crossRami < -0.15 && i < 31) {
            mB.cedeAMask |= 1 << i;
          }
        }
      }
    }

    const incrocioObj = {
      id: nodo.id,
      nodoIdx: nodo.idx,
      x: nodo.x,
      z: nodo.z,
      tipo: nodo.tipo,
      bivio68: nodo.bivio68,
      manovre: manovreNodo,
      attivi: []
    };
    incroci.push(incrocioObj);
    incrociMap.set(nodo.id, incrocioObj);
  }

  rete.incroci = incroci;
  rete.incrociMap = incrociMap;
  rete.manovre = manovre;
  return rete;
}

export function costruisciAdiacenzeGrafo(rete) {
  const nTratti = rete.tratti.length;
  const adj = Array.from({ length: nTratti }, () => []);

  for (const t of rete.tratti) {
    if (t.tipo === 1 || t.tipo === 3) {
      if (typeof t.ingressoId === 'number' && t.ingressoId >= 0) {
        adj[t.ingressoId].push(t.id);
      }
      if (typeof t.uscitaId === 'number' && t.uscitaId >= 0) {
        adj[t.id].push(t.uscitaId);
      }
    } else if (t.tipo === 2) {
      if (typeof t.prossimoArcoId === 'number' && t.prossimoArcoId >= 0) {
        adj[t.id].push(t.prossimoArcoId);
      }
    }
  }

  for (const t of rete.tratti) {
    if (t.tipo === 0) {
      if (t.corsiaSx >= 0) adj[t.id].push(t.corsiaSx);
      if (t.corsiaDx >= 0) adj[t.id].push(t.corsiaDx);
    }
  }

  rete.adj = adj;
  return adj;
}

export function percorsoGrafo(rete, daTrattoId, aTrattoId) {
  if (!rete.adj) costruisciAdiacenzeGrafo(rete);
  const n = rete.tratti.length;
  if (daTrattoId < 0 || daTrattoId >= n || aTrattoId < 0 || aTrattoId >= n) return null;
  if (daTrattoId === aTrattoId) return [daTrattoId];

  const dist = new Float64Array(n);
  dist.fill(Infinity);
  const prev = new Int32Array(n);
  prev.fill(-1);
  const visitato = new Uint8Array(n);

  dist[daTrattoId] = 0;

  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visitato[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === aTrattoId) break;
    visitato[u] = 1;

    const vicini = rete.adj[u];
    const tU = rete.tratti[u];
    for (let k = 0; k < vicini.length; k++) {
      const v = vicini[k];
      if (visitato[v]) continue;
      const tV = rete.tratti[v];
      const eCambioCorsia = tU.tipo === 0 && tV.tipo === 0 && tU.stradaId === tV.stradaId;
      const costo = eCambioCorsia ? 3.5 : Math.max(0.2, tV.lunghezza / Math.max(2.0, tV.vLimite));
      const alt = best + costo;
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
      }
    }
  }

  if (!Number.isFinite(dist[aTrattoId])) return null;

  const path = [];
  let curr = aTrattoId;
  while (curr !== -1) {
    path.push(curr);
    curr = prev[curr];
  }
  path.reverse();
  return path;
}
