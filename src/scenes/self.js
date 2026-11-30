// 第四面 · 对于自己 —— 凌晨两点四十七分，镜子里的自己在哭
const { clamp, lerp, prog, ease, hash, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawMask } = require('../characters/critter');
const { L, spy, maskReveal, maskDrop, fadeInOut, camAt, screenAnchors } = require('./common');

const dur = 37;
const T_MIRROR = 17.2, T_WORDS = 19.6, T_BREAK = 22.0, T_CURL = 27.0, T_MASK = 30.8;

const lines = [
  L(2.6, 'hero', '我好像……什么都做不到。', { dur: 3.0, style: 'thought', cps: 9 }),
  L(5.8, 'hero', '什么都想做，', { dur: 1.8, style: 'thought', cps: 9 }),
  L(7.6, 'hero', '什么都做不好。', { dur: 2.4, style: 'thought', cps: 9 }),
  L(10.4, 'hero', '没有任何创造力，', { dur: 2.0, style: 'thought', cps: 9 }),
  L(12.4, 'hero', '也没有想象力，', { dur: 2.0, style: 'thought', cps: 9 }),
  L(14.4, 'hero', '只想着，浪费光阴度日。', { dur: 2.8, style: 'thought', cps: 9 }),
  { t: 22.6, who: 'narr', text: '这句话，我说给了朋友，', dur: 7 },
  { t: 24.6, who: 'narr', text: '却从来没有说给自己。', dur: 5 },
];

const TODO = ['学画画', '坚持健身', '早点睡觉', '读完那本书', '学一首吉他'];

const CAM = [
  [0, 640, 360, 1.0], [2.0, 640, 360, 1.0], [3.0, 430, 420, 1.28], [7.8, 430, 420, 1.28],
  [8.6, 360, 360, 1.18], [16.6, 360, 360, 1.18], [18.6, 900, 380, 1.22], [19.2, 900, 380, 1.22],
  [20.2, 640, 360, 1.0], [26.4, 640, 360, 1.0], [27.6, 820, 520, 1.3], [37, 820, 520, 1.34],
];

function heroPos(t) {
  const k = ease.inOut(prog(t, T_MIRROR, T_MIRROR + 1.6));
  return { x: lerp(520, 800, k), walking: k > 0 && k < 1 };
}

function room(ctx, t) {
  D.vgrad(ctx, [[0, '#17131F'], [0.7, '#211A2E']], 0, 0, W, 520);
  ctx.fillStyle = '#100E16'; ctx.fillRect(0, 520, W, 200);
  ctx.fillStyle = '#1B1724'; ctx.fillRect(0, 512, W, 10);
  // 窗：雨
  const wx = 560, wy = 80, ww = 210, wh = 200;
  ctx.fillStyle = '#2A2238'; ctx.fillRect(wx - 10, wy - 10, ww + 20, wh + 20);
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  D.vgrad(ctx, [[0, '#0B1020'], [1, '#18223A']], wx, wy, ww, wh);
  ctx.fillStyle = 'rgba(255,214,138,0.25)';
  for (let i = 0; i < 6; i++) ctx.fillRect(wx + 10 + i * 34, wy + 140 + hash(i) * 30, 8, 10);
  const rain = 1 + prog(t, 24, 28) * 1.2;
  ctx.strokeStyle = 'rgba(170,190,230,0.45)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 70 * rain; i++) {
    const rx = wx + hash(i * 1.7) * ww, ph = (t * (1.6 + hash(i) * 0.8) + hash(i * 3)) % 1;
    const ry = wy + ph * (wh + 40) - 20;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 14); ctx.stroke();
  }
  // 玻璃上的水痕
  ctx.fillStyle = 'rgba(200,215,255,0.3)';
  for (let i = 0; i < 8; i++) { const rx = wx + 15 + hash(i * 5.1) * (ww - 30); const ry = wy + ((t * 0.12 * (1 + hash(i)) + hash(i * 7)) % 1) * wh; ctx.fillRect(rx, ry, 3, 6); ctx.fillRect(rx + 1, ry - 18, 1, 18); }
  ctx.restore();
  ctx.fillStyle = '#2A2238'; ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh); ctx.fillRect(wx, wy + wh / 2 - 3, ww, 6);

  // 便签：待办清单
  ctx.save();
  ctx.translate(210, 210); ctx.rotate(-0.04);
  ctx.fillStyle = '#E8D27A'; ctx.fillRect(-100, -95, 200, 196);
  ctx.fillStyle = '#CDB55E'; ctx.fillRect(-100, -95, 200, 14);
  ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.arc(0, -88, 6, 0, 7); ctx.fill();
  D.text(ctx, '今年一定要：', -84, -62, { size: 18, align: 'left', color: '#5A4A2A' });
  TODO.forEach((item, i) => {
    const y = -30 + i * 30;
    ctx.strokeStyle = '#5A4A2A'; ctx.lineWidth = 1.5; ctx.strokeRect(-84, y - 8, 14, 14);
    D.text(ctx, item, -62, y, { size: 19, align: 'left', color: '#3E3320' });
    const k = prog(t, 8.0 + i * 1.0, 8.35 + i * 1.0);
    if (k > 0) {
      ctx.strokeStyle = '#D7263D'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-88, y); ctx.lineTo(-88 + 180 * k, y + 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-84, y - 8); ctx.lineTo(-70, y + 6); ctx.moveTo(-70, y - 8); ctx.lineTo(-84, y + 6); ctx.stroke();
    }
  });
  ctx.restore();

  // 镜子
  mirrorFrame(ctx, t);
  // 书桌 + 显示器（从侧面看，屏幕朝向主角）
  ctx.fillStyle = '#2B2333'; ctx.fillRect(120, 470, 320, 16);
  ctx.fillStyle = '#211B28'; ctx.fillRect(132, 486, 12, 160); ctx.fillRect(416, 486, 12, 160);
  ctx.fillStyle = '#1A1520'; ctx.fillRect(144, 486, 140, 70);
  D.glow(ctx, 330, 390, 220, 'rgba(150,180,255,0.22)');
  ctx.fillStyle = '#0D0C12';
  ctx.beginPath(); ctx.moveTo(230, 320); ctx.lineTo(420, 300); ctx.lineTo(420, 450); ctx.lineTo(230, 440); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#C8D6FF';
  ctx.beginPath(); ctx.moveTo(240, 330); ctx.lineTo(410, 312); ctx.lineTo(410, 440); ctx.lineTo(240, 432); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8FA6E6'; ctx.beginPath(); ctx.moveTo(240, 330); ctx.lineTo(410, 312); ctx.lineTo(410, 326); ctx.lineTo(240, 344); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.transform(1, -0.105, 0, 1, 0, 0);
  D.text(ctx, '未命名.txt', 250, 364, { size: 13, align: 'left', color: '#FFFFFF' });
  if (Math.floor(t * 1.8) % 2 === 0) { ctx.fillStyle = '#2B2622'; ctx.fillRect(252, 386, 2, 16); }
  ctx.restore();
  ctx.fillStyle = '#2B2333'; ctx.fillRect(316, 450, 16, 20); ctx.fillRect(290, 464, 70, 6);
  // 台式小钟 02:47
  ctx.fillStyle = '#0D0C12'; ctx.fillRect(150, 432, 74, 38);
  D.text(ctx, '02:47', 187, 452, { size: 20, font: FONT.fun, color: '#FF4D5A', glow: 'rgba(255,77,90,0.8)', glowBlur: 8 });
  // 杯子
  ctx.fillStyle = '#5B4E6E'; ctx.fillRect(390, 444, 24, 26); ctx.strokeStyle = '#5B4E6E'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(416, 456, 7, -1.2, 1.2); ctx.stroke();
  // 椅子
  ctx.fillStyle = '#2E2638'; ctx.fillRect(470, 440, 100, 16); ctx.fillRect(560, 340, 14, 116); ctx.fillRect(478, 456, 8, 150); ctx.fillRect(556, 456, 8, 150);
}

function mirrorFrame(ctx, t) {
  const cx = 1010, cy = 300, rx = 105, ry = 170;
  ctx.save();
  ctx.fillStyle = '#6E5A82';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx + 14, ry + 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8C78A2';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx + 6, ry + 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
  D.vgrad(ctx, [[0, '#2A2540'], [1, '#1A1628']], cx - rx, cy - ry, rx * 2, ry * 2);
  // 倒影：镜中的自己
  const ta = t - T_MIRROR - 1.0;
  if (ta > 0) {
    const cryK = prog(t, 18.2, 18.8);
    drawHero(ctx, cx + 10, cy + ry - 20, 150, {
      t, emo: cryK > 0.5 ? 'cry' : 'sad', facing: -1, look: -0.6, rim: 'rgba(160,180,255,0.6)', alpha: ease.out(prog(ta, 0, 0.6)) * 0.92, shadow: false, seed: 8,
      tears: cryK,
    });
  }
  // 玻璃反光
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(200,210,255,0.10)';
  ctx.beginPath(); ctx.moveTo(cx - rx, cy - 40); ctx.lineTo(cx - rx + 60, cy - ry); ctx.lineTo(cx - rx + 100, cy - ry); ctx.lineTo(cx - rx, cy + 30); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function goldenWords(ctx, t) {
  const lt = t - T_WORDS;
  if (lt < 0 || lt > 5) return;
  const str = '放开点，人生没有过不去的坎。';
  const chars = [...str];
  ctx.save();
  ctx.font = D.font(30, FONT.body);
  const total = ctx.measureText(str).width;
  const travel = ease.out(prog(lt, 0, T_BREAK - T_WORDS));
  const x0 = lerp(-total - 20, 640 - total - 6, travel);
  // 看不见的玻璃
  const ga = window4(lt, 1.9, 2.3, 2.7, 3.6);
  if (ga > 0) {
    ctx.strokeStyle = `rgba(200,220,255,${0.5 * ga})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(650, 140); ctx.lineTo(650, 560); ctx.stroke();
    ctx.fillStyle = `rgba(200,220,255,${0.05 * ga})`; ctx.fillRect(650, 140, 26, 420);
  }
  let x = x0;
  chars.forEach((ch, i) => {
    const w = ctx.measureText(ch).width;
    const bt = lt - (T_BREAK - T_WORDS);
    let px = x, py = 300 + Math.sin(lt * 2 + i * 0.5) * 8, a = 1, rot = 0;
    if (bt > 0) {
      const seed = hash(i * 7.7);
      px += (seed - 0.6) * 140 * bt;
      py += bt * bt * 160 + (hash(i * 3.1) - 0.5) * 60 * bt;
      rot = (seed - 0.5) * 3 * bt;
      a = 1 - prog(bt, 0.4, 1.8);
    }
    ctx.save();
    ctx.globalAlpha = a * ease.out(prog(lt, 0, 0.5));
    ctx.translate(px + w / 2, py); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(255,200,90,0.9)'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFD97A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    x += w;
  });
  ctx.restore();
}

function umbrella(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.08);
  ctx.strokeStyle = '#3B3346'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.arc(-4, 30, 4, 0, Math.PI); ctx.stroke();
  ctx.fillStyle = '#5E7BBF'; ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4A63A0'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-16 + i * 16, 0, 8, Math.PI, 0); ctx.fill(); }
  ctx.restore();
}

module.exports = {
  id: 'self',
  dur,
  lines,
  vignette: 0.55,
  sfx: [
    { t: 8.0, type: 'scribble' }, { t: 9.0, type: 'scribble' }, { t: 10.0, type: 'scribble' }, { t: 11.0, type: 'scribble' }, { t: 12.0, type: 'scribble' },
    { t: 18.2, type: 'sob' },
    { t: T_WORDS, type: 'shimmer' }, { t: T_BREAK, type: 'glassBreak' },
    { t: T_MASK + 0.3, type: 'maskDrop' }, { t: T_MASK + 0.9, type: 'stamp' },
  ],
  draw(ctx, t) {
    const cam = camAt(t, CAM);
    ctx.save();
    cam.apply(ctx);
    room(ctx, t);
    // 彩蛋 Clawd：桌子底下撑着小伞，想安慰却够不着
    const waving = t > 23.6 && t < 27.5;
    spy(ctx, t, { x: 230, y: 640, u: 2.6, peek: 1, clip: false, look: 1, eyes: waving ? 'normal' : 'sad', arms: waving ? { R: { dy: -3 + Math.sin(t * 9) * 0.8 } } : undefined, tears: t > 18.4 && t < 23 ? 0.6 : 0 });
    umbrella(ctx, 222, 600, t);
    // 主角
    const hp = heroPos(t);
    let emo = t < 5.8 ? 'tired' : t < 14.4 ? 'sad' : t < T_MIRROR ? 'cry' : 'sad';
    if (t > 22.0 && t < T_CURL) emo = 'surprised';
    if (t > 23.2 && t < T_CURL) emo = 'sad';
    let a;
    if (t < T_CURL) {
      a = drawHero(ctx, hp.x, 600, 118, {
        t, emo, pose: hp.walking ? 'walk' : 'idle', walk: t * 1.6, facing: t < T_MIRROR ? -1 : 1,
        look: t < T_MIRROR ? -1 : 1, lookY: t < T_MIRROR ? 0 : -0.3, rim: '#9FB6FF', seed: 7,
      });
    } else {
      a = drawHero(ctx, 820, 640, 118, { t, pose: 'curl', emo: 'cry', rim: '#9FB6FF', facing: -1, seed: 7 });
      const m = t > T_MASK ? maskDrop(t - T_MASK, 'rain', 0.3) : null;
      if (m) { ctx.save(); ctx.globalAlpha = m.alpha; drawMask(ctx, a.head.x, a.head.y + m.dy, 3.0 * m.scale, 'rain', t); ctx.restore(); }
    }
    ctx.restore();
    goldenWords(ctx, t);
    D.drawLines(ctx, t, lines, screenAnchors(cam, { hero: { x: a.top.x - 30, y: a.top.y, dx: 70 } }));
    for (const n of lines.filter((l) => l.who === 'narr')) {
      const lt = t - n.t;
      if (lt < 0) continue;
      const fade = 1 - prog(t, 29.4, 30.4);
      D.caption(ctx, n.text, W / 2, n.t < 24 ? 96 : 148, { size: 34, n: lt * 9, alpha: fade, color: n.t < 24 ? '#FFE3A3' : '#FFF8EC' });
    }
    const fp = cam.pt(820, 600);
    maskReveal(ctx, t - T_MASK, 'rain', { dur: dur - T_MASK + 0.6, focus: { x: fp.x, y: fp.y, r: 120 } });
    fadeInOut(ctx, t, dur, 0.8, 0.6);
  },
};
