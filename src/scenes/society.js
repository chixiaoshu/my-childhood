// 出了社会 —— 处处碰壁。不是你们错了，是这个世界还配不上你们的三观。
const { clamp, lerp, prog, ease, hash, window4, shake } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter } = require('../characters/critter');
const { L, spy, tag, fadeInOut, makeCam, screenAnchors } = require('./common');

const dur = 30;
const WORLD = 2100;
const T_BUMP1 = 12.4, T_BUMP2 = 13.8, T_CRACK = 24.0, T_LIGHT = 27.2;

const lines = [
  L(2.8, 'hero', '……', { dur: 1.4, style: 'tiny', cps: 4 }),
  L(5.0, 'npc1', '傻站着干嘛？走啊。', { dur: 2.0 }),
  L(8.0, 'w1', '你太天真了。', { dur: 3.6, style: 'whisper' }),
  L(8.7, 'w2', '老实人吃亏。', { dur: 3.2, style: 'whisper' }),
  L(9.4, 'w3', '社会不是这样的。', { dur: 2.9, style: 'whisper' }),
  L(10.1, 'w4', '要学会来事儿。', { dur: 2.4, style: 'whisper' }),
  L(10.8, 'w5', '别那么较真。', { dur: 1.9, style: 'whisper' }),
];
const NARR = [
  { t: 15.6, text: '都说 00后 一出社会，就处处碰壁。', y: 92, end: 19.1 },
  { t: 19.4, text: '可是 —— 不是你们错了。', y: 92, end: 27.0 },
  { t: 22.8, text: '是这个世界，还配不上你们的三观。', y: 146, color: '#FFD97A', end: 27.0 },
];

function heroX(t) {
  if (t < 1.6) return lerp(120, 470, ease.out(prog(t, 0, 1.6)));
  if (t < 3.6) return lerp(470, 440, ease.out(prog(t, 2.0, 2.5)));
  if (t < 4.6) return lerp(440, 960, ease.inOut(prog(t, 3.6, 4.6)));
  if (t < 7.4) return 960;
  if (t < T_BUMP1) return lerp(960, 1624, ease.inOut(prog(t, 7.4, T_BUMP1)));
  if (t < T_BUMP2 - 0.6) return lerp(1624, 1560, ease.out(prog(t, T_BUMP1, T_BUMP1 + 0.4)));
  if (t < T_BUMP2) return lerp(1560, 1624, ease.in(prog(t, T_BUMP2 - 0.6, T_BUMP2)));
  return lerp(1624, 1590, ease.out(prog(t, T_BUMP2, T_BUMP2 + 0.5)));
}
function walking(t) { return (t > 0.05 && t < 1.5) || (t > 3.6 && t < 4.6) || (t > 7.4 && t < T_BUMP1) || (t > T_BUMP2 - 0.6 && t < T_BUMP2); }

function city(ctx, camX, t) {
  D.vgrad(ctx, [[0, '#8E979F'], [1, '#BFC4C9']], 0, 0, W, 560);
  for (let i = 0; i < 18; i++) {
    const x = i * 170 - camX * 0.4 - 100, h = 180 + hash(i * 4.1) * 220;
    ctx.fillStyle = ['#A3AAB1', '#99A0A8', '#ADB3B9'][i % 3];
    ctx.fillRect(x, 520 - h, 150, h);
    ctx.fillStyle = 'rgba(70,76,84,0.25)';
    for (let r = 0; r < h / 34 - 1; r++) for (let c = 0; c < 4; c++) ctx.fillRect(x + 14 + c * 34, 520 - h + 18 + r * 34, 20, 18);
  }
}
function street(ctx, t) {
  ctx.fillStyle = '#8A8D92'; ctx.fillRect(0, 520, WORLD, 90);
  ctx.fillStyle = '#74777C'; ctx.fillRect(0, 606, WORLD, 10);
  ctx.fillStyle = '#4F5358'; ctx.fillRect(0, 616, WORLD, 120);
  // 公交站
  ctx.fillStyle = '#6A7078'; ctx.fillRect(330, 300, 8, 230); ctx.fillRect(330, 296, 380, 14);
  ctx.fillStyle = 'rgba(180,190,200,0.35)'; ctx.fillRect(338, 310, 364, 160);
  ctx.fillStyle = '#5A6068'; ctx.fillRect(700, 300, 8, 230);
  // 斑马线 + 红绿灯
  ctx.fillStyle = '#C9CBCE'; for (let i = 0; i < 6; i++) ctx.fillRect(1040 + i * 40, 618, 24, 100);
  ctx.fillStyle = '#4A4E55'; ctx.fillRect(1030, 340, 8, 190); ctx.fillRect(1012, 300, 44, 80);
  const green = false;
  ctx.fillStyle = '#FF4D4D'; ctx.beginPath(); ctx.arc(1034, 322, 13, 0, 7); ctx.fill();
  D.glow(ctx, 1034, 322, 50, 'rgba(255,80,80,0.5)');
  ctx.fillStyle = '#2A3A30'; ctx.beginPath(); ctx.arc(1034, 358, 13, 0, 7); ctx.fill();
}
function wall(ctx, t) {
  const x0 = 1680, y0 = 90, w = 260, h = 440;
  ctx.fillStyle = '#5F646B'; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = '#4C5056'; ctx.lineWidth = 3;
  for (let r = 0; r < h / 34; r++) {
    ctx.beginPath(); ctx.moveTo(x0, y0 + r * 34); ctx.lineTo(x0 + w, y0 + r * 34); ctx.stroke();
    for (let c = 0; c < 5; c++) { const bx = x0 + c * 64 + (r % 2) * 32; if (bx > x0 && bx < x0 + w) { ctx.beginPath(); ctx.moveTo(bx, y0 + r * 34); ctx.lineTo(bx, y0 + r * 34 + 34); ctx.stroke(); } }
  }
  ctx.fillStyle = '#6E737A'; ctx.fillRect(x0 - 8, y0 - 14, w + 16, 16);
  // 裂缝透出的光
  const ck = ease.out(prog(t, T_CRACK, T_CRACK + 2.5));
  if (ck > 0) {
    const pts = [[1700, 470], [1740, 410], [1720, 360], [1770, 300], [1752, 240], [1800, 190], [1790, 130]];
    const n = Math.max(2, Math.ceil(ck * pts.length));
    D.glow(ctx, 1760, 320, 260 * ck, 'rgba(255,210,130,0.45)');
    ctx.save();
    ctx.strokeStyle = '#FFE3A3'; ctx.lineWidth = 3 + ck * 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255,200,90,1)'; ctx.shadowBlur = 24;
    ctx.beginPath();
    pts.slice(0, n).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
    ctx.restore();
    // 地面上的暖光
    D.glow(ctx, 1640, 560, 240 * ck, 'rgba(255,214,150,0.35)');
  }
}
function drizzle(ctx, t) {
  ctx.strokeStyle = 'rgba(220,226,235,0.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 2.3) * W, ph = (t * (1.1 + hash(i) * 0.6) + hash(i * 5)) % 1;
    const y = ph * (H + 40) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); ctx.stroke();
  }
}

function camFor(t) {
  let z = 1.18;
  if (t > 15) z = lerp(1.18, 1.0, ease.inOut(prog(t, 15, 17)));
  const cx = clamp(heroX(t) + 110, W / (2 * z), WORLD - W / (2 * z));
  return makeCam(cx, clamp(420, H / (2 * z), H - H / (2 * z)), z);
}

module.exports = {
  id: 'society',
  dur,
  lines,
  sfx: [
    { t: 2.0, type: 'bump' },
    { t: 8.0, type: 'murmur', dur: 4.6 },
    { t: T_BUMP1, type: 'thud' }, { t: T_BUMP2, type: 'thud' },
    { t: T_CRACK, type: 'crack' }, { t: T_LIGHT, type: 'swell' },
  ],
  draw(ctx, t) {
    const cam = camFor(t);
    const sh1 = shake(t, T_BUMP1, 0.5, 14), sh2 = shake(t, T_BUMP2, 0.4, 9);
    ctx.save();
    ctx.translate(sh1.x + sh2.x, sh1.y + sh2.y);
    city(ctx, cam.cx, t);
    ctx.save();
    cam.apply(ctx);
    street(ctx, t);
    // 排队的路人
    const qx = [640, 580];
    qx.forEach((x, i) => drawCritter(ctx, x, 560, 7.2, i ? 'gray' : 'gray2', { t, seed: 30 + i, eyes: 'dot', look: 1 }));
    // 插队的人
    const cutK = ease.inOut(prog(t, 1.4, 2.0));
    drawCritter(ctx, lerp(800, 520, cutK), lerp(600, 560, cutK), 7.4, 'gray2', { t, seed: 33, walk: cutK > 0 && cutK < 1 ? t * 2.4 : null, flip: true, eyes: 'dot', look: -1 });
    if (t > 2.0 && t < 3.6) tag(ctx, '插队', 520, 440, { size: 20, bg: 'rgba(229,72,77,0.9)', alpha: window4(t, 2.0, 2.2, 3.3, 3.6) });
    // 闯红灯的路人
    for (let i = 0; i < 3; i++) {
      const k = prog(t, 4.4 + i * 0.5, 6.8 + i * 0.5);
      if (k <= 0 || k >= 1) continue;
      drawCritter(ctx, lerp(900 - i * 40, 1400, k), 660 + i * 12, 6.6, i % 2 ? 'gray' : 'gray2', { t, seed: 40 + i, walk: t * 2.4, eyes: 'dot', look: 1 });
    }
    // 窃窃私语的灰色人群
    const crowd = [[1180, 0], [1300, 1], [1420, 2], [1500, 3]];
    crowd.forEach(([x, i]) => { if (t > 7.0) drawCritter(ctx, x, 540, 6.4, i % 2 ? 'gray' : 'gray2', { t, seed: 50 + i, eyes: 'dot', look: (heroX(t) - x) > 0 ? 1 : -1, alpha: prog(t, 7.0, 7.6) * (1 - prog(t, 15, 16.5)) }); });
    wall(ctx, t);
    // 彩蛋 Clawd：趴在墙头往下看
    spy(ctx, t, { x: 1810, y: 76, u: 2.8, peek: ease.out(prog(t, 12.0, 12.8)), look: -1, lookY: 1, eyes: t > T_CRACK ? 'happy' : 'sad', clipExtra: 0 });
    // 主角
    const hx = heroX(t);
    const bump = Math.max(window4(t, T_BUMP1, T_BUMP1 + 0.05, T_BUMP1 + 0.15, T_BUMP1 + 0.5), window4(t, T_BUMP2, T_BUMP2 + 0.05, T_BUMP2 + 0.15, T_BUMP2 + 0.45));
    let emo = 'normal';
    if (t > 2.0 && t < 4.0) emo = 'surprised';
    if (t > 5.0 && t < 7.4) emo = 'small';
    if (t > 8.0 && t < T_BUMP1) emo = 'sad';
    if (t > T_BUMP1) emo = bump > 0.2 ? 'surprised' : 'sad';
    if (t > T_BUMP2 + 0.6) emo = t > T_CRACK + 0.6 ? 'surprised' : 'cry';
    if (t > T_LIGHT) emo = 'normal';
    const a = drawHero(ctx, hx, 562, 112, {
      t, emo, pose: walking(t) ? 'walk' : 'idle', walk: t * 1.8, squash: [1 - bump * 0.25, 1 + bump * 0.1],
      rim: '#FFC98A', look: t > T_CRACK ? 1 : 0.6, lookY: t > T_CRACK && t < T_LIGHT ? -0.8 : 0, seed: 7,
    });
    ctx.restore();
    drizzle(ctx, t);
    // 「咚！」
    for (const [tb, s] of [[T_BUMP1, 1], [T_BUMP2, 0.75]]) {
      const lt = t - tb;
      if (lt < 0 || lt > 1.2) continue;
      const p = cam.pt(1660, 330);
      ctx.save(); ctx.translate(p.x, p.y - lt * 20); const k = ease.outBack(prog(lt, 0, 0.2)) * s; ctx.scale(k, k); ctx.rotate(-0.1);
      D.text(ctx, '咚！', 0, 0, { size: 78, font: FONT.fun, color: '#FFE14D', stroke: '#2B2622', strokeWidth: 10, alpha: 1 - prog(lt, 0.8, 1.2) });
      ctx.restore();
    }
    if (t > T_BUMP2 + 0.3 && t < 15.4) {
      const p = cam.pt(1590, 330);
      tag(ctx, '碰壁', p.x, p.y - 60, { size: 26, alpha: window4(t, T_BUMP2 + 0.3, T_BUMP2 + 0.6, 15.0, 15.4) });
    }
    // 气泡：路人 + 窃窃私语
    const whisperPos = { w1: [260, 210], w2: [1010, 180], w3: [180, 330], w4: [1080, 300], w5: [640, 150] };
    const anchors = {
      hero: { x: a.top.x, y: a.top.y + 6, dx: -30 },
      npc1: { x: 1150, y: 600, dx: 60 },
    };
    const sa = screenAnchors(cam, anchors);
    for (const k in whisperPos) sa[k] = { x: whisperPos[k][0], y: whisperPos[k][1], tail: 0, side: 'up' };
    D.drawLines(ctx, t, lines, sa);
    ctx.restore();
    // 旁白
    for (const n of NARR) {
      const lt = t - n.t;
      if (lt < 0) continue;
      const end = n.end;
      const a2 = 1 - prog(t, end - 0.4, end);
      if (a2 <= 0) continue;
      D.caption(ctx, n.text, W / 2, n.y, { size: 36, n: lt * 9, alpha: a2, color: n.color });
    }
    // 光芒吞没画面 → 进入结尾
    if (t > T_LIGHT) {
      const k = ease.in(prog(t, T_LIGHT, dur));
      D.glow(ctx, cam.pt(1760, 320).x, cam.pt(1760, 320).y, 200 + k * 1400, `rgba(255,226,170,${0.6 + 0.4 * k})`);
      D.fill(ctx, '#FFF1D6', ease.in(prog(t, dur - 1.2, dur)));
    }
    if (t < 0.6) D.fill(ctx, '#000', 1 - t / 0.6);
  },
};
