/* Regole fiscali dell'acquisto — nuove in questo progetto (non presenti nei Progetti 1 e 2).
   Valori normativi; da verificare sul caso concreto (avvertenza in pagina). */
var FISCO_ACQUISTO = {
  rivalutazioneRendita: 1.05,                  // art. 3 c. 48 L. 662/1996
  coefficiente: { primaCasa: 110, altro: 120 }, // art. 52 c. 5 DPR 131/1986 (categoria A, esclusa A/10); prima casa: 110
  registro: { primaCasa: 0.02, altro: 0.09, minimo: 1000 },  // Tariffa parte I, art. 1, DPR 131/1986 (D.Lgs. 23/2011)
  fisseRegistro: { ipotecaria: 50, catastale: 50 },          // art. 10 c. 3 D.Lgs. 23/2011
  iva: { primaCasa: 0.04, altro: 0.10, lusso: 0.22 },         // DPR 633/1972, Tab. A parte II n. 21, parte III n. 127-undecies; A/1, A/8, A/9: 22%
  fisseIva: { registro: 200, ipotecaria: 200, catastale: 200 },
  fonte: 'DPR 131/1986 (Tariffa parte I art. 1; art. 52 c. 5); art. 1 c. 497 L. 266/2005 (prezzo-valore); art. 10 D.Lgs. 23/2011; DPR 633/1972 Tab. A; scheda AdE «Agevolazioni prima casa».'
};
if (typeof module !== 'undefined') module.exports = FISCO_ACQUISTO;
