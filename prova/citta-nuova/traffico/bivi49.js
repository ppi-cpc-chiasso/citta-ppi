// Compito 49. Ridisegno dei bivi a Y sulla mappa già preparata (dopo lo smoothing).
// j-arco diventa una rotatoria; gli altri incroci acuti diventano T.
// Le rotatorie già esistenti non si spostano.
import { piantaParcheggi42 } from './parcheggi42.js';

const GRADI = Math.PI / 180;

function ipot(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function lunghezza(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += ipot(pts[i], pts[i - 1]);
  return l;
}

function unit(x, z) {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
}

function norm(a) {
  while (a <= -Math.PI) a += Math.PI * 2;
  while (a > Math.PI) a -= Math.PI * 2;
  return a;
}

function dedup(pts) {
  const out = [];
  for (const p of pts) {
    if (!out.length || ipot(out[out.length - 1], p) > 0.4) out.push([p[0], p[1]]);
  }
  return out.length >= 2 ? out : pts.slice(0, 2);
}

function nodo(m, id) {
  return m.nodi.find((n) => n.id === id);
}

function strada(m, id) {
  return m.strade.find((s) => s.id === id);
}

// Direzione del ramo a `dist` metri dal nodo, sul senso che esce dal nodo.
function direzione(m, n, s, dist) {
  const begin = s.da === n.id;
  const seq = begin ? s.punti : s.punti.slice().reverse();
  const L = lunghezza(seq);
  const d = Math.min(dist, Math.max(4, L * 0.45));
  let acc = 0;
  for (let i = 1; i < seq.length; i++) {
    const passo = ipot(seq[i], seq[i - 1]);
    if (acc + passo >= d) {
      const u = (d - acc) / (passo || 1);
      const x = seq[i - 1][0] + (seq[i][0] - seq[i - 1][0]) * u;
      const z = seq[i - 1][1] + (seq[i][1] - seq[i - 1][1]) * u;
      return Math.atan2(z - n.z, x - n.x);
    }
    acc += passo;
  }
  const q = seq[seq.length - 1];
  return Math.atan2(q[1] - n.z, q[0] - n.x);
}

function bracci(m, n, dist) {
  const out = [];
  for (const s of m.strade) {
    if (s.da !== n.id && s.a !== n.id) continue;
    const altro = nodo(m, s.da === n.id ? s.a : s.da);
    out.push({
      s,
      ang: direzione(m, n, s, dist),
      larg: s.larghezza || 8.8,
      altro,
      ll: s.id.startsWith('ll-')
    });
  }
  out.sort((a, b) => a.ang - b.ang);
  return out;
}

function settori(br) {
  const out = [];
  for (let i = 0; i < br.length; i++) {
    const a = br[i];
    const b = br[(i + 1) % br.length];
    let g = i === br.length - 1 ? b.ang + Math.PI * 2 - a.ang : b.ang - a.ang;
    out.push({ da: a, a: b, gradi: (g * 180) / Math.PI });
  }
  return out;
}

function minSettore(angoli) {
  const a = angoli.slice().sort((x, y) => x - y);
  let min = Infinity;
  for (let i = 0; i < a.length; i++) {
    const g = i === a.length - 1 ? a[0] + Math.PI * 2 - a[i] : a[i + 1] - a[i];
    if (g < min) min = g;
  }
  return (min * 180) / Math.PI;
}

function bezier(p0, dir0, p3, dir3) {
  const d = ipot(p0, p3);
  const avanti = dir0[0] * (p3[0] - p0[0]) + dir0[1] * (p3[1] - p0[1]);
  // Maniglie corte quando il bersaglio è di lato: quelle lunghe annodano la curva.
  const h = Math.max(3, Math.min(d * 0.42, avanti > d * 0.45 ? 16 : 7));
  const p1 = [p0[0] + dir0[0] * h, p0[1] + dir0[1] * h];
  const p2 = [p3[0] - dir3[0] * h, p3[1] - dir3[1] * h];
  const pts = [];
  const n = 12;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ]);
  }
  return pts;
}

// Sostituisce solo l'estremo sul nodo: stub dritto, poi curva, coda congelata.
function sostituisciEstremo(m, s, n, angolo) {
  const begin = s.da === n.id;
  const seq = (begin ? s.punti : s.punti.slice().reverse()).map((p) => [p[0], p[1]]);
  const far = nodo(m, begin ? s.a : s.da);
  if (!far || seq.length < 2) return null;
  // Solo l'innesto: oltre 26 m la carreggiata e gli stalli restano dov'erano.
  const L = lunghezza(seq);
  const soglia = Math.min(26, Math.max(18, L * 0.45));
  let acc = 0;
  let taglio = seq.length - 1;
  for (let i = 1; i < seq.length; i++) {
    acc += ipot(seq[i], seq[i - 1]);
    if (acc >= soglia) {
      taglio = i;
      break;
    }
  }
  const coda = seq.slice(taglio);
  const dest = coda[0];
  const distDest = ipot([n.x, n.z], dest);
  if (distDest < 16) return null;
  const stub = Math.min(28, Math.max(14, distDest * 0.42));
  const ux = Math.cos(angolo);
  const uz = Math.sin(angolo);
  const collo = [n.x + ux * stub, n.z + uz * stub];
  if (ipot(collo, dest) < 4) return null;
  // La coda congelata deve restare davanti allo stub, non dietro la rotonda.
  if ((dest[0] - collo[0]) * ux + (dest[1] - collo[1]) * uz < -2) return null;
  const tang = coda.length >= 2 ? unit(coda[1][0] - coda[0][0], coda[1][1] - coda[0][1]) : unit(dest[0] - collo[0], dest[1] - collo[1]);
  const mezzo = bezier(collo, [ux, uz], dest, tang);
  let out = dedup([[n.x, n.z], collo, ...mezzo, ...coda]);
  if (!begin) out.reverse();
  const da = nodo(m, s.da);
  const a = nodo(m, s.a);
  if (da) out[0] = [da.x, da.z];
  if (a) out[out.length - 1] = [a.x, a.z];
  return out;
}

function campiona(pts, passo) {
  const out = [];
  let acc = 0;
  out.push(pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const l = ipot(pts[i], pts[i - 1]);
    acc += l;
    while (acc >= passo) {
      acc -= passo;
      const u = 1 - acc / (l || 1);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function distPoli(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    let u = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1);
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    best = Math.min(best, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u));
  }
  return best;
}

// Scarta un tracciato che taglia un'altra carreggiata fuori dai nodi condivisi.
function incrocia(m, s, pts) {
  const miei = new Set([s.da, s.a]);
  const nodiMiei = m.nodi.filter((n) => miei.has(n.id));
  for (const p of campiona(pts, 2)) {
    const vicinoNodo = nodiMiei.some((n) => Math.hypot(p[0] - n.x, p[1] - n.z) < (n.tipo === 'rotonda' ? n.raggio + 8 : 14));
    if (vicinoNodo) continue;
    for (const altra of m.strade) {
      if (altra === s) continue;
      if (miei.has(altra.da) || miei.has(altra.a)) {
        const condiviso = nodo(m, miei.has(altra.da) ? altra.da : altra.a);
        if (condiviso && Math.hypot(p[0] - condiviso.x, p[1] - condiviso.z) < 22) continue;
      }
      if (distPoli(p[0], p[1], altra.punti) < 5) return true;
    }
    for (const r of m.nodi) {
      if (r.tipo !== 'rotonda' || miei.has(r.id)) continue;
      if (Math.hypot(p[0] - r.x, p[1] - r.z) < r.raggio + 3) return true;
    }
  }
  return false;
}

function dentroCosta(m, x, z) {
  const p = m.costa;
  if (!p) return true;
  let yes = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / ((p[j][1] - p[i][1]) || 1e-9) + p[i][0]) yes = !yes;
  }
  return yes;
}

function toccaOspedale(m, x, z) {
  const o = m.ospedale32;
  if (!o) return false;
  return Math.abs(x - o.x) < o.w / 2 + 4 && Math.abs(z - o.z) < o.d / 2 + 4;
}

function raggioCurva(pts) {
  let min = Infinity;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const ab = ipot(a, b);
    const bc = ipot(b, c);
    if (ab < 1.2 || bc < 1.2) continue;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * 0.5;
    if (area < 0.02) continue;
    min = Math.min(min, (ab * bc * ipot(c, a)) / (4 * area));
  }
  return min;
}

function sulStub(p, n, ang, stub) {
  const dx = p[0] - n.x;
  const dz = p[1] - n.z;
  const lungo = dx * Math.cos(ang) + dz * Math.sin(ang);
  const lato = Math.abs(-dx * Math.sin(ang) + dz * Math.cos(ang));
  return lungo > -1 && lungo < stub + 1.5 && lato < 2.5;
}

// La curva sta in terra, non entra negli anelli e non copre un'altra carreggiata.
function tracciatoBuono(m, s, pts, estremi) {
  const raggio = raggioCurva(pts);
  if (raggio < 10) return 'raggio ' + Math.round(raggio);
  const hw = (s.larghezza || 8.8) / 2;
  for (const p of campiona(pts, 2)) {
    if (!dentroCosta(m, p[0], p[1])) return 'costa';
    if (toccaOspedale(m, p[0], p[1])) return 'ospedale';
    if (estremi.some((e) => Math.hypot(p[0] - e.n.x, p[1] - e.n.z) < e.n.raggio + 2)) continue;
    for (const r of m.nodi) {
      if (r.tipo !== 'rotonda') continue;
      if (estremi.some((e) => e.n === r && sulStub(p, r, e.ang, e.stub))) continue;
      const bordo = r.mini35 ? r.raggio + 1 : r.raggio + 2;
      if (Math.hypot(p[0] - r.x, p[1] - r.z) < bordo + hw + 1.2) return 'anello ' + r.id;
    }
    for (const altra of m.strade) {
      if (altra === s) continue;
      const condiviso = estremi.some((e) => e.n.id === altra.da || e.n.id === altra.a);
      if (condiviso && estremi.some((e) => Math.hypot(p[0] - e.n.x, p[1] - e.n.z) < e.n.raggio + 16)) continue;
      if (distPoli(p[0], p[1], altra.punti) < hw + (altra.larghezza || 8.8) / 2 + 1) return 'strada ' + altra.id;
    }
  }
  return '';
}

function braccioRadiale(m, s, n, angolo, stub) {
  const begin = s.da === n.id;
  const far = nodo(m, begin ? s.a : s.da);
  const ux = Math.cos(angolo);
  const uz = Math.sin(angolo);
  const dist = Math.hypot(far.x - n.x, far.z - n.z);
  const lungo = Math.min(stub, dist * 0.55);
  const collo = [n.x + ux * lungo, n.z + uz * lungo];
  const seq = (begin ? s.punti : s.punti.slice().reverse()).map((p) => [p[0], p[1]]);
  let acc = 0;
  let dirVecchio = unit(far.x - n.x, far.z - n.z);
  const L = lunghezza(seq);
  for (let i = 1; i < seq.length; i++) {
    acc += ipot(seq[i], seq[i - 1]);
    if (acc >= Math.max(8, L - 16)) {
      dirVecchio = unit(seq[i][0] - seq[i - 1][0], seq[i][1] - seq[i - 1][1]);
      break;
    }
  }
  const mezzo = bezier(collo, [ux, uz], [far.x, far.z], dirVecchio);
  let out = dedup([[n.x, n.z], collo, ...mezzo, [far.x, far.z]]);
  if (!begin) out.reverse();
  out[0] = [nodo(m, s.da).x, nodo(m, s.da).z];
  out[out.length - 1] = [nodo(m, s.a).x, nodo(m, s.a).z];
  if (incrocia(m, s, out)) return false;
  s.punti = out;
  return true;
}

// Polilinea con due stub dritti e una curva nel mezzo. Allunga il braccio senza spostare le rotatorie già fatte.
function campionaArco(c, R, a0, a1, verso) {
  let delta = a1 - a0;
  if (verso > 0) {
    while (delta <= 0) delta += Math.PI * 2;
    while (delta > Math.PI * 2) delta -= Math.PI * 2;
  } else {
    while (delta >= 0) delta -= Math.PI * 2;
    while (delta < -Math.PI * 2) delta += Math.PI * 2;
  }
  const n = Math.max(2, Math.ceil((Math.abs(delta) * R) / 3));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + delta * (i / n);
    pts.push([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]);
  }
  return { pts, delta };
}

// Sostituisce ogni spigolo con un arco di raggio R. Null se il segmento è troppo corto.
function percorsoSmussato(grezzi, R) {
  const angoli = [];
  for (let i = 1; i < grezzi.length - 1; i++) {
    const a = grezzi[i - 1];
    const b = grezzi[i];
    const c = grezzi[i + 1];
    const u = unit(b[0] - a[0], b[1] - a[1]);
    const v = unit(c[0] - b[0], c[1] - b[1]);
    const dot = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]));
    const deflessione = Math.acos(dot);
    if (deflessione < 0.04) {
      angoli.push({ pts: [b], t: 0 });
      continue;
    }
    const t = R * Math.tan(deflessione / 2);
    const cross = u[0] * v[1] - u[1] * v[0];
    const sinistra = cross > 0;
    const nrm = sinistra ? [-u[1], u[0]] : [u[1], -u[0]];
    const p0 = [b[0] - u[0] * t, b[1] - u[1] * t];
    const centro = [p0[0] + nrm[0] * R, p0[1] + nrm[1] * R];
    const p1 = [b[0] + v[0] * t, b[1] + v[1] * t];
    const a0 = Math.atan2(p0[1] - centro[1], p0[0] - centro[0]);
    const a1 = Math.atan2(p1[1] - centro[1], p1[0] - centro[0]);
    const arco = campionaArco(centro, R, a0, a1, sinistra ? 1 : -1);
    if (Math.abs(Math.abs(arco.delta) - deflessione) > 0.25) return null;
    angoli.push({ pts: arco.pts, t });
  }
  for (let i = 0; i < grezzi.length - 1; i++) {
    const len = ipot(grezzi[i], grezzi[i + 1]);
    const prima = i > 0 ? angoli[i - 1].t : 0;
    const dopo = i < angoli.length ? angoli[i].t : 0;
    if (prima + dopo > len - 0.4) return null;
  }
  const out = [grezzi[0]];
  for (const ang of angoli) out.push(...ang.pts);
  out.push(grezzi[grezzi.length - 1]);
  return dedup(out);
}

function braccioCurvo(m, s, daNodo, angDa, stubDa, aNodo, angA, stubA) {
  const p0 = [daNodo.x, daNodo.z];
  const p3 = [aNodo.x, aNodo.z];
  const d0 = [Math.cos(angDa), Math.sin(angDa)];
  const d3 = [Math.cos(angA), Math.sin(angA)];
  const collo = [p0[0] + d0[0] * stubDa, p0[1] + d0[1] * stubDa];
  const arrivo = [p3[0] + d3[0] * stubA, p3[1] + d3[1] * stubA];
  const mezzo = bezier(collo, d0, arrivo, [Math.cos(angA + Math.PI), Math.sin(angA + Math.PI)]);
  let out = dedup([p0, collo, ...mezzo, arrivo, p3]);
  if (s.da !== daNodo.id) out.reverse();
  out[0] = [nodo(m, s.da).x, nodo(m, s.da).z];
  out[out.length - 1] = [nodo(m, s.a).x, nodo(m, s.a).z];
  return out;
}

// j-ovest è già la rotatoria del bivio alto e non si sposta. j-arco resta sul bivio basso:
// quattro bocche a 75° non ci stanno con r-ovest a 45 m, quindi i bracci sono tre più via-tra-1
// che resta agganciata perché il suo parcheggio è a 30 m dal centro.
function sistemaRotondaArco(m) {
  const arco = nodo(m, 'j-arco');
  const ovest = nodo(m, 'j-ovest');
  const rov = nodo(m, 'r-ovest');
  const olivoN = nodo(m, 'fine-olivo');
  if (!arco || !ovest || !rov || !olivoN || arco.tipo === 'rotonda') return;
  arco.tipo = 'rotonda';
  arco.raggio = 17;
  arco.isolaVerde = true;
  arco.gocce49 = true;
  const v2 = strada(m, 'viale-ovest-2');
  v2.punti[v2.da === arco.id ? 0 : v2.punti.length - 1] = [arco.x, arco.z];
  v2.punti[v2.da === ovest.id ? 0 : v2.punti.length - 1] = [ovest.x, ovest.z];
  const angOvest = direzione(m, arco, v2, 14);
  // Il centro della carreggiata storica sta sul raggio a -8°. Lo stub resta dritto oltre la zebra,
  // poi la via piega a est e entra in j-tasca da sud-est: a nord il corridoio resta libero per r-ovest.
  const angTra = -8 * GRADI;
  const tra = strada(m, 'via-tra-1');
  const tasca = nodo(m, 'j-tasca');
  const stubTra = 46;
  const eTra = [arco.x + Math.cos(angTra) * stubTra, arco.z + Math.sin(angTra) * stubTra];
  const angTasca = 70 * GRADI;
  const stubTasca = 36;
  const eTasca = [tasca.x + Math.cos(angTasca) * stubTasca, tasca.z + Math.sin(angTasca) * stubTasca];
  const ptsTra = percorsoSmussato([[arco.x, arco.z], eTra, eTasca, [tasca.x, tasca.z]], 12);
  const nodoTasca = { id: tasca.id, x: tasca.x, z: tasca.z, raggio: 12, tipo: 'incrocio' };
  if (!ptsTra || tracciatoBuono(m, tra, ptsTra, [{ n: arco, ang: angTra, stub: 30 }, { n: nodoTasca, ang: angTasca, stub: 20 }])) {
    throw new Error('bivi49: via-tra-1 non resta a sud ' + (ptsTra ? tracciatoBuono(m, tra, ptsTra, [{ n: arco, ang: angTra, stub: 30 }, { n: nodoTasca, ang: angTasca, stub: 20 }]) : 'null'));
  }
  tra.punti = ptsTra;
  // In linea retta i due anelli distano 48 m e il trim chiede 64: si esce a sud-ovest,
  // dritti per la zebra, e si rientra a fine-olivo senza tornare verso est.
  // 138°: almeno 60° dal viale a sud-est, e l'arco resta fuori dall'anello di fine-olivo.
  const angOlivo = 138 * GRADI;
  const olivo = strada(m, 'via-olivo');
  const stubOlivo = 49;
  const eOlivo = [arco.x + Math.cos(angOlivo) * stubOlivo, arco.z + Math.sin(angOlivo) * stubOlivo];
  const ptsOlivo = percorsoSmussato([[arco.x, arco.z], eOlivo, [olivoN.x, olivoN.z]], 12);
  const angArrivoOlivo = Math.atan2(eOlivo[1] - olivoN.z, eOlivo[0] - olivoN.x);
  const motivoOlivo = !ptsOlivo ? 'null' : tracciatoBuono(m, olivo, ptsOlivo, [{ n: arco, ang: angOlivo, stub: 32 }, { n: olivoN, ang: angArrivoOlivo, stub: 28 }]);
  if (motivoOlivo || lunghezza(ptsOlivo) < 64) throw new Error('bivi49: via-olivo non arriva a fine-olivo ' + motivoOlivo);
  olivo.punti = ptsOlivo;
  const olivoScelta = { b: Math.round(angArrivoOlivo / GRADI), L: lunghezza(ptsOlivo) };
  // Due corsie: a quattro la bocca copre il parcheggio di via-tra-1 e l'anello di r-ovest.
  // I centri distano 45 m e ai lati non c'è corridoio: la retta è l'unica che non copre i vialetti.
  // Il raccordo, in rotonde.js, usa raggio 4,5 perché 11 m non entrano nel tratto rimasto dopo il trim.
  const v3 = strada(m, 'viale-ovest-3');
  v3.corsie = 2;
  v3.corsiePerSenso = 1;
  v3.larghezza = 8.8;
  v3.offsetCorsie32 = [2];
  const angA = Math.atan2(rov.z - arco.z, rov.x - arco.x);
  const angB = norm(angA + Math.PI);
  const ptsV3 = [[arco.x, arco.z], [rov.x, rov.z]];
  const motivoV3 = tracciatoBuono(m, v3, ptsV3, [{ n: arco, ang: angA, stub: 32 }, { n: rov, ang: angB, stub: 32 }]);
  if (motivoV3) throw new Error('bivi49: viale-ovest-3 radiale ' + motivoV3);
  const scelto = { pts: ptsV3, a: Math.round(angA / GRADI), b: Math.round(angB / GRADI), stubA: 32, L: Math.round(lunghezza(ptsV3)) };
  v3.punti = scelto.pts;
  const dopo = bracci(m, arco, 14);
  m.bivi49.scelte.push({
    nodo: 'j-arco',
    scelta: 'rotonda',
    raggio: 17,
    x: arco.x,
    z: arco.z,
    viale3: { angArco: scelto.a, angRov: scelto.b, stub: scelto.stubA, L: Math.round(scelto.L), corsie: 2 },
    olivo: { ang: Math.round(angOlivo / GRADI), arrivo: olivoScelta.b, L: Math.round(olivoScelta.L) },
    settori: settori(dopo).map((s) => Math.round(s.gradi)),
    parcheggioM: Math.round(distPoli(-175.02, 58.01, tra.punti) * 10) / 10
  });
}

function coppiaDritta(br) {
  let best = null;
  for (let i = 0; i < br.length; i++) {
    for (let j = i + 1; j < br.length; j++) {
      let d = Math.abs(norm(br[i].ang - br[j].ang));
      const scarto = Math.abs(Math.PI - d);
      if (!best || scarto < best.scarto) best = { a: br[i], b: br[j], scarto };
    }
  }
  return best;
}

const BUS49 = new Set(['diag-se', 'viale-est-1', 'viale-est-2', 'll-3', 'spina-1', 'spina-3', 'spina-5', 'arco-med-2', 'diag-nw', 'diag-sw']);
// Stalli longitudinali: piegare queste vie sposta gli accessi già contati.
const PARCHEGGIO49 = new Set(['via-tasca', 'via-tra-1']);
// Via-collina-e-2 verso nord copre le case 88 e 89: prima si piega via-crescente.
const FERMI49 = new Set(['via-collina-e-2']);

let vialetti49 = null;
function elencoVialetti() {
  if (vialetti49) return vialetti49;
  vialetti49 = (piantaParcheggi42(true).paths || []).filter((c) => Array.isArray(c.punti) && c.punti.length >= 2);
  return vialetti49;
}

// La carreggiata nuova non deve coprire un vialetto: i punti restano quelli già scritti.
function copreVialetto(pts, hw, n) {
  const limite = hw + 0.4;
  for (const c of elencoVialetti()) {
    let vicino = false;
    for (const p of c.punti) {
      if (Math.hypot(p[0] - n.x, p[1] - n.z) < 42) {
        vicino = true;
        break;
      }
    }
    if (!vicino) continue;
    for (const p of campiona(c.punti, 1)) {
      if (Math.hypot(p[0] - n.x, p[1] - n.z) > 40) continue;
      if (distPoli(p[0], p[1], pts) < limite) return true;
    }
  }
  return false;
}

// Prima un angolo che chiude tutti i settori a 75°. Se non esiste, il miglioramento parziale:
// una sola rotazione non basta quando i settori stretti sono più di uno.
// Gradi in senso antiorario da `da` fino a `a` (il settore che li separa nell'ordine dei bracci).
function gradiTra(da, a) {
  let g = a - da;
  while (g <= 1e-6) g += Math.PI * 2;
  return (g * 180) / Math.PI;
}

// Apre il settore acuto anche quando un altro settore resta stretto: una sola rotazione
// non può chiudere due angoli insieme, e il minimo globale non salirebbe di 6°.
function candidatiAngolo(br, ramo, vicino, ramoPrima) {
  const altri = br.filter((b) => b !== ramo).map((b) => b.ang);
  const attuale = minSettore(br.map((b) => b.ang));
  const gapOra = ramoPrima ? gradiTra(ramo.ang, vicino.ang) : gradiTra(vicino.ang, ramo.ang);
  const out = [];
  for (let d = -110; d <= 110; d++) {
    if (Math.abs(d) < 6) continue;
    const ang = norm(ramo.ang + d * GRADI);
    const g = minSettore(altri.concat(ang));
    if (g < attuale - 0.4) continue;
    const gap = ramoPrima ? gradiTra(ang, vicino.ang) : gradiTra(vicino.ang, ang);
    const chiuso = g >= 75;
    if (!chiuso && gap < 75 && gap < gapOra + 6) continue;
    out.push({ ang, scarto: Math.abs(d), g, chiuso, gap });
  }
  // Il passo piccolo entra nello spazio dei 26 m: un salto unico verso i 75° finisce sui vialetti.
  out.sort((a, b) => a.scarto - b.scarto);
  const vari = [];
  for (const c of out) {
    if (vari.some((v) => Math.abs(norm(v.ang - c.ang)) < 8 * GRADI)) continue;
    vari.push(c);
    if (vari.length === 6) break;
  }
  return vari;
}

function priorita(ramo, dritto) {
  let p = 0;
  if (dritto && (ramo === dritto.a || ramo === dritto.b) && dritto.scarto < 35 * GRADI) p += 4;
  if (ramo.ll) p += 8;
  if (BUS49.has(ramo.s.id)) p += 6;
  if (PARCHEGGIO49.has(ramo.s.id)) p += 8;
  if (FERMI49.has(ramo.s.id)) p += 30;
  if (ramo.altro && ramo.altro.tipo === 'rotonda') p += 2;
  p += ramo.larg / 100;
  return p;
}

// Applica passi da pochi gradi fino all'angolo indicato. Si ferma se il vialetto finisce in carreggiata.
function piegaVerso(m, nodoId, stradaId, gradi) {
  const n = nodo(m, nodoId);
  const s = strada(m, stradaId);
  if (!n || !s) return false;
  for (let k = 0; k < 12; k++) {
    const br = bracci(m, n, 14).find((b) => b.s.id === stradaId);
    if (!br) return false;
    let diff = gradi - (br.ang * 180) / Math.PI;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    if (Math.abs(diff) < 3) return true;
    const passo = Math.sign(diff) * Math.min(8, Math.abs(diff));
    const nuova = sostituisciEstremo(m, s, n, br.ang + passo * GRADI);
    if (!nuova || incrocia(m, s, nuova) || copreVialetto(nuova, (s.larghezza || 8.8) / 2, n)) return false;
    s.punti = nuova;
    m.bivi49.scelte.push({
      nodo: nodoId,
      scelta: 'T',
      strada: stradaId,
      da: Math.round((br.ang * 180) / Math.PI),
      a: Math.round((br.ang * 180) / Math.PI + passo)
    });
  }
  return false;
}

// j-med ha due settori stretti. Spostarli tutti verso nord copre i vialetti:
// ogni braccio cede pochi gradi, e il corridoio fra diag-nw e via-tasca resta aperto.
function sistemaMed(m) {
  const bersagli = [
    ['arco-med-2', -60],
    ['diag-nw', 11],
    ['via-tasca', 83],
    ['arco-med-1', 155]
  ];
  for (const [id, gradi] of bersagli) piegaVerso(m, 'j-med', id, gradi);
}

// Il secondario curva e arriva quasi a 90° sulla principale. Il lungolago non si piega.
function sistemaBivi(m) {
  sistemaMed(m);
  for (let giro = 0; giro < 16; giro++) {
    let mosso = false;
    for (const n of m.nodi) {
      if (n.tipo !== 'incrocio' || n.id === 'j-med') continue;
      const br = bracci(m, n, 14);
      if (br.length < 3) continue;
      const set = settori(br);
      const acuto = set.reduce((a, b) => (a.gradi < b.gradi ? a : b));
      if (acuto.gradi >= 75) continue;
      const dritto = coppiaDritta(br);
      const candidati = [acuto.da, acuto.a].slice().sort((a, b) => priorita(a, dritto) - priorita(b, dritto));
      let applicato = false;
      for (const ramo of candidati) {
        if (ramo.ll) continue;
        const vicino = ramo === acuto.da ? acuto.a : acuto.da;
        const vari = candidatiAngolo(br, ramo, vicino, ramo === acuto.da);
        for (const best of vari) {
          const nuova = sostituisciEstremo(m, ramo.s, n, best.ang);
          if (!nuova || incrocia(m, ramo.s, nuova) || copreVialetto(nuova, (ramo.s.larghezza || 8.8) / 2, n)) continue;
          ramo.s.punti = nuova;
          m.bivi49.scelte.push({
            nodo: n.id,
            scelta: best.chiuso ? 'T' : 'T-parziale',
            strada: ramo.s.id,
            da: Math.round((ramo.ang * 180) / Math.PI),
            a: Math.round((best.ang * 180) / Math.PI),
            settore: Math.round(best.g)
          });
          mosso = true;
          applicato = true;
          break;
        }
        if (applicato) break;
      }
    }
    if (!mosso) break;
  }
  for (const n of m.nodi) {
    if (n.tipo !== 'incrocio') continue;
    const br = bracci(m, n, 14);
    if (br.length < 3) continue;
    const set = settori(br);
    const acuto = set.reduce((a, b) => (a.gradi < b.gradi ? a : b));
    if (acuto.gradi < 70) m.bivi49.scelte.push({ nodo: n.id, scelta: 'irrisolto', gradi: Math.round(acuto.gradi) });
  }
}

export function preparaBivi49(m) {
  if (!m || !m.viabilita39 || m.bivi49) return m;
  m.bivi49 = { scelte: [] };
  sistemaRotondaArco(m);
  sistemaRotondaEst(m);
  sistemaBivi(m);
// --- citta-nuova-56 rotonda-mezzo inizio ---
  if (!globalThis.__SENZA56) { sistemaRotondaMezzo(m); sistemaRotondaMed(m); }
// --- citta-nuova-56 rotonda-mezzo fine ---
  return m;
}

// --- citta-nuova-56 rotonda-mezzo-funzione inizio ---
// 19.12 (richiesta utente): a j-mezzo (86;88) via-mezzo usciva verso sud e dopo 17 m piegava a ovest
// parallela a via-trasv-1: fra i due rami restava una macchia d'asfalto. Il nodo diventa una rotatoria
// e via-mezzo esce verso sud-sud-ovest con una curva ampia fino al suo tracciato di prima.
function sistemaRotondaMezzo(m) {
  const n = nodo(m, 'j-mezzo');
  if (!n || n.tipo === 'rotonda') return;
  // --- citta-nuova-71 braccio-via-mezzo inizio ---
  if (!riesci56(m, n, 'via-mezzo', [[-4, -34], [-22, -41]], 60)) return;
  // --- citta-nuova-71 braccio-via-mezzo fine ---
  n.tipo = 'rotonda';
  n.raggio = 16;
  n.isolaVerde = true;
  n.rotonda56 = true;
  m.bivi49.scelte.push({ nodo: 'j-mezzo', scelta: 'rotonda', raggio: 16, x: n.x, z: n.z });
}
// --- citta-nuova-56 rotonda-mezzo-funzione fine ---

// --- citta-nuova-56 rotonda-med inizio ---
// 19.12 (richiesta utente): j-med (-128;-72) era l'incrocio con più asfalto (1073 m²) fra quattro rami
// a 56°: diventa una rotatoria. Le scelte T di sistemaBivi su j-med restano registrate ma il nodo è ora un anello.
function riesci56(m, n, id, interni, oltre) {
  const v = strada(m, id);
  if (!v) return false;
  const dritta = v.da === n.id;
  const pts = dritta ? v.punti.slice() : v.punti.slice().reverse();
  const k = pts.findIndex((p) => Math.hypot(p[0] - n.x, p[1] - n.z) > oltre);
  if (k < 0) return false;
  // Si smussano solo i punti di controllo; da pts[k+6] in poi il tracciato vecchio resta com'è.
  const j = Math.min(k + 6, pts.length - 1);
  const testa = percorsoSmussato([[n.x, n.z], ...interni.map(([dx, dz]) => [n.x + dx, n.z + dz]), pts[k], pts[j]], 12);
  if (!testa) return false;
  const nuovi = [...testa.slice(0, -1), ...pts.slice(j)];
  v.punti = dritta ? nuovi : nuovi.reverse();
  return true;
}
function sistemaRotondaMed(m) {
  const n = nodo(m, 'j-med');
  if (!n || n.tipo === 'rotonda') return;
  // diag-nw e arco-med-2 uscivano a 20° l'una dall'altra con un uncino: ora a -10° e -65°; anche arco-med-1 esce dritto verso l'anello.
  if (!riesci56(m, n, 'diag-nw', [[20, 0], [36, -8]], 46)) return;
  if (!riesci56(m, n, 'arco-med-2', [[8, -22], [28, -36]], 50)) return;
  if (!riesci56(m, n, 'arco-med-1', [[-20, 8]], 40)) return;
  // --- citta-nuova-71 braccio-via-tasca inizio ---
  // Raddrizza anche il primo tratto di via-tasca verso il centro di j-med prima della curva dei parcheggi.
  riesci56(m, n, 'via-tasca', [[-6, 30]], 36);
  // --- citta-nuova-71 braccio-via-tasca fine ---
  n.tipo = 'rotonda';
  n.raggio = 16;
  n.isolaVerde = true;
  n.rotonda56 = true;
  m.bivi49.scelte.push({ nodo: 'j-med', scelta: 'rotonda', raggio: 16, x: n.x, z: n.z });
}
// Il viale resta rettilineo fra le due rotatorie per dare spazio ai raccordi.
function sistemaRotondaEst(m) {
  const n = nodo(m, 'j-est');
  if (!n || n.tipo === 'rotonda') return;
  n.tipo = 'rotonda';
  n.raggio = 20; // Il bordo d'asfalto di viabilita35 è 2 m più fuori.
  n.isolaVerde = true;
  for (const id of ['ll-3', 'll-4', 'viale-est-1']) {
    const s = strada(m, id);
    s.corsie = 4;
    s.corsiePerSenso = 2;
    s.larghezza = 14;
    s.offsetCorsie32 = [1.75, 5.15];
  }
  const viale = strada(m, 'viale-est-1');
  const rEst = nodo(m, viale.a);
  viale.punti = [[n.x, n.z], [rEst.x, rEst.z]];
  // La bocca di ll-4 ha una tangente unica. Al sottopasso si ritrova
  // il rettilineo esistente, per conservare l'asse della canna.
  const lago = strada(m, 'll-4');
  const coda = lago.punti.slice(lago.punti.findIndex(([x]) => x >= 217));
  const innesto = percorsoSmussato([[n.x, n.z], [211, coda[0][1]], coda[0]], 18);
  if (!innesto) throw new Error('j-est: raccordo di ll-4 non realizzabile');
  lago.punti = [...innesto.slice(0, -1), ...coda];
  m.bivi49.scelte.push({ nodo: n.id, scelta: 'rotonda', raggio: n.raggio, x: n.x, z: n.z });
}
// --- citta-nuova-56 rotonda-med fine ---
