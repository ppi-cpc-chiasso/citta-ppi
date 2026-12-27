import { soloVicini94 } from './vicino94.js';
import { contieneRapido44, distanza } from './edifici44.js';
import { area35 } from './viabilita35.js';

// L'altezza segue il conteggio dell'audit edifici. Il riferimento alla porta sopravvive al correttore 44.
export function registraPalazzo50(edificio, altezza, porta) {
  if (Math.round(altezza / 3.05) >= 6) edificio.portineria50 = { porta };
}

const punto = (r, u, v) => [r.x + r.tx * u + r.nx * v, r.z + r.tz * u + r.nz * v];
const locale = (r, x, z) => {
  const dx = x - r.x, dz = z - r.z;
  const det = r.tx * r.nz - r.tz * r.nx;
  return [(dx * r.nz - dz * r.nx) / det, (dz * r.tx - dx * r.tz) / det];
};
const rettangolo = (r, u0, u1, v0, v1) => {
  const [cx, cz] = punto(r, (u0 + u1) / 2, (v0 + v1) / 2);
  const cos = r.tx * r.nz - r.tz * r.nx, sin = r.tx * r.nx + r.tz * r.nz;
  const punti = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => punto(r, u, v));
  return { cx, cz, cs: r.nz, sn: r.nx, hw: (u1 - u0) / 2 * cos,
    hd: (v1 - v0) / 2 + (u1 - u0) / 2 * Math.abs(sin), punti };
};
const vertici = b => b.punti || [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
  [b.cx + b.cs * u * b.hw + b.sn * v * b.hd, b.cz - b.sn * u * b.hw + b.cs * v * b.hd]);
const tocca = (a, b) => {
  const r = Math.hypot(a.hw, a.hd) + Math.hypot(b.hw, b.hd) + .05;
  if ((a.cx - b.cx) ** 2 + (a.cz - b.cz) ** 2 >= r ** 2) return false;
  const A = vertici(a), B = vertici(b);
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const [x, z] = P[i], [bx, bz] = P[(i + 1) % P.length];
    const nx = z - bz, nz = bx - x, pad = .04 * Math.hypot(nx, nz);
    const aa = A.map(([x, z]) => x * nx + z * nz), bb = B.map(([x, z]) => x * nx + z * nz);
    if (Math.min(...aa) >= Math.max(...bb) + pad || Math.min(...bb) >= Math.max(...aa) + pad) return false;
  }
  return true;
};
function baseEdificio(b, torri) {
  if (b.tipo !== 'torre') return b;
  const tipo = torri.find(t => t.nome === b.nome)?.tipo;
  // Impronte dei plinti effettivi, con un piccolo margine per i rivestimenti.
  const [rx, rz, n, fase, dz] = {
    vela: [11.32, 11.32, 16, 0, .3],
    spirale: [10.18, 10.18, 8, Math.PI / 8, 0],
    terrazze: [11.58, 9.25, 12, 0, 0]
  }[tipo];
  const punti = Array.from({ length: n }, (_, i) => {
    const a = fase + i * 2 * Math.PI / n;
    return [b.cx + rx * Math.cos(a), b.cz + dz + rz * Math.sin(a)];
  });
  return { ...b, punti };
}

// Stessa appartenenza del piano 35, con segno dei contorni calcolato una volta
// e soli lati che intersecano la riga del campione.
function indiceMarciapiedi(piano, asfalto) {
  const righe = new Map(), pieni = piano.mar.map(pol => area35(pol) > 0);
  for (const [id, pol] of piano.mar.entries()) for (let i = 0; i < pol.length; i++) {
    const [x, z] = pol[i], [bx, bz] = pol[(i + 1) % pol.length];
    if (bz === z) continue;
    const lato = { id, x, z, bz, dx: (bx - x) / (bz - z) };
    for (let r = Math.floor(Math.min(z, bz)); r <= Math.floor(Math.max(z, bz)); r++) {
      if (!righe.has(r)) righe.set(r, []);
      righe.get(r).push(lato);
    }
  }
  return (x, z) => {
    const dentro = new Set();
    for (const lato of righe.get(Math.floor(z)) || []) {
      if ((lato.z > z) === (lato.bz > z) || x >= lato.x + (z - lato.z) * lato.dx) continue;
      if (!dentro.delete(lato.id)) dentro.add(lato.id);
    }
    return dentro.size > 0 && [...dentro].every(i => pieni[i]) && !asfalto(x, z);
  };
}

function bordi(piano, asfalto) {
  const punti = [];
  for (const pol of piano.bordo) for (let i = 0; i < pol.length; i++) {
    const [x, z] = pol[i], [bx, bz] = pol[(i + 1) % pol.length];
    const l = Math.hypot(bx - x, bz - z);
    if (l < .01) continue;
    const tx = (bx - x) / l, tz = (bz - z) / l;
    const n = Math.ceil(l / .8);
    for (let j = 0; j < n; j++) {
      const cx = x + tx * l * (j + .5) / n, cz = z + tz * l * (j + .5) / n;
      const verso = asfalto(cx - tz * .3, cz + tx * .3) ? -1 : 1;
      punti.push({ x: cx, z: cz, tx: tx * verso, tz: tz * verso, nx: -tz * verso, nz: tx * verso });
    }
  }
  return punti;
}

function segmenti(punti, r) {
  return punti.slice(1).map(([x, z], i) => {
    const [ax, az] = punti[i], l = Math.hypot(x - ax, z - az);
    return { cx: (x + ax) / 2, cz: (z + az) / 2, cs: (x - ax) / (l || 1),
      sn: (az - z) / (l || 1), hw: l / 2 + r, hd: r };
  }).filter(p => p.hw > r);
}

const nomiSuolo = /^(Città nuova · (marciapiede|erba|prati|lago-prato)|Lungolago · acqua)$/;
const istanzeArredo = /alber|chiom|tronc|siepi|panchin|lampion|aiuol|cestin|fiorier|dissuas|rastrell|cespugl|rocc|segnal|palin|fari|parcheggiate/i;

function rilevaArredi(T, gruppo, giardini) {
  const arredi = [], matrice = new T.Matrix4(), mondo = new T.Matrix4(), scatola = new T.Box3();
  const piccoli = new Map(giardini.piccoli.map(p => [p.mesh, p]));
  gruppo.updateMatrixWorld(true);
  gruppo.traverse(o => {
    if (!o.isInstancedMesh || !istanzeArredo.test(o.name) && !piccoli.has(o)) return;
    const sorgente = piccoli.get(o);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    for (let i = 0; i < (sorgente?.maxCount ?? o.count); i++) {
      if (sorgente) matrice.fromArray(sorgente.matrici, i * 16);
      else o.getMatrixAt(i, matrice);
      if (matrice.determinant() === 0) continue;
      mondo.multiplyMatrices(o.matrixWorld, matrice);
      scatola.copy(o.geometry.boundingBox).applyMatrix4(mondo);
      arredi.push({ nome: o.name, o, i, rimovibile: /Alberi 23|Giardini 26|Città nuova · (siepi|aiuole)/.test(o.name), cx: (scatola.min.x + scatola.max.x) / 2, cz: (scatola.min.z + scatola.max.z) / 2,
        hw: (scatola.max.x - scatola.min.x) / 2, hd: (scatola.max.z - scatola.min.z) / 2, cs: 1, sn: 0 });
    }
  });
  return arredi;
}

// --- citta-nuova-72 ricerca rampe a lotti inizio ---
function* pianifica(p, alti, arredi) {
  const { piano, mappa, edifici, inTerra, parcheggi, porte, percorsi, piazze } = p;
  const asfalto = piano.__rapido44 || contieneRapido44(piano);
  const sulMarciapiede = indiceMarciapiedi(piano, asfalto);
  const distanzeNodi = mappa.nodi.filter(n => n.tipo === 'rotonda' || n.tipo === 'incrocio' ||
    mappa.strade.filter(s => s.da === n.id || s.a === n.id).length >= 3)
    .map(n => ({ ...n, r: piano.aree.find(a => a.id === n.id && a.tipo === 'rotonda')?.r || 0 }));
  const zebre = (piano.rete.zebre33 || []).map(z => ({ cx: z.cx, cz: z.cz, cs: z.tx, sn: -z.tz,
    hw: (z.hl || 2) + 1, hd: (z.hw || 5) + 2 }));
  const arrediPiazze = Object.values(piazze.liste).flat().map(({ tipo, limiti: { x0, x1, z0, z1 } }) => ({
    nome: tipo, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, cs: 1, sn: 0
  }));
  const divieti = [...edifici.filter(b => b.tipo !== 'esclusa14').map(b => baseEdificio(b, p.torri)), ...arredi.filter(a => !a.rimovibile), ...p.arrediFissi, ...arrediPiazze, ...zebre,
    ...(p.fontane90 || []).map(q => ({ nome: 'fontana', cx: q.x, cz: q.z, hw: 3.6, hd: 3.6, cs: 1, sn: 0 })),
    ...mappa.piste32.flatMap(v => segmenti(v.punti, 1.5)),
    ...percorsi.flatMap(v => segmenti(v, 1.05)),
    ...parcheggi.piazzole.map(q => ({ cx: q.x, cz: q.z, cs: Math.cos(q.rot), sn: Math.sin(q.rot), hw: q.w / 2 + 1, hd: q.d / 2 + 1 })),
    ...parcheggi.piazzole.flatMap(q => q.accesso?.length && Array.isArray(q.accesso[0]) ? segmenti(q.accesso, 2.5) : [])];
  for (const porta of [...porte, ...alti.filter(a => !a.porta).map(a => portaTorre(a.edificio, p.torri))]) {
    const f = { x: porta.x, z: porta.z, tx: Math.cos(porta.ry), tz: -Math.sin(porta.ry), nx: Math.sin(porta.ry), nz: Math.cos(porta.ry) };
    divieti.push(rettangolo(f, -1.35, 1.35, -.1, 3.3));
  }

  const candidati = bordi(piano, asfalto);
  const angoli = [0, -.18, .18, -.35, .35, -.51, .51].map(a => [Math.cos(a), Math.sin(a)]);
  for (const a of alti) {
    let migliore = Infinity;
    const motivi = new Map();
    for (const ingresso of candidati) {
      const { x, z, tx, tz } = ingresso;
      if (distanza(a.edificio, x, z) > 35) continue;
      if (distanzeNodi.some(n => Math.hypot(n.x - x, n.z - z) < n.r + 12.5)) continue;
      yield;
      for (const [cos, sin] of angoli) {
        const r = { ...ingresso, nx: -tz * cos + tx * sin, nz: tx * cos + tz * sin, scala: 1 / cos };
        const campioni = [-1.75 / cos, 0, 1.75 / cos];
        if (!campioni.every(u => asfalto(...punto(r, u, -.26)) && !asfalto(...punto(r, u, .26)))) continue;
        let soglia = .5;
        while (soglia < 7 && campioni.some(u => sulMarciapiede(...punto(r, u, soglia)))) soglia += .25;
        if (soglia < 1.5 || soglia >= 7) continue;
        for (const lunghezza of [14, 13, 12, 11, 10]) {
          const fine = soglia + lunghezza;
          const bocca = punto(r, 0, fine);
          const dist = distanza(a.edificio, ...bocca);
          if (dist > (a.edificio.tipo === 'torre' ? 20 : 13)) continue;
          let voto = dist + Math.abs(sin) * 3 + .10 * (14 - lunghezza) + .04 * distanza(a.edificio, r.x, r.z);
          if (voto >= migliore) continue;
          if (!Array.from({length: Math.ceil(fine)}, (_, i) => .4 + i).every(v =>
            campioni.every(u => inTerra(...punto(r, u, v)) && !asfalto(...punto(r, u, v))))) continue;
          const corpo = rettangolo(r, -2.02 / cos, 2.02 / cos, .01, fine + .55);
          const ostacolo = divieti.find(q => tocca(corpo, q));
          if (ostacolo) {
            const nome = ostacolo.tipo || ostacolo.nome || 'percorso o pertinenza';
            motivi.set(nome, (motivi.get(nome) || 0) + 1);
            continue;
          }
          const lato = [-1, 1].find(s => {
            const base = rettangolo(r, (s * 2.48 - .38) / cos, (s * 2.48 + .38) / cos, soglia + .5, soglia + 1.35);
            return !divieti.some(q => tocca(base, q)) &&
              inTerra(base.cx, base.cz) && !asfalto(base.cx, base.cz);
          });
          if (!lato) continue;
          const segnale = rettangolo(r, (lato * 2.48 - .38) / cos, (lato * 2.48 + .38) / cos, soglia + .5, soglia + 1.35);
          const daSgomberare = arredi.filter(q => q.rimovibile && (tocca(corpo, q) || tocca(segnale, q)));
          voto += daSgomberare.length * .38;
          if (voto >= migliore) continue;
          migliore = voto;
          a.rampa = { ...r, soglia, fine, lunghezza, larghezza: 3.5, pendenza: .15, lato, corpo, segnale };
        }
      }
    }
    if (a.rampa) {
      divieti.push(a.rampa.corpo, a.rampa.segnale);
    } else {
      const tipi = [...motivi].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
      a.motivo = tipi.length ? 'Varco occupato da ' + tipi.join(', ') : 'Spazio insufficiente tra carreggiata e lotto fuori dai nodi';
    }
  }
}

function* scegliPalazzi50(T, p) {
  const arredi = rilevaArredi(T, p.gruppo, p.giardini);
  const alti = p.edifici.filter(b => b.tipo === 'torre' || b.tipo === 'palazzo' && b.portineria50)
    .map(edificio => ({ edificio, porta: edificio.portineria50?.porta }));
  // 102: la ricerca delle rampe prova migliaia di posizioni e dà sempre lo stesso esito: si legge dalla scena preparata.
  const chiave = 'rampe102:' + alti.length, pronte = p.cache102?.leggi38?.(chiave);
  if (pronte && pronte.length === alti.length) alti.forEach((a, i) => Object.assign(a, pronte[i]));
  else {
    yield* pianifica(p, alti, arredi);
    p.cache102?.salva38?.(chiave, alti.map(({ rampa, motivo }) => ({ ...(rampa && { rampa }), ...(motivo && { motivo }) })));
  }
  return { alti, arredi };
}
// --- citta-nuova-72 ricerca rampe a lotti fine ---

// Ritaglia i triangoli delle sole superfici a terra, interpolando gli attributi (anche UV dell'acqua).
// Il bordo risultante è geometrico: vale per il raycast, per la profondità e per la neve.
function apriSuolo(T, gruppo, rampe) {
  const tagli = rampe.map(r => {
    const limiti = [-1.93 * r.scala, 1.93 * r.scala, -.28, r.fine];
    const angoli = limiti.slice(0, 2).flatMap(u => [-.28, r.fine].map(v => punto(r, u, v)));
    return { r, limiti, x0: Math.min(...angoli.map(p => p[0])), x1: Math.max(...angoli.map(p => p[0])),
      z0: Math.min(...angoli.map(p => p[1])), z1: Math.max(...angoli.map(p => p[1])) };
  });
  let delta = 0;
  const mondo = new T.Vector3();
  gruppo.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !nomiSuolo.test(o.name)) return;
    const g = o.geometry, posizione = g.attributes.position;
    const n = g.index?.count || posizione.count;
    const attributi = Object.entries(g.attributes);
    const dati = attributi.map(() => []);
    let cambiata = false;
    for (let i = 0; i < n; i += 3) {
      const indici = [0, 1, 2].map(j => g.index ? g.index.getX(i + j) : i + j);
      const vertici = indici.map(j => {
        mondo.fromBufferAttribute(posizione, j).applyMatrix4(o.matrixWorld);
        return [mondo.x, mondo.z];
      });
      const applicabili = tagli.filter(t =>
        !(vertici.every(p => p[0] <= t.x0) || vertici.every(p => p[0] >= t.x1) ||
        vertici.every(p => p[1] <= t.z0) || vertici.every(p => p[1] >= t.z1)));
      if (!applicabili.length) {
        for (const [a, [, attr]] of attributi.entries()) for (const j of indici) {
          for (let c = 0; c < attr.itemSize; c++) dati[a].push(attr.array[j * attr.itemSize + c]);
        }
        continue;
      }
      // Ogni vertice nuovo è espresso con i pesi baricentrici nel triangolo originale.
      let parti = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]];
      for (const t of applicabili) {
        const uv = vertici.map(([x, z]) => locale(t.r, x, z));
        const limiti = t.limiti.slice();
        if (o.name !== 'Città nuova · marciapiede') limiti[2] = t.r.soglia - .05;
        const distanze = limiti.map((l, k) => uv.map(p => (p[k >> 1] - l) * (k % 2 ? -1 : 1)));
        parti = parti.flatMap(poligono => {
          let dentro = poligono;
          const fuori = [];
          for (const dist of distanze) {
            const interno = [], esterno = [];
            for (let k = 0, j = dentro.length - 1; k < dentro.length; j = k++) {
              const a = dentro[j], b = dentro[k];
              const da = a[0] * dist[0] + a[1] * dist[1] + a[2] * dist[2];
              const db = b[0] * dist[0] + b[1] * dist[1] + b[2] * dist[2];
              if ((da >= 0) !== (db >= 0)) {
                const t = da / (da - db);
                const c = a.map((v, h) => v + (b[h] - v) * t);
                interno.push(c);
                esterno.push(c);
              }
              (db >= 0 ? interno : esterno).push(b);
            }
            if (esterno.length >= 3) fuori.push(esterno);
            dentro = interno;
            if (dentro.length < 3) return [poligono];
          }
          cambiata = true;
          return fuori;
        });
      }
      for (const p of parti) for (let k = 1; k + 1 < p.length; k++) {
        const triangolo = [p[0], p[k], p[k + 1]];
        for (const [a, [, attr]] of attributi.entries()) for (const v of triangolo) {
          for (let c = 0; c < attr.itemSize; c++) {
            dati[a].push(v[0] * attr.array[indici[0] * attr.itemSize + c] +
              v[1] * attr.array[indici[1] * attr.itemSize + c] + v[2] * attr.array[indici[2] * attr.itemSize + c]);
          }
        }
      }
    }
    if (!cambiata) return;
    const nuova = new T.BufferGeometry();
    for (const [i, [nome, attr]] of attributi.entries()) {
      nuova.setAttribute(nome, new T.BufferAttribute(new attr.array.constructor(dati[i]), attr.itemSize, attr.normalized));
    }
    delta += (nuova.attributes.position.count - n) / 3;
    o.geometry = nuova;
    g.dispose();
  });
  return delta;
}

function rimuoviArredi(T, arredi, rampe, p) {
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  const rimossi = arredi.filter(a => a.rimovibile && rampe.some(r => tocca(r.corpo, a) || tocca(r.segnale, a)));
  const piccoli = new Map(p.giardini.piccoli.map(s => [s.mesh, s]));
  const modificati = new Set();
  for (const a of rimossi) {
    const s = piccoli.get(a.o);
    if (s) s.matrici.set(zero.elements, a.i * 16);
    else a.o.setMatrixAt(a.i, zero);
    modificati.add(a.o);
  }
  for (const o of modificati) {
    o.instanceMatrix.needsUpdate = true;
    o.computeBoundingSphere();
  }
  if (rimossi.some(a => piccoli.has(a.o))) p.giardini.aggiornaDistanza(p.camera.x, p.camera.y, p.camera.z, true);
  for (const lista of [p.cerchi, p.giardini.solidi]) for (let i = lista.length - 1; i >= 0; i--) {
    const s = lista[i];
    // --- citta-nuova-72 restringe la ricerca dei solidi inizio ---
    if (!rimossi.some(a => distanza(a, s.x, s.z) < .2)) continue;
    if (p.edifici.some(b => distanza(b, s.x, s.z) < .01)) continue;
    if (rampe.some(r => distanza(r.corpo, s.x, s.z) < (s.r || .2))) lista.splice(i, 1);
    // --- citta-nuova-72 restringe la ricerca dei solidi fine ---
  }
  return rimossi.length;
}

function costruttore(T, parti, riferimento) {
  const { x, z, tx, tz, nx, nz } = riferimento;
  const M = new T.Matrix4().set(tx, 0, nx, x, 0, 1, 0, 0, tz, 0, nz, z, 0, 0, 0, 1);
  const aggiungi = (g, tinta, tipo) => {
    const c = new T.Color(tinta), colori = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colori.length; i += 3) c.toArray(colori, i);
    g.setAttribute('color', new T.BufferAttribute(colori, 3));
    g.deleteAttribute('uv');
    g.applyMatrix4(M);
    parti[tipo].push(g);
  };
  return {
    box(w, h, d, u, y, v, tinta, tipo = 'esterni') {
      aggiungi(new T.BoxGeometry(w, h, d).translate(u, y, v), tinta, tipo);
    },
    quad(a, b, c, d, tinta, tipo = 'esterni') {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      aggiungi(g, tinta, tipo);
    }
  };
}

function disegnaRampa(T, parti, r, solido) {
  const disegno = costruttore(T, parti, r);
  const box = (w, h, d, u, y, v, tinta, tipo) => disegno.box(w * r.scala, h, d, u * r.scala, y, v, tinta, tipo);
  const quad = (...arg) => disegno.quad(...arg.slice(0, 4).map(([u, y, v]) => [u * r.scala, y, v]), ...arg.slice(4));
  const h = r.larghezza / 2, y = .127, fondo = y - r.lunghezza * r.pendenza;
  const arrivo = r.fine, s = r.soglia, chiusura = arrivo + .47;
  const piano = (v0, v1, y0, y1, w, colore) =>
    quad([-w, y0, v0], [-w, y1, v1], [w, y1, v1], [w, y0, v0], colore);
  piano(-.28, .58, .1535, y, 1.93, 0x6b7073);
  piano(.58, s, y, y, 1.93, 0x7d8180);
  piano(s, arrivo, y, fondo, h, 0x505358);
  piano(arrivo, chiusura, fondo, fondo, h, 0x26292c);
  for (const lato of [-1, 1]) {
    const x = lato * h;
    const a = [x, y, s], b = [x, fondo, arrivo], c = [x, y + .27, arrivo], d = [x, y + .27, s];
    quad(a, b, c, d, 0xa2a29b);
    box(.23, .282, arrivo - s, lato * (h + .115), y + .129, (arrivo + s) / 2, 0xbcbab0);
    box(.062, .07, arrivo - s - .22, lato * (h + .115), y + 1.02, (arrivo + s) / 2, 0x465151);
    for (let v = s + .2; v <= arrivo - .09; v += (arrivo - s - .29) / 3) {
      box(.055, .76, .055, lato * (h + .115), y + .63, v, 0x465151);
    }
  }
  // L'architrave resta sopra il piano campagna quando la discesa è corta.
  const alto = fondo + 2.24;
  for (const u of [-h - .1, h + .1]) box(.22, 2.42, .49, u, fondo + 1.2, arrivo + .23, 0x969b98);
  box(3.92, .25, .62, 0, alto + .12, arrivo + .14, 0xb1b4ae);
  box(3.48, 2.23, .08, 0, fondo + 1.115, chiusura, 0x171e24, 'interni');
  for (let i = 1; i <= 5; i++) box(3.46, .013, .025, 0, fondo + i * .35, chiusura - .054, 0x2d3940, 'interni');
  box(.52, .13, .09, 0, alto + .1, arrivo - .188, 0x747870);
  box(.44, .086, .023, 0, alto + .1, arrivo - .239, 0xffcc80, 'luci');
  const u = r.lato * 2.48, v = s + .9;
  box(.09, 2.48, .09, u, 1.24, v, 0x657071);
  box(.70, .70, .085, u, 2.28, v, 0x1954a3, 'segnali');
  const zP = v - .05;
  box(.073, .45, .02, u + .123, 2.28, zP, 0xffffff, 'segnali');
  for (const yy of [2.469, 2.281]) box(.25, .073, .02, u, yy, zP, 0xffffff, 'segnali');
  box(.072, .23, .02, u - .12, 2.382, zP, 0xffffff, 'segnali');
  const [px, pz] = punto(r, u * r.scala, zP);
  r.cartello = { x: px, z: pz, y: 2.38, nx: r.tz, nz: -r.tx };
  r.quotaFondo = fondo;
  const c = punto(r, 0, (s + arrivo) / 2);
  // Il vano è un ingombro per i pedoni, come i muri attorno al portale.
  solido(...c, 3.92, r.lunghezza, 1.05, Math.atan2(r.nx, r.nz));
}

function portaTorre(edificio, torri) {
  const torre = torri.find(t => t.nome === edificio.nome);
  // Fronte sud dei tre modelli. Elica e Terrazze partono dalla quota del podio.
  const [fronte, base, soglia] = {
    vela: [10.63, .39, 0],
    spirale: [6.43, .48, 9.33],
    terrazze: [8.48, .53, 9.08]
  }[torre.tipo];
  return { x: torre.x, z: torre.z + fronte, ry: 0, base, arretramentoPodio: soglia ? soglia - fronte : 0 };
}

// Compito 94: hall vetrata dei tre grattacieli. Porta girevole, reception, ascensori, salottino e persone
// con lo stesso corpo dei cittadini (p.persona94, facoltativa: nei test senza pagina la hall resta vuota).
const HALL_94 = {
  'Torre Vela': { legno: 0x8a5f3c, tinta: 0x1f5a70, divano: 0x2f7f92, portiere: ['suit_f', { shirt: '#1f5a70', pants: '#1f3a4a', hair: '#4a2a18' }], ospite: ['casual_m', 1], seduta: ['casual_f', 0] },
  'Torre Elica': { legno: 0x6f4c33, tinta: 0x23385c, divano: 0xb8863a, portiere: ['suit_m', { shirt: '#23385c', pants: '#1d2a42', hair: '#2b1d14' }], ospite: ['casual3_f', 1], seduta: ['old_m', 0] },
  'Torre Terrazze Verdi': { legno: 0xa9794a, tinta: 0x2f6b4a, divano: 0x5d8f5a, portiere: ['suit_m', { shirt: '#2f6b4a', pants: '#26352c', hair: '#8a5a2b' }], ospite: ['casual2_f', 1], seduta: ['casual_m', 2] }
};
function disegnaAtrio(T, parti, a, p) {
  const porta = a.porta || portaTorre(a.edificio, p.torri), H = HALL_94[a.edificio.nome] || HALL_94['Torre Vela'];
  const tx = Math.cos(porta.ry), tz = -Math.sin(porta.ry);
  const r = { x: porta.x, z: porta.z, tx, tz, nx: -tz, nz: tx };
  const base = porta.base ?? .205, alt = 4.1, tetto = base + alt, larg = 9.6, mezza = larg / 2;
  const asfalto = p.piano.__rapido44 || contieneRapido44(p.piano);
  const libero = (u, v) => {
    const [x, z] = punto(r, u, v);
    return p.inTerra(x, z) && !asfalto(x, z) &&
      !p.edifici.some(b => b !== a.edificio && b.tipo !== 'esclusa14' && distanza(b, x, z) < .08);
  };
  // Davanti restano almeno 1,8 m di marciapiede prima della strada.
  let d = 3.3;
  while (d > 2.1 && [-mezza, -2.4, 0, 2.4, mezza].some(u => !libero(u, d + 1.8))) d -= .15;
  const c = costruttore(T, parti, r);
  // Colori degli interni con una luce finta per faccia: il materiale non riceve quella del sole.
  const box = (w, h, s, u, y, v, tinta, tipo) => c.box(w, h, s, u, base + y, v, tinta, tipo);
  const M = new T.Matrix4().set(tx, 0, r.nx, r.x, 0, 1, 0, 0, tz, 0, r.nz, r.z, 0, 0, 0, 1);
  const forma = (g, tinta, u, y, v, tipo = 'interni', rot = 0) => {
    const q = g.index ? g : (() => { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); return g; })();
    const col = new Float32Array(q.attributes.position.count * 3), t = new T.Color(tinta);
    for (let i = 0; i < col.length; i += 3) t.toArray(col, i);
    q.setAttribute('color', new T.BufferAttribute(col, 3)); q.deleteAttribute('uv');
    if (rot) q.rotateY(rot);
    q.translate(u, base + y, v).applyMatrix4(M); parti[tipo].push(q);
  };
  const cil = (r1, r2, h, n, tinta, u, y, v, tipo) => forma(new T.CylinderGeometry(r1, r2, h, n), tinta, u, y, v, tipo);
  const pietra = 0xefebe2, bronzo = 0x4c5559, oro = 0xc9a24a;
  // Pavimento e soffitto. Il volume rientra nella curva della torre, così non restano fessure ai lati.
  const dietro = 1.5;
  box(larg + .3, .16, d + dietro + .3, 0, -.07, (d - dietro) / 2, 0xd9d5ca);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) box(1.56, .012, d / 2 - .05, -3.95 + i * 1.58, .02, d * (.25 + k * .5), 0xc3beb2, 'interni');
  box(larg + .5, .34, d + dietro + .95, 0, alt + .12, (d - dietro) / 2 + .33, pietra);
  box(larg + .56, .07, d + dietro + 1.02, 0, alt - .02, (d - dietro) / 2 + .33, oro);
  box(larg - .1, .05, d - .1, 0, alt - .09, d / 2, 0xf7f3ea, 'interni');
  // Pilastri d'angolo e montanti sottili della vetrata
  for (const s of [-1, 1]) {
    box(.34, alt, .34, s * (mezza - .02), alt / 2, d - .1, pietra);
    box(.3, alt, dietro + .1, s * (mezza - .02), alt / 2, -dietro / 2, pietra);
    c.quad([s * mezza, base, 0], [s * mezza, base + alt, 0], [s * mezza, base + alt, d], [s * mezza, base, d], 0xa9cdd5, 'vetri');
    for (const u of [1.42, 3.05]) box(.07, alt, .09, s * u, alt / 2, d, bronzo);
    box(mezza - 1.4, .07, .09, s * (mezza + 1.42) / 2, 2.72, d, bronzo);
    box(mezza - 1.4, .1, .1, s * (mezza + 1.42) / 2, .05, d, bronzo);
    c.quad([s * 1.42, base + .1, d], [s * mezza, base + .1, d], [s * mezza, base + alt, d], [s * 1.42, base + alt, d], 0xb9d4db, 'vetri');
  }
  // Porta girevole: tamburo in ottone, quattro ante di vetro, pavimento scuro
  cil(1.36, 1.36, .34, 24, bronzo, 0, 2.62, d - .15); cil(1.39, 1.39, .05, 24, oro, 0, 2.47, d - .15);
  cil(1.3, 1.3, .03, 24, 0x3a3f42, 0, .02, d - .15, 'interni'); cil(.035, .035, 2.4, 8, oro, 0, 1.25, d - .15);
  c.quad([-1.42, base + 2.79, d], [1.42, base + 2.79, d], [1.42, base + alt, d], [-1.42, base + alt, d], 0xb9d4db, 'vetri');
  for (let i = 0; i < 4; i++) {
    const an = .5 + i * Math.PI / 2, u = Math.cos(an) * 1.24, v = Math.sin(an) * 1.24;
    c.quad([0, base + .06, d - .15], [u, base + .06, d - .15 + v], [u, base + 2.45, d - .15 + v], [0, base + 2.45, d - .15], 0xcfe4ea, 'vetri');
    cil(.03, .03, 2.4, 6, bronzo, u, 1.25, d - .15 + v);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // pareti curve del tamburo
    const f = k => [s * Math.cos(-.72 + k * .36) * 1.32, d - .15 + Math.sin(-.72 + k * .36) * 1.32], [u0, v0] = f(i), [u1, v1] = f(i + 1);
    c.quad([u0, base + .05, v0], [u1, base + .05, v1], [u1, base + 2.45, v1], [u0, base + 2.45, v0], 0xb9d4db, 'vetri');
  }
  // Parete di fondo: doghe di legno, due ascensori, insegna in ottone
  box(larg - .3, alt, .1, 0, alt / 2, .08, 0xe9e2d4, 'interni');
  for (let i = 0; i < 13; i++) box(.2, alt - .5, .05, -4.42 + i * .265, alt / 2, .15, i % 2 ? H.legno : new T.Color(H.legno).multiplyScalar(.82).getHex(), 'interni');
  for (const u of [.35, 2.25]) {
    box(1.56, 2.62, .06, u, 1.31, .15, 0x6b757b, 'interni');
    for (const s of [-1, 1]) { box(.62, 2.36, .05, u + s * .32, 1.2, .19, 0xb9c4ca, 'interni'); box(.1, 2.36, .055, u + s * .2, 1.2, .19, 0xd3dce0, 'interni'); }
    box(.34, .13, .05, u, 2.5, .19, 0x1d2428, 'interni'); box(.12, .07, .02, u, 2.5, .225, 0xffb347, 'interni');
    box(.09, .2, .04, u + .92, 1.2, .16, 0x8a949a, 'interni');
  }
  // Quadro alla parete e pianta in fondo a destra
  box(1.0, 1.3, .05, 4.0, 1.95, .16, 0x3a332c, 'interni'); box(.88, 1.18, .05, 4.0, 1.95, .18, 0xdfe9ea, 'interni');
  box(.88, .42, .052, 4.0, 1.6, .182, H.tinta, 'interni'); box(.4, .5, .054, 4.12, 1.98, .184, oro, 'interni');
  // Reception a sinistra
  const vB = Math.max(1.12, Math.min(1.45, d - 1.0));
  box(2.5, 1.02, .5, -3.05, .51, vB, H.legno, 'interni'); box(2.2, .62, .03, -3.05, .52, vB + .26, H.tinta, 'interni');
  box(2.64, .07, .62, -3.05, 1.06, vB, 0xf4f0e6, 'interni'); box(2.5, .05, .52, -3.05, .03, vB, 0x2b2f31, 'interni');
  box(.46, .3, .04, -3.75, 1.32, vB - .06, 0x23282c, 'interni'); box(.06, .12, .06, -3.75, 1.14, vB - .06, 0x59636a, 'interni');
  cil(.07, .05, .16, 8, 0xf4f0e6, -2.05, 1.17, vB); for (const [q, y] of [[-.05, 1.33], [.06, 1.36], [0, 1.42]]) forma(new T.IcosahedronGeometry(.07, 0), 0xe88aa4, -2.05 + q, y, vB);
  cil(.05, .07, .04, 10, oro, -2.5, 1.12, vB + .14);
  // Salottino a destra: divano, tavolino, tappeto, pianta
  const vS = .78, xS = 3.15;
  box(2.6, .015, d - .95, xS, .035, (d - .2) / 2 + .05, new T.Color(H.divano).lerp(new T.Color(0xf2ece0), .62).getHex(), 'interni');
  box(1.9, .24, .7, xS, .32, vS, H.divano, 'interni'); box(1.9, .52, .18, xS, .62, vS - .3, H.divano, 'interni');
  for (const s of [-1, 1]) { box(.2, .4, .72, xS + s * .98, .44, vS, new T.Color(H.divano).multiplyScalar(.85).getHex(), 'interni'); box(.84, .1, .56, xS + s * .43, .48, vS + .05, new T.Color(H.divano).lerp(new T.Color(0xffffff), .18).getHex(), 'interni'); }
  if (d > 2.4) { cil(.36, .36, .04, 16, 0xf4f0e6, xS - .3, .42, vS + 1.05, 'interni'); cil(.03, .03, .4, 6, oro, xS - .3, .22, vS + 1.05); box(.24, .02, .17, xS - .36, .45, vS + 1.05, H.tinta, 'interni'); }
  for (const [u, v] of [[4.42, .55], [-4.45, .5]]) {
    cil(.2, .15, .42, 10, 0xf1ede4, u, .22, v); cil(.03, .04, .8, 5, 0x6b4a30, u, .8, v);
    for (const [q, y, m, t] of [[0, 1.5, .3, 0x4f8f45], [-.16, 1.2, .23, 0x3f7a3c], [.15, 1.28, .22, 0x67a558], [.02, 1.82, .2, 0x5d9a52]]) forma(new T.IcosahedronGeometry(m, 1), t, u + q, y, v);
  }
  // Lampade a sospensione (di giorno chiare, di sera accese) e faretti
  for (const u of [-3.6, -2.5, 2.4, 3.6]) { cil(.012, .012, .9, 4, bronzo, u, alt - .55, d * .5); forma(new T.IcosahedronGeometry(.17, 1), 0xfff1cc, u, alt - 1.1, d * .5); }
  box(larg - .8, .03, .12, 0, alt - .12, d - .35, 0xffe2ab, 'luci'); box(3.2, .03, .1, -2.9, alt - .3, .25, 0xffe2ab, 'luci');
  // Fioriere ai lati e zerbino
  for (const s of [-1, 1]) if (libero(s * 2.6, d + .95)) {
    box(1.5, .42, .46, s * 2.7, .2, d + .48, 0xcfc9bb); for (let i = 0; i < 4; i++) forma(new T.IcosahedronGeometry(.25, 1), i % 2 ? 0x67a558 : 0x4f8f45, s * 2.7 - .54 + i * .36, .55, d + .48, 'esterni');
  }
  // Raccordo alla pavimentazione antistante.
  const inizio = Math.max(d + .1, porta.arretramentoPodio || 0), fine = inizio + (base > .3 ? 2.1 : .55);
  const vFine = [fine, inizio + .8, inizio + .25].find(v => [0, -1.4, 1.4].every(u => libero(u, v))) || inizio;
  if (vFine > inizio) c.quad([-1.45, base + .01, inizio], [-1.45, .135, vFine], [1.45, .135, vFine], [1.45, base + .01, inizio], 0xc6c1b6);
  // Persone vere della città, ferme in posa
  const persona = (tipo, opz, u, v, rot, posa) => {
    const g = p.persona94?.(tipo, opz, posa); if (!g) return false;
    g.rotateY(rot).translate(u, base + .02, v).applyMatrix4(M); parti.interni.push(g); return true;
  };
  const uP = -3.0, vP = Math.max(.42, vB - .72);
  persona(H.portiere[0], H.portiere[1], uP, vP, .12);
  persona(H.ospite[0], H.ospite[1], -1.75, Math.min(d - .55, vB + .75), Math.PI + .75);
  persona(H.seduta[0], H.seduta[1], xS + .35, vS + .12, 0, 'SitDown');
  a.atrio = { x: porta.x, z: porta.z, ry: porta.ry, tetto, d, larg, fronte: punto(r, 0, d),
    banco: punto(r, -3.05, vB), portiere: punto(r, uP, vP), quotaVolto: base + 1.6, vetro: punto(r, uP, d) };
  const centro = punto(r, 0, d / 2);
  p.solido(...centro, larg + .2, d + .1, tetto, porta.ry);
}
// Nome della torre in lettere d'ottone sulla pensilina: una sola tela per le tre torri.
function insegneTorri94(T, alti, gruppo) {
  if (typeof document === 'undefined') return null;
  const T3 = alti.filter(a => a.atrio); if (!T3.length) return null;
  const tela = document.createElement('canvas'); tela.width = 1024; tela.height = 128 * T3.length;
  const x = tela.getContext('2d'); if (!x) return null;
  const pos = [], uv = [], idx = [];
  T3.forEach((a, i) => {
    const y = i * 128, A = a.atrio, tx = Math.cos(A.ry), tz = -Math.sin(A.ry), w = 5.6, h = .7;
    x.fillStyle = '#22303a'; x.fillRect(0, y, 1024, 128); x.strokeStyle = '#c9a24a'; x.lineWidth = 6; x.strokeRect(8, y + 8, 1008, 112);
    x.fillStyle = '#f0d592'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "600 68px 'Avenir Next','Segoe UI',Arial,sans-serif";
    x.fillText(a.edificio.nome.toUpperCase().split('').join('\u200a'), 512, y + 67, 940);
    const cx = A.fronte[0] - tz * .86, cz = A.fronte[1] + tx * .86, b = A.tetto + .32, n = pos.length / 3;
    for (const [s, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(cx + tx * s * w / 2, b + q * h, cz + tz * s * w / 2); uv.push((s + 1) / 2, 1 - (i + 1 - q) / T3.length); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const tex = new T.CanvasTexture(tela); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); m.material.userData.noPastello = true;
  m.name = 'Palazzi 50 · insegne torri'; m.userData.cittaNuova = 1; m.userData.internoMobile = true; gruppo.add(m); return m;
}

// --- citta-nuova-72 montaggio rampe a lotti inizio ---
export function montaPalazzi50(T, p) {
  const passi = passiPalazzi72(T,p);
  let passo;
  do { passo = passi.next(); } while (!passo.done);
  return passo.value;
}
export function* passiPalazzi72(T, p) {
  const { alti, arredi } = yield* scegliPalazzi50(T, p);
  const rampe = alti.flatMap(a => a.rampa ? [a.rampa] : []);
  yield;
  // Panchine e cestini che finirebbero dentro le hall delle torri (compito 94) si tolgono come davanti alle rampe.
  const hall = alti.filter(a => a.edificio.tipo === 'torre').map(a => {
    const q = a.porta || portaTorre(a.edificio, p.torri), cs = Math.cos(q.ry), sn = Math.sin(q.ry);
    const corpo = { cx: q.x + sn * 1.3, cz: q.z + cs * 1.3, hw: 5.2, hd: 1.6, cs, sn };
    return { corpo, segnale: corpo };
  });
  const rimossi = rimuoviArredi(T, arredi, [...rampe, ...hall], p);
  yield;
  const tagli = apriSuolo(T, p.gruppo, rampe);
  const parti = { esterni: [], interni: [], vetri: [], luci: [], segnali: [] };
  const tratti94 = []; let fatte94 = 0, indici94 = 0;
  for (const a of alti) {
    yield;
    // 23.12.2026: vetrata col portiere solo alle tre torri; davanti ai palazzi con i negozi stonava.
    if (a.edificio.tipo === 'torre') disegnaAtrio(T, parti, a, p);
    if (a.rampa) disegnaRampa(T, parti, a.rampa, p.solido);
    const da = indici94;
    for (; fatte94 < parti.interni.length; fatte94++) indici94 += parti.interni[fatte94].index.count;
    if (indici94 > da) tratti94.push({ x: a.atrio?.x ?? a.rampa.x, z: a.atrio?.z ?? a.rampa.z, da, n: indici94 - da });
  }
  const colori = { vertexColors: true, side: T.DoubleSide };
  const materiali = {
    esterni: new T.MeshLambertMaterial(colori),
    interni: new T.MeshBasicMaterial(colori),
    vetri: new T.MeshBasicMaterial({ ...colori, transparent: true, opacity: .22, depthWrite: false, forceSinglePass: true }),
    luci: new T.MeshBasicMaterial(colori),
    segnali: new T.MeshBasicMaterial({ ...colori, toneMapped: false })
  };
  // Luce finta per faccia sugli interni (compito 94): pavimento e piani più chiari, fianchi più scuri.
  for (const g of parti.interni) {
    const n = g.attributes.normal, k = g.attributes.color; if (!n || !k) continue;
    for (let i = 0; i < k.count; i++) { const l = .8 + .2 * n.getY(i) + .1 * Math.abs(n.getZ(i)); k.setXYZ(i, k.getX(i) * l, k.getY(i) * l, k.getZ(i) * l); }
  }
  const mesh = {};
  let triangoli = tagli;
  for (const [tipo, geos] of Object.entries(parti)) {
    if (!geos.length) continue;
    const g = p.unisci(geos, false);
    for (const geo of geos) geo.dispose();
    const m = materiali[tipo];
    m.name = 'Palazzi 50 · ' + tipo;
    m.userData.noPastello = true;
    const o = new T.Mesh(g, m);
    o.name = m.name;
    o.castShadow = false;
    o.userData.cittaNuova = 1;
    o.userData.internoMobile = true; // Esclusi dal ricalcolo generale delle ombre e dal manto.
    p.gruppo.add(o);
    mesh[tipo] = o;
    triangoli += g.index.count / 3;
  }
  const insegne = insegneTorri94(T, alti, p.gruppo);
  if (insegne) { mesh.insegne = insegne; triangoli += insegne.geometry.index.count / 3; }
  // Interni delle hall solo entro 70 m: oltre si vede la vetrata.
  const vicini94 = mesh.interni ? soloVicini94(T, mesh.interni, tratti94, 70) : null;
  const dir94 = new T.Vector3();
  const giorno = new T.Color(0xe6eef6), sera = new T.Color(0xffd7a1);
  const aggiorna = () => {
    if (vicini94) vicini94(p.camera.x, p.camera.y, p.camera.z, p.sguardo94?.(dir94));
    const n = p.notte();
    materiali.interni.color.copy(giorno).lerp(sera, n);
    if (mesh.luci) mesh.luci.visible = n > .08;
  };
  aggiorna();
  return { alti, rimossi, triangoli, disegni: Object.keys(mesh).length, aggiorna };
}
// --- citta-nuova-72 montaggio rampe a lotti fine ---
