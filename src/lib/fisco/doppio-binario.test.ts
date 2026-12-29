/**
 * Il doppio binario: forfettario per le imposte, IVA in fattura.
 *
 * Il test più importante di questo file è l'ultimo — «a manovra spenta nessuno
 * vede il doppio binario» — perché finché la Legge di Bilancio non è in
 * Gazzetta è l'unico stato che qualcuno vedrà davvero.
 */
import { describe, expect, it } from "vitest";
import {
  applicaIva,
  doppioBinarioPrevisto,
  forfettarioConIva,
  ivaAcquistiDetraibile,
  limiteIva,
  sogliaIva,
  statoSogliaIva,
} from "./doppio-binario";
import { calcolaCosto, calcolaFattura, costoGrezzo, fatturaGrezza } from "./documenti";
import { calcolaProspetto } from "./motore";
import { proponiRegime } from "./chiusura";
import { impostazioniPredefinite } from "./impostazioni";
import { MANOVRA_2027_IN_VIGORE, parametri2027 } from "./parametri/2027";
import { PARAMETRI_2026 } from "./parametri/2026";
import { parametriDi } from "./parametri";
import { calcolaIva } from "./iva";
import { scadenzeAnno } from "./scadenze";
import type { Costo, Fattura, Impostazioni, ParametriAnno } from "./tipi";

const CON_MANOVRA = parametri2027(true);
const SENZA_MANOVRA = parametri2027(false);

function forfettario(par: ParametriAnno, modifiche: Partial<Impostazioni> = {}): Impostazioni {
  return {
    ...impostazioniPredefinite(par),
    regime: "forfettario",
    coefficienteRedditivita: 0.78,
    gestione: "separata",
    ritenutaAttiva: true,
    ...modifiche,
  };
}

/** Una fattura al mese, per un totale dato. */
function fattureDa(totale: number, anno: number): Fattura[] {
  /*
    Dieci fatture uguali e non dodici: tutti gli importi di questi test si
    dividono per dieci senza resto, e l'IVA per fattura si arrotonda al
    centesimo. Con dodici, 95.000 € davano 20.900,03 € di IVA — tre centesimi
    nati dall'arrotondamento di una fixture, non dal motore, e un numero
    atteso cambiato per farli tornare avrebbe nascosto proprio quello.
  */
  const quota = totale / 10;
  return Array.from({ length: 10 }, (_, i) => ({
    id: `f${i + 1}`,
    dataEmissione: `${anno}-${String(i + 1).padStart(2, "0")}-05`,
    numero: `${anno}/${i + 1}`,
    clienteId: "alfa",
    descrizione: "Compenso",
    tipoRicavo: "progetto" as const,
    imponibile: quota,
    dataIncasso: `${anno}-${String(i + 1).padStart(2, "0")}-20`,
  }));
}

describe("le due domande sono due", () => {
  it("il forfettario senza data non applica l'IVA, con la data sì", () => {
    const senza = forfettario(CON_MANOVRA);
    expect(applicaIva(senza)).toBe(false);
    const con = forfettario(CON_MANOVRA, { ivaDal: "2027-01-01" });
    expect(applicaIva(con)).toBe(true);
    expect(forfettarioConIva(con)).toBe(true);
  });

  it("l'IVA parte dalla data, non dall'anno", () => {
    const imp = forfettario(CON_MANOVRA, { ivaDal: "2027-10-14" });
    expect(applicaIva(imp, "2027-10-13")).toBe(false);
    expect(applicaIva(imp, "2027-10-14")).toBe(true);
    expect(applicaIva(imp, "2027-12-31")).toBe(true);
    // Senza data, la domanda è «ci sono obblighi IVA quest'anno?»: sì.
    expect(applicaIva(imp)).toBe(true);
  });

  it("l'ordinario applica l'IVA e non ha date", () => {
    const ord = { ...impostazioniPredefinite(CON_MANOVRA), regime: "ordinario" as const };
    expect(applicaIva(ord)).toBe(true);
    expect(applicaIva(ord, "2027-01-01")).toBe(true);
    expect(forfettarioConIva(ord)).toBe(false);
  });

  it("l'IVA sugli acquisti resta non detraibile, per prudenza", () => {
    const con = forfettario(CON_MANOVRA, { ivaDal: "2027-01-01" });
    expect(ivaAcquistiDetraibile(con)).toBe(false);
    expect(ivaAcquistiDetraibile(forfettario(CON_MANOVRA))).toBe(false);
    expect(
      ivaAcquistiDetraibile({ ...impostazioniPredefinite(CON_MANOVRA), regime: "ordinario" }),
    ).toBe(true);
  });

  it("un costo del forfettario con IVA non porta IVA detraibile", () => {
    const imp = forfettario(CON_MANOVRA, { ivaDal: "2027-01-01" });
    const costo: Costo = {
      ...costoGrezzo({
        id: "c1",
        dataDocumento: "2027-03-01",
        fornitore: "Hosting",
        descrizione: "Server",
        categoria: "software",
        imponibile: 1_000,
        aliquotaIva: 0.22,
        dataPagamento: "2027-03-01",
      } as Costo),
    };
    const calcolato = calcolaCosto(costo, imp);
    expect(calcolato.ivaDetraibile).toBe(0);
    expect(calcolato.costoDeducibile).toBe(0);
  });
});

describe("la fattura del forfettario con IVA", () => {
  /*
    I cinque numeri del brief su 95.000 € incassati nel 2027 con IVA dal 1°
    gennaio. Li calcola il motore, non il test: se il motore sbaglia uno solo
    di questi, è il motore.
  */
  const imp = forfettario(CON_MANOVRA, { ivaDal: "2027-01-01" });
  const prospetto = calcolaProspetto({
    impostazioni: imp,
    parametri: CON_MANOVRA,
    fatture: fattureDa(95_000, 2027),
    costi: [],
    note: [],
    versamenti: [],
    oggi: "2027-12-31",
  });

  it("reddito 74.100, contributi 19.317,87, sostitutiva 11.115 sul reddito lordo", () => {
    expect(prospetto.ricaviRilevanti).toBe(95_000);
    expect(prospetto.redditoLordo).toBe(74_100);
    expect(prospetto.totaleContributi).toBe(19_317.87);
    expect(Math.round(prospetto.redditoLordo * 0.15 * 100) / 100).toBe(11_115);
  });

  it("IVA a debito 20.900, ritenuta zero, bollo zero", () => {
    const iva = calcolaIva(prospetto.fattureCalcolate, prospetto.costiCalcolati, imp, CON_MANOVRA);
    expect(iva.applicabile).toBe(true);
    expect(iva.totaleDebito).toBe(20_900);
    expect(prospetto.ritenuteSubite).toBe(0);
    expect(prospetto.bolloACarico).toBe(0);
  });

  it("il bollo torna, e la ritenuta no, se l'IVA non si applica", () => {
    /*
      La controprova sulla singola fattura: è la stessa riga, con e senza la
      data. Il bollo è il segno che l'IVA non c'è; la ritenuta resta a zero in
      entrambi i casi, perché quella dipende dal regime e il regime non cambia.
    */
    const riga = fatturaGrezza({
      id: "x",
      dataEmissione: "2027-06-01",
      numero: "1",
      clienteId: "alfa",
      descrizione: "Compenso",
      tipoRicavo: "progetto",
      imponibile: 1_000,
    } as Fattura);
    const conIva = calcolaFattura(riga, imp, "2027-06-01");
    const senzaIva = calcolaFattura(riga, forfettario(CON_MANOVRA), "2027-06-01");
    expect(conIva.iva).toBe(220);
    expect(conIva.bollo).toBe(0);
    expect(conIva.ritenuta).toBe(0);
    expect(senzaIva.iva).toBe(0);
    expect(senzaIva.bollo).toBe(2);
    expect(senzaIva.ritenuta).toBe(0);
  });

  it("l'IVA non è un ricavo e non consuma la soglia", () => {
    expect(prospetto.soglia.baseCassa).toBe(95_000);
    expect(prospetto.ricaviRilevanti).toBe(95_000);
  });

  it("le scadenze IVA compaiono anche restando forfettario", () => {
    const iva = calcolaIva(prospetto.fattureCalcolate, prospetto.costiCalcolati, imp, CON_MANOVRA);
    const voci = scadenzeAnno(imp, CON_MANOVRA, prospetto, iva).map((v) => v.id);
    expect(voci).toContain("dichiarazione-iva");
    expect(voci).toContain("acconto-iva");
    expect(voci.some((v) => v.startsWith("lipe-"))).toBe(true);
    expect(voci).not.toContain("bollo-4t-precedente");
  });
});

describe("le soglie, una per una", () => {
  const con = forfettario(CON_MANOVRA);
  const senza = forfettario(SENZA_MANOVRA);

  it("a manovra accesa i quattro confini sono 85.000 e 100.000", () => {
    expect(limiteIva(con)).toBe(85_000);
    expect(sogliaIva(con)).toBe(100_000);
    expect(con.limiteForfettario).toBe(100_000);
    expect(con.sogliaUscita).toBe(115_000);
    expect(doppioBinarioPrevisto(con)).toBe(true);
  });

  it("a manovra spenta i confini coincidono a coppie", () => {
    expect(limiteIva(senza)).toBe(85_000);
    expect(senza.limiteForfettario).toBe(85_000);
    expect(sogliaIva(senza)).toBe(100_000);
    expect(senza.sogliaUscita).toBe(100_000);
    expect(doppioBinarioPrevisto(senza)).toBe(false);
  });

  it.each([
    [85_000, "sottoIlLimite"],
    [85_000.01, "limiteSuperato"],
    [100_000, "limiteSuperato"],
    [100_000.01, "uscitaImmediata"],
    [115_000, "uscitaImmediata"],
    [115_000.01, "uscitaImmediata"],
  ] as const)("a manovra accesa %s € dà stato IVA «%s»", (ricavi, atteso) => {
    expect(statoSogliaIva(ricavi, con)).toBe(atteso);
  });

  it.each([85_000, 85_000.01, 100_000, 100_000.01, 115_000, 115_000.01])(
    "a manovra spenta %s € non dà nessuno stato IVA",
    (ricavi) => {
      expect(statoSogliaIva(ricavi, senza)).toBe("nonApplicabile");
    },
  );
});

describe("il regime dell'anno dopo si decide con i limiti dell'anno dopo", () => {
  /*
    Il bug che questo blocco chiude: `proponiRegime` misurava i ricavi del 2026
    sul limite **del 2026**. Con 95.000 € incassati diceva «Dal 1° gennaio 2027
    sei in regime ordinario», che è giusto solo finché il limite non si muove.
  */
  function proposta(ricavi: number, anno: number, par: ParametriAnno) {
    const imp = forfettario(par, { anno });
    const p = calcolaProspetto({
      impostazioni: imp,
      parametri: par,
      fatture: fattureDa(ricavi, anno),
      costi: [],
      note: [],
      versamenti: [],
      oggi: `${anno}-12-31`,
    });
    /*
      I parametri dell'anno prossimo si passano espliciti: per il 2026 sono
      quelli del 2027 come stanno in archivio — manovra spenta — e per il 2027
      quelli dello stesso stato che il test sta provando. Senza questo
      argomento ogni caso «a manovra accesa» avrebbe misurato l'anno dopo sul
      limite della legge vigente, cioè sull'altro stato.
    */
    return proponiRegime(p, imp, par, par === PARAMETRI_2026 ? parametriDi(2027) : par);
  }

  it("80.000 nel 2026: niente cambia, in nessuno dei due stati", () => {
    const r = proposta(80_000, 2026, PARAMETRI_2026);
    expect(r.regimeProposto).toBe("forfettario");
    expect(r.ivaDal).toBeNull();
  });

  it("95.000 nel 2026: dipende dal limite del 2027, non da quello del 2026", () => {
    /*
      Con i parametri del 2027 come stanno adesso — manovra spenta — il limite
      resta 85.000 e la risposta è «ordinario». Il test non fissa la risposta:
      fissa **da dove viene**, confrontandola con il limite del 2027. Così
      accendere l'interruttore non lo fa fallire, lo fa cambiare risposta
      insieme alla legge.
    */
    const limite2027 = parametri2027(MANOVRA_2027_IN_VIGORE).limiteForfettario;
    const r = proposta(95_000, 2026, PARAMETRI_2026);
    if (95_000 > limite2027) {
      expect(r.regimeProposto).toBe("ordinario");
      expect(r.titolo).toContain("ordinario");
    } else {
      expect(r.regimeProposto).toBe("forfettario");
      expect(r.motivo).toBe("ivaDalProssimoAnno");
    }
    // In entrambi i casi la frase cita il limite dell'anno che arriva.
    expect(r.spiegazione).toContain(String(Math.round(limite2027 / 1000)));
  });

  it("95.000 nel 2026, con il 2027 a manovra accesa: resti forfettario", () => {
    /*
      Il caso che distingue davvero le due letture, e l'unico che può farlo.

      Con l'interruttore spento il limite del 2026 e quello del 2027 sono
      entrambi 85.000, quindi misurare sull'anno sbagliato dà la stessa
      risposta e nessun test se ne accorge. Qui i parametri dell'anno che
      arriva si passano a mano, accesi: 95.000 € incassati nel 2026 stanno
      sopra il limite del 2026 e sotto quello del 2027. Chi misura sull'anno
      che si chiude dice «ordinario» e sbaglia.
    */
    const imp = forfettario(PARAMETRI_2026, { anno: 2026 });
    const p = calcolaProspetto({
      impostazioni: imp,
      parametri: PARAMETRI_2026,
      fatture: fattureDa(95_000, 2026),
      costi: [],
      note: [],
      versamenti: [],
      oggi: "2026-12-31",
    });
    const r = proponiRegime(p, imp, PARAMETRI_2026, CON_MANOVRA);
    expect(r.regimeProposto).toBe("forfettario");
    expect(r.motivo).toBe("ivaDalProssimoAnno");
    expect(r.ivaDal).toBe("2027-01-01");
  });

  it("105.000 nel 2026: fuori dal forfettario con le regole del 2026", () => {
    /*
      La soglia dei 115.000 vale dal 2027: chi nel 2026 passa i 100.000 esce
      nello stesso anno, e nessun limite nuovo lo salva a ritroso.
    */
    const r = proposta(105_000, 2026, PARAMETRI_2026);
    expect(r.motivo).toBe("uscitaImmediata");
    expect(r.regimeProposto).toBe("ordinario");
    expect(r.decorrenza.startsWith("2026")).toBe(true);
  });

  it("a manovra accesa, 95.000 nel 2027: resti forfettario, con l'IVA da gennaio", () => {
    const r = proposta(95_000, 2027, CON_MANOVRA);
    expect(r.regimeProposto).toBe("forfettario");
    expect(r.motivo).toBe("ivaDalProssimoAnno");
    expect(r.ivaDal).toBe("2028-01-01");
    expect(r.conseguenze.join(" ")).toContain("non detraibile");
  });

  it("a manovra accesa, 105.000 nel 2027: IVA dall'operazione, ordinario da gennaio", () => {
    const r = proposta(105_000, 2027, CON_MANOVRA);
    expect(r.regimeProposto).toBe("ordinario");
    expect(r.motivo).toBe("limiteSuperato");
    expect(r.fatturaCheSuperaIva).not.toBeNull();
    expect(r.ivaDal?.startsWith("2027")).toBe(true);
  });

  it("a manovra accesa, 120.000 nel 2027: ordinario subito, IVA da prima", () => {
    const r = proposta(120_000, 2027, CON_MANOVRA);
    expect(r.motivo).toBe("uscitaImmediata");
    // L'IVA scatta a 100.000 e il regime decade a 115.000: la data dell'IVA
    // non può venire dopo quella dell'uscita.
    expect(r.ivaDal!.localeCompare(r.decorrenza)).toBeLessThanOrEqual(0);
  });

  it("i parametri non definitivi si dicono nella frase", () => {
    const r = proposta(80_000, 2026, PARAMETRI_2026);
    expect(r.spiegazione).toContain("non sono ancora definitivi");
  });
});

describe("a manovra spenta nessuno vede il doppio binario", () => {
  it("l'interruttore è spento, e questo test è la sua sentinella", () => {
    /*
      Se un giorno la manovra entra in vigore e l'interruttore si accende,
      questo test fallisce di proposito: è il promemoria che dice di
      ricontrollare i due qui sotto, non un errore da aggirare.
    */
    expect(MANOVRA_2027_IN_VIGORE).toBe(false);
  });

  it("nemmeno una data in archivio accende l'IVA, se le soglie coincidono", () => {
    /*
      Il caso che un interruttore separato avrebbe sbagliato: un archivio con
      `ivaDal` già scritto — importato da un file, o rimasto da una prova —
      dentro un anno in cui il doppio binario non esiste. `applicaIva` risponde
      di no perché la risposta la danno le soglie, non un flag.
    */
    const imp = forfettario(SENZA_MANOVRA, { ivaDal: "2027-03-01" });
    expect(applicaIva(imp)).toBe(false);
    expect(applicaIva(imp, "2027-12-31")).toBe(false);
    expect(forfettarioConIva(imp)).toBe(false);
    const riga = fatturaGrezza({
      id: "x",
      dataEmissione: "2027-06-01",
      numero: "1",
      clienteId: "alfa",
      descrizione: "Compenso",
      tipoRicavo: "progetto",
      imponibile: 1_000,
    } as Fattura);
    expect(calcolaFattura(riga, imp, "2027-06-01").iva).toBe(0);
  });

  it("e nemmeno negli anni vecchi, dove il campo non esisteva", () => {
    const vecchia = { ...impostazioniPredefinite(PARAMETRI_2026), regime: "forfettario" as const };
    delete (vecchia as Partial<Impostazioni>).ivaDal;
    delete (vecchia as Partial<Impostazioni>).limiteForfettarioIva;
    delete (vecchia as Partial<Impostazioni>).sogliaUscitaIva;
    expect(applicaIva(vecchia)).toBe(false);
    expect(doppioBinarioPrevisto(vecchia)).toBe(false);
    expect(statoSogliaIva(90_000, vecchia)).toBe("nonApplicabile");
  });
});
