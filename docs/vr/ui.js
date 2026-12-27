// ---------- VR の 文字と パネル: キャンバスに ふりがな つきで 文字を かき、板(パネル)に はる。ボタンは コントローラーの 光線で おす
import * as THREE from '../lib/three.module.js?v=59ab22a409';

// ふりがな(furi.js の 辞書 window.FURI を つかう。画面版と 同じ 読み)
const D = window.FURI || {};
const byHead = {};
Object.keys(D).sort((a, b) => b.length - a.length).forEach(k => (byHead[k[0]] = byHead[k[0]] || []).push(k));
// 文を [文字, 読み] の ならびに する(読みが ない 文字は 読み null)
const GS = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null;
// 絵文字(🏳️ など 何文字かで 1つの 物)を こわさない ように 1つずつ 切る
const graphemes = t => GS ? [...GS.segment(t)].map(x => x.segment) : Array.from(t);
export function rubySegs(t) {
  const out = [];
  const gs = graphemes(t); let i = 0, gi = 0; // i: 文字の 位置、gi: graphemes の 番号
  const pos = []; { let q = 0; for (const g of gs) { pos.push(q); q += g.length; } }
  while (gi < gs.length) {
    i = pos[gi];
    const k = /[一-鿿々]/.test(t) ? (byHead[t[i]] || []).find(x => t.startsWith(x, i)) : null;
    if (!k) { out.push([gs[gi], null]); gi++; continue; }
    const end = i + k.length; while (gi < gs.length && pos[gi] < end) gi++;
    for (const seg of D[k]) {
      if (typeof seg === 'string') for (const ch of graphemes(seg)) out.push([ch, null]);
      else out.push([seg[0], seg[1]]);
    }
  }
  return out;
}
export const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Noto Sans JP",system-ui,sans-serif';
// ふりがな つきで 文字を かく。maxW を こえたら 空白で 改行。もどり値: 下の はしの y
export function text(ctx, str, x, y, { size = 32, color = '#1f3347', weight = 800, maxW = 1e9, align = 'left', lineH = 2.05, ruby = true } = {}) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  const f = `${weight} ${size}px ${FONT}`, rf = `700 ${Math.round(size * 0.46)}px ${FONT}`;
  ctx.font = f;
  // ことば(空白で 区切る)ごとに 幅を はかる
  const words = [];
  for (const w of String(str).split(/(\s+)/)) { if (!w) continue; const segs = rubySegs(w); const wd = segs.reduce((a, s) => a + ctx.measureText(s[0]).width, 0); words.push({ segs, w: wd, space: /^\s+$/.test(w) }); }
  const lines = [[]]; let lw = 0;
  for (const w of words) {
    if (w.space) { if (lines[lines.length - 1].length) { lines[lines.length - 1].push(w); lw += w.w; } continue; }
    if (lw + w.w > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; }
    if (w.w > maxW) { // 長すぎる ことばは 文字の 途中で 切る
      for (const s of w.segs) { const sw = ctx.measureText(s[0]).width; if (lw + sw > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push({ segs: [s], w: sw }); lw += sw; }
      continue;
    }
    lines[lines.length - 1].push(w); lw += w.w;
  }
  const lh = size * (ruby ? lineH : 1.35);
  let cy = y + (ruby ? size * 1.45 : size);
  for (const ln of lines) {
    while (ln.length && ln[ln.length - 1].space) ln.pop();
    const total = ln.reduce((a, w) => a + w.w, 0);
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    for (const w of ln) for (const [ch, rt] of w.segs) {
      ctx.font = f; ctx.fillStyle = color; ctx.textAlign = 'left';
      const cw = ctx.measureText(ch).width;
      ctx.fillText(ch, cx, cy);
      if (rt && ruby) { ctx.font = rf; ctx.textAlign = 'center'; ctx.fillText(rt, cx + cw / 2, cy - size * 1.02); }
      cx += cw;
    }
    cy += lh;
  }
  ctx.restore();
  return cy - lh + size * 0.45;
}
export function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// 画像の 読みこみ(同じ 物は 使いまわす)
const IMGS = {};
export function img(src) {
  if (!IMGS[src]) IMGS[src] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  return IMGS[src];
}
export function drawFit(ctx, im, x, y, w, h) {
  if (!im) return;
  const r = Math.min(w / im.width, h / im.height); const dw = im.width * r, dh = im.height * r;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// ===== パネル: 横 wm メートル × 縦 hm メートル の 板。px は 1メートルあたりの 点の 数
export class Panel {
  constructor(name, wm, hm, px = 900) {
    this.name = name; this.wm = wm; this.hm = hm;
    this.cv = document.createElement('canvas'); this.cv.width = Math.round(wm * px); this.cv.height = Math.round(hm * px);
    this.ctx = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: true }));
    this.mesh.userData.panel = this; this.mesh.name = 'panel:' + name;
    this.btns = []; this.hover = null; this.paint = null;
  }
  get W() { return this.cv.width; }
  get H() { return this.cv.height; }
  // paint(ctx, W, H, p) の 中で p.button(...) を よんで ボタンを つくる
  draw(paint) { if (paint) this.paint = paint; this.btns = []; const c = this.ctx; c.clearRect(0, 0, this.W, this.H); this.paint && this.paint(c, this.W, this.H, this); this.tex.needsUpdate = true; }
  bg(color = 'rgba(255,255,255,.94)', r = 40, border = '#9cc8ee') { const c = this.ctx; rrect(c, 4, 4, this.W - 8, this.H - 8, r); c.fillStyle = color; c.fill(); c.lineWidth = 8; c.strokeStyle = border; c.stroke(); }
  // ボタン: id, 場所, 文字。kind: main / off(おせない)/ 何もなし
  button(id, x, y, w, h, label, { kind = '', size = 40, sub = '' } = {}) {
    const c = this.ctx, on = this.hover === id;
    rrect(c, x, y, w, h, Math.min(30, h / 3));
    c.fillStyle = kind === 'off' ? '#e4e9ee' : kind === 'main' ? (on ? '#5fb3ff' : '#2f80d0') : (on ? '#fff3b0' : '#ffffff');
    c.fill(); c.lineWidth = on ? 10 : 6; c.strokeStyle = on ? '#ffb020' : kind === 'main' ? '#8cc4f5' : '#bcd6ee'; c.stroke();
    const col = kind === 'main' ? '#fff' : kind === 'off' ? '#9aa7b3' : '#1f3347';
    const lines = sub ? 2 : 1;
    const ty = y + h / 2 - (size * (lines === 2 ? 2.05 : 1.45)) / 2 - size * 0.62 - (sub ? size * 0.5 : 0);
    text(c, label, x + w / 2, ty, { size, color: col, align: 'center', maxW: w - 20 });
    if (sub) text(c, sub, x + w / 2, ty + size * 2.05, { size: size * 0.7, color: col, align: 'center', maxW: w - 20, weight: 700 });
    if (kind !== 'off') this.btns.push({ id, x, y, w, h });
  }
  // 光線が あたった 所(uv)の ボタン
  at(uv) { const x = uv.x * this.W, y = (1 - uv.y) * this.H; return this.btns.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null; }
  setHover(id) { if (this.hover !== id) { this.hover = id; this.draw(); } }
  // ボタンの 真ん中の 世界での 位置(テスト用)
  btnWorld(id) {
    const b = this.btns.find(q => q.id === id); if (!b) return null;
    const v = new THREE.Vector3(((b.x + b.w / 2) / this.W - 0.5) * this.wm, (0.5 - (b.y + b.h / 2) / this.H) * this.hm, 0.001);
    this.mesh.updateWorldMatrix(true, false); return v.applyMatrix4(this.mesh.matrixWorld);
  }
}
// 絵文字や 文字を かいた 板(いつも こちらを むく)
export function spriteOf(draw, wm, hm, px = 400) {
  const cv = document.createElement('canvas'); cv.width = Math.round(wm * px); cv.height = Math.round(hm * px);
  const ctx = cv.getContext('2d'); draw(ctx, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(wm, hm, 1); sp.userData.redraw = f => { ctx.clearRect(0, 0, cv.width, cv.height); f(ctx, cv.width, cv.height); tex.needsUpdate = true; };
  return sp;
}
export function emojiSprite(ch, m = 0.3) {
  return spriteOf((c, W, H) => { c.font = `${Math.round(H * 0.8)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, W / 2, H * 0.55); }, m, m, 256 / m);
}
// 生き物の 絵の 板(下の はしを 足もとに する)。flip で 左右 はんてん
export function creature(src, h) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.08, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  g.add(mesh); g.userData.mesh = mesh; g.userData.h = h; g.userData.ready = false;
  new THREE.TextureLoader().load(src, t => {
    t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true;
    const r = t.image.width / t.image.height;
    // 大きい 方の 辺を h に そろえる
    const w = r >= 1 ? h : h * r, hh = r >= 1 ? h / r : h;
    mesh.scale.set(w, hh, 1); mesh.position.y = hh / 2; g.userData.w = w; g.userData.hh = hh; g.userData.ready = true;
  });
  return g;
}
// 大きさの 文字(例「体長2m」「20〜40cm」)→ メートル(いちばん 大きい 数)
export function sizeM(t) {
  const re = /([\d.]+)(?:\s*[〜~]\s*([\d.]+))?\s*(mm|cm|m)(?![a-z])/g; let mx = 0, m;
  while ((m = re.exec(t || ''))) { const v = +(m[2] || m[1]); const u = m[3] === 'mm' ? 0.001 : m[3] === 'cm' ? 0.01 : 1; mx = Math.max(mx, v * u); }
  if (!mx) mx = /数m/.test(t) ? 3 : /数十cm/.test(t) ? 0.3 : 0.3;
  return mx;
}
