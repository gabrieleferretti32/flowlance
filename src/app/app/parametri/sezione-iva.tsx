"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { BloccoScrittura } from "@/components/ui/blocco-scrittura";
import { Card, CardCorpo, CardSottotitolo, CardTitolo } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Campo } from "@/components/ui/input";
import { InputData } from "@/components/ui/input-data";
import { aggiornaImpostazioni } from "@/lib/dati/azioni";
import { doppioBinarioPrevisto, limiteIva, sogliaIva } from "@/lib/fisco/doppio-binario";
import { data as fmtData, euro } from "@/lib/format";
import type { Impostazioni } from "@/lib/fisco/tipi";
import type { Prospetto } from "@/lib/fisco/motore";

/**
 * «Da quando applichi l'IVA», nei Parametri.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché una data e non un interruttore, e perché la scrive l'utente
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Il forfettario che supera la soglia IVA la deve **dall'operazione che la
 * supera**, non dal 1° gennaio: dentro lo stesso anno convivono fatture senza
 * IVA e fatture con IVA, e il confine è una data. Un interruttore avrebbe
 * riscritto tutto l'anno all'indietro.
 *
 * E la scrive l'utente, anche quando l'app sa benissimo quale sarebbe: mettere
 * quella data cambia l'IVA di ogni fattura emessa dopo, comprese quelle già
 * mandate a un cliente e magari già pagate. Un'app che le ritocca da sola
 * presenta all'utente un archivio diverso da quello che il cliente ha in mano,
 * e lo scopre lui, dal commercialista. Quindi: la data l'app la **propone**,
 * con un bottone che la scrive in un colpo, e la decisione resta di chi ha
 * firmato i documenti.
 *
 * Tutta la scheda non compare quando il doppio binario non esiste — cioè in
 * ogni anno fino al 2026 e in ogni anno in cui la manovra resta spenta. Vedi
 * `doppio-binario.ts`.
 */
export function SezioneIva({
  impostazioni: imp,
  prospetto,
  anno,
}: {
  impostazioni: Impostazioni;
  prospetto: Prospetto;
  anno: number;
}) {
  if (imp.regime !== "forfettario" || !doppioBinarioPrevisto(imp)) return null;

  const attuale = imp.ivaDal ?? "";
  const statoIva = prospetto.soglia.statoIva;
  /*
    La data proposta è quella dell'operazione che ha superato la soglia, se
    c'è; altrimenti il 1° gennaio dell'anno, che è il caso di chi la soglia
    l'aveva superata l'anno prima e ci arriva già obbligato.
  */
  const proposta =
    statoIva === "uscitaImmediata"
      ? (prospetto.fattureCalcolate
          .filter((f) => f.dataIncasso)
          .sort((a, b) => (a.dataIncasso as string).localeCompare(b.dataIncasso as string))
          .reduce<{ cumulato: number; quale: string | null }>(
            (acc, f) => {
              if (acc.quale) return acc;
              const cumulato = acc.cumulato + f.ricavoRilevante;
              return { cumulato, quale: cumulato > sogliaIva(imp) ? (f.dataIncasso ?? null) : null };
            },
            { cumulato: 0, quale: null },
          ).quale ?? `${anno}-01-01`)
      : `${anno}-01-01`;

  return (
    <Card>
      <CardCorpo>
        <CardTitolo>Da quando applichi l&apos;IVA</CardTitolo>
        <CardSottotitolo>
          Restando forfettario per le imposte, l&apos;IVA in fattura si applica sopra{" "}
          {euro(limiteIva(imp))} di incassi: dal 1° gennaio se il limite l&apos;hai superato
          l&apos;anno scorso, dall&apos;operazione stessa se superi {euro(sogliaIva(imp))} in
          corso d&apos;anno. Coefficiente, imposta sostitutiva, contributi e assenza di
          ritenuta non cambiano.
        </CardSottotitolo>

        <BloccoScrittura className="contents">
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <Campo etichetta="Prima fattura con IVA" htmlFor="iva-dal">
              <InputData
                id="iva-dal"
                valore={attuale}
                onCambia={(iso) => void aggiornaImpostazioni(anno, { ivaDal: iso ?? null })}
              />
            </Campo>
            {attuale !== proposta && (
              <Button
                scrive
                variante="contorno"
                onClick={() => void aggiornaImpostazioni(anno, { ivaDal: proposta })}
              >
                Usa il {fmtData(proposta)}
              </Button>
            )}
            {attuale !== "" && (
              <Button
                scrive
                variante="quieto"
                onClick={() => void aggiornaImpostazioni(anno, { ivaDal: null })}
              >
                Togli la data
              </Button>
            )}
          </div>

          <p className="mt-3 flex items-start gap-2 text-etichetta text-inchiostro-tenue">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Le fatture già emesse non cambiano da sole: scrivendo una data cambia l&apos;IVA
              di quelle emesse da quel giorno in poi, e quelle che hai già mandato a un
              cliente vanno riviste una per una, con il commercialista. Se la data è vuota le
              fatture escono senza IVA, come sempre.
            </span>
          </p>
        </BloccoScrittura>
      </CardCorpo>
    </Card>
  );
}
