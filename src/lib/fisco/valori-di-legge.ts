/**
 * I valori di legge che le impostazioni tengono in copia, riallineati alla
 * lettura.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Il difetto che questo modulo chiude
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Le impostazioni di un anno conservano una **copia** dei parametri di legge
 * del giorno in cui sono nate: limite del forfettario, soglia di uscita,
 * scaglioni IRPEF, aliquota, massimale e minimale della Gestione Separata. La
 * copia esiste per una ragione vera — `calcolaFattura` non riceve i parametri
 * dell'anno, e deve poter rispondere da sola — ma ha un prezzo: correggere
 * `parametri/<anno>.ts` non cambia i conti di chi quell'anno l'ha già aperto.
 *
 * Misurato sul motore, con lo stesso imponibile di 59.144 €: IRPEF lorda
 * 17.631,92 € con lo scaglione vecchio e 17.131,92 € con quello nuovo. Cinque
 * centoni di differenza che nessuna schermata segnala, e che il giorno in cui
 * `provvisorio` diventa `false` non sarebbero più nemmeno accompagnati da un
 * avviso.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché alla lettura e non con una migrazione
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Una migrazione una tantum sistema l'archivio il giorno in cui gira, e il
 * problema si ripresenta alla correzione successiva: i valori del 2027
 * cambieranno di nuovo a febbraio con le circolari INPS, e probabilmente
 * ancora quando la manovra sarà pubblicata. Riallineare alla lettura vuol dire
 * che l'archivio può restare indietro quanto vuole: chi legge vede sempre i
 * parametri dell'anno, e il valore mostrato e quello usato sono di nuovo lo
 * stesso numero.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Dove si ferma
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Tre confini, e nessuno dei tre è prudenza generica:
 *
 * 1. **Dal 2027 in poi.** Il 2025 e il 2026 hanno parametri definitivi e
 *    archivi nati con quelli: riscriverli non correggerebbe niente e
 *    cambierebbe i numeri di anni già dichiarati.
 * 2. **Solo gli anni aperti.** Un anno chiuso è una decisione presa: il
 *    riporto, il regime dell'anno dopo, la destinazione del credito IVA sono
 *    stati scelti su quei numeri. Riallinearlo vorrebbe dire cambiare sotto
 *    silenzio la base di una scelta già fatta.
 * 3. **Solo gli anni con parametri propri.** Per un anno che ricade su quelli
 *    di un altro, `esportazioneProspettoConsentita` già blocca il documento:
 *    riscrivergli dentro le aliquote di un altro anno toglierebbe la
 *    divergenza che quel blocco esiste per vedere.
 *
 * E non tocca mai le addizionali. Non sono valori di legge nazionale: le
 * deliberano regioni e comuni, l'utente le dichiara, e spostarle da sole
 * sarebbe inventare una delibera. Quello che si può fare — e si fa — è dire
 * che per l'anno nuovo vanno ricontrollate.
 */
import { dataEstesa } from "@/lib/format";
import { etichettaDi } from "./derivati/registro";
import { dichiarato } from "./parametri-utente";
import { eGestioneCommerciale, type Impostazioni, type ParametriAnno, type ScaglioneIrpef } from "./tipi";

/**
 * Il primo anno in cui il riallineamento vale.
 *
 * Non è una data scelta a caso: è il primo anno i cui parametri sono ancora in
 * movimento nel momento in cui qualcuno può già averlo aperto.
 */
export const PRIMO_ANNO_RIALLINEATO = 2027;

/** Un valore riscritto, con il numero che c'era e quello che c'è adesso. */
export type VoceRiallineata = {
  campo: string;
  etichetta: string;
  da: number;
  a: number;
};

/** Un valore lasciato com'era, e il motivo per cui va guardato. */
export type VoceDaRicontrollare = {
  campo: string;
  etichetta: string;
  testo: string;
};

export type Riallineamento = {
  impostazioni: Impostazioni;
  /** Vuoto quando non c'era niente da riscrivere, o quando non si riallinea. */
  riallineati: VoceRiallineata[];
  daRicontrollare: VoceDaRicontrollare[];
};

/**
 * Che cosa valeva una soglia IVA assente.
 *
 * Valeva il gemello delle imposte: è la semantica che `doppio-binario.ts`
 * applica, ed è quello che quegli anni erano davvero. Scrivere zero
 * nell'elenco di cosa è cambiato direbbe che la soglia era zero, cioè che
 * l'IVA era dovuta sempre.
 */
function limiteGemello(imp: Impostazioni, campo: "limiteForfettarioIva" | "sogliaUscitaIva"): number {
  return campo === "limiteForfettarioIva" ? imp.limiteForfettario : imp.sogliaUscita;
}

function stessiScaglioni(a: ScaglioneIrpef[], b: ScaglioneIrpef[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((s, i) => s.limite === b[i].limite && s.aliquota === b[i].aliquota);
}

/**
 * Le impostazioni con i valori di legge dell'anno, e il conto di cosa è
 * cambiato.
 *
 * @param opzioni.chiuso l'anno è stato chiuso: niente si riallinea.
 */
export function riallineaValoriDiLegge(
  imp: Impostazioni,
  par: ParametriAnno,
  opzioni: { chiuso?: boolean } = {},
): Riallineamento {
  const fermo: Riallineamento = { impostazioni: imp, riallineati: [], daRicontrollare: [] };
  if (imp.anno < PRIMO_ANNO_RIALLINEATO) return fermo;
  if (opzioni.chiuso) return fermo;
  if (par.anno !== imp.anno) return fermo;

  const riallineati: VoceRiallineata[] = [];
  const prossime: Impostazioni = { ...imp };

  const numerico = (
    campo: "limiteForfettario" | "sogliaUscita" | "aliquotaGestioneSeparata" | "massimaleGs" | "minimaleGs",
    etichetta: string,
    diLegge: number,
  ) => {
    if (imp[campo] === diLegge) return;
    riallineati.push({ campo, etichetta, da: imp[campo], a: diLegge });
    prossime[campo] = diLegge;
  };

  /** Le due soglie IVA: opzionali, e l'assenza è il caso da correggere. */
  const ivaCopiata = (
    campo: "limiteForfettarioIva" | "sogliaUscitaIva",
    etichetta: string,
    diLegge: number,
  ) => {
    const attuale = imp[campo];
    if (attuale === diLegge) return;
    riallineati.push({ campo, etichetta, da: attuale ?? limiteGemello(imp, campo), a: diLegge });
    prossime[campo] = diLegge;
  };

  numerico("limiteForfettario", etichettaDi("limiteForfettario"), par.limiteForfettario);
  numerico("sogliaUscita", etichettaDi("sogliaUscita"), par.sogliaUscitaImmediata);
  /*
    Anche le due soglie IVA, e queste più delle altre: da loro `applicaIva`
    ricava se il doppio binario esiste. Una riga 2027 che non le ha — nata
    prima che il campo esistesse — risponderebbe «le soglie coincidono, niente
    doppio binario» e terrebbe fuori l'IVA da ogni fattura, anche di chi è
    tenuto ad applicarla. È il difetto dei valori copiati nella sua forma
    peggiore: non un numero sbagliato, un obbligo non visto.
  */
  ivaCopiata("limiteForfettarioIva", "Limite di ricavi ai fini IVA", par.limiteForfettarioIva);
  ivaCopiata("sogliaUscitaIva", "Soglia di uscita ai fini IVA", par.sogliaUscitaIvaImmediata);
  numerico(
    "aliquotaGestioneSeparata",
    etichettaDi("aliquotaGestioneSeparata"),
    par.aliquotaGestioneSeparata,
  );
  numerico("massimaleGs", etichettaDi("massimaleGs"), par.massimaleGestioneSeparata);
  numerico("minimaleGs", etichettaDi("minimaleGs"), par.minimaleAnnuo);

  if (!stessiScaglioni(imp.scaglioniIrpef, par.scaglioniIrpef)) {
    /*
      Gli scaglioni non sono un numero solo, e la voce lo dice con quello che si
      può dire in una riga: dove finisce lo scaglione centrale. È il valore che
      la manovra sposta, ed è quello che un utente riconosce.
    */
    const limiteVecchio = imp.scaglioniIrpef[1]?.limite ?? 0;
    const limiteNuovo = par.scaglioniIrpef[1]?.limite ?? 0;
    riallineati.push({
      campo: "scaglioniIrpef",
      etichetta: "Scaglioni IRPEF",
      da: limiteVecchio,
      a: limiteNuovo,
    });
    prossime.scaglioniIrpef = par.scaglioniIrpef.map((s) => ({ ...s }));
  }

  /*
    I contributi fissi si riallineano **solo se non sono dichiarati**.

    Dichiarati vuol dire che chi li ha scritti ha una riduzione — il 35 % dei
    forfettari, il 50 % dei pensionati over 65, il 50 % dei nuovi iscritti — e
    l'importo ridotto l'app non sa ricalcolarlo. Sovrascriverlo con quello
    pieno farebbe pagare di più a chi paga di meno per legge, in silenzio.

    Resta però un valore dell'anno prima portato avanti dall'eredità, e per
    questo esce nell'elenco di quello che va ricontrollato: l'importo giusto
    sta nel Cassetto previdenziale, quando la circolare esce.
  */
  if (!dichiarato(imp, "contributiFissi")) {
    if (eGestioneCommerciale(imp.gestione)) {
      const diLegge = par.artigianiCommercianti[imp.gestione].fissi;
      if (imp.contributiFissi !== diLegge) {
        riallineati.push({
          campo: "contributiFissi",
          etichetta: etichettaDi("contributiFissi"),
          da: imp.contributiFissi,
          a: diLegge,
        });
        prossime.contributiFissi = diLegge;
      }
    }
  }

  return {
    impostazioni: riallineati.length > 0 ? prossime : imp,
    riallineati,
    daRicontrollare: daRicontrollare(imp, par),
  };
}

/** La scorciatoia per chi vuole solo le impostazioni giuste. */
export function conValoriDiLegge(
  imp: Impostazioni,
  par: ParametriAnno,
  opzioni: { chiuso?: boolean } = {},
): Impostazioni {
  return riallineaValoriDiLegge(imp, par, opzioni).impostazioni;
}

/**
 * Quello che il riallineamento **non** tocca e che va guardato lo stesso.
 *
 * Due casi, e in tutti e due il valore giusto non sta in nessun parametro:
 * l'importo ridotto dei contributi fissi lo decide l'INPS caso per caso, le
 * aliquote delle addizionali le deliberano regioni e comuni. Riscriverli
 * sarebbe inventare; tacere sarebbe lasciar passare per confermato un numero
 * dell'anno prima.
 */
function daRicontrollare(imp: Impostazioni, par: ParametriAnno): VoceDaRicontrollare[] {
  const voci: VoceDaRicontrollare[] = [];

  if (eGestioneCommerciale(imp.gestione) && dichiarato(imp, "contributiFissi")) {
    voci.push({
      campo: "contributiFissi",
      etichetta: etichettaDi("contributiFissi"),
      testo:
        `L'importo ridotto che hai dichiarato resta quello del ${imp.anno - 1}: l'app non lo tocca, perché la tua riduzione non sa ricalcolarla. `
        + `Quando esce la circolare INPS del ${imp.anno}, l'importo aggiornato lo trovi nel Cassetto previdenziale alla voce «contributi dovuti».`,
    });
  }

  const addizionali: [campo: "addizionaleRegionale" | "addizionaleComunale", etichetta: string][] = [
    ["addizionaleRegionale", etichettaDi("addizionaleRegionale")],
    ["addizionaleComunale", etichettaDi("addizionaleComunale")],
  ];
  for (const [campo, etichetta] of addizionali) {
    if (!dichiarato(imp, campo)) continue;
    voci.push({
      campo,
      etichetta,
      testo:
        par.termineAdeguamentoAddizionali
          ? `L'aliquota che hai dichiarato vale finché la tua regione o il tuo comune non la cambia. Con gli scaglioni IRPEF che si spostano, hanno tempo fino al ${dataEstesa(par.termineAdeguamentoAddizionali)} per adeguare i loro: Flowlance non li sposta da sé, perché la delibera la fanno loro.`
          : `L'aliquota che hai dichiarato arriva dall'anno precedente: regioni e comuni le ritoccano ogni gennaio, e vale la pena ricontrollarla prima di usarla per decidere.`,
    });
  }

  return voci;
}
