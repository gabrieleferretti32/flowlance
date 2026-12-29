/**
 * Lo scadenzario fiscale dell'anno, con gli importi collegati ai numeri reali.
 *
 * Le voci si filtrano da sole in base all'IVA e alla gestione previdenziale:
 * chi la fattura senza IVA non deve vedere la LIPE, chi è in Gestione Separata
 * non deve vedere le rate dei contributi fissi degli artigiani. Il filtro è
 * sull'IVA e non sul regime perché dal 2027 un forfettario può applicarla:
 * `forfettario` resta nel contesto, ma risponde a un'altra domanda.
 *
 * Le date che cadono di sabato, domenica o in un festivo slittano al primo
 * giorno lavorativo successivo.
 */
import { applicaIva } from "./doppio-binario";
import { eFestivo, slittaAGiornoLavorativo } from "./calendario";
import type { LiquidazioneIva } from "./iva";
import type { Prospetto } from "./motore";
import { eGestioneCommerciale, type Impostazioni, type ParametriAnno } from "./tipi";
import { derivato } from "./derivati/registro";
import { round2 } from "./aritmetica";
import { euro, giornoEMese } from "@/lib/format";

export type Adempimento = {
  id: string;
  /** Data effettiva di versamento, già spostata se cadeva in un festivo. */
  data: string;
  /** Data di calendario prima dello slittamento, quando differisce. */
  dataDiCalendario?: string;
  titolo: string;
  /** Importo stimato, `null` quando l'adempimento è solo dichiarativo. */
  importo: number | null;
  /** Perché l'importo non c'è, quando manca per un motivo che si può dire. */
  nota?: string;
  categoria: "iva" | "imposte" | "contributi" | "dichiarazione" | "bollo";
};

type Voce = Omit<Adempimento, "data" | "dataDiCalendario" | "nota"> & {
  nota?: string;
  mese: number;
  giorno: number;
  /** Anno successivo a quello di riferimento. */
  annoDopo?: boolean;
  /**
   * La scadenza **non** slitta al primo giorno lavorativo utile.
   *
   * Lo slittamento vale per i versamenti e per le comunicazioni all'Agenzia
   * (art. 7 del D.L. 70/2011): se il 16 cade di domenica si paga il 17 e
   * nessuno dice niente. Non vale per un termine di decadenza come la domanda
   * di riduzione contributiva all'INPS, dove il 1° marzo è tardi anche se il
   * 28 febbraio era una domenica. Mostrare il lunedì sarebbe mostrare una
   * data in cui la cosa non si può più fare.
   */
  nonSlitta?: boolean;
  quando: (ctx: Contesto) => boolean;
};

/**
 * L'ultimo giorno di febbraio di quell'anno.
 *
 * Il termine del bollo e della LIPE del quarto trimestre è «la fine di
 * febbraio», che negli anni bisestili è il 29. Scrivere 28 e basta avrebbe
 * anticipato di un giorno una scadenza su quattro anni — un errore che si
 * nasconde bene, perché per tre anni di fila sembra giusto.
 */
/** L'ultimo giorno lavorativo prima di una data: «mandala entro venerdì». */
function ultimoLavorativoPrima(dataIso: string): string {
  let g = dataIso.slice(0, 10);
  for (let i = 0; i < 10; i++) {
    g = new Date(new Date(`${g}T00:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10);
    if (!eFestivo(g)) return g;
  }
  return g;
}

function ultimoDiFebbraio(anno: number): number {
  return new Date(Date.UTC(anno, 2, 0)).getUTCDate();
}

type Contesto = {
  imp: Impostazioni;
  forfettario: boolean;
  /**
   * Se le fatture dell'anno portano l'IVA.
   *
   * Separato da `forfettario` perché dal 2027 le due cose si separano: tutte le
   * voci IVA — liquidazioni, LIPE, dichiarazione annuale, acconto di dicembre —
   * seguono questa, e il bollo segue il suo contrario. Vedi `doppio-binario.ts`.
   */
  conIva: boolean;
  mensile: boolean;
  artigiani: boolean;
};

/**
 * Le quattro rate dei contributi fissi, per **anno di contribuzione**.
 *
 * Non per anno di calendario, ed è la correzione di un difetto di competenza
 * identico a quello già chiuso sui versamenti F24. L'anno di contribuzione
 * 2026 si versa il 16 maggio, il 20 agosto e il 16 novembre del 2026, più il
 * **16 febbraio del 2027**: la rata di febbraio appartiene all'anno prima, non
 * a quello in cui esce dal conto (Circolare INPS n. 14 del 9 febbraio 2026,
 * par. 9).
 *
 * Prima lo scadenzario del 2026 mostrava il 16 febbraio 2026 come «1ª rata» —
 * che è la quarta del 2025 — e non mostrava affatto il 16 febbraio 2027.
 * Nessun importo sbagliato, ma un anno che conteneva la rata di un altro e
 * un'ultima rata che non compariva da nessuna parte.
 */
const RATE_FISSI: [mese: number, giorno: number, annoDopo: boolean][] = [
  [5, 16, false],
  [8, 20, false],
  [11, 16, false],
  [2, 16, true],
];

/**
 * Lo scadenzario di un anno di calendario.
 *
 * @param prospetto l'anno d'imposta corrente: da qui vengono le scadenze IVA,
 * che sono dell'anno in cui si liquidano.
 * @param precedente l'anno d'imposta precedente, `null` al primo anno di
 * attività. Da qui vengono saldo e acconti di giugno e novembre: quello che
 * esce dal conto a giugno del 2027 è il saldo del 2026 più il primo acconto
 * per il 2027, e tutti e due si calcolano sui numeri del 2026. Prenderli dal
 * prospetto dell'anno in corso significava mostrare a giugno un saldo che si
 * verserà l'anno dopo.
 */
export function scadenzeAnno(
  imp: Impostazioni,
  par: ParametriAnno,
  prospetto: Prospetto,
  iva: LiquidazioneIva,
  precedente: Prospetto | null = null,
): Adempimento[] {
  const ctx: Contesto = {
    imp,
    forfettario: imp.regime === "forfettario",
    conIva: applicaIva(imp),
    mensile: imp.periodicitaIva === "mensile",
    artigiani: eGestioneCommerciale(imp.gestione),
  };

  /*
    La rata è un quarto dei contributi fissi **della sua gestione**, non della
    media che l'app teneva prima. Quale importo si applichi — quello di legge o
    quello dichiarato da chi ha una riduzione — lo decide una funzione sola, la
    stessa che usa il motore: qui la regola era riscritta, e una rata dello
    scadenzario che non coincide col contributo del prospetto è il difetto che
    non si vede.
  */
  const rataArtigiani = round2((derivato("contributiFissi", imp, par).valore ?? 0) / 4);
  /*
    La maggiorazione del concordato viene dal prospetto di **quest'anno**, non
    da quello precedente come il resto dell'acconto.

    Non è una dimenticanza: l'acconto ordinario si calcola sui numeri dell'anno
    prima, la maggiorazione sul reddito concordato di quest'anno — che l'anno
    prima non esisteva ancora. Sono due conti con due fonti, e si sommano in
    una rata sola il 30 novembre.
  */
  const maggiorazioneCpb = prospetto.concordato?.maggiorazioneAcconto ?? 0;
  const trimestre = (indice: number) => iva.trimestri[indice]?.totaleDaVersare ?? 0;
  const mese = (indice: number) => iva.mesi[indice]?.totaleDaVersare ?? 0;

  const voci: Voce[] = [
    /*
      Due scadenze diverse, non una.

      Erano una voce sola il 16 febbraio — «IVA di dicembre e saldo del 4°
      trimestre» — e non è mai stata una data vera: chi liquida al mese versa
      dicembre il **16 gennaio**, chi liquida al trimestre chiude il quarto il
      **16 marzo**, ed è quello che `iva.ts` calcola da sempre. Lo scadenzario
      metteva in mezzo una terza data che non riguardava nessuno dei due, e a
      chi liquidava al mese la faceva arrivare un mese tardi.
    */
    {
      id: "iva-dicembre-precedente", mese: 1, giorno: 16, categoria: "iva",
      titolo: "IVA di dicembre dell'anno precedente",
      importo: null, quando: (c) => c.conIva && c.mensile,
    },
    {
      id: "iva-saldo-4t-precedente", mese: 3, giorno: 16, categoria: "iva",
      titolo: "Saldo IVA del 4° trimestre dell'anno precedente",
      importo: null, quando: (c) => c.conIva && !c.mensile,
    },
    /*
      Il bollo si versa entro la **fine del secondo mese** successivo al
      trimestre, con la proroga al terzo mese per il primo e il secondo (art. 6
      del DM 17 giugno 2014): fine febbraio, 31 maggio, 30 settembre, 30
      novembre. Qui c'era solo il quarto trimestre, datato 16 marzo — una data
      che non è il termine di nessuno dei quattro — e i primi tre non
      comparivano affatto: tre scadenze l'anno che l'app non nominava.
    */
    {
      id: "bollo-4t-precedente", mese: 2, giorno: ultimoDiFebbraio(imp.anno), categoria: "bollo",
      titolo: "Imposta di bollo sulle fatture del 4° trimestre precedente",
      // Il bollo sostituisce l'IVA: lo deve chi la fattura la emette senza.
      importo: null, quando: (c) => !c.conIva,
    },
    {
      id: "bollo-1t", mese: 5, giorno: 31, categoria: "bollo",
      titolo: "Imposta di bollo sulle fatture del 1° trimestre",
      importo: null, quando: (c) => !c.conIva,
    },
    {
      id: "bollo-2t", mese: 9, giorno: 30, categoria: "bollo",
      titolo: "Imposta di bollo sulle fatture del 2° trimestre",
      importo: null, quando: (c) => !c.conIva,
    },
    {
      id: "bollo-3t", mese: 11, giorno: 30, categoria: "bollo",
      titolo: "Imposta di bollo sulle fatture del 3° trimestre",
      importo: null, quando: (c) => !c.conIva,
    },
    {
      /*
        La LIPE del quarto trimestre si presenta entro **fine febbraio**, non il
        31 marzo: chi non la manda entro febbraio la salta del tutto, perché da
        marzo la sostituisce la dichiarazione annuale. Un mese di ritardo
        suggerito dall'app su una comunicazione che a quel punto non si può più
        fare.
      */
      id: "lipe-4t-precedente", mese: 2, giorno: ultimoDiFebbraio(imp.anno), categoria: "dichiarazione",
      titolo: "LIPE — liquidazioni periodiche del 4° trimestre precedente",
      importo: null, quando: (c) => c.conIva,
    },
    {
      id: "dichiarazione-iva", mese: 4, giorno: 30, categoria: "dichiarazione",
      titolo: "Dichiarazione IVA annuale", importo: null, quando: (c) => c.conIva,
    },
    {
      id: "iva-1t", mese: 5, giorno: 16, categoria: "iva",
      titolo: "IVA del 1° trimestre", importo: trimestre(0),
      quando: (c) => c.conIva && !c.mensile,
    },
    {
      id: "lipe-1t", mese: 5, giorno: 31, categoria: "dichiarazione",
      titolo: "LIPE — liquidazioni del 1° trimestre", importo: null,
      quando: (c) => c.conIva,
    },
    {
      id: "saldo-e-primo-acconto", mese: 6, giorno: 30, categoria: "imposte",
      titolo: precedente
        ? `Saldo ${precedente.anno} di imposte e contributi più il primo acconto ${imp.anno}`
        : "Saldo di imposte e contributi più il primo acconto",
      importo: precedente ? precedente.saldoResiduo + precedente.acconti.primo : null,
      nota: precedente
        ? undefined
        : `Non c'è un ${imp.anno - 1} da cui calcolarlo: a giugno si versa il saldo dell'anno precedente e l'acconto sui suoi numeri. Se il ${imp.anno} è il tuo primo anno, questa scadenza non ti riguarda.`,
      quando: () => true,
    },
    {
      /*
        Il trentesimo giorno dopo il 30 giugno è il **30 luglio**, non il 31:
        si contano i giorni dal termine, e giugno ne ha trenta. Un giorno di
        ritardo su un versamento che si sta già facendo in ritardo pagando lo
        0,40 % per il privilegio.
      */
      id: "rinvio-luglio", mese: 7, giorno: 30, categoria: "imposte",
      titolo: "Versamento differito con maggiorazione dello 0,40 %",
      importo: null, quando: () => true,
    },
    {
      id: "iva-2t", mese: 8, giorno: 20, categoria: "iva",
      titolo: "IVA del 2° trimestre", importo: trimestre(1),
      quando: (c) => c.conIva && !c.mensile,
    },
    {
      id: "lipe-2t", mese: 9, giorno: 30, categoria: "dichiarazione",
      titolo: "LIPE — liquidazioni del 2° trimestre", importo: null,
      quando: (c) => c.conIva,
    },
    {
      id: "redditi-pf", mese: 10, giorno: 31, categoria: "dichiarazione",
      titolo: "Dichiarazione dei redditi — Modello Redditi PF",
      importo: null, quando: () => true,
    },
    {
      id: "iva-3t", mese: 11, giorno: 16, categoria: "iva",
      titolo: "IVA del 3° trimestre", importo: trimestre(2),
      quando: (c) => c.conIva && !c.mensile,
    },
    {
      id: "secondo-acconto", mese: 11, giorno: 30, categoria: "imposte",
      titolo: precedente?.acconti.accontoUnico
        ? `Acconto unico di imposte e contributi per il ${imp.anno}`
        : `Secondo acconto di imposte e contributi per il ${imp.anno}`,
      importo: precedente
        ? round2(precedente.acconti.secondo + maggiorazioneCpb)
        : maggiorazioneCpb > 0
          ? maggiorazioneCpb
          : null,
      nota:
        maggiorazioneCpb > 0
          ? `Compresa la maggiorazione del concordato, ${euro(maggiorazioneCpb)}: il 10 % della differenza fra il reddito concordato e quello dell'anno precedente rettificato, dovuta al primo anno di adesione.`
          : precedente
            ? undefined
            : `Si calcola sui numeri del ${imp.anno - 1}, che non c'è.`,
      /*
        Senza l'anno prima la voce resta in elenco senza importo: dire che una
        scadenza non esiste sarebbe peggio che dire che non se ne sa l'importo.
        Con la maggiorazione del concordato, invece, un importo c'è anche al
        primo anno di attività — ed è dovuto.
      */
      quando: () => !precedente || precedente.acconti.dovuti || maggiorazioneCpb > 0,
    },
    {
      id: "lipe-3t", mese: 11, giorno: 30, categoria: "dichiarazione",
      titolo: "LIPE — liquidazioni del 3° trimestre", importo: null,
      quando: (c) => c.conIva,
    },
    {
      id: "acconto-iva", mese: 12, giorno: 27, categoria: "iva",
      titolo: "Acconto IVA annuale", importo: null, quando: (c) => c.conIva,
    },
    /*
      La domanda per la riduzione contributiva del 35 %.

      Riguarda solo i forfettari iscritti alla gestione artigiani o
      commercianti, e **scade il 28 febbraio**: chi la manda il 1° marzo la
      riduzione per quell'anno non ce l'ha, e non c'è rimedio. Non è un
      versamento e non ha un importo — è un modulo da mandare dal Cassetto
      previdenziale — ma vale più di parecchi versamenti: è un quarto dei
      contributi fissi.

      La nota consiglia di non arrivare all'ultimo giorno. Non è prudenza
      generica: il 28 febbraio cade spesso di sabato o domenica, il portale
      INPS va in manutenzione nei fine settimana, e un termine di decadenza
      non slitta al lunedì come fa un versamento.
    */
    {
      id: "riduzione-contributi-35",
      mese: 2,
      giorno: ultimoDiFebbraio(imp.anno),
      categoria: "contributi",
      titolo: `Domanda di riduzione dei contributi del 35 % per il ${imp.anno}`,
      importo: null,
      nonSlitta: true,
      nota: `Si manda dal Cassetto previdenziale INPS e vale ${euro(round2((derivato("contributiFissi", imp, par).valore ?? 0) * 0.35))} di contributi fissi in meno. È un termine di decadenza: non slitta e non si recupera, quindi mandala entro ${giornoEMese(ultimoLavorativoPrima(`${imp.anno}-02-${ultimoDiFebbraio(imp.anno)}`))}, senza arrivare all'ultimo giorno.`,
      quando: (c) => c.forfettario && c.artigiani,
    },
  ];

  // Le quattro rate dei contributi fissi, per anno di contribuzione.
  if (ctx.artigiani) {
    RATE_FISSI.forEach(([mese, giorno, annoDopo], i) => {
      voci.push({
        id: `inps-artigiani-${i + 1}`,
        mese,
        giorno,
        annoDopo,
        categoria: "contributi",
        titolo: `Contributi fissi INPS ${imp.gestione === "artigiani" ? "artigiani" : "commercianti"} — ${i + 1}ª rata ${imp.anno}`,
        importo: rataArtigiani,
        quando: () => true,
      });
    });
  }

  // Liquidazioni mensili: una per ciascun mese, il 16 del mese successivo.
  if (ctx.conIva && ctx.mensile) {
    for (let m = 0; m < 12; m++) {
      voci.push({
        id: `iva-mensile-${m + 1}`,
        mese: m === 11 ? 1 : m + 2,
        giorno: 16,
        annoDopo: m === 11,
        categoria: "iva",
        titolo: `IVA di ${NOMI_MESI[m]}`,
        importo: mese(m),
        quando: () => true,
      });
    }
  }

  return voci
    .filter((v) => v.quando(ctx))
    .map((v) => {
      const anno = imp.anno + (v.annoDopo ? 1 : 0);
      const dataDiCalendario = `${anno}-${String(v.mese).padStart(2, "0")}-${String(v.giorno).padStart(2, "0")}`;
      const data = v.nonSlitta ? dataDiCalendario : slittaAGiornoLavorativo(dataDiCalendario);
      return {
        id: v.id,
        data,
        ...(data === dataDiCalendario ? {} : { dataDiCalendario }),
        titolo: v.titolo,
        importo: v.importo,
        ...(v.nota ? { nota: v.nota } : {}),
        categoria: v.categoria,
      };
    })
    .sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
}

/**
 * Gli adempimenti che esistono ma **non hanno una data**.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché non sono `Adempimento` con una data inventata
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Un `Adempimento` ha una data, e tutto quello che gli sta attorno ci conta:
 * l'ordinamento, il «prossime quattro», la spunta, la distribuzione della quota
 * d'accantonamento. Dare al contributo di una cassa una data qualsiasi — il 31
 * dicembre, oggi, il 30 giugno come le imposte — vorrebbe dire scrivere a
 * schermo una scadenza che nessuna cassa ha fissato, e chi la legge ci
 * organizza i pagamenti. È il difetto che questo progetto rifiuta nella sua
 * forma più diretta: una misura che conferma invece di una che rompe.
 *
 * Quindi un tipo a parte, che non finge di essere una scadenza: una riga
 * informativa, senza data e senza importo, che dice dove andare a cercarla.
 */
export type AdempimentoSenzaData = {
  id: string;
  titolo: string;
  /** Una riga che dice perché la data non c'è e dove si trova. */
  testo: string;
};

/**
 * Le righe informative dello scadenzario, per questa configurazione.
 *
 * Una sola, oggi: i contributi della cassa professionale. Ogni cassa ha il suo
 * calendario — rate, acconti e saldi non si somigliano — e l'app non ne tiene
 * l'elenco. Vedi APPROSSIMAZIONI.md.
 */
export function adempimentiSenzaData(imp: Impostazioni): AdempimentoSenzaData[] {
  if (imp.gestione !== "cassa") return [];
  return [
    {
      id: "contributi-cassa",
      titolo: "Contributi cassa: le date di versamento dipendono dalla tua cassa",
      testo:
        "Flowlance calcola quanto devi, non quando: rate, acconti e saldi cambiano da cassa a cassa. "
        + "Le trovi sul sito della tua cassa. Nella quota da mettere da parte i contributi della cassa sono distribuiti in parti uguali sui mesi che restano.",
    },
  ];
}

/** Le prossime scadenze a partire dalla data indicata. */
export function prossimeScadenze(
  scadenze: Adempimento[],
  oggiIso: string,
  quante = 4,
): Adempimento[] {
  return scadenze.filter((s) => s.data >= oggiIso).slice(0, quante);
}

const NOMI_MESI = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];
