// Compito 49b. Via-collina-o e via-valle-2 diventano un'unica strada davanti all'ospedale.
// I due anelli di inversione (fine-collina-o a sud, fine-valle a nord) non servono più:
// la strada è passante e a j-valle si può già girare. Il capolinea del bus resta su ll-3.

function ipot(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function dedup(pts) {
  const out = [];
  for (const p of pts) {
    if (!out.length || ipot(out[out.length - 1], p) > 0.35) out.push([p[0], p[1]]);
  }
  return out;
}

function campionaArco(c, R, a0, a1, verso) {
  let delta = a1 - a0;
  if (verso > 0) while (delta <= 0) delta += Math.PI * 2;
  else while (delta >= 0) delta -= Math.PI * 2;
  const n = Math.max(2, Math.ceil((Math.abs(delta) * R) / 2.5));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + delta * (i / n);
    pts.push([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]);
  }
  return pts;
}



// Dall'ultimo tratto verso nord, curva a destra fino al fronte z=42, in direzione est.
function arcoSulFronte(S, h) {
  const destra = [-Math.sin(h), Math.cos(h)];
  const R = (42 - S[1]) / (Math.cos(h) - 1);
  const C = [S[0] + destra[0] * R, S[1] + destra[1] * R];
  const E = [C[0], C[1] - R];
  const a0 = Math.atan2(S[1] - C[1], S[0] - C[0]);
  const a1 = Math.atan2(E[1] - C[1], E[0] - C[0]);
  const pts = campionaArco(C, R, a0, a1, 1);
  pts[0] = [S[0], S[1]];
  pts[pts.length - 1] = E;
  return { R, pts, fine: E };
}

// Spostamento di un arco: angolo positivo = curva a destra (la direzione cresce).
function spostamento(h, phi) {
  if (phi < 0) {
    const a = -phi;
    return [Math.sin(h) - Math.sin(h - a), Math.cos(h - a) - Math.cos(h)];
  }
  return [Math.sin(h + phi) - Math.sin(h), Math.cos(h) - Math.cos(h + phi)];
}

function angoloNorm(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Dal rettilineo z=42 due archi fino al braccio dritto a 110° verso j-valle.
// Il rettilineo copre le strisce; la curva parte dopo, così il passo resta in carreggiata.
function arcoVersoBivio(xs, n) {
  const arrivo = 110 * Math.PI / 180;
  const R1 = 16;
  const a1 = 104 * Math.PI / 180;
  const primo = arcoSinistra([xs, 42], 0, R1, a1);
  const M = primo[primo.length - 1];
  const hM = -a1;
  const phi = angoloNorm(arrivo - Math.PI - hM);
  const ux = Math.cos(arrivo);
  const uz = Math.sin(arrivo);
  const u = spostamento(hM, phi);
  const det = u[0] * uz - u[1] * ux;
  const rx = M[0] - n.x;
  const rz = M[1] - n.z;
  const t = (-rx * u[1] + u[0] * rz) / det;
  const R = (ux * rz - uz * rx) / det;
  if (!(R >= 12 && t >= 16 && t <= 24)) throw new Error('ospedale49b: raccordo fronte ' + Math.round(R) + ' ' + Math.round(t));
  const secondo = phi >= 0 ? arcoDestra(M, hM, R, phi) : arcoSinistra(M, hM, R, -phi);
  const E = [n.x + ux * t, n.z + uz * t];
  secondo[secondo.length - 1] = E;
  return { primo, secondo, E, R, t };
}

function raggioMin(pts) {
  let min = Infinity;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const ab = ipot(a, b), bc = ipot(b, c);
    if (ab < 1.2 || bc < 1.2) continue;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * 0.5;
    if (area < 0.02) continue;
    min = Math.min(min, (ab * bc * ipot(c, a)) / (4 * area));
  }
  return min;
}

function arcoDestra(P, h, R, ang) {
  const destra = [-Math.sin(h), Math.cos(h)];
  const C = [P[0] + destra[0] * R, P[1] + destra[1] * R];
  const a0 = Math.atan2(P[1] - C[1], P[0] - C[0]);
  const pts = campionaArco(C, R, a0, a0 + ang, 1);
  pts[0] = [P[0], P[1]];
  return pts;
}

function arcoSinistra(P, h, R, ang) {
  const sinistra = [Math.sin(h), -Math.cos(h)];
  const C = [P[0] + sinistra[0] * R, P[1] + sinistra[1] * R];
  const a0 = Math.atan2(P[1] - C[1], P[0] - C[0]);
  const pts = campionaArco(C, R, a0, a0 - ang, -1);
  pts[0] = [P[0], P[1]];
  return pts;
}

// La curva di via-valle-1 inizia a 28 m di sviluppo da r-ovest: il taglio della rotonda
// è a 27 m e lì la tangente resta quella originale, così l'innesto si può costruire.
// I primi 16 m da j-valle restano dritti sulla retta a 34°: il bivio si misura a 14 m.
function raccordoValle(s, n, rov) {
  const angolo = 34 * Math.PI / 180;
  const pts = s.punti.map((p) => [p[0], p[1]]);
  let taglio = 1;
  let A = pts[1];
  let h0 = 0;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const passo = ipot(pts[i], pts[i - 1]);
    if (acc + passo >= 28) {
      const u = (28 - acc) / (passo || 1);
      A = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
      h0 = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      taglio = i;
      break;
    }
    acc += passo;
  }
  const dh = angoloNorm(angolo + Math.PI - h0);
  let scelto = null;
  for (let decimi = 460; decimi <= 560; decimi += 2) {
    const a = decimi / 10 * Math.PI / 180;
    const b = a - dh;
    if (b < 0.2) continue;
    const p1 = arcoDestra(A, h0, 12, a);
    const p2 = arcoSinistra(p1[p1.length - 1], h0 + a, 14, b);
    const E = p2[p2.length - 1];
    const dx = E[0] - n.x;
    const dz = E[1] - n.z;
    const lungo = dx * Math.cos(angolo) + dz * Math.sin(angolo);
    const lato = -dx * Math.sin(angolo) + dz * Math.cos(angolo);
    if (lungo < 16.2 || Math.abs(lato) > 0.45) continue;
    if (!scelto || Math.abs(lato) < Math.abs(scelto.lato)) scelto = { p1, p2, lungo, lato };
  }
  if (!scelto) throw new Error('ospedale49b: niente raccordo valle');
  const S = [n.x + Math.cos(angolo) * scelto.lungo, n.z + Math.sin(angolo) * scelto.lungo];
  const curva = dedup([...scelto.p1, ...scelto.p2.slice(1)]);
  curva[curva.length - 1] = S;
  const out = dedup([...pts.slice(0, taglio), A, ...curva, [n.x, n.z]]);
  out[0] = [rov.x, rov.z];
  out[out.length - 1] = [n.x, n.z];
  return out;
}

function distOspedale(o, x, z) {
  const dx = Math.max(o.x - o.w / 2 - x, 0, x - (o.x + o.w / 2));
  const dz = Math.max(o.z - o.d / 2 - z, 0, z - (o.z + o.d / 2));
  return Math.hypot(dx, dz);
}

function direzioneNodo(n, s) {
  const seq = s.da === n.id ? s.punti : s.punti.slice().reverse();
  let acc = 0;
  for (let i = 1; i < seq.length; i++) {
    const passo = ipot(seq[i], seq[i - 1]);
    if (acc + passo >= 14) {
      const u = (14 - acc) / (passo || 1);
      const x = seq[i - 1][0] + (seq[i][0] - seq[i - 1][0]) * u;
      const z = seq[i - 1][1] + (seq[i][1] - seq[i - 1][1]) * u;
      return Math.atan2(z - n.z, x - n.x);
    }
    acc += passo;
  }
  return 0;
}

export function preparaOspedale49b(m) {
  if (!m || m.ospedale49b || !m.viabilita39) return m;
  const collina = m.strade.find((s) => s.id === 'via-collina-o');
  const valle1 = m.strade.find((s) => s.id === 'via-valle-1');
  const valle = m.nodi.find((n) => n.id === 'j-valle');
  const ov = m.nodi.find((n) => n.id === 'll-ovest');
  if (!collina || !valle1 || !valle || !ov) return m;

  // Il tratto a sud di z=66 serve i vialetti: si tiene com'è. Poi si gira sul fronte.
  let iTaglio = 1;
  for (let i = 1; i < collina.punti.length; i++) {
    if (collina.punti[i][1] < 66 && collina.punti[i - 1][1] >= 66) { iTaglio = i; break; }
  }
  const A = collina.punti[iTaglio - 1], B = collina.punti[iTaglio];
  const u = (66 - A[1]) / (B[1] - A[1]);
  const S = [A[0] + (B[0] - A[0]) * u, 66];
  const h = Math.atan2(S[1] - A[1], S[0] - A[0]);
  const arco = arcoSulFronte(S, h);
  // La curva verso j-valle parte a x=-290: prima il rettilineo copre strisce e passo.
  const xCurva = -290;
  const bivio = arcoVersoBivio(xCurva, valle);
  const punti = dedup([
    ...collina.punti.slice(0, iTaglio),
    ...arco.pts,
    [xCurva, 42],
    ...bivio.primo,
    ...bivio.secondo.slice(1),
    [valle.x, valle.z]
  ]);
  punti[0] = [ov.x, ov.z];
  punti[punti.length - 1] = [valle.x, valle.z];
  const raggio = raggioMin(punti);
  if (raggio < 11) throw new Error('ospedale49b: raggio troppo stretto ' + Math.round(raggio));

  collina.a = 'j-valle';
  collina.punti = punti;

  // via-valle-1 era a 46°: il braccio nuovo, a 110°, le starebbe a 64°. Si apre a 34°.
  const rov = m.nodi.find((n) => n.id === 'r-ovest');
  valle1.punti = raccordoValle(valle1, valle, rov);
  const rv1 = raggioMin(valle1.punti);
  if (rv1 < 10.5) throw new Error('ospedale49b: via-valle-1 stretta ' + Math.round(rv1));

  m.strade = m.strade.filter((s) => s.id !== 'via-valle-2');
  m.nodi = m.nodi.filter((n) => n.id !== 'fine-collina-o' && n.id !== 'fine-valle');

  const ang = [collina, valle1, m.strade.find((s) => s.id === 'arco-esterno')]
    .filter(Boolean)
    .map((s) => direzioneNodo(valle, s))
    .sort((a, b) => a - b);
  let min = Math.PI * 2;
  for (let i = 0; i < ang.length; i++) {
    const g = i === ang.length - 1 ? ang[0] + Math.PI * 2 - ang[i] : ang[i + 1] - ang[i];
    if (g < min) min = g;
  }
  if (min * 180 / Math.PI < 72) throw new Error('ospedale49b: bivio j-valle ' + Math.round(min * 180 / Math.PI));

  const osp = m.ospedale32;
  let franco = Infinity;
  for (let i = 1; i < punti.length; i++) {
    const nPassi = Math.max(1, Math.ceil(ipot(punti[i - 1], punti[i])));
    for (let k = 0; k <= nPassi; k++) {
      const x = punti[i - 1][0] + (punti[i][0] - punti[i - 1][0]) * k / nPassi;
      const z = punti[i - 1][1] + (punti[i][1] - punti[i - 1][1]) * k / nPassi;
      const d = distOspedale(osp, x, z);
      if (d < franco) franco = d;
      if (Math.abs(x - osp.x) < osp.w / 2 + 4 && Math.abs(z - osp.z) < osp.d / 2 + 4) {
        throw new Error('ospedale49b: la via entra nell\'ospedale');
      }
    }
  }
  if (franco < 5.2) throw new Error('ospedale49b: franco ospedale ' + Math.round(franco * 10) / 10);

  // Le strisce stanno sul rettilineo, a est del pronto soccorso e a ovest della curva.
  const zebraX = -298;
  if (arco.fine[0] > zebraX - 4 || xCurva < zebraX + 6) throw new Error('ospedale49b: rettilineo corto');
  osp.accesso = [[-294, 42], [-294, 34]];
  // Il nastro resta sul rettilineo z=42 per tutta la fronte del parcheggio (fino a x=-270):
  // il marciapiede deve arrivare al bordo del lotto anche dove la via di quartiere ha già curvato.
  osp.servizio43.strada = [[arco.fine[0], 42], [-270, 42]];
  // Carreggiata 8,8 m: le strisce restano sull'asfalto, il marciapiede si ferma appena fuori.
  osp.servizio43.zebra = { x: zebraX, z0: 37.4, z1: 46.3 };
  osp.servizio43.cammino = [
    [[-305.8, 56.7, .136], [-305.8, 47.5, .136], [zebraX, 47.5, .136], [zebraX, 46.75, .153]],
    [[zebraX, 37.15, .153], [zebraX, 34, .136], [-294, 28.01, .2]]
  ];
  m.ospedale49b = {
    anelloBasso: 'fine-collina-o',
    anelloAlto: 'fine-valle',
    raggioFronte: Math.round(arco.R * 10) / 10,
    raggioMin: Math.round(raggio * 10) / 10,
    raggioValle: Math.round(rv1 * 10) / 10,
    bivio: Math.round(min * 180 / Math.PI * 10) / 10
  };
  return m;
}
