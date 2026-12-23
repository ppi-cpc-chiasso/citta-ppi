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
  yield* pianifica(p, alti, arredi);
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

function disegnaAtrio(T, parti, a, p) {
  const porta = a.porta || portaTorre(a.edificio, p.torri);
  const tx = Math.cos(porta.ry), tz = -Math.sin(porta.ry);
  const r = { x: porta.x, z: porta.z, tx, tz, nx: -tz, nz: tx };
  const base = porta.base ?? .205, tetto = base + 3.26;
  let d = 2.05;
  const asfalto = p.piano.__rapido44 || contieneRapido44(p.piano);
  const libero = (u, v) => {
    const [x, z] = punto(r, u, v);
    return p.inTerra(x, z) && !asfalto(x, z) &&
      !p.edifici.some(b => b !== a.edificio && b.tipo !== 'esclusa14' && distanza(b, x, z) < .08);
  };
  while (d > 1.25 && [-1.8, 0, 1.8].some(u => !libero(u, d + .23))) d -= .16;
  const larg = 3.72, mezza = larg / 2;
  const { box, quad } = costruttore(T, parti, r);
  const pietra = 0xe8e3d9, bronzo = 0x596567;
  box(larg, .15, d + .14, 0, base - .065, d / 2, 0xc2beb0);
  box(larg + .23, .19, d + .42, 0, tetto, d / 2 + .085, pietra);
  for (const u of [-mezza, mezza]) {
    box(.125, 3.18, .16, u, base + 1.59, d, pietra);
    box(.12, 3.18, .14, u, base + 1.59, .04, pietra);
    box(.065, .095, d, u, base + .39, d / 2, bronzo);
    quad([u, base + .07, .08], [u, tetto - .09, .08], [u, tetto - .09, d], [u, base + .07, d], 0xa9cdd5, 'vetri');
  }
  const anta = (u0, u1, y0, y1, colore) => quad([u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d], colore, 'vetri');
  // Passaggio centrale libero, con due campi vetrati e sopraluce.
  anta(-mezza, -.88, base + .07, tetto - .1, 0xb9d4db);
  anta(.88, mezza, base + .07, tetto - .1, 0xb9d4db);
  anta(-.88, .88, base + 2.42, tetto - .1, 0xb9d4db);
  box(1.88, .065, .085, 0, base + 2.42, d, bronzo);
  for (const u of [-.88, .88]) box(.065, 2.51, .085, u, base + 1.25, d, bronzo);

  // Banco di legno sul lato destro, portiere affacciato alla vetrata. Sagoma statica a pochi volumi.
  const u = 1.18, v = Math.min(.52, d * .33), bancone = Math.min(d - .25, v + .53);
  box(1.04, 1.04, .46, u, base + .52, bancone, 0x795d46, 'interni');
  box(1.12, .072, .51, u, base + 1.08, bancone, 0xbea185, 'interni');
  box(.39, .53, .23, u, base + 1.22, v, 0x213247, 'interni');
  box(.50, .12, .235, u, base + 1.39, v, 0x2b3a50, 'interni');
  box(.225, .258, .225, u, base + 1.61, v, 0xd2a180, 'interni');
  box(.263, .087, .26, u, base + 1.749, v, 0x1b293b, 'interni');
  box(.238, .035, .128, u, base + 1.713, v + .149, 0x263b53, 'interni');
  box(.083, .061, .012, u + .11, base + 1.373, v + .117, 0xc6b795, 'interni');
  box(.36, .23, .07, u - .25, base + 1.23, bancone, 0x424849, 'interni');
  box(1.35, .045, .12, 0, tetto - .115, d - .4, 0xffdd9e, 'luci');
  if (a.edificio.tipo === 'torre') {
    box(1.51, 2.35, .08, -.08, base + 1.175, .07, bronzo);
    box(1.31, 2.2, .085, -.08, base + 1.10, .096, 0x63828a, 'interni');
    box(.052, 2.22, .11, -.08, base + 1.12, .095, bronzo);
  }
  // Raccordo alla pavimentazione antistante. Sul podio resta un pianerottolo prima della discesa.
  const inizio = Math.max(d, porta.arretramentoPodio || 0);
  const fine = inizio + (base > .3 ? 2.1 : .55);
  const vFine = [fine, inizio + .8, inizio + .25].find(v => [0, -.91, .91].every(u => libero(u, v))) || inizio;
  if (vFine > inizio) quad([-.94, base + .01, inizio], [-.94, .135, vFine], [.94, .135, vFine], [.94, base + .01, inizio], 0xc6c1b6);
  a.atrio = { x: porta.x, z: porta.z, ry: porta.ry, tetto, d,
    banco: punto(r, u, bancone), portiere: punto(r, u, v), quotaVolto: base + 1.61, vetro: punto(r, u, d) };
  const desk = punto(r, u, bancone);
  p.solidoBanco(...desk, .55, base + 1.12);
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
  const rimossi = rimuoviArredi(T, arredi, rampe, p);
  yield;
  const tagli = apriSuolo(T, p.gruppo, rampe);
  const parti = { esterni: [], interni: [], vetri: [], luci: [], segnali: [] };
  for (const a of alti) {
    yield;
    // 23.12.2026: vetrata col portiere solo alle tre torri; davanti ai palazzi con i negozi stonava.
    if (a.edificio.tipo === 'torre') disegnaAtrio(T, parti, a, p);
    if (a.rampa) disegnaRampa(T, parti, a.rampa, p.solido);
  }
  const colori = { vertexColors: true, side: T.DoubleSide };
  const materiali = {
    esterni: new T.MeshLambertMaterial(colori),
    interni: new T.MeshBasicMaterial(colori),
    vetri: new T.MeshBasicMaterial({ ...colori, transparent: true, opacity: .22, depthWrite: false, forceSinglePass: true }),
    luci: new T.MeshBasicMaterial(colori),
    segnali: new T.MeshBasicMaterial({ ...colori, toneMapped: false })
  };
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
  const giorno = new T.Color(0xe6eef6), sera = new T.Color(0xffd7a1);
  const aggiorna = () => {
    const n = p.notte();
    materiali.interni.color.copy(giorno).lerp(sera, n);
    if (mesh.luci) mesh.luci.visible = n > .08;
  };
  aggiorna();
  return { alti, rimossi, triangoli, disegni: Object.keys(mesh).length, aggiorna };
}
// --- citta-nuova-72 montaggio rampe a lotti fine ---
