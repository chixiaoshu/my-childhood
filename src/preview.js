// 预览工具：渲染指定时间点的静帧 / 联系表（contact sheet）
//   node src/preview.js --t 12.5 --t 40          指定绝对时间
//   node src/preview.js --scene home --step 2    某个场景每 2 秒一张，拼成联系表
//   node src/preview.js --list                   列出所有场景与起止时间
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { scenes, TOTAL, sceneById } = require('./timeline');
const { renderFrame } = require('./core/frame');

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const all = (k) => args.reduce((a, v, i) => (v === k ? a.concat(args[i + 1]) : a), []);
const outDir = path.join(__dirname, '../out/preview');
fs.mkdirSync(outDir, { recursive: true });

if (args.includes('--list')) {
  for (const s of scenes) console.log(`${s.id.padEnd(10)} ${s.start.toFixed(1).padStart(6)}s → ${(s.start + s.dur).toFixed(1).padStart(6)}s  (${s.dur}s)`);
  console.log(`TOTAL ${TOTAL.toFixed(1)}s`);
  process.exit(0);
}

const w = +(get('--w') || 1280), h = +(get('--h') || 720);
let times = all('--t').map(Number);
const sid = get('--scene');
if (sid) {
  const s = sceneById(sid);
  const step = +(get('--step') || 2);
  for (let t = +(get('--from') || 0.3); t < s.dur; t += step) times.push(s.start + t);
}
const canvas = createCanvas(w, h);
const ctx = canvas.getContext('2d');
const tw = 426, th = 240, cols = 3;
const sheet = (sid || args.includes('--sheet')) ? createCanvas(tw * cols, th * Math.ceil(times.length / cols)) : null;
const sctx = sheet && sheet.getContext('2d');
times.forEach((T, i) => {
  renderFrame(ctx, T, w, h);
  if (sheet) {
    sctx.drawImage(canvas, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
    sctx.fillStyle = '#ff0'; sctx.font = '14px sans-serif';
    sctx.fillText(T.toFixed(1) + 's', (i % cols) * tw + 6, Math.floor(i / cols) * th + 16);
  } else {
    fs.writeFileSync(path.join(outDir, `t${T.toFixed(2)}.png`), canvas.toBuffer('image/png'));
  }
});
if (sheet) {
  const f = path.join(outDir, `${sid || 'sheet'}.png`);
  fs.writeFileSync(f, sheet.toBuffer('image/png'));
  console.log(f);
} else console.log(times.map((T) => path.join(outDir, `t${T.toFixed(2)}.png`)).join('\n'));
