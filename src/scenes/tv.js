// 小时候电视里的公益广告 —— 它们就是我们的三观
// （致敬那个年代的公益广告，画面与文字均为原创重绘）
const { clamp, lerp, prog, ease, hash, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter } = require('../characters/critter');
const { spy, fadeInOut, camAt } = require('./common');

const dur = 38;
const SX = 392, SY = 150, SW = 456, SH = 342;
const T_ON = 0.4, T_CARDS = 4.0, CARD = 3.8, T_OUTRO = 30.6;

const CAM = [
  [0, 640, 340, 1.0], [3.4, 640, 340, 1.0], [4.2, 620, 330, 1.42], [30.2, 620, 330, 1.42], [31.4, 640, 340, 1.0], [38, 640, 345, 0.98],
];

let staticTiles = null;
function staticNoise(ctx, t, a) {
  if (!staticTiles) staticTiles = D.makeGrainTiles(4, 96);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.imageSmoothingEnabled = false;
  const tile = staticTiles[Math.floor(t * 30) % 4];
  ctx.drawImage(tile, 0, 0, SW, SH);
  ctx.restore();
}

function label(ctx, str, o = {}) {
  ctx.save();
  ctx.font = D.font(o.size || 30, FONT.fun);
  const lines = str.split('\n');
  lines.forEach((ln, i) => {
    const y = (o.y || SH - 40) - (lines.length - 1 - i) * (o.size || 30) * 1.25;
    D.text(ctx, ln, SW / 2, y, { size: o.size || 30, font: FONT.fun, color: o.color || '#FFFFFF', stroke: '#2B2622', strokeWidth: 7, n: o.n });
  });
  ctx.restore();
}

// ---------- 7 张卡片 ----------
const CARDS = [
  { // 红绿灯
    bg: '#9ED8F0', glow: '120,190,230',
    draw(ctx, lt, t) {
      D.vgrad(ctx, [[0, '#A8DDF2'], [1, '#D8F1FA']], 0, 0, SW, 230);
      ctx.fillStyle = '#6A707C'; ctx.fillRect(0, 230, SW, 112);
      ctx.fillStyle = '#F4F1E8'; for (let i = 0; i < 7; i++) ctx.fillRect(110 + i * 34, 238, 20, 70);
      ctx.fillStyle = '#C9C3B8'; ctx.fillRect(0, 222, SW, 10);
      // 红绿灯
      ctx.fillStyle = '#3E4450'; ctx.fillRect(390, 70, 8, 160); ctx.fillRect(372, 40, 44, 80);
      const green = lt > 2.0;
      ctx.fillStyle = green ? '#4A2222' : '#FF4D4D'; ctx.beginPath(); ctx.arc(394, 60, 13, 0, 7); ctx.fill();
      ctx.fillStyle = green ? '#3BE07A' : '#1E3A2A'; ctx.beginPath(); ctx.arc(394, 98, 13, 0, 7); ctx.fill();
      D.glow(ctx, 394, green ? 98 : 60, 40, green ? 'rgba(80,255,140,0.6)' : 'rgba(255,80,80,0.6)');
      const x = green ? lerp(80, 300, ease.inOut(prog(lt, 2.1, 3.6))) : 80;
      drawHero(ctx, x, 236, 66, { t, emo: green ? 'happy' : 'normal', pose: green && lt < 3.6 ? 'walk' : 'idle', walk: t * 2, look: 1, seed: 21 });
      label(ctx, '红灯停，绿灯行。', { n: (lt - 0.3) * 10 });
    },
  },
  { // 一分钱
    bg: '#FFE9B0', glow: '255,220,150',
    draw(ctx, lt, t) {
      D.vgrad(ctx, [[0, '#FFF1C9'], [1, '#FFE2A0']], 0, 0, SW, 250);
      ctx.fillStyle = '#E3C79A'; ctx.fillRect(0, 250, SW, 92);
      const picked = lt > 1.2;
      const kx = lerp(70, 250, ease.inOut(prog(lt, 1.4, 2.6)));
      if (!picked) { ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.ellipse(150, 262, 9, 4, 0, 0, 7); ctx.fill(); D.glow(ctx, 150, 260, 20, 'rgba(255,240,150,0.9)'); }
      const k = drawHero(ctx, lt < 1.2 ? lerp(70, 132, ease.out(prog(lt, 0, 1.0))) : kx, 262, 66, { t, emo: 'happy', pose: lt > 0.9 && lt < 1.3 ? 'bow' : lt > 1.4 && lt < 2.6 ? 'walk' : lt > 2.6 ? 'hold' : 'idle', walk: t * 2, look: 1, seed: 21 });
      if (picked) { const cx = lt > 2.6 ? lerp(k.handR.x + 6, 312, prog(lt, 2.7, 3.0)) : k.handR.x + 6; ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.arc(cx, k.handR.y - 4, 6, 0, 7); ctx.fill(); }
      drawCritter(ctx, 340, 262, 5.2, 'police', { t, eyes: lt > 2.9 ? 'happy' : 'normal', look: -1, arms: lt > 3.0 ? { R: { dy: -3 } } : { L: { len: 3 } }, seed: 22 });
      label(ctx, '捡到一分钱，交给警察叔叔。', { n: (lt - 0.3) * 10, size: 27 });
    },
  },
  { // 最后一滴水
    bg: '#DFF3FF', glow: '150,200,255',
    draw(ctx, lt, t) {
      D.vgrad(ctx, [[0, '#E8F6FF'], [1, '#CDE9FB']], 0, 0, SW, SH);
      ctx.fillStyle = '#9AA3AE'; ctx.fillRect(150, 40, 120, 22); ctx.fillRect(250, 40, 22, 60); ctx.fillRect(240, 92, 42, 14);
      ctx.fillStyle = '#7C8592'; ctx.fillRect(200, 26, 30, 16);
      // 水滴落下 → 变成眼泪
      const fall = ease.in(prog(lt, 0.4, 1.8));
      const eye = ease.out(prog(lt, 1.8, 2.5));
      const dy = lerp(112, 200, fall);
      ctx.fillStyle = '#4FB3FF';
      const dx = 261 - eye * 0;
      ctx.beginPath(); ctx.moveTo(dx, dy - 14); ctx.quadraticCurveTo(dx + 10, dy, dx, dy + 6); ctx.quadraticCurveTo(dx - 10, dy, dx, dy - 14); ctx.fill();
      if (eye > 0) {
        ctx.save(); ctx.globalAlpha = eye;
        ctx.strokeStyle = '#2B2622'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(180, 220); ctx.quadraticCurveTo(230, 176, 290, 220); ctx.quadraticCurveTo(230, 250, 180, 220); ctx.stroke();
        ctx.fillStyle = '#2B2622'; ctx.beginPath(); ctx.arc(234, 218, 13, 0, 7); ctx.fill();
        const td = prog(lt, 2.4, 3.6);
        ctx.fillStyle = '#4FB3FF'; ctx.beginPath(); ctx.arc(262, 230 + td * 40, 6, 0, 7); ctx.fill();
        ctx.restore();
      }
      label(ctx, '别让最后一滴水，\n成为人类的眼泪。', { n: (lt - 0.3) * 9, size: 27 });
    },
  },
  { // 排队
    bg: '#FFEFD8', glow: '255,210,170',
    draw(ctx, lt, t) {
      D.vgrad(ctx, [[0, '#FFF3E2'], [1, '#FFE6C8']], 0, 0, SW, 250);
      ctx.fillStyle = '#D9C6AA'; ctx.fillRect(0, 250, SW, 92);
      ctx.fillStyle = '#3E7FB6'; ctx.fillRect(40, 120, 6, 132); ctx.fillRect(22, 100, 44, 30);
      D.text(ctx, '站', 44, 116, { size: 18, font: FONT.fun, color: '#fff' });
      const kids = [
        (x) => drawHero(ctx, x, 262, 58, { t, emo: 'happy', look: -1, seed: 21 }),
        (x) => drawCritter(ctx, x, 262, 3.6, 'xiaolan', { t, eyes: 'happy', look: -1, seed: 23 }),
        (x) => drawCritter(ctx, x, 262, 3.8, 'clawd', { t, eyes: 'normal', look: -1, seed: 24 }), // 彩蛋：Clawd 也在排队
        (x) => drawCritter(ctx, x, 262, 3.6, 'auntie', { t, eyes: 'happy', look: -1, seed: 25, color: '#E9A6C9', shade: '#D18CB0' }),
      ];
      kids.forEach((f, i) => f(88 + i * 62));
      // 公交车
      const bx = lerp(SW + 20, 190, ease.out(prog(lt, 1.6, 2.8)));
      ctx.fillStyle = '#F2A65A'; ctx.beginPath(); ctx.roundRect(bx, 170, 300, 86, 12); ctx.fill();
      ctx.fillStyle = '#BFE4F5'; for (let i = 0; i < 5; i++) ctx.fillRect(bx + 16 + i * 54, 184, 42, 30);
      ctx.fillStyle = '#2B2622'; ctx.beginPath(); ctx.arc(bx + 60, 258, 14, 0, 7); ctx.arc(bx + 240, 258, 14, 0, 7); ctx.fill();
      label(ctx, '排好队，不推也不挤。', { n: (lt - 0.3) * 10 });
    },
  },
  { // 妈妈，洗脚
    bg: '#FBE3D0', glow: '255,190,150',
    draw(ctx, lt, t) {
      D.vgrad(ctx, [[0, '#FCE9D8'], [1, '#F4D2B6']], 0, 0, SW, 250);
      ctx.fillStyle = '#C99A73'; ctx.fillRect(0, 250, SW, 92);
      ctx.fillStyle = '#8C5A3B'; ctx.fillRect(330, 218, 70, 12); ctx.fillRect(338, 230, 8, 30); ctx.fillRect(384, 230, 8, 30);
      drawCritter(ctx, 364, 222, 4.8, 'mom', { t, eyes: lt > 2.9 ? 'happy' : 'normal', look: -1, seed: 26, tears: lt > 3.0 ? 0.6 : 0 });
      const kx = lerp(40, 260, ease.inOut(prog(lt, 0.2, 2.6)));
      const wob = Math.sin(t * 9) * 0.08 * (lt < 2.6 ? 1 : 0.2);
      const k = drawHero(ctx, kx, 262, 64, { t, emo: lt > 2.6 ? 'happy' : 'normal', pose: 'carry', lean: wob, walk: t * 2, seed: 21 });
      // 木盆
      ctx.save(); ctx.translate(kx, 250); ctx.rotate(wob);
      ctx.fillStyle = '#A0693F'; ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(34, -8); ctx.lineTo(26, 16); ctx.lineTo(-26, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6E4428'; ctx.fillRect(-32, -2, 64, 3); ctx.fillRect(-29, 8, 58, 3);
      ctx.fillStyle = '#8FD3FF'; ctx.beginPath(); ctx.ellipse(0, -8, 33, 5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); for (let j = 0; j <= 5; j++) { const yy = -14 - j * 6, xx = -8 + i * 14 + Math.sin(t * 3 + j + i) * 3; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
      ctx.restore();
      if (lt > 2.7) D.bubble(ctx, { x: kx + 10, y: 176, text: '妈妈，洗脚。', size: 20, n: (lt - 2.7) * 8, scale: ease.outBack(prog(lt, 2.7, 2.9)) });
      label(ctx, '妈妈，洗脚。', { n: (lt - 0.3) * 6, size: 32 });
    },
  },
  { // FAMILY
    bg: '#FFF6E6', glow: '255,230,190',
    draw(ctx, lt, t) {
      ctx.fillStyle = '#FFF6E6'; ctx.fillRect(0, 0, SW, SH);
      const letters = 'FAMILY';
      const words = ['Father', 'And', 'Mother', 'I', 'Love', 'You'];
      const cols = ['#E5484D', '#F28C28', '#2FA36B', '#3E7FB6', '#B993D3', '#D97757'];
      [...letters].forEach((ch, i) => {
        const k = ease.outBack(prog(lt, 0.2 + i * 0.22, 0.45 + i * 0.22));
        if (k <= 0) return;
        const x = 70 + i * 63;
        ctx.save(); ctx.translate(x, 120); ctx.scale(k, k); ctx.rotate(Math.sin(t * 2 + i) * 0.05);
        D.text(ctx, ch, 0, 0, { size: 64, font: FONT.fun, color: cols[i], stroke: '#2B2622', strokeWidth: 5 });
        ctx.restore();
        const wk = prog(lt, 1.8 + i * 0.18, 2.1 + i * 0.18);
        if (wk > 0) D.text(ctx, words[i], x, 184, { size: 17, font: FONT.fun, color: cols[i], alpha: wk });
      });
      const hk = ease.out(prog(lt, 2.6, 3.2));
      if (hk > 0) {
        drawCritter(ctx, 170, 290, 3.8, 'mom', { t, eyes: 'happy', seed: 27, alpha: hk });
        drawHero(ctx, 228, 290, 52, { t, emo: 'happy', alpha: hk, seed: 21 });
        drawCritter(ctx, 290, 290, 3.8, 'dad', { t, eyes: 'happy', seed: 28, alpha: hk });
        ctx.fillStyle = `rgba(229,72,77,${hk})`;
        ctx.save(); ctx.translate(228, 214 + Math.sin(t * 4) * 3); ctx.scale(1.1, 1.1);
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -6, -6, -16, 0, -8); ctx.bezierCurveTo(6, -16, 14, -6, 0, 6); ctx.fill();
        ctx.restore();
      }
    },
  },
  { // 诚实
    bg: '#E7F5E1', glow: '190,240,180',
    draw(ctx, lt, t) {
      ctx.fillStyle = '#EAF4E4'; ctx.fillRect(0, 0, SW, 250);
      ctx.fillStyle = '#C8B49A'; ctx.fillRect(0, 250, SW, 92);
      ctx.fillStyle = '#2E5A44'; ctx.fillRect(110, 30, 240, 120); ctx.strokeStyle = '#8C6A4F'; ctx.lineWidth = 6; ctx.strokeRect(110, 30, 240, 120);
      D.text(ctx, '诚 实', 230, 90, { size: 34, font: FONT.fun, color: '#F4F1E8' });
      // 碎花瓶
      ctx.fillStyle = '#6FA8DC';
      ctx.beginPath(); ctx.moveTo(320, 262); ctx.lineTo(336, 246); ctx.lineTo(344, 262); ctx.fill();
      ctx.beginPath(); ctx.moveTo(350, 262); ctx.lineTo(358, 240); ctx.lineTo(372, 262); ctx.fill();
      ctx.beginPath(); ctx.moveTo(380, 262); ctx.lineTo(386, 252); ctx.lineTo(396, 262); ctx.fill();
      drawHero(ctx, 190, 262, 70, { t, emo: lt > 1.0 ? 'sad' : 'surprised', pose: lt > 1.2 ? 'wave' : 'idle', look: 1, seed: 21 });
      if (lt > 1.4) D.bubble(ctx, { x: 200, y: 172, text: '是我打碎的，对不起。', size: 18, n: (lt - 1.4) * 9, scale: ease.outBack(prog(lt, 1.4, 1.6)) });
      label(ctx, '做一个诚实的好孩子。', { n: (lt - 0.3) * 10 });
    },
  },
];

// 结尾：所有道理围成一圈，中间是「三观」
function outro(ctx, lt, t) {
  D.vgrad(ctx, [[0, '#2A2238'], [1, '#14101C']], 0, 0, SW, SH);
  const items = ['红灯停', '一分钱', '一滴水', '排队', '洗脚', 'FAMILY', '诚实'];
  items.forEach((s, i) => {
    const a = (i / items.length) * Math.PI * 2 + lt * 0.3 - Math.PI / 2;
    const k = ease.outBack(prog(lt, 0.2 + i * 0.12, 0.5 + i * 0.12));
    D.text(ctx, s, SW / 2 + Math.cos(a) * 160 * k, SH / 2 + Math.sin(a) * 118 * k, { size: 20, font: FONT.fun, color: '#FFE9C7', alpha: clamp(k) });
  });
  const k = ease.out(prog(lt, 0.6, 1.4));
  D.text(ctx, '三观', SW / 2, SH / 2, { size: 64, color: '#FFD97A', alpha: k, glow: 'rgba(255,200,90,0.9)', glowBlur: 24 });
}

function screen(ctx, t) {
  ctx.save();
  ctx.translate(SX, SY);
  ctx.beginPath(); ctx.roundRect(0, 0, SW, SH, 22); ctx.clip();
  ctx.fillStyle = '#05060A'; ctx.fillRect(0, 0, SW, SH);
  let glowCol = '160,170,200', glowA = 0;
  if (t > T_ON) {
    const on = prog(t, T_ON, T_ON + 0.25);
    ctx.save();
    ctx.translate(SW / 2, SH / 2); ctx.scale(1, Math.max(0.01, on)); ctx.translate(-SW / 2, -SH / 2);
    if (t < T_CARDS) {
      ctx.fillStyle = '#DDE4F0'; ctx.fillRect(0, 0, SW, SH);
      staticNoise(ctx, t, 0.9);
      glowA = 0.5;
    } else if (t < T_OUTRO) {
      const i = Math.min(CARDS.length - 1, Math.floor((t - T_CARDS) / CARD));
      const lt = t - T_CARDS - i * CARD;
      CARDS[i].draw(ctx, lt, t);
      glowCol = CARDS[i].glow; glowA = 0.6;
      // 换台的雪花
      const sw = window4(lt, -0.01, 0, 0.12, 0.22) + window4(lt, CARD - 0.12, CARD - 0.06, CARD, CARD + 0.01);
      if (sw > 0) staticNoise(ctx, t, sw);
      // 角标
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.roundRect(12, 12, 86, 26, 6); ctx.fill();
      D.text(ctx, '公益广告', 55, 26, { size: 16, font: FONT.fun, color: '#FFFFFF' });
      D.text(ctx, '2007 · 06 · 01', SW - 16, 26, { size: 15, font: FONT.fun, color: 'rgba(255,255,255,0.85)', align: 'right' });
    } else {
      outro(ctx, t - T_OUTRO, t);
      glowCol = '255,210,140'; glowA = 0.4;
    }
    ctx.restore();
    // 扫描线
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < SH; y += 3) ctx.fillRect(0, y, SW, 1);
    // 屏幕暗角 + 玻璃高光
    const g = ctx.createRadialGradient(SW / 2, SH / 2, SH * 0.3, SW / 2, SH / 2, SH * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.ellipse(SW * 0.3, SH * 0.2, SW * 0.4, SH * 0.16, -0.2, 0, 7); ctx.fill();
  }
  ctx.restore();
  return { glowCol, glowA };
}

function tvSet(ctx, t, glow) {
  // 房间
  D.vgrad(ctx, [[0, '#1A1618'], [1, '#221C1E']], 0, 0, W, 620);
  ctx.fillStyle = '#0F0C0D'; ctx.fillRect(0, 620, W, 100);
  // 屏幕的光
  if (glow.glowA > 0) {
    D.glow(ctx, 620, 330, 620, `rgba(${glow.glowCol},${0.22 * glow.glowA})`);
    D.glow(ctx, 620, 660, 420, `rgba(${glow.glowCol},${0.12 * glow.glowA})`);
  }
  // 电视柜
  ctx.fillStyle = '#3B2B22'; ctx.fillRect(290, 556, 700, 100);
  ctx.fillStyle = '#4A372B'; ctx.fillRect(300, 570, 330, 76); ctx.fillRect(650, 570, 330, 76);
  ctx.fillStyle = '#B08A5A'; ctx.fillRect(620, 600, 6, 16); ctx.fillRect(654, 600, 6, 16);
  // 电视机身
  ctx.fillStyle = '#5A4636'; ctx.beginPath(); ctx.roundRect(350, 112, 610, 446, 26); ctx.fill();
  ctx.fillStyle = '#4A392C'; ctx.fillRect(350, 520, 610, 38);
  ctx.fillStyle = '#1A1A1E'; ctx.beginPath(); ctx.roundRect(SX - 18, SY - 18, SW + 36, SH + 36, 32); ctx.fill();
  // 旋钮 + 喇叭
  ctx.fillStyle = '#2E2520'; ctx.fillRect(880, 150, 64, 340);
  for (let i = 0; i < 2; i++) { ctx.fillStyle = '#C9B48F'; ctx.beginPath(); ctx.arc(912, 190 + i * 70, 20, 0, 7); ctx.fill(); ctx.fillStyle = '#5A4636'; ctx.fillRect(910, 172 + i * 70, 4, 18); }
  ctx.fillStyle = '#1C1714'; for (let i = 0; i < 9; i++) ctx.fillRect(890, 330 + i * 16, 44, 6);
  ctx.fillStyle = t > T_ON ? '#FF5A5F' : '#5A2020'; ctx.beginPath(); ctx.arc(912, 300, 5, 0, 7); ctx.fill();
  // 天线
  ctx.strokeStyle = '#B9BEC6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(640, 112); ctx.lineTo(548, 18); ctx.moveTo(660, 112); ctx.lineTo(770, 28); ctx.stroke();
  ctx.fillStyle = '#3B2B22'; ctx.beginPath(); ctx.ellipse(650, 110, 40, 12, 0, Math.PI, 0); ctx.fill();
}

module.exports = {
  id: 'tv',
  dur,
  vignette: 0.5,
  lines: [
    { t: 1.4, who: 'narr', text: '还记得吗？小时候，电视里的公益广告。', dur: 3 },
    { t: 31.0, who: 'narr', text: '这些，就是我们的三观。', dur: 6.5 },
    { t: 33.2, who: 'narr', text: '我们都信了。', dur: 4.3 },
    { t: 35.0, who: 'narr', text: '而且，真的照做了。', dur: 2.6 },
  ],
  sfx: [
    { t: T_ON, type: 'tvOn' }, { t: T_ON + 0.25, type: 'static', dur: T_CARDS - T_ON - 0.25 },
    ...CARDS.map((c, i) => ({ t: T_CARDS + i * CARD - 0.06, type: 'static', dur: 0.24 })),
    { t: T_CARDS + 2.0, type: 'ding' },
    { t: T_CARDS + CARD + 1.2, type: 'coin' },
    { t: T_CARDS + CARD * 2 + 1.8, type: 'drip' },
    { t: T_CARDS + CARD * 3 + 2.6, type: 'busStop' },
    { t: T_CARDS + CARD * 4 + 2.7, type: 'splash' },
    { t: T_CARDS + CARD * 6 + 0.2, type: 'crash' },
    { t: T_OUTRO, type: 'static', dur: 0.2 }, { t: T_OUTRO + 0.6, type: 'heal' },
  ],
  draw(ctx, t) {
    const cam = camAt(t, CAM);
    ctx.save();
    cam.apply(ctx);
    const glow = { glowCol: '160,170,200', glowA: 0 };
    // 先画房间再画屏幕（屏幕返回颜色用于下一帧近似；这里直接按当前卡片计算）
    let gc = '160,170,200', ga = 0;
    if (t > T_ON && t < T_CARDS) { ga = 0.5; }
    else if (t >= T_CARDS && t < T_OUTRO) { const i = Math.min(CARDS.length - 1, Math.floor((t - T_CARDS) / CARD)); gc = CARDS[i].glow; ga = 0.6; }
    else if (t >= T_OUTRO) { gc = '255,210,140'; ga = 0.4; }
    tvSet(ctx, t, { glowCol: gc, glowA: ga });
    screen(ctx, t);
    // 彩蛋 Clawd：坐在电视机顶上扶着天线
    spy(ctx, t, { x: 745, y: 112, u: 2.8, peek: 1, clip: false, look: -0.5, lookY: 1, eyes: t > T_CARDS + CARD * 4 + 2.7 && t < T_CARDS + CARD * 5 ? 'happy' : 'normal', arms: { L: { dy: -2, len: 2 } } });
    ctx.restore();
    // 旁白
    const n0 = 1.4;
    D.caption(ctx, '还记得吗？小时候，电视里的公益广告。', W / 2, 668, { size: 32, n: (t - n0) * 10, alpha: 1 - prog(t, 3.6, 4.2) });
    if (t > 31.0) {
      const a = 1 - prog(t, 37.0, 37.8);
      D.caption(ctx, '这些，就是我们的三观。', W / 2, 640, { size: 34, n: (t - 31.0) * 9, alpha: a, color: '#FFE3A3' });
      if (t > 33.2) D.caption(ctx, '我们都信了。而且，真的照做了。', W / 2, 690, { size: 30, n: (t - 33.2) * 7, alpha: a });
    }
    fadeInOut(ctx, t, dur, 0.6, 0.6);
  },
};
