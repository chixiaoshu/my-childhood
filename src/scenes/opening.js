// 开场：深夜卧室的独白 →《矛盾》片名（用自己的矛，戳自己的盾）
const { clamp, lerp, prog, ease, hash, shake, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { spy, fadeInOut } = require('./common');

const dur = 15;

function moonSky(ctx, x, y, w, h, t) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0B1130'); g.addColorStop(1, '#1D2754');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 26; i++) {
    const sx = x + hash(i * 3.1) * w, sy = y + hash(i * 5.7) * h * 0.9;
    ctx.fillStyle = `rgba(255,246,220,${0.4 + 0.5 * Math.abs(Math.sin(t * (0.8 + hash(i)) + i))})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  D.glow(ctx, x + w * 0.72, y + h * 0.3, 90, 'rgba(255,240,200,0.35)');
  ctx.fillStyle = '#FFF3C9';
  ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.3, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#121A3C';
  ctx.beginPath(); ctx.arc(x + w * 0.72 + 12, y + h * 0.3 - 8, 23, 0, Math.PI * 2); ctx.fill();
}

function bedroom(ctx, t) {
  D.vgrad(ctx, [[0, '#19203F'], [0.72, '#272C52'], [0.721, '#16182B'], [1, '#0F1020']]);
  // 窗 + 窗帘
  const wx = 820, wy = 110, ww = 260, wh = 220;
  ctx.fillStyle = '#3A3157'; ctx.fillRect(wx - 10, wy - 10, ww + 20, wh + 20);
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip(); moonSky(ctx, wx, wy, ww, wh, t); ctx.restore();
  ctx.fillStyle = '#3A3157'; ctx.fillRect(wx + ww / 2 - 4, wy, 8, wh); ctx.fillRect(wx, wy + wh / 2 - 4, ww, 8);
  for (const [cx, dir] of [[wx - 30, 1], [wx + ww + 30, -1]]) {
    ctx.fillStyle = '#4A3A6E';
    ctx.beginPath(); ctx.moveTo(cx - 40, wy - 30); ctx.lineTo(cx + 40, wy - 30);
    ctx.quadraticCurveTo(cx + 10 * dir + Math.sin(t) * 3, wy + 150, cx + 30, wy + wh + 60);
    ctx.lineTo(cx - 30, wy + wh + 60); ctx.quadraticCurveTo(cx - 20, wy + 150, cx - 40, wy - 30); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(cx - 4, wy - 30, 8, wh + 90);
  }
  ctx.fillStyle = '#2D2545'; ctx.fillRect(wx - 80, wy - 40, ww + 160, 12);
  // 月光
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(160,185,255,0.08)';
  ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(900, H); ctx.lineTo(470, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 18; i++) {
    const px = lerp(520, 1000, hash(i * 2.3)) + Math.sin(t * 0.5 + i) * 12;
    const py = (hash(i * 4.1) * 400 + t * 8 * (0.5 + hash(i))) % 400 + 330;
    ctx.fillStyle = `rgba(220,230,255,${0.25 + 0.2 * Math.sin(t + i)})`;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
  // 书架
  ctx.fillStyle = '#3B3052'; ctx.fillRect(70, 160, 190, 330);
  ctx.fillStyle = '#2C2440';
  for (const sy of [240, 330, 420]) ctx.fillRect(70, sy, 190, 10);
  const bookCols = ['#7D5A8C', '#5A6F9E', '#9E6B5A', '#6A8F7A', '#8C7D5A', '#5E5A8C'];
  for (const [sy, seed] of [[240, 1], [330, 2], [420, 3]]) {
    let bx = 80;
    let i = 0;
    while (bx < 245) {
      const bw = 12 + hash(seed * 31 + i) * 12, bh = 50 + hash(seed * 17 + i) * 25;
      if (seed === 2 && bx > 150 && bx < 196) { bx = 196; i++; continue; } // 留个空位给 Clawd
      ctx.fillStyle = bookCols[(i + seed) % bookCols.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx, sy - bh, bw - 2, bh);
      ctx.globalAlpha = 1;
      bx += bw; i++;
    }
  }
  // 床
  ctx.fillStyle = '#3F3561'; ctx.fillRect(370, 380, 34, 190);
  ctx.fillStyle = '#7C84AE'; ctx.fillRect(400, 470, 380, 40);
  ctx.fillStyle = '#9AA3C8'; ctx.beginPath(); ctx.roundRect(412, 440, 110, 40, 14); ctx.fill();
  ctx.fillStyle = '#46558E'; ctx.beginPath(); ctx.roundRect(500, 478, 290, 70, 10); ctx.fill();
  ctx.fillStyle = '#3C4A7E'; ctx.fillRect(500, 530, 290, 18);
  ctx.fillStyle = '#2F2850'; ctx.fillRect(400, 548, 390, 22);
}

function spear(ctx, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = '#8B5E3C'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.translate(x1, y1); ctx.rotate(a);
  ctx.fillStyle = '#D7DEE6';
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(0, -11); ctx.lineTo(-6, 0); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E5484D'; ctx.fillRect(-14, -6, 8, 12);
  ctx.restore();
}
function shield(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#C9D3DD';
  ctx.beginPath(); ctx.moveTo(-40, -46); ctx.lineTo(40, -46); ctx.lineTo(40, 6); ctx.quadraticCurveTo(36, 40, 0, 58); ctx.quadraticCurveTo(-36, 40, -40, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4F7FB0';
  ctx.beginPath(); ctx.moveTo(-32, -38); ctx.lineTo(32, -38); ctx.lineTo(32, 4); ctx.quadraticCurveTo(29, 33, 0, 48); ctx.quadraticCurveTo(-29, 33, -32, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E8EEF4'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function title(ctx, t) {
  const lt = t - 9;
  D.vgrad(ctx, [[0, '#1C1416'], [1, '#0E0B0D']]);
  D.glow(ctx, W / 2, H * 0.62, 420, 'rgba(255,190,140,0.20)');
  const sh = shake(lt, 0.3, 0.45, 10);
  const sh2 = shake(lt, 0.9, 0.45, 10);
  ctx.save();
  ctx.translate(sh.x + sh2.x, sh.y + sh2.y);
  // 地面
  ctx.fillStyle = 'rgba(255,220,180,0.06)';
  ctx.beginPath(); ctx.ellipse(W / 2, 585, 300, 26, 0, 0, Math.PI * 2); ctx.fill();

  // 彩蛋 Clawd：躲在「盾」字后面
  spy(ctx, t, { x: 1040, y: 418, u: 3, peek: ease.out(prog(lt, 3.2, 3.8)) * (1 - prog(lt, 5.4, 5.7)), look: -1, eyes: lt > 4.2 && lt < 4.6 ? 'happy' : 'normal' });

  // 大字
  const big = (ch, x, y, t0, col) => {
    const k = prog(lt, t0, t0 + 0.28);
    if (k <= 0) return;
    const s = lerp(3.2, 1, ease.out(k));
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    D.text(ctx, ch, 6, 8, { size: 190, font: FONT.body, color: 'rgba(0,0,0,0.45)', alpha: k });
    D.text(ctx, ch, 0, 0, { size: 190, font: FONT.body, color: col, alpha: k });
    ctx.restore();
  };
  big('矛', 300, 300, 0.3, '#FF7A59');
  big('盾', 980, 300, 0.9, '#6FB2E3');

  // 主角：一手矛，一手盾
  const poke = ease.inOut(window4(lt, 1.6, 1.95, 2.1, 2.5));
  const confused = lt > 2.2;
  const a = drawHero(ctx, W / 2, 580, 150, {
    t, emo: lt > 1.9 && lt < 2.6 ? 'surprised' : confused ? 'normal' : 'normal', pose: 'hold',
    paws: { L: { x: -30, y: -40 }, R: { x: 30, y: -42 } }, look: confused ? Math.sin(lt * 3) : 0.6, rim: '#FFB98A',
  });
  const hx = a.handR.x, hy = a.handR.y;
  const tipX = lerp(hx + 70, a.handL.x - 30, poke * 0.75), tipY = lerp(hy - 130, a.handL.y - 10, poke);
  shield(ctx, a.handL.x - 18, a.handL.y + 8, 1.05);
  spear(ctx, hx - 40 * (1 - poke), hy + 60 * (1 - poke) * 0.6, tipX, tipY);
  if (lt > 2.05 && lt < 2.5) {
    const sk = prog(lt, 2.05, 2.5);
    ctx.save(); ctx.globalAlpha = 1 - sk; ctx.strokeStyle = '#FFE9A8'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(tipX + Math.cos(ang) * 10, tipY + Math.sin(ang) * 10); ctx.lineTo(tipX + Math.cos(ang) * (18 + sk * 26), tipY + Math.sin(ang) * (18 + sk * 26)); ctx.stroke(); }
    ctx.restore();
  }
  if (confused) {
    const qk = ease.outBack(prog(lt, 2.4, 2.75));
    ctx.save(); ctx.translate(a.top.x + 50, a.top.y - 10); ctx.scale(qk, qk); ctx.rotate(Math.sin(lt * 4) * 0.12);
    D.text(ctx, '?', 0, 0, { size: 64, font: FONT.fun, color: '#FFE14D', stroke: '#2B2622', strokeWidth: 8 });
    ctx.restore();
  }
  ctx.restore();
  // 副标题
  const sa = ease.out(prog(lt, 3.0, 3.8));
  D.text(ctx, '一个关于「面具」与「三观」的故事', W / 2, 655, { size: 28, color: '#F3E3CC', alpha: sa, n: (lt - 3.0) * 14 });
  if (lt < 0.25) D.fill(ctx, '#FFF', 1 - lt / 0.25);
}

module.exports = {
  id: 'opening',
  dur,
  lines: [
    { t: 1.4, who: 'narr', text: '我常常在思考，', dur: 7.0 },
    { t: 3.6, who: 'narr', text: '我的人生，为何如此矛盾。', dur: 4.8 },
  ],
  sfx: [
    { t: 9.0, type: 'flash' },
    { t: 9.3, type: 'impact' },
    { t: 9.9, type: 'impact' },
    { t: 11.05, type: 'clink' },
    { t: 11.4, type: 'pop' },
    { t: 12.3, type: 'peek' },
  ],
  draw(ctx, t) {
    if (t < 9) {
      const z = 1 + t * 0.006;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      bedroom(ctx, t);
      // 彩蛋 Clawd：书架空位里
      spy(ctx, t, { x: 173, y: 330, u: 2.4, peek: ease.out(prog(t, 2.6, 3.2)) * (1 - ease.in(prog(t, 7.6, 8.0))), look: 1, eyes: 'normal' });
      drawHero(ctx, 650, 500, 118, { t, emo: t > 5.2 ? 'tired' : 'normal', look: 0.6, lookY: -0.8, rim: '#AFC3FF' });
      ctx.restore();
      const a = 1 - prog(t, 8.0, 8.8);
      D.caption(ctx, '我常常在思考，', W / 2, 612, { size: 36, n: (t - 1.4) * 7, alpha: a });
      D.caption(ctx, '我的人生，为何如此矛盾。', W / 2, 664, { size: 36, n: (t - 3.6) * 7, alpha: a });
      if (t > 8.6) D.fill(ctx, '#000', prog(t, 8.6, 9.0));
    } else {
      title(ctx, t);
    }
    fadeInOut(ctx, t, dur, 1.0, 0.7);
  },
};
