// PWA用アイコン: 空色の地に 地球と 生き物(つかまえる・つり・むしとり)。Playwright で 撮る
// 実行: node tools/make-icons.js
const { chromium } = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const out = path.join(__dirname, '../app/icons'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, size, pad] of [['icon-192.png', 192, 0.06], ['icon-512.png', 512, 0.06], ['maskable-512.png', 512, 0.18], ['apple-touch-icon.png', 180, 0.06]]) {
    await p.setViewportSize({ width: size, height: size });
    const u = size * (1 - pad * 2), E = "font-family:'Segoe UI Emoji','Noto Color Emoji',sans-serif;line-height:1;position:absolute";
    await p.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0"><div style="width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 35%,#e9f7ff,#6db8ee);display:grid;place-items:center">
      <div style="width:${u}px;height:${u}px;position:relative">
        <span style="${E};font-size:${u * 0.7}px;left:${u * 0.15}px;top:${u * 0.12}px">🌏</span>
        <span style="${E};font-size:${u * 0.3}px;left:${u * 0.0}px;top:${u * 0.62}px">🦁</span>
        <span style="${E};font-size:${u * 0.26}px;left:${u * 0.72}px;top:${u * 0.66}px">🐟</span>
        <span style="${E};font-size:${u * 0.24}px;left:${u * 0.72}px;top:${u * 0.0}px">🦋</span></div></div>`);
    await p.screenshot({ path: path.join(out, name), clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close(); console.log('icons written');
})();
