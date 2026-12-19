import {raccordo32} from './curve32.js';
import {lunghezzaVia, puntoVia} from './segnaletica.js';

// Raccorda le due vie passanti conservando i loro identificativi e la tangente ai rettifili.
export function preparaCurve49c(mappa) {
  const raccordi = [
    ['ll-ovest', 'll-1', 'via-collina-o', 38, 33, 80],
    ['j-ane', 'arco-ne-1', 'arco-ne-2', 28, 34, 60]
  ];
  for (const [id, prima, dopo, dPrima, dDopo, raggio] of raccordi) {
    const nodo = mappa.nodi.find(n => n.id === id);
    const vie = [prima, dopo].map(id => mappa.strade.find(s => s.id === id));
    const orientate = vie.map(s => s.da === id ? s.punti : s.punti.slice().reverse());
    const [a, b] = orientate.map((p, i) => puntoVia(p, i === 0 ? dPrima : dDopo));
    const arco = raccordo32([a.x,a.z,-a.fx,-a.fz], [b.x,b.z,b.fx,b.fz], 30/3.6, raggio);
    if (arco.lunghezza > dPrima + dDopo) throw new Error('Raccordo 49c troppo lungo a ' + id);

    // Quando c'è un rettifilo intermedio, il giunto delle corsie cade su quel rettifilo.
    // I campioni della curva sorgente sono a circa 0,25 m.
    const medio = arco.nPunti >> 1;
    let giunto = medio, scarto = Infinity;
    for (let i = 16; i < arco.nPunti - 16; i++) {
      if (arco.tx[i-16] === arco.tx[i] && arco.tx[i+16] === arco.tx[i] &&
          arco.tz[i-16] === arco.tz[i] && arco.tz[i+16] === arco.tz[i] && Math.abs(i-medio) < scarto) {
        giunto = i;
        scarto = Math.abs(i-medio);
      }
    }
    const campiona = (da, a) => {
      const passi = Math.ceil((arco.s[a] - arco.s[da]) / 1.6);
      return Array.from({length: passi + 1}, (_, i) => {
        const j = da + Math.round(i / passi * (a - da));
        return [arco.x[j], arco.z[j]];
      });
    };
    const primaMeta = campiona(0, giunto), dopoMeta = campiona(giunto, arco.nPunti - 1);
    primaMeta[0] = [a.x, a.z];
    dopoMeta[dopoMeta.length - 1] = [b.x, b.z];
    const centro = primaMeta.at(-1);
    Object.assign(nodo, {x: centro[0], z: centro[1], tipo: 'curva', curva49c: true});

    for (const [i, strada] of vie.entries()) {
      const taglio = i === 0 ? dPrima : dDopo;
      const via = orientate[i];
      let d = 0;
      const esterno = via.filter((p, j) => {
        if (j) d += Math.hypot(p[0] - via[j-1][0], p[1] - via[j-1][1]);
        return d > taglio + 0.001;
      });
      const parte = i === 0 ? primaMeta.reverse() : dopoMeta;
      const daNodo = strada.da === id;
      strada.punti = parte.concat(esterno);
      if (!daNodo) strada.punti.reverse();
      Object.assign(strada, {
        larghezza: 6.5, corsiePerSenso: 1, offsetCorsie32: [1.625], marciapiede: 2,
        curva49c: {daNodo, continua: lunghezzaVia(parte) + 10}
      });
    }
  }
}
