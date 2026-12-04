// 名前 → 学名の手直し。Wikidata で取れなかった・照合の単位がゆるすぎたものを直す。
// ルール: 種・亜種・属・科で照合する。目・綱など科より上は使わない(その名前でよばれる代表の種・属・科にしぼる)。
//   文字列 = その学名で GBIF に照合 / skip = 入れない(理由) / only = 国をしぼる
const KACHIKU = '家畜・ペットの品種(野生で その国に すむ生き物ではない)';
const ZETSU = 'ぜつめつ(いまは どの国にも いない)';
module.exports = {
  'アジ': 'Trachurus japonicus', 'スズキ': 'Lateolabrax japonicus', 'ヤマメ': 'Oncorhynchus masou', 'ヒキガエル': 'Bufo japonicus',
  'アゲハ': 'Papilio xuthus', 'シマウマ': 'Equus quagga', 'ハゲワシ': 'Gyps', 'ナマケモノ': 'Bradypus', 'ガラパゴスゾウガメ': 'Chelonoidis niger',
  'ピラニア': 'Pygocentrus nattereri', 'ハコフグ': 'Ostracion immaculatus', 'デメニギス': 'Macropinna microstoma', 'シーラカンス': 'Latimeria',
  'ハリセンボン': 'Diodon holocanthus', 'ヤツメウナギ': 'Lethenteron camtschaticum', 'アメンボ': 'Aquarius paludum', 'イトトンボ': 'Coenagrionidae',
  'キツネ': 'Vulpes vulpes', 'カミキリムシ': 'Cerambycidae', 'ナナフシ': 'Ramulus irregulariterdentata', 'コオロギ': 'Teleogryllus emma', 'カタツムリ': 'Euhadra',
  'オオタカ': 'Accipiter gentilis', 'モモンガ': 'Pteromys', 'ハブ': 'Protobothrops flavoviridis', 'オリックス': 'Oryx', 'エランド': 'Taurotragus oryx',
  'ホワイトライオン': { sci: 'Panthera leo', only: ['ZA'], note: '白いライオンは南アフリカのティンババティ地域だけ' },
  'ニシキヘビ': 'Pythonidae', 'ハナゴイ': 'Pseudanthias pascalus', 'ウミヘビ': 'Laticauda', 'アルマジロ': 'Dasypus novemcinctus', 'アンデスイワドリ': 'Rupicola peruvianus',
  'タランチュラ': 'Theraphosidae', 'バシリスク': 'Basiliscus', 'ハイギョ': 'Protopterus', 'テングギンザメ': 'Rhinochimaera pacifica', 'オオクラゲダコ': 'Grimpoteuthis',
  'マリアナスネイルフィッシュ': 'Pseudoliparis swirei', 'ニシン': 'Clupea pallasii', 'ダンゴウオ': 'Lethotremus awae', 'オットセイ': 'Callorhinus ursinus',
  'コミミトビネズミ': 'Salpingotus kozlovi', 'サソリ': 'Buthidae', 'カカトアルキ': 'Mantophasmatidae', 'ヤマビスカッチャ': 'Lagidium viscacia', 'キーウィ': 'Apteryx',
  'ワラビー': 'Notamacropus rufogriseus', 'ハリネズミ': 'Erinaceus europaeus', 'ヤマアラシ': 'Hystrix', 'ロージーメイプルモス': 'Dryocampa rubicunda',
  'コスズメ': 'Theretra japonica', 'ヒロオヒルヤモリ': 'Phelsuma laticauda', 'ハイランドカープ': 'Xenoophorus captivus', 'ハムスター': 'Mesocricetus auratus',
  'シマリス': 'Tamias sibiricus', 'パーチ': 'Perca fluviatilis', 'コリドラス・ステルバイ': 'Corydoras sterbai', 'ブッシープレコ': 'Ancistrus', 'エンドリケリー': 'Polypterus endlicherii',
  'ウミシダ': 'Anneissia japonica', 'ノコギリウニ': 'Prionocidaris baculosa', 'ハタンポ': 'Pempheris japonica', 'エリザベスウミウシ': 'Chromodoris elisabethina',
  'トビイカ': 'Sthenoteuthis oualaniensis', 'クモヒトデ': 'Ophiothrix', 'アカネハナゴイ': 'Pseudanthias dispar', 'アカハチハゼ': 'Valenciennea strigata',
  'マンジュウイシモチ': 'Sphaeramia orbicularis', 'デバアクマアンコウ': 'Linophryne', 'ミドリフサアンコウ': 'Chaunax abei', 'フジクジラ': 'Etmopterus lucifer',
  'ポインティーノーズドブルーキメラ': 'Hydrolagus trolli', 'メヒカリ': 'Chlorophthalmus albatrossis', 'ウルトラブンブク': 'Linopneustes murrayi',
  'シミ': 'Lepisma saccharinum', 'ミツツボアリ': 'Camponotus inflatus', 'カタゾウムシ': 'Pachyrhynchus', 'クジャクグモ': 'Maratus volans', 'アカバナビワハゴロモ': 'Pyrops',
  'アブ': 'Tabanidae', 'オケラ': 'Gryllotalpa orientalis', 'イナゴ': 'Oxya', 'ゾウムシ': 'Curculionidae', 'カギムシ': 'Peripatidae', 'ヤスデ': 'Oxidus gracilis',
  'ピンクロビン': 'Petroica rodinogaster', 'マーラ': 'Dolichotis patagonum', 'ハイラックス': 'Procaviidae', 'サバンナモンキー': 'Chlorocebus', 'ケニアボンゴ': 'Tragelaphus eurycerus',
  'ドゥクラングール': 'Pygathrix nemaeus', 'レミング': 'Lemmus', 'アシカ': 'Zalophus californianus', 'シロアリ': 'Termitidae', 'グンタイアリ': 'Eciton burchellii', 'ヨコエビ': 'Gammarus',
  'サケビクニン': 'Careproctus rastrinus', 'イソギンチャク': 'Anthopleura', 'ホヤ': 'Halocynthia roretzi', 'ヨスジリュウキュウスズメダイ': 'Dascyllus melanurus',
  'シリキルリスズメダイ': 'Chrysiptera parasema', 'アカマツカサ': 'Myripristis berndti', 'シンデレラウミウシ': 'Hypselodoris apolegma', 'バットフィッシュ': 'Ogcocephalidae',
  'ユキムシ': 'Prociphilus oriens', 'マダニ': 'Ixodidae', 'ナメクジ': 'Meghimatium bilineatum', 'ムカデ': 'Scolopendra', 'ゴキブリ': 'Periplaneta', 'ハエ': 'Musca domestica',
  'ハリガネムシ': 'Gordius', 'ビスカッチャ': 'Lagostomus maximus', 'シロサギ': 'Ardea alba', 'オオカタカケフウチョウ': 'Lophorina superba', 'ハクセキレイ': 'Motacilla alba', 'エゾリス': 'Sciurus vulgaris',
  'ギンブナ': 'Carassius langsdorfii',
  'イリオモテヤマネコ': { sci: 'Prionailurus bengalensis', only: ['JP'], note: '西表島だけにすむベンガルヤマネコの亜種' },
  'ドードー': { skip: ZETSU }, 'モア': { skip: ZETSU }, 'オオウミガラス': { skip: ZETSU }, 'リョコウバト': { skip: ZETSU }, 'フクロオオカミ': { skip: ZETSU },
  'ステラーカイギュウ': { skip: ZETSU }, 'クアッガ': { skip: ZETSU }, 'バーバリーライオン': { skip: ZETSU + '(野生では いない)' },
  ...Object.fromEntries(['ハイランド牛', 'コブウシ', 'ベルテッドギャロウェイ', 'サフォーク', 'ヴァレーブラックノーズ', 'ダマスカスヤギ', '木曽馬', 'ポニー', 'ラバ', 'ロバ', 'ラマ', 'リャマ', 'アルパカ', '水牛',
    'ガチョウ', 'チャボ', '烏骨鶏', '軍鶏', 'カンムリアヒル', 'ヒヨコ', 'ネザーランドドワーフ', 'ホーランドロップ', 'アンゴラウサギ', 'ジュウシマツ', 'サクラブンチョウ',
    'ランチュウ', '桜錦', 'ピンポンパール', 'ニシキゴイ', 'デメキン', 'キンギョ', '緋鯉', 'ヒツジ', 'ホルスタイン', '黒毛和牛', '黒豚', 'ブタ', 'フェレット', 'モルモット'].map(n => [n, { skip: KACHIKU }])),
  // ---- 科・属で照合して 100か国を こえた物は、日本で その名前で よばれる 代表の 種に しぼる(ゆるすぎる照合を さける)
  'イトトンボ': 'Ischnura asiatica', 'カミキリムシ': 'Anoplophora chinensis', 'サシガメ': 'Agriosphodrus dohrni', 'コメツキムシ': 'Agrypnus binodulus',
  'アブ': 'Tabanus trigonus', 'アリジゴク': 'Hagenomyia micans', 'ゾウムシ': 'Curculio', 'シャクトリムシ': 'Ascotis selenaria', 'ミノムシ': 'Eumeta variegatus',
  'カツオブシムシ': 'Anthrenus verbasci', 'マダニ': 'Haemaphysalis longicornis', 'ボウフラ': 'Culex pipiens', 'ブヨ': 'Simulium japonicum', 'トガリネズミ': 'Sorex',
  'ダツ': 'Strongylura anastomella', 'サソリ': 'Androctonus', 'フラミンゴ': 'Phoenicopterus roseus', 'ハゲワシ': 'Gyps africanus', 'ペリカン': 'Pelecanus onocrotalus',
  'ミミズク': 'Bubo bubo', 'ミツバチ': 'Apis cerana', 'クマバチ': 'Xylocopa appendiculata', 'ノウサギ': 'Lepus brachyurus', 'ゴキブリ': 'Periplaneta fuliginosa', 'ムカデ': 'Scolopendra subspinipes',
  // ---- 家畜・ペットの 記録が まざる 種: 家畜の 亜種の 記録を 引く / もともと すむ 地いきに しぼる
  'オオカミ': { sci: 'Canis lupus', minus: 'Canis lupus familiaris', note: 'イヌ(家畜)の記録は引いた' },
  'イノシシ': { sci: 'Sus scrofa', minus: 'Sus scrofa domesticus', note: 'ブタ(家畜)の記録は引いた' },
  'ホロホロチョウ': { sci: 'Numida meleagris', region: 'africa', note: '家畜として飼われる国が多いので、もともとすむアフリカだけ' },
  'インドクジャク': { sci: 'Pavo cristatus', only: ['IN', 'LK', 'PK', 'NP', 'BD', 'BT'], note: '公園などで飼われる国が多いので、もともとすむ南アジアだけ' },
  // ---- 学名が かわって 記録が 0 に なっていた物
  'マイワシ': 'Sardinops melanostictus', 'メジロ': 'Zosterops japonicus', 'キリン': 'Giraffa camelopardalis', 'コウイカ': 'Sepia esculenta', 'イサキ': 'Parapristipoma trilineatum',
  'カナブン': 'Rhomborhina japonica', 'クリオネ': 'Clione limacina', 'ショウガラゴ': 'Galago senegalensis', 'アオウミウシ': 'Hypselodoris festiva', 'ネコザメ': 'Heterodontus japonicus',
  'ミズヒキイカ': 'Magnapinna', 'イロワケイルカ': 'Cephalorhynchus commersonii', 'ハツカネズミ': 'Mus musculus', 'カグー': 'Rhynochetos jubatus',
  'カカポ': { sci: 'Strigops habroptila', only: ['NZ'], note: '保護のため GBIF では位置がかくされている。ニュージーランドだけにすむ' },
  // ---- 「すんでいる所」で しぼらない(ほかの大陸にも もともと すむ・外来種として 本当に くらしている)
  'ヒョウ': { sci: 'Panthera pardus', free: true }, 'フラミンゴ': { sci: 'Phoenicopterus roseus', free: true },
  'アライグマ': { sci: 'Procyon lotor', free: true, note: '日本やヨーロッパでは外来種として野生化している' },
  // ---- 日本の 生き物で、ほかの大陸の 動物園の 記録が まざった物
  'ニホンザル': { sci: 'Macaca fuscata', only: ['JP'] }, 'ツキノワグマ': { sci: 'Ursus thibetanus', region: 'asia' },
  'コジュケイ': { sci: 'Bambusicola thoracicus', region: 'asia' }, 'コウノトリ': { sci: 'Ciconia boyciana', region: 'asia' },
};
