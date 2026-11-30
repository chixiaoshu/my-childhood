// 绘图基础：字体、文字、对话气泡、旁白、像素网格、光效
const path = require('path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { clamp, ease, prog, hash, noise1 } = require('./util');

const W = 1280, H = 720; // 逻辑坐标系，渲染时按目标分辨率整体缩放

const FONT_DIR = path.join(__dirname, '../../assets/fonts');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'LXGWWenKai-Regular.ttf'), 'WenKai');
GlobalFonts.registerFromPath(path.join(FONT_DIR, 'ZCOOLKuaiLe-Regular.ttf'), 'KuaiLe');

const FONT = { body: 'WenKai', bold: 'WenKai', fun: 'KuaiLe' };
const INK = '#2B2622';
const PAPER = '#FFFBF2';

function font(size, fam = FONT.body) {
  return `${size}px ${fam}`;
}

// ---------- 文字排版 ----------
const NO_LINE_START = '，。！？、…—」）～,.!?';
function wrap(ctx, text, maxW) {
  const lines = [];
  let cur = '';
  for (const ch of text) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    const test = cur + ch;
    if (cur && ctx.measureText(test).width > maxW && !NO_LINE_START.includes(ch)) {
      lines.push(cur); cur = ch;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

// 逐字显现的文字（n 可以是小数：最后一个字半透明淡入）
function typedLine(ctx, line, x, y, nVisible, align = 'left') {
  const chars = [...line];
  const total = ctx.measureText(line).width;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const baseAlpha = ctx.globalAlpha;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    const a = clamp(nVisible - i);
    if (a <= 0) break;
    ctx.globalAlpha = baseAlpha * a;
    const lift = (1 - ease.out(a)) * 6;
    if (ctx.__bold) { ctx.lineWidth = ctx.__bold; ctx.strokeStyle = ctx.fillStyle; ctx.lineJoin = 'round'; ctx.strokeText(chars[i], cx, y + lift); }
    ctx.fillText(chars[i], cx, y + lift);
    cx += ctx.measureText(chars[i]).width;
  }
  ctx.globalAlpha = baseAlpha;
  ctx.textAlign = align;
}

function text(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.font = font(o.size || 28, o.font || FONT.body);
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 18; }
  if (o.stroke) {
    ctx.lineWidth = o.strokeWidth || 6;
    ctx.strokeStyle = o.stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = o.color || INK;
  if (o.n !== undefined) typedLine(ctx, str, x, y, o.n, ctx.textAlign);
  else ctx.fillText(str, x, y);
  ctx.restore();
}

// 旁白：多行、逐字显现、可带辉光
function caption(ctx, str, x, y, o = {}) {
  const size = o.size || 34;
  ctx.save();
  ctx.font = font(size, o.font || FONT.body);
  ctx.textBaseline = 'middle';
  const lines = o.noWrap ? str.split('\n') : wrap(ctx, str, o.maxW || 1000);
  const lh = size * (o.lineHeight || 1.45);
  let n = o.n === undefined ? Infinity : o.n;
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  const y0 = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    const ly = y0 + i * lh;
    if (o.shadow !== false) {
      ctx.save();
      ctx.fillStyle = o.shadowColor || 'rgba(0,0,0,0.55)';
      ctx.shadowColor = o.shadowColor || 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 12;
      typedLine(ctx, ln, x + 1.5, ly + 2, n, o.align || 'center');
      ctx.restore();
    }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 20; }
    ctx.fillStyle = o.color || '#FFF8EC';
    typedLine(ctx, ln, x, ly, n, o.align || 'center');
    ctx.shadowBlur = 0;
    n -= [...ln].length;
  });
  ctx.restore();
}

// ---------- 对话气泡 ----------
// o: { x, y: 气泡尾巴尖端位置, text, n: 可见字数, size, maxW, style: normal|shout|tiny|thought|whisper,
//      side: 'up'(气泡在尖端上方)|'down', dx: 气泡水平偏移, scale, alpha, bg, fg }
function bubble(ctx, o) {
  const style = o.style || 'normal';
  const size = o.size || (style === 'tiny' ? 17 : style === 'shout' ? 34 : 26);
  const fam = style === 'shout' ? FONT.bold : FONT.body;
  ctx.save();
  ctx.font = font(size, fam);
  const maxW = o.maxW || (style === 'shout' ? 520 : 400);
  const lines = wrap(ctx, o.text, maxW);
  const lw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = size * 1.32;
  const padX = style === 'shout' ? size * 1.1 : size * 0.72;
  const padY = style === 'shout' ? size * 0.85 : size * 0.5;
  const bw = lw + padX * 2;
  const bh = lines.length * lh + padY * 2 - (lh - size);
  const tail = o.tail === undefined ? (style === 'tiny' ? 10 : size * 0.75) : o.tail;
  const side = o.side || 'up';
  const margin = 10;
  let cx = clamp(o.x + (o.dx || 0), bw / 2 + margin, W - bw / 2 - margin);
  let cy = side === 'up' ? o.y - tail - bh / 2 : o.y + tail + bh / 2;
  if (o.cy !== undefined) cy = o.cy;
  const sc = o.scale === undefined ? 1 : o.scale;
  ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  ctx.translate(o.x, o.y);
  ctx.scale(sc, sc);
  ctx.translate(-o.x, -o.y);
  if (o.jitter) ctx.translate(o.jitter.x, o.jitter.y);

  const bg = o.bg || (style === 'shout' ? '#FFE14D' : style === 'thought' ? '#E9E4F7' : style === 'whisper' ? 'rgba(255,255,255,0.82)' : PAPER);
  const fg = o.fg || (style === 'shout' ? '#C8102E' : style === 'tiny' ? '#6B625A' : INK);
  const outline = o.outline || INK;
  const x0 = cx - bw / 2, y0 = cy - bh / 2;
  const tipX = o.x, tipY = o.y;
  const baseY = side === 'up' ? y0 + bh - 2 : y0 + 2;
  const baseX = clamp(tipX, x0 + 22, x0 + bw - 22);

  const shapePath = () => {
    ctx.beginPath();
    if (style === 'shout') {
      const pts = 22;
      const rx = bw / 2 + 6, ry = bh / 2 + 6;
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const r = i % 2 === 0 ? 1.0 : 1.16 + hash(i * 3.7) * 0.08;
        const px = cx + Math.cos(a) * rx * r, py = cy + Math.sin(a) * ry * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (tail > 0) {
        const bx = clamp(tipX, cx - rx * 0.5, cx + rx * 0.5);
        const by = side === 'up' ? cy + ry * 0.8 : cy - ry * 0.8;
        ctx.moveTo(bx - 16, by); ctx.lineTo(tipX, tipY); ctx.lineTo(bx + 14, by); ctx.closePath();
      }
    } else if (style === 'thought') {
      ctx.roundRect(x0, y0, bw, bh, bh / 2.2);
      const bumps = Math.max(3, Math.round(bw / 46));
      for (let i = 0; i < bumps; i++) {
        const bx = x0 + 18 + (i / (bumps - 1)) * (bw - 36);
        ctx.moveTo(bx + 16, y0 + 4); ctx.arc(bx, y0 + 4, 16, 0, Math.PI * 2);
        ctx.moveTo(bx + 16, y0 + bh - 4); ctx.arc(bx, y0 + bh - 4, 16, 0, Math.PI * 2);
      }
    } else {
      const r = style === 'tiny' ? 10 : 16;
      ctx.roundRect(x0, y0, bw, bh, r);
      if (tail > 0) {
        const tw = style === 'tiny' ? 7 : 12;
        ctx.moveTo(baseX - tw, baseY); ctx.lineTo(tipX, tipY); ctx.lineTo(baseX + tw, baseY); ctx.closePath();
      }
    }
  };

  // 阴影
  ctx.save();
  ctx.translate(3, 5);
  shapePath();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fill();
  ctx.restore();
  // 描边（双倍线宽后再填充 = 外描边，尾巴与气泡无缝融合）
  if (style !== 'whisper') {
    shapePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = style === 'tiny' ? 4 : 6;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }
  shapePath();
  ctx.fillStyle = bg;
  ctx.fill();
  if (style === 'thought' && tail > 0) {
    // 思考泡泡的小圆点
    for (let i = 0; i < 3; i++) {
      const k = (i + 1) / 4;
      const px = tipX + (baseX - tipX) * k, py = tipY + (baseY - tipY) * k;
      const r = 3 + i * 2.5;
      ctx.beginPath(); ctx.arc(px, py, r + 2.5, 0, Math.PI * 2); ctx.fillStyle = outline; ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
    }
  }
  // 文字
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  if (style === 'shout') ctx.__bold = 1.6;
  let n = o.n === undefined ? Infinity : o.n;
  const ty0 = cy - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    typedLine(ctx, ln, cx, ty0 + i * lh + (style === 'shout' ? 2 : 1), n, 'center');
    n -= [...ln].length;
  });
  ctx.__bold = 0;
  ctx.restore();
  return { x: cx, y: cy, w: bw, h: bh };
}

// 根据台词表绘制当前时刻所有气泡
// line: {t, who, text, dur, cps, style, ...}；anchors[who] = {x, y, side, dx}
function drawLines(ctx, t, lines, anchors) {
  for (const L of lines) {
    if (L.who === 'narr' || L.who === 'sfx') continue;
    const lt = t - L.t;
    if (lt < 0 || lt > L.dur) continue;
    const a = anchors[L.who] || anchors.default;
    if (!a) continue;
    const appear = ease.outBack(prog(lt, 0, 0.22));
    const vanish = prog(lt, L.dur - 0.22, L.dur);
    const n = lt * (L.cps || 14);
    let jitter = null;
    if (L.style === 'shout') {
      const k = 1 - prog(lt, 0, 0.8);
      jitter = { x: noise1(lt * 40, 3) * 6 * k, y: noise1(lt * 40, 9) * 6 * k };
    }
    bubble(ctx, {
      ...a, ...(L.anchor || {}),
      text: L.text, n, style: L.style, size: L.size,
      scale: appear * (1 - vanish * 0.25), alpha: 1 - vanish, jitter,
    });
  }
}

// ---------- 像素网格 ----------
// rows: 字符串数组；palette: {字符: 颜色}；'.' 或 ' ' 表示透明
function pixelGrid(ctx, x, y, u, rows, palette) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      // 轻微外扩，避免缩放后像素缝隙
      ctx.fillRect(x + c * u - 0.05, y + r * u - 0.05, u + 0.1, u + 0.1);
    }
  }
}

// ---------- 光效 / 后期 ----------
function glow(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function vignette(ctx, strength = 0.45, color = '0,0,0') {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(1, `rgba(${color},${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function fill(ctx, color, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(-10, -10, W + 20, H + 20);
  ctx.restore();
}

function vgrad(ctx, stops, x = 0, y = 0, w = W, h = H) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

// 星空（确定性）
function stars(ctx, t, n, o = {}) {
  const h = o.h || H * 0.7;
  for (let i = 0; i < n; i++) {
    const x = hash(i * 1.37 + (o.seed || 0)) * W;
    const y = hash(i * 2.91 + (o.seed || 0)) * h;
    const tw = 0.55 + 0.45 * Math.sin(t * (1 + hash(i) * 2) + i);
    const s = hash(i * 7.1) < 0.12 ? 2.4 : 1.4;
    const a = (o.alpha === undefined ? 1 : o.alpha) * tw * (o.reveal ? clamp(o.reveal * n - i) : 1);
    if (a <= 0) continue;
    ctx.fillStyle = `rgba(255,248,225,${a})`;
    ctx.fillRect(x, y, s, s);
    if (s > 2) { ctx.fillStyle = `rgba(255,248,225,${a * 0.35})`; ctx.fillRect(x - 2, y + 0.7, s + 4, 1); ctx.fillRect(x + 0.7, y - 2, 1, s + 4); }
  }
}

// 噪点纹理：预生成，渲染时以设备像素平铺
function makeGrainTiles(count = 6, size = 256) {
  const tiles = [];
  for (let k = 0; k < count; k++) {
    const c = createCanvas(size, size);
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    let s = 1234 + k * 999;
    for (let i = 0; i < size * size; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = (s >>> 24);
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    tiles.push(c);
  }
  return tiles;
}

module.exports = {
  W, H, FONT, INK, PAPER, font, wrap, typedLine, text, caption, bubble, drawLines,
  pixelGrid, glow, vignette, fill, vgrad, stars, makeGrainTiles,
};
