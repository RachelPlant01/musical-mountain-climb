/* =====================================================================
   Musical Mountain Climb — language switch (English / Gàidhlig)
   The app is written in English. When Gàidhlig is chosen, the English on the
   screen is swapped for the Gaelic below as each page appears. Anything not
   translated yet simply stays in English, so nothing ever breaks.

   FIRST BATCH (DRAFT – to be checked by a fluent Gaelic speaker):
   menus, footer, welcome page, instrument choice, the mountain map,
   the four Level 1 camps, the camp pages and the Level 1 checkpoint.

   Decisions for the Gaelic checker (easy to change in one place):
   • Note-value names (crotchet, minim, semibreve…) are left in English.
   • "Level" = Ìre, ABRSM "Grade" = Grèid, "Trailblazer" = Ceannard-slighe.
   • The English stave rhymes (Every Good Boy…, FACE) are left in English.
   • Curriculum lines (📘 N3 literacy…) are left in English.
   ===================================================================== */
const I18N = (() => {
  const KEY = 'mmc-lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) === 'gd' ? 'gd' : 'en'; } catch (e) { /* private mode */ }
  const norm = s => String(s).replace(/\s+/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();

  /* ---------- whole pieces of plain text ---------- */
  const TEXT = {
    // menus, header, footer
    'Mountain': 'Beinn', 'My climber': 'Mo streapadair', 'Kit bag': 'Baga-uidheim', 'Logbook': 'Leabhar-latha',
    'Show me how': 'Seall dhomh ciamar',
    'Settings': 'Roghainnean', 'Sign in': 'Clàraich a-steach', 'Class': 'Clas',
    'Your coins – spend them on your climber': 'Na buinn agad – caith iad air an streapadair agad',
    'Every great musician starts at Base Camp – keep climbing! ·': 'Bidh gach deagh neach-ciùil a’ tòiseachadh aig a’ Bhun-champa – cùm a’ streap! ·',
    'ⓘ About this app': 'ⓘ Mun aplacaid seo',
    'The Musical Mountain Climb': 'Streap na Beinne Ciùil',
    // levels
    'Base Camp': 'Bun-champa', 'Forest Path': 'Slighe na Coille', 'Ridge Trail': 'Slighe an Droma', 'The Summit': 'Am Mullach',
    'Months 1–6': 'Mìosan 1–6', 'Months 6–12': 'Mìosan 6–12', 'Year 2': 'Bliadhna 2', 'Year 3+ (Nat 5)': 'Bliadhna 3+ (Nàis. 5)',
    'Backpack': 'Màileid-droma', 'Compass': 'Combaist', 'Climbing rope': 'Ròp streap', 'Summit flag': 'Bratach a’ mhullaich',
    'Ready to Go': 'Deiseil airson falbh', 'Finding the Way': 'A’ lorg na slighe', 'Building Skill': 'A’ togail sgil', 'Peak Performer': 'Sàr-chluicheadair',
    'Ready to Go – checkpoint': 'Deiseil airson falbh – puing-sgrùdaidh', 'Level gear': 'Uidheam na h-ìre',
    // welcome page
    'Welcome to The Musical Mountain Climb': 'Fàilte gu Streap na Beinne Ciùil',
    'Learn to read, hear and play music – one camp at a time.': 'Ionnsaich ceòl a leughadh, a chluinntinn agus a chluich – aon champa aig an aon àm.',
    'The Musical Mountain Climb gives your child’s practice structure and motivation, with clear steps to follow and rewards to work towards – turning daily practice into an adventure.':
      'Bheir Streap na Beinne Ciùil structar agus brosnachadh do chleachdadh-ciùil do phàiste, le ceumannan soilleir rin leantainn agus duaisean rin cosnadh – a’ dèanamh dànachd de chleachdadh làitheil.',
    '🧗 Start climbing →': '🧗 Tòisich a’ streap →', '🏔️ Back to the mountain →': '🏔️ Air ais dhan bheinn →',
    'What’s inside': 'Na tha na broinn',
    'Theory camps': 'Campaichean teòiridh', 'Listening camps': 'Campaichean èisteachd', 'Play': 'Cluich', 'Rhythm Master': 'Maighstir Ruitheim',
    'Composer’s Camp': 'Campa an Sgrìobhadair-chiùil', 'Off-road side trails': 'Frith-shlighean far an rathaid',
    'Note names, rhythms, time signatures and music signs – a little at a time.': 'Ainmean nòtaichean, ruitheaman, comharran-tìde agus comharran-ciùil – beagan aig an aon àm.',
    'Train your ears: high or low, loud or quiet, copy the tune you hear.': 'Trèanaig do chluasan: àrd no ìosal, làidir no sàmhach, cluich air ais am fonn a chluinneas tu.',
    'Your own book of exercises, popular tunes and duets – with a band to play along with.': 'An leabhar eacarsaichean agad fhèin, fuinn mhòr-chòrdte agus duets – le còmhlan airson cluich còmhla ris.',
    'Clap, count and play the rhythms for each level.': 'Buail do bhasan, cunnt agus cluich na ruitheaman airson gach ìre.',
    'Compose your own music, hear it played back and print it out.': 'Sgrìobh do cheòl fhèin, cluinn e ga chluich air ais agus clò-bhuail e.',
    'Special extra challenges – master them to earn even more coins.': 'Dùbhlain shònraichte a bharrachd – coilean iad airson barrachd bhonn fhathast a chosnadh.',
    'How the climb works': 'Mar a tha an streap ag obair',
    'For brass, woodwind and percussion': 'Airson innealan umha, gaoithe agus bualaidh',
    '👪 For parents': '👪 Do phàrantan',
    'Little and often': 'Beagan is gu tric', 'About 10 minutes a day is better than one long practice a week.': 'Tha mu 10 mionaidean gach latha nas fheàrr na aon chleachdadh fada san t-seachdain.',
    'Tick the Logbook': 'Cuir comharra san Leabhar-latha',
    'Be the audience': 'Bi nad luchd-èisteachd', 'Ask them to play you a tune from their book, or a duet with the band.': 'Iarr orra fonn às an leabhar aca a chluich dhut, no duet leis a’ chòmhlan.',
    'Safe and private': 'Sàbhailte agus prìobhaideach',
    'No adverts and nothing to buy. Your child’s name stays on this device. The microphone is only used when your child presses a button, and recordings are never uploaded.':
      'Gun sanasan agus gun dad ri cheannach. Fuirichidh ainm do phàiste air an inneal seo. Cha tèid am micreofon a chleachdadh ach nuair a bhriogas do phàiste air putan, agus cha tèid clàraidhean a chur suas air an eadar-lìon idir.',
    'Works on a phone, tablet or computer. Progress saves on this device.': 'Ag obair air fòn, tablaid no coimpiutair. Thèid an t-adhartas a shàbhaladh air an inneal seo.',
    'Works on a phone, tablet or computer. Progress saves on this device, or online with a climber code from your teacher.': 'Ag obair air fòn, tablaid no coimpiutair. Thèid an t-adhartas a shàbhaladh air an inneal seo, no air loidhne le còd streapadair bhon tidsear agad.',
    '🖨️ Print a leaflet': '🖨️ Clò-bhuail bileag',
    // instruments
    'Flute': 'Flùt', 'Clarinet': 'Clarinaid', 'Saxophone': 'Sacsafon', 'Trumpet': 'Trombaid', 'Horn': 'Còrn', 'Trombone': 'Trombòn', 'Tuba': 'Tuba',
    'Drum kit': 'Seata dhrumaichean', 'Tuned percussion': 'Bualadh le gleus', 'Timpani': 'Timpani',
    'Every climber needs their instrument. Which one do you play?': 'Feumaidh gach streapadair an t-inneal-ciùil aca. Dè am fear a chluicheas tu?',
    '🚩 You have reached the summit – Peak Performer! Keep practising any camp to stay sharp.': '🚩 Ràinig thu am mullach – Sàr-chluicheadair! Cùm a’ cleachdadh campa sam bith airson fuireach geur.',
    '🎒 Start here: choose your instrument →': '🎒 Tòisich an seo: tagh an t-inneal-ciùil agad →',
    '🎒 Your first piece of equipment: your instrument': '🎒 A’ chiad phìos uidheim agad: an t-inneal-ciùil agad',
    'It’s free, your climber carries it up the mountain, and you can change it any time in 🧗 My climber.': 'Tha e an-asgaidh, giùlainidh an streapadair agad e suas a’ bheinn, agus faodaidh tu atharrachadh uair sam bith ann an 🧗 Mo streapadair.',
    // map
    'What’s next?': 'Dè an ath rud?', 'Tap a heading to open it.': 'Tagh ceann-sgrìobhaidh gus fhosgladh.',
    '🎺 Play': '🎺 Cluich', '♪ Theory': '♪ Teòiridh', '👂 Listening': '👂 Èisteachd', '🎼 Composition': '🎼 Sgrìobhadh-ciùil',
    '🏁 Show what you know': '🏁 Seall na tha agad', '🌲 Side trails': '🌲 Frith-shlighean', '👉 Next': '👉 An ath rud',
    'Theory': 'Teòiridh', 'Listening': 'Èisteachd', 'Mixed': 'Measgaichte', 'Rhythm': 'Ruitheam', 'Tunes': 'Fuinn', 'Compose': 'Sgrìobh',
    'Teacher': 'Tidsear', 'Test': 'Deuchainn', 'Together': 'Còmhla', 'Practical': 'Practaigeach',
    'Popular tunes you should know': 'Fuinn mhòr-chòrdte a bu chòir dhut aithneachadh', 'Duets': 'Duets',
    'Your teacher ticks these': 'Cuiridh an tidsear agad comharra riutha seo',
    'Optional practice for ABRSM theory exams. These don’t affect your checkpoint or Trailblazer prize.': 'Cleachdadh roghainneil airson deuchainnean teòiridh ABRSM. Chan eil iad a’ toirt buaidh air a’ phuing-sgrùdaidh no air duais a’ Cheannaird-slighe.',
    'Climb the mountain, one camp at a time!': 'Streap a’ bheinn, aon champa aig an aon àm!',
    // Level 1 camps and trails
    'Notes, rests, bars & time': 'Nòtaichean, fois, bàraichean & tìde',
    'How long notes and rests last, single and double bar lines, and 3/4 and 4/4 time.': 'Dè cho fada ’s a mhaireas nòtaichean is fois, loidhnichean-bàir singilte is dùbailte, agus tìde 3/4 is 4/4.',
    'Reading the stave': 'A’ leughadh na cliath-chiùil',
    'Read and name your first five notes, and spot the treble or bass clef.': 'Leugh is ainmich a’ chiad còig nòtaichean agad, agus aithnich an iuchair trebail no bas.',
    'Echo the notes': 'Mac-talla nan nòtaichean', 'Listen to a 3-note pattern and find it on the stave.': 'Èist ri pàtran de 3 nòtaichean agus lorg e air a’ chliath-chiùil.',
    'Clap it back': 'Buail air ais e', 'Hear a rhythm of crotchets, minims and semibreves and find it.': 'Èist ri ruitheam de chrotchets, minims agus semibreves agus lorg e.',
    'Walking boots': 'Bòtannan coiseachd', 'Trail map': 'Mapa na slighe', 'Head torch': 'Leus-cinn', 'Pickaxe': 'Piocaid',
    'Composer’s Camp: three-note riff': 'Campa an Sgrìobhadair-chiùil: rif trì nòtaichean',
    'Compose a 4-bar riff on your first three notes, then play it on your instrument.': 'Sgrìobh rif 4 bàraichean air a’ chiad trì nòtaichean agad, agus an uair sin cluich e air an inneal agad.',
    'Draw clefs, notes and rests': 'Tarraing iuchraichean, nòtaichean is fois',
    'Trace, then draw a clef, crotchets, minims and rests – and learn which way the stems go.': 'Lorg-tharraing agus an uair sin tarraing iuchair, crotchets, minims agus fois – agus ionnsaich dè an taobh a thèid na casan.',
    'Call and response: 3 notes': 'Gairm is freagairt: 3 nòtaichean',
    'Hear a call on your first three notes – then play it back. The app listens and checks your notes!': 'Èist ri gairm air a’ chiad trì nòtaichean agad – agus cluich air ais i. Èistidh an aplacaid agus nì i sgrùdadh air na nòtaichean agad!',
    'Listening corner': 'Oisean na h-èisteachd', 'Listen to an expert on your instrument and write what you noticed.': 'Èist ri eòlaiche air an inneal agad agus sgrìobh na mhothaich thu.',
    'ABRSM Grade 1: Rhythm': 'ABRSM Grèid 1: Ruitheam', 'ABRSM Grade 1: Pitch': 'ABRSM Grèid 1: Àirde',
    'Note and rest values, ties, dots and 2/4, 3/4, 4/4 time.': 'Luachan nòtaichean is fois, ceanglaichean, puingean agus tìde 2/4, 3/4, 4/4.',
    'Notes in treble and bass clef, middle C, sharps, flats and naturals.': 'Nòtaichean san iuchair trebail is bas, C meadhanach, gèiridhean, flataichean agus nàdarraich.',
    // camp page
    '← Mountain': '← Dhan bheinn', 'Master this camp to earn the': 'Duais a’ champa seo:', 'You have the': 'Tha agad:',
    '💡 Need a hint?': '💡 A bheil thu ag iarraidh sanas?', '💡 Another hint': '💡 Sanas eile', '🪢 Take it step by step': '🪢 Gabh e ceum air cheum',
    'Next question →': 'An ath cheist →', '▶ Play': '▶ Cluich', '■ Stop': '■ Stad', '▶ Play the rhythm': '▶ Cluich an ruitheam', '🐢 Play slowly': '🐢 Cluich gu slaodach',
    'Brilliant!': 'Sgoinneil!', 'Spot on!': 'Dìreach ceart!', 'Great climbing!': 'Streap mhath!', 'Yes – well done!': 'Seadh – math fhèin!', 'Nailed it!': 'Fhuair thu e!',
    'Not quite – have another go.': 'Chan ann buileach – feuch a-rithist.', 'Not quite – have another go (you can play it again).': 'Chan ann buileach – feuch a-rithist (faodaidh tu a chluich a-rithist).',
    'Not quite – here’s the answer.': 'Chan ann buileach – seo am freagairt.', 'Not this time.': 'Chan ann an turas seo.',
    'Not quite – look again and try another.': 'Chan ann buileach – thoir sùil eile agus feuch fear eile.', 'Answer:': 'Freagairt:',
    '– camp mastered! Keep practising if you like.': '– campa coileanta! Cùm a’ cleachdadh ma thogras tu.',
    'Camp mastered!': 'Campa coileanta!', 'Next camp →': 'An ath champa →', 'Keep practising here': 'Cùm a’ cleachdadh an seo', 'Back to the mountain': 'Air ais dhan bheinn',
    // checkpoint
    'Start the checkpoint': 'Tòisich a’ phuing-sgrùdaidh', 'Score:': 'Sgòr:',
    'You need 8 to pass. Every climber has to rest sometimes!': 'Feumaidh tu 8 airson a dhol seachad. Feumaidh gach streapadair fois a ghabhail uaireannan!',
    'Have another practice at:': 'Dèan tuilleadh cleachdaidh air:', 'Try the checkpoint again': 'Feuch a’ phuing-sgrùdaidh a-rithist',
    '🏁 Go to the checkpoint': '🏁 Gu a’ phuing-sgrùdaidh', '📓 Go to my logbook': '📓 Gu mo leabhar-latha',
    'Ready? Find a quiet spot.': 'Deiseil? Lorg àite sàmhach.',
    'Ready? Find a quiet spot and turn your sound on (headphones help).': 'Deiseil? Lorg àite sàmhach agus cuir an fhuaim air (cuidichidh fònaichean-cluaise).',
    // Level 1 questions: note and rest values
    'What is this note called?': 'Dè an t-ainm a th’ air an nòta seo?', 'How many beats does this note last?': 'Cia mheud buille a mhaireas an nòta seo?',
    'What is this rest called?': 'Dè an t-ainm a th’ air an fhois seo?', 'Here are the notes you need:': 'Seo na nòtaichean a dh’fheumas tu:',
    '1 beat': '1 bhuille', '2 beats': '2 bhuille', '3 beats': '3 buillean', '4 beats': '4 buillean', '½ a beat': 'leth bhuille', '¼ of a beat': 'cairteal buille', '1½ beats': 'buille gu leth', '¾ of a beat': 'trì chairteal buille',
    // bar lines and time signatures
    'single bar line': 'loidhne-bàir shingilte', 'double bar line': 'loidhne-bàir dhùbailte', 'time signature': 'comharra-tìde', 'Single bar line': 'Loidhne-bàir shingilte', 'Double bar line': 'Loidhne-bàir dhùbailte', 'Time signature': 'Comharra-tìde',
    'It divides the music into bars': 'Roinnidh i an ceòl na bhàraichean', 'It shows the end of the piece': 'Seallaidh i deireadh a’ phìos', 'It tells you to play louder': 'Innsidh i dhut cluich nas làidire',
    'It tells you to stop and rest': 'Innsidh i dhut stad agus fois a ghabhail', 'The end of a section or piece': 'Deireadh earrainn no pìos', 'The start of every bar': 'Toiseach gach bàir',
    'That the music gets faster': 'Gum fàs an ceòl nas luaithe', 'How many beats are in each bar': 'Cia mheud buille a tha anns gach bàr', 'How many bars are in the piece': 'Cia mheud bàr a tha anns a’ phìos',
    'How loud to play': 'Dè cho làidir ’s a chluicheas tu', 'Which note to start on': 'Dè an nòta air an tòisich thu', 'A long note': 'Nòta fada',
    // stave
    'Which clef is this?': 'Dè an iuchair a tha seo?', 'Treble clef': 'Iuchair trebail', 'Bass clef': 'Iuchair bas',
    'The treble clef (G clef) is used for higher instruments like flute, clarinet and trumpet.': 'Thèid an iuchair trebail (iuchair G) a chleachdadh airson innealan nas àirde mar am flùt, a’ chlarinaid agus an trombaid.',
    'The bass clef (F clef) is used for lower instruments like trombone, euphonium, tuba and bassoon.': 'Thèid an iuchair bas (iuchair F) a chleachdadh airson innealan nas ìsle mar an trombòn, an euphonium, an tuba agus am bassoon.',
    'What is the name of this note?': 'Dè an t-ainm a th’ air an nòta seo?', 'On a line': 'Air loidhne', 'In a space': 'Ann am beàrn', 'It is on a line.': 'Tha e air loidhne.', 'It is in a space.': 'Tha e ann am beàrn.',
    '1st (bottom)': '1d (bonn)', '1st': '1d', '2nd': '2na', '3rd': '3s', '4th': '4mh', '5th (top)': '5mh (mullach)',
    'Below the stave': 'Fon chliath-chiùil', 'Above the stave': 'Os cionn na cliath-chiùil',
    'Ledger lines are little extra lines for notes that don\'t fit on the stave. Count letter by letter from the nearest stave line: musical letters go A B C D E F G, then start again at A.':
      'Is e loidhnichean beaga a bharrachd a th’ ann an loidhnichean-taice, airson nòtaichean nach eil a’ freagairt air a’ chliath-chiùil. Cunnt litir air litir bhon loidhne as fhaisge: tha litrichean a’ chiùil a’ dol A B C D E F G, agus an uair sin a’ tòiseachadh a-rithist aig A.',
    // listening
    'Hear it slowly, one note at a time:': 'Èist ris gu slaodach, aon nòta aig an aon àm:'
  };

  /* ---------- whole pieces of formatted text (with <b>, <i> …) ---------- */
  const HTML = {
    'Climb from camp to camp. Each camp you master earns <b>🪙 coins</b> to dress your climber, and <b>gear</b> for your kit bag. Pass the <b>🏁 checkpoint</b> at the end of a level to move up the mountain. Want even more coins? Take the <b>🌲 off-road side trails</b> – they pay double.':
      'Streap bho champa gu campa. Le gach campa a choileanas tu, cosnaidh tu <b>🪙 buinn</b> airson aodach a chur air an streapadair agad, agus <b>uidheam</b> airson a’ bhaga-uidheim agad. Faigh seachad air a’ <b>🏁 phuing-sgrùdaidh</b> aig deireadh gach ìre airson gluasad suas a’ bheinn. A bheil thu ag iarraidh barrachd bhonn? Gabh na <b>🌲 frith-shlighean far an rathaid</b> – bheir iad dà uiread.',
    '🎁 Do <b>everything</b> on a level – every camp, the checkpoint, your teacher’s sign-off and every side trail – to win a <b>special ride</b> for your climber and <b>150</b> bonus coins.':
      '🎁 Dèan <b>a h-uile càil</b> air ìre – gach campa, a’ phuing-sgrùdaidh, aonta an tidseir agus gach frith-shlighe – airson <b>carbad sònraichte</b> a chosnadh don streapadair agad, agus <b>150</b> bonn a bharrachd.',
    'Your child ticks each day they practise. If their teacher gives you a <b>parent PIN</b>, use it in the Logbook to confirm the practice.':
      'Cuiridh do phàiste comharra ri gach latha a nì iad cleachdadh. Ma bheir an tidsear <b>PIN pàrant</b> dhut, cleachd e san Leabhar-latha gus an cleachdadh a dhearbhadh.',
    'Do <b>everything</b> on this level to win a <b>special prize</b> 🎁 and a <b>150-coin Trailblazer bonus</b>':
      'Dèan <b>a h-uile càil</b> air an ìre seo airson <b>duais shònraichte</b> 🎁 a chosnadh, agus <b>bònas Ceannard-slighe de 150 bonn</b>',
    'Look at the note head first: is it <b>filled in</b> (black) or <b>hollow</b> (white)? Does it have a <b>stem</b>? Is there a <b>dot</b>?':
      'Coimhead air ceann an nòta an toiseach: a bheil e <b>làn</b> (dubh) no <b>falamh</b> (geal)? A bheil <b>cas</b> aige? A bheil <b>puing</b> ann?',
    'Which note lasts <b>longer</b>?': 'Cò an nòta a mhaireas <b>nas fhaide</b>?',
    'How many beats of <b>silence</b> is this rest?': 'Cia mheud buille de <b>shàmhchair</b> a th’ anns an fhois seo?',
    'A <b>semibreve rest</b> hangs <b>below</b> a line (it\'s heavy!). A <b>minim rest</b> sits <b>on top</b> of the middle line like a hat. A <b>crotchet rest</b> looks like a squiggly lightning bolt.':
      'Bidh <b>fois semibreve</b> a’ crochadh <b>fo</b> loidhne (tha i trom!). Bidh <b>fois minim</b> na suidhe <b>air muin</b> na loidhne mheadhain mar ad. Tha <b>fois crotchet</b> coltach ri dealanach lùbach.',
    'What is the line <b>in the middle</b> of this music called?': 'Dè an t-ainm a th’ air an loidhne <b>sa mheadhan</b> den cheòl seo?',
    'What is the line <b>at the end</b> of this music called?': 'Dè an t-ainm a th’ air an loidhne <b>aig an deireadh</b> den cheòl seo?',
    'What does a <b>single bar line</b> do?': 'Dè a nì <b>loidhne-bàir shingilte</b>?', 'What does a <b>double bar line</b> show?': 'Dè a sheallas <b>loidhne-bàir dhùbailte</b>?',
    'How many <b>bars</b> are in this music?': 'Cia mheud <b>bàr</b> a tha sa cheòl seo?',
    'A <b>single bar line</b> is one thin line. It divides the music into <b>bars</b> – in 4/4 each bar has 4 beats.': 'Is e aon loidhne thana a th’ ann an <b>loidhne-bàir shingilte</b>. Roinnidh i an ceòl na <b>bhàraichean</b> – ann an 4/4 tha 4 buillean anns gach bàr.',
    'A <b>double bar line</b> is two lines. It shows the <b>end of a section</b> – or, with one thick line, the <b>end of the piece</b>.': 'Is e dà loidhne a th’ ann an <b>loidhne-bàir dhùbailte</b>. Seallaidh i <b>deireadh earrainn</b> – no, le aon loidhne thiugh, <b>deireadh a’ phìos</b>.',
    'A bar is the space <b>between two bar lines</b>. The last bar ends at the <b>double bar line</b>. Count the bars, not the lines!': 'Is e bàr an t-àite <b>eadar dà loidhne-bàir</b>. Crìochnaichidh am bàr mu dheireadh aig an <b>loidhne-bàir dhùbailte</b>. Cunnt na bàraichean, chan e na loidhnichean!',
    'A single bar line <b>divides the music into bars</b>. In 4/4 time, each bar has 4 beats.': 'Bidh loidhne-bàir shingilte a’ <b>roinn a’ chiùil na bhàraichean</b>. Ann an tìde 4/4, tha 4 buillean anns gach bàr.',
    'A double bar line shows <b>the end of a section</b> – or, with one thick line, <b>the end of the piece</b>.': 'Seallaidh loidhne-bàir dhùbailte <b>deireadh earrainn</b> – no, le aon loidhne thiugh, <b>deireadh a’ phìos</b>.',
    'It is a <b>single bar line</b>. It divides the music into bars of 4 beats.': 'Is e <b>loidhne-bàir shingilte</b> a th’ ann. Roinnidh i an ceòl na bhàraichean de 4 buillean.',
    'It is a <b>double bar line</b> – two thin lines. It shows the <b>end of a section</b>.': 'Is e <b>loidhne-bàir dhùbailte</b> a th’ ann – dà loidhne thana. Seallaidh i <b>deireadh earrainn</b>.',
    'It is a <b>double bar line</b>. This one has a thick line, so it shows the <b>end of the piece</b>.': 'Is e <b>loidhne-bàir dhùbailte</b> a th’ ann. Tha loidhne thiugh oirre seo, mar sin seallaidh i <b>deireadh a’ phìos</b>.',
    'In a time signature, what does the <b>top number</b> tell you?': 'Ann an comharra-tìde, dè a dh’innseas an <b>àireamh gu h-àrd</b> dhut?',
    'The <b>top number</b> tells you <b>how many beats</b> are in each bar. The bottom number 4 means the beats are <b>crotchets</b>.': 'Innsidh an <b>àireamh gu h-àrd</b> dhut <b>cia mheud buille</b> a tha anns gach bàr. Tha an àireamh gu h-ìosal, 4, a’ ciallachadh gur e <b>crotchets</b> a th’ anns na buillean.',
    'The top number tells you <b>how many beats are in each bar</b>: 3 in 3/4, 4 in 4/4.': 'Innsidh an àireamh gu h-àrd dhut <b>cia mheud buille a tha anns gach bàr</b>: 3 ann an 3/4, 4 ann an 4/4.',
    'In <b>3/4</b> time, which <b>one note</b> fills a whole bar?': 'Ann an tìde <b>3/4</b>, dè an <b>aon nòta</b> a lìonas bàr slàn?',
    'A <b>dotted minim</b> lasts 3 beats – exactly one bar of 3/4. (A semibreve would fill a bar of 4/4.)': 'Mairidh <b>dotted minim</b> 3 buillean – dìreach aon bhàr de 3/4. (Lìonadh semibreve bàr de 4/4.)',
    'Count the beats in each bar. Which <b>time signature</b> fits this music?': 'Cunnt na buillean anns gach bàr. Dè an <b>comharra-tìde</b> a fhreagras air a’ cheòl seo?',
    'How many crotchet beats are in <b>each bar</b> of this music?': 'Cia mheud buille crotchet a tha anns <b>gach bàr</b> den cheòl seo?',
    '<b>4/4</b>: 4 crotchet beats in a bar – count 1 2 3 4. <b>3/4</b>: 3 crotchet beats in a bar – count 1 2 3, like a waltz.': '<b>4/4</b>: 4 buillean crotchet ann am bàr – cunnt 1 2 3 4. <b>3/4</b>: 3 buillean crotchet ann am bàr – cunnt 1 2 3, mar bhals.',
    'The <b>treble clef</b> curls around the G line (2nd line up). The <b>bass clef</b> has two dots either side of the F line (4th line up).': 'Bidh an <b>iuchair trebail</b> a’ lùbadh timcheall loidhne G (an dàrna loidhne suas). Tha dà phuing aig an <b>iuchair bas</b> air gach taobh de loidhne F (an ceathramh loidhne suas).',
    'Is the note sitting <b>on a line</b> (the line goes through the middle of it) or <b>in a space</b>?': 'A bheil an nòta na shuidhe <b>air loidhne</b> (tha an loidhne a’ dol tro a mheadhan) no <b>ann am beàrn</b>?',
    'Is this note <b>below</b> the stave or <b>above</b> it?': 'A bheil an nòta seo <b>fon</b> chliath-chiùil no <b>os a cionn</b>?',
    'Listen again. After the first note, does each note go <b>up</b>, <b>down</b> or stay the <b>same</b>?': 'Èist a-rithist. Às dèidh a’ chiad nòta, a bheil gach nòta a’ dol <b>suas</b>, <b>sìos</b> no a’ fuireach <b>mar a bha</b>?',
    'Listen again and count: <b>how many notes</b> did you hear?': 'Èist a-rithist agus cunnt: <b>cia mheud nòta</b> a chuala tu?',
    'Not quite – have another go. Try the <b>help</b> button for a rope up.': 'Chan ann buileach – feuch a-rithist. Feuch am putan <b>cuideachaidh</b> airson ròp suas.',
    'Not quite – have another go (you can play it again). Try the <b>help</b> button for a rope up.': 'Chan ann buileach – feuch a-rithist (faodaidh tu a chluich a-rithist). Feuch am putan <b>cuideachaidh</b> airson ròp suas.'
  };

  /* ---------- text with numbers or names in it ---------- */
  const BEATS = { '1 beat': '1 bhuille', '2 beats': '2 bhuille', '3 beats': '3 buillean', '4 beats': '4 buillean', '½ a beat': 'leth bhuille', '¼ of a beat': 'cairteal buille', '1½ beats': 'buille gu leth', '¾ of a beat': 'trì chairteal buille' };
  const bt = s => BEATS[s] || s;
  const LINE = { '1st': 'air a’ chiad loidhne', '2nd': 'air an dàrna loidhne', '3rd': 'air an treas loidhne', '4th': 'air a’ cheathramh loidhne', '5th': 'air a’ chòigeamh loidhne' };
  const SPACE = { '1st': 'sa chiad bheàrn', '2nd': 'san dàrna beàrn', '3rd': 'san treas beàrn', '4th': 'sa cheathramh beàrn' };
  const VAL = '(semibreve|dotted minim|minim|dotted crotchet|crotchet|dotted quaver|quaver|semiquaver)';
  const BEAT = '(\\d+ beats?|½ a beat|¼ of a beat|1½ beats|¾ of a beat)';
  const TPAT = [
    [/^(\d+)\/(\d+) mastered$/, '$1/$2 air an coileanadh'],
    [/^(\d+)\/(\d+) done · 🪙 double coins$/, '$1/$2 deiseil · 🪙 buinn dhùbailte'],
    [/^(\d+)\/(\d+) done$/, '$1/$2 deiseil'],
    [/^(\d+)\/(\d+) ticked$/, '$1/$2 le comharra'],
    [/^Level (\d) (Woodwind|Brass|Clarinet|Horn|Trombone & Tuba|Tuned Percussion)$/, (m, n, f) => `${({ Woodwind: 'Gaoth-fhiodh', Brass: 'Umha', Clarinet: 'Clarinaid', Horn: 'Còrn', 'Trombone & Tuba': 'Trombòn & Tuba', 'Tuned Percussion': 'Bualadh le gleus' })[f]} – Ìre ${n}`],
    [/^Level (\d)$/, 'Ìre $1'],
    [/^Level (\d): (.+)$/, (m, n, x) => `Ìre ${n}: ${tr(x)}`],
    [/^Level (\d) · (.+)$/, (m, n, x) => `Ìre ${n} · ${tr(x)}`],
    [/^Continue the climb: (.+) →$/, (m, x) => `Lean air an streap: ${tr(x)} →`],
    [/^Finish these to complete Level (\d) and open Level (\d)\.$/, 'Crìochnaich iad seo gus Ìre $1 a choileanadh agus Ìre $2 fhosgladh.'],
    [/^Finish these to complete Level (\d)\.$/, 'Crìochnaich iad seo gus Ìre $1 a choileanadh.'],
    [/^(✅|⬜) Checkpoint · (✅|⬜) Teacher$/, '$1 Puing-sgrùdaidh · $2 Tidsear'],
    [/^(✅|⬜) Practical test (✅|⬜) Performance$/, '$1 Deuchainn phractaigeach $2 Taisbeanadh'],
    [/^Checkpoint: Level (\d) test$/, 'Puing-sgrùdaidh: deuchainn Ìre $1'],
    [/^🏁 Checkpoint: Level (\d) test$/, '🏁 Puing-sgrùdaidh: deuchainn Ìre $1'],
    [/^10 questions – you need 8 or more\.$/, '10 ceistean – feumaidh tu 8 no barrachd.'],
    [/^10 questions – you need 8 or more\. Best: (\d+)\/10$/, '10 ceistean – feumaidh tu 8 no barrachd. As fheàrr: $1/10'],
    [/^The exercises for your instrument\. (\d+)\/(\d+) ticked\.$/, 'Na h-eacarsaichean airson an inneil agad. $1/$2 le comharra.'],
    [/^The exercises for your instrument\.$/, 'Na h-eacarsaichean airson an inneil agad.'],
    [/^Clap, count and play this level's new rhythms\. (\d+)\/(\d+) ticked\.$/, 'Buail do bhasan, cunnt agus cluich ruitheaman ùra na h-ìre seo. $1/$2 le comharra.'],
    [/^(\d+) famous tunes\. (\d+)\/(\d+) ticked\.$/, 'Fuinn ainmeil: $1. $2/$3 le comharra.'],
    [/^Play together and get a mark out of 10\. (\d+)\/(\d+) ticked\.$/, 'Cluichibh còmhla agus faigh comharra à 10. $1/$2 le comharra.'],
    [/^\+([½\d]+) steps?$/, '+$1 ceum'],
    [/^Step (\d+) of (\d+)$/, 'Ceum $1 de $2'],
    [/^▶ Play the (\d+) notes$/, '▶ Cluich na $1 nòtaichean'],
    [/^(up|down|same)(, (up|down|same))*$/, m => m.replace(/up/g, 'suas').replace(/down/g, 'sìos').replace(/same/g, 'mar a bha')],
    [new RegExp(`^${VAL} rest$`), 'fois $1'],
    [new RegExp(`^A ${VAL} rest is ${BEAT} of silence\\.$`), (m, v, b) => `Is e ${bt(b)} de shàmhchair a th’ ann am fois ${v}.`],
    [/^(\d+)\/10 – Checkpoint passed!$/, '$1/10 – Seachad air a’ phuing-sgrùdaidh!'],
    [/^(\d+)\/10 – rest at camp$/, '$1/10 – gabh fois sa champa'],
    [/^\+(\d+) 🪙 bonus coins$/, '+$1 🪙 buinn a bharrachd'],
    [/^Level (\d) opens when you finish Level (\d)\.$/, 'Fosglaidh Ìre $1 nuair a chrìochnaicheas tu Ìre $2.'],
    [/^Pass the Level (\d) checkpoint and get your teacher’s ticks, then come back here!$/, 'Faigh seachad air puing-sgrùdaidh Ìre $1 agus faigh comharran an tidseir, agus an uair sin thig air ais an seo!'],
    [/^← Back to Level (\d)$/, '← Air ais gu Ìre $1'],
    [/^Climber: (.+)$/, 'Streapadair: $1'],
    [/^🏁 Take the (.+) checkpoint →$/, (m, x) => `🏁 Gu puing-sgrùdaidh: ${tr(x)} →`],
    [/^👩‍🏫 Finish (.+): practical test & performance with your teacher →$/, (m, x) => `👩‍🏫 Crìochnaich ${tr(x)}: deuchainn phractaigeach & taisbeanadh leis an tidsear agad →`],
    [/^🎓 ABRSM theory – Grade (.+)$/, '🎓 Teòiridh ABRSM – Grèid $1'],
    [/^(\S+) (Backpack|Compass|Climbing rope|Summit flag)$/, (m, e, x) => `${e} ${tr(x)}`],
    [/^(\d)\. (Base Camp|Forest Path|Ridge Trail|The Summit)$/, (m, n, x) => `${n}. ${tr(x)}`],
    [/^(♪|👂|🎓) (.+)$/, (m, e, x) => { const t = tr(x); return t === x ? m : `${e} ${t}`; }]
  ];
  const HPAT = [
    [/<b>([\d½]+) \/ 10<\/b> steps up the rope<span class="muted"> · On your own = 1 step · With help or a second try = ½ step<\/span>/g,
      '<b>$1 / 10</b> ceumannan suas an ròp<span class="muted"> · Leat fhèin = 1 cheum · Le cuideachadh no air an dàrna oidhirp = ½ cheum</span>'],
    [new RegExp(`This is a <b>${VAL}</b>\\. It lasts ${BEAT}\\.`, 'g'), (m, v, b) => `Seo <b>${v}</b>. Mairidh e ${bt(b)}.`],
    [new RegExp(`A <b>${VAL}</b> lasts ${BEAT}\\.`, 'g'), (m, v, b) => `Mairidh <b>${v}</b> ${bt(b)}.`],
    [new RegExp(`A is a ${VAL} \\(${BEAT}\\); B is a ${VAL} \\(${BEAT}\\)\\.`, 'g'), (m, v1, b1, v2, b2) => `Is e ${v1} a th’ ann an A (${bt(b1)}); is e ${v2} a th’ ann am B (${bt(b2)}).`],
    [new RegExp(`This is a <b>${VAL} rest</b>: ${BEAT} of silence\\.`, 'g'), (m, v, b) => `Seo <b>fois ${v}</b>: ${bt(b)} de shàmhchair.`],
    [new RegExp(`A ${VAL} lasts ${BEAT}, so it matches the <b>${VAL} rest</b>\\.`, 'g'), (m, v, b, v2) => `Mairidh ${v} ${bt(b)}, mar sin tha e co-ionann ris an <b>fhois ${v2}</b>.`],
    [new RegExp(`Which rest has the same length as a <b>${VAL}</b>\\?`, 'g'), (m, v) => `Dè an fhois a tha cho fada ri <b>${v}</b>?`],
    [/This music is in <b>(\d)\/4<\/b>\. Which bar has the <b>right number of beats<\/b>\?/g, 'Tha an ceòl seo ann an <b>$1/4</b>. Dè am bàr anns a bheil an <b>àireamh cheart de bhuillean</b>?'],
    [/In (\d)\/4 every bar needs <b>(\d) beats<\/b>\. Bar ([A-D]) adds up to (\d)\./g, 'Ann an $1/4 feumaidh <b>$2 buillean</b> a bhith anns gach bàr. Tha bàr $3 a’ tighinn gu $4.'],
    [/Each bar has <b>(\d) crotchet beats<\/b>, so it is in <b>(\d)\/4<\/b>\./g, 'Tha <b>$1 buillean crotchet</b> anns gach bàr, mar sin tha e ann an <b>$2/4</b>.'],
    [/The time signature is <b>(\d)\/4<\/b>, so there are <b>(\d) crotchet beats<\/b> in each bar\./g, 'Is e <b>$1/4</b> an comharra-tìde, mar sin tha <b>$2 buillean crotchet</b> anns gach bàr.'],
    [/There are <b>(\d+) bars<\/b>\. Each one ends with a bar line – the last one with a double bar line\./g, 'Tha <b>$1 bàraichean</b> ann. Crìochnaichidh gach fear le loidhne-bàir – am fear mu dheireadh le loidhne-bàir dhùbailte.'],
    [/This note is <b>([A-G])<\/b>\./g, 'Seo an nòta <b>$1</b>.'],
    [/ It is on the (1st|2nd|3rd|4th|5th) line: <i>(.*?)<\/i>\./g, (m, o, w) => ` Tha e ${LINE[o]}: <i>${w}</i>.`],
    [/ It is in the (1st|2nd|3rd|4th) space: <i>(.*?)<\/i>\./g, (m, o, w) => ` Tha e ${SPACE[o]}: <i>${w}</i>.`],
    [/ Middle C sits on its own little ledger line below the treble stave\./g, ' Tha C meadhanach na shuidhe air a loidhne-taice bheag fhèin fon chliath-chiùil trebail.'],
    [/ Middle C sits on its own little ledger line above the bass stave\./g, ' Tha C meadhanach na shuidhe air a loidhne-taice bheag fhèin os cionn na cliath-chiùil bas.'],
    [/Which (line|space) is it, counting up from the bottom\?/g, (m, w) => w === 'line' ? 'Dè an loidhne a th’ ann, a’ cunntadh suas bhon bhonn?' : 'Dè am beàrn a th’ ann, a’ cunntadh suas bhon bhonn?'],
    [/(Lines|Spaces) \(bottom → top\):/g, (m, w) => w === 'Lines' ? 'Loidhnichean (bonn → mullach):' : 'Beàrnan (bonn → mullach):'],
    [/Listen to the (\d+) notes\. Which pattern did you hear\?/g, 'Èist ris na $1 nòtaichean. Dè am pàtran a chuala tu?'],
    [/Listen to the rhythm \(after a (\d+)-click count-in\)\. Which rhythm did you hear\?/g, 'Èist ris an ruitheam (às dèidh cunntadh-a-steach de $1). Dè an ruitheam a chuala tu?'],
    [/You heard pattern <b>([A-D])<\/b>: (.*?)\./g, 'Chuala tu pàtran <b>$1</b>: $2.'],
    [/You have earned the <b>(.+?)<\/b> for <i>(.+?)<\/i>\./g, (m, g, s) => `Choisinn thu <b>${tr(g)}</b> airson <i>${tr(s)}</i>.`],
    [/Question <b>(\d+)<\/b> of 10/g, 'Ceist <b>$1</b> à 10'],
    [/10 questions from every camp on (.+?)\. No help on this one – you have trained for it! Score <b>8 or more<\/b> to earn the <b>(.+?)<\/b>( and unlock <b>(.+?)<\/b>)?\./g,
      (m, L, g, x, b) => `10 ceistean bho gach campa air ${tr(L)}. Chan fhaigh thu cuideachadh an turas seo – rinn thu trèanadh air a shon! Faigh <b>8 no barrachd</b> airson <b>${tr(g)}</b> a chosnadh${b ? ` agus <b>${tr(b)}</b> fhosgladh` : ''}.`],
    [/🎒 Gear: <b>(.+?)<\/b>/g, '🎒 Uidheam: <b>$1</b>'],
    [/🪙 Coins: <b>(\d+)<\/b>/g, '🪙 Buinn: <b>$1</b>']
  ];

  /* ---------------- the translator ---------------- */
  const T = new Map(Object.entries(TEXT).map(([k, v]) => [norm(k), v]));
  const H = new Map(Object.entries(HTML).map(([k, v]) => [norm(k), v]));
  function tr(s) {   // translate one piece of plain text, or give it back unchanged
    const k = norm(s);
    if (T.has(k)) return T.get(k);
    for (const [re, f] of TPAT) { const m = k.match(re); if (m) return typeof f === 'function' ? f(...m) : k.replace(re, f); }
    const h = trHTML(k);
    return h != null ? h : s;
  }
  function trHTML(h) {
    const k = norm(h);
    if (H.has(k)) return H.get(k);
    let out = k, hit = false;
    for (const [re, f] of HPAT) { re.lastIndex = 0; if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, f); hit = true; } }
    return hit ? out : null;
  }
  const INLINE = new Set(['B', 'I', 'SMALL', 'A', 'BR', 'EM', 'STRONG', 'SPAN', 'SUB', 'SUP']);
  const skipEl = el => el.closest('script,style,textarea,select,input,[data-no-tr]') || (el.closest('svg') && !(el.tagName === 'text' && el.closest('.map-card')));
  const done = new WeakSet();
  function apply(root) {
    if (lang !== 'gd' || !root) return;
    if (root.nodeType === 3) root = root.parentElement;
    if (!root || root.nodeType !== 1 || skipEl(root)) return;
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) {
      if (!el.isConnected || skipEl(el)) continue;
      // a sentence with bold/italic words in it: translate it as a whole
      if (el.children.length && [...el.children].every(c => INLINE.has(c.tagName)) && !done.has(el)) {
        const r = trHTML(el.innerHTML);
        if (r != null) { el.innerHTML = r; done.add(el); el.querySelectorAll('*').forEach(c => done.add(c)); continue; }
      }
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim() || done.has(n)) continue;
        const raw = n.textContent, r = tr(raw);
        if (r !== raw && r !== norm(raw)) { const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0]; n.textContent = lead + r + tail; }
        done.add(n);
      }
      for (const a of ['title', 'aria-label', 'placeholder']) {
        const v = el.getAttribute && el.getAttribute(a);
        if (v) { const r = tr(v); if (r !== v) el.setAttribute(a, r); }
      }
    }
  }
  let obs = null;
  function start() {
    document.documentElement.lang = lang === 'gd' ? 'gd' : 'en-GB';
    addSwitch();
    if (lang !== 'gd') return;
    apply(document.body);
    obs = new MutationObserver(recs => {
      for (const r of recs) {
        if (r.type === 'childList') { done.delete(r.target); apply(r.target); }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ } location.reload(); }
  // the switch at the foot of every page
  function addSwitch() {
    const f = document.querySelector('footer');
    if (!f || f.querySelector('#lang-sw')) return;
    const s = document.createElement('span');
    s.id = 'lang-sw'; s.setAttribute('data-no-tr', '');
    s.innerHTML = ` · <a href="#" data-l="${lang === 'gd' ? 'en' : 'gd'}">🌐 ${lang === 'gd' ? 'English' : 'Gàidhlig'}</a>` +
      (lang === 'gd' ? ' <small class="lang-note">(dreach Gàidhlig ùr – tha cuid den aplacaid fhathast sa Bheurla)</small>' : '');
    f.appendChild(s);
    s.querySelector('a').onclick = e => { e.preventDefault(); setLang(e.currentTarget.dataset.l); };
  }
  // the welcome page also gets a big, obvious switch
  function switchButtons() {
    return `<div class="lang-pick" data-no-tr><button class="chip ${lang === 'en' ? 'on' : ''}" data-l="en">English</button><button class="chip ${lang === 'gd' ? 'on' : ''}" data-l="gd">Gàidhlig</button></div>`;
  }
  function bindButtons(root) { (root || document).querySelectorAll('.lang-pick [data-l]').forEach(b => b.onclick = () => { if (b.dataset.l !== lang) setLang(b.dataset.l); }); }
  const dump = () => ({ text: TEXT, html: HTML, textPatterns: TPAT.map(p => String(p[0])), htmlPatterns: HPAT.map(p => String(p[0])) });
  document.addEventListener('DOMContentLoaded', start);
  return { get lang() { return lang; }, tr, start, setLang, switchButtons, bindButtons, dump, _trHTML: trHTML };
})();
