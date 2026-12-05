// 今日の ミッション・まだの 生き物の 出やすさ・ずかんの かげと ヒントを たしかめる
// 実行: node serve.js を 起動して node tools/missiontest.js [webkit]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
const REACT = 450;
(async () => {
  const b = await which.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 553 }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5440/'); await p.waitForTimeout(500);
  const sleep = ms => p.waitForTimeout(ms);
  // ① 出やすさ(数で): 日本の つかまえる で、まだの 数を へらしながら 2万回 えらぶ
  const odds = await p.evaluate(() => {
    const c = 'jp', kind = 'hunt', list = livesBy(c, kind), out = [];
    for (const left of [list.length, Math.round(list.length * 0.5), Math.round(list.length * 0.2), 5, 2, 1]) {
      S.got = {}; list.slice(left).forEach(i => { S.got[SP[i].id] = { n: 1, d: 'x', c }; });
      S.dry = {}; S.ms = { d: jstDay(), l: [], p: [], v: [], ok: 0 };
      let nNew = 0, run = 0, maxRun = 0; const N = 20000;
      for (let k = 0; k < N; k++) { const s = chooseTarget(c, kind); if (!has(s)) { nNew++; run = 0; } else { run++; maxRun = Math.max(maxRun, run); } }
      out.push({ left, of: list.length, pNew: nNew / N, formula: pNewOf(c, kind), maxRepeat: maxRun, old: left === list.length ? 1 : 0.75 });
    }
    localStorage.clear(); S = fillSave(null);
    return out;
  });
  console.log('出やすさ(日本・つかまえる)');
  for (const o of odds) console.log(`  まだ ${o.left}/${o.of}: まだの 生き物が 出る ${Math.round(o.pNew * 100)}%(式 ${Math.round(o.formula * 100)}%・前の しくみ ${Math.round(o.old * 100)}%)、もっている 生き物の 連続 さいだい ${o.maxRepeat}回`);
  // ② ずかんの かげと ヒント
  const zk = await p.evaluate(() => { countryBook('ke', () => {}); const cards = $$('.card.is-lock'); const f = getComputedStyle($('.card.is-lock .ph img')).filter; return { lock: cards.length, all: $$('.card').length, filter: f, name: cards[0].querySelector('.nm').textContent }; });
  console.log('ずかん(ケニア):', JSON.stringify(zk));
  await p.screenshot({ path: path.join(OUT, 'm-silhouette.png') });
  await p.click('.card.is-lock'); await sleep(300);
  const hint = await p.evaluate(() => $('.memo.hint').textContent);
  console.log('ヒント:', hint.replace(/\s+/g, ' '));
  await p.screenshot({ path: path.join(OUT, 'm-hint.png') });
  const hints = await p.evaluate(() => ['ライオン', 'ペンギン', 'カブトムシ', 'ジンベエザメ', 'ニホンザル', 'ゲンジボタル', 'クロマグロ', 'カクレクマノミ', 'アオダイショウ', 'シマウマ', 'カバ', 'アフリカゾウ'].map(n => { const s = SP.find(x => x.ja === n); return s ? n + ' → ' + spHint(s.i) : null; }).filter(Boolean));
  hints.forEach(h => console.log('  ', h));
  // ③ ミッション: 子どもボットで 3つ ぜんぶ
  await p.evaluate(() => { titleScreen(); });
  await p.click('#ms'); await sleep(300);
  await p.screenshot({ path: path.join(OUT, 'm-box.png') });
  const ms0 = await p.evaluate(() => missions().l.map(missionText));
  console.log('今日の ミッション:', ms0.join(' / '));
  await p.click('#mok');
  const st = () => p.evaluate(() => { const g = window.GDBG; if (!g || !g.cv.isConnected) return null; const r = g.cv.getBoundingClientRect(); return { game: g.game, phase: g.phase, cue: g.cue, an: g.an, bug: g.bug, bush: g.bush, shaking: g.shaking, W: g.W, H: g.H, r: { x: r.left, y: r.top, w: r.width, h: r.height } }; });
  const tapAt = async (s, x, y) => { await p.touchscreen.tap(s.r.x + x / s.W * s.r.w, s.r.y + y / s.H * s.r.h); };
  async function playKid() {
    const t0 = Date.now(); let prev = null;
    while (Date.now() - t0 < 60000) {
      const s = await st(); if (!s) { if (await p.evaluate(() => !!document.querySelector('.result'))) break; await sleep(100); continue; }
      if (s.phase === 'win' || s.phase === 'lose') break;
      if (s.cue) {
        const same = prev && Math.hypot(prev.x - s.cue.x, prev.y - s.cue.y) < 6 && ['f_kawa', 'f_tsuna'].includes(s.game) && s.phase === 'fight';
        await sleep(same ? 170 : REACT); const s2 = await st(); if (!s2 || !s2.cue) { prev = null; continue; }
        await tapAt(s2, s2.cue.x, s2.cue.y); prev = s2.cue; if (!same) await sleep(250); continue;
      }
      prev = null;
      if (s.game === 'fish') { if (s.phase === 'bite') { await sleep(REACT); await tapAt(s, s.W / 2, s.H / 2); await sleep(200); } else if (s.phase === 'reel') { await tapAt(s, s.W / 2, s.H / 2); await sleep(170); } else await sleep(50); }
      else if (s.game === 'bug') { if (s.phase === 'find' && s.shaking) { await sleep(REACT); await tapAt(s, s.bush.x, s.bush.y - 10); await sleep(400); } else if (s.phase === 'chase' && s.bug.rest > 0.3) { await sleep(REACT); const s2 = await st(); if (s2) await tapAt(s2, s2.bug.x, s2.bug.y); await sleep(700); } else await sleep(50); }
      else if (s.game === 'hunt') { if (s.phase === 'sleep') { await sleep(REACT); await tapAt(s, s.an.x, s.an.y); await sleep(300); } else if (s.phase === 'play' && s.an.rest > 0.6) { await sleep(REACT); const s2 = await st(); if (s2) await tapAt(s2, s2.an.x, s2.an.y); await sleep(900); } else await sleep(50); }
      else await sleep(50);
    }
    await sleep(2200);
    // 国旗・ミッションの 窓を とじる
    for (let k = 0; k < 6; k++) { const btn = await p.$('.modal #fok, .modal #mok'); if (!btn) break; await btn.click(); await sleep(300); }
    return p.evaluate(() => { const r = document.querySelector('.result'); return r ? (r.textContent.includes('ざんねん') ? 'lose' : 'win') : 'none'; });
  }
  // 子どもが ミッションを 読んで 国と 入口を えらぶ のと 同じ ように えらぶ
  const choose = () => p.evaluate(() => {
    const ms = missions(); const i = ms.l.findIndex((_, i) => !msDone(ms, i)); if (i < 0) return null; const m = ms.l[i];
    const G2K = { kemono: 'hunt', tori: 'hunt', hachu: 'hunt', sakana: 'fish', mushi: 'bug' };
    const any = CN.filter(x => LIVES[x.c].length > 3);
    let c, kind;
    if (m.t === 'rg') { kind = G2K[m.g]; c = pick(CN.filter(x => x.region === m.r && LIVES[x.c].some(s => SP[s].g === m.g))).c; }
    else if (m.t === 'newc') { kind = 'hunt'; c = pick(any.filter(x => !S.visit[x.c] && livesBy(x.c, 'hunt').length)).c; }
    else if (m.t === 'noflag') { kind = 'hunt'; c = pick(any.filter(x => !S.flags[x.c] && livesBy(x.c, 'hunt').length)).c; }
    else if (m.t === 'kind') { kind = m.k; c = pick(any.filter(x => livesBy(x.c, m.k).length)).c; }
    else if (m.t === 'big') { kind = 'fish'; c = pick(any.filter(x => livesBy(x.c, 'fish').some(isBig))).c; }
    else { kind = pick(KIND_ORDER); c = pick(any.filter(x => livesBy(x.c, kind).length)).c; }
    return { i, text: missionText(m), c, kind };
  });
  async function runDay(label) {
  const log = []; let games = 0;
  while (games < 30) {
    const ch = await choose(); if (!ch) break;
    await p.evaluate(([c, k]) => { window.GDBG = null; startGame(c, k); }, [ch.c, ch.kind]); await sleep(700);
    const res = await playKid(); games++;
    const prog = await p.evaluate(() => { const ms = missions(); const h = document.querySelector('.result h2'); const sp = h && SP.find(x => x.ja === h.textContent); return (sp ? sp.ja + '(' + GROUP[sp.g] + ') ' : '') + ms.l.map((m, i) => `${Math.min(ms.p[i], m.n)}/${m.n}`).join(' '); });
    log.push(`${games}. 「${ch.text}」→ ${ch.c} ${ch.kind}: ${res} [${prog}]`);
    if (games === 1) await p.screenshot({ path: path.join(OUT, 'm-result.png') });
  }
  log.forEach(l => console.log('  ', l));
  const fin = await p.evaluate(() => ({ ok: missions().ok, mday: S.stats.mday, m1: !!S.ach.m1, title: msTitle(), saved: JSON.parse(localStorage.getItem(SAVE_KEY)).ms.ok }));
  console.log(label, 'おわり:', JSON.stringify(fin), 'ゲーム', games, '回');
  }
  await runDay('今日の ミッション');
  for (const l of [[{ t: 'rg', r: 'africa', g: 'tori', n: 1 }, { t: 'big', n: 1 }, { t: 'vars', n: 3 }], [{ t: 'rg', r: 'samerica', g: 'sakana', n: 1 }, { t: 'new', n: 2 }, { t: 'noflag', n: 1 }], [{ t: 'rg', r: 'europe', g: 'hachu', n: 1 }, { t: 'kind', k: 'fish', n: 3 }, { t: 'newc', n: 1 }]]) {
    const txt = await p.evaluate(l => { S.ms = { d: jstDay(), l, p: [0, 0, 0], v: [], ok: 0 }; save(); return l.map(missionText).join(' / '); }, l);
    console.log('ためし:', txt);
    await runDay('ためし');
  }
  await p.evaluate(() => mapScreen()); await sleep(500);
  await p.screenshot({ path: path.join(OUT, 'm-map.png') });
  await p.click('#msm'); await sleep(300); await p.screenshot({ path: path.join(OUT, 'm-box-done.png') }); await p.click('#mok');
  // ④ 日が かわったら 作りなおす
  const roll = await p.evaluate(() => { S.ms.d = '2000-01-01'; const ms = missions(); return { renewed: ms.d === jstDay() && ms.ok === 0 && ms.p.every(x => x === 0), sameDaySame: JSON.stringify(makeMissions(jstDay())) === JSON.stringify(ms.l) }; });
  console.log('日がわり:', JSON.stringify(roll));
  const month = await p.evaluate(() => { const out = {}; const days = []; for (let d = 1; d <= 31; d++) { const l = makeMissions(`2027-01-${String(d).padStart(2, '0')}`); days.push(l.map(missionText).join(' / ')); l.forEach(m => { out[m.t] = (out[m.t] || 0) + 1; }); } return { out, sample: days.slice(0, 4) }; });
  console.log('31日ぶんの しゅるい:', JSON.stringify(month.out)); month.sample.forEach(s => console.log('  ', s));
  await p.evaluate(() => titleScreen()); await sleep(300); await p.screenshot({ path: path.join(OUT, 'm-title.png') });
  console.log('errors', errs.length, errs.slice(0, 5).join('\n'));
  await b.close();
})();
