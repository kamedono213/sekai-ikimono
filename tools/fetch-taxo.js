// 生き物ごとの 目(もく)・科(か) を GBIF から とる → research/taxo.json(ずかんの ヒント「○○の なかま」に つかう)
// 実行: node tools/fetch-taxo.js(とり終えた物は とばす)
const fs = require('fs'), path = require('path');
global.window = {}; require('../app/data/data.js');
const OUT = path.join(__dirname, '../research/taxo.json');
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const UA = { 'User-Agent': 'SekaiIkimonoFamilyGame/0.1 (personal non-commercial)' };
(async () => {
  const todo = window.SK.S.filter(s => !out[s[0]]);
  let i = 0;
  const work = async () => {
    while (i < todo.length) {
      const s = todo[i++];
      try {
        const j = await (await fetch('https://api.gbif.org/v1/species/match?kingdom=Animalia&name=' + encodeURIComponent(s[8]), { headers: UA })).json();
        out[s[0]] = { cls: j.class || '', ord: j.order || '', fam: j.family || '', gen: j.genus || '' };
      } catch (e) { console.log('ng', s[0], e.message); }
    }
  };
  await Promise.all([1, 2, 3, 4].map(work));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 0));
  console.log('done', Object.keys(out).length);
})();
