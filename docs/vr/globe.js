// ---------- VR: 地球儀を 回して 国を えらぶ
// グリップ(にぎる ボタン)か トリガーを おしたまま コントローラーを うごかすと 回る。トリガーを ちょんと おすと 国を えらぶ
import * as THREE from '../lib/three.module.js?v=766237e494';
import { Panel, text, img, drawFit, rrect } from './ui.js?v=766237e494';

const G = window.GLOBE;
const COL = { asia: '#f6c87a', europe: '#9fd39a', africa: '#f2a97e', namerica: '#c9a0e8', samerica: '#f39bb6', oceania: '#e6dc6e' };
const PATHS = {}; for (const [c, o] of Object.entries(G.c)) PATHS[c] = o.d ? new Path2D(o.d) : null;
const OTHER = G.other.map(d => new Path2D(d));
// 国を 色で 見わける 裏の 地図(光線の 当たった 所の 国を しらべる)
const ISOS = Object.keys(G.c);
let pickData = null;
function pickMap() {
  if (pickData) return pickData;
  const cv = document.createElement('canvas'); cv.width = G.W; cv.height = G.H;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000'; c.fillRect(0, 0, G.W, G.H);
  ISOS.forEach((iso, i) => {
    const col = `rgb(${(i + 1) & 255},${((i + 1) >> 8) * 40},200)`; c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2;
    if (PATHS[iso]) { c.fill(PATHS[iso]); c.stroke(PATHS[iso]); }
  });
  // 小さい国は 大きめの 点で えらべるように(上に かさねる)
  ISOS.forEach((iso, i) => { const o = G.c[iso]; if (!o.dot) return; c.fillStyle = `rgb(${(i + 1) & 255},${((i + 1) >> 8) * 40},200)`; c.beginPath(); c.arc(o.dot[0], o.dot[1], 7, 0, 7); c.fill(); });
  pickData = c.getImageData(0, 0, G.W, G.H).data;
  return pickData;
}
function isoAt(lon, lat) {
  const d = pickMap();
  const x = Math.floor((lon + 180) / 360 * G.W) % G.W, y = Math.min(G.H - 1, Math.floor((90 - lat) / 180 * G.H));
  const k = (y * G.W + x) * 4; if (d[k + 2] !== 200) return null;
  const i = d[k] + (d[k + 1] / 40) * 256 - 1; return ISOS[i] || null;
}

export function globeScene(app, arg) {
  const { root, hands } = app;
  const R = 0.34;
  // 背景: 夜空と 星、ゆかの わ
  app.scene.background = new THREE.Color(0x0c1a33);
  const stars = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < 900; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20); if (v.y < -5) v.y = -v.y; sp.push(v.x, v.y, v.z); }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  root.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12 })));
  const floor = new THREE.Mesh(new THREE.RingGeometry(0.4, 2.2, 64), new THREE.MeshBasicMaterial({ color: 0x2a4a7a, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; root.add(floor);
  const floorIn = new THREE.Mesh(new THREE.CircleGeometry(0.4, 48), new THREE.MeshBasicMaterial({ color: 0x3c6aa8, transparent: true, opacity: 0.5 })); floorIn.rotation.x = -Math.PI / 2; floorIn.position.y = 0.001; root.add(floorIn);

  // 地球儀は 頭の 前に おく(体の 正面・胸の 高さ)
  const hp = app.headPos(), fw = app.headFwd();
  const anchor = new THREE.Group();
  anchor.position.copy(hp).addScaledVector(fw, 0.75); anchor.position.y = Math.max(0.75, hp.y - 0.32);
  anchor.lookAt(hp.x, anchor.position.y, hp.z);
  root.add(anchor);
  const pitchG = new THREE.Group(), yawG = new THREE.Group(); anchor.add(pitchG); pitchG.add(yawG);
  // 地図の 絵(4096×2048)
  const cv = document.createElement('canvas'); cv.width = G.W * 2; cv.height = G.H * 2;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0 }));
  yawG.add(globe);
  // 地じく と 台
  const axis = new THREE.Mesh(new THREE.TorusGeometry(R + 0.025, 0.006, 8, 64, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.6, roughness: 0.35 }));
  axis.rotation.z = -Math.PI / 2; anchor.add(axis);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, anchor.position.y - R - 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x8a6a2a }));
  stand.position.y = -(anchor.position.y) / 2 - R / 2 + 0.01; anchor.add(stand);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.04, 32), new THREE.MeshStandardMaterial({ color: 0x8a6a2a }));
  base.position.y = -anchor.position.y + 0.02; anchor.add(base);

  let sel = arg && arg.c || null, hover = null;
  const flagImgs = {};
  function paint() {
    const c = ctx; c.save(); c.scale(2, 2);
    const og = c.createLinearGradient(0, 0, 0, G.H); og.addColorStop(0, '#3a8fd0'); og.addColorStop(0.5, '#4fa8e6'); og.addColorStop(1, '#3a8fd0');
    c.fillStyle = og; c.fillRect(0, 0, G.W, G.H);
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1;
    for (let lon = -180; lon <= 180; lon += 30) { const x = (lon + 180) / 360 * G.W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, G.H); c.stroke(); }
    for (let lat = -60; lat <= 60; lat += 30) { const y = (90 - lat) / 180 * G.H; c.beginPath(); c.moveTo(0, y); c.lineTo(G.W, y); c.stroke(); }
    c.fillStyle = '#d9d2c0'; for (const p of OTHER) c.fill(p);
    for (const iso of ISOS) {
      const x = CI[iso]; const p = PATHS[iso];
      const fill = iso === sel ? '#ff7a2f' : S.flags[iso] ? '#ffd54a' : COL[x ? x.region : 'asia'] || '#ddd';
      if (p) { c.fillStyle = fill; c.fill(p); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = iso === sel ? 2.4 : 0.8; c.stroke(p); }
      const o = G.c[iso]; if (o.dot) { c.fillStyle = fill; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.arc(o.dot[0], o.dot[1], iso === sel ? 5 : 3.5, 0, 7); c.fill(); c.stroke(); }
    }
    // もらった 国旗を 国の 上に
    for (const iso of Object.keys(S.flags)) {
      const im = flagImgs[iso]; const o = G.c[iso]; if (!im || !o || !o.ll) continue;
      const x = (o.ll[0] + 180) / 360 * G.W, y = (90 - o.ll[1]) / 180 * G.H; const w = 22, h = 15;
      c.fillStyle = '#5a4a2a'; c.fillRect(x - 0.6, y - h - 6, 1.2, h + 6);
      c.drawImage(im, x, y - h - 6, w, h); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.6; c.strokeRect(x, y - h - 6, w, h);
    }
    c.restore(); tex.needsUpdate = true;
  }
  paint();
  Promise.all(Object.keys(S.flags).map(iso => img(`flags/${iso}.svg`).then(im => { flagImgs[iso] = im; }))).then(paint);

  // 向き: yaw(よこ)・pitch(たて)。前に その国を もってくる
  let yaw = 0, pitch = 0, vyaw = 0, vpitch = 0, fly = null;
  const want = iso => { const ll = G.c[iso].ll; return { yaw: -Math.PI / 2 - ll[0] * Math.PI / 180, pitch: ll[1] * Math.PI / 180 * 0.85 }; };
  const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
  { const v = S.vrView || want(sel || 'jp'); yaw = v.yaw; pitch = v.pitch; }
  const flyTo = iso => { const w = want(iso); fly = { yaw: near(yaw, w.yaw), pitch: w.pitch }; };
  const apply = () => { pitch = Math.max(-1.25, Math.min(1.25, pitch)); yawG.rotation.y = yaw; pitchG.rotation.x = pitch; };
  apply();

  // ===== パネル: うえの 見出し、右の 国の じょうほう、なまえの ふだ
  const hud = app.addPanel(new Panel('hud', 1.5, 0.2, 900));
  hud.mesh.position.set(0, R + 0.28, 0); anchor.add(hud.mesh);
  const drawHud = () => hud.draw((c, W, H, p) => {
    p.bg('rgba(255,255,255,.93)');
    text(c, `🌏 せかい いきもの たんけん`, 34, 8, { size: 40 });
    text(c, `🐾 ${gotCount()}/${SP.length}しゅるい　🏳️ 国旗 ${Object.keys(S.flags).length}/${CN.length}`, 34, 92, { size: 32, color: '#3d6a90' });
    p.button('upd', W - 745, 30, 235, H - 60, '🔄 こうしん', { size: 28, sub: (typeof BUILD !== 'undefined' ? BUILD.slice(5) : '') });
    p.button('help', W - 500, 30, 250, H - 60, '❓ あそびかた', { size: 30 });
    p.button('exit', W - 235, 30, 210, H - 60, '🚪 おわる', { size: 32 });
  });
  drawHud();
  hud.onPress = id => {
    if (id === 'exit') app.confirm('VRを おわりますか？', 'おわる', () => app.endSession());
    if (id === 'help') { help.mesh.visible = !help.mesh.visible; }
    if (id === 'upd') app.confirm('ゲームを 最新に こうしんする？', '🔄 こうしん', () => { app.endSession(); setTimeout(() => window.appUpdate && window.appUpdate(true), 400); }); // 記録は のこる(スマホ版と 同じ しくみ)
  };
  const help = app.addPanel(new Panel('help', 0.7, 0.62, 900));
  help.mesh.position.set(-0.78, 0.02, 0.12); help.mesh.rotation.y = 0.45; anchor.add(help.mesh);
  help.draw((c, W, H, p) => {
    p.bg('rgba(255,255,255,.95)');
    let y = 14;
    for (const l of ['✊ グリップを にぎったまま 手を うごかすと、地球儀が まわるよ。スティックでも まわせる。', '👉 光を 国に 当てて トリガーを ちょんと おすと、その国を えらべる。', '🦁 つかまえる・🎣 つり・🦋 むしとり で、その国に 本当に いる 生き物を あつめよう。', '🏳️ 国の 生き物を ぜんぶ あつめると、国旗が 地球儀に 立つよ。'])
      y = text(c, l, 30, y, { size: 34, maxW: W - 60 }) + 6;
    p.button('close', W / 2 - 150, H - 120, 300, 100, 'とじる', { size: 36 });
  });
  help.onPress = () => { help.mesh.visible = false; };
  help.mesh.visible = !S.vrHelped; S.vrHelped = 1;

  const info = app.addPanel(new Panel('info', 0.62, 0.74, 900));
  info.mesh.position.set(0.72, 0.0, 0.12); info.mesh.rotation.y = -0.45; anchor.add(info.mesh);
  const drawInfo = () => {
    if (!sel) { info.mesh.visible = false; return; }
    info.mesh.visible = true;
    const x = CI[sel], st = cStat(sel);
    info.draw((c, W, H, p) => {
      p.bg('rgba(255,255,255,.95)', 40, '#ffb020');
      const fl = flagImgs['_' + sel]; if (fl) { drawFit(c, fl, 30, 30, 200, 134); c.strokeStyle = '#ccc'; c.lineWidth = 3; c.strokeRect(30, 30, 200, 134); }
      text(c, x.ja, 250, 24, { size: 52, maxW: W - 270 });
      text(c, REGION[x.region], 250, 118, { size: 30, color: '#3d6a90' });
      text(c, emptyCountry(sel) ? 'この国は 生き物の 記録が 見つからなかった' : `🐾 ${st.have}/${st.total}しゅるい あつめた`, 30, 186, { size: 32, maxW: W - 60 });
      rrect(c, 30, 290, W - 60, 22, 11); c.fillStyle = '#e4eef7'; c.fill();
      if (st.pct) { rrect(c, 30, 290, (W - 60) * st.pct / 100, 22, 11); c.fillStyle = S.flags[sel] ? '#ffc21a' : '#4fa3f0'; c.fill(); }
      let y = 340;
      if (emptyCountry(sel)) { p.button('visit', 30, y, W - 60, 130, '🏳️ おとずれる', { kind: 'main', size: 44 }); y += 150; }
      else for (const k of KIND_ORDER) {
        const n = livesBy(sel, k).length, have = livesBy(sel, k).filter(has).length;
        p.button(k, 30, y, W - 60, 104, `${KIND[k].icon} ${KIND[k].name}`, { kind: n ? (k === 'hunt' ? 'main' : '') : 'off', size: 40, sub: n ? `${have}/${n}` : 'いない' });
        y += 118;
      }
      if (S.flags[sel]) p.button('origin', 30, H - 100, W - 60, 80, '🏳️ 国旗の ゆらいを 読む', { size: 30 });
    });
  };
  info.onPress = id => {
    if (id === 'visit') { const isNew = awardVisitEmpty(sel); app.sfx('star'); if (isNew) app.toast(`🏳️ ${CI[sel].ja}の 国旗を もらった!`); checkAch(); paint(); drawInfo(); drawHud(); return; }
    if (id === 'origin') { showOrigin(sel); return; }
    if (KIND[id]) { S.vrView = { yaw, pitch }; save(); app.go('game', { c: sel, kind: id }); }
  };
  const origin = app.addPanel(new Panel('origin', 0.78, 0.6, 900)); origin.mesh.visible = false;
  origin.mesh.position.set(0, 0.05, 0.42); anchor.add(origin.mesh);
  function showOrigin(iso) {
    origin.mesh.visible = true;
    origin.draw((c, W, H, p) => { p.bg('#ffffff', 40, '#ffd54a'); const fl = flagImgs['_' + iso]; if (fl) drawFit(c, fl, 30, 30, 180, 120); text(c, CI[iso].ja + 'の 国旗', 230, 40, { size: 44 }); text(c, CI[iso].origin, 30, 170, { size: 30, maxW: W - 60, weight: 700 }); p.button('close', W / 2 - 140, H - 110, 280, 90, 'とじる', { size: 34 }); });
  }
  origin.onPress = () => { origin.mesh.visible = false; };
  const select = iso => {
    sel = iso; app.sfx('select'); paint(); flyTo(iso); origin.mesh.visible = false;
    img(`flags/${iso}.svg`).then(im => { flagImgs['_' + iso] = im; if (sel === iso) drawInfo(); });
    drawInfo();
  };
  if (sel) select(sel); else drawInfo();
  const label = app.addPanel(new Panel('label', 0.5, 0.11, 800));
  label.mesh.position.set(0, -R - 0.12, 0.1); label.mesh.visible = false; anchor.add(label.mesh);
  const drawLabel = () => { if (!hover) { label.mesh.visible = false; return; } label.mesh.visible = true; label.draw((c, W, H, p) => { p.bg('rgba(31,51,71,.9)', 40, '#ffffff'); text(c, CI[hover].ja, W / 2, -2, { size: 40, color: '#fff', align: 'center', maxW: W - 30 }); }); };

  // ===== 操作
  const local = new THREE.Vector3();
  let drag = null; // { h, last: Vector3, moved, iso }
  const hitGlobe = h => { const hit = app.rayOf(h).intersectObject(globe, false)[0]; if (!hit) return null; local.copy(hit.point); globe.worldToLocal(local); const lon = Math.atan2(-local.z, local.x) * 180 / Math.PI, lat = Math.asin(Math.max(-1, Math.min(1, local.y / R))) * 180 / Math.PI; return { iso: isoAt(lon, lat), point: hit.point, dist: hit.distance }; };
  const anchorLocal = v => anchor.worldToLocal(v.clone());
  function update(dt, now, frame, onPanel) {
    let newHover = null;
    for (const h of hands) {
      if (!h.connected) continue;
      const g = !h.onPanel ? hitGlobe(h) : null;
      if (g) { h.dot.visible = true; h.dot.position.copy(g.point); h.line.scale.z = g.dist; if (g.iso) newHover = g.iso; }
      // にぎって まわす(グリップ)か、地球儀の 上で トリガーを おしたまま うごかす
      if ((h.sqDown || (h.down && g && !h.onPanel)) && !drag) { drag = { h, last: anchorLocal(h.pos), moved: 0, iso: h.down && g ? g.iso : null, bySq: h.sqDown }; fly = null; }
    }
    if (drag) {
      const h = drag.h, p = anchorLocal(h.pos), dx = p.x - drag.last.x, dy = p.y - drag.last.y;
      drag.moved += Math.hypot(dx, dy); drag.last = p;
      yaw += dx * 5.5; pitch -= dy * 4; vyaw = dt ? dx * 5.5 / dt : 0; vpitch = dt ? -dy * 4 / dt : 0;
      const released = drag.bySq ? h.sq < 0.5 : h.trig < 0.5;
      if (released) {
        if (!drag.bySq && drag.moved < 0.03 && drag.iso) select(drag.iso);
        if (drag.moved < 0.03) { vyaw = 0; vpitch = 0; }
        drag = null;
      }
    } else if (!fly) { // てを はなしたら すこし すべって とまる
      yaw += vyaw * dt; pitch += vpitch * dt; vyaw *= Math.pow(0.04, dt); vpitch *= Math.pow(0.04, dt);
    }
    // スティックでも まわせる
    for (const h of hands) { if (Math.abs(h.ax[0]) > 0.15) { yaw += h.ax[0] * 1.6 * dt; fly = null; } if (Math.abs(h.ax[1]) > 0.15) { pitch += h.ax[1] * 1.0 * dt; fly = null; } }
    if (fly) { const k = 1 - Math.pow(0.02, dt); yaw += (fly.yaw - yaw) * k; pitch += (fly.pitch - pitch) * k; if (Math.abs(fly.yaw - yaw) + Math.abs(fly.pitch - pitch) < 0.002) fly = null; }
    apply();
    if (newHover !== hover) { hover = newHover; drawLabel(); }
  }
  // テスト用: 国の 表面の 世界での 位置
  window.VTEST = {
    countryWorld(iso) { const ll = G.c[iso].ll; const lon = ll[0] * Math.PI / 180, lat = ll[1] * Math.PI / 180; const v = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)).multiplyScalar(R); globe.updateWorldMatrix(true, false); return v.applyMatrix4(globe.matrixWorld).toArray(); },
    globeCenter() { const v = new THREE.Vector3(); globe.getWorldPosition(v); return v.toArray(); },
  };
  return {
    update,
    dbg: () => ({ sel, hover, yaw: +yaw.toFixed(3), pitch: +pitch.toFixed(3), dragging: !!drag }),
    dispose() { S.vrView = { yaw, pitch }; save(); window.VTEST = null; tex.dispose(); },
  };
}
