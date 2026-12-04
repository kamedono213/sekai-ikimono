// 世界地図(Natural Earth 50m = 国旗検定の research/countries-50m.json)→ app/data/world.js
// 平面に投影した形(SVGの path)と、国旗ピンの位置・面積をつくる。VR の地球儀用に、経度緯度の中心も残す
const fs = require('fs'), path = require('path');
const d3 = require('d3-geo'), topojson = require('topojson-client'), simp = require('topojson-simplify');
const KK = path.join(__dirname, '..', '..', 'KokkiKentei');
const master = require(path.join(KK, 'data', 'countries-master.js'));
const topo0 = JSON.parse(fs.readFileSync(path.join(KK, 'research', 'countries-50m.json'), 'utf8'));
const topo = simp.simplify(simp.presimplify(topo0), 0.0015);
const W = 1000, H = 520;
const numToIso = {}; master.forEach(m => { numToIso[m[1]] = m[0]; });
const nameToIso = { 'Kosovo': 'xk', 'N. Cyprus': 'cy', 'Somaliland': 'so' };
const fc = topojson.feature(topo, topo.objects.countries);
const feats = fc.features.filter(f => f.id !== '010');
feats.forEach(f => { f.iso = numToIso[f.id] || nameToIso[f.properties.name] || null; });
const proj = d3.geoNaturalEarth1().rotate([-150, 0]);
proj.fitExtent([[4, 4], [W - 4, H - 4]], { type: 'FeatureCollection', features: feats });
const pth = d3.geoPath(proj).digits(1);
const out = { W, H, c: {}, other: [] };
const polysOf = f => f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(c => ({ type: 'Polygon', coordinates: c })) : [f.geometry];
for (const f of feats) {
  const d = pth(f); if (!d) continue;
  if (!f.iso) { out.other.push(d); continue; }
  const o = out.c[f.iso] || (out.c[f.iso] = { d: '', a: 0, best: -1 });
  o.d += d;
  o.a += pth.area(f);
  for (const p of polysOf(f)) { const a = pth.area(p); if (a > o.best) { o.best = a; const [x, y] = pth.centroid(p); const b = pth.bounds(p); o.x = +x.toFixed(1); o.y = +y.toFixed(1); o.b = b.flat().map(v => +v.toFixed(1)); o.ll = d3.geoCentroid(p).map(v => +v.toFixed(2)); } }
}
// 地図データにない国(ツバル)は首都の位置に点
const pts = { tv: [179.19, -8.52] };
for (const [iso, ll] of Object.entries(pts)) if (!out.c[iso]) { const [x, y] = proj(ll); out.c[iso] = { d: '', a: 0.01, x: +x.toFixed(1), y: +y.toFixed(1), b: [x - 1, y - 1, x + 1, y + 1], ll }; }
// ピンの位置の手直し(本土の重心が海や別の国に落ちる国)
for (const o of Object.values(out.c)) { o.a = +o.a.toFixed(3); delete o.best; }
const missing = master.filter(m => !out.c[m[0]]).map(m => m[0]);
const js = 'window.WORLD=' + JSON.stringify(out) + ';\n';
fs.mkdirSync(path.join(__dirname, '..', 'app', 'data'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'app', 'data', 'world.js'), js);
console.log('world.js', js.length, 'countries', Object.keys(out.c).length, 'missing', missing, 'other', out.other.length);
const small = Object.entries(out.c).sort((a, b) => a[1].a - b[1].a).slice(0, 25).map(([k, v]) => k + ':' + v.a); console.log(small.join(' '));
