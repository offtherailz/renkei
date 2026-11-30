import { beforeEach, describe, expect, it } from 'vitest';
import { archivioGist, ErroreSync } from './sync';
import type { Istantanea } from '$lib/core/sync';

// localStorage minimo per l'ambiente node dei test
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
	getItem: (k: string) => mem.get(k) ?? null,
	setItem: (k: string, v: string) => void mem.set(k, v),
	removeItem: (k: string) => void mem.delete(k),
	key: (i: number) => [...mem.keys()][i] ?? null,
	get length() { return mem.size; }
};

// GitHub finto: gist in memoria
function finto(opts: { troncato?: boolean; status?: number } = {}) {
	const gists = new Map<string, { description: string; files: Record<string, { content: string }> }>();
	let n = 0;
	const chiamate: string[] = [];
	const f = (async (url: string, init: RequestInit = {}) => {
		const metodo = init.method ?? 'GET';
		chiamate.push(`${metodo} ${url.replace('https://api.github.com', '')}`);
		const json = (b: unknown, status = 200) => ({ ok: status < 300, status, json: async () => b, text: async () => (typeof b === 'string' ? b : JSON.stringify(b)) });
		if (opts.status) return json({}, opts.status);
		if (url.startsWith('https://raw/')) return json(gists.get(url.slice(12))!.files['renkei-sync.json']!.content);
		if (url.endsWith('/gists?per_page=100')) return json([...gists.entries()].map(([id, g]) => ({ id, description: g.description })));
		if (metodo === 'POST') {
			const b = JSON.parse(String(init.body));
			const id = `g${++n}`;
			gists.set(id, { description: b.description, files: b.files });
			return json({ id }, 201);
		}
		const id = url.split('/gists/')[1]!;
		const g = gists.get(id);
		if (!g) return json({}, 404);
		if (metodo === 'PATCH') {
			g.files = JSON.parse(String(init.body)).files;
			return json({ id });
		}
		const c = g.files['renkei-sync.json']!.content;
		return json({ files: { 'renkei-sync.json': opts.troncato ? { truncated: true, raw_url: `https://raw/${id}`, content: c.slice(0, 5) } : { content: c } } });
	}) as unknown as typeof fetch;
	return { f, chiamate, gists };
}

const ist = (x: number): Istantanea => ({ v: 1, at: x, db: { srs_progress: [{ id_item: 'word:a', updated_at: x }] }, ls: {} });

describe('archivio Gist', () => {
	beforeEach(() => mem.clear());
	it('primo dispositivo: niente gist → lo crea; il secondo lo trova per descrizione', async () => {
		const gh = finto();
		const a = archivioGist('tok', gh.f);
		expect(await a.leggi()).toBeNull();
		await a.scrivi(ist(1));
		expect(gh.chiamate.some((c) => c.startsWith('POST /gists'))).toBe(true);
		mem.clear(); // altro dispositivo: non conosce l'id
		const b = archivioGist('tok', gh.f);
		expect((await b.leggi())!.at).toBe(1);
		await b.scrivi(ist(2));
		expect(gh.gists.size).toBe(1);
		expect((await b.leggi())!.at).toBe(2);
	});
	it('file troncato: si legge dal raw_url', async () => {
		const gh = finto({ troncato: true });
		const a = archivioGist('tok', gh.f);
		await a.scrivi(ist(7));
		expect((await a.leggi())!.at).toBe(7);
	});
	it('token sbagliato: errore chiaro', async () => {
		const a = archivioGist('tok', finto({ status: 401 }).f);
		await expect(a.leggi()).rejects.toBeInstanceOf(ErroreSync);
	});
});
