// 🔄 こうしん の 点検
//  node tools/updtest.js vr   … ローカル(IWER): VR の 中の 札の 🔄 → VR が おわって 読みなおし、VR の 入口に もどる(go=1 が のこる)
//  node tools/updtest.js old  … 公開版: 古い 控え(サービスワーカー)が 入った ブラウザで 入口の 🔄 → 新しい 版の js に なる
//    PROFILE= の フォルダに 古い 版を 入れておく(1回目: STEP=prime で 開くだけ、公開した あとに STEP=check)
// BASE= で ひなはるコレクトVR(http://localhost:5441/ や https://hinaharu-collect-vr.web.app/)も ためせる
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const mode = process.argv[2] || 'vr';
const HC = (process.env.BASE || '').includes('hinaharu') || (process.env.BASE || '').includes('5441');
const BASE = process.env.BASE || (mode === 'vr' ? 'http://localhost:5440/' : 'https://kamedono213.github.io/sekai-ikimono/');
const ENTRY = HC ? BASE : BASE + 'vr.html?go=1';
(async () => {
  const log = (...a) => console.log(...a);
  if (mode === 'vr') {
    const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const sleep = ms => p.waitForTimeout(ms);
    await p.goto(ENTRY + (ENTRY.includes('?') ? '&' : '?') + 'iwer=1'); await sleep(2500);
    log('入口の 版', HC ? await p.evaluate(() => BUILD) : await p.textContent('#ver'));
    await p.evaluate(() => { window.T = { pose(side, from, dir) { const c = xrDevice.controllers[side]; c.position.set(...from); let d = dir.slice(); const L = Math.hypot(...d); d = d.map(v => v / L); const a = [0, 0, -1]; const dot = -d[2]; let q; if (dot < -0.9999) q = [0, 1, 0, 0]; else { q = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0], 1 + dot]; const n = Math.hypot(...q); q = q.map(v => v / n); } c.quaternion.set(...q); }, aim(side, t, from = [0.22, 1.3, -0.15]) { T.pose(side, from, [t[0] - from[0], t[1] - from[1], t[2] - from[2]]); }, btn(side, id, v) { xrDevice.controllers[side].updateButtonValue(id, v); } }; });
    await p.evaluate(() => { window.__old = 1; }); await p.click('#vr'); await sleep(2500);
    const btn = async (panel, id) => { const w = await p.evaluate(([panel, id]) => { const P = VDBG.panels.find(x => x.name === panel); const B = P && P.btns.find(x => x.id === id); return B && B.w; }, [panel, id]); if (!w) return false; await p.evaluate(w => T.aim('right', w), w); await sleep(200); await p.evaluate(() => T.btn('right', 'trigger', 1)); await sleep(120); await p.evaluate(() => T.btn('right', 'trigger', 0)); await sleep(400); return true; };
    log('札の 🔄', await btn('hud', 'upd'));
    log('はい', await btn('confirm', 'yes'));
    await p.waitForFunction(() => !window.__old, null, { timeout: 15000 }).catch(() => {}); await sleep(1500);
    const url = p.url(), toast = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ')); log('読みなおした 先', url, 'おしらせ', toast);
    const ok = await p.evaluate(() => !window.__old) && /最新/.test(toast) && (HC || (/vr\.html/.test(url) && await p.$('#myroom') !== null));
    log('結果', ok ? 'OK' : 'NG', 'エラー', errs.length ? errs.slice(0, 4) : 'なし');
    await b.close(); return;
  }
  // old: 古い 控えの 入った ブラウザ
  const prof = process.env.PROFILE; if (!prof) throw new Error('PROFILE= が いる');
  const ctx = await pw.chromium.launchPersistentContext(prof, { args: ['--enable-unsafe-swiftshader'] });
  const p = ctx.pages()[0] || await ctx.newPage(); const sleep = ms => p.waitForTimeout(ms);
  const ver = async () => HC ? await p.evaluate(() => typeof BUILD !== 'undefined' ? BUILD : null) : await p.evaluate(() => typeof BUILD !== 'undefined' ? BUILD : (document.querySelector('#ver') || {}).textContent || null);
  const mainV = async () => p.evaluate(() => performance.getEntriesByType('resource').map(e => e.name).filter(n => /vr\/main\.js/.test(n)).pop() || null);
  await p.goto(ENTRY); await sleep(4000);
  if (process.env.STEP === 'prime') { await p.reload(); await sleep(3000); log('古い 版を 入れた', await ver(), await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)); await ctx.close(); return; }
  log('開いた 時の 版(古い かも)', await ver(), await mainV());
  if (HC) { await p.click('#upd'); } else { await p.click('#upd'); }
  await sleep(400); await p.click('#askY'); await p.waitForURL(/[?&]u=/, { timeout: 15000 }).catch(() => {}); await sleep(5000);
  const after = await ver(), mv = await mainV();
  log('こうしん後の 版', after, mv, p.url());
  log('期待する 版', process.env.WANT || '(なし)');
  log('結果', process.env.WANT ? (String(after).includes(process.env.WANT) ? 'OK' : 'NG') : '-');
  await ctx.close();
})();
