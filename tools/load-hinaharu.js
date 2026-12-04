// ひなはるコレクトの生き物データを読む(動物・鳥・魚・虫・は虫類両生類だけ)
const fs = require('fs'), path = require('path');
const HS = path.join(__dirname, '..', '..', 'HinaharuSafari', 'app');
module.exports = function load() {
  global.window = global.window || {};
  window.DECO_OF = () => null;
  for (const f of ['species.js', 'species2.js', 'species3.js', 'species4.js', 'species5.js', 'species6.js', 'species6b.js', 'species7.js', 'species8.js']) eval(fs.readFileSync(path.join(HS, 'data', f), 'utf8'));
  const KEEP = ['sakana', 'mushi', 'hachu', 'kemono', 'tori'];
  return window.SP_RAW.filter(r => KEEP.includes(r[2])).map(([id, ja, g, env, grade, map, food, size, place, fact, o]) => ({ id, ja, g, env, size, place, fact, t: (o && (o.t || o.q)) || '', img: path.join(HS, 'img', 'sp', id + '.webp') }));
};
