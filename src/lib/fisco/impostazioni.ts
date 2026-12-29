/**
 * Impostazioni predefinite di un anno, derivate dai parametri di legge di
 * quell'anno. L'utente le sovrascrive dal pannello di controllo; i valori di
 * legge restano quelli marcati «da rivedere ogni gennaio».
 */
import { cassaDi, cassaPredefinita } from "./cassa";
import { conValoreProposto } from "./parametri-utente";
import { concordatoPredefinito } from "./cpb";
import { derivato } from "./derivati/registro";
import { eGestioneCommerciale, type Impostazioni, type ParametriAnno } from "./tipi";

export function impostazioniPredefinite(par: ParametriAnno): Impostazioni {
  const gruppo = par.gruppiAteco[0];
  return {
    anno: par.anno,
    // Nessun parametro confermato: i valori che seguono sono medie dell'app
    // finché qualcuno non li dichiara dalla schermata Parametri.
    dichiarati: [],
    nome: "",
    dataAperturaPiva: null,
    saldoInizialeAttivita: 0,
    saldoInizialePersonale: 0,

    regime: "forfettario",
    gruppoAteco: gruppo.codice,
    coefficienteRedditivita: gruppo.coefficiente,
    nuovaAttivita: false,
    limiteForfettario: par.limiteForfettario,
    sogliaUscita: par.sogliaUscitaImmediata,
    /*
      Le soglie IVA del regime, che fino al 2026 erano le stesse delle imposte.
      Si copiano come le altre due e per la stessa ragione: `calcolaFattura`
      non riceve i parametri dell'anno. Vedi `doppio-binario.ts`.
    */
    limiteForfettarioIva: par.limiteForfettarioIva,
    sogliaUscitaIva: par.sogliaUscitaIvaImmediata,
    /*
      Nessuna IVA in fattura: è la condizione di ogni forfettario, e resta
      quella finché non è il fatturato a cambiarla. L'app la propone, non la
      scrive: una data qui dentro cambia l'IVA di tutte le fatture emesse dopo.
    */
    ivaDal: null,

    aliquotaIva: par.aliquotaIvaOrdinaria,
    periodicitaIva: "trimestrale",
    maggiorazioneTrimestrale: par.maggiorazioneTrimestrale,

    scaglioniIrpef: par.scaglioniIrpef.map((s) => ({ ...s })),
    addizionaleRegionale: 0.0173,
    scaglioniAddizionaleRegionale: null,
    esenzioneAddizionaleRegionale: 0,
    addizionaleComunale: 0.008,
    scaglioniAddizionaleComunale: null,
    esenzioneAddizionaleComunale: 0,
    detrazioniPersonali: 0,
    fondoPensione: 0,

    gestione: "separata",
    aliquotaGestioneSeparata: par.aliquotaGestioneSeparata,
    massimaleGs: par.massimaleGestioneSeparata,
    minimaleGs: par.minimaleAnnuo,
    /*
      Il valore di legge degli artigiani, che è anche quello che il modulo
      mostra prima di essere toccato. Non entra nel calcolo finché non lo si
      dichiara: il motore legge l'importo della gestione dai parametri
      dell'anno, e questo campo serve solo a scavalcarlo nei casi agevolati.
    */
    contributiFissi: par.artigianiCommercianti.artigiani.fissi,
    /*
      La cassa professionale, vuota: nessuna aliquota e nessun minimo.

      Prima qui c'erano un 15 % e un 4 %, e il 15 % era una media dell'app che
      il motore usava davvero. Chi scegliesse «cassa» senza compilare niente si
      ritrovava un contributo calcolato al centesimo su un'aliquota che non era
      la sua. Vuoto vuol dire vuoto: il contributo resta zero e la schermata
      dice perché. Vedi `cassa.ts`.
    */
    cassa: cassaPredefinita(),

    rivalsaAttiva: false,
    aliquotaRivalsa: par.aliquotaRivalsaInps,
    ritenutaAttiva: false,
    aliquotaRitenuta: par.aliquotaRitenuta,
    importoBollo: par.importoBollo,
    sogliaBollo: par.sogliaBollo,
    bolloAddebitato: true,
    terminiPagamento: 30,

    giorniLavorativi: 220,
    oreFatturabiliGiorno: 5,
    // Non inventati: si dichiarano nella configurazione, e finché non lo sono
    // le schermate che ne dipendono dicono che manca un dato invece di
    // mostrare un numero costruito su niente.
    tariffaOraria: null,

    nettoDesiderato: null,
    percentualeAccantonamento: 0.3,
    costiFissiAnnui: null,
    // Non aderito, che è la condizione di quasi tutti: il concordato riguarda
    // i soli soggetti ISA, e lo si sceglie una volta ogni due anni.
    concordato: concordatoPredefinito(par.anno),
  };
}

/**
 * Le impostazioni di un anno che non ne ha ancora di proprie.
 *
 * Un anno nuovo non riparte da zero: eredita il profilo dell'ultimo anno
 * censito prima di lui — nome, regime, gestione, ATECO, le aliquote che
 * l'utente aveva dichiarato — e prende dai parametri solo quello che cambia
 * per legge ogni gennaio. Il saldo iniziale resta a zero di proposito: lo
 * porta la chiusura, non l'eredità.
 *
 * Quello che eredita finisce in `ereditati`. Il valore vale, ma non è una
 * risposta data per *questo* anno, e regioni e comuni ritoccano le aliquote
 * ogni anno: la schermata Parametri lo dice invece di spacciarlo per una
 * conferma.
 *
 * Questa funzione è una sola perché la usano in due: la lettura, che mostra un
 * anno mai aperto, e la scrittura, che lo crea appena si tocca qualcosa. Erano
 * due strade diverse — la lettura non ereditava niente — e chi apriva il 2027
 * con un 2026 in ordinario vedeva un profilo forfettario vuoto che cambiava
 * sotto le mani al primo tasto premuto.
 */
export function impostazioniDaPrecedente(
  par: ParametriAnno,
  anno: number,
  precedente: Impostazioni | null,
): Impostazioni {
  const base: Impostazioni = { ...impostazioniPredefinite(par), anno };
  if (!precedente) return base;

  return {
    ...base,
    nome: precedente.nome,
    dataAperturaPiva: precedente.dataAperturaPiva,
    /*
      Un fatto dell'attività, non una scelta dell'anno: senza ereditarlo
      l'agevolazione spariva al secondo anno. Ereditarlo è sicuro adesso che il
      taglio dei cinque anni lo deriva il motore dalla data — prima avrebbe
      portato avanti un 5 % che nessuno faceva più scadere.
    */
    nuovaAttivita: precedente.nuovaAttivita,
    regime: precedente.regime,
    gruppoAteco: precedente.gruppoAteco,
    coefficienteRedditivita: precedente.coefficienteRedditivita,
    gestione: precedente.gestione,
    periodicitaIva: precedente.periodicitaIva,
    rivalsaAttiva: precedente.rivalsaAttiva,
    ritenutaAttiva: precedente.ritenutaAttiva,
    bolloAddebitato: precedente.bolloAddebitato,
    terminiPagamento: precedente.terminiPagamento,
    percentualeAccantonamento: precedente.percentualeAccantonamento,
    giorniLavorativi: precedente.giorniLavorativi,
    oreFatturabiliGiorno: precedente.oreFatturabiliGiorno,
    tariffaOraria: precedente.tariffaOraria,
    nettoDesiderato: precedente.nettoDesiderato,
    costiFissiAnnui: precedente.costiFissiAnnui,
    regione: precedente.regione ?? null,
    comune: precedente.comune ?? null,
    addizionaleRegionale: precedente.addizionaleRegionale,
    scaglioniAddizionaleRegionale: precedente.scaglioniAddizionaleRegionale ?? null,
    esenzioneAddizionaleRegionale: precedente.esenzioneAddizionaleRegionale ?? 0,
    addizionaleComunale: precedente.addizionaleComunale,
    scaglioniAddizionaleComunale: precedente.scaglioniAddizionaleComunale ?? null,
    esenzioneAddizionaleComunale: precedente.esenzioneAddizionaleComunale ?? 0,
    contributiFissi: precedente.contributiFissi,
    /*
      L'IVA, una volta cominciata, continua.

      Chi l'anno scorso applicava l'IVA la applica anche quest'anno: si smette
      di applicarla uscendo dal forfettario — e allora la applica comunque, da
      ordinario — oppure quando il fatturato torna sotto la soglia, che è una
      verifica dell'anno e non un'eredità. Ereditare la data vuol dire che il
      1° gennaio le fatture escono giuste senza che nessuno debba ricordarsi di
      niente; non ereditarla vorrebbe dire emettere senza IVA un documento che
      l'IVA la doveva portare.
    */
    ivaDal: precedente.ivaDal ?? null,
    /*
      La cassa si eredita intera: nome, aliquote, minimi e quote fisse sono i
      dati della propria cassa, non risposte da ridare ogni gennaio. Cambiano
      quando la cassa li cambia, e allora si correggono a mano — come il
      coefficiente di redditività, che si eredita per la stessa ragione.
    */
    cassa: { ...cassaDi(precedente) },
    dichiarati: [...(precedente.dichiarati ?? [])],
    ereditati: [...(precedente.dichiarati ?? [])],
    ereditatiDa: precedente.anno,
    /*
      Il concordato si eredita, **ma non i suoi due redditi**.

      L'adesione copre due anni: il secondo anno del biennio parte da aderito,
      con lo stesso biennio, lo stesso tipo di adesione e lo stesso voto ISA —
      sono fatti di quell'adesione, non risposte da ridare. I due redditi no:
      il concordato del secondo anno è un altro numero della stessa proposta, e
      portare avanti quello del primo anno vorrebbe dire tassare l'anno nuovo
      su una cifra che nessuno ha mai letto. Restano vuoti, il motore non
      applica il concordato finché non ci sono, e la schermata lo dice.
    */
    concordato: precedente.concordato
      ? {
          ...precedente.concordato,
          redditoConcordato: null,
          redditoPrecedenteRettificato: null,
        }
      : concordatoPredefinito(anno),
    // Il saldo iniziale non si eredita: arriva dal riporto della chiusura.
    saldoInizialeAttivita: 0,
    saldoInizialePersonale: 0,
  };
}

/**
 * L'anno censito più vicino **prima** di questo, se c'è.
 *
 * Non `anno - 1` e basta: chi salta dal 2026 al 2028 non deve ritrovarsi un
 * profilo vuoto solo perché il 2027 non l'ha mai aperto.
 */
export function impostazioniPrecedenti(
  anno: number,
  tutte: readonly Impostazioni[],
): Impostazioni | null {
  const prima = tutte.filter((i) => i.anno < anno).sort((a, b) => b.anno - a.anno);
  return prima[0] ?? null;
}

/**
 * Ore fatturabili all'anno: giorni lavorativi × ore al giorno.
 *
 * I due fattori si chiedono al registro anche qui, dentro un file che i campi
 * li scrive e quindi potrebbe leggerli. È una scelta, non un obbligo: questa
 * funzione non scrive niente, **calcola**, e il numero che ne esce diventa la
 * tariffa oraria minima consigliata. Leggere i campi grezzi per la comodità di
 * stare in un file esentato è il modo in cui una regola diventa una formalità.
 */
export function oreFatturabiliAnno(imp: Impostazioni, par: ParametriAnno): number {
  return (
    derivato("giorniLavorativi", imp, par).valore
    * derivato("oreFatturabiliGiorno", imp, par).valore
  );
}

/**
 * Allinea i contributi fissi alla gestione scelta.
 *
 * Il motore l'importo di legge lo legge dai parametri; il campo nei Parametri
 * mostra invece quello scritto in archivio. Se i due divergono — ed è successo:
 * un commerciante vedeva l'importo degli artigiani — il numero calcolato è
 * giusto e quello mostrato no, che è la divergenza peggiore, perché nessuno dei
 * due segnala l'altro.
 *
 * `conValoreProposto` non tocca un valore dichiarato: chi ha una riduzione non
 * se la vede sovrascrivere cambiando gestione.
 */
export function conFissiDiLegge(imp: Impostazioni, par: ParametriAnno): Impostazioni {
  if (!eGestioneCommerciale(imp.gestione)) return imp;
  return conValoreProposto(
    imp,
    "contributiFissi",
    par.artigianiCommercianti[imp.gestione].fissi,
  );
}
