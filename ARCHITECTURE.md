# Renkei — Note tecniche e decisioni architetturali

## Stack

| Layer | Tecnologia |
|---|---|
| Linguaggio | TypeScript (strict) |
| Framework UI | SvelteKit 2 + Svelte 5 (runes) |
| Bundler | Vite |
| Deploy | `@sveltejs/adapter-static` (SPA fallback) → GitHub Pages |
| Persistenza locale | Dexie/IndexedDB |
| Seed dati | Script Node ESM (`scripts/sync-open-source-seed.mjs`) → `static/seed-n5n4.json` |
| PWA | Service Worker + Web App Manifest |
| Test | Vitest (moduli puri in `src/lib/core` e `src/lib/quiz`) |

La prima versione era vanilla DOM (UI imperativa via `innerHTML` in un unico `main.ts`). Il progetto è stato migrato a SvelteKit: la logica di dominio (SRS, quiz engine, furigana, i18n, DB) vive in moduli puri sotto `src/lib`, la UI nelle route Svelte. Lo stato globale reattivo è in `src/lib/stores.svelte.ts` (runes `$state`).

---

## Struttura del progetto

```
src/
  app.html              # Template HTML SvelteKit
  service-worker.ts     # Service worker (offline, registrato da SvelteKit)
  routes/
    +layout.svelte      # Shell app, nav, bootstrap DB/seed
    +page.svelte        # Home (obiettivi, riepilogo studio)
    quiz/+page.svelte   # Sessione quiz (timer, SRS, XP)
    detail/[id]/        # Dettaglio parola/kanji/grammatica
    courses/+page.svelte  # Import/gestione corsi
    stats/+page.svelte  # Statistiche
    settings/+page.svelte # Impostazioni
  lib/
    app.css             # Tutti gli stili
    stores.svelte.ts    # Stato globale reattivo (runes $state)
    components/
      FuriganaText.svelte
      DialogueViewer.svelte
    core/
      furigana.ts       # Parsing furigana[lettura] → HTML ruby
      i18n.ts           # Scelta testo localizzato it/en
      srs.ts            # Algoritmo SRS (stage 0-7, mastery points)
      tokenizer.ts      # Tokenizer giapponese: segmenti precalcolati per le frasi a catalogo, BudouX per il resto
      tts.ts            # Text-to-speech Web API
    db/
      schema.ts         # Definizioni Dexie e migrazioni
      import.ts         # Import/merge seed → IndexedDB
      course-import.ts  # Import dataset corso (.renkei-course.json)
      objectives.ts     # Obiettivi di studio
      queries.ts        # Query condivise
    quiz/
      engine.ts         # Generatori di domande per ogni modalità
      types.ts          # Tipi TypeScript delle domande
      distractorIndex.ts # Indice distrattori per multiple choice
    types/
      models.ts         # Tutti i modelli dati condivisi
scripts/
  sync-open-source-seed.mjs  # Pipeline di arricchimento seed dati
static/
  seed-n5n4.json        # Seed generato (NON modificare a mano)
  manifest.webmanifest  # PWA manifest
```

---

## Modello SRS

- **Stage 0–7**: 8 livelli di memorizzazione spaced-repetition.
- **Mastery points**: punti aggiuntivi accumulati al superamento corretto. Normalizzati a 0–100% con `normalizeMastery(stage, points)`.
- **Next review**: calcolato dalla funzione esponenziale in `core/srs.ts` (`applySrsReview`). Stage basso = ripasso presto. Stage 7 = ripasso mensile.
- **Wrong answer**: il stage scende di 1 e i mastery points vengono dimezzati.

---

## Modalità quiz (QuizMode)

| Modalità | Descrizione |
|---|---|
| `flashcard-production` | Vedi la scrittura giapponese → dici significato e lettura (autovalutazione) |
| `flashcard-recognition` | Vedi il significato italiano → scegli la scrittura giapponese |
| `flashcard-reading-recognition` | Vedi la lettura (hiragana) → scegli la scrittura kanji/kana corretta |
| `multiple-choice` | Vedi la scrittura → scegli il significato tra 4 opzioni |
| `sentence-ordering` | Riordina i token di una frase d'esempio grammaticale |
| `cloze` | Completa la frase grammaticale con il termine mancante |
| `reading-choice` | Scegli la lettura corretta di un kanji evidenziato in frase |

### Selezione modalità per le parole (`pickWordMode`)

La modalità viene scelta in base allo **SRS stage** e alla presenza di **kanji** nella parola:

- Stage 0–1: prevalentemente `flashcard-reading-recognition` e `flashcard-recognition`, poche `multiple-choice`.
- Stage 2–3: più `multiple-choice`, aumenta `flashcard-reading-recognition` per parole con kanji.
- Stage 4–7: compare `flashcard-production` (autovalutazione avanzata), continuano le altre.

> **Rationale**: le prime sessioni privilegiano il riconoscimento prima della produzione. La lettura→scrittura è sempre presente per parole con kanji perché è la skill più difficile e spesso trascurata.

---

## Generazione domande grammaticali

### Cloze (fill-in-the-blank)

**Problema risolto**: il generatore originale sceglieva un token casuale da oscurare e poteva produrre frasi completamente vuote (es. `よ` nella frase `おいしいよ！` diventava la frase intera, lasciando `___`).

**Soluzione** (`engine.ts` › `pickGrammarStructureTarget`):
1. Si cerca prima nella struttura grammaticale stessa (`grammar.struttura`, es. `〜よ` → `よ`) un token presente nella frase.
2. Solo se non si trova nulla, si ricade sul token casuale.
3. Guardia finale: se il risultato dopo l'oscuramento è solo `___`, la frase viene mostrata integra senza blank (fallback sicuro).

### Sentence ordering

**Problema risolto**: alcune strutture grammaticali sono etichette di forme verbali (`ます形`, `て形`, ecc.) e non frasi ordinabili. Generavano domande prive di senso.

**Soluzione** (`canCreateSentenceOrderingQuestion`): regex su struttura e frase; se match → skip, si usa cloze o reading-choice.

---

## Linking esempi grammaticali

### Problema

La funzione `buildGrammarLinkedWords` cercava token delle frasi d'esempio nelle parole del vocabolario per creare link contestuali (es. `犬と猫がいます。` → link a 犬, 猫, 居る). Il matching per sottostringa generava molti falsi positivi:

- `います` agganciava sia `居る` (corretto: ichidan, forma ます → `い+ます`) sia `要る` (sbagliato: godan, forma ます → `要り+ます`).
- Particelle singole come `と` agganciavano parole random che contenevano quel carattere.

### Soluzione

- **Verifica classe verbale** (`inferVerbClassJP`): prima di costruire le forme coniugate, si determina se il verbo è ichidan o godan.
  - Ichidan: stem = lettura senza `-る` → stem + `ます`.
  - Godan: mappatura suffisso finale (`う→い`, `く→き`, ecc.) → stem + `ます`.
- **Lista eccezioni godan-ru** (`GODAN_RU_EXCEPTIONS`): verbi che terminano in `-る` ma sono godan (es. `入る`, `走る`, `要る`). `居る` è deliberatamente escluso dalla lista (è ichidan, forma `います` corretta).
- **Risultato verificato**: `犬と猫がいます。` → link a `居る`, `犬`, `猫`. Niente `要る`.

---

### Frasi parallele 自動詞/他動詞 (25/07)

Per le 41 coppie transitive/intransitive collegate da `id_verbo_corrispondente`,
ogni verbo ha ricevuto UNA frase aggiuntiva scritta apposta in coppia con la
sua controparte (stessa scena, un lato spontaneo/自動詞 un lato con agente/
他動詞: 「風でまどが開きました」/「暑いので、まどを開けました」). Vive UNA
volta sola in `frasi_esempio` (seed + overrides, mai duplicata) e viene
riusata automaticamente in tre posti:
- **scheda della parola** (`/detail`): è già lì, nessun cambiamento di UI.
- **quiz vero**: la modalità `transitivity-pair` in `engine.ts` pesca da
  `frasi_esempio` cercando la forma coniugata — le nuove frasi entrano nel
  pool esistente senza altro codice.
- **🔀 Coppie difficili** (`/coppie`): se i due lati di una coppia sono
  partner reciproci veri (`wa.id_verbo_corrispondente === wb.id`, controllo
  esplicito — mai a caso), il reveal mostra l'ULTIMA frase di ciascuno
  (quella scritta apposta) via `db.words.get(id)` diretto per id (non
  `findWord` per scrittura: alcuni id hanno un disambiguatore, es.
  `開く-あく` vs `開く-ひらく`, e la ricerca per scrittura sarebbe ambigua).

`word-overrides.json`: 10 di questi verbi non avevano ancora un override
proprio (erano solo derivati dalla pipeline) — creata la voce con
`frasi_esempio` completo (esistenti + nuova), altrimenti il prossimo sync
le avrebbe perse (l'override sostituisce l'array per intero, non lo fonde).

### Fix voce distorta nei dialoghi a più personaggi (25/07)

`speakDialogue` (tts.ts, usata da choukai/ascolto/mani-libere) quando c'è
UNA sola voce giapponese disponibile differenzia i personaggi alzando il
pitch: era `1 + (speakerIndex % 2) * 0.35` (+35%), troppo aggressivo — uno
shift verso l'alto tende a suonare robotico/distorto sui motori TTS più
scarni (bug segnalato: «voce distorta» in Mani libere). Portato alla stessa
scala già collaudata in `voiceParams()` (max ±18%): ora alterna 1 / 0.88,
mai verso l'alto.

### Cinture: uscire da un gioco a metà ora accredita sempre qualcosa (25/07)

Audit completo (richiesto dall'utente) su TUTTI i 16 giochi con cintura
propria fuori da `/giochi`: il link «← Giochi» era ovunque un `<a href>`
semplice, senza handler — uscire a metà sessione (indietro o link) non
registrava MAI `recordGameResult`, solo a fine sessione naturale. Stesso
bug già fissato in `/giochi` (`quitInternal`) esteso qui con `leaveEarly()`
per tipo di gioco:
- **A round fissi** (avverbi, catena, contrazioni, coppie, dettato,
  di-la-data, iikae, keigo, comparazioni, leggi-a-voce, certezza): valuta
  sui round DAVVERO tentati finora (non sul totale previsto, mai raggiunto
  se si esce prima) — `attempted = <segnale risposta-data> ? idx+1 : idx`,
  poi stessa soglia pulita/impresa della fine naturale ma con `attempted`
  al posto di `rounds.length`. Il "segnale risposta data" varia per file:
  `picked`/`answered`/`outcome`/`roundOver()` (catena, due passi).
- **A serie infinita** (riordina, shadowing): nessuna "fine naturale" tranne
  il primo errore — si accredita la serie/`best` corrente al momento
  dell'uscita, stessa soglia di sempre.
- **choukai**: come sopra ma sulle domande (`qIdx`/`qPicked`).
- **Negoziazione/conversazione aperte** (appuntamento, relazioni): niente
  punteggio parziale pulito da valutare — si accredita solo la partita
  (`recordGameResult(id, false, false)`) sia dal link esterno sia dal
  bottone «← Esci» interno (`quit()`), che già esisteva ma non registrava.

### Imprese multiple da una serie lunghissima (25/07)

Idea dell'utente: una serie molto più lunga della soglia minima (12) dimostra
già più padronanza di una appena sufficiente — dovrebbe valere più di
un'impresa sola, MA senza scavalcare il senso dei dan alti (ripetibilità nel
tempo, non un exploit in una sessione). `epicStepsForStreak(streak)` in
`gameBelts.ts`: 0 sotto 12, poi 1 impresa a 12, +1 ogni 13 in più (12→1,
25→2, 38→3…), crescita continua mai a scalare. `recordGameResult` accetta
ora `epic: boolean | number` (booleano = comportamento di sempre, numero =
più imprese in un colpo). Usato SOLO dai due giochi a serie infinita
(riordina, shadowing) — gli altri hanno round fissi troppo corti perché la
casistica si presenti.

### Gioco dedicato «Transitivo o intransitivo?» (27/07)

`/transitivi` (beta): riusa `createTransitivityPairQuestion` del quiz
principale (`quiz/engine.ts`) — frase vera col buco al posto del verbo,
gemello della coppia sempre tra le scelte coniugato nella stessa forma,
indizio della particella が/を appena prima del buco — ma pesca SOLO tra le
parole con `id_verbo_corrispondente` invece che tra tutte le parole del
pool, per un allenamento mirato e ripetibile (a differenza del quiz SRS, qui
si può rigiocare a piacere). `createTransitivityPairQuestion` ora prova
TUTTE le frasi d'esempio della parola (non solo la prima): le frasi
parallele 自動詞/他動詞 curate apposta per la coppia sono spesso l'ultima,
e limitarsi alla prima escludeva molte coppie valide (copertura passata da
poche unità a 53 round su 35 delle 41 coppie curate — verificato in
`transitivi.test.ts` sul seed vero). `core/transitivi.ts` isola
`buildTransitiviPool`/`pickTransitiviRounds` (nessuna dipendenza da
SvelteKit, testabile in node puro). Round fissi (8), pulita = max 1 errore,
impresa = tutte giuste; cintura anche su uscita anticipata (`leaveEarly`).

## Traduzioni IT completate: 879 frasi (30/07)

L'audit del 29/07 (vedi `plans/2026-07-29-traduzioni-it-en-identiche.md`) aveva trovato 725
frasi-parola + 154 frasi-grammatica con `traduzione.it` identico a `traduzione.en` (inglese
mai tradotto). Tutte tradotte dal giapponese nella sessione del 30/07, in 9 lotti (script Python
usa-e-getta: dizionario testo→traduzione applicato solo dove `it === en`, scrive sia il seed sia
gli override corrispondenti). Ogni lotto verificato con `npx vitest run src/lib/data/
overrides.test.ts` — la copertura dei test si allarga automaticamente man mano che si aggiungono
override nuovi, e ha scoperto una decina di bug ulteriori pre-esistenti (mismatch parola/
esempio, forme numeriche in cifre invece che nel kanji del contatore testato, virgolette che
rompevano la punteggiatura, frasi segnaposto sulle liste di forme verbali). Dettaglio completo
nel report.

**Causa radice RISOLTA**: `sync-open-source-seed.mjs` aveva DUE punti che copiavano l'inglese
anche nel campo `it` come segnaposto (sembrava tradotto, non lo era) — `applyJmdictMetadata`
(~riga 987, frasi Tatoeba delle parole) e `normalizeGrammar` (~riga 1296-1323, `spiegazione` e
`frasi_esempio` della grammatica da jlpt-grammar-api). Entrambi ora mettono `it: ""` invece di
duplicare l'inglese: `pickLocalizedText()` (`core/i18n.ts`) fa comunque fallback su `en` se `it`
è vuoto (mai un buco in UI), ma ora le frasi ancora da tradurre sono DISTINGUIBILI (`it === ""`)
invece di sembrare già fatte. Non testato con un sync live (rete, non eseguito in questo
ambiente) — verificato per lettura e con `node --check` sulla sintassi.

## Giro di bug segnalati sull'ascolto/voce (30/07)

**Uscita anticipata: "pulita" gratis con un solo round tentato.** In 12 giochi, `leaveEarly()`
usava `score >= attempted - 1` per decidere la pulita — con `attempted=1` questo è `score >= 0`,
SEMPRE vero: uscire subito dopo il primo round (giusto O sbagliato) dava comunque la pulita.
Fix: due funzioni condivise in `gameBelts.ts`, `cleanOnEarlyExit(score, attempted)` e
`epicOnEarlyExit(score, attempted)`, che aggiungono un minimo di round tentati
(`MIN_ROUNDS_FOR_EARLY_EXIT_CREDIT = 3`, stesso numero della cintura gialla) prima di poter
accreditare qualunque cosa. Applicate a keigo, contrazioni, di-la-data, avverbi, iikae,
leggi-a-voce, catena, comparazioni, dettato, coppie, transitivi (formula standard) e
certezza/choukai (formule proprie, stesso minimo aggiunto a mano).

**Diff vocale "Ho sentito" non riconosce kana↔kanji della stessa parola.** Bug segnalato:
leggendo 時々 (ときどき) ad alta voce, il confronto marcava tutto sbagliato pur avendolo detto
giusto. Causa: `diffChars`/`normalizeSpeech` confrontano caratteri dopo normalizzazioni solo
numeriche (cifre, kanji-numero, katakana→hiragana) — non sanno che 時々 e ときどき sono la
STESSA parola, quindi un carattere per carattere tra kana e kanji non condivide nulla. Fix
riusabile: `readingOnlyNotation()` in `furigana.ts` (opposto di `stripFuriganaNotation`: tiene
la lettura al posto del kanji, stessa cura sul prefisso kana-prima-del-kanji già presente in
`renderFuriganaToHtml`); `HeardDiff.svelte` accetta ora un prop opzionale `annotatedText` (il
testo CON la notazione 漢字[よみ]) e aggiunge da solo la lettura come candidato in più al
confronto — centralizzato nel componente condiviso (usato in 17 pagine) invece che ricostruito
in ognuna. Applicato finora a `/leggi-a-voce` (il caso segnalato); altre pagine con testo
annotato disponibile da valutare.

**Dì la data: cintura/record mancanti, impresa troppo facile.** Non mostrava mai il record
(mancava `getHighscore`/`submitScore`, aggiunto). L'impresa (`score === rounds.length`) era
banale da ottenere: coi ritenti illimitati (l'audio non penalizza) bastava ritentare ogni round
finché non usciva giusto. Fix: nuovo stato `firstTryPerfect` (falso se un round richiede più di
un tentativo, o se si rivela la lettura) — l'impresa richiede ora tutto giusto E al primo colpo
su ogni round.

**罰禁止形 grammar-api-N4-12: virgolette di citazione mancanti.** Segnalato dall'utente: la
frase d'esempio del 「〜と書いてある」 (citazione) non aveva le virgolette 「」 attorno alla
parte citata («ここで泳ぐな」と書いてあります» invece di «ここで泳ぐな と 書いて あります» coi
soli spazi). Corretto in grammar-overrides.json; sistemata anche la prima frase d'esempio dello
stesso costrutto, che aveva una traduzione-segnaposto invece di una vera traduzione.

## Mani libere: il timer di silenzio si azzerava solo sui successi (30/07)

Bug segnalato: la sessione si fermava spesso con «Non sento risposte da un po'. Mi fermo.»
anche con l'utente attivo. Causa: `lastActivity` (il timestamp usato per il timeout di
inattività) veniva aggiornato SOLO quando un riconoscimento aveva successo (`alts.length > 0`),
mai quando l'app faceva una nuova domanda. Con uno speech-to-text che a volte non riconosce
nulla per un giro o due (normale, non vuol dire silenzio vero), il tempo trascorso dall'ULTIMO
SUCCESSO cresceva attraverso più round finché non superava la soglia — fermando la sessione
anche in mezzo a una conversazione attiva. Fix: `lastActivity` si azzera ora a ogni domanda
posta dall'app (inizio round + dopo ogni ripeti/lento/spiegami/pausa), coerente con "silenzio
dall'ultima domanda" invece che "dall'ultimo successo". Soglia alzata da 30s a 2 minuti
(richiesta utente). Allo scadere della soglia, ora **mette in pausa** (bottoni Riprendi/Ferma)
invece di terminare del tutto la sessione — si perdeva il progresso (idea utente: non fermarsi
mai senza che sia una scelta esplicita).

Il comando 「わかりません」 (aggiunto il 29/07) inizialmente ripeteva solo la domanda dopo la
spiegazione; ridefinito (30/07, idea utente): spiega (`quando`) E dà la risposta corretta
parlata, poi passa al round successivo — stesso schema del ramo finale "quasi, si dice" ma con
la spiegazione prima. Non è più un "ridimmelo", è un "non lo so, dimmelo tu e vai avanti".

## Mani libere: comando che si sovrappone alla risposta (29/07)

Bug segnalato dall'utente: in `/mani-libere`, quando la frase CORRETTA di un round contiene
letteralmente la parola-trigger di un comando (es. «すみません、もう一度お願いします。» contiene
もう一度, che è anche il trigger del comando "ripeti"), dirla faceva scattare il comando invece
di essere giudicata come risposta. La pagina già provava `judgeAnswer` PRIMA di
`classifyUtterance` (commento preesistente lo spiegava), ma se il match non era perfetto (frase
detta solo in parte) il residuo finiva comunque classificato come comando.

Fix in `handsFree.ts`: `classifyUtterance` accetta ora un secondo parametro opzionale
`expectedPhrase` (la frase corretta del round) — `filterOverlapping` toglie dalla lista dei
trigger di ogni comando quelli che sono contenuti nella frase attesa, PRIMA di cercare un match.
Così, per quel round specifico, quella parola non può più rubare la risposta (cade fino al ramo
finale «quasi, si dice: …», pedagogicamente corretto se hai detto solo un pezzo della frase);
gli altri comandi restano attivi normalmente.

**Nuovo comando 「わかりません」/「わからない」** (idea utente): spiega la frase corrente leggendo
il campo `quando` (registro/uso, già presente nei dati di `usefulPhrases.ts` ma non ancora
esposto in `/mani-libere`) prima di ripetere il prompt. Aggiunto `FraseRound.quando` (propagato da
`buildRounds`), `playPrompt` lo restituisce insieme a `corretta`/`varianti`.

## Corsi importati — note, risorse, esercizi collegati (28/07)

Il formato `.renkei-course.json` (`COURSE_FORMAT.md`, importer `src/lib/db/course-import.ts`)
esisteva già ma con due lacune: il campo `note` (markdown) di ogni lezione veniva salvato
(`db.course_lessons`) ma mai mostrato, e non c'era modo di allegare materiale extra
(immagini/documenti/link). Estensioni:

- **`risorse`** (nuovo campo opzionale per lezione, `CourseResourceInput[]` in
  `types/models.ts`): `{ tipo: "immagine"|"documento"|"link", url, titolo }`. `url` è o un link
  esterno assoluto (`https://...`, es. una risorsa già su Drive) o un percorso relativo a un file
  impacchettato sotto `static/corsi-assets/{corso.id}/...` — il base-path si risolve SOLO nella
  UI (`resourceHref` in `courses/+page.svelte`), mai salvato nel file corso (altrimenti si rompe
  tra dev/staging/prod, che hanno base-path diversi). Validato in `course-import.ts`
  (`ALLOWED_RESOURCE_TYPES`, rifiuta `javascript:`).
- **`src/lib/core/courseMarkdown.ts`** — markdown minimale scritto ad-hoc (niente nuova
  dipendenza npm, coerente con un progetto che ne ha solo 2): intestazioni, grassetto/corsivo,
  elenchi, tabelle, paragrafi. Tutto il testo è escapato PRIMA di applicare le trasformazioni —
  un file corso importato non è più fidato del resto dei dati, niente HTML arbitrario passa.
- **UI `/courses`**: la nota (renderizzata + immagini inline + chip per documenti/link) e il
  bottone «🎯 Esercitati su questa lezione» (attiva l'obiettivo della lezione se non lo è già e
  apre `/quiz`) sono SEMPRE visibili nella card della lezione — un primo giro le nascondeva
  dietro un toggle, ma così la lezione risultava poco browsable/accessibile (feedback utente).
  Nota onesta mostrata all'utente: i giochi in `/giochi` pescano da TUTTO il vocabolario del
  dispositivo (non solo "in studio"), quindi le parole di una lezione appena importata ci sono
  già senza doverla attivare — solo il quiz/SRS rispetta `study_enabled`.
- **Corso demo rimosso (28/07, stessa giornata)**: era stato creato un `corso-esempio.json` per
  mostrare il formato in azione, ma l'utente ha notato due limiti reali del riuso del catalogo
  aperto per un corso strutturato: (1) le parole aggiunte via corso non hanno lo stesso
  arricchimento relazionale delle parole curate del catalogo (sinonimi/contrari/omofoni, rete di
  distrattori) — sono più "spoglie"; (2) le frasi d'esempio del catalogo principale sono
  calibrate sul livello JLPT, non sulla sequenza didattica di un corso specifico — pescare il
  quiz da lì può usare grammatica/vocabolario non ancora visti nella lezione corrente, rompendo
  la progressione pedagogica. Conclusione: per un vero corso scolastico (Ramo C, vedi
  `~/.claude/plans/virtual-crunching-piglet.md`) le frasi d'esempio vanno scritte apposta per
  la sequenza del corso (come già fa `grammatica_nuova.frasi_esempio` nel formato corso), non
  ereditate dal catalogo generico — il motore di generazione domande resta riusabile, ma va
  alimentato con contenuto sequenziato per lezione, non con l'intero catalogo N5/N4.

## Seed pipeline (`scripts/sync-open-source-seed.mjs`)

Il seed viene rigenerato con `npm run sync:open-seed`. Le fasi principali:

1. **Download dati open source** (JMdict, kanjidic2, Tatoeba, ecc.)
2. **Filtro JLPT N5/N4**
3. **Inferenza tipo parola** (`inferWordType`): riduzione dell'uso di `その他` (altro). Le espressioni idiomatiche vengono identificate e assegnate al tipo `慣用表現[かんようひょうげん]`.
4. **Arricchimento verbi** (`enrichVerbMetadata`): classe (五段/一段/不規則) e transitività (自動詞/他動詞).
5. **Arricchimento aggettivi** (`enrichAdjectiveMetadata`): tipo い/な.
6. **Costruzione link grammaticali** (`buildGrammarLinkedWords`): matching frase→parole con verifica coniugazione.
7. **Numeri e contatori** (`classifyNumbersAndCounters`, `scripts/lib/numbers-counters.mjs`): ricategorizza i numerali come `数詞[すうし]`, i giorni/persone come `助数詞` legati al contatore (`日`/`人`), e azzera i sinonimi euristici fasulli (三日 non è sinonimo di 四日). Gira **dopo** `enrichWordRelations` così sovrascrive i sinonimi generati.
8. **Scrittura `seed-n5n4.json`**.

> **Non modificare `seed-n5n4.json` a mano**: viene sovrascritto ad ogni sync.
> Eccezione: `node scripts/fix-numbers-counters.mjs` riapplica al seed committato solo la ricategorizzazione numeri/contatori (stessa logica del pipeline, senza fetch di rete) — utile dopo aver toccato `counters-n5n4.json`.

**Grammatica curata a mano** (`scripts/data/grammar-extra-n5n4.json`, 26/07): l'API della
grammatica non copre tutto (mancavano 〜ばよかった, 〜てよかった, 〜てくれて、ありがとう,
お〜ください, お〜になる). Gli *overrides* non bastano: `applyGrammarOverrides` patcha solo voci
esistenti. Le voci curate si aggiungono qui e vengono create da `mergeCuratedGrammar`
(`scripts/lib/grammar-extra.mjs`), che gira **prima** degli overrides (così una voce curata resta
patchabile per id). Portano `source_name: "Renkei — curato"`: è il marcatore che fa sì che
`normalizeGrammar` le **preservi** ad ogni sync successivo invece di sovrascriverle con l'API.

**Il sync non perde più le curatele** (26/07). Prima le cancellava: 57 gruppi di frasi d'esempio,
più sinonimi/correlati dei verbi in -する, vivevano solo dentro il seed. Tre cause, tutte chiuse:

1. `mergeIdioms` / `mergeExtraWords` **sostituiscono in blocco** `frasi_esempio` con quelle del
   loro file curato: le frasi aggiunte solo al seed (via `apply-frasi2.mjs`) sparivano. Le 42 voci
   interessate sono rientrate in `idioms-n5n4.json` / `extra-words-n5n4.json`.
2. I verbi in -する nascono in `buildSuruVerbs`, che gira **dopo** `applyJmdictMetadata`: gli
   override scritti sul loro id (用意する, 拝見する…) non li raggiungevano mai. Ora `buildSuruVerbs`
   riceve `overrides` e li applica su entrambi i rami (verbo già esistente e verbo generato).
3. Voci malformate rigenerate ogni volta: «初め; 始め» ora è in `WORD_RENAMES`
   (`scripts/lib/word-splits.mjs`), 信号 in `SURU_VERB_EXCLUDE`.

Verifica di idempotenza fatta girando il sync due volte e confrontando col seed committato:
**zero perdite** su parole, kanji e grammatica. Guardia contro le ricadute in
`src/lib/data/curatela.test.ts`.

> Resta una scomodità: il sync scrive il seed **indentato** mentre il repo lo tiene **minificato**
> (una riga). Dopo un sync, ri-minificare prima di committare, altrimenti il diff è di ~118k righe.

**Relazione `Word.correlati?`** (17/07): parole legate ma **non interscambiabili** (妻↔奥さん,
兄↔弟, お宅↔家) — distinta dai sinonimi. Curata negli overrides (le "false sinonimie" della
famiglia umile/onorifico sono state spostate qui); mostrata nella scheda come card «Correlati»,
**mai** usata dai generatori di domande come fossero sinonimi.

---

## Numeri e contatori

### Categorizzazione nel catalogo
- **`数詞[すうし]`** (numerali): 一, 二, 三…, la serie nativa 一つ/二つ…, 百/千/万/億, ゼロ/零. Badge 🔟.
- **`助数詞[じょすうし]`** (contatori): i simboli-contatore (`counters-n5n4.json`, entità separate in `db.counters`) **e** le parole che sono istanze numero+contatore: date del mese (ついたち…はつか → contatore `日`), persone (一人/二人 → `人`). Badge 🔢.
- I sinonimi euristici tra elementi della stessa serie di conteggio sono **errati** e vengono azzerati (si tiene solo ゼロ↔零). Le date sono "riferite" al loro contatore via `id_contatore_suggerito`, non come sinonimi.
- Eccezioni note: 一月 (ひとつき, resta 名詞), 一番 (いちばん, resta 副詞 — uso ordinale).

### Catalogo contatori (`/contatori`)
Card per contatore con simbolo, lettura, note, **letture irregolari** e parole tipiche. Ogni card ha un link **Consolida** → `/consolida/counter:<id>`.

### Consolida contatori (`createCounterDrillQuestion`, `src/lib/core/counterGen.ts`)
Drill sulle letture numero+contatore. Due strategie:
- **Lista fissa**: per contatori con set chiuso di irregolari (本, 匹, 分…) i distrattori sono le *altre* letture irregolari dello stesso contatore + varianti di voicing (rendaku sbagliato).
- **Generazione randomizzata** (`GENERATED_COUNTERS` = 日, 時, 分, 円): la lettura viene generata al volo per un numero casuale, così ogni ripetizione è diversa:
  - **日** (giorni): 1-31 — native irregolari (1-10, 14, 20, 24), regolari +にち altrove.
  - **時** (ore): 1-12 — trappole よじ/しちじ/くじ.
  - **分** (minuti): 1-59 — rendaku ふん/ぷん.
  - **円** (yen): prezzi tipici — rendaku di 百/千 (300 さんびゃく, 800 はっぴゃく, 3000 さんぜん, 8000 はっせん).

`readNumber(n)` (0–99999) è il lettore di numerali riusabile (con rendaku di centinaia/migliaia); testato in `counterGen.test.ts`.

## Modello dei punteggi

Tre livelli distinti, per non rendere l'XP gonfiabile:
1. **XP globale + livello + streak** (`user_profile`): **solo** dalle sessioni di quiz (con timer). È il punteggio "ufficiale".
2. **Consolidamento per item** (`srs_progress`): il quiz lo fa avanzare pienamente (`applySrsReview`: stage + intervallo + mastery). Il **Consolida** applica invece `applyPracticeReview`, che muove **solo i `mastery_points`** (peso 30% in `normalizeMastery`), senza toccare stage né data di ripasso e **senza XP**. Così la pratica libera e ripetibile "conta" verso il consolidamento (visibile in Stats, contatori inclusi) ma non falsa gli intervalli SRS né l'XP.
3. **Highscore dei giochi** (`gameScores.ts` → localStorage): punteggio **a parte**, separato da XP e SRS. Un record per gioco/categoria.
4. **Cinture giochi** (`gameBelts.ts` → localStorage `renkei_game_belts`): contatori per gioco `{played, clean}` aggiornati da `recordGameResult(gameId, clean)` alla fine di ogni partita (route games ai loro finali; giochi in-page di /giochi in `registerResult` al gameOver, pulita = serie ≥5). Scala karate completa: bianca 1 partita, gialla 3 partite, poi arancione/verde/blu/viola/marrone/nera con 1/2/4/6/8/10 «pulite»; dan oltre la nera +1 ogni 5 fino a 十段 «Gran Maestro». «Pulita» = criterio per-gioco deciso inline alla chiamata (di norma max 1 errore; serie ≥5 per i giochi a serie; accordo/partita senza aiuti per appuntamento/relazioni). Sblocchi e banner X/30 contano chi ha almeno l'arancione (1 pulita; `conquered`), catalogo `BELT_GAMES`. Dan mostrato come kanji dorato ricamato sulla cintura (prop `dan` di BeltIcon). Cinture disegnate da `BeltIcon.svelte` (token `--belt-*` in app.css). Le cinture **non bloccano nulla**. Celebrazioni via `appState.beltToast`, mostrato dal layout.
5. **Sblocchi giochi** (`gameUnlocks.ts`): SOLO la filiera numeri/tempo; prerequisito soddisfatto con almeno la cintura arancione (1 pulita). Catena: Ore+Minuti → Che ore sono? → Ascolta l'ora; Giorni del mese → Ascolta la data; le due → Ascolta data e ora (`listen-appt`); Ascolta data e ora + Dì la data → Prendi appuntamento; Misto quando tutta la sezione è sbloccata. `unlockHint` scrive sulla card velata cosa manca; il gioco è SEMPRE giocabile (niente vero blocco). Easter egg «7 tap veloci» in `/giochi` (`tapLocked`, finestra 700ms): sul 7° tocco lascia partire quella singola partita ma NON sblocca stabilmente la card e NON fa guadagnare cintura per quella run (`beltlessRuns` Set in-memory per i giochi in-page; per la route `/appuntamento`, flag one-shot `sessionStorage['renkei_beltless_appuntamento']` letto e consumato in `confirm()`). «Ascolta la data/l'ora» = varianti del gioco appuntamento (`generateAppointment(part)`, part 'date'|'time'|'full').

### Giochi sui numeri (`/giochi`)
Tutti a serie (un errore azzera), record per gioco via `submitScore`/`getHighscore`. Sezioni: Numeri e tempo, Ascolta e agisci, Parla, Conversazione (include «Al konbini»), Grammatica e parole, Lettura. Il 🎲 Misto (`read-mix`) pesca un round a caso da TUTTA la sezione «Numeri e tempo» (letture + Scrivi il numero + i 3 ascolti data/ora): `mixSub` (`'read'|'listen'|'appt'`) dice quale UI mostrare al giro corrente mentre `game.kind` resta `'read'`/cat `'mix'` per l'intera sessione (punteggio e cintura restano su `read-mix`); `newMixRound()` delega a `newReadRound`/`newDictation`/`newAppt` nullando gli state degli altri due per evitare che un blocco `{:else if}` stale (question/dictation/appt non azzerati) mostri la UI sbagliata.

Reattività cinture/sblocchi: `beltProgress`/`isUnlocked` leggono localStorage, non uno `$state` — senza aggancio, badge 🔒 e chip cintura in `/giochi` restavano stale finché non capitava un re-render per altro motivo (bug segnalato: sembrava che un gioco bloccato avesse dato una cintura). Fix: `appState.beltProgressVersion` (incrementato a ogni `recordGameResult`), letto da `unlockedNow`/`conqueredCountNow` e dal primo `{@const}` dello snippet `beltChip` per forzare il ricalcolo.

Voce nei giochi a contatore (日/時/分/円, Che ore sono?): `writtenVariants()` NON accetta più la forma scritta del prompt (4日/4時/3分) come prova di pronuncia — il riconoscitore normalizza qualunque lettura, giusta o "regolare"-sbagliata (lo stesso distrattore apposta generato da `counterGen.ts`: よんにち invece di よっか, よんじ invece di よじ, ふん↔ぷん, senza rendaku), nella stessa forma scritta, quindi quel bypass validava anche letture sbagliate. Tenuto solo per «Conta gli oggetti» (`generateCountObjects`), dove i distrattori sono contatori diversi (本/個/杯…) e quindi testo diverso, nessuna ambiguità. `speakReadGame`/`speakGreetGame` catturano anche `qGen` prima di `await listenJapanese()` e lo confrontano dopo (come già fa `armAfterAudio` per il TTS): senza, un round cambiato mentre il microfono ascoltava valutava la risposta sul round sbagliato. `normalizeSpeech` (speech.ts) converte anche la forma ibrida cifra-araba+contatore-kana (`digitKanaUnitToWritten`, es. «6だい»→«6台»), oltre alla forma tutta-kana (`kanaNumeralsToWritten`, es. «ろくだい»→«6台»): senza, contatori come 台 (mancante da `KANA_UNIT`) risultavano sbagliati anche a pronuncia corretta perché il riconoscitore normalizza spesso solo il numero, lasciando il contatore in kana. `kanaNumeralsToWritten` NON converte più よんじ/ななじ/きゅうじ in cifra+時 (bug segnalato: ななじ accettato per 7時): erano gli stessi distrattori "lettura regolare" apposta di counterGen.ts, e la conversione li rendeva indistinguibili da よじ/しちじ/くじ nel confronto normalizzato — la vulnerabilità viveva nella normalizzazione condivisa, non solo nel bypass già tolto da `writtenVariants`. Stesso principio esteso, dopo un test SISTEMATICO richiesto dall'utente
(`speechCounters.test.ts`, non a campione — itera OGNI valore 1-31/1-12/1-59
usando i generatori veri di counterGen.ts): **分** (ふん/ぷん non sono
intercambiabili, `MINUTE_SUFFIX_BY_ONES` indicizzata per cifra delle unità
blocca la conversione quando il rendaku non è quello lessicalizzato giusto,
es. にじゅうよんふん per 24分 restava distinta da にじゅうよんぷん) e **日**
(`DAY_NATIVE_ONLY` blocca Xにち per i 13 giorni con lettura nativa esclusiva:
1-10/14/20/24 — il test ha anche scoperto che `NATIVE_DAYS` era disallineata
da `IRREGULAR_DAYS` di counterGen.ts, mancavano 14 e 24: aggiunte). Omofono `くじ`→`工事` (「lavori」, stessa lettura) aggiunto come variante sicura in `writtenVariants` (giochi/+page.svelte): non riapre il bug perché 工事 non è una lettura numerica alternativa di nessun'altra ora. `KANA_DIGIT`/`KANA_NUM_ATOM` mancavano le forme contratte con 促音 (っ) usate nei minuti — じゅっ/ろっ/はっ/いっ (10/6/8/1 prima di ふん/ぷん, es. さんじゅうろっぷん=36分, はっぷん=8分): senza, queste letture correttamente pronunciate restavano testo kana non convertito e non convergevano mai con la cifra scritta che il riconoscitore normalmente produce.

**Leggi come si pronuncia** (scelta multipla):
- **日/時/分/円** — `generateReading`.
- **Che ore sono?** — `generateClockReading` (orario 時+分 combinato, es. 4:30 → よじさんじゅっぷん).
- **Conta gli oggetti** — `generateCountObjects(counters)` (in `engine.ts`): N emoji a schermo → lettura numero+contatore giusta; distrattori con lo stesso numero ma contatore sbagliato (さんびき/さんぼん/さんまい). Usa `readCounterN` (irregolare dal catalogo o concatenazione regolare).
- **Misto**.

**Ascolta e agisci** (TTS + azione):
- **Scrivi il numero** — `generateNumberDictation`: il TTS legge un numero, l'utente digita le cifre.
- **Alla cassa** — `generateShopPrice` + `YEN_DENOMINATIONS`: il commesso annuncia il totale (frase variata tra 2-3 tipi), l'utente compone l'importo esatto con banconote/monete; alla fine il commesso risponde (ちょうど… / すみません…).
- **Appuntamento** — `generateAppointment`: il TTS legge data + ora (「3月9日の4時半」), l'utente inserisce mese/giorno/ora/minuti (半 = 30).
- **Lista della spesa** (お使い) — `generateShoppingList` (`shopItems.ts`): **fase 1** l'interlocutore detta la lista e la lista **non è mostrata** (va ricordata); riempi il carrello cliccando le emoji (tocca = +1, click destro/lungo = −1) e a ogni tap **senti la quantità** (ひとつ、ふたつ…, voce utente). **Fase 2** (Ho finito): compare la lista, tu riepiloghi a voce (「じゃあ、りんごを…ですね？」) e l'interlocutore conferma/corregge, con errori evidenziati e complimenti occasionali.

**Conversazione:**
- **Saluti e convenevoli** (挨拶) — `generateGreeting` (`greetings.ts`): dato uno stimolo (una frase a cui rispondere, con audio, o una situazione in italiano) scegli la formula idiomatica giusta (いってきます→いってらっしゃい, ただいま→おかえり, いただきます…). Quiz a parte; l'avventura konbini ci si appoggerà per il saluto.

**Al konbini:**
- **Ordina al konbini** (kind `order`) — genera una lista (icone+quantità come riferimento) e, prodotto per prodotto, chiede di comporre la richiesta scegliendo il **numero+contatore** giusto (opzioni a volte in kanji «二個», a volte in lettura «にこ»); distrattori con contatore o quantità sbagliati. Completata la lista, legge la frase d'ordine intera. Riusa `readCounterN` e `shopItems`. Mattone per l'avventura konbini.

**Voce (TTS)** — impostazione `voce_utente` (maschile/femminile) in Settings; `voices.ts` `voiceParams(gender)` sceglie una voce giapponese per genere (euristica sul nome; femminile = voce di default naturale, maschile abbassato di pitch se non c'è una voce maschile). Nella pagina: `speakUser(text)` (tua voce) e `speakGender(text, gender)`. La **kanojo** (chi manda a fare la spesa) ha voce femminile fissa; il commesso ha voce del sesso opposto alla tua. *Futuro:* più personaggi (kanojo/shachou/…) con registri e voci diversi, e risposta al livello opportuno.

**Catalogo prodotti** (`src/lib/core/shopItems.ts`): ~24 voci `emoji · scrittura · lettura · it · reparto/repartoJp · prezzo · counterId`. È il mattone riusabile per i giochi situazionali; le quantità si leggono con `readCounterN(counter, n)` (serve che il contatore abbia letture numerate, es. つ → `ひとつ (1)…`).

**Timer** (opzionale, toggle in home): countdown per la risposta che, se scade, azzera la serie. Nei giochi d'ascolto parte **dopo** l'audio (`speakSentenceJapaneseAsync` → Promise su `onend`), coordinato con un `qGen` per non armare timer di domande superate.

Base tecnica riusabile in `counterGen.ts`: `readNumber`, `dayReading/hourReading/minuteReading/monthReading/yenReading/clockReading`; `readCounterN` in `counterReadings.ts`; catalogo prodotti in `shopItems.ts`.

Idee future che spremono lo stesso catalogo: **trova il prodotto** (find-it), **trova il reparto**, **cassa col resto** (おつり).

### Avventura al konbini — `/kaimono` (assemblata)
Route dedicata con macchina a **scene** (`intro → depart → call? → order → pay → return → done`), riusa `shopItems`/`readCounterN`/voci/denominazioni:
1. **intro**: la kanojo (voce femminile) detta la lista (visibile come riferimento).
2. **depart**: scegli il saluto d'uscita (いってきます) → risposta いってらっしゃい.
3. **call** (~55%): telefonata a sorpresa che aggiunge/toglie/cambia un prodotto, **senza conferma** (non ripetibile); la lista finale è aggiornata.
4. **order**: prodotto per prodotto, componi numero+contatore (kanji o lettura); gli errori si accumulano.
5. **pay**: il commesso (voce opposta) annuncia il totale, paghi **esatto** con le banconote (riprovi se sbagli).
6. **return**: ただいま → la kanojo verifica ("tutto giusto?" in base agli errori) → riepilogo finale.
Non è a serie/highscore: è una "missione" con conteggio errori. *Idee:* modalità memoria pura (icone non aggiornate dalla telefonata), pagamento col resto.

### Idea aperta: copione con collegamenti al ripasso
Il copione finale delle avventure (log `dialog`) dovrebbe rendere **parole/frasi cliccabili** → apri al volo il ripasso (dettaglio parola `/detail`, forma grammaticale `/forme`, contatore `/contatori`). È il punto di forza dell'app: "se non so qualcosa lo ripasso subito". Da elaborare: tokenizzare le battute (BudouX già presente), matchare i token contro il seed (parole/kanji/grammatica) — riusando la logica di `buildGrammarLinkedWords`/distractor index — e rendere link solo i match sicuri. Aprire in overlay/nuova scheda per non perdere il punto dell'avventura. Vale per tutte le avventure e potenzialmente per gli esempi ovunque.

### Avventura al ristorante — `/ristorante`
Route a scene (`pick → seats → menu → order → pay → done`). Dati in `restaurants.ts` (2 ristoranti, menu di piatti con prezzo+contatore; struttura pronta per menu più complessi). Flusso: scegli il locale → いらっしゃいませ, 何名様 (scegli lettura persone) → menu con stepper +/− → per ogni piatto componi numero+contatore (kanji/lettura) → il cameriere annuncia おあいそ, paghi esatto → ごちそうさま. Le avventure sono elencate in `/avventure`.

### Roadmap storica (micro-giochi) — riferimento
Costruiti e deployati **un pezzo per volta**, riusando i micro-giochi esistenti:
1. **Lista della spesa** (お使い) — *fatto*.
2. **Saluto in partenza**: scegli la frase idiomatica giusta (いってきます) e senti la risposta (いってらっしゃい).
3. **Chiamata a sorpresa** (mentre vai): l'interlocutore aggiunge o toglie un prodotto — **niente conferma**, va ricordato al volo.
4. **Al konbini — ordina**: chiedi al commesso componendo nella frase i numeri+contatori giusti (presentati a volte in kanji, a volte in lettura), con le icone della lista come riferimento; alla fine senti la frase completa.
5. **Paga** (riusa la cassa, poi con resto/おつり).
6. **Rientro**: ただいま → l'interlocutore conta le cose e verifica se hai preso giusto (tenendo conto della chiamata).

Regole UX condivise: nei giochi d'ascolto la soluzione **non si mostra prima** (si ascolta e basta); il timer parte dopo l'audio; l'interlocutore ha voce del sesso opposto a `voce_utente`.

---

## UI: sezione dettaglio parola

### Badge grammaticali

Nel pannello dettaglio di ogni parola appaiono badge colorati in alto a destra:

| Badge | Colore | Quando compare |
|---|---|---|
| Livello JLPT | vari | sempre |
| Tipo (名詞, 動詞, …) | blu scuro | sempre |
| Classe verbo (五段/一段/不規則) | viola | solo per verbi |
| Transitività (自動詞/他動詞) | verde-acqua | solo per verbi |
| Tipo aggettivo (い/な) | rosso-rosa | solo per aggettivi |

Hovering/tap su ogni badge mostra un tooltip con spiegazione in italiano.

### Sezione Memoria

Sostituisce la stringa piatta `Consolidamento X% • SRS Y/7 • Prossimo ripasso Z`.
Due progress bar colorate:
- **Consolidamento** (0–100%): colore variabile per soglia (rosso/giallo/verde).
- **SRS stage** (0–7, normalizzato a 0–100%).

### Sezioni condizionali

- **Letture alternative**: non mostrata se vuota.
- **Pitch accent**: non mostrato se il campo è vuoto o assente (dato raro nel seed N5/N4).

---

## Sessioni di studio

- Durata configurabile (default 5 min).
- Countdown in sovrimpressione nella barra quiz.
- Alla fine della sessione: schermata riepilogo con statistiche e lista errori.
- Gli errori sono cliccabili → pannello dettaglio con pulsante "Torna al riepilogo".
- Il timer può essere configurato per non fermarsi nella vista dettaglio.

---

## Comandi di sviluppo

```bash
npm run dev          # Avvia dev server Vite
npm run check        # Type-check TypeScript (senza build)
npm run build        # Build produzione
npm run sync:open-seed  # Rigenera public/seed-n5n4.json
npm run release      # Build + deploy (se configurato)
```

---

## Proposte in discussione (2026-07-03)

> Sezione di lavoro: raccoglie le proposte da discutere prima dell'implementazione.
> Contesto: l'app gira su GitHub Pages (hosting statico, nessun backend).

### 1. Transitività e classe verbale: da euristiche hardcoded a dati — ✅ IMPLEMENTATO (2026-07-04)

> Implementato in `scripts/lib/jmdict.mjs` + `applyJmdictMetadata` nel sync.
> JMdict (variante jmdict-examples-eng) è la fonte autoritativa per tipo,
> classe verbale, transitività e tipo aggettivo; le euristiche restano solo
> come fallback per le ~30 parole non trovate. Override manuali in
> `scripts/data/word-overrides.json`. Validazione: `npm run validate:seed`
> (report in `scripts/validation-report.json`). Bonus: 1260 parole hanno ora
> frasi d'esempio Tatoeba (`frasi_esempio`), mostrate nel dettaglio.
> Il testo originale della proposta segue per riferimento storico.

**Problema.** Oggi `scripts/sync-open-source-seed.mjs` determina 自動詞/他動詞 e la classe verbale con dati e regole cablate nel codice:

- `TRANSITIVE_INTRANSITIVE_PAIRS`: ~18 coppie scritte a mano.
- `GODAN_RU_EXCEPTIONS`: lista manuale di verbi godan in -る.
- Regex sui **significati inglesi** ("to become…" → 自動詞) e sui **suffissi kana** (`-す` → 自動詞, che è spesso sbagliato: 話す e 消す sono transitivi).

Le euristiche producono errori sistematici e ogni correzione richiede di toccare il codice.

**Proposta.** Usare **JMdict** come fonte autoritativa, come già avviene per gli altri dati:

- JMdict tagga ogni senso con `vt`/`vi` (transitività) e con la classe verbale (`v1` = ichidan, `v5u/v5k/…` = godan, `vs` = suru, `vk` = kuru). Il progetto [scriptin/jmdict-simplified](https://github.com/scriptin/jmdict-simplified) pubblica release JSON pronte all'uso (licenza CC BY-SA 4.0, serve attribuzione EDRDG in OPEN_SOURCE_DATA.md).
- La pipeline scarica il file una volta, costruisce un indice `scrittura+lettura → {classe, transitività}` e lo usa in `enrichVerbMetadata`. Le liste `GODAN_RU_EXCEPTIONS`, `TRANSITIVE_INTRANSITIVE_PAIRS` e tutte le regex euristiche **vengono eliminate**.
- Resta un piccolo file dati `scripts/data/verb-overrides.json` per i casi residui (voci ambigue o assenti da JMdict), così le eccezioni sono dati versionati e non codice.

### 2. Correzione degli errori: editing in-app + rientro facile nel seed — PROPOSTA DA DISCUTERE (rivista 2026-07-04)

**Direzione scelta** (2026-07-04): niente segnalazioni via GitHub Issues; si vuole
**correggere direttamente dall'app** e avere un modo semplice per **riportare le
correzioni nell'app pubblicata** (rigenerando il seed). Versione di sviluppo:
il ciclo può assumere che l'utente sia anche lo sviluppatore.

**Proposta di design** (da discutere prima di implementare):

1. **Pulsante "✏️ Correggi" nel pannello dettaglio** — apre un form con i campi
   correggibili della voce (tipo, classe verbale, transitività, tipo aggettivo,
   lettura, significati, frasi d'esempio). Il salvataggio produce una **patch**,
   non una copia della voce: `{ id, campi_patch, motivo?, creato_il }`.
2. **Tabella Dexie `user_corrections`** — le patch si applicano subito alla voce
   locale (effetto immediato nei quiz) e vengono **ri-applicate dopo ogni
   re-import del seed**, così una nuova versione dell'app non cancella le
   correzioni locali.
3. **Formato unico con gli override della pipeline** — "Esporta correzioni"
   (in Impostazioni) genera un JSON nello **stesso formato di
   `scripts/data/word-overrides.json`**: per aggiornare l'app basta copiare il
   file nel repo e rigenerare (`npm run sync:open-seed` → `npm run release`).
   Un formato solo, zero backend, correzioni versionate nel diff del repo.
4. (futuro, opzionale) automazione del passo 3: bottone che apre una PR
   precompilata o script che fa merge del file esportato.

**Punti aperti da discutere**: quali campi sono editabili; conflitti
JMdict vs correzione (proposta: l'override vince sempre, già così in pipeline);
UI modale vs pagina dedicata; se le patch valgono anche per kanji/grammatica
oltre che per le parole.

### 3. Cataloghi grammaticali dei corsi famosi (Genki, ecc.) come riferimento — ✅ APPROVATA (2026-07-04), da pianificare

**Idea.** Esistono cataloghi online che mappano i punti grammaticali per libro/lezione. Usarli come riferimento per: (a) validare/correggere la grammatica del seed, (b) generare file `.renkei-course.json` per i corsi famosi, riusando l'infrastruttura corsi già esistente.

Candidati da valutare (licenze da verificare voce per voce):

| Fonte | Cosa offre | Licenza |
|---|---|---|
| [sethclydesdale/genki-study-resources](https://github.com/sethclydesdale/genki-study-resources) | Esercizi e indice grammatica per lezione di Genki I/II | Open source (verificare) |
| Tanos (tanos.co.uk) | Liste grammatica/vocaboli/kanji per livello JLPT | Gratuito con attribuzione |
| Tae Kim's Guide | Grammatica organizzata per argomento con esempi | CC BY-NC-SA (no uso commerciale) |
| Indici community del Dictionary of Japanese Grammar | Mappatura punto grammaticale → riferimento DoJG | Solo indici (il contenuto è copyright) |
| Bunpro (elenco pubblico punti grammaticali) | Mappa grammatica → lezione di Genki/Minna no Nihongo/Tobira | Contenuto proprietario: usabile solo come riferimento di *ordinamento*, non di contenuto |

**Percorso pragmatico**: non copiare contenuti, ma usare i cataloghi come **spina dorsale di ordinamento** (quale punto grammaticale in quale lezione). Il contenuto (spiegazioni, esempi) viene generato come già previsto da COURSE_FORMAT.md ("formato progettato per essere generato da un'IA a partire da materiale sorgente") e agganciato alla grammatica del seed tramite id. Un file corso "Genki I" diventerebbe quindi: ordinamento dal catalogo + spiegazioni generate + link alle voci seed esistenti.

---

## Da vedere insieme (segnalazioni del 2026-07-03 — stato al 2026-07-04)

1. ✅ **捨てる classificato come aggettivo** — risolto con JMdict come fonte
   (ora 動詞/一段/他動詞). La verifica di massa esiste: `npm run validate:seed`
   → 0 discrepanze residue, 30 parole non trovate in JMdict elencate nel report.
2. ✅ **Badge/label cliccabili → spiegazione della forma** — i badge linkano
   alle schede della nuova pagina `/forme` (ancora per categoria).
3. ✅ **Regole d'uso legate alla categoria** (な dopo l'aggettivo, の tra nomi,
   を/が nelle coppie transitivo/intransitivo) — integrate nelle schede di
   `/forme` (`src/lib/data/grammarForms.ts`) con esempi e link incrociati.
4. 🔄 **Navigabilità totale** — avanzata: badge → schede forme, "vedi anche" tra
   forme, errori del riepilogo → dettaglio, frasi d'esempio con TTS. Restano da
   collegare: token delle frasi d'esempio → dettaglio parola, categorie
   grammaticali del seed → schede forme.

---

## In coda (2026-07-05)

1. **Icone aggettivi い/な** — sostituire 🔴/🧩 nei badge con i kana い e な
   stilizzati via CSS (cerchietto colorato, stile emoticon), così l'icona È la
   desinenza da ricordare.
2. **Coniugazioni complete nel drill** — oggi il drill testa 4 forme (ます/ない/
   た/て per i verbi; negativo/passato/passato neg./avverbiale per gli
   aggettivi). Vanno coperte **tutte** le forme: volitiva, potenziale,
   condizionale (ば/たら), imperativa, passiva, causativa, たい, ecc.
   Nelle **Impostazioni** una checklist "forme che conosco": quelle non
   ancora studiate vengono escluse dal drill (default: solo le base N5).
3. **Localizzazione italiana dei contenuti, partendo dal giapponese** — piano
   (aggiornato 2026-07-05):
   1. ✅ **Selettore lingua nelle Impostazioni** (fatto): Automatica/Italiano/
      English; override in localStorage (`renkei_locale_override`) letto da
      `detectUserLocale`, persistito anche in `app_settings.lingua_contenuti`.
      Il cambio ricarica l'app. `pickLocalizedText/Array` fanno già fallback
      it→en, quindi si può tradurre in modo incrementale.
   2. **Pipeline `scripts/translate-it.mjs`** (da fare): per ogni voce passa al
      traduttore scrittura+lettura+tipo (le glosse EN solo come
      disambiguazione), chiedendo glosse brevi da dizionario **dal giapponese**.
      Cache incrementale in `scripts/.cache/translations-it.json` per non
      ritradurre l'invariato. Campi: `words.significato.it`,
      `grammar.spiegazione.it`, `frasi_esempio.traduzione.it`.
   3. **Revisione**: report `[jp, en, it]` per controllo a campione; le
      correzioni manuali entrano in `word-overrides.json`.
   4. **Motore di traduzione — deciso (2026-07-05)**: Claude API nello script
      locale (mai nel client). Non serve un modello top: per glosse brevi di
      dizionario basta **Claude Haiku 4.5** (`claude-haiku-4-5`, $1/$5 per
      milione di token in/out); per le 167 spiegazioni grammaticali, che
      richiedono più sfumatura, eventualmente **Claude Sonnet 4.6**
      (`claude-sonnet-4-6`, $3/$15). Volume stimato (~1400 parole + 167
      grammatiche + ~2500 frasi ≈ 1M token input, ~0.3M output): con Haiku
      ~2–3 $, dimezzabili usando la **Batch API** (−50%, va benissimo perché
      non è latency-sensitive). Costo una tantum irrisorio; la cache
      incrementale evita di ripagarlo ai re-sync.

## In coda (2026-07-05) — parole multi-uso (たくさん & co.)

**Problema (segnalato dall'utente).** たくさん in JMdict è
`[adj-no, adj-na, n, adv]` su un unico senso, ma nell'app risulta solo
な形容詞. Causa verificata: `deriveJmdictMetadata` appiattisce l'unione dei
POS in **una sola** `tipo_jp` con priorità fissa (verbo > adj-i > adj-na >
ctr > adv > n), quindi adj-na vince su nome e avverbio. È sistematico:
**154 parole del seed** hanno più categorie POS in JMdict (安心, 安全,
一生懸命, 一度, 皆, この間...).

**Direzione proposta: una scheda sola, sezione "Usi" multipla** (non schede
separate). A differenza dei verbi in -する — dove la forma scritta cambia e
la coniugazione pure, quindi le schede separate hanno senso — qui la parola
è identica: schede multiple romperebbero l'identità SRS e produrrebbero
scelte duplicate nei quiz di riconoscimento. Design:

1. **Modello**: `Word.usi?: { tipi_jp: WordTypeJP[]; significati; esempio? }[]`
   — un elemento per senso JMdict (i sensi portano già POS, glosse e frase
   Tatoeba propria: mappano 1:1 su "uso + esempio per sfumatura").
2. **Primario**: `tipo_jp` resta il campo primario ma va derivato dal
   **primo POS del primo senso** (l'ordine JMdict riflette l'importanza),
   con `adj-no → 名詞`; たくさん diventerebbe 名詞 con usi な形容詞 e 副詞.
3. **Badge**: un badge per categoria distinta (primario per primo).
4. **Dettaglio**: sezione "Usi" — per ogni uso: badge, glosse, frase
   d'esempio di quel senso con TTS.
5. **Quiz/drill**: invariati sul primario; il drill aggettivi si attiva se
   tra gli usi c'è adj-na/adj-i.

## In coda (2026-07-05) — quiz avanzati e allenamento ascolto JLPT

1. **Espressioni idiomatiche (慣用表現) con distrattori pedagogici**
   - Cloze dell'espressione nella sua frase Tatoeba, distrattori = altre
     idiomatiche dello stesso livello.
   - Distrattore principe: il **significato letterale** (お腹が空いた →
     "la pancia si è svuotata") — da generare una tantum in pipeline nello
     stesso batch LLM della traduzione (`significato_letterale` sul Word).

2. **Keigo, al livello opportuno**
   - N5/N4: forme fisse (いらっしゃいませ, いただきます, ください) e です/ます
     vs forma piana → quiz "che registro serve qui?".
   - N3+: coppie 尊敬語/謙譲語 (言う→おっしゃる/申す, 見る→ご覧になる/拝見する...)
     in un modulo dati; quiz di trasformazione con distrattori incrociati —
     l'errore classico è usare l'umile per il soggetto da rispettare.
   - Nuova scheda in /forme; gating sul target JLPT dello study goal.

3. **Domande in stile JLPT (mai item ufficiali: copyright)**
   - Generazione in pipeline (LLM batch, stesso meccanismo della traduzione)
     sul formato ufficiale: 語彙 (kanji-lettura, parafrasi, uso), 文法
     (riempimento, ordinamento con ★), 読解 breve.
   - Seed dedicato `jlpt-items.json` con revisione; modalità "Simulazione"
     con timer d'esame e punteggio per sezione.

4. **Ascolto JLPT (聴解) — il punto debole dichiarato**
   Il choukai ufficiale depista di proposito: menziona tutte le opzioni,
   cambia idea a metà (やっぱり…), nega tardi, dice per prima la risposta
   sbagliata. Piano per allenarlo:
   a. **Generatore di dialoghi-trappola in pipeline**: prompt LLM che
      replica i pattern ufficiali per tipo di prova — 課題理解 (cosa deve
      fare la persona DOPO il dialogo), ポイント理解 (dettaglio chiave),
      即時応答 (risposta immediata) — con i trucchi codificati nel prompt.
      Output: dialogo a battute con personaggi + domanda + 4 opzioni +
      spiegazione del tranello. Formato: estensione di `dialoghi_nuovi`
      (COURSE_FORMAT) con campo `domande[]`. ~100 dialoghi con Haiku/Sonnet
      in batch = pochi €.
   b. **Riproduzione**: Web Speech TTS con voce diversa per personaggio e
      velocità regolabile (0.8x → 1x → 1.25x come progressione); testo
      NASCOSTO fino alla risposta; replay limitato come all'esame.
   c. **Progressione**: liv.1 trascrizione visibile dopo il primo ascolto →
      liv.2 solo audio, 2 ascolti → liv.3 regole d'esame (1 ascolto; per
      即時応答 anche le opzioni sono solo audio).
   d. **Statistiche per skill** (ascolto/lettura/grammatica separate) per
      vedere dove si è deboli.

## Forme grammaticali collegate (fatto 2026-07-06)

Schede curate in `src/lib/data/grammarForms.ts`, renderizzate in /forme:
- 授受 (あげる/くれる/もらう) e 縮約形 (contrazioni).
- La scheda 縮約形 ora ha un campo strutturato `contractions[]` (short/full/note)
  reso come mappa **contratta → "contrazione di" → intera** con badge, invece
  del solo testo. Ogni forma intera è a sua volta una scheda navigabile.
- Aggiunte le forme composte come schede /forme collegate ai verbi:
  〜と思う, 〜てみる, 〜ておく, 〜てしまう, 〜ている, 〜そう (apparenza),
  意向形 〜よう. Ognuna ha esempi N5/N4 con furigana e `related` incrociati
  (le composte contraibili rimandano a 縮約形 e viceversa).
- Nuovo campo `consolidaId` sulla scheda: link "Esercitati con questa forma"
  che apre un micro-drill Consolida sulla voce grammar del seed corrispondente
  (id `grammar-api-N4-56/65/20/21`, `grammar-api-N5-66`, `grammar-api-N4-54/14`).

Rifiniture (2026-07-06, v12):
- Drill più ricco: file curato `scripts/data/grammar-examples-n5n4.json`
  + `mergeGrammarExamples()` nello script aggiungono 2 frasi extra alle 7
  voci grammar collegate (l'API ne dava 1 sola). Il seed committato è già
  patchato con le stesse frasi (SEED_REVISION → `…-grammar-examples-v12`).
- Scoperta dal verbo: la scheda dettaglio dei 動詞 mostra "Forme composte
  utili" con chip verso /forme#slug.
- Test di integrità `src/lib/data/grammarForms.test.ts`: slug unici, `related`
  e `consolidaId` esistenti (+ frasi_esempio presenti), coerenza di
  `FORM_SLUG_BY_LABEL`.

Possibile evoluzione futura (non urgente): campo `forma_base_id` sulle voci
`grammar` del seed per collegare le contrazioni a livello dati, e generazione
in batch di altre forme composte.

## Pagina /forme-composte (2026-07-06)

Le forme composte/costruzioni sono state separate dalle parti del discorso:
`GrammarForm.composed === true` → pagina dedicata `/forme-composte`, il resto
resta in `/forme`. Helper `formPage(slug)` + `COMPOSED_SLUGS` per i link
incrociati. In grammarForms.ts:
- Schema di attacco (`attachment[]` = base+connessione, `schemaId`, `exceptions`)
  con legenda `ATTACHMENT_SCHEMAS` in cima alla pagina + dettaglio inline in
  ogni scheda; le forme con lo stesso `schemaId` si linkano ("stesso schema di").
- Nuove forme N5/N4: 〜たい, 〜すぎる, 〜やすい/〜にくい, 〜ながら, condizionali
  〜ば/〜たら/〜と/〜なら, 可能形/受身形/使役形, 〜ほうがいい, 〜つもり,
  〜たことがある, 〜なければならない (tutte con consolidaId dove esiste nel seed).
- Contrazioni: la scheda 縮約形 ora linka la forma intera navigabile (`fullSlug`).

## Statistiche per skill (2026-07-06)

Pannello "Consolidamento per skill" in /stats:
- **Consolidamento** (`loadSkillMastery`): % media SRS + ripassi per
  parole/kanji/grammatica, da `srs_progress` per prefisso `id_item`. Foto dello
  stato attuale.
- **Accuracy** per skill: ora `StudySessionState`/`StudySessionRecord` hanno
  `answersByType` (words/kanji/grammar), popolato in `handleAnswer` da
  `itemRef.kind` e salvato in `endSession`. La stats somma su tutte le sessioni
  che hanno il campo (le vecchie non ce l'hanno → semplicemente non contano).

## Problemi noti / TODO tecnici

- Il matching nelle espressioni idiomatiche (`buildExpressionLinkedWords`) usa sottostringa semplice e può generare falsi positivi per espressioni molto corte.
- La funzione `alternativeReadings` include letture dai suffissi degli ID compositi (`word-id-lettura`) che potrebbero non essere sempre significativi.
- Il seed non include i dati pitch accent per la maggior parte delle voci N5/N4: la sezione viene nascosta correttamente ma non sarà mai mostrata finché il campo non viene arricchito.
- `src/routes/quiz/+page.svelte` è la route più grande (~1000 righe): candidata naturale all'estrazione di componenti (es. pannello domanda, riepilogo sessione).
- **Rimandati per scelta (2026-07-04)**: export/import dei progressi utente (si valuterà un approccio migliore, forse app dedicata); deploy automatico via GitHub Actions (nei "forse" per il futuro).

## Dizionari dati aggiuntivi (2026-07-11)

- `scripts/data/kanji-extra.json` — 523 kanji oltre i 248 ufficiali (tutti quelli citati dal vocabolario), generati da KANJIDIC2 (EDRDG, CC BY-SA). Letture in kana per tutto il catalogo (ON katakana, kun hiragana, punto = okurigana). Il merge del sync preserva i kanji già nel seed.
- `scripts/data/kanji-it.json` — significati kanji en→it (766 voci).
- `scripts/data/usi-it.json` — glosse (1099) ed esempi (536) della sezione "Usi" in italiano, chiavati sul testo inglese JMdict (robusti ai riordini dei sensi); applicati da `translateUsi` nel sync. Gli esempi sono tradotti dal testo giapponese, l'EN è solo chiave.
- `scripts/data/iikae-n5n4.json` — gruppi 言い換え (29, sinonimi curati collegati bidirezionalmente nel seed via `applyIikaeGroups`) + item quiz stile JLPT usati dal gioco `/iikae` (import diretto del JSON a build time).

## Punteggio per entità e sfaccettature Nation (2026-07-16)

Il quiz non scarica più tutto sul punteggio della parola: ogni domanda accredita **l'entità che
testa davvero**. Entità in `srs_progress` (prefisso `kind:`):

- `word:` — SRS vero (stage+mastery), selezionato dal pool.
- `conj:<classe>` (godan/ichidan/irregular/i-keiyoushi/na-keiyoushi), `particella:<X>`,
  `gram:<slug di GRAMMAR_FORMS>` (costruzioni: potenziale, passiva, causativa, condizionali,
  composte…), `phrase:` — **solo pratica** (`applyPracticeReview`, mai stage): fuori dal pool e
  dai conteggi "dovuti", visibili in punti deboli (normalizzazione practice-only) e allenabili
  con drill dedicati (`/consolida/conj:*|particella:*|gram:*`, 💪 sulle card di /forme,
  /particelle, /forme-composte). Le domande di coniugazione/cloze di forma accreditano classe
  **e** costruzione (via `formKey` → `CONSTRUCTION_BY_FORM_KEY`), e alla parola spostano solo
  `next_review_date` (`touchReviewDate`).

**Sfaccettature (Paul Nation)** — campi opzionali `facet_*` su `SrsProgress` della parola
(`src/lib/core/facets.ts`): 💡 Capire, 🎯 Recuperare, 📖 Leggere, ✍️ Scrivere, 👂 Ascoltare,
🎤 Dire, 🧩 Usare. Ogni modo di domanda ha un tag (`facetOfMode`); `applicableFacets(word)`
esclude le celle senza senso (full-kana → niente 📖; idiomi → niente ✍️); `FACET_UNLOCK_STAGE`
scagliona le difficili (🎤 st.3, ✍️ st.4). La selezione del modo (`pickWordMode`) insiste sulla
cella applicabile+sbloccata più debole — mai per lo scheduling della parola. Vista: radar di
Kiviat (`FacetRadar.svelte`) nella scheda, solo assi applicabili; pagina spiegazione
`/sfaccettature`. I controlli utente F2/F3 (La so già `markKnown`, Rimanda `snoozeReview`,
Seppellisci `setBuried` + flag `buried` escluso da pool/conteggi/deboli) vivono nella card
Memorizzazione.

**Giochi/avventure**: `recordPractice(entità, correct, facet?)` (`practiceMiss.ts`) — Q&A
discreta a delta pieno (keigo → 🧩, iikae → 🎯), orale fuzzy con `recordSpokenPractice`
(+2 solo positivo, 🎤; shadowing). `recordPracticeMiss` resta come wrapper compat per le
avventure non ancora agganciate. Punti deboli: solo item con `lapses>0` (le carte nuove non
sono "deboli"). Audit linguistico delle domande generate:
`AUDIT=1 npx vitest run src/lib/quiz/questionAudit.test.ts` → `plans/question-audit-sample.md`.

**Comandi carta** (`core/cardActions.ts` + `CardActions.svelte`): 🔁 Non la ricordavo
(dallo snapshot SRS di prima della risposta, come un errore: stage −1, +8 min; se mai studiata
entra in SRS = «📚 Metti in studio»), 💤 Rimanda, ⚰️ Seppellisci, ↩️ Annulla. Stessa logica in
quiz (sotto Avanti), Approfondisci (carta del quiz con `DeepDivePayload.card` + ogni
`DeepDiveItem.key`), popup di `InteractiveSentence`, lista Vocabolario e ricerca rapida.
`noteSessionCardAction` li registra in `StudySessionState.cardActions` → riepilogo finale.

**Ricerca parole** (`core/wordSearch.ts` su `core/romaji.ts`): scrittura, lettura,
significato e romaji (Hepburn/Kunrei → hiragana) con chiave kana tollerante a vocali lunghe e
katakana (`kanaSearchKey`); `rankWords` mette in cima i match esatti. Usata da `/consolida`
(Vocabolario) e da `QuickSearch.svelte` (layout; «/» o 🔍, `appState.quickSearchOpen`).

**Sync del seed** (`scripts/sync-open-source-seed.mjs`): il livello JLPT dei kanji che la fonte
mette solo in una lista troppo alta si corregge in `scripts/data/kanji-level-overrides.json`
(kanji → livello), mai a mano nel seed. Gli id `scrittura::lettura` rimasti unici dopo le
pulizie tornano la scrittura (`collapseUniqueDisambiguatedIds`, es. 運転). I suffissi (〜代・〜料・
〜費) hanno tipo `接尾辞[せつびじ]`. Carta di mazzo → parola: `cardCatalogKeys` /
`findMazzoCardWord` (な finale, varianti «A, B», lettura).

## Segmentazione delle frasi (pezzi e forme)

BudouX sbagliava circa una frase su cinque (parole in kana spezzate, pezzi non separati). Le frasi del seed sono ora segmentate **a build-time** da `scripts/segmenta-frasi.mjs` con kuromoji (dizionario IPADIC, 18 MB: solo devDependency, non entra nell'app) e salvate in `static/segmenti-n5n4.json`.

- Formato: `"frase": ["くすり·を|飲む·の·を|わすれ·ない·で|ください·。", { "2": ["nai", "te"] }]` — `|` confine di pezzo (parola + particelle/ausiliari), `·` confine di parola, poi le forme grammaticali per indice di pezzo (codici; le etichette italiane sono in `etichette` nello stesso file).
- Correzioni a mano: `scripts/data/segmenti-correzioni.json` (frase → pezzi). Vincono sempre sul calcolo; lo script fallisce se una correzione non ricompone la frase.
- Rigenerare dopo ogni modifica alle frasi del seed: `node scripts/segmenta-frasi.mjs` (`--rivedi` scrive l'elenco dei casi dubbi in `scripts/data/segmenti-da-rivedere.txt`).
- A runtime `createDefaultTokenizer()` usa i pezzi salvati se la frase è a catalogo (confronto senza spazi), altrimenti BudouX. L'URL del file lo imposta `+layout.svelte` con `configureSegmenti`.
- Forme nel popup delle frasi cliccabili: `core/formeLink.ts` mappa ogni codice (`te-iru`, `nai-de`, `passivo`…) a una scheda `/forme` · `/forme-composte` o a un punto grammaticale del seed; `analyzeSentence`/`analyzeSpaced` le assegnano ai token con `formePerToken`. Si linka solo a ciò che esiste: i codici senza destinazione stanno in `FORME_SENZA_SCHEDA` (punti mancanti a catalogo: について, によって, にとって, として, に対して, ていく, più le forme base ます/ない/た). Il test `formeLink.test.ts` fallisce se una destinazione sparisce o un codice nuovo resta scoperto.
- Oltre al seed, lo script segmenta ogni stringa giapponese scritta nei sorgenti (`src/lib`, `src/routes`: avventure, esame, giochi), intera, così come arriva alle frasi cliccabili. Lì i pezzi servono soprattutto per le forme: le correzioni a mano finora coprono solo il seed.
- Terzo elemento (opzionale): furigana per pezzo, `{ "1": "\u200B手続[てつづ]きを" }`, solo per i pezzi con kanji oltre N5, letture di kuromoji allineate al testo (`allinea`). Ripiego dell'impostazione **«Il mio livello»** (`settings.livello_kanji`, N5/N4/N3/tutti, default N4): nelle frasi cliccabili `InteractiveSentence` mette il furigana sui pezzi con kanji oltre il livello (`core/kanjiLevel.ts` → `haKanjiOltre`, livelli da `core/kanjiLevels.ts`), prima dal catalogo (`tokenFurigana`) poi da qui (`furiPerToken`), e sottolinea in oro le parole di catalogo oltre il livello (`parolaOltre`).
- Non ancora usati dall'app: i confini di parola (`·`).

## 🎯 Contesto al volo (`/esame/contesto`, 2026-11-27)

Drill per il 聴解 a un solo ascolto: il problema dichiarato è perdere il contesto
perché l'audio passa una volta. Usa gli item 課題理解/ポイント理解 di `mondaiPool`
(solo quelli con `問:` e ≥ 2 battute, `adattoAlContesto`). Tre tempi per giro:
1. `speakExamPart(prompt, 'apertura')` (examListening.ts): suono + «AとBが話しています» +
   domanda, cioè i segmenti fino alla prima pausa di `examListeningSegments`. L'utente
   indovina il tipo di domanda (`classificaDomanda`: prima/azione/perché/quando/dove/chi/
   come/prezzo/quanti/cosa) e il soggetto (`soggettoDomanda`, normalizzato sui ruoli
   del copione: 女の人→女, 二人→«tutti e due»; null se non è una persona).
2. `speakExamPart(prompt, 'dialogo')`: battute + domanda ripetuta. 本番 = 1 ascolto,
   練習 = 2 (+ 🐢). Le opzioni sono visibili (all'esame sono stampate).
3. Revisione: copione `InteractiveSentence`, `segnaliIn` (でも/じゃあ/やっぱり/もう/だけ…),
   `TIPO_CONSIGLIO` per il tipo. Logica pura in `src/lib/core/contestoAscolto.ts` (+ test).
Cintura `contesto`: pulita = max 1 risposta sbagliata; impresa = tutto giusto
(contesto e risposte) in 本番. Le risposte alimentano `mondai:kadai|point`.

**Una battuta alla volta** (solo 練習): `speakExamLine(prompt, i)` / `examDialogueLineCount`
(examListening.ts) leggono una sola battuta del dialogo con la voce del suo personaggio
(i segmenti tra le due pause di `examListeningSegments`). Conta come un ascolto all'avvio;
i ripeti della battuta no.

## 👂 Forme al volo (`/esame/forme-al-volo`, 2026-11-27)

Riconoscere a orecchio le forme parlate che ribaltano la risposta del 聴解. `formeVeloci.ts`
genera la forma (`formaParlata`) da `conjugateVerb` su 10 pattern: ちゃった, なきゃ, てる, てた,
とく, ないで, たら, なくてもいい, てもいい, ちゃだめ (て→ちゃ/で→じゃ, て→と/で→ど). L'audio usa la
LETTURA in kana (niente letture sbagliate dei kanji), la revisione la scrittura. I distrattori
sono le 3 forme `confusa` di ogni pattern (なきゃ⇄なくてもいい, てもいい⇄ちゃだめ…); se sbagli si
sentono le due forme a confronto. Verbi: seed N5/N4 con classe, lettura tutta hiragana, esclusi
ある e gli onorifici in -さる/-しゃる. Sessione 10 giri bilanciati (tutte le forme). Cintura
`forme-al-volo`: pulita ≤ 1 errore, impresa zero errori e zero riascolti.

**Contesto al volo — prove dei libri** (2026-11-27): il pool usa anche `generaDaCatalogo()`
(le prove caricate in `db.course_giorno`, copione `〔scena〕男:「…」 問:` da esame-n4-libri.ts).
Selettore di fonte 📚 libri / ✏️ app / tutte (default libri se ≥ 8). Ammessi anche i monologhi
(≥ 1 battuta). Per le prove reali la domanda «di chi?» usa `personeDaScena` (XとYが… / XがYに…)
e il soggetto grezzo della domanda (店の人, 母親…), non i ruoli 男/女 del copione.

**Forme al volo — prima il verbo** (2026-11-27): domanda ① «quale verbo?» prima della forma
(toggle, default on). `verbiConfondibili` sceglie 3 verbi per somiglianza a orecchio
(`teTipo` uguale +3: っ/ん/い/いで/して/ichidan/来る; stessa prima mora +2; lunghezza ±1 +1;
stessa terminazione +1), significati diversi. Revisione: catena dizionario → `formaTe` →
forma parlata con 🔊 Scomponi (`speakSequence`, 0.8x) e `TE_INDIZIO` per il tipo di て.

**聴解 extra** (2026-11-27): `src/lib/data/esame-n4-ascolto-extra.ts`, 40 dialoghi ORIGINALI
課題/ポイント理解 (cv-1…cv-40) con scena del narratore in stile esame (〔…で AとBが話しています。〕),
trappole tipiche e forme del parlato veloce; spread in coda a `CURATED_ITEMS`. Fix nello stesso
giro: i dialoghi di LISTENING_DIALOGUES entravano nel pool d'esame come `女: testo` senza 「」, così
examListening li leggeva come blocco unico (etichette comprese) e Contesto al volo li scartava:
ora `女:「…」`. Annunci senza personaggio (〔アナウンス〕「…」) letti come battuta 'アナウンス'.
Totale Contesto al volo: 101 dialoghi dell'app + le prove dei libri sul dispositivo (49).

## 📖 Lettura al volo (`/esame/lettura-al-volo`, 2026-11-27)

Velocità sul 読解 N4 d'esame: pool `mondaiPool('dokkai-tan'|'dokkai-chu'|'joho', { extra })`
(app + prove dei libri via `generaDaCatalogo`, selettore di fonte come Contesto al volo).
Giro: fase «domanda» (domanda + opzioni, testo nascosto) → «testo» (frasi + bottoni) →
revisione. Il cronometro parte all'apertura del giro; budget = `budgetTesto`: 15 s + testo a
150 car/min, tra 25 s e `tempo_medio_sec` del mondai (il ritmo ufficiale per domanda è largo per
un testo con una domanda sola), × 1 (Esame) / 0.75 (Veloce) / nessuno (Libero). Revisione: `frasePerProva` evidenzia la frase
che contiene la citazione «…» di `perche_giusta` (confronto senza furigana/spazi, prime 8
lettere); velocità = `caratteri(corpo)` / secondi → car/min, record in localStorage (solo
comodità). Cintura `lettura-al-volo`: pulita ≤ 1 errore, impresa tutto giusto e in tempo
(Esame/Veloce). Logica in `src/lib/core/letturaVolo.ts` (+ test).

**聴解 extra +15** (cv-41…cv-55): dialoghi con chiacchiere fuori tema (calcio, vestiti, viaggi…)
e l'informazione chiave in mezzo, spesso dopo ところで / あ、そうだ / それより.

**🎯 Cosa cogliere** (Lettura al volo, sempre visibile): `spiegaLettura` → tipo di domanda
(`classificaDomanda`) + `CONSIGLIO_LETTURA`, frase chiave (citazione di `perche_giusta`, altrimenti
la frase che contiene la risposta giusta), `noteAltre` (nota scritta in `perche_sbagliate`, allineata
alle opzioni non giuste nell'ordine; se vuota: «compare nel testo → trappola» / «non compare»),
`SEGNALI_LETTURA`. `noteAltre` è usata anche nella revisione di Contesto al volo (sul copione).

## 🚗 Esame al volo (Solo ascolto, 2026-11-28)

Contenuto `volo` di `/mani-libere/ascolto`: `buildAlVolo` (src/lib/core/listenAlVolo.ts) da
`mondaiPool('kadai'|'point', { extra })` + `verbiDaParole` (spostato in formeVeloci.ts, usato
anche da /esame/forme-al-volo). Passo `esame` con `part: 'apertura' | 'dialogo'`
(`examPartSegments`/`speakExamPart`, gestito anche dall'export Android). Voce d'ascolto:
apertura → 2.5 s → «Ti chiedono: …» + persona + consiglio (`TIPO_A_VOCE`, solo italiano) →
opzioni «1ばん…» → dialogo → recall → numero, risposta, `soloItaliano(perche_giusta)` (tolte le
citazioni giapponesi; detta solo se resta italiana) e la traduzione. Scartati gli item con opzioni
non leggibili (ア/イ di un disegno). Forme: audio → recall → lettura + italiano + `FORMA_A_VOCE`
→ dizionario/て/parlata a 0.8x. Coda `buildAlVoloQueue`: blocchi annunciati 2 ascolti + 6 forme.

**Forme estese + parole in macchina** (2026-11-28): `VARIANTI` in formeVeloci.ts — per ogni forma la
variante 0 contratta e le estese piane/cortesi con lo stesso senso (てしまった/てしまいました/ちゃいました,
なくちゃ/なければならない/なければなりません/なくてはいけません, ている/ています, ておく/ておきます/といて,
ないでください, なくてもいいです/なくても大丈夫, てもいいです/てもかまいません, てはいけません/てはだめです;
たら senza estese). `RoundFV.variante`, `Registro` contratte/estese/miste (`scegliVariante`), pagina
default Miste, Esame al volo sempre miste. Esame al volo: blocco parole `vociParole` (N5/N4, gruppi
`GRUPPI_PAROLE` verbi/avverbi+接続詞/aggettivi/nomi/慣用表現; lettura → recall → 1-2 significati →
frase d'esempio più corta ≤ 40 car. con traduzione → lettura lenta), coda: ascolto 2, forme 6,
parole 6 a rotazione di gruppo.

## 🧠 Sprint esame (`/sprint`, 2026-11-29)

Catalogo dell'ultima settimana + consolidamento a turni. Logica pura `src/lib/core/sprint.ts`
(+ test): `SprintItem` {key `${kind}:${raw}` = id SRS, kind word|grammar|kanji|trucco|mondai,
box 0..3, turnoOk, errori, gancio}; `rispondi`: giusta in un turno nuovo (`turnoDi`: giorno +
mattina <12 / pomeriggio <18 / sera) → +1, stesso turno → niente, sbagliata → 0 ed errori+1;
fissata a 3; `chiediGancio` dal 2° errore; `sessione` max 15 da fare nel turno, gradini bassi e
più sbagliate prima, `mescolaPerTipo`; `giorniAllEsame` / `faseSprint` (≤2 giorni: leggero).
Salvataggio e fonti in `src/lib/db/sprintStore.ts`: localStorage `renkei_sprint_v1${base}`
(per ambiente), default esame 2026-12-06; fonti `fonteErrori` (loadWeakItems word/grammar/kanji),
`fonteEsame` (mondai deboli con pool), `fonteCaldi` (HOT_POINTS con quiz TRUCCHI), `fonteMie`
(personale, stage < 5), `cerca` (parole/grammatica/kanji). Carte: parola jp→it o it→jp
(alterna col gradino) + autovalutazione; grammatica struttura → spiegazione+esempio; kanji;
trucco = quiz a caso del punto caldo; mondai = domanda a caso di `mondaiPool(slug, {extra})`
(audio per gli ascolti). Le risposte (tranne trucco) vanno in `recordPractice(key)`. Ingressi:
piano di oggi in home (conto alla rovescia, voci del turno), Studia, /esame, tasto «🧠 Sprint»
nella scheda (word/kanji/grammar).

**Sprint — ganci e ritorno dalla scheda** (2026-11-29): per word/grammar/kanji il gancio è
`user_personalization.note_personali` (chiave = key Sprint = itemId della scheda): `leggiGancio`
lo legge (e allinea `item.gancio`, che resta l'indicatore 🪝 e la fonte per trucco/mondai),
`salvaGancio` scrive in entrambi. Tasto 🪝 sempre disponibile dopo la risposta. `snapshot`
(gameSnapshot) conserva scena, coda, pos, esiti, rivelata/scelta/giudicata e la domanda pescata
(quiz/domanda): `prepara(rip)` ricostruisce la stessa carta senza azzerarne lo stato.

**Sprint in Solo ascolto** (2026-11-30): contenuto `sprint` di `/mani-libere/ascolto` (anche via
`?c=sprint`, link dalla pagina Sprint): `vociSprint` (listenAlVolo.ts) sulle voci non fissate di
`caricaSprint(base)` (tutte se sono tutte fissate): word → lettura, recall, significato, esempio,
gancio (se italiano), lettura lenta; grammar → struttura, recall, prima frase della spiegazione,
esempio; trucco → i suoi esempi; mondai kadai/point → `voceAscolto`; kanji esclusi. Loop con
`buildQueue` (finite le voci riparte). Non tocca i gradini.

## ☁️ Sincronizzazione tra dispositivi (2026-11-30)

Niente backend: un **Gist segreto** dell'utente, col SUO token (solo scope `gist`, salvato in
localStorage `renkei_sync_token`, mai nel repo). Logica pura in `src/lib/core/sync.ts` (+ test):
`Istantanea` {db: righe delle `TABELLE_SYNC` (dati utente: srs_progress, user_personalization,
user_profile, study_goals/tasks/objectives, app_settings, user_corrections, study_sessions), ls:
cinture, record, Sprint per ambiente, storico prove}; `unisci`: per id vince `updated_at` più
recente; profilo: contatori al massimo e badge in unione; sessioni per `endedAt`; cinture/record
max; Sprint: unione + lapidi `tolti` (key → data; vale se più recente dell'ultima modifica);
alla PRIMA sincronizzazione di un dispositivo `TABELLE_CONFIG` prende la copia remota (i default
appena creati avrebbero una data più nuova). Archivio e I/O in `src/lib/db/sync.ts`:
`leggiLocale`/`scriviLocale` (bulkPut + localStorage), `archivioGist` (trova il gist per
descrizione, file `renkei-sync.json`, raw_url se troncato), `sincronizza` (un'esecuzione alla
volta, evento `renkei-sync`), `syncAutomatica` (layout: all'avvio e a `visibilitychange`, max ogni
2 min). Per Firebase/Cloudflare basta un altro `Archivio`. Fix collegato: `ensureDefaultObjectives`
non rinnova più `updated_at` degli obiettivi invariati (confronto stabile senza date), altrimenti
l'ultimo dispositivo aperto vinceva anche sulle attivazioni fatte altrove. La lettura locale
attende le scritture d'avvio (seed): pochi secondi dopo l'apertura.

**Punto caldo 疑問詞** (2026-11-30): `gimon` in EXAM_N4_HOT_POINTS + TRUCCHI (どう / どうやって /
どういう / どんな / どの / どのぐらい / どうして): spiegazione, 7 esempi, 10 quiz originali. Entra
da solo nella fonte 🔥 dello Sprint e in /esame/trucco/gimon. Nello Sprint il buco «（ ＿ ）» si
sostituisce per intero nella frase letta alla risposta.
