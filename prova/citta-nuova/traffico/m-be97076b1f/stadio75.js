// Compito 75 (punti 5 e 6): stadio ovale a proporzioni reali (tipo Stadio Riva IV Chiasso, ~5000 posti),
// campo regolamentare 105×68 m, anello di tribune continuo con copertura bianca, 4 torri faro alte 34 m,
// piazzale pedonale, fermata bus d'ingresso, parcheggi alberati a pettine e illuminazione notturna a costo minimo.

export const MISURE_STADIO75 = {
  cx: 264,
  cz: -152,
  campoL: 105,
  campoW: 68,
  fasciaL: 4.5,
  fasciaW: 4.5,
  gradoni: 12,
  profGradone: 0.85,
  alzataGradone: 0.42,
  altezzaTribune: 11.4,
  altezzaCopertura: 13.0,
  altezzaTorri: 34.0,
  improntaL: 146,
  improntaW: 106,
  piazzaleL: 158,
  piazzaleW: 116
};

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

function puntoOvale(a, semiRettaX, rX, rZ) {
  // Ovale da stadio: due lati lunghi rettilinei lungo X + due curve armoniche alle estremità.
  const ca = Math.cos(a), sa = Math.sin(a);
  const sgn = ca >= 0 ? 1 : -1;
  const blend = Math.pow(Math.abs(ca), 0.78);
  return [
    sgn * (semiRettaX * blend + rX * Math.abs(ca)),
    rZ * sa
  ];
}

export function creaStadio75(THREE, opz = {}) {
  const cx = opz.cx ?? MISURE_STADIO75.cx;
  const cz = opz.cz ?? MISURE_STADIO75.cz;
  const bassa = !!opz.bassa;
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

  const addCyl = (dest, rt, rb, h, seg, x, y, z, hex) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    g.translate(x, y, z);
    dest.push(colora(g, hex));
  };

  // Crea un anello estruso (muro, gradone o copertura) lungo l'ovale dello stadio.
  const addAnelloOvale = (dest, nSeg, srIn, rxIn, rzIn, srOut, rxOut, rzOut, yBot, yTopIn, yTopOut, hexFn) => {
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
      const a = (i / nSeg) * Math.PI * 2;
      pIn.push(puntoOvale(a, srIn, rxIn, rzIn));
      pOut.push(puntoOvale(a, srOut, rxOut, rzOut));
    }
    for (let i = 0; i < nSeg; i++) {
      const j = (i + 1) % nSeg;
      const [ix0, iz0] = pIn[i], [ix1, iz1] = pIn[j];
      const [ox0, oz0] = pOut[i], [ox1, oz1] = pOut[j];
      const hexTop = typeof hexFn === 'function' ? hexFn(i, nSeg, 'top') : hexFn;
      const hexSide = typeof hexFn === 'function' ? hexFn(i, nSeg, 'side') : hexFn;
      // Faccia superiore
      pushQuad(
        [cx + ix0, yTopIn, cz + iz0],
        [cx + ox0, yTopOut, cz + oz0],
        [cx + ox1, yTopOut, cz + oz1],
        [cx + ix1, yTopIn, cz + iz1],
        hexTop
      );
      if (yBot != null && yTopIn > yBot + 0.01) {
        // Parete interna (verso il campo)
        pushQuad(
          [cx + ix0, yBot, cz + iz0],
          [cx + ix1, yBot, cz + iz1],
          [cx + ix1, yTopIn, cz + iz1],
          [cx + ix0, yTopIn, cz + iz0],
          hexSide
        );
      }
      if (yBot != null && yTopOut > yBot + 0.01) {
        // Parete esterna
        pushQuad(
          [cx + ox1, yBot, cz + oz1],
          [cx + ox0, yBot, cz + oz0],
          [cx + ox0, yTopOut, cz + oz0],
          [cx + ox1, yTopOut, cz + oz1],
          hexSide
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    dest.push(g);
  };

  const struttura = [];
  const campo = [];
  const luciNotte = [];

  // 1. Piazzale pedonale tutto attorno allo stadio (158 × 116 m)
  addBox(struttura, MISURE_STADIO75.piazzaleL, 0.14, MISURE_STADIO75.piazzaleW, cx, 0.09, cz, 0xd9d3c5);
  // Cordolo perimetrale del piazzale
  addBox(struttura, MISURE_STADIO75.piazzaleL + 0.4, 0.18, 0.35, cx, 0.11, cz - MISURE_STADIO75.piazzaleW / 2, 0xc4bdb0);
  addBox(struttura, MISURE_STADIO75.piazzaleL + 0.4, 0.18, 0.35, cx, 0.11, cz + MISURE_STADIO75.piazzaleW / 2, 0xc4bdb0);

  // 2. Campo regolamentare 105 × 68 m + fascia di rispetto 4,5 m (114 × 77 m)
  addBox(campo, 115, 0.10, 78, cx, 0.14, cz, 0x6f8f68); // fascia di rispetto esterna
  const nStrisce = 10;
  const wStriscia = MISURE_STADIO75.campoL / nStrisce;
  for (let i = 0; i < nStrisce; i++) {
    const sx = cx - MISURE_STADIO75.campoL / 2 + (i + 0.5) * wStriscia;
    addBox(campo, wStriscia + 0.02, 0.12, MISURE_STADIO75.campoW, sx, 0.16, cz, i % 2 === 0 ? 0x52a346 : 0x60b352);
  }

  // Linee regolamentari bianche (y = 0.23)
  const yL = 0.23, lw = 0.22;
  const hCL = MISURE_STADIO75.campoL / 2, hCW = MISURE_STADIO75.campoW / 2;
  addBox(campo, MISURE_STADIO75.campoL, 0.02, lw, cx, yL, cz - hCW, 0xf7f7f4);
  addBox(campo, MISURE_STADIO75.campoL, 0.02, lw, cx, yL, cz + hCW, 0xf7f7f4);
  addBox(campo, lw, 0.02, MISURE_STADIO75.campoW, cx - hCL, yL, cz, 0xf7f7f4);
  addBox(campo, lw, 0.02, MISURE_STADIO75.campoW, cx + hCL, yL, cz, 0xf7f7f4);
  addBox(campo, lw, 0.02, MISURE_STADIO75.campoW, cx, yL, cz, 0xf7f7f4); // metà campo
  // Cerchio di centrocampo (r = 9.15 m)
  const cerchio = new THREE.RingGeometry(9.02, 9.26, 28).rotateX(-Math.PI / 2);
  cerchio.translate(cx, yL + 0.01, cz);
  campo.push(colora(cerchio, 0xf7f7f4));
  // Aree di rigore (16.5 × 40.32 m) e aree di porta (5.5 × 18.32 m)
  for (const s of [-1, 1]) {
    const xLine = cx + s * hCL;
    const xRig = xLine - s * 16.5;
    addBox(campo, lw, 0.02, 40.32, xRig, yL, cz, 0xf7f7f4);
    addBox(campo, 16.5, 0.02, lw, xLine - s * 8.25, yL, cz - 20.16, 0xf7f7f4);
    addBox(campo, 16.5, 0.02, lw, xLine - s * 8.25, yL, cz + 20.16, 0xf7f7f4);
    const xPor = xLine - s * 5.5;
    addBox(campo, lw, 0.02, 18.32, xPor, yL, cz, 0xf7f7f4);
    addBox(campo, 5.5, 0.02, lw, xLine - s * 2.75, yL, cz - 9.16, 0xf7f7f4);
    addBox(campo, 5.5, 0.02, lw, xLine - s * 2.75, yL, cz + 9.16, 0xf7f7f4);
    // Porte regolamentari (7.32 × 2.44 m, profondità 2.1 m)
    const xG = xLine + s * 0.1;
    addBox(struttura, 0.14, 2.44, 0.14, xG, 1.44, cz - 3.66, 0xf6f7f9);
    addBox(struttura, 0.14, 2.44, 0.14, xG, 1.44, cz + 3.66, 0xf6f7f9);
    addBox(struttura, 0.14, 0.14, 7.46, xG, 2.66, cz, 0xf6f7f9);
    // Sostegni rete posteriore
    addBox(struttura, 2.0, 0.08, 0.08, xG + s * 1.0, 2.55, cz - 3.66, 0xd8dee4);
    addBox(struttura, 2.0, 0.08, 0.08, xG + s * 1.0, 2.55, cz + 3.66, 0xd8dee4);
    addBox(struttura, 0.08, 2.40, 7.32, xG + s * 2.0, 1.42, cz, 0xe8edf0);
  }

  // 3. Anello di tribune ovale continuo: 12 gradoni (0,85 m prof × 0,42 m alzata),
  //    parapetto bordo campo h=1,75 m, galleria superiore e parete esterna fino a 11,4 m.
  const nSeg = bassa ? 28 : 40;
  const srBase = 23.0;
  const rxBase = 34.5; // semi-lunghezza interna = 23 + 34.5 = 57.5 m (115 m > campo 105 + fasce)
  const rzBase = 38.5; // semi-larghezza interna = 38.5 m (77 m > campo 68 + fasce)

  // Zoccolo / parapetto bordo campo
  addAnelloOvale(struttura, nSeg, srBase, rxBase, rzBase, srBase + 0.5, rxBase + 1.2, rzBase + 1.2, 0.16, 1.75, 1.75, 0xcbd2d8);

  // 12 gradoni a scalinata (in 6 blocchi da 2 file per leggerezza geometrica, stessa pendenza 0,42/0,85)
  const passiGradoni = bassa ? 4 : 6;
  const stepProf = (MISURE_STADIO75.gradoni * MISURE_STADIO75.profGradone) / passiGradoni; // ~1.70 m
  const stepAlz = (MISURE_STADIO75.gradoni * MISURE_STADIO75.alzataGradone) / passiGradoni; // ~0.84 m
  for (let g = 0; g < passiGradoni; g++) {
    const r0 = 1.2 + g * stepProf;
    const r1 = r0 + stepProf;
    const y0 = 1.75 + g * stepAlz;
    const y1 = y0 + stepAlz;
    addAnelloOvale(
      struttura, nSeg,
      srBase + r0 * 0.25, rxBase + r0, rzBase + r0,
      srBase + r1 * 0.25, rxBase + r1, rzBase + r1,
      g === 0 ? 0.16 : y0 - 0.1,
      y1, y1,
      (idx, n, faccia) => {
        if (faccia === 'side') return 0xbfc6cc;
        // Settori colorati blu/rosso/chiaro come nei riferimenti
        const settore = Math.floor((idx / n) * 8);
        if (g === passiGradoni - 1) return 0xd4dae0; // camminamento superiore
        return settore % 2 === 0 ? (g % 2 === 0 ? 0x5682b8 : 0x6a96ca) : (g % 2 === 0 ? 0xc45e5e : 0xd47474);
      }
    );
  }

  // Facciata esterna dell'anello (parete continua alta 11,4 m con fascia vetrata superiore)
  const rWallIn = 1.2 + MISURE_STADIO75.gradoni * MISURE_STADIO75.profGradone; // ~11.4 m
  const rWallOut = rWallIn + 2.4; // semi-asse esterno ~72.8 × 52.3 m -> 145.6 × 104.6 m
  addAnelloOvale(struttura, nSeg, srBase + rWallIn * 0.25, rxBase + rWallIn, rzBase + rWallIn,
    srBase + rWallOut * 0.25, rxBase + rWallOut, rzBase + rWallOut, 0.16, 11.4, 11.4,
    (_i, _n, f) => f === 'top' ? 0xd9dfe5 : 0xe4e7eb);

  // Fascia architettonica vetrata/concourse a metà altezza sulla facciata esterna
  addAnelloOvale(struttura, nSeg, srBase + rWallOut * 0.25, rxBase + rWallOut + 0.05, rzBase + rWallOut + 0.05,
    srBase + rWallOut * 0.25, rxBase + rWallOut + 0.18, rzBase + rWallOut + 0.18, 6.2, 8.6, 8.6, 0x566c7e);

  // Striscia luminosa calda notturna sulla galleria esterna dello stadio
  addAnelloOvale(luciNotte, nSeg, srBase + rWallOut * 0.25, rxBase + rWallOut + 0.19, rzBase + rWallOut + 0.19,
    srBase + rWallOut * 0.25, rxBase + rWallOut + 0.24, rzBase + rWallOut + 0.24, 6.6, 8.2, 8.2, 0xffd584);

  // Costole strutturali esterne attorno all'anello
  const nCostole = bassa ? 16 : 28;
  for (let i = 0; i < nCostole; i++) {
    const a = (i / nCostole) * Math.PI * 2;
    const [px, pz] = puntoOvale(a, srBase + rWallOut * 0.25, rxBase + rWallOut + 0.35, rzBase + rWallOut + 0.35);
    addBox(struttura, 0.75, 11.8, 0.75, cx + px, 6.0, cz + pz, 0xc9d0d6, 0, -a, 0);
  }

  // 4. Copertura bianca continua sopra tutte le tribune (anello a sbalzo bianco + lucernario interno)
  const rRoofIn = 1.6;
  const rRoofMid = rWallIn * 0.58;
  const rRoofOut = rWallOut + 1.4;
  // Fascia interna traslucida/azzurra chiara (lucernario)
  addAnelloOvale(struttura, nSeg,
    srBase + rRoofIn * 0.25, rxBase + rRoofIn, rzBase + rRoofIn,
    srBase + rRoofMid * 0.25, rxBase + rRoofMid, rzBase + rRoofMid,
    12.55, 13.05, 12.85, 0xc8dce8);
  // Fascia esterna bianca opaca
  addAnelloOvale(struttura, nSeg,
    srBase + rRoofMid * 0.25, rxBase + rRoofMid, rzBase + rRoofMid,
    srBase + rRoofOut * 0.25, rxBase + rRoofOut, rzBase + rRoofOut,
    11.4, 12.85, 11.85, 0xf3f6f8);

  // 5. Quattro torri faro agli angoli (altezza 34 m) + batterie fari emissive di notte
  const hTorre = MISURE_STADIO75.altezzaTorri;
  const posTorri = [
    [-58, -43], [58, -43], [-58, 43], [58, 43]
  ];
  const centriFari = [];
  for (const [ox, oz] of posTorri) {
    const tx = cx + ox, tz = cz + oz;
    const angVersoCampo = Math.atan2(-ox, -oz);
    // Basamento in calcestruzzo
    addBox(struttura, 2.4, 2.4, 2.4, tx, 1.35, tz, 0xb8c0c8);
    // Pilone rastremato in acciaio alto 34 m
    addCyl(struttura, 0.55, 1.05, hTorre - 2.0, 6, tx, 2.2 + (hTorre - 2.0) * 0.5, tz, 0x8a949e);
    // Telaio portafari inclinato verso il campo in cima alla torre
    const yHead = hTorre + 0.5;
    addBox(struttura, 7.6, 3.0, 0.55, tx, yHead, tz, 0x4c545c, 0.28, angVersoCampo, 0);
    // Pannelli fari spenti (di giorno grigio chiaro)
    const dirX = Math.sin(angVersoCampo), dirZ = Math.cos(angVersoCampo);
    addBox(struttura, 6.8, 2.4, 0.20, tx + dirX * 0.34, yHead - 0.05, tz + dirZ * 0.34, 0xd8dfe6, 0.28, angVersoCampo, 0);
    // Pannelli fari ACCESI (visibili solo di notte, emissivi bianco caldo)
    addBox(luciNotte, 6.9, 2.5, 0.26, tx + dirX * 0.42, yHead - 0.06, tz + dirZ * 0.42, 0xfff8e2, 0.28, angVersoCampo, 0);
    centriFari.push([tx + dirX * 0.9, yHead, tz + dirZ * 0.9]);
  }

  // 6. Ingresso sud con bandiere e pensilina fermata bus davanti allo stadio
  const zSudPiazza = cz + MISURE_STADIO75.piazzaleW / 2 - 2.5;
  const colBandiere = [0xd94848, 0x3b72b8, 0xf2f4f7, 0xe8b648, 0x489c62, 0xd94848];
  for (let i = 0; i < 6; i++) {
    const fx = cx - 15 + i * 6;
    addCyl(struttura, 0.06, 0.08, 6.5, 5, fx, 3.4, zSudPiazza, 0x9aa4ae);
    addBox(struttura, 1.35, 0.78, 0.06, fx + 0.72, 6.1, zSudPiazza, colBandiere[i]);
  }
  // Pensilina fermata bus sul bordo sud del piazzale
  const bxBus = cx - 34, bzBus = cz + MISURE_STADIO75.piazzaleW / 2 + 1.2;
  addBox(struttura, 6.2, 0.16, 2.2, bxBus, 2.85, bzBus, 0x46525e);
  addBox(struttura, 6.0, 2.6, 0.08, bxBus, 1.45, bzBus - 0.95, 0x8bb6c8);
  for (const sx of [-2.8, 2.8]) addBox(struttura, 0.14, 2.75, 0.14, bxBus + sx, 1.45, bzBus - 0.95, 0x46525e);
  addBox(struttura, 2.4, 0.45, 0.48, bxBus, 0.42, bzBus - 0.55, 0xb88b58);

  // 7. Parcheggio alberato a pettine a sud dello stadio (x in 248..330, z in -92..-64, 0 conflitti con case/strade)
  const px0 = 248, px1 = 330, pz0 = -92, pz1 = -64;
  const pW = px1 - px0, pD = pz1 - pz0, pCx = (px0 + px1) / 2, pCz = (pz0 + pz1) / 2;
  addBox(struttura, pW, 0.10, pD, pCx, 0.11, pCz, 0x585d64); // asfalto parcheggio
  // Aiuole alberate perimetrali e divisorie a pettine
  addBox(struttura, pW, 0.20, 1.4, pCx, 0.16, pz0 + 0.7, 0x6f9e59);
  addBox(struttura, pW, 0.20, 1.4, pCx, 0.16, pz1 - 0.7, 0x6f9e59);
  addBox(struttura, pW - 8, 0.20, 1.6, pCx, 0.16, pCz, 0x6f9e59);
  // Alberelli nelle aiuole del parcheggio
  for (let ax = px0 + 6; ax <= px1 - 6; ax += 12) {
    for (const az of [pz0 + 0.7, pCz, pz1 - 0.7]) {
      addCyl(struttura, 0.16, 0.22, 1.8, 5, ax, 1.15, az, 0x7b5b3e);
      const chioma = new THREE.IcosahedronGeometry(1.55, 0);
      chioma.scale(1, 1.15, 1);
      chioma.translate(ax, 3.1, az);
      struttura.push(colora(chioma, 0x6ea847));
    }
  }
  // Raccordo asfaltato parcheggio → piazzale stadio + stalli a pettine (2 file × 22 posti)
  addBox(struttura, 8.0, 0.10, 4.0, pCx - 16, 0.11, pz0 - 1.5, 0x585d64);
  const autoStadio = [];
  const coloriAutoSt = [0xd65a4a, 0x4f7ea8, 0xe2be62, 0x6ea06a, 0x7d8590, 0xe8e6df, 0x3b4858, 0xc48b9f];
  let idxSt = 0;
  for (const [zFila, rotA] of [[pz0 + 4.3, 0], [pCz - 3.6, Math.PI], [pCz + 3.6, 0], [pz1 - 4.3, Math.PI]]) {
    for (let sx = px0 + 5.5; sx <= px1 - 5.5; sx += 2.75) {
      // Strisce bianche stallo
      addBox(struttura, 0.10, 0.02, 4.8, sx - 1.375, 0.17, zFila, 0xf2f2ec);
      // Popola ~55% degli stalli in modo deterministico
      if ((idxSt * 7 + 3) % 11 < 6) {
        autoStadio.push({
          x: sx, z: zFila, y: 0.16, rot: rotA,
          colore: coloriAutoSt[idxSt % coloriAutoSt.length],
          lotto: -1, stadio75: true
        });
      }
      idxSt++;
    }
  }

  // Assemblaggio in sole 2 mesh diurne + 2 mesh notturne (nascoste di giorno)
  const gruppo = new THREE.Group();
  gruppo.name = 'Stadio 75 · complesso';
  gruppo.userData.cittaNuova = 1;

  const matStruttura = new THREE.MeshStandardMaterial({
    name: 'stadio75-struttura', vertexColors: true, roughness: 0.86, metalness: 0.06, flatShading: true
  });
  matStruttura.userData.noPastello = true;
  const meshStruttura = new THREE.Mesh(unisciVC(THREE, struttura), matStruttura);
  meshStruttura.name = 'Stadio 75 · struttura';
  meshStruttura.castShadow = !bassa;
  meshStruttura.receiveShadow = true;
  meshStruttura.userData.cittaNuova = 1;
  gruppo.add(meshStruttura);

  const matCampo = new THREE.MeshStandardMaterial({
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

  // Alone morbido additivo sui 4 fari (1 sola Mesh/Points senza luci dinamiche)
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
  const geoAlone = new THREE.PlaneGeometry(16, 16);
  const aloni = new THREE.InstancedMesh(geoAlone, matAlone, centriFari.length * 2);
  aloni.name = 'Stadio 75 · aloni fari';
  aloni.visible = false;
  aloni.castShadow = false;
  aloni.receiveShadow = false;
  aloni.userData.luceNotte = true;
  aloni.userData.cittaNuova = 1;
  const dAl = new THREE.Object3D();
  centriFari.forEach(([fx, fy, fz], i) => {
    // Piano orizzontale (visibile dall'alto) + piano inclinato verso il centro città
    dAl.position.set(fx, fy, fz);
    dAl.rotation.set(-Math.PI / 2, 0, 0);
    dAl.updateMatrix();
    aloni.setMatrixAt(i * 2, dAl.matrix);
    dAl.rotation.set(0, Math.atan2(-fx, -fz), 0);
    dAl.updateMatrix();
    aloni.setMatrixAt(i * 2 + 1, dAl.matrix);
  });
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

  return {
    gruppo,
    misure: MISURE_STADIO75,
    cx, cz,
    autoParcheggiate: autoStadio,
    aggiornaNotte,
    disegni: 2,
    triangoli: Math.round(triangoli),
    obb: { cx, cz, w: MISURE_STADIO75.improntaL, d: MISURE_STADIO75.improntaW, h: MISURE_STADIO75.altezzaCopertura }
  };
}
