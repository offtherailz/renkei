// 🧠 Sprint esame — salvataggio del catalogo e fonti per costruirlo in automatico.
// Il catalogo vive in localStorage (per ambiente: dev/staging/prod hanno base
// diverse). Le fonti leggono i progressi reali dell'app (srs_progress, seed).
import { db } from './schema';
import { loadWeakItems } from './queries';
import { EXAM_N4_HOT_POINTS } from '$lib/data/esame-n4';
import { TRUCCHI } from '$lib/data/esame-n4-trucchi';
import { mondaiPool } from '$lib/data/esame-n4-prova';
import type { SprintFonte, SprintItem, SprintKind } from '$lib/core/sprint';
import { kanjiNonN4 } from '$lib/data/kanjiFuoriLivello';

export interface SprintDati {
	esame: string; // 'YYYY-MM-DD'
	items: SprintItem[];
	giro?: number; // voci per giro (0 = tutte quelle del turno)
	tolti?: Record<string, number>; // voci tolte → quando (perché la sincronizzazione non le riporti)
}
export const ESAME_DEFAULT = '2026-12-06'; // JLPT di dicembre 2026 (prima domenica)

const chiave = (ambiente: string) => `renkei_sprint_v1${ambiente}`;

export function caricaSprint(ambiente: string): SprintDati {
	try {
		const raw = localStorage.getItem(chiave(ambiente));
		if (raw) {
			const d = JSON.parse(raw) as Partial<SprintDati>;
			return { esame: d.esame || ESAME_DEFAULT, items: Array.isArray(d.items) ? d.items : [], giro: typeof d.giro === 'number' ? d.giro : 15, tolti: d.tolti && typeof d.tolti === 'object' ? d.tolti : {} };
		}
	} catch {
		/* niente storage: si parte vuoti */
	}
	return { esame: ESAME_DEFAULT, items: [], giro: 15, tolti: {} };
}

export function salvaSprint(ambiente: string, d: SprintDati): void {
	try {
		localStorage.setItem(chiave(ambiente), JSON.stringify(d));
	} catch {
		/* storage pieno o bloccato: resta in memoria per questa sessione */
	}
}

export type Nuova = Omit<SprintItem, 'box' | 'errori' | 'aggiunta'>;
const nuova = (kind: SprintKind, raw: string, label: string, fonte: SprintFonte): Nuova => ({ key: `${kind}:${raw}`, kind, raw, label, fonte });

// ❌ I tuoi errori: parole, grammatica e kanji sbagliati almeno una volta e sotto il 60%.
export async function fonteErrori(): Promise<Nuova[]> {
	const weak = await loadWeakItems();
	// i kanji non N4 (痩, 箸…) non si studiano come kanji: le parole restano, in kana
	return weak.filter((w) => w.kind === 'word' || w.kind === 'grammar' || (w.kind === 'kanji' && kanjiNonN4(w.raw).length === 0)).map((w) => nuova(w.kind as SprintKind, w.raw, w.label, 'errori'));
}

// 🎯 Tipi di domanda d'esame dove sbagli (solo quelli con domande da fare qui).
export async function fonteEsame(): Promise<Nuova[]> {
	const weak = await loadWeakItems();
	return weak.filter((w) => w.kind === 'mondai' && mondaiPool(w.raw, { shuffle: false }).length > 0).map((w) => nuova('mondai', w.raw, w.label, 'esame'));
}

// 🔥 Punti caldi N4 con domande (授受, 自他, condizionali, keigo…).
export function fonteCaldi(): Nuova[] {
	return EXAM_N4_HOT_POINTS.filter((h) => (TRUCCHI[h.id]?.quiz.length ?? 0) > 0).map((h) => nuova('trucco', h.id, h.label, 'caldi'));
}

// 📌 Le mie parole messe in studio a mano e non ancora consolidate.
export async function fonteMie(): Promise<Nuova[]> {
	const rows = (await db.srs_progress.toArray()).filter((r) => r.personale && !r.buried && r.srs_stage < 5);
	const out: Nuova[] = [];
	for (const r of rows) {
		const [kind, ...rest] = r.id_item.split(':');
		const raw = rest.join(':');
		if (kind === 'word') out.push(nuova('word', raw, (await db.words.get(raw))?.scrittura ?? raw, 'mie'));
		else if (kind === 'grammar') out.push(nuova('grammar', raw, (await db.grammar.get(raw))?.struttura ?? raw, 'mie'));
		else if (kind === 'kanji') out.push(nuova('kanji', raw, raw, 'mie'));
	}
	return out;
}

// ➕ Ricerca per aggiungere a mano: parole (scrittura, lettura, italiano),
// grammatica (struttura, spiegazione) e kanji. Prima N4/N5.
export async function cerca(q: string, limite = 20): Promise<(Nuova & { dettaglio: string })[]> {
	const t = q.trim().toLowerCase();
	if (t.length < 1) return [];
	const ordine = (l: string) => (l === 'N4' ? 0 : l === 'N5' ? 1 : 2);
	const out: (Nuova & { dettaglio: string; o: number })[] = [];
	const [words, grammar] = await Promise.all([db.words.toArray(), db.grammar.toArray()]);
	for (const w of words) {
		const it = (w.significato?.it ?? []).join(', ');
		if (w.scrittura.includes(q.trim()) || w.lettura?.includes(q.trim()) || (t.length >= 3 && it.toLowerCase().includes(t)))
			out.push({ ...nuova('word', w.id, w.scrittura, 'mano'), dettaglio: `${w.lettura} · ${it} · ${w.livello_jlpt}`, o: ordine(w.livello_jlpt) + (w.scrittura === q.trim() ? -10 : 0) });
	}
	for (const g of grammar) {
		const sp = g.spiegazione?.it ?? '';
		if (g.struttura.includes(q.trim()) || (t.length >= 3 && sp.toLowerCase().includes(t)))
			out.push({ ...nuova('grammar', g.id, g.struttura, 'mano'), dettaglio: `grammatica · ${sp.slice(0, 60)} · ${g.livello_jlpt}`, o: ordine(g.livello_jlpt) });
	}
	if ([...q.trim()].length === 1) {
		const k = await db.kanji.get(q.trim());
		if (k) out.push({ ...nuova('kanji', k.id, k.id, 'mano'), dettaglio: `kanji · ${k.significato?.it ?? ''}`, o: -20 });
	}
	return out.sort((a, b) => a.o - b.o).slice(0, limite).map(({ o: _o, ...x }) => x);
}
