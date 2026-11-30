// 场景通用组件：台词定义、章节卡、面具揭晓、彩蛋 Clawd、印章、家具等
const { clamp, lerp, prog, ease, hash, noise1, window4 } = require('../core/util');
const D = require('../core/draw');
const { W, H, FONT, INK } = D;
const { drawCritter, drawMask, MASK_INFO } = require('../characters/critter');

// 台词：L(开始时间, 说话人, 文本, {dur, style, cps, anchor})
function L(t, who, text, o = {}) {
  const cps = o.cps || (o.style === 'shout' ? 18 : o.style === 'tiny' ? 9 : 13);
  const n = [...text].length;
  const dur = o.dur || n / cps + 1.5;
  return { t, who, text, cps, dur, ...o };
}

// ---------- 章节卡 ----------
function chapterCard(id, no, title, sub, theme) {
  const dur = 3.2;
  return {
    id, dur, lines: [], sfx: [{ t: 0.15, type: 'whoosh' }, { t: 0.55, type: 'tick' }],
    draw(ctx, t) {
      D.vgrad(ctx, [[0, theme.bg1], [1, theme.bg2]]);
      // 背景大号数字
      const a = window4(t, 0, 0.5, dur - 0.5, dur);
      D.text(ctx, String(no).padStart(2, '0'), W * 0.5 + 280, H * 0.5, { size: 360, font: FONT.fun, color: theme.accent, alpha: 0.08 * a + 0.0 });
      // 面具剪影（问号）
      const k = ease.outBack(prog(t, 0.2, 0.8));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W * 0.5 - 300, H * 0.5);
      ctx.scale(k, k);
      ctx.rotate(Math.sin(t * 2) * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath(); ctx.ellipse(0, 0, 92, 76, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 4; ctx.setLineDash([10, 9]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.ellipse(0, 0, 92, 76, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      D.text(ctx, '?', 0, 4, { size: 96, font: FONT.fun, color: theme.accent });
      ctx.restore();
      // 文字
      const slide = (1 - ease.out(prog(t, 0.25, 0.9))) * 60;
      D.text(ctx, `第${'一二三四五'[no - 1]}面`, W * 0.5 - 120 + slide, H * 0.5 - 70, { size: 30, align: 'left', color: theme.accent, alpha: a });
      D.text(ctx, title, W * 0.5 - 124 + slide * 1.4, H * 0.5 + 6, { size: 92, align: 'left', color: '#FFF8EC', alpha: a });
      D.text(ctx, sub, W * 0.5 - 120 + slide * 1.8, H * 0.5 + 96, { size: 26, align: 'left', color: 'rgba(255,248,236,0.65)', alpha: a * prog(t, 0.6, 1.2) });
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(W * 0.5 - 120, H * 0.5 + 62, 260 * ease.inOut(prog(t, 0.4, 1.2)), 3);
      ctx.restore();
    },
  };
}

// ---------- 面具揭晓 ----------
// 在场景画完后调用；lt = 从揭晓开始经过的时间
function maskReveal(ctx, lt, type, o = {}) {
  if (lt < 0) return;
  const info = MASK_INFO[type];
  const fadeOut = o.dur ? 1 - prog(lt, o.dur - 0.5, o.dur) : 1;
  // 去饱和 + 压暗（主角周围保留一圈聚光）
  const fk = ease.out(prog(lt, 0, 0.6));
  const grad = (rgb, aOut) => {
    if (!o.focus) return `rgba(${rgb},${aOut})`;
    const g = ctx.createRadialGradient(o.focus.x, o.focus.y, o.focus.r * 0.55, o.focus.x, o.focus.y, o.focus.r * 1.5);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${aOut})`);
    return g;
  };
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = grad('128,128,128', 0.9 * fk);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = grad('0,0,0', 0.42 * fk);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // 字幕卡
  const a = ease.out(prog(lt, 0.6, 1.1)) * fadeOut;
  if (a <= 0) return;
  const x = o.x || W - 330, y = o.y || H - 120;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.rotate(-0.025);
  ctx.fillStyle = 'rgba(16,14,20,0.85)';
  ctx.beginPath(); ctx.roundRect(-24, -78, 320, 156, 14); ctx.fill();
  ctx.strokeStyle = info.color; ctx.lineWidth = 2; ctx.stroke();
  drawMask(ctx, 42, 0, 4.4, type, lt);
  D.text(ctx, `面具 No.${info.no}`, 112, -50, { size: 19, align: 'left', color: 'rgba(255,255,255,0.65)' });
  const s = ease.outBack(prog(lt, 0.8, 1.2));
  ctx.save();
  ctx.translate(112, -4); ctx.scale(s, s);
  D.text(ctx, `「${info.name}」`, -12, 0, { size: 50, align: 'left', color: info.color });
  ctx.restore();
  D.text(ctx, `戴给：${info.to}`, 112, 48, { size: 23, align: 'left', color: '#FFF8EC', n: (lt - 1.2) * 10 });
  ctx.restore();
}

// ---------- 镜头 ----------
// keys: [[t, cx, cy, zoom], ...]，关键帧之间缓动；自动限制在画面范围内
function camAt(t, keys) {
  let k0 = keys[0], k1 = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i][0] && t <= keys[i + 1][0]) { k0 = keys[i]; k1 = keys[i + 1]; break; }
  }
  const f = k1[0] === k0[0] ? 1 : ease.inOut(clamp((t - k0[0]) / (k1[0] - k0[0])));
  const z = lerp(k0[3], k1[3], f);
  let cx = lerp(k0[1], k1[1], f), cy = lerp(k0[2], k1[2], f);
  cx = clamp(cx, W / (2 * z), W - W / (2 * z));
  cy = clamp(cy, H / (2 * z), H - H / (2 * z));
  return makeCam(cx, cy, z);
}
function makeCam(cx, cy, zoom) {
  return {
    cx, cy, zoom,
    apply(ctx) { ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy); },
    pt(x, y) { return { x: (x - cx) * zoom + W / 2, y: (y - cy) * zoom + H / 2 }; },
  };
}
// 把世界坐标的锚点转换到屏幕坐标
function screenAnchors(cam, anchors) {
  const out = {};
  for (const k in anchors) { const p = cam.pt(anchors[k].x, anchors[k].y); out[k] = { ...anchors[k], x: p.x, y: p.y }; }
  return out;
}

// 面具落到脸上的动画参数（给 drawHero 的 st.mask）
function maskDrop(lt, type, delay = 0.2) {
  if (lt < delay) return null;
  const k = prog(lt, delay, delay + 0.45);
  return { type, alpha: clamp(k * 3), dy: -(1 - ease.outBounce(k)) * 30, scale: 1 + (1 - k) * 0.4 };
}

// ---------- 彩蛋：躲在场景里的 Clawd ----------
// o: { x, y: 遮挡物上沿（Clawd 从这里探头）, u, peek: 0..1 露出多少, eyes, arms, look, flip, clip: true }
function spy(ctx, t, o) {
  const u = o.u || 2.6;
  const h = 10 * u;
  const peek = o.peek === undefined ? 1 : o.peek;
  if (peek <= 0) return;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.clip !== false) {
    ctx.beginPath();
    ctx.rect(o.x - 12 * u, o.y - h * 2.5, 24 * u, h * 2.5 + (o.clipExtra || 0));
    ctx.clip();
  }
  const by = o.y + (1 - peek) * h * 0.95 + (o.dy || 0);
  drawCritter(ctx, o.x, by, u, 'clawd', {
    t, eyes: o.eyes || 'normal', arms: o.arms, look: o.look === undefined ? 0 : o.look, lookY: o.lookY,
    flip: o.flip, shadow: false, tears: o.tears, sweat: o.sweat, blush: o.blush, walk: o.walk, mouth: o.mouth, seed: 5,
  });
  ctx.restore();
}

// ---------- 小部件 ----------
function stamp(ctx, str, x, y, lt, o = {}) {
  if (lt < 0) return;
  const k = prog(lt, 0, 0.25);
  const s = lerp(2.2, 1, ease.out(k));
  const a = k * (o.dur ? 1 - prog(lt, o.dur - 0.3, o.dur) : 1);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.rotate(o.rot === undefined ? -0.12 : o.rot);
  ctx.scale(s, s);
  const size = o.size || 30;
  ctx.font = D.font(size, FONT.fun);
  const w = ctx.measureText(str).width + size * 0.9;
  const col = o.color || '#E5484D';
  ctx.strokeStyle = col; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -size * 0.8, w, size * 1.6, 8); ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -size * 0.8 + 5, w - 10, size * 1.6 - 10, 5); ctx.stroke();
  D.text(ctx, str, 0, 2, { size, font: FONT.fun, color: col });
  ctx.restore();
}

function tag(ctx, str, x, y, o = {}) {
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  const size = o.size || 20;
  ctx.font = D.font(size, o.font || FONT.fun);
  const w = ctx.measureText(str).width + size * 1.0;
  ctx.fillStyle = o.bg || 'rgba(20,18,24,0.78)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.75, w, size * 1.5, size * 0.75); ctx.fill();
  D.text(ctx, str, x, y + 1, { size, font: o.font || FONT.fun, color: o.color || '#FFF8EC' });
  ctx.restore();
}

function fadeInOut(ctx, t, dur, fin = 0.6, fout = 0.6, color = '#000') {
  if (t < fin) D.fill(ctx, color, 1 - ease.out(t / fin));
  if (t > dur - fout) D.fill(ctx, color, ease.in(prog(t, dur - fout, dur)));
}

// ---------- 家具 / 场景元素 ----------
function floorPlanks(ctx, y, col1, col2, o = {}) {
  ctx.fillStyle = col1;
  ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = col2; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const yy = y + 12 + i * i * 6 + i * 8;
    if (yy > H) break;
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
    for (let j = 0; j < 9; j++) {
      const xx = (hash(i * 9 + j) * 1.2 + j) * 160 + (i % 2) * 60;
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + 10 + i * 6); ctx.stroke();
    }
  }
  if (o.shine) { const g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y); }
}

function wallClock(ctx, x, y, r, hours, minutes, o = {}) {
  ctx.save();
  ctx.fillStyle = o.rim || '#5A4636';
  ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = o.face || '#FFF8EA';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5A4636';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(x + Math.cos(a) * r * 0.8 - 1.5, y + Math.sin(a) * r * 0.8 - 1.5, 3, 3); }
  const ha = ((hours % 12) / 12 + minutes / 720) * Math.PI * 2 - Math.PI / 2;
  const ma = (minutes / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2B2622'; ctx.lineCap = 'round';
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * r * 0.5, y + Math.sin(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ma) * r * 0.75, y + Math.sin(ma) * r * 0.75); ctx.stroke();
  ctx.restore();
}

function plant(ctx, x, y, s = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // 叶子
  const leaves = [[-30, -120, -0.5], [25, -130, 0.45], [-5, -150, 0.05], [-40, -80, -0.9], [38, -90, 0.9], [10, -105, 0.25]];
  leaves.forEach(([lx, ly, rot], i) => {
    ctx.save();
    ctx.translate(0, -50);
    ctx.rotate(rot + Math.sin(t * 1.2 + i) * 0.03);
    ctx.fillStyle = i % 2 ? '#4E9A6B' : '#3F8A5D';
    ctx.beginPath(); ctx.ellipse(0, ly * 0.6 + 20, 16, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(-1, ly * 0.6 - 25, 2, 80);
    ctx.restore();
  });
  // 花盆
  ctx.fillStyle = '#C46A45';
  ctx.beginPath(); ctx.moveTo(-42, -60); ctx.lineTo(42, -60); ctx.lineTo(32, 0); ctx.lineTo(-32, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#A9553A'; ctx.fillRect(-46, -66, 92, 12);
  ctx.restore();
}

function windowFrame(ctx, x, y, w, h, drawSky, o = {}) {
  ctx.save();
  ctx.fillStyle = o.frame || '#7A5B45';
  ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  drawSky(ctx, x, y, w, h);
  ctx.restore();
  ctx.fillStyle = o.frame || '#7A5B45';
  ctx.fillRect(x + w / 2 - 4, y, 8, h);
  ctx.fillRect(x, y + h / 2 - 4, w, 8);
  if (o.sill !== false) ctx.fillRect(x - 22, y + h + 6, w + 44, 12);
}

module.exports = { camAt, makeCam, screenAnchors, L, chapterCard, maskReveal, maskDrop, spy, stamp, tag, fadeInOut, floorPlanks, wallClock, plant, windowFrame };
