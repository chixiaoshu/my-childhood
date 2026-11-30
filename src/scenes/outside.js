// 第二面 · 在外 —— 便利店、超市、面馆，处处说谢谢，处处被夸
const { clamp, lerp, prog, ease, hash, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT } = D;
const { drawHero } = require('../characters/hero');
const { drawCritter } = require('../characters/critter');
const { L, spy, stamp, tag, maskReveal, maskDrop, fadeInOut, makeCam, screenAnchors } = require('./common');
const home = require('./home').parts;

const dur = 35;
const WORLD = 2600;
const T_SPLIT = 23.4, T_MASK = 30.6;
const S1 = 500, S2 = 1250, S3 = 2010;

const lines = [
  L(2.2, 'clerk', '欢迎光临！', { dur: 1.5 }),
  L(3.9, 'clerk', '拿好～慢走！', { dur: 1.3 }),
  L(5.0, 'hero', '谢谢！', { dur: 1.3 }),
  L(6.4, 'clerk', '不客气～', { dur: 1.2 }),
  L(9.6, 'hero', '谢谢您！', { dur: 1.3 }),
  L(11.0, 'auntie', '哎哟，这孩子真有礼貌！', { dur: 2.1 }),
  L(15.2, 'waiter', '您的面，小心烫。', { dur: 1.7 }),
  L(17.0, 'hero', '谢谢！辛苦啦！', { dur: 1.6 }),
  L(18.6, 'waiter', '现在这么懂事的年轻人，不多了。', { dur: 2.5 }),
  L(24.0, 'hero', '谢谢您！辛苦了！', { dur: 1.9, anchor: { panel: 'L' } }),
  L(25.6, 'mom', '吃点水果吧。', { dur: 1.6, anchor: { panel: 'R' } }),
  L(27.1, 'hero2', '嗯。', { dur: 1.6, style: 'tiny', cps: 4, size: 22, anchor: { panel: 'R' } }),
];

function heroX(t) {
  if (t < 2.0) return lerp(150, S1, ease.inOut(prog(t, 0, 2.0)));
  if (t < 7.4) return S1;
  if (t < 9.5) return lerp(S1, S2, ease.inOut(prog(t, 7.4, 9.5)));
  if (t < 13.0) return S2;
  if (t < 15.0) return lerp(S2, S3, ease.inOut(prog(t, 13.0, 15.0)));
  return S3;
}
function walking(t) { return (t > 0.1 && t < 1.9) || (t > 7.5 && t < 9.4) || (t > 13.1 && t < 14.9); }

function sky(ctx, camX) {
  D.vgrad(ctx, [[0, '#7EC9F0'], [0.7, '#CDEBFA'], [1, '#EAF6FC']], 0, 0, W, 560);
  // 云（视差 0.2）
  for (let i = 0; i < 7; i++) {
    const x = ((i * 420 - camX * 0.2) % 2940 + 2940) % 2940 - 200, y = 60 + hash(i * 3) * 90;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, 70, 22, 0, 0, Math.PI * 2); ctx.ellipse(x + 40, y - 14, 44, 24, 0, 0, Math.PI * 2); ctx.ellipse(x - 36, y - 6, 36, 18, 0, 0, Math.PI * 2); ctx.fill();
  }
  // 远处楼群（视差 0.5）
  for (let i = 0; i < 22; i++) {
    const x = i * 150 - camX * 0.5, h = 140 + hash(i * 7.3) * 160;
    ctx.fillStyle = ['#B7D3E6', '#A9C7DC', '#C3DBEA'][i % 3];
    ctx.fillRect(x, 520 - h, 120, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let r = 0; r < h / 30 - 1; r++) for (let c = 0; c < 3; c++) ctx.fillRect(x + 14 + c * 36, 520 - h + 16 + r * 30, 18, 12);
  }
}

function street(ctx, t) {
  // 人行道、马路
  ctx.fillStyle = '#DDD3C6'; ctx.fillRect(0, 515, WORLD, 90);
  ctx.strokeStyle = '#CBBFB0'; ctx.lineWidth = 2;
  for (let x = 0; x < WORLD; x += 60) { ctx.beginPath(); ctx.moveTo(x, 515); ctx.lineTo(x - 20, 605); ctx.stroke(); }
  ctx.fillStyle = '#B5AA9C'; ctx.fillRect(0, 600, WORLD, 12);
  ctx.fillStyle = '#5E6470'; ctx.fillRect(0, 612, WORLD, 120);
  ctx.fillStyle = '#F4F1E8';
  for (let x = 0; x < WORLD; x += 140) ctx.fillRect(x, 664, 70, 8);

  // ---- 便利店 ----
  ctx.fillStyle = '#F4F6F7'; ctx.fillRect(200, 210, 560, 305);
  ctx.fillStyle = '#2FA36B'; ctx.fillRect(200, 210, 560, 22);
  ctx.fillStyle = '#F28C28'; ctx.fillRect(200, 232, 560, 12);
  ctx.fillStyle = '#E5484D'; ctx.fillRect(200, 244, 560, 8);
  D.text(ctx, '便利店', 330, 282, { size: 34, font: FONT.fun, color: '#2FA36B' });
  D.text(ctx, '24h', 420, 284, { size: 22, font: FONT.fun, color: '#F28C28', align: 'left' });
  // 橱窗 + 货架
  ctx.fillStyle = '#CFEAF3'; ctx.fillRect(220, 310, 170, 190);
  for (let r = 0; r < 3; r++) {
    ctx.fillStyle = '#9FB8C2'; ctx.fillRect(220, 360 + r * 50, 170, 5);
    for (let c = 0; c < 8; c++) {
      if (r === 1 && c >= 2 && c <= 3) continue; // 留空给 Clawd
      ctx.fillStyle = ['#F2A65A', '#E5484D', '#5BA4E5', '#7DBA92', '#F2D16B'][(c + r * 3) % 5];
      ctx.fillRect(226 + c * 21, 336 + r * 50, 15, 24);
    }
  }
  // 自动门
  ctx.fillStyle = '#BCDDE8'; ctx.fillRect(404, 330, 100, 185);
  ctx.strokeStyle = '#8FA9B4'; ctx.lineWidth = 4; ctx.strokeRect(404, 330, 100, 185); ctx.beginPath(); ctx.moveTo(454, 330); ctx.lineTo(454, 515); ctx.stroke();
  // 收银窗口 + 店员
  ctx.fillStyle = '#D9EFF6'; ctx.fillRect(520, 310, 220, 205);
}
function storeFront(ctx, t) {
  // 店员前面的柜台和玻璃反光（画在店员之后）
  ctx.fillStyle = '#E8ECEE'; ctx.fillRect(520, 452, 220, 63);
  ctx.fillStyle = '#2FA36B'; ctx.fillRect(520, 452, 220, 8);
  ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#FFFFFF';
  for (const x of [240, 540, 640]) { ctx.beginPath(); ctx.moveTo(x, 310); ctx.lineTo(x + 30, 310); ctx.lineTo(x - 20, 452); ctx.lineTo(x - 50, 452); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // 树
  tree(ctx, 880, 515, t);

  // ---- 超市 ----
  ctx.fillStyle = '#FFF3E4'; ctx.fillRect(1000, 190, 560, 325);
  ctx.fillStyle = '#E5484D'; ctx.fillRect(1000, 190, 560, 76);
  D.text(ctx, '超 市', 1280, 230, { size: 48, font: FONT.fun, color: '#FFFFFF' });
  ctx.fillStyle = '#D2E7EF'; ctx.fillRect(1030, 300, 160, 140); ctx.fillRect(1380, 300, 160, 140);
  ctx.fillStyle = '#F2A65A'; ctx.font = D.font(22, FONT.fun); ctx.textAlign = 'center'; ctx.fillText('特价', 1110, 340); ctx.fillText('新鲜', 1460, 340);
  // 门（被阿姨扶着的那扇是打开的）
  ctx.fillStyle = '#9FC3D1'; ctx.fillRect(1220, 300, 140, 215);
  ctx.fillStyle = '#C9E3EC'; ctx.fillRect(1226, 306, 62, 209);
  const open = ease.out(prog(t, 7.6, 8.6));
  ctx.save(); ctx.translate(1294, 306); ctx.scale(1 - open * 0.7, 1);
  ctx.fillStyle = '#C9E3EC'; ctx.fillRect(0, 0, 62, 209); ctx.strokeStyle = '#7FA6B6'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 62, 209);
  ctx.restore();
  // 购物车
  ctx.strokeStyle = '#8C949E'; ctx.lineWidth = 3;
  for (const x of [1420, 1450]) { ctx.strokeRect(x, 470, 40, 26); ctx.beginPath(); ctx.arc(x + 8, 504, 4, 0, 7); ctx.arc(x + 32, 504, 4, 0, 7); ctx.stroke(); }
  tree(ctx, 1680, 515, t);

  // ---- 面馆 ----
  ctx.fillStyle = '#8C5A3B'; ctx.fillRect(1800, 230, 600, 285);
  ctx.fillStyle = '#3E3A44';
  ctx.beginPath(); ctx.moveTo(1770, 240); ctx.lineTo(2430, 240); ctx.lineTo(2400, 200); ctx.lineTo(1800, 200); ctx.closePath(); ctx.fill();
  for (let x = 1780; x < 2420; x += 22) { ctx.fillStyle = '#2E2A33'; ctx.fillRect(x, 236, 14, 10); }
  ctx.fillStyle = '#2B2622'; ctx.fillRect(1980, 262, 240, 60);
  ctx.strokeStyle = '#D9A441'; ctx.lineWidth = 3; ctx.strokeRect(1986, 268, 228, 48);
  D.text(ctx, '面 馆', 2100, 293, { size: 36, color: '#F2C14E' });
  ctx.fillStyle = '#5A3A26'; ctx.fillRect(2200, 340, 120, 175);
  ctx.fillStyle = '#F4E6CF'; ctx.fillRect(2210, 340, 100, 60);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2B4C7E'; ctx.fillRect(2212 + i * 25, 340, 20, 60); }
  ctx.fillStyle = '#E9D2A8'; ctx.fillRect(1840, 350, 150, 110);
  ctx.fillStyle = '#5A3A26'; ctx.fillRect(1912, 350, 6, 110); ctx.fillRect(1840, 402, 150, 6);
  // 灯笼
  for (const x of [1870, 2360]) {
    const sw = Math.sin(t * 2 + x) * 0.08;
    ctx.save(); ctx.translate(x, 246); ctx.rotate(sw);
    ctx.fillStyle = '#2B2622'; ctx.fillRect(-1, 0, 2, 18);
    D.glow(ctx, 0, 44, 50, 'rgba(255,120,80,0.35)');
    ctx.fillStyle = '#E5484D'; ctx.beginPath(); ctx.ellipse(0, 44, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F2C14E'; ctx.fillRect(-10, 16, 20, 5); ctx.fillRect(-10, 67, 20, 5);
    ctx.restore();
  }
}
function tree(ctx, x, y, t) {
  ctx.fillStyle = '#7A5A42'; ctx.fillRect(x - 8, y - 120, 16, 120);
  const sw = Math.sin(t * 1.2 + x) * 3;
  ctx.fillStyle = '#5DAA6F';
  ctx.beginPath(); ctx.arc(x + sw, y - 170, 60, 0, 7); ctx.arc(x - 40 + sw, y - 140, 40, 0, 7); ctx.arc(x + 44 + sw, y - 138, 42, 0, 7); ctx.fill();
  ctx.fillStyle = '#6FBE80'; ctx.beginPath(); ctx.arc(x - 14 + sw, y - 190, 30, 0, 7); ctx.fill();
}
function noodleTable(ctx, t) {
  ctx.fillStyle = '#6B4A33'; ctx.fillRect(2068, 470, 10, 60); ctx.fillRect(2162, 470, 10, 60);
  ctx.fillStyle = '#8C5A3B'; ctx.fillRect(2056, 460, 128, 14);
}
function bowl(ctx, x, y, t, steam = 1) {
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(x, y, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F2F2F2'; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.quadraticCurveTo(x, y + 26, x + 22, y); ctx.fill();
  ctx.fillStyle = '#E9A13B'; ctx.beginPath(); ctx.ellipse(x, y, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7BB662'; ctx.fillRect(x - 6, y - 3, 5, 3);
  ctx.strokeStyle = '#3E3A44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 6, y - 2); ctx.lineTo(x + 26, y - 22); ctx.moveTo(x + 10, y - 2); ctx.lineTo(x + 30, y - 20); ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * steam})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) { ctx.beginPath(); for (let k = 0; k <= 6; k++) { const yy = y - 8 - k * 6, xx = x - 6 + i * 10 + Math.sin(t * 3 + k + i) * 3; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
}
function bag(ctx, x, y) {
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(x - 13, y - 22, 26, 28, 5); ctx.fill();
  ctx.strokeStyle = '#DDE3E6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 22, 8, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#2FA36B'; ctx.fillRect(x - 13, y - 8, 26, 4);
}
function sparkle(ctx, x, y, lt) {
  if (lt < 0 || lt > 1) return;
  ctx.save(); ctx.globalAlpha = 1 - lt; ctx.fillStyle = '#FFE14D';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, r = 30 + lt * 40;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, s = 6 * (1 - lt) + 2;
    ctx.beginPath(); ctx.moveTo(px, py - s); ctx.lineTo(px + s * 0.35, py); ctx.lineTo(px, py + s); ctx.lineTo(px - s * 0.35, py); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - s, py); ctx.lineTo(px, py + s * 0.35); ctx.lineTo(px + s, py); ctx.lineTo(px, py - s * 0.35); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// 街景（世界坐标），返回各角色锚点
function drawStreet(ctx, t, o = {}) {
  const hx = heroX(t);
  street(ctx, t);
  // 彩蛋 Clawd：便利店货架空位里
  spy(ctx, t, { x: 279, y: 410, u: 2.2, peek: ease.out(prog(t, 1.2, 1.8)), look: 1, eyes: t > 5 && t < 6.4 ? 'happy' : 'normal', arms: t > 5 && t < 6.4 ? { L: { dy: -3 }, R: { dy: -3 } } : undefined });
  // 店员
  const clerkGive = prog(t, 3.6, 4.2);
  drawCritter(ctx, 630, 500, 7, 'clerk', { t, seed: 3, eyes: t > 5.0 && t < 7.4 ? 'happy' : 'normal', look: -1, arms: clerkGive > 0 && clerkGive < 1 ? { L: { len: 4, dy: -1 } } : undefined, mouth: lines.some((l) => l.who === 'clerk' && t > l.t && t < l.t + l.dur - 0.4) ? 'open' : null });
  storeFront(ctx, t);
  // 袋子：店员 → 主角
  // 阿姨扶门
  drawCritter(ctx, 1338, 560, 7.2, 'auntie', { t, seed: 4, eyes: t > 11 && t < 13.3 ? 'happy' : 'normal', look: -1, arms: { L: { len: 3, dy: -1 } }, mouth: t > 11 && t < 12.8 ? 'smile' : null });
  noodleTable(ctx, t);
  // 服务员端面
  const wk = prog(t, 13.6, 14.9);
  const wx = lerp(2300, 2170, ease.inOut(wk));
  const bowlOnTable = t > 15.0;
  drawCritter(ctx, wx, 560, 7.2, 'waiter', { t, seed: 6, walk: wk > 0 && wk < 1 ? t * 2.4 : null, flip: false, eyes: t > 17 && t < 21 ? 'happy' : 'normal', look: -1, arms: bowlOnTable ? undefined : { L: { len: 3, dy: -1 } }, mouth: t > 15.2 && t < 16.6 || t > 18.6 && t < 20.8 ? 'open' : null });
  if (bowlOnTable) bowl(ctx, 2120, 455, t);
  else if (t > 13.0) bowl(ctx, wx - 62, 492, t);
  // 主角
  let pose = walking(t) ? 'walk' : 'idle', emo = 'normal';
  const bows = [[5.0, 6.3], [9.6, 10.9], [17.0, 18.4]];
  for (const [a, b] of bows) if (t > a && t < b) { pose = 'bow'; emo = 'happy'; }
  if (t > 11 && t < 13 || t > 18.6) { emo = 'happy'; }
  const blush = t > 11.2 && t < 13 || t > 19 ? 1 : 0;
  const a = drawHero(ctx, hx, 560, 112, { t, pose, emo, walk: t * 1.9, blush, look: 0.5, mask: o.mask, seed: 7 });
  if (t > 4.2) bag(ctx, a.handR.x + 18, 556);
  else if (clerkGive > 0) bag(ctx, lerp(600, hx + 30, ease.inOut(clerkGive)), lerp(440, 556, ease.inOut(clerkGive)));
  for (const [a0] of bows) sparkle(ctx, hx, 470, t - a0);
  // 彩蛋 Clawd #2：面馆屋檐上吃面
  if (t > 12) {
    const u = 2.4;
    drawCritter(ctx, 2330, 202, u, 'clawd', { t, eyes: t > 17 && t < 18.5 ? 'happy' : 'normal', look: -1, shadow: false, arms: { L: { dx: 2, dy: -1 } } });
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(2316, 196, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  return {
    hero: { x: a.top.x, y: a.top.y + 6, dx: -40 },
    clerk: { x: 640, y: 420, dx: 60 },
    auntie: { x: 1340, y: 470, dx: 70 },
    waiter: { x: wx, y: 470, dx: 80 },
    heroHead: a.head,
  };
}

// 平滑缩放：在停留点之间缓动
function zoomAt(t) {
  const keys = [[0, 1.12], [2.0, 1.12], [2.6, 1.34], [7.3, 1.34], [7.9, 1.1], [9.2, 1.1], [9.8, 1.34], [12.9, 1.34], [13.5, 1.1], [14.8, 1.1], [15.4, 1.34], [20.8, 1.34], [21.6, 1.08]];
  for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], ease.inOut(prog(t, keys[i][0], keys[i + 1][0])));
  return 1.0;
}
function camFor(t) {
  const z = zoomAt(t);
  const cx = clamp(heroX(t) + 120, W / (2 * z), WORLD - W / (2 * z));
  return makeCam(cx, clamp(440, H / (2 * z), H - H / (2 * z)), z);
}

module.exports = {
  id: 'outside',
  dur,
  lines,
  sfx: [
    { t: 2.0, type: 'doorChime' },
    { t: 5.0, type: 'sparkle' }, { t: 9.6, type: 'sparkle' }, { t: 17.0, type: 'sparkle' },
    { t: 12.2, type: 'stamp' }, { t: 20.6, type: 'stamp' },
    { t: 21.2, type: 'stamp' }, { t: 21.6, type: 'stamp' }, { t: 22.0, type: 'stamp' }, { t: 22.4, type: 'stamp' },
    { t: T_SPLIT, type: 'whoosh' },
    { t: T_MASK + 0.3, type: 'maskDrop' }, { t: T_MASK + 0.9, type: 'stamp' },
  ],
  draw(ctx, t) {
    if (t < T_SPLIT) {
      const cam = camFor(t);
      sky(ctx, cam.cx);
      ctx.save(); cam.apply(ctx);
      const an = drawStreet(ctx, t);
      ctx.restore();
      D.drawLines(ctx, t, lines.filter((l) => !l.anchor), screenAnchors(cam, an));
      const hp = cam.pt(heroX(t), 470);
      stamp(ctx, '有礼貌', hp.x + 110, hp.y - 30, t - 12.2, { size: 30, dur: 2.0 });
      stamp(ctx, '懂事', hp.x - 110, hp.y - 40, t - 20.6, { size: 30, rot: 0.1 });
      // 夸奖雨
      const praises = [['真有礼貌', 260, 150, 21.2], ['教养好', 1010, 130, 21.6], ['好孩子', 380, 560, 22.0], ['现在少见了', 980, 560, 22.4]];
      for (const [s, x, y, t0] of praises) stamp(ctx, s, x, y, t - t0, { size: 28, rot: hash(x) * 0.3 - 0.15, color: '#F28C28' });
      if (t > 21.0) tag(ctx, '今日「谢谢」× 23', W / 2, 70, { size: 26, alpha: ease.out(prog(t, 21.0, 21.4)), bg: 'rgba(47,163,107,0.92)' });
    } else {
      // ---- 分屏：在外 vs 在家 ----
      const lt = t - T_SPLIT;
      const wipe = ease.inOut(prog(lt, 0, 0.6));
      const mask = t > T_MASK ? maskDrop(t - T_MASK, 'smile', 0.3) : null;
      // 左：在外
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip();
      const camL = makeCam(S3 + 60, 430, 1.25);
      sky(ctx, camL.cx);
      ctx.save(); camL.apply(ctx); ctx.translate(-W / 4 / 1.25, 0);
      const anL = drawStreet(ctx, lt > 0.6 && lt < 2.6 ? 17.0 + (lt - 0.6) * 0.65 : 18.4, { mask });
      ctx.restore();
      ctx.restore();
      // 右：在家
      ctx.save();
      ctx.beginPath(); ctx.rect(W / 2 + (1 - wipe) * W / 2, 0, W / 2, H); ctx.clip();
      const camR = makeCam(900, 420, 1.3);
      ctx.save(); ctx.translate(W / 2 - W / 4, 0); camR.apply(ctx);
      home.room(ctx, 40); home.sofa(ctx, false);
      const momX = lerp(700, 840, ease.out(prog(lt, 0.8, 2.0)));
      const a2 = drawHero(ctx, 960, 506, 112, { t, pose: 'phone', emo: 'tired', lookY: 1, seed: 7 });
      home.phone(ctx, (a2.handL.x + a2.handR.x) / 2, (a2.handL.y + a2.handR.y) / 2 - 4, 1);
      home.sofa(ctx, true);
      drawCritter(ctx, momX, 640, 7.4, 'mom', { t, walk: lt > 0.8 && lt < 2.0 ? t * 2 : null, eyes: lt > 4.2 ? 'sad' : 'happy', look: 1, arms: { R: { len: 3, dy: -1 } }, seed: 1 });
      // 果盘
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(momX + 62, 590, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
      for (const [dx, c] of [[-10, '#E5484D'], [4, '#F2A65A'], [14, '#7BB662'], [-2, '#B993D3']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(momX + 62 + dx, 582, 7, 0, 7); ctx.fill(); }
      ctx.restore();
      ctx.restore();
      // 分割线 + 标签
      ctx.fillStyle = '#FFF8EC'; ctx.fillRect(W / 2 - 3 + (1 - wipe) * W / 2, 0, 6, H);
      const la = ease.out(prog(lt, 0.5, 0.9));
      tag(ctx, '在外', W / 4, 60, { size: 30, alpha: la, bg: 'rgba(47,163,107,0.92)' });
      tag(ctx, '在家', W * 0.75, 60, { size: 30, alpha: la, bg: 'rgba(217,119,87,0.95)' });
      tag(ctx, '「谢谢」× 23', W / 4, 112, { size: 22, alpha: la });
      tag(ctx, '「谢谢」× 0', W * 0.75, 112, { size: 22, alpha: la });
      // 气泡（屏幕坐标）
      const pL = camL.pt(anL.hero.x - W / 4 / 1.25, anL.hero.y);
      const pR = camR.pt(960, 400);
      D.drawLines(ctx, t, lines.filter((l) => l.anchor), {
        hero: { x: pL.x, y: pL.y, dx: 0 },
        mom: { x: camR.pt(momX, 545).x + W / 4, y: camR.pt(momX, 545).y, dx: -30 },
        hero2: { x: pR.x + W / 4, y: pR.y - 20, dx: 30 },
      });
      if (lt > 3.6) D.caption(ctx, '说给陌生人的谢谢，比说给爸妈的，多得多。', W / 2, H - 70, { size: 32, n: (lt - 3.6) * 10, alpha: 1 - prog(t, T_MASK - 0.3, T_MASK), glow: 'rgba(0,0,0,0.6)' });
      maskReveal(ctx, t - T_MASK, 'smile', { dur: dur - T_MASK + 0.6, focus: { x: pL.x, y: pL.y + 70, r: 120 } });
    }
    fadeInOut(ctx, t, dur, 0.5, 0.5);
  },
};
