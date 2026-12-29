/**
 * Gli indirizzi del sito e dell'app, scritti in un posto solo.
 *
 * L'app viveva alla radice; da quando la radice è la pagina di vendita, vive
 * sotto `/app`. Lo spostamento è il tipo di modifica che rompe **in silenzio**:
 * un `href="/fatture"` continua a compilare, continua a passare i test, e in
 * produzione porta su una pagina che non esiste. Erano una settantina, sparsi
 * in ventitré file.
 *
 * Da qui in avanti nessun percorso si scrive a mano. La regola è tenuta da
 * `no-restricted-syntax` in `eslint.config.mjs`, che rifiuta le stringhe di
 * percorso dentro `href` e `router.push`, e da `strumenti/verifica-link.mjs`,
 * che dopo il build apre ogni pagina di `out/` e controlla che ogni link
 * interno abbia un file dall'altra parte.
 *
 * `output: "export"` e nessun `basePath`: `basePath` avrebbe spostato anche la
 * pagina di vendita, che deve restare alla radice del dominio. L'app è quindi
 * una cartella vera, `src/app/app/`, e questi sono i suoi indirizzi.
 */

/** La radice dell'app. Cambiarla qui sposta tutte le schermate. */
export const BASE_APP = "/app";

/**
 * Le schermate dell'app.
 *
 * `cruscotto` è la radice di `/app` e non porta lo slash finale: `usePathname`
 * lo toglie, e la barra laterale confronta l'indirizzo corrente con questi
 * valori per sapere quale voce illuminare.
 */
export const ROTTE = {
  cruscotto: BASE_APP,
  fatture: `${BASE_APP}/fatture`,
  note: `${BASE_APP}/note`,
  costi: `${BASE_APP}/costi`,
  clienti: `${BASE_APP}/clienti`,
  fisco: `${BASE_APP}/fisco`,
  iva: `${BASE_APP}/iva`,
  confronto: `${BASE_APP}/confronto`,
  scadenzario: `${BASE_APP}/scadenzario`,
  chiusura: `${BASE_APP}/chiusura`,
  cashflow: `${BASE_APP}/cashflow`,
  patrimonio: `${BASE_APP}/patrimonio`,
  pianificazione: `${BASE_APP}/pianificazione`,
  finanzeConti: `${BASE_APP}/finanze/conti`,
  finanzeMovimenti: `${BASE_APP}/finanze/movimenti`,
  finanzeCategorie: `${BASE_APP}/finanze/categorie`,
  finanzeBudget: `${BASE_APP}/finanze/budget`,
  finanzeObiettivi: `${BASE_APP}/finanze/obiettivi`,
  finanzeRendiconto: `${BASE_APP}/finanze/rendiconto`,
  finanzeSpesa: `${BASE_APP}/finanze/spesa`,
  avvio: `${BASE_APP}/avvio`,
  parametri: `${BASE_APP}/parametri`,
  dati: `${BASE_APP}/dati`,
  importa: `${BASE_APP}/importa`,
  licenza: `${BASE_APP}/licenza`,
  scorciatoie: `${BASE_APP}/scorciatoie`,
  installa: `${BASE_APP}/installa`,
} as const;

export type NomeRotta = keyof typeof ROTTE;

/**
 * L'indirizzo che apre la demo: l'app vera, con un dataset già dentro.
 *
 * Sta qui e non nella pagina di vendita perché è un indirizzo, e gli indirizzi
 * stanno in un posto solo — il pulsante «Apri la demo» ne è un consumatore
 * come la barra che ci si trova dentro. Il parametro accende la demo per
 * questa scheda: da lì in poi la tiene accesa `sessionStorage`, e l'indirizzo
 * torna pulito alla prima navigazione.
 */
export function rottaDemo(dataset: string): string {
  return `${ROTTE.cruscotto}/?demo=${encodeURIComponent(dataset)}`;
}

/**
 * Le pagine pubbliche: la vendita e i documenti legali.
 *
 * Stanno accanto alle rotte dell'app perché il piede le nomina tutte e cinque
 * su **ogni** pagina, dentro e fuori dall'applicazione, e due elenchi separati
 * si sarebbero disallineati al primo documento nuovo.
 */
export const SITO = {
  vendita: "/",
  privacy: "/privacy",
  termini: "/termini",
  cookie: "/cookie",
  /**
   * I requisiti tecnici, che il punto 8 dei Termini richiama per nome.
   *
   * Non è una pagina di marketing: è il documento a cui una clausola rimanda,
   * e per questo porta soltanto cose misurate. Sta in `SITO` come le altre
   * perché il piede, la pagina d'acquisto e il contratto la nominano, e un
   * indirizzo scritto a mano in tre posti è un indirizzo che un giorno ne
   * indica due diversi.
   */
  requisitiTecnici: "/requisiti-tecnici",
  approssimazioni: "/cosa-non-calcola",
  /**
   * Il simulatore pubblico: il prodotto che si prova senza comprarlo.
   *
   * Sta fra le pagine del sito e non sotto `/app` di proposito. Sotto `/app`
   * sarebbe dentro l'applicazione — dove non entra nessuna misurazione, e dove
   * non arriva nessun motore di ricerca — e questa è invece la pagina che deve
   * farsi trovare da chi cerca «quanto pago di tasse in forfettario».
   */
  simulatore: "/simulatore",
  /**
   * La pagina ponte prima del pagamento.
   *
   * Il pulsante d'acquisto porta qui e non su Stripe: il punto 1 dei Termini
   * offre il prodotto ai soli professionisti e vuole che l'acquirente lo
   * dichiari, e una dichiarazione non si può raccogliere dentro un Payment
   * Link — i campi personalizzati di Stripe sono tre e non sanno fare una
   * casella obbligatoria con un testo accanto.
   */
  acquisto: "/acquista",
  /** Dove Stripe rimanda dopo il pagamento. Non sa chi sia arrivato, e lo dice. */
  grazie: "/grazie",
} as const;

/**
 * Gli indirizzi che non sono pagine: le funzioni serverless.
 *
 * Una sola, e sta qui per la stessa ragione di tutte le altre — la regola
 * `no-restricted-syntax` rifiuta i percorsi scritti a mano, e questo è un
 * percorso. Non è una rotta di `ROTTE` né una pagina di `SITO`: non ha un
 * file in `out/`, quindi `verifica-link.mjs` non deve cercarglielo, e nessun
 * `<Link>` ci punta.
 *
 * Senza la barra finale, di proposito: `trailingSlash: true` riguarda le
 * pagine statiche, e una funzione invocata con la barra prende un rimando in
 * mezzo a una `POST`. Il rimando conserva metodo e corpo, quindi funziona —
 * ma è un salto in più su un invio che chi guarda sta aspettando.
 */
export const API = {
  promemoria: "/api/promemoria",
  /**
   * La registrazione dell'accettazione dei Termini, prima del pagamento.
   *
   * La chiama la pagina d'acquisto quando si preme «Paga»: se risponde male,
   * il collegamento a Stripe non si apre. Vedi `api/accettazione/index.ts`.
   */
  accettazione: "/api/accettazione",
} as const;

/**
 * L'indirizzo corrente è questa rotta?
 *
 * `trailingSlash: true` fa sì che `usePathname()` restituisca `/app/fatture/`,
 * con lo slash in coda, mentre le rotte qui sopra non ce l'hanno. Il confronto
 * secco fra i due non è mai vero, e la barra laterale non illuminava **nessuna**
 * voce — su nessuna schermata. È il difetto che si guarda ogni giorno senza
 * vederlo: la barra funzionava, portava dove doveva, e diceva soltanto una cosa
 * in meno di quello che sembrava dire.
 *
 * Normalizza tutti e due i lati invece di aggiungere lo slash alle costanti:
 * così regge anche in `next dev`, dove il percorso arriva senza.
 */
export function rottaAttiva(percorso: string | null | undefined, rotta: string): boolean {
  if (!percorso) return false;
  const nudo = (s: string) => (s.length > 1 ? s.replace(/\/+$/, "") : s);
  return nudo(percorso) === nudo(rotta);
}
