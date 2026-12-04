// ---------- AR: あつめた 生き物を 部屋に 本当の 大きさで よびだす(パススルー)
// コントローラーの 光を ゆかに 当てて トリガー → そこに 出る。パネルで 生き物を かえる・けす・おわる
import * as THREE from '../lib/three.module.js';
import { Panel, text, creature, emojiSprite, spriteOf, img, drawFit, sizeM, FONT } from './ui.js';

export function summonScene(app, { list = [], start = 0 } = {}) {
  const { root, hands } = app;
  let idx = Math.max(0, Math.min(list.length - 1, start));
  const placed = [];
  // ゆかの ねらい(わっか)
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.16, 40), new THREE.MeshBasicMaterial({ color: 0x5fd0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  reticle.rotation.x = -Math.PI / 2; reticle.visible = false; root.add(reticle);
  // ゆかを さがす(hit-test が つかえる 時は 本物の ゆか・つくえ。だめなら 高さ0の ゆか)
  const hitSrc = new Map();
  const session = app.session;
  const ref = app.renderer.xr.getReferenceSpace();
  const askHit = h => {
    if (!h.src || hitSrc.has(h.src) || !session.requestHitTestSource) return;
    hitSrc.set(h.src, null);
    session.requestHitTestSource({ space: h.src.targetRaySpace }).then(s => hitSrc.set(h.src, s)).catch(() => {});
  };
  // パネル(体の 前・こしの 高さ)
  const hp = app.headPos(), fw = app.headFwd();
  const panel = app.addPanel(new Panel('summon', 0.86, 0.36, 900));
  // 左ななめ前に おく(ゆかを ねらう 光の じゃまに ならない ように)
  const left = new THREE.Vector3(fw.z, 0, -fw.x);
  panel.mesh.position.copy(hp).addScaledVector(fw, 0.5).addScaledVector(left, 0.55); panel.mesh.position.y = hp.y - 0.3;
  panel.mesh.lookAt(hp.x, hp.y - 0.1, hp.z); root.add(panel.mesh);
  let thumb = null;
  const cur = () => SP[list[idx]];
  const drawPanel = () => panel.draw((c, W, H, p) => {
    p.bg('rgba(255,255,255,.92)');
    if (!list.length) { text(c, 'まだ 生き物が いないよ', W / 2, 40, { size: 44, align: 'center' }); p.button('exit', W / 2 - 160, H - 130, 320, 110, '🚪 おわる', { size: 38 }); return; }
    const sp = cur();
    p.button('prev', 20, 30, 110, H - 60, '◀', { size: 54 });
    if (thumb) drawFit(c, thumb, 145, 30, 150, 150);
    text(c, sp.ja, 310, 10, { size: 42, maxW: W - 470 });
    text(c, `おおきさ: ${sp.size}`, 310, 100, { size: 28, color: '#3d6a90', maxW: W - 470 });
    text(c, `${idx + 1}/${list.length}　光を ゆかに 当てて トリガー`, 150, 210, { size: 26, color: '#5a7590', maxW: W - 320 });
    p.button('next', W - 130, 30, 110, H - 60, '▶', { size: 54 });
    p.button('clear', W - 470, 220, 150, 100, '🧹 けす', { size: 30 });
    p.button('exit', W - 310, 220, 170, 100, '🚪 おわる', { size: 30 });
  });
  const pickCur = () => { thumb = null; drawPanel(); if (list.length) img(cur().img).then(im => { thumb = im; drawPanel(); }); };
  pickCur();
  panel.onPress = id => {
    if (id === 'prev') { idx = (idx - 1 + list.length) % list.length; pickCur(); }
    if (id === 'next') { idx = (idx + 1) % list.length; pickCur(); }
    if (id === 'clear') { for (const o of placed) root.remove(o.g); placed.length = 0; }
    if (id === 'exit') app.confirm('よびだしを おわりますか？', 'おわる', () => app.endSession());
  };
  // 名前の ふだ
  const tag = (sp, real) => spriteOf((c, W, H) => {
    c.fillStyle = 'rgba(31,51,71,.85)'; c.beginPath(); c.roundRect ? c.roundRect(4, 4, W - 8, H - 8, 40) : c.rect(4, 4, W - 8, H - 8); c.fill();
    text(c, sp.ja, W / 2, -4, { size: 58, color: '#fff', align: 'center', maxW: W - 30 });
    text(c, `${real >= 1 ? real.toFixed(1).replace(/\.0$/, '') + 'm' : Math.round(real * 100) + 'cm'}　${GROUP[sp.g]}`, W / 2, 110, { size: 38, color: '#ffe680', align: 'center', maxW: W - 30, ruby: true });
  }, 0.5, 0.17, 1200);
  function place(pt) {
    if (!list.length) return;
    const sp = cur(), real = Math.max(0.005, Math.min(30, sizeM(sp.size)));
    const g = new THREE.Group(); g.position.copy(pt);
    const floatUp = sp.g === 'sakana' || (sp.g === 'tori' && real < 1.5) ? Math.max(0.5, 1.0 - real / 2) : 0; // 魚と 小さい 鳥は ちゅうに うかぶ
    const body = creature(sp.img, real); body.position.y = floatUp; g.add(body);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.003; sh.scale.set(real * 0.9, real * 0.35, 1); g.add(sh);
    const tg = tag(sp, real); g.add(tg);
    const sparkle = emojiSprite('✨', Math.max(0.2, real * 0.5)); g.add(sparkle);
    root.add(g);
    placed.push({ g, body, tg, sparkle, t: 0, floatUp, real });
    if (placed.length > 6) { const o = placed.shift(); root.remove(o.g); }
    app.sfx('star');
    if (real < 0.03) app.toast('とても 小さいので、しゃがんで 近くで 見てね');
  }
  const update = (dt, now, frame) => {
    let pt = null, hand = null;
    for (const h of hands) {
      if (!h.connected) continue; askHit(h);
      if (h.onPanel) continue;
      let p = null;
      const src = hitSrc.get(h.src);
      if (src && frame) { const r = frame.getHitTestResults(src)[0]; if (r) { const pose = r.getPose(ref); if (pose) p = new THREE.Vector3(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z); } }
      if (!p) { const ray = app.rayOf(h).ray; if (ray.direction.y < -0.05) { const k = -ray.origin.y / ray.direction.y; if (k < 12) p = ray.origin.clone().addScaledVector(ray.direction, k); } }
      if (p && (!pt || h === app.main)) { pt = p; hand = h; }
      if (p) { h.line.scale.z = p.distanceTo(app.rayOf(h).ray.origin); }
      if (p && h.down) place(p);
    }
    reticle.visible = !!pt; if (pt) reticle.position.copy(pt).add(new THREE.Vector3(0, 0.004, 0));
    const head = app.headPos();
    for (const o of placed) {
      o.t += dt; const k = Math.min(1, o.t / 0.6); const s = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) : 1;
      o.body.scale.setScalar(Math.max(0.01, s));
      o.body.rotation.y = Math.atan2(head.x - o.g.position.x, head.z - o.g.position.z);
      o.body.position.y = o.floatUp + (o.floatUp ? Math.sin(o.t * 2) * 0.03 : 0);
      const hh = (o.body.userData.hh || o.real) * s;
      const ts = Math.max(1, Math.min(3, o.real / 1.5)); o.tg.position.y = o.floatUp + hh + 0.12 * ts; o.tg.scale.set(0.5 * ts, 0.17 * ts, 1);
      o.sparkle.visible = o.t < 1.2; o.sparkle.position.y = o.floatUp + hh * 0.6; o.sparkle.material.opacity = 1 - o.t / 1.2;
    }
  };
  return { update, dbg: () => ({ placed: placed.length, cur: list.length ? cur().ja : null, idx, reticle: reticle.visible ? reticle.position.toArray() : null, sizes: placed.map(o => +o.real.toFixed(3)) }), dispose() { for (const s of hitSrc.values()) if (s) s.cancel(); } };
}
