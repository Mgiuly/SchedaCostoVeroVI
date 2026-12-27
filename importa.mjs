// Importa dati e logiche dai Progetti 1 e 2 SENZA modificarli e registra la versione importata.
// Uso: node importa.mjs   (rieseguire quando una tabella si aggiorna nei repository di origine)
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const P1 = '../01-oha-fit-checker', P2 = '../02-vendere-o-affittare';
const commit = d => execSync('git -C ' + d + ' rev-parse --short HEAD').toString().trim();
const sporco = d => execSync('git -C ' + d + ' status --porcelain').toString().trim() !== '';
const sha = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
const strip = s => s.replace(/^if \(typeof module.*$/m, '');

const html = readFileSync(P1 + '/oha-fit-checker.html', 'utf8');
const blocco = id => { const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>')); if (!m) throw new Error('blocco ' + id + ' mancante nel Progetto 1'); return m[1]; };
const p1 = '/* Importato da 01-oha-fit-checker/oha-fit-checker.html (blocchi oha-config, oha-data, oha-logic). Non modificare: rieseguire importa.mjs. */\n'
  + blocco('oha-config') + blocco('oha-data') + blocco('oha-logic');
const p2d = '/* Importato da 02-vendere-o-affittare/src/dati.js. Non modificare. */\n' + strip(readFileSync(P2 + '/src/dati.js', 'utf8'));
const p2m = '/* Importato da 02-vendere-o-affittare/src/motore.js. Non modificare. */\n' + strip(readFileSync(P2 + '/src/motore.js', 'utf8'));
writeFileSync('vendor/p1-oha.js', p1);
writeFileSync('vendor/p2-dati.js', p2d);
writeFileSync('vendor/p2-motore.js', p2m);

const D = new Function(p2d + '; return DATI;')();
const O = new Function(p1 + '; return OHA_DATA;')();
const v = {
  importatoIl: new Date().toISOString().slice(0, 10),
  progetto1: { repo: '01-oha-fit-checker', commit: commit(P1), modificheNonCommesse: sporco(P1), sha256: sha(p1),
    oha: { locality: O.locality, effectiveDate: O.effectiveDate, verifiedDate: O.verifiedDate, roe: O.roe, fonte: 'DTMO OHA Rate Lookup, travel.dod.mil (dati-oha-verificati.md)' } },
  progetto2: { repo: '02-vendere-o-affittare', commit: commit(P2), modificheNonCommesse: sporco(P2), sha256: sha(p2d + p2m),
    verificatoIl: D.verificatoIl, fonteCitta: D.citta.fonte, fonteProvincia: D.provincia.fonte }
};
writeFileSync('vendor/VERSIONE.json', JSON.stringify(v, null, 2) + '\n');
console.log('Importati: P1', v.progetto1.commit, 'P2', v.progetto2.commit);
if (v.progetto1.modificheNonCommesse || v.progetto2.modificheNonCommesse) console.warn('ATTENZIONE: repository di origine con modifiche non committate');
