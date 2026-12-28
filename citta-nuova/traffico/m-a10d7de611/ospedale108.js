// Compito 108: ospedale ridisegnato, illuminato di notte, con pista sul tetto ed elicottero di soccorso.
// Coordinate locali: x verso est, z verso la strada (facciata d'ingresso a z = +8), y = 0 a terra.
// Un solo oggetto per edificio, pista e insegne, uno per l'elicottero: la luce notturna è un colore per vertice (attributo luce108) acceso con uNotte.

import { RIQUADRO110, URL_REGA110, disegnaCartello110, geometriaCartello110, facce110 } from './cartello110.js';

// 110: totem «Sostieni la Rega» sul prato davanti all'ospedale (coordinate locali), nello stesso oggetto dell'edificio.
export const CARTELLO110 = { x: 9.5, z: 12.5, url: URL_REGA110 };
export const TETTO108 = 15.6, PISTA108 = { x: 4.2, z: 0, y: 17.3, r: 7.4 };
const PT = 4.2, IP = 3.8;                       // piano terra e interpiano
const MURO = '#f1eee6', FASCIA = '#dcdfdd', TELAIO = '#e9ecec', VETRO = '#3f6377', PETROLIO = '#2f8088',
  ROSSO = '#cf2b30', SCURO = '#444d53', METALLO = '#8d979c', PIETRA = '#c9c5bb';
const CALDA = [1, .83, .56], BIANCA = [.86, .95, 1], ORO = [.8, .5, .17], SPENTA = null;

export function costruttore(T) {
  const pos = [], nor = [], col = [], luc = [], c = new T.Color(), cache = new Map();
  const tinta = v => { if (typeof v !== 'string') return v; let t = cache.get(v); if (!t) { c.set(v); t = [c.r, c.g, c.b]; cache.set(v, t); } return t; };
  // luce: null, [r,g,b] oppure funzione (x,y,z,normale) => [r,g,b]
  // colore: '#rrggbb', [r,g,b] lineare, oppure elenco di colori, uno per vertice
  const perVertice = c => Array.isArray(c) && typeof c[0] !== 'number';
  const tri = (a, b, d, colore, luce) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l; const vari = perVertice(colore); let t = vari ? null : tinta(colore), i = 0;
    for (const p of [a, b, d]) {
      if (vari) t = tinta(colore[i++]);
      pos.push(...p); nor.push(nx, ny, nz); col.push(...t);
      luc.push(...(typeof luce === 'function' ? luce(p[0], p[1], p[2], [nx, ny, nz], t) : luce || [0, 0, 0]));
    }
  };
  const quad = (a, b, d, e, colore, luce) => { const v = perVertice(colore); tri(a, b, d, v ? colore.slice(0, 3) : colore, luce); tri(a, d, e, v ? [colore[0], colore[2], colore[3]] : colore, luce); };
  // Scatola dal centro; "senza" elenca le facce che non si vedono: x X y Y z Z (minuscola = lato negativo).
  const box = (x, y, z, w, h, d, colore, luce = SPENTA, senza = '') => {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    if (!senza.includes('Z')) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], colore, luce);
    if (!senza.includes('z')) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], colore, luce);
    if (!senza.includes('X')) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], colore, luce);
    if (!senza.includes('x')) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], colore, luce);
    if (!senza.includes('Y')) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], colore, luce);
    if (!senza.includes('y')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], colore, luce);
  };
  const geometria = () => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('luce108', new T.Float32BufferAttribute(luc, 3));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  };
  return { tri, quad, box, geometria };
}

export function materialeLuce(materiale, uNotte, opz, uGiro) {
  const m = materiale({ vertexColors: true, roughness: .8, ...opz });
  m.onBeforeCompile = s => {
    s.uniforms.uNotte108 = uNotte;
    if (uGiro) s.uniforms.uGiro108 = uGiro;
    s.vertexShader = 'attribute vec3 luce108;\nvarying vec3 vLuce108;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLuce108 = luce108;');
    // Le pale sono i soli punti sopra y = 3,2 vicino all'albero (la deriva è più indietro): girano nello shader, senza un secondo oggetto.
    if (uGiro) s.vertexShader = 'uniform float uGiro108;\n' + s.vertexShader.replace('vLuce108 = luce108;', 'vLuce108 = luce108;\nif( position.y > 3.2 && position.x > -5.9 ) { float c108 = cos( uGiro108 ), s108 = sin( uGiro108 ); transformed.xz = vec2( c108 * position.x + s108 * position.z, c108 * position.z - s108 * position.x ); }');
    s.fragmentShader = 'uniform float uNotte108;\nvarying vec3 vLuce108;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vLuce108 * uNotte108;');
  };
  m.customProgramCacheKey = () => 'ospedale108' + (uGiro ? '-pale' : '');
  return m;
}

// Tavola unica: piano della pista (0..720) e insegne. La seconda tela dice quanto ciascuna parte brilla di notte.
function tavola(T) {
  const N = 1024, crea = () => { const t = document.createElement('canvas'); t.width = t.height = N; return t; };
  const giorno = crea(), notte = crea(), C = 360;
  const disegna = (g, buio) => {
    g.fillStyle = buio ? '#000' : '#4b555b'; g.fillRect(0, 0, N, N);
    const forza = v => { g.globalAlpha = v; };
    // Piano: fondo grigio, bordo bianco, cerchio giallo di posa, croce bianca con H rossa (segno degli ospedali).
    g.fillStyle = buio ? '#262d32' : '#5b666c'; g.fillRect(0, 0, 720, 720);
    // Angolo bianco (di giorno) o nero (di notte): è il punto usato da tutto il resto dell'edificio.
    g.fillStyle = buio ? '#000000' : '#ffffff'; g.fillRect(960, 0, 64, 64);
    forza(buio ? .55 : 1);
    g.lineWidth = 16; g.strokeStyle = '#f6f6f2'; g.beginPath(); g.arc(C, C, 338, 0, 7); g.stroke();
    g.lineWidth = 14; g.strokeStyle = '#f2c230'; g.beginPath(); g.arc(C, C, 246, 0, 7); g.stroke();
    g.fillStyle = buio ? '#b9bdbb' : '#f8f8f5'; g.fillRect(C - 66, C - 196, 132, 392); g.fillRect(C - 196, C - 66, 392, 132);
    forza(1); g.fillStyle = buio ? '#e01218' : '#cf2b30'; g.fillRect(C - 46, C - 56, 26, 112); g.fillRect(C + 20, C - 56, 26, 112); g.fillRect(C - 24, C - 13, 48, 26);
    forza(buio ? .55 : 1); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f6f6f2'; g.font = '700 44px Arial, Helvetica, sans-serif'; g.fillText('4 t', C, 654);
    forza(1);
    const insegna = (x, y, w, h, fondo, testo, colore, px) => {
      g.fillStyle = fondo; g.fillRect(x, y, w, h); g.fillStyle = colore; g.font = `700 ${px}px Arial, Helvetica, sans-serif`; g.fillText(testo, x + w / 2, y + h / 2 + px * .04, w * .94);
    };
    insegna(0, 736, 760, 128, buio ? '#0a2a33' : '#1f6f78', 'OSPEDALE', '#ffffff', 112);
    insegna(0, 880, 760, 96, buio ? '#a01218' : '#cf2b30', 'PRONTO SOCCORSO', '#ffffff', 74);
    insegna(780, 736, 230, 230, buio ? '#123f86' : '#1d5fb8', 'H', '#ffffff', 190);
  };
  disegna(giorno.getContext('2d'), false); disegna(notte.getContext('2d'), true);
  disegnaCartello110(giorno.getContext('2d'), false, LOGO_REGA); disegnaCartello110(notte.getContext('2d'), true, LOGO_REGA);
  const tex = t => { const x = new T.CanvasTexture(t); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return x; };
  return { map: tex(giorno), notte: tex(notte) };
}

// h = {x, z}; materiale = creaMatCN; uNotte = NOTTE.uAccese; caso = generatore locale
export function creaOspedale108(T, h, materiale, uNotte, caso) {
  const gruppo = new T.Group(); gruppo.name = '108 · Ospedale'; gruppo.position.set(h.x, 0, h.z);
  const B = costruttore(T), { box, quad, tri } = B; let finestre = 0;
  // Luce radente sui muri: fari a terra e filo luminoso sotto il cornicione.
  const radente = (x, y, z, n, t) => {
    if (Math.abs(n[1]) > .5) return [0, 0, 0];
    const k = .55 * Math.exp(-Math.max(0, y - .3) / 3.2) + .2 * Math.exp(-Math.max(0, TETTO108 - y) / 1.8) + .025;
    return [t[0] * k, t[1] * k * .86, t[2] * k * .66];
  };
  const tenue = k => (x, y, z, n, t) => [t[0] * k, t[1] * k * .96, t[2] * k * .88];
  const stanza = () => { const q = caso(); return q < .3 ? SPENTA : q < .8 ? ORO.map(v => v * (.75 + caso() * .4)) : BIANCA.map(v => v * (.34 + caso() * .16)); };

  // Corpo: una fascia per piano, così la luce radente sfuma bene.
  box(0, .2, 0, 26.3, .5, 16.3, PIETRA, radente, 'y');
  const quote = [.3, 2.2, PT, PT + IP, PT + 2 * IP, TETTO108];
  for (let i = 1; i < quote.length; i++) box(0, (quote[i] + quote[i - 1]) / 2, 0, 26, quote[i] - quote[i - 1], 16, MURO, radente, 'yY');
  // Marcapiani e cornicione con filo di luce.
  for (let p = 0; p < 3; p++) box(0, PT + p * IP, 0, 26.36, .22, 16.36, FASCIA, radente);
  box(0, TETTO108 + .02, 0, 26.7, .3, 16.7, FASCIA, tenue(.12));
  for (const [x, z, w, d] of [[0, 8.36, 26.5, .06], [0, -8.36, 26.5, .06], [13.36, 0, .06, 16.5], [-13.36, 0, .06, 16.5]]) box(x, TETTO108 - .2, z, w, .1, d, '#eef3f2', [.75, .95, 1]);

  // Finestre in un lato: base (origine e verso) comune ai quattro prospetti.
  const lato = (ox, oz, ux, uz) => {
    // u lungo la facciata, s sporgenza verso l'esterno
    const nx = -uz, nz = ux; // normale esterna
    const p = (u, y, s) => [ox + ux * u + nx * s, y, oz + uz * u + nz * s];
    const lastra = (u, y, w, a, s, colore, luce) => quad(p(u - w / 2, y - a / 2, s), p(u + w / 2, y - a / 2, s), p(u + w / 2, y + a / 2, s), p(u - w / 2, y + a / 2, s), colore, luce);
    const blocco = (u, y, w, a, s0, s1, colore, luce) => {
      const s = (s0 + s1) / 2, c = p(u, y, s), orizz = Math.abs(ux) > .5;
      box(c[0], y, c[2], orizz ? w : s1 - s0, a, orizz ? s1 - s0 : w, colore, luce);
    };
    // Finestra: cornice sporgente, due ante, cassonetto colorato di fianco.
    const finestra = (u, y, w, a) => {
      const l = stanza();
      lastra(u, y, w, a, .03, VETRO, l); lastra(u - w * .25 + .03, y + a * .22, w * .46, a * .5, .035, '#6f98aa', l && l.map(v => v * .8));
      blocco(u, y + a / 2 + .05, w + .24, .1, 0, .16, TELAIO, radente); blocco(u, y - a / 2 - .06, w + .3, .12, 0, .22, TELAIO, radente);
      for (const k of [-1, 1]) blocco(u + k * (w / 2 + .05), y, .1, a, 0, .16, TELAIO, radente);
      blocco(u, y, .07, a, 0, .1, TELAIO, radente); finestre++;
    };
    // Vetrata continua a montanti.
    const vetrata = (u0, u1, y0, y1, passo, luce, righe = 1) => {
      lastra((u0 + u1) / 2, (y0 + y1) / 2, u1 - u0, y1 - y0, .05, '#4d7486', luce);
      const n = Math.round((u1 - u0) / passo);
      for (let i = 0; i <= n; i++) blocco(u0 + (u1 - u0) * i / n, (y0 + y1) / 2, .09, y1 - y0, 0, .16, TELAIO, SPENTA);
      for (let i = 0; i <= righe; i++) blocco((u0 + u1) / 2, y0 + (y1 - y0) * i / righe, u1 - u0, .1, 0, .17, TELAIO, SPENTA);
    };
    return { finestra, vetrata, blocco, lastra };
  };
  const M = 3.25, centro = i => -11.375 + M * i, yPiano = p => PT + p * IP + 1.95;
  const nord = lato(0, -8, -1, 0), sud = lato(0, 8, 1, 0), est = lato(13, 0, 0, -1), ovest = lato(-13, 0, 0, 1);
  // Prospetto principale: vano scala vetrato a destra, finestre in fila, pannelli petrolio tra le coppie.
  for (let p = 0; p < 3; p++) for (let i = 0; i < 7; i++) sud.finestra(centro(i), yPiano(p), 2.3, 1.9);
  for (const i of [0, 2, 4]) for (let p = 0; p < 3; p++) sud.blocco(centro(i) + M / 2, yPiano(p), .62, 1.9, 0, .07, PETROLIO, radente);
  sud.vetrata(9.95, 12.75, .5, TETTO108 - .5, 1.4, ORO.map(v => v * .8), 8);
  sud.vetrata(-4.6, 9.4, .45, 3.35, 1.4, ORO.map(v => v * 1.05));
  // Porta scorrevole d'ingresso e porta del pronto soccorso.
  sud.blocco(0, 1.45, 2.7, 2.35, .1, .2, '#dfeaec', CALDA.map(v => v * .95)); sud.blocco(0, 1.45, .08, 2.35, .2, .24, SCURO);
  sud.blocco(-9, 1.55, 3.6, 2.6, .02, .14, '#dfeaec', BIANCA.map(v => v * .85)); sud.blocco(-9, 1.55, .08, 2.6, .14, .18, SCURO);
  for (const k of [-1, 1]) sud.blocco(-9 + k * 1.9, 1.55, .2, 2.8, 0, .2, ROSSO, tenue(.3));
  for (let i = 0; i < 8; i++) for (let p = -1; p < 3; p++) nord.finestra(centro(i), p < 0 ? 2.1 : yPiano(p), 2.3, p < 0 ? 1.7 : 1.9);
  for (const l of [est, ovest]) for (let i = 0; i < 4; i++) for (let p = -1; p < 3; p++) if (l !== est || p < 2 || i % 3 === 0) l.finestra(-5.7 + i * 3.8, p < 0 ? 2.1 : yPiano(p), 2.3, p < 0 ? 1.7 : 1.9);

  // Pensilina d'ingresso a sbalzo (nessun palo sul vialetto) con tiranti.
  box(1.2, 3.72, 10.3, 11.2, .3, 4.7, PETROLIO, tenue(.18)); box(1.2, 3.55, 10.3, 10.8, .06, 4.3, '#f4f1e8', [1, .9, .68]);
  for (const x of [-3.6, 1.2, 6]) tirante([x, 5.6, 8.1], [x, 3.9, 12.2]);
  function tirante(a, b) { const q = .05; quad([a[0] - q, a[1], a[2]], [a[0] + q, a[1], a[2]], [b[0] + q, b[1], b[2]], [b[0] - q, b[1], b[2]], METALLO); quad([a[0] + q, a[1] - .07, a[2]], [a[0] - q, a[1] - .07, a[2]], [b[0] - q, b[1] - .07, b[2]], [b[0] + q, b[1] - .07, b[2]], METALLO); }
  // Pronto soccorso: piazzola a livello, tettoia su due pilastri esterni, ambulanza.
  box(-9.3, .1, 11.2, 8, .16, 6, '#aab0b2', [.09, .086, .078], 'y');
  box(-9.3, 4.1, 11.2, 8.2, .36, 6.2, ROSSO, tenue(.22)); box(-9.3, 3.9, 11.2, 7.8, .06, 5.8, '#f7f4ec', [.8, .78, .7]);
  for (const x of [-13, -5.6]) box(x, 2, 13.6, .3, 3.9, .3, TELAIO, tenue(.4), 'yY');
  ambulanza(-10.6, 11.3);
  function ambulanza(x, z) {
    const l = tenue(.24);
    box(x, 1.65, z - .55, 2.1, 1.95, 3.9, '#fbfaf5', l); box(x, 1.2, z + 2.05, 2, 1.05, 1.3, '#fbfaf5', l);
    quad([x - .94, 1.74, z + 2.5], [x + .94, 1.74, z + 2.5], [x + .9, 2.5, z + 1.44], [x - .9, 2.5, z + 1.44], '#36505f');
    for (const k of [-1, 1]) { const a = [x + k * .97, 1.74, z + 2.45], b = [x + k * .97, 1.74, z + 1.4], c = [x + k * .95, 2.5, z + 1.4]; k > 0 ? tri(a, b, c, '#36505f') : tri(b, a, c, '#36505f'); }
    box(x, 1.35, z - .3, 2.14, .34, 4.3, ROSSO, tenue(.3)); box(x, 1.02, z - .3, 2.13, .12, 4.3, '#f1c232', tenue(.3));
    box(x, 2.74, z + .95, 1.5, .18, .34, '#2f6fe0', [.12, .3, 1]);
    for (const k of [-1, 1]) for (const d of [-1.6, 1.75]) box(x + k * .93, .58, z + d, .3, .8, .8, '#23282b');
    for (const k of [-1, 1]) box(x + k * .72, 1.05, z + 2.72, .32, .2, .06, '#fff7dd', [.5, .45, .35]);
  }

  // Tetto: ghiaia, parapetto, locale tecnico con ascensore, passerella e impianti.
  quad([-13, TETTO108 + .18, 8], [13, TETTO108 + .18, 8], [13, TETTO108 + .18, -8], [-13, TETTO108 + .18, -8], '#b9b5aa', (x, y, z) => { const k = .13; return [k, k * .95, k * .85]; });
  for (const [x, z, w, d] of [[0, 8.15, 26.7, .3], [0, -8.15, 26.7, .3], [13.15, 0, .3, 16], [-13.15, 0, .3, 16]]) box(x, TETTO108 + .55, z, w, .8, d, FASCIA, tenue(.2), 'y');
  const Tz = TETTO108 + .18;
  box(-9.2, Tz + 2.3, -2.4, 5, 4.6, 7, MURO, tenue(.3), 'y'); box(-9.2, Tz + 4.7, -2.4, 5.4, .24, 7.4, PETROLIO, tenue(.2));
  box(-6.66, Tz + 2.45, 0, .1, 2.3, 2.2, '#dfeaec', CALDA.map(v => v * .9));
  box(-5, PISTA108.y - .1, 0, 3.4, .16, 2.4, METALLO, tenue(.3));
  for (const k of [-1, 1]) { box(-5, PISTA108.y + .95, k * 1.2, 3.4, .07, .07, TELAIO, tenue(.5)); for (const x of [-6.5, -5, -3.6]) box(x, PISTA108.y + .45, k * 1.2, .07, 1, .07, TELAIO, tenue(.5)); }
  for (const [x, z, w, d] of [[-9.6, 4, 2.6, 1.8], [-6.2, 4.6, 2, 1.6], [-6.4, -6, 1.6, 1.8]]) { box(x, Tz + .7, z, w, 1.3, d, '#c4cbcd', tenue(.16), 'y'); box(x, Tz + 1.38, z, w * .7, .08, d * .7, SCURO); }
  // Croce luminosa sul locale tecnico, verso la strada e verso ovest.
  for (const [w, a] of [[2.7, .9], [.9, 2.7]]) { box(-9.2, Tz + 2.75, 1.14, w, a, .14, ROSSO, [.95, .04, .05], 'z'); box(-11.74, Tz + 2.75, -2.4, .14, a, w, ROSSO, [.95, .04, .05], 'X'); }

  // Pista: piastra a 32 lati su cavalletti, rete di sicurezza attorno, luci verdi di bordo e fari bassi.
  const P = PISTA108, L = 32, giro = (r, i, y) => [P.x + Math.cos(i / L * Math.PI * 2) * r, y, P.z + Math.sin(i / L * Math.PI * 2) * r];
  for (let i = 0; i < L; i++) {
    quad(giro(P.r, i + 1, P.y - .34), giro(P.r, i, P.y - .34), giro(P.r, i, P.y), giro(P.r, i + 1, P.y), '#cfd5d6', [.16, .19, .2]);
    quad(giro(P.r, i, P.y - .34), giro(P.r, i + 1, P.y - .34), giro(1, i + 1, P.y - .5), giro(1, i, P.y - .5), SCURO);
    // rete inclinata: maglie alterne, vista da sopra e da sotto
    if (i % 2 === 0) for (const [a, b] of [[i, i + 1.9]]) {
      quad(giro(P.r, b, P.y - .16), giro(P.r, a, P.y - .16), giro(P.r + .75, a, P.y + .02), giro(P.r + .75, b, P.y + .02), '#a9b2b5', [.05, .07, .07]);
      quad(giro(P.r, a, P.y - .16), giro(P.r, b, P.y - .16), giro(P.r + .75, b, P.y + .02), giro(P.r + .75, a, P.y + .02), '#a9b2b5');
    }
    if (i % 2 === 0) { const q = giro(P.r - .16, i, P.y + .07); box(q[0], q[1], q[2], .32, .22, .32, '#3fc47a', [.05, 1.6, .3], 'y'); }
  }
  for (const [x, z] of [[-1.2, -4.2], [-1.2, 4.2], [4.2, -5.6], [4.2, 5.6], [9.6, -4.2], [9.6, 4.2], [4.2, 0]]) box(x, (Tz + P.y - .3) / 2, z, .34, P.y - .3 - Tz, .34, METALLO, tenue(.12), 'yY');
  // Fari a terra, luci rosse d'ostacolo agli angoli, manica a vento illuminata.
  for (const x of [-12.2, -4.9, 9.6, 12.2]) box(x, .28, 9.3, .4, .3, .3, SCURO, [.9, .8, .6]);
  for (const x of [-9, -3, 3, 9]) box(x, .28, -9.3, .4, .3, .3, SCURO, [.9, .8, .6]);
  for (const z of [-5, 0, 5]) box(-14.3, .28, z, .3, .3, .4, SCURO, [.9, .8, .6]);
  for (const x of [-13.1, 13.1]) for (const z of [-8.1, 8.1]) box(x, TETTO108 + 1.08, z, .26, .28, .26, '#d33', [1.4, .06, .05], 'y');
  box(-11.4, Tz + 6.4, -5.6, .1, 3.2, .1, METALLO, tenue(.3), 'y'); box(-11.4, Tz + 8.05, -5.6, .2, .2, .2, '#d33', [1.4, .06, .05]);
  { // manica a vento: tronco di cono a fasce rosse e bianche
    const y = Tz + 7.7, S = 8, anello = (k, r) => Array.from({ length: S + 1 }, (_, i) => [-11.3 + k * .62, y - k * .09 + Math.sin(i / S * 6.2832) * r, -5.6 + Math.cos(i / S * 6.2832) * r]);
    for (let k = 0; k < 4; k++) { const a = anello(k, .34 - k * .05), b = anello(k + 1, .29 - k * .05); for (let i = 0; i < S; i++) { const c = k % 2 ? '#fbfaf5' : '#e2572b'; quad(a[i], b[i], b[i + 1], a[i + 1], c, tenue(.55)); quad(a[i + 1], b[i + 1], b[i], a[i], c, tenue(.55)); } }
  }
  // Aiuole basse ai lati dell'ingresso.
  for (const [x, w] of [[7, 5]]) { box(x, .35, 9.6, w, .5, 1.2, PIETRA, tenue(.25), 'y'); box(x, .78, 9.6, w - .3, .5, .9, '#5f9e4c', tenue(.22), 'y'); }

  geometriaCartello110((x, y, z, w, a, d, c, l, senza) => box(x, y, z, w, a, d, c, tenue(.12), senza), CARTELLO110.x, CARTELLO110.z);

  // Pista e insegne: una sola tavola disegnata.
  const { map, notte } = tavola(T), pos = [], uv = [], nor = [], N = 1024;
  const riquadro = (a, b, c, d, n, [x, y, w, h2]) => { const U = [[x, y + h2], [x + w, y + h2], [x + w, y], [x, y]].map(([p, q]) => [p / N, 1 - q / N]), V = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...V[i]); uv.push(...U[i]); nor.push(...n); } };
  for (let i = 0; i < L; i++) { const a = giro(P.r, i, P.y + .01), b = giro(P.r, i + 1, P.y + .01), k = 352 / P.r; for (const q of [[P.x, P.y + .01, P.z], b, a]) { pos.push(...q); nor.push(0, 1, 0); uv.push((360 + (q[0] - P.x) * k) / N, 1 - (360 + (q[2] - P.z) * k) / N); } }
  const fronte = (x, y, z, w, a, r) => riquadro([x - w / 2, y - a / 2, z], [x + w / 2, y - a / 2, z], [x + w / 2, y + a / 2, z], [x - w / 2, y + a / 2, z], [0, 0, 1], r);
  fronte(0, TETTO108 + 1.2, 8.42, 10.7, 1.8, [0, 736, 760, 128]); fronte(-9.3, 4.1, 14.34, 7.2, .91, [0, 880, 760, 96]);
  riquadro([13.42, 12.35, 1.3], [13.42, 12.35, -1.3], [13.42, 14.95, -1.3], [13.42, 14.95, 1.3], [1, 0, 0], [780, 736, 230, 230]);
  facce110(CARTELLO110.x, CARTELLO110.z).forEach((f, i) => riquadro(...f, [0, 0, i ? -1 : 1], [RIQUADRO110.x, RIQUADRO110.y, RIQUADRO110.w, RIQUADRO110.h]));
  // Edificio, pista e insegne in un solo oggetto: l'edificio legge il punto bianco della tavola e colora con i vertici.
  const ge = B.geometria(), ne = ge.attributes.position.count, ns = pos.length / 3, unisci = (nome, dim, coda) => { const a = new Float32Array((ne + ns) * dim); if (ge.attributes[nome]) a.set(ge.attributes[nome].array); a.set(coda, ne * dim); ge.setAttribute(nome, new T.BufferAttribute(a, dim)); return a; };
  unisci('normal', 3, nor); unisci('color', 3, new Float32Array(ns * 3).fill(1)); unisci('luce108', 3, new Float32Array(ns * 3));
  const auv = unisci('uv', 2, uv); for (let i = 0; i < ne; i++) { auv[i * 2] = 992 / N; auv[i * 2 + 1] = 1 - 32 / N; }
  unisci('position', 3, pos); ge.computeBoundingSphere(); ge.computeBoundingBox();
  const edificio = new T.Mesh(ge, materialeLuce(materiale, uNotte, { map, emissive: 0xffffff, emissiveMap: notte, emissiveIntensity: 0 })); edificio.name = '108 · ospedale'; edificio.castShadow = edificio.receiveShadow = true; gruppo.add(edificio);

  // Aloni di luce a terra, visibili solo al buio.
  const ap = [], ac = [], alone = (x, y, z, rx, rz, c, k) => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; ap.push(x, y, z, x + Math.cos(b) * rx, y, z + Math.sin(b) * rz, x + Math.cos(a) * rx, y, z + Math.sin(a) * rz); ac.push(c[0] * k, c[1] * k, c[2] * k, 0, 0, 0, 0, 0, 0); } };
  alone(1.2, .24, 11.4, 7.6, 5.4, CALDA, .34); alone(-9.3, .22, 12.4, 6, 5, BIANCA, .12); alone(CARTELLO110.x, .2, CARTELLO110.z + .9, 2.6, 2.2, BIANCA, .14);
  for (const x of [-9, -3, 3, 9]) alone(x, .16, -9.4, 3.2, 2.2, CALDA, .24); for (const z of [-5, 0, 5]) alone(-14.5, .16, z, 2.2, 3, CALDA, .24);
  for (let i = 0; i < L; i += 2) { const q = giro(P.r - .2, i, P.y + .03); alone(q[0], q[1], q[2], .95, .95, [.08, 1, .28], .45); }
  alone(P.x, P.y + .02, P.z, 7, 7, BIANCA, .06); alone(-9.2, Tz + .03, 3.4, 4, 4, CALDA, .2);
  const ga = new T.BufferGeometry(), chiudi = () => { ga.setAttribute('position', new T.Float32BufferAttribute(ap, 3)); ga.setAttribute('color', new T.Float32BufferAttribute(ac, 3)); ga.computeBoundingSphere(); };
  chiudi();
  // 109: anche i cerchi di luce dell'isolotto [x, y, z, raggio, colore, forza] stanno in questo unico disegno notturno.
  // Sfumano in due anelli: piena al centro, un terzo a metà raggio, nulla al bordo.
  const aggiungiAloni = lista => {
    for (const [X, y, Z, r, c, k] of lista) for (let i = 0, x = X - h.x, z = Z - h.z; i < 14; i++) {
      const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, p = (w, q) => [x + Math.cos(w) * r * q, y, z + Math.sin(w) * r * q], v = [[x, y, z], p(b, .5), p(a, .5), p(b, 1), p(a, 1)], f = [1, .32, .32, 0, 0];
      for (const j of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { ap.push(...v[j]); ac.push(c[0] * k * f[j], c[1] * k * f[j], c[2] * k * f[j]); }
    }
    chiudi();
  };
  const aloni = new T.Mesh(ga, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); aloni.name = '108 · aloni'; aloni.visible = false; gruppo.add(aloni);

  const elicottero = creaElicottero108(T, materiale, uNotte); gruppo.add(elicottero.gruppo);
  gruppo.traverse(o => { o.userData.cittaNuova = 1; });
  const triangoli = [edificio, elicottero.corpo].reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
  const volo = rotta108(T, h);
  const aggiorna = secondi => { volo.posa(secondi, elicottero); };
  const aggiornaNotte = acc => { edificio.material.emissiveIntensity = acc * 1.25; aloni.visible = acc > .02; aloni.material.opacity = acc; };
  aggiorna(0);
  return { gruppo, disegni: 3, triangoli, finestre, piani: 4, x: h.x, z: h.z, aggiorna, aggiornaNotte, aggiungiAloni, volo, elicottero };
}

// Logo Rega (marchio della Guardia aerea svizzera di soccorso, messo su richiesta): contorni ripresi dal disegno vettoriale del loro sito.
// Punti x,y in decimi dell'originale, dal centro; per ogni parte: colore, sporgenza in metri, contorno ed eventuale foro.
const LOGO_REGA = [["#b6b9ba",0.022,[1465,104,1105,104,1236,463,810,463,679,103,894,103,763,-256,548,-256,417,-615,843,-615,974,-256,1334,-256]],["#ff0000",0.034,[1369,255,1009,255,1140,614,714,614,583,255,943,255,812,-104,452,-104,321,-464,747,-464,877,-105,1238,-105]],["#1d1d1b",0.034,[-347,221,-366,180,-387,208,-419,225,-463,230,-535,220,-592,192,-635,148,-665,90,-675,33,-663,-15,-628,-49,-569,-62,-535,-60,-500,-53,-467,-40,-438,-19,-449,-48,-462,-78,-481,-102,-508,-118,-546,-124,-578,-117,-587,-86,-714,-90,-710,-138,-699,-154,-674,-171,-633,-184,-569,-189,-526,-187,-482,-180,-440,-167,-403,-148,-369,-122,-344,-95,-325,-65,-310,-31,-218,221],[-401,84,-414,56,-433,30,-461,10,-497,3,-535,16,-545,47,-536,86,-522,113,-502,139,-474,159,-438,166,-401,153,-392,122]],["#1d1d1b",0.034,[-869,230,-949,222,-1018,195,-1074,150,-1111,85,-1124,10,-1102,-41,-1051,-71,-974,-80,-943,-79,-912,-75,-881,-68,-852,-58,-826,-45,-803,-29,-782,-10,-765,13,-763,18,-781,19,-822,21,-863,23,-882,24,-899,1,-925,-13,-960,-18,-1002,6,-997,53,-748,53,-731,123,-743,179,-788,217],[-850,112,-973,112,-955,145,-929,166,-889,175,-850,156]],["#1d1d1b",0.034,[-1135,229,-1168,224,-1196,214,-1221,196,-1243,170,-1228,221,-1358,221,-1466,-72,-1332,-72,-1292,41,-1275,79,-1251,108,-1217,126,-1172,133,-1139,129,-1096,230]],["#1d1d1b",0.034,[57,230,27,230,-5,228,-37,223,-69,215,-112,194,-138,168,-150,147,-154,138,-135,138,-93,137,-52,136,-33,136,-14,165,25,179,60,157,49,118,7,118,-73,114,-138,99,-188,71,-221,27,-228,-16,-212,-52,-193,-67,-166,-77,-128,-81,-85,-76,-51,-64,-25,-48,-6,-32,-16,-71,105,-71,176,124,180,168,157,202,113,223],[-61,-16,-90,-5,-96,23,-86,41,-63,57,-26,66,31,68,19,37,1,10,-24,-9]]];
// Elicottero di soccorso rosso e bianco, muso verso +x, pattini a y = 0, croce svizzera sulla deriva.
export function creaElicottero108(T, materiale, uNotte) {
  const B = costruttore(T), { box, quad, tri } = B, R = '#d5232b', W = '#f7f5f0', V = '#22323c', S = 12;
  const luce = (x, y, z, n, t) => t.map(v => v * .2);
  // Fusoliera per sezioni: x, centro y, semialtezza, semilarghezza.
  const sez = [[3.2, 1.2, .1, .12], [2.95, 1.24, .4, .46], [2.4, 1.38, .7, .74], [1.6, 1.52, .92, .87], [.6, 1.56, .97, .9], [-.5, 1.56, .97, .9], [-1.5, 1.62, .92, .87], [-2.3, 1.8, .66, .6], [-3.1, 2, .38, .32], [-4.6, 2.12, .25, .2], [-6, 2.24, .2, .15]];
  const punto = (k, i) => { const [x, y, a, l] = sez[k], t = i / S * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = .8; return [x, y + Math.sign(s) * Math.abs(s) ** e * a, Math.sign(c) * Math.abs(c) ** e * l]; };
  for (let k = 0; k < sez.length - 1; k++) for (let i = 0; i < S; i++) {
    const m = Math.sin((i + .5) / S * Math.PI * 2);
    let c = m < -.55 ? W : R;
    if (k >= 1 && k <= 2 && m > .1) c = V; else if (k >= 3 && k <= 5 && m > .2 && m < .8) c = V; else if (k >= 3 && k <= 6 && m > -.3 && m < .1) c = R;
    if (k >= 4 && m < 0) c = W; // fondo bianco per il logo
    quad(punto(k, i), punto(k, i + 1), punto(k + 1, i + 1), punto(k + 1, i), c, luce);
  }
  // Montanti dei vetri, carenatura dei motori, albero.
  for (const z of [-1, 1]) for (const x of [1.6, .6, -.5]) box(x, 1.98, z * .83, .09, .7, .12, R, luce);
  box(-.5, 2.62, 0, 2.9, .5, 1.05, R, luce, 'y'); box(-2.1, 2.5, 0, .7, .34, .8, R, luce); box(1.1, 2.55, 0, .5, .28, .8, R, luce);
  for (const z of [-.28, .28]) box(-2.5, 2.55, z, .5, .2, .24, '#3a3f42'); box(0, 3.05, 0, .26, .6, .26, '#3a3f42');
  // Deriva con rotore intubato, piani di coda.
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, q = (r, t, z) => [-6.5 + Math.cos(t) * r, 2.3 + Math.sin(t) * r, z];
    quad(q(.72, a, .17), q(.72, b, .17), q(.52, b, .17), q(.52, a, .17), R, luce); quad(q(.72, b, -.17), q(.72, a, -.17), q(.52, a, -.17), q(.52, b, -.17), R, luce);
    quad(q(.72, b, .17), q(.72, a, .17), q(.72, a, -.17), q(.72, b, -.17), R, luce); tri(q(0, 0, .04), q(.52, a, .04), q(.52, b, .04), i % 2 ? '#30373b' : '#6b757a'); tri(q(0, 0, -.04), q(.52, b, -.04), q(.52, a, -.04), i % 2 ? '#30373b' : '#6b757a'); }
  const deriva = z => [[-6.2, 2.9, z], [-7, 2.9, z], [-7.5, 4.1, z], [-6.95, 4.1, z]], da = deriva(.09), db = deriva(-.09);
  quad(da[1], da[0], da[3], da[2], R, luce); quad(db[0], db[1], db[2], db[3], R, luce); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(da[i], da[j], db[j], db[i], R, luce); }
  for (const z of [.1, -.1]) for (const [w, a] of [[.42, .13], [.13, .42]]) box(-6.92, 3.5, z, w, a, .03, W, luce);
  box(-5.1, 2.2, 0, .55, .07, 3, R, luce); for (const z of [-1.5, 1.5]) box(-5.2, 2.35, z, .75, .8, .06, W, luce);
  // Pattini.
  for (const z of [-1.12, 1.12]) { box(.1, .06, z, 3.9, .1, .1, '#50585c'); box(2.15, .16, z, .4, .1, .1, '#50585c'); for (const x of [1.1, -1]) box(x, .38, z * .8, .09, .62, .5, '#50585c'); }
  // Logo sulle due fiancate, steso sulle facce della fusoliera: i triangoli lunghi si dividono, così non entrano nella lamiera.
  const pelle = (x, y) => {
    let k = 0; while (k < sez.length - 2 && x < sez[k + 1][0]) k++;
    const f = (sez[k][0] - x) / (sez[k][0] - sez[k + 1][0]), v = i => { const a = punto(k, i), b = punto(k + 1, i); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
    for (let i = -3; i < 3; i++) { const a = v(i), b = v(i + 1); if (y <= b[0] || i === 2) return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
  };
  const mis = .0007, cx = -.45, cy = 1.13;
  for (const [colore, fuori, ...anelli] of LOGO_REGA) {
    const [bordo, ...fori] = anelli.map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new T.Vector2(a[i] * mis, a[i + 1] * mis)); return r; });
    if (T.ShapeUtils.isClockWise(bordo)) bordo.reverse(); for (const f of fori) if (!T.ShapeUtils.isClockWise(f)) f.reverse();
    const tutti = [bordo, ...fori].flat();
    const stendi = (a, b, c, n) => {
      const l = [[a, b, c], [b, c, a], [c, a, b]].map(t => [Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y), t]).sort((p, q) => q[0] - p[0])[0];
      if (l[0] > .2 && n < 7) { const [p, q, r] = l[1], m = p.clone().add(q).multiplyScalar(.5); stendi(p, m, r, n + 1); stendi(m, q, r, n + 1); return; }
      const su = (p, z) => { const x = cx + p.x * z, y = cy + p.y; return [x, y, z * (pelle(x, y) + fuori)]; };
      tri(su(a, 1), su(b, 1), su(c, 1), colore, luce); tri(su(a, -1), su(b, -1), su(c, -1), colore, luce); // mezzo giro: il verso non cambia
    };
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(bordo, fori)) stendi(tutti[a], tutti[b], tutti[c], 0);
  }
  // Luci di navigazione, faro e lampeggiante.
  box(-5.2, 2.8, 1.5, .12, .1, .1, '#38c26a', [.1, 1.3, .3]); box(-5.2, 2.8, -1.5, .12, .1, .1, '#e33', [1.4, .05, .05]); box(2.4, .66, 0, .22, .12, .22, '#fff7dd', [1.4, 1.3, 1]); box(-7.2, 4.16, 0, .14, .12, .14, '#e33', [1.5, .06, .05]);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832, c = Math.cos(a), s = Math.sin(a), p = (r, l, y) => [c * r - s * l, 3.38 + y, s * r + c * l];
    for (const [r0, r1, col] of [[.2, 4.7, '#39424a'], [4.7, 5.4, '#e8e4da']]) { quad(p(r0, .13, .05), p(r1, .13, .02), p(r1, -.15, 0), p(r0, -.15, .03), col, [.03, .03, .03]); quad(p(r0, -.15, .02), p(r1, -.15, -.01), p(r1, .13, 0), p(r0, .13, .03), col); } }
  box(0, 3.38, 0, .5, .2, .5, '#3a3f42');
  const giro = { value: 0 }, corpo = new T.Mesh(B.geometria(), materialeLuce(materiale, uNotte, { roughness: .42 }, giro)); corpo.name = '108 · elicottero';
  return { gruppo: corpo, corpo, giro };
}

// Ciclo di 150 s: 60 fermo, avvio del rotore, decollo in verticale, giro largo sul lago, rientro da ovest e posa.
export function rotta108(T, h) {
  const alto = 11, P = PISTA108, ciclo = 150, T0 = 60, SU = 68, VIA = 74, FINE = 134, GIU = 142;
  const punti = [[0, 0, 0], [50, 8, 5], [100, 17, 50], [122, 22, 130], [94, 24, 215], [22, 24, 262], [-52, 24, 222], [-88, 21, 130], [-86, 13, 48], [-46, 4, 3], [0, 0, 0]].map(([x, y, z]) => new T.Vector3(P.x + x, P.y + alto + y, P.z + z));
  const curva = new T.CatmullRomCurve3(punti, false, 'centripetal'), liscio = t => t * t * (3 - 2 * t), p = new T.Vector3(), d = new T.Vector3(), d2 = new T.Vector3();
  curva.arcLengthDivisions = 400; curva.getLengths();
  let angolo = 0, prima = null;
  const posa = (secondi, e) => {
    const t = ((secondi % ciclo) + ciclo) % ciclo, g = e.gruppo; let giri = 0, rollio = 0, becco = 0, rotta = 0;
    if (t < T0 || t >= GIU + 6) p.set(P.x, P.y, P.z);
    else if (t < SU) { p.set(P.x, P.y, P.z); giri = (t - T0) / (SU - T0); }
    else if (t < VIA) { giri = 1; p.set(P.x, P.y + alto * liscio((t - SU) / (VIA - SU)), P.z); }
    else if (t < FINE) {
      giri = 1; const u = (t - VIA) / (FINE - VIA), a = .14; // partenza e arrivo graduali
      const s = u < a ? u * u / (2 * a) : u > 1 - a ? 1 - a - (1 - u) ** 2 / (2 * a) : u - a / 2, w = Math.min(1, Math.max(0, s / (1 - a)));
      curva.getPointAt(w, p); curva.getTangentAt(Math.min(1, w), d); curva.getTangentAt(Math.min(1, w + .012), d2);
      rotta = Math.atan2(-d.z, d.x); let g2 = Math.atan2(-d2.z, d2.x) - rotta; g2 = Math.atan2(Math.sin(g2), Math.cos(g2));
      const v = Math.min(1, u / a, (1 - u) / a); rollio = Math.max(-.32, Math.min(.32, -g2 * 2.4)) * v; becco = -.1 * v * (u > .8 ? -1 + (1 - u) * 5 * 2 - 0 : 1);
      // agli estremi il muso torna allineato alla pista
      const k = Math.min(1, u / .05, (1 - u) / .05); rotta = Math.atan2(Math.sin(rotta), Math.cos(rotta)) * k;
    }
    else if (t < GIU) { giri = 1; p.set(P.x, P.y + alto * (1 - liscio((t - FINE) / (GIU - FINE))), P.z); }
    else { p.set(P.x, P.y, P.z); giri = 1 - (t - GIU) / 6; }
    g.position.copy(p); g.rotation.set(-rollio, rotta, becco, 'YZX');
    const dt = prima === null ? 0 : Math.max(0, Math.min(.1, secondi - prima)); prima = secondi;
    angolo = (angolo + dt * giri * 21) % 6.2832; e.giro.value = angolo;
    // La città blocca le matrici degli oggetti fermi: qui si aggiornano a mano.
    g.updateMatrix(); g.updateMatrixWorld(true);
    return giri;
  };
  return { posa, curva, ciclo, fasi: { T0, SU, VIA, FINE, GIU } };
}
