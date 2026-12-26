// ---------- VR: アクティブゲーム(360°写真の 中で 体を うごかす)
// つかまえる = ますいじゅう(コントローラーを じゅうの ように かまえて うつ → ねむったら トリガーで つかまえる)
// つり = ロッドを ふって なげる → うきが しずんだら 上に ぐいっと ひく → ふって まきあげる
// むしとり = あみを ふる(ゆれる 草を あみで たたく → 花に とまった 虫を あみで すくう)
import * as THREE from '../lib/three.module.js?v=766237e494';
import { Panel, text, creature, emojiSprite, spriteOf, img, drawFit, rrect, FONT } from './ui.js?v=766237e494';

const PANO = { hunt: 'pano/hunt.jpg', sea: 'pano/sea.jpg', lake: 'pano/lake.jpg', bug: 'pano/bug.jpg' };
const texCache = {};
function panoTex(src) {
  if (!texCache[src]) { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; texCache[src] = t; }
  return texCache[src];
}
const rnd = (a, b) => a + Math.random() * (b - a);

export function gameScene(app, { c, kind, s: forced }) {
  const { root, hands, THREE: T } = app;
  const s = forced != null ? forced : chooseTarget(c, kind);
  markPlay(c, kind);
  const sp = SP[s];
  const freshWater = kind === 'fish' && /^kawa/.test(sp.env);
  const pg = new THREE.SphereGeometry(40, 64, 40); pg.scale(-1, 1, 1);
  const pano = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: panoTex(PANO[kind === 'fish' ? (freshWater ? 'lake' : 'sea') : kind]) }));
  root.add(pano);
  // 体の 正面(はじめた 時の 頭の 向き)を 前とする
  const hp = app.headPos(), fw = app.headFwd();
  const base = new THREE.Group(); base.position.set(hp.x, 0, hp.z); base.lookAt(hp.x + fw.x, 0, hp.z + fw.z); base.rotateY(Math.PI); root.add(base);
  // base の 中では -z が 前
  const W = (x, y, z) => base.localToWorld(new THREE.Vector3(x, y, z));
  pano.position.set(hp.x, 1.5, hp.z); pano.rotation.y = Math.atan2(fw.x, fw.z) + Math.PI; // 写真の まん中を 前に

  let phase = 'play', over = false, limit = 45, hits = 0, misses = 0, msg = '', msgT = 0;
  const hud = app.addPanel(new Panel('ghud', 0.95, 0.24, 900));
  hud.mesh.position.set(0, hp.y + 0.5, -1.3); base.add(hud.mesh);
  const HINT = {
    hunt: '止まって 👀 の時に ねらって トリガー! ねむりの はりを 2回 当てて ねむらせよう',
    fish: 'トリガーを おしたまま ロッドを ぶんっと 前に ふって、はなすと なげられるよ',
    bug: 'ゆれている 草を あみで たたこう!',
  };
  let hint = HINT[kind];
  const drawHud = () => hud.draw((cx, Wd, H, p) => {
    p.bg('rgba(255,255,255,.9)');
    text(cx, `${KIND[kind].icon} ${CI[c].ja}${KIND[kind].place}`, 30, 4, { size: 36, maxW: Wd - 300 });
    const st = kind === 'hunt' ? `${'💛'.repeat(hits)}${'🤍'.repeat(Math.max(0, 2 - hits))}` : kind === 'fish' ? `ひっかけ ${Math.min(hits, 2)}/2　にげた ${misses}/3` : '';
    text(cx, `${st}　のこり ${Math.ceil(Math.max(0, limit))}びょう`, 30, 78, { size: 30, color: '#3d6a90' });
    text(cx, hint, 30, 130, { size: 28, maxW: Wd - 60, color: '#1f6fbf', lineH: 1.9 });
    p.button('quit', Wd - 250, 18, 230, 90, '✕ やめる', { size: 32 });
  });
  drawHud();
  hud.onPress = id => { if (id === 'quit') app.confirm('やめて 地球儀に もどる？', 'もどる', () => app.go('globe', { c })); };
  const setHint = h => { if (hint !== h) { hint = h; drawHud(); } };
  const say = (m, t = 1.6) => { msg = m; msgT = t; msgSp.userData.redraw((cx, Wd, H) => { let fs2 = H * 0.5; cx.font = `800 ${fs2}px ${FONT}`; const mw = cx.measureText(m).width; if (mw > Wd * 0.94) { fs2 *= Wd * 0.94 / mw; cx.font = `800 ${fs2}px ${FONT}`; } cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 14; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineJoin = 'round'; cx.strokeText(m, Wd / 2, H / 2); cx.fillStyle = '#fff'; cx.fillText(m, Wd / 2, H / 2); }); msgSp.visible = true; };
  const msgSp = spriteOf(() => {}, 1.8, 0.18, 700); msgSp.position.set(0, hp.y + 0.15, -1.4); msgSp.visible = false; base.add(msgSp);

  const win = () => { if (over) return; over = true; phase = 'win'; app.sfx('clear'); setTimeout(() => result(true), 1100); };
  const lose = why => { if (over) return; over = true; phase = 'lose'; app.sfx('over'); markMiss(kind); setTimeout(() => result(false, why), 1100); };

  // ===== けっか
  function result(ok, why) {
    hud.mesh.visible = false; for (const o of tools) o.visible = false;
    const p = app.addPanel(new Panel('result', 1.0, 0.86, 900));
    p.mesh.position.set(0, hp.y - 0.05, -1.25); base.add(p.mesh);
    if (!ok) {
      p.draw((cx, Wd, H, q) => { q.bg('#ffffff'); text(cx, 'ざんねん…', Wd / 2, 40, { size: 60, align: 'center', color: '#2f80d0' }); text(cx, 'コツ: ' + why, 50, 220, { size: 38, maxW: Wd - 100 }); q.button('again', 40, H - 190, Wd / 2 - 60, 150, `${KIND[kind].icon} もう1回`, { kind: 'main', size: 44 }); q.button('globe', Wd / 2 + 20, H - 190, Wd / 2 - 60, 150, '🌏 地球儀へ', { size: 44 }); });
      p.onPress = id => id === 'again' ? app.go('game', { c, kind }) : app.go('globe', { c });
      return;
    }
    const r = awardCatch(c, s);
    app.sfx(r.isNew ? 'perfect' : 'ok');
    img(sp.img).then(im => p.draw((cx, Wd, H, q) => {
      q.bg('#ffffff', 40, r.isNew ? '#ffd54a' : '#9cc8ee');
      text(cx, r.isNew ? '🆕 はじめて!' : `${r.n}回め`, Wd / 2, 10, { size: 44, align: 'center', color: '#2f80d0' });
      cx.save(); cx.beginPath(); cx.arc(190, 290, 150, 0, 7); cx.fillStyle = '#fff8d8'; cx.fill(); cx.restore();
      drawFit(cx, im, 60, 160, 260, 260);
      let y = text(cx, sp.ja, 370, 130, { size: 52, maxW: Wd - 400 });
      y = text(cx, `${CI[c].ja}で ${KIND[kind].verb}! (${GROUP[sp.g]})`, 370, y + 4, { size: 28, color: '#5a7590', maxW: Wd - 400 });
      text(cx, sp.fact, 50, 470, { size: 30, maxW: Wd - 100, weight: 700 });
      q.button('again', 40, H - 160, (Wd - 120) / 3, 130, `${KIND[kind].icon} もう1回`, { size: 36 });
      q.button('summonInfo', 60 + (Wd - 120) / 3, H - 160, (Wd - 120) / 3, 130, '🪄 よびだすには', { size: 32 });
      q.button('globe', 80 + (Wd - 120) / 3 * 2, H - 160, (Wd - 120) / 3, 130, '🌏 地球儀へ', { kind: 'main', size: 36 });
    }));
    p.onPress = id => {
      if (id === 'again') app.go('game', { c, kind });
      else if (id === 'globe') app.go('globe', { c });
      else app.toast('VRを おわって「へやに よびだす」を えらぶと、部屋に 本当の 大きさで 出せるよ');
    };
    if (r.newFlags.length) setTimeout(() => flagGet(r.newFlags), 900); else checkAch();
  }
  function flagGet(list) {
    const iso = list[0];
    const p = app.addPanel(new Panel('flag', 0.9, 0.8, 900));
    p.mesh.position.set(0, hp.y, -1.0); base.add(p.mesh);
    app.sfx('star');
    img(`flags/${iso}.svg`).then(im => p.draw((cx, Wd, H, q) => {
      q.bg('#fffdf0', 40, '#ffc21a');
      text(cx, '🏳️ 国旗 ゲット!', Wd / 2, 10, { size: 52, align: 'center', color: '#c27a00' });
      drawFit(cx, im, Wd / 2 - 180, 130, 360, 240);
      text(cx, CI[iso].ja, Wd / 2, 380, { size: 48, align: 'center' });
      text(cx, CI[iso].origin, 40, 470, { size: 26, maxW: Wd - 80, weight: 700, lineH: 1.95 });
      q.button('ok', Wd / 2 - 180, H - 130, 360, 110, 'やったね!', { kind: 'main', size: 42 });
    }));
    p.onPress = () => { app.removePanel(p); if (list.length > 1) flagGet(list.slice(1)); else checkAch(); };
  }

  // ===== 道具(もつ 手に つける)
  const tools = [];
  const attach = obj => { obj.userData.tool = true; tools.push(obj); return obj; };
  let tool = null;
  const holdIn = h => { if (tool && tool.parent !== h.grip) { h.grip.add(tool); } };
  for (const h of hands) h.body.visible = false;

  // ---------------------------------------------- つかまえる(ますいじゅう)
  if (kind === 'hunt') {
    const bird = sp.g === 'tori', slow = sp.g === 'hachu';
    const real = Math.max(0.2, Math.min(4, sizeOf(sp)));
    const h0 = Math.max(0.55, Math.min(2.2, real * 0.9));
    const an = creature(sp.img, h0); base.add(an);
    const pivot = an.userData.mesh;
    const st = { x: rnd(-2, 2), z: -6, tx: 0, tz: -5, rest: 0, fly: 0, boost: 0, flip: false, sleepK: 0 };
    an.position.set(st.x, 0, st.z);
    const eyes = emojiSprite('👀', 0.4); base.add(eyes); eyes.visible = false;
    const zz = emojiSprite('💤', 0.45); base.add(zz); zz.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 48), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; base.add(ring);
    const basket = emojiSprite('🧺', 0.8); basket.visible = false; base.add(basket);
    // じゅう: 光線の 向きに あわせる(光線の 物に つける)
    const gun = attach(new THREE.Group());
    const mat = new THREE.MeshStandardMaterial({ color: 0x3d4f63, roughness: 0.5 });
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.32), mat); barrel.position.z = -0.12; gun.add(barrel);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0xffcf3f })); tip.position.z = -0.29; gun.add(tip);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.045), mat); grip.position.set(0, -0.06, 0.0); grip.rotation.x = 0.3; gun.add(grip);
    const sight = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.5 }));
    sight.rotation.x = Math.PI / 2; gun.add(sight);
    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 32), new THREE.MeshBasicMaterial({ color: 0xff3030, side: THREE.DoubleSide, depthTest: false })); reticle.renderOrder = 5; root.add(reticle);
    tool = gun;
    const darts = [];
    const dartGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), dartMat = new THREE.MeshStandardMaterial({ color: 0xbbbbbb }), puffMat = new THREE.MeshStandardMaterial({ color: 0xff6fa0 });
    let lastShot = -9, t = 0;
    const nextMove = () => {
      const ang = rnd(-0.9, 0.9), d = rnd(3.5, 7.5);
      st.tx = Math.sin(ang) * d; st.tz = -Math.cos(ang) * d; st.fly = bird ? rnd(1.2, 2.6) : 0;
    };
    nextMove();
    const center = () => an.position.clone().add(new THREE.Vector3(0, (an.userData.hh || h0) / 2 + (bird ? st.curY : 0), 0));
    st.curY = 0;
    const update = (dt, now, frame, onPanel) => {
      t += dt; if (msgT > 0) { msgT -= dt; if (msgT <= 0) msgSp.visible = false; }
      const h = app.main; holdIn(h);
      // ねらい
      const rc = app.rayOf(h);
      h.line.visible = false;
      let aimPt = null;
      const hit = rc.intersectObject(an, true)[0];
      if (hit) aimPt = hit.point; else { const ro = rc.ray; if (ro.direction.y < -0.02) { const k = -ro.origin.y / ro.direction.y; aimPt = ro.origin.clone().addScaledVector(ro.direction, k); } else aimPt = ro.origin.clone().addScaledVector(ro.direction, 15); }
      const dist = aimPt.distanceTo(rc.ray.origin);
      sight.scale.y = Math.min(dist, 12); sight.position.z = -0.29 - Math.min(dist, 12) / 2;
      reticle.position.copy(aimPt); reticle.lookAt(rc.ray.origin); reticle.visible = phase !== 'win' && !h.onPanel; const rs = Math.max(0.6, dist / 4); reticle.scale.setScalar(rs);
      if (phase === 'play') {
        limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) drawHud();
        if (limit <= 0) { say('にげられちゃった…'); lose('止まって 👀 の時に ねらって うとう'); }
        st.boost = Math.max(0, st.boost - dt);
        if (st.rest > 0) { st.rest -= dt; if (st.rest <= 0) nextMove(); }
        else {
          const dx = st.tx - an.position.x, dz = st.tz - an.position.z, d = Math.hypot(dx, dz);
          const v = (bird ? 2.6 : slow ? 0.9 : 1.6) * (st.boost > 0 ? 1.6 : 1) * (hits ? 0.7 : 1);
          if (d < 0.05) { if (Math.random() < (bird ? 0.8 : 0.6)) st.rest = st.boost > 0 ? 1.4 : hits ? 2.8 : 2.2; else nextMove(); }
          else { const m = Math.min(d, v * dt); an.position.x += dx / d * m; an.position.z += dz / d * m; st.flip = dx > 0; }
        }
        // 鳥は とんでいる 時 高く、休む 時は 地面
        const wantY = bird && st.rest <= 0 ? st.fly : 0; st.curY += (wantY - st.curY) * Math.min(1, dt * 3);
        // うつ
        if (h.down && !h.onPanel && t - lastShot > 0.6) {
          lastShot = t; app.sfx('select'); app.buzz(h, 0.6, 50);
          const o = new THREE.Vector3(); tip.getWorldPosition(o);
          const g = new THREE.Group(); const dm = new THREE.Mesh(dartGeo, dartMat); dm.rotation.x = Math.PI / 2; g.add(dm); const pf = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), puffMat); pf.position.z = 0.06; g.add(pf);
          g.position.copy(o); g.lookAt(o.clone().add(rc.ray.direction)); root.add(g);
          darts.push({ g, dir: rc.ray.direction.clone(), t: 0, done: false });
        }
      } else if (phase === 'sleep' || phase === 'win') {
        st.sleepK = Math.min(1, st.sleepK + dt * 1.2); st.curY += (0 - st.curY) * Math.min(1, dt * 2.5);
        if (phase === 'sleep' && h.down && !h.onPanel && hit) { // ねむった 生き物を つかまえる
          app.sfx('ok'); app.buzz(h, 0.8, 120); say(`${sp.ja}を つかまえた!`, 3); basket.visible = true; win();
        }
      }
      // 生き物の 見た目
      an.position.y = st.curY;
      const hpNow = app.headPos(); const look = base.worldToLocal(hpNow.clone());
      an.rotation.y = Math.atan2(look.x - an.position.x, look.z - an.position.z);
      pivot.scale.x = Math.abs(pivot.scale.x) * (st.flip ? -1 : 1);
      const hh = an.userData.hh || h0, ww = an.userData.w || h0;
      const bob = phase === 'play' && st.rest <= 0 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
      pivot.position.y = hh / 2 + bob - st.sleepK * hh * 0.3;
      pivot.rotation.z = st.sleepK * 1.35 * (st.flip ? -1 : 1);
      const top = an.position.clone().add(new THREE.Vector3(0, hh + 0.25, 0));
      eyes.visible = phase === 'play' && st.rest > 0; eyes.position.copy(top);
      ring.visible = eyes.visible; ring.position.set(an.position.x, 0.02, an.position.z); ring.scale.setScalar(Math.max(ww, hh) * 1.1);
      zz.visible = phase !== 'play' && phase !== 'lose'; zz.position.set(an.position.x + ww * 0.3, hh * 0.6 + Math.sin(t * 3) * 0.06, an.position.z);
      basket.position.set(an.position.x, 0.4, an.position.z + 0.01);
      // はりの いどう と あたり
      for (const d of darts) {
        if (d.done) continue;
        d.t += dt; d.g.position.addScaledVector(d.dir, 28 * dt);
        const cw = base.localToWorld(center());
        const rr = Math.max(hh, ww) * (st.rest > 0 ? 0.6 : 0.3); // 止まって いる時は 大きく あたる
        if (phase === 'play' && d.g.position.distanceTo(cw) < rr) {
          d.done = true; d.g.visible = false; hits++; drawHud(); app.sfx('ok'); app.buzz(h, 1, 120);
          if (hits >= 2) { phase = 'sleep'; st.rest = 0; app.sfx('land'); say('ねむった! ねらって トリガーで つかまえよう', 4); setHint('💤 ねむった 生き物を ねらって トリガーで つかまえよう'); }
          else { say('当たった! ねむく なってきた… もう1回!'); st.rest = 0; nextMove(); }
        } else if (d.t > 1.2) { d.done = true; d.g.visible = false; if (phase === 'play' && st.rest > 0 && d.g.position.distanceTo(cw) < 3) { say('はずれ! びっくりして にげた'); st.rest = 0; st.boost = 1.5; nextMove(); } }
      }
    };
    return finish(update, () => ({ game: 'hunt', phase, hits, an: base.localToWorld(center()).toArray(), rest: st.rest, mainHand: app.main.i }));
  }

  // ---------------------------------------------- つり
  if (kind === 'fish') {
    const rod = attach(new THREE.Group());
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a2a }));
    rodMesh.rotation.x = -Math.PI / 2 + 0.35; rodMesh.position.set(0, 0.22, -0.6); rod.add(rodMesh);
    const tipObj = new THREE.Object3D(); tipObj.position.set(0, 0.44, -1.21); rod.add(tipObj);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x3d4f63 })); reel.rotation.z = Math.PI / 2; reel.position.set(0.03, -0.02, 0.02); rod.add(reel);
    tool = rod;
    const floatG = new THREE.Group();
    const fTop = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff3a3a })); floatG.add(fTop);
    const fBot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff })); floatG.add(fBot);
    root.add(floatG);
    const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 12), 3));
    const fline = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff })); fline.frustumCulled = false; root.add(fline);
    const bang = emojiSprite('❗', 0.5); bang.visible = false; root.add(bang);
    const WATER = 0.0;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: 0x0a1e32, transparent: true, opacity: 0.45, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.6, 0.8, 1); shadow.visible = false; root.add(shadow);
    const ripple = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); ripple.rotation.x = -Math.PI / 2; ripple.visible = false; root.add(ripple);
    const fishImg = creature(sp.img, 0.9); fishImg.visible = false; root.add(fishImg);
    // 水の 面(写真の 水に かさなる ように うすく)
    const water = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshBasicMaterial({ color: freshWater ? 0x3c6e7a : 0x2a7fb0, transparent: true, opacity: 0.18, depthWrite: false })); water.rotation.x = -Math.PI / 2; water.position.y = WATER - 0.01; base.add(water); water.position.z = -7;
    let fp = 'ready', t = 0, wait = 0, fakes = 0, win2 = 0, gauge = 0, reelT = 15, held = false;
    const fpos = new THREE.Vector3(), fvel = new THREE.Vector3(), land = new THREE.Vector3();
    const tipW = () => { const v = new THREE.Vector3(); tipObj.getWorldPosition(v); return v; };
    const tipVel = new THREE.Vector3(); const tipHist = [];
    const gaugeP = app.addPanel(new Panel('gauge', 0.6, 0.12, 800)); gaugeP.mesh.position.set(0, hp.y - 0.35, -1.1); gaugeP.mesh.visible = false; base.add(gaugeP.mesh);
    const drawGauge = () => gaugeP.draw((cx, Wd, H, p) => { p.bg('rgba(255,255,255,.9)', 30); rrect(cx, 20, 30, Wd - 40, H - 60, 18); cx.fillStyle = '#e4eef7'; cx.fill(); rrect(cx, 20, 30, (Wd - 40) * gauge / 100, H - 60, 18); cx.fillStyle = gauge > 70 ? '#ffb020' : '#4fa3f0'; cx.fill(); });
    const startWait = () => { fp = 'wait'; wait = rnd(2.2, 4); fakes = 2; setHint('うきを 見ていてね。ぐっと しずんで ❗ が 出たら、ロッドを 上に ぐいっと ひこう'); shadow.visible = true; shadow.position.set(land.x + 1.2, WATER + 0.005, land.z + 0.5); };
    const update = (dt, now) => {
      t += dt; if (msgT > 0) { msgT -= dt; if (msgT <= 0) msgSp.visible = false; }
      const h = app.main; holdIn(h); h.line.visible = h.onPanel;
      const tp = tipW(); tipHist.push({ t: now, p: tp.clone() }); while (tipHist.length && now - tipHist[0].t > 0.12) tipHist.shift();
      if (tipHist.length > 1 && now - tipHist[0].t > 0.01) tipVel.copy(tp).sub(tipHist[0].p).divideScalar(now - tipHist[0].t);
      if (phase === 'play' && fp !== 'reel') { limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) drawHud(); if (limit <= 0) { say('きょうは つれなかった…'); lose('❗ が 出たら すぐに ロッドを 上に ひこう'); } }
      if (fp === 'ready') { // うきは ロッドの 先に ぶらさがる
        fpos.copy(tp).add(new THREE.Vector3(0, -0.35, 0));
        if (h.trig > 0.5 && !h.onPanel) held = true;
        if (held && h.trig <= 0.5) { // はなした
          held = false;
          const fwdW = base.localToWorld(new THREE.Vector3(0, 0, -1)).sub(base.position).setY(0).normalize();
          const hv = tipVel.clone().setY(0); const fwdSpeed = hv.dot(fwdW), spd = tipVel.length();
          if (spd > 1.2 && fwdSpeed > 0.4) {
            const dist = Math.max(3, Math.min(9, spd * 2.6));
            const dir = hv.lengthSq() > 0.01 ? hv.normalize() : fwdW; if (dir.dot(fwdW) < 0.5) dir.copy(fwdW);
            land.copy(app.headPos()).setY(WATER).addScaledVector(dir, dist);
            fp = 'fly'; fvel.copy(land).sub(fpos); fvel.y = 0; const T = 0.9; fvel.divideScalar(T); fvel.y = (WATER - fpos.y + 4.9 * T * T) / T; app.sfx('start'); app.buzz(h, 0.4, 60);
          } else { say('もっと ぶんっと 前に ふってね'); }
        }
      } else if (fp === 'fly') {
        fvel.y -= 9.8 * dt; fpos.addScaledVector(fvel, dt);
        if (fpos.y <= WATER) { fpos.y = WATER; fp = 'wait0'; app.sfx('land'); ripple.visible = true; ripple.position.set(fpos.x, WATER + 0.01, fpos.z); ripple.scale.setScalar(1); land.copy(fpos); startWait(); }
      } else if (fp === 'wait') {
        wait -= dt; fpos.y = WATER + Math.sin(t * 2) * 0.01;
        // さかなの かげが うきに よってくる
        shadow.position.x += (land.x - shadow.position.x) * dt * 0.5; shadow.position.z += (land.z - shadow.position.z) * dt * 0.5;
        if (fakes > 0 && wait < fakes * 0.9) { fakes--; fpos.y = WATER - 0.03; app.sfx('select'); } // ちょんちょん(まだ)
        if (wait <= 0) { fp = 'bite'; win2 = 1.5; bang.visible = true; app.sfx('ng'); app.buzz(h, 1, 200); setHint('❗ いまだ! ロッドを 上に ぐいっと ひこう'); }
      } else if (fp === 'bite') {
        win2 -= dt; fpos.y = WATER - 0.08 + Math.sin(t * 30) * 0.02;
        bang.position.set(fpos.x, WATER + 0.55, fpos.z);
        const pull = tipVel.y > 1.0 || (tipVel.y > 0.6 && tipVel.length() > 1.4);
        if (pull) {
          bang.visible = false; hits++; drawHud(); app.sfx('ok'); app.buzz(h, 1, 150);
          if (hits >= 2) { fp = 'reel'; gauge = 15; reelT = 15; gaugeP.mesh.visible = true; drawGauge(); say('かかった! ロッドを ぶんぶん ふって まきあげよう!', 3); setHint('ロッドを 上下に ぶんぶん ふって まきあげよう! ゲージを いっぱいに'); }
          else { say('ひっかけた! もう1回!'); startWait(); }
        } else if (win2 <= 0) {
          bang.visible = false; misses++; drawHud(); app.sfx('ng');
          if (misses >= 3) { say('にげられちゃった…'); shadow.visible = false; lose('❗ が 出たら すぐに ロッドを 上に ひこう'); }
          else { say('にげられた! ❗ で すぐ ひこう'); startWait(); }
        }
      } else if (fp === 'reel') {
        reelT -= dt;
        const sp2 = tipVel.length();
        gauge = Math.max(0, Math.min(100, gauge + sp2 * 22 * dt - 9 * dt)); drawGauge();
        // さかなが ちかづく
        const toMe = app.headPos().setY(WATER); const k = gauge / 100;
        fpos.lerpVectors(land, toMe.clone().lerp(land, 0.25), k); fpos.y = WATER + Math.sin(t * 25) * 0.03;
        shadow.position.set(fpos.x, WATER + 0.005, fpos.z + 0.2);
        if (Math.floor(t * 6) !== Math.floor((t - dt) * 6) && sp2 > 1) app.buzz(h, 0.3, 30);
        if (gauge >= 100) { // つりあげた!
          fp = 'jump'; gaugeP.mesh.visible = false; shadow.visible = false; fishImg.visible = true; fishImg.position.copy(fpos); app.sfx('perfect'); say(`${sp.ja}が つれた!`, 3); win();
        } else if (reelT <= 0) { gaugeP.mesh.visible = false; say('糸が きれちゃった…'); lose('かかったら ロッドを たくさん ふって まきあげよう'); }
      } else if (fp === 'jump') { // 水から とびだして 目の 前へ
        const toMe = app.headPos(); toMe.y -= 0.2; fishImg.position.lerp(toMe.clone().add(new THREE.Vector3(0, 0, 0)).lerp(fishImg.position, 0.6), dt * 2); fishImg.lookAt(app.headPos().setY(fishImg.position.y)); fpos.copy(fishImg.position);
      }
      if (ripple.visible) { ripple.scale.multiplyScalar(1 + dt * 1.5); ripple.material.opacity = Math.max(0, ripple.material.opacity - dt * 0.6); if (ripple.material.opacity <= 0) { ripple.visible = false; ripple.material.opacity = 0.8; } }
      floatG.position.copy(fpos); floatG.visible = fp !== 'jump';
      // 糸(ロッドの 先 → うき。すこし たるむ)
      const pa = lineGeo.attributes.position; const sag = fp === 'reel' || fp === 'bite' ? 0.05 : 0.4;
      for (let i = 0; i < 12; i++) { const k = i / 11; const x = tp.x + (fpos.x - tp.x) * k, y = tp.y + (fpos.y - tp.y) * k - Math.sin(k * Math.PI) * sag, z = tp.z + (fpos.z - tp.z) * k; pa.setXYZ(i, x, y, z); }
      pa.needsUpdate = true;
    };
    return finish(update, () => ({ game: 'fish', phase, fp, hits, misses, gauge: Math.round(gauge), float: fpos.toArray(), mainHand: app.main.i }));
  }

  // ---------------------------------------------- むしとり
  {
    const net = attach(new THREE.Group());
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xd9a441 })); handle.rotation.x = -Math.PI / 2; handle.position.z = -0.3; net.add(handle);
    const hoopC = new THREE.Object3D(); hoopC.position.set(0, 0, -0.87); net.add(hoopC);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.01, 8, 32), new THREE.MeshStandardMaterial({ color: 0x2f80d0 })); hoopC.add(hoop);
    const bag = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.32, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    // 輪は あみの 柄(え)を ふくむ たての 面。ふくろは よこに たれる(よこに ふって すくう)
    hoop.rotation.y = Math.PI / 2; bag.rotation.z = Math.PI / 2; bag.position.x = -0.16; hoopC.add(bag);
    tool = net;
    // 草むら 3つ と 花 5つ(手が とどく きょり)
    const bushes = [-0.7, 0, 0.7].map((a, i) => { const b = emojiSprite('🌿', 0.6); const d = 1.25; b.position.copy(W(Math.sin(a) * d, 0.32, -Math.cos(a) * d)); root.add(b); b.userData.base = b.position.clone(); return b; });
    const flowers = [-0.95, -0.45, 0.05, 0.5, 0.95].map((a, i) => {
      const d = 1.0 + (i % 2) * 0.35, y = 0.75 + ((i * 37) % 5) * 0.12;
      const f = emojiSprite(['🌼', '🌸', '🌻', '🌷', '🌺'][i], 0.26); f.position.copy(W(Math.sin(a) * d, y, -Math.cos(a) * d)); root.add(f);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, y, 6), new THREE.MeshStandardMaterial({ color: 0x4f9a3a })); stem.position.copy(f.position).setY(y / 2); root.add(stem);
      return f;
    });
    const real = sizeOf(sp);
    const bsz = Math.max(0.16, Math.min(0.32, real * 3));
    const bug = creature(sp.img, bsz); bug.visible = false; root.add(bug);
    const spark = emojiSprite('✨', 0.3); spark.visible = false; root.add(spark);
    let bp = 'find', shake = -1, shakeT = 0, t = 0, rest = 0, flyT = 0, onF = null;
    const bpos = new THREE.Vector3(), btgt = new THREE.Vector3();
    const hoopW = () => { const v = new THREE.Vector3(); hoopC.getWorldPosition(v); return v; };
    const hoopVel = new THREE.Vector3(); const hist = [];
    const flyAround = () => { const a = rnd(-1, 1), d = rnd(0.8, 1.7); btgt.copy(W(Math.sin(a) * d, rnd(0.6, 1.7), -Math.cos(a) * d)); flyT = rnd(1.5, 2.6); onF = null; };
    const update = (dt, now) => {
      t += dt; if (msgT > 0) { msgT -= dt; if (msgT <= 0) msgSp.visible = false; }
      const h = app.main; holdIn(h); h.line.visible = h.onPanel;
      // どちらの 手で もっても よい: うごいている 方の 手に あみを もたせる
      for (const o of hands) if (o.connected && o !== h && o.vel.length() > 1.5 && h.vel.length() < 0.3) app.main = o;
      const hw = hoopW(); hist.push({ t: now, p: hw.clone() }); while (hist.length && now - hist[0].t > 0.1) hist.shift();
      if (hist.length > 1 && now - hist[0].t > 0.01) hoopVel.copy(hw).sub(hist[0].p).divideScalar(now - hist[0].t);
      const swing = hoopVel.length() > 0.8;
      if (phase === 'play') { limit -= dt; if (Math.ceil(limit) !== Math.ceil(limit + dt)) drawHud(); if (limit <= 0) { say('にげられちゃった…'); lose(bp === 'find' ? 'ゆれている 草を あみで たたこう' : '花に とまった時に あみを ふろう'); } }
      if (bp === 'find') {
        shakeT -= dt;
        if (shakeT <= 0) { shake = (shake + 1 + Math.floor(Math.random() * 2)) % 3; shakeT = 2.2; app.sfx('select'); }
        bushes.forEach((b, i) => { b.position.copy(b.userData.base); if (i === shake) b.position.x += Math.sin(t * 40) * 0.025; });
        if (phase === 'play' && swing && shake >= 0 && hw.distanceTo(bushes[shake].position) < 0.38) {
          bp = 'fly'; bug.visible = true; bpos.copy(bushes[shake].position).add(new THREE.Vector3(0, 0.25, 0)); flyAround(); app.sfx('ok'); app.buzz(h, 0.6, 80);
          say('虫が とびだした! 花に とまったら あみで すくおう', 3); setHint('花に とまって ✨ が 出たら、あみを ふって すくおう');
        }
      } else if (bp === 'fly' || bp === 'rest') {
        if (bp === 'fly') {
          flyT -= dt;
          const d = btgt.clone().sub(bpos); const L = d.length();
          if (L > 0.02) bpos.addScaledVector(d, Math.min(1, (onF ? 1.6 : 1.1) * dt / L));
          bpos.y += Math.sin(t * 12) * 0.004;
          if (flyT <= 0 && !onF) { onF = pick(flowers); btgt.copy(onF.position).add(new THREE.Vector3(0, 0.08, 0)); }
          if (onF && L < 0.03) { bp = 'rest'; rest = 2.6; }
        } else { rest -= dt; if (rest <= 0) { bp = 'fly'; flyAround(); } }
        const rr = bp === 'rest' ? 0.3 : 0.17; // とまって いる時は 大きく とれる
        if (phase === 'play' && swing && hw.distanceTo(bpos) < rr) { bp = 'got'; app.sfx('ok'); app.buzz(h, 1, 150); say(`${sp.ja}を つかまえた!`, 3); win(); }
      }
      if (bp === 'got') { bpos.lerp(hw, Math.min(1, dt * 8)); }
      bug.position.copy(bpos).add(new THREE.Vector3(0, -(bug.userData.hh || bsz) / 2, 0)); bug.lookAt(app.headPos().setY(bug.position.y));
      spark.visible = bp === 'rest' && phase === 'play'; spark.position.copy(bpos).add(new THREE.Vector3(0, 0.22, 0));
    };
    return finish(update, () => ({ game: 'bug', phase, bp, shake, bush: shake >= 0 ? bushes[shake].position.toArray() : null, bug: bpos.toArray(), hoop: hoopW().toArray(), mainHand: app.main.i }));
  }

  function finish(update, dbg) {
    return { update: (dt, now, frame, onPanel) => { if (!over || phase === 'win' || phase === 'sleep') update(dt, now, frame, onPanel); else update(dt, now, frame, onPanel); }, dbg, dispose() { for (const o of tools) if (o.parent) o.parent.remove(o); for (const h of hands) { h.line.visible = true; h.body.visible = true; } } };
  }
}
// 大きさ(メートル)
function sizeOf(sp) {
  const re = /([\d.]+)(?:\s*[〜~]\s*([\d.]+))?\s*(mm|cm|m)(?![a-z])/g; let mx = 0, m;
  while ((m = re.exec(sp.size || ''))) { const v = +(m[2] || m[1]); const u = m[3] === 'mm' ? 0.001 : m[3] === 'cm' ? 0.01 : 1; mx = Math.max(mx, v * u); }
  return mx || 0.3;
}
