// ☁️ Sincronizzazione tra dispositivi — la parte PURA: com'è fatta una «istantanea»
// dei dati dell'utente e come si uniscono due istantanee senza perdere niente.
// Il «dove» (Gist GitHub oggi; domani Firebase, Cloudflare…) sta in syncGist.ts:
// questo file non sa niente di rete. Test in sync.test.ts.
//
// Regole di unione:
//  · righe con id (progressi SRS, note, obiettivi, correzioni, impostazioni…):
//    per ogni id vince la più recente (updated_at);
//  · storico sessioni e prove d'esame: unione (non si perde nessuna sessione);
//  · cinture e record: il massimo per gioco;
//  · Sprint: unione delle voci (la più recente vince), le voci tolte restano tolte
//    (lapide con data: vale se è più recente dell'ultima modifica della voce).

export const SYNC_VERSIONE = 1;

// Tabelle IndexedDB dei DATI DELL'UTENTE (non il catalogo né i corsi importati)
// con la chiave primaria di ciascuna.
export const TABELLE_SYNC = {
	srs_progress: 'id_item',
	user_personalization: 'id_item',
	user_profile: 'id',
	study_goals: 'id',
	study_tasks: 'id',
	study_objectives: 'id',
	app_settings: 'id',
	user_corrections: 'id',
	study_sessions: 'id'
} as const;
export type TabellaSync = keyof typeof TABELLE_SYNC;

type Riga = Record<string, unknown>;

export interface Istantanea {
	v: number;
	at: number; // quando è stata fatta
	db: Partial<Record<TabellaSync, Riga[]>>;
	ls: {
		belts?: Record<string, { played: number; clean: number; epic?: number }>;
		scores?: Record<string, number>;
		sprint?: Record<string, SprintSync>; // per ambiente (base path)
		storicoEsame?: unknown[];
	};
}

export interface SprintSync {
	esame: string;
	items: { key: string; aggiunta: number; ultima?: number; [k: string]: unknown }[];
	giro?: number;
	tolti?: Record<string, number>; // key → quando è stata tolta
}

const ts = (r: Riga) => (typeof r.updated_at === 'number' ? r.updated_at : 0);

// Per id: vince la riga più recente.
export function unisciRighe(a: Riga[] = [], b: Riga[] = [], chiave: string, quando: (r: Riga) => number = ts): Riga[] {
	const m = new Map<string, Riga>();
	for (const r of [...a, ...b]) {
		const k = String(r[chiave]);
		const prima = m.get(k);
		if (!prima || quando(r) > quando(prima)) m.set(k, r);
	}
	return [...m.values()];
}

// Il profilo è uno solo: i contatori non devono mai tornare indietro.
function unisciProfilo(a: Riga[] = [], b: Riga[] = []): Riga[] {
	const [x, y] = [a[0], b[0]];
	if (!x || !y) return x ? [x] : y ? [y] : [];
	const piuNuovo = ts(x) >= ts(y) ? x : y;
	const out: Riga = { ...piuNuovo };
	for (const k of ['xp_totali', 'livello', 'streak_giorni']) {
		const vx = x[k];
		const vy = y[k];
		if (typeof vx === 'number' && typeof vy === 'number') out[k] = Math.max(vx, vy);
	}
	const bx = Array.isArray(x.badge_sbloccati) ? (x.badge_sbloccati as string[]) : [];
	const by = Array.isArray(y.badge_sbloccati) ? (y.badge_sbloccati as string[]) : [];
	out.badge_sbloccati = [...new Set([...bx, ...by])];
	return [out];
}

export function unisciCinture(a: Istantanea['ls']['belts'] = {}, b: Istantanea['ls']['belts'] = {}): NonNullable<Istantanea['ls']['belts']> {
	const out: NonNullable<Istantanea['ls']['belts']> = { ...a };
	for (const [g, p] of Object.entries(b)) {
		const q = out[g];
		out[g] = q ? { played: Math.max(q.played, p.played), clean: Math.max(q.clean, p.clean), epic: Math.max(q.epic ?? 0, p.epic ?? 0) } : p;
	}
	return out;
}

export function unisciRecord(a: Record<string, number> = {}, b: Record<string, number> = {}): Record<string, number> {
	const out = { ...a };
	for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
	return out;
}

function unisciLista(a: unknown[] = [], b: unknown[] = []): unknown[] {
	const visti = new Set<string>();
	const out: unknown[] = [];
	for (const x of [...a, ...b]) {
		const k = JSON.stringify(x);
		if (visti.has(k)) continue;
		visti.add(k);
		out.push(x);
	}
	return out;
}

const modificata = (i: SprintSync['items'][number]) => Math.max(i.ultima ?? 0, i.aggiunta ?? 0);

export function unisciSprint(a: SprintSync | undefined, b: SprintSync | undefined): SprintSync | undefined {
	if (!a || !b) return a ?? b;
	const tolti: Record<string, number> = { ...a.tolti };
	for (const [k, t] of Object.entries(b.tolti ?? {})) tolti[k] = Math.max(tolti[k] ?? 0, t);
	const m = new Map<string, SprintSync['items'][number]>();
	for (const i of [...a.items, ...b.items]) {
		const prima = m.get(i.key);
		if (!prima || modificata(i) > modificata(prima)) m.set(i.key, i);
	}
	// tolta dopo l'ultima modifica → resta tolta; ri-aggiunta dopo → torna
	const items = [...m.values()].filter((i) => !(tolti[i.key] && tolti[i.key]! >= modificata(i)));
	return { esame: a.esame || b.esame, giro: a.giro ?? b.giro, items, tolti };
}

// Impostazioni e obiettivi: un dispositivo nuovo li crea «di default» con la data
// di oggi, che sembrerebbero più recenti dei veri. Alla PRIMA sincronizzazione di
// un dispositivo, per queste tabelle vince la copia remota.
export const TABELLE_CONFIG: TabellaSync[] = ['app_settings', 'study_goals', 'study_objectives', 'study_tasks'];

export function unisci(locale: Istantanea, remota: Istantanea | null, primaVolta = false): Istantanea {
	if (!remota) return locale;
	const db: Istantanea['db'] = {};
	for (const [t, chiave] of Object.entries(TABELLE_SYNC) as [TabellaSync, string][]) {
		const a = locale.db[t];
		const b = remota.db[t];
		if (!a && !b) continue;
		db[t] = primaVolta && TABELLE_CONFIG.includes(t) && b?.length ? unisciRighe(a, b, chiave, (r) => (b.includes(r) ? 1 : 0))
			: t === 'user_profile' ? unisciProfilo(a, b) : t === 'study_sessions' ? unisciRighe(a, b, chiave, (r) => (typeof r.endedAt === 'number' ? r.endedAt : 0)) : unisciRighe(a, b, chiave);
	}
	const sprint: Record<string, SprintSync> = {};
	for (const amb of new Set([...Object.keys(locale.ls.sprint ?? {}), ...Object.keys(remota.ls.sprint ?? {})])) {
		const s = unisciSprint(locale.ls.sprint?.[amb], remota.ls.sprint?.[amb]);
		if (s) sprint[amb] = s;
	}
	return {
		v: SYNC_VERSIONE,
		at: Math.max(locale.at, remota.at),
		db,
		ls: {
			belts: unisciCinture(locale.ls.belts, remota.ls.belts),
			scores: unisciRecord(locale.ls.scores, remota.ls.scores),
			sprint,
			storicoEsame: unisciLista(locale.ls.storicoEsame, remota.ls.storicoEsame)
		}
	};
}

// Quante righe cambiano applicando `nuova` sopra `vecchia` (per il riepilogo).
export function contaCambi(vecchia: Istantanea, nuova: Istantanea): number {
	let n = 0;
	for (const [t, chiave] of Object.entries(TABELLE_SYNC) as [TabellaSync, string][]) {
		const prima = new Map((vecchia.db[t] ?? []).map((r) => [String(r[chiave]), JSON.stringify(r)]));
		for (const r of nuova.db[t] ?? []) if (prima.get(String(r[chiave])) !== JSON.stringify(r)) n++;
	}
	return n;
}
