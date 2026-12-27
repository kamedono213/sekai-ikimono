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
