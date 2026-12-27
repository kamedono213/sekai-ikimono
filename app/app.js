'use strict';
const BUILD = '2026-12-27 20:53';
// 勉強アプリ共通: 「もどる」確認スニペット。app.js の 'use strict' 直後に貼り、ROUTED をアプリに合わせる
// 「もどる」「やめる」を押したら、本当にもどるか確かめる(スマホの「戻る」操作も)。
// 画面のボタンは id="back" / id="quit"。もともと確認があるボタンは data-noconfirm をつけて除く
(() => {
  let bypass = false, ignorePop = false;
  const pass = fn => { bypass = true; fn(); setTimeout(() => { bypass = false; }, 500); };
  const ask = onYes => {
    if (document.getElementById('leave-confirm')) return;
    const d = document.createElement('div');
    d.id = 'leave-confirm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px';
    d.innerHTML = '<div style="background:#fff;color:#222;border-radius:16px;padding:20px 18px;max-width:320px;width:100%;display:grid;gap:14px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25)">'
      + '<b style="font-size:18px">本当にもどりますか？</b><span style="font-size:14px;color:#555">いまの続きは消えることがあります。</span>'
      + '<div style="display:flex;gap:10px"><button type="button" data-a="no" style="flex:1;padding:12px;border-radius:12px;border:1px solid #ccc;background:#fff;color:#222;font:inherit;font-weight:700">つづける</button>'
      + '<button type="button" data-a="yes" style="flex:1;padding:12px;border-radius:12px;border:0;background:#2f6fd0;color:#fff;font:inherit;font-weight:700">もどる</button></div></div>';
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-a]');
      if (!a && e.target !== d) return;
      d.remove();
      if (a && a.dataset.a === 'yes') onYes();
    });
    document.body.appendChild(d);
    d.querySelector('[data-a="no"]').focus();
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('#back, #quit');
    if (!b || bypass || b.hasAttribute('data-noconfirm')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ask(() => pass(() => b.click()));
  }, true);
  // ROUTED: このアプリが画面ごとに履歴を積むか。積まないアプリは、戻る操作を受け止める「しおり」を1つ積んでおく
  const ROUTED = false; // 画面ごとに history.pushState するアプリは true
  const guard = () => history.pushState({ leaveGuard: 1 }, '');
  if (!ROUTED) guard();
  window.addEventListener('popstate', e => {
    if (ignorePop) { ignorePop = false; e.stopImmediatePropagation(); return; }
    if (bypass) return;
    e.stopImmediatePropagation();
    if (!ROUTED) {
      const b = document.querySelector('#back, #quit');
      if (!b) { history.back(); return; }                 // メニュー画面ではそのままアプリを閉じる
      guard();
      if (b.hasAttribute('data-noconfirm')) { b.click(); return; }
      ask(() => pass(() => b.click()));
      return;
    }
    ignorePop = true; history.go(1); // いったん元の画面にとどまる
    ask(() => pass(() => history.back()));
  }, true);
})();

// ---------- ふりがな(ちりパズルと同じく、漢字の上に小さく読みを出す)
// 辞書 window.FURI は furi.js(onze.ltd/tools/furigana/make-furi.js が自動生成)。
// 画面に出た文字を自動で包むので、各画面のコードは変えなくてよい。答え合わせに使う textContent は変わらない(読みは CSS で表示)。
// 切りかえボタンは、data-furi-slot を付けた場所に自動で入る。設定はアプリごとに保存
(() => {
  const D = window.FURI || {};
  // 先頭の1文字ごとに、長い順に並べておく(文まるごと → 単語の順に当てはめる)
  const byHead = {};
  Object.keys(D).sort((a, b) => b.length - a.length).forEach(k => (byHead[k[0]] = byHead[k[0]] || []).push(k));
  const KEY = 'furi:' + location.pathname;
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* 保存できなくても動く */ }
  const css = document.createElement('style');
  // アプリ側の「span に〜」という指定が効かないように、ルビの span は !important で固める
  css.textContent = '.rbw,.rb{margin:0!important;border:0!important;background:none!important;min-width:0!important;font:inherit!important;color:inherit!important;letter-spacing:inherit!important;text-indent:0!important}'
    + '.rbw{display:inline!important;padding:0!important}'
    + '.rb{display:inline-block!important;position:relative!important;padding:0!important}'
    // ふりがなありの時は行の高さを広げ、読みは行間(漢字の上のすき間)に置く。行ごとに高さがばらつかない
    + 'html.furi body{line-height:2.2}'
    + 'html.furi .rb{line-height:max(2.2em, 1em + 17px)!important}'
    + 'html.furi .rb::before{content:attr(data-rt);position:absolute;bottom:calc(50% + 1.02em);left:50%;transform:translateX(-50%);font-size:max(.5em,7.5px);font-weight:700;line-height:1.1;white-space:nowrap;letter-spacing:0;pointer-events:none}'
    + '.furi-tools{display:inline-flex;flex-wrap:wrap;gap:6px;justify-self:start;align-self:center;width:auto;flex:none;line-height:1.4}'
    + '.furi-toggle{width:auto;flex:none;line-height:1.4;border:1.5px solid rgba(127,127,127,.4);background:transparent;color:inherit;border-radius:999px;padding:4px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}'
    + '.furi-toggle[aria-pressed="true"]{border-color:currentColor}';
  document.head.appendChild(css);
  const apply = () => document.documentElement.classList.toggle('furi', on);
  apply();
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'TITLE']);
  const ok = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (e.namespaceURI === 'http://www.w3.org/2000/svg') return false;
      if (e.classList.contains('rb') || e.classList.contains('rbw') || e.hasAttribute('data-nofuri')) return false;
      if (e.lang && !/^ja/i.test(e.lang)) return false; // 外国語の文字(中国語の漢字など)には付けない
      if (SKIP.has(e.tagName)) return false;
    }
    return true;
  };
  function wrapText(node) {
    const t = node.nodeValue;
    if (!/[一-鿿々]/.test(t)) return;
    const frag = document.createDocumentFragment();
    let last = 0, hit = false;
    for (let i = 0; i < t.length;) {
      const k = (byHead[t[i]] || []).find(x => t.startsWith(x, i));
      if (!k) { i++; continue; }
      hit = true;
      if (i > last) frag.appendChild(document.createTextNode(t.slice(last, i)));
      for (const seg of D[k]) {
        if (typeof seg === 'string') { frag.appendChild(document.createTextNode(seg)); continue; }
        const s = document.createElement('span'); s.className = 'rb'; s.dataset.rt = seg[1]; s.textContent = seg[0];
        frag.appendChild(s);
      }
      i = last = i + k.length;
    }
    if (!hit) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    // 1つの span にまとめて入れる(flex や grid の中で、ルビごとに改行されないように)
    const w = document.createElement('span'); w.className = 'rbw'; w.appendChild(frag);
    node.replaceWith(w);
  }
  // 切りかえボタンを入れる箱(効果音ボタンもここに入る)
  function tools(slot) {
    let box = slot.querySelector(':scope > .furi-tools');
    if (!box) { box = document.createElement('span'); box.className = 'furi-tools'; box.setAttribute('data-nofuri', ''); slot.appendChild(box); }
    return box;
  }
  function toggleHtml() { return `<button type="button" class="furi-toggle" data-furi-toggle aria-pressed="${on}">ふりがな ${on ? 'あり' : 'なし'}</button>`; }
  function scan(root) {
    if (root.nodeType === 3) { if (ok(root.parentNode)) wrapText(root); return; }
    if (root.nodeType !== 1 || !ok(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    let n; while ((n = w.nextNode())) if (ok(n.parentNode)) list.push(n);
    list.forEach(wrapText);
    const slots = root.querySelectorAll ? [...root.querySelectorAll('[data-furi-slot]')] : [];
    if (root.hasAttribute && root.hasAttribute('data-furi-slot')) slots.push(root);
    slots.forEach(s => { if (!s.querySelector('[data-furi-toggle]')) tools(s).insertAdjacentHTML('afterbegin', toggleHtml()); });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) scan(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-furi-toggle]'); if (!b) return;
    on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (err) { /* 保存できなくても切りかわる */ }
    apply();
    document.querySelectorAll('[data-furi-toggle]').forEach(x => { x.setAttribute('aria-pressed', on); x.textContent = 'ふりがな ' + (on ? 'あり' : 'なし'); });
  });
  window.furiTools = tools;
  if (document.body) scan(document.body);
})();

// ---------- 効果音(Web Audio で合成。音声ファイルは使わない)
// SE.play('ok') のように呼ぶ。音の名前: start / select / ok / ng / star / result / perfect / land / clear / over
// SE.chain(n) は連鎖の n 段目(段ごとに高くなる)。
// 「音あり/なし」ボタンは data-furi-slot の場所に自動で入る(ふりがなボタンのとなり)。設定はアプリごとに保存
const SE = (() => {
  const KEY = 'se-muted:' + location.pathname;
  let muted = false, ctx = null;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 保存できなくても動く */ }
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // 1音: 周波数・開始(秒)・長さ・波形・音量・(最後の周波数)
  function tone(freq, at, dur, type = 'sine', vol = 0.18, slideTo = null) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    start: () => { tone(523, 0, 0.09, 'triangle'); tone(784, 0.08, 0.14, 'triangle'); },
    select: () => tone(660, 0, 0.06, 'triangle', 0.12),
    ok: () => { tone(880, 0, 0.12, 'sine', 0.2); tone(1319, 0.1, 0.28, 'sine', 0.2); },
    ng: () => tone(220, 0, 0.32, 'square', 0.07, 150),
    star: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.22, 'sine', 0.14)),
    result: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.18, 'triangle')),
    perfect: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.16, 'triangle')); [1047, 1319, 1568].forEach(f => tone(f, 0.42, 0.6, 'sine', 0.1)); },
    land: () => tone(180, 0, 0.08, 'triangle', 0.16, 110),
    clear: () => { [659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle')); tone(1319, 0.3, 0.45, 'sine', 0.12); },
    over: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.26, 'triangle', 0.14)),
  };
  function play(name) { if (muted || !SOUNDS[name]) return; try { SOUNDS[name](); } catch (e) { /* 音が出せない環境でも遊べる */ } }
  function chain(n) {
    if (muted) return;
    try { const f = 440 * Math.pow(2, Math.min(n - 1, 9) * 2 / 12); tone(f, 0, 0.1, 'triangle', 0.16); tone(f * 1.5, 0.07, 0.18, 'sine', 0.12); } catch (e) { /* 同上 */ }
  }
  const btn = () => `<button type="button" class="furi-toggle" data-se-toggle aria-pressed="${!muted}">${muted ? '🔇 音なし' : '🔊 音あり'}</button>`;
  function addButtons(root) {
    if (!root.querySelectorAll) return;
    const slots = [...root.querySelectorAll('[data-furi-slot]')];
    if (root.hasAttribute && root.hasAttribute('data-furi-slot')) slots.push(root);
    slots.forEach(s => { if (!s.querySelector('[data-se-toggle]')) (window.furiTools ? window.furiTools(s) : s).insertAdjacentHTML('beforeend', btn()); });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) addButtons(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-se-toggle]'); if (!b) return;
    muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (err) { /* 保存できなくても切りかわる */ }
    document.querySelectorAll('[data-se-toggle]').forEach(x => { x.setAttribute('aria-pressed', !muted); x.textContent = muted ? '🔇 音なし' : '🔊 音あり'; });
    play('select');
  });
  if (document.body) addButtons(document.body);
  return { play, chain, get muted() { return muted; } };
})();

// ---------- 共通の部品: セーブ・画面・キャンバス・乱数
const SAVE_KEY = 'sekai-ikimono-v1';
// got: 生き物ごと { n: つかまえた回数, d: 最初の日, c: 最初の国 } / flags: 国旗をもらった国 { c: 日 } / visit: おとずれた国
// ach: 実績 / stats: 数 / view: 地図の見ている場所 / id・cloudAt: ID のクラウド保存(cloud.js)。t: さいごに保存した時刻
const S_DEF = { v: 1, t: 0, id: null, cloudAt: 0, got: {}, flags: {}, visit: {}, ach: {}, stats: {}, view: null, seen: {} };
const fillSave = d => Object.assign(JSON.parse(JSON.stringify(S_DEF)), d && typeof d === 'object' ? d : {});
let S = (() => { let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; } return fillSave(d); })();
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 保存できなくても あそべる */ } if (typeof CLOUD !== 'undefined') CLOUD.queue(); }
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* なくても あそべる */ }
function today() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function bump(k, n = 1) { S.stats[k] = (S.stats[k] || 0) + n; }

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = () => document.getElementById('app');
let cleanup = null; // 画面を かえる ときに 止める もの(ゲームの ループなど)
function show(html, cls = '') {
  if (cleanup) { try { cleanup(); } catch (e) { /* 止めそこねても 次の 画面へ */ } cleanup = null; }
  const a = app();
  a.className = cls;
  a.innerHTML = html;
  window.scrollTo(0, 0);
  return a;
}
function shuffle(a, rnd = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a, rnd = Math.random) => a[Math.floor(rnd() * a.length)];

function toast(msg, ms = 2200) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
}
// はい・いいえの 窓
function ask(html, yes, no = 'やめる') {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="mbox">${html}<div class="row2">${no ? `<button class="btn" id="askN" data-noconfirm>${no}</button>` : ''}<button class="btn main" id="askY" data-noconfirm>${yes}</button></div></div>`;
    document.body.appendChild(d);
    const n = d.querySelector('#askN'); if (n) n.onclick = () => { d.remove(); res(false); };
    d.querySelector('#askY').onclick = () => { d.remove(); res(true); };
  });
}

// キャンバスの 舞台: 決まった 大きさ(W×H)の 絵を、箱に 入るだけ 大きく 出す
function makeStage(box, W, H) {
  const cv = document.createElement('canvas');
  cv.className = 'gcv';
  box.appendChild(cv);
  const ctx = cv.getContext('2d');
  let scale = 1, dpr = 1;
  const fit = () => {
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    scale = Math.min(r.width / W, r.height / H);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); fit();
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  return { cv, ctx, W, H, at, stop: () => ro.disconnect() };
}
// 毎フレーム 呼ぶ(dt は秒)。止める 関数を 返す
function loop(fn) {
  let id = 0, last = performance.now(), alive = true;
  const step = t => { if (!alive) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); if (alive) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { alive = false; cancelAnimationFrame(id); };
}
function emoji(ctx, ch, x, y, size, rot = 0) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.globalAlpha = 1;
  ctx.fillText(ch, 0, size * 0.05);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function label(ctx, text, x, y, size = 16, color = '#fff', align = 'center') {
  ctx.save(); ctx.font = `800 ${size}px "M PLUS Rounded 1c", system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
// 画像を 読みこむ(同じ物は 使いまわす)
const IMG = {};
function loadImg(src) {
  if (IMG[src]) return IMG[src];
  const im = new Image(); im.decoding = 'async'; im.src = src;
  IMG[src] = new Promise(res => { im.onload = () => res(im); im.onerror = () => res(null); });
  return IMG[src];
}
// 画像を 黒い かげに した キャンバス(つりの 魚影 など)
function shadowOf(im, alpha = 0.55) {
  const c = document.createElement('canvas'); c.width = im.naturalWidth || 200; c.height = im.naturalHeight || 200;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgba(10,30,50,${alpha})`; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// ゲームの 画面の わく: 上に 名前と「やめる」、下に キャンバスの 箱
function gameFrame(title, sub = '') {
  show(`<div class="gwrap">
    <div class="ghead"><button id="quit" class="btn sm">✕ やめる</button><b class="gtitle">${title}</b><span class="ghud" id="hud">${sub}</span></div>
    <div class="ghint" id="ghint"></div>
    <div class="gbox" id="gbox"></div>
  </div>`, 'is-game');
  return { box: $('#gbox'), hud: $('#hud'), hint: $('#ghint') };
}
function pickSize(box, p = [360, 480], l = [560, 320]) { const r = box.getBoundingClientRect(); return r.width > r.height * 1.15 ? l : p; }

// ---------- ゲームの しくみ(画面を もたない。VR 版でも そのまま つかう)
// データは data/data.js(tools/build-data.js が つくる)の window.SK
const REGION = { asia: 'アジア', europe: 'ヨーロッパ', africa: 'アフリカ', namerica: '北アメリカ', samerica: '南アメリカ', oceania: 'オセアニア' };
const REGION_ORDER = ['asia', 'europe', 'africa', 'namerica', 'samerica', 'oceania'];
// あそびかたの 3つ: かり(けもの・鳥・は虫類・両生類)/ つり(魚・海の生き物)/ むしとり(虫・クモなど)
const KIND = {
  hunt: { name: 'つかまえる', icon: '🦁', verb: 'つかまえた', place: 'の 野山' },
  fish: { name: 'つり', icon: '🎣', verb: 'つれた', place: 'の 水べ' },
  bug: { name: 'むしとり', icon: '🦋', verb: 'つかまえた', place: 'の 草むら' },
};
const KIND_ORDER = ['hunt', 'fish', 'bug'];
const GROUP = { kemono: 'けもの', tori: '鳥', hachu: 'は虫類・両生類', sakana: '魚・海の生き物', mushi: '虫' };
const RANK_JA = { SPECIES: '', SUBSPECIES: '', GENUS: '属', FAMILY: '科', SUBFAMILY: '亜科' };

const SP = window.SK.S.map(([id, ja, kind, g, env, size, place, fact, sci, rank, note], i) => ({ i, id, ja, kind, g, env, size, place, fact, sci, rank, note, img: `img/sp/${id}.webp`, nc: 0 }));
const CN = window.SK.C.map(([c, ja, region, origin, src], i) => ({ i, c, ja, region, origin, src }));
const CI = {}; CN.forEach(x => { CI[x.c] = x; });
const LIVES = {}; // 国 → 生き物の番号
for (const x of CN) { LIVES[x.c] = window.SK.L[x.c] || []; for (const s of LIVES[x.c]) SP[s].nc++; }
const SP_ID = {}; SP.forEach(s => { SP_ID[s.id] = s; });

const livesBy = (c, kind) => LIVES[c].filter(i => SP[i].kind === kind);
const has = s => !!S.got[SP[s].id];
function cStat(c) { const l = LIVES[c]; const have = l.filter(has).length; return { have, total: l.length, pct: l.length ? Math.floor(have * 100 / l.length) : (S.flags[c] ? 100 : 0) }; }
const hasFlag = c => !!S.flags[c];
const gotCount = () => SP.filter(s => S.got[s.id]).length;
// 生き物が 1つも いない 国(データに 記録が ない)は、おとずれたら 国旗
const emptyCountry = c => LIVES[c].length === 0;
// ゲームで 出てくる 生き物を えらぶ: まだ もっていない 生き物ほど 出やすい
// その国の 入手率が 上がるほど まだの 生き物の おもみを 強くし、もっている 生き物が 2回 つづいたら 次は かならず まだの 生き物
const DRY_MAX = 2;
// まだの 生き物 1しゅるいの おもみ(もっている 生き物は 1)。のこりが 少ないほど、もっている 数に あわせて 大きく(最後の 1しゅるいでも 半分は 出る)
const newWeight = (rate, gotN) => 3 + rate * rate * gotN;
function pNewOf(c, kind) {
  const list = livesBy(c, kind), n = list.filter(i => !has(i)).length; if (!n) return 0;
  const st = cStat(c), rate = Math.max(st.have / st.total, 1 - n / list.length), w = newWeight(rate, list.length - n);
  return n * w / (n * w + list.length - n);
}
function chooseTarget(c, kind, rnd = Math.random) {
  let list = livesBy(c, kind); if (!list.length) return null;
  // 今日の ミッションに あう 生き物が いれば、3回に 2回は その中から(mission.js)
  if (typeof missionPool === 'function') { const m = missionPool(c, kind, list); if (m && m.length && rnd() < 0.65) list = m; }
  const notYet = list.filter(i => !has(i)), got = list.filter(has);
  if (!notYet.length) return pick(list, rnd);
  if (!got.length) return pick(notYet, rnd);
  S.dry = S.dry || {}; const key = c + ':' + kind, dry = S.dry[key] || 0;
  const isNew = dry >= DRY_MAX || rnd() < pNewOf(c, kind);
  S.dry[key] = isNew ? 0 : dry + 1;
  return pick(isNew ? notYet : got, rnd);
}
// つかまえた → 記録。もどり値: { isNew, flag(この国の国旗を はじめて もらった), n }
function awardCatch(c, s) {
  const sp = SP[s]; const g = S.got[sp.id];
  const isNew = !g;
  if (g) g.n++; else S.got[sp.id] = { n: 1, d: today(), c };
  if (!S.visit[c]) S.visit[c] = today();
  bump('win'); bump('w_' + sp.kind);
  let flag = false;
  // 国旗: この国の 生き物を ぜんぶ もった時。べつの国で つかまえた 生き物で そろう 国も 国旗が もらえる
  const newFlags = [];
  if (isNew) for (const x of CN) if (!S.flags[x.c] && LIVES[x.c].length && LIVES[x.c].every(has)) { S.flags[x.c] = today(); newFlags.push(x.c); if (x.c === c) flag = true; }
  save();
  return { isNew, flag, newFlags, n: S.got[sp.id].n };
}
function awardVisitEmpty(c) {
  if (!S.visit[c]) S.visit[c] = today();
  const isNew = !S.flags[c];
  if (isNew) S.flags[c] = today();
  save();
  return isNew;
}
function markPlay(c, kind) { if (!S.visit[c]) S.visit[c] = today(); bump('play'); bump('p_' + kind); save(); }
function markMiss(kind) { bump('miss'); save(); }

// ---------- ミニゲームの しゅるい(画面を もたない。VR 版でも つかう)
// 入口は 3つ(つかまえる・つり・むしとり)の まま。中で 遊ぶ ゲームは、生き物と 国の 気候で かわる(各5しゅるい、ぜんぶで 15)
// 国の 気候: c=寒い / d=砂ばく / t=熱帯 / m=おだやか(国の まん中の 緯度から。寒い国・砂ばくの国は 手で えらんだ)
const CLIM = {};
Object.entries({
  m: 'ad af al am ar at au az ba bd be bg bs bt ch cl cn cy cz de dk es fr gb ge gr hr hu ie il ir it jp kp kr lb li ls lu ma mc md me mk mt mx nl np nz pk pl pt ro rs si sk sm sy sz tn tr ua us uy uz va xk za',
  c: 'by ca ee fi is kg kz lt lv mn no ru se tj',
  t: 'ag ao bb bf bi bj bn bo br bw bz cd cf cg ci ck cm co cr cu cv dm do ec er et fj fm ga gd gh gm gn gq gt gw gy hn ht id in jm ke kh ki km kn la lc lk lr mg mh mm mu mv mw my mz ng ni nr nu pa pe pg ph pw py rw sb sc sd sg sl sn so sr ss st sv tg th tl to tt tv tz ug vc ve vn vu ws zm zw',
  d: 'ae bh dj dz eg iq jo kw ly ml mr na ne om qa sa td tm ye',
}).forEach(([k, v]) => v.split(' ').forEach(c => { CLIM[c] = k; }));
const climOf = c => CLIM[c] || 'm';
// 大きさの 文字(「20〜40cm」「体長2m」)→ メートル(いちばん 大きい 数)
function sizeOf(t) {
  const re = /([\d.]+)(?:\s*[〜~]\s*([\d.]+))?\s*(mm|cm|m)(?![a-z])/g; let mx = 0, m;
  while ((m = re.exec(t || ''))) { const v = +(m[2] || m[1]); const u = m[3] === 'mm' ? 0.001 : m[3] === 'cm' ? 0.01 : 1; mx = Math.max(mx, v * u); }
  return mx || 0.3;
}
// ゲームの 一覧。k: 入口 / icon / name: ゲームの 名前 / how: あそびかた(1行)
const VAR = {
  h_sougen: { k: 'hunt', icon: '🌾', name: '草原の ますいじゅう', how: '止まって 👀 の時に ねらって うつ' },
  h_mori: { k: 'hunt', icon: '🌳', name: '森の かくれんぼ', how: '木の かげから 顔を 出した時に うつ' },
  h_sora: { k: 'hunt', icon: '☁️', name: '空の 鳥を ねらえ', how: '✨ ゆっくり すべる時に うつ' },
  h_yoru: { k: 'hunt', icon: '🔦', name: '夜の サファリ', how: '光る 目を ライトで てらして うつ' },
  h_ashi: { k: 'hunt', icon: '🐾', name: '足あとを たどれ', how: '光る 足あとを おって 見つけて うつ' },
  f_uki: { k: 'fish', icon: '🎣', name: 'うきづり', how: '「！」で おして、れんだで まきあげる' },
  f_kawa: { k: 'fish', icon: '🏞️', name: '川の 流れに まけるな', how: '魚が にげる 方と 反対がわを タップ' },
  f_tsuna: { k: 'fish', icon: '🐋', name: '大物と つなひき', how: '💦 つかれた時に れんだ、💢 の時は がまん' },
  f_koori: { k: 'fish', icon: '🧊', name: '氷の あなづり', how: '🫧 あわが 出た あなを タップ' },
  f_ami: { k: 'fish', icon: '🪣', name: '浅瀬の あみすくい', how: '✨ えさを 食べて 止まった時に すくう' },
  b_ami: { k: 'bug', icon: '🦋', name: 'あみで すくう', how: 'ゆれる 草 → 花に とまったら あみ' },
  b_ki: { k: 'bug', icon: '🌲', name: '木を ゆらせ', how: '木を 3回 たたいて、落ちる 虫を かごで キャッチ' },
  b_akari: { k: 'bug', icon: '💡', name: '夜の ライトトラップ', how: '白い まくに とまったら タップ' },
  b_mizu: { k: 'bug', icon: '💧', name: '水の中の 虫', how: '🫧 あわの 所に 出てきたら すくう' },
  b_koe: { k: 'bug', icon: '🎵', name: 'なき声・光を さがせ', how: '♪や 光が 出た 草を タップ' },
};
const VAR_ORDER = Object.keys(VAR);
const BEETLE = /カブト|クワガタ|カミキリ|カナブン|コガネ|ハナムグリ|タマムシ|ゼミ|ノコギリ|ゾウムシ/;
const NIGHT_BUG = /ガ$|モス|スズメ$|スカシバ|ヨナグニサン|カイコ|カブト|クワガタ|カナブン|コガネ|カミキリ|ハエ|シャクトリ/;
const VOICE_BUG = /ホタル|コオロギ|スズムシ|キリギリス|オケラ|ゼミ|カネタタキ|ユキムシ/;
// どの ゲームが 出られるか(おもみ)。前と 同じ ゲームは 出にくい
function varWeights(c, s) {
  const sp = SP[s], e = sp.env, cl = climOf(c), size = sizeOf(sp.size), w = {};
  if (sp.kind === 'hunt') {
    const pet = e.includes('pet');
    if (sp.g === 'tori' && !pet && !e.includes('umi')) { w.h_sora = 3; w.h_sougen = 2; if (e.includes('mori')) w.h_mori = 1; if (cl === 'c') w.h_ashi = 1; }
    else if (e.includes('koori') || (e.includes('umi') && cl === 'c')) { w.h_ashi = 3; w.h_sougen = 1; }
    else {
      w.h_sougen = e.includes('riku') || pet ? 2 : 1;
      if (e.includes('mori')) w.h_mori = 3; else w.h_mori = pet ? 1 : 0.5;
      if (!pet && sp.g !== 'tori') w.h_yoru = cl === 't' || CI[c].region === 'africa' || CI[c].region === 'oceania' ? 2 : 1;
      if (!pet && sp.g === 'kemono') w.h_ashi = cl === 'c' || cl === 'd' ? 3 : 1;
      if (sp.g === 'tori') w.h_sora = 1;
    }
  } else if (sp.kind === 'fish') {
    w.f_uki = 2;
    if (e.includes('kawa')) w.f_kawa = 3;
    if (e.includes('umi') && size >= 1) w.f_tsuna = 3; else if (e.includes('umi') && size >= 0.5) w.f_tsuna = 1.5;
    if (e.includes('koori') || cl === 'c') { w.f_koori = 4; w.f_uki = 1; }
    if (size <= 0.3) w.f_ami = 2.5; else if (size < 0.5) w.f_ami = 1.5;
  } else {
    const water = e.includes('kawa'), land = e.includes('mori') || e.includes('riku');
    w.b_ami = land ? 2 : 0.5;
    if (water) w.b_mizu = land ? 2 : 4;
    if (BEETLE.test(sp.ja)) w.b_ki = 3; else if (e.includes('mori')) w.b_ki = 0.7;
    if (NIGHT_BUG.test(sp.ja)) w.b_akari = 3; else if (land) w.b_akari = cl === 't' ? 1 : 0.5;
    if (VOICE_BUG.test(sp.ja)) w.b_koe = 4; else if (land) w.b_koe = 0.4;
  }
  return w;
}
function pickVariant(c, s, rnd = Math.random) {
  const w = varWeights(c, s), last = (S.lastV || {})[SP[s].kind];
  if (last && w[last] && Object.keys(w).length > 1) w[last] *= 0.2;
  let sum = 0; for (const k in w) sum += w[k];
  let r = rnd() * sum; for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return Object.keys(w)[0];
}
// 遊んだ ゲームを おぼえる(つぎに 同じのが 出にくい ように)
function markVariant(kind, v) { S.lastV = S.lastV || {}; S.lastV[kind] = v; bump('vp_' + v); }
// つかまえた ゲームを 図鑑に のこす
function markCatchVariant(s, v) { const g = S.got[SP[s].id]; if (!g || !v) return; g.vs = g.vs || {}; g.vs[v] = (g.vs[v] || 0) + 1; bump('v_' + v); save(); }

// ---------- 生き物ごとの「○○の なかま」(tools/build-nakama.js が つくる。ずかんの ヒント)
const NAKAMA = {"aji":"タイや スズキ","iwashi":"イワシ","saba":"マグロや サバ","haze":"ハゼ","kisu":"タイや スズキ","kasago":"海の 魚","fugu":"フグや カワハギ","sazae":"貝","mizukurage":"クラゲ","suzuki":"タイ","aoriika":"イカ","tako":"タコ","hirame":"平たい 魚","madai":"タイや スズキ","buri":"アジ","medaka":"サンマや トビウオ","funa":"コイや フナ","koi":"フナ","dojou":"コイや フナ","zarigani":"エビや カニ","bluegill":"タイや スズキ","namazu":"川や 池の 魚","ayu":"ワカサギ","yamame":"サケや マス","nijimasu":"サケや マス","iwana":"サケや マス","unagi":"ウナギや アナゴ","itou":"サケや マス","hikigaeru":"カエル","gengorou":"かたい はねを もつ 虫(こうちゅう)","amagaeru":"カエル","kusagame":"カメ","akamimi":"カメ","ushigaeru":"カエル","imori":"イモリや サンショウウオ","upa":"イモリや サンショウウオ","oosansho":"イモリや サンショウウオ","monshiro":"シロチョウ","ageha":"アゲハチョウ","tentou":"テントウムシ","shouryou":"バッタ","abura":"セミ","minmin":"セミ","shiokara":"トンボ","kabuto":"コガネムシ","nokogiri":"クワガタ","kamakiri":"カマキリ","onyanma":"トンボ","hotaru":"ホタル","suzumebachi":"スズメバチ","tamamushi":"かたい はねを もつ 虫(こうちゅう)","oomurasaki":"タテハチョウ","suzume":"カラス","kijibato":"ハト","karasu":"カラス","mejiro":"スズメや カラス","shijukara":"スズメや カラス","tsubame":"スズメや カラス","hiyodori":"スズメや カラス","kawasemi":"鳥","kitsutsuki":"キツツキ","kiji":"ニワトリ","fukurou":"鳥","raichou":"ニワトリや キジ","risu":"リス","tanuki":"イヌ","shika":"シカ","saru":"サル","inoshishi":"ウシや シカ","musasabi":"リス","kamoshika":"ウシ","tsukinowa":"クマ","yamori":"ヤモリ","tokage":"トカゲ","aodaishou":"ヘビ","nu":"ウシ","iboinoshishi":"イノシシ","shimauma":"ウマや サイ","meerkat":"マングース","hyena":"ハイエナ","kangaroo":"カンガルーや コアラ","kirin":"ウシや シカ","cheetah":"ネコ","kaba":"ウシや シカ","lion":"ネコ","zou":"ゾウ","sai":"ウマや サイ","flamingo":"水べの 鳥","hagewashi":"タカや ワシ","dachou":"とべない 大きな 鳥","hebikui":"タカや ワシ","hashibiro":"サギや コウノトリ","sukarabe":"カブトムシや コガネムシ","leopardgecko":"ヤモリ","wani":"ワニ","capybara":"モルモット","namakemono":"アリクイ","lesserpanda":"ネコや イヌ","baku":"ウマや サイ","jaguar":"ネコ","orangutan":"ゴリラや チンパンジー","gorilla":"チンパンジー","panda":"クマ","oohashi":"キツツキ","kongou":"インコや オウム","kujaku":"ニワトリや キジ","hachidori":"小さな 鳥","quetzal":"めずらしい 鳥","hercules":"カブトムシや コガネムシ","caucasus":"カブトムシや コガネムシ","ougononi":"クワガタ","morpho":"タテハチョウ","hanakamakiri":"カマキリ","yonagunisan":"大きな ガ","iguana":"イグアナ","chameleon":"カメレオン","yadoku":"カエル","anaconda":"ヘビ","kingcobra":"ヘビ","komodo":"トカゲ","neontetra":"南アメリカの 川の 魚","angelfish":"川や 池の 魚","nijiiro":"クワガタ","gohon":"カブトムシや コガネムシ","zougame":"カメ","piranha":"南アメリカの 川の 魚","arowana":"大昔から いる 魚","denkiunagi":"電気を 出す 魚","pirarucu":"大昔から いる 魚","sorasuzume":"クマノミや スズメダイ","chouchouuo":"チョウチョウウオ","hakofugu":"フグや カワハギ","kumanomi":"クマノミや スズメダイ","nanyouhagi":"ニザダイ","minokasago":"カサゴ","utsubo":"ウナギや アナゴ","tatsu":"海の 魚","manbou":"フグや カワハギ","shakogai":"貝","iseebi":"エビや カニ","aoumigame":"カメ","napoleon":"タイや スズキ","manta":"エイ","maguro":"マグロや サバ","kajiki":"タイや スズキ","jinbei":"サメ","kinmedai":"海の 魚","nodoguro":"タイや スズキ","mendako":"タコ","takaashi":"エビや カニ","demenigisu":"アユや ワカサギ","chouchin":"アンコウ","gusokumushi":"ダンゴムシ","rabuka":"サメ","ryuuguu":"ふしぎな 形の 魚","daiouika":"イカ","coelacanth":"大昔から いる 魚","katakuchi":"イワシ","bora":"海の 魚","sayori":"サンマや トビウオ","mebaru":"カサゴ","karei":"平たい 魚","umazura":"フグや カワハギ","gonzui":"ナマズ","harisenbon":"フグや カワハギ","uni":"ウニ","hitode":"ヒトデ","ishidai":"タイや スズキ","tachiuo":"タイや スズキ","kouika":"イカ","yariika":"イカ","akaei":"エイ","houbou":"カサゴ","isaki":"タイや スズキ","anago":"ウナギや アナゴ","kue":"ハタ","blackbass":"ブルーギル","wakasagi":"アユ","donko":"タイや スズキ","raigyo":"タイや スズキ","sake":"マス","yatsume":"ウナギに にた 魚","benizake":"サケや マス","chouzame":"大昔から いる 魚","tagame":"水に すむ カメムシ","mizukamakiri":"水に すむ カメムシ","amenbo":"水に すむ カメムシ","ito":"トンボ","wanigame":"カメ","kamitsuki":"カメ","kitsune":"イヌ","kumazemi":"セミ","kanabun":"カブトムシや コガネムシ","koganemushi":"カブトムシ","kamikiri":"かたい はねを もつ 虫(こうちゅう)","nanafushi":"葉や 枝に にた 虫","mitsubachi":"ハチや アリ","kumabachi":"ミツバチ","koorogi":"バッタ","kirigirisu":"バッタや コオロギ","suzumushi":"バッタや コオロギ","tonosamabatta":"バッタ","aosuji":"アゲハチョウ","hanmyou":"オサムシ","akatonbo":"トンボ","jorougumo":"クモ","katatsumuri":"貝","uguisu":"スズメや カラス","yamagara":"シジュウカラ","shimaenaga":"スズメや カラス","hoojiro":"スズメや カラス","mukudori":"スズメや カラス","onaga":"カラス","kibitaki":"ヒタキ","mozu":"スズメや カラス","tonbi":"タカや ワシ","aosagi":"サギ","yamasemi":"カワセミ","akashoubin":"カワセミ","taka":"タカや ワシ","hayabusa":"タカや ワシ","koutori":"サギ","toki":"サギや コウノトリ","anaguma":"イタチ","hakubishin":"ジャコウネコ","ten":"イタチ","itachi":"テンや オコジョ","okojo":"イタチ","yamane":"ネズミ","momonga":"リス","nousagi":"ウサギ","mogura":"ハリネズミ","higuma":"クマ","iriomote":"ネコ","habu":"ヘビ","thomson":"ウシ","impala":"ウシ","oryx":"ウシ","rikaon":"イヌ","serval":"ネコ","buffalo":"ウシ","tsuchibuta":"めずらしい けもの","senzankou":"めずらしい けもの","ratel":"イタチ","hyou":"ネコ","kurosai":"ウマや サイ","manthihi":"サル","eland":"ウシ","whitelion":"ネコ","horohoro":"ニワトリや キジ","darumawashi":"タカや ワシ","pelican":"サギや コウノトリ","nishikihebi":"ヘビ","redagama":"トカゲ","tsunodashi":"タイや スズキ","kiirohagi":"ニザダイ","hanagoi":"ハタ","kingyohanadai":"ハタ","hatatate":"タイや スズキ","chinanago":"ウナギや アナゴ","mandarin":"タイや スズキ","kudagonbe":"タイや スズキ","hekoayu":"タツノオトシゴ","fueyakko":"チョウチョウウオ","mongara":"フグや カワハギ","aobudai":"タイや スズキ","katsuo":"マグロや サバ","shiira":"タイや スズキ","tobiuo":"サンマ","barracuda":"タイや スズキ","kobanzame":"タイや スズキ","shumoku":"サメ","hohojiro":"サメ","bandouiruka":"イルカ","jugon":"海で くらす けもの","umihebi":"ヘビ","onihitode":"ヒトデ","aomino":"ウミウシ","leafy":"タツノオトシゴ","tenagazaru":"サル","mandrill":"サル","chimpanzee":"ゴリラ","bonobo":"ゴリラや チンパンジー","slowloris":"サル","waokitsune":"キツネザル","unpyou":"ネコ","kurohyou":"ネコ","okapi":"キリン","kobitokaba":"ウシや シカ","ooarikui":"アリクイや ナマケモノ","armadillo":"アリクイや ナマケモノ","pygmymarmoset":"サル","risuzaru":"サル","saichou":"鳥","youmu":"インコや オウム","kobatan":"インコや オウム","rurikongou":"インコや オウム","shoujoukou":"スズメや カラス","andesiwa":"スズメや カラス","fukinagashi":"フウチョウ","kanzashi":"フウチョウ","hikuidori":"とべない 大きな 鳥","alexandra":"アゲハチョウ","goliath":"カブトムシや コガネムシ","yanbaru":"カブトムシや コガネムシ","tsumabeni":"シロチョウ","jinmen":"セミや カメムシ","konohamushi":"葉や 枝に にた 虫","nisehana":"カマキリ","tarantula":"クモ","yotsukobu":"セミや カメムシ","crested":"ヤモリ","basilisk":"トカゲ","matamata":"カメ","gavial":"ワニ","teppouuo":"タイや スズキ","redtail":"ナマズ","piraiba":"ナマズ","gar":"大昔から いる 魚","beta":"タイや スズキ","guppy":"メダカ","cardinal":"南アメリカの 川の 魚","haigyo":"大昔から いる 魚","amazonkawairuka":"イルカ","manatee":"海で くらす けもの","hotaruika":"イカ","hadakaiwashi":"深い 海の 魚","nutaunagi":"ウナギに にた 魚","onikinme":"キンメダイ","mizuuo":"深い 海の 魚","houraieso":"深い 海の 魚","kinki":"カサゴ","yunohanagani":"エビや カニ","tenguginzame":"ギンザメ","fukurounagi":"ウナギ","dumbo":"タコ","nyuudou":"カサゴ","fuusenunagi":"ウナギ","mitsukuri":"サメ","megamouth":"サメ","snailfish":"カサゴ","makkou":"クジラ","hokke":"カサゴ","tara":"タラ","sukesou":"タラ","nishin":"イワシ","hatahata":"タイや スズキ","clione":"貝","dangouo":"カサゴ","genge":"貝","ookamiuo":"タイや スズキ","shirowani":"イルカ","ikkaku":"イルカ","shachi":"イルカ","rakko":"イタチ","gomafu":"アザラシ","todo":"アシカ","ottosei":"アシカ","zukin":"アザラシ","seiuchi":"アシカや アザラシ","shirokuma":"クマ","hokkyokugitsune":"イヌ","etopirika":"ウミスズメ","tsunomedori":"ウミスズメ","shirofukurou":"フクロウ","shimafukurou":"フクロウ","ahoudori":"海の 鳥","oomizunagi":"海の 鳥","karafuto":"フクロウ","rakuda":"ラクダ","fennec":"イヌ","sunagitsune":"イヌ","oomimigitsune":"イヌ","kinmogura":"モグラや ハリネズミ","tobinezumi":"ネズミ","saiga":"ウシ","caracal":"ネコ","jerenuk":"ウシ","addax":"ウシ","rattlesnake":"ヘビ","armadillotokage":"トカゲ","erimaki":"トカゲ","sasori":"クモ","kakatoaruki":"虫","oomichibashiri":"カッコウ","condor":"タカや ワシ","emperor":"ペンギン","adelie":"ペンギン","iwatobi":"ペンギン","penguin":"ペンギン","kingpenguin":"ペンギン","macaroni":"ペンギン","okiami":"エビや カニ","zouazarashi":"アザラシ","zatou":"クジラ","nagasu":"クジラ","shironagasu":"クジラ","yukihyou":"ネコ","viscacha":"チンチラ","markhor":"ウシ","meganeguma":"クマ","geladahihi":"サル","herajika":"シカ","tonakai":"シカ","bison":"ウシ","ookami":"イヌ","washi":"タカや ワシ","kakapo":"インコや オウム","kiwi":"とべない 鳥","koala":"カンガルー","wombat":"カンガルーや コアラ","kamonohashi":"たまごを うむ けもの","harimogura":"たまごを うむ けもの","tasdevil":"おなかの ふくろで 子を そだてる けもの","quokka":"カンガルーや コアラ","wallaby":"カンガルーや コアラ","fukuromomonga":"カンガルーや コアラ","fukuromitsu":"カンガルーや コアラ","emu":"とべない 大きな 鳥","kokuchou":"カモや ハクチョウ","koumori":"コウモリ","umazurakoumori":"コウモリ","shiroherakoumori":"コウモリ","galago":"サル","aiai":"サル","harinezumi":"モグラ","araiguma":"ネコや イヌ","skunk":"ネコや イヌ","yamaarashi":"ネズミ","menfukurou":"フクロウ","mimizuku":"フクロウ","gamaguchi":"めずらしい 鳥","rosymaple":"大きな ガ","oosukashiba":"スズメガ","kosuzume":"スズメガ","oogomadara":"タテハチョウ","marubaneruri":"タテハチョウ","hiruyamori":"ヤモリ","takahe":"ツルや クイナ","yanbarukuina":"ツルや クイナ","hawaiigan":"カモや ハクチョウ","shichimenchou":"ニワトリや キジ","uzura":"ニワトリや キジ","hamster":"ネズミ","chinchilla":"ネズミ","degu":"ネズミ","kayanezumi":"ネズミ","shimarisu":"リス","mameruriha":"インコや オウム","kozakura":"インコや オウム","okame":"インコや オウム","kyuukanchou":"スズメや カラス","kinkachou":"スズメや カラス","canary":"スズメや カラス","northernpike":"カワカマス","perch":"タイや スズキ","highlandcarp":"メダカ","corydoras":"ナマズ","bushypleco":"ナマズ","endlicheri":"大昔から いる 魚","knifefish":"大昔から いる 魚","umishida":"ヒトデや ウニ","pipeuni":"ウニ","nokogiriuni":"ウニ","shirahigeuni":"ウニ","hatanpo":"タイや スズキ","elizabeth":"ウミウシ","shiroumiushi":"ウミウシ","aoumiushi":"ウミウシ","kagokakidai":"タイや スズキ","magakigai":"貝","tobiika":"イカ","kumohitode":"ヒトデ","sukashikashipan":"ウニ","takonomakura":"ウニ","inuzame":"サメ","nekozame":"サメ","kasuzame":"サメ","torafuzame":"サメ","nokogirizame":"サメ","nokogiriei":"エイ","nemuribuka":"サメ","hanahigeutsubo":"ウナギや アナゴ","hyoumondako":"タコ","katsuonoeboshi":"クラゲ","benikurage":"クラゲ","echizenkurage":"クラゲ","tenguhagi":"ニザダイ","mitsuboshi":"クマノミや スズメダイ","debasuzume":"クマノミや スズメダイ","akanehanagoi":"ハタ","akahachihaze":"ハゼ","sudarechou":"チョウチョウウオ","hifukiaigo":"タイや スズキ","manjuuishimochi":"タイや スズキ","ukeguchi":"フグや カワハギ","sokobouzu":"深い 海の 魚","nagazueeso":"深い 海の 魚","onibouzugisu":"タイや スズキ","debaakuma":"アンコウ","midorifusa":"アンコウ","fujikujira":"サメ","mizuhikiika":"イカ","biwaankou":"アンコウ","oroshizame":"サメ","bluechimaera":"ギンザメ","aburabouzu":"カサゴ","aburasokomutsu":"タイや スズキ","mehikari":"深い 海の 魚","ibarahige":"タラ","kagamidai":"平たい 魚","akamanbou":"ふしぎな 形の 魚","onagaageha":"アゲハチョウ","maimaikaburi":"オサムシ","sashigame":"セミや カメムシ","warajimushi":"ダンゴムシ","shimi":"虫","mitsutsubo":"アリ","katazoumushi":"ゾウムシ","kujakugumo":"クモ","akabanabiwa":"セミや カメムシ","kometsuki":"かたい はねを もつ 虫(こうちゅう)","abu":"ハエや カ","arijigoku":"ウスバカゲロウ","okera":"バッタや コオロギ","zoumushi":"かたい はねを もつ 虫(こうちゅう)","mizugumo":"クモ","kagimushi":"めずらしい 虫","yasude":"ムカデ","funamushi":"ダンゴムシ","shakutori":"チョウや ガ","kaiko":"チョウや ガ","inago":"バッタ","minomushi":"チョウや ガ","kumagera":"キツツキ","yatsugashira":"サイチョウ","oruri":"ヒタキ","komadori":"ヒタキ","akahige":"ヒタキ","koruri":"ヒタキ","katakake":"フウチョウ","pinkrobin":"スズメや カラス","incaajisashi":"カモメ","kagu":"めずらしい 鳥","oogunkandori":"海の 鳥","aokakesu":"カラス","kouyouchou":"スズメや カラス","tashigi":"カモメや シギ","onagagamo":"カモや ハクチョウ","kinkurohajiro":"カモや ハクチョウ","kogamo":"カモや ハクチョウ","magamo":"カモや ハクチョウ","aotsura":"海の 鳥","yairochou":"スズメや カラス","munaguro":"カモメや シギ","goisagi":"サギ","shijuukaragan":"カモや ハクチョウ","tsumebakei":"めずらしい 鳥","herasagi":"サギや コウノトリ","hakusekirei":"スズメや カラス","ooyoshikiri":"スズメや カラス","koajisashi":"カモメ","kojukei":"ニワトリや キジ","hototogisu":"カッコウ","hibari":"スズメや カラス","kakkou":"鳥","kubinagakaitsuburi":"水べの 鳥","aoashikatsuodori":"海の 鳥","fusaomaki":"サル","shirogaosaki":"サル","marmoset":"サル","yabuinu":"イヌ","ookawauso":"イタチ","amerikabaku":"ウマや サイ","yamabaku":"ウマや サイ","bairdbaku":"ウマや サイ","mara":"モルモット","akahanaguma":"アライグマ","olinguito":"アライグマ","nutria":"ネズミ","puma":"ネコ","otaria":"アシカ","fossa":"ネコや イヌ","tenrec":"モグラや ハリネズミ","hyrax":"めずらしい けもの","guereza":"サル","brazza":"サル","savannamonkey":"サル","aardwolf":"ハイエナ","bongo":"ウシ","hadakadebanezumi":"ネズミ","duc":"サル","indooorisu":"リス","namakeguma":"クマ","mareguma":"クマ","mamejika":"ウシや シカ","babirusa":"イノシシ","jakouneko":"ネコや イヌ","haneotsupai":"めずらしい けもの","kyon":"シカ","kuzuri":"イタチ","lemming":"ネズミ","hokkyokuusagi":"ウサギ","coyote":"イヌ","pronghorn":"ウシや シカ","ezorisu":"リス","togarinezumi":"モグラ","hoshibanamogura":"モグラ","opossum":"おなかの ふくろで 子を そだてる けもの","ashika":"ネコや イヌ","shiroari":"ゴキブリ","guntaiari":"アリ","salpa":"ホヤ","yokoebi":"エビや カニ","irowakeiruka":"イルカ","sekiseiinko":"インコや オウム","kamome":"シギ","oohakuchou":"カモや ハクチョウ","tanchou":"ツルや クイナ","shishamo":"アユや ワカサギ","sanma":"トビウオ","sakebikunin":"カサゴ","kibinago":"イワシ","ikanago":"タイや スズキ","sawara":"マグロや サバ","hamo":"ウナギや アナゴ","warasubo":"ハゼ","isoginchaku":"サンゴ","hoya":"海の 魚","umisaboten":"イソギンチャクや サンゴ","ginyugoi":"タイや スズキ","yosujiryukyu":"クマノミや スズメダイ","shirikiruri":"クマノミや スズメダイ","akamatsukasa":"キンメダイ","miyakotenguhagi":"ニザダイ","datsu":"サンマや トビウオ","tsumaguro":"サメ","gangaze":"ウニ","murasakikurumanamako":"ナマコ","shirowanizame":"サメ","udefuritsunozaya":"ウミウシ","cinderellaumiushi":"ウミウシ","elysia":"貝","batfish":"アンコウ","merluza":"タラ","zebrafish":"コイや フナ","doctorfish":"コイや フナ","hounenebi":"エビ","yukimushi":"セミや カメムシ","namitentou":"テントウムシ","kokuzoumushi":"ゾウムシ","kubiakatsuyakamikiri":"カミキリムシ","katsuobushimushi":"かたい はねを もつ 虫(こうちゅう)","madani":"ダニ","aobaarigata":"かたい はねを もつ 虫(こうちゅう)","namekuji":"カタツムリ","mukade":"ヤスデ","gokiburi":"シロアリ","hae":"カ","akaieka":"カ","hitosujishimaka":"カ","boufura":"カ","buyo":"ハエや カ","hariganemushi":"虫","seakagokegumo":"クモ","violinmushi":"オサムシ","hiari":"アリ","viscacha2":"チンチラ","erimakikitsunezaru":"キツネザル","prairiedog":"リス","beaver":"ネズミ","americankuroguma":"クマ","dobunezumi":"ネズミ","hatsukanezumi":"ネズミ","shirosagi":"サギ","karugamo":"カモや ハクチョウ","oshidori":"カモや ハクチョウ","wakakehonsei":"インコや オウム","kochidori":"カモメや シギ","hajirokochidori":"カモメや シギ","yoshigoi":"サギ","kataakefuuchou":"フウチョウ"};

// ---------- 今日の ミッション(日本時間で 毎日 3つ。画面を もたない。きろくは S.ms で ID の クラウドにも 入る)
// S.ms = { d: 日, l: [{ t: しゅるい, ...}], p: [すすみ], v: [今日 つかまえた ゲーム], ok: 3つ ぜんぶ おわった }
// S.stats.mday = 3つ ぜんぶ おわった 日の 数
const jstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function seedRnd(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let x = h; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const MS_COUNT = { kemono: 'ぴき', tori: 'わ', hachu: 'ぴき', sakana: 'ぴき', mushi: 'ぴき' };
const MS_GNAME = { kemono: 'けもの', tori: '鳥', hachu: 'は虫類か 両生類', sakana: '魚か 海の 生き物', mushi: '虫' };
// 地いきごとに いる 生き物の しゅるい(グループ別)
const regionGroup = (r, g) => { const set = new Set(); for (const x of CN) if (x.region === r) for (const s of LIVES[x.c]) if (SP[s].g === g) set.add(s); return set.size; };
const isBig = s => SP[s].kind === 'fish' && sizeOf(SP[s].size) >= 0.5;
// 1日ぶんを つくる(同じ 日は どの スマホでも 同じ)
function makeMissions(d) {
  const rnd = seedRnd('ms' + d);
  const out = [];
  // ① 地いき × グループ(その 地いきに 5しゅるい 以上 いる 組み合わせだけ)
  const pairs = []; for (const r of REGION_ORDER) for (const g of Object.keys(MS_GNAME)) if (regionGroup(r, g) >= 5) pairs.push([r, g]);
  const [r, g] = pick(pairs, rnd); out.push({ t: 'rg', r, g, n: 1 });
  // ②③ のこりの しゅるいから 2つ
  const unvisited = CN.some(x => !S.visit[x.c] && LIVES[x.c].length);
  const rest = shuffle([
    unvisited ? { t: 'newc', n: 1 } : { t: 'noflag', n: 1 },
    { t: 'kind', k: pick(KIND_ORDER, rnd), n: 3 },
    { t: 'big', n: 1 },
    { t: 'new', n: 2 },
    { t: 'vars', n: 3 },
  ], rnd);
  out.push(rest[0], rest[1]);
  return out;
}
function missionText(m) {
  switch (m.t) {
    case 'rg': return `${REGION[m.r]}で ${MS_GNAME[m.g]}を ${m.n}${MS_COUNT[m.g]} つかまえる`;
    case 'newc': return 'まだ 行ったことの ない 国で 生き物を つかまえる';
    case 'noflag': return '国旗を まだ もっていない 国で 生き物を つかまえる';
    case 'kind': return `${KIND[m.k].icon}${KIND[m.k].name}で ${m.n}回 せいこうする`;
    case 'big': return '🎣つりで 50cm 以上の 生き物を つる';
    case 'new': return `はじめての 生き物を ${m.n}しゅるい あつめる`;
    case 'vars': return `ちがう ゲームを ${m.n}しゅるい あそんで せいこうする`;
  }
  return '';
}
// 今日の ぶんを 用意(日が かわったら 作りなおす)
function missions() {
  const d = jstDay();
  if (!S.ms || S.ms.d !== d) { S.ms = { d, l: makeMissions(d), p: [0, 0, 0], v: [], ok: 0 }; save(); }
  return S.ms;
}
const msDone = (ms, i) => ms.p[i] >= ms.l[i].n;
const msCount = () => { const ms = missions(); return ms.l.filter((_, i) => msDone(ms, i)).length; };
// ミッションに あう 生き物(chooseTarget が 3回に 2回 この中から えらぶ)
function missionPool(c, kind, list) {
  const ms = missions(); let pool = null;
  ms.l.forEach((m, i) => {
    if (msDone(ms, i)) return;
    if (m.t === 'rg' && CI[c].region === m.r) { const p = list.filter(s => SP[s].g === m.g); if (p.length) pool = p; }
    if (m.t === 'big' && kind === 'fish') { const p = list.filter(isBig); if (p.length && !pool) pool = p; }
  });
  return pool;
}
// つかまえた 時に 呼ぶ。もどり値: { now: 今 おわった ミッションの 文, all: 3つ ぜんぶ 今 おわった }
// pre: awardCatch の 前に しらべた { firstVisit: この 国に はじめて 来たのが 今日, hadFlag: 国旗を もっていた }
function missionCatch(c, s, v, isNew, pre) {
  const ms = missions(); const now = [];
  const vNew = v && !ms.v.includes(v); if (vNew) ms.v.push(v);
  ms.l.forEach((m, i) => {
    if (msDone(ms, i)) return;
    let ok = false;
    if (m.t === 'rg') ok = CI[c].region === m.r && SP[s].g === m.g;
    else if (m.t === 'newc') ok = !!pre.firstVisit;
    else if (m.t === 'noflag') ok = !pre.hadFlag;
    else if (m.t === 'kind') ok = SP[s].kind === m.k;
    else if (m.t === 'big') ok = isBig(s);
    else if (m.t === 'new') ok = isNew;
    else if (m.t === 'vars') ok = vNew;
    if (ok) { ms.p[i]++; if (msDone(ms, i)) now.push(missionText(m)); }
  });
  let all = false;
  if (!ms.ok && ms.l.every((_, i) => msDone(ms, i))) { ms.ok = 1; bump('mday'); all = true; }
  save();
  return { now, all };
}
// 称号(ミッションを コンプした 回数で かわる)
const MS_TITLES = [[30, '🏆 ベテラン たんけんたい'], [14, '🥇 たんけんたい 隊長'], [7, '🥈 たんけんたい'], [3, '🥉 たんけんたい 見ならい'], [1, '🎒 しんまい たんけんたい']];
const msTitle = () => { const n = S.stats.mday || 0; const t = MS_TITLES.find(([k]) => n >= k); return t ? t[1] : ''; };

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

// ---------- 画面: タイトル・あそびかた・じっせき・データについて
const TITLE = 'せかい いきもの たんけん';
function titleScreen() {
  const nFlag = Object.keys(S.flags).length, nGot = gotCount();
  show(`<div class="title">
    <div class="tools" data-furi-slot></div>
    <div class="logo">🌏</div>
    <h1>せかい いきもの たんけん</h1>
    <p class="lead">世界の 国を えらんで、その国に 本当に いる 生き物を あつめよう!</p>
    <p class="prog">🐾 ${nGot}/${SP.length}しゅるい　🏳️ 国旗 ${nFlag}/${CN.length}${typeof msTitle === 'function' && msTitle() ? `<br><small>${msTitle()}</small>` : ''}</p>
    <button class="btn main big" id="go" data-noconfirm>🗺️ 世界地図へ</button>
    ${typeof missions === 'function' ? `<button class="btn msbtn" id="ms" data-noconfirm>📋 今日の ミッション ${msCount()}/3</button>` : ''}
    <div class="row2"><button class="btn" id="zk" data-noconfirm>📖 ずかん</button><button class="btn" id="ach" data-noconfirm>🏅 じっせき</button></div>
    <div class="row2"><button class="btn" id="how" data-noconfirm>❓ あそびかた</button><button class="btn" id="keep" data-noconfirm>${S.id ? '☁️ ID ほぞん中' : '☁️ きろくの ほぞん'}</button></div>
    <p class="tlinks"><a href="vr.html?go=1" id="vrlink" hidden>🥽 VRで あそぶ</a><a href="#" id="upd">🔄 最新に こうしん</a><a href="#" id="about">データに ついて</a></p>
  </div>`, 'is-page');
  $('#go').onclick = () => { SE.play('start'); mapScreen(); };
  $('#zk').onclick = () => zukanTop(() => titleScreen());
  if ($('#ms')) $('#ms').onclick = () => missionBox(() => titleScreen());
  $('#ach').onclick = () => achScreen();
  $('#how').onclick = () => howScreen();
  $('#keep').onclick = () => keepScreen();
  $('#upd').onclick = e => { e.preventDefault(); appUpdate(); };
  $('#about').onclick = e => { e.preventDefault(); aboutScreen(); };
  // VRゴーグル(Meta Quest など)で ひらいた 時だけ VR の 入り口を 出す
  if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { const a = $('#vrlink'); if (ok && a) a.hidden = false; }).catch(() => {});
}
function howScreen() {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>あそびかた</b></div>
    <div class="howto">
      <p>🗺️ 世界地図を 2本の 指で 広げたり ちぢめたり できる。近づくと 小さい国の 国旗も 出てくるよ。</p>
      <p>👆 国旗か 国を おすと、その国が 光る。「つかまえる・つり・むしとり」から えらぼう。</p>
      <p>🎮 「つかまえる・つり・むしとり」の 中の ゲームは、生き物や 国の 気候(寒い・あつい・砂ばく)で かわる。ぜんぶで ${VAR_ORDER.length}しゅるい!</p>
      ${KIND_ORDER.map(k => `<p>${KIND[k].icon} <b>${KIND[k].name}</b>${k === 'hunt' ? '(ますいじゅうで ねむらせて つかまえる。けがは させないよ)' : ''}<br>${VAR_ORDER.filter(v => VAR[v].k === k).map(v => `${VAR[v].icon} ${VAR[v].name}: ${VAR[v].how}`).join('<br>')}</p>`).join('')}
      <p>📋 今日の ミッションが 毎日 3つ 出る。3つ ぜんぶ おえると じっせきと しょうごうが もらえるよ。</p>
      <p>🔍 まだ 見つけていない 生き物は ずかんで 黒い かげに なっている。おすと ヒントが 見られるよ。まだの 生き物ほど 出やすい!</p>
      <p>🏳️ その国の 生き物を ぜんぶ あつめると、国旗が もらえる。国旗の ずかんで 国旗の ゆらいが 読めるよ。</p>
      <p>🌍 生き物は、その国で 本当に 見つかった 記録が ある物だけ 出てくる。だから 国によって 数が ちがう。それが その国の こせい!</p>
    </div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
function aboutScreen() {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>データに ついて</b></div>
    <div class="howto">
      <p>🌍 <b>どの国に いるか</b>: GBIF(地球規模生物多様性情報機構)の 記録を 2026年12月に しらべた。1970年より 後の、その国の 野外の 記録が 3つ以上 ある 生き物を「その国に いる」と した。動物園・水族館の 記録は 数えない。</p>
      <p>🔬 名前は 種で しらべた。「カミキリムシ」のように なかまの 名前の 物は、日本で その名前で よばれる 代表の 種や 属・科で しらべた。</p>
      <p>🐮 家畜・ペットの 品種と、ぜつめつした 生き物は 入れていない。</p>
      <p>🖼️ 生き物の 絵: いらすとや</p>
      <p>🏳️ 国旗と ゆらい: Wikipedia(英語版「Flag of 〜」)と Wikimedia Commons</p>
      <p>🗺️ 地図: Natural Earth</p>
      <p>🥽 VRの 360°写真: Wikimedia Commons(Coyau / Domob / Daniel Schwen / Daniel Kraft、CC BY-SA)</p>
      <p class="kn" data-nofuri>版: ${typeof BUILD !== 'undefined' ? BUILD : '-'}</p>
      <p class="kn">国は 日本が みとめている 195か国と 日本・北朝鮮の 197か国(外務省の 一覧)。</p>
      ${MUSIC_CREDIT}
    </div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
// ===== じっせき [id, 絵, 名前, とりかた, 条件]
const nFlags = () => Object.keys(S.flags).length;
const nVisit = () => Object.keys(S.visit).length;
const gotIn = g => SP.filter(s => s.g === g && S.got[s.id]).length;
const flagsIn = r => CN.filter(x => x.region === r && S.flags[x.c]).length;
const visitIn = r => CN.filter(x => x.region === r && S.visit[x.c]).length;
const ACH = [
  ['g1', '🐾', 'はじめての 生き物', '生き物を 1しゅるい あつめる', () => gotCount() >= 1],
  ['g10', '🐾', 'いきもの はかせ 見ならい', '10しゅるい あつめる', () => gotCount() >= 10],
  ['g30', '🐾', 'いきもの はかせ', '30しゅるい あつめる', () => gotCount() >= 30],
  ['g60', '🦉', 'いきもの 大はかせ', '60しゅるい あつめる', () => gotCount() >= 60],
  ['g100', '🦉', '100しゅるい たっせい', '100しゅるい あつめる', () => gotCount() >= 100],
  ['g200', '🌟', '200しゅるい たっせい', '200しゅるい あつめる', () => gotCount() >= 200],
  ['g400', '🌟', '400しゅるい たっせい', '400しゅるい あつめる', () => gotCount() >= 400],
  ['gall', '👑', 'せかい いきもの マスター', 'ぜんぶの 生き物を あつめる', () => gotCount() >= SP.length],
  ['f1', '🏳️', 'はじめての 国旗', '国旗を 1まい もらう', () => nFlags() >= 1],
  ['f5', '🏳️', '国旗 コレクター', '国旗を 5まい もらう', () => nFlags() >= 5],
  ['f20', '🎌', '国旗 はかせ', '国旗を 20まい もらう', () => nFlags() >= 20],
  ['f50', '🎌', '国旗 大はかせ', '国旗を 50まい もらう', () => nFlags() >= 50],
  ['f100', '🏆', '国旗 100まい', '国旗を 100まい もらう', () => nFlags() >= 100],
  ['fall', '👑', 'せかいの 国旗 ぜんぶ', '197まい ぜんぶ もらう', () => nFlags() >= CN.length],
  ['v10', '✈️', 'たびびと', '10か国を おとずれる', () => nVisit() >= 10],
  ['v30', '✈️', 'せかい りょこう', '30か国を おとずれる', () => nVisit() >= 30],
  ['v100', '🧭', 'たんけん家', '100か国を おとずれる', () => nVisit() >= 100],
  ['vreg', '🌏', 'せかい 一周', '6つの 地いき ぜんぶで 国を おとずれる', () => REGION_ORDER.every(r => visitIn(r) > 0)],
  ['freg', '🌈', '6大陸の 国旗', '6つの 地いき ぜんぶで 国旗を もらう', () => REGION_ORDER.every(r => flagsIn(r) > 0)],
  ['jp', '🗾', 'ふるさとの 国旗', '日本の 国旗を もらう', () => !!S.flags.jp],
  ['kemono10', '🦁', 'けもの なかよし', 'けものを 10しゅるい あつめる', () => gotIn('kemono') >= 10],
  ['tori10', '🦅', 'とりの ともだち', '鳥を 10しゅるい あつめる', () => gotIn('tori') >= 10],
  ['hachu10', '🦎', 'は虫類 はかせ', 'は虫類・両生類を 10しゅるい あつめる', () => gotIn('hachu') >= 10],
  ['sakana10', '🐟', 'つり名人', '魚・海の 生き物を 10しゅるい あつめる', () => gotIn('sakana') >= 10],
  ['mushi10', '🐞', 'むしとり名人', '虫を 10しゅるい あつめる', () => gotIn('mushi') >= 10],
  ['kemono50', '🦁', 'どうぶつえん いらず', 'けものを 50しゅるい あつめる', () => gotIn('kemono') >= 50],
  ['sakana50', '🐋', '海の はかせ', '魚・海の 生き物を 50しゅるい あつめる', () => gotIn('sakana') >= 50],
  ['w50', '🎮', 'がんばりや', 'ミニゲームで 50回 せいこう', () => (S.stats.win || 0) >= 50],
  ['w200', '🎮', 'ミニゲームの たつじん', 'ミニゲームで 200回 せいこう', () => (S.stats.win || 0) >= 200],
  ['all3', '🎒', '3つの どうぐ', 'つかまえる・つり・むしとりを ぜんぶ せいこう', () => KIND_ORDER.every(k => (S.stats['w_' + k] || 0) > 0)],
  ['small', '🔍', 'ちいさな 国', 'バチカン・モナコ・ナウル・ツバル・サンマリノの どれかで 生き物を あつめる', () => ['va', 'mc', 'nr', 'tv', 'sm'].some(c => LIVES[c].some(has))],
  ['africa', '🦒', 'サバンナの 王', 'ライオン・キリン・アフリカゾウを あつめる', () => ['ライオン', 'キリン', 'アフリカゾウ'].every(n => SP.some(s => s.ja === n && S.got[s.id]))],
  ...VAR_ORDER.map(v => ['v_' + v, VAR[v].icon, VAR[v].name, `「${VAR[v].name}」で 生き物を つかまえる`, () => (S.stats['v_' + v] || 0) > 0]),
  ['vall', '🎪', 'あそびの たつじん', `${VAR_ORDER.length}しゅるいの ゲーム ぜんぶで つかまえる`, () => VAR_ORDER.every(v => (S.stats['v_' + v] || 0) > 0)],
  ['m1', '📋', 'はじめての ミッション', '今日の ミッションを 3つ ぜんぶ おえる', () => (S.stats.mday || 0) >= 1],
  ['m3', '🥉', 'たんけんたい 見ならい', '今日の ミッションを 3回 コンプする', () => (S.stats.mday || 0) >= 3],
  ['m7', '🥈', 'たんけんたい', '今日の ミッションを 7回 コンプする', () => (S.stats.mday || 0) >= 7],
  ['m30', '🏆', 'ベテラン たんけんたい', '今日の ミッションを 30回 コンプする', () => (S.stats.mday || 0) >= 30],
  ['home1', '🏠', 'おうち どうぶつえん', 'へやに 生き物を かざる', () => homeAll().some(i => i.k === 'sp' || (i.f || []).length)],
  ['aqua', '🐠', 'おうち アクアリウム', '水槽に 魚を 5ひき 入れる', () => homeAll().some(i => i.k === 'tank' && (i.f || []).length >= 5)],
  ['case1', '🦗', 'むしかご マスター', '飼育ケースに 生き物を 2ひき 入れる', () => homeAll().some(i => i.k === 'case' && (i.f || []).length >= 2)],
  ['yard1', '🐾', 'ぼくじょう づくり', '柵の 広場に 生き物を 入れる', () => homeAll().some(i => i.k === 'yard' && (i.f || []).length >= 1)],
  ['home10', '🏡', 'へやいっぱいの なかま', 'へやに 生き物を 10ぴき かざる', () => homeAll().reduce((n, i) => n + (i.k === 'sp' ? 1 : 0) + (i.f || []).length, 0) >= 10],
  ['id', '☁️', 'きろくを まもる', 'ID を きめて ネットに ほぞんする', () => !!S.id],
];
// へやに かざった 物(ぜんぶの へや。VR の home.js が つくる S.home.rooms)
const homeAll = () => S.home && S.home.rooms ? Object.values(S.home.rooms).flatMap(r => r.items || []) : [];
function checkAch() {
  for (const [id, icon, name, , ok] of ACH) if (!S.ach[id] && ok()) { S.ach[id] = today(); save(); toast(`🏅 じっせき「${name}」 ${icon}`); SE.play('star'); }
}
function achScreen() {
  const n = ACH.filter(a => S.ach[a[0]]).length;
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>じっせき</b><span class="pref">${n}/${ACH.length}</span></div>
    <div class="ach">${ACH.map(([id, icon, name, how]) => `<div class="arow ${S.ach[id] ? 'is-got' : ''}"><span class="ai">${S.ach[id] ? icon : '🔒'}</span><span><b>${esc(name)}</b><small>${esc(how)}${S.ach[id] ? `(${esc(S.ach[id])})` : ''}</small></span></div>`).join('')}</div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}

// ---------- 記録のクラウド保存(ひなはるコレクト・げんそラボと同じ方式: 自分で決めた「ID」で もどせる。パスワードなし)
// 場所は Firebase Realtime Database の sekaiSaves/<ID>(DigimonCard の firebase.rules.json にルール)
const FB = { key: 'AIzaSyBtHJIu3qhfg0g7gfG64euPs97xSBmLAq8', db: 'https://digimoncard-ia1c84-default-rtdb.firebaseio.com' };
let fbTok = null, fbExp = 0;
async function fbAuth() {
  if (fbTok && Date.now() < fbExp) return fbTok;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FB.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
  const j = await r.json(); if (!j.idToken) throw new Error('auth');
  fbTok = j.idToken; fbExp = Date.now() + 50 * 60 * 1000; return fbTok;
}
const CLOUD = (() => {
  const normId = v => String(v || '').normalize('NFKC').trim().toLowerCase();
  const idOk = id => /^[a-z0-9ぁ-んァ-ヶー_-]{2,12}$/.test(id);
  const u = async id => `${FB.db}/sekaiSaves/${encodeURIComponent(id)}.json?auth=${await fbAuth()}`;
  let DEV = null, timer = null, last = 0;
  try { DEV = localStorage.getItem('sekai-dev'); if (!DEV) { DEV = Math.random().toString(36).slice(2, 12); localStorage.setItem('sekai-dev', DEV); } } catch (e) { DEV = 'x' + Math.random().toString(36).slice(2, 12); }
  const keep = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 同上 */ } };
  const api = { normId, idOk };
  api.head = async id => { const r = await fetch(await u(id)); if (!r.ok) throw new Error('net'); const d = await r.json(); return d && d.data ? { at: d.at, dev: d.dev || null } : null; };
  api.load = async id => { const r = await fetch(await u(id)); if (!r.ok) throw new Error('net'); const d = await r.json(); return d && d.data ? JSON.parse(d.data) : null; };
  api.save = async force => {
    if (!S.id) return false;
    try {
      if (!force && S.cloudAt) {
        const h = await api.head(S.id);
        // ID が消された・ほかのスマホが あとから保存した → このスマホは その ID を はなれる
        if (!h || (h.dev !== DEV && h.at > S.cloudAt)) { const old = S.id; S.id = null; S.cloudAt = 0; keep(); toast(`ID「${old}」は ほかの スマホで つかわれたので、この スマホの 自動保存を とめたよ`, 4000); return false; }
      }
      const at = Date.now();
      const r = await fetch(await u(S.id), { method: 'PUT', body: JSON.stringify({ data: JSON.stringify(S), at, dev: DEV }) });
      if (!r.ok) return false;
      S.cloudAt = at; last = at; keep(); return true;
    } catch (e) { return false; }
  };
  // 記録が変わったら、少し まとめてから 保存(4秒後。前の 保存から 20秒は あける)
  api.queue = () => { if (!S.id || timer) return; timer = setTimeout(() => { timer = null; api.save(); }, Math.max(4000, 20000 - (Date.now() - last))); };
  api.adopt = (data, id) => { S = fillSave(data); S.id = id; S.cloudAt = 0; keep(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.id) api.save(); });
  return api;
})();

const sumOf = d => `生き物 ${Object.keys(d.got || {}).length}・国旗 ${Object.keys(d.flags || {}).length}・じっせき ${Object.keys(d.ach || {}).length}`;
const fmtAt = t => new Date(t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function keepScreen(note) {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>きろくの ほぞん</b></div>
    <div class="keep">
    <div class="kbox c">${S.id
      ? `<b>☁️ ID「<span data-nofuri>${esc(S.id)}</span>」で ほぞん中</b>
        <small>記録は、あそぶたびに 自動で ネットにも ほぞんされる。<br>アプリの データが 消えても、スマホを かえても、この ID で ログインすれば もどせる。</small>
        <small>${S.cloudAt ? 'さいごの ほぞん: ' + fmtAt(S.cloudAt) : 'まだ ネットに ほぞんできていない'}</small>
        <button class="btn main" id="now">☁️ いま ほぞんする</button>`
      : `<b>まだ この スマホの 中だけに ほぞんされている</b>
        <small>ID を きめると、ネットにも ほぞんされる。アプリの データが 消えても、スマホを かえても もどせるよ。</small>`}</div>
    <div class="kbox"><b>${S.id ? 'べつの ID で ほぞんする' : 'ID を きめて ほぞんする'}</b>
      <input class="txt" id="nid" maxlength="12" placeholder="すきな ID(2〜12文字)" autocomplete="off" autocapitalize="off">
      <small>ひらがな・カタカナ・英数字。パスワードは いらない。ほかの 人と 同じ ID は つかえない。</small>
      <button class="btn ${S.id ? '' : 'main'}" id="mkid">この ID で ほぞんする</button></div>
    <div class="kbox"><b>ID で ログイン(記録を よみこむ)</b>
      <input class="txt" id="lid" maxlength="12" placeholder="まえに きめた ID" autocomplete="off" autocapitalize="off">
      <button class="btn" id="login">ログイン</button>
      <small>ログインすると、この スマホの 今の 記録は その ID の 記録に 入れかわる。</small></div>
    <p class="kmsg c" id="kmsg">${note || ''}</p></div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
  const msg = t => { $('#kmsg').textContent = t; SE.play('ng'); };
  const now = $('#now'); if (now) now.onclick = async () => { now.disabled = true; const ok = await CLOUD.save(); keepScreen(ok ? '☁️ ほぞんした!' : S.id ? 'ほぞんできなかった(インターネットを たしかめてね)' : ''); };
  $('#mkid').onclick = async () => {
    const id = CLOUD.normId($('#nid').value);
    if (!CLOUD.idOk(id)) return msg('ID は 2〜12文字。ひらがな・カタカナ・英数字で きめてね');
    if (id === S.id) return msg('いま つかっている ID だよ');
    let used; try { used = await CLOUD.load(id); } catch (e) { return msg('インターネットに つながらない'); }
    if (used) {
      if (!await ask(`<b>ID「${esc(id)}」は もう つかわれている</b><p>${sumOf(used)}</p><p class="kn">自分の ID なら「ログイン」の 方を つかってね。<br>この 記録を 消して、今の 記録で 上書きする?</p>`, '上書きする')) return;
      if (!await ask(`<b>ほんとうに 上書きする?</b><p class="kn">ID「${esc(id)}」に 入っていた 記録(${sumOf(used)})は 消えて、もどせない。</p>`, '消して 上書きする')) return;
    }
    const before = S.id, bAt = S.cloudAt; S.id = id; S.cloudAt = 0;
    if (!await CLOUD.save(true)) { S.id = before; S.cloudAt = bAt; return msg('ほぞんできなかった。もういちど ためしてね'); }
    SE.play('perfect'); checkAch(); keepScreen(`☁️ ID「${id}」で ほぞんした!`);
  };
  $('#login').onclick = async () => {
    const id = CLOUD.normId($('#lid').value);
    if (!CLOUD.idOk(id)) return msg('ID は 2〜12文字。ひらがな・カタカナ・英数字だよ');
    if (id === S.id) return msg('いま つかっている ID だよ');
    let d; try { d = await CLOUD.load(id); } catch (e) { return msg('インターネットに つながらない'); }
    if (!d) return msg(`ID「${id}」の 記録は 見つからなかった`);
    if (!await ask(`<b>ID「${esc(id)}」で ログインする?</b><p>${sumOf(d)}</p><p class="kn">この スマホの 今の 記録(${sumOf(S)})は 入れかわるよ。${S.id ? '' : '<br>今の 記録を のこしたい 時は、先に ID を きめて ほぞんしてね。'}</p>`, 'ログインする')) return;
    CLOUD.adopt(d, id); await CLOUD.save(true); SE.play('perfect'); keepScreen('ログインした!');
  };
}

// ---------- 最新に こうしん(ひなはるコレクトと同じ しくみ)
// 1) この スマホに 保存して 読みなおし、同じか 確かめる 2) 控えを 作る 3) ネットを 確かめる 4) ID が あれば クラウドに 保存して 読みなおす
// ぜんぶ うまくいった 時だけ、ゲームの キャッシュと サービスワーカーを 消して 読みなおす。記録(localStorage)は 消さない
const UPD_BAK = 'sekai-update-backup', UPD_FLAG = 'sekai-relogin';
async function appUpdate(skipAsk) { // skipAsk: VRの 中で もう きいた 時
  if (!skipAsk && !await ask('<b>ゲームを 最新に こうしんする?</b><p class="kn">記録は そのまま のこるよ</p>', '🔄 こうしんする')) return;
  const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = '<div class="mbox"><b>🔄 こうしん中…</b><p class="kn" id="upMsg"></p></div>'; document.body.appendChild(d);
  const msg = t => { const e = d.querySelector('#upMsg'); if (e) e.textContent = t; };
  const fail = t => { d.remove(); SE.play('ng'); ask(`<b>こうしん できなかった</b><p>${t}</p><p class="kn">記録は そのままだよ。あとで もう一度 ためしてね</p>`, 'OK', ''); };
  msg('① この スマホに 保存して たしかめています');
  save();
  const snap = JSON.stringify(S);
  let local = null; try { local = localStorage.getItem(SAVE_KEY); } catch (e) { /* 下で止める */ }
  if (local !== snap) return fail('この スマホに 保存できなかった');
  msg('② 控えを 作っています');
  let bak = false;
  try { localStorage.setItem(UPD_BAK, snap); bak = localStorage.getItem(UPD_BAK) === snap; } catch (e) { bak = false; }
  msg('③ インターネットを たしかめています');
  try { const r = await fetch('index.html?u=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; } catch (e) { return fail('インターネットに つながっていない'); }
  let cloud = false;
  if (S.id) {
    msg(`④ ID「${S.id}」に 保存して たしかめています`);
    if (!await CLOUD.save(true) || !S.id) return fail('ID に 保存できなかった(ほかの スマホで つかわれているかも)');
    try { const c = await CLOUD.load(S.id); cloud = !!c && (c.t || 0) === (S.t || 0); } catch (e) { cloud = false; }
    if (!cloud) return fail('ID の 記録を たしかめられなかった');
  }
  if (!bak && !cloud) return fail('控えが 作れなかった(スマホの 空きが 少ないかも)。ID を きめてから ためしてね');
  msg('⑤ 最新の ゲームを 読みこみます');
  try { localStorage.setItem(UPD_FLAG, JSON.stringify({ id: S.id || '', t: S.t || 0 })); } catch (e) { /* なくても 記録は のこる */ }
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* 消せなくても 読みなおす */ }
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* 同じ */ }
  location.replace(location.pathname + '?u=' + Date.now() + (/vr\.html$/.test(location.pathname) ? '&go=1' : '')); // VRの 入口は go=1 が ないと スマホ版へ もどる
}
// 読みなおした 後: 前の 記録の まま 続いているか 確かめる。なければ 控え → ID の 順に もどす
function updateAfter() {
  let f = null; try { f = JSON.parse(localStorage.getItem(UPD_FLAG) || 'null'); } catch (e) { f = null; }
  if (!f) return;
  try { localStorage.removeItem(UPD_FLAG); } catch (e) { /* 次の 起動で また 確かめるだけ */ }
  history.replaceState(null, '', location.pathname);
  const done = () => { toast(`🔄 最新に なったよ${S.id ? `(ID「${S.id}」で ログイン中)` : ''}`, 3000); try { localStorage.removeItem(UPD_BAK); } catch (e) { /* のこっても よい */ } };
  if ((S.t || 0) >= f.t && (S.id || '') === f.id) { done(); return; }
  let b = null; try { b = JSON.parse(localStorage.getItem(UPD_BAK) || 'null'); } catch (e) { b = null; }
  const keep = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 同上 */ } };
  if (b && (b.t || 0) >= f.t) { S = fillSave(b); keep(); titleScreen(); done(); return; }
  if (f.id) CLOUD.load(f.id).then(c => { if (c) { CLOUD.adopt(c, f.id); titleScreen(); done(); } }).catch(() => toast('記録を もどせなかった。「ID で ログイン」を ためしてね', 4000));
}

// ---------- BGM(音声ファイル)。もと: 自作ゲーム\_BGM倉庫\bgm-player.js
// 使いかた: MUSIC.init({ dir: 'bgm/', scenes: { map: ['曲1', '曲2'], battle: [...] }, muted: () => SE.muted, scene: () => 今の場面の名前 })
// ・場面ごとに 順番を まぜて、ひと回りするまで 同じ曲を 出さない。曲が 終わったら 次の曲
// ・使う曲だけを その時に 読む。画面が かくれたら 止める。音なしの 設定に したがう
// ・iPhone は volume を 変えられないので、Web Audio の つまみを 通す(だめなら そのまま 鳴らす)
const MUSIC = (() => {
  const KEY = 'bgm-bag:' + (typeof location === 'undefined' ? '' : location.pathname);
  let C = null, el = null, scene = '', cur = '', f = 1, ft = 0, pend = 0, fails = 0, pre = null, touched = false;
  let ctx = null, gain = null, noRoute = false, watch = 0, retry = 0, bag = {};
  try { bag = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { bag = {}; }
  const fixed = (() => { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) > 0.01; } catch (e) { return false; } })();
  const level = () => (C ? C.vol : 0.56) * f;
  function lv() { if (!el) return; if (gain) gain.gain.value = level(); else if (!fixed) el.volume = Math.min(1, Math.max(0, level())); }
  function make() {
    el = new Audio(); el.preload = 'auto'; gain = null;
    const me = el;
    me.addEventListener('ended', () => { if (me === el) start(); });
    me.addEventListener('playing', () => { if (me === el) fails = 0; });
    // 読めない時(電波が ない など)は 少し 待って 次の曲。3回 だめなら 場面が 変わるまで 静かに
    me.addEventListener('error', () => { if (me !== el || !cur) return; if (++fails < 3) { clearTimeout(retry); retry = setTimeout(() => { if (me === el && el.error) start(); }, 3000); } });
    me.addEventListener('timeupdate', () => { if (me === el && !pre && scene && me.duration - me.currentTime < 15) { pre = new Audio(); pre.preload = 'auto'; pre.src = url(peek(scene)); } });
  }
  const url = n => C.dir + n + '.mp3';
  function fill(k) {
    const all = C.scenes[k]; let b = (bag[k] || []).filter(x => all.includes(x));
    if (!b.length) {
      b = all.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      const last = cur || bag._last; if (b.length > 1 && b[0] === last) b.push(b.shift()); // つづけて 同じ曲に しない
    }
    bag[k] = b; return b;
  }
  const peek = k => fill(k)[0];
  function next(k) { const n = fill(k).shift(); bag._last = n; try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) { /* 保存できなくても 鳴る */ } return n; }
  const okay = () => !!scene && touched && !document.hidden && !C.muted() && fails < 3;
  function play() {
    if (!el || !cur) return;
    if (!okay()) { if (!el.paused) el.pause(); return; }
    if (el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => { /* まだ さわっていない */ }); }
  }
  function start() { if (!scene) return; if (!el) make(); cur = next(scene); pre = null; el.src = url(cur); f = 0.05; lv(); play(); fade(1, 700); }
  function fade(to, ms, then) {
    clearInterval(ft); const from = f, t0 = performance.now();
    ft = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); f = from + (to - from) * p; lv(); if (p >= 1) { clearInterval(ft); if (then) then(); } }, 40);
  }
  function go(k) {
    if (!C || k === scene) return;
    if (k && !(C.scenes[k] && C.scenes[k].length)) k = Object.keys(C.scenes)[0];
    if (k === scene) return;
    const was = scene; scene = k; fails = 0; clearTimeout(pend);
    if (!k) return fade(0, 400, () => el && el.pause());
    if (!touched) return;
    if (!was || !el || el.paused) start(); else fade(0, 450, start);
  }
  // iPhone: さわった時に つまみを 通す。うまく いかない時は もとの 鳴らし方に もどす
  function route() {
    if (!fixed || noRoute) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) { noRoute = true; return; }
    try {
      if (!ctx) ctx = new A();
      const join = () => { if (gain || !el || ctx.state !== 'running') return; gain = ctx.createGain(); ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination); lv(); };
      if (ctx.state === 'running') return join();
      const p = ctx.resume(); if (p && p.then) p.then(join, () => { /* 下で 見る */ });
      clearTimeout(watch); watch = setTimeout(() => { if (gain && ctx.state !== 'running' && !document.hidden) { noRoute = true; const s = el.src, t = el.currentTime; el.pause(); make(); el.src = s; try { el.currentTime = t; } catch (e) { /* はじめから */ } play(); } }, 1500);
    } catch (e) { noRoute = true; }
  }
  function touch() {
    if (!C) return; const first = !touched; touched = true;
    if (first && scene) start(); else play();
    route();
  }
  function look() { if (C && C.scene) { let k; try { k = C.scene(); } catch (e) { return; } if (k !== undefined && k !== null) go(k); } }
  function init(c) {
    C = { dir: 'bgm/', vol: 0.56, muted: () => false, ...c };
    for (const t of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(t, touch, true);
    document.addEventListener('click', () => setTimeout(play, 0)); // 音あり・音なしを おした あと
    document.addEventListener('visibilitychange', play); window.addEventListener('pageshow', play); window.addEventListener('pagehide', () => el && el.pause());
    if (C.scene) { let w = 0; new MutationObserver(() => { if (!w) w = setTimeout(() => { w = 0; look(); play(); }, 60); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); look(); }
  }
  return { init, go, sync: () => { look(); play(); }, touch, now: () => ({ scene, cur, on: !!el && !el.paused, vol: el ? (gain ? gain.gain.value : el.volume) : 0, t: el ? el.currentTime : 0, touched, fixed, routed: !!gain }), get el() { return el; }, get scenes() { return C && C.scenes; } };
})();

// 曲と 場面。曲の 出どころは 自作ゲーム\_BGM倉庫\曲一覧.md(ほかの ゲームと 同じ曲は 使わない)
const MUSIC_CREDIT = '<div class="mcred" data-nofuri style="display:grid;gap:8px;text-align:left;font-size:12px;line-height:1.6;overflow-wrap:anywhere"><b>🎵 おんがく</b><small>PeriTune( https://peritune.com/ )CC BY 4.0: Beach2 / Resort3 / Sea_Breeze</small><small>甘茶の音楽工房( https://amachamusic.chagasi.com/ ): 夏休みの探検</small><small>"Tafi Maradi no voice", "Allada", "Chee Zee Jungle", "Naraina", "Ave Marimba", "Beachfront Celebration", "Cattails" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/</small><small>※ 長さ・音の大きさ・ファイルの形を ゲームに合わせて 変えています</small></div>';
MUSIC.init({
  dir: 'bgm/', muted: () => SE.muted,
  scenes: {'map': ['kevin_tafi_maradi_no_voice', 'peri_beach2', 'kevin_allada'], 'catch': ['kevin_chee_zee_jungle', 'kevin_naraina', 'kevin_ave_marimba'], 'fish': ['peri_resort3', 'kevin_beachfront_celebration'], 'bug': ['amacha_natsuyasuminotanken', 'kevin_cattails'], 'zukan': ['peri_sea_breeze']},
  scene: () => {
    const v = window.VR_SCENE; // VRの 中
    if (v) return v;
    const a = document.getElementById('app'), c = a ? a.className : '';
    return c.includes('is-game') ? (window.BGM_GAME || 'catch') : c.includes('is-zukan') ? 'zukan' : 'map';
  },
});

// ---------- 起動
titleScreen();
updateAfter();
