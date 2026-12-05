// app/app.js を作る: 「もどる」確認 + ふりがな + 効果音(onze.ltd/reference の共通部品)+ src の本体
// VR版の 土台 app/vrbase.js(画面を もたない 部分だけ)も 作る
// 実行: node tools/assemble.js
const fs = require('fs'), path = require('path');
const REF = 'D:/onze.ltd/reference';
const rd = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const S = f => rd(path.join(__dirname, '../src', f));
const common = rd(REF + '/leave-confirm-snippet.js') + '\n' + rd(REF + '/furigana-runtime.js') + '\n' + rd(REF + '/se-snippet.js') + '\n';
const out = "'use strict';\n" + common + ['core.js', 'logic.js', 'vars.js', 'nakama.js', 'mission.js', 'map.js', 'games.js', 'games2.js', 'zukan.js', 'screens.js', 'cloud.js', 'boot.js'].map(S).join('\n');
fs.writeFileSync(path.join(__dirname, '../app/app.js'), out);
const vr = "'use strict';\n" + common + ['core.js', 'logic.js', 'vars.js', 'screens.js', 'cloud.js'].map(S).join('\n');
fs.writeFileSync(path.join(__dirname, '../app/vrbase.js'), vr);
console.log('app.js', out.length, 'vrbase.js', vr.length);
