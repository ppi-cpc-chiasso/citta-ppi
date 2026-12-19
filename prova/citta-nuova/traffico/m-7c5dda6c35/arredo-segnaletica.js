// Compito 09: geometrie della segnaletica e delle fermate, raccolte per materiale.
export function disegnaSegnaletica(C, merge, piano, linea, parent) {
  const g = new C.Group(); g.name = 'Città nuova · segnaletica e Linea 1'; parent.add(g);
  const opache = [], terra = [], vetri = [], targhe = [], luci = [], ostacoli = [], col = new C.Color();
  const posa = new C.Object3D();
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
  for (const l of piano.linee) {
    if (l.curva49c) {
      const geo = new C.BufferGeometry();
      geo.setAttribute('position', new C.Float32BufferAttribute(l.punti35.flatMap(([x,z]) => [x,l.y,z]), 3));
      geo.setIndex([0,2,1,0,3,2]);
      geo.computeVertexNormals();
      aggiungi(geo, terra, '#ffffff', 0, 0, 0);
    } else tratto(l.a, l.b, l.larghezza, l.tipo === "bici" ? "#fff4c8" : "#f5f1de", terra, l.y || 0.19);
  }
// --- citta-nuova-35 triangoli inizio ---
  for(const t of piano.triangoli35||[]){const geo=new C.BufferGeometry();geo.setAttribute('position',new C.Float32BufferAttribute(t.punti.flatMap(p=>[p[0],.207,p[1]]),3));geo.setIndex([0,2,1]);geo.computeVertexNormals();aggiungi(geo,terra,'#ffffff',0,0,0);}
// --- citta-nuova-35 triangoli fine ---
  // Zebre e arresti appartengono al solo disegno del compito 08.
  function simbolo(p, dx, dz) { return { x: p.x + p.fx * dx - p.fz * dz, z: p.z + p.fz * dx + p.fx * dz }; }
  for (const f of piano.frecce) for (const dir of f.direzioni) {
    const laterale = (f.direzioni.indexOf(dir) - (f.direzioni.length - 1) / 2) * 0.65;
    const a = simbolo(f, -1.5, laterale), b = simbolo(f, dir ? 0.1 : 1.1, laterale), c = simbolo(f, dir ? 0.5 : 1.5, laterale + dir * 0.5);
    tratto(a, b, 0.16); tratto(b, c, 0.16);
    const v = dir ? { fx: -f.fz * dir, fz: f.fx * dir } : f;
    const p = { ...c, fx: v.fx, fz: v.fz };
    tratto(c, simbolo(p, -0.6, -0.4), 0.18); tratto(c, simbolo(p, -0.6, 0.4), 0.18);
  }
  for (const p of piano.bici) {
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
  // Un solo atlante per cartelli, nomi delle vie e paline.
  const voci = [...piano.segnali.flatMap(s => s.tipo === 'semaforo' ? s.precedenza ? [{ ...s, tipo: 'precedenza' }] : [] : [s]), ...linea.fermate.map(f => ({ ...f, tipo: 'fermata', nome: f.nome }))];
  const tela = document.createElement('canvas'); tela.width = 1024; tela.height = 2 ** Math.ceil(Math.log2(Math.ceil(voci.length / 4) * 128));
  const ctx = tela.getContext('2d');
  function targa(voce, i, x, y, z, ry, w, h) {
    const u = i % 4 * 256, v = Math.floor(i / 4) * 128;
    ctx.fillStyle = '#e3e7e8'; ctx.fillRect(u, v, 256, 128);
    if (voce.tipo === 'precedenza') {
      ctx.fillStyle = '#cf272c'; ctx.beginPath(); ctx.moveTo(u + 78, v + 12); ctx.lineTo(u + 178, v + 12); ctx.lineTo(u + 128, v + 116); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(u + 91, v + 21); ctx.lineTo(u + 165, v + 21); ctx.lineTo(u + 128, v + 96); ctx.closePath(); ctx.fill();
      if (voce.rotonda) { ctx.fillStyle = '#1265ad'; ctx.beginPath(); ctx.arc(u + 218, v + 64, 27, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('↺', u + 218, v + 79); }
    } else if(voce.tipo==='preavviso51'||voce.tipo==='divieto51'){
      ctx.fillStyle=voce.tipo==='preavviso51'?'#17496e':'#b5262e';ctx.fillRect(u+4,v+4,248,120);
      ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 23px sans-serif';ctx.fillText(voce.nome,u+128,v+73,235);
    } else if(voce.tipo==='attraversamento51'){
      ctx.fillStyle='#17568a';ctx.fillRect(u+3,v+3,250,122);
      ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(u+128,v+10);ctx.lineTo(u+172,v+73);ctx.lineTo(u+84,v+73);ctx.fill();
      ctx.fillStyle='#173345';ctx.font='38px sans-serif';ctx.textAlign='center';ctx.fillText('🚶︎',u+128,v+65);
      ctx.fillStyle='#fff';ctx.font='bold 25px sans-serif';ctx.fillText(voce.nome,u+128,v+108);
    } else {
      ctx.fillStyle = '#17496e'; ctx.fillRect(u + 4, v + 4, 248, 120); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = 'bold 23px sans-serif'; ctx.fillText(voce.tipo === 'fermata' ? 'BUS · LINEA 1' : 'CITY LAB', u + 128, v + 43);
      ctx.font = '22px sans-serif'; ctx.fillText(voce.nome || voce.stradaId.replace(/-/g, ' '), u + 128, v + 83, 236);
    }
    const geo = new C.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (u + 2 + uv.getX(k) * 252) / tela.width, 1 - (v + 2 + (1 - uv.getY(k)) * 124) / tela.height);
    box(x, y, z, w, h, 0.04, '#a9b0b3', ry);
    geo.rotateY(ry); geo.translate(x + Math.sin(ry) * 0.025, y, z + Math.cos(ry) * 0.025); targhe.push(geo);
  }
  let tile = 0;
  for (const s of piano.segnali) {
    const quota=s.y51??0;
    const pista=s.tipo==='preavviso51'||s.tipo==='divieto51';
    tubo(s.x, quota+(pista?1.05:1.45), s.z, pista?2.1:2.6,.055,!pista);
    // La normale frontale (-tangente) guarda chi arriva, mai chi esce dall'incrocio.
    const ry = s.tipo === "nome" ? Math.atan2(s.fz, -s.fx) : Math.atan2(-s.fx, -s.fz);
    if (s.tipo === 'semaforo') {
      box(s.x, 2.8, s.z, 0.36, 1.15, 0.26, '#1c242a', ry);
      for (let i = 0; i < 3; i++) luci.push({ segnale: s, lente: i, x: s.x - s.fx * 0.15, y: 3.15 - i * 0.34, z: s.z - s.fz * 0.15, ry });
      if (s.precedenza) targa({ ...s, tipo: 'precedenza' }, tile++, s.x, 1.9, s.z, ry, 1, 0.7);
    } else targa(s, tile++, s.x, quota+(pista?1.85:2.5), s.z, ry, pista?.65:s.tipo === 'nome' ? 2.3 : 1.4, pista?.38:s.tipo === 'nome' ? 0.6 : 0.9);
  }
  let contatto = null;
  for (const f of linea.fermate) {
    const ry = Math.atan2(-f.fz, f.fx);
    const p = (u, v) => simbolo(f, u, v);
    const base = p(0, 0); box(base.x, 0.14, base.z, 7, 0.08, 1.7, '#c7c5bd', ry);
    for (const u of [-2.7, 2.7]) { const a = p(u, 0.55); tubo(a.x, 1.48, a.z, 2.6, 0.065); }
    box(f.x, 2.82, f.z, 6, 0.13, 1.5, '#637782', ry);
    const back = p(0, 0.6); box(back.x, 1.65, back.z, 5.3, 1.8, 0.06, '#b7d9e0', ry, vetri);
    const sedile = p(-0.7, 0.4); box(sedile.x, 0.65, sedile.z, 2.6, 0.12, 0.45, '#b18b60', ry);
// --- citta-nuova-36 palina-prima inizio ---
/*
// --- citta-nuova-36 palina-prima fine ---
    const palo = p(3, 0); tubo(palo.x, 1.6, palo.z, 2.9); targa(voci[tile], tile++, palo.x, 2.65, palo.z, Math.atan2(f.fz, -f.fx), 1.3, 0.7);
// --- citta-nuova-36 palina-dopo inizio ---
*/
    const palo=p(3,0);tubo(palo.x,arguments[5] ? .89 : 1.6,palo.z,arguments[5] ? 1.48 : 2.9);
    if(arguments[5])box(palo.x,2.10,palo.z,.07,.35,.12,'#2c323a',ry);
    if(!arguments[5])targa(voci[tile],tile,palo.x,2.65,palo.z,Math.atan2(f.fz,-f.fx),1.3,.7);
    tile++;
// --- citta-nuova-36 palina-dopo fine ---
// --- citta-nuova-33 segnaletica-bus-terra inizio ---
// --- citta-nuova-42 stalli-bus-apri inizio ---
    if (!arguments[6]) {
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
      contatto.position.set(f.bx, 5.2, f.bz); contatto.rotation.y = ry; g.add(contatto);
    }
  }
  function unisci(lista, mat, nome) {
    if (!lista.length) return null;
    const geo = merge(lista, false), m = new C.Mesh(geo, mat); m.name = '09: ' + nome; g.add(m); lista.forEach(p => p.dispose()); return m;
  }
// --- citta-nuova-36 informazioni-montaggio inizio ---
  arguments[5]?.(C,merge,linea,g,box,tubo);
// --- citta-nuova-36 informazioni-montaggio fine ---
  unisci(opache, new C.MeshLambertMaterial({ vertexColors: true }), 'pali pensiline e ricarica');
  unisci(terra, new C.MeshBasicMaterial({ vertexColors: true }), 'margini corsie arresti e frecce');
  unisci(vetri, new C.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, side: C.DoubleSide }), 'vetri pensiline');
  const tex = new C.CanvasTexture(tela); tex.colorSpace = C.SRGBColorSpace;
  unisci(targhe, new C.MeshLambertMaterial({ map: tex }), 'cartelli vie e paline');
  const lampade = new C.InstancedMesh(new C.CircleGeometry(0.125, 12), new C.MeshBasicMaterial({ toneMapped: false }), luci.length);
  lampade.name = '09: luci semafori dal motore'; g.add(lampade);
  for (let i = 0; i < luci.length; i++) {
    const l = luci[i]; posa.position.set(l.x, l.y, l.z); posa.rotation.set(0, l.ry, 0); posa.updateMatrix(); lampade.setMatrixAt(i, posa.matrix); lampade.setColorAt(i, col.set('#151b1e'));
  }
  const stati = new Map();
  return {
    gruppo: g, ostacoli,
    aggiorna(luceSegnale, ricarica, dt = 0) {
      let cambia = false;
      for (let i = 0; i < luci.length; i++) {
        const l = luci[i], stato = luceSegnale(l.segnale), indice = stato === 'verde' ? 2 : stato === 'giallo' ? 1 : 0;
        const colore = l.lente === indice ? ['#ff3024', '#ffb924', '#26ed70'][indice] : '#151b1e';
        if (stati.get(i) !== colore) { lampade.setColorAt(i, col.set(colore)); stati.set(i, colore); cambia = true; }
      }
      if (cambia && lampade.instanceColor) lampade.instanceColor.needsUpdate = true;
      if (contatto) contatto.position.y += ((ricarica ? 3.36 : 5.2) - contatto.position.y) * (1 - Math.exp(-6 * dt));
    }
  };
}
