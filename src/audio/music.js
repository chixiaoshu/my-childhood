// 配乐编排：每一幕一种音色与情绪，贯穿全片的是同一段「主旋律」
const { sceneById } = require('../timeline');

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// n('C#4') → MIDI
function n(s) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const ch = (...xs) => xs.map(n);

// 主旋律（C 大调，单位：拍）——[起拍, 时值, 音高]
const THEME = [
  [0, 1, 'E5'], [1, 1, 'D5'], [2, 1.5, 'C5'], [3.5, 0.5, 'D5'],
  [4, 1, 'E5'], [5, 1, 'G5'], [6, 2, 'D5'],
  [8, 1, 'C5'], [9, 1, 'D5'], [10, 1.5, 'E5'], [11.5, 0.5, 'G5'],
  [12, 1, 'A5'], [13, 1, 'G5'], [14, 2, 'E5'],
  [16, 1, 'E5'], [17, 1, 'D5'], [18, 1.5, 'C5'], [19.5, 0.5, 'A4'],
  [20, 1, 'G4'], [21, 1, 'C5'], [22, 2, 'D5'],
  [24, 1, 'A4'], [25, 1, 'C5'], [26, 1, 'F5'], [27, 1, 'E5'],
  [28, 1.5, 'D5'], [29.5, 0.5, 'C5'], [30, 2, 'C5'],
].map(([b, d, s]) => [b, d, n(s)]);

function build() {
  const ev = [];
  const S = (id) => sceneById(id).start;
  const add = (t, dur, m, inst, vel = 0.6, pan = 0) => ev.push({ t, dur, m, inst, vel, pan });
  const chord = (t, dur, notes, inst, vel, spread = 0.3) => notes.forEach((m, i) => add(t, dur, m, inst, vel, (i / Math.max(1, notes.length - 1) - 0.5) * spread));
  const theme = (t0, bpm, transpose, inst, vel, fromBeat = 0, toBeat = 32, pan = 0, octave = 0) => {
    const b = 60 / bpm;
    for (const [bt, d, m] of THEME) if (bt >= fromBeat && bt < toBeat) add(t0 + (bt - fromBeat) * b, d * b * 0.95, m + transpose + octave * 12, inst, vel, pan);
  };
  // 分解和弦：pattern 是和弦内音的索引序列
  const arp = (t0, bars, bpm, chords, inst, vel, pattern = [0, 1, 2, 3, 2, 1, 2, 1], sub = 2, until = Infinity) => {
    const b = 60 / bpm;
    for (let bar = 0; bar < bars; bar++) {
      const c = chords[bar % chords.length];
      for (let k = 0; k < 4 * sub; k++) {
        const t = t0 + (bar * 4 + k / sub) * b;
        if (t >= until) return;
        const idx = pattern[k % pattern.length];
        const m = c[idx % c.length] + 12 * Math.floor(idx / c.length);
        add(t, b / sub * 1.6, m, inst, vel * (k % sub === 0 ? 1 : 0.8), (idx % 3 - 1) * 0.25);
      }
    }
  };
  const pads = (t0, bars, bpm, chords, vel, inst = 'pad', until = Infinity) => {
    const b = 60 / bpm;
    for (let bar = 0; bar < bars; bar++) {
      const t = t0 + bar * 4 * b;
      if (t >= until) return;
      chord(t, Math.min(4 * b, until - t), chords[bar % chords.length], inst, vel, 0.6);
    }
  };
  const basses = (t0, bars, bpm, roots, vel, pattern = [0, 2], until = Infinity, inst = 'bass') => {
    const b = 60 / bpm;
    for (let bar = 0; bar < bars; bar++) for (const p of pattern) {
      const t = t0 + (bar * 4 + p) * b;
      if (t >= until) return;
      add(t, b * 1.8, roots[bar % roots.length], inst, vel);
    }
  };

  // ================= 开场 =================
  {
    const t0 = S('opening'), bpm = 66;
    const C1 = [ch('A2', 'E3', 'A3', 'C4', 'E4'), ch('F2', 'C3', 'F3', 'A3', 'C4'), ch('C3', 'G3', 'C4', 'E4', 'G4')];
    arp(t0 + 0.6, 3, bpm, C1, 'piano', 0.42, [0, 1, 2, 3, 4, 3, 2, 1], 2, t0 + 8.9);
    pads(t0 + 0.6, 3, bpm, [ch('A3', 'C4', 'E4'), ch('F3', 'A3', 'C4'), ch('G3', 'C4', 'E4')], 0.5, 'pad', t0 + 8.8);
    // 片名：俏皮的拨弦 + 「？」
    ['C5', 'E5', 'G5', 'C6'].forEach((s, i) => add(t0 + 10.1 + i * 0.18, 0.2, n(s), 'pizz', 0.7));
    add(t0 + 11.4, 0.3, n('B5'), 'glock', 0.6); add(t0 + 11.62, 0.4, n('F5'), 'glock', 0.6);
    chord(t0 + 12.0, 3.0, ch('C4', 'E4', 'G4'), 'pad', 0.45);
    theme(t0 + 12.2, 100, 0, 'musicbox', 0.6, 0, 4);
    add(S('card1') + 0.3, 1.5, n('E5'), 'bell', 0.5);
  }

  // ================= 在家 =================
  {
    const t0 = S('home'), bpm = 112, b = 60 / bpm, cut = t0 + 15.6;
    const roots = ch('F2', 'C2', 'D2', 'Bb1');
    const chords = [ch('A3', 'C4', 'F4'), ch('G3', 'C4', 'E4'), ch('A3', 'D4', 'F4'), ch('Bb3', 'D4', 'F4')];
    // 嘭-恰 低音（根音 / 五音）
    for (let bar = 0; bar < 8; bar++) for (let k = 0; k < 4; k++) {
      const t = t0 + 0.4 + (bar * 4 + k) * b; if (t >= cut) break;
      const r = roots[bar % 4];
      if (k % 2 === 0) add(t, b * 0.9, r + (k === 2 ? 7 : 0) + 12, 'marimba', 0.8);
      else chord(t, b * 0.5, chords[bar % 4], 'pizz', 0.42, 0.5);
    }
    // 俏皮旋律（单簧管感的三角波）
    const mel = [[0, 0.5, 'C5'], [0.5, 0.5, 'F5'], [1, 1, 'A5'], [2, 0.5, 'G5'], [2.5, 0.5, 'F5'], [3, 1, 'C5'],
      [4, 0.5, 'C5'], [4.5, 0.5, 'E5'], [5, 1, 'G5'], [6, 0.5, 'F5'], [6.5, 0.5, 'E5'], [7, 1, 'C5'],
      [8, 0.5, 'D5'], [8.5, 0.5, 'F5'], [9, 1, 'A5'], [10, 0.5, 'Bb5'], [10.5, 0.5, 'A5'], [11, 1, 'F5'],
      [12, 1, 'D5'], [13, 0.5, 'F5'], [13.5, 0.5, 'E5'], [14, 2, 'F5']];
    for (let rep = 0; rep < 2; rep++) for (const [bt, d, s] of mel) {
      const t = t0 + 0.4 + (rep * 16 + bt) * b; if (t >= cut) break;
      add(t, d * b * 0.9, n(s), 'triangle', 0.55, 0.2);
    }
    // 催促的蒙太奇：越来越急的木琴上行
    for (let i = 0; i < 22; i++) { const t = t0 + 8.0 + 2.6 * Math.pow(i / 22, 0.7); add(t, 0.1, n('F5') + (i % 12), 'marimba', 0.45, 0.4); }
    for (let i = 0; i < 20; i++) add(t0 + 8.0 + i * b / 2, 0.05, 0, 'hat', 0.6);
    // 争吵后的低压
    chord(t0 + 18.9, 12.2, ch('D3', 'F3', 'A3'), 'pad', 0.35);
    [['D2', 18.9], ['A1', 23.0], ['Bb1', 26.2], ['A1', 28.8]].forEach(([s, tt]) => add(t0 + tt, 2.5, n(s), 'piano', 0.5));
    // 音量调节器：来回找的木琴
    const scale = ch('C6', 'D6', 'E6', 'F6', 'G6', 'A6', 'G6', 'F6', 'E6', 'D6');
    for (let i = 0; i < 20; i++) add(t0 + 31.6 + i * 0.24, 0.15, scale[i % scale.length], 'glock', 0.35, Math.sin(i) * 0.5);
    // 面具「刺」
    chord(t0 + 37.4, 3.4, ch('D2', 'A2', 'D3', 'F3'), 'piano', 0.6);
    ['D5', 'C5', 'A4'].forEach((s, i) => add(t0 + 37.7 + i * 0.5, 1.2, n(s), 'bell', 0.6));
    add(S('card2') + 0.3, 1.5, n('A5'), 'bell', 0.5);
  }

  // ================= 在外 =================
  {
    const t0 = S('outside'), bpm = 120, b = 0.5, split = t0 + 23.4;
    const chords = [ch('G3', 'B3', 'D4', 'G4'), ch('D3', 'F#3', 'A3', 'D4'), ch('E3', 'G3', 'B3', 'E4'), ch('C3', 'E3', 'G3', 'C4')];
    arp(t0 + 0.2, 12, bpm, chords, 'pluck', 0.45, [0, 1, 2, 3, 2, 1, 2, 3], 2, split - 0.2);
    basses(t0 + 0.2, 12, bpm, ch('G2', 'D2', 'E2', 'C2'), 0.7, [0, 2, 3], split - 0.3);
    for (let i = 0; i < 46 * 2; i++) { const t = t0 + 0.2 + i * b / 2; if (t > split - 0.3) break; add(t, 0.05, 0, 'shaker', i % 2 ? 0.5 : 0.8); }
    theme(t0 + 1.2, bpm, -5, 'glock', 0.75, 0, 32, 0.2);
    theme(t0 + 1.2 + 16, bpm, -5, 'glock', 0.7, 0, 12, 0.2);
    // 分屏：一下子安静下来
    const bpm2 = 80;
    arp(split + 0.2, 3, bpm2, [ch('E3', 'B3', 'E4', 'G4'), ch('C3', 'G3', 'C4', 'E4'), ch('G2', 'D3', 'G3', 'B3')], 'piano', 0.38, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 30.4);
    pads(split + 0.2, 3, bpm2, [ch('E3', 'G3', 'B3'), ch('C3', 'E3', 'G3'), ch('G3', 'B3', 'D4')], 0.45, 'pad', t0 + 30.4);
    ['E5', 'G5', 'B5', 'A5', 'G5'].forEach((s, i) => add(t0 + 31.0 + i * 0.4, 1.0, n(s), 'musicbox', 0.6));
    add(S('card3') + 0.3, 1.5, n('C6'), 'bell', 0.5);
  }

  // ================= 面对朋友 =================
  {
    const t0 = S('friend'), bpm = 80, clear = t0 + 19.8;
    const chords = [ch('F3', 'A3', 'C4', 'F4'), ch('A2', 'E3', 'A3', 'C4'), ch('D3', 'A3', 'D4', 'F4'), ch('Bb2', 'F3', 'Bb3', 'D4')];
    arp(t0 + 0.5, 7, bpm, chords, 'pluck', 0.38, [0, 1, 2, 3, 2, 1, 2, 1], 2, clear - 0.1);
    pads(t0 + 0.5, 7, bpm, [ch('F3', 'A3', 'C4'), ch('A3', 'C4', 'E4'), ch('D3', 'F3', 'A3'), ch('Bb3', 'D4', 'F4')], 0.4, 'pad', clear - 0.1);
    basses(t0 + 0.5, 7, bpm, ch('F2', 'A1', 'D2', 'Bb1'), 0.5, [0, 2.5], clear - 0.2);
    // 云开星现：升到明亮的 F 大调，弦乐铺开
    const ch2 = [ch('Bb2', 'F3', 'Bb3', 'D4'), ch('C3', 'G3', 'C4', 'E4'), ch('F3', 'C4', 'F4', 'A4'), ch('D3', 'A3', 'D4', 'F4')];
    arp(clear, 5, bpm, ch2, 'pluck', 0.45, [0, 1, 2, 3, 2, 1, 3, 2], 2, t0 + 32);
    pads(clear, 5, bpm, [ch('Bb3', 'D4', 'F4'), ch('C4', 'E4', 'G4'), ch('F3', 'A3', 'C4'), ch('D4', 'F4', 'A4')], 0.5, 'strings', t0 + 32);
    basses(clear, 5, bpm, ch('Bb1', 'C2', 'F2', 'D2'), 0.55, [0, 2], t0 + 32);
    theme(clear + 0.75 * 4 * 1, bpm, 5, 'bell', 0.5, 0, 16, -0.1);
    ['F5', 'A5', 'C6', 'F6'].forEach((s, i) => add(t0 + 27.8 + i * 0.22, 1.5, n(s), 'glock', 0.6));
    add(S('card4') + 0.3, 2.0, n('A4'), 'bell', 0.45);
  }

  // ================= 对于自己 =================
  {
    const t0 = S('self'), bpm = 60, b = 1;
    const prog = [['A2', ch('A3', 'C4', 'E4')], ['F2', ch('F3', 'A3', 'C4', 'E4')], ['C3', ch('G3', 'C4', 'E4')], ['E2', ch('G#3', 'B3', 'E4')]];
    for (let bar = 0; bar < 5; bar++) {
      const t = t0 + 1.0 + bar * 4;
      if (t > t0 + 19.4) break;
      const [r, c] = prog[bar % 4];
      add(t, 3.8, n(r), 'piano', 0.45);
      c.forEach((m, i) => add(t + 1 + i * 0.25, 2.6, m, 'piano', 0.25, 0.2));
    }
    const mel = [[2.6, 'E5'], [3.6, 'C5'], [5.8, 'D5'], [6.6, 'C5'], [7.6, 'B4'], [10.4, 'A4'], [12.4, 'C5'], [14.4, 'B4'], [15.6, 'A4']];
    mel.forEach(([tt, s]) => add(t0 + tt, 1.6, n(s), 'piano', 0.35, -0.2));
    chord(t0 + 1.0, 18, ch('A2', 'E3'), 'pad', 0.35);
    // 金色的话：温暖的钟琴一闪而过
    ['F5', 'A5', 'C6', 'E6', 'F6', 'A6'].forEach((s, i) => add(t0 + 19.7 + i * 0.32, 1.6, n(s), 'glock', 0.5, (i % 2 ? 0.4 : -0.4)));
    chord(t0 + 19.7, 2.2, ch('F3', 'A3', 'C4', 'E4'), 'pad', 0.45);
    // 碎掉之后：只剩低音
    chord(t0 + 22.1, 8.0, ch('A1', 'E2'), 'pad', 0.45);
    theme(t0 + 23.0, 48, -3, 'piano', 0.32, 0, 6);
    ['A4', 'E4', 'C4'].forEach((s, i) => add(t0 + 31.1 + i * 0.6, 2.4, n(s), 'piano', 0.45));
    add(t0 + 31.1, 4.0, n('A2'), 'piano', 0.4);
  }

  // ================= 四张面具 =================
  {
    const t0 = S('masks'), bpm = 90, b = 60 / bpm, crack = t0 + 12.2, heal = t0 + 16.8;
    const osti = ch('D3', 'F3', 'A3', 'F3', 'D3', 'A3', 'C4', 'A3');
    for (let i = 0; ; i++) { const t = t0 + 0.3 + i * b / 2; if (t >= crack) break; add(t, b / 2, osti[i % 8], 'pizz', 0.38, (i % 2 ? 0.3 : -0.3)); }
    for (let i = 0; ; i++) { const t = t0 + 0.3 + i * b * 2; if (t >= crack) break; add(t, 0.3, 0, 'kick', 0.35); add(t + 0.22, 0.3, 0, 'kick', 0.22); }
    chord(t0 + 0.3, 11.9, ch('D2', 'A2'), 'strings', 0.45);
    chord(crack, 2.6, ch('D3', 'G3', 'C4'), 'pad', 0.35);
    chord(t0 + 14.6, 2.2, ch('A2', 'E3', 'A3', 'C#4'), 'strings', 0.45);
    // 治愈：温暖的大调
    const hc = [ch('F3', 'A3', 'C4', 'F4'), ch('C3', 'G3', 'C4', 'E4'), ch('D3', 'A3', 'D4', 'F4'), ch('Bb2', 'F3', 'Bb3', 'D4')];
    arp(heal, 6, 72, hc, 'piano', 0.33, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 31.4);
    pads(heal, 6, 72, [ch('F3', 'A3', 'C4'), ch('C3', 'E3', 'G3'), ch('D3', 'F3', 'A3'), ch('Bb2', 'D3', 'F3')], 0.42, 'strings', t0 + 31.4);
  }

  // ================= 电视里的公益广告（8-bit） =================
  {
    const t0 = S('tv'), bpm = 100, b = 0.6, start = t0 + 4.0, end = t0 + 30.5;
    const roots = ch('C3', 'A2', 'F2', 'G2');
    const chords = [ch('C4', 'E4', 'G4'), ch('A3', 'C4', 'E4'), ch('F3', 'A3', 'C4'), ch('G3', 'B3', 'D4')];
    for (let i = 0; ; i++) { const t = start + i * b / 2; if (t >= end) break; const bar = Math.floor(i / 8); add(t, b / 2 * 0.9, roots[bar % 4] + (i % 2 ? 12 : 0), 'triangle', 0.7); }
    for (let i = 0; ; i++) { const t = start + i * b / 4; if (t >= end) break; const bar = Math.floor(i / 16); const c = chords[bar % 4]; add(t, b / 4 * 0.8, c[i % 3] + 12, 'square', 0.16, 0.3, 0.5); }
    for (let i = 0; ; i++) { const t = start + b / 2 + i * b; if (t >= end) break; add(t, 0.04, 0, 'hat', 0.5); }
    for (let i = 0; ; i++) { const t = start + i * b * 2; if (t >= end) break; add(t, 0.2, 0, 'kick', 0.3); }
    theme(start + b * 4, bpm, -12, 'square', 0.55, 0, 32, -0.1);
    theme(start + b * 4 + 32 * b, bpm, -12, 'square', 0.5, 0, 8, -0.1);
    // 收尾：温柔的钢琴
    const t2 = t0 + 30.8;
    arp(t2, 2, 70, [ch('C3', 'G3', 'C4', 'E4'), ch('A2', 'E3', 'A3', 'C4')], 'piano', 0.38, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 37.6);
    pads(t2, 2, 70, [ch('C4', 'E4', 'G4'), ch('A3', 'C4', 'E4')], 0.4, 'pad', t0 + 37.6);
  }

  // ================= 碰壁 =================
  {
    const t0 = S('society'), crack = t0 + 24.0;
    chord(t0 + 0.4, 23.6, ch('E2', 'B2', 'E3'), 'pad', 0.5);
    for (let i = 0; ; i++) { const t = t0 + 0.6 + i * 1.6; if (t >= crack) break; add(t, 0.3, 0, 'kick', 0.32); add(t + 0.28, 0.3, 0, 'kick', 0.2); }
    [['F3', 3.0], ['E3', 7.0], ['C4', 9.6], ['B3', 13.0], ['F3', 16.0], ['E3', 19.4]].forEach(([s, tt]) => add(t0 + tt, 2.5, n(s), 'piano', 0.3));
    // 裂缝透光：渐强
    chord(crack, 6.0, ch('C3', 'G3', 'C4', 'E4'), 'strings', 0.55);
    chord(crack + 2.0, 4.0, ch('G4', 'C5', 'E5'), 'strings', 0.4);
    ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((s, i) => add(crack + 3.2 + i * 0.4, 1.6, n(s), 'glock', 0.45));
  }

  // ================= 结尾 =================
  {
    const t0 = S('ending'), bpm = 72, B = 60 / bpm;
    // A：面具化光
    const cA = [ch('C3', 'G3', 'C4', 'E4'), ch('B2', 'G3', 'B3', 'D4'), ch('A2', 'E3', 'A3', 'C4'), ch('F2', 'C3', 'F3', 'A3')];
    arp(t0 + 0.3, 4, bpm, cA, 'piano', 0.38, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 11.8);
    pads(t0 + 0.3, 4, bpm, [ch('C4', 'E4', 'G4'), ch('B3', 'D4', 'G4'), ch('A3', 'C4', 'E4'), ch('F3', 'A3', 'C4')], 0.45, 'strings', t0 + 11.8);
    basses(t0 + 0.3, 4, bpm, ch('C2', 'B1', 'A1', 'F1'), 0.45, [0], t0 + 11.8);
    theme(t0 + 0.3 + 4 * B, bpm, 0, 'bell', 0.42, 0, 14);
    // B：回家（音乐盒）
    const cB = [ch('F3', 'C4', 'F4', 'A4'), ch('C3', 'G3', 'C4', 'E4'), ch('D3', 'A3', 'D4', 'F4'), ch('Bb2', 'F3', 'Bb3', 'D4')];
    arp(t0 + 12.2, 4, bpm, cB, 'pluck', 0.35, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 23.2);
    pads(t0 + 12.2, 4, bpm, [ch('F3', 'A3', 'C4'), ch('C3', 'E3', 'G3'), ch('D3', 'F3', 'A3'), ch('Bb2', 'D3', 'F3')], 0.38, 'pad', t0 + 23.2);
    theme(t0 + 12.6, bpm, 5, 'musicbox', 0.6, 0, 32 * 0 + 14);
    // C：镜子（独奏钢琴）
    const cC = [ch('A2', 'E3', 'A3', 'C4'), ch('F2', 'C3', 'F3', 'A3'), ch('C3', 'G3', 'C4', 'E4')];
    arp(t0 + 23.6, 3, 84, cC, 'piano', 0.33, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 30.8);
    ['C6', 'E6', 'G6', 'C7'].forEach((s, i) => add(t0 + 29.0 + i * 0.15, 1.6, n(s), 'glock', 0.4));
    // D：致 00后（全编制）
    const t3 = t0 + 31.2;
    const cD = [ch('C3', 'G3', 'C4', 'E4'), ch('G2', 'D3', 'G3', 'B3'), ch('A2', 'E3', 'A3', 'C4'), ch('F2', 'C3', 'F3', 'A3')];
    arp(t3, 4, bpm, cD, 'piano', 0.42, [0, 1, 2, 3, 2, 1, 2, 3], 2, t0 + 44.6);
    pads(t3, 4, bpm, [ch('C4', 'E4', 'G4'), ch('B3', 'D4', 'G4'), ch('A3', 'C4', 'E4'), ch('A3', 'C4', 'F4')], 0.55, 'strings', t0 + 44.6);
    basses(t3, 4, bpm, ch('C2', 'G1', 'A1', 'F1'), 0.6, [0, 2.5], t0 + 44.6);
    theme(t3, bpm, 0, 'piano', 0.6, 0, 16, 0.1);
    theme(t3, bpm, 0, 'bell', 0.35, 0, 16, -0.2, 1);
    chord(t0 + 44.6, 4.0, ch('C2', 'C3', 'G3', 'C4', 'E4', 'G4', 'C5'), 'piano', 0.5);
    chord(t0 + 44.6, 3.0, ch('C4', 'E4', 'G4'), 'strings', 0.45);
  }

  // ================= 片尾 =================
  {
    const t0 = S('credits'), bpm = 96;
    arp(t0 + 0.4, 4, bpm, [ch('C3', 'G3', 'C4', 'E4'), ch('G2', 'D3', 'G3', 'B3'), ch('F2', 'C3', 'F3', 'A3'), ch('C3', 'G3', 'C4', 'E4')], 'pluck', 0.35, [0, 1, 2, 3, 2, 1, 2, 1], 2, t0 + 11.0);
    theme(t0 + 0.4, bpm, 0, 'musicbox', 0.6, 16, 32);
    add(t0 + 0.4 + 16 * 0.625, 2.0, n('C4'), 'piano', 0.4);
  }

  return ev;
}

module.exports = { build, n, THEME };
