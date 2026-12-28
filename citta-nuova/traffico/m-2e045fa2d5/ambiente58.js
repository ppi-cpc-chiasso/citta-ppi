import { campionaTratto } from './rete.js';
import { inZebra } from './segnaletica.js';
import { semaforoZebra58 } from './pedoni-bici.js';
export { verdePedone58 } from './pedoni-bici.js';

export function faseAuto58({ semaforo: sem, stradaId }) {
  if (sem.stato === 2 || !sem.stradeFasi[sem.fase].includes(stradaId)) return 'rosso';
  return sem.stato === 1 ? 'giallo' : 'verde';
}

export function pianoSemafori58(motore, mappa, piano, zebre, arresti, libero) {
  const { rete, semafori } = motore.stat;
  const segnali = [], mancanti = [], campione = new Float64Array(5);
  const stradaPerId = new Map(mappa.strade.map(s => [s.id, s]));
  for (const semaforo of semafori) {
    const nodoId = rete.nodi[semaforo.inc.nodoIdx].id;
    const approcci = new Map();
    for (const tr of semaforo.inc.ingressi) {
      const chiave = tr.stradaId + ':' + tr.senso;
      if (!approcci.has(chiave)) approcci.set(chiave, []);
      approcci.get(chiave).push(tr);
    }
    for (const corsie of approcci.values()) {
      const corsia = corsie.reduce((a, b) => (b.offset32 ?? 0) > (a.offset32 ?? 0) ? b : a);
      const { stradaId, senso } = corsia;
      const strada = stradaPerId.get(stradaId);
      const arretramento = Math.max(...corsie.map(tr => tr.lunghezza - (tr.stopSemaforo32 ?? tr.lunghezza)));
      const arresto = corsia.lunghezza - arretramento;
      campionaTratto(corsia, arresto, campione);
      const [ax, az, tx, tz] = campione;
      const linea = arresti.find(l => l.stradaId === stradaId && l.versoNodo !== false
        && (l.tx * tx + l.tz * tz) * l.dir > .5 && Math.hypot(l.x - ax, l.z - az) < 6);
      const mezzo = strada.larghezza / 2;
      const offset = corsia.offset32 ?? mezzo / 2;
      // Una linea può coincidere con l'inizio della corsia compilata dopo un raccordo.
      // In quel caso cerca sul prolungamento della tangente, senza cambiare la rete.
      const limite = arresto < .8 ? -4 : Math.max(0, arresto - 28);
      let segnale, bordoLibero;
      for (const latoVia of [1, -1]) {
        if (segnale || bordoLibero) break;
        for (let s = arresto - .8; s >= limite && !segnale; s -= .5) {
          campionaTratto(corsia, Math.max(0, s), campione);
          const [x0, z0, fx, fz] = campione;
          const cx = x0 + Math.min(s, 0) * fx, cz = z0 + Math.min(s, 0) * fz;
          for (let margine = .48; margine <= (strada.marciapiede ?? 2.5) + 2.5; margine += .25) {
            const lato = latoVia * (mezzo + margine) - offset;
            const x = cx - fz * lato, z = cz + fx * lato;
            if (linea && ((x-linea.x)*linea.tx+(z-linea.z)*linea.tz)*linea.dir > -.4) continue;
            const passoBraccio = latoVia * .75;
            const bx = x - fz*passoBraccio, bz = z + fx*passoBraccio;
            if (piano.contiene(bx, bz, .30) || inZebra(bx,bz,zebre,.3)) continue;
            if (piano.contiene(x, z, .30) || inZebra(x, z, zebre, .55) || !libero(x, z, .25)
                || segnali.some(p => Math.hypot(p.x - x, p.z - z) < 1.5)) continue;
            const candidato = { x, z, fx, fz, passoBraccio, senso, s, arresto, linea, corsia, semaforo, stradaId, nodoId };
            // Sulla banchina la base resta interamente fuori dal marciapiede.
            if (!bordoLibero && [0, .25, -.25].every(d => !piano.sulMarciapiede(x - fz*d,z + fx*d))) {
              bordoLibero = candidato;
            }
            // Sul marciapiede lascia un passaggio continuo da almeno 1,5 m.
            if (![1, -1].some(verso => [.35, 1.1, 1.8].every(d => {
              const px = x - verso * fz * d, pz = z + verso * fx * d;
              return piano.sulMarciapiede(px, pz) && !piano.contiene(px, pz, .1)
                && libero(px, pz, .2);
            }))) continue;
            segnale = candidato;
            break;
          }
        }
      }
      if (segnale || bordoLibero) segnali.push(segnale || bordoLibero);
      else mancanti.push({ nodoId, stradaId, senso });
    }
  }
  const pedonali = [];
  for (const z of zebre) {
    const semaforo = semaforoZebra58(z, semafori);
    if (!semaforo?.stradeFasi.some(f => f.includes(z.stradaId))) continue;
    for (const lato of [-1, 1]) {
      const fx = z.dz * lato, fz = -z.dx * lato;
      for (const dist of [.45, .65, .85, 1.05, 1.25]) {
        const x = z.cx - fx * (z.hw + dist) + z.dx * (z.hl + .7);
        const pz = z.cz - fz * (z.hw + dist) + z.dz * (z.hl + .7);
        if (piano.contiene(x, pz, .22) || inZebra(x, pz, zebre, .33) || !libero(x, pz, .20)
            || [...segnali, ...pedonali].some(p => Math.hypot(p.x - x, p.z - pz) < .65)) continue;
        pedonali.push({ x, z: pz, fx, fz, lato, semaforo, stradaId: z.stradaId, zebra: z });
        break;
      }
    }
  }
  return { segnali, pedonali, mancanti };
}

export function pianoFestoni58(mappa, piano, libero, bassa) {
  const festoni = [];
  for (const strada of mappa.strade) {
    if (!['viale', 'lungolago', 'strada'].includes(strada.tipo)) continue;
    const punti = strada.punti;
    const meta = (punti.length / 2) | 0;
    for (const i of [meta, meta + 2, meta - 2]) {
      const a = punti[i - 1], b = punti[i + 1], centro = punti[i];
      if (!a || !b || !centro) continue;
      const [x, z] = centro, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1 || piano.inGiunzione(x, z) || !piano.contiene(x, z)
          || mappa.nodi.some(n => Math.hypot(n.x - x, n.z - z) < (n.raggio ?? 0) + 18)
          || festoni.some(f => Math.hypot(f.x - x, f.z - z) < 23)) continue;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      const mezzo = strada.larghezza / 2 + 1;
      const converti = (u, y) => [x + nx * u, y, z + nz * u];
      const piedi = [-mezzo, mezzo].map(u => converti(u, 0));
      if (!piedi.every(([px, , pz]) => !piano.contiene(px, pz, .4) && libero(px, pz, .3))) continue;
      if ([-1, -.5, 0, .5, 1].some(u => {
        const [px, , pz] = converti(mezzo * u, 0);
        return !libero(px, pz, .25, 7);
      })) continue;
      festoni.push({ x, z, mezzo, converti, piedi, stradaId: strada.id });
      break;
    }
    if (festoni.length >= (bassa ? 12 : 20)) break;
  }
  return festoni;
}

// Griglia monometrica delle coperture e del terreno. Un byte codifica il tetto in metri;
// nessuna geometria aggiunta e un solo campionamento per particella nel vertex shader.
export function mappaPioggia58(mappa, edifici) {
  const min = -384, lato = 768, dati = new Uint8Array(lato * lato);
  const costa = mappa.costa;
  const penisole = (mappa.penisole || []).map(p => p.punti);
  const poligoni = [costa, ...penisole, mappa.isolotto].filter(Boolean);
  for (let z = 0; z < lato; z++) {
    const wz = min + z + .5;
    for (const poligono of poligoni) {
      const incroci = [];
      for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
        const [ax, az] = poligono[i], [bx, bz] = poligono[j];
        if ((az > wz) !== (bz > wz)) incroci.push(ax + (bx - ax) * (wz - az) / (bz - az));
      }
      incroci.sort((a, b) => a - b);
      for (let i = 1; i < incroci.length; i += 2) {
        const a = Math.max(0, Math.ceil(incroci[i - 1] - min - .5));
        const b = Math.min(lato, Math.ceil(incroci[i] - min - .5));
        if (b > a) dati.fill(1, z * lato + a, z * lato + b);
      }
    }
  }
  for (const e of edifici) {
    const { x, z, w, d, rot = 0, top } = e;
    if (![x, z, w, d, top].every(Number.isFinite)) continue;
    const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2, hd = d / 2;
    const r = Math.hypot(hw, hd), quota = Math.min(255, Math.ceil(top) + 1);
    for (let j = Math.max(0, Math.floor(z - r - min)); j < Math.min(lato, z + r - min); j++) {
      for (let i = Math.max(0, Math.floor(x - r - min)); i < Math.min(lato, x + r - min); i++) {
        const dx = min + i + .5 - x, dz = min + j + .5 - z;
        if (Math.abs(dx * c - dz * s) > hw || Math.abs(dx * s + dz * c) > hd) continue;
        const k = j * lato + i;
        dati[k] = Math.max(dati[k], quota);
      }
    }
  }
  return { min, lato, dati };
}

export function addobbi58(T, festoni, abeti, sagoma, bassa, { agg, filo, punto }) {
  const tipi = ['stelle', 'campane', 'comete', 'fiocchi', 'alberelli', 'archi', 'ghirlande'];
  const traccia = (a, b, colore, sempre = 0) => {
    filo(a, b);
    const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]) / (bassa ? .24 : .15)));
    for (let i = 0; i < n; i++) punto(a.map((v, j) => v + (b[j] - v) * i / n), colore, sempre);
  };
  for (const [i, f] of festoni.entries()) {
    f.tipo = tipi[i % tipi.length];
    const colore = ['#ffe2a0', '#ffe2a0', '#d4e9ff', '#ffd38c'][i % 4];
    const quota = 10.2;
    for (const linea of sagoma(f.tipo)) {
      for (let j = 1; j < linea.length; j++) {
        const p = ([u, y]) => f.converti(u * 1.6, 8.4 + y * 1.6);
        traccia(p(linea[j - 1]), p(linea[j]), colore);
      }
    }
    const cavo = u => f.converti(u, quota - .45 * Math.cos(u / f.mezzo * Math.PI / 2));
    for (let j = 1; j <= 24; j++) filo(cavo(f.mezzo * (2 * (j - 1) / 24 - 1)), cavo(f.mezzo * (2 * j / 24 - 1)));
    const attacchi = f.tipo === 'stelle' ? [-3.36, 0, 3.36] : f.tipo === 'comete' ? [-1.84] : [0];
    for (const u of attacchi) filo(cavo(u), f.converti(u, 9.35));
    for (const [x, , z] of f.piedi) {
      agg(new T.CylinderGeometry(.04, .055, quota, 6).translate(x, quota/2, z), '#696866');
    }
  }
  for (const albero of abeti) {
    const { x, y, z, h, variante, rot } = albero;
    const coni = variante === 0 ? 3 : 4;
    const passo = h * .75 / (coni + .6), alto = passo * 1.65;
    for (let i = 0; i < coni; i++) {
      const base = y + h * .25 * .78 + i * passo + alto * (.45 - .5);
      const r = h * (.28 - i / coni * .11);
      const passi = bassa ? 30 : 48;
      let precedente;
      for (let j = 0; j <= passi; j++) {
        const theta = rot + i + j / passi * Math.PI * 2;
        const dy = alto * (.13 + .36 * j / passi), rr = r * (1 - dy / alto) * 1.07 + .08;
        const p = [x + Math.cos(theta) * rr, base + dy, z + Math.sin(theta) * rr];
        if (precedente) filo(precedente, p);
        punto(p, '#ffe2a0', 1);
        if (j % (bassa ? 6 : 5) === 0) {
          agg(new T.IcosahedronGeometry(.14, 0).translate(...p), j % 2 ? '#deb65e' : '#b9474d');
        }
        precedente = p;
      }
    }
    const cima = y + h * .25 * .78 + (coni - 1) * passo + alto * .95 + .22;
    const stella = sagoma('stelle')[0].map(([u,v]) => new T.Vector2(u*.65,v*.65));
    agg(new T.ExtrudeGeometry(new T.Shape(stella), { depth:.09, bevelEnabled:false })
      .translate(x,cima,z-.045), '#d9ad49');
    for (let i = 1; i < stella.length; i++) {
      const p = v => [x+v.x,cima+v.y,z+.05];
      traccia(p(stella[i-1]),p(stella[i]),'#ffd169',1);
    }
  }
}
