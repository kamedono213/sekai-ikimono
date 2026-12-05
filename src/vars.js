// ---------- ミニゲームの しゅるい(画面を もたない。VR 版でも つかう)
// 入口は 3つ(つかまえる・つり・むしとり)の まま。中で 遊ぶ ゲームは、生き物と 国の 気候で かわる(各5しゅるい、ぜんぶで 15)
// 国の 気候: c=寒い / d=砂ばく / t=熱帯 / m=おだやか(国の まん中の 緯度から。寒い国・砂ばくの国は 手で えらんだ)
const CLIM = {};
Object.entries({
  m: 'ad af al am ar at au az ba bd be bg bs bt ch cl cn cy cz de dk es fr gb ge gr hr hu ie il ir it jp kp kr lb li ls lu ma mc md me mk mt mx nl np nz pk pl pt ro rs si sk sm sy sz tn tr ua us uy uz va xk za',
  c: 'by ca ee fi is kg kz lt lv mn no ru se tj',
  t: 'ag ao bb bf bi bj bn bo br bw bz cd cf cg ci ck cm co cr cu cv dm do ec er et fj fm ga gd gh gm gn gq gt gw gy hn ht id in jm ke kh ki km kn la lc lk lr mg mh mm mu mv mw my mz ng ni nr nu pa pe pg ph pw py rw sb sc sd sg sl sn so sr ss st sv tg th tl to tt tv tz ug vc ve vn vu ws zm zw',
  d: 'ae bh dj dz eg iq jo kw ly ml mr na ne om qa sa td tm ye',
}).forEach(([k, v]) => v.split(' ').forEach(c => { CLIM[c] = k; }));
const climOf = c => CLIM[c] || 'm';
// 大きさの 文字(「20〜40cm」「体長2m」)→ メートル(いちばん 大きい 数)
function sizeOf(t) {
  const re = /([\d.]+)(?:\s*[〜~]\s*([\d.]+))?\s*(mm|cm|m)(?![a-z])/g; let mx = 0, m;
  while ((m = re.exec(t || ''))) { const v = +(m[2] || m[1]); const u = m[3] === 'mm' ? 0.001 : m[3] === 'cm' ? 0.01 : 1; mx = Math.max(mx, v * u); }
  return mx || 0.3;
}
// ゲームの 一覧。k: 入口 / icon / name: ゲームの 名前 / how: あそびかた(1行)
const VAR = {
  h_sougen: { k: 'hunt', icon: '🌾', name: '草原の ますいじゅう', how: '止まって 👀 の時に ねらって うつ' },
  h_mori: { k: 'hunt', icon: '🌳', name: '森の かくれんぼ', how: '木の かげから 顔を 出した時に うつ' },
  h_sora: { k: 'hunt', icon: '☁️', name: '空の 鳥を ねらえ', how: '✨ ゆっくり すべる時に うつ' },
  h_yoru: { k: 'hunt', icon: '🔦', name: '夜の サファリ', how: '光る 目を ライトで てらして うつ' },
  h_ashi: { k: 'hunt', icon: '🐾', name: '足あとを たどれ', how: '光る 足あとを おって 見つけて うつ' },
  f_uki: { k: 'fish', icon: '🎣', name: 'うきづり', how: '「！」で おして、れんだで まきあげる' },
  f_kawa: { k: 'fish', icon: '🏞️', name: '川の 流れに まけるな', how: '魚が にげる 方と 反対がわを タップ' },
  f_tsuna: { k: 'fish', icon: '🐋', name: '大物と つなひき', how: '💦 つかれた時に れんだ、💢 の時は がまん' },
  f_koori: { k: 'fish', icon: '🧊', name: '氷の あなづり', how: '🫧 あわが 出た あなを タップ' },
  f_ami: { k: 'fish', icon: '🪣', name: '浅瀬の あみすくい', how: '✨ えさを 食べて 止まった時に すくう' },
  b_ami: { k: 'bug', icon: '🦋', name: 'あみで すくう', how: 'ゆれる 草 → 花に とまったら あみ' },
  b_ki: { k: 'bug', icon: '🌲', name: '木を ゆらせ', how: '木を 3回 たたいて、落ちる 虫を かごで キャッチ' },
  b_akari: { k: 'bug', icon: '💡', name: '夜の ライトトラップ', how: '白い まくに とまったら タップ' },
  b_mizu: { k: 'bug', icon: '💧', name: '水の中の 虫', how: '🫧 あわの 所に 出てきたら すくう' },
  b_koe: { k: 'bug', icon: '🎵', name: 'なき声・光を さがせ', how: '♪や 光が 出た 草を タップ' },
};
const VAR_ORDER = Object.keys(VAR);
const BEETLE = /カブト|クワガタ|カミキリ|カナブン|コガネ|ハナムグリ|タマムシ|ゼミ|ノコギリ|ゾウムシ/;
const NIGHT_BUG = /ガ$|モス|スズメ$|スカシバ|ヨナグニサン|カイコ|カブト|クワガタ|カナブン|コガネ|カミキリ|ハエ|シャクトリ/;
const VOICE_BUG = /ホタル|コオロギ|スズムシ|キリギリス|オケラ|ゼミ|カネタタキ|ユキムシ/;
// どの ゲームが 出られるか(おもみ)。前と 同じ ゲームは 出にくい
function varWeights(c, s) {
  const sp = SP[s], e = sp.env, cl = climOf(c), size = sizeOf(sp.size), w = {};
  if (sp.kind === 'hunt') {
    const pet = e.includes('pet');
    if (sp.g === 'tori' && !pet && !e.includes('umi')) { w.h_sora = 3; w.h_sougen = 2; if (e.includes('mori')) w.h_mori = 1; if (cl === 'c') w.h_ashi = 1; }
    else if (e.includes('koori') || (e.includes('umi') && cl === 'c')) { w.h_ashi = 3; w.h_sougen = 1; }
    else {
      w.h_sougen = e.includes('riku') || pet ? 2 : 1;
      if (e.includes('mori')) w.h_mori = 3; else w.h_mori = pet ? 1 : 0.5;
      if (!pet && sp.g !== 'tori') w.h_yoru = cl === 't' || CI[c].region === 'africa' || CI[c].region === 'oceania' ? 2 : 1;
      if (!pet && sp.g === 'kemono') w.h_ashi = cl === 'c' || cl === 'd' ? 3 : 1;
      if (sp.g === 'tori') w.h_sora = 1;
    }
  } else if (sp.kind === 'fish') {
    w.f_uki = 2;
    if (e.includes('kawa')) w.f_kawa = 3;
    if (e.includes('umi') && size >= 1) w.f_tsuna = 3; else if (e.includes('umi') && size >= 0.5) w.f_tsuna = 1.5;
    if (e.includes('koori') || cl === 'c') { w.f_koori = 4; w.f_uki = 1; }
    if (size <= 0.3) w.f_ami = 2.5; else if (size < 0.5) w.f_ami = 1.5;
  } else {
    const water = e.includes('kawa'), land = e.includes('mori') || e.includes('riku');
    w.b_ami = land ? 2 : 0.5;
    if (water) w.b_mizu = land ? 2 : 4;
    if (BEETLE.test(sp.ja)) w.b_ki = 3; else if (e.includes('mori')) w.b_ki = 0.7;
    if (NIGHT_BUG.test(sp.ja)) w.b_akari = 3; else if (land) w.b_akari = cl === 't' ? 1 : 0.5;
    if (VOICE_BUG.test(sp.ja)) w.b_koe = 4; else if (land) w.b_koe = 0.4;
  }
  return w;
}
function pickVariant(c, s, rnd = Math.random) {
  const w = varWeights(c, s), last = (S.lastV || {})[SP[s].kind];
  if (last && w[last] && Object.keys(w).length > 1) w[last] *= 0.2;
  let sum = 0; for (const k in w) sum += w[k];
  let r = rnd() * sum; for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return Object.keys(w)[0];
}
// 遊んだ ゲームを おぼえる(つぎに 同じのが 出にくい ように)
function markVariant(kind, v) { S.lastV = S.lastV || {}; S.lastV[kind] = v; bump('vp_' + v); }
// つかまえた ゲームを 図鑑に のこす
function markCatchVariant(s, v) { const g = S.got[SP[s].id]; if (!g || !v) return; g.vs = g.vs || {}; g.vs[v] = (g.vs[v] || 0) + 1; bump('v_' + v); save(); }
