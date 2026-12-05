// research/taxo.json(GBIF の 綱・目・科)→ src/nakama.js(生き物ごとの「○○の なかま」。ずかんの ヒントに つかう)
// 科 → 目 → 綱 の じゅんに さがし、生き物の 名前 そのものに なる 時は ひとつ 上へ(答えが わからないように)
// 実行: node tools/build-nakama.js
const fs = require('fs'), path = require('path');
global.window = {}; require('../app/data/data.js');
const T = require('../research/taxo.json');
const FAM = {
  Felidae: 'ネコ', Canidae: 'イヌ', Ursidae: 'クマ', Mustelidae: 'イタチ', Procyonidae: 'アライグマ', Hyaenidae: 'ハイエナ', Otariidae: 'アシカ', Phocidae: 'アザラシ', Odobenidae: 'アシカや アザラシ',
  Viverridae: 'ジャコウネコ', Herpestidae: 'マングース', Bovidae: 'ウシ', Cervidae: 'シカ', Giraffidae: 'キリン', Suidae: 'イノシシ', Camelidae: 'ラクダ',
  Hominidae: 'ゴリラや チンパンジー', Lemuridae: 'キツネザル', Sciuridae: 'リス', Chinchillidae: 'チンチラ', Caviidae: 'モルモット',
  Balaenopteridae: 'クジラ', Delphinidae: 'イルカ', Monodontidae: 'イルカ', Physeteridae: 'クジラ', Iniidae: 'イルカ',
  Anatidae: 'カモや ハクチョウ', Ardeidae: 'サギ', Corvidae: 'カラス', Paradisaeidae: 'フウチョウ', Muscicapidae: 'ヒタキ', Paridae: 'シジュウカラ', Laridae: 'カモメ', Alcidae: 'ウミスズメ',
  Scarabaeidae: 'カブトムシや コガネムシ', Lucanidae: 'クワガタ', Cerambycidae: 'カミキリムシ', Coccinellidae: 'テントウムシ', Lampyridae: 'ホタル', Carabidae: 'オサムシ', Curculionidae: 'ゾウムシ', Dryophthoridae: 'ゾウムシ',
  Cicadidae: 'セミ', Belostomatidae: '水に すむ カメムシ', Nepidae: '水に すむ カメムシ', Gerridae: '水に すむ カメムシ',
  Papilionidae: 'アゲハチョウ', Nymphalidae: 'タテハチョウ', Pieridae: 'シロチョウ', Saturniidae: '大きな ガ', Sphingidae: 'スズメガ',
  Formicidae: 'アリ', Apidae: 'ミツバチ', Vespidae: 'スズメバチ', Acrididae: 'バッタ', Culicidae: 'カ',
  Pomacentridae: 'クマノミや スズメダイ', Scombridae: 'マグロや サバ', Acanthuridae: 'ニザダイ', Serranidae: 'ハタ', Chaetodontidae: 'チョウチョウウオ', Gobiidae: 'ハゼ', Carangidae: 'アジ',
  Boidae: 'ヘビ', Colubridae: 'ヘビ', Elapidae: 'ヘビ', Pythonidae: 'ヘビ', Viperidae: 'ヘビ', Chamaeleonidae: 'カメレオン', Gekkonidae: 'ヤモリ', Diplodactylidae: 'ヤモリ', Eublepharidae: 'ヤモリ',
  Agamidae: 'トカゲ', Iguanidae: 'イグアナ', Varanidae: 'トカゲ', Corytophanidae: 'トカゲ', Cordylidae: 'トカゲ',
};
const ORD = {
  Carnivora: 'ネコや イヌ', Artiodactyla: 'ウシや シカ', Perissodactyla: 'ウマや サイ', Primates: 'サル', Rodentia: 'ネズミ', Lagomorpha: 'ウサギ',
  Diprotodontia: 'カンガルーや コアラ', Dasyuromorphia: 'おなかの ふくろで 子を そだてる けもの', Didelphimorphia: 'おなかの ふくろで 子を そだてる けもの', Monotremata: 'たまごを うむ けもの',
  Chiroptera: 'コウモリ', Soricomorpha: 'モグラ', Erinaceomorpha: 'モグラや ハリネズミ', Afrosoricida: 'モグラや ハリネズミ', Pilosa: 'アリクイや ナマケモノ', Cingulata: 'アリクイや ナマケモノ',
  Proboscidea: 'ゾウ', Cetacea: 'クジラや イルカ', Sirenia: '海で くらす けもの', Pholidota: 'めずらしい けもの', Tubulidentata: 'めずらしい けもの', Hyracoidea: 'めずらしい けもの', Scandentia: 'めずらしい けもの',
  Accipitriformes: 'タカや ワシ', Falconiformes: 'タカや ワシ', Anseriformes: 'カモや ハクチョウ', Casuariiformes: 'とべない 大きな 鳥', Struthioniformes: 'とべない 大きな 鳥', Apterygiformes: 'とべない 鳥',
  Charadriiformes: 'カモメや シギ', Ciconiiformes: 'サギや コウノトリ', Pelecaniformes: 'サギや コウノトリ', Columbiformes: 'ハト', Cuculiformes: 'カッコウ', Galliformes: 'ニワトリや キジ', Gruiformes: 'ツルや クイナ',
  Passeriformes: 'スズメや カラス', Piciformes: 'キツツキ', Psittaciformes: 'インコや オウム', Sphenisciformes: 'ペンギン', Strigiformes: 'フクロウ', Coraciiformes: 'カワセミ', Bucerotiformes: 'サイチョウ',
  Suliformes: '海の 鳥', Procellariiformes: '海の 鳥', Podicipediformes: '水べの 鳥', Phoenicopteriformes: '水べの 鳥', Apodiformes: '小さな 鳥', Trogoniformes: 'めずらしい 鳥', Opisthocomiformes: 'めずらしい 鳥', Eurypygiformes: 'めずらしい 鳥', Caprimulgiformes: 'めずらしい 鳥',
  Anura: 'カエル', Caudata: 'イモリや サンショウウオ',
  Perciformes: 'タイや スズキ', Anguilliformes: 'ウナギや アナゴ', Saccopharyngiformes: 'ウナギ', Salmoniformes: 'サケや マス', Cypriniformes: 'コイや フナ', Siluriformes: 'ナマズ', Tetraodontiformes: 'フグや カワハギ',
  Scorpaeniformes: 'カサゴ', Lophiiformes: 'アンコウ', Clupeiformes: 'イワシ', Beloniformes: 'サンマや トビウオ', Osmeriformes: 'アユや ワカサギ', Gadiformes: 'タラ', Syngnathiformes: 'タツノオトシゴ', Pleuronectiformes: '平たい 魚',
  Characiformes: '南アメリカの 川の 魚', Cyprinodontiformes: 'メダカ', Osteoglossiformes: '大昔から いる 魚', Acipenseriformes: '大昔から いる 魚', Lepisosteiformes: '大昔から いる 魚', Polypteriformes: '大昔から いる 魚',
  Coelacanthiformes: '大昔から いる 魚', Ceratodontiformes: '大昔から いる 魚', Myxiniformes: 'ウナギに にた 魚', Petromyzontiformes: 'ウナギに にた 魚',
  Aulopiformes: '深い 海の 魚', Myctophiformes: '深い 海の 魚', Stomiiformes: '深い 海の 魚', Ophidiiformes: '深い 海の 魚', Beryciformes: 'キンメダイ', Lampriformes: 'ふしぎな 形の 魚', Zeiformes: '平たい 魚',
  Carcharhiniformes: 'サメ', Heterodontiformes: 'サメ', Hexanchiformes: 'サメ', Lamniformes: 'サメ', Orectolobiformes: 'サメ', Pristiophoriformes: 'サメ', Squaliformes: 'サメ', Squatiniformes: 'サメ',
  Myliobatiformes: 'エイ', Rhinopristiformes: 'エイ', Chimaeriformes: 'ギンザメ', Mugiliformes: 'ボラ', Esociformes: 'カワカマス', Gymnotiformes: '電気を 出す 魚',
  Octopoda: 'タコ', Myopsida: 'イカ', Oegopsida: 'イカ', Sepiida: 'イカ', Nudibranchia: 'ウミウシ', Decapoda: 'エビや カニ', Isopoda: 'ダンゴムシ',
  Coleoptera: 'かたい はねを もつ 虫(こうちゅう)', Lepidoptera: 'チョウや ガ', Hemiptera: 'セミや カメムシ', Hymenoptera: 'ハチや アリ', Orthoptera: 'バッタや コオロギ', Odonata: 'トンボ', Mantodea: 'カマキリ',
  Diptera: 'ハエや カ', Blattodea: 'ゴキブリ', Phasmida: '葉や 枝に にた 虫', Neuroptera: 'ウスバカゲロウ', Araneae: 'クモ', Scorpiones: 'サソリ', Ixodida: 'ダニ', Stylommatophora: 'カタツムリ',
};
const CLS = {
  Testudines: 'カメ', Crocodylia: 'ワニ', Squamata: 'トカゲや ヘビ', Amphibia: 'カエルや イモリ', Arachnida: 'クモや サソリ', Chilopoda: 'ムカデや ヤスデ', Diplopoda: 'ムカデや ヤスデ',
  Cephalopoda: 'イカや タコ', Gastropoda: '貝', Bivalvia: '貝', Echinoidea: 'ウニ', Asteroidea: 'ヒトデ', Ophiuroidea: 'ヒトデ', Crinoidea: 'ヒトデや ウニ', Holothuroidea: 'ナマコ',
  Scyphozoa: 'クラゲ', Hydrozoa: 'クラゲ', Anthozoa: 'イソギンチャクや サンゴ', Malacostraca: 'エビや カニ', Branchiopoda: 'エビ', Ascidiacea: 'ホヤ', Thaliacea: 'ホヤ', Elasmobranchii: 'サメや エイ',
};
// GBIF で 目・科が とれなかった 物と、上の じゅんでは 答えに なってしまう 物
const MAN = { イタチ: 'テンや オコジョ', オリックス: 'ウシ', ヤマアラシ: 'ネズミ', ブラックバス: 'ブルーギル', エンゼルフィッシュ: '川や 池の 魚', カタゾウムシ: 'ゾウムシ', フナムシ: 'ダンゴムシ', カギムシ: 'めずらしい 虫', ナマケモノ: 'アリクイ', コアラ: 'カンガルー', サンマ: 'トビウオ', トビウオ: 'サンマ', ハリネズミ: 'モグラ', モグラ: 'ハリネズミ', ゴキブリ: 'シロアリ', ハエ: 'カ', コオロギ: 'バッタ', サソリ: 'クモ', ムカデ: 'ヤスデ', ヤスデ: 'ムカデ', カモメ: 'シギ', コウノトリ: 'サギ', スズメ: 'カラス', サケ: 'マス', コイ: 'フナ', ワカサギ: 'アユ', アユ: 'ワカサギ' };
const GRP = { kemono: 'けもの', tori: '鳥', hachu: 'は虫類や 両生類', mushi: '虫' };
const out = {}; const miss = [];
for (const s of window.SK.S) {
  const [id, ja, , g, env] = s; const x = T[id] || {};
  // 「サンマや トビウオ」で サンマ なら「トビウオ」だけに する(答えを 言わない)
  const strip = w => { if (!w) return ''; const p = w.split('や ').filter(t => t !== ja && ja !== t + 'ムシ' && !(t.length >= 2 && ja === t)); return p.join('や '); };
  let w = MAN[ja] || [FAM[x.fam], ORD[x.ord], CLS[x.cls] || CLS[x.ord]].map(strip).find(w => w);
  if (!w) { w = g === 'sakana' ? (env.includes('umi') ? '海の 魚' : '川や 池の 魚') : GRP[g]; miss.push(ja); }
  out[id] = w;
}
fs.writeFileSync(path.join(__dirname, '../src/nakama.js'), `// ---------- 生き物ごとの「○○の なかま」(tools/build-nakama.js が つくる。ずかんの ヒント)\nconst NAKAMA = ${JSON.stringify(out)};\n`);
console.log('nakama', Object.keys(out).length, 'group-only', miss.length, miss.join(','));
