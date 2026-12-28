// Compito 109: isolotto del lago. Casetta con tetto chiuso e portico, terrazza con tavolo, focolare, aiuole,
// lampioncini lungo il vialetto e faretti bassi sotto gli alberi. Un solo oggetto; gli aloni si uniscono a quelli dell'ospedale.
import { costruttore, materialeLuce } from './ospedale108.js';

const ORO = [.85, .5, .2], LEGNO = '#9c6b3e', LEGNO2 = '#b07d4c', SCURO = '#5a4331', MURO = '#efe3cb', COPPI = '#b05f42',
  PIETRA = '#b9b2a4', VERDE = '#3f7a5b', FERRO = '#474e52';

// info = { casa:{x,z}, rot, vialetto:[sbarco, porta], alberi:[{x,z,h}], bordo:[[x,z]...] }: coordinate della città
export function creaIsolotto109(T, info, materiale, uNotte) {
  const B = costruttore(T), { quad, tri, box } = B, aloni = [], { x: cx, z: cz } = info.casa, cs = Math.cos(info.rot), sn = Math.sin(info.rot);
  // Locale: +z verso la porta e il ponte. I pezzi si costruiscono dritti e si girano alla fine.
  const mondo = (x, z) => [cx + x * cs + z * sn, cz - x * sn + z * cs], locale = (x, z) => { const a = x - cx, b = z - cz; return [a * cs - b * sn, a * sn + b * cs]; };
  const lin = v => { const c = new T.Color(v); return [c.r, c.g, c.b]; }, misto = (a, b, u) => a.map((n, i) => n + (b[i] - n) * u);
  const caso = (a, b = 0) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); }; // sempre uguale: non usa il caso della città
  const y0 = .1, radente = (x, y, z, n, t) => { const k = Math.abs(n[1]) > .5 ? .06 : .1 + .34 * Math.exp(-Math.max(0, 2.5 - y) / 1.1); return [t[0] * k, t[1] * k * .74, t[2] * k * .42]; };
  const tenue = k => (x, y, z, n, t) => [t[0] * k, t[1] * k * .78, t[2] * k * .48];
  const alone = (x, y, z, r, c, k) => { const p = mondo(x, z); aloni.push([p[0], y, p[1], r, c, k * (info.neve ? .72 : 1)]); };

  // Casetta 5,2 × 4,2 m: zoccolo in pietra, muri intonacati, spigoli in legno.
  const W = 5.2, D = 4.2, H = 2.65, h0 = y0 + .28;
  box(0, y0 + .1, 0, W + .3, .4, D + .3, PIETRA, tenue(.12), 'y');
  // Intonaco: toni leggermente diversi, più scuro alla base (terra e umidità) e sotto la gronda.
  const chiaro = lin('#eadfca'), caldo = lin('#dccbb0'), base = lin('#968b78'), quote = [0, .5, 1.5, H];
  const tono = (x, y, z) => { const v = y - h0, c = misto(chiaro, caldo, caso(Math.round(x * 3), Math.round(z * 3 + y))); return v < .1 ? misto(c, base, .75) : v > H - .1 ? misto(c, base, .4) : c; };
  const muro = (ax, az, bx, bz) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const p = (u, v) => [ax + (bx - ax) * u / 5, h0 + quote[v], az + (bz - az) * u / 5], q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; quad(...q, q.map(n => tono(...n)), radente); } };
  muro(-W / 2, D / 2, W / 2, D / 2); muro(W / 2, -D / 2, -W / 2, -D / 2); muro(W / 2, D / 2, W / 2, -D / 2); muro(-W / 2, -D / 2, -W / 2, D / 2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(x * (W / 2 - .04), h0 + H / 2, z * (D / 2 - .04), .2, H, .2, LEGNO, tenue(.14), 'yY');
  // Tetto a due falde con colmo lungo x, gronda di 0,55 m e timpani chiusi.
  const G = .55, yG = h0 + H - .1, yC = yG + 1.55, zG = D / 2 + G, xG = W / 2 + .45, sp = .14;
  for (const s of [1, -1]) {
    const a = [-xG, yG, s * zG], b = [xG, yG, s * zG], c = [xG, yC, 0], d = [-xG, yC, 0], giu = p => [p[0], p[1] - sp, p[2]];
    // coppi: file alterne di due toni
    // Ogni fila sporge sulla precedente e chiude il gradino; ogni tegola ha un tono suo.
    const cotto = ['#b86445', '#a9573b', '#b05e40', '#9c4f37', '#bd6e4d'], m = (p, q, u) => p.map((n, i) => n + (q[i] - n) * u), su = (p, h) => [p[0], p[1] + h, p[2]];
    for (let k = 0; k < 7; k++) for (let i = 0; i < 10; i++) {
      const pt = (x, v) => m(m(a, b, x / 10), m(d, c, x / 10), v / 7), A = su(pt(i, k), .05), Q = su(pt(i + 1, k), .05), R = pt(i + 1, k + 1), V = pt(i, k + 1), col = cotto[Math.floor(caso(i + s * 20, k) * 5)], l = tenue(.1);
      if (s > 0) { quad(A, Q, R, V, col, l); quad(su(A, -.06), su(Q, -.06), Q, A, '#7d3f2c'); } else { quad(Q, A, V, R, col, l); quad(su(Q, -.06), su(A, -.06), A, Q, '#7d3f2c'); }
    }
    s > 0 ? quad(giu(b), giu(a), giu(d), giu(c), LEGNO, tenue(.3)) : quad(giu(a), giu(b), giu(c), giu(d), LEGNO, tenue(.3));
    s > 0 ? quad(giu(a), giu(b), b, a, SCURO, tenue(.12)) : quad(giu(b), giu(a), a, b, SCURO, tenue(.12));
    s > 0 ? quad(b, giu(b), giu(c), c, SCURO) : quad(giu(b), b, c, giu(c), SCURO); s > 0 ? quad(giu(a), a, d, giu(d), SCURO) : quad(a, giu(a), giu(d), d, SCURO);
  }
  box(0, yC + .02, 0, xG * 2, .14, .26, '#8a4530', tenue(.1));
  const yT = h0 + H, zT = D / 2, cT = yC - sp - .02;
  tri([W / 2, yT, zT], [W / 2, yT, -zT], [W / 2, cT, 0], MURO, radente); tri([-W / 2, yT, -zT], [-W / 2, yT, zT], [-W / 2, cT, 0], MURO, radente);
  // Camino.
  box(1.5, yC - .1, -.9, .6, 1.5, .6, PIETRA, tenue(.1), 'y'); box(1.5, yC + .7, -.9, .78, .12, .78, SCURO);
  // Finestre con persiane aperte e davanzale fiorito; luce calda dentro.
  const finestra = (x, z, lato) => { // lato: 'z' fronte/retro, 'x' fianchi
    const y = h0 + 1.45, f = lato === 'z', s = Math.sign(f ? z : x), e = (du, dv, dn, w, a, d, c, l) => f ? box(x + du, y + dv, z + s * dn, w, a, d, c, l) : box(x + s * dn, y + dv, z + du, d, a, w, c, l);
    e(0, 0, .02, .92, 1.1, .06, '#53707c', ORO); e(0, 0, .05, .06, 1.1, .06, '#f3ede0', tenue(.4)); e(0, 0, .05, .92, .06, .06, '#f3ede0', tenue(.4));
    for (const k of [-1, 1]) { e(k * .76, 0, .04, .5, 1.16, .07, VERDE, tenue(.3)); for (const v of [-.36, -.12, .12, .36]) e(k * .76, v, .08, .4, .05, .03, '#2f6349'); }
    e(0, -.66, .13, 1.1, .2, .24, LEGNO, tenue(.3)); for (let i = -2; i <= 2; i++) e(i * .2, -.5, .14, .17, .17, .17, i % 2 ? '#d8485a' : '#f0c34a', tenue(.35));
  };
  finestra(-1.55, D / 2, 'z'); finestra(1.55, D / 2, 'z'); finestra(-1.4, -D / 2, 'z'); finestra(1.4, -D / 2, 'z'); finestra(W / 2, .1, 'x'); finestra(-W / 2, .1, 'x');
  // Porta a doghe con vetro, lanterna, portico su due pali.
  box(0, h0 + 1.05, D / 2 + .03, 1.16, 2.2, .1, '#f3ede0', tenue(.4)); box(0, h0 + 1.02, D / 2 + .07, .98, 2.04, .08, VERDE, tenue(.4)); box(0, h0 + 1.5, D / 2 + .12, .56, .62, .04, '#53707c', ORO); box(.36, h0 + 1, D / 2 + .13, .07, .07, .08, '#d9b04c');
  box(0, h0 + 2.42, D / 2 + .16, .16, .26, .16, '#fff0c8', [1.4, .95, .45]);
  const zP = D / 2 + 1.35;
  box(0, y0 + .12, D / 2 + .85, 3.2, .2, 1.7, LEGNO2, tenue(.28), 'y'); box(0, y0 + .05, D / 2 + 1.85, 1.5, .1, .4, PIETRA, tenue(.25), 'y');
  // Falda del portico più bassa della gronda: non taglia le finestre.
  quad([-1.75, 2.62, zP + .3], [1.75, 2.62, zP + .3], [1.75, 2.98, D / 2 + .3], [-1.75, 2.98, D / 2 + .3], COPPI, tenue(.12)); quad([1.75, 2.52, zP + .3], [-1.75, 2.52, zP + .3], [-1.75, 2.88, D / 2 + .3], [1.75, 2.88, D / 2 + .3], LEGNO, tenue(.5));
  box(0, 2.56, zP + .3, 3.5, .14, .08, SCURO, tenue(.2));
  for (const x of [-1.5, 1.5]) box(x, (y0 + 2.55) / 2 + .1, zP + .1, .14, 2.45, .14, LEGNO, tenue(.4), 'yY');
  alone(0, .3, D / 2 + 1.1, 2.6, ORO, .26);

  // Terrazza in legno a est della casa con tavolo, panche e filo di lampadine.
  const tx = W / 2 + 2.35, tz = -.2;
  for (let i = 0; i < 9; i++) box(tx, y0 + .1, tz - 1.6 + i * .4, 3.6, .14, .37, ['#a5744a', '#b07d4c', '#9c6b3e', '#b98a5b'][(i * 3 + (i >> 1)) % 4], tenue(.22), 'y');
  box(tx, y0 + .85, tz, 1.8, .08, .8, LEGNO2, tenue(.45)); for (const k of [-.7, .7]) box(tx + k, y0 + .5, tz, .1, .66, .6, SCURO, tenue(.2)); for (const k of [-.78, .78]) { box(tx, y0 + .54, tz + k, 1.8, .07, .32, LEGNO, tenue(.4)); for (const q of [-.7, .7]) box(tx + q, y0 + .34, tz + k, .08, .34, .28, SCURO); }
  const pali = [[tx - 1.65, tz + 1.65], [tx + 1.65, tz + 1.65], [tx + 1.65, tz - 1.65], [tx - 1.65, tz - 1.65]];
  for (const [x, z] of pali) box(x, y0 + 1.35, z, .1, 2.6, .1, SCURO, tenue(.3), 'y');
  for (let i = 0; i < 4; i++) { const a = pali[i], b = pali[(i + 1) % 4]; let prima = null; for (let k = 0; k <= 6; k++) { const u = k / 6, p = [a[0] + (b[0] - a[0]) * u, y0 + 2.6 - .28 * Math.sin(Math.PI * u), a[1] + (b[1] - a[1]) * u];
    if (prima) { quad([prima[0], prima[1] - .015, prima[2]], [p[0], p[1] - .015, p[2]], [p[0], p[1] + .015, p[2]], [prima[0], prima[1] + .015, prima[2]], FERRO); quad([p[0], p[1] - .015, p[2]], [prima[0], prima[1] - .015, prima[2]], [prima[0], prima[1] + .015, prima[2]], [p[0], p[1] + .015, p[2]], FERRO); }
    if (k && k < 6) box(p[0], p[1] - .08, p[2], .1, .13, .1, '#fff0c8', [1.5, 1, .42]); prima = p; } }
  alone(tx, y0 + .2, tz, 3, ORO, .26);

  // Focolare in pietra con quattro sedute di legno, a ovest.
  const fx = -W / 2 - 2.7, fz = .6;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, g = .62 + (caso(i, 7) - .5) * .1; box(fx + Math.cos(a) * g, y0 + .1 + caso(i, 3) * .05, fz + Math.sin(a) * g, .3 + caso(i, 1) * .1, .26, .34, ['#7a7872', '#969288', '#88847b', '#a39c8e'][i % 4], [.2, .08, .02], 'y'); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; box(fx + Math.cos(a) * .12, y0 + .1, fz + Math.sin(a) * .12, .5, .12, .14, '#5c3d28', [.6, .2, .03]); }
  for (const [ox, oz, r, h] of [[0, 0, .2, .75], [.16, .08, .12, .46], [-.13, .12, .12, .52]]) for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = a + 1.5708, p = w => [fx + ox + Math.cos(w) * r, y0 + .14, fz + oz + Math.sin(w) * r], l = (x, y) => y > y0 + .3 ? [1, .62, .18] : [1, .3, .04]; tri(p(b), p(a), [fx + ox * .6, y0 + .14 + h, fz + oz * .6], ['#ff6a1a', '#ff6a1a', '#ffcc4d'], l); }
  for (let i = 0; i < 4; i++) { const a = .5 + i * 1.57; box(fx + Math.cos(a) * 1.55, y0 + .22, fz + Math.sin(a) * 1.55, .5, .42, .5, LEGNO, tenue(.3), 'y'); }
  alone(fx, .14, fz, 3.2, [1, .42, .12], .45);

  // Da qui posizioni della città, riportate nel sistema della casetta.
  const lampione = (X, Z) => { const [x, z] = locale(X, Z); box(x, y0 + .5, z, .11, 1, .11, FERRO, null, 'y'); box(x, y0 + 1.12, z, .22, .26, .22, '#fff0c8', [.95, .74, .42]); box(x, y0 + 1.29, z, .32, .07, .32, FERRO); alone(x, .19, z, 2.8, ORO, .3); };
  const [a, b] = info.vialetto, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, posti = [];
  for (const [u, s] of [[.1, 1], [.5, -1], [.86, 1]]) { const w = 1.95 - .95 * u; posti.push([a[0] + dx * u + nx * s * w, a[1] + dz * u + nz * s * w]); }
  for (const p of posti) lampione(...p);
  // Aiuole fiorite ai lati della porta e una panchina intera lungo il vialetto.
  for (const s of [-1, 1]) { box(s * 2.15, y0 + .08, D / 2 + .5, .9, .22, .6, PIETRA, tenue(.2), 'y'); for (let i = 0; i < 6; i++) box(s * 2.15 - .3 + (i % 3) * .3, y0 + .3, D / 2 + .36 + (i > 2 ? .28 : 0), .2, .24, .2, ['#d8485a', '#f0c34a', '#7f63b8'][i % 3], tenue(.3), 'y'); }
  { const u = .62, w = 2.35, [x, z] = locale(a[0] + dx * u + nx * w, a[1] + dz * u + nz * w);
    for (const k of [-.14, .06]) box(x + k, y0 + .46, z, .17, .06, 1.6, LEGNO2, tenue(.3)); const s = Math.sign(x) || 1; for (const v of [.66, .86]) box(x + s * .22, y0 + v, z, .05, .14, 1.6, LEGNO2, tenue(.3)); for (const k of [-.6, .6]) { box(x, y0 + .22, z + k, .42, .44, .08, FERRO, null, 'y'); box(x + s * .24, y0 + .65, z + k, .05, .5, .07, FERRO); } }
  // Un faretto basso per albero: luce sul terreno, la chioma resta del suo colore.
  for (const t of info.alberi) { const [x, z] = locale(t.x + .7, t.z + .7); box(x, y0 + .07, z, .22, .16, .22, FERRO, [.5, .36, .15], 'y'); alone(x - .3, .14, z - .3, 2.8, ORO, .34); }
  // Segnapassi lungo la riva, uno ogni 5 m circa, lontani dal ponte.
  let resto = 0; for (let i = 0; i < info.bordo.length; i++) { const p = info.bordo[i], q = info.bordo[(i + 1) % info.bordo.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); resto += d; if (resto < 5) continue; if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 6.5) continue; resto = 0; const [x, z] = locale(p[0], p[1]); box(x, .2, z, .16, .4, .16, FERRO, null, 'y'); box(x, .42, z, .2, .1, .2, '#fff0c8', [.95, .72, .4]); alone(x, .13, z, 2.2, ORO, .26); }

  // Spiaggia: asciutta e chiara verso il prato, bagnata a riva; il piede scende sott'acqua senza fessure.
  { const P = info.riva, n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, mz = P.reduce((s, p) => s + p[1], 0) / n, uno = lin('#dccfaa'), due = lin('#c9b88f'), umida = lin('#a69674'), fondo = lin('#7f7458');
    const giri = [[1.09, -.55, 1], [1, .025, .8], [.965, .03, .45], [.92, .03, 0], [.8, .03, 0], [.6, .03, 0]];
    const v = (i, j) => { const p = P[i % n], [f, y] = giri[j]; const [x, z] = locale(mx + (p[0] - mx) * f, mz + (p[1] - mz) * f); return [x, y, z]; };
    const c = (i, j) => { const u = i % n, k = giri[j][2], onda = .5 + .3 * Math.sin(u * 1.7 + j * 2.3) + .2 * Math.sin(u * .6 + j), s = misto(uno, due, onda); return j === 0 ? fondo : misto(s, umida, Math.min(1, k * (.75 + .5 * caso(u, j)))); };
    let area = 0; for (let i = 0; i < n; i++) area += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1];
    for (let i = 0; i < n; i++) for (let j = 0; j < giri.length - 1; j++) { const a = i, b = i + 1, q = area > 0 ? [[b, j], [a, j], [a, j + 1], [b, j + 1]] : [[a, j], [b, j], [b, j + 1], [a, j + 1]]; quad(...q.map(w => v(...w)), q.map(w => c(...w))); } }

  const g = B.geometria(); g.rotateY(info.rot); g.translate(cx, 0, cz);
  const mesh = new T.Mesh(g, materialeLuce(materiale, uNotte, { name: 'isolotto-109' })); mesh.name = '109 · isolotto'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.cittaNuova = 1;
  return { mesh, aloni, triangoli: g.attributes.position.count / 3 };
}
