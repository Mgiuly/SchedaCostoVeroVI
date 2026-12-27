// Carica motore della scheda + blocchi importati, nello stesso ordine del file generato.
import { readFileSync } from 'node:fs';
const r = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
export const ORDINE = ['vendor/p1-oha.js', 'vendor/p2-dati.js', 'vendor/p2-motore.js', 'src/fisco-acquisto.js', 'src/costo-vero.js'];
export const strip = s => s.replace(/^if \(typeof module.*$/m, '');
export function carica() {
  return new Function(ORDINE.map(p => strip(r(p))).join('\n') + '; return { CostoVero, Motore, OHA, OHA_DATA, DATI, FISCO_ACQUISTO };')();
}
export const annuncio = n => JSON.parse(r('annunci/' + n + '.json'));
