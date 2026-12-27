// I tre innesti condividono la stessa geometria locale tra corsie, cordoli e segni.
export const SEMILATO_SEGNI68 = 29;

const innesti = [
  {id:'j-cres', asse:['via-collina-e-1','via-collina-e-2'], ramo:'via-crescente',
   angoli:[-164,16,96], rettilinei:[14,14,20], riprese:[40,45,48]},
  {id:'j-est-n', asse:['viale-est-3','viale-est-2'], ramo:'diag-se',
   angoli:[-100,80,170], rettilinei:[14,14,20], riprese:[28,44,30]},
  {id:'j-tasca', asse:['via-tra-1','via-tra-2'], ramo:'via-tasca', rotondaZebra:'j-med',
   angoli:[147,-33,-113], rettilinei:[21,21,22], riprese:[44,38,52]}
];

export function preparaBivi68(mappa) {
  for (const {id, asse, ramo, rotondaZebra, angoli, rettilinei, riprese} of innesti) {
    const nodo = mappa.nodi.find(n => n.id === id);
    if (nodo?.tipo !== 'incrocio') continue;
    const vie = [...asse,ramo].map(id => mappa.strade.find(s => s.id === id));
    if (vie.some(via => !via)) continue;
    nodo.bivio68 = {asse, ramo, rotondaZebra, raggio:6.5};
    for (const [i,via] of vie.entries()) {
      const daNodo = via.da === nodo.id;
      const punti = daNodo ? via.punti : via.punti.slice().reverse();
      const ripresa = punti.findIndex(([x,z], j) => j < punti.length - 1
        && Math.hypot(x-nodo.x,z-nodo.z) >= riprese[i]);
      const j = ripresa<0 ? punti.length-2 : ripresa;
      const origine = [nodo.x,nodo.z], angolo = angoli[i]*Math.PI/180;
      const dritto = rettilinei[i];
      const inizio = [nodo.x+dritto*Math.cos(angolo),nodo.z+dritto*Math.sin(angolo)];
      const fine = punti[j], prossimo = punti[j+1];
      const scala = Math.hypot(fine[0]-inizio[0],fine[1]-inizio[1])*.38;
      const passo = Math.hypot(prossimo[0]-fine[0],prossimo[1]-fine[1]);
      const a = [inizio[0]+scala*Math.cos(angolo),inizio[1]+scala*Math.sin(angolo)];
      const b = fine.map((v, k) => v - scala*(prossimo[k]-v)/passo);
      const nuovi = [origine,inizio];
      for (let k = 1; k < 24; k++) {
        const t = k/24, u = 1-t;
        nuovi.push(inizio.map((v,l) => u**3*v+3*u*u*t*a[l]+3*u*t*t*b[l]+t**3*fine[l]));
      }
      nuovi.push(...punti.slice(j));
      via.punti = daNodo ? nuovi : nuovi.reverse();
    }
    // Il viale a sud aveva quattro corsie contro le due del viale a nord.
    // Dal nodo di r-est parte una sola corsia per senso, come sul lato nord.
    if (id === 'j-est-n') Object.assign(vie[1], {
      corsie:2, corsiePerSenso:1, larghezza:vie[0].larghezza, offsetCorsie32:vie[0].offsetCorsie32.slice()
    });
  }
}
