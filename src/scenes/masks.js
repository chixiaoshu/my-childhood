// 四张面具 —— 是不同人格？还是对不同的人戴不同的面具？三观碎了吗？
const { clamp, lerp, prog, ease, hash, window4, shake } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawMask, MASK_INFO } = require('../characters/critter');
const { spy, fadeInOut } = require('./common');

const dur = 32;
const ORDER = ['thorn', 'smile', 'sun', 'rain'];
const LABEL = ['给爸妈', '给陌生人', '给朋友', '给自己'];
const XS = [256, 512, 768, 1024];
const T_CRACK = 12.2, T_MERGE = 14.6, T_HEAL = 16.8;

const NARR = [
  { t: 3.0, text: '这是我的……不同人格吗？', end: 10.2, y: 92 },
  { t: 6.4, text: '还是说，对什么样的人，就戴上什么样的面具？', end: 10.2, y: 142 },
  { t: 10.6, text: '我的三观，是不是也碎成了四块？', end: 15.4, y: 92 },
  { t: 15.8, text: '不。', end: 18.6, y: 92, size: 44 },
  { t: 16.8, text: '三观，从来没有碎。', end: 18.6, y: 148 },
];
const EXPLAIN = [
  { t: 19.0, mask: 'smile', a: '对陌生人有礼貌', b: '因为你被教得很好。' },
  { t: 22.0, mask: 'sun', a: '对朋友温柔', b: '因为你本来就善良。' },
  { t: 25.0, mask: 'thorn', a: '在家没耐心', b: '因为你知道，他们永远不会走。' },
  { t: 28.3, mask: 'rain', a: '对自己最苛刻', b: '因为你把温柔，全给了别人。' },
];

function stage(ctx, t) {
  // 幕布
  for (let x = 0; x < W; x += 40) {
    const g = ctx.createLinearGradient(x, 0, x + 40, 0);
    g.addColorStop(0, '#2A0E12'); g.addColorStop(0.5, '#3E161B'); g.addColorStop(1, '#250C10');
    ctx.fillStyle = g; ctx.fillRect(x, 0, 40, 560);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, 560);
  // 舞台地板
  D.vgrad(ctx, [[0, '#2A2129'], [1, '#141016']], 0, 560, W, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = -10; i < 20; i++) { ctx.beginPath(); ctx.moveTo(640 + i * 30, 560); ctx.lineTo(640 + i * 120, 720); ctx.stroke(); }
}

function spot(ctx, x, a, color = 'rgba(255,236,200,') {
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, color + (0.05 * a) + ')'); g.addColorStop(1, color + (0.28 * a) + ')');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - 30, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 120, 600); ctx.lineTo(x - 120, 600); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color + (0.35 * a) + ')';
  ctx.beginPath(); ctx.ellipse(x, 600, 120, 22, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function seats(ctx, t) {
  ctx.fillStyle = '#08070A';
  for (let i = 0; i < 12; i++) {
    const x = 20 + i * 108;
    ctx.beginPath(); ctx.roundRect(x, 668, 92, 70, 18); ctx.fill();
  }
}

function sanguan(ctx, t) {
  const a = window4(t, 10.4, 10.9, 30.5, 31.5);
  if (a <= 0) return;
  const crack = ease.out(prog(t, T_CRACK, T_CRACK + 0.5)) * (1 - ease.inOut(prog(t, T_HEAL, T_HEAL + 0.8)));
  const cx = 640, cy = 262, size = 104;
  const healed = t > T_HEAL + 0.4;
  const pieces = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sy] of pieces) {
    ctx.save();
    ctx.globalAlpha = a * (t < T_MERGE + 1 || healed ? 1 : 0.6);
    ctx.beginPath();
    ctx.rect(sx < 0 ? cx - 200 : cx, sy < 0 ? cy - 90 : cy, 200, 90);
    ctx.clip();
    ctx.translate(sx * crack * 36, sy * crack * 26);
    ctx.rotate(sx * sy * crack * 0.08);
    D.text(ctx, '三观', cx, cy, { size, color: healed ? '#FFD97A' : '#F3E3CC', glow: healed ? 'rgba(255,200,90,0.9)' : 'rgba(255,255,255,0.3)', glowBlur: healed ? 30 : 12 });
    ctx.restore();
  }
  if (crack > 0.05) {
    ctx.save(); ctx.globalAlpha = a * crack; ctx.strokeStyle = '#FFF'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 140, cy + 4); ctx.lineTo(cx - 40, cy - 6); ctx.lineTo(cx + 30, cy + 8); ctx.lineTo(cx + 140, cy - 2);
    ctx.moveTo(cx + 2, cy - 80); ctx.lineTo(cx - 8, cy - 20); ctx.lineTo(cx + 6, cy + 30); ctx.lineTo(cx - 4, cy + 80); ctx.stroke();
    ctx.restore();
  }
}

module.exports = {
  id: 'masks',
  dur,
  vignette: 0.55,
  lines: NARR.map((n) => ({ ...n, who: 'narr', dur: n.end - n.t })),
  sfx: [
    { t: 0.3, type: 'spotlight' }, { t: 0.8, type: 'spotlight' }, { t: 1.3, type: 'spotlight' }, { t: 1.8, type: 'spotlight' },
    { t: 10.4, type: 'shimmer' }, { t: T_CRACK, type: 'crack' }, { t: T_MERGE, type: 'whoosh' },
    { t: T_HEAL, type: 'heal' },
    { t: 19.0, type: 'chime' }, { t: 22.0, type: 'chime' }, { t: 25.0, type: 'chime' }, { t: 28.3, type: 'chime' },
  ],
  draw(ctx, t) {
    const sh = shake(t, T_CRACK, 0.5, 8);
    ctx.save(); ctx.translate(sh.x, sh.y);
    stage(ctx, t);
    const merge = ease.inOut(prog(t, T_MERGE, T_MERGE + 2.2));
    // 聚光灯
    XS.forEach((x, i) => {
      const on = prog(t, 0.3 + i * 0.5, 0.45 + i * 0.5);
      spot(ctx, lerp(x, 640, merge), on * (i === 0 || i === 3 ? 1 - merge * 0.9 : i === 1 ? 1 - merge * 0.9 : 1));
    });
    if (merge > 0.6) spot(ctx, 640, prog(merge, 0.6, 1), 'rgba(255,220,170,');
    sanguan(ctx, t);
    // 四个主角 → 合而为一
    ORDER.forEach((m, i) => {
      const on = prog(t, 0.3 + i * 0.5, 0.45 + i * 0.5);
      if (on <= 0) return;
      const x = lerp(XS[i], 640, merge);
      const keep = i === 2;
      const alpha = keep ? 1 : 1 - prog(merge, 0.75, 1);
      if (alpha <= 0) return;
      const maskOn = t < T_MERGE + 0.2;
      drawHero(ctx, x, 600, 104, {
        t: t + i * 0.7, pose: merge > 0 && merge < 1 ? 'walk' : 'idle', walk: t * 1.6, emo: t > T_HEAL ? (t > 25 && t < 31 ? 'sad' : 'normal') : 'normal',
        mask: maskOn ? { type: m } : null, alpha: alpha * on, rim: 'rgba(255,230,190,0.8)', seed: i,
        look: t > T_CRACK && t < T_MERGE ? -0.5 + i * 0.33 : 0,
      });
      if (merge < 0.2) D.text(ctx, LABEL[i], x, 640, { size: 24, color: MASK_INFO[m].color, alpha: on * (1 - merge * 5) });
    });
    // 面具飞离，绕着主角转
    if (t > T_MERGE) {
      const fly = ease.out(prog(t, T_MERGE, T_MERGE + 1.4));
      ORDER.forEach((m, i) => {
        const startX = XS[i], startY = 538;
        const ang = t * 0.45 + (i / 4) * Math.PI * 2;
        let ox = 640 + Math.cos(ang) * 330, oy = 418 + Math.sin(ang) * 40;
        let s = 4.2 + Math.sin(ang) * 0.8;
        const ex = EXPLAIN.find((e) => e.mask === m);
        const hk = ex ? window4(t, ex.t, ex.t + 0.5, ex.t + 2.6, ex.t + 3.0) : 0;
        oy = lerp(oy, 432, hk);
        s = lerp(s, 7.5, hk);
        const x = lerp(startX, lerp(ox, 640, hk), fly), y = lerp(startY, oy, fly);
        const dim = EXPLAIN.some((e) => t > e.t && t < e.t + 3.0) && hk < 0.1 ? 0.35 : 1;
        if (hk > 0) D.glow(ctx, x, y, 120 * hk, `${MASK_INFO[m].color}55`);
        ctx.save(); ctx.globalAlpha = dim * (t > 30.6 ? 1 - prog(t, 30.6, 31.6) : 1);
        drawMask(ctx, x, y, s, m, t);
        ctx.restore();
      });
    }
    // 彩蛋 Clawd：观众席里探头
    seats(ctx, t);
    spy(ctx, t, { x: 885, y: 676, u: 2.8, peek: ease.out(prog(t, 4.0, 4.8)) * (1 - 0.6 * window4(t, T_CRACK - 0.1, T_CRACK, T_CRACK + 0.6, T_CRACK + 1.2)), look: -0.5, lookY: -1, eyes: t > T_CRACK && t < T_CRACK + 1 ? 'wide' : t > T_HEAL + 0.4 ? 'happy' : 'normal' });
    ctx.restore();

    // 旁白
    for (const n of NARR) {
      const lt = t - n.t;
      if (lt < 0 || t > n.end) continue;
      const a = 1 - prog(t, n.end - 0.5, n.end);
      D.caption(ctx, n.text, W / 2, n.y, { size: n.size || 34, n: lt * 9, alpha: a });
    }
    for (const e of EXPLAIN) {
      const lt = t - e.t;
      if (lt < 0) continue;
      const end = e.t + 3.0;
      if (t > end + 0.1 && e !== EXPLAIN[EXPLAIN.length - 1]) continue;
      const a = e === EXPLAIN[EXPLAIN.length - 1] ? 1 - prog(t, 31.0, 31.8) : 1 - prog(t, end - 0.3, end);
      D.caption(ctx, e.a, W / 2, 92, { size: 38, n: lt * 12, alpha: a, color: MASK_INFO[e.mask].color });
      D.caption(ctx, '—— ' + e.b, W / 2, 146, { size: 32, n: (lt - 0.6) * 10, alpha: a });
    }
    fadeInOut(ctx, t, dur, 0.6, 0.6);
  },
};
