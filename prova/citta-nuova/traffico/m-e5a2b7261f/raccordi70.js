// Coordinate x/z in metri. Guardando dal centro verso il braccio,
// il lato negativo è quello d'ingresso nella circolazione antioraria.
import { raccordo32 } from './curve32.js';

const TAU = 2 * Math.PI;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const MARCIAPIEDE_ANELLO70 = 2.4;

// Taglia i bracci curvi in sezioni in cui lo sbalzo del mezzo lungo
// ha spazio. Le progressive si misurano dal centro della rotatoria.
const tagli = {
  'j-est': {'ll-4':28},
  'll-est': {'ll-4':20},
  'r-ovest': {'via-valle-1':21.5},
  'r-ne': {'via-collina-e-1':30},
  'x-diag': {'diag-ne':36,'via-tra-2':36},
  'j-med': {'arco-med-2':28.5},
  'j-mezzo': {'via-mezzo':19.5,'via-trasv-1':22,'via-trasv-2':19},
  'fine-olivo': {'via-olivo':18}
};

export function taglio70(nodo, strada) {
  return nodo?.viabilita35 ? tagli[nodo.id]?.[strada] : undefined;
}

export function raggioCordolo70(lato) {
  return lato < 0 ? 14 : 17;
}

export function sagomaTocca70(x, z, tx, tz, spigoli, semiL, semiW, margine) {
  const limite = Math.hypot(semiL, semiW) + margine;
  for (const [a,b] of spigoli) {
    if (Math.max(a[0],b[0]) < x-limite || Math.min(a[0],b[0]) > x+limite
      || Math.max(a[1],b[1]) < z-limite || Math.min(a[1],b[1]) > z+limite) continue;
    const u = (a[0]-x)*tx+(a[1]-z)*tz, v = -(a[0]-x)*tz+(a[1]-z)*tx;
    const du = (b[0]-a[0])*tx+(b[1]-a[1])*tz, dv = -(b[0]-a[0])*tz+(b[1]-a[1])*tx;
    if (Math.abs(u+du/2) > semiL+margine+Math.abs(du/2)) continue;
    if (Math.abs(v+dv/2) > semiW+margine+Math.abs(dv/2)) continue;
    const proiezione = Math.abs(u*dv-v*du), r = semiL*Math.abs(dv)+semiW*Math.abs(du);
    const den = du*du+dv*dv;
    if (proiezione > r+margine*Math.sqrt(den)) continue;
    if (Math.abs(u+du/2) <= semiL+Math.abs(du/2)
      && Math.abs(v+dv/2) <= semiW+Math.abs(dv/2) && proiezione <= r) return true;
    const distRett = (l,w) => Math.hypot(Math.max(0,Math.abs(l)-semiL),Math.max(0,Math.abs(w)-semiW));
    if (distRett(u,v)<margine || distRett(u+du,v+dv)<margine) return true;
    for(const l of [-semiL,semiL]) for(const w of [-semiW,semiW]) {
      const f = Math.max(0,Math.min(1,((l-u)*du+(w-v)*dv)/(den||1)));
      if (Math.hypot(l-u-f*du,w-v-f*dv)<margine) return true;
    }
  }
  return false;
}

export function traiettorie70(nodo, ramo, rCorsia, lato, spigoli, rIsola, velocità, settore = 1.3, via = null) {
  const corsie = lato < 0 ? ramo.entranti : ramo.uscenti;
  const estremi = corsie.map(t=>{
    const i = lato < 0 ? t.nPunti - 1 : 0;
    return [t.x[i],t.z[i],t.tx[i],t.tz[i]];
  });
  const evita = (x,z,tx,tz) => {
    const dx = x-nodo.x, dz = z-nodo.z;
    if (Math.hypot(Math.max(0,Math.abs(dx*tx+dz*tz)-6.2),Math.max(0,Math.abs(dz*tx-dx*tz)-1.5)) < rIsola+.51)
      return true;
    return sagomaTocca70(x,z,tx,tz,spigoli,6.2,1.5,.51)
      || sagomaTocca70(x,z,tx,tz,spigoli,3.81,1.59,.51);
  };
  if (estremi.some(p=>evita(...p))) return null;
  // --- citta-nuova-71 traiettoria-fuori-goccia inizio ---
  // Preferisce raccordi che tengono la sagoma del bus (12 × 2,55 m) fuori dall'isola a goccia sull'asse reale del braccio.
  const rBordo = nodo.id === 'j-arco' ? nodo.raggio : nodo.mini35 ? nodo.raggio + 1 : nodo.raggio + 2;
  const gocciaSeg = [];
  let angBase = ramo.angoloRamo;
  if (via && via.length >= 2) {
    const ptA = d => {
      let acc = 0;
      for (let i = 1; i < via.length; i++) {
        const l = dist(via[i - 1], via[i]);
        if (acc + l >= d) {
          const t = (d - acc) / (l || 1);
          return [via[i - 1][0] + (via[i][0] - via[i - 1][0]) * t, via[i - 1][1] + (via[i][1] - via[i - 1][1]) * t];
        }
        acc += l;
      }
      return via[via.length - 1];
    };
    const pBocca = ptA(rBordo);
    void pBocca;
    let d1 = rBordo + 6.5;
    if (nodo.id === 'j-med' && ramo.stradaId === 'arco-med-2') {
      d1 = Math.min(d1, rBordo + 2.1);
    }
    const d0 = rBordo + .35;
    let prev = ptA(d0);
    for (let d = d0 + 1.2; d <= d1 + 1e-6; d += 1.2) {
      const cur = ptA(Math.min(d, d1));
      gocciaSeg.push([prev, cur]);
      prev = cur;
    }
  } else {
    const ux = Math.cos(ramo.angoloRamo), uz = Math.sin(ramo.angoloRamo);
    gocciaSeg.push([[nodo.x + ux * (rBordo + .5), nodo.z + uz * (rBordo + .5)],
      [nodo.x + ux * (rBordo + 6.5), nodo.z + uz * (rBordo + 6.5)]]);
  }
  const marg71 = (nodo.id === 'j-med' || (nodo.id === 'r-nord' && ramo.stradaId === 'arco-med-2')) ? .42 : .52;
  const evitaGoccia = (x,z,tx,tz) => evita(x,z,tx,tz) || sagomaTocca70(x,z,tx,tz,gocciaSeg,6.0,1.275,marg71);
  const cercaCon = (fnEvita, rMin, sett) => {
    const rMax = raggioCordolo70(lato);
    for (let R = rMax; R >= rMin; R--) {
      let migliore;
      for (let k=1;k*.05<=sett;k++) {
        const theta = (ramo.angoloRamo+lato*k*.05+TAU)%TAU;
        const q = [nodo.x+rCorsia*Math.cos(theta),nodo.z+rCorsia*Math.sin(theta),Math.sin(theta),-Math.cos(theta)];
        const curve = new Map();
        let lunghezza = 0;
        for (const [i,p] of estremi.entries()) {
          try {
            const [a,b] = lato < 0 ? [p,q] : [q,p];
            const g = raccordo32(a,b,velocità,R,fnEvita,48);
            curve.set(corsie[i].id,g);
            lunghezza = Math.max(lunghezza,g.lunghezza);
          } catch {
            break;
          }
        }
        if (curve.size === corsie.length && (!migliore || lunghezza < migliore.lunghezza)) {
          migliore = {theta,curve,lunghezza};
        }
      }
      if (migliore) return migliore;
    }
    return null;
  };
  if (!estremi.some(p => evitaGoccia(...p))) {
    const sett71 = nodo.id === 'r-nord' && ramo.stradaId === 'arco-med-2' && lato < 0 ? 0.65 : settore;
    const pulita = cercaCon(evitaGoccia, 7, sett71);
    if (pulita) return pulita;
  }
  return cercaCon(evita, 4, settore);
  // --- citta-nuova-71 traiettoria-fuori-goccia fine ---
}

// --- citta-nuova-71 cordoli-puliti inizio ---
// Cerca il primo contatto tangente lungo il ciglio uscente dalla rotatoria,
// includendo sia i segmenti sia gli archi sui vertici di un braccio curvo.
function tangente70(nodo, ciglio, rAnello, lato, R, distMax = Infinity) {
  const target = rAnello + R;
  const segs = [];
  for (let i = 1; i < ciglio.length; i++) {
    const a = ciglio[i - 1], b = ciglio[i], l = dist(a, b);
    if (l < 1e-8) continue;
    const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    const nx = -lato * tz, nz = lato * tx;
    segs.push({ i, a, b, l, tx, tz, nx, nz });
  }
  const valuta = (centro, px, pz, tx, tz, nx, nz, segIdx, tSeg, u, l) => {
    if (dist([px, pz], [nodo.x, nodo.z]) > distMax) return null;
    const inizio = Math.atan2(pz - centro[1], px - centro[0]);
    const fine = Math.atan2(nodo.z - centro[1], nodo.x - centro[0]);
    const delta = ((fine - inizio + 3 * Math.PI) % TAU) - Math.PI;
    if (Math.sign(delta) !== -lato) return null;
    if (Math.abs(delta) < 0.02 || Math.abs(delta) > Math.PI * 0.85) return null;
    return { R, u, l, px, pz, tx, tz, nx, nz, centro, inizio, delta, segIdx, tSeg, errore: 0 };
  };
  for (let k = 0; k < segs.length; k++) {
    const s = segs[k];
    const x0 = s.a[0] + s.nx * R - nodo.x, z0 = s.a[1] + s.nz * R - nodo.z;
    const normale = x0 * s.nx + z0 * s.nz;
    const radice = target * target - normale * normale;
    if (radice >= 0) {
      const sq = Math.sqrt(radice), base = -(x0 * s.tx + z0 * s.tz);
      for (const u of [base - sq, base + sq]) {
        if (u < -1e-7 || u > s.l + 1e-7) continue;
        const uc = Math.max(0, Math.min(s.l, u));
        const px = s.a[0] + s.tx * uc, pz = s.a[1] + s.tz * uc;
        const cx = px + s.nx * R, cz = pz + s.nz * R;
        if ((cx - nodo.x) * s.tx + (cz - nodo.z) * s.tz <= 0) continue;
        const res = valuta([cx, cz], px, pz, s.tx, s.tz, s.nx, s.nz, s.i, uc / s.l, uc, s.l);
        if (res) return res;
      }
    }
    if (k + 1 < segs.length) {
      const next = segs[k + 1];
      const bx = s.b[0], bz = s.b[1], d = Math.hypot(bx - nodo.x, bz - nodo.z);
      if (d > 1e-6 && d < target + R && d > Math.abs(target - R)) {
        const a0 = Math.atan2(s.nz, s.nx), a1 = Math.atan2(next.nz, next.nx);
        const da = ((a1 - a0 + 3 * Math.PI) % TAU) - Math.PI;
        const cosAlpha = (d * d + R * R - target * target) / (2 * d * R);
        if (Math.abs(cosAlpha) <= 1) {
          const baseAng = Math.atan2(nodo.z - bz, nodo.x - bx), alpha = Math.acos(cosAlpha);
          for (const ang of [baseAng + alpha, baseAng - alpha]) {
            const rel = ((ang - a0 + 3 * Math.PI) % TAU) - Math.PI;
            const nelSettore = da >= 0 ? (rel >= -1e-6 && rel <= da + 1e-6) : (rel <= 1e-6 && rel >= da - 1e-6);
            if (!nelSettore) continue;
            const nx = Math.cos(ang), nz = Math.sin(ang);
            const res = valuta([bx + R * nx, bz + R * nz], bx, bz, lato * nz, -lato * nx, nx, nz, s.i, 1, s.l, s.l);
            if (res) return res;
          }
        }
      }
    }
  }
  return null;
}

export function cordolo70(nodo, ciglio, rAnello, lato, via = null, raggiPersonalizzati = null) {
  const centroAnello = [nodo.x, nodo.z], nominale = raggioCordolo70(lato);
  const raggi = raggiPersonalizzati || [0, -.5, -1, -1.5, -2, .5, 1, 1.5, 2, 2.5, 3]
    .map(d => nominale + d).filter(r => lato < 0 ? r >= 12 && r <= 15 : r >= 15 && r <= 20);
  let c = null;
  for (const R of raggi) {
    c = tangente70(nodo, ciglio, rAnello, lato, R, rAnello + R + 3.5);
    if (c) break;
  }
  if (!c) {
    for (const R of raggi) {
      c = tangente70(nodo, ciglio, rAnello, lato, R);
      if (c) break;
    }
  }
  if (!c) throw Error('Raccordo del cordolo non realizzabile a ' + nodo.id);
  const { R } = c;
  const arco = (scarto = 0, scartoFinale = scarto) => {
    const passi = Math.max(12, Math.ceil(Math.abs(c.delta) * c.R / .35));
    return Array.from({ length: passi + 1 }, (_, i) => {
      const t = i / passi, theta = c.inizio + c.delta * t;
      const r = R - scarto - (scartoFinale - scarto) * t * t * (3 - 2 * t);
      return [c.centro[0] + r * Math.cos(theta), c.centro[1] + r * Math.sin(theta)];
    });
  };
  const fascia = (scarto = 0, scartoFinale = scarto) => {
    const punti = arco(scarto, scartoFinale);
    // Il lato interno segue l'asse reale del braccio: nessuna corda taglia fuori sulle curve.
    if (via && via.length === ciglio.length && c.segIdx >= 1 && c.segIdx < via.length) {
      const k = c.segIdx;
      const viaTan = [
        via[k - 1][0] + (via[k][0] - via[k - 1][0]) * c.tSeg,
        via[k - 1][1] + (via[k][1] - via[k - 1][1]) * c.tSeg
      ];
      return [...via.slice(0, k), viaTan, ...punti];
    }
    const distanza = Math.max(0, Math.min(.4, c.l - c.u));
    const [x, z] = punti[0];
    return [centroAnello, [x + c.tx * distanza - c.nx * .003, z + c.tz * distanza - c.nz * .003], ...punti];
  };
  return { ...c, arco, fascia };
}

// Arrotonda gli spigoli concavi del marciapiede nelle valli fra bracci vicini di una rotatoria
// (lato erba, cross < 0): non invade mai l'asfalto e toglie i cambi di direzione > 25°.
export function arrotondaMarciapiedi71(loops, nodi) {
  const rotonde = (nodi || []).filter(n => n.tipo === 'rotonda').map(n => ({
    x: n.x, z: n.z, lim: (n.id === 'j-arco' ? n.raggio : n.mini35 ? n.raggio + 1 : n.raggio + 2) + 28
  }));
  if (!rotonde.length) return loops;
  const vicinoRotonda = (x, z) => rotonde.some(r => Math.hypot(x - r.x, z - r.z) <= r.lim);
  const cammina = (pts, idx, dir, distanza) => {
    const n = pts.length;
    let cur = pts[idx], rem = distanza, steps = 0;
    while (rem > 1e-6 && steps < n) {
      const nxtIdx = (idx + dir + n) % n;
      const nxt = pts[nxtIdx], l = dist(cur, nxt);
      if (l >= rem) {
        const u = rem / l;
        return { pt: [cur[0] + (nxt[0] - cur[0]) * u, cur[1] + (nxt[1] - cur[1]) * u], idx: nxtIdx, pasos: steps };
      }
      rem -= l; cur = nxt; idx = nxtIdx; steps++;
    }
    return { pt: cur, idx, pasos: steps };
  };
  return loops.map(loop => {
    let pts = loop.filter((p, i) => dist(p, loop[(i + loop.length - 1) % loop.length]) > 1e-4);
    if (pts.length < 4) return loop;
    for (let pass = 0; pass < 6; pass++) {
      const n = pts.length;
      const tagli = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        if (!vicinoRotonda(p[0], p[1])) continue;
        const prev = cammina(pts, i, -1, 1.0).pt;
        const next = cammina(pts, i, 1, 1.0).pt;
        const ux = p[0] - prev[0], uz = p[1] - prev[1], lu = Math.hypot(ux, uz);
        const vx = next[0] - p[0], vz = next[1] - p[1], lv = Math.hypot(vx, vz);
        if (lu < 0.05 || lv < 0.05) continue;
        const cross = (ux * vz - uz * vx) / (lu * lv);
        const dot = Math.max(-1, Math.min(1, (ux * vx + uz * vz) / (lu * lv)));
        const ang = Math.acos(dot);
        // Solo gli angoli concavi verso l'erba (cross < 0) oltre 14°.
        if (cross < 0 && ang > 14 * Math.PI / 180) {
          tagli.push({ i, ang });
        }
      }
      if (!tagli.length) break;
      // Sceglie i picchi locali più acuti per evitare sovrapposizioni fra due archi adiacenti.
      tagli.sort((a, b) => b.ang - a.ang);
      const attivi = [];
      for (const t of tagli) {
        if (!attivi.some(a => dist(pts[t.i], pts[a.i]) < 4.5)) attivi.push(t);
      }
      attivi.sort((a, b) => a.i - b.i);
      const out = [];
      const skip = new Set();
      const archi = new Map();
      for (const { i: ci, ang } of attivi) {
        const raggio = 3.0;
        const dTaglio = Math.min(4.2, Math.max(1.5, raggio * Math.tan(Math.min(ang, 2.3) / 2)));
        // Trova vertici prima e dopo entro dTaglio.
        let accB = 0, ib = ci, ptB = pts[ci];
        for (let k = 0; k < n; k++) {
          const prev = (ib - 1 + n) % n, l = dist(pts[ib], pts[prev]);
          if (accB + l >= dTaglio) {
            const u = (dTaglio - accB) / (l || 1);
            ptB = [pts[ib][0] + (pts[prev][0] - pts[ib][0]) * u, pts[ib][1] + (pts[prev][1] - pts[ib][1]) * u];
            break;
          }
          accB += l; ib = prev; skip.add(ib);
        }
        let accF = 0, ifw = ci, ptF = pts[ci];
        for (let k = 0; k < n; k++) {
          const nxt = (ifw + 1) % n, l = dist(pts[ifw], pts[nxt]);
          if (accF + l >= dTaglio) {
            const u = (dTaglio - accF) / (l || 1);
            ptF = [pts[ifw][0] + (pts[nxt][0] - pts[ifw][0]) * u, pts[ifw][1] + (pts[nxt][1] - pts[ifw][1]) * u];
            break;
          }
          accF += l; ifw = nxt; skip.add(ifw);
        }
        skip.add(ci);
        const passi = Math.max(6, Math.ceil((dist(ptB, pts[ci]) + dist(pts[ci], ptF)) / 0.4));
        const curva = [];
        for (let s = 0; s <= passi; s++) {
          const t = s / passi, om = 1 - t;
          curva.push([
            om * om * ptB[0] + 2 * om * t * pts[ci][0] + t * t * ptF[0],
            om * om * ptB[1] + 2 * om * t * pts[ci][1] + t * t * ptF[1]
          ]);
        }
        archi.set(ci, curva);
      }
      for (let i = 0; i < n; i++) {
        if (archi.has(i)) out.push(...archi.get(i));
        else if (!skip.has(i)) out.push(pts[i]);
      }
      pts = out.filter((p, idx) => dist(p, out[(idx + out.length - 1) % out.length]) > 1e-4);
    }
    return pts;
  });
}
// --- citta-nuova-71 cordoli-puliti fine ---
