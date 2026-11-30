// 第三面 · 面对朋友 —— 放开点，人生没有过不去的坎
const { clamp, lerp, prog, ease, hash, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter } = require('../characters/critter');
const { L, spy, maskReveal, maskDrop, fadeInOut, camAt, screenAnchors } = require('./common');

const dur = 33;
const T_CLEAR = 19.8, T_STAR = 23.6, T_MASK = 27.5;

const lines = [
  L(1.0, 'xl', '面试又搞砸了……', { dur: 2.4 }),
  L(3.6, 'xl', '准备了那么久，一紧张，全忘了。', { dur: 2.8 }),
  L(6.6, 'xl', '我是不是……很没用啊。', { dur: 2.6 }),
  L(9.4, 'hero', '放开点！', { dur: 1.6 }),
  L(11.2, 'hero', '人生没有过不去的坎。', { dur: 2.4 }),
  L(13.8, 'hero', '现在发挥不好，错失了机会，', { dur: 2.8 }),
  L(16.8, 'hero', '不代表以后就没有机会啊。', { dur: 2.8 }),
  L(21.2, 'xl', '……嗯！谢谢你。', { dur: 2.2 }),
];

const CAM = [
  [0, 640, 380, 1.0], [6.0, 640, 380, 1.0], [8.8, 640, 520, 1.32], [19.4, 640, 520, 1.32],
  [21.0, 640, 360, 1.0], [25.5, 640, 340, 1.0], [27.2, 650, 520, 1.25], [33, 650, 520, 1.3],
];

function backdrop(ctx, t) {
  D.vgrad(ctx, [[0, '#090E2C'], [0.65, '#1B2758'], [1, '#2B3368']], 0, 0, W, 470);
  const reveal = 0.25 + 0.75 * ease.inOut(prog(t, T_CLEAR, T_CLEAR + 2.5));
  D.stars(ctx, t, 140, { h: 440, reveal, seed: 3 });
  // 月亮
  D.glow(ctx, 1090, 110, 150, 'rgba(255,240,200,0.25)');
  ctx.fillStyle = '#FFF4D6'; ctx.beginPath(); ctx.arc(1090, 110, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,210,180,0.5)'; ctx.beginPath(); ctx.arc(1078, 100, 7, 0, 7); ctx.arc(1100, 124, 5, 0, 7); ctx.fill();
  // 流星
  if (t > T_STAR && t < T_STAR + 1.4) {
    const k = prog(t, T_STAR, T_STAR + 1.4);
    const x = lerp(200, 980, ease.out(k)), y = lerp(70, 250, ease.out(k));
    ctx.save();
    const g = ctx.createLinearGradient(x - 160, y - 37, x, y);
    g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, `rgba(255,250,230,${1 - k * 0.6})`);
    ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 160, y - 37); ctx.lineTo(x, y); ctx.stroke();
    D.glow(ctx, x, y, 30, 'rgba(255,250,220,0.8)', 1 - k * 0.5);
    ctx.restore();
  }
  // 城市天际线
  const skyline = [];
  let x = -20, i = 0;
  while (x < W + 20) { const w = 40 + hash(i * 3.3) * 70, h = 50 + hash(i * 7.7) * 140; skyline.push([x, w, h, i]); x += w + 4; i++; }
  for (const [bx, bw, bh, bi] of skyline) {
    ctx.fillStyle = bi % 2 ? '#131A3A' : '#171F45';
    ctx.fillRect(bx, 470 - bh, bw, bh);
    for (let r = 0; r < bh / 18 - 1; r++) for (let c = 0; c < bw / 14 - 1; c++) {
      const on = hash(bi * 100 + r * 10 + c) > 0.72;
      if (!on) continue;
      ctx.fillStyle = `rgba(255,214,138,${0.35 + 0.3 * hash(bi + r + c)})`;
      ctx.fillRect(bx + 6 + c * 14, 470 - bh + 8 + r * 18, 6, 8);
    }
  }
  // 河
  D.vgrad(ctx, [[0, '#14214A'], [1, '#0B1430']], 0, 470, W, 125);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let k = 0; k < 60; k++) {
    const rx = hash(k * 9.1) * W, ry = 478 + hash(k * 3.7) * 110;
    const w = 20 + hash(k) * 50 + Math.sin(t * 2 + k) * 8;
    ctx.fillStyle = `rgba(255,210,140,${0.10 + 0.08 * Math.sin(t * 3 + k)})`;
    ctx.fillRect(rx - w / 2 + Math.sin(t * 1.5 + ry) * 6, ry, w, 2);
  }
  for (let k = 0; k < 10; k++) {
    const ry = 480 + k * 11;
    const w = 50 - k * 3 + Math.sin(t * 2 + k) * 6;
    ctx.fillStyle = `rgba(255,244,214,${0.35 - k * 0.03})`;
    ctx.fillRect(1090 - w / 2 + Math.sin(t * 2.2 + k) * 4, ry, w, 3);
  }
  ctx.restore();
  // 栏杆 + 步道
  ctx.fillStyle = '#262B43'; ctx.fillRect(0, 595, W, 125);
  ctx.fillStyle = '#4A5170'; ctx.fillRect(0, 586, W, 9);
  for (let px = 20; px < W; px += 80) ctx.fillRect(px, 586, 6, 40);
  ctx.fillStyle = '#1F2338'; ctx.fillRect(0, 626, W, 4);
}

function lamp(ctx, t) {
  const x = 940;
  // 光锥
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, 300, 0, 690);
  g.addColorStop(0, 'rgba(255,214,140,0.30)'); g.addColorStop(1, 'rgba(255,214,140,0.02)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - 16, 312); ctx.lineTo(x + 16, 312); ctx.lineTo(x + 200, 690); ctx.lineTo(x - 200, 690); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3B415E'; ctx.fillRect(x - 4, 300, 8, 390); ctx.fillRect(x - 14, 684, 28, 8);
  ctx.fillStyle = '#4A5170'; ctx.beginPath(); ctx.moveTo(x - 24, 300); ctx.lineTo(x + 24, 300); ctx.lineTo(x + 14, 284); ctx.lineTo(x - 14, 284); ctx.closePath(); ctx.fill();
  D.glow(ctx, x, 310, 70, 'rgba(255,220,150,0.7)');
  ctx.fillStyle = '#FFE3A3'; ctx.fillRect(x - 12, 300, 24, 12);
}

function bench(ctx, front) {
  if (!front) {
    ctx.fillStyle = '#6B4A33';
    for (let i = 0; i < 3; i++) ctx.fillRect(450, 560 + i * 16, 360, 10);
    ctx.fillStyle = '#3B2A20'; ctx.fillRect(468, 560, 8, 90); ctx.fillRect(784, 560, 8, 90);
    return;
  }
  ctx.fillStyle = '#7B5639'; ctx.fillRect(440, 640, 380, 12);
  ctx.fillStyle = '#5E412C'; ctx.fillRect(440, 652, 380, 6);
  ctx.fillStyle = '#3B2A20'; ctx.fillRect(460, 652, 10, 40); ctx.fillRect(790, 652, 10, 40);
}

function rainCloud(ctx, x, y, t, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#6E7891';
  ctx.beginPath(); ctx.ellipse(x, y, 46, 18, 0, 0, 7); ctx.ellipse(x - 26, y - 6, 24, 18, 0, 0, 7); ctx.ellipse(x + 18, y - 14, 28, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9FD3FF';
  for (let i = 0; i < 7; i++) {
    const ph = (t * 1.6 + hash(i) ) % 1;
    ctx.globalAlpha = a * (1 - ph);
    ctx.fillRect(x - 36 + i * 12, y + 14 + ph * 56, 2, 9);
  }
  ctx.restore();
}

module.exports = {
  id: 'friend',
  dur,
  lines,
  sfx: [
    { t: T_CLEAR, type: 'sparkle' }, { t: T_CLEAR + 0.4, type: 'twinkle' },
    { t: T_STAR, type: 'shootingStar' },
    { t: T_MASK + 0.3, type: 'maskDrop' }, { t: T_MASK + 0.9, type: 'stamp' },
  ],
  draw(ctx, t) {
    const cam = camAt(t, CAM);
    ctx.save();
    cam.apply(ctx);
    backdrop(ctx, t);
    lamp(ctx, t);
    // 彩蛋 Clawd：坐在路灯顶上晃腿；流星划过时接住一颗星
    const caught = t > T_STAR + 1.1;
    spy(ctx, t, { x: 940, y: 285, u: 2.4, peek: 1, clip: false, look: t < 8.6 ? 1 : -1, lookY: t > T_CLEAR && t < 26 ? -1 : 0.5,
      eyes: t > T_CLEAR + 0.3 ? 'happy' : t > 6.6 && t < 9.4 ? 'sad' : 'normal', arms: caught ? { L: { dy: -2 }, R: { dy: -2 } } : undefined });
    if (caught) {
      ctx.save(); ctx.translate(940, 255); ctx.rotate(t * 2);
      ctx.fillStyle = '#FFE14D';
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, a = (i / 10) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      ctx.restore();
      D.glow(ctx, 940, 255, 26, 'rgba(255,230,120,0.6)');
    }
    bench(ctx, false);
    // 小蓝
    const happy = t > T_CLEAR + 0.6;
    const xlTalking = lines.some((l) => l.who === 'xl' && t > l.t && t < l.t + l.dur - 0.4);
    drawCritter(ctx, 560, 648, 7, 'xiaolan', {
      t, seed: 9, look: t > 8.6 ? 1 : 0, lookY: happy && t > T_STAR - 0.5 && t < 26 ? -1 : happy ? 0 : 0.5,
      eyes: happy ? 'happy' : t > 6.6 ? 'cry' : 'sad', tears: !happy && t > 6.6 ? 0.8 : 0, blush: happy ? 1 : 0,
      mouth: xlTalking ? (happy ? 'smile' : 'wavy') : happy ? 'smile' : null,
      squash: happy ? [1, 1 + Math.sin(t * 6) * 0.02] : [1.02, 0.96],
    });
    // 雨云 → 消散成星光
    const ca = 1 - ease.in(prog(t, T_CLEAR, T_CLEAR + 0.8));
    rainCloud(ctx, 560, 512 + Math.sin(t * 1.4) * 3, t, ca);
    if (t > T_CLEAR && t < T_CLEAR + 1.6) {
      const k = prog(t, T_CLEAR, T_CLEAR + 1.6);
      ctx.save(); ctx.fillStyle = '#FFE9A8';
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const r = 20 + k * 90; ctx.globalAlpha = 1 - k; ctx.fillRect(560 + Math.cos(a) * r, 505 + Math.sin(a) * r * 0.6 - k * 40, 3, 3); }
      ctx.restore();
    }
    // 主角：从右边走来，坐到小蓝身边
    const wk = prog(t, 6.0, 8.6);
    const hx = lerp(1360, 712, ease.out(wk));
    const walkingNow = wk > 0 && wk < 0.97;
    const heroTalking = lines.some((l) => l.who === 'hero' && t > l.t && t < l.t + l.dur);
    const mask = t > T_MASK ? maskDrop(t - T_MASK, 'sun', 0.3) : null;
    const a = drawHero(ctx, hx, 648, 112, {
      t, pose: walkingNow ? 'walk' : t > 9.4 && t < 11.2 ? 'pat' : 'idle', walk: t * 1.8, facing: -1,
      emo: t < 9.0 ? 'sad' : heroTalking || happy ? 'happy' : 'normal', look: -0.8, lookY: happy && t > T_STAR - 0.5 && t < 26 ? -1 : 0,
      rim: '#FFD9A0', mask, seed: 7,
    });
    bench(ctx, true);
    ctx.restore();
    D.drawLines(ctx, t, lines, screenAnchors(cam, {
      xl: { x: 560, y: 560, dx: -60 },
      hero: { x: a.top.x, y: a.top.y + 6, dx: 60 },
    }));
    maskReveal(ctx, t - T_MASK, 'sun', { dur: dur - T_MASK + 0.6, focus: { ...cam.pt(712, 590), r: 130 } });
    fadeInOut(ctx, t, dur, 0.6, 0.5);
  },
};
