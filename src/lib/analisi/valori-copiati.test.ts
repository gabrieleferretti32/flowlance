/**
 * I valori di legge copiati, provati dove contano: su un archivio.
 *
 * `valori-di-legge.test.ts` prova la funzione. Questi test provano che la
 * funzione è **nel percorso che l'app usa davvero** — la catena degli anni —
 * perché un riallineamento corretto chiamato da nessuno è esattamente il
 * difetto che doveva chiudere.
 */
import { describe, expect, it } from "vitest";
import { catenaAnni, type ArchivioPerAnni } from "./anno";
import { impostazioniPredefinite } from "@/lib/fisco/impostazioni";
import { parametriDi } from "@/lib/fisco/parametri";
import { PARAMETRI_2026 } from "@/lib/fisco/parametri/2026";
import { analizzaBackup, creaBackup, serializzaBackup } from "@/lib/dati/backup";
import { datiVuoti } from "@/lib/dati/tipi";
import type { ChiusuraAnno } from "@/lib/fisco/chiusura";
import type { Fattura, Impostazioni } from "@/lib/fisco/tipi";

const OGGI = "2027-12-31";

/*
  Un compenso alto di proposito: sopra il massimale della Gestione Separata il
  contributo è il massimale per l'aliquota e nient'altro, quindi la differenza
  fra la stima 2027 e il valore del 2026 si legge in euro invece che in
  decimali. È il modo più diretto di far vedere che la riga vecchia calcola.
*/
const FATTURE: Fattura[] = [
  {
    id: "f1",
    dataEmissione: "2027-03-01",
    numero: "2027/001",
    clienteId: "alfa",
    descrizione: "Progetto annuale",
    tipoRicavo: "progetto",
    imponibile: 200_000,
    dataIncasso: "2027-04-01",
  },
];

/** La riga 2027 come l'ha scritta chi ha aperto l'anno prima dell'aggiornamento. */
function riga2027Vecchia(): Impostazioni {
  return {
    ...impostazioniPredefinite(PARAMETRI_2026),
    anno: 2027,
    regime: "ordinario",
  };
}

/** La riga 2027 come nasce oggi. */
function riga2027Nuova(): Impostazioni {
  return {
    ...impostazioniPredefinite(parametriDi(2027)),
    anno: 2027,
    regime: "ordinario",
  };
}

function archivio(
  impostazioni: Impostazioni[],
  chiusure: ChiusuraAnno[] = [],
): ArchivioPerAnni {
  return {
    impostazioni,
    fatture: FATTURE,
    note: [],
    costi: [],
    versamenti: [],
    movimentiAttivita: [],
    movimentiPersonali: [],
    chiusure,
  };
}

function prospetto2027(imp: Impostazioni[], chiusure: ChiusuraAnno[] = []) {
  const anno = catenaAnni(archivio(imp, chiusure), 2027, OGGI).get(2027);
  if (!anno) throw new Error("il 2027 non è nella catena");
  return anno;
}

describe("una riga 2027 vecchia dà gli stessi numeri di una nuova", () => {
  it("contributi e carico totale coincidono al centesimo", () => {
    const vecchia = prospetto2027([riga2027Vecchia()]);
    const nuova = prospetto2027([riga2027Nuova()]);

    expect(vecchia.prospetto.totaleContributi).toBe(nuova.prospetto.totaleContributi);
    expect(vecchia.prospetto.totaleDovuto).toBe(nuova.prospetto.totaleDovuto);
    expect(vecchia.prospetto.irpefLorda).toBe(nuova.prospetto.irpefLorda);
  });

  it("e sono quelli della stima 2027, non quelli del 2026", () => {
    /*
      Il controprova del test qui sopra: senza di lui, due righe sbagliate
      allo stesso modo passerebbero. 126.208 × 26,07 % = 32.902,43 è la stima;
      122.295 × 26,07 % = 31.882,31 è il 2026.
    */
    const vecchia = prospetto2027([riga2027Vecchia()]);
    expect(vecchia.prospetto.totaleContributi).toBe(32_902.43);
    expect(vecchia.impostazioni.massimaleGs).toBe(126_208);
  });

  it("l'anno chiuso resta sui suoi numeri", () => {
    const chiusura: ChiusuraAnno = {
      anno: 2027,
      chiusaIl: "2028-01-15T10:00:00.000Z",
      destinazioneCreditoIva: "compensazione",
      regimeAnnoSuccessivo: "ordinario",
      note: "",
      istantanea: {
        saldoCassa: 0,
        accantonato: 0,
        creditoIva: 0,
        creditoImposte: 0,
        ricaviRilevanti: 0,
        fattureDaIncassare: 0,
        costiDaPagare: 0,
      },
    };
    const chiuso = prospetto2027([riga2027Vecchia()], [chiusura]);
    expect(chiuso.impostazioni.massimaleGs).toBe(PARAMETRI_2026.massimaleGestioneSeparata);
    expect(chiuso.prospetto.totaleContributi).toBe(31_882.31);
  });
});

describe("un backup vecchio importato entra già allineato", () => {
  it("dà gli stessi numeri di un 2027 nato oggi", () => {
    /*
      Il giro completo: una riga 2027 scritta con i valori del 2026 finisce in
      un file, il file si rilegge, e quello che ne esce entra nella catena.
      `analizzaBackup` non riallinea niente — e non deve: il file è quello che
      è — il riallineamento avviene dove tutti gli altri avvengono, alla
      lettura.
    */
    const dati = { ...datiVuoti(), impostazioni: [riga2027Vecchia()], fatture: FATTURE };
    const esito = analizzaBackup(serializzaBackup(creaBackup(dati)));
    expect(esito.ok).toBe(true);
    if (!esito.ok) return;

    const importate = esito.backup.dati.impostazioni;
    expect(importate[0].massimaleGs).toBe(PARAMETRI_2026.massimaleGestioneSeparata);

    const daFile = prospetto2027(importate);
    const nuova = prospetto2027([riga2027Nuova()]);
    expect(daFile.prospetto.totaleContributi).toBe(nuova.prospetto.totaleContributi);
    expect(daFile.prospetto.totaleDovuto).toBe(nuova.prospetto.totaleDovuto);
  });
});

describe("gli anni già dichiarati non si muovono", () => {
  it("il 2026 resta sui valori del 2026", () => {
    const soloIl2026: Impostazioni[] = [
      { ...impostazioniPredefinite(PARAMETRI_2026), regime: "ordinario" },
    ];
    const fatture2026: Fattura[] = [
      { ...FATTURE[0], dataEmissione: "2026-03-01", dataIncasso: "2026-04-01" },
    ];
    const anno = catenaAnni(
      { ...archivio(soloIl2026), fatture: fatture2026 },
      2026,
      "2026-12-31",
    ).get(2026);
    expect(anno?.impostazioni.massimaleGs).toBe(PARAMETRI_2026.massimaleGestioneSeparata);
    expect(anno?.prospetto.totaleContributi).toBe(31_882.31);
  });
});
