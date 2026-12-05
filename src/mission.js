// ---------- 今日の ミッション(日本時間で 毎日 3つ。画面を もたない。きろくは S.ms で ID の クラウドにも 入る)
// S.ms = { d: 日, l: [{ t: しゅるい, ...}], p: [すすみ], v: [今日 つかまえた ゲーム], ok: 3つ ぜんぶ おわった }
// S.stats.mday = 3つ ぜんぶ おわった 日の 数
const jstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function seedRnd(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let x = h; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const MS_COUNT = { kemono: 'ぴき', tori: 'わ', hachu: 'ぴき', sakana: 'ぴき', mushi: 'ぴき' };
const MS_GNAME = { kemono: 'けもの', tori: '鳥', hachu: 'は虫類か 両生類', sakana: '魚か 海の 生き物', mushi: '虫' };
// 地いきごとに いる 生き物の しゅるい(グループ別)
const regionGroup = (r, g) => { const set = new Set(); for (const x of CN) if (x.region === r) for (const s of LIVES[x.c]) if (SP[s].g === g) set.add(s); return set.size; };
const isBig = s => SP[s].kind === 'fish' && sizeOf(SP[s].size) >= 0.5;
// 1日ぶんを つくる(同じ 日は どの スマホでも 同じ)
function makeMissions(d) {
  const rnd = seedRnd('ms' + d);
  const out = [];
  // ① 地いき × グループ(その 地いきに 5しゅるい 以上 いる 組み合わせだけ)
  const pairs = []; for (const r of REGION_ORDER) for (const g of Object.keys(MS_GNAME)) if (regionGroup(r, g) >= 5) pairs.push([r, g]);
  const [r, g] = pick(pairs, rnd); out.push({ t: 'rg', r, g, n: 1 });
  // ②③ のこりの しゅるいから 2つ
  const unvisited = CN.some(x => !S.visit[x.c] && LIVES[x.c].length);
  const rest = shuffle([
    unvisited ? { t: 'newc', n: 1 } : { t: 'noflag', n: 1 },
    { t: 'kind', k: pick(KIND_ORDER, rnd), n: 3 },
    { t: 'big', n: 1 },
    { t: 'new', n: 2 },
    { t: 'vars', n: 3 },
  ], rnd);
  out.push(rest[0], rest[1]);
  return out;
}
function missionText(m) {
  switch (m.t) {
    case 'rg': return `${REGION[m.r]}で ${MS_GNAME[m.g]}を ${m.n}${MS_COUNT[m.g]} つかまえる`;
    case 'newc': return 'まだ 行ったことの ない 国で 生き物を つかまえる';
    case 'noflag': return '国旗を まだ もっていない 国で 生き物を つかまえる';
    case 'kind': return `${KIND[m.k].icon}${KIND[m.k].name}で ${m.n}回 せいこうする`;
    case 'big': return '🎣つりで 50cm 以上の 生き物を つる';
    case 'new': return `はじめての 生き物を ${m.n}しゅるい あつめる`;
    case 'vars': return `ちがう ゲームを ${m.n}しゅるい あそんで せいこうする`;
  }
  return '';
}
// 今日の ぶんを 用意(日が かわったら 作りなおす)
function missions() {
  const d = jstDay();
  if (!S.ms || S.ms.d !== d) { S.ms = { d, l: makeMissions(d), p: [0, 0, 0], v: [], ok: 0 }; save(); }
  return S.ms;
}
const msDone = (ms, i) => ms.p[i] >= ms.l[i].n;
const msCount = () => { const ms = missions(); return ms.l.filter((_, i) => msDone(ms, i)).length; };
// ミッションに あう 生き物(chooseTarget が 3回に 2回 この中から えらぶ)
function missionPool(c, kind, list) {
  const ms = missions(); let pool = null;
  ms.l.forEach((m, i) => {
    if (msDone(ms, i)) return;
    if (m.t === 'rg' && CI[c].region === m.r) { const p = list.filter(s => SP[s].g === m.g); if (p.length) pool = p; }
    if (m.t === 'big' && kind === 'fish') { const p = list.filter(isBig); if (p.length && !pool) pool = p; }
  });
  return pool;
}
// つかまえた 時に 呼ぶ。もどり値: { now: 今 おわった ミッションの 文, all: 3つ ぜんぶ 今 おわった }
// pre: awardCatch の 前に しらべた { firstVisit: この 国に はじめて 来たのが 今日, hadFlag: 国旗を もっていた }
function missionCatch(c, s, v, isNew, pre) {
  const ms = missions(); const now = [];
  const vNew = v && !ms.v.includes(v); if (vNew) ms.v.push(v);
  ms.l.forEach((m, i) => {
    if (msDone(ms, i)) return;
    let ok = false;
    if (m.t === 'rg') ok = CI[c].region === m.r && SP[s].g === m.g;
    else if (m.t === 'newc') ok = !!pre.firstVisit;
    else if (m.t === 'noflag') ok = !pre.hadFlag;
    else if (m.t === 'kind') ok = SP[s].kind === m.k;
    else if (m.t === 'big') ok = isBig(s);
    else if (m.t === 'new') ok = isNew;
    else if (m.t === 'vars') ok = vNew;
    if (ok) { ms.p[i]++; if (msDone(ms, i)) now.push(missionText(m)); }
  });
  let all = false;
  if (!ms.ok && ms.l.every((_, i) => msDone(ms, i))) { ms.ok = 1; bump('mday'); all = true; }
  save();
  return { now, all };
}
// 称号(ミッションを コンプした 回数で かわる)
const MS_TITLES = [[30, '🏆 ベテラン たんけんたい'], [14, '🥇 たんけんたい 隊長'], [7, '🥈 たんけんたい'], [3, '🥉 たんけんたい 見ならい'], [1, '🎒 しんまい たんけんたい']];
const msTitle = () => { const n = S.stats.mday || 0; const t = MS_TITLES.find(([k]) => n >= k); return t ? t[1] : ''; };
