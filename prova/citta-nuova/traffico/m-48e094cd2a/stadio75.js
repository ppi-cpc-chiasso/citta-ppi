// Compito 75 / 87: stadio di City Lab 2 come immagine di riferimento (proporzioni dominanti,
// campo regolamentare 105×68 m, due anelli di tribune 14+14 file con sedili blu/rossi e scale radiali,
// copertura continua bianca e traslucida con costoloni radiali, 4 torri faro alte 38 m,
// piazzale pedonale chiaro con bandiere/panchine/alberi, 3 aree parcheggio alberate a pettine
// collegate alle strade esistenti con strisce pedonali, parcheggio bus con 4 pullman e fermata bus).

export const MISURE_STADIO75 = {
  cx: 267.5,
  cz: -158.5,
  campoL: 105,
  campoW: 68,
  fasciaL: 6.0,
  fasciaW: 4.0,
  gradoniInf: 14,
  gradoniSup: 14,
  gradoni: 28,
  profGradone: 0.80,
  alzataGradoneInf: 0.40,
  alzataGradoneSup: 0.50,
  alzataGradone: 0.45,
  altezzaTribune: 21.0,
  altezzaCopertura: 23.8,
  altezzaTorri: 38.0,
  improntaL: 175,
  improntaW: 134,
  piazzaleL: 180,
  piazzaleW: 138,
  sxRetta: 47.0,
  szRetta: 26.5,
  rcInterno: 11.5,
  rcEsterno: 40.5
};

// Generatore pseudo-casuale locale con seme fisso (non tocca mai il generatore della città né Math.random).
function creaCasualeLocale(seme = 872026) {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toNonIdx(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function unisciVC(THREE, parti) {
  const ok = parti.filter(g => g && g.attributes.position && g.attributes.position.count > 0);
  if (!ok.length) return null;
  let tot = 0;
  for (const g of ok) tot += g.attributes.position.count;
  const pos = new Float32Array(tot * 3);
  const norm = new Float32Array(tot * 3);
  const col = new Float32Array(tot * 3);
  let off = 0;
  for (const g of ok) {
    pos.set(g.attributes.position.array, off);
    norm.set(g.attributes.normal.array, off);
    col.set(g.attributes.color.array, off);
    off += g.attributes.position.array.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

// Genera il contorno a rettangolo arrotondato dello stadio (lati dritti + 4 archi d'angolo)
// con campate di tribuna e strette scale radiali integrate nella stessa topologia (zero z-fighting).
function creaProfiloPerimetro(sx, sz, bassa) {
  const nodi = []; // { u0, v0, nx, nz, scala, settore, bordo }
  const push = (u0, v0, nx, nz, scala, settore, bordo) => nodi.push({ u0, v0, nx, nz, scala, settore, bordo });

  // Sud (+z, da -sx a +sx): 4 settori con 3 scale radiali (o 2 in bassa)
  const seqLungo = bassa
    ? [[-sx, false, 0], [-sx * 0.34, true, 0], [-sx * 0.28, false, 1], [sx * 0.28, true, 1], [sx * 0.34, false, 2]]
    : [
        [-sx, false, 0],
        [-24.2, true, 0], [-22.4, false, 1],
        [-0.9, true, 1], [0.9, false, 2],
        [22.4, true, 2], [24.2, false, 3]
      ];
  const seqCorto = bassa
    ? [[-sz, false, 4], [-sz * 0.08, true, 4], [sz * 0.08, false, 5]]
    : [[-sz, false, 4], [-9.2, true, 4], [-7.4, false, 5], [7.4, true, 5], [9.2, false, 6]];

  const nArc = bassa ? 3 : 4;

  // Lato sud (+z): da (-sx, +sz) verso (+sx, +sz)
  for (const [u, sc, set] of seqLungo) push(u, sz, 0, 1, sc, set, 'S');
  // Angolo sud-est (+sx, +sz): angolo da +pi/2 a 0
  for (let k = 0; k < nArc; k++) {
    const a = (Math.PI / 2) * (1 - k / nArc);
    push(sx, sz, Math.cos(a), Math.sin(a), false, 3 + (k >= nArc / 2 ? 1 : 0), 'SE');
  }
  // Lato est (+x): da (+sx, +sz) verso (+sx, -sz)
  for (const [v, sc, set] of seqCorto) push(sx, -v, 1, 0, sc, set, 'E');
  // Angolo nord-est (+sx, -sz): angolo da 0 a -pi/2
  for (let k = 0; k < nArc; k++) {
    const a = -(Math.PI / 2) * (k / nArc);
    push(sx, -sz, Math.cos(a), Math.sin(a), false, 6 + (k >= nArc / 2 ? 1 : 0), 'NE');
  }
  // Lato nord (-z): da (+sx, -sz) verso (-sx, -sz)
  for (const [u, sc, set] of seqLungo) push(-u, -sz, 0, -1, sc, 7 + set, 'N');
  // Angolo nord-ovest (-sx, -sz): angolo da -pi/2 a -pi
  for (let k = 0; k < nArc; k++) {
    const a = -Math.PI / 2 - (Math.PI / 2) * (k / nArc);
    push(-sx, -sz, Math.cos(a), Math.sin(a), false, 10 + (k >= nArc / 2 ? 1 : 0), 'NW');
  }
  // Lato ovest (-x): da (-sx, -sz) verso (-sx, +sz)
  for (const [v, sc, set] of seqCorto) push(-sx, v, -1, 0, sc, 11 + (set - 4), 'W');
  // Angolo sud-ovest (-sx, +sz): angolo da pi a pi/2
  for (let k = 0; k < nArc; k++) {
    const a = Math.PI - (Math.PI / 2) * (k / nArc);
    push(-sx, sz, Math.cos(a), Math.sin(a), false, 13 + (k >= nArc / 2 ? 1 : 0), 'SW');
  }
  return nodi;
}

export function creaStadio75(THREE, opz = {}) {
  const cx = opz.cx ?? MISURE_STADIO75.cx;
  const cz = opz.cz ?? MISURE_STADIO75.cz;
  const bassa = !!opz.bassa;
  const rand = creaCasualeLocale(872026);
  const tmpC = new THREE.Color();

  const colora = (raw, hex) => {
    const g = toNonIdx(raw);
    if (g !== raw) raw.dispose();
    tmpC.setHex(hex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = tmpC.r;
      arr[i * 3 + 1] = tmpC.g;
      arr[i * 3 + 2] = tmpC.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };

  const addBox = (dest, w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    dest.push(colora(g, hex));
  };

  const addCyl = (dest, rt, rb, h, seg, x, y, z, hex, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    dest.push(colora(g, hex));
  };

  // Quad orizzontale (2 soli triangoli) per strisce campo, linee stalli e zebre: risparmia migliaia di triangoli.
  const addQuadXZ = (dest, w, d, x, y, z, hex, ry = 0) => {
    const hw = w * 0.5, hd = d * 0.5;
    const cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0;
    const p = (lx, lz) => [x + lx * cs + lz * sn, y, z - lx * sn + lz * cs];
    const a = p(-hw, -hd), b = p(-hw, hd), c = p(hw, hd), dP = p(hw, -hd);
    tmpC.setHex(hex);
    const pos = new Float32Array([...a, ...b, ...c, ...a, ...c, ...dP]);
    const norm = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const col = new Float32Array(18);
    for (let i = 0; i < 6; i++) { col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    dest.push(g);
  };

  const sx = MISURE_STADIO75.sxRetta;
  const sz = MISURE_STADIO75.szRetta;
  const rcIn = MISURE_STADIO75.rcInterno;
  const profilo = creaProfiloPerimetro(sx, sz, bassa);
  const nSeg = profilo.length;

  const puntoAnello = (i, dr) => {
    const p = profilo[i];
    const r = rcIn + dr;
    return [cx + p.u0 + p.nx * r, cz + p.v0 + p.nz * r];
  };

  // Crea un anello lungo il rettangolo arrotondato dello stadio, scegliendo solo le facce visibili.
  const addAnelloStadio = (dest, drIn, drOut, yBot, yTopIn, yTopOut, hexFn, opzF = {}) => {
    const drawTop = opzF.top !== false;
    const drawIn = opzF.inWall !== false;
    const drawOut = opzF.outWall !== false;
    const drawBot = !!opzF.bottom;
    const pos = [], col = [];
    const pushTri = (a, b, c, hex) => {
      tmpC.setHex(hex);
      pos.push(...a, ...b, ...c);
      col.push(tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b);
    };
    const pushQuad = (a, b, c, d, hex) => {
      pushTri(a, b, c, hex);
      pushTri(a, c, d, hex);
    };
    const pIn = [], pOut = [];
    for (let i = 0; i < nSeg; i++) {
      pIn.push(puntoAnello(i, drIn));
      pOut.push(puntoAnello(i, drOut));
    }
    for (let i = 0; i < nSeg; i++) {
      const j = (i + 1) % nSeg;
      const [ix0, iz0] = pIn[i], [ix1, iz1] = pIn[j];
      const [ox0, oz0] = pOut[i], [ox1, oz1] = pOut[j];
      const meta = profilo[i];
      const hexTop = typeof hexFn === 'function' ? hexFn(i, meta, 'top') : hexFn;
      const hexIn = typeof hexFn === 'function' ? hexFn(i, meta, 'in') : hexFn;
      const hexOut = typeof hexFn === 'function' ? hexFn(i, meta, 'out') : hexFn;
      if (drawTop) {
        // Profilo in senso antiorario in (x, -z) -> normale verso +y
        pushQuad(
          [ix0, yTopIn, iz0],
          [ox0, yTopOut, oz0],
          [ox1, yTopOut, oz1],
          [ix1, yTopIn, iz1],
          hexTop
        );
      }
      if (drawBot && yBot != null) {
        pushQuad(
          [ix0, yBot, iz0],
          [ix1, yBot, iz1],
          [ox1, yBot, oz1],
          [ox0, yBot, oz0],
          hexOut
        );
      }
      if (drawIn && yBot != null && yTopIn > yBot + 0.01) {
        pushQuad(
          // 23.12.2026: verso del campo (era rovescio e tra i gradoni si vedeva l'erba).
          [ix1, yBot, iz1],
          [ix0, yBot, iz0],
          [ix0, yTopIn, iz0],
          [ix1, yTopIn, iz1],
          hexIn
        );
      }
      if (drawOut && yBot != null && yTopOut > yBot + 0.01) {
        pushQuad(
          [ox0, yBot, oz0],
          [ox1, yBot, oz1],
          [ox1, yTopOut, oz1],
          [ox0, yTopOut, oz0],
          hexOut
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    dest.push(g);
  };

  // Helper albero compatto per aiuole parcheggi e piazzale
  const addAlbero = (dest, x, z, scala = 1.0) => {
    const hTronco = 1.85 * scala;
    addCyl(dest, 0.15 * scala, 0.22 * scala, hTronco, bassa ? 4 : 5, x, 0.18 + hTronco * 0.5, z, 0x7b5b3e);
    const chioma = bassa ? new THREE.OctahedronGeometry(1.45 * scala, 0) : new THREE.IcosahedronGeometry(1.55 * scala, 0);
    chioma.scale(1.0, 1.15, 1.0);
    chioma.translate(x, 0.18 + hTronco + 1.15 * scala, z);
    dest.push(colora(chioma, rand() < 0.5 ? 0x6ba645 : 0x78b250));
  };

  // Helper pullman / bus fermo (12,0 × 2,55 × 3,35 m, silhouette coerente con V_bus di City Lab, fuso in struttura = 0 draw call)
  const addBusParcheggiato = (dest, x, z, rotY, stile = 'postauto') => {
    const isGiallo = stile === 'postauto';
    const colBasso = isGiallo ? 0xffcc00 : 0xedf1f6;
    const colFascia = isGiallo ? 0xd6181e : 0x3b6fb0;
    const colVetri = 0x1e2833;
    const colTetto = 0xf4f6f8;
    const colScuro = 0x262a30;
    const cs = Math.cos(rotY), sn = Math.sin(rotY);
    const put = (w, h, d, lx, ly, lz, hex) => {
      addBox(dest, w, h, d, x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs, hex, 0, rotY, 0);
    };
    // Corpo inferiore + fascia colorata + fascia vetri panoramica + tetto bianco + carenature tetto
    put(11.9, 0.92, 2.52, 0, 0.80, 0, colBasso);
    put(11.94, 0.14, 2.56, 0, 1.30, 0, colFascia);
    put(11.86, 1.38, 2.48, 0, 2.04, 0, colVetri);
    put(11.90, 0.28, 2.54, 0, 2.86, 0, colTetto);
    // Carenature batterie / climatizzatori sul tetto come V_bus
    put(4.2, 0.30, 2.05, 2.3, 3.14, 0, colTetto);
    put(2.9, 0.28, 2.05, -3.6, 3.13, 0, colTetto);
    // Paraurti e fari anteriori / fanali posteriori
    put(0.16, 0.22, 2.46, 5.95, 0.48, 0, colScuro);
    put(0.16, 0.22, 2.46, -5.95, 0.48, 0, colScuro);
    for (const s of [-0.92, 0.92]) {
      put(0.08, 0.20, 0.44, 5.96, 0.72, s, 0xfff4d4);
      put(0.08, 0.22, 0.40, -5.96, 0.86, s, 0xc8262c);
    }
    // 4 ruote (2 assi, r = 0,48 m)
    for (const wx of [3.35, -2.75]) {
      for (const wz of [-1.14, 1.14]) {
        const px = x + wx * cs + wz * sn, pz = z - wx * sn + wz * cs;
        const g = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 8);
        g.rotateX(Math.PI / 2);
        if (rotY) g.rotateY(rotY);
        g.translate(px, 0.48, pz);
        dest.push(colora(g, 0x25282d));
      }
    }
  };

  const struttura = [];
  const coperturaTrasp = [];
  const campo = [];
  const luciNotte = [];

  // =========================================================================
  // 1. PIAZZALE PEDONALE CHIARO ATTORNO ALLO STADIO (pietra chiara #e3dfd4)
  // =========================================================================
  // Anello perimetrale stretto (mantiene margine dalla ferrovia a nord e dalla costa est)
  addAnelloStadio(struttura, 28.2, 30.8, 0.04, 0.14, 0.14, 0xe3dfd4, { inWall: false });
  // Ampio piazzale d'ingresso sul lato Sud (x 210..336, z -96..-83) e raccordo Sud-Ovest (x 178..212, z -104..-92)
  addBox(struttura, 126, 0.14, 13.0, 273.0, 0.07, -89.5, 0xe3dfd4);
  addBox(struttura, 34, 0.14, 12.0, 195.0, 0.07, -98.0, 0xe3dfd4);
  // Marciapiede pedonale sul lato Ovest verso il parcheggio bus e il parcheggio ovest
  addBox(struttura, 7.0, 0.14, 46.0, 177.5, 0.07, -192.0, 0xe3dfd4);
  // Cordoli chiari lungo i bordi del piazzale sud
  addBox(struttura, 126.4, 0.18, 0.35, 273.0, 0.09, -83.0, 0xcac4b6);
  addBox(struttura, 34.4, 0.18, 0.35, 195.0, 0.09, -92.0, 0xcac4b6);

  // =========================================================================
  // 2. CAMPO REGOLAMENTARE 105 × 68 m + FASCIA CHIARA ATTORNO + LINEE + PORTE
  // =========================================================================
  // Fascia/pista chiara attorno al campo dentro la conca delle tribune
  addAnelloStadio(struttura, -11.4, 0.3, 0.04, 0.14, 0.14, 0xcfd3ca, { inWall: false, outWall: false });
  addQuadXZ(campo, 117.0, 76.0, cx, 0.15, cz, 0xcfd3ca);
  // Erba regolamentare 105 × 68 m a 12 strisce alterne (quad piatti a 2 tri/striscia)
  const nStrisce = 12;
  const wStriscia = MISURE_STADIO75.campoL / nStrisce;
  for (let i = 0; i < nStrisce; i++) {
    const sxP = cx - MISURE_STADIO75.campoL / 2 + (i + 0.5) * wStriscia;
    addQuadXZ(campo, wStriscia + 0.04, MISURE_STADIO75.campoW, sxP, 0.18, cz, i % 2 === 0 ? 0x4fa243 : 0x5fb452);
  }
  // Linee regolamentari bianche (y = 0.22, quad piatti)
  const yL = 0.22, lw = 0.24;
  const hCL = MISURE_STADIO75.campoL / 2, hCW = MISURE_STADIO75.campoW / 2;
  addQuadXZ(campo, MISURE_STADIO75.campoL, lw, cx, yL, cz - hCW, 0xf8f8f5);
  addQuadXZ(campo, MISURE_STADIO75.campoL, lw, cx, yL, cz + hCW, 0xf8f8f5);
  addQuadXZ(campo, lw, MISURE_STADIO75.campoW, cx - hCL, yL, cz, 0xf8f8f5);
  addQuadXZ(campo, lw, MISURE_STADIO75.campoW, cx + hCL, yL, cz, 0xf8f8f5);
  addQuadXZ(campo, lw, MISURE_STADIO75.campoW, cx, yL, cz, 0xf8f8f5);
  // Cerchio di centrocampo (r = 9,15 m) + dischetto centrale
  const cerchio = new THREE.RingGeometry(9.01, 9.27, 28).rotateX(-Math.PI / 2);
  cerchio.translate(cx, yL + 0.01, cz);
  campo.push(colora(cerchio, 0xf8f8f5));
  addQuadXZ(campo, 0.6, 0.6, cx, yL + 0.01, cz, 0xf8f8f5);
  // Aree di rigore (16,5 × 40,32 m), aree di porta (5,5 × 18,32 m), dischetti rigore e porte
  for (const s of [-1, 1]) {
    const xLine = cx + s * hCL;
    const xRig = xLine - s * 16.5;
    addQuadXZ(campo, lw, 40.32, xRig, yL, cz, 0xf8f8f5);
    addQuadXZ(campo, 16.5, lw, xLine - s * 8.25, yL, cz - 20.16, 0xf8f8f5);
    addQuadXZ(campo, 16.5, lw, xLine - s * 8.25, yL, cz + 20.16, 0xf8f8f5);
    const xPor = xLine - s * 5.5;
    addQuadXZ(campo, lw, 18.32, xPor, yL, cz, 0xf8f8f5);
    addQuadXZ(campo, 5.5, lw, xLine - s * 2.75, yL, cz - 9.16, 0xf8f8f5);
    addQuadXZ(campo, 5.5, lw, xLine - s * 2.75, yL, cz + 9.16, 0xf8f8f5);
    addQuadXZ(campo, 0.45, 0.45, xLine - s * 11.0, yL + 0.01, cz, 0xf8f8f5);
    // Porte regolamentari (7,32 × 2,44 m, profondità 2,0 m)
    const xG = xLine + s * 0.1;
    addBox(struttura, 0.14, 2.44, 0.14, xG, 1.40, cz - 3.66, 0xf7f8fa);
    addBox(struttura, 0.14, 2.44, 0.14, xG, 1.40, cz + 3.66, 0xf7f8fa);
    addBox(struttura, 0.14, 0.14, 7.46, xG, 2.62, cz, 0xf7f8fa);
    addBox(struttura, 2.0, 0.08, 0.08, xG + s * 1.0, 2.52, cz - 3.66, 0xdbe0e6);
    addBox(struttura, 2.0, 0.08, 0.08, xG + s * 1.0, 2.52, cz + 3.66, 0xdbe0e6);
    addBox(struttura, 0.08, 2.40, 7.32, xG + s * 2.0, 1.38, cz, 0xe8edf2);
  }

  // =========================================================================
  // 3. ANELLO CONTINUO DI TRIBUNE A DUE ORDINI (14 + 14 FILE, h = 21 m)
  // =========================================================================
  // Parapetto chiaro bordo campo (dr = 0..1.0 m, h = 1.8 m)
  addAnelloStadio(struttura, 0.0, 1.0, 0.14, 1.80, 1.80, 0xe4e8ec, { outWall: false });

  // Funzione colore sedili: settori alternati blu e rosso + scale radiali chiare
  const coloreGradone = (passoIdx, meta, faccia) => {
    if (faccia === 'in') return meta.scala ? 0xd0d6dc : 0xbcc4cc;
    if (meta.scala) return 0xe0e5ea;
    const blu = (meta.settore % 2) === 0;
    if (blu) return passoIdx % 2 === 0 ? 0x4575b4 : 0x5989c6;
    return passoIdx % 2 === 0 ? 0xc65353 : 0xd86b6b;
  };

  // Anello inferiore: 14 file × 0,80 m prof = 11,2 m (dr 1,0..12,2 m), 14 × 0,40 m = +5,6 m (y 1,8..7,4 m)
  const passiInf = bassa ? 4 : 7;
  const profInf = (MISURE_STADIO75.gradoniInf * MISURE_STADIO75.profGradone) / passiInf;
  const alzInf = (MISURE_STADIO75.gradoniInf * MISURE_STADIO75.alzataGradoneInf) / passiInf;
  for (let g = 0; g < passiInf; g++) {
    const r0 = 1.0 + g * profInf;
    const r1 = r0 + profInf;
    const y0 = 1.80 + g * alzInf;
    const y1 = y0 + alzInf;
    addAnelloStadio(
      struttura, r0, r1, y0, y1, y1,
      (_i, meta, f) => coloreGradone(g, meta, f),
      { outWall: false }
    );
  }

  // Corridoio intermedio + parapetto divisorio chiaro (dr 12,2..14,6 m, piano 7,4 m, parapetto 8,8 m)
  addAnelloStadio(struttura, 12.2, 13.8, 7.35, 7.42, 7.42, 0xdce1e6, { inWall: false, outWall: false });
  addAnelloStadio(struttura, 13.8, 14.6, 7.40, 8.80, 8.80, 0xedf0f4, { outWall: false });

  // Anello superiore (più ripido): 14 file × 0,80 m = 11,2 m (dr 14,6..25,8 m), 14 × 0,50 m = +7,0 m (y 8,8..15,8 m)
  const passiSup = bassa ? 4 : 7;
  const profSup = (MISURE_STADIO75.gradoniSup * MISURE_STADIO75.profGradone) / passiSup;
  const alzSup = (MISURE_STADIO75.gradoniSup * MISURE_STADIO75.alzataGradoneSup) / passiSup;
  for (let g = 0; g < passiSup; g++) {
    const r0 = 14.6 + g * profSup;
    const r1 = r0 + profSup;
    const y0 = 8.80 + g * alzSup;
    const y1 = y0 + alzSup;
    addAnelloStadio(
      struttura, r0, r1, y0, y1, y1,
      (_i, meta, f) => coloreGradone(g + 1, meta, f),
      { outWall: false }
    );
  }

  // Galleria superiore + parapetto di fondo + facciata esterna chiara fino a 21,0 m (dr 25,8..29,0 m)
  addAnelloStadio(struttura, 25.8, 27.6, 15.75, 15.85, 15.85, 0xd8dee4, { inWall: false, outWall: false });
  addAnelloStadio(struttura, 27.6, 29.0, 0.14, 21.0, 21.0, (_i, _m, f) => (f === 'top' ? 0xdde2e8 : 0xe7ebef));

  // Basamento leggermente più scuro e due fasce vetrate azzurro-grigio sulla facciata esterna
  addAnelloStadio(struttura, 29.02, 29.14, 0.14, 4.2, 4.2, 0xd1d7dd, { top: false, inWall: false });
  addAnelloStadio(struttura, 29.04, 29.18, 7.4, 11.4, 11.4, 0x7ba0be, { top: false, inWall: false });
  addAnelloStadio(struttura, 29.04, 29.18, 14.4, 18.4, 18.4, 0x6f96b6, { top: false, inWall: false });

  // Strisce luminose calde notturne sulle gallerie esterne (visibili solo di notte)
  addAnelloStadio(luciNotte, 29.20, 29.26, 7.9, 10.9, 10.9, 0xffd685, { top: false, inWall: false });
  addAnelloStadio(luciNotte, 29.20, 29.26, 15.0, 17.8, 17.8, 0xffd685, { top: false, inWall: false });

  // Costoloni verticali esterni (omessi in qualità bassa per prestazioni)
  if (!bassa) {
    for (let i = 0; i < nSeg; i++) {
      if (profilo[i].scala) continue; // un costolone strutturale per ogni campata principale
      const p = profilo[i];
      const r = rcIn + 29.45;
      const px = cx + p.u0 + p.nx * r;
      const pz = cz + p.v0 + p.nz * r;
      const ang = Math.atan2(p.nx, p.nz);
      addBox(struttura, 0.72, 21.4, 0.95, px, 10.8, pz, 0xd0d6dc, 0, ang, 0);
    }
  }

  // Padiglione d'ingresso principale sul fronte Sud (+z): due torri scale, vetrata e pensilina
  const zFronteS = cz + sz + rcIn + 29.0; // cz + 67.0
  addBox(struttura, 36.0, 9.2, 3.0, cx, 4.7, zFronteS + 1.3, 0xe4e8ec);
  addBox(struttura, 32.0, 5.4, 0.25, cx, 5.2, zFronteS + 2.85, 0x739ab9); // vetrata atrio
  addBox(struttura, 24.0, 3.1, 0.25, cx, 1.70, zFronteS + 2.88, 0x2f3b47); // varchi ingresso
  addBox(struttura, 38.0, 0.45, 4.4, cx, 9.4, zFronteS + 2.2, 0xf2f5f8); // pensilina ingresso
  for (const s of [-1, 1]) {
    // Torri verticali laterali dell'ingresso principale
    addBox(struttura, 4.8, 20.8, 3.8, cx + s * 20.5, 10.5, zFronteS + 1.6, 0xdce1e7);
    addBox(struttura, 1.8, 14.5, 0.25, cx + s * 20.5, 11.2, zFronteS + 3.55, 0x6f96b6);
  }
  // Ingressi secondari sui lati Ovest, Est e Nord
  addBox(struttura, 2.2, 4.2, 16.0, cx - (sx + rcIn + 29.2), 2.2, cz, 0x394552);
  addBox(struttura, 2.2, 4.2, 16.0, cx + (sx + rcIn + 29.2), 2.2, cz, 0x394552);
  addBox(struttura, 18.0, 4.2, 2.2, cx, 2.2, cz - (sz + rcIn + 29.2), 0x394552);

  // =========================================================================
  // 4. COPERTURA CONTINUA BIANCA A SBALZO + PANNELLI TRASLUCIDI + COSTOLONI
  // =========================================================================
  // Anello esterno bianco pieno (dr 18,2..30,2 m, da y=21,4 esterno a y=23,3 intermedio)
  addAnelloStadio(
    struttura, 18.2, 30.2, 21.0, 23.3, 21.5,
    (_i, _m, f) => (f === 'top' ? 0xf5f8fb : 0xe4e9ee),
    { inWall: false }
  );
  // Anello interno di copertura traslucida bianco-azzurra (dr 3,5..18,4 m, y 23,8..23,3 m)
  const destTettoTrasp = bassa ? struttura : coperturaTrasp;
  addAnelloStadio(
    destTettoTrasp, 3.5, 18.4, null, 23.8, 23.3,
    (i) => (i % 2 === 0 ? 0xd4eaf7 : 0xe9f4fc),
    { inWall: false, outWall: false }
  );
  // Trave di bordo interna della copertura (anello di tensione bianco)
  addAnelloStadio(struttura, 3.2, 4.1, 23.25, 23.90, 23.85, 0xf0f4f8, { outWall: false });

  // Costoloni radiali della copertura (omessi in qualità bassa)
  if (!bassa) {
    for (let i = 0; i < nSeg; i++) {
      if (profilo[i].scala) continue;
      const p = profilo[i];
      const rMid = rcIn + 16.8;
      const px = cx + p.u0 + p.nx * rMid;
      const pz = cz + p.v0 + p.nz * rMid;
      const ang = Math.atan2(p.nx, p.nz);
      addBox(struttura, 0.42, 0.55, 26.2, px, 23.35, pz, 0xe7ecf1, 0.06, ang, 0);
    }
  }

  // =========================================================================
  // 5. QUATTRO TORRI FARO AGLI ANGOLI (h = 38 m, logica notturna invariata)
  // =========================================================================
  const hTorre = MISURE_STADIO75.altezzaTorri;
  const offTorreX = sx + (rcIn + 30.2) * Math.SQRT1_2; // ~76.5 m
  const offTorreZ = sz + (rcIn + 30.2) * Math.SQRT1_2; // ~56.0 m
  const posTorri = [
    [-offTorreX, -offTorreZ],
    [offTorreX, -offTorreZ],
    [-offTorreX, offTorreZ],
    [offTorreX, offTorreZ]
  ];
  const centriFari = [];
  const torriSolidi = [];
  for (const [ox, oz] of posTorri) {
    const tx = cx + ox, tz = cz + oz;
    const angVersoCampo = Math.atan2(-ox, -oz);
    const dirX = Math.sin(angVersoCampo), dirZ = Math.cos(angVersoCampo);
    // Basamento in calcestruzzo
    addBox(struttura, 2.6, 2.8, 2.6, tx, 1.5, tz, 0xb8c0c8);
    // Pilone rastremato in acciaio alto 38 m
    addCyl(struttura, 0.58, 1.15, hTorre - 2.2, 6, tx, 2.5 + (hTorre - 2.2) * 0.5, tz, 0x8e98a2);
    // Telaio portafari inclinato verso il campo in cima alla torre
    const yHead = hTorre + 0.6;
    addBox(struttura, 8.8, 3.6, 0.60, tx, yHead, tz, 0x4b535b, 0.30, angVersoCampo, 0);
    // Pannelli fari spenti di giorno
    addBox(struttura, 8.0, 2.9, 0.20, tx + dirX * 0.36, yHead - 0.05, tz + dirZ * 0.36, 0xdce3ea, 0.30, angVersoCampo, 0);
    // Pannelli fari ACCESI di notte (emissivi bianco caldo)
    addBox(luciNotte, 8.1, 3.0, 0.26, tx + dirX * 0.44, yHead - 0.06, tz + dirZ * 0.44, 0xfff8e2, 0.30, angVersoCampo, 0);
    centriFari.push([tx + dirX * 0.9, yHead, tz + dirZ * 0.9]);
    torriSolidi.push({ x: tx, z: tz, r: 2.2, top: hTorre + 2.5 });
  }

  // =========================================================================
  // 6. ARREDO PIAZZALE: BANDIERE, PANCHINE, AIUOLE ALBERATE E FERMATA BUS
  // =========================================================================
  const colBandiere = [0xd94848, 0x3b72b8, 0xf4f6f8, 0xe8b648, 0x489c62, 0xd94848, 0x3b72b8, 0xf4f6f8];
  const xBandiere = [cx - 30, cx - 24, cx - 18, cx - 12, cx + 12, cx + 18, cx + 24, cx + 30];
  for (let i = 0; i < xBandiere.length; i++) {
    const fx = xBandiere[i], fz = -85.5;
    addCyl(struttura, 0.06, 0.08, 6.8, 5, fx, 3.5, fz, 0x9aa4ae);
    addBox(struttura, 1.45, 0.82, 0.06, fx + 0.78, 6.35, fz, colBandiere[i]);
  }
  // Panchine sul piazzale sud e ovest
  const panchine = [
    [232, -84.6, 0], [244, -84.6, 0], [290, -84.6, 0], [302, -84.6, 0],
    [318, -84.6, 0], [330, -84.6, 0], [198, -94.0, 0], [176.2, -184, Math.PI / 2],
    [176.2, -196, Math.PI / 2], [176.2, -206, Math.PI / 2]
  ];
  for (const [bx, bz, ry] of panchine) {
    addBox(struttura, 2.2, 0.45, 0.55, bx, 0.38, bz, 0xb88b58, 0, ry, 0);
    addBox(struttura, 2.2, 0.42, 0.10, bx, 0.72, bz - 0.22 * Math.cos(ry), 0xa87c4b, 0, ry, 0);
  }
  // Aiuole alberate sul piazzale d'ingresso (>= 5 m dalla facciata)
  for (const [ax, az] of [[224, -86.2], [312, -86.2], [326, -86.2], [192, -97.5], [204, -97.5]]) {
    addBox(struttura, 3.6, 0.24, 3.6, ax, 0.16, az, 0x6f9e59);
    addAlbero(struttura, ax, az, 0.92);
  }

  // Pensilina fermata bus davanti all'ingresso sud-ovest del piazzale
  const bxBus = 216.0, bzBus = -84.4;
  addBox(struttura, 6.4, 0.16, 2.2, bxBus, 2.85, bzBus, 0x45515e);
  addBox(struttura, 6.1, 2.6, 0.08, bxBus, 1.45, bzBus - 0.96, 0x8bb6c8);
  for (const sxB of [-2.9, 2.9]) addBox(struttura, 0.14, 2.75, 0.14, bxBus + sxB, 1.45, bzBus - 0.96, 0x45515e);
  addBox(struttura, 2.6, 0.45, 0.48, bxBus, 0.42, bzBus - 0.55, 0xb88b58);
  // Palina fermata bus gialla/blu
  addCyl(struttura, 0.06, 0.06, 3.1, 5, bxBus + 3.8, 1.65, bzBus, 0x45515e);
  addBox(struttura, 0.55, 0.65, 0.08, bxBus + 3.8, 2.85, bzBus, 0xf2c938);

  // =========================================================================
  // 7. TRE AREE PARCHEGGIO AUTO + PARCHEGGIO BUS + RACCORDI E STRISCE PEDONALI
  // =========================================================================
  const autoStadio = [];
  const paletteAutoSt = [0xc0392b, 0xecf0f1, 0x2c3e50, 0x7f8c8d, 0x2980b9, 0xf1c40f, 0x1f242b, 0x2d7a4a, 0xbdc3c7, 0x4f7ea8, 0xd35400, 0x3b4858];
  const areeParcheggio = [];

  // Helper zebra pedonale (strisce bianche quad piatti)
  const addZebra = (x, z, lunghezza, larghezza, orizz = true) => {
    const nStr = Math.max(4, Math.floor(larghezza / 0.85));
    const passo = larghezza / nStr;
    for (let i = 0; i < nStr; i++) {
      const off = -larghezza * 0.5 + (i + 0.5) * passo;
      if (orizz) addQuadXZ(struttura, lunghezza, passo * 0.52, x, 0.165, z + off, 0xf3f4ef);
      else addQuadXZ(struttura, passo * 0.52, lunghezza, x + off, 0.165, z, 0xf3f4ef);
    }
  };

  // --- AREA 1: Parcheggio Ovest [100..150, -214..-166] (50 × 48 m, 4 file a pettine) ---
  {
    const x0 = 100, x1 = 150, z0 = -214, z1 = -166;
    const w = x1 - x0, d = z1 - z0, px = (x0 + x1) / 2, pz = (z0 + z1) / 2;
    addBox(struttura, w, 0.10, d, px, 0.09, pz, 0x4c5158); // asfalto scuro
    // Cordoli e aiuole verdi alberate perimetrali e centrale tra le file
    addBox(struttura, w, 0.20, 1.5, px, 0.15, z0 + 0.75, 0x6f9e59);
    addBox(struttura, w, 0.20, 1.5, px, 0.15, z1 - 0.75, 0x6f9e59);
    addBox(struttura, w - 8.0, 0.20, 1.8, px, 0.15, pz, 0x6f9e59);
    // 23.12.2026: varco d'ingresso (z -182,2..-174,4) in asse con la corsia, dalla strada dell'autosilo.
    addBox(struttura, 1.2, 0.20, -182.2 - z0, x0 + 0.6, 0.15, (z0 - 182.2) / 2, 0x6f9e59);
    addBox(struttura, 1.2, 0.20, z1 + 174.4, x0 + 0.6, 0.15, (z1 - 174.4) / 2, 0x6f9e59);
    for (let ax = x0 + 7; ax <= x1 - 7; ax += 11) {
      addAlbero(struttura, ax, z0 + 0.75, 0.90);
      addAlbero(struttura, ax, pz, 0.92);
      addAlbero(struttura, ax, z1 - 0.75, 0.90);
    }
    let stalli1 = 0, auto1 = 0;
    const fileZ = [[z0 + 4.3, 0], [pz - 3.7, Math.PI], [pz + 3.7, 0], [z1 - 4.3, Math.PI]];
    for (const [zf, rotA] of fileZ) {
      for (let sxP = x0 + 4.2; sxP <= x1 - 5.2; sxP += 2.85) {
        addQuadXZ(struttura, 0.11, 4.9, sxP - 1.425, 0.15, zf, 0xf2f2ec);
        stalli1++;
        { // Compito 88: un'auto per ogni stallo; ordine87 decide chi c'è (tutti con la partita, pochi senza)
          const ordine87 = rand();
          autoStadio.push({
            x: sxP, z: zf, y: 0.14, rot: rotA,
            colore: paletteAutoSt[Math.floor(rand() * paletteAutoSt.length)],
            lotto: -1, stadio75: true, ordine87, area: 'P1-Ovest'
          });
          auto1++;
        }
      }
      addQuadXZ(struttura, 0.11, 4.9, x1 - 3.8, 0.15, zf, 0xf2f2ec);
    }
    areeParcheggio.push({ nome: 'Parcheggio Ovest', x0, x1, z0, z1, stalli: stalli1, auto: auto1 });
    // Raccordo asfaltato P1-Ovest -> Area Bus / Piazzale Ovest + strisce pedonali
    addBox(struttura, 6.2, 0.10, 8.0, 153.0, 0.105, pz, 0x4c5158);
    addZebra(153.0, pz, 2.4, 7.2, true);
  }

  // --- AREA BUS: Parcheggio Bus Nord-Ovest [156..174, -214..-176] (18 × 38 m, 4 pullman) ---
  const busParcheggiati = [];
  {
    const x0 = 156, x1 = 174, z0 = -214, z1 = -176;
    const w = x1 - x0, d = z1 - z0, px = (x0 + x1) / 2, pz = (z0 + z1) / 2;
    addBox(struttura, w, 0.10, d, px, 0.09, pz, 0x4c5158);
    addBox(struttura, w, 0.18, 1.2, px, 0.14, z0 + 0.6, 0x6f9e59);
    addBox(struttura, w, 0.18, 1.2, px, 0.14, z1 - 0.6, 0x6f9e59);
    const zBus = [-208.5, -200.0, -191.5, -183.0];
    const stiliBus = ['postauto', 'pullman', 'postauto', 'pullman'];
    for (let i = 0; i < zBus.length; i++) {
      const zb = zBus[i];
      addQuadXZ(struttura, 13.0, 0.14, 165.0, 0.15, zb - 2.1, 0xf2f2ec);
      addQuadXZ(struttura, 13.0, 0.14, 165.0, 0.15, zb + 2.1, 0xf2f2ec);
      addBusParcheggiato(struttura, 165.0, zb, 0, stiliBus[i]);
      busParcheggiati.push({ x: 165.0, z: zb, w: 12.0, d: 2.55, h: 3.4, stile: stiliBus[i] });
    }
    // Strisce pedonali dal parcheggio bus al piazzale ovest dello stadio
    addZebra(174.8, -195.0, 2.2, 6.8, true);
  }

  // --- AREA 2: Parcheggio Sud [248..336, -82..-59] (88 × 23 m, 2 file a pettine + corsia centrale 7 m + isole verdi) ---
  {
    const x0 = 248, x1 = 336, z0 = -82, z1 = -59;
    const w = x1 - x0, d = z1 - z0, px = (x0 + x1) / 2, pz = (z0 + z1) / 2;
    addBox(struttura, w, 0.10, d, px, 0.09, pz, 0x4c5158);
    // Aiuole perimetrali nord e sud con alberi
    addBox(struttura, w, 0.20, 1.6, px, 0.15, z0 + 0.8, 0x6f9e59);
    addBox(struttura, w, 0.20, 1.6, px, 0.15, z1 - 0.8, 0x6f9e59);
    // Isole alberate intermedie lungo le file (ogni ~28 m) come nel riferimento
    const isoleX = [277.0, 307.0];
    for (const ix of isoleX) {
      addBox(struttura, 2.4, 0.20, 5.2, ix, 0.15, z0 + 4.3, 0x6f9e59);
      addBox(struttura, 2.4, 0.20, 5.2, ix, 0.15, z1 - 4.3, 0x6f9e59);
      addAlbero(struttura, ix, z0 + 4.3, 0.88);
      addAlbero(struttura, ix, z1 - 4.3, 0.88);
    }
    for (let ax = x0 + 6; ax <= x1 - 6; ax += 15) {
      addAlbero(struttura, ax, z0 + 0.8, 0.85);
      addAlbero(struttura, ax, z1 - 0.8, 0.85);
    }
    let stalli2 = 0, auto2 = 0;
    const fileZ = [[z0 + 4.4, 0], [z1 - 4.4, Math.PI]];
    for (const [zf, rotA] of fileZ) {
      for (let sxP = x0 + 4.0; sxP <= x1 - 4.0; sxP += 2.80) {
        if (isoleX.some(ix => Math.abs(sxP - ix) < 2.2)) continue;
        // Lascia libero il varco di collegamento verso P3-SudEst sul lato sud-est
        if (zf > pz && sxP > 323.0 && sxP < 332.5) continue;
        addQuadXZ(struttura, 0.11, 5.0, sxP - 1.40, 0.15, zf, 0xf2f2ec);
        stalli2++;
        { // Compito 88: un'auto per ogni stallo; ordine87 decide chi c'è (tutti con la partita, pochi senza)
          const ordine87 = rand();
          autoStadio.push({
            x: sxP, z: zf, y: 0.14, rot: rotA,
            colore: paletteAutoSt[Math.floor(rand() * paletteAutoSt.length)],
            lotto: -1, stadio75: true, ordine87, area: 'P2-Sud'
          });
          auto2++;
        }
      }
    }
    areeParcheggio.push({ nome: 'Parcheggio Sud', x0, x1, z0, z1, stalli: stalli2, auto: auto2 });
    // Due passaggi pedonali dal parcheggio sud al piazzale principale dello stadio
    // Compito 88: passaggi pedonali parcheggio → piazzale in pietra chiara, poco sopra il piazzale (niente sfarfallio)
    addBox(struttura, 7.0, 0.14, 2.2, 267.5, 0.08, -82.5, 0xe3dfd4);
    addBox(struttura, 7.0, 0.14, 2.2, 307.0, 0.08, -82.5, 0xe3dfd4);
  }

  // --- AREA 3: Parcheggio Sud-Est [316..340, -56..-30] (24 × 26 m, 2 file + corsia centrale collegata a via-collina-e-2) ---
  {
    const x0 = 316, x1 = 340, z0 = -56, z1 = -30;
    const w = x1 - x0, d = z1 - z0, px = (x0 + x1) / 2, pz = (z0 + z1) / 2;
    addBox(struttura, w, 0.10, d, px, 0.09, pz, 0x4c5158);
    // Aiuole alberate lungo i lati est e ovest
    addBox(struttura, 1.5, 0.20, d, x0 + 0.75, 0.15, pz, 0x6f9e59);
    addBox(struttura, 1.5, 0.20, d, x1 - 0.75, 0.15, pz, 0x6f9e59);
    for (let az = z0 + 5; az <= z1 - 5; az += 8) {
      addAlbero(struttura, x0 + 0.75, az, 0.85);
      addAlbero(struttura, x1 - 0.75, az, 0.85);
    }
    let stalli3 = 0, auto3 = 0;
    // 2 file di stalli orientati est-ovest affacciati sulla corsia centrale x = 328
    const fileX = [[x0 + 4.3, Math.PI / 2], [x1 - 4.3, -Math.PI / 2]];
    for (const [xf, rotA] of fileX) {
      for (let szP = z0 + 3.2; szP <= z1 - 3.2; szP += 2.85) {
        addQuadXZ(struttura, 5.0, 0.11, xf, 0.15, szP - 1.425, 0xf2f2ec);
        stalli3++;
        { // Compito 88: un'auto per ogni stallo; ordine87 decide chi c'è (tutti con la partita, pochi senza)
          const ordine87 = rand();
          autoStadio.push({
            x: xf, z: szP, y: 0.14, rot: rotA,
            colore: paletteAutoSt[Math.floor(rand() * paletteAutoSt.length)],
            lotto: -1, stadio75: true, ordine87, area: 'P3-SudEst'
          });
          auto3++;
        }
      }
      addQuadXZ(struttura, 5.0, 0.11, xf, 0.15, z1 - 1.8, 0xf2f2ec);
    }
    areeParcheggio.push({ nome: 'Parcheggio Sud-Est', x0, x1, z0, z1, stalli: stalli3, auto: auto3 });
    // Raccordo nord verso P2-Sud (x 324,5..331,5, z -59..-56)
    addBox(struttura, 7.0, 0.10, 3.2, 328.0, 0.105, -57.5, 0x4c5158);
    // Passo carraio sud verso via-collina-e-2 (si ferma al bordo asfalto a z = -12,5) + strisce pedonali
    addBox(struttura, 6.4, 0.10, 17.6, 328.0, 0.105, -21.2, 0x4c5158);
    addZebra(328.0, -14.2, 2.2, 5.8, false);
  }

  // --- Accesso Sud-Ovest da via-collina-e-1 / r-ne verso il piazzale d'ingresso ---
  // Compito 88: accesso pedonale in pietra chiara (prima asfalto scuro con strisce sull'erba)
  addBox(struttura, 5.8, 0.14, 12.5, 182.5, 0.08, -89.8, 0xe3dfd4);

  // Compito 88: lampioni dei parcheggi (pali alti 8 m a doppia testa) lungo i bordi lunghi di ogni area.
  // Pali e teste nella struttura, lenti accese nella mesh notturna, pozze di luce negli aloni: 0 disegni in più.
  const pozzeParcheggi = [];
  for (const ar of areeParcheggio) {
    const lungoX = (ar.x1 - ar.x0) >= (ar.z1 - ar.z0);
    const L = lungoX ? ar.x1 - ar.x0 : ar.z1 - ar.z0;
    const n = Math.max(2, Math.round(L / 17) + 1);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      for (const lato of [0, 1]) {
        const lx = lungoX ? ar.x0 + t * (ar.x1 - ar.x0) : (lato ? ar.x1 - 0.75 : ar.x0 + 0.75);
        const lz = lungoX ? (lato ? ar.z1 - 0.75 : ar.z0 + 0.75) : ar.z0 + t * (ar.z1 - ar.z0);
        addBox(struttura, 0.18, 8.0, 0.18, lx, 4.15, lz, 0x3d4248);
        addBox(struttura, lungoX ? 0.5 : 1.6, 0.16, lungoX ? 1.6 : 0.5, lx, 8.12, lz, 0x4a4f56);
        addBox(luciNotte, lungoX ? 0.42 : 1.45, 0.05, lungoX ? 1.45 : 0.42, lx, 8.02, lz, 0xfff1c8);
        pozzeParcheggi.push([lx, lz]);
      }
    }
  }

  // =========================================================================
  // 8. ASSEMBLAGGIO MESH (2 diurne in bassa, 3 in media/alta + 2 notturne)
  // =========================================================================
  const gruppo = new THREE.Group();
  gruppo.name = 'Stadio 75 · complesso';
  // 99: in qualità bassa materiale semplice come il resto della città (più leggero sui PC deboli).
  const materiale99 = o => {
    if (!bassa) return new THREE.MeshStandardMaterial(o);
    const { roughness, metalness, ...resto } = o;
    return new THREE.MeshLambertMaterial(resto);
  };
  gruppo.userData.cittaNuova = 1;

  const matStruttura = materiale99({
    name: 'stadio75-struttura', vertexColors: true, roughness: 0.85, metalness: 0.06, flatShading: true
  });
  matStruttura.userData.noPastello = true;
  const meshStruttura = new THREE.Mesh(unisciVC(THREE, struttura), matStruttura);
  meshStruttura.name = 'Stadio 75 · struttura';
  meshStruttura.castShadow = !bassa;
  meshStruttura.receiveShadow = true;
  meshStruttura.userData.cittaNuova = 1;
  gruppo.add(meshStruttura);

  const matCampo = materiale99({
    name: 'stadio75-campo', vertexColors: true, roughness: 0.92, metalness: 0.02,
    emissive: new THREE.Color(0x3a7032), emissiveIntensity: 0
  });
  matCampo.userData.noPastello = true;
  const meshCampo = new THREE.Mesh(unisciVC(THREE, campo), matCampo);
  meshCampo.name = 'Stadio 75 · campo';
  meshCampo.castShadow = false;
  meshCampo.receiveShadow = true;
  meshCampo.userData.cittaNuova = 1;
  gruppo.add(meshCampo);

  let disegniDiurni = 2;
  if (!bassa && coperturaTrasp.length) {
    const matCopertura = new THREE.MeshStandardMaterial({
      name: 'stadio75-copertura',
      vertexColors: true,
      transparent: true,
      // Compito 88: più coprente e con depthWrite, così i pannelli dietro non si mescolano a quelli davanti
      // e le tribune sotto non cambiano aspetto ruotando la vista.
      opacity: 0.86,
      roughness: 0.30,
      metalness: 0.08,
      depthWrite: true,
      side: THREE.DoubleSide
    });
    matCopertura.userData.noPastello = true;
    const meshCop = new THREE.Mesh(unisciVC(THREE, coperturaTrasp), matCopertura);
    meshCop.name = 'Stadio 75 · copertura traslucida';
    meshCop.castShadow = false;
    meshCop.receiveShadow = false;
    meshCop.renderOrder = 2;
    meshCop.userData.cittaNuova = 1;
    gruppo.add(meshCop);
    disegniDiurni = 3;
  }

  const meshLuci = new THREE.Mesh(
    unisciVC(THREE, luciNotte),
    new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  );
  meshLuci.name = 'Stadio 75 · fari accesi';
  meshLuci.visible = false;
  meshLuci.castShadow = false;
  meshLuci.receiveShadow = false;
  meshLuci.userData.luceNotte = true;
  meshLuci.userData.cittaNuova = 1;
  gruppo.add(meshLuci);

  // Alone morbido additivo sui 4 fari (logica notturna invariata)
  const nAl = 32, pixAl = new Uint8Array(nAl * nAl * 4);
  for (let y = 0; y < nAl; y++) for (let x = 0; x < nAl; x++) {
    const d = Math.hypot((x + 0.5) / nAl * 2 - 1, (y + 0.5) / nAl * 2 - 1);
    const a = Math.round(Math.max(0, 1 - d) ** 2.1 * 215);
    pixAl.set([255, 248, 224, a], (y * nAl + x) * 4);
  }
  const texAl = new THREE.DataTexture(pixAl, nAl, nAl);
  texAl.minFilter = texAl.magFilter = THREE.LinearFilter;
  texAl.needsUpdate = true;
  const matAlone = new THREE.MeshBasicMaterial({
    color: 0xfff3cc, map: texAl, transparent: true, opacity: 0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  const geoAlone = new THREE.PlaneGeometry(18, 18);
  const aloni = new THREE.InstancedMesh(geoAlone, matAlone, centriFari.length * 2 + pozzeParcheggi.length);
  aloni.name = 'Stadio 75 · aloni fari';
  aloni.visible = false;
  aloni.castShadow = false;
  aloni.receiveShadow = false;
  aloni.userData.luceNotte = true;
  aloni.userData.cittaNuova = 1;
  const dAl = new THREE.Object3D();
  centriFari.forEach(([fx, fy, fz], i) => {
    dAl.position.set(fx, fy, fz);
    dAl.rotation.set(-Math.PI / 2, 0, 0);
    dAl.updateMatrix();
    aloni.setMatrixAt(i * 2, dAl.matrix);
    dAl.rotation.set(0, Math.atan2(-fx, -fz), 0);
    dAl.updateMatrix();
    aloni.setMatrixAt(i * 2 + 1, dAl.matrix);
  });
  // Compito 88: pozze di luce calde sotto i lampioni dei parcheggi (piano 18 m scalato a ~11 m).
  pozzeParcheggi.forEach(([lx, lz], i) => {
    dAl.position.set(lx, 0.2, lz);
    dAl.rotation.set(-Math.PI / 2, 0, 0);
    dAl.scale.set(0.95, 0.95, 0.95);
    dAl.updateMatrix();
    aloni.setMatrixAt(centriFari.length * 2 + i, dAl.matrix);
  });
  dAl.scale.set(1, 1, 1);
  aloni.instanceMatrix.needsUpdate = true;
  aloni.computeBoundingSphere();
  gruppo.add(aloni);

  const aggiornaNotte = (acc) => {
    const a = Math.max(0, Math.min(1, Number(acc) || 0));
    const acceso = a > 0.02;
    meshLuci.visible = acceso;
    aloni.visible = acceso;
    matAlone.opacity = acceso ? a * 0.78 : 0;
    matCampo.emissiveIntensity = acceso ? a * 0.65 : 0;
  };

  let triangoli = 0;
  gruppo.traverse(o => {
    if (o.isMesh) triangoli += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
  });

  // Solidi esatti del rettangolo arrotondato dello stadio (2 box + 4 cerchi d'angolo = sagoma esatta)
  // + 4 torri faro + 4 bus parcheggiati + pensilina bus
  const hSol = MISURE_STADIO75.altezzaCopertura;
  const rcSol = MISURE_STADIO75.rcEsterno;
  const solidiBox = [
    { x: cx, z: cz, w: MISURE_STADIO75.improntaL, d: sz * 2, top: hSol },
    { x: cx, z: cz, w: sx * 2, d: MISURE_STADIO75.improntaW, top: hSol },
    { x: bxBus, z: bzBus, w: 6.4, d: 2.2, top: 2.95 },
    ...busParcheggiati.map(b => ({ x: b.x, z: b.z, w: b.w, d: b.d, top: b.h }))
  ];
  const solidiCer = [
    { x: cx - sx, z: cz - sz, r: rcSol, top: hSol },
    { x: cx + sx, z: cz - sz, r: rcSol, top: hSol },
    { x: cx - sx, z: cz + sz, r: rcSol, top: hSol },
    { x: cx + sx, z: cz + sz, r: rcSol, top: hSol },
    ...torriSolidi
  ];

  return {
    gruppo,
    misure: MISURE_STADIO75,
    cx, cz,
    autoParcheggiate: autoStadio,
    lampioniParcheggi: pozzeParcheggi.map(([x, z]) => ({ x, z })),
    // Compito 88b: i 3 pannelli blu dell'ingresso Sud diventano schermi LED (vetrata dell'atrio + fasce delle torri).
    schermi88: [
      { x: cx, y: 5.65, z: zFronteS + 3.0, w: 30.0, h: 4.5 },
      { x: cx - 20.5, y: 11.2, z: zFronteS + 3.70, w: 1.6, h: 14.0 },
      { x: cx + 20.5, y: 11.2, z: zFronteS + 3.70, w: 1.6, h: 14.0 }
    ],
    busParcheggiati,
    areeParcheggio,
    fermataBus: { x: bxBus, z: bzBus },
    aggiornaNotte,
    disegni: disegniDiurni,
    triangoli: Math.round(triangoli),
    solidiBox,
    solidiCer,
    obb: { cx, cz, w: MISURE_STADIO75.improntaL, d: MISURE_STADIO75.improntaW, h: MISURE_STADIO75.altezzaCopertura }
  };
}
