// 生成全片音轨：配乐 + 音效 + 角色说话声 + 环境声 → WAV
//   node src/audio/index.js [输出路径]
const fs = require('fs');
const path = require('path');
const { SR, Bus, INST, mtof, setSeed, freeverb, lowpass } = require('./synth');
const { SFX, rain, crickets, cityHum, blip } = require('./sfx');
const music = require('./music');
const { TOTAL, allLines, allSfx, sceneById } = require('../timeline');

function writeWav(file, L, R, n) {
  const data = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), i * 4);
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), i * 4 + 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

function render(outFile) {
  const t0 = Date.now();
  setSeed(20001);
  const mus = new Bus(TOTAL), fx = new Bus(TOTAL);

  // ---- 配乐 ----
  const evs = music.build();
  for (const e of evs) {
    const fn = INST[e.inst];
    if (!fn) continue;
    const f = e.m ? mtof(e.m) : 0;
    mus.add(fn(f, e.dur, e.vel), e.t, 1, e.pan || 0);
  }
  console.log(`  配乐音符 ${evs.length} 个`);
  // 「我说我知道啦！」那一刻音乐戛然而止
  const home = sceneById('home');
  const cut = home.start + 15.6, back = home.start + 18.9;
  for (let i = Math.floor(cut * SR); i < Math.floor(back * SR); i++) { mus.L[i] = 0; mus.R[i] = 0; }
  freeverb(mus.L, mus.R, { room: 0.86, damp: 0.35, wet: 0.3 });
  // 混响尾巴也一起掐掉（30ms 淡出），才有「戛然而止」的效果
  const fadeN = Math.floor(0.03 * SR);
  for (let i = Math.floor(cut * SR), k = 0; i < Math.floor(back * SR); i++, k++) {
    const g = k < fadeN ? 1 - k / fadeN : 0;
    mus.L[i] *= g; mus.R[i] *= g;
  }

  // ---- 说话声 ----
  let blips = 0;
  for (const l of allLines()) {
    if (l.who === 'narr') continue;
    const chars = [...l.text];
    chars.forEach((c, i) => {
      const b = blip(l.who, c, l.style);
      if (!b) return;
      fx.add(b, l.t + i / l.cps, 0.55, l.who === 'mom' ? -0.3 : l.who === 'dad' ? -0.2 : 0.15);
      blips++;
    });
  }
  console.log(`  说话声 ${blips} 个`);

  // ---- 音效 ----
  for (const e of allSfx()) {
    const gen = SFX[e.type];
    if (!gen) { console.warn('  未知音效', e.type); continue; }
    fx.add(gen(e.dur), e.t, e.gain || 0.8, e.pan || 0);
  }

  // ---- 环境声 ----
  const amb = (id, from, to, fn, g) => { const s = sceneById(id); fx.add(fn(to - from), s.start + from, g, 0); };
  amb('self', 0.5, 36.5, (d) => rain(d, 0.05), 1);
  amb('society', 0.2, 27.5, (d) => rain(d, 0.03), 1);
  amb('society', 0.2, 27.5, (d) => cityHum(d, 0.06), 1);
  amb('friend', 0.3, 27.0, (d) => crickets(d, 0.025), 1);
  amb('outside', 0.2, 23.2, (d) => cityHum(d, 0.035), 1);

  // ---- 轻微混响 + 混音 ----
  freeverb(fx.L, fx.R, { room: 0.6, damp: 0.5, wet: 0.08 });
  const n = Math.floor((TOTAL + 0.5) * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    L[i] = mus.L[i] * 0.85 + fx.L[i];
    R[i] = mus.R[i] * 0.85 + fx.R[i];
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  // 软限幅 + 归一化
  const pre = 0.9 / Math.max(0.3, peak * 0.75);
  for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] * pre) * 0.92; R[i] = Math.tanh(R[i] * pre) * 0.92; }
  // 首尾淡入淡出
  const f = SR * 0.05;
  for (let i = 0; i < f; i++) { L[i] *= i / f; R[i] *= i / f; L[n - 1 - i] *= i / f; R[n - 1 - i] *= i / f; }
  writeWav(outFile, L, R, n);
  console.log(`  音轨完成：${outFile}（${(TOTAL).toFixed(1)}s，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s）`);
}

if (require.main === module) {
  const out = process.argv[2] || path.join(__dirname, '../../out/audio.wav');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  render(out);
}

module.exports = { render };
