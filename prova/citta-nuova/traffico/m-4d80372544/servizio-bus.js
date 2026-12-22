// Compito 09: linea circolare e soste del bus. Coordinate e tempi condivisi fra pagina e prove Node.
import { campionaTratto } from './rete.js';
import { percorsoGrafo } from './incroci.js';

export function creaLineaBus(rete, postoLibero = () => true) {
  // Anello davanti al nuovo CPC (diag-se) → rotonda est → lungolago → spina centrale.
  const vie = [['diag-se', 1], ['viale-est-2', -1], ['viale-est-1', -1], ['ll-3', -1], ['spina-1', 1], ['spina-2', 1], ['spina-3', 1]];
// --- citta-nuova-32 itinerario-largo inizio ---
  if(rete.viabilita32)vie.push(['spina-5',1],['arco-med-2',-1],['diag-nw',1]);
// --- citta-nuova-32 itinerario-largo fine ---
// --- citta-nuova-36 percorso-scuola inizio ---
  if(rete.arredo36){
    // Percorri lo stesso circuito in senso inverso: porte verso il marciapiede del CPC.
    const ritorno=vie.slice(1).reverse().map(([v,d])=>[v,-d]);
    vie.splice(0,vie.length,['diag-se',-1],...ritorno);
  }

// --- citta-nuova-36 percorso-scuola fine ---
// --- citta-nuova-39 bus-diretto inizio ---
  if(rete.viabilita39)for(let i=vie.length-1;i>=0;i--)if(vie[i][0]==='spina-2')vie.splice(i,1);
// --- citta-nuova-39 bus-diretto fine ---
  const corsie = vie.map(([via, senso, indice]) => rete.tratti.find(t => t.tipo === 0 && t.stradaId === via && t.senso === senso && t.indiceCorsia === (indice ?? t.corsiePerSenso - 1)));
  if (corsie.some(t => !t)) throw new Error('Linea 1: manca una strada del circuito');
  const percorso = [corsie[0].id];
  for (let i = 0; i < corsie.length; i++) {
    const pezzo = percorsoGrafo(rete, corsie[i].id, corsie[(i + 1) % corsie.length].id);
    if (!pezzo) throw new Error('Linea 1: circuito interrotto');
    percorso.push(...pezzo.slice(1));
  }
  percorso.pop(); // Il primo tratto si ripete soltanto nel giro successivo.
  const progressive = []; let lunghezza = 0;
  for (const id of percorso) { progressive.push(lunghezza); lunghezza += rete.tratti[id].lunghezza; }
  const camp = new Float64Array(5);
  const fermate = [];
  // Fermata sul marciapiede opposto al campus, a est della zebra CPC: accesso dal passaggio esistente.
  const candidati = [
    { id: 'centro-cpc', nome: 'Centro · CPC Chiasso', t: corsie[0], ideale: 100 },
    { id: 'lungolago', nome: 'Lungolago · Capolinea', t: corsie[3], ideale: 99 }
  ];
// --- citta-nuova-33 fermate-linea inizio ---
  if (rete.viabilita32) {
    // 3 fermate sull'anello esteso (~1058 m): intervallo 250–400 m, distanza >= 20 m da incroci, rotonde e zebre.
    candidati[0].ideale = 104;
    candidati[1].ideale = 116;
    candidati.push({ id: 'viale-nord', nome: 'Parco Nord · Viale', t: corsie[8], ideale: 34 });
  }
// --- citta-nuova-39 bus-nord inizio ---
  if(rete.viabilita39){const f=candidati.find(f=>f.id==='viale-nord');if(f)f.t=corsie.find(t=>t.stradaId==='arco-med-2');}
// --- citta-nuova-39 bus-nord fine ---
  const distMinNodo33 = (x, z) => {
    let best = Infinity;
    for (const nd of rete.nodi || []) {
      if (nd.tipo !== 'incrocio' && nd.tipo !== 'rotonda') continue;
      const d = Math.hypot(x - nd.x, z - nd.z) - (nd.raggio || 0);
      if (d < best) best = d;
    }
    return best;
  };
  const distMinZebra33 = (x, z) => {
    let best = Infinity;
    for (const zb of rete.zebre33 || []) {
      const rx = x - zb.cx, rz = z - zb.cz;
      const along = Math.max(0, Math.abs(rx * zb.dx + rz * zb.dz) - (zb.hl || 2));
      const across = Math.max(0, Math.abs(rx * (-zb.dz) + rz * zb.dx) - (zb.hw || 3));
      const d = Math.hypot(along, across);
      if (d < best) best = d;
    }
    return best;
  };
// --- citta-nuova-33 fermate-linea fine ---
// --- citta-nuova-36 fermate-scuola inizio ---
  if(rete.arredo36){
    candidati.splice(0,candidati.length,
      {id:'scuola-cpc',nome:'Scuola · CPC Chiasso',t:corsie[0],ideale:92},
      {id:'viale-nord',nome:'Parco Nord · Viale',t:corsie.find(t=>t.stradaId==='arco-med-2'),ideale:40},
      {id:'lungolago',nome:'Lungolago · Capolinea',t:corsie.find(t=>t.stradaId==='ll-3'),ideale:35});
    candidati.sort((a,b)=>percorso.indexOf(a.t.id)-percorso.indexOf(b.t.id));
  }

// --- citta-nuova-36 fermate-scuola fine ---
  for (const f of candidati) {
    let trovata = null;
    for (let d = 0; d <= 24 && !trovata; d += 2) for (const verso of [1, -1]) {
      const s = f.ideale + d * verso;
      if (s < 18 || s > f.t.lunghezza - 18) continue;
      campionaTratto(f.t, s, camp);
      const strada = rete.strade.find(v => v.id === f.t.stradaId);
// --- citta-nuova-32 offset-fermata inizio ---
      if(!rete.viabilita32){
// --- citta-nuova-32 offset-fermata fine ---
      const offCorsia = f.t.corsiePerSenso > 1 ? 5.25 : 2.5;
// --- citta-nuova-32 offset-fermata32 inizio ---
      }
      const offCorsia=rete.viabilita32?f.t.offset32:f.t.corsiePerSenso>1?5.25:2.5;
// --- citta-nuova-32 offset-fermata32 fine ---
      const off = strada.larghezza / 2 - offCorsia + 1.5;
      const x = camp[0] - camp[3] * off, z = camp[1] + camp[2] * off;
      // Tutta la pensilina (6 × 1,4 m), non soltanto la palina, deve stare sul marciapiede libero.
      let libero = true;
      for (const u of [-3.3, 0, 3.3]) for (const v of [-0.7, 0, 0.7]) {
        if (!postoLibero(x + camp[2] * u - camp[3] * v, z + camp[3] * u + camp[2] * v, 0.18)) libero = false;
      }
// --- citta-nuova-33 vincoli-fermata inizio ---
      if (rete.viabilita32 && libero) {
        const dNodo = Math.min(distMinNodo33(x, z), distMinNodo33(camp[0], camp[1]));
        const dZeb = Math.min(distMinZebra33(x, z), distMinZebra33(camp[0], camp[1]));
        if (dNodo < 20 || dZeb < 20) libero = false;
      }
// --- citta-nuova-33 vincoli-fermata fine ---
// --- citta-nuova-36 distanze-pensilina inizio ---
      if(rete.arredo36 && libero)for(const u of [-3.3,3.3]){
        const px=x+camp[2]*u,pz=z+camp[3]*u;
        if(distMinNodo33(px,pz)<20||distMinZebra33(px,pz)<20)libero=false;
      }
// --- citta-nuova-36 distanze-pensilina fine ---
      if (!libero) continue;
      const progressiva = progressive[percorso.indexOf(f.t.id)] + s;
      if (fermate.length) {
        const d = progressiva - fermate[0].progressiva;
// --- citta-nuova-32 distanza-fermate-0 inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 distanza-fermate-0 fine ---
        if (d < 250 || d > 400 || lunghezza - d < 250 || lunghezza - d > 400) continue;
// --- citta-nuova-32 distanza-fermate-chiudi-0 inizio ---
    }
// --- citta-nuova-32 distanza-fermate-chiudi-0 fine ---
      }
      trovata = { id: f.id, nome: f.nome, trattoId: f.t.id, s, x, z, fx: camp[2], fz: camp[3], bx: camp[0], bz: camp[1], progressiva: progressive[percorso.indexOf(f.t.id)] + s, ricarica: fermate.length === 1 };
// --- citta-nuova-33 meta-fermata inizio ---
      if (rete.viabilita32) {
        trovata.distIncrocio = Math.min(distMinNodo33(x, z), distMinNodo33(camp[0], camp[1]));
        trovata.distZebra = Math.min(distMinZebra33(x, z), distMinZebra33(camp[0], camp[1]));
      }
// --- citta-nuova-33 meta-fermata fine ---
    }
    if (!trovata) throw new Error('Linea 1: nessun posto libero per ' + f.nome);
    fermate.push(trovata);
  }
// --- citta-nuova-36 ricarica-identita inizio ---
  if(rete.arredo36)for(const f of fermate)f.ricarica=f.id==='lungolago';
// --- citta-nuova-36 ricarica-identita fine ---
  for (let i = 0; i < fermate.length; i++) {
    fermate[i].distanzaSuccessiva = (fermate[(i + 1) % fermate.length].progressiva - fermate[i].progressiva + lunghezza) % lunghezza;
// --- citta-nuova-32 distanza-fermate-1 inizio ---
    if(!rete.viabilita32){
// --- citta-nuova-32 distanza-fermate-1 fine ---
    if (fermate[i].distanzaSuccessiva < 250 || fermate[i].distanzaSuccessiva > 400) throw new Error('Linea 1: distanza fermate fuori 250–400 m');
// --- citta-nuova-32 distanza-fermate-chiudi-1 inizio ---
    }
// --- citta-nuova-32 distanza-fermate-chiudi-1 fine ---
  }
  // Conserva la partenza del 09: cambiare corsia iniziale sposta anche gli spawn casuali
  // delle altre auto. Il raccordo iniziale al nuovo anello usa ripianificaBus().
  const avvio = rete.tratti.find(t => t.tipo === 0 && t.stradaId === 'via-trasv-1' && t.senso === 1 && t.indiceCorsia === 0);
  if (!avvio) throw new Error('Linea 1: manca la corsia di partenza');
// --- citta-nuova-32 partenza-coerente inizio ---
// --- citta-nuova-36 lunghezze-raccordi inizio ---
  if(rete.arredo36)return {nome:'Linea 1',percorso,progressive,lunghezza,fermate,lunghezze36:rete.tratti.map(t=>t.lunghezza),partenza:{trattoId:corsie[0].id,s:20}};
// --- citta-nuova-36 lunghezze-raccordi fine ---
  if(rete.viabilita32)return {nome:'Linea 1',percorso,progressive,lunghezza,fermate,partenza:{trattoId:corsie[0].id,s:20}};
// --- citta-nuova-32 partenza-coerente fine ---
  return { nome: 'Linea 1', percorso, progressive, lunghezza, fermate, partenza: { trattoId: avvio.id, s: 10 } };
}

export function collegaBus(rete, bus, linea) {
  const st = { linea, prossima: 0, fase: 'marcia', tempo: 0, porte: 0, giri: 0, soste: [0, 0], ricariche: 0, inRicarica: false, scambi: 0 };
// --- citta-nuova-33 soste-dinamiche inizio ---
  if (st.soste.length !== linea.fermate.length) st.soste = linea.fermate.map(() => 0);
// --- citta-nuova-33 soste-dinamiche fine ---
// --- citta-nuova-71 stato-passeggeri-bus inizio ---
  st.saliti = linea.fermate.map(() => 0);
  st.scesi = linea.fermate.map(() => 0);
  st.aBordo = 6;
  st.movimenti = [];
  st.sostaId = 0;
// --- citta-nuova-71 stato-passeggeri-bus fine ---
  bus.servizioBus = st;
  bus.ripianificaBus = () => {
    let indice = linea.percorso.indexOf(bus.tratto.id);
    let p;
    if (indice < 0) {
// --- citta-nuova-32 ripianifica-vicino inizio ---
      if(rete.viabilita32){
        let best=null,bestIdx=0,bestLen=Infinity;
        for(let idx=0;idx<linea.percorso.length;idx++){
          const cand=percorsoGrafo(rete,bus.tratto.id,linea.percorso[idx]);
          if(!cand)continue;
          const len=cand.reduce((s,id)=>s+rete.tratti[id].lunghezza,0);
          if(len<bestLen){bestLen=len;best=cand;bestIdx=idx;}
        }
        if(best){best.pop();p=best;indice=bestIdx;}
      }
      if(!p){
// --- citta-nuova-32 ripianifica-vicino fine ---
      p = percorsoGrafo(rete, bus.tratto.id, linea.percorso[0]);
      if (!p) throw new Error('Bus fuori rete');
      p.pop(); indice = 0;
// --- citta-nuova-32 ripianifica-chiudi inizio ---
      }
// --- citta-nuova-32 ripianifica-chiudi fine ---
    } else p = [];
    for (let i = 0; i < linea.percorso.length * 2; i++) p.push(linea.percorso[(indice + i) % linea.percorso.length]);
    bus.percorso = p; bus.iPerc = 0; bus.nodoDest = -1;
    return true;
  };
  bus.ripianificaBus();
  return {
    stato: st,
    aggiorna(dt) {
      const f = linea.fermate[st.prossima];
      bus.arrestoBus = bus.tratto.id === f.trattoId ? f.s : Infinity;
      bus.sostaBus = st.fase === 'sosta';
      if (st.fase === 'marcia' && bus.tratto.id === f.trattoId && Math.abs(bus.s - f.s) < 0.15 && bus.v < 0.15) {
        st.fase = 'sosta'; st.tempo = 0; st.soste[st.prossima]++;
        st.inRicarica = f.ricarica && st.giri % 2 === 0;
        if (st.inRicarica) st.ricariche++;
        bus.sostaBus = true;
// --- citta-nuova-71 pianifica-salita-discesa inizio ---
        st.sostaId++;
        const nScesi = Math.min(st.aBordo, 1 + ((st.sostaId + st.prossima) % 2));
        const maxSaliti = Math.max(1, Math.min(2, 11 - (st.aBordo - nScesi)));
        const nSaliti = Math.min(maxSaliti, 1 + ((st.sostaId + st.prossima + 1) % 2));
        st.movimenti = [];
        for (let k = 0; k < nScesi; k++) {
          const daT = 1.4 + k * 1.1;
          st.movimenti.push({ fermataIdx: st.prossima, tipo: 'scende', slot: k, porta: 1, daT, aT: daT + 2.2, completato: false });
        }
        for (let k = 0; k < nSaliti; k++) {
          const daT = 2.0 + k * 1.2;
          st.movimenti.push({ fermataIdx: st.prossima, tipo: 'sale', slot: k, porta: 0, daT, aT: daT + 2.2, completato: false });
        }
// --- citta-nuova-71 pianifica-salita-discesa fine ---
      }
      if (st.fase === 'sosta') {
        st.tempo += dt;
        // Ricarica rapida durante la sosta di 14 s; le altre soste durano 10 s.
        const durata = st.inRicarica ? 14 : 10;
        st.porte = Math.max(0, Math.min(1, (st.tempo - 0.4) / 0.8, (durata - st.tempo) / 0.9));
// --- citta-nuova-71 avanza-salita-discesa inizio ---
        for (const mov of st.movimenti) {
          if (!mov.completato && st.tempo >= mov.aT) {
            mov.completato = true;
            if (mov.tipo === 'sale') {
              st.saliti[mov.fermataIdx]++;
              st.aBordo = Math.min(11, st.aBordo + 1);
            } else {
              st.scesi[mov.fermataIdx]++;
              st.aBordo = Math.max(0, st.aBordo - 1);
            }
          }
        }
// --- citta-nuova-71 avanza-salita-discesa fine ---
        if (st.tempo >= durata) {
          st.scambi++; st.fase = 'marcia'; st.porte = 0; st.inRicarica = false;
          st.movimenti = [];
          st.prossima = (st.prossima + 1) % linea.fermate.length;
          if (st.prossima === 0) st.giri++;
          bus.sostaBus = false; bus.arrestoBus = Infinity;
        }
      }
    }
  };
}
// --- citta-nuova-36 arrivi inizio ---

// Previsioni dal medesimo circuito e dalle soste effettive, senza un orario civile inventato.
export function prossimiPassaggi36(linea, servizi, fermata) {
  const formato=(sec,fermo=false)=>({linea:'1',dest:linea.fermate[(linea.fermate.indexOf(fermata)+1)%linea.fermate.length].nome,
    sec,stato:fermo?'fermata':sec<25?'arrivo':'attesa',testo:fermo?'alla fermata':sec<25?'in arrivo':Math.max(1,Math.ceil(sec/60))+' min'});
  const candidati=[];
  const giro=linea.lunghezza/7+linea.fermate.reduce((s,f)=>s+(f.ricarica?12:10),0);
  for(const {bus,stato:st} of servizi){
    let indice=linea.percorso.indexOf(bus.tratto.id),raccordo=0;
    if(indice<0){
      // Il motore può cambiare corsia o ricongiungersi all'anello: usa il raccordo pianificato reale.
      raccordo=Math.max(0,bus.tratto.lunghezza-bus.s);
      for(let i=(bus.iPerc||0)+1;i<(bus.percorso?.length||0);i++){
        const id=bus.percorso[i];indice=linea.percorso.indexOf(id);if(indice>=0)break;
        raccordo+=linea.lunghezze36?.[id]||0;
      }
      if(indice<0)continue;
    }
    if(st.fase==='sosta'&&linea.fermate[st.prossima]===fermata){candidati.push(formato(0,true));continue;}
    const p=linea.progressive[indice]+(raccordo?0:bus.s);
    let d=raccordo+(fermata.progressiva-p+linea.lunghezza)%linea.lunghezza;
    // Il bus ancora fermo alla precedente fermata deve completare la propria sosta.
    let sec=st.fase==='sosta'?Math.max(0,(st.inRicarica?14:10)-st.tempo):0;
    for(const f of linea.fermate){const df=raccordo+(f.progressiva-p+linea.lunghezza)%linea.lunghezza;
      if(f!==fermata&&df>.2&&df<d)sec+=f.ricarica&&st.giri%2===0?14:10;}
    // Velocità di crociera coerente con il limite urbano, l'attesa cresce se il mezzo è in coda.
    sec+=d/Math.max(2,Math.min(7,bus.v||2));candidati.push(formato(sec));
  }
  candidati.sort((a,b)=>a.sec-b.sec);const righe=candidati.slice(0,2);
  if(righe.length===1)righe.push(formato(righe[0].sec+giro));
  return {stato:righe.length?'attivo':'attesa',righe,durataGiro:giro};
}

// --- citta-nuova-36 arrivi fine ---
