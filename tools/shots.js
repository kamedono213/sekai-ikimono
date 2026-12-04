// 3つの 画面サイズで 全部の 画面を 開いて、スクショと エラー・はみ出しを 調べる
// 実行: node serve.js を 起動して node tools/shots.js [webkit]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [['se2', 375, 553], ['sense9', 412, 760], ['big', 430, 740], ['land', 740, 360]];
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
const tag = process.argv[2] === 'webkit' ? 'wk-' : '';
(async () => {
  const b = await which.launch();
  const errors = [];
  for (const [name, w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
    await p.goto('http://localhost:5440/');
    await p.waitForTimeout(500);
    const fit = async label => {
      const r = await p.evaluate(() => {
        const de = document.documentElement, bad = [];
        document.querySelectorAll('#app *, .modal *').forEach(el => { const r = el.getBoundingClientRect(); if (el.closest('.mview') && !el.closest('.sheet, .zbtn')) return; if (r.width && (r.right > innerWidth + 1 || r.left < -1 || (getComputedStyle(el).position !== 'absolute' && r.bottom > innerHeight + 1 && !el.closest('.zbody')))) bad.push((el.className && el.className.baseVal === undefined ? el.className : el.tagName) || el.tagName); });
        return { sh: de.scrollHeight, ih: innerHeight, sw: de.scrollWidth, iw: innerWidth, bad: [...new Set(bad)].slice(0, 6) };
      });
      const over = r.sw > r.iw + 1 || r.sh > r.ih + 1 || r.bad.length;
      console.log(`${name} ${label}: h ${r.sh}/${r.ih} w ${r.sw}/${r.iw}${over ? ' はみ出し ' + r.bad.join(',') : ''}`);
    };
    const shot = async (label, fn, wait = 400) => { if (fn) await p.evaluate(fn); await p.waitForTimeout(wait); await p.screenshot({ path: path.join(OUT, `${tag}${name}-${label}.png`) }); await fit(label); };
    await shot('title');
    await shot('map', () => mapScreen());
    await shot('map-sel', () => mapScreen('ke'), 900);
    await shot('map-va', () => mapScreen('va'), 900);
    await shot('hunt', () => startGame('ke', 'hunt'), 1200);
    await shot('fish', () => startGame('jp', 'fish'), 1200);
    await shot('bug', () => startGame('jp', 'bug'), 1200);
    await shot('result', () => catchResult('jp', LIVES.jp[0], 'hunt'), 800);
    await shot('miss', () => missResult('jp', 'fish', 'うきが しずんだ時に おそう'));
    await shot('flagget', () => { mapScreen('jp'); flagGet(['jp']); }, 600);
    await p.evaluate(() => document.querySelectorAll('.modal').forEach(m => m.remove()));
    await shot('zukan', () => { ZK.tab = 'cty'; zukanTop(); });
    await shot('zukan-sp', () => { ZK.tab = 'sp'; zukanTop(); });
    await shot('zukan-flag', () => { ZK.tab = 'flag'; zukanTop(); });
    await shot('book', () => countryBook('jp', () => zukanTop()));
    await shot('detail', () => spDetail(LIVES.jp[0], LIVES.jp, () => zukanTop()));
    await shot('detail-lock', () => spDetail(LIVES.jp[5], LIVES.jp, () => zukanTop()));
    await shot('flagdetail', () => flagDetail('jp', () => zukanTop()));
    await shot('ach', () => achScreen());
    await shot('keep', () => keepScreen());
    await shot('how', () => howScreen());
    await shot('about', () => aboutScreen());
    await ctx.close();
  }
  console.log('errors', errors.length, errors.slice(0, 10).join('\n'));
  await b.close();
})();
