/* Rendering della scheda: nessun calcolo qui, solo presentazione dei risultati del motore. */
(function () {
  var P = PARAMETRI, app = document.getElementById('app');
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // Intl con useGrouping 'always': it-IT di norma omette il punto a 4 cifre (1848). Ripiego manuale solo dove non supportato.
  var nf = function (d) {
    var f = new Intl.NumberFormat('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
    if (f.format(1848).indexOf('1.848') === 0) return f;
    return { format: function (x) { var p = Number(x).toFixed(d).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : ''); } };
  };
  var eur = function (x, d) { return nf(d == null ? 0 : d).format(x) + '\u00a0€'; };
  var eur2 = function (x) { return eur(x, 2); };
  var pct = function (x) { return nf(2).format(x) + '%'; };
  var dm = vendita0() ? 0 : 2;
  function vendita0() { return PARAMETRI.contratto === 'vendita'; }
  var mq = function (x, u) { return nf(dm).format(x) + (u ? '\u00a0' + u : ''); };
  var fonte = function (o) { return '<small>Fonte: ' + esc(o.fonte) + ' · periodo: ' + esc(o.periodo) + '</small>'; };
  var oggi = new Date().toLocaleDateString('it-IT');
  var R = CostoVero.calcola(P);

  if (R.errori) {
    document.getElementById('h1').textContent = 'Scheda non generabile';
    app.innerHTML = '<section class="errori" role="alert"><h2>Parametri essenziali mancanti o senza fonte</h2>'
      + '<p>La scheda non mostra numeri finché questi campi del blocco PARAMETRI non sono compilati. Completali in <code translate="no">annunci/' + esc(P && P.codiceGestionale || 'CODICE') + '.json</code> e rigenera con <code translate="no">node build.mjs</code>.</p><ul class="list">'
      + R.errori.map(function (e) { return '<li><code translate="no">' + esc(e) + '</code></li>'; }).join('') + '</ul></section>';
    return altezza();
  }

  var vendita = P.contratto === 'vendita';
  document.getElementById('h1').textContent = 'Quanto costa davvero ' + (vendita ? 'comprarla' : 'prenderla in affitto');
  document.getElementById('sub').textContent = P.tipologia + ' a ' + P.comune + ', ' + P.zona + ' · annuncio ' + P.codiceGestionale;
  var h = [];

  // --- Pannello scuro: dati dell'annuncio e ipotesi dichiarate ---
  var dd = function (t, v) { return '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>'; };
  h.push('<section class="panel" aria-labelledby="t-dati"><h2 id="t-dati">Dati dell’annuncio e ipotesi dichiarate</h2><dl class="dl">');
  h.push(dd(vendita ? 'Prezzo richiesto' : 'Canone mensile richiesto', vendita ? eur(P.prezzo) : eur(P.canoneMensile)));
  h.push(dd('Superficie commerciale', nf(0).format(P.superficieCommerciale) + ' mq'));
  h.push(dd('Comune e zona', esc(P.comune) + '<small>' + esc(P.zona) + '</small>'));
  h.push(dd('Tipologia e stato', esc(P.tipologia) + '<small>' + esc(P.stato) + '</small>'));
  h.push(dd('Classe energetica', P.ape.esistente ? esc(P.ape.classe) + '<small>da APE esistente</small>' : 'Non indicata<small>APE non disponibile: nessuna classe mostrata</small>'));
  h.push(dd('Spese condominiali', eur(P.speseCondominialiMensili) + ' al mese'));
  if (vendita) {
    h.push(dd('Rendita catastale', eur2(P.renditaCatastale) + '<small>categoria ' + esc(P.categoriaCatastale) + '</small>'));
    h.push(dd('Notaio (fascia)', eur(P.notaio.min) + ' – ' + eur(P.notaio.max) + fonte(P.notaio)));
    h.push(dd('Mutuo (ipotesi)', nf(0).format(P.mutuo.quotaFinanziataPct) + '% del prezzo, ' + nf(2).format(P.mutuo.tassoAnnuoPct) + '% annuo fisso, ' + P.mutuo.anni + ' anni' + fonte(P.mutuo)));
    h.push(dd('Canone libero (ipotesi)', eur(P.investitore.canoneLibero.mensile) + ' al mese' + fonte(P.investitore.canoneLibero)));
  } else {
    h.push(dd('Deposito cauzionale', nf(0).format(P.depositoMesi) + (P.depositoMesi === 1 ? ' mensilità' : ' mensilità')));
  }
  h.push(dd('Pagina dell’annuncio', '<a href="' + esc(P.urlAnnuncio) + '">' + esc(P.urlAnnuncio.replace(/^https:\/\//, '')) + '</a>'));
  h.push('</dl><div class="actions no-print"><button type="button" class="btn btn-primary" id="stampa">Stampa o salva in PDF</button></div></section>');

  // --- Foglio bianco ---
  h.push('<section class="results" aria-label="Risultati">');
  h.push('<p class="print-only sheet-note">Scheda generata il ' + oggi + ' · annuncio ' + esc(P.codiceGestionale) + ' · ' + esc(P.urlAnnuncio) + '</p>');

  if (vendita) {
    var A = R.acquisto, T = A.imposte;
    h.push('<h2>Costo vero dell’acquisto</h2><div class="split">');
    h.push('<div><p class="kicker">Da avere al rogito</p><span class="big">' + eur(A.ingresso.min) + ' – ' + eur(A.ingresso.max) + '</span><p class="sheet-note">Anticipo non finanziato, imposte e notaio. Provvigione esclusa.</p></div>');
    h.push('<div><p class="kicker">Ogni mese</p><span class="big">' + eur2(A.mensile) + '</span><p class="sheet-note">Rata indicativa del mutuo e spese condominiali.</p></div></div>');
    h.push('<div class="tbl-wrap"><table><thead><tr><th scope="col">Voce</th><th scope="col">Importo</th></tr></thead><tbody>');
    h.push('<tr><td>Prezzo richiesto</td><td>' + eur(P.prezzo) + '</td></tr>');
    h.push('<tr><td>Parte finanziata dal mutuo (ipotesi)<small>' + nf(0).format(P.mutuo.quotaFinanziataPct) + '% del prezzo</small></td><td>− ' + eur(A.mutuo.capitale) + '</td></tr>');
    h.push('<tr class="strong"><td>Anticipo non finanziato</td><td>' + eur(A.mutuo.anticipo) + '</td></tr>');
    if (T.regime === 'prezzo-valore') {
      h.push('<tr><td>Imposta di registro ' + nf(0).format(T.aliquota * 100) + '%<small>Prezzo-valore: rendita ' + eur2(P.renditaCatastale) + ' × 1,05 × ' + T.coefficiente + ' = valore catastale ' + eur(T.base) + (T.minimoApplicato ? '; si applica il minimo di 1.000 €' : '') + '</small></td><td>' + eur(T.registro) + '</td></tr>');
    } else {
      h.push('<tr><td>IVA ' + nf(0).format(T.aliquota * 100) + '% (venditore impresa)<small>Regime alternativo dichiarato: base il prezzo. Registro in misura fissa.</small></td><td>' + eur(T.iva) + '</td></tr>');
      h.push('<tr><td>Imposta di registro fissa</td><td>' + eur(T.registro) + '</td></tr>');
    }
    h.push('<tr><td>Imposta ipotecaria fissa</td><td>' + eur(T.ipotecaria) + '</td></tr><tr><td>Imposta catastale fissa</td><td>' + eur(T.catastale) + '</td></tr>');
    h.push('<tr class="strong"><td>Totale imposte' + (P.primaCasa ? '<small>con agevolazioni prima casa, se ne ricorrono i requisiti</small>' : '<small>seconda casa o senza agevolazioni</small>') + '</td><td>' + eur(T.totale) + '</td></tr>');
    h.push('<tr><td>Notaio<small>Fascia indicativa: le tariffe notarili sono libere, chiedete un preventivo scritto.</small></td><td>' + eur(A.notaio.min) + ' – ' + eur(A.notaio.max) + '</td></tr>');
    h.push('<tr><td>Provvigione d’agenzia</td><td>Condizioni definite prima, insieme e per iscritto</td></tr>');
    h.push('<tr><td>Rata mensile del mutuo (ipotesi)<small>' + eur(A.mutuo.capitale) + ' al ' + nf(2).format(P.mutuo.tassoAnnuoPct) + '% per ' + P.mutuo.anni + ' anni, rate costanti. Tasso ipotetico, non un’offerta di finanziamento.</small></td><td>' + eur2(A.mutuo.rata) + '</td></tr>');
    h.push('</tbody></table></div>');

    var I = R.investitore, F = I.fascia;
    h.push('<h2>Lettura da investitore: scenario, non promessa</h2>');
    h.push('<p class="sheet-note">Rendimenti calcolati sulle ipotesi dichiarate (canone, ' + P.investitore.mesiSfitto + ' mese/i di sfitto all’anno, IMU, costi, cedolare secca). Lordo: canone annuo su prezzo. Netto: incasso meno IMU, spese, costi e cedolare, su ' + eur(I.investito) + ' (prezzo, imposte e notaio a metà fascia; provvigione esclusa). Non è un rendimento garantito.</p>');
    h.push('<div class="tbl-wrap"><table><thead><tr><th scope="col">Scenario</th><th scope="col">Canone mensile</th><th scope="col">Lordo</th><th scope="col">Netto stimato</th></tr></thead><tbody>');
    var riga = function (n, s, nota) { return '<tr><td>' + n + '<small>' + nota + '</small></td><td>' + eur2(s.canone) + '</td><td>' + pct(s.lordoPct) + '</td><td>' + pct(s.nettoPct) + '<small>' + eur(s.netto) + ' l’anno</small></td></tr>'; };
    h.push(riga('Canone libero (4+4)', I.libero, 'cedolare ' + nf(0).format(I.libero.aliquotaCedolare * 100) + '% · ' + esc(P.investitore.canoneLibero.fonte)));
    if (I.concordato) {
      var nc = 'cedolare ' + nf(0).format(I.concordato.min.aliquotaCedolare * 100) + '% · Accordo territoriale, ' + esc(F.classe || '') + ', subfascia ' + F.subfascia + ', ' + F.baseDichiarata;
      h.push(riga('Concordato 3+2, minimo di fascia', I.concordato.min, nc));
      h.push(riga('Concordato 3+2, massimo di fascia', I.concordato.max, nc));
    } else h.push('<tr><td colspan="4">Concordato non calcolabile: ' + esc(F && F.errore || 'dati mancanti') + '</td></tr>');
    h.push('</tbody></table></div>');
    if (F && F.osservato) h.push('<p class="sheet-note">Il calcolatore del Comune di Vicenza applica un aggiornamento alle fasce 2019: ' + eur2(F.osservato.min) + ' – ' + eur2(F.osservato.max) + ' al mese. Qui il rendimento usa la base 2019 dell’Accordo.</p>');
  } else {
    var Af = R.affitto, O = Af.oha;
    h.push('<h2>Costo vero dell’affitto</h2><div class="split">');
    h.push('<div><p class="kicker">Ogni mese</p><span class="big">' + eur(Af.mensile) + '</span><p class="sheet-note">Canone ' + eur(P.canoneMensile) + ' e spese condominiali ' + eur(P.speseCondominialiMensili) + '. Utenze escluse.</p></div>');
    h.push('<div><p class="kicker">All’ingresso</p><span class="big">' + eur(Af.ingresso) + '</span><p class="sheet-note">Deposito ' + eur(Af.deposito) + ' e primo canone. Provvigione esclusa.</p></div></div>');
    h.push('<div class="tbl-wrap"><table><tbody>'
      + '<tr><td>Prassi di mercato per il personale USA<small>Prassi di mercato, non tariffa dell’agenzia. Fonte: ' + esc(P.prassiProvvigione.fonte) + ' · ' + esc(P.prassiProvvigione.periodo) + '</small></td><td>' + esc(P.prassiProvvigione.testo) + '</td></tr>'
      + '<tr><td>Provvigione d’agenzia</td><td>Condizioni definite prima, insieme e per iscritto</td></tr></tbody></table></div>');

    h.push('<h2>OHA-fit</h2>');
    var gr = function (list, dep) {
      return list.filter(function (x) { return x.hasDependents === dep; }).map(function (x) {
        var b = OHA_DATA.bands.filter(function (y) { return y.id === x.band; })[0]; return b.grades.map(function (g) { return '<span class="grado">' + g + '</span>'; }).join(', ');
      }).join(' · ') || '—';
    };
    if (O.fit) {
      h.push('<p><span class="badge">OHA-fit</span></p>');
      h.push('<p class="lang" lang="en"><b>EN</b> — The rent of ' + eur(P.canoneMensile) + ' is within the OHA rent cap for Vicenza (' + O.locality + ') for these pay grades.<br>With dependents: ' + gr(O.dentro, true) + '<br>Without dependents: ' + gr(O.dentro, false) + '</p>');
      h.push('<p class="lang"><b>IT</b> — Il canone di ' + eur(P.canoneMensile) + ' sta dentro il tetto OHA di Vicenza (' + O.locality + ') per questi gradi.<br>Con familiari: ' + gr(O.dentro, true) + '<br>Senza familiari: ' + gr(O.dentro, false) + '</p>');
    } else {
      h.push('<p><span class="badge no">Fuori dai tetti OHA</span></p><p class="lang" lang="en"><b>EN</b> — The rent is above every OHA rent cap for ' + O.locality + '.</p><p class="lang"><b>IT</b> — Il canone supera tutti i tetti OHA di ' + O.locality + '.</p>');
    }
    if (O.alLimite.length) h.push('<p class="sheet-note">Al limite, entro il 5% sopra il tetto / within 5% above the cap: con familiari ' + gr(O.alLimite, true) + '; senza familiari ' + gr(O.alLimite, false) + '.</p>');
    h.push('<p class="sheet-note">Tetti DTMO in vigore dal ' + new Date(O.effectiveDate).toLocaleDateString('it-IT') + ', verificati il ' + new Date(O.verifiedDate).toLocaleDateString('it-IT') + ', cambio ' + nf(4).format(O.roe) + ' €/$. I tetti cambiano con il cambio: verificare con l’Housing Office / confirm with the Housing Office.</p>');
  }

  // --- Posizionamento: tre valori distinti ---
  var Ps = R.posizione, u = Ps.unita;
  var dove = { dentro: 'dentro l’intervallo', sotto: 'sotto il minimo dell’intervallo', sopra: 'sopra il massimo dell’intervallo' };
  h.push('<h2>Posizionamento rispetto ai riferimenti pubblici</h2><div class="pos3">');
  h.push('<div><p class="kicker">Annuncio</p><span class="v">' + mq(Ps.annuncio, u) + '</span><small>' + (vendita ? 'prezzo' : 'canone') + ' / superficie commerciale</small></div>');
  h.push('<div><p class="kicker">OMI</p><span class="v">' + mq(Ps.omi.min, '') + '\u2009–\u2009' + mq(Ps.omi.max, u) + '</span><small>' + esc(Ps.omi.fonte) + ' · ' + esc(Ps.omi.periodo) + '</small><small><b>Annuncio ' + dove[Ps.omi.posizione] + '</b></small></div>');
  h.push('<div><p class="kicker">Borsino CCIAA Vicenza</p><span class="v">' + mq(Ps.borsino.min, '') + '\u2009–\u2009' + mq(Ps.borsino.max, u) + '</span><small>' + esc(Ps.borsino.fonte) + ' · ' + esc(Ps.borsino.periodo) + '</small><small><b>Annuncio ' + dove[Ps.borsino.posizione] + '</b></small></div></div>');
  h.push('<p class="sheet-note">I tre valori restano separati: OMI e Borsino usano metodi, zone e periodi diversi e non vengono mediati. La posizione dice solo se il valore dell’annuncio cade dentro o fuori ciascun intervallo, non se il prezzo è giusto.</p>');

  // --- Avvertenze ---
  h.push('<h2>Avvertenze</h2><ul class="list">');
  h.push('<li>Valori indicativi, calcolati sulle ipotesi dichiarate in questa scheda; non sono consulenza fiscale né offerta di finanziamento.</li>');
  if (vendita) h.push('<li>Imposte da verificare sul caso concreto con il notaio: requisiti prima casa, pertinenze, regime del venditore, eventuale credito d’imposta.</li>');
  h.push('<li>La classe energetica è riportata solo se risulta da un APE esistente.</li>');
  h.push('<li>La scheda contiene solo dati dell’annuncio pubblico; nessun dato del venditore o del proprietario.</li>');
  h.push('<li>Tabelle importate: OHA ' + esc(VERSIONE_DATI.progetto1.oha.locality) + ' (Progetto 1, ' + esc(VERSIONE_DATI.progetto1.commit) + '); Accordi territoriali e fiscalità della locazione (Progetto 2, ' + esc(VERSIONE_DATI.progetto2.commit) + ', verificato il ' + esc(VERSIONE_DATI.progetto2.verificatoIl) + ')' + (vendita ? '. Imposte d’acquisto: ' + esc(FISCO_ACQUISTO.fonte.replace(/\.$/, '')) : '') + '.</li>');
  h.push('</ul><p class="sheet-note">Giuliato&amp;Battistin agenzia immobiliare · Corso SS. Felice e Fortunato 29, 36100 Vicenza · mgiuliato@giuliatobattistin.it</p>');
  h.push('</section>');

  app.innerHTML = h.join('');
  document.getElementById('stampa').addEventListener('click', function () { window.print(); });
  altezza();

  // Altezza dinamica nell'iframe — stesso protocollo delle utility pubblicate
  function altezza() {
    if (window.parent === window) return;
    var last = 0;
    var send = function () {
      var height = Math.ceil(document.body.getBoundingClientRect().height);
      if (height && height !== last) { last = height; window.parent.postMessage({ source: 'gb-calcolatore', type: 'height', height: height }, '*'); }
    };
    if ('ResizeObserver' in window) new ResizeObserver(send).observe(document.body);
    window.addEventListener('load', send); send();
  }
})();
