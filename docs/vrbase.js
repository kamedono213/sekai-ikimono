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
