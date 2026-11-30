// 通用数学 / 缓动 / 确定性随机工具
// 所有动画都只依赖时间 t（秒），与帧率无关 —— 这样 30fps / 60fps 渲染结果一致。

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);

const ease = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outElastic: (t) => {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

// 0..1 的确定性哈希
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
function hash2(a, b) {
  return hash(a * 57.31 + b * 113.97);
}

// 平滑一维噪声（-1..1）
function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash(i + seed * 1013) * 2 - 1;
  const b = hash(i + 1 + seed * 1013) * 2 - 1;
  return lerp(a, b, smooth(f));
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 在 [a,b] 内出现、在 [c,d] 内消失的包络
function window4(t, a, b, c, d) {
  if (t < a || t > d) return 0;
  if (t < b) return prog(t, a, b);
  if (t > c) return 1 - prog(t, c, d);
  return 1;
}

// 屏幕震动偏移
function shake(t, t0, dur, amp, freq = 28) {
  const k = prog(t, t0, t0 + dur);
  if (k <= 0 || k >= 1) return { x: 0, y: 0 };
  const a = amp * (1 - k) * (1 - k);
  return { x: noise1(t * freq, 1) * a, y: noise1(t * freq, 7) * a };
}

function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  const r = a.map((v, i) => Math.round(lerp(v, b[i], clamp(t))));
  return '#' + r.map((v) => v.toString(16).padStart(2, '0')).join('');
}

module.exports = { clamp, lerp, prog, smooth, ease, hash, hash2, noise1, mulberry32, window4, shake, mixColor };
