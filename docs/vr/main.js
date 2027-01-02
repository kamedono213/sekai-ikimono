// ---------- VR版の 入り口: 画面(レンダラー)・VR/AR の はじまりと おわり・コントローラーの 入力・場面の きりかえ
// 場面: globe(地球儀)/ game(アクティブゲーム)/ home(部屋に かざる、AR。app/vr/home.js は ひなはるコレクトVR と 同じ ファイル)
import * as THREE from '../lib/three.module.js?v=4bb1e7f2f9';
import { Panel, text } from './ui.js?v=4bb1e7f2f9';
import { globeScene } from './globe.js?v=4bb1e7f2f9';
import { gameScene } from './games.js?v=4bb1e7f2f9';
import { homeScene } from './home.js?v=4bb1e7f2f9';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('xr').appendChild(renderer.domElement);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.02, 200);
camera.position.set(0, 1.4, 0);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6080a0, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);

// ===== コントローラー(左右)。光線(ray)と にぎる所(grip)。トリガー・グリップ・スティック・A/B
const hands = [0, 1].map(i => {
  const ray = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i);
  scene.add(ray); scene.add(grip);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
  line.scale.z = 3; ray.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 })); dot.visible = false; scene.add(dot);
  // コントローラーの 形(かんたんな 箱)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: 0x33475b })); body.position.z = 0.02; grip.add(body);
  const h = { i, ray, grip, line, dot, body, src: null, trig: 0, sq: 0, ax: [0, 0], btn: {}, down: false, up: false, sqDown: false, sqUp: false, aDown: false, bDown: false,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), hist: [], connected: false };
  ray.addEventListener('connected', e => { h.src = e.data; h.connected = true; });
  ray.addEventListener('disconnected', () => { h.src = null; h.connected = false; });
  return h;
});
let main = hands[1]; // 道具を もつ 手(さいごに トリガーを ひいた 手)
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function readInput(dt, now) {
  for (const h of hands) {
    const gp = h.src && h.src.gamepad;
    const t = gp && gp.buttons[0] ? gp.buttons[0].value : 0, s = gp && gp.buttons[1] ? gp.buttons[1].value : 0;
    const was = h.trig > 0.5, sWas = h.sq > 0.5;
    h.trig = t; h.sq = s;
    h.down = !was && t > 0.5; h.up = was && t <= 0.5;
    h.sqDown = !sWas && s > 0.5; h.sqUp = sWas && s <= 0.5;
    const a = gp && gp.buttons[4] ? gp.buttons[4].pressed : false, b = gp && gp.buttons[5] ? gp.buttons[5].pressed : false;
    h.aDown = a && !h.btn.a; h.bDown = b && !h.btn.b; h.btn.a = a; h.btn.b = b;
    h.ax = gp && gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [0, 0];
    h.grip.getWorldPosition(tmpV);
    h.hist.push({ t: now, p: tmpV.clone() }); while (h.hist.length && now - h.hist[0].t > 0.12) h.hist.shift();
    if (h.hist.length > 1) { const a0 = h.hist[0]; const dtt = now - a0.t; if (dtt > 0.01) h.vel.copy(tmpV).sub(a0.p).divideScalar(dtt); } else h.vel.set(0, 0, 0);
    h.pos.copy(tmpV);
    if (h.down) main = h;
  }
}
// 光線の はじまりと 向き(世界)
export function rayOf(h) {
  const o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1);
  h.ray.getWorldPosition(o); h.ray.getWorldQuaternion(tmpQ); d.applyQuaternion(tmpQ);
  return new THREE.Raycaster(o, d, 0, 50);
}
export function sfx(n) { try { SE.play(n); } catch (e) { /* 音が 出なくても あそべる */ } }
export function buzz(h, v = 0.5, ms = 60) { try { const a = h && h.src && h.src.gamepad && h.src.gamepad.hapticActuators && h.src.gamepad.hapticActuators[0]; if (a && a.pulse) a.pulse(v, ms); } catch (e) { /* ぶるっと しなくても あそべる */ } }

// ===== パネルの ボタンを 光線で おす(どの 場面でも 同じ)
const panels = new Set();
export function addPanel(p) { panels.add(p); return p; }
export function removePanel(p) { panels.delete(p); if (p.mesh.parent) p.mesh.parent.remove(p.mesh); }
function visibleMeshes() { return [...panels].filter(p => { let o = p.mesh; while (o) { if (!o.visible) return false; o = o.parent; } return !!p.mesh.parent; }).map(p => p.mesh); }
// パネルを ねらっている 時は true(場面の 操作は しない)
function panelInput() {
  const meshes = visibleMeshes();
  let used = false;
  for (const p of panels) p._hov = null;
  for (const h of hands) {
    if (!h.connected) { h.dot.visible = false; continue; }
    const rc = rayOf(h); const hit = rc.intersectObjects(meshes, false)[0];
    h.onPanel = !!hit;
    if (hit) {
      const p = hit.object.userData.panel, b = p.at(hit.uv);
      h.dot.visible = true; h.dot.position.copy(hit.point); h.line.scale.z = hit.distance;
      if (b) p._hov = b.id;
      if (h.down && b) { used = true; main = h; sfx('select'); buzz(h, 0.3, 30); const fn = p.onPress; setTimeout(() => fn && fn(b.id), 0); }
      if (h.down) used = true;
    } else { h.dot.visible = false; h.line.scale.z = 3; }
  }
  for (const p of panels) p.setHover(p._hov);
  return used;
}

// ===== 場面の きりかえ
const root = new THREE.Group(); scene.add(root);
let cur = null;
export const app = { THREE, renderer, scene, camera, root, hands, get main() { return main; }, set main(h) { main = h; }, rayOf, buzz, sfx, addPanel, removePanel, go, toast, confirm, mode: null, session: null, headPos, headFwd, endSession };
function go(name, arg) {
  if (cur && cur.dispose) cur.dispose();
  for (const p of [...panels]) if (!p.keep) removePanel(p);
  root.clear(); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); scene.background = null; scene.fog = null;
  for (const h of hands) { h.line.visible = true; h.body.visible = true; }
  cur = (name === 'globe' ? globeScene : name === 'game' ? gameScene : homeScene)(app, arg);
  cur.name = name;
  window.VR_SCENE = name === 'game' ? ({ fish: 'fish', bug: 'bug' }[arg && arg.kind] || 'catch') : name === 'globe' ? 'map' : 'zukan'; MUSIC.sync(); // BGM
}
export function headPos() { const v = new THREE.Vector3(); renderer.xr.getCamera().getWorldPosition(v); return v; }
export function headFwd() { const q = new THREE.Quaternion(); renderer.xr.getCamera().getWorldQuaternion(q); const v = new THREE.Vector3(0, 0, -1).applyQuaternion(q); v.y = 0; if (v.lengthSq() < 1e-4) v.set(0, 0, -1); return v.normalize(); }

// ===== おしらせ(じっせき など)。画面版の toast の かわりに VR の 中に 出す
const toastP = new Panel('toast', 0.9, 0.13, 800); toastP.keep = true; toastP.mesh.visible = false; scene.add(toastP.mesh);
let toastT = 0; const toastQ = [];
function toast(msg) { toastQ.push(msg); }
window.toast = toast; // core.js の toast を おきかえる(checkAch が つかう)
// はい・いいえ の 窓(やめる 時の かくにん)
let confirmP = null;
function confirm(msg, yes, onYes, no = 'つづける') {
  if (confirmP) removePanel(confirmP);
  const p = confirmP = addPanel(new Panel('confirm', 0.8, 0.42, 900));
  p.draw((c, W, H) => { p.bg('#ffffff', 40, '#ffb020'); text(c, msg, W / 2, 30, { size: 46, align: 'center', maxW: W - 60 }); p.button('no', 40, H - 170, W / 2 - 60, 130, no, { size: 44 }); p.button('yes', W / 2 + 20, H - 170, W / 2 - 60, 130, yes, { size: 44, kind: 'main' }); });
  p.onPress = id => { removePanel(p); confirmP = null; if (id === 'yes') onYes(); };
  const hp = headPos(), f = headFwd();
  p.mesh.position.copy(hp).addScaledVector(f, 0.7); p.mesh.position.y = hp.y - 0.1; p.mesh.lookAt(hp.x, p.mesh.position.y, hp.z);
  p.mesh.renderOrder = 10; p.mesh.material.depthTest = false;
  scene.add(p.mesh);
}

// ===== VR/AR の はじまり
let lastT = 0;
async function start(mode, arg) {
  const xr = navigator.xr; if (!xr) return;
  const opt = mode === 'immersive-ar'
    ? { requiredFeatures: ['local-floor'], optionalFeatures: ['hit-test', 'anchors'] }
    : { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] };
  let session;
  try { session = await xr.requestSession(mode, opt); } catch (e) { alert('はじめられなかった: ' + e.message); return; }
  app.session = session; app.mode = mode;
  renderer.setClearAlpha(mode === 'immersive-ar' ? 0 : 1);
  await renderer.xr.setSession(session);
  document.body.classList.add('in-xr');
  session.addEventListener('end', () => {
    if (cur && cur.dispose) cur.dispose(); cur = null; root.clear();
    app.session = null; app.mode = null; document.body.classList.remove('in-xr');
    window.VR_SCENE = null; MUSIC.sync();
    window.dispatchEvent(new Event('vr-end'));
  });
  started = false; startArg = { mode, arg };
}
let started = false, startArg = null;
function endSession() { if (app.session) app.session.end(); }
renderer.setAnimationLoop((t, frame) => {
  const now = t / 1000, dt = Math.min(0.05, now - lastT || 0.016); lastT = now;
  if (!app.session) { renderer.render(scene, camera); return; }
  if (!started) { // 1コマめで 頭の 位置が わかってから 場面を つくる
    started = true;
    if (startArg.mode === 'immersive-ar' || (startArg.arg && startArg.arg.to === 'room')) go('home', startArg.arg); else go('globe', startArg.arg);
  }
  readInput(dt, now);
  const onPanel = panelInput();
  if (cur && cur.update) cur.update(dt, now, frame, onPanel);
  // おしらせ
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastP.mesh.visible = false; }
  else if (toastQ.length) {
    const m = toastQ.shift(); toastT = 2.6;
    toastP.draw((c, W, H) => { toastP.bg('rgba(31,51,71,.92)', 60, '#ffd54a'); text(c, m, W / 2, 6, { size: 40, color: '#fff', align: 'center', maxW: W - 40 }); });
    toastP.mesh.visible = true;
  }
  if (toastP.mesh.visible) { const hp = headPos(), f = headFwd(); toastP.mesh.position.copy(hp).addScaledVector(f, 0.9); toastP.mesh.position.y = hp.y + 0.5; toastP.mesh.lookAt(hp); }
  renderer.render(scene, camera);
  // テスト用の ようす
  window.VDBG = { mode: app.mode, scene: cur && cur.name, ...(cur && cur.dbg ? cur.dbg() : {}),
    panels: [...panels].filter(p => visibleMeshes().includes(p.mesh)).map(p => ({ name: p.name, btns: p.btns.map(b => { const w = p.btnWorld(b.id); return { id: b.id, w: w && w.toArray().map(v => +v.toFixed(3)) }; }) })),
    hands: hands.map(h => ({ c: h.connected, pos: h.pos.toArray().map(v => +v.toFixed(3)), onPanel: !!h.onPanel })), toast: toastP.mesh.visible };
});

// ===== 入り口の 画面(ふつうの 画面)
window.VR = { start, endSession, app };
window.dispatchEvent(new Event('vr-ready'));
