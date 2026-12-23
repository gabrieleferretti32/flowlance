/**
 * Campi derivati di fatture e costi. Non si salvano mai: si ricalcolano da qui.
 * Se trovi un valore calcolato dentro il database, è un bug.
 */
import { round2 } from "./aritmetica";
import { applicaIva, ivaAcquistiDetraibile } from "./doppio-binario";
import { addebitaIntegrativo, cassaDi, eCassa, integrativoSu } from "./cassa";
import type {
  Costo,
  CostoCalcolato,
  Fattura,
  FatturaCalcolata,
  Impostazioni,
} from "./tipi";

const GIORNO_MS = 86_400_000;

/** Data ISO (yyyy-mm-dd) → mezzanotte UTC, così le differenze in giorni sono esatte. */
export function giorno(iso: string): number {
  const [a, m, g] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(a, (m ?? 1) - 1, g ?? 1);
}

export function giorniTra(daIso: string, aIso: string): number {
  return Math.round((giorno(aIso) - giorno(daIso)) / GIORNO_MS);
}

export function aggiungiGiorni(iso: string, giorni: number): string {
  return new Date(giorno(iso) + giorni * GIORNO_MS).toISOString().slice(0, 10);
}

export function annoDi(iso: string): number {
  return Number(iso.slice(0, 4));
}

export function meseDi(iso: string): number {
  return Number(iso.slice(5, 7));
}

/**
 * Calcola i derivati di una fattura.
 *
 * Due scostamenti dichiarati rispetto all'Excel di partenza:
 * — il bollo segue l'esenzione IVA della singola operazione, non il regime, così
 *   copre anche l'ordinario che emette fuori campo IVA o in reverse charge;
 * — chi è iscritto a una cassa professionale addebita il contributo integrativo
 *   invece della rivalsa INPS. L'integrativa, a differenza della rivalsa, non
 *   concorre a formare il reddito.
 */
export function calcolaFattura(
  fattura: Fattura,
  imp: Impostazioni,
  oggiIso: string,
  /**
   * Quanto le note di credito tolgono all'imponibile di questa fattura.
   *
   * Serve a una cosa sola ma importante: sapere **quanto il cliente deve
   * ancora**. Senza, una fattura da 4.870 stornata per 340 e pagata per il suo
   * netto risultava «incassata in parte, restano 346,80» — un residuo che non
   * esiste, perché quei 340 non li deve più nessuno. Zero è il valore giusto
   * per chi chiama senza sapere delle note: è il caso «nessuno storno».
   */
  stornato = 0,
): FatturaCalcolata {
  const forfettario = imp.regime === "forfettario";
  /*
    Due domande, non una.

    `forfettario` risponde «che imposta paghi» ed è ancora quella giusta per la
    ritenuta. L'IVA no: dal 2027 un forfettario può doverla applicare, e la
    risposta dipende anche dalla **data di emissione** — chi comincia a marzo
    non la mette sulle fatture di febbraio. Vedi `doppio-binario.ts`.
  */
  const conIva = applicaIva(imp, fattura.dataEmissione);
  const aliquotaIvaApplicata = conIva ? (fattura.aliquotaIva ?? imp.aliquotaIva) : 0;

  /*
    La rivalsa INPS e il contributo integrativo si escludono a vicenda.

    La rivalsa del 4 % è la maggiorazione che la Gestione Separata **permette**
    di addebitare, e l'interruttore `rivalsaAttiva` esiste perché addebitarla o
    no è una scelta da concordare col cliente. L'integrativo della cassa non è
    una scelta: il regolamento della cassa lo impone, si addebita e si gira alla
    cassa per intero. Per questo non passa da quell'interruttore — ci passava, e
    voleva dire che chi aveva una cassa e la rivalsa spenta emetteva fatture
    senza l'integrativo che era obbligato ad addebitare.
  */
  const integrativaCassa = addebitaIntegrativo(imp)
    ? integrativoSu(fattura.imponibile, cassaDi(imp))
    : 0;
  const rivalsa =
    imp.rivalsaAttiva && !eCassa(imp) ? round2(fattura.imponibile * imp.aliquotaRivalsa) : 0;

  /*
    L'IVA si calcola **anche sull'integrativo**, e non sulla rivalsa.

    Non è una simmetria mancata: sono due cose diverse. Il contributo
    integrativo concorre a formare la base imponibile IVA dell'operazione,
    quindi in ordinario l'IVA si applica su compensi più integrativo; la
    rivalsa INPS invece resta fuori. Prima l'IVA stava sul solo imponibile, e
    con una cassa attiva la fattura usciva con l'IVA calcolata per difetto —
    un documento sbagliato, non un numero sbagliato a schermo.

    In forfettario `aliquotaIvaApplicata` è zero e la riga non cambia niente.
  */
  const iva = round2((fattura.imponibile + integrativaCassa) * aliquotaIvaApplicata);

  const imponibileConMaggiorazioni = fattura.imponibile + rivalsa + integrativaCassa;
  const bollo =
    aliquotaIvaApplicata === 0 && imponibileConMaggiorazioni > imp.sogliaBollo
      ? imp.importoBollo
      : 0;
  const bolloACarico = imp.bolloAddebitato ? 0 : bollo;

  /*
    La ritenuta d'acconto non si applica ai forfettari e **non colpisce
    l'integrativo**: non è compenso del professionista, è una somma che
    attraversa la fattura per finire alla cassa. La rivalsa invece sì, perché
    quella è reddito suo.
  */
  const ritenuta =
    imp.ritenutaAttiva && !forfettario
      ? round2((fattura.imponibile + rivalsa) * imp.aliquotaRitenuta)
      : 0;

  const totale = round2(
    fattura.imponibile + rivalsa + integrativaCassa + iva + (imp.bolloAddebitato ? bollo : 0),
  );
  const nettoIncasso = round2(totale - ritenuta);
  const scadenza = aggiungiGiorni(fattura.dataEmissione, imp.terminiPagamento);
  const incassata = Boolean(fattura.dataIncasso);

  /*
    Quanto è entrato davvero, e in che proporzione.

    `importoIncassato` assente vuol dire «tutto»: è la semantica che l'app ha
    sempre avuto, e tenerla fa sì che nessun archivio scritto prima di questo
    campo cambi un numero. Quando c'è, è la cifra letta sull'estratto conto —
    IVA compresa, ritenuta già trattenuta — e la quota che ne esce divide allo
    stesso modo imponibile, IVA e ritenuta.

    Su un pagamento al netto di una nota di credito la proporzione è esatta. Su
    un acconto qualunque è un'approssimazione, ed è il prezzo di non chiedere a
    chi usa l'app di scomporre un bonifico a mano.
  */
  const incassato = incassata ? round2(fattura.importoIncassato ?? nettoIncasso) : 0;
  const quotaIncassata = nettoIncasso > 0 ? incassato / nettoIncasso : incassata ? 1 : 0;
  /*
    Quanto resta da incassare si misura sul **dovuto**, non sul totale: le note
    di credito abbassano quello che il cliente deve, nella stessa proporzione in
    cui abbassano l'imponibile.
  */
  const quotaDovuta =
    fattura.imponibile > 0
      ? Math.max(0, fattura.imponibile - stornato) / fattura.imponibile
      : 1;
  const nettoDovuto = round2(nettoIncasso * quotaDovuta);
  const daIncassare = round2(Math.max(0, nettoDovuto - incassato));
  /*
    L'eccesso invece si misura sul totale della fattura, note escluse: incassare
    più del dovuto-dopo-le-note è il caso legittimo del rimborso da fare, e lo
    dice l'avviso sulla nota. Incassare più della fattura intera è una cifra
    digitata male. Mezzo centesimo di tolleranza: un arrotondamento non è un
    errore di battitura.
  */
  const incassoEccessivo = incassato > round2(nettoIncasso) + 0.005;
  const parziale = incassata && daIncassare > 0;
  /*
    Il rovescio del residuo: è arrivato **più** del dovuto dopo le note, quindi
    c'è un rimborso da fare, e l'importo è questo. Si calcola qui e non dove si
    mostra perché qui si sa che `importoIncassato` e `nettoIncasso` stanno sulla
    stessa base — IVA compresa, ritenuta già tolta. La prima stesura lo
    ricavava dentro `controlliNote` da imponibile e aliquota, cioè su una base
    che con una ritenuta attiva è più alta di 974 €: non scattava mai, e i test
    non se ne accorgevano perché il loro scenario non aveva ritenute.

    Zero quando l'importo non è dichiarato: lì «incassata» vuol dire «tutta», e
    dedurne un rimborso sarebbe di nuovo indovinare — è la domanda che il campo
    esiste per chiudere, non per riaprire dall'altra parte.
  */
  const rimborsoDovuto =
    fattura.importoIncassato === undefined ? 0 : round2(Math.max(0, incassato - nettoDovuto));

  const giorniRitardo = incassata
    ? Math.max(0, giorniTra(scadenza, fattura.dataIncasso as string))
    : Math.max(0, giorniTra(scadenza, oggiIso));

  return {
    ...fattura,
    aliquotaIvaApplicata,
    iva,
    rivalsa,
    integrativaCassa,
    bollo,
    bolloACarico,
    ritenuta,
    totale,
    nettoIncasso,
    ricavoRilevante: round2(fattura.imponibile + rivalsa),
    incassato,
    quotaIncassata,
    ricavoIncassato: round2((fattura.imponibile + rivalsa) * quotaIncassata),
    daIncassare,
    incassoEccessivo,
    rimborsoDovuto,
    scadenza,
    stato: parziale
      ? "parziale"
      : incassata
        ? "incassato"
        : giorniRitardo > 0
          ? "scaduto"
          : "daIncassare",
    giorniIncasso: incassata
      ? giorniTra(fattura.dataEmissione, fattura.dataIncasso as string)
      : null,
    giorniRitardo,
  };
}

/**
 * Calcola i derivati di un costo.
 * In forfettario deducibilità e IVA detraibile si azzerano, ma il costo resta
 * tracciato: serve a leggere il margine reale dell'attività.
 */
export function calcolaCosto(costo: Costo, imp: Impostazioni): CostoCalcolato {
  const forfettario = imp.regime === "forfettario";
  const iva = round2(costo.imponibile * costo.aliquotaIva);
  const totale = round2(costo.imponibile + iva);

  const costoDeducibile = forfettario
    ? 0
    : round2(costo.imponibile * (costo.percentualeDeducibilita ?? 1));

  // L'Excel forzava il 100% di detraibilità in ordinario: sbagliato per auto,
  // telefonia e ristoranti. Qui la percentuale è del singolo documento.
  /*
    La deducibilità del costo segue il regime — il forfait è forfait, e le spese
    non si deducono — ma la detraibilità dell'IVA segue l'IVA, che dal 2027 è
    una domanda separata. Per il forfettario che applica l'IVA la risposta
    prudenziale è ancora zero: vedi `IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO`.
  */
  const percentualeDetraibile = ivaAcquistiDetraibile(imp)
    ? (costo.percentualeDetraibilitaIva ?? 1)
    : 0;
  const ivaDetraibile = round2(iva * percentualeDetraibile);

  return {
    ...costo,
    iva,
    totale,
    costoDeducibile,
    ivaDetraibile,
    costoNetto: round2(totale - ivaDetraibile),
    stato: costo.dataPagamento ? "pagato" : "daPagare",
  };
}

/**
 * Riporta una fattura calcolata alla sua forma grezza, elencando i campi uno a
 * uno. È il punto in cui si applica la regola: nel database non entra nulla che
 * si possa ricalcolare. Aggiungere un derivato senza toccare questa funzione
 * non lo fa finire per sbaglio nell'archivio.
 */
export function fatturaGrezza(f: Fattura | FatturaCalcolata): Fattura {
  return {
    id: f.id,
    dataEmissione: f.dataEmissione,
    numero: f.numero,
    clienteId: f.clienteId,
    descrizione: f.descrizione,
    tipoRicavo: f.tipoRicavo,
    imponibile: f.imponibile,
    ...(f.aliquotaIva === undefined ? {} : { aliquotaIva: f.aliquotaIva }),
    dataIncasso: f.dataIncasso ?? null,
    // Assente resta assente: `undefined` qui significa «è arrivato tutto», e
    // scriverci un numero d'ufficio cambierebbe il senso di ogni riga vecchia.
    ...(f.importoIncassato === undefined ? {} : { importoIncassato: f.importoIncassato }),
  };
}

export function costoGrezzo(c: Costo | CostoCalcolato): Costo {
  return {
    id: c.id,
    dataDocumento: c.dataDocumento,
    fornitore: c.fornitore,
    categoria: c.categoria,
    descrizione: c.descrizione,
    natura: c.natura,
    imponibile: c.imponibile,
    aliquotaIva: c.aliquotaIva,
    percentualeDeducibilita: c.percentualeDeducibilita,
    ...(c.percentualeDetraibilitaIva === undefined
      ? {}
      : { percentualeDetraibilitaIva: c.percentualeDetraibilitaIva }),
    dataPagamento: c.dataPagamento ?? null,
  };
}
