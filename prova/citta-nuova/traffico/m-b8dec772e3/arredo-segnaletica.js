import { geometriaSegni69 } from './segnaletica69.js';
import { inZebra } from './segnaletica.js';
import { distanza32 } from './viabilita32.js';

// Stesso lato e stesso verso del braccio; un nome vale in entrambi i sensi.
export function stessoBraccio(a, b) {
  if (!a.stradaId || a.stradaId !== b.stradaId || (a.y51 != null) !== (b.y51 != null)) return false;
  const verso = a.fx * b.fx + a.fz * b.fz;
  return (a.tipo === 'nome' || b.tipo === 'nome' ? Math.abs(verso) : verso) > .7;
}

// --- citta-nuova-72 posa dei cartelli inizio ---
function termina72(passi) {
  let passo;
  do { passo = passi.next(); } while (!passo.done);
  return passo.value;
}

export function preparaPali(...argomenti) {
  return termina72(passiPali72(...argomenti));
}
function* passiPali72(piano, linea, { viabilita, postoLibero = () => true, zebre = [], memoria102 = null } = {}) {
  const distanza = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const ordine = { fermata: 0, semaforo: 1, precedenza: 2, freccia: 3, attraversamento51: 4, divieto51: 4, preavviso51: 4, nome: 5 };
  const manovre = new Map();
  for (const t of viabilita?.rete.tratti || []) {
    if (t.tipo !== 1) continue;
    if (!manovre.has(t.ingressoId)) manovre.set(t.ingressoId, new Set());
    manovre.get(t.ingressoId).add(t.tipoSvolta === 'inversione' ? null : t.freccia || 0);
  }
  const segnali = piano.segnali.flatMap(s => {
    const direzioni = new Set((s.corsie || []).flatMap(id => [...(manovre.get(id) || [null])]));
    const [direzione] = direzioni;
    const freccia = !s.rotonda && direzioni.size === 1 && direzione != null ?
      { ...s, tipo: 'freccia', direzione } : null;
    if (s.tipo !== 'via') return freccia ? [s, freccia] : [s];
    if (freccia) return [freccia];
    const nome = piano.segnali.find(v => v.tipo === 'nome' && v.stradaId === s.stradaId)?.nome ||
      s.stradaId.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
    return [{ ...s, tipo: 'nome', nome }];
  });
  for (const f of linea.fermate) {
    segnali.push({ ...f, x: f.x + f.fx * 3, z: f.z + f.fz * 3, tipo: 'fermata',
      stradaId: viabilita?.rete.tratti[f.trattoId]?.stradaId });
  }
  segnali.sort((a, b) => ordine[a.tipo] - ordine[b.tipo]);
  const gruppi = [];
  for (const s of segnali) {
    const vicini = gruppi.filter(g => g.some(v => stessoBraccio(v, s) && distanza(v, s) < 6));
    if (!vicini.length) gruppi.push([s]);
    else {
      vicini[0].push(s);
      for (const g of vicini.slice(1)) {
        vicini[0].push(...g);
        gruppi.splice(gruppi.indexOf(g), 1);
      }
    }
  }
  // Si posano prima i pali vincolati ai portali e alle pensiline, poi quelli sui bracci.
  gruppi.sort((a, b) => Number(b[0].y51 != null) - Number(a[0].y51 != null));
  const pali = [];
  // Basta il ciglio più vicino: la seconda prova escludeva ogni ciglio sotto 50 cm.
  const celle = new Map(), lato = 4, fascia = .75;
  for (const anello of viabilita?.bordo || []) {
    for (let i = 0, j = anello.length - 1; i < anello.length; j = i++) {
      const a = anello[j], b = anello[i], segmento = [a,b];
      for (let x = Math.floor((Math.min(a[0],b[0])-fascia)/lato); x <= Math.floor((Math.max(a[0],b[0])+fascia)/lato); x++) {
        for (let z = Math.floor((Math.min(a[1],b[1])-fascia)/lato); z <= Math.floor((Math.max(a[1],b[1])+fascia)/lato); z++) {
          const chiave = x + "," + z;
          if (!celle.has(chiave)) celle.set(chiave, []);
          celle.get(chiave).push(segmento);
        }
      }
    }
  }
  const aDistanzaDalCiglio = (x,z) => {
    let minima = Infinity;
    for (const s of celle.get(Math.floor(x/lato) + "," + Math.floor(z/lato)) || []) {
      minima = Math.min(minima, distanza32(x,z,s));
    }
    return minima >= .5 && minima <= fascia;
  };
// --- citta-nuova-73 pali-cono-zebra inizio ---
  const celleArchi73 = new Map(), rCono73 = .85;
  for (const b of viabilita?.bocche || []) {
    const arco = b.arco?.length > 4 ? b.arco.slice(2, -2) : b.arco;
    if (!arco || arco.length < 2) continue;
    for (let i = 1; i < arco.length; i++) {
      const a = arco[i - 1], c = arco[i], seg = [a, c];
      for (let x = Math.floor((Math.min(a[0], c[0]) - rCono73) / lato); x <= Math.floor((Math.max(a[0], c[0]) + rCono73) / lato); x++) {
        for (let z = Math.floor((Math.min(a[1], c[1]) - rCono73) / lato); z <= Math.floor((Math.max(a[1], c[1]) + rCono73) / lato); z++) {
          const chiave = x + "," + z;
          if (!celleArchi73.has(chiave)) celleArchi73.set(chiave, []);
          celleArchi73.get(chiave).push(seg);
        }
      }
    }
  }
  const inConoSvolta73 = (x, z) => {
    for (const s of celleArchi73.get(Math.floor(x / lato) + "," + Math.floor(z / lato)) || []) {
      if (distanza32(x, z, s) < rCono73) return true;
    }
    return false;
  };
  const zebreVicine73 = ref => {
    const cands = zebre.filter(zb => {
      if (Math.hypot(zb.cx - ref.x, zb.cz - ref.z) > 12) return false;
      const tx = zb.tx ?? zb.dx ?? 1, tz = zb.tz ?? zb.dz ?? 0;
      if (Math.abs(tx * ref.fx + tz * ref.fz) <= .7) return false;
      return (ref.x - zb.cx) * ref.fx + (ref.z - zb.cz) * ref.fz <= 2;
    });
    if (!cands.length) return [];
    cands.sort((a, b) => Math.hypot(a.cx - ref.x, a.cz - ref.z) - Math.hypot(b.cx - ref.x, b.cz - ref.z));
    return [cands[0]];
  };
  const passi = Array.from({ length: 24 }, (_, i) => (i + 1) * .5);
  const traversi = [0, ...Array.from({ length: 14 }, (_, i) => [-(i + 1) * .15, (i + 1) * .15]).flat()];
  for (const supporti of gruppi) {
    yield;
    const [s] = supporti;
    let posto = s;
    // 102: i posti trovati si leggono dalla scena preparata (5 numeri per ricerca); se il palo non coincide si ricerca.
    const trovaPosto = (ref, paliEsistenti, lista) => {
      const d = memoria102?.dati, k = memoria102 ? memoria102.i++ * 5 : 0;
      if (d && k + 4 < d.length && Math.abs(d[k] - ref.x) < 1e-6 && Math.abs(d[k + 1] - ref.z) < 1e-6)
        return d[k + 2] ? { ...ref, x: d[k + 3], z: d[k + 4] } : null;
      const r = cercaPosto(ref, paliEsistenti, lista);
      memoria102?.nuovi.push(ref.x, ref.z, r ? 1 : 0, r ? r.x : 0, r ? r.z : 0);
      return r;
    };
    const cercaPosto = (ref, paliEsistenti, lista = [ref]) => {
      const libero = (x, z) => paliEsistenti.every(p => !stessoBraccio(p, ref) || distanza(p, { x, z }) >= 6) &&
        !inZebra(x, z, zebre, .1) && postoLibero(x, z, .14);
      const vuolePedoni = lista.some(v => v.tipo === 'attraversamento51');
      const vuoleFuoriCono = vuolePedoni || lista.some(v => v.tipo === 'precedenza');
      const zbRef = vuolePedoni ? zebreVicine73(ref) : [];
      const arretrato = (x, z) => !zbRef.length || zbRef.every(zb => {
        const bordo = zb.tx != null ? (zb.hl || 1.5) + .35 : Math.max(1.85, (zb.hl || 2) - .15);
        return (x - zb.cx) * ref.fx + (z - zb.cz) * ref.fz <= -bordo;
      });
      const modi = vuoleFuoriCono
        ? [[true, true, vuolePedoni], [true, false, vuolePedoni], [true, false, false], [false, false, false]]
        : [[true, false, false], [false, false, false]];
      // Il contorno unito coincide con il ciglio visibile, anche sui raccordi dei nodi.
      for (const [vicino, fuoriCono, primaZebra] of modi) {
        for (const u of [0, ...passi.map(d => -d), ...passi]) for (const v of traversi) {
          const x = ref.x + ref.fx * u - ref.fz * v, z = ref.z + ref.fz * u + ref.fx * v;
          if (!libero(x, z)) continue;
          if (vicino && !aDistanzaDalCiglio(x, z)) continue;
          if (primaZebra && !arretrato(x, z)) continue;
          if (fuoriCono && inConoSvolta73(x, z)) continue;
          return { ...ref, x, z };
        }
      }
      return null;
    };
    if (viabilita && s.y51 == null) {
      const trovato = trovaPosto(s, pali, supporti);
      if (trovato) posto = trovato;
    }
    const basePalo = { ...posto, supporti, base: s.y51 ?? (s.tipo === 'fermata' ? .18 : .119), fine: 0 };
    // Separa attraversamento51 su un palo dedicato vicino alle strisce solo se resta a >= 6 m dagli altri pali dello stesso braccio.
    const pedoni = viabilita && s.y51 == null && supporti.length > 1
      ? supporti.filter(x => x.tipo === 'attraversamento51') : [];
    if (pedoni.length) {
      const pRef = pedoni[0];
      const postoPedoni = trovaPosto(pRef, [...pali, basePalo], pedoni);
      if (postoPedoni) {
        basePalo.supporti = supporti.filter(x => x.tipo !== 'attraversamento51');
        pali.push(basePalo);
        pali.push({ ...postoPedoni, supporti: pedoni, base: pRef.y51 ?? .119, fine: 0 });
        continue;
      }
    }
    pali.push(basePalo);
  }
// --- citta-nuova-73 pali-cono-zebra fine ---
  return pali;
}

// Compito 09: geometrie della segnaletica e delle fermate, raccolte per materiale.
export function disegnaSegnaletica(...argomenti) {
  return termina72(passiArredo72(...argomenti));
}
export function* passiArredo72(C, merge, piano, linea, parent, informazioni, stalliSeparati, opzioni) {
// --- citta-nuova-72 posa dei cartelli fine ---
  const g = new C.Group(); g.name = 'Città nuova · segnaletica e Linea 1'; parent.add(g);
  const opache = [], terra = [], vetri = [], targhe = [], luci = [], ostacoli = [], col = new C.Color();
  const posa = new C.Object3D(), cartelli = [], pali = yield* passiPali72(piano, linea, opzioni);
  function aggiungi(geo, lista, colore, x, y, z, ry = 0) {
    let b = geo.index ? geo.toNonIndexed() : geo;
    if (b !== geo) geo.dispose();
    b.rotateY(ry); b.translate(x, y, z); b.deleteAttribute('uv');
    const a = new Float32Array(b.attributes.position.count * 3); col.set(colore);
    for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; }
    b.setAttribute('color', new C.BufferAttribute(a, 3)); lista.push(b);
  }
  const box = (x, y, z, w, h, d, colore, ry = 0, lista = opache) => aggiungi(new C.BoxGeometry(w, h, d), lista, colore, x, y, z, ry);
  const tubo = (x, y, z, h, r = 0.055, ostacolo = true) => { aggiungi(new C.CylinderGeometry(r, r, h, 8), opache, '#77828b', x, y, z); if(ostacolo)ostacoli.push({ x, z, r, top: y + h / 2 }); };
  const tratto = (a, b, w, colore = '#f5f1de', lista = terra, y = 0.19) => {
// --- citta-nuova-35 bianco inizio ---
    if(piano.segni35&&lista===terra&&colore!=='#f4c430')colore='#ffffff';
// --- citta-nuova-35 bianco fine ---
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = Math.hypot(b.x - a.x, b.z - a.z), ry = Math.atan2(b.x - a.x, b.z - a.z);
    if (lista === terra) {
      const geo = new C.PlaneGeometry(w, l); geo.rotateX(-Math.PI / 2);
      aggiungi(geo, lista, colore, x, y, z, ry);
    } else box(x, y, z, w, 0.18, l, colore, ry, lista);
  };
  if (piano.vernice69) {
    aggiungi(geometriaSegni69(C,piano.vernice69.segni),terra,'#ffffff',0,0,0);
  } else {
    for (const l of piano.linee) {
      if (l.curva49c) {
        const geo = new C.BufferGeometry();
        geo.setAttribute('position', new C.Float32BufferAttribute(l.punti35.flatMap(([x,z]) => [x,l.y,z]), 3));
        const indici=[];
        for(let i=2;i<l.punti35.length;i++)indici.push(0,i,i-1);
        geo.setIndex(indici);
        geo.computeVertexNormals();
        aggiungi(geo, terra, '#ffffff', 0, 0, 0);
      } else tratto(l.a, l.b, l.larghezza, l.tipo === "bici" ? "#fff4c8" : "#f5f1de", terra, l.y || 0.19);
    }
// --- citta-nuova-35 triangoli inizio ---
    for(const t of piano.triangoli35||[]){const geo=new C.BufferGeometry();geo.setAttribute('position',new C.Float32BufferAttribute(t.punti.flatMap(p=>[p[0],.207,p[1]]),3));geo.setIndex([0,2,1]);geo.computeVertexNormals();aggiungi(geo,terra,'#ffffff',0,0,0);}
// --- citta-nuova-35 triangoli fine ---
  }
  // Le frecce dei piani precedenti conservano la loro geometria.
  function simbolo(p, dx, dz) { return { x: p.x + p.fx * dx - p.fz * dz, z: p.z + p.fz * dx + p.fx * dz }; }
  for (const f of piano.vernice69 ? [] : piano.frecce) for (const dir of f.direzioni) {
    const laterale = (f.direzioni.indexOf(dir) - (f.direzioni.length - 1) / 2) * 0.65;
    const a = simbolo(f, -1.5, laterale), b = simbolo(f, dir ? 0.1 : 1.1, laterale), c = simbolo(f, dir ? 0.5 : 1.5, laterale + dir * 0.5);
    tratto(a, b, 0.16); tratto(b, c, 0.16);
    const v = dir ? { fx: -f.fz * dir, fz: f.fx * dir } : f;
    const p = { ...c, fx: v.fx, fz: v.fz };
    tratto(c, simbolo(p, -0.6, -0.4), 0.18); tratto(c, simbolo(p, -0.6, 0.4), 0.18);
  }
  for (const p of piano.bici) {
    yield;
    for (const off of [-0.65, 0.65]) {
      const c = simbolo(p, off, 0);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
        tratto({ x: c.x + Math.cos(a) * 0.32, z: c.z + Math.sin(a) * 0.32 }, { x: c.x + Math.cos(b) * 0.32, z: c.z + Math.sin(b) * 0.32 }, 0.055, '#fff4c8', terra, 0.12);
      }
    }
    tratto(simbolo(p, -0.65, 0), simbolo(p, 0, 0.45), 0.065, '#fff4c8', terra, 0.12);
    tratto(simbolo(p, 0, 0.45), simbolo(p, 0.65, 0), 0.065, '#fff4c8', terra, 0.12);
    tratto(simbolo(p, 0.65, 0), simbolo(p, -0.65, 0), 0.065, '#fff4c8', terra, 0.12);
  }
  const rPalo = .055, spessore = .03, distanzaFaccia = .095, gapVerticale = .08;
  const perPalo = new Map();
  let tile = 0;
  for (const palo of pali) {
    const segnali = palo.supporti.flatMap(s => {
      if (s.tipo === 'semaforo') return s.precedenza ? [{ ...s, tipo: 'precedenza' }] : [];
      if (s.tipo === 'precedenza' && s.rotonda) return [s, { ...s, tipo: 'rotonda' }];
      if (s.tipo === 'fermata' && informazioni) return [];
      return [s];
    });
    const ordine = ['precedenza', 'rotonda', 'freccia', 'attraversamento51', 'divieto51', 'preavviso51', 'fermata', 'nome'];
    segnali.sort((a, b) => ordine.indexOf(a.tipo) - ordine.indexOf(b.tipo));
    const nomi = new Set();
    const tabelle = segnali.filter(s => {
      if (s.tipo !== 'nome') return true;
      if (nomi.has(s.nome)) return false;
      nomi.add(s.nome);
      return true;
    });
    perPalo.set(palo, tabelle.map(s => ({ s, i: tile++ })));
  }

  // Un solo atlante frontale, senza filtraggio fra celle. I retri stanno nel lotto opaco.
  const tela = document.createElement('canvas'), colonne = 12;
  tela.width = colonne * 256;
  tela.height = Math.max(1, Math.ceil(tile / colonne)) * 128;
  const ctx = tela.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function freccia(x, y, angolo, l, w) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angolo);
    ctx.beginPath();
    for (const [u, v] of [[0, 0], [-.38, -.58], [-.38, -.21], [-1, -.21], [-1, .21], [-.38, .21], [-.38, .58]]) {
      ctx.lineTo(u * l, v * w);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function misura(testo) {
    const m = ctx.measureText(testo);
    return Math.max(m.width, (m.actualBoundingBoxLeft ?? 0) + (m.actualBoundingBoxRight ?? 0));
  }
  function targa(s, palo, i, sotto) {
    const tipo = s.tipo;
    const triangolo = tipo === 'precedenza', disco = tipo === 'rotonda' || tipo === 'freccia';
    const nomeVia = tipo === 'nome';
    const testo = s.nome || '';
    ctx.font = 'bold 30px sans-serif';
    const w = triangolo ? .8 : tipo === 'rotonda' ? .66 : disco ? .6 :
      nomeVia ? Math.max(.75, Math.min(.85, (misura(testo) + 28) * .20 / 64)) : tipo === 'attraversamento51' ? .57 : .67;
    const h = triangolo ? w * Math.sqrt(3) / 2 : disco ? w : nomeVia ? .20 :
      tipo === 'attraversamento51' ? .56 : tipo === 'fermata' ? .42 : .28;
    const spessoreTab = nomeVia ? .035 : spessore;
    const scala = Math.min(252 / w, 124 / h), tw = w * scala, th = h * scala;
    const u = i % colonne * 256 + 128, v = Math.floor(i / colonne) * 128 + 64;
    const colore = triangolo ? '#c9232d' : disco || tipo === 'attraversamento51' ? '#175c9f' :
      tipo === 'divieto51' ? '#b5262e' : '#17496e';
    ctx.fillStyle = colore;
    ctx.fillRect(u - 128, v - 64, 256, 128);
    ctx.fillStyle = '#fff';
    let testoLargo = 0;
    const scrivi = (riga, y, dim) => {
      ctx.font = 'bold ' + dim + 'px sans-serif';
      const limite = tw * .87;
      const larghezza = misura(riga);
      if (larghezza > limite) ctx.font = 'bold ' + Math.max(1, Math.floor(dim * limite / larghezza)) + 'px sans-serif';
      const effettiva = Math.min(limite, misura(riga));
      ctx.fillText(riga, u, y, limite);
      testoLargo = Math.max(testoLargo, effettiva / scala);
    };

    if (triangolo) {
      ctx.beginPath();
      ctx.moveTo(u - tw * .36, v - th * .39);
      ctx.lineTo(u + tw * .36, v - th * .39);
      ctx.lineTo(u, v + th * .33);
      ctx.closePath();
      ctx.fill();
    } else if (tipo === 'rotonda') {
      const r = tw * .28;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = tw * .061;
      for (let k = 0; k < 3; k++) {
        const a = -k * Math.PI * 2 / 3, b = a - .97;
        ctx.beginPath();
        ctx.arc(u, v, r, a, b, true);
        ctx.stroke();
        freccia(u + r * Math.cos(b), v + r * Math.sin(b), b - Math.PI / 2, tw * .15, tw * .18);
      }
    } else if (disco) {
      const dx = Math.sign(s.direzione || 0);
      freccia(u + dx * tw * .28, v - (dx ? 0 : tw * .28), dx ? (dx > 0 ? 0 : Math.PI) : -Math.PI / 2, tw * .56, tw * .31);
    } else if (tipo === 'attraversamento51') {
      ctx.beginPath();
      ctx.moveTo(u, v - th * .42);
      ctx.lineTo(u + tw * .35, v + th * .22);
      ctx.lineTo(u - tw * .35, v + th * .22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ctx.strokeStyle = '#173345';
      ctx.beginPath();
      ctx.arc(u + tw * .035, v - th * .21, th * .048, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = th * .035;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(u + tw * .02, v - th * .13);
      ctx.lineTo(u - tw * .02, v + th * .01);
      ctx.lineTo(u - tw * .11, v + th * .14);
      ctx.moveTo(u - tw * .02, v + th * .01);
      ctx.lineTo(u + tw * .08, v + th * .14);
      ctx.moveTo(u - tw * .1, v - th * .03);
      ctx.lineTo(u + tw * .01, v - th * .11);
      ctx.lineTo(u + tw * .1, v - th * .02);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      scrivi(testo, v + th * .35, 19);
    } else if (tipo === 'fermata') {
      scrivi('BUS · LINEA 1', v - th * .22, 24);
      scrivi(testo, v + th * .19, 26);
    } else {
      scrivi(testo, v, Math.floor(th * (nomeVia ? .52 : .30)));
    }

    const punti = triangolo ? [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] :
      disco ? Array.from({ length: 20 }, (_, k) => {
        const a = k * Math.PI / 10;
        return [Math.cos(a) * w / 2, Math.sin(a) * h / 2];
      }) : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const forma = new C.Shape(punti.map(([x, y]) => new C.Vector2(x, y)));
    const geo = new C.ShapeGeometry(forma);
    const retro = geo.clone();
    retro.rotateY(Math.PI);
    const ry = nomeVia ? Math.atan2(s.fz, -s.fx) : Math.atan2(-s.fx, -s.fz);
    const nx = Math.sin(ry), nz = Math.cos(ry), y = sotto + h / 2;
    // Il nome sporge a bandiera, con l'attacco vicino all'estremità interna.
    const braccio = nomeVia ? Math.min(.35, w / 2 - .09) : 0;
    const x = palo.x + nx * (distanzaFaccia - spessoreTab / 2) + nz * braccio;
    const z = palo.z + nz * (distanzaFaccia - spessoreTab / 2) - nx * braccio;
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, (u + pos.getX(k) * scala) / tela.width, 1 - (v - pos.getY(k) * scala) / tela.height);
    }
    if (nomeVia) {
      // Targa nome via bifacciale: usa la stessa cella dell'atlante su entrambi i lati, senza DoubleSide.
      const retroUV = retro.attributes.uv, retroPos = retro.attributes.position;
      for (let k = 0; k < retroUV.count; k++) {
        retroUV.setXY(k, (u - retroPos.getX(k) * scala) / tela.width, 1 - (v - retroPos.getY(k) * scala) / tela.height);
      }
      retro.rotateY(ry);
      retro.translate(x - nx * spessoreTab / 2, y, z - nz * spessoreTab / 2);
      targhe.push(retro);
    } else {
      aggiungi(retro, opache, '#a9b0b3', x - nx * spessoreTab / 2, y, z - nz * spessoreTab / 2, ry);
    }
    geo.rotateY(ry);
    geo.translate(x + nx * spessoreTab / 2, y, z + nz * spessoreTab / 2);
    targhe.push(geo);
    const lati = [];
    for (let k = 0; k < punti.length; k++) {
      const [ax, ay] = punti[k], [bx, by] = punti[(k + 1) % punti.length], n = spessoreTab / 2;
      lati.push(ax, ay, -n, bx, by, -n, bx, by, n, ax, ay, -n, bx, by, n, ax, ay, n);
    }
    const bordo = new C.BufferGeometry();
    bordo.setAttribute('position', new C.Float32BufferAttribute(lati, 3));
    bordo.computeVertexNormals();
    aggiungi(bordo, opache, colore, x, y, z, ry);
    for (const dy of [-.23, .23]) {
      box(palo.x + nx * .048, y + h * dy, palo.z + nz * .048, .05, .05, .05, '#404952', ry);
    }
    cartelli.push({ palo, tipo, x, y, z, ry, w, h, spessore: spessoreTab, testoLargo });
    return h;
  }
  for (const palo of pali) {
    yield;
    const segnale = palo.supporti.find(s => s.tipo === 'semaforo');
    const fermata = palo.supporti.some(s => s.tipo === 'fermata') && informazioni;
    let sotto = palo.base + 2.22;
    const sulPalo = perPalo.get(palo);
    // Sul palo della fermata le altre indicazioni partono sopra il cartello giallo.
    if (fermata) sotto += .94;
    // Dal basso verso l'alto, prima gli avvisi e poi il segnale principale.
    for (const { s, i } of sulPalo.filter(v => v.s.tipo !== 'nome').reverse()) {
      sotto += targa(s, palo, i, sotto) + gapVerticale;
    }
    if (segnale) {
      palo.lanterna = sotto - .02 + .625;
      if (!opzioni?.semaforiEsterni) {
        const ry = Math.atan2(-segnale.fx, -segnale.fz);
        box(palo.x, palo.lanterna, palo.z, .36, 1.15, .26, '#1c242a', ry);
        for (let i = 0; i < 3; i++) {
          luci.push({ segnale, lente: i, x: palo.x - segnale.fx * .15, y: palo.lanterna + .35 - i * .34, z: palo.z - segnale.fz * .15, ry });
        }
      }
      sotto += 1.35;
    }
    for (const { s, i } of sulPalo.filter(v => v.s.tipo === 'nome')) sotto += targa(s, palo, i, sotto) + gapVerticale;
    palo.fine = sotto - gapVerticale + .04;
    if (fermata) {
      // Il palo finisce nel collare sotto il display; il collo regge la targa.
      // Il sostegno degli altri segnali, se presenti, riparte sopra la targa.
      const fine = palo.base + 1.48, davanti = Math.atan2(palo.fz, -palo.fx);
      tubo(palo.x, (palo.base + fine) / 2, palo.z, fine - palo.base);
      if (sulPalo.length || segnale) {
        const base = palo.base + 3.04;
        tubo(palo.x, (base + palo.fine) / 2, palo.z, palo.fine - base, rPalo, false);
      }
      palo.tratti = [[palo.base, fine]];
      if (sulPalo.length || segnale) palo.tratti.push([palo.base + 3.04, palo.fine]);
      box(palo.x, fine + .015, palo.z, .11, .05, .16, '#2c323a', davanti);
      box(palo.x, palo.base + 2.06, palo.z, .07, .36, .12, '#2c323a', davanti);
    } else if (!segnale || !opzioni?.semaforiEsterni) {
      tubo(palo.x, (palo.base + palo.fine) / 2, palo.z, palo.fine - palo.base, rPalo, palo.y51 == null);
    } else ostacoli.push({ x: palo.x, z: palo.z, r: rPalo, top: palo.fine });
  }
  let contatto = null;
  for (const f of linea.fermate) {
    yield;
    const ry = Math.atan2(-f.fz, f.fx);
    const p = (u, v) => simbolo(f, u, v);
    const base = p(0, 0); box(base.x, 0.14, base.z, 7, 0.08, 1.7, '#c7c5bd', ry);
    for (const u of [-2.7, 2.7]) { const a = p(u, 0.55); tubo(a.x, 1.48, a.z, 2.6, 0.065); }
    box(f.x, 2.82, f.z, 6, 0.13, 1.5, '#637782', ry);
    const back = p(0, 0.6); box(back.x, 1.65, back.z, 5.3, 1.8, 0.06, '#b7d9e0', ry, vetri);
    const sedile = p(-0.7, 0.4); box(sedile.x, 0.65, sedile.z, 2.6, 0.12, 0.45, '#b18b60', ry);
// --- citta-nuova-33 segnaletica-bus-terra inizio ---
// --- citta-nuova-42 stalli-bus-apri inizio ---
    if (!stalliSeparati) {
// --- citta-nuova-42 stalli-bus-apri fine ---
    // Segnaletica a terra "BUS" gialla e delimitazione stallo sulla corsia del bus (0 draw call extra: unita in terra).
    const bp = (u, v) => ({ x: f.bx + f.fx * u - f.fz * v, z: f.bz + f.fz * u + f.fx * v });
    const giallo = '#f4c430';
    for (let u = -6.0; u < 6.0; u += 1.6) {
      tratto(bp(u, -1.35), bp(Math.min(6.0, u + 0.95), -1.35), 0.14, giallo, terra, 0.193);
      tratto(bp(u, 1.35), bp(Math.min(6.0, u + 0.95), 1.35), 0.14, giallo, terra, 0.193);
    }
    tratto(bp(-6.0, -1.35), bp(-6.0, 1.35), 0.14, giallo, terra, 0.193);
    tratto(bp(6.0, -1.35), bp(6.0, 1.35), 0.14, giallo, terra, 0.193);
    // Lettere "BUS" (alte 1,4 m, larghe ~0,9 m ciascuna, leggibili lungo la corsia)
    const segB = [
      [[-2.2, -0.65], [-2.2, 0.65]], [[-2.2, -0.65], [-1.45, -0.65]], [[-2.2, 0], [-1.5, 0]], [[-2.2, 0.65], [-1.45, 0.65]],
      [[-1.45, -0.65], [-1.45, -0.05]], [[-1.45, 0.05], [-1.45, 0.65]],
      [[-0.45, -0.65], [-0.45, 0.65]], [[0.45, -0.65], [0.45, 0.65]], [[-0.45, 0.65], [0.45, 0.65]],
      [[2.2, -0.65], [1.45, -0.65]], [[1.45, -0.65], [1.45, 0]], [[1.45, 0], [2.2, 0]], [[2.2, 0], [2.2, 0.65]], [[2.2, 0.65], [1.45, 0.65]]
    ];
    for (const [aL, bL] of segB) tratto(bp(aL[0], aL[1]), bp(bL[0], bL[1]), 0.18, giallo, terra, 0.194);
// --- citta-nuova-42 stalli-bus-chiudi inizio ---
    }
// --- citta-nuova-42 stalli-bus-chiudi fine ---
// --- citta-nuova-33 segnaletica-bus-terra fine ---
    if (f.ricarica) {
      // Colonna e armadio sul marciapiede; soltanto la traversa alta arriva sopra la corsia del bus.
      const a = p(-2.4, 0.5); tubo(a.x, 2.9, a.z, 5.5, 0.14);
      tratto(a, { x: f.bx, z: f.bz }, 0.18, '#dbe0df', opache, 5.5);
      box(a.x, 0.8, a.z, 0.7, 1.2, 0.7, '#9ca9ad', ry);
      contatto = new C.Mesh(new C.BoxGeometry(1.4, 0.12, 0.75), new C.MeshLambertMaterial({ color: '#b73432' }));
      contatto.position.set(f.bx, 5.2, f.bz); contatto.rotation.y = ry; contatto.name = '09: contatto ricarica'; g.add(contatto);
    }
  }
  function unisci(lista, mat, nome) {
    if (!lista.length) return null;
    const geo = merge(lista, false), m = new C.Mesh(geo, mat); m.name = '09: ' + nome; g.add(m); lista.forEach(p => p.dispose()); return m;
  }
// --- citta-nuova-36 informazioni-montaggio inizio ---
  informazioni?.(C,merge,linea,g,box,tubo,pali,cartelli);
// --- citta-nuova-36 informazioni-montaggio fine ---
  unisci(opache, new C.MeshLambertMaterial({ vertexColors: true }), 'pali pensiline e ricarica');
  unisci(terra, new C.MeshBasicMaterial({ vertexColors: true }), 'margini corsie arresti e frecce');
  unisci(vetri, new C.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, side: C.DoubleSide }), 'vetri pensiline');
  const tex = new C.CanvasTexture(tela); tex.colorSpace = C.SRGBColorSpace;
  tex.generateMipmaps = false; tex.minFilter = C.LinearFilter;
  unisci(targhe, new C.MeshLambertMaterial({ map: tex }), 'cartelli vie e paline');
  const lampade = new C.InstancedMesh(new C.CircleGeometry(0.125, 12), new C.MeshBasicMaterial({ toneMapped: false }), luci.length);
  lampade.name = '09: luci semafori dal motore'; g.add(lampade);
  for (let i = 0; i < luci.length; i++) {
    const l = luci[i]; posa.position.set(l.x, l.y, l.z); posa.rotation.set(0, l.ry, 0); posa.updateMatrix(); lampade.setMatrixAt(i, posa.matrix); lampade.setColorAt(i, col.set('#151b1e'));
  }
  const stati = new Map();
  return {
    gruppo: g, ostacoli, cartelli, pali,
    aggiorna(luceSegnale, ricarica, dt = 0) {
      let cambia = false;
      for (let i = 0; i < luci.length; i++) {
        const l = luci[i], stato = luceSegnale(l.segnale), indice = stato === 'verde' ? 2 : stato === 'giallo' ? 1 : 0;
        const colore = l.lente === indice ? ['#ff3024', '#ffb924', '#26ed70'][indice] : '#151b1e';
        if (stati.get(i) !== colore) { lampade.setColorAt(i, col.set(colore)); stati.set(i, colore); cambia = true; }
      }
      if (cambia && lampade.instanceColor) lampade.instanceColor.needsUpdate = true;
      if (contatto) contatto.position.y += ((ricarica ? 3.36 : 5.2) - contatto.position.y) * (1 - Math.exp(-6 * dt));
      // 99: il gruppo ha le matrici ferme, il contatto va aggiornato a mano (restava sempre in alto).
      if (contatto) { contatto.updateMatrix(); contatto.updateWorldMatrix(false, false); }
    }
  };
}
