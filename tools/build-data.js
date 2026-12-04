// 生き物・国・すんでいる国 → app/data/data.js、絵と国旗を app/ にコピー、照合の結果を research/match-report.md に書く
// 「すんでいる」とみなすルール(research/README と同じ):
//  - GBIF の記録が その国に 3件以上(1970年以降・位置の問題なし・野外の記録。動物園などの LIVING_SPECIMEN と化石は数えない)
//  - 海外の領土(ニューカレドニア→フランス、グアム→アメリカ など)の記録は、その国に まとめる
//  - ひなはるコレクトの「すんでいる所」に 地いきの 名前(アフリカ・南アメリカ・日本 など)が ある物は、その地いきの 国だけ
//    (ほかの大陸の 動物園・水族館・博物館・迷いの 記録を 外す)。「ふるさとは」「生まれ」「世界」など、外へ 広がった物は しぼらない
//  - 家畜の亜種(イヌ・ブタ)の記録は引く。only/region が ある物は その国・地域だけ
const fs = require('fs'), path = require('path');
const load = require('./load-hinaharu');
const R = path.join(__dirname, '..', 'research'), APP = path.join(__dirname, '..', 'app');
const KK = path.join(__dirname, '..', '..', 'KokkiKentei');
const taxa = JSON.parse(fs.readFileSync(path.join(R, 'taxa.json'), 'utf8'));
const gb = JSON.parse(fs.readFileSync(path.join(R, 'gbif-country.json'), 'utf8'));
const master = require(path.join(KK, 'data', 'countries-master.js'));
const kc = JSON.parse(fs.readFileSync(path.join(KK, 'app', 'data', 'countries.json'), 'utf8'));
const TH = 3;
const TERR = { FR: 'GF GP MQ RE YT NC PF PM WF BL MF TF', US: 'PR GU VI AS MP UM', GB: 'GI BM KY VG AI MS TC FK SH PN IO GS GG JE IM', NL: 'AW CW SX BQ', DK: 'GL FO', NO: 'SJ BV', AU: 'CX CC NF HM', NZ: 'TK', CN: 'HK MO', FI: 'AX' };
const T2 = {}; for (const [k, v] of Object.entries(TERR)) for (const t of v.split(' ')) T2[t] = k;
function TERR_OF(c) { return T2[c] || c; }
// 領土の 記録は、もとの 国に まとめる。地いきで しぼる時は、領土が ある 地いきでも 数える
const TREG = { GF: 'samerica', FK: 'samerica', GS: 'samerica', RE: 'africa', YT: 'africa', SH: 'africa', IO: 'asia', TF: 'africa', HK: 'asia', MO: 'asia',
  NC: 'oceania', PF: 'oceania', WF: 'oceania', GU: 'oceania', AS: 'oceania', MP: 'oceania', UM: 'oceania', CX: 'oceania', CC: 'oceania', NF: 'oceania', HM: 'oceania', TK: 'oceania', PN: 'oceania',
  GP: 'namerica', MQ: 'namerica', BL: 'namerica', MF: 'namerica', PR: 'namerica', VI: 'namerica', AW: 'namerica', CW: 'namerica', SX: 'namerica', BQ: 'namerica', KY: 'namerica', VG: 'namerica', AI: 'namerica', MS: 'namerica', TC: 'namerica', BM: 'namerica', GL: 'namerica', PM: 'namerica',
  FO: 'europe', SJ: 'europe', BV: 'europe', GI: 'europe', GG: 'europe', JE: 'europe', IM: 'europe', AX: 'europe' };
// 「すんでいる所」の 言葉 → 地いき
const PLACE = [
  [/アフリカ|サハラ|ナミブ|マダガスカル|モーリシャス|ケニア|エチオピア|コンゴ/, ['africa']],
  [/中南米|中央アメリカ|中央・南アメリカ|アメリカ大陸|北・南アメリカ/, ['namerica', 'samerica']],
  [/南アメリカ|アマゾン|アンデス|ガラパゴス|ブラジル|アルゼンチン|チリ|エクアドル|コロンビア/, ['samerica']],
  [/北アメリカ|メキシコ|ハワイ/, ['namerica']],
  [/ニューギニア/, ['oceania', 'asia']], // ニューギニア島の 西半分は インドネシア
  [/オーストラリア|ニュージーランド|タスマニア|西太平洋/, ['oceania']],
  [/ニューカレドニア/, ['oceania']],
  [/アジア|インドネシア|ボルネオ|フィリピン|ベトナム|タイ|インド|スリランカ|中国|台湾|チベット|ヒマラヤ|ゴビ|アラビア|中東|シリア|トルコ/, ['asia']],
  [/ヨーロッパ|イギリス|スイス|スコットランド|オランダ/, ['europe']],
  [/ユーラシア/, ['asia', 'europe']],
];
// 日本の 地名(日本での すみか を 書いた物)、「〜など」、外へ 広がった物は しぼらない
const NOFILTER = /ふるさと|生まれ|原産|世界|野生化|日本|ペット|北極|南極|ツンドラ|北の|など/;
function placeRegions(p) { if (NOFILTER.test(p)) return null; const r = new Set(); for (const [re, g] of PLACE) if (re.test(p)) g.forEach(x => r.add(x)); return r.size ? r : null; }
const iso = new Set(master.map(m => m[0].toUpperCase()));
const region = {}; master.forEach(m => { region[m[0].toUpperCase()] = m[5]; });
const KIND = { sakana: 'fish', mushi: 'bug', kemono: 'hunt', tori: 'hunt', hachu: 'hunt' };
// 国ごとの 記録数(領土は もとの国へ)。rg を わたすと、その地いきの 記録だけ 数える(領土は 領土の 地いきで)
const counts = (key, rg) => { const o = {}; for (const [c, n] of Object.entries((gb[key] || { c: {} }).c)) { const k = T2[c] || c; if (rg && !rg.has(TREG[c] || region[k] || (k === 'RU' && 'asia'))) continue; o[k] = (o[k] || 0) + n; } return o; };
const sp = load(); const S = [], L = {}, rep = [], skipped = [], none = [], dropped = [];
master.forEach(m => { L[m[0]] = []; });
for (const s of sp) {
  const t = taxa[s.ja];
  if (!t || t.skip) { skipped.push(`${s.ja}(${t ? t.skip : '照合なし'})`); continue; }
  const rg = t.free ? null : placeRegions(s.place);
  const cnt = rg => { const c = counts(t.key, rg); if (t.minus) { const m = counts(t.minus, rg); for (const k in m) c[k] = (c[k] || 0) - m[k]; } return Object.entries(c).filter(([k, n]) => n >= TH && iso.has(k)).map(([k]) => k); };
  const all = cnt(null);
  let list = rg ? cnt(rg) : all;
  if (all.length !== list.length) dropped.push(`${s.ja}(${s.place}→${[...rg].join('+')}): ${all.filter(k => !list.includes(k)).join(' ')}`);
  if (t.only) list = t.only.slice();
  if (t.region) list = list.filter(k => region[k] === t.region);
  if (!list.length) { none.push(`${s.ja}(${t.sci})`); continue; }
  const i = S.length;
  S.push([s.id, s.ja, KIND[s.g], s.g, s.env, s.size, s.place, s.fact, t.sci, t.rank, t.note || '']);
  for (const k of list) L[k.toLowerCase()].push(i);
  rep.push(`| ${s.ja} | *${t.sci}* | ${t.rank} | ${t.how === 'fix' ? '手直し' : 'Wikidata'} | ${list.length} | ${t.note || ''} |`);
  fs.mkdirSync(path.join(APP, 'img', 'sp'), { recursive: true });
  const dst = path.join(APP, 'img', 'sp', s.id + '.webp'); if (!fs.existsSync(dst)) fs.copyFileSync(s.img, dst);
}
const C = master.map(m => { const k = kc.find(x => x.c === m[0]); return [m[0], m[2], m[5], k.origin, k.srcTitle]; });
fs.writeFileSync(path.join(APP, 'data', 'data.js'), 'window.SK=' + JSON.stringify({ S, C, L }) + ';\n');
fs.mkdirSync(path.join(APP, 'flags'), { recursive: true });
for (const m of master) { const d = path.join(APP, 'flags', m[0] + '.svg'); if (!fs.existsSync(d)) fs.copyFileSync(path.join(KK, 'app', 'flags', m[0] + '.svg'), d); }
const zero = master.filter(m => !L[m[0]].length).map(m => m[2]);
const per = master.map(m => [m[2], L[m[0]].length]).sort((a, b) => a[1] - b[1]);
const byKind = k => S.filter(x => x[2] === k).length;
fs.writeFileSync(path.join(R, 'match-report.md'), `# 生き物と国の照合 (${new Date().toISOString().slice(0, 10)})

- 生き物: ${S.length}種(つかまえる ${byKind('hunt')}・つり ${byKind('fish')}・むしとり ${byKind('bug')})
- 国: ${master.length}か国。生き物が0の国: ${zero.length}(${zero.join('、') || 'なし'})
- 少ない国: ${per.slice(0, 10).map(p => p.join(' ')).join('、')}
- 多い国: ${per.slice(-5).map(p => p.join(' ')).join('、')}

## 入れなかった物
- 家畜・品種・ぜつめつ: ${skipped.join('、')}
- 記録がどの国にも${TH}件ない: ${none.join('、') || 'なし'}

## すんでいる地いきの外として外した国(動物園・水族館・博物館・迷いの記録)
${dropped.map(x => '- ' + x).join('\n')}

## 照合の表(照合の単位 = SPECIES 種 / SUBSPECIES 亜種 / GENUS 属 / FAMILY 科)
| 名前 | 学名 | 単位 | 出どころ | 国の数 | メモ |
|---|---|---|---|---|---|
${rep.join('\n')}
`);
console.log('species', S.length, 'hunt', byKind('hunt'), 'fish', byKind('fish'), 'bug', byKind('bug'), 'zero countries', zero.length, 'none', none, '\nmin', per.slice(0, 8).join(' '));
