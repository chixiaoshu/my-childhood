// 生成一套「自定义 meme 剪影」示例图，演示 type: 'image' 的目录结构
// 实际使用时，把你的 meme 剪影（透明底 PNG / 绿幕截图）按同样的文件名放进一个文件夹即可。
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');

const dir = path.join(__dirname, '../assets/hero/example');
fs.mkdirSync(path.join(dir, 'walk'), { recursive: true });

function bean(file, o = {}) {
  const c = createCanvas(300, 400);
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.save();
  g.translate(150, 390);
  g.rotate(o.tilt || 0);
  // 身体：一颗豆子
  g.beginPath(); g.ellipse(0, -150, 105 * (o.sx || 1), 150 * (o.sy || 1), 0, 0, Math.PI * 2); g.fill();
  // 呆毛
  g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = '#000';
  g.beginPath(); g.moveTo(0, -295 * (o.sy || 1)); g.quadraticCurveTo(30, -350, 60 + (o.hair || 0), -330); g.stroke();
  // 手
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 112, -120 + (o.arms || 0) * s, 22, 40, s * 0.3, 0, Math.PI * 2); g.fill(); }
  // 脚
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 45, -6 - (o.step === s ? 12 : 0), 34, 14, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
  fs.writeFileSync(file, c.toBuffer('image/png'));
}
bean(path.join(dir, 'normal.png'));
bean(path.join(dir, 'happy.png'), { sy: 1.04, arms: -40, hair: 20 });
bean(path.join(dir, 'sad.png'), { sy: 0.9, sx: 1.05, arms: 30, hair: -40 });
bean(path.join(dir, 'walk', '0001.png'), { tilt: -0.06, step: -1 });
bean(path.join(dir, 'walk', '0002.png'), { tilt: 0.06, step: 1 });
console.log('示例剪影已生成：' + dir);
