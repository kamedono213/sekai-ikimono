// VR版を パソコンで ためす: IWER(Meta Quest 3 の まね)で コントローラーを うごかし、地球儀・3つの ゲーム・よびだし を 通す
// 実行: node serve.js を 起動して node tools/vrtest.js [hunt,fish,bug,ar]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots/vr'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[2] ? process.argv[2].split(',') : null;
const want = k => !ONLY || ONLY.includes(k);
(async () => {
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const log = (...a) => console.log(...a);
  const sleep = ms => p.waitForTimeout(ms);
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const BASE = process.env.BASE || 'http://localhost:5440/'; await p.goto(BASE + 'vr.html?iwer=1'); await sleep(2000);
  // ページの 中の 道具: コントローラーを ある 点に 向ける・トリガー・グリップ
  await p.evaluate(() => {
    window.T = {
      pose(side, from, dir) {
        const c = xrDevice.controllers[side]; c.position.set(from[0], from[1], from[2]);
        let d = dir ? dir.slice() : [0, 0, -1]; const L = Math.hypot(...d); d = d.map(v => v / L);
        const a = [0, 0, -1]; const dot = a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
        let q; if (dot < -0.9999) q = [0, 1, 0, 0]; else { const cx = a[1] * d[2] - a[2] * d[1], cy = a[2] * d[0] - a[0] * d[2], cz = a[0] * d[1] - a[1] * d[0]; q = [cx, cy, cz, 1 + dot]; const n = Math.hypot(...q); q = q.map(v => v / n); }
        c.quaternion.set(q[0], q[1], q[2], q[3]);
      },
      aim(side, target, from = [side === 'right' ? 0.22 : -0.22, 1.3, -0.15]) { T.pose(side, from, [target[0] - from[0], target[1] - from[1], target[2] - from[2]]); },
      btn(side, id, v) { xrDevice.controllers[side].updateButtonValue(id, v); },
    };
  });
  const vd = () => p.evaluate(() => window.VDBG ? JSON.parse(JSON.stringify(VDBG)) : null);
  const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const d = await vd(); if (d && fn(d)) return d; await sleep(80); } return null; };
  const press = async (side = 'right', hold = 120) => { await p.evaluate(s => T.btn(s, 'trigger', 1), side); await sleep(hold); await p.evaluate(s => T.btn(s, 'trigger', 0), side); await sleep(150); };
  const btnPos = (d, panel, id) => { const P = d.panels.find(x => x.name === panel); const B = P && P.btns.find(x => x.id === id); return B && B.w; };
  async function pressBtn(panel, id, side = 'right') {
    const d = await waitFor(d => btnPos(d, panel, id), 5000); if (!d) { log('  ボタンなし', panel, id); return false; }
    await p.evaluate(([s, w]) => T.aim(s, w), [side, btnPos(d, panel, id)]); await sleep(150); await press(side); await sleep(250); return true;
  }
  const res = {};
  // ===== 地球儀
  await p.click('#vr');
  let d = await waitFor(d => d.scene === 'globe');
  log('地球儀に 入った', !!d, 'パネル', d && d.panels.map(x => x.name).join(','));
  await pressBtn('help', 'close');
  // 日本を ねらって えらぶ
  const jp = await p.evaluate(() => VTEST.countryWorld('jp'));
  await p.evaluate(w => T.aim('right', w), jp); await sleep(300);
  d = await vd(); log('ねらった国(ホバー)=', d.hover);
  await press(); d = await waitFor(d => d.sel === 'jp', 3000); log('えらんだ国=', d && d.sel); res.select = !!d;
  await sleep(800); await shot('globe-jp');
  // グリップで まわす
  const y0 = (await vd()).yaw;
  await p.evaluate(() => T.btn('left', 'squeeze', 1));
  for (let i = 0; i <= 10; i++) { await p.evaluate(k => T.pose('left', [-0.3 + k * 0.03, 1.3, -0.3]), i); await sleep(40); }
  await p.evaluate(() => T.btn('left', 'squeeze', 0)); await sleep(500);
  const y1 = (await vd()).yaw; log('グリップで まわした yaw', y0, '→', y1); res.rotate = Math.abs(y1 - y0) > 0.3;
  // 日本に もどす(パネルは えらんだ まま)
  async function startGame(kind) {
    d = await waitFor(d => d.scene === 'globe', 8000);
    await waitFor(d => d.sel === 'jp' || true, 100);
    if ((await vd()).sel !== 'jp') { const w = await p.evaluate(() => VTEST.countryWorld('jp')); await p.evaluate(w => T.aim('right', w), w); await sleep(200); await press(); await sleep(1500); }
    await pressBtn('info', kind);
    return waitFor(d => d.scene === 'game' && d.game === kind, 8000);
  }
  // やめる → かくにん → つづける
  async function quitCheck() {
    await pressBtn('ghud', 'quit'); d = await waitFor(d => d.panels.some(x => x.name === 'confirm'), 3000); const shown = !!d;
    await pressBtn('confirm', 'no'); d = await vd(); return shown && d.scene === 'game';
  }
  async function afterResult(name) {
    d = await waitFor(d => d.panels.some(x => x.name === 'result'), 12000); res[name + '_result'] = !!d;
    await sleep(800); await shot(name + '-result');
    if (d && d.panels.some(x => x.name === 'flag')) { await shot(name + '-flag'); await pressBtn('flag', 'ok'); }
    await pressBtn('result', 'globe');
  }
  // ===== つかまえる(ますいじゅう)
  if (want('hunt')) {
    d = await startGame('hunt'); log('つかまえる 開始', !!d);
    res.hunt_quitConfirm = await quitCheck();
    const t0 = Date.now(); let shots = 0, snap = false;
    while (Date.now() - t0 < 50000) {
      d = await vd(); if (!d || d.scene !== 'game') break;
      if (d.phase === 'win' || d.phase === 'lose') break;
      if (d.phase === 'play' && d.rest > 0.5) { await p.evaluate(w => T.aim('right', w), d.an); await sleep(450); const d2 = await vd(); await p.evaluate(w => T.aim('right', w), d2.an); if (!snap) { await shot('hunt-aim'); snap = true; } await press('right', 80); shots++; await sleep(600); }
      else if (d.phase === 'sleep') { await sleep(1200); await shot('hunt-sleep'); const d2 = await vd(); await p.evaluate(w => T.aim('right', w), d2.an); await sleep(100); await press('right', 80); await sleep(300); }
      else await sleep(60);
    }
    d = await vd(); log('つかまえる:', d.phase, 'うった', shots, '回', ((Date.now() - t0) / 1000).toFixed(1) + '秒'); res.hunt = d.phase === 'win';
    await afterResult('hunt');
  }
  // ===== つり
  if (want('fish')) {
    d = await startGame('fish'); log('つり 開始', !!d);
    await p.evaluate(() => T.pose('right', [0.25, 1.2, 0.1])); await sleep(300);
    const t0 = Date.now(); let casts = 0, pulls = 0, snapB = false, snapR = false;
    while (Date.now() - t0 < 60000) {
      d = await vd(); if (!d || d.scene !== 'game' || d.phase === 'win' || d.phase === 'lose') break;
      if (d.fp === 'ready') { // トリガーを おしたまま 前に ふって はなす
        await p.evaluate(() => { T.pose('right', [0.25, 1.15, 0.15]); T.btn('right', 'trigger', 1); }); await sleep(250);
        for (let i = 1; i <= 6; i++) { await p.evaluate(k => T.pose('right', [0.25, 1.15 + k * 0.08, 0.15 - k * 0.14], [0, 0.3 + k * 0.1, -1]), i); await sleep(16); }
        await p.evaluate(() => T.btn('right', 'trigger', 0)); casts++; await sleep(400);
        await p.evaluate(() => T.pose('right', [0.25, 1.3, -0.2])); await sleep(200);
      } else if (d.fp === 'bite') {
        if (!snapB) { await shot('fish-bite'); snapB = true; }
        await sleep(300);
        for (let i = 1; i <= 5; i++) { await p.evaluate(k => T.pose('right', [0.25, 1.3 + k * 0.08, -0.2]), i); await sleep(16); }
        pulls++; await sleep(300); await p.evaluate(() => T.pose('right', [0.25, 1.3, -0.2])); await sleep(150);
      } else if (d.fp === 'reel') {
        if (!snapR && d.gauge > 40) { await shot('fish-reel'); snapR = true; }
        for (let i = 0; i < 8; i++) { await p.evaluate(k => T.pose('right', [0.25, 1.3 + (k % 2 ? 0.2 : -0.1), -0.2]), i); await sleep(45); }
      } else await sleep(60);
    }
    d = await vd(); log('つり:', d.phase, 'なげた', casts, 'ひいた', pulls, ((Date.now() - t0) / 1000).toFixed(1) + '秒'); res.fish = d.phase === 'win';
    await afterResult('fish');
  }
  // ===== むしとり
  if (want('bug')) {
    d = await startGame('bug'); log('むしとり 開始', !!d);
    await pressBtn('ghud', 'quit'); await pressBtn('confirm', 'no'); // 右手を あみの 手に する
    await p.evaluate(() => T.pose('right', [0.25, 1.2, -0.1])); await sleep(300);
    const swingAt = async P => { // あみの 輪を P に 通す(よこに ふる)
      const d0 = await vd(); const hand = [0.25, 1.2, -0.1];
      const off = [d0.hoop[0] - hand[0], d0.hoop[1] - hand[1], d0.hoop[2] - hand[2]];
      for (let i = 0; i <= 8; i++) { const k = -0.35 + i * 0.0875; await p.evaluate(v => T.pose('right', v), [P[0] - off[0] + k, P[1] - off[1], P[2] - off[2]]); await sleep(16); }
      await sleep(150); await p.evaluate(() => T.pose('right', [0.25, 1.2, -0.1])); await sleep(150);
    };
    const t0 = Date.now(); let sw = 0, snap = false;
    while (Date.now() - t0 < 50000) {
      d = await vd(); if (!d || d.scene !== 'game' || d.phase === 'win' || d.phase === 'lose') break;
      if (d.bp === 'find' && d.bush) { await sleep(450); await swingAt(d.bush); sw++; }
      else if (d.bp === 'rest') { if (!snap) { await shot('bug-rest'); snap = true; } await sleep(300); const d2 = await vd(); await swingAt(d2.bug); sw++; }
      else await sleep(60);
    }
    d = await vd(); log('むしとり:', d.phase, 'ふった', sw, '回', ((Date.now() - t0) / 1000).toFixed(1) + '秒'); res.bug = d.phase === 'win';
    await afterResult('bug');
  }
  // ===== VRを おわる → 部屋に よびだす(AR)
  if (want('ar')) {
    await waitFor(d => d.scene === 'globe', 8000);
    await pressBtn('hud', 'exit'); await pressBtn('confirm', 'yes'); await sleep(1200);
    const ended = await p.evaluate(() => !window.VR.app.session); log('VRを おわった', ended); res.exit = ended;
    const nGot = await p.evaluate(() => gotCount());
    if (nGot === 0) await p.evaluate(() => { S.got[SP[LIVES.jp[0]].id] = { n: 1, d: today(), c: 'jp' }; S.got[SP.find(s => s.ja === 'アフリカゾウ').id] = { n: 1, d: today(), c: 'ke' }; save(); });
    await p.evaluate(() => { const e = SP.find(s => s.ja === 'アフリカゾウ'); if (!S.got[e.id]) { S.got[e.id] = { n: 1, d: today(), c: 'ke' }; save(); } });
    await p.reload(); await sleep(2500);
    await p.evaluate(() => { window.T = window.T || {}; });
    await p.evaluate(() => {
      window.T = { pose(side, from, dir) { const c = xrDevice.controllers[side]; c.position.set(...from); let d = dir ? dir.slice() : [0, 0, -1]; const L = Math.hypot(...d); d = d.map(v => v / L); const a = [0, 0, -1]; const dot = -d[2]; let q; if (dot < -0.9999) q = [0, 1, 0, 0]; else { const cx = a[1] * d[2] - a[2] * d[1], cy = a[2] * d[0] - a[0] * d[2], cz = a[0] * d[1] - a[1] * d[0]; q = [cx, cy, cz, 1 + dot]; const n = Math.hypot(...q); q = q.map(v => v / n); } c.quaternion.set(...q); },
        aim(side, t, from = [0.22, 1.3, -0.15]) { T.pose(side, from, [t[0] - from[0], t[1] - from[1], t[2] - from[2]]); }, btn(side, id, v) { xrDevice.controllers[side].updateButtonValue(id, v); } };
    });
    const arOn = await p.evaluate(() => !document.getElementById('ar').disabled); log('よびだすボタン', arOn);
    await p.click('.sp >> text=アフリカゾウ'); await p.click('#ar');
    d = await waitFor(d => d.scene === 'home', 8000); log('へやに かざる 開始', !!d);
    await p.evaluate(() => { const c = xrDevice.controllers.left; c.position.set(-0.15, 1.15, -0.35); c.quaternion.set(0, 0, 0, 1); }); await sleep(300);
    const eid = await p.evaluate(() => SP.find(s => s.ja === 'アフリカゾウ').id);
    log('ゾウを えらぶ', await p.evaluate(id => VTEST.pickSp(id), eid), 'のこり', await p.evaluate(id => VTEST.left(id), eid));
    await p.evaluate(() => T.aim('right', [0, 0, -2.2])); await sleep(400);
    await press(); d = await waitFor(d => d.items >= 1, 3000); log('おいた', d && d.items, '大きさ(m)', d && d.sizes, 'ふだ', d && d.labels);
    res.ar = !!d && d.sizes[0] >= 3; res.labelHidden = !!d && d.labels === 0;
    // 1ぴきしか もっていない → 2回目は 置けない(🚫)
    await p.evaluate(() => T.aim('right', [-1.5, 0, -1.6])); await sleep(300); d = await vd(); res.noMark = d.no;
    await press(); d = await vd(); res.owned = d.items === 1 && await p.evaluate(id => VTEST.left(id), eid) === 0; log('2回目', d.items, '🚫', res.noMark);
    // 光を 当てた 時だけ 名前
    { const w = await p.evaluate(() => VTEST.objWorld(0)); await p.evaluate(w => T.aim('right', [w[0], 1.2, w[2]]), w); await sleep(300); }
    d = await vd(); res.labelOn = d.labels === 1; await sleep(500); await shot('ar-elephant');
    await p.evaluate(() => T.aim('right', [1.5, 0, -1])); await sleep(300); d = await vd(); res.labelOff = d.labels === 0; log('ふだ 当てる/はなす', res.labelOn, res.labelOff);
    // 水槽に 魚
    const fid = await p.evaluate(() => { const s = SP.find(s => S.got[s.id] && s.g === 'sakana'); return s && s.id; });
    await pressBtn('home', 'm-box'); await p.evaluate(() => T.aim('right', [1, 0, -1.8])); await sleep(300); await press();
    if (fid) { log('魚', fid, await p.evaluate(id => HOMEAPI.sp(id).size, fid)); await pressBtn('home', 'm-sp'); await p.evaluate(id => VTEST.pickSp(id), fid); await pressBtn('home', 'small'); const w = await p.evaluate(() => VTEST.objWorld(1)); await p.evaluate(w => T.aim('right', w), w); await sleep(300); await press(); await pressBtn('home', 'small'); }
    d = await vd(); log('水槽', d.kinds, d.fish); res.tank = d.kinds[1] === (fid ? 'tank:1' : 'tank:0');
    // 柵の 広場に ゾウ(大きすぎ →「ちいさく」で 入る)
    await pressBtn('home', 'm-box'); await pressBtn('home', 'b-yard-M'); await p.evaluate(() => T.aim('right', [-1.8, 0, -3])); await sleep(300); await press();
    await pressBtn('home', 'm-sp'); await p.evaluate(id => VTEST.pickSp(id), eid); await pressBtn('home', 'small');
    { const w = await p.evaluate(() => VTEST.objWorld(2)); await p.evaluate(w => T.aim('right', w, [w[0] + 0.3, 2.5, w[2] + 1]), w); await sleep(300); await press(); }
    await pressBtn('home', 'small'); d = await vd(); log('広場', d.kinds); res.yardOwned = d.kinds[2] === 'yard:0';
    await sleep(600); await shot('ar-tank');
    // かたづけると もどる
    await pressBtn('home', 'm-del'); { const w = await p.evaluate(() => VTEST.objWorld(0)); await p.evaluate(w => T.aim('right', w, [w[0], 2.6, w[2] + 0.4]), w); await sleep(300); await press(); }
    res.back = await p.evaluate(id => VTEST.left(id), eid) === 1; log('かたづけ→のこり', await p.evaluate(id => VTEST.left(id), eid));
    // もどった ゾウを 広場へ(ちいさく)
    await pressBtn('home', 'm-sp'); await p.evaluate(id => VTEST.pickSp(id), eid); await pressBtn('home', 'small');
    { const w = await p.evaluate(() => VTEST.objWorld(1)); await p.evaluate(w => T.aim('right', w, [w[0] + 0.3, 2.5, w[2] + 1]), w); await sleep(300); await press(); }
    await pressBtn('home', 'small'); d = await vd(); log('広場に ゾウ', d.kinds); res.yard = d.kinds[1] === 'yard:1';
    await sleep(800); await shot('ar-yard');
    await pressBtn('home', 'exit'); await pressBtn('confirm', 'yes'); await sleep(800);
    // もう一度 入ると のこっている
    await p.click('#ar'); d = await waitFor(d => d.scene === 'home', 8000); res.persist = !!d && d.items === 2 && d.kinds[0] === (fid ? 'tank:1' : 'tank:0'); log('もう一度', d && d.kinds);
    await p.evaluate(() => { const c = xrDevice.controllers.left; c.position.set(-0.15, 1.15, -0.35); c.quaternion.set(0, 0, 0, 1); }); await sleep(300);
    await pressBtn('home', 'exit'); await pressBtn('confirm', 'yes'); await sleep(800);
    log('じっせき', await p.evaluate(() => ['home1', 'aqua', 'yard1'].map(k => k + ':' + !!S.ach[k]).join(' ')));
    await p.evaluate(() => { S.home = { rooms: { ar: { items: [] } } }; save(); });
  }
  log('けっか', JSON.stringify(res));
  log('エラー', errs.length, errs.slice(0, 8).join('\n'));
  await b.close();
})();
