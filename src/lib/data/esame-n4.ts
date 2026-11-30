// Blueprint dell'esame JLPT N4 (formato ufficiale stabile dal dic 2020).
// Fonte formato: jlpt.jp/guideline/testsections + guidebook ufficiale.
//
// Questo modulo NON contiene domande copiate da esami/mock di terzi: solo la
// struttura pubblica dell'esame (tassonomia dei 問題, conteggi, tempi) e item
// ORIGINALI curati. I mock di terzi restano un corpus di studio privato fuori
// dal repo (study/, gitignored) e servono solo a ricavare quali punti ricorrono.
//
// Ogni 問題 (mondai) espone: mappatura all'engine quiz esistente che lo genera,
// budget di tempo per-domanda (allena la velocità), un suggerimento d'insegnante
// (trucchi/strategia) e — per gli item curati — la spiegazione della risposta.

import type { QuizMode } from '../quiz/types';
import { ASCOLTO_EXTRA } from './esame-n4-ascolto-extra';

// Come il runner produce le domande di un mondai:
// - un QuizMode esistente → riusa gli engine di src/lib/quiz/engine.ts
// - 'curated' → item scritti a mano in questo modulo (CURATED_ITEMS)
export type ExamGenerator = QuizMode | 'curated';

export interface ExamMondai {
	slug: string; // chiave punti-deboli: mondai:<slug>
	numero: number; // 問題N nella sua sezione
	titolo_jp: string; // es. 漢字読み
	titolo_it: string; // es. Lettura dei kanji
	tipo: string; // descrizione breve del compito
	count: number; // numero di domande tipico
	tempo_medio_sec: number; // budget di tempo per-domanda (pace target)
	generatore: ExamGenerator;
	suggerimento: string; // trucco/strategia d'insegnante per questo tipo
}

export type ExamSectionId = 'moji-goi' | 'bunpo-dokkai' | 'choukai';

export interface ExamSection {
	id: ExamSectionId;
	titolo_jp: string;
	titolo_it: string;
	tempo_sezione_min: number; // tempo ufficiale della sezione
	mondai: ExamMondai[];
}

// I tempi per-domanda sono tarati per tipo (non solo tempo-sezione/numero):
// lettura kanji è veloce, un 中文 di lettura è lento. La somma sta comodamente
// dentro il tempo di sezione, lasciando margine per rilettura/trasferimento.
export const EXAM_N4_SECTIONS: ExamSection[] = [
	{
		id: 'moji-goi',
		titolo_jp: '言語知識（文字・語彙）',
		titolo_it: 'Conoscenza linguistica — scrittura e lessico',
		tempo_sezione_min: 25,
		mondai: [
			{
				slug: 'kanji-yomi',
				numero: 1,
				titolo_jp: '漢字読み',
				titolo_it: 'Lettura dei kanji',
				tipo: 'Scegli la lettura in hiragana della parola sottolineata.',
				count: 9,
				tempo_medio_sec: 20,
				generatore: 'reading-choice',
				suggerimento:
					'Attento a dakuten/handakuten, vocali lunghe (長音) e piccola tsu (促音): i distrattori cambiano solo quelli. Scarta le letture on/kun improbabili nel contesto.'
			},
			{
				slug: 'hyoki',
				numero: 2,
				titolo_jp: '表記',
				titolo_it: 'Ortografia (kana → kanji)',
				tipo: 'Scegli come si scrive in kanji la parola in hiragana.',
				count: 6,
				tempo_medio_sec: 20,
				generatore: 'flashcard-recognition',
				suggerimento:
					'I distrattori sono kanji simili nella forma o con lo stesso on. Controlla radicale e okurigana: 開ける vs 明ける. Pensa al significato nella frase.'
			},
			{
				slug: 'bunmyaku',
				numero: 3,
				titolo_jp: '文脈規定',
				titolo_it: 'Parola nel contesto',
				tipo: 'Scegli la parola che completa meglio la frase.',
				count: 10,
				tempo_medio_sec: 35,
				generatore: 'usage-cloze',
				suggerimento:
					'Leggi tutta la frase prima di scegliere: contano collocazione e particella, non solo il senso generico. Verifica che la parola regga il verbo/oggetto della frase.'
			},
			{
				slug: 'iikae',
				numero: 4,
				titolo_jp: '言い換え類義',
				titolo_it: 'Parafrasi / sinonimi',
				tipo: 'Scegli la frase che significa quasi la stessa cosa.',
				count: 5,
				tempo_medio_sec: 35,
				generatore: 'multiple-choice',
				suggerimento:
					'Cerca l’equivalente del senso, non le stesse parole. Attento a positivo/negativo e a chi fa l’azione: un distrattore spesso ribalta proprio quello.'
			},
			{
				slug: 'yoho',
				numero: 5,
				titolo_jp: '用法',
				titolo_it: 'Uso corretto',
				tipo: 'Scegli la frase in cui la parola è usata correttamente.',
				count: 5,
				tempo_medio_sec: 45,
				generatore: 'usage-cloze',
				suggerimento:
					'Non basta il significato: verifica transitività, particella e oggetto tipico (collocazione). Prova a sostituire mentalmente con un sinonimo che sai usare.'
			}
		]
	},
	{
		id: 'bunpo-dokkai',
		titolo_jp: '言語知識（文法）・読解',
		titolo_it: 'Grammatica e comprensione scritta',
		tempo_sezione_min: 55,
		mondai: [
			{
				slug: 'bunpo1',
				numero: 1,
				titolo_jp: '文の文法1（文法形式の判断）',
				titolo_it: 'Forma grammaticale',
				tipo: 'Scegli la forma/espressione che completa la frase.',
				count: 15,
				tempo_medio_sec: 40,
				generatore: 'cloze',
				suggerimento:
					'Guarda cosa precede il buco (nome/forma piana/て形…): molte espressioni reggono una connessione fissa. Occhio a particelle e a tempo/aspetto del verbo.'
			},
			{
				slug: 'kumitate',
				numero: 2,
				titolo_jp: '文の組み立て',
				titolo_it: 'Composizione della frase (★)',
				tipo: 'Ordina i pezzi e indica quale va nella casella ★.',
				count: 5,
				tempo_medio_sec: 60,
				generatore: 'curated',
				suggerimento:
					'Costruisci dai margini verso il ★: aggancia prima le coppie fisse (は…が, ので, という). Ricostruita la frase intera, poi conta fino alla ★.'
			},
			{
				slug: 'bunsho-bunpo',
				numero: 3,
				titolo_jp: '文章の文法',
				titolo_it: 'Grammatica nel testo',
				tipo: 'Completa i buchi di un breve testo (coesione).',
				count: 5,
				tempo_medio_sec: 50,
				generatore: 'curated',
				suggerimento:
					'Qui conta il filo del discorso: connettivi (それで/しかし/でも), そう/こう/ああ, e soggetto sottinteso. Rileggi la frase prima e dopo il buco.'
			},
			{
				slug: 'dokkai-tan',
				numero: 4,
				titolo_jp: '読解・短文',
				titolo_it: 'Lettura — testo breve',
				tipo: 'Leggi un testo breve (~150 caratteri) e rispondi.',
				count: 4,
				tempo_medio_sec: 150,
				generatore: 'curated',
				suggerimento:
					'Leggi prima la domanda, poi cerca la risposta nel testo. Occhio a しかし/でも che ribaltano e alle doppie negazioni.'
			},
			{
				slug: 'dokkai-chu',
				numero: 5,
				titolo_jp: '読解・中文',
				titolo_it: 'Lettura — testo medio',
				tipo: 'Leggi un testo medio (~250 caratteri) e rispondi.',
				count: 4,
				tempo_medio_sec: 200,
				generatore: 'curated',
				suggerimento:
					'Individua l’opinione dell’autore e il perché. I これ/それ rimandano a qualcosa scritto prima: risali sempre al referente.'
			},
			{
				slug: 'joho',
				numero: 6,
				titolo_jp: '情報検索',
				titolo_it: 'Ricerca di informazioni',
				tipo: 'Trova il dato giusto in un avviso/orario/volantino.',
				count: 2,
				tempo_medio_sec: 150,
				generatore: 'curated',
				suggerimento:
					'Non leggere tutto: parti dalle condizioni della domanda (chi, quando, quanto) e scorri cercando quei dati. Attento a note, asterischi ed eccezioni.'
			}
		]
	},
	{
		id: 'choukai',
		titolo_jp: '聴解',
		titolo_it: 'Comprensione orale',
		tempo_sezione_min: 35,
		mondai: [
			{
				slug: 'kadai',
				numero: 1,
				titolo_jp: '課題理解',
				titolo_it: 'Comprensione del compito',
				tipo: 'Ascolta e scegli cosa si deve fare dopo.',
				count: 8,
				tempo_medio_sec: 60,
				generatore: 'listening',
				suggerimento:
					'Spesso chiede cosa si fa PRIMA/DOPO/per prima cosa: individua le parole d’ordine — まず (prima cosa), その前に・先に (prima di), あとで (dopo), 次に (poi), e soprattutto やっぱり (ripensamento: cambia idea!). La risposta è l’azione FINALE decisa, non le proposte scartate.'
			},
			{
				slug: 'point',
				numero: 2,
				titolo_jp: 'ポイント理解',
				titolo_it: 'Comprensione del punto',
				tipo: 'Ascolta e scegli il dettaglio/la ragione richiesti.',
				count: 7,
				tempo_medio_sec: 60,
				generatore: 'listening',
				suggerimento:
					'Hai tempo per leggere le scelte prima: sai già cosa cercare (perché? quando? quanto?). Ignora il resto e resta su quel dato.'
			},
			{
				slug: 'hatsuwa',
				numero: 3,
				titolo_jp: '発話表現',
				titolo_it: 'Espressione adeguata',
				tipo: 'Guarda la situazione e scegli la battuta giusta.',
				count: 5,
				tempo_medio_sec: 30,
				generatore: 'curated',
				suggerimento:
					'Chiediti CHI parla A CHI: cambia keigo e direzione del favore (あげる/くれる/もらう). Scegli la formula adatta al ruolo, non solo grammaticale.'
			},
			{
				slug: 'sokuji',
				numero: 4,
				titolo_jp: '即時応答',
				titolo_it: 'Risposta immediata',
				tipo: 'Ascolta una battuta e scegli la risposta adatta.',
				count: 8,
				tempo_medio_sec: 15,
				generatore: 'curated',
				suggerimento:
					'Aggancia la coppia: domanda→risposta, offerta→accetta/rifiuta, scusa→va bene. Attento alle domande negative (〜じゃない？) e ai livelli di cortesia.'
			}
		]
	}
];

// Consegne standard per 問題 (stile N4 ufficiale). Mostrate sopra la domanda.
// Testo di istruzione generico (non copie: formato standard dell'esame).
export const CONSEGNE: Record<string, string> = {
	'kanji-yomi': '＿の ことばの 読み方として 最も よい ものを、一つ えらんでください。',
	hyoki: '＿の ことばは どう 書きますか。最も よい ものを 一つ えらんでください。',
	bunmyaku: '（　）に 入れるのに 最も よい ものを、一つ えらんでください。',
	iikae: '＿の ことばに 意味が 最も 近い ものを、一つ えらんでください。',
	yoho: 'つぎの ことばの 使い方として 最も よい ものを、一つ えらんでください。',
	bunpo1: '（　）に 入れるのに 最も よい ものを、一つ えらんでください。',
	kumitate: '★ に 入る ものを、一つ えらんでください。',
	'bunsho-bunpo': '（　）に 入れるのに 最も よい ものを、一つ えらんでください。',
	'dokkai-tan': 'つぎの 文章を 読んで、質問に 答えてください。',
	'dokkai-chu': 'つぎの 文章を 読んで、質問に 答えてください。',
	joho: 'つぎの お知らせを 読んで、質問に 答えてください。',
	kadai: 'まず 質問を 聞いてください。それから 話を 聞いて、答えを 一つ えらんでください。',
	point: 'まず 質問を 聞いてください。そのあと 話を 聞いて、答えを 一つ えらんでください。',
	hatsuwa: '絵を 見ながら 聞いてください。何と 言いますか、一つ えらんでください。',
	sokuji: '文を 聞いて、いちばん よい 返事を 一つ えらんでください。'
};

// --- Punteggio (per il report finale) --------------------------------------
// N4: due punteggi. 言語知識・読解 su 0–120 (minimo settoriale 38); 聴解 su 0–60
// (minimo 19). Si passa con totale ≥ 90/180 E rispettando entrambi i minimi.
// L'app mostra la % grezza per-mondai; la stima in punti è indicativa (il JLPT
// usa scaled scoring, non calcolabile esattamente da qui) e va etichettata tale.
export const EXAM_N4_SCORING = {
	linguaLettura: { max: 120, minimo: 38, sezioni: ['moji-goi', 'bunpo-dokkai'] as ExamSectionId[] },
	ascolto: { max: 60, minimo: 19, sezioni: ['choukai'] as ExamSectionId[] },
	totaleMinimo: 90,
	totaleMax: 180
} as const;

// --- Matrice di copertura dei punti caldi ricorrenti N4 ---------------------
// Ogni punto difficile ricorrente ↦ i mondai (slug) che lo allenano. Serve a
// garantire che gli item ORIGINALI dell'app coprano gli stessi punti che
// ricorrono nei mock reali, senza copiarne le domande, e ad alimentare il
// report (evidenzia i punti caldi ancora deboli).
export interface HotPoint {
	id: string;
	label: string; // etichetta didattica del punto
	mondai: string[]; // slug dei 問題 dove si allena
}

export const EXAM_N4_HOT_POINTS: HotPoint[] = [
	{ id: 'jita', label: '自動詞 / 他動詞 (transitivi e intransitivi)', mondai: ['yoho', 'bunpo1', 'kumitate'] },
	{ id: 'juju', label: 'あげる / くれる / もらう (授受, dare e ricevere)', mondai: ['bunpo1', 'hatsuwa', 'sokuji'] },
	{ id: 'joken', label: 'と / ば / たら / なら (condizionali)', mondai: ['bunpo1', 'kumitate', 'bunsho-bunpo'] },
	{ id: 'keigo', label: '敬語 (linguaggio cortese: 尊敬語・謙譲語)', mondai: ['bunpo1', 'hatsuwa', 'sokuji'] },
	{ id: 'shieki-ukemi', label: '使役・受身 (causativo e passivo)', mondai: ['bunpo1', 'kumitate'] },
	{ id: 'youtai', label: '〜そう / よう / らしい / みたい (apparenza e supposizione)', mondai: ['bunpo1', 'bunmyaku'] },
	{ id: 'setsuzoku', label: '接続詞・副詞 (connettivi e avverbi)', mondai: ['bunsho-bunpo', 'bunmyaku', 'dokkai-chu'] },
	{ id: 'joshi', label: '助詞 (particelle: に/で/へ/を/が…)', mondai: ['bunpo1', 'kumitate'] },
	{ id: 'fukushi-goi', label: 'Lessico e collocazioni (avverbi, verbi composti)', mondai: ['bunmyaku', 'yoho', 'iikae'] },
	{ id: 'gimon', label: '疑問詞 (interrogativi: どう / どうやって / どういう / どんな / どの / どのぐらい)', mondai: ['bunpo1', 'sokuji'] }
];

// --- Giochi/attività esistenti utili per tipo di domanda --------------------
// Mappa 問題 (slug) → attività già presenti nell'app che allenano quel tipo.
// Usata dalla landing per suggerire dove esercitarsi; da estendere man mano.
export interface GiocoUtile {
	label: string;
	href: string; // relativo, senza base
}

export const MONDAI_GIOCHI_UTILI: Record<string, GiocoUtile[]> = {
	bunmyaku: [
		{ label: '🔁 言い換え', href: 'iikae' },
		{ label: '🎚️ Avverbi', href: 'avverbi' }
	],
	iikae: [{ label: '🔁 言い換え', href: 'iikae' }],
	yoho: [
		{ label: '↔️ Transitivi', href: 'transitivi' },
		{ label: '🔀 Coppie difficili', href: 'coppie' }
	],
	bunpo1: [
		{ label: '🎲 Certezza', href: 'certezza' },
		{ label: '🧬 Catena di forme', href: 'catena' },
		{ label: '✂️ Contrazioni', href: 'contrazioni' }
	],
	kumitate: [{ label: '🧩 Riordina la frase', href: 'riordina' }],
	'bunsho-bunpo': [{ label: '📖 Skimming', href: 'skimming' }],
	'dokkai-tan': [
		{ label: '📚 Lettura veloce', href: 'lettura' },
		{ label: '📖 Skimming', href: 'skimming' }
	],
	'dokkai-chu': [
		{ label: '📚 Lettura veloce', href: 'lettura' },
		{ label: '📖 Skimming', href: 'skimming' }
	],
	joho: [{ label: '📖 Skimming', href: 'skimming' }],
	kadai: [{ label: '👂 Choukai', href: 'choukai' }],
	point: [{ label: '👂 Choukai', href: 'choukai' }],
	hatsuwa: [
		{ label: '🙇 Keigo', href: 'keigo' },
		{ label: '🗣️ Relazioni', href: 'relazioni' },
		{ label: '🎁 Direzione del favore', href: 'esame/gioco/juju' }
	],
	sokuji: [
		{ label: '🗣️ Relazioni', href: 'relazioni' },
		{ label: '📅 Appuntamento', href: 'appuntamento' }
	]
};

// --- Item curati originali (star, informazione, ascolto…) -------------------
// Popolati nelle Fasi 2–3, uno alla volta. Ogni item ha la spiegazione della
// risposta (perché giusta / perché sbagliate) scritta dall'insegnante.
export interface ExamExplanation {
	perche_giusta: string;
	perche_sbagliate: string[]; // una nota per ciascun distrattore, in ordine di opzione
}

export interface CuratedExamItem {
	id: string;
	mondai: string; // slug del 問題
	livello_jlpt: 'N4';
	prompt: string; // consegna/frase (con ★ o buco dove serve)
	choices: string[];
	correct: number; // indice in choices
	traduzione?: string; // traduzione italiana della frase (mostrata nei risultati)
	// Tier di difficoltà del contenuto: 'facile' (versione semplice, per il
	// livello Facile) o 'difficile' (vicino all'esame). Assente = adatto a tutti.
	tier?: 'facile' | 'difficile';
	// Frase completa (JP) per i 問題 in cui si riempiono spazi (組み立て): le parti
	// inserite vanno tra 【…】 (sottolineate nei risultati) e la frase è ascoltabile.
	frase_completa?: string;
	// 発話表現: nome file immagine della situazione, in static/esame/hatsuwa/ (es.
	// 'ha-1.webp'). Assente → situazione mostrata a testo. Opzioni sempre solo-audio.
	immagine?: string;
	spiegazione: ExamExplanation;
	suggerimento?: string; // override del suggerimento del mondai, se serve
	// Punti caldi allenati (id in EXAM_N4_HOT_POINTS): per la matrice di copertura.
	hot_points?: string[];
}

// Item curati originali per i 問題 non coperti dagli engine. Le domande di
// 漢字読み/表記 hanno il testo SENZA furigana (la lettura è proprio ciò che si
// chiede); il termine oggetto della domanda è tra 【 】.
export const CURATED_ITEMS: CuratedExamItem[] = [
	// ── 漢字読み (lettura kanji) ──────────────────────────────────────────
	{
		id: 'ky-1', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: '来週、東京へ【旅行】します。', choices: ['りょこう', 'りょこお', 'りゅこう', 'りよこう'], correct: 0,
		spiegazione: { perche_giusta: '旅行 = りょこう.', perche_sbagliate: ['la vocale lunga si scrive こう, non こお', 'りゅ (piccola ゅ) è errato: serve りょ', 'manca lo yōon: りよ invece di りょ'] }
	},
	{
		id: 'ky-2', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: '毎朝、【新聞】を 読みます。', choices: ['しんぶん', 'しんもん', 'しんぷん', 'じんぶん'], correct: 0,
		spiegazione: { perche_giusta: '新聞 = しんぶん.', perche_sbagliate: ['聞 si legge ぶん/もん, ma qui è しんぶん, non しんもん', 'ぷん (handakuten) è errato', 'し, non じ: 新 = しん'] }
	},
	{
		id: 'ky-3', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: '子どもが 【病院】で 泣いて いた。', choices: ['びょういん', 'びよういん', 'びょうえん', 'びょいん'], correct: 0,
		spiegazione: { perche_giusta: '病院 = びょういん.', perche_sbagliate: ['びよういん è 美容院 (parrucchiere): attento alla ょ piccola', 'えん è errato: 院 = いん', 'manca la vocale lunga びょう'] }
	},
	{
		id: 'ky-4', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: '駅前に 人が 【集まる】。', choices: ['あつまる', 'あづまる', 'あつめる', 'しゅうまる'], correct: 0,
		spiegazione: { perche_giusta: '集まる (intransitivo) = あつまる.', perche_sbagliate: ['づ è errato: si scrive つ', 'あつめる è il transitivo 集める («radunare»)', 'しゅう è la lettura on, non quella di 集まる'] }
	},
	{
		id: 'ky-5', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: 'その 日は ちょっと 【都合】が 悪い。', choices: ['つごう', 'とごう', 'つごお', 'つあい'], correct: 0,
		spiegazione: { perche_giusta: '都合 = つごう («circostanze/comodo»).', perche_sbagliate: ['都 qui è つ, non と', 'la vocale lunga si scrive ごう, non ごお', 'つあい non è una lettura di 都合'] }
	},
	{
		id: 'ky-6', mondai: 'kanji-yomi', livello_jlpt: 'N4',
		prompt: '【親切】な 店員さんでした。', choices: ['しんせつ', 'しんぜつ', 'しんせち', 'おやせつ'], correct: 0,
		spiegazione: { perche_giusta: '親切 = しんせつ.', perche_sbagliate: ['ぜ (dakuten) è errato: せ', 'せち è errato: せつ', 'おや è la lettura kun di 親, non in questo composto'] }
	},

	// ── 表記 (kana → kanji) ─────────────────────────────────────────────
	{
		id: 'hy-1', mondai: 'hyoki', livello_jlpt: 'N4',
		prompt: '朝 早く おきて、まどを【あける】。', choices: ['開ける', '明ける', '空ける', '閉ける'], correct: 0,
		spiegazione: { perche_giusta: '«aprire la finestra» = 開ける.', perche_sbagliate: ['明ける è «albeggiare/finire (un periodo)»', '空ける è «svuotare/lasciare libero»', '閉ける non esiste (閉める = chiudere)'] }
	},
	{
		id: 'hy-2', mondai: 'hyoki', livello_jlpt: 'N4',
		prompt: 'この 店の 服は とても【やすい】。', choices: ['安い', '易い', '低い', '悪い'], correct: 0,
		spiegazione: { perche_giusta: '«economico» = 安い.', perche_sbagliate: ['易い (やすい) è «facile», altro significato', '低い = ひくい («basso»)', '悪い = わるい («cattivo»)'] }
	},
	{
		id: 'hy-3', mondai: 'hyoki', livello_jlpt: 'N4',
		prompt: '毎日 日本語を【べんきょう】する。', choices: ['勉強', '勉張', '勉況', '免強'], correct: 0,
		spiegazione: { perche_giusta: '勉強 = べんきょう.', perche_sbagliate: ['張 (ちょう) non è 強', '況 non c’entra', '免 (めん) non è 勉'] }
	},
	{
		id: 'hy-4', mondai: 'hyoki', livello_jlpt: 'N4',
		prompt: 'あさ 早く 電車に のって かいしゃへ 行く。〔【かいしゃ】〕', choices: ['会社', '会車', '合社', '回社'], correct: 0,
		spiegazione: { perche_giusta: '会社 = かいしゃ.', perche_sbagliate: ['車 (くるま) non è 社', '合 (ごう) non è 会', '回 (かい) ha lo stesso suono ma non è 会'] }
	},
	{
		id: 'hy-5', mondai: 'hyoki', livello_jlpt: 'N4',
		prompt: '電気を【けす】のを 忘れた。', choices: ['消す', '治す', '直す', '冷す'], correct: 0,
		spiegazione: { perche_giusta: '«spegnere» = 消す.', perche_sbagliate: ['治す = なおす («curare»)', '直す = なおす («riparare»)', '冷す/冷やす = ひやす («raffreddare»)'] }
	},

	// ── 文の組み立て (★) ────────────────────────────────────────────────
	{
		id: 'ku-1', mondai: 'kumitate', livello_jlpt: 'N4',
		prompt: '★に 入るのは? 「私は ＿① ＿② ★③ ＿④ です。」 語群: 映画を・見に・行く・つもり',
		choices: ['行く', '見に', '映画を', 'つもり'], correct: 0,
		traduzione: 'Frase completa: 私は 映画を 見に 行く つもり です — «Ho intenzione di andare a vedere un film».',
		frase_completa: '私[わたし]は【映画[えいが]を見[み]に行[い]くつもり】です。',
		spiegazione: { perche_giusta: 'Ordine: 映画を→見に→行く→つもり («ho intenzione di andare a vedere un film»); alla ★ (3ª casella) va 行く.', perche_sbagliate: ['見に va nella 2ª casella', '映画を va nella 1ª casella', 'つもり chiude, nella 4ª casella'] }
	},
	{
		id: 'ku-2', mondai: 'kumitate', livello_jlpt: 'N4',
		prompt: '★に 入るのは? 「日本語が ＿① ＿② ★③ ＿④。」 語群: 話せる・ように・なり・たい',
		choices: ['なり', 'ように', '話せる', 'たい'], correct: 0,
		traduzione: 'Frase completa: 日本語が 話せる ように なりたい — «Voglio arrivare a saper parlare giapponese».',
		frase_completa: '日本語[にほんご]が【話[はな]せるようになり】たい。',
		spiegazione: { perche_giusta: 'Pattern 〜ようになる: 話せる→ように→なり→たい («voglio arrivare a saper parlare»); alla ★ va なり.', perche_sbagliate: ['ように va nella 2ª casella', '話せる apre, nella 1ª casella', 'たい chiude, nella 4ª casella'] }
	},

	// ── 情報検索 (ricerca informazioni) ─────────────────────────────────
	{
		id: 'jo-1', mondai: 'joho', livello_jlpt: 'N4',
		prompt: '〔図書館の 案内〕開館 9:00〜19:00／休館日 月曜／貸出 一人 5冊まで、2週間。 問: 本は 何冊まで 借りられますか。',
		choices: ['5冊', '2冊', '10冊', '15冊'], correct: 0,
		spiegazione: { perche_giusta: 'Nell’avviso: «一人 5冊まで».', perche_sbagliate: ['2 è la durata (2週間), non il numero di libri', '10 non compare', '15 non compare'] }
	},
	{
		id: 'jo-2', mondai: 'joho', livello_jlpt: 'N4',
		prompt: '〔バスの 時刻〕平日 7:00・8:00・9:00 発／土日 8:00・10:00 発。 問: 日曜の 朝、9時の バスは ありますか。',
		choices: ['ない', 'ある', '7時なら ある', '毎時 ある'], correct: 0,
		spiegazione: { perche_giusta: 'La domenica (土日) parte solo alle 8:00 e 10:00: alle 9 non c’è.', perche_sbagliate: ['le 9:00 sono solo nei feriali', '7:00 è solo nei feriali', 'non è ogni ora'] }
	},

	// ── 読解 短文 ──────────────────────────────────────────────────────
	{
		id: 'dt-1', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'facile',
		prompt: '〔文章〕私の 町には 大きな 図書館が あります。日曜は 人が 多いですが、平日の 朝は 静かで、ゆっくり 本が 読めます。だから 私は 平日の 朝に よく 行きます。 問: この 人は いつ 図書館に 行きますか。',
		choices: ['平日の 朝', '日曜', '平日の 夜', '毎日'], correct: 0,
		traduzione: 'Nella mia città c’è una grande biblioteca. La domenica c’è molta gente, ma nei giorni feriali di mattina è tranquilla e si legge con calma. Perciò io ci vado spesso i feriali di mattina. — Quando va in biblioteca questa persona?',
		spiegazione: { perche_giusta: '«だから 私は 平日の 朝に よく 行きます».', perche_sbagliate: ['la domenica è affollata (ci va poco)', 'la sera non è nominata', '«毎日» non è detto: dice «よく» nei feriali'] }
	},
	{
		id: 'dt-2', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'facile',
		prompt: '〔文章〕田中さんは 料理が 好きで、週末に よく 作ります。でも、食べるより 作るほうが 好きだと 言って います。 問: 田中さんに ついて 正しいのは?',
		choices: ['作るのが 好きだ', '食べるのが 一番 好きだ', '料理が きらいだ', '毎日 作る'], correct: 0,
		traduzione: 'A Tanaka piace cucinare e nei weekend cucina spesso. Dice però che, più che mangiare, le piace di più cucinare. — Cosa è vero riguardo a Tanaka?',
		spiegazione: { perche_giusta: '«作るほうが 好きだ»: le piace più cucinare che mangiare.', perche_sbagliate: ['dice il contrario: preferisce cucinare', 'ama cucinare, non la odia', 'cucina nei weekend, non ogni giorno'] }
	},
	{
		id: 'dt-3', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'facile',
		prompt: '〔お知らせ〕あした プールは 掃除の ため 使えません。あさっては いつも どおり 使えます。 問: プールが 使えないのは いつですか。',
		choices: ['あした', 'きょう', 'あさって', '毎日'], correct: 0,
		traduzione: 'Avviso: domani la piscina non è utilizzabile per pulizie. Dopodomani sarà utilizzabile come sempre. — Quando non è utilizzabile la piscina?',
		spiegazione: { perche_giusta: '«あした…使えません».', perche_sbagliate: ['oggi non è menzionato', 'dopodomani torna utilizzabile', 'solo domani, non ogni giorno'] }
	},

	// ── 読解 中文 ──────────────────────────────────────────────────────
	{
		id: 'dc-1', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'facile',
		prompt: '〔文章〕最近、自転車で 通勤する 人が 増えて います。車より お金が かからないし、運動にも なります。私も 二年前から 自転車で 会社に 行って いますが、健康に なったと 感じます。ただ、雨の 日は 電車を 使います。 問: この 人は なぜ 自転車で 通勤しますか。',
		choices: ['お金が かからず 運動に なるから', '車を 持って いないから', '会社が 近いから', '電車が きらいだから'], correct: 0,
		traduzione: 'Ultimamente aumentano le persone che vanno al lavoro in bici. Costa meno dell’auto e fa anche muovere. Anch’io da due anni vado in ufficio in bici e sento di essere più in salute. Però nei giorni di pioggia prendo il treno. — Perché questa persona va al lavoro in bici?',
		spiegazione: { perche_giusta: '«車より お金が かからないし、運動にも なります».', perche_sbagliate: ['non dice di non avere l’auto', 'la vicinanza non è nominata', 'anzi usa il treno quando piove'] }
	},
	{
		id: 'dc-2', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'facile',
		prompt: '〔文章〕山田さんは 先週 引っ越しました。新しい 家は 駅から 遠いですが、静かで 広いです。前の 家は 駅に 近くて 便利でしたが、せまくて 音も うるさかったそうです。 問: 新しい 家に ついて 正しいのは?',
		choices: ['静かで 広い', '駅に 近い', 'せまい', 'うるさい'], correct: 0,
		traduzione: 'Yamada ha traslocato la settimana scorsa. La casa nuova è lontana dalla stazione, ma è tranquilla e spaziosa. La vecchia era vicina alla stazione e comoda, ma stretta e rumorosa. — Cosa è vero sulla casa nuova?',
		spiegazione: { perche_giusta: '«新しい 家は…静かで 広いです».', perche_sbagliate: ['la nuova è lontana dalla stazione', 'stretta era la vecchia casa', 'rumorosa era la vecchia casa'] }
	},

	// ── 課題理解 (ascolto: cosa fare dopo) ──────────────────────────────
	{
		id: 'ka-1', mondai: 'kadai', livello_jlpt: 'N4',
		prompt: '〔会話〕女:「会議の 資料、コピーは 終わった?」 男:「はい。あとで 配ります。」 女:「じゃ、その前に 部長に 見せて。」 問: 男の人は これから 何を しますか。',
		choices: ['部長に 資料を 見せる', '資料を コピーする', '資料を 配る', '会議を 始める'], correct: 0,
		traduzione: '«I documenti della riunione, le copie sono finite?» «Sì, li distribuisco dopo.» «Allora, prima mostrali al capo reparto.» — Cosa farà ora l’uomo?',
		spiegazione: { perche_giusta: '«その前に 部長に 見せて»: prima di distribuire, mostrarli al capo.', perche_sbagliate: ['la copia è già finita', 'distribuire viene dopo', 'iniziare la riunione non è richiesto'] }
	},
	{
		id: 'ka-2', mondai: 'kadai', livello_jlpt: 'N4',
		prompt: '〔会話〕母:「買い物、行って くれる? 牛乳と パン。」 子:「いいよ。」 母:「あ、パンは まだ あったわ。牛乳だけで いい。」 問: 子どもは 何を 買いますか。',
		choices: ['牛乳', '牛乳と パン', 'パン', '何も 買わない'], correct: 0,
		traduzione: '«Vai a fare la spesa? Latte e pane.» «Ok.» «Ah, il pane c’è ancora. Basta il latte.» — Cosa compra il bambino?',
		spiegazione: { perche_giusta: '«牛乳だけで いい»: solo il latte.', perche_sbagliate: ['il pane c’è ancora, non serve', 'il pane è stato tolto dalla lista', 'la spesa la fa comunque'] }
	},
	{
		id: 'ka-3', mondai: 'kadai', livello_jlpt: 'N4',
		prompt: '〔会話〕先生:「レポートは 金曜までに 出して。メールでも いいですよ。」 学生:「わかりました。」 問: レポートは どう 出しても いいですか。',
		choices: ['メールで 出す', '月曜に 出す', '電話で 伝える', '出さなくて いい'], correct: 0,
		traduzione: '«Consegna la relazione entro venerdì. Va bene anche per email.» «Capito.» — Come si può consegnare la relazione?',
		spiegazione: { perche_giusta: '«メールでも いい»: si può consegnare via email.', perche_sbagliate: ['la scadenza è venerdì, non lunedì', 'il telefono non è previsto', 'va comunque consegnata'] }
	},

	// ── ポイント理解 (ascolto: dettaglio/ragione) ───────────────────────
	{
		id: 'po-1', mondai: 'point', livello_jlpt: 'N4',
		prompt: '〔会話〕男:「どうして 遅れたの?」 女:「電車が 事故で 止まっちゃって。」 問: 女の人は なぜ 遅れましたか。',
		choices: ['電車が 止まったから', '寝坊したから', '道が 混んで いたから', '忘れ物を したから'], correct: 0,
		traduzione: '«Perché sei in ritardo?» «Il treno si è fermato per un incidente.» — Perché è in ritardo la donna?',
		spiegazione: { perche_giusta: '«電車が 事故で 止まっちゃって».', perche_sbagliate: ['non parla di aver dormito troppo', 'non parla di traffico', 'non parla di oggetti dimenticati'] }
	},
	{
		id: 'po-2', mondai: 'point', livello_jlpt: 'N4',
		prompt: '〔天気予報〕「明日は 朝 雨ですが、昼から 晴れる でしょう。」 問: 明日の 昼の 天気は?',
		choices: ['晴れ', '雨', '雪', 'くもり'], correct: 0,
		traduzione: '«Domani mattina pioggia, ma dal pomeriggio dovrebbe schiarire.» — Che tempo farà domani pomeriggio?',
		spiegazione: { perche_giusta: '«昼から 晴れる でしょう».', perche_sbagliate: ['la pioggia è al mattino', 'la neve non è nominata', 'il nuvoloso non è nominato'] }
	},
	{
		id: 'po-3', mondai: 'point', livello_jlpt: 'N4',
		prompt: '〔会話〕客:「この シャツ、青は ありますか。」 店員:「青は ありますが、赤は 売り切れです。」 問: どの 色が ありませんか。',
		choices: ['赤', '青', '白', '黒'], correct: 0,
		traduzione: '«Avete questa camicia in blu?» «Il blu sì, ma il rosso è esaurito.» — Quale colore non c’è?',
		spiegazione: { perche_giusta: '«赤は 売り切れ»: il rosso è esaurito.', perche_sbagliate: ['il blu c’è', 'il bianco non è nominato', 'il nero non è nominato'] }
	},

	// ── 即時応答 (ascolto: risposta immediata) ──────────────────────────
	{
		id: 'so-1', mondai: 'sokuji', livello_jlpt: 'N4',
		prompt: '「この 資料、コピーして おきましょうか。」',
		choices: ['あ、お願いします。', 'はい、どういたしまして。', 'いいえ、こちらこそ。'], correct: 0,
		traduzione: '«Vuole che le faccia le fotocopie di questo documento?»',
		spiegazione: { perche_giusta: 'A un’offerta («devo farlo io?») si accetta con お願いします.', perche_sbagliate: ['どういたしまして risponde a un «grazie»', 'こちらこそ risponde a un ringraziamento/saluto'] }
	},
	{
		id: 'so-2', mondai: 'sokuji', livello_jlpt: 'N4',
		prompt: '（会社で、帰る 同僚が）「お先に 失礼します。」',
		choices: ['お疲れさまでした。', 'いらっしゃいませ。', 'いただきます。'], correct: 0,
		traduzione: '«Vado via, con permesso» (detto da chi esce prima dal lavoro).',
		spiegazione: { perche_giusta: 'A chi va via prima si risponde お疲れさまでした.', perche_sbagliate: ['いらっしゃいませ è per accogliere un cliente', 'いただきます si dice prima di mangiare'] }
	},
	{
		id: 'so-3', mondai: 'sokuji', livello_jlpt: 'N4',
		prompt: '（友だちに）「日曜、映画でも 見に 行かない?」',
		choices: ['うん、いいね。', 'はい、行きました。', 'いいえ、けっこうです。'], correct: 0,
		traduzione: '«Domenica, che ne dici di andare a vedere un film?»',
		spiegazione: { perche_giusta: 'A un invito informale si accetta con うん、いいね.', perche_sbagliate: ['行きました è al passato: l’invito è per il futuro', 'けっこうです è un rifiuto brusco, inadatto tra amici'] }
	},
	{
		id: 'so-4', mondai: 'sokuji', livello_jlpt: 'N4',
		prompt: '「すみません、ペンを 借りても いいですか。」',
		choices: ['ええ、どうぞ。', 'はい、借りました。', 'いいえ、どういたしまして。'], correct: 0,
		traduzione: '«Scusi, posso prendere in prestito una penna?»',
		spiegazione: { perche_giusta: 'A una richiesta di permesso si concede con どうぞ.', perche_sbagliate: ['借りました è al passato: qui si chiede il permesso', 'どういたしまして non risponde a una richiesta'] }
	},
	{
		id: 'so-5', mondai: 'sokuji', livello_jlpt: 'N4',
		prompt: '「あれ、まだ 昼ごはん 食べて ないの?」',
		choices: ['うん、これから。', 'はい、食べたよ。', 'いいえ、まだだよ。'], correct: 0,
		traduzione: '«Ehi, non hai ancora pranzato?»',
		spiegazione: { perche_giusta: 'Alla domanda negativa «non hai ancora mangiato?» si conferma con うん、これから («no, adesso»).', perche_sbagliate: ['«食べたよ» contraddice la situazione', 'mescola いいえ e まだ in modo incoerente'] }
	},

	// ── 言い換え類義 (parafrasi / sinonimi) ──────────────────────────────
	{
		id: 'ii-1', mondai: 'iikae', livello_jlpt: 'N4',
		prompt: 'この 問題は かんたんです。 ≒ ?', choices: ['この 問題は やさしいです。', 'この 問題は むずかしいです。', 'この 問題は 大切です。', 'この 問題は 多いです。'], correct: 0,
		traduzione: '«Questo problema è facile.»',
		spiegazione: { perche_giusta: 'かんたん ≒ やさしい («facile»).', perche_sbagliate: ['むずかしい è il contrario («difficile»)', '大切 = «importante», altro senso', '多い = «numeroso», altro senso'] }
	},
	{
		id: 'ii-2', mondai: 'iikae', livello_jlpt: 'N4',
		prompt: '田中さんは この町で 有名です。 ≒ ?', choices: ['田中さんは よく 知られて います。', '田中さんは しずかです。', '田中さんは いそがしいです。', '田中さんは 親切です。'], correct: 0,
		traduzione: '«Tanaka è famoso in questa città.»',
		spiegazione: { perche_giusta: '有名 ≒ よく 知られて いる («conosciuto»).', perche_sbagliate: ['しずか = «tranquillo»', 'いそがしい = «occupato»', '親切 = «gentile»'] }
	},
	{
		id: 'ii-3', mondai: 'iikae', livello_jlpt: 'N4',
		prompt: 'もう お金が ありません。 ≒ ?', choices: ['お金を 全部 使いました。', 'お金が たくさん あります。', 'お金を もらいました。'], correct: 0,
		traduzione: '«Non ho più soldi.»',
		spiegazione: { perche_giusta: '«non ho più soldi» ≒ «li ho spesi tutti».', perche_sbagliate: ['«ne ho tanti» è il contrario', '«ho ricevuto soldi» è il contrario'] }
	},
	{
		id: 'ii-4', mondai: 'iikae', livello_jlpt: 'N4',
		prompt: 'この 店は いつも すいて います。 ≒ ?', choices: ['この 店は いつも 人が 少ない。', 'この 店は いつも 人が 多い。', 'この 店は いつも しまって いる。'], correct: 0,
		traduzione: '«Questo locale è sempre poco affollato.»',
		spiegazione: { perche_giusta: 'すいて いる ≒ 人が 少ない («c’è poca gente»).', perche_sbagliate: ['人が 多い (混んで いる) è il contrario', 'しまって いる = «è chiuso», altro senso'] }
	},

	// ── 文脈規定 (parola nel contesto) ──────────────────────────────────
	{
		id: 'bm-1', mondai: 'bunmyaku', livello_jlpt: 'N4',
		prompt: '約束[やくそく]の 時間[じかん]に ＿＿ ように、早[はや]く 家[いえ]を 出[で]た。', choices: ['遅[おく]れない', '忘[わす]れない', '間違[まちが]えない', '慌[あわ]てない'], correct: 0,
		traduzione: 'Sono uscito presto per non arrivare tardi all’appuntamento.',
		spiegazione: { perche_giusta: '時間に 遅れない = «non arrivare tardi all’orario»: regge 〜に.', perche_sbagliate: ['忘れない = «non dimenticare» (l’appuntamento, non l’orario)', '間違えない = «non sbagliare» (di solito il luogo/strada)', '慌てない = «non agitarsi»: non regge 時間に'] }
	},
	{
		id: 'bm-2', mondai: 'bunmyaku', livello_jlpt: 'N4',
		prompt: 'この 薬[くすり]を 飲[の]むと、熱[ねつ]が ＿＿。', choices: ['下[さ]がる', '上[あ]がる', '増[ふ]える', '始[はじ]まる'], correct: 0,
		traduzione: 'Se prendi questa medicina, la febbre scende.',
		spiegazione: { perche_giusta: '«la febbre scende» → 熱が下がる.', perche_sbagliate: ['上がる = «sale», il contrario', '増える = «aumenta (di numero)», non per la febbre', '始まる = «comincia»'] }
	},
	{
		id: 'bm-3', mondai: 'bunmyaku', livello_jlpt: 'N4',
		prompt: '電車[でんしゃ]が こんで いて、駅[えき]まで ずっと ＿＿ いた。', choices: ['立[た]って', '座[すわ]って', '待[ま]って', '我慢[がまん]して'], correct: 0,
		traduzione: 'Il treno era pieno, sono rimasto in piedi fino alla stazione.',
		spiegazione: { perche_giusta: 'Treno affollato → si resta 立って («in piedi»).', perche_sbagliate: ['座って = «seduto», ma è pieno', '待って = «aspettando», non descrive la posizione', '我慢して = «sopportando», plausibile ma non è la posizione'] }
	},

	// ── 用法 (uso corretto) ─────────────────────────────────────────────
	{
		id: 'yo-1', mondai: 'yoho', livello_jlpt: 'N4',
		prompt: '「倒[たお]れる」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['台風[たいふう]で 大[おお]きな 木[き]が 倒[たお]れた。', 'コップを 倒[たお]れて しまった。', '弟[おとうと]が 荷物[にもつ]を 倒[たお]れた。', '本[ほん]を たなに 倒[たお]れた。'], correct: 0,
		spiegazione: { perche_giusta: '倒れる è intransitivo (cade da sé): 木が倒れた.', perche_sbagliate: ['con un oggetto (コップを) serve il transitivo 倒す', 'stessa cosa: 荷物を…倒した', '«mettere sullo scaffale» non è 倒れる'] }
	},
	{
		id: 'yo-2', mondai: 'yoho', livello_jlpt: 'N4',
		prompt: '「間[ま]に 合[あ]う」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['急[いそ]げば、終電[しゅうでん]に 間[ま]に 合[あ]う。', 'この 服[ふく]は 私[わたし]に 間[ま]に 合[あ]う。', '答[こた]えが 間[ま]に 合[あ]って いた。', '友[とも]だちと 駅[えき]で 間[ま]に 合[あ]った。'], correct: 0,
		spiegazione: { perche_giusta: '間に合う = «fare in tempo»: 終電に間に合う.', perche_sbagliate: ['per una taglia si usa 合う (合っている), non 間に合う', 'per «giusto/corretto» si usa 合っている', 'per «incontrarsi» si usa 会う'] }
	},

	// ── 文の文法1 (forma grammaticale) ──────────────────────────────────
	{
		id: 'bp-1', mondai: 'bunpo1', livello_jlpt: 'N4',
		prompt: '日本[にほん]に 来[き]て ＿＿、もう 三年[さんねん]に なります。', choices: ['から', 'まで', 'のに', 'ため'], correct: 0,
		traduzione: 'Sono ormai tre anni da quando sono venuto in Giappone.',
		spiegazione: { perche_giusta: '〜てから = «da quando»: 来てから三年になる.', perche_sbagliate: ['まで indica il limite, non l’origine temporale', 'のに = «nonostante»', 'ため = «a causa di/per lo scopo»'] }
	},
	{
		id: 'bp-2', mondai: 'bunpo1', livello_jlpt: 'N4',
		prompt: 'テレビを ＿＿ まま、寝[ね]て しまった。', choices: ['つけた', 'つけて', 'つける', 'つけない'], correct: 0,
		traduzione: 'Mi sono addormentato lasciando la TV accesa.',
		spiegazione: { perche_giusta: '〜たまま = «lasciando (nello stato di)»: つけたまま («con la TV accesa»).', perche_sbagliate: ['つけて è la て forma, non regge まま', 'つける (piano) non forma 〜まま di stato', 'つけない capovolge il senso'] }
	},
	{
		id: 'bp-3', mondai: 'bunpo1', livello_jlpt: 'N4',
		prompt: '毎日[まいにち] 練習[れんしゅう]して、日本語[にほんご]が 話[はな]せる ＿＿ なった。', choices: ['ように', 'ことに', 'そうに', 'ために'], correct: 0,
		traduzione: 'A furia di allenarmi ogni giorno, sono arrivato a saper parlare giapponese.',
		spiegazione: { perche_giusta: '〜ようになる = «arrivare a (poter) fare»: 話せるようになった.', perche_sbagliate: ['〜ことになる = «si decide che», non un cambio di capacità', 'そうに (apparenza) non regge qui', 'ために = «per lo scopo/a causa»'] }
	},

	// ── 文章の文法 (coesione nel testo) ─────────────────────────────────
	{
		id: 'bb-1', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile',
		prompt: '今日[きょう]は 朝[あさ]から 雨[あめ]だった。＿＿、サッカーの 練習[れんしゅう]は 中止[ちゅうし]に なった。', choices: ['それで', 'しかし', 'それに', 'たとえば'], correct: 0,
		traduzione: 'Oggi pioveva dal mattino. Perciò l’allenamento di calcio è stato annullato.',
		spiegazione: { perche_giusta: 'それで introduce la conseguenza (pioggia → allenamento annullato).', perche_sbagliate: ['しかし = contrasto, qui è una causa-effetto', 'それに = aggiunta', 'たとえば = «per esempio»'] }
	},
	{
		id: 'bb-2', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile',
		prompt: '弟[おとうと]は まだ 五歳[ごさい]だ。＿＿、漢字[かんじ]が 少[すこ]し 読[よ]める。', choices: ['でも', 'だから', 'それで', 'つまり'], correct: 0,
		traduzione: 'Mio fratello minore ha solo cinque anni. Però sa leggere qualche kanji.',
		spiegazione: { perche_giusta: 'で も segnala il contrasto: piccolo, «eppure» legge kanji.', perche_sbagliate: ['だから darebbe una conseguenza logica, qui c’è sorpresa', 'それで = effetto naturale', 'つまり = riformulazione'] }
	},

	// ── 発話表現 (battuta adeguata alla situazione) ─────────────────────
	{
		id: 'ha-1', mondai: 'hatsuwa', livello_jlpt: 'N4',
		prompt: '友[とも]だちの 家[いえ]に 上[あ]がる とき、何[なん]と 言[い]いますか。', choices: ['おじゃまします。', 'いただきます。', 'ごちそうさま。', 'ただいま。'], correct: 0,
		immagine: 'ha-1.svg',
		traduzione: 'Cosa dici quando entri in casa di un amico?',
		spiegazione: { perche_giusta: 'Entrando in casa altrui si dice おじゃまします.', perche_sbagliate: ['いただきます si dice prima di mangiare', 'ごちそうさま dopo aver mangiato', 'ただいま si dice tornando a casa PROPRIA'] }
	},
	{
		id: 'ha-2', mondai: 'hatsuwa', livello_jlpt: 'N4',
		prompt: '店[みせ]で 店員[てんいん]を 呼[よ]びたい とき、何[なん]と 言[い]いますか。', choices: ['すみません。', 'ごめんください。', 'おつかれさま。', 'しつれいしました。'], correct: 0,
		immagine: 'ha-2.svg',
		traduzione: 'Cosa dici quando vuoi chiamare il commesso in un negozio?',
		spiegazione: { perche_giusta: 'Per chiamare il personale: すみません.', perche_sbagliate: ['ごめんください si usa entrando in una casa/negozio vuoto', 'おつかれさま è tra colleghi', 'しつれいしました = «mi scusi (per il disturbo fatto)»'] }
	},
	{
		id: 'ha-3', mondai: 'hatsuwa', livello_jlpt: 'N4',
		prompt: '人[ひと]の 足[あし]を 踏[ふ]んで しまった とき、何[なん]と 言[い]いますか。', choices: ['あ、すみません。', 'どうぞ。', 'おだいじに。', 'よろしく。'], correct: 0,
		immagine: 'ha-3.svg',
		traduzione: 'Cosa dici quando pesti il piede a qualcuno?',
		spiegazione: { perche_giusta: 'Ci si scusa: あ、すみません.', perche_sbagliate: ['どうぞ = «prego», offrire', 'おだいじに = «riguardati» (a un malato)', 'よろしく = «piacere/conto su di te»'] }
	},

	// ── Aggiunte per la Prova d'autore 2 (originali) ─────────────────────
	{
		id: 'bm-4', mondai: 'bunmyaku', livello_jlpt: 'N4',
		prompt: '彼[かれ]の 話[はなし]は いつも ＿＿ だから、あまり 信[しん]じられない。', choices: ['うそ', '本当[ほんとう]', '大事[だいじ]', '適当[てきとう]'], correct: 0,
		traduzione: 'Le sue storie sono sempre bugie, perciò non ci si può fidare granché.',
		spiegazione: { perche_giusta: '«non credibile» → le sue storie sono sempre うそ («bugie»).', perche_sbagliate: ['本当 = «vero»: contraddice «non ci si fida»', '大事 = «importante», non spiega la sfiducia', '適当 = «pressappochista» (vicino, ma la frase con «bugia» è più netta)'] }
	},
	{
		id: 'yo-3', mondai: 'yoho', livello_jlpt: 'N4',
		prompt: '「熱心[ねっしん]」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['彼女[かのじょ]は 仕事[しごと]に とても 熱心[ねっしん]だ。', '今日[きょう]は 熱心[ねっしん]な 天気[てんき]だ。', 'この コーヒーは 熱心[ねっしん]です。', '駅[えき]まで 熱心[ねっしん]に 遠[とお]い。'], correct: 0,
		spiegazione: { perche_giusta: '熱心 = «zelante/appassionato» verso un’attività: 仕事に熱心.', perche_sbagliate: ['non si dice del tempo atmosferico', 'per il caffè caldo si usa 熱[あつ]い', 'non modifica «lontano»'] }
	},
	{
		id: 'bp-4', mondai: 'bunpo1', livello_jlpt: 'N4',
		prompt: '明日[あした]は 試験[しけん]だから、今夜[こんや]は 勉強[べんきょう]＿＿。', choices: ['しなければ ならない', 'しなくても いい', 'した ことが ある', 'する ところだ'], correct: 0,
		traduzione: 'Domani c’è l’esame, quindi stanotte devo studiare.',
		spiegazione: { perche_giusta: 'Obbligo (試験だから) → 〜なければならない.', perche_sbagliate: ['しなくても いい = «non serve»: opposto', 'した ことが ある = «ho già fatto», esperienza', 'する ところだ = «sto per», non obbligo'] }
	},
	{
		id: 'bp-5', mondai: 'bunpo1', livello_jlpt: 'N4',
		prompt: 'すみません、ここで 写真[しゃしん]を 撮[と]っても ＿＿ か。', choices: ['いいです', 'ください', 'みます', 'おきます'], correct: 0,
		traduzione: 'Scusi, posso fare una foto qui?',
		spiegazione: { perche_giusta: '〜てもいいですか = chiedere permesso: 撮ってもいいですか.', perche_sbagliate: ['〜てください è una richiesta, non un permesso', '〜てみます = «provare a»', '〜ておきます = «fare in anticipo»'] }
	},
	{
		id: 'ku-3', mondai: 'kumitate', livello_jlpt: 'N4',
		prompt: '★に 入るのは? 「私は ＿① ＿② ★③ ＿④ ある。」 語群: 日本[にほん]へ・行[い]った・ことが・一度[いちど]',
		choices: ['ことが', '行[い]った', '一度[いちど]', '日本[にほん]へ'], correct: 1,
		traduzione: 'Frase completa: 私は 一度 日本へ 行った ことが ある — «Sono stato in Giappone una volta».',
		frase_completa: '私[わたし]は【一度[いちど]日本[にほん]へ行[い]ったことが】ある。',
		spiegazione: { perche_giusta: 'Pattern 〜たことがある: 一度→日本へ→行った→ことが→ある; alla ★ (3ª casella) va 行った.', perche_sbagliate: ['ことが chiude prima di ある, 4ª casella', '一度 apre, 1ª casella', '日本へ va nella 2ª casella'] }
	},
	{
		id: 'bb-3', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile',
		prompt: '私は 毎日[まいにち] 日記[にっき]を 書[か]いて いる。＿＿、昨日[きのう]は 疲[つか]れて 書[か]けなかった。', choices: ['しかし', 'だから', 'それで', 'さらに'], correct: 0,
		traduzione: 'Scrivo un diario ogni giorno. Però ieri ero stanco e non sono riuscito a scriverlo.',
		spiegazione: { perche_giusta: 'しかし segnala il contrasto con l’abitudine.', perche_sbagliate: ['だから = conseguenza', 'それで = effetto naturale', 'さらに = «inoltre», aggiunta'] }
	},
	{
		id: 'ha-4', mondai: 'hatsuwa', livello_jlpt: 'N4',
		prompt: 'レストランで 注文[ちゅうもん]したい とき、店員[てんいん]に 何[なん]と 言[い]いますか。', choices: ['すみません、お願[ねが]いします。', 'ごちそうさまでした。', 'いただきます。', '失礼[しつれい]しました。'], correct: 0,
		immagine: 'ha-4.svg',
		traduzione: 'Cosa dici al cameriere quando vuoi ordinare al ristorante?',
		spiegazione: { perche_giusta: 'Per ordinare si richiama il cameriere: すみません、お願いします.', perche_sbagliate: ['ごちそうさま si dice a fine pasto', 'いただきます prima di mangiare', '失礼しました = «scusi il disturbo»'] }
	},

	// ── Banca d'autore ampliata (per la Prova completa) — originali ───────
	// 漢字読み
	{ id: 'ky-7', mondai: 'kanji-yomi', livello_jlpt: 'N4', prompt: '駅[えき]で 【地図】を 見[み]る。', choices: ['ちず', 'じず', 'ちと', 'ちほう'], correct: 0,
		spiegazione: { perche_giusta: '地図 = ちず.', perche_sbagliate: ['じ (dakuten) è errato: ち', 'と è errato: 図 = ず', 'ちほう = 地方, altra parola'] } },
	// 文脈規定
	{ id: 'bm-5', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: 'この 問題[もんだい]は 難[むずか]しくて、＿＿ 分[わ]からない。', choices: ['ぜんぜん', 'とても', 'だいたい', 'もっと'], correct: 0,
		traduzione: 'Questo problema è difficile, non ci capisco proprio niente.',
		spiegazione: { perche_giusta: 'ぜんぜん + negativo = «per niente»: 分からない.', perche_sbagliate: ['とても non regge bene il negativo qui', 'だいたい = «più o meno», contraddice «non capisco»', 'もっと = «di più»'] } },
	{ id: 'bm-6', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: '暗[くら]く なって きたので、部屋[へや]の 電気[でんき]を ＿＿。', choices: ['つけた', '消[け]した', '開[あ]けた', '閉[し]めた'], correct: 0,
		traduzione: 'Si stava facendo buio, così ho acceso la luce della stanza.',
		spiegazione: { perche_giusta: 'Si fa buio → si accende (つけた) la luce.', perche_sbagliate: ['消した = «spense», il contrario', '開けた = «aprì» (porta/finestra)', '閉めた = «chiuse»'] } },
	{ id: 'bm-7', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: '約束[やくそく]を ＿＿ しまって、友[とも]だちを 怒[おこ]らせた。', choices: ['破[やぶ]って', '守[まも]って', '決[き]めて', '作[つく]って'], correct: 0,
		traduzione: 'Ho rotto la promessa e ho fatto arrabbiare il mio amico.',
		spiegazione: { perche_giusta: '約束を破る = «rompere una promessa».', perche_sbagliate: ['守って = «mantenere», non farebbe arrabbiare', '決めて = «decidere»', '作って = «fare/creare»'] } },
	{ id: 'bm-8', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: '駅[えき]で 友[とも]だちを 三十分[さんじゅっぷん]も ＿＿。', choices: ['待[ま]った', '会[あ]った', '見[み]た', '呼[よ]んだ'], correct: 0,
		traduzione: 'Alla stazione ho aspettato l’amico per ben trenta minuti.',
		spiegazione: { perche_giusta: '«per ben 30 minuti» → 待った («aspettai»).', perche_sbagliate: ['会った = «incontrai» (puntuale, non per 30 min)', '見た = «vidi»', '呼んだ = «chiamai»'] } },
	// 用法
	{ id: 'yo-4', mondai: 'yoho', livello_jlpt: 'N4', prompt: '「安心[あんしん]」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['試験[しけん]が 終[お]わって、やっと 安心[あんしん]した。', '駅[えき]まで 安心[あんしん]に 遠[とお]い。', '安心[あんしん]を 三[みっ]つ 買[か]った。', '今日[きょう]は 安心[あんしん]な 天気[てんき]だ。'], correct: 0,
		traduzione: '«安心する» = tranquillizzarsi, sentirsi sollevati. Es.: «Finito l’esame, finalmente mi sono tranquillizzato».',
		spiegazione: { perche_giusta: '安心する = «tranquillizzarsi»: dopo l’esame ci si sente sollevati.', perche_sbagliate: ['安心 non è un avverbio di distanza (遠い)', '安心 non è un oggetto che si compra/conta', 'non si dice del tempo atmosferico'] } },
	// 文の文法1
	{ id: 'bp-6', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '雨[あめ]が 降[ふ]って いる ＿＿、試合[しあい]は 行[おこな]われた。', choices: ['のに', 'ので', 'から', 'ため'], correct: 0,
		traduzione: 'Nonostante piovesse, la partita si è giocata.',
		spiegazione: { perche_giusta: 'のに = «nonostante»: piove, eppure si è giocato.', perche_sbagliate: ['ので = «poiché», causa', 'から = «poiché»', 'ため = «a causa di/per»'] } },
	{ id: 'bp-7', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: 'この 料理[りょうり]は 見[み]た目[め]は 悪[わる]い ＿＿、とても おいしい。', choices: ['けれど', 'ので', 'から', 'なら'], correct: 0,
		traduzione: 'Questo piatto ha un brutto aspetto, ma è molto buono.',
		spiegazione: { perche_giusta: 'けれど = «ma/però»: contrasto tra aspetto e gusto.', perche_sbagliate: ['ので = causa', 'から = causa', 'なら = «se (dici che)»'] } },
	{ id: 'bp-8', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '日本語[にほんご]が 話[はな]せる ＿＿、毎日[まいにち] 練習[れんしゅう]して いる。', choices: ['ように', 'ために', 'ことに', 'そうに'], correct: 0,
		traduzione: 'Mi alleno ogni giorno affinché io riesca a parlare giapponese.',
		spiegazione: { perche_giusta: '〜ように con verbo potenziale/non volontario (話せる): «affinché io riesca a…».', perche_sbagliate: ['ために vuole un verbo VOLONTARIO (行くために), non 話せる', 'ことに non esprime scopo', 'そうに (apparenza) fuori contesto'] } },
	{ id: 'bp-9', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '先生[せんせい]が 来[く]る 前[まえ]に、教室[きょうしつ]を 掃除[そうじ]して ＿＿。', choices: ['おく', 'みる', 'しまう', 'いる'], correct: 0,
		traduzione: 'Pulisco l’aula prima che arrivi il maestro.',
		spiegazione: { perche_giusta: '〜ておく = preparare in anticipo: pulire prima che arrivi.', perche_sbagliate: ['〜てみる = «provare a»', '〜てしまう = «finire/rammarico»', '〜ている = stato/azione in corso'] } },
	{ id: 'bp-10', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: 'わからない ことが あったら、いつでも 聞[き]いて ＿＿。', choices: ['ください', 'あります', 'おきます', 'います'], correct: 0,
		traduzione: 'Se c’è qualcosa che non capisci, chiedi pure quando vuoi.',
		spiegazione: { perche_giusta: '〜てください = richiesta gentile: «chiedi pure».', perche_sbagliate: ['〜てあります = stato preparato', '〜ておきます = fare in anticipo', '〜ています = stato/in corso'] } },
	{ id: 'bp-11', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '彼[かれ]は 医者[いしゃ]な ＿＿、病気[びょうき]に 詳[くわ]しい。', choices: ['ので', 'のに', 'でも', 'から'], correct: 0,
		traduzione: 'Poiché è medico, se ne intende di malattie.',
		spiegazione: { perche_giusta: 'Nome + な + ので (causa): «poiché è medico».', perche_sbagliate: ['のに = «nonostante»', 'でも = «anche/ma»', 'から dopo un nome vuole だから, non 〜なから'] } },
	{ id: 'bp-12', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: 'ご飯[はん]を 食[た]べた ＿＿ なのに、また お腹[なか]が すいた。', choices: ['ばかり', 'だけ', 'ながら', 'まま'], correct: 0,
		traduzione: 'Ho appena mangiato, eppure ho di nuovo fame.',
		spiegazione: { perche_giusta: '〜たばかり = «appena (fatto)»: appena mangiato eppure di nuovo fame.', perche_sbagliate: ['だけ = «solo»', 'ながら = «mentre»', 'まま = «nello stato di»'] } },
	{ id: 'bp-13', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '今朝[けさ]は 朝[あさ]ご飯[はん]を 食[た]べ ＿＿ 学校[がっこう]へ 行[い]った。', choices: ['ないで', 'なくて', 'ないと', 'ずには'], correct: 0,
		traduzione: 'Stamattina sono andato a scuola senza fare colazione.',
		spiegazione: { perche_giusta: '〜ないで = «senza fare»: andò senza mangiare.', perche_sbagliate: ['〜なくて esprime causa/stato, non «senza compiere l’azione»', '〜ないと = «se non»', '〜ずには richiede un seguito (〜ずにはいられない)'] } },
	// 文の組み立て
	{ id: 'ku-4', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「最近[さいきん] 日本語[にほんご]が ＿① ＿② ★③ ＿④ きた。」 語群: 少[すこ]しずつ・分[わ]かる・ように・なって', choices: ['ように', '分[わ]かる', '少[すこ]しずつ', 'なって'], correct: 0,
		traduzione: 'Frase completa: 最近 日本語が 少しずつ 分かる ように なって きた — «Ultimamente capisco il giapponese a poco a poco».',
		frase_completa: '最近[さいきん]日本語[にほんご]が【少[すこ]しずつ分[わ]かるようになって】きた。',
		spiegazione: { perche_giusta: 'Pattern 〜ようになってくる: 少しずつ→分かる→ように→なって; alla ★ (3ª casella) va ように.', perche_sbagliate: ['分かる va nella 2ª casella', '少しずつ apre, 1ª casella', 'なって va prima di きた, 4ª casella'] } },
	// 文章の文法
	{ id: 'bb-4', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile', prompt: '田中[たなか]さんは いつも 人[ひと]を 助[たす]ける。＿＿ 人[ひと]は クラスに 少[すく]ない。', choices: ['そんな', 'あんな', 'どんな', 'こんな'], correct: 0,
		traduzione: 'Tanaka aiuta sempre gli altri. Persone così, in classe, sono poche.',
		spiegazione: { perche_giusta: 'そんな riprende quanto appena detto (persone «così»).', perche_sbagliate: ['あんな = «di quel tipo (lontano da entrambi)»', 'どんな = «che tipo?» (domanda)', 'こんな = «così (vicino a me)», non riprende il discorso'] } },
	// 読解 中文
	{ id: 'dc-3', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'facile', prompt: '〔文章〕私[わたし]の 父[ちち]は 昔[むかし]、運動[うんどう]が 大[だい]きらいだった。でも、五十歳[ごじゅっさい]の とき 病気[びょうき]を して から、毎朝[まいあさ] 走[はし]る ように なった。今[いま]では 走[はし]らないと 気持[きも]ちが 悪[わる]いと 言[い]う。 問: 父は なぜ 毎朝[まいあさ] 走[はし]る ように なりましたか。', choices: ['病気[びょうき]を したから', '昔[むかし]から 運動[うんどう]が 好[す]きだから', '医者[いしゃ]に なりたいから', 'やせたいから'], correct: 0,
		traduzione: 'Un tempo mio padre odiava lo sport. Ma da quando, a cinquant’anni, si è ammalato, ha iniziato a correre ogni mattina. Ora dice che se non corre si sente a disagio. — Perché ha iniziato a correre ogni mattina?',
		spiegazione: { perche_giusta: '«病気を して から…走るようになった».', perche_sbagliate: ['prima odiava lo sport', 'non parla di diventare medico', 'non parla di dimagrire'] } },
	// 課題理解
	{ id: 'ka-4', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕女:「明日[あした]の 会議[かいぎ]の 資料[しりょう]は?」 男:「もう 作[つく]りました。」 女:「じゃ、コピーを 20部[ぶ] お願[ねが]い。」 問: 男の人は これから 何を しますか。', choices: ['資料[しりょう]を コピーする', '資料[しりょう]を 作[つく]る', '会議[かいぎ]に 出[で]る', '女[おんな]の 人[ひと]を 待[ま]つ'], correct: 0,
		traduzione: '«I documenti della riunione di domani?» «Già fatti.» «Allora fammi 20 copie, per favore.» — Cosa farà ora l’uomo?',
		spiegazione: { perche_giusta: 'La richiesta finale: «コピーを お願い».', perche_sbagliate: ['il materiale è già fatto', 'la riunione è domani', 'attendere non è richiesto'] } },
	{ id: 'ka-5', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕母:「出[で]かける 前[まえ]に ごみを 出[だ]して。」 子:「うん、その前[まえ]に 宿題[しゅくだい]を…」 母:「ごみが 先[さき]。時間[じかん]が ないの。」 問: 子どもは まず 何を しますか。', choices: ['ごみを 出[だ]す', '宿題[しゅくだい]を する', '出[で]かける', '母[はは]を 待[ま]つ'], correct: 0,
		traduzione: '«Prima di uscire porta fuori la spazzatura.» «Sì, prima però i compiti…» «La spazzatura prima. Non c’è tempo.» — Cosa fa per prima cosa il bambino?',
		spiegazione: { perche_giusta: '«ごみが 先»: prima la spazzatura.', perche_sbagliate: ['i compiti vengono dopo', 'uscire è dopo', 'aspettare non è richiesto'] } },
	{ id: 'ka-6', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕客:「この シャツの Mサイズ ありますか。」 店員:「すみません、今[いま] Lだけで。来週[らいしゅう] 入[はい]ります。」 客:「じゃ、また 来[き]ます。」 問: 客は どう しますか。', choices: ['来週[らいしゅう] また 来[く]る', 'Lサイズを 買[か]う', '店員[てんいん]を 待[ま]つ', 'ほかの 店[みせ]へ 行[い]く'], correct: 0,
		traduzione: '«Avete questa camicia in taglia M?» «Mi scusi, ora solo L. Arriva la prossima settimana.» «Allora ripasso.» — Cosa fa il cliente?',
		spiegazione: { perche_giusta: '«また 来ます» + «来週 入る»: torna la prossima settimana.', perche_sbagliate: ['non compra la L', 'non aspetta lì', 'non parla di altri negozi'] } },
	{ id: 'ka-7', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕学生:「先生[せんせい]、レポートは 今日[きょう] 出[だ]しても?」 先生:「もちろん。早[はや]い ほうが いい。」 問: 学生は いつ 出[だ]しますか。', choices: ['今日[きょう]', '明日[あした]', '来週[らいしゅう]', '出[だ]さない'], correct: 0,
		traduzione: '«Professore, posso consegnare la relazione oggi?» «Certo. Prima è meglio.» — Quando la consegna lo studente?',
		spiegazione: { perche_giusta: '«もちろん…早い ほうが いい»: consegna oggi.', perche_sbagliate: ['non aspetta domani', 'non la settimana prossima', 'la consegna comunque'] } },
	{ id: 'ka-8', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕男:「駅[えき]に 着[つ]いたら 北口[きたぐち]で 待[ま]ってて。」 女:「北口[きたぐち]ね。」 男:「あ、やっぱり 南口[みなみぐち]に して。」 問: 女の人は どこで 待[ま]ちますか。', choices: ['南口[みなみぐち]', '北口[きたぐち]', '駅[えき]の 中[なか]', '東口[ひがしぐち]'], correct: 0,
		traduzione: '«Quando arrivi in stazione aspetta all’uscita nord.» «Uscita nord, ok.» «Ah, ripensandoci, facciamo l’uscita sud.» — Dove aspetta la donna?',
		spiegazione: { perche_giusta: '«やっぱり 南口に して»: cambia idea → sud.', perche_sbagliate: ['nord era la prima idea, poi corretta', 'non dentro la stazione', 'l’est non è nominato'] } },
	// ポイント理解
	{ id: 'po-4', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕男:「あの 映画[えいが] どうだった?」 女:「話[はなし]は よかったけど、長[なが]すぎた。」 問: 女の人は 何が よくなかったと 言[い]って いますか。', choices: ['長[なが]さ', '話[はなし]', '音楽[おんがく]', 'ねだん'], correct: 0,
		traduzione: '«Com’era quel film?» «La storia era bella, ma troppo lungo.» — Cosa dice la donna che non andava bene?',
		spiegazione: { perche_giusta: '«長すぎた»: era troppo lungo.', perche_sbagliate: ['la storia era buona', 'la musica non è nominata', 'il prezzo non è nominato'] } },
	{ id: 'po-5', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女:「新[あたら]しい 仕事[しごと]、どう?」 男:「給料[きゅうりょう]は いいけど、家[いえ]から 遠[とお]くて。」 問: 男の人は 何が 大変[たいへん]だと 言[い]って いますか。', choices: ['家[いえ]から 遠[とお]い こと', '給料[きゅうりょう]が 安[やす]い こと', '仕事[しごと]が 難[むずか]しい こと', '休[やす]みが 少[すく]ない こと'], correct: 0,
		traduzione: '«Com’è il nuovo lavoro?» «Lo stipendio è buono, ma è lontano da casa…» — Cosa trova faticoso l’uomo?',
		spiegazione: { perche_giusta: '«家から 遠くて»: la distanza è il problema.', perche_sbagliate: ['lo stipendio è buono', 'non parla di difficoltà del lavoro', 'non parla di ferie'] } },
	{ id: 'po-6', mondai: 'point', livello_jlpt: 'N4', prompt: '〔アナウンス〕「この 電車[でんしゃ]は 事故[じこ]の ため、十分[じゅっぷん] 遅[おく]れて います。」 問: どうして 電車は 遅[おく]れて いますか。', choices: ['事故[じこ]の ため', '雨[あめ]の ため', '工事[こうじ]の ため', '人[ひと]が 多[おお]い ため'], correct: 0,
		traduzione: '«Questo treno è in ritardo di dieci minuti a causa di un incidente.» — Perché il treno è in ritardo?',
		spiegazione: { perche_giusta: '«事故の ため».', perche_sbagliate: ['non per pioggia', 'non per lavori', 'non per affollamento'] } },
	{ id: 'po-7', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女:「どうして 日本語[にほんご]を 始[はじ]めたの?」 男:「アニメ[あにめ]が 好[す]きで、字幕[じまく]なしで 見[み]たくて。」 問: 男の人は なぜ 日本語[にほんご]を 始[はじ]めましたか。', choices: ['アニメ[あにめ]を 字幕[じまく]なしで 見[み]たいから', '仕事[しごと]に 必要[ひつよう]だから', '日本[にほん]に 住[す]みたいから', '友[とも]だちが いるから'], correct: 0,
		traduzione: '«Perché hai iniziato il giapponese?» «Mi piacciono gli anime e volevo vederli senza sottotitoli.» — Perché ha iniziato il giapponese?',
		spiegazione: { perche_giusta: '«字幕なしで 見たくて».', perche_sbagliate: ['non per lavoro', 'non per viverci', 'non per amici'] } },
	// 発話表現
	{ id: 'ha-5', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: 'バスの 中[なか]で、お年寄[としよ]りに 席[せき]を ゆずる とき、何[なん]と 言[い]いますか。', choices: ['どうぞ、座[すわ]って ください。', 'いらっしゃいませ。', 'おだいじに。', 'しつれいします。'], correct: 0,
		immagine: 'ha-5.svg',
		traduzione: 'Cosa dici quando cedi il posto a un anziano sull’autobus?',
		spiegazione: { perche_giusta: 'Si offre il posto: どうぞ、座って ください.', perche_sbagliate: ['いらっしゃいませ è per i clienti', 'おだいじに a un malato', 'しつれいします = «con permesso»'] } },
	// 即時応答
	{ id: 'so-6', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「この 席[せき]、空[あ]いて いますか。」', choices: ['ええ、どうぞ。', 'はい、そうです。', 'いいえ、けっこうです。'], correct: 0,
		traduzione: '«Questo posto è libero?»',
		spiegazione: { perche_giusta: 'Chiede se è libero → ええ、どうぞ.', perche_sbagliate: ['はい、そうです non risponde a «è libero?»', 'けっこうです è un rifiuto, fuori luogo'] } },
	{ id: 'so-7', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「手伝[てつだ]って くれて ありがとう。」', choices: ['どういたしまして。', 'おつかれさまです。', 'いただきます。'], correct: 0,
		traduzione: '«Grazie per avermi aiutato.»',
		spiegazione: { perche_giusta: 'A un grazie → どういたしまして.', perche_sbagliate: ['おつかれさま è un saluto tra colleghi', 'いただきます prima di mangiare'] } },
	{ id: 'so-8', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '（電話[でんわ]で）「もしもし、田中[たなか]さんの お宅[たく]ですか。」', choices: ['はい、田中[たなか]です。', 'いってきます。', 'ごちそうさま。'], correct: 0,
		traduzione: '«Pronto, è casa Tanaka?»',
		spiegazione: { perche_giusta: 'Al telefono si conferma: はい、田中です.', perche_sbagliate: ['いってきます si dice uscendo di casa', 'ごちそうさま dopo mangiato'] } },

	// ── Rinforzo gruppi scarni (originali) ───────────────────────────────
	// 情報検索
	{ id: 'jo-3', mondai: 'joho', livello_jlpt: 'N4', prompt: '〔図書室[としょしつ]の 案内[あんない]〕月〜金[げつ〜きん] 9:00-17:00／土曜[どよう] 9:00-12:00／日曜[にちよう] 休[やす]み。 問: 土曜[どよう]の 午後[ごご] 3時[じ]に 使[つか]えますか。', choices: ['使[つか]えない', '使[つか]える', '9時[じ]から 使[つか]える', '日曜[にちよう]なら 使[つか]える'], correct: 0,
		spiegazione: { perche_giusta: 'Il sabato chiude alle 12:00: alle 15:00 è chiuso.', perche_sbagliate: ['il sabato pomeriggio è chiuso', 'le 9:00 sono l’apertura, non il pomeriggio', 'la domenica è chiuso del tutto'] } },
	{ id: 'jo-4', mondai: 'joho', livello_jlpt: 'N4', prompt: '〔ジムの 案内[あんない]〕入会金[にゅうかいきん] 2000円[えん]／月[つき] 5000円[えん]（学生[がくせい]は 月[つき] 3000円[えん]）。 問: 学生[がくせい]が 入会[にゅうかい]して 一[いっ]か月[げつ] 通[かよ]うと いくら?', choices: ['5000円[えん]', '3000円[えん]', '2000円[えん]', '8000円[えん]'], correct: 0,
		spiegazione: { perche_giusta: 'Iscrizione 2000 + mensile studente 3000 = 5000円.', perche_sbagliate: ['3000 è solo il mese, manca l’iscrizione', '2000 è solo l’iscrizione', '8000 sarebbe 2000+ tariffa piena 5000... comunque errato per uno studente'] } },
	// 言い換え
	{ id: 'ii-5', mondai: 'iikae', livello_jlpt: 'N4', prompt: '彼[かれ]は うそを つかない。 ≒ ?', choices: ['彼[かれ]は 正直[しょうじき]だ。', '彼[かれ]は 親切[しんせつ]だ。', '彼[かれ]は 有名[ゆうめい]だ。', '彼[かれ]は 元気[げんき]だ。'], correct: 0,
		traduzione: '«Lui non dice bugie.»',
		spiegazione: { perche_giusta: '«non dice bugie» ≒ 正直 («onesto»).', perche_sbagliate: ['親切 = «gentile»', '有名 = «famoso»', '元気 = «in forma»'] } },
	{ id: 'ii-6', mondai: 'iikae', livello_jlpt: 'N4', prompt: '田中[たなか]さんは 日本語[にほんご]が ペラペラだ。 ≒ ?', choices: ['日本語[にほんご]が とても 上手[じょうず]だ。', '日本語[にほんご]が 少[すこ]し 話[はな]せる。', '日本語[にほんご]を 習[なら]い 始[はじ]めた。', '日本語[にほんご]が わからない。'], correct: 0,
		traduzione: '«Tanaka parla giapponese in modo fluente (ペラペラ).»',
		spiegazione: { perche_giusta: 'ペラペラ ≒ molto fluente (とても 上手).', perche_sbagliate: ['«un poco» è il contrario di fluente', '«ha appena iniziato» no', '«non capisce» è l’opposto'] } },
	// 用法
	{ id: 'yo-5', mondai: 'yoho', livello_jlpt: 'N4', prompt: '「似合[にあ]う」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['その 帽子[ぼうし]、よく 似合[にあ]って いますね。', '時間[じかん]が 似合[にあ]って いる。', '答[こた]えが 似合[にあ]う。', '駅[えき]まで 似合[にあ]う。'], correct: 0,
		spiegazione: { perche_giusta: '似合う = «star bene addosso»: 帽子が似合う.', perche_sbagliate: ['non si dice del tempo', 'per una risposta si usa 合う', 'non modifica «lontano»'] } },
	{ id: 'yo-6', mondai: 'yoho', livello_jlpt: 'N4', prompt: '「なるべく」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['なるべく 早[はや]く 来[き]て ください。', 'この 本[ほん]は なるべく おもしろい。', '駅[えき]まで なるべく 遠[とお]い。', 'なるべくを 買[か]った。'], correct: 0,
		spiegazione: { perche_giusta: 'なるべく = «per quanto possibile» + richiesta: なるべく早く.', perche_sbagliate: ['non modifica un aggettivo così', 'non modifica «lontano»', 'non è un sostantivo'] } },
	// 文の組み立て
	{ id: 'ku-5', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「私は ＿① ＿② ★③ ＿④ する。」 語群: 音楽[おんがく]を・聞[き]き・ながら・勉強[べんきょう]', choices: ['ながら', '聞[き]き', '音楽[おんがく]を', '勉強[べんきょう]'], correct: 0,
		traduzione: 'Frase completa: 私は 音楽を 聞き ながら 勉強 する — «Studio ascoltando musica».',
		frase_completa: '私[わたし]は【音楽[おんがく]を聞[き]きながら勉強[べんきょう]】する。',
		spiegazione: { perche_giusta: 'Pattern 〜ながら: 音楽を→聞き→ながら→勉強; alla ★ va ながら.', perche_sbagliate: ['聞き va nella 2ª casella', '音楽を apre, 1ª casella', '勉強 chiude, 4ª casella'] } },
	{ id: 'ku-6', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「もう おそいから ＿① ＿② ★③ ＿④ です。」 語群: 早[はや]く・寝[ね]た・ほうが・いい', choices: ['ほうが', '寝[ね]た', '早[はや]く', 'いい'], correct: 0,
		traduzione: 'Frase completa: もう おそいから 早く 寝た ほうが いい です — «È tardi, meglio andare a dormire presto».',
		frase_completa: 'もう おそいから【早[はや]く寝[ね]たほうがいい】です。',
		spiegazione: { perche_giusta: 'Pattern 〜たほうがいい: 早く→寝た→ほうが→いい; alla ★ va ほうが.', perche_sbagliate: ['寝た va nella 2ª casella', '早く apre, 1ª casella', 'いい chiude, 4ª casella'] } },
	// 読解 短文
	{ id: 'dt-4', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'facile', prompt: '〔文章〕先週[せんしゅう]、友[とも]だちと 山[やま]に 登[のぼ]った。天気[てんき]が よくて、上[うえ]から 町[まち]が よく 見[み]えた。つかれたが、とても 楽[たの]しかった。 問: この 人は 山[やま]で どう 思[おも]いましたか。', choices: ['疲[つか]れたが 楽[たの]しかった', 'つまらなかった', '天気[てんき]が 悪[わる]くて 残念[ざんねん]だった', '町[まち]が 見[み]えなかった'], correct: 0,
		traduzione: 'La settimana scorsa sono salito in montagna con un amico. Il tempo era bello e da su si vedeva bene la città. Ero stanco, ma è stato molto divertente. — Come si è sentito in montagna questa persona?',
		spiegazione: { perche_giusta: '«つかれたが、とても 楽しかった».', perche_sbagliate: ['dice che è stato divertente', 'il tempo era bello', 'la città si vedeva bene'] } },
	// 読解 中文
	{ id: 'dc-4', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'facile', prompt: '〔文章〕日本[にほん]では、電車[でんしゃ]の 中[なか]で 電話[でんわ]で 話[はな]すのは よくないと されて いる。話[はな]し声[ごえ]が ほかの 人[ひと]の めいわくに なるからだ。メール[めーる]や ゲーム[げーむ]は いいが、音[おと]は 消[け]す ことに なって いる。 問: 電車[でんしゃ]の 中[なか]で して は いけない ことは 何[なん]ですか。', choices: ['電話[でんわ]で 話[はな]す こと', 'メール[めーる]を する こと', 'ゲーム[げーむ]を する こと', '本[ほん]を 読[よ]む こと'], correct: 0,
		traduzione: 'In Giappone parlare al telefono in treno è considerato scortese, perché la voce disturba gli altri. Email e giochi vanno bene, ma va tolto l’audio. — Cosa non si deve fare in treno?',
		spiegazione: { perche_giusta: '«電話で 話すのは よくない» (la voce disturba).', perche_sbagliate: ['la mail è permessa', 'i giochi sono permessi (senza audio)', 'leggere non è vietato'] } },
	// 文章の文法
	{ id: 'bb-5', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile', prompt: '日本語[にほんご]の 勉強[べんきょう]は 大変[たいへん]だ。＿＿、毎日[まいにち] 少[すこ]しずつ 続[つづ]けて いる。', choices: ['それでも', 'だから', 'つまり', 'たとえば'], correct: 0,
		traduzione: 'Studiare giapponese è faticoso. Anche così, continuo un po’ ogni giorno.',
		spiegazione: { perche_giusta: 'それでも = «ciononostante»: è dura, eppure continua.', perche_sbagliate: ['だから = conseguenza', 'つまり = riformulazione', 'たとえば = «per esempio»'] } },
	{ id: 'bb-6', mondai: 'bunsho-bunpo', livello_jlpt: 'N4', tier: 'facile', prompt: '駅[えき]の 前[まえ]に 新[あたら]しい 店[みせ]が できた。昨日[きのう]、＿＿ 店[みせ]で パンを 買[か]った。', choices: ['その', 'あの', 'どの', 'こんな'], correct: 0,
		traduzione: 'Davanti alla stazione ha aperto un negozio nuovo. Ieri in quel negozio ho comprato il pane.',
		spiegazione: { perche_giusta: 'その riprende il negozio appena nominato.', perche_sbagliate: ['あの = «quel (lontano, noto a entrambi da prima)»', 'どの = «quale?» (domanda)', 'こんな = «di questo tipo»'] } },

	// 情報検索 — più difficili: note a margine (※) ed eccezioni da cogliere
	{
		id: 'jo-5', mondai: 'joho', livello_jlpt: 'N4',
		prompt: '〔スポーツセンター〕平日[へいじつ] 6:00–22:00／土日[どにち] 8:00–20:00／※ 毎月[まいつき] 第[だい]2・第[だい]4 火曜[かようび]は 点検[てんけん]の ため 休[やす]み。 問: 田中[たなか]さんは 第[だい]2 火曜[かようび]の 夜[よる] 7時[じ]に 行[い]きたい。行[い]けますか。',
		choices: ['行[い]けない（点検[てんけん]で 休[やす]み）', '行[い]ける', '午前中[ごぜんちゅう]なら 行[い]ける', '土日[どにち]なら 行[い]ける'],
		correct: 0,
		traduzione: 'Centro sportivo: feriali 6–22, weekend 8–20. ※ il 2º e 4º martedì di ogni mese è chiuso per manutenzione. Tanaka vuole andarci il 2º martedì alle 19: può?',
		spiegazione: { perche_giusta: 'La nota ※ dice che il 2º e 4º martedì è chiuso per manutenzione: quel giorno non si può.', perche_sbagliate: ['di norma il feriale è aperto, ma la nota fa eccezione', 'quel giorno è chiuso anche di mattina', 'la domanda è sul martedì, non sul weekend'] }
	},
	{
		id: 'jo-6', mondai: 'joho', livello_jlpt: 'N4',
		prompt: '〔図書館[としょかん]〕貸出[かしだし]：一般[いっぱん] 10冊[さつ]・2週間[しゅうかん]／学生[がくせい] 5冊[さつ]・1週間[しゅうかん]／※ 予約[よやく]した 本[ほん]は 3日[みっか]で 返[かえ]す こと。 問: 学生[がくせい]が 予約[よやく]した 本[ほん]は 何日[なんにち] 借[か]りられますか。',
		choices: ['3日[みっか]', '1週間[しゅうかん]', '2週間[しゅうかん]', '5日[いつか]'],
		correct: 0,
		traduzione: 'Biblioteca: prestito adulti 10 libri/2 settimane, studenti 5/1 settimana. ※ i libri prenotati vanno resi in 3 giorni. Per quanti giorni uno studente tiene un libro PRENOTATO?',
		spiegazione: { perche_giusta: 'La nota ※ sui libri prenotati (3 giorni) prevale sulla regola generale dello studente.', perche_sbagliate: ['1 settimana è la regola generale studente, ma qui il libro è prenotato', '2 settimane è per gli adulti', '5 è il numero di libri, non i giorni'] }
	},

	// 読解 中文/短文 — tier difficile (più lunghi, inferenza più sottile, distrattori vicini)
	{
		id: 'dc-5', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕最近[さいきん]、家[いえ]で 仕事[しごと]を する 人[ひと]が 増[ふ]えて きた。会社[かいしゃ]に 行[い]かなくて いいので、時間[じかん]が 自由[じゆう]に 使[つか]える。でも、私[わたし]は 家[いえ]より 会社[かいしゃ]の ほうが 集中[しゅうちゅう]できる。家[いえ]に いると、つい テレビ[てれび]を 見[み]たり、ほかの ことを して しまう。だから 私[わたし]は、週[しゅう]に 三日[みっか]だけ 会社[かいしゃ]に 行[い]く ことに した。 問: この 人[ひと]は なぜ 週[しゅう]に 三日[みっか] 会社[かいしゃ]に 行[い]きますか。',
		choices: ['家[いえ]だと 集中[しゅうちゅう]できない ことが あるから', '会社[かいしゃ]の ほうが 時間[じかん]が 自由[じゆう]だから', 'テレビ[てれび]が 見[み]たいから', '会社[かいしゃ]に 行[い]くのが 好[す]きだから'], correct: 0,
		traduzione: 'Ultimamente aumentano quelli che lavorano da casa: il tempo è libero. Ma io mi concentro più in ufficio che a casa: a casa finisco per guardare la TV o fare altro. Perciò ho deciso di andare in ufficio solo tre giorni a settimana. — Perché va in ufficio tre giorni a settimana?',
		spiegazione: { perche_giusta: 'A casa «つい…して しまう» e si concentra meno: ci va per concentrarsi.', perche_sbagliate: ['il tempo libero è un vantaggio di CASA, non dell’ufficio (trappola)', 'guardare la TV è ciò che vuole evitare', 'non dice che gli piaccia andarci'] }
	},
	{
		id: 'dc-6', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕子[こ]どもの ころ、私[わたし]は 本[ほん]が 大[だい]きらいだった。字[じ]ばかりで つまらないと 思[おも]って いた。ところが、高校生[こうこうせい]の とき、先生[せんせい]に すすめられた 一冊[いっさつ]を 読[よ]んで から、考[かんが]えが 変[か]わった。今[いま]では 毎日[まいにち] 本[ほん]を 読[よ]まないと 落[お]ち着[つ]かない。 問: この 人[ひと]に ついて 正[ただ]しいのは どれですか。',
		choices: ['今[いま]は 本[ほん]を 読[よ]むのが 好[す]きだ', '子[こ]どもの ころから 本[ほん]が 好[す]きだった', '高校[こうこう]で 本[ほん]が きらいに なった', '今[いま]も 本[ほん]を あまり 読[よ]まない'], correct: 0,
		traduzione: 'Da bambino odiavo i libri: solo caratteri, noiosi. Ma alle superiori, dopo un libro consigliato dal professore, ho cambiato idea. Ora se non leggo ogni giorno mi sento inquieto. — Cosa è vero su questa persona?',
		spiegazione: { perche_giusta: 'Ora «読まないと 落ち着かない»: legge volentieri ogni giorno.', perche_sbagliate: ['da bambino li ODIAVA (opposto)', 'alle superiori è quando ha COMINCIATO ad amarli', 'legge tutti i giorni, non poco'] }
	},
	{
		id: 'dt-5', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔メモ〕田中[たなか]さんへ 会議[かいぎ]は 3時[じ]からですが、資料[しりょう]の 準備[じゅんび]が あるので、2時半[じはん]に 会議室[かいぎしつ]に 来[き]て ください。遅[おく]れる ときは 必[かなら]ず 電話[でんわ]を。 山田[やまだ] 問: 田中[たなか]さんは 何時[なんじ]に 会議室[かいぎしつ]に 行[い]けば いいですか。',
		choices: ['2時半[じはん]', '3時[じ]', '2時[じ]', '電話[でんわ]して から'], correct: 0,
		traduzione: 'A Tanaka: la riunione è dalle 3, ma per preparare i materiali vieni in sala alle 2:30. Se fai tardi, chiama assolutamente. (Yamada) — A che ora deve andare Tanaka in sala riunioni?',
		spiegazione: { perche_giusta: '«2時半に 来て ください»: alle 2:30.', perche_sbagliate: ['le 3 sono l’inizio della RIUNIONE, non l’ora di arrivo (trappola)', 'le 2 non sono indicate', 'la telefonata è solo in caso di ritardo'] }
	},

	// ── Batch aggiuntivo (originali) ─────────────────────────────────────
	// 漢字読み
	{ id: 'ky-8', mondai: 'kanji-yomi', livello_jlpt: 'N4', prompt: '毎朝[まいあさ] 【運動】を して います。', choices: ['うんどう', 'うんとう', 'うんどお', 'うんど'], correct: 0,
		spiegazione: { perche_giusta: '運動 = うんどう.', perche_sbagliate: ['動 è どう (dakuten), non とう', 'la vocale lunga si scrive どう, non どお', 'manca la vocale lunga: どう'] } },
	{ id: 'ky-9', mondai: 'kanji-yomi', livello_jlpt: 'N4', prompt: '【意見】が ある 人[ひと]は 手[て]を あげて ください。', choices: ['いけん', 'いげん', 'いみ', 'いこん'], correct: 0,
		spiegazione: { perche_giusta: '意見 = いけん.', perche_sbagliate: ['け, non げ (dakuten)', 'いみ è 意味, altra parola', 'いこん non è la lettura di 見'] } },
	// 表記
	{ id: 'hy-6', mondai: 'hyoki', livello_jlpt: 'N4', prompt: '電気[でんき]を つけて 部屋[へや]を 【あかるく】 する。', choices: ['明るく', '朝るく', '晴るく', '暗るく'], correct: 0,
		spiegazione: { perche_giusta: '«luminoso» = 明るい → 明るく.', perche_sbagliate: ['朝 (あさ) è «mattino»', '晴 (は-れる) è «sereno»', '暗 (くら-い) è «buio», il contrario'] } },
	// 文脈規定
	{ id: 'bm-9', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: '急[いそ]いだので、終電[しゅうでん]に ＿＿ 間[ま]に 合[あ]った。', choices: ['ぎりぎり', 'そろそろ', 'だいたい', 'なかなか'], correct: 0,
		traduzione: 'Mi sono sbrigato, così ho preso l’ultimo treno per un pelo.',
		spiegazione: { perche_giusta: 'ぎりぎり = «per un pelo, all’ultimo».', perche_sbagliate: ['そろそろ = «tra poco»', 'だいたい = «grosso modo»', 'なかなか + negativo / «piuttosto»'] } },
	{ id: 'bm-10', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: '部屋[へや]が 汚[きたな]く なったので、＿＿ を した。', choices: ['掃除[そうじ]', '洗濯[せんたく]', '料理[りょうり]', '買[か]い物[もの]'], correct: 0,
		traduzione: 'La stanza si era sporcata, così ho fatto le pulizie.',
		spiegazione: { perche_giusta: '部屋が汚い → 掃除 («pulizie»).', perche_sbagliate: ['洗濯 = «bucato» (vestiti)', '料理 = «cucinare»', '買い物 = «spesa»'] } },
	{ id: 'bm-11', mondai: 'bunmyaku', livello_jlpt: 'N4', prompt: 'スーパー[すーぱー]で もらった ＿＿ を 見[み]ると、何[なに]を 買[か]ったか わかります。', choices: ['レシート', 'レジ', 'おつり', 'さいふ'], correct: 0,
		traduzione: 'Guardando lo scontrino ricevuto al supermercato, si capisce che cosa si è comprato.',
		spiegazione: { perche_giusta: 'Ciò che «mostra cosa hai comprato» è lo scontrino: レシート.', perche_sbagliate: ['レジ = la «cassa» (il banco), non un foglio da guardare', 'おつり = il «resto» (soldi)', 'さいふ = il «portafoglio»'] } },
	// 文の文法1
	{ id: 'bp-14', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: 'ここは 図書館[としょかん]です。大[おお]きな 声[こえ]で 話[はな]し ＿＿。', choices: ['ては いけません', 'ても いいです', 'て ください', 'て みます'], correct: 0,
		traduzione: 'Qui è la biblioteca: non si deve parlare a voce alta.',
		spiegazione: { perche_giusta: '〜てはいけません = divieto: «non si deve».', perche_sbagliate: ['〜てもいいです = permesso (opposto)', '〜てください = richiesta', '〜てみます = «provare a»'] } },
	{ id: 'bp-15', mondai: 'bunpo1', livello_jlpt: 'N4', prompt: '健康[けんこう]の ために、毎朝[まいあさ] 走[はし]る ＿＿ しました。', choices: ['ことに', 'ように', 'そうに', 'ための'], correct: 0,
		traduzione: 'Per la salute, ho deciso di correre ogni mattina.',
		spiegazione: { perche_giusta: '〜ことにする = decisione presa da sé: «ho deciso di».', perche_sbagliate: ['〜ようにする = «fare in modo di», sfumatura diversa', 'そうに (apparenza) fuori contesto', 'ための è attributivo, non regge した'] } },
	// 即時応答
	{ id: 'so-9', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '（贈[おく]り物[もの]を 渡[わた]して）「これ、つまらない 物[もの]ですが…」', choices: ['ありがとう ございます。', 'いただきます。', 'ごめんください。'], correct: 0,
		traduzione: '«È poca cosa, ma…» (consegnando un regalo)',
		spiegazione: { perche_giusta: 'Ricevendo un regalo si ringrazia: ありがとうございます.', perche_sbagliate: ['いただきます si dice prima di mangiare', 'ごめんください entrando in casa altrui'] } },
	{ id: 'so-10', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「お茶[ちゃ]、もう 一杯[いっぱい] いかがですか。」', choices: ['あ、いただきます。', 'どういたしまして。', 'おかげさまで。'], correct: 0,
		traduzione: '«Gradisce un’altra tazza di tè?»',
		spiegazione: { perche_giusta: 'Accettando un’offerta: あ、いただきます.', perche_sbagliate: ['どういたしまして risponde a un grazie', 'おかげさまで risponde a «come sta?»'] } },
	// 発話表現 (3 opzioni, come l'esame)
	{ id: 'ha-6', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: '友[とも]だちが かぜを ひきました。何[なん]と 言[い]いますか。', choices: ['お大事[だいじ]に。', 'おめでとう。', 'いただきます。'], correct: 0,
		immagine: 'ha-6.svg',
		traduzione: 'Un amico si è preso il raffreddore. Cosa gli dici?',
		spiegazione: { perche_giusta: 'A chi è malato: お大事に («riguardati»).', perche_sbagliate: ['おめでとう = «congratulazioni»', 'いただきます prima di mangiare'] } },

	// ── Volume sui tipi curati-only (originali) ──────────────────────────
	// 組み立て
	{ id: 'ku-7', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「子[こ]どもが ＿① ＿② ★③ ＿④ なった。」 語群: 一人[ひとり]で・服[ふく]を・着[き]られる・ように', choices: ['着[き]られる', '服[ふく]を', '一人[ひとり]で', 'ように'], correct: 0,
		traduzione: 'Frase completa: 子どもが 一人で 服を 着られる ように なった — «Il bambino è diventato capace di vestirsi da solo».',
		frase_completa: '子[こ]どもが【一人[ひとり]で服[ふく]を着[き]られるように】なった。',
		spiegazione: { perche_giusta: 'Pattern 〜ようになる: 一人で・服を→着られる→ように→なった; alla ★ (3ª casella) va 着られる (resta 3ª qualunque sia l’ordine di 一人で/服を).', perche_sbagliate: ['服を precede 着られる (1ª/2ª casella)', '一人で apre, 1ª casella', 'ように va prima di なった, 4ª casella'] } },
	{ id: 'ku-8', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「この 本[ほん]は ＿① ＿② ★③ ＿④ です。」 語群: 字[じ]が・小[ちい]さくて・読[よ]み・にくい', choices: ['読[よ]み', '小[ちい]さくて', '字[じ]が', 'にくい'], correct: 0,
		traduzione: 'Frase completa: この 本は 字が 小さくて 読みにくい です — «Questo libro ha caratteri piccoli ed è difficile da leggere».',
		frase_completa: 'この本[ほん]は【字[じ]が小[ちい]さくて読[よ]みにくい】です。',
		spiegazione: { perche_giusta: 'Pattern 〜にくい: 字が→小さくて→読み→にくい; alla ★ va 読み.', perche_sbagliate: ['小さくて va nella 2ª casella', '字が apre, 1ª casella', 'にくい chiude, 4ª casella'] } },
	// 言い換え
	{ id: 'ii-7', mondai: 'iikae', livello_jlpt: 'N4', prompt: 'この 仕事[しごと]は 難[むずか]しく ない。 ≒ ?', choices: ['この 仕事[しごと]は やさしい。', 'この 仕事[しごと]は 大変[たいへん]だ。', 'この 仕事[しごと]は 多[おお]い。', 'この 仕事[しごと]は 大切[たいせつ]だ。'], correct: 0,
		traduzione: 'Questo lavoro non è difficile.',
		spiegazione: { perche_giusta: '«non difficile» ≒ やさしい («facile»).', perche_sbagliate: ['大変 = «duro»', '多い = «numeroso»', '大切 = «importante»'] } },
	{ id: 'ii-8', mondai: 'iikae', livello_jlpt: 'N4', prompt: '彼[かれ]は 約束[やくそく]を 守[まも]る 人[ひと]だ。 ≒ ?', choices: ['彼[かれ]は 信[しん]じられる 人[ひと]だ。', '彼[かれ]は うそつきだ。', '彼[かれ]は 有名[ゆうめい]だ。', '彼[かれ]は いそがしい。'], correct: 0,
		traduzione: 'Lui è una persona che mantiene le promesse.',
		spiegazione: { perche_giusta: 'chi mantiene le promesse ≒ 信じられる («affidabile»).', perche_sbagliate: ['うそつき = «bugiardo», opposto', '有名 = «famoso»', 'いそがしい = «occupato»'] } },
	// 用法
	{ id: 'yo-7', mondai: 'yoho', livello_jlpt: 'N4', prompt: '「慣[な]れる」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['新[あたら]しい 仕事[しごと]に やっと 慣[な]れた。', 'この 服[ふく]は 私[わたし]に 慣[な]れる。', '駅[えき]まで 慣[な]れて 遠[とお]い。', 'ごはんを 慣[な]れる。'], correct: 0,
		spiegazione: { perche_giusta: '慣れる = «abituarsi» (a に): 仕事に慣れた.', perche_sbagliate: ['per una taglia si usa 合う', 'non modifica «lontano»', '«mangiare» non regge 慣れる'] } },
	{ id: 'yo-8', mondai: 'yoho', livello_jlpt: 'N4', prompt: '「留守[るす]」の 正[ただ]しい 使[つか]い方[かた]は?', choices: ['電話[でんわ]した とき、母[はは]は 留守[るす]だった。', '今日[きょう]は 留守[るす]の 天気[てんき]だ。', '留守[るす]を 三[みっ]つ 買[か]った。', '駅[えき]まで 留守[るす]に 遠[とお]い。'], correct: 0,
		spiegazione: { perche_giusta: '留守 = «assente da casa»: 電話したとき留守だった.', perche_sbagliate: ['non si dice del tempo', 'non è un oggetto che si compra', 'non modifica «lontano»'] } },
	// 課題理解
	{ id: 'ka-9', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕女:「コーヒー 買[か]って くる。何[なに]か いる?」 男:「じゃ、お茶[ちゃ] お願[ねが]い。あ、やっぱり 水[みず]で。」 問: 女の人は 男の人に 何を 買[か]いますか。', choices: ['水[みず]', 'お茶[ちゃ]', 'コーヒー', '何[なに]も 買[か]わない'], correct: 0,
		traduzione: '«Vado a prendere un caffè. Ti serve qualcosa?» «Allora un tè, grazie. Ah, ripensandoci, acqua.» — Cosa compra per lui?',
		spiegazione: { perche_giusta: '«やっぱり 水で»: cambia idea → acqua.', perche_sbagliate: ['お茶 era la prima idea, poi corretta', 'la donna prende il caffè per sé', 'qualcosa lo compra'] } },
	{ id: 'ka-10', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕先生:「あした テストです。えんぴつと 消[け]しゴムを 持[も]って きて。教科書[きょうかしょ]は いりません。」 問: あした 持[も]って こなくても いい ものは どれですか。', choices: ['教科書[きょうかしょ]', 'えんぴつ', '消[け]しゴム', 'ノート'], correct: 0,
		traduzione: '«Domani c’è il test. Portate matita e gomma. Il libro di testo non serve.» — Cosa NON serve portare?',
		spiegazione: { perche_giusta: '«教科書は いりません»: il libro non serve.', perche_sbagliate: ['la matita va portata', 'la gomma va portata', 'il quaderno non è nominato'] } },
	// ポイント理解
	{ id: 'po-8', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女:「どうして この 店[みせ]が 好[す]きなの?」 男:「安[やす]いし、店員[てんいん]さんが 親切[しんせつ]なんだ。」 問: 男の人は なぜ この 店[みせ]が 好[す]きですか。', choices: ['安[やす]くて 店員[てんいん]が 親切[しんせつ]だから', '近[ちか]いから', 'おいしいから', '広[ひろ]いから'], correct: 0,
		traduzione: '«Perché ti piace questo negozio?» «È economico e i commessi sono gentili.» — Perché gli piace?',
		spiegazione: { perche_giusta: '«安いし、店員さんが 親切».', perche_sbagliate: ['la vicinanza non è nominata', 'il gusto non è nominato', 'l’ampiezza non è nominata'] } },
	{ id: 'po-9', mondai: 'point', livello_jlpt: 'N4', prompt: '〔アナウンス〕「3番[ばん]の バスは 事故[じこ]の ため 遅[おく]れて います。お急[いそ]ぎの 方[かた]は 電車[でんしゃ]を ご利用[りよう]ください。」 問: 急[いそ]いで いる 人[ひと]は どう すれば いいですか。', choices: ['電車[でんしゃ]に 乗[の]る', 'バスを 待[ま]つ', 'タクシーに 乗[の]る', '歩[ある]く'], correct: 0,
		traduzione: '«Il bus n.3 è in ritardo per un incidente. Chi ha fretta usi il treno.» — Chi ha fretta cosa deve fare?',
		spiegazione: { perche_giusta: '«お急ぎの方は 電車を ご利用ください».', perche_sbagliate: ['aspettare il bus è ciò che si evita', 'il taxi non è nominato', 'camminare non è nominato'] } },
	// 即時応答
	{ id: 'so-11', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「その 荷物[にもつ]、重[おも]そうですね。持[も]ちましょうか。」', choices: ['ありがとう、助[たす]かります。', 'どういたしまして。', 'いいえ、こちらこそ。'], correct: 0,
		traduzione: '«Quel bagaglio sembra pesante. Glielo porto?»',
		spiegazione: { perche_giusta: 'A un’offerta d’aiuto si accetta: ありがとう、助かります.', perche_sbagliate: ['どういたしまして risponde a un grazie', 'こちらこそ risponde a un ringraziamento reciproco'] } },
	{ id: 'so-12', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「すみません、今[いま] 何時[なんじ]ですか。」', choices: ['3時半[じはん]です。', 'はい、そうです。', 'どういたしまして。'], correct: 0,
		traduzione: '«Scusi, che ore sono adesso?»',
		spiegazione: { perche_giusta: 'A «che ore sono?» si dà l’ora: 3時半です.', perche_sbagliate: ['«sì, esatto» non risponde all’ora', 'どういたしまして risponde a un grazie'] } },

	// ── 読解 短文 (dokkai-tan) — livello Esame (difficile), passaggi originali ──
	{ id: 'dt-6', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '私[わたし]は 毎日[まいにち] 自転車[じてんしゃ]で 学校[がっこう]に 行[い]って いる。バス[ばす]より 少[すこ]し 時間[じかん]が かかるが、好[す]きな 時[とき]に 出[で]られるし、お金[かね]も かからない。雨[あめ]の 日[ひ]だけは バス[ばす]に 乗[の]る。 問: この 人[ひと]は ふだん どうやって 学校[がっこう]に 行[い]きますか。',
		choices: ['自転車[じてんしゃ]で', 'バス[ばす]で', '歩[ある]いて', '電車[でんしゃ]で'], correct: 0,
		traduzione: 'Vado a scuola in bicicletta ogni giorno. Ci metto un po’ più che con l’autobus, ma posso uscire quando voglio e non costa nulla. Solo i giorni di pioggia prendo l’autobus. — Come va di solito a scuola?',
		spiegazione: { perche_giusta: '毎日 自転車で 行って いる = di solito in bici.', perche_sbagliate: ['l’autobus è solo 雨の日だけ (i giorni di pioggia)', 'non menzionato', 'non menzionato'] } },
	{ id: 'dt-7', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔図書館[としょかん]からの お知[し]らせ〕返[かえ]す 日[ひ]が 過[す]ぎて いる 本[ほん]が あります。今週[こんしゅう]中[ちゅう]に 返[かえ]して ください。新[あたら]しく 本[ほん]を 借[か]りるのは、今[いま] 借[か]りて いる 本[ほん]を 返[かえ]して からです。 問: 新[あたら]しい 本[ほん]を 借[か]りるには どう すれば いいですか。',
		choices: ['先[さき]に 借[か]りて いる 本[ほん]を 返[かえ]す', '今[いま] すぐ 新[あたら]しい 本[ほん]を 借[か]りる', '来週[らいしゅう] 返[かえ]す', '図書館[としょかん]に 電話[でんわ]する'], correct: 0,
		traduzione: '〔Avviso della biblioteca〕Ci sono libri la cui data di restituzione è passata. Restituiteli entro questa settimana. Per prendere in prestito nuovi libri, occorre prima restituire quelli attualmente in prestito. — Come si fa a prendere in prestito un nuovo libro?',
		spiegazione: { perche_giusta: '返して から = solo dopo aver restituito si può prendere altro.', perche_sbagliate: ['non si può prima di restituire', 'contraddice 今週中', 'non richiesto'] } },
	{ id: 'dt-8', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '田中[たなか]さんは 料理[りょうり]が とても 上手[じょうず]だ。でも、自分[じぶん]では あまり 食[た]べない。作[つく]って 人[ひと]に あげるのが 好[す]きなのだ。 問: 田中[たなか]さんに ついて 正[ただ]しいのは どれですか。',
		choices: ['作[つく]って 人[ひと]に あげるのが 好[す]きだ', '食[た]べるのが 一番[いちばん] 好[す]きだ', '料理[りょうり]が 下手[へた]だ', '料理[りょうり]を しない'], correct: 0,
		traduzione: 'Tanaka cucina molto bene. Ma lei stessa non mangia molto. Le piace cucinare e regalare i piatti agli altri. — Cosa è vero su Tanaka?',
		spiegazione: { perche_giusta: '人に あげるのが 好き = le piace donare ciò che cucina.', perche_sbagliate: ['自分では あまり 食べない', '上手だ, non 下手', 'cucina bene, quindi cucina'] } },

	// ── 読解 中文 (dokkai-chu) — livello Esame (difficile), passaggi originali ──
	{ id: 'dc-7', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕私[わたし]の 町[まち]には 昔[むかし]、小[ちい]さな 本屋[ほんや]が たくさん あった。でも、今[いま]は ほとんど なくなって しまった。みんな インターネット[いんたーねっと]で 本[ほん]を 買[か]う ように なったからだ。便利[べんり]に なったが、私[わたし]は 少[すこ]し さびしい。店[みせ]で いろいろな 本[ほん]を 見[み]ながら 選[えら]ぶ 時間[じかん]が 好[す]きだったのだ。 問: この 人[ひと]は 今[いま]、どう 感[かん]じて いますか。',
		choices: ['便利[べんり]に なったが 少[すこ]し さびしい', '本屋[ほんや]が 増[ふ]えて うれしい', 'インターネット[いんたーねっと]が きらいだ', '本[ほん]を 読[よ]まなく なった'], correct: 0,
		traduzione: 'Nella mia città un tempo c’erano tante piccole librerie. Ma ora sono quasi tutte sparite: tutti hanno cominciato a comprare libri su Internet. È diventato comodo, ma io mi sento un po’ triste. Mi piaceva il tempo passato in negozio a scegliere guardando tanti libri diversi. — Come si sente ora questa persona?',
		spiegazione: { perche_giusta: '便利に なったが…さびしい = riconosce la comodità ma prova nostalgia.', perche_sbagliate: ['le librerie sono diminuite, non aumentate', 'non dice di odiare Internet', 'non parla di aver smesso di leggere'] } },
	{ id: 'dc-8', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕新[あたら]しい 会社[かいしゃ]に 入[はい]って 三[さん]か月[げつ]が たった。最初[さいしょ]は 仕事[しごと]を 覚[おぼ]えるのが 大変[たいへん]で、毎日[まいにち] 疲[つか]れて いた。でも、先輩[せんぱい]が いつも 親切[しんせつ]に 教[おし]えて くれた ので、今[いま]は 少[すこ]しずつ 楽[たの]しく なって きた。 問: 今[いま]、この 人[ひと]は 仕事[しごと]を どう 思[おも]って いますか。',
		choices: ['少[すこ]しずつ 楽[たの]しく なって きた', 'まだ とても 疲[つか]れる', 'つまらない', 'やめたい'], correct: 0,
		traduzione: 'Sono passati tre mesi da quando sono entrato nella nuova azienda. All’inizio era dura imparare il lavoro ed ero stanco ogni giorno. Ma poiché il collega più anziano mi ha sempre insegnato con gentilezza, ora a poco a poco sta diventando piacevole. — Cosa pensa ora del lavoro?',
		spiegazione: { perche_giusta: '今は 少しずつ 楽しく なって きた = ora comincia a piacergli.', perche_sbagliate: ['la stanchezza era 最初 (all’inizio)', 'contraddice 楽しく なって きた', 'non espresso'] } },

	// ── 聴解 set curato (svolta/ordine/trappole reali) ─────────────────────────
	// 課題理解: la risposta è l'azione FINALE decisa (dopo でも/じゃあ/やっぱり).
	{ id: 'kq-1', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕先生[せんせい]:「レポートは 書[か]けましたか。」 学生[がくせい]:「はい。でも 名前[なまえ]を 書[か]くのを 忘[わす]れました。」 先生:「じゃあ、出[だ]す 前[まえ]に 名前を 書いて ください。」 問: 学生は これから 何[なに]を しますか。', choices: ['名前を 書く', 'レポートを 書く', 'レポートを 出す', '先生に 見[み]せる'], correct: 0,
		traduzione: 'Prof: hai finito la relazione? — Sì, ma ho dimenticato di scrivere il nome. — Allora scrivi il nome prima di consegnarla. — Cosa fa ora lo studente?',
		spiegazione: { perche_giusta: 'Compito finale: scrivere il nome prima di consegnare.', perche_sbagliate: ['la relazione è già scritta', 'consegnare viene dopo aver messo il nome', 'non glielo chiede'] } },
	{ id: 'kq-2', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕店長[てんちょう]:「開店[かいてん]の 前[まえ]に そうじと レジの 準備[じゅんび]を お願[ねが]い。」 店員[てんいん]:「そうじは もう 終[お]わりました。」 店長:「じゃあ レジ だけ。」 問: 店員は 何を しますか。', choices: ['レジの 準備を する', 'そうじを する', '店[みせ]を 開[あ]ける', '買[か]い物[もの]を する'], correct: 0,
		traduzione: 'Titolare: prima dell’apertura, pulizie e preparare la cassa. — Le pulizie sono già fatte. — Allora solo la cassa. — Cosa fa il commesso?',
		spiegazione: { perche_giusta: 'Le pulizie sono già fatte → resta la cassa.', perche_sbagliate: ['la pulizia è già finita', 'aprire non è il compito ora', 'non si parla di spesa'] } },
	{ id: 'kq-3', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕男[おとこ]:「出[で]かける 前[まえ]に ゴミを 出[だ]して。」 女[おんな]:「うん。でも その前に お皿[さら]を 洗[あら]う。洗ってから 出す。」 問: 女の人は はじめに 何を しますか。', choices: ['お皿を 洗う', 'ゴミを 出す', '出かける', '買い物を する'], correct: 0,
		traduzione: 'Lui: prima di uscire butta la spazzatura. — Sì, ma prima lavo i piatti; li lavo e poi la butto. — Cosa fa lei per prima cosa?',
		spiegazione: { perche_giusta: '«その前に お皿を洗う» → prima i piatti.', perche_sbagliate: ['la spazzatura è dopo i piatti', 'uscire è l’ultima cosa', 'non menzionato'] } },
	{ id: 'kq-4', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「卵[たまご]と 牛乳[ぎゅうにゅう]を 買[か]って きて。」 男[おとこ]:「牛乳は まだ 家[いえ]に あるよ。」 女:「あ、じゃあ 卵 だけ。」 問: 男の人は 何を 買いますか。', choices: ['卵', '牛乳', '卵と 牛乳', '何[なに]も 買わない'], correct: 0,
		traduzione: 'Lei: compra uova e latte. — Il latte c’è ancora a casa. — Ah, allora solo le uova. — Cosa compra?',
		spiegazione: { perche_giusta: 'Il latte c’è già → solo le uova.', perche_sbagliate: ['il latte è ancora a casa', 'non entrambi', 'deve comprare le uova'] } },
	{ id: 'kq-5', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕部長[ぶちょう]:「会議[かいぎ]の 資料[しりょう]、コピーは?」 女[おんな]:「これから します。」 部長:「コピーは 田中[たなか]さんに 頼[たの]んで、君[きみ]は 部屋[へや]の 準備を して。」 問: 女の人は 何を しますか。', choices: ['部屋の 準備を する', '資料を コピーする', '会議を 始[はじ]める', '田中さんを 呼[よ]ぶ'], correct: 0,
		traduzione: 'Capo: le copie dei materiali? — Le faccio ora. — Le copie chiedile a Tanaka; tu prepara la sala. — Cosa fa lei?',
		spiegazione: { perche_giusta: 'Le copie le fa Tanaka; a lei tocca preparare la sala.', perche_sbagliate: ['le copie le fa Tanaka', 'non deve iniziare la riunione', 'le dice di affidare, non chiamare'] } },
	{ id: 'kq-6', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕店員[てんいん]:「お弁当[べんとう]は いくつ に しますか。」 客[きゃく]:「三[みっ]つ… やっぱり 四[よっ]つ ください。」 問: 客は お弁当を いくつ 買いますか。', choices: ['四つ', '三つ', '二[ふた]つ', '五[いつ]つ'], correct: 0,
		traduzione: 'Commesso: quanti bento? — Tre… anzi, quattro. — Quanti ne compra?',
		spiegazione: { perche_giusta: '«やっぱり» cambia da tre a quattro.', perche_sbagliate: ['«tre» è corretto poi cambiato', 'non due', 'non cinque'] } },
	{ id: 'kq-7', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「宿題[しゅくだい]を してから 遊[あそ]んでね。」 男[おとこ]:「先[さき]に 少[すこ]し 休[やす]んでも いい?」 女:「だめ。宿題が 先。」 問: 男の子は はじめに 何を しますか。', choices: ['宿題を する', '休む', '遊ぶ', 'テレビを 見[み]る'], correct: 0,
		traduzione: 'Lei: gioca dopo aver fatto i compiti. — Posso riposare un po’ prima? — No, prima i compiti. — Cosa fa per prima cosa?',
		spiegazione: { perche_giusta: '«宿題が先» + riposo negato → prima i compiti.', perche_sbagliate: ['riposare è negato («だめ»)', 'giocare è dopo i compiti', 'non menzionato'] } },
	{ id: 'kq-8', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕男[おとこ]:「駅[えき]に 着[つ]いたら 電話[でんわ]して。むかえに 行[い]くよ。」 女[おんな]:「ありがとう。でも バスで 帰[かえ]れるから 大丈夫[だいじょうぶ]。」 男:「そう? じゃあ 気[き]を つけて。」 問: 女の人は 駅から どうやって 帰りますか。', choices: ['バスで 帰る', 'むかえに 来[き]て もらう', '電話する', '歩[ある]いて 帰る'], correct: 0,
		traduzione: 'Lui: quando arrivi in stazione chiama, vengo a prenderti. — Grazie, ma torno in autobus, tranquillo. — Ah sì? Allora attenta. — Come torna dalla stazione?',
		spiegazione: { perche_giusta: 'Rifiuta il passaggio: torna in autobus.', perche_sbagliate: ['rifiuta di farsi venire a prendere', 'la telefonata non serve più', 'non a piedi'] } },

	// ポイント理解: il dato chiesto; il distrattore è nominato ma negato/cambiato.
	{ id: 'pq-1', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「どうして 昨日[きのう] 休[やす]んだの?」 男[おとこ]:「朝[あさ] 頭[あたま]が 痛[いた]くて。でも 病院[びょういん]には 行[い]かないで 家[いえ]で 寝[ね]て いました。」 問: 男の人は なぜ 休みましたか。', choices: ['頭が 痛かったから', '病院へ 行ったから', '仕事[しごと]が なかったから', '旅行[りょこう]に 行ったから'], correct: 0,
		traduzione: 'Perché ieri sei mancato? — Al mattino avevo mal di testa. Ma non sono andato in ospedale, sono rimasto a dormire a casa. — Perché è mancato?',
		spiegazione: { perche_giusta: 'Il motivo è il mal di testa.', perche_sbagliate: ['NON è andato in ospedale', 'non detto', 'non detto'] } },
	{ id: 'pq-2', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕店員[てんいん]:「かばんは 赤[あか]、青[あお]、黒[くろ]が あります。」 客[きゃく]:「赤は かわいいけど、仕事[しごと]に 使[つか]うから 黒に します。」 問: 客は 何色[なにいろ]の かばんを 買[か]いますか。', choices: ['黒', '赤', '青', '白[しろ]'], correct: 0,
		traduzione: 'Ci sono borse rosse, blu e nere. — Il rosso è carino, ma serve per il lavoro, quindi prendo il nero. — Che colore compra?',
		spiegazione: { perche_giusta: 'Sceglie il nero (per il lavoro).', perche_sbagliate: ['il rosso è «carino» ma scartato', 'non scelto', 'non disponibile'] } },
	{ id: 'pq-3', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕男[おとこ]:「映画[えいが]は 何時[なんじ]から?」 女[おんな]:「7時[じ]の 予定[よてい]だったけど、8時[じ]に 変[か]わったよ。」 問: 映画は 何時から 始[はじ]まりますか。', choices: ['8時', '7時', '6時', '9時'], correct: 0,
		traduzione: 'A che ora il film? — Era previsto per le 7, ma è cambiato alle 8. — A che ora inizia?',
		spiegazione: { perche_giusta: 'Cambiato alle 8.', perche_sbagliate: ['le 7 erano la previsione, poi cambiata', 'non detto', 'non detto'] } },
	{ id: 'pq-4', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「週末[しゅうまつ]、だれと 出[で]かけるの?」 男[おとこ]:「はじめは 兄[あに]と 行[い]く 予定[よてい]だったけど、兄が 忙[いそが]しくて、友[とも]だちと 行きます。」 問: 男の人は だれと 出かけますか。', choices: ['友だちと', '兄と', '一人[ひとり]で', '家族[かぞく]と'], correct: 0,
		traduzione: 'Con chi esci nel weekend? — All’inizio dovevo andare con mio fratello, ma è occupato, quindi vado con un amico. — Con chi esce?',
		spiegazione: { perche_giusta: 'Piano cambiato: con un amico.', perche_sbagliate: ['il fratello è occupato', 'non da solo', 'non detto'] } },
	{ id: 'pq-5', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕男[おとこ]:「昼[ひる]ごはん、どこで 食[た]べる?」 女[おんな]:「外[そと]は 雨[あめ]だから、うちで 作[つく]ろう。」 問: 二人[ふたり]は どこで 食べますか。', choices: ['うちで', 'レストランで', '公園[こうえん]で', '会社[かいしゃ]で'], correct: 0,
		traduzione: 'Dove pranziamo? — Fuori piove, cuciniamo a casa. — Dove mangiano?',
		spiegazione: { perche_giusta: 'Piove → a casa.', perche_sbagliate: ['piove, non fuori/ristorante', 'non al parco', 'non in ufficio'] } },
	{ id: 'pq-6', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕店員[てんいん]:「この シャツ[しゃつ]は 3000円[えん]です。今日[きょう]は 1000円 引[び]きです。」 客[きゃく]:「じゃあ、それ ください。」 問: 客は いくら 払[はら]いますか。', choices: ['2000円', '3000円', '1000円', '4000円'], correct: 0,
		traduzione: 'Questa camicia è 3000 yen. Oggi c’è uno sconto di 1000 yen. — Allora la prendo. — Quanto paga?',
		spiegazione: { perche_giusta: '3000 − 1000 = 2000.', perche_sbagliate: ['3000 è prima dello sconto', '1000 è lo sconto, non il prezzo', 'non detto'] } },
	{ id: 'pq-7', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕先生[せんせい]:「あした 教科書[きょうかしょ]と 辞書[じしょ]を 持[も]って きて。」 学生[がくせい]:「辞書は 学校[がっこう]に あります。」 先生:「じゃあ 教科書 だけ で いいよ。」 問: 学生は 何[なに]を 持って きますか。', choices: ['教科書', '辞書', '教科書と 辞書', 'ノート'], correct: 0,
		traduzione: 'Domani porta libro e dizionario. — Il dizionario è a scuola. — Allora basta il libro. — Cosa porta?',
		spiegazione: { perche_giusta: 'Il dizionario è già a scuola → solo il libro.', perche_sbagliate: ['il dizionario è già a scuola', 'non entrambi', 'non menzionato'] } },

	// 即時応答: senti una battuta, scegli la risposta (3 opzioni, come all'esame).
	{ id: 'sq-1', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「一緒[いっしょ]に 昼[ひる]ごはんを 食[た]べませんか。」', choices: ['いいですね、行[い]きましょう。', 'はい、食べました。', 'いいえ、ちがいます。'], correct: 0,
		traduzione: '«Non pranziamo insieme?»',
		spiegazione: { perche_giusta: 'A un invito 〜ませんか si accetta: «行きましょう».', perche_sbagliate: ['«ho mangiato» non risponde all’invito', 'fuori tema'] } },
	{ id: 'sq-2', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「窓[まど]を 開[あ]けても いいですか。」', choices: ['ええ、どうぞ。', 'はい、開けました。', '窓が ありません。'], correct: 0,
		traduzione: '«Posso aprire la finestra?»',
		spiegazione: { perche_giusta: 'Richiesta di permesso → «ええ、どうぞ».', perche_sbagliate: ['«l’ho aperta» non concede il permesso', 'fuori tema'] } },
	{ id: 'sq-3', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「まだ 宿題[しゅくだい]、終[お]わって いないの?」', choices: ['うん、これから やる。', 'はい、終わって います。', '宿題が 好[す]きです。'], correct: 0,
		traduzione: '«Non hai ancora finito i compiti?»',
		spiegazione: { perche_giusta: 'Domanda negativa: «うん、これから» (no, adesso).', perche_sbagliate: ['contraddice «non ancora»', 'non risponde'] } },
	{ id: 'sq-4', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「ごめん、待[ま]たせて しまって。」', choices: ['ううん、大丈夫[だいじょうぶ]。', 'おめでとう。', 'いただきます。'], correct: 0,
		traduzione: '«Scusa per averti fatto aspettare.»',
		spiegazione: { perche_giusta: 'A una scusa: «ううん、大丈夫» (nessun problema).', perche_sbagliate: ['«congratulazioni» fuori luogo', 'si dice prima di mangiare'] } },
	{ id: 'sq-5', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「すみません、道[みち]が わからないんですが…」', choices: ['どこへ 行[い]きたいですか。', 'おだいじに。', 'ごちそうさま。'], correct: 0,
		traduzione: '«Scusi, non trovo la strada…»',
		spiegazione: { perche_giusta: 'Apertura di richiesta → si offre aiuto: «dove vuole andare?».', perche_sbagliate: ['«guarisci presto» fuori tema', '«grazie del pasto» fuori tema'] } },
	{ id: 'sq-6', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「荷物[にもつ]、持[も]ちましょうか。」', choices: ['ありがとう、お願[ねが]いします。', 'はい、持って います。', 'いいえ、行きません。'], correct: 0,
		traduzione: '«Le porto i bagagli?»',
		spiegazione: { perche_giusta: 'Offerta 〜ましょうか → si accetta: «お願いします».', perche_sbagliate: ['non risponde all’offerta', 'fuori tema'] } },
	{ id: 'sq-7', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「先日[せんじつ]は ありがとうございました。」', choices: ['いいえ、こちらこそ。', 'はい、そうです。', 'はじめまして。'], correct: 0,
		traduzione: '«Grazie per l’altro giorno.»',
		spiegazione: { perche_giusta: 'A un ringraziamento: «こちらこそ» (grazie a lei).', perche_sbagliate: ['«sì, esatto» non c’entra', '«piacere» è un primo incontro'] } },
	{ id: 'sq-8', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「この ケーキ[けーき]、もう 一[ひと]つ いかがですか。」', choices: ['いえ、もう 十分[じゅうぶん]です。', 'はい、作[つく]りました。', 'ケーキが ありません。'], correct: 0,
		traduzione: '«Gradisce un’altra fetta di torta?»',
		spiegazione: { perche_giusta: 'Rifiuto gentile: «もう十分です» (basta così).', perche_sbagliate: ['«l’ho fatta» non risponde', 'contraddice l’offerta'] } },

	// ── Batch 2ª prova: volume sui mondai sottili (ordine forzato, trappole reali) ──
	// 組み立て (pattern a ordine forzato: compound/collocazioni, mai avverbi mobili)
	{ id: 'ku-9', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「かぜの ときは ＿① ＿② ★③ ＿④ です。」 語群: ゆっくり・休[やす]んだ・ほうが・いい', choices: ['ほうが', '休[やす]んだ', 'ゆっくり', 'いい'], correct: 0,
		traduzione: 'Frase completa: かぜの ときは ゆっくり 休んだ ほうが いい です — «Quando hai il raffreddore è meglio riposare con calma».',
		frase_completa: 'かぜの ときは【ゆっくり休[やす]んだほうがいい】です。',
		spiegazione: { perche_giusta: 'Pattern 〜たほうがいい: ゆっくり→休んだ→ほうが→いい; alla ★ (3ª casella) va ほうが.', perche_sbagliate: ['休んだ va nella 2ª casella', 'ゆっくり apre, 1ª casella', 'いい chiude, 4ª casella'] } },
	{ id: 'ku-10', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「電車[でんしゃ]が ＿① ＿② ★③ ＿④ 遅[おく]れました。」 語群: 事故[じこ]で・止[と]まった・ので・学校[がっこう]に', choices: ['ので', '止[と]まった', '事故[じこ]で', '学校[がっこう]に'], correct: 0,
		traduzione: 'Frase completa: 電車が 事故で 止まった ので 学校に 遅れました — «Il treno si è fermato per un incidente, perciò ho fatto tardi a scuola».',
		frase_completa: '電車[でんしゃ]が【事故[じこ]で止[と]まったので学校[がっこう]に】遅[おく]れました。',
		spiegazione: { perche_giusta: 'Pattern 〜ので (causa): 事故で→止まった→ので→学校に; alla ★ (3ª casella) va ので.', perche_sbagliate: ['止まった va nella 2ª casella', '事故で apre, 1ª casella', '学校に precede 遅れました, 4ª casella'] } },
	{ id: 'ku-11', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「やっと 自転車[じてんしゃ]に ＿① ＿② ★③ ＿④ なった。」 語群: 乗[の]る・ことが・できる・ように', choices: ['できる', 'ことが', '乗[の]る', 'ように'], correct: 0,
		traduzione: 'Frase completa: やっと 自転車に 乗る ことが できる ように なった — «Finalmente sono diventato capace di andare in bicicletta».',
		frase_completa: 'やっと 自転車[じてんしゃ]に【乗[の]ることができるように】なった。',
		spiegazione: { perche_giusta: 'Pattern 〜ことができる＋ようになる: 乗る→ことが→できる→ように; alla ★ (3ª casella) va できる.', perche_sbagliate: ['ことが va nella 2ª casella', '乗る apre, 1ª casella', 'ように precede なった, 4ª casella'] } },
	{ id: 'ku-12', mondai: 'kumitate', livello_jlpt: 'N4', prompt: '★に 入るのは? 「毎日[まいにち] ＿① ＿② ★③ ＿④ なりません。」 語群: 決[き]まった 時間[じかん]に・薬[くすり]を・飲[の]ま・なければ', choices: ['飲[の]ま', '薬[くすり]を', '決[き]まった 時間[じかん]に', 'なければ'], correct: 0,
		traduzione: 'Frase completa: 毎日 決まった 時間に 薬を 飲まなければ なりません — «Ogni giorno devo prendere la medicina a un orario fisso».',
		frase_completa: '毎日[まいにち]【決[き]まった時間[じかん]に薬[くすり]を飲[の]まなければ】なりません。',
		spiegazione: { perche_giusta: 'Pattern 〜なければならない: (決まった時間に・薬を)→飲ま→なければ; alla ★ (3ª casella) va 飲ま (resta 3ª in ogni ordine di 決まった時間に/薬を).', perche_sbagliate: ['薬を precede 飲ま (1ª/2ª casella)', '決まった時間に apre, 1ª casella', 'なければ chiude, 4ª casella'] } },

	// 発話表現 (situazione a testo; 3 opzioni) — fallback senza immagine
	{ id: 'ha-7', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: '朝[あさ]、学校[がっこう]で 先生[せんせい]に 会[あ]いました。何[なん]と 言[い]いますか。', choices: ['おはようございます。', 'こんばんは。', 'おやすみなさい。'], correct: 0,
		traduzione: 'La mattina incontri il professore a scuola. Cosa dici?',
		spiegazione: { perche_giusta: 'Saluto del mattino: おはようございます.', perche_sbagliate: ['こんばんは = buonasera', 'おやすみなさい = buonanotte'] } },
	{ id: 'ha-8', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: 'レストランを 出[で]る とき、店[みせ]の 人[ひと]に 何[なん]と 言[い]いますか。', choices: ['ごちそうさまでした。', 'いただきます。', 'おじゃまします。'], correct: 0,
		traduzione: 'Quando esci dal ristorante, cosa dici al personale?',
		spiegazione: { perche_giusta: 'Dopo aver mangiato: ごちそうさまでした.', perche_sbagliate: ['いただきます si dice PRIMA di mangiare', 'おじゃまします entrando in casa altrui'] } },
	{ id: 'ha-9', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: '友[とも]だちに プレゼント[ぷれぜんと]を もらいました。何[なん]と 言[い]いますか。', choices: ['ありがとう。うれしい！', 'どういたしまして。', 'おめでとう。'], correct: 0,
		traduzione: 'Un amico ti ha fatto un regalo. Cosa dici?',
		spiegazione: { perche_giusta: 'Ringrazi: ありがとう。', perche_sbagliate: ['どういたしまして è la risposta a un grazie', 'おめでとう = congratulazioni'] } },
	{ id: 'ha-10', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: '会社[かいしゃ]で、同僚[どうりょう]より 先[さき]に 帰[かえ]ります。何[なん]と 言[い]いますか。', choices: ['お先[さき]に 失礼[しつれい]します。', 'ただいま。', 'おかえりなさい。'], correct: 0,
		traduzione: 'In ufficio, torni a casa prima dei colleghi. Cosa dici?',
		spiegazione: { perche_giusta: 'Andarsene prima: お先に 失礼します。', perche_sbagliate: ['ただいま = «sono tornato» (arrivando)', 'おかえりなさい = «bentornato» (a chi torna)'] } },
	{ id: 'ha-11', mondai: 'hatsuwa', livello_jlpt: 'N4', prompt: '久[ひさ]しぶりに 友[とも]だちに 会[あ]いました。何[なん]と 言[い]いますか。', choices: ['ひさしぶり！元気[げんき]?', 'はじめまして。', 'おだいじに。'], correct: 0,
		traduzione: 'Rivedi un amico dopo tanto tempo. Cosa dici?',
		spiegazione: { perche_giusta: 'Dopo tanto tempo: ひさしぶり！', perche_sbagliate: ['はじめまして = primo incontro', 'おだいじに = «guarisci presto»'] } },

	// 読解 短文/中文 — tier difficile (per riempire la 2ª prova a livello Esame)
	{ id: 'dt-9', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔メモ〕山田[やまだ]さんへ 会議[かいぎ]の 資料[しりょう]を 机[つくえ]の 上[うえ]に 置[お]いて おきました。足[た]りない ときは コピーして ください。終[お]わったら、田中[たなか]に 返[かえ]して ください。 鈴木[すずき] 問: 資料が 足りない とき、山田さんは どう しますか。',
		choices: ['自分[じぶん]で コピーする', '田中さんに 返す', '鈴木さんを 呼[よ]ぶ', '会議を やめる'], correct: 0,
		traduzione: 'A Yamada: ho lasciato i materiali della riunione sulla scrivania. Se non bastano, falli in copia. Quando hai finito, restituiscili a Tanaka. (Suzuki) — Se i materiali non bastano, cosa fa Yamada?',
		spiegazione: { perche_giusta: '«足りない ときは コピーして» → li fotocopia da sé.', perche_sbagliate: ['restituire è DOPO aver finito, non quando mancano', 'non si dice di chiamarlo', 'non espresso'] } },
	{ id: 'dt-10', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '私[わたし]は 本[ほん]を 読[よ]むのが 好[す]きだ。でも、買[か]うと お金[かね]が かかるし、場所[ばしょ]も とる。だから、ほとんど 図書館[としょかん]で 借[か]りる。 問: この 人は どうして 本を あまり 買わないのですか。',
		choices: ['お金が かかり、場所も とるから', '読むのが きらいだから', '図書館が 遠[とお]いから', '本が 好きじゃないから'], correct: 0,
		traduzione: 'Mi piace leggere. Ma comprare libri costa e occupa spazio. Perciò li prendo quasi sempre in biblioteca. — Perché non compra molti libri?',
		spiegazione: { perche_giusta: 'Costa e occupa spazio → li prende in prestito.', perche_sbagliate: ['gli PIACE leggere', 'non detto (anzi li prende lì)', 'contraddice «好きだ»'] } },
	{ id: 'dc-9', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕子[こ]どもの ころ、私[わたし]は 野菜[やさい]が きらいで、母[はは]に よく しかられた。でも、自分[じぶん]で 料理[りょうり]を する ように なってから、野菜の おいしさが 分[わ]かる ように なった。今[いま]では、肉[にく]より 野菜の ほうが 好[す]きだ。 問: この 人は 今、野菜に ついて どう 思って いますか。',
		choices: ['肉より 好きだ', 'きらいだ', 'あまり 食[た]べない', '母に しかられる'], correct: 0,
		traduzione: 'Da bambino odiavo le verdure e la mamma mi sgridava spesso. Ma da quando ho cominciato a cucinare da solo, ho capito quanto sono buone. Ora mi piacciono più della carne. — Cosa pensa ora delle verdure?',
		spiegazione: { perche_giusta: '今では 肉より 野菜の ほうが 好き.', perche_sbagliate: ['«きらい» era da bambino', 'contraddice il presente', 'riguarda il passato'] } },
	{ id: 'dc-10', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕先月[せんげつ]、駅[えき]の 近[ちか]くに 新[あたら]しい スーパー[すーぱー]が できた。安[やす]くて 便利[べんり]なので、よく 行[い]く。ただ、いつも こんで いて、レジ[れじ]に 並[なら]ぶ 時間[じかん]が 長[なが]い。それだけが 残念[ざんねん]だ。 問: この 人は スーパーの 何[なに]が 残念だと 言って いますか。',
		choices: ['レジで 待[ま]つ 時間が 長い こと', 'ねだんが 高[たか]い こと', '駅から 遠[とお]い こと', '品物[しなもの]が 少[すく]ない こと'], correct: 0,
		traduzione: 'Il mese scorso ha aperto un nuovo supermercato vicino alla stazione. È economico e comodo, ci vado spesso. Però è sempre affollato e la fila alla cassa è lunga. È l’unica cosa che mi dispiace. — Cosa gli dispiace del supermercato?',
		spiegazione: { perche_giusta: 'La fila alla cassa è lunga (それだけが残念).', perche_sbagliate: ['è economico (安くて)', 'è vicino alla stazione', 'non detto'] } },

	// ── P1: +読解 difficile + 聴解 (volume per prove distinte) ──────────────────
	{ id: 'dt-11', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔お知[し]らせ〕あしたの 午後[ごご]、ビル[びる]の 水道[すいどう]の 工事[こうじ]が あります。午後[ごご]1時[じ]から 4時[じ]まで、水[みず]が 使[つか]えません。お手洗[てあら]いも 使[つか]えませんので、気[き]を つけて ください。 問: あした、使[つか]えなく なるのは 何[なん]ですか。',
		choices: ['水[みず]（とお手洗[てあら]い）', 'エレベーター[えれべーたー]', '電気[でんき]', '電話[でんわ]'], correct: 0,
		traduzione: '〔Avviso〕Domani pomeriggio lavori all’impianto idrico del palazzo: dall’1 alle 4 non ci sarà acqua. Non si potranno usare neanche i bagni, fate attenzione. — Cosa non si potrà usare domani?',
		spiegazione: { perche_giusta: 'Lavori all’acqua → niente acqua (e bagni).', perche_sbagliate: ['non menzionato', 'non menzionato', 'non menzionato'] } },
	{ id: 'dt-12', mondai: 'dokkai-tan', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '私[わたし]は 歩[ある]くのが 好[す]きだ。駅[えき]まで バス[ばす]で 10分[ぷん]だが、歩[ある]くと 30分[ぷん]かかる。それでも 天気[てんき]が いい 日[ひ]は 歩[ある]いて 行[い]く。体[からだ]に いいからだ。 問: この 人は 天気が いい 日に どう しますか。',
		choices: ['歩[ある]いて 駅[えき]へ 行[い]く', 'バス[ばす]に 乗[の]る', '家[いえ]に いる', '自転車[じてんしゃ]で 行[い]く'], correct: 0,
		traduzione: 'Mi piace camminare. Alla stazione in autobus sono 10 minuti, a piedi 30. Eppure nei giorni di bel tempo ci vado a piedi, perché fa bene alla salute. — Cosa fa nei giorni di bel tempo?',
		spiegazione: { perche_giusta: 'Nei giorni belli va a piedi (体にいいから).', perche_sbagliate: ['la bus è l’alternativa più veloce, non la scelta dei bei giorni', 'non detto', 'non menzionato'] } },
	{ id: 'dc-11', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕私[わたし]は 去年[きょねん]から ギター[ぎたー]を 習[なら]って いる。最初[さいしょ]は 指[ゆび]が 痛[いた]くて、何度[なんど]も やめようと 思[おも]った。でも、先生[せんせい]が「ゆっくりで いい」と 言[い]って くれた ので、続[つづ]けられた。今[いま]は 簡単[かんたん]な 曲[きょく]が ひける。 問: この 人が ギターを 続[つづ]けられたのは なぜですか。',
		choices: ['先生[せんせい]が はげまして くれたから', '指[ゆび]が 痛[いた]く なかったから', 'すぐ 上手[じょうず]に なったから', '曲[きょく]が 簡単[かんたん]だったから'], correct: 0,
		traduzione: 'Dall’anno scorso studio chitarra. All’inizio le dita facevano male e ho pensato più volte di smettere. Ma il maestro mi disse «va bene piano piano», così ho continuato. Ora suono brani semplici. — Perché è riuscito a continuare?',
		spiegazione: { perche_giusta: 'Il maestro lo ha incoraggiato («ゆっくりでいい»).', perche_sbagliate: ['le dita FACEVANO male', 'non è migliorato subito', 'i brani facili sono il risultato di ora, non il motivo'] } },
	{ id: 'dc-12', mondai: 'dokkai-chu', livello_jlpt: 'N4', tier: 'difficile',
		prompt: '〔文章〕うちの 近[ちか]くに 古[ふる]い 喫茶店[きっさてん]が ある。コーヒー[こーひー]は 特別[とくべつ] おいしい わけでは ないが、店[みせ]の 人[ひと]が とても 親切[しんせつ]で、いつも 静[しず]かだ。だから 私[わたし]は 本[ほん]を 読[よ]みに よく 行[い]く。 問: この 人は どうして その 喫茶店[きっさてん]に 行[い]きますか。',
		choices: ['親切[しんせつ]で 静[しず]かだから', 'コーヒー[こーひー]が 一番[いちばん] おいしいから', '家[いえ]から 遠[とお]いから', '安[やす]いから'], correct: 0,
		traduzione: 'Vicino a casa c’è un vecchio caffè. Il caffè non è particolarmente buono, ma il personale è gentilissimo ed è sempre tranquillo. Perciò ci vado spesso a leggere. — Perché va in quel caffè?',
		spiegazione: { perche_giusta: 'Personale gentile e locale tranquillo.', perche_sbagliate: ['il caffè NON è particolarmente buono', 'è vicino, non lontano', 'non detto'] } },

	// 聴解 extra (volume)
	{ id: 'kq-9', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「パーティー[ぱーてぃー]の 飲[の]み物[もの]、買[か]った?」 男[おとこ]:「お茶[ちゃ]は 買[か]った。ジュース[じゅーす]は これから。」 女:「じゃあ、私[わたし]が ジュースを 買[か]う。あなたは ケーキ[けーき]を お願[ねが]い。」 問: 男の人は 何[なに]を 買[か]いますか。', choices: ['ケーキ', 'ジュース', 'お茶', '何[なに]も 買わない'], correct: 0,
		traduzione: 'Hai comprato le bibite per la festa? — Il tè sì, il succo ancora no. — Allora il succo lo compro io; tu pensa alla torta. — Cosa compra lui?',
		spiegazione: { perche_giusta: 'Lei prende il succo, a lui tocca la torta.', perche_sbagliate: ['il succo lo compra lei', 'il tè è già comprato', 'un compito ce l’ha'] } },
	{ id: 'kq-10', mondai: 'kadai', livello_jlpt: 'N4', prompt: '〔会話〕先生[せんせい]:「テスト[てすと]の 前[まえ]に、机[つくえ]の 上[うえ]には 何[なに]も 置[お]かないで。」 学生[がくせい]:「えんぴつは?」 先生:「えんぴつと けしゴムだけ いいです。」 問: 机[つくえ]の 上[うえ]に 置[お]いて いいのは 何[なん]ですか。', choices: ['えんぴつと けしゴム', '教科書[きょうかしょ]', 'かばん', 'けいたい電話[でんわ]'], correct: 0,
		traduzione: 'Prima del test non lasciate niente sul banco. — E la matita? — Solo matita e gomma vanno bene. — Cosa si può tenere sul banco?',
		spiegazione: { perche_giusta: 'Solo matita e gomma.', perche_sbagliate: ['niente altro', 'non permesso', 'non permesso'] } },
	{ id: 'pq-8', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕女[おんな]:「旅行[りょこう]、どうだった?」 男[おとこ]:「山[やま]は きれいだったけど、ずっと 雨[あめ]で 写真[しゃしん]が あまり 撮[と]れなかった。」 問: 男の人は 何[なに]が 残念[ざんねん]でしたか。', choices: ['雨[あめ]で 写真[しゃしん]が 撮[と]れなかった こと', '山[やま]が きれいじゃ なかった こと', '旅行[りょこう]に 行[い]けなかった こと', '道[みち]が こんで いた こと'], correct: 0,
		traduzione: 'Com’è andato il viaggio? — La montagna era bella, ma è piovuto tutto il tempo e non ho potuto fare molte foto. — Cosa gli è dispiaciuto?',
		spiegazione: { perche_giusta: 'Pioggia → poche foto.', perche_sbagliate: ['la montagna ERA bella', 'c’è andato', 'non detto'] } },
	{ id: 'pq-9', mondai: 'point', livello_jlpt: 'N4', prompt: '〔会話〕男[おとこ]:「新[あたら]しい 仕事[しごと]、どう?」 女[おんな]:「仕事[しごと]は おもしろいけど、家[いえ]から 遠[とお]くて、毎朝[まいあさ] 早[はや]く 起[お]きないと いけないの。」 問: 女の人は 何[なに]が 大変[たいへん]だと 言って いますか。', choices: ['朝[あさ] 早[はや]く 起[お]きる こと', '仕事[しごと]が つまらない こと', '給料[きゅうりょう]が 安[やす]い こと', '同僚[どうりょう]が きびしい こと'], correct: 0,
		traduzione: 'Com’è il nuovo lavoro? — Il lavoro è interessante, ma è lontano da casa e ogni mattina devo alzarmi presto. — Cosa trova faticoso?',
		spiegazione: { perche_giusta: 'Alzarsi presto ogni mattina.', perche_sbagliate: ['il lavoro è interessante', 'non detto', 'non detto'] } },
	{ id: 'sq-9', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「その 荷物[にもつ]、重[おも]そうですね。持[も]ちましょうか。」', choices: ['あ、すみません。お願[ねが]いします。', 'いいえ、重[おも]く ないです。', 'はい、持[も]って います。'], correct: 0,
		traduzione: '«Quel bagaglio sembra pesante. Glielo porto?»',
		spiegazione: { perche_giusta: 'Offerta di aiuto → si accetta ringraziando.', perche_sbagliate: ['nega il peso ma non risponde all’offerta', 'non risponde all’offerta'] } },
	{ id: 'sq-10', mondai: 'sokuji', livello_jlpt: 'N4', prompt: '「あれ? かさを 持[も]って こなかったんですか。」', choices: ['ええ、朝[あさ]は 晴[は]れて いたので。', 'はい、かさを 買[か]いました。', 'いいえ、雨[あめ]が 好[す]きです。'], correct: 0,
		traduzione: '«Ehi? Non hai portato l’ombrello?»',
		spiegazione: { perche_giusta: 'Spiega il perché: la mattina era sereno.', perche_sbagliate: ['non risponde alla domanda', 'fuori tema'] } },
	// 聴解 extra: 40 dialoghi originali con scena del narratore (esame-n4-ascolto-extra.ts)
	...ASCOLTO_EXTRA
];

// --- Prove d'autore (Set numerati fissi, ripetibili) ------------------------
// Ogni Set è una selezione ordinata di CURATED_ITEMS (per id) che forma una
// prova coerente su tutti i 問題. Contenuto originale (nessuna copia da terzi).
export interface ExamSetDef {
	id: string;
	titolo: string;
	descrizione: string;
	itemIds: string[];
}

export const EXAM_SETS: ExamSetDef[] = [
	{
		id: 'set-1',
		titolo: 'Mini-esame propedeutico 1',
		descrizione: 'Versione breve (29 domande) su tutti i tipi: per allenarsi senza fare la prova intera.',
		itemIds: [
			// 文字・語彙
			'ky-1', 'ky-4', 'hy-1', 'hy-3', 'bm-1', 'bm-2', 'ii-1', 'ii-3', 'yo-1', 'yo-2',
			// 文法・読解
			'bp-1', 'bp-2', 'bp-3', 'ku-1', 'ku-2', 'bb-1', 'bb-2', 'dt-1', 'dt-2', 'dc-1', 'jo-1',
			// 聴解
			'ka-1', 'ka-2', 'po-1', 'po-2', 'ha-1', 'ha-2', 'so-1', 'so-3'
		]
	},
	{
		id: 'set-2',
		titolo: 'Mini-esame propedeutico 2',
		descrizione: 'Seconda versione breve (23 domande), con domande diverse dalla prima.',
		itemIds: [
			// 文字・語彙
			'ky-2', 'ky-3', 'hy-2', 'hy-4', 'bm-3', 'bm-4', 'ii-2', 'ii-4', 'yo-3',
			// 文法・読解
			'bp-4', 'bp-5', 'ku-3', 'bb-3', 'dt-3', 'dc-2', 'jo-2',
			// 聴解
			'ka-3', 'po-3', 'ha-3', 'ha-4', 'so-2', 'so-4', 'so-5'
		]
	},
	{
		id: 'set-3',
		titolo: 'Prova lunga curata (85)',
		descrizione: 'Selezione fissa lunga su tutti i tipi (conteggi non ufficiali).',
		itemIds: [
			// 文字・語彙 (28)
			'ky-1', 'ky-2', 'ky-3', 'ky-4', 'ky-5', 'ky-6', 'ky-7',
			'hy-1', 'hy-2', 'hy-3', 'hy-4', 'hy-5',
			'bm-1', 'bm-2', 'bm-3', 'bm-4', 'bm-5', 'bm-6', 'bm-7', 'bm-8',
			'ii-1', 'ii-2', 'ii-3', 'ii-4',
			'yo-1', 'yo-2', 'yo-3', 'yo-4',
			// 文法・読解 (29)
			'bp-1', 'bp-2', 'bp-3', 'bp-4', 'bp-5', 'bp-6', 'bp-7', 'bp-8', 'bp-9', 'bp-10', 'bp-11', 'bp-12', 'bp-13',
			'ku-1', 'ku-2', 'ku-3', 'ku-4',
			'bb-1', 'bb-2', 'bb-3', 'bb-4',
			'dt-1', 'dt-2', 'dt-3',
			'dc-1', 'dc-2', 'dc-3',
			'jo-1', 'jo-2',
			// 聴解 (28)
			'ka-1', 'ka-2', 'ka-3', 'ka-4', 'ka-5', 'ka-6', 'ka-7', 'ka-8',
			'po-1', 'po-2', 'po-3', 'po-4', 'po-5', 'po-6', 'po-7',
			'ha-1', 'ha-2', 'ha-3', 'ha-4', 'ha-5',
			'so-1', 'so-2', 'so-3', 'so-4', 'so-5', 'so-6', 'so-7', 'so-8'
		]
	},
	{
		id: 'set-4',
		titolo: 'Prova curata 2',
		descrizione: 'Selezione fissa su tutti i tipi (mix diverso; conteggi non ufficiali).',
		itemIds: [
			'ky-5', 'ky-6', 'ky-8', 'hy-5', 'hy-6', 'bm-5', 'bm-6', 'bm-9', 'ii-5', 'yo-4', 'yo-5',
			'bp-6', 'bp-7', 'bp-9', 'bp-14', 'ku-4', 'ku-5', 'bb-4', 'dt-4', 'dt-5', 'dc-3', 'dc-5', 'jo-3',
			'ka-4', 'ka-5', 'ka-6', 'po-4', 'po-5', 'ha-5', 'so-6', 'so-9'
		]
	},
	{
		id: 'set-5',
		titolo: 'Prova curata 3',
		descrizione: 'Selezione fissa con le domande più recenti (conteggi non ufficiali).',
		itemIds: [
			'ky-7', 'ky-9', 'hy-2', 'hy-4', 'bm-7', 'bm-8', 'bm-10', 'ii-6', 'yo-6', 'yo-3',
			'bp-10', 'bp-11', 'bp-12', 'bp-15', 'ku-6', 'bb-5', 'bb-6', 'dt-3', 'dc-4', 'dc-6', 'jo-4', 'jo-5',
			'ka-7', 'ka-8', 'po-6', 'po-7', 'ha-6', 'so-7', 'so-8', 'so-10'
		]
	}
];

// --- Helper ----------------------------------------------------------------
// --- 文章の文法 (問題3): brano con più buchi numerati (formato reale) ---------
// Contenuto originale. Nel testo i buchi sono marcati 【1】…【5】.
export interface PassageBlank {
	n: number;
	choices: string[];
	correct: number;
	perche_giusta: string;
	perche_sbagliate: string[];
}
export interface BunshoPassage {
	id: string;
	testo: string; // con marcatori 【1】…【n】 e furigana 漢字[かな]
	traduzione: string;
	buchi: PassageBlank[];
	tier?: 'facile' | 'difficile';
}

export const BUNSHO_PASSAGES: BunshoPassage[] = [
	{
		id: 'bp-passage-1',
		testo:
			'日本[にほん]に 来[き]て 一年[いちねん]【1】。はじめは 日本語[にほんご]が 全然[ぜんぜん] わかりませんでした。【2】、毎日[まいにち] 少[すこ]しずつ 勉強[べんきょう]したので、今[いま]では 友[とも]だちと 話[はな]せる【3】 なりました。先週[せんしゅう]は 初[はじ]めて 一人[ひとり]で 電車[でんしゃ]に 乗[の]って 旅行[りょこう]に 行[い]きました。道[みち]が わからなくて 困[こま]った とき、駅員[えきいん]さんが 親切[しんせつ]に 教[おし]えて【4】。日本[にほん]の 生活[せいかつ]は 大変[たいへん]な ことも ありますが、【5】 楽[たの]しいです。',
		traduzione:
			'È passato un anno da quando sono arrivato in Giappone. All’inizio non capivo affatto il giapponese. Ma, studiando ogni giorno un po’, ora sono arrivato a saper parlare con gli amici. La settimana scorsa, per la prima volta, ho preso il treno da solo e sono andato in viaggio. Quando mi sono perso ed ero in difficoltà, un impiegato della stazione mi ha gentilmente indicato la strada. La vita in Giappone a volte è dura, ma è molto divertente.',
		buchi: [
			{ n: 1, choices: ['が たちました', 'が たちます', 'を すぎて', 'に なって'], correct: 0, perche_giusta: '一年がたちました = «è passato un anno» (passato, si narra).', perche_sbagliate: ['がたちます è futuro, ma qui si racconta il passato', 'をすぎて non chiude la frase', 'に なって non regge qui'] },
			{ n: 2, choices: ['でも', 'だから', 'それに', 'つまり'], correct: 0, perche_giusta: 'でも = contrasto: non capivo, «ma» ho studiato.', perche_sbagliate: ['だから = conseguenza', 'それに = aggiunta', 'つまり = riformulazione'] },
			{ n: 3, choices: ['ように', 'ことに', 'ために', 'みたいに'], correct: 0, perche_giusta: '〜ようになる: 話せるように なりました («sono arrivato a saper parlare»).', perche_sbagliate: ['ことに = decisione (〜ことにする)', 'ために = scopo', 'みたいに = somiglianza'] },
			{ n: 4, choices: ['くれました', 'あげました', 'もらいました', 'おきました'], correct: 0, perche_giusta: '教えてくれました: il favore arriva verso di me (授受).', perche_sbagliate: ['あげました = do io verso l’esterno', 'もらいました vuole «io» soggetto', 'おきました = preparazione (〜ておく)'] },
			{ n: 5, choices: ['とても', 'あまり', 'ぜんぜん', 'けっして'], correct: 0, perche_giusta: 'とても 楽しい = «molto divertente».', perche_sbagliate: ['あまり richiede il negativo', 'ぜんぜん richiede il negativo', 'けっして richiede il negativo'] }
		]
	},
	{
		id: 'bp-passage-2',
		testo:
			'先週[せんしゅう]の 日曜日[にちようび]、友[とも]だちと 山[やま]に 登[のぼ]りました。朝[あさ]は 天気[てんき]が よかった【1】、昼[ひる]から 急[きゅう]に 雨[あめ]が 降[ふ]って きました。かさを 持[も]って いなかった【2】、とても 困[こま]りました。でも、山[やま]の 上[うえ]の 店[みせ]で 温[あたた]かい お茶[ちゃ]を 飲[の]む ことが できて、【3】 元気[げんき]に なりました。帰[かえ]る とき、友[とも]だちが 「また 一緒[いっしょ]に 来[こ]よう」と 言[い]って【4】。今度[こんど]は 天気[てんき]の いい 日[ひ]に 【5】 と 思[おも]って います。',
		traduzione:
			'Domenica scorsa sono salito in montagna con un amico. La mattina il tempo era bello, ma dal pomeriggio ha iniziato a piovere all’improvviso. Non avevo l’ombrello, così sono stato in difficoltà. Però, al negozio in cima ho potuto bere del tè caldo e mi sono ripreso del tutto. Al ritorno, l’amico ha detto «torniamoci insieme». La prossima volta penso di andarci in una giornata di bel tempo.',
		buchi: [
			{ n: 1, choices: ['が', 'ので', 'から', 'し'], correct: 0, perche_giusta: 'が = contrasto: era bello, «ma» è piovuto.', perche_sbagliate: ['ので = causa', 'から = causa', 'し = enumerazione'] },
			{ n: 2, choices: ['ので', 'のに', 'でも', 'が'], correct: 0, perche_giusta: 'ので = causa: non avevo l’ombrello, «perciò» in difficoltà.', perche_sbagliate: ['のに = «nonostante»', 'でも = «ma»', 'が qui darebbe contrasto, non causa'] },
			{ n: 3, choices: ['すっかり', 'あまり', 'けっして', 'なかなか'], correct: 0, perche_giusta: 'すっかり 元気に なった = «mi sono ripreso del tutto».', perche_sbagliate: ['あまり richiede il negativo', 'けっして richiede il negativo', 'なかなか + negativo / «piuttosto»'] },
			{ n: 4, choices: ['くれました', 'あげました', 'もらいました', 'おきました'], correct: 0, perche_giusta: '言ってくれました: il favore (le parole) arriva verso di me.', perche_sbagliate: ['あげました = verso l’esterno', 'もらいました vuole «io» soggetto', 'おきました = preparazione'] },
			{ n: 5, choices: ['行[い]こう', '行[い]く', '行[い]った', '行[い]きます'], correct: 0, perche_giusta: '〜(よ)うと思う: 行こうと 思って います («penso di andarci»).', perche_sbagliate: ['行く (piano) non regge 〜と思う di intenzione qui', '行った è passato', '行きます (cortese) non forma 〜うと思う'] }
		]
	}
];

export function findMondai(slug: string): { section: ExamSection; mondai: ExamMondai } | null {
	for (const section of EXAM_N4_SECTIONS) {
		const mondai = section.mondai.find((m) => m.slug === slug);
		if (mondai) return { section, mondai };
	}
	return null;
}

export function allMondai(): ExamMondai[] {
	return EXAM_N4_SECTIONS.flatMap((s) => s.mondai);
}

export function totalQuestions(): number {
	return allMondai().reduce((n, m) => n + m.count, 0);
}

// Chiave punti-deboli per un mondai (namespace 'mondai:').
export function mondaiKey(slug: string): string {
	return `mondai:${slug}`;
}
