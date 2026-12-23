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
import { slittaAGiornoLavorativo } from "./calendario";
import type { LiquidazioneIva } from "./iva";
import type { Prospetto } from "./motore";
import { eGestioneCommerciale, type Impostazioni, type ParametriAnno } from "./tipi";
import { derivato } from "./derivati/registro";
import { round2 } from "./aritmetica";
import { euro } from "@/lib/format";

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
  quando: (ctx: Contesto) => boolean;
};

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
    {
      id: "iva-dicembre-precedente", mese: 2, giorno: 16, categoria: "iva",
      titolo: "IVA di dicembre e saldo del 4° trimestre dell'anno precedente",
      importo: null, quando: (c) => c.conIva,
    },
    {
      id: "bollo-4t-precedente", mese: 3, giorno: 16, categoria: "bollo",
      titolo: "Imposta di bollo sulle fatture del 4° trimestre precedente",
      // Il bollo sostituisce l'IVA: lo deve chi la fattura la emette senza.
      importo: null, quando: (c) => !c.conIva,
    },
    {
      id: "lipe-4t-precedente", mese: 3, giorno: 31, categoria: "dichiarazione",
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
      id: "rinvio-luglio", mese: 7, giorno: 31, categoria: "imposte",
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
      const data = slittaAGiornoLavorativo(dataDiCalendario);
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
