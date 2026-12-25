// Compito 94: le altre 16 attività di City Lab 2 (non del laboratorio) con lo stesso negozio dei 5 del laboratorio:
// tema della facciata, prodotti 3D in vetrina, interno disegnato nelle proporzioni vere e personale in divisa.
// Le chiavi sono i nomi di aziende.json in minuscolo; un'azienda nuova usa il tema scelto da temaPerTipo93().
const LEGNO = '#a9794a', LEGNO2 = '#8a5f38', ACCIAIO = '#aeb6be', NERO = '#23272c', BIANCO = '#f5f6f4', PANNA = '#f1e7d3', VERDE = '#4c8a4a', OTTONE = '#c9a24a';

const T = (id, o = {}) => ({
  id, tipoInterno: 'n93_' + id, bandiera: false, colore: '#3b4a5c', testo: '#ffffff',
  cornice: '#e6dfd0', base: '#4a4f55', deck: '#e9e4d8', telaio: '#2a2f35', montante: '#2a2f35', vetro: '#dcecf5', luce: '#ffe2a8', soglia: 0.42,
  ...o, ST: { telaio: '#f4efe4', pietra: '#ddd3c0', accento: '#8a7a5c', ringhiera: null, ww: 1.3, persiane: null, ...(o.ST || {}) }
});

export const TEMI_93 = {
  'ferramenta bernasconi sa': T('ferramenta', { base: '#5b5f64', cornice: '#e8e0d2' }),
  'tipografia ceresio sa': T('tipografia', { cornice: '#e9edf1', ST: { telaio: '#3a4652', ww: 1.5 } }),
  'studio fiduciario rezzonico & partner sagl': T('fiduciaria', { soglia: 0.14, cornice: '#c9d0d6', base: '#8d959c', ST: { telaio: '#2a313a', pietra: '#aab4bc', accento: '#1f3b57', ww: 1.7 } }),
  'ristorante al ponte sagl': T('ristorante', { cornice: PANNA, base: '#5c2318', telaio: '#4a2a1a', montante: '#d9b98a', tenda: ['#7a2e1f', '#f4ead5'], vasi: true, ST: { persiane: '#5b7a3e', ringhiera: '#2e2b28', ww: 1.2 } }),
  'garage valmara sa': T('garage', { soglia: 0.14, base: '#6a6f75', cornice: '#cfd4d8', ST: { telaio: '#2a2f35', ww: 1.6 } }),
  'hotel riva verbano sagl': T('hotel', { cornice: OTTONE, base: '#0a4d4d', telaio: '#3b2c1c', montante: OTTONE, soglia: 0.14, vasi: true, lanterne: true, pensilina: true, ST: { telaio: '#fbf8f0', pietra: '#d9e2de', accento: OTTONE, ringhiera: '#2b2f31', ringhiere: 'tutte', ww: 1.45 } }),
  'panetteria fontana sagl': T('panetteria', { cornice: PANNA, base: '#6b4520', telaio: '#c8a170', montante: '#c8a170', tenda: ['#f4ead5', '#8a5a2b'], ST: { persiane: '#7a5a38', ringhiera: '#2e2b28', ww: 1.2 } }),
  'elettro brenni sa': T('elettro', { cornice: '#e4ebf3', base: '#0f468a', ST: { telaio: '#34404c', ww: 1.5 } }),
  'boutique lavizzari sagl': T('boutique', { testo: '#d8b25a', soglia: 0.14, cornice: '#d8b25a', base: '#0c0c0c', montante: '#d8b25a', lanterne: true, ST: { telaio: '#1d1d1d', pietra: '#e2dbcd', accento: '#d8b25a', ringhiera: '#1d1d1d', ww: 1.3 } }),
  'falegnameria cattaneo sa': T('falegnameria', { cornice: '#d8b98a', base: '#54391f', telaio: LEGNO2, montante: LEGNO, ST: { persiane: '#6d4c2f', ww: 1.3 } }),
  'farmacia morbio sagl': T('farmacia', { cornice: BIANCO, base: '#166b2f', montante: BIANCO, telaio: BIANCO, deck: BIANCO, luce: '#eafff0', croce: true, ST: { persiane: '#4f7d57', ringhiera: '#2e3230', ww: 1.2 } }),
  'agenzia viaggi gottardo sa': T('viaggi', { testo: '#1d1d1d', cornice: BIANCO, base: '#b88300', ST: { telaio: '#6b5320', ringhiera: '#3a3428', ww: 1.3 } }),
  'vivaio morcote sagl': T('vivaio', { cornice: '#dfe8d2', base: '#6b4a30', telaio: '#d9e2d0', montante: '#d9e2d0', vasi: true, ST: { persiane: '#4f7d4a', ww: 1.3 } }),
  'trasporti leventina sa': T('trasporti', { soglia: 0.14, cornice: '#dfe4ea', base: '#5c656e', ST: { telaio: '#2a313a', ww: 1.7 } }),
  'centro fitness monte brè sagl': T('fitness', { soglia: 0.14, cornice: '#2a2d31', base: '#2a2d31', luce: '#fff0d8', ST: { telaio: '#2a2d31', ww: 1.7 } }),
  'centro estetico bellavista sagl': T('estetica', { cornice: '#f7e9ef', base: '#8c4663', telaio: '#f7e9ef', montante: '#f7e9ef', deck: '#fbf3f6', tenda: ['#f7e9ef', '#b0607e'], ST: { persiane: '#c98aa2', ringhiera: '#4a3a42', ww: 1.2 } })
};
export const CHIAVI_93 = Object.keys(TEMI_93);
export const TIPI_93 = [...new Set(CHIAVI_93.map((k) => TEMI_93[k].tipoInterno))];

const REGOLE = [[/hotel|albergo/, 'hotel riva verbano sagl'], [/ristor|osteri|pizz|grotto|bar\b|caff/, 'ristorante al ponte sagl'], [/panett|pasticc|aliment/, 'panetteria fontana sagl'],
  [/garage|officin|auto/, 'garage valmara sa'], [/tipogr|stampa|librer|cartol/, 'tipografia ceresio sa'], [/fiduc|studio|banca|assicur|notai/, 'studio fiduciario rezzonico & partner sagl'],
  [/elettr|informat/, 'elettro brenni sa'], [/moda|boutique|sartor|abbigl/, 'boutique lavizzari sagl'], [/falegn|mobil/, 'falegnameria cattaneo sa'], [/farmac|ottic|erbor/, 'farmacia morbio sagl'],
  [/viagg|turis/, 'agenzia viaggi gottardo sa'], [/vivai|fior|giard/, 'vivaio morcote sagl'], [/trasp|logist/, 'trasporti leventina sa'], [/fitness|palestr|sport/, 'centro fitness monte brè sagl'],
  [/estet|benesser|parrucch/, 'centro estetico bellavista sagl']];
export function temaPerTipo93(chiave, tipo = '') {
  if (TEMI_93[chiave]) return TEMI_93[chiave];
  const t = (tipo + ' ' + chiave).toLowerCase();
  return TEMI_93[(REGOLE.find(([r]) => r.test(t)) || [0, 'ferramenta bernasconi sa'])[1]];
}

// ---------- Prodotti in vetrina. k: B scatola, C cilindro, S sfera (coordinate rispetto al centro della vetrina e al ripiano). ----------
const manichino = (k, x, abito, sotto, testa = '#e8ddcf') => {
  k.C(.15, .17, .04, 10, '#8f949a', x, .02, 0); k.C(.018, .018, .5, 5, '#8f949a', x, .28, 0);
  if (sotto) { k.C(.07, .06, .56, 7, sotto, x - .08, .42, 0); k.C(.07, .06, .56, 7, sotto, x + .08, .42, 0); }
  else k.C(.13, .25, .56, 10, abito, x, .5, 0);
  k.C(.17, .13, .46, 9, abito, x, .98, 0); k.C(.05, .045, .44, 6, abito, x - .2, .96, 0, 0, 0, -.16); k.C(.05, .045, .44, 6, abito, x + .2, .96, 0, 0, 0, .16);
  k.C(.045, .05, .1, 6, testa, x, 1.25, 0); k.S(.095, testa, x, 1.37, 0);
};
const vaso = (k, x, r, fiore, h = .24, z = 0) => {
  k.C(r, r * .72, r * 1.7, 8, '#b8613a', x, r * .85, z); k.S(r * 1.25, '#4f8f45', x, r * 1.7 + h * .45, z);
  if (fiore) for (const [a, b] of [[-.8, .9], [.7, 1.1], [0, 1.6], [-.2, .5]]) k.S(r * .42, fiore, x + a * r, r * 1.7 + h * .4 + b * r * .7, z + r * .7);
};
const pianta = (k, x, h = 1.1) => {
  k.C(.17, .13, .32, 8, '#e9e4da', x, .16, 0); k.C(.02, .03, h * .5, 5, '#6b4a30', x, .3 + h * .25, 0);
  for (const [a, b, r] of [[-.12, .55, .17], [.13, .62, .18], [0, .82, .19], [-.05, 1, .13]]) k.S(r, b > .7 ? '#5d9a52' : '#477f43', x + a, .1 + h * b, (a > 0 ? .03 : -.03));
};
const valigia = (k, x, w, h, col, z = 0) => { k.B(w, h, .2, col, x, h / 2 + .03, z); for (const y of [.28, .72]) k.B(w + .01, .025, .21, '#00000033'.slice(0, 7), x, h * y, z); k.B(w * .3, .03, .04, NERO, x, h + .08, z); for (const s of [-1, 1]) k.B(.02, .07, .03, NERO, x + s * w * .15, h + .05, z); };
const quadro = (k, x, y, w, h, fondo, segni) => { k.B(w + .06, h + .06, .03, '#4a4038', x, y, -.1); k.B(w, h, .02, fondo, x, y, -.08); for (const [dx, dy, ww, hh, c] of segni) k.B(ww * w, hh * h, .012, c, x + dx * w, y + dy * h, -.066); };
const ripiano = (k, x, y, w, col = LEGNO) => { k.B(w, .035, .22, col, x, y, -.02); };

const KIT = {
  ferramenta(k, l) {
    if (l < 0) {
      [['#d23b2e', -1.1, .13], ['#2f6fb0', -.82, .13], ['#e6b422', -.96, .39]].forEach(([c, x, y]) => { k.C(.13, .13, .24, 10, BIANCO, x, y, 0); k.C(.132, .132, .13, 10, c, x, y, 0); k.C(.135, .135, .02, 10, ACCIAIO, x, y + .12, 0); k.r('Vernice', x, y); });
      k.B(1.5, .78, .03, '#d9c7a4', .35, 1.12, -.1); // pannello attrezzi
      for (let i = 0; i < 3; i++) { const x = -.2 + i * .24; k.B(.035, .42, .03, LEGNO, x, 1.05, -.06); k.B(.17, .075, .05, '#5a6168', x, 1.28, -.05); k.r('Martello', x, 1.1); }
      for (let i = 0; i < 3; i++) { const x = .55 + i * .17; k.B(.045, .4 + i * .05, .02, ACCIAIO, x, 1.08, -.06); k.C(.055, .055, .025, 8, ACCIAIO, x, 1.3 + i * .025, -.06, Math.PI / 2); k.r('Chiave inglese', x, 1.1); }
      k.B(.5, .22, .22, '#c9352b', .1, .11, .01); k.B(.3, .03, .04, NERO, .1, .27, .01); k.r('Cassetta attrezzi', .1, .15);
      k.B(.26, .11, .1, '#f0a51e', .8, .32, .02); k.B(.08, .22, .09, NERO, .88, .16, .02); k.C(.02, .03, .14, 6, ACCIAIO, .6, .33, .02, 0, 0, Math.PI / 2); k.r('Trapano', .8, .25);
    } else {
      for (const s of [-1, 1]) k.B(.045, 1.7, .05, ACCIAIO, -.95 + s * .2, .86, -.05, 0, 0, s * .03); for (let i = 0; i < 6; i++) k.B(.42 - i * .015, .035, .05, '#c4cbd1', -.95, .2 + i * .27, -.05); k.r('Scala', -.95, .9);
      ripiano(k, .35, .56, 1.7); ripiano(k, .35, 1.04, 1.7); for (const s of [-1, 1]) k.B(.04, 1.12, .22, LEGNO2, .35 + s * .85, .56, -.02);
      const c = ['#d23b2e', '#2f6fb0', '#e6b422', '#3d8a4f', '#7a8088']; for (let i = 0; i < 6; i++) { k.B(.2, .15, .17, c[i % 5], -.33 + i * .27, .65, 0); k.B(.12, .06, .18, BIANCO, -.33 + i * .27, .64, 0); k.r('Minuteria', -.33 + i * .27, .65); }
      for (let i = 0; i < 4; i++) { k.C(.09, .09, .2, 9, c[(i + 2) % 5], -.2 + i * .37, 1.16, 0); k.C(.05, .05, .04, 8, NERO, -.2 + i * .37, 1.28, 0); }
      k.C(.16, .13, .28, 10, '#6f7a84', -.05, .15, .02); k.C(.14, .14, .1, 12, '#e98a1e', .7, .08, .02); k.C(.07, .07, .11, 10, NERO, .7, .08, .02); k.r('Nastro e secchi', .3, .15);
    }
  },
  tipografia(k, l) {
    const pile = (x, c) => { for (let i = 0; i < 5; i++) k.B(.36, .05, .24, i % 2 ? BIANCO : c, x + (i % 2) * .01, .03 + i * .055, 0); k.r('Stampati', x, .2); };
    if (l < 0) {
      quadro(k, -.85, 1.25, .56, .78, '#2f6fb0', [[0, .22, .7, .1, BIANCO], [0, -.12, .6, .4, '#f2b632'], [0, -.4, .5, .05, BIANCO]]); quadro(k, -.1, 1.25, .56, .78, '#f3efe6', [[0, .1, .74, .5, '#d2453a'], [0, -.32, .6, .06, NERO], [0, -.42, .4, .04, NERO]]); quadro(k, .65, 1.25, .56, .78, '#e85d8a', [[-.12, .1, .4, .3, '#f7d8e3'], [.12, -.12, .4, .3, '#7a2f8f'], [0, .4, .6, .06, BIANCO]]);
      ['Manifesto', 'Locandina', 'Poster'].forEach((n, i) => k.r(n, -.85 + i * .75, 1.25)); pile(-1, '#2f6fb0'); pile(-.45, '#e6b422'); pile(.1, '#d2453a');
      for (let i = 0; i < 4; i++) { k.C(.045, .045, .5, 8, ['#29a8df', '#e23b86', '#f3cf2a', '#2b2b2e'][i], .65 + i * .13, .27, 0); k.r('Rotolo', .65 + i * .13, .3); }
    } else {
      k.B(1.35, .5, .24, '#d9dee3', -.35, .28, 0); k.B(1.35, .12, .25, '#2f5d8a', -.35, .59, 0); k.B(.5, .26, .22, '#39424c', -.75, .78, 0); k.B(.3, .13, .02, '#9fd3f0', -.75, .82, .115); k.C(.06, .06, .5, 10, NERO, .05, .72, 0, 0, 0, Math.PI / 2); k.B(.5, .02, .2, BIANCO, .55, .5, .02, 0, 0, -.2); k.r('Stampante digitale', -.35, .5);
      ripiano(k, .1, 1.2, 2.1); const c = ['#2f5d8a', '#c9352b', '#3d8a4f', '#e6b422', '#7a4d9a', '#e98a1e', '#29a8df']; for (let i = 0; i < 12; i++) { k.B(.1, .26 + (i % 3) * .04, .16, c[i % 7], -.75 + i * .145, 1.36 + (i % 3) * .02, -.02); if (i % 3 === 0) k.r('Catalogo', -.75 + i * .145, 1.36); }
      for (let i = 0; i < 3; i++) { k.C(.05, .042, .1, 9, [BIANCO, '#29a8df', '#e23b86'][i], .7 + i * .17, .07, .03); k.r('Tazza stampata', .7 + i * .17, .07); }
    }
  },
  fiduciaria(k, l) {
    if (l < 0) {
      pianta(k, -1.12, 1.25); k.B(1.25, .05, .26, '#5a4030', .1, .74, 0); for (const s of [-1, 1]) k.B(.05, .72, .24, '#3f2d22', .1 + s * .58, .36, 0);
      k.B(.46, .29, .03, NERO, -.12, 1, -.03); k.B(.41, .24, .012, '#a9d0ea', -.12, 1, -.01); k.B(.05, .1, .05, ACCIAIO, -.12, .81, -.03); k.B(.26, .05, .2, BIANCO, .45, .79, 0); k.B(.26, .05, .2, '#dfe5ea', .46, .84, 0); k.C(.05, .06, .03, 8, OTTONE, .62, .78, 0);
      ['Scrivania', 'Computer', 'Pratiche'].forEach((n, i) => k.r(n, -.1 + i * .3, .8)); quadro(k, 1.02, 1.3, .42, .56, BIANCO, [[0, .28, .7, .07, '#1f3b57'], [0, .08, .8, .03, '#8a949e'], [0, -.04, .8, .03, '#8a949e'], [.2, -.28, .22, .16, OTTONE]]); k.r('Certificato', 1.02, 1.3);
    } else {
      k.B(1.7, 1.45, .2, '#6b4d38', -.3, .74, -.04); const c = ['#1f3b57', '#7a2e1f', '#2f5f4a', '#8a949e', '#c9b27a'];
      for (let r = 0; r < 3; r++) { k.B(1.62, .4, .02, '#d9cbb8', -.3, .28 + r * .46, .065); for (let i = 0; i < 11; i++) k.B(.1, .32, .12, c[(i * 2 + r) % 5], -1.02 + i * .143, .25 + r * .46, .08); k.r('Raccoglitori', -.3, .3 + r * .46); }
      k.C(.24, .22, .1, 12, '#2f4a63', .95, .42, .01); k.B(.46, .5, .07, '#2f4a63', .95, .72, -.09); k.C(.03, .03, .34, 6, ACCIAIO, .95, .2, .01); k.C(.2, .22, .03, 10, ACCIAIO, .95, .02, .01); k.r('Poltrona', .95, .6);
    }
  },
  ristorante(k, l) {
    const tavolo = (x) => {
      k.C(.4, .4, .03, 14, BIANCO, x, .74, 0); k.C(.41, .43, .14, 14, '#b23a2c', x, .67, 0); k.C(.035, .035, .6, 6, NERO, x, .32, 0); k.C(.2, .22, .03, 10, NERO, x, .02, 0);
      for (const s of [-1, 1]) { k.C(.11, .09, .015, 12, BIANCO, x + s * .2, .765, .03); k.C(.035, .02, .07, 8, '#cfe3ea', x + s * .08, .86, -.03); k.C(.008, .008, .08, 4, '#cfe3ea', x + s * .08, .8, -.03); }
      k.C(.03, .035, .1, 6, '#e7d7a8', x, .81, .04); k.S(.025, '#f2a83a', x, .88, .04); k.r('Tavolo apparecchiato', x, .78);
      for (const s of [-1, 1]) { k.B(.05, .9, .22, LEGNO2, x + s * .58, .45, 0); k.B(.2, .05, .22, LEGNO, x + s * .5, .46, 0); }
    };
    if (l < 0) { tavolo(-.55); quadro(k, .72, 1.12, .62, .86, '#2b2f2c', [[0, .36, .6, .07, '#f2e6c8'], [-.06, .16, .6, .03, BIANCO], [-.1, .04, .5, .03, BIANCO], [-.04, -.08, .64, .03, BIANCO], [-.12, -.2, .46, .03, BIANCO], [0, -.36, .5, .06, '#e6b422']]); k.B(.04, .7, .04, LEGNO, .5, .34, -.08); k.B(.04, .7, .04, LEGNO, .94, .34, -.08); k.r('Menù del giorno', .72, 1.1); }
    else {
      tavolo(.6); k.B(1.05, 1.1, .2, '#6b4527', -.7, .56, -.04); const c = ['#3b5f2e', '#6b1f2b', '#2d3a2a', '#b98a2c'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = -1.1 + i * .16; k.C(.04, .042, .24, 8, c[(i + r) % 4], x, .24 + r * .5, .07); k.C(.015, .03, .1, 6, c[(i + r) % 4], x, .41 + r * .5, .07); if (i % 2) k.r('Bottiglia di vino', x, .3 + r * .5); }
      k.B(1.1, .04, .24, LEGNO, -.7, 1.12, -.03); for (let i = 0; i < 3; i++) { k.C(.09, .07, .1, 8, '#b8613a', -1 + i * .3, 1.2, 0); k.S(.12, '#5d8f48', -1 + i * .3, 1.32, 0); }
    }
  },
  garage(k, l) {
    const gomma = (x, y, r = .3) => { k.C(r, r, .18, 18, '#26282b', x, y, 0, Math.PI / 2); k.C(r * .62, r * .62, .19, 14, '#c3cad0', x, y, 0, Math.PI / 2); for (let i = 0; i < 5; i++) k.B(.045, r * .56, .2, '#8e979f', x + Math.sin(i * 1.2566) * r * .3, y + Math.cos(i * 1.2566) * r * .3, 0, 0, 0, -i * 1.2566); k.C(r * .14, r * .14, .2, 8, NERO, x, y, 0, Math.PI / 2); k.r('Pneumatico', x, y); };
    if (l < 0) { gomma(-1, .31); gomma(-.36, .31); gomma(-.68, .86); const c = ['#d35400', '#2f6fb0', '#e6b422']; ripiano(k, .72, .6, 1.05, ACCIAIO); ripiano(k, .72, 1.12, 1.05, ACCIAIO); for (const s of [-1, 1]) k.B(.04, 1.25, .2, '#6f7a84', .72 + s * .52, .62, -.02); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { k.B(.16, .25, .11, c[(i + r) % 3], .36 + i * .24, [.13, .74, 1.26][r], 0); k.C(.025, .03, .05, 6, NERO, .4 + i * .24, [.28, .89, 1.41][r], 0); if (!(i % 2)) k.r('Olio motore', .36 + i * .24, [.13, .74, 1.26][r]); } }
    else { k.B(.95, .95, .22, '#c9352b', -.75, .5, 0); for (let i = 0; i < 4; i++) { k.B(.87, .19, .02, '#e04a3d', -.75, .17 + i * .22, .115); k.B(.5, .025, .03, ACCIAIO, -.75, .2 + i * .22, .13); } k.r('Carrello attrezzi', -.75, .5); k.B(.5, .3, .02, '#9fc3dc', -.75, 1.35, -.06); k.B(.56, .36, .03, NERO, -.75, 1.35, -.08); k.r('Diagnosi motore', -.75, 1.3); gomma(.35, .3); k.B(.36, .24, .18, NERO, .98, .13, 0); k.B(.36, .05, .185, '#d35400', .98, .24, 0); for (const s of [-1, 1]) k.C(.025, .025, .05, 6, s < 0 ? '#c9352b' : '#2f6fb0', .98 + s * .1, .29, 0); k.r('Batteria', .98, .15); quadro(k, .75, 1.35, .8, .5, '#f3efe6', [[0, .3, .8, .16, '#d35400'], [0, -.05, .7, .1, NERO], [0, -.26, .5, .08, '#8a949e']]); k.r('Servizio gomme', .75, 1.35); }
  },
  hotel(k, l) {
    const poltrona = (x, c) => { k.B(.62, .2, .24, c, x, .32, .01); k.B(.62, .46, .08, c, x, .6, -.09); for (const s of [-1, 1]) k.B(.1, .34, .25, c, x + s * .33, .38, .01); k.B(.46, .05, .2, '#e9dcc0', x, .44, .03); for (const s of [-1, 1]) k.C(.02, .015, .2, 5, OTTONE, x + s * .28, .1, .05); k.r('Poltrona della hall', x, .45); };
    if (l < 0) {
      poltrona(-.85, '#0e6b6b'); poltrona(.55, '#0e6b6b'); k.C(.21, .21, .03, 14, '#f0ebe0', -.15, .46, .02); k.C(.02, .02, .44, 6, OTTONE, -.15, .23, .02); k.C(.13, .15, .02, 10, OTTONE, -.15, .02, .02); k.C(.05, .035, .12, 8, '#dfe9ea', -.15, .54, .02); for (const [a, b] of [[-.05, .66], [.05, .68], [0, .74]]) k.S(.05, '#e88aa4', -.15 + a, b, .02); k.r('Tavolino con fiori', -.15, .5);
      k.C(.16, .2, .26, 12, '#f6e6bd', 1.14, 1.5, 0); k.C(.016, .016, 1.4, 6, OTTONE, 1.14, .7, 0); k.C(.14, .15, .03, 10, OTTONE, 1.14, .02, 0); k.r('Lampada', 1.14, 1.4);
    } else {
      k.B(1, .06, .25, '#7a2230', -.5, .16, 0); for (const s of [-1, 1]) { k.C(.018, .018, 1.35, 6, OTTONE, -.5 + s * .47, .84, 0); k.C(.05, .05, .05, 8, NERO, -.5 + s * .4, .06, .06, Math.PI / 2); k.r('Carrello portabagagli', -.5 + s * .4, .5); } k.C(.018, .018, .96, 6, OTTONE, -.5, 1.51, 0, 0, 0, Math.PI / 2);
      k.B(.42, .5, .2, '#8a5a34', -.72, .45, 0); k.B(.34, .36, .19, '#2f4a63', -.28, .38, 0); k.B(.38, .24, .18, '#b98a56', -.7, .83, 0); for (const x of [-.82, -.62]) k.B(.03, .51, .205, '#5a3820', x, .45, 0); ['Valigia in pelle', 'Trolley', 'Borsone'].forEach((n, i) => k.r(n, -.72 + i * .2, .5));
      pianta(k, .55, 1.5); k.B(.42, .62, .03, '#0e6b6b', 1.08, 1.12, -.04); k.B(.36, .06, .02, OTTONE, 1.08, 1.3, -.02); for (let i = 0; i < 4; i++) k.S(.022, OTTONE, .97 + i * .073, 1.2, -.02); for (let i = 0; i < 3; i++) k.B(.28, .025, .02, BIANCO, 1.08, 1.06 - i * .08, -.02); k.C(.016, .016, .85, 6, OTTONE, 1.08, .42, -.04); k.C(.13, .14, .03, 10, OTTONE, 1.08, .02, -.02); k.r('Cartello quattro stelle', 1.08, 1.1);
    }
  },
  panetteria(k, l) {
    const pane = (x, y) => { k.C(.075, .075, .2, 8, '#c98a3f', x, y, .02, 0, 0, Math.PI / 2); for (const s of [-1, 1]) k.S(.074, '#c98a3f', x + s * .1, y, .02); for (const s of [-.06, 0, .06]) k.B(.015, .02, .1, '#f0d59a', x + s, y + .07, .02); k.r('Pagnotta', x, y); };
    if (l < 0) { for (let r = 0; r < 3; r++) { k.B(2.3, .04, .25, LEGNO, -.05, .02 + r * .44, 0); k.B(2.3, .09, .02, LEGNO2, -.05, .06 + r * .44, .12); for (let i = 0; i < 5; i++) r === 2 ? null : pane(-.95 + i * .45, .14 + r * .44); } for (const s of [-1, 1]) k.B(.05, 1.0, .25, LEGNO2, -.05 + s * 1.15, .5, 0); for (let i = 0; i < 7; i++) k.C(.035, .035, .62, 7, '#d39a4c', -.85 + i * .09, 1.18, 0, 0, 0, (i - 3) * .05); k.C(.36, .28, .3, 10, '#b58a54', -.58, 1.05, 0); k.r('Baguette', -.58, 1.2); for (let i = 0; i < 4; i++) { k.C(.06, .11, .09, 5, '#dba251', .25 + i * .22, .97, .02, 0, i, 0); k.r('Cornetto', .25 + i * .22, .97); } }
    else { const torta = (x, y, c, g) => { k.C(.19, .19, .02, 14, BIANCO, x, y, 0); k.C(.025, .03, .12, 6, BIANCO, x, y - .07, 0); k.C(.15, .15, .12, 14, c, x, y + .07, 0); k.C(.152, .152, .03, 14, g, x, y + .14, 0); for (let i = 0; i < 6; i++) k.S(.022, '#d2324a', x + Math.sin(i * 1.047) * .11, y + .17, Math.cos(i * 1.047) * .1); k.r('Torta', x, y); }; k.B(2.3, .5, .24, '#efe4cf', .05, .25, 0); k.B(2.3, .04, .26, LEGNO2, .05, .52, 0); torta(-.8, .68, '#6b3e2a', '#f6e7cf'); torta(-.25, .68, '#f4dfb6', '#e88aa4'); torta(.3, .68, '#f6efe0', '#8a4a2c'); for (let i = 0; i < 3; i++) { k.C(.05, .04, .07, 8, '#a5693a', .75 + i * .16, .58, .02); k.S(.055, ['#f7e1ea', '#6b3e2a', '#fff2d0'][i], .75 + i * .16, .64, .02); k.r('Pasticcino', .75 + i * .16, .6); } ripiano(k, .05, 1.3, 2); for (let i = 0; i < 6; i++) { k.C(.06, .06, .16, 9, ['#e6b34a', '#b4452f', '#7a9a45'][i % 3], -.75 + i * .32, 1.4, 0); k.C(.064, .064, .035, 9, PANNA, -.75 + i * .32, 1.49, 0); } }
  },
  elettro(k, l) {
    if (l < 0) { const c = ['#f2c23a', '#e98a1e', '#eef0f2', '#58a0d8']; for (let i = 0; i < 4; i++) { const x = -1.05 + i * .68; k.C(.01, .01, .5, 4, NERO, x, 1.72, 0); k.C(.07, .2, .2, 12, c[i], x, 1.4 - (i % 2) * .12, 0); k.S(.07, '#fff3c4', x, 1.29 - (i % 2) * .12, 0); k.r('Lampada a sospensione', x, 1.4); } for (let i = 0; i < 3; i++) { const x = -.9 + i * .62, q = ['#d2453a', '#2f6fb0', '#3d8a4f'][i]; for (const s of [-1, 1]) k.C(.23, .23, .03, 14, LEGNO, x, .23, s * .1, Math.PI / 2); k.C(.16, .16, .17, 14, q, x, .23, 0, Math.PI / 2); k.r('Bobina di cavo', x, .23); } k.B(.36, .5, .14, '#dfe5ea', 1.03, .26, 0); k.B(.28, .3, .02, '#aeb9c2', 1.03, .28, .075); for (let i = 0; i < 4; i++) k.B(.04, .1, .02, NERO, .93 + i * .066, .32, .09); k.r('Quadro elettrico', 1.03, .3); }
    else { quadro(k, -.65, 1.1, 1.1, .7, '#1f4f8a', Array.from({ length: 15 }, (_, i) => [-.4 + (i % 5) * .2, .32 - Math.floor(i / 5) * .32, .17, .28, i % 2 ? '#2f6fb8' : '#3a7cc6'])); k.r('Pannello solare', -.65, 1.1); k.B(.34, .85, .18, BIANCO, .4, .44, 0); k.B(.2, .16, .02, '#1565c0', .4, .66, .095); k.C(.05, .05, .04, 8, '#7ed957', .4, .5, .09, Math.PI / 2); k.C(.02, .02, .5, 6, NERO, .62, .3, .03); k.r('Colonnina di ricarica', .4, .5); ripiano(k, .95, .62, .62, ACCIAIO); ripiano(k, .95, 1.1, .62, ACCIAIO); for (let i = 0; i < 3; i++) for (const y of [.09, .72, 1.2]) { k.B(.15, .18, .13, ['#e6b422', BIANCO, '#1565c0'][(i + Math.round(y * 3)) % 3], .75 + i * .2, y, 0); if (y > .5) k.r('Materiale elettrico', .75 + i * .2, y); } k.B(.9, .16, .2, '#c9352b', -.65, .1, 0); k.B(.3, .03, .04, NERO, -.65, .22, 0); }
  },
  boutique(k, l) {
    if (l < 0) { manichino(k, -.85, '#8e1f35'); manichino(k, -.1, '#1f2a44', '#c8b48d'); k.B(.46, .5, .22, '#1a1a1a', .75, .25, 0); k.B(.48, .02, .24, '#d8b25a', .75, .51, 0); k.B(.34, .24, .12, '#b98a56', .75, .64, 0); k.C(.1, .1, .02, 12, '#8a5f38', .75, .78, 0, Math.PI / 2); ['Abito lungo', 'Completo sartoriale', 'Borsa'].forEach((n, i) => k.r(n, -.85 + i * .8, .9)); }
    else { k.C(.016, .016, 1.35, 6, '#d8b25a', -.5, 1.42, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) k.C(.016, .016, 1.42, 6, '#d8b25a', -.5 + s * .66, .71, 0); ['#e7d8c0', '#24344f', '#8e1f35', '#3c5a48', '#141414', '#c98aa2'].forEach((c, i) => { const x = -1.02 + i * .21; k.B(.15, .66, .16, c, x, 1.02, 0); k.B(.05, .06, .03, '#d8b25a', x, 1.38, 0); k.r('Capo appeso', x, 1); }); manichino(k, .65, '#e7d8c0'); for (let i = 0; i < 2; i++) { k.B(.2, .06, .09, ['#8e1f35', '#141414'][i], -.8 + i * .4, .06, .03); k.B(.05, .1, .05, ['#8e1f35', '#141414'][i], -.88 + i * .4, .07, .03); k.r('Scarpe', -.8 + i * .4, .06); } }
  },
  falegnameria(k, l) {
    const sedia = (x, c) => { k.B(.42, .045, .24, c, x, .46, 0); for (const s of [-1, 1]) { k.B(.045, .46, .045, c, x + s * .18, .23, .08); k.B(.045, 1, .045, c, x + s * .18, .5, -.09); } for (const y of [.68, .82, .95]) k.B(.34, .07, .025, c, x, y, -.09); k.r('Sedia in legno', x, .6); };
    if (l < 0) { sedia(-1, '#b98a56'); sedia(.95, '#8a5f38'); k.B(1.2, .06, .26, '#c1905a', 0, .76, 0); for (const s of [-1, 1]) k.B(.08, .74, .08, '#a9794a', s * .52, .37, .06); k.C(.13, .08, .1, 12, '#8a5f38', -.2, .84, 0); for (const s of [-.05, .04]) k.S(.05, '#c9352b', -.2 + s, .91, 0); k.B(.28, .2, .02, '#d8b98a', .3, .89, -.03); ['Tavolo massiccio', 'Ciotola tornita', 'Cornice'].forEach((n, i) => k.r(n, -.2 + i * .25, .8)); }
    else { for (let i = 0; i < 6; i++) { k.B(.17, 1.45 + (i % 3) * .1, .04, ['#d9b27c', '#a9794a', '#8a5f38', '#c79a64', '#6b4527', '#e3c496'][i], -1.15 + i * .19, .76, -.07, 0, 0, .02); if (i % 2) k.r('Tavola di legno', -1.15 + i * .19, .8); } k.B(.95, .1, .24, '#b98a56', .55, .7, 0); for (const s of [-1, 1]) k.B(.07, .68, .2, '#8a5f38', .55 + s * .38, .34, 0); k.B(.3, .1, .08, '#d9b27c', .4, .8, 0); k.B(.05, .12, .05, NERO, .45, .9, 0); k.B(.42, .13, .012, ACCIAIO, .78, .84, .02, 0, 0, .1); k.B(.12, .15, .03, '#a9794a', 1.02, .86, .02); k.C(.05, .05, .14, 8, '#e6b422', .15, .82, .02); ['Banco da lavoro', 'Pialla', 'Sega'].forEach((n, i) => k.r(n, .4 + i * .2, .8)); k.C(.12, .12, .3, 9, '#d9b27c', .5, .1, .02, 0, 0, Math.PI / 2); }
  },
  farmacia(k, l) {
    const c = ['#3aa35b', '#4a9bd4', '#e88a3a', '#d9455a', '#8a6fc0']; const G = '#1e8e3e';
    if (l < 0) { for (let r = 0; r < 3; r++) { k.B(2.2, .035, .23, BIANCO, -.05, .4 + r * .42, 0); for (let i = 0; i < 8; i++) { const h = .16 + ((i + r) % 3) * .05; k.B(.15, h, .1, BIANCO, -.95 + i * .26, .42 + r * .42 + h / 2, .02); k.B(.152, h * .4, .102, c[(i + r) % 5], -.95 + i * .26, .42 + r * .42 + h * .35, .02); if (i % 3 === 0) k.r('Medicinale', -.95 + i * .26, .5 + r * .42); } } for (const s of [-1, 1]) k.B(.04, 1.35, .22, '#dfe6e2', -.05 + s * 1.1, .67, -.01); for (let i = 0; i < 5; i++) { k.C(.06, .06, .2, 9, [BIANCO, c[i]][i % 2], -.85 + i * .4, .12, .02); k.C(.03, .03, .06, 7, G, -.85 + i * .4, .25, .02); } }
    else { k.B(.62, .62, .06, BIANCO, -.72, 1.12, -.05); k.B(.46, .16, .05, G, -.72, 1.12, 0); k.B(.16, .46, .05, G, -.72, 1.12, 0); k.r('Croce', -.72, 1.12); k.B(.5, .72, .2, '#e9f3ec', -.72, .36, 0); for (let i = 0; i < 3; i++) { k.C(.05, .055, .2 + i * .03, 9, ['#f6d5dd', '#cfe8f3', '#f8efcf'][i], -.88 + i * .16, .82, .02); k.r('Crema', -.88 + i * .16, .82); } for (const y of [.36, .8, 1.24]) { k.B(1.25, .035, .23, BIANCO, .55, y, 0); for (let i = 0; i < 5; i++) { k.C(.055, .06, .2, 9, c[(i + Math.round(y * 5)) % 5], .08 + i * .235, y + .12, .01); k.C(.035, .035, .05, 7, BIANCO, .08 + i * .235, y + .245, .01); } k.r('Cosmetici', .55, y + .1); } for (const s of [-1, 1]) k.B(.035, 1.3, .22, '#dfe6e2', .55 + s * .63, .65, -.01); k.B(.7, .2, .18, '#4a9bd4', .55, .1, 0); }
  },
  viaggi(k, l) {
    if (l < 0) { quadro(k, -.78, 1.2, .78, .9, '#6fc3e8', [[0, -.32, 1, .36, '#f0d9a0'], [.05, -.1, 1, .12, '#2f8fc0'], [.28, .3, .2, .16, '#f7c93a'], [-.28, -.08, .05, .4, '#7a5230'], [-.28, .16, .34, .12, '#3f8f4a']]); quadro(k, .12, 1.2, .78, .9, '#f2b58a', [[0, -.36, 1, .28, '#6b4a5c'], [-.02, -.12, .1, .5, '#4a3444'], [-.02, .18, .05, .2, '#4a3444'], [.3, .24, .22, .18, '#fff0c0']]); k.r('Manifesto mare', -.78, 1.2); k.r('Manifesto città', .12, 1.2); valigia(k, -.75, .46, .52, '#c9352b'); valigia(k, -.2, .36, .42, '#2f6fb0'); valigia(k, .3, .42, .6, '#3d8a4f'); ['Valigia rossa', 'Valigia blu', 'Valigia verde'].forEach((n, i) => k.r(n, -.75 + i * .5, .3)); k.C(.14, .16, .04, 10, LEGNO2, 1, .02, 0); k.C(.015, .015, .5, 6, OTTONE, 1, .28, 0); k.S(.24, '#3f93c8', 1, .72, 0); for (const [a, b, r] of [[-.08, .8, .1], [.1, .66, .11], [-.02, .58, .07]]) k.S(r, '#5aa552', 1 + a, b, .13); k.r('Mappamondo', 1, .7); }
    else { const y = 1.3; k.C(.1, .1, 1.1, 12, BIANCO, -.4, y, 0, 0, 0, Math.PI / 2); k.S(.1, BIANCO, .15, y, 0); k.C(.03, .1, .24, 10, BIANCO, -1.06, y, 0, 0, 0, Math.PI / 2); k.B(.24, .02, .5, '#dfe5ea', -.4, y - .03, 0); k.B(.05, .3, .02, '#e0a100', -1.05, y + .16, 0, 0, 0, .3); k.B(.9, .03, .19, '#e0a100', -.4, y, .01); k.C(.012, .012, .55, 5, NERO, -.4, y + .35, 0); k.r('Aereo in volo', -.4, y); quadro(k, .75, 1.2, .78, .9, '#cfe6f5', [[-.2, -.1, .4, .5, '#8aa0b4'], [.18, -.16, .5, .38, '#a3b6c6'], [-.2, .18, .16, .1, BIANCO], [.18, .06, .2, .1, BIANCO], [0, -.4, 1, .2, '#5f9a56']]); k.r('Manifesto montagna', .75, 1.2); k.B(1.1, .42, .22, BIANCO, -.4, .22, 0); k.B(1.12, .04, .24, '#e0a100', -.4, .45, 0); for (let i = 0; i < 6; i++) { k.B(.13, .2, .02, ['#c9352b', '#2f6fb0', '#3d8a4f', '#e98a1e', '#7a4d9a', '#29a8df'][i], -.82 + i * .17, .58, .02, -.25); if (i % 2) k.r('Catalogo viaggi', -.82 + i * .17, .58); } valigia(k, .75, .5, .5, '#e98a1e'); k.C(.3, .02, .14, 12, '#f2c23a', 1.12, .06, .02); }
  },
  vivaio(k, l) {
    const f = ['#e2466a', '#f2c23a', '#9a5fc8', '#f28a3a', '#f7f3ee', '#d93a3a'];
    if (l < 0) { for (let i = 0; i < 5; i++) { vaso(k, -1.05 + i * .5, .13, f[i], .24, .03); k.r('Pianta fiorita', -1.05 + i * .5, .3); } ripiano(k, -.05, .82, 2.3); for (let i = 0; i < 6; i++) { const x = -1 + i * .38; k.C(.1, .075, .16, 8, i % 2 ? '#d9d2c4' : '#b8613a', x, .92, 0); k.S(.14, i % 2 ? '#5d9a52' : '#477f43', x, 1.1, 0); if (i % 2) for (const s of [-1, 1]) k.S(.045, f[i], x + s * .07, 1.16, .1); k.r('Vaso', x, 1); } for (const s of [-1, 1]) k.B(.045, .82, .2, LEGNO2, -.05 + s * 1.12, .41, -.02); }
    else { pianta(k, -1.05, 1.45); pianta(k, 1.08, 1.6); k.C(.14, .16, .3, 10, '#3f8a56', -.35, .15, .02); k.C(.02, .03, .36, 6, '#3f8a56', -.12, .27, .02, 0, 0, -.9); k.C(.045, .02, .05, 7, '#3f8a56', .03, .37, .02, 0, 0, -.9); k.r('Innaffiatoio', -.3, .2); for (let i = 0; i < 2; i++) { k.B(.4, .13, .24, i ? '#7a5230' : '#3d8a4f', .45, .08 + i * .14, 0); k.B(.26, .06, .245, BIANCO, .45, .08 + i * .14, 0); } k.r('Terriccio', .45, .2); for (let i = 0; i < 3; i++) { const x = -.55 + i * .5; k.C(.008, .008, .5, 4, '#6b5a44', x, 1.72, 0); k.C(.17, .1, .15, 9, '#8a5f38', x, 1.42, 0); k.S(.17, '#5d9a52', x, 1.5, 0); for (const s of [-1, 0, 1]) k.S(.05, f[i], x + s * .1, 1.44 - Math.abs(s) * .04, .13); k.r('Cesto appeso', x, 1.45); } for (const [x, h] of [[.8, .95], [.88, .85]]) { k.B(.03, h, .03, LEGNO, x, h / 2 + .06, -.08); k.B(.13, .15, .03, ACCIAIO, x, .09, -.08); } }
  },
  trasporti(k, l) {
    const pacco = (x, y, w, h) => { k.B(w, h, .22, '#c29a66', x, y + h / 2, 0); k.B(.05, h + .005, .225, '#e6d3a8', x, y + h / 2, 0); k.B(w * .3, h * .22, .01, BIANCO, x + w * .28, y + h * .7, .115); k.r('Pacco', x, y + h / 2); };
    if (l < 0) { for (const y of [.03, .13]) k.B(1.5, .03, .26, LEGNO, -.5, y, 0); for (const x of [-1.15, -.5, .15]) k.B(.12, .08, .24, LEGNO2, x, .08, 0); pacco(-.95, .15, .5, .4); pacco(-.38, .15, .56, .34); pacco(.08, .15, .3, .3); pacco(-.75, .55, .44, .3); pacco(-.28, .49, .4, .36); pacco(-.5, .85, .4, .26); k.B(.4, .03, .24, '#d23b2e', .85, .05, 0); for (const s of [-1, 1]) k.C(.018, .018, 1.2, 6, '#d23b2e', .85 + s * .16, .62, -.08); for (const y of [.4, .8, 1.2]) k.B(.33, .03, .03, '#d23b2e', .85, y, -.08); k.C(.08, .08, .05, 10, NERO, .7, .09, .07, Math.PI / 2); k.C(.08, .08, .05, 10, NERO, 1, .09, .07, Math.PI / 2); k.r('Carrello', .85, .6); }
    else { const y = .62; k.B(2.1, .5, .24, '#dfe4ea', 0, .25, 0); k.B(1.25, .44, .2, BIANCO, -.3, y + .24, 0); k.B(1.25, .1, .205, '#2f4a6e', -.3, y + .24, 0); k.B(.36, .4, .2, '#2f4a6e', .6, y + .2, 0); k.B(.1, .16, .205, '#a9d0ea', .7, y + .28, 0); k.B(1.75, .05, .16, NERO, -.05, y, 0); for (const x of [-.75, -.55, .05, .62]) k.C(.085, .085, .22, 12, NERO, x, y - .03, 0, Math.PI / 2); k.r('Modello di camion', 0, y + .2); quadro(k, 0, 1.5, 1.7, .52, '#e8eef4', [[-.3, .1, .22, .4, '#9cc29a'], [.02, .05, .26, .6, '#9cc29a'], [.33, .12, .2, .4, '#9cc29a'], [-.02, 0, .6, .04, '#d23b2e'], [-.32, 0, .03, .1, '#d23b2e'], [.28, 0, .03, .1, '#d23b2e']]); k.r('Rete di trasporto', 0, 1.5); }
  },
  fitness(k, l) {
    if (l < 0) { k.B(1.45, .12, .26, '#2b2f34', -.45, .1, 0); k.B(1.25, .03, .22, '#4a5058', -.45, .17, 0); for (const s of [-1, 1]) k.B(.05, 1.05, .05, ACCIAIO, .2, .68, s * .1, 0, 0, -.12); k.B(.12, .3, .26, NERO, .28, 1.24, 0, 0, 0, .2); k.B(.02, .2, .18, '#7ee0a0', .21, 1.25, 0, 0, 0, .2); k.B(.4, .04, .04, ACCIAIO, .06, .98, .1); k.r('Tapis roulant', -.45, .3); k.r('Display', .28, 1.24); for (let i = 0; i < 3; i++) { k.S(.16 + i * .02, ['#e4572e', '#29a8df', '#7a4d9a'][i], .75 + (i % 2) * .4, .17 + i * .32, 0); k.r('Palla medica', .75 + (i % 2) * .4, .2 + i * .3); } }
    else { for (const y of [.25, .62]) { k.B(1.6, .05, .22, '#4a5058', -.35, y, 0); for (let i = 0; i < 4; i++) { const x = -.95 + i * .4, r = .07 + (y < .5 ? .025 : 0); for (const s of [-1, 1]) k.C(r, r, .08, 8, i % 2 ? '#e4572e' : NERO, x + s * .1, y + .1, 0, 0, 0, Math.PI / 2); k.C(.02, .02, .14, 6, ACCIAIO, x, y + .1, 0, 0, 0, Math.PI / 2); k.r('Manubri', x, y + .1); } } for (const s of [-1, 1]) k.B(.05, .85, .2, '#2b2f34', -.35 + s * .82, .42, 0); quadro(k, -.35, 1.35, 1.3, .55, '#e4572e', [[0, .08, .7, .1, NERO], [-.3, .08, .07, .56, NERO], [.3, .08, .07, .56, NERO], [-.38, .08, .05, .38, BIANCO], [.38, .08, .05, .38, BIANCO]]); k.r('Pannello pesi', -.35, 1.35); for (let i = 0; i < 2; i++) { k.S(.14 - i * .02, NERO, .85 + i * .33, .15, .02); k.C(.05, .05, .1, 8, '#4a5058', .85 + i * .33, .29, .02); k.r('Kettlebell', .85 + i * .33, .2); } for (let i = 0; i < 3; i++) k.C(.07, .07, .85, 10, ['#29a8df', '#7a4d9a', '#7ed957'][i], .8 + i * .17, .85, -.07); k.r('Tappetini', .95, .9); }
  },
  estetica(k, l) {
    const c = ['#f3c3d2', '#fbf3e6', '#c98aa2', '#d9e8dc', '#e6cfa6'];
    const orchidea = (x, y) => { k.C(.07, .05, .12, 8, BIANCO, x, y + .06, 0); k.C(.008, .008, .4, 4, VERDE, x + .03, y + .3, 0, 0, 0, -.2); for (let i = 0; i < 4; i++) k.S(.045, i % 2 ? '#e88ab0' : '#f7d3e0', x + .03 + i * .035, y + .34 + i * .05, .03); k.B(.16, .02, .05, VERDE, x, y + .14, 0, 0, 0, .3); k.r('Orchidea', x, y + .3); };
    if (l < 0) { for (const y of [.36, .8, 1.24]) { k.B(1.5, .035, .22, BIANCO, -.4, y, 0); for (let i = 0; i < 6; i++) { const h = .13 + ((i + Math.round(y * 4)) % 3) * .05; k.C(.05, .055, h, 10, c[(i + Math.round(y * 3)) % 5], -1 + i * .24, y + .02 + h / 2, 0); k.C(.03, .03, .05, 7, OTTONE, -1 + i * .24, y + .045 + h, 0); if (i % 3 === 0) k.r('Crema viso', -1 + i * .24, y + .1); } } for (const s of [-1, 1]) k.B(.035, 1.4, .2, '#f0dbe3', -.4 + s * .76, .7, 0); for (let i = 0; i < 4; i++) k.C(.075, .075, .24, 10, c[i], -.85 + i * .3, .09, 0, 0, 0, Math.PI / 2); k.r('Asciugamani', -.4, .1); k.B(.42, .62, .22, '#f7e9ef', .85, .31, 0); orchidea(.85, .62); }
    else { k.C(.42, .42, .03, 22, OTTONE, -.6, 1.22, -.07, Math.PI / 2); k.C(.38, .38, .035, 22, '#d5e6ef', -.6, 1.22, -.065, Math.PI / 2); k.r('Specchio', -.6, 1.22); k.B(1.1, .06, .24, BIANCO, -.6, .66, 0); for (const s of [-1, 1]) k.B(.05, .64, .2, '#f0dbe3', -.6 + s * .5, .32, 0); for (let i = 0; i < 7; i++) { k.C(.028, .032, .1, 8, ['#d9455a', '#e88ab0', '#8e1f35', '#f28a3a', '#9a5fc8', '#f3c3d2', '#c9352b'][i], -.98 + i * .125, .74, .02); k.C(.014, .016, .07, 6, NERO, -.98 + i * .125, .825, .02); if (i % 2) k.r('Smalto', -.98 + i * .125, .75); } k.C(.2, .18, .1, 12, '#c98aa2', -.6, .45, .02); k.C(.025, .025, .4, 6, ACCIAIO, -.6, .2, .02); orchidea(.35, 0); for (let i = 0; i < 4; i++) { k.B(.44, .09, .2, c[i], .92, .05 + i * .1, 0); } for (let i = 0; i < 3; i++) { k.C(.04, .04, .08, 9, '#f8efcf', .8 + i * .13, .48, 0); k.S(.015, '#f2a83a', .8 + i * .13, .54, 0); k.r('Candela', .8 + i * .13, .48); } }
  }
};
export function prodotti93(tema, k, lato) { (KIT[tema.id] || KIT.ferramenta)(k, lato); }

// ---------- Interni: fondale e arredo in coordinate vere (860 x 256 per 8,5 x 2,54 m), poi compressi nella cella 2:1. ----------
export const VW93 = 860;
const ARREDO = {
  // muro, zoccolo, banco, piano, prodotti degli scaffali, commesso (maglia, sopra), secondo commesso, oggetti in mano
  ferramenta: { muro: '#ece6da', banco: '#8a5f38', piano: '#c79a64', merce: ['#d23b2e', '#2f6fb0', '#e6b422', '#3d8a4f', '#7a8088'], div: ['#b3261e', 'grembiule', '#5b5f64'], cl: 'scatola' },
  tipografia: { muro: '#eceff2', banco: '#e4e8ec', piano: '#2f5d8a', merce: ['#2f5d8a', '#c9352b', '#3d8a4f', '#e6b422', '#29a8df', '#f5f6f4'], div: ['#2f5d8a', 'grembiule', '#23384f'], cl: 'foglio' },
  fiduciaria: { muro: '#e6e9ec', banco: '#5a4030', piano: '#8a6a50', merce: ['#1f3b57', '#7a2e1f', '#2f5f4a', '#8a949e', '#c9b27a'], div: ['#1f2f4a', 'giacca'], cl: 'foglio' },
  ristorante: { muro: '#efdfc4', banco: '#6b3a24', piano: '#d9b98a', merce: ['#3b5f2e', '#6b1f2b', '#2d3a2a', '#b98a2c'], div: ['#f5f2ea', 'grembiule', '#7a2e1f'], cl: 'tazza' },
  garage: { muro: '#d9dde0', banco: '#4a5058', piano: '#d35400', merce: ['#d35400', '#2b2f34', '#2f6fb0', '#e6b422', '#aeb6be'], div: ['#d35400', 'camicia'], cl: 'carta' },
  hotel: { muro: '#e9e2d2', banco: '#0e5f5f', piano: '#e8dcc2', merce: ['#0e6b6b', '#c9a24a'], div: ['#0e5757', 'giacca'], cl: 'carta' },
  panetteria: { muro: '#f3e6cd', banco: '#b98a56', piano: '#efe4cf', merce: ['#c98a3f', '#d9a25a', '#a5693a', '#e6c07a'], div: ['#f5f2ea', 'grembiule', '#8a5a2b'], cl: 'sacchetto' },
  elettro: { muro: '#e8edf2', banco: '#dfe5ea', piano: '#1565c0', merce: ['#1565c0', '#f5f6f4', '#e6b422', '#e98a1e', '#7a8088'], div: ['#1565c0', 'camicia'], cl: 'scatola' },
  boutique: { muro: '#efe8dc', banco: '#1a1a1a', piano: '#d8b25a', merce: ['#8e1f35', '#1f2a44', '#e7d8c0', '#3c5a48', '#c98aa2'], div: ['#1a1a1a', 'giacca'], cl: 'borsa' },
  falegnameria: { muro: '#eadcc4', banco: '#a9794a', piano: '#c79a64', merce: ['#d9b27c', '#a9794a', '#8a5f38', '#6b4527'], div: ['#4f6b4a', 'grembiule', '#6d4c2f'], cl: 'foglio' },
  farmacia: { muro: '#f3f8f4', banco: '#ffffff', piano: '#1e8e3e', merce: ['#ffffff', '#3aa35b', '#4a9bd4', '#e88a3a', '#d9455a'], div: ['#f5f7f8', 'camice'], cl: 'scatola' },
  viaggi: { muro: '#fbf3dc', banco: '#ffffff', piano: '#e0a100', merce: ['#c9352b', '#2f6fb0', '#3d8a4f', '#e98a1e', '#29a8df'], div: ['#e0a100', 'camicia'], cl: 'foglio' },
  vivaio: { muro: '#e4eed8', banco: '#8a5f38', piano: '#c79a64', merce: ['#4f8f45', '#5d9a52', '#477f43'], div: ['#6f9a5a', 'grembiule', '#2e7d32'], cl: 'vaso' },
  trasporti: { muro: '#e3e8ee', banco: '#2f4a6e', piano: '#dfe4ea', merce: ['#c29a66', '#b58a54', '#cfa877'], div: ['#2f4a6e', 'camicia'], cl: 'scatola' },
  fitness: { muro: '#dfe2e6', banco: '#2b2f34', piano: '#e4572e', merce: ['#e4572e', '#2b2f34', '#aeb6be', '#29a8df'], div: ['#e4572e', 'sport'], cl: 'borraccia' },
  estetica: { muro: '#f9edf1', banco: '#ffffff', piano: '#c98aa2', merce: ['#f3c3d2', '#c98aa2', '#e6cfa6', '#d9e8dc', '#fbf3e6'], div: ['#c98aa2', 'camicia'], cl: 'borsa' }
};
export function disegnaInterno93(tipo, b, m, h) {
  const id = tipo.slice(4), A = ARREDO[id] || ARREDO.ferramenta, H = 256, W = VW93;
  let seme = 17; for (const c of id) seme = (seme * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => ((seme = (seme * 1664525 + 1013904223) >>> 0) / 4294967296);
  const R = (g, c, x, y, w, hh, r = 0) => { g.fillStyle = c; if (r) { g.beginPath(); g.roundRect(x, y, w, hh, r); g.fill(); } else g.fillRect(x, y, w, hh); };
  const O = (g, c, x, y, r, s = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * s, 0, 0, 7); g.fill(); };
  // Muro con luce dall'alto, zoccolo e cornice
  R(b, A.muro, 0, 0, W, H); const gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,250,232,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,45,30,.16)'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
  R(b, 'rgba(70,55,40,.35)', 0, H - 12, W, 12); R(b, 'rgba(255,255,255,.7)', 0, 8, W, 4);
  const cornice = (x, y, w, hh, c, fn) => { R(b, 'rgba(0,0,0,.18)', x + 3, y + 4, w, hh); R(b, c, x, y, w, hh); b.save(); b.beginPath(); b.rect(x + 5, y + 5, w - 10, hh - 10); b.clip(); fn(x + 5, y + 5, w - 10, hh - 10); b.restore(); };
  const paesaggio = (x, y, w, hh, cielo = '#a9d5ec', acqua = '#4d9cc4') => { R(b, cielo, x, y, w, hh); b.fillStyle = '#7d9a8c'; b.beginPath(); b.moveTo(x, y + hh * .62); b.lineTo(x + w * .28, y + hh * .22); b.lineTo(x + w * .5, y + hh * .55); b.lineTo(x + w * .74, y + hh * .3); b.lineTo(x + w, y + hh * .62); b.fill(); R(b, acqua, x, y + hh * .62, w, hh * .38); R(b, 'rgba(255,255,255,.5)', x + w * .2, y + hh * .75, w * .25, 2); };
  // Scaffale: montanti, ripiani e merce appoggiata (forme: scatole, bottiglie, libri, pane, vasi)
  const scaffale = (x, y, w, hh, n, forma, legno = '#a9794a') => {
    R(b, 'rgba(0,0,0,.14)', x + 4, y + 5, w, hh); R(b, legno, x, y, w, hh); R(b, 'rgba(255,248,235,.82)', x + 5, y + 5, w - 10, hh - 8);
    const p = (hh - 8) / n;
    for (let r = 0; r < n; r++) {
      const yb = y + 5 + (r + 1) * p - 5; R(b, legno, x + 5, yb, w - 10, 5); R(b, 'rgba(0,0,0,.12)', x + 5, yb + 5, w - 10, 3);
      for (let px = x + 10; px < x + w - 16;) {
        const c = A.merce[Math.floor(rnd() * A.merce.length)], hm = p - 14;
        if (forma === 'libro') { const ww = 7 + rnd() * 5, q = hm * (.7 + rnd() * .28); R(b, c, px, yb - q, ww, q, 1); R(b, 'rgba(255,255,255,.6)', px + 1.5, yb - q * .75, ww - 3, 3); px += ww + 1; }
        else if (forma === 'bottiglia') { const q = hm * (.55 + rnd() * .15); R(b, c, px, yb - q, 10, q, 2); R(b, c, px + 3, yb - q - hm * .25, 4, hm * .28); R(b, 'rgba(255,248,225,.85)', px + 1.5, yb - q * .62, 7, q * .34); px += 15; }
        else if (forma === 'pane') { const ww = 24 + rnd() * 12; O(b, c, px + ww / 2, yb - 8, ww / 2, 8 / (ww / 2)); b.strokeStyle = 'rgba(255,240,205,.8)'; b.lineWidth = 2; for (const s of [-.2, 0, .2]) { b.beginPath(); b.moveTo(px + ww * (.45 + s), yb - 13); b.lineTo(px + ww * (.55 + s), yb - 7); b.stroke(); } px += ww + 5; }
        else if (forma === 'vaso') { R(b, '#b8613a', px, yb - 13, 15, 13, 2); for (let i = 0; i < 5; i++) O(b, A.merce[i % A.merce.length], px + 2 + rnd() * 11, yb - 17 - rnd() * (hm - 24), 6); O(b, ['#e2466a', '#f2c23a', '#9a5fc8', '#f7f3ee'][Math.floor(rnd() * 4)], px + 7, yb - 22 - rnd() * 8, 4.5); px += 24; }
        else { const ww = 14 + rnd() * 14, q = hm * (.45 + rnd() * .45); R(b, c, px, yb - q, ww, q, 1.5); R(b, 'rgba(255,255,255,.75)', px + 2, yb - q * .65, ww - 4, q * .22); R(b, 'rgba(0,0,0,.12)', px + ww - 2, yb - q, 2, q); px += ww + 3; }
      }
    }
  };
  const lampade = (xs, c, l = 34) => { for (const x of xs) { const g = b.createRadialGradient(x, l + 14, 3, x, l + 14, 74); g.addColorStop(0, 'rgba(255,236,190,.75)'); g.addColorStop(1, 'rgba(255,236,190,0)'); b.fillStyle = g; b.fillRect(x - 76, 0, 152, 120); R(b, '#3a3632', x - 1, 0, 2, l); b.fillStyle = c; b.beginPath(); b.moveTo(x - 7, l); b.lineTo(x + 7, l); b.lineTo(x + 19, l + 17); b.lineTo(x - 19, l + 17); b.fill(); O(b, '#fff3cf', x, l + 18, 7, .7); } };
  // Banco: x 200-400 (sempre dietro la porta e la vetrina sinistra), con cassa
  const banco = (x = 190, w = 215, hh = 100) => { R(m, A.banco, x, H - hh, w, hh); R(m, 'rgba(255,255,255,.12)', x + 8, H - hh + 18, w - 16, hh - 32, 3); R(m, 'rgba(0,0,0,.18)', x, H - 8, w, 8); R(m, A.piano, x - 6, H - hh - 7, w + 12, 10, 3); R(m, '#2a2f35', x + w - 58, H - hh - 34, 34, 24, 3); R(m, '#a9d0ea', x + w - 55, H - hh - 31, 28, 18, 2); R(m, '#4a5058', x + w - 45, H - hh - 11, 8, 5); };
  const tavolo = (x) => { R(m, '#4a3a2c', x - 3, H - 68, 6, 66); R(m, '#4a3a2c', x - 18, H - 5, 36, 5, 2); R(m, '#fdfaf2', x - 44, H - 78, 88, 9, 4); R(m, A.div[2] || '#8a3a2c', x - 42, H - 71, 84, 7); for (const s of [-1, 1]) { R(m, '#8a5f38', x + s * 62 - 4, H - 94, 8, 94, 2); R(m, '#a9794a', x + s * 50 - 15, H - 50, 30, 7, 2); R(m, '#8a5f38', x + s * 38 - 3, H - 46, 6, 46); O(m, '#ffffff', x + s * 22, H - 81, 11, .25); } O(m, '#e88aa4', x, H - 92, 6); R(m, '#cfe3ea', x - 3, H - 88, 6, 11); };
  const verde = (x, k = 1) => { R(m, '#f1ede4', x - 15 * k, H - 38 * k, 30 * k, 38 * k, 4); for (let i = 0; i < 16; i++) { m.fillStyle = ['#477f43', '#5d9a52', '#3b6e3b'][i % 3]; m.beginPath(); m.ellipse(x + (rnd() - .5) * 42 * k, H - (52 + rnd() * 62) * k, 6 * k, 17 * k, (rnd() - .5) * 1.8, 0, 7); m.fill(); } };
  const S = scaffale, L1 = [90, 300, 560, 770];
  if (id === 'hotel') {
    cornice(300, 34, 250, 118, '#c9a24a', (x, y, w, hh) => paesaggio(x, y, w, hh));
    R(b, '#7a5a3a', 60, 52, 170, 150, 3); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { R(b, '#5a4028', 67 + i * 27, 59 + r * 36, 22, 30, 2); R(b, '#c9a24a', 75 + i * 27, 66 + r * 36, 4, 14); O(b, '#c9a24a', 77 + i * 27, 65 + r * 36, 4); }
    R(b, '#0e6b6b', 620, 30, 190, 214, 3); R(b, '#c9a24a', 712, 34, 5, 206); for (const s of [0, 1]) R(b, '#d5dfe0', 630 + s * 92, 44, 78, 198, 2); R(b, '#c9a24a', 690, 18, 50, 9, 2);
    lampade([145, 425, 715], '#c9a24a', 22); banco(110, 270, 104); R(m, '#c9a24a', 110, H - 60, 270, 3); O(m, '#c9a24a', 150, H - 114, 8, .7);
    R(m, '#0e6b6b', 560, H - 66, 150, 44, 8); R(m, '#0b5555', 560, H - 92, 150, 40, 9); R(m, '#0b5555', 546, H - 74, 22, 62, 7); R(m, '#0b5555', 702, H - 74, 22, 62, 7); R(m, '#e9dcc0', 588, H - 84, 32, 28, 6); verde(800, 1.15); verde(470, .8);
  } else if (id === 'ristorante') { S(40, 40, 250, 190, 4, 'bottiglia', '#7a4a2c'); cornice(350, 44, 180, 100, '#7a4a2c', (x, y, w, hh) => paesaggio(x, y, w, hh, '#f3c79a', '#5a8fb0')); cornice(600, 44, 200, 120, '#4a3222', (x, y, w, hh) => { R(b, '#2b2f2c', x, y, w, hh); for (let i = 0; i < 6; i++) R(b, i ? 'rgba(255,255,255,.75)' : '#e6b422', x + 20, y + 14 + i * 16, 60 + rnd() * 80, i ? 3 : 6); }); lampade([120, 330, 540, 760], '#8a2f20', 30); banco(120, 190, 104); tavolo(500); tavolo(740); }
  else if (id === 'fiduciaria') { S(40, 30, 260, 212, 4, 'libro', '#6b4d38'); cornice(360, 48, 150, 92, '#5a4030', (x, y, w, hh) => paesaggio(x, y, w, hh)); cornice(540, 48, 70, 92, '#c9b27a', (x, y, w, hh) => { R(b, '#fff', x, y, w, hh); for (let i = 0; i < 5; i++) R(b, '#9aa5af', x + 9, y + 14 + i * 12, 42, 3); }); S(650, 30, 180, 212, 4, 'libro', '#6b4d38'); lampade([170, 430, 740], '#1f3b57', 24); banco(180, 230, 92); banco(560, 170, 88); verde(490, .95); }
  else if (id === 'fitness') { R(b, '#c9d9e2', 40, 40, 780, 178, 3); for (let i = 1; i < 6; i++) R(b, '#aebfc9', 40 + i * 130, 40, 3, 178); b.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 5; i++) { b.beginPath(); b.moveTo(70 + i * 160, 218); b.lineTo(130 + i * 160, 40); b.lineTo(150 + i * 160, 40); b.lineTo(90 + i * 160, 218); b.fill(); } R(b, '#e4572e', 0, 18, W, 12); lampade([215, 430, 645], '#2b2f34', 20); banco(150, 180, 100); for (const x of [510, 690]) { R(m, '#2b2f34', x - 50, H - 18, 110, 14, 4); R(m, '#4a5058', x - 44, H - 21, 98, 4); m.strokeStyle = '#8e979f'; m.lineWidth = 6; m.beginPath(); m.moveTo(x + 40, H - 18); m.lineTo(x + 54, H - 116); m.lineTo(x + 10, H - 106); m.stroke(); R(m, '#2b2f34', x + 38, H - 134, 30, 22, 4); R(m, '#7ee0a0', x + 42, H - 130, 22, 13, 2); } for (let i = 0; i < 4; i++) O(m, A.merce[i], 388 + i * 22, H - 11, 11); }
  else if (id === 'garage') { S(40, 40, 230, 200, 4, 'scatola', '#6f7a84'); R(b, '#c3cad0', 320, 40, 200, 90, 3); for (let i = 0; i < 8; i++) { R(b, '#4a5058', 336 + i * 22, 56, 6, 48 - (i % 3) * 9, 2); O(b, '#4a5058', 339 + i * 22, 56, 7); } for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { O(b, '#26282b', 600 + i * 52, 88 + r * 78, 25); O(b, '#c3cad0', 600 + i * 52, 88 + r * 78, 14); O(b, '#7a8088', 600 + i * 52, 88 + r * 78, 5); } R(b, '#d35400', 0, 16, W, 10); lampade([155, 420, 700], '#d35400', 22); banco(180, 200, 100); R(m, '#2f6fb0', 540, H - 74, 210, 40, 10); m.fillStyle = '#a9d0ea'; m.beginPath(); m.moveTo(580, H - 72); m.lineTo(602, H - 104); m.lineTo(680, H - 104); m.lineTo(708, H - 72); m.fill(); R(m, '#2f6fb0', 640, H - 104, 6, 34); for (const x of [585, 705]) { O(m, '#26282b', x, H - 30, 21); O(m, '#c3cad0', x, H - 30, 11); } }
  else if (id === 'viaggi') { cornice(40, 40, 170, 130, '#fff', (x, y, w, hh) => paesaggio(x, y, w, hh, '#8fd0ee', '#2f9cc8')); cornice(240, 30, 330, 150, '#8a6a3a', (x, y, w, hh) => { R(b, '#bfe0f0', x, y, w, hh); b.fillStyle = '#7fb06c'; for (const [a, c, r, s] of [[.17, .34, 34, .8], [.27, .7, 20, 1.7], [.5, .32, 24, .7], [.53, .62, 24, 1.3], [.73, .34, 52, .6], [.86, .76, 18, .7]]) { b.beginPath(); b.ellipse(x + w * a, y + hh * c, r, r * s, 0, 0, 7); b.fill(); } b.strokeStyle = '#d2453a'; b.lineWidth = 2; b.setLineDash?.([6, 5]); b.beginPath(); b.moveTo(x + w * .5, y + hh * .36); b.quadraticCurveTo(x + w * .33, y, x + w * .18, y + hh * .34); b.moveTo(x + w * .5, y + hh * .36); b.quadraticCurveTo(x + w * .7, y, x + w * .84, y + hh * .72); b.stroke(); b.setLineDash?.([]); }); S(620, 30, 200, 212, 4, 'libro', '#d9b98a'); lampade([125, 405, 720], '#e0a100', 16); banco(170, 220, 92); banco(560, 180, 88); verde(490, .9); }
  else if (id === 'boutique') { for (const x of [40, 600]) { R(b, '#d8b25a', x, 70, 220, 4); let i = 0; for (let px = x + 12; px < x + 205; px += 20) { const c = A.merce[(i++) % 5], q = 92 + (i % 3) * 12; R(b, '#b0a48c', px + 7, 74, 2, 7); R(b, c, px, 81, 17, q, 4); R(b, 'rgba(0,0,0,.14)', px + 13, 84, 4, q - 4); } R(b, '#d8c9ae', x, 40, 220, 7); for (let q = 0; q < 5; q++) { R(b, A.merce[(q + 2) % 5], x + 14 + q * 42, 20, 28, 20, 4); } } cornice(350, 34, 160, 190, '#d8b25a', (x, y, w, hh) => { R(b, '#d3e0e6', x, y, w, hh); b.fillStyle = 'rgba(255,255,255,.5)'; b.beginPath(); b.moveTo(x + 20, y + hh); b.lineTo(x + 90, y); b.lineTo(x + 120, y); b.lineTo(x + 50, y + hh); b.fill(); }); lampade([150, 430, 710], '#1a1a1a', 14); banco(190, 190, 98); R(m, '#8e1f35', 540, H - 48, 130, 30, 9); for (const x of [552, 652]) R(m, '#d8b25a', x, H - 18, 5, 18); verde(760, 1); }
  else if (id === 'trasporti') { for (const x of [40, 570]) { R(b, '#d35400', x, 24, 6, 220); R(b, '#d35400', x + 244, 24, 6, 220); for (let r = 0; r < 3; r++) { const y = 94 + r * 68; R(b, '#5c656e', x, y, 250, 7); for (let px = x + 12; px < x + 200;) { const w = 34 + rnd() * 24, q = 28 + rnd() * 24; R(b, A.merce[Math.floor(rnd() * 3)], px, y - q, w, q); R(b, '#e6d3a8', px + w / 2 - 3, y - q, 6, q); R(b, '#fff', px + w * .66, y - q * .8, w * .25, 7); px += w + 6; } } } cornice(330, 40, 200, 110, '#2f4a6e', (x, y, w, hh) => { R(b, '#eef3f7', x, y, w, hh); b.fillStyle = '#a9c9a2'; b.beginPath(); b.ellipse(x + w * .5, y + hh * .5, w * .38, hh * .36, .2, 0, 7); b.fill(); b.strokeStyle = '#d23b2e'; b.lineWidth = 3; b.beginPath(); b.moveTo(x + w * .3, y + hh * .7); b.lineTo(x + w * .5, y + hh * .4); b.lineTo(x + w * .72, y + hh * .35); b.stroke(); for (const [a, c] of [[.3, .7], [.5, .4], [.72, .35]]) O(b, '#d23b2e', x + w * a, y + hh * c, 5); }); lampade([165, 430, 695], '#2f4a6e', 14); banco(190, 215, 100); for (const [x, y, w, q] of [[560, 0, 62, 48], [628, 0, 54, 40], [585, 48, 56, 38], [690, 0, 46, 32]]) { R(m, '#c29a66', x, H - y - q, w, q); R(m, '#e6d3a8', x + w / 2 - 4, H - y - q, 8, q); } }
  else if (id === 'vivaio') { S(40, 60, 240, 182, 3, 'vaso', '#8a5f38'); S(600, 60, 220, 182, 3, 'vaso', '#8a5f38'); R(b, '#cfe6ee', 330, 36, 220, 150, 3); for (let i = 1; i < 4; i++) R(b, '#fff', 330 + i * 55 - 2, 36, 4, 150); R(b, '#fff', 330, 108, 220, 4); for (let i = 0; i < 9; i++) { const x = 60 + i * 92; R(b, '#6b5a44', x, 0, 2, 22); for (let q = 0; q < 6; q++) O(b, A.merce[q % 3], x + (rnd() - .5) * 34, 28 + rnd() * 20, 8); O(b, ['#e2466a', '#f2c23a', '#9a5fc8'][i % 3], x + 4, 40, 5); } banco(190, 200, 98); for (const x of [470, 560, 660, 760]) verde(x, .8 + rnd() * .4); }
  else { // negozi con scaffali: ferramenta, tipografia, panetteria, elettro, falegnameria, farmacia, estetica
    const forma = { ferramenta: 'scatola', tipografia: 'libro', panetteria: 'pane', elettro: 'scatola', falegnameria: 'libro', farmacia: 'scatola', estetica: 'bottiglia' }[id];
    const legno = { farmacia: '#dfe8e2', estetica: '#ecd5de', elettro: '#9aa6b0', tipografia: '#7a8894' }[id] || '#a9794a';
    S(40, 34, 250, 208, 4, forma, legno); S(590, 34, 230, 208, 4, forma, legno);
    cornice(345, 40, 190, 116, legno, (x, y, w, hh) => {
      if (id === 'farmacia') { R(b, '#fff', x, y, w, hh); R(b, '#1e8e3e', x + w / 2 - 34, y + hh / 2 - 11, 68, 22); R(b, '#1e8e3e', x + w / 2 - 11, y + hh / 2 - 34, 22, 68); }
      else if (id === 'ferramenta' || id === 'falegnameria') { R(b, '#dcc9a4', x, y, w, hh); for (let i = 0; i < 7; i++) { R(b, '#8a5f38', x + 16 + i * 24, y + 26, 6, 58, 2); R(b, '#5a6168', x + 9 + i * 24, y + 18, 20, 11 + (i % 3) * 3, 2); } }
      else if (id === 'estetica') { R(b, '#d9e8ee', x, y, w, hh); b.fillStyle = 'rgba(255,255,255,.6)'; b.beginPath(); b.moveTo(x + 30, y + hh); b.lineTo(x + 90, y); b.lineTo(x + 115, y); b.lineTo(x + 55, y + hh); b.fill(); }
      else if (id === 'tipografia') { R(b, '#fff', x, y, w, hh); ['#29a8df', '#e23b86', '#f3cf2a', '#2b2b2e'].forEach((c, i) => O(b, c, x + 34 + i * 38, y + hh / 2, 25)); }
      else if (id === 'elettro') { R(b, '#1f4f8a', x, y, w, hh); b.fillStyle = '#f2c23a'; b.beginPath(); b.moveTo(x + w * .54, y + 10); b.lineTo(x + w * .4, y + hh * .56); b.lineTo(x + w * .5, y + hh * .56); b.lineTo(x + w * .45, y + hh - 8); b.lineTo(x + w * .62, y + hh * .42); b.lineTo(x + w * .52, y + hh * .42); b.fill(); }
      else { R(b, '#3a2c20', x, y, w, hh); for (let i = 0; i < 5; i++) R(b, i ? '#f3e6cd' : '#e6b422', x + 24, y + 16 + i * 17, 50 + rnd() * 80, i ? 4 : 7); }
    });
    lampade(L1.slice(0, 1).concat(440, 705), A.piano === '#efe4cf' ? '#8a5a2b' : A.piano, 16); banco();
    if (id === 'panetteria') { R(m, 'rgba(215,235,245,.45)', 200, H - 140, 130, 36, 4); for (let i = 0; i < 5; i++) O(m, i % 2 ? '#d9a25a' : '#e88aa4', 215 + i * 25, H - 113, 9, .7); }
    if (id === 'falegnameria') { R(m, '#c1905a', 540, H - 76, 190, 10, 2); for (const x of [556, 706]) R(m, '#8a5f38', x, H - 66, 9, 66); R(m, '#d9b27c', 580, H - 88, 90, 12, 2); }
    else if (id === 'tipografia') { R(m, '#dfe4e9', 540, H - 78, 200, 72, 5); R(m, '#2f5d8a', 540, H - 90, 200, 14, 4); R(m, '#fff', 700, H - 100, 62, 5, 1); R(m, '#7ee0a0', 556, H - 66, 28, 14, 2); }
    else if (id === 'estetica') { R(m, '#fff', 540, H - 60, 170, 18, 8); R(m, '#c98aa2', 540, H - 70, 170, 12, 6); R(m, '#fff', 672, H - 84, 42, 18, 7); for (const x of [566, 680]) R(m, '#d9c0ca', x, H - 44, 8, 44); verde(780, .9); }
    else { R(m, legno, 540, H - 66, 170, 66, 3); for (let i = 0; i < 6; i++) { const c = A.merce[i % A.merce.length]; R(m, c, 552 + i * 25, H - 66 - 16 - (i % 3) * 7, 19, 16 + (i % 3) * 7, 2); } verde(785, .85); }
  }
}
// Personale (stessa divisa dell'attività) e clienti: 4 posti x 4 fotogrammi.
const passoW = (sp, propWalk, propStop) => [
  { dir: 2, legL: [.46, .14], legR: [-.42, -.34], armL: [-.46, -.15], armR: [.46, .88], prop: propWalk }, { dir: 2, legL: [-.42, -.34], legR: [.46, .14], armL: [.46, .88], armR: [-.46, -.15], prop: propWalk },
  { dir: 1, armL: [-.14, -.05], armR: [.32, .82], prop: propStop }, { dir: 1, armL: [-.14, -.05], armR: [.72, 1.48], headTilt: .08, sorriso: true, prop: propStop }];
export function persone93(tipo) {
  const id = tipo.slice(4), A = ARREDO[id] || ARREDO.ferramenta, [maglia, sopra, grem] = A.div;
  const base = { maglia, sopra, gremCol: grem, sottoCol: sopra === 'camice' ? '#1f6f78' : '#f5f1e6', cravatta: sopra === 'giacca' ? A.piano : undefined, croce: sopra === 'camice', scarpe: '#24262a' };
  const sp0 = { ...base, pelle: '#f1c9a5', capelli: '#3b2416', pettin: 'corto', pantaloni: '#2b3038' }, sp1 = { ...base, pelle: '#e0ac84', capelli: '#6b4226', pettin: 'coda', codaCol: A.piano, pantaloni: '#2f3a4a' };
  const sp2 = { pelle: '#f6d7bf', capelli: '#8a5a2b', pettin: 'caschetto', maglia: '#4f7fa8', pantaloni: '#c8b48d', scarpe: '#6b4430', sopra: 'camicia' }, sp3 = { pelle: '#c68863', capelli: '#1a1a1a', pettin: 'spettinato', maglia: '#c9603a', pantaloni: '#3b4a5c', scarpe: '#f0eee8', sopra: 'felpa' };
  const pr = { t: A.cl, mano: 'R', col: A.merce[0] }, pl = { ...pr, mano: 'L' };
  return {
    slots: [
      [{ dir: 1, armL: [.2, .6], armR: [.36, .88], prop: pr }, { dir: 1, armL: [.18, .46], armR: [.78, 1.45], headTilt: .05, sorriso: true, prop: pr }, { dir: 1, armL: [.15, .36], armR: [1.05, 1.52], sorriso: true, prop: pr }, { dir: 1, armL: [.16, .42], armR: [.55, 1.35], headTilt: .07, sorriso: true }].map((p) => [sp0, p, 30]),
      [{ dir: -1, armL: [-.5, -1.25], armR: [.16, .08], prop: pl }, { dir: -1, armL: [-.7, -1.6], armR: [-.22, -.7], prop: pl }, { dir: -1, armL: [-.5, -1.35], armR: [-.2, -.78], headTilt: -.08, sorriso: true, prop: pl }, { dir: 1, armL: [-.12, -.05], armR: [.3, .8], sorriso: true }].map((p) => [sp1, p, 32]),
      [{ dir: -1, armL: [-.62, -1.48], armR: [.14, .08] }, { dir: -1, armL: [-.25, -.58], armR: [.14, .08], headTilt: -.08, headDy: 1.4 }, { dir: -1, armL: [-.95, -1.46], armR: [-.22, -.75], sorriso: true }, { dir: -1, armL: [-.46, -1.36], armR: [.18, -.22], sorriso: true, prop: pl }].map((p) => [sp2, p, 34]),
      passoW(sp3, null, { t: 'borsa', mano: 'R', col: '#8a5a3a' }).map((p) => [sp3, p, 32])
    ],
    cfg: { p0: [.285, .8, .5, .66], p1: [.35, .3, .35, 1], p2: [1, 0, .03, 0] }
  };
}
