// Kanji che il seed marca N4 solo perché compaiono in parole del vocabolario N4
// (大丈夫, 箸, 誰, 痩せる…), ma che le liste dei kanji N5/N4 non chiedono: all'esame
// queste parole si trovano in kana. Usato dallo Sprint per mostrarle in kana.
import { isInLevel } from './kanjiN4';

export const KANJI_SOLO_VOCABOLARIO = new Set('丈凄匂可叱喉噌噛坊椅濡無痩碗箸誰貼醤鍵頃飴鹸'.split(''));

// I kanji del testo che non sono N5/N4 (fuori lista o solo da vocabolario).
export function kanjiNonN4(testo: string): string[] {
	const out: string[] = [];
	for (const c of testo) {
		if (!/[一-龯]/.test(c)) continue;
		if ((!isInLevel(c) || KANJI_SOLO_VOCABOLARIO.has(c)) && !out.includes(c)) out.push(c);
	}
	return out;
}
