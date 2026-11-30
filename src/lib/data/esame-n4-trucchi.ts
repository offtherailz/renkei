// Modulo di studio "Trucchi N4": per ogni punto caldo ricorrente (vedi
// EXAM_N4_HOT_POINTS in esame-n4.ts) una spiegazione approfondita, più esempi
// ORIGINALI (frase JP con furigana 漢字[かな] + traduzione it/en dal giapponese
// + nota della trappola), un mini-quiz mirato e i collegamenti ai drill/schede
// già presenti nell'app.
//
// Contenuto tutto originale (nessuna copia da esami/mock di terzi): copre gli
// STESSI punti che ricorrono nella prova, con frasi nostre.

export interface TruccoEsempio {
	jp: string; // notazione furigana: 漢字[かな]
	it: string;
	en: string;
	nota: string; // perché è così / trappola tipica
}

export interface TruccoQuiz {
	prompt: string; // consegna/frase (furigana ok; ＿ per il buco)
	choices: string[];
	correct: number;
	perche_giusta: string;
	perche_sbagliate: string[]; // una nota per ciascun distrattore, ordine = choices senza la giusta
	traduzione?: string; // traduzione IT della frase (mostrata nei risultati)
}

export interface TruccoVocab {
	w: string;
	yomi: string;
	it: string;
}

export interface TruccoLink {
	label: string;
	href: string; // relativo, senza base
}

export interface Trucco {
	id: string; // = HotPoint.id in esame-n4.ts
	spiegazione: string;
	esempi: TruccoEsempio[];
	quiz: TruccoQuiz[];
	parole?: TruccoVocab[];
	grammatica?: TruccoLink[];
	drill?: TruccoLink;
}

export const TRUCCHI: Record<string, Trucco> = {
	jita: {
		id: 'jita',
		spiegazione:
			'I verbi giapponesi vanno spesso a coppie: il transitivo (他動詞) vuole を e mette a fuoco chi compie l’azione; l’intransitivo (自動詞) vuole が e mette a fuoco il cambiamento in sé. La trappola vera è lo stato: 自動詞 + ている descrive il risultato («è aperto»), mentre 他動詞 + ている descrive l’azione in corso o mantenuta da qualcuno. Ricorda anche 他動詞 + てある (stato preparato apposta) contro 自動詞 + ている (stato spontaneo).',
		esempi: [
			{
				jp: 'ドア[どあ]が 開[あ]きました。',
				it: 'La porta si è aperta.',
				en: 'The door opened.',
				nota: '自動詞 開く: が, il cambiamento avviene da sé (nessun agente in vista).'
			},
			{
				jp: '私[わたし]が ドア[どあ]を 開[あ]けました。',
				it: 'Ho aperto la porta.',
				en: 'I opened the door.',
				nota: '他動詞 開ける: を + agente. Stessa coppia, focus su chi agisce.'
			},
			{
				jp: '電気[でんき]が ついて います。',
				it: 'La luce è accesa.',
				en: 'The light is on.',
				nota: 'Stato risultante = 自動詞 つく + ている. Per «è acceso» NON si usa il transitivo.'
			},
			{
				jp: '弟[おとうと]が 電気[でんき]を つけて います。',
				it: 'Mio fratello sta tenendo accesa la luce.',
				en: 'My little brother is keeping the light on.',
				nota: '他動詞 つける + ている = azione/mantenimento da parte di qualcuno, non semplice stato.'
			},
			{
				jp: '机[つくえ]の 上[うえ]に 花[はな]が 飾[かざ]って あります。',
				it: 'Sul tavolo ci sono dei fiori (messi apposta).',
				en: 'There are flowers arranged on the desk (on purpose).',
				nota: '他動詞 飾る + てある: stato preparato con un’intenzione. Confronta 花が飾ってある (てある) con lo spontaneo …ている.'
			},
			{
				jp: '財布[さいふ]を 落[お]として しまいました。',
				it: 'Ho perso (fatto cadere) il portafoglio.',
				en: 'I dropped my wallet.',
				nota: '他動詞 落とす (io causo la caduta). L’intransitivo 落ちる sarebbe «cade da solo».'
			},
			{
				jp: 'もう 授業[じゅぎょう]が 始[はじ]まりました。',
				it: 'La lezione è già cominciata.',
				en: 'Class has already started.',
				nota: '自動詞 始まる (comincia da sé). 他動詞 始める = «(qualcuno) inizia qualcosa».'
			}
		],
		quiz: [
			{
				prompt: 'ドアに かぎが ＿＿。（鍵はかかった状態）',
				traduzione: 'La porta è chiusa a chiave. (stato: la chiave è girata)',
				choices: ['かかって います', 'かけて います', 'かけます', 'かかります'],
				correct: 0,
				perche_giusta: 'Stato risultante: 自動詞 かかる + ている = «la chiave è messa / è chiuso a chiave».',
				perche_sbagliate: [
					'かけて います (他動詞 + ている): qualcuno la sta chiudendo / la mantiene, non lo stato neutro.',
					'かけます (他動詞 futuro): «la chiuderò», azione non ancora avvenuta.',
					'かかります (自動詞 non-stato): «si chiuderà», futuro, non lo stato attuale.'
				]
			},
			{
				prompt: 'あっ、コップ＿＿ 割[わ]れましたよ。',
				traduzione: 'Ah, il bicchiere si è rotto!',
				choices: ['が', 'を', 'に', 'で'],
				correct: 0,
				perche_giusta: '割れる è intransitivo: vuole が, il bicchiere si rompe da sé.',
				perche_sbagliate: [
					'を marca l’oggetto di un transitivo (割る «rompere qcs.»), qui il verbo è intransitivo.',
					'に indicherebbe meta/destinatario, non il soggetto che si rompe.',
					'で indicherebbe luogo o mezzo, non il soggetto.'
				]
			},
			{
				prompt: 'エアコンを ＿＿ から、部屋[へや]が 涼[すず]しく なりました。',
				traduzione: 'Da quando ho acceso il condizionatore, la stanza si è rinfrescata.',
				choices: ['つけた', 'ついた', 'つく', 'つけて ある'],
				correct: 0,
				perche_giusta: 'Serve l’azione compiuta da qualcuno: 他動詞 つける al passato piano つけた + から (causa).',
				perche_sbagliate: [
					'ついた è intransitivo («si è acceso»): non esprime che è stato qualcuno ad accenderlo.',
					'つく è intransitivo e al presente: non regge bene «da quando…».',
					'つけて ある è uno stato, non l’azione puntuale che introduce から.'
				]
			}
		],
		parole: [
			{ w: '開く / 開ける', yomi: 'あく / あける', it: 'aprirsi / aprire' },
			{ w: '付く / 付ける', yomi: 'つく / つける', it: 'attaccarsi, accendersi / attaccare, accendere' },
			{ w: '落ちる / 落とす', yomi: 'おちる / おとす', it: 'cadere / far cadere, perdere' }
		],
		grammatica: [{ label: 'Coppie 自他 (catalogo)', href: 'coppie' }],
		drill: { label: '🔀 Transitivi e intransitivi', href: 'transitivi' }
	},

	juju: {
		id: 'juju',
		spiegazione:
			'I verbi di scambio dicono chi dà e chi riceve, e in che direzione. あげる: io/il mio gruppo do verso l’esterno (に al destinatario). くれる: qualcuno dà a ME o al mio gruppo (が su chi dà). もらう: io ricevo (soggetto = chi riceve, から/に la fonte). Con 〜て aggiungono la stessa direzione a un favore. Keigo: 〜てくれる→〜てくださる, 〜てもらう→〜ていただく, 〜てあげる→〜て差し上げる. Trappola d’esame: 〜てあげる verso un superiore suona presuntuoso.',
		esempi: [
			{
				jp: '友[とも]だちが 私[わたし]に 本[ほん]を くれました。',
				it: 'Un amico mi ha dato un libro.',
				en: 'A friend gave me a book.',
				nota: 'くれる: chi dà è soggetto (が), il libro arriva verso di me. Non si può usare あげる qui.'
			},
			{
				jp: '私[わたし]は 友[とも]だちに 本[ほん]を あげました。',
				it: 'Ho dato un libro a un amico.',
				en: 'I gave a friend a book.',
				nota: 'あげる: do verso l’esterno, に al destinatario.'
			},
			{
				jp: '私[わたし]は 先生[せんせい]に 漢字[かんじ]を 教[おし]えて いただきました。',
				it: 'Il maestro mi ha insegnato i kanji (ne ho ricevuto il favore).',
				en: 'I had the teacher teach me kanji.',
				nota: '〜ていただく = keigo di 〜てもらう: io ricevo un favore da un superiore. Molto cortese.'
			},
			{
				jp: '部長[ぶちょう]が 手伝[てつだ]って くださいました。',
				it: 'Il capo reparto mi ha aiutato (gentilmente).',
				en: 'The department head kindly helped me.',
				nota: '〜てくださる = keigo di 〜てくれる: un superiore fa un favore verso di me.'
			},
			{
				jp: '弟[おとうと]に 宿題[しゅくだい]を 手伝[てつだ]って あげました。',
				it: 'Ho aiutato mio fratello con i compiti.',
				en: 'I helped my little brother with his homework.',
				nota: '〜てあげる va bene verso un pari/inferiore. Verso un superiore suona presuntuoso: evitalo.'
			},
			{
				jp: '母[はは]が 妹[いもうと]に セーター[せーたー]を 買[か]って くれました。',
				it: 'La mamma ha comprato un maglione a mia sorella (per noi).',
				en: 'Mom bought my little sister a sweater.',
				nota: 'くれる vale anche per il mio gruppo (famiglia): il favore arriva «verso di noi».'
			}
		],
		quiz: [
			{
				prompt: '先生[せんせい]、荷物[にもつ]を 持[も]って ＿＿ ありがとうございます。',
				traduzione: 'Professore, grazie per avermi portato i bagagli.',
				choices: ['くださって', 'あげて', 'やって', 'もらって'],
				correct: 0,
				perche_giusta: 'Un superiore fa un favore verso di me → 〜てくださって (keigo di 〜てくれて).',
				perche_sbagliate: [
					'あげて: io do il favore verso l’altro; qui è il contrario (e verso un superiore è scortese).',
					'やって: registro basso di あげる, inadatto a un superiore.',
					'もらって: cambia il soggetto (io ricevo); non regge «先生、…ありがとう» rivolto a chi ha agito.'
				]
			},
			{
				prompt: '私[わたし]は 友[とも]だち＿＿ 消[け]しゴムを 借[か]りました。',
				traduzione: 'Ho preso in prestito la gomma da un amico.',
				choices: ['に', 'が', 'を', 'へ'],
				correct: 0,
				perche_giusta: 'La fonte di ciò che ricevo/prendo si marca con に (o から): 友だちに借りる.',
				perche_sbagliate: [
					'が marcherebbe chi dà con くれる, ma qui il verbo è 借りる (io prendo).',
					'を marca l’oggetto (消しゴムを), non la persona-fonte.',
					'へ indica direzione del moto, non la fonte di un prestito.'
				]
			},
			{
				prompt: '田中[たなか]さんが 私[わたし]の 息子[むすこ]に 日本語[にほんご]を 教[おし]えて ＿＿。',
				traduzione: 'Il signor Tanaka ha insegnato il giapponese a mio figlio (per me).',
				choices: ['くれました', 'もらいました', 'あげました', 'いただきました'],
				correct: 0,
				perche_giusta: 'Il favore va verso il mio gruppo (mio figlio) e il soggetto è chi dà (田中さんが) → 〜てくれました.',
				perche_sbagliate: [
					'もらいました vuole come soggetto chi riceve (私は…もらう), non 田中さんが.',
					'あげました darebbe il favore verso l’esterno, ma qui arriva verso di noi.',
					'いただきました è keigo di もらう: di nuovo soggetto sbagliato (serve «io ricevo»).'
				]
			}
		],
		parole: [
			{ w: 'くれる / くださる', yomi: 'くれる / くださる', it: 'dare a me (piano / cortese)' },
			{ w: 'もらう / いただく', yomi: 'もらう / いただく', it: 'ricevere (piano / cortese)' },
			{ w: 'あげる / 差し上げる', yomi: 'あげる / さしあげる', it: 'dare all’esterno (piano / cortese)' }
		],
		grammatica: [{ label: 'Keigo (尊敬・謙譲)', href: 'keigo' }],
		drill: { label: '🎁 Gioco: direzione del favore', href: 'esame/gioco/juju' }
	},

	joken: {
		id: 'joken',
		spiegazione:
			'Quattro «se/quando» con sfumature diverse. と: conseguenza automatica e naturale (niente comando/richiesta/volontà dopo). ば: ipotesi generale, verità, proverbi. たら: il più versatile — «una volta che», ipotesi, e ammette comando/richiesta nella principale. なら: «dato che (dici/è il caso che) X», riprende ciò che l’altro ha detto e va sulla forma piana. Trappola tipica: usare と prima di un ordine o di una decisione volitiva (serve たら).',
		esempi: [
			{
				jp: '春[はる]に なると、桜[さくら]が 咲[さ]きます。',
				it: 'Quando arriva la primavera, sbocciano i ciliegi.',
				en: 'When spring comes, the cherry trees bloom.',
				nota: 'と: conseguenza naturale e sempre vera. Nessuna volontà o comando nella principale.'
			},
			{
				jp: '駅[えき]に 着[つ]いたら、電話[でんわ]して ください。',
				it: 'Quando arrivi alla stazione, chiamami.',
				en: 'When you get to the station, call me.',
				nota: 'たら + richiesta: perfetto. Con と qui sarebbe sbagliato (と non regge comandi).'
			},
			{
				jp: '安[やす]ければ、買[か]います。',
				it: 'Se è economico, lo compro.',
				en: 'If it’s cheap, I’ll buy it.',
				nota: 'ば: condizione ipotetica generale. Con gli aggettivi in い: 安い→安ければ.'
			},
			{
				jp: '日本[にほん]へ 行[い]くなら、京都[きょうと]が いいですよ。',
				it: 'Se (dici che) vai in Giappone, Kyoto è un’ottima scelta.',
				en: 'If you’re going to Japan, Kyoto is a good choice.',
				nota: 'なら: raccoglie ciò che l’altro ha appena detto e dà un consiglio. Forma piana + なら.'
			},
			{
				jp: 'この ボタン[ぼたん]を 押[お]すと、切符[きっぷ]が 出[で]ます。',
				it: 'Se premi questo bottone, esce il biglietto.',
				en: 'If you press this button, the ticket comes out.',
				nota: 'と per meccanismi/istruzioni automatiche: causa→effetto immancabile.'
			},
			{
				jp: 'お金[かね]が あったら、旅行[りょこう]に 行[い]きたいです。',
				it: 'Se avessi soldi, vorrei andare in viaggio.',
				en: 'If I had money, I’d like to travel.',
				nota: 'たら + desiderio/volontà (〜たい): naturale. と qui non va (esprime volontà).'
			}
		],
		quiz: [
			{
				prompt: '時間[じかん]が ＿＿、映画[えいが]を 見[み]に 行[い]きましょう。',
				traduzione: 'Se c’è tempo, andiamo a vedere un film.',
				choices: ['あったら', 'あると', 'あれば いい', 'ある なら'],
				correct: 0,
				perche_giusta: 'たら regge una proposta/volontà nella principale (〜ましょう): «se c’è tempo, andiamo».',
				perche_sbagliate: [
					'あると: と non ammette proposte/comandi nella principale.',
					'あれば いい cambia senso in «basterebbe ci fosse tempo», non introduce la proposta.',
					'ある なら presuppone che l’altro l’abbia detto; qui è una condizione neutra, non una ripresa.'
				]
			},
			{
				prompt: '「レポート[れぽーと]、どう しよう…」「難[むずか]しい ＿＿、先生[せんせい]に 聞[き]いて みたら？」',
				traduzione: '«La relazione, come faccio…» «Se è difficile, perché non provi a chiedere al professore?»',
				choices: ['なら', 'と', 'ば', 'たら'],
				correct: 0,
				perche_giusta: 'なら riprende ciò che l’altro ha appena detto («è difficile?») per dare un consiglio.',
				perche_sbagliate: [
					'と darebbe una conseguenza automatica, non un consiglio su ciò che è stato detto.',
					'ば suonerebbe come regola generale, non risposta al problema appena posto.',
					'たら è possibile ma perde la sfumatura «dato che dici che…» tipica di なら qui.'
				]
			},
			{
				prompt: '「いい 辞書[じしょ]が ほしいんです。」「辞書[じしょ]＿＿、駅前[えきまえ]の 店[みせ]が 安[やす]いですよ。」',
				traduzione: '«Vorrei un buon dizionario.» «Per quanto riguarda i dizionari, il negozio davanti alla stazione è economico.»',
				choices: ['なら', 'だと', 'たら', 'ば'],
				correct: 0,
				perche_giusta: 'なら si attacca direttamente al nome e riprende il tema appena introdotto (i dizionari) per dare un consiglio.',
				perche_sbagliate: [
					'だと esprime una constatazione/condizione generale, non il consiglio sul tema appena posto.',
					'たら va sul verbo o su だった (辞書だったら), non sul nome nudo 辞書.',
					'ば richiede であれば/なら: non si attacca al nome nudo 辞書.'
				]
			}
		],
		grammatica: [{ label: 'Forme composte (condizionali)', href: 'forme-composte' }],
		drill: { label: '🔀 Gioco: condizionali と/ば/たら/なら', href: 'esame/gioco/joken' }
	},

	keigo: {
		id: 'keigo',
		spiegazione:
			'Due registri opposti. 尊敬語 eleva l’ALTRO (お＋連用形＋になる, o forme speciali: いらっしゃる, 召し上がる, ご覧になる, おっしゃる). 謙譲語 abbassa ME (お＋連用形＋する, o 伺う, 申す, いたす, 拝見する). Errore classico d’esame: usare 尊敬 per sé o 謙譲 per il superiore. Altro errore: il doppio keigo ipercorretto (×お召し上がりになる).',
		esempi: [
			{
				jp: '社長[しゃちょう]は もう 帰[かえ]られました。',
				it: 'Il presidente è già tornato a casa.',
				en: 'The president has already gone home.',
				nota: '尊敬語 con 〜られる: eleva l’azione del superiore.'
			},
			{
				jp: '先生[せんせい]は 何[なに]を 召[め]し上[あ]がりますか。',
				it: 'Cosa prende (mangia/beve) il maestro?',
				en: 'What will you have, sensei?',
				nota: '召し上がる = forma speciale onorifica di 食べる/飲む (尊敬語). Verso l’altro.'
			},
			{
				jp: '明日[あした] 三時[さんじ]に 伺[うかが]います。',
				it: 'Verrò/le farò visita domani alle tre.',
				en: 'I will visit you at three tomorrow.',
				nota: '伺う = 謙譲語 di 行く/来る/聞く: abbasso me stesso verso l’interlocutore.'
			},
			{
				jp: '資料[しりょう]は 私[わたし]が お持[も]ちします。',
				it: 'I documenti li porto io.',
				en: 'I’ll carry the documents.',
				nota: 'お＋連用形＋する = 謙譲語 standard: la mia azione a beneficio dell’altro.'
			},
			{
				jp: '受付[うけつけ]で お名前[なまえ]を お書[か]きください。',
				it: 'Scriva il suo nome alla reception.',
				en: 'Please write your name at the reception.',
				nota: 'お＋連用形＋ください: richiesta rispettosa (尊敬語). Più cortese di 〜てください.'
			},
			{
				jp: '写真[しゃしん]を 拝見[はいけん]しました。',
				it: 'Ho visto (guardato) le foto.',
				en: 'I saw the photos.',
				nota: '拝見する = 謙譲語 di 見る: abbasso la mia azione del vedere.'
			}
		],
		quiz: [
			{
				prompt: 'お客[きゃく]さま、こちらで 少々[しょうしょう] ＿＿ ください。',
				traduzione: 'Gentile cliente, attenda un momento qui, prego.',
				choices: ['お待[ま]ち', '待って いて', 'お待ちに なって', '待たれて'],
				correct: 0,
				perche_giusta: 'お＋連用形＋ください è la richiesta onorifica standard: お待ちください.',
				perche_sbagliate: [
					'待って いて è piano/informale, inadatto a un cliente.',
					'お待ちに なって + ください mescola due schemi: ridondante e innaturale.',
					'待たれて (passivo/尊敬) qui non forma una richiesta corretta.'
				]
			},
			{
				prompt: '（自分[じぶん]の こと）明日[あした]、御社[おんしゃ]に ＿＿。',
				traduzione: '(di sé) Domani verrò presso la vostra azienda.',
				choices: ['伺[うかが]います', 'いらっしゃいます', 'おいでに なります', '来[こ]られます'],
				correct: 0,
				perche_giusta: 'Parlo di ME che vado dall’altro → 謙譲語 伺う.',
				perche_sbagliate: [
					'いらっしゃいます è 尊敬語: si usa per l’altro, non per sé.',
					'おいでに なります è 尊敬語: di nuovo per l’altro.',
					'来られます è 尊敬語 (o potenziale): non per la propria azione umile.'
				]
			},
			{
				prompt: '先生[せんせい]は この 本[ほん]を もう ＿＿ か。',
				traduzione: 'Professore, ha già letto questo libro?',
				choices: ['お読[よ]みに なりました', '拝読[はいどく]しました', 'お読みしました', '読んで あげました'],
				correct: 0,
				perche_giusta: 'Chiedo dell’azione del maestro → 尊敬語 お読みになりました.',
				perche_sbagliate: [
					'拝読しました è 謙譲語 (per sé): non per l’azione del maestro.',
					'お読みしました è 謙譲語 (お＋する): abbassa, quindi per sé.',
					'読んで あげました implica fargli un favore: scortese verso un superiore.'
				]
			}
		],
		grammatica: [{ label: 'Forme composte', href: 'forme-composte' }],
		drill: { label: '🙇 Keigo', href: 'keigo' }
	},

	'shieki-ukemi': {
		id: 'shieki-ukemi',
		spiegazione:
			'受身 (passivo, 〜(ら)れる): l’agente si marca con に; c’è anche il «passivo di sofferenza» (subire un fastidio). 使役 (causativo, 〜(さ)せる): far fare o lasciar fare — con verbi intransitivi la persona prende を, con verbi transitivi prende に. 使役受身 (〜(さ)せられる): «essere costretti a». Attenzione a non confondere 〜られる potenziale e passivo.',
		esempi: [
			{
				jp: '弟[おとうと]に ケーキ[けーき]を 食[た]べられました。',
				it: 'Mio fratello mi ha mangiato la torta (con mio disappunto).',
				en: 'My brother ate my cake (on me).',
				nota: 'Passivo di sofferenza: subisco un fastidio; l’agente è に.'
			},
			{
				jp: 'この お寺[てら]は 千年[せんねん]前[まえ]に 建[た]てられました。',
				it: 'Questo tempio fu costruito mille anni fa.',
				en: 'This temple was built a thousand years ago.',
				nota: 'Passivo neutro (fatti, storia): l’agente spesso non si nomina.'
			},
			{
				jp: '先生[せんせい]は 学生[がくせい]に 作文[さくぶん]を 書[か]かせました。',
				it: 'Il maestro ha fatto scrivere un tema agli studenti.',
				en: 'The teacher made the students write an essay.',
				nota: '使役 con verbo transitivo (書く): la persona costretta prende に.'
			},
			{
				jp: '母[はは]は 子供[こども]を 公園[こうえん]で 遊[あそ]ばせました。',
				it: 'La mamma ha lasciato giocare i bambini al parco.',
				en: 'The mother let the children play in the park.',
				nota: '使役 con verbo intransitivo (遊ぶ): la persona prende を.'
			},
			{
				jp: '私[わたし]は 部長[ぶちょう]に 残業[ざんぎょう]を させられました。',
				it: 'Sono stato costretto a fare gli straordinari dal capo.',
				en: 'I was made to work overtime by my boss.',
				nota: '使役受身 させられる: costrizione subìta; l’agente (chi costringe) è に.'
			},
			{
				jp: 'この 漢字[かんじ]は 覚[おぼ]えにくいので、なかなか 覚[おぼ]えられません。',
				it: 'Questo kanji è difficile da ricordare, non riesco proprio a memorizzarlo.',
				en: 'This kanji is hard to remember; I just can’t memorize it.',
				nota: 'Qui 覚えられません è potenziale («non riesco»), non passivo: attento all’ambiguità di 〜られる.'
			}
		],
		quiz: [
			{
				prompt: '子供[こども]の とき、母[はは]に 毎日[まいにち] 野菜[やさい]を ＿＿。',
				traduzione: 'Da bambino, mia madre mi faceva mangiare le verdure ogni giorno.',
				choices: ['食[た]べさせられました', '食べられました', '食べさせました', '食べさせて くれました'],
				correct: 0,
				perche_giusta: '«Ero costretto a mangiare» = 使役受身 食べさせられる.',
				perche_sbagliate: [
					'食べられました è passivo semplice / potenziale: non esprime la costrizione.',
					'食べさせました è causativo (IO faccio mangiare qualcuno): soggetto sbagliato.',
					'食べさせて くれました implica un favore ricevuto, non una costrizione subìta.'
				]
			},
			{
				prompt: '昨日[きのう]、電車[でんしゃ]で 足[あし]を ＿＿、痛[いた]かったです。',
				traduzione: 'Ieri in treno mi hanno pestato un piede e mi ha fatto male.',
				choices: ['踏[ふ]まれて', '踏ませて', '踏んで', '踏まれさせて'],
				correct: 0,
				perche_giusta: 'Passivo di sofferenza: «mi hanno pestato il piede» → 踏まれる.',
				perche_sbagliate: [
					'踏ませて è causativo: «far pestare», soggetto sbagliato.',
					'踏んで è la て forma piana: «pestando», nessun senso di subire.',
					'踏まれさせて è una combinazione malformata.'
				]
			},
			{
				prompt: '先生[せんせい]は 生徒[せいと]＿＿ 教室[きょうしつ]を 掃除[そうじ]させました。',
				traduzione: 'Il professore ha fatto pulire l’aula agli studenti.',
				choices: ['に', 'を', 'が', 'へ'],
				correct: 0,
				perche_giusta: 'Causativo di un verbo transitivo (掃除する): la persona fatta agire prende に.',
				perche_sbagliate: [
					'を marca già l’oggetto (教室を); con transitivo la persona non può essere anche を.',
					'が non marca la persona costretta nel causativo.',
					'へ indica direzione, non la persona che compie l’azione.'
				]
			}
		],
		grammatica: [{ label: 'Forme composte (passiva/causativa)', href: 'forme-composte' }],
		drill: { label: '🧩 Forme composte', href: 'forme-composte' }
	},

	youtai: {
		id: 'youtai',
		spiegazione:
			'Apparenza e sentito dire. 〜そう (apparenza, si attacca alla RADICE: 降りそう «sta per piovere / sembra sul punto») è diverso da 〜そうだ hearsay (si attacca alla forma PIANA: 降るそうだ «ho sentito che pioverà»). 〜ようだ: inferenza da evidenza mia diretta. 〜らしい: da voci/informazioni altrui, o «tipico di». 〜みたい: come ようだ ma colloquiale. Irregolari di そう apparenza: いい→よさそう, ない→なさそう.',
		esempi: [
			{
				jp: '空[そら]が 暗[くら]いですね。雨[あめ]が 降[ふ]りそうです。',
				it: 'Il cielo è scuro. Sembra che stia per piovere.',
				en: 'The sky is dark. It looks like it’s about to rain.',
				nota: '〜そう apparenza: radice 降り + そう. Giudizio a vista.'
			},
			{
				jp: '天気予報[てんきよほう]に よると、明日[あした]は 雨[あめ]が 降[ふ]るそうです。',
				it: 'Secondo le previsioni, domani pioverà.',
				en: 'According to the forecast, it will rain tomorrow.',
				nota: '〜そうだ hearsay: forma piana 降る + そうだ. Riporto un’informazione.'
			},
			{
				jp: 'この ケーキ[けーき]、おいしそう!',
				it: 'Questa torta sembra buona!',
				en: 'This cake looks delicious!',
				nota: 'Aggettivo in い: おいしい→おいし + そう (apparenza a vista).'
			},
			{
				jp: '誰[だれ]も いない ようです。電気[でんき]が 消[き]えて います。',
				it: 'Sembra non ci sia nessuno. Le luci sono spente.',
				en: 'It seems no one is here. The lights are off.',
				nota: '〜ようだ: inferenza da un indizio che vedo io direttamente.'
			},
			{
				jp: '田中[たなか]さんは 来週[らいしゅう] 引[ひ]っ越[こ]すらしいです。',
				it: 'A quanto pare Tanaka trasloca la settimana prossima.',
				en: 'Apparently Tanaka is moving next week.',
				nota: '〜らしい: informazione che ho sentito da altri (non certezza mia).'
			},
			{
				jp: 'この 料理[りょうり]は あまり 辛[から]くなさそうです。',
				it: 'Questo piatto non sembra molto piccante.',
				en: 'This dish doesn’t look very spicy.',
				nota: 'Negativo di そう apparenza: 辛くない→辛くなさそう (irregolare con なさ).'
			}
		],
		quiz: [
			{
				prompt: 'ニュース[にゅーす]に よると、来年[らいねん] 電車[でんしゃ]の 料金[りょうきん]が 上[あ]がる ＿＿。',
				traduzione: 'Secondo il notiziario, l’anno prossimo le tariffe dei treni aumenteranno (pare).',
				choices: ['そうです', 'そうな', 'ようです', 'ように'],
				correct: 0,
				perche_giusta: 'Riporto una notizia (ニュースによると) → 〜そうだ hearsay, attaccato alla piana 上がる.',
				perche_sbagliate: [
					'そうな è la forma attributiva dell’apparenza; qui serve l’hearsay finale.',
					'ようです indicherebbe un’inferenza mia, non un riporto di notizia.',
					'ように è congiuntivo/finale «affinché», fuori contesto.'
				]
			},
			{
				prompt: 'この 靴[くつ]、ちょっと 高[たか]い けど、＿＿ ですね。',
				traduzione: 'Queste scarpe sono un po’ care, ma sembrano buone, vero?',
				choices: ['よさそう', 'いいそう', 'よいらしい', 'いいよう'],
				correct: 0,
				perche_giusta: 'Apparenza da いい: irregolare いい→よさそう.',
				perche_sbagliate: [
					'いいそう non è la forma corretta di apparenza di いい.',
					'よいらしい sposta il senso a «pare (sentito dire)», non a giudizio a vista.',
					'いいよう è malformato in questa posizione.'
				]
			},
			{
				prompt: '（窓[まど]の 外[そと]を 見[み]て）道[みち]が ぬれて いる。夜[よる]の 間[あいだ]に 雨[あめ]が 降[ふ]った ＿＿。',
				traduzione: '(guardando fuori) La strada è bagnata. Dev’essere piovuto durante la notte.',
				choices: ['ようだ', 'そうだ（様態）', 'らしい と 言[い]った', 'そう'],
				correct: 0,
				perche_giusta: 'Deduco da un indizio che vedo io (strada bagnata) → 〜ようだ.',
				perche_sbagliate: [
					'そうだ様態 (apparenza) si attacca alla radice e vale «sta per», non «a quanto pare è successo».',
					'らしいと言った cambia struttura e attribuisce a un discorso altrui.',
					'そう da solo (apparenza) non regge un evento passato dedotto.'
				]
			}
		],
		grammatica: [{ label: 'Certezza e supposizione', href: 'certezza' }],
		drill: { label: '🎲 Certezza (そう/よう/らしい)', href: 'certezza' }
	},

	setsuzoku: {
		id: 'setsuzoku',
		spiegazione:
			'Connettivi e avverbi tengono insieme il testo e spesso sono la chiave delle domande di lettura. Causa: だから/それで. Contrasto: しかし/でも/ところが. Aggiunta: それに/しかも. Riformulazione: つまり. Attento agli avverbi che vogliono il negativo: あまり〜ない, ぜんぜん〜ない, なかなか〜ない; e a もう (già/ormai) vs まだ (ancora).',
		esempi: [
			{
				jp: '雨[あめ]が 降[ふ]って いた。それで、試合[しあい]は 中止[ちゅうし]に なった。',
				it: 'Pioveva. Per questo la partita fu annullata.',
				en: 'It was raining. That’s why the match was called off.',
				nota: 'それで introduce la conseguenza di ciò che precede.'
			},
			{
				jp: 'たくさん 勉強[べんきょう]した。しかし、点[てん]が 悪[わる]かった。',
				it: 'Ho studiato molto. Tuttavia il voto è stato basso.',
				en: 'I studied a lot. However, my grade was bad.',
				nota: 'しかし segnala il contrasto: nelle letture spesso «ribalta» ed è la chiave della domanda.'
			},
			{
				jp: 'この 店[みせ]は 安[やす]い。しかも、味[あじ]も いい。',
				it: 'Questo locale è economico. Per giunta, è anche buono.',
				en: 'This place is cheap. What’s more, it also tastes good.',
				nota: 'しかも aggiunge un elemento nello stesso senso (rafforza).'
			},
			{
				jp: 'この 問題[もんだい]は あまり 難[むずか]しく ありません。',
				it: 'Questo problema non è molto difficile.',
				en: 'This problem isn’t very hard.',
				nota: 'あまり richiede il negativo: あまり〜ない = «non molto».'
			},
			{
				jp: 'もう 昼[ひる]ご飯[はん]を 食[た]べましたか。—— いいえ、まだ です。',
				it: 'Hai già pranzato? —— No, non ancora.',
				en: 'Have you eaten lunch yet? —— No, not yet.',
				nota: 'もう «già» in domanda; risposta negativa con まだ «non ancora».'
			},
			{
				jp: '彼[かれ]は 医者[いしゃ]だ。つまり、病気[びょうき]に 詳[くわ]しい。',
				it: 'Lui è medico. In altre parole, se ne intende di malattie.',
				en: 'He’s a doctor. In other words, he knows about illnesses.',
				nota: 'つまり riformula/chiarisce ciò che precede.'
			}
		],
		quiz: [
			{
				prompt: '一生懸命[いっしょうけんめい] 練習[れんしゅう]した。＿＿、優勝[ゆうしょう]できなかった。',
				traduzione: 'Mi sono allenato con tutte le forze. Ciononostante, non sono riuscito a vincere.',
				choices: ['それでも', 'だから', 'それで', 'つまり'],
				correct: 0,
				perche_giusta: 'C’è un contrasto (mi sono impegnato ma non ho vinto) → それでも «ciononostante».',
				perche_sbagliate: [
					'だから introduce una conseguenza logica, non un contrasto.',
					'それで introduce l’effetto naturale, qui invece l’esito è inatteso.',
					'つまり riformula, non oppone.'
				]
			},
			{
				prompt: '今朝[けさ]は 忙[いそが]しくて、＿＿ 朝[あさ]ご飯[はん]を 食[た]べる 時間[じかん]が なかった。',
				traduzione: 'Stamattina ero occupato e non ho avuto nemmeno il tempo di fare colazione.',
				choices: ['ぜんぜん', 'とても', 'もう', 'きっと'],
				correct: 0,
				perche_giusta: 'ぜんぜん + negativo = «per niente»: si accorda con なかった.',
				perche_sbagliate: [
					'とても non regge naturalmente il negativo in questo senso.',
					'もう «già/ormai» non c’entra con l’assenza di tempo.',
					'きっと «di sicuro» esprime supposizione, non quantità nulla.'
				]
			},
			{
				prompt: '駅[えき]から 遠[とお]い。＿＿、家賃[やちん]も 高[たか]い。この 部屋[へや]は やめよう。',
				traduzione: 'È lontano dalla stazione. Per di più, l’affitto è alto. Lasciamo perdere questa stanza.',
				choices: ['それに', 'しかし', 'だから', 'でも'],
				correct: 0,
				perche_giusta: 'それに aggiunge un secondo difetto nello stesso senso (lontano E caro).',
				perche_sbagliate: [
					'しかし introdurrebbe un contrasto, ma qui i due punti vanno nella stessa direzione.',
					'だから darebbe la conseguenza, non un secondo motivo.',
					'でも segnala opposizione, fuori posto tra due difetti concordi.'
				]
			}
		],
		grammatica: [{ label: 'Avverbi', href: 'avverbi' }, { label: '🔗 Connettivi', href: 'connettivi' }],
		drill: { label: '🎚️ Avverbi', href: 'avverbi' }
	},

	joshi: {
		id: 'joshi',
		spiegazione:
			'Le particelle piccole fanno grandi differenze. に: tempo puntuale, meta, destinatario, esistenza (ある/いる). で: luogo dell’azione, mezzo, causa. を: oggetto diretto e attraversamento (公園を散歩する). へ: direzione. と: con/citazione. は vs が: は è il tema noto, が introduce il soggetto nuovo o lo mette a fuoco.',
		esempi: [
			{
				jp: '図書館[としょかん]で 本[ほん]を 読[よ]みます。',
				it: 'Leggo un libro in biblioteca.',
				en: 'I read a book at the library.',
				nota: 'で = luogo in cui si svolge un’azione.'
			},
			{
				jp: '机[つくえ]の 上[うえ]に 猫[ねこ]が います。',
				it: 'Sul tavolo c’è un gatto.',
				en: 'There’s a cat on the desk.',
				nota: 'に = luogo di esistenza con いる/ある (non で).'
			},
			{
				jp: '毎朝[まいあさ] 七時[しちじ]に 起[お]きます。',
				it: 'Mi alzo alle sette ogni mattina.',
				en: 'I get up at seven every morning.',
				nota: 'に con orari puntuali. Con 毎朝 (senza numero) NON si usa に.'
			},
			{
				jp: '公園[こうえん]を 散歩[さんぽ]します。',
				it: 'Passeggio per il parco.',
				en: 'I take a walk through the park.',
				nota: 'を di attraversamento: si percorre uno spazio (散歩する, 歩く, 通る).'
			},
			{
				jp: 'バス[ばす]で 学校[がっこう]へ 行[い]きます。',
				it: 'Vado a scuola in autobus.',
				en: 'I go to school by bus.',
				nota: 'で = mezzo; へ (o に) = direzione/meta.'
			},
			{
				jp: '部屋[へや]に 誰[だれ]が いますか。—— 弟[おとうと]が います。',
				it: 'Chi c’è nella stanza? —— C’è mio fratello.',
				en: 'Who is in the room? —— My brother is.',
				nota: 'が introduce/mette a fuoco il soggetto nuovo (risposta a «chi?»).'
			}
		],
		quiz: [
			{
				prompt: '来週[らいしゅう] 友[とも]だち＿＿ 京都[きょうと]へ 行[い]きます。',
				traduzione: 'La prossima settimana vado a Kyoto con un amico.',
				choices: ['と', 'に', 'を', 'で'],
				correct: 0,
				perche_giusta: 'と = «insieme a»: 友だちと行く.',
				perche_sbagliate: [
					'に qui darebbe destinatario/meta, non compagnia.',
					'を marca l’oggetto, non la persona con cui si va.',
					'で indicherebbe mezzo o luogo, non compagnia.'
				]
			},
			{
				prompt: 'コンビニ[こんびに]＿＿ お弁当[べんとう]を 買[か]いました。',
				traduzione: 'Ho comprato un bento al konbini.',
				choices: ['で', 'に', 'を', 'へ'],
				correct: 0,
				perche_giusta: 'で = luogo in cui avviene l’azione di comprare.',
				perche_sbagliate: [
					'に darebbe esistenza/meta, non il luogo di un’azione.',
					'を marca già l’oggetto (お弁当を).',
					'へ indica direzione del moto, non il luogo dell’azione.'
				]
			},
			{
				prompt: '「机[つくえ]の 上[うえ]＿＿ 何[なに]が ありますか。」',
				traduzione: '«Che cosa c’è sul tavolo?»',
				choices: ['に', 'で', 'を', 'と'],
				correct: 0,
				perche_giusta: 'に = luogo di esistenza con ある.',
				perche_sbagliate: [
					'で si userebbe per un’azione, non per «esserci».',
					'を marca un oggetto, non il luogo dell’esistenza.',
					'と significa «con», fuori contesto.'
				]
			}
		],
		grammatica: [{ label: 'Guida alle particelle', href: 'particelle' }],
		drill: { label: '🪝 Particelle', href: 'particelle' }
	},

	'fukushi-goi': {
		id: 'fukushi-goi',
		spiegazione:
			'Il lessico N4 si gioca sulle collocazioni: la parola giusta è quella che sta bene con quel verbo/oggetto, non un sinonimo qualunque. Occhio a coppie vicine (気にする «preoccuparsi attivamente» vs 気になる «venire in mente/incuriosire»), verbi composti (気がつく «accorgersi») e avverbi (だいたい, きっと, たぶん).',
		esempi: [
			{
				jp: '間違[まちが]いに 気[き]が つきました。',
				it: 'Mi sono accorto dell’errore.',
				en: 'I noticed the mistake.',
				nota: '気がつく = «accorgersi». Collocazione fissa con が.'
			},
			{
				jp: '小[ちい]さな ことを あまり 気[き]に しないで ください。',
				it: 'Non preoccuparti troppo delle piccole cose.',
				en: 'Don’t worry too much about small things.',
				nota: '気にする = preoccuparsi attivamente (soggetto volontario).'
			},
			{
				jp: '試験[しけん]の 結果[けっか]が 気[き]に なります。',
				it: 'Il risultato dell’esame mi preoccupa / mi incuriosisce.',
				en: 'I’m concerned/curious about the exam result.',
				nota: '気になる = qualcosa che «mi viene in mente» da sé. Confronta con 気にする.'
			},
			{
				jp: '約束[やくそく]の 時間[じかん]に 間[ま]に 合[あ]いました。',
				it: 'Sono arrivato in tempo per l’appuntamento.',
				en: 'I made it in time for the appointment.',
				nota: '間に合う = «fare in tempo». Espressione idiomatica da sapere a memoria.'
			},
			{
				jp: '彼[かれ]は たぶん 来[こ]ないと 思[おも]います。',
				it: 'Penso che probabilmente non verrà.',
				en: 'I think he probably won’t come.',
				nota: 'たぶん = «probabilmente», spesso con 〜と思う o 〜でしょう.'
			},
			{
				jp: 'この 道[みち]は だいたい 三十分[さんじゅっぷん] かかります。',
				it: 'Questa strada richiede circa trenta minuti.',
				en: 'This route takes about thirty minutes.',
				nota: 'だいたい = «all’incirca» (quantità approssimata).'
			}
		],
		quiz: [
			{
				prompt: 'すみません、その 話[はなし]は ＿＿ 覚[おぼ]えて いません。',
				traduzione: 'Scusi, non ricordo affatto quella storia.',
				choices: ['あまり', 'とても', 'ずっと', 'すっかり'],
				correct: 0,
				perche_giusta: 'あまり + negativo = «non molto»: あまり覚えていません.',
				perche_sbagliate: [
					'とても non si accorda col negativo in questo senso.',
					'ずっと «per tutto il tempo/molto più» non regge «non ricordo».',
					'すっかり «completamente» darebbe il senso opposto con 覚えている.'
				]
			},
			{
				prompt: '急[いそ]げば、まだ 終電[しゅうでん]に ＿＿。',
				traduzione: 'Se ci sbrighiamo, facciamo ancora in tempo per l’ultimo treno.',
				choices: ['間[ま]に 合[あ]う', '間に する', '時間[じかん]が する', '合[あ]わせる'],
				correct: 0,
				perche_giusta: 'La collocazione fissa è 間に合う «fare in tempo».',
				perche_sbagliate: [
					'間にする non è un’espressione esistente.',
					'時間がする non è una collocazione valida.',
					'合わせる «far combaciare/regolare» ha altro senso e reggenza.'
				]
			},
			{
				prompt: '大切[たいせつ]な 書類[しょるい]です。なくさない ように ＿＿ ください。',
				traduzione: 'Sono documenti importanti. Faccia attenzione a non perderli.',
				choices: ['気[き]を つけて', '気に なって', '気が して', '気に して'],
				correct: 0,
				perche_giusta: '気をつける = «fare attenzione»: collocazione con を.',
				perche_sbagliate: [
					'気になって = «essere incuriosito/preoccupato», non «fai attenzione».',
					'気がして = «avere la sensazione che», altro senso.',
					'気にして = «darci peso», non l’avvertimento «attento».'
				]
			}
		],
		grammatica: [
			{ label: 'Comparazioni', href: 'comparazioni' },
			{ label: 'Parafrasi (言い換え)', href: 'iikae' }
		],
		drill: { label: '⚖️ Comparazioni', href: 'comparazioni' }
	},
	gimon: {
		id: 'gimon',
		spiegazione:
			'Gli interrogativi con ど〜 si confondono perché in italiano diventano quasi tutti «come» o «quale». Il trucco è guardare COSA viene dopo e COSA risponde l’altro. どう = «come» da solo, per stati, opinioni e situazioni (〜はどうですか, どうしたんですか): si risponde con un aggettivo o un fatto. どうやって = «in che modo, con che mezzo»: si risponde con il procedimento o il mezzo (バスで, 〜て〜て). どんな + nome = «che tipo di…» (どんな人, どんな映画); どういう + nome è lo stesso ma più «che genere di / che cosa significa» (どういう意味ですか). どの + nome = «quale» tra cose che si vedono o si conoscono. どのぐらい (どのくらい) = «quanto»: tempo, quantità, frequenza (30分, 3回). どうして / なぜ = «perché»: si risponde con 〜から / 〜ので. Regola veloce: dopo どんな / どういう / どの ci vuole un NOME; どう e どうやって stanno da soli davanti al verbo o a です.',
		esempi: [
			{ jp: '日本[にほん]の 生活[せいかつ]は どうですか。— 楽[たの]しいです。', it: 'Com’è la vita in Giappone? — È divertente.', en: 'How is life in Japan? — It’s fun.', nota: 'どう: opinione / stato, risposta con un aggettivo.' },
			{ jp: '駅[えき]まで どうやって 行[い]きますか。— バスで 行[い]きます。', it: 'Come vai alla stazione? — In autobus.', en: 'How do you get to the station? — By bus.', nota: 'どうやって: il mezzo o il procedimento.' },
			{ jp: 'どんな 映画[えいが]が 好[す]きですか。— こわい 映画[えいが]が 好[す]きです。', it: 'Che tipo di film ti piace? — Mi piacciono i film dell’orrore.', en: 'What kind of movies do you like? — I like scary movies.', nota: 'どんな + nome: che tipo di.' },
			{ jp: 'これは どういう 意味[いみ]ですか。', it: 'Che cosa significa questo?', en: 'What does this mean?', nota: 'どういう + nome: «che genere di», tipico con 意味 (significato).' },
			{ jp: 'どの かばんが 田中[たなか]さんのですか。— あの 黒[くろ]いのです。', it: 'Quale borsa è di Tanaka? — Quella nera.', en: 'Which bag is Tanaka’s? — That black one.', nota: 'どの + nome: quale, tra cose davanti a te.' },
			{ jp: '家[いえ]から 会社[かいしゃ]まで どのぐらい かかりますか。— 30分[ぷん]ぐらいです。', it: 'Quanto ci metti da casa all’ufficio? — Circa 30 minuti.', en: 'How long does it take from home to work? — About 30 minutes.', nota: 'どのぐらい: quanto (tempo), risposta con un numero.' },
			{ jp: 'どうして 遅[おく]れたんですか。— 電車[でんしゃ]が 止[と]まったからです。', it: 'Perché sei arrivato tardi? — Perché il treno si è fermato.', en: 'Why were you late? — Because the train stopped.', nota: 'どうして: perché, risposta con 〜から.' }
		],
		quiz: [
			{ prompt: 'A「駅[えき]まで （ ＿ ） 行[い]きますか。」 B「バスで 行[い]きます。」', choices: ['どうやって', 'どういう', 'どのぐらい', 'どの'], correct: 0, perche_giusta: 'La risposta è un mezzo (バスで): どうやって.', perche_sbagliate: ['どういう vuole un nome dopo (どういう人)', 'どのぐらい chiede «quanto», la risposta sarebbe un numero', 'どの vuole un nome dopo (どの電車)'], traduzione: '«Come vai alla stazione?» «In autobus.»' },
			{ prompt: '「この 漢字[かんじ]は （ ＿ ） 意味[いみ]ですか。」「『川[かわ]』という 意味[いみ]です。」', choices: ['どういう', 'どうやって', 'どのぐらい', 'どう'], correct: 0, perche_giusta: 'Davanti a un nome (意味) e per chiedere il significato: どういう意味.', perche_sbagliate: ['どうやって sta davanti a un verbo, non a un nome', 'どのぐらい chiede una quantità', 'どう non si mette davanti a un nome (どう意味 non esiste)'], traduzione: '«Che cosa significa questo kanji?» «Significa “fiume”.»' },
			{ prompt: 'A「家[いえ]から 学校[がっこう]まで （ ＿ ） かかりますか。」 B「30分[ぷん]ぐらいです。」', choices: ['どのぐらい', 'どう', 'どうやって', 'どんな'], correct: 0, perche_giusta: 'Si risponde con un tempo (30分): どのぐらい = quanto.', perche_sbagliate: ['どう chiede com’è, non quanto', 'どうやって chiede il mezzo, non il tempo', 'どんな vuole un nome e chiede il tipo'], traduzione: '«Quanto ci vuole da casa a scuola?» «Circa 30 minuti.»' },
			{ prompt: 'A「日本[にほん]の 生活[せいかつ]は （ ＿ ） ですか。」 B「とても 楽[たの]しいです。」', choices: ['どう', 'どんな', 'どういう', 'どの'], correct: 0, perche_giusta: 'Opinione / stato, e dopo c’è です (non un nome): どう.', perche_sbagliate: ['どんな vuole un nome dopo (どんな生活)', 'どういう vuole un nome dopo', 'どの vuole un nome dopo'], traduzione: '«Com’è la vita in Giappone?» «Molto divertente.»' },
			{ prompt: 'A「山田[やまだ]さんは （ ＿ ） 人[ひと]ですか。」 B「明[あか]るくて やさしい 人[ひと]ですよ。」', choices: ['どんな', 'どう', 'どうやって', 'どのぐらい'], correct: 0, perche_giusta: 'Davanti a un nome (人), chiede il tipo: どんな人.', perche_sbagliate: ['どう non va davanti a un nome', 'どうやって chiede il mezzo', 'どのぐらい chiede una quantità'], traduzione: '«Che tipo di persona è Yamada?» «Allegra e gentile.»' },
			{ prompt: 'A「（ ＿ ） 日本語[にほんご]を 勉強[べんきょう]して いるんですか。」 B「日本[にほん]の アニメが 好[す]きだからです。」', choices: ['どうして', 'どうやって', 'どのぐらい', 'どう'], correct: 0, perche_giusta: 'La risposta ha 〜からです: è un perché → どうして.', perche_sbagliate: ['どうやって chiederebbe il metodo (con un libro, a scuola…)', 'どのぐらい chiederebbe da quanto o quanto spesso', 'どう non chiede il motivo'], traduzione: '«Perché studi giapponese?» «Perché mi piacciono gli anime.»' },
			{ prompt: 'A「（ ＿ ） かばんが リーさんのですか。」 B「あの 黒[くろ]いのです。」', choices: ['どの', 'どう', 'どうして', 'どのぐらい'], correct: 0, perche_giusta: 'Quale tra le borse che si vedono, e dopo c’è un nome: どの.', perche_sbagliate: ['どう non va davanti a un nome', 'どうして chiede il perché', 'どのぐらい chiede una quantità'], traduzione: '«Quale borsa è di Lee?» «Quella nera.»' },
			{ prompt: 'A「週[しゅう]に （ ＿ ） 運動[うんどう]しますか。」 B「3回[かい]ぐらいです。」', choices: ['どのぐらい', 'どうやって', 'どう', 'どの'], correct: 0, perche_giusta: 'Frequenza, risposta con un numero (3回): どのぐらい.', perche_sbagliate: ['どうやって chiede il modo', 'どう chiede com’è', 'どの vuole un nome dopo'], traduzione: '«Quante volte a settimana fai sport?» «Circa 3.»' },
			{ prompt: 'A「この ケーキ、（ ＿ ） 作[つく]ったんですか。」 B「インターネットで 作[つく]り方[かた]を 見[み]て 作[つく]りました。」', choices: ['どうやって', 'どういう', 'どのぐらい', 'どの'], correct: 0, perche_giusta: 'La risposta è il procedimento: どうやって.', perche_sbagliate: ['どういう vuole un nome dopo', 'どのぐらい chiede una quantità', 'どの vuole un nome dopo'], traduzione: '«Come l’hai fatta questa torta?» «Ho guardato la ricetta su internet.»' },
			{ prompt: 'A「顔色[かおいろ]が 悪[わる]いですね。（ ＿ ） んですか。」 B「ちょっと 頭[あたま]が 痛[いた]くて…。」', choices: ['どうした', 'どうやった', 'どういう', 'どのぐらい'], correct: 0, perche_giusta: 'どうしたんですか = «cosa è successo? cos’hai?»: frase fissa da sapere.', perche_sbagliate: ['どうやった chiederebbe come l’hai fatto', 'どういう vuole un nome dopo', 'どのぐらい chiede una quantità'], traduzione: '«Hai una brutta cera. Cos’hai?» «Ho un po’ di mal di testa…»' }
		]
	}
};

export function getTrucco(id: string): Trucco | null {
	return TRUCCHI[id] ?? null;
}
