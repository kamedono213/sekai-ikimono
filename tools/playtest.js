// ミニゲームを 子どもの つもりで 遊ぶ: 合図を 見てから 0.45秒 おくれて おす「ふつうの子」と、でたらめに 連打する「連打の子」
// 実行: node serve.js を 起動して node tools/playtest.js [webkit] [回数]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
const N = +(process.argv[3] || 4);
const REACT = 450;
(async () => {
  const b = await which.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 553 }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5440/'); await p.waitForTimeout(400);
  const st = () => p.evaluate(() => { const g = window.GDBG; if (!g) return null; const r = g.cv.getBoundingClientRect(); return { ...g, cv: null, r: { x: r.left, y: r.top, w: r.width, h: r.height }, over: !document.querySelector('.gwrap') }; });
  const tapAt = async (s, x, y) => { await p.touchscreen.tap(s.r.x + x / s.W * s.r.w, s.r.y + y / s.H * s.r.h); };
  const sleep = ms => p.waitForTimeout(ms);
  async function play(c, kind, style, shotName) {
    await p.evaluate(([c, k]) => { window.GDBG = null; startGame(c, k, { hunt: 'h_sougen', fish: 'f_uki', bug: 'b_ami' }[k]); }, [c, kind]);
    await sleep(800);
    const t0 = Date.now(); let shotDone = false;
    while (Date.now() - t0 < (style === 'mash' && kind === 'fish' ? 15000 : 45000)) {
      const s = await st(); if (!s) { await sleep(100); continue; }
      if (s.over || s.phase === 'win' || s.phase === 'lose') break;
      if (style === 'mash') { await tapAt(s, Math.random() * s.W, Math.random() * s.H); await sleep(150); continue; }
      if (kind === 'fish') {
        if (s.phase === 'bite') { if (shotName && !shotDone) { await p.screenshot({ path: path.join(OUT, shotName + '-cue.png') }); shotDone = true; } await sleep(REACT); await tapAt(s, s.W / 2, s.H / 2); await sleep(200); }
        else if (s.phase === 'reel') { await tapAt(s, s.W / 2, s.H / 2); await sleep(170); }
        else await sleep(50);
      } else if (kind === 'bug') {
        if (s.phase === 'find' && s.shaking) { await sleep(REACT); await tapAt(s, s.bush.x, s.bush.y - 10); await sleep(400); }
        else if (s.phase === 'chase' && s.bug.rest > 0.3) { if (shotName && !shotDone) { await p.screenshot({ path: path.join(OUT, shotName + '-cue.png') }); shotDone = true; } await sleep(REACT); const s2 = await st(); await tapAt(s2, s2.bug.x, s2.bug.y); await sleep(700); }
        else await sleep(50);
      } else {
        if (s.phase === 'sleep') { await sleep(REACT); await tapAt(s, s.an.x, s.an.y); await sleep(300); }
        else if (s.phase === 'play' && s.an.rest > 0.6) { if (shotName && !shotDone) { await p.screenshot({ path: path.join(OUT, shotName + '-cue.png') }); shotDone = true; } await sleep(REACT); const s2 = await st(); await tapAt(s2, s2.an.x, s2.an.y); await sleep(900); }
        else await sleep(50);
      }
    }
    const s = await st();
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    await sleep(1200);
    const res = await p.evaluate(() => document.querySelector('.result') ? (document.querySelector('.result').textContent.includes('ざんねん') ? 'lose' : 'win') : 'none');
    if (shotName) await p.screenshot({ path: path.join(OUT, shotName + '-end.png') });
    return { res, secs, phase: s && s.phase };
  }
  for (const [c, kind] of [['ke', 'hunt'], ['br', 'hunt'], ['jp', 'fish'], ['br', 'fish'], ['jp', 'bug'], ['id', 'bug']].filter(x => !process.env.KINDS || process.env.KINDS.includes(x[1]))) {
    for (const style of ['kid', 'mash']) {
      const out = [];
      for (let i = 0; i < N; i++) out.push(await play(c, kind, style, i === 0 && style === 'kid' ? `play-${kind}-${c}` : null));
      console.log(kind, c, style, out.map(o => o.res + '(' + o.secs + 's)').join(' '));
    }
  }
  console.log('errors', errs.length, errs.slice(0, 5).join('\n'));
  await b.close();
})();
