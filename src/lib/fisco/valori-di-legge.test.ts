/**
 * Il riallineamento dei valori di legge copiati nelle impostazioni.
 *
 * Il difetto che questi test sorvegliano non si vede guardando lo schermo:
 * l'app mostra un numero plausibile e lo usa davvero, solo che è quello di
 * ieri. L'unico modo di provarlo è costruire a mano la riga rimasta indietro e
 * chiedere all'IRPEF quanto fa.
 */
import { describe, expect, it } from "vitest";
import {
  PRIMO_ANNO_RIALLINEATO,
  conValoriDiLegge,
  riallineaValoriDiLegge,
} from "./valori-di-legge";
import { impostazioniPredefinite } from "./impostazioni";
import { conValoreDichiarato } from "./parametri-utente";
import { PARAMETRI_2026 } from "./parametri/2026";
import { parametri2027 } from "./parametri/2027";
import { irpefScaglioni } from "./motore";
import type { Impostazioni } from "./tipi";

const con2027Manovra = parametri2027(true);
const con2027Vigente = parametri2027(false);

/** Una riga 2027 nata quando i parametri del 2027 erano quelli del 2026. */
function riga2027Vecchia(modifiche: Partial<Impostazioni> = {}): Impostazioni {
  return {
    ...impostazioniPredefinite(PARAMETRI_2026),
    anno: 2027,
    regime: "ordinario",
    ...modifiche,
  };
}

describe("la riga rimasta indietro, e quanto costa", () => {
  it("sullo stesso imponibile dà 500 € di IRPEF in più", () => {
    /*
      Il numero del brief, ricontrollato scaglione per scaglione:

        riga vecchia (33 % fino a 50.000)
          6.440 + 22.000 × 33 % + 9.144 × 43 % = 17.631,92
        riga riallineata (33 % fino a 55.000)
          6.440 + 27.000 × 33 % +  4.144 × 43 % = 17.131,92

      Cinquecento euro esatti, su un reddito che non è eccezionale. Nessuna
      schermata li segnalava, e il giorno in cui `provvisorio` diventasse
      `false` nemmeno il banner ci sarebbe più stato.
    */
    const imponibile = 59_144;
    const vecchia = riga2027Vecchia();
    const nuova = conValoriDiLegge(vecchia, con2027Manovra);

    expect(irpefScaglioni(imponibile, vecchia.scaglioniIrpef)).toBe(17_631.92);
    expect(irpefScaglioni(imponibile, nuova.scaglioniIrpef)).toBe(17_131.92);
  });

  it("riallinea limite, soglia di uscita, scaglioni e Gestione Separata", () => {
    const esito = riallineaValoriDiLegge(riga2027Vecchia(), con2027Manovra);
    const campi = esito.riallineati.map((v) => v.campo).sort();
    expect(campi).toEqual([
      "limiteForfettario",
      "massimaleGs",
      "minimaleGs",
      "scaglioniIrpef",
      "sogliaUscita",
    ]);
    expect(esito.impostazioni.limiteForfettario).toBe(100_000);
    expect(esito.impostazioni.sogliaUscita).toBe(115_000);
    expect(esito.impostazioni.minimaleGs).toBe(con2027Manovra.minimaleAnnuo);
    expect(esito.impostazioni.massimaleGs).toBe(con2027Manovra.massimaleGestioneSeparata);
  });

  it("anche a manovra spenta riallinea: le stime INPS cambiano lo stesso", () => {
    /*
      Il caso che sarebbe facile dare per scontato e non lo è. A manovra spenta
      i limiti e gli scaglioni del 2027 coincidono con quelli del 2026, quindi
      sembrerebbe che non ci sia niente da fare — ma minimale e massimale sono
      stime nuove, e chi ha la riga vecchia ne userebbe di più basse.
    */
    const esito = riallineaValoriDiLegge(riga2027Vecchia(), con2027Vigente);
    expect(esito.riallineati.map((v) => v.campo).sort()).toEqual(["massimaleGs", "minimaleGs"]);
    expect(esito.impostazioni.limiteForfettario).toBe(85_000);
  });

  it("una riga già allineata non cambia, e torna lo stesso oggetto", () => {
    const gia = { ...impostazioniPredefinite(con2027Manovra), anno: 2027 };
    const esito = riallineaValoriDiLegge(gia, con2027Manovra);
    expect(esito.riallineati).toEqual([]);
    expect(esito.impostazioni).toBe(gia);
  });
});

describe("dove il riallineamento si ferma", () => {
  it("il 2026 non si tocca, nemmeno se i suoi valori divergessero", () => {
    /*
      Un 2026 con il limite scritto a mano a 70.000: sbagliato, ma è un anno
      già dichiarato, e l'app non riscrive la storia. `PRIMO_ANNO_RIALLINEATO`
      è il confine, e questo test lo tiene dove sta.
    */
    const strana: Impostazioni = {
      ...impostazioniPredefinite(PARAMETRI_2026),
      limiteForfettario: 70_000,
    };
    const esito = riallineaValoriDiLegge(strana, PARAMETRI_2026);
    expect(esito.riallineati).toEqual([]);
    expect(esito.impostazioni.limiteForfettario).toBe(70_000);
    expect(PRIMO_ANNO_RIALLINEATO).toBe(2027);
  });

  it("un anno chiuso non si tocca: la decisione è già stata presa su quei numeri", () => {
    const esito = riallineaValoriDiLegge(riga2027Vecchia(), con2027Manovra, { chiuso: true });
    expect(esito.riallineati).toEqual([]);
    expect(esito.impostazioni.limiteForfettario).toBe(85_000);
  });

  it("un anno senza parametri propri non si tocca", () => {
    /*
      Il 2029 ricade sui parametri del 2027: riscriverglieli dentro
      toglierebbe la divergenza su cui `esportazioneProspettoConsentita` si
      accorge che il prospetto sta usando le aliquote di un altro anno.
    */
    const futura = riga2027Vecchia({ anno: 2029 });
    const esito = riallineaValoriDiLegge(futura, con2027Manovra);
    expect(esito.riallineati).toEqual([]);
  });

  it("non tocca mai le addizionali: la delibera la fanno regioni e comuni", () => {
    const dichiarata = conValoreDichiarato(riga2027Vecchia(), "addizionaleRegionale", 0.0203);
    const esito = riallineaValoriDiLegge(dichiarata, con2027Manovra);
    expect(esito.impostazioni.addizionaleRegionale).toBe(0.0203);
    expect(esito.riallineati.map((v) => v.campo)).not.toContain("addizionaleRegionale");
    // E non le sposta nemmeno negli scaglioni propri, che restano quelli.
    expect(esito.impostazioni.scaglioniAddizionaleRegionale).toBe(
      dichiarata.scaglioniAddizionaleRegionale,
    );
  });
});

describe("i contributi fissi: solo se non dichiarati", () => {
  it("non dichiarati, si riallineano all'importo di legge dell'anno", () => {
    const artigiano = riga2027Vecchia({ gestione: "artigiani" });
    const esito = riallineaValoriDiLegge(artigiano, con2027Vigente);
    expect(esito.impostazioni.contributiFissi).toBe(
      con2027Vigente.artigianiCommercianti.artigiani.fissi,
    );
    expect(esito.riallineati.map((v) => v.campo)).toContain("contributiFissi");
  });

  it("dichiarati ridotti, restano — e l'app dice di ricontrollarli", () => {
    /*
      Chi ha la riduzione del 35 % ha scritto un importo che l'app non sa
      ricalcolare. Sovrascriverlo con quello pieno farebbe pagare di più a chi
      per legge paga di meno, in silenzio: è il verso peggiore in cui sbagliare.
    */
    const ridotti = conValoreDichiarato(
      riga2027Vecchia({ gestione: "artigiani" }),
      "contributiFissi",
      2_900,
    );
    const esito = riallineaValoriDiLegge(ridotti, con2027Vigente);
    expect(esito.impostazioni.contributiFissi).toBe(2_900);
    expect(esito.riallineati.map((v) => v.campo)).not.toContain("contributiFissi");
    const avviso = esito.daRicontrollare.find((v) => v.campo === "contributiFissi");
    expect(avviso?.testo).toContain("Cassetto previdenziale");
  });

  it("in Gestione Separata i fissi non c'entrano, e restano dove sono", () => {
    const separata = riga2027Vecchia({ gestione: "separata" });
    const esito = riallineaValoriDiLegge(separata, con2027Vigente);
    expect(esito.riallineati.map((v) => v.campo)).not.toContain("contributiFissi");
    expect(esito.daRicontrollare.map((v) => v.campo)).not.toContain("contributiFissi");
  });
});

describe("le addizionali da ricontrollare", () => {
  it("a manovra accesa l'avviso cita il termine del 15 febbraio", () => {
    const dichiarata = conValoreDichiarato(riga2027Vecchia(), "addizionaleComunale", 0.008);
    const esito = riallineaValoriDiLegge(dichiarata, con2027Manovra);
    const voce = esito.daRicontrollare.find((v) => v.campo === "addizionaleComunale");
    expect(voce?.testo).toContain("15 febbraio 2027");
  });

  it("a manovra spenta non c'è nessun termine da citare: niente si sposta", () => {
    const dichiarata = conValoreDichiarato(riga2027Vecchia(), "addizionaleComunale", 0.008);
    const esito = riallineaValoriDiLegge(dichiarata, con2027Vigente);
    const voce = esito.daRicontrollare.find((v) => v.campo === "addizionaleComunale");
    expect(voce?.testo).not.toContain("15 febbraio");
    expect(voce?.testo).toContain("ricontrollarla");
  });

  it("un'aliquota mai dichiarata non entra fra quelle da ricontrollare", () => {
    // È già marcata «media dell'app» dovunque compaia, e blocca l'export: un
    // avviso in più direbbe la stessa cosa una seconda volta.
    const esito = riallineaValoriDiLegge(riga2027Vecchia(), con2027Manovra);
    expect(esito.daRicontrollare).toEqual([]);
  });
});
