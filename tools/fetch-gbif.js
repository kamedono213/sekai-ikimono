// 生き物ごとに GBIF の国別の記録数を取る → research/gbif-country.json
// 数える記録: 1970年以降・位置の問題なし・occurrenceStatus=PRESENT・野外の記録(観察・標本・試料など)。
// 数えない記録: LIVING_SPECIMEN(動物園・水族館・飼育)、FOSSIL_SPECIMEN(化石)
const fs = require('fs'), path = require('path');
const TAX = path.join(__dirname, '..', 'research', 'taxa.json');
const OUT = path.join(__dirname, '..', 'research', 'gbif-country.json');
const UA = { 'User-Agent': 'SekaiIkimonoFamilyGame/0.1 (personal non-commercial)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BOR = ['HUMAN_OBSERVATION', 'OBSERVATION', 'MACHINE_OBSERVATION', 'PRESERVED_SPECIMEN', 'MATERIAL_SAMPLE', 'OCCURRENCE', 'MATERIAL_CITATION'];
async function getJ(u) { for (let k = 0; k < 6; k++) { try { const r = await fetch(u, { headers: UA }); if (r.ok) return await r.json(); } catch (e) { /* retry */ } await sleep(3000 * (k + 1)); } throw new Error('fail ' + u); }
(async () => {
  const taxa = JSON.parse(fs.readFileSync(TAX, 'utf8'));
  const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const keys = [...new Set(Object.values(taxa).flatMap(t => [t.key, t.minus]).filter(Boolean).map(String))].filter(k => !out[k]);
  console.log('todo', keys.length);
  let n = 0;
  const work = async () => { while (keys.length) { const k = keys.shift();
    const u = `https://api.gbif.org/v1/occurrence/search?taxonKey=${k}&limit=0&facet=country&facetLimit=300&occurrenceStatus=PRESENT&hasGeospatialIssue=false&year=1970,2026&` + BOR.map(b => 'basisOfRecord=' + b).join('&');
    const j = await getJ(u);
    const f = (j.facets[0] || { counts: [] }).counts; const o = {}; for (const c of f) o[c.name] = c.count;
    out[k] = { total: j.count, c: o };
    if (++n % 25 === 0) { fs.writeFileSync(OUT, JSON.stringify(out)); process.stdout.write(n + ' '); }
  } };
  await Promise.all([work(), work(), work(), work()]);
  fs.writeFileSync(OUT, JSON.stringify(out)); console.log('done', Object.keys(out).length);
})();
