# Specifica CLI Perplexity — Progetto 3: Template scheda-immobile «costo vero»

Terzo passo, deciso da Marco il 26 dicembre 2026. Dipende dai Progetti 1 e 2: riusa le loro tabelle e le loro logiche, non le duplica con valori diversi.

## Regole comuni

Valgono integralmente le regole comuni della specifica del Progetto 1 (repository locale, commit a ogni passo, nessun dato inventato, pubblicazione solo dopo approvazione di Marco). Tetto crediti proposto per questo progetto: 10.000, con piano preventivo e stop in caso di superamento. Le tabelle OHA e le fasce dell'Accordo Territoriale vanno importate dai repository dei Progetti 1 e 2 con la loro fonte e data, in un unico blocco dati versionato: se una tabella si aggiorna là, si aggiorna anche qui, e il README dichiara la versione importata.

## Design obbligatorio (tutti i progetti)

Si applica il file `DESIGN-COMUNE.md`, ricavato dalle utility già pubblicate (Adeguamento ISTAT): sfondo #2C3E50, form su pannello #0D1F31, risultati su foglio bianco, primario #0F766E, accento #32D296, font Montserrat 600/700 e Open Sans, raggi 16px/10px/pillola, contenitore 960px, classe `embedded` in iframe (nasconde eyebrow e H1) e altezza via postMessage({source:'gb-calcolatore', type:'height', height}). Nessuna palette o guida generica diversa.

## Obiettivo

Un unico file HTML parametrico che, alimentato con i dati di un singolo annuncio dell'agenzia, produce la scheda «costo vero» di quell'immobile: non il prezzo e basta, ma quanto costa davvero comprarla o prenderla in affitto, e come si posiziona rispetto ai riferimenti pubblici. Un file per immobile, generato dal template con un blocco parametri in testa; nessun database, nessun server.

## Parametri dell'immobile (blocco in testa al file, unico punto da compilare)

Prezzo di vendita o canone mensile, comune e zona, superficie commerciale, rendita catastale, tipologia e stato, classe energetica dichiarata nell'APE, spese condominiali, riferimento annuncio (codice del gestionale) e URL della pagina annuncio sul sito dell'agenzia. Il template deve rifiutare in modo visibile, in fase di prova, i parametri mancanti essenziali invece di mostrare zeri.

## Funzioni richieste

1. Per la vendita — costo vero dell'acquisto: prezzo, imposte con sistema prezzo-valore dove applicabile (registro 2% prima casa e 9% seconda casa sul valore catastale, ipotecaria e catastale fisse; IVA dove il venditore è impresa, come regime alternativo dichiarato), notaio esclusivamente come fascia indicativa con avvertenza che le tariffe sono libere, provvigione di agenzia con la formula pubblica approvata «condizioni definite prima, insieme e per iscritto» senza importo rigido in pagina, rata di mutuo indicativa a tasso dichiarato come ipotesi. Totale di ingresso e costo mensile mostrati separatamente.
2. Per la vendita — lettura da investitore: rendimento lordo e netto stimato ai canoni libero e concordato della zona (tabelle del Progetto 2), presentato come scenario su ipotesi dichiarate, mai come rendimento promesso.
3. Per l'affitto — costo vero mensile e di ingresso: canone, spese, deposito, provvigione secondo la prassi dichiarata in pagina; e, dove il canone sta dentro i tetti DTMO, il badge «OHA-fit» con le fasce di grado raggiunte (tabelle del Progetto 1), in inglese e in italiano.
4. Posizionamento trasparente: prezzo al metro quadro dell'annuncio confrontato con l'intervallo OMI della zona e con il Borsino CCIAA di Vicenza, mostrati come tre valori distinti con fonte e periodo; nessun giudizio automatico «sottoprezzo» o «fuori mercato», solo la posizione dentro o fuori l'intervallo.
5. Generazione del riassunto stampabile: un pulsante produce la versione pulita della scheda (stampa/PDF del browser) con dati, fonti, data e avvertenze, sul modello «la utility produce un documento» emerso dall'analisi delle applicazioni di riferimento.
6. Avvertenze: valori indicativi sulle ipotesi dichiarate, imposte da verificare sul caso concreto, classe energetica solo se da APE esistente; nessun dato del venditore o del proprietario oltre a quelli dell'annuncio pubblico.

## Criteri di accettazione

- Due schede di prova documentate nel README generate dal template con dati sintetici: un appartamento in vendita a Vicenza e un appartamento in affitto a Longare con badge OHA-fit calcolato correttamente contro le tabelle del Progetto 1.
- Stessi input nei Progetti 1 e 2 e in questa scheda producono gli stessi risultati numerici (prova di coerenza incrociata documentata).
- Nessun importo di provvigione formalizzato in modo rigido; nessuna occorrenza di «valutazione gratuita»; nessun rendimento presentato come garantito.
- File unico autonomo per scheda, nessun riferimento esterno, dimensioni in linea con le altre utility; README con procedura di generazione di una nuova scheda da un annuncio, versione delle tabelle importate e limiti noti.
