/**
 * Export e import del file di backup.
 *
 * È l'unico modo per portare i dati su un altro dispositivo, quindi deve essere
 * leggibile a occhio, verificabile e severo in lettura: un file sbagliato va
 * respinto con un messaggio comprensibile, non importato a metà.
 *
 * L'import ripulisce anche i campi derivati: se un file ne contiene, vengono
 * scartati. Nel database non deve finire nulla che si possa ricalcolare.
 */
import { aliquota } from "@/lib/format";
import { round2 } from "@/lib/fisco/aritmetica";
import { VERSIONE_SCHEMA } from "./db";
import { parametriDi, parametriSonoDellAnno } from "@/lib/fisco/parametri";
import {
  GESTIONI,
  type BiennioCpb,
  type Cassa,
  type Concordato,
  type Gestione,
  type ScaglioneIrpef,
} from "@/lib/fisco/tipi";
import { concordatoPredefinito, elencoBienni, votoIsaValido } from "@/lib/fisco/cpb";
import { cassaPredefinita } from "@/lib/fisco/cassa";
import type { MappaturaColonne } from "@/lib/finanze/rendiconto";
import {
  COLLEZIONI,
  datiVuoti,
  type Dati,
  type NomeCollezione,
} from "./tipi";

export const FORMATO = "flowlance";

/**
 * I nomi precedenti del progetto, in ordine cronologico.
 *
 * I backup esportati prima di un rename portano il marcatore di allora e devono
 * continuare a importarsi: un file di backup che l'app rifiuta è un archivio
 * perso. L'elenco cresce a ogni cambio di nome e non si accorcia mai.
 */
export const FORMATI_STORICI = ["freelance-finance-os", "freelance-flow"] as const;

const FORMATI_ACCETTATI: readonly string[] = [FORMATO, ...FORMATI_STORICI];

export type Backup = {
  formato: typeof FORMATO | (typeof FORMATI_STORICI)[number];
  versioneSchema: number;
  esportatoIl: string;
  dati: Dati;
};

export type RisultatoAnalisi =
  | { ok: true; backup: Backup; avvisi: string[] }
  | {
      ok: false;
      errori: string[];
      /**
       * Il file è sbagliato riga per riga, non nella sua natura.
       *
       * L'import è tutto-o-niente di proposito: un archivio che sembra completo
       * e non lo è produce calcoli fiscali sbagliati in silenzio, che è molto
       * peggio di un rifiuto. Ma il rifiuto va detto per quello che è — «tre
       * righe su millecinquecento non vanno» — perché il file resta un file di
       * testo, le righe sono indicate una per una, e chi ha perso l'archivio
       * può correggerle e riprovare invece di darsi per vinto.
       *
       * Falso quando non c'è niente da correggere: un file troncato, un JSON
       * che non è un backup, o un backup di una versione futura.
       */
      recuperabile: boolean;
    };

export function creaBackup(dati: Dati, adesso = new Date()): Backup {
  return {
    formato: FORMATO,
    versioneSchema: VERSIONE_SCHEMA,
    esportatoIl: adesso.toISOString(),
    dati,
  };
}

export function serializzaBackup(backup: Backup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/** Nome file parlante: `flowlance-2026-09-01.json`. */
export function nomeFileBackup(adesso = new Date()): string {
  return `${FORMATO}-${adesso.toISOString().slice(0, 10)}.json`;
}

// ————————————————————————————————————————————————————————————
// Validazione
// ————————————————————————————————————————————————————————————

const ISO_DATA = /^\d{4}-\d{2}-\d{2}$/;

function oggetto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function testo(v: unknown, predefinito = ""): string {
  return typeof v === "string" ? v : predefinito;
}

function numero(v: unknown, predefinito = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : predefinito;
}

/**
 * I campi che possono legittimamente non essere stati dichiarati.
 * Uno zero al loro posto non sarebbe «non lo so», sarebbe «zero»: un backup
 * vecchio riaperto direbbe che i costi fissi sono zero euro.
 */
function numeroOpzionale(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Scaglioni letti da un backup: `null` se non ce ne sono o sono illeggibili. */
/**
 * Il blocco del concordato preventivo.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché un file senza il blocco non è un file rotto
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Ogni backup scritto prima di oggi non ce l'ha, e l'assenza vuol dire
 * esattamente quello che diceva allora: **non ho aderito**. Il ripiego è
 * quindi il blocco predefinito, non un errore e nemmeno un avviso: avvisare di
 * una cosa che non poteva esserci sarebbe rumore su ogni singolo import.
 *
 * Quello che invece non si accetta in silenzio è un blocco **presente e
 * storto**: un biennio che non esiste, un voto ISA fuori scala, un reddito che
 * non è un numero. Lì il valore si scarta e si torna al predefinito per quel
 * campo, perché un concordato letto male cambia le imposte di un anno intero.
 * È la stessa regola della lista bianca delle gestioni, e nasce dallo stesso
 * difetto: «commercianti» che rientrava come «separata», in silenzio.
 */
function leggiConcordato(v: unknown, anno: number): Concordato {
  const predefinito = concordatoPredefinito(anno);
  if (!oggetto(v)) return predefinito;
  const biennio = elencoBienni().map(([nome]) => nome);
  const votoScritto = typeof v.votoIsa === "number" && Number.isFinite(v.votoIsa) ? v.votoIsa : null;
  return {
    aderito: booleano(v.aderito),
    biennio: biennio.includes(v.biennio as BiennioCpb)
      ? (v.biennio as BiennioCpb)
      : predefinito.biennio,
    tipoAdesione: v.tipoAdesione === "rinnovo" ? "rinnovo" : "primoIngresso",
    dataAdesione: dataOpzionale(v.dataAdesione),
    redditoConcordato: numeroOpzionale(v.redditoConcordato),
    redditoPrecedenteRettificato: numeroOpzionale(v.redditoPrecedenteRettificato),
    /*
      Un voto fuori scala entra come `null`, non come il valore scritto.

      Tenerlo avrebbe voluto dire un'aliquota scelta su un numero che la norma
      non prevede; `null` invece fa quello che deve: niente imposta
      sostitutiva, e la schermata che chiede il voto. La convalida vera sta in
      `cpb.ts`, qui si evita soltanto di far entrare il dato storto.
    */
    votoIsa: votoScritto !== null && votoIsaValido(votoScritto) ? votoScritto : null,
    sostitutiva: booleano(v.sostitutiva),
  };
}

/**
 * Il blocco della cassa professionale.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Tre forme di archivio, e cosa deve succedere a ognuna
 * ─────────────────────────────────────────────────────────────────────────
 *
 * 1. **Il blocco c'è** (archivi da qui in avanti): si legge campo per campo.
 *    Un'aliquota fuori da 0-100 % o un importo negativo si scartano con un
 *    avviso che li nomina, come per il concordato: un contributo calcolato su
 *    un dato storto sbaglia le imposte di un anno intero.
 *
 * 2. **Il blocco non c'è e la gestione non è una cassa**: è il caso di quasi
 *    tutti gli archivi scritti prima, e vale esattamente quello che valeva —
 *    Gestione Separata. Blocco vuoto, nessun avviso: segnalare l'assenza di
 *    una cosa che non poteva esserci sarebbe rumore su ogni import.
 *
 * 3. **Il blocco non c'è ma la gestione è «cassa»**: qui c'è un giudizio da
 *    dare, e lo spiega il paragrafo che segue.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché il 15 % non si porta avanti e il 4 % sì
 * ─────────────────────────────────────────────────────────────────────────
 *
 * L'archivio vecchio ha due numeri sciolti: `aliquotaSoggettivaCassa`, che
 * valeva 0,15 per ripiego, e `aliquotaIntegrativaCassa`, che valeva 0,04.
 *
 * Il soggettivo si recupera **solo se era dichiarato** — solo se l'anno lo
 * elenca in `dichiarati`. Altrimenti quel 15 % è la media dell'app, un numero
 * che non era di nessuno, e portarlo avanti vorrebbe dire continuare a
 * calcolare contributi precisi su un'aliquota inventata, con l'aggravante che
 * adesso l'app saprebbe fare di meglio: lasciarlo vuoto accende l'avviso che
 * chiede il dato vero.
 *
 * L'integrativo invece si recupera **se la rivalsa era attiva**, perché quello
 * era il solo interruttore che lo faceva addebitare in fattura: con la rivalsa
 * accesa quel 4 % stava sulle fatture emesse, e cambiarlo cambierebbe i totali
 * di documenti già mandati ai clienti. Con la rivalsa spenta in fattura non
 * c'era niente, e un'aliquota nuova inventerebbe un addebito che nessuno ha
 * mai fatto.
 *
 * Minimi e quote fisse non esistevano: restano a zero, che è la sola cosa
 * vera che si può dire di un dato che l'archivio non conteneva.
 */
function leggiCassa(
  v: unknown,
  riga: Record<string, unknown>,
  gestione: Gestione,
  dichiarati: string[],
  anno: number,
  avvisi: string[],
): Cassa {
  const vuota = cassaPredefinita();

  if (!oggetto(v)) {
    if (gestione !== "cassa") return vuota;
    const integrativaVecchia = booleano(riga.rivalsaAttiva)
      ? numeroOpzionale(riga.aliquotaIntegrativaCassa)
      : null;
    const soggettivaVecchia = dichiarati.includes("aliquotaSoggettivaCassa")
      ? numeroOpzionale(riga.aliquotaSoggettivaCassa)
      : null;
    if (soggettivaVecchia === null) {
      avvisi.push(
        `Impostazioni ${anno}: la gestione è una cassa professionale ma l'archivio non ne porta i dati. ` +
          `Nome, aliquote e minimi restano da compilare nei Parametri, e fino a lì i contributi della cassa valgono zero.`,
      );
    }
    return {
      ...vuota,
      aliquotaSoggettivo: aliquotaLetta(soggettivaVecchia),
      aliquotaIntegrativo: aliquotaLetta(integrativaVecchia),
    };
  }

  const scartati: string[] = [];
  const aliq = (valore: unknown, nome: string): number | null => {
    const n = numeroOpzionale(valore);
    if (n === null) return null;
    if (n < 0 || n > 1) {
      scartati.push(nome);
      return null;
    }
    return n;
  };
  const importo = (valore: unknown, nome: string): number => {
    const n = numero(valore, 0);
    if (n < 0) {
      scartati.push(nome);
      return 0;
    }
    return n;
  };

  const letta: Cassa = {
    nome: testo(v.nome),
    aliquotaSoggettivo: aliq(v.aliquotaSoggettivo, "l'aliquota del soggettivo"),
    minimoSoggettivo: importo(v.minimoSoggettivo, "il minimo del soggettivo"),
    aliquotaIntegrativo: aliq(v.aliquotaIntegrativo, "l'aliquota dell'integrativo"),
    minimoIntegrativo: importo(v.minimoIntegrativo, "il minimo dell'integrativo"),
    contributiFissi: importo(v.contributiFissi, "i contributi fissi"),
  };
  if (scartati.length > 0) {
    avvisi.push(
      `Impostazioni ${anno}: nella cassa professionale ${scartati.join(", ")} ` +
        `${scartati.length === 1 ? "non è un valore accettabile" : "non sono valori accettabili"} e ` +
        `${scartati.length === 1 ? "torna" : "tornano"} al valore vuoto. Ricompila i Parametri: finché manca l'aliquota del soggettivo i contributi valgono zero.`,
    );
  }
  return letta;
}

/** Un'aliquota che viene da un archivio: fuori da 0-100 % non è un'aliquota. */
function aliquotaLetta(v: number | null): number | null {
  return v === null || v < 0 || v > 1 ? null : v;
}

function leggiScaglioni(v: unknown): ScaglioneIrpef[] | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  const letti = v
    .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
    .map((r) => ({
      limite: typeof r.limite === "number" && Number.isFinite(r.limite) ? r.limite : null,
      aliquota: numero(r.aliquota),
    }));
  return letti.length > 0 ? letti : null;
}

function booleano(v: unknown, predefinito = false): boolean {
  return typeof v === "boolean" ? v : predefinito;
}

function dataOpzionale(v: unknown): string | null {
  return typeof v === "string" && ISO_DATA.test(v) ? v : null;
}

/**
 * Un istante, non un giorno: «2026-09-23T08:09:59.449Z».
 *
 * `dataOpzionale` accetta solo `aaaa-mm-gg`, e la registrazione di un import
 * porta l'ora — la scrive `new Date().toISOString()`. Passandola di lì il
 * campo tornava vuoto: **ogni import perdeva la sua data ripristinando un
 * backup**, lo storico mostrava «—» e l'ordine cronologico spariva con lei.
 * Trovato su un backup vero, non su un caso costruito: il test aveva la data
 * scritta a mano come `2026-09-21`, cioè nella forma che l'app non usa.
 *
 * Si accettano tutte e due le forme: i backup fatti prima di questa riga
 * hanno il campo già svuotato, e quelli fatti da altre versioni potrebbero
 * avere il solo giorno.
 */
const ISO_ISTANTE = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
function istante(v: unknown): string {
  return typeof v === "string" && ISO_ISTANTE.test(v) ? v : "";
}

function fraZeroEUno(v: unknown, predefinito: number): number {
  const n = numero(v, predefinito);
  return n >= 0 && n <= 1 ? n : predefinito;
}

type Convalida<T> = (riga: Record<string, unknown>, indice: number, errori: string[]) => T | null;

function convalidaElenco<T>(
  valore: unknown,
  collezione: NomeCollezione,
  convalida: Convalida<T>,
  errori: string[],
): T[] {
  if (valore === undefined) return [];
  if (!Array.isArray(valore)) {
    errori.push(`La collezione «${collezione}» non è un elenco.`);
    return [];
  }
  const risultato: T[] = [];
  for (const [indice, riga] of valore.entries()) {
    if (!oggetto(riga)) {
      errori.push(`${collezione}, riga ${indice + 1}: non è un oggetto.`);
      continue;
    }
    const convalidata = convalida(riga, indice, errori);
    if (convalidata) risultato.push(convalidata);
  }
  return risultato;
}

function richiedeId(
  riga: Record<string, unknown>,
  collezione: NomeCollezione,
  indice: number,
  errori: string[],
): string | null {
  const id = testo(riga.id);
  if (!id) {
    errori.push(`${collezione}, riga ${indice + 1}: manca l'identificatore.`);
    return null;
  }
  return id;
}

const convalidaFattura: Convalida<Dati["fatture"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "fatture", i, errori);
  if (!id) return null;
  const dataEmissione = dataOpzionale(riga.dataEmissione);
  if (!dataEmissione) {
    errori.push(`fatture, riga ${i + 1}: data di emissione mancante o non in formato aaaa-mm-gg.`);
    return null;
  }
  const imponibile = numero(riga.imponibile, Number.NaN);
  if (!Number.isFinite(imponibile)) {
    errori.push(`fatture, riga ${i + 1}: imponibile mancante o non numerico.`);
    return null;
  }
  const tipo = riga.tipoRicavo;
  return {
    id,
    dataEmissione,
    numero: testo(riga.numero),
    clienteId: testo(riga.clienteId),
    descrizione: testo(riga.descrizione),
    tipoRicavo:
      tipo === "ricorrente" || tipo === "progetto" || tipo === "unaTantum" ? tipo : "progetto",
    imponibile,
    ...(typeof riga.aliquotaIva === "number"
      ? { aliquotaIva: fraZeroEUno(riga.aliquotaIva, 0) }
      : {}),
    dataIncasso: dataOpzionale(riga.dataIncasso),
    /*
      Il parser costruisce la fattura campo per campo, quindi un campo non
      nominato qui **sparisce** nel giro esporta-e-reimporta. Senza questa riga
      l'importo incassato si sarebbe perso a ogni backup, e il difetto si
      sarebbe visto solo in chi ritrova l'archivio su un altro computer.
    */
    ...(typeof riga.importoIncassato === "number" && Number.isFinite(riga.importoIncassato)
      ? { importoIncassato: Math.max(0, riga.importoIncassato) }
      : {}),
  };
};

/**
 * Una nota di credito.
 *
 * L'imponibile si normalizza in positivo anche qui: un backup scritto a mano, o
 * uscito da una versione futura che decidesse altrimenti, non deve poter far
 * entrare in archivio uno storno che aumenta il fatturato.
 */
const convalidaNota: Convalida<Dati["note"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "note", i, errori);
  if (!id) return null;
  const dataDocumento = dataOpzionale(riga.dataDocumento);
  if (!dataDocumento) {
    errori.push(`note, riga ${i + 1}: data del documento mancante o non in formato aaaa-mm-gg.`);
    return null;
  }
  const imponibile = numero(riga.imponibile, Number.NaN);
  if (!Number.isFinite(imponibile)) {
    errori.push(`note, riga ${i + 1}: imponibile mancante o non numerico.`);
    return null;
  }
  const grezze = Array.isArray(riga.riconciliazioni) ? riga.riconciliazioni : [];
  const riconciliazioni = grezze
    .filter(oggetto)
    .map((r) => ({ fatturaId: testo(r.fatturaId), imponibile: Math.abs(numero(r.imponibile)) }))
    .filter((r) => r.fatturaId !== "" && r.imponibile > 0);

  return {
    id,
    dataDocumento,
    numero: testo(riga.numero),
    clienteId: testo(riga.clienteId),
    descrizione: testo(riga.descrizione),
    imponibile: Math.abs(imponibile),
    ...(typeof riga.aliquotaIva === "number"
      ? { aliquotaIva: fraZeroEUno(riga.aliquotaIva, 0) }
      : {}),
    dataRimborso: dataOpzionale(riga.dataRimborso),
    riconciliazioni,
  };
};

const convalidaCosto: Convalida<Dati["costi"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "costi", i, errori);
  if (!id) return null;
  const dataDocumento = dataOpzionale(riga.dataDocumento);
  if (!dataDocumento) {
    errori.push(`costi, riga ${i + 1}: data del documento mancante o non in formato aaaa-mm-gg.`);
    return null;
  }
  const imponibile = numero(riga.imponibile, Number.NaN);
  if (!Number.isFinite(imponibile)) {
    errori.push(`costi, riga ${i + 1}: imponibile mancante o non numerico.`);
    return null;
  }
  return {
    id,
    dataDocumento,
    fornitore: testo(riga.fornitore),
    categoria: testo(riga.categoria, "Altro"),
    descrizione: testo(riga.descrizione),
    natura: riga.natura === "fisso" ? "fisso" : "variabile",
    imponibile,
    aliquotaIva: fraZeroEUno(riga.aliquotaIva, 0),
    percentualeDeducibilita: fraZeroEUno(riga.percentualeDeducibilita, 1),
    percentualeDetraibilitaIva: fraZeroEUno(riga.percentualeDetraibilitaIva, 1),
    dataPagamento: dataOpzionale(riga.dataPagamento),
  };
};

const convalidaCliente: Convalida<Dati["clienti"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "clienti", i, errori);
  if (!id) return null;
  const nome = testo(riga.nome);
  if (!nome) {
    errori.push(`clienti, riga ${i + 1}: manca il nome.`);
    return null;
  }
  return {
    id,
    nome,
    ...(typeof riga.colore === "string" ? { colore: riga.colore } : {}),
    canaleAcquisizione: testo(riga.canaleAcquisizione),
    note: testo(riga.note),
  };
};

const convalidaMovimentoPersonale: Convalida<Dati["movimentiPersonali"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "movimentiPersonali", i, errori);
  if (!id) return null;
  return {
    id,
    anno: numero(riga.anno),
    mese: numero(riga.mese, 1),
    prelievi: numero(riga.prelievi),
    altreEntrate: numero(riga.altreEntrate),
    speseFisse: numero(riga.speseFisse),
    speseVariabili: numero(riga.speseVariabili),
    risparmio: numero(riga.risparmio),
  };
};

const convalidaMovimentoAttivita: Convalida<Dati["movimentiAttivita"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "movimentiAttivita", i, errori);
  if (!id) return null;
  return {
    id,
    anno: numero(riga.anno),
    mese: numero(riga.mese, 1),
    altreEntrate: numero(riga.altreEntrate),
    altreUscite: numero(riga.altreUscite),
  };
};

const convalidaVersamento: Convalida<Dati["versamenti"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "versamenti", i, errori);
  if (!id) return null;
  const data = dataOpzionale(riga.data);
  if (!data) {
    errori.push(`versamenti, riga ${i + 1}: data mancante o non in formato aaaa-mm-gg.`);
    return null;
  }
  const tipo = riga.tipo;
  // L'anno d'imposta manca nei backup scritti prima che il campo esistesse, e
  // manca per davvero: non si deduce dalla data, si lascia assente. Chi lo
  // legge sa che cosa farne — vale l'anno della data, dichiarandolo.
  const annoImposta = Number(riga.annoImposta);
  return {
    id,
    data,
    tipo: tipo === "iva" || tipo === "imposte" || tipo === "contributi" ? tipo : "imposte",
    importo: numero(riga.importo),
    ...(Number.isFinite(annoImposta) && annoImposta > 1900 ? { annoImposta } : {}),
    /*
      Manca nei backup scritti prima che il campo esistesse. Per la cassa
      l'assenza vale «conto dell'attività», che è quello che l'app faceva
      allora; ma resta **assente**, perché assente e «attività» non vogliono
      dire la stessa cosa: la prima è un silenzio, la seconda una risposta, e i
      segnali che propongono chi paga il fisco contano solo le risposte.
    */
    ...(riga.pagatoDa === "personale" || riga.pagatoDa === "attivita"
      ? { pagatoDa: riga.pagatoDa }
      : {}),
  };
};

const convalidaSpunta: Convalida<Dati["spunte"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "spunte", i, errori);
  if (!id) return null;
  return {
    id,
    anno: numero(riga.anno),
    idAdempimento: testo(riga.idAdempimento),
    completatoIl: dataOpzionale(riga.completatoIl) ?? new Date().toISOString().slice(0, 10),
  };
};

/**
 * Una chiusura d'anno.
 *
 * L'istantanea si accetta così com'è nel file ma non entra mai in un calcolo:
 * anche importata sbagliata non può spostare un riporto, al massimo mostra uno
 * scostamento che non c'è.
 */
const convalidaChiusura: Convalida<Dati["chiusure"][number]> = (riga, i, errori) => {
  const anno = numero(riga.anno, Number.NaN);
  if (!Number.isInteger(anno) || anno < 2000 || anno > 2100) {
    errori.push(`chiusure, riga ${i + 1}: anno mancante o fuori intervallo.`);
    return null;
  }
  const istantanea = oggetto(riga.istantanea) ? riga.istantanea : {};
  return {
    anno,
    chiusaIl: testo(riga.chiusaIl) || new Date().toISOString(),
    destinazioneCreditoIva: riga.destinazioneCreditoIva === "rimborso" ? "rimborso" : "compensazione",
    regimeAnnoSuccessivo: riga.regimeAnnoSuccessivo === "ordinario" ? "ordinario" : "forfettario",
    note: testo(riga.note),
    istantanea: {
      saldoCassa: numero(istantanea.saldoCassa),
      accantonato: numero(istantanea.accantonato),
      creditoIva: numero(istantanea.creditoIva),
      creditoImposte: numero(istantanea.creditoImposte),
      ricaviRilevanti: numero(istantanea.ricaviRilevanti),
      fattureDaIncassare: numero(istantanea.fattureDaIncassare),
      costiDaPagare: numero(istantanea.costiDaPagare),
    },
  };
};

/** L'avanzamento in un percorso di configurazione. */
const convalidaPercorso: Convalida<Dati["percorsi"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "percorsi", i, errori);
  if (!id) return null;
  const contesto = riga.contesto;
  if (contesto !== "primoAvvio" && contesto !== "aperturaAnno" && contesto !== "cambioRegime") {
    errori.push(`percorsi, riga ${i + 1}: contesto «${String(contesto)}» sconosciuto.`);
    return null;
  }
  const elencoDiId = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return {
    id,
    contesto,
    anno: numero(riga.anno),
    confermati: elencoDiId(riga.confermati),
    saltati: elencoDiId(riga.saltati),
    completatoIl: typeof riga.completatoIl === "string" ? riga.completatoIl : null,
    aggiornatoIl: testo(riga.aggiornatoIl) || new Date().toISOString(),
  };
};

const convalidaVocePatrimonio: Convalida<Dati["patrimonio"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "patrimonio", i, errori);
  if (!id) return null;
  return {
    id,
    tipo: riga.tipo === "passivo" ? "passivo" : "attivo",
    categoria: testo(riga.categoria),
    descrizione: testo(riga.descrizione),
    valore: numero(riga.valore),
  };
};

/**
 * Le impostazioni di un anno, con i ripieghi presi **dai parametri di
 * quell'anno**.
 *
 * Erano dodici costanti di legge riscritte a mano — 85.000, 122.295, 0,2607 —
 * cioè i valori del 2026 messi in qualunque riga, compresa una del 2025. Due
 * divergono davvero: il massimale della Gestione Separata (122.295 contro
 * 120.607) e il minimale (18.808 contro 18.555), che sono esattamente i due
 * che l'INPS rivaluta ogni gennaio — quindi la divergenza cresce a ogni anno
 * nuovo invece di restare ferma. `MINIMALE_PREDEFINITO` non faceva eccezione:
 * veniva dai parametri invece che da una cifra scritta a mano, ma erano quelli
 * del 2026 messi in una riga del 2025, cioè lo stesso difetto travestito
 * meglio.
 *
 * L'anno della riga è già noto e già preteso: la riga che non ce l'ha viene
 * rifiutata poche righe più sotto, prima che un ripiego serva. Non esiste il
 * caso in cui l'app debba indovinare da quale anno pescare.
 */
function costruisciConvalidaImpostazioni(
  avvisi: string[],
): Convalida<Dati["impostazioni"][number]> {
  return (riga, i, errori) => {
  const anno = numero(riga.anno, Number.NaN);
  if (!Number.isInteger(anno) || anno < 2000 || anno > 2100) {
    errori.push(`impostazioni, riga ${i + 1}: anno mancante o fuori intervallo.`);
    return null;
  }

  const par = parametriDi(anno);
  /*
    I campi che il file non porta, e che quindi arrivano dalla legge. Si
    raccolgono qui e si dicono tutti insieme in fondo: un avviso per campo
    sarebbe un muro che nessuno legge.
  */
  const caduti: string[] = [];

  /**
   * Legge un campo, e **segna se è caduto sul ripiego**.
   *
   * Cade anche un valore presente ma illeggibile — una stringa dove ci vuole
   * un numero, un'aliquota fuori da zero-uno — perché per chi importa non
   * cambia niente: in archivio entra comunque un numero che nel file non c'era.
   */
  const preso = (
    campo: string,
    ripiego: number,
    leggi: (v: unknown, predefinito: number) => number = numero,
  ): number => {
    const grezzo = riga[campo];
    const letto = leggi(grezzo, ripiego);
    if (typeof grezzo !== "number" || !Number.isFinite(grezzo) || letto !== grezzo) {
      caduti.push(campo);
    }
    return letto;
  };
  const scaglioni = Array.isArray(riga.scaglioniIrpef)
    ? riga.scaglioniIrpef
        .filter(oggetto)
        .map((s) => ({
          limite: typeof s.limite === "number" ? s.limite : null,
          aliquota: fraZeroEUno(s.aliquota, 0),
        }))
    : [];
  if (scaglioni.length === 0) {
    errori.push(`impostazioni, riga ${i + 1}: scaglioni IRPEF mancanti.`);
    return null;
  }
  const regime = riga.regime === "ordinario" ? "ordinario" : "forfettario";
  /*
    La lista bianca delle gestioni.

    Va tenuta allineata al tipo `Gestione`: un valore che non c'è qui dentro
    diventa «separata» **in silenzio**, e chi importa il proprio backup si
    ritrova in un'altra cassa previdenziale senza che niente lo dica. Quando
    «commercianti» è stata aggiunta al tipo, questa riga non la conosceva.
    Un test la confronta con l'elenco dei valori ammessi.
  */
  const gestione = GESTIONI.includes(riga.gestione as Gestione)
    ? (riga.gestione as Gestione)
    : "separata";

  // Un backup scritto prima della schermata Parametri non ha l'elenco: vale
  // «niente confermato», che è la verità di quel backup.
  const dichiarati = Array.isArray(riga.dichiarati)
    ? riga.dichiarati.filter((c): c is string => typeof c === "string")
    : [];

  /*
    Contributi fissi dichiarati ma non scritti: la riga si rifiuta.

    Il ripiego era zero, ed è il peggiore possibile. Il campo entra nel calcolo
    **solo** se è dichiarato: un file che dice «li ho dichiarati» senza portare
    il valore fa entrare nel prospetto zero euro di contributi fissi —
    quattromilacinquecento in meno su un documento che va dal commercialista,
    senza che niente lo dica. Un archivio che non entra si vede; questo no.
  */
  const fissiDichiarati = dichiarati.includes("contributiFissi");
  const fissiScritti =
    typeof riga.contributiFissi === "number" && Number.isFinite(riga.contributiFissi);
  if (fissiDichiarati && !fissiScritti) {
    errori.push(
      `impostazioni, riga ${i + 1} (${anno}): i contributi fissi risultano dichiarati ma il valore manca. ` +
        "Scrivilo nel file accanto a «contributiFissi», oppure togli la voce da «dichiarati».",
    );
    return null;
  }

  /*
    Il gruppo ATECO, e il coefficiente che ne discende.

    Il ripiego era `par.gruppiAteco[0].coefficiente`, cioè il **primo gruppo
    dell'elenco** — i professionali, 78 % — qualunque cosa la riga dichiarasse.
    Una riga con «intermediari» e senza coefficiente entrava in archivio al
    78 % invece che al 62 %: un reddito imponibile più alto di un quarto, per
    ogni anno importato, senza che niente lo dicesse. Il ripiego giusto è il
    coefficiente **di quel gruppo**.

    Un gruppo che l'elenco dell'anno non conosce non si accetta in silenzio:
    diventa quello predefinito e l'avviso lo nomina, perché il codice sbagliato
    in un file è un errore di chi l'ha scritto e va restituito a lui.
  */
  const predefinito = par.gruppiAteco[0];
  const gruppoScritto = testo(riga.gruppoAteco, predefinito.codice);
  const gruppo = par.gruppiAteco.find((g) => g.codice === gruppoScritto);
  if (!gruppo) {
    avvisi.push(
      `Impostazioni ${anno}: il gruppo ATECO «${gruppoScritto}» non è fra i ${par.gruppiAteco.length} previsti per il ${par.anno}. ` +
        `Vale «${predefinito.descrizione}» al ${aliquota(predefinito.coefficiente)}: riscegli l'attività dal profilo per correggere il coefficiente.`,
    );
  }
  const suo = gruppo ?? predefinito;

  const lette: Dati["impostazioni"][number] = {
    anno,
    nome: testo(riga.nome),
    dataAperturaPiva: dataOpzionale(riga.dataAperturaPiva),
    saldoInizialeAttivita: numero(riga.saldoInizialeAttivita),
    saldoInizialePersonale: numero(riga.saldoInizialePersonale),
    regime,
    gruppoAteco: suo.codice,
    coefficienteRedditivita: preso("coefficienteRedditivita", suo.coefficiente, fraZeroEUno),
    nuovaAttivita: booleano(riga.nuovaAttivita),
    limiteForfettario: preso("limiteForfettario", par.limiteForfettario),
    sogliaUscita: preso("sogliaUscita", par.sogliaUscitaImmediata),
    /*
      Le due soglie ai fini IVA e la data da cui l'IVA si applica.

      Un file scritto prima del doppio binario non le ha, e il ripiego è quello
      dell'anno del file: il riallineamento alla lettura farà il resto, perché
      un backup è un documento di ieri e non va riscritto. `ivaDal` assente vale
      `null` — nessuna IVA in fattura — che è quello che quegli anni erano.
    */
    limiteForfettarioIva: preso("limiteForfettarioIva", par.limiteForfettarioIva),
    sogliaUscitaIva: preso("sogliaUscitaIva", par.sogliaUscitaIvaImmediata),
    ivaDal: dataOpzionale(riga.ivaDal) ?? null,
    aliquotaIva: preso("aliquotaIva", par.aliquotaIvaOrdinaria, fraZeroEUno),
    periodicitaIva: riga.periodicitaIva === "mensile" ? "mensile" : "trimestrale",
    maggiorazioneTrimestrale: preso("maggiorazioneTrimestrale", par.maggiorazioneTrimestrale, fraZeroEUno),
    scaglioniIrpef: scaglioni,
    addizionaleRegionale: fraZeroEUno(riga.addizionaleRegionale, 0),
    addizionaleComunale: fraZeroEUno(riga.addizionaleComunale, 0),
    detrazioniPersonali: numero(riga.detrazioniPersonali),
    fondoPensione: numero(riga.fondoPensione),
    gestione,
    aliquotaGestioneSeparata: preso("aliquotaGestioneSeparata", par.aliquotaGestioneSeparata, fraZeroEUno),
    massimaleGs: preso("massimaleGs", par.massimaleGestioneSeparata),
    minimaleGs: preso("minimaleGs", par.minimaleAnnuo),
    contributiFissi: numero(riga.contributiFissi),
    // Assente negli archivi di prima. Vedi `leggiCassa`: l'assenza vale
    // «Gestione Separata», e i due numeri sciolti di allora si recuperano solo
    // dove tenerli non cambia un documento già emesso.
    cassa: leggiCassa(riga.cassa, riga, gestione, dichiarati, anno, avvisi),
    rivalsaAttiva: booleano(riga.rivalsaAttiva),
    aliquotaRivalsa: preso("aliquotaRivalsa", par.aliquotaRivalsaInps, fraZeroEUno),
    ritenutaAttiva: booleano(riga.ritenutaAttiva),
    aliquotaRitenuta: preso("aliquotaRitenuta", par.aliquotaRitenuta, fraZeroEUno),
    importoBollo: preso("importoBollo", par.importoBollo),
    sogliaBollo: preso("sogliaBollo", par.sogliaBollo),
    bolloAddebitato: booleano(riga.bolloAddebitato, true),
    terminiPagamento: numero(riga.terminiPagamento, 30),
    giorniLavorativi: numero(riga.giorniLavorativi, 220),
    oreFatturabiliGiorno: numero(riga.oreFatturabiliGiorno, 5),
    tariffaOraria: numeroOpzionale(riga.tariffaOraria),
    nettoDesiderato: numeroOpzionale(riga.nettoDesiderato),
    percentualeAccantonamento: fraZeroEUno(riga.percentualeAccantonamento, 0.3),
    costiFissiAnnui: numeroOpzionale(riga.costiFissiAnnui),
    // Le addizionali possono avere scaglioni propri: un backup più vecchio non
    // li ha, e l'assenza vale «aliquota unica», che è com'era davvero.
    scaglioniAddizionaleRegionale: leggiScaglioni(riga.scaglioniAddizionaleRegionale),
    esenzioneAddizionaleRegionale: numero(riga.esenzioneAddizionaleRegionale),
    scaglioniAddizionaleComunale: leggiScaglioni(riga.scaglioniAddizionaleComunale),
    esenzioneAddizionaleComunale: numero(riga.esenzioneAddizionaleComunale),
    dichiarati,
    // Assente negli archivi di prima: vale «non aderito», che è quello che
    // erano. Vedi `leggiConcordato`.
    concordato: leggiConcordato(riga.concordato, anno),
  };

  /*
    L'avviso nomina i campi e l'anno da cui vengono i valori.

    Due cose distinte, e servono tutte e due: **quali** campi il file non
    portava, perché chi importa possa andarli a guardare, e **da quale anno**
    arrivano i numeri che li hanno riempiti. Coincidono quasi sempre; quando
    non coincidono — un anno d'imposta per cui i parametri non sono ancora
    censiti — la riga sta prendendo aliquote di un altro anno, e questa è
    l'unica occasione in cui qualcuno può accorgersene.
  */
  if (caduti.length > 0) {
    const altroAnno = parametriSonoDellAnno(anno)
      ? ""
      : ` — attenzione: per il ${anno} non ci sono ancora parametri censiti, quindi i valori sono quelli del ${par.anno}`;
    const quanti =
      caduti.length === 1
        ? "un valore mancante nel file è stato preso"
        : `${caduti.length} valori mancanti nel file sono stati presi`;
    avvisi.push(
      `Impostazioni ${anno}: ${quanti} dai parametri di legge del ${par.anno}${altroAnno}. ${caduti.join(", ")}.`,
    );
  }

  return lette;
  };
}

/**
 * Legge un file di backup. Non lancia mai: restituisce gli errori da mostrare
 * all'utente, perché un import fallito non deve somigliare a un crash.
 */
// ————————————————————————————————————————————————————————————
// Finanze personali
// ————————————————————————————————————————————————————————————

/*
  Le sette convalide del modulo. Stesso principio delle altre: una riga che non
  si può interpretare viene scartata con un errore che la nomina, non
  silenziosamente corretta. E un **importo negativo è un errore**, non un
  numero da raddrizzare: nel modello il segno lo dà il tipo, e un backup che
  porta −200 in un campo importo è un file scritto da qualcos'altro — leggerlo
  come 200 vorrebbe dire indovinare che cosa intendeva.
*/

const importoPositivo = (
  riga: Record<string, unknown>,
  collezione: NomeCollezione,
  i: number,
  errori: string[],
  /** Il nome del campo, quando non si chiama né `importo` né `valore`. */
  campo?: string,
): number | null => {
  const v = numero(campo ? riga[campo] : riga.importo ?? riga.valore, Number.NaN);
  if (!Number.isFinite(v)) {
    errori.push(`${collezione}, riga ${i + 1}: importo mancante o non numerico.`);
    return null;
  }
  if (v < 0) {
    errori.push(
      `${collezione}, riga ${i + 1}: importo negativo (${v}). Gli importi sono sempre positivi: il segno lo dà il tipo.`,
    );
    return null;
  }
  return v;
};

const unoDi = <T extends string>(v: unknown, ammessi: readonly T[], predefinito: T): T =>
  ammessi.includes(v as T) ? (v as T) : predefinito;

const convalidaConto: Convalida<Dati["pfConti"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfConti", i, errori);
  if (!id) return null;
  const mappatura = convalidaMappatura(riga.mappaturaImport);
  const dataRiferimento = dataOpzionale(riga.dataRiferimento);
  if (!dataRiferimento) {
    errori.push(
      `pfConti, riga ${i + 1}: manca la data del saldo di riferimento. Senza quella il saldo non si può ancorare, e ogni import lo cambierebbe.`,
    );
    return null;
  }
  return {
    id,
    nome: testo(riga.nome),
    tipo: unoDi(riga.tipo, ["corrente", "deposito", "carta", "contanti", "wallet"] as const, "corrente"),
    ...(typeof riga.colore === "string" ? { colore: riga.colore } : {}),
    saldoRiferimento: numero(riga.saldoRiferimento, 0),
    dataRiferimento,
    professionale: booleano(riga.professionale),
    ...(typeof riga.ultimeCifre === "string" && riga.ultimeCifre !== ""
      ? { ultimeCifre: riga.ultimeCifre }
      : {}),
    ...(mappatura ? { mappaturaImport: mappatura } : {}),
  };
};

/**
 * La mappatura delle colonne di un rendiconto, letta da un backup.
 *
 * Tutto o niente: una mappatura a metà — la colonna della data e non quella
 * dell'importo — leggerebbe il prossimo file scartando ogni riga, e lo
 * farebbe dopo aver detto «mappatura già pronta». Meglio nessuna mappatura,
 * che la richiede e si vede.
 */
function convalidaMappatura(grezza: unknown): MappaturaColonne | null {
  if (typeof grezza !== "object" || grezza === null) return null;
  const m = grezza as Record<string, unknown>;
  const forma = (m.forma ?? {}) as Record<string, unknown>;
  const indice = (v: unknown) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;
  const data = indice(m.data);
  const descrizione = indice(m.descrizione);
  if (data === null || descrizione === null) return null;

  if (forma.tipo === "separate") {
    const entrate = indice(forma.entrate);
    const uscite = indice(forma.uscite);
    if (entrate === null || uscite === null) return null;
    return {
      data,
      descrizione,
      forma: { tipo: "separate", entrate, uscite },
      ...(m.invertiSegno === true ? { invertiSegno: true } : {}),
    };
  }
  const importo = indice(forma.importo);
  if (importo === null) return null;
  return {
    data,
    descrizione,
    forma: { tipo: "unica", importo },
    ...(m.invertiSegno === true ? { invertiSegno: true } : {}),
  };
}

/**
 * Le impostazioni del modulo: una riga sola, e valori prudenti.
 *
 * Un cuscinetto negativo o non numerico diventa zero — «conto tutto», che è
 * il comportamento di sempre — invece di far fallire l'import di un archivio
 * intero per un campo che ha un valore di ripiego ovvio.
 */
const convalidaImpostazioniPf: Convalida<Dati["pfImpostazioni"][number]> = (riga) => ({
  id: "unico",
  cuscinetto: Math.max(0, numero(riga.cuscinetto, 0)),
  /*
    Assente vuol dire **acceso**, perché è il comportamento che il modulo ha
    sempre avuto: un backup scritto prima che il campo esistesse non può dire
    «spento», e spegnerlo cambierebbe il limite di ogni mese in silenzio.
  */
  riportoAttivo: riga.riportoAttivo === undefined ? true : booleano(riga.riportoAttivo),
  /*
    Assente vuol dire **non dichiarato**, e resta `null`. Riempirlo con un
    valore di comodo vorrebbe dire trasformare un silenzio in una risposta:
    da quel momento l'app smetterebbe di misurare i segnali e si fiderebbe di
    una dichiarazione che nessuno ha fatto.

    La risposta è l'id del conto che paga gli F24, o uno dei due segnaposto
    («fuori», «dentro»). Qui non si controlla che quell'id sia di un conto che
    esiste: un backup si importa un pezzo alla volta, e un conto può arrivare
    dopo le impostazioni. Il conto sparito lo gestisce la schermata, che lo
    dice invece di cambiare il numero.

    `fiscoPagatoDa` è la stessa risposta nella forma che aveva quando la
    domanda era un sì/no: si legge — `contoDelFiscoDi()` la converte — e non si
    riscrive, perché una migrazione che riscrive dati è una migrazione che può
    sbagliarli.
  */
  contoDelFisco: typeof riga.contoDelFisco === "string" && riga.contoDelFisco !== ""
    ? riga.contoDelFisco
    : null,
  fiscoPagatoDa:
    riga.fiscoPagatoDa === "attivita" || riga.fiscoPagatoDa === "personale"
      ? riga.fiscoPagatoDa
      : null,
  /*
    Il fondo già messo da parte, **con la sua data**: tutto o niente.

    Un importo senza la data sarebbe una cifra senza età, e l'età è metà di
    quello che serve per fidarsene: la schermata la mostra, e sui giorni dopo
    quella data l'app va a cercare gli F24 che il fondo l'hanno consumato.
    Meglio nessun fondo — la quota resta quella intera, che è il verso
    prudente — di un fondo che non si sa di quando.
  */
  fondoTasse: convalidaFondoTasse(riga.fondoTasse),
});

function convalidaFondoTasse(grezzo: unknown): { importo: number; dichiaratoIl: string } | null {
  if (typeof grezzo !== "object" || grezzo === null) return null;
  const f = grezzo as Record<string, unknown>;
  const dichiaratoIl = dataOpzionale(f.dichiaratoIl);
  if (!dichiaratoIl) return null;
  const importo = numero(f.importo, -1);
  if (importo < 0) return null;
  return { importo: round2(importo), dichiaratoIl };
}

const convalidaMovimentoPf: Convalida<Dati["pfMovimenti"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfMovimenti", i, errori);
  if (!id) return null;
  const data = dataOpzionale(riga.data);
  if (!data) {
    errori.push(`pfMovimenti, riga ${i + 1}: data mancante o non in formato aaaa-mm-gg.`);
    return null;
  }
  const importo = importoPositivo(riga, "pfMovimenti", i, errori);
  if (importo === null) return null;
  return {
    id,
    data,
    tipo: unoDi(riga.tipo, ["entrata", "spesa", "risparmio", "rata", "giroconto"] as const, "spesa"),
    categoriaId: testo(riga.categoriaId),
    contoId: testo(riga.contoId),
    ...(typeof riga.contoDestinazioneId === "string"
      ? { contoDestinazioneId: riga.contoDestinazioneId }
      : {}),
    importo,
    descrizione: testo(riga.descrizione),
    ...(typeof riga.importId === "string" ? { importId: riga.importId } : {}),
    ...(typeof riga.hashDuplicato === "string" ? { hashDuplicato: riga.hashDuplicato } : {}),
    /*
      Assente vuol dire «no», ed è la lettura prudente: un backup scritto prima
      che il campo esistesse non può dire che un accredito era denaro già tuo,
      e darlo per acceso toglierebbe dal limite delle entrate vere.
    */
    ...(riga.daUnAltroTuoConto === true ? { daUnAltroTuoConto: true } : {}),
  };
};

const convalidaCategoriaPf: Convalida<Dati["pfCategorie"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfCategorie", i, errori);
  if (!id) return null;
  return {
    id,
    tipo: unoDi(riga.tipo, ["entrata", "spesa", "risparmio", "rata"] as const, "spesa"),
    nome: testo(riga.nome),
    fissa: booleano(riga.fissa),
    /*
      Assente vuol dire «no», ed è la lettura prudente: un backup scritto
      prima che il flag esistesse non può dire che una categoria è coperta
      dall'accantonamento, e darlo per acceso toglierebbe dal limite delle
      spese che nessuno ha mai dichiarato coperte.
    */
    pagataDallAccantonamento: booleano(riga.pagataDallAccantonamento),
    /*
      Assente vuol dire «no», per la stessa ragione dell'altro flag: un backup
      scritto prima che il campo esistesse non può dire che una categoria porta
      denaro dell'attività, e darlo per acceso marcherebbe come prelievi delle
      entrate che nessuno ha mai dichiarato tali.
    */
    arrivaDallAttivita: booleano(riga.arrivaDallAttivita),
    ...(typeof riga.icona === "string" ? { icona: riga.icona } : {}),
  };
};

const convalidaBudget: Convalida<Dati["pfBudget"][number]> = (riga, i, errori) => {
  const categoriaId = testo(riga.categoriaId);
  if (!categoriaId) {
    errori.push(`pfBudget, riga ${i + 1}: manca la categoria.`);
    return null;
  }
  const anno = numero(riga.anno, Number.NaN);
  if (!Number.isFinite(anno)) {
    errori.push(`pfBudget, riga ${i + 1}: anno mancante o non numerico.`);
    return null;
  }
  /*
    Dodici caselle, sempre. Un elenco più corto lascerebbe `undefined` nei mesi
    mancanti, e `undefined` dentro una somma produce NaN: un budget che si
    propaga a tutta la tabella del limite come «non un numero».
  */
  const grezzi = Array.isArray(riga.importi) ? riga.importi : [];
  const importi = Array.from({ length: 12 }, (_, m) => numero(grezzi[m], 0));
  return { categoriaId, anno, importi };
};

const convalidaBene: Convalida<Dati["pfBeni"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfBeni", i, errori);
  if (!id) return null;
  const valore = importoPositivo(riga, "pfBeni", i, errori);
  if (valore === null) return null;
  return {
    id,
    classe: unoDi(
      riga.classe,
      ["investimenti", "beni", "crediti", "pensione", "altro", "debiti"] as const,
      "altro",
    ),
    nome: testo(riga.nome),
    valore,
    aggiornatoIl: dataOpzionale(riga.aggiornatoIl) ?? "",
  };
};

const convalidaRegola: Convalida<Dati["pfRegole"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfRegole", i, errori);
  if (!id) return null;
  return {
    id,
    testoDaCercare: testo(riga.testoDaCercare),
    categoriaId: testo(riga.categoriaId),
    tipo: unoDi(riga.tipo, ["entrata", "spesa", "risparmio", "rata", "giroconto"] as const, "spesa"),
    /*
      Tre stati, e vanno distinti tutti e tre: `true` marca la riga, `false`
      dice «è denaro nuovo davvero», assente vuol dire che questa regola non
      parla dell'argomento. Appiattire `false` su assente farebbe tornare la
      domanda a ogni import su un movimento a cui si è già risposto.
    */
    ...(typeof riga.daUnAltroTuoConto === "boolean"
      ? { daUnAltroTuoConto: riga.daUnAltroTuoConto }
      : {}),
  };
};

/**
 * Una meta di risparmio.
 *
 * La coppia fonte/fonteId si convalida **insieme**: una meta che dice «conto»
 * e non dice quale non è una meta a metà, è una meta che misurerebbe
 * l'avanzamento su un conto a caso. Quando la coppia non regge si ripiega su
 * `nessuna`, che nella schermata si legge «non stai misurando niente» — una
 * frase scomoda e vera, al posto di una barra che si riempie per sbaglio.
 */
/**
 * Il fatturato previsto di un anno: dodici numeri e una data.
 *
 * Dodici esatti, e non «almeno uno»: un vettore corto finirebbe nei mesi
 * sbagliati — il terzo importo di un vettore di cinque non è marzo di nessuno
 * — e il grafico mostrerebbe promesse datate a caso. Mancanti o in più si
 * normalizzano qui, dove si può ancora dire che il file era storto.
 */
const convalidaPrevisione: Convalida<Dati["previsioniFatturato"][number]> = (riga, i, errori) => {
  const anno = Number(riga.anno);
  if (!Number.isInteger(anno) || anno < 1900 || anno > 2200) {
    errori.push(`previsioniFatturato, riga ${i + 1}: anno mancante o non plausibile.`);
    return null;
  }
  const grezzi = Array.isArray(riga.importi) ? riga.importi : [];
  const importi = Array.from({ length: 12 }, (_, m) => round2(Math.max(0, numero(grezzi[m], 0))));
  return {
    anno,
    importi,
    aggiornatoIl: dataOpzionale(riga.aggiornatoIl) ?? "",
  };
};

const convalidaObiettivo: Convalida<Dati["pfObiettivi"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfObiettivi", i, errori);
  if (!id) return null;
  const obiettivo = importoPositivo(riga, "pfObiettivi", i, errori, "obiettivo");
  if (obiettivo === null) return null;
  const fonte = unoDi(riga.fonte, ["conto", "categoria", "nessuna"] as const, "nessuna");
  const fonteId = typeof riga.fonteId === "string" && riga.fonteId !== "" ? riga.fonteId : null;
  const misurabile = fonte !== "nessuna" && fonteId !== null;
  return {
    id,
    nome: testo(riga.nome),
    obiettivo,
    entro: dataOpzionale(riga.entro),
    fonte: misurabile ? fonte : "nessuna",
    fonteId: misurabile ? fonteId : null,
    dal: dataOpzionale(riga.dal) ?? "",
    ...(typeof riga.icona === "string" ? { icona: riga.icona } : {}),
  };
};

const convalidaImportPf: Convalida<Dati["pfImport"][number]> = (riga, i, errori) => {
  const id = richiedeId(riga, "pfImport", i, errori);
  if (!id) return null;
  return {
    id,
    data: istante(riga.data),
    file: testo(riga.file),
    contoId: testo(riga.contoId),
    numeroMovimenti: numero(riga.numeroMovimenti, 0),
  };
};

export function analizzaBackup(testoGrezzo: string): RisultatoAnalisi {
  let radice: unknown;
  try {
    radice = JSON.parse(testoGrezzo);
  } catch {
    return {
      ok: false,
      recuperabile: false,
      errori: [
        "Il file non è JSON valido: probabilmente è stato troncato durante una copia o un trasferimento.",
      ],
    };
  }
  if (!oggetto(radice)) {
    return { ok: false, recuperabile: false, errori: ["Il file non contiene un oggetto di backup."] };
  }
  if (typeof radice.formato !== "string" || !FORMATI_ACCETTATI.includes(radice.formato)) {
    return {
      ok: false,
      recuperabile: false,
      errori: ["Questo file non è un backup di Flowlance: manca il marcatore di formato."],
    };
  }

  const avvisi: string[] = [];
  const versione = numero(radice.versioneSchema, 0);
  if (versione > VERSIONE_SCHEMA) {
    return {
      ok: false,
      recuperabile: false,
      errori: [
        `Il file è stato creato con una versione più recente dell'app (schema ${versione}, qui ${VERSIONE_SCHEMA}). Aggiorna l'app prima di importarlo.`,
      ],
    };
  }
  if (versione < VERSIONE_SCHEMA) {
    // Quali campi, e da quale anno: lo dicono le convalide riga per riga.
    // Questo avviso dice soltanto perché può succedere.
    avvisi.push(
      `Backup con schema ${versione}, più vecchio dell'attuale (${VERSIONE_SCHEMA}): quello che il file non porta viene riempito con i valori di legge dell'anno della riga.`,
    );
  }

  const contenuto = oggetto(radice.dati) ? radice.dati : {};
  const errori: string[] = [];
  const dati = datiVuoti();
  dati.impostazioni = convalidaElenco(
    contenuto.impostazioni,
    "impostazioni",
    costruisciConvalidaImpostazioni(avvisi),
    errori,
  );
  dati.clienti = convalidaElenco(contenuto.clienti, "clienti", convalidaCliente, errori);
  dati.fatture = convalidaElenco(contenuto.fatture, "fatture", convalidaFattura, errori);
  dati.note = convalidaElenco(contenuto.note, "note", convalidaNota, errori);
  dati.costi = convalidaElenco(contenuto.costi, "costi", convalidaCosto, errori);
  dati.movimentiPersonali = convalidaElenco(
    contenuto.movimentiPersonali, "movimentiPersonali", convalidaMovimentoPersonale, errori,
  );
  dati.movimentiAttivita = convalidaElenco(
    contenuto.movimentiAttivita, "movimentiAttivita", convalidaMovimentoAttivita, errori,
  );
  dati.versamenti = convalidaElenco(contenuto.versamenti, "versamenti", convalidaVersamento, errori);
  dati.patrimonio = convalidaElenco(contenuto.patrimonio, "patrimonio", convalidaVocePatrimonio, errori);
  dati.spunte = convalidaElenco(contenuto.spunte, "spunte", convalidaSpunta, errori);
  dati.chiusure = convalidaElenco(contenuto.chiusure, "chiusure", convalidaChiusura, errori);
  dati.percorsi = convalidaElenco(contenuto.percorsi, "percorsi", convalidaPercorso, errori);

  /*
    Le finanze personali. Un backup esportato prima che il modulo esistesse non
    porta queste chiavi, e `convalidaElenco` su `undefined` restituisce un
    elenco vuoto: entra senza un errore, con il modulo vuoto — che è
    esattamente la verità di quell'archivio. Lo tiene un test.
  */
  dati.pfConti = convalidaElenco(contenuto.pfConti, "pfConti", convalidaConto, errori);
  dati.pfMovimenti = convalidaElenco(contenuto.pfMovimenti, "pfMovimenti", convalidaMovimentoPf, errori);
  dati.pfCategorie = convalidaElenco(contenuto.pfCategorie, "pfCategorie", convalidaCategoriaPf, errori);
  dati.pfBudget = convalidaElenco(contenuto.pfBudget, "pfBudget", convalidaBudget, errori);
  dati.pfBeni = convalidaElenco(contenuto.pfBeni, "pfBeni", convalidaBene, errori);
  dati.pfRegole = convalidaElenco(contenuto.pfRegole, "pfRegole", convalidaRegola, errori);
  dati.pfImport = convalidaElenco(contenuto.pfImport, "pfImport", convalidaImportPf, errori);
  dati.pfImpostazioni = convalidaElenco(
    contenuto.pfImpostazioni,
    "pfImpostazioni",
    convalidaImpostazioniPf,
    errori,
  );
  dati.pfObiettivi = convalidaElenco(
    contenuto.pfObiettivi,
    "pfObiettivi",
    convalidaObiettivo,
    errori,
  );
  dati.previsioniFatturato = convalidaElenco(
    contenuto.previsioniFatturato,
    "previsioniFatturato",
    convalidaPrevisione,
    errori,
  );

  // Qui gli errori sono di riga: il file è un backup vero, con dentro dei
  // guasti localizzati. Si dice, perché si può rimediare.
  if (errori.length > 0) return { ok: false, errori, recuperabile: true };

  // Le fatture che puntano a un cliente inesistente restano importabili: meglio
  // un dato orfano visibile che un import respinto in blocco.
  const idClienti = new Set(dati.clienti.map((c) => c.id));
  const orfane = dati.fatture.filter((f) => f.clienteId && !idClienti.has(f.clienteId)).length;
  if (orfane > 0) {
    avvisi.push(
      `${orfane} ${orfane === 1 ? "fattura fa riferimento a un cliente" : "fatture fanno riferimento a clienti"} non presenti nel backup.`,
    );
  }

  return {
    ok: true,
    backup: {
      formato: FORMATO,
      versioneSchema: versione,
      esportatoIl: testo(radice.esportatoIl, new Date().toISOString()),
      dati,
    },
    avvisi,
  };
}

export { COLLEZIONI };
