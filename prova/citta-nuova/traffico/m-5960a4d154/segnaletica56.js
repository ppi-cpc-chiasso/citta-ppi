// Modulo ES (Three.js 0.160) per segnaletica orizzontale e semafori agli incroci
// in stile low-poly pulito conforme alle norme svizzere VSS (niente marchi, niente texture).
// Sistema di coordinate: piano x/z, y verso l'alto, unità in metri, guida a destra.
// Scritto da Gemini il 19.12.2026 (richiesta-segnaletica-semafori-56), salvato da Claude.

const EPS = 1e-6;
const SOGLIA_LUNGHEZZA_FRECCE_M = 25.0;
const DISTANZA_FRECCIA_1_M = 6.0;
const DISTANZA_FRECCIA_2_M = 18.0;
const LUNGHEZZA_MEZZERIA_CONTINUA_M = 15.0;
const LARGHEZZA_ARRESTO_M = 0.5;
const LARGHEZZA_MEZZERIA_M = 0.15;
const LARGHEZZA_CORSIA_INTERNA_M = 0.12;
const BASE_TRIANGOLO_M = 0.5;
const ALTEZZA_TRIANGOLO_M = 0.6;
const PASSO_TRIANGOLO_M = 0.75;
const SCOSTAMENTO_SEMAFORO_CIGLIO_M = 0.6;
const ANGOLO_DRITTO_RAD = (35 * Math.PI) / 180;
const ANGOLO_MAX_SVOLTA_RAD = (145 * Math.PI) / 180;

/** Normalizza un vettore 2D (x, z) restituendo [ux, uz]. */
function normalizza2D(x, z) {
  const len = Math.hypot(x, z);
  if (len < EPS) return [0, 1];
  return [x / len, z / len];
}

/** Distanza dalla bocca (verso fuori) della linea d'arresto o della fila di triangoli. */
function calcolaDistanzaArresto(ramo) {
  if (ramo.zebra) {
    const zebraDa = Number.isFinite(ramo.zebraDa) ? ramo.zebraDa : 1.0;
    const zebraLarga = Number.isFinite(ramo.zebraLarga) ? ramo.zebraLarga : 3.0;
    return zebraDa + zebraLarga + 1.0;
  }
  return 1.5;
}

/**
 * Determina se un incrocio deve essere regolato da semafori:
 * esplicito (semaforo === true), oppure 4 o più rami, oppure un ramo con 2 corsie per senso.
 */
export function vuoleSemaforo56(incrocio) {
  if (!incrocio || !Array.isArray(incrocio.rami)) return false;
  if (incrocio.semaforo === true) return true;
  if (incrocio.rami.length >= 4) return true;
  for (let i = 0; i < incrocio.rami.length; i++) {
    if ((incrocio.rami[i]?.corsiePerSenso || 1) >= 2) return true;
  }
  return false;
}

/** Movimenti possibili da un ramo entrante verso gli altri rami: { dritto, destra, sinistra }. */
function analizzaMovimentiRamo(rami, indiceRamo, inX, inZ, dxDestraX, dxDestraZ) {
  let dritto = false, destra = false, sinistra = false;
  for (let j = 0; j < rami.length; j++) {
    if (j === indiceRamo) continue;
    const altro = rami[j];
    const [ox, oz] = normalizza2D(altro.dx, altro.dz);
    const avanti = inX * ox + inZ * oz;
    const latoDestro = dxDestraX * ox + dxDestraZ * oz;
    const theta = Math.atan2(latoDestro, avanti);
    const absTheta = Math.abs(theta);
    if (absTheta <= ANGOLO_DRITTO_RAD) dritto = true;
    else if (absTheta < ANGOLO_MAX_SVOLTA_RAD) {
      if (theta > 0) destra = true;
      else sinistra = true;
    }
  }
  return { dritto, destra, sinistra };
}

/** Tipo di freccia per una corsia entrante singola (null se nessun simbolo standard). */
function scegliTipoFrecciaSingola(mov) {
  if (mov.dritto && mov.destra && mov.sinistra) return "dritto";
  if (mov.dritto && mov.destra) return "dritto-destra";
  if (mov.dritto && mov.sinistra) return "dritto-sinistra";
  if (mov.dritto) return "dritto";
  if (mov.destra && !mov.sinistra) return "destra";
  if (mov.sinistra && !mov.destra) return "sinistra";
  return null;
}

/**
 * Dati geometrici puri (senza Three.js) per segnaletica orizzontale e semafori.
 * Restituisce { linee, frecce, triangoli, semafori }.
 */
export function pianoSegnaletica56(incroci) {
  const linee = [], frecce = [], triangoli = [], semafori = [];
  if (!Array.isArray(incroci)) return { linee, frecce, triangoli, semafori };

  for (let c = 0; c < incroci.length; c++) {
    const incrocio = incroci[c];
    const rami = incrocio?.rami;
    if (!Array.isArray(rami) || rami.length === 0) continue;
    const conSemaforo = vuoleSemaforo56(incrocio);

    for (let i = 0; i < rami.length; i++) {
      const ramo = rami[i];
      if (!ramo) continue;
      // Versore lungo l'asse dalla bocca verso l'esterno dell'incrocio
      const [dx, dz] = normalizza2D(ramo.dx, ramo.dz);
      // Versore di marcia dei veicoli entranti
      const inX = -dx, inZ = -dz;
      // Versore a destra guardando verso il centro (lato corsia entrante)
      const rx = dz, rz = -dx;

      const larghezza = Number.isFinite(ramo.larghezza) ? ramo.larghezza : 7.0;
      const mezzoW = larghezza / 2;
      const corsie = Math.max(1, Math.min(2, Math.round(ramo.corsiePerSenso || 1)));
      const dArresto = calcolaDistanzaArresto(ramo);
      const lunghezzaRamo = Number.isFinite(ramo.lunghezza) ? ramo.lunghezza
        : Number.isFinite(ramo.len) ? ramo.len : Infinity;

      // Angoli Three.js (rotation.y con fronte locale su +Z)
      const angEntrata = Math.atan2(inX, inZ);
      const angControTraffico = Math.atan2(dx, dz);

      const puntoLocale = (distOut, offsetDestra) => [
        ramo.bx + distOut * dx + offsetDestra * rx,
        ramo.bz + distOut * dz + offsetDestra * rz
      ];

      // 1) Linea d'arresto oppure fila di triangoli di precedenza
      if (conSemaforo) {
        linee.push({ tipo: "arresto", punti: [puntoLocale(dArresto, 0), puntoLocale(dArresto, mezzoW)], larga: LARGHEZZA_ARRESTO_M });
      } else if (ramo.principale === false) {
        const margine = 0.15;
        const larghezzaUtile = Math.max(0, mezzoW - 2 * margine);
        const nTriangoli = larghezzaUtile >= BASE_TRIANGOLO_M
          ? Math.floor((larghezzaUtile - BASE_TRIANGOLO_M) / PASSO_TRIANGOLO_M) + 1 : 1;
        const estensione = (nTriangoli - 1) * PASSO_TRIANGOLO_M;
        const primoOffset = mezzoW / 2 - estensione / 2;
        for (let k = 0; k < nTriangoli; k++) {
          const [tx, tz] = puntoLocale(dArresto, primoOffset + k * PASSO_TRIANGOLO_M);
          triangoli.push({ x: tx, z: tz, ang: angControTraffico });
        }
      }

      // 2) Mezzeria continua per gli ultimi 15 m prima dell'incrocio
      const dInizioMezzeria = ramo.zebra
        ? (Number.isFinite(ramo.zebraDa) ? ramo.zebraDa : 1.0) + (Number.isFinite(ramo.zebraLarga) ? ramo.zebraLarga : 3.0) + 0.3
        : 0.3;
      const dFineMezzeria = Math.min(LUNGHEZZA_MEZZERIA_CONTINUA_M, lunghezzaRamo);
      if (dFineMezzeria - dInizioMezzeria >= 1.0) {
        linee.push({ tipo: "mezzeria", punti: [puntoLocale(dInizioMezzeria, 0), puntoLocale(dFineMezzeria, 0)], larga: LARGHEZZA_MEZZERIA_M });
        // Separazione continua tra le 2 corsie entranti
        if (corsie === 2 && dFineMezzeria - dArresto >= 1.5) {
          linee.push({ tipo: "mezzeria", punti: [puntoLocale(dArresto + 0.3, mezzoW * 0.5), puntoLocale(dFineMezzeria, mezzoW * 0.5)], larga: LARGHEZZA_CORSIA_INTERNA_M });
        }
      }

      // 3) Frecce di corsia a 6 m e 18 m dalla linea d'arresto (rami lunghi almeno 25 m)
      if (lunghezzaRamo >= SOGLIA_LUNGHEZZA_FRECCE_M) {
        const mov = analizzaMovimentiRamo(rami, i, inX, inZ, rx, rz);
        const distanzeFrecce = [dArresto + DISTANZA_FRECCIA_1_M, dArresto + DISTANZA_FRECCIA_2_M];
        for (let f = 0; f < distanzeFrecce.length; f++) {
          const dFreccia = distanzeFrecce[f];
          if (dFreccia + 2.0 > lunghezzaRamo) continue;
          if (corsie === 1) {
            const tipoFreccia = scegliTipoFrecciaSingola(mov);
            if (tipoFreccia) {
              const [fx, fz] = puntoLocale(dFreccia, mezzoW * 0.5);
              frecce.push({ x: fx, z: fz, ang: angEntrata, tipo: tipoFreccia });
            }
          } else {
            const tipoSinistra = mov.dritto && mov.sinistra ? "dritto-sinistra" : mov.sinistra ? "sinistra" : "dritto";
            const [sx, sz] = puntoLocale(dFreccia, mezzoW * 0.25);
            frecce.push({ x: sx, z: sz, ang: angEntrata, tipo: tipoSinistra });
            const tipoDestra = mov.dritto && mov.destra ? "dritto-destra" : mov.destra ? "destra" : "dritto";
            const [dxF, dzF] = puntoLocale(dFreccia, mezzoW * 0.75);
            frecce.push({ x: dxF, z: dzF, ang: angEntrata, tipo: tipoDestra });
          }
        }
      }

      // 4) Semafori: palo sul marciapiede destro (+ secondo palo a sinistra con 2 corsie)
      if (conSemaforo) {
        const [sxDx, szDx] = puntoLocale(dArresto, mezzoW + SCOSTAMENTO_SEMAFORO_CIGLIO_M);
        semafori.push({ x: sxDx, z: szDx, ang: angControTraffico, ramo: i, strada: ramo.strada || "" });
        if (corsie >= 2) {
          const [sxSn, szSn] = puntoLocale(dArresto, -(mezzoW + SCOSTAMENTO_SEMAFORO_CIGLIO_M));
          semafori.push({ x: sxSn, z: szSn, ang: angControTraffico, ramo: i, strada: ramo.strada || "" });
        }
      }
    }
  }
  return { linee, frecce, triangoli, semafori };
}

/** Triangolo sul piano XZ alla quota y, sempre rivolto verso +Y. */
function aggiungiTriangoloXZ(posizioni, ax, az, bx, bz, cx, cz, y) {
  const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
  if (crossY >= 0) posizioni.push(ax, y, az, bx, y, bz, cx, y, cz);
  else posizioni.push(ax, y, az, cx, y, cz, bx, y, bz);
}

/** Quad sul piano XZ (vertici in ordine perimetrale). */
function aggiungiQuadXZ(posizioni, ax, az, bx, bz, cx, cz, dx, dz, y) {
  aggiungiTriangoloXZ(posizioni, ax, az, bx, bz, cx, cz, y);
  aggiungiTriangoloXZ(posizioni, ax, az, cx, cz, dx, dz, y);
}

/** Punto locale (lx, lz) -> mondo con rotation.y = ang (fronte +Z, sinistra +X). */
function trasformaXZ(cx, cz, cosA, sinA, lx, lz) {
  return [cx + lx * cosA + lz * sinA, cz - lx * sinA + lz * cosA];
}

/** BufferGeometry piana con normali verso +Y. */
function creaGeometriaPiana(THREE, posizioni) {
  const geo = new THREE.BufferGeometry();
  const nVertici = posizioni.length / 3;
  const normali = new Float32Array(posizioni.length);
  for (let i = 0; i < nVertici; i++) normali[i * 3 + 1] = 1;
  geo.setAttribute("position", new THREE.Float32BufferAttribute(posizioni, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normali, 3));
  geo.computeBoundingSphere();
  return geo;
}

/** Striscia continua lungo una polilinea. */
function aggiungiStriscia(posizioni, punti, larga, y) {
  if (!Array.isArray(punti) || punti.length < 2) return;
  const meta = (Number.isFinite(larga) ? larga : 0.15) / 2;
  for (let i = 0; i < punti.length - 1; i++) {
    const a = punti[i], b = punti[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < EPS) continue;
    const nx = (-dz / len) * meta, nz = (dx / len) * meta;
    aggiungiQuadXZ(posizioni, a[0] + nx, a[1] + nz, a[0] - nx, a[1] - nz, b[0] - nx, b[1] - nz, b[0] + nx, b[1] + nz, y);
  }
}

/** Segmento d'asta locale (spessore w) trasformato nel mondo. */
function aggiungiSegmentoLocale(posizioni, cx, cz, cosA, sinA, x0, z0, x1, z1, w, y) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < EPS) return;
  const nx = (-dz / len) * (w / 2), nz = (dx / len) * (w / 2);
  const p0 = trasformaXZ(cx, cz, cosA, sinA, x0 + nx, z0 + nz);
  const p1 = trasformaXZ(cx, cz, cosA, sinA, x0 - nx, z0 - nz);
  const p2 = trasformaXZ(cx, cz, cosA, sinA, x1 - nx, z1 - nz);
  const p3 = trasformaXZ(cx, cz, cosA, sinA, x1 + nx, z1 + nz);
  aggiungiQuadXZ(posizioni, p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], y);
}

/** Punta di freccia locale con base in (bx, bz) orientata lungo (ux, uz). */
function aggiungiPuntaLocale(posizioni, cx, cz, cosA, sinA, bx, bz, ux, uz, baseW, lungh, y) {
  const px = -uz, pz = ux;
  const pTip = trasformaXZ(cx, cz, cosA, sinA, bx + ux * lungh, bz + uz * lungh);
  const pSx = trasformaXZ(cx, cz, cosA, sinA, bx + px * (baseW / 2), bz + pz * (baseW / 2));
  const pDx = trasformaXZ(cx, cz, cosA, sinA, bx - px * (baseW / 2), bz - pz * (baseW / 2));
  aggiungiTriangoloXZ(posizioni, pTip[0], pTip[1], pSx[0], pSx[1], pDx[0], pDx[1], y);
}

/** Freccia direzionale VSS (~3,1 m). Locale: +Z avanti, -X destra, +X sinistra. */
function aggiungiFreccia(posizioni, freccia, y) {
  const { x, z, ang, tipo } = freccia;
  const cosA = Math.cos(ang), sinA = Math.sin(ang);
  const wAsta = 0.24, wPunta = 0.72, lPunta = 0.92;
// --- citta-nuova-73 freccia-sx-dx inizio ---
  const conDritto = tipo === "dritto" || tipo === "dritto-destra" || tipo === "dritto-sinistra";
  const conDestra = tipo === "destra" || tipo === "dritto-destra" || tipo === "sinistra-destra";
  const conSinistra = tipo === "sinistra" || tipo === "dritto-sinistra" || tipo === "sinistra-destra";
// --- citta-nuova-73 freccia-sx-dx fine ---

  if (conDritto) {
    aggiungiSegmentoLocale(posizioni, x, z, cosA, sinA, 0, -1.5, 0, 0.72, wAsta, y);
    aggiungiPuntaLocale(posizioni, x, z, cosA, sinA, 0, 0.7, 0, 1, wPunta, lPunta, y);
  } else {
    aggiungiSegmentoLocale(posizioni, x, z, cosA, sinA, 0, -1.5, 0, 0.05, wAsta, y);
  }

  const aggiungiBraccio = (segnoX) => {
    const zPartenza = conDritto ? -0.35 : 0.0;
    const xGomito = segnoX * 0.48;
    const zGomito = conDritto ? 0.15 : 0.42;
    const xFine = segnoX * 0.85;
    const zFine = zGomito;
    aggiungiSegmentoLocale(posizioni, x, z, cosA, sinA, 0, zPartenza, xGomito, zGomito, wAsta, y);
    aggiungiSegmentoLocale(posizioni, x, z, cosA, sinA, xGomito - segnoX * 0.06, zGomito, xFine, zFine, wAsta, y);
    aggiungiPuntaLocale(posizioni, x, z, cosA, sinA, xFine - segnoX * 0.04, zFine, segnoX, 0, 0.66, 0.72, y);
  };
  if (conDestra) aggiungiBraccio(-1);
  if (conSinistra) aggiungiBraccio(1);
}

// Il piano della città nuova ritaglia ogni triangolo sul sedime stradale.
export function improntaFreccia56(freccia) {
  const posizioni=[];
  aggiungiFreccia(posizioni,freccia,0);
  const triangoli=[];
  for(let i=0;i<posizioni.length;i+=9)
    triangoli.push([[posizioni[i],posizioni[i+2]],[posizioni[i+3],posizioni[i+5]],[posizioni[i+6],posizioni[i+8]]]);
  return triangoli;
}

/** Triangolo di precedenza VSS (base 0,5 m, altezza 0,6 m, punta verso +Z locale). */
function aggiungiTriangoloPrecedenza(posizioni, tri, y) {
  const cosA = Math.cos(tri.ang), sinA = Math.sin(tri.ang);
  const metaBase = BASE_TRIANGOLO_M / 2, metaAlt = ALTEZZA_TRIANGOLO_M / 2;
  const pPunta = trasformaXZ(tri.x, tri.z, cosA, sinA, 0, metaAlt);
  const pSx = trasformaXZ(tri.x, tri.z, cosA, sinA, metaBase, -metaAlt);
  const pDx = trasformaXZ(tri.x, tri.z, cosA, sinA, -metaBase, -metaAlt);
  aggiungiTriangoloXZ(posizioni, pPunta[0], pPunta[1], pSx[0], pSx[1], pDx[0], pDx[1], y);
}

/** Gruppo Three.js con al massimo 3 mesh: strisce, frecce, triangoli. */
export function geometrieSegnaletica56(THREE, piano, quota = 0.045) {
  const gruppo = new THREE.Group();
  gruppo.name = "segnaletica56";
  if (!THREE || !piano) return gruppo;

  const materialeBianco = new THREE.MeshStandardMaterial({
    color: 0xf2f2ee, roughness: 0.8, metalness: 0.0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const aggiungiMesh = (pos, nome) => {
    if (!pos.length) return;
    const m = new THREE.Mesh(creaGeometriaPiana(THREE, pos), materialeBianco);
    m.name = nome; m.castShadow = false; m.receiveShadow = true;
    gruppo.add(m);
  };

  const posLinee = [];
  for (const l of piano.linee || []) aggiungiStriscia(posLinee, l.punti, l.larga, quota);
  aggiungiMesh(posLinee, "segnaletica56-strisce");

  const posFrecce = [];
  for (const f of piano.frecce || []) aggiungiFreccia(posFrecce, f, quota);
  aggiungiMesh(posFrecce, "segnaletica56-frecce");

  const posTriangoli = [];
  for (const t of piano.triangoli || []) aggiungiTriangoloPrecedenza(posTriangoli, t, quota);
  aggiungiMesh(posTriangoli, "segnaletica56-triangoli");

  return gruppo;
}

/**
 * Semaforo svizzero low-poly (~140 triangoli): palo grigio 3,0 m, cassonetto nero,
 * 3 luci emissive (rosso, giallo, verde) con visiere. Fronte delle luci verso +Z locale.
 */
export function modelloSemaforo56(THREE) {
  const gruppo = new THREE.Group();
  gruppo.name = "semaforo56";
  const matPalo = new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: 0.7, metalness: 0.2, flatShading: true });
  const matNero = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.8, metalness: 0.1, flatShading: true });
  const matVisiera = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide, flatShading: true });

  const meshPalo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8, 1), matPalo);
  meshPalo.name = "semaforo56-palo"; meshPalo.position.set(0, 1.5, 0);
  meshPalo.castShadow = true; meshPalo.receiveShadow = true;
  gruppo.add(meshPalo);

  const meshStaffa = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.12), matPalo);
  meshStaffa.name = "semaforo56-staffa"; meshStaffa.position.set(0, 2.65, 0.06);
  gruppo.add(meshStaffa);

  const zCassonetto = 0.16, profCassonetto = 0.24;
  const meshCassonetto = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.88, profCassonetto), matNero);
  meshCassonetto.name = "semaforo56-cassonetto"; meshCassonetto.position.set(0, 2.65, zCassonetto);
  meshCassonetto.castShadow = true; meshCassonetto.receiveShadow = true;
  gruppo.add(meshCassonetto);

  const zFronte = zCassonetto + profCassonetto / 2;
  const geoLuce = new THREE.CircleGeometry(0.095, 12);
  const geoVisiera = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8, 1, true, Math.PI / 2, Math.PI);
  geoVisiera.rotateX(Math.PI / 2);

  const creaLuce = (nome, yPos, colSpento, colEmissivo, accesa) => {
    const matLuce = new THREE.MeshStandardMaterial({ color: colSpento, emissive: colEmissivo, emissiveIntensity: accesa ? 1.5 : 0.05, roughness: 0.35 });
    const meshLuce = new THREE.Mesh(geoLuce, matLuce);
    meshLuce.name = `semaforo56-luce-${nome}`; meshLuce.position.set(0, yPos, zFronte + 0.005);
    gruppo.add(meshLuce);
    const meshVisiera = new THREE.Mesh(geoVisiera, matVisiera);
    meshVisiera.name = `semaforo56-visiera-${nome}`; meshVisiera.position.set(0, yPos, zFronte + 0.08);
    gruppo.add(meshVisiera);
    return meshLuce;
  };
  const rosso = creaLuce("rosso", 2.91, 0x3b1212, 0xff2a20, true);
  const giallo = creaLuce("giallo", 2.65, 0x3d3010, 0xffbe18, false);
  const verde = creaLuce("verde", 2.39, 0x103820, 0x1ee068, false);
  return { gruppo, luci: { rosso, giallo, verde } };
}

/*
Esempio (Gemini): incrocio a T con 3 rami a 1 corsia, semaforo:false ->
linee 3 (mezzerie), frecce 4, triangoli 4 (ramo secondario), semafori 0.
Con semaforo:true -> linee 6, frecce 4, triangoli 0, semafori 3.
*/
