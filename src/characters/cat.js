// 默认主角：meme 风格的猫猫剪影（纯代码绘制，正面坐姿）
// 剪影 = 一种纯色 + 浅色眼睛/嘴巴，便于观众把自己代入；暗场景下自动加轮廓光。
const { clamp, hash } = require('../core/util');
const { drawMask } = require('./critter');

const DEF = {
  color: '#17151C',   // 剪影颜色
  eye: '#FFF6E8',     // 眼睛/嘴巴的浅色
  rim: null,          // 轮廓光颜色（暗场景用）
};

// 以 100 为基准高度的坐标系：脚底 (0,0)，耳尖约 (0,-104)
function drawCat(ctx, x, y, size, st = {}) {
  const t = st.t || 0;
  const k = size / 100;
  const color = st.color || DEF.color;
  const eyeCol = st.eyeColor || DEF.eye;
  const rim = st.rim || DEF.rim;
  const emo = st.emo || 'normal';
  const pose = st.pose || 'idle';
  const face = st.facing || 1;

  // ---- 姿态参数 ----
  let bob = 0, tilt = 0, sx = 1, sy = 1, headDY = 0, lift = 0;
  const breath = Math.sin(t * 2.2) * 0.012;
  sy += breath; sx -= breath * 0.5;
  if (pose === 'walk') {
    const p = (st.walk || 0) * Math.PI * 2;
    bob = Math.abs(Math.sin(p)) * 5;
    tilt = Math.sin(p) * 0.07;
  }
  if (pose === 'jump') { lift = st.jump === undefined ? 14 : st.jump; sy *= 1.06; sx *= 0.95; }
  if (pose === 'bow') { headDY = 9 * (st.bow === undefined ? 1 : st.bow); tilt = 0; }
  if (emo === 'sad' || emo === 'cry' || emo === 'tired') { headDY += 4; sy *= 0.97; }
  if (emo === 'small') { sx *= 0.86; sy *= 0.86; headDY += 5; }
  if (st.squash) { sx *= st.squash[0]; sy *= st.squash[1]; }

  const ctxSave = () => ctx.save();
  ctxSave();
  if (st.alpha !== undefined) ctx.globalAlpha *= st.alpha;
  ctx.translate(x, y);
  // 地面阴影
  if (st.shadow !== false && pose !== 'curl') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 40 * k * (1 - lift / 120), 5 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(0, -(bob + lift) * k);
  ctx.rotate(tilt + (st.lean || 0));
  ctx.scale(k * sx * face, k * sy);

  const anchors = {};
  const hx = 0, hy = -68 + headDY;

  if (pose === 'curl') {
    drawCurl(ctx, t, st, color, eyeCol, rim, emo);
    ctx.restore();
    return {
      head: { x: x + 26 * k * face, y: y - 30 * k, r: 20 * k },
      top: { x: x, y: y - 50 * k },
      handL: { x, y: y - 10 * k }, handR: { x, y: y - 10 * k },
    };
  }

  // ---- 爪子（手臂）位置 ----
  let pawL = { x: -13, y: -4 }, pawR = { x: 13, y: -4 }, armsVisible = false;
  const wig = Math.sin(t * 14) * 3;
  switch (pose) {
    case 'phone': pawL = { x: -9, y: -38 }; pawR = { x: 9, y: -38 }; armsVisible = true; break;
    case 'carry': pawL = { x: -27, y: -30 }; pawR = { x: 27, y: -30 }; armsVisible = true; break;
    case 'armsUp': pawL = { x: -38, y: -92 + wig }; pawR = { x: 38, y: -92 - wig }; armsVisible = true; break;
    case 'jump': pawL = { x: -40, y: -84 + wig }; pawR = { x: 40, y: -84 - wig }; armsVisible = true; break;
    case 'wave': pawR = { x: 40, y: -82 + Math.sin(t * 9) * 6 }; armsVisible = true; break;
    case 'pat': pawR = { x: 52 + Math.sin(t * 6) * 2, y: -52 + Math.abs(Math.sin(t * 6)) * -4 }; armsVisible = true; break;
    case 'hug': pawL = { x: -30, y: -42 }; pawR = { x: 30, y: -42 }; armsVisible = true; break;
    case 'point': pawR = { x: 50, y: -60 }; armsVisible = true; break;
    case 'cover': pawL = { x: -11, y: -70 + headDY }; pawR = { x: 11, y: -70 + headDY }; armsVisible = true; break;
    case 'hold': pawL = { x: -16, y: -36 }; pawR = { x: 16, y: -36 }; armsVisible = true; break;
  }
  if (st.paws) { if (st.paws.L) pawL = st.paws.L; if (st.paws.R) pawR = st.paws.R; armsVisible = true; }

  // ---- 剪影路径 ----
  const earSet = {
    normal: [[-28, -82], [-8, -91], [-27, -106]],
    up: [[-28, -82], [-8, -91], [-28, -112]],
    down: [[-29, -81], [-10, -90], [-39, -97]],
    flat: [[-29, -79], [-9, -88], [-45, -90]],
  };
  let ear = 'normal';
  if (emo === 'sad' || emo === 'cry' || emo === 'tired' || emo === 'small') ear = 'down';
  if (emo === 'angry' || emo === 'shout') ear = 'flat';
  if (emo === 'surprised' || emo === 'happy') ear = 'up';
  const earTw = Math.sin(t * 1.3 + 2) > 0.97 ? 3 : 0; // 偶尔抖耳朵
  const E = earSet[ear];

  // 三角形统一顺时针绕行，避免与头部重叠处因 nonzero 规则被「抵消」出缝
  const tri = (x1, y1, x2, y2, x3, y3) => {
    const cr = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
    ctx.moveTo(x1, y1);
    if (cr < 0) { ctx.lineTo(x3, y3); ctx.lineTo(x2, y2); } else { ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); }
    ctx.closePath();
  };
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.bezierCurveTo(-46, -20, -32, -44, -20, -54);
    ctx.lineTo(20, -54);
    ctx.bezierCurveTo(32, -44, 46, -20, 34, 0);
    ctx.closePath();
    ctx.ellipse(hx, hy, 31, 25, 0, 0, Math.PI * 2);
    // 耳朵
    tri(E[0][0], E[0][1] + headDY, E[1][0], E[1][1] + headDY, E[2][0] - earTw, E[2][1] + headDY - earTw);
    tri(-E[0][0], E[0][1] + headDY, -E[1][0], E[1][1] + headDY, -E[2][0], E[2][1] + headDY);
    // 腮毛
    for (const s of [-1, 1]) {
      tri(s * 26, hy - 2, s * 37, hy + 6, s * 27, hy + 9);
      tri(s * 24, hy + 8, s * 32, hy + 17, s * 20, hy + 16);
    }
    // 炸毛（生气）
    const puff = st.puff !== undefined ? st.puff : (emo === 'angry' || emo === 'shout' ? 1 : 0);
    if (puff > 0) {
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI + (i / (n - 1)) * Math.PI;
        const r1 = 26, r2 = 26 + (6 + hash(i) * 6) * puff;
        const cx = hx + Math.cos(a) * 31, cy = hy + Math.sin(a) * 25;
        const nx = Math.cos(a), ny = Math.sin(a);
        tri(cx - ny * 4, cy + nx * 4, cx + nx * (r2 - r1), cy + ny * (r2 - r1), cx + ny * 4, cy - nx * 4);
      }
      for (let i = 0; i < 10; i++) {
        const s = i < 5 ? -1 : 1, j = i % 5;
        const py = -48 + j * 9, px = s * (22 + j * 4.2);
        tri(px, py - 4, px + s * (7 + hash(i + 9) * 5) * puff, py + 1, px, py + 5);
      }
    }
    // 脚爪（放下时）
    if (!armsVisible || pose === 'wave' || pose === 'pat' || pose === 'point') {
      if (pawL.y > -10) { ctx.moveTo(-4, -4); ctx.ellipse(pawL.x, pawL.y, 9, 5.5, 0, 0, Math.PI * 2); }
      else { ctx.moveTo(-4, -4); ctx.ellipse(-13, -4, 9, 5.5, 0, 0, Math.PI * 2); }
      if (pawR.y > -10) { ctx.moveTo(22, -4); ctx.ellipse(pawR.x, pawR.y, 9, 5.5, 0, 0, Math.PI * 2); }
    }
  };
  const tailSway = Math.sin(t * (emo === 'angry' || emo === 'shout' ? 7 : 1.6)) * (emo === 'sad' || emo === 'cry' ? 4 : 10);
  const tailPath = () => {
    ctx.beginPath();
    ctx.moveTo(28, -6);
    if (emo === 'sad' || emo === 'cry' || emo === 'tired' || emo === 'small') {
      ctx.bezierCurveTo(48, -2, 60, 0, 64 + tailSway * 0.3, -4);
    } else {
      ctx.bezierCurveTo(56, -8, 58 + tailSway * 0.4, -30, 46 + tailSway, -52);
    }
  };
  const armPath = () => {
    ctx.beginPath();
    if (!armsVisible) return;
    const shoulders = [[-18, -44], [18, -44]];
    const paws = [pawL, pawR];
    for (let i = 0; i < 2; i++) {
      if (paws[i].y > -10 && (pose === 'wave' || pose === 'pat' || pose === 'point')) continue;
      ctx.moveTo(shoulders[i][0], shoulders[i][1]);
      ctx.lineTo(paws[i].x, paws[i].y);
    }
  };
  const pawsPath = () => {
    ctx.beginPath();
    if (!armsVisible) return;
    for (const p of [pawL, pawR]) { if (p.y > -10 && (pose === 'wave' || pose === 'pat' || pose === 'point')) continue; ctx.moveTo(p.x + 7.5, p.y); ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2); }
  };
  const whiskers = () => {
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(s * 20, hy + 4); ctx.lineTo(s * 50, hy - 1);
      ctx.moveTo(s * 20, hy + 7); ctx.lineTo(s * 51, hy + 8);
      ctx.moveTo(s * 20, hy + 10); ctx.lineTo(s * 47, hy + 16);
    }
  };

  const paint = (col, extra) => {
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    tailPath(); ctx.lineWidth = 9 + extra; ctx.stroke();
    armPath(); ctx.lineWidth = 11 + extra; ctx.stroke();
    bodyPath(); if (extra) { ctx.lineWidth = extra; ctx.stroke(); } ctx.fill();
    pawsPath(); if (extra) { ctx.lineWidth = extra; ctx.stroke(); } ctx.fill();
    whiskers(); ctx.lineWidth = 1.6 + extra * 0.6; ctx.stroke();
  };
  if (rim) {
    ctx.save();
    ctx.globalAlpha *= 0.9;
    ctx.shadowColor = rim; ctx.shadowBlur = 14 * k;
    paint(rim, 4.5 / Math.max(0.6, k));
    ctx.restore();
  }
  paint(color, 0);

  // ---- 面部（浅色） ----
  const maskA = st.mask ? (st.mask.alpha === undefined ? 1 : st.mask.alpha) : 0;
  if (maskA < 1) drawCatFace(ctx, hx, hy, t, st, emo, eyeCol, color);

  if (st.sweat) {
    const kk = clamp(st.sweat);
    ctx.fillStyle = '#9AD8FF';
    const sy0 = hy - 26 - (1 - kk) * 8 + Math.sin(t * 3) * 1.5;
    ctx.beginPath(); ctx.moveTo(36, sy0 - 7); ctx.quadraticCurveTo(42, sy0 + 2, 36, sy0 + 4); ctx.quadraticCurveTo(30, sy0 + 2, 36, sy0 - 7); ctx.fill();
  }
  if (st.anger) {
    // 💢 生气符号
    ctx.strokeStyle = '#FF4D5A'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    const ax = -34, ay = hy - 30, s = 7 + Math.sin(t * 12) * 1.2;
    ctx.beginPath();
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.moveTo(ax + dx * s * 0.3, ay + dy * s); ctx.quadraticCurveTo(ax + dx * s * 0.3, ay + dy * s * 0.3, ax + dx * s, ay + dy * s * 0.3);
    }
    ctx.stroke();
  }
  if (st.mask && maskA > 0) {
    ctx.save();
    ctx.globalAlpha *= maskA;
    ctx.scale(face, 1);
    drawMask(ctx, hx, hy + 2 + (st.mask.dy || 0), 4.7 * (st.mask.scale || 1), st.mask.type, t, st.mask);
    ctx.restore();
  }
  ctx.restore();

  // ---- 锚点（世界坐标，近似） ----
  const toW = (px, py) => {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const X = px * k * sx * face, Y = py * k * sy;
    return { x: x + X * c - Y * s, y: y - (bob + lift) * k + X * s + Y * c };
  };
  anchors.head = { ...toW(hx, hy), r: 30 * k };
  anchors.top = toW(0, -108 + headDY);
  anchors.handL = toW(pawL.x, pawL.y);
  anchors.handR = toW(pawR.x, pawR.y);
  anchors.chest = toW(0, -36);
  return anchors;
}

function drawCatFace(ctx, hx, hy, t, st, emo, eyeCol, color) {
  const look = (st.look || 0) * 3, lookY = (st.lookY || 0) * 3;
  let e = emo;
  const blink = (t + hash(st.seed || 3) * 2.7) % 4.1 < 0.12;
  if ((e === 'normal' || e === 'small') && blink && !st.noBlink) e = 'blink';
  const ex = 12, ey = hy - 2;
  ctx.save();
  ctx.fillStyle = eyeCol; ctx.strokeStyle = eyeCol;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const eyeBall = (s, rx, ry, pr, pry) => {
    ctx.beginPath(); ctx.ellipse(s * ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = eyeCol; ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * ex + look, ey + 0.5 + lookY, pr, pry, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    ctx.beginPath(); ctx.arc(s * ex + look - 1.2, ey - 2 + lookY, 1.2, 0, Math.PI * 2); ctx.fillStyle = eyeCol; ctx.fill();
  };
  const lid = (s, inner) => {
    // 遮住眼睛上半部分的斜线（inner=true：内侧低 → 生气；false：外侧低 → 难过）
    ctx.beginPath();
    const o = s * ex;
    if (inner) { ctx.moveTo(o - s * 9, ey - 12); ctx.lineTo(o + s * 9, ey - 12); ctx.lineTo(o + s * 9, ey - 6); ctx.lineTo(o - s * 9, ey + 1); }
    else { ctx.moveTo(o - s * 9, ey - 12); ctx.lineTo(o + s * 9, ey - 12); ctx.lineTo(o + s * 9, ey + 1); ctx.lineTo(o - s * 9, ey - 6); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  ctx.lineWidth = 2.6;
  switch (e) {
    case 'blink':
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * ex - 5, ey + 1); ctx.lineTo(s * ex + 5, ey + 1); ctx.stroke(); }
      break;
    case 'happy':
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * ex - 5.5, ey + 2.5); ctx.quadraticCurveTo(s * ex, ey - 6, s * ex + 5.5, ey + 2.5); ctx.stroke(); }
      break;
    case 'sad':
      for (const s of [-1, 1]) { eyeBall(s, 5.2, 6.2, 2.8, 4.2); lid(s, false); }
      break;
    case 'angry':
    case 'shout':
      for (const s of [-1, 1]) { eyeBall(s, 5.6, 6.2, 2.4, 3.2); lid(s, true); }
      break;
    case 'cry':
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * ex - 5.5, ey - 1); ctx.quadraticCurveTo(s * ex, ey + 6, s * ex + 5.5, ey - 1); ctx.stroke(); }
      break;
    case 'tired':
      for (const s of [-1, 1]) { eyeBall(s, 5.2, 6, 2.6, 3.6); ctx.fillStyle = color; ctx.fillRect(s * ex - 8, ey - 9, 16, 9); ctx.fillStyle = eyeCol; ctx.fillRect(s * ex - 6, ey - 0.6, 12, 1.6); }
      break;
    case 'surprised':
      for (const s of [-1, 1]) { eyeBall(s, 7, 7.5, 1.8, 1.8); }
      break;
    case 'blank':
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * ex, ey, 2.4, 0, Math.PI * 2); ctx.fill(); }
      break;
    default:
      for (const s of [-1, 1]) eyeBall(s, 5.2, 6.6, 3, 5);
  }
  // 嘴
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = eyeCol;
  const my = hy + 10;
  if (emo === 'shout') {
    ctx.beginPath(); ctx.ellipse(0, my + 3, 7, 6.5, 0, 0, Math.PI * 2); ctx.fillStyle = eyeCol; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, my + 5.5, 4, 2.6, 0, 0, Math.PI * 2); ctx.fillStyle = '#FF7A8A'; ctx.fill();
  } else if (emo === 'surprised') {
    ctx.beginPath(); ctx.ellipse(0, my + 2, 3, 3.5, 0, 0, Math.PI * 2); ctx.fillStyle = eyeCol; ctx.fill();
  } else if (emo === 'cry') {
    ctx.beginPath(); ctx.moveTo(-6, my + 4); ctx.quadraticCurveTo(-3, my - 1, 0, my + 3); ctx.quadraticCurveTo(3, my - 1, 6, my + 4); ctx.stroke();
  } else if (emo === 'sad' || emo === 'tired' || emo === 'small') {
    ctx.beginPath(); ctx.moveTo(-4, my + 3); ctx.quadraticCurveTo(0, my - 1, 4, my + 3); ctx.stroke();
  } else if (emo === 'angry') {
    ctx.beginPath(); ctx.moveTo(-5, my + 2); ctx.lineTo(5, my + 2); ctx.stroke();
  } else {
    // ω
    ctx.beginPath(); ctx.moveTo(-6, my); ctx.quadraticCurveTo(-3, my + 4.5, 0, my); ctx.quadraticCurveTo(3, my + 4.5, 6, my); ctx.stroke();
  }
  // 眼泪
  const tears = st.tears === true ? 1 : st.tears || (emo === 'cry' ? 1 : 0);
  if (tears) {
    ctx.fillStyle = '#8FD3FF';
    for (const s of [-1, 1]) {
      ctx.globalAlpha = 0.9 * tears;
      ctx.beginPath();
      ctx.moveTo(s * ex - 3, ey + 4);
      const w = 1.6 + Math.sin(t * 8 + s) * 0.5;
      ctx.lineTo(s * ex - w - 1, ey + 30); ctx.quadraticCurveTo(s * ex, ey + 34, s * ex + w + 1, ey + 30); ctx.lineTo(s * ex + 2, ey + 4);
      ctx.fill();
      for (let j = 0; j < 3; j++) {
        const ph = (t * 1.8 + j / 3 + (s > 0 ? 0.4 : 0)) % 1;
        ctx.globalAlpha = tears * (1 - ph);
        ctx.beginPath(); ctx.arc(s * (ex + 6 + ph * 10), ey + 34 + ph * 30, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (st.blush) {
    ctx.globalAlpha = clamp(st.blush) * 0.75;
    ctx.fillStyle = '#FF8FA3';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 20, hy + 8, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// 蜷缩成一团（自我否定时）
function drawCurl(ctx, t, st, color, eyeCol, rim, emo) {
  const br = Math.sin(t * 1.5) * 1.2;
  const path = () => {
    ctx.beginPath();
    ctx.ellipse(0, -24 - br * 0.5, 46, 25 + br, 0, 0, Math.PI * 2);
    ctx.moveTo(14, -40); ctx.ellipse(24, -36, 20, 17, 0, 0, Math.PI * 2);
    ctx.moveTo(14, -48); ctx.lineTo(10, -60); ctx.lineTo(22, -52); ctx.closePath();
    ctx.moveTo(30, -50); ctx.lineTo(42, -58); ctx.lineTo(40, -44); ctx.closePath();
  };
  const tail = () => { ctx.beginPath(); ctx.moveTo(-42, -16); ctx.bezierCurveTo(-46, 4, 10, 4, 34, -8); };
  const paint = (c, extra) => {
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round';
    tail(); ctx.lineWidth = 9 + extra; ctx.stroke();
    path(); if (extra) { ctx.lineWidth = extra; ctx.stroke(); } ctx.fill();
  };
  if (rim) { ctx.save(); ctx.shadowColor = rim; ctx.shadowBlur = 10; paint(rim, 4); ctx.restore(); }
  paint(color, 0);
  // 闭着的眼 + 眼泪
  ctx.strokeStyle = eyeCol; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const ex of [17, 31]) { ctx.beginPath(); ctx.moveTo(ex - 4, -37); ctx.quadraticCurveTo(ex, -33, ex + 4, -37); ctx.stroke(); }
  if (emo === 'cry' || st.tears) {
    ctx.fillStyle = '#8FD3FF';
    for (let j = 0; j < 3; j++) {
      const ph = (t * 1.4 + j / 3) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.arc(20 + j * 5, -32 + ph * 30, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

module.exports = { drawCat, CAT_DEFAULTS: DEF };
