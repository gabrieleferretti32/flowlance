/**
 * Gli articoli citati, anno per anno.
 *
 * Una citazione sbagliata non sposta un euro, quindi nessun test sui numeri la
 * vede. Questi sono i test che la vedono.
 */
import { describe, expect, it } from "vitest";
import {
  PRIMO_ANNO_TESTI_UNICI,
  aiSensiDi,
  dicituraSenzaIva,
  riferimento,
  tutteLeMaterie,
} from "./riferimenti";

describe("fino al 2026 e dal 2027", () => {
  it("il confine è il 2027, e il 2026 resta sulle norme di allora", () => {
    expect(PRIMO_ANNO_TESTI_UNICI).toBe(2027);
    expect(riferimento("forfettario", 2025)).toContain("L. 190/2014");
    expect(riferimento("forfettario", 2026)).toContain("L. 190/2014");
    expect(riferimento("forfettario", 2027)).toContain("D.Lgs. 117/2026");
    expect(riferimento("forfettario", 2030)).toContain("D.Lgs. 117/2026");
  });

  it.each([
    ["forfettario", "commi 54-89 dell'art. 1 della L. 190/2014", "artt. 232-243 del D.Lgs. 117/2026"],
    ["forfettarioSenzaIva", "comma 58 dell'art. 1 della L. 190/2014", "art. 234 del D.Lgs. 117/2026"],
    ["forfettarioSenzaRitenuta", "comma 67 dell'art. 1 della L. 190/2014", "art. 235, comma 4, del D.Lgs. 117/2026"],
    ["forfettarioRiduzioneContributi", "commi 76-84 dell'art. 1 della L. 190/2014", "art. 241 del D.Lgs. 117/2026"],
    ["scaglioniIrpef", "art. 11 del TUIR", "art. 11 del D.Lgs. 117/2026"],
    ["detrazioneLavoroAutonomo", "art. 13 del TUIR", "art. 13 del D.Lgs. 117/2026"],
    ["redditoLavoroAutonomo", "artt. 53 e 54 del TUIR", "artt. 55 e 56 del D.Lgs. 117/2026"],
    ["rimborsiSpese", "art. 54-ter del TUIR", "art. 58 del D.Lgs. 117/2026"],
    ["ritenutaProfessionisti", "art. 25 del DPR 600/1973", "art. 38 del D.Lgs. 33/2025"],
    ["iva", "DPR 633/1972", "D.Lgs. 10/2026"],
  ] as const)("%s: «%s» fino al 2026, «%s» dal 2027", (materia, prima, dopo) => {
    expect(riferimento(materia, 2026)).toBe(prima);
    expect(riferimento(materia, 2027)).toBe(dopo);
  });

  it("ogni materia cambia davvero fra i due periodi, o non starebbe qui", () => {
    /*
      Il controllo che vale per le voci future: una riga copiata uguale nelle
      due colonne è una riga che qualcuno ha aggiunto senza guardare il testo
      unico, e che poi nessuno ricontrolla perché «c'è già».
    */
    for (const { materia, voce } of tutteLeMaterie()) {
      expect(voce.finoAl2026.testo, materia).not.toBe(voce.dal2027.testo);
      expect(voce.titolo.length, materia).toBeGreaterThan(5);
    }
  });
});

describe("la preposizione che introduce la citazione", () => {
  it("si accorda con quello che viene dopo", () => {
    expect(aiSensiDi("forfettario", 2027)).toBe(
      "ai sensi degli artt. 232-243 del D.Lgs. 117/2026",
    );
    expect(aiSensiDi("forfettario", 2026)).toBe(
      "ai sensi dei commi 54-89 dell'art. 1 della L. 190/2014",
    );
    expect(aiSensiDi("forfettarioSenzaIva", 2027)).toBe(
      "ai sensi dell'art. 234 del D.Lgs. 117/2026",
    );
  });

  it("nessuna frase esce con due spazi o con uno spazio dopo l'apostrofo", () => {
    for (const { materia } of tutteLeMaterie()) {
      for (const anno of [2026, 2027]) {
        const frase = aiSensiDi(materia, anno);
        expect(frase, `${materia} ${anno}`).not.toMatch(/ {2}/);
        expect(frase, `${materia} ${anno}`).not.toMatch(/' /);
      }
    }
  });
});

describe("la dicitura in fattura", () => {
  it("dal 2027 cita i testi unici, parola per parola", () => {
    const righe = dicituraSenzaIva(2027, true);
    expect(righe[0]).toBe(
      "Operazione in regime forfettario ai sensi degli artt. 232-243 del D.Lgs. 117/2026, senza applicazione dell'IVA ai sensi dell'art. 234 del D.Lgs. 117/2026.",
    );
    expect(righe[1]).toBe(
      "Compenso non soggetto a ritenuta d'acconto ai sensi dell'art. 235, comma 4, del D.Lgs. 117/2026.",
    );
  });

  it("nel 2026 cita le norme del 2026", () => {
    const righe = dicituraSenzaIva(2026, true);
    expect(righe[0]).toContain("L. 190/2014");
    expect(righe[0]).not.toContain("117/2026");
  });

  it("chi non subisce la ritenuta non si porta dietro la riga sulla ritenuta", () => {
    // È vera, ma non la riguarda: una frase giusta nel posto sbagliato su una
    // fattura è una domanda in più da parte del cliente.
    expect(dicituraSenzaIva(2027, false)).toHaveLength(1);
    expect(dicituraSenzaIva(2027, true)).toHaveLength(2);
  });
});
