// Coerenza incrociata: stessi input nei Progetti 1 e 2 (file originali nei loro repository) e nella scheda -> stessi numeri.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { carica, annuncio } from './carica.mjs';
const require = createRequire(import.meta.url);
const S = carica();
const html = readFileSync(new URL('../../01-oha-fit-checker/oha-fit-checker.html', import.meta.url), 'utf8');
const b = id => html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1];
const P1 = new Function(b('oha-config') + b('oha-data') + b('oha-logic') + '; return { OHA };')();
const P2 = require('../../02-vendere-o-affittare/src/motore.js');
let ok = 0, ko = 0; const righe = [];
const same = (n, a, c) => { const x = JSON.stringify(a), y = JSON.stringify(c); if (x === y) ok++; else { ko++; console.log('KO', n, '\n P1/P2:', x, '\n scheda:', y); } righe.push(n); };

// Progetto 1: ownerFit e check su più canoni
[900, 1305, 1440, 1450, 1500, 1600, 2000, 2200, 2500].forEach(r => same('P1 ownerFit ' + r, P1.OHA.ownerFit(r), S.OHA.ownerFit(r)));
const A = annuncio('PROVA-LONGARE-AFFITTO');
same('P1 badge Longare (dentro)', P1.OHA.ownerFit(A.canoneMensile).inside, S.CostoVero.affitto(A).oha.dentro);
same('P1 deposito Longare', P1.OHA.entryCosts({ rent: A.canoneMensile, depositMonths: A.depositoMesi }).deposit, S.CostoVero.affitto(A).deposito);

// Progetto 2: fascia concordata e anno di affitto con gli stessi input
const V = annuncio('PROVA-VI-VENDITA'), I = V.investitore;
same('P2 fascia (scheda vendita)', P2.fascia(I.concordato), S.Motore.fascia(I.concordato));
same('P2 fascia Longare provincia', P2.fascia({ area: 'provincia', comune: 'Longare', superficie: { calpestabile: 110 }, punteggio: { tipologia: 'oltre14', eta: '16-35', accessori: 4 } }),
     S.Motore.fascia({ area: 'provincia', comune: 'Longare', superficie: { calpestabile: 110 }, punteggio: { tipologia: 'oltre14', eta: '16-35', accessori: 4 } }));
const inv = S.CostoVero.investitore(V, S.CostoVero.acquisto(V));
['libero', 'concordato'].forEach(reg => {
  const can = reg === 'libero' ? I.canoneLibero.mensile : inv.fascia.base.min;
  const q = { regime: reg, canoneMensile: can, mesiSfitto: I.mesiSfitto, rendita: V.renditaCatastale, aliquotaImu: reg === 'libero' ? I.imu.aliquotaLiberoPct : I.imu.aliquotaConcordatoPct,
    condominio: V.speseCondominialiMensili * 12, manutenzione: I.costiAnnui.manutenzione, assicurazione: I.costiAnnui.assicurazione, ata: true, cedolare10: true };
  same('P2 annoAffitto ' + reg, P2.annoAffitto(q), reg === 'libero' ? inv.libero.anno : inv.concordato.min.anno);
});
console.log(ok + ' confronti identici, ' + ko + ' differenti'); if (ko) process.exit(1);
