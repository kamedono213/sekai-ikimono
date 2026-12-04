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
