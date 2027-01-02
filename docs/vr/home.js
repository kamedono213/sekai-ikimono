// ---------- おうちに かざる(パススルーの AR で 自分の 部屋に かざる)。ひなはるコレクトVR と せかいいきもの で 同じ ファイル
// ゲームごとの ちがいは window.HOMEAPI(生き物の 一覧・もっている 数・美術品・保存場所)だけ
// 水槽を おいて 魚・海の 生き物を 入れる / 生き物を 実物大で ゆかに かざる / 美術品を かべ(や 台)に かざる
// 置けるのは もっている 数まで(部屋・水槽を 合わせて。かたづけると もどる)。名前の ふだは 光を 当てた 時だけ(12/26 かずきさん「ずっと文字が出てるの不自然」)
// おいた 場所は きろくに 残す。部屋の 目じるし(アンカー)が つかえる 時は 次も 同じ 場所に 出る。ずれたら 「📍 あわせる」
import * as THREE from '../lib/three.module.js?v=4bb1e7f2f9';
import { Panel, text, creature, emojiSprite, spriteOf, img, drawFit, sizeM, rrect, FONT } from './ui.js?v=4bb1e7f2f9';

const T = THREE;
// 入れ物: 水槽(魚・海や川の 生き物)/ 飼育ケース(虫・小さな トカゲや カエル)/ 柵の 広場(どうぶつ)。stand = 台の 高さ
const BOX = {
  tank: { S: { w: 0.6, h: 0.36, d: 0.3, n: '60cm' }, M: { w: 1.2, h: 0.5, d: 0.45, n: '1m20cm' }, L: { w: 2.4, h: 0.9, d: 0.9, n: '2m40cm' }, stand: 0.55, dec: ['gravel', 'plant', 'coral', 'wood'] },
  case: { S: { w: 0.3, h: 0.22, d: 0.2, n: '30cm' }, M: { w: 0.6, h: 0.45, d: 0.35, n: '60cm' }, stand: 0.6, dec: ['soil', 'grass', 'branch', 'water'] },
  yard: { S: { w: 2, h: 0.55, d: 2, n: '2m' }, M: { w: 4, h: 0.7, d: 4, n: '4m' }, L: { w: 6, h: 0.8, d: 6, n: '6m' }, stand: 0, dec: ['soil', 'grass', 'branch', 'water'] },
};
const SHAPES = [['tank', 'S'], ['tank', 'M'], ['tank', 'L'], ['case', 'S'], ['case', 'M'], ['yard', 'S'], ['yard', 'M'], ['yard', 'L']];
const isBox = it => !!(it && BOX[it.k]);
const boxOf = it => BOX[it.k][it.s] || BOX[it.k].M || BOX[it.k].S;
const defDec = k => k === 'tank' ? ['gravel', 'plant'] : ['soil', 'grass'];
const fitMax = (k, z) => k === 'yard' ? Math.min(z.w * 0.6, 4) : k === 'tank' ? Math.min(z.w * 0.5, z.h) : Math.min(z.w * 0.6, z.h * 0.8); // これより 大きいと 入らない(「ちいさく」なら 入る)
const accepts = (k, sp) => k === 'tank' ? isWater(sp) : !isWater(sp);
// ===== じぶんの へや(VR の 仮想の 部屋)。3つまで。名前で なく 絵で えらぶ
export const ROOM_IDS = ['r1', 'r2', 'r3'];
const ROOM_SIZES = { S: [3, 3], M: [5, 4], L: [8, 6] }, ROOM_H = 2.7;
const WALLS = ['#f4f1ea', '#f6dfb8', '#cdebd8', '#cfe4f7', '#a87a52'];
const FLOORS = ['wood', 'tatami', 'tile', 'grass', 'carpet'];
const VIEWS = ['forest', 'sea', 'savanna', 'snow', 'night'];
const VIEW_SKY = { forest: '#bfe3ff', sea: '#1d6fa8', savanna: '#ffe2a0', snow: '#e8f2fb', night: '#0a1430' };
const VIEW_GROUND = { forest: '#5f9e48', sea: '#c9b98a', savanna: '#d2ad66', snow: '#f4f8fb', night: '#1b2a3a' };
const ROOM_DEF = { r1: { size: 'M', wall: 0, floor: 'wood', view: 'forest' }, r2: { size: 'M', wall: 3, floor: 'tile', view: 'sea' }, r3: { size: 'L', wall: 1, floor: 'grass', view: 'savanna' } };
export const roomCfg = (R, id) => (R.cfg = Object.assign({}, ROOM_DEF[id] || ROOM_DEF.r1, R.cfg || {}));
const seeded = n => { let x = n * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; };
export function paintFloor(c, kind, W, H) {
  const r = seeded(7);
  if (kind === 'wood') { const n = 8; for (let i = 0; i < n; i++) { c.fillStyle = ['#c8925a', '#bd8650', '#d29c62'][i % 3]; c.fillRect(0, i * H / n, W, H / n); c.fillStyle = 'rgba(80,50,20,.35)'; c.fillRect(0, i * H / n, W, Math.max(1, H / 160)); const sx = r() * W; c.fillRect(sx, i * H / n, Math.max(1, W / 200), H / n); } }
  else if (kind === 'tatami') { c.fillStyle = '#cdd49a'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(110,120,60,.25)'; c.lineWidth = Math.max(1, W / 256); for (let y = 0; y < H; y += Math.max(2, H / 64)) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.fillStyle = '#3d5a3a'; c.fillRect(0, 0, W, H * 0.04); c.fillRect(0, H * 0.5, W, H * 0.04); c.fillRect(W * 0.5, 0, W * 0.03, H); }
  else if (kind === 'tile') { c.fillStyle = '#eef2f4'; c.fillRect(0, 0, W, H); c.strokeStyle = '#b8c4cc'; c.lineWidth = Math.max(1, W / 128); const n = 4; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * W / n, 0); c.lineTo(i * W / n, H); c.moveTo(0, i * H / n); c.lineTo(W, i * H / n); c.stroke(); } }
  else if (kind === 'grass') { c.fillStyle = '#74b955'; c.fillRect(0, 0, W, H); c.lineWidth = Math.max(1, W / 200); for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H; c.strokeStyle = r() < 0.5 ? '#5ea043' : '#8fd06a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * W / 40, y - H / 30); c.stroke(); } }
  else { c.fillStyle = '#d98c8c'; c.fillRect(0, 0, W, H); for (let i = 0; i < 400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(120,40,40,.12)'; c.fillRect(r() * W, r() * H, W / 90, H / 90); } }
}
// 窓の 外の 景色(コードで かく)。地平線は 下から 24% あたり
export function paintView(c, v, W, H) {
  const r = seeded(VIEWS.indexOf(v) + 3), hz = H * 0.76;
  const sky = c.createLinearGradient(0, 0, 0, hz);
  const tri = (x, y, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x, y - h); c.lineTo(x + w / 2, y); c.fill(); };
  if (v === 'sea') {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5cc3f0'); g.addColorStop(0.6, '#1d6fa8'); g.addColorStop(1, '#0b3d6b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 9; i++) { const x = r() * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.04, 0); c.lineTo(x + W * 0.1, H); c.lineTo(x + W * 0.05, H); c.fill(); }
    c.fillStyle = '#c9b98a'; c.fillRect(0, hz + H * 0.08, W, H);
    c.lineWidth = W / 300; for (let i = 0; i < 40; i++) { const x = r() * W, h = H * (0.1 + r() * 0.25); c.strokeStyle = r() < 0.5 ? '#2f9a48' : '#4fbf5a'; c.beginPath(); c.moveTo(x, hz + H * 0.1); for (let k = 1; k <= 6; k++) c.lineTo(x + Math.sin(k * 1.3 + i) * W / 200, hz + H * 0.1 - h * k / 6); c.stroke(); }
    for (let i = 0; i < 26; i++) { const x = r() * W, y = H * (0.2 + r() * 0.5), s = W / (60 + r() * 60); c.fillStyle = ['#ff9a3c', '#ffd23c', '#ff6f91', '#9fe0ff', '#ffffff'][i % 5]; c.beginPath(); c.ellipse(x, y, s, s * 0.45, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + s * 0.9, y); c.lineTo(x + s * 1.5, y - s * 0.4); c.lineTo(x + s * 1.5, y + s * 0.4); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = W / 800; for (let i = 0; i < 50; i++) { c.beginPath(); c.arc(r() * W, r() * H * 0.8, W / (300 + r() * 300), 0, 7); c.stroke(); }
    return;
  }
  const sk = { forest: ['#8fd0ff', '#e8f7ff'], savanna: ['#ffc861', '#fff1c9'], snow: ['#b9d6f0', '#ffffff'], night: ['#050b20', '#1f3561'] }[v];
  sky.addColorStop(0, sk[0]); sky.addColorStop(1, sk[1]); c.fillStyle = sky; c.fillRect(0, 0, W, hz);
  c.fillStyle = VIEW_GROUND[v]; c.fillRect(0, hz, W, H - hz);
  if (v === 'forest') {
    c.fillStyle = '#7fb36a'; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += W / 16) c.lineTo(x, hz - H * (0.08 + 0.06 * Math.sin(x / W * 12))); c.lineTo(W, hz); c.fill();
    for (let i = 0; i < 70; i++) { const x = r() * W, h = H * (0.12 + r() * 0.2); tri(x, hz + H * 0.02 * r(), h * 0.5, h, ['#2f7a3a', '#3f8f45', '#24632f'][i % 3]); }
  } else if (v === 'savanna') {
    c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(W * 0.7, hz * 0.4, H * 0.07, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { const x = r() * W, h = H * (0.08 + r() * 0.08); c.fillStyle = '#5a3d22'; c.fillRect(x - W / 900, hz - h, W / 450, h); c.fillStyle = '#4f6b2a'; c.beginPath(); c.ellipse(x, hz - h, h * 0.9, h * 0.22, 0, 0, 7); c.fill(); }
    c.fillStyle = '#c99d55'; for (let i = 0; i < 30; i++) c.fillRect(r() * W, hz + r() * (H - hz), W / 60, H / 200);
  } else if (v === 'snow') {
    for (let i = 0; i < 9; i++) { const x = r() * W, h = H * (0.2 + r() * 0.25); tri(x, hz, h * 1.6, h, '#dfe9f3'); tri(x + h * 0.15, hz, h * 0.9, h * 0.75, '#c3d4e6'); tri(x, hz - h * 0.62, h * 0.6, h * 0.38, '#ffffff'); }
    for (let i = 0; i < 18; i++) { const x = r() * W, h = H * (0.06 + r() * 0.08); tri(x, hz + H * 0.01, h * 0.5, h, '#3a6b4f'); tri(x, hz + H * 0.01 - h * 0.5, h * 0.35, h * 0.45, '#ffffff'); }
    c.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { c.beginPath(); c.arc(r() * W, r() * H, W / 700, 0, 7); c.fill(); }
  } else if (v === 'night') {
    c.fillStyle = '#fff'; for (let i = 0; i < 300; i++) { c.globalAlpha = 0.4 + r() * 0.6; c.beginPath(); c.arc(r() * W, r() * hz * 0.95, W / (900 + r() * 1200), 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#fff6c9'; c.beginPath(); c.arc(W * 0.25, hz * 0.3, H * 0.06, 0, 7); c.fill(); c.fillStyle = sk[0]; c.beginPath(); c.arc(W * 0.25 + H * 0.025, hz * 0.3 - H * 0.01, H * 0.055, 0, 7); c.fill();
    c.fillStyle = '#0f1d33'; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += W / 20) c.lineTo(x, hz - H * (0.05 + 0.04 * Math.sin(x / W * 17))); c.lineTo(W, hz); c.fill();
    c.fillStyle = '#ffd86b'; for (let i = 0; i < 14; i++) c.fillRect(r() * W, hz - H * 0.03 * r(), W / 500, W / 500);
  }
}
const swatch = {}; // 小さい 見本(ふだ・入口の 絵)
function swatchOf(kind, key, W, H) { const k = kind + key + W; if (!swatch[k]) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; (kind === 'f' ? paintFloor : paintView)(cv.getContext('2d'), key, W, H); swatch[k] = cv; } return swatch[k]; }
// 部屋の 絵(入口で 3つの 部屋を えらぶ 時・ふだ)。n = 置いた 物の 数
export function drawRoomThumb(c, cfg, n, x, y, W, H) {
  c.save(); c.translate(x, y);
  const [rw, rd] = ROOM_SIZES[cfg.size] || ROOM_SIZES.M, k = 0.28 + 0.06 * (rw / 8);
  const bx = W * (0.5 - k), by = H * 0.12, bw = W * k * 2, bh = H * 0.5; // おくの かべ
  c.fillStyle = WALLS[cfg.wall] || WALLS[0]; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(bx, by); c.lineTo(bx, by + bh); c.lineTo(0, H); c.fill(); c.beginPath(); c.moveTo(W, 0); c.lineTo(bx + bw, by); c.lineTo(bx + bw, by + bh); c.lineTo(W, H); c.fill();
  c.save(); c.beginPath(); c.moveTo(bx, by + bh); c.lineTo(bx + bw, by + bh); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.clip(); c.drawImage(swatchOf('f', cfg.floor, 128, 128), 0, by + bh, W, H - by - bh); c.restore();
  const wx = bx + bw * 0.2, wy = by + bh * 0.2, ww = bw * 0.6, wh = bh * 0.5;
  c.drawImage(swatchOf('v', cfg.view, 256, 128), 0, 40, 256, 60, wx, wy, ww, wh); c.strokeStyle = '#fff'; c.lineWidth = Math.max(3, W / 60); c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
  const cols = ['#ff9a3c', '#5ab4ec', '#6cc04a', '#ff6f91', '#ffd23c'];
  for (let i = 0; i < Math.min(n, 12); i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.arc(W * (0.18 + (i % 6) * 0.13), H * (0.78 + Math.floor(i / 6) * 0.1), W * 0.035, 0, 7); c.fill(); }
  c.restore();
}
if (typeof window !== 'undefined') window.HOMEROOM = { ROOM_IDS, roomCfg, drawRoomThumb };
// ===== 家具(コードで つくる)
const FURN = {
  table: { w: 1.2, d: 0.7, h: 0.72, n: 'つくえ' }, sofa: { w: 1.8, d: 0.85, h: 0.8, n: 'ソファ' }, shelf: { w: 1, d: 0.35, h: 1.8, n: 'たな' }, bed: { w: 1, d: 2, h: 0.5, n: 'ベッド' },
  plant: { w: 0.45, d: 0.45, h: 1.3, n: 'かんようしょくぶつ' }, rug: { w: 2, d: 1.4, h: 0.01, n: 'ラグ' }, lamp: { w: 0.35, d: 0.35, h: 1.5, n: 'ライト' },
};
function drawFurn(c, id, x, y, s) {
  c.save(); c.translate(x, y); const B = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(s * a, s * b, s * w, s * h); };
  if (id === 'table') { B('#a8743f', 0.1, 0.35, 0.8, 0.1); B('#8a5a2b', 0.15, 0.45, 0.07, 0.4); B('#8a5a2b', 0.78, 0.45, 0.07, 0.4); }
  else if (id === 'sofa') { B('#5a8fd0', 0.1, 0.3, 0.8, 0.25); B('#7aa8e0', 0.1, 0.5, 0.8, 0.2); B('#4a7bb8', 0.05, 0.4, 0.12, 0.35); B('#4a7bb8', 0.83, 0.4, 0.12, 0.35); }
  else if (id === 'shelf') { B('#a8743f', 0.25, 0.05, 0.5, 0.9); for (let i = 0; i < 4; i++) { B('#f4e6cc', 0.3, 0.1 + i * 0.22, 0.4, 0.16); B(['#e25b5b', '#5ab4ec', '#6cc04a', '#ffd23c'][i], 0.33, 0.13 + i * 0.22, 0.08, 0.13); } }
  else if (id === 'bed') { B('#8a5a2b', 0.05, 0.55, 0.9, 0.25); B('#ffffff', 0.08, 0.45, 0.84, 0.15); B('#ff9aa8', 0.35, 0.42, 0.57, 0.18); B('#cfe4f7', 0.1, 0.38, 0.2, 0.1); }
  else if (id === 'plant') { B('#c0703a', 0.35, 0.65, 0.3, 0.25); c.fillStyle = '#3f9a4a'; for (const [a, b, r] of [[0.5, 0.35, 0.18], [0.35, 0.45, 0.13], [0.65, 0.45, 0.13], [0.5, 0.18, 0.12]]) { c.beginPath(); c.arc(s * a, s * b, s * r, 0, 7); c.fill(); } }
  else if (id === 'rug') { c.fillStyle = '#e8a24a'; c.beginPath(); c.ellipse(s * 0.5, s * 0.65, s * 0.42, s * 0.18, 0, 0, 7); c.fill(); c.strokeStyle = '#fff3d0'; c.lineWidth = s * 0.03; c.beginPath(); c.ellipse(s * 0.5, s * 0.65, s * 0.3, s * 0.11, 0, 0, 7); c.stroke(); }
  else if (id === 'lamp') { B('#555', 0.47, 0.3, 0.06, 0.55); B('#555', 0.35, 0.85, 0.3, 0.05); c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(s * 0.3, s * 0.35); c.lineTo(s * 0.7, s * 0.35); c.lineTo(s * 0.6, s * 0.1); c.lineTo(s * 0.4, s * 0.1); c.fill(); }
  c.restore();
}
// ---- 手の ふだに かく 絵(文字の かわり)
function drawShape(c, k, x, y, s) {
  c.save(); c.translate(x, y); c.lineWidth = Math.max(3, s * 0.04); c.lineJoin = 'round';
  if (k === 'tank') { c.fillStyle = '#7a5232'; c.fillRect(s * 0.1, s * 0.68, s * 0.8, s * 0.22); c.fillStyle = '#bfe6ff'; c.fillRect(s * 0.1, s * 0.22, s * 0.8, s * 0.46); c.fillStyle = '#5ab4ec'; c.fillRect(s * 0.1, s * 0.32, s * 0.8, s * 0.36); c.strokeStyle = '#2a4a66'; c.strokeRect(s * 0.1, s * 0.22, s * 0.8, s * 0.46); c.fillStyle = '#ff9a3c'; c.beginPath(); c.ellipse(s * 0.45, s * 0.5, s * 0.1, s * 0.05, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(s * 0.55, s * 0.5); c.lineTo(s * 0.63, s * 0.44); c.lineTo(s * 0.63, s * 0.56); c.fill(); }
  else if (k === 'case') { c.fillStyle = '#d9c7a3'; c.fillRect(s * 0.15, s * 0.3, s * 0.7, s * 0.5); c.fillStyle = '#8a6a45'; c.fillRect(s * 0.15, s * 0.66, s * 0.7, s * 0.14); c.strokeStyle = '#3d4a55'; c.strokeRect(s * 0.15, s * 0.3, s * 0.7, s * 0.5); c.fillStyle = '#3d4a55'; c.fillRect(s * 0.12, s * 0.24, s * 0.76, s * 0.08); c.strokeStyle = '#9aa7b2'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(s * (0.12 + i * 0.127), s * 0.24); c.lineTo(s * (0.12 + i * 0.127), s * 0.32); c.stroke(); } c.fillStyle = '#2a8a3a'; c.beginPath(); c.ellipse(s * 0.5, s * 0.6, s * 0.09, s * 0.05, 0, 0, 7); c.fill(); }
  else { c.fillStyle = '#9fd77a'; c.beginPath(); c.ellipse(s * 0.5, s * 0.72, s * 0.45, s * 0.16, 0, 0, 7); c.fill(); c.strokeStyle = '#8a5a2b'; c.lineWidth = Math.max(4, s * 0.05); for (let i = 0; i < 5; i++) { const px = s * (0.1 + i * 0.2); c.beginPath(); c.moveTo(px, s * 0.78); c.lineTo(px, s * 0.38); c.stroke(); } c.beginPath(); c.moveTo(s * 0.06, s * 0.48); c.lineTo(s * 0.94, s * 0.48); c.moveTo(s * 0.06, s * 0.64); c.lineTo(s * 0.94, s * 0.64); c.stroke(); }
  c.restore();
}
function drawDec(c, d, x, y, s) {
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineWidth = Math.max(4, s * 0.07);
  const blade = (col, n) => { c.strokeStyle = col; for (let i = 0; i < n; i++) { const bx = s * (0.25 + i * 0.5 / (n - 1)); c.beginPath(); c.moveTo(bx, s * 0.85); c.quadraticCurveTo(bx + s * 0.12 * (i % 2 ? 1 : -1), s * 0.5, bx + s * 0.05, s * (0.2 + (i % 2) * 0.12)); c.stroke(); } };
  if (d === 'gravel') { const cs = ['#9a9a9a', '#c9bfa8', '#7d7d7d', '#b5a98f']; for (let i = 0; i < 9; i++) { c.fillStyle = cs[i % 4]; c.beginPath(); c.arc(s * (0.2 + (i % 3) * 0.3), s * (0.45 + Math.floor(i / 3) * 0.18), s * 0.1, 0, 7); c.fill(); } }
  else if (d === 'plant') blade('#2f9a48', 4);
  else if (d === 'grass') blade('#6cc04a', 5);
  else if (d === 'coral') { c.strokeStyle = '#ff6f91'; c.beginPath(); c.moveTo(s * 0.5, s * 0.9); c.lineTo(s * 0.5, s * 0.5); c.lineTo(s * 0.3, s * 0.25); c.moveTo(s * 0.5, s * 0.55); c.lineTo(s * 0.72, s * 0.3); c.moveTo(s * 0.4, s * 0.38); c.lineTo(s * 0.28, s * 0.45); c.stroke(); c.fillStyle = '#ffb3c6'; for (const [a, b] of [[0.3, 0.25], [0.72, 0.3], [0.28, 0.45]]) { c.beginPath(); c.arc(s * a, s * b, s * 0.07, 0, 7); c.fill(); } }
  else if (d === 'wood') { c.strokeStyle = '#7a4f2a'; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(s * 0.15, s * 0.75); c.lineTo(s * 0.85, s * 0.45); c.stroke(); c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(s * 0.55, s * 0.58); c.lineTo(s * 0.62, s * 0.25); c.stroke(); }
  else if (d === 'soil') { c.fillStyle = '#8a6a45'; c.beginPath(); c.moveTo(s * 0.08, s * 0.85); c.quadraticCurveTo(s * 0.5, s * 0.25, s * 0.92, s * 0.85); c.fill(); c.fillStyle = '#6b4f30'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(s * (0.32 + i * 0.12), s * (0.68 - (i % 2) * 0.1), s * 0.03, 0, 7); c.fill(); } }
  else if (d === 'branch') { c.strokeStyle = '#7a4f2a'; c.beginPath(); c.moveTo(s * 0.12, s * 0.85); c.lineTo(s * 0.85, s * 0.2); c.moveTo(s * 0.45, s * 0.55); c.lineTo(s * 0.7, s * 0.62); c.moveTo(s * 0.62, s * 0.4); c.lineTo(s * 0.5, s * 0.18); c.stroke(); c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(s * 0.72, s * 0.62, s * 0.08, s * 0.05, 0.4, 0, 7); c.fill(); }
  else if (d === 'water') { c.fillStyle = '#5ab4ec'; c.beginPath(); c.ellipse(s * 0.5, s * 0.65, s * 0.4, s * 0.18, 0, 0, 7); c.fill(); c.strokeStyle = '#d8f1ff'; c.lineWidth = s * 0.04; c.beginPath(); c.ellipse(s * 0.45, s * 0.62, s * 0.18, s * 0.06, 0, 3.4, 6); c.stroke(); }
  else if (d === 'sea') { c.strokeStyle = '#1f78c8'; for (let r = 0; r < 3; r++) { c.beginPath(); for (let i = 0; i <= 8; i++) { const px = s * (0.1 + i * 0.1), py = s * (0.35 + r * 0.2) + Math.sin(i * 1.6) * s * 0.05; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } }
  else if (d === 'fresh') { c.fillStyle = '#3fb7a0'; c.beginPath(); c.moveTo(s * 0.5, s * 0.12); c.bezierCurveTo(s * 0.85, s * 0.55, s * 0.78, s * 0.88, s * 0.5, s * 0.88); c.bezierCurveTo(s * 0.22, s * 0.88, s * 0.15, s * 0.55, s * 0.5, s * 0.12); c.fill(); c.fillStyle = '#6fd36a'; c.beginPath(); c.ellipse(s * 0.66, s * 0.3, s * 0.13, s * 0.06, -0.6, 0, 7); c.fill(); }
  c.restore();
}
const BIG = 1.6; // 「ちいさく」に した 時の いちばん 大きい 辺(m)
const MAX_ITEMS = 40, MAX_FISH = 12; // Quest で 重く ならない 数(生き物は 板1まい・水槽は 10こほどの 形)
const isWater = sp => sp.g === 'sakana';
const lenTxt = m => m >= 1 ? (Math.round(m * 10) / 10) + 'm' : m >= 0.01 ? Math.round(m * 100) + 'cm' : Math.round(m * 1000) + 'mm';
const artM = a => a.cm ? [a.cm[0] / 100, a.cm[1] / 100] : (() => { const r = (a.w || 1) / (a.h || 1); return r >= 1 ? [0.6, 0.6 / r] : [0.6 * r, 0.6]; })();

// ===== きろく: { rooms: { ar: { items: [...] } } }。前の 形({ items } と 個体の 番号 u)は ここで なおす
export function homeState(API) {
  const H = API.home();
  if (!H.rooms) H.rooms = { ar: { items: Array.isArray(H.items) ? H.items : [] } };
  delete H.items;
  for (const r of Object.values(H.rooms)) for (const it of r.items) {
    if (it.u != null && !it.id) { const id = API.idOfU ? API.idOfU(it.u) : null; if (id) it.id = id; delete it.u; }
    if (it.f) it.f = it.f.map(v => typeof v === 'number' ? (API.idOfU ? API.idOfU(v) : null) : v).filter(Boolean);
  }
  return H;
}
// その しゅるいを 部屋・水槽に いくつ 置いているか(ぜんぶの 部屋)
export function usedOf(H, id) {
  let n = 0;
  for (const r of Object.values(H.rooms)) for (const it of r.items) { if (it.k === 'sp' && it.id === id) n++; if (it.f) for (const f of it.f) if (f === id) n++; }
  return n;
}

export function homeScene(app, arg = {}) {
  const API = window.HOMEAPI;
  const { root, hands } = app;
  const HS = homeState(API);
  const roomId = arg.room || 'ar';
  if (!HS.rooms[roomId]) HS.rooms[roomId] = { items: [] };
  const H = HS.rooms[roomId];
  const left = id => { const s = API.sp(id); return s ? s.n - usedOf(HS, id) : 0; };
  const vr = roomId !== 'ar'; // じぶんの へや(VR の 仮想の 部屋)
  if (vr) roomCfg(H, roomId);
  const session = app.session, ref = app.renderer.xr.getReferenceSpace();
  const ANCHOR_KEY = API.key + '-home-anchor'; // 部屋の 目じるしは この 端末だけの 物(クラウドに のせない)
  // ===== 部屋の 基準(base): ここから みた 位置で きろくする
  const base = new T.Group(); root.add(base);
  let anchor = null, anchorState = 'none'; // none / restoring / ok / lost
  const canPersist = !vr && !!(session.restorePersistentAnchor);
  const savedUuid = (() => { try { return localStorage.getItem(ANCHOR_KEY); } catch (e) { return null; } })();
  if (canPersist && savedUuid && H.items.length) {
    anchorState = 'restoring';
    session.restorePersistentAnchor(savedUuid).then(a => { anchor = a; anchorState = 'ok'; }).catch(() => { anchorState = 'lost'; app.toast('へやの 目じるしが 見つからなかった。「📍 あわせる」で ならべなおしてね'); });
  } else if (H.items.length && !vr) anchorState = 'lost';
  let wantAnchor = !vr && (!H.items.length || anchorState === 'lost'); // 次の コマで 今の base に 目じるしを つくる
  async function makeAnchor(frame) {
    wantAnchor = false;
    if (!frame.createAnchor) return;
    try {
      base.updateMatrixWorld();
      const p = new T.Vector3(), q = new T.Quaternion(); base.getWorldPosition(p); base.getWorldQuaternion(q);
      const a = await frame.createAnchor(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }), ref);
      anchor = a; anchorState = 'ok';
      if (a.requestPersistentHandle) {
        const old = (() => { try { return localStorage.getItem(ANCHOR_KEY); } catch (e) { return null; } })();
        const u = await a.requestPersistentHandle();
        try { localStorage.setItem(ANCHOR_KEY, u); } catch (e) { /* のこせなくても 今は うごく */ }
        if (old && old !== u && session.deletePersistentAnchor) session.deletePersistentAnchor(old).catch(() => {});
      }
    } catch (e) { /* 目じるしが つかえない ブラウザ: base は その まま(あわせるで なおせる) */ }
  }

  // ===== ゆか・かべを さがす(hit-test。だめなら 高さ0の ゆか)
  const hitSrc = new Map();
  const askHit = h => {
    if (!h.src || hitSrc.has(h.src) || !session.requestHitTestSource) return;
    hitSrc.set(h.src, null);
    session.requestHitTestSource({ space: h.src.targetRaySpace }).then(s => hitSrc.set(h.src, s)).catch(() => {});
  };
  const retM = new T.MeshBasicMaterial({ color: 0x5fd0ff, side: T.DoubleSide, transparent: true, opacity: 0.9, depthTest: false });
  const reticle = new T.Mesh(new T.RingGeometry(0.1, 0.14, 40), retM);
  reticle.renderOrder = 5; reticle.visible = false; root.add(reticle);
  const noMark = emojiSprite('🚫', 0.16); noMark.visible = false; noMark.renderOrder = 6; noMark.material.depthTest = false; root.add(noMark); // 置けない 時の しるし

  // ===== 物を つくる
  const objs = []; // { it, g, picks:[], lab, upd(dt,t) }
  const glassM = new T.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, side: T.DoubleSide, depthWrite: false });
  const waterM = new T.MeshBasicMaterial({ color: 0x3aa0e0, transparent: true, opacity: 0.12, depthWrite: false });
  const woodM = new T.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.8 });
  const sandM = new T.MeshStandardMaterial({ color: 0xe8d6a8, roughness: 1 });
  const stoneM = new T.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.6 });
  const frameM = new T.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.5, roughness: 0.4 });
  const freshM = new T.MeshBasicMaterial({ color: 0x4fb89a, transparent: true, opacity: 0.14, depthWrite: false });
  const shelfM = new T.MeshStandardMaterial({ color: 0xd8c3a0, roughness: 0.8 });
  const lidM = new T.MeshStandardMaterial({ color: 0x3d4a55, roughness: 0.6, transparent: true, opacity: 0.85 });
  const fenceM = new T.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.9 });
  const pickM = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const soilM = new T.MeshStandardMaterial({ color: 0x8a6a45, roughness: 1 });
  const grassM = new T.MeshStandardMaterial({ color: 0x6cc04a, roughness: 1, side: T.DoubleSide });
  const plantM = new T.MeshStandardMaterial({ color: 0x3f9a4a });
  const coralM = new T.MeshStandardMaterial({ color: 0xff6f91, roughness: 0.7 }), coral2M = new T.MeshStandardMaterial({ color: 0xffa24a, roughness: 0.7 });
  const logM = new T.MeshStandardMaterial({ color: 0x7a4f2a, roughness: 0.9 });
  const leafM = new T.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.9 });
  const pondM = new T.MeshBasicMaterial({ color: 0x5ab4ec, transparent: true, opacity: 0.8 });
  // 名前の ふだ: 小さく、光を 当てた 時だけ 出す
  const nameTag = (title, sub, col = '#ffe680') => { const s = spriteOf((c, W, Hh) => {
    c.fillStyle = 'rgba(31,51,71,.85)'; rrect(c, 4, 4, W - 8, Hh - 8, 40); c.fill();
    text(c, title, W / 2, -4, { size: 58, color: '#fff', align: 'center', maxW: W - 30 });
    text(c, sub, W / 2, 110, { size: 36, color: col, align: 'center', maxW: W - 30 });
  }, 0.34, 0.115, 1200); s.visible = false; s.renderOrder = 4; return s; };
  function build(it) {
    const g = new T.Group(); g.position.fromArray(it.p); g.rotation.y = it.r || 0; base.add(g);
    const o = { it, g, picks: [], upd: null, lab: null };
    if (isBox(it)) {
      const K = it.k, z = boxOf(it), SH = BOX[K].stand, dec = it.dec || defDec(K), has = d => dec.includes(d), sea = it.w !== 'fresh';
      const rnd = (i, k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233 + (it.p[0] || 0) * 3.1) * 43758.5453; return v - Math.floor(v); }; // おく たびに かわらない ばらつき
      if (SH) { const cab = new T.Mesh(new T.BoxGeometry(z.w + 0.04, SH, z.d + 0.04), K === 'tank' ? woodM : shelfM); cab.position.y = SH / 2; g.add(cab); o.picks.push(cab); }
      let fy = SH; // 中の ゆかの 高さ
      if (K === 'tank') {
        const glass = new T.Mesh(new T.BoxGeometry(z.w, z.h, z.d), glassM); glass.position.y = SH + z.h / 2; g.add(glass); o.picks.push(glass);
        const water = new T.Mesh(new T.BoxGeometry(z.w - 0.01, z.h * 0.88, z.d - 0.01), sea ? waterM : freshM); water.position.y = SH + z.h * 0.44; g.add(water);
        const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(z.w, z.h, z.d)), new T.LineBasicMaterial({ color: 0x222222 })); edge.position.copy(glass.position); g.add(edge);
      } else if (K === 'case') {
        const glass = new T.Mesh(new T.BoxGeometry(z.w, z.h, z.d), glassM); glass.position.y = SH + z.h / 2; g.add(glass); o.picks.push(glass);
        const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(z.w, z.h, z.d)), new T.LineBasicMaterial({ color: 0x3d4a55 })); edge.position.copy(glass.position); g.add(edge);
        const lid = new T.Mesh(new T.BoxGeometry(z.w + 0.01, 0.015, z.d + 0.01), lidM); lid.position.y = SH + z.h; g.add(lid);
      } else { // 柵の 広場: くい と よこぼう
        const ground = new T.Mesh(new T.PlaneGeometry(z.w, z.d), pickM); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.01; g.add(ground); o.picks.push(ground);
        const n = Math.max(2, Math.round(z.w / 1)), post = new T.CylinderGeometry(0.035, 0.04, z.h, 8);
        for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
          const t = -0.5 + i / n, [px, pz] = [[t * z.w, -z.d / 2], [z.w / 2, t * z.d], [-t * z.w, z.d / 2], [-z.w / 2, -t * z.d]][side];
          const m = new T.Mesh(post, fenceM); m.position.set(px, z.h / 2, pz); g.add(m);
        }
        for (const hy of [z.h * 0.45, z.h * 0.9]) for (const [w, d, px, pz] of [[z.w, 0.05, 0, -z.d / 2], [z.w, 0.05, 0, z.d / 2], [0.05, z.d, -z.w / 2, 0], [0.05, z.d, z.w / 2, 0]]) { const r = new T.Mesh(new T.BoxGeometry(w, 0.05, d), fenceM); r.position.set(px, hy, pz); g.add(r); }
        fy = 0;
      }
      // ---- 中の 景色
      const bw = K === 'yard' ? z.w : z.w - 0.01, bd = K === 'yard' ? z.d : z.d - 0.01, small1 = Math.min(z.w, z.h * 2);
      const flat = (mat, th) => { const m = K === 'yard' ? new T.Mesh(new T.PlaneGeometry(bw, bd), mat) : new T.Mesh(new T.BoxGeometry(bw, th, bd), mat); if (K === 'yard') { m.rotation.x = -Math.PI / 2; m.position.y = fy + 0.004 + th * 0.1; } else m.position.y = fy + th / 2; g.add(m); return th; };
      let top = fy;
      if (has('gravel')) top = fy + flat(sandM, 0.03);
      if (has('soil')) top = fy + flat(soilM, K === 'yard' ? 0.02 : Math.min(0.05, z.h * 0.18));
      if (has('grass') && K === 'yard' && !has('soil')) flat(grassM, 0.01);
      if (K === 'yard') top = 0.01;
      const plantH = K === 'yard' ? 0.25 : z.h * 0.5;
      if (has('plant') || has('grass')) { const nn = K === 'yard' ? 14 : 5; for (let i = 0; i < nn; i++) { const hh = plantH * (has('plant') ? 0.6 + rnd(i, 1) * 0.6 : 0.3 + rnd(i, 1) * 0.3); const w = new T.Mesh(new T.ConeGeometry(0.01 + small1 * 0.012, hh, 5), has('plant') ? plantM : grassM); w.position.set((rnd(i, 2) - 0.5) * bw * 0.9, top + hh / 2, (has('plant') ? -0.3 + rnd(i, 3) * 0.2 : rnd(i, 3) - 0.5) * bd * 0.85); g.add(w); } }
      if (has('coral')) for (let i = 0; i < 3; i++) { const cg = new T.Group(); const hh = z.h * (0.2 + rnd(i, 4) * 0.15); for (let j = 0; j < 4; j++) { const br = new T.Mesh(new T.CylinderGeometry(0.006 + z.w * 0.004, 0.01 + z.w * 0.006, hh, 6), j % 2 ? coralM : coral2M); br.position.y = hh / 2; br.rotation.z = (j - 1.5) * 0.4; br.rotation.x = (rnd(i, j) - 0.5) * 0.6; cg.add(br); } cg.position.set((0.15 + i * 0.25) * z.w - z.w * 0.1, top, (rnd(i, 5) - 0.5) * z.d * 0.4); g.add(cg); }
      if (has('wood')) { const lg = new T.Mesh(new T.CylinderGeometry(z.h * 0.04, z.h * 0.05, z.w * 0.55, 8), logM); lg.rotation.z = Math.PI / 2 - 0.35; lg.rotation.y = 0.4; lg.position.set(-z.w * 0.1, top + z.h * 0.12, z.d * 0.05); g.add(lg); }
      let perch = null; // とまる 場所
      if (has('branch')) {
        if (K === 'case') { const L = Math.hypot(z.w * 0.7, z.h * 0.6); const br = new T.Mesh(new T.CylinderGeometry(0.006 + z.w * 0.01, 0.01 + z.w * 0.014, L, 7), logM); br.position.set(0, top + z.h * 0.3, -z.d * 0.1); br.rotation.z = -Math.atan2(z.w * 0.7, z.h * 0.6); g.add(br); perch = new T.Vector3(z.w * 0.18, top + z.h * 0.45, -z.d * 0.1); }
        else { const th = Math.min(1.6, z.w * 0.35), tr = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, th, 8), logM); tr.position.set(-z.w * 0.3, th / 2, -z.d * 0.3); g.add(tr); const arm = new T.Mesh(new T.CylinderGeometry(0.025, 0.035, th * 0.6, 7), logM); arm.position.set(-z.w * 0.3 + th * 0.18, th * 0.8, -z.d * 0.3); arm.rotation.z = -1.1; g.add(arm); const lf = new T.Mesh(new T.SphereGeometry(th * 0.28, 10, 8), leafM); lf.position.set(-z.w * 0.3, th * 1.05, -z.d * 0.3); g.add(lf); perch = new T.Vector3(-z.w * 0.3 + th * 0.36, th * 0.88, -z.d * 0.3); }
      }
      let pond = null;
      if (has('water')) { const r = K === 'yard' ? z.w * 0.13 : z.w * 0.15; const pd = new T.Mesh(new T.CircleGeometry(r, 24), pondM); pd.rotation.x = -Math.PI / 2; pond = [z.w * 0.25, z.d * 0.18, r]; pd.position.set(pond[0], top + 0.006, pond[1]); g.add(pd); }
      // ---- 中の 生き物(入る 大きさに。「ちいさく」で 入れた 物は 入れ物に あわせて ちぢむ)
      const lim = fitMax(K, z);
      const list = (it.f || []).map(id => API.sp(id)).filter(Boolean);
      const mobs = list.map((sp, i) => {
        const real = sizeM(sp.size), fit = Math.max(0.01, Math.min(real, lim));
        const cr = creature(sp.img, fit); g.add(cr);
        cr.userData.mesh.userData.ii = i; o.picks.push(cr.userData.mesh);
        const lab = nameTag(sp.ja, `${fit < real ? '📏 ' : ''}${lenTxt(real)}${sp.sub ? '　' + sp.sub : ''}`, sp.col || '#ffe680'); lab.scale.multiplyScalar(Math.max(0.5, Math.min(1, z.w / 1.2))); g.add(lab);
        const hx = Math.max(0, z.w / 2 - fit / 2 - 0.03), hz = Math.max(0, z.d / 2 - Math.min(fit, z.d) * 0.3 - 0.03);
        const at = () => [(rnd(i, 7 + Math.random()) - 0.5) * 2 * hx, (rnd(i, 9 + Math.random()) - 0.5) * 2 * hz];
        const [x0, z0] = at();
        const per = perch && (K === 'case' ? i % 2 === 1 : (sp.g === 'tori' && fit < 0.6)) && fit < (K === 'case' ? z.h * 0.5 : 0.6);
        return { sp, cr, lab, fit, real, ph: i * 1.7, spd: K === 'tank' ? 0.25 + (i % 3) * 0.08 : Math.max(0.03, Math.min(0.6, fit * 0.5)), x: x0, z: z0, tx: x0, tz: z0, wait: rnd(i, 11) * 2, at, per, hop: sp.g === 'tori' };
      });
      o.fishInfo = mobs.map(m => ({ id: m.sp.id, fit: m.fit, real: m.real }));
      o.inner = mobs;
      o.upd = (dt, t, head) => {
        for (const m of mobs) {
          if (K === 'tank') {
            const a = t * m.spd + m.ph, rx = z.w / 2 - m.fit / 2 - 0.02, rz = z.d / 2 - 0.05;
            m.cr.position.set(Math.cos(a) * Math.max(0, rx), top + 0.02 + Math.max(0, z.h * 0.7 - m.fit) * (0.5 + 0.4 * Math.sin(a * 0.7 + m.ph)) * 0.9, Math.sin(a * 1.3) * Math.max(0, rz) * 0.6);
          } else if (m.per) { // えだに とまる(ときどき ぴょこっ)
            m.cr.position.set(perch.x + (m.ph % 1 - 0.5) * 0.04, perch.y + Math.max(0, Math.sin(t * 1.3 + m.ph)) * 0.01, perch.z + 0.02);
          } else { // あるく: めあてへ ゆっくり → すこし 止まる
            if (m.wait > 0) m.wait -= dt;
            else { const dx = m.tx - m.x, dz = m.tz - m.z, dd = Math.hypot(dx, dz), st = m.spd * dt; if (dd <= st) { m.x = m.tx; m.z = m.tz; m.wait = 1 + Math.random() * 3; [m.tx, m.tz] = m.at(); } else { m.x += dx / dd * st; m.z += dz / dd * st; } }
            const hopY = m.hop && m.wait <= 0 ? Math.abs(Math.sin(t * 8 + m.ph)) * Math.min(0.06, m.fit * 0.2) : 0;
            m.cr.position.set(m.x, top + hopY, m.z);
          }
          const wp = new T.Vector3(); m.cr.getWorldPosition(wp); m.cr.rotation.y = Math.atan2(head.x - wp.x, head.z - wp.z) - worldYaw(g);
          m.lab.position.set(m.cr.position.x, m.cr.position.y + (m.cr.userData.hh || m.fit) + 0.06, m.cr.position.z);
        }
      };
      const icon = K === 'tank' ? '🐟' : K === 'case' ? '🦗' : '🐾';
      o.lab = nameTag(`${icon} ${z.n}`, `${list.length}/${MAX_FISH}`, '#a8e4ff'); o.lab.position.y = (K === 'yard' ? z.h : SH + z.h) + 0.1; g.add(o.lab);
    } else if (it.k === 'sp') {
      const sp = API.sp(it.id); if (!sp) { base.remove(g); return null; }
      const real = sizeM(sp.size), shown = it.small ? Math.min(real, BIG) : real;
      const float = sp.g === 'sakana' ? Math.max(0.5, 1.3 - shown / 2) : sp.g === 'tori' && shown < 1.5 ? 0.9 : 0;
      const pedR = Math.max(0.15, Math.min(1.2, shown * 0.45));
      const ped = new T.Mesh(new T.CylinderGeometry(pedR, pedR * 1.08, 0.08, 32), stoneM); ped.position.y = 0.04; g.add(ped);
      const col = new T.Color(sp.col || '#9cc8ee');
      const ring = new T.Mesh(new T.CylinderGeometry(pedR + 0.01, pedR + 0.01, 0.02, 32), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 })); ring.position.y = 0.075; g.add(ring);
      const cr = creature(sp.img, shown); cr.position.y = 0.08 + float; g.add(cr);
      if (sp.k) { const k = emojiSprite('✨', Math.max(0.12, shown * 0.3)); k.position.set(shown * 0.4, 0.08 + float + shown * 0.8, 0); g.add(k); }
      o.lab = nameTag(sp.ja, `${it.small && shown < real ? '📏 ' : ''}${lenTxt(real)}${sp.sub ? '　' + sp.sub : ''}`, sp.col || '#ffe680');
      const ts = Math.max(1, Math.min(3, shown / 1.5)); o.lab.scale.multiplyScalar(ts); g.add(o.lab);
      o.picks.push(ped, cr.userData.mesh);
      o.upd = (dt, t, head) => {
        const wp = new T.Vector3(); g.getWorldPosition(wp); cr.rotation.y = Math.atan2(head.x - wp.x, head.z - wp.z) - worldYaw(g);
        if (float) cr.position.y = 0.08 + float + Math.sin(t * 2 + it.p[0]) * 0.03;
        o.lab.position.y = 0.08 + float + (cr.userData.hh || shown) + 0.08 * ts;
      };
    } else if (it.k === 'furn') {
      const F = FURN[it.id]; if (!F) { base.remove(g); return null; }
      const M = col => new T.MeshStandardMaterial({ color: col, roughness: 0.8 });
      const box = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); o.picks.push(b); return b; };
      const wd = M(0xa8743f), dk = M(0x8a5a2b);
      if (it.id === 'table') { box(F.w, 0.05, F.d, 0, F.h - 0.025, 0, wd); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.06, F.h - 0.05, 0.06, sx * (F.w / 2 - 0.06), (F.h - 0.05) / 2, sz * (F.d / 2 - 0.06), dk); }
      else if (it.id === 'sofa') { const bl = M(0x5a8fd0), bl2 = M(0x7aa8e0); box(F.w, 0.42, F.d, 0, 0.21, 0, bl); box(F.w - 0.2, 0.12, F.d - 0.25, 0, 0.48, 0.08, bl2); box(F.w, 0.45, 0.18, 0, 0.62, -F.d / 2 + 0.09, bl); for (const sx of [-1, 1]) box(0.16, 0.25, F.d, sx * (F.w / 2 - 0.08), 0.55, 0, bl); }
      else if (it.id === 'shelf') { box(F.w, F.h, 0.03, 0, F.h / 2, -F.d / 2 + 0.015, wd); for (const sx of [-1, 1]) box(0.03, F.h, F.d, sx * (F.w / 2 - 0.015), F.h / 2, 0, wd); for (let i = 0; i < 5; i++) box(F.w, 0.03, F.d, 0, 0.02 + i * (F.h - 0.04) / 4, 0, wd); const cs = [0xe25b5b, 0x5ab4ec, 0x6cc04a, 0xffd23c]; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) box(0.05, 0.25, 0.22, -F.w / 2 + 0.12 + j * 0.09, 0.17 + i * (F.h - 0.04) / 4, 0, M(cs[(i + j) % 4])); }
      else if (it.id === 'bed') { box(F.w, 0.3, F.d, 0, 0.15, 0, dk); box(F.w - 0.06, 0.18, F.d - 0.06, 0, 0.39, 0, M(0xffffff)); box(F.w - 0.04, 0.06, F.d * 0.6, 0, 0.5, F.d * 0.18, M(0xff9aa8)); box(F.w * 0.6, 0.1, 0.35, 0, 0.53, -F.d / 2 + 0.25, M(0xcfe4f7)); box(F.w, 0.7, 0.06, 0, 0.35, -F.d / 2, dk); }
      else if (it.id === 'plant') { const pot = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.35, 16), M(0xc0703a)); pot.position.y = 0.175; g.add(pot); o.picks.push(pot); const lm = M(0x3f9a4a); for (const [x, y, z, r] of [[0, 0.8, 0, 0.3], [-0.15, 0.6, 0.05, 0.2], [0.15, 0.65, -0.05, 0.2], [0, 1.08, 0, 0.18]]) { const b = new T.Mesh(new T.SphereGeometry(r, 12, 10), lm); b.position.set(x, y, z); g.add(b); o.picks.push(b); } }
      else if (it.id === 'rug') { const rg = new T.Mesh(new T.CylinderGeometry(1, 1, 0.012, 40), M(0xe8a24a)); rg.scale.set(F.w / 2, 1, F.d / 2); rg.position.y = 0.006; g.add(rg); o.picks.push(rg); const in2 = new T.Mesh(new T.CylinderGeometry(1, 1, 0.014, 40), M(0xfff3d0)); in2.scale.set(F.w * 0.36, 1, F.d * 0.36); in2.position.y = 0.007; g.add(in2); }
      else if (it.id === 'lamp') { box(0.3, 0.03, 0.3, 0, 0.015, 0, M(0x555555)); box(0.03, F.h - 0.25, 0.03, 0, (F.h - 0.25) / 2, 0, M(0x555555)); const sh = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 0.25, 20, 1, true), new T.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffd060, emissiveIntensity: 0.8, side: T.DoubleSide })); sh.position.y = F.h - 0.13; g.add(sh); o.picks.push(sh); }
      o.lab = nameTag(F.n, `${lenTxt(F.w)}×${lenTxt(F.d)}`, '#ffe9b0'); o.lab.position.y = F.h + 0.12; g.add(o.lab);
    } else if (it.k === 'art') {
      const a = API.art(it.id); if (!a) { base.remove(g); return null; }
      let [w, h] = artM(a); if (it.small) { const k = Math.min(1, BIG / Math.max(w, h)); w *= k; h *= k; }
      const fr = new T.Mesh(new T.BoxGeometry(w + 0.08, h + 0.08, 0.04), frameM);
      const mat = new T.MeshBasicMaterial({ color: 0xffffff });
      new T.TextureLoader().load(a.img, tx => { tx.colorSpace = T.SRGBColorSpace; mat.map = tx; mat.needsUpdate = true; });
      const pic = new T.Mesh(new T.PlaneGeometry(w, h), mat); pic.position.z = 0.022;
      const pg = new T.Group(); pg.add(fr); pg.add(pic); g.add(pg);
      if (it.wall) pg.position.set(0, 0, 0.03); // かべの 上(g は かべの 点・かべの 向き)
      else { // ゆかに 台を 立てて かざる
        const bottom = Math.max(0.35, 1.2 - h / 2); pg.position.y = bottom + h / 2;
        const leg = new T.Mesh(new T.BoxGeometry(0.06, bottom, 0.06), woodM); leg.position.set(0, bottom / 2, -0.06); g.add(leg);
        const foot = new T.Mesh(new T.BoxGeometry(Math.max(0.4, w * 0.6), 0.03, 0.4), woodM); foot.position.y = 0.015; g.add(foot);
      }
      const [rw, rh] = artM(a);
      o.lab = nameTag(a.name, `${a.cm ? '' : 'およそ '}${lenTxt(rw)}×${lenTxt(rh)}`, '#ffe9b0');
      o.lab.position.set(0, pg.position.y - h / 2 - 0.1, pg.position.z + 0.04); g.add(o.lab);
      o.picks.push(pic, fr);
    }
    for (const m of o.picks) m.userData.home = o;
    objs.push(o); return o;
  }
  const worldYaw = o => { const q = new T.Quaternion(); o.getWorldQuaternion(q); const e = new T.Euler().setFromQuaternion(q, 'YXZ'); return e.y; };
  // ===== じぶんの へや: ゆか・かべ(窓)・天井・窓の 外の 景色
  let room = null; // { g, hit:[], w, d }
  const texOf = (cv, rx, ry) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  function buildRoom() {
    if (room) base.remove(room.g);
    const cfg = H.cfg, [w, d] = ROOM_SIZES[cfg.size] || ROOM_SIZES.M, g = new T.Group(); base.add(g);
    const hit = [];
    const fcv = document.createElement('canvas'); fcv.width = fcv.height = 512; paintFloor(fcv.getContext('2d'), cfg.floor, 512, 512);
    const floor = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: texOf(fcv, w / 2, d / 2), roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; g.add(floor); hit.push(floor);
    const wm = new T.MeshStandardMaterial({ color: WALLS[cfg.wall] || WALLS[0], roughness: 0.95 }), frm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const piece = (len, h, cx, cy, along, at, rotY) => { if (len <= 0.01 || h <= 0.01) return; const m = new T.Mesh(new T.BoxGeometry(len, h, 0.1), wm); m.rotation.y = rotY; if (rotY) m.position.set(at, cy, cx); else m.position.set(cx, cy, at); g.add(m); hit.push(m); };
    // かべ 1まい(窓 あり/なし)。along = かべの 長さ、at = かべの 場所、rotY = 0(おく・てまえ)/ π/2(左右)
    const wall = (L, at, rotY, win) => {
      if (!win) { piece(L, ROOM_H, 0, ROOM_H / 2, L, at, rotY); return; }
      const ww = Math.min(2.4, L * 0.5), sill = 0.8, wh = 1.3;
      piece((L - ww) / 2, ROOM_H, -(L + ww) / 4, ROOM_H / 2, L, at, rotY); piece((L - ww) / 2, ROOM_H, (L + ww) / 4, ROOM_H / 2, L, at, rotY);
      piece(ww, sill, 0, sill / 2, L, at, rotY); piece(ww, ROOM_H - sill - wh, 0, sill + wh + (ROOM_H - sill - wh) / 2, L, at, rotY);
      const fr = (fw, fh, cx, cy) => { const m = new T.Mesh(new T.BoxGeometry(fw, fh, 0.14), frm); m.rotation.y = rotY; if (rotY) m.position.set(at, cy, cx); else m.position.set(cx, cy, at); g.add(m); };
      fr(ww + 0.1, 0.06, 0, sill); fr(ww + 0.1, 0.06, 0, sill + wh); fr(0.06, wh, -ww / 2, sill + wh / 2); fr(0.06, wh, ww / 2, sill + wh / 2); fr(0.04, wh, 0, sill + wh / 2);
    };
    wall(w, -d / 2, 0, true); wall(w, d / 2, 0, false); wall(d, -w / 2, Math.PI / 2, true); wall(d, w / 2, Math.PI / 2, false);
    const ceil = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: 0xf1efe8 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM_H; g.add(ceil);
    const lampC = new T.Mesh(new T.CircleGeometry(0.3, 24), new T.MeshBasicMaterial({ color: 0xfff6dc })); lampC.rotation.x = Math.PI / 2; lampC.position.y = ROOM_H - 0.01; g.add(lampC);
    // 窓の 外
    const R = Math.max(w, d) / 2 + 7, vcv = document.createElement('canvas'); vcv.width = 2048; vcv.height = 1024; paintView(vcv.getContext('2d'), cfg.view, 2048, 1024);
    const vt = texOf(vcv, 2, 1); vt.wrapT = T.ClampToEdgeWrapping;
    const out = new T.Mesh(new T.CylinderGeometry(R, R, 10, 48, 1, true), new T.MeshBasicMaterial({ map: vt, side: T.BackSide })); out.position.y = 4; g.add(out);
    const gr = new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshBasicMaterial({ color: VIEW_GROUND[cfg.view] })); gr.rotation.x = -Math.PI / 2; gr.position.y = -0.02; g.add(gr);
    const top = new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshBasicMaterial({ color: VIEW_SKY[cfg.view] })); top.rotation.x = Math.PI / 2; top.position.y = 9; g.add(top);
    app.scene.background = new T.Color(VIEW_SKY[cfg.view]);
    room = { g, hit, w, d };
  }
  if (vr) buildRoom();
  for (const it of H.items) build(it);
  const persist = () => { API.save(); };
  // ===== あるく(左スティック)・くるっと(右スティック)・ワープ(にぎる ボタン か 👣)。酔いにくい ように 動く 時は まわりを 暗く
  const vig = new T.Mesh(new T.RingGeometry(0.16, 0.7, 48), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  vig.position.z = -0.25; vig.renderOrder = 999; vig.visible = false; if (vr) app.camera.add(vig);
  const warpRing = new T.Mesh(new T.RingGeometry(0.18, 0.26, 32), new T.MeshBasicMaterial({ color: 0x2fd07a, transparent: true, opacity: 0.9, side: T.DoubleSide })); warpRing.rotation.x = -Math.PI / 2; warpRing.visible = false; root.add(warpRing);
  const UP = new T.Vector3(0, 1, 0);
  function placeHeadAt(lp) { const hp = app.headPos(), cw = base.localToWorld(lp.clone()); root.position.x += hp.x - cw.x; root.position.z += hp.z - cw.z; }
  function clampIn() { if (!room) return; const hl = base.worldToLocal(app.headPos()), m = 0.3; const cx = Math.max(-room.w / 2 + m, Math.min(room.w / 2 - m, hl.x)), cz = Math.max(-room.d / 2 + m, Math.min(room.d / 2 - m, hl.z)); if (cx !== hl.x || cz !== hl.z) placeHeadAt(new T.Vector3(cx, 0, cz)); }
  let started = false, walked = 0, turnLock = false;

  // ===== 手の ふだ(左手): モード・えらぶ・ちいさく・あわせる・おわる
  const spList = () => API.sps();
  const artList = () => API.arts();
  let mode = 'sp', spI = 0, artI = 0, small = false, msg = '', flashSmall = 0;
  let boxK = 'tank', boxS = 'M', boxW = 'sea'; const boxDec = { tank: defDec('tank'), case: defDec('case'), yard: defDec('yard') };
  if (arg.start) { const i = spList().findIndex(s => s.id === arg.start); if (i >= 0) spI = i; }
  let held = null; // うごかし中 { o, off }
  let align = null; // あわせる 中 { o }
  const cur = () => { const l = spList(); return l.length ? l[spI % l.length] : null; };
  const curArt = () => { const l = artList(); return l.length ? l[artI % l.length] : null; };
  let thumb = null, thumbKey = '';
  const wrist = app.addPanel(new Panel('home', 0.36, 0.3, 3000));
  wrist.mesh.position.set(0, 0.1, 0.02); wrist.mesh.rotation.x = -0.9;
  const MODES = [['sp', '🐾', '生き物'], ['box', '🏠', 'いれもの'], ...(vr ? [['furn', '🪑', 'かぐ']] : []), ...(API.arts().length || API.hasArt ? [['art', '🖼️', '美術品']] : []), ['move', '✋', 'うごかす'], ['del', '🧹', 'かたづけ'], ...(vr ? [['room', '🎨', 'へや'], ['walk', '👣', 'あるく']] : [])];
  let furnSel = 'sofa';
  function drawWrist() {
    const k = mode === 'sp' ? (cur() ? cur().img : '') : mode === 'art' && curArt() ? curArt().img : '';
    if (k !== thumbKey) { thumbKey = k; thumb = null; if (k) img(k).then(im => { if (thumbKey === k) { thumb = im; drawWrist(); } }); }
    wrist.draw((c, W, Hh, p) => {
      p.bg('rgba(255,255,255,.95)', 30, '#2f80d0');
      const mw = (W - 20) / MODES.length;
      MODES.forEach(([id, ic, lb], i) => p.button('m-' + id, 10 + i * mw, 10, mw - 8, 120, ic, { size: 38, sub: lb, kind: mode === id ? 'main' : '' }));
      const y0 = 150;
      if (mode === 'sp') {
        const sp = cur();
        if (!sp) text(c, 'まだ 生き物が いないよ。VRで つかまえよう', 20, y0, { size: 32, maxW: W - 40 });
        else {
          const real = sizeM(sp.size), n = left(sp.id);
          p.button('prev', 10, y0, 100, 300, '◀', { size: 50 }); p.button('next', W - 110, y0, 100, 300, '▶', { size: 50 });
          if (thumb) { c.save(); c.globalAlpha = n > 0 ? 1 : 0.3; drawFit(c, thumb, 120, y0, 220, 220); c.restore(); }
          text(c, sp.ja, 350, y0 - 10, { size: 40, maxW: W - 480 });
          text(c, `${sp.sub ? sp.sub + '　' : ''}${lenTxt(real)}`, 350, y0 + 70, { size: 28, color: sp.col || '#3d6a90', maxW: W - 480 });
          // のこりの 数: ●= まだ 置ける ○= 置いた
          const all = API.sp(sp.id).n, dots = Math.min(all, 10);
          for (let i = 0; i < dots; i++) { c.beginPath(); c.arc(366 + i * 46, y0 + 190, 17, 0, Math.PI * 2); if (i < Math.min(n, 10)) { c.fillStyle = '#2f80d0'; c.fill(); } else { c.lineWidth = 5; c.strokeStyle = '#9fb3c6'; c.stroke(); } }
          text(c, `${n}/${all}`, 366 + dots * 46, y0 + 160, { size: 30, color: n > 0 ? '#2f80d0' : '#c0392b', ruby: false });
          // 入れる 入れ物の 絵(入る 大きさの 物だけ)
          const fits = ['tank', 'case', 'yard'].filter(k => accepts(k, sp) && Object.keys(BOX[k]).filter(z => /^[SML]$/.test(z)).some(z => real <= fitMax(k, BOX[k][z])));
          fits.forEach((k, i) => drawShape(c, k, 360 + i * 110, y0 + 230, 96));
        }
      } else if (mode === 'art') {
        const a = curArt();
        if (!a) text(c, 'まだ 美術品が ないよ。VRで ほりだそう', 20, y0, { size: 32, maxW: W - 40 });
        else {
          const placed = H.items.some(it => it.k === 'art' && it.id === a.id) || Object.values(HS.rooms).some(r => r.items.some(it => it.k === 'art' && it.id === a.id));
          p.button('prev', 10, y0, 100, 300, '◀', { size: 50 }); p.button('next', W - 110, y0, 100, 300, '▶', { size: 50 });
          if (thumb) { c.save(); c.globalAlpha = placed ? 0.3 : 1; drawFit(c, thumb, 120, y0, 220, 220); c.restore(); }
          text(c, a.name, 350, y0 - 10, { size: 36, maxW: W - 480 });
          text(c, `${a.sub || ''}　${lenTxt(artM(a)[0])}×${lenTxt(artM(a)[1])}`, 350, y0 + 70, { size: 26, color: '#7a5a3a', maxW: W - 480 });
          text(c, placed ? '✅ かざってある' : '', 350, y0 + 150, { size: 28, color: '#2a9d4b' });
        }
      } else if (mode === 'box') {
        // ① 形と 大きさ(絵)→ ② 中の 景色(絵)→ ③ 🐾 で 生き物を 入れる
        const bw = (W - 20) / SHAPES.length;
        SHAPES.forEach(([k, sz], i) => { const on = boxK === k && boxS === sz, x = 10 + i * bw; p.button(`b-${k}-${sz}`, x, y0, bw - 8, 150, '', { kind: on ? 'main' : '' }); const sc = { S: 0.62, M: 0.8, L: 0.98 }[sz] * Math.min(bw - 16, 120); drawShape(c, k, x + (bw - 8 - sc) / 2, y0 + 8 + (110 - sc), sc); text(c, BOX[k][sz].n, x + (bw - 8) / 2, y0 + 112, { size: 22, align: 'center', color: on ? '#fff' : '#3d6a90', ruby: false }); });
        const opts = [...(boxK === 'tank' ? ['sea', 'fresh'] : []), ...BOX[boxK].dec], ow = Math.min(150, (W - 20) / opts.length);
        opts.forEach((d, i) => { const on = d === 'sea' || d === 'fresh' ? boxW === d : boxDec[boxK].includes(d), x = 10 + i * ow + (i >= 2 && boxK === 'tank' ? 20 : 0); p.button('d-' + d, x, y0 + 170, ow - 10, 140, '', { kind: on ? 'main' : '' }); c.save(); c.globalAlpha = on ? 1 : 0.45; drawDec(c, d, x + (ow - 10 - 110) / 2, y0 + 185, 110); c.restore(); });
        // できあがりの 見本
        const px = 40, py = y0 + 340, ps = 230; drawShape(c, boxK, px, py, ps);
        boxDec[boxK].forEach((d, i) => drawDec(c, d, px + ps + 20 + i * 110, py + 70, 100));
        text(c, '→ 🐾', W - 190, py + 90, { size: 54, color: '#2f80d0', ruby: false });
      } else if (mode === 'furn') {
        const ids = Object.keys(FURN), fw = (W - 20) / ids.length;
        ids.forEach((id, i) => { const x = 10 + i * fw; p.button('f-' + id, x, y0, fw - 8, 160, '', { kind: furnSel === id ? 'main' : '' }); drawFurn(c, id, x + (fw - 8 - 120) / 2, y0 + 20, 120); });
        drawFurn(c, furnSel, 60, y0 + 220, 260); text(c, `${lenTxt(FURN[furnSel].w)}×${lenTxt(FURN[furnSel].d)}`, 360, y0 + 300, { size: 36, color: '#7a5a3a', ruby: false });
      } else if (mode === 'room') {
        const cfg = H.cfg;
        ['S', 'M', 'L'].forEach((z, i) => { const x = 10 + i * 140, on = cfg.size === z; p.button('rs-' + z, x, y0, 130, 130, '', { kind: on ? 'main' : '' }); const [rw, rd] = ROOM_SIZES[z], k = 10, cy = y0 + 52; c.fillStyle = on ? '#fff' : '#e8d9bd'; c.fillRect(x + 65 - rw * k / 2, cy - rd * k / 2, rw * k, rd * k); c.strokeStyle = '#7a5a3a'; c.lineWidth = 4; c.strokeRect(x + 65 - rw * k / 2, cy - rd * k / 2, rw * k, rd * k); c.fillStyle = '#e25b5b'; c.beginPath(); c.arc(x + 65, cy, 6, 0, 7); c.fill(); text(c, `${rw}×${rd}m`, x + 65, y0 + 92, { size: 22, align: 'center', color: on ? '#fff' : '#3d6a90', ruby: false }); });
        WALLS.forEach((col, i) => { const x = 440 + i * 126, on = cfg.wall === i; p.button('rw-' + i, x, y0, 116, 130, '', { kind: on ? 'main' : '' }); c.fillStyle = col; c.fillRect(x + 18, y0 + 18, 80, 94); c.strokeStyle = '#7a8a99'; c.lineWidth = 3; c.strokeRect(x + 18, y0 + 18, 80, 94); });
        const fw = (W - 20) / FLOORS.length;
        FLOORS.forEach((f, i) => { const x = 10 + i * fw, on = cfg.floor === f; p.button('rf-' + f, x, y0 + 145, fw - 10, 130, '', { kind: on ? 'main' : '' }); c.drawImage(swatchOf('f', f, 128, 128), x + 16, y0 + 161, fw - 42, 98); });
        VIEWS.forEach((v, i) => { const x = 10 + i * fw, on = cfg.view === v; p.button('rv-' + v, x, y0 + 290, fw - 10, 160, '', { kind: on ? 'main' : '' }); c.drawImage(swatchOf('v', v, 256, 128), 0, 20, 256, 100, x + 14, y0 + 304, fw - 38, 132); });
      } else if (mode === 'walk') {
        text(c, '🕹️ 👣', 40, y0 + 20, { size: 90, ruby: false }); text(c, '✊ → 🟢 → 👣', 40, y0 + 230, { size: 60, ruby: false });
      } else if (mode === 'move') text(c, held ? '✋ → 📍' : '✋', 20, y0, { size: 60 });
      else if (mode === 'del') text(c, '🧹', 20, y0, { size: 60 });
      if (align) text(c, '📍 1つを 本当の 場所へ → ✅', 20, y0 + 10, { size: 34, color: '#c0392b', maxW: W - 40 });
      const by = Hh - 140;
      if (mode === 'sp' || mode === 'art') p.button('small', 10, by, 300, 120, small ? '📏 ちいさく' : '📏 実物大', { size: 30, kind: small ? '' : flashSmall > 0 && Math.floor(flashSmall * 4) % 2 ? '' : 'main' });
      if (!vr) p.button('align', 320, by, 300, 120, align ? '✅ できた' : '📍 あわせる', { size: 30, kind: align ? 'main' : '' });
      p.button('exit', W - 310, by, 300, 120, '🚪 おわる', { size: 30 });
      if (msg) text(c, msg, 20, by - 60, { size: 26, color: '#c0392b', maxW: W - 40 });
    });
  }
  const say = m => { msg = m; drawWrist(); clearTimeout(say.t); say.t = setTimeout(() => { msg = ''; drawWrist(); }, 3000); };
  drawWrist();
  wrist.onPress = id => {
    if (id.startsWith('m-')) { mode = id.slice(2); held = null; drawWrist(); return; }
    if (id.startsWith('f-')) { furnSel = id.slice(2); drawWrist(); return; }
    if (id.startsWith('rs-') || id.startsWith('rw-') || id.startsWith('rf-') || id.startsWith('rv-')) {
      const v = id.slice(3), k = { 'rs-': 'size', 'rw-': 'wall', 'rf-': 'floor', 'rv-': 'view' }[id.slice(0, 3)];
      H.cfg[k] = k === 'wall' ? +v : v; buildRoom(); clampIn(); persist(); app.sfx('star'); drawWrist(); return;
    }
    if (id.startsWith('b-')) { const [, k, sz] = id.split('-'); boxK = k; boxS = sz; drawWrist(); return; }
    if (id.startsWith('d-')) { const d = id.slice(2); if (d === 'sea' || d === 'fresh') boxW = d; else { const l = boxDec[boxK], i = l.indexOf(d); if (i >= 0) l.splice(i, 1); else l.push(d); } drawWrist(); return; }
    const n = mode === 'sp' ? spList().length : artList().length;
    if (id === 'prev' && n) { if (mode === 'sp') spI = (spI - 1 + n) % n; else artI = (artI - 1 + n) % n; drawWrist(); }
    if (id === 'next' && n) { if (mode === 'sp') spI = (spI + 1) % n; else artI = (artI + 1) % n; drawWrist(); }
    if (id === 'small') { small = !small; drawWrist(); }
    if (id === 'align') { if (align) { align = null; anchor = null; anchorState = 'none'; wantAnchor = true; persist(); app.sfx('ok'); } else if (objs.length) { align = { o: null }; } else say('まだ 何も おいてないよ'); drawWrist(); }
    if (id === 'exit') app.confirm('おわりますか？', 'おわる', () => app.endSession());
  };

  // ===== おく・うごかす・かたづける
  const toLocal = (pt, yaw) => { const lp = base.worldToLocal(pt.clone()); return { p: lp.toArray().map(v => +v.toFixed(3)), r: +(yaw - worldYaw(base)).toFixed(3) }; };
  function faceYaw(pt) { const hp = app.headPos(); return Math.atan2(hp.x - pt.x, hp.z - pt.z); }
  const nope = h => { app.sfx('ng'); app.buzz(h, 0.6, 120); noT = 0.8; };
  let noT = 0, quiet = null, quietF = 0; // quiet: 置いた ばかりの 物(光が 一度 はなれるまで ふだを 出さない)
  function add(it, h) {
    if (H.items.length >= MAX_ITEMS) { nope(h); say(`🈵 ${MAX_ITEMS}`); return null; }
    H.items.push(it); const o = build(it); quiet = o; quietF = 3; if (wantAnchor === false && !anchor) wantAnchor = true; persist(); if (API.placed) API.placed(); app.sfx('star'); drawWrist(); return o;
  }
  function rebuildOne(obj) { const k = objs.indexOf(obj); base.remove(obj.g); objs.splice(k, 1); const nb = build(obj.it); if (nb) { objs.pop(); objs.splice(k, 0, nb); } return nb; }
  const offOf = (o, pt) => { if (!pt) return new T.Vector3(); const w = new T.Vector3(); o.g.getWorldPosition(w); const d = w.sub(pt); d.y = 0; return d; }; // つかんだ 所との ずれ(つかんだ しゅんかんに とばない ように)
  function act(h, hit) {
    const { pt, nrm, obj, ii } = hit;
    if (align) {
      if (!align.o) { if (obj) { align.o = obj; align.off = offOf(obj, pt); app.sfx('select'); } return; }
      return; // うごかしは update で
    }
    if (mode === 'move') { if (held) { held = null; persist(); app.sfx('ok'); } else if (obj) { held = { o: obj, off: offOf(obj, pt) }; app.sfx('select'); } drawWrist(); return; }
    if (mode === 'del' && obj && ii != null && obj.inner) { obj.it.f.splice(ii, 1); quiet = rebuildOne(obj); quietF = 3; persist(); app.sfx('land'); drawWrist(); return; } // 入れ物から 1ぴき 出す
    if (mode === 'del') { if (obj) { H.items.splice(H.items.indexOf(obj.it), 1); base.remove(obj.g); objs.splice(objs.indexOf(obj), 1); persist(); app.sfx('land'); drawWrist(); } return; }
    if (mode === 'walk') { if (pt && (!nrm || nrm.y > 0.6)) { placeHeadAt(base.worldToLocal(pt.clone())); clampIn(); walked += 1; app.sfx('ok'); } return; }
    if (mode === 'furn') { if (!pt || (nrm && Math.abs(nrm.y) < 0.6)) { nope(h); return; } add({ k: 'furn', id: furnSel, ...toLocal(pt, faceYaw(pt)) }, h); return; }
    if (mode === 'box') {
      if (obj && obj.it.k === boxK) { obj.it.dec = boxDec[boxK].slice(); if (boxK === 'tank') obj.it.w = boxW; quiet = rebuildOne(obj); quietF = 3; persist(); app.sfx('star'); return; } // 同じ 入れ物に 当てると 景色を かえる
      if (!pt || (nrm && Math.abs(nrm.y) < 0.6)) { nope(h); return; }
      const it = { k: boxK, s: boxS, dec: boxDec[boxK].slice(), f: [], ...toLocal(pt, faceYaw(pt)) }; if (boxK === 'tank') it.w = boxW; add(it, h); return;
    }
    if (mode === 'sp') {
      const sp = cur(); if (!sp) return;
      if (left(sp.id) <= 0) { nope(h); return; } // もっている 数を ぜんぶ 置いた
      if (obj && isBox(obj.it)) {
        if (!accepts(obj.it.k, sp)) { nope(h); return; }
        if (sizeM(sp.size) > fitMax(obj.it.k, boxOf(obj.it)) && !small) { nope(h); flashSmall = 1.6; return; } // 大きすぎる →「📏 ちいさく」が ひかる
        const f = obj.it.f = obj.it.f || [];
        if (f.length >= MAX_FISH) { nope(h); return; }
        f.push(sp.id); quiet = rebuildOne(obj); quietF = 3; persist(); if (API.placed) API.placed(); app.sfx('star'); drawWrist(); return;
      }
      if (!pt || (nrm && Math.abs(nrm.y) < 0.6)) { nope(h); return; }
      const o = add({ k: 'sp', id: sp.id, small: small ? 1 : 0, ...toLocal(pt, faceYaw(pt)) }, h);
      if (o && sizeM(sp.size) < 0.03) app.toast('🔍 しゃがんで 近くで 見てね');
      return;
    }
    if (mode === 'art') {
      const a = curArt(); if (!a || !pt) return;
      if (Object.values(HS.rooms).some(r => r.items.some(it => it.k === 'art' && it.id === a.id))) { nope(h); return; } // 美術品は 1つずつ
      const wall = nrm && Math.abs(nrm.y) < 0.5;
      const yaw = wall ? Math.atan2(nrm.x, nrm.z) : faceYaw(pt);
      add({ k: 'art', id: a.id, wall: wall ? 1 : 0, small: small ? 1 : 0, ...toLocal(pt, yaw) }, h);
    }
  }
  // いま 置けるか(ねらいの 色を かえる)
  function canPlace(a) {
    if (align || mode === 'move' || mode === 'del') return true;
    if (mode === 'sp') { const sp = cur(); if (!sp || left(sp.id) <= 0) return false; if (a.obj && isBox(a.obj.it)) return accepts(a.obj.it.k, sp) && (small || sizeM(sp.size) <= fitMax(a.obj.it.k, boxOf(a.obj.it))) && (a.obj.it.f || []).length < MAX_FISH; return H.items.length < MAX_ITEMS && !!a.pt && !(a.nrm && Math.abs(a.nrm.y) < 0.6); }
    if (mode === 'walk' || mode === 'room') return true;
    if (mode === 'furn') return H.items.length < MAX_ITEMS && !!a.pt && !(a.nrm && Math.abs(a.nrm.y) < 0.6);
    if (mode === 'box') return (a.obj && a.obj.it.k === boxK) || (H.items.length < MAX_ITEMS && !!a.pt && !(a.nrm && Math.abs(a.nrm.y) < 0.6));
    if (mode === 'art') { const x = curArt(); return !!x && H.items.length < MAX_ITEMS && !Object.values(HS.rooms).some(r => r.items.some(it => it.k === 'art' && it.id === x.id)); }
    return H.items.length < MAX_ITEMS;
  }

  // ===== まいコマ
  let snap = false;
  const update = (dt, now, frame) => {
    const lh = hands[0];
    if (wrist.mesh.parent !== lh.grip) lh.grip.add(wrist.mesh);
    wrist.mesh.visible = lh.connected;
    // 目じるし
    if (anchor && frame) { const pose = frame.getPose(anchor.anchorSpace, ref); if (pose && !align) { const M = new T.Matrix4().fromArray(pose.transform.matrix); M.decompose(base.position, base.quaternion, base.scale); base.scale.set(1, 1, 1); } }
    if (wantAnchor && frame && !align && anchorState !== 'restoring') makeAnchor(frame);
    // ねらい
    let aim = null;
    for (const h of hands) {
      if (!h.connected) continue; askHit(h);
      if (h.onPanel) continue;
      const rc = app.rayOf(h);
      const meshes = objs.flatMap(o => o.picks).filter(m => !held || m.userData.home !== held.o);
      const hits = rc.intersectObjects(meshes, false); let oh = hits[0];
      if (oh) { const inn = hits.find(x => x.object.userData.home === oh.object.userData.home && x.object.userData.ii != null); if (inn) oh = inn; } // 水槽の ガラスの 向こうの 魚を ねらえる
      let pt = null, nrm = null;
      const src = hitSrc.get(h.src);
      if (src && frame) { const r = frame.getHitTestResults(src)[0]; if (r) { const pose = r.getPose(ref); if (pose) { const tp = pose.transform.position, o = pose.transform.orientation; pt = new T.Vector3(tp.x, tp.y, tp.z); nrm = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion(o.x, o.y, o.z, o.w)); } } }
      if (vr) { const rh = room && rc.intersectObjects(room.hit, false)[0]; if (rh) { pt = rh.point.clone(); nrm = rh.face.normal.clone().transformDirection(rh.object.matrixWorld); } }
      else if (!pt) { const ray = rc.ray; if (ray.direction.y < -0.05) { const k = -ray.origin.y / ray.direction.y; if (k < 15) { pt = ray.origin.clone().addScaledVector(ray.direction, k); nrm = new T.Vector3(0, 1, 0); } } }
      const objHit = oh && (!pt || oh.distance <= rc.ray.origin.distanceTo(pt) + 0.05) ? oh.object.userData.home : null;
      const a = { h, pt, nrm, obj: objHit, ii: objHit ? oh.object.userData.ii : undefined, d: objHit ? oh.distance : pt ? rc.ray.origin.distanceTo(pt) : 3 };
      if (!aim || h === app.main) aim = a;
      h.line.scale.z = a.d; h.dot.visible = !!(objHit || pt); if (objHit) h.dot.position.copy(oh.point); else if (pt) h.dot.position.copy(pt);
      if (h.down) { app.main = h; act(h, a); }
    }
    // 名前の ふだ: 光を 当てている 物だけ
    if (quietF > 0) quietF--; else if (quiet && !(aim && aim.obj === quiet)) quiet = null; // 置いた 次の コマから 見る(その コマの ねらいは まだ 置く前)
    for (const o of objs) {
      const on = !!(aim && aim.obj === o && !held && o !== quiet);
      if (o.lab) o.lab.visible = on && aim.ii == null;
      if (o.inner) o.inner.forEach((m, k) => { m.lab.visible = on && aim.ii === k; });
    }
    if (flashSmall > 0) { flashSmall -= dt; drawWrist(); }
    const ok = aim ? canPlace(aim) : true;
    retM.color.set(ok ? 0x5fd0ff : 0xff5a5a);
    reticle.visible = !!(aim && aim.pt && !aim.obj);
    if (reticle.visible) { reticle.position.copy(aim.pt).addScaledVector(aim.nrm || new T.Vector3(0, 1, 0), 0.004); reticle.lookAt(aim.pt.clone().add(aim.nrm || new T.Vector3(0, 1, 0))); }
    if (noT > 0) noT -= dt;
    noMark.visible = !!(aim && (aim.pt || aim.obj) && (!ok && ['sp', 'art', 'furn', 'box'].includes(mode) || noT > 0));
    if (noMark.visible) { noMark.position.copy(aim.obj ? aim.h.dot.position : aim.pt); noMark.position.y += 0.15; }
    if (vr) {
      if (!started) { started = true; placeHeadAt(new T.Vector3(0, 0, room.d / 2 - 1.2)); }
      const ax = lh.ax, mv0 = Math.hypot(ax[0], ax[1]) > 0.2;
      if (mv0) { const fw = app.headFwd(), rt = new T.Vector3(-fw.z, 0, fw.x); const mv = fw.multiplyScalar(-ax[1]).addScaledVector(rt, ax[0]).multiplyScalar(1.2 * dt); root.position.sub(mv); walked += mv.length(); clampIn(); }
      const vo = vig.material.opacity + ((mv0 ? 0.55 : 0) - vig.material.opacity) * Math.min(1, dt * 8); vig.material.opacity = vo; vig.visible = vo > 0.02;
      // にぎって ねらう → はなすと ワープ
      warpRing.visible = false;
      for (const h of hands) {
        if (!h.connected) continue;
        if (h.sq > 0.5 || h.sqUp) { const rh = room && app.rayOf(h).intersectObject(room.hit[0], false)[0]; if (rh) { warpRing.position.copy(root.worldToLocal(rh.point.clone())).setY(0.01); warpRing.visible = true; if (h.sqUp) { placeHeadAt(base.worldToLocal(rh.point.clone())); clampIn(); walked += 1; app.sfx('ok'); } } }
      }
      if (aim && aim.pt && mode === 'walk' && !aim.obj) { warpRing.position.copy(root.worldToLocal(aim.pt.clone())).setY(0.01); warpRing.visible = true; }
    }
    // うごかし中 / あわせる 中
    const rx = hands[1].ax[0];
    const moving = held ? held.o : align && align.o;
    if (moving && aim && aim.pt) {
      if (align) { // その 物が aim.pt に 来るように base ごと うごかす
        const curP = new T.Vector3(); moving.g.getWorldPosition(curP);
        const d = aim.pt.clone().add(align.off).sub(curP); d.y = 0; base.position.add(d);
      } else { const lp = base.worldToLocal(aim.pt.clone().add(held.off)); moving.g.position.copy(lp); moving.it.p = lp.toArray().map(v => +v.toFixed(3)); }
    }
    if (Math.abs(rx) > 0.7 && !snap) {
      snap = true; const ang = -Math.sign(rx) * Math.PI / 12;
      if (align && align.o) { const piv = new T.Vector3(); align.o.g.getWorldPosition(piv); base.position.sub(piv).applyAxisAngle(new T.Vector3(0, 1, 0), ang).add(piv); base.rotateY(ang); }
      else if (vr && !held) { const pv = app.headPos(), a2 = -Math.sign(rx) * Math.PI / 6; root.position.sub(pv).applyAxisAngle(UP, a2).add(pv); root.position.y = 0; root.rotation.y += a2; } // VR: 持っていない 時は くるっと(30°)
      else { const o = held ? held.o : objs[objs.length - 1]; if (o) { o.g.rotation.y += ang; o.it.r = +o.g.rotation.y.toFixed(3); persist(); } }
      app.sfx('select');
    } else if (Math.abs(rx) < 0.3) snap = false;
    const head = app.headPos();
    for (const o of objs) if (o.upd) o.upd(dt, now, head);
  };
  window.VTEST = {
    aim: () => { const h = app.main; return h ? h.dot.position.toArray() : null; },
    objWorld(k) { const o = objs[k]; if (!o) return null; const v = new T.Vector3(); o.picks[0].getWorldPosition(v); return v.toArray(); },
    setMode(m) { mode = m; drawWrist(); },
    press(id) { wrist.onPress(id); },
    pickSp(id) { const i = spList().findIndex(x => x.id === id); if (i >= 0) spI = i; drawWrist(); return i; },
    left: id => left(id),
    room: () => vr ? { cfg: { ...H.cfg }, w: room.w, d: room.d } : null,
    head: () => base.worldToLocal(app.headPos()).toArray().map(v => +v.toFixed(2)),
    wristPng: () => wrist.cv.toDataURL('image/png'),
    labels: () => objs.filter(o => o.lab && o.lab.visible).length + objs.reduce((n, o) => n + (o.inner ? o.inner.filter(m => m.lab.visible).length : 0), 0),
    innerWorld(k, i) { const o = objs[k]; if (!o || !o.inner || !o.inner[i]) return null; const v = new T.Vector3(); o.inner[i].cr.userData.mesh.getWorldPosition(v); return v.toArray(); },
    innerPos(k) { const o = objs[k]; return o && o.inner ? o.inner.map(m => m.cr.position.toArray().map(v => +v.toFixed(3))) : null; },
  };
  return {
    update,
    dbg: () => ({ small, msg, alignO: !!(align && align.o), items: H.items.length, kinds: H.items.map(i => i.k + (i.f ? ':' + i.f.length : '')), mode, anchor: anchorState, held: !!held, align: !!align, no: noMark.visible, labels: objs.filter(o => o.lab && o.lab.visible).length + objs.reduce((n, o) => n + (o.inner ? o.inner.filter(m => m.lab.visible).length : 0), 0), flash: flashSmall > 0, fish: objs.filter(o => o.fishInfo).map(o => o.fishInfo.map(f => +f.fit.toFixed(2))), sizes: objs.filter(o => o.it.k === 'sp').map(o => +(o.picks[1].scale.y).toFixed(2)) }),
    dispose() { if (vig.parent) vig.parent.remove(vig); for (const s of hitSrc.values()) if (s) s.cancel(); if (wrist.mesh.parent) wrist.mesh.parent.remove(wrist.mesh); window.VTEST = null; },
  };
}
