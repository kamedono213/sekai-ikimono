// wikidata.json + taxon-fix.js → research/taxa.json (名前ごとの GBIF キー・学名・照合の単位)
const fs = require('fs'), path = require('path');
const load = require('./load-hinaharu');
const R = path.join(__dirname, '..', 'research');
const wd = JSON.parse(fs.readFileSync(path.join(R, 'wikidata.json'), 'utf8'));
const fix = require(path.join(R, 'taxon-fix.js'));
const OUT = path.join(R, 'taxa.json');
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const UA = { 'User-Agent': 'SekaiIkimonoFamilyGame/0.1 (personal non-commercial)' };
const RANK = { Q7432: 'SPECIES', Q34740: 'GENUS', Q68947: 'SUBSPECIES', Q35409: 'FAMILY', Q164280: 'SUBFAMILY' };
(async () => {
  const sp = load(); const out = {}; const bad = [];
  for (const s of sp) {
    const n = s.ja; if (out[n]) continue;
    let f = fix[n]; if (typeof f === 'string') f = { sci: f };
    if (f && f.skip) { out[n] = { skip: f.skip }; continue; }
    if (f) {
      const prev = old[n];
      if (prev && prev.how === 'fix' && prev.sci === f.sci && prev.key && !f.minus) { out[n] = Object.assign(prev, { only: f.only || undefined, region: f.region || undefined, note: f.note || undefined, free: f.free || undefined }); continue; }
      const rk = / /.test(f.sci) ? 'SPECIES' : /idae$/.test(f.sci) ? 'FAMILY' : /inae$/.test(f.sci) ? 'SUBFAMILY' : 'GENUS';
      let j = await (await fetch('https://api.gbif.org/v1/species/match?verbose=true&kingdom=Animalia&rank=' + rk + '&name=' + encodeURIComponent(f.sci), { headers: UA })).json();
      if (j.matchType !== 'EXACT') { const alt = (j.alternatives || []).find(a => a.canonicalName === f.sci && a.kingdom === 'Animalia' && a.rank === rk); if (alt) j = alt; else { bad.push(n + ' ' + f.sci + ' ' + j.matchType + ' ' + j.canonicalName); continue; } }
      
      const key = j.acceptedUsageKey || j.usageKey;
      out[n] = { sci: f.sci, key, rank: j.rank, gbifName: j.scientificName, how: 'fix', only: f.only, region: f.region, note: f.note, free: f.free };
      if (f.minus) { const m = await (await fetch('https://api.gbif.org/v1/species/match?verbose=true&kingdom=Animalia&name=' + encodeURIComponent(f.minus), { headers: UA })).json(); out[n].minus = m.usageKey; }
      continue;
    }
    const w = wd[n];
    if (!w || w.miss || !w.gbif || !RANK[w.rank]) { bad.push(n + ' (wikidata: ' + (w && (w.sci || w.title)) + ')'); continue; }
    out[n] = old[n] && old[n].how === 'wikidata' && old[n].q === w.q ? old[n] : { sci: w.sci, key: +w.gbif, rank: RANK[w.rank], how: 'wikidata', q: w.q };
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const c = {}; Object.values(out).forEach(o => { const k = o.skip ? 'skip' : o.rank; c[k] = (c[k] || 0) + 1; });
  console.log(c, '\nBAD', bad.length, bad.join('\n'));
})();
