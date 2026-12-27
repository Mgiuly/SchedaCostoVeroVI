# DESIGN — Progetto 3, scheda «costo vero»

Guida: Impeccable (direzione), con i token vincolanti di `DESIGN-COMUNE.md` v2. Fogli di stile copiati da `02-vendere-o-affittare/src/pagina.html` (stessi token, stessi componenti) più le regole specifiche della scheda in coda a `src/stile.css`.

- Pannello scuro #0D1F31: dati dell'annuncio e ipotesi dichiarate, con fonte e periodo sotto ogni ipotesi.
- Foglio bianco: costo vero, lettura da investitore o OHA-fit, posizionamento, avvertenze.
- Montserrat 600/700 e Open Sans; raggi 16/10/pillola; spaziature 8/16/24/32/48; contenitore 960px.
- Iframe: classe `embedded` e altezza via `postMessage({source:'gb-calcolatore', type:'height', height})`.
- Stampa: foglio di stile `@media print` su fondo bianco, pulsante nascosto, riga con data, codice e URL.
