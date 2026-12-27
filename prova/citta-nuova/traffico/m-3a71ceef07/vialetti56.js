// Modulo per la regolarizzazione geometrica dei vialetti pedonali (piano x/z, unità metri)
// e lo spostamento dei lampioni troppo vicini ai vialetti.

const EPS = 1e-9;
const EPS_DISTANZA = 1e-6;
const EPS_TARGET = 1e-7;
const SOGLIA_ALLINEAMENTO_RAD = (10 * Math.PI) / 180; // 10° dagli assi X/Z
const SOGLIA_DRITTO_M = 0.3; // Scarto massimo dalla normale per un unico tratto dritto
const LUNGHEZZA_MIN_TRATTO_M = 0.5; // Lunghezza minima consentita per ogni segmento
const LUNGHEZZA_MIN_USCITA_M = 1.5; // Lunghezza minima del tratto di uscita lungo la normale
const MAX_ITERAZIONI_LAMPIONE = 12;

/**
 * Calcola il versore normale alla facciata (porta - centro).
 * Se l'edificio è allineato agli assi X o Z entro 10°, arrotonda all'asse più vicino.
 */
function calcolaNormaleFacciata(vialetto, p0, pEnd) {
  let dx = 0;
  let dz = 0;

  if (
    Array.isArray(vialetto.porta) &&
    vialetto.porta.length >= 2 &&
    Number.isFinite(vialetto.cx) &&
    Number.isFinite(vialetto.cz)
  ) {
    dx = vialetto.porta[0] - vialetto.cx;
    dz = vialetto.porta[1] - vialetto.cz;
  }

  let lunghezza = Math.hypot(dx, dz);

  // Ripiego sulla direzione p0 -> pEnd se porta e centro non definiscono una direzione valida
  if (lunghezza < EPS) {
    dx = pEnd[0] - p0[0];
    dz = pEnd[1] - p0[1];
    lunghezza = Math.hypot(dx, dz);
  }

  if (lunghezza < EPS) {
    return [1, 0];
  }

  const nx = dx / lunghezza;
  const nz = dz / lunghezza;

  // Arrotondamento all'asse X o Z più vicino se entro 10°
  const angoloDaX = Math.atan2(Math.abs(nz), Math.abs(nx));
  if (angoloDaX <= SOGLIA_ALLINEAMENTO_RAD) {
    return [nx >= 0 ? 1 : -1, 0];
  }

  const angoloDaZ = Math.atan2(Math.abs(nx), Math.abs(nz));
  if (angoloDaZ <= SOGLIA_ALLINEAMENTO_RAD) {
    return [0, nz >= 0 ? 1 : -1];
  }

  return [nx, nz];
}

/**
 * Pulisce i punti di un singolo vialetto preservando esattamente il primo e l'ultimo punto.
 */
function pulisciPuntiVialetto(vialetto) {
  const puntiOrig = vialetto?.punti;
  if (!Array.isArray(puntiOrig) || puntiOrig.length === 0) {
    return [];
  }

  const p0 = [puntiOrig[0][0], puntiOrig[0][1]];
  if (puntiOrig.length === 1) {
    return [p0];
  }

  const ultimo = puntiOrig[puntiOrig.length - 1];
  const pEnd = [ultimo[0], ultimo[1]];

  const dxTot = pEnd[0] - p0[0];
  const dzTot = pEnd[1] - p0[1];
  const distTot = Math.hypot(dxTot, dzTot);

  // Evita punti duplicati se inizio e fine coincidono
  if (distTot < EPS_DISTANZA) {
    return [p0];
  }

  const [nx, nz] = calcolaNormaleFacciata(vialetto, p0, pEnd);
  // Versore perpendicolare alla normale (direzione parallela alla facciata / marciapiede)
  const tx = -nz;
  const tz = nx;

  // Proiezioni di (pEnd - p0) lungo la normale (a) e lungo la perpendicolare (b)
  const a = dxTot * nx + dzTot * nz;
  const b = dxTot * tx + dzTot * tz;
  const absB = Math.abs(b);

  // Caso 1: il punto finale è già quasi allineato alla normale (< 0,3 m) -> tratto unico dritto.
  // Anche per 0,3 <= |b| < 0,5 una svolta a 90° produrrebbe un tratto < 0,5 m, quindi resta dritto.
  if (absB < SOGLIA_DRITTO_M || absB < LUNGHEZZA_MIN_TRATTO_M) {
    return [p0, pEnd];
  }

  // Caso 2: uscita lungo la normale + unica svolta ad angolo retto fino a pEnd.
  // Con una sola svolta a 90° e pEnd fisso, il vertice è univocamente p0 + a * n.
  // Se a >= 1,5 m rispetta pienamente l'uscita minima; se 0,5 <= a < 1,5 m evita sia tratti < 0,5 m
  // sia di sforare oltre il marciapiede. Se a < 0,5 m non è possibile fare una svolta ortogonale
  // senza un tratto < 0,5 m o un arretramento: ripiega su un singolo tratto dritto.
  const uscitaValida = a >= LUNGHEZZA_MIN_USCITA_M || a >= LUNGHEZZA_MIN_TRATTO_M;
  if (!uscitaValida) {
    return [p0, pEnd];
  }

  // Calcolo esatto del vertice senza deriva numerica per normali allineate agli assi
  let pSvolta;
  if (nz === 0) {
    pSvolta = [pEnd[0], p0[1]];
  } else if (nx === 0) {
    pSvolta = [p0[0], pEnd[1]];
  } else {
    pSvolta = [p0[0] + a * nx, p0[1] + a * nz];
  }

  // Verifica finale che entrambi i tratti rispettino la lunghezza minima di 0,5 m
  const len1 = Math.hypot(pSvolta[0] - p0[0], pSvolta[1] - p0[1]);
  const len2 = Math.hypot(pEnd[0] - pSvolta[0], pEnd[1] - pSvolta[1]);
  if (len1 < LUNGHEZZA_MIN_TRATTO_M || len2 < LUNGHEZZA_MIN_TRATTO_M) {
    return [p0, pEnd];
  }

  return [p0, pSvolta, pEnd];
}

/**
 * Restituisce un nuovo array di vialetti con i campi copiati e "punti" raddrizzati:
 * primo tratto lungo la normale della facciata, al massimo una svolta a 90°,
 * primo e ultimo punto invariati, nessun duplicato e nessun tratto < 0,5 m.
 * Non modifica l'array originale né gli oggetti contenuti.
 */
export function raddrizzaVialetti56(paths) {
  if (!Array.isArray(paths)) {
    return [];
  }

  return paths.map((vialetto) => {
    const copia = { ...vialetto };
    if (Array.isArray(vialetto.porta)) {
      copia.porta = [...vialetto.porta];
    }
    copia.punti = pulisciPuntiVialetto(vialetto);
    return copia;
  });
}

/**
 * Estrae tutti i segmenti validi dai vialetti precalcolando versori e bounding box.
 */
function estraiSegmentiVialetti(paths) {
  const segmenti = [];
  if (!Array.isArray(paths)) {
    return segmenti;
  }

  for (let i = 0; i < paths.length; i++) {
    const punti = paths[i]?.punti;
    if (!Array.isArray(punti) || punti.length < 2) {
      continue;
    }

    for (let j = 0; j < punti.length - 1; j++) {
      const ax = punti[j][0];
      const az = punti[j][1];
      const bx = punti[j + 1][0];
      const bz = punti[j + 1][1];
      const dx = bx - ax;
      const dz = bz - az;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < EPS) {
        continue;
      }

      const len = Math.sqrt(lenSq);
      const ux = dx / len;
      const uz = dz / len;

      segmenti.push({
        ax,
        az,
        dx,
        dz,
        lenSq,
        ux,
        uz,
        // Direzione perpendicolare al segmento (direzione del marciapiede)
        px: -uz,
        pz: ux,
        minX: ax < bx ? ax : bx,
        maxX: ax > bx ? ax : bx,
        minZ: az < bz ? az : bz,
        maxZ: az > bz ? az : bz
      });
    }
  }

  return segmenti;
}

/**
 * Restituisce il segmento più vicino a (x, z) strettamente entro "soglia", oppure null.
 */
function trovaViolazionePiuVicina(x, z, segmenti, soglia) {
  let minDistSq = soglia * soglia;
  let migliore = null;

  for (let i = 0; i < segmenti.length; i++) {
    const seg = segmenti[i];
    if (
      x < seg.minX - soglia ||
      x > seg.maxX + soglia ||
      z < seg.minZ - soglia ||
      z > seg.maxZ + soglia
    ) {
      continue;
    }

    const t = Math.max(
      0,
      Math.min(1, ((x - seg.ax) * seg.dx + (z - seg.az) * seg.dz) / seg.lenSq)
    );
    const qx = seg.ax + t * seg.dx;
    const qz = seg.az + t * seg.dz;
    const dSq = (x - qx) * (x - qx) + (z - qz) * (z - qz);

    if (dSq < minDistSq) {
      minDistSq = dSq;
      migliore = { seg, qx, qz };
    }
  }

  return migliore;
}

/**
 * Calcola la distanza minima globale di (x, z) da tutti i segmenti dei vialetti.
 */
function distanzaMinimaDaSegmenti(x, z, segmenti) {
  let minDistSq = Infinity;

  for (let i = 0; i < segmenti.length; i++) {
    const seg = segmenti[i];
    const t = Math.max(
      0,
      Math.min(1, ((x - seg.ax) * seg.dx + (z - seg.az) * seg.dz) / seg.lenSq)
    );
    const qx = seg.ax + t * seg.dx;
    const qz = seg.az + t * seg.dz;
    const dSq = (x - qx) * (x - qx) + (z - qz) * (z - qz);
    if (dSq < minDistSq) {
      minDistSq = dSq;
    }
  }

  return Math.sqrt(minDistSq);
}

/**
 * Calcola i due punti candidati lungo la perpendicolare al segmento più vicino
 * che portano esattamente a "distanzaTarget" dal segmento (sia in tratto interno sia agli estremi).
 */
function calcolaCandidatiPerpendicolari(x, z, violazione, distanzaTarget) {
  const { seg, qx, qz } = violazione;
  const vx = x - qx;
  const vz = z - qz;

  // Poiché lo spostamento avviene lungo p (perpendicolare a u), la proiezione t resta invariata
  const vPar = vx * seg.ux + vz * seg.uz;
  const vPerp = vx * seg.px + vz * seg.pz;

  const perpTarget = Math.sqrt(
    Math.max(0, distanzaTarget * distanzaTarget - vPar * vPar)
  );

  const sPos = perpTarget - vPerp;
  const sNeg = -perpTarget - vPerp;

  const posMinore = Math.abs(sPos) <= Math.abs(sNeg);
  const sMin = posMinore ? sPos : sNeg;
  const sAlt = posMinore ? sNeg : sPos;

  return {
    candMin: { x: x + sMin * seg.px, z: z + sMin * seg.pz },
    candAlt: { x: x + sAlt * seg.px, z: z + sAlt * seg.pz },
    sullAsse: Math.abs(vPerp) <= EPS
  };
}

/**
 * Risolve la nuova posizione di un lampione fuori da tutti i vialetti spostandolo
 * del minimo necessario lungo la perpendicolare al segmento più vicino.
 */
function risolviPosizioneLampione(x0, z0, segmenti, distanza) {
  const sogliaControllo = distanza - EPS_DISTANZA;
  const distanzaTarget = distanza + EPS_TARGET;

  const primaViolazione = trovaViolazionePiuVicina(
    x0,
    z0,
    segmenti,
    sogliaControllo
  );
  if (!primaViolazione) {
    return null;
  }

  const iteraDa = (xInit, zInit) => {
    let x = xInit;
    let z = zInit;

    for (let iter = 0; iter < MAX_ITERAZIONI_LAMPIONE; iter++) {
      const violazione = trovaViolazionePiuVicina(
        x,
        z,
        segmenti,
        sogliaControllo
      );
      if (!violazione) {
        return { x, z, risolto: true, minDist: distanza };
      }

      const { candMin, candAlt, sullAsse } = calcolaCandidatiPerpendicolari(
        x,
        z,
        violazione,
        distanzaTarget
      );

      if (sullAsse) {
        const dMin = distanzaMinimaDaSegmenti(candMin.x, candMin.z, segmenti);
        const dAlt = distanzaMinimaDaSegmenti(candAlt.x, candAlt.z, segmenti);
        const scelto = dAlt > dMin ? candAlt : candMin;
        x = scelto.x;
        z = scelto.z;
      } else {
        x = candMin.x;
        z = candMin.z;
      }
    }

    const minDist = distanzaMinimaDaSegmenti(x, z, segmenti);
    return { x, z, risolto: minDist >= sogliaControllo, minDist };
  };

  // Tentativo principale: spostamento minimo sullo stesso lato del vialetto
  const primoEsito = iteraDa(x0, z0);
  if (primoEsito.risolto) {
    return { x: primoEsito.x, z: primoEsito.z };
  }

  // Ripiego se incastrato tra due vialetti paralleli ravvicinati: prova il lato opposto
  const { candAlt } = calcolaCandidatiPerpendicolari(
    x0,
    z0,
    primaViolazione,
    distanzaTarget
  );
  const secondoEsito = iteraDa(candAlt.x, candAlt.z);

  if (secondoEsito.risolto || secondoEsito.minDist > primoEsito.minDist) {
    return { x: secondoEsito.x, z: secondoEsito.z };
  }

  return { x: primoEsito.x, z: primoEsito.z };
}

/**
 * Restituisce un nuovo array di lampioni ({x, z}) spostando del minimo necessario,
 * lungo la perpendicolare al segmento di vialetto più vicino, ogni lampione a meno
 * di "distanza" metri; lascia invariati gli altri senza mutare gli array in ingresso.
 */
export function lampioniFuoriVialetti56(lampioni, paths, distanza = 1.0) {
  if (!Array.isArray(lampioni)) {
    return [];
  }

  const segmenti = estraiSegmentiVialetti(paths);
  if (segmenti.length === 0 || !(distanza > 0)) {
    return lampioni.map((l) => ({ ...l }));
  }

  return lampioni.map((lampione) => {
    const nuovaPos = risolviPosizioneLampione(
      lampione.x,
      lampione.z,
      segmenti,
      distanza
    );
    if (!nuovaPos) {
      return { ...lampione };
    }
    return { ...lampione, x: nuovaPos.x, z: nuovaPos.z };
  });
}

// --- Aggiunta di Claude (19.12.2026) ---
// Alcuni vialetti vanno a un posto auto lontano: la scorciatoia a L può passare sopra le case vicine.
// Si tiene la versione dritta solo se nessun tratto entra nell'impronta (quadrato di lato 2·mezzo
// attorno a cx/cz, ruotato come la facciata) di un'altra casa; altrimenti resta il vialetto di prima.
function dentroCasa56(x, z, c, mezzo) {
  const nx0 = c.porta[0] - c.cx, nz0 = c.porta[1] - c.cz, l = Math.hypot(nx0, nz0) || 1;
  const nx = nx0 / l, nz = nz0 / l, dx = x - c.cx, dz = z - c.cz;
  return Math.abs(dx * nx + dz * nz) < mezzo && Math.abs(-dx * nz + dz * nx) < mezzo;
}
function attraversaCase56(punti, io, paths, mezzo) {
  for (let k = 0; k < punti.length - 1; k++) {
    const [a, b] = [punti[k], punti[k + 1]], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .25));
    for (let s = 0; s <= n; s++) {
      const x = a[0] + (b[0] - a[0]) * s / n, z = a[1] + (b[1] - a[1]) * s / n;
      for (let j = 0; j < paths.length; j++) {
        const c = paths[j];
        if (j === io || !Array.isArray(c.porta) || (c.cx === paths[io].cx && c.cz === paths[io].cz)) continue;
        if (dentroCasa56(x, z, c, mezzo)) return true;
      }
    }
  }
  return false;
}
// Distanza massima dei punti del vialetto nuovo dalla polilinea vecchia: la versione dritta
// resta nel corridoio già libero (marciapiede, prato) e non taglia sulla carreggiata.
function scostamento56(nuovi, vecchi) {
  let max = 0;
  for (let k = 0; k < nuovi.length - 1; k++) {
    const [a, b] = [nuovi[k], nuovi[k + 1]], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .25));
    for (let s = 0; s <= n; s++) {
      const x = a[0] + (b[0] - a[0]) * s / n, z = a[1] + (b[1] - a[1]) * s / n;
      let d = Infinity;
      for (let j = 0; j < vecchi.length - 1; j++) {
        const [c, e] = [vecchi[j], vecchi[j + 1]], dx = e[0] - c[0], dz = e[1] - c[1], l = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - c[0]) * dx + (z - c[1]) * dz) / l));
        d = Math.min(d, Math.hypot(x - c[0] - t * dx, z - c[1] - t * dz));
      }
      max = Math.max(max, d);
    }
  }
  return max;
}
export function raddrizzaVialettiSicuro56(paths, mezzo = 3.5, corridoio = 2.0) {
  // L'ultimo tratto vecchio (l'arrivo sul marciapiede) resta com'è: tagliarlo in diagonale
  // può far passare il vialetto sopra il bordo curvo della carreggiata.
  const dritti = raddrizzaVialetti56(paths.map((c) => (c.punti || []).length >= 3 ? { ...c, punti: c.punti.slice(0, -1) } : c))
    .map((v, i) => (paths[i].punti || []).length >= 3 ? { ...v, punti: [...v.punti, paths[i].punti[paths[i].punti.length - 1]] } : v);
  let tenuti = 0;
  const out = dritti.map((v, i) => {
    if (attraversaCase56(v.punti, i, paths, mezzo)) return { ...paths[i] };
    if ((paths[i].punti || []).length > 1 && scostamento56(v.punti, paths[i].punti) > corridoio) return { ...paths[i] };
    // Niente ritorni indietro: due tratti consecutivi non devono formare un angolo acuto.
    if (v.punti.slice(2).some((c, k) => {
      const a0 = v.punti[k], b0 = v.punti[k + 1];
      return (b0[0] - a0[0]) * (c[0] - b0[0]) + (b0[1] - a0[1]) * (c[1] - b0[1]) < -1e-6;
    })) return { ...paths[i] };
    tenuti++;
    return v;
  });
  out.raddrizzati56 = tenuti;
  return out;
}
