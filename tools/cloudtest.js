// ID 保存の 通し確認: ID を きめる → 別の 端末で ログイン → 最新に こうしん → 記録が のこるか。さいごに テストの ID を 消す
// 実行: node serve.js を 起動して node tools/cloudtest.js
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const ID = 'zztest' + Math.random().toString(36).slice(2, 6);
(async () => {
  const b = await pw.chromium.launch(), errs = [];
  const A = await (await b.newContext({ viewport: { width: 375, height: 553 } })).newPage(); A.on('pageerror', e => errs.push('A ' + e.message));
  await A.goto('http://localhost:5440/'); await A.waitForTimeout(300);
  await A.evaluate(() => { S.got[SP[0].id] = { n: 1, d: '2026-12-04', c: 'jp' }; save(); keepScreen(); });
  await A.fill('#nid', ID); await A.click('#mkid'); await A.waitForTimeout(4000);
  console.log('A 保存:', await A.evaluate(() => [S.id, !!S.cloudAt, document.getElementById('kmsg').textContent]));
  const B = await (await b.newContext({ viewport: { width: 375, height: 553 } })).newPage(); B.on('pageerror', e => errs.push('B ' + e.message));
  await B.goto('http://localhost:5440/'); await B.waitForTimeout(300);
  await B.evaluate(() => keepScreen()); await B.fill('#lid', ID); await B.click('#login'); await B.waitForTimeout(2500);
  await B.click('#askY'); await B.waitForTimeout(3000);
  console.log('B ログイン:', await B.evaluate(() => [S.id, !!S.got[SP[0].id], document.getElementById('kmsg').textContent]));
  // B で 最新に こうしん
  await B.evaluate(() => titleScreen()); await B.click('#upd'); await B.click('#askY');
  await B.waitForURL(/\?u=/, { timeout: 20000 }).catch(() => {}); await B.waitForTimeout(2500);
  console.log('B こうしん後:', await B.evaluate(() => [S.id, !!S.got[SP[0].id], location.search, (document.querySelector('.toast') || {}).textContent]));
  // A は ほかの 端末が あとで 保存したので 自動保存を やめるはず
  await A.evaluate(() => { bump('plays'); }); await A.evaluate(() => CLOUD.save()); await A.waitForTimeout(1500);
  console.log('A 自動保存とめた:', await A.evaluate(() => S.id === null));
  // テストの ID を 消す
  const ok = await B.evaluate(async id => { const r = await fetch(`${FB.db}/sekaiSaves/${encodeURIComponent(id)}.json?auth=${await fbAuth()}`, { method: 'DELETE' }); return r.ok; }, ID);
  console.log('テストID 削除:', ok, ID);
  console.log(errs.length ? 'ERRORS ' + errs.join(' / ') : 'エラーなし');
  await b.close();
})();
