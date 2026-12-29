/**
 * La chiusura dell'anno e i riporti verso quello successivo.
 *
 * Il 31 dicembre non azzera niente. Attraversano il confine il saldo di cassa,
 * le tasse accantonate, il credito IVA, i crediti d'imposta, e le fatture e i
 * costi rimasti in sospeso. Se uno di questi riporti si perde per strada l'app
 * non segnala nulla: mostra un numero credibile e sbagliato. È il motivo per
 * cui questo modulo è puro e testato riga per riga.
 *
 * Nota sulla persistenza: della chiusura si salvano solo le **decisioni**
 * (destinazione del credito IVA, regime confermato, data, note) più
 * un'istantanea di sola lettura. Gli importi dei riporti si ricalcolano sempre
 * dai documenti, così una fattura del 2026 registrata a marzo del 2027 si
 * propaga da sola. L'istantanea non entra mai in un calcolo: serve solo a
 * mostrare che qualcosa è cambiato dopo la chiusura.
 */
import { nonNegativo, round2, somma } from "./aritmetica";
import { annoDi } from "./documenti";
import { dateCosto, dateFattura, ripartisci } from "./competenza";
import { dateNota } from "./note";
import { aliquoteIrpefNonDichiarate, elencoInTesto } from "./parametri-utente";
import { parametriDi, riassuntoProvvisorieta } from "./parametri";
import {
  IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO,
  sogliaIva,
  statoSogliaIva,
} from "./doppio-binario";
import { cambiamentiDiRegime } from "./regime";
import { data, euro } from "../format";
import type { LiquidazioneIva } from "./iva";
import type { Prospetto } from "./motore";
import type { CostoCalcolato, FatturaCalcolata, Impostazioni, ParametriAnno, Regime } from "./tipi";

export type DestinazioneCreditoIva = "compensazione" | "rimborso";

/** Quel tanto del cashflow che serve alla chiusura: saldo e accantonato al 31 dicembre. */
export type SaldiDiFineAnno = {
  saldoFinale: number;
  accantonatoTotale: number;
};

/**
 * Fotografia dei riporti al momento della chiusura.
 * Sola lettura, mai un ingresso di calcolo: confrontarla con i valori ricalcolati
 * è l'unico modo per accorgersi che un documento è stato aggiunto dopo.
 */
export type IstantaneaChiusura = {
  saldoCassa: number;
  accantonato: number;
  creditoIva: number;
  creditoImposte: number;
  ricaviRilevanti: number;
  fattureDaIncassare: number;
  costiDaPagare: number;
  /** Facoltativo: le chiusure salvate prima delle note di credito non ce l'hanno. */
  noteDaRimborsare?: number;
};

/** La chiusura come sta nel database: decisioni, non importi calcolati. */
export type ChiusuraAnno = {
  anno: number;
  /** Data e ora della chiusura, in ISO. */
  chiusaIl: string;
  destinazioneCreditoIva: DestinazioneCreditoIva;
  /** Il regime confermato per l'anno successivo al momento della chiusura. */
  regimeAnnoSuccessivo: Regime;
  note: string;
  istantanea: IstantaneaChiusura;
};

export type Sospesi = {
  numero: number;
  importo: number;
  /**
   * Quanti sono ancora aperti alla data di oggi.
   *
   * Diverso da `numero`: al 31 dicembre una fattura di dicembre non era
   * incassata, ma a marzo può esserlo già. Il riporto conta tutte quelle che
   * attraversano il confine — è la loro cassa a spostarsi di anno — mentre
   * questo conta quelle che restano da sollecitare.
   */
  numeroAncoraAperti: number;
};

/** Quello che passa da un anno al successivo. */
export type Riporto = {
  daAnno: number;
  aAnno: number;
  /** Saldo di cassa al 31 dicembre: diventa il saldo iniziale dell'anno nuovo. */
  saldoCassa: number;
  /** Tasse accantonate e non ancora versate: servono a pagare a giugno. */
  accantonato: number;
  /** Credito IVA residuo al 31 dicembre. */
  creditoIva: number;
  destinazioneCreditoIva: DestinazioneCreditoIva;
  /** Il credito IVA entra nella liquidazione dell'anno nuovo solo se compensato. */
  creditoIvaInLiquidazione: number;
  /** Crediti d'imposta: ritenute eccedenti, versamenti in eccesso, credito non utilizzato. */
  creditoImposte: number;
  /** Fatture emesse e non ancora incassate: diventeranno ricavo dell'anno in cui rientrano. */
  fattureDaIncassare: Sospesi;
  /** Costi con documento nell'anno e non ancora pagati: si dedurranno quando li paghi. */
  costiDaPagare: Sospesi;
  /**
   * Note di credito emesse e non ancora rimborsate.
   *
   * Attraversano il confine come le fatture, con il segno opposto: hanno già
   * ridotto l'IVA a debito di quest'anno — la data del documento è di
   * quest'anno — ma i ricavi caleranno solo nell'anno in cui il denaro torna al
   * cliente. Senza questa riga il riporto direbbe che l'anno nuovo comincia con
   * più ricavi attesi di quanti ne avrà davvero.
   */
  noteDaRimborsare: Sospesi;
  /**
   * Quanto delle note emesse non è agganciato a nessuna fattura.
   *
   * Non cambia un solo numero — una nota emessa riduce ricavi e IVA comunque —
   * ma è la cosa da sistemare prima di chiudere: dopo, ricostruire a cosa si
   * riferiva uno storno di due anni fa non lo fa più nessuno.
   */
  noteNonRiconciliate: number;
};

export function riportoVuoto(daAnno: number): Riporto {
  return {
    daAnno,
    aAnno: daAnno + 1,
    saldoCassa: 0,
    accantonato: 0,
    creditoIva: 0,
    destinazioneCreditoIva: "compensazione",
    creditoIvaInLiquidazione: 0,
    creditoImposte: 0,
    fattureDaIncassare: { numero: 0, importo: 0, numeroAncoraAperti: 0 },
    noteDaRimborsare: { numero: 0, importo: 0, numeroAncoraAperti: 0 },
    noteNonRiconciliate: 0,
    costiDaPagare: { numero: 0, importo: 0, numeroAncoraAperti: 0 },
  };
}

export type IngressoRiporto = {
  anno: number;
  prospetto: Prospetto;
  iva: LiquidazioneIva;
  /** I due saldi di fine anno. Struttura minima: il motore non dipende da `analisi`. */
  cashflow: SaldiDiFineAnno;
  /** La chiusura salvata, se l'anno è stato chiuso. Ne servono solo le decisioni. */
  chiusura?: ChiusuraAnno | null;
};

/**
 * I riporti dall'anno indicato a quello successivo.
 *
 * Gli importi arrivano sempre dal ricalcolo, mai dall'istantanea salvata: se a
 * marzo salta fuori una fattura dell'anno chiuso, il riporto la incorpora senza
 * che nessuno debba ricordarsi di aggiornare qualcosa.
 */
export function calcolaRiporto(ing: IngressoRiporto): Riporto {
  const { anno, prospetto: p, iva, cashflow } = ing;
  const destinazione = ing.chiusura?.destinazioneCreditoIva ?? "compensazione";
  const creditoIva = round2(nonNegativo(iva.creditoFinale));

  // Tre crediti diversi che finiscono nello stesso posto: le ritenute che hanno
  // superato le imposte, i versamenti fatti in eccesso, e il credito dell'anno
  // ancora prima che non è servito.
  const eccedenzaVersamenti = nonNegativo(p.giaVersato - p.totaleDovuto);
  const creditoImposte = round2(
    somma(p.creditoImposta, eccedenzaVersamenti, p.acconti.creditoResiduo),
  );

  // Attraversano il confine sia i documenti la cui cassa cade in un anno
  // successivo, sia quelli che una cassa non ce l'hanno ancora: in entrambi i
  // casi il ricavo o la deduzione non è di quest'anno. Contare solo i secondi
  // farebbe sparire dal riporto la fattura di dicembre incassata a gennaio,
  // che è esattamente il caso per cui il riporto esiste.
  const rf = ripartisci(p.fattureCalcolate, anno, dateFattura);
  const rc = ripartisci(p.costiCalcolati, anno, dateCosto);
  // Le note dalla stessa funzione, con le loro due date: nessuna regola nuova.
  const rn = ripartisci(p.noteCalcolate, anno, dateNota);
  const sospese = [...rf.versoAnniSuccessivi, ...rf.sospesi] as FatturaCalcolata[];
  const daPagare = [...rc.versoAnniSuccessivi, ...rc.sospesi] as CostoCalcolato[];
  const daRimborsare = [...rn.versoAnniSuccessivi, ...rn.sospesi];

  return {
    daAnno: anno,
    aAnno: anno + 1,
    saldoCassa: cashflow.saldoFinale,
    accantonato: cashflow.accantonatoTotale,
    creditoIva,
    destinazioneCreditoIva: destinazione,
    // A rimborso il credito esce dal circuito della liquidazione: chiederlo e
    // insieme compensarlo sarebbe contarlo due volte.
    creditoIvaInLiquidazione: destinazione === "compensazione" ? creditoIva : 0,
    creditoImposte,
    fattureDaIncassare: {
      numero: sospese.length,
      importo: somma(...sospese.map((f) => f.totale)),
      numeroAncoraAperti: rf.sospesi.length,
    },
    costiDaPagare: {
      numero: daPagare.length,
      importo: somma(...daPagare.map((c) => c.totale)),
      numeroAncoraAperti: rc.sospesi.length,
    },
    noteDaRimborsare: {
      numero: daRimborsare.length,
      importo: somma(...daRimborsare.map((n) => n.totale)),
      numeroAncoraAperti: rn.sospesi.length,
    },
    // Tutte le note dell'anno, non solo quelle da rimborsare: una nota già
    // rimborsata e mai agganciata resta un buco nella ricostruzione.
    noteNonRiconciliate: somma(...rn.perCompetenza.map((n) => n.residuo)),
  };
}

export function istantaneaDa(riporto: Riporto, p: Prospetto): IstantaneaChiusura {
  return {
    saldoCassa: riporto.saldoCassa,
    accantonato: riporto.accantonato,
    creditoIva: riporto.creditoIva,
    creditoImposte: riporto.creditoImposte,
    ricaviRilevanti: p.ricaviRilevanti,
    fattureDaIncassare: riporto.fattureDaIncassare.importo,
    costiDaPagare: riporto.costiDaPagare.importo,
    noteDaRimborsare: riporto.noteDaRimborsare.importo,
  };
}

// ————————————————————————————————————————————————————————————
// Cambio di regime
// ————————————————————————————————————————————————————————————

export type MotivoRegime =
  | "nessunCambio"
  | "limiteSuperato"
  | "uscitaImmediata"
  | "rientroDaValutare"
  /** Resti forfettario, ma dall'anno prossimo le fatture portano l'IVA. */
  | "ivaDalProssimoAnno";

export type PropostaRegime = {
  regimeAttuale: Regime;
  regimeProposto: Regime;
  motivo: MotivoRegime;
  /** Il cambio va proposto all'utente, non solo raccontato. */
  daProporre: boolean;
  /** Data da cui decorre il nuovo regime, in ISO. */
  decorrenza: string;
  /** La fattura che ha fatto superare la soglia di uscita immediata, se c'è. */
  fatturaCheSupera: FatturaCalcolata | null;
  /**
   * La data da cui le fatture devono portare l'IVA, se il fatturato la fa
   * scattare. `null` quando per l'IVA non cambia niente — ed è il caso di
   * tutti, finché il doppio binario non esiste.
   *
   * Con `fatturaCheSuperaIva` valorizzata l'IVA parte **da quell'operazione**,
   * in corso d'anno; senza, parte dal 1° gennaio successivo. L'app la propone e
   * non la scrive: cambiarla cambia l'IVA di ogni fattura emessa dopo, e le
   * fatture già mandate a un cliente non le ritocca un'app.
   */
  ivaDal: string | null;
  /** La fattura con cui i ricavi hanno passato la soglia IVA in corso d'anno. */
  fatturaCheSuperaIva: FatturaCalcolata | null;
  titolo: string;
  spiegazione: string;
  conseguenze: string[];
};


/**
 * Le conseguenze del passaggio all'ordinario, in forma breve.
 *
 * L'elenco è quello di `cambiamentiDiRegime`: la proposta di chiusura ne
 * mostra i titoli, il percorso di configurazione anche i dettagli. Una fonte
 * sola, così le aliquote citate sono sempre quelle dell'anno.
 */
function conseguenzeOrdinario(imp: Impostazioni, par: ParametriAnno): string[] {
  return cambiamentiDiRegime("forfettario", "ordinario", imp, par).map((c) => c.titolo);
}

/**
 * Il regime dell'anno successivo, dedotto dai ricavi dell'anno che si chiude.
 *
 * Non è una tendina del Setup che qualcuno deve ricordarsi di girare a gennaio:
 * superata la soglia il cambio è automatico per legge, e l'app deve dirlo nel
 * momento in cui chiude l'anno.
 */
export function proponiRegime(
  p: Prospetto,
  imp: Impostazioni,
  par: ParametriAnno,
  /**
   * I parametri dell'anno che arriva, su cui si decide il regime di quell'anno.
   *
   * Argomento e non lettura interna, per la stessa ragione per cui tutto il
   * motore prende gli ingressi dall'alto: una funzione che legge da sé un
   * registro globale non si può provare su uno stato diverso da quello in
   * vigore, e qui lo stato che va provato sono **due** — con la manovra e
   * senza. Il valore predefinito è quello vero, così nessun chiamante cambia.
   */
  parProssimo: ParametriAnno = parametriDi(p.anno + 1),
): PropostaRegime {
  const anno = p.anno;
  const primoGennaio = `${anno + 1}-01-01`;
  /*
    I limiti con cui si decide il regime dell'anno prossimo sono quelli
    **dell'anno prossimo**.

    Qui si leggevano quelli dell'anno che si chiude, e per dodici anni è stata
    la stessa cosa: il limite non si era mai mosso. Dal 2027 si muove, e
    95.000 € incassati nel 2026 davano «Dal 1° gennaio 2027 sei in regime
    ordinario» — vero con la legge vigente, falso se la manovra porta il limite
    a 100.000, cioè esattamente la domanda a cui la frase doveva rispondere.
  */
  const prossimo = parProssimo;
  const limiteProssimo = prossimo.limiteForfettario;
  const limiteIvaProssimo = prossimo.limiteForfettarioIva;
  /*
    Il doppio binario dell'anno prossimo si legge dai suoi limiti, con la stessa
    definizione di `doppioBinarioPrevisto`: se coincidono, lo stato di mezzo non
    esiste e «forfettario con IVA» non va nemmeno nominato.
  */
  const doppioBinarioProssimo = limiteIvaProssimo < limiteProssimo;
  /*
    Il finale aperto: i parametri dell'anno prossimo possono non essere ancora
    definitivi — nel momento in cui questo si scrive il 2027 non lo è — e allora
    la frase va letta sapendo che il numero su cui poggia può cambiare prima di
    gennaio. È il caso di chi sta fra 85.000 e 100.000 adesso.
  */
  const avvertenzaProvvisoria = prossimo.provvisorio
    ? ` I limiti del ${anno + 1} non sono ancora definitivi: ${riassuntoProvvisorieta(prossimo)} Ricontrolla a gennaio prima di decidere.`
    : "";

  /*
    L'IVA dovuta in corso d'anno: una corsa sua, con un traguardo suo.

    Si misura sulle soglie **di quest'anno**, come l'uscita immediata dal
    regime: una soglia superata è superata sotto le regole del suo anno, e la
    soglia nuova non vale a ritroso.
  */
  const ivaSubitoDovuta = statoSogliaIva(p.ricaviRilevanti, imp) === "uscitaImmediata";
  const fatturaIva = ivaSubitoDovuta ? fatturaCheSupera(p, sogliaIva(imp)) : null;
  const ivaDaSubito = ivaSubitoDovuta ? (fatturaIva?.dataIncasso ?? `${anno}-01-01`) : null;
  const conseguenzeIva = (dal: string) => [
    `Dal ${data(dal)} le fatture portano l'IVA: imponibile, aliquota e imposta in ogni documento.`,
    "Niente imposta di bollo sulle fatture con IVA: la sostituisce l'IVA stessa.",
    "Compaiono le liquidazioni periodiche, la LIPE, la dichiarazione IVA annuale e l'acconto di dicembre.",
    `L'IVA sugli acquisti resta ${IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO ? "detraibile" : "non detraibile, in via prudenziale: il punto non è chiarito"}.`,
    "Coefficiente, imposta sostitutiva, contributi e assenza di ritenuta non cambiano: il forfettario resta quello per le imposte.",
  ];

  if (imp.regime === "ordinario") {
    // Il rientro nel forfettario è possibile ma dipende da requisiti che l'app
    // non conosce (spese per dipendenti, partecipazioni, redditi da lavoro
    // dipendente). Si segnala, non si propone.
    /*
      Il limite è quello delle impostazioni dell'anno, lo stesso su cui il
      motore decide `statoSoglia`. Qui si leggeva quello dei parametri: due
      fonti per la stessa soglia, e la chiusura poteva dire «saresti sotto il
      limite» misurando su un numero che il prospetto non aveva usato.
    */
    const sottoLimite = p.ricaviRilevanti <= imp.limiteForfettario;
    return {
      regimeAttuale: "ordinario",
      regimeProposto: "ordinario",
      motivo: sottoLimite ? "rientroDaValutare" : "nessunCambio",
      daProporre: false,
      decorrenza: primoGennaio,
      fatturaCheSupera: null,
      // L'ordinario l'IVA la applica già: non c'è nessuna data da proporre.
      ivaDal: null,
      fatturaCheSuperaIva: null,
      titolo: sottoLimite
        ? "Resti in ordinario, ma il forfettario tornerebbe accessibile"
        : "Nessun cambio di regime",
      spiegazione: sottoLimite
        ? `Con ${euro(p.ricaviRilevanti)} di ricavi saresti sotto il limite di ${euro(imp.limiteForfettario)}. Il rientro nel forfettario dipende anche da requisiti che l'app non conosce: valutalo con il commercialista prima di cambiare.`
        : "I ricavi non fanno scattare alcun passaggio automatico di regime.",
      conseguenze: [],
    };
  }

  if (p.soglia.stato === "uscitaImmediata") {
    const fattura = fatturaCheSupera(p, imp.sogliaUscita);
    return {
      regimeAttuale: "forfettario",
      regimeProposto: "ordinario",
      motivo: "uscitaImmediata",
      daProporre: true,
      // L'uscita immediata non aspetta gennaio: colpisce l'anno in corso.
      decorrenza: fattura?.dataIncasso ?? `${anno}-01-01`,
      fatturaCheSupera: fattura,
      /*
        Due date diverse, e non è un dettaglio: con la manovra l'IVA scatta a
        100.000 € e il regime decade a 115.000, quindi chi supera il secondo ha
        dovuto l'IVA da un'operazione **precedente** a quella che l'ha portato
        in ordinario. Senza doppio binario le due coincidono, ed è il caso di
        oggi.
      */
      ivaDal: ivaDaSubito ?? fattura?.dataIncasso ?? `${anno}-01-01`,
      fatturaCheSuperaIva: fatturaIva ?? fattura,
      titolo: `Uscita immediata dal forfettario: sei già in ordinario per il ${anno}`,
      spiegazione: `Hai superato ${euro(imp.sogliaUscita)} di ricavi: il forfettario decade nello stesso anno, non dal successivo.${
        fattura
          ? ` La soglia è stata superata con la fattura ${fattura.numero || "senza numero"} incassata il ${fattura.dataIncasso}: da quell'operazione in poi l'IVA è dovuta.`
          : ""
      } È il caso in cui conviene sentire il commercialista prima di emettere altro.`,
      conseguenze: [
        `L'IVA è dovuta sulle operazioni dal superamento in poi, anche se le fatture sono state emesse senza.`,
        ...conseguenzeOrdinario(imp, par),
      ],
    };
  }

  if (p.ricaviRilevanti > limiteProssimo) {
    return {
      regimeAttuale: "forfettario",
      regimeProposto: "ordinario",
      motivo: "limiteSuperato",
      daProporre: true,
      decorrenza: primoGennaio,
      fatturaCheSupera: null,
      ivaDal: ivaDaSubito,
      fatturaCheSuperaIva: fatturaIva,
      titolo: `Dal 1° gennaio ${anno + 1} sei in regime ordinario`,
      spiegazione: `Con ${euro(p.ricaviRilevanti)} di ricavi incassati hai superato il limite di ${euro(limiteProssimo)} che vale per il ${anno + 1}. Il ${anno} resta forfettario fino in fondo; è l'anno successivo che cambia, e cambia per legge.${avvertenzaProvvisoria}`,
      conseguenze: [
        ...(ivaDaSubito
          ? [`L'IVA è dovuta già nel ${anno}, dalle operazioni dal ${data(ivaDaSubito)} in poi.`]
          : []),
        ...conseguenzeOrdinario(imp, par),
      ],
    };
  }

  /*
    Lo stato nuovo: resti forfettario, ma le fatture portano l'IVA.

    Vale quando i ricavi hanno passato il limite IVA dell'anno prossimo senza
    passare quello delle imposte. Con il doppio binario spento questo ramo non
    si raggiunge mai, perché i due limiti coincidono e il ramo di sopra ha già
    risposto.
  */
  if (doppioBinarioProssimo && p.ricaviRilevanti > limiteIvaProssimo) {
    return {
      regimeAttuale: "forfettario",
      regimeProposto: "forfettario",
      motivo: "ivaDalProssimoAnno",
      daProporre: true,
      decorrenza: primoGennaio,
      fatturaCheSupera: null,
      ivaDal: ivaDaSubito ?? primoGennaio,
      fatturaCheSuperaIva: fatturaIva,
      titolo: `Dal 1° gennaio ${anno + 1} resti forfettario, ma con l'IVA in fattura`,
      spiegazione: `Con ${euro(p.ricaviRilevanti)} di ricavi hai superato ${euro(limiteIvaProssimo)}, che è il limite oltre il quale il forfettario applica l'IVA, ma sei sotto ${euro(limiteProssimo)}: il regime resta, l'IVA si aggiunge. Il ${anno} non cambia.${avvertenzaProvvisoria}`,
      conseguenze: conseguenzeIva(ivaDaSubito ?? primoGennaio),
    };
  }

  return {
    regimeAttuale: "forfettario",
    regimeProposto: "forfettario",
    motivo: "nessunCambio",
    daProporre: false,
    decorrenza: primoGennaio,
    fatturaCheSupera: null,
    ivaDal: ivaDaSubito,
    fatturaCheSuperaIva: fatturaIva,
    titolo: "Resti in regime forfettario",
    spiegazione: `Con ${euro(p.ricaviRilevanti)} di ricavi sei sotto il limite di ${euro(limiteProssimo)}: il ${anno + 1} parte con lo stesso regime.${avvertenzaProvvisoria}`,
    conseguenze: ivaDaSubito ? conseguenzeIva(ivaDaSubito) : [],
  };
}

/** La fattura, in ordine di incasso, con cui i ricavi hanno passato la soglia. */
function fatturaCheSupera(p: Prospetto, soglia: number): FatturaCalcolata | null {
  const incassate = p.fattureCalcolate
    .filter((f) => f.dataIncasso && annoDi(f.dataIncasso) === p.anno)
    .sort((a, b) => (a.dataIncasso as string).localeCompare(b.dataIncasso as string));
  let cumulato = 0;
  for (const f of incassate) {
    cumulato = round2(cumulato + f.ricavoRilevante);
    if (cumulato > soglia) return f;
  }
  return null;
}

// ————————————————————————————————————————————————————————————
// Controlli prima di chiudere, e scostamenti dopo
// ————————————————————————————————————————————————————————————

export type Controllo = {
  id: string;
  gravita: "blocco" | "attenzione" | "informazione";
  titolo: string;
  dettaglio: string;
};

/**
 * Cosa guardare prima di chiudere.
 *
 * Nessuno di questi controlli impedisce la chiusura tranne i parametri
 * provvisori: chiudere un anno con documenti in sospeso è legittimo, ma è
 * meglio saperlo prima che dopo.
 */
export function controlliChiusura(ing: {
  riporto: Riporto;
  prospetto: Prospetto;
  parametri: ParametriAnno;
  oggi: string;
}): Controllo[] {
  const { riporto: r, prospetto: p, parametri: par, oggi } = ing;
  const controlli: Controllo[] = [];

  if (par.provvisorio) {
    controlli.push({
      id: "parametri-provvisori",
      gravita: "blocco",
      titolo: `I parametri del ${par.anno} non sono definitivi`,
      dettaglio:
        `${riassuntoProvvisorieta(par)} Chiudere adesso significherebbe congelare una decisione presa su numeri stimati.`,
    });
  }

  if (annoDi(oggi) <= p.anno) {
    controlli.push({
      id: "anno-in-corso",
      gravita: "attenzione",
      titolo: `Il ${p.anno} non è ancora finito`,
      // «I riporti si muoveranno ancora» diceva il vero e si capiva male:
      // sembrava che un anno chiuso continuasse a cambiare da sé, e che
      // «chiuso» non volesse dire niente. Qui si dice cosa succede davvero a
      // chi chiude oggi e registra una fattura di ottobre domani.
      dettaglio:
        `Puoi chiudere lo stesso. Chiudere registra le tue decisioni sul ${p.anno} — ` +
        "destinazione del credito IVA, regime dell'anno dopo — e ne fotografa i numeri; " +
        `non congela niente e non impedisce di registrare altri documenti nel ${p.anno}. ` +
        "Se dopo la chiusura aggiungi una fattura di ottobre, i riporti la incorporano da soli " +
        `e il ${p.anno + 1} si aggiorna: l'anno non si riapre, e non devi riaprirlo tu. ` +
        "Se qualcosa si muove, in testa alla schermata compare l'elenco di cosa è cambiato rispetto alla fotografia.",
    });
  }

  /*
    Un versamento senza anno d'imposta è contato sull'anno della sua data, che
    è la ricaduta e non un dato: se qualcuno di quelli era il saldo dell'anno
    prima, il saldo residuo che si sta per fotografare è più basso del vero.
    Chiudere è il momento in cui quel numero smette di essere provvisorio.
  */
  if (p.versamentiSenzaAnno > 0) {
    controlli.push({
      id: "versamenti-senza-anno",
      gravita: "attenzione",
      titolo: `${euro(p.versamentiSenzaAnno)} di versamenti senza anno d'imposta`,
      dettaglio:
        `Sono contati sul ${p.anno} perché è l'anno in cui li hai pagati, ma a giugno si versa ` +
        `insieme il saldo del ${p.anno - 1} e il primo acconto del ${p.anno}: se qualcuno di ` +
        "questi era un saldo dell'anno prima, qui sta abbassando il dovuto dell'anno sbagliato. " +
        "Assegna l'anno d'imposta dal Cashflow, poi chiudi.",
    });
  }

  if (r.fattureDaIncassare.numero > 0) {
    controlli.push({
      id: "fatture-sospese",
      gravita: "attenzione",
      titolo: `${r.fattureDaIncassare.numero} fatture emesse e non incassate`,
      dettaglio: `${euro(r.fattureDaIncassare.importo)} che diventeranno ricavo dell'anno in cui rientrano. L'IVA, invece, è già di competenza del ${p.anno}.`,
    });
  }

  if (r.costiDaPagare.numero > 0) {
    controlli.push({
      id: "costi-sospesi",
      gravita: "attenzione",
      titolo: `${r.costiDaPagare.numero} costi registrati e non pagati`,
      dettaglio: `${euro(r.costiDaPagare.importo)} che si dedurranno nell'anno del pagamento, mentre l'IVA è detraibile già nel ${p.anno}.`,
    });
  }

  if (r.creditoIva > 0) {
    controlli.push({
      id: "credito-iva",
      gravita: "informazione",
      titolo: `Credito IVA di ${euro(r.creditoIva)}`,
      dettaglio:
        r.destinazioneCreditoIva === "compensazione"
          ? "Scelto per la compensazione: entra come credito iniziale nella liquidazione dell'anno nuovo."
          : "Scelto per il rimborso: esce dal circuito della liquidazione e non riduce i versamenti dell'anno nuovo.",
    });
  }

  if (r.accantonato > 0) {
    controlli.push({
      id: "accantonato",
      gravita: "informazione",
      titolo: `${euro(r.accantonato)} di tasse accantonate`,
      dettaglio:
        "Restano impegnate anche dopo il 1° gennaio: servono a pagare il saldo di giugno e non tornano a contarsi come liquidità libera.",
    });
  }

  return controlli;
}

export type Scostamento = {
  voce: string;
  allaChiusura: number;
  adesso: number;
  differenza: number;
};

/**
 * Cosa è cambiato dopo la chiusura.
 *
 * Non è un errore: è la fattura ritrovata a marzo. Serve a decidere se riaprire
 * l'anno e ricontrollarlo, invece di scoprirlo dal commercialista.
 */
export function scostamentiDaChiusura(
  chiusura: ChiusuraAnno,
  riportoAttuale: Riporto,
  prospetto: Prospetto,
): Scostamento[] {
  const attuale = istantaneaDa(riportoAttuale, prospetto);
  const voci: [string, keyof IstantaneaChiusura][] = [
    ["Ricavi rilevanti", "ricaviRilevanti"],
    ["Saldo di cassa", "saldoCassa"],
    ["Tasse accantonate", "accantonato"],
    ["Credito IVA", "creditoIva"],
    ["Crediti d'imposta", "creditoImposte"],
    ["Fatture da incassare", "fattureDaIncassare"],
    ["Costi da pagare", "costiDaPagare"],
    ["Note da rimborsare", "noteDaRimborsare"],
  ];

  return voci
    .map(([voce, campo]) => {
      // Le chiusure salvate prima delle note di credito non hanno quella voce
      // nell'istantanea: si legge come zero, che è quello che valeva allora.
      const allaChiusura = chiusura.istantanea[campo] ?? 0;
      const adesso = attuale[campo] ?? 0;
      return { voce, allaChiusura, adesso, differenza: round2(adesso - allaChiusura) };
    })
    .filter((s) => s.differenza !== 0);
}

// ————————————————————————————————————————————————————————————
// Blocco dell'esportazione
// ————————————————————————————————————————————————————————————

export type EsitoEsportazione =
  | { consentita: true }
  | { consentita: false; motivo: string };

/**
 * Il prospetto si può esportare?
 *
 * No, finché i parametri dell'anno sono provvisori. Un PDF ha l'aria di un
 * documento definitivo: se poggia su aliquote dell'anno prima e finisce dal
 * commercialista, l'errore non si vede più.
 */
export function esportazioneProspettoConsentita(
  par: ParametriAnno,
  imp?: Impostazioni,
  /**
   * L'anno d'imposta del prospetto, quando è diverso da quello dei parametri.
   *
   * Serve per un caso che oggi non si vede e che si presenterà da solo: un
   * anno **oltre** l'ultimo file di parametri. `parametriDi` ricade sull'anno
   * più recente disponibile, e quell'anno può benissimo essere definitivo —
   * quindi `provvisorio` è `false` e il blocco qui sotto lascia passare un
   * prospetto calcolato su aliquote di un altro anno.
   *
   * Oggi non succede solo perché il 2027 è provvisorio: il giorno in cui il
   * 2027 diventa definitivo e il 2028 non esiste ancora, il documento esce
   * stampato senza che niente lo dica. È il modo peggiore in cui la promessa
   * del punto 8 dei Termini si può rompere — per una distrazione, in silenzio,
   * su un foglio che qualcuno porta dal commercialista.
   *
   * Assente vale «l'anno è quello dei parametri», che è il caso di chi chiama
   * senza saperne di più.
   */
  anno: number = par.anno,
): EsitoEsportazione {
  if (anno !== par.anno) {
    return {
      consentita: false,
      motivo: `Per il ${anno} non ci sono ancora parametri di legge censiti: il calcolo usa quelli del ${par.anno}. L'export resta bloccato finché i valori del ${anno} non entrano nell'app.`,
    };
  }
  if (par.provvisorio) {
    return {
      consentita: false,
      motivo: `I parametri del ${par.anno} non sono ancora definitivi. ${riassuntoProvvisorieta(par)} L'export resta bloccato finché non escono i valori definitivi.`,
    };
  }
  // Stessa ragione, altra origine: qui le aliquote non mancano all'Italia,
  // mancano all'utente. Un prospetto che finisce dal commercialista non deve
  // contenere un'addizionale che nessuno ha mai confermato — sembrerebbe un
  // dato dichiarato, e nessuno riaprirebbe la domanda.
  const mancanti = imp ? aliquoteIrpefNonDichiarate(imp) : [];
  if (mancanti.length > 0) {
    const elenco = elencoInTesto(mancanti);
    return {
      consentita: false,
      motivo: `Non hai ancora confermato ${elenco}: il calcolo usa una media, e un documento da consegnare non deve contenere aliquote che non hai dichiarato. Si sblocca dai Parametri.`,
    };
  }
  return { consentita: true };
}

