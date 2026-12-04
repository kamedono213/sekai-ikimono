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
