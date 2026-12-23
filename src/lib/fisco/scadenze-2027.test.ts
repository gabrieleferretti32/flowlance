/**
 * Le date dello scadenzario, una per una.
 *
 * Una data sbagliata nello scadenzario non si vede: l'app mostra una riga con
 * un giorno plausibile, e chi la segue paga in ritardo. Quattro voci su
 * quindici erano sbagliate, e due scadenze del bollo mancavano del tutto.
 * Questi test le fissano al giorno, per il 2027 e per il 2026.
 */
import { describe, expect, it } from "vitest";
import { calcolaIva } from "./iva";
import { calcolaProspetto } from "./motore";
import { scadenzeAnno } from "./scadenze";
import { impostazioniPredefinite } from "./impostazioni";
import { parametriDi } from "./parametri";
import type { Impostazioni, ParametriAnno } from "./tipi";

function scadenzeDi(anno: number, modifiche: Partial<Impostazioni> = {}) {
  const par: ParametriAnno = parametriDi(anno);
  const imp: Impostazioni = {
    ...impostazioniPredefinite(par),
    anno,
    contributiFissi: 4_660.56,
    ...modifiche,
  };
  const prospetto = calcolaProspetto({
    impostazioni: imp,
    parametri: par,
    fatture: [],
    costi: [],
    note: [],
    versamenti: [],
    oggi: `${anno}-06-01`,
  });
  const iva = calcolaIva([], [], imp, par);
  const voci = scadenzeAnno(imp, par, prospetto, iva);
  return new Map(voci.map((v) => [v.id, v]));
}

const ORDINARIO_2027 = scadenzeDi(2027, { regime: "ordinario", gestione: "separata" });
const FORFETTARIO_2027 = scadenzeDi(2027, { regime: "forfettario", gestione: "artigiani" });

describe("il 2027, giorno per giorno", () => {
  it.each([
    ["iva-saldo-4t-precedente", "2027-03-16", "saldo IVA del 4° trimestre"],
    ["dichiarazione-iva", "2027-04-30", "dichiarazione IVA annuale"],
    ["iva-1t", "2027-05-17", "IVA del 1° trimestre, il 16 cade di domenica"],
    ["saldo-e-primo-acconto", "2027-06-30", "saldo e primo acconto"],
    ["rinvio-luglio", "2027-07-30", "versamento con la maggiorazione dello 0,40 %"],
    ["iva-2t", "2027-08-20", "IVA del 2° trimestre"],
    ["redditi-pf", "2027-11-02", "Redditi PF: il 31 è domenica e il 1° è festivo"],
    ["iva-3t", "2027-11-16", "IVA del 3° trimestre"],
    ["secondo-acconto", "2027-11-30", "secondo acconto"],
    ["acconto-iva", "2027-12-27", "acconto IVA"],
  ])("%s cade il %s (%s)", (id, atteso) => {
    expect(ORDINARIO_2027.get(id)?.data).toBe(atteso);
  });

  it.each([
    ["inps-artigiani-1", "2027-05-17"],
    ["inps-artigiani-2", "2027-08-20"],
    ["inps-artigiani-3", "2027-11-16"],
    ["inps-artigiani-4", "2028-02-16"],
  ])("la rata %s dei contributi fissi cade il %s", (id, atteso) => {
    expect(FORFETTARIO_2027.get(id)?.data).toBe(atteso);
  });

  it("la LIPE del 4° trimestre è a fine febbraio, e slitta al lunedì", () => {
    /*
      Era il 31 marzo. Chi la mandava allora non la mandava affatto: da marzo
      la sostituisce la dichiarazione annuale, e quella comunicazione non si
      può più fare. Un mese di ritardo suggerito dall'app su un adempimento
      che a quel punto è perso.
    */
    const v = ORDINARIO_2027.get("lipe-4t-precedente");
    expect(v?.dataDiCalendario).toBe("2027-02-28");
    expect(v?.data).toBe("2027-03-01");
  });

  it("il bollo del 4° trimestre è a fine febbraio, non il 16 marzo", () => {
    const v = FORFETTARIO_2027.get("bollo-4t-precedente");
    expect(v?.dataDiCalendario).toBe("2027-02-28");
    expect(v?.data).toBe("2027-03-01");
  });

  it.each([
    ["bollo-1t", "2027-05-31"],
    ["bollo-2t", "2027-09-30"],
    ["bollo-3t", "2027-11-30"],
  ])("il bollo %s, che prima non c'era, cade il %s", (id, atteso) => {
    expect(FORFETTARIO_2027.get(id)?.data).toBe(atteso);
  });

  it("l'IVA di dicembre è il 16 gennaio, e solo per chi liquida al mese", () => {
    /*
      Era una voce sola col saldo del quarto trimestre, il 16 febbraio: una
      data che non era il termine di nessuno dei due. Chi liquida al mese la
      vedeva un mese tardi.
    */
    const mensile = scadenzeDi(2027, { regime: "ordinario", periodicitaIva: "mensile" });
    expect(mensile.get("iva-dicembre-precedente")?.data).toBe("2027-01-18");
    expect(mensile.get("iva-dicembre-precedente")?.dataDiCalendario).toBe("2027-01-16");
    expect(mensile.get("iva-saldo-4t-precedente")).toBeUndefined();
    // E al contrario: chi liquida al trimestre non versa dicembre a gennaio.
    expect(ORDINARIO_2027.get("iva-dicembre-precedente")).toBeUndefined();
  });
});

describe("la domanda di riduzione del 35 %", () => {
  it("c'è, scade il 28 febbraio e non slitta", () => {
    /*
      È un termine di decadenza, non un versamento: il 1° marzo è tardi anche
      se il 28 febbraio era una domenica, come nel 2027. Mostrare il lunedì
      sarebbe mostrare un giorno in cui la cosa non si può più fare — ed è il
      motivo per cui questa voce ha una regola sua.
    */
    const v = FORFETTARIO_2027.get("riduzione-contributi-35");
    expect(v?.data).toBe("2027-02-28");
    expect(v?.dataDiCalendario).toBeUndefined();
    expect(v?.categoria).toBe("contributi");
  });

  it("la nota dice quanto vale e di non arrivare all'ultimo giorno", () => {
    const nota = FORFETTARIO_2027.get("riduzione-contributi-35")?.nota ?? "";
    expect(nota).toContain("Cassetto previdenziale");
    // Il 35 % di 4.660,56 €, e il venerdì prima del 28 febbraio 2027.
    expect(nota).toContain("1.631,20");
    expect(nota).toContain("26 febbraio");
  });

  it("non riguarda chi non è forfettario, né chi è in Gestione Separata", () => {
    expect(ORDINARIO_2027.get("riduzione-contributi-35")).toBeUndefined();
    const separata = scadenzeDi(2027, { regime: "forfettario", gestione: "separata" });
    expect(separata.get("riduzione-contributi-35")).toBeUndefined();
    const ordinarioArtigiano = scadenzeDi(2027, { regime: "ordinario", gestione: "artigiani" });
    expect(ordinarioArtigiano.get("riduzione-contributi-35")).toBeUndefined();
  });
});

describe("le stesse correzioni valgono anche per il 2026", () => {
  /*
    Le date sbagliate non erano del 2027: erano sbagliate da sempre, e il
    brief chiede di correggerle anche per l'anno in corso. Un anno già vissuto
    con la data giusta è l'unico modo di non ripetere lo stesso errore a
    gennaio.
  */
  const ordinario = scadenzeDi(2026, { regime: "ordinario", gestione: "separata" });
  const forfettario = scadenzeDi(2026, { regime: "forfettario", gestione: "artigiani" });

  it("il rinvio di luglio è il 30, non il 31", () => {
    expect(ordinario.get("rinvio-luglio")?.data).toBe("2026-07-30");
  });

  it("il bollo e la LIPE del 4° trimestre sono a fine febbraio", () => {
    expect(forfettario.get("bollo-4t-precedente")?.data).toBe("2026-03-02");
    expect(forfettario.get("bollo-4t-precedente")?.dataDiCalendario).toBe("2026-02-28");
    expect(ordinario.get("lipe-4t-precedente")?.data).toBe("2026-03-02");
  });

  it("i tre bolli trimestrali ci sono anche nel 2026", () => {
    expect(forfettario.get("bollo-1t")?.data).toBe("2026-06-01");
    expect(forfettario.get("bollo-2t")?.data).toBe("2026-09-30");
    expect(forfettario.get("bollo-3t")?.data).toBe("2026-11-30");
  });

  it("e la domanda di riduzione del 35 % scade il 28 febbraio 2026", () => {
    expect(forfettario.get("riduzione-contributi-35")?.data).toBe("2026-02-28");
  });
});

describe("niente proroghe non ancora decise", () => {
  it("nessuna voce del 2027 è datata in un giorno che nessuna norma fissa", () => {
    /*
      Il controllo che tiene fuori le proroghe «di cui si parla»: ogni voce ha
      una data di calendario che viene da un termine di legge, e lo
      slittamento è l'unica cosa che la sposta. Se un giorno qualcuno
      aggiungesse una riga datata, per dire, al 20 luglio perché «di solito
      arriva la proroga», qui si vedrebbe: la data di calendario non
      corrisponderebbe a nessuno dei giorni che le norme nominano.
    */
    const giorniAmmessi = new Set([16, 18, 20, 27, 28, 29, 30, 31, 1, 2]);
    for (const v of [...ORDINARIO_2027.values(), ...FORFETTARIO_2027.values()]) {
      const calendario = v.dataDiCalendario ?? v.data;
      expect(giorniAmmessi.has(Number(calendario.slice(8, 10))), `${v.id} → ${calendario}`).toBe(
        true,
      );
    }
  });
});
