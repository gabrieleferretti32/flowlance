/**
 * Tipi del motore fiscale. Modulo puro: nessun import di React, nessun accesso
 * al database. Solo funzioni da input a output.
 */

export type Regime = "forfettario" | "ordinario";
/**
 * Dove si versano i contributi.
 *
 * Artigiani e commercianti erano una voce sola, e non lo sono: l'INPS pubblica
 * due aliquote diverse, perché i soli commercianti versano lo 0,48 % aggiuntivo
 * per l'indennizzo di cessazione (art. 5 D.Lgs. 207/1996). Con una voce sola un
 * artigiano pagava lo 0,48 % di troppo su tutto il reddito eccedente il
 * minimale, e nessuna schermata poteva accorgersene.
 */
export type Gestione = "separata" | "artigiani" | "commercianti" | "cassa";

/**
 * I valori ammessi, in forma di elenco.
 *
 * Il tipo `Gestione` sparisce alla compilazione, e la lettura di un backup
 * lavora su JSON: senza un elenco a runtime la validazione dell'import deve
 * riscrivere a mano i valori, e quando il tipo ne guadagna uno la copia resta
 * indietro. È successo: un archivio con «commercianti» sarebbe rientrato come
 * «separata», in silenzio.
 */
export const GESTIONI: readonly Gestione[] = ["separata", "artigiani", "commercianti", "cassa"];

/** Le due gestioni che condividono minimale, fissi e struttura a due scaglioni. */
export type GestioneCommerciale = Extract<Gestione, "artigiani" | "commercianti">;

/**
 * Artigiano o commerciante?
 *
 * Sta qui e non in venti `if` sparsi perché la domanda si fa in dieci posti —
 * il motore, lo scadenzario, le spiegazioni, il prospetto, la configurazione —
 * e dieci copie della stessa condizione divergono alla prima gestione nuova.
 */
export function eGestioneCommerciale(g: Gestione): g is GestioneCommerciale {
  return g === "artigiani" || g === "commercianti";
}

/**
 * Come si chiama una gestione, in etichetta e dentro una frase.
 *
 * Erano cinque copie della stessa mappa — cruscotto, scadenzario, prospetto
 * stampato, spiegazioni, configurazione — e quando artigiani e commercianti
 * sono diventati due voci le cinque avrebbero dovuto cambiare insieme. Due
 * forme e non una perché il registro è diverso: «Gestione Separata INPS» in
 * testa a una card, «la Gestione Separata INPS» in mezzo a una spiegazione.
 * Le sigle restano maiuscole in tutte e due.
 */
export function nomeGestione(g: Gestione): string {
  switch (g) {
    case "separata":
      return "Gestione Separata INPS";
    case "artigiani":
      return "Artigiani";
    case "commercianti":
      return "Commercianti";
    case "cassa":
      return "Cassa professionale";
  }
}

export function gestioneNelTesto(g: Gestione): string {
  switch (g) {
    case "separata":
      return "la Gestione Separata INPS";
    case "artigiani":
      return "la gestione artigiani";
    case "commercianti":
      return "la gestione commercianti";
    case "cassa":
      return "una cassa professionale";
  }
}
export type PeriodicitaIva = "mensile" | "trimestrale";
export type TipoRicavo = "ricorrente" | "progetto" | "unaTantum";
export type NaturaCosto = "fisso" | "variabile";
export type TipoVersamento = "iva" | "imposte" | "contributi";

export type ScaglioneIrpef = {
  /** Limite superiore dello scaglione. `null` per l'ultimo, che non ha tetto. */
  limite: number | null;
  aliquota: number;
};

export type GruppoAteco = {
  codice: string;
  descrizione: string;
  coefficiente: number;
};

/**
 * Parametri di legge, versionati per anno in `parametri/<anno>.ts`.
 * Aliquote e soglie non si scrivono nel codice: l'aggiornamento di gennaio
 * è la modifica di un file solo.
 */
/**
 * La detrazione per redditi di lavoro autonomo, art. 13 comma 5 e 5-bis TUIR.
 *
 * Una spezzata decrescente sul reddito complessivo: piena fino alla prima
 * soglia, poi in calo su due tratti fino ad azzerarsi. Sta nei parametri
 * dell'anno come tutto il resto della legge, perché a gennaio si cambia in un
 * posto solo.
 */
export type DetrazioneLavoroAutonomo = {
  /** Fino a questo reddito complessivo spetta l'importo pieno. */
  sogliaPiena: number;
  importoPieno: number;
  /** Fine del primo tratto decrescente. */
  sogliaMedia: number;
  /** Quota che resta comunque nel primo tratto decrescente. */
  importoFisso: number;
  /** Quota che si consuma linearmente fra la soglia piena e quella media. */
  quotaDecrescente: number;
  /** Oltre questo reddito la detrazione non spetta più. */
  sogliaAzzeramento: number;
  /** Il gradino della fascia intermedia: o c'è tutto o non c'è. */
  maggiorazione: { importo: number; da: number; a: number };
};

/**
 * Come si versa in acconto un'imposta o un contributo.
 *
 * `quota` è la parte del dovuto che si anticipa, `rate` in quante parti uguali
 * si divide fra le scadenze di giugno e novembre. Una sola rata significa
 * tutto a giugno.
 */
export type RegolaAcconto = {
  quota: number;
  rate: number;
};

/**
 * Quanto versa una delle due gestioni: la quota fissa e le due aliquote.
 *
 * `fissi` è l'importo annuo dovuto comunque, anche a reddito zero, diviso in
 * quattro rate. È un valore pubblicato, non una media: prima l'app ne teneva
 * una — 4.600 € — e la marcava «da confermare».
 */
export type ContributiFissiEAliquote = {
  fissi: number;
  /** Sul reddito eccedente il minimale, fino alla prima fascia pensionabile. */
  aliquota: number;
  /** Sulla parte oltre la prima fascia: un punto in più. */
  aliquotaOltreFascia: number;
};

/**
 * Che cosa, dei valori di un anno, aspetta ancora qualcosa.
 *
 * Tre elenchi di frasi brevi, non tre booleani: quello che serve a chi guarda
 * non è «ci sono stime», è *quali* numeri sono stime.
 */
export type StatoDeiValori = {
  /** Già in vigore, con o senza Legge di Bilancio. */
  definitivo: string[];
  /** Cambia se la Legge di Bilancio viene pubblicata. */
  manovra: string[];
  /** Stimato in attesa delle circolari INPS di febbraio. */
  stimaInps: string[];
};

export type ParametriAnno = {
  anno: number;
  /**
   * Da citare nell'interfaccia accanto ai parametri.
   *
   * Dal 2027 ogni voce comincia con il proprio **stato** — «Definitivo»,
   * «In attesa della manovra», «Stima» — perché in uno stesso anno convivono
   * fonti di tre nature diverse, e un elenco che le mescola fa passare una
   * stima per una norma pubblicata.
   */
  fonti: string[];
  /**
   * I valori sono ereditati da un anno precedente, in attesa della Legge di
   * Bilancio. Finché è `true` l'interfaccia lo dichiara e il prospetto non si
   * può esportare: un documento che sembra definitivo e poggia su aliquote
   * dell'anno prima non deve poter uscire dall'app.
   */
  provvisorio: boolean;
  /**
   * Perché i valori non sono definitivi, voce per voce.
   *
   * «I numeri sono quelli dell'anno prima» è stato vero per un po' e ha smesso
   * di esserlo: nel 2027 una parte è definitiva (i testi unici sono già in
   * vigore), una aspetta la Legge di Bilancio e una è una stima di rivalutazione
   * in attesa delle circolari INPS. Un avviso solo che dica «provvisori» le
   * appiattisce, e chi legge non sa quale dei numeri che ha davanti aspetta che
   * cosa.
   *
   * Assente dove è tutto definitivo: non c'è niente da separare.
   */
  statoDeiValori?: StatoDeiValori;

  limiteForfettario: number;
  sogliaUscitaImmediata: number;
  /**
   * Le stesse due soglie, **ai fini dell'IVA**.
   *
   * Fino al 2026 erano la stessa cosa e non c'era niente da separare: chi
   * usciva dal forfettario usciva da tutto. Dal 2027, se la Legge di Bilancio
   * passa, il limite di ricavi per le imposte sale a 100.000 € mentre quello
   * per l'IVA resta a 85.000, e nasce uno stato che prima non esisteva —
   * forfettario per le imposte, con l'IVA in fattura. Due coppie di soglie,
   * quindi, non una.
   *
   * Dove la manovra non c'è coincidono con le due qui sopra, ed è il modo in
   * cui questi campi dicono «doppio binario non previsto»: `applicaIva` lo
   * ricava da loro invece di leggere un interruttore, perché un interruttore in
   * più sarebbe una seconda fonte per la stessa domanda.
   */
  limiteForfettarioIva: number;
  sogliaUscitaIvaImmediata: number;
  /**
   * Il reddito da lavoro dipendente oltre il quale il forfettario non spetta
   * (art. 1 comma 57 lett. d-ter L. 190/2014, art. 233 D.Lgs. 117/2026 dal 2027).
   *
   * L'app **non lo applica**: i redditi che non passano dalla partita IVA non
   * li vede, ed è dichiarato in APPROSSIMAZIONI.md. Sta qui per essere
   * mostrato e citato con il valore giusto dell'anno, che non è lo stesso in
   * tutti gli anni: 35.000 € nel 2025 e nel 2026, 30.000 € nel 2027 per la
   * legge vigente, di nuovo 35.000 se la manovra passa — e solo per il 2027.
   */
  limiteRedditoDipendente: number;
  /**
   * Entro quando regioni e comuni devono adeguare le addizionali, in ISO.
   *
   * Esiste solo negli anni in cui gli scaglioni IRPEF si spostano: chi delibera
   * un'aliquota a scaglioni l'ha costruita sui limiti vecchi, e una legge che
   * li cambia gli dà un termine per rifarla. Serve a dire a chi ha dichiarato
   * la sua aliquota che quella delibera può cambiare — **non** a spostarla da
   * soli, che sarebbe inventare un atto amministrativo.
   *
   * Assente dove nessun termine è stato fissato.
   */
  termineAdeguamentoAddizionali?: string;
  /** Frazione del limite oltre la quale scatta l'avviso preventivo. */
  sogliaAvviso: number;
  aliquotaSostitutiva: number;
  aliquotaSostitutivaNuovaAttivita: number;
  anniNuovaAttivita: number;
  gruppiAteco: GruppoAteco[];

  scaglioniIrpef: ScaglioneIrpef[];
  detrazioneLavoroAutonomo: DetrazioneLavoroAutonomo;
  tettoFondoPensione: number;

  aliquotaGestioneSeparata: number;
  massimaleGestioneSeparata: number;
  /**
   * Il minimale di reddito annuo, uno solo.
   *
   * È la stessa costante di legge per due usi diversi: sotto questa soglia
   * l'anno non si accredita per intero nella Gestione Separata, e sopra questa
   * soglia gli artigiani e i commercianti pagano il contributo percentuale
   * sull'eccedenza. L'INPS lo pubblica una volta e lo rivaluta ogni anno.
   *
   * Erano due campi, e nel 2026 se n'è aggiornato uno solo: la Gestione
   * Separata leggeva 18.808 € e gli artigiani 18.555 €, cioè il valore
   * dell'anno prima. Due copie della stessa costante divergono sempre.
   */
  minimaleAnnuo: number;
  /**
   * Artigiani e commercianti: fissi, aliquote e le due soglie.
   *
   * Non è un'aliquota sola. Sotto il minimale si versano i **contributi fissi**,
   * che sono importi pubblicati e non percentuali — la quota di maternità è
   * 0,62 € al mese, non uno 0,48 % — e cambiano fra le due gestioni. Sopra il
   * minimale si versa una percentuale sul reddito eccedente, che **sale di un
   * punto** oltre la prima fascia di retribuzione pensionabile (art. 3-ter
   * D.L. 384/1992). Sopra il massimale non si versa più nulla.
   *
   * Quattro aliquote, quindi, non una: 24 % e 25 % per gli artigiani, 24,48 % e
   * 25,48 % per i commercianti.
   */
  artigianiCommercianti: {
    /** Reddito minimale annuo: sotto, si versano solo i contributi fissi. */
    minimale: number;
    /** Oltre questa quota di reddito l'aliquota sale di un punto. */
    primaFasciaPensionabile: number;
    /**
     * Massimale di reddito imponibile.
     *
     * Ce ne sono due, e l'app ne applica uno solo: quello dei «nuovi iscritti»,
     * privi di anzianità contributiva al 31 dicembre 1995 (art. 2 c. 18
     * L. 335/1995). Chi ha anzianità precedente ha un massimale più basso, e
     * l'app non chiede l'anzianità: è dichiarato in APPROSSIMAZIONI.md.
     */
    massimale: number;
    artigiani: ContributiFissiEAliquote;
    commercianti: ContributiFissiEAliquote;
  };

  aliquotaIvaOrdinaria: number;
  maggiorazioneTrimestrale: number;
  /** Il saldo del 4° trimestre si versa con la dichiarazione annuale, senza l'1%. */
  maggiorazioneSuQuartoTrimestre: boolean;

  aliquotaRivalsaInps: number;
  aliquotaRitenuta: number;
  importoBollo: number;
  sogliaBollo: number;

  /**
   * Oltre questo credito annuo la compensazione in F24 richiede il visto di
   * conformità sulla dichiarazione.
   */
  sogliaVistoCompensazione: number;
  /**
   * L'acconto dei contributi, gestione per gestione.
   *
   * Non segue la regola delle imposte, e non è un dettaglio: la Gestione
   * Separata vuole l'80 % in due rate del 40 %, artigiani e commercianti il
   * 100 % del contributo sull'eccedenza in due rate del 50 %. Applicare il
   * 40/60 delle imposte gonfia la rata di novembre di un quinto dei contributi.
   * `null` dove la regola non è dell'INPS: ogni cassa professionale ha la sua.
   */
  accontoContributi: Record<Gestione, RegolaAcconto | null>;
  /**
   * L'acconto delle addizionali, che è una terza regola ancora.
   *
   * La regionale non ha acconto: si versa tutta a saldo. La comunale sì, il
   * 30 %, e in unica soluzione a giugno — non spalmato su due rate come
   * l'IRPEF. `null` dove l'acconto non esiste.
   */
  accontoAddizionali: { regionale: RegolaAcconto | null; comunale: RegolaAcconto | null };
  /**
   * Quanto può mancare all'accantonamento prima di dire che non basta.
   *
   * Non è una regola di legge: è una regola di prodotto, e sta qui con le
   * altre perché è un numero che si ritocca, non una costante sparsa nel
   * codice. Il maggiore fra un importo minimo e una quota del fabbisogno:
   * su cifre piccole conta l'importo, su cifre grandi la percentuale.
   */
  tolleranzaAccantonamento: { minimo: number; quota: number };
  /** Sotto questa soglia di imposta dovuta non si versano acconti. */
  sogliaAcconti: number;
  /** Sotto questa soglia l'acconto è unico, a novembre. */
  sogliaAccontoUnico: number;
  quotaPrimoAcconto: number;
  quotaSecondoAcconto: number;
  rateRateizzazione: number;
  interesseRateizzazioneMensile: number;
};

/** Le impostazioni dell'utente per un anno. Una per anno: i parametri cambiano. */
export type Impostazioni = {
  anno: number;
  /**
   * I parametri che l'utente ha confermato per quest'anno.
   *
   * Alcuni valori l'app non può conoscerli — l'addizionale del tuo comune, i
   * contributi della tua gestione — ma deve averne uno per calcolare: tiene una
   * media. Questo elenco distingue il numero confermato da quello ereditato, e
   * senza la distinzione l'unico modo di dirlo sarebbe non dirlo. Chiave dei
   * campi in `CampoUtente`; assente sui dati vecchi, che vale «nessuno».
   */
  dichiarati?: string[];
  /**
   * I parametri arrivati dall'anno precedente senza essere riconfermati qui.
   *
   * Un anno nuovo eredita quello che l'utente aveva dichiarato l'anno prima —
   * è un punto di partenza migliore della media dell'app — ma ereditare in
   * silenzio farebbe passare per «tua» un'aliquota confermata per un altro
   * anno, mentre regioni e comuni le ritoccano ogni gennaio. Un campo che sta
   * qui è dichiarato *e* ereditato: vale, e la schermata lo dice. Esce da qui
   * appena lo si tocca o lo si conferma.
   */
  ereditati?: string[];
  /**
   * L'anno da cui l'eredità è arrivata.
   *
   * Non è sempre `anno - 1`: chi salta dal 2026 al 2028 eredita dal 2026, e
   * dire «ereditato dal 2027» sarebbe una frase precisa e falsa su una
   * schermata che esiste per distinguere i numeri veri da quelli plausibili.
   */
  ereditatiDa?: number;
  nome: string;
  dataAperturaPiva: string | null;
  saldoInizialeAttivita: number;
  saldoInizialePersonale: number;

  regime: Regime;
  gruppoAteco: string;
  coefficienteRedditivita: number;
  /**
   * L'attività ha i requisiti di novità dell'agevolazione.
   *
   * È l'unica cosa che la data di apertura non dice: non aver svolto la stessa
   * attività nei tre anni precedenti, non proseguire quella di qualcun altro.
   * L'aliquota invece **non si dichiara**: la deriva `aliquotaSostitutivaEffettiva`
   * dalla data e dall'anno d'imposta.
   */
  nuovaAttivita: boolean;
  limiteForfettario: number;
  sogliaUscita: number;
  /**
   * Le stesse due soglie **ai fini dell'IVA**, copiate come le altre due.
   *
   * Opzionali perché gli archivi scritti prima del doppio binario non le hanno,
   * e la loro assenza vale esattamente quello che valeva allora: le soglie IVA
   * sono quelle delle imposte, quindi lo stato «forfettario con IVA» non
   * esiste. Vedi `doppio-binario.ts`, che non ha un interruttore proprio
   * proprio perché la risposta sta qui.
   */
  limiteForfettarioIva?: number;
  sogliaUscitaIva?: number;
  /**
   * La data da cui il forfettario applica l'IVA, in ISO. `null` di norma.
   *
   * Non è un interruttore: è una data, perché l'IVA può cominciare a metà anno
   * — dall'operazione che supera la soglia di uscita — e una fattura di
   * febbraio non deve portarla solo perché a novembre il fatturato è cresciuto.
   * Chi non applica l'IVA ha `null`, e `null` è anche quello che vale per ogni
   * archivio scritto prima che questo campo esistesse.
   *
   * L'app la **propone** quando il fatturato supera la soglia, con la data
   * dell'operazione che l'ha superata, e non la scrive da sola: cambiare
   * questo campo cambia l'IVA di ogni fattura emessa dopo quella data, e
   * ritoccare documenti già mandati a un cliente non è una cosa che un'app
   * decide al posto di chi li ha firmati.
   */
  ivaDal?: string | null;

  aliquotaIva: number;
  periodicitaIva: PeriodicitaIva;
  maggiorazioneTrimestrale: number;

  scaglioniIrpef: ScaglioneIrpef[];
  /**
   * Addizionali all'IRPEF: aliquota unica, oppure scaglioni propri.
   *
   * Molte regioni le applicano progressivamente come l'IRPEF, e con un'aliquota
   * sola non sono rappresentabili: chi mettesse quella del proprio scaglione
   * pagherebbe più del dovuto su tutta la parte bassa del reddito. Quando gli
   * scaglioni ci sono comandano loro, e `addizionale*` resta il valore da cui
   * si riparte se si torna all'aliquota unica.
   *
   * La soglia di esenzione non è una franchigia: sotto non si paga niente,
   * sopra si paga sull'intero imponibile. `0` significa nessuna esenzione.
   */
  addizionaleRegionale: number;
  scaglioniAddizionaleRegionale?: ScaglioneIrpef[] | null;
  esenzioneAddizionaleRegionale?: number;
  addizionaleComunale: number;
  scaglioniAddizionaleComunale?: ScaglioneIrpef[] | null;
  esenzioneAddizionaleComunale?: number;
  /**
   * Dove si versano le due addizionali: il codice della regione e il nome del
   * comune, scritto a mano.
   *
   * Non entrano nel calcolo — l'aliquota è quella dei campi qui sopra — ma
   * dicono a quale delibera l'aliquota si riferisce: un'addizionale dello
   * 0,8 % senza il nome del comune è un numero che nessuno può verificare.
   * Per ora vivono nella schermata Parametri; il posto dove servirebbero
   * davvero è il prospetto stampato, e non ci sono ancora.
   *
   * Dei comuni non c'è nessun elenco precaricato: sono quasi ottomila e
   * cambiano aliquota ogni anno. Una tabella del genere dentro un'app
   * local-first invecchia nell'installazione di chi la usa.
   */
  regione?: string | null;
  comune?: string | null;
  detrazioniPersonali: number;
  fondoPensione: number;

  gestione: Gestione;
  aliquotaGestioneSeparata: number;
  massimaleGs: number;
  minimaleGs: number;
  /**
   * I contributi fissi, **solo se l'utente li scavalca**.
   *
   * L'importo di legge lo conosce l'app, per gestione, e lo legge dai parametri
   * dell'anno: questo campo entra nel calcolo soltanto quando è nell'elenco dei
   * `dichiarati`. Serve ai casi agevolati, che l'app non può indovinare — la
   * riduzione del 35 % dei forfettari, il 50 % di chi ha più di 65 anni ed è già
   * pensionato, il 50 % dei nuovi iscritti.
   *
   * Prima era una media dell'app (4.600 €) usata sempre, e chi era agevolato non
   * aveva modo di sapere che quel campo lo doveva toccare.
   */
  contributiFissi: number;

  /**
   * La cassa professionale, quando la gestione è `cassa`.
   *
   * Opzionale perché gli archivi scritti prima di questo blocco non ce l'hanno:
   * la migrazione lo riempie, e `cassaDi()` tratta l'assenza come «cassa non
   * configurata» senza che la migrazione debba essere già passata — un backup
   * importato in una scheda appena aperta non può contarci.
   *
   * Prima qui c'erano due numeri sciolti, `aliquotaSoggettivaCassa` e
   * `aliquotaIntegrativaCassa`, e uno dei due aveva una media dell'app come
   * valore: il 15 % che non era di nessuno. Vedi `cassa.ts`.
   */
  cassa?: Cassa;

  rivalsaAttiva: boolean;
  aliquotaRivalsa: number;
  ritenutaAttiva: boolean;
  aliquotaRitenuta: number;
  importoBollo: number;
  sogliaBollo: number;
  bolloAddebitato: boolean;
  terminiPagamento: number;

  giorniLavorativi: number;
  oreFatturabiliGiorno: number;
  /**
   * `null` finché non la si dichiara.
   *
   * Questi tre campi non hanno un valore ragionevole da indovinare: la tariffa
   * di un idraulico e quella di un avvocato non si somigliano, il netto voluto
   * è un desiderio e i costi fissi li conosce solo chi li paga. Un numero
   * plausibile scritto qui dall'app verrebbe lasciato lì, e da quel momento il
   * punto di pareggio e il fatturato necessario sarebbero costruiti su
   * un'invenzione senza che nessuno se ne accorga.
   */
  tariffaOraria: number | null;

  nettoDesiderato: number | null;
  percentualeAccantonamento: number;
  costiFissiAnnui: number | null;

  /**
   * Il concordato preventivo biennale, se si è aderito.
   *
   * Opzionale perché gli archivi scritti prima che questo blocco esistesse non
   * ce l'hanno, e la loro assenza vuol dire esattamente quello che diceva
   * allora: non ho aderito. La migrazione lo riempie con i valori predefiniti,
   * `concordatoPredefinito()` in `cpb.ts`, e il motore tratta `undefined` come
   * «non aderito» senza bisogno che la migrazione sia già passata — un backup
   * importato in una scheda appena aperta non può contare su di lei.
   */
  concordato?: Concordato;
};

/** Fattura come sta nel database: solo campi inseriti, mai derivati. */
export type Fattura = {
  id: string;
  dataEmissione: string;
  numero: string;
  clienteId: string;
  descrizione: string;
  tipoRicavo: TipoRicavo;
  imponibile: number;
  /** Aliquota IVA della singola operazione: 0 in forfettario, o esente/fuori campo. */
  aliquotaIva?: number;
  dataIncasso?: string | null;
  /**
   * Quanto è arrivato in banca: **IVA compresa e al netto della ritenuta**,
   * cioè la stessa base di `nettoIncasso`. È la cifra che si legge sull'estratto
   * conto senza fare nessun conto, ed è il motivo per cui non è l'imponibile.
   *
   * **Assente vuol dire «è arrivato tutto».** È la semantica che l'app ha
   * sempre avuto — `dataIncasso` valorizzata significava l'incasso intero — e
   * tenerla vuol dire che nessun archivio scritto prima di questo campo cambia
   * un numero il giorno in cui il campo è comparso.
   *
   * Da qui il motore ricava la quota incassata **in proporzione**: su un
   * pagamento al netto di una nota di credito la proporzione è esatta, su un
   * acconto qualsiasi è un'approssimazione — dichiarata in APPROSSIMAZIONI.md
   * il giorno in cui il primo acconto parziale entra in un archivio vero.
   */
  importoIncassato?: number;
};

/**
 * Nota di credito emessa: uno storno, non una fattura col meno davanti.
 *
 * È un documento a sé perché a sé lo tratta il fisco — ha una numerazione
 * propria, riduce il volume d'affari e l'IVA a debito — e perché un imponibile
 * negativo dentro `Fattura` si sarebbe infilato in ogni somma, ogni filtro e
 * ogni grafico scritti finora, dove nessuno lo aspetta.
 *
 * `imponibile` è **positivo**: il segno lo dà il tipo di documento, non il
 * numero. Chi scrive «-500» nel modulo intende cinquecento di storno, e
 * conservarlo negativo aprirebbe la porta alla doppia negazione — il difetto
 * che qui produce un totale plausibile e sbagliato.
 */
export type NotaCredito = {
  id: string;
  /** Comanda sull'IVA: il debito si riduce alla data del documento. */
  dataDocumento: string;
  numero: string;
  clienteId: string;
  descrizione: string;
  /** Sempre positivo. Lo storno che rappresenta. */
  imponibile: number;
  aliquotaIva?: number;
  /**
   * Quando il denaro torna indietro davvero, o si compensa. Comanda sui ricavi
   * per cassa, esattamente come `dataIncasso` su una fattura. `null` finché non
   * è avvenuto: la nota esiste e riduce l'IVA, ma non ha ancora ridotto incassi.
   */
  dataRimborso?: string | null;
  /**
   * A quali fatture si riferisce, e per quanto.
   *
   * Più di una perché uno storno può coprire due mesi di retainer: senza questo
   * si finisce per spezzare la nota in due note finte pur di farla stare, cioè
   * si sporcano i dati per aggirare il vincolo. Il residuo — di qua e di là —
   * non si salva, si calcola.
   */
  riconciliazioni?: { fatturaId: string; imponibile: number }[];
};

/** Costo come sta nel database. */
export type Costo = {
  id: string;
  dataDocumento: string;
  fornitore: string;
  categoria: string;
  descrizione: string;
  natura: NaturaCosto;
  imponibile: number;
  aliquotaIva: number;
  percentualeDeducibilita: number;
  /** Auto 40%, telefonia 50%, ristoranti 75%: l'Excel forzava 100%. */
  percentualeDetraibilitaIva?: number;
  dataPagamento?: string | null;
};

export type VersamentoF24 = {
  id: string;
  /** Quando è uscito dal conto. Comanda sulla deduzione dei contributi. */
  data: string;
  tipo: TipoVersamento;
  importo: number;
  /**
   * A quale anno d'imposta si riferisce.
   *
   * Non è la data: a giugno si versano insieme il saldo dell'anno prima e il
   * primo acconto di quello in corso, e sono due anni diversi. Senza questo
   * campo un saldo 2025 pagato a giugno 2026 riduceva il dovuto del 2026.
   *
   * Assente sui versamenti registrati prima che il campo esistesse: valgono
   * per l'anno della data, e il prospetto dichiara quali sono e quanto pesano
   * invece di far finta di saperlo.
   */
  annoImposta?: number;
  /**
   * Da quale conto è uscito l'F24.
   *
   * Non è un dettaglio contabile: è l'unico modo che l'app ha di sapere se le
   * tasse le paga il conto dell'attività o quello personale, e i due casi
   * portano a due numeri diversi sulla stessa schermata.
   *
   * Se le paga l'attività, il prelievo che arriva sul conto personale è già
   * **netto**: il fisco è uscito prima. Il modulo personale, che sulle entrate
   * rimette da parte la quota di accantonamento, toglierebbe lo stesso carico
   * una seconda volta — vedi APPROSSIMAZIONI.md, «Il prelievo netto tassato
   * due volte». Se le paga il conto personale, il prelievo è lordo e la quota
   * è giusta.
   *
   * Qui il campo risolve solo la metà che riguarda la cassa dell'attività:
   * un F24 pagato dal conto personale non è un'uscita di quel conto, e
   * `calcolaCashflow` non lo sottrae. Resta versato a tutti gli effetti
   * fiscali — il prospetto, l'accantonamento e lo scadenzario lo contano come
   * prima, perché il fisco non guarda da quale conto arriva il bonifico.
   *
   * Assente sui versamenti registrati prima che il campo esistesse: valgono
   * come pagati dall'attività, che è quello che l'app faceva allora.
   */
  pagatoDa?: "attivita" | "personale";
};

/** Fattura con i campi derivati calcolati. Non si salva mai così. */
export type FatturaCalcolata = Fattura & {
  aliquotaIvaApplicata: number;
  iva: number;
  rivalsa: number;
  integrativaCassa: number;
  bollo: number;
  bolloACarico: number;
  ritenuta: number;
  totale: number;
  nettoIncasso: number;
  /** Imponibile + rivalsa: la quota che concorre a formare il reddito. */
  ricavoRilevante: number;
  /** Quanto è arrivato davvero, sulla base di `nettoIncasso`. Zero se non incassata. */
  incassato: number;
  /**
   * La frazione della fattura che è entrata: 1 quando è arrivato tutto, 0 quando
   * non è arrivato niente. Sopra 1 solo quando qualcuno ha digitato più del
   * totale — e allora `incassoEccessivo` lo dice.
   */
  quotaIncassata: number;
  /** `ricavoRilevante` per la quota incassata: la parte che forma reddito per cassa. */
  ricavoIncassato: number;
  /** Quanto resta da incassare: il dovuto dopo le note, meno quello che è arrivato. */
  daIncassare: number;
  /** È arrivato più del totale della fattura: una cifra digitata male. */
  incassoEccessivo: boolean;
  /**
   * È arrivato più del dovuto dopo le note: il rimborso che devi, con il suo
   * importo. Zero quando l'importo incassato non è dichiarato, perché lì non si
   * sa e non si indovina.
   */
  rimborsoDovuto: number;
  scadenza: string;
  stato: "incassato" | "parziale" | "daIncassare" | "scaduto";
  giorniIncasso: number | null;
  giorniRitardo: number;
};

export type CostoCalcolato = Costo & {
  iva: number;
  totale: number;
  costoDeducibile: number;
  ivaDetraibile: number;
  /** Uscita di cassa che resta davvero a carico, al netto dell'IVA recuperabile. */
  costoNetto: number;
  stato: "pagato" | "daPagare";
};

// ————————————————————————————————————————————————————————————
// Concordato preventivo biennale
// ————————————————————————————————————————————————————————————

/**
 * I bienni per cui l'Agenzia ha formulato proposte.
 *
 * Non è un intervallo qualunque: il concordato si accetta **a bienni chiusi**,
 * e il reddito concordato è definito per i due anni di quel biennio e per
 * nessun altro. Un elenco chiuso invece di due numeri liberi perché un anno
 * scritto a mano è un anno che prima o poi non coincide con nessuna proposta.
 */
export type BiennioCpb = "2024-2025" | "2025-2026" | "2026-2027" | "2027-2028";

/**
 * Primo ingresso o rinnovo senza interruzione.
 *
 * Cambia una cosa sola, e pesa: la maggiorazione del 10 % sulla seconda rata
 * di acconto si paga al **primo** anno di adesione, non a chi rinnova senza
 * interruzione (art. 20 D.Lgs. 13/2024). Chiederlo è l'unico modo di saperlo:
 * l'app non conosce i bienni precedenti di chi installa oggi.
 */
export type TipoAdesioneCpb = "primoIngresso" | "rinnovo";

/**
 * Il blocco «Concordato preventivo» delle impostazioni di un anno.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché i redditi sono `null` e non zero
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Il reddito concordato arriva dalla proposta dell'Agenzia e quello
 * dell'anno precedente «rettificato» dalla dichiarazione: due numeri che
 * l'app non può calcolare e non deve indovinare. Zero sarebbe un valore
 * plausibile e falso — un concordato da zero euro azzererebbe l'IRPEF — e
 * `null` è l'unico modo di distinguere «non l'ho ancora scritto» da «è zero».
 *
 * Il blocco esiste solo in regime ordinario: dal 2025 i forfettari sono
 * esclusi dal concordato (art. 7-bis L. 88/2026 secondo il brief normativo).
 * Il campo resta nel modello anche per loro — toglierlo cambiando regime
 * vorrebbe dire perdere i dati di chi torna in ordinario — ma il motore non
 * lo guarda.
 */
export type Concordato = {
  aderito: boolean;
  biennio: BiennioCpb;
  tipoAdesione: TipoAdesioneCpb;
  /**
   * Quando si è aderito, in ISO. Serve a una cosa sola: capire se vale il
   * tetto degli 85.000 € sull'imposta sostitutiva, che non si applica a chi
   * ha aderito ai primi due bienni entro il 12 giugno 2025.
   */
  dataAdesione: string | null;
  /** Il reddito concordato **di quest'anno**, dalla proposta dell'Agenzia. */
  redditoConcordato: number | null;
  /** Il reddito dell'anno precedente, rettificato ai sensi degli artt. 15-16. */
  redditoPrecedenteRettificato: number | null;
  /** Il voto ISA dell'anno precedente al biennio: da 1 a 10, decimali ammessi. */
  votoIsa: number | null;
  /** L'opzione per l'imposta sostitutiva sul maggior reddito concordato. */
  sostitutiva: boolean;
};

// ————————————————————————————————————————————————————————————
// Cassa professionale
// ————————————————————————————————————————————————————————————

/**
 * I parametri della cassa professionale di chi la usa.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché i numeri non li sa l'app, e perché sono `null`
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Le casse private sono una ventina e non si somigliano: Forense, Inarcassa,
 * ENPAM, ENPAP, Geometri hanno aliquote, minimi e scaglioni diversi, e li
 * cambiano con i loro regolamenti. Un'app local-first che ne tenesse una
 * tabella mostrerebbe fra due anni, come «la tua aliquota», un numero di due
 * anni fa — ed è il modo più efficace di sbagliare.
 *
 * Qui dentro ci sono quindi **i parametri della tua cassa**, scritti da te.
 *
 * Le due aliquote sono `null` finché non le si dichiara, e non zero: zero
 * sarebbe un'aliquota vera, e un contributo di zero euro calcolato su una
 * cassa che non è stata configurata si legge come una buona notizia. `null`
 * invece ferma il calcolo e lo dice — la stessa scelta della tariffa oraria e
 * del reddito concordato.
 *
 * I tre importi sono numeri e non `null`: zero è il loro valore vero quando
 * non ci sono. Una cassa senza minimo esiste; un'aliquota che non c'è, no.
 */
export type Cassa = {
  /** Il nome, per le schermate: «Cassa Forense», «Inarcassa». Libero. */
  nome: string;
  /** Il contributo soggettivo, in frazione: 0,16 vuol dire 16 %. */
  aliquotaSoggettivo: number | null;
  /** Il minimo annuo del soggettivo: si versa comunque, anche sotto. */
  minimoSoggettivo: number;
  /** L'integrativo che si addebita in fattura, in frazione. */
  aliquotaIntegrativo: number | null;
  /** Il minimo annuo dell'integrativo: la differenza resta a carico tuo. */
  minimoIntegrativo: number;
  /** Quote fisse annue — la maternità, per esempio — dovute comunque. */
  contributiFissi: number;
};
