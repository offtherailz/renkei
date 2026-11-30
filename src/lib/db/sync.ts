// ☁️ Sincronizzazione tra dispositivi — lettura/scrittura dei dati locali e
// archivio remoto. Oggi l'archivio è un Gist SEGRETO di GitHub dell'utente,
// raggiunto col SUO token (solo permesso «gist», salvato solo su questo
// dispositivo). Per passare a Firebase/Cloudflare basta un altro `Archivio`.
import { db } from './schema';
import { SYNC_VERSIONE, TABELLE_SYNC, contaCambi, unisci, type Istantanea, type SprintSync, type TabellaSync } from '$lib/core/sync';

const K_TOKEN = 'renkei_sync_token';
const K_GIST = 'renkei_sync_gist';
const K_ULTIMO = 'renkei_sync_ultimo';
const K_BELTS = 'renkei_game_belts';
const K_SCORES = 'renkei_game_highscores';
const K_STORICO = 'esame:storico:v1';
const P_SPRINT = 'renkei_sprint_v1';

const lsGet = <T,>(k: string): T | undefined => {
	try {
		const v = localStorage.getItem(k);
		return v ? (JSON.parse(v) as T) : undefined;
	} catch {
		return undefined;
	}
};
const lsSet = (k: string, v: unknown) => {
	try {
		localStorage.setItem(k, JSON.stringify(v));
	} catch {
		/* storage pieno */
	}
};

export const tokenSync = (): string => {
	try {
		return localStorage.getItem(K_TOKEN) ?? '';
	} catch {
		return '';
	}
};
export function impostaToken(t: string): void {
	try {
		if (t) localStorage.setItem(K_TOKEN, t.trim());
		else {
			localStorage.removeItem(K_TOKEN);
			localStorage.removeItem(K_GIST);
		}
	} catch {
		/* niente storage */
	}
}
export const ultimoSync = (): number => Number(lsGet<number>(K_ULTIMO) ?? 0);

export async function leggiLocale(): Promise<Istantanea> {
	const dbOut: Istantanea['db'] = {};
	for (const t of Object.keys(TABELLE_SYNC) as TabellaSync[]) {
		try {
			dbOut[t] = (await (db as unknown as Record<string, { toArray(): Promise<Record<string, unknown>[]> }>)[t]!.toArray()) ?? [];
		} catch {
			/* tabella assente in questa versione */
		}
	}
	const sprint: Record<string, SprintSync> = {};
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i)!;
			if (k.startsWith(P_SPRINT)) {
				const v = lsGet<SprintSync>(k);
				if (v) sprint[k.slice(P_SPRINT.length)] = v;
			}
		}
	} catch {
		/* niente storage */
	}
	return { v: SYNC_VERSIONE, at: Date.now(), db: dbOut, ls: { belts: lsGet(K_BELTS) ?? {}, scores: lsGet(K_SCORES) ?? {}, sprint, storicoEsame: lsGet(K_STORICO) ?? [] } };
}

export async function scriviLocale(ist: Istantanea): Promise<void> {
	for (const [t, rows] of Object.entries(ist.db) as [TabellaSync, Record<string, unknown>[]][]) {
		if (!rows?.length) continue;
		try {
			await (db as unknown as Record<string, { bulkPut(r: unknown[]): Promise<unknown> }>)[t]!.bulkPut(rows);
		} catch (e) {
			console.warn('sync: tabella', t, e);
		}
	}
	if (ist.ls.belts) lsSet(K_BELTS, ist.ls.belts);
	if (ist.ls.scores) lsSet(K_SCORES, ist.ls.scores);
	if (ist.ls.storicoEsame) lsSet(K_STORICO, ist.ls.storicoEsame);
	for (const [amb, s] of Object.entries(ist.ls.sprint ?? {})) lsSet(P_SPRINT + amb, s);
}

// ── Archivio remoto ──
export interface Archivio {
	leggi(): Promise<Istantanea | null>;
	scrivi(ist: Istantanea): Promise<void>;
}

const API = 'https://api.github.com';
const DESCR = 'renkei-sync (dati di studio di Renkei, non modificare)';
const FILE = 'renkei-sync.json';

export class ErroreSync extends Error {}

export function archivioGist(token: string, f: typeof fetch = fetch): Archivio {
	const h = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
	const chiama = async (url: string, init: RequestInit = {}) => {
		const r = await f(url, { ...init, headers: { ...h, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
		if (r.status === 401) throw new ErroreSync('Token non valido o scaduto.');
		if (r.status === 403 || r.status === 404) throw new ErroreSync('Il token non ha il permesso «gist».');
		if (!r.ok) throw new ErroreSync(`GitHub ha risposto ${r.status}.`);
		return r.json();
	};
	let gistId = lsGet<string>(K_GIST);
	async function trova(): Promise<string | null> {
		if (gistId) return gistId;
		const lista = (await chiama(`${API}/gists?per_page=100`)) as { id: string; description: string }[];
		const g = lista.find((x) => x.description === DESCR);
		if (g) {
			gistId = g.id;
			lsSet(K_GIST, g.id);
		}
		return g?.id ?? null;
	}
	return {
		async leggi() {
			const id = await trova();
			if (!id) return null;
			let g: { files: Record<string, { content?: string; truncated?: boolean; raw_url?: string }> };
			try {
				g = await chiama(`${API}/gists/${id}`);
			} catch (e) {
				// il gist salvato non c'è più: lo si ricrea alla scrittura
				if (e instanceof ErroreSync && e.message.includes('permesso')) {
					gistId = undefined;
					localStorage.removeItem(K_GIST);
					return null;
				}
				throw e;
			}
			const file = g.files[FILE];
			if (!file) return null;
			const testo = file.truncated && file.raw_url ? await (await f(file.raw_url)).text() : (file.content ?? '');
			const ist = JSON.parse(testo) as Istantanea;
			return ist?.v === SYNC_VERSIONE ? ist : null;
		},
		async scrivi(ist) {
			const body = { files: { [FILE]: { content: JSON.stringify(ist) } } };
			const id = await trova();
			if (id) await chiama(`${API}/gists/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
			else {
				const g = (await chiama(`${API}/gists`, { method: 'POST', body: JSON.stringify({ ...body, description: DESCR, public: false }) })) as { id: string };
				gistId = g.id;
				lsSet(K_GIST, g.id);
			}
		}
	};
}

// ── Sincronizza: leggi remoto → unisci → scrivi qui e là ──
let inCorso: Promise<{ cambiati: number }> | null = null;
export function sincronizza(archivio?: Archivio): Promise<{ cambiati: number }> {
	if (inCorso) return inCorso;
	const token = tokenSync();
	const a = archivio ?? (token ? archivioGist(token) : null);
	if (!a) return Promise.reject(new ErroreSync('Sincronizzazione non collegata.'));
	inCorso = (async () => {
		const locale = await leggiLocale();
		const remota = await a.leggi();
		const unita = unisci(locale, remota, ultimoSync() === 0);
		const cambiati = contaCambi(locale, unita);
		if (cambiati > 0 || JSON.stringify(unita.ls) !== JSON.stringify(locale.ls)) await scriviLocale(unita);
		await a.scrivi(unita);
		lsSet(K_ULTIMO, Date.now());
		if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('renkei-sync', { detail: { cambiati } }));
		return { cambiati };
	})().finally(() => (inCorso = null));
	return inCorso;
}

// Automatica: all'apertura e quando l'app torna in primo piano, al massimo ogni 2 minuti.
export function syncAutomatica(): void {
	if (!tokenSync() || Date.now() - ultimoSync() < 120_000) return;
	sincronizza().catch((e) => console.warn('sync automatica:', e));
}
