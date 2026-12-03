// 🧠 Sprint esame — catalogo delle cose da fissare nell'ultima settimana e motore
// di consolidamento. Principi (ripasso che fissa davvero, non «l'ho vista»):
//  · recupero attivo: si risponde a memoria PRIMA di vedere la soluzione;
//  · distanziato: una voce sale di un gradino solo se giusta in un TURNO diverso
//    (mattina / pomeriggio / sera, per giorno): ripeterla nello stesso turno non
//    conta. Fissata = 3 gradini, cioè giusta in 3 turni diversi;
//  · errore = si riparte da zero; dal 2° errore si chiede un gancio personale
//    (un'immagine, un motivo) che poi si rivede a ogni ripasso;
//  · mescolato: parole, grammatica, kanji e domande d'esame alternate.
// Logica pura (test in sprint.test.ts); il salvataggio è in sprintStore.ts.

export type SprintKind = 'word' | 'grammar' | 'kanji' | 'trucco' | 'mondai';
export type SprintFonte = 'errori' | 'esame' | 'caldi' | 'mie' | 'mano';

export interface SprintItem {
	key: string; // `${kind}:${raw}` = id SRS per word/grammar/kanji/mondai
	kind: SprintKind;
	raw: string;
	label: string;
	fonte: SprintFonte;
	box: number; // 0..FISSATA
	turnoOk?: string; // ultimo turno in cui è stata giusta (es. '2026-11-29:mattina')
	errori: number;
	gancio?: string;
	gancioChiesto?: boolean; // la casella del gancio è già stata proposta una volta
	aggiunta: number; // timestamp
	ultima?: number; // ultimo ripasso (timestamp)
}

export const FISSATA = 3;
export type Turno = 'mattina' | 'pomeriggio' | 'sera';

export function turnoDi(ts: number): { id: string; turno: Turno } {
	const d = new Date(ts);
	const h = d.getHours();
	const turno: Turno = h < 12 ? 'mattina' : h < 18 ? 'pomeriggio' : 'sera';
	const giorno = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	return { id: `${giorno}:${turno}`, turno };
}

export const fissata = (i: SprintItem) => i.box >= FISSATA;
// Da fare in questo turno: non fissata e non ancora giusta in questo turno.
export const daFare = (i: SprintItem, now: number) => !fissata(i) && i.turnoOk !== turnoDi(now).id;

// Esito di un ripasso. Giusta in un turno nuovo → +1 gradino; giusta di nuovo
// nello stesso turno → nessun gradino (ripetere subito non fissa). Sbagliata → 0.
export function rispondi(i: SprintItem, giusta: boolean, now: number): SprintItem {
	const t = turnoDi(now).id;
	if (!giusta) return { ...i, box: 0, errori: i.errori + 1, turnoOk: undefined, ultima: now };
	if (i.turnoOk === t) return { ...i, ultima: now };
	return { ...i, box: Math.min(FISSATA, i.box + 1), turnoOk: t, ultima: now };
}

// Al 2° errore si propone la casella del gancio, UNA volta sola (se non c'è già):
// se la si salta non torna; il tasto 🪝 resta sempre a disposizione.
export const chiediGancio = (i: SprintItem) => i.errori >= 2 && !i.gancio?.trim() && !i.gancioChiesto;

// Aggiunge voci al catalogo senza doppioni (la voce già presente resta com'è).
export function unisci(catalogo: SprintItem[], nuove: Omit<SprintItem, 'box' | 'errori' | 'aggiunta'>[], now: number): { catalogo: SprintItem[]; aggiunte: number } {
	const keys = new Set(catalogo.map((i) => i.key));
	const out = [...catalogo];
	let aggiunte = 0;
	for (const n of nuove) {
		if (keys.has(n.key)) continue;
		keys.add(n.key);
		out.push({ ...n, box: 0, errori: 0, aggiunta: now });
		aggiunte++;
	}
	return { catalogo: out, aggiunte };
}

// La sessione: le voci da fare in questo turno, prima i gradini bassi e le più
// sbagliate, poi MESCOLATE per tipo (mai due dello stesso tipo di fila se si può).
export function sessione(catalogo: SprintItem[], now: number, max = 15, rnd: () => number = Math.random): SprintItem[] {
	const todo = catalogo
		.filter((i) => daFare(i, now))
		.map((i) => ({ i, k: i.box * 10 - Math.min(i.errori, 5) + rnd() }))
		.sort((a, b) => a.k - b.k)
		.slice(0, max)
		.map((x) => x.i);
	return mescolaPerTipo(todo);
}

export function mescolaPerTipo(items: SprintItem[]): SprintItem[] {
	const gruppi = new Map<SprintKind, SprintItem[]>();
	for (const i of items) (gruppi.get(i.kind) ?? gruppi.set(i.kind, []).get(i.kind)!).push(i);
	const out: SprintItem[] = [];
	let ultimo: SprintKind | null = null;
	while (out.length < items.length) {
		// il gruppo più numeroso diverso dall'ultimo usato
		const scelte = [...gruppi.entries()].filter(([k, v]) => v.length > 0 && k !== ultimo).sort((a, b) => b[1].length - a[1].length);
		const [k, v] = scelte[0] ?? [...gruppi.entries()].find(([, v]) => v.length > 0)!;
		out.push(v.shift()!);
		ultimo = k;
	}
	return out;
}

export interface Stato {
	totale: number;
	fissate: number;
	daFareOra: number;
	perGradino: number[]; // quante voci a 0,1,2,3
}
export function stato(catalogo: SprintItem[], now: number): Stato {
	const perGradino = [0, 0, 0, 0];
	for (const i of catalogo) perGradino[Math.min(FISSATA, i.box)]! += 1;
	return { totale: catalogo.length, fissate: perGradino[FISSATA]!, daFareOra: catalogo.filter((i) => daFare(i, now)).length, perGradino };
}

// Giorni all'esame (data 'YYYY-MM-DD', a mezzanotte locale). 0 = oggi.
export function giorniAllEsame(data: string, now: number): number {
	const [y, m, d] = data.split('-').map(Number);
	if (!y || !m || !d) return NaN;
	const esame = new Date(y, m - 1, d).getTime();
	const oggi = new Date(now);
	const mezzanotte = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate()).getTime();
	return Math.round((esame - mezzanotte) / 86400000);
}

// Il consiglio del giorno, dal conto alla rovescia.
export function faseSprint(giorni: number): { titolo: string; consiglio: string } {
	if (Number.isNaN(giorni)) return { titolo: 'Imposta la data', consiglio: 'Metti la data dell’esame per il conto alla rovescia.' };
	if (giorni < 0) return { titolo: 'Esame passato', consiglio: 'Com’è andata? Il catalogo resta: puoi continuare a fissarlo.' };
	if (giorni === 0) return { titolo: 'Oggi è il giorno', consiglio: 'Niente ripasso pesante: al massimo un giro veloce sui ganci. Respira e leggi bene le domande.' };
	if (giorni <= 2) return { titolo: 'Ripasso leggero', consiglio: 'Un solo giro al giorno sulle voci non fissate e sui ganci. Niente cose nuove, e dormi bene.' };
	if (giorni <= 4) return { titolo: 'Consolida', consiglio: 'Tre turni al giorno. Fai anche una simulazione completa in questi giorni, non più tardi.' };
	return { titolo: 'Costruisci e fissa', consiglio: 'Completa il catalogo con i tuoi errori e fai tre turni brevi al giorno: mattina, pomeriggio, sera.' };
}

// 🤖 Storie per ricordare: una richiesta pronta da incollare in una chat AI
// (l'app non chiama servizi esterni). Prende le voci più ostinate: più errori,
// meno gradini; esclude le fissate. Restituisce anche quante voci ha usato.
export function promptStorie(catalogo: SprintItem[], max = 8): { testo: string; voci: SprintItem[] } {
	const voci = catalogo
		.filter((i) => !fissata(i) && (i.kind === 'word' || i.kind === 'grammar' || i.kind === 'kanji'))
		.sort((a, b) => b.errori - a.errori || a.box - b.box)
		.slice(0, max);
	const elenco = voci.map((i) => `- ${i.label}${i.kind === 'grammar' ? ' (grammatica)' : i.kind === 'kanji' ? ' (kanji)' : ''}`).join('\n');
	const testo = `Sto preparando il JLPT N4 e queste parole non mi entrano in testa:
${elenco}

Per ciascuna (o mettendone 2-3 insieme) scrivi una scenetta breve e un po' assurda, da ricordare:
- un mini-dialogo A/B di 3-5 battute in giapponese di livello N4, con i kanji N4 e la lettura in hiragana tra parentesi sotto ogni battuta;
- la parola usata in modo naturale, possibilmente con un gioco di suoni o un doppio senso (omofoni, parole simili, come なら «Nara» e なら «se», o しか «cervo» e しか «solo»);
- sotto ogni battuta, le parole con lettura e significato in italiano, poi la traduzione della battuta;
- alla fine una riga «Gancio:» in italiano, corta, che leghi suono e significato.
Niente parole sopra l'N4 oltre a quelle dell'elenco.`;
	return { testo, voci };
}
