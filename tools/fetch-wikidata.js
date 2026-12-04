// 名前 → 日本語版Wikipediaの記事(リダイレクトをたどる) → Wikidata の学名(P225)・階級(P105)・GBIF ID(P846)
const fs = require('fs'), path = require('path');
const load = require('./load-hinaharu');
const OUT = path.join(__dirname, '..', 'research', 'wikidata.json');
const UA = { 'User-Agent': 'SekaiIkimonoFamilyGame/0.1 (personal non-commercial)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJ(u) { for (let k = 0; ; k++) { const r = await fetch(u, { headers: UA }); const tx = await r.text(); try { return JSON.parse(tx); } catch (e) { console.log('wait', k); await sleep(15000 * (k + 1)); } } }
(async () => {
  const sp = load();
  const extra = process.argv.slice(2); // 名前を直接指定して足す(「名前=記事名」)
  const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const todo = extra.length ? extra.map(x => x.split('=')) : [...new Set(sp.map(s => s.ja))].filter(n => !out[n]).map(n => [n, n]);
  for (let i = 0; i < todo.length; i += 45) {
    const b = todo.slice(i, i + 45);
    const j = await getJ('https://ja.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=' + encodeURIComponent(b.map(x => x[1]).join('|')));
    const map = {}; for (const x of [...(j.query.normalized || []), ...(j.query.redirects || [])]) map[x.from] = x.to;
    const pages = Object.values(j.query.pages);
    const qOf = {};
    for (const [n, art] of b) { let t = art; for (let k = 0; k < 4 && map[t]; k++) t = map[t]; const p = pages.find(p => p.title === t); qOf[n] = { t, q: p && p.pageprops && p.pageprops.wikibase_item }; }
    const ids = [...new Set(Object.values(qOf).map(x => x.q).filter(Boolean))];
    const w = ids.length ? await getJ('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks&sitefilter=enwiki&ids=' + ids.join('|')) : { entities: {} };
    for (const [n] of b) {
      const { t, q } = qOf[n]; const e = q && w.entities[q];
      if (!e) { out[n] = { miss: true, title: t }; continue; }
      const c = k => ((e.claims || {})[k] || []).map(x => x.mainsnak.datavalue && x.mainsnak.datavalue.value).filter(Boolean);
      out[n] = { q, title: t, en: e.sitelinks && e.sitelinks.enwiki ? e.sitelinks.enwiki.title : '', sci: c('P225')[0] || '', rank: (c('P105')[0] || {}).id || '', gbif: c('P846')[0] || '', p31: c('P31').map(v => v.id), p279: c('P279').map(v => v.id) };
    }
    fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write(i + ' ');
    await sleep(1500);
  }
  const v = Object.values(out); console.log('\n', v.length, 'miss', v.filter(x => x.miss).length, 'nogbif', v.filter(x => !x.miss && !x.gbif).length);
})();
