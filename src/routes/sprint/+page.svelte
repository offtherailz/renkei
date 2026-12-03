<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { base } from '$app/paths';
	import { db } from '$lib/db/schema';
	import FuriganaText from '$lib/components/FuriganaText.svelte';
	import ExamPrompt from '$lib/components/ExamPrompt.svelte';
	import { speakSentenceJapanese, speakSequence } from '$lib/core/tts';
	import { gameSnapshot } from '$lib/core/gameKit';
	import { speakExamChoices, speakExamListening, stopExamListening } from '$lib/core/examListening';
	import { recordPractice } from '$lib/core/practiceMiss';
	import { examStrip } from '$lib/data/kanjiN4';
	import { kanjiNonN4 } from '$lib/data/kanjiFuoriLivello';
	import { TRUCCHI, type TruccoQuiz } from '$lib/data/esame-n4-trucchi';
	import { mondaiPool, shuffleChoices, type ProvaQuestion, type PoolItem } from '$lib/data/esame-n4-prova';
	import { generaDaCatalogo } from '$lib/data/esame-n4-genera';
	import { noteAltre } from '$lib/core/letturaVolo';
	import {
		FISSATA,
		chiediGancio,
		faseSprint,
		fissata,
		giorniAllEsame,
		rispondi,
		sessione,
		stato,
		turnoDi,
		unisci,
		mescolaPerTipo,
		promptStorie,
		type SprintItem,
		type SprintKind
	} from '$lib/core/sprint';
	import { caricaSprint, salvaSprint, fonteErrori, fonteEsame, fonteCaldi, fonteMie, cerca, type Nuova } from '$lib/db/sprintStore';
	import type { Grammar, Kanji, Word } from '$lib/types/models';

	const AMBIENTE = base;
	let esame = $state('');
	let items = $state<SprintItem[]>([]);
	let giro = $state(15); // voci per giro, 0 = tutte quelle del turno
	const GIRI = [15, 30, 50, 0];
	let now = $state(Date.now());
	const clock = setInterval(() => (now = Date.now()), 60_000);
	onDestroy(() => {
		clearInterval(clock);
		stopExamListening();
	});

	// le voci tolte si ricordano (con la data) per la sincronizzazione; si rileggono
	// quelle già salvate così non si perdono quelle tolte da un'altra pagina
	let toltiQui: Record<string, number> = {};
	function salva(): void {
		const tolti = { ...caricaSprint(AMBIENTE).tolti, ...toltiQui };
		salvaSprint(AMBIENTE, { esame, items: $state.snapshot(items) as SprintItem[], giro, tolti });
	}
	// dopo una sincronizzazione in background, nel catalogo si ricarica
	function ricarica(): void {
		if (scena !== 'catalogo') return;
		const d = caricaSprint(AMBIENTE);
		esame = d.esame;
		items = d.items;
	}
	onMount(() => {
		window.addEventListener('renkei-sync', ricarica);
		return () => window.removeEventListener('renkei-sync', ricarica);
	});

	// ── Fonti per costruire il catalogo ──
	let fonti = $state<{ id: string; icon: string; titolo: string; hint: string; voci: Nuova[] }[]>([]);
	let caricamento = $state(true);
	let extra: Record<string, PoolItem[]> = {};
	onMount(async () => {
		const d = caricaSprint(AMBIENTE);
		esame = d.esame;
		items = d.items;
		giro = d.giro ?? 15;
		const [errori, esameW, mie] = await Promise.all([fonteErrori(), fonteEsame(), fonteMie()]);
		fonti = [
			{ id: 'errori', icon: '❌', titolo: 'I tuoi errori', hint: 'parole, grammatica e kanji che hai sbagliato e sono sotto il 60%', voci: errori },
			{ id: 'esame', icon: '🎯', titolo: 'Domande d’esame dove sbagli', hint: 'i tipi di domanda (問題) più deboli: una domanda a caso ogni volta', voci: esameW },
			{ id: 'caldi', icon: '🔥', titolo: 'Punti caldi N4', hint: '授受, 自他, condizionali, keigo, particelle…: una domanda a caso ogni volta', voci: fonteCaldi() },
			{ id: 'mie', icon: '📌', titolo: 'Le mie parole', hint: 'quelle messe in studio a mano, non ancora consolidate', voci: mie }
		];
		caricamento = false;
		extra = await generaDaCatalogo().catch(() => ({}));
	});

	const nelCatalogo = $derived(new Set(items.map((i) => i.key)));
	const mancanti = (voci: Nuova[]) => voci.filter((v) => !nelCatalogo.has(v.key));
	let avviso = $state('');
	function aggiungi(voci: Nuova[]): void {
		const r = unisci(items, voci, Date.now());
		items = r.catalogo;
		salva();
		avviso = r.aggiunte === 0 ? 'Già tutte nel catalogo.' : `Aggiunte ${r.aggiunte}.`;
		setTimeout(() => (avviso = ''), 2500);
	}
	function togli(key: string): void {
		items = items.filter((i) => i.key !== key);
		toltiQui[key] = Date.now();
		salva();
	}

	let q = $state('');
	let risultati = $state<(Nuova & { dettaglio: string })[]>([]);
	let cercaTimer: ReturnType<typeof setTimeout> | null = null;
	function onCerca(): void {
		if (cercaTimer) clearTimeout(cercaTimer);
		cercaTimer = setTimeout(async () => (risultati = await cerca(q)), 250);
	}

	// ── Stato e conto alla rovescia ──
	const st = $derived(stato(items, now));
	const giorni = $derived(giorniAllEsame(esame, now));
	const fase = $derived(faseSprint(giorni));
	const turno = $derived(turnoDi(now).turno);
	const PROSSIMO: Record<string, string> = { mattina: 'nel pomeriggio (dalle 12)', pomeriggio: 'stasera (dalle 18)', sera: 'domattina' };

	const GRUPPI: { kind: SprintKind; titolo: string }[] = [
		{ kind: 'word', titolo: 'Parole' },
		{ kind: 'grammar', titolo: 'Grammatica' },
		{ kind: 'kanji', titolo: 'Kanji' },
		{ kind: 'trucco', titolo: 'Punti caldi' },
		{ kind: 'mondai', titolo: 'Domande d’esame' }
	];
	let nascondiFissate = $state(false);

	// 🤖 Storie per ricordare: richiesta pronta per una chat AI (l'app non ne chiama)
	let storie = $state<{ testo: string; n: number; copiato: boolean } | null>(null);
	async function preparaStorie(): Promise<void> {
		const { testo, voci } = promptStorie(items);
		let copiato = false;
		try {
			await navigator.clipboard.writeText(testo);
			copiato = true;
		} catch {
			/* niente appunti: resta la casella da copiare a mano */
		}
		storie = { testo, n: voci.length, copiato };
	}

	// ── Sessione ──
	type Scena = 'catalogo' | 'ripasso' | 'fine';
	let scena = $state<Scena>('catalogo');
	let coda = $state<SprintItem[]>([]);
	let pos = $state(0);
	let extraGiro = $state(false);
	let esiti = $state<{ key: string; ok: boolean; prima: number; dopo: number }[]>([]);

	interface Carta {
		item: SprintItem;
		word?: Word;
		grammar?: Grammar;
		kanji?: Kanji;
		quiz?: TruccoQuiz;
		domanda?: ProvaQuestion;
		verso: 'jp-it' | 'it-jp';
	}
	let carta = $state<Carta | null>(null);
	let rivelata = $state(false);
	let scelta = $state<number | null>(null);
	let mostraGancio = $state(false); // chiesto dopo il 2° errore
	let editGancio = $state(false); // aperto a mano col tasto 🪝
	let gancioTesto = $state('');

	function avvia(extraTurno = false): void {
		extraGiro = extraTurno;
		const n = giro > 0 ? giro : Number.MAX_SAFE_INTEGER;
		coda = extraTurno ? mescolaPerTipo(items.filter((i) => !fissata(i)).sort(() => Math.random() - 0.5).slice(0, n)) : sessione(items, Date.now(), n);
		pos = 0;
		esiti = [];
		if (coda.length === 0) return;
		scena = 'ripasso';
		void prepara();
	}

	const ascolto = new Set(['kadai', 'point', 'hatsuwa', 'sokuji']);
	// Le voci con una scheda (parola, grammatica, kanji) tengono il gancio nelle
	// «📝 Le mie note» della scheda: si scrive in un posto e si vede nell'altro.
	const conScheda = (k: SprintKind) => k === 'word' || k === 'grammar' || k === 'kanji';
	async function leggiGancio(it: SprintItem): Promise<string> {
		if (conScheda(it.kind)) {
			try {
				const n = (await db.user_personalization.get(it.key))?.note_personali?.trim();
				if (n) {
					// la nota scritta nella scheda vale come gancio anche qui
					if (items.find((x) => x.key === it.key)?.gancio !== n) {
						items = items.map((x) => (x.key === it.key ? { ...x, gancio: n } : x));
						salva();
					}
					return n;
				}
			} catch {
				/* niente note */
			}
		}
		return items.find((x) => x.key === it.key)?.gancio ?? '';
	}

	// ripristino (tornando dalla scheda): stessa carta, stesso stato
	interface Ripristino { quiz?: TruccoQuiz; domanda?: ProvaQuestion }
	async function prepara(rip?: Ripristino): Promise<void> {
		stopExamListening();
		const it = coda[pos];
		if (!rip) {
			rivelata = false;
			scelta = null;
			mostraGancio = false;
			editGancio = false;
			giudicata = false;
		}
		if (!it) return;
		gancioTesto = await leggiGancio(it);
		const verso = it.box % 2 === 0 ? 'jp-it' : 'it-jp';
		const c: Carta = { item: it, verso };
		if (it.kind === 'word') c.word = (await db.words.get(it.raw)) ?? undefined;
		else if (it.kind === 'grammar') c.grammar = (await db.grammar.get(it.raw)) ?? undefined;
		else if (it.kind === 'kanji') c.kanji = (await db.kanji.get(it.raw)) ?? undefined;
		else if (rip?.quiz) c.quiz = rip.quiz;
		else if (rip?.domanda) c.domanda = rip.domanda;
		else if (it.kind === 'trucco') {
			const qs = TRUCCHI[it.raw]?.quiz ?? [];
			const q0 = qs[Math.floor(Math.random() * qs.length)];
			// nei dati la giusta è spesso la prima: si mescola
			if (q0) {
				const sh = shuffleChoices(q0.choices, q0.correct, q0.perche_sbagliate);
				c.quiz = { ...q0, choices: sh.choices, correct: sh.correct, perche_sbagliate: sh.wrong };
			}
		} else if (it.kind === 'mondai') {
			const pool = mondaiPool(it.raw, { extra });
			c.domanda = pool[Math.floor(Math.random() * pool.length)];
		}
		carta = c;
		if (!rip && c.domanda && ascolto.has(c.domanda.mondaiSlug)) suonaDomanda();
	}
	function suonaDomanda(): void {
		const d = carta?.domanda;
		if (!d) return;
		if (d.mondaiSlug === 'hatsuwa' || d.mondaiSlug === 'sokuji') void speakExamChoices(d.prompt, d.choices, d.mondaiSlug);
		else void speakExamListening(d.prompt);
	}
	const esempio = (w?: Word | Grammar) =>
		(w?.frasi_esempio ?? []).filter((f) => f.testo && f.traduzione?.it).sort((a, b) => a.testo.length - b.testo.length)[0];

	// Alla risposta si SENTE la parola / la frase: l'orecchio rinforza la memoria.
	const BUCO = /（\s*＿*\s*）|\(\s*＿*\s*\)|＿+/;
	function parlaRisposta(): void {
		const c = carta;
		if (!c) return;
		const seq: string[] = [];
		if (c.word) {
			seq.push(c.word.lettura);
			const ex = esempio(c.word);
			if (ex) seq.push(ex.testo);
		} else if (c.grammar) {
			const ex = esempio(c.grammar);
			if (ex) seq.push(ex.testo);
		} else if (c.kanji) {
			// le parole d'esempio non ci sono: si leggono le letture
			const l = [...c.kanji.letture_kun, ...c.kanji.letture_on].map((x) => x.replace(/[.\-]/g, '')).slice(0, 3);
			if (l.length) seq.push(l.join('、'));
		} else if (c.quiz && BUCO.test(c.quiz.prompt)) {
			seq.push(c.quiz.prompt.replace(BUCO, c.quiz.choices[c.quiz.correct] ?? ''));
		} else if (c.domanda?.fraseCompleta) {
			seq.push(c.domanda.fraseCompleta.replace(/[【】]/g, ''));
		}
		if (seq.length) speakSequence(seq.map((text) => ({ text })));
	}
	function mostra(): void {
		rivelata = true;
		parlaRisposta();
	}

	// domande a scelta (punti caldi, esame): si corregge da sola
	function scegli(i: number): void {
		if (!carta || scelta !== null) return;
		scelta = i;
		rivelata = true;
		if (!(carta.domanda && ascolto.has(carta.domanda.mondaiSlug))) parlaRisposta();
		const giusta = carta.quiz ? carta.quiz.correct : carta.domanda?.correct;
		esito(i === giusta, false);
	}

	let giudicata = $state(false);
	async function esito(ok: boolean, avanza = true): Promise<void> {
		if (!carta) return;
		const k = carta.item.key;
		const prima = items.find((x) => x.key === k);
		if (!prima) return;
		const dopo = rispondi(prima, ok, Date.now());
		items = items.map((x) => (x.key === k ? dopo : x));
		salva();
		esiti = [...esiti, { key: k, ok, prima: prima.box, dopo: dopo.box }];
		if (carta.item.kind !== 'trucco') void recordPractice(k, ok);
		giudicata = true;
		if (chiediGancio(dopo)) {
			mostraGancio = true;
			items = items.map((x) => (x.key === k ? { ...x, gancioChiesto: true } : x));
			salva();
		}
		if (avanza && !mostraGancio) avanti();
	}
	async function salvaGancio(): Promise<void> {
		if (!carta) return;
		const k = carta.item.key;
		const testo = gancioTesto.trim();
		items = items.map((x) => (x.key === k ? { ...x, gancio: testo || undefined } : x));
		salva();
		if (conScheda(carta.item.kind)) {
			try {
				const existing = await db.user_personalization.get(k);
				await db.user_personalization.put({ id_item: k, note_personali: testo, id_gruppi_personalizzati: existing?.id_gruppi_personalizzati ?? [], updated_at: Date.now() });
			} catch {
				/* resta almeno nello Sprint */
			}
		}
	}

	// Tornando dalla scheda (o da un'altra pagina) si ritrova la stessa carta.
	export const snapshot = gameSnapshot(
		() => ({ scena, coda: $state.snapshot(coda), pos, esiti: $state.snapshot(esiti), extraGiro, rivelata, scelta, giudicata, mostraGancio, quiz: $state.snapshot(carta?.quiz), domanda: $state.snapshot(carta?.domanda) }),
		(v) => {
			if (v.scena !== 'ripasso' && v.scena !== 'fine') return;
			({ scena, coda, pos, esiti, extraGiro, rivelata, scelta, giudicata, mostraGancio } = v);
			if (v.scena === 'ripasso') void prepara({ quiz: v.quiz as TruccoQuiz | undefined, domanda: v.domanda as ProvaQuestion | undefined });
		}
	);
	// ✕ Togli durante il ripasso: fuori dal catalogo, e si passa alla prossima
	let tolta = $state('');
	function togliCorrente(): void {
		if (!carta) return;
		tolta = carta.item.label;
		setTimeout(() => (tolta = ''), 2500);
		togli(carta.item.key);
		avanti();
	}
	function avanti(): void {
		giudicata = false;
		if (pos < coda.length - 1) {
			pos += 1;
			void prepara();
		} else {
			stopExamListening();
			scena = 'fine';
		}
	}
	const gancioDi = (key: string) => items.find((x) => x.key === key)?.gancio;
	const puntini = (box: number) => '●'.repeat(Math.min(box, FISSATA)) + '○'.repeat(Math.max(0, FISSATA - box));
</script>

<div class="sp">
	<a class="back" href="{base}/">← Home</a>

	{#if scena === 'catalogo'}
		<header class="scene">
			<h1 class="page-title">🧠 Sprint esame</h1>
			<div class="count">
				<span class="big">{Number.isNaN(giorni) ? '—' : giorni < 0 ? '✓' : giorni}</span>
				<div>
					<p class="lbl">{giorni === 1 ? 'giorno' : 'giorni'} all’esame · <input type="date" bind:value={esame} onchange={salva} aria-label="Data dell'esame" /></p>
					<p><strong>{fase.titolo}.</strong> {fase.consiglio}</p>
				</div>
			</div>
			{#if st.totale > 0}
				<div class="bar" title="gradini: 0 · 1 · 2 · fissate">
					{#each st.perGradino as n, g (g)}<span class="seg g{g}" style="flex:{n}"></span>{/each}
				</div>
				<p class="hint">Fissate <strong>{st.fissate}</strong> su {st.totale}. Una voce è fissata dopo 3 risposte giuste in 3 turni diversi (mattina, pomeriggio, sera).</p>
				{#if st.daFareOra > 0}
					<p class="hint">Turno di {turno}: <strong>{st.daFareOra}</strong> voci da fare (~{Math.max(1, Math.round((st.daFareOra * 10) / 60))} min). Le fai a giri:</p>
					<div class="pills">
						{#each GIRI as g (g)}<button class:on={giro === g} onclick={() => { giro = g; salva(); }}>{g === 0 ? 'Tutte' : g}</button>{/each}
					</div>
					<button class="proceed" onclick={() => avvia()}>▶️ Ripassa ora — {giro === 0 || giro >= st.daFareOra ? `tutte le ${st.daFareOra}` : `${giro} voci (poi continui)`}</button>
					<a class="loop" href="{base}/mani-libere/ascolto?c=sprint">🎧 Ascoltale in loop, senza mani</a>
				{:else if st.fissate < st.totale}
					<p class="done">✅ Fatto per questo turno. Il prossimo turno è {PROSSIMO[turno]}: rivedere le cose a ore di distanza è ciò che le fissa.</p>
					<button class="mini" onclick={() => avvia(true)}>Un giro in più adesso (non fa salire di gradino)</button>
					<a class="loop" href="{base}/mani-libere/ascolto?c=sprint">🎧 Ascoltale in loop, senza mani</a>
				{:else}
					<p class="done">🎉 Tutto il catalogo è fissato! Aggiungi altro qui sotto, o ripassa i ganci.</p>
				{/if}
			{/if}
		</header>

		<section class="scene">
			<h2>① Costruisci il catalogo</h2>
			<p class="hint left">Si riempie da solo con quello che l’app sa di te. Aggiungi le fonti che vuoi, poi togli quello che già sai.</p>
			{#if caricamento}
				<p class="hint">Raccolgo i tuoi dati…</p>
			{:else}
				{#each fonti as f (f.id)}
					{@const m = mancanti(f.voci)}
					<div class="fonte">
						<div>
							<p><strong>{f.icon} {f.titolo}</strong> <span class="muted">({f.voci.length})</span></p>
							<p class="muted small">{f.hint}</p>
						</div>
						<button class="add" disabled={m.length === 0} onclick={() => aggiungi(m)}>{m.length === 0 ? (f.voci.length ? '✓' : '—') : `+ ${m.length}`}</button>
					</div>
				{/each}
			{/if}
			<div class="cerca">
				<p><strong>➕ Aggiungi a mano</strong> <span class="muted small">— una parola, una regola o un kanji che non entra</span></p>
				<input type="search" placeholder="es. 片付ける, くれる, ばかり, 'portare'…" bind:value={q} oninput={onCerca} />
				{#each risultati as r (r.key)}
					<div class="ris">
						<span><strong>{r.label}</strong> <span class="muted small">{r.dettaglio}</span></span>
						<button class="add" disabled={nelCatalogo.has(r.key)} onclick={() => aggiungi([r])}>{nelCatalogo.has(r.key) ? '✓' : '+'}</button>
					</div>
				{/each}
			</div>
			<p class="hint left small">Puoi aggiungere anche dalla scheda di una parola: tasto «🧠 Sprint».</p>
			{#if avviso}<p class="toast">{avviso}</p>{/if}
		</section>

		{#if items.length > 0}
			<section class="scene">
				<div class="head">
					<h2>② Il tuo catalogo ({items.length})</h2>
					<label class="small"><input type="checkbox" bind:checked={nascondiFissate} /> nascondi le fissate</label>
				</div>
				<button class="mini storie-btn" onclick={preparaStorie}>🤖 Storie per ricordare le più ostinate</button>
				{#if storie}
					<div class="storie">
						{#if storie.n === 0}
							<p>Nessuna voce da usare: servono parole, grammatica o kanji non ancora fissati.</p>
						{:else}
							<p>{storie.copiato ? '✅ Richiesta copiata' : 'Copia questa richiesta'} con le tue {storie.n} voci più ostinate. Incollala in una chat AI (o a chi ti ha preparato l’app): ti scrive scenette brevi da ricordare. Poi incolla la scenetta come <strong>🪝 gancio</strong> della parola, dal ripasso o dalla sua scheda.</p>
							<textarea rows="6" readonly value={storie.testo} onfocus={(e) => (e.currentTarget as HTMLTextAreaElement).select()}></textarea>
						{/if}
						<button class="mini" onclick={() => (storie = null)}>Chiudi</button>
					</div>
				{/if}
				{#each GRUPPI as g (g.kind)}
					{@const xs = items.filter((i) => i.kind === g.kind && (!nascondiFissate || !fissata(i)))}
					{#if xs.length > 0}
						<p class="lbl">{g.titolo} ({xs.length})</p>
						{#each xs as i (i.key)}
							<div class="row" class:ok={fissata(i)}>
								<span class="dots" title="gradino {i.box} di {FISSATA}">{puntini(i.box)}</span>
								<span class="lab">{i.label}</span>
								{#if i.gancio}<span title={i.gancio}>🪝</span>{/if}
								{#if i.errori > 0}<span class="muted small">✗{i.errori}</span>{/if}
								<button class="x" title="Togli dal catalogo" onclick={() => togli(i.key)}>✕</button>
							</div>
						{/each}
					{/if}
				{/each}
			</section>
		{/if}
	{:else if scena === 'ripasso' && carta}
		{@const c = carta}
		{@const g = gancioDi(c.item.key)}
		<article class="scene">
			{#if tolta}<p class="toast">✕ «{tolta}» tolta dallo Sprint</p>{/if}
			<div class="head">
				<span class="chip">{pos + 1}/{coda.length}{extraGiro ? ' · giro extra' : ''}</span>
				<span class="dots">{puntini(items.find((x) => x.key === c.item.key)?.box ?? 0)}</span>
				<button class="togli" title="Togli dallo Sprint: la sai già o non serve" onclick={togliCorrente}>✕ Togli</button>
			</div>

			{#if c.word}
				{@const ex = esempio(c.word)}
				{@const fuori = kanjiNonN4(c.word.scrittura)}
				{#if c.verso === 'jp-it'}
					<p class="lbl">Cosa significa? E come si legge? (rispondi a mente, poi guarda)</p>
					<!-- kanji non N4: all'esame la parola è in kana, quindi qui pure -->
					<p class="q-big">{fuori.length ? c.word.lettura : c.word.scrittura} <button class="tts" onclick={() => speakSentenceJapanese(c.word!.lettura)}>🔊</button></p>
				{:else}
					<p class="lbl">Come si dice in giapponese? (dillo a voce, poi guarda)</p>
					<p class="q-it">{(c.word.significato?.it ?? []).slice(0, 3).join(', ')}</p>
				{/if}
				{#if rivelata}
					<div class="ans">
						<p class="q-big">{c.word.scrittura} <span class="muted">{c.word.lettura}</span> <button class="tts" onclick={() => speakSentenceJapanese(c.word!.lettura)}>🔊</button></p>
						<p>{(c.word.significato?.it ?? []).slice(0, 4).join(', ')}</p>
						{#if fuori.length}<p class="note-lv">ℹ️ {fuori.join(', ')} non {fuori.length > 1 ? 'sono kanji' : 'è un kanji'} N4: all'esame trovi <strong>{c.word.lettura}</strong> in kana.</p>{/if}
						{#if ex}<p class="ex"><FuriganaText text={ex.testo} force={true} /> <button class="tts" onclick={() => speakSentenceJapanese(ex.testo)}>🔊</button><br /><span class="muted">{ex.traduzione.it}</span></p>{/if}
						<a class="small" href="{base}/detail/{encodeURIComponent(`word:${c.word.id}`)}">apri la scheda →</a>
					</div>
				{/if}
			{:else if c.grammar}
				{@const ex = esempio(c.grammar)}
				<p class="lbl">Cosa vuol dire e come si usa? (pensa a un esempio, poi guarda)</p>
				<p class="q-big"><FuriganaText text={c.grammar.struttura} force={true} /></p>
				{#if rivelata}
					<div class="ans">
						<p>{c.grammar.spiegazione?.it}</p>
						{#if ex}<p class="ex"><FuriganaText text={ex.testo} force={true} /> <button class="tts" onclick={() => speakSentenceJapanese(ex.testo)}>🔊</button><br /><span class="muted">{ex.traduzione.it}</span></p>{/if}
						<a class="small" href="{base}/detail/{encodeURIComponent(`grammar:${c.grammar.id}`)}">apri la scheda →</a>
					</div>
				{/if}
			{:else if c.kanji}
				<p class="lbl">Significato e letture?</p>
				<p class="q-kanji">{c.kanji.id}</p>
				{#if kanjiNonN4(c.kanji.id).length}<p class="note-lv">ℹ️ Non è un kanji N4: puoi toglierlo dal catalogo.</p>{/if}
				{#if rivelata}
					<div class="ans">
						<p>{c.kanji.significato?.it}</p>
						<p class="muted">音 {c.kanji.letture_on.join('・') || '—'} · 訓 {c.kanji.letture_kun.join('・') || '—'}</p>
						<a class="small" href="{base}/detail/{encodeURIComponent(`kanji:${c.kanji.id}`)}">apri la scheda →</a>
					</div>
				{/if}
			{:else if c.quiz}
				<p class="lbl">🔥 {c.item.label}</p>
				<p class="q-mid"><FuriganaText text={c.quiz.prompt} force={true} /></p>
				<div class="choices">
					{#each c.quiz.choices as ch, i (i)}
						<button class="choice" class:right={scelta !== null && i === c.quiz.correct} class:wrong={scelta === i && i !== c.quiz.correct} disabled={scelta !== null} onclick={() => scegli(i)}><FuriganaText text={ch} force={true} /></button>
					{/each}
				</div>
				{#if rivelata}
					<div class="ans">
						<p>{c.quiz.perche_giusta}</p>
						<ul class="altre">{#each noteAltre(c.quiz.choices, c.quiz.correct, c.quiz.perche_sbagliate, c.quiz.prompt) as a, i (i)}<li>✗ <FuriganaText text={a.scelta} force={true} /> — {a.nota}</li>{/each}</ul>
						{#if c.quiz.traduzione}<p class="muted">🇮🇹 {c.quiz.traduzione}</p>{/if}
						<a class="small" href="{base}/esame/trucco/{c.item.raw}">ripassa il punto →</a>
					</div>
				{/if}
			{:else if c.domanda}
				{@const d = c.domanda}
				<p class="lbl">🎯 {c.item.label}</p>
				{#if ascolto.has(d.mondaiSlug)}
					<button class="mini" onclick={suonaDomanda}>🔊 Ascolta {scelta === null ? '' : 'di nuovo'}</button>
					{#if rivelata}<ExamPrompt text={d.prompt} />{/if}
				{:else}
					<ExamPrompt text={d.prompt} />
				{/if}
				<div class="choices">
					{#each d.choices as ch, i (i)}
						<button class="choice" class:right={scelta !== null && i === d.correct} class:wrong={scelta === i && i !== d.correct} disabled={scelta !== null} onclick={() => scegli(i)}><FuriganaText text={examStrip(ch)} force={true} /></button>
					{/each}
				</div>
				{#if rivelata}
					<div class="ans">
						{#if d.perche_giusta}<p>{d.perche_giusta}</p>{/if}
						<ul class="altre">{#each noteAltre(d.choices, d.correct, d.perche_sbagliate, d.prompt) as a, i (i)}<li>✗ <FuriganaText text={examStrip(a.scelta)} force={true} /> — {a.nota}</li>{/each}</ul>
						{#if d.traduzione}<p class="muted">🇮🇹 {d.traduzione}</p>{/if}
					</div>
				{/if}
			{:else}
				<p class="hint">Questa voce non si trova più nei dati. <button class="mini" onclick={() => { togli(c.item.key); avanti(); }}>Toglila</button></p>
			{/if}

			{#if g && !mostraGancio && !editGancio}
				<details class="gancio-box" open={rivelata}><summary>🪝 Il tuo gancio</summary><p>{g}</p></details>
			{/if}
			{#if rivelata && !mostraGancio}
				{#if editGancio}
					<div class="gancio-chiedi">
						<p><strong>🪝 Il tuo gancio</strong> — un’immagine, un motivo, una frase buffa.{conScheda(c.item.kind) ? ' Finisce anche nelle note della scheda.' : ''}</p>
						<textarea rows="2" bind:value={gancioTesto} placeholder="es. くれる: la freccia arriva verso di ME"></textarea>
						<div class="row-btn">
							<button class="proceed" onclick={async () => { await salvaGancio(); editGancio = false; }}>Salva</button>
							<button class="mini" onclick={() => (editGancio = false)}>Annulla</button>
						</div>
					</div>
				{:else}
					<button class="mini" onclick={() => (editGancio = true)}>🪝 {g ? 'Modifica il gancio' : 'Aggiungi un gancio'}</button>
				{/if}
			{/if}

			{#if (c.word || c.grammar || c.kanji) && !rivelata}
				<button class="proceed" onclick={mostra}>👀 Mostra la risposta</button>
			{:else if (c.word || c.grammar || c.kanji) && !giudicata}
				<div class="row-btn">
					<button class="good" onclick={() => esito(true)}>✅ Lo sapevo</button>
					<button class="bad" onclick={() => esito(false)}>❌ Non lo sapevo</button>
				</div>
			{/if}

			{#if mostraGancio}
				<div class="gancio-chiedi">
					<p><strong>🪝 Questa non entra.</strong> Scrivi un gancio tuo: un’immagine, un motivo, una frase buffa, un collegamento con l’italiano. Te lo rimostro ogni volta.</p>
					<textarea rows="2" bind:value={gancioTesto} placeholder="es. くれる: la freccia arriva verso di ME"></textarea>
					<div class="row-btn">
						<button class="proceed" onclick={async () => { await salvaGancio(); mostraGancio = false; avanti(); }}>Salva e continua</button>
						<button class="mini" onclick={() => { mostraGancio = false; avanti(); }}>Dopo</button>
					</div>
				</div>
			{:else if giudicata && (c.quiz || c.domanda)}
				<button class="proceed" onclick={avanti}>{pos < coda.length - 1 ? 'Avanti →' : 'Fine →'}</button>
			{/if}
		</article>
	{:else if scena === 'fine'}
		{@const ok = esiti.filter((e) => e.ok).length}
		{@const salite = esiti.filter((e) => e.dopo > e.prima).length}
		{@const nuoveFissate = esiti.filter((e) => e.dopo >= FISSATA && e.prima < FISSATA).length}
		<article class="scene">
			<p class="who">{ok === esiti.length ? '🎉 Tutto giusto!' : '📝 Turno finito'}</p>
			<div class="scores">
				<div><span class="big">{ok}/{esiti.length}</span><small>giuste</small></div>
				<div><span class="big">{salite}</span><small>salite di gradino</small></div>
				<div><span class="big">{nuoveFissate}</span><small>fissate ora</small></div>
			</div>
			{#if esiti.some((e) => !e.ok)}
				<p class="hint">Le sbagliate ripartono da zero: rifalle anche subito, ma saliranno solo nel prossimo turno.</p>
			{/if}
			<div class="row-btn">
				<button class="mini" onclick={() => (scena = 'catalogo')}>← Catalogo</button>
				{#if stato(items, Date.now()).daFareOra > 0}<button class="proceed" onclick={() => avvia()}>▶️ Continua: altre {Math.min(giro || Infinity, stato(items, Date.now()).daFareOra)} di {stato(items, Date.now()).daFareOra} rimaste</button>{/if}
			</div>
		</article>
	{/if}
</div>

<style>
	.sp { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
	.back { font-size: 0.85rem; color: var(--brand); text-decoration: none; font-weight: 600; }
	.page-title { margin: 0; font-size: 1.3rem; }
	.scene { min-width: 0; grid-template-columns: minmax(0, 1fr); background: var(--surface); border-radius: 16px; padding: 16px; box-shadow: 0 2px 10px rgba(14, 29, 51, 0.07); display: grid; gap: 10px; }
	.scene p { margin: 0; }
	h2 { margin: 0; font-size: 1.05rem; }
	.lbl { font-size: 0.8rem; font-weight: 700; color: var(--muted); }
	.muted { color: var(--muted); }
	.small { font-size: 0.78rem; }
	.hint { font-size: 0.82rem; color: var(--muted); text-align: center; }
	.hint.left { text-align: left; }
	.count { display: flex; gap: 12px; align-items: center; }
	.count .big { font-size: 2.4rem; font-weight: 800; color: var(--brand); min-width: 2ch; text-align: center; }
	.count input { font-size: 0.8rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--ink); padding: 1px 4px; }
	.bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: var(--surface-2); }
	.seg.g0 { background: var(--danger); }
	.seg.g1 { background: var(--warn-border); }
	.seg.g2 { background: var(--info-border); }
	.seg.g3 { background: var(--success); }
	.done { font-size: 0.88rem; background: var(--ok-bg); color: var(--ok-ink); border-radius: 10px; padding: 8px 10px; }
	.fonte, .ris { display: flex; justify-content: space-between; align-items: center; gap: 10px; border-top: 1px solid var(--line); padding-top: 8px; }
	.add { min-width: 54px; border: 1px solid var(--brand); background: var(--brand); color: #fff; border-radius: 8px; padding: 6px 10px; font-weight: 700; cursor: pointer; }
	.add:disabled { background: var(--surface-2); color: var(--muted); border-color: var(--line); cursor: default; }
	.cerca { display: grid; gap: 6px; border-top: 1px solid var(--line); padding-top: 8px; }
	.cerca input { padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font-size: 1rem; }
	.toast { font-size: 0.85rem; color: var(--ok-ink); background: var(--ok-bg); border-radius: 8px; padding: 6px 10px; text-align: center; }
	.head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
	.row { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 8px; background: var(--surface-2); }
	.row.ok { opacity: 0.6; }
	.row .lab { flex: 1; min-width: 0; overflow-wrap: anywhere; }
	.dots { letter-spacing: 1px; color: var(--success); font-size: 0.8rem; white-space: nowrap; }
	.x { border: none; background: none; color: var(--muted); cursor: pointer; font-size: 0.9rem; }
	.loop { justify-self: center; font-size: 0.88rem; color: var(--brand); text-decoration: none; font-weight: 600; }
	.storie-btn { justify-self: start; }
	.storie { display: grid; gap: 8px; background: var(--info-bg); color: var(--info-ink); border-radius: 10px; padding: 10px; font-size: 0.86rem; }
	.storie textarea { width: 100%; box-sizing: border-box; border-radius: 8px; border: 1px solid var(--info-border); background: var(--bg); color: var(--ink); padding: 8px; font-size: 0.8rem; }
	.togli { border: 1px solid var(--line); background: var(--surface-2); color: var(--muted); border-radius: 999px; padding: 3px 10px; font-size: 0.78rem; cursor: pointer; }
	.chip { font-size: 0.78rem; color: var(--muted); background: var(--surface-2); border: 1px solid var(--line); border-radius: 999px; padding: 3px 10px; }
	.q-big { font-size: 1.6rem; font-weight: 700; text-align: center; }
	.q-kanji { font-size: 3.4rem; text-align: center; }
	.q-it { font-size: 1.2rem; font-weight: 600; text-align: center; background: var(--surface-2); border-radius: 10px; padding: 10px; }
	.q-mid { font-size: 1.1rem; background: var(--surface-2); border-radius: 10px; padding: 10px; }
	.ans { display: grid; gap: 6px; border-top: 1px solid var(--line); padding-top: 10px; font-size: 0.92rem; }
	.ans .q-big { font-size: 1.3rem; }
	.ex { font-size: 1rem; background: var(--surface-2); border-radius: 8px; padding: 6px 10px; }
	.ans a { color: var(--brand); text-decoration: none; }
	.altre { margin: 0; padding-left: 4px; list-style: none; display: grid; gap: 3px; font-size: 0.86rem; }
	.tts { border: none; background: none; cursor: pointer; font-size: 1rem; }
	.choices { display: grid; gap: 8px; }
	.choice { padding: 10px 12px; border-radius: 10px; border: 1.5px solid var(--line); background: var(--surface-2); color: var(--ink); font-size: 1rem; cursor: pointer; text-align: left; }
	.choice:disabled { cursor: default; }
	.choice.right { border-color: var(--success); background: var(--ok-bg); }
	.choice.wrong { border-color: var(--danger); }
	.note-lv { font-size: 0.85rem; background: var(--info-bg); color: var(--info-ink); border-radius: 8px; padding: 6px 10px; }
	.gancio-box { font-size: 0.88rem; background: var(--warn-bg); color: var(--warn-ink); border-radius: 8px; padding: 6px 10px; }
	.gancio-box summary { cursor: pointer; font-weight: 700; }
	.gancio-box p { white-space: pre-line; }
	.gancio-chiedi { display: grid; gap: 8px; background: var(--warn-bg); color: var(--warn-ink); border-radius: 10px; padding: 10px; font-size: 0.88rem; }
	.gancio-chiedi textarea { width: 100%; box-sizing: border-box; border-radius: 8px; border: 1px solid var(--warn-border); background: var(--bg); color: var(--ink); padding: 8px; font-size: 0.95rem; }
	.row-btn { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
	.good, .bad { flex: 1; max-width: 200px; padding: 12px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 1rem; }
	.good { border: 1.5px solid var(--success); background: var(--ok-bg); color: var(--ok-ink); }
	.bad { border: 1.5px solid var(--danger); background: var(--surface-2); color: var(--danger); }
	.who { font-weight: 700; }
	.scores { display: flex; justify-content: center; gap: 22px; flex-wrap: wrap; }
	.scores div { display: grid; text-align: center; }
	.scores .big { font-size: 1.8rem; font-weight: 800; }
	.scores small { color: var(--muted); font-size: 0.78rem; }
	.pills { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
	.pills button { border: 1px solid var(--line); background: var(--surface-2); color: var(--ink); border-radius: 999px; padding: 5px 14px; font-size: 0.88rem; cursor: pointer; }
	.pills button.on { border-color: var(--brand); background: var(--brand); color: #fff; }
	.mini { padding: 8px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface-2); color: var(--muted); font-size: 0.82rem; cursor: pointer; justify-self: center; }
	.proceed { justify-self: center; padding: 10px 20px; border-radius: 8px; border: 1px solid var(--brand); background: var(--brand); color: #fff; font-weight: 600; cursor: pointer; }
</style>
