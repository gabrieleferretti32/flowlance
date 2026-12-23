"use client";

import * as React from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardCorpo, CardTitolo } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { applicaIva } from "@/lib/fisco/doppio-binario";
import { PRIMO_ANNO_TESTI_UNICI, dicituraSenzaIva } from "@/lib/fisco/riferimenti";
import type { Impostazioni } from "@/lib/fisco/tipi";

/**
 * «La dicitura in fattura», per i forfettari.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché una scheda, e perché solo dal 2027
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Dal 1° gennaio 2027 il regime forfettario non sta più nei commi 54-89
 * dell'art. 1 della L. 190/2014: sta negli artt. 232-243 del D.Lgs. 117/2026.
 * Le regole non cambiano, cambia il numero da scrivere in fattura — e nessun
 * calcolo se ne accorge. È il genere di cosa che si scopre dal commercialista
 * a marzo, dopo aver mandato trenta fatture che citano una norma abrogata.
 *
 * Non compare prima del 2027 perché prima la dicitura è quella che l'utente ha
 * già nel suo gestionale, e ripetergliela non serve a niente.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Chi applica l'IVA non trova un testo qui
 * ─────────────────────────────────────────────────────────────────────────
 *
 * E non per dimenticanza. Il forfettario con IVA è uno stato nuovo, e quale
 * dicitura vada in una sua fattura non lo dice nessuna fonte che si possa
 * citare: l'IVA c'è, quindi la frase «senza applicazione dell'IVA» è falsa, e
 * quale altra formula serva è esattamente la domanda aperta. Mettere lì un
 * testo plausibile sarebbe la cosa peggiore che questa app possa fare — un
 * testo da copiare, con l'aria di essere verificato, su un documento che va a
 * un cliente. Quindi: si dice che manca, e si dice a chi chiederlo.
 */
export function DicituraFattura({ impostazioni: imp }: { impostazioni: Impostazioni }) {
  if (imp.regime !== "forfettario" || imp.anno < PRIMO_ANNO_TESTI_UNICI) return null;

  const conIva = applicaIva(imp);
  /*
    La seconda riga — quella sulla ritenuta — riguarda chi la ritenuta la
    subirebbe, cioè chi fattura a imprese e professionisti. Segue
    l'interruttore che l'utente ha già dichiarato nella configurazione.
  */
  const righe = dicituraSenzaIva(imp.anno, imp.ritenutaAttiva);
  const testo = righe.join(" ");

  async function copia() {
    try {
      await navigator.clipboard.writeText(testo);
      toast.conferma("Dicitura copiata");
    } catch {
      toast.errore("Il browser non ha permesso la copia: seleziona il testo e copialo a mano.");
    }
  }

  return (
    <Card className="mb-4">
      <CardCorpo className="space-y-3 py-4">
        <CardTitolo>La dicitura in fattura dal {imp.anno}</CardTitolo>
        {conIva ? (
          <p className="text-etichetta text-inchiostro-tenue">
            Dal {imp.anno} il regime forfettario sta negli artt. 232-243 del D.Lgs. 117/2026 e
            non più nei commi dell&apos;art. 1 della L. 190/2014: le regole sono le stesse, i
            numeri degli articoli no. Tu però applichi l&apos;IVA in fattura, e{" "}
            <strong className="font-medium">
              quale dicitura serva in questo caso non è ancora chiarito
            </strong>
            : «senza applicazione dell&apos;IVA» sarebbe falso, e nessuna fonte ufficiale dice
            cosa scrivere al suo posto. Flowlance non te ne propone una inventata: chiedila al
            commercialista prima di emettere la prima fattura con IVA.
          </p>
        ) : (
          <>
            <p className="text-etichetta text-inchiostro-tenue">
              Dal {imp.anno} gli articoli da citare cambiano numero: il regime forfettario passa
              dai commi dell&apos;art. 1 della L. 190/2014 agli artt. 232-243 del D.Lgs.
              117/2026. Le regole sono le stesse. Questo è il testo che ne risulta — fallo
              confermare dal tuo commercialista prima di metterlo nel gestionale.
            </p>
            <div className="rounded-md border border-bordo bg-superficie-alt p-3">
              {righe.map((r) => (
                <p key={r} className="text-etichetta">
                  {r}
                </p>
              ))}
            </div>
            <Button variante="contorno" onClick={() => void copia()}>
              <Copy className="size-4" aria-hidden />
              Copia la dicitura
            </Button>
          </>
        )}
      </CardCorpo>
    </Card>
  );
}
