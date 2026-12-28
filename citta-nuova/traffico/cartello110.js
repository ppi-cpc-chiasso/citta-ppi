// Compito 110 — totem «Sostieni la Rega» accanto all'ospedale, letto da 10–40 m.
// Tela come la tavola 108 (1024). Geometria in metri: y verso l'alto, fronte verso +z
// (stessa convenzione della facciata d'ingresso dell'ospedale, non il −z di Object3D).

export const RIQUADRO110 = { x: 732, y: 80, w: 284, h: 640 };
export const URL_REGA110 = 'https://www.rega.ch/it/sostenitori-della-rega/diventare-sostenitori';

const ROSSO = '#e2001a';
const ANTRACITE = '#32373b';
const CORNICE = '#24282b';
const PIETRA = '#c9c4b8';

// Pannello utile. Le facce di facce110 stanno 1 cm fuori da questa lastra.
const PW = 1.6, PH = 3.6, PY0 = 0.55, PY1 = PY0 + PH, PYC = (PY0 + PY1) / 2, PD = 0.08;
const SPESSORE = 0.05; // cornice intorno al pannello
const DAVANTI = 0.01;

// Di notte la tela è la mappa della luce propria: il bianco pieno diventerebbe un faro.
const K_NOTTE = 143 / 255;

function scala(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const canale = s => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0');
  return '#' + canale(16) + canale(8) + canale(0);
}

function limiti(logo) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, n = 0;
  for (const parte of logo || []) {
    for (let i = 2; i < parte.length; i++) {
      const anello = parte[i];
      for (let k = 0; k < anello.length; k += 2) {
        const x = anello[k], y = anello[k + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        n++;
      }
    }
  }
  if (!n || !(maxX > minX) || !(maxY > minY)) return null;
  return { minX, maxX, minY, maxY };
}

// Scala unica: il marchio non viene mai stirato. y del logo verso l'alto, y della tela verso il basso.
function misuraLogo(logo, maxW, maxH) {
  const b = limiti(logo);
  if (!b) return null;
  const s = Math.min(maxW / (b.maxX - b.minX), maxH / (b.maxY - b.minY));
  return { b, s, h: (b.maxY - b.minY) * s };
}

function tracciaLogo(g, logo, info, cx, yTop, tono) {
  const { b, s } = info;
  const ox = cx - (b.minX + b.maxX) / 2 * s;
  const oy = yTop + b.maxY * s;
  for (const [colore, , ...anelli] of logo) {
    g.beginPath();
    for (const anello of anelli) {
      if (!anello || anello.length < 6) continue;
      for (let i = 0; i < anello.length; i += 2) {
        const px = ox + anello[i] * s, py = oy - anello[i + 1] * s;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
    }
    g.fillStyle = tono(colore);
    g.fill('evenodd');
  }
}

function font(peso, px) {
  return `${peso} ${px}px Arial, Helvetica, sans-serif`;
}

// Riduce il corpo finché ogni riga entra nella larghezza utile.
function adatta(g, righe, peso, px, maxW) {
  g.font = font(peso, px);
  while (px > 11 && righe.some(t => g.measureText(t).width > maxW)) {
    px -= 1;
    g.font = font(peso, px);
  }
  return px;
}

function pillola(g, x, y, w, h) {
  const r = h / 2;
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function disegnaCartello110(g, buio, logo, r = RIQUADRO110) {
  const tono = hex => buio ? scala(hex, K_NOTTE) : hex;
  const rosso = tono(ROSSO);
  const inchiostro = tono('#111111');
  const chiaro = tono('#ffffff');
  g.save();
  try {
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    g.fillStyle = buio ? '#8f9290' : '#ffffff';
    g.fillRect(r.x, r.y, r.w, r.h);
    const banda = Math.max(16, Math.round(r.h * 0.052));
    g.fillStyle = rosso;
    g.fillRect(r.x, r.y, r.w, banda);
    g.fillRect(r.x, r.y + r.h - banda, r.w, banda);

    const cx = r.x + r.w / 2;
    const margine = Math.round(r.w * 0.11);
    const largo = r.w - margine * 2;
    const sopra = r.y + banda, sotto = r.y + r.h - banda, zona = sotto - sopra;
    const titolo = ['Sostieni', 'la Rega'];
    const occhiello = 'Ogni aiuto conta';
    const bottone = 'Clicca qui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    let px = Math.round(Math.min(r.w * 0.16, zona * 0.078));
    let logoMaxH = zona * 0.24;
    let piano = null;
    for (let i = 0; i < 48; i++) {
      px = adatta(g, titolo, 700, px, largo);
      const passo = px * 1.16;
      const titoloH = passo + px * 1.1;
      const sp = adatta(g, [occhiello], 400, Math.max(12, Math.round(px * 0.40)), largo);
      const bp = adatta(g, [bottone], 700, Math.max(12, Math.round(px * 0.46)), largo - 28);
      g.font = font(700, bp);
      const btnH = Math.round(Math.max(bp * 2.05, 34));
      const btnW = Math.min(largo, Math.round(Math.max(g.measureText(bottone).width + bp * 2.4, largo * 0.68)));
      const logoInfo = misuraLogo(logo, largo, logoMaxH);
      const logoH = logoInfo ? logoInfo.h : 0;
      const gap1 = Math.max(10, px * 0.72);
      const gap2 = Math.max(8, px * 0.42);
      const gap3 = Math.max(14, px * 1.15);
      const pila = logoH + (logoH ? gap1 : 0) + titoloH + gap2 + sp + gap3 + btnH;
      piano = { px, passo, titoloH, sp, bp, btnH, btnW, logoInfo, logoH, gap1, gap2, gap3, pila };
      if (pila <= zona - 6) break;
      px = Math.max(12, px - 1);
      logoMaxH *= 0.94;
    }

    let y = sopra + Math.max(0, (zona - piano.pila) / 2);
    if (piano.logoInfo) {
      tracciaLogo(g, logo, piano.logoInfo, cx, y, tono);
      y += piano.logoH + piano.gap1;
    }
    g.fillStyle = inchiostro;
    g.font = font(700, piano.px);
    const yTitolo = y + piano.px * 0.55;
    g.fillText(titolo[0], cx, yTitolo);
    g.fillText(titolo[1], cx, yTitolo + piano.passo);
    y += piano.titoloH + piano.gap2;
    g.font = font(400, piano.sp);
    g.fillText(occhiello, cx, y + piano.sp * 0.5);
    y += piano.sp + piano.gap3;
    const bx = cx - piano.btnW / 2;
    g.fillStyle = rosso;
    pillola(g, bx, y, piano.btnW, piano.btnH);
    g.fill();
    g.fillStyle = chiaro;
    g.font = font(700, piano.bp);
    g.fillText(bottone, cx, y + piano.btnH / 2 + piano.bp * 0.04);
  } finally {
    g.restore();
  }
}

// Corpo del totem: basamento in pietra, lastra antracite con cornice, tettuccio rosso.
// 5 facce del basamento + 4 cornici + lastra + tetto = 82 triangoli.
export function geometriaCartello110(box, x, z) {
  const yBase = PY0 - SPESSORE;
  box(x, yBase / 2, z, PW + SPESSORE * 2 + 0.22, yBase, 0.36, PIETRA, null, 'y');
  const dCornice = 0.09;
  const zCornice = z + PD / 2 - dCornice / 2;
  const hMontante = PH + SPESSORE * 2;
  box(x - (PW / 2 + SPESSORE / 2), PYC, zCornice, SPESSORE, hMontante, dCornice, CORNICE, null, '');
  box(x + (PW / 2 + SPESSORE / 2), PYC, zCornice, SPESSORE, hMontante, dCornice, CORNICE, null, '');
  box(x, PY1 + SPESSORE / 2, zCornice, PW, SPESSORE, dCornice, CORNICE, null, '');
  box(x, PY0 - SPESSORE / 2, zCornice, PW, SPESSORE, dCornice, CORNICE, null, '');
  box(x, PYC, z, PW, PH, PD, ANTRACITE, null, '');
  const tettoH = 0.06;
  const yTetto = PY1 + SPESSORE + tettoH / 2;
  box(x, yTetto, z, PW + SPESSORE * 2 + 0.12, tettoH, 0.26, ROSSO, null, '');
}

// [fronte +z, retro −z]. Ordine basso-sx, basso-dx, alto-dx, alto-sx di chi guarda quel lato:
// da +z la sinistra è −x; da −z la sinistra è +x. Così il testo non esce specchiato.
export function facce110(x, z) {
  const x0 = x - PW / 2, x1 = x + PW / 2;
  const zF = z + PD / 2 + DAVANTI, zR = z - PD / 2 - DAVANTI;
  const fronte = [[x0, PY0, zF], [x1, PY0, zF], [x1, PY1, zF], [x0, PY1, zF]];
  const retro = [[x1, PY0, zR], [x0, PY0, zR], [x0, PY1, zR], [x1, PY1, zR]];
  return [fronte, retro];
}
