// Modulo per la configurazione del parcheggio Park & Rail ("P+R Stazione")
// in coordinate mondo Three.js (piano x/z, unità metri).

const LARGHEZZA_STALLO_M = 2.5;
const PROFONDITA_STALLO_M = 5.0;
const CORSIA_MANOVRA_M = 6.0;
const MARGINE_LATERALE_TOTALE_M = 2.0; // 1 m per lato lungo w
const FILE_PR = 2;
const CAPACITA_PR = 28; // 14 colonne × 2 file (intervallo richiesto 26-28)

const LARGHEZZA_STALLO_DISABILI_M = 3.5;
const PROFONDITA_STALLO_DISABILI_M = 5.0;
const OFFSET_FILA0_M = 3.95; // v = -d/2 + 3,95 (muso verso -v)
const OFFSET_FILA1_M = 2.7; // v = +d/2 - 2,7 (ruotata di 180°)

const MARGINE_SIEPE_M = 1.0; // Perimetro siepe 1 m fuori dal lotto
const SEMI_VARCO_INGRESSO_M = 3.0; // Varco carrabile da 6 m centrato su u = 0
const MARGINE_VARCO_PERCORSO_EST_M = 1.7; // Luce libera per percorso largo 1,8 m
const MARGINE_VARCO_PERCORSO_NORD_M = 0.8;

const DISTANZA_CARTELLO_CIGLIO_M = 0.6;
const SCOSTAMENTO_CARTELLO_INGRESSO_M = 3.8; // A lato del varco d'ingresso

// Punto del marciapiede vicino alla rotatoria fine-nord (-8, -200), sul lato ovest
const MARCIAPIEDE_FINE_NORD = [-14, -196];
const CENTRO_FINE_NORD = [-8, -200];

/**
 * Converte coordinate locali del lotto (u lungo w, v lungo d con +v verso la strada)
 * in coordinate mondo [x, z] coerenti con rotation.y = rot in Three.js.
 */
function localeAMondo(cx, cz, cosRot, sinRot, u, v) {
  return [
    cx + u * cosRot + v * sinRot,
    cz - u * sinRot + v * cosRot
  ];
}

/**
 * Traccia un rettangolo con angoli arrotondati sul contesto 2D senza usare API recenti.
 */
function tracciaRettangoloArrotondato(ctx, x, y, w, h, r) {
  const raggio = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + raggio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raggio);
  ctx.arcTo(x + w, y + h, x, y + h, raggio);
  ctx.arcTo(x, y + h, x, y, raggio);
  ctx.arcTo(x, y, x + w, y, raggio);
  ctx.closePath();
}

/**
 * Disegna su canvas un cartello generico "P+R" (0,45 × 0,45 m):
 * quadrato blu con bordo bianco, grande "P", "+R" e pittogramma di treno frontale.
 * Nessun marchio ferroviario o logo di terzi.
 */
function disegnaCartelloPR(ctx, w, h) {
  const larghezza = Number.isFinite(w) && w > 0 ? w : ctx.canvas?.width || 256;
  const altezza = Number.isFinite(h) && h > 0 ? h : ctx.canvas?.height || 256;
  const lato = Math.min(larghezza, altezza);
  const ox = (larghezza - lato) / 2;
  const oy = (altezza - lato) / 2;

  ctx.save();

  // Fondo blu segnale pieno sull'intero canvas
  ctx.fillStyle = "#0055a4";
  ctx.fillRect(0, 0, larghezza, altezza);

  // Cornice bianca interna arrotondata
  const margineBordo = lato * 0.055;
  const spessoreBordo = Math.max(1, lato * 0.036);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = spessoreBordo;
  tracciaRettangoloArrotondato(
    ctx,
    ox + margineBordo,
    oy + margineBordo,
    lato - 2 * margineBordo,
    lato - 2 * margineBordo,
    lato * 0.075
  );
  ctx.stroke();

  // Testo superiore: grande "P" bianca a sinistra e "+R" a destra
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = `700 ${lato * 0.44}px Arial, Helvetica, sans-serif`;
  ctx.fillText("P", ox + lato * 0.32, oy + lato * 0.37);

  ctx.font = `700 ${lato * 0.25}px Arial, Helvetica, sans-serif`;
  ctx.fillText("+R", ox + lato * 0.68, oy + lato * 0.39);

  // Pittogramma generico di treno frontale su binari nella fascia inferiore
  const trenoX = ox + lato * 0.34;
  const trenoY = oy + lato * 0.625;
  const trenoW = lato * 0.32;
  const trenoH = lato * 0.185;

  // Piccolo pantografo / fascia sul tetto
  ctx.fillRect(ox + lato * 0.43, oy + lato * 0.6, lato * 0.14, lato * 0.02);

  // Cassa bianca del treno
  tracciaRettangoloArrotondato(ctx, trenoX, trenoY, trenoW, trenoH, lato * 0.032);
  ctx.fill();

  // Parabrezza e fari ritagliati in blu segnale
  ctx.fillStyle = "#0055a4";
  tracciaRettangoloArrotondato(
    ctx,
    ox + lato * 0.38,
    oy + lato * 0.655,
    lato * 0.24,
    lato * 0.072,
    lato * 0.015
  );
  ctx.fill();

  const raggioFaro = lato * 0.021;
  ctx.beginPath();
  ctx.arc(ox + lato * 0.41, oy + lato * 0.768, raggioFaro, 0, Math.PI * 2);
  ctx.arc(ox + lato * 0.59, oy + lato * 0.768, raggioFaro, 0, Math.PI * 2);
  ctx.fill();

  // Rotaie e traversine bianche sotto il treno
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1, lato * 0.024);

  ctx.beginPath();
  ctx.moveTo(ox + lato * 0.4, oy + lato * 0.815);
  ctx.lineTo(ox + lato * 0.32, oy + lato * 0.89);
  ctx.moveTo(ox + lato * 0.6, oy + lato * 0.815);
  ctx.lineTo(ox + lato * 0.68, oy + lato * 0.89);
  ctx.stroke();

  ctx.lineWidth = Math.max(1, lato * 0.018);
  ctx.beginPath();
  ctx.moveTo(ox + lato * 0.37, oy + lato * 0.845);
  ctx.lineTo(ox + lato * 0.63, oy + lato * 0.845);
  ctx.moveTo(ox + lato * 0.34, oy + lato * 0.878);
  ctx.lineTo(ox + lato * 0.66, oy + lato * 0.878);
  ctx.stroke();

  ctx.restore();
}

/**
 * Calcola il progetto completo del Park & Rail alla stazione a partire dal lotto esistente.
 * Non modifica l'oggetto lotto passato in ingresso.
 *
 * Restituisce: { lotto, disabili, percorso, siepe, cartello }
 * Nota su "siepe": poligono aperto [[x,z], ...] del perimetro 1 m fuori dal lotto con
 * un separatore null in corrispondenza del secondo varco (percorso), mentre inizio e fine
 * lasciano aperto il varco d'ingresso.
 */
export function pianoPR56(lotto) {
  if (!lotto || typeof lotto !== "object") {
    throw new TypeError("pianoPR56 richiede un oggetto lotto valido.");
  }

  // Direzione unitaria dalla strada verso il parcheggio (verso ovest)
  const normF = Math.hypot(lotto.fx, lotto.fz) || 1;
  const fx = lotto.fx / normF;
  const fz = lotto.fz / normF;

  const rot = Number.isFinite(lotto.rot) ? lotto.rot : Math.atan2(-fx, -fz);
  const cosRot = Math.cos(rot);
  const sinRot = Math.sin(rot);

  // Nuove dimensioni: 2 file di stalli da 2,5 × 5 m + corsia da 6 m
  // capacitaPR56 facoltativa: dove lo spazio tra strisce e rotatoria è corto il P+R si accorcia.
  const capacita = Number.isFinite(lotto.capacitaPR56) ? lotto.capacitaPR56 : CAPACITA_PR;
  const varco = !!lotto.varco;
  const colonne = Math.ceil((capacita + (varco ? 4 : 0)) / FILE_PR);
  // +1,65 m: margini dei lotti a raso della città nuova (controllo manovra del compito 43) -> 17,65 m.
  const nuovaD = FILE_PR * PROFONDITA_STALLO_M + CORSIA_MANOVRA_M + 1.65;
  const nuovaW = colonne * LARGHEZZA_STALLO_M + MARGINE_LATERALE_TOTALE_M; // 37 m (22 m per 12 posti con varco)

  // Il lato verso la strada (v = +d/2) resta fisso: il centro arretra lungo (fx, fz) di (d_nuova - d_vecchia) / 2
  const deltaD = nuovaD - (Number.isFinite(lotto.d) ? lotto.d : 0);
  const nuovoX = lotto.x + (deltaD / 2) * fx;
  const nuovoZ = lotto.z + (deltaD / 2) * fz;

  const lottoNuovo = {
    ...lotto,
    tipo: "raso",
    nome: "P+R Stazione",
    file: FILE_PR,
    capacita,
    w: nuovaW,
    d: nuovaD,
    x: nuovoX,
    z: nuovoZ
  };

  const mezzoW = nuovaW / 2;
  const mezzoD = nuovaD / 2;

  // Determina quale verso dell'asse locale u punta verso fine-nord (z più negativo)
  const uz = -sinRot;
  const segnoNord = uz <= 0 ? 1 : -1;

  // Sceglie la fila più vicina alla stazione (fine-nord) tra fila 0 e fila 1
  const vFila0 = -mezzoD + OFFSET_FILA0_M;
  const vFila1 = mezzoD - OFFSET_FILA1_M;
  const uEstremoNord = segnoNord * (mezzoW - MARGINE_LATERALE_TOTALE_M / 2);

  const pNordFila0 = localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEstremoNord, vFila0);
  const pNordFila1 = localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEstremoNord, vFila1);

  const distFila0 = Math.hypot(
    pNordFila0[0] - CENTRO_FINE_NORD[0],
    pNordFila0[1] - CENTRO_FINE_NORD[1]
  );
  const distFila1 = Math.hypot(
    pNordFila1[0] - CENTRO_FINE_NORD[0],
    pNordFila1[1] - CENTRO_FINE_NORD[1]
  );

  const usaFila1 = distFila1 <= distFila0;
  const vDisabili = usaFila1 ? vFila1 : vFila0;
  const rotDisabili = usaFila1 ? rot + Math.PI : rot;

  // 2 stalli disabili larghi 3,5 m posizionati all'estremità verso fine-nord della fila scelta
  const disabili = [0, 1].map((indice) => {
    const uCentro =
      segnoNord *
      (mezzoW -
        MARGINE_LATERALE_TOTALE_M / 2 -
        LARGHEZZA_STALLO_DISABILI_M * (indice + 0.5));
    const [sx, sz] = localeAMondo(
      nuovoX,
      nuovoZ,
      cosRot,
      sinRot,
      uCentro,
      vDisabili
    );
    return {
      x: sx,
      z: sz,
      rot: rotDisabili,
      w: LARGHEZZA_STALLO_DISABILI_M,
      d: PROFONDITA_STALLO_DISABILI_M
    };
  });

  // Percorso pedonale (largo 1,8 m) dall'angolo verso la stazione al marciapiede vicino a fine-nord,
  // interamente sul lato ovest della carreggiata di via-nord
  const pInizioPercorso = localeAMondo(
    nuovoX,
    nuovoZ,
    cosRot,
    sinRot,
    segnoNord * (mezzoW - 0.5),
    mezzoD
  );
  const pUscitaSiepe = localeAMondo(
    nuovoX,
    nuovoZ,
    cosRot,
    sinRot,
    segnoNord * (mezzoW + 0.5),
    mezzoD + MARGINE_SIEPE_M + 1.0
  );
  const percorso = [
    pInizioPercorso,
    pUscitaSiepe,
    [MARCIAPIEDE_FINE_NORD[0], MARCIAPIEDE_FINE_NORD[1]]
  ];

  // Siepe perimetrale 1 m fuori dal lotto con due varchi:
  // 1) ingresso carrabile centrato su u = 0 lato strada (tra fine e inizio dell'array)
  // 2) varco pedonale all'angolo verso la stazione (separato da null)
  const uEsternoNord = segnoNord * (mezzoW + MARGINE_SIEPE_M);
  const uEsternoSud = -segnoNord * (mezzoW + MARGINE_SIEPE_M);
  const vEsternoStrada = mezzoD + MARGINE_SIEPE_M;
  const vEsternoOvest = -(mezzoD + MARGINE_SIEPE_M);

  const semiIngresso = lotto.larghezzaPasso ? lotto.larghezzaPasso / 2 : SEMI_VARCO_INGRESSO_M;
  const uIngressoNord = segnoNord * semiIngresso;
  const uIngressoSud = -segnoNord * semiIngresso;
  const uVarcoPercorsoEst = segnoNord * (mezzoW - MARGINE_VARCO_PERCORSO_EST_M);
  const vVarcoPercorsoNord = mezzoD - MARGINE_VARCO_PERCORSO_NORD_M;

  // La siepe rimane sul bordo del piazzale e lascia un solo varco carrabile al centro.
  const vFronteSiepe = mezzoD - 0.23;
  const siepe = [
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uIngressoNord + segnoNord * 0.4, vFronteSiepe),
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEsternoNord, vFronteSiepe),
    null,
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEsternoNord, mezzoD - 1.8),
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEsternoNord, vEsternoOvest),
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEsternoSud, vEsternoOvest),
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uEsternoSud, vFronteSiepe),
    localeAMondo(nuovoX, nuovoZ, cosRot, sinRot, uIngressoSud - segnoNord * 0.4, vFronteSiepe)
  ];

  // Cartello "P+R" (0,45 × 0,45 m): dietro il marciapiede, a lato del varco d'ingresso del piazzale
  const [cartelloX, cartelloZ] = localeAMondo(
    nuovoX,
    nuovoZ,
    cosRot,
    sinRot,
    -segnoNord * (semiIngresso + 0.9),
    vFronteSiepe
  );

  const cartello = {
    x: cartelloX,
    z: cartelloZ,
    rot,
    disegna: disegnaCartelloPR
  };

  return {
    lotto: lottoNuovo,
    disabili,
    percorso,
    siepe,
    cartello
  };
}

// --- Disegno degli elementi extra del P+R (scritto da Claude il 19.12.2026: Gemini non raggiungibile, schermo bloccato) ---
// Siepe, percorso pedonale, stalli disabili dipinti e cartello su palo. Quattro disegni in tutto.
function canvasPR56(lato, disegna) {
  const c = document.createElement("canvas");
  c.width = c.height = lato;
  disegna(c.getContext("2d"), lato, lato);
  return c;
}
function simboloDisabili56(ctx, w, h) {
  ctx.fillStyle = "#2f6fb3"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ctx.fillStyle = "#ffffff"; ctx.lineWidth = w * .07; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(w * .5, h * .2, w * .07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w * .48, h * .3); ctx.lineTo(w * .46, h * .55); ctx.lineTo(w * .66, h * .55); ctx.lineTo(w * .72, h * .78); ctx.stroke();
  ctx.lineWidth = w * .05; ctx.beginPath(); ctx.arc(w * .45, h * .68, w * .17, Math.PI * .1, Math.PI * 1.55); ctx.stroke();
}
function nastro56(T, punti, larg, y) {
  const pos = [], ind = [];
  for (let i = 0; i < punti.length; i++) {
    const a = punti[Math.max(0, i - 1)], b = punti[Math.min(punti.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * larg / 2, nz = dx / l * larg / 2;
    pos.push(punti[i][0] + nx, y, punti[i][1] + nz, punti[i][0] - nx, y, punti[i][1] - nz);
    if (i) { const k = (i - 1) * 2; ind.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  // Le normali devono guardare in su qualunque sia il verso della striscia.
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
export function disegnaPR56(T, piano, quota = 0.04) {
  const gruppo = new T.Group(); gruppo.name = "pr56";
  const mat = (colore, extra = {}) => new T.MeshStandardMaterial({ color: colore, roughness: .9, flatShading: true, ...extra });
  // Siepe: tratti del poligono, interrotti dai null dei varchi.
  const tratti = []; let corrente = [];
  for (const p of piano.siepe || []) { if (!p) { if (corrente.length > 1) tratti.push(corrente); corrente = []; } else corrente.push(p); }
  if (corrente.length > 1) tratti.push(corrente);
  const segmenti = tratti.flatMap((t) => t.slice(1).map((b, i) => [t[i], b])).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > .2);
  if (segmenti.length) {
    const siepe = new T.InstancedMesh(new T.BoxGeometry(1, 1.1, .8), mat(0x4f7a3a), segmenti.length), o = new T.Object3D();
    segmenti.forEach(([a, b], i) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      o.position.set((a[0] + b[0]) / 2, quota + .55, (a[1] + b[1]) / 2); o.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0);
      o.scale.set(l + .8, 1, 1); o.updateMatrix(); siepe.setMatrixAt(i, o.matrix);
    });
    siepe.name = "pr56: siepe"; siepe.receiveShadow = true; gruppo.add(siepe);
  }
  // 19.12: il nastro del percorso tagliava l'anello della rotatoria della stazione: i pedoni usano il marciapiede.
  if (piano.disegnaPercorso && (piano.percorso || []).length > 1) {
    const m = new T.Mesh(nastro56(T, piano.percorso, 1.8, quota + .02), mat(0xd9d2c3));
    m.name = "pr56: percorso"; m.receiveShadow = true; gruppo.add(m);
  }
  if ((piano.disabili || []).length && typeof document !== "undefined") {
    const tex = new T.CanvasTexture(canvasPR56(128, simboloDisabili56)); tex.colorSpace = T.SRGBColorSpace;
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0xffffff, { map: tex }), piano.disabili.length), o = new T.Object3D();
    piano.disabili.forEach((s, i) => { o.position.set(s.x, quota + .015, s.z); o.rotation.set(0, s.rot, 0); o.scale.set(s.w, 1, s.d); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.name = "pr56: stalli disabili"; mesh.receiveShadow = true; gruppo.add(mesh);
  }
  const c = piano.cartello;
  if (c && typeof document !== "undefined") {
    const palo = new T.Mesh(new T.CylinderGeometry(.03, .03, 2.6, 8), mat(0x3a3d40));
    palo.position.set(c.x, quota + 1.3, c.z);
    const tex = new T.CanvasTexture(canvasPR56(256, (ctx, w, h) => c.disegna(ctx, w, h))); tex.colorSpace = T.SRGBColorSpace;
    const fronte = mat(0xffffff, { map: tex }), lato = mat(0x3a3d40);
    const pannello = new T.Mesh(new T.BoxGeometry(.45, .45, .03), [lato, lato, lato, lato, fronte, fronte]);
    pannello.position.set(c.x, quota + 2.2 + .225, c.z); pannello.rotation.y = c.rot;
    palo.name = "pr56: palo"; pannello.name = "pr56: cartello"; gruppo.add(palo, pannello);
  }
  return gruppo;
}
