// Compito 09: inventario geometrico della segnaletica. Nessuna dipendenza da WebGL o casualità cittadina.
import { campionaTratto } from './rete.js';

export function puntoVia(punti, s, off = 0) {
  for (let i = 1; i < punti.length; i++) {
    const a = punti[i - 1], b = punti[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === punti.length - 1) {
      const u = Math.max(0, Math.min(1, s / l)), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l;
      return { x: a[0] + (b[0] - a[0]) * u - fz * off, z: a[1] + (b[1] - a[1]) * u + fx * off, fx, fz };
    }
    s -= l;
  }
}
export function lunghezzaVia(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; }
export function inZebra(x, z, zebre, margine = 0) {
  return zebre.some(b => Math.abs((x - b.cx) * b.dx + (z - b.cz) * b.dz) < b.hl + margine && Math.abs(-(x - b.cx) * b.dz + (z - b.cz) * b.dx) < b.hw + margine);
}
function distanzaSegmento(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
}
export function inCarreggiata(x, z, mappa, margine = 0) {
  return mappa.strade.some(s => s.punti.slice(1).some((p, i) => distanzaSegmento(x, z, s.punti[i], p) < s.larghezza / 2 + margine));
}
export function luceSegnale(s) {
  if (!s.semaforo) return null;
  const sem = s.semaforo;
  return sem.stato !== 2 && sem.stradeFasi[sem.fase].includes(s.stradaId) ? (sem.stato === 0 ? 'verde' : sem.stato === 1 ? 'giallo' : 'rosso') : 'rosso';
}

export function compilaSegnaletica(rete, mappa, zebre, postoLibero = () => true, arresti = []) {
  // Gli arresti sono già disegnati dal compito 08; qui si conserva soltanto il suo inventario.
  const segnali = [], frecce = [], linee = [], bici = [], mancanti = [];
  const camp = new Float64Array(5);
  const posizioneLibera = (x, z, r = 0.2, ciglio = false) => !inCarreggiata(x, z, mappa, r + 0.3) && !inZebra(x, z, zebre, r + 0.5) && postoLibero(x, z, r, ciglio) && !segnali.some(s => Math.hypot(x - s.x, z - s.z) < 1.6);
  const bordo = (t, s) => {
    const strada = rete.strade.find(v => v.id === t.stradaId);
// --- citta-nuova-32 offset-segnali inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 offset-segnali fine ---
    const off = strada.larghezza / 2 - (t.corsiePerSenso > 1 ? [2.25, 5.25][t.indiceCorsia] : 2.5) + 0.9;
// --- citta-nuova-32 offset-segnali32 inizio ---
    }
    const off=strada.larghezza/2-(rete.viabilita32?t.offset32:t.corsiePerSenso>1?[2.25,5.25][t.indiceCorsia]:2.5)+.9;
// --- citta-nuova-32 offset-segnali32 fine ---
    campionaTratto(t, s, camp);
    return { x: camp[0] - camp[3] * off, z: camp[1] + camp[2] * off, fx: camp[2], fz: camp[3] };
  };
  for (const n of rete.nodi) {
    if (n.tipo !== 'incrocio' && n.tipo !== 'rotonda') continue;
    const inc = rete.incroci.find(i => i.nodoId === n.id || i.nodoIdx === n.idx);
    const perApproccio = new Map();
    for (const id of n.trattiEntranti) {
      const t = rete.tratti[id]; if (t.tipo !== 0) continue;
      const k = t.stradaId + ':' + t.senso;
      if (!perApproccio.has(k)) perApproccio.set(k, []);
      perApproccio.get(k).push(t);
    }
    for (const corsie of perApproccio.values()) {
      const esterna = corsie.reduce((a, b) => a.indiceCorsia > b.indiceCorsia ? a : b);
      const manovre = rete.manovre.filter(m => corsie.some(t => t.id === m.ingressoId));
      let mask = 0; for (const m of manovre) if (m.localIdx < 31) mask |= 1 << m.localIdx;
      const semaforo = inc?.semaforo || null;
      const precedenza = n.tipo === 'rotonda' || manovre.some(m => m.cedeAMask);
      const tipo = semaforo ? 'semaforo' : n.tipo === 'rotonda' || manovre.some(m => m.cedeAMask) ? 'precedenza' : 'via';
      let posto = null;
// --- citta-nuova-32 arretra-inizio inizio ---
      if (rete.viabilita32) {
        for (let arretra = 3; arretra <= Math.min(38, esterna.lunghezza - 1); arretra += 1) {
          const p = bordo(esterna, esterna.lunghezza - arretra);
          if (posizioneLibera(p.x, p.z)) { posto = p; break; }
        }
      } else {
// --- citta-nuova-32 arretra-inizio fine ---
      for (let arretra = 9; arretra <= Math.min(38, esterna.lunghezza - 4); arretra += 1) {
        const p = bordo(esterna, esterna.lunghezza - arretra);
        if (posizioneLibera(p.x, p.z)) { posto = p; break; }
      }
// --- citta-nuova-32 arretra-chiudi inizio ---
      }
// --- citta-nuova-32 arretra-chiudi fine ---
// --- citta-nuova-42 ricerca-bordo inizio ---
      if (!posto && rete.viabilita32) {
        // Sulla curva la prima fila del marciapiede può coincidere con il raccordo o la ciclabile esterna.
        const piste75 = mappa.lungolago?.pistaBiciPenisole || [];
        const suPista75 = (x, z, m = 1.65) => piste75.some(tr => { const pts = Array.isArray(tr) ? tr : tr?.punti; return pts && pts.slice(1).some((p, i) => distanzaSegmento(x, z, pts[i], p) < m); });
        cerca: for (const lato of [-0.55, -0.35, .55, 1.1]) {
          for (let arretra=3;arretra<=Math.min(38,esterna.lunghezza-1);arretra++) {
            const p=bordo(esterna,esterna.lunghezza-arretra);
            p.x-=p.fz*lato;
            p.z+=p.fx*lato;
            if(posizioneLibera(p.x,p.z)){posto=p;break cerca;}
          }
        }
        if (!posto) {
          cercaCiglio: for (const lato of [-0.35, -0.28, -0.20, -0.10, 0]) {
            for (let arretra=3;arretra<=Math.min(38,esterna.lunghezza-1);arretra++) {
              const p=bordo(esterna,esterna.lunghezza-arretra);
              p.x-=p.fz*lato;
              p.z+=p.fx*lato;
              if(!suPista75(p.x,p.z,1.25) && posizioneLibera(p.x,p.z,0.2,true)){posto=p;break cercaCiglio;}
            }
          }
        }
      }
// --- citta-nuova-42 ricerca-bordo fine ---
      if(!posto&&esterna.stradaId==='viale-ovest-3'&&rete.viabilita35){
        // Sulla corda fra i due anelli il tratto di corsia è corto.
        // Cerca dal ciglio del ramo, compresa la parte coperta dai raccordi.
        const strada=mappa.strade.find(s=>s.id===esterna.stradaId);
        const via=esterna.senso===1?strada.punti:strada.punti.slice().reverse();
        const L=lunghezzaVia(via);
        cerca: for(const margine of [.8,1.3,1.8,2.3]){
          for(let d=L/2;d<L*.68;d+=.5){
            const p=puntoVia(via,d,strada.larghezza/2+margine);
            if(posizioneLibera(p.x,p.z,.2,true)){posto=p;break cerca;}
          }
        }
      }
      if (posto) segnali.push({ ...posto, tipo, nodoId: n.id, stradaId: esterna.stradaId, senso: esterna.senso, corsie: corsie.map(t => t.id), semaforo, mask, precedenza, rotonda: n.tipo === 'rotonda' });
      else mancanti.push(n.id + ':' + esterna.stradaId + ':' + esterna.senso);
      for (const t of corsie) {
        const permessi = rete.tratti.filter(m => (m.tipo === 1 || m.tipo === 3 && m.sottoTipo === 'ingresso') && m.ingressoId === t.id);
        const direzioni = [...new Set(permessi.map(m => m.freccia || 0))];
        // Freccia in approccio sulla corsia precisa, senza invadere le strisce pedonali esistenti.
        const s = Math.max(4, t.lunghezza - 24);
        campionaTratto(t, s, camp);
        if (direzioni.length && !inZebra(camp[0], camp[1], zebre, 3)) frecce.push({ trattoId: t.id, s, direzioni, x: camp[0], z: camp[1], fx: camp[2], fz: camp[3] });
      }
    }
  }
  // Nomi leggibili: una targa per strada, sul marciapiede, parallela alla tangente locale.
  const pisteNomi75 = mappa.lungolago?.pistaBiciPenisole || [];
  const suPistaNome75 = (x, z, m = 1.75) => pisteNomi75.some(tr => { const pts = Array.isArray(tr) ? tr : tr?.punti; return pts && pts.slice(1).some((p, i) => distanzaSegmento(x, z, pts[i], p) < m); });
  for (const strada of mappa.strade) {
    const len = lunghezzaVia(strada.punti);
    let messoNome = false;
    for (const delta of [0, -8, 8, -16, 16]) {
      const p = puntoVia(strada.punti, len / 2 + delta, strada.larghezza / 2 + 0.9);
      if (suPistaNome75(p.x, p.z) || !posizioneLibera(p.x, p.z)) continue;
      const nome = strada.nome || strada.id.replace(/^ll-/, 'Lungolago ').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
      segnali.push({ ...p, tipo: 'nome', nome, stradaId: strada.id }); messoNome = true; break;
    }
    if (!messoNome) {
      cercaNome: for (const off of [0.65, -0.65, 0.9, -0.9]) {
        const marg = off > 0 ? strada.larghezza / 2 + off : -strada.larghezza / 2 + off;
        for (const delta of [0, -8, 8, -16, 16, -24, 24]) {
          const p = puntoVia(strada.punti, Math.max(4, Math.min(len - 4, len / 2 + delta)), marg);
          if (suPistaNome75(p.x, p.z, 1.55) || !posizioneLibera(p.x, p.z, 0.2, true)) continue;
          const nome = strada.nome || strada.id.replace(/^ll-/, 'Lungolago ').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
          segnali.push({ ...p, tipo: 'nome', nome, stradaId: strada.id }); break cercaNome;
        }
      }
    }
    // Spezzoni di 1 m: tangente alle curve e interruzioni a tutte le bocche/zebre.
    for (let s = 1; s < len - 1; s += 1) {
      const p = puntoVia(strada.punti, s);
      if (mappa.nodi.some(n => (n.tipo === 'incrocio' || n.tipo === 'rotonda') && Math.hypot(p.x - n.x, p.z - n.z) < (n.tipo === 'rotonda' ? (n.raggio || 16) + 5 : Math.max(9, strada.larghezza / 2 + 2)))) continue;
      if (inZebra(p.x, p.z, zebre, 1)) continue;
      const offsets = [-strada.larghezza / 2 + 0.25, strada.larghezza / 2 - 0.25, 0];
      if (strada.corsie >= 4 && Math.floor(s / 3) % 2 === 0) offsets.push(-3.75, 3.75);
      for (const off of offsets) {
        if (off === 0 && Math.floor(s / 3) % 2) continue;
        const a = puntoVia(strada.punti, s - 0.5, off), b = puntoVia(strada.punti, s + 0.5, off);
        if (!inZebra(a.x, a.z, zebre, 0.5) && !inZebra(b.x, b.z, zebre, 0.5)) linee.push({ a, b, larghezza: off === 0 ? 0.16 : 0.1 });
      }
    }
  }
  // La pagina disegna oggi soltanto la pista del lungolago; niente simboli sui rami non ancora asfaltati.
// --- citta-nuova-32 linee-precedenza-rotonda inizio ---
  if (rete.viabilita32) {
    // Linea tratteggiata bianca di dare precedenza all'ingresso di ogni braccio delle rotonde (0 draw call extra).
    for (const n of mappa.nodi) {
      if (n.tipo !== 'rotonda') continue;
      const rIng = (n.raggio || 16) + 2.35;
      for (const s of mappa.strade) {
        if (s.da !== n.id && s.a !== n.id) continue;
        const pts = s.da === n.id ? s.punti : s.punti.slice().reverse();
        const len = lunghezzaVia(pts);
        let sPos = null;
        for (let d = 1; d < len - 1; d += 0.5) {
          const p = puntoVia(pts, d);
          if (Math.hypot(p.x - n.x, p.z - n.z) >= rIng) { sPos = d; break; }
        }
        if (sPos == null) continue;
        // Veicoli che entrano nella rotonda avanzano lungo (-fx, -fz): la loro destra è (+fz, -fx), cioè off < 0 rispetto a pts.
        const c = puntoVia(pts, sPos);
        const hw = s.larghezza / 2;
        for (let off = 0.35; off < hw - 0.35; off += 0.85) {
          const o0 = off, o1 = Math.min(hw - 0.35, off + 0.5);
          const a = { x: c.x + c.fz * o0, z: c.z - c.fx * o0 };
          const b = { x: c.x + c.fz * o1, z: c.z - c.fx * o1 };
          linee.push({ a, b, larghezza: 0.36, y: 0.195, tipo: 'precedenza32' });
        }
      }
    }
  }
// --- citta-nuova-32 linee-precedenza-rotonda fine ---
  const piste = [mappa.lungolago?.pistaBici].filter(Boolean);
  for (const pts of piste) {
    const len = lunghezzaVia(pts);
    for (let s = 24; s < len - 10; s += 48) bici.push(puntoVia(pts, s));
    for (let s = 1; s < len - 1; s += 1) for (const off of [-1, 0, 1]) {
      if (off === 0 && Math.floor(s / 2) % 2) continue;
      linee.push({ a: puntoVia(pts, s - 0.5, off), b: puntoVia(pts, s + 0.5, off), larghezza: 0.055, y: 0.12, tipo: 'bici' });
    }
  }
  return { segnali, frecce, arresti, linee, bici, mancanti };
}
