// ---------- ミニゲームの 2つめ以降(vars.js の VAR)。どれも 合図(👀・🫧・✨・！・♪・💦)を 見て おす。連打では とれない
// window.GDBG.cue = いま おすと 正しい 場所(子どもの つもりで 遊ぶ テスト tools/playtest.js が つかう)
function kit({ st, f }) {
  const K = { msg: '', msgT: 0, fx: [] };
  K.say = (m, s = 1.3) => { K.msg = m; K.msgT = s; };
  K.hint = h => { f.hint.textContent = h; };
  K.hud = h => { f.hud.textContent = h; };
  K.tap = fn => st.cv.addEventListener('pointerdown', e => { const p = st.at(e); tapFx(K.fx, p.x, p.y); fn(p); });
  K.move = fn => st.cv.addEventListener('pointermove', e => fn(st.at(e)));
  K.top = (ctx, dt, y = 30) => { drawFx(ctx, K.fx, dt); K.msgT -= dt; if (K.msgT > 0) label(ctx, K.msg, st.W / 2, y, K.msg.length > 18 ? 15 : 19); };
  return K;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const other = (n, cur) => { let i = cur; while (n > 1 && i === cur) i = Math.floor(Math.random() * n); return i; };
// 国の 気候で 地面の 色を かえる
function landTheme(c) {
  const cl = climOf(c);
  if (cl === 'c') return { sky: ['#cfe8ff', '#f4fbff'], g1: '#f4f8ff', g2: '#d3e2f3', deco: ['🌲', '⛄'], sprout: '❄️', place: '雪原' };
  if (cl === 'd') return { sky: ['#ffd9a0', '#fff1cf'], g1: '#f0d28c', g2: '#d6aa5e', deco: ['🌵', '🪨'], sprout: '🌵', place: '砂ばく' };
  if (cl === 't') return { sky: ['#8fd3ff', '#e9fff0'], g1: '#a3d35f', g2: '#5f9e3a', deco: ['🌴', '🌿'], sprout: '🌿', place: 'ジャングル' };
  return { sky: ['#8fd3ff', '#fff3c9'], g1: '#b6d77a', g2: '#7fb050', deco: ['🌳', '🪨'], sprout: '🌱', place: '野山' };
}
function paintLand(ctx, W, H, ground, th) {
  const gr = ctx.createLinearGradient(0, 0, 0, ground); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, ground);
  const gg = ctx.createLinearGradient(0, ground, 0, H); gg.addColorStop(0, th.g1); gg.addColorStop(1, th.g2); ctx.fillStyle = gg; ctx.fillRect(0, ground, W, H - ground);
}
// ますいじゅう(下の 子どもの 手元から うつ。はりは 0.6秒に 1本)
function gun(W, H) {
  const me = { x: W / 2, y: H - 30 }, aim = { x: W / 2, y: H * 0.45 }, darts = [];
  let last = -9;
  return {
    aim,
    fire(p, t, onHit) { if (t - last < 0.6) return false; last = t; aim.x = p.x; aim.y = p.y; darts.push({ x: p.x, y: p.y, t: 0, done: false, onHit }); SE.play('select'); return true; },
    step(dt) { for (const d of darts) { d.t += dt; if (!d.done && d.t >= 0.18) { d.done = true; d.hit = d.onHit(d); } } for (let i = darts.length - 1; i >= 0; i--) if (darts[i].t > 0.6) darts.splice(i, 1); },
    draw(ctx, showAim = true) {
      if (showAim) { ctx.save(); ctx.strokeStyle = 'rgba(220,40,40,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(aim.x, aim.y, 16, 0, 7); for (const [a, b, c, d] of [[-24, 0, -8, 0], [8, 0, 24, 0], [0, -24, 0, -8], [0, 8, 0, 24]]) { ctx.moveTo(aim.x + a, aim.y + b); ctx.lineTo(aim.x + c, aim.y + d); } ctx.stroke(); ctx.restore(); }
      emoji(ctx, '🧒', me.x - 26, me.y - 6, 40);
      ctx.save(); ctx.translate(me.x, me.y - 4); ctx.rotate(Math.atan2(aim.y - me.y, aim.x - me.x)); ctx.fillStyle = '#3d4f63'; roundRect(ctx, -6, -6, 50, 12, 5); ctx.fill(); ctx.fillStyle = '#ffcf3f'; ctx.fillRect(36, -6, 6, 12); ctx.restore();
      for (const d of darts) {
        const k = Math.min(1, d.t / 0.18), x = me.x + (d.x - me.x) * k, y = me.y + (d.y - me.y) * k;
        if (!d.done) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(d.y - me.y, d.x - me.x)); ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.fillStyle = '#ff6fa0'; ctx.beginPath(); ctx.arc(-14, 0, 5, 0, 7); ctx.fill(); ctx.restore(); }
        else if (d.hit) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - (d.t - 0.18) / 0.42); label(ctx, '💫', d.x, d.y - 10, 26); ctx.restore(); }
      }
    },
  };
}
// ねむった 生き物の 絵(よこに なって 💤。つかまえたら 🧺)
function drawSleeper(ctx, im, an, size, t, phase) {
  drawSp(ctx, im, an.x, an.y, size, an.flip, 0.45 * (an.flip ? -1 : 1));
  label(ctx, '💤', an.x + size * 0.4, an.y - size * 0.45 - Math.sin(t * 3) * 5, 28);
  if (phase === 'sleep') { ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 + Math.sin(t * 6) * 0.3) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(an.x, an.y, size * 0.7, 0, 7); ctx.stroke(); }
  if (phase === 'win') emoji(ctx, '🧺', an.x, an.y + size * 0.2, size * 0.8);
}
function cueRing(ctx, x, y, r, color = 'rgba(255,240,80,.9)') { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore(); }
// 「ねむらせて つかまえる」の 共通: 2回 当てたら ねむる → タップで つかまえる
function sleepCatch(K, sp, win, f) {
  const o = { hits: 0, phase: 'play' };
  o.hit = (onSleep, onOne) => { o.hits++; SE.play('ok'); if (o.hits >= 2) { o.phase = 'sleep'; SE.play('land'); K.say('ねむった! タップで つかまえよう', 9); f.hint.textContent = '💤 ねむった 生き物を タップして つかまえよう'; onSleep && onSleep(); } else { K.say('当たった! ねむく なってきた… もう1回!'); onOne && onOne(); } };
  o.tapSleep = (p, an, size) => { if (dist(p, an) < size * 0.9) { o.phase = 'win'; SE.play('ok'); K.say(sp.ja + 'を つかまえた! (あとで 元気に 目を さますよ)', 9); win(); } else K.say('ねむっている ' + sp.ja + 'を タップ!'); };
  return o;
}

// ===== つかまえる②: 森の かくれんぼ。木の かげから 顔を 出した時に うつ
function gameMori({ st, im, sp, f, win, lose, c }) {
  const { ctx, W, H } = st, K = kit({ st, f }), G = gun(W, H), th = landTheme(c);
  const land = W > H, size = Math.min(W, H) * 0.26;
  const trees = (land ? [[0.14, 0.62], [0.38, 0.5], [0.62, 0.62], [0.86, 0.5]] : [[0.25, 0.4], [0.75, 0.36], [0.25, 0.7], [0.75, 0.68]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  const SC = sleepCatch(K, sp, win, f);
  let t = 0, limit = 40, at = Math.floor(Math.random() * trees.length), side = 1, waitT = 1.6, peekT = 0;
  const an = { x: 0, y: 0, flip: false };
  K.hint('木の かげから 顔を 出して 👀 の時に ねらって タップ! 2回 当てて ねむらせよう');
  const hud = () => K.hud(SC.phase === 'play' ? hearts(SC.hits, 2) + ' ⏱' + Math.ceil(Math.max(0, limit)) + 'びょう' : '💤 ねむった');
  hud();
  const hide = (wait = 1.3) => { peekT = 0; at = other(trees.length, at); side = Math.random() < 0.5 ? -1 : 1; waitT = wait; };
  const pos = () => { const tr = trees[at]; an.x = tr.x + side * size * 0.42; an.y = tr.y - size * 0.05; an.flip = side < 0; };
  K.tap(p => {
    if (SC.phase === 'sleep') return SC.tapSleep(p, an, size);
    if (SC.phase !== 'play') return;
    G.fire(p, t, d => {
      if (SC.phase !== 'play') return false;
      if (peekT > 0 && dist(d, an) < size * 0.7) { SC.hit(() => { peekT = 0; an.y = trees[at].y + size * 0.3; an.x = trees[at].x + side * size * 0.55; }, () => hide(1.2)); hud(); return true; }
      if (peekT > 0) { K.say('はずれ! かくれちゃった'); hide(1.4); }
      else { K.say('がさっ! 気づかれた… 顔を 出すまで まとう', 1.2); waitT = Math.max(waitT, 0) + 1.2; }
      return false;
    });
  });
  return loop(dt => {
    t += dt; G.step(dt);
    if (SC.phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { SC.phase = 'lose'; K.say('森の おくへ にげちゃった…', 9); lose('木の かげから 顔を 出した時に ねらおう'); }
      if (peekT > 0) { peekT -= dt; if (peekT <= 0) hide(); }
      else { waitT -= dt; if (waitT <= 0) { peekT = SC.hits ? 2.4 : 2.0; pos(); } }
    }
    window.GDBG = { game: 'h_mori', phase: SC.phase, cv: st.cv, W, H, cue: SC.phase === 'sleep' ? { x: an.x, y: an.y } : SC.phase === 'play' && peekT > 0.5 ? { x: an.x, y: an.y } : null };
    paintLand(ctx, W, H, H * 0.3, th);
    const rustle = SC.phase === 'play' && peekT <= 0 && waitT < 0.6;
    trees.forEach((tr, i) => {
      const peeking = i === at && (peekT > 0 || SC.phase !== 'play');
      if (peeking) { // 木の うしろから 体を 半分 出す
        if (SC.phase === 'play') drawSp(ctx, im, an.x, an.y, size, an.flip);
      }
      ctx.fillStyle = '#7a5230'; roundRect(ctx, tr.x - size * 0.16, tr.y - size * 0.55, size * 0.32, size * 0.95, 8); ctx.fill();
      const wob = i === at && rustle ? Math.sin(t * 30) * 0.08 : 0;
      ctx.save(); ctx.translate(tr.x, tr.y - size * 0.7); ctx.rotate(wob); ctx.fillStyle = '#3f8f3a'; ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, 7); ctx.fill(); ctx.fillStyle = '#58b94f'; ctx.beginPath(); ctx.arc(-size * 0.15, -size * 0.12, size * 0.36, 0, 7); ctx.fill(); ctx.restore();
      if (i === at && rustle) label(ctx, 'がさ', tr.x + size * 0.5, tr.y - size * 1.1, 16);
      if (peeking && SC.phase === 'play') { label(ctx, '👀', an.x + side * size * 0.2, an.y - size * 0.55, 24); cueRing(ctx, an.x, an.y, size * 0.6); }
    });
    if (SC.phase === 'sleep' || SC.phase === 'win') drawSleeper(ctx, im, an, size, t, SC.phase);
    G.draw(ctx, SC.phase === 'play');
    K.top(ctx, dt);
  });
}

// ===== つかまえる③: 空の 鳥。ずっと とんでいて、✨ ゆっくり すべる時が チャンス
function gameSora({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f }), G = gun(W, H);
  const size = Math.min(W, H) * 0.24, ground = H * 0.8;
  const SC = sleepCatch(K, sp, win, f);
  let t = 0, u = Math.random() * 6, limit = 40, glide = 0, nextG = 2.0, boost = 0;
  const an = { x: W / 2, y: H * 0.3, flip: false };
  K.hint('鳥が ✨ ゆっくり すべっている時に ねらって タップ! 2回 当てて ねむらせよう');
  const hud = () => K.hud(SC.phase === 'play' ? hearts(SC.hits, 2) + ' ⏱' + Math.ceil(Math.max(0, limit)) + 'びょう' : '💤 ねむった');
  hud();
  K.tap(p => {
    if (SC.phase === 'sleep') return SC.tapSleep(p, an, size);
    if (SC.phase !== 'play') return;
    G.fire(p, t, d => {
      if (SC.phase !== 'play') return false;
      const r = dist(d, an);
      if (r < size * (glide > 0 ? 0.7 : 0.3)) { SC.hit(null, () => { glide = 0; nextG = 2.2; boost = 1.2; }); hud(); return true; }
      K.say(r < size * 1.3 ? 'はずれ! びっくりして はやく なった' : 'はずれ! 鳥が 気づいて けいかい中…', 1.2); glide = 0; nextG = Math.max(nextG, 0) + 1.2; boost = 1.5;
      return false;
    });
  });
  return loop(dt => {
    t += dt; G.step(dt);
    if (SC.phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { SC.phase = 'lose'; K.say('とおくへ とんで いっちゃった…', 9); lose('✨ ゆっくり すべる時に ねらおう'); }
      boost = Math.max(0, boost - dt);
      if (glide > 0) glide -= dt; else { nextG -= dt; if (nextG <= 0) { glide = SC.hits ? 2.4 : 2.0; nextG = 2.4; } }
      const sp2 = glide > 0 ? 0.22 : boost > 0 ? 1.4 : 0.9;
      const ox = an.x; u += dt * sp2;
      an.x = W / 2 + Math.sin(u) * W * 0.36; an.y = H * 0.32 + Math.sin(u * 2) * H * 0.13;
      an.flip = an.x > ox;
    } else if (SC.phase === 'sleep' || SC.phase === 'win') an.y += (ground - an.y) * Math.min(1, dt * 2.5);
    window.GDBG = { game: 'h_sora', phase: SC.phase, cv: st.cv, W, H, cue: SC.phase === 'sleep' ? { x: an.x, y: an.y } : SC.phase === 'play' && glide > 0.5 ? { x: an.x, y: an.y } : null };
    const gr = ctx.createLinearGradient(0, 0, 0, ground); gr.addColorStop(0, '#6fc2ff'); gr.addColorStop(1, '#d8f1ff'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, ground);
    ctx.fillStyle = '#8fc562'; ctx.fillRect(0, ground, W, H - ground);
    for (let i = 0; i < 4; i++) emoji(ctx, '☁️', ((i * 160 + t * 18) % (W + 120)) - 60, H * (0.12 + (i % 2) * 0.32), 44);
    if (SC.phase === 'play') {
      drawSp(ctx, im, an.x, an.y + (glide > 0 ? 0 : Math.sin(t * 16) * 4), size, an.flip, glide > 0 ? 0 : Math.sin(t * 8) * 0.08);
      if (glide > 0) { label(ctx, '✨', an.x + size * 0.45, an.y - size * 0.45, 24); cueRing(ctx, an.x, an.y, size * 0.7); }
    } else if (SC.phase !== 'lose') drawSleeper(ctx, im, an, size, t, SC.phase);
    G.draw(ctx, SC.phase === 'play');
    K.top(ctx, dt);
  });
}

// ===== つかまえる④: 夜の サファリ。くらやみで 光る 目を ライトで てらす → 出てきた 時に うつ
function gameYoru({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f }), G = gun(W, H);
  const land = W > H, size = Math.min(W, H) * 0.27;
  const bushes = (land ? [[0.14, 0.58], [0.38, 0.72], [0.62, 0.58], [0.86, 0.72]] : [[0.25, 0.4], [0.75, 0.4], [0.25, 0.68], [0.75, 0.68]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  const SC = sleepCatch(K, sp, win, f);
  let t = 0, limit = 45, at = Math.floor(Math.random() * 4), waitT = 1.4, eyesT = 0, showT = 0;
  const light = { x: W / 2, y: H / 2 }, an = { x: 0, y: 0, flip: false };
  K.hint('くらやみで 光る 目 👀 を さがして タップ(ライトで てらす)→ 出てきたら ねらって タップ!');
  const hud = () => K.hud(SC.phase === 'play' ? hearts(SC.hits, 2) + ' ⏱' + Math.ceil(Math.max(0, limit)) + 'びょう' : '💤 ねむった');
  hud();
  const eyes = () => ({ x: bushes[at].x, y: bushes[at].y - size * 0.1 });
  const hideAway = (w = 1.2) => { showT = 0; eyesT = 0; at = other(4, at); waitT = w; };
  K.move(p => { light.x = p.x; light.y = p.y; });
  K.tap(p => {
    light.x = p.x; light.y = p.y;
    if (SC.phase === 'sleep') return SC.tapSleep(p, an, size);
    if (SC.phase !== 'play') return;
    if (showT <= 0) {
      if (eyesT > 0 && dist(p, eyes()) < size * 0.7) { showT = SC.hits ? 2.6 : 2.2; eyesT = 0; an.x = bushes[at].x; an.y = bushes[at].y - size * 0.28; an.flip = Math.random() < 0.5; SE.play('start'); K.say('ライトで てらした! いまだ、ねらって!'); }
      else K.say('光る 目を さがして タップ', 1);
      return;
    }
    G.fire(p, t, d => {
      if (SC.phase !== 'play') return false;
      if (showT > 0 && dist(d, an) < size * 0.7) { SC.hit(() => { showT = 0; }, () => hideAway()); hud(); return true; }
      if (showT > 0) { K.say('はずれ! しげみに にげた'); hideAway(1.0); }
      return false;
    });
  });
  return loop(dt => {
    t += dt; G.step(dt);
    if (SC.phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { SC.phase = 'lose'; K.say('夜の おくへ にげちゃった…', 9); lose('光る 目を てらして、出てきたら うとう'); }
      if (showT > 0) { showT -= dt; if (showT <= 0) { K.say('しげみに もどっちゃった'); hideAway(); } }
      else if (eyesT > 0) { eyesT -= dt; if (eyesT <= 0) hideAway(0.8); }
      else { waitT -= dt; if (waitT <= 0) eyesT = 2.6; }
    }
    window.GDBG = { game: 'h_yoru', phase: SC.phase, cv: st.cv, W, H, cue: SC.phase === 'sleep' ? { x: an.x, y: an.y } : SC.phase !== 'play' ? null : showT > 0.5 ? { x: an.x, y: an.y } : eyesT > 0.6 ? eyes() : null };
    // 夜の 草原
    ctx.fillStyle = '#1c3550'; ctx.fillRect(0, 0, W, H * 0.3); ctx.fillStyle = '#2f5a3a'; ctx.fillRect(0, H * 0.3, W, H * 0.7);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.sin(t * 2 + i) * 0.3) + ')'; ctx.fillRect((i * 83) % W, (i * 37) % (H * 0.26), 2, 2); }
    emoji(ctx, '🌙', W * 0.85, H * 0.1, 34);
    if (SC.phase === 'play' && showT > 0) drawSp(ctx, im, an.x, an.y, size, an.flip);
    for (const b of bushes) { ctx.fillStyle = '#24502c'; for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.ellipse(b.x + j * size * 0.2, b.y + size * 0.05, size * 0.3, size * 0.4, j * 0.25, 0, 7); ctx.fill(); } }
    if (SC.phase === 'sleep' || SC.phase === 'win') drawSleeper(ctx, im, an, size, t, SC.phase);
    // くらやみ(ライトの 所だけ 明るい)
    const lx = SC.phase === 'play' ? light.x : an.x, ly = SC.phase === 'play' ? light.y : an.y;
    const dk = ctx.createRadialGradient(lx, ly, size * 0.35, lx, ly, size * 1.25);
    dk.addColorStop(0, 'rgba(255,250,200,0.05)'); dk.addColorStop(1, SC.phase === 'play' ? 'rgba(4,10,28,0.88)' : 'rgba(4,10,28,0.55)');
    ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H);
    if (SC.phase === 'play' && eyesT > 0 && showT <= 0) { const e = eyes(); const on = Math.sin(t * 5) > -0.6; if (on) { ctx.fillStyle = '#ffe94d'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(e.x + s * 9, e.y, 6, 0, 7); ctx.fill(); } } cueRing(ctx, e.x, e.y, size * 0.45); }
    if (SC.phase === 'play' && showT > 0) { label(ctx, '👀', an.x + size * 0.42, an.y - size * 0.5, 24); cueRing(ctx, an.x, an.y, size * 0.65); }
    G.draw(ctx, SC.phase === 'play' && showT > 0);
    if (SC.phase === 'play' && showT <= 0) emoji(ctx, '🔦', light.x + 18, light.y + 18, 26);
    K.top(ctx, dt);
  });
}

// ===== つかまえる⑤: 足あとを たどれ。光る 足あとを じゅんばんに タップ → 見つけたら 止まった 時に うつ
function gameAshi({ st, im, sp, f, win, lose, c }) {
  const { ctx, W, H } = st, K = kit({ st, f }), G = gun(W, H), th = landTheme(c);
  const size = Math.min(W, H) * 0.26, land = W > H;
  const SC = sleepCatch(K, sp, win, f);
  const N = 5, trail = [];
  for (let i = 0; i < N; i++) { const k = i / (N - 1); trail.push(land ? { x: W * (0.1 + k * 0.62), y: H * (0.82 - (i % 2) * 0.16) } : { x: W * (0.5 + (i % 2 ? 0.2 : -0.2) * (1 - k * 0.3)), y: H * (0.84 - k * 0.42) }); }
  const spots = land ? [{ x: W * 0.84, y: H * 0.45 }, { x: W * 0.7, y: H * 0.36 }, { x: W * 0.9, y: H * 0.66 }] : [{ x: W * 0.5, y: H * 0.24 }, { x: W * 0.25, y: H * 0.3 }, { x: W * 0.75, y: H * 0.28 }];
  let t = 0, step = 0, phase = 'track', limit = 50, rest = 0, si = 0, wrongT = 0;
  const an = { x: spots[0].x, y: spots[0].y, tx: spots[0].x, ty: spots[0].y, flip: false };
  K.hint('光っている 足あと 🐾 を じゅんばんに タップして おいかけよう');
  const hud = () => K.hud(phase === 'track' ? `🐾${step}/${N} ⏱${Math.ceil(Math.max(0, limit))}びょう` : SC.phase === 'play' ? hearts(SC.hits, 2) + ' ⏱' + Math.ceil(Math.max(0, limit)) + 'びょう' : '💤 ねむった');
  hud();
  const moveOn = () => { rest = 0; si = other(spots.length, si); an.tx = spots[si].x; an.ty = spots[si].y; };
  K.tap(p => {
    if (phase === 'track') {
      if (dist(p, trail[step]) < Math.min(W, H) * 0.14) { step++; SE.play('ok'); hud(); if (step >= N) { phase = 'hunt'; rest = 2.4; SE.play('start'); K.say(sp.ja + 'を 見つけた!'); K.hint('止まって 👀 の時に ねらって タップ! 2回 当てて ねむらせよう'); hud(); } }
      else { wrongT++; K.say('光っている 足あとを タップ', 1); if (wrongT >= 8) { phase = 'hunt'; SC.phase = 'lose'; K.say('足あとを ふみあらして わからなく なった…', 9); lose('光っている 足あとだけ タップしよう'); } }
      return;
    }
    if (SC.phase === 'sleep') return SC.tapSleep(p, an, size);
    if (SC.phase !== 'play') return;
    G.fire(p, t, d => {
      if (SC.phase !== 'play') return false;
      const r = dist(d, an);
      if (r < size * (rest > 0 ? 0.6 : 0.3)) { SC.hit(() => { rest = 0; }, moveOn); hud(); return true; }
      K.say(r < size * 1.3 ? 'はずれ! びっくりして にげた' : 'はずれ! 音で 気づかれた', 1.2); moveOn();
      return false;
    });
  });
  return loop(dt => {
    t += dt; G.step(dt);
    if (phase === 'hunt' && SC.phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { SC.phase = 'lose'; K.say('足あとが きえちゃった…', 9); lose('止まって 👀 の時に ねらおう'); }
      if (rest > 0) { rest -= dt; if (rest <= 0) moveOn(); }
      else { const dx = an.tx - an.x, dy = an.ty - an.y, d = Math.hypot(dx, dy); if (d < 4) rest = SC.hits ? 2.8 : 2.3; else { const m = Math.min(d, 110 * dt); an.x += dx / d * m; an.y += dy / d * m; if (Math.abs(dx) > 1) an.flip = dx > 0; } }
    } else if (phase === 'track') { limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud(); if (limit <= 0) { phase = 'hunt'; SC.phase = 'lose'; K.say('足あとが きえちゃった…', 9); lose('光っている 足あとを じゅんばんに タップ'); } }
    window.GDBG = { game: 'h_ashi', phase: phase === 'track' ? 'track' : SC.phase, cv: st.cv, W, H, cue: phase === 'track' ? trail[step] : SC.phase === 'sleep' ? { x: an.x, y: an.y } : SC.phase === 'play' && rest > 0.6 ? { x: an.x, y: an.y } : null };
    paintLand(ctx, W, H, H * 0.2, th);
    emoji(ctx, th.deco[0], W * 0.12, H * 0.2, 46); emoji(ctx, th.deco[1], W * 0.9, H * 0.18, 34);
    for (let i = 0; i < N; i++) {
      if (i > step) break;
      const p = trail[i], cur = i === step && phase === 'track';
      ctx.save(); ctx.globalAlpha = cur ? 0.6 + Math.sin(t * 6) * 0.4 : 0.45; emoji(ctx, '🐾', p.x, p.y, cur ? 40 : 30, (i % 2 ? 0.3 : -0.3)); ctx.restore();
      if (cur) cueRing(ctx, p.x, p.y, 30);
    }
    if (phase === 'hunt') {
      if (SC.phase === 'play') { drawSp(ctx, im, an.x, an.y + (rest > 0 ? 0 : Math.abs(Math.sin(t * 10)) * -6), size, an.flip); if (rest > 0) { label(ctx, '👀', an.x + size * 0.42, an.y - size * 0.5, 24); cueRing(ctx, an.x, an.y, size * 0.65); } }
      else if (SC.phase !== 'lose') drawSleeper(ctx, im, an, size, t, SC.phase);
      G.draw(ctx, SC.phase === 'play');
    } else emoji(ctx, '🧒', W / 2 - 26, H - 36, 40);
    K.top(ctx, dt);
  });
}

// ===== つり の 共通: うきが しずんで「！」が 出たら おす(はやすぎると やりなおし)
function biter(K) {
  const b = { phase: 'wait', w: 1.6 + Math.random() * 1.4, nib: 0, nibT: 0, biteT: 0, dip: 0, miss: 0 };
  b.step = dt => {
    if (b.phase === 'wait') { b.w -= dt; if (b.w <= 0) { b.phase = 'nibble'; b.nib = 0; b.nibT = 0.5; } }
    else if (b.phase === 'nibble') { b.nibT -= dt; if (b.nibT <= 0) { b.nib++; if (b.nib <= 1) { b.dip = 6; b.nibT = 0.7; SE.play('land'); } else { b.phase = 'bite'; b.biteT = 1.6; SE.play('start'); } } }
    else if (b.phase === 'bite') { b.biteT -= dt; if (b.biteT <= 0) { b.miss++; SE.play('ng'); K.say('にげられた… 「！」が 出たら すぐ おそう'); b.phase = 'wait'; b.w = 1.4; } }
    b.dip = b.phase === 'bite' ? 22 : Math.max(0, b.dip - 30 * dt);
  };
  b.tap = () => { if (b.phase === 'bite') { b.phase = 'done'; SE.play('ok'); return true; } if (b.phase !== 'done') { SE.play('ng'); b.phase = 'wait'; b.w = 1.5; b.early = (b.early || 0) + 1; if (b.early >= 3) { b.early = 0; b.miss++; K.say('おしすぎて 魚が にげた… 「！」まで まとう'); } else K.say('まだだよ! 「！」まで まってね'); } return false; };
  b.draw = (ctx, x, y, t) => {
    const by = y + b.dip + Math.sin(t * 3) * 2;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, by + 6, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#e33'; ctx.beginPath(); ctx.arc(x, by - 2, 11, Math.PI, 0); ctx.fill();
    if (b.dip > 3) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 6, 22 + b.dip, 7, 0, 0, 7); ctx.stroke(); }
    if (b.phase === 'bite') label(ctx, '！', x + 34, y - 36, 56, '#ff3b3b');
  };
  return b;
}
function paintWater(ctx, W, H, top, t, c1, c2, flow = 0) {
  const wg = ctx.createLinearGradient(0, top, 0, H); wg.addColorStop(0, c1); wg.addColorStop(1, c2); ctx.fillStyle = wg; ctx.fillRect(0, top, W, H - top);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const y = top + 18 + i * (H - top) / 6; ctx.beginPath(); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, y + Math.sin(x / 30 + t * 1.5 + i - t * flow) * 3); ctx.stroke(); }
}

// ===== つり②: 川の 流れに まけるな。かかったら、魚が にげる 方と 反対がわを タップして ひきよせる
function gameKawa({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const top = H * 0.24, size = Math.min(W, H) * 0.26;
  const B = biter(K);
  let t = 0, phase = 'bite', pull = 40, dir = 1, dirT = 0, wrongs = 0, limit = 25;
  const fish = { x: W / 2, y: top + (H - top) * 0.45 };
  K.hint('うきが しずんで「！」が 出たら タップ');
  const hud = () => K.hud(phase === 'bite' ? `にげた ${B.miss}/3` : `ひきよせ ${Math.round(pull)}%`);
  hud();
  const turn = () => { dir = -dir; dirT = 1.6 + Math.random() * 0.9; SE.play('land'); };
  K.tap(p => {
    if (phase === 'bite') { if (B.tap()) { phase = 'fight'; dir = Math.random() < 0.5 ? -1 : 1; dirT = 2; SE.play('start'); K.say('かかった! 魚と 反対がわを タップ!'); K.hint('魚が ⬅ に にげたら 右を、➡ に にげたら 左を タップ!'); hud(); } return; }
    if (phase !== 'fight') return;
    const right = p.x > W / 2;
    if ((dir < 0 && right) || (dir > 0 && !right)) { pull = Math.min(100, pull + 9); SE.play('select'); }
    else { pull = Math.max(0, pull - 12); wrongs++; SE.play('ng'); K.say('そっちは 魚と 同じ 方だよ!', 1); }
    hud();
    if (pull >= 100) { phase = 'win'; K.say(`${sp.ja}が つれた!`, 9); win(); }
  });
  return loop(dt => {
    t += dt;
    if (phase === 'bite') { B.step(dt); hud(); if (B.miss >= 3) { phase = 'lose'; K.say('にげられちゃった…', 9); lose('うきが しずんで「！」が 出たら おそう'); } }
    else if (phase === 'fight') {
      limit -= dt; dirT -= dt; if (dirT <= 0) turn();
      pull = Math.max(0, pull - 5 * dt); hud();
      fish.x += ((W / 2 + dir * W * 0.3) - fish.x) * Math.min(1, dt * 2);
      fish.y = top + (H - top) * (0.75 - pull / 100 * 0.45);
      if (pull <= 0 || limit <= 0) { phase = 'lose'; K.say('流れに まけて 糸が のびきった…', 9); lose('魚と 反対がわを タップしよう'); }
    } else if (phase === 'win') fish.y += (top - fish.y) * Math.min(1, dt * 3);
    const btnX = dir > 0 ? W * 0.25 : W * 0.75;
    window.GDBG = { game: 'f_kawa', phase: phase === 'bite' ? B.phase : phase, cv: st.cv, W, H, cue: phase === 'bite' ? (B.phase === 'bite' && B.biteT < 1.3 ? { x: W / 2, y: H / 2 } : null) : phase === 'fight' && dirT > 0.35 && dirT < 2.2 ? { x: btnX, y: H * 0.8 } : null };
    // 川(流れが 右へ)
    ctx.fillStyle = '#9fdcff'; ctx.fillRect(0, 0, W, top); ctx.fillStyle = '#7cc26a'; ctx.fillRect(0, top - 22, W, 22); emoji(ctx, '🌲', W * 0.86, top - 40, 46); emoji(ctx, '🪨', W * 0.1, top - 12, 30);
    paintWater(ctx, W, H, top, t, '#6cc0c9', '#2b6f6a', 4);
    for (let i = 0; i < 5; i++) { const x = ((i * 130 + t * 90) % (W + 60)) - 30; label(ctx, '〰', x, top + 40 + i * (H - top) / 5, 18, 'rgba(255,255,255,.7)'); }
    emoji(ctx, '🧒', W * 0.5 - 30, top - 30, 40);
    const fx = phase === 'bite' ? W / 2 : fish.x, fy = phase === 'bite' ? top + (H - top) * 0.32 : fish.y;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.5, top - 55); ctx.lineTo(fx, fy); ctx.stroke();
    if (phase === 'bite') B.draw(ctx, fx, fy, t);
    else {
      drawSp(ctx, im, fish.x, fish.y, size, dir > 0, Math.sin(t * 10) * 0.12);
      if (phase === 'fight') {
        label(ctx, dir > 0 ? '➡ にげる!' : '⬅ にげる!', fish.x, fish.y - size * 0.6, 22, '#ffe14d');
        // おす がわ(反対がわ)を 光らせる
        ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(t * 8) * 0.12; ctx.fillStyle = '#fff36b'; ctx.fillRect(dir > 0 ? 0 : W / 2, top, W / 2, H - top); ctx.restore();
        label(ctx, dir > 0 ? '⬅ ここを タップ' : 'ここを タップ ➡', btnX, H * 0.8, 22);
        const bx = 10, bh = H * 0.5, byy = top + 10;
        ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, bx, byy, 20, bh, 10); ctx.fill();
        ctx.fillStyle = pull > 70 ? '#ffd34d' : '#7cf07a'; roundRect(ctx, bx + 3, byy + 3 + (bh - 6) * (1 - pull / 100), 14, (bh - 6) * pull / 100, 7); ctx.fill();
      }
    }
    K.top(ctx, dt, top + 26);
  });
}

// ===== つり③: 大物と つなひき。💦 つかれた時は れんだ、💢 あばれる時は がまん(おすと 糸が きれそうに なる)
function gameTsuna({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const top = H * 0.26, size = Math.min(W, H) * 0.4;
  const B = biter(K);
  let t = 0, phase = 'bite', mood = 'tired', moodT = 2.5, warn = 0, gauge = 10, strain = 0, lives = 3, limit = 35;
  K.hint('うきが しずんで「！」が 出たら タップ');
  const hud = () => K.hud(phase === 'bite' ? `にげた ${B.miss}/3` : `糸 ${hearts(lives, 3)}`);
  hud();
  K.tap(() => {
    if (phase === 'bite') { if (B.tap()) { phase = 'fight'; mood = 'tired'; moodT = 2.6; SE.play('start'); K.say('大物だ! 💦 の時に れんだ!'); K.hint('💦 つかれている時は れんだ! 💢 あばれる時は 手を はなして がまん'); hud(); } return; }
    if (phase !== 'fight') return;
    if (mood === 'tired') { gauge = Math.min(100, gauge + 6); SE.play('select'); if (gauge >= 100) { phase = 'win'; K.say(`${sp.ja}を つりあげた!`, 9); win(); } }
    else { strain += 30; SE.play('ng'); if (strain >= 100) { lives--; strain = 0; gauge = Math.max(0, gauge - 15); K.say('糸が きれそう! 💢 の時は がまん!'); hud(); if (lives <= 0) { phase = 'lose'; K.say('糸が きれちゃった…', 9); lose('💢 の時は おさないで がまん'); } } }
  });
  return loop(dt => {
    t += dt;
    if (phase === 'bite') { B.step(dt); hud(); if (B.miss >= 3) { phase = 'lose'; K.say('にげられちゃった…', 9); lose('うきが しずんで「！」が 出たら おそう'); } }
    else if (phase === 'fight') {
      limit -= dt; moodT -= dt; strain = Math.max(0, strain - 40 * dt);
      if (mood === 'tired' && moodT < 0.6) warn = 1;
      if (moodT <= 0) { warn = 0; if (mood === 'tired') { mood = 'angry'; moodT = 1.6 + Math.random() * 0.8; SE.play('land'); } else { mood = 'tired'; moodT = 2.4 + Math.random() * 0.8; SE.play('start'); } }
      if (mood === 'angry') gauge = Math.max(0, gauge - 4 * dt);
      if (limit <= 0) { phase = 'lose'; K.say('大物の 力に まけちゃった…', 9); lose('💦 の時に れんだしよう'); }
    }
    window.GDBG = { game: 'f_tsuna', phase: phase === 'bite' ? B.phase : phase, cv: st.cv, W, H, cue: phase === 'bite' ? (B.phase === 'bite' && B.biteT < 1.3 ? { x: W / 2, y: H / 2 } : null) : phase === 'fight' && mood === 'tired' && moodT > 0.75 ? { x: W / 2, y: H * 0.7 } : null };
    ctx.fillStyle = '#8fd0ff'; ctx.fillRect(0, 0, W, top);
    paintWater(ctx, W, H, top, t, '#2f8fd6', '#0a3a6e');
    // ボート
    ctx.fillStyle = '#c0703a'; ctx.beginPath(); ctx.moveTo(W * 0.08, top - 18); ctx.lineTo(W * 0.42, top - 18); ctx.lineTo(W * 0.36, top + 6); ctx.lineTo(W * 0.14, top + 6); ctx.fill();
    emoji(ctx, '🧒', W * 0.24, top - 40, 40);
    const fy = phase === 'bite' ? top + (H - top) * 0.3 : top + (H - top) * (0.85 - gauge / 100 * 0.6);
    const fx = phase === 'bite' ? W * 0.62 : W * 0.62 + (mood === 'angry' && phase === 'fight' ? Math.sin(t * 20) * 14 : 0);
    ctx.strokeStyle = strain > 60 ? '#ff6b6b' : '#fff'; ctx.lineWidth = strain > 60 ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(W * 0.34, top - 60); ctx.lineTo(fx, fy); ctx.stroke();
    if (phase === 'bite') B.draw(ctx, fx, fy, t);
    else {
      drawSp(ctx, phase === 'win' ? im : im, fx, fy + size * 0.2, size, false, Math.sin(t * (mood === 'angry' ? 12 : 3)) * 0.1);
      if (phase === 'fight') {
        if (mood === 'tired') { label(ctx, '💦 つかれてる! れんだ!', W / 2, H * 0.72, 22, '#bff3ff'); if (warn) label(ctx, '⚠️ くるぞ!', W / 2, H * 0.62, 20, '#ffd34d'); }
        else { label(ctx, '💢 あばれてる! がまん!', W / 2, H * 0.72, 22, '#ff8b8b'); ctx.save(); ctx.globalAlpha = 0.15; ctx.fillStyle = '#ff3b3b'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
        const bx = W - 30, bh = H * 0.5, byy = H * 0.3;
        ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, bx, byy, 20, bh, 10); ctx.fill();
        ctx.fillStyle = '#7cf07a'; roundRect(ctx, bx + 3, byy + 3 + (bh - 6) * (1 - gauge / 100), 14, (bh - 6) * gauge / 100, 7); ctx.fill();
        if (strain > 0) { ctx.fillStyle = 'rgba(255,90,90,.9)'; roundRect(ctx, 14, H * 0.3 + (H * 0.5) * (1 - strain / 100), 12, H * 0.5 * strain / 100, 6); ctx.fill(); }
      }
    }
    K.top(ctx, dt, top + 26);
  });
}

// ===== つり④: 氷の あなづり。魚の かげが あなの 下で 止まって 🫧 あわが 出たら、その あなを タップ(2回)
function gameKoori({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const land = W > H, size = Math.min(W, H) * 0.24;
  const holes = (land ? [[0.2, 0.62], [0.5, 0.48], [0.8, 0.62]] : [[0.25, 0.48], [0.75, 0.5], [0.5, 0.76]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  const shadow = im ? shadowOf(im, 0.6) : null;
  let t = 0, phase = 'play', hits = 0, limit = 40, at = 0, bub = 0, waitT = 1.5, flee = 0, wrong = 0;
  const fish = { x: W * 0.1, y: H * 0.9, flip: false };
  K.hint('氷の 下の 魚の かげを 見よう。あなの 下で 🫧 あわが 出たら、その あなを タップ!');
  const hud = () => K.hud(phase === 'play' ? `つれた ${hits}/2　⏱${Math.ceil(Math.max(0, limit))}びょう` : 'つれた!');
  hud();
  const target = () => (bub > 0 || waitT < 9 ? holes[at] : null);
  const nextHole = () => { at = other(holes.length, at); bub = 0; waitT = 1.6; };
  K.tap(p => {
    if (phase !== 'play') return;
    const i = holes.findIndex(h => dist(p, h) < size * 0.6);
    if (i < 0) return;
    if (i === at && bub > 0) { hits++; SE.play('ok'); hud(); if (hits >= 2) { phase = 'win'; K.say(`${sp.ja}が つれた!`, 9); win(); } else { K.say('1ぴき め! もう1回!'); nextHole(); } }
    else { SE.play('ng'); wrong++; K.say(bub > 0 ? 'あわが 出ている あなだよ' : 'あわが 出るまで まってね'); flee = 1.0; nextHole(); if (wrong >= 4) { phase = 'lose'; K.say('音で 魚が こわがって いなくなった…', 9); lose('🫧 あわが 出た あなだけ タップしよう'); } }
  });
  return loop(dt => {
    t += dt;
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; K.say('魚が 来なく なっちゃった…', 9); lose('🫧 あわが 出た あなを タップ'); }
      flee = Math.max(0, flee - dt);
      const h = holes[at], d = dist(fish, { x: h.x, y: h.y + 6 });
      if (bub > 0) { bub -= dt; if (bub <= 0) { K.say('いっちゃった… つぎの あなを 見よう', 1); nextHole(); } }
      else if (d < 4) { waitT -= dt; if (waitT <= 0.9 && waitT + dt > 0.9) { /* 止まった */ } if (waitT <= 0) { bub = 2.0; SE.play('land'); } }
      else { const v = flee > 0 ? 200 : 90, m = Math.min(d, v * dt); fish.x += (h.x - fish.x) / d * m; fish.y += (h.y + 6 - fish.y) / d * m; fish.flip = h.x > fish.x; }
    }
    window.GDBG = { game: 'f_koori', phase, cv: st.cv, W, H, cue: phase === 'play' && bub > 0.3 ? holes[at] : null };
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e9f6ff'); gr.addColorStop(1, '#bcdcf3'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo((i * 97) % W, (i * 61) % H); ctx.lineTo((i * 97) % W + 40, (i * 61) % H + 18); ctx.stroke(); }
    for (const [i, h] of holes.entries()) {
      ctx.fillStyle = '#1f5f8f'; ctx.beginPath(); ctx.ellipse(h.x, h.y, size * 0.5, size * 0.28, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
      if (i === at && bub > 0 && phase === 'play') { for (let j = 0; j < 3; j++) emoji(ctx, '🫧', h.x - 16 + j * 16, h.y - 18 - ((t * 40 + j * 13) % 30), 18); cueRing(ctx, h.x, h.y, size * 0.6); }
    }
    // 氷の 下の 魚の かげ(あなの 上では はっきり 見える)
    if (shadow && phase !== 'win') drawSp(ctx, shadow, fish.x, fish.y, size, fish.flip, Math.sin(t * 5) * 0.05, holes.some(h => dist(fish, h) < size * 0.4) ? 1 : 0.6);
    emoji(ctx, '🧒', W * 0.1, H * 0.12, 40); emoji(ctx, '⛄', W * 0.88, H * 0.12, 34);
    if (phase === 'win') drawSp(ctx, im, holes[at].x, holes[at].y - size * 0.6 - Math.min(1, t % 9) * 10, size, false, Math.sin(t * 9) * 0.15);
    K.top(ctx, dt, H * 0.24);
  });
}

// ===== つり⑤: 浅瀬の あみすくい。上から 見た 浅い 水。えさを 食べて ✨ 止まった時に タップで すくう(にた かげは ちがう魚)
function gameAmi({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const size = Math.min(W, H) * 0.22;
  const shadow = im ? shadowOf(im, 0.4) : null;
  const rnd = () => ({ x: W * (0.12 + Math.random() * 0.76), y: H * (0.18 + Math.random() * 0.7) });
  const me = Object.assign({ tx: 0, ty: 0, rest: 0, flip: false, boost: 0 }, rnd());
  const decoys = [0, 1, 2].map(() => Object.assign({ tx: 0, ty: 0, flip: false }, rnd()));
  const aim = o => { const p = rnd(); o.tx = p.x; o.ty = p.y; };
  aim(me); decoys.forEach(aim);
  let t = 0, phase = 'play', limit = 30, net = 9, nx = 0, ny = 0, splash = 0;
  K.hint('本物の 色の 魚が ✨ えさを 食べて 止まったら タップで すくおう');
  const hud = () => K.hud(phase === 'play' ? `⏱${Math.ceil(Math.max(0, limit))}びょう` : 'すくった!');
  hud();
  K.tap(p => {
    if (phase !== 'play' || net < 0.6) return;
    net = 0; nx = p.x; ny = p.y; SE.play('select');
    if (dist(p, me) < size * (me.rest > 0 ? 0.75 : 0.35)) { phase = 'win'; K.say(`${sp.ja}を すくった!`, 9); win(); return; }
    splash++;
    if (splash >= 5) { phase = 'lose'; K.say('水が にごって 見えなく なった…', 9); lose('✨ 止まった 時だけ すくおう'); return; }
    if (dist(p, me) < size * 1.3 || me.rest > 0) { K.say('水が ゆれて にげた! 止まるまで まとう'); me.rest = 0; me.boost = 1.5; aim(me); }
    else if (decoys.some(d => dist(p, d) < size * 0.6)) K.say('それは ちがう 魚の かげだよ', 1);
  });
  return loop(dt => {
    t += dt; net += dt;
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; K.say('にげられちゃった…', 9); lose('✨ 止まって えさを 食べている 時に すくおう'); }
      me.boost = Math.max(0, me.boost - dt);
      if (me.rest > 0) { me.rest -= dt; if (me.rest <= 0) aim(me); }
      else { const d = dist(me, { x: me.tx, y: me.ty }); if (d < 4) { if (Math.random() < 0.7) { me.rest = 2.3; SE.play('land'); } else aim(me); } else { const m = Math.min(d, (me.boost > 0 ? 200 : 100) * dt); me.flip = me.tx > me.x; me.x += (me.tx - me.x) / d * m; me.y += (me.ty - me.y) / d * m; } }
      for (const o of decoys) { const d = dist(o, { x: o.tx, y: o.ty }); if (d < 4) aim(o); else { const m = Math.min(d, 80 * dt); o.flip = o.tx > o.x; o.x += (o.tx - o.x) / d * m; o.y += (o.ty - o.y) / d * m; } }
    }
    window.GDBG = { game: 'f_ami', phase, cv: st.cv, W, H, cue: phase === 'play' && me.rest > 0.6 ? { x: me.x, y: me.y } : null };
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9fe6e6'); gr.addColorStop(1, '#58b8c8'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = 'rgba(120,100,70,.35)'; ctx.beginPath(); ctx.ellipse((i * 113) % W, (i * 71) % H, 10 + (i % 3) * 5, 7, i, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((i * 150 + t * 20) % W, (i * 90) % H, 30 + (t * 20 + i * 10) % 40, 0, 7); ctx.stroke(); }
    if (shadow) for (const o of decoys) drawSp(ctx, shadow, o.x, o.y, size * 0.95, o.flip, Math.sin(t * 6 + o.x) * 0.08);
    if (phase !== 'win') { drawSp(ctx, im, me.x, me.y, size, me.flip, me.rest > 0 ? 0 : Math.sin(t * 8) * 0.1); if (me.rest > 0 && phase === 'play') { label(ctx, '✨', me.x + size * 0.45, me.y - size * 0.4, 22); cueRing(ctx, me.x, me.y, size * 0.7); } }
    else { drawSp(ctx, im, nx, ny - 10, size, me.flip); emoji(ctx, '🪣', nx, ny + size * 0.4, size * 0.6); }
    if (net < 0.35) { const k = net / 0.35; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(nx, ny, size * 0.55, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); ctx.restore(); }
    K.top(ctx, dt);
  });
}

// ===== むしとり②: 木を ゆらせ。木を 3回 たたく → 落ちてくる 虫の 下に かごを うごかして キャッチ
function gameKi({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const size = Math.min(W, H) * 0.2, ground = H * 0.86;
  const trunk = { x: W / 2, y: H * 0.5 };
  let t = 0, phase = 'shake', knocks = 0, shake = 0, misses = 0, limit = 40, moves = 0;
  const bug = { x: 0, y: 0, vy: 0, x0: 0 }, basket = { x: W / 2 };
  const nuts = [];
  K.hint('木の みきを 3回 タップして ゆらそう');
  const hud = () => K.hud(`${phase === 'shake' ? `ドン ${knocks}/3　` : ''}のがした ${misses}/2`);
  hud();
  K.tap(p => {
    if (phase === 'shake') {
      if (Math.abs(p.x - trunk.x) < W * 0.14 && p.y > H * 0.32 && p.y < ground) { knocks++; shake = 0.4; SE.play('land'); hud(); if (knocks >= 3) { phase = 'fall'; bug.x0 = W * (0.15 + Math.random() * 0.7); bug.x = bug.x0; bug.y = H * 0.18; bug.vy = 0; moves = 0; K.say(`${sp.ja}が 落ちてきた! かげの 下に かごを!`); K.hint('かげの 所を タップすると かごが うごくよ(2回まで)'); nuts.push({ x: W * (0.15 + Math.random() * 0.7), y: H * 0.18, vy: 0 }); hud(); } }
      else K.say('木の みきを タップ!', 1);
    } else if (phase === 'fall') { if (moves >= 2) { K.say('かごは 2回まで! よく 見てから うごかそう', 1); return; } moves++; basket.x = clamp(p.x, size * 0.6, W - size * 0.6); SE.play('select'); }
  });
  return loop(dt => {
    t += dt; shake = Math.max(0, shake - dt);
    if (phase === 'shake' || phase === 'fall') { limit -= dt; if (limit <= 0) { phase = 'lose'; K.say('虫が 木の 上に かくれちゃった…', 9); lose('落ちる 虫の かげに かごを うごかそう'); } }
    if (phase === 'fall') {
      bug.vy = Math.min(150, bug.vy + 140 * dt); bug.y += bug.vy * dt; bug.x = bug.x0 + Math.sin(t * 3) * 12;
      if (bug.y >= ground - size * 0.4) {
        if (Math.abs(bug.x - basket.x) < size * 0.45) { phase = 'win'; SE.play('ok'); K.say(`${sp.ja}を キャッチ!`, 9); win(); }
        else { misses++; SE.play('ng'); hud(); if (misses >= 2) { phase = 'lose'; K.say('とんで いっちゃった…', 9); lose('落ちる 虫の かげに かごを うごかそう'); } else { phase = 'shake'; knocks = 0; K.say('とんで 木に もどった! もう1回 ゆらそう'); K.hint('木の みきを 3回 タップして ゆらそう'); hud(); } }
      }
    }
    for (const n of nuts) { n.vy += 200 * dt; n.y += n.vy * dt; }
    for (let i = nuts.length - 1; i >= 0; i--) if (nuts[i].y > H) nuts.splice(i, 1);
    window.GDBG = { game: 'b_ki', phase, cv: st.cv, W, H, cue: phase === 'shake' ? { x: trunk.x, y: H * 0.66 } : phase === 'fall' && Math.abs(bug.x - basket.x) > size * 0.3 ? { x: bug.x, y: ground } : null };
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(0.6, '#e6f8ff'); gr.addColorStop(0.61, '#9fdc7c'); gr.addColorStop(1, '#5fae4e'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const wob = shake > 0 ? Math.sin(t * 50) * 6 : 0;
    ctx.fillStyle = '#7a5230'; roundRect(ctx, trunk.x - W * 0.07 + wob * 0.3, H * 0.3, W * 0.14, ground - H * 0.3, 12); ctx.fill();
    if (phase === 'shake') { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; ctx.strokeStyle = '#fff36b'; ctx.lineWidth = 5; roundRect(ctx, trunk.x - W * 0.08, H * 0.45, W * 0.16, H * 0.35, 12); ctx.stroke(); ctx.restore(); label(ctx, 'ドン!', trunk.x, H * 0.62, 22, '#fff'); }
    ctx.fillStyle = '#3f8f3a'; for (const [dx, dy, r] of [[-0.22, 0.2, 0.2], [0.22, 0.2, 0.2], [0, 0.12, 0.24], [-0.1, 0.28, 0.18], [0.12, 0.28, 0.18]]) { ctx.beginPath(); ctx.arc(trunk.x + dx * W + wob, dy * H, r * Math.min(W, H * 0.9), 0, 7); ctx.fill(); }
    for (const n of nuts) emoji(ctx, '🌰', n.x, n.y, 22);
    if (phase === 'fall') {
      const k = clamp((bug.y - H * 0.18) / (ground - H * 0.18), 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + k * 0.25) + ')'; ctx.beginPath(); ctx.ellipse(bug.x, ground, size * (0.3 + k * 0.3), 8, 0, 0, 7); ctx.fill();
      cueRing(ctx, bug.x, ground, size * 0.6);
      drawSp(ctx, im, bug.x, bug.y, size, false, t * 4);
    }
    if (phase === 'win') drawSp(ctx, im, basket.x, ground - size * 0.5, size);
    emoji(ctx, '🧺', basket.x, ground - 4, size * 1.0);
    K.top(ctx, dt);
  });
}

// ===== むしとり③: 夜の ライトトラップ。白い まくに ✨ とまったら タップ(にた かげの 虫は ちがう)
function gameAkari({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const size = Math.min(W, H) * 0.2;
  const sheet = { x: W * 0.5, y: H * 0.5, w: Math.min(W * 0.7, 300), h: H * 0.5 };
  const shadow = im ? shadowOf(im, 0.7) : null;
  const onSheet = () => ({ x: sheet.x + (Math.random() - 0.5) * sheet.w * 0.7, y: sheet.y + (Math.random() - 0.5) * sheet.h * 0.6 });
  const around = () => ({ x: W * (0.1 + Math.random() * 0.8), y: H * (0.1 + Math.random() * 0.8) });
  const me = Object.assign({ tx: 0, ty: 0, rest: 0, away: 2, flip: false }, around());
  const others = [0, 1, 2].map(() => Object.assign({ tx: 0, ty: 0, flip: false }, around()));
  const go = (o, sh) => { const p = sh ? onSheet() : around(); o.tx = p.x; o.ty = p.y; };
  go(me, false); others.forEach(o => go(o, Math.random() < 0.5));
  let t = 0, phase = 'play', limit = 35, hops = 0, net = 9, nx = 0, ny = 0, swings = 0;
  K.hint('ライトに 虫が あつまってくる。本物の 色の 虫が 白い まくに ✨ とまったら タップ!');
  const hud = () => K.hud(phase === 'play' ? `⏱${Math.ceil(Math.max(0, limit))}びょう` : 'つかまえた!');
  hud();
  K.tap(p => {
    if (phase !== 'play' || net < 0.6) return;
    net = 0; nx = p.x; ny = p.y; SE.play('select');
    if (dist(p, me) < size * (me.rest > 0 ? 0.75 : 0.2)) { phase = 'win'; K.say(`${sp.ja}を つかまえた!`, 9); win(); return; }
    swings++;
    if (swings >= 4) { phase = 'lose'; K.say('あみの 風で 虫が はなれていった…', 9); lose('白い まくに ✨ とまった時だけ あみを ふろう'); return; }
    if (dist(p, me) < size * 1.3 || me.rest > 0) { K.say('にげちゃった! また もどってくるよ'); me.rest = 0; me.away = 1.5; go(me, false); }
    else if (others.some(o => dist(p, o) < size * 0.6)) K.say('それは ちがう 虫だよ', 1);
  });
  return loop(dt => {
    t += dt; net += dt;
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; K.say('夜が あけちゃった…', 9); lose('白い まくに ✨ とまった時に タップ'); }
      me.away = Math.max(0, me.away - dt);
      if (me.rest > 0) { me.rest -= dt; if (me.rest <= 0) { hops++; go(me, false); } }
      else { const d = dist(me, { x: me.tx, y: me.ty }); if (d < 4) { if (me.away <= 0 && Math.abs(me.x - sheet.x) < sheet.w / 2 && Math.abs(me.y - sheet.y) < sheet.h / 2) { me.rest = 2.3; SE.play('land'); } else go(me, me.away <= 0 && Math.random() < 0.7); } else { const m = Math.min(d, 130 * dt); me.flip = me.tx > me.x; me.x += (me.tx - me.x) / d * m + Math.sin(t * 9) * 0.8; me.y += (me.ty - me.y) / d * m + Math.cos(t * 11) * 0.8; } }
      for (const o of others) { const d = dist(o, { x: o.tx, y: o.ty }); if (d < 4) go(o, Math.random() < 0.6); else { const m = Math.min(d, 120 * dt); o.flip = o.tx > o.x; o.x += (o.tx - o.x) / d * m; o.y += (o.ty - o.y) / d * m; } }
    }
    window.GDBG = { game: 'b_akari', phase, cv: st.cv, W, H, cue: phase === 'play' && me.rest > 0.6 ? { x: me.x, y: me.y } : null };
    ctx.fillStyle = '#0f1d38'; ctx.fillRect(0, 0, W, H);
    const lg = ctx.createRadialGradient(sheet.x, sheet.y, 10, sheet.x, sheet.y, Math.max(W, H) * 0.6); lg.addColorStop(0, 'rgba(255,250,210,.55)'); lg.addColorStop(1, 'rgba(255,250,210,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f7f5ea'; ctx.fillRect(sheet.x - sheet.w / 2, sheet.y - sheet.h / 2, sheet.w, sheet.h);
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sheet.x - sheet.w / 2 - 10, sheet.y - sheet.h / 2); ctx.lineTo(sheet.x + sheet.w / 2 + 10, sheet.y - sheet.h / 2); ctx.stroke();
    emoji(ctx, '💡', sheet.x, sheet.y - sheet.h / 2 - 14, 30);
    ctx.fillStyle = '#20402a'; ctx.fillRect(0, H * 0.88, W, H * 0.12);
    if (shadow) for (const o of others) drawSp(ctx, shadow, o.x, o.y + Math.sin(t * 14 + o.x) * 3, size * 0.9, o.flip);
    if (phase !== 'win') { drawSp(ctx, im, me.x, me.y + (me.rest > 0 ? 0 : Math.sin(t * 14) * 3), size, me.flip); if (me.rest > 0 && phase === 'play') { label(ctx, '✨', me.x + size * 0.45, me.y - size * 0.45, 22); cueRing(ctx, me.x, me.y, size * 0.7); } }
    else drawSp(ctx, im, nx, ny, size);
    if (net < 0.35) { const k = net / 0.35; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(nx, ny, size * 0.55, 0, 7); ctx.stroke(); ctx.restore(); emoji(ctx, '🥅', nx, ny - size * 0.6, 30); }
    K.top(ctx, dt);
  });
}

// ===== むしとり④: 水の中の 虫。🫧 あわが 出た 所に 虫が 息を すいに 上がってくる → ✨ 出ている 間に すくう
function gameMizu({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const size = Math.min(W, H) * 0.22, land = W > H;
  const spots = (land ? [[0.18, 0.4], [0.42, 0.7], [0.62, 0.38], [0.84, 0.68]] : [[0.25, 0.32], [0.75, 0.34], [0.3, 0.7], [0.72, 0.72]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  let t = 0, phase = 'play', limit = 35, at = Math.floor(Math.random() * 4), bub = 0, up = 0, waitT = 1.2, net = 9, nx = 0, ny = 0;
  K.hint('🫧 あわが 出たら、そこに 虫が 上がってくるよ。顔を 出して ✨ の時に タップで すくおう');
  const hud = () => K.hud(phase === 'play' ? `⏱${Math.ceil(Math.max(0, limit))}びょう` : 'すくった!');
  hud();
  const dive = (w = 1.4) => { up = 0; bub = 0; at = other(4, at); waitT = w; };
  K.tap(p => {
    if (phase !== 'play' || net < 0.6) return;
    net = 0; nx = p.x; ny = p.y; SE.play('select');
    const s = spots[at];
    if (up > 0 && dist(p, s) < size * 0.8) { phase = 'win'; K.say(`${sp.ja}を すくった!`, 9); win(); return; }
    if (dist(p, s) < size * 1.2 && bub > 0) K.say('まだ もぐってる! 顔を 出すまで まって', 1);
    else if (up > 0 || bub > 0) { K.say('水が ゆれて もぐっちゃった'); dive(1.6); }
  });
  return loop(dt => {
    t += dt; net += dt;
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; K.say('水の そこへ いっちゃった…', 9); lose('🫧 のあと 顔を 出した時に すくおう'); }
      if (up > 0) { up -= dt; if (up <= 0) { K.say('もぐっちゃった。つぎの あわを 見よう', 1); dive(); } }
      else if (bub > 0) { bub -= dt; if (bub <= 0) { up = 2.2; SE.play('land'); } }
      else { waitT -= dt; if (waitT <= 0) bub = 1.1; }
    }
    window.GDBG = { game: 'b_mizu', phase, cv: st.cv, W, H, cue: phase === 'play' && up > 0.5 ? spots[at] : null };
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5aa889'); gr.addColorStop(1, '#2d6d5c'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#3fa04a'; ctx.beginPath(); ctx.ellipse((i * 131 + 40) % W, (i * 89 + 30) % H, 26, 18, i, 0.3, 6.1); ctx.lineTo((i * 131 + 40) % W, (i * 89 + 30) % H); ctx.fill(); }
    emoji(ctx, '🌾', W * 0.05, H * 0.92, 40); emoji(ctx, '🌾', W * 0.95, H * 0.1, 36);
    const s = spots[at];
    if (phase === 'play' && bub > 0) { for (let j = 0; j < 3; j++) emoji(ctx, '🫧', s.x - 14 + j * 14, s.y - ((t * 50 + j * 17) % 34), 18); }
    if (up > 0 || phase === 'win') {
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y + size * 0.2, size * 0.6 + Math.sin(t * 4) * 4, size * 0.2, 0, 0, 7); ctx.stroke();
      drawSp(ctx, im, s.x, s.y + (phase === 'win' ? -10 : 0), size);
      if (phase === 'play') { label(ctx, '✨', s.x + size * 0.45, s.y - size * 0.45, 22); cueRing(ctx, s.x, s.y, size * 0.75); }
    }
    if (net < 0.35) { const k = net / 0.35; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(nx, ny, size * 0.55, 0, 7); ctx.stroke(); ctx.restore(); emoji(ctx, '🥅', nx, ny - size * 0.6, 30); }
    K.top(ctx, dt);
  });
}

// ===== むしとり⑤: なき声・光を さがせ(夜の 草むら)。♪ や 光が 出た 草を タップ → 近づいたら もう1回
function gameKoe({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st, K = kit({ st, f });
  const glow = /ホタル|ユキムシ/.test(sp.ja);
  const size = Math.min(W, H) * 0.2, land = W > H;
  const grass = (land ? [[0.1, 0.55], [0.28, 0.78], [0.46, 0.55], [0.64, 0.78], [0.82, 0.55], [0.92, 0.82]] : [[0.2, 0.36], [0.5, 0.3], [0.8, 0.36], [0.2, 0.66], [0.5, 0.74], [0.8, 0.66]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  let t = 0, phase = 'play', limit = 40, at = Math.floor(Math.random() * 6), sig = 0, quiet = 1.2, found = 0, showT = 0, wrong = 0;
  const sign = glow ? '✨' : '♪';
  K.hint(glow ? '草むらで ぴかっと 光った 所を タップ! 2回 見つけると つかまえられる' : '「♪」と なき声が した 草を タップ! 2回 見つけると つかまえられる');
  const hud = () => K.hud(phase === 'play' ? `🔍${found}/2 ⏱${Math.ceil(Math.max(0, limit))}びょう` : 'つかまえた!');
  hud();
  const hop = (q = 1.2) => { sig = 0; quiet = q; at = other(6, at); };
  K.tap(p => {
    if (phase !== 'play') return;
    const i = grass.findIndex(g => dist(p, g) < size * 0.8);
    if (i < 0) return;
    if (i === at && sig > 0) {
      found++; SE.play('ok'); hud();
      if (found >= 2) { phase = 'win'; showT = 9; K.say(`${sp.ja}を つかまえた!`, 9); win(); }
      else { showT = 0.9; K.say(glow ? 'いた! でも とんだ… つぎの 光を まとう' : 'いた! でも はねた… つぎの なき声を まとう'); hop(1.4); }
    } else { SE.play('ng'); wrong++; if (wrong >= 5) { phase = 'lose'; K.say('虫が だまって かくれちゃった…', 9); lose(sign + ' が 出た 草だけ タップしよう'); return; } K.say(sig > 0 ? (glow ? '光った 草は べつの 所だよ' : 'なき声は べつの 草だよ') : 'しずかに まとう… ' + sign + ' が 出たら タップ', 1.4); if (sig > 0) hop(1.6); }
  });
  return loop(dt => {
    t += dt; showT = Math.max(0, showT - dt);
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; K.say('しずかに なっちゃった…', 9); lose(sign + ' が 出た 草を タップしよう'); }
      if (sig > 0) { sig -= dt; if (sig <= 0) hop(1.0); }
      else { quiet -= dt; if (quiet <= 0) { sig = 2.4; SE.play('select'); } }
    }
    window.GDBG = { game: 'b_koe', phase, cv: st.cv, W, H, cue: phase === 'play' && sig > 0.5 && sig < 2.2 ? grass[at] : null };
    ctx.fillStyle = '#122640'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#1f3d2a'; ctx.fillRect(0, H * 0.2, W, H * 0.8);
    emoji(ctx, '🌙', W * 0.86, H * 0.08, 30);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.sin(t * 2 + i) * 0.3) + ')'; ctx.fillRect((i * 71) % W, (i * 29) % (H * 0.18), 2, 2); }
    grass.forEach((g, i) => {
      const on = i === at && sig > 0 && phase === 'play';
      ctx.fillStyle = on && glow && Math.sin(t * 7) > 0 ? '#4f8f3f' : '#2c5a33';
      for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(g.x + j * 10 - 6, g.y + 22); ctx.quadraticCurveTo(g.x + j * 14, g.y - 30 - Math.abs(j) * -8, g.x + j * 18 + Math.sin(t * 2 + i) * 3, g.y - 34 + Math.abs(j) * 8); ctx.lineTo(g.x + j * 10 + 6, g.y + 22); ctx.fill(); }
      if (on) {
        if (glow) { if (Math.sin(t * 7) > 0) { const gg = ctx.createRadialGradient(g.x, g.y - 8, 2, g.x, g.y - 8, 34); gg.addColorStop(0, 'rgba(230,255,120,.95)'); gg.addColorStop(1, 'rgba(230,255,120,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(g.x, g.y - 8, 34, 0, 7); ctx.fill(); } }
        else label(ctx, '♪', g.x + 14 + Math.sin(t * 5) * 4, g.y - 46 - (t * 30 % 14), 26, '#ffe680');
        cueRing(ctx, g.x, g.y - 6, size * 0.75);
      }
    });
    if (showT > 0 && phase !== 'win') { const g = grass[at]; ctx.save(); ctx.globalAlpha = Math.min(1, showT); drawSp(ctx, im, g.x, g.y - 20, size * 0.8); ctx.restore(); }
    if (phase === 'win') { drawSp(ctx, im, W / 2, H / 2, size * 1.4); emoji(ctx, '🥅', W / 2, H / 2 - size, 34); }
    K.top(ctx, dt);
  });
}
const GAME_OF = { h_mori: gameMori, h_sora: gameSora, h_yoru: gameYoru, h_ashi: gameAshi, f_kawa: gameKawa, f_tsuna: gameTsuna, f_koori: gameKoori, f_ami: gameAmi, b_ki: gameKi, b_akari: gameAkari, b_mizu: gameMizu, b_koe: gameKoe };
