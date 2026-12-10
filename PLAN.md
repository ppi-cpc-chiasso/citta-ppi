## 10.12.2026 — Icone di avviso per ordine (contestazione, richiamo, sollecito) e popup, dal codice di Claude

Backup prima di modificare: tag `backup-pre-10-12-icone` (a4de908, pubblicato) e copia `/workspace/citta-backup-2026-12-10-icone/` con `ROLLBACK.md` (include il sorgente `src/index.html` precedente). Modificati: il template (`src/index.html`, solo le modifiche di codice dello zip di Claude, diff in `/workspace/citta/patch-2026-12-10-icone.diff`, backup `src/index.html.2026-12-10-pre-icone.bak`), `dati.json` e `PLAN.md`. Dallo zip non sono stati presi né `dati.json`, né `aziende.json`, né i loghi (lo zip contiene solo `index.html`).

**Codice (nuova tabella «Acquisti tra aziende»):** colonna «Avvisi» dopo «Cosa» (📦). Per ogni ordine mostra un'icona per ogni campo compilato: `contestazione` ⚠️, `richiamo` 🔔, `sollecito` ✉️. Al passaggio del mouse, al fuoco o al clic si apre il popup con titolo (Contestazione / Richiamo / Sollecito), data e testo. Senza campi la cella mostra «—». Su telefono le righe hanno una riga in più.

**Formato dei campi (livello ordine in `acquisti[]`, accanto a `nota` e `fasi`):**

    "contestazione": { "data": "10.12.2026 12:28", "testo": "motivo breve" }
    "richiamo":      { "data": "...", "testo": "..." }
    "sollecito":     { "data": "...", "testo": "..." }

Il codice accetta anche una stringa semplice (solo testo, senza data) e, al posto di `testo`, la chiave `motivo`. Un array non è previsto: un solo avviso per tipo e ordine. Il campo vuoto o assente non mostra nessuna icona. La data è un testo libero: qui «GG.MM.AAAA hh:mm» (data e ora dell'invio). Il campo `sollecito` è indipendente dalla colonna «Sollecito» (sì/no), che continua a leggere stato e fasi.

**Compilati (solo contestazioni realmente inviate, 7 ordini):** PPI-24-40 (03.12 16:50), PPI-24-50 (03.12 16:50), PPI-23-34 (10.12 09:53), PPI-18-27 (10.12 09:52), PPI-18-22 (10.12 09:51), PPI-24-39 (10.12 12:28), PPI-27-54 (10.12 11:32). Quando un ordine ha più contestazioni, il popup mostra la più recente e cita la precedente nel testo. **Nessun richiamo e nessun sollecito** è registrato negli eventi o nelle note: campi non creati. Le contestazioni in attesa dell'ok di Alessio (SPA-075, SPA-080, V-SAP-061, V-SAP-068, SPA-082, SPA-073, SPA-074, Royal V-051, Monte Brè 057, Sportime 057) non sono state inserite.

Regola da oggi: quando Alessio dà l'ok e la contestazione/richiamo/sollecito parte, si registra anche nei campi `contestazione`/`richiamo`/`sollecito` dell'ordine (oltre alla fase con ora).

Contatori invariati: laboratorio **98/71/35/0**, tutte le 23 aziende **196/142/70/0**. Verifica headless (Chrome + SwiftShader, dati.json attuale): nessun errore in console, 7 icone ⚠️, popup che si apre con titolo, data e testo. Screenshot: `/workspace/citta/screens-2026-12-10-icone/`.

## 10.12.2026 — Documenti della casella Outlook di Garage Valmara SA, conferma Sportime V-SPO-2026-072 e correzione IBAN Ceresio

Letti i file in `/home/box/Downloads/` (copie in `/workspace/citta-valmara-1012/pdf/`): documenti letti il 10.12 dalla casella Outlook di Valmara (Daniele Crivelli). Solo `dati.json` e `PLAN.md`. Backup: tag `backup-pre-10-12-valmara` (953cafd) e copia `/workspace/citta-backup-2026-12-10-valmara/`.

- PPI-27-63 Valmara→Royal Parfums (27.11, CHF 539.92): conferma V-065 del 10.12.2026, email 09:00, contatto Royal Alexia Mollekopf, firmata. Stato «ordinato» → «confermato». Righe ROY012 5 × 39.90 = 199.50, ROY009 4 × 55.00 = 220.00, ROY005 4 × 19.99 = 79.96; prezzi Royal IVA esclusa (499.46 + 8.1% = 539.92), corretti; la conferma non ha un totale. Errore: «Termine di consegna settimana n.16» invece della 52. Descrizioni abbreviate. Il numero V-065 è usato anche da StreetWear (Ceresio, PPI-27-55): documento diverso.
- PPI-24-41 Valmara→SpaceOffice (24.11, CHF 369.15): fattura SPA-080 del 10.12.2026, scadenza 09.01.2027, email 09:31. Stato «confermato» → «fatturato». Righe 42.96 + 280.00 + 18.40 = 341.36 + IVA 28.00 = CHF 369.35. Errori: prezzi dell'ordine (46.45 / 75.70 / 9.95, IVA inclusa) resi netti; IVA 28.00 invece di 27.65; 341.36 + 28.00 = 369.36, non 369.35; totale 369.35 invece di 369.15 (+0.20); contatto «Daniele Cattaneo» invece di Daniele Crivelli; numero fuori dal formato V-SPA-2026-xxx. Da contestare (ok di Alessio in sospeso), non pagata.
- PPI-16-13 Valmara→Sapori di casa (16.11, CHF 339.70): fattura/bollettino di consegna V-SAP-2026-061 del 10.12.2026, email «Ordine snack distributore» 10:51 (stesso numero della conferma del 27.11, non duplicata). Stato «confermato» → «fatturato». Righe 250.00 + 44.80 + 36.00 = CHF 330.80, IVA «-». Errori: prezzi abbassati rispetto all'ordine e alla conferma (256.50 / 11.50 / 1.55, IVA 2.6% inclusa), apparentemente resi netti senza aggiungere l'IVA; totale 330.80 invece di 339.70 (-8.90); «Via cantonale» minuscolo. IBAN CH93 6830 6508 6507 2433 1 corretto. Da contestare (ok in sospeso), non pagata.
- PPI-27-62 Ceresio→Sapori di casa, correzione: l'IBAN della fattura V-SAP-2026-068, CH93 6830 6508 6507 2443 1, è sbagliato; quello corretto di Sapori di casa (catalogo) è CH93 6830 6508 6507 2433 1. Aggiunto l'errore nella nota. Fattura non pagata: si può pagare solo con l'IBAN corretto o dopo chiarimenti.
- PPI-27-69 Valmara→Sportime (27.11, CHF 345.95): conferma V-SPO-2026-072 del 10.12.2026, «Vostro ordine del» 27.11.2026 corretto nel PDF, contatto Sportime Marco La Barbera, email 10:08 (finita nella posta indesiderata di Valmara, poi spostata in arrivo). Stato «ordinato» → «confermato». Righe SPO-010 1 × 216.20 e SPO-006 3 × 43.25 = 129.75; totale CHF 345.95 IVA 8.1% inclusa, corretto; settimana 52 corretta. Errori: refuso «Termina di consegna»; l'email dice «ordine del 23.11.2026» invece del 27.11 (dato riferito); descrizioni abbreviate (senza «3.05 m» e «misura 6 e 7»).

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/69/33/0 → 98/71/35/0**
- tutte le 23 aziende: **196/138/66/0 → 196/142/70/0**

## 10.12.2026 — Contestazione di Ceresio a Sportime (PPI-24-39) delle 12:28 registrata

Solo `dati.json` e `PLAN.md`. Backup: tag `backup-pre-10-12-contest-ceresio` (569b45c) e copia `/workspace/citta-backup-2026-12-10-contest-ceresio/`.

- PPI-24-39 Ceresio→Sportime (ordine del 24.11, CHF 578.00): nuova fase 10.12.2026 12:28, contestazione della fattura V-SPO-2026-054 inviata da Tipografia Ceresio (Laura Galli) a Sportime (sportime26@gmail.com), in risposta nella conversazione «Tappetini ed elastici per le pause attive», oggetto «Re: Tappetini ed elastici per le pause attive – URGENTE», con ricevuta di recapito. Chiede una fattura corretta con i 2 orologi fitness e il totale di CHF 578.00; pagamento sospeso fino ad allora.
- Nella nota: la fattura era stata inviata da Sportime dentro la conversazione del nuovo ordine del 09.12 (PPI-09-98), come verificato in Outlook. Tolta la frase «contestazione non ancora registrata». Stato «fatturato» invariato: fattura contestata, non pagata.

Contatori invariati: laboratorio **98/69/33/0**, tutte le 23 aziende **196/138/66/0**.

## 10.12.2026 — Documenti della casella Outlook di Tipografia Ceresio SA registrati

Letti i file in `/home/box/Downloads/` (copie in `/workspace/citta-ceresio-1012/pdf/`): documenti letti il 10.12 dalla casella Outlook di Ceresio, finora inaccessibile. Solo `dati.json` e `PLAN.md`. Backup: tag `backup-pre-10-12-ceresio` (2b62e38) e copia `/workspace/citta-backup-2026-12-10-ceresio/`.

- PPI-09-98 Ceresio→Sportime (ordine del 09.12, CHF 226.80): conferma V-SPO-2026-067 del 10.12.2026, email 11:33. Stato «ordinato» → «confermato». Righe SPO-025 6 × 21.65 = 129.90 e SPO-024 6 × 16.15 = 96.90, totale CHF 226.80 IVA inclusa, corretto; consegna settimana 52 corretta. Errori: refuso «Termina di consegna»; l'email dice «ordine del 04.11.2026» invece del 09.12 (dato riferito, email non vista; nel PDF la data è giusta); «Tappetino fitness rosso» invece di «Tappetino stretch/yoga rosso».
- PPI-24-39 Ceresio→Sportime (CHF 578.00): fattura V-SPO-2026-054 delle 08:45 già registrata con i suoi errori (set elastici al posto dei 2 orologi fitness, CHF 400.50 invece di 578.00, email con data ordine 16.11); PDF identico a quello già registrato, nessuna duplicazione. Aggiunta la fase 10.12.2026 11:53: risposta di Sportime che spiega solo una «confusione delle mail», senza correggere l'importo. La contestazione di Ceresio non è registrata (in attesa dell'orario di invio).
- PPI-27-62 Ceresio→Sapori di casa (ordine del 27.11, pranzo di Natale del 18.12, CHF 431.45): fattura/bollettino di consegna V-SAP-2026-068 del 10.12.2026, email 11:17. Stato «ordinato» → «fatturato». Righe e totale CHF 431.45 corretti (IVA 10.93 compresa), 30 giorni, IBAN corretto. Nessuna conferma d'ordine inviata (Sapori di casa si scusa nell'email): resta «Conferma d'ordine: no». Fattura ricevuta, da pagare, non pagata.
- PPI-30-76 Ceresio→SpaceOffice (30.11, CHF 332.40): conferma V-SPA-2026-087 del 10.12.2026, email 10:14 (Kaniwar Yousif). Stato «ordinato» → «confermato». Righe, quantità, prezzi e totale 332.40 corretti, consegna settimana 52 corretta. Descrizioni abbreviate (Cassettiera, Scaffale bianco senza misura/Kayar ecc.), refuso «nostgra».
- PPI-16-02 Ceresio→SpaceOffice (16.11, CHF 359.40): fattura SPA-075 del 10.12.2026, scadenza 09.01.2027, email 09:33. Stato «confermato» → «fatturato». Righe 1 × 238.00, 4 × 15.00 = 60.00, 3 × 11.30 = 33.90; 331.90 + IVA 27.00 = CHF 358.90. Errori: i prezzi dell'ordine (257.30 / 16.30 / 12.30, verificati sul bollettino del 16.11) sono IVA inclusa e la fattura li ha resi netti con arrotondamenti sbagliati; IVA 27.00 invece di 26.88; totale 358.90 invece di 359.40 (-0.50); numero «SPA-075» non nel formato V-SPA-2026-xxx. Fattura con errore, da contestare (ok di Alessio in sospeso), non pagata.
- PPI-27-55 Ceresio→StreetWear: conferma V-065 già registrata il 09.12 alle 08:00 (il file «Conferma d'ordine V-065 (2).pdf» è identico), nessuna modifica.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/66/31/0 → 98/69/33/0**
- tutte le 23 aziende: **196/132/62/0 → 196/138/66/0**

## 10.12.2026 — Nuova versione della V-053 (Morbio←StreetWear, PPI-23-34) registrata

Letto `/home/box/Downloads/Fattura V-053 (2).pdf` (la `(3)` è identica, stesso md5; copie in `/workspace/citta-v053b-1012/`). Intestata a Farmacia Morbio Sagl, Piazza Grande 1, 6834 Morbio Inferiore: è per Morbio. Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata, nessun bonifico. Backup prima di modificare: tag `backup-pre-10-12-v053b` (su ee282b0, pubblicato) e copia `/workspace/citta-backup-2026-12-10-v053b` con `ROLLBACK.md`.

- PPI-23-34: nuova versione della V-053 (data 03.12.2026, ordine 23.11.2026), risposta alla contestazione delle 09:53. Ora di ricezione: 11:41, **ora del download** del file (PDF creato alle 11:17; ora esatta dell'email non trovata).
- Righe: hoodie 69.95 + giubbotto 349.95 + beanie 19.95 = **Totale CHF 439.85**, uguale all'ordine; nessuna riga IVA (la versione delle 09:21 sottraeva l'IVA e indicava 406.89).
- Colori scritti a mano con penna blu: «blu/L» sulla hoodie, «rosso» sul beanie, sul giubbotto «Grigi…» (grigio); taglia M del giubbotto non indicata. Descrizioni stampate ancora in inglese.
- Beneficiario del conto ancora non indicato (IBAN CH93 6830 6632 6631 2445 5 c/o SuisBank Bellinzona, 30 giorni netto).
- La fase della versione delle 09:21 è marcata «superata dalla nuova versione scaricata alle 11:41». Stato «fatturato» (da pagare, non pagata).

Contatori invariati: laboratorio **98/66/31/0**, tutte le 23 aziende **196/132/62/0**.

## 10.12.2026 — Documenti delle 11:09–11:37 registrati (Cattaneo 062, Gottardo 068, Leventina SPA-082)

Letti i PDF in `/home/box/Downloads/` e `/workspace/ppi/controllo-2026-12-10/proton/cattaneo/` (copie in `/workspace/citta-docs11h-1012/pdf/`): nuova versione della conferma V-SPO-2026-062 (`Conferma d'ordine-V-SPO-062.pdf`, creata 11:27), conferma V-SPO-2026-068 (`Conferma d'ordine-V-SPO-068.pdf`), fattura SPA-082 (`Fattura Trasposti Leventina.pdf`), e la schermata `inviati-contestazione-062.png` (Posta inviata di Cattaneo: due «URGENTE – Conferma d'ordine V-SPO-2026-062 errata» alle 11:32 e 11:37). Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata. Backup prima di modificare: tag `backup-pre-10-12-docs-11h` (su 754a6cc, pubblicato) e copia `/workspace/citta-backup-2026-12-10-docs-11h` con `ROLLBACK.md`.

- PPI-27-54 Cattaneo→Sportime: fase 10.12.2026 11:28 nuova versione della conferma V-SPO-2026-062 (documento datato 03.12, ordine 27.11): 3 × 43.30 = 129.90 e 8 × 32.50 = 260.00, totale CHF 389.90 IVA inclusa, corretto. Resta la consegna settimana 49 invece della 51 e il refuso «Termina di consegna». La fase della contestazione delle 11:32 ora dice che è partita dopo la nuova versione delle 11:28, che non era ancora stata vista. Aggiunta la fase 11:37 della seconda contestazione (stesso testo, «Champions League» al posto di «Adidas»). Nota aggiornata. Stato invariato («confermato»).
- PPI-04-93 Gottardo→Sportime: conferma V-SPO-2026-068 del 10.12.2026, email 11:22. Stato «ordinato» → «confermato». Righe 419.60 + 129.90 + 80.75 = CHF 630.25 IVA inclusa, uguale all'ordine; consegna settimana 52 corretta. Differenze minori, non errori di importo: descrizioni abbreviate («Orologio fitness nero», «Tappetino fitness rosso», «Set elastici») e refuso «Termina di consegna».
- PPI-27-56 Leventina→SpaceOffice (unico ordine Leventina→SpaceOffice in dati.json): fattura SPA-082 del 10.12.2026, email 11:09, scadenza 09.01.2027. Stato «confermato» → «fatturato». Righe 220.00 + 75.00 + 42.96 + 24.90 = 362.86 + IVA 29.00 = 391.86, ma totale stampato 391.85; ordine CHF 392.95 IVA inclusa (-1.10). Prezzi unitari più bassi dell'ordine (220.00 / 15.00 / 42.96 / 24.90 invece di 238.00 / 16.30 / 46.45 / 27.00, circa i prezzi IVA esclusa); IVA 29.00 invece di 29.39 (8.1%); intestatario «Trasposti Leventina» (refuso, senza SA); SPA-008 «Armadio bianco» invece di «in metallo».

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/65/30/0 → 98/66/31/0**
- tutte le 23 aziende: **196/130/60/0 → 196/132/62/0**
- Gottardo passa a «confermato» (+1 proc per lato); Leventina passa a «fatturato» (+1 fatt per lato).

## 10.12.2026 — Contestazione V-SPO-2026-062 (Cattaneo→Sportime, PPI-27-54) registrata

Solo `dati.json`. Backup prima di modificare: tag `backup-pre-10-12-contest062` (su 7e735f8, pubblicato) e copia `/workspace/citta-backup-2026-12-10-contest062` con `ROLLBACK.md`.

- PPI-27-54 Falegnameria Cattaneo→Sportime: aggiunta la fase del 10.12.2026 alle 11:32 «contestazione V-SPO-2026-062 inviata da Falegnameria Cattaneo a Sportime alle 11:32 (urgente, toni decisi: prezzi unitari errati, totale 2'469.70 invece di 389.90, consegna sett. 49 invece della 51, specifiche mancanti, nessuna risposta sull'acconto; richiesta conferma corretta entro l'11.12)» e la stessa informazione in una frase in fondo alla nota. Stato invariato («confermato»).
- Contatori invariati: laboratorio **98/65/30/0**, tutte le 23 aziende **196/130/60/0**.

## 10.12.2026 — Cinque fatture delle 11:00 registrate

Letti i PDF in `/home/box/Downloads/` (copie in `/workspace/citta-fatture11-1012/pdf/`): `Fattura V-051 (2).pdf` (Royal Parfums, Morbio), `Fattura V-051 (2) (1).pdf` (StreetWear, Cattaneo, quarta versione), `Fattura Falegnameria Cattaneo SA.pdf` (SpaceOffice SPA-073), `Fattura Vivaio Morcote Sagl.pdf` (SpaceOffice SPA-074), `Fattura cliente - V-SPO-2026-058 Trasporti Leventina SA.pdf`. Confrontati con gli ordini in `dati.json` e con i bollettini in `/workspace/ppi/inviati/`. Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata, nessun bonifico. Backup prima di modificare: tag `backup-pre-10-12-fatture-11` (su abf7733, pubblicato) e copia `/workspace/citta-backup-2026-12-10-fatture-11` con `ROLLBACK.md`.

- PPI-16-08 Morbio←Royal Parfums, FV/2026/V-051 datata 10.12.2026, email 10:54: seconda versione della fattura del 03.12, stesse righe e totali (329.90 + IVA 26.72 = 356.62). **Corretta nel totale.** I prezzi dell'ordine sono IVA esclusa (email d'ordine: «CHF 329.90 più IVA, quindi CHF 356.62»): l'IVA è aggiunta correttamente. Indirizzo ora senza «Via». Errore: «Vostro ordine del» 26/11/2026 invece del 16.11.2026. Già fatturato; il bonifico autorizzato del 03.12 non è stato toccato.
- PPI-18-27 Cattaneo←StreetWear, quarta versione della V-051, email 11:02: righe separate 2 + 2 hoodie (139.90 + 139.90) e 2 beanie (39.90), Totale CHF 319.70, nessuna riga IVA, uguale all'ordine (bollettino «Prezzo IVA compresa»). **Colori e taglie ora indicati, ma scritti a mano** con penna blu: «nero/L», «nero/M», «giallo». Diventa la versione valida; la terza delle 10:33 è marcata «superata». Da pagare, non pagata.
- PPI-25-43 Cattaneo←SpaceOffice, SPA-073 del 10.12.2026, email 10:44, scadenza 09.01.2027. Stato «confermato» → «fatturato». **Errata:** prezzi unitari 213.00 / 15.00 / 5.00 / 11.30 invece di 230.50 / 16.30 / 5.50 / 12.30 (sono circa i prezzi IVA esclusa, arrotondati, mentre l'ordine è IVA inclusa); righe 304.30 + IVA 25.00 (8.1% = 24.65) = 329.30 invece di 330.00 (-0.70).
- PPI-25-46 Morcote←SpaceOffice, SPA-074 del 10.12.2026, email 10:52, scadenza 09.01.2027. Stato «confermato» → «fatturato». **Errata:** SPA-006 descritto «Stampante HP» invece di «Tavolo da ufficio grigio scuro 170x70 cm»; prezzi unitari 250.00 / 70.00 / 48.10 / 42.96 invece di 270.25 / 75.70 / 52.00 / 46.45 (circa IVA esclusa); righe 529.16 + IVA 43.00 (8.1% = 42.86) = 572.16, ma il totale stampato è 572.15 (1 centesimo); ordine 572.10 (+0.05).
- PPI-18-22 Leventina←Sportime, versione corretta della V-SPO-2026-058, risposta «URGENTE» delle 10:47: intestata a Trasporti Leventina SA, ordine 23/11/2026, entrambi ora giusti. 599.26 + IVA 48.54 = 647.80: **scomposizione corretta** del totale IVA inclusa (599.26 × 1.081 = 647.80), uguale all'ordine. Resta SPO-016 «Guanti da portieri Hockey bianchi» invece di «Guantoni hockey Bauer». La versione delle 09:03 è marcata «superata».

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/65/28/0 → 98/65/30/0**
- tutte le 23 aziende: **196/130/56/0 → 196/130/60/0**
- Il `fatt` sale di 2 per lato: SPA-073 e SPA-074 (PPI-25-43 e PPI-25-46 da «confermato» a «fatturato»). Le altre tre erano già fatturate. Acquisti 98; `aggiornato` 10.12.2026.

## 10.12.2026 — Terza versione della V-051 (Cattaneo) e contestazioni urgenti delle 09:51–09:53

Il PDF della terza versione (`Fattura V-051 (2).pdf`) **non è salvato** in `/home/box/Downloads/` né in `/workspace/ppi/`: l'ho letto da due schermate del visualizzatore PDF delle 10:38 (copie in `/workspace/citta-v051c-1012/img/`), dove il titolo è «Fattura V-051 (2).pdf». Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata, nessun bonifico. Backup prima di modificare: tag `backup-pre-10-12-v051c` (su 574a812, pubblicato) e copia `/workspace/citta-backup-2026-12-10-v051c` con `ROLLBACK.md`.

- PPI-18-27 Cattaneo←StreetWear:
  - Alle 09:52 Cattaneo ha inviato da Proton la contestazione urgente della seconda versione della V-051 (IVA sottratta, 295.74 invece di 319.70; descrizioni senza colore né taglia). Aggiunta come fase «contestazione …» del 10.12.2026 alle 09:52, come le contestazioni del 03.12.
  - Alle 10:33 StreetWear ha risposto (oggetto «Re: Felpe e berretti per apprendisti e posatori – URGENTE», testo vuoto) con la **terza versione della V-051**: data 03.12.2026, «Vostro ordine» 23.11.2026; STR-002 HOODIE HELLSTAR 4 × 69.95 = 279.80, STR-011 BEANIE SYNA WORLD 2 × 19.95 = 39.90, **Totale CHF 319.70**, uguale all'ordine, **nessuna riga IVA**; intestatario Falegnameria Cattaneo SA, Via dei Pini 33, 6710 Biasca (corretto); 30 giorni netto, IBAN CH93 6830 6632 6631 2445 5 c/o SuisBank Bellinzona, senza beneficiario né scadenza esplicita (30 giorni dal 03.12 = 02.01.2027).
  - **Descrizioni non complete:** ancora in inglese e senza colore né taglia; le due righe hoodie (2 in M e 2 in L, nere) restano unite in una sola da 4 pezzi e il beanie non dice giallo.
  - Registrata come la versione corretta che sostituisce le precedenti: le fasi della prima versione (03.12, CHF 345.60) e della seconda (10.12 09:03, CHF 295.74) portano ora «superata dalla terza versione del 10.12.2026». Stato «fatturato» (da pagare, non pagata); nessun bonifico registrato.
- PPI-18-22 Leventina→Sportime V-SPO-2026-058: fase «contestazione … inviata da Trasporti Leventina a Sportime alle 09:51» (urgente: intestatario «Trasporti Valentina SA», data ordine 24.11 invece del 23.11).
- PPI-23-34 Morbio←StreetWear V-053: fase «contestazione … inviata da Farmacia Morbio a StreetWear alle 09:53» (urgente: Totale IVA esclusa 406.89 invece di 439.85, beneficiario mancante, descrizioni senza colore e taglia).

Le contestazioni non sono un tipo del pannello Interazioni e non contengono le parole «pagato», «pagamento», «sollecito», «non», «no»: i contatori non cambiano.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/65/28/0 → 98/65/28/0** (invariati)
- tutte le 23 aziende: **196/130/56/0 → 196/130/56/0** (invariati)

## 10.12.2026 — Conferma Royal Parfums V-067 (Leventina) registrata

Letto il file `/home/box/Downloads/conferma d'ordine V-067.docx` (è un .docx, non un PDF; copia di lavoro e conversione in PDF in `/workspace/citta-royal067-1012/`), confrontato con l'ordine PPI-01-81 in `dati.json` e con il suo bollettino `/workspace/ppi/inviati/2026-11-30-pronti/11_PPI-01-81_Leventina_RoyalParfums/Bollettino_RoyalParfums_Leventina.pdf`. Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata. Backup prima di modificare: tag `backup-pre-10-12-royal067` (su 8cf930c, pubblicato) e copia `/workspace/citta-backup-2026-12-10-royal067` con `ROLLBACK.md`.

- PPI-01-81 Trasporti Leventina→Royal Parfums: conferma **V-067** datata 10.12.2026, email delle 09:52, persona di riferimento Royal Parfums Flavia Petrarca. Stato «ordinato» → «confermato». Consegna settimana 52 corretta. Cliente e indirizzo corretti.
- Data d'ordine: la conferma dice «Vostro ordine del 27.11.2026», ma l'unico ordine di Leventina a Royal Parfums è **PPI-01-81 del 01.12.2026** (inviato alle 08:52; bollettino datato Faido, 1.12.2026). Il 27.11 Leventina ha ordinato solo a SpaceOffice (PPI-27-56). Errore di data.
- Righe rispetto all'ordine/bollettino (ROY010 2 × 58.00 = 116.00; ROY004 2 × 49.99 = 99.98; ROY008 2 × 49.99 = 99.98; subtotale IVA esclusa 315.96; totale 341.55 IVA inclusa):
  - ROY010 «Jean Paul Gaultier»: quantità **3 invece di 2**, prezzo unitario 58.00 giusto, totale di riga **116.00** = quello di 2 pezzi (con 3 pezzi sarebbe 174.00). Quantità e totale di riga non coerenti.
  - ROY004 «Yves Saint Laurent» (Opio Nero) e ROY008 «Yves Saint Laurent» (Myself): quantità 2 giuste, prezzo unitario **49.90 invece di 49.99**, totali di riga **99.98 giusti** (2 × 49.99); 2 × 49.90 = 99.80.
  - Descrizioni abbreviate (ROY010 senza Le Male Le Parfum; ROY004 e ROY008 uguali, non distinguibili).
  - Somma dei totali di riga 315.96 = subtotale IVA esclusa del bollettino. Nessun totale complessivo, IVA o condizioni di pagamento (non è un errore).

Registrata anche come interazione (fase del 10.12.2026 con ora 09:52). Nell'evento nessuna delle parole «pagato», «pagamento», «sollecito», «non», «no».

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/64/28/0 → 98/65/28/0**
- tutte le 23 aziende: **196/128/56/0 → 196/130/56/0**
- Il `proc` sale di 1 per lato (PPI-01-81 da «ordinato» a «confermato»). Acquisti 98 (invariato); `aggiornato` 10.12.2026.

## 10.12.2026 — Documenti Morbio del 10.12 registrati (1 conferma SpaceOffice e 1 fattura StreetWear)

Letti i due PDF in `/home/box/Downloads/` (`Conferma d'ordine V-SPA-085.pdf`, `Fattura V-053 (1).pdf`; copie di lavoro in `/workspace/citta-morbio-1012/`). Nelle cartelle del controllo Proton (`/workspace/ppi/controllo-2026-12-10/proton/morbio/`) c'è solo il flyer NightWhisper del 07.12. Solo `dati.json` e `PLAN.md`. Nessuna e-mail inviata, nessun bonifico, nessuna contestazione. Backup prima di modificare: tag `backup-pre-10-12-morbio` (su f9ce7b6, pubblicato) e copia `/workspace/citta-backup-2026-12-10-morbio` con `ROLLBACK.md`.

- PPI-27-66 Farmacia Morbio→SpaceOffice: conferma **V-SPA-2026-085** datata 10.12.2026, email delle 09:22, «Vostro ordine del 27.11.2026». Stato «ordinato» → «confermato». Righe SPA-001 casettiera 2 × 100.00 = 200.00, SPA-007 scaffale bianco 2 × 52.00 = 104.00, SPA-008 armadio da ufficio 1 × 238.00 = 238.00, SPA-013 classificatori neri 4 × 16.30 = 65.20; totale CHF 607.20 IVA 8.1% inclusa, uguale all'ordine. Consegna settimana 52 corretta. Errori minori: indirizzo «Via Piazza Grande 1» (come la fattura Royal FV/2026/V-051 di Morbio), refuso «nostgra», descrizioni abbreviate.
- PPI-23-34 Farmacia Morbio←StreetWear: fattura **V-053** datata 03.12.2026, email delle 09:21, ordine del 23.11.2026. Intestatario e indirizzo corretti (Piazza Grande 1, 6834 Morbio Inferiore); numero V-053 (la contestata del 03.12 era la V-054 da CHF 475.48). Righe 69.95 + 19.95 + 349.95 = CHF 439.85, uguale all'ordine e alla conferma V-053, ma sotto IVA 8.1% CHF 32.96 e «Totale IVA esclusa» CHF 406.89 (439.85 − 32.96): IVA sottratta, stesso errore della seconda versione della V-051 di Cattaneo. Descrizioni in inglese senza colore né taglia. 30 giorni netto, IBAN CH93 6830 6632 6631 2445 5 c/o SuisBank Bellinzona, senza beneficiario esplicito. Registrata come **ancora errata, da contestare con l'ok di Alessio**; non accettata né pagata; stato resta «fatturato». La vecchia fase della V-054 non è stata marcata «superata», perché la nuova versione è ancora sbagliata.

Registrate anche come interazioni (fasi del 10.12.2026 con ora). Negli eventi nessuna delle parole «pagato», «pagamento», «sollecito», «non», «no».

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **98/63/28/0 → 98/64/28/0**
- tutte le 23 aziende: **196/126/56/0 → 196/128/56/0**
- Il `proc` sale di 1 per lato: PPI-27-66 passa da «ordinato» a «confermato». Il `fatt` non cambia (PPI-23-34 era già fatturato). Acquisti 98 (invariato); `aggiornato` 10.12.2026.

Da fare quando Alessio dà l'ok: contestare StreetWear V-053 Morbio (IVA sottratta, 406.89 invece di 439.85), oltre alle contestazioni già elencate sopra.

## 10.12.2026 — Documenti del 9 e 10.12 registrati (7 conferme e 8 fatture)

Letti i PDF in `/home/box/Downloads/` e `/workspace/ppi/controllo-2026-12-10/proton/` (copie di lavoro in `/workspace/citta-documenti-1012/pdf/`; le tre cartelle zip degli allegati email, estratte a parte, contengono le fatture Sportime 054, 056 e 058 con i bollettini) e `RIEPILOGO.md`. Solo `dati.json` e `PLAN.md`; `src/index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati (il rebuild produce un `index.html` nuovo ma dallo stesso sorgente). Nessuna e-mail inviata, nessun bonifico registrato. Backup prima di modificare: tag `backup-pre-10-12-documenti` e copia `/workspace/citta-backup-2026-12-10-documenti` con `ROLLBACK.md`.

Conferme StreetWear del 9.12.2026 (documenti datati 07.12 e 08.12; tutte con consegna settimana 50 invece della 52, due settimane dopo la conferma; nessuna ha un totale complessivo, le somme delle righe sono uguali agli ordini):

- PPI-01-79 Gottardo, V-060 alle 08:01 (da RIEPILOGO, «~08:01»), CHF 359.65; PDF diviso su 2 pagine.
- PPI-30-75 Rezzonico, V-061 alle 08:00, CHF 353.70; file `Conferma d'ordine V-061 (1).pdf` (quello senza «(1)» è un altro documento, creato il 03.12). Cintura senza colore.
- PPI-27-70 Monte Brè, V-062 alle 08:00 (RIEPILOGO), CHF 449.50.
- PPI-27-65 Riva Verbano, V-063 alle 08:01 di Zurigo (Outlook mostra 07:01: la casella è un'ora indietro, come nelle notifiche del 27.11 e 1.12; coerente con le altre quattro del blocco delle 08:00-08:01), CHF 359.60.
- PPI-27-60 Brenni, V-064 alle 08:00, CHF 569.65. Giubbotto STR-008 in XS invece di XL, refuso «Giubotto».
- PPI-27-55 Ceresio, V-065 alle 08:00, CHF 539.40. Refuso «Hoddie».

Conferma SpaceOffice del 10.12.2026:

- PPI-27-61 Monte Brè, V-SPA-2026-083 alle 08:50 (RIEPILOGO), PDF datato 03.12.2026, CHF 444.40 uguale all'ordine. Consegna settimana 52 invece della 51; refuso «nostgra»; descrizioni abbreviate.

Fatture del 10.12.2026 (scadenza 09.01.2027, 30 giorni dall'emissione; la V-SPO-2026-056 è datata 03.12, scadenza 02.01.2027):

- PPI-24-39 Ceresio←Sportime V-SPO-2026-054 alle 08:45, CHF 400.50 **invece di 578.00** dell'ordine: manca l'orologio fitness (2 × 104.90 = 209.80), al suo posto 2 set elastici (32.30). Il bollettino allegato elenca invece l'orologio. Data ordine 24/11 giusta nel PDF, l'email dice 16.11.
- PPI-23-32 Riva Verbano←Sportime V-SPO-2026-056 alle 08:54 di Zurigo (Outlook mostra 07:54; il PDF è stato creato alle 08:52), CHF 626.90, corretta e uguale all'ordine; fattura datata 03.12 ma arrivata il 10.12.
- PPI-18-30 Monte Brè←Sportime V-SPO-2026-057, CHF 361.15, corretta nel totale. Ora **non rilevata**: 08:57 = creazione del PDF (verso le 08:57). Descrizioni diverse dall'ordine («Orologio fitness nero», «Creatina glutamine zero»); il bollettino allegato è quello della V-SPO-2026-056 (merce di Riva Verbano). Data ordine 23/11 giusta nel PDF, l'email dice 16.11.
- PPI-18-22 Leventina←Sportime V-SPO-2026-058, CHF 647.80, corretta nel totale. Ora **non rilevata**: 09:03 = creazione del PDF (verso le 09:03; arrivata dopo il controllo Proton delle 09:00, che per Leventina non trovava nulla). Intestata a «Trasporti Valentina SA», data ordine 24/11 invece del 23.11 (l'email dice 16.11), «Guanti da portieri Hockey bianchi» invece di Guantoni Bauer.
- PPI-30-72 Fontana←Royal Parfums FV/2026/V-061 alle 08:52 di Zurigo (Outlook mostra 07:52; PDF creato alle 08:50), CHF 367.45 corretta; «Vostro ordine del» 03/12/2026 invece del 30.11 (il 03.12 è la conferma); descrizioni «Saint Laurent» doppie.
- PPI-30-77 Cattaneo←Royal Parfums FV/2026/V-059, CHF 596.71 (552.00 + IVA 44.71), corretta. Ora **non rilevata**: 08:41 = creazione del PDF.
- PPI-24-50 Verbano Tours←StreetWear V-055 **corretta** alle 08:45: CHF 619.65 uguale all'ordine (IVA 46.43 compresa, netto 573.22). Sostituisce la V-055 da 669.84 contestata il 03.12: la vecchia fase porta ora «superata dalla versione corretta del 10.12.2026». Restano righe senza colore e taglia e il giubbotto in inglese.
- PPI-18-27 Cattaneo←StreetWear V-051, seconda versione alle 09:03: **ancora errata**. Righe 319.70 uguali all'ordine, ma IVA 23.96 sottratta e «Totale IVA inclusa» CHF 295.74. Resta contestata e non accettata (la contestazione del 03.12 resta in cronologia); nessuna nuova contestazione inviata.

Registrate anche come interazioni (fasi del 09.12 e del 10.12 con ora): sul 09.12 6 conferme, sul 10.12 1 conferma e 8 fatture (replica di `eventiInterazioni`). Negli eventi nessuna delle parole «pagato», «pagamento», «sollecito», «non», «no».

Contatori (somma `ord/proc/fatt/pag`; il `proc` e il `fatt` crescono di 7 e 6 per lato):

- laboratorio (5 aziende esterne): **98/56/22/0 → 98/63/28/0**
- tutte le 23 aziende: **196/112/44/0 → 196/126/56/0**
- acquisti: 98 (invariato); `aggiornato` 10.12.2026
- Verificati con una replica Python di `contatoriDaAcquisti` (stessi numeri del file prima delle modifiche) e poi con la pagina in Chrome.

Da fare quando Alessio dà l'ok: contestare Sportime V-SPO-2026-054 (CHF 400.50 invece di 578.00) e V-SPO-2026-058 (intestatario) e V-SPO-2026-057 (bollettino sbagliato) e StreetWear V-051 (seconda versione ancora errata). Nessuna è stata inviata.

## 10.12.2026 — Ottavo zip di Alessio: compiti 138 (costruzione più veloce) e 139 (sblocco alle zebre)

Ottavo zip (10.12, ricevuto alle 07:49, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip8` (9a0b0af).

**Compito 138 — costruzione più veloce all’avvio** (piste ciclabili, cordoli, strisce bianche, filari di alberi, sedute nei marciapiedi). Il risultato dovrebbe restare lo stesso: si evitano calcoli e array ripetuti.
- Quote delle piste calcolate una volta per punto e riusate («quote pure riusate sui punti condivisi, solo durante questa costruzione»); i cordoli condividono le quote dei capi fra piano e facce verticali.
- Triangoli lontani dai tagli copiati senza costruire gli attributi per vertice; niente spread nei cicli.
- Indice a celle di 8 m per le sedute, così ogni triangolo del marciapiede controlla solo le sedute vicine.
- Liste di ostacoli e zebre per i filari preparate una sola volta.
- Tolta una variabile inutilizzata (`const rete=…`).

**Compito 139 — sblocco di pedoni e auto fermi alle zebre** (cambia il comportamento del traffico):
- Un pedone che attraversa da più di 12 s (bloccato da arredi o altri corpi) viene portato sul marciapiede d’arrivo. Commento: «sblocco di sicurezza. Se l'attraversamento dura troppo (pedone bloccato da arredi o da altri corpi, che oscilla di pochi cm e non fa mai scattare l'immobilità), lo si porta sul marciapiede d'arrivo…».
- Un’auto ferma al cordolo da più di 12 s, se nessuno sta attraversando quella zebra, riparte anche se ci sono pedoni in attesa sul cordolo. Commento: «la rinuncia dopo 12 s riguarda solo il cordolo; chi attraversa conserva sempre la precedenza».
- Un’auto già ferma per cedere il passo non viene più considerata come se stesse per accelerare sul pedone («un mezzo che cede già il passo non proietta una futura accelerazione sul pedone»).
- I pedoni usano lo stesso centro delle strisce delle auto («stesso centro delle strisce usato dalle precedenze delle auto»).

Nessuna modifica specifica per le Intel: il compito 138 può accorciare l’avvio anche sul PC di scuola, il 139 vale per tutti.

Verifica headless: nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende. GPU Intel UHD 630 simulata: unione «dopo», disegni circa 791, triangoli 1,25 M. GPU predefinita: unione «subito», disegni circa 199.

## 09.12.2026 — Settimo zip di Alessio: audit, due soglie di distanza allineate agli schermi grandi

Settimo zip del 09.12 (ricevuto alle 16:06, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip7` (070accd).

Rispetto alla versione pubblicata (070accd) cambiano solo due soglie, ora moltiplicate per il fattore degli schermi grandi `fattoreLOD()` dello zip 6:
1. **Animazione delle persone**: il salto dell’aggiornamento per le persone lontane (manichino rigido) passa da 45 m a 45 m × fattore. Commento: «PATCH 09.12 (audit): stessa soglia dei manichini».
2. **Dettagli piccoli**: in `disegnaDistanzaCitta` i dettagli vengono nascosti oltre 70 m × fattore invece di 70 m. Commento: «PATCH 09.12 (audit): oltre le soglie di auto/bici, niente buco 70–87 m».

Sulle Intel integrate, con `?leggera` e su Tesla il fattore resta ×1, quindi lì non cambia nulla. Il compito 137 (unione dopo l’avvio sulle Intel) resta com’era.

Verifica headless: nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende. GPU Intel UHD 630 simulata: unione «dopo», disegni circa 785, triangoli 1,25 M. GPU predefinita: unione «subito», disegni circa 200.

## 09.12.2026 — Sesto zip di Alessio: dettaglio a distanza più lontano sugli schermi grandi

Sesto zip del 09.12 (ricevuto alle 14:40, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip6` (19b31ed).

Rispetto alla versione pubblicata (19b31ed) cambia solo il dettaglio a distanza (LOD). Nuovo fattore `fattoreLOD()`: le soglie di distanza (45 m, 140 m, 320 m e i confini con isteresi di `livelloStatico125`) vengono moltiplicate per l’altezza della vista in px CSS divisa per 700 (minimo ×1, massimo ×1,8). Su un monitor alto 1200 px il fattore è circa ×1,7. Vale per i palazzi statici, le copie a blocchi di persone, bici, animali e auto, gli arredi delle aule e le etichette/insegne lontane.
**Intel integrata, `?leggera` e Tesla restano a ×1**: il PC di scuola non disegna di più.

Commento nuovo dello zip:
> «PATCH 09.12 (schermi grandi): su un monitor alto 1200 px una persona a 45 m è ancora alta ~45 px e la copia a blocchi si notava (Mac mini dell'utente). Le soglie crescono con l'altezza della vista in px CSS (700 px = ×1, massimo ×1,8). Intel integrata, ?leggera e Tesla restano a ×1: il PC di scuola non disegna di più.»

Il compito 137 (unione dopo l’avvio sulle Intel) resta com’era. Il profilo «grafica integrata» del bot resta tolto.

Verifica headless: nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende. GPU Intel UHD 630 simulata: unione «dopo», disegni circa 785, triangoli 1,25 M (originali). GPU predefinita: unione «subito», disegni circa 200.

## 09.12.2026 — Quinto zip di Alessio: compito 137, unione dei palazzi lontani dopo l’avvio sulle Intel

Quinto zip del 09.12 (ricevuto alle 12:03, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip5` (46e2870).

Cosa cambia rispetto alla versione pubblicata (46e2870):
- **Sulle Intel, in Automatico, l’unione dei palazzi lontani non si fa più all’avvio.** Parte 3 s dopo che la città è pronta e va avanti a piccoli passi: al massimo circa 4 ms di lavoro per fotogramma per la costruzione, poi il caricamento sulla GPU a pezzi (una compilazione asincrona alla volta, invii limitati per byte). Finché non è pronta, la città disegna tutti gli originali.
- **Sugli altri dispositivi** (Mac, Apple, PC non Intel) l’unione si fa subito all’avvio, come prima. Telefoni e tablet restano senza unione, come prima.
- **Nuovi comandi**: `?unione=dopo` (dopo l’avvio), `?unione=1` (subito), `?unione=0` (spenta). Nel pannello ⚙ la voce «Palazzi lontani uniti» dice «Automatico: dopo l’avvio su Intel».
- **Avanzamento**: in `?diag` compare «Unione: dopo (in corso N %)», «dopo (pronta)» o «dopo (errore; originali attivi)». Con `?debug` lo stato è in `__dbg.unione137`.
- **Misure della qualità adattiva**: sospese mentre lavora l’unione dopo l’avvio.
- Il codice dell’unione è stato riscritto in forma interrompibile (generatori con `yield`), «stesso algoritmo».

Commenti nuovi dello zip (tutti «PATCH 09.12 (compito 137)»): «scarta anche l'intervallo dopo l'ultimo fotogramma di lavoro», «avanzamento disponibile anche senza debug», «fuori dal render misurato e dopo il ripristino degli originali precedente», «stesso algoritmo, interrompibile anche dentro i lotti grandi», «recuperate prima del passaggio», «anche le aule opzionali si preparano prima del caricamento GPU», «l'avvio sincrono resta il predefinito sui dispositivi non Intel», «pause fra sorgenti, celle, LOD, istanze e parti dei mezzi», «fotografia iniziale, senza callback con lavoro pesante», «matrici della stessa posa anche se il mezzo si muove fra due pause», «stesso recupero interrompibile prima del passaggio», «le aggiunte intervenute nella costruzione entrano nei lotti prima della GPU», «finché questa coda non gira, il disegno usa tutti gli originali», «tetti per fotogramma, senza requestIdleCallback», «la scena di servizio condivide luci/foschia, senza cambiarne i genitori», «un prototipo ancora usato dagli originali non deve mai avere buffer incompleti», «(compito 137, revisione): stesso percorso del target FXAA (tone mapping e sRGB per materiale)», «una compilazione asincrona alla volta, poi invii limitati per byte e CPU», «precompila anche la variante lineare del render target», «nessuno stato del renderer resta modificato durante l'attesa asincrona», «Three conserva geometrie, attributi e proprietà dei buffer», «recupera anche le aggiunte avvenute mentre la GPU si preparava», «ripristino anche in caso di errore; le luci restano nella scena cittadina», «la scelta automatica rinvia il lavoro sulle Intel», «stato e misure disponibili soltanto con ?debug».
Tolti i vecchi commenti sull’unione: «PATCH 09.12 (sera): accesa anche sulle Intel…», «PATCH CLAUDE 01.12: sui PC della scuola (Intel integrata)…» e «PATCH CLAUDE 30.11 (telefoni)…» (il codice dei telefoni non cambia).

Il profilo «grafica integrata» del bot (scala a 10 gradini, anisotropia 2×, `?profilo=igpu|pieno`) resta tolto.

Verifica headless: nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende.
- GPU Intel UHD 630 simulata: modalità «dopo». Circa 80 s dopo l’avvio la costruzione era ancora al 21 % (macchina senza GPU vera, rendering software lento: sul PC di scuola va misurato). Disegni circa 775, triangoli 1,25 M, cioè gli originali.
- GPU predefinita (non Intel): modalità «subito», unione già fatta all’avvio (disegni circa 198).

## 09.12.2026 — Quarto zip di Alessio: unione dei palazzi lontani accesa anche sulle Intel

Quarto zip del 09.12 (ricevuto alle 11:12, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip4` (235dc86).

Rispetto alla versione pubblicata (235dc86) cambia un solo punto: la scelta automatica dell’unione dei palazzi lontani. Prima, su una GPU Intel, l’unione era spenta in automatico (`!(INTEGRATA || /Intel|Iris|UHD/i.test(...))`); ora è accesa per tutti (`true`). `?unione=1/0` e il pannello ⚙ continuano a poterla forzare. Il commento precedente («NON riaccenderla in automatico su Intel… Provato e tolto») è stato sostituito da questo:

> «PATCH 09.12 (sera): accesa anche sulle Intel. Il problema del 01.12 (buffer riscritti a ogni movimento) non c'è più dal compito 125. Misure Mac con GPU UHD 630 simulata, nostra versione: avvio senza blocchi in più; fermo 721 → 266 disegni, 1,64 → 0,62 M triangoli; in volo render CPU 5,3 → 3,5 ms, GPU 4,4 → 3,6 ms, nessun fotogramma lungo in 40 s. Il blocco di 2,9 s visto col profilo del bot veniva dalle sue altre modifiche, non da qui. Su Apple non cambia nulla (era già accesa). Resta esclusa la risoluzione sotto il 100 % sulle Intel: immagine sgranata (foto dell'utente, 09.12).»

Il resto del profilo «grafica integrata» del bot (scala a 10 gradini con risoluzione 85 %/75 %, anisotropia 2×, `?profilo=igpu|pieno`, scritta «profilo grafica integrata») resta tolto.

Verifica headless (GPU Intel UHD 630 simulata): nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende. Vista iniziale: 286 disegni e 0,50 M triangoli con l’unione accesa; 788 disegni e 1,25 M triangoli con `?unione=0`.

## 09.12.2026 — Terzo zip di Alessio: auto più veloci a calcolare la frenata davanti alle piste

Terzo zip del 09.12 (ricevuto alle 10:52, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip3` (98044b8).

Rispetto alla versione pubblicata (98044b8) cambiano solo due punti, nella funzione `limiteAutoPiste` (quanto un'auto deve frenare prima di un varco delle piste ciclabili o di una bici) e in `autoOccupaPista`. Commenti nuovi dello zip:

- «PATCH 09.12: la quota di un varco non cambia: calcolata una volta (quotaPista controlla sottopassi, ponti e rampe).» Nuova funzione `quotaVarcoOk(inc)`, che salva sul varco se la sua quota è tra −1 e 3.
- «PATCH 09.12: stesso risultato di prima, ma i valori fissi si calcolano una volta per auto e non a ognuno dei 90 passi. Sul PC di scuola (UHD 630) questa funzione da sola costava ~45 ms per fotogramma: quotaPista due volte per varco e per passo. Varchi e bici più lontani di 45 m + ingombri non possono essere toccati (il punto a distanza d dista al più d dall'auto).»

Cosa fa in pratica:
- la quota dei varchi si calcola una volta sola invece di due volte per varco e per passo;
- ingombro e larghezza dell'auto si calcolano una volta per auto;
- varchi e bici troppo lontani vengono scartati subito;
- posizione e orientamento delle bici candidate sono salvati in una cache (`bd`);
- il ciclo dei 90 passi si ferma appena non restano candidati.

Il profilo «grafica integrata» Intel, tolto con lo zip precedente, resta tolto (commento «NON riaccenderla in automatico su Intel» ancora presente).

Verifica headless (GPU Intel UHD 630 simulata, `?debug&fps&profilo=igpu`): nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende; disegni 788 e triangoli 1,25 M come nella versione precedente.

## 09.12.2026 — Zip di Alessio (versione di Claude): tolto il profilo «grafica integrata» Intel

Secondo zip del 09.12 (ricevuto alle 09:53, contiene solo `index.html` sorgente). Installato solo il codice. `dati.json`, `aziende.json` e i loghi restano quelli del repo. Backup: tag `backup-pre-09-12-zip2` (84a4c97, con il profilo Intel).

Lo zip è la versione 5db31ff del 09.12 (quella prima del profilo Intel) più un solo commento nuovo, vicino alla scelta dell’unione dei palazzi: «NON riaccenderla in automatico su Intel. Il profilo "perf Intel" del bot (09.12) lo faceva: sul Mac un blocco in più di 2,9 s all’avvio, sul PC di scuola il browser chiedeva se attendere. Provato e tolto. Anche la risoluzione sotto il 100 % sulle Intel resta esclusa: immagine sgranata (foto dell’utente, 09.12).»

Quindi il profilo «grafica integrata» del commit 84a4c97 è **tolto di proposito**, non perso per sbaglio, e non è stato rimesso:
- unione dei palazzi di nuovo spenta su Intel (disegni 788, triangoli 1,25 M, come prima del profilo);
- scala adattiva di nuovo a 8 gradini, senza i gradini a risoluzione 85 % e 75 %, senza la colonna FXAA e senza la chiave `cityLabLivelloIgpu1:`;
- anisotropia di nuovo fino a 4×;
- `?profilo=igpu` e `?profilo=pieno` non esistono più, e la scritta «profilo grafica integrata» non compare più.

Restano le modifiche della consegna 09.12 (5db31ff): qualità adattiva più stabile e ombre che non si riaccendono da sole. Se Alessio vuole di nuovo il profilo Intel, si ripristina dal tag `backup-pre-09-12-zip2`.

Verifica headless: nessun errore JS, 98 ordini / 56 processati / 22 fatture / 0 pagamenti, aggiornato 09.12.2026, 18 aziende.

## 09.12.2026 — Prestazioni sul PC di scuola: profilo «grafica integrata» (Intel UHD 630)

Richiesta di Alessio: la City Lab va bene sui dispositivi Apple, ma è lenta sul PC di scuola (Intel UHD Graphics 630). Modificato solo `index.html`. `dati.json`, `aziende.json` e i loghi non sono stati toccati. Sorgente annotato con `PATCH 09.12 (perf Intel)`. Backup: tag `backup-pre-perf-intel` (5db31ff).

Il nuovo profilo si attiva solo con GPU Intel/Iris/UHD su PC Windows/Linux. Mai su Mac, iPhone/iPad, Safari o renderer Apple/Metal: sui dispositivi Apple non cambia nulla.

1. **Palazzi lontani uniti anche su Intel**: il sistema di unione (spento su Intel dal 01.12) è di nuovo acceso. Il 01.12 era più lento perché riscriveva i buffer a ogni movimento; dal compito 125 (04.12) i palazzi hanno 3 livelli di dettaglio già pronti. Vista iniziale a 1920×1080: disegni 780 → 280, triangoli 1,25 M → 0,49 M. `?unione=0` o il pannello ⚙ lo rispengono.
2. **Scala adattiva a 10 gradini** (prima 8). Si parte come prima: risoluzione 100 %, persone 80 %, ombre, bordi lisci (FXAA). Scendendo, l’ordine è:
   - prima si toglie l’FXAA (nessuna ricompilazione e nessuno scatto);
   - poi le ombre, la foschia e le persone come prima;
   - solo se non basta ancora, due ultimi gradini a risoluzione 85 % e 75 % (−28 % e −44 % di pixel).
   
   Livello salvato con una chiave nuova, `cityLabLivelloIgpu1:`.
3. **Filtro anisotropo 2×** (prima 4×): meno letture di texture su strade e facciate inclinate.
4. **Indicazioni a schermo**: «profilo grafica integrata» compare nell’indicatore `?fps` / tasto F, in `?diag`, in `?perf` e nel pannello ⚙ («Automatico (grafica integrata)»).
5. **Prove**: `?profilo=igpu` forza il profilo, `?profilo=pieno` lo spegne (comportamento identico alla versione 5db31ff).

Verifica headless: nessun errore, 98/56/22/0, 09.12.2026, 18 aziende. Con `?profilo=pieno` e con GPU Apple simulata le misure sono identiche a prima.

## 09.12.2026 — Consegna: prestazioni sul PC di scuola (qualità adattiva, ombre, pozze di luce)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 5 ordini PPI-09-96–100 del 09.12 (commit 41bf207) restano quelli già registrati.

I commenti del sorgente sono datati 09.12 e non indicano un numero di compito. Comprende la consegna 08.12.

Cosa cambia, in breve:

1. **Qualità adattiva più stabile**: se la qualità sale e ricade subito, il divieto di risalire raddoppia a ogni ricaduta (1, 2, 4, 8 min, al massimo 15). Sul PC di scuola salire e ricadere ogni minuto cambiava la risoluzione di continuo e faceva scatti.
2. **Ombre**: se le ombre si spengono perché il computer è troppo lento, per quella visita non si riaccendono più da sole. Accenderle o spegnerle ricompila tutti i materiali e sui PC con grafica integrata blocca la pagina fino a circa 1 s.
3. **Pozze di luce**: non c’è più il giro dell’intera scena ogni 4 s (circa 27.750 oggetti, ~5 ms sul PC di scuola). Si controllano pochi figli della scena per fotogramma (persone, ciclisti, animali, auto parcheggiate).
4. **Velocità della simulazione**: la velocità resta giusta fino a 15 img/s; prima, sotto 20 img/s, tutto rallentava.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag`, `?unione=0` e `?fxaa=0|1` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **98/56/22/0**, tutte **196/112/44/0**. Acquisti: **98**. `aggiornato` 09.12.2026.

Backup per tornare alla versione 08.12 con gli ordini 09.12, senza force push: tag git `backup-pre-09-12` (commit `41bf207bea83f0d68bba679dc6f01c420ea43d15`) e copia in `/workspace/citta-backup-2026-12-09`.

```
cd /workspace/citta/site
git checkout backup-pre-09-12 -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-09/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 08.12 + ordini 09.12 (tag backup-pre-09-12)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.

## 09.12.2026 — Ordini PPI-09-96–100 (3 inviati, 2 programmati) e contatori aggiornati

Aggiunti in `dati.json` i 5 ordini del 09.12.2026, uno per ogni azienda di laboratorio (importi CHF 150–300 decisi da Alessio). Data 09.12.2026, stato «ordinato», conferma no, importo = totale del bollettino, `invio` all'orario di Zurigo (HH:MM) e `ora` nella fase «ordinato». PPI-09-97 è partito da Hotel Riva Verbano invece che da Libreria Vanoni (casella Vanoni bloccata). `index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **93/56/22/0 → 98/56/22/0**
- tutte le 23 aziende: **186/112/44/0 → 196/112/44/0**
- acquisti: **93 → 98**; `aggiornato` 09.12.2026

Orari di Zurigo: 96 Al Ponte→StreetWear 08:40 (inviato); 97 Riva Verbano→SpaceOffice 08:55 (programmato); 98 Ceresio→Sportime 08:47 (inviato); 99 Brenni→Royal Parfums 09:25 (programmato); 100 Fontana→Sapori di casa 08:46 (inviato). I due ordini programmati sono registrati con l'orario programmato, come gli ordini del 04.12.

## 08.12.2026 — Consegna: orologio della torre, asfalto della periferia, passaggi a livello e pozze di luce

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 e i contatori restano quelli già registrati.

I commenti del sorgente sono datati 08.12 ma non indicano un numero di compito. Comprende la consegna 07.12 notte (compiti 135–136).

Cosa cambia, in breve:

1. **Orologio della torre**: la retroilluminazione dei quadranti e il loro alone sono abbassati del 20 %, su richiesta dell’utente.
2. **Asfalto della periferia**: le strade asfaltate della periferia hanno lo stesso grigio scuro dell’asfalto cittadino.
3. **Passaggi a livello**: nei passaggi le rotaie restano visibili, a filo dell’asfalto; le gole scure accanto alle rotaie non si vedono più. Le barriere si chiudono 56 s prima che arrivi il treno, così il treno non si ferma mai davanti alle barriere.
4. **Pozze di luce a terra**: le pozze di lampioni, stazione e panchine stanno alla quota del marciapiede; veicoli, persone e animali sono disegnati dopo le pozze, così non prendono più un taglio netto sulle ruote. Nessun disegno in più.
5. **Secondo posto delle auto dei residenti**: il posto davanti al garage non cade più nel sedime della ferrovia (±6 m dai binari).

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag`, `?unione=0` e `?fxaa=0|1` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 07.12 notte (compiti 135–136, con i 10 ordini), senza force push: tag git `backup-pre-08-12` (commit `d5ecaba29fc91f41fd414c823088a7baeb30cd20`) e copia in `/workspace/citta-backup-2026-12-08`.

```
cd /workspace/citta/site
git checkout backup-pre-08-12 -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-08/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 07.12 notte (tag backup-pre-08-12)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 07.12.2026 notte — Consegna: sottopassi delle ciclabili, luci notturne della torre, cartelli e lago (compiti 135–136)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 e i contatori restano quelli già registrati.

Compiti 135 e 135c (sottopassi e raccordi delle piste ciclabili) e 136 (luci notturne della torre). Ci sono anche ritocchi senza numero: trombetta del bus, cartelli stradali, riflessi sul lago. Comprende la consegna 07.12 sera (compiti 131–134).

Cosa cambia, in breve:

1. **Sottopassi delle ciclabili (compiti 135 e 135c)**: alle tre curve l’anello ciclabile passa sotto la strada, alla stessa quota sotterranea; il quarto angolo conserva il ponte 110. Raccordi circolari, piccoli scivoli nei cordoli e due linee laterali bianche. I sottopassi sono sette, con gli stessi materiali.
2. **Luci notturne della torre (compito 136)**: di sera le facciate e il cornicione sono illuminati; i quadranti dell’orologio sono retroilluminati, con numeri e lancette scuri; otto piccoli fari a terra sul primo gradino. Queste luci restano separate dalla fusione a distanza.
3. **Trombetta del bus**: lo sfondo della decalcomania è trasparente, così sotto la trombetta si vede il giallo della carrozzeria.
4. **Cartelli stradali**: ogni tabella è larga quanto la scritta e parte dal palo verso la freccia, così il palo non copre il testo; Cinema e Stadio stanno sullo stesso palo, una tabella sopra l’altra; due facce separate, così da dietro la scritta non è a specchio.
5. **Lago**: di notte i riflessi dei lampioni si spengono sfumando, senza bordo netto; le increspature sono più morbide.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag`, `?unione=0` e `?fxaa=0|1` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 07.12 sera (compiti 131–134, con i 10 ordini), senza force push: tag git `backup-pre-07-12-notte` (commit `12fcacc0fdc5b435bcf5867b75449d2e36c15763`) e copia in `/workspace/citta-backup-2026-12-07-notte`.

```
cd /workspace/citta/site
git checkout backup-pre-07-12-notte -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-07-notte/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 07.12 sera (tag backup-pre-07-12-notte)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 07.12.2026 sera — Consegna: accessi sotterranei, trombetta, alberelli sull’anello e giochi in piazza (compiti 131–134)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 e i contatori restano quelli già registrati.

Compiti 131 (accessi sotterranei all’anello), 132 (trombetta AutoPostale e magazzino), 133 (alberelli sulle fasce dell’anello), 134 (giochi dei bambini in Piazza Grande). Non introduce un nuovo file di dati. Comprende anche la consegna 07.12 del pomeriggio (compiti 126–130).

Cosa cambia, in breve:

1. **Accessi sotterranei (compito 131)**: i quattro innesti a raso dell’anello diventano accessi sotterranei, con rampe e galleria; i pedoni camminano sul piano di sopra e nessuno entra nello scavo.
2. **Trombetta e magazzino (compito 132)**: la cornetta del bus è ricalcata sull’immagine AutoPostale; da lontano un magazzino aperto non mostra più le saracinesche abbassate.
3. **Alberelli sull’anello (compito 133)**: alberelli nelle fasce esterne dell’anello, escluso il lungolago; sedi anche nel lastricato perimetrale del centro.
4. **Giochi in Piazza Grande (compito 134)**: i bambini giocano a rincorrersi, a saltare la corda e alla campana a gesso, in zone libere lontano da mercato e passaggi.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag`, `?unione=0` e `?fxaa=0|1` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 07.12 del pomeriggio (compiti 126–130, con i 10 ordini), senza force push: tag git `backup-pre-07-12-sera` (commit `bbef78f57cda95f3a4abaf57dd0a6d87e09be19c`) e copia in `/workspace/citta-backup-2026-12-07-sera`.

```
cd /workspace/citta/site
git checkout backup-pre-07-12-sera -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-07-sera/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 07.12 (tag backup-pre-07-12-sera)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 07.12.2026 — Consegna: bordi lisci, stadio, cornette del bus, accessi e filari (compiti 126–130)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 e i contatori restano quelli già registrati.

Compiti 126 (bordi lisci / FXAA), 127 (divise e parcheggi dello stadio), 128 e 130 (cornette del bus postale e accessi alle case), 129 (filari sulle piste ciclabili). Non introduce un nuovo file di dati. Comprende anche le consegne del 04.12 (compiti 124 e 125).

Cosa cambia, in breve:

1. **Bordi lisci (compito 126)**: i bordi della scena 3D sono più puliti (MSAA su Apple, FXAA dove serve). Nel pannello ⚙ c’è l’opzione «Bordi lisci» (Automatico / Sì / No), salvata in questo browser; `?fxaa=0` o `?fxaa=1` nell’indirizzo ha la precedenza.
2. **Stadio (compito 127)**: i calciatori hanno le divise e i calzettoni della squadra, anche con le varianti di persone più semplici; nei parcheggi pieni le auto hanno cinque sagome cittadine.
3. **Bus e accessi (compiti 128 e 130)**: il bus ha le cornette da bus postale (come nella foto); gli accessi privati delle case seguono meglio la strada di casa.
4. **Filari (compito 129)**: alberi sottili lungo le fasce esterne delle piste ciclabili nei nuovi quartieri.

Mac, iPhone e iPad: come prima, con i bordi lisci del compito 126. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag` e `?unione=0` invariati; si aggiunge `?fxaa=0|1`.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 04.12 notte (compito 125, con i 10 ordini), senza force push: tag git `backup-pre-07-12` (commit `382b88311274ec1ee78c377404bd7220903e0d88`) e copia in `/workspace/citta-backup-2026-12-07`.

```
cd /workspace/citta/site
git checkout backup-pre-07-12 -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-07/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 04.12 notte (tag backup-pre-07-12)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 04.12.2026 notte — Consegna: distanze, foschia, ombre e gesto a due dita (compito 125)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 e i contatori restano quelli già registrati.

Compito 125: ritocchi di prestazione e di disegno a distanza (LOD, foschia, ombre) e correzione del gesto a due dita. Non introduce edifici o itinerari nuovi. Comprende anche i ritocchi Safari/prestazioni del compito 124.

Cosa cambia, in breve:

1. **Distanze e prestazioni**: oltre una certa distanza si disegna di meno (folla, persone, pedali, moti decorativi, riflessi sul lago); gli oggetti fermi della città sono raggruppati per zona e si aggiornano solo quando serve; le auto lontane spostano una sola matrice sulla scheda, senza ricalcolare i vertici.
2. **Foschia e cielo**: la foschia copre prima lo sfondo; attenua anche i fari dello stadio; la stazione resta luminosa con un alone più contenuto; il cielo resta visibile anche con il campo visivo ridotto; di giorno non c’è il passaggio della luna.
3. **Ombre e luci**: le ombre delle persone restano entro 130 m (anche dall’alto); il parcheggio del cinema è illuminato su tutti i lati; i tagli valgono solo al disegno (anche in qualità Leggera).
4. **Due dita**: il secondo dito non conta mai come un clic; alzando un dito dopo un gesto a due dita, quello rimasto riparte da dov’è ora.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F, `?diag` e `?unione=0` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 04.12 audit (compito 124, con i 10 ordini), senza force push: tag git `backup-pre-04-12-notte` (commit `3bf295e5701b2bfabc12ef87378fcf9c673e4d85`) e copia in `/workspace/citta-backup-2026-12-04-notte`.

```
cd /workspace/citta/site
git checkout backup-pre-04-12-notte -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-04-notte/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 04.12 audit (tag backup-pre-04-12-notte)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 04.12.2026 — Aggiornamenti dopo audit (compito 124)

Zip con solo `index.html` (nessun file di note o PLAN). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati. I 10 ordini PPI-04-86–95 restano quelli già registrati.

Compito 124 (audit): correzioni su Safari, prestazioni, sicurezza dei testi e orologio condiviso. Non introduce edifici o itinerari nuovi.

Cosa cambia, in breve:

1. **Safari**: niente animazione continua sopra la scena 3D (il luccichio del logo è spento su Safari); niente profondità logaritmica; pannelli più opachi e leggibili; gesti e puntatore più affidabili (cattura, pinch, un gesto annullato non conta come clic; i comandi della scena ignorano i campi in scrittura).
2. **Prestazioni**: gli oggetti nascosti non ricalcolano le matrici a ogni fotogramma; meno lavoro su transiti fermi, striscioni non visibili, minimappa, lotti vuoti e attraversamenti della scena; un solo calcolo delle date al secondo; memoria dei log limitata; il vecchio contatore di fotogrammi di produzione è stato tolto (resta la misura del pannello QA / F).
3. **Testi e loghi**: i colori devono essere esadecimali e non possono introdurre CSS o HTML; l’`onerror` dei loghi è assegnato in JavaScript, senza interpretare l’icona come HTML.
4. **Orologio condiviso**: la polizia e il traffico usano lo stesso tempo simulato; una scheda sospesa non consuma il tempo della pattuglia.

Mac, iPhone e iPad: come prima, con i ritocchi Safari del compito 124. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F e `?diag` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: laboratorio **93/56/22/0**, tutte **186/112/44/0**. Acquisti: **93**. `aggiornato` 04.12.2026.

Backup per tornare alla versione 04.12 sera (con i 10 ordini), senza force push: tag git `backup-pre-04-12-audit` (commit `6d3693f89d8fa93356c7671fabc62d8cdeeef373`) e copia in `/workspace/citta-backup-2026-12-04-audit`.

```
cd /workspace/citta/site
git checkout backup-pre-04-12-audit -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-04-audit/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 04.12 sera + ordini (tag backup-pre-04-12-audit)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi documenti.


## 04.12.2026 — Ordini inviati PPI-04-86–95 (verificati in Posta inviata) e contatori aggiornati

Aggiunti in `dati.json` i 10 ordini del 04.12.2026 effettivamente partiti (PPI-04-86–95, 2 per ogni azienda di laboratorio, importi CHF 600–740 decisi da Alessio). Data 04.12.2026, stato «ordinato», conferma no, importo = totale del bollettino, `invio` all'orario di Zurigo (HH:MM). `index.html` (ultimo commit ec70a5d), `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **83/56/22/0 → 93/56/22/0**
- tutte le 23 aziende: **166/112/44/0 → 186/112/44/0**
- acquisti: **83 → 93**; `aggiornato` 04.12.2026

Orari reali di Zurigo: 86 Bernasconi→StreetWear 17:43; 87 Al Ponte→SpaceOffice 17:44; 88 Verbano Tours→Sportime 17:46; 89 Riva Verbano→Royal Parfums 17:47; 90 Rezzonico→Sapori 17:49; 91 Valmara→StreetWear 17:52; 92 Lavizzari→SpaceOffice 17:54 (Outlook, ricevuta di recapito attiva); 93 Gottardo→Sportime 17:56; 94 Leventina→Sapori 17:58; 95 Morbio→Royal Parfums 18:01 (Proton, senza ricevuta di recapito).

## 04.12.2026 sera — Consegna: Safari e iPhone, polizia cantonale, bus elettrico, viale cinema e stadio, luci e ombre

Zip con solo `index.html` (nessun file di note). `assets/voci` non era nello zip e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati.

Compiti 115 (Safari e iPhone, Codex), 116/116b (polizia cantonale, Codex), 117 (misure e prestazioni, Codex), 118 (ombre, Codex), 119 (cinema, Codex), 120 (luci sulle panchine, Codex), 121 (lampioni, Codex), 122 (bus elettrico e ricarica, Codex), 123/123b (viale e passaggi a livello, Codex). Comprende anche ritocchi ai compiti 110, 112, 113 e 114 della mattina.

Cosa cambia, in breve:

1. **Telefoni e Safari**: la pagina si vede meglio su iPhone e iPad (aree sicure, schermo intero, avvio più affidabile anche sui Safari più vecchi).
2. **Polizia cantonale**: una pattuglia in SUV (livrea ticinese, due agenti) circola in città.
3. **Bus elettrico**: il bus urbano è elettrico, in stile bus postale; si ferma a ricaricarsi sotto un pantografo e mostra la linea a LED «1 Chiasso Stazione».
4. **Viale per cinema e stadio**: una strada alberata porta a cinema e stadio, con incrocio, cartelli e passaggi a livello quando passa il treno; ci sono anche le auto degli spettatori.
5. **Cinema**: si vede l'interno, una vetrata e il cartellone con il film in corso e il prossimo.
6. **Luci e ombre**: di sera si vedono meglio i lampioni e le panchine illuminate; le ombre seguono il sole in modo più coerente. Qualità e prestazioni sono state ritoccate (misura reale dei fotogrammi, auto in movimento non stampate nelle ombre fisse).

Mac, iPhone e iPad: come prima, con i miglioramenti Safari del compito 115. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F e `?diag` invariati.

`eventoFaseAcquisto` resta quello già in uso: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag`.

Contatori invariati: tutte **166/112/44/0** (somma città + laboratorio), laboratorio **83/56/22/0**.

Backup per tornare alla versione 04.12 della mattina, senza force push: tag git `backup-pre-04-12-sera` (commit `201e3ab92c7d62c6ce7019c04cf4980e772b0389`) e copia in `/workspace/citta-backup-2026-12-04-sera`.

```
cd /workspace/citta/site
git checkout backup-pre-04-12-sera -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-04-sera/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 04.12 mattina (tag backup-pre-04-12-sera)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`. Non ripristinare `dati.json` da quella copia se nel frattempo sono stati registrati nuovi ordini.

Verifiche headless nostre (Chrome + SwiftShader, dopo l'avvio, dati.json attuale): pagina caricata senza errori JS, tendina Aziende presente (Tutte + 5 di laboratorio + 18 della città), striscia laboratorio **83/56/22/0**.

Sorgente in `src/index.html` (backup della 04.12 mattina: `src/index.html.2026-12-04.bak`).

## 04.12.2026 — Consegna: ponte ciclabile, piste fino alla periferia, cinema, stadio, treno e stazione

Sostituisce `CityLab-consegna-03-12.zip` e include anche tutti gli aggiornamenti del 03.12. Nello zip c'erano solo `index.html` e `assets/voci`: `assets/voci` era già identico (114 file, stessi hash) e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati.

Compiti 110 (ponte, Codex), 111+114 (piste fino alla periferia e precedenze, Codex), 112 (cinema e stadio, Codex), 113 (treno e stazione, Gemini Neon).

Cosa cambia:

1. **Ponte ciclabile ad arco** sull'angolo est del lungolago, vicino alla Cartoleria: le bici passano sopra, le auto sotto (4,5 m liberi). L'attraversamento a raso è stato tolto.
2. **Piste ciclabili** prolungate fino all'inizio della periferia, con la precedenza su tutti gli attraversamenti. Le auto non si fermano più sopra la pista e le bici non passano più attraverso le auto.
3. **Cinema City Lab** con insegna luminosa, locandine e parcheggio. Spettacoli alle 17:30, 20:30 e 22:45.
4. **Stadio City Lab** con tribune, torri faro, tabellone e parcheggio grande. Partite il sabato e la domenica alle 15:00 e alle 20:30 (ora svizzera), con giocatori, pubblico e fari accesi la sera.
5. **Treno**: finestrini trasparenti con sedili e passeggeri; di sera l'interno è illuminato e il treno ha fari e fanali come le auto.
6. **Stazione** di sera e di notte: banchine, pensiline e insegna più illuminate, panchine illuminate, atrio visibile con biglietteria, tabellone e persone in attesa.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F e `?diag` invariati.

`eventoFaseAcquisto` (`includes` su «pagamento», «pagato», «fattura», «conferma», «sollecito») è identico alla versione 03.12: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag` e non compaiono come Pagamento o Fattura.

Contatori invariati: tutte **166/112/44/0** (somma città + laboratorio), laboratorio **83/56/22/0**.

Backup per tornare alla versione 03.12 (consegna + documenti del 3.12 registrati), senza force push: tag git `backup-pre-04-12` (commit `ab58d093b0b3aee73d2e85a6185438af467daf71`) e copia in `/workspace/citta-backup-2026-12-04`.

```
cd /workspace/citta/site
git checkout backup-pre-04-12 -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-04/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 03.12 (tag backup-pre-04-12)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`.

Verifiche headless nostre (Chrome + SwiftShader, dopo l'avvio, dati.json attuale): pagina caricata senza errori JS, `dati.json` letto (aggiornato 04.12.2026), tendina Aziende presente (Tutte + 5 di laboratorio + 18 della città), striscia laboratorio **83/56/22/0**. Nel sorgente ci sono il ponte ciclabile, il Cinema City Lab, lo Stadio City Lab, il treno e la stazione.

Da verificare: immagini al secondo (tasto F) sul PC della scuola, con tutte le novità.

Sorgente in `src/index.html` (backup della 03.12: `src/index.html.2026-12-03.bak`).

## 04.12.2026 — Documenti del 3.12 registrati (2 conferme, 1 conferma corretta e 9 fatture)

Letti i PDF in `/workspace/ppi/ricevute-2026-12-04/`. Solo `dati.json` e `PLAN.md`. `index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente. Nessuna e-mail di contestazione inviata (serve l'ok di Alessio). La casella di Bellavista non è stata controllata: il codice di verifica va a un indirizzo Outlook (`bo*****@outlook.com`) che non possiamo leggere.

Conferme:

- PPI-27-56 Leventina→SpaceOffice: conferma V-SPA-2026-082 del 3.12.2026 alle 11:42. Stato «confermato». Consegna sett. 51 corretta (due settimane dopo la conferma del 3.12, come le conferme SpaceOffice di Riva Verbano e Valmara dello stesso giorno). Totale CHF 392.95 IVA inclusa, uguale all'ordine (somma delle righe).
- PPI-17-09 Lavizzari→Royal Parfums: conferma V-54 del 3.12.2026 alle 09:16. Errori: consegna sett. 49 invece della 51; destinatario «Lavazzari»; senza totale.
- PPI-24-38 Lavizzari→SpaceOffice: corretta la fase della conferma V-SPA-2026-068 del 26.11.2026 alle 10:32 (prima: «PDF non scaricato, da controllare»). Righe ok; totale CHF 302.57 con IVA doppia (ordine CHF 279.90 già IVA inclusa); consegna sett. 49 invece della 50. Lo stato passa da «ordinato» a «fatturato» con la fattura sotto.

Fatture (tutte del 3.12.2026, scadenza 2.1.2027, 30 giorni netto):

- PPI-23-31 Bernasconi←Sapori di casa: V-SAP-2026-058 alle 11:58. Imponibile 321.96, IVA 10.78, totale con IVA 332.74. Errori: la cella «Totale IVA incl.» riporta 321.96 (manca l'IVA) e il logo mostra #VALUE!.
- PPI-16-18 Bernasconi←Sportime: V-SPO-2026-053 alle 11:44. Le righe sommano 346.50; la fattura indica 320.54 + IVA 25.96 = 346.50, ma il totale corretto sarebbe 374.57. Bollettino allegato intestato a Sportime, codici diversi, data d'ordine 19.11.
- PPI-16-24 Bernasconi←StreetWear: V-058 alle 10:40, CHF 313.11. Errori: intestatario «Falegnameria Bernasconi»; quantità scambiate (3 hoodie e 4 beanie invece di 4 e 3).
- PPI-17-03 Gottardo←SpaceOffice: SPA-066 alle 11:58, CHF 342.35. Errori: IVA 26.00 invece di 25.63; il totale corretto sarebbe 341.99.
- PPI-24-37 Brenni←Royal Parfums: FV/2026/V-053 alle 09:34, CHF 588.93, corretta (544.80 + IVA 8.1% 44.13).
- PPI-17-25 Valmara←StreetWear: V-052 alle 09:06, CHF 356.41 (329.70 + IVA 8.1% 26.71, calcoli corretti; ordine CHF 329.70 già IVA inclusa). Errori: mancano i colori; bollettino con ordine del 26.11 invece del 23.11.
- PPI-24-38 Lavizzari←SpaceOffice: SPA-068 alle 11:20, CHF 279.60. Errori: IVA 21.00 invece di 20.95; prezzi diversi dalla conferma (48.10, 92.50, 15.00, 24.90).
- PPI-17-09 Lavizzari←Royal Parfums: FV/2026/V-054 alle 09:19, CHF 349.14 (uguale all'ordine). Errori: prima versione con prezzi delle righe in €; seconda versione alle 10:57 con prezzi in CHF, resta il nome «Lavazzari».
- PPI-16-23 Lavizzari←StreetWear: V-057 alle 10:56, CHF 180.31. Errori: 1 pezzo per articolo invece di 2 (totale atteso CHF 333.60 senza IVA aggiunta); intestatario «Botique».

Registrate anche come interazioni (fasi del 03.12.2026 con ora; la conferma V-SPA-2026-068 ha data 26.11.2026 e ora 10:32).

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **83/53/13/0 → 83/56/22/0**
- tutte le 23 aziende: **166/106/26/0 → 166/112/44/0**
- acquisti: 83 (invariato); `aggiornato` 4.12.2026

Il `proc` sale di 3 per lato (laboratorio e città) perché PPI-27-56, PPI-24-38 e PPI-17-09 passano da «ordinato» a «confermato» o «fatturato». Il `fatt` sale di 9 per lato (le nove fatture).

## 03.12.2026 — Consegna: Interazioni, stazione, treno e ultraleggero, città più grande

Sostituisce `CityLab-consegna-01-12-scuola.zip` e include anche gli aggiornamenti del 30.11 e dell'01.12. Nello zip c'erano solo `index.html` e `assets/voci`: `assets/voci` era già identico e non è stato toccato. `dati.json`, `aziende.json` e i loghi non sono stati toccati.

Compiti 105 (Interazioni, Codex), 106 (stazione, treno e ultraleggero, Gemini Neon), 107/107b (città più grande, Codex), 108 (viaggiatori, Codex), 109 (ultraleggero acrobatico, Gemini Neon). Strumenti `strumenti/controlla.mjs` e `strumenti/zip-bot.sh`.

Cosa cambia:

1. **Interazioni**: le righe dell'elenco stanno nelle caselle (tipo in prima riga, «Da → A» in seconda); le date sono in una griglia ordinata; c'è la tendina **Aziende** («Tutte», poi laboratorio, poi città) che filtra elenco, conteggi, date e archi; sulle aziende di laboratorio c'è un solo logo invece di due.
2. **Città più grande**: 20 isolati nuovi a est e a ovest, nello stile del centro, con un parco e due circuiti di piste ciclabili. La città di prima resta identica.
3. **Stazione City Lab** a nord, ferrovia a due binari e galleria: un treno ad alta velocità passa ogni 1-2 minuti e una volta su due si ferma; alcuni passanti sono diventati viaggiatori (salgono e scendono). Il numero totale di persone resta uguale.
4. **Ultraleggero** con lo striscione «CITY LAB», ogni 1,5-3 minuti: arriva sopra le montagne, sorvola la città facendo due acrobazie, poi se ne va. Lo striscione segue la scia.
5. Treno e ultraleggero si possono cliccare e seguire con la telecamera. Con l'audio acceso si sentono.

Mac, iPhone e iPad: come prima. Pannello ⚙, `?q=`, `?leggera`, `?moodle`, `?fps`/F e `?diag` invariati.

`eventoFaseAcquisto` (`includes` su «pagamento», «pagato», «fattura», «conferma», «sollecito») è identico alla versione 01.12: le fasi «bonifico autorizzato…» e «contestazione…» non alzano il contatore `pag` e non compaiono come Pagamento o Fattura.

Contatori invariati: tutte **166/106/26/0** (somma città + laboratorio), laboratorio **83/53/13/0**.

Backup per tornare alla versione fluida 01.12 (PC della scuola), senza force push: tag git `backup-pre-03-12` (commit `6143d297b690af7fe5be88134f45a48173397952`) e copia in `/workspace/citta-backup-2026-12-03`.

```
cd /workspace/citta/site
git checkout backup-pre-03-12 -- index.html PLAN.md
cp /workspace/citta-backup-2026-12-03/src/index.html /workspace/citta/src/index.html
git add index.html PLAN.md
git commit -m "Ripristino versione 01.12 (tag backup-pre-03-12)"
git push origin main
```

In alternativa, se questo commit è ancora l'ultimo su main: `git revert --no-edit <questo-commit>` e poi lo stesso `cp` del sorgente e `git push origin main`.

Verifiche headless nostre (Chrome + SwiftShader, tela 1600×1000, dopo l'avvio, dati.json attuale): pagina caricata senza errori JS, `dati.json` letto (aggiornato 03.12.2026), tendina Aziende presente (Tutte + 5 di laboratorio + 18 della città), striscia e Riepilogo laboratorio **83/53/13/0**, totali di gruppo città e laboratorio **83/53/13/0** ciascuno. Interazioni del 03.12.2026: **23 eventi** (11 conferme, 12 fatture); bonifici autorizzati e contestazioni esclusi, come previsto. Avvisi «modello non caricato» solo nel controllo locale (il server HTTP faticava con tante richieste parallele; i file `.glb` sul sito ci sono).

Da verificare: immagini al secondo (tasto F) sul PC della scuola, con la città più grande.

Screenshot: `/workspace/citta/screens-2026-12-03/riepilogo.png`, `/workspace/citta/screens-2026-12-03/interazioni.png`.
Sorgente in `src/index.html` (backup della 01.12: `src/index.html.2026-12-01-scuola.bak`).

## 3.12.2026 — Bonifici autorizzati in SuisBank e contestazioni StreetWear

Registrati e autorizzati in SuisBank (non ancora eseguiti; lo stato resta «fatturato», il contatore `pag` non cambia):

- PPI-24-47 Vanoni→SpaceOffice SPA-070, CHF 318.80, esecuzione 15.12.2026 (autorizzato alle 16:35)
- PPI-16-08 Morbio→Royal Parfums FV/2026/V-051, CHF 356.62, esecuzione 10.12.2026 (16:45)
- PPI-17-20 Morbio→Sportime V-SPO-2026-052, CHF 304.20 invece di 340.20 (importo volutamente errato, mancano 36.00), esecuzione 10.12.2026 (16:45)
- PPI-17-19 Gottardo→Sportime V-SPO-2026-051, CHF 308.10, esecuzione 08.01.2027 (16:47)

Alle 16:50 quattro e-mail di contestazione a StreetWear (IVA aggiunta due volte; il bonifico partirà alla ricezione del documento corretto): PPI-24-40 Fontana (V-056), PPI-24-50 Verbano Tours (V-055), PPI-23-34 Morbio (V-054, anche indirizzo errato), PPI-18-27 Cattaneo (V-051).

Fasi aggiunte il 03.12.2026 con `ora`. Testo degli eventi senza le parole «pagamento», «pagato», «fattura», «conferma» o «sollecito»: in `src/index.html` (`eventoFaseAcquisto` usa `includes`) queste parole farebbero salire il contatore `pag`, classificare l'evento come fattura/conferma/pagamento o creare un'interazione «Pagamento» prima dell'esecuzione. Per questo si usa «bonifico autorizzato SuisBank CHF x, esecuzione GG.MM.AAAA» e «contestazione V-0xx: IVA doppia, bonifico alla ricezione del documento corretto». Le fasi restano visibili nella cronologia dell'acquisto; il pannello Interazioni non ha un tipo «bonifico autorizzato» o «contestazione», quindi questi eventi non appaiono come archi (è voluto, finché il bonifico non è eseguito).

Contatori invariati: tutte **166/106/26/0**, laboratorio **83/53/13/0**.

Da segnare come pagati quando i bonifici saranno eseguiti: 10.12 (PPI-16-08 e PPI-17-20), 15.12 (PPI-24-47), 08.01.2027 (PPI-17-19). In quel momento aggiornare lo stato, il contatore `pag` e l'evento (allora sì «pagato»).

Ancora da registrare in SuisBank, in attesa degli accessi SuisServices: PPI-18-10 Rezzonico→Royal V-055 CHF 323.94 (esecuzione 04.12.2026); PPI-18-05 Fontana→SpaceOffice SPA-067 CHF 312.25 (14.12.2026); PPI-16-07 Riva Verbano→Royal V-052 CHF 367.19 (28.12.2026); PPI-18-11 Ceresio→Royal V-057 CHF 562.12 (31.12.2026). StreetWear (Fontana V-056, Verbano Tours V-055, Morbio V-054, Cattaneo V-051) in attesa dei documenti corretti. PPI-17-26 Leventina→StreetWear V-047 in attesa dell'ok di Alessio.

## 3.12.2026 — Aggiunto PPI-24-41 (Valmara→SpaceOffice) con conferma V-SPA-2026-080

L'ordine del 24.11.2026 (CHF 369.15, 4 sedie Korel, orologio, 2 cestini) era stato inviato alle 16:40 da garage.valmara@outlook.com (email.md e bollettino in `/workspace/ppi/inviati/2026-11-23-pronti/25_PPI-24-41_Valmara_SpaceOffice/`) ma non era mai stato messo in `dati.json`. Aggiunto ora (data 24.11.2026, invio 2026-11-24 16:40) insieme alla conferma V-SPA-2026-080 arrivata il 03.12 alle 10:08: nota, fase con `ora` 10:08, stato «confermato», interazione il 03.12. Copia del PDF in `/workspace/ppi/ricevute-2026-12-03/valmara_spaceoffice_conferma-V-SPA-2026-080.pdf`.

Sulla conferma il totale CHF 369.15, le quantità, i prezzi e la consegna settimana 51 coincidono con l'ordine. Descrizioni abbreviate (sedia senza «ergonomica nera (Korel)», orologio senza «da scrivania, nero», cestino senza «Cestus 6 L»); refuso «nostgra». Cliente e indirizzo corretti. La mancanza di condizioni di pagamento non è un errore in conferma (il totale c'è ed è giusto).

Contatori (somma `ord/proc/fatt/pag`): tutte **164/104/26/0 → 166/106/26/0**; laboratorio **82/52/13/0 → 83/53/13/0**. Acquisti 82 → 83. Questo commit include anche il controllo delle 12:00 (5 conferme e 5 fatture già pronte in bozza).

## 3.12.2026 — Interazioni: ogni documento ricevuto va registrato anche nel pannello

Regola da oggi: quando si registra una conferma o una fattura in `dati.json`, va messa anche come interazione. Il pannello `#interazioniPanel` (solo lettura di `src/index.html`, niente modifiche a `build.js`) costruisce gli eventi da `acquisti`: l'ordine dalla `data` (o dalla fase «ordinato»), conferma e fattura dalla nota («Conferma d'ordine: sì, GG.MM.AAAA (riferimento)», «Fattura: …, GG.MM.AAAA») e dalle `fasi` il cui `evento` contiene «conferma»/«fattura». La data deve essere `GG.MM.AAAA` con giorno e mese a due cifre (`giornoAcquisto`): `3.12.2026` non compare. Conferma, fattura e sollecito hanno la freccia dal fornitore al cliente; ordine e pagamento dal cliente al fornitore. Il pannello raggruppa solo per giorno, non legge `ora`; l'ora di arrivo dell'email si registra comunque in `fasi[].ora` (e nel testo dell'evento) per la cronologia.

Corretto oggi: le 12 ricezioni del 3.12 (e le date «1.12.2026» degli ordini PPI-01-79–85, prima invisibili) sono passate a `03.12.2026` / `01.12.2026`. Sulle fasi di ricezione è stata aggiunta l'ora reale dell'email (Europe/Zurich): Fontana V-056 07:46, Verbano Tours V-055 09:15, Morbio StreetWear V-054 09:56, Cattaneo StreetWear V-051 10:22, Cattaneo Royal V-059 10:30, Ceresio Royal V-057 10:40 (CreationDate del PDF, nella finestra 10:35–11:05), Morcote Royal V-060 10:47 (docx 09:47 UTC), Cattaneo Sportime V-SPO-2026-062 11:03 (CreationDate), Morcote Sportime V-SPO-2026-063 11:14, Morbio Royal V-051 e Gottardo Sportime V-SPO-2026-051 11:37, Gottardo Sapori V-SAP-2026-064 11:39 (documento datato 02.12, evento il 03.12 perché è arrivato oggi). Verifica con una replica di `eventiInterazioni`: **12 interazioni il 03.12.2026** (5 conferme, 7 fatture), direzioni corrette, nessun doppione; il 01.12.2026 mostra i 7 ordini. `index.html` e `build.js` non sono stati toccati.

## 3.12.2026 — Conferme Sportime V-SPO-2026-063 (Morcote) e Sapori V-SAP-2026-064 (Gottardo); fatture Royal FV/2026/V-051 (Morbio) e Sportime V-SPO-2026-051 (Gottardo)

Documenti arrivati dopo le 11:05, copiati in `/workspace/ppi/ricevute-2026-12-03/` con nomi che non sovrascrivono `cattaneo_fattura-V-051.pdf` (StreetWear, già elaborata). Nessuna e-mail di risposta e nessun pagamento.

- PPI-01-82 Morcote→Sportime: conferma V-SPO-2026-063 del 3.12.2026. Stato «confermato». Totale CHF 335.20 (IVA 8.1% inclusa) e prezzi unitari (108.10, 43.25, 16.25) coincidono con il bollettino; non c'è l'errore di importo visto su Cattaneo V-SPO-2026-062. Errori: mancano taglia 42, misura 7 e taglia M; descrizioni diverse dal bollettino; consegna settimana 49 invece della 51; refusi «Vostro ordinel del» e «Termina di consegna». Cliente e indirizzo corretti. Nessun altro allegato Sportime in Downloads oltre a questa conferma.
- PPI-16-08 Morbio→Royal Parfums: fattura FV/2026/V-051 del 3.12.2026, CHF 356.62, scadenza 2.1.2027 (30 giorni netto). Stato «fatturato». I prezzi del bollettino sono IVA esclusa (329.90 + 8.1% 26.72 = 356.62): l'IVA è aggiunta correttamente, come sulla fattura Ceresio V-057. Errori: indirizzo «Via Piazza Grande 1» invece di Piazza Grande 1; descrizioni abbreviate; codici con trattino; e-mail nel piè royalparfums@gmail.com invece di royal.parfums2026@gmail.com. La conferma V-51 del 26.11 resta in nota.
- PPI-17-19 Gottardo→Sportime: fattura V-SPO-2026-051 del 3.12.2026, CHF 308.10, scadenza 2.1.2027. Stato «fatturato». I prezzi di riga del bollettino sono già IVA inclusa (129.90+129.75+48.45 = 308.10); netto 285.01 + IVA 23.09 = 308.10 è la scomposizione corretta del lordo, non un'IVA aggiunta. Errori: data ordine 16/11 invece del 17.11 (stesso errore della conferma); descrizioni senza Adidas/misura 5, misura 7 e Snowpea. Allegato: bollettino di consegna SuisGros n. 86068 del 21.11 intestato a Sportime, non a Gottardo (V/ordine 19.11; «Balle de basket Wilson»; refuso «piÃ¨ce»).
- PPI-27-52 Gottardo→Sapori di casa: conferma V-SAP-2026-064 datata 2.12.2026, ricevuta il 3.12 (file non citato nel primo controllo: è questa conferma Sapori). Stato «confermato». Corretta: consegna sett. 51, righe, prezzi e totale CHF 349.50 coincidono con l'ordine del 27.11. Descrizioni da listino o abbreviate (Chardonnay senza Borgogna, Panuozzo senza farcitura, Evian e San Benedetto senza 0.5 L).

`index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente. Acquisti invariati (82).

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **82/45/6/0 → 82/47/8/0**
- tutte le 23 aziende: **164/90/12/0 → 164/94/16/0**
- `aggiornato` resta 3.12.2026

## 3.12.2026 — Conferme Royal V-060 (Morcote) e Sportime V-SPO-2026-062 (Cattaneo), fattura Royal FV/2026/V-057 (Ceresio)

Documenti arrivati dopo le 10:35, copiati in `/workspace/ppi/ricevute-2026-12-03/`. Nessuna e-mail di risposta e nessun pagamento.

- PPI-27-58 Morcote→Royal Parfums: conferma V-060 del 3.12.2026 (docx; l'oggetto dell'email diceva «Fattura V-060», ma il documento è una conferma). Stato «confermato». Quantità, codici, prezzi unitari e totali di riga corretti (6×19.99 = 119.94, 2×55.00 = 110.00). Errori: descrizioni abbreviate («Victoria's Coconut», «Victoria's Vanilla», «Valentino»); consegna settimana 50 invece della 51 (14-18.12). La mancanza di totale, IVA e condizioni di pagamento in conferma non è un errore. Cliente e indirizzo corretti.
- PPI-27-54 Cattaneo→Sportime: conferma V-SPO-2026-062 del 3.12.2026. Stato «confermato». Errore grave di importo: sul bollettino i prezzi unitari sono CHF 43.30 (pallone, riga 129.90) e CHF 32.50 (parastinchi, riga 260.00), totale CHF 389.90 IVA inclusa; la conferma ha usato quei totali di riga come prezzo unitario (129.90×3 = 389.70 e 260.00×8 = 2'080.00), totale CHF 2'469.70. Anche: descrizioni senza «Adidas, misura 5» e «taglia unica»; consegna settimana 49 invece della 51; refuso «Termina di consegna». Cliente e indirizzo corretti.
- PPI-18-11 Ceresio→Royal Parfums: fattura FV/2026/V-057 del 3.12.2026, CHF 562.12, scadenza 2.1.2027 (30 giorni netto). Stato «fatturato». I 70.00 e 60.00 del bollettino sono IVA esclusa; 4×70 + 4×60 = 520.00 + IVA 8.1% 42.12 = 562.12, uguale all'ordine (non è il caso delle fatture StreetWear di oggi). Cliente, indirizzo e data ordine 23.11 corretti. Errori: descrizioni abbreviate; codici ROY-007/ROY-001 con trattino; e-mail nel piè di pagina royalparfums@gmail.com invece di royal.parfums2026@gmail.com. La conferma V-057 del 26.11 resta in nota.

`index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente. Acquisti invariati (82).

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **82/43/5/0 → 82/45/6/0**
- tutte le 23 aziende: **164/86/10/0 → 164/90/12/0**
- `aggiornato` resta 3.12.2026

## 3.12.2026 — Conferma Royal Parfums V-059 e fattura StreetWear V-051 (Cattaneo) e contatori aggiornati

Arrivate stamattina alle 10:22 e 10:30 nella casella Proton di Falegnameria Cattaneo, dopo il giro delle 9:58. PDF letti da `/home/box/Downloads/` (copie in `/workspace/ppi/ricevute-2026-12-03/`). Nessuna e-mail di risposta e nessun pagamento.

- PPI-30-77 Cattaneo→Royal Parfums: conferma V-059 del 3.12.2026 (ordine del 30.11, CHF 596.71). Stato «confermato». Errori verificati sul PDF: totali di riga uguali al prezzo unitario (CHF 58.00 / 70.00 / 55.00 invece di 232.00 / 210.00 / 110.00); descrizioni abbreviate (solo «Jean Paul Gaultier», «Paco Rabanne», «Valentino»); consegna settimana 16 invece della 51 (14-18.12, due settimane dopo la conferma). Quantità, codici e prezzi unitari corretti. La mancanza di totale, IVA e condizioni di pagamento in conferma non è un errore.
- PPI-18-27 Cattaneo→StreetWear: fattura V-051 del 3.12.2026, CHF 345.60, scadenza 2.1.2027 (30 giorni netto). Stato «fatturato». Cliente e indirizzo (Via dei Pini 33, 6710 Biasca) e numero fattura V-051 corretti; 4 hoodie 279.80 + 2 beanie 39.90 = 319.70, IVA 8.1% 25.90 calcolata giusta ma non andava aggiunta (ordine CHF 319.70 già IVA inclusa). Errori: IVA doppia; hoodie nero M×2 e L×2 fuse in una riga da 4 pezzi, senza colore né taglia; beanie senza colore (ordinati gialli). Nessun documento «merce». La conferma V-051 del 26.11 resta in nota (hoodie blu invece di nero, berretti senza colore, sett. 42).

`index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente. Acquisti invariati (82).

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **82/42/4/0 → 82/43/5/0**
- tutte le 23 aziende: **164/84/8/0 → 164/86/10/0**
- `aggiornato` resta 3.12.2026

## 3.12.2026 — Fatture StreetWear (Fontana V-056, Verbano Tours V-055, Morbio V-054) e contatori aggiornati

Ricevute oggi tre fatture da StreetWear SA (`streetwearcontact1@gmail.com`). Le conferme del 27.11 già presenti in `dati.json` (Sapori V-SAP-2026-60, 061 e 062; SpaceOffice V-SPA-2026-071–076; StreetWear V-057 e V-058) non sono state ritoccate. Nessun ordine nuovo aggiunto.

Aggiornati solo i tre acquisti già in `dati.json`, con nota e fase della fattura (stato «fatturato»), nello stesso stile di PPI-17-26:

- PPI-24-40 Fontana→StreetWear: fattura V-056 del 3.12.2026, CHF 215.93, scadenza 2.1.2027 (30 giorni netto). Errori: IVA 8.1% aggiunta su prezzi già IVA compresa (ordine CHF 199.75); mancano colore e taglia (hoodie Hellstar rosa, taglia S; beanie Syna World rosso). Conferma V-056 del 26.11 già registrata.
- PPI-24-50 Verbano Tours→StreetWear: fattura V-055 del 3.12.2026, CHF 669.84, scadenza 2.1.2027. Errori: IVA doppia (ordine CHF 619.65 già IVA inclusa); hoodie nero M×2 e L×1 fuse in una riga da 3 pezzi; mancano colore e taglia; giubbotto in inglese «JACKET WITH HOOD AND FUR». Conferma d'ordine: no.
- PPI-23-34 Morbio→StreetWear: fattura V-054 del 3.12.2026, CHF 475.48, scadenza 2.1.2027. Errori: numero V-054 invece di V-053 (la conferma del 26.11 era V-053); indirizzo «Pontile del Lungolago, 6900 Lugano» invece di Piazza Grande 1, 6834 Morbio Inferiore (indirizzo di Al Ponte); IVA doppia (ordine CHF 439.85 già IVA inclusa); mancano colore e taglia; giubbotto in inglese. Conferma V-053 del 26.11 già registrata.

Allegati «merce»: bollettini di consegna SuisGros intestati a StreetWear SA, non ai clienti (Fontana: solo pag. 2/3 e 3/3, manca la prima pagina; Verbano Tours n. 86138 del 28.11, V/ordine V-055 del 26.11 invece del 24.11; Morbio n. 86136 del 28.11, V/ordine V-053 del 26.11 invece del 23.11). `index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente. Nessuna e-mail inviata e nessun pagamento.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **82/41/1/0 → 82/42/4/0**
- tutte le 23 aziende: **164/82/2/0 → 164/84/8/0**
- acquisti: 82 (invariato); `aggiornato` 3.12.2026

Il `proc` sale di 1 lato laboratorio perché PPI-24-50 non aveva conferma e passa da «ordinato» a «fatturato».

## 01.12.2026 — Ordini inviati PPI-30-71–78 del 30.11.2026 (verificati in Posta inviata) e contatori aggiornati

Aggiunti in `dati.json` i 8 ordini del 30.11.2026 effettivamente partiti e non ancora presenti (PPI-30-71–78). Data 30.11.2026, stato «ordinato», conferma no, importo = totale del bollettino, `invio` all'orario di Zurigo. `index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **74/41/1/0 → 82/41/1/0**
- tutte le 23 aziende: **148/82/2/0 → 164/82/2/0**
- acquisti: **74 → 82**; `aggiornato` resta 1.12.2026

Orari di Zurigo: 71 Bernasconi→SpaceOffice 14:18; 72 Fontana→Royal Parfums 14:41 (Outlook mostra 13:41, casella su UTC); 73 Al Ponte→Sportime 15:03 (Outlook 14:03, UTC); 74 Morbio→Sapori 13:58 (Proton a mano); 75 Rezzonico→StreetWear 15:27; 76 Ceresio→SpaceOffice 15:49; 77 Cattaneo→Royal Parfums 13:59 (Proton a mano); 78 Lavizzari→Sportime 16:14. Nessun rimbalzo. Screenshot `_controlli/71,72,73,75,76,78-inviato.png`; 74 e 77 confermati nella chat del 30.11.


## 01.12.2026 — Ordini inviati PPI-01-79–85 (verificati in Posta inviata) e contatori aggiornati

Aggiunti in `dati.json` solo i 7 ordini del 1.12.2026 effettivamente partiti e non ancora presenti (PPI-01-79–85). Data 1.12.2026, stato «ordinato», conferma no, importo = totale del bollettino, `invio` all'orario di Zurigo. `index.html`, `aziende.json`, i loghi e `assets/voci` non sono stati toccati. Nessun rebuild del sorgente (la build offusca e cambierebbe `index.html`).

PPI-30-71–78 del 30.11 **non** sono in `dati.json`: in `/workspace/ppi/inviati/2026-11-30-pronti/` non c'è verifica di invio (nessuno screenshot `71..78-inviato.png`; `INVIO-OGGI-71-78.md` al 30.11 13:40 li lascia «pronto, non inviato»). Non aggiunti.

Contatori (somma `ord/proc/fatt/pag`):

- laboratorio (5 aziende esterne): **67/41/1/0 → 74/41/1/0**
- tutte le 23 aziende: **134/82/2/0 → 148/82/2/0**
- acquisti: **67 → 74**; `aggiornato` 1.12.2026

Orari: 79 Gottardo→StreetWear 08:19 (previsto 08:16); 80 Monte Brè→Sapori 08:34; 81 Leventina→Royal Parfums 08:52; 82 Morcote→Sportime 09:11; 83 Brenni→SpaceOffice 09:29; 84 Riva Verbano→Sapori e 85 Vanoni→StreetWear: in `invio` restano gli orari programmati di Zurigo 09:47 e 10:15. Outlook in Posta inviata mostra 08:47 e 09:15 (esattamente un'ora prima). Su Brenni, stessa interfaccia Outlook, l'orario coincide col programmato (09:29): la differenza su 84 e 85 è compatibile con il fuso della casella impostato su UTC (in dicembre Zurigo è UTC+1). Le caselle non sono state toccate.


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


## 3.12.2026 (controllo delle 12:00) — 5 conferme e 5 fatture nuove (dopo le 09:50)

Letto dalle caselle (sola lettura, nessuna risposta, nessun pagamento). Allegati in /home/box/Downloads. Nello spam solo «Offerta Natalizia SwissPhone», ignorata.

Conferme: PPI-30-72 Fontana→Royal V-061 (10:26, consegna sett. 16, totali di riga errati); PPI-27-59 Fontana→Sportime V-SPO-2026-064 (10:19, sett. 49); PPI-17-15 Fontana→Sapori V-SAP-2026-063 (10:37, corretta); PPI-01-80 Monte Brè→Sapori V-SAP-2026-065 (11:51, corretta, casella Tuta); PPI-27-51 Riva Verbano→SpaceOffice V-SPA-2026-081 (10:25, corretta).

Fatture: PPI-18-05 Fontana←SpaceOffice SPA-067 (312.25 invece di 312.90, IVA 23.00); PPI-24-47 Vanoni←SpaceOffice SPA-070 (318.80 invece di 320.10, SPA-012 a 11.30); PPI-16-07 Riva←Royal V-052 (367.19, corretta); PPI-18-10 Rezzonico←Royal V-055 (323.94, intestatario con refuso, righe arrotondate a 150); PPI-17-20 Farmacia Morbio←Sportime V-SPO-2026-052 (340.20, corretta nei totali, data ordine 16/11).

PPI-24-41 Valmara→SpaceOffice (ordine del 24.11, CHF 369.15, inviato alle 16:40, conferma V-SPA-2026-080 alle 10:08) mancava in dati.json ed è stato aggiunto con la conferma: descrizioni abbreviate, refuso «nostgra», consegna sett. 51 e totale CHF 369.15 corretti. Contatori tutte 164/104/26/0 → 166/106/26/0.

Contatori (tutte le 23 aziende): 164/94/16 → 164/104/26. Registrate anche come interazioni (fasi del 03.12.2026 con ora). Da controllare: fatture SpaceOffice (immagini scansionate, verifica riga per riga).

## 10.12.2026 (sera) — documenti di 8 caselle Outlook registrati

Letti tutti i documenti scaricati la sera dalle caselle Outlook di Fontana, Al Ponte, Rezzonico, Lavizzari, Bernasconi, Brenni, Vanoni e Bellavista (cartella /workspace/ppi/controllo-2026-12-10-sera/outlook). Nessuna risposta, nessun pagamento, nessuna contestazione.

Orari: le caselle Outlook di Fontana, Al Ponte e Vanoni mostrano l'ora un'ora indietro (UTC), verificato con l'ora di creazione dei PDF; registrata l'ora di Zurigo. Anche gli orari del 03.12 già registrati per queste tre caselle sono probabilmente un'ora indietro (non modificati).

Conferme nuove: PPI-30-73 Al Ponte←Sportime V-SPO-2026-071 (ok); PPI-04-87 Al Ponte←SpaceOffice V-SPA-2026-089 (ok); PPI-27-53 Al Ponte←Royal V-064 (consegna sett. 16); PPI-04-90 Rezzonico←Sapori V-SAP-2026-073 (sett. 43, «Partner SA»); PPI-27-64 Rezzonico←Sportime V-SPO-2026-073 (ok); PPI-30-78 Lavizzari←Sportime V-SPO-2026-070 (ok); PPI-04-92 Lavizzari←SpaceOffice V-SPA-2026-090 (ok); PPI-01-83 Brenni←SpaceOffice V-SPA-2026-088 (ordine del 30.11 invece del 01.12); PPI-30-71 Bernasconi←SpaceOffice V-SPA-2026-086 (ok); PPI-27-68 Bernasconi←Royal V-066 (riga Paco Rabanne 70.00 invece di 210.00, file .docx); PPI-01-85 Vanoni←StreetWear V-059 del 09.12 (sett. 50).

Fatture nuove: PPI-27-59 Fontana←Sportime V-SPO-2026-064 (335.70 ok); PPI-16-12 Al Ponte←Sapori V-SAP-2026-062 (336.30 ok); PPI-17-04 Al Ponte←SpaceOffice SPA-076 (318.20 invece di 318.70); PPI-16-01 Rezzonico←SpaceOffice SPA-071 (314.50 invece di 315.60, SPA-013 «Orologio digitale»); PPI-27-67 Brenni←Sapori V-SAP-2026-067 (569.40 ok, senza conferma); PPI-18-06 Brenni←SpaceOffice SPA-072 (593.20 invece di 593.90, descrizioni errate); PPI-18-21 Brenni←Sportime V-SPO-2026-059 (345.70 ok); PPI-25-44 Bellavista←Sportime V-SPO-2026-055 (in posta indesiderata, allegato non scaricabile, da verificare).

Correzioni e completamenti: PPI-24-40 Fontana←StreetWear fattura corretta V-056 (199.75, IVA doppia tolta); PPI-09-100 Fontana←Sapori: email con allegato sbagliato (vecchia conferma V-SAP-2026-063), conferma del 09.12 non ricevuta; IBAN sbagliato CH9368306505650424328 aggiunto alle fatture SpaceOffice del 03.12 SPA-067 (PPI-18-05), SPA-068 (PPI-24-38) e SPA-070 (PPI-24-47).

Contatori aggiornati secondo gli stati (ord = ordini, proc = confermati + fatturati, fatt = fatturati). Backup: tag backup-pre-10-12-sera-outlook e /workspace/citta-backup-2026-12-10-sera-outlook.
