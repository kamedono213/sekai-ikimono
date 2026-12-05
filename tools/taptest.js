// WebKit(iPhone)で、全部の 画面の ボタンが 指で おせるか(上に ほかの 物が かぶっていないか)を 調べ、実際に タップして 進めるかを 見る
// 実行: node serve.js を 起動して node tools/taptest.js [chromium]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const which = process.argv[2] === 'chromium' ? pw.chromium : pw.webkit;
(async () => {
  const b = await which.launch();
  for (const [W, H] of [[375, 553], [412, 760], [430, 740]]) {
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: which === pw.webkit });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:5440/'); await p.waitForTimeout(400);
    const log = [];
    const cover = async name => {
      const bad = await p.evaluate(() => [...document.querySelectorAll('#app button, #app a, .modal button, #leave-confirm button')].filter(el => { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight || x > innerWidth || x < 0) return false; if (el.closest('.zbody, .chips') && (y < el.closest('.zbody, .chips').getBoundingClientRect().top || y > el.closest('.zbody, .chips').getBoundingClientRect().bottom)) return false; const t = document.elementFromPoint(x, y); return t && !el.contains(t) && !t.closest('.pin')?.contains(el); }).map(el => el.id || el.className || el.textContent.slice(0, 8)));
      log.push(`${name}:${bad.length ? 'かぶり ' + bad.join(',') : 'OK'}`);
    };
    const tap = async sel => { await p.tap(sel); await p.waitForTimeout(350); };
    const where = async () => p.evaluate(() => (document.querySelector('.zhead b, .phead b, .gtitle, .title h1, .sname b, .result .say') || {}).textContent);
    await cover('title');
    // 今日の ミッション(タイトル と 地図)
    await tap('#ms'); await cover('mission'); log.push('ミッション窓=' + await p.evaluate(() => document.querySelectorAll('.mlist li').length)); await tap('#mok'); log.push('とじる=' + !(await p.$('.modal')));
    await tap('#go'); await cover('map');
    await tap('#msm'); await cover('map-mission'); await tap('#mok'); log.push('地図の📋=' + !(await p.$('.modal')) + ' ' + await p.textContent('#msm'));
    // 日本の ピンを タップ → パネル
    await tap('.pin[data-c="jp"]'); await cover('map-jp'); log.push('選んだ国=' + await p.textContent('.sname b'));
    await tap('#zin'); await tap('#zin'); await tap('#zout'); log.push('ピン数=' + await p.evaluate(() => document.querySelectorAll('.pin').length));
    // 国の 形を タップ(ピンのない 場所)
    const pt = await p.evaluate(() => { const el = document.querySelector('.cty[data-c="cn"]'); const r = el.getBoundingClientRect(); for (let i = 0; i < 400; i++) { const x = r.left + Math.random() * r.width, y = r.top + Math.random() * r.height; const t = document.elementFromPoint(x, y); if (t && t.dataset && t.dataset.c === 'cn' && t.tagName === 'path' && y > 60 && y < innerHeight - 260) return { x, y }; } return null; });
    if (pt) { await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(350); log.push('国の形タップ=' + await p.textContent('.sname b')); } else log.push('国の形タップ=場所なし');
    // ゲームを はじめて、やめる(確認が 出る)
    await tap('.kbtn[data-k="hunt"]'); await cover('game');
    await tap('#quit'); log.push('やめる確認=' + await p.isVisible('#leave-confirm')); await cover('confirm');
    await tap('#leave-confirm [data-a="no"]'); log.push('つづける=' + !!(await p.$('.gwrap')));
    // スマホの 戻る
    await p.goBack().catch(() => {}); await p.waitForTimeout(400); log.push('戻る操作の確認=' + await p.isVisible('#leave-confirm'));
    await tap('#leave-confirm [data-a="yes"]'); log.push('地図へ=' + !!(await p.$('.mview')));
    for (const k of ['fish', 'bug']) { await p.evaluate(() => document.querySelector('.kbtn') || mapScreen('jp')); await tap(`.kbtn[data-k="${k}"]`); await cover('game-' + k); await tap('#quit'); await tap('#leave-confirm [data-a="yes"]'); }
    // ずかん
    await tap('#zk'); await cover('zukan');
    await tap('.chip[data-r="africa"]'); await tap('.book[data-c="ke"]'); await cover('book'); log.push('本=' + await where());
    await tap('.chip[data-k="fish"]'); await tap('.card'); await cover('detail'); log.push('くわしく=' + await where());
    log.push('ヒント=' + await p.evaluate(() => { const h = document.querySelector('.memo.hint'); return h ? h.textContent.replace(/s+/g, ' ').slice(0, 40) : 'なし'; }));
    await tap('#next'); log.push('つぎ=' + await where());
    await tap('.wf'); await cover('book2'); log.push('すむ国→本=' + await where());
    await tap('#back'); await tap('#back'); await tap('#back');
    await tap('.ztab[data-t="sp"]'); await cover('zukan-sp'); await tap('.chip[data-g="tori"]'); await tap('.card'); await cover('detail-sp'); await tap('#back');
    await tap('.ztab[data-t="flag"]'); await cover('zukan-flag'); await tap('.fcard'); await cover('flag'); log.push('国旗=' + await where());
    await tap('#go'); log.push('国旗→地図=' + await p.textContent('.sname b'));
    await tap('#back'); await cover('title2');
    for (const id of ['ach', 'how', 'keep']) { await tap('#' + id); await cover(id); await tap('#back'); }
    await tap('#about'); await cover('about'); await tap('#back');
    await tap('#upd'); await cover('upd-ask'); await tap('#askN'); log.push('こうしんやめる=' + !(await p.$('.modal')));
    console.log(`${which.name()} ${W}x${H}\n  ` + log.join('\n  ') + '\n  ' + (errs.length ? 'ERR ' + errs.join(' / ') : 'エラーなし'));
    await c.close();
  }
  await b.close();
})();
