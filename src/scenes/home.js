// 第一面 · 在家 —— 怎么叫都叫不动；小声听不见，大声不耐烦
const { clamp, lerp, prog, ease, hash, shake, window4, noise1 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter } = require('../characters/critter');
const { L, spy, stamp, tag, maskReveal, maskDrop, fadeInOut, floorPlanks, wallClock, plant, camAt, screenAnchors } = require('./common');

const dur = 41;
const T_SHOUT = 15.6, T_MASK = 37.2;

const lines = [
  L(0.6, 'mom', '吃饭啦——', { dur: 2.2 }),
  L(3.0, 'hero', '嗯，来了。', { dur: 1.9, style: 'tiny' }),
  L(5.2, 'mom', '吃饭了！', { dur: 1.4 }),
  L(6.6, 'mom', '菜都要凉了！', { dur: 1.5 }),
  L(8.0, 'mom', '快点！', { dur: 0.9, anchor: { dx: 170, y: 400 } }),
  L(8.6, 'mom', '叫你几遍了？', { dur: 1.1, anchor: { dx: 60, y: 330 } }),
  L(9.3, 'mom', '还玩手机！', { dur: 1.1, anchor: { dx: 230, y: 285 } }),
  L(9.9, 'mom', '听见没有？', { dur: 0.9, anchor: { dx: 120, y: 230 } }),
  L(11.0, 'dad', '说了无数遍，就是不听！', { dur: 2.3 }),
  L(13.4, 'dad', '怎么叫你都叫不动！', { dur: 2.0 }),
  L(T_SHOUT, 'hero', '哎呀，我说我知道啦！', { dur: 2.6, style: 'shout' }),
  L(18.8, 'dad', '你对长辈就这么说话的？', { dur: 2.6 }),
  L(21.6, 'hero', '说一遍就好……', { dur: 2.2, style: 'tiny' }),
  L(24.0, 'mom', '啊？说什么？大点声。', { dur: 2.1 }),
  L(26.2, 'hero', '我说——说一遍就好！', { dur: 2.2 }),
  L(28.6, 'dad', '你看你，又不耐烦了。', { dur: 2.4 }),
  L(35.8, 'hero', '……呃。', { dur: 1.4, cps: 6 }),
];

// 镜头关键帧 [时间, 中心x, 中心y, 缩放]
const CAM = [
  [0, 640, 360, 1.0], [2.2, 640, 360, 1.0], [3.0, 800, 410, 1.18], [4.9, 800, 410, 1.18],
  [5.5, 420, 400, 1.2], [7.7, 420, 400, 1.2], [8.1, 640, 360, 1.0], [15.45, 640, 360, 1.0],
  [15.6, 900, 430, 1.28], [17.9, 900, 430, 1.28], [18.6, 520, 410, 1.15], [21.2, 520, 410, 1.15],
  [21.7, 880, 440, 1.35], [23.7, 880, 440, 1.35], [24.2, 620, 390, 1.06], [30.8, 620, 390, 1.06],
  [31.3, 640, 360, 1.0], [37.0, 640, 360, 1.0], [37.7, 900, 420, 1.18], [41, 900, 420, 1.22],
];

function counterValue(t) {
  if (t < 1.2) return 0;
  if (t < 5.2) return 1;
  if (t < 6.6) return 2;
  if (t < 8.0) return 3;
  if (t < 10.6) return 3 + Math.floor(Math.pow(prog(t, 8.0, 10.6), 2.2) * 96);
  return 100;
}

function room(ctx, t) {
  // 墙
  D.vgrad(ctx, [[0, '#F5E1C2'], [0.6, '#EDCFA4']], 0, 0, W, 480);
  ctx.fillStyle = '#E3C192'; ctx.fillRect(0, 400, W, 70);
  ctx.fillStyle = '#D5AE7E'; ctx.fillRect(0, 398, W, 4);
  ctx.fillStyle = '#B48A60'; ctx.fillRect(0, 468, W, 12);
  floorPlanks(ctx, 480, '#B98454', '#A57347', { shine: true });
  // 厨房门
  ctx.fillStyle = '#9C6E4A'; ctx.fillRect(58, 158, 224, 322);
  const g = ctx.createLinearGradient(0, 170, 0, 480);
  g.addColorStop(0, '#FFEBB5'); g.addColorStop(1, '#F6C878');
  ctx.fillStyle = g; ctx.fillRect(70, 170, 200, 310);
  ctx.fillStyle = '#E9B56A'; ctx.fillRect(70, 360, 200, 120);
  ctx.fillStyle = '#C8954F'; ctx.fillRect(70, 356, 200, 8);
  // 锅
  ctx.fillStyle = '#4A4A52'; ctx.fillRect(110, 322, 70, 34); ctx.fillRect(100, 318, 90, 8);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - 0.15 * i})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    const sx = 130 + i * 16;
    for (let k = 0; k <= 10; k++) { const yy = 312 - k * 8; const xx = sx + Math.sin(t * 3 + k * 0.7 + i) * 5; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke();
  }
  // 全家福
  ctx.fillStyle = '#8C6A4F'; ctx.fillRect(398, 168, 144, 108);
  ctx.fillStyle = '#FDF6E8'; ctx.fillRect(408, 178, 124, 88);
  ctx.save(); ctx.beginPath(); ctx.rect(408, 178, 124, 88); ctx.clip();
  ctx.fillStyle = '#BFE0F2'; ctx.fillRect(408, 178, 124, 50);
  drawCritter(ctx, 438, 258, 2.6, 'mom', { t: 0, eyes: 'happy', shadow: false });
  drawCritter(ctx, 502, 258, 2.6, 'dad', { t: 0, eyes: 'happy', shadow: false });
  drawHero(ctx, 470, 262, 34, { t: 0, emo: 'happy', shadow: false });
  ctx.restore();
  // 钟
  let hh = 18, mm = 30;
  if (t > 8) { const k = prog(t, 8, 10.6); mm = 30 + ease.inOut(k) * 35; }
  if (t > 10.6) mm = 65 + (t - 10.6) * 0.3;
  hh += Math.floor(mm / 60); mm %= 60;
  wallClock(ctx, 640, 110, 34, hh, mm);
  // 窗（傍晚）
  ctx.fillStyle = '#9C7A5E'; ctx.fillRect(806, 110, 268, 200);
  const sg = ctx.createLinearGradient(0, 120, 0, 300);
  sg.addColorStop(0, '#F7A072'); sg.addColorStop(0.6, '#FBC490'); sg.addColorStop(1, '#FFE0B0');
  ctx.fillStyle = sg; ctx.fillRect(818, 122, 244, 176);
  ctx.fillStyle = '#E08A6A';
  for (let i = 0; i < 8; i++) { const bx = 818 + i * 32, bh = 30 + hash(i * 7) * 60; ctx.fillRect(bx, 298 - bh, 28, bh); }
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.beginPath(); ctx.arc(1010, 190, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9C7A5E'; ctx.fillRect(936, 122, 8, 176); ctx.fillRect(818, 206, 244, 8);
  ctx.fillRect(796, 304, 288, 12);
  // 落地灯
  ctx.fillStyle = '#6B5444'; ctx.fillRect(676, 300, 6, 290); ctx.fillRect(650, 584, 58, 8);
  D.glow(ctx, 679, 300, 160, 'rgba(255,214,140,0.35)');
  ctx.fillStyle = '#F2D29B';
  ctx.beginPath(); ctx.moveTo(646, 300); ctx.lineTo(712, 300); ctx.lineTo(698, 250); ctx.lineTo(660, 250); ctx.closePath(); ctx.fill();
}

function table(ctx, t) {
  ctx.fillStyle = '#7B4E33'; ctx.fillRect(418, 470, 12, 110); ctx.fillRect(590, 470, 12, 110);
  ctx.fillStyle = '#8C5A3B'; ctx.fillRect(400, 458, 220, 18);
  ctx.fillStyle = '#FBF5EA'; ctx.fillRect(404, 446, 212, 14);
  ctx.fillStyle = '#E5484D';
  for (let i = 0; i < 7; i++) ctx.fillRect(404 + i * 31, 446, 14, 14);
  const steam = 1 - prog(t, 4, 14);
  const dishes = [[450, '#F3E3C8'], [510, '#FFFFFF'], [570, '#F3E3C8']];
  dishes.forEach(([x, c], i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(x, 440, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ['#E89F4C', '#7BB662', '#D9653B'][i];
    ctx.beginPath(); ctx.ellipse(x, 436, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (steam > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * steam})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) { const yy = 428 - k * 7 * (0.4 + steam * 0.6); const xx = x + Math.sin(t * 2.5 + k * 0.8 + i * 2) * 4; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
      ctx.stroke();
    }
  });
}

function sofa(ctx, front) {
  if (!front) {
    ctx.fillStyle = '#467F7B'; ctx.beginPath(); ctx.roundRect(746, 372, 384, 120, 22); ctx.fill();
    ctx.fillStyle = '#5A9994';
    ctx.beginPath(); ctx.roundRect(770, 392, 160, 92, 16); ctx.fill();
    ctx.beginPath(); ctx.roundRect(946, 392, 160, 92, 16); ctx.fill();
    ctx.fillStyle = '#F2B66D'; ctx.beginPath(); ctx.roundRect(1060, 420, 54, 50, 10); ctx.fill();
    return;
  }
  ctx.fillStyle = '#4F8F8B'; ctx.beginPath(); ctx.roundRect(740, 498, 396, 78, 16); ctx.fill();
  ctx.fillStyle = '#3F7773'; ctx.fillRect(752, 556, 372, 20);
  ctx.fillStyle = '#467F7B';
  ctx.beginPath(); ctx.roundRect(722, 440, 56, 140, 18); ctx.fill();
  ctx.beginPath(); ctx.roundRect(1098, 440, 56, 140, 18); ctx.fill();
  ctx.fillStyle = '#3A2B22'; ctx.fillRect(760, 576, 12, 16); ctx.fillRect(1104, 576, 12, 16);
}

function phone(ctx, x, y, glowA, angle = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  D.glow(ctx, 0, -6, 60, 'rgba(150,210,255,0.45)', glowA);
  ctx.fillStyle = '#26262E'; ctx.beginPath(); ctx.roundRect(-9, -16, 18, 30, 3); ctx.fill();
  ctx.fillStyle = '#8FD0FF'; ctx.fillRect(-7, -13, 14, 22);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-5, -10, 8, 2); ctx.fillRect(-5, -6, 10, 2); ctx.fillRect(-5, -2, 6, 2);
  ctx.restore();
}

function meter(ctx, t) {
  const lt = t - 31.2;
  const a = window4(t, 31.2, 31.6, 36.6, 37.1);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const s = ease.outBack(prog(lt, 0, 0.4));
  ctx.translate(W / 2, 175); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(24,20,28,0.9)';
  ctx.beginPath(); ctx.roundRect(-330, -100, 660, 205, 18); ctx.fill();
  ctx.strokeStyle = '#FFE14D'; ctx.lineWidth = 2; ctx.stroke();
  D.text(ctx, '说话音量调节器', 0, -70, { size: 26, font: FONT.fun, color: '#FFE14D' });
  const x0 = -270, x1 = 270, y = -18;
  ctx.fillStyle = '#7D838D'; ctx.beginPath(); ctx.roundRect(x0, y - 15, (x1 - x0) / 2, 30, [15, 0, 0, 15]); ctx.fill();
  ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.roundRect(0, y - 15, (x1 - x0) / 2, 30, [0, 15, 15, 0]); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-1.5, y - 22, 3, 44);
  D.text(ctx, '小声', x0 + 30, y, { size: 18, color: '#fff' });
  D.text(ctx, '大声', x1 - 30, y, { size: 18, color: '#fff' });
  D.text(ctx, '→ 听不见', -135, y + 42, { size: 22, color: '#C9CED6' });
  D.text(ctx, '→ 不耐烦', 135, y + 42, { size: 22, color: '#FF8A8E' });
  // 指针来回寻找
  const sweep = Math.sin((lt - 0.4) * 2.4) * 0.92;
  const nx = lt < 0.4 ? x0 : sweep * 270;
  ctx.fillStyle = '#FFE14D';
  ctx.beginPath(); ctx.moveTo(nx, y - 20); ctx.lineTo(nx - 11, y - 38); ctx.lineTo(nx + 11, y - 38); ctx.closePath(); ctx.fill();
  // 中间：刚刚好？
  if (lt > 1.6) {
    const k = ease.outBack(prog(lt, 1.6, 2.0));
    ctx.save(); ctx.translate(0, y + 82); ctx.scale(k, k);
    D.text(ctx, '「刚刚好」的音量：404 未找到', 0, 0, { size: 22, font: FONT.fun, color: '#FFE14D' });
    ctx.restore();
  }
  ctx.restore();
}

module.exports = {
  parts: { room, table, sofa, phone },
  id: 'home',
  dur,
  lines,
  sfx: [
    { t: 1.2, type: 'count' }, { t: 5.2, type: 'count' }, { t: 6.6, type: 'count' },
    { t: 8.0, type: 'countRoll', dur: 2.6 },
    { t: 10.6, type: 'ding' },
    { t: T_SHOUT, type: 'scratch' }, { t: T_SHOUT + 0.05, type: 'impact' },
    { t: 18.0, type: 'crow' },
    { t: 31.2, type: 'pop' }, { t: 32.8, type: 'error' },
    { t: T_MASK + 0.3, type: 'maskDrop' }, { t: T_MASK + 0.9, type: 'stamp' },
  ],
  music: { stopAt: T_SHOUT },
  draw(ctx, t) {
    const sh = shake(t, T_SHOUT, 0.7, 14);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    const cam = camAt(t, CAM);
    cam.apply(ctx);

    room(ctx, t);
    table(ctx, t);
    sofa(ctx, false);

    // ---- 爸爸妈妈 ----
    const angryLevel = prog(t, 5, 10);
    const shocked = t > T_SHOUT && t < 18.6;
    const lean = ease.inOut(window4(t, 23.8, 24.3, 26.0, 26.6)) * 0.16;
    // 爸爸：10.0s 从厨房走出
    if (t > 10.0) {
      const wk = prog(t, 10.0, 11.0);
      const dx = lerp(170, 330, ease.out(wk));
      drawCritter(ctx, dx, 562, 8.2, 'dad', {
        t, walk: wk < 1 ? t * 2.2 : null, seed: 2, lean,
        eyes: shocked ? 'wide' : t > 18.6 ? 'angry' : 'angry', look: 1,
        arms: t > 18.8 && t < 21.4 ? { R: { len: 3, dy: -1 } } : t > 13.4 && t < 15.4 ? { R: { dy: -2 + Math.sin(t * 10) * 0.5 } } : undefined,
        mouth: (t > 11 && t < 15.4) || (t > 18.8 && t < 21.4) || (t > 28.6 && t < 31) ? 'open' : null,
        alpha: clamp((t - 10.0) / 0.3),
      });
    }
    const momTalking = lines.some((l) => l.who === 'mom' && t > l.t && t < l.t + l.dur - 0.5);
    drawCritter(ctx, 190, 560, 8.2, 'mom', {
      t, seed: 1, lean,
      eyes: shocked ? 'wide' : t > 28.6 && t < 33 ? 'sad' : t > 24 && t < 26.2 ? 'normal' : angryLevel > 0.6 && t < T_SHOUT ? 'angry' : 'normal',
      look: 1, arms: momTalking ? { R: { dy: -2 + Math.sin(t * 8) * 0.6 } } : undefined,
      mouth: momTalking ? (t < 8 ? 'open' : 'shout') : null,
    });

    // ---- 主角 ----
    let pose = 'phone', emo = 'normal', lookY = 1, look = 0, jump = 0, anger = false, sweat = 0;
    if (t > 9 && t < T_SHOUT) { emo = 'tired'; sweat = prog(t, 12.5, 13.2); }
    if (t >= T_SHOUT && t < 18.2) {
      pose = 'jump'; emo = 'shout'; anger = true;
      jump = Math.sin(clamp((t - T_SHOUT) / 0.5) * Math.PI) * 40 + (t - T_SHOUT < 0.5 ? 0 : 8);
    }
    if (t >= 18.2) { pose = 'idle'; lookY = 0; look = -0.8; }
    if (t >= 18.2 && t < 21.4) emo = t < 18.8 ? 'angry' : 'surprised';
    if (t >= 21.4 && t < 24.0) emo = 'small';
    if (t >= 24.0 && t < 26.2) emo = 'tired';
    if (t >= 26.2 && t < 28.6) { emo = 'angry'; anger = t < 27.4; }
    if (t >= 28.6) { emo = t < 30 ? 'surprised' : 'tired'; sweat = prog(t, 30, 30.6); }
    if (t >= 35.6) emo = 'blank';
    const mask = t > T_MASK ? maskDrop(t - T_MASK, 'thorn', 0.3) : null;
    const heroX = 930, heroY = 506;
    const a = drawHero(ctx, heroX, heroY, 120, { t, pose, emo, look, lookY, jump, anger, sweat, mask, seed: 7 });
    if (pose === 'phone') phone(ctx, (a.handL.x + a.handR.x) / 2, (a.handL.y + a.handR.y) / 2 - 4, 1);
    else {
      // 手机被丢到沙发上
      const k = ease.outBounce(prog(t, T_SHOUT, T_SHOUT + 0.8));
      phone(ctx, lerp(930, 1010, k), lerp(450, 492, k), 0.5, k * 1.4);
    }
    sofa(ctx, true);
    if (t > 3.9 && t < 5.6) tag(ctx, '（并没有动）', heroX, heroY + 50, { size: 18, alpha: window4(t, 3.9, 4.2, 5.2, 5.6) });

    // 大吼特效：放射线
    if (t > T_SHOUT && t < T_SHOUT + 1.2) {
      const k = prog(t, T_SHOUT, T_SHOUT + 1.2);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#2B2622'; ctx.lineWidth = 3;
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + hash(i) * 0.1;
        const r0 = 120 + hash(i * 3) * 40 + k * 60, r1 = r0 + 60 + hash(i * 5) * 80;
        ctx.beginPath(); ctx.moveTo(heroX + Math.cos(ang) * r0, 440 + Math.sin(ang) * r0); ctx.lineTo(heroX + Math.cos(ang) * r1, 440 + Math.sin(ang) * r1); ctx.stroke();
      }
      ctx.restore();
    }

    // ---- 彩蛋 Clawd：盆栽后面 ----
    let peek = ease.out(prog(t, 1.6, 2.3));
    if (t > T_SHOUT - 0.1 && t < 17.2) peek = 0.25;
    if (t > T_MASK - 0.4) peek *= 1 - prog(t, T_MASK - 0.4, T_MASK);
    spy(ctx, t, {
      x: lerp(1228, 1171, peek), y: 597, u: 2.8, peek: 1, clip: false,
      look: t < 8 ? -1 : -0.6, eyes: t > T_SHOUT - 0.1 && t < 17.2 ? 'wide' : t > 18 && t < 31 ? 'sad' : 'normal',
      sweat: t > 8 && t < 15 ? 1 : 0,
    });
    plant(ctx, 1218, 598, 0.8, t);

    // 气泡
    const anchors = {
      mom: { x: 200, y: 450, dx: 70 },
      dad: { x: 338, y: 452, dx: 80 },
      hero: { x: a.top.x - 10, y: a.top.y + 4, dx: -60 },
    };
    ctx.restore();
    D.drawLines(ctx, t, lines, screenAnchors(cam, anchors));

    // ---- 叫了几遍计数器 ----
    const n = counterValue(t);
    if (n > 0 && t < T_SHOUT + 0.2) {
      const bump = n !== counterValue(t - 0.08) ? 1.15 : 1;
      const jitter = t > 8 && t < 10.6 ? noise1(t * 30, 2) * 4 : 0;
      ctx.save();
      ctx.translate(140 + jitter, 64);
      ctx.scale(bump, bump);
      ctx.rotate(-0.06);
      const txt = n >= 100 ? '第 99+ 遍' : `第 ${n} 遍`;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.roundRect(-92, -30, 184, 60, 12); ctx.fill();
      ctx.strokeStyle = '#E5484D'; ctx.lineWidth = 3; ctx.stroke();
      D.text(ctx, txt, 0, 2, { size: 32, font: FONT.fun, color: '#E5484D' });
      ctx.restore();
    }
    // 空气突然安静
    tag(ctx, '（空气突然安静）', W / 2, 60, { size: 22, alpha: window4(t, 18.0, 18.3, 19.4, 19.8) });

    meter(ctx, t);
    maskReveal(ctx, t - T_MASK, 'thorn', { dur: dur - T_MASK + 0.6, focus: { x: camAt(t, CAM).pt(930, 450).x, y: camAt(t, CAM).pt(930, 450).y, r: 130 } });
    fadeInOut(ctx, t, dur, 0.5, 0.5);
  },
};
