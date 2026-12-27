// ---------- ミニゲーム 3つ(つかまえる・つり・むしとり)。どれも「合図を 見て おす」ので、運だけでは きまらない
// 中で 遊ぶ ゲームは 生き物と 国で かわる(vars.js の pickVariant。前と 同じ ゲームは 出にくい)
function startGame(c, kind, force) {
  const s = chooseTarget(c, kind); if (s == null) return;
  const v = force || pickVariant(c, s);
  markPlay(c, kind); markVariant(kind, v); save();
  window.BGM_GAME = { fish: 'fish', bug: 'bug' }[kind] || 'catch'; // あそびに あわせた 曲
  const sp = SP[s];
  const f = gameFrame(`<small class="gc">${esc(CI[c].ja)}</small>${VAR[v].icon} ${VAR[v].name}`);
  const done = { over: false };
  const win = () => { if (done.over) return; done.over = true; SE.play('clear'); setTimeout(() => catchResult(c, s, kind, v), 900); };
  const lose = why => { if (done.over) return; done.over = true; SE.play('over'); markMiss(kind); setTimeout(() => missResult(c, kind, why), 900); };
  $('#quit').onclick = () => mapScreen(c);
  loadImg(sp.img).then(im => {
    if (done.over || !f.box.isConnected) return;
    const [W, H] = pickSize(f.box);
    const st = makeStage(f.box, W, H);
    const g = { st, im, sp, f, win, lose, done, c };
    const stop = GAME_OF[v] ? GAME_OF[v](g) : kind === 'fish' ? gameFish(g) : kind === 'bug' ? gameBug(g) : gameHunt(g);
    cleanup = () => { stop(); st.stop(); };
  });
}
// 絵の 大きさを そろえて かく(横向きの 向きも かえられる)
function drawSp(ctx, im, x, y, size, flip = false, rot = 0, alpha = 1) {
  if (!im) { emoji(ctx, '❓', x, y, size * 0.8); return; }
  const r = (im.naturalWidth || im.width) / (im.naturalHeight || im.height) || 1;
  const w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
function hearts(n, of) { return '💛'.repeat(n) + '🤍'.repeat(of - n); }
function tapFx(list, x, y, color = '#fff') { list.push({ x, y, t: 0, color }); }
function drawFx(ctx, list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]; p.t += dt; if (p.t > 0.45) { list.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = 1 - p.t / 0.45; ctx.strokeStyle = p.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 14 + p.t * 90, 0, 7); ctx.stroke(); ctx.restore();
  }
}

// ===== つり: うきが ぐっと しずんだら おす(2回)→ れんだで まきあげる
function gameFish({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st;
  const sea = sp.env.includes('umi');
  const shadow = im ? shadowOf(im) : null;
  const top = H * 0.24, bob = { x: W / 2, y: top + (H - top) * 0.32 };
  const fishSize = Math.min(W, H) * 0.3;
  let phase = 'wait', t = 0, hits = 0, miss = 0, gauge = 0, reelT = 0, msg = '', msgT = 0;
  const fish = { x: W * 0.2, y: H * 0.8, vx: 30, tx: W * 0.7, ty: H * 0.75, near: 0 };
  let next = 2 + Math.random() * 1.5; // 魚が うきに 来るまで
  let nib = 0, nibT = 0, biteT = 0, dip = 0;
  const fx = [];
  const say = (m, s = 1.3) => { msg = m; msgT = s; };
  const hint = h => { f.hint.textContent = h; };
  hint('うきを 見ていてね。ぐっと しずんで「！」が 出たら おす!');
  const hud = () => { f.hud.textContent = phase === 'reel' ? 'まきあげろ!' : `ひっかけ ${hits}/2　にげた ${miss}/3`; };
  hud();
  const flee = () => { fish.tx = Math.random() < 0.5 ? W * 0.1 : W * 0.9; fish.ty = H * (0.7 + Math.random() * 0.2); next = 1.6 + Math.random() * 1.2; nib = 0; phase = 'wait'; };
  st.cv.addEventListener('pointerdown', e => {
    const p = st.at(e); tapFx(fx, p.x, p.y);
    if (phase === 'bite') {
      hits++; SE.play('ok'); hud();
      if (hits >= 2) { phase = 'reel'; reelT = 0; gauge = 25; hint('れんだで まきあげろ! メーターを いっぱいに しよう'); say('かかった!', 1); }
      else { say('ひっかけた! もう1回!'); flee(); next = 1.2; }
    } else if (phase === 'reel') {
      gauge = Math.min(100, gauge + 8); SE.play('select');
      if (gauge >= 100) { phase = 'win'; hud(); say(`${sp.ja}が つれた!`, 9); win(); }
    } else if (phase === 'wait' || phase === 'nibble') {
      say('まだだよ! うきが しずむまで まってね'); SE.play('ng'); flee();
    }
  });
  const dbg = () => { window.GDBG = { game: 'fish', phase, cv: st.cv, W, H }; };
  return loop((dt, now) => {
    t += dt; msgT -= dt; dbg();
    // 魚の うごき
    if (phase === 'wait') {
      next -= dt;
      if (next <= 0) { fish.tx = bob.x + (fish.x < bob.x ? -fishSize * 0.35 : fishSize * 0.35); fish.ty = bob.y + fishSize * 0.35; }
      const d = Math.hypot(fish.tx - fish.x, fish.ty - fish.y);
      if (next <= 0 && d < 6) { phase = 'nibble'; nib = 0; nibT = 0.5; }
      else if (next > 0 && d < 8) { fish.tx = W * (0.1 + Math.random() * 0.8); fish.ty = H * (0.62 + Math.random() * 0.3); }
    } else if (phase === 'nibble') {
      nibT -= dt;
      if (nibT <= 0) { nib++; if (nib <= 2) { dip = 6; nibT = 0.7; SE.play('land'); } else { phase = 'bite'; biteT = 1.5; dip = 22; SE.play('start'); } }
    } else if (phase === 'bite') {
      biteT -= dt;
      if (biteT <= 0) { miss++; hud(); SE.play('ng'); if (miss >= 3) { phase = 'lose'; say('にげられちゃった…', 9); lose('うきが しずんだ時に おそう'); } else { say('にげられた… つぎは すぐ おそう!'); flee(); } }
    } else if (phase === 'reel') {
      reelT += dt; gauge = Math.max(0, gauge - 9 * dt);
      fish.tx = bob.x + Math.sin(t * 2.3) * W * 0.25; fish.ty = top + (H - top) * (0.95 - gauge / 100 * 0.6);
      if (reelT > 12 && phase === 'reel') { phase = 'lose'; say('糸が のびきって にげられた…', 9); lose('れんだを がんばろう'); }
    }
    const sp2 = phase === 'reel' ? 160 : 70;
    const dx = fish.tx - fish.x, dy = fish.ty - fish.y, d = Math.hypot(dx, dy);
    if (d > 1) { const m = Math.min(d, sp2 * dt); fish.x += dx / d * m; fish.y += dy / d * m; if (Math.abs(dx) > 2) fish.vx = dx; }
    dip = phase === 'bite' ? 22 : Math.max(0, dip - 30 * dt);
    // ---- 絵
    const gr = ctx.createLinearGradient(0, 0, 0, top);
    gr.addColorStop(0, '#9fd8ff'); gr.addColorStop(1, '#e8f7ff'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, top);
    if (sea) { ctx.fillStyle = '#e9d9a6'; ctx.fillRect(0, top - 18, W * 0.35, 18); }
    else { ctx.fillStyle = '#7cc26a'; ctx.fillRect(0, top - 22, W, 22); emoji(ctx, '🌳', W * 0.82, top - 40, 50); emoji(ctx, '🌲', W * 0.93, top - 34, 40); }
    const wg = ctx.createLinearGradient(0, top, 0, H);
    if (sea) { wg.addColorStop(0, '#3fa6e0'); wg.addColorStop(1, '#0d4f8c'); } else { wg.addColorStop(0, '#6cc0c9'); wg.addColorStop(1, '#2b6f6a'); }
    ctx.fillStyle = wg; ctx.fillRect(0, top, W, H - top);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = top + 18 + i * (H - top) / 6; ctx.beginPath(); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, y + Math.sin(x / 30 + t * 1.5 + i) * 3); ctx.stroke(); }
    emoji(ctx, '🧒', W * 0.16, top - 30, 40);
    // 魚(かげ。つり上げる時は 本物)
    if (phase === 'reel' || phase === 'win') drawSp(ctx, im, fish.x, fish.y, fishSize, fish.vx > 0, Math.sin(t * 9) * 0.15);
    else if (shadow) drawSp(ctx, shadow, fish.x, fish.y, fishSize, fish.vx > 0, Math.sin(t * 6) * 0.05);
    // 糸と うき
    const by = bob.y + dip + Math.sin(t * 3) * 2;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.2, top - 55); ctx.quadraticCurveTo(W * 0.45, top - 70, bob.x, phase === 'reel' ? fish.y : by); ctx.stroke();
    if (phase !== 'reel' && phase !== 'win') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bob.x, by + 6, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#e33'; ctx.beginPath(); ctx.arc(bob.x, by - 2, 11, Math.PI, 0); ctx.fill();
      if (dip > 3) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(bob.x, bob.y + 6, 22 + dip, 7, 0, 0, 7); ctx.stroke(); }
      if (phase === 'bite') label(ctx, '！', bob.x + 34, bob.y - 36, 56, '#ff3b3b');
    }
    if (phase === 'reel') {
      const bx = W - 34, bh = H * 0.55, byy = H * 0.3;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, bx, byy, 22, bh, 10); ctx.fill();
      ctx.fillStyle = gauge > 70 ? '#ffd34d' : '#7cf07a'; roundRect(ctx, bx + 3, byy + 3 + (bh - 6) * (1 - gauge / 100), 16, (bh - 6) * gauge / 100, 8); ctx.fill();
      label(ctx, 'タップ! タップ!', W / 2, H - 30, 26, '#ffe14d');
    }
    drawFx(ctx, fx, dt);
    if (msgT > 0) label(ctx, msg, W / 2, top + 30, 20);
  });
}

// ===== むしとり: ゆれている 草を おす → 花に とまった時に あみで つかまえる
function gameBug({ st, im, sp, f, win, lose }) {
  const { ctx, W, H } = st;
  const land = W > H;
  const bushes = (land ? [[0.18, 0.72], [0.4, 0.8], [0.62, 0.72], [0.84, 0.8]] : [[0.22, 0.62], [0.72, 0.6], [0.28, 0.85], [0.76, 0.86]]).map(([x, y]) => ({ x: x * W, y: y * H }));
  const flowers = (land ? [[0.12, 0.38], [0.35, 0.3], [0.6, 0.42], [0.86, 0.32], [0.5, 0.62]] : [[0.2, 0.25], [0.75, 0.22], [0.5, 0.42], [0.18, 0.45], [0.82, 0.44]]).map(([x, y]) => ({ x: x * W, y: y * H, e: pick(['🌼', '🌸', '🌻', '🌺']) }));
  const right = Math.floor(Math.random() * bushes.length);
  const size = Math.min(W, H) * 0.24;
  let phase = 'find', t = 0, msg = '', msgT = 0, limit = 30, shake = 0, wrong = 0, swings = 0;
  const bug = { x: bushes[right].x, y: bushes[right].y, tx: 0, ty: 0, rest: 0, fly: 0, flip: false, target: null };
  const net = { t: 9, x: 0, y: 0 };
  const fx = [];
  const say = (m, s = 1.3) => { msg = m; msgT = s; };
  f.hint.textContent = 'がさがさ ゆれている 草を おしてみよう';
  const hud = () => { f.hud.textContent = phase === 'chase' ? `⏱${Math.ceil(limit)}びょう` : 'さがそう'; };
  hud();
  const goFlower = () => { const fl = pick(flowers.filter(x => x !== bug.target)); bug.target = fl; bug.tx = fl.x; bug.ty = fl.y - size * 0.25; bug.fly = 0; };
  st.cv.addEventListener('pointerdown', e => {
    const p = st.at(e); tapFx(fx, p.x, p.y);
    if (phase === 'find') {
      const i = bushes.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < Math.min(W, H) * 0.16);
      if (i < 0) return;
      if (i === right) { phase = 'chase'; SE.play('start'); say(`${sp.ja}が 出てきた!`); f.hint.textContent = '花に とまって ✨ が 出たら チャンス! あみを ふろう'; goFlower(); hud(); }
      else { wrong++; SE.play('ng'); say('ここには いないみたい'); shake = 0; }
    } else if (phase === 'chase') {
      if (net.t < 0.6) return; // あみは 1回ずつ
      net.t = 0; net.x = p.x; net.y = p.y; SE.play('select');
      const d = Math.hypot(bug.x - p.x, bug.y - p.y);
      if (d < (bug.rest > 0 ? size * 0.75 : size * 0.3)) { phase = 'win'; say(`${sp.ja}を つかまえた!`, 9); win(); }
      else { swings++; if (swings >= 5) { phase = 'lose'; say('あみの 風で とんで いっちゃった…', 9); lose('花に とまって ✨ の時だけ あみを ふろう'); } else if (bug.rest > 0) { say('おしい! とんで にげた', 1); bug.rest = 0; goFlower(); } else say('とまった時が チャンスだよ', 1); }
    }
  });
  return loop((dt, now) => {
    t += dt; msgT -= dt; net.t += dt; shake += dt;
    window.GDBG = { game: 'bug', phase, cv: st.cv, W, H, bush: bushes[right], shaking: phase === 'find' && Math.sin(shake * Math.PI / 1.4) ** 6 > 0.3, bug: { x: bug.x, y: bug.y, rest: bug.rest } };
    if (phase === 'chase') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; say('とんで いっちゃった…', 9); lose('花に とまった時に あみを ふろう'); }
      if (bug.rest > 0) { bug.rest -= dt; if (bug.rest <= 0) goFlower(); }
      else {
        bug.fly += dt;
        const dx = bug.tx - bug.x, dy = bug.ty - bug.y, d = Math.hypot(dx, dy);
        const v = 120;
        if (d < 4) { bug.rest = 2.2; SE.play('land'); }
        else { const m = Math.min(d, v * dt); bug.x += dx / d * m + Math.sin(t * 7) * 0.8; bug.y += dy / d * m + Math.cos(t * 9) * 0.8; if (Math.abs(dx) > 1) bug.flip = dx > 0; }
      }
    }
    // ---- 絵
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(0.35, '#e6f8ff'); gr.addColorStop(0.36, '#9fdc7c'); gr.addColorStop(1, '#5fae4e');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    emoji(ctx, '☁️', W * 0.25 + Math.sin(t * 0.2) * 20, H * 0.08, 40); emoji(ctx, '☁️', W * 0.75, H * 0.12, 30);
    for (const fl of flowers) { ctx.strokeStyle = '#3d8a35'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fl.x, fl.y + 12); ctx.lineTo(fl.x, fl.y + 50); ctx.stroke(); emoji(ctx, fl.e, fl.x, fl.y, 40); }
    bushes.forEach((b, i) => {
      // 正しい 草は 1.4秒ごとに がさがさ ゆれる(まちがえるほど 大きく)
      const k = phase === 'find' && i === right ? Math.max(0, Math.sin(shake * Math.PI / 1.4)) ** 6 * (1 + wrong * 0.5 + (shake > 8 ? 1 : 0)) : 0;
      const wob = Math.sin(t * 30) * 0.12 * k;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(wob);
      ctx.fillStyle = '#3f9a3a'; for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.ellipse(j * 16, -10 - Math.abs(j) * -4, 26, 38, j * 0.25, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#58b94f'; for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.ellipse(j * 18, -2, 20, 28, j * 0.3, 0, 7); ctx.fill(); }
      ctx.restore();
      if (k > 0.3) { label(ctx, 'がさ', b.x + 34, b.y - 44, 16, '#fff'); }
    });
    if (phase !== 'find') {
      drawSp(ctx, im, bug.x, bug.y + (bug.rest > 0 ? 0 : Math.sin(t * 14) * 3), size, bug.flip);
      if (bug.rest > 0 && phase === 'chase') { emoji(ctx, '✨', bug.x + size * 0.45, bug.y - size * 0.45, 26); ctx.strokeStyle = 'rgba(255,240,80,.9)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(bug.x, bug.y, size * 0.7, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (net.t < 0.35) { const k = net.t / 0.35; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(net.x, net.y, size * 0.5, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); ctx.restore(); emoji(ctx, '🥅', net.x, net.y - size * 0.55, 34); }
    drawFx(ctx, fx, dt);
    if (msgT > 0) label(ctx, msg, W / 2, H * 0.08 + 26, 20);
  });
}

// ===== つかまえる: ますいじゅう。止まった時に ねらって うつ(2回 当てると ねむる)→ ねむった 生き物を タップで つかまえる
// (たおすのでは なく、ねむらせて つかまえる。VR版では じゅうを かまえる 動きに する)
function gameHunt({ st, im, sp, f, win, lose, c }) {
  const { ctx, W, H } = st, th = landTheme(c);
  const bird = sp.g === 'tori', slow = sp.g === 'hachu';
  const ground = H * 0.62;
  const size = Math.min(W, H) * (bird ? 0.24 : 0.3);
  const perches = bird ? [{ x: W * 0.18, y: H * 0.3 }, { x: W * 0.82, y: H * 0.26 }, { x: W * 0.5, y: H * 0.5 }] : null;
  let phase = 'play', t = 0, hits = 0, msg = '', msgT = 0, limit = 35, boost = 0, last = -9;
  const an = { x: W * 0.8, y: bird ? H * 0.2 : ground + size * 0.25, tx: W * 0.3, ty: 0, rest: 0, flip: false, rot: 0 };
  an.ty = an.y;
  const darts = [], fx = [];
  const aim = { x: W / 2, y: H * 0.45 };
  const me = { x: W / 2, y: H - 30 };
  const say = (m, s = 1.3) => { msg = m; msgT = s; };
  f.hint.textContent = '止まって 👀 の時に ねらって タップ! ねむりの はりを 2回 当てて ねむらせよう';
  const hud = () => { f.hud.textContent = phase === 'play' ? hearts(hits, 2) + ' ⏱' + Math.ceil(Math.max(0, limit)) + 'びょう' : '💤 ねむった'; };
  hud();
  const nextMove = () => {
    if (bird) { const p = Math.random() < 0.75 ? pick(perches) : { x: W * (0.15 + Math.random() * 0.7), y: H * (0.12 + Math.random() * 0.25) }; an.tx = p.x; an.ty = p.y - size * 0.3; an.perch = perches.includes(p); }
    else { an.tx = W * (0.12 + Math.random() * 0.76); an.ty = ground + size * (0.05 + Math.random() * 0.35); }
  };
  nextMove();
  const sleepY = () => bird ? ground + size * 0.2 : an.y;
  st.cv.addEventListener('pointermove', e => { const p = st.at(e); aim.x = p.x; aim.y = p.y; });
  st.cv.addEventListener('pointerdown', e => {
    const p = st.at(e); aim.x = p.x; aim.y = p.y;
    if (phase === 'sleep') { // ねむった 生き物を つかまえる
      if (Math.hypot(an.x - p.x, an.y - p.y) < size * 0.9) { phase = 'win'; hud(); SE.play('ok'); say(sp.ja + 'を つかまえた! (あとで 元気に 目を さますよ)', 9); win(); }
      else { tapFx(fx, p.x, p.y); say('ねむっている ' + sp.ja + 'を タップ!'); }
      return;
    }
    if (phase !== 'play' || t - last < 0.6) return; // はりは 1本ずつ(連打では とれない)
    last = t; tapFx(fx, p.x, p.y, '#ffe680');
    darts.push({ x: p.x, y: p.y, t: 0, done: false }); SE.play('select');
  });
  return loop((dt, now) => {
    t += dt; msgT -= dt;
    window.GDBG = { game: 'hunt', phase, cv: st.cv, W, H, an: { x: an.x, y: an.y, rest: an.rest } };
    if (phase === 'play') {
      limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) hud();
      if (limit <= 0) { phase = 'lose'; say('にげられちゃった…', 9); lose('止まって 👀 の時に ねらって うとう'); }
      boost = Math.max(0, boost - dt);
      if (an.rest > 0) { an.rest -= dt; if (an.rest <= 0) nextMove(); }
      else {
        const dx = an.tx - an.x, dy = an.ty - an.y, d = Math.hypot(dx, dy);
        const v = (bird ? 150 : slow ? 70 : 120) * (boost > 0 ? 1.6 : 1) * (hits ? 0.7 : 1); // 1回 当たると ねむくて おそくなる
        if (d < 4) { if (bird ? an.perch : Math.random() < 0.6) an.rest = boost > 0 ? 1.4 : hits ? 2.8 : 2.2; else nextMove(); }
        else { const m = Math.min(d, v * dt); an.x += dx / d * m; an.y += dy / d * m; if (Math.abs(dx) > 1) an.flip = dx > 0; }
      }
    } else if (phase === 'sleep' || phase === 'win') { // ねむって ゆっくり よこに なる(鳥は ふわっと 下へ)
      an.rot += (0.45 * (an.flip ? -1 : 1) - an.rot) * Math.min(1, dt * 3);
      an.y += (sleepY() - an.y) * Math.min(1, dt * 2.5);
    }
    for (const d of darts) {
      d.t += dt;
      if (!d.done && d.t >= 0.18) {
        d.done = true;
        const dist = Math.hypot(an.x - d.x, an.y - d.y);
        if (phase === 'play' && dist < size * (an.rest > 0 ? 0.6 : 0.3)) { // 止まって いる時は 大きく 当たる
          hits++; SE.play('ok'); d.hit = true;
          if (hits >= 2) { phase = 'sleep'; an.rest = 0; hud(); SE.play('land'); say('ねむった! タップで つかまえよう', 9); f.hint.textContent = '💤 ねむった 生き物を タップして つかまえよう'; }
          else { hud(); say('当たった! ねむく なってきた… もう1回!'); an.rest = 0; nextMove(); }
        } else if (phase === 'play' && dist < size * 1.3) { say('はずれ! びっくりして にげた'); an.rest = 0; boost = 1.5; nextMove(); }
      }
    }
    for (let i = darts.length - 1; i >= 0; i--) if (darts[i].t > 0.6) darts.splice(i, 1);
    // ---- 絵
    const gr = ctx.createLinearGradient(0, 0, 0, ground); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, ground);
    ctx.fillStyle = '#f6d36b'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.1, 20, 0, 7); ctx.fill();
    ctx.fillStyle = th.g1; ctx.beginPath(); ctx.moveTo(0, ground); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, ground - 20 - Math.sin(x / 70) * 14); ctx.lineTo(W, ground); ctx.fill();
    const gg = ctx.createLinearGradient(0, ground, 0, H); gg.addColorStop(0, th.g1); gg.addColorStop(1, th.g2); ctx.fillStyle = gg; ctx.fillRect(0, ground, W, H - ground);
    if (bird) for (const p of perches) { ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(p.x < W / 2 ? 0 : W, p.y + 10); ctx.lineTo(p.x + (p.x < W / 2 ? 40 : -40), p.y + 4); if (p.x > W * 0.3 && p.x < W * 0.7) { ctx.moveTo(p.x - 50, p.y + 6); ctx.lineTo(p.x + 50, p.y + 6); } ctx.stroke(); emoji(ctx, '🍃', p.x + (p.x < W / 2 ? 46 : -46), p.y - 4, 22); }
    else { emoji(ctx, th.deco[0], W * 0.08, ground - 30, 70); emoji(ctx, th.deco[1], W * 0.9, ground + 6, 40); }
    for (let i = 0; i < 8; i++) emoji(ctx, th.sprout, (i * 97 + 30) % W, ground + 30 + (i * 53) % (H - ground - 60), 18);
    const still = an.rest > 0 || phase !== 'play';
    const bob = still ? Math.sin(t * 2) * 2 : Math.abs(Math.sin(t * (bird ? 16 : 10))) * -6;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; if (!bird || phase !== 'play') { ctx.beginPath(); ctx.ellipse(an.x, an.y + size * 0.42, size * 0.4, 8, 0, 0, 7); ctx.fill(); }
    drawSp(ctx, im, an.x, an.y + bob, size, an.flip, an.rot);
    if (phase === 'play' && an.rest > 0) { label(ctx, '👀', an.x + size * 0.42, an.y - size * 0.5, 24); ctx.strokeStyle = 'rgba(255,240,80,.9)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(an.x, an.y, size * 0.65, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (phase === 'sleep' || phase === 'win') { label(ctx, '💤', an.x + size * 0.4, an.y - size * 0.45 - Math.sin(t * 3) * 5, 28); if (phase === 'sleep') { ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 + Math.sin(t * 6) * 0.3) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(an.x, an.y, size * 0.7, 0, 7); ctx.stroke(); } }
    if (phase === 'win') emoji(ctx, '🧺', an.x, an.y + size * 0.2, size * 0.8);
    // ねらい(照準)
    if (phase === 'play') { ctx.save(); ctx.strokeStyle = 'rgba(220,40,40,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(aim.x, aim.y, 16, 0, 7); ctx.moveTo(aim.x - 24, aim.y); ctx.lineTo(aim.x - 8, aim.y); ctx.moveTo(aim.x + 8, aim.y); ctx.lineTo(aim.x + 24, aim.y); ctx.moveTo(aim.x, aim.y - 24); ctx.lineTo(aim.x, aim.y - 8); ctx.moveTo(aim.x, aim.y + 8); ctx.lineTo(aim.x, aim.y + 24); ctx.stroke(); ctx.restore(); }
    // ますいじゅう(子どもの 手元から ねらいの 方へ)
    const ang = Math.atan2(aim.y - me.y, aim.x - me.x);
    emoji(ctx, '🧒', me.x - 26, me.y - 6, 40);
    ctx.save(); ctx.translate(me.x, me.y - 4); ctx.rotate(ang); ctx.fillStyle = '#3d4f63'; roundRect(ctx, -6, -6, 50, 12, 5); ctx.fill(); ctx.fillStyle = '#ffcf3f'; ctx.fillRect(36, -6, 6, 12); ctx.restore();
    for (const d of darts) {
      const k = Math.min(1, d.t / 0.18), x = me.x + (d.x - me.x) * k, y = me.y + (d.y - me.y) * k;
      if (!d.done) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(d.y - me.y, d.x - me.x)); ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.fillStyle = '#ff6fa0'; ctx.beginPath(); ctx.arc(-14, 0, 5, 0, 7); ctx.fill(); ctx.restore(); }
      else if (d.hit) { const a = 1 - (d.t - 0.18) / 0.42; ctx.save(); ctx.globalAlpha = Math.max(0, a); label(ctx, '💫', d.x, d.y - 10, 26); ctx.restore(); }
    }
    drawFx(ctx, fx, dt);
    if (msgT > 0) label(ctx, msg, W / 2, H * 0.08 + 22, msg.length > 18 ? 15 : 20);
  });
}
// ===== けっか
function catchResult(c, s, kind, v) {
  const sp = SP[s];
  const pre = { firstVisit: S.visit[c] === today(), hadFlag: !!S.flags[c] };
  const r = awardCatch(c, s);
  markCatchVariant(s, v);
  const mr = missionCatch(c, s, v, r.isNew, pre);
  show(`<div class="result">
    <p class="say">${r.isNew ? '🆕 はじめて!' : `${r.n}回め`}</p>
    <div class="rimg ${r.isNew ? 'is-new' : ''}"><img src="${sp.img}" alt=""></div>
    <div class="rtext"><h2>${esc(sp.ja)}</h2>
    <p class="kn">${VAR[v] ? VAR[v].icon + VAR[v].name + 'で ' : esc(CI[c].ja) + 'で '}${KIND[kind].verb}!</p>
    <p class="rfact">${esc(sp.fact)}</p></div>
    <div class="row3"><button class="btn" id="again" data-noconfirm>${KIND[kind].icon}<br>もう1回</button><button class="btn" id="tozk" data-noconfirm>📖<br>ずかん</button><button class="btn main" id="tomap" data-noconfirm>🗺️<br>地図へ</button></div>
  </div>`, 'is-page');
  SE.play(r.isNew ? 'perfect' : 'ok');
  // ミッション たっせいは 画面の 上に じゅんばんに 出す(けっかの 画面を 長く しない)
  (mr.all ? [] : mr.now).forEach((m, i) => setTimeout(() => toast(`📋 ミッション たっせい! ${m}`, 2600), 400 + i * 2900));
  $('#again').onclick = () => startGame(c, kind);
  $('#tomap').onclick = () => mapScreen(c);
  $('#tozk').onclick = () => countryBook(c, () => mapScreen(c));
  const after = () => { if (mr.all) missionGet(checkAch); else checkAch(); };
  if (r.newFlags.length) setTimeout(() => flagGet(r.newFlags, after), 700); else if (mr.all) setTimeout(after, 700); else after();
}
function missResult(c, kind, why) {
  show(`<div class="result">
    <p class="say">ざんねん…</p><div class="hicon">💨</div>
    <p>コツ: ${esc(why)}</p>
    <div class="row2"><button class="btn main" id="again" data-noconfirm>${KIND[kind].icon} もう1回</button><button class="btn" id="tomap" data-noconfirm>🗺️ 地図へ</button></div>
  </div>`, 'is-page');
  $('#again').onclick = () => startGame(c, kind);
  $('#tomap').onclick = () => mapScreen(c);
}
// 今日の ミッション 3つ ぜんぶ おわった 窓
function missionGet(after) {
  const d = document.createElement('div'); d.className = 'modal';
  const n = S.stats.mday || 0, ti = msTitle();
  d.innerHTML = `<div class="mbox"><p class="say">🎖️ 今日の ミッション コンプリート!</p><div class="hicon">📋✨</div>
    <p>ミッション コンプ: <b>${n}回め</b></p>${ti ? `<p>しょうごう: <b>${ti}</b></p>` : ''}<p class="kn">あしたも 新しい ミッションが 出るよ</p>
    <button class="btn main" id="mok" data-noconfirm>やったね!</button></div>`;
  document.body.appendChild(d); SE.play('perfect');
  d.querySelector('#mok').onclick = () => { d.remove(); if (after) after(); };
}
// ミッションの 一覧の 窓(タイトルと 地図から)
function missionBox(after) {
  const ms = missions(); const n = msCount(), ti = msTitle();
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="mbox mbx"><p class="say">📋 今日の ミッション ${n}/3</p>
    <ul class="mlist">${ms.l.map((m, i) => { const ok = msDone(ms, i); return `<li class="${ok ? 'is-ok' : ''}"><span class="mck">${ok ? '✅' : '⬜'}</span><span>${esc(missionText(m))}${m.n > 1 ? `<small>(${Math.min(ms.p[i], m.n)}/${m.n})</small>` : ''}</span></li>`; }).join('')}</ul>
    <p class="kn">${ms.ok ? 'きょうは ぜんぶ おわった! また あした' : '3つ ぜんぶ おえると ごほうびの じっせきと しょうごう'}${ti ? `<br>いまの しょうごう: ${ti}` : ''}</p>
    <button class="btn main" id="mok" data-noconfirm>とじる</button></div>`;
  document.body.appendChild(d); SE.play('select');
  d.querySelector('#mok').onclick = () => { d.remove(); if (after) after(); };
}
// 国旗ゲットの 窓(つづけて 何まいでも)
function flagGet(list, after) {
  const c = list[0];
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="mbox fget"><p class="say">🏳️ 国旗 ゲット!</p>${flagImg(c, 'bigflag')}<b class="fname">${esc(CI[c].ja)}</b>
    <p class="kn">${emptyCountry(c) ? 'この 国を おとずれた!' : 'この 国の 生き物を ぜんぶ あつめた!'}</p>
    <p class="forigin">${esc(CI[c].origin)}</p><button class="btn main" id="fok" data-noconfirm>やったね!</button></div>`;
  document.body.appendChild(d);
  SE.play('star');
  d.querySelector('#fok').onclick = () => { d.remove(); if (list.length > 1) flagGet(list.slice(1), after); else if (after) after(); };
}
