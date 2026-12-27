// Compito 76: negozi al piano terra delle 5 aziende del laboratorio PPI in City Lab 2.
// Royal Parfums SA, Sapori di Casa, SpaceOffice, Sportime, StreetWear SA.
// 4 draw call totali (+4 <= budget +5): facciate, prodotti 3D in vetrina, vetri trasparenti, luci/neon notturni.
// Piano terra allineato al marciapiede (y = 0.18 m), sporgenza contenuta dentro il lotto (0 sovrapposizioni marciapiede/strada).

import { soloVicini94 } from './vicino94.js';
import { TEMI_93, temaPerTipo93, prodotti93 } from './negozi93.js';

export const CHIAVI_LAB76 = [
  'royal parfums sa',
  'sapori di casa',
  'spaceoffice',
  'sportime',
  'streetwear sa'
];

export const TEMI_LAB76 = {
  'royal parfums sa': {
    id: 'royal',
    colore: '#7a3b6a',
    secondario: '#d4af37',
    scuro: '#4f2345',
    testo: '#f2d379',
    tipoInterno: 'lab_royal',
    bandiera: false
  },
  'sapori di casa': {
    id: 'sapori',
    colore: '#c45c26',
    secondario: '#d8bc94',
    scuro: '#8f3f18',
    testo: '#4a2614',
    tipoInterno: 'lab_sapori',
    bandiera: false
  },
  'spaceoffice': {
    id: 'spaceoffice',
    colore: '#3d5a80',
    secondario: '#2a313a',
    scuro: '#253952',
    testo: '#ffffff',
    tipoInterno: 'lab_spaceoffice',
    bandiera: false
  },
  'sportime': {
    id: 'sportime',
    colore: '#1b7f4e',
    secondario: '#23282c',
    scuro: '#125937',
    testo: '#ffffff',
    tipoInterno: 'lab_sportime',
    bandiera: true
  },
  'streetwear sa': {
    id: 'streetwear',
    colore: '#2a2a2a',
    secondario: '#9a9da0',
    scuro: '#1b1c1f',
    testo: '#ffffff',
    tipoInterno: 'lab_streetwear',
    bandiera: true
  }
};

// Compito 76c: la vetrina non occupa più tutto il piano terra (fino a 13 m per 3,6 m di altezza, cioè
// schiacciata): al massimo 9,6 m, centrata, come le proporzioni delle schede Gemini (circa 2,2-2,6 : 1).
export const LARGHEZZA_MAX_LAB76 = 9.6;
export function larghezzaNegozio76(w) {
  return Math.min(w, LARGHEZZA_MAX_LAB76);
}

export function normNomeLab76(nome) {
  return String(nome ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function eAziendaLab76(nome) {
  return Object.prototype.hasOwnProperty.call(TEMI_LAB76, normNomeLab76(nome));
}

// Compito 94: tema di qualunque attività; le 5 del laboratorio tengono il loro, le altre usano negozi93.js con il colore di aziende.json.
export function temaNegozio94(lotto) {
  const k = normNomeLab76(lotto.nome);
  if (TEMI_LAB76[k]) return TEMI_LAB76[k];
  const t = temaPerTipo93(k, lotto.tipo);
  return { ...t, n93: true, colore: lotto.colore || t.colore, testo: lotto.fg || t.testo };
}

// Misure dell'insegna sulla fascia, uguali nelle due città (compito 76c).
export const INSEGNA_LAB76 = { quotaBandiera: 0.1, altezza: 0.72, larghezza: (w) => Math.min(larghezzaNegozio76(w) - 1.24, 9.4) };

// Riga dell'atlante delle insegne per una delle 5 aziende del laboratorio: usata da City Lab 2 e, dal compito 98, da City Lab 1.
export function disegnaInsegnaLab76(ctx, { lotto, kLab, temaLab, logoImg, y0, cellW, cellH, scalaS, misure = INSEGNA_LAB76 }) {
  // Compito 76c: riga dell'atlante divisa in due zone, mai stirate.
  // Zona bandiera [0, fW): logo da solo, pannello della bandiera nella stessa proporzione.
  // Zona insegna [fW, cellW): logo e nome disegnati compressi di k in orizzontale, perché il pannello
  // sulla fascia (largo fino a 9,4 m, alto 0,72 m) li stira di 1/k: sulla facciata tornano diritti.
  const fW = Math.round(cellW * misure.quotaBandiera);
  const wPan = misure.larghezza(lotto.w), hPan = misure.altezza;
  const k = ((cellW - fW) / cellH) / (wPan / hPan);
  const bg = kLab === "sapori di casa" ? "#d8bc94" : temaLab.colore;
  ctx.fillStyle = bg;
  ctx.fillRect(0, y0, cellW, cellH);
  // Cornice in coordinate vere: barre orizzontali alte t, verticali larghe t·k (dopo lo stiro diventano t).
  const cornice = (col, off, t) => {
    ctx.fillStyle = col;
    const x0 = fW + off * k, x1 = cellW - off * k;
    ctx.fillRect(x0, y0 + off, x1 - x0, t);
    ctx.fillRect(x0, y0 + cellH - off - t, x1 - x0, t);
    ctx.fillRect(x0, y0 + off, t * k, cellH - 2 * off);
    ctx.fillRect(x1 - t * k, y0 + off, t * k, cellH - 2 * off);
  };
  const s = scalaS;
  if (kLab === "royal parfums sa") {
    cornice("#d4af37", 4 * s, Math.max(2, Math.round(4 * s)));
    cornice("#d4af37", 11 * s, Math.max(1, Math.round(1.5 * s)));
  } else if (kLab === "sapori di casa") {
    cornice("#c45c26", 3 * s, Math.max(2, Math.round(6 * s)));
  } else if (kLab === "streetwear sa") {
    const t = Math.max(2, Math.round(5 * s));
    ctx.fillStyle = "#b366ff";
    ctx.fillRect(fW, y0, cellW - fW, t);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(fW, y0 + cellH - t, cellW - fW, t);
  } else {
    cornice(kLab === "sportime" ? "#125937" : "rgba(255,255,255,0.45)", 3 * s, Math.max(2, Math.round(4 * s)));
  }
  const sig = { "royal parfums sa": "RP", "sapori di casa": "SC", "spaceoffice": "SO", "sportime": "ST", "streetwear sa": "SW" }[kLab] || "PPI";
  const fontSig = (px) => "700 " + Math.round(px) + (kLab === "royal parfums sa" ? "px Georgia,serif" : "px sans-serif");
  const logoOk = !!(logoImg && ctx.drawImage && (logoImg.naturalWidth || logoImg.width));
  const rLogo = logoOk ? (logoImg.naturalWidth || logoImg.width) / Math.max(1, logoImg.naturalHeight || logoImg.height) : 1;
  // Bandiera: logo intero, centrato, con le sue proporzioni.
  {
    const lato = Math.min(fW, cellH) * 0.84;
    const lw = rLogo >= 1 ? lato : lato * rLogo, lh = rLogo >= 1 ? lato / rLogo : lato;
    if (logoOk) ctx.drawImage(logoImg, (fW - lw) * 0.5, y0 + (cellH - lh) * 0.5, lw, lh);
    else {
      ctx.fillStyle = temaLab.testo;
      ctx.font = fontSig(30 * s);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sig, fW * 0.5, y0 + cellH * 0.52);
    }
  }
  // Insegna: gruppo logo + nome centrato, in coordinate "diritte" larghe VW.
  const VW = (cellW - fW) / k;
  const titolo = kLab === "sportime" ? "SPORTIME" : (lotto.insegna || lotto.nome);
  const fs = Math.round(cellH * 0.6);
  ctx.save();
  ctx.translate(fW, y0);
  ctx.scale(k, 1);
  ctx.font = (kLab === "sportime" ? "italic 800 " : "700 ") + fs + (kLab === "royal parfums sa" ? "px Georgia,serif" : "px sans-serif");
  const misura = ctx.measureText ? ctx.measureText(titolo) : null;
  const tw = Math.min(VW * 0.7, misura && misura.width > 0 ? misura.width : titolo.length * fs * 0.56);
  const lh = cellH * 0.86, lw = logoOk ? Math.min(lh * rLogo, lh * 2.4) : 0;
  const lhv = logoOk ? lw / rLogo : 0;
  const gap = logoOk ? fs * 0.45 : 0;
  const x0 = (VW - (lw + gap + tw)) * 0.5;
  if (logoOk) ctx.drawImage(logoImg, x0, (cellH - lhv) * 0.5, lw, lhv);
  ctx.fillStyle = temaLab.testo;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(titolo, x0 + lw + gap, cellH * 0.53, tw);
  ctx.restore();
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
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function puntoInAltroEdificio(wx, wz, nomeSelf, edifici) {
  for (const e of edifici || []) {
    if (!e || e.tipo === 'esclusa14' || (e.nome && normNomeLab76(e.nome) === nomeSelf)) continue;
    const dx = wx - e.cx, dz = wz - e.cz;
    const lx = dx * e.cs - dz * e.sn;
    const lz = dx * e.sn + dz * e.cs;
    if (Math.abs(lx) <= (e.hw || e.w * 0.5) + 0.15 && Math.abs(lz) <= (e.hd || e.d * 0.5) + 0.15) return true;
  }
  return false;
}

export function calcolaBandiereLab76(lotti, edifici) {
  const out = new Map();
  for (const l of lotti || []) {
    const k = normNomeLab76(l.nome);
    const tema = TEMI_LAB76[k];
    if (!tema || !tema.bandiera) continue;
    const cs = Math.cos(l.rot || 0), sn = Math.sin(l.rot || 0);
    const toW = (lx, lz) => [l.x + cs * lx + sn * lz, l.z - sn * lx + cs * lz];
    // Compito 76c: bandiera a bandiera (perpendicolare alla facciata) sull'angolo alto della vetrina, come nelle
    // schede Gemini; la vetrina è più stretta del palazzo, quindi resta sempre sulla facciata del negozio.
    const ws = larghezzaNegozio76(l.w);
    out.set(k, { modo: 'avanti', lato: 1, lx: ws * 0.5 - 0.16, ly: 3.16, lz: l.d * 0.5 + 0.72, w: 0.62, h: 0.58 });
  }
  return out;
}

export function creaNegozi76(THREE, opts = {}) {
  const { lotti = [], edifici = [], bassa = false, accIniz = 0 } = opts;
  const bandiereMap = opts.bandiere || calcolaBandiereLab76(lotti, edifici);
  const Y0 = 0.18; // quota marciapiede (0.18 m), mai sprofondato
  const H_NEGOZIO = 3.44; // top a 3.62 m, raccordato al 1° piano

  const geosFac = [];
  const geosProd = [];
  const geosVetri = [];
  const geosLuci = [];
  const negozi = [];
  const tmpCol = new THREE.Color();
  const matLocal = new THREE.Matrix4();
  const matPart = new THREE.Matrix4();
  const quatPart = new THREE.Quaternion();
  const eulPart = new THREE.Euler();
  const posPart = new THREE.Vector3();
  const sclPart = new THREE.Vector3(1, 1, 1);

  const pushGeo = (dest, geo, colHex, Mshop, lx, ly, lz, rx = 0, ry = 0, rz = 0) => {
    const g = toNonIdx(geo);
    geo.dispose();
    eulPart.set(rx, ry, rz);
    quatPart.setFromEuler(eulPart);
    posPart.set(lx, ly, lz);
    matPart.compose(posPart, quatPart, sclPart);
    matLocal.multiplyMatrices(Mshop, matPart);
    g.applyMatrix4(matLocal);
    tmpCol.set(colHex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = tmpCol.r;
      arr[i * 3 + 1] = tmpCol.g;
      arr[i * 3 + 2] = tmpCol.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    dest.push(g);
  };

  const addBox = (dest, Mshop, w, h, d, colHex, lx, ly, lz, rx = 0, ry = 0, rz = 0) => {
    pushGeo(dest, new THREE.BoxGeometry(w, h, d), colHex, Mshop, lx, ly, lz, rx, ry, rz);
  };

  const addCyl = (dest, Mshop, rt, rb, h, seg, colHex, lx, ly, lz, rx = 0, ry = 0, rz = 0) => {
    pushGeo(dest, new THREE.CylinderGeometry(rt, rb, h, seg), colHex, Mshop, lx, ly, lz, rx, ry, rz);
  };

  const addSph = (dest, Mshop, r, colHex, lx, ly, lz) => {
    pushGeo(dest, new THREE.IcosahedronGeometry(r, 1), colHex, Mshop, lx, ly, lz);
  };

  // Costruisce una cornice architettonica base comune (pilastri, zoccolo, porta centrale a vetri, vetrine laterali, fascia insegna)
  // e poi aggiunge gli elementi caratteristici e i prodotti 3D del catalogo per ciascuno dei 5 negozi.
  // Compito 94: vertici di ogni negozio dentro le mesh unite, per disegnare i dettagli solo da vicino.
  const elenchi94 = { facciate: geosFac, prodotti: geosProd, vetri: geosVetri, luci: geosLuci }, fatti94 = {}, tratti94 = { facciate: [], prodotti: [], vetri: [], luci: [] };
  const segna94 = (lotto) => {
    for (const k in elenchi94) {
      const f = fatti94[k] ||= { i: 0, v: 0 }, da = f.v;
      for (; f.i < elenchi94[k].length; f.i++) f.v += elenchi94[k][f.i].attributes.position.count;
      if (lotto && f.v > da) tratti94[k].push({ x: lotto.x, z: lotto.z, da, n: f.v - da });
    }
  };
  for (const lotto of lotti) {
    const chiave = normNomeLab76(lotto.nome);
    const tema = temaNegozio94(lotto);
    const n93 = !!tema.n93;

    const w = larghezzaNegozio76(lotto.w);
    const d = lotto.d;
    const rot = lotto.rot || 0;
    const Mshop = new THREE.Matrix4().makeRotationY(rot);
    Mshop.setPosition(lotto.x, 0, lotto.z);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const toWorld = (lx, ly, lz) => ({
      x: lotto.x + cs * lx + sn * lz,
      y: ly,
      z: lotto.z - sn * lx + cs * lz
    });

    const zWall = d * 0.5;
    const zBay = zWall + 0.42;       // fronte vetrina (dentro il lotto: minMar >= 0.75 m)
    const zProd = zWall + 0.25;      // piano prodotti 3D (davanti a interni41 z+0.10, dietro vetro z+0.405)
    const zGlass = zWall + 0.405;    // lastra vetro trasparente
    const pilW = 0.54;               // pilastri d'angolo
    const midPilW = 0.30;            // montanti ai lati della porta centrale
    const doorW = 2.12;              // ingresso centrale a doppia anta a vetri (>= 1.8 m SIA 500)
    const doorHalf = doorW * 0.5;
    const midPilX = doorHalf + midPilW * 0.5;
    const winInner = doorHalf + midPilW;
    const winOuter = w * 0.5 - pilW;
    const winW = Math.max(1.8, winOuter - winInner);
    const winCxL = -(winInner + winOuter) * 0.5;
    const winCxR = +(winInner + winOuter) * 0.5;
    const yFascia0 = Y0 + 2.58;      // 2.76 m
    const yFascia1 = Y0 + H_NEGOZIO; // 3.62 m
    const hFascia = yFascia1 - yFascia0; // 0.86 m
    const yDoorTop = yFascia0 - 0.04;

    const prodotti = [];
    const regProd = (nome, lx, ly, lz) => {
      prodotti.push({ nome, ...toWorld(lx, ly, lz) });
    };

    // --- 1. STRUTTURA FACCIATA SPECIFICA PER NEGOZIO ---
    const colPil = chiave === 'streetwear sa' ? '#9a9da0' : tema.colore;
    const colFascia = tema.colore;
    const colCornice = n93 ? tema.cornice : chiave === 'royal parfums sa' ? '#632c55'
      : chiave === 'sapori di casa' ? '#c45c26'
      : chiave === 'spaceoffice' ? '#d8dde3'
      : chiave === 'sportime' ? '#23282c'
      : '#9a9da0';
    const ySill = n93 ? Y0 + tema.soglia : (chiave === 'spaceoffice' || chiave === 'streetwear sa') ? Y0 + 0.14 : Y0 + 0.42;
    const hWin = yFascia0 - ySill;
    const yWinMid = (ySill + yFascia0) * 0.5;

    // 4 pilastri verticali (sinistra, centro-sx, centro-dx, destra) appoggiati a Y0 = 0.18
    for (const sx of [-1, 1]) {
      // Pilastro d'angolo
      addBox(geosFac, Mshop, pilW, H_NEGOZIO, 0.44, colPil, sx * (w * 0.5 - pilW * 0.5), Y0 + H_NEGOZIO * 0.5, zWall + 0.22);
      // Pilastro ai lati dell'ingresso centrale
      const colMid = chiave === 'streetwear sa' ? '#24262a' : colPil;
      addBox(geosFac, Mshop, midPilW, yFascia0 - Y0, 0.42, colMid, sx * midPilX, (Y0 + yFascia0) * 0.5, zWall + 0.21);
      // Base/zoccolo sotto vetrina
      const colBase = n93 ? tema.base : chiave === 'sapori di casa' ? '#d8bc94'
        : chiave === 'spaceoffice' ? '#cfd4da'
        : chiave === 'sportime' ? '#23282c'
        : chiave === 'streetwear sa' ? '#8c9096'
        : '#6b325c';
      addBox(geosFac, Mshop, winW + 0.04, ySill - Y0, 0.42, colBase, sx * ((winInner + winOuter) * 0.5), (Y0 + ySill) * 0.5, zWall + 0.21);
      // Ripiano interno espositore vetrina (appoggiato sullo zoccolo)
      const colDeck = n93 ? tema.deck : chiave === 'streetwear sa' ? '#7a7e84'
        : chiave === 'sapori di casa' ? '#d8bc94'
        : chiave === 'royal parfums sa' ? '#efe4d0'
        : '#eceff2';
      addBox(geosFac, Mshop, winW - 0.04, 0.06, 0.30, colDeck, sx * ((winInner + winOuter) * 0.5), ySill + 0.03, zWall + 0.25);
    }

    // Soglia ingresso centrale a raso marciapiede (accessibile senza gradini)
    addBox(geosFac, Mshop, doorW + 0.06, 0.04, 0.44, '#c4c7cc', 0, Y0 + 0.02, zWall + 0.22);

    // Fascia superiore / architrave insegna (y = 2.76 .. 3.62) + cornicione superiore
    const fasciaW = chiave === 'streetwear sa' ? w - pilW * 2 : w + 0.04;
    addBox(geosFac, Mshop, fasciaW, hFascia, 0.44, colFascia, 0, yFascia0 + hFascia * 0.5, zWall + 0.22);
    // Cornicione di coronamento
    addBox(geosFac, Mshop, w + 0.14, 0.14, 0.50, colCornice, 0, yFascia1 + 0.05, zWall + 0.24);
    // Fascia di chiusura soffitto interno vetrina (evita fessure)
    addBox(geosFac, Mshop, w - 0.2, 0.08, 0.36, '#f4f2ec', 0, yFascia0 - 0.03, zWall + 0.22);

    // Porta centrale a doppia anta a vetri + telai + maniglie
    const colFrame = n93 ? tema.telaio : chiave === 'royal parfums sa' ? '#5e2952'
      : chiave === 'sapori di casa' ? '#c8a170'
      : '#23282e';
    const colManiglia = chiave === 'royal parfums sa' ? '#d4af37' : '#d2d7dc';
    // Traverso superiore porta + montante centrale tra le due ante + traversi base
    addBox(geosFac, Mshop, doorW, 0.09, 0.08, colFrame, 0, yDoorTop - 0.04, zGlass + 0.01);
    addBox(geosFac, Mshop, 0.08, yDoorTop - Y0 - 0.04, 0.08, colFrame, 0, (Y0 + 0.04 + yDoorTop) * 0.5, zGlass + 0.01);
    addBox(geosFac, Mshop, doorW, 0.14, 0.08, colFrame, 0, Y0 + 0.10, zGlass + 0.01);
    for (const sx of [-1, 1]) {
      // Montante esterno anta
      addBox(geosFac, Mshop, 0.07, yDoorTop - Y0 - 0.04, 0.08, colFrame, sx * (doorHalf - 0.035), (Y0 + 0.04 + yDoorTop) * 0.5, zGlass + 0.01);
      // Maniglia verticale doppia porta
      addBox(geosFac, Mshop, 0.03, 0.42, 0.07, colManiglia, sx * 0.11, Y0 + 1.12, zGlass + 0.05);
    }

    // Vetri trasparenti: vetrina sx, vetrina dx, porta centrale
    const colVetro = n93 ? tema.vetro : chiave === 'royal parfums sa' ? '#f6efe2'
      : chiave === 'sapori di casa' ? '#f7f1e6'
      : chiave === 'streetwear sa' ? '#d4dce6'
      : '#dcecf5';
    addBox(geosVetri, Mshop, winW - 0.06, hWin - 0.06, 0.02, colVetro, winCxL, yWinMid, zGlass);
    addBox(geosVetri, Mshop, winW - 0.06, hWin - 0.06, 0.02, colVetro, winCxR, yWinMid, zGlass);
    addBox(geosVetri, Mshop, doorW - 0.14, yDoorTop - Y0 - 0.24, 0.02, colVetro, 0, (Y0 + 0.18 + yDoorTop - 0.06) * 0.5, zGlass);

    // Barre luminose LED sul soffitto interno di entrambe le vetrine (accese solo di notte!)
    const colLuceCalda = n93 ? tema.luce : chiave === 'spaceoffice' ? '#e8f3ff'
      : chiave === 'streetwear sa' ? '#e5d4ff'
      : '#ffe2a8';
    addBox(geosLuci, Mshop, winW - 0.36, 0.05, 0.06, colLuceCalda, winCxL, yFascia0 - 0.09, zProd + 0.03);
    addBox(geosLuci, Mshop, winW - 0.36, 0.05, 0.06, colLuceCalda, winCxR, yFascia0 - 0.09, zProd + 0.03);
    addBox(geosLuci, Mshop, doorW - 0.40, 0.05, 0.06, colLuceCalda, 0, yFascia0 - 0.09, zProd + 0.02);

    // Compito 76c: vetrine divise in luci alte e strette come nelle schede Gemini (prima erano lastre di 4-5 m larghe
    // e 2,2 m alte). Montanti ogni ~1,7 m; Royal Parfums e Sapori di casa hanno anche il sopraluce orizzontale.
    {
      const colMontante = n93 ? tema.montante : chiave === 'royal parfums sa' ? '#d4af37'
        : chiave === 'sapori di casa' ? '#c8a170'
        : chiave === 'spaceoffice' ? '#2a313a'
        : chiave === 'sportime' ? '#23282c'
        : '#1d1f23';
      const spMont = chiave === 'royal parfums sa' ? 0.07 : 0.06;
      let nLuci = Math.max(2, Math.ceil(winW / 1.7));
      if (chiave === 'sportime' && nLuci % 2) nLuci += 1; // il montante centrale esiste già
      for (const cx of [winCxL, winCxR]) {
        for (let iM = 1; iM < nLuci; iM++) {
          if (chiave === 'sportime' && iM * 2 === nLuci) continue;
          const mx = cx - winW * 0.5 + (winW * iM) / nLuci;
          addBox(geosFac, Mshop, spMont, hWin, 0.07, colMontante, mx, yWinMid, zBay);
        }
        if (chiave === 'royal parfums sa' || chiave === 'sapori di casa') {
          addBox(geosFac, Mshop, winW, 0.06, 0.07, colMontante, cx, ySill + hWin * 0.78, zBay);
        }
      }
    }

    // --- 2. DETTAGLI ARCHITETTONICI & PRODOTTI 3D SPECIFICI ---
    if (chiave === 'royal parfums sa') {
      // Lesene scanalate, modanature oro, cornici finestre oro e 2 lanterne in ottone ai lati della porta
      for (const sx of [-1, 1]) {
        // Basi e capitelli dei pilastri con profilo oro
        addBox(geosFac, Mshop, pilW + 0.08, 0.24, 0.48, '#652c57', sx * (w * 0.5 - pilW * 0.5), Y0 + 0.12, zWall + 0.24);
        addBox(geosFac, Mshop, pilW + 0.08, 0.10, 0.48, '#d4af37', sx * (w * 0.5 - pilW * 0.5), yFascia0 - 0.05, zWall + 0.24);
        // Cornice oro attorno alle vetrine
        const cx = sx > 0 ? winCxR : winCxL;
        addBox(geosFac, Mshop, winW, 0.06, 0.06, '#d4af37', cx, ySill + 0.03, zBay);
        addBox(geosFac, Mshop, winW, 0.06, 0.06, '#d4af37', cx, yFascia0 - 0.03, zBay);
        addBox(geosFac, Mshop, 0.06, hWin, 0.06, '#d4af37', cx - winW * 0.5 + 0.03, yWinMid, zBay);
        addBox(geosFac, Mshop, 0.06, hWin, 0.06, '#d4af37', cx + winW * 0.5 - 0.03, yWinMid, zBay);
        // Specchiatura rilievo sullo zoccolo
        addBox(geosFac, Mshop, winW - 0.28, 0.22, 0.05, '#8a4679', cx, Y0 + 0.22, zBay + 0.01);
        // Lanterna a parete in ottone + globo luminoso notturno ai lati della porta
        const lxLan = sx * midPilX;
        addBox(geosFac, Mshop, 0.06, 0.06, 0.12, '#c9a227', lxLan, Y0 + 2.10, zBay + 0.05);
        addCyl(geosFac, Mshop, 0.04, 0.11, 0.08, 6, '#c9a227', lxLan, Y0 + 2.24, zBay + 0.09);
        addCyl(geosFac, Mshop, 0.09, 0.05, 0.06, 6, '#c9a227', lxLan, Y0 + 1.94, zBay + 0.09);
        addCyl(geosLuci, Mshop, 0.08, 0.07, 0.22, 6, '#ffe099', lxLan, Y0 + 2.09, zBay + 0.09);
      }
      // Filetti oro superiore e inferiore sulla fascia insegna
      addBox(geosFac, Mshop, w + 0.08, 0.05, 0.48, '#d4af37', 0, yFascia0 + 0.03, zWall + 0.24);
      addBox(geosFac, Mshop, w + 0.08, 0.05, 0.48, '#d4af37', 0, yFascia1 - 0.03, zWall + 0.24);

      // PRODOTTI 3D ROYAL PARFUMS: cubi espositori velluto prugna/blu + mensole illuminate + 14 flaconi profumo
      const flacColori = ['#f0c85a', '#f2a7be', '#e88b58', '#f7f3eb', '#2a2730', '#a9d6c2', '#c880d8'];
      let idxF = 0;
      for (const side of [-1, 1]) {
        const cx = side > 0 ? winCxR : winCxL;
        // 3 cubi espositori velluto con bordo oro + flacone protagonista sopra ciascuno
        const colCubo = side < 0 ? '#692d59' : '#263850';
        const altezzeCubi = [0.42, 0.56, 0.36];
        for (let i = 0; i < 3; i++) {
          const px = cx + (i - 1) * (winW * 0.28);
          const ch = altezzeCubi[i];
          addBox(geosProd, Mshop, 0.42, ch, 0.22, colCubo, px, ySill + 0.06 + ch * 0.5, zProd + 0.02);
          addBox(geosProd, Mshop, 0.44, 0.025, 0.24, '#d4af37', px, ySill + 0.06 + ch, zProd + 0.02);
          // Flacone profumo sul cubo
          const fy = ySill + 0.07 + ch;
          const fCol = flacColori[idxF++ % flacColori.length];
          addBox(geosProd, Mshop, 0.16, 0.22, 0.10, fCol, px, fy + 0.11, zProd + 0.02);
          addCyl(geosProd, Mshop, 0.045, 0.045, 0.07, 6, '#d4af37', px, fy + 0.255, zProd + 0.02);
          regProd('Flacone profumo su cubo', px, fy + 0.14, zProd + 0.02);
        }
        // Mensola illuminata alta con 4 flaconi di profumo
        const yMens = ySill + 1.24;
        addBox(geosProd, Mshop, winW * 0.78, 0.04, 0.18, '#e8d7b8', cx, yMens, zProd - 0.02);
        addBox(geosLuci, Mshop, winW * 0.72, 0.025, 0.04, '#ffdf9e', cx, yMens + 0.03, zProd - 0.07);
        for (let k = 0; k < 4; k++) {
          const px = cx + (k - 1.5) * (winW * 0.18);
          const fh = 0.18 + (k % 2) * 0.06;
          const fCol = flacColori[idxF++ % flacColori.length];
          addBox(geosProd, Mshop, 0.12, fh, 0.09, fCol, px, yMens + 0.02 + fh * 0.5, zProd - 0.01);
          addBox(geosProd, Mshop, 0.06, 0.05, 0.06, '#d4af37', px, yMens + 0.02 + fh + 0.025, zProd - 0.01);
          regProd('Flacone profumo su mensola', px, yMens + 0.12, zProd - 0.01);
        }
      }
    } else if (chiave === 'sapori di casa') {
      // Pannello fascia legno chiaro incorniciato da terracotta
      addBox(geosFac, Mshop, w - pilW * 2 - 0.16, hFascia - 0.18, 0.04, '#d8bc94', 0, yFascia0 + hFascia * 0.5, zBay + 0.01);
      // Tenda a righe terracotta #c45c26 e panna #f5ede0 (sporgenza 0.84 m < minMar 1.00 m, quota >= 2.60 m)
      const wTenda = w - pilW * 1.4;
      const nRighe = 11;
      const sw = wTenda / nRighe;
      for (let i = 0; i < nRighe; i++) {
        const sx = -wTenda * 0.5 + (i + 0.5) * sw;
        const colR = i % 2 === 0 ? '#c45c26' : '#f5ede0';
        addBox(geosFac, Mshop, sw - 0.01, 0.05, 0.72, colR, sx, yFascia0 - 0.02, zWall + 0.54, 0.34, 0, 0);
        // Mantovana frontale della tenda
        addBox(geosFac, Mshop, sw - 0.01, 0.16, 0.03, colR, sx, yFascia0 - 0.20, zWall + 0.86);
      }
      // 2 vasi in terracotta con alberelli d'ulivo ai lati dell'ingresso/pilastri (dentro il metro di fascia privata)
      for (const side of [-1, 1]) {
        const vx = side * (w * 0.5 - 0.28);
        const vz = zWall + 0.56;
        // Vaso terracotta + piantina piccola accanto
        addCyl(geosFac, Mshop, 0.19, 0.14, 0.36, 7, '#b85328', vx, Y0 + 0.18, vz);
        addCyl(geosFac, Mshop, 0.21, 0.19, 0.06, 7, '#c45c26', vx, Y0 + 0.35, vz);
        addCyl(geosFac, Mshop, 0.035, 0.045, 0.62, 5, '#6b4a30', vx, Y0 + 0.64, vz);
        addSph(geosFac, Mshop, 0.28, '#6e8a52', vx, Y0 + 1.08, vz);
        addSph(geosFac, Mshop, 0.20, '#819d63', vx - side * 0.12, Y0 + 1.22, vz + 0.04);
      }

      // PRODOTTI 3D SAPORI DI CASA:
      // Vetrina SX: banco frigo con panini, pizze e dolci (9 prodotti)
      const bxL = winCxL;
      const bwL = winW * 0.88;
      // Base legno + teca banco frigo
      addBox(geosProd, Mshop, bwL, 0.44, 0.26, '#cfa87a', bxL, ySill + 0.24, zProd);
      addBox(geosProd, Mshop, bwL, 0.04, 0.26, '#e5e7eb', bxL, ySill + 0.48, zProd);
      addBox(geosProd, Mshop, bwL - 0.08, 0.03, 0.20, '#c7cdd4', bxL, ySill + 0.82, zProd - 0.02);
      // 4 panini sul ripiano superiore del banco frigo
      for (let i = 0; i < 4; i++) {
        const px = bxL + (i - 1.5) * (bwL * 0.22);
        const py = ySill + 0.89;
        addBox(geosProd, Mshop, 0.34, 0.09, 0.14, '#d99e4e', px, py, zProd - 0.01);
        addBox(geosProd, Mshop, 0.32, 0.03, 0.13, '#4c9a3d', px, py + 0.03, zProd - 0.01);
        addBox(geosProd, Mshop, 0.30, 0.025, 0.12, '#c83a2b', px, py + 0.055, zProd - 0.01);
        regProd('Panino farcito', px, py + 0.03, zProd - 0.01);
      }
      // 3 pizze e 2 dolci sul ripiano inferiore del banco frigo
      for (let i = 0; i < 3; i++) {
        const px = bxL - bwL * 0.34 + i * (bwL * 0.21);
        const py = ySill + 0.53;
        addCyl(geosProd, Mshop, 0.18, 0.18, 0.04, 8, '#dfa44c', px, py, zProd + 0.02);
        addCyl(geosProd, Mshop, 0.15, 0.15, 0.02, 8, '#c93828', px, py + 0.025, zProd + 0.02);
        addCyl(geosProd, Mshop, 0.07, 0.07, 0.015, 6, '#f6f0dc', px, py + 0.035, zProd + 0.02);
        regProd('Pizza artigianale', px, py + 0.02, zProd + 0.02);
      }
      for (let i = 0; i < 2; i++) {
        const px = bxL + bwL * 0.24 + i * (bwL * 0.18);
        const py = ySill + 0.58;
        addCyl(geosProd, Mshop, 0.12, 0.13, 0.14, 7, i === 0 ? '#6e3f2d' : '#f5e4c8', px, py, zProd + 0.02);
        addCyl(geosProd, Mshop, 0.11, 0.11, 0.04, 7, i === 0 ? '#f7e9d4' : '#d64545', px, py + 0.08, zProd + 0.02);
        regProd('Dolce di pasticceria', px, py + 0.04, zProd + 0.02);
      }
      // Vetrina DX: scaffale in legno con bottiglie d'olio/vino e vasetti (8 prodotti)
      const bxR = winCxR;
      const bwR = winW * 0.84;
      addBox(geosProd, Mshop, 0.06, 1.56, 0.22, '#b98e5d', bxR - bwR * 0.48, ySill + 0.84, zProd - 0.02);
      addBox(geosProd, Mshop, 0.06, 1.56, 0.22, '#b98e5d', bxR + bwR * 0.48, ySill + 0.84, zProd - 0.02);
      for (let r = 0; r < 3; r++) {
        const sy = ySill + 0.42 + r * 0.48;
        addBox(geosProd, Mshop, bwR, 0.04, 0.22, '#c9a170', bxR, sy, zProd - 0.02);
        if (r < 2) {
          // Bottiglie
          const bCols = ['#2f5e2e', '#7b1f2e', '#c99326', '#456b2e'];
          for (let k = 0; k < 4; k++) {
            const px = bxR + (k - 1.5) * (bwR * 0.21);
            const colB = bCols[(r * 2 + k) % bCols.length];
            addCyl(geosProd, Mshop, 0.055, 0.06, 0.24, 6, colB, px, sy + 0.14, zProd - 0.01);
            addCyl(geosProd, Mshop, 0.022, 0.026, 0.09, 5, colB, px, sy + 0.29, zProd - 0.01);
            if (k % 2 === 0) regProd('Bottiglia gastronomia', px, sy + 0.18, zProd - 0.01);
          }
        } else {
          // Vasetti di conserve e miele
          const vCols = ['#c43d2b', '#e0a938', '#4f7a38', '#d97834'];
          for (let k = 0; k < 4; k++) {
            const px = bxR + (k - 1.5) * (bwR * 0.21);
            addCyl(geosProd, Mshop, 0.075, 0.075, 0.16, 6, vCols[k], px, sy + 0.10, zProd - 0.01);
            addCyl(geosProd, Mshop, 0.08, 0.08, 0.035, 6, '#e3d2b3', px, sy + 0.19, zProd - 0.01);
            regProd('Vasetto specialità', px, sy + 0.12, zProd - 0.01);
          }
        }
      }
    } else if (chiave === 'spaceoffice') {
      // Basi in pietra chiara sui pilastri + telai scuri grandi vetrate
      for (const sx of [-1, 1]) {
        addBox(geosFac, Mshop, pilW + 0.04, 0.44, 0.46, '#d5d9de', sx * (w * 0.5 - pilW * 0.5), Y0 + 0.22, zWall + 0.23);
        const cx = sx > 0 ? winCxR : winCxL;
        // Telaio scuro perimetrale + montante verticale leggero
        addBox(geosFac, Mshop, winW, 0.07, 0.07, '#2a313a', cx, ySill + 0.035, zBay);
        addBox(geosFac, Mshop, winW, 0.07, 0.07, '#2a313a', cx, yFascia0 - 0.035, zBay);
        addBox(geosFac, Mshop, 0.06, hWin, 0.07, '#2a313a', cx - winW * 0.5 + 0.03, yWinMid, zBay);
        addBox(geosFac, Mshop, 0.06, hWin, 0.07, '#2a313a', cx + winW * 0.5 - 0.03, yWinMid, zBay);
      }
      // Filetto bianco sotto fascia blu ardesia
      addBox(geosFac, Mshop, w + 0.06, 0.05, 0.47, '#eef1f5', 0, yFascia0 + 0.025, zWall + 0.235);

      // PRODOTTI 3D SPACEOFFICE:
      // Vetrina SX: scrivania moderna, sedia ergonomica, monitor, stampante, cassettiera (5 prodotti)
      const cxL = winCxL;
      const yDesk = ySill + 0.78;
      // Scrivania
      addBox(geosProd, Mshop, 1.72, 0.06, 0.26, '#f4f6f9', cxL - 0.18, yDesk, zProd);
      addBox(geosProd, Mshop, 0.06, 0.74, 0.24, '#8c96a2', cxL - 1.00, ySill + 0.41, zProd);
      addBox(geosProd, Mshop, 0.06, 0.74, 0.24, '#8c96a2', cxL + 0.64, ySill + 0.41, zProd);
      regProd('Scrivania ufficio', cxL - 0.18, yDesk, zProd);
      // Monitor su scrivania
      addBox(geosProd, Mshop, 0.44, 0.28, 0.04, '#262c34', cxL - 0.58, yDesk + 0.22, zProd - 0.02);
      addBox(geosProd, Mshop, 0.38, 0.22, 0.02, '#b9dcf5', cxL - 0.58, yDesk + 0.22, zProd + 0.01);
      addBox(geosProd, Mshop, 0.06, 0.10, 0.04, '#7a8490', cxL - 0.58, yDesk + 0.06, zProd - 0.02);
      regProd('Postazione PC monitor', cxL - 0.58, yDesk + 0.22, zProd);
      // Sedia ergonomica nera davanti/accanto alla scrivania
      addBox(geosProd, Mshop, 0.40, 0.06, 0.20, '#2a3038', cxL - 0.18, ySill + 0.46, zProd - 0.04);
      addBox(geosProd, Mshop, 0.38, 0.48, 0.06, '#2a3038', cxL - 0.18, ySill + 0.72, zProd - 0.10);
      addCyl(geosProd, Mshop, 0.03, 0.03, 0.38, 5, '#525b66', cxL - 0.18, ySill + 0.26, zProd - 0.04);
      addBox(geosProd, Mshop, 0.38, 0.04, 0.20, '#3a424c', cxL - 0.18, ySill + 0.07, zProd - 0.04);
      regProd('Sedia ergonomica', cxL - 0.18, ySill + 0.64, zProd - 0.04);
      // Stampante multifunzione sulla scrivania
      addBox(geosProd, Mshop, 0.42, 0.22, 0.22, '#343b44', cxL + 0.30, yDesk + 0.14, zProd);
      addBox(geosProd, Mshop, 0.26, 0.08, 0.04, '#eef2f6', cxL + 0.30, yDesk + 0.28, zProd - 0.05);
      regProd('Stampante ufficio', cxL + 0.30, yDesk + 0.16, zProd);
      // Cassettiera a destra della scrivania con piantina
      addBox(geosProd, Mshop, 0.52, 0.76, 0.24, '#e3e8ee', cxL + 1.06, ySill + 0.42, zProd);
      addBox(geosProd, Mshop, 0.44, 0.02, 0.03, '#8a95a3', cxL + 1.06, ySill + 0.60, zProd + 0.12);
      addBox(geosProd, Mshop, 0.44, 0.02, 0.03, '#8a95a3', cxL + 1.06, ySill + 0.38, zProd + 0.12);
      addCyl(geosProd, Mshop, 0.08, 0.06, 0.14, 6, '#f4f6f9', cxL + 1.06, ySill + 0.87, zProd);
      addSph(geosProd, Mshop, 0.12, '#4f8c54', cxL + 1.06, ySill + 1.00, zProd);
      regProd('Cassettiera ufficio', cxL + 1.06, ySill + 0.46, zProd);

      // Vetrina DX: 2 armadi ufficio + 6 gruppi di raccoglitori colorati + lavagna/distributore (6 prodotti)
      const cxR = winCxR;
      // Armadio libreria sinistro con raccoglitori
      addBox(geosProd, Mshop, 1.38, 1.72, 0.24, '#dfe5ec', cxR - 0.48, ySill + 0.90, zProd - 0.02);
      const raccCol = ['#3d5a80', '#253240', '#c46c3b', '#6d88a8', '#2f6e52', '#cfd7e0'];
      for (let r = 0; r < 3; r++) {
        const ry = ySill + 0.38 + r * 0.48;
        addBox(geosProd, Mshop, 1.28, 0.035, 0.22, '#9aa6b4', cxR - 0.48, ry, zProd);
        for (let k = 0; k < 6; k++) {
          const rx = cxR - 0.98 + k * 0.19;
          addBox(geosProd, Mshop, 0.09, 0.30, 0.18, raccCol[(r * 3 + k) % raccCol.length], rx, ry + 0.17, zProd + 0.01);
        }
        regProd('Raccoglitori ufficio', cxR - 0.48, ry + 0.18, zProd + 0.01);
      }
      // Armadio archivio chiuso a destra
      addBox(geosProd, Mshop, 0.88, 1.76, 0.24, '#cfd6df', cxR + 0.82, ySill + 0.92, zProd - 0.02);
      addBox(geosProd, Mshop, 0.03, 1.66, 0.03, '#6c7785', cxR + 0.82, ySill + 0.92, zProd + 0.11);
      addBox(geosProd, Mshop, 0.04, 0.22, 0.04, '#3d5a80', cxR + 0.74, ySill + 0.94, zProd + 0.12);
      addBox(geosProd, Mshop, 0.04, 0.22, 0.04, '#3d5a80', cxR + 0.90, ySill + 0.94, zProd + 0.12);
      regProd('Armadio archivio', cxR + 0.82, ySill + 0.92, zProd);
      // Scatole archivio sulla mensola bassa
      addBox(geosProd, Mshop, 0.32, 0.20, 0.18, '#c9a87c', cxR - 0.82, ySill + 0.16, zProd + 0.01);
      addBox(geosProd, Mshop, 0.32, 0.20, 0.18, '#c9a87c', cxR - 0.24, ySill + 0.16, zProd + 0.01);
      regProd('Scatole archivio', cxR - 0.52, ySill + 0.16, zProd + 0.01);
    } else if (chiave === 'sportime') {
      // Telai scuri multi-luce per vetrine larghe + bandiera laterale verde
      for (const sx of [-1, 1]) {
        const cx = sx > 0 ? winCxR : winCxL;
        addBox(geosFac, Mshop, winW, 0.08, 0.07, '#23282c', cx, ySill + 0.04, zBay);
        addBox(geosFac, Mshop, winW, 0.08, 0.07, '#23282c', cx, yFascia0 - 0.04, zBay);
        addBox(geosFac, Mshop, 0.07, hWin, 0.07, '#23282c', cx - winW * 0.5 + 0.035, yWinMid, zBay);
        addBox(geosFac, Mshop, 0.07, hWin, 0.07, '#23282c', cx + winW * 0.5 - 0.035, yWinMid, zBay);
        // Montante verticale divisorio centrale nella vetrina (stile scheda 4)
        addBox(geosFac, Mshop, 0.07, hWin, 0.07, '#23282c', cx, yWinMid, zBay);
      }
      // Bandiera laterale sporgente verde Sportime
      const bf = bandiereMap.get(chiave);
      if (bf) {
        if (bf.modo === 'lato') {
          addBox(geosFac, Mshop, 0.16, 0.06, 0.06, '#23282c', bf.lato * (w * 0.5 + 0.06), bf.ly + 0.18, bf.lz);
          addBox(geosFac, Mshop, 0.16, 0.06, 0.06, '#23282c', bf.lato * (w * 0.5 + 0.06), bf.ly - 0.18, bf.lz);
          addBox(geosFac, Mshop, bf.w, bf.h, 0.10, '#1b7f4e', bf.lx, bf.ly, bf.lz);
          addBox(geosLuci, Mshop, bf.w + 0.02, 0.03, 0.12, '#a7f3d0', bf.lx, bf.ly + bf.h * 0.5 + 0.01, bf.lz);
        } else {
          addBox(geosFac, Mshop, 0.10, bf.h, bf.w, '#1b7f4e', bf.lx, bf.ly, bf.lz);
          addBox(geosLuci, Mshop, 0.12, 0.03, bf.w + 0.02, '#a7f3d0', bf.lx, bf.ly + bf.h * 0.5 + 0.01, bf.lz);
        }
      }

      // PRODOTTI 3D SPORTIME:
      // Vetrina SX: manichino maglia calcio verde + 2 palloni calcio, canestro + maglia basket arancio + 2 palloni basket
      const cxL = winCxL;
      const mxCalcio = cxL - winW * 0.26;
      // Manichino calcio (maglia verde Sportime, pantaloncini bianchi, calzettoni verdi)
      addBox(geosProd, Mshop, 0.34, 0.06, 0.20, '#d8dde2', mxCalcio, ySill + 0.09, zProd);
      addCyl(geosProd, Mshop, 0.055, 0.055, 0.56, 6, '#1b7f4e', mxCalcio - 0.09, ySill + 0.40, zProd);
      addCyl(geosProd, Mshop, 0.055, 0.055, 0.56, 6, '#1b7f4e', mxCalcio + 0.09, ySill + 0.40, zProd);
      addBox(geosProd, Mshop, 0.30, 0.24, 0.14, '#f5f7f8', mxCalcio, ySill + 0.76, zProd);
      addBox(geosProd, Mshop, 0.34, 0.44, 0.16, '#1b7f4e', mxCalcio, ySill + 1.10, zProd);
      addBox(geosProd, Mshop, 0.10, 0.22, 0.12, '#1b7f4e', mxCalcio - 0.21, ySill + 1.18, zProd, 0, 0, 0.18);
      addBox(geosProd, Mshop, 0.10, 0.22, 0.12, '#1b7f4e', mxCalcio + 0.21, ySill + 1.18, zProd, 0, 0, -0.18);
      addSph(geosProd, Mshop, 0.11, '#d8dde2', mxCalcio, ySill + 1.44, zProd);
      regProd('Manichino maglia calcio', mxCalcio, ySill + 1.05, zProd);
      // Palloni calcio
      addSph(geosProd, Mshop, 0.12, '#f5f7f8', mxCalcio + 0.38, ySill + 0.18, zProd + 0.02);
      addSph(geosProd, Mshop, 0.12, '#22262a', mxCalcio + 0.38, ySill + 1.38, zProd - 0.02);
      regProd('Pallone da calcio', mxCalcio + 0.38, ySill + 0.18, zProd + 0.02);

      // Canestro basket con tabellone bianco/rosso + maglia basket arancio + 2 palloni basket
      const mxBask = cxL + winW * 0.24;
      addBox(geosProd, Mshop, 0.86, 0.54, 0.05, '#f6f8fa', mxBask, ySill + 1.72, zProd - 0.04);
      addBox(geosProd, Mshop, 0.36, 0.26, 0.03, '#d9532f', mxBask, ySill + 1.66, zProd - 0.01);
      addCyl(geosProd, Mshop, 0.14, 0.14, 0.04, 8, '#e65c24', mxBask, ySill + 1.48, zProd + 0.05);
      addCyl(geosProd, Mshop, 0.13, 0.08, 0.18, 7, '#f2f4f7', mxBask, ySill + 1.37, zProd + 0.05);
      regProd('Canestro basket', mxBask, ySill + 1.66, zProd);
      // Maglia basket arancione sotto il canestro
      addBox(geosProd, Mshop, 0.34, 0.46, 0.10, '#e67028', mxBask, ySill + 0.88, zProd);
      addBox(geosProd, Mshop, 0.30, 0.24, 0.10, '#e67028', mxBask, ySill + 0.50, zProd);
      regProd('Maglia da basket', mxBask, ySill + 0.88, zProd);
      // 2 palloni basket arancio
      addSph(geosProd, Mshop, 0.13, '#d9641e', mxBask - 0.34, ySill + 0.19, zProd + 0.02);
      addSph(geosProd, Mshop, 0.13, '#d9641e', mxBask + 0.34, ySill + 0.19, zProd + 0.02);
      regProd('Pallone da basket', mxBask + 0.34, ySill + 0.19, zProd + 0.02);

      // Vetrina DX: mazze da hockey + caschi + pattino + parete di 8 scarpe sportive
      const cxR = winCxR;
      const hx = cxR - winW * 0.24;
      // 3 mazze da hockey (asta + lama)
      for (let i = 0; i < 3; i++) {
        const px = hx - 0.28 + i * 0.22;
        addBox(geosProd, Mshop, 0.045, 1.36, 0.04, i === 2 ? '#4a3a2e' : '#c89b66', px, ySill + 0.78, zProd - 0.02, 0, 0, i === 2 ? -0.32 : 0.08);
        addBox(geosProd, Mshop, 0.26, 0.07, 0.04, '#1e2226', px + 0.10, ySill + 0.12, zProd - 0.01);
      }
      regProd('Mazze da hockey', hx, ySill + 0.78, zProd);
      // 2 caschi da hockey blu/scuro
      addSph(geosProd, Mshop, 0.14, '#244d7a', hx + 0.04, ySill + 1.18, zProd + 0.02);
      addSph(geosProd, Mshop, 0.14, '#2d5c8f', hx + 0.32, ySill + 1.34, zProd + 0.01);
      regProd('Casco da hockey', hx + 0.04, ySill + 1.18, zProd + 0.02);
      // Pattino + kettlebell + borracce
      addBox(geosProd, Mshop, 0.22, 0.18, 0.10, '#23282e', hx + 0.26, ySill + 0.20, zProd + 0.02);
      addBox(geosProd, Mshop, 0.24, 0.03, 0.02, '#d6dce2', hx + 0.26, ySill + 0.09, zProd + 0.02);
      regProd('Pattino da hockey', hx + 0.26, ySill + 0.18, zProd + 0.02);

      // Parete di scarpe sportive (3 ripiani × 3 scarpe colorate)
      const sxWall = cxR + winW * 0.24;
      const shoeCols = ['#e63946', '#1b7f4e', '#2b6cb0', '#f4a261', '#2b2d42', '#e9c46a', '#457b9d', '#e76f51', '#3a86ff'];
      for (let r = 0; r < 3; r++) {
        const sy = ySill + 0.44 + r * 0.44;
        addBox(geosProd, Mshop, winW * 0.42, 0.035, 0.18, '#cfd5db', sxWall, sy, zProd - 0.02);
        for (let k = 0; k < 3; k++) {
          const px = sxWall + (k - 1) * (winW * 0.13);
          addBox(geosProd, Mshop, 0.18, 0.09, 0.10, shoeCols[r * 3 + k], px, sy + 0.08, zProd);
          addBox(geosProd, Mshop, 0.19, 0.03, 0.10, '#ffffff', px, sy + 0.03, zProd);
        }
        regProd('Parete scarpe sportive', sxWall, sy + 0.08, zProd);
      }
    } else if (chiave === 'streetwear sa') {
      // Colonne/architrave cemento grezzo #9a9da0 + fascia antracite #2a2a2a + fili NEON viola/azzurro + bandiera laterale
      // Architrave cemento sopra la fascia antracite
      addBox(geosFac, Mshop, w + 0.08, 0.18, 0.48, '#9a9da0', 0, yFascia1 + 0.02, zWall + 0.24);
      // Telai neri vetrine
      for (const sx of [-1, 1]) {
        const cx = sx > 0 ? winCxR : winCxL;
        addBox(geosFac, Mshop, winW, 0.06, 0.07, '#1d1f23', cx, ySill + 0.03, zBay);
        addBox(geosFac, Mshop, winW, 0.06, 0.07, '#1d1f23', cx, yFascia0 - 0.03, zBay);
      }
      // Fili NEON viola (#a855f7) e azzurro (#22d3ee) intorno a fascia e vetrine (emissivi solo di notte!)
      const zNeon = zBay + 0.03;
      // Bordo viola superiore + laterali esterni
      addBox(geosLuci, Mshop, w - pilW * 1.8, 0.045, 0.045, '#b366ff', 0, yFascia1 - 0.05, zNeon);
      addBox(geosLuci, Mshop, 0.045, H_NEGOZIO - 0.16, 0.045, '#b366ff', -(w * 0.5 - pilW + 0.02), Y0 + (H_NEGOZIO - 0.16) * 0.5 + 0.08, zNeon);
      addBox(geosLuci, Mshop, 0.045, H_NEGOZIO - 0.16, 0.045, '#b366ff', +(w * 0.5 - pilW + 0.02), Y0 + (H_NEGOZIO - 0.16) * 0.5 + 0.08, zNeon);
      // Bordo azzurro ciano sopra vetrine e lungo montanti interni della porta
      addBox(geosLuci, Mshop, winW, 0.04, 0.04, '#22d3ee', winCxL, yFascia0 + 0.02, zNeon);
      addBox(geosLuci, Mshop, winW, 0.04, 0.04, '#22d3ee', winCxR, yFascia0 + 0.02, zNeon);
      addBox(geosLuci, Mshop, 0.04, hWin, 0.04, '#22d3ee', -winInner + 0.02, yWinMid, zNeon);
      addBox(geosLuci, Mshop, 0.04, hWin, 0.04, '#22d3ee', +winInner - 0.02, yWinMid, zNeon);

      // Bandiera laterale antracite
      const bf = bandiereMap.get(chiave);
      if (bf) {
        if (bf.modo === 'lato') {
          addBox(geosFac, Mshop, 0.16, 0.06, 0.06, '#1c1e22', bf.lato * (w * 0.5 + 0.06), bf.ly + 0.18, bf.lz);
          addBox(geosFac, Mshop, 0.16, 0.06, 0.06, '#1c1e22', bf.lato * (w * 0.5 + 0.06), bf.ly - 0.18, bf.lz);
          addBox(geosFac, Mshop, bf.w, bf.h, 0.10, '#2a2a2a', bf.lx, bf.ly, bf.lz);
          addBox(geosLuci, Mshop, bf.w + 0.02, 0.03, 0.12, '#b366ff', bf.lx, bf.ly + bf.h * 0.5 + 0.01, bf.lz);
        } else {
          addBox(geosFac, Mshop, 0.10, bf.h, bf.w, '#2a2a2a', bf.lx, bf.ly, bf.lz);
          addBox(geosLuci, Mshop, 0.12, 0.03, bf.w + 0.02, '#b366ff', bf.lx, bf.ly + bf.h * 0.5 + 0.01, bf.lz);
        }
      }

      // PRODOTTI 3D STREETWEAR SA:
      // Vetrina SX: manichino felpa viola + jeans, manichino giubbotto college + berretto, cubi di cemento con sneakers
      const cxL = winCxL;
      // 1. Manichino con felpa viola (#7c3aed) e jeans azzurri
      const m1x = cxL - winW * 0.28;
      addCyl(geosProd, Mshop, 0.065, 0.06, 0.72, 6, '#486b96', m1x - 0.09, ySill + 0.42, zProd);
      addCyl(geosProd, Mshop, 0.065, 0.06, 0.72, 6, '#486b96', m1x + 0.09, ySill + 0.42, zProd);
      addBox(geosProd, Mshop, 0.38, 0.54, 0.18, '#7c3aed', m1x, ySill + 1.04, zProd);
      addBox(geosProd, Mshop, 0.11, 0.42, 0.13, '#7c3aed', m1x - 0.24, ySill + 1.00, zProd);
      addBox(geosProd, Mshop, 0.11, 0.42, 0.13, '#7c3aed', m1x + 0.24, ySill + 1.00, zProd);
      // Cappuccio viola + testa manichino
      addSph(geosProd, Mshop, 0.14, '#6d28d9', m1x, ySill + 1.44, zProd - 0.02);
      addSph(geosProd, Mshop, 0.11, '#4c5158', m1x, ySill + 1.43, zProd + 0.02);
      regProd('Manichino felpa viola', m1x, ySill + 1.05, zProd);

      // 2. Manichino giubbotto college (corpo scuro + maniche crema) + cappellino su piedistallo
      const m2x = cxL + winW * 0.18;
      addBox(geosProd, Mshop, 0.52, 0.54, 0.24, '#9a9ea4', m2x, ySill + 0.30, zProd);
      addCyl(geosProd, Mshop, 0.03, 0.03, 0.42, 5, '#2b2e34', m2x, ySill + 0.76, zProd);
      addBox(geosProd, Mshop, 0.38, 0.50, 0.18, '#21262e', m2x, ySill + 1.18, zProd);
      addBox(geosProd, Mshop, 0.11, 0.40, 0.13, '#efe6d5', m2x - 0.24, ySill + 1.15, zProd);
      addBox(geosProd, Mshop, 0.11, 0.40, 0.13, '#efe6d5', m2x + 0.24, ySill + 1.15, zProd);
      addSph(geosProd, Mshop, 0.11, '#4c5158', m2x, ySill + 1.56, zProd);
      addBox(geosProd, Mshop, 0.20, 0.07, 0.18, '#1e2024', m2x, ySill + 1.66, zProd + 0.03);
      regProd('Manichino giubbotto college', m2x, ySill + 1.18, zProd);

      // Cubi di cemento con sneakers (vetrina SX)
      const sc1x = cxL + winW * 0.02;
      addBox(geosProd, Mshop, 0.44, 0.36, 0.22, '#95999f', sc1x, ySill + 0.21, zProd + 0.04);
      addBox(geosProd, Mshop, 0.20, 0.09, 0.10, '#c8343c', sc1x, ySill + 0.46, zProd + 0.04);
      addBox(geosProd, Mshop, 0.21, 0.03, 0.10, '#ffffff', sc1x, ySill + 0.41, zProd + 0.04);
      regProd('Sneaker su cubo cemento', sc1x, ySill + 0.46, zProd + 0.04);

      addBox(geosProd, Mshop, 0.40, 0.44, 0.22, '#8b8f96', cxL + winW * 0.34, ySill + 0.25, zProd + 0.04);
      addBox(geosProd, Mshop, 0.20, 0.09, 0.10, '#e9edf2', cxL + winW * 0.34, ySill + 0.54, zProd + 0.04);
      addBox(geosProd, Mshop, 0.10, 0.04, 0.10, '#22d3ee', cxL + winW * 0.34, ySill + 0.58, zProd + 0.04);
      regProd('Sneaker bianca su cubo', cxL + winW * 0.34, ySill + 0.54, zProd + 0.04);

      // Vetrina DX: 3 manichini t-shirt stampate + berretti viola + 3 cubi di cemento con sneakers
      const cxR = winCxR;
      const teeCols = ['#212328', '#f5f5f2', '#32363e'];
      const printCols = ['#e67028', '#a855f7', '#22d3ee'];
      const snkCols = ['#25272c', '#e63946', '#7c3aed'];
      for (let i = 0; i < 3; i++) {
        const px = cxR + (i - 1) * (winW * 0.30);
        const ch = i === 1 ? 0.46 : 0.38;
        // Cubo di cemento + sneaker
        addBox(geosProd, Mshop, 0.48, ch, 0.22, '#95999f', px, ySill + 0.04 + ch * 0.5, zProd + 0.03);
        addBox(geosProd, Mshop, 0.20, 0.09, 0.10, snkCols[i], px, ySill + 0.09 + ch, zProd + 0.05);
        addBox(geosProd, Mshop, 0.21, 0.03, 0.10, '#ffffff', px, ySill + 0.045 + ch, zProd + 0.05);
        regProd('Sneaker su cubo cemento', px, ySill + 0.10 + ch, zProd + 0.05);

        // Busto manichino con t-shirt stampata + berretto viola
        const yTee = ySill + 1.18 + (i === 1 ? 0.06 : 0);
        addCyl(geosProd, Mshop, 0.025, 0.025, 0.56, 5, '#2b2e34', px, yTee - 0.44, zProd - 0.03);
        addBox(geosProd, Mshop, 0.36, 0.46, 0.16, teeCols[i], px, yTee, zProd - 0.02);
        addBox(geosProd, Mshop, 0.18, 0.18, 0.03, printCols[i], px, yTee + 0.02, zProd + 0.07);
        addSph(geosProd, Mshop, 0.10, '#4c5158', px, yTee + 0.36, zProd - 0.02);
        addSph(geosProd, Mshop, 0.105, '#7c3aed', px, yTee + 0.42, zProd - 0.02);
        regProd('T-shirt stampata su manichino', px, yTee, zProd - 0.02);
      }
    }

    if (n93) {
      const croma = tema.cornice;
      for (const sx of [-1, 1]) {
        const cx = sx > 0 ? winCxR : winCxL;
        // Telaio della vetrina, base e capitello dei pilastri
        addBox(geosFac, Mshop, winW, 0.07, 0.07, tema.montante, cx, ySill + 0.035, zBay);
        addBox(geosFac, Mshop, winW, 0.07, 0.07, tema.montante, cx, yFascia0 - 0.035, zBay);
        for (const s of [-1, 1]) addBox(geosFac, Mshop, 0.06, hWin, 0.07, tema.montante, cx + s * (winW * 0.5 - 0.03), yWinMid, zBay);
        addBox(geosFac, Mshop, pilW + 0.06, 0.3, 0.44, tema.base, sx * (w * 0.5 - pilW * 0.5), Y0 + 0.15, zWall + 0.22);
        addBox(geosFac, Mshop, pilW + 0.06, 0.09, 0.44, croma, sx * (w * 0.5 - pilW * 0.5), yFascia0 - 0.05, zWall + 0.22);
        if (tema.lanterne) {
          const lx = sx * midPilX;
          addBox(geosFac, Mshop, 0.05, 0.05, 0.12, tema.montante, lx, Y0 + 2.12, zBay + 0.05);
          addCyl(geosFac, Mshop, 0.03, 0.1, 0.08, 6, tema.montante, lx, Y0 + 2.25, zBay + 0.09);
          addCyl(geosLuci, Mshop, 0.075, 0.06, 0.22, 6, '#ffe099', lx, Y0 + 2.1, zBay + 0.09);
        }
        if (tema.vasi) {
          const vx = sx * (w * 0.5 - 0.27), vz = zWall + 0.62;
          addCyl(geosFac, Mshop, 0.2, 0.15, 0.38, 8, tema.id === 'hotel' ? '#e9e4da' : '#b85328', vx, Y0 + 0.19, vz);
          addCyl(geosFac, Mshop, 0.03, 0.04, 0.5, 5, '#6b4a30', vx, Y0 + 0.6, vz);
          addSph(geosFac, Mshop, 0.27, '#4f8f45', vx, Y0 + 1.02, vz);
          addSph(geosFac, Mshop, 0.19, '#67a558', vx, Y0 + 1.34, vz);
        }
        // Prodotti in vetrina: coordinate rispetto al centro della vetrina e al ripiano
        const y0 = ySill + 0.06, q = Math.min(1, winW / 2.9);
        prodotti93(tema, {
          B: (a, b, c, col, x, y, z, rx = 0, ry = 0, rz = 0) => addBox(geosProd, Mshop, a * q, b, c, col, cx + x * q, y0 + y, zProd + z, rx, ry, rz),
          C: (a, b, h, n, col, x, y, z, rx = 0, ry = 0, rz = 0) => addCyl(geosProd, Mshop, a, b, h, n, col, cx + x * q, y0 + y, zProd + z, rx, ry, rz),
          S: (r, col, x, y, z) => addSph(geosProd, Mshop, r, col, cx + x * q, y0 + y, zProd + z),
          r: (nome, x, y) => regProd(nome, cx + x * q, y0 + y, zProd)
        }, sx);
      }
      // Filetti chiari sopra e sotto la fascia dell'insegna
      addBox(geosFac, Mshop, w + 0.07, 0.045, 0.47, croma, 0, yFascia0 + 0.025, zWall + 0.235);
      addBox(geosFac, Mshop, w + 0.07, 0.045, 0.47, croma, 0, yFascia1 - 0.03, zWall + 0.235);
      if (tema.tenda) {
        const wT = w - pilW * 1.4, nR = 13, sw = wT / nR;
        for (let i = 0; i < nR; i++) {
          const x = -wT * 0.5 + (i + 0.5) * sw, c = tema.tenda[i % 2];
          addBox(geosFac, Mshop, sw, 0.05, 0.72, c, x, yFascia0 - 0.02, zWall + 0.54, 0.34, 0, 0);
          addBox(geosFac, Mshop, sw, 0.16, 0.03, c, x, yFascia0 - 0.2, zWall + 0.86);
        }
      }
      if (tema.pensilina) {
        // Pensilina dell'hotel sopra la porta, con passatoia
        addBox(geosFac, Mshop, 2.7, 0.1, 0.95, tema.colore, 0, yFascia0 + 0.0, zWall + 0.86);
        addBox(geosFac, Mshop, 2.74, 0.04, 0.99, croma, 0, yFascia0 + 0.06, zWall + 0.86);
        addBox(geosLuci, Mshop, 2.3, 0.02, 0.6, '#ffe7b8', 0, yFascia0 - 0.06, zWall + 0.86);
        addBox(geosFac, Mshop, 1.5, 0.012, 0.36, '#7a2230', 0, Y0 + 0.012, zWall + 0.64);
      }
      if (tema.croce) {
        const xC = w * 0.5 - 0.1, yC = 3.2, zC = zWall + 0.8;
        addBox(geosFac, Mshop, 0.05, 0.05, 0.4, '#8a9299', xC, yC, zWall + 0.5);
        addBox(geosLuci, Mshop, 0.1, 0.62, 0.21, '#35c264', xC, yC, zC);
        addBox(geosLuci, Mshop, 0.1, 0.21, 0.62, '#35c264', xC, yC, zC);
      }
      // Insegna sul tetto dei palazzi alti: pannello dietro alla scritta (il testo sta nell'atlante insegne)
      if (lotto.piani >= 6) {
        const yI = 0.2 + lotto.h + 0.78;
        addBox(geosFac, Mshop, 10.2, 1.02, 0.12, tema.colore, 0, yI, zWall - 0.1);
        for (const x of [-4.2, -1.4, 1.4, 4.2]) addBox(geosFac, Mshop, 0.09, 0.9, 0.09, '#5b636b', x, yI - 0.45, zWall - 0.22);
      }
    }

    // --- Compito 76d: piani superiori in 3D definito come il negozio ---
    // Lastra di muro liscio sopra la vetrina (copre la texture dipinta), finestre incassate con
    // telaio, montante, traverso, davanzale e architrave in rilievo, marcapiani e cornicione.
    // Tutto finisce nelle mesh già esistenti: nessun disegno in più.
    if (lotto.piani >= 2 && lotto.h > 4) {
      const ST = {
        'royal parfums sa': { telaio: '#f3ead6', pietra: '#e6dac2', accento: '#d4af37', ringhiera: '#2a2320', ww: 1.25, persiane: null },
        'sapori di casa':   { telaio: '#f4efe4', pietra: '#e3d6bd', accento: '#c45c26', ringhiera: '#2e2b28', ww: 1.2, persiane: '#5b7a3e' },
        'spaceoffice':      { telaio: '#2a313a', pietra: '#9aa3ad', accento: '#1d3a5f', ringhiera: null, ww: 1.75, persiane: null },
        'sportime':         { telaio: '#f5f5f2', pietra: '#dcd8cf', accento: '#125937', ringhiera: null, ww: 1.4, persiane: null },
        'streetwear sa':    { telaio: '#1d1f23', pietra: '#8b8f96', accento: '#7c3aed', ringhiera: null, ww: 1.8, persiane: null }
      }[chiave] || tema.ST;
      const W = lotto.w, yS = Y0 + H_NEGOZIO, yT = 0.2 + lotto.h;
      const muro = lotto.coloreMuro || '#efe6d6';
      const zF = zWall + 0.06;              // fronte della lastra
      addBox(geosFac, Mshop, W + 0.04, yT - yS, 0.06, muro, 0, (yS + yT) * 0.5, zWall + 0.03);
      // Piano terra ai lati della vetrina: muro liscio con zoccolo in pietra (via le finestre dipinte)
      const lato = (W - w) * 0.5;
      if (lato > 0.08) {
        for (const sgn of [-1, 1]) {
          const xL = sgn * (w * 0.5 + lato * 0.5);
          addBox(geosFac, Mshop, lato + 0.02, yS - 0.2, 0.06, muro, xL, 0.2 + (yS - 0.2) * 0.5, zWall + 0.03);
          addBox(geosFac, Mshop, lato + 0.02, 0.42, 0.1, ST.pietra, xL, 0.2 + 0.21, zWall + 0.05);
        }
      }
      // Cornicione in cima (due gradini) e fascia sottile d'accento
      addBox(geosFac, Mshop, W + 0.36, 0.28, 0.42, ST.pietra, 0, yT - 0.06, zWall + 0.17);
      addBox(geosFac, Mshop, W + 0.18, 0.12, 0.26, ST.pietra, 0, yT - 0.27, zWall + 0.13);
      addBox(geosFac, Mshop, W + 0.37, 0.04, 0.43, ST.accento, 0, yT - 0.21, zWall + 0.17);
      const pianiFinestre = (Mshop, W, zWall, zF) => {
      const nW = Math.max(2, Math.round(W / (ST.ww + 1.45)));
      const passo = W / nW;
      let iFin = 0;
      for (let pf = 1; pf < lotto.piani; pf++) {
        const yF = 0.2 + pf * 3.05;
        // Marcapiano in pietra all'altezza del solaio
        addBox(geosFac, Mshop, W + 0.12, 0.16, 0.16, ST.pietra, 0, yF + 0.02, zWall + 0.08);
        const ww = ST.ww, wh = 1.62, y0 = yF + 0.86, yc = y0 + wh * 0.5;
        for (let i = 0; i < nW; i++, iFin++) {
          const cx = -W * 0.5 + passo * (i + 0.5);
          // Interno: tenda calda (si accende di notte) oppure stanza in penombra
          const acceso = (iFin * 7 + pf * 3) % 5 < 3;
          addBox(acceso ? geosLuci : geosFac, Mshop, ww - 0.04, wh - 0.04, 0.02,
            acceso ? '#5c5046' : '#2f3842', cx, yc, zF + 0.005);
          if (acceso) {
            // Tende chiare raccolte ai lati e mantovana: di giorno stoffa, di notte luce calda
            for (const sgn of [-1, 1]) {
              addBox(geosLuci, Mshop, ww * 0.2, wh - 0.1, 0.02, '#ead8b4', cx + sgn * (ww * 0.38 - 0.02), yc, zF + 0.02);
            }
            addBox(geosLuci, Mshop, ww - 0.06, 0.16, 0.02, '#e2cda4', cx, y0 + wh - 0.11, zF + 0.022);
          }
          // Vetro con riflesso del cielo nella parte alta
          addBox(geosVetri, Mshop, ww - 0.06, wh - 0.06, 0.01, '#bcd3e3', cx, yc, zF + 0.035);
          // Telaio, montante e traverso
          const t = 0.09, dz = zF + 0.05;
          addBox(geosFac, Mshop, ww + 2 * t, t, 0.1, ST.telaio, cx, y0 - t * 0.5, dz);
          addBox(geosFac, Mshop, ww + 2 * t, t, 0.1, ST.telaio, cx, y0 + wh + t * 0.5, dz);
          addBox(geosFac, Mshop, t, wh, 0.1, ST.telaio, cx - ww * 0.5 - t * 0.5, yc, dz);
          addBox(geosFac, Mshop, t, wh, 0.1, ST.telaio, cx + ww * 0.5 + t * 0.5, yc, dz);
          addBox(geosFac, Mshop, 0.05, wh, 0.06, ST.telaio, cx, yc, zF + 0.045);
          addBox(geosFac, Mshop, ww, 0.05, 0.06, ST.telaio, cx, y0 + wh * 0.72, zF + 0.045);
          // Davanzale sporgente e architrave
          addBox(geosFac, Mshop, ww + 0.34, 0.08, 0.24, ST.pietra, cx, y0 - t - 0.04, zF + 0.1);
          addBox(geosFac, Mshop, ww + 0.36, 0.14, 0.16, ST.pietra, cx, y0 + wh + t + 0.07, zF + 0.08);
          // Persiane aperte ai lati (stile ticinese)
          if (ST.persiane) {
            for (const sgn of [-1, 1]) {
              addBox(geosFac, Mshop, ww * 0.5, wh + 0.04, 0.05, ST.persiane, cx + sgn * (ww * 0.75 + t + 0.03), yc, zF + 0.03);
            }
          }
          // Ringhiera alla francese al primo piano
          if (ST.ringhiera && (pf === 1 || ST.ringhiere === 'tutte')) {
            const yR = y0 + 0.12;
            addBox(geosFac, Mshop, ww + 0.1, 0.04, 0.04, ST.ringhiera, cx, yR + 0.82, zF + 0.2);
            addBox(geosFac, Mshop, ww + 0.1, 0.03, 0.03, ST.ringhiera, cx, yR + 0.08, zF + 0.2);
            for (let b = 0; b <= 6; b++) {
              addBox(geosFac, Mshop, 0.022, 0.76, 0.022, ST.ringhiera, cx - (ww + 0.06) * 0.5 + b * (ww + 0.06) / 6, yR + 0.45, zF + 0.2);
            }
          }
        }
      }
      };
      pianiFinestre(Mshop, W, zWall, zF);
      // Compito 98: gli altri tre lati con le stesse finestre (City Lab 1: palazzi isolati, visti da ogni parte).
      if (opts.fianchi) for (const [giro, largo, fondo] of [[Math.PI / 2, lotto.d, W * 0.5], [Math.PI, W, lotto.d * 0.5], [-Math.PI / 2, lotto.d, W * 0.5]]) {
        const Mlato = Mshop.clone().multiply(new THREE.Matrix4().makeRotationY(giro));
        pianiFinestre(Mlato, largo, fondo, fondo + 0.005);
        addBox(geosFac, Mlato, largo + 0.1, 0.62, 0.1, ST.pietra, 0, 0.2 + 0.31, fondo + 0.03);
        addBox(geosFac, Mlato, largo + 0.12, 0.28, 0.3, ST.pietra, 0, yT - 0.06, fondo + 0.1);
        addBox(geosFac, Mlato, largo + 0.13, 0.04, 0.31, ST.accento, 0, yT - 0.21, fondo + 0.1);
      }
    }

    segna94(lotto);
    negozi.push({
      chiave,
      nome: lotto.nome,
      ci: lotto.ci,
      colore: tema.colore,
      n93,
      x: lotto.x,
      z: lotto.z,
      w,
      d,
      rot,
      yBase: Y0,
      yTop: yFascia1,
      sporgenzaMax: chiave === 'sapori di casa' || tema.tenda ? 0.86 : 0.48,
      prodotti,
      bandiera: bandiereMap.get(chiave) || null,
      porta: toWorld(0, Y0, zGlass)
    });
  }

  const gruppo = new THREE.Group();
  gruppo.name = '76 · negozi laboratorio';
  gruppo.userData.cittaNuova = 1;

  const creaMat = (nome, opz) => {
    const m = bassa
      ? new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, ...opz })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, ...opz });
    m.name = nome;
    m.userData.noPastello = 1;
    return m;
  };

  const matFac = creaMat('76: facciate negozi', bassa ? {} : { roughness: 0.72, metalness: 0.08 });
  const matProd = creaMat('76: prodotti vetrine', bassa
    ? { emissive: 0xffe8c2, emissiveIntensity: accIniz > 0.02 ? accIniz * 0.42 : 0 }
    : { roughness: 0.44, metalness: 0.12, emissive: 0xffe8c2, emissiveIntensity: accIniz > 0.02 ? accIniz * 0.42 : 0 });
  const matVetri = creaMat('76: vetri vetrine', bassa
    ? { transparent: true, opacity: 0.22, depthWrite: false, emissive: 0xfff0d4, emissiveIntensity: accIniz > 0.02 ? accIniz * 0.16 : 0 }
    : { transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.08, metalness: 0.28, emissive: 0xfff0d4, emissiveIntensity: accIniz > 0.02 ? accIniz * 0.16 : 0 });
  const matLuci = creaMat('76: luci negozi', bassa
    ? { emissive: 0xffffff, emissiveIntensity: accIniz > 0.02 ? accIniz * 1.45 : 0 }
    : { roughness: 0.35, metalness: 0.05, emissive: 0xffffff, emissiveIntensity: accIniz > 0.02 ? accIniz * 1.45 : 0 });
  // Emissivo colorato per vertice (lanterne oro + neon viola/azzurro in un solo disegno)
  matLuci.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif'
    );
  };
  matLuci.customProgramCacheKey = () => 'negozi76EmissivoVC';

  const meshes = {};
  let disegni = 0, triangoli = 0;
  const aggiungiMesh = (chiave, nome, parti, mat, cast, receive) => {
    const g = unisciVC(THREE, parti);
    if (!g) return null;
    const m = new THREE.Mesh(g, mat);
    m.name = nome;
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.userData.cittaNuova = 1;
    gruppo.add(m);
    meshes[chiave] = m;
    disegni++;
    triangoli += Math.floor(g.attributes.position.count / 3);
    return m;
  };

  aggiungiMesh('facciate', '76 · facciate negozi', geosFac, matFac, !bassa, true);
  aggiungiMesh('prodotti', '76 · prodotti vetrine', geosProd, matProd, false, false);
  aggiungiMesh('vetri', '76 · vetri vetrine', geosVetri, matVetri, false, false);
  aggiungiMesh('luci', '76 · luci negozi', geosLuci, matLuci, false, false);

  // Prodotti fino a 60 m, vetri 75, luci 110, facciate 150: oltre restano i palazzi con le loro finestre.
  const vicini94 = [['facciate', opts.raggioFacciate || 150], ['luci', 110], ['prodotti', 60], ['vetri', 75]]
    .filter(([k]) => meshes[k]).map(([k, r]) => soloVicini94(THREE, meshes[k], tratti94[k], r));
  const aggiornaNotte = (acc) => {
    const a = Math.max(0, Math.min(1, Number(acc) || 0));
    const on = a > 0.02;
    matLuci.emissiveIntensity = on ? a * 1.45 : 0;
    matProd.emissiveIntensity = on ? a * 0.42 : 0;
    matVetri.emissiveIntensity = on ? a * 0.16 : 0;
  };
  aggiornaNotte(accIniz);

  return {
    gruppo,
    negozi,
    meshes,
    materiali: { facciate: matFac, prodotti: matProd, vetri: matVetri, luci: matLuci },
    disegni,
    triangoli,
    aggiornaNotte,
    aggiornaVicini(x, y, z, dir) { for (const f of vicini94) f(x, y, z, dir); }
  };
}
