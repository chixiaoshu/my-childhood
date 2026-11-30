// 结尾：摘下面具 → 回家说一声谢谢 → 对镜子里的自己说那句话 → 致 00后
const { clamp, lerp, prog, ease, hash, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter, drawMask } = require('../characters/critter');
const { L, spy, fadeInOut, camAt, screenAnchors } = require('./common');
const home = require('./home').parts;

const dur = 46;
const A_END = 12.0, B_END = 23.4, C_END = 31.0;

const lines = [
  L(14.6, 'hero', '妈，洗脚。', { dur: 2.0 }),
  L(16.8, 'mom', '哎……你这孩子……', { dur: 2.4 }),
  L(19.4, 'hero', '还有……谢谢你们。', { dur: 2.4 }),
  L(21.6, 'dad', '……嗯。', { dur: 1.5, cps: 5 }),
  L(24.4, 'hero', '放开点。', { dur: 1.8 }),
  L(26.4, 'hero', '人生没有过不去的坎。', { dur: 2.6 }),
  L(29.2, 'refl', '嗯！', { dur: 1.6 }),
];
const NARR_A = [
  { t: 1.6, text: '所以，别丢掉它。', y: 92, end: 4.2 },
  { t: 4.4, text: '把对陌生人说的谢谢，带一句回家。', y: 92, end: 11.6 },
  { t: 8.0, text: '把对朋友说的话，也对自己说一遍。', y: 146, end: 11.6 },
];

// ---------- A：面具化成光 ----------
function partA(ctx, t) {
  D.vgrad(ctx, [[0, '#9CC3E6'], [0.45, '#FFD9B0'], [0.8, '#FFB48C'], [1, '#F59A78']], 0, 0, W, 600);
  D.glow(ctx, 640, 560, 700, 'rgba(255,240,210,0.7)');
  // 远山
  ctx.fillStyle = '#E58E76';
  ctx.beginPath(); ctx.moveTo(0, 600); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 540 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017) * 14); ctx.lineTo(W, 600); ctx.fill();
  ctx.fillStyle = '#D9786A'; ctx.fillRect(0, 590, W, 130);
  // 云 + 彩蛋 Clawd 坐在云上
  const cy = 170 + Math.sin(t * 0.8) * 5;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.ellipse(1040, cy, 80, 22, 0, 0, 7); ctx.ellipse(1080, cy - 14, 44, 24, 0, 0, 7); ctx.ellipse(1000, cy - 8, 40, 20, 0, 0, 7); ctx.fill();
  spy(ctx, t, { x: 1050, y: cy - 12, u: 2.6, peek: ease.out(prog(t, 2.0, 2.8)), look: -1, lookY: 1, eyes: t > 7 ? 'happy' : 'normal', clip: false });
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.ellipse(1040, cy + 4, 70, 14, 0, 0, 7); ctx.fill();
  // 光粒
  for (let i = 0; i < 40; i++) {
    const x = hash(i * 3.3) * W, y = 620 - ((t * 30 * (0.5 + hash(i)) + hash(i * 7) * 600) % 600);
    ctx.fillStyle = `rgba(255,250,230,${0.5 * Math.sin(t + i) * 0.5 + 0.4})`;
    ctx.fillRect(x, y, 3, 3);
  }
  // 主角 + 四张面具落下化光
  const ms = ['thorn', 'smile', 'sun', 'rain'];
  ms.forEach((m, i) => {
    const t0 = 2.6 + i * 1.0;
    const ang = t * 0.6 + (i / 4) * Math.PI * 2;
    let x = 640 + Math.cos(ang) * 190, y = 430 + Math.sin(ang) * 46;
    const fall = prog(t, t0, t0 + 1.2);
    if (fall >= 1) {
      const k = prog(t, t0 + 1.2, t0 + 2.4);
      if (k < 1) for (let j = 0; j < 12; j++) {
        const a = (j / 12) * Math.PI * 2;
        ctx.fillStyle = `rgba(255,236,170,${1 - k})`;
        ctx.fillRect(x + Math.cos(a) * k * 60, 560 - k * 80 + Math.sin(a) * k * 30, 4, 4);
      }
      return;
    }
    y = lerp(y, 560, ease.in(fall));
    ctx.save(); ctx.globalAlpha = 1 - fall * 0.5;
    ctx.translate(x, y); ctx.rotate(fall * (i % 2 ? 1 : -1) * 1.2);
    drawMask(ctx, 0, 0, 4.4, m, t);
    ctx.restore();
  });
  drawHero(ctx, 640, 596, 130, { t, emo: t < 6.4 ? 'surprised' : 'happy', lookY: -0.5, rim: '#FFF1D6', seed: 7 });
}

// ---------- B：回家 ----------
const CAM_B = [[A_END, 640, 360, 1.0], [13.6, 640, 360, 1.0], [14.4, 800, 440, 1.22], [B_END, 820, 440, 1.26]];
function partB(ctx, t) {
  const cam = camAt(t, CAM_B);
  ctx.save();
  cam.apply(ctx);
  home.room(ctx, 40);
  // 爸爸在餐桌边看报纸
  const dadSmile = t > 21.4;
  drawCritter(ctx, 340, 562, 8.2, 'dad', { t, eyes: dadSmile ? 'happy' : t > 17 ? 'wide' : 'normal', look: 1, seed: 2, mouth: dadSmile ? 'smile' : null, arms: { R: { len: 3, dy: -1 } } });
  const paperDown = ease.inOut(prog(t, 16.8, 17.4));
  ctx.save(); ctx.translate(400, 470 + paperDown * 40); ctx.rotate(-0.05);
  ctx.fillStyle = '#F2EEE4'; ctx.fillRect(-14, -40, 64, 50); ctx.fillStyle = '#B8B2A6';
  for (let i = 0; i < 5; i++) ctx.fillRect(-8, -32 + i * 8, 50, 3);
  ctx.restore();
  home.table(ctx, 40);
  home.sofa(ctx, false);
  // 彩蛋 Clawd：窗台上，感动得掉眼泪
  spy(ctx, t, { x: 1030, y: 304, u: 2.4, peek: 1, clip: false, look: -1, lookY: 1, eyes: t > 16.8 ? 'happy' : 'normal', tears: t > 17.2 ? 0.7 : 0 });
  // 妈妈坐在沙发上
  const momMoved = t > 16.8;
  drawCritter(ctx, 930, 522, 8.2, 'mom', { t, eyes: t > 17.4 ? 'happy' : momMoved ? 'wide' : 'normal', look: -1, seed: 1, tears: t > 17.6 ? 0.8 : 0, mouth: t > 16.8 && t < 19.0 ? 'o' : t > 19 ? 'smile' : null, blush: t > 17.4 ? 1 : 0 });
  home.sofa(ctx, true);
  // 主角端着洗脚水
  const wk = prog(t, 12.4, 14.4);
  const hx = lerp(140, 770, ease.out(wk));
  const wob = Math.sin(t * 9) * 0.06 * (wk < 1 ? 1 : 0.15);
  const a = drawHero(ctx, hx, 600, 118, { t, pose: 'carry', lean: wob, emo: t > 19.4 ? 'happy' : 'normal', blush: t > 19.0 ? 1 : 0, look: 1, seed: 7 });
  ctx.save(); ctx.translate(hx, 574); ctx.rotate(wob);
  ctx.fillStyle = '#A0693F'; ctx.beginPath(); ctx.moveTo(-50, -12); ctx.lineTo(50, -12); ctx.lineTo(38, 24); ctx.lineTo(-38, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6E4428'; ctx.fillRect(-47, -3, 94, 4); ctx.fillRect(-42, 12, 84, 4);
  ctx.fillStyle = '#8FD3FF'; ctx.beginPath(); ctx.ellipse(0, -12, 48, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) { ctx.beginPath(); for (let j = 0; j <= 3; j++) { const yy = -18 - j * 7, xx = (i ? 36 : -38) + Math.sin(t * 3 + j + i) * 3; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
  // 爱心
  if (t > 19.8) {
    for (let i = 0; i < 6; i++) {
      const k = ((t - 19.8) * 0.5 + i / 6) % 1;
      const x = 850 + Math.sin(i * 2 + t) * 60 + (i - 3) * 20, y = 470 - k * 200;
      ctx.save(); ctx.globalAlpha = (1 - k) * prog(t, 19.8, 20.4); ctx.translate(x, y); ctx.scale(1.4, 1.4);
      ctx.fillStyle = '#FF6B81'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -6, -6, -16, 0, -8); ctx.bezierCurveTo(6, -16, 14, -6, 0, 6); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  D.drawLines(ctx, t, lines.filter((l) => l.t < B_END), screenAnchors(cam, {
    hero: { x: a.top.x, y: a.top.y + 4, dx: -40 },
    mom: { x: 930, y: 418, dx: 60 },
    dad: { x: 340, y: 450, dx: 40 },
  }));
}

// ---------- C：对镜子里的自己说 ----------
function partC(ctx, t) {
  D.vgrad(ctx, [[0, '#2A2448'], [1, '#3B3060']], 0, 0, W, 560);
  ctx.fillStyle = '#211C38'; ctx.fillRect(0, 560, W, 160);
  D.glow(ctx, 300, 200, 420, 'rgba(170,190,255,0.18)');
  // 镜子
  const cx = 890, cy = 330, rx = 150, ry = 230;
  ctx.fillStyle = '#B89A6A'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 16, ry + 16, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
  D.vgrad(ctx, [[0, '#3A3462'], [1, '#2A2448']], cx - rx, cy - ry, rx * 2, ry * 2);
  const smile = t > 29.0;
  drawHero(ctx, cx + 20, cy + ry - 30, 190, { t, emo: smile ? 'happy' : t > 26.4 ? 'normal' : 'sad', facing: -1, look: -0.6, rim: 'rgba(255,220,170,0.7)', shadow: false, seed: 8, blush: smile ? 1 : 0 });
  if (smile) for (let i = 0; i < 8; i++) {
    const k = ((t - 29) * 0.6 + i / 8) % 1;
    ctx.fillStyle = `rgba(255,236,170,${1 - k})`;
    ctx.fillRect(cx - 100 + hash(i) * 200, cy + 120 - k * 220, 4, 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.moveTo(cx - rx, cy - 60); ctx.lineTo(cx - rx + 80, cy - ry); ctx.lineTo(cx - rx + 130, cy - ry); ctx.lineTo(cx - rx, cy + 20); ctx.closePath(); ctx.fill();
  ctx.restore();
  // 彩蛋 Clawd：从镜框下面探头
  spy(ctx, t, { x: cx + 130, y: cy + ry + 10, u: 2.6, peek: ease.out(prog(t, 25.0, 25.6)), look: -1, eyes: smile ? 'happy' : 'normal', clip: false });
  const a = drawHero(ctx, 470, 640, 190, { t, emo: t > 26.0 ? 'happy' : 'normal', look: 1, rim: '#C9D3FF', seed: 7 });
  D.drawLines(ctx, t, lines.filter((l) => l.t > B_END), {
    hero: { x: a.top.x + 20, y: a.top.y + 10, dx: 30 },
    refl: { x: cx - 10, y: cy - 30, dx: 40 },
  });
}

// ---------- D：致 00后 ----------
function partD(ctx, t) {
  const lt = t - C_END;
  D.vgrad(ctx, [[0, '#070B22'], [0.7, '#1B2350'], [1, '#3B2E55']], 0, 0, W, H);
  D.stars(ctx, t, 200, { h: 560, seed: 9 });
  D.glow(ctx, 640, 760, 600, 'rgba(255,170,120,0.25)');
  // 山坡 + 主角和 Clawd 一起看星星
  ctx.fillStyle = '#100D1E';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 670); ctx.quadraticCurveTo(640, 560, W, 670); ctx.lineTo(W, H); ctx.fill();
  drawHero(ctx, 600, 610, 64, { t, lookY: -1, rim: 'rgba(200,210,255,0.6)', shadow: false, seed: 7 });
  spy(ctx, t, { x: 668, y: 612, u: 2.2, peek: 1, clip: false, lookY: -1, look: -0.5, eyes: 'normal' });
  // 题献
  D.caption(ctx, '致', W / 2, 168, { size: 30, n: (lt - 0.4) * 6, color: '#E9DCC8' });
  D.caption(ctx, '最诚实、最纯真、心地善良的', W / 2, 232, { size: 42, n: (lt - 0.9) * 8 });
  const k = ease.outBack(prog(lt, 3.0, 3.5));
  if (k > 0) {
    ctx.save(); ctx.translate(W / 2, 320); ctx.scale(k, k);
    D.text(ctx, '00后', 0, 0, { size: 100, font: FONT.fun, color: '#FFD97A', glow: 'rgba(255,200,90,0.9)', glowBlur: 30 });
    ctx.restore();
  }
  D.caption(ctx, '愿你三观依旧，善良依旧。', W / 2, 430, { size: 34, n: (lt - 5.4) * 8 });
  D.caption(ctx, '也愿这个世界，早日配得上你。', W / 2, 484, { size: 34, n: (lt - 8.0) * 8, color: '#FFE3A3' });
}

module.exports = {
  id: 'ending',
  dur,
  lines,
  sfx: [
    { t: 3.8, type: 'sparkle' }, { t: 4.8, type: 'sparkle' }, { t: 5.8, type: 'sparkle' }, { t: 6.8, type: 'sparkle' },
    { t: 12.4, type: 'footsteps', dur: 2.0 }, { t: 14.4, type: 'splash' },
    { t: 19.8, type: 'heart' },
    { t: 29.0, type: 'sparkle' },
    { t: 34.0, type: 'impactSoft' },
  ],
  draw(ctx, t) {
    if (t < A_END) {
      partA(ctx, t);
      for (const n of NARR_A) {
        const lt = t - n.t;
        if (lt < 0) continue;
        D.caption(ctx, n.text, W / 2, n.y, { size: 36, n: lt * 9, alpha: 1 - prog(t, n.end - 0.4, n.end), shadowColor: 'rgba(120,60,40,0.55)' });
      }
      if (t < 1.2) D.fill(ctx, '#FFF1D6', 1 - ease.out(t / 1.2));
      if (t > A_END - 0.5) D.fill(ctx, '#000', prog(t, A_END - 0.5, A_END));
    } else if (t < B_END) {
      partB(ctx, t);
      if (t < A_END + 0.5) D.fill(ctx, '#000', 1 - prog(t, A_END, A_END + 0.5));
      if (t > B_END - 0.5) D.fill(ctx, '#000', prog(t, B_END - 0.5, B_END));
    } else if (t < C_END) {
      partC(ctx, t);
      if (t < B_END + 0.5) D.fill(ctx, '#000', 1 - prog(t, B_END, B_END + 0.5));
      if (t > C_END - 0.6) D.fill(ctx, '#000', prog(t, C_END - 0.6, C_END));
    } else {
      partD(ctx, t);
      if (t < C_END + 0.8) D.fill(ctx, '#000', 1 - prog(t, C_END, C_END + 0.8));
      if (t > dur - 1.4) D.fill(ctx, '#000', prog(t, dur - 1.4, dur));
    }
  },
};
