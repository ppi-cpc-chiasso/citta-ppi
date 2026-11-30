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
