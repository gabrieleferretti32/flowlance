import type { ParametriAnno } from "../tipi";
import { PARAMETRI_2026 } from "./2026";

/**
 * Parametri fiscali e previdenziali 2027.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Tre nature diverse nello stesso anno
 * ─────────────────────────────────────────────────────────────────────────
 *
 * La prima stesura di questo file diceva una cosa semplice e oggi falsa: «i
 * numeri del 2027 sono quelli del 2026, ereditati». Non lo sono più. Nel 2027
 * convivono:
 *
 * 1. **Valori definitivi.** I testi unici entrano in applicazione dal 1°
 *    gennaio 2027 con o senza Legge di Bilancio: cambiano i numeri degli
 *    articoli, non le regole. Coefficienti, aliquota sostitutiva, struttura
 *    del regime: quelli del 2026, e per legge.
 * 2. **Valori che aspettano la manovra.** Scaglioni IRPEF, limite del
 *    forfettario, soglia di uscita, reddito da lavoro dipendente ammesso.
 *    Sono i quattro numeri che la Legge di Bilancio 2027 sposta, e finché non
 *    è pubblicata restano quelli della legge vigente.
 * 3. **Stime INPS.** Minimale, prima fascia, massimale e contributi fissi si
 *    rivalutano ogni anno con l'indice ISTAT, e l'INPS li pubblica con le
 *    circolari di febbraio. Qui sono il 2026 rivalutato del 3,2 % (indice
 *    provvisorio): una stima dichiarata, non un valore.
 *
 * `provvisorio` resta `true` finché manca anche solo il terzo gruppo — cioè
 * **anche a manovra pubblicata** — perché l'export del prospetto non deve
 * poter uscire con contributi stimati. Non è pignoleria: un prospetto 2027 con
 * la Gestione Separata calcolata su un massimale inventato è un documento
 * plausibile e sbagliato, ed è la categoria di errore peggiore che questo
 * progetto conosca.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * L'interruttore
 * ─────────────────────────────────────────────────────────────────────────
 *
 * `MANOVRA_2027_IN_VIGORE` è una costante sola, e `parametri2027()` costruisce
 * i parametri a partire da lei: così i test possono provare tutti e due gli
 * stati senza che nessuno debba ricordarsi di tenerli allineati a mano.
 *
 * Si accende **solo** leggendo il testo pubblicato in Gazzetta Ufficiale o su
 * Normattiva. Non basta il voto del Senato, non bastano le notizie di stampa,
 * non basta il testo approvato da un ramo del Parlamento: fino alla
 * pubblicazione la legge vigente è un'altra, e un'app che anticipa la norma
 * fa pagare di meno a chi poi dovrà pagare le sanzioni.
 *
 * Le due procedure di aggiornamento — manovra in Gazzetta, circolari INPS di
 * febbraio — stanno in `docs/AGGIORNAMENTO-2027.md`.
 */
export const MANOVRA_2027_IN_VIGORE = false;

/**
 * L'indice con cui le stime INPS sono state ottenute dal 2026.
 *
 * Sta qui, esplicito, perché a febbraio la domanda non sarà «quanto vale il
 * massimale» ma «di quanto l'avevamo gonfiato»: con il numero sotto gli occhi
 * la sostituzione è una riga, senza è un'archeologia.
 */
export const RIVALUTAZIONE_STIMATA_2027 = 0.032;

/**
 * I parametri del 2027, nello stato indicato.
 *
 * @param manovra la Legge di Bilancio 2027 è pubblicata e in vigore.
 */
export function parametri2027(manovra: boolean): ParametriAnno {
  return {
    ...PARAMETRI_2026,
    anno: 2027,
    /*
      Provvisorio anche a manovra accesa: mancano le circolari INPS, e con loro
      i quattro valori previdenziali che qui sono stime. È la ragione per cui
      questo flag non si spegne insieme all'interruttore.
    */
    provvisorio: true,
    fonti: fonti2027(manovra),
    statoDeiValori: statoDeiValori2027(manovra),

    /*
      Scaglioni IRPEF.

      A manovra accesa il secondo scaglione arriva a 55.000 € invece che a
      50.000: le aliquote non cambiano, cambia dove finisce il 33 % e comincia
      il 43 %. È una misura **solo per il 2027** (nuovo comma 5-bis dell'art. 11
      nel testo della Camera): senza una proroga, dal 2028 si torna a 50.000.

      La detrazione dell'art. 13 **non** segue: continua ad azzerarsi a
      50.000 €. Le due soglie si somigliano e non sono la stessa cosa — vedi
      `detrazioneLavoroAutonomo`, che resta quello del 2026.
    */
    scaglioniIrpef: [
      { limite: 28_000, aliquota: 0.23 },
      { limite: manovra ? 55_000 : 50_000, aliquota: 0.33 },
      { limite: null, aliquota: 0.43 },
    ],

    /*
      Le due coppie di soglie del forfettario, e il punto in cui si separano.

      A manovra accesa il limite di ricavi per le **imposte** sale a 100.000 € e
      l'uscita immediata a 115.000, mentre le soglie **IVA** restano dov'erano:
      85.000 e 100.000. Da lì nasce il doppio binario — forfettario per le
      imposte, IVA in fattura — che nel 2026 non esisteva.

      A manovra spenta le quattro soglie tornano due, uguali a coppie, e
      `applicaIva` lo legge come «doppio binario non previsto» senza bisogno di
      un interruttore suo.
    */
    limiteForfettario: manovra ? 100_000 : 85_000,
    sogliaUscitaImmediata: manovra ? 115_000 : 100_000,
    limiteForfettarioIva: 85_000,
    sogliaUscitaIvaImmediata: 100_000,
    /*
      Il reddito da lavoro dipendente ammesso: 30.000 € per la legge vigente,
      35.000 con la manovra e solo per il 2027. L'innalzamento a 35.000 valeva
      per il 2025 e il 2026 e scade con loro.
    */
    limiteRedditoDipendente: manovra ? 35_000 : 30_000,
    /*
      Il termine per adeguare le addizionali (commi 795-797 nel testo della
      Camera) esiste solo se la manovra passa: è lì che gli scaglioni si
      spostano, ed è per quello che regioni e comuni hanno bisogno di tempo.
      A manovra spenta non c'è nessun termine, perché non c'è niente da
      adeguare.
    */
    ...(manovra ? { termineAdeguamentoAddizionali: "2027-02-15" } : {}),

    /*
      ─── Stime INPS 2027 ───────────────────────────────────────────────────

      Il 2026 rivalutato del 3,2 %, arrotondato come l'INPS arrotonda: all'euro
      i minimali e i massimali, al centesimo i contributi fissi. Nessun aumento
      di aliquota è noto, quindi le aliquote restano quelle del 2026 — ed è
      l'unica parte previdenziale di questo file che non è una stima.

      Si usano le stime e non i valori 2026 perché l'errore meno costoso è
      accantonare un po' di più: chi mette da parte il 3 % in eccesso se lo
      ritrova, chi ne mette il 3 % in meno lo scopre a giugno.
    */
    massimaleGestioneSeparata: 126_208,
    minimaleAnnuo: 19_388,
    artigianiCommercianti: {
      ...PARAMETRI_2026.artigianiCommercianti,
      minimale: 19_388,
      primaFasciaPensionabile: 58_023,
      massimale: 126_208,
      artigiani: { ...PARAMETRI_2026.artigianiCommercianti.artigiani, fissi: 4_660.56 },
      commercianti: { ...PARAMETRI_2026.artigianiCommercianti.commercianti, fissi: 4_753.62 },
    },
  };
}

function fonti2027(manovra: boolean): string[] {
  return [
    "Definitivo — D.Lgs. 117/2026, artt. 232-243: testo unico dei redditi, regime forfettario (sostituisce L. 190/2014, art. 1 commi 54-89) in applicazione dal 1° gennaio 2027",
    "Definitivo — D.Lgs. 117/2026, artt. 11, 13, 55 e 56: scaglioni IRPEF, detrazione di lavoro autonomo e reddito di lavoro autonomo",
    "Definitivo — D.Lgs. 33/2025, art. 38: ritenuta d'acconto sui compensi dei professionisti (sostituisce DPR 600/1973, art. 25)",
    "Definitivo — D.Lgs. 10/2026: testo unico IVA (sostituisce DPR 633/1972)",
    "Definitivo — Allegato D al D.Lgs. 117/2026: coefficienti di redditività, invariati rispetto al 2026",
    manovra
      ? "In vigore — Legge di Bilancio 2027: secondo scaglione IRPEF fino a 55.000 € per il solo 2027, limite del forfettario a 100.000 € e uscita immediata a 115.000 ai soli fini delle imposte"
      : "In attesa della manovra — Legge di Bilancio 2027 non ancora pubblicata in Gazzetta Ufficiale: scaglioni IRPEF e limiti del forfettario sono quelli della legge vigente (33 % fino a 50.000 €, limite 85.000, uscita 100.000)",
    "Stima — minimale, prima fascia, massimale e contributi fissi INPS 2027: il 2026 rivalutato del 3,2 % (indice provvisorio), da sostituire con le circolari di febbraio",
    "Definitivo — aliquote INPS 2027 invariate: Gestione Separata 26,07 %, artigiani 24 % (25 % oltre la prima fascia), commercianti 24,48 % (25,48 %)",
    "Definitivo — D.Lgs. 148/2026, art. 21: dal periodo d'imposta 2026 i forfettari non hanno più la riduzione di un anno dei termini di accertamento",
  ];
}

function statoDeiValori2027(manovra: boolean): ParametriAnno["statoDeiValori"] {
  return {
    definitivo: [
      "I testi unici sono in applicazione dal 1° gennaio 2027: cambiano i numeri degli articoli, non le regole.",
      "Coefficienti di redditività, imposta sostitutiva al 15 % e al 5 %, aliquote INPS: invariati rispetto al 2026.",
    ],
    manovra: manovra
      ? []
      : [
          "Gli scaglioni IRPEF sono quelli della legge vigente: il 33 % si ferma a 50.000 €. La manovra lo porterebbe a 55.000, per il solo 2027.",
          "Il limite del forfettario è 85.000 € e l'uscita immediata 100.000. La manovra li porterebbe a 100.000 e 115.000 ai soli fini delle imposte, lasciando l'IVA a 85.000 e 100.000.",
          "Il reddito da lavoro dipendente ammesso è 30.000 €. La manovra lo riporterebbe a 35.000 per il solo 2027.",
        ],
    stimaInps: [
      "Minimale, prima fascia e massimale: il 2026 rivalutato del 3,2 %, in attesa delle circolari INPS di febbraio.",
      "Contributi fissi di artigiani e commercianti: stimati con lo stesso indice.",
    ],
  };
}

export const PARAMETRI_2027: ParametriAnno = parametri2027(MANOVRA_2027_IN_VIGORE);
