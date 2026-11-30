<script lang="ts">
	import { onMount } from 'svelte';
	import { db } from '$lib/db/schema';
	import { listCorrections } from '$lib/db/corrections';
	import { base } from '$app/paths';
	import { appState } from '$lib/stores.svelte';
	import { DRILL_FORMS, DEFAULT_KNOWN_FORMS } from '$lib/core/conjugation';
	import { LOCALE_OVERRIDE_KEY } from '$lib/core/i18n';
	import { SEED_REVISION, SEED_LOADED_KEY } from '$lib/version';
	import { BUILD_ID } from '$lib/buildInfo';
	import { DEFAULT_NEW_CARDS_PER_DAY } from '$lib/core/dailyNewCards';
	import { advanceDays, devToolsEnabled } from '$lib/db/devTools';
	import { listBugReports, addBugReport, removeBugReport, exportBugReports, type BugReport } from '$lib/core/bugReports';
	import { impostaTema, leggiTema, type Tema } from '$lib/core/tema';
	import { sincronizza, tokenSync, impostaToken, ultimoSync, ErroreSync } from '$lib/db/sync';

	// ☁️ Sincronizzazione tra dispositivi (Gist segreto dell'utente)
	let syncToken = $state('');
	let syncCollegato = $state(false);
	let syncStato = $state<'idle' | 'corso' | 'ok' | 'errore'>('idle');
	let syncMsg = $state('');
	let syncUltimo = $state(0);
	$effect(() => {
		syncCollegato = !!tokenSync();
		syncUltimo = ultimoSync();
	});
	async function syncOra(): Promise<void> {
		syncStato = 'corso';
		syncMsg = '';
		try {
			const r = await sincronizza();
			syncStato = 'ok';
			syncMsg = r.cambiati > 0 ? `Sincronizzato: ${r.cambiati} voci aggiornate su questo dispositivo.` : 'Sincronizzato: già tutto allineato.';
			syncUltimo = ultimoSync();
		} catch (e) {
			syncStato = 'errore';
			syncMsg = e instanceof ErroreSync ? e.message : 'Non riesco a raggiungere GitHub: controlla la connessione e riprova.';
		}
	}
	async function syncCollega(): Promise<void> {
		if (!syncToken.trim()) return;
		impostaToken(syncToken.trim());
		syncToken = '';
		syncCollegato = true;
		await syncOra();
		if (syncStato === 'errore') {
			impostaToken('');
			syncCollegato = false;
		}
	}
	function syncScollega(): void {
		impostaToken('');
		syncCollegato = false;
		syncStato = 'idle';
		syncMsg = 'Scollegato. I dati restano su questo dispositivo e nel tuo Gist.';
	}

	let saving = $state(false);
	let tema = $state<Tema>('sistema');
	onMount(() => (tema = leggiTema()));
	let saved = $state(false);
	let devTools = $state(false);
	let advancing = $state(false);
	let advancedMsg = $state('');
	let bugText = $state('');
	let bugSaved = $state(false);
	let bugReports = $state<BugReport[]>([]);

	function saveBug(): void {
		if (!bugText.trim()) return;
		addBugReport(bugText, 'impostazioni');
		bugText = '';
		bugReports = listBugReports();
		bugSaved = true;
		setTimeout(() => (bugSaved = false), 2500);
	}
	function deleteBug(id: string): void {
		removeBugReport(id);
		bugReports = listBugReports();
	}
	const loadedSeed = typeof localStorage !== 'undefined' ? localStorage.getItem(SEED_LOADED_KEY) : null;

	const verbForms = DRILL_FORMS.filter((f) => f.category === 'verb');
	const adjectiveForms = DRILL_FORMS.filter((f) => f.category === 'adjective');

	function knownForms(): string[] {
		return appState.settings.forme_note ?? DEFAULT_KNOWN_FORMS;
	}

	function isKnown(key: string): boolean {
		return knownForms().includes(key);
	}

	function toggleForm(key: string): void {
		const current = knownForms();
		appState.settings.forme_note = current.includes(key)
			? current.filter((k) => k !== key)
			: [...current, key];
	}

	async function changeLanguage(e: Event): Promise<void> {
		const value = (e.target as HTMLSelectElement).value as 'auto' | 'it' | 'en';
		appState.settings.lingua_contenuti = value;
		if (value === 'auto') localStorage.removeItem(LOCALE_OVERRIDE_KEY);
		else localStorage.setItem(LOCALE_OVERRIDE_KEY, value);
		await save();
		// la lingua è letta all'avvio da molti componenti: ricarica per applicarla
		location.reload();
	}

	const settings = $derived(appState.settings);

	async function save(): Promise<void> {
		saving = true;
		try {
			// $state.snapshot: Dexie non sa clonare i proxy di Svelte 5
			// (forme_note è un array reattivo) — serve la copia piatta.
			const updated = { ...$state.snapshot(appState.settings), updated_at: Date.now() };
			await db.app_settings.put(updated);
			appState.settings = updated;
			saved = true;
			setTimeout(() => (saved = false), 2000);
		} catch (e) {
			console.error('Salvataggio impostazioni fallito:', e);
			alert('Salvataggio fallito: ' + e);
		} finally {
			saving = false;
		}
	}

	async function resetProgress(): Promise<void> {
		if (!confirm('Eliminare TUTTI i progressi SRS? Questa azione è irreversibile.')) return;
		await db.srs_progress.clear();
		// Azzera anche il budget giornaliero di carte nuove: dopo il wipe TUTTO è
		// "mai visto" e passa dal razionamento — col contatore di oggi già speso
		// il quiz direbbe subito "tutto fatto per oggi".
		const profile = appState.userProfile ? $state.snapshot(appState.userProfile) : null;
		if (profile) {
			const updated = { ...profile, nuove_oggi: 0, updated_at: Date.now() };
			await db.user_profile.put(updated);
			appState.userProfile = updated;
		}
		alert('Progressi SRS eliminati.');
	}

	async function advance(days: number): Promise<void> {
		advancing = true;
		advancedMsg = '';
		try {
			const { shifted } = await advanceDays(days);
			advancedMsg = `Avanzato di ${days} giorn${days === 1 ? 'o' : 'i'} (${shifted} carte). Ricarico…`;
			setTimeout(() => location.reload(), 700);
		} catch (e) {
			advancedMsg = 'Errore: ' + e;
			advancing = false;
		}
	}

	async function exportBundle(): Promise<void> {
		const [words, kanji, grammar, srsProgress, courses, lessons] = await Promise.all([
			db.words.toArray(),
			db.kanji.toArray(),
			db.grammar.toArray(),
			db.srs_progress.toArray(),
			db.course_datasets.toArray(),
			db.course_lessons.toArray()
		]);

		const bundle = { versione: '1.0', esportato_il: Date.now(), words, kanji, grammar, srsProgress, courses, lessons };
		const blob = new Blob([JSON.stringify(bundle)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `renkei-bundle-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	// contatore per il link alla pagina Correzioni
	let correctionsCount = $state(0);
	onMount(async () => {
		correctionsCount = (await listCorrections()).length;
		devTools = devToolsEnabled();
		bugReports = listBugReports();
	});
</script>

<h1 class="page-title">Impostazioni</h1>

<section class="section-card">
	<p class="card-title">Sessione quiz</p>

	<label class="setting-row">
		<span>Durata sessione (minuti)</span>
		<input
			type="number"
			min="1"
			max="60"
			class="num-input"
			bind:value={appState.settings.session_duration_minutes}
		/>
	</label>

	<label class="setting-row">
		<span>Auto-avanza dopo risposta (ms)</span>
		<input
			type="number"
			min="500"
			max="10000"
			step="500"
			class="num-input"
			bind:value={appState.settings.auto_next_delay_ms}
		/>
	</label>

	<label class="setting-row">
		<span>Timeout risposta (ms)</span>
		<input
			type="number"
			min="5000"
			max="60000"
			step="1000"
			class="num-input"
			bind:value={appState.settings.max_answer_time_ms}
		/>
	</label>

	<label class="setting-row">
		<span>Il timer di sessione continua in "Approfondisci"</span>
		<input type="checkbox" bind:checked={appState.settings.session_timer_runs_in_detail} />
	</label>

	<label class="setting-row">
		<span>Tema<br /><small class="hint-text">Chiaro o scuro; «sistema» segue l'impostazione del telefono. Vale solo su questo dispositivo.</small></span>
		<select class="num-input" value={tema} onchange={(e) => { tema = (e.currentTarget as HTMLSelectElement).value as Tema; impostaTema(tema); }}>
			<option value="sistema">Sistema</option>
			<option value="chiaro">Chiaro</option>
			<option value="scuro">Scuro</option>
		</select>
	</label>

	<label class="setting-row">
		<span>La tua voce (nei giochi)<br /><small class="hint-text">L'interlocutore parla con la voce dell'altro sesso.</small></span>
		<select class="num-input" bind:value={appState.settings.voce_utente}>
			<option value="femminile">Femminile</option>
			<option value="maschile">Maschile</option>
		</select>
	</label>

	<label class="setting-row">
		<span>Il mio livello<br /><small class="hint-text">Nelle frasi cliccabili i kanji oltre questo livello hanno la lettura sopra (furigana) e le parole oltre il livello sono sottolineate a puntini: toccale per il significato. «Tutti» = nessun aiuto.</small></span>
		<select class="num-input" value={appState.settings.livello_kanji ?? 'N4'} onchange={(e) => (appState.settings.livello_kanji = (e.target as HTMLSelectElement).value as 'N5' | 'N4' | 'N3' | 'tutti')}>
			<option value="N5">Solo N5</option>
			<option value="N4">N5 + N4</option>
			<option value="N3">Fino a N3</option>
			<option value="tutti">Tutti</option>
		</select>
	</label>

	<label class="setting-row">
		<span>Furigana per kanji avanzati<br /><small class="hint-text">Nel quiz "produci la parola", se la parola contiene un kanji di livello più alto del suo, mostra la lettura in aiuto.</small></span>
		<input type="checkbox" bind:checked={appState.settings.furigana_kanji_avanzati} />
	</label>

	<label class="setting-row">
		<span>Mostra i furigana<br /><small class="hint-text">La lettura sopra i kanji nei dialoghi e negli esempi di grammatica. Spegnili per allenare la lettura senza aiuto (i testi restano, sparisce solo la lettura sopra).</small></span>
		<input type="checkbox" checked={appState.settings.furigana_visibile ?? true} onchange={(e) => (appState.settings.furigana_visibile = (e.target as HTMLInputElement).checked)} />
	</label>

	<label class="setting-row">
		<span>📅 Studia una volta al giorno<br /><small class="hint-text">Ogni carta torna al massimo una volta al giorno: dopo una risposta giusta il prossimo ripasso è a domani. Spegnilo per i ripassi ravvicinati (10/60 min) e poter tornare più volte in giornata.</small></span>
		<input type="checkbox" checked={appState.settings.ripasso_una_volta_al_giorno ?? true} onchange={(e) => (appState.settings.ripasso_una_volta_al_giorno = (e.target as HTMLInputElement).checked)} />
	</label>

	<label class="setting-row">
		<span>Carte nuove al giorno<br /><small class="hint-text">Quante parole/kanji/grammatica MAI viste entrano in circolo ogni giorno. I ripassi già dovuti restano sempre illimitati — questo limite serve solo a far scendere il contatore invece di farlo crescere sempre.</small></span>
		<input
			type="number"
			min="5"
			max="100"
			step="5"
			class="num-input"
			value={appState.settings.nuove_carte_al_giorno ?? DEFAULT_NEW_CARDS_PER_DAY}
			oninput={(e) => (appState.settings.nuove_carte_al_giorno = Number((e.target as HTMLInputElement).value))}
		/>
	</label>

	<button class="btn-primary" onclick={save} disabled={saving}>
		{saving ? 'Salvataggio…' : saved ? '✅ Salvato!' : 'Salva impostazioni'}
	</button>
</section>

<section class="section-card">
	<p class="card-title">Lingua dei contenuti</p>
	<label class="setting-row">
		<span>Significati e spiegazioni</span>
		<select class="num-input" value={appState.settings.lingua_contenuti ?? 'auto'} onchange={changeLanguage}>
			<option value="auto">Automatica (browser)</option>
			<option value="it">Italiano (sperimentale)</option>
			<option value="en">English</option>
		</select>
	</label>
	<p class="hint-text">La traduzione italiana dei contenuti è in lavorazione (dal giapponese). Se qualcosa non convince, torna a English. Il cambio ricarica l'app.</p>
</section>

<section class="section-card">
	<p class="card-title">Coniugazioni che conosco</p>
	<p class="hint-text">Il drill "Mettimi alla prova" chiede solo le forme spuntate. Spunta quelle che hai già studiato.</p>

	<p class="forms-group-title">Verbi</p>
	<div class="forms-grid">
		{#each verbForms as form (form.key)}
			<label class="form-check">
				<input type="checkbox" checked={isKnown(form.key)} onchange={() => toggleForm(form.key)} />
				<span>{form.label}</span>
			</label>
		{/each}
	</div>

	<p class="forms-group-title">Aggettivi</p>
	<div class="forms-grid">
		{#each adjectiveForms as form (form.key)}
			<label class="form-check">
				<input type="checkbox" checked={isKnown(form.key)} onchange={() => toggleForm(form.key)} />
				<span>{form.label}</span>
			</label>
		{/each}
	</div>

	<button class="btn-primary" onclick={save} disabled={saving}>
		{saving ? 'Salvataggio…' : saved ? '✅ Salvato!' : 'Salva impostazioni'}
	</button>
</section>

<section class="section-card">
	<p class="card-title">☁️ Sincronizza tra dispositivi</p>
	{#if syncCollegato}
		<p class="hint-text">Collegato. Progressi, note e ganci, Sprint, cinture e storico delle prove si uniscono in un tuo Gist segreto su GitHub, all'apertura dell'app e quando ci torni (al massimo ogni 2 minuti).{syncUltimo ? ` Ultima: ${new Date(syncUltimo).toLocaleString('it-IT')}.` : ''}</p>
		<div class="data-actions">
			<button class="btn-outline" disabled={syncStato === 'corso'} onclick={syncOra}>{syncStato === 'corso' ? '☁️ Sincronizzo…' : '☁️ Sincronizza ora'}</button>
			<button class="btn-outline" onclick={syncScollega}>Scollega questo dispositivo</button>
		</div>
	{:else}
		<p class="hint-text">Per avere gli stessi dati sul telefono e sul computer. Serve un <strong>token GitHub</strong> con il solo permesso «gist»: <a href="https://github.com/settings/tokens/new?scopes=gist&description=Renkei%20sync" target="_blank" rel="noopener">crealo qui</a> (scadenza a piacere, spunta solo «gist»), copialo e incollalo qui sotto. Fallo su ogni dispositivo, con lo stesso account GitHub. Il token resta solo su questo dispositivo.</p>
		<div class="data-actions">
			<input class="sync-input" type="password" autocomplete="off" placeholder="ghp_…" bind:value={syncToken} />
			<button class="btn-outline" disabled={!syncToken.trim() || syncStato === 'corso'} onclick={syncCollega}>{syncStato === 'corso' ? 'Collego…' : '🔗 Collega e sincronizza'}</button>
		</div>
	{/if}
	{#if syncMsg}<p class="hint-text" class:sync-err={syncStato === 'errore'}>{syncMsg}</p>{/if}
	<p class="hint-text">Non si sincronizzano il catalogo e i corsi importati (si caricano su ogni dispositivo). «Azzera progressi» su un dispositivo non cancella quelli già sincronizzati.</p>
</section>

<section class="section-card">
	<p class="card-title">Dati</p>

	<div class="data-actions">
		<a class="btn-outline corr-link" href="{base}/correzioni">
			✏️ Le mie correzioni ({correctionsCount})
		</a>
		<p class="hint-text">Le modifiche fatte dalle schede: pagina dedicata per vederle, esportarle e rimuoverle.</p>
		<button class="btn-outline" onclick={exportBundle}>
			📦 Esporta bundle completo
		</button>
		<p class="hint-text">Esporta parole, kanji, grammatica, corsi e progressi SRS in un file JSON. Puoi reimportarlo su un altro dispositivo.</p>
	</div>

	<div class="danger-zone">
		<p class="card-title danger-title">Zona pericolosa</p>
		<button class="btn-danger" onclick={resetProgress}>
			🗑 Azzera progressi SRS
		</button>
		<p class="hint-text">Elimina tutto il progresso di memorizzazione. Il vocabolario rimane.</p>
	</div>
</section>

{#if devTools}
<section class="section-card">
	<p class="card-title">🧪 Strumenti di test</p>
	<p class="hint-text">Avanza il tempo percepito dall'app per collaudare le statistiche e la tenuta dell'SRS senza aspettare davvero: i ripassi dovuti nei prossimi giorni diventano dovuti ora e il budget di carte nuove si libera. Non tocca stage, mastery o errori. Attivo perché hai aperto con <code>?dev=1</code>.</p>
	<div class="data-actions">
		<button class="btn-outline" onclick={() => advance(1)} disabled={advancing}>⏩ Avanza di 1 giorno</button>
		<button class="btn-outline" onclick={() => advance(7)} disabled={advancing}>⏩⏩ Avanza di 7 giorni</button>
		{#if advancedMsg}<p class="hint-text">{advancedMsg}</p>{/if}
	</div>
</section>
{/if}

<section class="section-card">
	<p class="card-title">Informazioni</p>
	<p class="info-text">連携 Renkei — Studio giapponese JLPT</p>
	<div class="setting-row"><span>Build app</span><strong>{BUILD_ID}</strong></div>
	<div class="setting-row"><span>Versione dati (attesi)</span><strong>{SEED_REVISION}</strong></div>
	<div class="setting-row">
		<span>Dati caricati</span>
		<strong class:stale={loadedSeed !== SEED_REVISION}>{loadedSeed ?? '—'}</strong>
	</div>
	{#if loadedSeed && loadedSeed !== SEED_REVISION}
		<p class="hint-text">⚠️ Dati non aggiornati: ricarica l'app (refresh) per importare la versione {SEED_REVISION}.</p>
	{/if}
	<p class="hint-text">Dati archiviati localmente nel browser (IndexedDB). Nessun account richiesto.</p>
</section>

<section class="section-card">
	<p class="card-title">🐛 Segnala un problema</p>
	<p class="hint-text">Errore dell'app? Scrivilo qui (per gli errori nei dati usa ✏️ Correggi nelle schede). Le segnalazioni restano sul dispositivo: quando vuoi le esporti in un file e lo mandi come fai con le correzioni.</p>
	<textarea class="bug-input" rows="3" placeholder="Cosa è successo? Dove? Cosa ti aspettavi?" bind:value={bugText}></textarea>
	<div class="data-actions">
		<button class="btn-primary" onclick={saveBug} disabled={!bugText.trim()}>Salva segnalazione</button>
		{#if bugReports.length > 0}
			<button class="btn-outline" onclick={exportBugReports}>📤 Esporta ({bugReports.length})</button>
		{/if}
	</div>
	{#if bugSaved}<p class="hint-text">✓ Salvata. Esportala quando vuoi mandarla.</p>{/if}
	{#if bugReports.length > 0}
		<div class="bug-list">
			{#each bugReports as r (r.id)}
				<div class="bug-row">
					<span class="bug-text">{r.testo.slice(0, 80)}{r.testo.length > 80 ? '…' : ''}</span>
					<button class="bug-del" title="Elimina" onclick={() => deleteBug(r.id)}>🗑</button>
				</div>
			{/each}
		</div>
	{/if}
</section>

<style>
	.page-title { margin: 0 0 4px; font-size: 1.2rem; font-weight: 700; }

	.forms-group-title {
		margin: 6px 0 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.forms-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 6px;
	}

	.form-check {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.82rem;
		cursor: pointer;
	}

	.form-check input { accent-color: var(--brand); }

	.section-card {
		background: var(--surface);
		border-radius: 16px;
		padding: 18px;
		box-shadow: 0 2px 10px rgba(14,29,51,0.07);
		display: grid;
		gap: 14px;
	}

	.card-title {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		margin: 0;
	}

	.setting-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.88rem;
		gap: 12px;
	}

	.bug-input {
		width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 10px;
		border: 1.5px solid var(--line); background: var(--surface); color: var(--ink);
		font-size: 0.9rem; font-family: inherit; resize: vertical;
	}
	.bug-input:focus { outline: none; border-color: var(--brand); }
	.bug-list { display: grid; gap: 6px; }
	.bug-row {
		display: flex; align-items: center; gap: 8px; font-size: 0.82rem;
		background: var(--surface-2); border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px;
	}
	.bug-text { flex: 1; overflow-wrap: anywhere; }
	.bug-del { border: none; background: none; cursor: pointer; font-size: 0.9rem; }

	.num-input {
		width: 80px;
		padding: 6px 10px;
		border-radius: 8px;
		border: 1.5px solid var(--line);
		font-size: 0.9rem;
		text-align: center;
		color: var(--ink);
		background: var(--surface-2);
	}

	.num-input:focus { outline: none; border-color: var(--brand); }

	.btn-primary {
		padding: 10px 20px;
		border-radius: 10px;
		background: var(--brand);
		color: #fff;
		border: none;
		font-size: 0.9rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn-primary:disabled { opacity: 0.5; cursor: default; }
	.btn-primary:hover:not(:disabled) { opacity: 0.88; }

	.data-actions { display: grid; gap: 8px; }

	.btn-outline {
		padding: 10px 16px;
		border-radius: 10px;
		border: 1.5px solid var(--brand);
		background: #eef2ff;
		color: var(--brand);
		font-size: 0.88rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn-outline:hover { background: var(--brand); color: #fff; }

	.danger-zone {
		padding: 14px;
		border-radius: 10px;
		border: 1px solid #fecaca;
		background: #fff5f5;
		display: grid;
		gap: 8px;
	}

	.danger-title { color: var(--danger) !important; }

	.btn-danger {
		padding: 8px 16px;
		border-radius: 8px;
		border: 1.5px solid var(--danger);
		background: #fee2e2;
		color: var(--danger);
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn-danger:hover { background: var(--danger); color: #fff; }

	.hint-text { font-size: 0.73rem; color: var(--muted); margin: 0; }
	.info-text { font-size: 0.9rem; font-weight: 600; margin: 0; }
	.stale { color: var(--danger); }
	.sync-input { flex: 1; min-width: 0; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); font: inherit; }
	.sync-err { color: var(--danger); }
</style>
