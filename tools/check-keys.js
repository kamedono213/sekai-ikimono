// Wikidata から来た GBIF 番号を、GBIF の「正式な名前(accepted)」の番号に そろえる
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '..', 'research', 'taxa.json');
const t = JSON.parse(fs.readFileSync(F, 'utf8'));
const UA = { 'User-Agent': 'SekaiIkimonoFamilyGame/0.1 (personal non-commercial)' };
(async () => {
  const todo = Object.entries(t).filter(([n, o]) => o.how === 'wikidata' && !o.checked);
  let ch = [];
  const work = async () => { while (todo.length) { const [n, o] = todo.shift();
    const j = await (await fetch(`https://api.gbif.org/v1/species/${o.key}`, { headers: UA })).json().catch(() => ({}));
    let acc = j.acceptedKey || (j.taxonomicStatus === 'ACCEPTED' ? j.key : null);
    if (!acc || j.taxonomicStatus === 'DOUBTFUL') { const m = await (await fetch('https://api.gbif.org/v1/species/match?kingdom=Animalia&name=' + encodeURIComponent(o.sci), { headers: UA })).json(); if (m.matchType === 'EXACT') acc = m.acceptedUsageKey || m.usageKey; }
    if (acc && acc !== o.key) { ch.push(`${n} ${o.key}->${acc} ${j.taxonomicStatus || '?'}`); o.oldKey = o.key; o.key = acc; }
    o.checked = 1;
  } };
  await Promise.all([work(), work(), work(), work(), work()]);
  fs.writeFileSync(F, JSON.stringify(t, null, 1));
  console.log(ch.length, ch.join('\n'));
})();
