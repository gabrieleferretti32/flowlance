/**
 * Forfettario per le imposte, IVA in fattura: il doppio binario.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Che cosa è cambiato, e perché una funzione sola
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Fino al 2026 «forfettario» rispondeva a due domande insieme, e la risposta
 * era sempre la stessa: che imposta paghi, e se la fattura porta l'IVA. Erano
 * la stessa domanda perché chi usciva dal forfettario usciva da tutto, e il
 * codice poteva permettersi di dedurre l'IVA dal regime — `imp.regime ===
 * "forfettario"` compariva in una ventina di punti con quel significato.
 *
 * Se la Legge di Bilancio 2027 passa, le due domande si separano: il limite di
 * ricavi per le imposte sale a 100.000 €, quello per l'IVA resta a 85.000, e in
 * mezzo nasce uno stato che prima non esisteva. Da lì in poi ogni `regime ===
 * "forfettario"` che significava «niente IVA» è un errore in attesa di una
 * riga di fatturato, e la ventina di punti non si tengono insieme da soli.
 *
 * Quindi `applicaIva` — una funzione, chiamata da tutti. Chi deve sapere che
 * imposta si paga continua a guardare `imp.regime`, che per quello è ancora la
 * domanda giusta.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché non c'è un interruttore «doppio binario»
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Il doppio binario esiste **esattamente quando le soglie IVA sono più basse
 * di quelle delle imposte**: se coincidono, superare l'una vuol dire superare
 * l'altra e lo stato di mezzo non c'è. Non è una coincidenza da sfruttare, è
 * la definizione della cosa — e leggerla dalle soglie invece che da un flag
 * vuol dire che non esiste un secondo posto da tenere allineato. Con la
 * manovra spenta le quattro soglie tornano due uguali a coppie, e `applicaIva`
 * risponde «no» a chiunque, anche a chi avesse una data scritta in archivio.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché le soglie IVA stanno nelle impostazioni e non nei parametri
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Nei parametri ci sono — sono valori di legge — ma `calcolaFattura` non li
 * riceve: una fattura si calcola con le impostazioni del suo anno e basta. È
 * la stessa ragione per cui il limite del forfettario ha già una copia lì, ed
 * è il motivo per cui `valori-di-legge.ts` esiste: la copia si riallinea alla
 * lettura, così non resta indietro.
 */
import { type Impostazioni } from "./tipi";

/**
 * L'IVA sugli acquisti è detraibile per il forfettario che applica l'IVA?
 *
 * **No, in via prudenziale.** Il testo della manovra non lo chiarisce: dice che
 * il forfettario sopra la soglia IVA applica l'imposta, non dice se recupera
 * quella sugli acquisti. Le due letture possibili portano a due numeri molto
 * diversi, e sbagliare in eccesso di detrazione significa versare meno del
 * dovuto e scoprirlo con una sanzione.
 *
 * Un parametro solo, da cambiare quando l'Agenzia si pronuncia. Non sta nei
 * parametri dell'anno perché non è un valore che cambia ogni gennaio: è una
 * domanda aperta che un giorno avrà una risposta, e quel giorno questa riga
 * diventa `true` e tutto il resto si adegua da sé. La nota a schermo sta nella
 * schermata IVA, e dice che il recupero è ancora da chiarire.
 */
export const IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO = false;

/** Il limite di ricavi oltre il quale, l'anno dopo, la fattura porta l'IVA. */
export function limiteIva(imp: Impostazioni): number {
  return imp.limiteForfettarioIva ?? imp.limiteForfettario;
}

/** La soglia oltre la quale l'IVA è dovuta **subito**, dall'operazione stessa. */
export function sogliaIva(imp: Impostazioni): number {
  return imp.sogliaUscitaIva ?? imp.sogliaUscita;
}

/**
 * Esiste, per quest'anno, lo stato «forfettario con IVA»?
 *
 * Si legge dalle soglie e non da un flag: vedi il commento in testa al file.
 * Un archivio scritto prima di questi campi risponde «no», che è esattamente
 * quello che quegli anni erano.
 */
export function doppioBinarioPrevisto(imp: Impostazioni): boolean {
  return limiteIva(imp) < imp.limiteForfettario || sogliaIva(imp) < imp.sogliaUscita;
}

/**
 * L'operazione porta l'IVA?
 *
 * Con una data, risponde per quell'operazione: un forfettario che applica
 * l'IVA da marzo non la mette sulle fatture di febbraio. Senza data, risponde
 * per l'anno — «ci sono obblighi IVA?» — ed è la domanda delle liquidazioni,
 * della LIPE, della dichiarazione annuale e dell'acconto di dicembre.
 *
 * L'ordinario risponde sempre di sì, e non ha date: l'IVA la applica da quando
 * esiste.
 */
export function applicaIva(imp: Impostazioni, data?: string): boolean {
  if (imp.regime === "ordinario") return true;
  const dal = imp.ivaDal ?? null;
  if (!dal) return false;
  if (!doppioBinarioPrevisto(imp)) return false;
  if (data === undefined) return true;
  return data.slice(0, 10) >= dal.slice(0, 10);
}

/** Il forfettario che applica l'IVA: lo stato nuovo, nominato una volta sola. */
export function forfettarioConIva(imp: Impostazioni): boolean {
  return imp.regime === "forfettario" && applicaIva(imp);
}

/**
 * L'IVA sugli acquisti si detrae?
 *
 * Nell'ordinario sì, come sempre. Nel forfettario con IVA dipende dalla
 * costante qui sopra, ed è `false`: la fattura esce con l'IVA, l'acquisto no.
 * In forfettario senza IVA la domanda non si pone.
 */
export function ivaAcquistiDetraibile(imp: Impostazioni): boolean {
  if (imp.regime === "ordinario") return true;
  if (!applicaIva(imp)) return false;
  return IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO;
}

/**
 * Lo stato della soglia **IVA**, che non è quello della soglia delle imposte.
 *
 * Sono due corse con due traguardi, e tenerle in un enum solo avrebbe voluto
 * dire che il più grave nasconde l'altro: chi supera i 100.000 € con la
 * manovra accesa esce dal forfettario l'anno dopo **e** deve l'IVA da subito,
 * e sono due conseguenze diverse da raccontare.
 */
export type StatoSogliaIva =
  /** Non forfettario, o doppio binario non previsto: la domanda non esiste. */
  | "nonApplicabile"
  /** Forfettario sotto il limite IVA: niente cambia. */
  | "sottoIlLimite"
  /** Superato il limite IVA: dal 1° gennaio successivo le fatture portano l'IVA. */
  | "limiteSuperato"
  /** Superata la soglia di uscita IVA: l'IVA è dovuta dall'operazione in poi. */
  | "uscitaImmediata";

export function statoSogliaIva(ricavi: number, imp: Impostazioni): StatoSogliaIva {
  if (imp.regime !== "forfettario") return "nonApplicabile";
  if (!doppioBinarioPrevisto(imp)) return "nonApplicabile";
  if (ricavi > sogliaIva(imp)) return "uscitaImmediata";
  if (ricavi > limiteIva(imp)) return "limiteSuperato";
  return "sottoIlLimite";
}
