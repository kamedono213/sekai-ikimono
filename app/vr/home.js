// ---------- おうちに かざる(パススルーの AR で 自分の 部屋に かざる)。ひなはるコレクトVR と せかいいきもの で 同じ ファイル
// ゲームごとの ちがいは window.HOMEAPI(生き物の 一覧・もっている 数・美術品・保存場所)だけ
// 水槽を おいて 魚・海の 生き物を 入れる / 生き物を 実物大で ゆかに かざる / 美術品を かべ(や 台)に かざる
// 置けるのは もっている 数まで(部屋・水槽を 合わせて。かたづけると もどる)。名前の ふだは 光を 当てた 時だけ(12/26 かずきさん「ずっと文字が出てるの不自然」)
// おいた 場所は きろくに 残す。部屋の 目じるし(アンカー)が つかえる 時は 次も 同じ 場所に 出る。ずれたら 「📍 あわせる」
import * as THREE from '../lib/three.module.js';
import { Panel, text, creature, emojiSprite, spriteOf, img, drawFit, sizeM, rrect, FONT } from './ui.js';

const T = THREE;
const TANKS = { S: { w: 0.6, h: 0.36, d: 0.3, n: '60cm' }, M: { w: 1.2, h: 0.5, d: 0.45, n: '1m20cm' }, L: { w: 2.4, h: 0.9, d: 0.9, n: '2m40cm' } };
const STAND_H = 0.55; // 水槽の 台の 高さ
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
  const session = app.session, ref = app.renderer.xr.getReferenceSpace();
  const ANCHOR_KEY = API.key + '-home-anchor'; // 部屋の 目じるしは この 端末だけの 物(クラウドに のせない)
  // ===== 部屋の 基準(base): ここから みた 位置で きろくする
  const base = new T.Group(); root.add(base);
  let anchor = null, anchorState = 'none'; // none / restoring / ok / lost
  const canPersist = !!(session.restorePersistentAnchor);
  const savedUuid = (() => { try { return localStorage.getItem(ANCHOR_KEY); } catch (e) { return null; } })();
  if (canPersist && savedUuid && H.items.length) {
    anchorState = 'restoring';
    session.restorePersistentAnchor(savedUuid).then(a => { anchor = a; anchorState = 'ok'; }).catch(() => { anchorState = 'lost'; app.toast('へやの 目じるしが 見つからなかった。「📍 あわせる」で ならべなおしてね'); });
  } else if (H.items.length) anchorState = 'lost';
  let wantAnchor = !H.items.length || anchorState === 'lost'; // 次の コマで 今の base に 目じるしを つくる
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
  // 名前の ふだ: 小さく、光を 当てた 時だけ 出す
  const nameTag = (title, sub, col = '#ffe680') => { const s = spriteOf((c, W, Hh) => {
    c.fillStyle = 'rgba(31,51,71,.85)'; rrect(c, 4, 4, W - 8, Hh - 8, 40); c.fill();
    text(c, title, W / 2, -4, { size: 58, color: '#fff', align: 'center', maxW: W - 30 });
    text(c, sub, W / 2, 110, { size: 36, color: col, align: 'center', maxW: W - 30 });
  }, 0.34, 0.115, 1200); s.visible = false; s.renderOrder = 4; return s; };
  function build(it) {
    const g = new T.Group(); g.position.fromArray(it.p); g.rotation.y = it.r || 0; base.add(g);
    const o = { it, g, picks: [], upd: null, lab: null };
    if (it.k === 'tank') {
      const z = TANKS[it.s] || TANKS.M;
      const cab = new T.Mesh(new T.BoxGeometry(z.w + 0.04, STAND_H, z.d + 0.04), woodM); cab.position.y = STAND_H / 2; g.add(cab);
      const glass = new T.Mesh(new T.BoxGeometry(z.w, z.h, z.d), glassM); glass.position.y = STAND_H + z.h / 2; g.add(glass);
      const water = new T.Mesh(new T.BoxGeometry(z.w - 0.01, z.h * 0.88, z.d - 0.01), waterM); water.position.y = STAND_H + z.h * 0.44; g.add(water);
      const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(z.w, z.h, z.d)), new T.LineBasicMaterial({ color: 0x222222 })); edge.position.copy(glass.position); g.add(edge);
      const sand = new T.Mesh(new T.BoxGeometry(z.w - 0.01, 0.03, z.d - 0.01), sandM); sand.position.y = STAND_H + 0.015; g.add(sand);
      for (let i = 0; i < 3; i++) { const w = new T.Mesh(new T.ConeGeometry(0.015 + z.w * 0.01, z.h * (0.3 + 0.25 * i), 5), new T.MeshStandardMaterial({ color: 0x3f9a4a })); w.position.set(-z.w * 0.4 + i * 0.04, STAND_H + 0.03 + z.h * (0.15 + 0.125 * i), -z.d * 0.3); g.add(w); }
      o.picks.push(glass, cab);
      // 中の 生き物: 水槽に 入る 大きさに ちぢめる
      const fish = (it.f || []).map(id => API.sp(id)).filter(Boolean);
      const swim = fish.map((sp, i) => {
        const real = sizeM(sp.size); const fit = Math.min(real, z.w * 0.45, z.h * 0.55);
        const cr = creature(sp.img, fit); g.add(cr);
        return { cr, ph: i * 1.7, sp: 0.25 + (i % 3) * 0.08, fit, real };
      });
      o.fishInfo = swim.map((s, i) => ({ id: fish[i].id, fit: s.fit, real: s.real }));
      o.upd = (dt, t, head) => {
        for (const s of swim) {
          const a = t * s.sp + s.ph, rx = z.w / 2 - s.fit / 2 - 0.02, rz = z.d / 2 - 0.05;
          s.cr.position.set(Math.cos(a) * Math.max(0, rx), STAND_H + 0.05 + (z.h * 0.7 - s.fit) * (0.5 + 0.4 * Math.sin(a * 0.7 + s.ph)) * 0.9, Math.sin(a * 1.3) * Math.max(0, rz) * 0.6);
          const wp = new T.Vector3(); s.cr.getWorldPosition(wp); s.cr.rotation.y = Math.atan2(head.x - wp.x, head.z - wp.z) - worldYaw(g);
        }
      };
      o.lab = nameTag(`🐟 水槽 ${z.n}`, `${fish.length}/${MAX_FISH}ひき`, '#a8e4ff'); o.lab.position.y = STAND_H + z.h + 0.1; g.add(o.lab);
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
  for (const it of H.items) build(it);
  const persist = () => { API.save(); };

  // ===== 手の ふだ(左手): モード・えらぶ・ちいさく・あわせる・おわる
  const spList = () => API.sps();
  const artList = () => API.arts();
  let mode = 'sp', spI = 0, artI = 0, tankS = 'M', small = false, msg = '';
  if (arg.start) { const i = spList().findIndex(s => s.id === arg.start); if (i >= 0) spI = i; }
  let held = null; // うごかし中 { o, off }
  let align = null; // あわせる 中 { o }
  const cur = () => { const l = spList(); return l.length ? l[spI % l.length] : null; };
  const curArt = () => { const l = artList(); return l.length ? l[artI % l.length] : null; };
  let thumb = null, thumbKey = '';
  const wrist = app.addPanel(new Panel('home', 0.36, 0.3, 3000));
  wrist.mesh.position.set(0, 0.1, 0.02); wrist.mesh.rotation.x = -0.9;
  const MODES = [['sp', '🐾 生き物'], ['tank', '🐟 水槽'], ...(API.arts().length || API.hasArt ? [['art', '🖼️ 美術品']] : []), ['move', '✋ うごかす'], ['del', '🧹 かたづけ']];
  function drawWrist() {
    const k = mode === 'sp' ? (cur() ? cur().img : '') : mode === 'art' && curArt() ? curArt().img : '';
    if (k !== thumbKey) { thumbKey = k; thumb = null; if (k) img(k).then(im => { if (thumbKey === k) { thumb = im; drawWrist(); } }); }
    wrist.draw((c, W, Hh, p) => {
      p.bg('rgba(255,255,255,.95)', 30, '#2f80d0');
      const mw = (W - 20) / MODES.length;
      MODES.forEach(([id, lb], i) => p.button('m-' + id, 10 + i * mw, 10, mw - 8, 120, lb, { size: 26, kind: mode === id ? 'main' : '' }));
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
          if (isWater(sp)) text(c, '🐟→', 120, y0 + 230, { size: 26, color: '#5a7590' });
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
      } else if (mode === 'tank') {
        ['S', 'M', 'L'].forEach((s, i) => p.button('t-' + s, 20 + i * (W - 40) / 3, y0, (W - 40) / 3 - 14, 150, `${TANKS[s].n}`, { size: 34, kind: tankS === s ? 'main' : '' }));
      } else if (mode === 'move') text(c, held ? '✋ → 📍' : '✋', 20, y0, { size: 60 });
      else if (mode === 'del') text(c, '🧹', 20, y0, { size: 60 });
      if (align) text(c, '📍 1つを 本当の 場所へ → ✅', 20, y0 + 10, { size: 34, color: '#c0392b', maxW: W - 40 });
      const by = Hh - 140;
      if (mode === 'sp' || mode === 'art') p.button('small', 10, by, 300, 120, small ? '📏 ちいさく' : '📏 実物大', { size: 30, kind: small ? '' : 'main' });
      p.button('align', 320, by, 300, 120, align ? '✅ できた' : '📍 あわせる', { size: 30, kind: align ? 'main' : '' });
      p.button('exit', W - 310, by, 300, 120, '🚪 おわる', { size: 30 });
      if (msg) text(c, msg, 20, by - 60, { size: 26, color: '#c0392b', maxW: W - 40 });
    });
  }
  const say = m => { msg = m; drawWrist(); clearTimeout(say.t); say.t = setTimeout(() => { msg = ''; drawWrist(); }, 3000); };
  drawWrist();
  wrist.onPress = id => {
    if (id.startsWith('m-')) { mode = id.slice(2); held = null; drawWrist(); return; }
    if (id.startsWith('t-')) { tankS = id.slice(2); drawWrist(); return; }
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
    const { pt, nrm, obj } = hit;
    if (align) {
      if (!align.o) { if (obj) { align.o = obj; align.off = offOf(obj, pt); app.sfx('select'); } return; }
      return; // うごかしは update で
    }
    if (mode === 'move') { if (held) { held = null; persist(); app.sfx('ok'); } else if (obj) { held = { o: obj, off: offOf(obj, pt) }; app.sfx('select'); } drawWrist(); return; }
    if (mode === 'del') { if (obj) { H.items.splice(H.items.indexOf(obj.it), 1); base.remove(obj.g); objs.splice(objs.indexOf(obj), 1); persist(); app.sfx('land'); drawWrist(); } return; }
    if (mode === 'tank') { if (!pt) return; const it = { k: 'tank', s: tankS, f: [], ...toLocal(pt, faceYaw(pt)) }; add(it, h); return; }
    if (mode === 'sp') {
      const sp = cur(); if (!sp) return;
      if (left(sp.id) <= 0) { nope(h); return; } // もっている 数を ぜんぶ 置いた
      if (obj && obj.it.k === 'tank') {
        if (!isWater(sp)) { nope(h); return; }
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
    if (mode === 'sp') { const sp = cur(); if (!sp || left(sp.id) <= 0) return false; if (a.obj && a.obj.it.k === 'tank') return isWater(sp) && (a.obj.it.f || []).length < MAX_FISH; return H.items.length < MAX_ITEMS && !!a.pt && !(a.nrm && Math.abs(a.nrm.y) < 0.6); }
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
      const oh = rc.intersectObjects(meshes, false)[0];
      let pt = null, nrm = null;
      const src = hitSrc.get(h.src);
      if (src && frame) { const r = frame.getHitTestResults(src)[0]; if (r) { const pose = r.getPose(ref); if (pose) { const tp = pose.transform.position, o = pose.transform.orientation; pt = new T.Vector3(tp.x, tp.y, tp.z); nrm = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion(o.x, o.y, o.z, o.w)); } } }
      if (!pt) { const ray = rc.ray; if (ray.direction.y < -0.05) { const k = -ray.origin.y / ray.direction.y; if (k < 15) { pt = ray.origin.clone().addScaledVector(ray.direction, k); nrm = new T.Vector3(0, 1, 0); } } }
      const objHit = oh && (!pt || oh.distance <= rc.ray.origin.distanceTo(pt) + 0.05) ? oh.object.userData.home : null;
      const a = { h, pt, nrm, obj: objHit, d: objHit ? oh.distance : pt ? rc.ray.origin.distanceTo(pt) : 3 };
      if (!aim || h === app.main) aim = a;
      h.line.scale.z = a.d; h.dot.visible = !!(objHit || pt); if (objHit) h.dot.position.copy(oh.point); else if (pt) h.dot.position.copy(pt);
      if (h.down) { app.main = h; act(h, a); }
    }
    // 名前の ふだ: 光を 当てている 物だけ
    if (quietF > 0) quietF--; else if (quiet && !(aim && aim.obj === quiet)) quiet = null; // 置いた 次の コマから 見る(その コマの ねらいは まだ 置く前)
    for (const o of objs) if (o.lab) o.lab.visible = !!(aim && aim.obj === o && !held && o !== quiet);
    const ok = aim ? canPlace(aim) : true;
    retM.color.set(ok ? 0x5fd0ff : 0xff5a5a);
    reticle.visible = !!(aim && aim.pt && !aim.obj);
    if (reticle.visible) { reticle.position.copy(aim.pt).addScaledVector(aim.nrm || new T.Vector3(0, 1, 0), 0.004); reticle.lookAt(aim.pt.clone().add(aim.nrm || new T.Vector3(0, 1, 0))); }
    if (noT > 0) noT -= dt;
    noMark.visible = !!(aim && (aim.pt || aim.obj) && (!ok && (mode === 'sp' || mode === 'art') || noT > 0));
    if (noMark.visible) { noMark.position.copy(aim.obj ? aim.h.dot.position : aim.pt); noMark.position.y += 0.15; }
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
    labels: () => objs.filter(o => o.lab && o.lab.visible).length,
  };
  return {
    update,
    dbg: () => ({ small, msg, alignO: !!(align && align.o), items: H.items.length, kinds: H.items.map(i => i.k + (i.f ? ':' + i.f.length : '')), mode, anchor: anchorState, held: !!held, align: !!align, no: noMark.visible, labels: objs.filter(o => o.lab && o.lab.visible).length, fish: objs.filter(o => o.fishInfo).map(o => o.fishInfo.map(f => +f.fit.toFixed(2))), sizes: objs.filter(o => o.it.k === 'sp').map(o => +(o.picks[1].scale.y).toFixed(2)) }),
    dispose() { for (const s of hitSrc.values()) if (s) s.cancel(); if (wrist.mesh.parent) wrist.mesh.parent.remove(wrist.mesh); window.VTEST = null; },
  };
}
