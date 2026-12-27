/* Motore della scheda «costo vero» — funzioni pure. Usa FISCO_ACQUISTO, Motore (Progetto 2), OHA e OHA_DATA (Progetto 1). */
var CostoVero = (function () {
  var F = FISCO_ACQUISTO;
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  var vuoto = function (x) { return x === undefined || x === null || x === ''; };
  var pos = function (x) { return typeof x === 'number' && isFinite(x) && x > 0; };

  /* Validazione: restituisce l'elenco dei parametri essenziali mancanti o non validi. */
  function valida(P) {
    var e = [];
    var req = function (cond, nome) { if (!cond) e.push(nome); };
    var fonte = function (o, nome) {
      if (!o) { e.push(nome); return; }
      if (vuoto(o.fonte)) e.push(nome + '.fonte');
      if (vuoto(o.periodo)) e.push(nome + '.periodo');
    };
    var intervallo = function (o, nome) {
      fonte(o, nome);
      if (o) { req(pos(o.min), nome + '.min'); req(pos(o.max) && o.max >= o.min, nome + '.max'); }
    };
    req(P && (P.contratto === 'vendita' || P.contratto === 'affitto'), 'contratto (vendita | affitto)');
    if (!P) return e;
    req(!vuoto(P.codiceGestionale), 'codiceGestionale');
    req(/^https:\/\//.test(P.urlAnnuncio || ''), 'urlAnnuncio (https://…)');
    req(!vuoto(P.comune), 'comune'); req(!vuoto(P.zona), 'zona');
    req(pos(P.superficieCommerciale), 'superficieCommerciale');
    req(!vuoto(P.tipologia), 'tipologia'); req(!vuoto(P.stato), 'stato');
    req(typeof P.speseCondominialiMensili === 'number' && P.speseCondominialiMensili >= 0, 'speseCondominialiMensili');
    req(P.ape && (P.ape.esistente === false || !vuoto(P.ape.classe)), 'ape (classe, oppure esistente: false)');
    intervallo(P.omi, 'omi'); intervallo(P.borsino, 'borsino');
    if (P.contratto === 'vendita') {
      req(pos(P.prezzo), 'prezzo');
      req(pos(P.renditaCatastale), 'renditaCatastale');
      req(!vuoto(P.categoriaCatastale), 'categoriaCatastale');
      req(P.venditore === 'privato' || P.venditore === 'impresa', 'venditore (privato | impresa)');
      intervallo(P.notaio, 'notaio');
      fonte(P.mutuo, 'mutuo');
      if (P.mutuo) { req(pos(P.mutuo.tassoAnnuoPct), 'mutuo.tassoAnnuoPct'); req(pos(P.mutuo.anni), 'mutuo.anni'); req(pos(P.mutuo.quotaFinanziataPct) && P.mutuo.quotaFinanziataPct <= 100, 'mutuo.quotaFinanziataPct'); }
      var I = P.investitore;
      if (!I) e.push('investitore');
      else {
        fonte(I.canoneLibero, 'investitore.canoneLibero');
        if (I.canoneLibero) req(pos(I.canoneLibero.mensile), 'investitore.canoneLibero.mensile');
        req(I.concordato && I.concordato.area, 'investitore.concordato');
        fonte(I.imu, 'investitore.imu');
        if (I.imu) req(pos(I.imu.aliquotaLiberoPct) && pos(I.imu.aliquotaConcordatoPct), 'investitore.imu.aliquote');
        req(typeof I.mesiSfitto === 'number', 'investitore.mesiSfitto');
      }
    } else if (P.contratto === 'affitto') {
      req(pos(P.canoneMensile), 'canoneMensile');
      req(pos(P.depositoMesi), 'depositoMesi');
      fonte(P.prassiProvvigione, 'prassiProvvigione');
      if (P.prassiProvvigione) req(!vuoto(P.prassiProvvigione.testo), 'prassiProvvigione.testo');
    }
    return e;
  }

  /* Imposte d'acquisto. Privato: prezzo-valore (registro sul valore catastale). Impresa: IVA come regime alternativo dichiarato. */
  function imposte(P) {
    var pc = !!P.primaCasa;
    if (P.venditore === 'impresa') {
      var lusso = /^A\/?(1|8|9)$/.test(P.categoriaCatastale.replace(/\s/g, ''));
      var al = lusso ? F.iva.lusso : (pc ? F.iva.primaCasa : F.iva.altro);
      var iva = r2(P.prezzo * al);
      return { regime: 'iva', aliquota: al, base: P.prezzo, iva: iva, registro: F.fisseIva.registro, ipotecaria: F.fisseIva.ipotecaria, catastale: F.fisseIva.catastale,
               totale: r2(iva + F.fisseIva.registro + F.fisseIva.ipotecaria + F.fisseIva.catastale) };
    }
    var coeff = pc ? F.coefficiente.primaCasa : F.coefficiente.altro;
    var base = r2(P.renditaCatastale * F.rivalutazioneRendita * coeff);
    var al2 = pc ? F.registro.primaCasa : F.registro.altro;
    var registro = Math.max(F.registro.minimo, r2(base * al2));
    return { regime: 'prezzo-valore', coefficiente: coeff, base: base, aliquota: al2, registro: registro, minimoApplicato: registro === F.registro.minimo && base * al2 < F.registro.minimo,
             ipotecaria: F.fisseRegistro.ipotecaria, catastale: F.fisseRegistro.catastale,
             totale: r2(registro + F.fisseRegistro.ipotecaria + F.fisseRegistro.catastale) };
  }

  /* Rata a rate costanti (ammortamento francese) su ipotesi dichiarate. */
  function mutuo(prezzo, m) {
    var cap = r2(prezzo * m.quotaFinanziataPct / 100), i = m.tassoAnnuoPct / 100 / 12, n = m.anni * 12;
    var rata = i ? cap * i / (1 - Math.pow(1 + i, -n)) : cap / n;
    return { capitale: cap, anticipo: r2(prezzo - cap), rata: r2(rata), mesi: n };
  }

  function acquisto(P) {
    var t = imposte(P), mu = mutuo(P.prezzo, P.mutuo);
    var ingresso = { min: r2(mu.anticipo + t.totale + P.notaio.min), max: r2(mu.anticipo + t.totale + P.notaio.max) };
    return { imposte: t, mutuo: mu, notaio: { min: P.notaio.min, max: P.notaio.max },
             ingresso: ingresso,                                    // anticipo + imposte + notaio; provvigione esclusa (definita per iscritto)
             mensile: r2(mu.rata + P.speseCondominialiMensili) };   // rata + spese condominiali
  }

  /* Lettura da investitore: scenario su ipotesi dichiarate, non rendimento promesso. */
  function investitore(P, acq) {
    var I = P.investitore, sc = I.costiAnnui || {};
    var stato = Motore.statoComune(I.concordato.area, I.concordato.comune, false);
    var fx = Motore.fascia(I.concordato);
    var investito = r2(P.prezzo + acq.imposte.totale + (P.notaio.min + P.notaio.max) / 2);
    var anno = function (regime, canone) {
      var a = Motore.annoAffitto({ regime: regime, canoneMensile: canone, mesiSfitto: I.mesiSfitto, rendita: P.renditaCatastale,
        aliquotaImu: regime === 'concordato' ? I.imu.aliquotaConcordatoPct : I.imu.aliquotaLiberoPct,
        condominio: P.speseCondominialiMensili * 12, manutenzione: sc.manutenzione || 0, assicurazione: sc.assicurazione || 0,
        ata: stato.ata, cedolare10: stato.cedolareConcordato10 });
      return { canone: canone, lordoPct: r2(canone * 12 / P.prezzo * 100), nettoPct: r2(a.cedolare.netto / investito * 100), netto: a.cedolare.netto, aliquotaCedolare: a.cedolare.aliquota, anno: a };
    };
    var out = { investito: investito, stato: stato, libero: anno('libero', I.canoneLibero.mensile), fascia: fx };
    if (fx && !fx.errore) out.concordato = { min: anno('concordato', fx.base.min), max: anno('concordato', fx.base.max) };
    return out;
  }

  /* Affitto: costo di ingresso e mensile; provvigione solo come prassi dichiarata, senza importo. Badge OHA-fit dal Progetto 1. */
  function affitto(P) {
    var dep = r2(P.canoneMensile * P.depositoMesi);
    var fit = OHA.ownerFit(P.canoneMensile);
    return { mensile: r2(P.canoneMensile + P.speseCondominialiMensili), deposito: dep, ingresso: r2(dep + P.canoneMensile),
             oha: { fit: fit.inside.length > 0, dentro: fit.inside, alLimite: fit.near, locality: OHA_DATA.locality, effectiveDate: OHA_DATA.effectiveDate, verifiedDate: OHA_DATA.verifiedDate, roe: OHA_DATA.roe } };
  }

  /* Posizionamento: tre valori distinti, solo dentro/sotto/sopra l'intervallo. Mai fusi. */
  function posizione(P) {
    var v = P.contratto === 'vendita' ? P.prezzo / P.superficieCommerciale : P.canoneMensile / P.superficieCommerciale;
    v = r2(v);
    var dove = function (o) { return v < o.min ? 'sotto' : (v > o.max ? 'sopra' : 'dentro'); };
    return { annuncio: v, unita: P.contratto === 'vendita' ? 'euro/mq' : 'euro/mq al mese',
             omi: { min: P.omi.min, max: P.omi.max, fonte: P.omi.fonte, periodo: P.omi.periodo, posizione: dove(P.omi) },
             borsino: { min: P.borsino.min, max: P.borsino.max, fonte: P.borsino.fonte, periodo: P.borsino.periodo, posizione: dove(P.borsino) } };
  }

  function calcola(P) {
    var err = valida(P);
    if (err.length) return { errori: err };
    var out = { posizione: posizione(P) };
    if (P.contratto === 'vendita') { out.acquisto = acquisto(P); out.investitore = investitore(P, out.acquisto); }
    else out.affitto = affitto(P);
    return out;
  }

  return { valida: valida, imposte: imposte, mutuo: mutuo, acquisto: acquisto, investitore: investitore, affitto: affitto, posizione: posizione, calcola: calcola, r2: r2 };
})();
if (typeof module !== 'undefined') module.exports = CostoVero;
