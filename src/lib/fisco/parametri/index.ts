import type { ParametriAnno, StatoDeiValori } from "../tipi";
import { PARAMETRI_2025 } from "./2025";
import { PARAMETRI_2026 } from "./2026";
import { PARAMETRI_2027 } from "./2027";

/**
 * Registro dei parametri per anno. Aggiungere il 2027 significa creare
 * `parametri/2027.ts` e aggiungere una riga qui.
 */
export const PARAMETRI_PER_ANNO: Record<number, ParametriAnno> = {
  2025: PARAMETRI_2025,
  2026: PARAMETRI_2026,
  2027: PARAMETRI_2027,
};

export const ANNO_PIU_RECENTE = Math.max(...Object.keys(PARAMETRI_PER_ANNO).map(Number));

/**
 * Parametri dell'anno richiesto. Per un anno non ancora censito restituisce
 * quelli dell'anno più recente disponibile: meglio una stima dichiarata che un errore.
 */
export function parametriDi(anno: number): ParametriAnno {
  return PARAMETRI_PER_ANNO[anno] ?? PARAMETRI_PER_ANNO[ANNO_PIU_RECENTE];
}

/** L'anno richiesto ha parametri propri, o stiamo estrapolando? */
export function parametriSonoDellAnno(anno: number): boolean {
  return anno in PARAMETRI_PER_ANNO;
}

/**
 * L'anno più recente con parametri **definitivi**: è quello su cui ha senso
 * posizionarsi all'avvio, perché un anno provvisorio mostra numeri stimati.
 */
export const ANNO_DEFINITIVO_PIU_RECENTE = Math.max(
  ...Object.values(PARAMETRI_PER_ANNO)
    .filter((p) => !p.provvisorio)
    .map((p) => p.anno),
);

/**
 * L'anno censito ma non ancora definitivo, se c'è: quello che sta aspettando.
 *
 * Serve a dire **perché** il simulatore pubblico non è su quell'anno, che è
 * una domanda che si fa chi apre la pagina a gennaio e legge l'anno prima.
 * `null` quando l'anno dopo il più recente definitivo non è ancora censito:
 * allora non c'è niente in attesa, c'è solo un anno che non esiste.
 */
export function annoInAttesa(): number | null {
  const prossimo = ANNO_DEFINITIVO_PIU_RECENTE + 1;
  const par = PARAMETRI_PER_ANNO[prossimo];
  return par?.provvisorio ? prossimo : null;
}

/** I parametri dell'anno sono provvisori: ereditati da un anno precedente. */
export function parametriProvvisori(anno: number): boolean {
  return parametriDi(anno).provvisorio;
}

export { PARAMETRI_2025, PARAMETRI_2026, PARAMETRI_2027 };

/**
 * Perché i valori dell'anno non sono definitivi, in frasi separate per natura.
 *
 * Tre elenchi e non uno perché nel 2027 convivono tre cose diverse — norme già
 * in applicazione, numeri che aspettano la Legge di Bilancio, stime in attesa
 * delle circolari INPS — e l'avviso che le appiattiva in «sono quelli
 * dell'anno prima» ha smesso di dire il vero il giorno in cui i testi unici
 * sono entrati in vigore.
 *
 * Il ripiego serve agli anni che un `statoDeiValori` non ce l'hanno: un anno
 * provvisorio *è* un anno ereditato, e dirlo in una riga resta corretto.
 */
export function percheProvvisorio(par: ParametriAnno): StatoDeiValori {
  return (
    par.statoDeiValori ?? {
      definitivo: [],
      manovra: [],
      stimaInps: [
        `Aliquote, scaglioni e soglie sono quelli del ${par.anno - 1}, ereditati in attesa della Legge di Bilancio ${par.anno}.`,
      ],
    }
  );
}

/**
 * Una riga sola che riassume perché l'anno è provvisorio.
 *
 * La usano i punti in cui non c'è spazio per tre elenchi — il motivo del blocco
 * dell'export, il controllo prima della chiusura — e parte dalle stesse frasi,
 * così non esiste una seconda versione della stessa spiegazione.
 */
export function riassuntoProvvisorieta(par: ParametriAnno): string {
  const s = percheProvvisorio(par);
  const pezzi: string[] = [];
  if (s.manovra.length > 0) pezzi.push("una parte aspetta la Legge di Bilancio");
  if (s.stimaInps.length > 0) pezzi.push("una parte è stimata in attesa delle circolari INPS");
  if (pezzi.length === 0) return "";
  const definitivo =
    s.definitivo.length > 0 ? "Una parte dei valori è definitiva, " : "";
  return `${definitivo}${pezzi.join(" e ")}.`;
}
