// --- citta-nuova-45 riva inizio ---
// Riva, ciclabile e sentieri del compito 45a. Nessuno stato globale.

function dentro(x, z, p) {
  let yes = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) yes = !yes;
  }
  return yes;
}

function anelli(m) {
  return [m.costa, ...(m.penisole || []).map(p => p.punti), m.isolotto].filter(p => p && p.length > 2);
}

export function dentroTerra45(m, x, z) {
  return anelli(m).some(p => dentro(x, z, p));
}

function distLinea(x, z, punti) {
  let d = Infinity;
  for (let i = 1; i < punti.length; i++) {
    const a = punti[i - 1], b = punti[i], dx = b[0] - a[0], dz = b[1] - a[1];
    let u = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1);
    if (u < 0) u = 0; else if (u > 1) u = 1;
    d = Math.min(d, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u));
  }
  return d;
}

// Bordo d'acqua solo se un lato è terra e l'altro no. La corda fra gli attacchi
// delle penisole ha terra da entrambe le parti e non riceve massi né sabbia.
export function bordoAcqua45(m, x, z) {
  let best = Infinity, nx = 0, nz = 0, px = x, pz = z;
  for (const linea of anelli(m)) {
    const n = linea.length;
    for (let i = 0; i < n; i++) {
      const a = linea[i], b = linea[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1], den = dx * dx + dz * dz || 1;
      let u = ((x - a[0]) * dx + (z - a[1]) * dz) / den;
      if (u < 0) u = 0; else if (u > 1) u = 1;
      const qx = a[0] + dx * u, qz = a[1] + dz * u, d = Math.hypot(x - qx, z - qz);
      if (d < best) {
        best = d;
        const l = Math.hypot(dx, dz) || 1;
        nx = -dz / l; nz = dx / l; px = qx; pz = qz;
      }
    }
  }
  if (best > 2.4) return null;
  const landL = dentroTerra45(m, px + nx * 2.4, pz + nz * 2.4);
  const landR = dentroTerra45(m, px - nx * 2.4, pz - nz * 2.4);
  if (landL === landR) return null;
  const verso = landL ? -1 : 1;
  return { nx: nx * verso, nz: nz * verso };
}

// Ellisse del laghetto (raggio 2,2 m, schiacciata a 0,72) ruotata come l'istanza.
export function nelLaghetto45(s, x, z, margine = 0.35) {
  const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0);
  const dx = x - s.x, dz = z - s.z;
  const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
  const rx = 2.2 + margine, rz = 2.2 * 0.72 + margine;
  return (lx * lx) / (rx * rx) + (lz * lz) / (rz * rz) < 1;
}

function suZebra(zebre, x, z, extra) {
  for (const q of zebre || []) {
    const tx = q.tx ?? q.dx ?? 1, tz = q.tz ?? q.dz ?? 0;
    const dx = x - (q.cx ?? q.x), dz = z - (q.cz ?? q.z);
    const u = dx * tx + dz * tz, v = -dx * tz + dz * tx;
    if (Math.abs(u) < (q.hl || 2) + extra && Math.abs(v) < (q.hw || 4) + extra) return true;
  }
  return false;
}

function ostacolo45(m, x, z, opzioni) {
  const r = opzioni.raggio || 1.15;
  for (const s of m.strade || []) {
    const hw = (s.larghezza || (s.corsie >= 4 ? 16.5 : 8.8)) / 2;
    if (distLinea(x, z, s.punti) < hw + r) return true;
  }
  for (const pista of opzioni.piste || m.piste32 || []) {
    if (distLinea(x, z, pista.punti) < 1.3 + r) return true;
  }
  const pass = [m.lungolago?.passeggiata, ...(m.lungolago?.passeggiataPenisole || [])].filter(Boolean);
  for (const linea of pass) if (distLinea(x, z, linea) < 1.7) return true;
  if (suZebra(opzioni.zebre, x, z, r)) return true;
  for (const s of opzioni.stagni || []) if (nelLaghetto45(s, x, z, 0.5)) return true;
  return false;
}

// Massi solo sul bordo che ha acqua da un lato, spostati verso l'acqua.
export function scogliAcqua45(m, opzioni = {}) {
  const out = [];
  for (const linea of anelli(m)) {
    let resto = 0;
    const n = linea.length;
    for (let i = 1; i <= n; i++) {
      const a = linea[i - 1], b = linea[i % n];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.01) continue;
      const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, nx = -tz, nz = tx;
      for (let s = resto; s < l; s += 4.2) {
        const u = s / l, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
        if (z < 75) continue;
        const landL = dentroTerra45(m, x + nx * 2.4, z + nz * 2.4);
        const landR = dentroTerra45(m, x - nx * 2.4, z - nz * 2.4);
        if (landL === landR) continue;
        const verso = landL ? -1 : 1;
        const rx = x + nx * verso * 1.05, rz = z + nz * verso * 1.05;
        if (dentroTerra45(m, rx, rz) || ostacolo45(m, rx, rz, opzioni)) continue;
        const h = 0.65 + (out.length % 5) * 0.09;
        out.push({ x: rx, z: rz, y: -0.12, sx: 1.35, sy: h / 1.72, sz: 1.1, rot: (out.length % 9) * 0.7, fonte: 'scogliera45', altezza32: h });
      }
      resto = (resto - l) % 4.2;
      if (resto < 0) resto += 4.2;
    }
  }
  return out;
}

function distOBB(x, z, b) {
  const dx = x - b.cx, dz = z - b.cz;
  const lx = dx * b.cs - dz * b.sn, lz = dx * b.sn + dz * b.cs;
  return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(lz) - b.hd));
}

// Tronco sull'impronta vera, e per le torri entro il raggio di base più 2,5 m.
export function troncoSuEdificio45(x, z, edifici, torri) {
  for (const t of torri || []) {
    const r = (t.rBase || 11) + 2.5;
    if ((x - t.x) * (x - t.x) + (z - t.z) * (z - t.z) < r * r) return true;
  }
  for (const b of edifici || []) {
    if (b.tipo === 'torre' || b.tipo === 'esclusa14') continue;
    if (distOBB(x, z, b) === 0) return true;
  }
  return false;
}

function puntoVicino(pt, linee) {
  let best = null, dMin = Infinity;
  for (const linea of linee) for (let i = 1; i < linea.length; i++) {
    const a = linea[i - 1], b = linea[i], dx = b[0] - a[0], dz = b[1] - a[1];
    let u = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / (dx * dx + dz * dz || 1);
    if (u < 0) u = 0; else if (u > 1) u = 1;
    const x = a[0] + dx * u, z = a[1] + dz * u, d = Math.hypot(pt[0] - x, pt[1] - z);
    if (d < dMin) { dMin = d; best = [x, z]; }
  }
  return best;
}

function suCarreggiata(m, x, z) {
  for (const s of m.strade || []) {
    const hw = (s.larghezza || 8.8) / 2;
    if (distLinea(x, z, s.punti) < hw + 0.4) return true;
  }
  return false;
}

function liberoDaStrada(m, x, z) {
  return dentroTerra45(m, x, z) && !suCarreggiata(m, x, z);
}

// Un solo tratto di asfalto, corto e non lungo la corsia: è l'attraversamento verso il marciapiede.
function attraversamentoBreve(m, pts) {
  let su = 0, tratti = 0, aperto = false;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / 1.2));
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
      if (!dentroTerra45(m, x, z)) return false;
      const on = suCarreggiata(m, x, z);
      if (on) { if (!aperto) { tratti++; aperto = true; } if (k > 0) su += len / n; }
      else aperto = false;
    }
  }
  return tratti <= 1 && su <= 14 && su > 0;
}

function collegaMarciapiede(m, centro, meta) {
  if (!meta) return null;
  const dx = meta[0] - centro[0], dz = meta[1] - centro[1], l = Math.hypot(dx, dz) || 1;
  const inizio = [centro[0] + dx / l * 3, centro[1] + dz / l * 3];
  const prova = (pts) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
      for (let k = 0; k <= n; k++) if (!liberoDaStrada(m, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false;
    }
    return true;
  };
  const px = -dz / l, pz = dx / l;
  const rette = [[inizio, meta]];
  for (const lato of [8, -8, 14, -14, 22, -22]) {
    const mezzo = [(inizio[0] + meta[0]) / 2 + px * lato, (inizio[1] + meta[1]) / 2 + pz * lato];
    rette.push([inizio, mezzo, meta]);
  }
  for (const pts of rette) if (prova(pts)) return pts;
  for (const pts of rette) if (attraversamentoBreve(m, pts)) return pts;
  return null;
}

// Piazzole di sosta agli innesti, con rastrelliere di lato alla sede ciclabile.
export function piazzeCiclabile45(m) {
  const pass = [m.lungolago?.passeggiata, ...(m.lungolago?.passeggiataPenisole || [])].filter(Boolean);
  const piazze = [];
  for (const v of (m.piste32 || []).slice(1)) {
    const [x, z] = v.punti.at(-1);
    const laghetto = v.id === 'anello-laghetto';
    const lato = -Math.sign(x);
    const centro = laghetto ? [x, z + .65] : [x + lato * .65, z];
    // Ai fari si raggiunge il marciapiede sullo stesso lato del collo.
    const meta = laghetto ? puntoVicino(centro, pass) : [x - lato * 1.9, z - 5];
    const collegamento = collegaMarciapiede(m, centro, meta);
    piazze.push({
      id: v.id, x: centro[0], z: centro[1], r: 3, collegamento,
      rastrelliera: laghetto ? [x + 1.65, z + 2.3] : [x + lato * 2.35, z + 1.25]
    });
  }
  m.piazze45 = piazze;
  return piazze;
}

// Sentiero a tornanti sulla montagna, pendenza ≤ 18 %. Null se non si può fare bene.
export function tornante45(h, montagne, THREE) {
  if (!montagne || !h?.posto || !h.punti?.length) return null;
  montagne.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), orig = new THREE.Vector3(), giu = new THREE.Vector3(0, -1, 0);
  const quota = (x, z) => {
    ray.set(orig.set(x, 2500, z), giu);
    const hit = ray.intersectObject(montagne, false)[0];
    if (!hit) return null;
    return { y: hit.point.y, ny: hit.face?.normal?.y ?? 1 };
  };
  const casa = h.posto, meta = h.punti.at(-1);
  const dx0 = meta[0] - casa.x, dz0 = meta[1] - casa.z, L0 = Math.hypot(dx0, dz0) || 1;
  const bordo = Math.hypot(casa.w || 4, casa.d || 4) / 2 + 1.1;
  const x0 = casa.x + dx0 / L0 * bordo, z0 = casa.z + dz0 / L0 * bordo;
  const q0 = quota(x0, z0);
  if (!q0) return null;
  let punti = [[x0, z0, q0.y]];
  const pendenzaOk = (lista) => {
    for (let i = 1; i < lista.length; i++) {
      const a = lista[i - 1], b = lista[i], dh = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dh > 0.2 && Math.abs(b[2] - a[2]) / dh > 0.18) return false;
    }
    return lista.length >= 3;
  };
  const qMeta = quota(meta[0], meta[1]);
  if (qMeta && Math.abs(qMeta.y - q0.y) / (Math.hypot(meta[0] - x0, meta[1] - z0) || 1) <= 0.18) {
    const dh = Math.hypot(meta[0] - x0, meta[1] - z0);
    const n = Math.max(2, Math.ceil(dh / 4));
    const dritto = [[x0, z0, q0.y]];
    let ok = true;
    for (let i = 1; i <= n; i++) {
      const t = i / n, xx = x0 + (meta[0] - x0) * t, zz = z0 + (meta[1] - z0) * t;
      const s = quota(xx, zz);
      if (!s) { ok = false; break; }
      dritto.push([xx, zz, s.y]);
    }
    if (ok && pendenzaOk(dritto)) punti = dritto;
  }
  if (punti.length < 3) {
    let x = x0, z = z0, y = q0.y, lato = 1;
    const partenzaPiana = q0.ny > 0.99;
    for (let passo = 0; passo < 42; passo++) {
      const rest = Math.hypot(meta[0] - x, meta[1] - z);
      const vicino = quota(x, z);
      if (rest < 8 || (vicino && vicino.ny > 0.92 && passo > 2 && (!partenzaPiana || y < q0.y - 1))) break;
      const camp = [quota(x + 4, z), quota(x - 4, z), quota(x, z + 4), quota(x, z - 4)];
      if (camp.some(c => !c)) break;
      const gx = (camp[0].y - camp[1].y) / 8, gz = (camp[2].y - camp[3].y) / 8, g = Math.hypot(gx, gz);
      const piano = g < 0.07;
      const dx = piano ? (meta[0] - x) / rest : -gx / g;
      const dz = piano ? (meta[1] - z) / rest : -gz / g;
      const px = -dz, pz = dx;
      let messo = false;
      for (const scala of [1, 0.55, 0.3]) {
        const lung = 12 * scala, avanzo = piano ? lung : lung * 0.15;
        const traverso = piano ? 0 : lato * lung;
        const nx = x + px * traverso + dx * avanzo, nz = z + pz * traverso + dz * avanzo;
        const nCamp = Math.max(1, Math.ceil(Math.hypot(nx - x, nz - z) / 4));
        const acc = [];
        let ok = true;
        for (let i = 1; i <= nCamp; i++) {
          const t = i / nCamp, xx = x + (nx - x) * t, zz = z + (nz - z) * t, s = quota(xx, zz);
          if (!s) { ok = false; break; }
          const prev = acc.length ? acc.at(-1) : [x, z, y];
          const dd = Math.hypot(xx - prev[0], zz - prev[1]);
          if (dd > 0.2 && Math.abs(s.y - prev[2]) / dd > 0.18) { ok = false; break; }
          acc.push([xx, zz, s.y]);
        }
        if (!ok) continue;
        punti.push(...acc);
        x = punti.at(-1)[0]; z = punti.at(-1)[1]; y = punti.at(-1)[2];
        lato = -lato;
        messo = true;
        break;
      }
      if (!messo) return null;
    }
  }
  if (!pendenzaOk(punti)) return null;
  const rilievo = [], mezzo = 0.45;
  for (let i = 0; i < punti.length; i++) {
    const p = punti[i];
    const a = punti[Math.max(0, i - 1)], b = punti[Math.min(punti.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1], ll = Math.hypot(tx, tz) || 1;
    tx /= ll; tz /= ll;
    rilievo.push([p[0] - tz * mezzo, p[2] + 0.05, p[1] + tx * mezzo, p[0] + tz * mezzo, p[2] + 0.05, p[1] - tx * mezzo]);
  }
  let pendenzaMax = 0;
  for (let i = 1; i < punti.length; i++) {
    const a = punti[i - 1], b = punti[i], dh = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dh > 0.2) pendenzaMax = Math.max(pendenzaMax, Math.abs(b[2] - a[2]) / dh);
  }
  return { punti: punti.map(p => [p[0], p[1]]), rilievo, pendenzaMax };
}
// --- citta-nuova-45 riva fine ---
