# City Lab — piano delle modifiche

## 30.11.2026 — parametro `?moodle`

Con `?moodle` nell'indirizzo, in iframe (incorporazione Moodle):

- il link «Apri in una scheda nuova» (`#apriScheda`) resta nascosto;
- la frase di aiuto su quel link (`#aiutoScheda`) resta nascosta;
- se lo schermo intero viene rifiutato, compare il messaggio dedicato: «Schermo intero non consentito: abilita fullscreen nell'iframe di Moodle.»

Fuori da Moodle il comportamento non cambia: il link compare solo dentro un iframe senza `?moodle`; il messaggio di schermo intero resta quello precedente (con il suggerimento di aprire una scheda nuova). A pagina aperta da sola il link non si vede, come prima.

`IN_MOODLE` è dichiarato nello stesso blocco dello script di `#apriScheda` e dello schermo intero, così il messaggio di errore lo può usare.

### Prove in locale (30.11.2026, Chromium headless, pagina servita da http locale)

- aperta da sola: `#apriScheda` nascosto — superata;
- dentro un iframe senza `?moodle`: `#apriScheda` visibile e `#aiutoScheda` visibile — superata;
- dentro un iframe con `?moodle`: `#apriScheda` nascosto e `#aiutoScheda` nascosto — superata;
- stesso iframe con `?moodle`, `requestFullscreen` fatto fallire: messaggio dedicato come sopra — superata.

Nessun errore di console legato a questa modifica (solo l'avviso sull'attributo `allow` dell'iframe di prova e un 404 di `favicon.ico` del wrapper).

## 30.11.2026 — PATCH CLAUDE 30.11: disegno a distanza per la grafica integrata

Sugli oggetti fermi il disegno è unito per materiale e per quartiere (frustum culling ancora attivo); le istanze visibili sono compattate; alberi, persone e animali lontani usano una versione più semplice. Le animazioni si aggiornano ogni 3 fotogrammi oltre i 60 m e restano ferme fuori dall'inquadratura. I palazzi restano a dettaglio pieno fino a 140 m. Da vicino e la nitidezza (100 %) non cambiano; le ombre restano accese sulla grafica integrata.

Misure di Claude (Chrome su Mac, UHD 630 simulata, nitidezza 100 %, ombre accese): avvio 758 · 1.206.748 disegni/triangoli → 170 · 302.802.

Misure headless nostre (Chrome + SwiftShader, tela 1600×1000, dopo l'avvio, dati.json attuale):

- Vista di giorno, qualità media, stessa inquadratura: **live prima del push 832 disegni · 1.244.193 triangoli** → **locale 170 disegni · 314.106 triangoli**.
- `?diag` normale (nessuna GPU simulata, SwiftShader): 126 disegni · 219.595 triangoli.
- `?diag&debug&gpu=ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)`: qualità media, pr 1, ombre 1024, **178 disegni · 315.488 triangoli**.
- `?diag&debug&telefono` da solo (scheda SwiftShader): resta un telefono debole, qualità bassa, 126 disegni · 219.595 triangoli.
- `?diag&debug&telefono&gpu=Apple GPU`: qualità media, pr 1 (DPR headless = 1), ombre 1024, 178 disegni · 315.488 triangoli.

## 30.11.2026 — PATCH CLAUDE 30.11: telefoni capaci nitidi fino a DPR 3, con chiave `cityLabTelefono1:`

iPhone/iPad con "Apple GPU" e Android con Adreno 6xx–8xx, Mali-G6xx/G7xx recenti, Immortalis o Xclipse non contano più come deboli. Partono in qualità media a risoluzione min(DPR, 2) con le ombre, e possono salire fino a min(DPR, 3). Scendendo si tolgono prima ombre, foschia e persone; la risoluzione si abbassa solo per ultima e mai sotto 1,5. Se restano sotto 30 img/s per più di 20 s scendono di un gradino. I telefoni deboli restano come prima. Chiave: `cityLabTelefono1:`.

## 30.11.2026 — PATCH CLAUDE 30.11: `?debug&gpu=` e `?debug&telefono` per le prove

Solo con `?debug`: `?debug&gpu=<nome scheda>` simula il profilo della GPU (es. `ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)`); `?debug&telefono` fa comportare la pagina come un telefono (con `gpu=Apple GPU` diventa un telefono capace). Verificato in headless come sopra.
