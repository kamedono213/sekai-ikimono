// ---------- 世界地図(ピンチで 拡大・縮小。遠い時は 大きい国の 国旗、近づくと 小さい国の 国旗も 出る)
// 地図の 形は data/world.js(Natural Earth 50m を 平面に した物)
const MAPV = { sel: null };
function flagImg(c, cls = 'flag') { return `<img class="${cls}" src="flags/${c}.svg" alt="" draggable="false">`; }
function mapScreen(selC) {
  const W = window.WORLD;
  const nFlag = Object.keys(S.flags).length, nGot = gotCount();
  show(`<div class="mwrap">
    <div class="mtop"><button id="back" class="btn sm" data-noconfirm>← タイトル</button>
      <span class="mcount"><span>🏳️ ${nFlag}/${CN.length}</span><span>🐾 ${nGot}/${SP.length}</span></span>
      <button id="zk" class="btn sm main" data-noconfirm>📖 ずかん</button></div>
    <div class="mview" id="mv">
      <svg id="msvg" aria-label="世界地図"><g id="mg">
        ${W.other.map(d => `<path class="oth" d="${d}"/>`).join('')}
        ${CN.map(x => W.c[x.c].d ? `<path data-c="${x.c}" class="cty ${S.flags[x.c] ? 'is-flag' : S.visit[x.c] ? 'is-visit' : ''}" d="${W.c[x.c].d}"/>` : '').join('')}
      </g></svg>
      <div class="pins" id="pins"></div>
      <button class="msmap" id="msm" data-noconfirm>📋 ${msCount()}/3</button>
      <div class="zbtn"><button id="zin" aria-label="大きく" data-noconfirm>＋</button><button id="zout" aria-label="小さく" data-noconfirm>－</button></div>
      <div class="sheet" id="sheet"></div>
    </div>
  </div>`, 'is-map');
  $('#back').onclick = () => titleScreen();
  $('#zk').onclick = () => zukanTop();
  $('#msm').onclick = () => missionBox(() => { const b = $('#msm'); if (b) b.textContent = `📋 ${msCount()}/3`; });
  const mv = $('#mv'), svg = $('#msvg'), g = $('#mg'), pinsEl = $('#pins');
  let vw = 0, vh = 0, Z = 1, tx = 0, ty = 0, zMin = 1;
  const pinEls = {};
  const PW = 30, PH = 20; // 国旗ピンの 大きさ(画面の px)
  // 面積の 大きい 国から ピンを 置く(大きい国が 先に 場所を とる)
  const order = CN.map(x => x.c).sort((a, b) => W.c[b].a - W.c[a].a);
  const size = () => { const r = mv.getBoundingClientRect(); vw = r.width; vh = r.height; zMin = Math.min(vw / W.W, vh / W.H) * 0.98; };
  const clampView = () => {
    Z = clamp(Z, zMin, zMin * 60);
    const mw = W.W * Z, mh = W.H * Z;
    tx = mw <= vw ? (vw - mw) / 2 : clamp(tx, vw - mw - vw * 0.3, vw * 0.3);
    ty = mh <= vh ? (vh - mh) / 2 : clamp(ty, vh - mh - vh * 0.3, vh * 0.3);
  };
  let raf = 0;
  const draw = () => { raf = 0; g.setAttribute('transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${Z.toFixed(4)})`); placePins(); };
  const redraw = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function placePins() {
    const placed = [];
    const z = Z / zMin; // 世界ぜんたいを 1 とした 倍率
    const hit = (x, y) => placed.some(p => Math.abs(p[0] - x) < PW + 3 && Math.abs(p[1] - y) < PH + 3);
    const want = new Set();
    const sel = MAPV.sel;
    if (sel) { const o = W.c[sel]; placed.push([o.x * Z + tx, o.y * Z + ty]); want.add(sel); }
    // 日本は いつも 出す(じぶんの 国が すぐ 見つかるように)
    if (sel !== 'jp') { const o = W.c.jp; placed.push([o.x * Z + tx, o.y * Z + ty]); want.add('jp'); }
    for (const c of order) {
      if (c === sel || c === 'jp') continue;
      const o = W.c[c]; const x = o.x * Z + tx, y = o.y * Z + ty;
      if (x < -PW || y < -PH || x > vw + PW || y > vh + PH) continue;
      // 国の 大きさが 画面で ある程度 あるか、かなり 近づいた時に 出す
      const big = Math.sqrt(Math.max(o.a, 0.004)) * Z >= 20;
      if (!big && z < 9) continue;
      if (hit(x, y)) continue;
      placed.push([x, y]); want.add(c);
    }
    for (const c of Object.keys(pinEls)) if (!want.has(c)) { pinEls[c].remove(); delete pinEls[c]; }
    for (const c of want) {
      let el = pinEls[c];
      if (!el) {
        el = document.createElement('button'); el.className = 'pin'; el.dataset.c = c; el.setAttribute('aria-label', CI[c].ja); el.dataset.noconfirm = '';
        el.innerHTML = flagImg(c) + (S.flags[c] ? '<i>★</i>' : '');
        pinsEl.appendChild(el); pinEls[c] = el;
      }
      const o = W.c[c];
      el.style.transform = `translate(${(o.x * Z + tx - PW / 2).toFixed(1)}px,${(o.y * Z + ty - PH / 2).toFixed(1)}px)`;
      el.classList.toggle('is-sel', c === sel);
    }
  }
  // ---- 指の うごき(1本=いどう、2本=拡大・縮小、ちょんと おす=国を えらぶ)
  const pts = new Map(); let start = null, pinch = null, moved = false;
  mv.addEventListener('pointerdown', e => {
    if (e.target.closest('.sheet, .zbtn, .msmap')) return;
    mv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, tx, ty, t: performance.now() }; moved = false; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), Z, tx, ty, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; moved = true; }
  });
  mv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = mv.getBoundingClientRect();
    if (pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const nz = clamp(pinch.Z * d / pinch.d, zMin, zMin * 60);
      const wx = (pinch.cx - r.left - pinch.tx) / pinch.Z, wy = (pinch.cy - r.top - pinch.ty) / pinch.Z;
      Z = nz; tx = cx - r.left - wx * Z; ty = cy - r.top - wy * Z; clampView(); redraw();
    } else if (start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved) { tx = start.tx + dx; ty = start.ty + dy; clampView(); redraw(); }
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0) {
      if (!moved && start && e.type === 'pointerup') {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const t = el && el.closest('[data-c]');
        if (t) select(t.dataset.c); else select(null);
      }
      start = null; pinch = null; saveView();
    } else if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p.x, y: p.y, tx, ty, t: 0 }; pinch = null; }
  };
  mv.addEventListener('pointerup', up); mv.addEventListener('pointercancel', up);
  mv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  function zoomAt(cx, cy, f) {
    const r = mv.getBoundingClientRect(); const wx = (cx - r.left - tx) / Z, wy = (cy - r.top - ty) / Z;
    Z = clamp(Z * f, zMin, zMin * 60); tx = cx - r.left - wx * Z; ty = cy - r.top - wy * Z; clampView(); redraw(); saveView();
  }
  const zc = f => { const r = mv.getBoundingClientRect(); zoomAt(r.left + vw / 2, r.top + vh / 2, f); SE.play('select'); };
  $('#zin').onclick = () => zc(1.7); $('#zout').onclick = () => zc(1 / 1.7);
  let svT = 0;
  function saveView() { clearTimeout(svT); svT = setTimeout(() => { S.view = { z: Z / zMin, x: (vw / 2 - tx) / Z, y: (vh / 2 - ty) / Z }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* なくても よい */ } }, 400); }
  // なめらかに 国へ 近づく
  function flyTo(c, minZ) {
    const o = W.c[c]; const b = o.b;
    const want = clamp(Math.min(vw / ((b[2] - b[0]) * 3 + 1), vh / ((b[3] - b[1]) * 3 + 1)), zMin * (minZ || 1), zMin * 40);
    const z0 = Z, x0 = tx, y0 = ty, z1 = Math.max(Z, want);
    const ex = vw / 2 - o.x * z1, ey = vh * 0.36 - o.y * z1;
    const t0 = performance.now();
    const step = t => { const k = clamp((t - t0) / 600, 0, 1), e = k * (2 - k); Z = z0 + (z1 - z0) * e; tx = x0 + (ex - x0) * e; ty = y0 + (ey - y0) * e; clampView(); draw(); if (k < 1 && mv.isConnected) requestAnimationFrame(step); else saveView(); };
    requestAnimationFrame(step);
  }
  function select(c) {
    MAPV.sel = c;
    $$('.cty.is-sel', g).forEach(p => p.classList.remove('is-sel'));
    if (c) { const p = $(`.cty[data-c="${c}"]`, g); if (p) { p.classList.add('is-sel'); g.appendChild(p); } SE.play('select'); }
    sheet(c); placePins();
    // 国が 下の パネルに かくれたら 少し 上へ
    if (c) { const o = W.c[c]; const y = o.y * Z + ty; const sh = $('#sheet').getBoundingClientRect().height; if (y > vh - sh - 20 || y < 30) { const t0 = performance.now(), y0 = ty, y1 = ty + (vh * 0.3 - y); const step = t => { const k = clamp((t - t0) / 350, 0, 1); ty = y0 + (y1 - y0) * k * (2 - k); clampView(); draw(); if (k < 1 && mv.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); } }
  }
  function sheet(c) {
    const el = $('#sheet');
    if (!c) { el.className = 'sheet is-hint'; el.innerHTML = '<p>国旗か 国を おしてね。2本の 指で 大きく できるよ</p>'; return; }
    const x = CI[c], st = cStat(c);
    const empty = emptyCountry(c);
    el.className = 'sheet';
    el.innerHTML = `<div class="shead">${flagImg(c, 'sflag')}<div class="sname"><b>${esc(x.ja)}</b><small>${REGION[x.region]}${S.flags[c] ? '・🏳️ 国旗 ゲット!' : ''}</small></div><button class="btn sm" id="sx" data-noconfirm aria-label="とじる">✕</button></div>
      ${empty ? `<p class="snote">この 国の 生き物は、しらべた データに 見つからなかったよ。<br>おとずれると 国旗が もらえる!</p>
        <button class="btn main big" id="visit" ${S.flags[c] ? 'disabled' : ''}>${S.flags[c] ? '🏳️ 国旗 ゲットずみ' : '✈️ この 国を おとずれる'}</button>`
      : `<div class="sprog"><span>いきもの ${st.have}/${st.total}</span><div class="bar"><i style="width:${st.pct}%"></i></div><span>${st.pct}%</span></div>
        <div class="kbtns">${KIND_ORDER.map(k => { const n = livesBy(c, k).length; const h = livesBy(c, k).filter(has).length; return `<button class="kbtn" data-k="${k}" ${n ? '' : 'disabled'} data-noconfirm><span class="ki">${KIND[k].icon}</span><b>${KIND[k].name}</b><small>${n ? `${h}/${n}` : 'いない'}</small></button>`; }).join('')}</div>`}
      <button class="btn" id="cz" data-noconfirm>📖 ${esc(x.ja)}の ずかん</button>`;
    $('#sx').onclick = () => select(null);
    $('#cz').onclick = () => countryBook(c, () => mapScreen(c));
    const v = $('#visit'); if (v) v.onclick = () => visitEmpty(c);
    $$('.kbtn', el).forEach(b => { b.onclick = () => startGame(c, b.dataset.k); });
  }
  size();
  if (selC && W.c[selC]) { Z = zMin * 2; const o = W.c[selC]; tx = vw / 2 - o.x * Z; ty = vh * 0.36 - o.y * Z; }
  else if (S.view) { Z = zMin * S.view.z; tx = vw / 2 - S.view.x * Z; ty = vh / 2 - S.view.y * Z; }
  else { const o = W.c.jp; Z = zMin * 2.2; tx = vw / 2 - o.x * Z; ty = vh * 0.4 - o.y * Z; }
  clampView(); draw(); select(selC || null);
  if (selC && W.c[selC]) flyTo(selC, 2);
  const ro = new ResizeObserver(() => { const cx = (vw / 2 - tx) / Z, cy = (vh / 2 - ty) / Z, zr = Z / zMin; size(); Z = zMin * zr; tx = vw / 2 - cx * Z; ty = vh / 2 - cy * Z; clampView(); draw(); });
  ro.observe(mv);
  cleanup = () => ro.disconnect();
  MAPV.flyTo = flyTo;
}
function visitEmpty(c) {
  const isNew = awardVisitEmpty(c);
  if (isNew) { SE.play('perfect'); flagGet([c], () => { checkAch(); mapScreen(c); }); }
}
