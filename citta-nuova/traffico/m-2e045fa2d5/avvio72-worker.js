// --- citta-nuova-72 ritagli fuori dal thread grafico inizio ---
import { sagomeZebra72, compilaVernice69 } from './segnaletica69.js';
import { arresti51 } from './sottopassi51.js';

self.onmessage = ({data: {tipo, argomenti}}) => {
  try {
    if (tipo === 'vernice') {
      self.postMessage({risultato: compilaVernice69(...argomenti)});
      return;
    }
    const [mappa, piano, zebre, asfalto] = argomenti;
    const risultato = zebre.map(z => {
      const y = Math.max(.19, z.y + .035) + .012;
      return {
        sagome: sagomeZebra72(z, asfalto, y),
        arresti: arresti51(null, mappa, piano, z, y)
      };
    });
    self.postMessage({risultato: {zebre: risultato, asfaltoArresti: piano.asfalto51}});
  } catch (errore) {
    self.postMessage({errore: String(errore?.message || errore)});
  }
};
// --- citta-nuova-72 ritagli fuori dal thread grafico fine ---
