// VR の 地球儀用の 地図 → app/data/globe.js
// 正距円筒図法(よこ2048×たて1024、経度-180〜180・緯度90〜-90)の path。小さい国は 点も つける
const fs = require('fs'), path = require('path');
const d3 = require('d3-geo'), topojson = require('topojson-client'), simp = require('topojson-simplify');
const KK = path.join(__dirname, '..', '..', 'KokkiKentei');
const master = require(path.join(KK, 'data', 'countries-master.js'));
const topo0 = JSON.parse(fs.readFileSync(path.join(KK, 'research', 'countries-50m.json'), 'utf8'));
const topo = simp.simplify(simp.presimplify(topo0), 0.0015);
const W = 2048, H = 1024;
const numToIso = {}; master.forEach(m => { numToIso[m[1]] = m[0]; });
const nameToIso = { 'Kosovo': 'xk', 'N. Cyprus': 'cy', 'Somaliland': 'so' };
const feats = topojson.feature(topo, topo.objects.countries).features.filter(f => f.id !== '010');
feats.forEach(f => { f.iso = numToIso[f.id] || nameToIso[f.properties.name] || null; });
const proj = d3.geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]).precision(0.5);
const pth = d3.geoPath(proj).digits(1);
const out = { W, H, c: {}, other: [] };
const world = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app', 'data', 'world.js'), 'utf8').replace(/^window.WORLD=/, '').replace(/;\s*$/, ''));
for (const f of feats) {
  const d = pth(f); if (!d) continue;
  if (!f.iso) { out.other.push(d); continue; }
  const o = out.c[f.iso] || (out.c[f.iso] = { d: '', a: 0 });
  o.d += d; o.a += d3.geoArea(f);
}
for (const [iso, w] of Object.entries(world.c)) {
  const o = out.c[iso] || (out.c[iso] = { d: '', a: 0 });
  o.ll = w.ll; o.a = +(o.a * 1e4).toFixed(2);
  if (o.a < 0.6) { const [x, y] = proj(w.ll); o.dot = [+x.toFixed(1), +y.toFixed(1)]; } // 小さい国は 点で 見えるように
}
const js = 'window.GLOBE=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'app', 'data', 'globe.js'), js);
console.log('globe.js', js.length, 'countries', Object.keys(out.c).length, 'dots', Object.values(out.c).filter(o => o.dot).length);
