import { describe, expect, it } from 'vitest';
import { chiediGancio, daFare, faseSprint, giorniAllEsame, mescolaPerTipo, rispondi, sessione, stato, turnoDi, unisci, type SprintItem } from './sprint';

const at = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime();
const item = (key: string, extra: Partial<SprintItem> = {}): SprintItem => ({
	key,
	kind: key.split(':')[0] as SprintItem['kind'],
	raw: key.split(':')[1]!,
	label: key,
	fonte: 'mano',
	box: 0,
	errori: 0,
	aggiunta: 0,
	...extra
});

describe('turni', () => {
	it('mattina / pomeriggio / sera', () => {
		expect(turnoDi(at('2026-11-29', 8)).id).toBe('2026-11-29:mattina');
		expect(turnoDi(at('2026-11-29', 14)).turno).toBe('pomeriggio');
		expect(turnoDi(at('2026-11-29', 21)).turno).toBe('sera');
	});
});

describe('consolidamento', () => {
	it('sale di un gradino solo in un turno diverso; fissata a 3', () => {
		let i = item('word:食べる');
		i = rispondi(i, true, at('2026-11-29', 8));
		expect(i.box).toBe(1);
		i = rispondi(i, true, at('2026-11-29', 9)); // stesso turno
		expect(i.box).toBe(1);
		expect(daFare(i, at('2026-11-29', 10))).toBe(false);
		expect(daFare(i, at('2026-11-29', 15))).toBe(true);
		i = rispondi(i, true, at('2026-11-29', 15));
		i = rispondi(i, true, at('2026-11-29', 20));
		expect(i.box).toBe(3);
		expect(daFare(i, at('2026-11-30', 8))).toBe(false);
	});
	it('errore: si riparte da zero; dal 2° errore si chiede il gancio', () => {
		let i = rispondi(item('grammar:g', { box: 2 }), false, at('2026-11-29', 8));
		expect(i.box).toBe(0);
		expect(chiediGancio(i)).toBe(false);
		i = rispondi(i, false, at('2026-11-29', 9));
		expect(chiediGancio(i)).toBe(true);
		expect(chiediGancio({ ...i, gancio: 'くれる = verso di me' })).toBe(false);
		// proposta una volta e saltata: non torna
		expect(chiediGancio(rispondi({ ...i, gancioChiesto: true }, false, at('2026-11-29', 9)))).toBe(false);
		// dopo l'errore si può rifare nello stesso turno
		expect(daFare(i, at('2026-11-29', 10))).toBe(true);
	});
});

describe('catalogo e sessione', () => {
	it('unisci senza doppioni', () => {
		const { catalogo, aggiunte } = unisci([item('word:a')], [{ key: 'word:a', kind: 'word', raw: 'a', label: 'a', fonte: 'errori' }, { key: 'kanji:b', kind: 'kanji', raw: 'b', label: 'b', fonte: 'errori' }], 5);
		expect(aggiunte).toBe(1);
		expect(catalogo.map((i) => i.key)).toEqual(['word:a', 'kanji:b']);
		expect(catalogo[1]!.aggiunta).toBe(5);
	});
	it('mescola per tipo: mai due uguali di fila se evitabile', () => {
		const xs = mescolaPerTipo([item('word:1'), item('word:2'), item('word:3'), item('grammar:1'), item('grammar:2'), item('kanji:1')]);
		for (let k = 1; k < xs.length; k++) expect(xs[k]!.kind === xs[k - 1]!.kind, xs.map((x) => x.kind).join()).toBe(false);
	});
	it('sessione: solo da fare, prima i gradini bassi, max', () => {
		const now = at('2026-11-29', 8);
		const cat = [item('word:fissa', { box: 3 }), item('word:alta', { box: 2 }), item('word:bassa'), item('kanji:fatta', { box: 1, turnoOk: turnoDi(now).id })];
		const s = sessione(cat, now, 1);
		expect(s.map((i) => i.key)).toEqual(['word:bassa']);
		expect(sessione(cat, now).map((i) => i.key).sort()).toEqual(['word:alta', 'word:bassa']);
		expect(stato(cat, now)).toEqual({ totale: 4, fissate: 1, daFareOra: 2, perGradino: [1, 1, 1, 1] });
	});
});

describe('conto alla rovescia', () => {
	it('giorni e fase', () => {
		expect(giorniAllEsame('2026-12-06', at('2026-11-29', 22))).toBe(7);
		expect(giorniAllEsame('2026-12-06', at('2026-12-06', 7))).toBe(0);
		expect(faseSprint(7).titolo).toBe('Costruisci e fissa');
		expect(faseSprint(3).titolo).toBe('Consolida');
		expect(faseSprint(1).titolo).toBe('Ripasso leggero');
		expect(faseSprint(0).titolo).toBe('Oggi è il giorno');
		expect(faseSprint(NaN).titolo).toBe('Imposta la data');
	});
});

describe('storie per ricordare', async () => {
	const { promptStorie } = await import('./sprint');
	it('prende le più ostinate, salta fissate e punti caldi', () => {
		const cat = [
			item('word:a', { label: '片付ける', errori: 1 }),
			item('word:b', { label: '届ける', errori: 3 }),
			item('word:c', { label: '食べる', box: 3 }),
			item('trucco:juju', { label: 'juju', errori: 5 }),
			item('grammar:g', { label: '〜ようになる', errori: 2 })
		];
		const { testo, voci } = promptStorie(cat, 2);
		expect(voci.map((v) => v.label)).toEqual(['届ける', '〜ようになる']);
		expect(testo).toContain('- 届ける');
		expect(testo).toContain('- 〜ようになる (grammatica)');
		expect(testo).not.toContain('食べる');
		expect(testo).toContain('Gancio:');
	});
});
