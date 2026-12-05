// 新しい 12の ゲームを 子どもの つもりで 遊ぶ: GDBG.cue(いま おすと 正しい 場所)が 出てから 0.45秒 おくれて おす「ふつうの子」と、でたらめに 連打する「連打の子」
// 同じ 合図が つづく時(れんだの 場面)は 0.17秒ごとに おす。実行: node serve.js を 起動して node tools/playtest2.js [webkit] [回数]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
const N = +(process.argv[3] || 4);
const VW = +(process.env.VW || 375), VH = +(process.env.VH || 553);
const REACT = 450;
(async () => {
  const b = await which.launch();
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5440/'); await p.waitForTimeout(400);
  const st = () => p.evaluate(() => { const g = window.GDBG; if (!g) return null; const r = g.cv.getBoundingClientRect(); return { game: g.game, phase: g.phase, cue: g.cue, W: g.W, H: g.H, r: { x: r.left, y: r.top, w: r.width, h: r.height }, over: !document.querySelector('.gwrap') }; });
  const tapAt = async (s, x, y) => { await p.touchscreen.tap(s.r.x + x / s.W * s.r.w, s.r.y + y / s.H * s.r.h); };
  const sleep = ms => p.waitForTimeout(ms);
  // 各ゲームが 出る 国と 生き物を さがす
  const plan = await p.evaluate(() => {
    const out = {};
    for (const v of VAR_ORDER) { if (!GAME_OF[v]) continue; for (const x of CN) { const s = LIVES[x.c].find(i => varWeights(x.c, i)[v] && SP[i].kind === VAR[v].k); if (s != null) { out[v] = { c: x.c, kind: VAR[v].k }; break; } } }
    return out;
  });
  async function play(v, c, kind, style, shot) {
    await p.evaluate(([c, k, v]) => { window.GDBG = null; startGame(c, k, v); }, [c, kind, v]);
    await sleep(800);
    const t0 = Date.now(); let prev = null, shotDone = false;
    while (Date.now() - t0 < 60000) {
      const s = await st(); if (!s) { await sleep(100); continue; }
      if (s.over || s.phase === 'win' || s.phase === 'lose') break;
      if (style === 'mash') { await tapAt(s, Math.random() * s.W, Math.random() * s.H); await sleep(150); continue; }
      if (!s.cue) { prev = null; await sleep(50); continue; }
      const same = prev && Math.hypot(prev.x - s.cue.x, prev.y - s.cue.y) < 6 && ['f_kawa', 'f_tsuna'].includes(s.game) && s.phase === 'fight';
      if (shot && !shotDone) { await p.screenshot({ path: path.join(OUT, `v-${v}-cue.png`) }); shotDone = true; }
      await sleep(same ? 170 : REACT);
      const s2 = await st(); if (!s2 || !s2.cue) { prev = null; continue; }
      await tapAt(s2, s2.cue.x, s2.cue.y); prev = s2.cue;
      if (!same) await sleep(250);
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    await sleep(1200);
    const res = await p.evaluate(() => document.querySelector('.result') ? (document.querySelector('.result').textContent.includes('ざんねん') ? 'lose' : 'win') : 'none');
    if (shot) await p.screenshot({ path: path.join(OUT, `v-${v}-end.png`) });
    return res + '(' + secs + 's)';
  }
  for (const [v, { c, kind }] of Object.entries(plan).filter(([v]) => !process.env.ONLY || process.env.ONLY.split(',').includes(v))) {
    const kid = [], mash = [];
    for (let i = 0; i < N; i++) kid.push(await play(v, c, kind, 'kid', i === 0));
    for (let i = 0; i < Math.max(2, N / 2); i++) mash.push(await play(v, c, kind, 'mash', false));
    console.log(v, c, 'kid:', kid.join(' '), '| mash:', mash.join(' '));
  }
  console.log('errors', errs.length, errs.slice(0, 5).join('\n'));
  await b.close();
})();
