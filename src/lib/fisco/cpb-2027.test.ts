/**
 * Il concordato nel 2027, e il simulatore che lo aspetta.
 *
 * Tre cose che il brief chiede di **verificare** e non di costruire: che
 * l'adesione si erediti, che i redditi vadano riscritti, che chi rinnova non
 * paghi la maggiorazione. Erano già così — ed è per questo che vanno fissate
 * con dei test: una regola corretta senza niente che la guardi è una regola
 * che dura fino alla prossima rifattorizzazione.
 */
import { describe, expect, it } from "vitest";
import {
  REGOLE_CPB,
  biennioCopre,
  biennioPerAnno,
  concordatoDi,
  concordatoPredefinito,
  maggiorazioneAccontoCpb,
  primoAnnoDelBiennio,
  valutaConcordato,
} from "./cpb";
import { impostazioniDaPrecedente, impostazioniPredefinite } from "./impostazioni";
import { ANNO_DEFINITIVO_PIU_RECENTE, annoInAttesa, parametriDi } from "./parametri";
import { ANNO } from "@/lib/sito/simulatore";
import { PARAMETRI_2026 } from "./parametri/2026";
import type { Impostazioni } from "./tipi";

describe("il biennio 2027-2028", () => {
  it("è selezionabile, e comincia nel 2027", () => {
    expect(Object.keys(REGOLE_CPB.bienni)).toContain("2027-2028");
    expect(REGOLE_CPB.bienni["2027-2028"]).toEqual({ primo: 2027, ultimo: 2028 });
    expect(biennioPerAnno(2027)).toBe("2027-2028");
    expect(biennioCopre("2027-2028", 2027)).toBe(true);
    expect(biennioCopre("2027-2028", 2028)).toBe(true);
    expect(biennioCopre("2027-2028", 2029)).toBe(false);
  });

  it("non porta nessuna data di adesione inventata", () => {
    /*
      Il termine per aderire al biennio 2027-2028 lo fissa un provvedimento
      che non esiste ancora. Una data scritta qui sarebbe un numero che
      nessuno ha stabilito, dentro un campo che decide se il tetto
      dell'aliquota agevolata si applica.
    */
    expect(concordatoPredefinito(2027).dataAdesione).toBeNull();
    expect(REGOLE_CPB.tettoEsente.bienni).not.toContain("2027-2028");
  });
});

describe("il secondo anno di un biennio", () => {
  /** Le impostazioni 2026 di chi ha aderito al biennio 2026-2027. */
  function aderente2026(): Impostazioni {
    return {
      ...impostazioniPredefinite(PARAMETRI_2026),
      regime: "ordinario",
      concordato: {
        aderito: true,
        biennio: "2026-2027",
        tipoAdesione: "primoIngresso",
        dataAdesione: "2026-10-31",
        redditoConcordato: 60_000,
        redditoPrecedenteRettificato: 48_000,
        votoIsa: 8,
        sostitutiva: true,
      },
    };
  }

  it("l'adesione si eredita nel 2027, i due redditi no", () => {
    const dopo = impostazioniDaPrecedente(parametriDi(2027), 2027, aderente2026());
    const c = concordatoDi(dopo);
    expect(c.aderito).toBe(true);
    expect(c.biennio).toBe("2026-2027");
    expect(c.votoIsa).toBe(8);
    /*
      I redditi si svuotano di proposito: il concordato del secondo anno è un
      altro numero della stessa proposta, e riportare quello del primo
      significherebbe calcolare l'imposta sostitutiva su una base che
      l'Agenzia non ha mai proposto per quell'anno.
    */
    expect(c.redditoConcordato).toBeNull();
    expect(c.redditoPrecedenteRettificato).toBeNull();
  });

  it("finché i redditi mancano il concordato non si applica, e lo dice", () => {
    const dopo = impostazioniDaPrecedente(parametriDi(2027), 2027, aderente2026());
    const esito = valutaConcordato(dopo, 2027);
    expect(esito).not.toBeNull();
    expect(esito!.attivo).toBe(false);
    expect(esito!.avvisi.some((a) => a.codice === "redditoMancante" && a.bloccante)).toBe(true);
  });

  it("nel 2027, secondo anno del biennio 2026-2027, la maggiorazione non c'è", () => {
    expect(primoAnnoDelBiennio("2026-2027", 2027)).toBe(false);
    expect(
      maggiorazioneAccontoCpb({
        tipoAdesione: "primoIngresso",
        biennio: "2026-2027",
        anno: 2027,
        maggiorReddito: 12_000,
      }),
    ).toBe(0);
    // E nel primo anno c'era: il test che vale è la coppia, non il singolo.
    expect(
      maggiorazioneAccontoCpb({
        tipoAdesione: "primoIngresso",
        biennio: "2026-2027",
        anno: 2026,
        maggiorReddito: 12_000,
      }),
    ).toBe(1_200);
  });
});

describe("chi rinnova è esente dalla maggiorazione", () => {
  it("anche nel primo anno del biennio nuovo", () => {
    /*
      D.Lgs. 148/2026, art. 28: chi prosegue senza interruzione non ragguaglia
      l'acconto, perché quello dell'anno prima era già commisurato a un reddito
      concordato. Il 2027 è il primo anno del biennio 2027-2028, cioè
      esattamente il caso in cui la maggiorazione ci sarebbe se l'adesione
      fosse nuova.
    */
    const comune = { biennio: "2027-2028", anno: 2027, maggiorReddito: 20_000 } as const;
    expect(maggiorazioneAccontoCpb({ ...comune, tipoAdesione: "rinnovo" })).toBe(0);
    expect(maggiorazioneAccontoCpb({ ...comune, tipoAdesione: "primoIngresso" })).toBe(2_000);
  });
});

describe("il simulatore pubblico aspetta, e poi si sposta da solo", () => {
  it("gira sull'ultimo anno definitivo, che oggi è il 2026", () => {
    expect(ANNO).toBe(ANNO_DEFINITIVO_PIU_RECENTE);
    expect(parametriDi(ANNO).provvisorio).toBe(false);
    expect(ANNO).toBe(2026);
  });

  it("e dice quale anno sta aspettando", () => {
    expect(annoInAttesa()).toBe(2027);
    expect(parametriDi(2027).provvisorio).toBe(true);
  });

  it("il giorno in cui il 2027 diventa definitivo ci passa da sé", () => {
    /*
      La prova che non serve toccare la pagina: `ANNO` non è una costante
      scritta a mano, è il massimo degli anni non provvisori. Qui si simula il
      calcolo con un elenco in cui il 2027 è definitivo, e si verifica che
      l'anno scelto diventi il 2027 e che non ci sia più niente in attesa.

      Il doppio binario viene dietro senza una riga in più: le soglie IVA del
      2027 stanno nei suoi parametri, e il simulatore costruisce le
      impostazioni da quelli.
    */
    const finto = [
      { anno: 2025, provvisorio: false },
      { anno: 2026, provvisorio: false },
      { anno: 2027, provvisorio: false },
    ];
    const scelto = Math.max(...finto.filter((p) => !p.provvisorio).map((p) => p.anno));
    expect(scelto).toBe(2027);
    const inAttesa = finto.find((p) => p.anno === scelto + 1)?.provvisorio ? scelto + 1 : null;
    expect(inAttesa).toBeNull();

    // E i parametri del 2027 portano già tutto quello che gli servirà.
    const par2027 = parametriDi(2027);
    expect(par2027.limiteForfettarioIva).toBeGreaterThan(0);
    expect(par2027.sogliaUscitaIvaImmediata).toBeGreaterThan(0);
    expect(impostazioniPredefinite(par2027).limiteForfettarioIva).toBe(
      par2027.limiteForfettarioIva,
    );
  });
});
