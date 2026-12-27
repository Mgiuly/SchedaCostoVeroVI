// Controlli sulle schede generate: termini vietati, riferimenti esterni, provvigione, rendimenti, OMI/Borsino separati, dimensione, iframe.
import { readFileSync, readdirSync } from 'node:fs';
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('KO', n); } };
const sorgenti = ['src/ui.js', 'src/scheda.html', 'src/costo-vero.js'].map(f => readFileSync(f, 'utf8')).join('\n');
for (const f of readdirSync('schede').filter(x => x.endsWith('.html'))) {
  const h = readFileSync('schede/' + f, 'utf8');
  t(f + ' nessuna «valutazione gratuita»', !/valutazione gratuita/i.test(h));
  const ext = [...h.matchAll(/(?:src|href)=["'](https?:[^"']+)/g)].map(m => m[1]);
  t(f + ' solo Google Fonts', ext.every(u => /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u)));
  t(f + ' nessun <script src> esterno', !/<script[^>]+src=/i.test(h));
  t(f + ' blocco parametri in testa con codice', h.indexOf('id="parametri"') < 400 && /Codice gestionale: PROVA-/.test(h.slice(0, 800)));
  t(f + ' dimensione < 80 KB', h.length < 80000);
  t(f + ' iframe embedded', h.includes('classList.add("embedded")') && h.includes("source: 'gb-calcolatore', type: 'height'"));
}
t('nessun rendimento garantito o promesso in positivo', !/rendimento (garantito|assicurato|certo)/i.test(sorgenti.replace(/Non è un rendimento garantito/g, '')));
t('provvigione solo come formula', (sorgenti.match(/Condizioni definite prima, insieme e per iscritto/g) || []).length === 2 && !/provvigione[^<]{0,40}\d+\s?%/i.test(sorgenti));
t('OMI e Borsino mai mediati', !/\(\s*P\.omi\.\w+\s*\+\s*P\.borsino/.test(sorgenti) && !/omi[^;]{0,30}\+[^;]{0,30}borsino/i.test(sorgenti));
t('notaio solo come fascia', /notaio\.min/.test(sorgenti) && /notaio\.max/.test(sorgenti));
console.log(ok + ' controlli superati, ' + ko + ' falliti'); if (ko) process.exit(1);
