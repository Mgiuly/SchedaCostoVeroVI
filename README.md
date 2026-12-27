# Scheda «costo vero» — Progetto 3

Template che produce, per un singolo annuncio di Giuliato&Battistin, un file HTML unico e autonomo con il costo vero dell'acquisto o dell'affitto, la lettura da investitore, il badge OHA-fit e il posizionamento rispetto a OMI e Borsino. Nessun server, nessun database. Pubblicato su GitHub (`Mgiuly/SchedaCostoVeroVI`) con approvazione di Marco del 27/12/2026; le pagine si servono con `https://rawcdn.githack.com/Mgiuly/SchedaCostoVeroVI/<hash completo del commit>/schede/<codice>.html`. Le schede `PROVA-…` contengono dati sintetici e portano `noindex`. L'inserimento di una scheda nel sito dell'agenzia resta un passo separato, da approvare.

## Generare una nuova scheda da un annuncio

1. Copiare `annunci/PROVA-VI-VENDITA.json` (vendita) o `annunci/PROVA-LONGARE-AFFITTO.json` (affitto) in `annunci/<codice gestionale>.json`.
2. Compilare i campi con i dati dell'annuncio pubblico: codice, URL della pagina annuncio sul sito, prezzo o canone, comune e zona, superficie commerciale, rendita e categoria catastale (vendita), tipologia, stato, classe APE (`"ape": {"esistente": false}` se non c'è APE), spese condominiali.
3. Compilare le ipotesi della scheda, ognuna con `fonte` e `periodo` obbligatori: `omi`, `borsino` (min/max, mai uniti), `notaio` (fascia min/max), `mutuo` (quota finanziata, tasso, anni), `investitore` (canone libero ipotizzato, parametri del concordato come nel Progetto 2, aliquote IMU, mesi di sfitto, costi annui) per la vendita; `depositoMesi` e `prassiProvvigione` per l'affitto.
4. `node build.mjs annunci/<codice>.json` → `schede/<codice>.html`. Il build si ferma se trova riferimenti esterni diversi da Google Fonts o «valutazione gratuita».
5. Aprire la scheda: se manca un parametro essenziale, o una fonte o un periodo, la scheda mostra in rosso l'elenco dei campi mancanti e nessun numero.
6. `node tests/controlli.mjs` sulle schede generate.

Il blocco `PARAMETRI` è in testa al file generato, con il codice del gestionale nel commento: si può correggere anche lì direttamente.

## Versione delle tabelle importate

`node importa.mjs` copia senza modifiche le tabelle e le logiche dai repository vicini e scrive `vendor/VERSIONE.json`.

| Origine | Commit | Contenuto | Verifica |
|---|---|---|---|
| 01-oha-fit-checker | f17d2f1 | `oha-config`, `oha-data`, `oha-logic` (IT073, in vigore 16/12/2026, ROE 0,9079) | 27/12/2026 |
| 02-vendere-o-affittare | 647d931 | `src/dati.js`, `src/motore.js` (Accordi territoriali città e provincia, cedolare, IMU, ATA) | 27/12/2026 |

Se una tabella cambia nei Progetti 1 o 2: commit là, poi `node importa.mjs`, `node tests/coerenza.mjs`, `node build.mjs`, commit qui.

Nuove in questo progetto, in `src/fisco-acquisto.js`: imposte d'acquisto (prezzo-valore, coefficienti 110/120, registro 2%/9% con minimo 1.000 €, ipotecaria e catastale 50 € fisse; regime IVA 4%/10%/22% con fisse 200 €). Fonti nel file.

## Schede di prova (dati sintetici)

### PROVA-VI-VENDITA — appartamento in vendita a Vicenza

Prezzo 185.000 €, 95 mq, rendita 800 €, A/2, venditore privato, prima casa.

- Prezzo-valore: 800 × 1,05 × 110 = 92.400 €; registro 2% = 1.848 €; ipotecaria e catastale 50 + 50; totale imposte 1.948 €.
- Stesso caso seconda casa (test): 800 × 1,05 × 120 = 100.800 €; registro 9% = 9.072 €; totale 9.172 €.
- Mutuo 80% (148.000 €) al 3% per 25 anni: rata 701,83 €. Al rogito 40.948 – 41.948 € (anticipo 37.000 + imposte + notaio 2.000–3.000). Ogni mese 821,83 €.
- Investitore: libero 750 € → lordo 4,86%; concordato Zona 2, 92,5 mq convenzionali, classe 71–100, fascia base 366–503 € → lordo 2,37–3,26%. Netti nella scheda, come scenario.
- Posizionamento: 1.947 €/mq; OMI sintetico 1.300–1.900 (sopra); Borsino sintetico 1.500–2.100 (dentro).

### PROVA-LONGARE-AFFITTO — appartamento in affitto a Longare

Canone 1.450 €, spese 90 €, deposito 1 mensilità, 120 mq.

- Ogni mese 1.540 €; all'ingresso 2.900 € (deposito e primo canone; provvigione esclusa).
- Provvigione in due righe distinte, decisione di Marco del 27/12/2026: la prassi USAG Italy (una mensilità più IVA), con fonte accanto, come prassi di mercato per il personale USA e non come tariffa dell'agenzia; la provvigione dell'agenzia solo con la formula «condizioni definite prima, insieme e per iscritto».
- OHA-fit sì. Con familiari: tutti i gradi (tetto minimo 1.450). Senza familiari: E-9, W-3, W-4, W-5, O-4, O-5…O-10. Al limite senza familiari (tetto 1.440, +0,7%): E-5…E-8, W-1, W-2, O-1…O-3. Identico a `OHA.ownerFit(1450)` del Progetto 1.

## Prove

- `node tests/casi.mjs` — 46 controlli: prezzo-valore prima e seconda casa, minimo di registro, IVA, mutuo, ingresso, posizionamento, OHA-fit, rifiuto dei parametri mancanti.
- `node tests/coerenza.mjs` — 15 confronti identici tra i file originali dei Progetti 1 e 2 e la scheda: `ownerFit` su 9 canoni (900–2.500), badge e deposito di Longare, `fascia` città e provincia (Longare), `annoAffitto` libero e concordato.
- `node tests/controlli.mjs` — 23 controlli: nessuna «valutazione gratuita», solo Google Fonts, blocco parametri in testa, < 80 KB (schede ~62 KB, in linea con il Progetto 2), protocollo iframe, provvigione solo come formula, OMI e Borsino non mediati, notaio come fascia, nessun rendimento garantito.

## Controlli post-build (27/12/2026)

Accessibilità secondo le Web Interface Guidelines di Vercel (snapshot 434b7f9) e animazioni secondo gli standard di Emil Kowalski. Correzioni applicate:

- Link «Vai alla scheda» per saltare al contenuto; `<main>` focalizzabile; `<noscript>` con avviso.
- `meta theme-color` #2C3E50; `text-wrap: balance` sui titoli di sezione; `touch-action: manipulation` sul pulsante.
- Numeri con `Intl.NumberFormat` e `useGrouping: 'always'` (1.848 €), con ripiego solo dove il browser non lo supporta.
- Messaggio di errore con l'indicazione di come correggere (file da compilare e comando di rigenerazione); codici con `translate="no"`.
- Stato hover per i link del pannello.
- Animazioni: rimossa l'entrata `reveal` ereditata e mai usata; spostamento in hover limitato a `(hover:hover) and (pointer:fine)`; pressione `scale(.97)` a 160 ms; con `prefers-reduced-motion` resta solo il cambio di colore.

Non applicate: Title Case, `&` e virgolette inglesi (testo italiano, CLAUDE.md); curva `--ease-out` cubic-bezier(.22,1,.36,1) mantenuta perché è il token comune delle utility pubblicate, vicinissima a quella degli standard (0.23,1,0.32,1). Esito animazioni: approvate dopo le correzioni (unico movimento: feedback del pulsante di stampa, azione rara, sotto i 300 ms, solo transform). Resa a 390 px (emulazione iPhone in Chrome): nessun elemento fuori schermo né scorrimento laterale; la prova su iPhone reale resta a Marco. Stampa corretta: fondo bianco anche nei margini, valori OMI e Borsino dentro i riquadri.

## Limiti noti

- OMI, Borsino, notaio, tasso e canone libero sono ipotesi della singola scheda, non tabelle centrali: la loro correttezza dipende da chi compila.
- Imposte: un'unica unità senza pertinenze separate; non gestiti credito d'imposta, vendita da impresa in esenzione IVA, agevolazioni under 36 o altre. Da verificare con il notaio.
- Il netto da investitore usa la cedolare secca (come il Progetto 2) e esclude la provvigione.
- Concordato: rendimento sulla base 2019 dell'Accordo; l'aggiornamento osservato sul calcolatore del Comune è mostrato a parte.
- OHA: i tetti dipendono dal cambio del periodo importato; il badge non sostituisce la conferma dell'Housing Office.
- L'unico link in uscita è la pagina dell'annuncio sul sito dell'agenzia (navigazione, non risorsa caricata).
