// 纯代码合成器：乐器、噪声、滤波、混响
// 所有声音都由数学生成，不依赖任何采样素材。
const SR = 44100;

// ---------- 基础 ----------
const TABLE_N = 8192;
const SINE = new Float32Array(TABLE_N + 1);
for (let i = 0; i <= TABLE_N; i++) SINE[i] = Math.sin((i / TABLE_N) * Math.PI * 2);
function fsin(phase) { // phase: 周期数（任意实数）
  let p = phase - Math.floor(phase);
  const x = p * TABLE_N;
  const i = x | 0;
  return SINE[i] + (SINE[i + 1] - SINE[i]) * (x - i);
}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

let seed = 12345;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function noise() { return rnd() * 2 - 1; }
function setSeed(s) { seed = s >>> 0; }

class Bus {
  constructor(seconds) {
    this.n = Math.ceil(seconds * SR) + SR * 4;
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
  }
  // 把单声道样本以声像 pan(-1..1) 叠加到 t0 秒处
  add(mono, t0, gain = 1, pan = 0) {
    const off = Math.round(t0 * SR);
    const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
    const L = this.L, R = this.R;
    for (let i = 0; i < mono.length; i++) {
      const j = off + i;
      if (j < 0 || j >= this.n) continue;
      L[j] += mono[i] * gl; R[j] += mono[i] * gr;
    }
  }
}

function env(i, n, a, r) { // 简单 attack / release 包络（样本数）
  if (i < a) return i / a;
  if (i > n - r) return Math.max(0, (n - i) / r);
  return 1;
}

// 一阶低通 / 高通（就地处理）
function lowpass(buf, cutoff) {
  const k = 1 - Math.exp(-2 * Math.PI * cutoff / SR);
  let y = 0;
  for (let i = 0; i < buf.length; i++) { y += k * (buf[i] - y); buf[i] = y; }
  return buf;
}
function highpass(buf, cutoff) {
  const k = 1 - Math.exp(-2 * Math.PI * cutoff / SR);
  let y = 0;
  for (let i = 0; i < buf.length; i++) { y += k * (buf[i] - y); buf[i] = buf[i] - y; }
  return buf;
}
// 带通（双二阶）
function bandpass(buf, f, q = 1, fEnd) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const fc = fEnd ? f * Math.pow(fEnd / f, i / buf.length) : f;
    const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w);
    const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const x = buf[i];
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[i] = y;
  }
  return buf;
}

// ---------- 乐器 ----------
// 每个乐器返回 Float32Array（单声道）
const INST = {
  piano(f, dur, vel = 0.8) {
    const rel = 0.35, n = Math.floor((dur + rel + 1.2) * SR);
    const out = new Float32Array(n);
    const B = 0.00035;
    const parts = 9;
    const nd = Math.floor(dur * SR);
    for (let h = 1; h <= parts; h++) {
      const fh = f * h * Math.sqrt(1 + B * h * h);
      if (fh > SR / 2.2) break;
      const amp = Math.pow(1 / h, 1.25) * Math.pow(vel, 0.4 + h * 0.12) * (h === 2 ? 0.7 : 1);
      const dec = 0.9 + h * 0.65 + f / 900;
      const inc = fh / SR;
      let ph = rnd();
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        let e = Math.exp(-t * dec);
        if (i > nd) e *= Math.exp(-(i - nd) / SR / 0.12);
        out[i] += fsin(ph) * amp * e;
        ph += inc;
      }
    }
    // 琴槌噪声
    for (let i = 0; i < 300 && i < n; i++) out[i] += noise() * 0.08 * vel * (1 - i / 300);
    for (let i = 0; i < 80; i++) out[i] *= i / 80;
    return scale(out, 0.32 * vel);
  },
  bell(f, dur, vel = 0.7) { // FM 钟声
    const n = Math.floor((dur + 2.2) * SR);
    const out = new Float32Array(n);
    let pc = 0, pm = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const idx = 2.2 * Math.exp(-t * 2.5);
      const m = fsin(pm) * idx;
      out[i] = fsin(pc + m) * Math.exp(-t * 1.6) * (i < 60 ? i / 60 : 1);
      pc += f / SR; pm += (f * 3.5) / SR;
    }
    return scale(out, 0.22 * vel);
  },
  glock(f, dur, vel = 0.7) {
    const n = Math.floor(1.6 * SR);
    const out = new Float32Array(n);
    const ps = [[1, 1, 2.2], [2.76, 0.4, 5], [5.4, 0.2, 9], [8.9, 0.1, 14]];
    for (const [r, a, d] of ps) {
      let ph = 0; const inc = f * r / SR;
      for (let i = 0; i < n; i++) { out[i] += fsin(ph) * a * Math.exp(-i / SR * d); ph += inc; }
    }
    for (let i = 0; i < 40; i++) out[i] *= i / 40;
    return scale(out, 0.2 * vel);
  },
  musicbox(f, dur, vel = 0.7) {
    const n = Math.floor(1.8 * SR);
    const out = new Float32Array(n);
    let p1 = 0, p2 = 0, p3 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] = fsin(p1) * Math.exp(-t * 2.6) + fsin(p2) * 0.35 * Math.exp(-t * 7) + fsin(p3) * 0.12 * Math.exp(-t * 16);
      p1 += f * 1.002 / SR; p2 += f * 3.98 / SR; p3 += f * 9.1 / SR;
    }
    for (let i = 0; i < 30; i++) out[i] *= i / 30;
    return scale(out, 0.2 * vel);
  },
  marimba(f, dur, vel = 0.8) {
    const n = Math.floor(0.9 * SR);
    const out = new Float32Array(n);
    let p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] = fsin(p1) * Math.exp(-t * 6) + fsin(p2) * 0.25 * Math.exp(-t * 22);
      p1 += f / SR; p2 += f * 4 / SR;
    }
    for (let i = 0; i < 30; i++) out[i] *= i / 30;
    return scale(out, 0.3 * vel);
  },
  pluck(f, dur, vel = 0.8, decay = 0.996) { // Karplus-Strong 拨弦
    const n = Math.floor((Math.min(dur, 2.5) + 0.6) * SR);
    const out = new Float32Array(n);
    const P = Math.max(2, Math.round(SR / f));
    const buf = new Float32Array(P);
    for (let i = 0; i < P; i++) buf[i] = noise();
    // 拨弦更柔和：先低通一下初始噪声
    let lp = 0; for (let i = 0; i < P; i++) { lp += 0.5 * (buf[i] - lp); buf[i] = lp; }
    let idx = 0;
    const nd = Math.floor(dur * SR);
    for (let i = 0; i < n; i++) {
      const next = (idx + 1) % P;
      const v = decay * 0.5 * (buf[idx] + buf[next]);
      out[i] = buf[idx];
      buf[idx] = v;
      idx = next;
      if (i > nd) out[i] *= Math.exp(-(i - nd) / SR / 0.15);
    }
    return scale(out, 0.35 * vel);
  },
  pizz(f, dur, vel = 0.8) { return INST.pluck(f, Math.min(dur, 0.35), vel, 0.985); },
  pad(f, dur, vel = 0.5, o = {}) {
    const att = o.att || 0.9, rel = o.rel || 1.4;
    const n = Math.floor((dur + rel) * SR);
    const out = new Float32Array(n);
    const det = [-0.11, 0, 0.12];
    const harms = f > 600 ? 4 : 8;
    for (const d of det) {
      const fr = f * Math.pow(2, d / 12);
      for (let h = 1; h <= harms; h++) {
        const inc = fr * h / SR; let ph = rnd();
        const amp = (1 / h) * (h % 2 ? 1 : 0.6);
        for (let i = 0; i < n; i++) { out[i] += fsin(ph) * amp; ph += inc; }
      }
    }
    const A = att * SR, nd = dur * SR;
    for (let i = 0; i < n; i++) {
      let e = i < A ? Math.sin((i / A) * Math.PI / 2) : 1;
      if (i > nd) e *= Math.max(0, 1 - (i - nd) / (rel * SR));
      out[i] *= e;
    }
    lowpass(out, o.cut || 1800);
    return scale(out, 0.07 * vel);
  },
  strings(f, dur, vel = 0.5) {
    const out = INST.pad(f, dur, vel, { att: 1.2, rel: 1.6, cut: 2600 });
    // 颤音
    return out;
  },
  square(f, dur, vel = 0.5, duty = 0.5) { // 8-bit 方波（带颤音，模拟老电视的抖动）
    const n = Math.floor((dur + 0.05) * SR);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 3);
      ph += f * vib / SR;
      const p = ph - Math.floor(ph);
      out[i] = (p < duty ? 1 : -1) * env(i, n, 60, 600) * Math.exp(-t * 0.8);
    }
    lowpass(out, 3200);
    return scale(out, 0.09 * vel);
  },
  triangle(f, dur, vel = 0.6) {
    const n = Math.floor((dur + 0.05) * SR);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      ph += f / SR;
      const p = ph - Math.floor(ph);
      out[i] = (p < 0.5 ? 4 * p - 1 : 3 - 4 * p) * env(i, n, 40, 400);
    }
    return scale(out, 0.22 * vel);
  },
  bass(f, dur, vel = 0.7) {
    const n = Math.floor((dur + 0.3) * SR);
    const out = new Float32Array(n);
    let p = 0;
    const nd = dur * SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let e = Math.exp(-t * 1.6) * (i < 80 ? i / 80 : 1);
      if (i > nd) e *= Math.max(0, 1 - (i - nd) / (0.3 * SR));
      out[i] = (fsin(p) + 0.3 * fsin(p * 2) + 0.1 * fsin(p * 3)) * e;
      p += f / SR;
    }
    return scale(out, 0.3 * vel);
  },
  kick(f, dur, vel = 0.8) {
    const n = Math.floor(0.45 * SR);
    const out = new Float32Array(n);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const fr = 45 + 90 * Math.exp(-t * 30);
      p += fr / SR;
      out[i] = fsin(p) * Math.exp(-t * 7) + (i < 200 ? noise() * 0.3 * (1 - i / 200) : 0);
    }
    return scale(out, 0.5 * vel);
  },
  hat(f, dur, vel = 0.5) {
    const n = Math.floor(0.08 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = noise() * Math.exp(-i / SR * 60);
    highpass(out, 7000);
    return scale(out, 0.18 * vel);
  },
  shaker(f, dur, vel = 0.5) {
    const n = Math.floor(0.1 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = noise() * Math.sin(Math.PI * t / 0.1) ** 2; }
    highpass(out, 5000);
    return scale(out, 0.12 * vel);
  },
  snare(f, dur, vel = 0.6) {
    const n = Math.floor(0.25 * SR);
    const out = new Float32Array(n);
    let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = noise() * Math.exp(-t * 18) * 0.7 + fsin(p) * Math.exp(-t * 25) * 0.4; p += 190 / SR; }
    highpass(out, 400);
    return scale(out, 0.3 * vel);
  },
};

function scale(buf, g) { for (let i = 0; i < buf.length; i++) buf[i] *= g; return buf; }

// ---------- Freeverb 混响 ----------
function freeverb(L, R, o = {}) {
  const room = o.room || 0.84, damp = o.damp || 0.3, wet = o.wet === undefined ? 0.28 : o.wet, dry = o.dry === undefined ? 1 : o.dry;
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const apT = [556, 441, 341, 225];
  const proc = (inp, spread) => {
    const n = inp.length;
    const out = new Float32Array(n);
    const combs = combT.map((c) => ({ buf: new Float32Array(c + spread), i: 0, store: 0 }));
    const aps = apT.map((a) => ({ buf: new Float32Array(a + spread), i: 0 }));
    for (let s = 0; s < n; s++) {
      const x = inp[s] * 0.015;
      let acc = 0;
      for (let c = 0; c < 8; c++) {
        const cb = combs[c];
        const y = cb.buf[cb.i];
        cb.store = y * (1 - damp) + cb.store * damp;
        cb.buf[cb.i] = x + cb.store * room;
        if (++cb.i >= cb.buf.length) cb.i = 0;
        acc += y;
      }
      for (let a = 0; a < 4; a++) {
        const ap = aps[a];
        const b = ap.buf[ap.i];
        const y = -acc + b;
        ap.buf[ap.i] = acc + b * 0.5;
        if (++ap.i >= ap.buf.length) ap.i = 0;
        acc = y;
      }
      out[s] = acc;
    }
    return out;
  };
  const wl = proc(L, 0), wr = proc(R, 23);
  for (let i = 0; i < L.length; i++) { L[i] = L[i] * dry + wl[i] * wet * 3; R[i] = R[i] * dry + wr[i] * wet * 3; }
}

module.exports = { SR, Bus, INST, mtof, noise, rnd, setSeed, fsin, lowpass, highpass, bandpass, scale, freeverb, env };
