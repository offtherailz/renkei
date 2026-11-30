import { describe, expect, it } from 'vitest';
import { contaCambi, unisci, unisciCinture, unisciRighe, unisciSprint, type Istantanea } from './sync';

const ist = (db: Istantanea['db'], ls: Istantanea['ls'] = {}, at = 1): Istantanea => ({ v: 1, at, db, ls });

describe('righe', () => {
	it('per id vince la più recente', () => {
		const r = unisciRighe([{ id_item: 'word:a', updated_at: 5, x: 'telefono' }, { id_item: 'word:b', updated_at: 1 }], [{ id_item: 'word:a', updated_at: 9, x: 'pc' }, { id_item: 'word:c', updated_at: 2 }], 'id_item');
		expect(r).toHaveLength(3);
		expect(r.find((x) => x.id_item === 'word:a')!.x).toBe('pc');
	});
});

describe('istantanea completa', () => {
	it('unisce progressi, profilo (mai indietro), sessioni, cinture e record', () => {
		const tel = ist(
			{ srs_progress: [{ id_item: 'word:a', updated_at: 10, srs_stage: 3 }], user_profile: [{ id: 'default', updated_at: 10, xp_totali: 500, livello: 3, streak_giorni: 4, badge_sbloccati: ['a'] }], study_sessions: [{ id: 's1', endedAt: 1 }] },
			{ belts: { choukai: { played: 5, clean: 2, epic: 1 } }, scores: { riordina: 12 } }
		);
		const pc = ist(
			{ srs_progress: [{ id_item: 'word:a', updated_at: 5, srs_stage: 1 }, { id_item: 'word:b', updated_at: 7, srs_stage: 2 }], user_profile: [{ id: 'default', updated_at: 20, xp_totali: 300, livello: 2, streak_giorni: 6, badge_sbloccati: ['b'] }], study_sessions: [{ id: 's2', endedAt: 2 }] },
			{ belts: { choukai: { played: 3, clean: 3, epic: 0 }, keigo: { played: 1, clean: 0, epic: 0 } }, scores: { riordina: 20 } }
		);
		const u = unisci(tel, pc);
		expect(u.db.srs_progress!.find((r) => r.id_item === 'word:a')!.srs_stage).toBe(3);
		expect(u.db.srs_progress).toHaveLength(2);
		const p = u.db.user_profile![0]!;
		expect(p.xp_totali).toBe(500);
		expect(p.streak_giorni).toBe(6);
		expect((p.badge_sbloccati as string[]).sort()).toEqual(['a', 'b']);
		expect(u.db.study_sessions).toHaveLength(2);
		expect(u.ls.belts!.choukai).toEqual({ played: 5, clean: 3, epic: 1 });
		expect(u.ls.belts!.keigo).toBeDefined();
		expect(u.ls.scores!.riordina).toBe(20);
		expect(contaCambi(tel, u)).toBeGreaterThan(0);
	});
	it('prima volta: impostazioni e obiettivi remoti vincono sui default appena creati', () => {
		const nuovo = ist({ app_settings: [{ id: 'default', updated_at: 999, x: 'default' }], srs_progress: [{ id_item: 'a', updated_at: 999 }] });
		const vero = ist({ app_settings: [{ id: 'default', updated_at: 5, x: 'mio' }], srs_progress: [{ id_item: 'a', updated_at: 5 }] });
		expect(unisci(nuovo, vero, true).db.app_settings![0]!.x).toBe('mio');
		expect(unisci(nuovo, vero, false).db.app_settings![0]!.x).toBe('default');
		// i progressi seguono sempre la data
		expect(unisci(nuovo, vero, true).db.srs_progress![0]!.updated_at).toBe(999);
	});
	it('senza remota resta la locale', () => {
		const tel = ist({ srs_progress: [{ id_item: 'x', updated_at: 1 }] });
		expect(unisci(tel, null)).toBe(tel);
	});
	it('cinture: massimo per campo', () => {
		expect(unisciCinture({ a: { played: 1, clean: 5 } }, { a: { played: 4, clean: 2, epic: 1 } })).toEqual({ a: { played: 4, clean: 5, epic: 1 } });
	});
});

describe('sprint', () => {
	const it1 = (key: string, aggiunta: number, ultima?: number, box = 0) => ({ key, aggiunta, ultima, box });
	it('unione, la voce più recente vince', () => {
		const s = unisciSprint({ esame: '2026-12-06', items: [it1('word:a', 1, 10, 2)] }, { esame: '2026-12-06', items: [it1('word:a', 1, 5, 0), it1('word:b', 3)] })!;
		expect(s.items).toHaveLength(2);
		expect(s.items.find((i) => i.key === 'word:a')!.box).toBe(2);
	});
	it('tolta su un dispositivo resta tolta; ri-aggiunta dopo torna', () => {
		const tel = { esame: 'x', items: [], tolti: { 'word:a': 20 } };
		const pc = { esame: 'x', items: [it1('word:a', 1, 10)] };
		expect(unisciSprint(tel, pc)!.items).toHaveLength(0);
		const pc2 = { esame: 'x', items: [it1('word:a', 30)] };
		expect(unisciSprint(tel, pc2)!.items).toHaveLength(1);
	});
});
