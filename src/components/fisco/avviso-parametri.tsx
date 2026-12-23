import { TriangleAlert } from "lucide-react";
import { Card, CardCorpo } from "@/components/ui/card";
import { parametriDi, parametriSonoDellAnno, percheProvvisorio } from "@/lib/fisco/parametri";

/**
 * L'avviso sui parametri di legge non definitivi.
 *
 * Due casi diversi che meritano la stessa cautela: l'anno non è censito
 * affatto, oppure è censito ma con valori non ancora definitivi. In entrambi i
 * numeri sono stime, e un numero stimato che ha l'aria di un numero esatto è il
 * modo più efficace di sbagliare.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * Perché tre elenchi e non una frase
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Diceva «aliquote, scaglioni e soglie sono quelli dell'anno prima». Per il
 * 2027 non è più vero: i testi unici sono in applicazione dal 1° gennaio, e
 * una parte dei valori è definitiva mentre un'altra aspetta la Legge di
 * Bilancio e un'altra ancora le circolari INPS di febbraio. Un avviso che le
 * mescola fa credere stimato quello che è certo — e viceversa, che è peggio.
 */
export function AvvisoParametri({ anno }: { anno: number }) {
  const par = parametriDi(anno);
  const censito = parametriSonoDellAnno(anno);
  if (censito && !par.provvisorio) return null;

  const stato = percheProvvisorio(par);

  return (
    <Card className="border border-attenzione/25 bg-attenzione-tenue">
      <CardCorpo className="flex items-start gap-3 py-4">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#B8791A]" aria-hidden />
        <div className="space-y-2">
          <p className="text-etichetta font-semibold text-[#B8791A]">
            Parametri {anno} non ancora definitivi
          </p>
          {!censito ? (
            <p className="text-etichetta text-[#B8791A]">
              Per il {anno} non ci sono parametri censiti: il calcolo usa quelli
              dell&apos;ultimo anno disponibile. Verificali prima di usarli per decidere.
            </p>
          ) : (
            <div className="space-y-2">
              <Gruppo titolo="Già definitivo" voci={stato.definitivo} />
              <Gruppo titolo="Aspetta la Legge di Bilancio" voci={stato.manovra} />
              <Gruppo titolo="Stima, in attesa delle circolari INPS" voci={stato.stimaInps} />
              <p className="text-etichetta text-[#B8791A]">
                L&apos;export del prospetto resta bloccato finché anche i valori
                previdenziali non sono quelli pubblicati dall&apos;INPS.
              </p>
            </div>
          )}
        </div>
      </CardCorpo>
    </Card>
  );
}

function Gruppo({ titolo, voci }: { titolo: string; voci: string[] }) {
  if (voci.length === 0) return null;
  return (
    <div>
      <p className="text-etichetta font-semibold text-[#B8791A]">{titolo}</p>
      <ul className="list-disc space-y-0.5 pl-4 text-etichetta text-[#B8791A]">
        {voci.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
    </div>
  );
}
