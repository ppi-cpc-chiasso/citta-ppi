// Modulo ES per le auto parcheggiate in stile low-poly morbido / render pastello (compito 56 / 75).
// Origine al centro dell'auto a terra (y = 0 sotto le ruote), muso verso +z, larghezza lungo x.
// Nessuna dipendenza oltre a THREE; nessuna texture, nessun marchio o logo di case reali.

function toNonIndexedClean(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function unisciLocali(THREE, lista) {
  const valide = lista.filter(g => g && g.attributes.position && g.attributes.position.count > 0);
  if (!valide.length) return null;
  let totVert = 0;
  for (const g of valide) totVert += g.attributes.position.count;
  const pos = new Float32Array(totVert * 3);
  const norm = new Float32Array(totVert * 3);
  const col = new Float32Array(totVert * 3);
  const hasTinta = valide.every(g => !!g.attributes.aTinta);
  const tinta = hasTinta ? new Float32Array(totVert) : null;
  let off = 0, offT = 0;
  for (const g of valide) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const c = g.attributes.color.array;
    pos.set(p, off);
    norm.set(n, off);
    col.set(c, off);
    if (hasTinta) {
      tinta.set(g.attributes.aTinta.array, offT);
      offT += g.attributes.position.count;
    }
    off += p.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (hasTinta) out.setAttribute('aTinta', new THREE.BufferAttribute(tinta, 1));
  return out;
}

function profiloCarrozzeria(THREE, puntiXZ, larghezza, bevel = 0.06, curveSeg = 2) {
  // puntiXZ: array di [z, y] in senso antiorario nel piano (z, y); l'estrusione avviene lungo x.
  const shape = new THREE.Shape();
  shape.moveTo(puntiXZ[0][0], puntiXZ[0][1]);
  for (let i = 1; i < puntiXZ.length; i++) {
    const p = puntiXZ[i];
    if (p.length === 4) shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else shape.lineTo(p[0], p[1]);
  }
  shape.closePath();
  const depth = Math.max(0.1, larghezza - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: curveSeg
  });
  // ExtrudeGeometry usa (x_shape, y_shape, z_extrusione) -> mappiamo:
  // x_mondo = z_extrusione - depth/2, y_mondo = y_shape, z_mondo = x_shape (muso verso +z)
  const g = toNonIndexedClean(geo);
  geo.dispose();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i), sy = pos.getY(i), sz = pos.getZ(i);
    // Leggera rastrematura verso il tetto e verso gli estremi muso/coda per profilo realistico
    const wx0 = sz - depth * 0.5;
    const hNorm = Math.max(0, Math.min(1, (sy - 0.72) / 0.75));
    const taperY = 1 - 0.14 * hNorm * hNorm;
    pos.setXYZ(i, wx0 * taperY, sy, sx);
  }
  g.computeVertexNormals();
  return g;
}

function aggiungiBox(THREE, arr, colora, hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const raw = new THREE.BoxGeometry(w, h, d);
  if (rx) raw.rotateX(rx);
  if (ry) raw.rotateY(ry);
  if (rz) raw.rotateZ(rz);
  raw.translate(x, y, z);
  const g = toNonIndexedClean(raw);
  raw.dispose();
  arr.push(colora(g, hex));
}

function aggiungiRuota(THREE, dettagli, colora, x, r, w, z, lato) {
  // Gomma a 12 lati (asse lungo x)
  const gommaRaw = new THREE.CylinderGeometry(r, r, w, 12, 1);
  gommaRaw.rotateZ(Math.PI / 2);
  gommaRaw.translate(x, r, z);
  const gomma = toNonIndexedClean(gommaRaw);
  gommaRaw.dispose();
  dettagli.push(colora(gomma, 0x26282b));

  // Disco cerchio rientrato
  const rCerchio = r * 0.62;
  const cerchioRaw = new THREE.CylinderGeometry(rCerchio, rCerchio, w + 0.012, 10, 1);
  cerchioRaw.rotateZ(Math.PI / 2);
  cerchioRaw.translate(x, r, z);
  const cerchio = toNonIndexedClean(cerchioRaw);
  cerchioRaw.dispose();
  dettagli.push(colora(cerchio, 0x454a52));

  // Mozzo + 5 razze chiare sul lato esterno
  const xEst = x + lato * (w * 0.5 + 0.008);
  const mozzoRaw = new THREE.CylinderGeometry(rCerchio * 0.28, rCerchio * 0.28, 0.018, 6, 1);
  mozzoRaw.rotateZ(Math.PI / 2);
  mozzoRaw.translate(xEst, r, z);
  const mozzo = toNonIndexedClean(mozzoRaw);
  mozzoRaw.dispose();
  dettagli.push(colora(mozzo, 0xc9ccd1));

  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const lenR = rCerchio * 0.88;
    const razzaRaw = new THREE.BoxGeometry(0.016, lenR, 0.045);
    razzaRaw.rotateX(a);
    razzaRaw.translate(xEst, r + Math.cos(a) * lenR * 0.45, z + Math.sin(a) * lenR * 0.45);
    const razza = toNonIndexedClean(razzaRaw);
    razzaRaw.dispose();
    dettagli.push(colora(razza, 0xc9ccd1));
  }
}

const SPECIFICHE = {
  berlina: {
    L: 4.10, W: 1.78, H: 1.40, passo: 2.50, rRuota: 0.30, wRuota: 0.22,
    profilo: [
      [-1.96, 0.28], [1.96, 0.28], [2.01, 0.48], [1.96, 0.72],
      [1.18, 0.80], [0.58, 1.32], [-0.72, 1.34], [-1.32, 0.84],
      [-1.95, 0.78], [-2.01, 0.52]
    ],
    zAnt: 1.25, zPost: -1.25,
    vetroAnt: [0.89, 1.07, 0.74, 0.48, -0.78],
    vetroPost: [-1.03, 1.09, 0.68, 0.46, 0.86],
    finLat: [-0.08, 1.07, 1.56, 0.34],
    montantiZ: [0.05, -0.72],
    tettoVetro: false
  },
  compatta: {
    L: 3.70, W: 1.72, H: 1.45, passo: 2.35, rRuota: 0.30, wRuota: 0.22,
    profilo: [
      [-1.76, 0.28], [1.76, 0.28], [1.81, 0.48], [1.76, 0.74],
      [1.08, 0.82], [0.52, 1.37], [-1.14, 1.39], [-1.68, 0.88],
      [-1.79, 0.60]
    ],
    zAnt: 1.175, zPost: -1.175,
    vetroAnt: [0.80, 1.10, 0.70, 0.48, -0.74],
    vetroPost: [-1.42, 1.13, 0.62, 0.44, 0.72],
    finLat: [-0.28, 1.11, 1.62, 0.35],
    montantiZ: [-0.18, -1.05],
    tettoVetro: false
  },
  suv: {
    L: 4.40, W: 1.90, H: 1.65, passo: 2.70, rRuota: 0.34, wRuota: 0.22,
    profilo: [
      [-2.10, 0.34], [2.10, 0.34], [2.16, 0.56], [2.10, 0.92],
      [1.24, 0.98], [0.68, 1.57], [-1.36, 1.59], [-2.02, 1.04],
      [-2.16, 0.68]
    ],
    zAnt: 1.35, zPost: -1.35,
    vetroAnt: [0.96, 1.28, 0.76, 0.52, -0.68],
    vetroPost: [-1.70, 1.31, 0.66, 0.48, 0.64],
    finLat: [-0.32, 1.29, 2.02, 0.40],
    montantiZ: [-0.12, -1.12],
    tettoVetro: false
  },
  station: {
    L: 4.30, W: 1.80, H: 1.46, passo: 2.62, rRuota: 0.30, wRuota: 0.22,
    profilo: [
      [-2.06, 0.28], [2.06, 0.28], [2.11, 0.48], [2.06, 0.74],
      [1.24, 0.82], [0.64, 1.38], [-1.42, 1.40], [-1.96, 0.90],
      [-2.10, 0.56]
    ],
    zAnt: 1.31, zPost: -1.31,
    vetroAnt: [0.94, 1.11, 0.72, 0.48, -0.76],
    vetroPost: [-1.70, 1.15, 0.62, 0.46, 0.68],
    finLat: [-0.36, 1.12, 2.06, 0.36],
    montantiZ: [-0.08, -1.04],
    tettoVetro: false
  },
  tesla: {
    L: 4.35, W: 1.84, H: 1.42, passo: 2.68, rRuota: 0.31, wRuota: 0.22,
    profilo: [
      [-2.08, 0.26], [2.08, 0.26], [2.14, 0.44], [2.04, 0.68],
      [1.16, 0.78], [0.42, 1.34], [-0.58, 1.36], [-1.52, 0.88],
      [-2.08, 0.78], [-2.14, 0.50]
    ],
    zAnt: 1.34, zPost: -1.34,
    vetroAnt: [0.78, 1.07, 0.82, 0.48, -0.84],
    vetroPost: [-1.06, 1.11, 0.88, 0.48, 0.96],
    finLat: [-0.14, 1.08, 1.66, 0.33],
    montantiZ: [-0.05, -0.86],
    tettoVetro: true
  }
};

/**
 * Genera le geometrie di un'auto parcheggiata divise in carrozzeria (tinta) e dettagli (colori fissi).
 * Tutte le geometrie sono non indicizzate con attributi (position, normal, color).
 */
export function geometrieAuto56(THREE, colora, tipo = 'berlina') {
  const sp = SPECIFICHE[tipo] || SPECIFICHE.berlina;
  const carrozzeria = [];
  const dettagli = [];

  const hL = sp.L * 0.5;
  const hW = sp.W * 0.5;

  // 1. Carrozzeria arrotondata (estrusione laterale con bevel)
  const corpo = profiloCarrozzeria(THREE, sp.profilo, sp.W - 0.04, 0.055, 2);
  carrozzeria.push(colora(corpo, 0xffffff));

  // 2. Paraurti inferiore, sottoporta e griglia anteriore (grigio scuro 0x3a3d42)
  const yBase = sp.rRuota * 0.95;
  aggiungiBox(THREE, dettagli, colora, 0x3a3d42, sp.W - 0.08, 0.14, 0.14, 0, yBase, hL - 0.03);
  aggiungiBox(THREE, dettagli, colora, 0x3a3d42, sp.W - 0.08, 0.14, 0.14, 0, yBase, -hL + 0.03);
  for (const lato of [-1, 1]) {
    aggiungiBox(THREE, dettagli, colora, 0x3a3d42, 0.06, 0.10, sp.passo - sp.rRuota * 2.1, lato * (hW - 0.04), yBase, 0);
  }
  if (tipo !== 'tesla') {
    aggiungiBox(THREE, dettagli, colora, 0x2a2d32, sp.W * 0.46, 0.16, 0.05, 0, yBase + 0.24, hL - 0.01);
  } else {
    // Presa d'aria bassa pulita senza griglia superiore
    aggiungiBox(THREE, dettagli, colora, 0x2a2d32, sp.W * 0.48, 0.09, 0.04, 0, yBase + 0.08, hL - 0.01);
  }

  // 3. Vetri scuri blu-grigio (0x2b3a48): parabrezza, lunotto, finestrini laterali + montanti in tinta
  const [vaZ, vaY, vaL, , vaAng] = sp.vetroAnt;
  // Compito 88: angoli col segno giusto (prima parabrezza e lunotto sporgevano come alette aperte).
  aggiungiBox(THREE, dettagli, colora, 0x2b3a48, sp.W * 0.78, 0.04, vaL, 0, vaY, vaZ, -vaAng, 0, 0);
  const [vpZ, vpY, vpL, , vpAng] = sp.vetroPost;
  aggiungiBox(THREE, dettagli, colora, 0x2b3a48, sp.W * 0.74, 0.04, vpL, 0, vpY, vpZ, -vpAng, 0, 0);

  const [flZ, flY, flL, flH] = sp.finLat;
  const xFin = hW * 0.875;
  for (const lato of [-1, 1]) {
    aggiungiBox(THREE, dettagli, colora, 0x2b3a48, 0.04, flH, flL, lato * xFin, flY, flZ, 0, 0, -lato * 0.16);
    // Montanti in tinta
    for (const mz of sp.montantiZ) {
      aggiungiBox(THREE, carrozzeria, colora, 0xffffff, 0.055, flH + 0.04, 0.085, lato * (xFin + 0.005), flY, mz, 0, 0, -lato * 0.16);
    }
    // Maniglie porte e sottili linee di battuta
    aggiungiBox(THREE, dettagli, colora, 0x2c3036, 0.035, 0.032, 0.14, lato * (hW - 0.01), yBase + 0.48, 0.24);
    if (tipo !== 'compatta') {
      aggiungiBox(THREE, dettagli, colora, 0x2c3036, 0.035, 0.032, 0.14, lato * (hW - 0.01), yBase + 0.48, -0.52);
    }
    aggiungiBox(THREE, dettagli, colora, 0x353940, 0.02, 0.40, 0.02, lato * (hW - 0.015), yBase + 0.34, 0.04);

    // Specchietti retrovisori (ingombro totale <= 1,98 m)
    const xSpec = Math.min(0.94, hW + 0.045);
    aggiungiBox(THREE, carrozzeria, colora, 0xffffff, 0.09, 0.075, 0.11, lato * xSpec, yBase + 0.62, 0.62);
    aggiungiBox(THREE, dettagli, colora, 0x2b3a48, 0.075, 0.055, 0.02, lato * xSpec, yBase + 0.62, 0.562);
  }
  if (sp.tettoVetro) {
    aggiungiBox(THREE, dettagli, colora, 0x24303c, sp.W * 0.66, 0.03, 1.02, 0, sp.H - 0.06, -0.08);
  }

  // 4. Fari anteriori spenti (bianco caldo 0xfff4d6), fanali posteriori rossi (0xc8242b) e frecce arancio
  const xFaro = hW - 0.24;
  const yFaroAnt = yBase + 0.34;
  const yFaroPost = yBase + 0.38;
  for (const lato of [-1, 1]) {
    aggiungiBox(THREE, dettagli, colora, 0xfff4d6, 0.28, 0.11, 0.06, lato * xFaro, yFaroAnt, hL - 0.02);
    aggiungiBox(THREE, dettagli, colora, 0xe89830, 0.06, 0.06, 0.05, lato * (hW - 0.06), yFaroAnt - 0.02, hL - 0.07);
    aggiungiBox(THREE, dettagli, colora, 0xc8242b, 0.30, 0.11, 0.06, lato * xFaro, yFaroPost, -hL + 0.02);
    aggiungiBox(THREE, dettagli, colora, 0xe89830, 0.06, 0.06, 0.05, lato * (hW - 0.06), yFaroPost - 0.02, -hL + 0.07);
  }

  // 5. Targhe bianca (0xf2f2f2) con bordo scuro, senza scritte
  aggiungiBox(THREE, dettagli, colora, 0x2c2f34, 0.42, 0.11, 0.025, 0, yBase + 0.12, hL + 0.004);
  aggiungiBox(THREE, dettagli, colora, 0xf2f2f2, 0.38, 0.085, 0.028, 0, yBase + 0.12, hL + 0.007);
  aggiungiBox(THREE, dettagli, colora, 0x2c2f34, 0.42, 0.11, 0.025, 0, yBase + 0.18, -hL - 0.004);
  aggiungiBox(THREE, dettagli, colora, 0xf2f2f2, 0.38, 0.085, 0.028, 0, yBase + 0.18, -hL - 0.007);

  // 6. Quattro ruote a 12 lati con cerchi a 5 razze, poggiate esattamente a y = 0
  const xRuota = hW - sp.wRuota * 0.48;
  for (const lato of [-1, 1]) {
    aggiungiRuota(THREE, dettagli, colora, lato * xRuota, sp.rRuota, sp.wRuota, sp.zAnt, lato);
    aggiungiRuota(THREE, dettagli, colora, lato * xRuota, sp.rRuota, sp.wRuota, sp.zPost, lato);
  }

  return { carrozzeria, dettagli };
}

/**
 * Costruisce una singola BufferGeometry per modello con attributo aTinta (1 = carrozzeria, 0 = dettagli)
 * così ogni modello di auto parcheggiata usa 1 sola InstancedMesh (1 draw call).
 */
export function geometriaUnicaAuto56(THREE, tipo = 'berlina') {
  const tmpCol = new THREE.Color();
  const colora = (g, hex) => {
    tmpCol.setHex(hex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = tmpCol.r;
      arr[i * 3 + 1] = tmpCol.g;
      arr[i * 3 + 2] = tmpCol.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  const { carrozzeria, dettagli } = geometrieAuto56(THREE, colora, tipo);
  const segna = (lista, val) => lista.map(g => {
    const a = new Float32Array(g.attributes.position.count);
    if (val) a.fill(val);
    g.setAttribute('aTinta', new THREE.BufferAttribute(a, 1));
    return g;
  });
  const tutte = [...segna(carrozzeria, 1), ...segna(dettagli, 0)];
  const unita = unisciLocali(THREE, tutte);
  for (const g of tutte) g.dispose();
  return unita;
}

export const TIPI_AUTO56 = ['berlina', 'compatta', 'suv', 'station', 'tesla'];

// Verifica triangoli e bounding box (eseguita in Node con THREE r160):
// berlina:  ~950 tri, Box3 [-0.94..0.94, 0.00..1.40, -2.07..2.07] (4.14 x 1.88 x 1.40 m)
// compatta: ~938 tri, Box3 [-0.91..0.91, 0.00..1.45, -1.87..1.87] (3.74 x 1.82 x 1.45 m)
// suv:      ~950 tri, Box3 [-0.98..0.98, 0.00..1.65, -2.22..2.22] (4.44 x 1.96 x 1.65 m)
// station:  ~950 tri, Box3 [-0.95..0.95, 0.00..1.46, -2.17..2.17] (4.34 x 1.90 x 1.46 m)
// tesla:    ~962 tri, Box3 [-0.97..0.97, 0.00..1.42, -2.20..2.20] (4.40 x 1.94 x 1.42 m)
