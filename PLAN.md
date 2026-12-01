# City Lab — piano delle modifiche

## 01.12.2026 — Claude: pannello ⚙ Impostazioni grafica (`IMPOSTAZIONI`). Su Intel: tolto l'obbligo di ombre (compito 102), unione lontani spenta. Analisi di Gemini 4 Neon in agy104.log, con altri 10 interventi da valutare dopo la prova a scuola.

Sostituisce la consegna 01.12 delle impostazioni e include il 30.11 sera. Nuova opzione «Palazzi lontani uniti» e parametro `?unione=0/1`. Sulla grafica Intel l'unione è spenta in automatico (anche su «Bassa»); `?unione=1` o il pannello la riaccendono. Scendendo di livello le ombre si spengono di nuovo per prime. PATCH 30.11b/c/d, `?moodle` e gli altri parametri restano. `dati.json`, `aziende.json` e i loghi non sono stati toccati.

Misure headless nostre (Chrome + SwiftShader, tela 1600×1000, dopo l'avvio, dati.json attuale):

- Vista di giorno, qualità media (non Intel): **170 disegni · 305.161 triangoli** (ff5b2e5: 170 · 305.189).
- `?debug&gpu=ANGLE (Intel, Intel(R) UHD Graphics 630 …)`: unione spenta, **742 disegni · 1.104.855 triangoli**; con `?unione=1` torna a **170 · 305.161**.
- Pannello: l'opzione è visibile; le scelte (incluso «unione: Sì») restano dopo la ricarica; «Tutto automatico» resetta. Moodle in iframe invariato.

## 01.12.2026 — Claude: pannello ⚙ Impostazioni grafica (`IMPOSTAZIONI`, localStorage `cityLabImpostazioni`). Livello, Persone e Auto alla ricarica; Risoluzione, Ombre, Distanza e limite img/s subito, sopra l'adattivo.

Pulsante ⚙ nella barra in basso, oppure tasto G. L'indirizzo ha sempre la precedenza (`?q=`, `?leggera`, `?folla=piena`). «Tutto automatico» cancella le scelte salvate. Include la consegna 30.11 sera. PATCH 30.11b/c/d, `?moodle`, `?q=`, `?leggera`, `?fps`/F e `?diag` restano. `dati.json`, `aziende.json` e i loghi non sono stati toccati; `assets/voci` era già identico.

Misure headless nostre (Chrome + SwiftShader, tela 1600×1000, dopo l'avvio, dati.json attuale, senza scelte salvate):

- Vista di giorno, qualità media, stessa inquadratura: **170 disegni · 305.189 triangoli** (identico a 7a4fe45).
- Pannello: si apre con il pulsante e con G; «Bassa» + 100 % + Poche + massimo 30 resta dopo la ricarica; «Tutto automatico» resetta; `?q=alta` vince sul livello salvato «bassa». Moodle in iframe invariato.

## 30.11.2026 sera — Claude: telefoni/tablet = qualità bassa con DPR 2 e immagini nitide (`TEX_NITIDE`), adattiva 30–38 img/s; iPad riconosciuto; folla ridotta (`riduciFolla`, `?folla=piena`); memoria all'avvio ridotta. Misurato su iPhone e iPad dell'utente.

Sostituisce le consegne del 30.11 («fluida», «avvio», «leggera»). PATCH 30.11b/c/d, `?moodle`, `?q=`, `?leggera`, `?fps`/F e `?diag` restano. `assets/voci` era già identico e non è cambiato. `dati.json`, `aziende.json` e i loghi non sono stati toccati.

Misure di Claude (rete di casa, 30.11): iPhone 11,7 s all'avvio, ~38 img/s, definizione 2× (prima ~33 img/s a 1×); iPad 11,3 s, ~31 img/s, definizione 1,5× (prima 18,5 s e ~30 img/s a 1×). Mac e PC (anche quello della scuola) restano in qualità alta o media, definizione mai sotto il 100 %.

Misure headless nostre (Chrome + SwiftShader, tela 1600×1000, dopo l'avvio, dati.json attuale):

- Vista di giorno, qualità media, stessa inquadratura: **170 disegni · 305.189 triangoli** (consegna 1b70fac: 170 · 314.106). Con `?folla=piena`: **170 disegni · 314.058 triangoli** (allineato a 1b70fac).
- `?diag` normale (nessuna GPU simulata, SwiftShader): 125 disegni · 214.193 triangoli (prima 126 · 219.595).
- `?diag&debug&gpu=ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)`: qualità media, pr 1, ombre 1024, **177 disegni · 306.549 triangoli** (prima 178 · 315.488).
- `?diag&debug&telefono` (telefono debole): qualità bassa, 382 disegni · 381.902 triangoli.
- `?diag&debug&telefono&gpu=Apple GPU`: qualità bassa (città leggera nitida), non debole, 382 disegni · 381.894 triangoli. Safari «Macintosh» con tocco multiplo è riconosciuto come iPad e non parte più in qualità alta.

Da verificare sul PC della scuola: img/s con il pannello F.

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
