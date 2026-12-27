// Casi di accettazione della scheda. Uso: node tests/casi.mjs
import { carica, annuncio } from './carica.mjs';
const { CostoVero: C } = carica();
let ok = 0, ko = 0;
const eq = (n, g, e, t = 0.005) => { if (Math.abs(g - e) <= t) ok++; else { ko++; console.log('KO', n, 'atteso', e, 'ottenuto', g); } };
const is = (n, g, e) => { if (JSON.stringify(g) === JSON.stringify(e)) ok++; else { ko++; console.log('KO', n, 'atteso', JSON.stringify(e), 'ottenuto', JSON.stringify(g)); } };

// --- Prezzo-valore esplicito (caso chiesto da Marco il 27/12/2026) ---
// Rendita 800 × 1,05 = 840; prima casa × 110 = 92.400; registro 2% = 1.848; ipotecaria e catastale 50 + 50
let t = C.imposte({ venditore: 'privato', primaCasa: true, renditaCatastale: 800, categoriaCatastale: 'A/2', prezzo: 185000 });
eq('PC base', t.base, 92400); eq('PC registro', t.registro, 1848); eq('PC ipotecaria', t.ipotecaria, 50); eq('PC catastale', t.catastale, 50); eq('PC totale', t.totale, 1948);
// Seconda casa: 840 × 120 = 100.800; registro 9% = 9.072; totale 9.172
t = C.imposte({ venditore: 'privato', primaCasa: false, renditaCatastale: 800, categoriaCatastale: 'A/2', prezzo: 185000 });
eq('SC base', t.base, 100800); eq('SC registro', t.registro, 9072); eq('SC ipotecaria', t.ipotecaria, 50); eq('SC catastale', t.catastale, 50); eq('SC totale', t.totale, 9172);
// Minimo di 1.000 euro: rendita 300 prima casa -> 300×1,05×110×2% = 693 -> 1.000
t = C.imposte({ venditore: 'privato', primaCasa: true, renditaCatastale: 300, categoriaCatastale: 'A/3', prezzo: 90000 });
eq('minimo registro', t.registro, 1000); is('minimo segnalato', t.minimoApplicato, true);
// Impresa, regime IVA alternativo: prima casa 4% di 185.000 = 7.400 + 3 × 200
t = C.imposte({ venditore: 'impresa', primaCasa: true, renditaCatastale: 800, categoriaCatastale: 'A/2', prezzo: 185000 });
is('IVA regime', t.regime, 'iva'); eq('IVA 4%', t.iva, 7400); eq('IVA totale', t.totale, 8000);
t = C.imposte({ venditore: 'impresa', primaCasa: false, renditaCatastale: 800, categoriaCatastale: 'A/8', prezzo: 185000 });
eq('IVA lusso 22%', t.iva, 40700);

// --- Scheda 1: vendita Vicenza ---
const V = annuncio('PROVA-VI-VENDITA'), rv = C.calcola(V);
is('V nessun errore', rv.errori, undefined);
// Mutuo 80% di 185.000 = 148.000, 3%, 25 anni: rata = 148000·0,0025/(1−1,0025^−300)
const i = 0.0025, rataAttesa = 148000 * i / (1 - Math.pow(1 + i, -300));
eq('V capitale', rv.acquisto.mutuo.capitale, 148000); eq('V rata', rv.acquisto.mutuo.rata, Math.round(rataAttesa * 100) / 100); eq('V rata circa 701,84', rv.acquisto.mutuo.rata, 701.84, 0.01);
// Ingresso: anticipo 37.000 + imposte 1.948 + notaio 2.000–3.000
eq('V ingresso min', rv.acquisto.ingresso.min, 40948); eq('V ingresso max', rv.acquisto.ingresso.max, 41948);
eq('V mensile', rv.acquisto.mensile, 701.84 + 120, 0.01);
// Posizionamento 185.000 / 95 = 1.947,37 euro/mq: OMI 1.300–1.900 sopra, Borsino 1.500–2.100 dentro
eq('V euro/mq', rv.posizione.annuncio, 1947.37); is('V OMI', rv.posizione.omi.posizione, 'sopra'); is('V Borsino', rv.posizione.borsino.posizione, 'dentro');
// Investitore: lordo libero 750×12/185.000 = 4,86%
eq('V lordo libero', rv.investitore.libero.lordoPct, 4.86);
eq('V investito', rv.investitore.investito, 185000 + 1948 + 2500);
// Concordato Zona 2, 85 + 15×50% = 92,5 mq convenzionali -> classe 71–100; punteggio fino14+oltre35+4 accessori
is('V fascia classe', rv.investitore.fascia.classe, '71–100 mq');
is('V ATA Vicenza -> cedolare 10%', rv.investitore.concordato.min.aliquotaCedolare, 0.10);

// --- Scheda 2: affitto Longare, badge OHA-fit ---
const A = annuncio('PROVA-LONGARE-AFFITTO'), ra = C.calcola(A);
is('A nessun errore', ra.errori, undefined);
eq('A mensile', ra.affitto.mensile, 1540); eq('A deposito', ra.affitto.deposito, 1450); eq('A ingresso', ra.affitto.ingresso, 2900);
is('A OHA-fit', ra.affitto.oha.fit, true);
// Tabella P1: con familiari tetti ≥ 1.450 = tutte le fasce; senza familiari ≥ 1.450 = E9, W3, W4, W5, O4, O5+; E5-E8/W1/W2/O1-O3 senza (1.440) al limite
const ids = (l, d) => l.filter(x => x.hasDependents === d).map(x => x.band);
is('A dentro con familiari', ids(ra.affitto.oha.dentro, true), ['E1-E4', 'E5-E8', 'E9', 'W1', 'W2', 'W3', 'W4', 'W5', 'O1-O3', 'O4', 'O5+']);
is('A dentro senza familiari', ids(ra.affitto.oha.dentro, false), ['E9', 'W3', 'W4', 'W5', 'O4', 'O5+']);
is('A al limite senza familiari', ids(ra.affitto.oha.alLimite, false), ['E5-E8', 'W1', 'W2', 'O1-O3']);
eq('A euro/mq mese', ra.posizione.annuncio, 12.08); is('A OMI sopra', ra.posizione.omi.posizione, 'sopra');

// --- Rifiuto dei parametri mancanti ---
const senza = JSON.parse(JSON.stringify(V)); delete senza.omi.fonte; delete senza.borsino.periodo; delete senza.renditaCatastale; delete senza.notaio.fonte; delete senza.mutuo.periodo;
const e = C.calcola(senza).errori || [];
['omi.fonte', 'borsino.periodo', 'renditaCatastale', 'notaio.fonte', 'mutuo.periodo'].forEach(x => is('rifiuta ' + x, e.includes(x), true));
is('rifiuta vuoto', (C.calcola({}).errori || []).length > 5, true);

console.log(ok + ' controlli superati, ' + ko + ' falliti'); if (ko) process.exit(1);
