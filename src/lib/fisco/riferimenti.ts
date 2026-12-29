/**
 * Gli articoli di legge da citare, per anno d'imposta.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché una tabella e non le citazioni sparse nei testi
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Dal 1° gennaio 2027 entrano in applicazione i testi unici: le regole restano
 * quelle, cambiano i numeri degli articoli. Il regime forfettario non sta più
 * nei commi 54-89 dell'art. 1 della L. 190/2014 ma negli artt. 232-243 del
 * D.Lgs. 117/2026; la ritenuta d'acconto non è più l'art. 25 del DPR 600/1973
 * ma l'art. 38 del D.Lgs. 33/2025; l'IVA non è più il DPR 633/1972 ma il
 * D.Lgs. 10/2026.
 *
 * Una citazione sbagliata non cambia un euro, ed è proprio questo il problema:
 * non la becca nessun test sui numeri, ma finisce su una fattura mandata a un
 * cliente e su un prospetto che va dal commercialista, dove l'articolo
 * sbagliato è la cosa che si nota per prima. E il 2026 non va riscritto: una
 * fattura di quell'anno cita l'articolo che valeva allora, perché è quello a
 * cui l'operazione è soggetta.
 *
 * Quindi: le corrispondenze stanno **qui**, una volta sola, e chi mostra o
 * stampa un testo chiede l'articolo dell'anno d'imposta di cui sta parlando.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Che cosa non c'è qui dentro
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Non c'è la *sostanza* delle norme: questo file non decide niente, non entra
 * in nessun calcolo e non va letto come una fonte. È un indice di come si
 * chiamano le cose, e il posto in cui aggiornarlo quando i numeri cambiano
 * ancora — cosa che per il 2027 può succedere, visto che i testi unici sono
 * pubblicati ma la Legge di Bilancio no.
 */

/** L'anno da cui si citano i testi unici invece delle norme che sostituiscono. */
export const PRIMO_ANNO_TESTI_UNICI = 2027;

/**
 * Le materie che Flowlance cita da qualche parte.
 *
 * L'elenco è corto di proposito: una materia entra qui quando esiste un testo,
 * a schermo o stampato, che la nomina. Una voce senza un posto che la usa
 * invecchia senza che nessuno se ne accorga, ed è il contrario di quello per
 * cui questo file esiste.
 */
export type Materia =
  | "forfettario"
  | "forfettarioSenzaIva"
  | "forfettarioImposta"
  | "forfettarioSenzaRitenuta"
  | "forfettarioRiduzioneContributi"
  | "scaglioniIrpef"
  | "oneriDeducibili"
  | "detrazioneLavoroAutonomo"
  | "redditoLavoroAutonomo"
  | "rimborsiSpese"
  | "ritenutaProfessionisti"
  | "iva";

type Riferimento = {
  /** La citazione, nell'ordine in cui si legge: «art. 234 del D.Lgs. 117/2026». */
  testo: string;
  /**
   * La preposizione articolata che la introduce in una frase.
   *
   * Sta qui e non nel punto che scrive la frase perché cambia con la
   * citazione — «**degli** artt. 232-243», «**dei** commi 54-89», «**dell'**art.
   * 234» — e una frase che la indovinasse da sola sbaglierebbe la metà delle
   * volte, in italiano, su una fattura.
   */
  preposizione: string;
};

type Voce = {
  /** Come si chiama la materia in italiano, per i testi che la introducono. */
  titolo: string;
  /** Il riferimento valido fino al 2026 compreso. */
  finoAl2026: Riferimento;
  /** Il riferimento valido dal 2027. */
  dal2027: Riferimento;
};

const VOCI: Record<Materia, Voce> = {
  forfettario: {
    titolo: "Regime forfettario",
    finoAl2026: { testo: "commi 54-89 dell'art. 1 della L. 190/2014", preposizione: "dei" },
    dal2027: { testo: "artt. 232-243 del D.Lgs. 117/2026", preposizione: "degli" },
  },
  forfettarioSenzaIva: {
    titolo: "Forfettario: operazioni senza IVA",
    finoAl2026: { testo: "comma 58 dell'art. 1 della L. 190/2014", preposizione: "del" },
    dal2027: { testo: "art. 234 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  forfettarioImposta: {
    titolo: "Forfettario: imposta sostitutiva e coefficienti",
    finoAl2026: { testo: "commi 64-65 dell'art. 1 della L. 190/2014 e allegato n. 2", preposizione: "dei" },
    dal2027: { testo: "art. 235 del D.Lgs. 117/2026 e allegato D", preposizione: "dell'" },
  },
  forfettarioSenzaRitenuta: {
    titolo: "Forfettario: compensi non soggetti a ritenuta",
    finoAl2026: { testo: "comma 67 dell'art. 1 della L. 190/2014", preposizione: "del" },
    dal2027: { testo: "art. 235, comma 4, del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  forfettarioRiduzioneContributi: {
    titolo: "Forfettario: riduzione contributiva del 35 %",
    finoAl2026: { testo: "commi 76-84 dell'art. 1 della L. 190/2014", preposizione: "dei" },
    dal2027: { testo: "art. 241 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  scaglioniIrpef: {
    titolo: "Scaglioni IRPEF",
    finoAl2026: { testo: "art. 11 del TUIR", preposizione: "dell'" },
    dal2027: { testo: "art. 11 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  oneriDeducibili: {
    titolo: "Oneri deducibili",
    finoAl2026: { testo: "art. 10 del TUIR", preposizione: "dell'" },
    dal2027: { testo: "art. 10 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  detrazioneLavoroAutonomo: {
    titolo: "Detrazione per redditi di lavoro autonomo",
    finoAl2026: { testo: "art. 13 del TUIR", preposizione: "dell'" },
    dal2027: { testo: "art. 13 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  redditoLavoroAutonomo: {
    titolo: "Reddito di lavoro autonomo",
    finoAl2026: { testo: "artt. 53 e 54 del TUIR", preposizione: "degli" },
    dal2027: { testo: "artt. 55 e 56 del D.Lgs. 117/2026", preposizione: "degli" },
  },
  rimborsiSpese: {
    titolo: "Rimborsi e riaddebiti di spese",
    finoAl2026: { testo: "art. 54-ter del TUIR", preposizione: "dell'" },
    dal2027: { testo: "art. 58 del D.Lgs. 117/2026", preposizione: "dell'" },
  },
  ritenutaProfessionisti: {
    titolo: "Ritenuta d'acconto sui compensi dei professionisti",
    finoAl2026: { testo: "art. 25 del DPR 600/1973", preposizione: "dell'" },
    dal2027: { testo: "art. 38 del D.Lgs. 33/2025", preposizione: "dell'" },
  },
  iva: {
    titolo: "Imposta sul valore aggiunto",
    finoAl2026: { testo: "DPR 633/1972", preposizione: "del" },
    dal2027: { testo: "D.Lgs. 10/2026", preposizione: "del" },
  },
};

/** L'articolo da citare per quella materia in quell'anno d'imposta. */
export function riferimento(materia: Materia, anno: number): string {
  return riferimentoCompleto(materia, anno).testo;
}

/** Lo stesso, con la preposizione: per le frasi che lo incastonano. */
export function riferimentoCompleto(materia: Materia, anno: number): Riferimento {
  const voce = VOCI[materia];
  return anno >= PRIMO_ANNO_TESTI_UNICI ? voce.dal2027 : voce.finoAl2026;
}

/** «ai sensi degli artt. 232-243 del D.Lgs. 117/2026», pronto per una frase. */
export function aiSensiDi(materia: Materia, anno: number): string {
  const r = riferimentoCompleto(materia, anno);
  const spazio = r.preposizione.endsWith("'") ? "" : " ";
  return `ai sensi ${r.preposizione}${spazio}${r.testo}`;
}

/** Come si chiama la materia, per i testi che la introducono. */
export function titoloMateria(materia: Materia): string {
  return VOCI[materia].titolo;
}

/** L'elenco completo, per la schermata che lo mostra e per i test. */
export function tutteLeMaterie(): { materia: Materia; voce: Voce }[] {
  return (Object.keys(VOCI) as Materia[]).map((materia) => ({ materia, voce: VOCI[materia] }));
}

/**
 * La dicitura da mettere in fattura, per un forfettario che non applica l'IVA.
 *
 * Due righe, non una: la prima dice perché l'IVA non c'è, la seconda — solo per
 * chi subirebbe la ritenuta, cioè i professionisti — perché non c'è nemmeno
 * quella. Chi fattura a privati la seconda non la usa, e metterla comunque
 * sarebbe una frase vera e fuori posto.
 *
 * Il testo non è «quello giusto» per autorità di questo file: è quello che si
 * ricava dagli articoli citati, e va confermato con il commercialista prima di
 * mandarlo a un cliente. La schermata che lo mostra lo dice.
 */
export function dicituraSenzaIva(anno: number, conRitenuta: boolean): string[] {
  const righe = [
    `Operazione in regime forfettario ${aiSensiDi("forfettario", anno)}, senza applicazione dell'IVA ${aiSensiDi("forfettarioSenzaIva", anno)}.`,
  ];
  if (conRitenuta) {
    righe.push(
      `Compenso non soggetto a ritenuta d'acconto ${aiSensiDi("forfettarioSenzaRitenuta", anno)}.`,
    );
  }
  return righe;
}
