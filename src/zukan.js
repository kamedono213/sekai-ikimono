// ---------- ずかん(いろいろ図鑑の 本だな・カード・くわしく の かたちを 使う)
// 国の ずかん(本だな → 1冊ずつ)/ 生き物 ぜんぶ / 国旗の ずかん
const ZK = { tab: 'cty', region: 'asia', group: 'all', kind: 'all' };
const coverColor = c => { let h = 0; for (const ch of c) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 55% 42%)`; };
const spCard = (s, no) => {
  const got = has(s); const sp = SP[s];
  return `<button class="card ${got ? '' : 'is-lock'}" data-s="${s}" data-noconfirm><div class="ph"><img src="${sp.img}" alt="" loading="lazy" draggable="false"></div><div class="no">No.${no}</div><div class="nm">${got ? esc(sp.ja) : '？？？'}</div></button>`;
};
function zkHead(title, sub = '') {
  return `<div class="zhead"><button id="back" class="hb" data-noconfirm aria-label="もどる">←</button><b>${title}</b><span class="zsub">${sub}</span></div>`;
}
function zukanTop(back = () => mapScreen(MAPV.sel)) {
  const tabs = [['cty', '🌍 国'], ['sp', '🐾 生き物'], ['flag', '🏳️ 国旗']];
  const nFlag = Object.keys(S.flags).length;
  show(`<div class="zwrap">${zkHead('📖 ずかん', `🐾 ${gotCount()}/${SP.length}　🏳️ ${nFlag}/${CN.length}`)}
    <div class="ztabs">${tabs.map(([k, n]) => `<button class="ztab ${ZK.tab === k ? 'on' : ''}" data-t="${k}" data-noconfirm>${n}</button>`).join('')}</div>
    <div class="chips" id="chips"></div>
    <div class="zbody" id="zb"></div></div>`, 'is-zukan');
  $('#back').onclick = back;
  $$('.ztab').forEach(b => { b.onclick = () => { ZK.tab = b.dataset.t; SE.play('select'); zukanTop(back); }; });
  const chips = $('#chips'), zb = $('#zb');
  const again = () => zukanTop(back);
  if (ZK.tab === 'cty' || ZK.tab === 'flag') {
    chips.innerHTML = REGION_ORDER.map(r => `<button class="chip ${ZK.region === r ? 'on' : ''}" data-r="${r}" data-noconfirm>${REGION[r]}</button>`).join('');
    $$('.chip', chips).forEach(b => { b.onclick = () => { ZK.region = b.dataset.r; SE.play('select'); again(); }; });
    const list = CN.filter(x => x.region === ZK.region);
    if (ZK.tab === 'cty') {
      zb.innerHTML = `<div class="shelf">${list.map(x => { const st = cStat(x.c); return `<button class="book ${S.flags[x.c] ? 'is-done' : ''}" data-c="${x.c}" style="background:${coverColor(x.c)}" data-noconfirm>${flagImg(x.c, 'bflag')}<b>${esc(x.ja)}</b><span class="cnt">${emptyCountry(x.c) ? (S.flags[x.c] ? 'おとずれた!' : '生き物 0') : `${st.have}/${st.total}`}</span><div class="bbar"><i style="width:${st.pct}%"></i></div>${S.flags[x.c] ? '<span class="crown">🏳️</span>' : ''}</button>`; }).join('')}</div>`;
      $$('.book', zb).forEach(b => { b.onclick = () => { SE.play('select'); countryBook(b.dataset.c, again); }; });
    } else {
      zb.innerHTML = `<p class="count">${REGION[ZK.region]}の 国旗 ${list.filter(x => S.flags[x.c]).length}/${list.length}</p><div class="fgrid">${list.map(x => `<button class="fcard ${S.flags[x.c] ? '' : 'is-lock'}" data-c="${x.c}" data-noconfirm>${flagImg(x.c, 'fimg')}<span>${S.flags[x.c] ? esc(x.ja) : '？？？'}</span></button>`).join('')}</div>`;
      $$('.fcard', zb).forEach(b => { b.onclick = () => { SE.play('select'); flagDetail(b.dataset.c, again); }; });
    }
  } else {
    const groups = [['all', 'ぜんぶ'], ['kemono', 'けもの'], ['tori', '鳥'], ['hachu', 'は虫類・両生類'], ['sakana', '魚・海'], ['mushi', '虫']];
    chips.innerHTML = groups.map(([k, n]) => `<button class="chip ${ZK.group === k ? 'on' : ''}" data-g="${k}" data-noconfirm>${n}</button>`).join('');
    $$('.chip', chips).forEach(b => { b.onclick = () => { ZK.group = b.dataset.g; SE.play('select'); again(); }; });
    const list = SP.filter(s => ZK.group === 'all' || s.g === ZK.group).map(s => s.i);
    zb.innerHTML = `<p class="count">${list.filter(has).length}/${list.length}</p><div class="grid">${list.map((s, i) => spCard(s, i + 1)).join('')}</div>`;
    $$('.card', zb).forEach(b => { b.onclick = () => { SE.play('select'); spDetail(+b.dataset.s, list, again); }; });
  }
}
function countryBook(c, back) {
  const x = CI[c], st = cStat(c);
  const all = LIVES[c];
  const list = all.filter(s => ZK.kind === 'all' || SP[s].kind === ZK.kind);
  show(`<div class="zwrap">${zkHead(`${flagImg(c, 'hflag')}${esc(x.ja)}の ずかん`, REGION[x.region])}
    <div class="zbody">
      <div class="cbhead"><button class="cflag ${S.flags[c] ? '' : 'is-lock'}" id="cf" data-noconfirm>${flagImg(c, 'fimg')}<small>${S.flags[c] ? '🏳️ ゲット!' : '国旗'}</small></button>
        <div class="cbst"><b>コンプ ${st.pct}%</b><div class="bar"><i style="width:${st.pct}%"></i></div><small>${emptyCountry(c) ? 'この 国は 生き物の データが ないので、おとずれたら 国旗' : `${st.have}/${st.total}しゅるい。ぜんぶ あつめると 国旗が もらえる`}</small></div></div>
      <div class="chips">${[['all', 'ぜんぶ'], ...KIND_ORDER.map(k => [k, KIND[k].icon + KIND[k].name])].map(([k, n]) => `<button class="chip ${ZK.kind === k ? 'on' : ''}" data-k="${k}" data-noconfirm>${n} ${k === 'all' ? all.length : livesBy(c, k).length}</button>`).join('')}</div>
      <div class="grid">${list.map(s => spCard(s, all.indexOf(s) + 1)).join('')}</div>
      <button class="btn main" id="go" data-noconfirm>🗺️ 地図で ${esc(x.ja)}へ</button>
    </div></div>`, 'is-zukan');
  $('#back').onclick = back;
  $('#go').onclick = () => mapScreen(c);
  $('#cf').onclick = () => flagDetail(c, () => countryBook(c, back));
  $$('.chip').forEach(b => { b.onclick = () => { ZK.kind = b.dataset.k; SE.play('select'); countryBook(c, back); }; });
  $$('.card').forEach(b => { b.onclick = () => { SE.play('select'); spDetail(+b.dataset.s, list, () => countryBook(c, back)); }; });
}
// まだの 生き物の ヒント:「大きな ネコの なかま。🦁つかまえる で 出るよ」
const SIZE_STEP = { kemono: [0.3, 1, 2], tori: [0.2, 0.5, 1], hachu: [0.2, 1, 3], sakana: [0.15, 0.5, 2], mushi: [0.02, 0.05, 0.1] };
function spHint(s) {
  const sp = SP[s], m = sizeOf(sp.size), st = SIZE_STEP[sp.g] || [0.3, 1, 2];
  const big = m < st[0] ? '小さな ' : m < st[1] ? '' : m < st[2] ? '大きな ' : 'とても 大きな ';
  return `${big}${NAKAMA[sp.id] || GROUP[sp.g]}の なかま。${KIND[sp.kind].icon}${KIND[sp.kind].name}で 出るよ`;
}
// 生き物 1しゅるいの くわしく
function spDetail(s, list, back) {
  const sp = SP[s], got = has(s), g = S.got[sp.id];
  const i = list.indexOf(s);
  const where = CN.filter(x => LIVES[x.c].includes(s));
  const unit = RANK_JA[sp.rank] ? `(${sp.rank === 'GENUS' ? 'なかま=属' : sp.rank === 'FAMILY' ? 'なかま=科' : 'なかま'}で しらべた)` : '';
  show(`<div class="zwrap">${zkHead(got ? esc(sp.ja) : '？？？', `${i + 1}/${list.length}`)}
    <div class="zbody"><div class="detail">
      <div class="dph ${got ? '' : 'is-lock'}"><img src="${sp.img}" alt="" draggable="false"></div>
      <p class="no">${GROUP[sp.g]}・${KIND[sp.kind].icon}${KIND[sp.kind].name}</p>
      <h2>${got ? esc(sp.ja) : '？？？'}</h2>
      ${got ? `<div class="memo"><p>${esc(sp.fact)}</p>
        <p class="dinfo">📏 大きさ: ${esc(sp.size)}<br>🏞️ すんでいる所: ${esc(sp.place)}<br><span data-nofuri>🔬 ${esc(sp.sci)}</span> ${unit}${sp.note ? `<br>📝 ${esc(sp.note)}` : ''}</p>
        <p class="dinfo">🎉 はじめて: ${esc(g.d)}(${esc(CI[g.c] ? CI[g.c].ja : '')})・${g.n}回<br>🎮 つかまえた ゲーム: ${g.vs ? Object.keys(g.vs).filter(v => VAR[v]).map(v => `${VAR[v].icon}${VAR[v].name}(${g.vs[v]}回)`).join('・') : 'まえの きろく'}</p></div>`
      : `<div class="memo hint"><p><b>🔍 ヒント</b><br>${esc(spHint(s))}</p><p class="dinfo">📏 大きさ: ${esc(sp.size)}</p><p>まだ 見つけていない。下の 国で さがしてみよう!</p></div>`}
      <p class="wh">🌍 すんでいる国 ${where.length}か国</p>
      <div class="wflags">${where.map(x => `<button class="wf ${S.flags[x.c] ? 'is-flag' : ''}" data-c="${x.c}" data-noconfirm title="${esc(x.ja)}">${flagImg(x.c, 'fimg')}<span>${esc(x.ja)}</span></button>`).join('')}</div>
      <div class="nav"><button id="prev" data-noconfirm ${i <= 0 ? 'disabled' : ''}>← まえ</button><button id="next" data-noconfirm ${i >= list.length - 1 ? 'disabled' : ''}>つぎ →</button></div>
    </div></div></div>`, 'is-zukan');
  $('#back').onclick = back;
  $('#prev').onclick = () => { if (i > 0) spDetail(list[i - 1], list, back); };
  $('#next').onclick = () => { if (i < list.length - 1) spDetail(list[i + 1], list, back); };
  $$('.wf').forEach(b => { b.onclick = () => { SE.play('select'); countryBook(b.dataset.c, () => spDetail(s, list, back)); }; });
  if (got && !S.seen[sp.id]) { S.seen[sp.id] = 1; save(); }
}
function flagDetail(c, back) {
  const x = CI[c], got = hasFlag(c), st = cStat(c);
  show(`<div class="zwrap">${zkHead(`🏳️ ${esc(x.ja)}の 国旗`, REGION[x.region])}
    <div class="zbody"><div class="detail">
      <div class="dflag ${got ? '' : 'is-lock'}">${flagImg(c, 'fimg')}</div>
      <h2>${esc(x.ja)}</h2>
      ${got ? `<p class="dt">🎉 ${esc(S.flags[c])} に ゲット</p><div class="memo"><b>国旗の ゆらい</b><p>${esc(x.origin)}</p><p class="src">出典: Wikipedia「<span data-nofuri>${esc(x.src)}</span>」</p></div>`
      : `<div class="memo"><p>${emptyCountry(c) ? 'この 国を おとずれると もらえる!' : `この 国の 生き物を ぜんぶ あつめると もらえる!(いま ${st.have}/${st.total})`}</p><p>もらうと、国旗の ゆらいが 読めるよ。</p></div>`}
      <div class="row2"><button class="btn" id="cb" data-noconfirm>📖 この国の ずかん</button><button class="btn main" id="go" data-noconfirm>🗺️ 地図で 見る</button></div>
    </div></div></div>`, 'is-zukan');
  $('#back').onclick = back;
  $('#go').onclick = () => mapScreen(c);
  $('#cb').onclick = () => countryBook(c, () => flagDetail(c, back));
}
