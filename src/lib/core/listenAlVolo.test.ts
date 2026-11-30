import { describe, expect, it } from 'vitest';
import { buildAlVolo, buildAlVoloQueue, soloItaliano, voceAscolto, vociForme } from './listenAlVolo';
import { mondaiPool } from '$lib/data/esame-n4-prova';
import type { VerboFV } from './formeVeloci';

const verbi: VerboFV[] = [
	{ scrittura: '食べる', lettura: 'たべる', cls: 'ichidan', it: 'mangiare' },
	{ scrittura: '飲む', lettura: 'のむ', cls: 'godan', it: 'bere' },
	{ scrittura: '行く', lettura: 'いく', cls: 'godan', it: 'andare' },
	{ scrittura: '書く', lettura: 'かく', cls: 'godan', it: 'scrivere' },
	{ scrittura: '来る', lettura: 'くる', cls: 'irregular', it: 'venire' }
];

describe('soloItaliano', () => {
	it('toglie le citazioni giapponesi e tiene il resto', () => {
		expect(soloItaliano('«やっぱりラーメンにする».')).toBe('');
		expect(soloItaliano('Orario cambiato dopo «でも»: 11時半.')).toBe('');
		expect(soloItaliano('Il latte c’è già → solo le uova.')).toBe('Il latte c’è già, solo le uova.');
		expect(soloItaliano('In mezzo al calcio: «資料はメールで送っといて».')).toBe('In mezzo al calcio.');
		expect(soloItaliano(undefined)).toBe('');
	});
});

describe('voci d’ascolto', () => {
	const pool = [...mondaiPool('kadai', { shuffle: false }), ...mondaiPool('point', { shuffle: false })];
	const voci = pool.map((q) => voceAscolto(q, 'media')).filter((x) => x !== null);
	it('quasi tutti i dialoghi diventano voci', () => {
		expect(voci.length / pool.length).toBeGreaterThan(0.85);
	});
	it('ordine: apertura, «ti chiedono», opzioni, dialogo, pausa, risposta', () => {
		for (const v of voci) {
			const s = v!.steps!;
			const iA = s.findIndex((x) => x.t === 'esame' && x.part === 'apertura');
			const iC = s.findIndex((x) => x.t === 'it' && x.text.startsWith('Ti chiedono'));
			const iO = s.findIndex((x) => x.t === 'ja' && x.text === '1ばん');
			const iD = s.findIndex((x) => x.t === 'esame' && x.part === 'dialogo');
			const iR = s.findIndex((x) => x.t === 'recall');
			expect(iA).toBe(0);
			expect(iA < iC && iC < iO && iO < iD && iD < iR, v!.key).toBe(true);
			// nessun passo italiano con caratteri giapponesi
			for (const x of s) if (x.t === 'it') expect(/[ぁ-んァ-ヶ一-龯]/.test(x.text), x.text).toBe(false);
		}
	});
	it('scarta le opzioni non leggibili (ア/イ, numeri)', () => {
		expect(voceAscolto({ prompt: '〔会話〕女:「A」 男:「B」　問: どれですか。', choices: ['ア', 'イ', 'ウ', 'エ'], correct: 0, perche_giusta: '' }, 'media')).toBeNull();
	});
});

describe('forme e coda', () => {
	it('forma: audio, pausa, verbo, italiano, scomposizione', () => {
		const [v] = vociForme(verbi, 1, 'media');
		const s = v!.steps!;
		expect(s[0]!.t).toBe('ja');
		expect(s[1]!.t).toBe('recall');
		expect(s.filter((x) => x.t === 'ja').length).toBe(5);
	});
	it('blocchi: 2 dialoghi, poi 6 forme, con annuncio', () => {
		const pool = mondaiPool('kadai', { shuffle: false });
		const items = buildAlVolo(pool, verbi, 'media');
		const q = buildAlVoloQueue(items, new Set());
		expect(q[0]!.cat).toBe('volo-ascolto');
		expect(q[0]!.intro).toMatch(/Ascolto/);
		expect(q[2]!.cat).toBe('volo-forme');
		expect(q[2]!.intro).toMatch(/Forme/);
		expect(q[8]!.cat).toBe('volo-ascolto');
	});
});

describe('parole', async () => {
	const { vociParole, buildAlVolo, buildAlVoloQueue } = await import('./listenAlVolo');
	const { readFileSync } = await import('node:fs');
	const seed = JSON.parse(readFileSync('static/seed-n5n4.json', 'utf8'));
	const voci = vociParole(seed.words, 'media');
	it('tante parole N5/N4, di tutti i gruppi', () => {
		expect(voci.length).toBeGreaterThan(1000);
		for (const g of ['verbi', 'avverbi', 'aggettivi', 'nomi', 'espressioni']) expect(voci.some((v) => v.cat === `volo-parole-${g}`), g).toBe(true);
	});
	it('ogni voce: lettura, pausa, italiano; italiano senza giapponese', () => {
		for (const v of voci) {
			expect(v.steps![0]!.t).toBe('ja');
			expect(v.steps![1]!.t).toBe('recall');
			for (const x of v.steps!) if (x.t === 'it') expect(/[ぁ-んァ-ヶ一-龯]/.test(x.text), x.text).toBe(false);
		}
		expect(voci.filter((v) => v.steps!.length > 4).length / voci.length).toBeGreaterThan(0.3); // con frase d'esempio
	});
	it('coda: ascolto, forme, parole a rotazione di gruppo', () => {
		const pool = mondaiPool('kadai', { shuffle: false });
		const q = buildAlVoloQueue(buildAlVolo(pool, verbi, 'media', Math.random, seed.words), new Set());
		const intro = q.filter((i) => i.intro).map((i) => i.intro);
		expect(intro.slice(0, 6)).toEqual(["Ascolto d'esame.", 'Forme al volo.', 'Parole: verbi.', "Ascolto d'esame.", 'Forme al volo.', 'Parole: avverbi e connettivi.']);
	});
});

describe('sprint in ascolto', async () => {
	const { vociSprint } = await import('./listenAlVolo');
	const { readFileSync } = await import('node:fs');
	const seed = JSON.parse(readFileSync('static/seed-n5n4.json', 'utf8'));
	const w = seed.words.find((x: { scrittura: string }) => x.scrittura === '食べる');
	const g = seed.grammar.find((x: { frasi_esempio?: unknown[] }) => (x.frasi_esempio?.length ?? 0) > 0);
	const base = { box: 0, errori: 0, aggiunta: 0, fonte: 'mano' as const };
	it('parole, grammatica, punti caldi e domande; i kanji no', () => {
		const items = [
			{ ...base, key: `word:${w.id}`, kind: 'word' as const, raw: w.id, label: '食べる', gancio: 'mangio la pasta' },
			{ ...base, key: `grammar:${g.id}`, kind: 'grammar' as const, raw: g.id, label: g.struttura },
			{ ...base, key: 'trucco:juju', kind: 'trucco' as const, raw: 'juju', label: 'juju' },
			{ ...base, key: 'kanji:日', kind: 'kanji' as const, raw: '日', label: '日' },
			{ ...base, key: 'mondai:kadai', kind: 'mondai' as const, raw: 'kadai', label: 'kadai' }
		];
		const voci = vociSprint(items, { parole: new Map([[w.id, w]]), grammatica: new Map([[g.id, g]]), domande: new Map([['kadai', mondaiPool('kadai', { shuffle: false })]]) }, 'media');
		const keys = voci.map((v) => v.key);
		expect(keys).toContain(`sprint:word:${w.id}`);
		expect(keys.some((k) => k.startsWith('sprint:trucco:juju'))).toBe(true);
		expect(keys).toContain('sprint:mondai:kadai');
		expect(keys.some((k) => k.includes('kanji'))).toBe(false);
		const parola = voci.find((v) => v.key === `sprint:word:${w.id}`)!;
		expect(parola.steps!.some((s) => s.t === 'it' && s.text.includes('mangio la pasta'))).toBe(true);
		for (const v of voci) for (const s of v.steps!) if (s.t === 'it') expect(/[ぁ-んァ-ヶ一-龯]/.test(s.text), s.text).toBe(false);
	});
});
