// Genera schede/<codice>.html da annunci/<codice>.json. Uso: node build.mjs annunci/X.json [altri…]  (senza argomenti: tutti)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const r = p => readFileSync(p, 'utf8');
const strip = s => s.replace(/^if \(typeof module.*$/m, '');
const V = JSON.parse(r('vendor/VERSIONE.json'));
const ver = 'P1 ' + V.progetto1.commit + ', P2 ' + V.progetto2.commit + ' (importati il ' + V.importatoIl + ')';
const file = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync('annunci').filter(f => f.endsWith('.json')).map(f => 'annunci/' + f);
let errore = false;
for (const f of file) {
  const P = JSON.parse(r(f)); delete P._nota;
  const codice = String(P.codiceGestionale || 'SENZA-CODICE').replace(/[^\w.-]/g, '_');
  const parti = {
    '/*PARAMETRI*/': JSON.stringify(P, null, 2).replace(/<\//g, '<\\/'), '/*CODICE*/': codice, '/*DATA*/': new Date().toISOString().slice(0, 10), '/*VERSIONE*/': ver,
    '/*TITOLO*/': (P.tipologia || '') + ' ' + (P.comune || ''), '/*STILE*/': r('src/stile.css'),
    '/*P1*/': r('vendor/p1-oha.js'), '/*P2DATI*/': r('vendor/p2-dati.js'), '/*P2MOTORE*/': r('vendor/p2-motore.js'),
    '/*FISCO*/': strip(r('src/fisco-acquisto.js')), '/*COSTOVERO*/': strip(r('src/costo-vero.js')),
    '/*VERSIONEJSON*/': JSON.stringify(V), '/*UI*/': r('src/ui.js')
  };
  let html = r('src/scheda.html');
  for (const [k, v] of Object.entries(parti)) html = html.split(k).join(v);
  // le schede di prova (dati sintetici) non vanno indicizzate, come nella versione approvata da Marco
  if (codice.startsWith('PROVA-')) html = html.replace('<meta name="theme-color"', '<meta name="robots" content="noindex,nofollow">\n<meta name="theme-color"');
  const out = 'schede/' + codice + '.html';
  writeFileSync(out, html);
  const ext = [...html.matchAll(/(?:src|href)=["'](https?:[^"']+)/g)].map(m => m[1]);
  const probl = [];
  if (ext.some(u => !/^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u))) probl.push('riferimento esterno non ammesso: ' + ext.join(', '));
  if (/valutazione gratuita/i.test(html)) probl.push('occorrenza vietata «valutazione gratuita»');
  if (/\/\*(PARAMETRI|P1|UI|STILE)\*\//.test(html)) probl.push('segnaposto non sostituito');
  console.log(out, html.length, 'byte', probl.length ? '— ERRORE: ' + probl.join('; ') : '');
  if (probl.length) errore = true;
}
if (errore) process.exit(1);
