// ---------- ゲームの しくみ(画面を もたない。VR 版でも そのまま つかう)
// データは data/data.js(tools/build-data.js が つくる)の window.SK
const REGION = { asia: 'アジア', europe: 'ヨーロッパ', africa: 'アフリカ', namerica: '北アメリカ', samerica: '南アメリカ', oceania: 'オセアニア' };
const REGION_ORDER = ['asia', 'europe', 'africa', 'namerica', 'samerica', 'oceania'];
// あそびかたの 3つ: かり(けもの・鳥・は虫類・両生類)/ つり(魚・海の生き物)/ むしとり(虫・クモなど)
const KIND = {
  hunt: { name: 'つかまえる', icon: '🦁', verb: 'つかまえた', place: 'の 野山' },
  fish: { name: 'つり', icon: '🎣', verb: 'つれた', place: 'の 水べ' },
  bug: { name: 'むしとり', icon: '🦋', verb: 'つかまえた', place: 'の 草むら' },
};
const KIND_ORDER = ['hunt', 'fish', 'bug'];
const GROUP = { kemono: 'けもの', tori: '鳥', hachu: 'は虫類・両生類', sakana: '魚・海の生き物', mushi: '虫' };
const RANK_JA = { SPECIES: '', SUBSPECIES: '', GENUS: '属', FAMILY: '科', SUBFAMILY: '亜科' };

const SP = window.SK.S.map(([id, ja, kind, g, env, size, place, fact, sci, rank, note], i) => ({ i, id, ja, kind, g, env, size, place, fact, sci, rank, note, img: `img/sp/${id}.webp`, nc: 0 }));
const CN = window.SK.C.map(([c, ja, region, origin, src], i) => ({ i, c, ja, region, origin, src }));
const CI = {}; CN.forEach(x => { CI[x.c] = x; });
const LIVES = {}; // 国 → 生き物の番号
for (const x of CN) { LIVES[x.c] = window.SK.L[x.c] || []; for (const s of LIVES[x.c]) SP[s].nc++; }
const SP_ID = {}; SP.forEach(s => { SP_ID[s.id] = s; });

const livesBy = (c, kind) => LIVES[c].filter(i => SP[i].kind === kind);
const has = s => !!S.got[SP[s].id];
function cStat(c) { const l = LIVES[c]; const have = l.filter(has).length; return { have, total: l.length, pct: l.length ? Math.floor(have * 100 / l.length) : (S.flags[c] ? 100 : 0) }; }
const hasFlag = c => !!S.flags[c];
const gotCount = () => SP.filter(s => S.got[s.id]).length;
// 生き物が 1つも いない 国(データに 記録が ない)は、おとずれたら 国旗
const emptyCountry = c => LIVES[c].length === 0;
// ゲームで 出てくる 生き物を えらぶ: まだ もっていない 生き物ほど 出やすい
// その国の 入手率が 上がるほど まだの 生き物の おもみを 強くし、もっている 生き物が 2回 つづいたら 次は かならず まだの 生き物
const DRY_MAX = 2;
// まだの 生き物 1しゅるいの おもみ(もっている 生き物は 1)。のこりが 少ないほど、もっている 数に あわせて 大きく(最後の 1しゅるいでも 半分は 出る)
const newWeight = (rate, gotN) => 3 + rate * rate * gotN;
function pNewOf(c, kind) {
  const list = livesBy(c, kind), n = list.filter(i => !has(i)).length; if (!n) return 0;
  const st = cStat(c), rate = Math.max(st.have / st.total, 1 - n / list.length), w = newWeight(rate, list.length - n);
  return n * w / (n * w + list.length - n);
}
function chooseTarget(c, kind, rnd = Math.random) {
  let list = livesBy(c, kind); if (!list.length) return null;
  // 今日の ミッションに あう 生き物が いれば、3回に 2回は その中から(mission.js)
  if (typeof missionPool === 'function') { const m = missionPool(c, kind, list); if (m && m.length && rnd() < 0.65) list = m; }
  const notYet = list.filter(i => !has(i)), got = list.filter(has);
  if (!notYet.length) return pick(list, rnd);
  if (!got.length) return pick(notYet, rnd);
  S.dry = S.dry || {}; const key = c + ':' + kind, dry = S.dry[key] || 0;
  const isNew = dry >= DRY_MAX || rnd() < pNewOf(c, kind);
  S.dry[key] = isNew ? 0 : dry + 1;
  return pick(isNew ? notYet : got, rnd);
}
// つかまえた → 記録。もどり値: { isNew, flag(この国の国旗を はじめて もらった), n }
function awardCatch(c, s) {
  const sp = SP[s]; const g = S.got[sp.id];
  const isNew = !g;
  if (g) g.n++; else S.got[sp.id] = { n: 1, d: today(), c };
  if (!S.visit[c]) S.visit[c] = today();
  bump('win'); bump('w_' + sp.kind);
  let flag = false;
  // 国旗: この国の 生き物を ぜんぶ もった時。べつの国で つかまえた 生き物で そろう 国も 国旗が もらえる
  const newFlags = [];
  if (isNew) for (const x of CN) if (!S.flags[x.c] && LIVES[x.c].length && LIVES[x.c].every(has)) { S.flags[x.c] = today(); newFlags.push(x.c); if (x.c === c) flag = true; }
  save();
  return { isNew, flag, newFlags, n: S.got[sp.id].n };
}
function awardVisitEmpty(c) {
  if (!S.visit[c]) S.visit[c] = today();
  const isNew = !S.flags[c];
  if (isNew) S.flags[c] = today();
  save();
  return isNew;
}
function markPlay(c, kind) { if (!S.visit[c]) S.visit[c] = today(); bump('play'); bump('p_' + kind); save(); }
function markMiss(kind) { bump('miss'); save(); }
