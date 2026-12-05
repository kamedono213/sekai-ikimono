// 15の ゲームと けっか・図鑑・あそびかた・じっせきが 画面3サイズ(+横)に 収まるか はかる。実行: node serve.js を 起動して node tools/fitcheck.js [webkit]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
(async () => {
  const b = await which.launch(); const errs = []; const bad = [];
  for (const [name, W, H] of [['se2', 375, 553], ['sense9', 412, 760], ['big', 430, 740], ['land', 740, 360]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5440/'); await p.waitForTimeout(500);
    const vs = await p.evaluate(() => VAR_ORDER);
    for (const v of vs) {
      await p.evaluate(v => { const k = VAR[v].k; const c = CN.find(x => LIVES[x.c].some(i => SP[i].kind === k)).c; startGame('jp', k, v); }, v);
      await p.waitForTimeout(700);
      const m = await p.evaluate(() => {
        const r = e => e && e.getBoundingClientRect();
        const t = r(document.querySelector('.gtitle')), h = r(document.querySelector('.ghud')), q = r(document.querySelector('#quit')), cv = r(document.querySelector('canvas.gcv')), hint = r(document.querySelector('.ghint'));
        const ti = document.querySelector('.gtitle');
        return { over: document.documentElement.scrollHeight - innerHeight, titleCut: ti.scrollWidth > ti.clientWidth + 1, overlap: t.right > h.left + 1, cvBottom: cv ? cv.bottom - innerHeight : 99, cvH: cv ? Math.round(cv.height) : 0, hintBottom: hint.bottom };
      });
      const prob = [];
      if (m.over > 1) prob.push('はみ出し' + m.over);
      if (m.titleCut) prob.push('見出し切れ');
      if (m.overlap) prob.push('見出しとHUDが重なる');
      if (m.cvBottom > 1) prob.push('キャンバスが下に はみ出す');
      if (m.cvH < 200) prob.push('キャンバスが小さい ' + m.cvH);
      if (prob.length) bad.push(`${name} ${v}: ${prob.join(' / ')}`);
      // けっか(ゲーム名つき)
      await p.evaluate(v => { const k = VAR[v].k; const s = LIVES.jp.find(i => SP[i].kind === k); catchResult('jp', s, k, v); document.querySelectorAll('.modal').forEach(x => x.remove()); }, v);
      await p.waitForTimeout(300);
      const o = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      if (o > 1) bad.push(`${name} けっか ${v}: はみ出し ${o}`);
    }
    await p.evaluate(() => { const s = LIVES.jp.find(i => S.got[SP[i].id]); spDetail(s, LIVES.jp, () => {}); });
    await p.waitForTimeout(300);
    const dv = await p.evaluate(() => document.querySelector('.dinfo:last-of-type') ? document.body.innerText.includes('つかまえた ゲーム') : false);
    if (!dv) bad.push(name + ' 図鑑に「つかまえた ゲーム」が 出ない');
    await p.screenshot({ path: `shots/fit-${name}-detail.png` });
    await p.evaluate(() => howScreen()); await p.waitForTimeout(300); await p.screenshot({ path: `shots/fit-${name}-how.png` });
    await p.evaluate(() => { startGame('jp', 'fish', 'f_kawa'); }); await p.waitForTimeout(700); await p.screenshot({ path: `shots/fit-${name}-game.png` });
    // ミッション・ヒント(いちばん 長い 文の 日を つかう)
    const over = () => p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const boxOut = () => p.evaluate(() => { const m = document.querySelector('.modal .mbox'); if (!m) return 'なし'; const r = m.getBoundingClientRect(); return r.top < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 ? 'はみ出し' : ''; });
    await p.evaluate(() => { S.stats.mday = 14; S.ms = { d: jstDay(), l: [{ t: 'rg', r: 'samerica', g: 'sakana', n: 1 }, { t: 'noflag', n: 1 }, { t: 'vars', n: 3 }], p: [1, 0, 2], v: [], ok: 0 }; titleScreen(); });
    await p.waitForTimeout(300); let o = await over(); if (o > 1) bad.push(name + ' タイトル: はみ出し ' + o);
    await p.screenshot({ path: `shots/fit-${name}-title.png` });
    await p.click('#ms'); await p.waitForTimeout(300); o = await boxOut(); if (o) bad.push(name + ' ミッションの 窓: ' + o);
    await p.screenshot({ path: `shots/fit-${name}-mission.png` }); await p.click('#mok');
    await p.evaluate(() => mapScreen('jp')); await p.waitForTimeout(500);
    const mp = await p.evaluate(() => { const a = document.querySelector('#msm').getBoundingClientRect(), z = document.querySelector('.zbtn').getBoundingClientRect(), mv = document.querySelector('#mv').getBoundingClientRect(); return { hit: a.right > z.left, out: a.top < mv.top || a.bottom > mv.bottom }; });
    if (mp.hit || mp.out) bad.push(name + ' 地図の 📋: ' + JSON.stringify(mp));
    await p.screenshot({ path: `shots/fit-${name}-map.png` });
    await p.evaluate(() => { const s = LIVES.ke.find(i => !S.got[SP[i].id] && SP[i].ja.length > 8) ?? LIVES.ke.find(i => !S.got[SP[i].id]); spDetail(s, LIVES.ke, () => {}); });
    await p.waitForTimeout(300); if (!(await p.evaluate(() => !!document.querySelector('.memo.hint')))) bad.push(name + ' ヒントが 出ない');
    await p.screenshot({ path: `shots/fit-${name}-hint.png` });
    // けっかに ミッション たっせいが 2行 出る時
    await p.evaluate(() => { S.ms = { d: jstDay(), l: [{ t: 'kind', k: 'hunt', n: 1 }, { t: 'rg', r: 'asia', g: 'kemono', n: 1 }, { t: 'vars', n: 3 }], p: [0, 0, 0], v: [], ok: 0 }; const s = LIVES.jp.find(i => SP[i].g === 'kemono' && SP[i].kind === 'hunt'); catchResult('jp', s, 'hunt', 'h_mori'); document.querySelectorAll('.modal').forEach(x => x.remove()); });
    await p.waitForTimeout(300); o = await over(); if (o > 1) bad.push(name + ' けっか(ミッション2つ): はみ出し ' + o);
    await p.screenshot({ path: `shots/fit-${name}-mresult.png` });
    await p.evaluate(() => { S.ms.p = [1, 1, 3]; S.ms.ok = 0; missionGet(); }); await p.waitForTimeout(300); o = await boxOut(); if (o) bad.push(name + ' コンプの 窓: ' + o);
    await p.screenshot({ path: `shots/fit-${name}-mget.png` });
    await p.evaluate(() => { localStorage.clear(); });
    await ctx.close();
  }
  console.log(bad.length ? bad.join('\n') : 'ぜんぶ 収まった'); console.log('errors', errs.length, errs.slice(0, 3).join('\n'));
  await b.close();
})();
