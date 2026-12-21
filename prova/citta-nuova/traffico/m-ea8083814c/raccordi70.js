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

export function traiettorie70(nodo, ramo, rCorsia, lato, spigoli, rIsola, velocità, settore = 1.3) {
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
  // Mantiene il maggior raggio compatibile con la sagoma e con la lunghezza del braccio.
  const rMax = raggioCordolo70(lato);
  for (let R = rMax; R >= 4; R--) {
    let migliore;
    for (let k=1;k*.05<=settore;k++) {
      const theta = (ramo.angoloRamo+lato*k*.05+TAU)%TAU;
      const q = [nodo.x+rCorsia*Math.cos(theta),nodo.z+rCorsia*Math.sin(theta),Math.sin(theta),-Math.cos(theta)];
      const curve = new Map();
      let lunghezza = 0;
      for (const [i,p] of estremi.entries()) {
        try {
          const [a,b] = lato < 0 ? [p,q] : [q,p];
          const g = raccordo32(a,b,velocità,R,evita,48);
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
}

function tangente70(nodo, ciglio, rAnello, lato, R, prolunga = 0) {
  let migliore;
  for (let i = 1; i < ciglio.length; i++) {
    const a = ciglio[i - 1], b = ciglio[i], l = dist(a, b);
    if (l < 1e-8) continue;
    const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    const nx = -lato * tz, nz = lato * tx;
    // Il centro del raccordo sta sulla parallela esterna al ciglio e
    // sul cerchio di raggio rAnello + R attorno al centro della rotatoria.
    const x = a[0] + nx * R - nodo.x, z = a[1] + nz * R - nodo.z;
    const normale = x * nx + z * nz;
    const radice = (rAnello + R) ** 2 - normale ** 2;
    if (radice < 0) continue;
    const u = Math.sqrt(radice) - x * tx - z * tz;
    const errore = Math.max(0,-u,u-l);
    if (errore > prolunga+1e-8) continue;
    const centro = [a[0] + tx * u + nx * R, a[1] + tz * u + nz * R];
    const inizio = Math.atan2(-nz, -nx);
    const fine = Math.atan2(nodo.z - centro[1], nodo.x - centro[0]);
    const delta = ((fine - inizio + 3 * Math.PI) % TAU) - Math.PI;
    const c = { R, u, l, tx, tz, nx, nz, centro, inizio, delta, errore };
    if (errore < 1e-8) return c;
    if (!migliore || c.errore < migliore.errore) migliore = c;
  }
  return migliore;
}

export function cordolo70(nodo, ciglio, rAnello, lato) {
  const centroAnello = [nodo.x, nodo.z], nominale = raggioCordolo70(lato);
  // Se la tangente cade fra due segmenti di un braccio curvo, varia il
  // raggio dentro l'intervallo richiesto finché tocca un segmento reale.
  const raggi = [0,.25,-.25,.5,-.5,.75,-.75,1,-1,1.5,-1.5,2,-2,2.5,3]
    .map(d=>nominale+d).filter(r=>lato<0?r>=12&&r<=15:r>=15&&r<=20);
  let c;
  for (const R of raggi) {
    c = tangente70(nodo,ciglio,rAnello,lato,R);
    if (c) break;
  }
  // Il vertice del nastro può trovarsi proprio nel punto di contatto.
  // In quel caso chiude il raccordo il prolungamento del segmento adiacente.
  c ??= tangente70(nodo,ciglio,rAnello,lato,nominale,1.5);
  if (!c) throw Error('Raccordo del cordolo non realizzabile a ' + nodo.id);
  const { R } = c;
  const arco = (scarto = 0, scartoFinale = scarto) => {
    const passi = Math.max(8, Math.ceil(Math.abs(c.delta) * c.R / .48));
    return Array.from({ length: passi + 1 }, (_, i) => {
      const t = i / passi, theta = c.inizio + c.delta * t;
      const r = R-scarto-(scartoFinale-scarto)*t*t*(3-2*t);
      return [c.centro[0] + r * Math.cos(theta), c.centro[1] + r * Math.sin(theta)];
    });
  };
  const fascia = (scarto = 0, scartoFinale = scarto) => {
    const punti = arco(scarto,scartoFinale);
    // Il punto interno chiude la fascia dentro la carreggiata già presente.
    // Il punto successivo segue il ciglio oltre la tangente, anche sul braccio curvo.
    const distanza = Math.max(0, Math.min(.4, c.l - c.u));
    const [x, z] = punti[0];
    return [centroAnello, [x + c.tx * distanza - c.nx * .003, z + c.tz * distanza - c.nz * .003], ...punti];
  };
  return { ...c, arco, fascia };
}
