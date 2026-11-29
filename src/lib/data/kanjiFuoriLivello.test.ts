import { describe, expect, it } from 'vitest';
import { kanjiNonN4 } from './kanjiFuoriLivello';

describe('kanjiNonN4', () => {
	it('trova i kanji non N4', () => {
		expect(kanjiNonN4('痩せる')).toEqual(['痩']);
		expect(kanjiNonN4('大丈夫')).toEqual(['丈', '夫']);
		expect(kanjiNonN4('食べる')).toEqual([]);
		expect(kanjiNonN4('かえって')).toEqual([]);
		expect(kanjiNonN4('憂鬱')).toEqual(['憂', '鬱']);
	});
});
