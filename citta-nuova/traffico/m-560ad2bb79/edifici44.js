// Compito 44: fessure, porte e alberi. Non sposta torri, scuola, ospedale, mercato, stadio.
// Telaio unico, lo stesso di ruotaPunto e distPuntoOBB11 (y in su, rotazione Y di three.js):
//   mondo: x = cx + cos(rot)*lx + sin(rot)*lz ,  z = cz - sin(rot)*lx + cos(rot)*lz
//   locale: lx = dx*cos - dz*sin ,  lz = dx*sin + dz*cos
// Prova: rot = 0, locale (1, 0) → mondo (cx+1, cz). rot = π/2, locale (0, 1) → mondo (cx+1, cz).

const MOBILE = new Set(["casa", "palazzo", "azienda"]);
const TOCCA = 0.0;
const FESSURA = 0.04;
const PASSO = 0.35;

export function mondo(b, lx, lz) {
  return [b.cx + b.cs * lx + b.sn * lz, b.cz - b.sn * lx + b.cs * lz];
}
export function loc(b, x, z) {
  const dx = x - b.cx, dz = z - b.cz;
  return [dx * b.cs - dz * b.sn, dx * b.sn + dz * b.cs];
}

function mezzo(b) {
  return Math.hypot(b.hw, b.hd);
}

function raggioAsse(b, ax, az) {
  return b.hw * Math.abs(b.cs * ax - b.sn * az) + b.hd * Math.abs(b.sn * ax + b.cs * az);
}

// Separazione SAT. Penetrazione > 0 se i rettangoli si compenetrano.
// L'asse punta da a verso b (verso in cui a si avvicina a b).
function separaSat(a, b) {
  const dx = b.cx - a.cx, dz = b.cz - a.cz;
  const assi = [[a.cs, -a.sn], [a.sn, a.cs], [b.cs, -b.sn], [b.sn, b.cs]];
  let pen = Infinity, vx = 1, vz = 0, stacca = false, aperto = Infinity, ox = 1, oz = 0;
  for (const [ax, az] of assi) {
    const proj = dx * ax + dz * az;
    const gap = Math.abs(proj) - raggioAsse(a, ax, az) - raggioAsse(b, ax, az);
    const s = proj >= 0 ? 1 : -1;
    if (gap >= 0) {
      stacca = true;
      if (gap < aperto) { aperto = gap; ox = ax * s; oz = az * s; }
    } else if (-gap < pen) {
      pen = -gap; vx = ax * s; vz = az * s;
    }
  }
  if (stacca) return { penetrazione: 0, vx: ox, vz: oz, satGap: aperto };
  const l = Math.hypot(vx, vz) || 1;
  return { penetrazione: pen, vx: vx / l, vz: vz / l, satGap: -pen };
}

function* perimetro(b, passo = PASSO) {
  const lati = [[-b.hw, -b.hd, b.hw, -b.hd], [b.hw, -b.hd, b.hw, b.hd], [b.hw, b.hd, -b.hw, b.hd], [-b.hw, b.hd, -b.hw, -b.hd]];
  for (const [a, c, e, f] of lati) {
    const n = Math.max(1, Math.ceil(Math.hypot(e - a, f - c) / passo));
    for (let k = 0; k <= n; k++) yield mondo(b, a + (e - a) * k / n, c + (f - c) * k / n);
  }
}

function puntoSulBox(b, x, z) {
  let [lx, lz] = loc(b, x, z);
  lx = Math.max(-b.hw, Math.min(b.hw, lx));
  lz = Math.max(-b.hd, Math.min(b.hd, lz));
  return mondo(b, lx, lz);
}

function dentro(b, x, z, pad = 0) {
  const [lx, lz] = loc(b, x, z);
  return Math.abs(lx) <= b.hw + pad && Math.abs(lz) <= b.hd + pad;
}

export function distanza(b, x, z) {
  const [lx, lz] = loc(b, x, z);
  return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(lz) - b.hd));
}

// Distanza euclidea fra i bordi. gap > 0 separati, 0 a contatto.
export function misura(a, b) {
  const sat = separaSat(a, b);
  if (sat.penetrazione > 0.02) return { gap: -sat.penetrazione, vx: sat.vx, vz: sat.vz };
  let best = Infinity, ax = sat.vx, az = sat.vz;
  const prova = (p, q) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz);
    if (d < best) {
      best = d;
      if (d > 1e-4) { ax = dx / d; az = dz / d; }
    }
  };
  for (const p of perimetro(a)) prova(p, puntoSulBox(b, p[0], p[1]));
  for (const p of perimetro(b)) {
    const q = puntoSulBox(a, p[0], p[1]);
    const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz);
    if (d < best) {
      best = d;
      if (d > 1e-4) { ax = dx / d; az = dz / d; }
    }
  }
  if (!Number.isFinite(best)) best = Math.max(0, sat.satGap);
  return { gap: best, vx: ax, vz: az };
}

function soglia(a, b) {
  return a.tipo === "palazzo" && b.tipo === "palazzo" ? 6 : 3;
}

// Margine sopra la soglia dell'audit, così un campionamento un po' più basso resta comunque ≥ 3 m o ≥ 6 m.
function obiettivoAperto(a, b) {
  return soglia(a, b) + 0.35;
}

function illegale(gap, a, b) {
  // Stesse soglie dell'audit: compenetrazione oltre 5 cm, oppure fessura fra 5 cm e 3 m (6 m fra palazzi).
  if (gap < -0.05) return true;
  return gap > 0.05 && gap < soglia(a, b);
}

function copia(b) {
  return { cx: b.cx, cz: b.cz, hw: b.hw, hd: b.hd, w: b.w, d: b.d };
}
function ripristina(b, s) {
  b.cx = s.cx; b.cz = s.cz; b.hw = s.hw; b.hd = s.hd; b.w = s.w; b.d = s.d;
}

// `avanza` è lo spostamento voluto del bordo lungo (vx, vz): positivo verso il vicino.
// La faccia contribuisce `a * |dot|`; il resto, se serve, è una traslazione.
function muoviFaccia(b, vx, vz, avanza, origine, trasla) {
  const dotX = b.cs * vx - b.sn * vz;
  const dotZ = b.sn * vx + b.cs * vz;
  const usaX = Math.abs(dotX) >= Math.abs(dotZ);
  const dot = usaX ? dotX : dotZ;
  const ad = Math.abs(dot);
  const limita = (v) => Math.max(-3.2, Math.min(3.2, v));
  if (ad < 0.35) {
    if (!trasla) return 0;
    const lim = limita(avanza);
    b.cx += vx * lim;
    b.cz += vz * lim;
    return lim;
  }
  const segno = dot >= 0 ? 1 : -1;
  const meta = usaX ? b.hw : b.hd;
  const meta0 = usaX ? origine.hw : origine.hd;
  // In chiusura si resta almeno sul corpo già costruito; in apertura si può scendere a 1,7 m.
  const minM = avanza < 0 ? Math.min(meta0, 1.7) : Math.min(meta0, Math.max(2.05, meta0 * 0.58));
  const maxM = meta0 * 1.42;
  const locale = avanza / ad;
  const nuovo = Math.max(minM, Math.min(maxM, meta + locale / 2));
  const a = (nuovo - meta) * 2;
  const shift = segno * a / 2;
  if (usaX) {
    b.hw = nuovo;
    b.cx += b.cs * shift;
    b.cz -= b.sn * shift;
  } else {
    b.hd = nuovo;
    b.cx += b.sn * shift;
    b.cz += b.cs * shift;
  }
  b.w = b.hw * 2;
  b.d = b.hd * 2;
  const effetto = a * ad;
  let extra = 0;
  if (trasla && Math.abs(avanza - effetto) > 0.05) {
    extra = limita(avanza - effetto);
    b.cx += vx * extra;
    b.cz += vz * extra;
  }
  return effetto + extra;
}

function campioni(b) {
  const out = [];
  const passo = 1.15;
  const u0 = Math.max(0.15, b.hw - 0.2), v0 = Math.max(0.15, b.hd - 0.2);
  for (let u = -u0; u <= u0 + 1e-6; u += passo) {
    for (let v = -v0; v <= v0 + 1e-6; v += passo) out.push(mondo(b, u, v));
  }
  out.push(mondo(b, 0, 0));
  return out;
}

function contaVincoli(b, ctx) {
  let asfalto = 0, pista = 0, fuori = 0, lotto = 0, ospedale = 0;
  const h = ctx.ospedale;
  for (const [x, z] of campioni(b)) {
    if (ctx.suAsfalto(x, z)) asfalto++;
    if (ctx.suPista(x, z)) pista++;
    if (!ctx.inTerra(x, z)) fuori++;
    if (h && Math.abs(x - h.x) < h.w / 2 - 0.15 && Math.abs(z - h.z) < h.d / 2 - 0.15) ospedale++;
    for (const lot of ctx.lottiVicini(x, z)) if (dentro(lot, x, z, -0.05)) { lotto++; break; }
  }
  return { asfalto, pista, fuori, lotto, ospedale };
}

function peggiora(ora, prima) {
  return ora.asfalto > prima.asfalto || ora.pista > prima.pista || ora.fuori > prima.fuori || ora.lotto > prima.lotto || ora.ospedale > prima.ospedale;
}

function scarto(gap, limite) {
  if (gap < -0.02) return -gap + 0.05;
  if (gap <= FESSURA || gap >= limite) return 0;
  return Math.min(gap - TOCCA, limite - gap);
}

function penVicine(b, edifici) {
  const out = [];
  for (const o of edifici) {
    if (o === b || o.tipo === "esclusa14") continue;
    if (Math.hypot(o.cx - b.cx, o.cz - b.cz) > mezzo(o) + mezzo(b) + 2) continue;
    out.push([o, separaSat(b, o).penetrazione]);
  }
  return out;
}

// Una compenetrazione può calare (stiamo separando i due), non crescere verso un terzo.
function penOk(b, prima, edifici) {
  const viste = new Set();
  for (const [o, pen0] of prima) {
    viste.add(o);
    const pen = separaSat(b, o).penetrazione;
    if (pen > 0.045 && pen > pen0 + 0.02) return false;
  }
  for (const o of edifici) {
    if (o === b || viste.has(o) || o.tipo === "esclusa14") continue;
    if (Math.hypot(o.cx - b.cx, o.cz - b.cz) > mezzo(o) + mezzo(b) + 0.4) continue;
    if (separaSat(b, o).penetrazione > 0.045) return false;
  }
  return true;
}

// Punto 1,2 m davanti alla porta: stesso verso di ruotaPunto(0, d, ry).
export function avanti(p, dist) {
  return [p.x + Math.sin(p.ry) * dist, p.z + Math.cos(p.ry) * dist];
}

function distSeg(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

function distPoli(x, z, pts) {
  if (!pts || pts.length < 2) return Infinity;
  let m = Infinity;
  for (let i = 1; i < pts.length; i++) m = Math.min(m, distSeg(x, z, pts[i - 1], pts[i]));
  return m;
}

function servito(x, z, ctx) {
  if (ctx.suAsfalto(x, z)) return false;
  const bordo = ctx.distBordo(x, z);
  // Fascia del marciapiede: fuori dalla carreggiata e entro 4 m dal bordo, come il controllo delle porte.
  if (bordo > 0.2 && bordo <= 4.05) return true;
  if (ctx.passeggiata && distPoli(x, z, ctx.passeggiata) <= 2.5) return true;
  for (const linea of ctx.passeggiate || []) if (distPoli(x, z, linea) <= 2.5) return true;
  for (const p of ctx.piazze || []) if (Math.hypot(x - p.x, z - p.z) <= (p.r || 3) + 0.3) return true;
  for (const c of ctx.paths) if (c.punti && distPoli(x, z, c.punti) <= 1.5) return true;
  return false;
}

function ostacoloPunto(x, z, ctx, self) {
  if (ctx.suAsfalto(x, z) || !ctx.inTerra(x, z)) return true;
  const h = ctx.ospedale;
  if (h && Math.abs(x - h.x) < h.w / 2 + 0.4 && Math.abs(z - h.z) < h.d / 2 + 0.4) return true;
  for (const b of ctx.edifici) {
    if (b === self || b.tipo === "esclusa14") continue;
    if (dentro(b, x, z, 0.12)) return true;
  }
  return false;
}

// Segmento fuori dall'asfalto, dagli edifici e dal lotto dell'ospedale, fino al marciapiede.
function collega(x, z, ctx, self) {
  const linea = (tx, tz) => {
    const d = Math.hypot(tx - x, tz - z);
    if (d < 0.35) return null;
    const n = Math.max(1, Math.ceil(d / 0.45));
    for (let i = 1; i <= n; i++) {
      const px = x + (tx - x) * i / n, pz = z + (tz - z) * i / n;
      if (ostacoloPunto(px, pz, ctx, self)) return null;
      if (self && Math.hypot(px - x, pz - z) > 0.75 && dentro(self, px, pz, 0.02)) return null;
    }
    const punti = [[Math.round(x * 100) / 100, Math.round(z * 100) / 100]];
    const nVer = Math.max(1, Math.ceil(d / 1.7));
    for (let i = 1; i <= nVer; i++) punti.push([Math.round((x + (tx - x) * i / nVer) * 100) / 100, Math.round((z + (tz - z) * i / nVer) * 100) / 100]);
    return punti;
  };
  let best = null, bd = 22;
  for (const c of ctx.paths || []) {
    if (!c.punti || c.punti.length < 2) continue;
    for (let i = 1; i < c.punti.length; i++) {
      const a = c.punti[i - 1], bpt = c.punti[i];
      const dx = bpt[0] - a[0], dz = bpt[1] - a[1], l2 = dx * dx + dz * dz || 1;
      let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const qx = a[0] + dx * t, qz = a[1] + dz * t;
      const dist = Math.hypot(qx - x, qz - z);
      if (dist < bd && dist > 0.5) { bd = dist; best = [qx, qz]; }
    }
  }
  const mete = [];
  if (best) {
    const d = Math.hypot(best[0] - x, best[1] - z);
    const ux = (best[0] - x) / d, uz = (best[1] - z) / d;
    const stop = Math.max(0.45, d - 0.8);
    mete.push([stop, x + ux * stop, z + uz * stop]);
  }
  let db = Infinity;
  for (const r of [3, 6, 10, 16]) {
    if (r >= db) break;
    for (let k = 0; k < 24; k++) {
      const ang = k * Math.PI / 12;
      const tx = x + Math.cos(ang) * r, tz = z + Math.sin(ang) * r;
      const bordo = ctx.distBordo(tx, tz);
      if (bordo > 0.6 && bordo <= 3.2 && r < db) { db = r; mete.push([r, tx, tz]); }
    }
  }
  mete.sort((a, b) => a[0] - b[0]);
  for (const m of mete) {
    const diretta = linea(m[1], m[2]);
    if (diretta) return diretta;
  }
  const passi = (dirx, dirz) => {
    const punti = [[Math.round(x * 100) / 100, Math.round(z * 100) / 100]];
    let cx = x, cz = z;
    for (let s = 0; s < 100; s++) {
      if (s % 5 === 4) {
        let meglio = ctx.distBordo(cx, cz), bx = dirx, bz = dirz;
        for (let k = 0; k < 16; k++) {
          const a = k * Math.PI / 8;
          const d = ctx.distBordo(cx + Math.cos(a) * 1.6, cz + Math.sin(a) * 1.6);
          if (d < meglio - 0.05) { meglio = d; bx = Math.cos(a); bz = Math.sin(a); }
        }
        dirx = bx; dirz = bz;
      }
      const nx = cx + dirx * 0.55, nz = cz + dirz * 0.55;
      if (ostacoloPunto(nx, nz, ctx, self)) {
        let mosso = false;
        for (const lato of [1, -1]) {
          const tx = cx - dirz * lato * 0.7, tz = cz + dirx * lato * 0.7;
          if (!ostacoloPunto(tx, tz, ctx, self)) {
            cx = tx; cz = tz; punti.push([Math.round(cx * 100) / 100, Math.round(cz * 100) / 100]); mosso = true; break;
          }
        }
        if (!mosso) return null;
        continue;
      }
      cx = nx; cz = nz;
      // Un punto ogni 1,7 m: il nastro di ghiaia costa un cilindro per vertice.
      const ultimo = punti[punti.length - 1];
      if (Math.hypot(cx - ultimo[0], cz - ultimo[1]) >= 1.7) punti.push([Math.round(cx * 100) / 100, Math.round(cz * 100) / 100]);
      const bordo = ctx.distBordo(cx, cz);
      let vicino = Infinity;
      for (const c of ctx.paths || []) if (c.punti) vicino = Math.min(vicino, distPoli(cx, cz, c.punti));
      if ((bordo > 0.45 && bordo <= 3.6) || vicino <= 1.15) {
        const fine = punti[punti.length - 1];
        if (Math.hypot(cx - fine[0], cz - fine[1]) > 0.2) punti.push([Math.round(cx * 100) / 100, Math.round(cz * 100) / 100]);
        return punti;
      }
    }
    return null;
  };
  let dirx = 1, dirz = 0, meglio = Infinity;
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12;
    for (const r of [2, 8, 16]) {
      const d = ctx.distBordo(x + Math.cos(a) * r, z + Math.sin(a) * r);
      if (d < meglio) { meglio = d; dirx = Math.cos(a); dirz = Math.sin(a); }
    }
  }
  let verso = null, bestP = 14;
  for (const c of ctx.paths || []) {
    if (!c.punti) continue;
    for (let i = 0; i < c.punti.length; i += 2) {
      const q = c.punti[i];
      const d = Math.hypot(q[0] - x, q[1] - z);
      if (d < bestP && d > 0.4) { bestP = d; verso = [(q[0] - x) / d, (q[1] - z) / d]; }
    }
  }
  if (verso) {
    const dalPercorso = passi(verso[0], verso[1]);
    if (dalPercorso) return dalPercorso;
  }
  const dritto = passi(dirx, dirz);
  if (dritto) return dritto;
  return passi(-dirz, dirx) || passi(dirz, -dirx);
}

function faccePorta(b) {
  // ry: la +Z locale della porta guarda fuori. Lo scorrimento cerca un varco se il centro faccia è coperto.
  const out = [];
  const lati = [
    { asse: "z", lato: 1, ry: b.rot },
    { asse: "z", lato: -1, ry: b.rot + Math.PI },
    { asse: "x", lato: 1, ry: b.rot + Math.PI / 2 },
    { asse: "x", lato: -1, ry: b.rot - Math.PI / 2 }
  ];
  for (const l of lati) {
    for (const scorr of [0, 0.4, -0.4]) {
      if (l.asse === "z") out.push({ lx: scorr * b.hw, lz: l.lato * (b.hd + 0.16), ry: l.ry });
      else out.push({ lx: l.lato * (b.hw + 0.16), lz: scorr * b.hd, ry: l.ry });
    }
  }
  return out;
}

function liberoDavanti(b, p, ctx) {
  for (const d of [0.4, 0.8, 1.2, 1.5]) {
    const [x, z] = avanti(p, d);
    if (ctx.suAsfalto(x, z)) return false;
    for (const o of ctx.edifici) {
      if (o === b || o.tipo === "esclusa14") continue;
      // Il punto deve stare fuori dall'altro edificio: l'audit segnala già 10 cm dentro.
      if (dentro(o, x, z, 0.05)) return false;
    }
  }
  return true;
}

function applicaPunto(b, origine, x, z) {
  const dx = x - origine.cx, dz = z - origine.cz;
  let lx = dx * b.cs - dz * b.sn;
  let lz = dx * b.sn + dz * b.cs;
  lx *= b.hw / origine.hw;
  lz *= b.hd / origine.hd;
  return mondo(b, lx, lz);
}

function centroGeo(g) {
  const attr = g && g.getAttribute && g.getAttribute("position");
  if (!attr || !attr.count || !attr.array) return null;
  const arr = attr.array;
  const step = Math.max(1, Math.floor(attr.count / 64));
  let x = 0, z = 0, n = 0;
  for (let i = 0; i < attr.count; i += step) { x += arr[i * 3]; z += arr[i * 3 + 2]; n++; }
  return n ? [x / n, z / n] : null;
}

function scalaGeo(g, b, origine) {
  const attr = g.getAttribute("position");
  if (!attr || !attr.count || !attr.array) return false;
  const arr = attr.array;
  for (let i = 0; i < attr.count; i++) {
    const [x, z] = applicaPunto(b, origine, arr[i * 3], arr[i * 3 + 2]);
    arr[i * 3] = x;
    arr[i * 3 + 2] = z;
  }
  attr.needsUpdate = true;
  if (g.computeVertexNormals) g.computeVertexNormals();
  if (g.computeBoundingSphere) g.computeBoundingSphere();
  return true;
}

function edificioPiuVicino(lista, x, z, max) {
  let best = null, bd = max;
  for (const b of lista) {
    if (!MOBILE.has(b.tipo)) continue;
    const d = distanza(b, x, z);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function grigliaLotti(lots) {
  const celle = new Map();
  const C = 18;
  const fatti = [];
  for (const q of lots || []) {
    if (!Number.isFinite(q.x) || !Number.isFinite(q.z)) continue;
    const rot = q.rot || 0;
    const o = { cx: q.x, cz: q.z, hw: q.w / 2, hd: q.d / 2, cs: Math.cos(rot), sn: Math.sin(rot), tipo: "lotto" };
    fatti.push(o);
    const rx = Math.abs(o.cs) * o.hw + Math.abs(o.sn) * o.hd;
    const rz = Math.abs(o.sn) * o.hw + Math.abs(o.cs) * o.hd;
    for (let ix = Math.floor((o.cx - rx) / C); ix <= Math.floor((o.cx + rx) / C); ix++) {
      for (let iz = Math.floor((o.cz - rz) / C); iz <= Math.floor((o.cz + rz) / C); iz++) {
        const k = ix + "," + iz;
        if (!celle.has(k)) celle.set(k, []);
        celle.get(k).push(o);
      }
    }
  }
  return (x, z) => {
    const visti = new Set();
    const out = [];
    for (let ix = Math.floor(x / C) - 1; ix <= Math.floor(x / C) + 1; ix++) {
      for (let iz = Math.floor(z / C) - 1; iz <= Math.floor(z / C) + 1; iz++) {
        for (const o of celle.get(ix + "," + iz) || []) if (!visti.has(o)) { visti.add(o); out.push(o); }
      }
    }
    return out;
  };
}

// --- citta-nuova-72 lotti edifici inizio ---
export function sistemaEdifici44(ctx) {
  const passi = passiEdifici72(ctx);
  let passo;
  do { passo = passi.next(); } while (!passo.done);
  return passo.value;
}
// --- citta-nuova-72 lotti edifici fine ---
export function* passiEdifici72(ctx) {
  const edifici = (ctx.edifici || []).filter((b) => b && b.tipo !== "esclusa14");
  const orig = new WeakMap();
  for (const b of edifici) orig.set(b, { cx: b.cx, cz: b.cz, hw: b.hw, hd: b.hd });
  // Piazzole del compito 43: il centro della casa è scritto nel vialetto. Se la casa si sposta,
  // l'audit la segna orfana. Resta ferma; il vicino, se può, chiude o apre la fessura.
  const ancorePiazzola = [];
  for (const [idx, q] of (ctx.lots || []).entries()) {
    if (!q || q.tipo !== "casa" || !Number.isFinite(q.casa)) continue;
    const casa = (ctx.paths || []).find((p) => p && p.posto === idx && p.casa === q.casa && Number.isFinite(p.cx) && Number.isFinite(p.cz));
    if (casa) ancorePiazzola.push(casa);
  }
  const fermo = (b) => {
    const o = orig.get(b);
    if (!o) return false;
    for (const p of ancorePiazzola) if (Math.hypot(o.cx - p.cx, o.cz - p.cz) < 0.01) return true;
    return false;
  };
  const lottiVicini = grigliaLotti(ctx.lots);
  const ambiente = {
    ospedale: ctx.ospedale || null,
    suAsfalto: ctx.suAsfalto || (() => false),
    suPista: ctx.suPista || (() => false),
    inTerra: ctx.inTerra || (() => true),
    lottiVicini
  };
  // Conta solo il terreno nuovo, fuori dall'impronta di prima della mossa. Un accorciamento non aggiunge niente.
  const territorioOk = (b, prima) => {
    // Il campionamento della pianta può saltare un angolo che sporge sul parcheggio.
    const sagomaPrima = {...prima, cs: b.cs, sn: b.sn};
    for (const lotto of lottiVicini(b.cx, b.cz)) {
      const pen = separaSat(b, lotto).penetrazione;
      if (pen > 1e-6 && pen > separaSat(sagomaPrima, lotto).penetrazione + 1e-6) return false;
    }
    const h = ambiente.ospedale;
    for (const [x, z] of campioni(b)) {
      const dx = x - prima.cx, dz = z - prima.cz;
      const lx = dx * b.cs - dz * b.sn, lz = dx * b.sn + dz * b.cs;
      if (Math.abs(lx) <= prima.hw - 0.08 && Math.abs(lz) <= prima.hd - 0.08) continue;
      if (ambiente.suAsfalto(x, z) || ambiente.suPista(x, z) || !ambiente.inTerra(x, z)) return false;
      if (h && Math.abs(x - h.x) < h.w / 2 - 0.15 && Math.abs(z - h.z) < h.d / 2 - 0.15) return false;
      for (const lot of lottiVicini(x, z)) if (dentro(lot, x, z, -0.02)) return false;
    }
    return true;
  };

  const lecito = (b, primaPen, prima) => {
    if (!MOBILE.has(b.tipo) || fermo(b)) return false;
    if (b.hw < 1.7 || b.hd < 1.7) return false;
    if (!territorioOk(b, prima)) return false;
    if (!penOk(b, primaPen, edifici)) return false;
    return true;
  };

  const proponi = (b, vx, vz, avanza) => {
    if (!MOBILE.has(b.tipo) || fermo(b) || !Number.isFinite(avanza) || Math.abs(avanza) < 0.008) return 0;
    const prima = copia(b);
    const primaPen = penVicine(b, edifici);
    const tenta = (trasla) => {
      ripristina(b, prima);
      const fatto = muoviFaccia(b, vx, vz, avanza, orig.get(b), trasla);
      b.w = b.hw * 2; b.d = b.hd * 2;
      if (Math.abs(fatto) < 0.008 || !lecito(b, primaPen, prima)) { ripristina(b, prima); return 0; }
      return fatto;
    };
    // Prima faccia e traslazione insieme; se il terreno nuovo non è libero, solo la faccia.
    return tenta(true) || tenta(false);
  };

  let passi = 0, mossi = 0;
  const resti = [];
  const segna = (gia, a, b) => {
    if (MOBILE.has(a.tipo)) gia.add(a);
    if (MOBILE.has(b.tipo)) gia.add(b);
  };
  // Prima il contatto (schiera). Se il terreno non lo consente, si apre fino a 3,35 o 6,35 m.
  const applicaCoppia = (c, gia, target, scala) => {
    const ora = misura(c.a, c.b);
    const delta = ora.gap - target;
    if (Math.abs(delta) < 0.012) return !illegale(ora.gap, c.a, c.b);
    const bloccoA = !MOBILE.has(c.a.tipo) || gia.has(c.a) || fermo(c.a);
    const bloccoB = !MOBILE.has(c.b.tipo) || gia.has(c.b) || fermo(c.b);
    if (bloccoA && bloccoB) return false;
    const quota = bloccoA || bloccoB ? delta * scala : delta * scala * 0.5;
    if (!bloccoA) proponi(c.a, ora.vx, ora.vz, quota);
    if (!bloccoB) proponi(c.b, -ora.vx, -ora.vz, bloccoA ? delta * scala : quota);
    return !illegale(misura(c.a, c.b).gap, c.a, c.b);
  };

  for (let giro = 0; giro < 24; giro++) {
    const coppie = [];
    // --- citta-nuova-72 pausa edifici inizio ---
    yield;
    // --- citta-nuova-72 pausa edifici fine ---
    for (let i = 0; i < edifici.length; i++) {
      const a = edifici[i];
      for (let j = i + 1; j < edifici.length; j++) {
        const b = edifici[j];
        if (!MOBILE.has(a.tipo) && !MOBILE.has(b.tipo)) continue;
        if (Math.hypot(a.cx - b.cx, a.cz - b.cz) > mezzo(a) + mezzo(b) + 6.4) continue;
        const m = misura(a, b);
        if (!illegale(m.gap, a, b)) continue;
        coppie.push({ a, b });
      }
    }
    coppie.sort((p, q) => misura(p.a, p.b).gap - misura(q.a, q.b).gap);
    if (!coppie.length) break;
    const gia = new Set();
    let progresso = 0;
    for (const c of coppie) {
      // --- citta-nuova-72 pausa edifici inizio ---
      yield;
      // --- citta-nuova-72 pausa edifici fine ---
      if (gia.has(c.a) && gia.has(c.b)) continue;
      if (!illegale(misura(c.a, c.b).gap, c.a, c.b)) continue;
      const aperto = obiettivoAperto(c.a, c.b);
      let risolto = false;
      for (const target of [TOCCA, aperto]) {
        for (const scala of [1, 0.5, 0.25]) {
          const sa = copia(c.a), sb = copia(c.b);
          if (applicaCoppia(c, gia, target, scala)) {
            segna(gia, c.a, c.b);
            progresso += 1;
            risolto = true;
            break;
          }
          ripristina(c.a, sa);
          ripristina(c.b, sb);
        }
        if (risolto) break;
      }
      if (risolto) continue;
      // Né il contatto né l'apertura intera riescono: si tiene il passo che accorcia la fessura.
      const sa = copia(c.a), sb = copia(c.b);
      const gapPrima = misura(c.a, c.b).gap;
      applicaCoppia(c, gia, TOCCA, 1);
      const gapTocco = misura(c.a, c.b).gap;
      if (gapTocco < gapPrima - 0.04) {
        segna(gia, c.a, c.b);
        progresso += gapPrima - gapTocco;
        continue;
      }
      ripristina(c.a, sa);
      ripristina(c.b, sb);
      applicaCoppia(c, gia, aperto, 1);
      const gapApri = misura(c.a, c.b).gap;
      if (gapApri > gapPrima + 0.04) {
        segna(gia, c.a, c.b);
        progresso += gapApri - gapPrima;
        continue;
      }
      ripristina(c.a, sa);
      ripristina(c.b, sb);
    }
    passi++;
    mossi += gia.size;
    if (progresso < 0.02) break;
  }

  // Ultimo giro: solo gli sconfinamenti, accorciando la faccia che entra nell'altro.
  for (let giro = 0; giro < 6; giro++) {
    // --- citta-nuova-72 pausa edifici inizio ---
    yield;
    // --- citta-nuova-72 pausa edifici fine ---
    let n = 0;
    for (let i = 0; i < edifici.length; i++) for (let j = i + 1; j < edifici.length; j++) {
      const a = edifici[i], b = edifici[j];
      if (!MOBILE.has(a.tipo) && !MOBILE.has(b.tipo)) continue;
      if (Math.hypot(a.cx - b.cx, a.cz - b.cz) > mezzo(a) + mezzo(b) + 0.5) continue;
      const sat = separaSat(a, b);
      if (sat.penetrazione <= 0.03) continue;
      const puoA = MOBILE.has(a.tipo) && !fermo(a);
      const puoB = MOBILE.has(b.tipo) && !fermo(b);
      if (!puoA && !puoB) continue;
      const mobile = puoA ? a : b;
      const altro = mobile === a ? b : a;
      const verso = mobile === a ? sat : { vx: -sat.vx, vz: -sat.vz };
      const prima = copia(mobile);
      proponi(mobile, verso.vx, verso.vz, -(sat.penetrazione + 0.04));
      if (separaSat(a, b).penetrazione > 0.03) {
        ripristina(mobile, prima);
        // Traslazione intera se la faccia non basta.
        const salvati = copia(mobile);
        const primaPen = penVicine(mobile, edifici);
        mobile.cx -= verso.vx * (sat.penetrazione + 0.05);
        mobile.cz -= verso.vz * (sat.penetrazione + 0.05);
        if (!lecito(mobile, primaPen, salvati)) ripristina(mobile, salvati);
      }
      if (separaSat(mobile, altro).penetrazione <= 0.03) n++;
    }
    if (!n) break;
  }

  // Le fessure rimaste si chiudono a passi corti, senza riaprire una coppia già a posto.
  const provaUnico = (b, vx, vz, avanza) => {
    const prima = copia(b);
    const saldi = [];
    for (const o of edifici) {
      if (o === b || o.tipo === "esclusa14") continue;
      if (Math.hypot(o.cx - b.cx, o.cz - b.cz) > mezzo(o) + mezzo(b) + 6.4) continue;
      if (!illegale(misura(b, o).gap, b, o)) saldi.push(o);
    }
    if (!proponi(b, vx, vz, avanza)) return false;
    for (const o of saldi) if (illegale(misura(b, o).gap, b, o)) { ripristina(b, prima); return false; }
    return true;
  };
  for (let giro = 0; giro < 40; giro++) {
    const aperti = [];
    // --- citta-nuova-72 pausa edifici inizio ---
    yield;
    // --- citta-nuova-72 pausa edifici fine ---
    for (let i = 0; i < edifici.length; i++) for (let j = i + 1; j < edifici.length; j++) {
      const a = edifici[i], b = edifici[j];
      if (!MOBILE.has(a.tipo) && !MOBILE.has(b.tipo)) continue;
      if (Math.hypot(a.cx - b.cx, a.cz - b.cz) > mezzo(a) + mezzo(b) + 6.4) continue;
      const m = misura(a, b);
      if (illegale(m.gap, a, b)) aperti.push({ a, b, vx: m.vx, vz: m.vz, gap: m.gap });
    }
    if (!aperti.length) break;
    let n = 0;
    for (const c of aperti) {
      // --- citta-nuova-72 pausa edifici inizio ---
      yield;
      // --- citta-nuova-72 pausa edifici fine ---
      const ora = misura(c.a, c.b);
      if (!illegale(ora.gap, c.a, c.b)) continue;
      const obiettivi = ora.gap < 1 ? [TOCCA, obiettivoAperto(c.a, c.b)] : [obiettivoAperto(c.a, c.b), TOCCA];
      let fatto = false;
      for (const target of obiettivi) {
        const deltaPieno = ora.gap - target;
        const delta = Math.max(-0.45, Math.min(0.45, deltaPieno));
        const sa = copia(c.a), sb = copia(c.b);
        let any = false;
        if (MOBILE.has(c.a.tipo) && !fermo(c.a) && provaUnico(c.a, ora.vx, ora.vz, delta * 0.5)) any = true;
        if (MOBILE.has(c.b.tipo) && !fermo(c.b) && provaUnico(c.b, -ora.vx, -ora.vz, delta * 0.5)) any = true;
        if (!any) {
          ripristina(c.a, sa); ripristina(c.b, sb);
          if (MOBILE.has(c.a.tipo) && !fermo(c.a) && provaUnico(c.a, ora.vx, ora.vz, delta)) any = true;
          else if (MOBILE.has(c.b.tipo) && !fermo(c.b) && provaUnico(c.b, -ora.vx, -ora.vz, delta)) any = true;
        }
        const dopo = misura(c.a, c.b).gap;
        const chiusa = !illegale(dopo, c.a, c.b);
        const meglio = target === TOCCA ? dopo < ora.gap - 0.03 : dopo > ora.gap + 0.03;
        if (any && (chiusa || meglio)) { fatto = true; n++; break; }
        ripristina(c.a, sa); ripristina(c.b, sb);
      }
      if (!fatto) continue;
    }
    if (!n) break;
  }

  for (let i = 0; i < edifici.length; i++) for (let j = i + 1; j < edifici.length; j++) {
    const a = edifici[i], b = edifici[j];
    if (!MOBILE.has(a.tipo) && !MOBILE.has(b.tipo)) continue;
    if (Math.hypot(a.cx - b.cx, a.cz - b.cz) > mezzo(a) + mezzo(b) + 6.4) continue;
    const m = misura(a, b);
    if (illegale(m.gap, a, b) && resti.length < 16) resti.push({ a: a.tipo + " " + (a.nome || ""), b: b.tipo + " " + (b.nome || ""), gap: Math.round(m.gap * 100) / 100 });
  }

  let geos = 0, geosVuote = 0;
  const liste = ctx.geos || [];
  for (const lista of liste) {
    for (const g of lista || []) {
      // --- citta-nuova-72 pausa edifici inizio ---
      yield;
      // --- citta-nuova-72 pausa edifici fine ---
      const c = centroGeo(g);
      if (!c) { geosVuote++; continue; }
      const b = edificioPiuVicino(edifici, c[0], c[1], 1.8);
      if (!b) continue;
      const o = orig.get(b);
      if (Math.abs(b.cx - o.cx) < 1e-4 && Math.abs(b.cz - o.cz) < 1e-4 && Math.abs(b.hw - o.hw) < 1e-4 && Math.abs(b.hd - o.hd) < 1e-4) continue;
      if (scalaGeo(g, b, o)) geos++;
    }
  }

  // La porta resta dell'edificio su cui è nata: dopo il ritiro il vicino può essere più vicino del padrone.
  const edificioDiOrigine = (x, z, max) => {
    let best = null, bd = max;
    for (const b of edifici) {
      if (!MOBILE.has(b.tipo)) continue;
      const o = orig.get(b);
      const dx = x - o.cx, dz = z - o.cz;
      const lx = dx * b.cs - dz * b.sn, lz = dx * b.sn + dz * b.cs;
      const d = Math.hypot(Math.max(0, Math.abs(lx) - o.hw), Math.max(0, Math.abs(lz) - o.hd));
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  };
  const padroni = new WeakMap();
  const spostaPunto = (p) => {
    const b = edificioDiOrigine(p.x, p.z, 1.4) || edificioPiuVicino(edifici, p.x, p.z, 2.4);
    if (!b) return null;
    padroni.set(p, b);
    const o = orig.get(b);
    if (Math.abs(b.cx - o.cx) < 1e-4 && Math.abs(b.cz - o.cz) < 1e-4 && Math.abs(b.hw - o.hw) < 1e-4 && Math.abs(b.hd - o.hd) < 1e-4) return b;
    const [x, z] = applicaPunto(b, o, p.x, p.z);
    const sx = b.hw / o.hw, sz = b.hd / o.hd;
    p.x = x; p.z = z;
    if (p.sx) p.sx *= sx;
    if (p.sz && p.sz > 0.2) p.sz *= sz;
    return b;
  };
  for (const p of ctx.porte || []) spostaPunto(p);
  for (const p of ctx.siepi || []) spostaPunto(p);
  for (const p of ctx.prati || []) spostaPunto(p);
  for (const p of ctx.balconi || []) {
    const b = edificioPiuVicino(edifici, p.x, p.z, 0.8);
    if (!b) continue;
    p.x = b.cx; p.z = b.cz; p.w = b.w; p.d = b.d;
  }
  for (const s of ctx.solidiRot || []) {
    const b = edificioPiuVicino(edifici, s.x, s.z, 0.4);
    if (!b) continue;
    s.x = b.cx; s.z = b.cz; s.w = b.w; s.d = b.d;
  }
  for (const s of ctx.solidiCer || []) {
    const b = edificioPiuVicino(edifici, s.x, s.z, 0.35);
    if (!b) continue;
    const o = orig.get(b);
    const [x, z] = applicaPunto(b, o, s.x, s.z);
    const k = Math.min(b.hw / o.hw, b.hd / o.hd);
    s.x = x; s.z = z;
    if (s.r) s.r *= k;
    if (Number.isFinite(s.x0)) { s.x0 = x - s.r; s.x1 = x + s.r; s.z0 = z - s.r; s.z1 = z + s.r; }
  }
  for (const lotto of ctx.lotti || []) {
    const b = edifici.find((e) => e.nome && e.nome === lotto.nome);
    if (!b || !MOBILE.has(b.tipo)) continue;
    lotto.x = b.cx; lotto.z = b.cz; lotto.w = b.w; lotto.d = b.d;
  }

  let porteRuotate = 0, percorsi = 0, porteScoperte = 0;
  const ambientePorte = {
    edifici,
    ospedale: ctx.ospedale || null,
    suAsfalto: ambiente.suAsfalto,
    inTerra: ambiente.inTerra,
    distBordo: ctx.distBordo || (() => Infinity),
    passeggiata: ctx.passeggiata || null,
    passeggiate: ctx.passeggiate || [],
    piazze: ctx.piazze || [],
    paths: ctx.paths || []
  };
  const guardaFuori = (b, p) => {
    const [x, z] = avanti(p, 1.2);
    return !dentro(b, x, z, -0.02);
  };
  for (const p of ctx.porte || []) {
    // --- citta-nuova-72 pausa edifici inizio ---
    yield;
    // --- citta-nuova-72 pausa edifici fine ---
    const b = padroni.get(p) || edificioPiuVicino(edifici, p.x, p.z, 3.2);
    if (!b) continue;
    const attuale = { x: p.x, y: p.y || 0, z: p.z, ry: p.ry || 0 };
    const [fx, fz] = avanti(attuale, 1.2);
    const chiaro = liberoDavanti(b, attuale, ambientePorte) && guardaFuori(b, attuale);
    const ok = chiaro && !ambientePorte.suAsfalto(fx, fz) && servito(fx, fz, ambientePorte);
    if (ok) continue;
    let scelta = null, voto = Infinity, giaPronto = false, percorsoPronto = null;
    for (const f of faccePorta(b)) {
      const [x, z] = mondo(b, f.lx, f.lz);
      const cand = { x, z, ry: f.ry };
      if (!liberoDavanti(b, cand, ambientePorte) || !guardaFuori(b, cand)) continue;
      const [ax, az] = avanti(cand, 1.15);
      if (ambientePorte.suAsfalto(ax, az)) continue;
      if (servito(ax, az, ambientePorte)) { scelta = cand; giaPronto = true; percorsoPronto = null; break; }
      const punti = collega(ax, az, ambientePorte, b);
      if (punti && punti.length < voto) { voto = punti.length; scelta = cand; percorsoPronto = punti; }
    }
    if (!scelta && chiaro) {
      const punti = collega(fx, fz, ambientePorte, b);
      if (punti) percorsoPronto = punti;
    }
    if (scelta && (Math.hypot(scelta.x - p.x, scelta.z - p.z) > 0.2 || Math.abs((scelta.ry - p.ry + Math.PI * 4) % (Math.PI * 2) - Math.PI) > 0.2)) {
      p.x = scelta.x; p.z = scelta.z; p.ry = scelta.ry;
      porteRuotate++;
    }
    if (!giaPronto && percorsoPronto && percorsoPronto.length >= 2) {
      ambientePorte.paths.push({ casa: -1, porta: [p.x, p.z], punti: percorsoPronto, citta44: true });
      percorsi++;
    } else if (!giaPronto && !percorsoPronto) porteScoperte++;
  }

  for (const voce of ctx.aziende || []) {
    const az = voce && voce.a;
    if (!az) continue;
    const b = edifici.find((e) => e.nome && e.nome === az.name);
    if (!b) continue;
    if (!az.bd || typeof az.bd !== "object") az.bd = {};
    az.bd.x = b.cx; az.bd.z = b.cz; az.bd.w = b.w; az.bd.d = b.d;
    const porta = (ctx.porte || []).reduce((m, p) => {
      const d = Math.hypot(p.x - b.cx, p.z - b.cz);
      return !m || d < m.d ? { d, p } : m;
    }, null);
    if (porta && az.bd.door && Number.isFinite(az.bd.door.x)) {
      az.bd.door.x = porta.p.x; az.bd.door.z = porta.p.z;
    }
    az.bd.fx = Math.sin(b.rot || 0); az.bd.fz = Math.cos(b.rot || 0);
  }

  return { passi, mossi, resti, geos, geosVuote, porteRuotate, percorsi, porteScoperte, caseTolte: 0, piazzoleAncora: ancorePiazzola.length };
}

function postoAlbero(x, z, ctx) {
  if (!ctx.inTerra(x, z) || ctx.suAsfalto(x, z) || ctx.suPista(x, z)) return false;
  if (ctx.distBordo(x, z) < 1) return false;
  const h = ctx.ospedale;
  if (h && Math.abs(x - h.x) < h.w / 2 + 1 && Math.abs(z - h.z) < h.d / 2 + 1) return false;
  for (const t of ctx.torri || []) {
    const r = (t.rBase || 11) + 2.5;
    if ((x - t.x) * (x - t.x) + (z - t.z) * (z - t.z) < r * r) return false;
  }
  for (const b of ctx.edifici) {
    if (b.tipo === "esclusa14") continue;
    // Anche le torri: l'audit misura il tronco contro l'OBB, non solo contro il cerchio di base.
    if (distanza(b, x, z) < 3.05) return false;
  }
  return true;
}

function normaleFuori(b, x, z) {
  const [lx, lz] = loc(b, x, z);
  const ox = Math.abs(lx) - b.hw, oz = Math.abs(lz) - b.hd;
  const asseX = ox > oz;
  const segno = asseX ? (lx >= 0 ? 1 : -1) : (lz >= 0 ? 1 : -1);
  if (asseX) return [b.cs * segno, -b.sn * segno];
  return [b.sn * segno, b.cs * segno];
}

export function sistemaAlberi44(alberi, ctx) {
  const edifici = ctx.edifici || [];
  let spostati = 0, tolti = 0;
  for (let i = alberi.length - 1; i >= 0; i--) {
    const a = alberi[i];
    let vicino = null, bd = 3.2;
    for (const b of edifici) {
      if (b.tipo === "esclusa14") continue;
      const d = distanza(b, a.x, a.z);
      if (d < bd) { bd = d; vicino = b; }
    }
    if (!vicino) continue;
    const [nx, nz] = normaleFuori(vicino, a.x, a.z);
    const [bx, bz] = puntoSulBox(vicino, a.x, a.z);
    const candidati = [[bx + nx * 3.35, bz + nz * 3.35]];
    const tx = -nz, tz = nx;
    for (const lato of [1.6, -1.6, 3.2, -3.2, 4.8, -4.8]) candidati.push([bx + nx * 3.35 + tx * lato, bz + nz * 3.35 + tz * lato]);
    let messo = null;
    for (const [x, z] of candidati) {
      if (Math.hypot(x - a.x, z - a.z) > 8) continue;
      if (postoAlbero(x, z, ctx)) { messo = [x, z]; break; }
    }
    if (messo) { a.x = messo[0]; a.z = messo[1]; spostati++; }
    else { alberi.splice(i, 1); tolti++; }
  }
  return { spostati, tolti };
}

export function controlliTelaio44() {
  const err = [];
  const piatto = (cx, cz, w, d, rot, tipo = "casa") => {
    const o = { cx, cz, hw: w / 2, hd: d / 2, cs: Math.cos(rot), sn: Math.sin(rot), rot, w, d, tipo, nome: "" };
    return o;
  };
  const b = piatto(10, 20, 4, 6, 0);
  const p = mondo(b, 1, 0);
  if (Math.abs(p[0] - 11) > 1e-9 || Math.abs(p[1] - 20) > 1e-9) err.push("rot 0, +X");
  const r = Math.PI / 2;
  const c = piatto(0, 0, 4, 6, r);
  const m = mondo(c, 0, 1);
  if (Math.abs(m[0] - 1) > 1e-6 || Math.abs(m[1]) > 1e-6) err.push("rot 90, +Z deve andare a +X: " + m.join(","));
  const back = loc(c, m[0], m[1]);
  if (Math.abs(back[0]) > 1e-6 || Math.abs(back[1] - 1) > 1e-6) err.push("andata e ritorno");
  const fw = avanti({ x: 0, z: 0, ry: 0 }, 1.2);
  if (Math.abs(fw[0]) > 1e-9 || Math.abs(fw[1] - 1.2) > 1e-9) err.push("porta rot 0 guarda +Z");
  const fw2 = avanti({ x: 0, z: 0, ry: r }, 1.2);
  if (Math.abs(fw2[0] - 1.2) > 1e-6 || Math.abs(fw2[1]) > 1e-6) err.push("porta rot 90 guarda +X");
  const A = piatto(0, 0, 4, 4, 0);
  const B = piatto(5, 0, 4, 4, 0);
  const g = misura(A, B);
  if (Math.abs(g.gap - 1) > 0.08 || g.vx < 0.9) err.push("gap 1 m verso +X: " + JSON.stringify(g));
  const ctx = {
    edifici: [A, B], geos: [], porte: [], siepi: [], prati: [], balconi: [], lotti: [], aziende: [],
    solidiCer: [], solidiRot: [], paths: [], lots: [],
    suAsfalto: () => false, suPista: () => false, inTerra: () => true, distBordo: () => 2
  };
  const facciaA = A.cx - A.hw, facciaB = B.cx + B.hw;
  sistemaEdifici44(ctx);
  const g2 = misura(A, B);
  if (g2.gap < -0.02 || (g2.gap > FESSURA && g2.gap < 3)) err.push("dopo il solver gap " + g2.gap);
  if (Math.abs((A.cx - A.hw) - facciaA) > 0.03) err.push("faccia lontana di A si è mossa");
  if (Math.abs((B.cx + B.hw) - facciaB) > 0.03) err.push("faccia lontana di B si è mossa");
  const C = piatto(0, 0, 8, 8, 0, "scuola");
  const D = piatto(6, 0, 8, 8, 0);
  const ctx2 = { ...ctx, edifici: [C, D] };
  const cx0 = C.cx;
  sistemaEdifici44(ctx2);
  if (Math.abs(C.cx - cx0) > 1e-6) err.push("la scuola non si sposta");
  if (separaSat(C, D).penetrazione > 0.05) err.push("sovrapposizione con la scuola rimasta");
  const rot = 0.5;
  const E = piatto(0, 0, 6, 5, rot);
  const F = piatto(8, 0.4, 6, 5, rot);
  sistemaEdifici44({ ...ctx, edifici: [E, F] });
  const gR = misura(E, F);
  if (gR.gap < -0.05 || (gR.gap > 0.05 && gR.gap < 3)) err.push("case ruotate, gap " + gR.gap);
  // L'asfalto occupa il varco: non si può crescere verso il vicino, si deve aprire.
  const G = piatto(0, 0, 8, 6, 0);
  const H = piatto(9.2, 0, 8, 6, 0);
  sistemaEdifici44({ ...ctx, edifici: [G, H], suAsfalto: (x) => x > 3.7 && x < 5.5 });
  const gA = misura(G, H);
  if (gA.gap < -0.05 || (gA.gap > 0.05 && gA.gap < 3)) err.push("asfalto in mezzo, gap " + gA.gap);
  const I = piatto(0, 0, 4, 4, 0);
  const J = piatto(5.2, 0, 4, 4, 0);
  sistemaEdifici44({ ...ctx, edifici: [I, J], suAsfalto: (x) => x > 1.7 && x < 3.5 });
  const gP = misura(I, J);
  if (gP.gap < -0.05 || (gP.gap > 0.05 && gP.gap < 3)) err.push("case piccole, gap " + gP.gap);
  // Casa con piazzola: centro e impronta restano. Il vicino chiude la fessura.
  const K = piatto(-4.6, 0, 8, 6, 0);
  const L = piatto(4.6, 0, 8, 6, 0);
  const k0 = { cx: K.cx, cz: K.cz, hw: K.hw, hd: K.hd };
  sistemaEdifici44({
    ...ctx,
    edifici: [K, L],
    lots: [{ tipo: "casa", casa: 7, x: -4.6, z: -8, w: 2.6, d: 5.4, rot: 0 }],
    paths: [{ casa: 7, cx: -4.6, cz: 0, posto: 0 }]
  });
  if (Math.abs(K.cx - k0.cx) > 1e-6 || Math.abs(K.cz - k0.cz) > 1e-6 || Math.abs(K.hw - k0.hw) > 1e-6 || Math.abs(K.hd - k0.hd) > 1e-6) err.push("casa con piazzola si è mossa");
  const gK = misura(K, L);
  if (gK.gap < -0.05 || (gK.gap > 0.05 && gK.gap < 3)) err.push("vincolo piazzola, gap " + gK.gap);
  if (Math.abs(L.cx - 4.6) < 1e-4 && Math.abs(L.hw - 4) < 1e-4) err.push("il vicino della piazzola non ha corretto la fessura");
  return err;
}

// --- citta-nuova-44 contiene-rapido inizio ---
// Versione veloce ed ESATTA di piano.contiene(x,z) senza margine (compito 44, 18.12.2026).
// Griglia di celle da 1 m: le celle toccate da un bordo di poligono sono "miste" e usano
// la prova esatta; le altre sono tutte dentro o tutte fuori e si calcolano una volta sola
// (dal centro, con la prova esatta). Stesso risultato di contiene, molte meno prove punto-poligono.
// I bordi sono quelli che contiene usa davvero: per la viabilità 35 i pezzi di "fonti"
// (le strade divise in quadrilateri, come in viabilita35.js) più i buchi; altrimenti "asfalto".
export function contieneRapido44(piano) {
  const contiene = piano.contiene;
  const bordi = [];
  if (piano.viabilita35) {
    for (const f0 of piano.fonti || []) {
      if (f0.tipo === 'strada') {
        const n = f0.punti.length / 2;
        for (let i = 1; i < n; i++) bordi.push([f0.punti[i - 1], f0.punti[i], f0.punti[2 * n - i - 1], f0.punti[2 * n - i]]);
      } else bordi.push(f0.punti);
    }
  } else for (const p of piano.asfalto || []) bordi.push(p.punti);
  if (!bordi.length) return (x, z) => contiene(x, z);
  const C = 1;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of bordi) for (const q of p) {
    if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
    if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1];
  }
  const ox = Math.floor(x0 / C) - 1, oz = Math.floor(z0 / C) - 1;
  const W = Math.floor(x1 / C) - ox + 2, H = Math.floor(z1 / C) - oz + 2;
  // 0 = da calcolare, 1 = fuori, 2 = dentro, 3 = mista (prova esatta).
  const stato = new Uint8Array(W * H);
  const segna = (p) => {
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n];
      const ia = Math.floor(Math.min(a[0], b[0]) / C) - ox, ib = Math.floor(Math.max(a[0], b[0]) / C) - ox;
      const ja = Math.floor(Math.min(a[1], b[1]) / C) - oz, jb = Math.floor(Math.max(a[1], b[1]) / C) - oz;
      for (let i2 = Math.max(0, ia); i2 <= Math.min(W - 1, ib); i2++)
        for (let j2 = Math.max(0, ja); j2 <= Math.min(H - 1, jb); j2++) stato[j2 * W + i2] = 3;
    }
  };
  for (const p of bordi) segna(p);
  // I buchi tolgono asfalto: anche i loro bordi rendono mista la cella.
  if (piano.viabilita35) for (const h of piano.holes || []) segna(h);
  return (x, z) => {
    const i = Math.floor(x / C) - ox, j = Math.floor(z / C) - oz;
    if (i < 0 || j < 0 || i >= W || j >= H) return false;
    const k = j * W + i, s = stato[k];
    if (s === 1) return false;
    if (s === 2) return true;
    if (s === 3) return contiene(x, z);
    const v = contiene((i + ox + 0.5) * C, (j + oz + 0.5) * C);
    stato[k] = v ? 2 : 1;
    return v;
  };
}
// --- citta-nuova-44 contiene-rapido fine ---
