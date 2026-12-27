// ---------- 画面: タイトル・あそびかた・じっせき・データについて
const TITLE = 'せかい いきもの たんけん';
function titleScreen() {
  const nFlag = Object.keys(S.flags).length, nGot = gotCount();
  show(`<div class="title">
    <div class="tools" data-furi-slot></div>
    <div class="logo">🌏</div>
    <h1>せかい いきもの たんけん</h1>
    <p class="lead">世界の 国を えらんで、その国に 本当に いる 生き物を あつめよう!</p>
    <p class="prog">🐾 ${nGot}/${SP.length}しゅるい　🏳️ 国旗 ${nFlag}/${CN.length}${typeof msTitle === 'function' && msTitle() ? `<br><small>${msTitle()}</small>` : ''}</p>
    <button class="btn main big" id="go" data-noconfirm>🗺️ 世界地図へ</button>
    ${typeof missions === 'function' ? `<button class="btn msbtn" id="ms" data-noconfirm>📋 今日の ミッション ${msCount()}/3</button>` : ''}
    <div class="row2"><button class="btn" id="zk" data-noconfirm>📖 ずかん</button><button class="btn" id="ach" data-noconfirm>🏅 じっせき</button></div>
    <div class="row2"><button class="btn" id="how" data-noconfirm>❓ あそびかた</button><button class="btn" id="keep" data-noconfirm>${S.id ? '☁️ ID ほぞん中' : '☁️ きろくの ほぞん'}</button></div>
    <p class="tlinks"><a href="vr.html?go=1" id="vrlink" hidden>🥽 VRで あそぶ</a><a href="#" id="upd">🔄 最新に こうしん</a><a href="#" id="about">データに ついて</a></p>
  </div>`, 'is-page');
  $('#go').onclick = () => { SE.play('start'); mapScreen(); };
  $('#zk').onclick = () => zukanTop(() => titleScreen());
  if ($('#ms')) $('#ms').onclick = () => missionBox(() => titleScreen());
  $('#ach').onclick = () => achScreen();
  $('#how').onclick = () => howScreen();
  $('#keep').onclick = () => keepScreen();
  $('#upd').onclick = e => { e.preventDefault(); appUpdate(); };
  $('#about').onclick = e => { e.preventDefault(); aboutScreen(); };
  // VRゴーグル(Meta Quest など)で ひらいた 時だけ VR の 入り口を 出す
  if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { const a = $('#vrlink'); if (ok && a) a.hidden = false; }).catch(() => {});
}
function howScreen() {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>あそびかた</b></div>
    <div class="howto">
      <p>🗺️ 世界地図を 2本の 指で 広げたり ちぢめたり できる。近づくと 小さい国の 国旗も 出てくるよ。</p>
      <p>👆 国旗か 国を おすと、その国が 光る。「つかまえる・つり・むしとり」から えらぼう。</p>
      <p>🎮 「つかまえる・つり・むしとり」の 中の ゲームは、生き物や 国の 気候(寒い・あつい・砂ばく)で かわる。ぜんぶで ${VAR_ORDER.length}しゅるい!</p>
      ${KIND_ORDER.map(k => `<p>${KIND[k].icon} <b>${KIND[k].name}</b>${k === 'hunt' ? '(ますいじゅうで ねむらせて つかまえる。けがは させないよ)' : ''}<br>${VAR_ORDER.filter(v => VAR[v].k === k).map(v => `${VAR[v].icon} ${VAR[v].name}: ${VAR[v].how}`).join('<br>')}</p>`).join('')}
      <p>📋 今日の ミッションが 毎日 3つ 出る。3つ ぜんぶ おえると じっせきと しょうごうが もらえるよ。</p>
      <p>🔍 まだ 見つけていない 生き物は ずかんで 黒い かげに なっている。おすと ヒントが 見られるよ。まだの 生き物ほど 出やすい!</p>
      <p>🏳️ その国の 生き物を ぜんぶ あつめると、国旗が もらえる。国旗の ずかんで 国旗の ゆらいが 読めるよ。</p>
      <p>🌍 生き物は、その国で 本当に 見つかった 記録が ある物だけ 出てくる。だから 国によって 数が ちがう。それが その国の こせい!</p>
    </div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
function aboutScreen() {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>データに ついて</b></div>
    <div class="howto">
      <p>🌍 <b>どの国に いるか</b>: GBIF(地球規模生物多様性情報機構)の 記録を 2026年12月に しらべた。1970年より 後の、その国の 野外の 記録が 3つ以上 ある 生き物を「その国に いる」と した。動物園・水族館の 記録は 数えない。</p>
      <p>🔬 名前は 種で しらべた。「カミキリムシ」のように なかまの 名前の 物は、日本で その名前で よばれる 代表の 種や 属・科で しらべた。</p>
      <p>🐮 家畜・ペットの 品種と、ぜつめつした 生き物は 入れていない。</p>
      <p>🖼️ 生き物の 絵: いらすとや</p>
      <p>🏳️ 国旗と ゆらい: Wikipedia(英語版「Flag of 〜」)と Wikimedia Commons</p>
      <p>🗺️ 地図: Natural Earth</p>
      <p>🥽 VRの 360°写真: Wikimedia Commons(Coyau / Domob / Daniel Schwen / Daniel Kraft、CC BY-SA)</p>
      <p class="kn" data-nofuri>版: ${typeof BUILD !== 'undefined' ? BUILD : '-'}</p>
      <p class="kn">国は 日本が みとめている 195か国と 日本・北朝鮮の 197か国(外務省の 一覧)。</p>
      ${MUSIC_CREDIT}
    </div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
// ===== じっせき [id, 絵, 名前, とりかた, 条件]
const nFlags = () => Object.keys(S.flags).length;
const nVisit = () => Object.keys(S.visit).length;
const gotIn = g => SP.filter(s => s.g === g && S.got[s.id]).length;
const flagsIn = r => CN.filter(x => x.region === r && S.flags[x.c]).length;
const visitIn = r => CN.filter(x => x.region === r && S.visit[x.c]).length;
const ACH = [
  ['g1', '🐾', 'はじめての 生き物', '生き物を 1しゅるい あつめる', () => gotCount() >= 1],
  ['g10', '🐾', 'いきもの はかせ 見ならい', '10しゅるい あつめる', () => gotCount() >= 10],
  ['g30', '🐾', 'いきもの はかせ', '30しゅるい あつめる', () => gotCount() >= 30],
  ['g60', '🦉', 'いきもの 大はかせ', '60しゅるい あつめる', () => gotCount() >= 60],
  ['g100', '🦉', '100しゅるい たっせい', '100しゅるい あつめる', () => gotCount() >= 100],
  ['g200', '🌟', '200しゅるい たっせい', '200しゅるい あつめる', () => gotCount() >= 200],
  ['g400', '🌟', '400しゅるい たっせい', '400しゅるい あつめる', () => gotCount() >= 400],
  ['gall', '👑', 'せかい いきもの マスター', 'ぜんぶの 生き物を あつめる', () => gotCount() >= SP.length],
  ['f1', '🏳️', 'はじめての 国旗', '国旗を 1まい もらう', () => nFlags() >= 1],
  ['f5', '🏳️', '国旗 コレクター', '国旗を 5まい もらう', () => nFlags() >= 5],
  ['f20', '🎌', '国旗 はかせ', '国旗を 20まい もらう', () => nFlags() >= 20],
  ['f50', '🎌', '国旗 大はかせ', '国旗を 50まい もらう', () => nFlags() >= 50],
  ['f100', '🏆', '国旗 100まい', '国旗を 100まい もらう', () => nFlags() >= 100],
  ['fall', '👑', 'せかいの 国旗 ぜんぶ', '197まい ぜんぶ もらう', () => nFlags() >= CN.length],
  ['v10', '✈️', 'たびびと', '10か国を おとずれる', () => nVisit() >= 10],
  ['v30', '✈️', 'せかい りょこう', '30か国を おとずれる', () => nVisit() >= 30],
  ['v100', '🧭', 'たんけん家', '100か国を おとずれる', () => nVisit() >= 100],
  ['vreg', '🌏', 'せかい 一周', '6つの 地いき ぜんぶで 国を おとずれる', () => REGION_ORDER.every(r => visitIn(r) > 0)],
  ['freg', '🌈', '6大陸の 国旗', '6つの 地いき ぜんぶで 国旗を もらう', () => REGION_ORDER.every(r => flagsIn(r) > 0)],
  ['jp', '🗾', 'ふるさとの 国旗', '日本の 国旗を もらう', () => !!S.flags.jp],
  ['kemono10', '🦁', 'けもの なかよし', 'けものを 10しゅるい あつめる', () => gotIn('kemono') >= 10],
  ['tori10', '🦅', 'とりの ともだち', '鳥を 10しゅるい あつめる', () => gotIn('tori') >= 10],
  ['hachu10', '🦎', 'は虫類 はかせ', 'は虫類・両生類を 10しゅるい あつめる', () => gotIn('hachu') >= 10],
  ['sakana10', '🐟', 'つり名人', '魚・海の 生き物を 10しゅるい あつめる', () => gotIn('sakana') >= 10],
  ['mushi10', '🐞', 'むしとり名人', '虫を 10しゅるい あつめる', () => gotIn('mushi') >= 10],
  ['kemono50', '🦁', 'どうぶつえん いらず', 'けものを 50しゅるい あつめる', () => gotIn('kemono') >= 50],
  ['sakana50', '🐋', '海の はかせ', '魚・海の 生き物を 50しゅるい あつめる', () => gotIn('sakana') >= 50],
  ['w50', '🎮', 'がんばりや', 'ミニゲームで 50回 せいこう', () => (S.stats.win || 0) >= 50],
  ['w200', '🎮', 'ミニゲームの たつじん', 'ミニゲームで 200回 せいこう', () => (S.stats.win || 0) >= 200],
  ['all3', '🎒', '3つの どうぐ', 'つかまえる・つり・むしとりを ぜんぶ せいこう', () => KIND_ORDER.every(k => (S.stats['w_' + k] || 0) > 0)],
  ['small', '🔍', 'ちいさな 国', 'バチカン・モナコ・ナウル・ツバル・サンマリノの どれかで 生き物を あつめる', () => ['va', 'mc', 'nr', 'tv', 'sm'].some(c => LIVES[c].some(has))],
  ['africa', '🦒', 'サバンナの 王', 'ライオン・キリン・アフリカゾウを あつめる', () => ['ライオン', 'キリン', 'アフリカゾウ'].every(n => SP.some(s => s.ja === n && S.got[s.id]))],
  ...VAR_ORDER.map(v => ['v_' + v, VAR[v].icon, VAR[v].name, `「${VAR[v].name}」で 生き物を つかまえる`, () => (S.stats['v_' + v] || 0) > 0]),
  ['vall', '🎪', 'あそびの たつじん', `${VAR_ORDER.length}しゅるいの ゲーム ぜんぶで つかまえる`, () => VAR_ORDER.every(v => (S.stats['v_' + v] || 0) > 0)],
  ['m1', '📋', 'はじめての ミッション', '今日の ミッションを 3つ ぜんぶ おえる', () => (S.stats.mday || 0) >= 1],
  ['m3', '🥉', 'たんけんたい 見ならい', '今日の ミッションを 3回 コンプする', () => (S.stats.mday || 0) >= 3],
  ['m7', '🥈', 'たんけんたい', '今日の ミッションを 7回 コンプする', () => (S.stats.mday || 0) >= 7],
  ['m30', '🏆', 'ベテラン たんけんたい', '今日の ミッションを 30回 コンプする', () => (S.stats.mday || 0) >= 30],
  ['home1', '🏠', 'おうち どうぶつえん', 'へやに 生き物を かざる', () => homeAll().some(i => i.k === 'sp' || (i.f || []).length)],
  ['aqua', '🐠', 'おうち アクアリウム', '水槽に 魚を 5ひき 入れる', () => homeAll().some(i => i.k === 'tank' && (i.f || []).length >= 5)],
  ['case1', '🦗', 'むしかご マスター', '飼育ケースに 生き物を 2ひき 入れる', () => homeAll().some(i => i.k === 'case' && (i.f || []).length >= 2)],
  ['yard1', '🐾', 'ぼくじょう づくり', '柵の 広場に 生き物を 入れる', () => homeAll().some(i => i.k === 'yard' && (i.f || []).length >= 1)],
  ['home10', '🏡', 'へやいっぱいの なかま', 'へやに 生き物を 10ぴき かざる', () => homeAll().reduce((n, i) => n + (i.k === 'sp' ? 1 : 0) + (i.f || []).length, 0) >= 10],
  ['id', '☁️', 'きろくを まもる', 'ID を きめて ネットに ほぞんする', () => !!S.id],
];
// へやに かざった 物(ぜんぶの へや。VR の home.js が つくる S.home.rooms)
const homeAll = () => S.home && S.home.rooms ? Object.values(S.home.rooms).flatMap(r => r.items || []) : [];
function checkAch() {
  for (const [id, icon, name, , ok] of ACH) if (!S.ach[id] && ok()) { S.ach[id] = today(); save(); toast(`🏅 じっせき「${name}」 ${icon}`); SE.play('star'); }
}
function achScreen() {
  const n = ACH.filter(a => S.ach[a[0]]).length;
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>じっせき</b><span class="pref">${n}/${ACH.length}</span></div>
    <div class="ach">${ACH.map(([id, icon, name, how]) => `<div class="arow ${S.ach[id] ? 'is-got' : ''}"><span class="ai">${S.ach[id] ? icon : '🔒'}</span><span><b>${esc(name)}</b><small>${esc(how)}${S.ach[id] ? `(${esc(S.ach[id])})` : ''}</small></span></div>`).join('')}</div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
