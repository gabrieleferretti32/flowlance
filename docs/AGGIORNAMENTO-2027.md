# Aggiornare Flowlance quando escono i numeri del 2027

Questo file è per te, non per un programmatore. Il 2027 nell'app è pronto, ma
due cose non si sapevano ancora il giorno in cui è stato scritto, e vanno messe
a posto quando si sapranno. Sono due momenti diversi, con due procedure
separate: fai quella che serve, non tutte e due insieme.

**Come capire a che punto sei.** Apri l'app, mettiti sull'anno 2027 e guarda la
schermata **Parametri**. Il riquadro «Parametri 2027 non ancora definitivi» ha
tre blocchi: *Già definitivo*, *Aspetta la Legge di Bilancio*, *Stima, in attesa
delle circolari INPS*. Finché c'è il secondo blocco serve la procedura A;
finché c'è il terzo serve la procedura B.

---

## A · Quando la manovra esce in Gazzetta Ufficiale

**Quando.** Il Senato ha votato, il testo è stato pubblicato in Gazzetta
Ufficiale. Non prima: un articolo di giornale, un comunicato o il voto di un
ramo del Parlamento non bastano, e l'app è fatta apposta per non muoversi su
quelli.

**Cosa serve.** Il testo pubblicato, da
[gazzettaufficiale.it](https://www.gazzettaufficiale.it) o
[normattiva.it](https://www.normattiva.it).

**Cosa va verificato, articolo per articolo.** Nel testo pubblicato cerca i
commi che riguardano l'IRPEF e il regime forfettario (nel testo approvato dalla
Camera erano i commi 29, 30, 31 e 795-797, ma la numerazione cambia spesso fra
un ramo e l'altro). Devono dire quattro cose:

| Cosa deve dire il testo pubblicato | Se dice questo | Se dice altro |
| --- | --- | --- |
| Secondo scaglione IRPEF: 33 % fino a **55.000 €**, per il solo 2027 | tutto a posto | va corretto il numero prima di accendere l'interruttore |
| Limite del forfettario **100.000 €** e uscita immediata **115.000 €**, ai soli fini delle imposte | tutto a posto | come sopra |
| Limite IVA fermo a **85.000 €** e uscita IVA a **100.000 €** | tutto a posto | come sopra |
| Reddito da lavoro dipendente ammesso **35.000 €**, per il solo 2027 | tutto a posto | come sopra |

Controlla anche due cose che **non** devono cambiare: la detrazione per lavoro
autonomo deve continuare ad azzerarsi a **50.000 €** (non a 55.000), e gli
acconti 2027 con il metodo storico devono restare calcolati sull'imposta del
2026.

**La frase da incollare quel giorno.** Apri una sessione di Claude Code su
questo repository e incolla questo, tale e quale:

> La Legge di Bilancio 2027 è stata pubblicata in Gazzetta Ufficiale. Leggi il
> testo pubblicato su normattiva.it e confrontalo riga per riga con la tabella
> della sezione A di `docs/AGGIORNAMENTO-2027.md`: scaglione al 33 % fino a
> 55.000 € per il solo 2027, limite del forfettario 100.000 € e uscita immediata
> 115.000 € ai soli fini delle imposte, limite IVA fermo a 85.000 € e uscita IVA
> a 100.000 €, reddito da lavoro dipendente ammesso 35.000 € per il solo 2027.
> Verifica anche che la detrazione dell'art. 13 continui ad azzerarsi a 50.000 €
> e non a 55.000. Dove il testo pubblicato dice un numero diverso, correggi
> `src/lib/fisco/parametri/2027.ts` e i test che lo asseriscono, dicendomi cosa
> hai cambiato. Poi porta `MANOVRA_2027_IN_VIGORE` a `true`, aggiorna le fonti
> del 2027 sostituendo «In attesa della manovra» con il riferimento alla legge
> pubblicata (numero, data e articolo), e rilancia `npx vitest run`,
> `npx tsc --noEmit`, `npx eslint src/` e `npm run build`. Lascia
> `provvisorio: true`: lo spengono le circolari INPS, non la manovra. Se un test
> fallisce, fermati e spiegami quale e perché, senza cambiare il test per farlo
> passare.

**Come si vede che ha funzionato.** Nella schermata Parametri del 2027 il
blocco «Aspetta la Legge di Bilancio» sparisce. Nella chiusura del 2026, chi ha
incassato fra 85.000 e 100.000 € legge che resta forfettario ma dovrà applicare
l'IVA dal 1° gennaio, invece di leggere che esce dal regime.

---

## B · Quando escono le circolari INPS, di solito a febbraio

**Quando.** L'INPS pubblica le circolari con i valori del 2027: minimale, prima
fascia di reddito, massimale, e gli importi dei contributi fissi di artigiani e
commercianti. Di solito nella prima metà di febbraio, una circolare per
gestione.

**Cosa serve.** Le circolari da [inps.it](https://www.inps.it), sezione
circolari e messaggi. Servono cinque numeri.

**Cosa c'è adesso al loro posto.** Delle stime: il 2026 rivalutato del 3,2 %.
Sono dichiarate come stime ovunque compaiano, e finché ci sono l'export del
prospetto 2027 resta bloccato e il simulatore pubblico resta sul 2026.

| Voce | Stima oggi nell'app | Da sostituire con |
| --- | --- | --- |
| Minimale annuo | 19.388 € | il valore della circolare |
| Prima fascia (artigiani e commercianti) | 58.023 € | il valore della circolare |
| Massimale Gestione Separata | 126.208 € | il valore della circolare |
| Contributi fissi artigiani, maternità compresa | 4.660,56 € | il valore della circolare |
| Contributi fissi commercianti, maternità compresa | 4.753,62 € | il valore della circolare |

**La frase da incollare quel giorno.** Apri una sessione di Claude Code su
questo repository e incolla questo, tale e quale, aggiungendo in fondo i cinque
numeri che hai letto nelle circolari:

> Sono uscite le circolari INPS con i valori 2027. Sostituisci in
> `src/lib/fisco/parametri/2027.ts` le stime con i valori pubblicati, togli la
> rivalutazione stimata del 3,2 % e porta `provvisorio` a `false`. Aggiorna le
> fonti: le righe che cominciano con «Stima» devono diventare «Definitivo» con
> il numero e la data della circolare. Aggiorna i test che asseriscono i valori
> stimati — compresa la Separata oltre il massimale in
> `src/lib/fisco/parametri/2027.test.ts` — ricalcolando i numeri attesi a mano e
> dicendomi quali hai cambiato. Verifica poi che il simulatore pubblico sia
> passato da solo al 2027 (il test «il giorno in cui il 2027 diventa definitivo
> ci passa da sé» in `src/lib/fisco/cpb-2027.test.ts`) e che l'export del
> prospetto 2027 non sia più bloccato. Rilancia `npx vitest run`,
> `npx tsc --noEmit`, `npx eslint src/` e `npm run build`. I valori del 2025 e
> del 2026 non devono cambiare di un centesimo. I cinque valori pubblicati sono:

**Come si vede che ha funzionato.** Tre cose, tutte e tre guardando lo schermo:

1. Nella schermata Parametri del 2027 il riquadro «Parametri 2027 non ancora
   definitivi» sparisce del tutto.
2. Nel prospetto 2027 il pulsante di export non è più bloccato.
3. Sul sito pubblico, la pagina del simulatore scrive «Parametri 2027» invece di
   «Parametri 2026», e la riga che diceva quale anno stava aspettando non c'è
   più.

---

## Se qualcosa non torna

Non forzare un test perché passi. Se un numero atteso in un test non coincide
con quello che esce dal calcolo, **una delle due cose è sbagliata, e va capito
quale**: il test potrebbe essere il solo punto in cui il numero giusto è
scritto. È la ragione per cui ogni procedura qui sopra finisce con «fermati e
spiegami», e non con «aggiorna i test».
