/* Importato da 01-oha-fit-checker/oha-fit-checker.html (blocchi oha-config, oha-data, oha-logic). Non modificare: rieseguire importa.mjs. */

/* =====================================================================
   CONFIGURAZIONE — modificabile senza toccare la logica
   ===================================================================== */
const CONFIG = {
  contactUrl: {
    en: "https://giuliatobattistin.it/en/contacts",
    it: "https://giuliatobattistin.it/it/contatti"
  },
  defaultLang: "en",
  // Soglia "al limite": canone fino al 5% sopra il tetto (SPEC-CLI.md, funzione 2)
  nearLimitRatio: 0.05,
  // Provvigione d'agenzia: un mese di canone + IVA 22% (USAG Italy, Private Rental, 07/06/2025)
  commissionMonths: 1,
  vatRate: 0.22
};

/* =====================================================================
   DATI OHA — Vicenza incl. Longare (IT073)
   Fonte: DTMO OHA Rate Lookup, travel.dod.mil
   Parametri: Country Italy, Locality IT073, Year 2026, Month December,
              Pay Period 16th. ROE 0,9079, climate code 2.
   Data di efficacia: 16/12/2026
   Data di verifica: 26/12/2026 (E, O, W-1, W-5); 27/12/2026 (W-2, W-3,
              W-4; utility confermata mensile; MIHA confermato)
   Riferimento nel repository: dati-oha-verificati.md
   Importi in euro interi (valuta locale). Nessun valore interpolato.
   Aggiornamento: sostituire i soli numeri di questo blocco e le date
   (procedura nel README).
   ===================================================================== */
const OHA_DATA = {
  locality: "IT073",
  effectiveDate: "2026-12-16",
  verifiedDate: "2026-12-27",
  roe: 0.9079,
  // Utility/recurring maintenance allowance MENSILE (tabella MONTHLY ALLOWANCES)
  utility: { with: 1404, without: 1053 },
  // MIHA una tantum, uguale per tutte le combinazioni verificate
  miha: 688,
  // Tetti di affitto mensili per fascia. verified: valore letto sullo strumento DTMO.
  bands: [
    { id: "E1-E4",  grades: ["E-1","E-2","E-3","E-4"],                 rent: { with: 1450, without: 1305 }, verified: true },
    { id: "E5-E8",  grades: ["E-5","E-6","E-7","E-8"],                 rent: { with: 1600, without: 1440 }, verified: true },
    { id: "E9",     grades: ["E-9"],                                   rent: { with: 2000, without: 1800 }, verified: true },
    { id: "W1",     grades: ["W-1"],                                   rent: { with: 1600, without: 1440 }, verified: true },
    { id: "W2",     grades: ["W-2"],                                   rent: { with: 1600, without: 1440 }, verified: true },
    { id: "W3",     grades: ["W-3"],                                   rent: { with: 2000, without: 1800 }, verified: true },
    { id: "W4",     grades: ["W-4"],                                   rent: { with: 2000, without: 1800 }, verified: true },
    { id: "W5",     grades: ["W-5"],                                   rent: { with: 2200, without: 1980 }, verified: true },
    { id: "O1-O3",  grades: ["O-1","O-2","O-3"],                       rent: { with: 1600, without: 1440 }, verified: true },
    { id: "O4",     grades: ["O-4"],                                   rent: { with: 2000, without: 1800 }, verified: true },
    { id: "O5+",    grades: ["O-5","O-6","O-7","O-8","O-9","O-10"],    rent: { with: 2200, without: 1980 }, verified: true }
  ]
};

/* =====================================================================
   LOGICA DI CALCOLO — funzioni pure, nessun accesso al DOM.
   Tutti gli importi sono calcolati in centesimi interi per evitare
   errori di arrotondamento, e restituiti in euro.
   ===================================================================== */
const OHA = (() => {
  const c = (eur) => Math.round(Number(eur) * 100);   // euro -> centesimi
  const e = (cents) => cents / 100;                   // centesimi -> euro
  const statusKey = (hasDependents) => (hasDependents ? "with" : "without");

  function bandForGrade(grade) {
    return OHA_DATA.bands.find((b) => b.grades.includes(grade)) || null;
  }

  function capFor(grade, hasDependents) {
    const b = bandForGrade(grade);
    if (!b || !b.verified) return null;
    return b.rent[statusKey(hasDependents)];
  }

  // Verdetto: inside (canone <= tetto), near (fino al 5% sopra), over.
  function verdict(cap, rent) {
    const capC = c(cap), rentC = c(rent);
    const diffC = rentC - capC;
    let state;
    if (diffC <= 0) state = "inside";
    else if (rentC * 100 <= capC * (100 + CONFIG.nearLimitRatio * 100)) state = "near";
    else state = "over";
    const overC = Math.max(0, diffC);
    return {
      state,
      cap,
      rent,
      marginMonthly: e(Math.max(0, -diffC)),       // spazio residuo sotto il tetto
      outOfPocketMonthly: e(overC),                 // quota fuori tetto a carico
      outOfPocketAnnual: e(overC * 12),
      overPercent: capC ? Math.round((diffC / capC) * 1000) / 10 : null
    };
  }

  // Budget mensile: utility stimate confrontate con l'allowance, scostamento visibile.
  function monthlyBudget({ rent, condo = 0, utilitiesEstimate = null, hasDependents }) {
    const allowance = OHA_DATA.utility[statusKey(hasDependents)];
    const utilC = utilitiesEstimate == null || utilitiesEstimate === "" ? null : c(utilitiesEstimate);
    const totalC = c(rent) + c(condo) + (utilC || 0);
    return {
      rent, condo,
      utilitiesEstimate: utilC == null ? null : e(utilC),
      utilityAllowance: allowance,
      // positivo = stima oltre l'allowance; negativo = sotto
      utilityDelta: utilC == null ? null : e(utilC - c(allowance)),
      totalMonthly: e(totalC),
      utilitiesIncluded: utilC != null
    };
  }

  // Costi d'ingresso: da anticipare e potenzialmente rimborsabile restano separati.
  function entryCosts({ rent, depositMonths = 1, viaAgency = true }) {
    const depositC = Math.round(c(rent) * Number(depositMonths));
    const commissionC = viaAgency
      ? Math.round(c(rent) * CONFIG.commissionMonths * (1 + CONFIG.vatRate))
      : 0;
    return {
      deposit: e(depositC),
      commission: e(commissionC),
      commissionNet: viaAgency ? e(c(rent) * CONFIG.commissionMonths) : 0,
      commissionVat: viaAgency ? e(commissionC - c(rent) * CONFIG.commissionMonths) : 0,
      upfrontTotal: e(depositC + commissionC),       // da anticipare
      potentiallyReimbursable: e(commissionC),        // provvigione: rimborso per i militari (USAG)
      miha: OHA_DATA.miha                             // a confronto, non sommato
    };
  }

  // Lato proprietario: fasce raggiungibili per un canone dato.
  function ownerFit(rent) {
    const out = { inside: [], near: [] };
    for (const hasDep of [true, false]) {
      for (const b of OHA_DATA.bands) {
        if (!b.verified) continue;
        const v = verdict(b.rent[statusKey(hasDep)], rent);
        if (v.state === "over") continue;
        out[v.state].push({ band: b.id, hasDependents: hasDep, cap: v.cap, outOfPocketMonthly: v.outOfPocketMonthly });
      }
    }
    return out;
  }

  function check({ grade, hasDependents, rent, condo, utilitiesEstimate, depositMonths, viaAgency }) {
    const cap = capFor(grade, hasDependents);
    if (cap == null) return { error: "grade-unavailable" };
    return {
      grade, hasDependents,
      verdict: verdict(cap, rent),
      budget: monthlyBudget({ rent, condo, utilitiesEstimate, hasDependents }),
      entry: entryCosts({ rent, depositMonths, viaAgency })
    };
  }

  return { bandForGrade, capFor, verdict, monthlyBudget, entryCosts, ownerFit, check };
})();
