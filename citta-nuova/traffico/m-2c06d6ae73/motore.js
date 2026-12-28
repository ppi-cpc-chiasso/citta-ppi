// Motore del traffico sulla rete curva (compito 06).
// Ogni fotogramma non alloca: niente array nuovi, niente closure, niente sort con callback.
import { campionaTratto } from './rete.js';
import { compilaIncroci, costruisciAdiacenzeGrafo, percorsoGrafo } from './incroci.js';
import { compilaRotonde, rotondaLiberaPerIngresso, immissioneSicura71, distanzaDavantiInRotonda } from './rotonde.js';

const VERDE = 10;
const GIALLO = 3;
const TUTTO_ROSSO = 1.5;
const GAP_FERMO = 2.0;

function clampa(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function rngMulberry(seme) {
  let a = seme | 0;
  return function casuale() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function indiceDi(lista, v) {
  const n = lista.length;
  const i0 = v._idx;
  if (i0 >= 0 && i0 < n && lista[i0] === v) return i0;
  for (let i = 0; i < n; i++) {
    if (lista[i] === v) {
      v._idx = i;
      return i;
    }
  }
  return -1;
}

function ordinaLista(lista) {
  const n = lista.length;
  for (let i = 1; i < n; i++) {
    const x = lista[i];
    let j = i - 1;
    while (j >= 0 && lista[j].s > x.s) {
      lista[j + 1] = lista[j];
      j--;
    }
    lista[j + 1] = x;
  }
  for (let i = 0; i < n; i++) lista[i]._idx = i;
}

function togliDaLista(lista, v) {
  const i = indiceDi(lista, v);
  if (i < 0) return;
  const n = lista.length;
  for (let k = i; k < n - 1; k++) {
    lista[k] = lista[k + 1];
    lista[k]._idx = k;
  }
  lista.length = n - 1;
  v._idx = -1;
}

function mettiInLista(lista, v) {
  let i = lista.length;
  lista.push(v);
  while (i > 0 && lista[i - 1].s > v.s) {
    lista[i] = lista[i - 1];
    lista[i]._idx = i;
    i--;
  }
  lista[i] = v;
  v._idx = i;
}

function togliAttivo(inc, v) {
  const lista = inc.attivi;
  for (let i = 0; i < lista.length; i++) {
    if (lista[i] === v) {
      lista[i] = lista[lista.length - 1];
      lista.length--;
      v._inAttivi = false;
      return;
    }
  }
}

function mettiAttivo(inc, v) {
  if (v._inAttivi) return;
  inc.attivi.push(v);
  v._inAttivi = true;
}

function eCorsiaAffiancata(cur, altro) {
  if (!cur || !altro || cur.tipo !== 0 || altro.tipo !== 0) return false;
  if (cur.stradaId !== altro.stradaId) return false;
  return altro.id === cur.corsiaSx || altro.id === cur.corsiaDx;
}

function preparaSemafori(mot) {
  const rete = mot.rete;
  const semafori = [];
  for (let ii = 0; ii < rete.incroci.length; ii++) {
    const inc = rete.incroci[ii];
    inc.attivi = [];
    inc.rilascioId = -1;
    inc.rilascioAttesa = -1;
    const visti = new Set();
    const ingressi = [];
    for (let m = 0; m < inc.manovre.length; m++) {
      const man = inc.manovre[m];
      man._inc = inc;
      man.stradaIngresso = rete.tratti[man.ingressoId]?.stradaId; // Compito 09: fase senza maschere troncate.
      const lane = rete.tratti[man.ingressoId];
      if (!lane || visti.has(lane.id)) continue;
      visti.add(lane.id);
      ingressi.push(lane);
    }
    inc.ingressi = ingressi;
    inc.semaforo = null;
    if (inc.tipo !== 'incrocio') continue;
    if (rete.nodi[inc.nodoIdx]?.bivio68) continue;
// --- citta-nuova-35 no-semafori-vicini inizio ---
// --- citta-nuova-56 semafori-citta inizio ---
    // Semafori anche sugli incroci urbani a 42-67 m dalle rotonde (richiesta 19.12.2026).
    const semaforo56=rete.viabilita32&&!globalThis.__SENZA56&&rete.nodi[inc.nodoIdx]?.id==='j-valle';
// --- citta-nuova-56 semafori-citta fine ---
    if(rete.viabilita35&&!semaforo56){const n=rete.nodi[inc.nodoIdx];if(rete.nodi.some(r=>r.tipo==='rotonda'&&Math.hypot(n.x-r.x,n.z-r.z)<r.raggio+52))continue;}
// --- citta-nuova-35 no-semafori-vicini fine ---

    const stradeGrandi = new Set();
    for (let k = 0; k < ingressi.length; k++) {
      const lane = ingressi[k];
      if ((lane.tipoStrada === 'viale' || lane.tipoStrada === 'lungolago') && lane.corsiePerSenso >= 2) {
        stradeGrandi.add(lane.stradaId);
      }
    }
// --- citta-nuova-32 semafori-grandi inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 semafori-grandi fine ---
    if (stradeGrandi.size < 2) continue;
// --- citta-nuova-32 semafori-grandi-fine inizio ---
    }else if(!semaforo56&&!ingressi.some(t=>t.corsiePerSenso>=2))continue;
// --- citta-nuova-32 semafori-grandi-fine fine ---

    const approcci = [];
    const perStrada = new Map();
    for (let m = 0; m < inc.manovre.length; m++) {
      const man = inc.manovre[m];
      const lane = rete.tratti[man.ingressoId];
      if (!lane) continue;
      let ap = perStrada.get(lane.stradaId);
      if (!ap) {
        // --- citta-nuova-09 fasi per asse inizio ---
        // I due sensi della stessa direttrice curva condividono il verde; i conflitti di svolta restano attivi.
        const k = lane.nPunti - 1, tx = lane.tx[k], tz = lane.tz[k];
        ap = mot.urbano && approcci.find(a => Math.abs(a.tx * tx + a.tz * tz) > 0.92);
        if (!ap) { ap = { mask: 0, tx, tz, strade: [] }; approcci.push(ap); }
        ap.strade.push(lane.stradaId);
        perStrada.set(lane.stradaId, ap);
        // --- citta-nuova-09 fasi per asse fine ---
      }
      if (man.localIdx < 31) ap.mask |= 1 << man.localIdx;
    }
    if (approcci.length === 0) continue;

    const fasi = [];
    for (let a = 0; a < approcci.length; a++) {
      fasi.push(approcci[a].mask);
    }
    // Compito 09: ciclo al massimo di 28 s, così anche i nodi con quattro assi non tengono la coda oltre 30 s.
// --- citta-nuova-32 fasi inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 fasi fine ---
    const durataFase = mot.urbano ? Math.min(VERDE + GIALLO + TUTTO_ROSSO, 28 / fasi.length) : VERDE + GIALLO + TUTTO_ROSSO;
// --- citta-nuova-32 fasi32 inizio ---
    } // durata storica in ambito separato
    // Sulle tratte corte, verdi più frequenti evitano che la coda risalga fino alla rotatoria a monte.
    const durataFase = rete.viabilita32
      ? Math.min(18.5, 30 / fasi.length)
      : mot.urbano ? Math.min(VERDE + GIALLO + TUTTO_ROSSO, 28 / fasi.length) : VERDE + GIALLO + TUTTO_ROSSO;
// --- citta-nuova-32 fasi32 fine ---
    const ciclo = durataFase * fasi.length;
    const offset = (Math.hypot(inc.x, inc.z) / 10) % ciclo;
    const sem = {
      inc,
      fasi,
      stradeFasi: approcci.map(a => a.strade), // Compito 09: vale anche oltre 31 manovre per incrocio.
      nFasi: fasi.length,
      durataFase,
      ciclo,
      offset,
      fase: 0,
      stato: 0,
      mask: fasi[0] || 0
    };
    inc.semaforo = sem;
    semafori.push(sem);
  }
  mot.semafori = semafori;
}

function aggiornaSemafori(mot) {
  const lista = mot.semafori;
  for (let i = 0; i < lista.length; i++) {
    const sem = lista[i];
    let t = (mot.tempo + sem.offset) % sem.ciclo;
    if (t < 0) t += sem.ciclo;
    const fase = (t / sem.durataFase) | 0;
    const nel = t - fase * sem.durataFase;
    sem.fase = fase;
    if (nel < sem.durataFase - GIALLO - TUTTO_ROSSO) {
      sem.stato = 0;
      sem.mask = sem.fasi[fase];
    } else if (nel < sem.durataFase - TUTTO_ROSSO) {
      sem.stato = 1;
      sem.mask = sem.fasi[fase];
    } else {
      sem.stato = 2;
      sem.mask = 0;
    }
  }
}

function preparaRete(mot) {
  const rete = mot.rete;
  if (!rete.incroci) compilaIncroci(rete);
  if (!rete.rotonde) compilaRotonde(rete);
  if (!rete.adj) costruisciAdiacenzeGrafo(rete);

  for (let i = 0; i < rete.rotonde.length; i++) {
    const rot = rete.rotonde[i];
    for (let a = 0; a < rot.archi.length; a++) rot.archi[a]._rotonda = rot;
    for (let a = 0; a < rot.raccordiIngresso.length; a++) rot.raccordiIngresso[a]._rotonda = rot;
    for (let a = 0; a < rot.raccordiUscita.length; a++) rot.raccordiUscita[a]._rotonda = rot;
  }
  for (let i = 0; i < rete.tratti.length; i++) {
    const t = rete.tratti[i];
    if (typeof t.raccordoRotondaId === 'number') {
      const r = rete.tratti[t.raccordoRotondaId];
      if (r && r._rotonda) t._rotonda = r._rotonda;
    }
  }

  const arrivi = [];
  for (let i = 0; i < rete.nodi.length; i++) arrivi.push([]);
  const corsie = [];
  for (let i = 0; i < rete.tratti.length; i++) {
    const t = rete.tratti[i];
    if (t.tipo !== 0) continue;
    if (t.nodoA >= 0 && t.nodoA < arrivi.length) arrivi[t.nodoA].push(t.id);
    if (t.lunghezza > 28) corsie.push(t);
  }
  mot.arrivi = arrivi;
  mot.corsieSpawn = corsie;
  preparaSemafori(mot);
  preparaSosta(mot);
}

function sepBox(a, asL, asW, b, bsL, bsW) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const afx = a[2];
  const afz = a[3];
  const bfx = b[2];
  const bfz = b[3];
  const arx = -afz;
  const arz = afx;
  const brx = -bfz;
  const brz = bfx;
  let max = -99;
  for (let k = 0; k < 4; k++) {
    let ux = afx;
    let uz = afz;
    if (k === 1) { ux = arx; uz = arz; }
    else if (k === 2) { ux = bfx; uz = bfz; }
    else if (k === 3) { ux = brx; uz = brz; }
    const dist = Math.abs(dx * ux + dz * uz);
    const rA = asL * Math.abs(afx * ux + afz * uz) + asW * Math.abs(arx * ux + arz * uz);
    const rB = bsL * Math.abs(bfx * ux + bfz * uz) + bsW * Math.abs(brx * ux + brz * uz);
    const sep = dist - rA - rB;
    if (sep > max) max = sep;
  }
  return max;
}

function preparaSosta(mot) {
// --- citta-nuova-38 sosta-leggi inizio ---
  const cache=mot.cache38,mem=cache?.leggi38?.('sosta');
  if(mem){for(let i=0;i<mot.rete.tratti.length;i++)Object.assign(mot.rete.tratti[i],{sSicuroAuto:mem[i*2],sSicuroBus:mem[i*2+1]});return;}
// --- citta-nuova-38 sosta-leggi fine ---
// --- citta-nuova-31 prepara-sosta-veloce inizio ---
  const tratti31 = mot.rete.tratti;
  const campA31 = new Float64Array(5);
  const campB31 = new Float64Array(5);
  const meta31 = new Array(tratti31.length);
  for (let j = 0; j < tratti31.length; j++) {
    const altro = tratti31[j];
    if (altro.lunghezza < 1) { meta31[j] = null; continue; }
    const passi = altro.tipo === 0 && altro.lunghezza > 36 ? 2 : 1;
    const pts = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let pass = 0; pass < passi; pass++) {
      let s0 = 0, s1 = altro.lunghezza;
      if (passi === 2) { if (pass === 0) s1 = 30; else s0 = altro.lunghezza - 30; }
      for (let sb = s0; sb <= s1; sb += 2) {
        campionaTratto(altro, sb, campB31);
        const x = campB31[0], z = campB31[1];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        pts.push(x, z, campB31[2], campB31[3]);
      }
    }
    meta31[j] = { pts: new Float64Array(pts), minX: minX - 12.1, maxX: maxX + 12.1, minZ: minZ - 12.1, maxZ: maxZ + 12.1 };
  }
  for (let i = 0; i < tratti31.length; i++) {
    const lane = tratti31[i];
    lane.sSicuroAuto = lane.lunghezza;
    lane.sSicuroBus = lane.lunghezza;
    if (lane.tipo !== 0 || lane.lunghezza < 8) continue;
    const inizio = lane.lunghezza - 25 > 4 ? lane.lunghezza - 25 : 4;
    let profAuto = -1, profBus = -1;
    for (let s = lane.lunghezza - 1; s >= inizio; s -= 1) {
      campionaTratto(lane, s, campA31);
      const ax = campA31[0], az = campA31[1];
      let unsafeAuto = false, unsafeBus = false;
      for (let j = 0; j < tratti31.length; j++) {
        const altro = tratti31[j], m31 = meta31[j];
        if (!m31 || altro === lane) continue;
        if (altro.tipo === 0 && altro.stradaId === lane.stradaId && altro.senso === lane.senso) continue;
        if (ax < m31.minX || ax > m31.maxX || az < m31.minZ || az > m31.maxZ) continue;
        const pts = m31.pts;
        for (let k = 0; k < pts.length; k += 4) {
          const dx = ax - pts[k], dz = az - pts[k + 1];
          if (dx * dx + dz * dz > 144) continue;
          campB31[0] = pts[k]; campB31[1] = pts[k + 1]; campB31[2] = pts[k + 2]; campB31[3] = pts[k + 3];
          if (!unsafeAuto && sepBox(campA31, 2.2, 0.9, campB31, 2.2, 0.9) < 0.2) unsafeAuto = true;
          if (!unsafeBus && sepBox(campA31, 6, 1.1, campB31, 6, 1.1) < 0.2) unsafeBus = true;
          if (unsafeAuto && unsafeBus) break;
        }
        if (unsafeAuto && unsafeBus) break;
      }
      if (unsafeAuto) profAuto = s;
      if (unsafeBus) profBus = s;
    }
    if (profAuto >= 0) { const retro = profAuto - 3.2; lane.sSicuroAuto = retro > inizio ? retro : inizio; }
    if (profBus >= 0) { const retro = profBus - 7.2; lane.sSicuroBus = retro > inizio ? retro : inizio; }
  }
  return;
// --- citta-nuova-31 prepara-sosta-veloce fine ---
  const tratti = mot.rete.tratti;
  const campA = new Float64Array(5);
  const campB = new Float64Array(5);
  for (let i = 0; i < tratti.length; i++) {
    const lane = tratti[i];
    lane.sSicuroAuto = lane.lunghezza;
    lane.sSicuroBus = lane.lunghezza;
    if (lane.tipo !== 0 || lane.lunghezza < 8) continue;
    const inizio = lane.lunghezza - 25 > 4 ? lane.lunghezza - 25 : 4;
    let profAuto = -1;
    let profBus = -1;
    for (let s = lane.lunghezza - 1; s >= inizio; s -= 1) {
      campionaTratto(lane, s, campA);
      let unsafeAuto = false;
      let unsafeBus = false;
      for (let j = 0; j < tratti.length; j++) {
        const altro = tratti[j];
        if (altro === lane || altro.lunghezza < 1) continue;
        if (altro.tipo === 0 && altro.stradaId === lane.stradaId && altro.senso === lane.senso) continue;
        // Imbocco e coda: due corsie si accostano al nodo anche se una è lunga.
        const passi = altro.tipo === 0 && altro.lunghezza > 36 ? 2 : 1;
        for (let pass = 0; pass < passi; pass++) {
          let s0 = 0;
          let s1 = altro.lunghezza;
          if (passi === 2) {
            if (pass === 0) s1 = 30;
            else s0 = altro.lunghezza - 30;
          }
          for (let sb = s0; sb <= s1; sb += 2) {
            campionaTratto(altro, sb, campB);
            const dx = campA[0] - campB[0];
            const dz = campA[1] - campB[1];
            if (dx * dx + dz * dz > 144) continue;
            if (!unsafeAuto && sepBox(campA, 2.2, 0.9, campB, 2.2, 0.9) < 0.2) unsafeAuto = true;
            if (!unsafeBus && sepBox(campA, 6, 1.1, campB, 6, 1.1) < 0.2) unsafeBus = true;
            if (unsafeAuto && unsafeBus) break;
          }
          if (unsafeAuto && unsafeBus) break;
        }
        if (unsafeAuto && unsafeBus) break;
      }
      if (unsafeAuto) profAuto = s;
      if (unsafeBus) profBus = s;
    }
    // Il centro sicuro sta un muso prima del primo punto che compenetra.
    if (profAuto >= 0) {
      const retro = profAuto - 3.2;
      lane.sSicuroAuto = retro > inizio ? retro : inizio;
    }
    if (profBus >= 0) {
      const retro = profBus - 7.2;
      lane.sSicuroBus = retro > inizio ? retro : inizio;
    }
  }
}

function campione(mot, tratto, s) {
  campionaTratto(tratto, s, mot.camp);
}

function limiteCurva(mot, tratto, s, v) {
  campione(mot, tratto, s);
  let lim = mot.camp[4];
  const avanti = s + Math.max(4, v * 0.7);
  if (avanti < tratto.lunghezza) {
    campione(mot, tratto, avanti);
    if (mot.camp[4] < lim) lim = mot.camp[4];
  }
  if (tratto.vLimite < lim) lim = tratto.vLimite;
// --- citta-nuova-32 curva-32 inizio ---
  if(mot.rete.viabilita32)lim*=Math.sqrt(3/3.2);
// --- citta-nuova-32 curva-32 fine ---
// --- citta-nuova-33 rallenta-prima-curva inizio ---
  const veh = mot._veh33;
  if (mot.rete.viabilita32 && veh) {
    const aFreno = veh.tipo === 'bus' ? 2.0 : 2.6;
    const dMax = Math.min(42, (v * v) / (2 * aFreno) + 10);
    let curT = tratto, curS = s, acc = 0, idxP = veh.iPerc;
    const p = veh.percorso, camp = mot.camp;
    for (let guard = 0; guard < 4 && acc < dMax; guard++) {
      const rem = curT.lunghezza - curS;
      for (let d = 2; d <= rem && acc + d <= dMax; d += 2) {
        campionaTratto(curT, curS + d, camp);
        let vc = camp[4];
        if (curT.tipo === 0) vc *= Math.sqrt(3 / 3.2);
        const allow = Math.sqrt(vc * vc + 2 * aFreno * (acc + d));
        if (allow < lim) lim = allow;
      }
      acc += rem;
      if (acc >= dMax || !p) break;
      let nxt = null;
      for (let k = idxP + 1; k < p.length; k++) {
        const cand = mot.rete.tratti[p[k]];
        if (!cand) break;
        if (cand.tipo === 0 && curT.tipo === 0 && cand.stradaId === curT.stradaId && cand.senso === curT.senso) continue;
        nxt = cand; idxP = k; break;
      }
      if (!nxt) break;
      curT = nxt; curS = 0;
      campionaTratto(curT, 0, camp);
      let vc0 = camp[4];
      if (curT.tipo === 0) vc0 *= Math.sqrt(3 / 3.2);
      const allow0 = Math.sqrt(vc0 * vc0 + 2 * aFreno * acc);
      if (allow0 < lim) lim = allow0;
    }
  }
// --- citta-nuova-33 rallenta-prima-curva fine ---
  return lim;
}

function scegliDestinazione(mot, v) {
  // --- citta-nuova-09 itinerario bus inizio ---
  if (v.ripianificaMobilita) return v.ripianificaMobilita();
  if (v.ripianificaBus) return v.ripianificaBus();
  // --- citta-nuova-09 itinerario bus fine ---
  const rete = mot.rete;
  const arrivi = mot.arrivi;
  const nNodi = rete.nodi.length;
  for (let tent = 0; tent < 16; tent++) {
    const nIdx = (mot.rand() * nNodi) | 0;
    const lista = arrivi[nIdx];
    if (!lista || lista.length === 0) continue;
    if (v.tratto.tipo === 0 && v.tratto.nodoA === nIdx && v.s > v.tratto.lunghezza * 0.5) continue;
    const destId = lista[(mot.rand() * lista.length) | 0];
    if (destId === v.tratto.id) continue;
    const path = percorsoGrafo(rete, v.tratto.id, destId);
    if (!path || path.length < 2) continue;
    v.percorso = path;
    v.iPerc = 0;
    v.nodoDest = nIdx;
    mot.replan++;
    return true;
  }
  const vicini = rete.adj[v.tratto.id];
  if (vicini && vicini.length > 0) {
    const id = vicini[(mot.rand() * vicini.length) | 0];
    v.percorso = [v.tratto.id, id];
    v.iPerc = 0;
    v.nodoDest = -1;
    mot.replan++;
    return true;
  }
  v.percorso = null;
  return false;
}

function riallineaPercorso(v) {
  const p = v.percorso;
  if (!p) return false;
  const id = v.tratto.id;
  if (p[v.iPerc] === id) return true;
// --- citta-nuova-33 riallinea-avanti inizio ---
  for (let i = v.iPerc + 1; i < p.length; i++) {
    if (p[i] === id) { v.iPerc = i; return true; }
  }
// --- citta-nuova-33 riallinea-avanti fine ---
  const da = v.iPerc > 2 ? v.iPerc - 2 : 0;
  for (let i = da; i < p.length; i++) {
    if (p[i] === id) {
      v.iPerc = i;
      return true;
    }
  }
  return false;
}

function aggiornaContesto(mot, v) {
  const tr = v.tratto;
  const rot = tr._rotonda || null;
  v.rotonda = rot;
  if (tr.tipo === 3) v.ramoInIdx = tr.ramoIdx;
  else if (tr.tipo === 0 && typeof tr.raccordoRotondaId === 'number') {
    const r = mot.rete.tratti[tr.raccordoRotondaId];
    v.ramoInIdx = r ? r.ramoIdx : -1;
  } else if (!rot) v.ramoInIdx = -1;

  v.manovra = null;
  v.uscitaRotonda = -1;
  const p = v.percorso;
  if (!p) return;
  let laneId = tr.id;
  const fine = p.length < v.iPerc + 6 ? p.length : v.iPerc + 6;
  for (let i = v.iPerc + 1; i < fine; i++) {
    const t = mot.rete.tratti[p[i]];
    if (!t) break;
    if (eCorsiaAffiancata(mot.rete.tratti[laneId], t)) {
      laneId = t.id;
      continue;
    }
    if ((t.tipo === 1 || t.tipo === 3) && t.ingressoId === laneId) {
      if (t.tipo === 1) v.manovra = t;
    }
    break;
  }
  if (!rot) return;
  for (let i = v.iPerc; i < p.length; i++) {
    const t = mot.rete.tratti[p[i]];
    if (t && t.tipo === 3 && t.sottoTipo === 'uscita' && t.rotondaId === rot.id) {
      v.uscitaRotonda = t.ramoIdx;
      return;
    }
  }
}

function gapDavanti(mot, v) {
  if (v.fantasma) {
    mot.gap = Infinity;
    mot.gapV = 0;
    mot.gapOk = 0;
    return;
  }
  const rete = mot.rete;
  const tr = v.tratto;
  const lista = tr.veicoli;
  const idx = indiceDi(lista, v);
  let gap = Infinity;
  let vel = tr.vLimite || 8;
  let ok = false;
  if (idx >= 0) {
    for (let k = idx + 1; k < lista.length; k++) {
      const a = lista[k];
      if (a.fantasma && !a.inAtterraggio) continue;
      gap = a.s - v.s - v.semiL - a.semiL;
      vel = a.v;
      ok = true;
      break;
    }
  }
  const D = v.v * 2.5 + v.lunghezza + 8;
  const guarda = D > 24 ? D : 24;
  let acc = tr.lunghezza - v.s;
  if (acc < guarda && v.percorso) {
    const p = v.percorso;
    let prev = tr;
    let guard = 0;
    for (let i = v.iPerc + 1; i < p.length && acc < guarda && guard < 7; i++) {
      const t = rete.tratti[p[i]];
      if (!t) break;
      guard++;
      if (eCorsiaAffiancata(prev, t)) {
        prev = t;
        continue;
      }
      const vl = t.veicoli;
      for (let k = 0; k < vl.length; k++) {
        const a = vl[k];
        if (a === v || (a.fantasma && !a.inAtterraggio)) continue;
        const g = acc + a.s - v.semiL - a.semiL;
        if (g < gap) {
          gap = g;
          vel = a.v;
          ok = true;
        }
        break;
      }
      acc += t.lunghezza;
      prev = t;
      if (ok && gap < 3) break;
    }
  }
// --- citta-nuova-74 inseguimento-rotonda inizio ---
  if (v.rotonda && (tr.tipo === 2 || tr.tipo === 3)) {
    if (distanzaDavantiInRotonda(v.rotonda, v, rete, mot._rotDav, guarda)) {
      if (mot._rotDav[0] < gap) {
        gap = mot._rotDav[0];
        vel = mot._rotDav[1];
        ok = true;
      }
    }
  }
// --- citta-nuova-74 inseguimento-rotonda fine ---
  mot.gap = gap;
  mot.gapV = vel;
  mot.gapOk = ok ? 1 : 0;
}

function dettaglioCon(man, altroId) {
  const det = man.conflittiDettaglio;
  if (!det) return null;
  for (let i = 0; i < det.length; i++) {
    if (det[i].bId === altroId) return det[i];
  }
  return null;
}

function spazioUscita(lane, v) {
  const lista = lane.veicoli;
  let primo = null;
  for (let i = 0; i < lista.length; i++) {
    if (lista[i] !== v && !lista[i].fantasma) {
      primo = lista[i];
      break;
    }
  }
  if (!primo) return Infinity;
  return primo.s - primo.semiL - v.semiL;
}

function riserva(v) {
  if (v.fantasma || !v.manovra || !v.manovra._inc) {
    v.prenotato = false;
    return;
  }
  if (v.fermoPrima > 0.35) {
    v.prenotato = false;
    return;
  }
  v.prenotato = true;
  mettiAttivo(v.manovra._inc, v);
}

function valutaIncrocio(mot, v, vTarget) {
  if (v.fantasma) {
    v.prenotato = false;
    v.attesaInc = 0;
    v.fermoPrima = 0;
    return vTarget;
  }
  const man = v.manovra;
  if (!man || !man._inc) return vTarget;
  const tr = v.tratto;
  if (tr.tipo !== 0 || man.ingressoId !== tr.id) return vTarget;
// --- citta-nuova-32 stop-rosso-coda inizio ---
  if(mot.rete.viabilita32&&man._inc.semaforo&&tr.stopSemaforo32!=null){
    const sem32=man._inc.semaforo,verde32=sem32.stato===0&&sem32.stradeFasi[sem32.fase].includes(man.stradaIngresso);
    const giallo32=sem32.stato===1&&sem32.stradeFasi[sem32.fase].includes(man.stradaIngresso);
    const dist32=tr.stopSemaforo32-v.semiL-v.s;
    const puoPassare32=giallo32&&dist32<v.v*v.v/6+v.v*.35+.4;
    if(!verde32&&!puoPassare32&&dist32>=-.05){
      v.fermoPerRosso=true;v.attesaFerma=0;v.sAvanti=v.s;
      mot.ferma=Math.min(mot.ferma,Math.max(0,dist32));
      const limite = Math.min(Math.sqrt(Math.max(0,6*dist32)),Math.max(0,dist32)*1.4);
      if (limite < vTarget) v.motivo=2;
      return Math.min(vTarget,limite);
    }
  }
// --- citta-nuova-32 stop-rosso-coda fine ---
  if (haQualcunoDavanti(v)) return vTarget;
  const rem = tr.lunghezza - v.s;
  const linea = v.semiL > 3 ? tr.sSicuroBus : tr.sSicuroAuto;
  const sStop = tr.arresto67 == null ? (linea > 0 && linea < tr.lunghezza ? linea : tr.lunghezza)
    : Math.max(0, tr.arresto67 - v.semiL);
  const dPrenota = Math.max(5, v.v * v.v / 12 + 2.5);
  if (v.s < sStop - dPrenota - 6 && rem > dPrenota + v.semiL + 6) return vTarget;

  const inc = man._inc;
  const sem = inc.semaforo;
  const distFront = sStop - v.s;
  let oltreLineaSemaforo = false;
// --- citta-nuova-32 stop-rosso inizio ---
  if(mot.rete.viabilita32&&sem&&tr.stopSemaforo32!=null){
    const verde=sem.stato===0&&sem.stradeFasi[sem.fase].includes(man.stradaIngresso);
    const giallo=sem.stato===1&&sem.stradeFasi[sem.fase].includes(man.stradaIngresso);
    const dist=tr.stopSemaforo32-v.semiL-v.s;
    const puoPassareGiallo=giallo&&dist<v.v*v.v/6+v.v*.35+.4;
    if(!verde&&!puoPassareGiallo&&dist>=-.05){
      v.fermoPerRosso=true;v.attesaFerma=0;v.sAvanti=v.s;
      mot.ferma=Math.min(mot.ferma,Math.max(0,dist));
      const limite = Math.min(Math.sqrt(Math.max(0,6*dist)),Math.max(0,dist)*1.4);
      if (limite < vTarget) v.motivo=2;
      return Math.min(vTarget,limite);
    }
    // Chi ha superato la linea può sgomberare anche dopo il cambio di fase.
    // I conflitti con i veicoli ancora in manovra valgono fino all'ingresso nell'incrocio.
    oltreLineaSemaforo=dist<-.25&&v.v>1;
  }
// --- citta-nuova-32 stop-rosso fine ---
  let perRosso = false;

  if (sem && !oltreLineaSemaforo) {
    const bit = v.urbano ? sem.stradeFasi[sem.fase].includes(man.stradaIngresso) : man.localIdx < 31 ? (sem.mask & (1 << man.localIdx)) !== 0 : true;
    if (sem.stato === 2 || !bit) {
      // Chi ha già superato la linea d'arresto con il giallo sgombera l'incrocio durante il tutto-rosso.
      if (!(mot.mobilita && sem.stato === 2 && bit && distFront < -0.25)) perRosso = true;
    } else if (sem.stato === 1) {
      const cicloId = (mot.tempo + sem.offset) / sem.ciclo | 0;
      if (v.gialloCiclo !== cicloId || v.gialloFase !== sem.fase) {
        const libero = distFront > 0 ? distFront : 0;
        v.gialloPassa = libero < v.v * v.v / 8 + v.v * 0.3 + 0.3 ? 1 : 0;
        v.gialloCiclo = cicloId;
        v.gialloFase = sem.fase;
      }
      if (!v.gialloPassa) perRosso = true;
    }
  }

  let bloccaUscita = false;
  let spazio = Infinity;
  let bloccaConflitto = false;
  let vivo = false;
  let bloccaCede = false;

  if (!perRosso) {
    const uscita = mot.rete.tratti[man.uscitaId];
    if (uscita && uscita.tipo === 0) {
      spazio = spazioUscita(uscita, v);
      const bisogno = v.attesaFerma > 12 ? v.lunghezza * 0.5 + 0.8 : v.attesaFerma > 6 ? v.lunghezza + 1.5 : v.lunghezza * 2 + 2.5;
      if (spazio < bisogno) bloccaUscita = true;
    }

    const attivi = inc.attivi;
    const nAtt = attivi.length;
    for (let i = 0; i < nAtt; i++) {
      const a = attivi[i];
      if (a === v || a.fantasma) continue;
      const aTr = a.tratto;
      let altroId = -1;
      let sAltro = 0;
      if (aTr.tipo === 1 && aTr._inc === inc) {
        altroId = aTr.id;
        sAltro = a.s;
      } else if (a.manovra && a.manovra._inc === inc) {
        altroId = a.manovra.id;
        sAltro = 0;
      }
      if (altroId < 0 || altroId === man.id) continue;
      const det = dettaglioCon(man, altroId);
      if (!det) continue;
      const limite = det.sOutB + a.lunghezza + 1.2;
      if (aTr.tipo === 1) {
        if (sAltro < limite) {
          bloccaConflitto = true;
          vivo = true;
        }
      } else if (a.prenotato) {
        bloccaConflitto = true;
      }
    }

    if (!bloccaUscita && !bloccaConflitto && !sem) {
      const ingressi = inc.ingressi;
      for (let k = 0; k < ingressi.length; k++) {
        const lane = ingressi[k];
        if (lane === tr) continue;
        const lv = lane.veicoli;
        for (let j = 0; j < lv.length; j++) {
          const a = lv[j];
          if (a === v || a.fantasma || !a.manovra || a.manovra._inc !== inc) continue;
          const remA = lane.lunghezza - a.s;
          if (remA > 22) continue;
          const det = dettaglioCon(man, a.manovra.id);
          if (!det && (man.conflittiMask & (1 << a.manovra.localIdx)) === 0) continue;
          const cedo = man.localIdx < 31 && a.manovra.localIdx < 31 && (man.cedeAMask & (1 << a.manovra.localIdx)) !== 0;
          const luiCede = man.localIdx < 31 && a.manovra.localIdx < 31 && (a.manovra.cedeAMask & (1 << man.localIdx)) !== 0;
          let cedoIo = cedo && !luiCede;
          if (cedo === luiCede) {
            // La svolta a sinistra dall'asse cede a chi arriva dal senso opposto.
            const sinistra = man.tipoSvolta === 'sinistra', opposto = a.manovra.tipoSvolta === 'sinistra';
            cedoIo = inc.bivio68 && sinistra !== opposto ? sinistra : v.id > a.id;
          }
          if (v.attesaInc >= 3 && v.attesaInc >= a.attesaInc && (v.attesaInc > a.attesaInc || v.id < a.id)) {
            cedoIo = false;
          }
          if (a.attesaInc >= 3 && a.attesaInc > v.attesaInc) cedoIo = true;
          if (cedoIo) bloccaCede = true;
        }
      }
    }

    // Un solo veicolo per incrocio, il più atteso, entra se la coda non si scioglie.
    // Non forza il rosso e non entra se qualcuno sta davvero attraversando, salvo dopo 14 s.
    if (v.rilascio === 1) v.impegno = 1;
    if (v.impegno === 1) {
      bloccaUscita = false;
      bloccaCede = false;
      if (!vivo) bloccaConflitto = false;
    }
  }

  let blocca = perRosso || bloccaUscita || bloccaConflitto || bloccaCede;
  // Oltre la linea e non al rosso: è già dentro, fermarlo lo lascia nel mezzo.
  const superatoArresto = tr.arresto67 == null ? distFront <= 0.2 : distFront < -0.05;
  if (blocca && !perRosso && !bloccaConflitto && superatoArresto && !manovraIngombra(v)) {
    v.impegno = 1;
    blocca = false;
  }
  // Manovra corta o con un mezzo lungo: un solo veicolo, altrimenti i rettangoli si tagliano.
  if (!perRosso && manovraIngombra(v)) {
    blocca = true;
    v.impegno = 0;
  }

  if (perRosso) {
    v.fermoPerRosso = true;
    v.attesaFerma = 0;
    v.sAvanti = v.s;
  }

  if (blocca) {
    mot.ferma = distFront;
    if (distFront < 28) {
      // --- citta-nuova-82 frenata-morbida-incrocio inizio ---
      const alvo = distFront > 0 ? (tr.sDenti82 != null ? Math.min(distFront * 1.25, Math.sqrt(10 * distFront)) : distFront * 1.25) : 0;
      // --- citta-nuova-82 frenata-morbida-incrocio fine ---
      if (alvo < vTarget) {
        vTarget = alvo;
        v.motivo = perRosso ? 3 : 2;
      }
    }
    if (!perRosso && v.v < 0.35 && distFront < 8 && distFront > -1) v.attesaInc += mot.dt;
    else if (perRosso) v.attesaInc = 0;
    if (v.v < 0.25 && distFront > 0.8) v.fermoPrima += mot.dt;
    else v.fermoPrima = 0;
    if (v.fermoPrima > 0.35) v.prenotato = false;
    return vTarget;
  }

  v.attesaInc = 0;
  v.fermoPrima = 0;
  if (rem < dPrenota + v.semiL) riserva(v);
  return vTarget;
}

function valutaRotonda(mot, v, vTarget) {
  if (v.fantasma) return vTarget;
  const rot = v.rotonda;
  const tr = v.tratto;
  if (!rot) return vTarget;
  const rete = mot.rete;
  if (tr.tipo === 0 && typeof tr.raccordoRotondaId === 'number') {
    const rem = tr.lunghezza - v.s;
    const racc = rete.tratti[tr.raccordoRotondaId];
    // --- citta-nuova-82 arresto-rotonda-corsia inizio ---
    let distStop = tr.arresto67 == null ? rem - v.semiL - 0.9 : tr.arresto67 - v.semiL - v.s;
    let incrocioUscitaAttivo = false;
    if (racc && racc.incrociaUscita82) {
      for (let k = 0; k < racc.incrociaUscita82.length; k++) {
        const ic = racc.incrociaUscita82[k];
        const rOut = rete.tratti[ic.raccOutId];
        if (!rOut || !rOut.veicoli.length) continue;
        for (let j = 0; j < rOut.veicoli.length; j++) {
          const u = rOut.veicoli[j];
          if (!u.fantasma && u.s < ic.sMaxOut) {
            const dHold = tr.lunghezza + ic.sStopPrimaIn - v.semiL - v.s;
            if (dHold >= -0.05 && dHold < distStop) { distStop = dHold; incrocioUscitaAttivo = true; }
            break;
          }
        }
      }
    }
    const haDenti82 = tr.sDenti82 != null;
    const superatoLinea = haDenti82 && tr.arresto67 - v.semiL > 0.1 && distStop < -0.15 && v.v > 0.5 && !incrocioUscitaAttivo;
    const sogliaAttivazione = haDenti82 ? Math.max(12, v.v * v.v / 6 + 4.0) : Math.max(6, v.v * v.v / 10 + 3.0);
    if (!superatoLinea && (rem < 22 || distStop < sogliaAttivazione)) {
      const dist = rem + (racc ? racc.lunghezza : 7);
      let libera = incrocioUscitaAttivo ? false : rotondaLiberaPerIngresso(rot, v.ramoInIdx, v, rete, dist);
      if (v.rotondaTratto !== tr.id) {
        v.rotondaTratto = tr.id;
        v.sRotonda = v.s;
        v.attesaRotonda = 0;
      } else if (v.s > v.sRotonda + 2) {
        v.sRotonda = v.s;
        v.attesaRotonda = 0;
      } else {
        v.attesaRotonda += mot.dt;
      }
// --- citta-nuova-39 attesa-anello-prima inizio ---
/*
// --- citta-nuova-39 attesa-anello-prima fine ---
      if (!libera && (v.attesaFerma > 6 || v.attesaRotonda > 8)) libera = true;
// --- citta-nuova-39 attesa-anello-dopo inizio ---
*/
      if (!mot.rete.viabilita39 && !incrocioUscitaAttivo && !libera && (v.attesaFerma > 6 || v.attesaRotonda > 8)) libera = true;
// --- citta-nuova-39 attesa-anello-dopo fine ---
// --- citta-nuova-71 sblocco-bus-rotonda inizio ---
      // Dopo 5-7 s di attesa all'ingresso, entra non appena la bocca dell'anello è fisicamente libera.
      const sogliaSblocco = v.lungo ? 5 : 7;
      if (!incrocioUscitaAttivo && !libera && (v.attesaFerma > sogliaSblocco || v.attesaRotonda > sogliaSblocco) && immissioneSicura71(rot, v.ramoInIdx, v, rete)) libera = true;
// --- citta-nuova-71 sblocco-bus-rotonda fine ---
      if (!libera) {
        const alvo = distStop > 0 ? (haDenti82 ? Math.min(distStop * 1.3, Math.sqrt(9 * distStop)) : distStop * 1.3) : 0;
        if (alvo < vTarget) {
          vTarget = alvo;
          v.motivo = 5;
        }
        mot.ferma = Math.min(mot.ferma, distStop);
      }
    }
    // --- citta-nuova-82 arresto-rotonda-corsia fine ---
  } else if (tr.tipo === 3 && tr.sottoTipo === 'ingresso') {
    const rem = tr.lunghezza - v.s;
    // Sul raccordo il muso raggiunge la zona di conflitto a sConflitto74 - semiL:
    // ci si ferma PRIMA dei triangoli (arresto82) e comunque prima di invadere l'anello.
    const sConf = tr.sConflitto74 != null ? tr.sConflitto74 : Math.max(0, tr.lunghezza - 4.0);
    // --- citta-nuova-82 arresto-rotonda-raccordo inizio ---
    const sLimiteConfRaw = sConf - v.semiL - 0.6;
    const haArresto82 = tr.arresto82 != null;
    let sLimiteRaw = haArresto82 ? Math.min(tr.arresto82 - v.semiL, sLimiteConfRaw) : sLimiteConfRaw;
    let incrocioUscitaAttivo = false;
    if (tr.incrociaUscita82) {
      for (let k = 0; k < tr.incrociaUscita82.length; k++) {
        const ic = tr.incrociaUscita82[k];
        const rOut = rete.tratti[ic.raccOutId];
        if (!rOut || !rOut.veicoli.length) continue;
        for (let j = 0; j < rOut.veicoli.length; j++) {
          const u = rOut.veicoli[j];
          if (!u.fantasma && u.s < ic.sMaxOut) {
            const sHold = ic.sStopPrimaIn - v.semiL;
            if (sHold > 0.05 && v.s <= sHold + 0.05 && sHold < sLimiteRaw) { sLimiteRaw = sHold; incrocioUscitaAttivo = true; }
            break;
          }
        }
      }
    }
    const sLimiteStop = Math.max(0, sLimiteRaw);
    const sbalzo = !haArresto82 && v.lungo && rete.tratti[tr.ingressoId]?.arresto67 != null ? v.semiL : 0;
    const primaDelLimite = haArresto82 ? (sLimiteRaw > 0.05 && v.s <= sLimiteStop + 0.05) : (v.s < sLimiteStop);
    if (primaDelLimite) {
      if (haArresto82) {
        if (v.rotondaTratto !== tr.id) {
          v.rotondaTratto = tr.id;
          v.sRotonda = v.s;
          v.attesaRotonda = 0;
        } else if (v.s > v.sRotonda + 2) {
          v.sRotonda = v.s;
          v.attesaRotonda = 0;
        } else {
          v.attesaRotonda += mot.dt;
        }
      }
// --- citta-nuova-71 raccordo-bus-impegnato inizio ---
      let libera = incrocioUscitaAttivo ? false
        : (!haArresto82 && v.lungo && v.s > 1.5)
        ? immissioneSicura71(rot, tr.ramoIdx, v, rete)
        : rotondaLiberaPerIngresso(rot, tr.ramoIdx, v, rete, Math.max(0, rem - sbalzo));
      const sogliaSblocco = haArresto82 ? (v.lungo ? 5 : 7) : (v.lungo ? 2 : 6);
      if (!incrocioUscitaAttivo && !libera && (v.attesaFerma > sogliaSblocco || (haArresto82 && v.attesaRotonda > sogliaSblocco))) {
        if (immissioneSicura71(rot, tr.ramoIdx, v, rete) || !mot.rete.viabilita39) libera = true;
      }
// --- citta-nuova-71 raccordo-bus-impegnato fine ---
      if (!libera) {
        const distStop = Math.max(0, sLimiteStop - v.s);
        const alvo = distStop > 0
          ? (haArresto82 ? Math.min(distStop * 1.3, Math.sqrt(9 * distStop)) : Math.min(distStop * 1.45, Math.sqrt(8 * distStop)))
          : 0;
        if (alvo < vTarget) {
          vTarget = alvo;
          v.motivo = 5;
        }
        mot.ferma = Math.min(mot.ferma, distStop);
      }
    }
    // --- citta-nuova-82 arresto-rotonda-raccordo fine ---
  } else if (tr.tipo === 3 && tr.sottoTipo === 'uscita') {
    // Il raccordo è corto: fermarsi in fondo mette il muso sulla corsia di uscita.
    if ((!mot.gapOk || mot.gap > 2.8) && vTarget < 1.6) vTarget = 1.6;
  }
  return vTarget;
}

function cambioCorsiaSicuro(mot, v, nxt, urgente) {
  const cur = v.tratto;
  const sT = v.s * (nxt.lunghezza / (cur.lunghezza > 0.001 ? cur.lunghezza : 0.001));
  if (!v.fantasma) {
    const margine = urgente ? 0.8 : 3.2;
    const lista = nxt.veicoli;
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      if (a.fantasma) continue;
      const need = v.semiL + a.semiL + margine + (a.v > v.v ? (a.v - v.v) * 0.35 : 0);
      const ds = a.s - sT;
      if (ds < 0) {
        if (-ds < v.semiL + a.semiL + margine) return false;
      } else if (ds < need) return false;
    }
    const ve = mot.veicoli;
    campione(mot, nxt, sT);
    const x = mot.camp[0];
    const z = mot.camp[1];
    const raggio = v.semiL + 6;
    for (let i = 0; i < ve.length; i++) {
      const a = ve[i];
      if (a === v || a.fantasma || a.tratto === nxt) continue;
      const dx = a.x - x;
      const dz = a.z - z;
      if (dx * dx + dz * dz < raggio * raggio && a.tratto.tipo === 0 && a.tratto.stradaId === nxt.stradaId) {
        return false;
      }
    }
  }
  togliDaLista(cur.veicoli, v);
// --- citta-nuova-33 cambio-corsia-morbido inizio ---
  const oldX33 = v.xVis != null ? v.xVis : v.x;
  const oldZ33 = v.zVis != null ? v.zVis : v.z;
// --- citta-nuova-33 cambio-corsia-morbido fine ---
  v.tratto = nxt;
  v.s = clampa(sT, 0, nxt.lunghezza > 0.05 ? nxt.lunghezza - 0.05 : 0);
  v.sAvanti = v.s;
  if (!riallineaPercorso(v)) {
    v.iPerc++;
    if (v.percorso && v.iPerc < v.percorso.length && v.percorso[v.iPerc] !== nxt.id) {
      v.percorso = null;
    }
  }
  mettiInLista(nxt.veicoli, v);
// --- citta-nuova-33 cambio-corsia-blend inizio ---
  if (mot.rete.viabilita32) {
    campione(mot, nxt, v.s);
    const dxL = oldX33 - mot.camp[0], dzL = oldZ33 - mot.camp[1];
    const latOff = dxL * (-mot.camp[3]) + dzL * mot.camp[2];
    v._cambio33 = { lat: latOff, t: 0, dur: 1.6 };
    v._cdCambio33 = 2.5;
  }
// --- citta-nuova-33 cambio-corsia-blend fine ---
  return true;
}

function provaCambioCorsia(mot, v) {
  const p = v.percorso;
  const cur = v.tratto;
  if (!p || cur.tipo !== 0) return false;
// --- citta-nuova-33 cooldown-cambio inizio ---
  if (mot.rete.viabilita32 && (v._cdCambio33 || 0) > 0) return false;
// --- citta-nuova-33 cooldown-cambio fine ---
  let nxt = null;
  for (let i = v.iPerc + 1; i < p.length && i < v.iPerc + 3; i++) {
    const t = mot.rete.tratti[p[i]];
    if (!t) break;
    if (eCorsiaAffiancata(cur, t)) {
      nxt = t;
      break;
    }
    break;
  }
  if (!nxt) return false;
  const rem = cur.lunghezza - v.s;
  const urgente = rem < 28 || v.attesaFerma > 4;
  if (!urgente && rem > cur.lunghezza - 8 && v.s < 6) {
    // all'inizio del tratto si può già cambiare, se è libero
  }
  return cambioCorsiaSicuro(mot, v, nxt, urgente);
}

function successoreFine(mot, v) {
  const p = v.percorso;
  const cur = v.tratto;
  if (!p) return null;
  for (let i = v.iPerc + 1; i < p.length; i++) {
    const t = mot.rete.tratti[p[i]];
    if (!t) return null;
    if (eCorsiaAffiancata(cur, t)) continue;
    if (t.ingressoId === cur.id || t.id === cur.uscitaId || t.id === cur.prossimoArcoId) return t;
    if (cur.tipo === 2 && t.tipo === 3 && t.sottoTipo === 'uscita' && t.ramoIdx === v.uscitaRotonda && t.rotondaId === (cur.rotondaId || (cur._rotonda && cur._rotonda.id))) {
      return t;
    }
    return null;
  }
  return null;
}

function deviaDallaCorsia(mot, v) {
  // Il bus conserva le manovre della linea anche quando deve aspettare un cambio corsia sicuro.
  if (v.servizioBus) return false;
  const cur = v.tratto;
  const vicini = mot.rete.adj[cur.id];
  if (!vicini) return false;
  const partenza = (mot.rand() * vicini.length) | 0;
  for (let k = 0; k < vicini.length; k++) {
    const t = mot.rete.tratti[vicini[(partenza + k) % vicini.length]];
    if (!t || t.ingressoId !== cur.id || (t.tipo !== 1 && t.tipo !== 3)) continue;
    const dopo = t.uscitaId;
    if (typeof dopo !== 'number' || dopo < 0) continue;
    let destId = -1;
    if (v.nodoDest >= 0 && mot.arrivi[v.nodoDest] && mot.arrivi[v.nodoDest].length) {
      destId = mot.arrivi[v.nodoDest][(mot.rand() * mot.arrivi[v.nodoDest].length) | 0];
    }
    let rest = null;
    if (destId >= 0 && destId !== dopo) rest = percorsoGrafo(mot.rete, dopo, destId);
    const path = [cur.id, t.id];
    if (rest && rest.length > 1) {
      for (let i = 1; i < rest.length; i++) path.push(rest[i]);
    } else if (dopo !== cur.id) path.push(dopo);
    v.percorso = path;
    v.iPerc = 0;
    mot.replan++;
    return true;
  }
  return false;
}

function transita(mot, v) {
  let salti = 0;
  while (v.s >= v.tratto.lunghezza - 1e-4 && salti < 4) {
    const cur = v.tratto;
    if (cur.tipo === 0) {
      const p = v.percorso;
      if (p) {
        for (let i = v.iPerc + 1; i < p.length && i < v.iPerc + 3; i++) {
          const t = mot.rete.tratti[p[i]];
          if (t && eCorsiaAffiancata(cur, t)) {
            if (!cambioCorsiaSicuro(mot, v, t, true)) deviaDallaCorsia(mot, v);
            break;
          }
          break;
        }
      }
    }
    if (v.tratto !== cur) {
      salti++;
      continue;
    }
    let next = successoreFine(mot, v);
    let dirottato = false;
    // La bocca occupata non si imbocca: si resta sull'anello e si riprova al giro dopo.
    if (!v.fantasma && next && v.tratto.tipo === 2 && next.tipo === 3 && next.sottoTipo === 'uscita' && !boccaLibera(mot, next, v)) {
      const alt = mot.rete.tratti[v.tratto.prossimoArcoId];
      if (alt && alt !== next) {
        if (mot.rete.viabilita35 && v.servizioBus && v.percorso[v.iPerc+1] === next.id) {
          // Inserisci il giro di attesa prima della stessa uscita. Il riallineamento
          // altrimenti può saltare al passaggio successivo sullo stesso arco.
          const giro = [];
          let arco = alt;
          while (arco !== cur && giro.length < v.rotonda.archi.length) {
            giro.push(arco.id);
            arco = mot.rete.tratti[arco.prossimoArcoId];
          }
          if (arco === cur) v.percorso.splice(v.iPerc+1,0,...giro,cur.id);
        }
        next = alt;
        dirottato = true;
      }
    }
    if (!next) {
      v.s = cur.lunghezza > 0.02 ? cur.lunghezza - 0.02 : 0;
      v.v = 0;
      if (v.bloccoReplan > 0) break;
      scegliDestinazione(mot, v);
      v.bloccoReplan = 0.4;
      break;
    }
    const overflow = v.s - cur.lunghezza;
    togliDaLista(cur.veicoli, v);
    if (cur.tipo === 1) togliAttivo(cur._inc, v);
    v.prenotato = false;
// --- citta-nuova-33 prev-tratto inizio ---
    v._prevTratto33 = cur;
// --- citta-nuova-33 prev-tratto fine ---
    v.tratto = next;
    v.s = overflow > 0 ? overflow : 0;
    v.sAvanti = v.s;
    if (!v.fantasma && next.tipo === 1 && next._inc) mettiAttivo(next._inc, v);
    if (!riallineaPercorso(v)) {
      v.percorso = null;
    }
    if (dirottato) {
// --- citta-nuova-33 dirottato-continuo inizio ---
      if (mot.rete.viabilita32) {
        applicaPosa(mot, v);
        if (infilatoNelTratto(v) || gapMinimo(mot, v) < 0.15) {
          const fine = next.lunghezza - 0.05;
          for (let s = v.s + 0.5; s < fine; s += 0.5) {
            v.s = s; applicaPosa(mot, v);
            if (!infilatoNelTratto(v) && gapMinimo(mot, v) >= 0.15) break;
          }
          v.sAvanti = v.s;
        }
      } else {
// --- citta-nuova-33 dirottato-continuo fine ---
      const fine = next.lunghezza - 0.05;
      let s = v.semiL + 1.5;
      if (s < 1.5) s = 1.5;
      let ok = false;
      for (; s < fine; s += 1.4) {
        v.s = s;
        applicaPosa(mot, v);
        if (!infilatoNelTratto(v) && gapMinimo(mot, v) >= 0.15) {
          ok = true;
          break;
        }
      }
      if (!ok) v.s = fine > 0.4 ? fine : 0;
      v.sAvanti = v.s;
      applicaPosa(mot, v);
// --- citta-nuova-33 dirottato-continuo-chiudi inizio ---
      }
// --- citta-nuova-33 dirottato-continuo-chiudi fine ---
    }
    mettiInLista(next.veicoli, v);
    salti++;
  }
}

function separaCorsia(lista) {
  ordinaLista(lista);
  const n = lista.length;
  let ultimo = null;
  for (let i = n - 1; i >= 0; i--) {
    if (!lista[i].fantasma) {
      ultimo = lista[i];
      break;
    }
  }
  if (!ultimo) return;
  let a = null;
  for (let i = 0; i < n; i++) {
    const b = lista[i];
    if (b.fantasma) continue;
    if (!a) {
      a = b;
      continue;
    }
    const gap = b.s - a.s - a.semiL - b.semiL;
    if (gap < 0.2) {
      const indietro = b.s - a.semiL - b.semiL - 0.2;
      if (indietro >= 0) {
        a.s = indietro;
        if (a.v > b.v) a.v = b.v;
      } else if (a.s <= 0.4) {
        // Dietro inchiodato all'inizio corsia: avanzare solo il primo non basta,
        // perché il veicolo successivo lo richiama e la compenetrazione resta.
        const spinta = 0.2 - gap;
        const fine = a.tratto.lunghezza - 0.05;
        let applicata = spinta;
        if (ultimo.s + applicata > fine) applicata = fine - ultimo.s;
        if (applicata > 0) {
          for (let k = i; k < n; k++) {
            const u = lista[k];
            if (u.fantasma) continue;
            u.s += applicata;
            if (u.sAvanti < u.s) u.sAvanti = u.s;
          }
          if (b.v < 0.4) b.v = 0.4;
        }
      } else {
        b.s = a.s + a.semiL + b.semiL + 0.2;
        const fine = a.tratto.lunghezza - 0.05;
        if (b.s > fine) b.s = fine > 0 ? fine : 0;
        if (b.v < 0.4) b.v = 0.4;
      }
    }
    a = b;
  }
}

// In curva il franco lungo la corsia non basta al rettangolo. Ultima parola del passo.
function separaStretti(mot, lista) {
  const n = lista.length;
  for (let i = 0; i < n; i++) applicaPosa(mot, lista[i]);
  let prev = null;
  let a = null;
  for (let i = 0; i < n; i++) {
    const b = lista[i];
    if (b.fantasma) continue;
    if (!a) {
      a = b;
      continue;
    }
    if (gapObb(a, b) < 0.15) {
      for (let k = 0; k < 3 && gapObb(a, b) < 0.15; k++) {
        if (a.s - 0.4 < 0.05) break;
        const s0 = a.s;
        a.s -= 0.4;
        applicaPosa(mot, a);
        if (prev && (a.s < prev.s + prev.semiL + a.semiL + 0.2 || gapObb(prev, a) < 0.15)) {
          a.s = s0;
          applicaPosa(mot, a);
          break;
        }
      }
      const fine = b.tratto.lunghezza - 0.05;
      let dopo = null;
      for (let m = i + 1; m < n; m++) {
        if (!lista[m].fantasma) {
          dopo = lista[m];
          break;
        }
      }
      for (let k = 0; k < 3 && gapObb(a, b) < 0.15; k++) {
        if (b.s + 0.4 > fine) break;
        const s0 = b.s;
        b.s += 0.4;
        applicaPosa(mot, b);
        if (dopo && (b.s > dopo.s - dopo.semiL - b.semiL - 0.2 || gapObb(b, dopo) < 0.15)) {
          b.s = s0;
          applicaPosa(mot, b);
          break;
        }
        if (b.sAvanti < b.s) b.sAvanti = b.s;
      }
    }
    prev = a;
    a = b;
  }
}

function assiSeparazione(dx, dz, ux, uz, fx, fz, rx, rz, semiL, semiW) {
  const dist = Math.abs(dx * ux + dz * uz);
  const r =
    semiL * Math.abs(fx * ux + fz * uz) +
    semiW * Math.abs(rx * ux + rz * uz);
  return dist - r;
}

function gapObb(a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const portata = a.semiL + b.semiL + a.semiW + b.semiW + 0.2;
  if (dx * dx + dz * dz > portata * portata) return 99;
  const arx = -a.fz;
  const arz = a.fx;
  const brx = -b.fz;
  const brz = b.fx;
  // Il varco vero è il massimo sugli assi: un solo asse che separa basta (SAT).
  // Niente array: questa funzione gira per ogni coppia, a ogni frame.
  let max = assiSeparazione(dx, dz, a.fx, a.fz, a.fx, a.fz, arx, arz, a.semiL, a.semiW);
  max -= b.semiL * Math.abs(b.fx * a.fx + b.fz * a.fz) + b.semiW * Math.abs(brx * a.fx + brz * a.fz);
  let sep = assiSeparazione(dx, dz, arx, arz, a.fx, a.fz, arx, arz, a.semiL, a.semiW);
  sep -= b.semiL * Math.abs(b.fx * arx + b.fz * arz) + b.semiW * Math.abs(brx * arx + brz * arz);
  if (sep > max) max = sep;
  sep = assiSeparazione(dx, dz, b.fx, b.fz, a.fx, a.fz, arx, arz, a.semiL, a.semiW);
  sep -= b.semiL * Math.abs(b.fx * b.fx + b.fz * b.fz) + b.semiW * Math.abs(brx * b.fx + brz * b.fz);
  if (sep > max) max = sep;
  sep = assiSeparazione(dx, dz, brx, brz, a.fx, a.fz, arx, arz, a.semiL, a.semiW);
  sep -= b.semiL * Math.abs(b.fx * brx + b.fz * brz) + b.semiW * Math.abs(brx * brx + brz * brz);
  if (sep > max) max = sep;
  return max;
}

function applicaPosa(mot, v) {
  campione(mot, v.tratto, v.s);
  v.x = mot.camp[0];
  v.z = mot.camp[1];
  v.fx = mot.camp[2];
  v.fz = mot.camp[3];
  v.vCurva = mot.camp[4];
  if (v.v > v.vCurva) v.v = v.vCurva;
}

function prioSepara(v) {
  const tipo = v.tratto.tipo;
  if (tipo === 2) return 4;
  if (tipo === 3 && v.tratto.sottoTipo === 'uscita') return 3.5;
  if (tipo === 1) return 3;
  if (v.impegno === 1) return 2;
  if (tipo === 3) return 1;
  return 0;
}

function manovraIngombra(v) {
  if (v.fantasma) return false;
  const man = v.manovra;
  if (!man || v.tratto.tipo !== 0 || man.tipo !== 1) return false;
  const lista = man.veicoli;
  let nReali = 0;
  let haLungo = false;
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].fantasma) continue;
    nReali++;
    if (lista[i].lungo) haLungo = true;
  }
  if (nReali === 0) return false;
  if (man.lunghezza < 26 || v.lungo) return true;
  return haLungo;
}

function tornaAllIngresso(mot, v, forza) {
  if (v.fantasma) return false;
  const tr = v.tratto;
  if (tr.tipo < 1) return false;
  if (!forza && v.s > 1.4) return false;
  const ingressoId = tr.ingressoId;
  if (typeof ingressoId !== 'number' || ingressoId < 0) return false;
  const lane = mot.rete.tratti[ingressoId];
  if (!lane || lane.tipo !== 0) return false;
  togliDaLista(tr.veicoli, v);
  if (tr.tipo === 1 && tr._inc) togliAttivo(tr._inc, v);
  v.prenotato = false;
  v.tratto = lane;
  let sNuevo = lane.lunghezza > v.semiL + 1.5 ? lane.lunghezza - v.semiL - 1 : 0;
  const coda = lane.veicoli;
// --- citta-nuova-74 coda-contigua-ingresso inizio ---
  // Arretra solo dietro ai veicoli effettivamente contigui alla bocca, mai di 100+ m fino a un mezzo lontano.
  for (let i = coda.length - 1; i >= 0; i--) {
    const a = coda[i];
    if (a.fantasma) continue;
    if (a.s + a.semiL + v.semiL + 0.4 > sNuevo) {
      const limite = a.s - a.semiL - v.semiL - 0.4;
      if (limite < sNuevo) sNuevo = limite;
    } else {
      break;
    }
  }
// --- citta-nuova-74 coda-contigua-ingresso fine ---
  if (sNuevo < 0) {
    // Due mezzi lunghi non entrano uno dietro l'altro: si sposta la coda.
    const spinta = -sNuevo;
    const fine = lane.lunghezza - 0.05;
    let maxS = 0;
    let nCoda = 0;
    for (let i = 0; i < coda.length; i++) {
      if (coda[i].fantasma) continue;
      nCoda++;
      if (coda[i].s > maxS) maxS = coda[i].s;
    }
    if (nCoda === 0 || maxS + spinta > fine) {
      v.tratto = tr;
      mettiInLista(tr.veicoli, v);
      if (tr.tipo === 1 && tr._inc) mettiAttivo(tr._inc, v);
      return false;
    }
    for (let i = 0; i < coda.length; i++) {
      const a = coda[i];
      if (a.fantasma) continue;
      a.s += spinta;
      if (a.sAvanti < a.s) a.sAvanti = a.s;
      applicaPosa(mot, a);
    }
    sNuevo = 0;
  }
  v.s = sNuevo;
  v.sAvanti = v.s;
  v.attesaFerma = 0;
  v.v = 0;
  v.impegno = 0;
  v.pausa = 1.2;
  if (!riallineaPercorso(v)) v.percorso = null;
  mettiInLista(lane.veicoli, v);
  applicaPosa(mot, v);
// --- citta-nuova-74 reset-posa-visiva inizio ---
  v._prevTratto33 = null;
  v.xVis = v.x;
  v.zVis = v.z;
  v.fxVis = v.fx;
  v.fzVis = v.fz;
  v.yawVis = Math.atan2(-v.fz, v.fx);
// --- citta-nuova-74 reset-posa-visiva fine ---
  return true;
}

function quotaTratto(v) {
  const L = v.tratto.lunghezza;
  return L > 0.05 ? v.s / L : 0;
}

function infilatoNelTratto(v) {
  const lista = v.tratto.veicoli;
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    if (a === v || a.fantasma) continue;
    if (Math.abs(a.s - v.s) - a.semiL - v.semiL < 0.2) return true;
  }
  return false;
}

function spostaS(mot, v, nuovo) {
  if (nuovo < 0) nuovo = 0;
  const fine = v.tratto.lunghezza - 0.05;
  if (nuovo > fine) nuovo = fine > 0 ? fine : 0;
  if (nuovo === v.s) return false;
  v.s = nuovo;
  applicaPosa(mot, v);
  return true;
}

function mossaOk(mot, chi, altro) {
  return gapObb(chi, altro) >= 0.15 && gapMinimo(mot, chi) >= 0.15 && !infilatoNelTratto(chi);
}

function provaVia(mot, chi, altro) {
  if (chi.tratto.tipo === 2 && altro.tratto.tipo !== 2) return false;
  const s0 = chi.s;
  const x0 = chi.x;
  const z0 = chi.z;
  const fx0 = chi.fx;
  const fz0 = chi.fz;
  const v0 = chi.v;
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 0.45) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 1.1) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 2.2) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 3.6) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 6.2) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 10) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (!chi.fermoPerRosso && spostaS(mot, chi, s0 + 15) && mossaOk(mot, chi, altro)) {
    if (chi.v < 0.45) chi.v = 0.45;
    return true;
  }
  if (spostaS(mot, chi, s0 - 0.45) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  if (spostaS(mot, chi, s0 - 1.1) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  if (spostaS(mot, chi, s0 - 2.2) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  if (spostaS(mot, chi, s0 - 3.6) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  if (spostaS(mot, chi, s0 - 6.2) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  if (spostaS(mot, chi, s0 - 9) && mossaOk(mot, chi, altro)) {
    if (chi.v > 0.4) chi.v = 0.4;
    if (chi.pausa < 0.2) chi.pausa = 0.2;
    return true;
  }
  chi.s = s0;
  chi.x = x0;
  chi.z = z0;
  chi.fx = fx0;
  chi.fz = fz0;
  chi.v = v0;
  return false;
}

function scegliChi(a, b) {
  const ta = a.tratto.tipo;
  const tb = b.tratto.tipo;
  if (ta === 2 && tb !== 2) return b;
  if (tb === 2 && ta !== 2) return a;
  if ((ta === 1 || ta === 2) && (tb === 1 || tb === 2)) {
    return quotaTratto(a) <= quotaTratto(b) ? a : b;
  }
  if (ta === 0 && tb === 0) return quotaTratto(a) <= quotaTratto(b) ? a : b;
  const prioA = prioSepara(a);
  const prioB = prioSepara(b);
  if (prioA !== prioB) return prioA < prioB ? a : b;
  return quotaTratto(a) <= quotaTratto(b) ? a : b;
}

function gapMinimo(mot, v) {
  const ve = mot.veicoli;
  const n = ve.length;
  let m = 99;
  for (let i = 0; i < n; i++) {
    const o = ve[i];
    if (o === v || o.fantasma) continue;
    const g = gapObb(v, o);
    if (g < m) m = g;
    if (m < 0.15) return m;
  }
  return m;
}

function boccaLibera(mot, racc, v) {
  if (!racc || racc.tipo !== 3 || racc.sottoTipo !== 'uscita') return true;
  for (let i = 0; i < racc.veicoli.length; i++) {
    if (!racc.veicoli[i].fantasma) return false;
  }
  // --- citta-nuova-82 bocca-incrocio-attesa inizio ---
  if (racc.incrociaIngresso82) {
    for (let k = 0; k < racc.incrociaIngresso82.length; k++) {
      const ic = racc.incrociaIngresso82[k];
      if (ic.soloLungo && !v.lungo) continue;
      const rIn = mot.rete.tratti[ic.raccInId];
      if (!rIn || !rIn.veicoli.length) continue;
      for (let j = 0; j < rIn.veicoli.length; j++) {
        const a = rIn.veicoli[j];
        if (a.fantasma) continue;
        if (ic.soloLungo && !a.lungo) continue;
        if (a.s + a.semiL > ic.sMinIn) return false;
      }
    }
  }
  // --- citta-nuova-82 bocca-incrocio-attesa fine ---
  const lane = mot.rete.tratti[racc.uscitaId];
  if (!lane || lane.tipo !== 0) return false;
  const lista = lane.veicoli;
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    if (a.fantasma) continue;
    if (a.s < v.semiL + a.semiL + 3.2) return false;
  }
  return true;
}

function fineLibera(mot, v) {
  const s0 = v.s;
  const x0 = v.x;
  const z0 = v.z;
  const fx0 = v.fx;
  const fz0 = v.fz;
  const fine = v.tratto.lunghezza - 0.05;
  if (!(fine > 0.4)) return false;
  if (mot.rete.viabilita32 && fine - s0 > 2.5) return false;
  v.s = fine;
  applicaPosa(mot, v);
  if (gapMinimo(mot, v) >= 0.15) {
    if (v.v < 1.6) v.v = 1.6;
    return true;
  }
  v.s = s0;
  v.x = x0;
  v.z = z0;
  v.fx = fx0;
  v.fz = fz0;
  applicaPosa(mot, v);
  return false;
}

function avanzaSeLibera(mot, a, v) {
  const s0 = a.s;
  const x0 = a.x;
  const z0 = a.z;
  const fx0 = a.fx;
  const fz0 = a.fz;
  const v0 = a.v;
  if (spostaS(mot, a, s0 + 2.2) && !infilatoNelTratto(a) && gapMinimo(mot, a) >= 0.15 && gapMinimo(mot, v) >= 0.15) {
    if (a.v < 2) a.v = 2;
    return true;
  }
  if (spostaS(mot, a, s0 + 4.4) && !infilatoNelTratto(a) && gapMinimo(mot, a) >= 0.15 && gapMinimo(mot, v) >= 0.15) {
    if (a.v < 2) a.v = 2;
    return true;
  }
  if (spostaS(mot, a, s0 + 7) && !infilatoNelTratto(a) && gapMinimo(mot, a) >= 0.15 && gapMinimo(mot, v) >= 0.15) {
    if (a.v < 2) a.v = 2;
    return true;
  }
  if (spostaS(mot, a, s0 + 11) && !infilatoNelTratto(a) && gapMinimo(mot, a) >= 0.15 && gapMinimo(mot, v) >= 0.15) {
    if (a.v < 2) a.v = 2;
    return true;
  }
  a.s = s0;
  a.x = x0;
  a.z = z0;
  a.fx = fx0;
  a.fz = fz0;
  a.v = v0;
  applicaPosa(mot, a);
  return false;
}

function tornaInAnello(mot, v) {
  const tr = v.tratto;
  if (!tr || tr.tipo !== 3 || tr.sottoTipo !== 'uscita') return false;
  const arco = mot.rete.tratti[tr.ingressoId];
  if (!arco || arco.tipo !== 2) return false;
  const s0 = v.s;
  const x0 = v.x;
  const z0 = v.z;
  const fx0 = v.fx;
  const fz0 = v.fz;
  togliDaLista(tr.veicoli, v);
  v.prenotato = false;
  v.tratto = arco;
  const fine = arco.lunghezza - 0.05;
  let trovato = -1;
  for (let s = fine - 1.2; s >= 0.4; s -= 1.2) {
    v.s = s;
    applicaPosa(mot, v);
    if (infilatoNelTratto(v)) continue;
    if (gapMinimo(mot, v) >= 0.15) {
      trovato = s;
      break;
    }
  }
  if (trovato < 0) {
    v.tratto = tr;
    v.s = s0;
    v.x = x0;
    v.z = z0;
    v.fx = fx0;
    v.fz = fz0;
    mettiInLista(tr.veicoli, v);
    applicaPosa(mot, v);
    return false;
  }
  v.s = trovato;
  v.sAvanti = trovato;
  if (v.v < 2) v.v = 2;
  v.impegno = 0;
  v.pausa = 0;
  v.percorso = null;
  v.iPerc = 0;
  v.uscitaRotonda = -1;
  mettiInLista(arco.veicoli, v);
  applicaPosa(mot, v);
  return true;
}

function sistemaUscita(mot, v) {
  if (v.fantasma) return false;
  const tr = v.tratto;
  if (!tr || tr.tipo !== 3 || tr.sottoTipo !== 'uscita') return false;
  const lane = mot.rete.tratti[tr.uscitaId];
  if (lane && lane.tipo === 0) {
    const lista = lane.veicoli;
    const n = lista.length;
    for (let i = 0; i < n; i++) {
      const a = lista[i];
      if (a.fantasma) continue;
      if (a.s > v.semiL + a.semiL + 10) continue;
      if (gapObb(v, a) >= 0.15) continue;
      if (avanzaSeLibera(mot, a, v)) return true;
    }
  }
  if (fineLibera(mot, v)) return true;
  return tornaInAnello(mot, v);
}

function cediAnello(mot, a, b) {
  const racc = a.tratto.tipo === 3 ? a : b.tratto.tipo === 3 ? b : null;
  const anello = a.tratto.tipo === 2 ? a : b.tratto.tipo === 2 ? b : null;
  if (!racc || !anello || racc.tratto.sottoTipo === 'uscita') return false;
// --- citta-nuova-74 no-teletrasporto-rotonda inizio ---
  // In città nuova non teletrasporta mai un veicolo avanzato sul raccordo facendolo sparire.
  if (mot.rete.viabilita32 && racc.s > 2.5) return false;
// --- citta-nuova-74 no-teletrasporto-rotonda fine ---
  return tornaAllIngresso(mot, racc, true);
}

function cediBocca(mot, a, b) {
  const racc = a.tratto.tipo === 3 ? a : b.tratto.tipo === 3 ? b : null;
  if (!racc || racc.tratto.sottoTipo === 'uscita') return false;
  if (racc.v > 0.35 || racc.s > 2.5) return false;
  const altro = racc === a ? b : a;
  if (altro.tratto.tipo !== 0 || altro.v > 0.35) return false;
  return tornaAllIngresso(mot, racc, true);
}

function completaManovra(mot, v) {
  // Il bus della linea percorre l'intera manovra: nessun recupero a scatti di 10 m.
  if (v.servizioBus) return false;
  const tr = v.tratto;
  if (!tr || tr.tipo !== 1 || v.s < tr.lunghezza * 0.6) return false;
  const lane = mot.rete.tratti[tr.uscitaId];
  if (!lane || lane.tipo !== 0) return false;
  const s0 = v.s;
  const x0 = v.x;
  const z0 = v.z;
  const fx0 = v.fx;
  const fz0 = v.fz;
  togliDaLista(tr.veicoli, v);
  if (tr._inc) togliAttivo(tr._inc, v);
  v.prenotato = false;
  v.tratto = lane;
  const fine = lane.lunghezza > 0.05 ? lane.lunghezza - 0.05 : 0;
  const limite = v.semiL + 18;
  let trovato = -1;
  for (let s = v.semiL + 0.8; s < fine && s < limite; s += 1.5) {
    v.s = s;
    applicaPosa(mot, v);
    if (infilatoNelTratto(v)) continue;
    if (gapMinimo(mot, v) >= 0.15) {
      trovato = s;
      break;
    }
  }
  if (trovato < 0) {
    v.tratto = tr;
    v.s = s0;
    v.x = x0;
    v.z = z0;
    v.fx = fx0;
    v.fz = fz0;
    mettiInLista(tr.veicoli, v);
    if (tr._inc) mettiAttivo(tr._inc, v);
    applicaPosa(mot, v);
    return false;
  }
  v.s = trovato;
  v.sAvanti = trovato;
  if (v.v < 2) v.v = 2;
  v.impegno = 0;
  v.pausa = 0;
  if (!riallineaPercorso(v)) v.percorso = null;
  mettiInLista(lane.veicoli, v);
  applicaPosa(mot, v);
// --- citta-nuova-74 reset-posa-visiva inizio ---
  v._prevTratto33 = null;
  v.xVis = v.x;
  v.zVis = v.z;
  v.fxVis = v.fx;
  v.fzVis = v.fz;
  v.yawVis = Math.atan2(-v.fz, v.fx);
// --- citta-nuova-74 reset-posa-visiva fine ---
  return true;
}

function sistemaCoppia(mot, a, b, sep) {
  if (a.fantasma || b.fantasma) return false;
// --- citta-nuova-33 separa-morbido inizio ---
  if (mot.rete.viabilita32) {
    const chi33 = scegliChi(a, b), altro33 = chi33 === a ? b : a;
    // Compito 75: se chi sta entrando su un raccordo di rotonda tocca un veicolo in uscita,
    // torna subito sulla corsia d'approccio invece di respingere chi sta uscendo.
    if (chi33.tratto.tipo === 3 && chi33.tratto.sottoTipo === 'ingresso' && chi33.s <= 1.2 &&
        altro33.tratto.tipo === 3 && altro33.tratto.sottoTipo === 'uscita' &&
        tornaAllIngresso(mot, chi33, false)) {
      if (chi33.pausa < 0.5) chi33.pausa = 0.5;
      return true;
    }
    for (const [m, o] of [[chi33, altro33], [altro33, chi33]]) {
      if (m.tratto.tipo === 2 && o.tratto.tipo !== 2) continue;
      const s0 = m.s, x0 = m.x, z0 = m.z, fx0 = m.fx, fz0 = m.fz, v0 = m.v;
      const passiDs = (m.tratto.tipo === 0 && !m.fermoPerRosso && m.s <= 4.0 && (o.tratto.tipo === 1 || o.tratto.tipo === 3))
        ? [0.45, 0.9, 1.5, -0.45, -0.9, -1.5]
        : [-0.45, 0.45, -0.9, 0.9, -1.5, 1.5];
      for (const ds of passiDs) {
        if (ds > 0 && m.fermoPerRosso) continue;
        if (spostaS(mot, m, s0 + ds) && mossaOk(mot, m, o)) {
          if (ds < 0 && m.v > 0.3) m.v = 0.3;
          return true;
        }
      }
      m.s = s0; m.x = x0; m.z = z0; m.fx = fx0; m.fz = fz0; m.v = v0;
      if (m.tratto.tipo === 0 && !m.fermoPerRosso && m.s <= 1.5 && o.tratto.tipo === 1 && m.v < 1.6 && o.v < 2.2 && avanzaSeLibera(mot, m, o)) {
        return true;
      }
    }
    if (chi33.tratto.tipo >= 1 && chi33.s <= 0.4 && tornaAllIngresso(mot, chi33, false)) return true;
// --- citta-nuova-39 separazione-residua-prima inizio ---
/*
// --- citta-nuova-39 separazione-residua-prima fine ---
    return false;
// --- citta-nuova-39 separazione-residua-dopo inizio ---
*/
    if(!mot.rete.viabilita39)return false;
// --- citta-nuova-39 separazione-residua-dopo fine ---
  }
// --- citta-nuova-33 separa-morbido fine ---
  if (a.tratto.tipo === 1 && completaManovra(mot, a)) return true;
  if (b.tratto.tipo === 1 && completaManovra(mot, b)) return true;
  if (a.tratto.tipo === 1 && b.tratto.tipo === 1) {
    const chi = quotaTratto(a) <= quotaTratto(b) ? a : b;
    if (tornaAllIngresso(mot, chi, true)) return true;
  }
  let sistemato = false;
  if (a.tratto.tipo === 3 && a.tratto.sottoTipo === 'uscita') sistemato = sistemaUscita(mot, a);
  if (!sistemato && b.tratto.tipo === 3 && b.tratto.sottoTipo === 'uscita') sistemato = sistemaUscita(mot, b);
  if (sistemato) return true;
  if (cediAnello(mot, a, b)) return true;
  if (cediBocca(mot, a, b)) return true;
  let chi = scegliChi(a, b);
  let altro = chi === a ? b : a;
  const bocca = chi.tratto.tipo === 3 || (chi.tratto.tipo === 1 && chi.s <= 0.4);
  if (bocca && chi.s <= 1.4 && tornaAllIngresso(mot, chi)) return true;
  if (chi.s <= 0.05 && altro.tratto.tipo !== 2 && altro.s > 0.4 && !altro.fermoPerRosso) {
    const tmp = chi;
    chi = altro;
    altro = tmp;
  }
  if (provaVia(mot, chi, altro)) return true;
  if (altro.tratto.tipo === 2 || altro.fermoPerRosso) return false;
  if (provaVia(mot, altro, chi)) return true;
  if (!mot.rete.viabilita32 && altro.tratto.tipo === 1 && tornaAllIngresso(mot, altro, true)) return true;
  return false;
}

function separaObb(mot) {
  const ve = mot.veicoli;
  const n = ve.length;
  const blocchi = Math.ceil(n / 32);
  for (let iter = 0; iter < 4; iter++) {
    let mosso = false;
    // 101: ogni fascia X di 16 m contiene una maschera per 32 indici originali.
    let minX = Infinity, maxX = -Infinity, semiL = 0, semiW = 0;
    let indicizzata = n >= 16;
    if (indicizzata) for (let i = 0; i < n; i++) {
      const v = ve[i];
      if (v.fantasma) continue;
      const x = Math.floor(v.x / 16);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      semiL = Math.max(semiL, v.semiL);
      semiW = Math.max(semiW, v.semiW);
      if (!Number.isFinite(v.z)) indicizzata = false;
    }
    const fasce = maxX - minX + 1;
    indicizzata = indicizzata && fasce > 0 && fasce <= n * 2 && Number.isFinite(semiL + semiW);
    let griglia = mot.fasceObb101;
    if (indicizzata) {
      const dimensione = fasce * blocchi;
      if (griglia.length < dimensione) {
        griglia = mot.fasceObb101 = new Int32Array(dimensione * 2);
      } else {
        griglia.fill(0, 0, dimensione);
      }
      for (let i = 0; i < n; i++) {
        if (ve[i].fantasma) continue;
        const fascia = Math.floor(ve[i].x / 16) - minX;
        griglia[fascia * blocchi + (i >>> 5)] |= 1 << (i & 31);
      }
    }
    for (let i = 0; i < n; i++) {
      const a = ve[i];
      if (a.fantasma) continue;
      let da, fino, candidati = 0, blocco;
      if (indicizzata) {
        // 101: stesso limite di gapObb, con le semi-dimensioni massime e margine di arrotondamento.
        const r = a.semiL + semiL + a.semiW + semiW + .201;
        da = Math.max(0, Math.floor((a.x - r) / 16) - minX);
        fino = Math.min(fasce - 1, Math.floor((a.x + r) / 16) - minX);
      }
      for (let j = i + 1; j < n; j++) {
        if (indicizzata) {
          if (!candidati) {
            const primo = j >>> 5;
            for (blocco = primo; blocco < blocchi; blocco++) {
              for (let c = da; c <= fino; c++) candidati |= griglia[c * blocchi + blocco];
              if (blocco === primo) candidati &= -1 << (j & 31);
              if (candidati) break;
            }
            if (!candidati) break;
          }
          const bit = candidati & -candidati;
          j = blocco * 32 + 31 - Math.clz32(bit);
          candidati ^= bit;
        }
        const b = ve[j];
        if (b.fantasma) continue;
        const sep = gapObb(a, b);
        if (sep >= 0.15) continue;
        // 101: una correzione può spostare anche la coda. Riprendi da j+1 con le pose vive.
        indicizzata = false;
        if (a.tratto === b.tratto) {
          const dietro = a.s <= b.s ? a : b;
          const davanti = dietro === a ? b : a;
          const bisogno = davanti.semiL + dietro.semiL + 0.35;
          const meta = davanti.s - bisogno;
          if (meta >= 0.2) {
            if (dietro.s > meta) {
              dietro.s = meta;
              if (dietro.v > davanti.v) dietro.v = davanti.v;
              applicaPosa(mot, dietro);
            }
            if (gapObb(dietro, davanti) < 0.15) {
              if (dietro.tratto.tipo === 1 && tornaAllIngresso(mot, dietro, true)) {
                mosso = true;
                continue;
              }
              for (let k = 0; k < 4 && gapObb(dietro, davanti) < 0.15; k++) {
                if (dietro.s - 1.6 < 0.2) break;
                dietro.s -= 1.6;
                applicaPosa(mot, dietro);
              }
              const fineDavanti = davanti.tratto.lunghezza - 0.05;
              for (let k = 0; k < 3 && gapObb(dietro, davanti) < 0.15; k++) {
                if (davanti.s + 1.3 > fineDavanti) break;
                davanti.s += 1.3;
                applicaPosa(mot, davanti);
              }
            }
          } else if (dietro.tratto.tipo >= 1 && tornaAllIngresso(mot, dietro, true)) {
            mosso = true;
            continue;
          } else if (dietro.s > 0.4) {
            dietro.s -= 0.4;
            applicaPosa(mot, dietro);
          }
          mosso = true;
          continue;
        }
        if (sistemaCoppia(mot, a, b, sep)) mosso = true;
      }
    }
    if (!mosso) break;
  }
}

function propagaRosso(mot) {
  const ve = mot.veicoli;
  const n = ve.length;
  for (let giro = 0; giro < 24; giro++) {
    let novi = false;
    for (let i = 0; i < n; i++) {
      const v = ve[i];
      if (v.fantasma || v.fermoPerRosso || v.v > 0.45) continue;
      const lista = v.tratto.veicoli;
      const idx = indiceDi(lista, v);
      let lead = null;
      let gap = Infinity;
      if (idx >= 0) {
        for (let k = idx + 1; k < lista.length; k++) {
          if (lista[k].fantasma) continue;
          lead = lista[k];
          gap = lead.s - v.s - v.semiL - lead.semiL;
          break;
        }
      }
      if ((!lead || gap > 18) && v.percorso) {
        const p = v.percorso;
        let acc = v.tratto.lunghezza - v.s;
        let prev = v.tratto;
        for (let k = v.iPerc + 1; k < p.length && acc < 22 && k < v.iPerc + 4; k++) {
          const t = mot.rete.tratti[p[k]];
          if (!t) break;
          if (eCorsiaAffiancata(prev, t)) {
            prev = t;
            continue;
          }
          for (let j = 0; j < t.veicoli.length; j++) {
            if (t.veicoli[j].fantasma) continue;
            lead = t.veicoli[j];
            gap = acc + lead.s - v.semiL - lead.semiL;
            break;
          }
          break;
        }
      }
      if (lead && lead.fermoPerRosso && gap < 20) {
        v.fermoPerRosso = true;
        v.attesaFerma = 0;
        v.sAvanti = v.s;
        novi = true;
      }
    }
    if (!novi) break;
  }
}

function aggiornaVeicolo(mot, v) {
  v.motivo = 0;
  v.fermoPerRosso = false;
  if (v.tratto.tipo === 0 && v.tratto.lunghezza - v.s > 22) v.impegno = 0;
  if (v.bloccoReplan > 0) v.bloccoReplan -= mot.dt;
// --- citta-nuova-33 tick-cd-cambio inizio ---
  mot._veh33 = v;
  if (v._cdCambio33 > 0) v._cdCambio33 = Math.max(0, v._cdCambio33 - mot.dt);
// --- citta-nuova-33 tick-cd-cambio fine ---
  if (!v.percorso || !riallineaPercorso(v)) {
    if (v.bloccoReplan <= 0) scegliDestinazione(mot, v);
  }
  const p = v.percorso;
  if (p && v.iPerc >= p.length - 1 && v.tratto.tipo === 0 && v.s > v.tratto.lunghezza - Math.max(14, v.lunghezza + 2)) {
    if (v.bloccoReplan <= 0) scegliDestinazione(mot, v);
  }

  provaCambioCorsia(mot, v);
  aggiornaContesto(mot, v);

  const tr = v.tratto;
  const dt = mot.dt;
  if (v.fantasma) {
    // In volo (fantasma): ignora veicoli, semafori, precedenze e rotonde; crociera limitata solo dalle curve.
    v.prenotato = false;
    v.pausa = 0;
    v.attesaInc = 0;
    v.fermoPrima = 0;
    v.impegno = 0;
    v.attesaFerma = 0;
    const limCurva = limiteCurva(mot, tr, v.s, v.v);
    const vCrociera = Math.max(10, v.vmax || tr.vLimite || 10);
    let vTarget = vCrociera < limCurva ? vCrociera : limCurva;
    if (vTarget < 0) vTarget = 0;
    if (vTarget + 0.4 < v.v) {
      v.v -= 7.2 * dt;
      if (v.v < vTarget) v.v = vTarget;
    } else {
      v.v += 6.5 * dt;
      if (v.v > vTarget) v.v = vTarget;
    }
    if (v.v < 0) v.v = 0;
    v.s += v.v * dt;
    v.sAvanti = v.s;
    if (v.s >= tr.lunghezza) transita(mot, v);
    campione(mot, v.tratto, v.s);
    v.x = mot.camp[0];
    v.z = mot.camp[1];
    v.fx = mot.camp[2];
    v.fz = mot.camp[3];
    v.vCurva = mot.camp[4];
    if (v.v > v.vCurva) v.v = v.vCurva;
    return;
  }

  gapDavanti(mot, v);

  let vTarget = limiteCurva(mot, tr, v.s, v.v);
  mot.ferma = Infinity;

  if (mot.gapOk && mot.gap < 22) {
    let s0 = GAP_FERMO;
    if (tr.tipo !== 0 && v.attesaFerma > 4 && mot.gap > 0.3) s0 = 0.3;
    if (v.impegno === 1 && mot.gap > 0.3) s0 = 0.3;
    const g = mot.gap - s0;
    const segui = g > 0 ? Math.min(g * 1.25, mot.gapV + g / 1.4) : 0;
    if (segui < vTarget) {
      vTarget = segui > 0 ? segui : 0;
      v.motivo = 1;
    }
  }

  // I primi metri dopo una rotonda vanno liberati, ma solo se davanti c'è spazio.
  if (tr.tipo === 0 && typeof tr.raccordoRotondaUscitaId === 'number' && v.s < v.semiL + 5 && v.pausa <= 0) {
    if ((!mot.gapOk || mot.gap > 6) && vTarget < 2.2) {
      vTarget = 2.2;
      v.motivo = 6;
    }
  }

  vTarget = valutaIncrocio(mot, v, vTarget);
  vTarget = valutaRotonda(mot, v, vTarget);
  if (v.pausa > 0) {
    v.pausa -= mot.dt;
    if (v.pausa < 0) v.pausa = 0;
    v.impegno = 0;
    vTarget = 0;
  }
  // --- citta-nuova-09 arresto bus inizio ---
  // Il punto di fermata è riferito al centro del bus; resta nelle liste di corsia e nelle verifiche OBB.
  if (v.arrestoBus < Infinity && tr.tipo === 0) {
    const distanza = Math.max(0, v.arrestoBus - v.s);
    mot.ferma = Math.min(mot.ferma, distanza);
    vTarget = Math.min(vTarget, distanza < 0.04 ? 0 : Math.min(distanza * 1.8, Math.sqrt(5 * distanza)));
  }
  if (v.sostaBus) vTarget = 0;
  // --- citta-nuova-09 arresto bus fine ---
  // Compito 10: precedenza alle zebre effettivamente richieste, anche per le bici in corsia.
  if (v.bici) vTarget = Math.min(vTarget, v.vmax || 4.2);
  if (mot.mobilita) {
    const distanza = mot.mobilita.limite(v);
    if (distanza < Infinity) {
      mot.ferma = Math.min(mot.ferma, distanza);
      const limitePedoni = distanza < .04 ? 0 : Math.min(distanza * 1.8, Math.sqrt(10 * distanza));
      if (limitePedoni <= vTarget) { vTarget = limitePedoni; v.motivo = mot.mobilita.ultimaCausa || 10; }
    }
  }
  if (vTarget < 0) vTarget = 0;
  if (vTarget > tr.vLimite) vTarget = tr.vLimite;

  let freno = vTarget + 0.4 < v.v ? 7.2 : 0;
  if (mot.gapOk && mot.gap < 1.1) freno = 18;
  if (mot.ferma < 1.2 && mot.ferma !== Infinity) freno = freno < 16 ? 16 : freno;
  if (freno > 0) {
    v.v -= freno * dt;
    if (v.v < vTarget) v.v = vTarget;
  } else {
// --- citta-nuova-33 accel-bus-0 inizio ---
    const vPrima33 = v.v;
// --- citta-nuova-33 accel-bus-0 fine ---
    v.v += 3.0 * dt;
// --- citta-nuova-33 accel-bus-1 inizio ---
    if (mot.rete.viabilita32 && v.tipo === 'bus') v.v = vPrima33 + 1.8 * dt;
// --- citta-nuova-33 accel-bus-1 fine ---
    if (v.v > vTarget) v.v = vTarget;
  }
  if (v.v < 0) v.v = 0;

  if (mot.gapOk) {
    const maxD = mot.gap > 0.15 ? mot.gap - 0.15 : 0;
    const maxV = maxD / dt;
    if (v.v > maxV) v.v = maxV;
  }
  if (mot.ferma < 80) {
    const maxD = mot.ferma > 0 ? mot.ferma : 0;
    const maxV = maxD / dt;
    if (v.v > maxV) v.v = maxV;
  }

  v.s += v.v * dt;
  if (v.s >= tr.lunghezza) transita(mot, v);

  // Il tempo fermo conta solo se non c'è avanzamento netto: un sussulto di velocità non lo azzera.
  if (v.fermoPerRosso || v.s > v.sAvanti + 0.35) {
    v.attesaFerma = 0;
    v.sAvanti = v.s;
  } else {
    v.attesaFerma += dt;
  }

  campione(mot, v.tratto, v.s);
  v.x = mot.camp[0];
  v.z = mot.camp[1];
  v.fx = mot.camp[2];
  v.fz = mot.camp[3];
  v.vCurva = mot.camp[4];
  if (v.v > v.vCurva) v.v = v.vCurva;
}

function haQualcunoDavanti(v) {
  const lista = v.tratto.veicoli;
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    if (a !== v && !a.fantasma && a.s > v.s + 0.15) return true;
  }
  return false;
}

function eTestaCoda(v) {
  if (v.fantasma) return false;
  const tr = v.tratto;
  const man = v.manovra;
  if (tr.tipo !== 0 || !man || man._inc == null || man.ingressoId !== tr.id) return false;
  const linea = v.semiL > 3 ? tr.sSicuroBus : tr.sSicuroAuto;
  const distLinea = (tr.arresto67 == null ? (linea > 0 ? linea : tr.lunghezza) : tr.arresto67 - v.semiL) - v.s;
  if (distLinea > 18 && tr.lunghezza - v.s > 18) return false;
  const lista = tr.veicoli;
  for (let k = 0; k < lista.length; k++) {
    const a = lista[k];
    if (a !== v && !a.fantasma && a.s > v.s + 0.05) return false;
  }
  return true;
}

function verdePer(v) {
  const sem = v.manovra._inc.semaforo;
  if (!sem) return true;
  const man = v.manovra;
  const bit = v.urbano ? sem.stradeFasi[sem.fase].includes(man.stradaIngresso) : man.localIdx < 31 ? (sem.mask & (1 << man.localIdx)) !== 0 : true;
  if (sem.stato === 2 || !bit) return false;
  if (sem.stato === 1 && !v.gialloPassa) return false;
  return true;
}

function occupatoVivo(v) {
  const man = v.manovra;
  const inc = man._inc;
  const attivi = inc.attivi;
  for (let i = 0; i < attivi.length; i++) {
    const a = attivi[i];
    if (a === v || a.fantasma || a.tratto.tipo !== 1 || a.tratto._inc !== inc) continue;
    const det = dettaglioCon(man, a.tratto.id);
    if (!det) continue;
    if (a.s < det.sOutB + a.lunghezza + 1.2 && (a.v > 0.45 || a.s > 0.8)) return true;
  }
  return false;
}

function confliggeConRilasciati(v) {
  const man = v.manovra;
  const ingressi = man._inc.ingressi;
  for (let k = 0; k < ingressi.length; k++) {
    const lv = ingressi[k].veicoli;
    for (let j = 0; j < lv.length; j++) {
      const a = lv[j];
      if (a.fantasma || a.rilascio !== 1 || a === v || !a.manovra) continue;
      if (dettaglioCon(man, a.manovra.id)) return true;
    }
  }
  return false;
}

function attesaRilascio(v) { return v.urbano ? v.attesaTotale || 0 : v.attesaFerma; }

function scegliRilasci(mot) {
  const ve = mot.veicoli;
  const n = ve.length;
  for (let i = 0; i < n; i++) ve[i].rilascio = 0;
  for (let pick = 0; pick < n; pick++) {
    let best = null;
    for (let i = 0; i < n; i++) {
      const v = ve[i];
      if (v.fantasma || v.rilascio !== 0 || attesaRilascio(v) < 6) continue;
      if (v.pausa > 0 || !eTestaCoda(v) || !verdePer(v)) {
        v.rilascio = -1;
        continue;
      }
      if (!best || attesaRilascio(v) > attesaRilascio(best) || (attesaRilascio(v) === attesaRilascio(best) && v.id < best.id)) {
        best = v;
      }
    }
    if (!best) break;
    const bloccato = (attesaRilascio(best) <= 8 && occupatoVivo(best)) || confliggeConRilasciati(best);
    if (bloccato) best.rilascio = -1;
    else {
      best.rilascio = 1;
      best.impegno = 1;
    }
  }
}

function passo(mot, dt) {
  if (!(dt > 0)) return;
  if (dt > 0.1) dt = 0.1;
  if (mot.mobilita) for (const v of mot.veicoli) {
    const q=v.sicuroMobilita10 ||= {};
    q.tratto=v.tratto;q.s=v.s;q.x=v.x;q.z=v.z;q.fx=v.fx;q.fz=v.fz;
    v.ripristinatoMobilita10=false;
  }
  mot.dt = dt;
  mot.tempo += dt;
  aggiornaSemafori(mot);

  const rete = mot.rete;
  const tratti = rete.tratti;
  for (let i = 0; i < tratti.length; i++) {
    const lista = tratti[i].veicoli;
    if (lista.length > 1) ordinaLista(lista);
    else if (lista.length === 1) lista[0]._idx = 0;
  }

  const incroci = rete.incroci;
  for (let i = 0; i < incroci.length; i++) incroci[i].attivi.length = 0;
  const ve = mot.veicoli;
  const n = ve.length;
  for (let i = 0; i < n; i++) {
    const v = ve[i];
    // Compito 09: il rosso non cancella l'anzianità della coda; con un verde breve serve già al primo rilascio.
    if (v.tratto.id !== v.trattoAttesa || Math.abs(v.s - v.sAttesa) > 0.35) {
      v.attesaTotale = 0; v.trattoAttesa = v.tratto.id; v.sAttesa = v.s;
    } else v.attesaTotale = (v.attesaTotale || 0) + dt;
    v._inAttivi = false;
    if (v.fantasma) {
      v.prenotato = false;
      continue;
    }
    const tr = v.tratto;
    if (tr.tipo === 1 && tr._inc) {
      tr._inc.attivi.push(v);
      v._inAttivi = true;
    } else if (v.prenotato && v.manovra && v.manovra._inc && tr.tipo === 0) {
      const rem = tr.lunghezza - v.s;
      const dPrenota = v.v * v.v / 12 + 2.5;
      if (rem < (dPrenota > 5 ? dPrenota : 5) + v.semiL && v.fermoPrima <= 0.35) {
        v.manovra._inc.attivi.push(v);
        v._inAttivi = true;
      } else v.prenotato = false;
    }
  }

  if (mot.mobilita) for (const v of ve) {
    // Un veicolo lento può saturare un'uscita: cambia itinerario prima che la coda diventi permanente.
    if(v.attesaTotale>24&&v.v<.1&&!v.servizioBus&&!v.sostaBus&&v.tratto.tipo===0) {
      const prima=v.manovra;
      v.prenotato=false;v.impegno=0;
      for(let tentativo=0;tentativo<12;tentativo++){scegliDestinazione(mot,v);aggiornaContesto(mot,v);if(v.manovra!==prima)break;}
      v.attesaTotale=0;v.attesaInc=0;v.bloccoReplan=0;
      mot.replanMobilita10=(mot.replanMobilita10||0)+1;
    }
  }
  scegliRilasci(mot);
  for (let i = 0; i < n; i++) aggiornaVeicolo(mot, ve[i]);

  for (let i = 0; i < tratti.length; i++) {
    const lista = tratti[i].veicoli;
    if (lista.length > 1) separaCorsia(lista);
  }
  for (let i = 0; i < n; i++) {
    const v = ve[i];
    campione(mot, v.tratto, v.s);
    v.x = mot.camp[0];
    v.z = mot.camp[1];
    v.fx = mot.camp[2];
    v.fz = mot.camp[3];
    v.vCurva = mot.camp[4];
    if (v.v > v.vCurva) v.v = v.vCurva;
  }
  separaObb(mot);
  for (let i = 0; i < tratti.length; i++) {
    const lista = tratti[i].veicoli;
    if (lista.length > 1) separaCorsia(lista);
  }
  for (let i = 0; i < tratti.length; i++) {
    const lista = tratti[i].veicoli;
    if (lista.length > 1) separaStretti(mot, lista);
  }
  // Compito 09: separaStretti può spingere la testa della corsia contro una manovra vicina.
  // Verifica anche questi spostamenti prima di pubblicare le pose del passo.
  if (mot.urbano) separaObb(mot);
  for (let i = 0; i < n; i++) applicaPosa(mot, ve[i]);
  if (mot.mobilita) {
    // Le correzioni anti-incastro possono avanzare un mezzo oltre l'arresto: valida anche il risultato finale.
    for(let giro=0;giro<mot.veicoli.length;giro++) {
      let cambiato=false;
      for(const v of mot.veicoli) {
        if(v.fantasma||v.ripristinatoMobilita10)continue;
        let libero=mot.mobilita.libero(v);
        if(libero&&giro)for(const o of mot.veicoli)if(o!==v&&!o.fantasma&&gapObb(v,o)<.14){libero=false;break;}
        if(libero)continue;
        const q=v.sicuroMobilita10;
        if(v.tratto!==q.tratto){togliDaLista(v.tratto.veicoli,v);v.tratto=q.tratto;mettiInLista(v.tratto.veicoli,v);v.percorso=null;}
        v.s=q.s;v.x=q.x;v.z=q.z;v.fx=q.fx;v.fz=q.fz;v.v=0;v.motivo=mot.mobilita.ultimaCausa||10;v.ripristinatoMobilita10=true;
        mot.correzioniMobilita10=(mot.correzioniMobilita10||0)+1;cambiato=true;
      }
      if(!cambiato)break;
    }
  }
  propagaRosso(mot);
// --- citta-nuova-33 posa-visiva-fluida inizio ---
  if (mot.rete.viabilita32) {
    const dtV = mot.dt;
    const campA = mot.camp;
    const wrapPi = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
    for (let i = 0; i < n; i++) {
      const v = ve[i];
      let tx = v.x, tz = v.z, yawTarget = Math.atan2(-v.fz, v.fx);
      // Bus: asse posteriore sulla traiettoria (il muso allarga in curva, restando in corsia)
      if (v.tipo === 'bus') {
        const dRear = 1.35, dFront = 1.35;
        let rx, rz, fxP, fzP;
        if (v.s >= dRear) {
          campionaTratto(v.tratto, v.s - dRear, campA);
          rx = campA[0]; rz = campA[1];
        } else if (v._prevTratto33) {
          const sBack = Math.max(0, v._prevTratto33.lunghezza - (dRear - v.s));
          campionaTratto(v._prevTratto33, sBack, campA);
          rx = campA[0]; rz = campA[1];
        } else {
          rx = v.x - v.fx * dRear; rz = v.z - v.fz * dRear;
        }
        if (v.s + dFront <= v.tratto.lunghezza) {
          campionaTratto(v.tratto, v.s + dFront, campA);
          fxP = campA[0]; fzP = campA[1];
        } else {
          let nxtT = null;
          if (v.percorso && v.iPerc + 1 < v.percorso.length) {
            const cand = mot.rete.tratti[v.percorso[v.iPerc + 1]];
            if (cand && !(cand.tipo === 0 && v.tratto.tipo === 0 && cand.stradaId === v.tratto.stradaId)) nxtT = cand;
          }
          if (nxtT) {
            campionaTratto(nxtT, Math.min(nxtT.lunghezza, v.s + dFront - v.tratto.lunghezza), campA);
            fxP = campA[0]; fzP = campA[1];
          } else {
            fxP = v.x + v.fx * dFront; fzP = v.z + v.fz * dFront;
          }
        }
        const cdx = fxP - rx, cdz = fzP - rz;
        if (cdx * cdx + cdz * cdz > 1e-4) yawTarget = Math.atan2(-cdz, cdx);
        if (v.yawVis == null) v.yawVis = yawTarget;
        if (dtV > 0) {
          const err = wrapPi(yawTarget - v.yawVis);
          const maxStep = 1.2 * dtV;
          const step = clampa(err * (1 - Math.exp(-14 * dtV)), -maxStep, maxStep);
          v.yawVis = wrapPi(v.yawVis + step);
        } else {
          v.yawVis = yawTarget;
        }
        const fvx = Math.cos(v.yawVis), fvz = -Math.sin(v.yawVis);
        v.fxVis = fvx; v.fzVis = fvz;
        // Centro del bus calcolato dall'asse posteriore ancorato alla traiettoria
        tx = rx + fvx * dRear;
        tz = rz + fvz * dRear;
      } else {
        if (v._cambio33) {
          v._cambio33.t += dtV;
          const u = Math.min(1, v._cambio33.t / v._cambio33.dur);
          const w = 1 - u * u * (3 - 2 * u);
          tx += -v.fz * v._cambio33.lat * w;
          tz += v.fx * v._cambio33.lat * w;
          if (u >= 1) v._cambio33 = null;
        }
        if (v.yawVis == null) v.yawVis = yawTarget;
        if (dtV > 0) {
          const err = wrapPi(yawTarget - v.yawVis);
          const maxStep = 2.2 * dtV;
          const step = clampa(err * (1 - Math.exp(-12 * dtV)), -maxStep, maxStep);
          v.yawVis = wrapPi(v.yawVis + step);
        } else {
          v.yawVis = yawTarget;
        }
        v.fxVis = Math.cos(v.yawVis);
        v.fzVis = -Math.sin(v.yawVis);
      }
      // Compito 75: smorza eventuali micro-correzioni di separazione (<=4 m) su 2-3 fotogrammi
      // evitando scatti visivi improvvisi senza alterare la fisica della rete.
      if (v.xVis != null && dtV > 0 && !v.inVolo) {
        const dVis = Math.hypot(tx - v.xVis, tz - v.zVis);
        const maxVisStep = Math.max(v.v, 13) * dtV + 0.75;
        if (dVis > maxVisStep && dVis < 4.0) {
          const fVis = maxVisStep / dVis;
          tx = v.xVis + (tx - v.xVis) * fVis;
          tz = v.zVis + (tz - v.zVis) * fVis;
        }
      }
      v.xVis = tx;
      v.zVis = tz;
    }
  }
// --- citta-nuova-33 posa-visiva-fluida fine ---
  mot.passi++;
}

function aggiungi(mot, spec) {
  const tipo = spec && spec.tipo ? spec.tipo : 'auto';
  const lungo = tipo === 'bus' || tipo === 'semi' || tipo === 'lungo';
  const lunghezza = spec && spec.lunghezza > 0 ? spec.lunghezza : lungo ? 12 : 4.4;
  const semiL = lunghezza * 0.5;
  const semiW = spec && spec.larghezza > 0 ? spec.larghezza * 0.5 : lungo ? 1.1 : 0.9;
  const corsie = mot.corsieSpawn;
  if (!corsie.length) return null;

  for (let tent = 0; tent < 240; tent++) {
    let lane = null;
    let meglio = 1000;
    for (let k = 0; k < 6; k++) {
      const c = corsie[(mot.rand() * corsie.length) | 0];
      if (c.lunghezza < semiL * 2 + 10) continue;
      if (c.veicoli.length < meglio) {
        meglio = c.veicoli.length;
        lane = c;
      }
    }
    // --- citta-nuova-09 partenza linea inizio ---
    if (spec.trattoId != null) lane = mot.rete.tratti[spec.trattoId];
    // --- citta-nuova-09 partenza linea fine ---
    if (!lane || lane.tipo !== 0) continue;
    const sMin = semiL + 1.5;
    const sMax = lane.lunghezza - semiL - 1.5;
    if (sMax <= sMin) continue;
    const s = spec.s != null ? clampa(spec.s, sMin, sMax) : sMin + mot.rand() * (sMax - sMin);
    let libero = true;
    const lista = lane.veicoli;
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      if (Math.abs(a.s - s) < semiL + a.semiL + 5) libero = false;
    }
    if (!libero) continue;
    campione(mot, lane, s);
    const x = mot.camp[0];
    const z = mot.camp[1];
    const ve = mot.veicoli;
    for (let i = 0; i < ve.length; i++) {
      const a = ve[i];
      const dx = a.x - x;
      const dz = a.z - z;
      const need = semiL + a.semiL + 3.5;
      if (dx * dx + dz * dz < need * need) libero = false;
    }
    if (!libero) continue;

    const v = {
      id: mot.prossimoId++,
      urbano: mot.urbano,
      tipo,
      lungo: lungo ? 1 : 0,
      lunghezza,
      semiL,
      semiW,
      _lungo: semiL,
      fantasma: false,
      inAtterraggio: false,
      vmax: spec && spec.vmax > 0 ? spec.vmax : 0,
      tratto: lane,
      s,
      v: 0,
      x,
      z,
      fx: mot.camp[2],
      fz: mot.camp[3],
      vCurva: mot.camp[4],
      percorso: null,
      iPerc: 0,
      nodoDest: -1,
      manovra: null,
      rotonda: null,
      ramoInIdx: -1,
      uscitaRotonda: -1,
      prenotato: false,
      fermoPrima: 0,
      attesaInc: 0,
      attesaFerma: 0,
      sAvanti: s,
      fermoPerRosso: false,
      gialloCiclo: -1,
      gialloFase: -1,
      gialloPassa: 0,
      _idx: lista.length,
      _inAttivi: false,
      motivo: 0,
      rilascio: 0,
      impegno: 0,
      pausa: 0,
      bloccoReplan: 0
// --- citta-nuova-33 init-posa-visiva inizio ---
      ,xVis: x,
      zVis: z,
      fxVis: mot.camp[2],
      fzVis: mot.camp[3],
      yawVis: Math.atan2(-mot.camp[3], mot.camp[2]),
      _prevTratto33: null,
      _cambio33: null,
      _cdCambio33: 0
// --- citta-nuova-33 init-posa-visiva fine ---
    };
    lista.push(v);
    ve.push(v);
    scegliDestinazione(mot, v);
    return v;
  }
  return null;
}

const CAMP_ATTERRA = new Float64Array(5);

function obbLiberoDaTutti(ve, v, x, z, fx, fz, sL, sW) {
  const rx = -fz;
  const rz = fx;
  const n = ve.length;
  for (let i = 0; i < n; i++) {
    const o = ve[i];
    if (o === v || o.fantasma) continue;
    const dx = o.x - x;
    const dz = o.z - z;
    const portata = sL + o.semiL + sW + o.semiW + 0.3;
    if (dx * dx + dz * dz > portata * portata) continue;
    const orx = -o.fz;
    const orz = o.fx;
    let max = assiSeparazione(dx, dz, fx, fz, fx, fz, rx, rz, sL, sW);
    max -= o.semiL * Math.abs(o.fx * fx + o.fz * fz) + o.semiW * Math.abs(orx * fx + orz * fz);
    let sep = assiSeparazione(dx, dz, rx, rz, fx, fz, rx, rz, sL, sW);
    sep -= o.semiL * Math.abs(o.fx * rx + o.fz * rz) + o.semiW * Math.abs(orx * rx + orz * rz);
    if (sep > max) max = sep;
    sep = assiSeparazione(dx, dz, o.fx, o.fz, fx, fz, rx, rz, sL, sW);
    sep -= o.semiL * Math.abs(o.fx * o.fx + o.fz * o.fz) + o.semiW * Math.abs(orx * o.fx + orz * o.fz);
    if (sep > max) max = sep;
    sep = assiSeparazione(dx, dz, orx, orz, fx, fz, rx, rz, sL, sW);
    sep -= o.semiL * Math.abs(o.fx * orx + o.fz * orz) + o.semiW * Math.abs(orx * orx + orz * orz);
    if (sep > max) max = sep;
    if (max < 0) return false;
  }
  return true;
}

/**
 * Controlla a zero allocazioni se `v` può atterrare senza sovrapporsi (OBB) ad altri veicoli
 * a terra, con franco longitudinale `margineL` davanti/dietro e laterale `margineW`.
 */
export function spazioLiberoAtterraggio(motore, v, margineL = 3.0, margineW = 0.5, evitaNodi = false, dAvanti = 0) {
  if (!motore || !v || !v.tratto) return false;
  const tr = v.tratto;
  if (evitaNodi && tr.tipo !== 0) return false;
  const rem = tr.lunghezza - v.s;
  if (evitaNodi) {
    if (dAvanti > 0.2 && rem < v.semiL + dAvanti + 2.0) return false;
    if (dAvanti <= 0.2 && rem < v.semiL + 2.5) return false;
  }
  const ve = motore.veicoli;
  const sL = v.semiL + margineL;
  const sW = v.semiW + margineW;
  if (!obbLiberoDaTutti(ve, v, v.x, v.z, v.fx, v.fz, sL, sW)) return false;

  // Controllo lungo la corsia corrente (davanti e dietro)
  const lista = tr.veicoli;
  for (let i = 0; i < lista.length; i++) {
    const o = lista[i];
    if (o === v || o.fantasma) continue;
    const ds = o.s - v.s;
    const gap = Math.abs(ds) - v.semiL - o.semiL;
    if (gap < margineL) return false;
    if (evitaNodi && ds > 0 && v.v > o.v) {
      const frena = (v.v - o.v) * 0.45;
      if (gap < margineL + frena) return false;
    }
    if (ds < 0 && o.v > v.v) {
      const avvic = (o.v - v.v) * 1.2;
      if (gap < margineL + avvic) return false;
    }
  }

  // Se si è vicini alla fine del tratto, controlla l'inizio del tratto successivo lungo il percorso
  if (rem < v.semiL + margineL + 3.0 && v.percorso && motore.stat && motore.stat.rete) {
    const p = v.percorso;
    const tratti = motore.stat.rete.tratti;
    let prev = tr;
    for (let i = v.iPerc + 1; i < p.length && i < v.iPerc + 3; i++) {
      const nxt = tratti[p[i]];
      if (!nxt) break;
      if (eCorsiaAffiancata(prev, nxt)) {
        prev = nxt;
        continue;
      }
      const vl = nxt.veicoli;
      for (let k = 0; k < vl.length; k++) {
        const o = vl[k];
        if (o === v || o.fantasma) continue;
        if (rem + o.s - v.semiL - o.semiL < margineL) return false;
        break;
      }
      break;
    }
  }

  // Controllo sul punto intermedio e finale previsto durante la discesa
  if (dAvanti > 0.2) {
    const sMid = v.s + dAvanti * 0.5;
    if (sMid < tr.lunghezza) {
      campionaTratto(tr, sMid, CAMP_ATTERRA);
      if (!obbLiberoDaTutti(ve, v, CAMP_ATTERRA[0], CAMP_ATTERRA[1], CAMP_ATTERRA[2], CAMP_ATTERRA[3], sL, sW)) {
        return false;
      }
    }
    if (v.s + dAvanti < tr.lunghezza) {
      campionaTratto(tr, v.s + dAvanti, CAMP_ATTERRA);
      if (!obbLiberoDaTutti(ve, v, CAMP_ATTERRA[0], CAMP_ATTERRA[1], CAMP_ATTERRA[2], CAMP_ATTERRA[3], sL, sW)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Crea il motore. `rete` è l'uscita di compilaReteStradale, già con incroci e rotonde
 * se il chiamante li ha compilati. Altrimenti vengono compilati qui una volta sola.
 * opz.seme rende le destinazioni ripetibili.
 */
export function creaMotoreTraffico(rete, opz) {
  const opt = opz || {};
  const mot = {
    rete,
    urbano: !!opt.urbano, // Compito 09: attivo soltanto per il servizio della città nuova.
    veicoli: [],
    fasceObb101: new Int32Array(0),
    tempo: 0,
    dt: 1 / 60,
    passi: 0,
    replan: 0,
    prossimoId: 1,
    rand: typeof opt.casuale === 'function' ? opt.casuale : rngMulberry(opt.seme == null ? 1 : opt.seme),
    camp: new Float64Array(5),
    _rotDav: new Float64Array(2),
    gap: Infinity,
    gapV: 0,
    gapOk: 0,
    ferma: Infinity,
    semafori: [],
    arrivi: [],
    corsieSpawn: []
  };
// --- citta-nuova-38 sosta-cache inizio ---
  mot.cache38=opt.cache38;
// --- citta-nuova-38 sosta-cache fine ---
  preparaRete(mot);
// --- citta-nuova-38 sosta-salva inizio ---
  mot.cache38?.salva38?.('sosta',new Float64Array(rete.tratti.flatMap(t=>[t.sSicuroAuto,t.sSicuroBus])));
// --- citta-nuova-38 sosta-salva fine ---
  return {
    aggiungiVeicolo(spec) {
      return aggiungi(mot, spec || {});
    },
    aggiorna(dt) {
      passo(mot, dt);
    },
    veicoli: mot.veicoli,
    stat: mot
  };
}
