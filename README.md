# せかい いきもの たんけん

世界地図から国をえらび、「つかまえる・つり・むしとり」のミニゲームで、その国に本当にいる生き物をあつめる家族用PWA。

- 公開: https://kamedono213.github.io/sekai-ikimono/
- 生き物の国データ: GBIF(1970年以降・野外記録3件以上)。手直しは `research/taxon-fix.js`
- 絵: いらすとや / 国旗と由来: Wikipedia・Wikimedia Commons / 地図: Natural Earth

## つくり
- `src/*.js` → `node tools/assemble.js` → `app/app.js`
- データ: `tools/fetch-wikidata.js` → `build-taxa.js` → `check-keys.js` → `fetch-gbif.js` → `build-data.js`(`app/data/data.js`)
- 地図: `tools/build-map.js`(`app/data/world.js`)
- ふりがな: `node D:/onze.ltd/tools/furigana/make-furi.js .`(読みの直しは `furi-fix.json`)
- 公開: `node tools/build-pages.js` → `docs/` を push
- 確認: `node serve.js` のあと `tools/shots.js [webkit]`(画面サイズ) / `tools/taptest.js`(指タップ) / `tools/playtest.js`(ミニゲーム) / `tools/cloudtest.js`(IDほぞん)

## VR版(vr.html)
- 最初の画面はどの端末でもスマホ版。Quest のブラウザで https://kamedono213.github.io/sekai-ikimono/ を開くと、タイトルに「🥽 VRで あそぶ」が出る(vr.html?go=1)。vr.html を直接開くとスマホ版へ戻る
- `app/vr/*.js`(three.js r187 を `app/lib/` に同梱、ES モジュール)。土台は `app/vrbase.js`(core・logic・screens・cloud を assemble.js が束ねる。セーブは スマホ版と 同じ)
- 地球儀(globe.js、地図は `tools/build-globe.js` → `app/data/globe.js`)/ アクティブゲーム(games.js、360°写真は `app/pano/`、出典は CREDITS.txt)/ 部屋に よびだす(summon.js、immersive-ar + hit-test、なければ 高さ0の ゆか)
- パソコンで確認: `vr.html?iwer=1`(IWER = Meta Quest 3 のエミュレーター)。自動テスト `node tools/vrtest.js [hunt,fish,bug,ar]`(BASE=公開URL で 公開版も)
