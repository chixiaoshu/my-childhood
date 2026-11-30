// 像素小生物渲染器：Clawd 以及同一画风的爸爸、妈妈、朋友、路人
// 坐标：(x, y) = 脚底中心点；u = 一个像素格的边长（逻辑像素）
const { clamp, hash, noise1 } = require('../core/util');
const { pixelGrid } = require('../core/draw');

const EYE = '#1F1E1D';

// Clawd 的像素结构取自 Claude Code 终端里的那只小橙子：
//   ▐▛███▜▌
//  ▝▜█████▛▘
//    ▘▘ ▝▝
// → 12×8 的身体、两只竖长的眼睛、两侧小手、四条小短腿
const SPECS = {
  clawd: { w: 12, h: 8, color: '#D97757', shade: '#C0623F', eyes: [2, 9], eyeRow: 2, armRow: 4, legs: [1, 3, 8, 10] },
  clawdKid: { w: 10, h: 7, color: '#E08566', shade: '#C86C4C', eyes: [2, 7], eyeRow: 2, armRow: 4, legs: [1, 3, 6, 8] },
  mom: { w: 12, h: 10, color: '#E99B83', shade: '#D4826A', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9], acc: ['bun', 'apron', 'lashes', 'cheeks'] },
  dad: { w: 14, h: 10, color: '#B9683F', shade: '#9E5532', eyes: [3, 10], eyeRow: 3, armRow: 5, legs: [2, 4, 9, 11], acc: ['tuft', 'glasses'] },
  xiaolan: { w: 12, h: 9, color: '#72B4E6', shade: '#5B9BCF', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9], round: 2, acc: ['cheeks', 'antenna'] },
  clerk: { w: 12, h: 9, color: '#7DBA92', shade: '#66A27B', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9], acc: ['cap', 'tag'] },
  auntie: { w: 13, h: 10, color: '#B993D3', shade: '#A07DBA', eyes: [3, 9], eyeRow: 4, armRow: 6, legs: [2, 4, 8, 10], round: 1, acc: ['perm', 'pearls', 'cheeks'] },
  waiter: { w: 12, h: 10, color: '#EFE5D3', shade: '#D9CCB4', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9], acc: ['bowtie', 'hairline'] },
  police: { w: 12, h: 10, color: '#3D6FB6', shade: '#2F5A96', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9], acc: ['policeCap'] },
  gray: { w: 12, h: 10, color: '#7E838C', shade: '#6A6E77', eyes: [3, 8], eyeRow: 3, armRow: 5, legs: [2, 4, 7, 9] },
  gray2: { w: 14, h: 11, color: '#6E727B', shade: '#5B5F68', eyes: [3, 10], eyeRow: 3, armRow: 6, legs: [2, 4, 9, 11], acc: ['tie'] },
};

function R(ctx, bx, by, u, c, r, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(bx + c * u - 0.04, by + r * u - 0.04, w * u + 0.08, h * u + 0.08);
}

function autoBlink(t, seed = 0) {
  const p = (t + hash(seed) * 3.1) % 3.9;
  return p < 0.13;
}

// st: { t, walk, eyes, look, lookY, arms:{L:{dx,dy,len},R:{...}}, mouth, blush, sweat, tears,
//       squash:[sx,sy], lean, flip, alpha, mask:{type,alpha,dy}, seed, color }
function drawCritter(ctx, x, y, u, specName, st = {}) {
  const sp = typeof specName === 'string' ? SPECS[specName] : specName;
  const t = st.t || 0;
  const w = sp.w, h = sp.h;
  const legH = 2;
  ctx.save();
  if (st.alpha !== undefined) ctx.globalAlpha *= st.alpha;
  ctx.translate(x, y);
  // 地面阴影
  if (st.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 0, (w / 2 + 1) * u, u * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (st.lean) ctx.rotate(st.lean);
  const sq = st.squash || [1, 1];
  ctx.scale((st.flip ? -1 : 1) * sq[0], sq[1]);

  // 走路：两组腿交替抬起
  let legLiftA = 0, legLiftB = 0, bodyBob = 0;
  if (st.walk !== undefined && st.walk !== null && st.walk !== false) {
    const s = Math.sin(st.walk * Math.PI * 2);
    legLiftA = s > 0 ? Math.min(1, s * 2) : 0;
    legLiftB = s < 0 ? Math.min(1, -s * 2) : 0;
    bodyBob = Math.abs(s) * 0.5;
  }
  const bob = (st.bob || 0) + bodyBob;
  const bx = (-w / 2) * u;
  const by = -(legH + h + bob) * u;
  const col = st.color || sp.color;
  const shade = st.shade || sp.shade;

  // 腿
  sp.legs.forEach((lc, i) => {
    const lift = i % 2 === 0 ? legLiftA : legLiftB;
    const lh = legH + bob - lift * 0.8;
    R(ctx, bx, by, u, lc, h, 1, lh, shade);
  });

  // 手臂
  const arms = st.arms || {};
  const armDef = (side) => ({ dx: 0, dy: 0, len: 2, ...(arms[side] || {}) });
  const AL = armDef('L'), AR = armDef('R');
  R(ctx, bx, by, u, -AL.len + AL.dx, sp.armRow + AL.dy, AL.len, 2, col);
  R(ctx, bx, by, u, w + AR.dx, sp.armRow + AR.dy, AR.len, 2, col);

  // 身体
  const rd = sp.round || 0;
  if (rd) {
    R(ctx, bx, by, u, rd, 0, w - rd * 2, h, col);
    R(ctx, bx, by, u, 0, rd, w, h - rd * 2 + (rd > 1 ? 1 : 0), col);
    if (rd > 1) { R(ctx, bx, by, u, 1, 1, w - 2, h - 1, col); }
  } else {
    R(ctx, bx, by, u, 0, 0, w, h, col);
  }
  // 底部阴影带
  R(ctx, bx, by, u, rd ? 1 : 0, h - 1, w - (rd ? 2 : 0), 1, shade);
  // 顶部高光
  ctx.globalAlpha *= 0.18;
  R(ctx, bx, by, u, rd ? rd : 0, 0, w - (rd ? rd * 2 : 0), 1, '#FFFFFF');
  ctx.globalAlpha /= 0.18;

  // 配饰（身体层）
  (sp.acc || []).forEach((a) => ACC[a] && ACC[a].body && ACC[a].body(ctx, bx, by, u, sp, st));

  // 脸
  const maskA = st.mask ? (st.mask.alpha === undefined ? 1 : st.mask.alpha) : 0;
  if (maskA < 1) drawFace(ctx, bx, by, u, sp, st, t);
  (sp.acc || []).forEach((a) => ACC[a] && ACC[a].face && ACC[a].face(ctx, bx, by, u, sp, st));

  // 面具
  if (st.mask && maskA > 0) {
    ctx.save();
    ctx.globalAlpha *= maskA;
    const m = st.mask;
    const mcx = bx + (w / 2) * u;
    const mcy = by + (sp.eyeRow + 1.6) * u + (m.dy || 0) * u;
    drawMask(ctx, mcx, mcy, u * (m.scale || 1) * (w / 12), m.type, t, m);
    ctx.restore();
  }
  ctx.restore();
}

function drawFace(ctx, bx, by, u, sp, st, t) {
  let eyes = st.eyes || 'normal';
  if (eyes === 'normal' && !st.noBlink && autoBlink(t, st.seed || 0)) eyes = 'blink';
  const lx = st.look || 0, ly = st.lookY || 0;
  const r0 = sp.eyeRow;
  sp.eyes.forEach((c0, idx) => {
    const c = c0 + lx;
    const r = r0 + ly;
    const isLeft = idx === 0;
    switch (eyes) {
      case 'blink':
      case 'closed':
        R(ctx, bx, by, u, c - 0.25, r + 1.25, 1.5, 0.5, EYE); break;
      case 'happy': // ^ ^
        R(ctx, bx, by, u, c - 0.5, r + 1, 0.5, 0.75, EYE);
        R(ctx, bx, by, u, c, r + 0.5, 1, 0.5, EYE);
        R(ctx, bx, by, u, c + 1, r + 1, 0.5, 0.75, EYE);
        break;
      case 'sad':
      case 'cry': {
        R(ctx, bx, by, u, c, r + 0.75, 1, 1.25, EYE);
        // 八字眉：内侧高
        const inner = isLeft ? 1 : -1;
        R(ctx, bx, by, u, c - 0.25 * inner + (isLeft ? -0.25 : 0.25), r - 0.25, 0.75, 0.5, EYE);
        R(ctx, bx, by, u, c + 0.5 * inner + (isLeft ? 0.25 : -0.25), r - 0.65, 0.75, 0.5, EYE);
        break;
      }
      case 'angry': {
        R(ctx, bx, by, u, c, r + 0.75, 1, 1.25, EYE);
        const inner = isLeft ? 1 : -1;
        R(ctx, bx, by, u, c - 0.25 * inner + (isLeft ? -0.25 : 0.25), r - 0.55, 0.75, 0.5, EYE);
        R(ctx, bx, by, u, c + 0.5 * inner + (isLeft ? 0.25 : -0.25), r - 0.1, 0.75, 0.5, EYE);
        break;
      }
      case 'wide':
        R(ctx, bx, by, u, c - 0.25, r - 0.25, 1.5, 2.5, EYE);
        R(ctx, bx, by, u, c + 0.25, r + 0.1, 0.5, 0.5, '#FFFFFF');
        break;
      case 'dot':
        R(ctx, bx, by, u, c + 0.15, r + 0.8, 0.7, 0.7, EYE); break;
      case 'down':
        R(ctx, bx, by, u, c, r + 1.0, 1, 1.0, EYE); break;
      case 'tired':
        R(ctx, bx, by, u, c, r + 1.0, 1, 1.0, EYE);
        R(ctx, bx, by, u, c - 0.25, r + 0.75, 1.5, 0.35, EYE); break;
      case 'sparkle':
        R(ctx, bx, by, u, c - 0.25, r - 0.25, 1.5, 2.5, EYE);
        R(ctx, bx, by, u, c + 0.25, r + 0.1, 0.5, 0.5, '#FFFFFF');
        R(ctx, bx, by, u, c - 0.1, r + 1.4, 0.35, 0.35, '#FFFFFF');
        break;
      default:
        R(ctx, bx, by, u, c, r, 1, 2, EYE);
    }
  });
  // 腮红
  if (st.blush) {
    ctx.globalAlpha *= clamp(st.blush);
    sp.eyes.forEach((c, i) => R(ctx, bx, by, u, c + (i === 0 ? -1 : 1), sp.eyeRow + 2.3, 1, 0.6, '#F06A8A'));
    ctx.globalAlpha /= clamp(st.blush) || 1;
  }
  // 嘴
  if (st.mouth) {
    const mc = sp.w / 2, mr = sp.eyeRow + 3;
    switch (st.mouth) {
      case 'o': R(ctx, bx, by, u, mc - 0.5, mr, 1, 1, EYE); break;
      case 'open': R(ctx, bx, by, u, mc - 1, mr - 0.2, 2, 1.6, EYE); R(ctx, bx, by, u, mc - 0.5, mr + 0.8, 1, 0.6, '#E5484D'); break;
      case 'shout': R(ctx, bx, by, u, mc - 1.5, mr - 0.4, 3, 2.2, EYE); R(ctx, bx, by, u, mc - 1, mr + 1.0, 2, 0.7, '#E5484D'); break;
      case 'smile':
        R(ctx, bx, by, u, mc - 1.5, mr, 0.5, 0.5, EYE); R(ctx, bx, by, u, mc - 1, mr + 0.5, 2, 0.5, EYE); R(ctx, bx, by, u, mc + 1, mr, 0.5, 0.5, EYE); break;
      case 'frown':
        R(ctx, bx, by, u, mc - 1.5, mr + 0.5, 0.5, 0.5, EYE); R(ctx, bx, by, u, mc - 1, mr, 2, 0.5, EYE); R(ctx, bx, by, u, mc + 1, mr + 0.5, 0.5, 0.5, EYE); break;
      case 'line': R(ctx, bx, by, u, mc - 1, mr + 0.3, 2, 0.45, EYE); break;
      case 'wavy':
        for (let i = 0; i < 4; i++) R(ctx, bx, by, u, mc - 2 + i, mr + (i % 2) * 0.4, 1, 0.45, EYE); break;
    }
  }
  // 眼泪
  if (st.tears) {
    const k = st.tears === true ? 1 : st.tears;
    sp.eyes.forEach((c, i) => {
      for (let j = 0; j < 4; j++) {
        const ph = ((t * 1.6 + j / 4 + i * 0.37) % 1);
        ctx.globalAlpha *= k * (1 - ph * 0.6);
        R(ctx, bx, by, u, c + 0.15, sp.eyeRow + 2 + ph * 3.2, 0.7, 0.7, '#8FD3FF');
        ctx.globalAlpha /= k * (1 - ph * 0.6) || 1;
      }
    });
  }
  // 汗珠
  if (st.sweat) {
    const k = clamp(st.sweat);
    const dy = (1 - k) * -1 + Math.sin(t * 3) * 0.15;
    const c = sp.w - 0.5, r = -0.5 + dy;
    R(ctx, bx, by, u, c + 0.25, r, 0.5, 0.5, '#9AD8FF');
    R(ctx, bx, by, u, c, r + 0.5, 1, 1, '#9AD8FF');
    R(ctx, bx, by, u, c + 0.2, r + 0.6, 0.3, 0.3, '#FFFFFF');
  }
}

// ---------- 配饰 ----------
const ACC = {
  bun: {
    body: (ctx, bx, by, u, sp) => {
      const c = sp.w / 2;
      R(ctx, bx, by, u, c - 2, -2.2, 4, 2.4, '#5A3726');
      R(ctx, bx, by, u, c - 1.5, -2.6, 3, 0.6, '#5A3726');
      R(ctx, bx, by, u, 0, 0, sp.w, 1.2, '#5A3726');
      R(ctx, bx, by, u, 0, 1.2, 1, 1.3, '#5A3726');
      R(ctx, bx, by, u, sp.w - 1, 1.2, 1, 1.3, '#5A3726');
      R(ctx, bx, by, u, c + 1, -1.8, 1, 0.5, '#E5484D');
    },
  },
  apron: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, 2.5, sp.h - 4.5, sp.w - 5, 4.5, '#FFF5E6');
      R(ctx, bx, by, u, 4.5, sp.h - 3, sp.w - 9, 1.2, '#F6D9C2');
      R(ctx, bx, by, u, 2.5, sp.h - 4.5, sp.w - 5, 0.4, '#E8CDB5');
    },
  },
  lashes: {
    face: (ctx, bx, by, u, sp, st) => {
      if (st.mask && (st.mask.alpha === undefined || st.mask.alpha >= 1)) return;
      const e = st.eyes || 'normal';
      if (e !== 'normal' && e !== 'wide') return;
      R(ctx, bx, by, u, sp.eyes[0] - 0.6, sp.eyeRow - 0.1 + (st.lookY || 0), 0.6, 0.4, EYE);
      R(ctx, bx, by, u, sp.eyes[1] + 1, sp.eyeRow - 0.1 + (st.lookY || 0), 0.6, 0.4, EYE);
    },
  },
  cheeks: {
    face: (ctx, bx, by, u, sp, st) => {
      if (st.mask) return;
      ctx.globalAlpha *= 0.45;
      R(ctx, bx, by, u, sp.eyes[0] - 1.2, sp.eyeRow + 2.4, 1.2, 0.6, '#F27C8F');
      R(ctx, bx, by, u, sp.eyes[1] + 1, sp.eyeRow + 2.4, 1.2, 0.6, '#F27C8F');
      ctx.globalAlpha /= 0.45;
    },
  },
  tuft: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, 2, -0.6, sp.w - 4, 1, '#3A2C26');
      R(ctx, bx, by, u, sp.w / 2 - 1, -1.4, 1, 1, '#3A2C26');
      R(ctx, bx, by, u, sp.w / 2, -1.9, 1, 0.6, '#3A2C26');
    },
  },
  glasses: {
    face: (ctx, bx, by, u, sp, st) => {
      if (st.mask && (st.mask.alpha === undefined || st.mask.alpha >= 1)) return;
      const r = sp.eyeRow - 0.5;
      sp.eyes.forEach((c) => {
        const x0 = c - 1, y0 = r;
        R(ctx, bx, by, u, x0, y0, 3, 0.45, '#2A2420');
        R(ctx, bx, by, u, x0, y0 + 2.6, 3, 0.45, '#2A2420');
        R(ctx, bx, by, u, x0, y0, 0.45, 3, '#2A2420');
        R(ctx, bx, by, u, x0 + 2.55, y0, 0.45, 3, '#2A2420');
        ctx.globalAlpha *= 0.35;
        R(ctx, bx, by, u, x0 + 0.5, y0 + 0.5, 0.6, 0.6, '#FFFFFF');
        ctx.globalAlpha /= 0.35;
      });
      R(ctx, bx, by, u, sp.eyes[0] + 2, r + 0.9, sp.eyes[1] - sp.eyes[0] - 3, 0.4, '#2A2420');
    },
  },
  antenna: {
    body: (ctx, bx, by, u, sp, st) => {
      const sw = Math.sin((st.t || 0) * 3) * 0.3;
      R(ctx, bx, by, u, sp.w / 2 - 0.25 + sw * 0.5, -2, 0.5, 2, sp.shade);
      R(ctx, bx, by, u, sp.w / 2 - 0.75 + sw, -3, 1.5, 1.2, '#FFE08A');
    },
  },
  cap: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, 0.5, -1.4, sp.w - 1, 1.8, '#E5484D');
      R(ctx, bx, by, u, sp.w - 3, 0.1, 4.5, 0.6, '#C23A3F');
      R(ctx, bx, by, u, sp.w / 2 - 1, -1.1, 2, 0.9, '#FFFFFF');
    },
  },
  policeCap: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, 0.5, -1.8, sp.w - 1, 2.0, '#22355C');
      R(ctx, bx, by, u, -0.5, 0.0, sp.w + 1, 0.7, '#1A2A4A');
      R(ctx, bx, by, u, sp.w / 2 - 0.8, -1.4, 1.6, 1.2, '#F2C14E');
    },
  },
  tag: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, sp.w - 4, sp.h - 4, 2.5, 1.4, '#FFFFFF');
      R(ctx, bx, by, u, sp.w - 3.6, sp.h - 3.5, 1.7, 0.35, '#5A7FA8');
    },
  },
  perm: {
    body: (ctx, bx, by, u, sp) => {
      ctx.fillStyle = '#5E3B6E';
      for (let i = 0; i < 7; i++) {
        const cx = bx + (0.5 + i * (sp.w - 1) / 6) * u, cy = by - 0.2 * u + (i % 2) * 0.5 * u;
        ctx.beginPath(); ctx.arc(cx, cy, 1.25 * u, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(bx + 0.2 * u, by + 1.6 * u, 1.1 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + (sp.w - 0.2) * u, by + 1.6 * u, 1.1 * u, 0, Math.PI * 2); ctx.fill();
    },
  },
  pearls: {
    body: (ctx, bx, by, u, sp) => {
      for (let i = 0; i < 6; i++) {
        const k = i / 5;
        R(ctx, bx, by, u, 3 + k * (sp.w - 7), sp.h - 3.2 + Math.sin(k * Math.PI) * 0.8, 0.8, 0.8, '#FFF8F0');
      }
    },
  },
  bowtie: {
    body: (ctx, bx, by, u, sp) => {
      const c = sp.w / 2, r = sp.h - 4;
      R(ctx, bx, by, u, c - 2, r, 1.5, 1.6, '#222');
      R(ctx, bx, by, u, c + 0.5, r, 1.5, 1.6, '#222');
      R(ctx, bx, by, u, c - 0.6, r + 0.3, 1.2, 1.0, '#444');
    },
  },
  hairline: {
    body: (ctx, bx, by, u, sp) => {
      R(ctx, bx, by, u, 0, -0.3, sp.w, 1.1, '#2F2A2A');
      R(ctx, bx, by, u, 0, 0.8, 2, 0.6, '#2F2A2A');
    },
  },
  tie: {
    body: (ctx, bx, by, u, sp) => {
      const c = sp.w / 2;
      R(ctx, bx, by, u, c - 0.6, sp.h - 5, 1.2, 1, '#3D4250');
      R(ctx, bx, by, u, c - 0.4, sp.h - 4, 0.8, 3, '#3D4250');
    },
  },
};

// ---------- 四张面具 ----------
// 14 × 9 的像素网格，以中心点绘制
const MASKS = {
  // 「刺」 —— 给最亲的人
  thorn: {
    rows: [
      '.K...KK...K...',
      '.KK.KKKK.KK.K.',
      'KKKKKKKKKKKKKK',
      'KKRRKKKKKKRRKK',
      'KKKRRKKKKRRKKK',
      'KKKKKKKKKKKKKK',
      'KKKKKMMMMKKKKK',
      '.KKKMKKKKMKKK.',
      '..KKKKKKKKKK..',
    ],
    pal: { K: '#3B3842', R: '#FF5A5F', M: '#17151B' },
    edge: '#25232A',
  },
  // 「笑」 —— 给陌生人
  smile: {
    rows: [
      '..WWWWWWWWWW..',
      '.WWWWWWWWWWWW.',
      'WWWWWWWWWWWWWW',
      'WWWDDWWWWDDWWW',
      'WWDWWDWWDWWDWW',
      'WPPWWWWWWWWPPW',
      'WWDWWWWWWWWDWW',
      '.WWDDDDDDDDWW.',
      '..WWWDDDDWWW..',
    ],
    pal: { W: '#FFF7EC', D: '#2B2622', P: '#FF9DB0' },
    edge: '#D9CDBB',
  },
  // 「光」 —— 给朋友
  sun: {
    rows: [
      '..YYYYYYYYYY..',
      '.YYYYYYYYYYYY.',
      'YYYYYYYYYYYYYY',
      'YYYDDYYYYDDYYY',
      'YYDYYDYYDYYDYY',
      'YYYYYYYYYYYYYY',
      'YOYYDYYYYDYYOY',
      '.YYYYDDDDYYYY.',
      '..YYYYYYYYYY..',
    ],
    pal: { Y: '#FFD166', D: '#7A4A12', O: '#FF9F43' },
    edge: '#E0A93A',
    rays: '#FFE7A3',
  },
  // 「雨」 —— 给自己
  rain: {
    rows: [
      '..GGGGGGGCGG..',
      '.GGGGGGGCGGGG.',
      'GGGGGGGGCGGGGG',
      'GGGDGGGCGGDGGG',
      'GGDDDGGCGDDDGG',
      'GGGGGGGGCGGGGG',
      'GGBGGGGGCGGBGG',
      '.GBGGDDDDGGBG.',
      '..BGDGGGGDGB..',
    ],
    pal: { G: '#9FB3C8', D: '#2F3B4A', C: '#5D6E82', B: '#6EC1FF' },
    edge: '#7C90A6',
  },
};

function drawMask(ctx, cx, cy, u, type, t = 0, o = {}) {
  const m = MASKS[type];
  if (!m) return;
  const cols = 14, rows = 9;
  const x0 = cx - (cols / 2) * u, y0 = cy - (rows / 2) * u;
  ctx.save();
  if (m.rays) {
    // 光芒
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.4);
    ctx.fillStyle = m.rays;
    ctx.globalAlpha *= 0.85;
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const L = (i % 2 ? 7.2 : 8.6) * u;
      ctx.fillRect(-0.45 * u, -L, 0.9 * u, 1.6 * u);
    }
    ctx.restore();
  }
  // 描边
  ctx.globalAlpha *= 1;
  const edgePal = {};
  for (const k in m.pal) edgePal[k] = m.edge;
  for (const [dx, dy] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) pixelGrid(ctx, x0 + dx * u, y0 + dy * u, u, m.rows, edgePal);
  pixelGrid(ctx, x0, y0, u, m.rows, m.pal);
  // 系带
  ctx.fillStyle = m.edge;
  ctx.fillRect(x0 - 1.2 * u, cy - 0.3 * u, 1.2 * u, 0.6 * u);
  ctx.fillRect(x0 + cols * u, cy - 0.3 * u, 1.2 * u, 0.6 * u);
  if (type === 'rain') {
    // 面具上的雨滴
    for (let j = 0; j < 3; j++) {
      const ph = (t * 0.8 + j / 3) % 1;
      ctx.globalAlpha = (1 - ph) * 0.9;
      ctx.fillStyle = '#B9E3FF';
      ctx.fillRect(x0 + (3 + j * 4) * u, y0 + (rows + ph * 4) * u, 0.5 * u, 1 * u);
    }
  }
  ctx.restore();
}

const MASK_INFO = {
  thorn: { name: '刺', to: '最亲的人', color: '#FF5A5F', no: 1 },
  smile: { name: '笑', to: '陌生人', color: '#FFE9C7', no: 2 },
  sun: { name: '光', to: '朋友', color: '#FFD166', no: 3 },
  rain: { name: '雨', to: '自己', color: '#8FD3FF', no: 4 },
};

module.exports = { drawCritter, drawMask, SPECS, MASKS, MASK_INFO, R };
