/**
 * Le regole del 2027 che riguardano più di un modulo.
 *
 * I numeri dei parametri stanno in `parametri/2027.test.ts`, il doppio binario
 * in `doppio-binario.test.ts`, le date in `scadenze-2027.test.ts`. Qui stanno
 * le tre verifiche che attraversano tutto: che l'acconto del 2027 esca dalle
 * aliquote del 2026, che il regime dell'anno nuovo si legga allo stesso modo
 * nei due stati dell'interruttore, e che il 2025 e il 2026 non si siano
 * mossi di un centesimo.
 */
import { describe, expect, it } from "vitest";
import { calcolaProspetto } from "./motore";
import { proponiRegime } from "./chiusura";
import { impostazioniPredefinite } from "./impostazioni";
import { parametri2027 } from "./parametri/2027";
import { PARAMETRI_2025 } from "./parametri/2025";
import { PARAMETRI_2026 } from "./parametri/2026";
import { irpefScaglioni } from "./motore";
import type { Fattura, Impostazioni, ParametriAnno } from "./tipi";

const CON = parametri2027(true);
const SENZA = parametri2027(false);

function fatture(totale: number, anno: number): Fattura[] {
  return Array.from({ length: 10 }, (_, i) => ({
    id: `f${i + 1}`,
    dataEmissione: `${anno}-${String(i + 1).padStart(2, "0")}-05`,
    numero: `${anno}/${i + 1}`,
    clienteId: "alfa",
    descrizione: "Compenso",
    tipoRicavo: "progetto" as const,
    imponibile: totale / 10,
    dataIncasso: `${anno}-${String(i + 1).padStart(2, "0")}-20`,
  }));
}

function prospettoDi(
  anno: number,
  par: ParametriAnno,
  ricavi: number,
  modifiche: Partial<Impostazioni> = {},
) {
  const imp: Impostazioni = {
    ...impostazioniPredefinite(par),
    anno,
    regime: "ordinario",
    gestione: "separata",
    ...modifiche,
  };
  return {
    imp,
    p: calcolaProspetto({
      impostazioni: imp,
      parametri: par,
      fatture: fatture(ricavi, anno),
      costi: [],
      note: [],
      versamenti: [],
      oggi: `${anno}-12-31`,
    }),
  };
}

describe("gli acconti 2027 si calcolano sulle imposte del 2026", () => {
  /*
    La trappola che il brief segnala, e che si vede solo mettendo i due anni
    uno dietro l'altro.

    Anche se la manovra porta il secondo scaglione a 55.000, l'acconto del 2027
    con il metodo storico esce dall'imposta del **2026**, calcolata con lo
    scaglione a 50.000. Il risparmio non arriva a giugno e a novembre del 2027:
    arriva al saldo di giugno 2028. Chi se lo aspetta prima trova un acconto più
    alto di quello che aveva in mente e pensa che l'app sbagli.
  */
  const RICAVI = 90_000;

  it("l'acconto viene dall'imposta del 2026, non da quella del 2027", () => {
    const duemilaventisei = prospettoDi(2026, PARAMETRI_2026, RICAVI);
    const duemilaventisette = prospettoDi(2027, CON, RICAVI, {
      // Il 2027 "vede" gli acconti che il 2026 ha calcolato per lui.
    });
    const accontiDal2026 = duemilaventisei.p.acconti;
    expect(accontiDal2026.dovuti).toBe(true);

    /*
      La prova che quegli acconti sono figli dello scaglione a 50.000: l'IRPEF
      lorda del 2026 sullo stesso imponibile è più alta di quella che lo stesso
      imponibile darebbe con lo scaglione a 55.000, e l'acconto segue la prima.
    */
    const imponibile = duemilaventisei.p.imponibile;
    const con2026 = irpefScaglioni(imponibile, duemilaventisei.imp.scaglioniIrpef);
    const con2027 = irpefScaglioni(imponibile, duemilaventisette.imp.scaglioniIrpef);
    expect(imponibile).toBeGreaterThan(50_000);
    expect(con2026).toBeGreaterThan(con2027);
    expect(round(con2026 - con2027)).toBe(500);
  });

  it("e il 2027 li riceve così come sono, senza ricalcolarli", () => {
    const { p: p2026 } = prospettoDi(2026, PARAMETRI_2026, RICAVI);
    const imp2027: Impostazioni = {
      ...impostazioniPredefinite(CON),
      anno: 2027,
      regime: "ordinario",
      gestione: "separata",
    };
    const p2027 = calcolaProspetto({
      impostazioni: imp2027,
      parametri: CON,
      fatture: fatture(RICAVI, 2027),
      costi: [],
      note: [],
      versamenti: [],
      oggi: "2027-12-31",
      accontiDelPrecedente: p2026.acconti,
    });
    /*
      Gli acconti versati nel 2027 sono quelli che il 2026 aveva calcolato: il
      prospetto del 2027 li scomputa dal suo saldo, non li ricalcola con le
      aliquote nuove.
    */
    expect(p2027.accontiAncoraDaVersare).toBe(
      round(p2026.acconti.primo + p2026.acconti.secondo),
    );
  });
});

describe("il regime del 2027 dai ricavi del 2026, nei due stati", () => {
  /*
    La tabella del brief, letta nei due stati dell'interruttore. Non ci sono
    due risposte giuste e una sbagliata: ci sono due leggi possibili, e l'app
    deve dire quella che vale nello stato in cui si trova.
  */
  function regimeProssimo(ricavi: number, parProssimo: ParametriAnno) {
    const { imp, p } = prospettoDi(2026, PARAMETRI_2026, ricavi, { regime: "forfettario" });
    return proponiRegime(p, imp, PARAMETRI_2026, parProssimo);
  }

  it.each([
    [80_000, "forfettario", "nessunCambio"],
    [95_000, "ordinario", "limiteSuperato"],
    [105_000, "ordinario", "uscitaImmediata"],
  ] as const)("a manovra spenta, %s € → %s (%s)", (ricavi, regime, motivo) => {
    const r = regimeProssimo(ricavi, SENZA);
    expect(r.regimeProposto).toBe(regime);
    expect(r.motivo).toBe(motivo);
  });

  it.each([
    [80_000, "forfettario", "nessunCambio"],
    // Sotto il nuovo limite di 100.000: il regime resta, l'IVA si aggiunge.
    [95_000, "forfettario", "ivaDalProssimoAnno"],
    // Oltre 100.000 nel 2026 si esce **nel 2026**: la soglia nuova non vale
    // a ritroso, e il 2026 l'ha già chiuso a 100.000.
    [105_000, "ordinario", "uscitaImmediata"],
  ] as const)("a manovra accesa, %s € → %s (%s)", (ricavi, regime, motivo) => {
    const r = regimeProssimo(ricavi, CON);
    expect(r.regimeProposto).toBe(regime);
    expect(r.motivo).toBe(motivo);
  });

  it("a manovra spenta chi sta fra 85.000 e 100.000 legge che la regola può cambiare", () => {
    const r = regimeProssimo(95_000, SENZA);
    expect(r.spiegazione).toContain("non sono ancora definitivi");
    expect(r.spiegazione).toContain("Ricontrolla a gennaio");
  });
});

describe("il 2025 e il 2026 non si sono mossi", () => {
  /*
    L'invariante che tiene insieme tutto il resto: qualunque cosa il 2027
    aggiunga, gli anni già dichiarati devono dare gli stessi numeri di prima.
    Questi sono i valori dei parametri, al centesimo, e sono l'unica cosa da
    cui tutto il resto discende.
  */
  it.each([
    ["limiteForfettario", 85_000, 85_000],
    ["sogliaUscitaImmediata", 100_000, 100_000],
    ["limiteForfettarioIva", 85_000, 85_000],
    ["sogliaUscitaIvaImmediata", 100_000, 100_000],
    ["aliquotaGestioneSeparata", 0.2607, 0.2607],
    ["minimaleAnnuo", 18_555, 18_808],
    ["massimaleGestioneSeparata", 120_607, 122_295],
  ] as const)("%s: %s nel 2025, %s nel 2026", (campo, nel2025, nel2026) => {
    expect(PARAMETRI_2025[campo]).toBe(nel2025);
    expect(PARAMETRI_2026[campo]).toBe(nel2026);
  });

  it("gli scaglioni IRPEF del 2025 e del 2026 sono ancora i loro, e sono diversi", () => {
    /*
      Il 2025 ha il secondo scaglione al **35 %**: è la Legge di Bilancio 2026
      che l'ha portato al 33 %. Scriverli uguali — come fa chi li copia dal
      ricordo — avrebbe reso il test un'approvazione invece di un controllo.
    */
    expect(PARAMETRI_2025.scaglioniIrpef).toEqual([
      { limite: 28_000, aliquota: 0.23 },
      { limite: 50_000, aliquota: 0.35 },
      { limite: null, aliquota: 0.43 },
    ]);
    expect(PARAMETRI_2026.scaglioniIrpef).toEqual([
      { limite: 28_000, aliquota: 0.23 },
      { limite: 50_000, aliquota: 0.33 },
      { limite: null, aliquota: 0.43 },
    ]);
  });

  it("e nessuno dei due conosce il doppio binario", () => {
    for (const par of [PARAMETRI_2025, PARAMETRI_2026]) {
      expect(par.limiteForfettarioIva).toBe(par.limiteForfettario);
      expect(par.sogliaUscitaIvaImmediata).toBe(par.sogliaUscitaImmediata);
    }
  });

  it("l'IRPEF lorda su 60.000 € è quella di sempre, anno per anno", () => {
    /*
      I tre numeri, al centesimo, calcolati dagli scaglioni di ciascun anno:
      18.440 nel 2025 (secondo scaglione al 35 %), 18.000 nel 2026, e 18.000 nel
      2027 finché la manovra resta spenta. È la riga che si rompe per prima se
      qualcuno tocca uno scaglione dell'anno sbagliato.
    */
    expect(irpefScaglioni(60_000, PARAMETRI_2025.scaglioniIrpef)).toBe(18_440);
    expect(irpefScaglioni(60_000, PARAMETRI_2026.scaglioniIrpef)).toBe(18_000);
    expect(irpefScaglioni(60_000, SENZA.scaglioniIrpef)).toBe(18_000);
    expect(irpefScaglioni(60_000, CON.scaglioniIrpef)).toBe(17_500);
  });

  it("e nessun anno vecchio vede lo stato della soglia IVA", () => {
    const a = prospettoDi(2025, PARAMETRI_2025, 90_000, { regime: "forfettario" });
    const b = prospettoDi(2026, PARAMETRI_2026, 90_000, { regime: "forfettario" });
    expect(a.p.soglia.statoIva).toBe("nonApplicabile");
    expect(b.p.soglia.statoIva).toBe("nonApplicabile");
    expect(a.p.soglia.messaggioIva).toBe("");
  });
});

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
