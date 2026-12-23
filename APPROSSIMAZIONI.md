# Cosa Flowlance non calcola

*Ultimo aggiornamento: 27 ottobre 2026*

Quello che Flowlance **non** calcola, o calcola in modo semplificato. È l'elenco
da leggere prima di vendere il prodotto: ogni voce è una differenza possibile
fra il numero che l'app mostra e quello che scriverà il commercialista.

In fondo, dopo il motore, c'è la stessa cosa per l'interfaccia: quello che si
sa essere stretto e che si è deciso di lasciare così.

Nessuna di queste è un difetto da correggere di corsa. Sono scelte, e la ragione
di ognuna sta scritta accanto. Quando una diventa un problema per un utente
vero, si sposta da qui al codice.

Il prospetto stampato lo dice già in fondo, con altre parole: *«prospetto
gestionale di stima, non è una dichiarazione dei redditi»*. Questo file è la
versione lunga di quella frase.

---

## Redditi che l'app non vede

**Solo i redditi dell'attività.** Scaglioni IRPEF, addizionali e detrazione
dell'art. 13 si calcolano su un reddito complessivo che è solo quello della
partita IVA. Chi ha anche un lavoro dipendente, una casa affittata o dividendi
ha un reddito complessivo più alto: lo scaglione può salire e la detrazione
scendere. *È l'approssimazione più grande dell'intero motore*, ed è dichiarata
nella nota in fondo al prospetto.

**Detrazioni diverse dall'art. 13.** Familiari a carico, spese sanitarie,
ristrutturazioni, erogazioni liberali: si inseriscono a mano come un importo
unico nelle impostazioni. L'app non le calcola e non conosce i loro limiti.

**Oneri deducibili diversi da contributi e fondo pensione.** Assegno al coniuge,
contributi per collaboratori domestici e gli altri dell'art. 10 TUIR non
esistono nel modello.

## Imposte

**La sterilizzazione del beneficio sopra i 200.000 € non è implementata.** La
riduzione del secondo scaglione IRPEF dal 35 % al 33 % (art. 1 commi 3 e 4
della L. 199/2025) è accompagnata da un meccanismo che ne annulla il vantaggio
per chi ha un reddito complessivo oltre i 200.000 €. L'app applica gli
scaglioni e basta: a quei redditi calcola un'imposta più bassa del dovuto.

È fuori dal pubblico di Flowlance — un reddito da 200.000 € di sola partita IVA
non è il caso d'uso — ma il numero sarebbe sbagliato in difetto, che è la
direzione peggiore, e va detto.

**IRAP: non calcolata.** Dal 2022 non è dovuta dalle persone fisiche
esercenti attività di impresa o professione, ma la valutazione
sull'autonoma organizzazione l'app non la fa e non la può fare.

**Esenzioni e soglie delle addizionali: le dichiari tu, l'app non le sa.**
Quasi tutti i comuni che applicano l'addizionale esentano i redditi sotto una
soglia, e diverse regioni fanno lo stesso. C'è un campo per dichiararla, in
Parametri, e il motore la applica come una soglia — sotto non si paga niente,
sopra si paga sull'intero imponibile, non sull'eccedenza. Quello che l'app non
fa è *saperlo*: se il tuo comune ti esenta e non lo scrivi, l'app ti conta
un'imposta che non devi.

Restano fuori anche i casi più fini: le esenzioni legate a qualcosa di diverso
dal reddito, le soglie diverse per scaglione, e i comuni che esentano solo
alcune categorie. Il modello ha una soglia sola per addizionale.

**Nessuna tabella delle aliquote, né delle regioni né dei comuni.** Scegliere
la regione precompila l'**aliquota base di legge**, l'1,23 % dell'art. 6 del
D.Lgs. 68/2011: è uguale per tutte e venti, e quasi tutte la superano o
applicano scaglioni. Non c'è una tabella regione per regione, e nemmeno una dei
comuni — sono quasi ottomila e ritoccano le aliquote ogni anno. Una tabella
scritta oggi dentro un'app local-first invecchia nell'installazione di chi la
usa e continua a mostrare come «la tua aliquota» un numero di due anni fa, che
è il modo più efficace di sbagliare. Il numero vero lo scrive l'utente, e
finché non lo scrive il prospetto non si esporta.

Il Trentino-Alto Adige è una regione sola ma due addizionali: Trento e Bolzano
deliberano ciascuna la propria. L'elenco resta a venti voci e la nota lo dice.

**Soglia dei 12 € sulle addizionali.** Un'addizionale regionale o comunale
sotto i 12 € non si versa. L'app la conta comunque: la differenza è al massimo
di dodici euro, e sta qui perché è un numero che qualcuno prima o poi
verificherà.

**Arrotondamento all'unità di euro.** La dichiarazione arrotonda ogni importo
all'euro; l'app tiene i centesimi ovunque. Sono scarti di pochi euro sul totale,
ma i numeri non coincideranno mai *esattamente* con il modello Redditi.

**Ravvedimento, sanzioni e interessi di mora.** Non esistono nel modello: chi
versa in ritardo vede l'importo pieno, non quello ravveduto.

**Maggiorazione dello 0,40 % del versamento differito a luglio.** La scadenza
c'è nello scadenzario, l'importo no.

## Contributi

**Cassa professionale.** Ha una sezione sua, più sotto: *Cassa professionale
configurabile*.

**Artigiani e commercianti: quello che l'app calcola e quello che non chiede.**
Le due gestioni sono distinte, con le loro aliquote e i loro contributi fissi;
il punto in più oltre la prima fascia di retribuzione pensionabile e il
massimale ci sono. Restano fuori tre cose:

- **Le riduzioni.** Il 35 % dei forfettari che l'hanno chiesta all'INPS, il
  50 % di chi ha più di 65 anni ed è già pensionato, il 50 % dei nuovi iscritti.
  L'app non le calcola perché non può sapere chi ne ha diritto: si scavalcano
  scrivendo l'importo nel campo dei contributi fissi, e il testo del campo
  nomina i tre casi. Chi non li legge paga di più nel prospetto che nella
  realtà.
- **I coadiuvanti familiari.** Under 21 o no, hanno aliquote proprie e non
  esistono nel modello: l'app calcola i contributi di una persona sola.
- **L'anzianità contributiva al 31 dicembre 1995**, qui sotto.

**Il massimale applicato è quello dei nuovi iscritti.** L'art. 2 comma 18 della
L. 335/1995 fissa il massimale per chi è privo di anzianità contributiva al
31 dicembre 1995: 120.607 € nel 2025, 122.295 € nel 2026. Chi ha anzianità
precedente ha invece un massimale più basso — 92.413 € e 93.707 €, cioè la
prima fascia di retribuzione pensionabile più due terzi — e l'app **non chiede
l'anzianità**, quindi applica sempre il primo.

È la direzione giusta in cui sbagliare per il pubblico di Flowlance, dove quasi
nessuno era già iscritto prima del 1996, ma per chi lo era il contributo
calcolato è più alto del dovuto sopra quella soglia. Chiederlo significherebbe
una domanda in più nella configurazione per un caso che riguarda pochi; per ora
è dichiarato qui, e un test verifica almeno la relazione da cui i due valori
discendono.

**Un importo del 2025 non è letto sulla fonte primaria.** I contributi fissi
dei commercianti per il 2025 — 4.549,70 € — non sono stati verificati sulla
Circolare INPS n. 38 del 7 febbraio 2025: né inps.it né i mirror sono
raggiungibili dall'ambiente in cui il file è stato scritto. Più fonti
secondarie indipendenti riportano quel valore con la stessa scomposizione
(4.542,26 € di IVS e indennizzo di cessazione, più 7,44 € di maternità), e il
metodo si autoverifica sugli artigiani: 18.555 × 24 % = 4.453,20, più 7,44, dà
esattamente i 4.460,64 € pubblicati. Un test rifà quel conto su tutti e quattro
gli importi dei due anni.

È una corroborazione, non una lettura. Resta da confermare sulla circolare.

**Gestione Separata: una sola aliquota.** L'aliquota cambia a seconda che il
professionista abbia o no un'altra copertura previdenziale; l'app usa quella
dichiarata nelle impostazioni, senza verificarne il presupposto.

**Nessun minimo contributivo per i professionisti.** È corretto per la Gestione
Separata, dove il minimale serve solo all'accredito. Per le casse private il
minimo c'è e si configura: vedi *Cassa professionale configurabile*.

## IVA

**Liquidazione senza casi speciali.** Niente pro-rata di detraibilità, niente
reverse charge, niente operazioni intracomunitarie o con l'estero, niente
ventilazione, niente regimi speciali. La detraibilità è per documento, una
percentuale scelta dall'utente.

**L'IVA sugli acquisti è collocata per data del documento, non di ricezione.**
Il diritto alla detrazione nasce quando l'imposta diventa esigibile **e** la
fattura è in tuo possesso: a contare è la data in cui è arrivata. In archivio
quella data non c'è — un costo ha la data del documento e quella del pagamento,
e basta — quindi Flowlance mette ogni acquisto nel periodo della sua data di
documento.

Quasi sempre il risultato coincide con quello del commercialista: l'art. 1 del
DPR 100/1998 lascia detrarre nel periodo dell'operazione le fatture ricevute e
registrate entro il 15 del mese successivo, e una fattura elettronica arriva
dallo SdI in pochi giorni. I casi in cui non coincide sono due, e sono precisi.

**Uno.** La fattura ricevuta dopo il 15 del mese successivo al periodo. È
detraibile nel periodo in cui è arrivata; Flowlance la tiene in quello della sua
data. Il credito risulta un periodo in anticipo, e per quel periodo l'app dice di
versare **meno** di quanto l'F24 chiederà.

**Due.** La fattura datata a dicembre e ricevuta a gennaio. La finestra fino al
15 non vale per le operazioni dell'anno precedente: in dicembre quella fattura
non è detraibile in nessun caso, e va nella dichiarazione dell'anno dopo.
Flowlance la mette in dicembre. L'IVA dell'ultimo periodo dell'anno risulta più
bassa del vero, e quella del primo periodo dell'anno nuovo più alta — perché quel
credito lì non ci arriva mai.

Lo scarto non resta implicito: la schermata IVA elenca, periodo per periodo, gli
acquisti datati negli ultimi giorni e dice **quanto direbbe il periodo** se
fossero stati registrati alla ricezione. È un'indicazione e non una correzione:
senza la data di ricezione in archivio non c'è niente da correggere, solo
un'ipotesi da mettere in mano a chi sa com'è andata.

**Acconto IVA di dicembre.** La scadenza c'è, l'importo no: il calcolo dipende
dal metodo scelto — storico, previsionale o delle operazioni effettuate — e
l'app non chiede quale.

**Bollo virtuale.** Si applica per fattura sopra la soglia, come previsto, ma il
versamento trimestrale del bollo compare nello scadenzario senza importo quando
riguarda un trimestre di un anno che l'archivio non copre.

**Il bollo si applica su un'ipotesi, quando l'IVA è zero.** Una fattura, in
archivio, porta un numero per l'aliquota e nient'altro: non c'è nessun campo che
dica **perché** l'IVA non c'è. Flowlance mette la marca da 2 € su ogni fattura
senza IVA sopra i 77,47 €, qualunque sia la ragione dello zero.

Quasi sempre è giusto: su un'operazione esente, non imponibile o fuori campo il
bollo è dovuto, e il conto torna. Non è dovuto sulle operazioni in **inversione
contabile** — il reverse charge — perché lì l'imposta c'è, la applica chi compra,
e la marca non ci va. Flowlance gliela mette lo stesso.

Sono due euro per documento, e vanno riconosciuti a mano guardando l'elenco delle
fatture senza IVA. Quanto pesi dipende dal mestiere: per un consulente il reverse
charge è raro, per chi lavora in edilizia, pulizie o commercio di elettronica è la
normalità.

Per chiuderla servirebbe che la fattura portasse il codice natura della fattura
elettronica — N1…N7 — e una tabella che dica, per ciascuno, se il bollo è dovuto.
Il codice c'è già nell'export dei gestionali: è il modello di Flowlance che oggi
non ha dove metterlo.

## Versamenti

**Non si sa se un F24 è un acconto o un saldo.** Il versamento porta l'anno
d'imposta, non la sua natura. Per capire quanta parte degli acconti dell'anno
è ancora da versare, l'app scomputa dal totale degli acconti dovuti tutto
quello che risulta versato per quell'anno — è l'ordine in cui si versa, ma
resta una deduzione. Chi versasse il saldo prima degli acconti vedrebbe gli
acconti calare invece del saldo. Il campo `natura` sul versamento chiuderebbe
la questione, ed è rimandato.

## Ritenute e note di credito

**Uno storno non riconciliato non abbassa la base delle ritenute.** Una nota di
credito agganciata a una fattura riduce anche la ritenuta subita su quella
fattura. Una nota senza aggancio riduce i ricavi ma non le ritenute: non si sa a
quale committente attribuirla, e attribuirla a caso sposterebbe la ritenuta di
qualcun altro. Il prospetto lo scrive nella riga delle ritenute.

## Anni e parametri

**Un anno nuovo eredita i parametri dichiarati, e lo dichiara.** Le aliquote
che l'utente ha confermato passano all'anno successivo col loro valore — è un
punto di partenza migliore della media dell'app — marcate «ereditate dal
<anno>». Valgono, e non bloccano l'export: il numero l'ha scritto una persona,
non l'app. Ma nessuno l'ha confermato per l'anno nuovo, e regioni e comuni le
ritoccano ogni gennaio: chi non ci torna sopra tiene un'aliquota vecchia con
un'etichetta che lo dice, non con una che lo nasconde.

Resta una scelta discutibile in un senso solo: si potrebbe bloccare l'export
finché ogni parametro non è riconfermato per l'anno in corso, come già fanno i
parametri di legge provvisori. Non si fa perché costringerebbe a rispondere di
nuovo, ogni gennaio, anche a chi non ha cambiato né comune né regione.

**Censiti il 2025 e il 2026; il 2027 eredita dal 2026 in attesa della sua
Legge di Bilancio.** Un anno senza parametri propri usa quelli dell'anno censito
più vicino, e l'app lo dichiara: banner «parametri provvisori» e export del
prospetto bloccato. Vale anche per gli anni *precedenti* al primo censito: chi
importa uno storico del 2023 lo vedrà calcolato con le aliquote del 2025.

**Acconti col solo metodo storico.** Il metodo previsionale — pagare meno
perché l'anno prossimo si guadagnerà meno — non è implementato. È una scelta di
prudenza: sbagliare la previsione costa sanzioni.

## Cose che l'app calcola su tutto l'archivio, non sull'anno guardato

**Giorni medi di incasso** e **portafoglio clienti** nel cruscotto sommano tutte
le fatture dell'archivio, non solo quelle dell'anno selezionato. Su un archivio
di un anno solo non si nota; su tre anni la media diventa una media di vita, non
dell'anno.

## Valori di legge copiati nelle impostazioni

**Le impostazioni di un anno conservano i parametri con cui sono nate.**
Aliquote, minimali e massimali vengono copiati dai parametri dell'anno nel
momento in cui la riga di impostazioni viene creata, e da lì in poi restano
quelli. Un anno nuovo riparte dai parametri aggiornati — porta avanti solo le
scelte dell'utente — ma una riga già in archivio non si aggiornava da sola
quando si correggeva un parametro.

**Dal 2027 si riallineano alla lettura** (`src/lib/fisco/valori-di-legge.ts`).
Ogni volta che l'app legge le impostazioni di un anno **dal 2027 in poi e non
chiuso**, i valori che l'utente non può dichiarare — limiti del forfettario,
scaglioni IRPEF, aliquota della Gestione Separata, massimale, minimale, e i
contributi fissi solo se non dichiarati — vengono presi dai parametri
dell'anno, non dalla copia in archivio. Vale per l'archivio locale e per i
backup importati, perché il riallineamento sta nella lettura e non in una
migrazione: una migrazione gira una volta sola, e il backup che arriva domani
non l'ha vista passare.

Tre confini, e sono il punto della cosa:

- **Il 2025, il 2026 e ogni anno chiuso non si toccano.** Sono anni già
  dichiarati: cambiargli un parametro sotto i piedi vorrebbe dire cambiare un
  numero che l'utente ha già dato al commercialista.
- **Le addizionali restano come dichiarate.** Sono numeri di regione e comune,
  che l'app non conosce: per il 2027 la schermata Parametri dice che arrivano
  dall'anno prima e che vanno ricontrollate.
- **I contributi fissi ridotti dichiarati restano dichiarati.** Chi ha chiesto
  la riduzione del 35 % ha in archivio l'importo del 2026: l'app lo tiene e
  avvisa di aggiornarlo dal Cassetto previdenziale quando esce la circolare,
  perché il 35 % di una stima non è un numero che si mette in un F24.

## Domande aperte di prodotto

**Il ÷ 12 della quota mensile.** «Quota mensile del fabbisogno» divide per
dodici quello che resta da versare, anche a settembre, quando i mesi rimasti
sono quattro. L'etichetta ora dice quello che il numero è — una quota, non una
rata da mettere via ogni mese — ma la domanda vera resta senza risposta: *sono
in pari o sono indietro?*

Per rispondere serve **l'accantonato reale**, che nel modello non c'è: il
`accantonamentoCumulato` del cashflow è una simulazione — la percentuale
impostata applicata agli incassi, meno i versamenti — e confrontarla con la
percentuale impostata vorrebbe dire confrontare il piano con se stesso. Il
Patrimonio ha voci libere, senza un modo di marcare un conto come dedicato
alle imposte.

Servirebbe una cosa sola: poter dire che una voce di patrimonio *è* il conto
delle tasse. Da lì il confronto diventa reale — «dovresti averne da parte X, ne
hai Y» — e smette di saltare a ogni versamento.

## Scadenzario

**La riga di giugno mescola due criteri.** «Saldo dell'anno prima più il primo
acconto» mostra il saldo *al netto di quello che hai già versato* e l'acconto
*al lordo*. Se il saldo è stato pagato, il numero è il solo acconto pur restando
titolato su due voci, e non coincide né con quello che esce dal conto quel
giorno né con il totale dovuto alla data.

Per separarli servirebbe sapere se un F24 è un saldo o un acconto: il campo
`natura` sul versamento, rimandato quando è stato introdotto `annoImposta`. In
alternativa una regola sulla data — versato per l'anno N entro il 30 giugno di
N+1 è acconto, dopo è saldo — che funziona ma resta una deduzione.

---

## Interfaccia: cose viste e rimandate

Non sono difetti scoperti dopo. Sono misurati, e la ragione per cui restano
sta accanto.

### Le pagine lunghe non si paginano

Su un telefono da 375 px, con l'archivio dimostrativo, **Costi è alta 14.509
px**: sessantanove schede una sotto l'altra, senza paginazione e senza «carica
altre». Fatture è 5.541, Cashflow 4.644. Si scorre e si legge tutto — niente è
tagliato — ma cercare il costo di marzo vuol dire quindici schermate di pollice.

Non è una correzione di impaginazione: è una funzione che non c'è. Servirebbe
decidere *cosa* pagina — una finestra scorrevole, un «mostra altri 20», o il
filtro per mese già presente in cima usato come navigazione vera. Con un
archivio di tre anni la domanda si pone da sola; con uno di un anno, no.

### La riconciliazione delle note si fa solo da computer

Agganciare una nota di credito alle fatture su cui cade lo storno è un pannello
che vive nella tabella, cioè da 768 px in su. Sulla scheda del telefono
l'azione non c'è, ed è voluto: riconciliare è lavoro, non consultazione, e la
distribuzione di uno storno su più fatture chiede di vederle tutte insieme.

Quello che la scheda deve fare è dirlo. Mostra il residuo — «400,00 € senza
fattura» — e sotto la riga che dice dove si rimedia. Un problema senza via
d'uscita è peggio di un problema rimandato.

Se un giorno la riconciliazione dovesse funzionare anche sul telefono, non
basta scoprire il pulsante: servirebbe una forma diversa dal pannello a lista,
perché il gesto è «distribuisci questo importo fra queste fatture» e su 375 px
non ci stanno né le fatture né gli importi da confrontare.

### Il conto delle tasse non si può marcare

Il Patrimonio ha voci libere e nessun modo di dire che *quella* voce è il conto
dove finiscono i soldi delle imposte. Senza, la domanda «sono in pari o sono
indietro?» resta senza risposta e la card della copertura confronta il piano con
sé stesso. È la stessa cosa scritta sopra sotto «Il ÷ 12 della quota mensile»:
sta anche qui perché è un campo da aggiungere al modello, non solo una domanda
aperta.

### Che cosa succede a licenza scaduta

Non è un'approssimazione: è il comportamento, misurato con una licenza vera —
chiave Ed25519 firmata dallo strumento di emissione, dodici mesi, verificata
dal browser — spostando avanti l'orologio invece di forzare lo stato. Sta qui
perché è la domanda che farà chi compra, e la risposta dev'essere una sola e
rileggibile.

**Il giorno dopo la scadenza l'app si apre come sempre.** Nessuna schermata
bloccata, nessuna finestra da chiudere. In cima a ogni schermata una riga
rossa: «Licenza scaduta il *data*. L'app è in sola lettura: si consulta tutto,
non si inserisce niente. L'esportazione dei dati resta attiva», con i
collegamenti per rinnovare e per incollare una chiave.

- **I dati sono intatti.** L'archivio non viene toccato: la licenza chiude le
  scritture, non l'accesso.
- **Si legge tutto.** Cruscotto, prospetto, scadenzario, cashflow, fatture,
  clienti, patrimonio: coi numeri veri, niente nascosto e niente sfocato.
- **L'export funziona sempre.** È l'unico pulsante acceso in Dati e backup, e
  resta anche nella palette. I dati dell'utente non sono in ostaggio.
- **La stampa del prospetto funziona.** Il PDF si genera: è un documento sui
  propri dati, e la licenza non c'entra.
- **La copia di sicurezza dell'ultimo import si può ripristinare**, anche da
  scaduti. Rimettere i propri dati dove stavano non è inserirne di nuovi — e
  senza questo, chi sbaglia un import e poi scade riesce a esportare solo
  l'archivio sbagliato.
- **Si spegne solo quello che scrive**: nuova fattura, nuovo costo, import da
  CSV e da backup, celle modificabili, spunte dello scadenzario, ricarica del
  dataset, svuotamento. La palette toglie quei comandi dall'elenco e lo dichiara
  in una riga.
- **Il rientro è immediato.** Si incolla la chiave nuova nella schermata
  Licenza: la barra sparisce senza ricaricare, i dati sono gli stessi, le
  scritture tornano. Niente da rifare.
- **Togliere la chiave non riapre niente:** si finisce in «periodo di prova
  finito», che è di nuovo sola lettura.

Il preavviso comincia **quindici giorni prima** — una riga sottile in testa,
con «scade fra N giorni» e il collegamento al rinnovo — e il giorno della
scadenza si scrive ancora: la scadenza è compresa.

Senza nessuna chiave valgono **quattordici giorni di prova** dal primo avvio,
poi lo stesso stato di sola lettura.

### Un anno senza parametri censiti usa quelli dell'anno prima, in silenzio

`parametriDi(anno)` restituisce i parametri dell'anno richiesto, e se quell'anno
non è ancora censito **ricade sull'anno più recente disponibile**. Il commento
accanto dice «meglio una stima dichiarata che un errore», ed è vero — ma la
stima, oggi, è dichiarata solo in parte.

Dove è dichiarata: gli anni che il progetto conosce ma per cui la Legge di
Bilancio non è ancora uscita hanno un file loro con `provvisorio: true`, e
quello l'app lo dice — banner in cima alla schermata, export del prospetto
bloccato. Il 2027 è così adesso.

Dove **non** è dichiarata: un anno oltre l'ultimo file esistente. A gennaio 2028,
se `parametri/2028.ts` non c'è ancora, l'app calcola con i parametri del 2027 e
non lo dice da nessuna parte: `provvisorio` è un campo del file, e un anno senza
file non ha un campo da leggere. Succederà, perché la Legge di Bilancio esce a
fine dicembre e i file si aggiornano dopo.

Non è un dettaglio di comodo: i Termini di servizio, al punto 8, promettono
parametri aggiornati per gli anni coperti dalla licenza. Il giorno in cui la
promessa non è ancora mantenuta deve dirlo l'app, non scoprirlo il cliente
confrontando il prospetto col commercialista.

Il buco è chiuso dove conta, ma **non per costruzione**:

- L'avviso in cima alla schermata c'era già: `AvvisoParametri` distingue i due
  casi e dice «per il 2028 non ci sono parametri censiti».
- L'export e la stampa del prospetto adesso si bloccano quando l'anno chiesto
  non è quello dei parametri, e il motivo nomina tutti e due gli anni.
- Il documento stampato porta la cosa **nell'intestazione, accanto all'anno
  d'imposta**: «2028 — calcolato con i parametri di legge del 2027, non
  definitivi per il 2028». Non nella nota in fondo, che è piccola e grigia e
  sparisce in fotocopia.
- L'import di un backup lo dice nel suo avviso, nominando l'anno da cui vengono
  i valori.

Quello che resta approssimato è **quanto tutto questo si regge da solo**. Il
2027 oggi ha `provvisorio: true`, quindi anche senza il controllo nuovo il
blocco scatterebbe: il caso puro — anno di ripiego definitivo e anno chiesto
senza file — non si presenta finché non si aggiorna il 2027. I test lo
esercitano su un anno lontano, dove il caso è puro, ma nel prodotto vero la
protezione non è ancora stata messa alla prova da un utente. Lo sarà a gennaio.

E resta il fatto che nessuno dei quattro punti dice **quali** valori sarebbero
cambiati: non si sa, e fingere di saperlo sarebbe peggio che dire da dove
vengono.

### Il promemoria del backup ha due punti ciechi

L'app ricorda l'ultimo export in `localStorage`, non nell'archivio: dentro
l'archivio finirebbe nel file di backup, e chi importa il backup di un altro si
vedrebbe dire «hai fatto un backup il 3 marzo», che è la data di un'altra
persona.

Ne discendono due limiti. Chi svuota i dati del sito perde anche il
promemoria, e l'app torna a dire «non hai mai fatto un backup»: è falso, ma è
falso nella direzione giusta — in quel caso è sparito anche l'archivio, e un
avviso di troppo è meglio di uno di meno. E chi apre l'app in un altro browser
sullo stesso computer riparte da zero, perché è un'altra installazione.

Il conteggio dei documenti nuovi è una differenza fra due totali, non un
registro delle modifiche: chi cancella dieci fatture e ne inserisce dieci non
risulta avere niente di nuovo. Un avviso mancato su un lavoro fatto, quindi,
ma solo in un caso che si riconosce da sé.

### Chi svuota l'archivio si lascia dietro una copia

Ogni gesto che sostituisce l'archivio intero — importare, ricaricare il
dataset dimostrativo, svuotare — ne mette da parte una copia che sopravvive
alla chiusura del browser. Sullo svuotamento è una contraddizione: chi svuota
per far sparire i dati se li ritrova ancora sul dispositivo.

Non è nascosta — la scheda in Dati e backup lo dice in chiaro e la si elimina
con un tocco — ma è un secondo passo, e va conosciuto. L'alternativa sarebbe
non tenere niente e rendere lo svuotamento irreversibile, che su un gesto che
si può premere per sbaglio è peggio.

### La card «Prossima scadenza» non mostra sempre la prima scadenza

Mostra il primo versamento **di cui si conosce l'importo**, e nomina quelli che
ha scavalcato con la loro data. Gli adempimenti senza importo stimato non sono
un'eccezione: sono cinque — bollo del trimestre, IVA di dicembre dell'anno
prima, rinvio di luglio, acconto IVA, e saldo e acconti quando manca l'anno da
cui calcolarli — e senza questa regola la card più utile del cruscotto mostrava
un trattino proprio su un archivio appena avviato.

Il prezzo è dichiarato in una riga sotto la data. Se nessuna delle prossime ha
un importo si torna alla prima e il trattino resta: meglio un trattino che un
numero preso da una data diversa da quella scritta accanto.

Un caso limite che resta: se l'anno successivo non ha ancora documenti, la sua
prima liquidazione IVA vale `0,00 €` — che è un importo, quindi vince sul
trattino. La card dice allora «0,00 €» per una data futura, e sotto nomina la
scadenza vera più vicina. Trattare lo zero come «nessun importo» non si può:
un trimestre coperto da un credito vale zero davvero, e chiamarlo «senza
importo stimato» sarebbe falso.

### Due «netto», e il motore ne conosce uno solo

Il semaforo del cruscotto scompone il denaro **entrato in cassa**: i suoi
quattro segmenti — netto, imposte, contributi, IVA incassata — devono sommare a
`incassatoLordo`, e i costi dell'attività restano fuori. Il suo netto è quindi
`incassatoLordo − caricoTotale − ivaIncassata`, e vive in
`segmentiSemaforo`, non nel motore.

Il motore ha invece `nettoDisponibile`, che i costi li toglie:
`ricaviRilevanti − costiNettiACarico − caricoTotale`. Rispondono a due domande
diverse — «di quello che è entrato, quanto è mio» contro «alla fine dell'anno
cosa resta» — e le due schermate lo dicono, perché la riga di dettaglio del
segmento nomina l'altro numero.

La conseguenza da sapere: **chi tocca `caricoTotale` muove anche il semaforo**,
e il semaforo non è coperto dai test del motore perché la sua formula non sta lì.
È il prezzo di una scomposizione che deve sommare a un totale diverso da quello
del prospetto; l'alternativa — portare il netto del semaforo dentro il motore —
metterebbe nel motore una grandezza che serve a una sola schermata.

### Il «Come si calcola» si apre in due modi

Sotto i 768 px il dettaglio del prospetto si apre **sotto la riga**, spingendo
in giù il contenuto; da 768 in su resta il riquadro che compare accanto. Non è
una preferenza estetica: misurato su iPhone, il riquadro sovrapposto copriva le
righe intorno a quella che stava spiegando — fino a quattro per volta — e una
spiegazione che nasconde ciò che spiega non serve a niente.

Il prezzo è che sono due componenti invece di uno, e che serve conoscere la
larghezza in JavaScript (`useSchermoStretto`) invece che in CSS: il
comportamento cambia, non solo l'aspetto, e una media query non sa cambiare
comportamento. È l'unico punto dell'app in cui questo vale la pena; ovunque la
differenza sia di dimensioni o disposizione, resta Tailwind.

Conseguenza sul telefono: il dettaglio in linea non ripete etichetta e valore,
che il riquadro invece porta con sé. La riga è visibile subito sopra.

### I pulsanti principali sono alti 40 px, non 44

Sotto la soglia consigliata per il tocco, sopra la soglia in cui si sbaglia:
Nuova fattura, Nuovo costo, Stampa il prospetto, Esporta, Importa, Attiva,
Conferma e continua e i filtri di ogni elenco misurano 40 px di altezza sul
telefono. Portarli tutti a 44 vuol dire toccare la taglia `md` del componente
`Button`, cioè ogni schermata dell'app e ogni allineamento verticale che ci sta
sopra: un lavoro sproporzionato rispetto al guadagno.

Sono stati portati a 44 solo i due casi in cui sbagliare costa davvero: il ☰,
che sotto i 1024 è l'unica navigazione che esiste, e i quattro «Come si calcola»
del prospetto, che erano 30×30 su una schermata che si consulta.

Restano più piccoli anche, e non sono stati toccati: i selettori a segmenti di
Configurazione e Import da CSV (34 px), i pulsanti dei dataset di esempio e
«Svuota» in Dati e backup (32 px), e il segmento stretto del semaforo fiscale
sul cruscotto (29 px di larghezza — è largo quanto la quota che rappresenta, e
allargarlo vorrebbe dire mentire sulla proporzione; da questa fase risponde
anche al tocco, non solo al passaggio del mouse).

### Le aliquote territoriali del dataset da vetrina: verificate, tranne una

Il dataset da vetrina (`src/lib/dati/vetrina.ts`) è quello che finisce negli
screenshot. Persone, clienti e importi sono inventati e non c'è niente da
verificare; le due addizionali sì, perché dicono «Emilia-Romagna» e «Bologna»,
cioè un territorio vero, e valgono quanto la loro fonte.

**Addizionale regionale Emilia-Romagna — verificata.** Sono maggiorazioni
sull'aliquota base statale dell'1,23 % (art. 6 D.Lgs. 68/2011) deliberate con la
L.R. 19/2006 art. 2, come modificato dalla L.R. 1/2025 e dalla L.R. 9/2025:

| scaglione | 2025 | 2026 |
|---|---|---|
| fino a 15.000 € | 1,33 % | 1,33 % |
| 15.000 – 28.000 € | 1,93 % | 1,93 % |
| 28.000 – 50.000 € | **2,93 %** | **2,78 %** |
| oltre 50.000 € | 3,33 % | 3,33 % |

I due anni del dataset hanno perciò scaglioni diversi, ed è il caso per cui
`Impostazioni` è per anno d'imposta: la terza fascia è stata ridotta a partire
dal 2026.

**Addizionale comunale Bologna — nessuna delle due righe è verificata.** La
fonte primaria è l'elenco delle aliquote allegato alle istruzioni del 730/2026,
e non è raggiungibile né dall'ambiente in cui il dataset è stato costruito né
da chi lo ha commissionato: l'Agenzia delle Entrate blocca il fetch.

Quindi, per essere precisi su che cosa sappiamo:

- **0,80 % di aliquota: plausibile, non verificato.** Viene da fonti
  secondarie. L'unico documento comunale rintracciato è un archivio del 2013
  che riporta 0,7 % con esenzione a 12.000 €. Probabile che sia stata alzata da
  allora — 0,80 % è il massimo che la legge consente — ma «probabile» non è
  «verificato».
- **Soglia di esenzione: non la sappiamo, e perciò non c'è.** Il campo è a
  zero, che nell'app significa «nessuna esenzione dichiarata», non «Bologna non
  ne ha una». Gli aggregatori non concordano fra loro. Sull'imponibile della
  vetrina (poco sotto i 28.000 €) non cambia un centesimo, quindi lasciarla
  fuori non costa niente e non afferma niente.

La regola che ne esce vale oltre questo caso: **se una soglia non è verificabile
dalle fonti secondarie, non lo è nemmeno l'aliquota che sta sulla stessa riga.**
Sono lo stesso documento; sapere di non poterne leggere metà significa non
poterne leggere l'altra metà.

### Quello che il dataset da vetrina non attraversa

Il difetto delle aliquote regionali è passato perché il calcolo non ci arrivava:
l'imponibile della vetrina sta fra 15.000 e 28.000 € in tutti e due gli anni, e
la terza fascia non entra mai. Nessun importo cambiava, nessun test diventava
rosso. Da lì i test che confrontano le aliquote **scritte** con quelle
deliberate: quando un dato non è esercitato dai numeri, verificarne l'effetto
non verifica niente.

Lo stesso vale per tutto quello che segue. Non è un elenco di difetti — è
l'elenco di dove un valore sbagliato non si vedrebbe, cioè dove serve un test di
contenuto invece di uno di effetto. La colonna a destra dice se qualcos'altro,
nel repository, lo tiene fermo.

| Non attraversato dalla vetrina | Coperto altrove? |
|---|---|
| **Scaglioni IRPEF oltre 28.000 €** (33 % nel 2026, 35 % nel 2025, 43 % oltre 50.000): l'imponibile resta nel primo scaglione | solo `spiegazioni.test.ts` cita 23/33/43 per il 2026. **Il 35 % del 2025 non è asserito da nessun test** |
| **Tutti i valori di `PARAMETRI_2025`**: `PARAMETRI_2025` non è importato da nessun file di test | no. Il 2025 entra nella catena della vetrina, ma nessuno ne asserisce le costanti — l'unico valore di legge pinnato è `minimaleAnnuo = 18.808`, che è il 2026 |
| **Detrazione art. 13, secondo tratto** (28.000–50.000) e **il gradino di 50 €** (11.000–17.000): la vetrina cade sempre nel primo tratto decrescente | sì, `detrazioni.test.ts` copre tutti i tratti e il gradino |
| **Imposta di bollo** (`importoBollo`, `sogliaBollo`, `bolloAddebitato`): tutte le fatture hanno IVA al 22 %, e il bollo scatta solo a IVA zero | sì, `motore.test.ts` in forfettario; e il dataset dimostrativo lo esercita |
| **Massimale e minimale della Gestione Separata**: reddito ~32.000 €, nessuno dei due vincola | sì, `motore.test.ts` |
| **Credito IVA riportato al periodo successivo** e la scelta compensazione/rimborso della chiusura: `creditoFinale` è zero in tutti e due gli anni, quindi la decisione registrata nella chiusura 2025 non produce nulla | sì, `iva.test.ts` |
| **Acconto delle imposte 40/60**: le imposte a saldo sono zero per via delle ritenute, quindi si esercita solo l'80 % in due rate dei contributi e il 30 % della comunale | sì, `motore.test.ts` |
| **Soglie `sogliaAcconti`, `sogliaAccontoUnico`, `sogliaVistoCompensazione`**: gli acconti sono molto sopra le prime due, il credito molto sotto la terza | parzialmente |
| **Esenzioni delle addizionali e scaglioni comunali**: entrambe a zero / `null` | sì, `addizionali.test.ts` |
| **Rivalsa INPS 4 % e contributo integrativo cassa**: spenti nel dataset | sì, `motore.test.ts` |
| **Aliquote IVA diverse dal 22 % in fattura** (esente, fuori campo, 10 %): tutte le fatture usano l'aliquota predefinita. I costi invece esercitano 0 %, 10 % e 22 % | sì, per i costi; per le fatture solo il forfettario del dataset dimostrativo |
| **Nota di credito non riconciliata**: quella della vetrina è agganciata alla sua fattura | sì, `note.test.ts` |
| **Parametri del forfettario** (coefficiente, sostitutiva, limite, soglia d'uscita): in ordinario non entrano nel prospetto | li esercita la schermata Confronto regimi, e `regime.test.ts` |

Le due righe che erano senza copertura — **gli scaglioni IRPEF oltre i 28.000 e
i valori di `PARAMETRI_2025`** — adesso ce l'hanno: `parametri/parametri.test.ts`
asserisce le costanti di legge una per una, anno per anno, con la fonte accanto a
ogni riga. È la stessa forma di difesa dei test sulle aliquote territoriali, per
la stessa ragione: quel file contiene solo numeri che nessuno ricalcola.

Restano da riconfermare, e il test lo dice riga per riga, tre valori che
l'autore non ha potuto leggere sul documento originale: **minimale e massimale
INPS 2026** (18.808 € e 122.295 €, da circolare) e la **riduzione dello scaglione
IRPEF centrale al 33 %** nella Legge di Bilancio 2026, di cui il test cita la
misura e non l'articolo.

Due cose che stanno in `parametri/<anno>.ts` ma **non sono valori di legge**, e
non vanno cercate in una norma: `rateRateizzazione` (sei rate è la proposta
dell'app, il contribuente sceglie entro il termine massimo) e `sogliaAvviso`
(l'85 % del limite forfettario oltre il quale scatta l'avviso preventivo).

---

## Finanze personali

Il modulo non calcola imposte: dice quanto resta **dopo** che il motore fiscale
ha detto quanto accantonare. Le semplificazioni qui sotto riguardano il resto
del conto, e sono tutte nel modo in cui si stima un mese che non è ancora
successo.

### Il prelievo netto tassato due volte

*La cosa più grossa che resta aperta sul modulo. Misurata il 23 settembre 2026.*

Il limite del mese parte dalle entrate del conto personale e ne toglie la quota
di accantonamento. Il conto regge se su quel conto le tasse **devono ancora
uscire**. Se invece le paga il conto dell'attività, il prelievo che arriva è
già netto del fisco: la quota toglie una seconda volta lo stesso carico, e il
limite esce più basso del vero di tutta la quota.

Non è un caso di nicchia. È il caso di chiunque tenga un conto per l'attività e
uno personale e si versi ogni mese quello che resta — cioè il modo normale di
fare le cose. E con la partita IVA individuale i due conti non sono due
patrimoni: sono soldi suoi comunque, e nessuna legge gli dice da quale pagare
l'F24.

**Quanto vale.** Sulla vetrina, prima del 23 settembre 2026: quota 1.026,45 €
al mese, limite di gennaio −476,45 € e limite di settembre −9.433,05 €. Dei
9.238,05 € di rosso accumulato, **tutti** vengono da questa doppia sottrazione:
senza, il conto di quello stesso archivio si fermava a −515 €, che era la vita
di Elena davvero un po' sopra il prelievo. E peggiora al crescere del
fatturato. Misurato sullo stesso motore, con il prelievo pari a quello che
l'attività lascia davvero (`nettoDisponibile / 12`), costi invariati e l'anno
prima alla stessa scala: a 44.010 € di compensi il limite di gennaio è
−1.143 €, a 61.750 € è −2.444 €, a 75.055 € è −3.096 €. Il carico cresce più in
fretta del margine, quindi più l'attività va bene più il modulo dice che non si
può spendere.

La vetrina racconta adesso proprio questo caso — due conti, prelievo netto,
F24 pagati dall'attività — e la risposta alla domanda **non è salvata**: la
propongono i tre segnali, concordi, e la schermata mostra i motivi. Una demo
in cui la casella è già spuntata non farebbe accorgere nessuno che quella
domanda esiste.

**Perché non se ne accorge nessuno.** Un limite negativo non sembra un errore
dell'app: sembra un rimprovero. Chi lo legge pensa di aver speso troppo, non
che il numero sia sbagliato — ed è l'unica schermata del prodotto che promette
una cifra da seguire.

**Come si chiude, e com'è chiusa adesso.** Il 23 settembre 2026, in due pezzi.

Il primo: l'F24 ha un campo `pagatoDa` (`attivita` | `personale`), e il
Cashflow non sottrae dalla cassa dell'attività quelli usciti dal conto
personale. Restano versati a tutti gli effetti fiscali — prospetto,
accantonamento e scadenzario non cambiano di un centesimo — e continuano ad
abbassare le tasse accantonate, perché quei soldi sono usciti comunque.

Il campo è **una dichiarazione, non un default**: assente vuol dire «nessuno
l'ha mai detto», e su ogni archivio nato prima del campo sono tutti così. Per
la cassa assente e «attività» si comportano allo stesso modo, ma il secondo
segnale qui sotto conta solo quello che qualcuno ha detto davvero.

Il secondo: **il modulo sa da quale conto escono le tasse**, e non lo chiede
come un modello contabile. Lo misura da tre segnali e lo fa confermare con una
domanda sola, che è un fatto e non una teoria: *«Gli F24 da quale conto li
paghi?»*. I tre segnali (`chi-paga-il-fisco.ts`):

1. **Nessun F24 nel registro personale**, in un periodo che copre almeno due
   mesi e dentro cui è passata almeno una scadenza (le scadenze l'app le
   conosce, `scadenzeAnno`). È il più forte perché non misura un importo:
   misura un'assenza in un posto dove qualcosa doveva esserci.
2. **Il conto degli F24 registrati**, dal campo `pagatoDa` — e conta **solo
   quelli su cui qualcuno l'ha detto**: il campo assente vuol dire «nessuno ci
   ha messo mano», e leggerlo come «attività» sarebbe lo stesso difetto
   girato.
3. **Il rapporto fra entrate e carico**: entrate ≈ netto disponibile vuol dire
   prelievo netto, ≈ netto + carico vuol dire prelievo lordo. Le due cifre
   distano il 40-50 %. È il più fragile — basta un altro reddito sul conto — e
   parla solo quando un'ipotesi è più vicina dell'altra di tre volte.

Se i segnali sono **discordi** non si vota a maggioranza: il risultato è «non
si sa», e la schermata mostra i tre motivi invece di una risposta. L'ordine di
precedenza è: quello che hai dichiarato, poi quello che i segnali misurano, poi
«questo conto» — che è il verso prudente, perché sbagliarlo fa spendere meno
del dovuto mentre l'altro fa spendere i soldi del fisco.

Se la risposta è «dal conto dell'attività», la quota non si toglie né dal
limite del mese né dal tetto dal conto, e le due righe **restano a schermo a
zero con la ragione scritta** e il collegamento al Cashflow. Una riga che
sparisce è un numero cambiato senza spiegazione.

E la risposta non si congela: se i segnali cominciano a dire il contrario di
quello che è scritto — per esempio perché nel registro compaiono F24 — la
schermata lo dice e propone di cambiarla, invece di tenersi una dichiarazione
vecchia. Una risposta data a gennaio è indistinguibile da una giusta, e nessuno
torna in configurazione a ricontrollarla.

**Cosa resta aperto qui.** La risposta è **una sola per tutte e due le metà
della quota**, imposte+contributi da un lato e IVA dall'altro. Chi paga l'IVA
dall'attività e i contributi da sé — il caso di chi ha il commercialista che
gli addebita l'F24 dell'IVA — deve rispondere per la metà più grossa e
accettare che l'altra sia trattata allo stesso modo. Il segnale 2 se ne
accorge e lo dice («i due conti sono mescolati»), e nel dubbio non propone
niente: il verso prudente, «questo conto», mette da parte anche quello che
l'attività pagherà. Sistemarlo vuol dire una risposta per componente, e
`quotaAccantonamento` le tiene già separate — ma sono due domande invece di
una, ed è il motivo per cui non è stato fatto adesso.

### Il conto unico: i costi dell'attività mangiano il limite personale

*Misurato il 23 settembre 2026. È il problema del caso opposto.*

Se incassi, costi, F24 e vita stanno sullo stesso conto, la quota di
accantonamento è **giusta** — è il caso per cui il modulo è disegnato, ed è
quello che il flag `arrivaDallAttivita` sulla categoria «Fatture incassate»
prevede espressamente. Ma i costi dell'attività escono da quel conto e non c'è
modo di distinguerli: finiscono fra le spese fisse o fra le variabili, e nel
secondo caso gonfiano il «già speso» e fanno sembrare sforato un mese che non
lo è.

Misurato rifacendo la vetrina come conto unico, con le date d'incasso vere:
le entrate del mese vanno da **0 €** (gennaio: la fattura del 3 si incassa a
febbraio) a **15.814 €**, e il limite con loro da **−13.177 €** a **+5.869 €**.
Il secondo difetto è quello: su un conto solo gli incassi sono a strappi, e un
limite che li segue non è una cifra da seguire.

**Basterebbe un flag sulla categoria, speculare a «arriva dall'attività»?** Per
metà sì, e non nel modo in cui sembra.

*Sì* per i costi: serve un flag — chiamiamolo «spesa dell'attività» — e serve
che `riepilogoEffettivo` lo tenga fuori dal riepilogo personale, esattamente
come `arrivaDallAttivita` tiene fuori i prelievi che sono già negli incassi.
Senza, la stessa uscita comparirebbe due volte: come costo nel Cashflow
dell'attività e come spesa nel riepilogo.

*Ma non come esclusione.* La tentazione è trattarlo come
`pagataDallAccantonamento`, cioè toglierlo da tutti i gruppi del limite. Sarebbe
sbagliato: quel flag esclude perché quei soldi **erano già stati messi da
parte**, mentre un costo dell'attività non lo ha accantonato nessuno. Escluderlo
lascerebbe spendere lo stesso euro due volte. Il posto giusto è un **quinto
gruppo** accanto a fisse, risparmi e rate: sottratto una volta dal limite, e
non contato fra le spese variabili — così non inquina il «già speso» né i
«€ al giorno».

Il prezzo del cambiamento: `MovimentoPersonale` ha cinque voci e ne
servirebbe una sesta, e `schermata-patrimonio` calcola l'avanzo personale da
quelle cinque. Non è grosso, ma non è nemmeno un flag e basta.

*E non chiude l'altra metà.* Gli incassi a strappi restano: quel caso diventa
leggibile solo con un budget delle entrate che li spiani, ed è già quello che
`tabellaLimite` fa quando un budget c'è.

| Semplificazione | Coperta da un test? |
| --- | --- |
| **L'accantonamento fiscale è lo stesso ogni mese.** Verificato il 20 settembre 2026: il motore fiscale **non** espone un accantonamento che vari di mese in mese. L'unica cifra mensile che pubblica è `accantonamentoMensile`, cioè `fabbisognoDaAccantonare / 12` — la stessa che l'app mostra nella card. Quello che il motore sa per mese è un'altra cosa: `scadenzeAnno()`, cioè **quando il denaro esce**, che non è quanto metterne da parte quel mese. Derivare l'accantonamento dalle scadenze sarebbe ricalcolarlo dentro il modulo, che il brief esclude e per una buona ragione: due strade per quel numero vogliono dire dire a una persona che può spendere soldi che deve al fisco. Resta quindi costante, e la conseguenza è che nessun mese è «più caro» degli altri agli occhi del limite | sì, `limite.test.ts`: il modulo usa la cifra che riceve, qualunque sia, e non la ricalcola |
| **I pagamenti del fisco escono dal limite ma non dal saldo.** Le categorie con il flag «pagata dall'accantonamento» — F24, INPS, acconti, saldo — non entrano in nessuno dei quattro gruppi del limite: sono la destinazione di soldi già messi da parte, e contarle come spesa le conterebbe due volte. Il saldo del conto invece scende, perché quei soldi escono davvero. Il flag è dichiarato dall'utente sulla categoria: se se ne dimentica uno, il limite di giugno crolla e nessun controllo se ne accorge — è l'approssimazione che resta | sì, `limite.test.ts`: l'F24 di giugno, e il verso opposto senza il flag |
| **Il riporto si accumula**: il riporto di marzo è quel che resta a febbraio, che contiene già il riporto di gennaio. Un avanzo di tre mesi si somma tutto, e uno sforamento si trascina fino a fine anno | sì, `limite.test.ts` |
| **La media che sostituisce il budget mancante ignora la stagionalità**: chi fattura a gennaio e a luglio si vede attribuire la stessa entrata anche a dicembre. La cella si marca come stima, ma la stima resta piatta | sì, `limite.test.ts`: la media esce dai soli mesi con movimenti, e `stimate` la dichiara |
| **Il mese in corso prende il maggiore fra incassato e previsto**: il giorno 3 vale il previsto, il giorno 28 vale l'incassato se è più alto. Il limite quindi si muove durante il mese, e può scendere se il previsto era ottimista | sì, `limite.test.ts` |
| **L'abbinamento dei giroconti guarda solo importo, conti e tre giorni**: due spostamenti di pari importo fra gli stessi due conti nella stessa settimana possono accoppiarsi incrociati. Il saldo totale resta giusto — è la stessa cifra fra gli stessi conti — ma la data del singolo movimento no | sì, `giroconti.test.ts`: coppia sola, ordine deterministico, e il caso dei tre movimenti uguali |
| **Il saldo di un conto è affidabile solo dopo la data di riferimento**: prima di quella data la serie storica non dice niente, e infatti non disegna nulla. Non è un errore di calcolo, è il limite del dato | sì, `saldo.test.ts` |

**Quello che il modulo non fa, e non è un'approssimazione:** non dà consigli.
Dice «puoi spendere X» perché è una sottrazione, e non dice «dovresti
investire» perché non lo sa e non è autorizzato a dirlo.

### Quello che manca ancora, e quando

**Il tetto dato dal conto toglie il fisco non ancora versato.** ~~Da fare
alla fase 4~~ — **fatto il 21 settembre 2026**, con la schermata «Quanto posso
spendere». Quello che segue resta perché spiega la scelta, e perché una cosa
sola è cambiata rispetto a come l'avevamo detta.

Il numero che si toglie **non** è «quanto ho accantonato finora meno quanto ho
già versato», come previsto qui sotto: quello richiederebbe di osservare dai
movimenti quanto è davvero finito da parte, e il modulo lo saprà solo quando
avrà una categoria o un conto dedicati al fondo fiscale. Si toglie invece
**quello che resta da versare** — `quotaAccantonamento`, imposte, contributi e
IVA — che è la stessa cifra della card del cruscotto. È più prudente e non ha
bisogno di osservare niente: se quei soldi li hai messi da parte sono sul
conto e non sono tuoi; se non li hai messi da parte li devi lo stesso.

Resta da fare: distinguere il fondo fiscale davvero accantonato dal debito
maturato, quando i movimenti sapranno dirlo. Serve a chi tiene il fondo su un
conto separato e vuole vedere il suo conto corrente per quello che è.

Il controllo sul conto, come sta nel brief, confronta «resta da spendere» con
il saldo totale meno il cuscinetto e meno fisse, risparmi e rate ancora da
pagare nel mese. Manca un pezzo, ed è il più grosso: **i soldi già accantonati
per il fisco e non ancora versati sono ancora sul conto.** A settembre, con tre
trimestri di IVA messi da parte e il prossimo F24 a novembre, quel denaro si
vede nel saldo e non è disponibile.

Senza quella sottrazione il tetto dice una cifra più alta del vero proprio nei
mesi in cui il fondo è più pieno — cioè quelli in cui una persona è più
tentata di fidarsi del saldo. È lo stesso difetto del doppio conteggio delle
tasse, girato al contrario: là contavamo due volte un'uscita, qui contiamo una
volta di troppo una disponibilità.

Il numero da togliere è «quanto ho accantonato finora meno quanto ho già
versato». Il motore fiscale conosce il secondo termine (`giaVersato`) ma **non
il primo**: non sa quanto una persona abbia messo da parte davvero. Lo saprà il
modulo, quando i movimenti diranno quanto è finito nelle categorie di risparmio
del fisco o su un conto dedicato. È una dipendenza fra le due metà, e va
disegnata alla fase 4 invece di essere scoperta lì.

**~~Gli stessi euro sono disponibili in due posti.~~ Chiuso il 22 settembre
2026: il riepilogo mensile si deriva dal registro.** La voce resta perché
racconta com'è stato misurato e deciso, e perché le cinque regole valgono
ancora per chi le tocca.

Nel Cashflow c'è un riepilogo mensile — prelievi, altre entrate, altre uscite —
che si compila a mano e serve alla cassa dell'attività. Nel modulo c'è il
registro, una riga per movimento. Sono lo stesso denaro.

La misura, seguendo una sola fattura da 2.400 € incassata sul conto personale e
registrata anche nel modulo:

| Dove si guarda | Quanto dice |
| --- | --- |
| Liquidità dell'attività, nel bilancio dell'attività | 2.402 € |
| Saldo dei conti personali, nel modulo | 2.400 € |
| Entrate del mese, nel registro | 2.400 € |

**Nessun numero conta due volte oggi.** Il riepilogo mensile del Cashflow ha
`prelievi` a zero — nessuno l'ha compilato — e finché vale zero i due lati non
si sommano da nessuna parte. La liquidità dell'attività tiene quei 2.400 €
perché per il motore fiscale non sono mai usciti dalla cassa; il modulo li
tiene perché sul conto ci sono davvero. Sono gli stessi euro visti da due
inquadrature, e questa è una divergenza, non un doppio conteggio.

Il doppio conteggio vero comincia il giorno della derivazione. Se il riepilogo
mensile nascesse dal registro senza sapere che quell'entrata è un prelievo,
sommerebbe 2.402 + 2.400 per 2.400 € reali: la divergenza diventerebbe un
errore. Per questo `CategoriaPf` ha da oggi `arrivaDallAttivita`, acceso di
partenza su «Fatture incassate». **Per adesso il campo è dichiarativo: non
cambia nessun numero**, e lo dice anche la schermata delle categorie. Diventa
una regola insieme alla derivazione (regola 4 qui sotto). Si scrive adesso
perché tocca lo schema — versione 10, con la sua migrazione e i suoi test in
`src/lib/dati/migrazione-arriva-dall-attivita.test.ts` — e più tardi lo si fa,
più archivi ci sono da migrare.

**Com'è finita.** Il riepilogo mensile adesso si ricava dal registro —
`riepilogoEffettivo` in `src/lib/finanze/derivazione.ts`, innestato in un punto
solo, dentro `archivioDa` in `hooks.ts` — quindi Cashflow, bilancio
dell'attività e catena degli anni leggono `movimentiPersonali` come hanno
sempre fatto, e nei mesi con movimenti quelle righe sono calcolate. Il
doppione non c'è più: l'avviso che stava in cima al Cashflow è sparito con lui,
e al suo posto c'è la riga che dice **quali mesi arrivano dal registro**, con
le celle di quei mesi che non si scrivono più a mano.

**Sui due dataset non cambia un euro, ed è misurato**: vetrina e dimostrativo
hanno il registro vuoto, quindi non c'è niente da derivare — saldo di cassa,
liquidità netta, liquidità personale e netto sono identici prima e dopo. Su un
archivio con quattro mesi di registro, i prelievi dell'anno salgono di 350 €,
il saldo di cassa scende di altrettanto e il netto dell'attività sale di
1.010 €: la dimensione dello scarto dipende solo da quanto le due scritture
divergevano.

Le cinque regole, decise prima di scrivere il codice:

1. La derivazione vale **solo per i mesi che hanno movimenti registrati**. Un
   mese compilato a mano prima del modulo resta com'è: riscriverlo
   cancellerebbe un dato vero con un dato assente.
2. La riga deve **dire quale dei due sta leggendo**, mese per mese. Due fonti
   che si alternano senza dirlo sono peggio di due fonti separate.
3. Tocca `cashflow`, il bilancio dell'attività e la catena degli anni — cioè il
   motore che usano i clienti — quindi va con le sue migrazioni e i suoi test,
   e non insieme a una schermata nuova.
4. Un'entrata di una categoria con `arrivaDallAttivita` acceso è **anche**
   un'uscita di cassa dell'attività, non solo un'entrata personale. È il punto
   che trasforma il flag da dichiarazione in regola, ed è l'unico modo di
   derivare senza sommare due volte gli stessi euro. Le categorie che il flag
   non ce l'hanno restano fuori: indovinare quali entrate vengano dall'attività
   marcherebbe come prelievi del denaro che nessuno ha dichiarato tale, e lo
   farebbe in silenzio.
5. **Un anno chiuso non si deriva.** La chiusura è una dichiarazione, e un
   import non la riscrive. Misurato prima di decidere: un registro dentro il
   2025 chiuso della vetrina faceva scendere il saldo di cassa di quell'anno da
   10.851,18 € a 10.301,18 €, faceva comparire lo scostamento dalla chiusura, e
   **spostava il 2026 di 550 € senza che nessuno dei suoi mesi cambiasse** — un
   numero che si muove per una ragione che in quella schermata non si vede.
   Adesso quei movimenti entrano in archivio, si vedono, e non toccano il
   riepilogo: lo dicono l'esito dell'import («2 movimenti cadono nel 2025, che è
   chiuso») e il Cashflow di quell'anno, che aggiunge di quanto cambierebbero i
   prelievi riaprendolo.

   Il confronto si può fare **solo prima**: riaprire un anno cancella la
   chiusura, e con lei l'istantanea con cui confrontarsi, quindi lo scostamento
   «alla chiusura era X» dopo non esiste più. Per questo la cifra si mostra
   mentre l'anno è ancora chiuso — `seRiaprissi` in `derivazione.ts` — e non
   dopo.

**~~L'import legge il CSV, non l'Excel.~~ Chiuso il 22 settembre 2026.**

Il `.xlsx` si legge, e il lettore si carica **a richiesta**: è un pezzo di
programma a parte, 5,6 KB, che il browser scarica la prima volta che si sceglie
un file Excel. Misurato sul sito costruito: aprendo la schermata e caricando un
CSV quel pezzo non viene mai chiesto — 204 richieste senza — e compare alla
205ª, subito dopo la scelta del file.

Niente libreria: le due che si usano pesano 900 KB e 2,4 MB srotolate, e quella
più nota su npm è ferma a una versione con una falla proprio nel pezzo che
legge i file altrui — che è esattamente quello che si fa qui. Un `.xlsx` è uno
ZIP con dentro dell'XML, e quello che serve a un rendiconto si scrive in meno
righe di quante ne costi importare un parser generale: la stessa scelta già
fatta per il CSV.

**Quello che non legge lo dice, e non restituisce mezze righe**: i vecchi
`.xls` binari (con il consiglio di risalvarli), i file protetti da password,
gli ZIP in formato zip64 e le compressioni diverse da «nessuna» e «deflate».
Le date escono dal numero di serie di Excel con l'epoca del 30 dicembre 1899 —
quella che tiene conto del 29 febbraio 1900 che non è mai esistito — quindi i
seriali **prima del 1° marzo 1900** non si convertono: in un estratto conto non
esistono, e un test lo fissa insieme ai due seriali di controllo (45658 è il
1° gennaio 2025, 36526 il 1° gennaio 2000).

**~~Resta fuori la copertina sopra la tabella.~~ Chiusa il 22 settembre 2026,
e non era un caso di nicchia.** Il primo file vero provato — un estratto conto
di Trade Republic, foglio «Lista Operazione» — aveva sette righe di copertina
sopra la tabella: uscivano colonne chiamate «Colonna 1» e «Conto
1000/00065493», e tutte e 47 le righe venivano scartate per «data non
leggibile». Quasi tutte le banche scrivono qualcosa sopra la tabella: assumere
la prima riga vuol dire fallire sulla maggioranza dei file veri, e fallire in
un modo che sembra colpa del file.

La riga d'intestazione adesso si cerca, e non dal contenuto — «Data»,
«Importo» sono parole che cambiano da banca a banca — ma da quello che c'è
sotto: è la riga dopo la quale cominciano le righe con una data dentro.
`intestazione.ts`, tre regole in ordine: una riga che contiene già una data non
è un'intestazione (è un movimento); vince chi ha la frazione più alta di righe
con una data **nella finestra di dieci righe sotto** — sotto la prima riga
della copertina ci sono altre righe di copertina, sotto l'intestazione ci sono
solo dati; a parità vince chi ha più celle piene, e poi la più in alto.

Vale per il CSV come per l'Excel, si dichiara — «intestazione alla riga 9» — e
**si cambia a mano** con un menu che mostra le prime venticinque righe con
dentro quello che c'è scritto. I numeri di riga sono quelli del file: le righe
vuote sopra restano al loro posto per contare, e sotto l'intestazione si
buttano, perché diventerebbero altrettante righe scartate che errori non sono.

Tre cose che restano, e si vedono tutte nell'anteprima:

- **una riga di totale in fondo alla tabella** non ha una data, quindi finisce
  fra le scartate con «data non leggibile»: è un errore dichiarato su una riga
  che errore non è, e si toglie spuntandola;
- **una copertina più lunga di venticinque righe** non si cerca: si ripiega
  sulla prima riga, e la schermata scrive «non sono riuscito a riconoscerla»;
- il riconoscimento **si appoggia alle date che sappiamo leggere**: un foglio
  che scrive «12 gen 2026» non offre nessuna candidata, ripiega e lo dice.

**La descrizione che si legge nel registro non è quella che ha scritto la
banca.** Chiuso il 23 settembre 2026, su un estratto conto di Intesa Sanpaolo:
«Addebito Diretto Disposto A Favore Di ENEL ENERGIA SPA» si leggeva «Addebito
Diretto Disposto A Favo…», uguale su tre righe di fila, con il nome di chi
aveva preso i soldi oltre il troncamento.

Adesso le parole di formula si tolgono **dall'inizio, finché ce ne sono** — un
elenco di una trentina di parole invece che di frasi intere, perché le frasi
sono infinite e ricombinate — e resta la controparte. Il tipo di operazione non
si perde: sta nel tipo del movimento e nella categoria.

Tre cose che questa scelta si porta dietro, tutte volute:

- **la categoria si legge sul testo grezzo**, non sul ripulito: il dizionario
  conosce «bonifico da» e «rata», e catalogare sul testo accorciato manderebbe
  in «Non definito» righe che si riconoscevano;
- **l'impronta dei doppioni pure**: si calcola su quello che ha scritto la
  banca, non su quello che si legge — altrimenti lo stesso file ricaricato il
  mese dopo entrerebbe due volte, ed è proprio quello che l'impronta esiste per
  impedire. Vale anche per i movimenti importati prima di questa pulizia, che
  hanno l'impronta calcolata sulla descrizione lunga: combacia lo stesso;
- **una controparte che si chiama come una formula si salva intera**: da
  «Addebito diretto disposto a favore di BONIFICO SPA» resterebbe «SPA», che
  non identifica nessuno, quindi sotto le quattro lettere non si taglia e la
  riga resta lunga. È il verso giusto in cui sbagliare.

**Il dizionario delle parole è italiano, corto e di parte.** Riconosce le
catene e le parole che compaiono nei rendiconti italiani — «esselunga»,
«bolletta», «carburante» — e nient'altro. Quello che non riconosce finisce in
«Non definito», che è la scelta giusta: una categoria sbagliata ma plausibile
non la controlla nessuno, e il budget di fine mese è sbagliato in silenzio. Si
corregge in anteprima, e la correzione può diventare una regola — che da lì in
poi vale più del dizionario. Non c'è nessun modello e nessuna chiamata di rete:
i movimenti bancari non escono dal browser per essere catalogati.

**Le categorie di partenza non si seminavano da nessuna parte.** Trovato il
23 settembre 2026 sul secondo file vero: né creando un archivio nuovo, né
caricando un dataset, né importando un backup — l'unico modo era premere un
pulsante che compariva in tre schermate. Chi arrivava da un backup fatto prima
che il modulo esistesse, cioè chiunque usasse già l'app, si trovava il registro
senza categorie; e l'import di un rendiconto scriveva trentasette movimenti
**senza categoria**, che nel limite di spesa non entrano in nessun gruppo — né
fisse, né variabili, né risparmi, né rate. Il saldo del conto scendeva e il
limite non se ne accorgeva.

Adesso si seminano **aprendo il modulo**, che è il momento in cui qualcuno ha
chiesto di usarlo: non all'avvio dell'app, perché chi non apre mai le finanze
personali non deve trovarsi venti righe in archivio che non ha messo. E
l'import senza categorie è impedito in due punti — il pulsante spento con la
spiegazione, e l'azione che rifiuta di scrivere righe senza categoria, perché
la schermata non è l'ultimo posto in cui si può sbagliare.

Il numero delle categorie di partenza adesso si conta: il pulsante diceva «Usa
le diciannove categorie di partenza» mentre erano venti.

**Un giroconto nuovo di pari importo fra gli stessi conti entro tre giorni da
uno già in archivio viene segnalato come doppione.** È il prezzo del
riconoscimento per struttura, che serve a non raddoppiare i giroconti quando si
ricarica lo stesso rendiconto: in archivio la coppia unita lascia una riga
sola, con la descrizione dell'uscita, e la riga d'entrata non somiglia a niente
di scritto. La riga resta visibile e la spunta si rimette: un doppione
segnalato si corregge, uno scartato in silenzio no.

**«Liquidità del conto personale» e il saldo dei conti personali sono due cifre
per la stessa cosa.** Segnalato il 21 settembre 2026. **La derivazione non ha
chiuso questa**, e vale la pena dirlo perché sembrava che dovesse: la
derivazione ha tolto il doppio conteggio fra il riepilogo e il registro, non ha
unito i due modi di contare la liquidità personale.

Misurato il 22 settembre 2026 su un archivio con il registro pieno: il bilancio
dell'attività dice **2.085,00 €** e la schermata dei conti dice **4.000,00 €**.
Non è un errore di nessuno dei due: il bilancio parte dal saldo personale
iniziale delle impostazioni e somma i riepiloghi mese per mese; il modulo parte
dal saldo letto sull'estratto conto, con la sua data, e somma solo i movimenti
successivi. Due strade diverse per lo stesso numero danno lo stesso numero solo
se tutto è completo e coerente, e non lo è mai.

**Deciso il 22 settembre 2026: restano due, e la divergenza è per
costruzione.** Far leggere al bilancio il saldo ancorato sembrava la chiusura
ovvia, e non lo è: il bilancio è una fotografia **al 31 dicembre**, il saldo
ancorato è quello di oggi, e su un anno passato metterebbe dentro una
fotografia di dicembre una cifra di settembre. Due strade diverse per due
domande diverse — «quanto era rimasto a fine anno» e «quanto c'è adesso» — non
sono un errore da correggere.

Quello che mancava era la frase, e adesso c'è: sulla riga del bilancio si legge
che la cifra è al 31 dicembre e viene dai movimenti dell'anno, con il
collegamento a Conti e patrimonio per il saldo di oggi. **Quello che resta
aperto non è la divergenza, è il caso in cui le due si contraddicono per un
dato incompleto** — un saldo personale iniziale mai impostato, o mesi non
importati — e lì nessuna delle due sa di essere quella sbagliata.

Nel bilancio dell'attività la riga «Liquidità del conto personale» nasce dal
riepilogo mensile — saldo iniziale più prelievi e altre entrate, meno spese e
risparmio — mentre nel modulo ogni conto personale ha un saldo scritto e
ancorato, che i movimenti muovono. Chi compila tutti e due vede due numeri che
dovrebbero essere lo stesso numero e non lo sono, in due schermate che non si
nominano a vicenda. Fino alla derivazione restano due, ed è questa riga a
dirlo.

**Un budget scritto su un mese già passato non cambia il limite di quel
mese.** Un mese passato che ha movimenti si legge per quello che è successo —
`tabellaLimite` prende i numeri veri e ignora il previsto — quindi il budget
di marzo, scritto a settembre, serve al confronto «previsto contro speso» e
non alla cifra del limite. È la scelta giusta (un preventivo non riscrive un
consuntivo) ma non è quello che ci si aspetta da una casella che si può
ancora compilare, e la schermata non lo dice riga per riga.

**Due mete di risparmio sulla stessa fonte non hanno un avanzamento.** Se
«Vacanza» e «Fondo emergenza» misurano tutte e due il saldo del conto
deposito, quel saldo non è l'avanzamento di nessuna delle due: è il saldo di
un conto che ne alimenta due. La prima stesura lo mostrava intero sotto
ognuna, e sullo schermo si leggeva **«2.000,00 € di 900,00 € · 222% ·
raggiunta»** su una meta da 900 € mentre quei 2.000 dovevano bastare anche
per le altre.

Adesso una fonte condivisa non misura: niente barra, niente percentuale,
niente «raggiunta», e la riga dice quali altre mete leggono la stessa fonte —
`condivisa` e `altreSullaStessaFonte` in `src/lib/finanze/obiettivi.ts`, con
i loro test. Dividere il saldo fra le mete vorrebbe dire decidere noi quale
viene prima, e quella decisione non è nostra: chi vuole misurarle
separatamente apre due conti, o due categorie. Quelle mete finiscono anche
fuori dal fabbisogno mensile, che dichiara quante ne lascia fuori.

**Il campo data si scrive `gg/mm/aaaa`, e non è il campo data del browser.**
`<input type="date">` mostra il formato della **lingua dell'interfaccia del
browser**: non quella della pagina, non `lang`, non la `locale` del contesto.
Misurato il 22 settembre 2026: lo stesso campo in una pagina `lang="it"`,
aperto con Chromium avviato con `--lang=it-IT`, continua a mostrare
`mm/dd/yyyy`. Un italiano con Chrome in inglese scriverebbe il 3 aprile nella
casella del 4 marzo senza accorgersene, e sul lato fiscale lo scoprirebbe mesi
dopo: la fattura finisce nel trimestre sbagliato, e l'IVA di quel trimestre è
già stata versata.

**Dal 22 settembre 2026 nell'app non c'è più nessun `<input type="date">.**
Tutte le date si scrivono `gg/mm/aaaa` in `InputData`, che le legge con
`analizzaData` — accetta punti, trattini, anno a due cifre e forma ISO, e
rifiuta il 31 febbraio invece di trasformarlo nel 3 marzo. Sono la data di una
fattura, di un costo, le due di una nota di credito, quella di un movimento
personale, l'ancora di un conto, la data di un F24, la meta di risparmio e i
due estremi del periodo personalizzato.

Due dettagli che la sostituzione si porta dietro. Il primo: chi scrive in
archivio usa `onConferma` — Invio o uscita dal campo — e non l'avviso a ogni
battuta, perché digitando «01/01/2026» si passa da «01/01/20», che è un 2020
legittimo, e quella data finirebbe salvata per un istante. Il secondo: una
fattura o un costo **senza data non si salvano più**, e prima si poteva —
la casella si svuotava, il documento entrava con `dataEmissione: ""` e spariva
da ogni periodo, lasciando i ricavi più bassi del vero senza niente che lo
dicesse.

Resta il prezzo della scelta: **sul telefono non c'è più il calendario
nativo**, e la data si digita. Per una app dove si scrivono dieci date al mese
è un cambio che si sente, e va guardato al primo giro su un telefono vero.

**Il fabbisogno mensile delle mete si confronta con quello che stai mettendo
via, non con quello che potresti.** La schermata mette accanto «le mete
chiedono 861,54 € al mese» e «in settembre ne stai mettendo via 300»: è un
confronto fra una decisione e un fatto. Quanto *potresti* metterne via è
un'altra domanda — dipende dal limite del mese e da quanto sei disposto a
togliere alle variabili — e non si risponde con una sottrazione, quindi non
c'è.

**La fonte «categoria» conta da una data, e quella data è il giorno in cui la
meta è nata.** Serve a non regalare a una meta scritta stamattina i risparmi
di gennaio, che erano stati messi via per altro; il prezzo è che chi risparmia
da marzo e scrive la meta a settembre parte da zero. La data si vede accanto
alla fonte e si può cambiare — ma è una modifica da fare sapendo cosa si sta
facendo, non un campo da riempire distrattamente.

---

## Concordato preventivo biennale

Dal 27 ottobre 2026 l'app calcola il concordato preventivo (D.Lgs. 13/2024,
artt. 20 e 20-bis). Riguarda **solo il regime ordinario**: dal 2025 i
forfettari ne sono esclusi, e in forfettario la sezione non compare.

Quello che segue è l'elenco di ciò che il modello **non** fa.

**Le fonti normative non si sono potute aprire.** I riferimenti — D.Lgs.
13/2024, D.Lgs. 148/2026, L. 88/2026 art. 7-bis, circolare AdE 8/E/2026 —
arrivano dal brief di chi ha commissionato il lavoro, e da questo ambiente i
siti istituzionali sono irraggiungibili. Le costanti stanno tutte in un posto
solo (`REGOLE_CPB`, in `src/lib/fisco/cpb.ts`) con la fonte accanto a ciascuna,
e `cpb.test.ts` le fissa una per una: **fissarle non è confermarle**. Vanno
rilette prima di fidarsi dei numeri, ed è la prima cosa da fare se un utente
vero aderisce.

**IRAP: ignorata.** Il concordato propone anche un valore della produzione
netta ai fini IRAP, e l'app non lo chiede e non lo calcola. I freelance a cui
Flowlance si rivolge in genere non sono soggetti IRAP — dal 2022 non è dovuta
dalle persone fisiche esercenti arti e professioni — ma chi lo fosse non trova
qui quella parte del concordato. Vale anche fuori dal concordato: l'IRAP non
esiste nel modello, ed è scritto più in alto, alla voce «Imposte».

**Il «reddito dell'anno precedente rettificato» lo scrivi tu.** È il numero da
cui dipendono due cose grosse — la base dell'imposta sostitutiva e la
maggiorazione dell'acconto — e l'app **non lo calcola**: le rettifiche degli
artt. 15 e 16 (plusvalenze, minusvalenze, redditi da partecipazione e le altre
voci da neutralizzare) non sono modellate. Il campo prende quello che si
scrive, e quello che si scrive dovrebbe venire dalla proposta dell'Agenzia o
dal commercialista. Un numero inventato lì dentro sposta l'imposta sostitutiva
e la maggiorazione senza che niente lo segnali.

**Il reddito su cui si calcolano detrazioni e deduzioni è da verificare.** La
norma tiene il reddito **effettivo** rilevante «ai fini della spettanza di
deduzioni, detrazioni e benefici anche di natura non tributaria», e l'app fa
così: la detrazione dell'art. 13 TUIR si calcola sul reddito effettivo, non sul
concordato, mentre IRPEF e addizionali si calcolano sul concordato. È il
comportamento che l'app aveva prima del concordato, applicato al reddito che
non è cambiato — ma è anche il punto su cui le letture divergono, e un reddito
effettivo molto diverso dal concordato sposta la detrazione in modo visibile.
**Da verificare con il commercialista.**

**La facoltà di versare i contributi sul reddito effettivo non è modellata.**
L'app calcola i contributi INPS sul reddito concordato, come prevede la norma,
e quelli delle casse professionali private sul reddito effettivo — il
concordato è un patto con l'Agenzia, e il regolamento di una cassa non lo
conosce. Chi ha un reddito effettivo **più alto** del concordato può scegliere
di versare sul maggiore, per non perdere contribuzione: quella scelta qui non
c'è, e l'app mostrerà sempre il contributo calcolato sul concordato. **Da
verificare**, soprattutto da chi è vicino al minimale.

**Il reddito effettivo del confronto è una stima, e il metodo è semplice.**
Il reddito concordato è un numero **annuo**; quello che il prospetto calcola è
il progressivo da gennaio a oggi. Confrontarli direttamente dava uno
scostamento che a gennaio vale −99 % e a ottobre un altro, senza che niente
fosse cambiato: scostamento, avviso del 30 % ed «effetto del concordato» usano
quindi il reddito effettivo **dell'anno intero**, proiettato se l'anno è in
corso e consuntivo se è chiuso.

La proiezione è quella che l'app usa già nella Pianificazione: il ritmo dei
**mesi chiusi** steso su dodici. Tre cose che quel metodo non sa:

- **non conosce la stagionalità.** Chi incassa d'estate e a settembre guarda la
  card si vede proiettare un anno migliore del vero; chi fattura a dicembre, il
  contrario. È il limite di ogni media, ed è il motivo per cui la card scrive
  da dove viene il numero — «dal ritmo dei N mesi chiusi, steso su dodici» —
  invece di presentarlo come un fatto;
- **non sa che una partita IVA aperta a luglio lavora sei mesi su dodici.** I
  mesi chiusi sono quelli del calendario, non quelli di attività: per chi apre
  in corso d'anno la stima esce **bassa**. Sul concordato la direzione è la più
  prudente delle due — fa sembrare lo scostamento peggiore, non migliore — ma
  resta una stima storta, e va saputo;
- **il mese in corso non entra nel ritmo**, perché non è ancora un mese. Entra
  invece nel progressivo «a oggi», che la card mostra accanto. I due numeri
  quindi non si deducono l'uno dall'altro, ed è voluto.

Sotto i **tre mesi con dati** la proiezione non si considera attendibile:
l'avviso del 30 % resta spento e accanto all'effetto compare «stima poco
affidabile: pochi mesi di dati». Un mese con dati è un mese chiuso in cui è
successo qualcosa; i mesi vuoti restano nel denominatore del ritmo, perché uno
zero è un dato, ma non contano come mesi guardati. La regola vale anche su un
anno chiuso con pochi mesi dentro: lì il numero è un fatto e non una stima, ma
un avviso costruito su due mesi resta un avviso costruito su due mesi.

**I due lati dell'«effetto» sono tutti e due sull'anno intero, e sono stime.**
Con il concordato le imposte sono già annue; senza, si calcolano sul reddito
stimato. Da tutte e due le parti i contributi dedotti sono quelli di
**competenza** e non quelli già versati: il versato riguarda la cassa di
quest'anno, non quanto l'anno costa, e tenerne conto su un lato solo avrebbe
fatto sembrare il concordato più conveniente di quanto è. Per questo i due
importi della card **non coincidono** con il «Carico totale» del cruscotto, che
è progressivo: rispondono a domande diverse, e la card lo scrive.

**Cause di cessazione e di decadenza: solo segnalate, mai applicate.** Se il
reddito effettivo scende sotto il concordato di oltre il 30 %, il cruscotto lo
dice — «in presenza di circostanze eccezionali potrebbe esserci una causa di
cessazione» — e non cambia un solo numero. È voluto: la cessazione dipende da
circostanze che l'app non conosce (eventi straordinari, cessazione
dell'attività, operazioni straordinarie) e da una valutazione che non è sua.
Tutte le altre cause — decadenza per infedele dichiarazione, per debiti
tributari, per omessi versamenti — non esistono proprio nel modello.

**Un biennio che non copre l'anno non si applica.** Se il blocco dice
«2024-2025» e si sta guardando il 2026, per quell'anno un reddito concordato
non esiste: l'app torna al reddito effettivo e lo dice con un avviso. È la
scelta prudente fra le due possibili — l'alternativa sarebbe tassare un anno
su una cifra che non lo riguarda.

**La maggiorazione dell'acconto entra nell'accantonamento, non nel dovuto.**
Il 10 % della differenza fra concordato e anno precedente rettificato si versa
con la seconda rata del primo anno di adesione, e a saldo si scomputa come
ogni altro acconto: non è una tassa in più. L'app quindi **non** la somma al
dovuto dell'anno — lì sarebbe una doppia tassazione — ma la somma a quello che
va messo da parte, perché il 30 novembre quei soldi devono esserci. Chi
registra gli F24 se la vede coprire come si coprono gli acconti.

**Il confronto fra i due regimi ignora il concordato.** La schermata che
mette a fianco forfettario e ordinario calcola tutti e due gli scenari sul
reddito **effettivo**: è un confronto fra regimi, e il concordato in
forfettario non esiste. Chi ha aderito, quindi, vede lì un ordinario diverso da
quello del suo prospetto — più alto o più basso a seconda di dove sta il
concordato. Il numero del concordato sta nel cruscotto, nella card «Effetto del
concordato», che confronta le due cose giuste: con adesione e senza, a parità
di regime.

**Il metodo previsionale non c'è.** La maggiorazione si applica a chi calcola
l'acconto con il **metodo storico**, che è quello che l'app usa ovunque. Chi
calcola l'acconto in via previsionale segue un'altra strada, e l'app non la
modella: lo dice qui perché il numero mostrato, in quel caso, non è il suo.

---

## Cassa professionale configurabile

Chi è iscritto a una cassa privata — avvocati, ingegneri, architetti, psicologi,
geometri — non versa alla Gestione Separata. Flowlance calcola i suoi contributi
a partire da **sei numeri che scrive l'utente**: nome della cassa, aliquota e
minimo annuo del soggettivo, aliquota e minimo annuo dell'integrativo, quote
fisse annue. Non è il motore di nessuna cassa in particolare, e questa sezione
dice dove si ferma.

**Nessuno scaglione e nessun tetto di reddito.** L'aliquota del soggettivo è
**una e piatta** su tutto il reddito. Le casse vere non funzionano così: la
Forense ha un'aliquota ridotta oltre un tetto di reddito, Inarcassa ha un
massimale, altre hanno scaglioni. Su un reddito alto il contributo che l'app
calcola è quindi **più alto del dovuto**, perché applica l'aliquota piena anche
alla parte che la cassa agevola. È la direzione prudente, ma è uno scarto che
cresce col reddito.

**Nessuna riduzione per i primi anni o per i giovani.** Quasi tutte le casse
riducono il soggettivo e il minimo nei primi anni di iscrizione, o sotto una
certa età. L'app non le conosce e non le chiede: chi ne ha diritto scrive
l'aliquota e il minimo già ridotti nei Parametri, e li aggiorna quando scadono.
Nessun automatismo li fa scadere, ed è lo stesso difetto che l'app ha già
chiuso per l'imposta sostitutiva del forfettario — lì i cinque anni si contano
dalla data di apertura, qui non c'è una data da cui contare.

**Nessuna scadenza di versamento.** Rate, acconti e saldi cambiano da cassa a
cassa, e l'app non ne tiene l'elenco. Quindi: nessuna scadenza datata nello
scadenzario, nessun acconto contributivo calcolato, e una riga informativa senza
data che lo dice. Nella quota da mettere da parte i contributi della cassa
entrano **distribuiti in parti uguali sui mesi che restano** — la divisione più
prudente fra quelle possibili quando non si sa il giorno.

**Nessuna regola particolare di nessuna cassa.** Il contributo di maternità, i
contributi minimi modulari, le quote d'iscrizione, i supplementari volontari,
le regole dei pensionati che continuano a esercitare: non ci sono. Le quote
dovute comunque si scrivono nel campo «contributi fissi annui», che è un
importo e non una regola.

**I valori li scrive l'utente, e l'app non li verifica.** Non esiste un elenco
delle casse con le loro aliquote dentro Flowlance, e nemmeno una tabella da
tenere aggiornata ogni gennaio. L'app controlla solo che i numeri siano numeri
possibili — aliquote fra 0 % e 100 %, importi non negativi — e che ci siano:
senza l'aliquota del soggettivo i contributi **restano zero**, e tre punti lo
dicono (la scheda nei Parametri, il semaforo del cruscotto, il prospetto).
Prima di questo blocco l'app teneva una media del 15 % e la usava: un contributo
calcolato al centesimo su un'aliquota che non era di nessuno.

**Il trattamento IVA e fiscale dell'integrativo è da confermare col
commercialista.** L'app applica queste regole:

- l'integrativo si addebita in fattura **al posto** della rivalsa INPS del 4 %,
  e non passa dall'interruttore della rivalsa: con una cassa non è una scelta;
- **non è reddito**: non entra nei compensi, non conta per la soglia del
  forfettario, non subisce ritenuta d'acconto;
- in regime ordinario **concorre alla base imponibile IVA**: l'IVA si calcola su
  compensi più integrativo;
- entra nell'imponibile su cui si misura la soglia del bollo, come la rivalsa;
- si versa alla cassa per intero, e il prospetto lo tiene in una sezione sua
  perché non è un costo del professionista.

Sono le regole generali. Casi particolari — operazioni fuori campo IVA, reverse
charge, clienti esteri — non sono stati verificati su una fonte primaria, perché
dall'ambiente in cui questo codice è stato scritto nessun sito istituzionale è
raggiungibile.

**L'integrativo si conta per competenza, non per cassa.** L'obbligo nasce
dall'**emissione** della fattura, non dall'incasso: contarlo per cassa
dichiarerebbe meno del dovuto ogni volta che una fattura di dicembre viene
incassata a gennaio. È la lettura che sbaglia nella direzione meno costosa, ma
il regolamento di una cassa potrebbe dire diversamente.

**La differenza sul minimo dell'integrativo è un costo mostrato, non dedotto.**
Se le fatture dell'anno non arrivano al minimo, la differenza la mette il
professionista: l'app la mostra come costo in una riga sua, e **non** la deduce
dal reddito. Se sia deducibile è una delle cose da confermare col
commercialista; non dedurla è la scelta prudente.

**Con il concordato preventivo i contributi restano sul reddito effettivo.** Il
concordato è un patto con l'Agenzia delle Entrate, e il regolamento di una cassa
privata non lo conosce. Le imposte seguono il reddito concordato, i contributi
della cassa no — su tutto: soggettivo, minimo e quote fisse. Vale anche per il
minimo, che si confronta col contributo calcolato sull'effettivo.

**Il soggettivo e le quote fisse si deducono come i contributi INPS**: dal
reddito complessivo in ordinario, dal reddito forfettario in forfettario. È il
trattamento che l'app applicava già ai contributi della Separata, esteso senza
cambiarlo.

**Il minimo del soggettivo è un pavimento, non una franchigia.** Chi sta sotto
paga il minimo **per intero**, non la differenza. È la regola che quasi tutte le
casse applicano; una cassa che facesse diversamente andrebbe configurata con il
minimo a zero.

## La quota di accantonamento del mese

Dal 20 settembre 2026 `quotaAccantonamento` sostituisce il dodicesimo fisso:
quello che resta da accantonare si distribuisce sulle scadenze future, e
ciascuna quota si divide per i mesi che mancano a quella scadenza. Tre cose
che quel calcolo non sa, e vanno dette.

| Semplificazione | Coperta da un test? |
| --- | --- |
| **Per i mesi futuri non conosce le imposte sulle entrate non ancora incassate.** La quota nasce da `fabbisognoDaAccantonare`, che guarda quello che è già successo: le fatture che incasserai a novembre non hanno ancora prodotto il loro carico, quindi non sono in quel residuo. Il limite di spesa dei mesi futuri è perciò **ottimista** — dice che resta più di quanto resterà. Si corregge da sé man mano che si incassa, ma un mese guardato in anticipo promette più del vero | no, ed è una scelta: correggerlo vorrebbe dire stimare il carico su ricavi previsti, cioè ricalcolare le imposte dentro il modulo |
| **L'IVA è una seconda componente, e usa un metodo diverso.** Le imposte distribuiscono un **residuo** — `fabbisognoDaAccantonare`, già al netto dei versamenti — mentre l'IVA prende ogni scadenza e le sottrae quello che risulta versato, perché `calcolaIva` liquida i periodi e non sa niente di quello che è uscito. Il netto se lo fa `quotaIva`, leggendo i versamenti di tipo «iva» dall'archivio: un trimestre scaduto e non versato compare con la sua data, uno versato in anticipo non si chiede due volte. Resta una zona d'ombra, la stessa del motore: un versamento registrato **prima che esistesse il campo `annoImposta`** vale per l'anno della sua data, quindi un quarto trimestre dell'anno prima pagato a febbraio abbassa la quota di quest'anno | sì, `accantonamento.test.ts`: componenti separate, totale uguale alla somma, IVA zero in forfettario, il trimestre scoperto con la sua data, e il versamento in anticipo che copre il debito più vecchio per primo. L'attribuzione dei versamenti senza `annoImposta` **no**, ed è questa riga |
| **Senza i numeri dell'anno prima si ripiega sul residuo diviso i mesi che restano.** Gli acconti li calcola `scadenzeAnno` sui dati dell'anno precedente: al primo anno d'uso non ci sono, le due scadenze più grosse escono senza importo e il calendario non basta. Il ripiego è meno preciso — non sa *quando* scade — ma è sempre meglio del dodicesimo, e la card lo dichiara | sì, `accantonamento.test.ts`: il test fallisce se gli acconti escono senza importo, e un altro verifica che il ripiego scatti e si dica |

## Le regole del 2027, e cosa dentro è ancora un'ipotesi

Aggiornato il 23 dicembre 2026, con la Legge di Bilancio 2027 **non ancora
pubblicata in Gazzetta Ufficiale**. Tutto quello che segue è scritto perché il
2027 nell'app è, in parte, una previsione: e una previsione presentata come un
dato è il difetto che questo file esiste per evitare.

**L'interruttore `MANOVRA_2027_IN_VIGORE` è spento, e questo è il punto.** In
`src/lib/fisco/parametri/2027.ts` una sola costante decide se i numeri del 2027
sono quelli della legge vigente o quelli della manovra. È spento perché il testo
non è pubblicato: la Camera ha approvato il 22 dicembre, il Senato vota fra il
28 e il 30, e fino alla Gazzetta Ufficiale quello che si legge sui giornali non
è una norma. Con l'interruttore spento l'app applica **la legge che vale oggi**:
33 % fino a 50.000 €, limite del forfettario 85.000, uscita immediata 100.000.
`docs/AGGIORNAMENTO-2027.md` dice cosa fare il giorno in cui esce.

| Scelta prudente | Perché, e cosa succederebbe altrimenti | Coperta da un test? |
| --- | --- | --- |
| **I valori INPS 2027 sono stime: il 2026 rivalutato del 3,2 %.** Minimale 19.388, prima fascia 58.023, massimale 126.208, fissi artigiani 4.660,56, commercianti 4.753,62 | Le circolari INPS escono di solito nella prima metà di febbraio. Lasciare i valori del 2026 sarebbe peggio di una stima dichiarata: un massimale fermo al 2026 fa accantonare **meno** del dovuto a chi sta sopra. La stima arrotonda per eccesso, e ogni schermata che la mostra dice che è una stima | sì, `parametri/2027.test.ts`: i cinque valori al centesimo, e la Separata oltre il massimale a 32.902,43 € contro i 31.882,31 € del 2026 |
| **`provvisorio` resta `true` anche se la manovra viene pubblicata.** Solo le circolari INPS lo spengono | Sono due incertezze diverse e si chiudono in due momenti diversi. Finché i valori previdenziali sono stimati, l'export del prospetto resta bloccato e il simulatore pubblico resta sul 2026: un prospetto esportato con un massimale inventato è un documento che sembra definitivo | sì, `parametri/2027.test.ts`: `provvisorio` è `true` nei due stati dell'interruttore |
| **L'IVA sugli acquisti di un forfettario che applica l'IVA non è detraibile.** `IVA_ACQUISTI_DETRAIBILE_NEL_FORFETTARIO = false` in `src/lib/fisco/doppio-binario.ts` | La norma della manovra separa l'IVA dalle imposte, ma non dice se chi resta forfettario per le imposte possa detrarre l'IVA sugli acquisti. Le due letture sono entrambe difendibili; questa fa versare **di più**, cioè non promette un credito che potrebbe non esserci. È una costante sola, da cambiare in un punto quando l'Agenzia chiarisce, e la schermata IVA lo dice a chi si trova in quella posizione | sì, `doppio-binario.test.ts`: un costo con IVA di un forfettario con IVA dà percentuale detraibile zero |
| **La dicitura in fattura di chi applica l'IVA non c'è.** Per chi non la applica l'app propone un testo; per chi la applica dice che il testo è da chiarire | Non esiste una formula ufficiale per una fattura con IVA emessa da un forfettario: inventarla vorrebbe dire mettere in un documento fiscale una frase che nessuno ha scritto. La card lo dichiara e rimanda al commercialista | sì, `riferimenti.test.ts`: la dicitura verbatim per il 2027 e il 2026, e il caso «con IVA» che non propone niente |
| **Per il biennio 2027-2028 del concordato non c'è una data di adesione.** C'è il biennio fra quelli selezionabili, e il campo della data resta vuoto | Il termine per aderire lo fissa un provvedimento che non esiste ancora, e quella data decide se si applica il tetto dell'aliquota agevolata: una data plausibile in archivio diventa un'aliquota sbagliata | sì, `cpb-2027.test.ts`: il biennio c'è, `dataAdesione` è `null`, e il biennio non è fra quelli esenti dal tetto |
| **Le addizionali del 2027 non si spostano da sole a 55.000 €.** Restano come dichiarate, con l'avviso di ricontrollarle | Regioni e comuni rifanno i loro scaglioni per conto loro, e con la manovra avrebbero tempo fino al 15 febbraio 2027. Adeguarli d'ufficio vorrebbe dire scrivere al posto di un ente che non ha ancora deliberato | sì, `valori-di-legge.test.ts`: il riallineamento non tocca mai le addizionali, e ne emette l'avviso |
| **Il metodo previsionale dell'acconto resta fuori.** L'acconto 2027 si calcola sul 2026, con gli scaglioni del 2026 | È il metodo storico, ed è quello che l'app ha sempre usato. Chi vuole pagare meno perché prevede un 2027 più magro lo decide con il commercialista: l'app non può sapere se la previsione regge, e un acconto previsionale sbagliato si paga con una sanzione | sì, `regole-2027.test.ts`: l'acconto viene dall'imposta del 2026, con lo scaglione a 50.000 € |
