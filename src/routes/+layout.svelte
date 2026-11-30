<script lang="ts">
	import { onMount } from 'svelte';
	import { syncAutomatica } from '$lib/db/sync';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { dev } from '$app/environment';
	import '../lib/app.css';
	import { db } from '$lib/db/schema';
	import { importDatabaseFromJson } from '$lib/db/import';
	import { applyAllCorrections } from '$lib/db/corrections';
	import { applySeedMigrations } from '$lib/db/seedMigrations';
	import { maybeEnableDevToolsFromUrl } from '$lib/db/devTools';
	import {
		ensureDefaultObjectives,
		ensureDefaultSettings,
		ensureDefaultStudyGoal
	} from '$lib/db/objectives';
	import { appState } from '$lib/stores.svelte';
	import QuickSearch from '$lib/components/QuickSearch.svelte';
	import { SEED_REVISION, SEED_LOADED_KEY } from '$lib/version';
	import { configureSegmenti } from '$lib/core/tokenizer';
	import type { DatabaseSeed } from '$lib/types/models';

	const { children } = $props();

	// Toast cinture (gameBelts): visibile qualche secondo ovunque, poi sparisce.
	$effect(() => {
		const toast = appState.beltToast;
		if (!toast) return;
		const t = setTimeout(() => {
			if (appState.beltToast === toast) appState.beltToast = null;
		}, 5000);
		return () => clearTimeout(t);
	});

	const SEED_DATA_REVISION = SEED_REVISION;
	// frasi del catalogo già divise in pezzi (scripts/segmenta-frasi.mjs): il tokenizer le preferisce a BudouX
	configureSegmenti(`${base}/segmenti-n5n4.json`);

	const isHome = $derived($page.url.pathname === `${base}/` || $page.url.pathname === `${base}`);
	const hideHeader = $derived(
		$page.url.pathname.startsWith(`${base}/quiz`) && appState.sessionState !== null
	);

	// Guardia: con una sessione quiz attiva, uscire verso la home va confermato.
	function goHome(e: MouseEvent): void {
		if (appState.sessionState) {
			e.preventDefault();
			if (confirm('Hai una sessione quiz in pausa: tornare alla home? (potrai riprenderla da Quiz)')) {
				goto(`${base}/`);
			}
		}
	}

	async function ensureSeedLoaded(): Promise<void> {
		const seedUrl = `${base}/seed-n5n4.json?v=${encodeURIComponent(SEED_DATA_REVISION)}`;
		const response = await fetch(seedUrl, { cache: 'no-store' });
		if (!response.ok) throw new Error('Seed non trovato.');
		const payload = await response.text();

		const counters = await db.counters.count();
		if (counters > 0) {
			const parsed = JSON.parse(payload) as DatabaseSeed;
			await db.words.bulkPut(parsed.words);
			await db.kanji.bulkPut(parsed.kanji);
			await db.grammar.bulkPut(parsed.grammar);
			await db.counters.bulkPut(parsed.counters);
			if (parsed.dialogues?.length) await db.dialogues.bulkPut(parsed.dialogues);
		} else {
			await importDatabaseFromJson(payload);
		}
		// pulizia voci rinominate/rimosse (bulkPut non elimina mai da solo)
		await applySeedMigrations();
		localStorage.setItem(SEED_LOADED_KEY, SEED_DATA_REVISION);
		// le correzioni utente vincono sul seed appena importato
		await applyAllCorrections();
	}

	async function setupServiceWorker(): Promise<void> {
		if (!('serviceWorker' in navigator)) return;
		if (dev) {
			// In dev il SW servirebbe la cache anche a server spento:
			// rimuoviamo eventuali registrazioni residue e le loro cache.
			const registrations = await navigator.serviceWorker.getRegistrations();
			await Promise.all(registrations.map((r) => r.unregister()));
			const keys = await caches.keys();
			await Promise.all(keys.filter((k) => k.startsWith('renkei-')).map((k) => caches.delete(k)));
			return;
		}
		// Se c'era già una versione attiva, il cambio di controller vuol dire che ne
		// è arrivata una nuova: la pagina però ha ancora i file vecchi → avviso.
		const giaAttivo = !!navigator.serviceWorker.controller;
		navigator.serviceWorker.addEventListener('controllerchange', () => {
			if (giaAttivo) appState.nuovaVersione = true;
		});
		const reg = await navigator.serviceWorker.register(`${base}/service-worker.js`);
		// tornando sull'app (dal telefono in tasca) controlla se c'è una versione nuova
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') reg.update().catch(() => {});
		});
	}

	onMount(async () => {
		setupServiceWorker().catch((e) => console.error('Errore service worker:', e));
		maybeEnableDevToolsFromUrl();
		if (appState.initialized) return;
		try {
			await ensureSeedLoaded();
			await ensureDefaultObjectives();
			await ensureDefaultSettings();
			await ensureDefaultStudyGoal();

			const [settings, goal, profile] = await Promise.all([
				db.app_settings.get('default'),
				db.study_goals.get('default'),
				db.user_profile.get('default')
			]);

			if (settings) appState.settings = settings;
			if (goal) appState.studyGoal = goal;
			if (profile) appState.userProfile = profile;

			appState.initialized = true;
			// ☁️ sincronizzazione tra dispositivi (se collegata): all'apertura e al ritorno
			syncAutomatica();
			document.addEventListener('visibilitychange', () => {
				if (document.visibilityState === 'visible') syncAutomatica();
			});
			// dopo una sincronizzazione, ricarica impostazioni/obiettivi/profilo in memoria
			window.addEventListener('renkei-sync', async () => {
				const [s2, g2, p2] = await Promise.all([db.app_settings.get('default'), db.study_goals.get('default'), db.user_profile.get('default')]);
				if (s2) appState.settings = s2;
				if (g2) appState.studyGoal = g2;
				if (p2) appState.userProfile = p2;
			});
		} catch (e) {
			console.error('Errore inizializzazione:', e);
		}
	});
</script>

<div class="app-shell">
	{#if !hideHeader && !isHome}
		<header class="app-header">
			<a class="brand" href="{base}/" onclick={goHome}>
				<img class="brand-logo" src="{base}/renkei-logo.svg" alt="" />
				<span class="brand-name">Renkei</span>
			</a>
			<span class="header-right">
				<button class="header-search" onclick={() => (appState.quickSearchOpen = true)} title="Cerca una parola (tasto /)">🔍</button>
				{#if appState.sessionState}
					<a class="back-to-quiz" href="{base}/quiz{appState.sessionState?.weak ? '?deboli=1' : ''}">⏸️ Torna al quiz</a>
				{/if}
			</span>
		</header>
	{/if}
	{@render children()}
	<QuickSearch bind:open={appState.quickSearchOpen} />

	{#if appState.nuovaVersione}
		<div class="nuova-versione" role="status">
			<span>🔄 Nuova versione di Renkei</span>
			<button onclick={() => location.reload()}>Ricarica</button>
		</div>
	{/if}

	{#if appState.beltToast}
		<div class="belt-toast" role="status">
			{#each appState.beltToast.messages as msg (msg)}
				<p class="belt-toast-line">{msg}</p>
			{/each}
		</div>
	{/if}
</div>

<style>
	.nuova-versione {
		position: fixed; left: 50%; top: 10px; transform: translateX(-50%); z-index: 100;
		display: flex; align-items: center; gap: 10px; padding: 8px 12px;
		background: #184ca7; color: #fff; border-radius: 12px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); font-size: 0.9rem;
	}
	.nuova-versione button { background: #fff; color: #184ca7; border: 0; border-radius: 8px; padding: 5px 10px; font-weight: 700; cursor: pointer; }

	.app-header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		text-decoration: none;
		color: var(--ink);
		font-weight: 800;
		font-size: 1.05rem;
	}

	.brand-logo {
		width: 26px;
		height: 26px;
	}

	.belt-toast {
		position: fixed;
		left: 50%;
		bottom: 24px;
		transform: translateX(-50%);
		z-index: 90;
		background: var(--ink);
		color: var(--surface);
		border-radius: 12px;
		padding: 12px 18px;
		box-shadow: 0 6px 20px rgba(14, 29, 51, 0.35);
		display: grid;
		gap: 4px;
		max-width: min(90vw, 420px);
		text-align: center;
		animation: belt-pop 0.25s ease-out;
	}

	.belt-toast-line {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 700;
	}

	@keyframes belt-pop {
		from {
			opacity: 0;
			transform: translateX(-50%) translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateX(-50%) translateY(0);
		}
	}

	.header-right { display: inline-flex; align-items: center; gap: 8px; }
	.header-search {
		padding: 4px 10px;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--surface);
		font-size: 1rem;
		cursor: pointer;
	}
	.header-search:hover { border-color: var(--brand); }

	.back-to-quiz {
		padding: 6px 14px;
		border-radius: 8px;
		background: var(--brand);
		color: #fff;
		font-size: 0.82rem;
		font-weight: 700;
		text-decoration: none;
	}
</style>
