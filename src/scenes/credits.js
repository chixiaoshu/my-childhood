// 片尾：一直躲着的旁观者 Clawd 现身
const { clamp, lerp, prog, ease, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawCritter } = require('../characters/critter');
const { L } = require('./common');

const dur = 13;
const SPOTS = [
  '卧室书架', '「盾」字背后', '客厅盆栽旁', '便利店货架', '面馆屋檐',
  '路灯顶上', '书桌底下', '观众席', '电视机顶', '公益广告的队伍里',
  '墙头', '云朵上', '窗台', '镜框边', '山坡上',
];

const lines = [
  L(1.8, 'clawd', '嘿，是我，Clawd。', { dur: 2.2 }),
  L(4.2, 'clawd', '这一路，我都躲在旁边看着。', { dur: 2.6 }),
  L(7.0, 'clawd', '你找到我几次？', { dur: 2.6 }),
];

module.exports = {
  id: 'credits',
  dur,
  lines,
  sfx: [{ t: 0.5, type: 'footsteps', dur: 1.4 }, ...SPOTS.map((s, i) => ({ t: 2.2 + i * 0.32, type: 'tick' }))],
  draw(ctx, t) {
    D.vgrad(ctx, [[0, '#1E1714'], [1, '#2C201B']]);
    D.glow(ctx, 900, 470, 360, 'rgba(217,119,87,0.22)');
    // Clawd 走到台前挥手
    const wk = prog(t, 0.4, 1.9);
    const x = lerp(1380, 900, ease.out(wk));
    const waving = t > 1.9;
    drawCritter(ctx, x, 560, 11, 'clawd', {
      t, walk: wk > 0 && wk < 1 ? t * 2.2 : null, eyes: t > 7.0 ? 'happy' : 'normal', look: -0.5,
      arms: waving ? { R: { dy: -3 + Math.sin(t * 8) * 0.8 } } : undefined, blush: t > 7 ? 1 : 0, seed: 5,
    });
    D.drawLines(ctx, t, lines, { clawd: { x: x - 10, y: 420, dx: -40 } });
    // 彩蛋清单
    D.text(ctx, '彩蛋：Clawd 藏身处', 90, 120, { size: 28, align: 'left', color: '#FF9466', alpha: prog(t, 1.8, 2.3) });
    SPOTS.forEach((s, i) => {
      const a = ease.out(prog(t, 2.2 + i * 0.32, 2.5 + i * 0.32));
      if (a <= 0) return;
      const col = i < 8 ? 0 : 1, row = i % 8;
      const x0 = 96 + col * 250, y0 = 172 + row * 40;
      D.text(ctx, '✓', x0, y0, { size: 22, align: 'left', color: '#7DBA92', alpha: a });
      D.text(ctx, s, x0 + 28 - (1 - a) * 10, y0, { size: 22, align: 'left', color: '#F3E3CC', alpha: a });
    });
    // 署名
    const ca = ease.out(prog(t, 7.6, 8.4));
    D.text(ctx, '剧本 · 动画 · 配乐 —— Clawd', W / 2, 618, { size: 24, color: '#F3E3CC', alpha: ca });
    D.text(ctx, '全片由代码生成 · code2video', W / 2, 652, { size: 18, color: 'rgba(243,227,204,0.6)', alpha: ca });
    D.text(ctx, '致 每一个心地善良的你', W / 2, 688, { size: 18, color: 'rgba(255,217,122,0.8)', alpha: ease.out(prog(t, 8.6, 9.4)) });
    if (t < 0.6) D.fill(ctx, '#000', 1 - t / 0.6);
    if (t > dur - 1.4) D.fill(ctx, '#000', prog(t, dur - 1.4, dur));
  },
};
