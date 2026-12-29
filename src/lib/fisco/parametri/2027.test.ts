/**
 * I parametri 2027 nei due stati dell'interruttore.
 *
 * Il file dei parametri è una tabella di numeri, e una tabella di numeri si
 * prova in un modo solo: riscrivendo a mano, da un'altra parte, l'imposta che
 * quei numeri devono produrre. Gli importi qui sotto non vengono dal codice —
 * vengono dal brief normativo e si ricontrollano a mente scaglione per
 * scaglione — ed è per questo che un errore in `2027.ts` non può passare di
 * qui senza farsi vedere.
 */
import { describe, expect, it } from "vitest";
import { MANOVRA_2027_IN_VIGORE, PARAMETRI_2027, parametri2027 } from "./2027";
import { PARAMETRI_2026 } from "./2026";
import { irpefScaglioni } from "../motore";
import { detrazioneLavoroAutonomo } from "../detrazioni";
import { contributiPrevidenziali } from "../motore";
import { impostazioniPredefinite } from "../impostazioni";

const spenta = parametri2027(false);
const accesa = parametri2027(true);

describe("IRPEF lorda 2027, nei due stati", () => {
  /*
    La tabella del brief, riga per riga. I due stati si distinguono solo dai
    52.000 € in su: sotto, il secondo scaglione non è ancora finito in nessuno
    dei due casi, e le due colonne devono coincidere al centesimo.
  */
  const casi: [imponibile: number, spentaAttesa: number, accesaAttesa: number][] = [
    [28_000, 6_440, 6_440],
    [50_000, 13_700, 13_700],
    [52_000, 14_560, 14_360],
    [55_000, 15_850, 15_350],
    [60_000, 18_000, 17_500],
  ];

  for (const [imponibile, attesaSpenta, attesaAccesa] of casi) {
    it(`su ${imponibile} €: ${attesaSpenta} a manovra spenta, ${attesaAccesa} a manovra accesa`, () => {
      expect(irpefScaglioni(imponibile, spenta.scaglioniIrpef)).toBe(attesaSpenta);
      expect(irpefScaglioni(imponibile, accesa.scaglioniIrpef)).toBe(attesaAccesa);
    });
  }

  it("le aliquote non cambiano: cambia dove finisce il 33 %", () => {
    expect(spenta.scaglioniIrpef.map((s) => s.aliquota)).toEqual([0.23, 0.33, 0.43]);
    expect(accesa.scaglioniIrpef.map((s) => s.aliquota)).toEqual([0.23, 0.33, 0.43]);
    expect(spenta.scaglioniIrpef[1].limite).toBe(50_000);
    expect(accesa.scaglioniIrpef[1].limite).toBe(55_000);
  });
});

describe("la detrazione dell'art. 13 non segue gli scaglioni", () => {
  /*
    La trappola numero uno del brief. Le due soglie si somigliano — 50.000 € di
    azzeramento della detrazione, 55.000 di fine del secondo scaglione — e chi
    spostasse la prima insieme alla seconda regalerebbe una detrazione che la
    norma non dà, su cinquemila euro di reddito, a ogni ordinario del 2027.
  */
  for (const [nome, par] of [["spenta", spenta], ["accesa", accesa]] as const) {
    it(`a manovra ${nome} si azzera a 50.000 € e resta zero a 52.000`, () => {
      expect(par.detrazioneLavoroAutonomo.sogliaAzzeramento).toBe(50_000);
      expect(detrazioneLavoroAutonomo(50_000, par.detrazioneLavoroAutonomo).importo).toBe(0);
      expect(detrazioneLavoroAutonomo(52_000, par.detrazioneLavoroAutonomo).importo).toBe(0);
      // Appena sotto invece spetta: la soglia è un confine, non un interruttore
      // spento da sempre.
      expect(
        detrazioneLavoroAutonomo(49_000, par.detrazioneLavoroAutonomo).importo,
      ).toBeGreaterThan(0);
    });
  }
});

describe("le due coppie di soglie del forfettario", () => {
  it("a manovra spenta coincidono: il doppio binario non esiste", () => {
    expect(spenta.limiteForfettario).toBe(85_000);
    expect(spenta.sogliaUscitaImmediata).toBe(100_000);
    expect(spenta.limiteForfettarioIva).toBe(spenta.limiteForfettario);
    expect(spenta.sogliaUscitaIvaImmediata).toBe(spenta.sogliaUscitaImmediata);
  });

  it("a manovra accesa si separano: le imposte salgono, l'IVA no", () => {
    expect(accesa.limiteForfettario).toBe(100_000);
    expect(accesa.sogliaUscitaImmediata).toBe(115_000);
    expect(accesa.limiteForfettarioIva).toBe(85_000);
    expect(accesa.sogliaUscitaIvaImmediata).toBe(100_000);
  });

  it("il reddito da lavoro dipendente ammesso scende senza la manovra", () => {
    expect(PARAMETRI_2026.limiteRedditoDipendente).toBe(35_000);
    expect(spenta.limiteRedditoDipendente).toBe(30_000);
    expect(accesa.limiteRedditoDipendente).toBe(35_000);
  });
});

describe("le stime INPS 2027", () => {
  it("la Gestione Separata oltre il massimale: 32.902,43 stimati contro 31.882,31 del 2026", () => {
    /*
      Un reddito molto sopra il massimale, così il contributo è il massimale
      moltiplicato per l'aliquota e nient'altro: è il modo più diretto di
      vedere in euro la differenza fra la stima e il valore dell'anno prima.
    */
    const alto = 200_000;
    const imp2027 = { ...impostazioniPredefinite(spenta), anno: 2027 };
    const imp2026 = impostazioniPredefinite(PARAMETRI_2026);
    expect(contributiPrevidenziali(alto, imp2027, spenta).totale).toBe(32_902.43);
    expect(contributiPrevidenziali(alto, imp2026, PARAMETRI_2026).totale).toBe(31_882.31);
  });

  it("i valori previdenziali sono più alti del 2026, e dichiarati come stime", () => {
    for (const par of [spenta, accesa]) {
      expect(par.minimaleAnnuo).toBe(19_388);
      expect(par.massimaleGestioneSeparata).toBe(126_208);
      expect(par.artigianiCommercianti.primaFasciaPensionabile).toBe(58_023);
      expect(par.artigianiCommercianti.artigiani.fissi).toBe(4_660.56);
      expect(par.artigianiCommercianti.commercianti.fissi).toBe(4_753.62);
      expect(par.statoDeiValori?.stimaInps.length).toBeGreaterThan(0);
    }
  });

  it("le aliquote INPS invece non sono stime: restano quelle del 2026", () => {
    expect(spenta.aliquotaGestioneSeparata).toBe(PARAMETRI_2026.aliquotaGestioneSeparata);
    expect(spenta.artigianiCommercianti.artigiani.aliquota).toBe(
      PARAMETRI_2026.artigianiCommercianti.artigiani.aliquota,
    );
    expect(spenta.artigianiCommercianti.commercianti.aliquota).toBe(
      PARAMETRI_2026.artigianiCommercianti.commercianti.aliquota,
    );
  });
});

describe("l'interruttore e lo stato dei valori", () => {
  it("è spento, e i parametri esportati sono quelli dello stato spento", () => {
    /*
      Il test che tiene insieme la costante e il valore costruito. Senza, si
      potrebbe accendere l'interruttore e dimenticare di ricostruire — oppure
      ricostruire a mano un oggetto che non corrisponde più alla costante, che
      è la stessa famiglia di difetti dei valori copiati.
    */
    expect(MANOVRA_2027_IN_VIGORE).toBe(false);
    expect(PARAMETRI_2027).toEqual(parametri2027(MANOVRA_2027_IN_VIGORE));
  });

  it("resta provvisorio in tutti e due gli stati: mancano comunque le circolari INPS", () => {
    expect(spenta.provvisorio).toBe(true);
    expect(accesa.provvisorio).toBe(true);
  });

  it("a manovra accesa non resta niente «in attesa», ma le stime sì", () => {
    expect(accesa.statoDeiValori?.manovra).toEqual([]);
    expect(accesa.statoDeiValori?.stimaInps.length).toBeGreaterThan(0);
    expect(spenta.statoDeiValori?.manovra.length).toBeGreaterThan(0);
  });

  it("l'avviso separa le tre nature invece di appiattirle", () => {
    const s = spenta.statoDeiValori;
    expect(s?.definitivo.length).toBeGreaterThan(0);
    // La frase che l'avviso diceva prima — «sono quelli dell'anno precedente» —
    // non deve ricomparire da nessuna parte: per il 2027 non è vera.
    const tutto = [...(s?.definitivo ?? []), ...(s?.manovra ?? []), ...(s?.stimaInps ?? [])].join(" ");
    expect(tutto).not.toMatch(/sono quelli del 2026/);
  });
});
