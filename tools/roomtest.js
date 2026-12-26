// じぶんの へや(VR の 仮想の 部屋)を パソコンで ためす(IWER):
// 入口で 部屋を 絵で えらぶ → 生き物・家具を 置く → 広さ・かべ・ゆか・窓の 外を かえる → あるく・ワープ → 出て もう一度(のこる)→ べつの 部屋(数は 部屋を こえて 数える)
// 実行: node serve.js を 起動して node tools/roomtest.js(BASE / SAVE 名は ひなはるコレクトVR でも 同じ ように つかえる)
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots/room'); fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:5440/vr.html';
const HCVR = BASE.includes('5441');
(async () => {
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const log = (...a) => console.log(...a), sleep = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  await p.goto(BASE + '?iwer=1'); await sleep(2500);
  await p.evaluate(HCVR => {
    if (HCVR) { for (const id of ['kabuto', 'aji', 'lion']) addCatch(SP_ID[id].i, 'jp'); S.home = { rooms: { ar: { items: [] } } }; }
    else { for (const id of ['kabuto', 'aji', 'lion']) S.got[id] = { n: 1, d: today(), c: 'jp' }; S.home = {}; }
    save();
  }, HCVR);
  if (!HCVR) { await p.reload(); await sleep(2500); }
  log('じゅんび', await p.evaluate(() => JSON.stringify({ ex: (window.S && S.ex || []).length, xr: typeof xrOK !== 'undefined' ? xrOK : null })));
  await p.evaluate(() => {
    window.T = { pose(side, from, dir) { const c = xrDevice.controllers[side]; c.position.set(...from); let d = dir.slice(); const L = Math.hypot(...d); d = d.map(v => v / L); const a = [0, 0, -1]; const dot = -d[2]; let q; if (dot < -0.9999) q = [0, 1, 0, 0]; else { q = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0], 1 + dot]; const n = Math.hypot(...q); q = q.map(v => v / n); } c.quaternion.set(...q); },
      aim(side, t, from = [0.22, 1.3, -0.15]) { T.pose(side, from, [t[0] - from[0], t[1] - from[1], t[2] - from[2]]); }, btn(side, id, v) { xrDevice.controllers[side].updateButtonValue(id, v); } };
  });
  const vd = () => p.evaluate(() => window.VDBG ? JSON.parse(JSON.stringify(VDBG)) : null);
  const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const d = await vd(); if (d && fn(d)) return d; await sleep(80); } return null; };
  const press = async (side = 'right') => { await p.evaluate(s => T.btn(s, 'trigger', 1), side); await sleep(120); await p.evaluate(s => T.btn(s, 'trigger', 0), side); await sleep(200); };
  const btnPos = (d, panel, id) => { const P = d.panels.find(x => x.name === panel); const B = P && P.btns.find(x => x.id === id); return B && B.w; };
  async function pressBtn(panel, id) { const d = await waitFor(d => btnPos(d, panel, id), 4000); if (!d) { log('  ボタンなし', panel, id); return false; } await p.evaluate(w => T.aim('right', w), btnPos(d, panel, id)); await sleep(150); await press(); await sleep(250); return true; }
  const wristDown = async () => { await p.evaluate(() => { const c = xrDevice.controllers.left; c.position.set(-0.3, 0.8, 0); c.quaternion.set(0, 0, 0, 1); }); await sleep(200); };
  const wristUp = async () => { await p.evaluate(() => { const c = xrDevice.controllers.left; c.position.set(-0.15, 1.15, -0.35); c.quaternion.set(0, 0, 0, 1); }); await sleep(300); };
  // 部屋の 中の 点(部屋の 座標)を ねらう: 今の 頭の 位置から みた 世界の 位置に なおす
  const aimRoom = async (x, y, z, from) => { const w = await p.evaluate(([x, y, z]) => { const r = window.VR.app.root; const v = new window.VR.app.THREE.Vector3(x, y, z); return r.localToWorld(v).toArray(); }, [x, y, z]); await p.evaluate(([w, f]) => T.aim('right', w, f || undefined), [w, from ? await p.evaluate(([x, y, z]) => window.VR.app.root.localToWorld(new window.VR.app.THREE.Vector3(x, y, z)).toArray(), from) : null]); await sleep(200); };
  const res = {};
  const openRooms = async () => {
    if (HCVR) { await p.evaluate(() => titleScreen()); await sleep(300); await p.click('#ar'); await sleep(400); }
    else { if (await p.$eval('#rooms', e => e.hidden)) await p.click('#myroom'); }
    await p.waitForSelector('.rthumb', { timeout: 5000 });
  };
  await openRooms(); await sleep(300); await shot('launcher');
  res.thumbs = (await p.$$('.rthumb')).length === 3;
  await p.click('.rthumb[data-r="r2"]');
  let d = await waitFor(d => d.scene === 'home'); log('部屋2 に 入った', !!d);
  await sleep(600);
  let R = await p.evaluate(() => VTEST.room()); log('部屋', JSON.stringify(R), '頭', await p.evaluate(() => VTEST.head())); res.room = R && R.cfg.view === 'sea';
  await shot('r2-start');
  await wristUp();
  // 生き物(カブトムシ)を ゆかに
  log('えらぶ', await p.evaluate(() => VTEST.pickSp('kabuto')));
  await aimRoom(0, 0, -0.8); await press(); d = await vd(); log('カブトムシ', d.kinds); res.place = d.items === 1;
  // 家具
  await pressBtn('home', 'm-furn'); await pressBtn('home', 'f-sofa'); await aimRoom(1.2, 0, -1); await press(); d = await vd(); log('ソファ', d.kinds); res.furn = d.kinds.includes('furn');
  await pressBtn('home', 'f-plant'); await aimRoom(-1.5, 0, -1.4); await press();
  // かべに 美術品(ひなはるだけ)/ かべは ゆかとして あつかわない(🚫)
  await pressBtn('home', 'm-furn'); await wristDown(); await aimRoom(2.45, 1.5, -0.5); d = await vd(); res.wallNo = d.no; log('かべに 家具 → 🚫', d.no);
  // 部屋を かえる
  await wristUp(); await pressBtn('home', 'm-room');
  fs.writeFileSync(path.join(OUT, 'wrist-room.png'), Buffer.from((await p.evaluate(() => VTEST.wristPng())).split(',')[1], 'base64'));
  await pressBtn('home', 'rs-L'); await pressBtn('home', 'rw-2'); await pressBtn('home', 'rf-tatami');
  for (const v of ['forest', 'sea', 'savanna', 'snow', 'night']) { await pressBtn('home', 'rv-' + v); await p.evaluate(() => T.aim('right', [0.5, 0.2, -2])); await sleep(700); await shot('view-' + v); }
  R = await p.evaluate(() => VTEST.room()); log('かえた', JSON.stringify(R.cfg)); res.cfg = R.cfg.size === 'L' && R.cfg.wall === 2 && R.cfg.floor === 'tatami' && R.cfg.view === 'night';
  // あるく(左スティック)
  const h1 = await p.evaluate(() => VTEST.head());
  await p.evaluate(() => xrDevice.controllers.left.updateAxes('thumbstick', 0, -1)); await sleep(900); d = await vd(); res.vignette = await p.evaluate(() => { let v = null; window.VR.app.camera.traverse(o => { if (o.geometry && o.geometry.type === 'RingGeometry') v = o; }); return !!v && v.visible; });
  await p.evaluate(() => xrDevice.controllers.left.updateAxes('thumbstick', 0, 0)); await sleep(300);
  const h2 = await p.evaluate(() => VTEST.head()); log('あるいた', h1, '→', h2, 'まわりを くらく', res.vignette); res.walk = Math.hypot(h2[0] - h1[0], h2[2] - h1[2]) > 0.3;
  // かべの 外へは 出られない
  await p.evaluate(() => xrDevice.controllers.left.updateAxes('thumbstick', 0, -1)); await sleep(5000); await p.evaluate(() => xrDevice.controllers.left.updateAxes('thumbstick', 0, 0)); await sleep(200);
  const h3 = await p.evaluate(() => VTEST.head()); R = await p.evaluate(() => VTEST.room()); log('かべまで', h3, R.w, R.d); res.clamp = Math.abs(h3[0]) <= R.w / 2 && Math.abs(h3[2]) <= R.d / 2;
  // ワープ(にぎって ねらって はなす)
  await aimRoom(2.5, 0, 1.5); await p.evaluate(() => T.btn('right', 'squeeze', 1)); await sleep(300); await p.evaluate(() => T.btn('right', 'squeeze', 0)); await sleep(400);
  const h4 = await p.evaluate(() => VTEST.head()); log('ワープ', h4); res.warp = Math.hypot(h4[0] - 2.5, h4[2] - 1.5) < 0.5;
  // 👣 で ワープ
  await wristUp(); log('👣ボタン', await pressBtn('home', 'm-walk'), (await vd()).mode); await wristDown(); await aimRoom(-2, 0, -1); log('ねらい', (await vd()).hands, await p.evaluate(() => VTEST.aim())); await press(); const h5 = await p.evaluate(() => VTEST.head()); log('👣 ワープ', h5); res.walkMode = Math.hypot(h5[0] + 2, h5[2] + 1) < 0.5;
  await sleep(500); await shot('r2-after');
  // 出て もう一度
  await wristUp(); await pressBtn('home', 'exit'); await pressBtn('confirm', 'yes'); await sleep(900);
  await openRooms(); await sleep(300); await shot('launcher-after');
  await p.click('.rthumb[data-r="r2"]'); d = await waitFor(d => d.scene === 'home'); await sleep(1500); d = await vd();
  R = await p.evaluate(() => VTEST.room()); log('もう一度 部屋2', d && d.kinds, JSON.stringify(R.cfg)); res.persist = d && d.items === 3 && R.cfg.view === 'night' && R.cfg.size === 'L';
  await wristUp(); await pressBtn('home', 'exit'); await pressBtn('confirm', 'yes'); await sleep(900);
  // べつの 部屋: からっぽ、カブトムシは もう 置けない(1ぴきしか いない)
  await openRooms(); await p.click('.rthumb[data-r="r1"]'); d = await waitFor(d => d.scene === 'home'); await sleep(1500); d = await vd();
  log('部屋1', d && d.kinds, 'カブトムシ のこり', await p.evaluate(() => VTEST.left('kabuto'))); res.r1 = d && d.items === 0;
  await wristUp(); await p.evaluate(() => VTEST.pickSp('kabuto')); await aimRoom(0, 0, -0.5); await press(); d = await vd(); res.owned = d.items === 0; log('部屋1 に カブトムシ → 置けない', d.items);
  await p.evaluate(() => VTEST.pickSp('lion')); await aimRoom(0.5, 0, -1); await press(); d = await vd(); res.r1place = d.items === 1;
  await wristUp(); await pressBtn('home', 'exit'); await pressBtn('confirm', 'yes'); await sleep(900);
  res.saved = await p.evaluate(() => { const r = S.home.rooms; return !!(r.r1 && r.r2 && r.r1.items.length === 1 && r.r2.items.length === 3 && r.r2.cfg.view === 'night'); });
  log('結果', JSON.stringify(res)); log('エラー', errs.length ? errs.slice(0, 6) : 'なし');
  // あとかたづけ
  await p.evaluate(HCVR => { S.home = HCVR ? { rooms: { ar: { items: [] } } } : {}; save(); }, HCVR);
  await b.close();
})();
