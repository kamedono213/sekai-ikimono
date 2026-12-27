# せかい いきもの たんけん

世界地図から国をえらび、「つかまえる・つり・むしとり」のミニゲームで、その国に本当にいる生き物をあつめる家族用PWA。

- 公開: https://kamedono213.github.io/sekai-ikimono/
- 生き物の国データ: GBIF(1970年以降・野外記録3件以上)。手直しは `research/taxon-fix.js`
- 絵: いらすとや / 国旗と由来: Wikipedia・Wikimedia Commons / 地図: Natural Earth

## ミニゲーム(15しゅるい)
- 入口は「つかまえる・つり・むしとり」の3つ。中のゲームは 生き物(鳥か・海か川か・大きさ・虫の名前)と 国の気候(`src/vars.js` の CLIM: 寒い/砂ばく/熱帯/おだやか)で `varWeights` → `pickVariant` が えらぶ。前と同じゲームは 出にくい(おもみ×0.2)
- 一覧と遊び方は `VAR`(vars.js)。最初の3つは `src/games.js`、のこり12は `src/games2.js`(`GAME_OF`)。VR版も vars.js を 読むので、あとで VR のゲームを 同じ id で 足せる
- つかまえたゲームは セーブの `got[id].vs`(図鑑に 出る)、回数は `stats.v_<id>`(じっせき)

## つくり
- `src/*.js` → `node tools/assemble.js` → `app/app.js`
- データ: `tools/fetch-wikidata.js` → `build-taxa.js` → `check-keys.js` → `fetch-gbif.js` → `build-data.js`(`app/data/data.js`)
- 地図: `tools/build-map.js`(`app/data/world.js`)
- ふりがな: `node D:/onze.ltd/tools/furigana/make-furi.js .`(読みの直しは `furi-fix.json`)
- 公開: `node tools/build-pages.js` → `docs/` を push
- 確認: `node serve.js` のあと `tools/shots.js [webkit]`(画面サイズ) / `tools/taptest.js`(指タップ) / `tools/playtest.js`(最初の3ゲーム) / `tools/playtest2.js`(のこり12ゲーム、GDBG.cue を 見て おす 子どもボット) / `tools/fitcheck.js`(15ゲームが 3サイズ+横に 収まるか) / `tools/cloudtest.js`(IDほぞん)

## VR版(vr.html)
- 最初の画面はどの端末でもスマホ版。Quest のブラウザで https://kamedono213.github.io/sekai-ikimono/ を開くと、タイトルに「🥽 VRで あそぶ」が出る(vr.html?go=1)。vr.html を直接開くとスマホ版へ戻る
- `app/vr/*.js`(three.js r187 を `app/lib/` に同梱、ES モジュール)。土台は `app/vrbase.js`(core・logic・screens・cloud を assemble.js が束ねる。セーブは スマホ版と 同じ)
- 地球儀(globe.js、地図は `tools/build-globe.js` → `app/data/globe.js`)/ アクティブゲーム(games.js、360°写真は `app/pano/`、出典は CREDITS.txt)/ 部屋に よびだす(summon.js、immersive-ar + hit-test、なければ 高さ0の ゆか)
- パソコンで確認: `vr.html?iwer=1`(IWER = Meta Quest 3 のエミュレーター)。自動テスト `node tools/vrtest.js [hunt,fish,bug,ar]`(BASE=公開URL で 公開版も)

## まだの生き物の出やすさ・ヒント・今日のミッション(2026-12-05)
- **出やすさ**(`src/logic.js` chooseTarget): まだ持っていない生き物ほど出やすい。持っている数に合わせて重みを強め、最後の1しゅるいでも約半分は出る。持っている生き物が2回続いたら次は必ずまだの生き物(`S.dry`)。
- **ずかんのかげとヒント**: まだの生き物は黒いかげ(名前「？？？」)で出し、おすと「大きな ネコの なかま。🦁つかまえるで 出るよ」と大きさを出す。なかまの名前は GBIF の目・科から作る(`tools/fetch-taxo.js` → `research/taxo.json` → `tools/build-nakama.js` → `src/nakama.js`。答えそのものになる時は1つ上のなかまに)。
- **今日のミッション**(`src/mission.js`): 日本時間で毎日3つ。1つめは「地いき×グループ」、のこり2つは「行ったことのない国」「入口で3回」「つりで50cm以上」「はじめての生き物2しゅるい」「ちがうゲーム3しゅるい」から。同じ日はどのスマホでも同じ。進み具合は `S.ms`(IDのクラウド保存に入る)。ミッションに合う生き物は3回に2回その中から出す。3つぜんぶで `S.stats.mday`+1、しょうごうとじっせき(1・3・7・30回)。VR版はまだ使っていない。
- 確かめ: `node tools/missiontest.js [webkit]`(出やすさの数・かげとヒント・子どもボットでミッション達成・日がわり)。`tools/fitcheck.js` と `tools/taptest.js` にもミッションとヒントの画面を足した。

## BGM(2026-12-27)
- 11曲。`src/bgm.js`(スマホ版とVR版の両方)。場面: 地図3・つかまえる3・つり2・虫2・図鑑1。VRの場面は `app/vr/main.js` の `go` が `window.VR_SCENE` に入れる
- 曲のファイルは `bgm/`、曲名・作者・規約は `自作ゲーム\_BGM倉庫\曲一覧.md`。**ほかのゲームと同じ曲は使わない**。曲を足す・かえる時はその表も直す
- 同じ場面の曲をまぜて、続けて同じ曲を出さない。使う時に1曲ずつ読む(Service Worker の先読みには入れない・`/bgm/` は素通し)
- 点検は消音で(見本 `GensoApp\tools\pw.js`)
